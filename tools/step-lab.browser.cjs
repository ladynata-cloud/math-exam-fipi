'use strict';
// Run with node tools/step-lab-board.browser.cjs. Local, no live rooms.
// Isolate two clients and test the actual bridge against a controlled parent.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const trainer='/trainers/step-lab.html',site='http://localhost:42187',key='mathexam.step-lab.v1';
const host=`<!doctype html><style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style>
<script>
var frame,identity,buffer=null;
addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
 const m=e.data;
 if(m.type==='mathexam:trainer-ready'){
   identity=m;send('hydrate',buffer?{mode:'state',state:buffer}:{mode:'empty'});
   send('request-trainer-state')
 }else if(m.type==='mathexam:trainer-state'){window.update=m;buffer=m.state}
});
function send(type,extra){frame.contentWindow.postMessage({...identity,type:'mathexam:'+type,...extra},location.origin)}
</script><iframe id="trainerFrame"></iframe><script>frame=document.querySelector('iframe');frame.src='${trainer}'</script>`;
(async()=>{
 const manifest=JSON.parse(read('trainers/board-compat.json')).trainers;
 const record=manifest.find(e=>e.file===trainer.slice(1));assert.equal(record.trainerId,'step-lab');
 assert.equal(record.supportsBoardMirror,true);assert.equal(record.allowLegacyHtml,false);
 assert.equal(JSON.parse(read('trainers/board-picker-data.json')).entries.filter(x=>x.href===trainer).length,1);
 assert(read('trainers/trainer-board.html').includes("['trainers/step-lab.html', 'StepLabBoard']"));
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
 const errors=[];
 async function client(width){
  const page=await browser.newPage({viewport:{width,height:800}});
  page.setDefaultTimeout(4500);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const loc=new URL(r.request().url()),p=loc.pathname;
    if(loc.origin!==site)return r.abort();
    if(p==='/')return r.fulfill({body:host,contentType:'text/html; charset=utf-8'});
    if([trainer,'/trainers/board-bridge.js'].includes(p))return r.fulfill({path:path.join(root,p)});
    return r.fulfill({body:'',contentType:'application/javascript'})
  });
  await page.addInitScript(key=>{
    if(window===top){localStorage.setItem(key,JSON.stringify({secret:'private marker',mode:'test',test:[{}]}));return}
    for(const k of ['getItem','setItem','removeItem']){
      const original=Storage.prototype[k];
      Storage.prototype[k]=function(...a){
        if(a[0]===key)throw new Error('board touched personal data');
        return original.apply(this,a)
      }
    }
  },key);
  await page.goto(site);await page.waitForFunction(()=>window.update?.type==='mathexam:trainer-state');
  assert.equal(await page.evaluate(()=>update.trainerId),record.trainerId);
  return page
 }
 const a=await client(760),b=await client(365);
 const frame=p=>p.frameLocator('iframe'),btn=(p,n)=>frame(p).getByRole('button',{name:n,exact:true});
 const state=p=>p.evaluate(()=>document.querySelector('iframe').contentWindow.StepLabBoard.getState());
 async function mirror(p,q,reload=false){
   const s=await state(p);assert(!JSON.stringify(s).includes('private marker'));
   assert(Buffer.byteLength(JSON.stringify(s))<60000);
   await p.evaluate(()=>{window.update=null;send('request-trainer-state')});
   await p.waitForFunction(s=>JSON.stringify(window.update?.state)===JSON.stringify(s),s);
   await q.evaluate(({s,reload})=>{if(reload){window.update=null;buffer=s;frame.contentWindow.location.reload()}
     else send('apply-trainer-state',{state:s})},{s,reload});
   await q.waitForFunction(s=>window.update&&JSON.stringify(frame.contentWindow.StepLabBoard?.getState())===JSON.stringify(s),s);
   assert.equal(await frame(q).locator('#action').textContent(),await frame(p).locator('#action').textContent());
   for(const t of [p,q])assert(await t.evaluate(()=>frame.contentDocument.documentElement.scrollWidth<=frame.clientWidth+1))
 }

 await frame(a).locator('[data-py="4"]').last().click();await mirror(a,b);
 await frame(a).locator('#tip').click();await mirror(a,b,true);
 await frame(a).locator('[data-py="1"]').last().click();await mirror(a,b);
 await frame(b).locator('#tab-sections').click();
 await frame(b).locator('[data-sc=left]').click();
 await frame(b).locator('button[data-sp=M]').click();await mirror(b,a,true);
 await frame(a).locator('button[data-sp=N]').click();await mirror(a,b);
 assert((await state(b)).done);
 await frame(a).locator('#tab-quad').click();
 await btn(a,'Слагаемого bx').click();await frame(a).locator('#next').click();
 await btn(a,'Перенести свободный член вправо').click();await frame(a).locator('#next').click();
 await frame(a).locator('#draft').fill('3');await mirror(a,b);
 await frame(b).locator('#draft').fill('36');await mirror(b,a,true);
 await frame(a).locator('#check').click();await mirror(a,b);
 await frame(a).locator('#tab-college').click();
 await frame(a).locator('#draft').fill('1/4');await frame(a).locator('#check').click();await mirror(a,b);
 assert((await state(b)).done);
 const data=read(trainer);
 const page=await browser.newPage({viewport:{width:320,height:710}});
 page.on('pageerror',e=>errors.push(e.message));
 // Expose the scoring functions only in the isolated test document.
 const testDocument=data.replace('window.StepLabBoard=Object','window.stepsForTest={units,clean,answer,grade};window.StepLabBoard=Object');
 await page.route('**/*',r=>new URL(r.request().url()).pathname===trainer?r.fulfill({body:testDocument,contentType:'text/html; charset=utf-8'}):r.abort());
 await page.goto(site+trainer+'?unit=quad&n=2');
 await page.locator('#tip').click();await page.reload();
 assert(await page.evaluate(()=>StepLabBoard.getState().hint));
 const counts=await page.evaluate(()=>{
  const {units,clean,answer,grade}=stepsForTest,api=StepLabBoard;
  let tasks=0,steps=0;
  for(const [id,u] of units)for(const [i,t] of u.tasks.entries()){
   tasks++;
   for(const [k,q] of t.steps.entries()){
    const name=id+' '+i+'/'+k;
    const test=(value,msg)=>{if(!value)throw Error(name+' '+msg)};
    const s=clean(id,i,k);api.applyState(s);
    test(!api.validateState({...s,k:-1})&&!api.validateState({...s,markup:'abc'}),'state shape');
    test(!api.validateState({...s,draft:'<b></b>'}),'raw markup');
    const wrong=q.opts?q.opts.find(o=>o!==q.a):'???';
    answer(wrong);
    test(api.validateState(api.getState())&&api.getState().err&&document.querySelector('#feedback').textContent.trim(),'error');
    document.querySelector('#tip').click();
    test(document.querySelector('#hint').textContent.trim(),'hint');
    test(document.documentElement.scrollWidth<=innerWidth+1,'hint overflow');
    api.applyState(api.getState());answer(q.a);
    const after=api.getState();
    test(after.done&&api.validateState(after),'answer key');
    api.applyState(after);
    test(document.documentElement.scrollWidth<=innerWidth+1,'step width');
    test(!document.querySelector('#panel').textContent.match(/undefined|NaN/),'content');
    if(q.opts)for(const value of q.opts)test((grade(q,{...s,pick:q.opts.indexOf(value)})===true)===(value===q.a),'choice');
    steps++;
   }
  }
  return {tasks,steps};
 });
 assert.deepEqual(counts,{tasks:99,steps:480});
 assert.deepEqual(errors,[]);
 console.log('STEP_LAB_OK',counts);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
