'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const G=require('../trainers/oge-basics/multiplication-division/division-guided-core');
const route='/learning/grade6-decimals-mul-div.html';
const html=fs.readFileSync(path.join(root,route),'utf8');
const tasks=JSON.parse(html.split('\n').find(l=>l.startsWith('const tasks = ')).slice(14,-1));
const bank={"12":{"dividend":"7,5","divisor":"3","topicId":"decimalNatural","level":"decimalNatural","answer":"2,5"},"13":{"dividend":"4,2","divisor":"8","topicId":"decimalNatural","level":"decimalNatural","answer":"0,525"},"14":{"dividend":"0,84","divisor":"7","topicId":"decimalNatural","level":"decimalNatural","answer":"0,12"},"15":{"dividend":"12,48","divisor":"6","topicId":"decimalNatural","level":"decimalNatural","answer":"2,08"},"16":{"dividend":"6,3","divisor":"0,3","topicId":"decimalDivisor","level":"decimalDivisor","answer":"21"},"17":{"dividend":"7,56","divisor":"0,6","topicId":"decimalDivisor","level":"decimalDivisor","answer":"12,6"},"18":{"dividend":"0,84","divisor":"0,07","topicId":"decimalDivisor","level":"decimalDivisor","answer":"12"},"19":{"dividend":"5,4","divisor":"0,08","topicId":"decimalDivisor","level":"decimalDivisor","answer":"67,5"},"20":{"dividend":"42,84","divisor":"3,6","topicId":"decimalDivisor","level":"decimalDivisor","answer":"11,9"},"21":{"dividend":"18,957","divisor":"0,534","topicId":"decimalDivisor","level":"decimalDivisor","answer":"35,5"},"22":{"dividend":"0,048","divisor":"0,12","topicId":"decimalDivisor","level":"decimalDivisor","answer":"0,4"},"23":{"dividend":"1,75","divisor":"0,025","topicId":"decimalDivisor","level":"decimalDivisor","answer":"70"},"25":{"dividend":"4,56","divisor":"0,12","topicId":"decimalDivisor","level":"decimalDivisor","answer":"38"},"27":{"dividend":"0,72","divisor":"0,032","topicId":"decimalDivisor","level":"decimalDivisor","answer":"22,5"},"38":{"dividend":"15,36","divisor":"24","topicId":"decimalNatural","level":"decimalNatural","answer":"0,64"},"39":{"dividend":"27,54","divisor":"18","topicId":"decimalNatural","level":"decimalNatural","answer":"1,53"},"40":{"dividend":"41,76","divisor":"36","topicId":"decimalNatural","level":"decimalNatural","answer":"1,16"},"41":{"dividend":"0,672","divisor":"32","topicId":"decimalNatural","level":"decimalNatural","answer":"0,021"},"42":{"dividend":"120,6","divisor":"12","topicId":"decimalNatural","level":"decimalNatural","answer":"10,05"},"43":{"dividend":"65,024","divisor":"16","topicId":"decimalNatural","level":"decimalNatural","answer":"4,064"},"44":{"dividend":"173,25","divisor":"45","topicId":"decimalNatural","level":"decimalNatural","answer":"3,85"},"45":{"dividend":"0,49","divisor":"28","topicId":"decimalNatural","level":"decimalNatural","answer":"0,0175"},"46":{"dividend":"14,28","divisor":"2,4","topicId":"decimalDivisor","level":"decimalDivisor","answer":"5,95"},"47":{"dividend":"0,108","divisor":"0,45","topicId":"decimalDivisor","level":"decimalDivisor","answer":"0,24"},"48":{"dividend":"3,276","divisor":"0,28","topicId":"decimalDivisor","level":"decimalDivisor","answer":"11,7"},"49":{"dividend":"0,0064","divisor":"0,32","topicId":"decimalDivisor","level":"decimalDivisor","answer":"0,02"},"50":{"dividend":"56,448","divisor":"1,92","topicId":"decimalDivisor","level":"decimalDivisor","answer":"29,4"},"51":{"dividend":"1,365","divisor":"0,075","topicId":"decimalDivisor","level":"decimalDivisor","answer":"18,2"},"52":{"dividend":"8,316","divisor":"0,036","topicId":"decimalDivisor","level":"decimalDivisor","answer":"231"},"53":{"dividend":"0,1575","divisor":"0,125","topicId":"decimalDivisor","level":"decimalDivisor","answer":"1,26"},"54":{"dividend":"31,752","divisor":"2,16","topicId":"decimalDivisor","level":"decimalDivisor","answer":"14,7"},"55":{"dividend":"0,0072","divisor":"0,048","topicId":"decimalDivisor","level":"decimalDivisor","answer":"0,15"}};
assert.equal(tasks.length,56);assert.equal(Object.keys(bank).length,32);
const order=tasks.map((_,i)=>i).sort((i,j)=>tasks[i].group-tasks[j].group||i-j);
assert.deepEqual(tasks.reduce((a,t)=>(a[t.group]++,a),[0,0,0,0]),[4,20,12,20]);
assert.match(tasks[5].steps[2].context,/data-place-shift="1"[^>]*>42<\/div>/);
assert(!tasks[5].steps[2].context.includes('>420</div>'));
assert.match(tasks[7].steps[2].context,/data-place-shift="1"[^>]*>1216<\/div>/);
assert(!/Сколько знаков после запятой нужно оставить|Выполни действие без запятых/.test(JSON.stringify(tasks.slice(0,4))));
for(const [i,{answer,...t}] of Object.entries(bank)){assert.equal(tasks[i].formula,t.dividend+' : '+t.divisor);const p=G.plan(t);assert(G.equal(p.quotient,answer));assert(p.actions.some(a=>a.kind==='subtract'));if(t.topicId==='decimalDivisor')assert(p.actions.some(a=>a.kind==='shift-count'))}

