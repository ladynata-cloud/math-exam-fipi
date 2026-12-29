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
  const bounds = [[926,997,147], [998,1097,224], [1098,1166,169], [1167,1239,190],[1240,1295,111],[1296,1367,145],[1368,1431,71]];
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
  assert.equal(unique.size,1057);
});

test('the nine scalar geometry problems describe the actual figure and the neighbouring vector lesson retains its vector annotation', () => {
  const rows = require('../../learning/atanasyan-grade9/data/chapter-10.json').lessons;
  const captions = require('./captions.json');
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


test('the 2023 edition is complete by number, part and printed pages', () => {
  const chapters = require('../../geometry-course/textbook/source-inventory.json').chapters;
  const nums = new Map(), points = new Set(), reviews = new Set();
  for(let i=10;i<=16;i++) {
    const {lessons} = require('../../learning/atanasyan-grade9/data/chapter-'+i+'.json');
    for(const {id, source:s, review, statement, steps, status} of lessons) {
      assert.equal(status,'reviewed',id);
      assert.equal(review.mathematics,'passed',id);
      assert.equal(s.bookId,'atanasyan-2023-7-9');
      assert.deepEqual(s.printedPages.map(n=>n+1),s.pdfPages,id);
      assert(steps.length>=1 && statement.text.trim().length>0,id);
      const range=i===16?[357,364]:chapters[i-1].printedPages;
      assert(s.printedPages.every(n=>n>=range[0]&&n<=range[1]),id);
      if(s.collection==='theory') points.add(+s.point);
      else if(s.collection==='selfcheck') reviews.add(i+'-'+s.exercise);
      else {
        const part = +id.split('-part-')[1];
        const list=nums.get(+s.exercise)||[];
        list.push(part); nums.set(+s.exercise,list);
      }
    }
  }
  assert.equal(nums.size,506);
  for(let n=926;n<=1431;n++) {
    const list=nums.get(n);
    assert.deepEqual(list.sort((a,b)=>a-b),list.map((_,k)=>k+1),String(n));
  }
  assert.deepEqual([...points].sort((a,b)=>a-b),Array.from({length:54},(_,i)=>i+84));
  for (const info of chapters.slice(9))
    for (let i=1;i<=info.reviewQuestions.count;i++) assert(reviews.has(info.chapter+'-'+i),'missing review '+info.chapter+'-'+i);
  assert.equal(reviews.size,127);
});

test('the cover construction for 1431 has the nine distinct points on the Euler circle',()=>{
  const html=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../school/atanasyan9/index.html'),'utf8');
  const [,x,y,r]=html.match(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/).map(Number);
  const points=[...html.matchAll(/<use href="#dot" x="([^"]+)" y="([^"]+)"/g)];
  assert.equal(new Set(points.map(m=>m[0])).size,9);
  for(const [,a,b] of points) assert(Math.abs(Math.hypot(a-x,b-y)-r)<1e-6);
});
