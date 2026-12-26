'use strict';
// Run with Node and Playwright. All storage is synthetic in fresh contexts.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=root+'/stereo-course/textbook';
const data=require(base+'/assets/early-practice-data.js'),course=require(base+'/data/course.json');
const practice=require(base+'/assets/early-practice.js'),math=require(base+'/assets/engine.js');
const all=[];
for(const [n,topic]of Object.entries(data.topics)){
 const id=course.lessons.find(t=>t.source.collection==='theory'&&+t.source.point===+n).id;
 topic.tasks.forEach((task,i)=>all.push({task,id,i}));
}
for(const [id,task]of Object.entries(data.supplements))all.push({task,id,i:0});
assert.equal(all.length,67);
assert.equal(Object.keys(practice.practicePairs).length,67);
assert.equal(all.reduce((n,t)=>n+t.task.steps.length,0),171);
const sqrt=Math.sqrt;
const exact={
 13:24*3/(3+5),17:72,19:180-118,24:11,25:75*9/25,31:9**2,32:Math.hypot(4,4),
 36:0,41:sqrt(15**2-9**2),42:Math.hypot(9,12),43:sqrt(25**2-7**2),45:Math.hypot(7,24),
 46:90-60,47:sqrt(16**2-8**2),48:Math.hypot(5,2,2),50:10*Math.sin(2*Math.PI/3),
 52:18/4,54:9/Math.cos(Math.PI/3),55:Math.hypot(12/2,8),58:9/Math.sin(Math.PI/6),
 59:180-46,60:12*Math.sin(5*Math.PI/6)/2,61:6/sqrt(2)*Math.sin(Math.PI/4),
 62:sqrt(17**2-8**2)/2,63:Math.atan2(4,sqrt(8**2-4**2))*180/Math.PI,
 64:Math.acos(Math.hypot(6,8)/(10*sqrt(2)))*180/Math.PI,65:6**2-3**2,66:3*sqrt(3)/.5/Math.sin(Math.PI/3)
};
const names={
 0:'CC1',1:'B',2:'DD1',3:'DC',4:'C',5:'(C1CD)',6:'DC',7:'C1B1',8:'да',9:'B1C1',10:'D1',
 11:'A1D1',12:'да',14:'DB',15:'C1C',16:'B1C1',18:'D1D',20:'A1A',21:'B1C1',22:'да',23:'D1A1',
 26:'CB',27:'DC',28:'D1',29:'A1A',30:'CB',33:'DD1',34:'да',35:'D',37:'DC',38:'BA',39:'C',40:'A1',
 44:'CK',49:'DC',51:'прямой',53:'CA',56:'P',57:'MA'
};
const pairs=all.map(({task},i)=>{
 const s=practice.practicePairs[task.title];
 assert(s&&s.hint&&s.check&&s.check!==s.hint&&s.why&&s.prompt!==task.given);
 for(const [k,step]of task.steps.entries()){
  assert.notEqual(practice.retryAdvice(task,k,'999',math),step.hint,task.title+' '+k);
  for(const [aliases,message]of Object.entries(step.mistakes||{})){
   for(const a of aliases.split('|'))assert.equal(practice.retryAdvice(task,k,a,math),message);
  }
 }
 for(const a of s.answers)assert.equal(practice.classify(s,a,math).status,'correct',i+' '+a);
 for(const step of task.steps)for(const a of step.answers)assert.notEqual(practice.classify(s,a,math).status,'correct','old '+i+' '+a);
 if(s.kind==='number'){
  const [a,b]=s.answers[0].split('√'),value=b?(+a||1)*sqrt(+b):a.includes('/')?+a.split('/')[0]/+a.split('/')[1]:Number(a);
  assert(Math.abs(value-exact[i])<1e-8,'numeric '+i);
 }else assert.equal(practice.classify(s,names[i],math).status,'correct','geometric '+i);
 return s;
});
assert.equal(new Set(pairs.map(s=>s.prompt)).size,67);
assert.equal(practice.classify(pairs[16],'C1B1',math).status,'wrong');
const origin='https://local.invalid';
async function handle(route){
 const u=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
 return route.fulfill({path:file});
}
async function run(b,width){
 const context=await b.newContext({viewport:{width,height:820}});
 await context.route('**/*',handle);
 const errors=[];
 async function open(id){
  const page=await context.newPage();page.setDefaultTimeout(7500);page.setDefaultNavigationTimeout(120000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/stereo-course/textbook/index.html#'+id);
  await page.locator('#ep-answer').waitFor();
  return page;
 }
 const p=await open(all[0].id),old=await open(all[0].id);
 const field='#ep-answer',extra='#ep-extra',area='.ep-transfer',next='.ep-control>button.early-primary';
 async function submit(sel,text){await p.fill(sel,text);await p.press(sel,'Enter');}
 async function reload(){await p.reload();await p.locator(field).waitFor();}
 async function narrow(){
  const issue=await p.evaluate(()=>{
   const w=document.documentElement.clientWidth;
   return [document.documentElement.scrollWidth-w,...[...document.querySelectorAll('#early-practice input,#early-practice button,#early-practice svg')].filter(n=>{
    const r=n.getBoundingClientRect();return r.left< -1||r.right>w+1;
   }).map(n=>n.id||n.textContent.slice(0,20))];
  });
  assert.deepEqual(issue,[0]);
 }
 const press=label=>p.locator(area).getByRole('button',{name:label,exact:true}).press('Enter');
 for(const [j,{task,id,i}]of all.entries()){
  const s=pairs[j];
  if(j&&all[j-1].id!==id){
   await p.goto(origin+'/stereo-course/textbook/index.html#'+id);
   await p.waitForFunction(title=>document.querySelector('.ep-body h3')?.textContent===title,task.title);
  }
  if(i)await p.locator('.ep-switch button').nth(i).press('Enter');
  assert.equal(await p.textContent('.ep-body h3'),task.title);
  assert.equal(await p.locator(area).count(),0);
  assert.equal(await p.locator('.ep-grid svg[role="img"][aria-label]').count(),Number(task.scene!=='none'));
  const wrong=Object.keys(task.steps[0].mistakes||{})[0]?.split('|')[0]||(j?'999':'AB');
  await submit(field,wrong);
  const retry=await p.textContent('.ep-feedback');
  assert.match(retry,/Пока не совпало/);
  if(!j)assert.match(retry,/ребро основания/);
  await narrow();
  if(j%8===0){
   await reload();assert.equal(await p.inputValue(field),wrong);assert.equal(await p.textContent('.ep-feedback'),retry);
   await p.fill(field,'AB123');await reload();assert.equal(await p.textContent('.ep-feedback'),'');assert.equal(await p.inputValue(field),'AB123');
   await submit(field,wrong);assert.match(await p.textContent('.ep-feedback'),/Пока не совпало/);
  }
  if(j===1){
   await p.press('.ep-control .ep-hint button','Enter');await reload();
   await p.press('.ep-control .ep-hint button','Enter');await reload();assert.match(await p.textContent('.ep-control .ep-hint'),/Объяснение/);
  }
  const mainDraft=await p.inputValue(field);
  await press('Решить на новых данных');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'ep-extra');
  assert.equal(await p.locator(area+' svg[aria-label]').count(),Number(!!s.scene));
  assert.equal(await p.locator(area+' .ep-hint').count(),0);
  if(s.scene.startsWith('tetra')){
   const gap=await p.locator(area+' svg').evaluate(svg=>{
    const point=id=>svg.querySelector('[data-ep-point="'+id+'"] circle').getBoundingClientRect();
    const [a,b,c]=['B','D','C'].map(point);
    return Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/Math.hypot(b.x-a.x,b.y-a.y);
   });
   assert(gap>25,'C must remain legible away from edge BD');
  }
  await submit(extra,'');assert.equal(await p.locator(area+' .ep-solution').count(),0);
  await submit(extra,task.steps.at(-1).answers[0]);
  if(!await p.textContent(area+' .ep-feedback'))throw Error('Missing retry '+task.title);
  if(!await p.locator(area).getByText('Показать разбор',{exact:true}).count())await submit(extra,'999');
  await press('Как проверить свой ход');await narrow();
  await press('Показать разбор');await narrow();
  if(j%8===0){
   await p.fill(extra,'314');await reload();assert.equal(await p.inputValue(extra),'314');
   assert.equal(await p.locator(area+' .ep-solution').count(),1);
  }
  await press('Назад к исходному шагу');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'ep-answer');
  assert.equal(await p.inputValue(field),mainDraft);
  await press('Продолжить самопроверку');
  await submit(extra,names[j]||s.answers[0]);assert.match(await p.textContent(area+' .ep-correct'),/с помощью/);
  await press('Повторить знакомое условие');
  await submit(extra,s.answers[0]);assert.match(await p.textContent(area+' .ep-correct'),/знакомый повтор/);
  await press('Назад к исходному шагу');
  for(const [k,step]of task.steps.entries()){
   if(k){
    await p.press(next,'Enter');
    const example=Object.keys(step.mistakes||{})[0]?.split('|')[0]||'999';
    await submit(field,example);
    assert.match(await p.textContent('.ep-control .ep-feedback'),/Пока не совпало/,task.title+' '+k+' '+example);
   }
   if(j&&(k||j!==1)){
    await p.press('.ep-control .ep-hint button','Enter');
    assert(await p.locator('.ep-control .ep-hint p').count());
    assert.match(await p.textContent('.ep-control .ep-feedback'),/Пока не совпало/);
    await narrow();
   }
   await submit(field,step.answers[0]);assert.equal(await p.locator('.ep-grid .ep-correct').count(),1,task.title+' '+k);
   await narrow();
  }
  assert.match(await p.textContent('.ep-complete'),j?/с подсказкой/:/после исправления/);
  if(!j){
   await old.press('.ep-hint button','Enter');assert.match(await old.textContent('.ep-storage'),/другой вкладке/);
   await reload();assert.match(await p.textContent('.ep-complete'),/после исправления/);
   await old.close();
  }
  console.log('PAIR',width,j,id);
 }
 assert.deepEqual(errors,[]);await context.close();
 const bare=await b.newPage({viewport:{width,height:820}});
 await bare.route('**/*',handle);
 await bare.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('test quota');};});
 await bare.goto(origin+'/stereo-course/textbook/index.html#'+all[0].id);
 await bare.fill(field,'AB');await bare.press(field,'Enter');
 await bare.press(area+' button','Enter');await bare.fill(extra,'CC1');await bare.press(extra,'Enter');
 assert.match(await bare.textContent(area+' .ep-correct'),/самостоятельно/);
 await bare.getByRole('button',{name:'Показать разбор',exact:true}).press('Enter');
 assert.match(await bare.textContent(area+' .ep-correct'),/самостоятельно/);
 assert.match(await bare.textContent('.ep-storage'),/открытой странице/);
 await bare.close();console.log('STEREO_RETURN_OK',width);
}
(async()=>{const b=await chromium.launch();
 try{for(const width of [320,1280])await run(b,width);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
