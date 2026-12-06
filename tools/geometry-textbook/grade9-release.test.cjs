'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../..');
const engine = require(path.join(root,'geometry-course/textbook/assets/engine.js'));
const viewer = require(path.join(root,'geometry-course/textbook/assets/planar-viewer.js'));
require(path.join(root,'assets/geometry-step-views.js'));
const addMarks = require('../../learning/atanasyan-grade9/figure-marks.js');

test('each grade-nine chapter has every published number, native models and complete theory references', () => {
  const bounds = [[926,997,147], [998,1097,224], [1098,1166,169], [1167,1189,59]];
  const unique = new Set();
  for (const [i,[first,last,count]] of bounds.entries()) {
    const bank = JSON.parse(fs.readFileSync(path.join(root,'learning/atanasyan-grade9/data/chapter-' + (10+i) + '.json')));
    const lessons = bank.lessons.concat(bank.supportingTheory);
    addMarks(lessons);
    const entries = lessons.map(({id,revision,kind,title,status,source}) => ({id,revision,kind,title,status,source}));
    const bundle = global.GeometryStepViews.prepare({catalog:{schemaVersion:1,inventoryComplete:false,book:bank.book,entries},lessons});
    const checked = engine.inspectBundle(bundle.catalog, bundle.lessons, {sceneViewer:viewer});
    assert.deepEqual(checked.issues, []);
    assert.equal(checked.available.size, lessons.length);
    assert.equal(bank.lessons.length, count);
    for (const lesson of bank.lessons) {
      assert(!unique.has(lesson.id),lesson.id);
      unique.add(lesson.id);
    }
    const numbers = new Set(bank.lessons.filter(lesson => lesson.source.collection==='main').map(lesson=>Number(lesson.source.exercise)));
    assert.deepEqual([...numbers].sort((a,b)=>a-b),Array.from({length:last-first+1},(_,i)=>first+i));
    for (const number of numbers) assert(checked.available.has('atanasyan-7-9-main-'+number+'-part-1'));
    function checkReferences(node) {
      if (!node || typeof node !== 'object') return;
      for (const ref of (node.theoryIds || []).concat(node.theoryId || [])) {
        assert.equal(checked.available.get(ref)?.kind,'theory',ref);
      }
      for (const child of Object.values(node)) checkReferences(child);
    }
    checkReferences(lessons);
  }
  assert.equal(unique.size,599);
});

test('the nine scalar geometry problems describe the actual figure and the neighbouring vector lesson retains its vector annotation', () => {
  const rows = require('../../learning/atanasyan-grade9/data/chapter-10.json').lessons;
  const captions = require('./grade9-figure-descriptions.json');
  for (const [number, [caption, description]] of Object.entries(captions)) {
    const figure = rows.find(row => row.id === 'atanasyan-7-9-main-'+number+'-part-1').visualization;
    assert.equal(figure.caption, caption);
    assert.equal(figure.model.description, description);
    assert.doesNotMatch(figure.caption+' '+figure.model.description, /стрелк|остри|начало вектора/i);
  }
  const figures = Object.fromEntries(rows.map(row=>[row.id,row.visualization]));
  assert.match(figures['atanasyan-7-9-main-997-part-1'].caption,/биссектрисы AP и BP/);
  assert.match(figures['atanasyan-7-9-main-997-part-1'].model.description,/PH, PK и PS/);
  assert.match(figures['atanasyan-7-9-main-988-part-1'].model.description,/вектора/);
});

function rayIsDrawn(model, view, vertex, towards, size) {
  const dx = towards[0] - vertex[0], dy = towards[1] - vertex[1];
  const length = Math.hypot(dx, dy);
  const along = ([x,y]) => ((x - vertex[0])*dx + (y - vertex[1])*dy)/length;
  const offset = ([x,y]) => Math.abs((x - vertex[0])*dy - (y - vertex[1])*dx)/length;
  const intervals = [];
  for (const [first,last] of view.segments.concat(view.dashSegments || [])) {
    const a = model.points[first], b = model.points[last];
    if (offset(a) > 1e-6 || offset(b) > 1e-6) continue;
    intervals.push([Math.min(along(a),along(b)), Math.max(along(a),along(b))]);
  }
  let covered = 0;
  for (const [lo,hi] of intervals.sort((a,b)=>a[0]-b[0])) {
    if (lo > covered + 1e-6) break;
    covered = Math.max(covered, hi);
  }
  return covered >= size - 1e-6;
}

test('reviewed square marks sit on two shown perpendicular rays and respect the proof step', () => {
  let added = 0;
  for (const chapter of [10,11,12,13]) {
    const bank = JSON.parse(fs.readFileSync(path.join(root,'learning/atanasyan-grade9/data/chapter-'+chapter+'.json')));
    for (const lesson of bank.lessons) {
      const model = lesson.visualization.model;
      const before = Object.fromEntries(Object.entries(model.views).map(([k,v]) => [k, v.rightAngles?.length || 0]));
      addMarks([lesson]);
      for (const [key,view] of Object.entries(model.views)) {
        const marks = (view.rightAngles || []).slice(before[key]);
        if (lesson.id.endsWith('-997-part-1')) assert.equal(marks.length, key.endsWith('-3') ? 0 : 3);
        if (lesson.id.endsWith('-1165-part-1')) assert.equal(marks.length, key.endsWith('-3') ? 0 : 1);
        if (lesson.id.endsWith('-1120-part-2') && ['neutral','step-1','case-1'].includes(key)) {
          const origin = view.points.find(id=>id.startsWith('O__v'));
          assert.equal(model.labels[origin],'A');
          assert(!(view.rightAngles || []).some(mark=>mark.vertex===origin),'classification stays hidden before comparison');
        }
        if (lesson.id.endsWith('-1188-part-1')) {
          const expected = key.endsWith('-3') ? 5 : key.endsWith('-2') ? 4 : 0;
          assert.equal(marks.length, expected);
        }
        for (const {vertex,a,b,size} of marks) {
          const center = model.points[vertex], first = model.points[a], second = model.points[b];
          const ux = first[0]-center[0], uy = first[1]-center[1], vx = second[0]-center[0], vy = second[1]-center[1];
          const where = lesson.id+' '+key+' '+vertex;
          assert(Math.abs(ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy)) < 1e-8, where+' right angle');
          assert(rayIsDrawn(model,view,center,first,size) && rayIsDrawn(model,view,center,second,size), where+' both rays visible');
          added++;
        }
      }
      const once = JSON.stringify(model.views);
      addMarks([lesson]);
      assert.equal(JSON.stringify(model.views),once,'no duplicate on a repeated open');
    }
  }
  assert.equal(added,423,'all reviewed square additions across the four chapters');
});
