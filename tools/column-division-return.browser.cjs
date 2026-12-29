'use strict';
// Run from repository root with Playwright available on NODE_PATH.
// Synthetic personal browser records only. Never open or change a cabinet.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=path.join(root,'trainers/oge-basics');
const A=require(path.join(base,'learning-contracts.js')),C=require(path.join(base,'multiplication-division/division-course-core.js')),M=require(path.join(base,'multiplication-division/multiplication-column-core.js'));
const script=new vm.Script(fs.readFileSync(path.join(base,'multiplication-division/division-course-practice.js'),'utf8'));
const stages=[...C.stages,...M.stages];
assert.equal(stages.length,26);
const key=id=>'mathExamBasics.divisionCourse.v1.'+id;
const val=x=>Number(String(x).replace(',','.'));
function oracle(s){
 const parts=s.divisionTasks.length?s.divisionTasks:[{prompt:s.task.prompt,startIndex:0,endIndex:s.steps.length}];
 return parts.map(({prompt,startIndex,endIndex,task})=>{
  const steps=s.steps.slice(startIndex,endIndex),last=steps.at(-1),first=steps[0];
  const [a,b]=prompt.split('Подбери одну цифру для ').at(-1).match(/\d+(?:,\d+)?/g).map(val);
  let result,other;
  if(task){
   const q=val(task.dividend)/val(task.divisor);
   result=task.level==='remainder'?Math.floor(q):q;
   const remainder=steps.find(x=>x.kind==='final-remainder');
   if(remainder)assert.equal(val(remainder.answer),a-b*result);
  }else if(s.contentId.endsWith('first-part')){
   let n=String(a).slice(0,1);
   while(Number(n)<b&&n.length<String(a).length)n=String(a).slice(0,n.length+1);
   result=Number(n);
  }else if(s.contentId.endsWith('bring-digit')){
   const rest=Math.trunc(a/10)%b;result=rest*10+a%10;other=a%10;
  }else if(s.contentId.endsWith('multiply-bridge')){result=a;other=a*b;}
  else if(prompt.includes('×'))result=a*b;
  else if(prompt.includes('−'))result=a-b;
  else result=Math.floor(a/b);
  assert.ok(Math.abs(val((steps.find(x=>x.kind==='answer')||last).answer)-result)<1e-8,prompt+' ⇒ '+result);
  if(other!==undefined)assert.equal(val(first.answer),other);
  return {prompt,result,other};
 });
}
function verify(prev,next){
 const a=oracle(prev),b=oracle(next);
 assert.equal(a.length,b.length);
 for(const [i,x] of b.entries()){
  assert.ok(!a.some(q=>q.prompt===x.prompt),x.prompt);
  assert.notEqual(a[i].result,x.result,x.prompt);
  if(x.other!==undefined)assert.notEqual(a[i].other,x.other,x.prompt);
 }
}
function controller(id,seed){
 const x=A.create(id,seed);x.state.answer='9';
 let saved=JSON.stringify({version:1,seed,state:x.state,assisted:true,errors:1,generatorVersion:x.taskSpec.generatorVersion});
 const storage={getItem:k=>k===key(id)?saved:null,setItem(k,v){if(k===key(id))saved=v;}};
 const document={body:{dataset:{courseId:id}},createElement(){return {setAttribute(){}};},getElementById(){return {before(){},closest(){return null;}};},addEventListener(){}};
 const window={localStorage:storage,MathExamRemediation:A,DivisionCourse:C,MultiplicationColumn:M};
 script.runInNewContext({window,document,queueMicrotask});
 let send,last;
 window.MathExamLearning.register({subscribe:f=>send=f,applyState:p=>last=p.taskSpec});
 return async()=>{send({kind:'new-task'});await Promise.resolve();return last;};
}
async function numeric(){
 let count=0,same=0;
 for(const {id} of stages){
  for(const seed of [...Array.from({length:100},(_,i)=>i+1),0,4294967295]){
   const prev=A.create(id,seed).taskSpec;
   if(seed>=1&&seed<=100){
    let n=seed,next=A.create(id,++n).taskSpec;
    while(next.task.prompt===prev.task.prompt&&n-seed<64)next=A.create(id,++n).taskSpec;
    const before=oracle(prev),after=oracle(next);
    if(before.some((x,i)=>(id.endsWith('multiply-bridge')?x.other===after[i].other:x.result===after[i].result)))same++;
   }
   const next=await controller(id,seed)();
   assert.notEqual(next.seed,seed,id+' '+seed);verify(prev,next);count++;
  }
 }
 console.log('COLUMN_ORACLE_OK',count,'previous matching positions among 2600 pairs',same);
}
const origin='https://local.invalid';
async function handle(route){
 const u=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
 return route.fulfill({path:file});
}
async function run(b,width){
 const p=await b.newPage({viewport:{width,height:820}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',handle);
 p.setDefaultNavigationTimeout(120000);p.setDefaultTimeout(7500);
 const el=x=>p.locator(x),press=x=>el(x).press('Enter');
 const enter=async v=>{await el('#lm-answer').fill(String(v));await press('#lm-answer');};
 const saved=id=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key(id));
 const swap=async()=>{
  if(await el('#lm-new').isHidden())await press('#lm-tools summary');
  await press('#lm-new');await el('#lm-answer').waitFor();
 };
 const fits=async id=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' '+width);
 for(const {id} of stages){
  const first=A.create(id,1).taskSpec;
  await p.goto(origin+'/trainers/oge-basics/'+id+'.html');
  await el('#lm-answer').waitFor();await fits(id);
  assert.ok(await el('.lm-feedback.solution,.lm-feedback.hint').count()===0);
  await enter(first.steps[0].answer==='9'?'8':'9');
  assert.ok((await el('.lm-feedback.incorrect').innerText()).length>25);
  await press('.bh-toggle');
  assert.ok(await el('.lm-feedback.hint').isVisible());
  assert.equal(await el('.lm-feedback.solution').count(),0);
  await fits(id);
  if(width===320){await press('#lm-solution');assert.ok(await el('.lm-feedback.solution').isVisible());}
  const before=await saved(id);assert.equal(before.assisted,true);assert.equal(before.errors,1);
  await swap();const newer=await saved(id);
  verify(first,A.create(id,newer.seed).taskSpec);
  assert.equal(newer.errors,0);assert.equal(newer.assisted,false);
  assert.ok(await el('#lm-answer').evaluate(e=>e===document.activeElement));
  await el('#lm-answer').fill('7');await p.reload();
  const back=p.getByRole('button',{name:'К предыдущему черновику'});
  await back.press('Enter');
  const recovered=await saved(id);
  assert.deepEqual(recovered.state,before.state,id);assert.equal(recovered.seed,1);
  assert.equal(recovered.assisted,true);assert.equal(recovered.errors,1);
  assert.match(await el('.course-local-notice').innerText(),/Знакомый/);
  assert.ok(await el(width===320?'.lm-feedback.solution':'.lm-feedback.hint').isVisible());
  await fits(id);await p.reload();assert.equal(await el('#lm-answer').inputValue(),before.state.answer);
  await back.press('Enter');assert.equal(await el('#lm-answer').inputValue(),'7');
  assert.equal((await saved(id)).seed,newer.seed);assert.equal((await saved(id)).assisted,false);
  await back.press('Enter');
  for(const q of first.steps)await enter(q.answer);
  const completed=await saved(id);assert.equal(completed.state.completed,true,id);
  assert.match(await el('.course-local-notice').innerText(),/Знакомый/);
  await back.press('Enter');assert.equal(await el('#lm-answer').inputValue(),'7');
  assert.equal(await back.isVisible(),false);await fits(id);
  assert.ok(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).hasCompleted,'mathExamBasics.divisionCourse.history.v1.'+id));
  console.log('COLUMN_STAGE',width,id);
 }
 assert.deepEqual(errors,[]);await p.close();
}
(async()=>{await numeric();const b=await chromium.launch();try{await run(b,320);await run(b,1280);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
