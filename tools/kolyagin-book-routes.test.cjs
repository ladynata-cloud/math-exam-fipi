'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname, '..');
const school = path.join(root, 'school');
const read = file => fs.readFileSync(file, 'utf8');
function openLessons() {
  const context = {window:{}};
  for (const file of ['trainers/tyurin-statistics/content.js','school/kolyagin-practice/practice.js']) {
    vm.runInNewContext(read(path.join(root,file)), context);
  }
  return context.window.MathExamTopicPractice.lessons;
}
const lessons = openLessons();
const editions = new Map([[100,23],[79,24],[56,15],[35,20],[36,19],[15,19],[16,17]]);
const courseCache = new Map();
function targetLesson(directory, key) {
  if (!courseCache.has(directory)) {
    const context = {window:{}};
    vm.runInNewContext(read(path.join(directory,'data.js')),context);
    courseCache.set(directory,Object.values(context.window)[0].lessons);
  }
  return courseCache.get(directory).find(l => l.id === key);
}
test('standalone Muravin practice can load the shared route file without a school curriculum', () => {
  const relative = 'trainers/muravin7/index.html';
  const entry = path.join(root,relative);
  const routeFile = '/school/verified-book-routes.js';
  // The Muravin trainer is supplied by its own course change. On either branch
  // exercise the same standalone script contract, then boot its actual page when present.
  const hasTrainer = fs.existsSync(entry);
  const html = hasTrainer ? read(entry) : '<script defer src="../../school/verified-book-routes.js"></script>';
  const dom = new JSDOM(html,{url:'https://mathexam.space/'+relative+'#lesson/98-1',runScripts:'outside-only'});
  const w = dom.window;
  try {
    assert.equal(w.WorkshopCurriculum,undefined);
    const scripts = [...w.document.querySelectorAll('script[defer][src]')].map(tag=>new URL(tag.src).pathname);
    assert.ok(scripts.includes(routeFile));
    for (const file of scripts.filter(file=>!file.startsWith('/assets/'))) {
      w.eval(read(path.join(root,file)));
    }
    assert.equal(w.WorkshopCurriculum,undefined);
    if (hasTrainer) {
      assert.equal(w.document.querySelector('#lesson').value,'98-1');
      assert.equal(w.MathExamTopicPractice.lessons.size,18);
    }
  } finally {dom.window.close();}
});

test('seven catalogue entries resolve every printed reference to a real exercise', () => {
  const html = read(path.join(school,'index.html'));
  const dom = new JSDOM(html,{url:'https://mathexam.space/school/index.html#books',runScripts:'outside-only'});
  const w = dom.window, doc = w.document;
  w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=()=>{};
  for (const m of html.matchAll(/<script defer src="([^"?]+\.js)/g)) {
    if (!m[1].startsWith('/') || m[1].startsWith('/courses/')) {
      w.eval(read(path.join(m[1].startsWith('/')?root:school,m[1])));
    }
  }
  const catalog = w.WorkshopCurriculum;
  const linkedPractice = new Set();
  for (const [number, count] of editions) {
    const anchor = doc.querySelector('a[href="#book/source-'+number+'"]');
    assert.ok(anchor,'missing catalogue card '+number);
    w.location.hash=anchor.hash; w.dispatchEvent(new w.HashChangeEvent('hashchange'));
    const book = catalog.books.find(b=>b.id==='source-'+number);
    assert.match(book.verifiedSource,/\/algebra\/5\//);
    const rows = [...doc.querySelectorAll('#main article.skill-row')];
    assert.equal(rows.length,count,book.title);
    const printed = new Set();
    for (const [index, row] of rows.entries()) {
      const m = book.mapping[index];
      const label = row.querySelector('.eyebrow').textContent;
      assert.equal(label,m.printLabel+' · с. '+m.page);
      assert.ok(!printed.has(m.printLabel)); printed.add(m.printLabel);
      const link = new URL(row.querySelector('a').href);
      const directory=path.dirname(path.join(root,link.pathname));
      assert.ok(fs.existsSync(path.join(directory,'index.html')));
      const [route, key, task] = link.hash.slice(1).split('/');
      assert.equal(route,'lesson');
      if (directory===school) {
        assert.ok(catalog.byId[key],key);
      } else if (directory===path.join(school,'kolyagin-practice')) {
        const lesson=lessons.get(key);
        assert.ok(lesson,key); assert.equal(lesson.book,number); assert.equal(lesson.page,m.page);
        assert.equal(lesson.point,m.section); assert.ok(catalog.byId[lesson.related],lesson.related);
        linkedPractice.add(key);
      } else {
        const lesson=targetLesson(directory,key);
        assert.ok(lesson?.tasks[Number(task)]?.steps?.length,m.externalPath);
      }
    }
    w.location.hash='#books'; w.dispatchEvent(new w.HashChangeEvent('hashchange'));
  }
  assert.deepEqual(linkedPractice,new Set(lessons.keys()));
  assert.equal(catalog.books.find(b=>b.id==='source-18').publicPath,'/school/alimov10-11/');
  assert.ok(!catalog.books.find(b=>b.id==='source-19').verifiedSource);
  dom.window.close();
});

function expected(id, n) {
  const a=n+1, b=n+2, positive=(n%3)+1;
  switch(id) {
    case '100-18': return [b,-a,4*b+2*a];
    case '79-18': return [b**2,-1/b,1/b**2];
    case '79-19': {
      const factor=2+n%3, total=(b+n+5)*factor;
      return [2*n+7,total,(total+2*factor)/factor-(n+5)];
    }
    case '56-5': {
      const values=Array.from({length:2*n+5},(_,i)=>i-n-3);
      return [Math.min(...values.map(x=>x*x)),Math.max(...values.map(x=>x*x)),Math.min(...values.map(x=>x**3))];
    }
    case '35-2': {
      const r=n%2?-positive:positive;
      const p=x=>x**3-b*x*x+n+4, remainder=p(r), C=(n+4-remainder)/(-r);
      return [r-b,C,remainder];
    }
    case '15-2': return [3*n+5,3*n+5,1+n%5];
    case '15-3':
    case '16-1': return [a*b,a*b,1+n%5];
    case '16-17': {
      const initial=a*positive**2+(2-n);
      return [a,initial-a*positive**2, initial+a*(4-positive**2)];
    }
    default: throw Error(id);
  }
}
test('all three answers of every attainable model instance agree with an independent calculation', () => {
  assert.equal(lessons.size,9);
  for (const [id,lesson] of lessons) {
    for(let n=1;n<=11;n++) {
      const data=lesson.make(n);
      assert.ok(data.rows.length && data.headers.length);
      assert.deepEqual(Array.from(data.questions,q=>q.answer),expected(id,n),id+' variant '+n);
      for (const q of data.questions) assert.ok(q.prompt && q.calculation && q.error);
    }
  }
});
