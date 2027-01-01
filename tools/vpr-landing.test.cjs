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
    if (script.src.includes('/trainers/vpr-math/') || script.src.endsWith('/learning/qr.js')) {
      window.eval(read(new URL(script.src).pathname.slice(1)));
    }
    else if (!script.src && !script.type) window.eval(script.textContent);
  }
  return doc;
}

test('route metrics, quick checks and course schema follow the same VPR bank', t => {
  const doc = landing(t);
  const data = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent);
  for (const heading of [doc.title, doc.querySelector('meta[name="description"]').content, doc.querySelector('h1').textContent]) {
    assert.match(heading,/ВПР 2027 по математике .*5–8 и 10 класс/);
  }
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
    assert.match(item.name,/ВПР 2027/);
    assert.equal(item.isAccessibleForFree,true);
    assert(item.educationalLevel.includes(route.grade + ' класс'));
    assert.equal(item.url,card.querySelector('.vpr-open').href);
  }
  for (const a of doc.querySelectorAll('a[href^="#"]')) assert(doc.getElementById(a.hash.slice(1)),a.hash);
  for (const a of ['/pedagogam/','/lessons/','/learning/','/oge/','/ege-baza/','/ege-profil/']) {
    assert(doc.querySelector('a[href="'+a+'"]'),a);
  }
});

test('first-screen diagnostics form submits the same clean link as each course card', t => {
  const doc = landing(t);
  const form = doc.querySelector('.vpr-start');
  assert.equal(form.method,'get');
  assert(form.querySelector('button[type="submit"]'));
  const picker = form.querySelector('[name="route"]');
  assert.deepEqual([...picker.options].map(o => o.value),bank.routes.map(r => r.id));
  for (const route of bank.routes) {
    picker.value = route.id;
    const target = new URL(form.action);
    target.search = new URLSearchParams(new doc.defaultView.FormData(form));
    assert.equal(target.href,doc.querySelector('#' + route.id + ' .vpr-quick').href);
  }
  assert.match(doc.querySelector('.vpr-steps').textContent,/диагностику.*пяти заданий/);
});

test('level comparisons use the shared curriculum and real tasks from the two levels', t => {
  const doc = landing(t);
  for (const grade of [7,8]) {
    const comparison = doc.querySelector('#levels' + grade);
    const routes = bank.routes.filter(r => r.grade === grade);
    const shared = routes[0].lessonIds.filter(id => routes[1].lessonIds.includes(id));
    assert(comparison.textContent.includes(shared.length + ' общих уроков'));
    assert.match(comparison.textContent,/прогресс/);
    const links = comparison.querySelectorAll('a');
    assert.equal(links.length,2);
    for (const [i,link] of links.entries()) {
      const params = new URL(link.href).searchParams;
      assert.equal(params.get('route'),routes[i].id);
      const lesson = bank.lessons.find(l => l.id === params.get('lesson'));
      assert(routes[i].lessonIds.includes(lesson.id));
      assert(lesson.tasks.some(task => task.id === params.get('task')));
      if (i === 1) assert(!shared.includes(lesson.id));
    }
  }
});

test('extra practice is distinct from core lessons and grade 10 links to both exams', t => {
  const doc = landing(t);
  doc.defaultView.eval(read('trainers/vpr-math/extra.js'));
  const {byRoute,valid} = doc.defaultView.VPRExtra;
  for (const {id} of bank.routes) {
    const links = doc.querySelectorAll('#' + id + ' .vpr-plus a[href*="view=extra"]');
    assert.deepEqual([...links].map(a => a.getAttribute('href')),
      Array.from(byRoute[id],topic => '/trainers/vpr-math/index.html?route=' + id + '&view=extra&topic=' + topic));
    for (const link of links) assert(valid(id,new URL(link.href).searchParams.get('topic'),1));
  }
  for (const path of ['/ege-baza/','/ege-profil/']) assert(doc.querySelector('#g10 a[href="' + path + '"]'));
});

test('every card opens the correct grade and level on the interactive map', t => {
  const doc = landing(t);
  for (const route of bank.sources.routes) {
    const card = doc.getElementById(route.route_id);
    const map = doc.querySelector('[data-vpr-map]');
    const paper = card.querySelector('.vpr-paper');
    assert.match(paper.textContent,/Без калькулятора/);
    assert.equal(parseInt(paper.querySelector('a').textContent.match(/\d+/)[0],10),route.task_count);
    const split = route.slots.every(s => s.full_solution === (s.part === 2));
    assert.match(paper.textContent,split ? /В первой части .*краткий ответ, во второй/ : /В обеих частях/);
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

test('teacher QR shows and downloads only the same public task URL as the copy button', t => {
  const doc = landing(t);
  assert.match(doc.querySelector('.vpr-modes').textContent,/QR-код/);
  doc.defaultView.history.replaceState({},'', '/vpr/?room=example&student=example#private');
  doc.querySelector('#g8u .vpr-paper a').click();
  const row = doc.querySelector('[data-vpr-part="2"] > div');
  const qr = row.querySelector('[data-vpr-qr]');
  const clean = row.querySelector('a').href;
  const target = new URL(clean);
  assert.equal(target.origin + target.pathname,'https://mathexam.space/trainers/vpr-math/index.html');
  assert.equal(target.searchParams.get('route'),'g8u');
  assert.equal(target.hash,'');
  assert.deepEqual([...target.searchParams.keys()],['route','lesson','task','mode']);
  assert.equal(qr.dataset.vprQr,row.querySelector('[data-copy-vpr]').dataset.copyVpr);
  qr.click();
  const dialog = doc.querySelector('dialog[open]');
  assert.equal(dialog.querySelector('.exam-address').href,clean);
  const QR = doc.defaultView.QR;
  const expected = QR.svg(QR.encode(clean),{label:dialog.querySelector('svg').getAttribute('aria-label')});
  assert.equal(decodeURIComponent(dialog.querySelector('[download]').href.split(',')[1]),expected);
  const image = doc.createElement('template');
  image.innerHTML = expected;
  assert(dialog.querySelector('svg').isEqualNode(image.content.firstElementChild));
  dialog.querySelector('button').click();
  assert(!doc.querySelector('dialog[open]'));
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
