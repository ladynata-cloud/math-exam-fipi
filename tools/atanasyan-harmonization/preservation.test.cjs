'use strict';
// The task harmonizes the topic workshops. These complete source trees remain
// frozen against the authorized base, including every published model and the
// legacy trainers. Each supplement fixes both digests of every changed file.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const baseline = require('./preservation-baseline.json');
const supplements = [
  require('./preservation-supplement-658.json'),
  require('./preservation-supplement-651.json'),
  require('./preservation-supplement-651-ci.json'),
  require('./preservation-supplement-651-legacy-segments.json'),
  require('./preservation-supplement-693-board.json'),
  require('./preservation-supplement-incident-edges.json'),
  require('./preservation-supplement-810-route.json'),
  require('./preservation-supplement-stereometry.json')
];
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
assert.equal(baseline.schemaVersion, 1);
assert.equal(baseline.base, '5f25f75b6e7178ad1d492c7bcb28ed9e63c97bae');
const [auditSupplement, compositionSupplement, ciSupplement, legacySegmentsSupplement] = supplements;
for (const supplement of supplements) {
  assert.equal(supplement.schemaVersion, 1);
  assert.equal(supplement.base, baseline.base);
}
assert.equal(auditSupplement.sourceCommit, '5d58b20a9aad26fbddc479f038d7df0faa62c68a');
assert.equal(auditSupplement.task, 'GEOMETRY_COURSES_AUDIT_20261118');
assert.deepEqual(Object.keys(auditSupplement.files).sort(), [
  'geometry-course/textbook/assets/engine.js',
  'geometry-course/textbook/assets/grade7-board-engine.js',
  'stereo-course/literacy/app.js',
  ...['course.js', 'lesson-model.js', 'lesson.html', 'lesson.js', 'lessons-a.js', 'lessons-b.js', 'lessons.js'].map(name => 'ege-profil/atanasyan-10-11/' + name)
].sort(), 'only the ten exact previously reviewed files may differ');
assert.equal(compositionSupplement.sourceCommit, '64ce01049377b4289f46979c52f2c50daf84b92f');
assert.equal(compositionSupplement.task, 'FINAL651_APPROVED_COMPOSITION_20261118');
assert.deepEqual(Object.keys(compositionSupplement.files).sort(), [
  'ege-profil/atanasyan-10-11/lessons-a.js',
  'ege-profil/atanasyan-10-11/model.js',
  'stereo-course/literacy/app.js',
  'stereo-course/textbook/schema/lesson.schema.json'
].sort(), 'only the four exact composed right-angle amendments may extend the frozen inventory');
assert.equal(ciSupplement.sourceCommit, 'f5987d9a654d6b0f4ad8d18f5786e8d9f8510b7a');
assert.equal(ciSupplement.task, 'FINAL651_EXACT_RENDERER_SYNC_20261119');
assert.deepEqual(Object.keys(ciSupplement.files), [
  'ege-profil/atanasyan-10-11/model.js'
], 'only the exact generated legacy renderer may be synchronized with the reviewed shared implementation');
assert.equal(legacySegmentsSupplement.sourceCommit, '78853df87a48dddd5a96bf5f2ad4947a9016225b');
assert.equal(legacySegmentsSupplement.task, 'FINAL651_LEGACY_VIEW_SEGMENTS_20261119');
assert.deepEqual(Object.keys(legacySegmentsSupplement.files), ['ege-profil/atanasyan-10-11/model.js']);
assert.deepEqual(Object.keys(supplements[4].files), ['geometry-course/textbook/assets/grade7-board-session.js']);
assert.deepEqual(Object.keys(supplements[5].files), ['ege-profil/atanasyan-10-11/model.js'], 'synchronize only the generated legacy viewer');
const gradeRoute = supplements[6];
assert.equal(gradeRoute.sourceCommit, '229222e32e49440d0b594597c8e9779f23fa4097');
assert.equal(gradeRoute.task, 'ATANASYAN_7_8_ROUTE_BOARD_20261201');
assert.deepEqual(Object.keys(gradeRoute.files), ['geometry-course/textbook/assets/grade7-board-session.js']);
assert.deepEqual(Object.keys(gradeRoute.additions), ['geometry-course/textbook/assets/grade-routes.js']);
const stereometry = supplements[7];
assert.equal(stereometry.sourceCommit, 'c7acfb66b6d7a28a148d5944b973c0dcbf335b2a');
assert.equal(stereometry.task, 'STEREOMETRY_COURSE_QUALITY_20261215');
assert.deepEqual(Object.keys(stereometry.files).sort(),
  ['course.css', 'course.js', 'lesson-model.js', 'lesson.css', 'lesson.html', 'lessons-a.js', 'lessons-b.js']
    .map(name => 'ege-profil/atanasyan-10-11/' + name).sort());
