'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const bank = require('../trainers/vpr-math/data');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

function landing(t) {
  const dom = new JSDOM(read('vpr/index.html'), {url:'https://mathexam.space/vpr/',runScripts:'outside-only'});
  t.after(() => dom.window.close());
  const {window} = dom;
  const doc = window.document;
  for (const script of doc.scripts) {
    if (script.src.includes('/trainers/vpr-math/')) window.eval(read(new URL(script.src).pathname.slice(1)));
    else if (!script.src && !script.type) window.eval(script.textContent);
  }
  return doc;
}

test('route metrics, quick checks and course schema follow the same VPR bank', t => {
  const doc = landing(t);
  const data = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent);
  assert.equal(data.breadcrumb['@type'],'BreadcrumbList');
  assert.equal(data.mainEntity['@type'],'ItemList');
  assert.equal(data.mainEntity.numberOfItems,bank.routes.length);
  assert.equal(data.mainEntity.itemListElement.length,bank.routes.length);
  const select = doc.querySelector('[data-vpr-level]');
  assert.deepEqual([...select.options].map(option => option.value),bank.routes.map(r => r.id));
  for (const [index,route] of bank.routes.entries()) {
    const card = doc.getElementById(route.id);
    const path = '/trainers/vpr-math/index.html?route=' + route.id;
    const count = route.lessonIds.reduce((sum,id) => sum + bank.lessons.find(l => l.id === id).tasks.length,0);
    assert.deepEqual(card.querySelector('small').textContent.match(/\d+/g).map(Number),[route.lessonIds.length,count]);
    assert.equal(card.querySelector('.vpr-open').getAttribute('href'),path);
    assert.equal(card.querySelector('.vpr-quick').getAttribute('href'),path + '&view=quick');
    const {position,item} = data.mainEntity.itemListElement[index];
    assert.equal(position,index + 1);
    assert.equal(item['@type'],'Course');
    assert.equal(item.isAccessibleForFree,true);
    assert(item.educationalLevel.includes(route.grade + ' класс'));
    assert.equal(item.url,card.querySelector('.vpr-open').href);
  }
  for (const a of doc.querySelectorAll('a[href^="#"]')) assert(doc.getElementById(a.hash.slice(1)),a.hash);
  for (const a of ['/pedagogam/','/lessons/','/learning/','/oge/','/ege-baza/','/ege-profil/']) {
    assert(doc.querySelector('a[href="'+a+'"]'),a);
  }
});

test('every card opens the correct grade and level on the interactive map', t => {
  const doc = landing(t);
  for (const route of bank.sources.routes) {
    const card = doc.getElementById(route.route_id);
    const map = doc.querySelector('[data-vpr-map]');
    const paper = card.querySelector('.vpr-paper');
    assert.deepEqual(paper.querySelector('span').textContent.match(/№ (\d+–\d+)/g),
      route.parts.map(pair => '№ ' + pair.join('–')));
    paper.querySelector('a').click();
    assert.equal(doc.querySelector('[data-vpr-level]').value,route.route_id);
    assert.equal(map.dataset.vprMap,route.route_id);
    assert.equal(map.querySelectorAll('[data-vpr-part]').length,route.task_count);
    map.querySelector('[data-exam-part="2"]').click();
    assert.equal(map.querySelectorAll('[data-vpr-part]:not([hidden])').length,route.slots.filter(s => s.part === 2).length);
    for (const link of map.querySelectorAll('a')) {
      const params = new URL(link.href).searchParams;
      assert.equal(params.get('route'),route.route_id);
      const lesson = bank.lessons.find(l => l.id === params.get('lesson'));
      assert(lesson.routes.includes(route.route_id));
      if (params.has('task')) assert(lesson.tasks.some(task => task.id === params.get('task')));
    }
  }
});

test('triangle trial preserves area, moves its altitude and resets without writing course progress', t => {
  const doc = landing(t);
  const vertex = doc.getElementById('vertex');
  const note = doc.getElementById('area-note');
  const question = note.textContent;
  const original = doc.getElementById('triangle').getAttribute('points');
  for (const step of [1,2,3,4,5]) {
    vertex.value = step;
    vertex.dispatchEvent(new doc.defaultView.Event('input'));
    const [left,y,x,top,right,base] = doc.getElementById('triangle').getAttribute('points').split(/[ ,]/).map(Number);
    assert.equal(y,base);
    assert.equal(x,left + 24 * step);
    assert.equal((right-left)*(y-top)/(2*24*24),12);
    assert.equal(doc.getElementById('altitude').getAttribute('transform'),'translate(' + x + ' 0)');
    assert.match(note.textContent,/12/);
  }
  doc.getElementById('area-reset').click();
  assert.equal(note.textContent,question);
  assert.equal(doc.getElementById('triangle').getAttribute('points'),original);
  assert.equal(doc.defaultView.localStorage.length,0);
});
