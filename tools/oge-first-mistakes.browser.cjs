'use strict';
// The production build is tested with a touch viewport, including multiple attempts.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.SOURCE||require('node:path').join(__dirname,'../oge/skills/index.html'),'utf8');
const base='https://mathexam.space/oge/skills/';
const course=require('../oge/skills/course-data.json');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
 try {
 for(const [j,width] of (process.env.WIDTHS||'320,390,768,1280').split(',').map(Number).entries()){
 const ctx=await b.newContext({viewport:{width,height:width<360?620:800},timezoneId:'Asia/Novosibirsk',locale:'ru-RU',hasTouch:true,colorScheme:j%2?'dark':'light',serviceWorkers:'block'});
 const p=await ctx.newPage(),errs=[];p.setDefaultTimeout(4800);p.on('pageerror',e=>errs.push(e.message));
 await ctx.route('**/*',r=>{if(r.request().url().startsWith(base))return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});errs.push(r.request().url());return r.abort()});
 const el=id=>p.locator(id);
 const action=(a,i)=>el('.task [data-action="'+a+'"]'+(i===undefined?'':'[data-index="'+i+'"]'));
 const val=async a=>el('#skill-answer').fill(String(a).replace('.',','));
 const fit=async()=>assert((await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=2,'width '+width);
 const correct=async t=>{
  if(t.type==='number'||t.type==='numberline')return val(t.answer);
  if(t.type==='choice'||t.type==='multi'){
   for(let [i,o] of t.options.entries()){
    if(!o.correct&&t.type==='choice')continue;
    const opt=action('option',i);
    if((await opt.getAttribute('aria-pressed')==='true')!==o.correct)await opt.tap();
   }
  }else if(t.type==='match'){
   for(let [i,a] of t.pairs.entries())await el('#match-'+i).selectOption({value:a.right})
  }else if(t.type==='order'){
   for(let [i,a] of t.answer.entries()){
    let cur=(await el('.order-row .step').allTextContents()).indexOf(a);
    while(cur>i){await action('up',cur).tap();cur--}
   }
  }else throw Error('unsupported '+t.type)
 }
 let topics=0,n=0,steps=0;
 for(const topic of course.topics){
   await p.goto(base+'?topic='+topic.id);
   let count=0;
   for(const id of topic.overviewTaskIds){
    const t=topic.quick.find(a=>a.id===id);
    assert.equal(await p.evaluate(()=>OGESkillLab.task().id),id);
    const rows=await p.evaluate(id=>window.OGE_MISTAKES?.[id]||[],id);
    if(id==='n11-q1')for(const [i,o] of t.options.entries())if(!o.correct)rows.push({option:i,graph:true});
    assert(rows.length,id);
    if(rows.length){
     for(const row of rows){
      if(row.value!==undefined)await val(row.value);
      else if(row.option!==undefined){
        if(t.type==='multi')await correct(t);
        await action('option',row.option).tap();
      }
      else if(row.pair!==undefined){await correct(t);await el('#match-'+row.pair).selectOption({value:t.pairs[(row.pair+1)%t.pairs.length].right})}
      else {await correct(t);await action('down',row.before).tap();}
      await action('check').tap();
      await el('.task .feedback.bad').waitFor();
      if(!row.graph)assert.equal(await el('.task .feedback.bad').textContent(),row.message,id);
      await fit();
      await p.waitForFunction(()=>{const r=document.querySelector('.task .feedback').getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1},{},{timeout:1900}).catch(async e=>{console.log('missed',id,row,await el('.task .feedback').boundingBox());throw e});
      assert(!await action('next').count());
      steps++;
     }

     count++;n++;
    }
    await correct(t);await action('check').tap();await el('.task .feedback.good').waitFor();
    assert.equal(await p.evaluate(id=>OGESkillLab.progress[id].independent,id),rows.length?0:1,id);
    await action('next').tap();
   }
   if(count){
    const btn=el('.study-next [data-follow-up]');await btn.waitFor();
    const id=await btn.getAttribute('data-follow-up');
    const before=await el('.ordinary-result').textContent();
    await btn.tap();const q=await p.evaluate(()=>OGESkillLab.task());
    assert.equal(q.skillId,topic.quick.find(t=>t.id===id).skillId);
    assert.notEqual(q.id,id);
    await el('.return-link').tap();assert.equal(await el('.ordinary-result').textContent(),before);
    await fit();
   }
   topics++;
 }
 await p.goto(base+'?topic=n5&route=family:retry-n5-tariffs');
 const tariffs=el('.task-table');
 assert.equal(await tariffs.locator('thead th').count(),4);
 assert(await tariffs.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'clipped price table '+width);
 await fit();
 assert.equal(n,104);assert.equal(topics,26);assert(!errs.length,JSON.stringify(errs));console.log('PASS',width,topics,n,steps);
 await ctx.close();
 }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
