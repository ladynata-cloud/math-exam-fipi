'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {audit,summary,repeatEvidence} = require('./book-evidence.cjs');
const report = audit(), {books,cards} = report;
const root = path.resolve(__dirname,'..');
const files = new Set();
function checkPath(href) {
  if (!href) return;
  const u = new URL(href,'https://mathexam.space');
  assert.equal(u.origin,'https://mathexam.space');
  files.add(u.pathname.slice(1)+(u.pathname.endsWith('/') ? 'index.html' : ''));
}
for (const item of [...cards,...report.separate,...report.catalogue]) checkPath(item.url);
assert.equal(cards.length,new Set(cards.map(t => t.id)).size);
assert.equal(report.summary.routed+report.summary.general,cards.length);
assert.equal(report.summary.cards,84);
assert.equal(report.summary.general,67);
assert.equal(report.separate.length,9);
assert(report.catalogue.every(t => t.coursesHTML));
for (const c of cards) assert(Object.values(books).some(b => b.card === c.id),c.id);
for (const b of Object.values(books)) {
  checkPath(b.url);
  for (const f of b.files) files.add(f);
  assert(b.authors && b.grade && b.subject && (b.year || b.yearConflict),b.id);
  assert.equal(new Set(b.points.map(t => t.id)).size,b.points.length,b.id);
  for (const [i,t] of b.points.entries()) {
    for (const href of [t.url,t.board,t.related,t.next]) checkPath(href);
    assert.equal(t.next,b.points[i+1]?.url || null,b.id);
    assert(t.title && t.toc && t.toc !== 'page-conflict',b.id+' '+t.id);
    if (t.practice !== 'general-only') assert(t.url && t.goal,b.id+' '+t.id);
    assert.equal(t.tested.resume,null);
  }
  for (const n of b.numbers) {
    checkPath(n.url);
    for (const item of [...n.items,...(n.alternatives || [])]) checkPath(item.url);
    if (['author-alternative','index-only','source-gap'].includes(n.status)) assert(!n.items.length);
    else assert(n.items.length,b.id+' '+n.number);
  }
}
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const practice = read('school/topic-practice/course.js');
const {repeat,constructions} = summary(report);
assert.equal(Object.values(repeat).reduce((a,b) => a+b,0),261);
assert(!repeat.unknown);
const wired = practice.includes('function prepareRound()');
for (const [id,point,file,next] of [
  ['source-64',20,'school/merzlyak/grade8.js','/school/merzlyak/#g8/p21'],
  ['nikolsky11-2022','4.1','school/nikolsky11/book.js','/school/nikolsky11/#u4.2']
]) {
  const t = books[id].points.find(t => t.id === point);
  const generator = read(file).includes('function repeat(round)');
  assert.equal(t.next,next);
  assert.equal(t.repeat,!generator ? 'same-steps' : wired ? 'sampled-variants' : 'generator-only',id);
}
// A renamed task with identical answers, a stale second round and a missing
// controller cannot earn the same mark as two distinct rounds.
const steps = n => [1,2,3].map(i => ['q'+n+i,n+i]);
const probe = fn => ({steps:steps(0),extension:{repeat:fn}});
assert.equal(repeatEvidence('',probe(steps)),null);
assert.equal(repeatEvidence(practice,probe(n => steps(n).map(([q],i) => [q,i+1]))),'generator-unverified');
assert.equal(repeatEvidence(practice,probe(() => steps(1))),'generator-unverified');
assert.equal(repeatEvidence(practice,probe(() => [])),'generator-unverified');
assert.equal(repeatEvidence(practice,probe(steps)),wired ? 'sampled-variants' : 'generator-only');