const sphere = require('./preservation-sphere-414.json');
const { ids: sphereIds } = require('../stereo-textbook/additional414-baseline.cjs');
assert.deepEqual(Object.keys(sphere.additions).sort(), [...sphereIds].map(id => 'stereo-course/textbook/lessons/' + id + '.json').sort());
assert.deepEqual(Object.keys(sphere.files).sort(), ['stereo-course/textbook/data/course.json', 'stereo-course/textbook/source-index.json']);
const mixed = require('../stereo-textbook/inscribed-solids.json');
const circumspheres = require('../stereo-textbook/circumspheres.json');
const round = require('../stereo-textbook/round-bodies.json');
const volumes = require('../stereo-textbook/box-volumes.json');
const prismVolumes = require('../stereo-textbook/prism-volumes.json');
const sections = require('../stereo-textbook/cross-sections.json');
const oblique = require('../stereo-textbook/oblique-prisms.json');
const extraCards = Object.fromEntries(Object.entries({...mixed.cards, ...circumspheres.cards, ...round.cards, ...volumes.cards, ...prismVolumes.cards, ...sections.cards, ...oblique.cards}).map(([id,row]) => ['stereo-course/textbook/lessons/' + id + '.json', row.raw]));
const amendmentChains = {};
function appendAmendments(supplement) {
  for (const [file, amendment] of Object.entries(supplement.files)) {
    const chain = amendmentChains[file] ||= [];
    if (chain.length) assert.equal(amendment.beforeSHA256, chain.at(-1).afterSHA256, 'exact amendment chain: ' + file);
    chain.push(amendment);
  }
}
for (const supplement of [...supplements, sphere, mixed, circumspheres, round, volumes, prismVolumes, sections, oblique]) {
  appendAmendments(supplement);
}
// Exact change on the printed proof page in 2eba740cabf5d50258196edd74c60f8b3b06bb19.
// The original 71-file aggregate and all existing negative controls still run.
const printedProof = 'geometry-course/trainers/ch2-p1-t3-proof-sas.html';
assert(!Object.hasOwn(amendmentChains, printedProof));
amendmentChains[printedProof] = [{
  beforeSHA256: '4ac447c31eaf5c2ef98a337aeb690295bd57f4fb93ac4ce439001e584d7f07e3',
  afterSHA256: '1c22f6c4f7ba16e65fd9294ff34cd1c8310d123979768f67870436391182790b'
}];
// Apply this last, including the earlier amendment of the printed proof.
// The original legacy manifest is itself covered by the 71-file digest.
const legacy = require(root + '/geometry-course/data/legacy.json');
const review = require('./preservation-supplement-geometry-review.json');
assert.equal(review.schemaVersion, 1);
assert.equal(review.base, baseline.base);
assert.equal(review.sourceCommit, 'e8bca76d2c7cd9be0852729d6758ba5a7d6b0e4b');
assert.equal(review.task, 'GEOMETRY_REVIEW_20270101');
assert.deepEqual(Object.keys(review.files).sort(), [
  ...legacy.map(item => 'geometry-course/' + item.href),
  'geometry-course/textbook/assets/additional-lessons.js',
  'geometry-course/textbook/assets/engine.js',
  'geometry-course/textbook/assets/grade7-board-engine.js',
  'geometry-course/textbook/assets/grade-routes.js',
  'geometry-course/textbook/data/circle-lessons.json',
  'geometry-course/textbook/data/midpoint-lessons.json',
  'learning/atanasyan-first-steps/app.js',
  'learning/atanasyan-first-steps/style.css'
].sort());
for (const [file, edit] of Object.entries(review.files)) {
  assert.notEqual(edit.beforeSHA256, edit.afterSHA256, 'unchanged file in amendment: ' + file);
}
appendAmendments(review);
// The search descriptions are the only permitted changes to the 70 legacy pages.
// Pin both versions and also prove that removing one tag restores the prior bytes.
const descriptions = require('./preservation-supplement-descriptions.json');
assert.equal(descriptions.schemaVersion, 1);
assert.equal(descriptions.base, baseline.base);
assert.equal(descriptions.sourceCommit, '83900fb2a19f97d1666976603b907612cf3a2bed');
assert.equal(descriptions.task, 'SEO_DESCRIPTIONS_20270101');
assert.deepEqual(Object.keys(descriptions.files).sort(), legacy.map(item => 'geometry-course/' + item.href).sort());
for (const [file, edit] of Object.entries(descriptions.files)) {
  const html = require('../seo-preservation.cjs').beforeMetadata(file, fs.readFileSync(path.join(root, file))).toString();
  const restored = html.replace(/<\/title>\n<meta name="description" content="[^"<>\n]+">\n(?=<link rel="canonical")/, '</title>\n');
  assert.notEqual(restored, html, 'missing description: ' + file);
  assert.equal(hash(restored), edit.beforeSHA256, 'restore exact pre-description file: ' + file);
}
appendAmendments(descriptions);
assert.deepEqual(baseline.groups.map(group => group.group), ['geometry_textbook', 'first_steps', 'legacy_trainers', 'stereo_textbook', 'literacy', 'ege_bridge']);
function filesAt(relative) {
  const name = path.join(root, relative);
  if (fs.statSync(name).isFile()) return [relative];
  return fs.readdirSync(name, {withFileTypes: true}).flatMap(entry => {
    assert(!entry.isSymbolicLink(), 'protected source cannot be replaced by a symlink');
    return filesAt(path.posix.join(relative, entry.name));
  });
}
// Exact digests of the independently verified lesson units and their loader.
const approvedAreaFiles = {
  "geometry-course/textbook/assets/additional-lessons.js": "1114f6deb3feb16910065a5a38cf3f40a9c96c2917c3e61f79126452b82da985",
  "geometry-course/textbook/data/circle-lessons.json": "1f219393e7e647d888dbdd419943618c2349168a91a44c3c4e300c6103a008fb",
  "geometry-course/textbook/data/area-lessons.json": "fa3a34d97b7bb419085b4c3cebdf0a43d6b85f2084dc6775fe745eafedb059b4",
  "geometry-course/textbook/data/area-similarity-lessons.json": "a03d352a79dda749b3ed61d60c1ac40460a4a4e5f5eabdccaadd4bbe9401aa43",
  "geometry-course/textbook/data/midpoint-lessons.json": "e61b548a9e236e0d8dcabb90dc0ca2820b8dd344fb3b6c85a1e9faf9427dbe71"
};
// Task 893 now states the non-vertex hypothesis before the learner starts.
// Keep the released unit's original binding and accept only the new exact unit.
const midpointCorrection = {
  file: 'geometry-course/textbook/data/midpoint-lessons.json',
  beforeSHA256: 'e61b548a9e236e0d8dcabb90dc0ca2820b8dd344fb3b6c85a1e9faf9427dbe71',
  afterSHA256: 'fc19090cb07916adcea019d2adfe75f4cbc672741a2cf3e3af6ff069dae19454'
};
assert.equal(approvedAreaFiles[midpointCorrection.file], midpointCorrection.beforeSHA256);
// The shared download gate also protects the three previously released voice
// additions (#1215, #1218, #1219). Freeze every path and byte from the voice
// subtree of dcaca285c10d798f7caa741e90259ea869293b41, independently from
// the eleven legacy files and their original amendment chains.
const voice = require('./preservation-supplement-voice-1219.json');
const voiceRoot = 'ege-profil/atanasyan-10-11/voice/';
assert.equal(Object.keys(voice).length, 189);
assert.equal(hash(JSON.stringify(voice)), '2ca20eafb636768aaaa35fd9ba1fba092261eb1440df684c4051d41d7e35277a');
assert(Object.hasOwn(voice, voiceRoot + 'index.html'));
for (const name of Object.keys(voice)) {
  assert(name.startsWith(voiceRoot));
  assert(/^(index\.html|media\/[a-f0-9]{18}\.json)$/.test(name.slice(voiceRoot.length)));
}
const newGroups = {
  geometry_textbook: {...approvedAreaFiles, ...gradeRoute.additions},
  stereo_textbook: {...sphere.additions, ...extraCards},
  ege_bridge: voice
};
const viewportStyle = 'geometry-course/textbook/assets/style.css';
function restoreViewportSelector(bytes) {
  // #828 allows the grade navigation between the course nav and textbook.
  const selector = '.course-nav:has(~ #textbook-app .textbook-lesson-header)';
  const css = bytes.toString('utf8');
  assert.equal(css.split(selector).length, 2, 'expected one reviewed textbook navigation selector');
  const restored = Buffer.from(css.replace(selector, '.course-nav:has(+ #textbook-app .textbook-lesson-header)'));
  assert.equal(hash(restored), 'b7f5ef3408a2cd8c0fe82ba33f5a3bddc076b6b7bd6dd5f5424f6f9406dedee5', 'restore the exact pre-828 textbook stylesheet');
  return restored;
}
function verify(group, read = file => fs.readFileSync(path.join(root, file)), extra = []) {
  const files = [...new Set(group.paths.flatMap(filesAt).concat(extra))].filter(file => !group.excluded.includes(file)).sort();
  const additions = newGroups[group.group] || {};
  assert.equal(files.length, group.fileCount + Object.keys(additions).length, group.group + ': exact protected file set size');
  for (const file of Object.keys(additions)) assert(files.includes(file), 'required reviewed addition: ' + file);
  const digest = crypto.createHash('sha256');
  for (const file of files) {
    const bytes = require('../seo-preservation.cjs').beforeMetadata(file, read(file));
    let reviewed = file === viewportStyle ? restoreViewportSelector(bytes) : bytes;
    if (file === voiceRoot + 'index.html') {
      const include = '<script defer src="/learning/site-return.js"></script>\n</head>';
      const html = bytes.toString('utf8');
      assert.equal(html.split(include).length, 2, 'exact reviewed new source: one approved site navigation include');
      reviewed = Buffer.from(html.replace(include, '</head>'));
    }
    const current = hash(reviewed), chain = amendmentChains[file];
    if (Object.hasOwn(additions, file)) {
      const expected = file === midpointCorrection.file ? midpointCorrection.afterSHA256 : additions[file];
      if (chain) assert.equal(chain[0].beforeSHA256, expected, 'original reviewed addition: ' + file);
      assert.equal(current, chain ? chain.at(-1).afterSHA256 : expected, 'exact reviewed new source: ' + file);
      continue;
    }
    if (chain) {
      assert.equal(current, chain.at(-1).afterSHA256, 'exact reviewed amendment: ' + file);
      assert.match(chain[0].beforeSHA256, /^[a-f0-9]{64}$/);
    }
    digest.update(file + '\0' + (chain ? chain[0].beforeSHA256 : current) + '\n');
  }
  assert.equal(digest.digest('hex'), group.sha256, group.group + ': every source path and byte must match the authorized base');
}
for (const group of baseline.groups) verify(group);
const geometry = require(root + '/geometry-course/textbook/data/course.json');
const currentStereo = require(root + '/stereo-course/textbook/data/course.json');
assert.equal(currentStereo.lessons.length, 781);
const stereo = require('../stereo-textbook/additional414-baseline.cjs').previousCourse(currentStereo, require(root + '/stereo-course/textbook/source-index.json'));
const first = require(root + '/learning/atanasyan-first-steps/course.json');
const literacy = require(root + '/stereo-course/literacy/data/course.json');
assert.equal(geometry.lessons.length, 1425);
assert.equal(stereo.lessons.length, 674);
assert.equal(first.lessons.length, 255);
assert.equal(literacy.lessons.length, 36);
assert.equal(legacy.length, 70);
assert.equal(geometry.lessons.reduce((n, lesson) => n + lesson.steps.length, 0), 4951);
assert.equal(stereo.lessons.reduce((n, lesson) => n + lesson.steps.length, 0), 2614);
const sample = baseline.groups.find(group => group.group === 'literacy');
const protectedFile = 'stereo-course/literacy/data/course.json';
assert.throws(() => verify(sample, file => file === protectedFile ? Buffer.from('CHANGED') : fs.readFileSync(path.join(root, file))), /every source path and byte/);
assert.throws(() => verify(sample, undefined, ['stereo-course/literacy/unapproved.json']), /exact protected file set size/);
for (const file of Object.keys(amendmentChains)) {
  const group = baseline.groups.find(group => group.paths.some(prefix => file === prefix || file.startsWith(prefix)));
  assert(group, 'every exact amendment remains inside the original protected inventory');
  const expectedFailure = Object.hasOwn(newGroups[group.group] || {}, file) ? /exact reviewed new source/ : /exact reviewed amendment/;
  assert.throws(() => verify(group, name => name === file ? Buffer.concat([fs.readFileSync(path.join(root, name)), Buffer.from('\nUNREVIEWED')]) : fs.readFileSync(path.join(root, name))), expectedFailure);
}
for (const group of baseline.groups.filter(group => newGroups[group.group])) {
  const sample = Object.keys(newGroups[group.group])[0];
  assert.throws(() => verify(group, file => file === sample ? Buffer.from('CHANGED') : fs.readFileSync(path.join(root, file))), /exact reviewed new source/);
}
const bridge = baseline.groups.find(group => group.group === 'ege_bridge');
const audioSample = Object.keys(voice).find(name => name.startsWith(voiceRoot + 'media/'));
assert.throws(() => verify(bridge, file => file === audioSample ? Buffer.from('CHANGED') : fs.readFileSync(path.join(root, file))), /exact reviewed new source/);
assert.throws(() => verify(bridge, undefined, [voiceRoot + 'media/unapproved.json']), /exact protected file set size/);
const geometryGroup = baseline.groups.find(group => group.group === 'geometry_textbook');
const stylesheet = fs.readFileSync(path.join(root, viewportStyle), 'utf8');
const readModifiedStyle = css => file => file === viewportStyle ? Buffer.from(css) : fs.readFileSync(path.join(root, file));
assert.throws(() => verify(geometryGroup, readModifiedStyle(stylesheet + '\n')), /restore the exact pre-828 textbook stylesheet/);
assert.throws(() => verify(geometryGroup, readModifiedStyle(stylesheet.replace('.course-nav:has(~ #textbook-app', '.course-nav:has(> #textbook-app'))), /expected one reviewed textbook navigation selector/);
const routeFile = Object.keys(gradeRoute.additions)[0];
const repeatedAmendments = [routeFile, midpointCorrection.file];
for (const amended of repeatedAmendments) {
  assert.throws(() => verify(geometryGroup, file => file === amended ? Buffer.from('CHANGED') : fs.readFileSync(path.join(root, file))), /exact reviewed new source/);
}
console.log('ATANASYAN_HARMONIZATION_PRESERVATION_OK ' + JSON.stringify({geometryCards: 1425, stereoCards: currentStereo.lessons.length, preservedStereoCards: stereo.lessons.length, firstSteps: 255, literacy: 36, legacy: 70, protectedFiles: baseline.groups.reduce((n, group) => n + group.fileCount, 0), exactReviewedAmendments: Object.values(amendmentChains).reduce((n, chain) => n + chain.length, 0), amendedFiles: Object.keys(amendmentChains).length, voiceAdditions: Object.keys(voice).length, negativeControls: 6 + repeatedAmendments.length + Object.keys(amendmentChains).length + Object.keys(newGroups).length}));
