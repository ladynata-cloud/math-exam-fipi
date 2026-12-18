'use strict';
// Run with node tools/profile-stereo-feedback.browser.cjs. Use a private
// browser context and local files only. No real accounts or saved attempts.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='http://local.test';
const base=origin+'/ege-profil/start/index.html';
const key='mathexam.profileStart2027.v1';

// The original guided conditions come first, followed by the three tasks
// intended for independent practice. Numeric oracles live in profile-stereo.test.cjs.
const samples={
 box:[[24],[47,60],[169,5],[28],[81,15],[52,60]],
 cube:[[16,96],[25,125],[9,3],[49,343],[64,4],[8,60,30]],
 prism:[[240,24],[18,21],[90],[360,30],[24],[30,150]],
 pyramid:[[180,36],[1,192],[72,216],[324,81],[3,243],[210,'70/6']],
 cylinder:[[9,45*Math.PI],[24,80],[28,32],[400,25],[28,16],[36,12]],
 cone:[[72],[144,8],[48,96],[144],[225,21],[36,68]],
 sphere:[[9,108],[108,27],[49,14],[400,25],[864,144],[4,2]],
 compound:[[192,200],[16,100],[90,36],[216,243],[20,80],[36,24]]
};
const intermediate={
 'box-volume':{0:10},'box-surface':{3:94},'box-diagonal':{0:5,1:37},
 'cube-volume':{0:64},'prism-volume':{0:24,1:48},
 'pyramid-volume':{1:60},'pyramid-height':{1:64},'cylinder-surface':{0:4},
 'cone-volume':{1:24},'cone-height':{0:194},'sphere-volume':{1:36}
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||process.env.LOCAL_CHROMIUM});
 try{
  for(const width of [320,1220]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
    if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
   });
   await page.goto(base+'#fipi/2027/3');
   const study=page.locator('.box-study');
   await study.waitFor();
   const size=()=>study.locator('svg polygon').count();
   assert.equal(await size(),26);
   await study.locator('[data-factor="4"]').click();
   assert.match(await study.locator('[role=status]').textContent(),/двух измерений/);
   await study.locator('[data-factor="8"]').click();
   assert.match(await study.locator('[role=status]').textContent(),/трёх измерений/);
   await study.locator('[data-factor="2"]').click();
   assert.equal(await size(),40);
   await study.locator('[role=status] button').click();
   assert.equal(await size(),26);
   await study.locator('[role=status] button').click();
   assert.equal(await size(),40);
   const counts={tasks:0,errors:0,hints:0};
   for(let i=0;i<6;i++){
    const mode=i<3?'guided':'independent';
    await page.evaluate(({key,i,mode})=>{
     const seen={},sessions={};
     for(const lesson of ProfileLessons.filter(x=>x.group==='stereometry')){
      const taskId=lesson.tasks[i].id;
      seen[taskId]=1;
      sessions[lesson.id+':'+mode]={taskId,step:0,wrong:false,assisted:mode==='guided',familiar:false,
       done:false,draft:'',answers:[],started:'2026-12-01T00:00:00.000Z',registered:false};
     }
     localStorage.setItem(key,JSON.stringify({version:1,records:{},seen,sessions}));
    },{key,i,mode});
    await page.goto(base+'?batch='+i+'#fipi/2027/3');
    const batch=await page.evaluate(async({key,i,mode,samples,intermediate})=>{
     const $=s=>document.querySelector(s);
     const counts={tasks:0,errors:0,hints:0};
     for(const lesson of ProfileLessons.filter(x=>x.group==='stereometry')){
      const task=lesson.tasks[i],id=task.id.slice(7);
      const stored=()=>JSON.parse(localStorage.getItem(key)).sessions[lesson.id+':'+mode];
      const need=(ok,what)=>{if(!ok)throw Error(task.id+' '+what+' '+($('#feedback')?.textContent||''));};
      await new Promise(resolve=>{
       window.addEventListener('hashchange',resolve,{once:true});
       location.hash='practice/'+lesson.id+'/'+mode;
      });
      const submit=v=>{
       const input=$('#answer');
       input.value=String(v);
       input.dispatchEvent(new Event('input',{bubbles:true}));
       $('#submit-answer').click();
      };
      need(stored().taskId===task.id&&$('#answer-form'),'wrong session');
      const questions=mode==='guided'?task.steps:[task];
      for(const [step,question] of questions.entries()){
       const last=step===questions.length-1;
       const wrong=last?samples[lesson.id.slice(7)][i]:[intermediate[id]?.[step]].filter(v=>v!=null);
       need($('#hint-box').hidden&&!$('#feedback').textContent,'initial disclosure');
       for(const value of wrong){
        const input=String(value);
        const reason=ProfilePracticeFeedback.forAnswer({lesson,task,question,step,mode,input});
        need(reason,'no diagnostic for '+input);
        submit(input);
        need($('#feedback.bad')&&$('#feedback').textContent.includes(reason.slice(0,18)),'diagnostic not displayed for '+input);
        need(stored().wrong&&!stored().done&&$('#next').disabled,'invalid credit');
        if(mode==='independent')need(!stored().assisted,'mistake counted as a hint');
        counts.errors++;
       }
       if(wrong.length){
        $('#hint').click();
        need(!$('#hint-box').hidden&&$('#hint-box').textContent.trim()&&stored().assisted,'hint unavailable');
        need($('#answer').value===String(wrong.at(-1)),'draft overwritten');
        need(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
        counts.hints++;
       }
       submit(question.answer);
       need($('#feedback.good')&&!$('#next').disabled,'correction rejected');
       $('#next').click();
      }
      need($('.result-panel')&&stored().done,'result missing');
      need(!JSON.parse(localStorage.getItem(key)).records[lesson.id].independent.includes(task.id),'earned independent credit after help');
      counts.tasks++;
     }
     return counts;
    },{key,i,mode,samples,intermediate});
    for(const name of Object.keys(counts))counts[name]+=batch[name];
   }
   assert.equal(counts.tasks,48);
   assert.equal(counts.errors,Object.values(samples).flat(2).length+Object.values(intermediate).flatMap(v=>Object.values(v)).length);
   assert.equal(counts.hints,61);
   assert.deepEqual(errors,[]);
   console.log(width,counts);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
