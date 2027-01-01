'use strict';
// A new investigation preview opts into 300 px; all existing callers retain
// the 360 px minimum. Restore the exact earlier visibility build before
// undoing the optional sizing amendment for historical gates.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const FILE = 'stereo-course/assets/task-scene-viewer.js';
const BEFORE = '91ef00cd15e0e831fa835c089116e5150813ce0bd6554280d3e9f76a5c547f64';
const AFTER = '7681c481f3ee217a06e6714e01b113873494cb1e28ed712bec7bcbba5d7c3cea';
const AFTER_RIGHT_ANGLES = '2571e7958fde3156d768fdcd53d1f5242d48f95ecb37256aec8f46ec47265fe6';
const AFTER_INCIDENT_EDGES = 'c9938e754ddb0b7e7a2a43e3a820ffdc2312a7f4dfebe712dd504c4aa7e9f5ec';
const AFTER_PROOF_LABELS = '4280f3dc61c5b07b1f8fe2b873e566c6cf1ba0d4aef955b7d9a10806cdcb1859';
const AFTER_GENERATED_LABEL_SCOPE = 'b470d401ac2b59f3e50cf0ddd74a9ad7a4c945d2a49e2ffbdbbf06173be27a78';
const STYLE = 'stereo-course/assets/task-scenes.css';
const BEFORE_PROOF_LAYOUT = '1100ff4d47f419db531fc8f08d923e910c297413de4ccc572abe340a18fe972d';
const AFTER_PROOF_LAYOUT = '2a573156d2fda93ab87159e609fcdefb8bcff58142787cd77801e7d2113bd1ea';
const BEFORE_RIGHT_ANGLES = '961453baafc1c04692e9c12561da53da6e026913dafad798aa7bfeae2661ebd0';
const COMPOSED_AFTER = 'da984d3f7fc90c8fa8396dd12d0032cb350057772597b3e330d76bbfa57243ab';
const COMPOSED_BEFORE = 'da832009a652165c1d673d14237a5df04c34937fd858e2ed5971dbf5c3e1ec86';
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const before = '      viewportHeight = Math.max(360, Math.min(680, viewportWidth * .76));';
const after = '      const minimum = options.compactPreview ? 300 : 360;\n      viewportHeight = Math.max(minimum, Math.min(680, viewportWidth * .76));';
// Only the authored-label predicate and the appended proof/mobile rules
// changed. Pin the complete new assets before reversing either amendment.
function beforeProofPresentation(file, bytes) {
  if (file === STYLE) {
    assert.equal(hash(bytes), AFTER_PROOF_LAYOUT, 'exact reviewed visibility migration / proof layout: ' + file);
    const suffix = '\n/* The map link must not shrink or clip its last line on phones. */';
    const start = bytes.indexOf(suffix);
    assert(start > 0 && start === bytes.lastIndexOf(suffix), 'one appended proof layout block');
    const restored = bytes.subarray(0, start);
    assert.equal(hash(restored), BEFORE_PROOF_LAYOUT, 'all preceding visibility styles restored');
    return restored;
  }
  if (file !== FILE) return bytes;
  assert.equal(hash(bytes), AFTER_GENERATED_LABEL_SCOPE, 'exact reviewed visibility migration / generated labels: ' + file);
  // Only generated meshes opt into the exhaustive label map. Reconstruct
  // the intermediate predicate for its own receipt, never as a live input.
  const scoped = `      const visible = [...new Set([...data.baseNames, ...focused])].filter(name =>
        // Generated meshes opt into an exhaustive label map. Textbook maps
        // only override names, including points revealed by a construction.
        source.explicitLabelsOnly ? !!source.labels?.[name] : !name.startsWith('_') || source.labels?.[name]);`;
  const predicate = `      const visible = [...new Set([...data.baseNames, ...focused])].filter(name =>
        // Focus changes line and face emphasis, never the author's decision
        // to leave mesh vertices and auxiliary intersections unlabelled.
        source.labelNames ? !!source.labels?.[name] : !name.startsWith('_') || source.labels?.[name]);`;
  const previous = "      const visible = [...new Set([...data.baseNames, ...focused])].filter(name => !name.startsWith('_') || source.labels?.[name]);";
  const source = bytes.toString('utf8').replace(scoped, predicate);
  assert.equal(hash(source), AFTER_PROOF_LABELS, 'restore the exact first label amendment');
  assert.equal(source.split(predicate).length, 2, 'one authored-label predicate');
  const restored = Buffer.from(source.replace(predicate, previous));
  assert.equal(hash(restored), AFTER_INCIDENT_EDGES, 'incident-edge correction and every preceding renderer byte restored');
  return restored;
}
// Current-file readers must reject rollbacks. The standalone preview inverse
// below also supports the exact archived combinations used by composition tests.
function beforeCurrentPreview(file, bytes) {
  return beforeCompactPreview(file, beforeProofPresentation(file, bytes));
}
function beforeCompactPreview(file, bytes) {
  if (file !== FILE) return bytes;
  if (hash(bytes) === AFTER_GENERATED_LABEL_SCOPE) bytes = beforeProofPresentation(file, bytes);
  if (hash(bytes) === AFTER_INCIDENT_EDGES) {
    // Reconstruct the exact preceding renderer for the frozen preview checks.
    const source = bytes.toString('utf8');
    const begin = source.indexOf('        // A polygon cannot hide its own boundary.');
    const end = source.indexOf('        for (const part of parts)', begin);
    assert(begin >= 0 && end > begin, 'exact geometric boundary correction');
    const original = '        const parts = visibilityParts(rotated(sub(a, data.center)), rotated(sub(b, data.center)), [...surfaces, ...sphereSurfaces], data.radius * 1e-8);\n';
    bytes = Buffer.from(source.slice(0, begin) + original + source.slice(end));
    assert.equal(hash(bytes), AFTER_RIGHT_ANGLES, 'every preceding renderer byte restored');
  }
  const current = hash(bytes);
  assert(current === AFTER || current === COMPOSED_AFTER || current === AFTER_RIGHT_ANGLES, 'exact reviewed visibility migration / harmonization preview: ' + file);
  const text = bytes.toString('utf8');
  assert.equal(text.split(after).length, 2, 'exact one opt-in compact preview amendment');
  const restored = Buffer.from(text.replace(after, before));
  assert.equal(hash(restored), current === AFTER ? BEFORE : current === COMPOSED_AFTER ? COMPOSED_BEFORE : BEFORE_RIGHT_ANGLES, 'all original viewer bytes and default sizing remain frozen');
  return restored;
}
module.exports = {beforeCurrentPreview, beforeProofPresentation, beforeCompactPreview, FILE, STYLE, BEFORE, BEFORE_RIGHT_ANGLES};
