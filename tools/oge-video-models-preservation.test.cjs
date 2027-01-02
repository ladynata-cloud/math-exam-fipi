'use strict';
const {restoreSeoDescription} = require('./oge-seo-preservation.cjs');
const {restoreBookSchool}=require('./oge-school-preservation.cjs');
const {restoreLitresEdits} = require('./oge-litres-preservation.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {entries, snippet, restoreVideoModels, restoreGraphScale, restoreGraphIntersections, restoreReviewedDrawing} = require('./oge-video-models-preservation.cjs');
const {graphScale} = require('./fixtures/oge-video-models-native-bytes.json');
const graphIntersections = require('./fixtures/oge22-intersections-display.json');
const ROOT = path.resolve(__dirname, '..');
const updates = require('./fixtures/oge-worked-steps-native-bytes.json');
const BASE = '89ee66bfe5068f16364d61d091fcbf1a1cbd6287';
test('only the exact SEO insertion restores each historical OGE page', () => {
  const {pages} = require('./fixtures/oge-seo-descriptions.json');
  const sha = value => require('node:crypto').createHash('sha256').update(value).digest('hex');
  assert.equal(Object.keys(pages).length, 31);
  for (const [file, rule] of Object.entries(pages)) {
    const current = fs.readFileSync(path.join(ROOT, file));
    const bytes = require('./seo-preservation.cjs').beforeMetadata(file, current);
    const source = bytes.toString('utf8');
    assert.equal(restoreSeoDescription(file, current.toString()+'!'), current.toString()+'!', file);
    const tag = bytes.subarray(rule.offset, rule.offset + rule.length).toString('utf8');
    assert.equal(sha(bytes), rule.after, file);
    const prior = restoreSeoDescription(file, source);
    assert.equal(sha(prior), rule.before, file);
    assert.equal(prior, source.replace(tag, ''), file);
    assert.equal(restoreSeoDescription('wrong.html', source), source);
    for (const edited of [prior, source + '!', source.replace(tag, tag.repeat(2)), source.replace(tag, tag.slice(1))]) {
      assert.notEqual(edited, source);
      assert.equal(restoreSeoDescription(file, edited), edited, file);
    }
  }
});

test('independent lessons preserve the exact preceding HTML and reject partial revisions', () => {
  const rules = require('./fixtures/oge-independent-lessons.json');
  const {restoreIndependentLesson} = require('./oge-independent-preservation.cjs');
  // This job has a shallow checkout. Pin the exact Git objects from
  // d94ce3fb3b3e689cb052c8fe47ed0c55e38e3bc5 alongside the SHA-256 checks.
  const previousBlobs = {
    [entries[11]]:'43ab30487014294159cd78518fb733cd7290ce15',
    [entries[24]]:'23cf7f569fd0609a51acf8a1ace7556532380253'
  };
  const sha = value => require('node:crypto').createHash('sha256').update(value).digest('hex');
  assert.deepEqual(Object.keys(rules).sort(), [entries[11], entries[24]]);
  for (const [file, rule] of Object.entries(rules)) {
    const source = restoreSeoDescription(file, fs.readFileSync(path.join(ROOT, file), 'utf8'));
    const prior = restoreIndependentLesson(file, source);
    const objectId = execFileSync('git', ['hash-object', '--stdin'], {cwd:ROOT, input:prior, encoding:'utf8'}).trim();
    assert.equal(objectId, previousBlobs[file], file + ' exact original Git blob');
    assert.equal(sha(source), rule.afterSha256);
    assert.equal(sha(prior), rule.beforeSha256);
    assert.notEqual(prior, source);
    assert.equal(restoreIndependentLesson('wrong.html', source), source);
    assert.equal(restoreIndependentLesson(file, prior), prior);
    for (const {before, after} of [...rule.html, ...rule.scripts.flatMap(script => script.fragments)]) {
      for (const invalid of [before, after + after, '!' + after.slice(1)]) {
        const edited = source.replace(after, () => invalid);
        assert.notEqual(edited, source);
        assert.notEqual(sha(restoreIndependentLesson(file, edited)), rule.beforeSha256);
      }
    }
  }
});
for (const [number, file] of Object.entries(entries)) {
  test(file + ': only the exact optional model includes change', () => {
    const current = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const source = execFileSync('git', ['show', (updates.pages[file]?.sourceCommit || BASE) + ':' + file], {cwd: ROOT, encoding: 'utf8'});
    const baseline = restoreVideoModels(file, source);
    if (updates.pages[file]) assert.equal(require('node:crypto').createHash('sha256').update(baseline).digest('hex'), updates.pages[file].sha256, 'exact committed teaching revision');
    assert.equal(current.split(snippet(number)).length, 2);
    assert.equal(restoreReviewedDrawing(file, restoreVideoModels(file, current)), baseline);
    assert.equal(restoreVideoModels(file, baseline), baseline);
    for (const changed of [snippet(number) + snippet(number), snippet(number).replace('defer', 'async'), snippet(number).replace('data-oge-video-task="' + number + '"', 'data-oge-video-task="0"')]) {
      assert.throws(() => restoreVideoModels(file, current.replace(snippet(number), changed)));
    }
    const outside = current.replace('</head>', '</head><script>void "unreviewed";</script>');
    assert.notEqual(restoreVideoModels(file, outside), baseline, 'extra engine bytes are never normalized');
    if (Number(number) === 15) {
      const helper = '<script defer src="oge-task15-model.js"></script>\n';
      assert.equal(restoreVideoModels(file, current.replace(helper, '')), baseline, 'older published page keeps its original native bytes');
      assert.throws(() => restoreVideoModels(file, current.replace(helper, helper + helper)));
    }
    if (current.includes('data-trainer-download')) {
      const editedPanel = current.replace('Скачать и изменить', 'Изменённая панель');
      assert.throws(() => restoreVideoModels(file, editedPanel), /exact download panel/);
    }
    assert.equal(restoreVideoModels('unrelated.html', current), current, 'wrong route has no inverse');
    assert.throws(() => restoreVideoModels(file, current.replace(snippet(number), '').replace('<body', snippet(number) + '<body')), /head boundary/);
  });
}

test('task22 preserves the original engine around a single, equal-scale graph projection', () => {
  const file = graphScale.file, source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  assert.equal(source.split(graphScale.after).length, 2);
  const start = source.indexOf('class Grapher{'), end = source.indexOf('  clear(){', start);
  const Grapher = require('node:vm').runInNewContext('(' + source.slice(start, end) + '})');
  const graph = new Grapher({setAttribute() {}});
  for (const [xmin, xmax, ymin, ymax] of [[-3, 8, -10, 4], [-8, 6, 1, 5], [-2, 4, -9, 11]]) {
    graph.setRange(xmin, xmax, ymin, ymax);
    const unitX = graph.X(xmin + 1) - graph.X(xmin), unitY = graph.Y(ymin) - graph.Y(ymin + 1);
    assert(unitX > 0 && Math.abs(unitX - unitY) < 1e-8);
    assert(graph.X(xmin) >= 29.999 && graph.X(xmax) <= graph.W - 29.999);
    assert(graph.Y(ymax) >= 29.999 && graph.Y(ymin) <= graph.H - 29.999);
  }
  assert.equal(restoreGraphScale(file, source.replace(graphScale.after, graphScale.after.repeat(2))), source.replace(graphScale.after, graphScale.after.repeat(2)));
});

test('task22 intersection display inverse requires the complete exact renderer and two call sites', () => {
  const {file, fragments} = graphIntersections;
  assert.equal(file, 'trainers/oge-task22-functions-graphs.html');
  assert.equal(graphIntersections.task, 'docs/tasks/TRAINER_DOWNLOADS_STAGE4_20261114.md');
  assert.equal(graphIntersections.sourceBase, '1dea53a92200942bd40712cfed2ce06085d0c892');
  assert.equal(fragments.length, 3);
  // First recover the exact pre-Litres renderer and call sites. Test the
  // original inverse and all its historical mutation probes on that page.
  const current = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const source = restoreLitresEdits(file, current);
  const restored = restoreGraphIntersections(file, source);
  assert.notEqual(restored, source);
  for (const fragment of fragments) {
    assert.equal(source.split(fragment.after).length, 2);
    assert.equal(restored.split(fragment.before).length, 2);
    assert(!restored.includes(fragment.after));
  }
  assert.equal(restoreGraphIntersections(file, restored), restored, 'historical renderer is not altered');
  assert.equal(restoreGraphIntersections('unrelated.html', source), source, 'wrong route has no inverse');

  const historicalPin = require('./fixtures/oge-video-models-native-bytes.json').pages[file].sha256;
  const nativeHash = value => require('node:crypto').createHash('sha256')
    .update(restoreGraphScale(file, restoreVideoModels(file, value))).digest('hex');
  assert.equal(nativeHash(source), historicalPin, 'full original native engine remains sealed');
  assert.equal(nativeHash(current), historicalPin, 'full current graph engine also round-trips');
  for (const fragment of fragments) {
    for (const replacement of [fragment.before, fragment.after.repeat(2), fragment.after.replace('addMeasureH', 'unreviewedMeasureH')]) {
      const changed = source.replace(fragment.after, replacement);
      assert.notEqual(changed, source, 'negative probe actually changes the source');
      assert.equal(restoreGraphIntersections(file, changed), changed, 'partial or altered display delta is not normalized');
      assert.notEqual(nativeHash(changed), historicalPin, 'old full-engine pin rejects the change');
    }
  }
  const changedMath = source.replace('const x=1/(C-m);', 'const x=2/(C-m);');
  assert.notEqual(changedMath, source);
  assert(restoreGraphIntersections(file, changedMath).includes('const x=2/(C-m);'), 'inverse cannot erase an unrelated mathematical edit');
  assert.notEqual(nativeHash(changedMath), historicalPin);
});

test('task17 square and rectangle signs are the only approved change to the native figures', () => {
  const {file, fragments} = require('./fixtures/oge17-right-angles-display.json');
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const original = execFileSync('git', ['show', updates.pages[file].sourceCommit + ':' + file], {cwd: ROOT, encoding: 'utf8'});
  const native = raw => restoreReviewedDrawing(file, restoreVideoModels(file, raw));
  assert.equal(native(source), restoreVideoModels(file, original));
  for (const {after, before} of fragments) {
    for (const replacement of [before, after.repeat(2), after.replace('markRectangle', 'wrongAngles')]) {
      const changed = source.replace(after, replacement);
      assert.notEqual(changed, source);
      assert.equal(restoreReviewedDrawing(file, changed), changed);
      assert.notEqual(native(changed), native(source));
    }
  }
});

test('Litres revisions restore the 41 preceding Git blobs and reject partial or extra changes', () => {
  const edits = require('./fixtures/oge-litres-native-edits.json');
  const {createHash} = require('node:crypto');
  // Git blobs at f6c03dcdffb04e9ddb7baaf49997b67b8bf07332. The workflow may
  // have shallow history, so the earlier object IDs are pinned separately.
  const blobs = {
    "trainers/oge13-inequalities-series.html": "8f0cc8182ba6b36e6d3a266f528f26bf366a9fb2",
    "trainers/oge-1-5-trainers/percent-table-trainer.html": "c1c708092ca4cc3c02ed1a29c8e79320784f0028",
    "trainers/oge-1-5-trainers/practical-variant-buildings.js": "68af209e0b3f5d97e1f8c1288e15f1b03b7e4a36",
    "trainers/oge-1-5-trainers/practical-variant-everyday.js": "dcfd83f8d3685db55cf37fca139db476f7aad095",
    "trainers/oge-1-5-trainers/practical-variant.js": "cb7e1b3d6052f396d709f7f3f1a583e2f8b22687",
    "trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html": "9e44b08ef147d5ec634076a5a62dfe8acfe8f17e",
    "trainers/oge-1-5-trainers/practice-1-5-land-plots.html": "3918fe635afc537dea57224956aa64a53079a3eb",
    "trainers/oge-1-5-trainers/practice-1-5-map.html": "32f055597bdd29ecbc7d4f1b2d3286b574dace67",
    "trainers/oge-1-5-trainers/practice-1-5-paper-sheets.html": "aa76ee03911efa79b10a08e8dc021240de099ded",
    "trainers/oge-1-5-trainers/practice-1-5-roads-grid.html": "e99bbae97627dc1968d51e814fd6645f91cc4594",
    "trainers/oge-1-5-trainers/practice-1-5-stoves.html": "040daea1635c9f49721603630dbedf56eba5462b",
    "trainers/oge-1-5-trainers/practice-1-5-tariffs.html": "03bef4c1841105984da1b737e851d21c9ab09561",
    "trainers/oge-1-5-trainers/practice-1-5-tires.html": "53c7488481b8792e07d7a9613ecd7602d87cb7ca",
    "trainers/oge-basics/multiplication-division/decimal-division-natural.html": "7bd7bbf7a98f51368f70794a6a1cd868205b29d7",
    "trainers/oge-basics/multiplication-division/decimal-divisor-shift.html": "008da3165cbeb85411eede257a82892ebff16427",
    "trainers/oge-basics/multiplication-division/long-division-from-simple-to-decimals.html": "17f7b0a2dbff791ba54dbad33ccad7d1bbb35da2",
    "trainers/oge-basics/multiplication-division/long-division-mixed-checkpoint.html": "87fefce50106a87e811f59c34b91636da28e3408",
    "trainers/oge-basics/multiplication-division/long-division-one-digit.html": "480b449ce6dcbcfaf1b505028e0c4a3d063a7635",
    "trainers/oge-basics/multiplication-division/long-division-quotient-digit.html": "e09730a0798455c84fe8134ee7bd7a6f1ca8099c",
    "trainers/oge-basics/multiplication-division/long-division-two-digit.html": "f217210bd1bca0910c1ccfd4b41065a25986dce1",
    "trainers/oge-basics/multiplication-division/long-division-with-remainder.html": "76396454d0d75a9b043f83450a004d5fa446cfb0",
    "trainers/oge-basics/multiplication-division/long-division-zero-in-quotient.html": "a42399b3df2f931679e53652d1068815c75375a1",
    "trainers/oge-basics/multiplication-division/multiplication-meaning.html": "7ea91d91a499b36345b4ee0ace575a29bd033c81",
    "trainers/oge-basics/percentages/percent-change.html": "332d8a6cbfa61f53b72585bd3e7ad19d09976724",
    "trainers/oge-basics/percentages/percent-choose-question.html": "a8cf77d20247743fd95d396292ccdb1bde8809e6",
    "trainers/oge-basics/percentages/percent-final-checkpoint.html": "3737bcf4d194878c710ffffbbf34cb406fa31835",
    "trainers/oge-basics/percentages/percent-meaning.html": "bbfdbf15116cc4cf03080c59eafd12298e9d4c99",
    "trainers/oge-basics/percentages/percent-of-number-and-whole.html": "7e35b0fab898adf828b46846ad9f92ffafbe959f",
    "trainers/oge-basics/percentages/proportion.html": "c00ad666f98101abc329e3363d3c0bea93af65dd",
    "trainers/oge-task10-probability.html": "3247797685f43f71f0b6e67f780b1c93367a674d",
    "trainers/oge-task12-formulas-trainer.html": "254dd980c0c634c0e069db6b345fc13fd5b97d97",
    "trainers/oge-task14-progressions.html": "9ddc6198936f9fb09d66eabcff679806b1c85384",
    "trainers/oge-task17-quadrilaterals.html": "7240f51914afe498ad7e3aba7c40aa8b2596f60b",
    "trainers/oge-task18-grid.html": "5e145e8e8fa87ebe783ce503d75877f803bffa2d",
    "trainers/oge-task20-equations.html": "7794559859d744f78a450366c5e750312ae637e1",
    "trainers/oge-task21-word-problems.html": "8fa2f72e1b4f3902fef51cd5090ca7c4359f1628",
    "trainers/oge-task22-functions-graphs.html": "eb7a96900e4b1d9f2c84b40afc62522420384ab5",
    "trainers/oge-task23-geometry-calculations.html": "1ce637f9ebfa2f70f90d63d011421d1785888a9d",
    "trainers/oge-task8-powers-roots.html": "3834465c45a7c827ef191f1824218e0d6774d4a9",
    "trainers/oge-task9-equations.html": "b2695918b4fd3b356006e4b30470339bf151135d",
    "trainers/rounding-stepwise.html": "c4e7d861533b2ead3f568c344f8f97686a3b626c"
  };
  assert.deepEqual(Object.keys(edits).sort(), Object.keys(blobs).sort());
  for (const [file, blob] of Object.entries(blobs)) {
    const live = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const source = restoreBookSchool(file, live);
    if (source !== live) assert.equal(restoreBookSchool(file, live + '!'), live + '!');
    const raw = Buffer.from(source);
    const prior = restoreLitresEdits(file, source);
    assert.notEqual(prior, source, file);
    const gitBlob = createHash('sha1').update('blob ' + Buffer.byteLength(prior) + '\0').update(prior).digest('hex');
    assert.equal(gitBlob, blob, file);
    assert.equal(restoreLitresEdits(file, prior), prior);
    assert.equal(restoreLitresEdits('wrong-route.html', source), source);
    const changes = edits[file].changes;
    assert(changes.length > 0);
    // Exercise a partial rollback and a duplicate at every reviewed offset,
    // including pure deletions. Probe an unrelated edit outside that range.
    const reject = edited => {
      assert.notEqual(edited, source);
      assert.equal(restoreLitresEdits(file, edited), edited, file + ': rejected mutation must stay intact');
    };
    reject(source + '\n');
    for (const {offset, before, after} of changes) {
      const left = raw.subarray(0, offset).toString('utf8');
      const right = raw.subarray(offset + Buffer.byteLength(after)).toString('utf8');
      assert.equal(left + after + right, source, file + ': exact UTF-8 fragment');
      reject(left + before + right);
      reject(left + (after || before).repeat(2) + right);
    }
  }
});
