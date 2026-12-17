'use strict';
// node tests/oge-37-types.browser.cjs
// Optional CHROMIUM_PATH points to an installed Chromium executable.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const route = '/oge/novye-zadaniya/';
const prefix = 'mathexam.oge.collection26.v1.';
const allowed = new Set([
  route, route+'index.html', '/assets/assistant/navigator-data.js',
  '/assets/assistant/navigator-widget.js','/assets/assistant/widget.css'
]);
const server = http.createServer((req,res)=>{
  const pathname = new URL(req.url,'http://localhost').pathname;
  if(!allowed.has(pathname)){res.writeHead(404);res.end();return;}
  const file = path.join(root,pathname===route?route+'index.html':pathname);
  const ext=path.extname(file);
  res.setHeader('Content-Type', ({'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8'})[ext]);
  fs.createReadStream(file).on('error',()=>{res.statusCode=404;res.end();}).pipe(res);
});
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const url=origin+route+'#6/1';
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  let cases=0;
  try{
    for(const width of [320,390,1280]){
      for(const scenario of ['help-then-input','help-then-submit','advance-then-help','solved-then-restart','new-task-reload','storage-refusal','quota-on-load']){
        const ctx=await browser.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
        const errors=[];
        ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
        await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
        const read=(p,key='work.6/1')=>p.evaluate(k=>localStorage.getItem(k),prefix+key);
        const state=p=>p.evaluate(()=>({assisted:state.assisted,ok:state.ok,k:state.k,values:state.values.slice()}));
        const input=p=>p.locator('#answer input').first();
        const action=(p,id)=>p.locator('#'+id).click();
        async function go(p,to=url){assert.equal((await p.goto(to)).status(),200);await p.locator('#check').waitFor();}
        async function recovered(p,record){
          assert.match(await p.locator('#result').innerText(),/другой вкладке/);
          assert.equal(await read(p),record,'stale action changed saved work');
        }
        try{
          const a=await ctx.newPage(), b=await ctx.newPage();
          await go(a);
          if(scenario!=='advance-then-help')await action(a,'alone');
          await go(b);
          if(scenario==='help-then-input'){
            await action(a,'explain');const latest=await read(a);
            assert.equal(JSON.parse(latest).assisted,true);
            await input(b).fill('17,5');await recovered(b,latest);
            assert.equal(await read(b,'mark.6/1'),null);
            assert.equal(await input(b).inputValue(),'');
            await input(b).fill('17,5');await action(b,'check');
            assert.equal(await read(b,'mark.6/1'),'1');
          }
          if(scenario==='help-then-submit'){
            await input(b).fill('17,5');await a.reload();
            await action(a,'explain');const latest=await read(a);
            await action(b,'check');await recovered(b,latest);
            assert.equal(await read(b,'mark.6/1'),null);
            assert.equal(await input(b).inputValue(),'17,5');
            await action(b,'check');assert.equal(await read(b,'mark.6/1'),'1');
          }
          if(scenario==='advance-then-help'){
            for(const phase of [0,1]){
              assert.equal(await a.evaluate(()=>state.phase),phase);
              await a.locator('#answer [data-v="0"]').click();
              await action(a,'check');await action(a,'check');
            }
            const first=await a.evaluate(()=>String(step.a));
            await input(a).fill(first);await action(a,'check');await action(a,'check');
            const latest=await read(a);assert.equal(JSON.parse(latest).k,1);
            await action(b,'hint');await recovered(b,latest);
            assert.equal(await b.locator('#hintbox').isVisible(),false);
            await action(b,'hint');assert.equal(await b.locator('#hintbox').isVisible(),true);
            assert.equal(JSON.parse(await read(b)).assisted,true);
          }
          if(scenario==='solved-then-restart'){
            await input(a).fill('17,5');await action(a,'check');
            const latest=await read(a);assert.equal(await read(a,'mark.6/1'),'2');
            await action(b,'restart');await recovered(b,latest);
            assert.equal((await state(b)).ok,true);
            await action(b,'restart');assert.equal((await state(b)).ok,false);
            assert.equal(await read(b,'mark.6/1'),'2');
          }
          if(scenario==='new-task-reload'){
            await b.evaluate(()=>{location.hash='6/2';});
            await b.waitForFunction(()=>current.key==='6/2');
            await input(a).fill('3,25');const latest=await read(a);
            await b.evaluate(()=>{location.hash='6/1';});await b.waitForFunction(()=>current.key==='6/1');
            assert.equal(await input(b).inputValue(),'3,25');
            assert.equal(await read(b),latest);
          }
          if(scenario==='quota-on-load'){
            await action(a,'hint');await input(a).fill('14,25');
            const saved=await read(a);
            await b.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('test','QuotaExceededError');};});
            await b.reload();await b.locator('#check').waitFor();
            assert.match(await b.locator('#saveNote').innerText(),/только в открытой вкладке/);
            assert.equal(await input(b).inputValue(),'14,25');
            assert.equal((await state(b)).assisted,true);
            await input(b).fill('17,5');await action(b,'check');
            assert.match(await b.locator('#status').innerText(),/помощью/);
            assert.equal(await read(a),saved);assert.equal(await read(a,'mark.6/1'),null);
          }
          if(scenario==='storage-refusal'){
            const saved=await read(a);
            await a.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('test','QuotaExceededError');};});
            await input(a).fill('17,5');await action(a,'check');
            assert.match(await a.locator('#saveNote').innerText(),/только в открытой вкладке/);
            assert.equal((await state(a)).ok,true);
            assert.equal(await read(b),saved);assert.equal(await read(b,'mark.6/1'),null);
            await input(b).fill('8');assert.equal(JSON.parse(await read(b)).values[0],'8');
          }
          assert.deepEqual(errors,[],width+' '+scenario);
          console.log('PASS',width,scenario);cases++;
        }finally{await ctx.close();}
      }
    }
  }finally{await browser.close();}
  console.log('OGE_37_BROWSER_STALE_OK', cases, 'scenarios');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
