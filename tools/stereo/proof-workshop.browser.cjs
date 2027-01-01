'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),course=require(root+'/stereo-course/data/course.json');
const output=process.env.STEREO_ARTIFACTS;
const base='http://localhost/stereo-course/';
const formula={cylinder:'20*pi',cone:'60*pi',sphere:'64*pi','prism-volume':'12*pi','sphere-volume':'32*pi/3'};
async function checkNavigator(page,lesson){
 const host=page.locator('#maxexam-public-assistant');
 assert.equal(await host.count(),1,'one online course navigator');
 const control=await host.evaluate(el=>{
  const button=el.shadowRoot.querySelector('.launcher'),box=button.getBoundingClientRect(),header=el.closest('.topbar').getBoundingClientRect();
  return {position:getComputedStyle(button).position,inline:box.top>=header.top&&box.bottom<=header.bottom,
   accessible:box.width>=44&&box.height>=44&&document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)===el,
   book:el.hasAttribute('data-oge-inline')};
 });
 assert.deepEqual(control,{position:lesson?'static':'fixed',inline:lesson,accessible:true,book:false},'mobile map and lesson share a tappable navigator');
}
async function checkScene(page,key){
 const result=await page.evaluate(()=>{
  const labels=[...document.querySelectorAll('#app svg .am-label')].map(e=>({text:e.textContent,b:e.getBoundingClientRect().toJSON()}));
  const clashes=[];
  for(const [i,a] of labels.entries())for(const b of labels.slice(i+1)){
   if(Math.min(a.b.right,b.b.right)-Math.max(a.b.left,b.b.left)>1&&Math.min(a.b.bottom,b.b.bottom)-Math.max(a.b.top,b.b.top)>1)clashes.push([a.text,b.text]);
  }
  const home=document.querySelector('.stage-footer [data-action="home"]');
  return {labels:labels.map(l=>l.text),clashes,overflow:document.documentElement.scrollWidth-innerWidth,
   clipped:home.scrollHeight>home.clientHeight||home.scrollWidth>home.clientWidth,
   taskButtons:[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='К задаче'&&b.getClientRects().length).length};
 });
 assert(result.overflow<=1,key+' document fits');
 assert(!result.clipped,key+' map button fits');
 assert(result.taskButtons<=1,key+' duplicate actions');
 assert.deepEqual(result.clashes,[],key+' overlapping labels');
 for(const label of result.labels)assert(!/^(?:C\d+|T[A-D]\d?|K\d+)$/i.test(label),key+' technical label '+label);
 if(/^(sphere|cylinder)\//.test(key))assert(result.labels.length<=8,key+' label count');
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.STEREO_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:700},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
   if(url.origin!=='http://localhost'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
   return route.fulfill({path:file});
  });
  if(output)fs.mkdirSync(output,{recursive:true});
  await page.goto(base);
  await checkNavigator(page,false);
  for(const {id} of course.units){
   await page.evaluate(id=>document.querySelector('[data-unit="'+id+'"]').click(),id);
   await page.locator('[data-investigation-model] svg').waitFor();
   if(id===course.units[0].id)await checkNavigator(page,true);
   await checkScene(page,id+'/predict');
   if(output&&['sphere','cylinder'].includes(id))await page.screenshot({path:path.join(output,id+'-predict.png'),fullPage:true});
   await page.evaluate(()=>document.querySelector('[data-stage="2"]').click());
   await page.locator('#proof-model svg').waitFor();
   await checkScene(page,id+'/proof');
   if(output&&id==='plane-equation')await page.screenshot({path:path.join(output,id+'-proof.png'),fullPage:true});
   if(formula[id]||id==='euler'){
    await page.evaluate(()=>document.querySelector('[data-stage="4"]').click());
    await page.locator('#task-model svg').waitFor();
    await checkScene(page,id+'/task');
    if(formula[id])assert.match(await page.locator('#final-answer-note').textContent(),/pi/);
   }
   await page.evaluate(()=>document.querySelector('[data-action="home"]').click());
  }
  await checkNavigator(page,false);
  for(const [id,input] of Object.entries(formula)){
   const actual=await page.evaluate(({id,input})=>{
    const u=STEREO_COURSE.units.find(u=>u.id===id),answer=StereoTasks.make(u.task,0,2,id).a;
    return [Answer.equal(input,answer),Answer.equal(answer.toFixed(3).replace('.',','),answer),Answer.equal(input+'+1',answer)];
   },{id,input});
   assert.deepEqual(actual,[true,true,false],id+' exact answer and decimal');
  }
  // A finished chain from the old box lesson must not auto-complete coordinates.
  await page.evaluate(()=>localStorage.setItem('mathExamStereo.v1',JSON.stringify({version:1,units:{coordinates:{stage:2,proof:true,proofDone:['s0','s1','s2'],written:'Старое доказательство',independent:2}}})));
  await page.goto(base+'#coordinates');await page.reload();
  assert.equal(await page.locator('[data-proof]').count(),3);
  assert.match(await page.locator('.previous-proof').textContent(),/Старое доказательство/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mathExamStereo.v1')).units.coordinates.independent),2);
  assert.deepEqual(errors,[]);
  console.log('STEREO_WORKSHOP_OK: 39 mobile investigation and proof scenes, answer formats, map and task actions, legacy proof isolation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
