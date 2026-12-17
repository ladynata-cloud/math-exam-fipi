'use strict';
// Run against the built course, including restoration through its real storage code.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const html=fs.readFileSync(process.env.SOURCE||path.join(__dirname,'../oge/skills/index.html'),'utf8');
const src='https://mathexam.space/oge/skills/';
const cases={
  'n6-q-decimal':'arith-decimal-plain','n6-q-subtract':'arith-fraction-plain',
  'n9-q-linear':'eq-linear-balance','n9-q-fraction':'eq-linear-balance',
  'n11-q1':'func-graph-formula','n11-q2':'func-substitution'
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
 try {
  for(const w of [320,390,768,1280]){
   const ctx=await browser.newContext({viewport:{width:w,height:766},hasTouch:true,locale:'ru-RU',serviceWorkers:'block'});
   const errors=[],p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7500);
   await ctx.route('**/*',r=>r.request().url().startsWith(src)?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.abort());
   const blocked=w===320||w===768;
   if(blocked)await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}));
   await p.goto(src);
   if(w===320){
    const summary=await p.evaluate(rows=>{
     const L=window.OGESkillLab,series=L.series,state=L.state;
     const requireCase=(v,label)=>{if(!v)throw Error(label)};
     const tidy=p=>p.replace(/−/g,'-').replace(/,/g,'.').replace(/\s/g,'');
     const parseLine=s=>{
      const m=tidy(s).match(/^y=([+-]?(?:\d+(?:\.\d+)?)?)x([+-]\d+(?:\.\d+)?)?$/);
      requireCase(m,'formula '+s);
      return [m[1]==='-'?-1:Number(m[1]||1),Number(m[2]||0)];
     };
     const check=(id,t)=>{
      const fixed=series.taskIndex[id],q=tidy(t.prompt),v=t.verification;
      requireCase(t.skillId===fixed.skillId&&t.id!==id&&q!==tidy(fixed.prompt),id+' identity '+q);
      if(id==='n6-q-decimal'){
       const m=q.match(/:(\d+(?:\.\d+)?)÷(\d+(?:\.\d+)?)\.$/);
       requireCase(m&&Math.abs(Number(m[1])/Number(m[2])-t.answer)<1e-8,q);
      }else if(id==='n6-q-subtract'){
       const m=q.match(/:(\d+)\/(\d+)-(\d+)\/(\d+)\./);
       requireCase(m&&m[2]!==m[4]&&!q.includes('3/4-5/8.')&&t.answer>0&&Math.abs(m[1]/m[2]-m[3]/m[4]-t.answer)<1e-8,q);
      }else if(id==='n9-q-linear'){
       requireCase(v.kind==='linear-equation'&&v.leftA&&v.rightA&&v.leftA!==v.rightA&&v.leftA*t.answer+v.leftB===v.rightA*t.answer+v.rightB,q);
      }else if(id==='n9-q-fraction'){
       requireCase(v.kind==='constant-denominator-linear'&&v.a&&v.denominator>1&&(v.a*t.answer+v.b)===v.denominator*v.right,q);
      }else if(id==='n11-q1'){
       const [k,b]=parseLine(t.options.find(o=>o.correct).text);
       requireCase(k===t.visual.k&&b===t.visual.b&&(k!==1||b!==-2),q+' '+k+' '+b);
      }else{
       const [k,b]=parseLine(t.prompt.match(/y\s*=.+?(?=\.\s*Найди)/)[0]);
       const x=Number(q.match(/x=(-?\d+)\.$/)[1]);
       requireCase(k*x+b===t.answer&&!(k===3&&b===-2&&x===-1),q);
      }
     };
     let checked=0;
     for(const [id,family] of Object.entries(rows)){
      L.openTask(id);
      const all=new Set();
      for(let i=0;i<series.maxSeeds;i++){
       all.add(series.task(family,i).id);
       state.activeRun='task:'+id;
       state.seedCounter=(i+series.maxSeeds-71)%series.maxSeeds;
       L.openVariant(family,null,id);check(id,L.task());checked++;
      }
      // A repeated fallback must still have the right operation.
      for(const key of all)state.taskStates[key]={};
      state.activeRun='task:'+id;
      L.openVariant(family,{anchorTaskId:id});check(id,L.task());
      requireCase(!state.runs[state.activeRun].fresh,'exhaustion '+id);
      for(const key of all)delete state.taskStates[key];
     }
     // The general practice picker must still offer all four decimal operations.
     const mixed=new Set();
     for(let i=0;i<20;i++){
      state.seedCounter=i;L.openVariant('arith-decimal-plain');mixed.add(L.task().variant);
     }
     requireCase(mixed.size===4,'mixed picker changed');
     return checked;
    },cases);
    assert.equal(summary,6000);console.log('PASS',summary,'starts, 6 exhausted families, 4 decimal operations');
   }
   for(const [id,family] of Object.entries(cases)){
    await p.goto(src+'?topic='+id.split('-')[0]+'&route=task:'+id);
    await p.locator('.task [data-action=solution]').tap();
    await p.locator('.task [data-action=variant]').tap();
    const t=await p.evaluate(()=>OGESkillLab.task());
    assert.equal(t.familyId,family);assert.notEqual(t.id,id);
    if(id==='n6-q-subtract')assert.equal(t.variant,'subtract-different-denominators');
    if(id==='n6-q-decimal')assert.equal(t.variant,'decimal-divide');
    if(id==='n9-q-linear')assert(t.verification.rightA);
    if(id==='n9-q-fraction')assert(t.verification.denominator>1);
    assert((await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))<=1);
    if(!blocked){
     await p.reload();
     const saved=await p.evaluate(()=>OGESkillLab.task());
     assert.deepEqual(saved,t);
    }
   }
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS',w,blocked?'no storage':'reload');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
