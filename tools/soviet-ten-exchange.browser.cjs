'use strict';
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const base = path.resolve(process.argv[2] || path.join(__dirname,'..'));
const fallback = process.argv[3] && path.resolve(process.argv[3]);
const fileMode = fs.statSync(base).isFile();
const fixtures = [
  {key:'place-value', start:[2,12], finish:[3,2], width:320, mode:'keyboard', trial:'clean'},
  {key:'add-twenty', start:[0,17], finish:[1,7], width:390, mode:'touch', trial:'wrong'},
  {key:'add-two-digit-mental', start:[3,13], finish:[4,3], width:1280, mode:'mouse', trial:'clean'},
  {key:'column-add', start:[2,11], finish:[3,1], width:320, mode:'keyboard', trial:'hint'}
];
function serve() {
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.mp4':'video/mp4'};
  const server=createServer((req,res)=>{
    let name=decodeURIComponent(new URL(req.url,'http://local').pathname).slice(1);
    if(name.endsWith('/'))name+='index.html';
    const f=[base,fallback].filter(Boolean).map(root=>({root,f:path.resolve(root,name)})).find(x=>x.f.startsWith(x.root+path.sep)&&fs.existsSync(x.f)&&fs.statSync(x.f).isFile());
    if(!f)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':(types[path.extname(f.f)]||'application/octet-stream')+'; charset=utf-8'});fs.createReadStream(f.f).pipe(res);
  });
  return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve({server,url:'http://127.0.0.1:'+server.address().port+'/soviet-math/'})));
}
const clean=text=>text.replace(/\s+/g,' ').trim();
function count(text,label){const m=text.match(new RegExp(label+'\\s*[:–—-]?\\s*(\\d+)','iu'));assert(m,'Missing tally '+label+' in '+text);return Number(m[1]);}
async function run(browser,origin,task){
 const {key,mode,trial,width,start,finish}=task;
 const ctx=await browser.newContext({viewport:{width,height:825},hasTouch:mode==='touch',reducedMotion:'reduce',offline:fileMode});
 try{
  const p=await ctx.newPage();p.setDefaultTimeout(4500);
  const errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));ctx.on('request',r=>{const url=r.url();if(/^https?:/.test(url)&&(fileMode||new URL(url).origin!==new URL(origin).origin))external.push(url);});
  const area=p.locator('[data-ten-exchange]'), launch=p.locator('#ten-exchange-button');
  const loc=sel=>area.locator(sel);
  const units=loc('[data-unit]'), pack=loc('[data-pack]'), undo=loc('[data-undo]'), message=loc('[data-ten-feedback]'), transfer=loc('[data-ten-transfer]'), form=loc('[data-ten-form]'), field=form.locator('input'), feedback=loc('[data-ten-transfer-feedback]');
  const native=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(window.__soviet.key)));
  const act=async l=>{
    if(mode==='touch')await l.tap();
    else if(mode==='mouse')await l.click();
    else{
      for(let n=0;n<140&&!await l.evaluate(el=>el===document.activeElement);n++)await p.keyboard.press('Tab');
      assert(await l.evaluate(el=>el===document.activeElement),'Control inaccessible via Tab: '+l);
      await p.keyboard.press('Space');
    }
  };
  const assertTally=async (a,b)=>{const t=clean(await loc('[data-ten-tally]').innerText());assert.deepEqual([count(t,'Самостоятельно'),count(t,'С помощью')],[a,b],t);};
  const stocks=async()=>loc('[data-ten-state]').evaluate(el=>[Number(el.dataset.tens),Number(el.dataset.units)]);
  const assertStock=async(tu,total)=>{
    assert.deepEqual(await stocks(),tu);
    assert.equal(10*tu[0]+tu[1],total);
    assert.equal(await units.filter({visible:true}).count(),tu[1],'Wrong number of tangible units');
    assert.equal(await loc('[data-ten-rods] > *:visible').count(),tu[0],'Wrong number of ten-rods');
  };
  const nSelected=()=>loc('[data-unit][aria-pressed="true"]').count();
  const selectN=async n=>{
    const total=await units.count();
    assert(n<=total);
    for(let i=0;i<total;i++){const u=units.nth(i);const state=await u.getAttribute('aria-pressed');assert(['true','false'].includes(state),'Non-toggle unit');if((state==='true')!==(i<n))await act(u);}
    assert.equal(await nSelected(),n);
  };
  const visible=async()=>{if(!(await area.isVisible()))await act(launch);};
  const noOverflow=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow '+width);
  const submit=async val=>{
    await field.fill(val);if(mode==='keyboard')await field.press('Enter');else {
      const btn=form.locator('button[type=submit],input[type=submit],button:not([type])').filter({visible:true});assert.equal(await btn.count(),1);await act(btn);
    }
  };
  await p.goto(origin+'#'+key);await launch.waitFor();
  const original=await native();assert.equal(original.lastTopic,key);assert.equal(original.lastMode,'learn');
  await visible();await noOverflow();
  const total=10*start[0]+start[1];
  await assertStock(start,total);
  for (const n of [9,11]) {
    await selectN(n);await act(pack);const txt=clean(await message.innerText());
    assert(txt);assert.match(txt,n===9 ? /9|девять|не хвата|меньше|ещё|еще|добер/i : /11|одиннадцать|лишн|сними|убери|больше/i);
    await assertStock(start,total);
  }
  await selectN(10);await act(pack);await assertStock(finish,total);await assertTally(0,1);
  assert(!/(?:неправильн|неверно)/i.test(await message.innerText()));
  await act(undo);await assertStock(start,total);await assertTally(0,1);
  await selectN(10);
  await act(units.nth(3));await act(units.nth(start[1]-1));
  const retained=await loc('[data-unit][aria-pressed="false"]').evaluateAll(chips=>chips.map(c=>c.dataset.unit));
  await act(pack);await assertStock(finish,total);await assertTally(0,1);
  assert.deepEqual(await loc('[data-unit]:visible').evaluateAll(chips=>chips.map(c=>c.dataset.unit)),retained,'Exchange moved units the child did not select');
  await act(transfer);assert(await form.isVisible());assert(await field.isVisible());
  assert.equal(await field.inputValue(),'');assert.equal(await units.filter({visible:true}).count(),0);
  const prompt=clean(await form.innerText());assert.match(prompt,/48/i);assert.match(prompt,/7/i);assert.doesNotMatch(prompt,/(?:^|[^\d])55(?:[^\d]|$)/u);
  assert.doesNotMatch(await field.getAttribute('placeholder')||'',/55/);
  await submit('');assert(clean(await feedback.innerText()));await assertTally(0,1);
  if(trial==='wrong'){
    await submit('45');const wrong=clean(await feedback.innerText());assert(wrong);assert.doesNotMatch(wrong,/(?:^|[^\d])55(?:[^\d]|$)/u);await assertTally(0,1);
    await field.fill('53');
    await p.reload();await visible();assert(await form.isVisible());assert.equal(await field.inputValue(),'53');await assertTally(0,1);
  }
  if(trial==='hint'){
    await act(loc('[data-ten-hint]'));const guidance=clean(await feedback.innerText());
    assert(guidance);assert.doesNotMatch(guidance,/(?:^|[^\d])55(?:[^\d]|$)/u);
    await p.reload();await visible();assert(await form.isVisible());await assertTally(0,1);
  }
  await submit('55');
  const expected=trial==='clean'?[1,1]:[0,2];
  await assertTally(...expected);await form.dispatchEvent('submit');await assertTally(...expected);
  await p.reload();await visible();await assertTally(...expected);
  assert.deepEqual(await native(),original,'Supplement altered native lesson data');await noOverflow();
  if(key==='place-value' && !fileMode) {
    await p.goto(origin+'#column-add');await launch.waitFor();await visible();
    assert.deepEqual(await stocks(),[2,11]);await selectN(10);await act(pack);await assertTally(1,2);
    if(await transfer.isVisible())await act(transfer);
    assert(!await field.isEditable()||!await field.isVisible(),'Same 48+7 reopened for a new independent credit');
    await assertTally(1,2);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({key,width,mode,from:start,to:finish,preserveValue:total,invalidSelected:[9,11],undo:true,transfer:'48+7=55',tally:expected,resume:true,officialCourseStateUnchanged:true}));
 }finally{await ctx.close();}
}
(async()=>{
 if(!process.env.QA_TOPIC){
   const {spawnSync}=require('node:child_process');
   for(const t of fixtures){
     const child=spawnSync(process.execPath,[__filename,...process.argv.slice(2)],{env:{...process.env,QA_TOPIC:t.key},stdio:'inherit'});
     if(child.status!==0)throw new Error('Chromium scenario '+t.key+' failed: '+(child.signal||child.status));
   }
   return;
 }
 const local=fileMode?{url:pathToFileURL(base).href}:await serve();
 try{
   for(const task of fixtures.filter(t=>!process.env.QA_TOPIC||t.key===process.env.QA_TOPIC)){
     const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--disable-gpu']});
     try{await run(browser,local.url,task);}finally{await browser.close();}
   }
 }finally{if(local.server)await new Promise(done=>local.server.close(done));}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
