
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {openLocal}=require('./trainer-quality/screen.cjs');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
 try{
  const source=process.argv.includes('--offline')?'downloads/trainers/ege-baza-practice/ege-baza-practice.html':'ege-baza/path/index.html';
  const {page,issues}=await openLocal(browser,path.resolve(__dirname,'..'),source+'?practice=1#lesson=grade7-b-mixed-borrow');
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>console.error(e.message));
  const result=await page.evaluate(()=>{
   const D=window.PathData,P=window.PathPracticeView;
   const ids=[],bad=(label)=>{throw Error(label);};
   let tasks=0,steps=0,traps=0;
   for(const group of [D.grade7Algebra,D.grade7Foundations])for(const meta of group.families){
    const id=meta.id;ids.push(id);
    for(let seed=0;seed<group.count;seed++){
     const t=D.task(id,seed),g=P.study(t),where=id+' '+seed;
     if(!g||g.right===g.wrong||/undefined|NaN|Infinity/.test(JSON.stringify(g)))bad(where);
     tasks++;
     t.steps.forEach((s,i)=>{
      const row=g.rows[i];
      if(!row.ask||!row.work||row.ask===s.q||P.stepQuestion(t,i)!==row.ask)bad(where+' question '+i);
      const html=P.guidedHint(t,i);
      if(!html.includes('data-method-question')||!html.includes('Как записать этот шаг?')||!html.includes('Разобрать этот шаг'))bad(where+' help '+i);
      if(!D.correct(s,s.a)||D.correct(s,'')||D.correct(s,'1/0'))bad(where+' key '+i);
      for(const [wrong,text] of row.errors){
       if(!D.correct(s,String(wrong))){
        const message=P.diagnosis(t,i,String(wrong));
        if(!message.includes(row.ask))bad(where+' trap '+wrong+' '+message);
        traps++;
       }
      }
      steps++;
     });
    }
   }
   const yes=(t,a)=>{if(!D.correct(t,a))bad('rejected '+a);},no=(t,a)=>{if(D.correct(t,a))bad('accepted '+a);};
   const exact={exactValue:true,a:'7/3'};
   for(const n of ['2 1/3','14/6','+7/3'])yes(exact,n);
   for(const n of ['2 1/0','2 4/3','2,33333333333333333','7/3,','7/3/1','7/3e0','7.0//3','2,,3'])no(exact,n);
   yes({...exact,a:'-7/3'},'−2 1/3');
   no(D.task('grade7-b-fraction-product-cancel',0).steps.at(-1),'2/6');
   no(D.task('grade7-b-signed-fraction-sum',0).steps.at(-1),'−2/8');
   no(D.task('grade7-b-decimal-place-align',0).steps.at(-1),'111/100');
   yes(D.task('grade7-b-decimal-place-align',0),'111/100');
   return {tasks,steps,traps,ids};
  });
  assert.equal(result.tasks,5760);assert.equal(result.steps,28920);
  let routes=0;
  for(const width of [320,1280]){
   await page.setViewportSize({width,height:790});
   const visits=await page.evaluate(async ids=>{
    const D=PathData,P=PathPracticeView,$=q=>document.querySelector(q);
    const state=PathCourse.state();
    let visits=0;
    function expect(x,message){if(!x)throw Error(location.hash+' '+message);}
    const fits=where=>expect(document.documentElement.scrollWidth<=innerWidth+1,where+' overflow '+document.documentElement.scrollWidth);
    for(const id of ids)for(let mode=0;mode<3;mode++){
     const seed=id.startsWith('grade7-a')?mode+9:120*mode+11,t=D.task(id,seed);
     state.lessons[id]={seed,step:0,stage:0,draft:'',help:false,attempted:false,independent:0,guided:0,note:'',checks:[]};
     history.replaceState(null,'','#lesson='+id);window.dispatchEvent(new HashChangeEvent('hashchange'));
     const l=state.lessons[id];
     for(const pick of ['no','yes']){
      $('[data-method='+pick+']').click();expect($('[data-reason]').textContent.length>10,'method');fits('method');
     }
     $('#next').click();
     if(t.model.kind==='plan'){
      const buttons=[...document.querySelectorAll('[data-experiment]')];
      expect(buttons.length>=3,'no investigation');
      const values=new Set();
      for(const b of buttons){
       b.click();const text=$('.study-observation').innerText;
       expect(!/undefined|NaN|Infinity/.test(text),'bad model');values.add(text);fits('model');
      }
      expect(values.size>1,'unchanged model');
     }
     $('#next').click();
     function submit(value){
      const input=$('#answer');
      if(input.type==='hidden')$('[data-answer-choice="'+value+'"]').click();
      else{input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));}
      $('#answerForm').requestSubmit();
     }
     for(const [i,s] of t.steps.entries()){
      const wrong=s.choices?s.choices.find(c=>c.value!==s.a).value:'999999';
      submit(wrong);expect(l.step===i&&$('#feedback').innerText.length>10,'wrong '+i);
      submit(wrong);expect($('#hintText details')?.open,'missing second support');
      $('#hint').click();expect(!$('#hintText details').open,'answer revealed');
      $('#hintText summary').click();fits('hint '+i);expect($('#hintText .try-work').innerText.length>2,'frame');
      submit(s.a);expect(l.step===i+1,'step '+i+' '+s.a);
     }
     $('#new').click();
     const independent=D.task(id,l.seed);
     expect(independent.params.mode!==mode&&independent.q!==t.q,'stale transfer');
     expect(!$('#hint')&&!$('[data-experiment]')&&!$('.steps'),'help during transfer');
     submit(independent.a);expect(l.done&&l.independent===1,'independent credit '+l.seed);
     $('#next').click();expect($('#study-repeat'),'repeat');fits('revision');
     visits++;
    }
    return visits;
   },result.ids);
   routes+=visits;
  }
  await page.locator('#study-repeat').click();
  await page.locator('#answer').fill('12,');
  await page.reload();assert.equal(await page.locator('#answer').inputValue(),'12,');
  await page.locator('#explain').click();assert.equal(await page.locator('#answer').inputValue(),'');
  await page.locator('#answer').fill('100');await page.locator('#answer').press('Enter');
  await page.locator('#previousStep').click();assert.equal(await page.locator('#answer').inputValue(),'');
  assert.deepEqual([...issues],[]);
  console.log('GRADE7_GUIDANCE_OK',JSON.stringify({tasks:result.tasks,steps:result.steps,traps:result.traps,routes}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
