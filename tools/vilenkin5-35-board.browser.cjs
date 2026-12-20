'use strict';
// Run with node tools/vilenkin5-35-board.browser.cjs. Local, no live rooms.
// Isolate two clients and test the actual bridge against a controlled parent.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const trainer='/trainers/vilenkin5-35.html',site='http://localhost:42187',key='MathExam.P35.v1';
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
 const record=manifest.find(e=>e.file===trainer.slice(1));assert.equal(record.trainerId,'vilenkin5-35');
 assert.equal(record.supportsBoardMirror,true);assert.equal(record.allowLegacyHtml,false);
 assert.equal(JSON.parse(read('trainers/board-picker-data.json')).entries.filter(x=>x.href===trainer).length,1);
 assert(read('trainers/trainer-board.html').includes("['trainers/vilenkin5-35.html', 'Vilenkin35Board']"));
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
 const state=p=>p.evaluate(()=>document.querySelector('iframe').contentWindow.Vilenkin35Board.getState());
 async function mirror(p,q,reload=false){
   const s=await state(p);assert(!JSON.stringify(s).includes('private marker'));
   assert(Buffer.byteLength(JSON.stringify(s))<60000);
   await p.evaluate(()=>{window.update=null;send('request-trainer-state')});
   await p.waitForFunction(s=>JSON.stringify(window.update?.state)===JSON.stringify(s),s);
   await q.evaluate(({s,reload})=>{if(reload){window.update=null;buffer=s;frame.contentWindow.location.reload()}
     else send('apply-trainer-state',{state:s})},{s,reload});
   await q.waitForFunction(s=>window.update&&JSON.stringify(frame.contentWindow.Vilenkin35Board?.getState())===JSON.stringify(s),s);
   assert.equal(await frame(q).locator('#work').textContent(),await frame(p).locator('#work').textContent());
   for(const t of [p,q])assert(await t.evaluate(()=>frame.contentDocument.documentElement.scrollWidth<=frame.clientWidth+1))
 }
 await frame(a).locator('#edit').press('End');await frame(a).locator('#edit').press('ArrowLeft');
 await mirror(a,b);assert.equal(await frame(b).locator('#count span span').first().textContent(),'14');
 await btn(b,'Ответить').click();await frame(b).getByRole('textbox').first().fill('4');await mirror(b,a,true);
 assert.equal(await frame(a).getByRole('textbox').first().inputValue(),'4');
 await frame(a).getByRole('textbox').last().fill('20');await btn(a,'Ответить').click();
 for(let i=0;i<5;i++)await btn(a,'Пока не знаю').click();
 await mirror(a,b);assert.match(await frame(b).locator('h2').textContent(),/1 из 7/);
 await btn(a,'Разбор').click();await btn(a,'8').click();await mirror(a,b);
 await btn(b,'24').click();await btn(b,'6').click();await btn(b,'8').click();
 await mirror(b,a);assert.equal(await frame(a).locator('.strip em').count(),41);
 await btn(a,'Тренировка').click();
 await frame(a).locator('#topic').selectOption('2');
 const boxes=frame(a).getByRole('textbox');
 await boxes.first().fill('1');await boxes.last().fill('3');await btn(a,'Проверить').click();await mirror(a,b);
 assert.match(await frame(b).locator('#msg').textContent(),/числитель/);
 await btn(a,'Подсказка').click();await mirror(a,b,true);
 await frame(b).getByRole('textbox').first().fill('2');await btn(b,'Проверить').click();
 await mirror(b,a);assert.match(await frame(a).locator('.ok').textContent(),/Верно/);
 await btn(b,'Разобрать решение').click();await mirror(b,a);
 assert(await frame(a).locator('dialog').isVisible());await btn(b,'Понятно').click();await mirror(b,a);
 await btn(a,'Учителю').click();await frame(a).locator('textarea').fill('private marker');
 assert(!JSON.stringify(await state(a)).includes('private marker'));
 await a.evaluate(()=>frame.inert=true);await frame(a).locator('dialog').waitFor({state:'hidden'});await a.evaluate(()=>frame.inert=false);
 const valid=await a.evaluate(()=>{
   const c=frame.contentWindow,w=c.Vilenkin35Board,s=w.getState();
   const bad=[{...s,mode:'<b>'},{...s,topic:-1},{...s,practice:[[0,1,['x'],0,0,false,null]]},{...s,mode:'test',notice:-2},{...s,unknown:1}];
   return w.validateState(s)&&c.MathExamBoard.validateState(s).ok&&bad.every(x=>!w.validateState(x));
 });assert(valid);
 for(let k=0;k<8;k++)for(let i=0;i<4;i++){
   await frame(a).locator('#topic').selectOption(String(k));
   await btn(a,'Пример '+(i+1)).click();
   if(k===2&&i===0)continue;
   for(const caption of ['Подсказка','Ещё подсказка','Показать решение'])await btn(a,caption).click();
   assert(!/NaN|undefined|Infinity/.test(await frame(a).locator('.help').textContent()));
 }
 await mirror(a,b,true);
 assert.equal((await state(b)).practice.length,32);
 assert.deepEqual(errors,[]);
 console.log('PASS: Vilenkin 5/35, two SDK clients, drafts, handoff, reload, 32 worked examples, validation, private report');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