const standalone=fs.readFileSync(path.join(root,'downloads/individual-practice/grade6-decimals-mul-div.html'),'utf8');
const offlineTasks=JSON.parse(standalone.split('\n').find(l=>l.startsWith('const tasks = ')).slice(14,-1));
assert.deepEqual(offlineTasks,tasks);
assert(standalone.includes("const key='mathexam-grade6-decimals-v4';"));
const templateLine=standalone.split('\n').find(l=>l.startsWith('const notebookTemplate='));
const notebook=JSON.parse(templateLine.slice('const notebookTemplate='.length,-1));
assert.deepEqual(JSON.parse(notebook.split('\n').find(l=>l.startsWith('const bank=')).slice(11,-1)),bank);
assert(!/<script\s+src=|<link\s+rel="stylesheet"\s+href=/.test(notebook));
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
  for(const i of order){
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
  assert.match(await p.locator('#finalScore').innerText(),/56 \/ 56/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('mathExamBasics.guidedDivision.v1')),'preserve-other-route');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('mathexam-grade6-decimals-v4')).records[12].errors),1);
  await ctx.close();
  const mobile=await b.newContext({viewport:{width:390,height:844}}),m=await mobile.newPage();m.on('pageerror',e=>errors.push(e.message));await m.goto(origin+route);await m.locator('#stages button').nth(3).click();await m.locator('.native-frame').waitFor();const f=await m.locator('.native-frame').elementHandle().then(el=>el.contentFrame());await f.waitForFunction(()=>!!window.__divisionGuidedDebug);assert(await f.locator('#decimal-shift').isVisible());assert(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await mobile.close();
  const offlineContext=await b.newContext({viewport:{width:900,height:900}}),o=await offlineContext.newPage();o.on('pageerror',e=>errors.push(e.message));await offlineContext.route('http**/*',route=>route.abort());await o.goto('file://'+path.join(root,'downloads/individual-practice/grade6-decimals-mul-div.html'));await o.locator('#stages button').nth(3).click();await o.locator('.native-frame').waitFor();const of=await o.locator('.native-frame').elementHandle().then(el=>el.contentFrame());await of.waitForFunction(()=>!!window.__divisionGuidedDebug);assert.equal(await of.locator('#problem').innerText(),'6,3 : 0,3');assert(await of.locator('#decimal-shift').isVisible());await of.evaluate(()=>{const d=window.__divisionGuidedDebug;for(let j=0;j<220;j++){const s=d.state(),session=s.sessions[s.active];if(session.done)return;const a=d.plan().actions[session.step];if(a.options)document.querySelector('[data-option="'+a.answer+'"]').click();else document.getElementById('answer').value=a.answer;document.getElementById('answer-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))}throw Error('Offline example did not finish')});await o.locator('#notebookNext').waitFor({state:'visible'});assert.equal(await of.locator('.quotient').innerText().then(s=>s.replace(/\s/g,'')),'21');await offlineContext.close();
  assert.deepEqual(errors,[]);console.log('GRADE6_NATIVE_DECIMAL_ROUTE_OK: all 56 tasks, 32 native notebooks, exact answers, saved draft, wrong answer, mobile, no shared storage overwrite.');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
