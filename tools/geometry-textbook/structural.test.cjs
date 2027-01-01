'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {accepts,quantityTarget,readable}=require('../../geometry-course/textbook/assets/engine.js');
const {ninthRange}=require('../../geometry-course/textbook/assets/grade-routes.js');
const book=require('../../geometry-course/textbook/data/course.json').lessons;
const extra=['area','area-similarity','midpoint','circle'].flatMap(name=>require('../../geometry-course/textbook/data/'+name+'-lessons.json').lessons);
const ninth=Array.from({length:7},(_,i)=>require('../../learning/atanasyan-grade9/data/chapter-'+(10+i)+'.json').lessons);
const works=require('../../learning/ichenskaya-grade7-works/course.json').lessons;
const card=(bank,n)=>bank.find(l=>l.id==='atanasyan-7-9-main-'+n+'-part-1');

test('Equivalent expressions, dimensions, coordinates and angles are checked structurally',()=>{
 const fixtures=[
  [1010,['3 ; 2','( 3 ; 2 )'],['( 2 ; 3 )','3 2','( 3 ; 2 ; 0 )','3 см;2']],
  [1100,['√3 / 2','sqrt ( 3 ) / 2','sqrt(12)/4'],['-√3/2','sqrt(3/2)','sqrt(3)/0']],
  [1138,["60°; 21°47'; 98°13'",'60°;21°47′;98°13′','60; 21:47; 98:13','60°; 21 : 47; 98° 13′'],
    ['60°; 21°74′; 98°13′','60; 98:13; 21:47','60;21,47;98,13','60;21:47;98:13;']],
  [1304,['5 : 2','5 / 2','2,50'],['52','2 : 5','5° 02′','5 2']],
  [1380,['3√5','3*sqrt(5)','3 * sqrt(5) см','sqrt(45)','30√5 мм','0,03√5 м'],
    ['3√5 мм','3√5 см²','3√5°','3√5/0','-3√5','sqrt(45)1','sqrt(4 5)','1+sqrt(45)','Infinity']]
 ];
 for(const [n,correct,wrong] of fixtures){
  const expected=card(ninth.flat(),n).answer.accepted;
  for(const s of correct)assert(accepts(s,expected,n===1380?'см':''),n+' '+s);
  for(const s of wrong)assert(!accepts(s,expected,n===1380?'см':''),n+' '+s);
 }
 assert(!accepts('1 2',['12']));
 assert(accepts('2400 мм ^ 2',['24 см²']));
 assert(!accepts('2400 мм',['24 см²']));
 assert(!accepts('1:60',['2°']));
});

test('Written reasoning stays manual, only single known quantities get a short check',()=>{
 assert.equal(book.filter(quantityTarget).length,274);
 assert.equal(works.filter(quantityTarget).length,22);
 for(const lesson of [...book,...works].filter(quantityTarget)){
  assert.equal(lesson.answer.mode,'manual');
  assert(lesson.help.some(h=>h.id==='compare-result'));
 }
 for(const n of [46,47,324,462])assert.equal(quantityTarget(card(book,n)),null);
 assert.equal(quantityTarget(card(book,41)).unit,'см');
 assert.equal(quantityTarget(card(book,547)).unit,'мм²');
});

test('Every published chapter matches the native route for every part',()=>{
 const seen={main:new Set(),theory:new Set()};
 ninth.forEach((bank,i)=>{
  for(const {id,source} of bank){
   const kind=source.collection;
   if(!seen[kind])continue;
   const n=Number(kind==='main'?source.exercise:source.point);
   assert.equal(ninthRange(kind,n)?.[0],10+i,id);
   seen[kind].add(n);
  }
 });
 assert.equal(seen.main.size,506);
 assert.equal(seen.theory.size,54);
 assert.equal(ninthRange('main',925),undefined);
 assert.equal(ninthRange('theory',83),undefined);
});

test('Rendered statements, hints and steps from every JSON bank preserve numbers and use readable spaces',()=>{
 for(const lesson of [...book,...extra,...ninth.flat(),...works]){
  const source=JSON.stringify([lesson.statement,lesson.help,lesson.steps]);
  const presentation=readable(source);
  assert.doesNotMatch(presentation,/[А-Яа-яЁё=·]\d|ABC111°|При внутренним касании|При r < OH она не имела/u,lesson.id);
  assert.deepEqual(presentation.match(/\d+/gu),source.match(/\d+/gu),lesson.id);
 }
 const text=n=>readable(JSON.stringify(card(book,n)));
 assert.match(text(62),/∠ABC = 111°/u);
 assert.match(text(462),/Их 3, а диагоналей 2/u);
 assert.match(text(737),/При r < OH она не имеет/u);
 assert.match(text(751),/При внутреннем касании/u);
});
