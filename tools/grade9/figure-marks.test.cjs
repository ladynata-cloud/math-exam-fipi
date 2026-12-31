'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const addMarks = require('../../learning/atanasyan-grade9/figure-marks.js');
const viewer = require('../../geometry-course/textbook/assets/planar-viewer.js');
const data = path.resolve(__dirname, '../../learning/atanasyan-grade9/data');

// Require visible ink for both sides of each square. A line through the vertex
// need not have that vertex as either endpoint, e.g. the height in problem 1291.
function hasRay(model, view, [x, y], direction, size) {
  const [dx,dy] = direction;
  const length = Math.hypot(dx,dy);
  const position = ([a,b]) => ((a-x)*dx + (b-y)*dy) / length;
  const onLine = ([a,b]) => Math.abs((a-x)*dy - (b-y)*dx) / length < 1e-6;
  const intervals = [];
  for (const pair of view.segments.concat(view.dashSegments || [])) {
    const points = pair.map(p=>model.points[p]);
    if (points.every(onLine)) intervals.push(points.map(position).sort((a,b)=>a-b));
  }
  let end = 0;
  for (const [a,b] of intervals.sort((p,q)=>p[0]-q[0])) {
    if (a > end + 1e-6) break;
    end = Math.max(end, b);
  }
  return end >= size - 1e-6;
}

test('chapters X–XV keep right angles on both drawn rays, unlock proof marks and preserve view identities', () => {
  let firstTerm = 0, secondTerm = 0, touched = 0;
  const counts = [];
  const seen = new Set();
  for (const chapter of [10,11,12,13,14,15]) {
    let chapterTotal = 0;
    const {lessons} = JSON.parse(fs.readFileSync(path.join(data, 'chapter-'+chapter+'.json')));
    for (const lesson of lessons) {
      const model = lesson.visualization.model;
      const before = Object.fromEntries(Object.entries(model.views).map(([id,v])=>[id,v.rightAngles?.length || 0]));
      addMarks([lesson]);
      const id = lesson.id.replace('atanasyan-7-9-','');
      assert.deepEqual(viewer.validateModel(model),[],id);
      assert.deepEqual(Object.keys(model.views),Object.keys(before));
      let added = 0;
      for (const [viewName, view] of Object.entries(model.views)) {
        const name = id+' '+viewName;
        const marks = (view.rightAngles || []).slice(before[viewName]);
        const stage = Number(viewName.split('-')[1] || 0);
        added += marks.length;
        chapterTotal += marks.length;
        if (id === 'main-1120-part-2') {
          const origin = view.points.find(key => key.startsWith('O__v'));
          assert.equal(view.rightAngles.some(m=>m.vertex === origin), stage === 2, name);
          assert.equal(model.labels[origin], stage === 2 ? 'A=H' : 'A', name);
          seen.add(id);
        }
        if (id === 'main-1291-part-1') {
          assert.equal(marks.some(m=>m.vertex.startsWith('_foot')), stage>=2, name);
          seen.add(id);
        }
        if (id === 'main-1307-part-1') {
          assert.equal(marks.length, stage>=2 ? 8 : 4, name);
          seen.add(id);
        }
        if (id === 'main-1301-part-2') {
          assert.equal(marks.length,2,name);
          assert.equal(view.angleArcs.length,2,name);
          for (const {vertex,from,to} of view.angleArcs) {
            const [x,y] = model.points[vertex];
            const [u,v] = [from,to].map(k=>Math.atan2(model.points[k][1]-y,model.points[k][0]-x));
            assert(Math.abs(Math.cos(u-v)-Math.cos(Math.PI/6))<1e-7,name);
          }
          seen.add(id);
        }
        if (id === 'selfcheck-chapter-13-12-part-1') {
          assert.equal(marks.length, stage<=1 ? 1 : 0, name+' no mark for the reflex angle');
          seen.add(id);
        }
        for (const {a,b,vertex,size} of marks) {
          const center = model.points[vertex];
          const [u,v] = [a,b].map(k=>model.points[k].map((x,i)=>x-center[i]));
          const cosine = (u[0]*v[0]+u[1]*v[1]) / (Math.hypot(...u)*Math.hypot(...v));
          assert(Math.abs(cosine) < 1e-8,name+' perpendicular at '+vertex);
          for (const ray of [u,v]) assert(hasRay(model,view,center,ray,size),name+' missing ray at '+vertex);
        }
      }
      if (!added && id !== 'main-1120-part-2') continue;
      if (added) touched++;
      // The first term already includes two exercises at the start of XIII.
      if (chapter <= 12 || id === 'main-1174-part-1' || id === 'main-1188-part-1') firstTerm += added;
      else secondTerm += added;
      const once = JSON.stringify(model);
      addMarks([lesson]);
      assert.equal(JSON.stringify(model),once,id+' repeated open');
    }
    counts.push(chapterTotal);
  }
  assert.equal(seen.size,5);
  assert.deepEqual(counts,[129,124,138,528,459,477]);
  assert.equal(touched,125);
  assert.equal(firstTerm,423);
  assert.equal(secondTerm,1432);
});

test('narrower frames show complete circles and preserve the original construction', () => {
  let cropped = 0;
  for (const chapter of [12,13,14,16]) {
    const {lessons} = JSON.parse(fs.readFileSync(path.join(data, 'chapter-'+chapter+'.json')));
    for (const lesson of lessons) {
      const model = lesson.visualization.model;
      const previous = model.bounds, source = structuredClone(model.points);
      addMarks([lesson]);
      if (previous === model.bounds) continue;
      cropped++;
      const {id} = lesson;
      const [left,bottom,right,top] = model.bounds;
      const fits = ([x,y],r=0) => x-r>=left && x+r<=right && y-r>=bottom && y+r<=top;
      for (const [key,point] of Object.entries(model.points)) {
        assert(fits(point),id+' clipped '+key);
        if (!Object.hasOwn(source,key)) continue;
        if (id.endsWith('-1235-part-1') && /^[UW]__v[36]$/.test(key)) {
          // Both ends of the detached scale bar must have the same shift.
          const other = (key[0]==='U'?'W':'U') + key.slice(1);
          assert.equal(point[1]-source[key][1],model.points[other][1]-source[other][1]);
          assert.equal(point[0],source[key][0]);
        } else assert.deepEqual(point,source[key],id+' moved '+key);
      }
      for (const view of Object.values(model.views)) {
        for (const circle of view.circles || []) {
          const [a,b] = [circle.center,circle.through].map(key=>model.points[key]);
          assert(fits(a,Math.hypot(a[0]-b[0],a[1]-b[1])),id+' clipped circle');
        }
      }
      const once = JSON.stringify(model);
      addMarks([lesson]);
      assert.equal(JSON.stringify(model),once,id+' repeated open');
    }
  }
  assert.equal(cropped,76);
});
