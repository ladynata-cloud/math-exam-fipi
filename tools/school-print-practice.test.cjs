'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const load=name=>JSON.parse(fs.readFileSync(path.join(root,name)));
const evidence=load('tools/teacher-textbook-coverage.json');
const titles=new Map(load('pedagogam/raboty/manifest.json').map(pack=>[pack.id,pack.title]));
const html=fs.readFileSync(path.join(root,'school/index.html'),'utf8');
const dom=new JSDOM(html,{url:'https://mathexam.space/school/#books',runScripts:'outside-only'});
const w=dom.window; w.TextEncoder=TextEncoder; w.scrollTo=()=>{};
w.HTMLElement.prototype.scrollIntoView=()=>{};
for(const tag of w.document.querySelectorAll('script[defer][src]')){
  const pathname=new URL(tag.src).pathname;
  if(!pathname.startsWith('/assets/'))w.eval(fs.readFileSync(path.join(root,pathname),'utf8'));
}
const main=w.document.querySelector('#main');
function navigate(hash){w.history.replaceState(null,'',hash);w.dispatchEvent(new w.HashChangeEvent('hashchange'));}
function checkBook(book){
  const id='source-'+book.source_number;
  assert.equal(main.querySelectorAll('a[href="#print/'+id+'"]').length,1,id);
  const state=w.WorkshopCurriculum.books.find(b=>b.id===id);
  assert.equal(state.source.sha256,book.source_sha256);
  navigate('#book/'+id);
  assert.equal(main.querySelectorAll('a[href="#print/'+id+'"]').length,1,id+' book entry');
  navigate('#print/'+id);
  assert(main.querySelector('h1').textContent.includes(state.title));
  assert.equal(main.querySelector('a[href="#book/'+id+'"]').textContent,'← К учебнику');
  assert(main.querySelector('a[href="'+state.source.source_url+'"]').textContent.includes(state.source.year));
  const grades=main.querySelectorAll('[data-print-grade]');
  const expectedGrades=Array.from(new Set(book.pack_ids.flatMap(pack=>book.pack_grades[pack]))).sort((a,b)=>a-b);
  assert.deepEqual(Array.from(grades,el=>Number(el.dataset.printGrade)),expectedGrades);
  let count=0;
  for(const section of grades){
    const grade=Number(section.dataset.printGrade);
    const expected=book.pack_ids.filter(pack=>book.pack_grades[pack].includes(grade));
    const rows=section.querySelectorAll('[data-print-topic]');
    assert.deepEqual(Array.from(rows,r=>r.dataset.printTopic),expected);
    for(const row of rows){
      const pack=row.dataset.printTopic,links=Array.from(row.querySelectorAll('a'));
      assert.equal(row.querySelector('h3').textContent,titles.get(pack));
      const note=book.pack_prerequisite_notes?.[pack];
      assert.equal(row.querySelector('p')?.textContent,note);
      assert.deepEqual(links.map(a=>new URL(a.href).pathname),
        ['samostoyatelnaya','kontrolnaya'].map(file=>'/pedagogam/raboty/'+pack+'/'+file+'.pdf'));
      assert.match(links[0].textContent,/Самостоятельная/);assert.match(links[1].textContent,/Контрольная/);
      count+=links.length;
    }
  }
  navigate('#books');
  return count;
}
assert.equal(main.querySelectorAll('a[href^="#print/"]').length,evidence.books.length);
let count=0;
for(const book of evidence.books)count+=checkBook(book);
const available=new Set(evidence.books.map(b=>'source-'+b.source_number));
for(const b of w.WorkshopCurriculum.books){
  if(!available.has(b.id))assert(!main.querySelector('a[href="#print/'+b.id+'"]'));
}
for(const value of ['source-29','source-113','missing']){
  navigate('#print/'+value);assert(!main.querySelector('[data-print-grade]'));
}
console.log(evidence.books.length+' edition paths and '+count+' pupil PDF links checked, including exact grade, source, title and prerequisite text.');
dom.window.close();
