'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {audit} = require('./book-evidence.cjs');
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
