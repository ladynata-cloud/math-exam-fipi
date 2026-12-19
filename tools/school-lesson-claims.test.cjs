'use strict';
// Run with node tools/school-lesson-claims.test.cjs and jsdom installed.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.join(__dirname,'..'),school=path.join(root,'school');
const dom=new JSDOM(fs.readFileSync(path.join(school,'index.html'),'utf8'),{
 url:'https://fixture.test/school/index.html#courses',runScripts:'outside-only',pretendToBeVisual:true
});
const w=dom.window,d=w.document;
w.scrollTo=()=>{};
w.HTMLElement.prototype.scrollIntoView=()=>{};
for(const script of d.querySelectorAll('script[src]')){
 const file=script.getAttribute('src').split('?')[0];
 w.eval(fs.readFileSync(path.join(file.startsWith('/')?root:school,file),'utf8'));
}
const C=w.WorkshopCurriculum;
for(const [course,size] of [['vilenkin5',134],['vilenkin6',194],['makarychev9',93]]){
 const lessons=C.pathById[course].ids.map(id=>C.byId[id]);
 assert.equal(lessons.length,size);
 for(const l of lessons){
  assert.equal(typeof l.claimTrue,'boolean',l.id);
  assert.notEqual(l.claim,l.alternateClaim,l.id);
  for(const s of [l.claim,l.alternateClaim]){
   assert(s?.trim()&&!l.explanation.startsWith(s)&&s!==l.misconception,l.id);
   assert(!/[\[\]~]/.test(s),l.id);
  }
  assert(l.claimCheck?.length>=15&&l.claimCheck!==l.explanation,l.id);
 }
 for(const parity of [0,1]){
  const group=lessons.filter(l=>l.point%2===parity);
  const fraction=group.filter(l=>l.claimTrue).length/group.length;
  assert(fraction>0.25&&fraction<0.75,course+' parity '+parity);
 }
}
const go=async route=>{w.location.hash=route;await new Promise(r=>setTimeout(r,20));};
const click=value=>d.querySelector('[data-cmd=claim][data-value="'+value+'"]').click();
const feedback=()=>d.querySelector('#claim-feedback').textContent;
(async()=>{
 for(const [id,trueExample] of [['v5f-fraction-same-add','2/7 + 3/7 = 5/7.'],['v6f-percent-part','118% от 350 больше 350.'],['v6f-subtract-negative','7 − (−4) можно переписать как 7 + 4.'],['m9f-negative-compare','−√10 меньше −3.']]){
  const lesson=C.byId[id];
  await go('lesson/'+id);
  assert.equal(lesson.claimTrue?lesson.claim:lesson.alternateClaim,trueExample);
  const question=d.querySelector('#claim-feedback').closest('section');
  const before=JSON.parse(w.localStorage.getItem(w.WorkshopState.KEY)).events.length;
  assert(question.textContent.includes(lesson.claim.replaceAll('/', '')),id);
  click(!lesson.claimTrue);
  assert(feedback().startsWith('Проверь свой выбор.')&&feedback().includes(lesson.claimCheck),id);
  click(lesson.claimTrue);
  assert(feedback().startsWith('Да,')&&feedback().includes(lesson.claimCheck),id);
  assert.equal(JSON.parse(w.localStorage.getItem(w.WorkshopState.KEY)).events.length,before);
 }
 console.log('PASS 421 pairs, both point parities in all three courses, four DOM journeys, no credit for a claim');
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>w.close());
