'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('./ege-books-1028/printed-2027.json');
const fromSite = name => path.resolve(__dirname,'..',name);
let count = 0, extra = 0;
for (const [book,numbers,file] of [
  ['base',[1,3,5,6,7,11,14,15,20,21],'ege-baza/experiments/index.html'],
  ['profile',[13,14,15,16,17,18,19],'ege-profil/visual-steps/first.html']
]) {
  const source = fs.readFileSync(fromSite('books/ege/'+book+'.html'),'utf8');
  assert.ok(fs.existsSync(fromSite(file)));
  const chapters = [...source.matchAll(/<article id="n(\d+)">([\s\S]*?)<\/article>/g)];
  assert.equal(chapters.length,registry[book].length);
  for (const [index,[,id,html]] of chapters.entries()) {
    assert.equal(+id,index+1);
    assert.ok(html.includes('href="'+registry[book][index]+'"'),book+' №'+id);
    const added = [...html.matchAll(/class="book-extra-step" href="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(added,numbers.includes(+id)?['/'+file+'#'+id]:[]);
    count++;
    extra+=added.length;
  }
}
assert.equal(extra,17);
console.log('EGE_READER_LINKS_OK',count,'book lessons,',extra,'practice links');

// A catalogue complements the established header return. It keeps the lesson available.
const read = name => fs.readFileSync(fromSite(name),'utf8');
const baseHeader = read('ege-baza/path/index.html').match(/<header>[\s\S]*?<\/header>/)[0];
assert.ok(baseHeader.includes('href="../index.html">← Курс ЕГЭ база</a>'));
assert.ok(baseHeader.includes('href="/ege-baza/#map" target="_blank"'));
const catalog = read('ege-profil/index.html').split('id="course-catalog"')[1];
assert.deepEqual(Array.from(catalog.matchAll(/data-exam-number="(\d+)"/g),m=>+m[1]),Array.from({length:19},(_,n)=>n+1));
for(const page of ['ege-profil/start/index.html','ege-profil/part-two/app.js','books/ege/profile.html','ege-profil/visual-steps/first.html']) {
  assert.ok(read(page).includes('/ege-profil/#course-catalog'),page);
}
for(const page of ['ege-baza/experiments/index.html','books/ege/base.html','ege-baza/inequality-match/index.html']) {
  assert.ok(read(page).includes('/ege-baza/#map'),page);
}
for(const name of ['arifmetika','negative-numbers','rounding-stepwise']) {
  const text=read('trainers/'+name+'.html');
  for (const target of ['/trainers/oge-course/','/ege-baza/#map','/ege-profil/#course-catalog']) assert.ok(text.includes('href="'+target+'"'),name);
}
console.log('EGE_COURSE_CATALOG_OK');