const whole = read('trainers/symmetry-6.html').includes('id="submitDrawing"');
const entryPoints = [
  ['merzlyak6-2022',44,'school/topic-practice/course.js','merzlyak'],
  ['vilenkin6',22,'school/app.js','vilenkin'],
  ['peterson6',55,'school/peterson6/app.js','peterson&item=0']
];
let linked = 0;
for (const [id,n,file,query] of entryPoints) {
  const t = books[id].points.find(t => t.id === n);
  if (!read(file).includes('data-symmetry-lesson')) {
    assert.equal(t.construction,undefined);
    continue;
  }
  linked++;
  assert.equal(t.construction.kind,'supplement');
  assert.equal(t.construction.wholeDrawing,whole ? 'trainer-option' : null);
  const tasks = t.construction.tasks;
  assert.deepEqual(tasks.map(t => t.title),['Треугольник и ось','Точка и центр O','Треугольник и центр O']);
  assert.deepEqual(tasks.map(t => t.url),[2,5,6].map(n => '/trainers/symmetry-6.html?book='+query+'#task-'+n));
  for (const task of tasks) checkPath(task.url);
}
assert.equal(constructions.length,linked);
console.log('BOOK_PRACTICE_OK',repeat,{linked,whole:linked && whole ? linked : 0});
for (const f of files) assert(fs.statSync(path.join(root,f)).isFile(),f);
assert.deepEqual([101,102,103].map(n => books['source-'+n].part),[1,2,3]);
if (books['source-101'].toc === 'checked-edition') {
  assert.deepEqual([101,102,103].map(n => books['source-'+n].points.length),[19,16,17]);
}
assert.equal(books['source-64'].points[19].page,164);
assert.equal(books['source-64'].points[19].url,'/school/merzlyak/#g8/p20');
assert.equal(books['merzlyak6-2022'].points[43].page,259);
assert.equal(books['nikolsky11-2022'].points.find(t => t.id === '4.1').page,89);
assert.equal(books['source-55'].year,2014);
assert.equal(books['merzlyak9-2022'].year,2022);
assert.equal(books['merzlyak-geometry-8-advanced'].points.find(t => t.id === 22).page,158);
const six = books.vilenkin6;
assert.equal(six.points[21].page,142);
assert.equal(six.points[21].paragraph,3);
assert.equal(six.points.filter(t => t.toc === 'page-match').length,44);
assert.deepEqual([six.points.slice(0,44).flatMap(t => t.skills).length,
  ...six.points.slice(44).map(t => t.skills.length)],[185,6,3]);
assert.equal(six.numbers.length,1855);
assert.equal(six.numbers.filter(n => n.status === 'verified-complete').length,2);
assert.equal(six.numbers.find(n => n.number === '2.97').status,'verified-complete');
assert.equal(six.numbers.filter(n => n.kind === 'exercise' && n.status === 'selected').length,123);
assert.equal(six.numbers.filter(n => n.part === 2 && n.items.length).length,0);
assert(!books.vilenkin5.numbers.some(n => n.number.includes('стр.')));
assert.equal(books.peterson6.points[54].part,3);
assert.equal(books.peterson6.points[54].page,140);
assert.equal(books.peterson6.numbers.filter(n => n.number === '1').length,3);
assert.equal(books.peterson6.numbers.filter(n => n.part === 1 && n.status === 'project-complete').length,497);
assert.equal(books['merzlyak-11-base'].numbers.filter(n => n.status === 'source-gap').length,12);
assert(books['atanasyan7-9'].numbers.filter(n => n.kind === 'selfcheck' && n.number === '1').length > 1);
const numbers = books['makarychev8-2024'].numbers;
assert.equal(numbers.length,1340);
const missing = numbers.find(n => n.number === '1076');
assert.equal(missing.status,'author-alternative');
assert.equal(missing.page,238);
assert.deepEqual(missing.alternatives.map(t => t.url),['/school/makarychev8/#lesson/p42/43','/school/makarychev8/#lesson/p42/44']);
assert.equal(numbers.find(n => n.number === '1077').status,'project-complete');
console.log('BOOK_EVIDENCE_OK',report.summary,files.size,'local files checked');
