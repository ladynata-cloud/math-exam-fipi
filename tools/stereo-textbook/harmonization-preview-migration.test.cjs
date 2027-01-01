'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {beforeProofPresentation, beforeCompactPreview, FILE, STYLE, BEFORE, BEFORE_RIGHT_ANGLES} = require('./harmonization-preview-migration.cjs');
const {assertVisibilityMigration, originals} = require('./visibility-migration.cjs');
const {beforeRightAngles} = require('./right-angle-renderer-migration.cjs');
const {beforeProfileComposition, AFTER: PROFILE_AFTER} = require('./visibility-profile-runtime-migration.cjs');
const {historicalRead} = require('./mobile-layout-migration.cjs');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file));
const bytes = read(FILE), restored = beforeCompactPreview(FILE, bytes);
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const gitBlob = value => crypto.createHash('sha1').update('blob ' + value.length + '\0').update(value).digest('hex');
const incident = beforeProofPresentation(FILE, bytes);
assert.equal(sha256(incident), 'c9938e754ddb0b7e7a2a43e3a820ffdc2312a7f4dfebe712dd504c4aa7e9f5ec');
assert.deepEqual(beforeCompactPreview(FILE, incident), restored, 'previous incident-edge renderer follows its exact earlier chain');
const styles = read(STYLE), previousStyles = beforeProofPresentation(STYLE, styles);
assert.equal(sha256(previousStyles), require('./visibility-migration.json').files[STYLE].afterSHA256);
assert.equal(sha256(previousStyles), require('./sphere-baseline.json').immutableFiles[STYLE]);
assert.deepEqual(historicalRead(STYLE), previousStyles);
assert.equal(beforeCompactPreview(STYLE, styles), styles, 'compact sizing itself does not project styles');
let presentationRejects = 0;
for (const [file, inputs] of [
  [FILE, [incident, Buffer.from(bytes.toString().replace('!!source.labels?.[name]', '!source.labels?.[name]')),
    Buffer.from(bytes.toString().replace('source.explicitLabelsOnly ?', 'source.labelNames ?')),
    Buffer.from(bytes.toString().replace('source.explicitLabelsOnly ?', 'source.explicitLabelsOnly &&'))]],
  [STYLE, [previousStyles, Buffer.from(styles.toString().replace('min-height: 44px; height: auto;', 'min-height: 43px; height: auto;')),
    Buffer.from(styles.toString().replace('stroke:#718780', 'stroke:#718781')), Buffer.concat([styles, styles.subarray(previousStyles.length)])]]
]) {
  for (const input of inputs) {
    assert.notDeepEqual(input, read(file), 'negative control must change the asset');
    const altered = name => name === file ? input : read(name);
    for (const check of [() => beforeProofPresentation(file, input), () => historicalRead(file, altered),
      () => assertVisibilityMigration(file, originals[file], altered)]) {
      assert.throws(check, /exact reviewed visibility migration/);
      presentationRejects++;
    }
  }
}
assert.equal(sha256(restored), BEFORE_RIGHT_ANGLES);
assert.match(restored.toString(), /data-right-angle/, 'undoing compact preview retains the reviewed angle marks');
const repairedProfile = beforeRightAngles(FILE, restored);
assert.equal(sha256(repairedProfile), PROFILE_AFTER, 'angle inverse preserves every repaired profile byte');
assert.equal(sha256(beforeProfileComposition(FILE, repairedProfile)), BEFORE, 'profile inverse restores the unchanged historical renderer');
const repairedPreview = Buffer.from(repairedProfile.toString().replace('      viewportHeight = Math.max(360, Math.min(680, viewportWidth * .76));', '      const minimum = options.compactPreview ? 300 : 360;\n      viewportHeight = Math.max(minimum, Math.min(680, viewportWidth * .76));'));
assert.equal(sha256(beforeCompactPreview(FILE, repairedPreview)), PROFILE_AFTER, 'the separately reviewed profile plus preview variant remains exact');
for (const unknown of [Buffer.concat([restored, Buffer.from('\nUNREVIEWED')]), repairedProfile, Buffer.from(restored.toString().replace('data-right-angle', 'data-unreviewed-angle'))])
  assert.throws(() => beforeRightAngles(FILE, unknown), /exact renderer with right-angle marks/);
// Exercise the same historicalRead path as all three later frozen consumers;
// their old SHA-256/Git-blob literals remain the authorities.
assert.equal(require('./sphere-baseline.json').immutableFiles[FILE], BEFORE);
assert.equal(sha256(historicalRead(FILE)), require('./sphere-baseline.json').immutableFiles[FILE]);
const originalPreview = Buffer.from(historicalRead(FILE).toString().replace('      viewportHeight = Math.max(360, Math.min(680, viewportWidth * .76));', '      const minimum = options.compactPreview ? 300 : 360;\n      viewportHeight = Math.max(minimum, Math.min(680, viewportWidth * .76));'));
assert.equal(sha256(beforeCompactPreview(FILE, originalPreview)), BEFORE, 'the separately reviewed preview-only variant remains valid');
for (const name of ['additional396', 'additional404'])
  assert.equal(gitBlob(historicalRead(FILE)), require('./' + name + '-baseline.json').unchangedFiles[FILE], name + ': original renderer Git blob retained');
for (const input of [
  Buffer.concat([bytes, Buffer.from('\nUNREVIEWED')]),
  Buffer.from(bytes.toString().replace('!incident.includes(index)', 'incident.includes(index)')),
  Buffer.from(bytes.toString('utf8').replace('compactPreview ? 300 : 360', 'compactPreview ? 300 : 200')),
  Buffer.from(bytes.toString('utf8').replace('compactPreview ? 300 : 360', 'compactPreview ? 299 : 360')),
  Buffer.from(bytes.toString('utf8').replace('Math.min(680, viewportWidth * .76)', 'Math.min(681, viewportWidth * .76)')),
  restored
]) {
  assert.throws(() => beforeCompactPreview(FILE, input), /exact reviewed visibility migration/);
  assert.throws(() => historicalRead(FILE, file => file === FILE ? input : read(file)), /exact reviewed visibility migration/);
}
const copyStyle = 'stereo-course/assets/task-scenes-copy.css';
assert.equal(beforeProofPresentation(copyStyle, styles), styles);
assert.equal(historicalRead(copyStyle, () => styles), styles, 'style projection applies only to the exact stylesheet path');
assert.equal(historicalRead('stereo-course/assets/task-scene-viewer-copy.js', () => bytes), bytes, 'projection applies only to the exact renderer path');
require('./visibility-migration.test.cjs');
console.log('ATANASYAN_HARMONIZATION_PREVIEW_MIGRATION_OK: exact preview, proof labels and styles; three later frozen consumers; 12 preview and ' + presentationRejects + ' presentation negative controls; old default and historical visibility guards retained');
