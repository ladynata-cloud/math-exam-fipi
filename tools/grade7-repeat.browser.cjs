'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {openLocal}=require('./trainer-quality/screen.cjs');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
 try{
  const {page,issues}=await openLocal(browser,path.resolve(__dirname,'..'),'ege-baza/path/index.html?practice=1#lesson=grade7-b-mixed-borrow');
  page.setDefaultTimeout(4000);
  const result=await page.evaluate(()=>{
   const D=PathData,P=PathPracticeView,$=q=>document.querySelector(q),state=PathCourse.state();
   const families=[...D.grade7Algebra.families,...D.grade7Foundations.families];
   let transfers=0;
   for(const {id} of families){
    const expect=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
    // Same initial state as a reader who follows this exact link in a clean browser.
    state.serial=11;state.seen={};delete state.lessons[id];
    history.replaceState(null,'','#lesson='+id);window.dispatchEvent(new HashChangeEvent('hashchange'));
    const l=state.lessons[id];
    let prev=D.task(id,l.seed);
    const prompts=new Set([prev.q]);
    for(let i=0;i<9;i++){
     $(i?'#new':'[data-stage="3"]').click();
     const t=D.task(id,l.seed);
     expect(t.params.mode===(prev.params.mode+1)%3,'repeat type '+i);
     expect(!prompts.has(t.q)&&!D.correct(t,prev.a),'stale transfer '+i);
     expect(!$('#hint'),'help in independent work');
     $('#answer').value=t.a;
     $('#answerForm').requestSubmit();
     expect(l.done&&l.independent===i+1,'credit '+i);
     prompts.add(t.q);prev=t;transfers++;
    }
   }
   const mixed=k=>P.study(D.task('grade7-b-mixed-borrow',k));
   for(const [key,text] of [[0,'3 доли'],[1,'4 доли'],[2,'5 долей'],[123,'12 долей']]){
    if(!mixed(key).right.endsWith(text))throw Error('word form '+key);
   }
   return {topics:families.length,transfers};
  });
  assert.deepEqual(result,{topics:16,transfers:144});
  for(const width of [320,375]){
   await page.setViewportSize({width,height:600});
   await page.goto('https://lesson.test/ege-baza/path/index.html?practice=1#lesson=grade7-b-mixed-borrow');
   for(const via of ['model','note','direct']){
    await page.locator('[data-stage="3"]').click();
    await page.locator('#answer').fill('5555');
    if(via==='model'){
     await page.locator('[data-stage="1"]').click();await page.locator('#next').click();
    }else{
     if(via==='note')await page.locator('#next').click();
     await page.locator('[data-stage="2"]').click();
    }
    const input=page.locator('#answer');
    assert.equal(await input.inputValue(),'',via);
    await input.fill('99999');
    await input.press('Enter');
    const visible=async selector=>assert(await page.locator(selector).evaluate(el=>{
     const r=el.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&r.height>0;
    }),selector+' at '+width);
    await visible('#feedback');
    await page.locator('#hint').click();await visible('#hintText');
    assert.equal(await input.inputValue(),'99999');
   }
  }
  assert.deepEqual([...issues],[]);
  console.log('GRADE7_REPEAT_OK',result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
