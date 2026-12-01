'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../..');
const engine = require(path.join(root,'geometry-course/textbook/assets/engine.js'));
const viewer = require(path.join(root,'geometry-course/textbook/assets/planar-viewer.js'));
require(path.join(root,'assets/geometry-step-views.js'));

test('each grade-nine chapter has every published number, native models and complete theory references', () => {
  const bounds = [[926,997,147], [998,1097,224], [1098,1166,169], [1167,1189,59]];
  const unique = new Set();
  for (const [i,[first,last,count]] of bounds.entries()) {
    const bank = JSON.parse(fs.readFileSync(path.join(root,'learning/atanasyan-grade9/data/chapter-' + (10+i) + '.json')));
    const lessons = bank.lessons.concat(bank.supportingTheory);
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

test('semester topic steps open reviewed cards and the two new checks have independent answers', () => {
  const {topics, lessonId, numeric} = require('../../learning/atanasyan-grade9/semester.js');
  const expected = {
    direction:[3*2,4*3], sum:[-7+4,-3+8], scale:[4*3,10*.5], components:[3-(-2),-3-5],
    distance:[Math.hypot(3,4),Math.hypot(5,12)], circle:[-1+5,2+4],
    trigonometry:[-Math.sqrt(1-(3/5)**2),-Math.sqrt(1-(4/5)**2)],
    triangles:[.5*8*5*.5,.5*6*10*.5], 'sine-law':[5/.5,14*.5],
    'cosine-law':[Math.sqrt(5**2+8**2-5*8),4**2+6**2-4*6], product:[2*3-4,-3+2*5]
  };
  assert.equal(new Set(topics.map(topic=>topic.key)).size,topics.length);
  const banks = new Map();
  for(const topic of topics) {
    if (!banks.has(topic.chapter)) {
      const bank=require('../../learning/atanasyan-grade9/data/chapter-'+topic.chapter+'.json');
      banks.set(topic.chapter,new Set(bank.lessons.filter(card=>card.status==='reviewed').map(card=>card.id)));
    }
    for(const stage of ['theory','practice','independent']) assert(banks.get(topic.chapter).has(lessonId(topic,stage)));
    assert.notEqual(topic.practice, topic.independent);
    assert(topic.hint.length > 15);
    assert.equal(topic.checks.length,2);
    topic.checks.forEach(([question,answer,reason],variant)=>{
      assert(question && reason);
      assert(Math.abs(answer-expected[topic.key][variant])<1e-9);
    });
  }
  assert.deepEqual(topics.map(t=>t.key),Object.keys(expected));
  for(const token of ['−4/5',' -0,8 ', '-8 / 10']) assert.equal(numeric(token),-.8);
  for(const token of ['',' ','abc','1/0','4//5','Infinity']) assert(Number.isNaN(numeric(token)));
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
