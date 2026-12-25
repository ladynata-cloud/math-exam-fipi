'use strict';
// Run from the repository root with Playwright available on NODE_PATH.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.cwd(),origin='https://mathexam.space';
const bank=require(path.join(root,'data/task14-progressions-2022-2025.json')).tasks;
const answers=[46,47,10,351,155,15,14520,8190,34,52,-31,-27,4,6,145,329,5,4,65030,49380,530,580,
  48,68,78,120,5,15,11,8,14,13,1233,642,12,21,4,4.2,599,399,38,44,16,24];
const traps=[49,50,6,117,5,4,7260,4095,64,100,24,35,3,5,49,83,600,366,1010,810,570,520,2,4,156,240,
  160,240,10,7,15,14,13,18,6,39,40,42,639,411,66,88,4,6];
const extra=new Map([[4,405],[5,84],[35,8]]);
const peers=[2,1,6,0,0,3,8,7,10,9,12,11,14,13,16,15,18,17,20,19,22,21,24,23,26,25,28,27,30,29,32,31,34,33,0,42,38,37,40,39,36,41,44,43];
const url=s=>origin+'/trainers/task14-progressions-trainer_old'+s+'.html';
async function route(r){
 const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
 if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
 return r.fulfill({path:file});
}
async function run(b,suffix,width){
 const context=await b.newContext({viewport:{width,height:840}});
 await context.route('**/*',route);
 const p=await context.newPage(),errors=[];
 p.setDefaultTimeout(5000);
 p.on('pageerror',e=>errors.push(e.message));
 const el=s=>p.locator('#'+s),press=s=>el(s).press('Enter'),read=s=>el(s).innerText();
 const ready=async()=>p.waitForFunction(()=>document.getElementById('taskText')?.textContent.length>50&&
   !document.getElementById('answerInput').disabled);
 const reload=async()=>{await p.reload();await ready();};
 const field=el('answerInput'),send=async v=>{await field.fill(String(v));await press('answerInput');};
 const hidden=async()=>{assert.equal(await el('correctAnswerText').isVisible(),false);assert.equal(await el('correctAnswerText').textContent(),'');};
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
   [...document.querySelectorAll('#trainerCard button,#trainerCard input,#trainerCard select,#taskImage,#resultLine,#solutionBlock')]
   .filter(e=>e.getClientRects().length).every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1;})),width+' overflow');
 await p.addInitScript(()=>{Math.random=()=>Number(sessionStorage.getItem('seed')||0);});
 try{
  await p.goto(url(suffix));await ready();
  for(let i=0;i<bank.length;i++){
   // Only the disposable test context is used. Each case starts with a new learner.
   if(i){await p.evaluate(v=>{localStorage.clear();sessionStorage.setItem('seed',String(v));},(i+.2)/bank.length);await reload();}
   const t=bank[i],id=i+1;
   assert.equal(t.id,id);assert.equal(Number(t.answer.canonical),answers[i]);
   assert.equal(await read('taskText'),t.text,id+' condition');
   assert.equal(await field.inputValue(),'');assert(!await el('hintList').isVisible());
   if([7,8,9,10,25,26].includes(id)){
    await el('taskImage').evaluate(e=>e.decode());
    assert((await el('taskImage').getAttribute('alt')).length>80);
   }else assert(!await el('taskImage').isVisible());
   await hidden();await fit();
   await press('checkBtn');await hidden();assert.match(await read('resultLine'),/Сначала/);
   if(id===1){
    for(const v of ['46/1/2','4 6','46/0','0x2e']){await send(v);await hidden();assert.match(await read('resultLine'),/число/);}
    assert(!await el('solutionBtn').isVisible());
    if(!suffix){
     await el('modeSelect').selectOption('standard');assert(await el('hintBtn').isDisabled());
     await el('modeSelect').selectOption('basic');assert(await el('hintBtn').isEnabled());
    }
   }
   if(id===1){
    await send('46,00000000001');await hidden();assert.match(await read('resultLine'),/точный/);
   }
   await send(traps[i]);
   const action=await read('resultLine');
   assert(action.length>20,id+' needs a next step');
   await hidden();await fit();
   await press('hintBtn');await press('otherMethod');
   const help=await read('hintList');
   assert.equal(await el('hintList').locator('li').count(),2,id+' two routes');
   assert(!help.includes(action));await hidden();await fit();
   if([1,7,18,25,38,44].includes(id)){
    await reload();assert.equal(await read('hintList'),help);assert.equal(await read('resultLine'),action);
    await field.fill('1,');await reload();assert.equal(await field.inputValue(),'1,');await hidden();
    assert.equal(await el('resultBlock').isVisible(),false);
   }
   await press('solutionBtn');
   assert.equal(await read('correctAnswerText'),String(answers[i]).replace('.',','));
   assert((await read('solutionList')).length>30);await fit();
   if(id===7||id===38){await reload();assert(await el('solutionList').isVisible());}
   await send(id===38?'21/5':id===11?'−31':id===1?'23 / ,5':answers[i]);assert.match(await read('resultLine'),/после разбора/);
   if(!suffix)assert.equal(await read('statAccuracy'),'0 / 1');
   await press('similarTask');
   const peer=peers[i],answer=peer?answers[peer-1]:extra.get(id);
   assert.notEqual(answer,answers[i]);assert.notEqual(await read('taskText'),t.text);
   if(peer)assert.equal(await read('taskText'),bank[peer-1].text);
   else assert.match(await read('progressionNote'),/Авторская/);
   await hidden();assert.equal(await field.inputValue(),'');
   await field.fill('7,');
   if(id%7===0||!peer){await reload();assert.equal(await field.inputValue(),'7,');}
   await send(answer);assert(await field.evaluate(e=>e.readOnly));
   if(!suffix)assert.equal(await read('statAccuracy'),peer?'1 / 2':'0 / 1');
   if(id!==36&&id!==41&&id!==42){
    await press('similarTask');assert.match(await read('progressionNote'),/Знакомое/);
    await hidden();assert.equal(await field.inputValue(),'');
    await send(answers[i]);assert.match(await read('resultLine'),/знакомом/);
    if(!suffix)assert.equal(await read('statAccuracy'),peer?'1 / 2':'0 / 1');
   }
   assert.deepEqual(errors,[]);
  }
  console.log('BANK_OK',suffix||'old',width,bank.length);
 }finally{await context.close();}
}
async function boundaries(b){
 const context=await b.newContext({viewport:{width:320,height:800}});
 await context.route('**/*',route);
 try{
  const open=async suffix=>{
   const p=await context.newPage();p.setDefaultTimeout(5000);
   await p.addInitScript(()=>{Math.random=()=>0;});
   await p.goto(url(suffix));await p.waitForSelector('#progressionNote');
   await p.waitForFunction(()=>!document.querySelector('#answerInput').disabled);
   return p;
  };
  const a=await open('');
  await a.press('#hintBtn','Enter');await a.fill('#answerInput','4,');
  const b1=await open('_steps');
  assert.equal(await b1.inputValue('#answerInput'),'4,');
  assert.match(await b1.innerText('#progressionNote'),/С помощью/);
  await b1.fill('#answerInput','92/2');await b1.press('#answerInput','Enter');
  assert.match(await b1.innerText('#resultLine'),/с помощью/);
  await b1.press('#solutionBtn','Enter');
  await a.fill('#answerInput','45');
  const c=await open('');
  assert.equal(await c.inputValue('#answerInput'),'92/2');assert(await c.isVisible('#solutionList'));
  assert.equal(await c.innerText('#statAccuracy'),'0 / 1');
  await c.selectOption('#topicSelect',{label:'Геометрическая прогрессия'});
  assert.equal(await c.innerText('#taskText'),bank[2].text);
  await c.fill('#answerInput','6');await c.press('#answerInput','Enter');
  await c.press('#resetBtn','Enter');assert.equal(await c.inputValue('#answerInput'),'');
  assert.match(await c.innerText('#progressionNote'),/Исправление/);
  await c.press('#newTaskBtn','Enter');assert.notEqual(await c.innerText('#taskText'),bank[2].text);
  await c.evaluate(()=>{localStorage.setItem('mathExam.legacy.progressions.v1.position','{');});
  const d=await open('');
  assert.match(await d.innerText('#progressionStorage'),/не гарантируется/);
  await d.fill('#answerInput','46');await d.press('#answerInput','Enter');
  assert.match(await d.innerText('#resultLine'),/Верно/);
  console.log('RETURN_AND_STORAGE_OK');
 }finally{await context.close();}
 const denied=await b.newContext({viewport:{width:320,height:800}});
 try{
  await denied.route('**/*',route);
  await denied.addInitScript(()=>{Math.random=()=>6.2/44;Storage.prototype.setItem=()=>{throw Error('quota');};});
  const p=await denied.newPage();
  await p.route('**/assets/task14/*.jpeg',r=>r.abort());
  await p.goto(url('_steps'));
  await p.waitForSelector('#figureText');
  assert.match(await p.innerText('#figureText'),/1, 1, 2, 2/);
  assert.match(await p.innerText('#progressionStorage'),/не гарантируется/);
  await p.fill('#answerInput','7260');await p.press('#answerInput','Enter');
  assert.match(await p.innerText('#resultLine'),/звену/);
  await p.fill('#answerInput','14520');await p.press('#answerInput','Enter');
  assert.match(await p.innerText('#resultLine'),/исправлена/);
  console.log('IMAGE_AND_QUOTA_OK');
 }finally{await denied.close();}
}
(async()=>{const b=await chromium.launch();try{
 await boundaries(b);
 for(const width of [320,1280])for(const suffix of ['','_steps'])await run(b,suffix,width);
}finally{await b.close();}})();
