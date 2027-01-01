'use strict';
const {restoreSeoDescription} = require('./oge-seo-preservation.cjs');
const {restoreLitresEdits} = require('./oge-litres-preservation.cjs');
// Invert only the nine reviewed, additive lesson includes. The historical
// candidate/engine hashes remain the authority for every other byte.
const assert = require('node:assert/strict');
const {restoreTrainerDownload} = require('./trainer-download-preservation.cjs');
const {restoreIndependentLesson} = require('./oge-independent-preservation.cjs');
const {restoreBookSchool} = require('./oge-school-preservation.cjs');
const {graphScale} = require('./fixtures/oge-video-models-native-bytes.json');
const heightLesson = require('./fixtures/oge22-height-lesson.json');
const graphIntersections = require('./fixtures/oge22-intersections-display.json');
const quadrilateralAngles = require('./fixtures/oge17-right-angles-display.json');
const proofAngles = require('./fixtures/oge24-proof-angles-display.json');
const entries = Object.freeze({
  11: 'trainers/oge-task11-graphs-trainer.html',
  15: 'trainers/oge-task15-triangles.html',
  16: 'trainers/oge-task16-circle.html',
  17: 'trainers/oge-task17-quadrilaterals.html',
  19: 'trainers/task19-trainer.html',
  22: 'trainers/oge-task22-functions-graphs.html',
  23: 'trainers/oge-task23-geometry-calculations.html',
  24: 'trainers/oge-task24-proofs.html',
  25: 'trainers/oge-task25-geometry.html'
});
const assets = Object.freeze(['trainers/oge-video-models.css', 'trainers/oge-video-graphs.js', 'trainers/oge-video-geometry.js', 'trainers/oge-video-models.js']);
const triangleModel = '<script defer src="oge-task15-model.js"></script>\n';
function snippet(number) {
  assert(Object.hasOwn(entries, number), 'Unknown video-model task');
  return '<!-- OGE video-model investigations: standalone practice -->\n'
    + '<link rel="stylesheet" href="oge-video-models.css">\n'
    + '<script defer src="oge-video-graphs.js"></script>\n'
    + '<script defer src="oge-video-geometry.js"></script>\n'
    + '<script defer src="oge-video-models.js" data-oge-video-task="' + number + '"></script>\n'
    + (Number(number) === 15 ? triangleModel : '');
}
function restoreSchoolLesson(file, source) {
  if (file !== entries[15] && file !== entries[16] && file !== entries[23]) return source;
  if (file !== entries[15] || source.includes('oge-task15-model.js')) {
    return restoreBookSchool(file, source);
  }
  // The published task 15 also exists without its optional final script.
  // Reinsert just that line for the two full-page hash checks, then put
  // the page back in the same variant before checking the include block.
  const full = snippet(15);
  const shorter = full.replace(triangleModel, '');
  const candidate = source.replace(shorter, full);
  if (candidate === source) return source;
  const previous = restoreBookSchool(file, candidate);
  if (previous === candidate || !previous.includes(full)) return source;
  return previous.replace(full, shorter);
}
function restoreVideoModels(file, source) {
  const original = restoreSeoDescription(file, String(source));
  const row = Object.entries(entries).find(([, name]) => name === file);
  if (!row) return original;
  const marker = /OGE video-model investigations|oge-video-(?:models|graphs|geometry)|oge-task15-model\.js/;
  if (!marker.test(original)) return original;
  const teaching = restoreTrainerDownload(file, restoreLitresEdits(file, restoreSchoolLesson(file, original)));
  const block = snippet(row[0]);
  const include = Number(row[0]) === 15 && !teaching.includes('oge-task15-model.js') ? block.replace(triangleModel, '') : block;
  assert.equal(teaching.split(include).length, 2, file + ': one exact reviewed video-model include block');
  assert(teaching.includes(include + '</head>'), file + ': video models stay at the reviewed head boundary');
  const restored = teaching.replace(include, '');
  assert(!marker.test(restored), file + ': no altered, duplicate or hidden lesson dependency');
  return restored;
}
function restoreGraphScale(file, source) {
  if (file !== graphScale.file) return source;
  const parts = source.split(graphScale.after);
  // An ambiguous projection must remain untouched, including any later delta.
  if (parts.length !== 2) return source;
  const drawing = restoreGraphIntersections(file, parts.join(graphScale.before));
  return restoreDisplayFragments(file, drawing, heightLesson);
}
function restoreGraphIntersections(file, source) {
  return restoreDisplayFragments(file, source, graphIntersections);
}
function restoreReviewedDrawing(file, source) {
  source = restoreIndependentLesson(file, source);
  if (file === proofAngles.file) return restoreDisplayFragments(file, source, proofAngles);
  return file === quadrilateralAngles.file
    ? restoreDisplayFragments(file, source, quadrilateralAngles)
    : restoreGraphScale(file, source);
}
function restoreDisplayFragments(file, source, rule) {
  if (file !== rule.file) return source;
  const fragments = rule.fragments;
  // Match the whole renderer and both call sites as one exact reviewed delta.
  // Partial edits, duplicates and other engine bytes still fail the old pins.
  if (!fragments.every(fragment => source.split(fragment.after).length === 2)) return source;
  return fragments.reduce((restored, fragment) => restored.replace(fragment.after, fragment.before), source);
}
module.exports = { entries, assets, snippet, restoreVideoModels, restoreGraphScale, restoreGraphIntersections, restoreReviewedDrawing };
