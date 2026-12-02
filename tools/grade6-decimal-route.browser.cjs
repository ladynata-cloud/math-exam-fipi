'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const G=require('../trainers/oge-basics/multiplication-division/division-guided-core');
const route='/learning/grade6-decimals-mul-div.html';
const html=fs.readFileSync(path.join(root,route),'utf8');
const tasks=JSON.parse(html.split('\n').find(l=>l.startsWith('const tasks = ')).slice(14,-1));
const bank={"12":{"dividend":"7,5","divisor":"3","topicId":"decimalNatural","level":"decimalNatural","answer":"2,5"},"13":{"dividend":"4,2","divisor":"8","topicId":"decimalNatural","level":"decimalNatural","answer":"0,525"},"14":{"dividend":"0,84","divisor":"7","topicId":"decimalNatural","level":"decimalNatural","answer":"0,12"},"15":{"dividend":"12,48","divisor":"6","topicId":"decimalNatural","level":"decimalNatural","answer":"2,08"},"16":{"dividend":"6,3","divisor":"0,3","topicId":"decimalDivisor","level":"decimalDivisor","answer":"21"},"17":{"dividend":"7,56","divisor":"0,6","topicId":"decimalDivisor","level":"decimalDivisor","answer":"12,6"},"18":{"dividend":"0,84","divisor":"0,07","topicId":"decimalDivisor","level":"decimalDivisor","answer":"12"},"19":{"dividend":"5,4","divisor":"0,08","topicId":"decimalDivisor","level":"decimalDivisor","answer":"67,5"},"20":{"dividend":"42,84","divisor":"3,6","topicId":"decimalDivisor","level":"decimalDivisor","answer":"11,9"},"21":{"dividend":"18,957","divisor":"0,534","topicId":"decimalDivisor","level":"decimalDivisor","answer":"35,5"},"22":{"dividend":"0,048","divisor":"0,12","topicId":"decimalDivisor","level":"decimalDivisor","answer":"0,4"},"23":{"dividend":"1,75","divisor":"0,025","topicId":"decimalDivisor","level":"decimalDivisor","answer":"70"},"25":{"dividend":"4,56","divisor":"0,12","topicId":"decimalDivisor","level":"decimalDivisor","answer":"38"},"27":{"dividend":"0,72","divisor":"0,032","topicId":"decimalDivisor","level":"decimalDivisor","answer":"22,5"}};
assert.equal(tasks.length,28);assert.equal(Object.keys(bank).length,14);
assert(!/Сколько знаков после запятой нужно оставить|Выполни действие без запятых/.test(JSON.stringify(tasks.slice(0,4))));
for(const [i,{answer,...t}] of Object.entries(bank)){assert.equal(tasks[i].formula,t.dividend+' : '+t.divisor);const p=G.plan(t);assert(G.equal(p.quotient,answer));assert(p.actions.some(a=>a.kind==='subtract'));if(t.topicId==='decimalDivisor')assert(p.actions.some(a=>a.kind==='shift-count'))}
const types={'.js':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css'};
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep)){res.writeHead(403);res.end();return}try{res.setHeader('Content-Type',types[path.extname(f)]||'text/plain');res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch(),errors=[];
 try{
  const ctx=await b.newContext({viewport:{width:1280,height:900}}),p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin+route);
  await p.evaluate(()=>localStorage.setItem('mathExamBasics.guidedDivision.v1','preserve-other-route'));
  assert.match(await p.locator('#question').innerText(),/сложение столбиком/);
  assert.match(await p.locator('#context').innerText(),/3,8(?:\s|$)/);
  assert(!/3,80/.test(await p.locator('#context').innerText()));
  for(let i=0;i<tasks.length;i++){
   const t=tasks[i];
   if(t.notebook){
    await p.locator('.native-frame').waitFor();
    let frame=await p.locator('.native-frame').elementHandle().then(el=>el.contentFrame());
    await frame.waitForFunction(()=>!!window.__divisionGuidedDebug);
    assert.equal(await frame.locator('#problem').innerText(),t.formula);
    if(i===12){
     const before=await frame.evaluate(()=>{const d=window.__divisionGuidedDebug,s=d.state();return s.sessions[s.active].step});
     await frame.locator('#answer').fill('9999');await frame.locator('#primary').click();
     assert.equal(await frame.evaluate(()=>{const s=window.__divisionGuidedDebug.state();return s.sessions[s.active].step}),before);
     await frame.locator('#answer').fill((await frame.evaluate(()=>window.__divisionGuidedDebug.plan().actions[0])).answer);await frame.locator('#primary').click();
     await p.reload();await p.locator('.native-frame').waitFor();frame=await p.locator('.native-frame').elementHandle().then(el=>el.contentFrame());await frame.waitForFunction(()=>!!window.__divisionGuidedDebug);
     assert.equal(await frame.evaluate(()=>{const s=window.__divisionGuidedDebug.state();return s.sessions[s.active].step}),before+1);
    }
    await frame.evaluate(()=>{const d=window.__divisionGuidedDebug;for(let j=0;j<220;j++){const s=d.state(),session=s.sessions[s.active];if(session.done)return;const a=d.plan().actions[session.step];if(a.options)document.querySelector('[data-option="'+a.answer+'"]').click();else document.getElementById('answer').value=a.answer;document.getElementById('answer-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))}throw Error('Example did not finish')});
    assert.equal(await frame.locator('.quotient').innerText().then(s=>s.replace(/\s/g,'')),bank[i].answer);
    await p.locator('#notebookNext').waitFor({state:'visible'});await p.locator('#notebookNext').click();
   }else{
    for(const step of t.steps){
     if(step.kind==='num'){await p.locator('#ans').fill(String(step.answer[0]/step.answer[1]).replace('.',','))}
     else if(step.kind==='choice'){const pos=step.choices.indexOf(step.answer);await p.locator('#fields button').nth(pos).click()}
     else throw Error('Unexpected warmup step '+step.kind);
     await p.locator('#check').click();
    }
    await p.locator('#nextTask').click();
   }
  }
  assert.match(await p.locator('#finalScore').innerText(),/28 \/ 28/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('mathExamBasics.guidedDivision.v1')),'preserve-other-route');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('mathexam-grade6-decimals-v3')).records[12].errors),1);
  await ctx.close();
  const mobile=await b.newContext({viewport:{width:390,height:844}}),m=await mobile.newPage();m.on('pageerror',e=>errors.push(e.message));await m.goto(origin+route);await m.locator('#stages button').nth(3).click();await m.locator('.native-frame').waitFor();const f=await m.locator('.native-frame').elementHandle().then(el=>el.contentFrame());await f.waitForFunction(()=>!!window.__divisionGuidedDebug);assert(await f.locator('#decimal-shift').isVisible());assert(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await mobile.close();
  assert.deepEqual(errors,[]);console.log('GRADE6_NATIVE_DECIMAL_ROUTE_OK: all 28 tasks, 14 native notebooks, exact answers, saved draft, wrong answer, mobile, no shared storage overwrite.');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
