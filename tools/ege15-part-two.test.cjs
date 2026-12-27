'use strict';
// Run with node --test tools/ege15-part-two.test.cjs. EGE15_BROWSER=1
// adds the same student journey in native Chromium at three viewport widths.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const folder=path.resolve(__dirname,'../ege-profil/part-two');
const api=require(path.join(folder,'state.js'));
const lessons=require(path.join(folder,'content-algebra.js')).filter(l=>l.exam===16);
const tasks=lessons.flatMap(l=>l.tasks);
const byName=id=>tasks.find(t=>t.id==='p16-'+id);
const field=t=>api.independentSet(t)[0];
const check=(id,value)=>api.openAnswer(field(byName(id)),value);
const pageHTML=fs.readFileSync(path.join(folder,'index.html'),'utf8');
const testURL='https://mathexam.space/ege-profil/part-two/';
const mainHash='#fipi/2027/15';
const taskHash=(task,mode='independent')=>'#task/'+task.id+'/'+mode;
const settle=async w=>{
 for(let i=0;i<3;i++){await w.ProfilePartTwoApp.store.flush();await new Promise(r=>setImmediate(r));}
};
function db(){
 const m=new Map();
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
}
async function boot(hash=mainHash,storage=db(),protocol=testURL){
 const {window:w}=new JSDOM(pageHTML,{url:protocol+hash,runScripts:'outside-only',pretendToBeVisual:true});
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.scrollTo=()=>{};
 Object.defineProperty(w,'localStorage',{value:storage});
 for(const script of w.document.querySelectorAll('script[src]')){
  const src=script.getAttribute('src').split('?')[0];if(src.startsWith('/assets/'))continue;
  w.eval(fs.readFileSync(path.resolve(folder,src),'utf8'));
 }
 await settle(w);
 return w;
}
async function go(w,hash){
 w.history.replaceState(null,'',hash);
 await w.ProfilePartTwoApp.render();await settle(w);
}
const item=(w,id)=>w.document.getElementById(id);
const read=(w,task)=>w.ProfilePartTwoApp.store.read(task.id);
function input(w,id,text){
 const e=item(w,id);
 assert(e,id);
 e.value=text;
 e.dispatchEvent(new w.Event('input',{bubbles:true}));
}
async function submit(w,answers,step=false){
 if(step)input(w,'step-answer',answers);
 else (Array.isArray(answers)?answers:[answers]).forEach((a,i)=>input(w,'final-'+i,a));
 item(w,step?'step-form':'final-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 await settle(w);
 return item(w,'feedback').textContent;
}
const alternatives=[
 ['x≤0 или x=1 или x>3','x<-2 или {-2;0} или x>2','x≤1 или x=3 или x>5','x≤-4 или x=-1 или x>1','x>7 или x≤2 или x=4','x≤-3 или x=2 или x>6'],
 ['1≤x≤2','2≥x≥1','0≤x≤3','-1≤x≤2','1≥x≥-2','[-1;0) ∪ [0;1]'],
 ['x>2','x<1','x>1','x<-1','7<x','x<-4'],
 ['1/2<x<1','1,5<x<2','-5/3<x<-1','x>3','x>0','нет'],
 ['x≥2','x>4','x≥2','x>5','x>=4','x>8'],
 ['x≥1 и x≠4','x>2','x≥3','x≤3 и x≠0','x<-2','x<=1']
];
test('36 tasks have neutral independent forms, whole sets and usable follow-ups for every step and field',()=>{
 assert.equal(tasks.length,36);
 lessons.forEach((lesson,row)=>lesson.tasks.forEach((task,col)=>{
  const f=field(task);
  assert.equal(f.answerFormat,'complete-set');
  assert.doesNotMatch(f.prompt,/кратност|метод|замен|случая|луч|введите|пересек|границ|сокращени/i);
  assert(api.openAnswer(f,alternatives[row][col]).correct,task.id);
  for(const sample of ['ℝ','999','∅']){
   const ans=api.openAnswer(f,sample);
   if(ans.correct)continue;
   assert(ans.mistake&&ans.hint&&ans.next&&ans.next!==ans.hint,task.id);
   assert.doesNotMatch(ans.next,/undefined|NaN|\[object|1\.66666/);
  }
  assert.equal(task.followup.retry.length,task.steps.length);
  assert.equal(task.followup.fields.length,task.final.length);
  for(const text of task.followup.retry.concat(task.followup.fields)){
   assert(text.length>20);
   assert.doesNotMatch(text,/undefined|NaN|\[object|1\.66666/);
  }
 }));
});
test('feedback follows the actual set, including forbidden points hidden in unions',()=>{
 const cases={
  'repeated-root-4':{'x≤-4 или x>1':'isolated','x≤-4 или x=-1 или x≥1':'pole','x≤-4 или x=-1 или x>0':'pole','x≤-4 или [-1;0] или x>1':'even-sign','x<-4 или {-1} или x>1':'simple-zero'},
  'exponential-interval-5':{'[1/2;4]':'back-substitution','(-2;1]':'closed','x≤-2 или x≥1':'quadratic-side'},
  'exponential-interval-6':{'[1/3;3]':'back-substitution'},
  'fixed-log-4':{'x≤-1':'log-zero','x≥3':'pole','(-1;3)':'log-negative','x>3':'log-side'},
  'variable-base-4':{'x≥3':'base-one','x<2':'base-positive','(2;3)':'log-direction'},
  'variable-base-6':{'x>2':'empty-intersection','x≥2':'argument-positive'},
  'radical-inequality-4':{'x≥5':'radical-equality','x≤2 или x>5':'negative-right'},
  'cancelled-hole-4':{'x≤3':'cancelled-hole','x<3 и x≠0':'lost-edge'},
  'cancelled-hole-5':{'x≤-2':'cancelled-hole'},
  'cancelled-hole-6':{'x<1':'lost-edge'}
 };
 for(const [id,pairs] of Object.entries(cases))for(const [input,code] of Object.entries(pairs)){
  const result=check(id,input);
  assert.equal(result.mistake,code,id+' '+input);
  assert(result.recognized&&!result.correct&&result.hint&&result.next);
 }
 assert.equal(check('repeated-root-4','x≤-4 или x=−1 или x>1/0').recognized,false);
});
test('links and task labels are neutral, hints and criteria cannot reveal a method prior to submission',async t=>{
 const w=await boot();t.after(()=>w.close());
 const d=w.document;
 const links=[...d.querySelectorAll('#inequality-check a')];
 assert.equal(links.length,6);
 assert.deepEqual(links.map(a=>a.textContent),links.map((_,i)=>'Задача '+(i+1)));
 assert.equal(d.querySelector('a[href="../school-15/"]').textContent,'Начать с нуля · диагностика и 12 этапов');
 assert.equal(d.querySelector('a[href="../school-15/#exam"]').textContent,'Смешанный зачёт');
 for(const task of tasks){
  await go(w,taskHash(task));
  assert.equal(d.querySelectorAll('[data-final]').length,1);
  assert(!d.querySelector('.proof-criteria,.task-theory,.prerequisites,.profile-skill-entry,.checklist'),task.id);
  assert(!d.querySelector('#main').textContent.includes(task.proof.criteria[0]),task.id);
  assert(!d.querySelector('#main').textContent.includes(lessons.find(l=>l.tasks.includes(task)).title),task.id);
  assert(!read(w,task).helped,task.id);
 }
 const offline=await boot(mainHash,db(),'file:///download.html');t.after(()=>offline.close());
 assert(!offline.document.querySelector('a[href*="school-15"]'));
 assert.equal(offline.document.querySelectorAll('#inequality-check a').length,6);
});
test('diagnosis, retry advice, explicit help and first-pass credits survive reload, drafts remain separate',async t=>{
 const store=db(),task=byName('repeated-root-4');
 let w=await boot(taskHash(task),store);t.after(()=>w.close());
 input(w,'proof-draft','Проверю точки по исходной дроби.');
 await submit(w,'x <');
 assert.equal(read(w,task).attemptCount,0);
 assert(!w.document.querySelector('.proof-criteria'));
 assert.match(await submit(w,'x≤-4 или x>1'),/Пропущен нуль числителя/);
 assert.equal(read(w,task).helped,false);
 assert.match(await submit(w,'x≤-4 или x=-1 или x≥1'),/знаменателя/);
 assert.equal(read(w,task).helped,false);
 assert(!w.document.querySelector('.proof-criteria'));
 w.close();w=await boot(taskHash(task),store);
 assert.match(await submit(w,'(-∞;-4] ∪ (1;∞)'),/фигурных скобках/);
 assert(read(w,task).helped&&read(w,task).attempts.at(-1).coached);
 await submit(w,alternatives[0][3]);
 assert(read(w,task).completed&&!read(w,task).independent);
 assert.equal(read(w,task).drafts.openFinal,alternatives[0][3]);
 assert.equal(item(w,'proof-draft').value,'Проверю точки по исходной дроби.');
 assert.match(item(w,'completion').textContent,/с опорой.*учитель/);
 assert.equal(w.document.querySelector('.proof-criteria').hidden,false);
 input(w,'final-0','x=0');await settle(w);
 assert(w.document.querySelector('.proof-criteria').hidden);
 assert(item(w,'completion').hidden);
 const fresh=byName('repeated-root-5');
 await go(w,taskHash(fresh));
 await submit(w,alternatives[0][4]);
 assert.match(item(w,'completion').textContent,/с первой попытки/);
 assert(w.document.querySelector('.proof-criteria').hidden);
 input(w,'proof-draft','Учитываю кратность.');await settle(w);
 assert(!w.document.querySelector('.proof-criteria').hidden);
 const fixed=byName('repeated-root-6');
 await go(w,taskHash(fixed));
 await submit(w,'x≤-3 или x>6');
 await submit(w,alternatives[0][5]);
 assert.match(item(w,'completion').textContent,/Ответ исправлен самостоятельно после замечания/);
 await go(w,mainHash);
 assert.match(item(w,'inequality-check').textContent,/первой попытки — 1.*после замечания — 1.*с опорой — 1/);
 for(const [id,button] of [['fixed-log-4','request-help'],['variable-base-4','show-solution']]){
  const other=byName(id);await go(w,taskHash(other));item(w,button).click();await settle(w);
  await submit(w,field(other).answers[0]);
  assert(read(w,other).completed&&read(w,other).helped&&!read(w,other).independent);
 }
});
test('all six families diagnose incorrect sets, count repeated mistakes as assistance and offer unused work',async t=>{
 const w=await boot();t.after(()=>w.close());
 const wrong=['x≤-4 или x>1','(-1;2]','x≤-1','x≥3','x≥5','x≤3'];
 for(const [i,l] of lessons.entries()){
  const task=l.tasks[3],expected=api.openAnswer(field(task),wrong[i]);
  await go(w,taskHash(task));
  assert((await submit(w,wrong[i])).includes(expected.hint));
  assert(!read(w,task).helped);
  assert((await submit(w,wrong[i])).includes(expected.next));
  const before=read(w,task);
  assert(before.helped&&before.wrong===2&&before.attempts.at(-1).coached);
  await submit(w,alternatives[i][3]);
  assert(!read(w,task).independent);
  assert.equal(item(w,'completion').querySelector('a').hash,taskHash(l.tasks[4]));
 }
 const empty=byName('variable-base-6');
 await go(w,taskHash(empty,'guided'));
 await submit(w,'нет');
 assert(read(w,empty).completed);
});
test('all 144 guided steps: wrong response, repeated response, action and accepted answer',async t=>{
 const w=await boot();t.after(()=>w.close());
 for(const task of tasks){
  await go(w,taskHash(task,'guided'));
  for(const [i,step] of task.steps.entries()){
   const wrong=({position:'внутри',monotonicity:'постоянна',relation:'≠','yes-no':step.answers[0]==='да'?'нет':'да'})[step.answerFormat]||'999';
   const sample=step.answers.includes(wrong)?'вне':wrong;
   const first=await submit(w,sample,true);
   const second=await submit(w,sample,true);
   assert.notEqual(first,second,task.id+' step '+i);
   assert(second.includes(task.followup.retry[i]),task.id+' step '+i);
   item(w,'step-hint').click();await settle(w);
   assert(item(w,'step-advice').textContent.includes(step.hint),task.id+' step '+i);
   await submit(w,step.answers[0],true);
   assert.equal(read(w,task).solvedSteps.length,i+1,task.id);
  }
  const finals=task.final.map(f=>String(f.answers[0]));
  for(const [i,f] of task.final.entries()){
   const bad=[...finals];bad[i]=f.answerFormat==='relation'?'≠':'999';
   await submit(w,bad);
   const second=await submit(w,bad);
   assert(second.includes(task.followup.fields[i]),task.id+' field '+i);
  }
  await submit(w,finals);
  const rec=read(w,task);
  assert(rec.helped&&rec.completed&&!rec.independent,task.id);
  await go(w,taskHash(task));
  await submit(w,field(task).answers[0]);
  assert.equal(read(w,task).drafts.openFinal,field(task).answers[0]);
  assert.deepEqual(Array.from(read(w,task).drafts.final),finals);
  assert(!read(w,task).independent);
 }
});
if(process.env.EGE15_BROWSER==='1')test('Chromium at 320, 768 and 1280 px exercises all 36 independent screens and a feedback journey',async t=>{
 const {chromium}=require('playwright');
 const root=path.resolve(folder,'../..');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true});
 t.after(()=>browser.close());
 const errors=[];
 for(const width of [320,768,1280]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  // Local files only, while retaining the real HTTPS origin and Web Locks.
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
   if(url.origin!==new URL(testURL).origin||!file.startsWith(root+path.sep))return route.abort();
   if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
   return route.fulfill({status:404,body:''});
  });
  const base=testURL+'index.html';
  await page.goto(base+mainHash);
  await page.locator('#inequality-check').waitFor();
  assert((await page.locator('a[href="../school-15/"]').boundingBox()).y<640,'start visible at '+width);
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  assert(await fits(),'hub at '+width);
  for(const task of tasks){
   const hash=taskHash(task);
   await page.goto(base+hash);
   await page.locator('.modes a[aria-current="page"][href="'+hash+'"]').waitFor();
   assert(await fits(),task.id+' at '+width);
   assert((await page.locator('.condition').boundingBox()).y<900);
   assert.equal(await page.locator('.proof-criteria,.task-theory').count(),0);
  }
  const task=byName('repeated-root-4');
  await page.goto(base+taskHash(task));
  await page.locator('#proof-draft').fill('Отдельно проверю нули числителя.');
  await page.locator('#final-0').fill('x≤-4 или x>1');
  await page.locator('#final-0').press('Enter');
  await page.locator('#feedback').filter({hasText:'Пропущен нуль числителя'}).waitFor();
  await page.reload();
  await page.locator('#final-0').press('Enter');
  await page.locator('#feedback').filter({hasText:'фигурных скобках'}).waitFor();
  assert(await fits(),'retry at '+width);
  await page.locator('#final-0').fill('x≤-4 или x=-1 или x≥1');
  await page.locator('#final-0').press('Enter');
  await page.locator('#feedback').filter({hasText:'знаменателя'}).waitFor();
  await page.locator('#final-0').fill(alternatives[0][3]);
  await page.locator('#final-0').press('Enter');
  await page.locator('#completion').filter({hasText:'с опорой'}).waitFor();
  await page.locator('.proof-criteria summary').click();
  await page.locator('[data-proof-check="0"]').check();
  await page.evaluate(()=>window.ProfilePartTwoApp.store.flush());
  await page.reload();
  await page.locator('.proof-criteria summary').click();
  assert(await page.locator('[data-proof-check="0"]').isChecked());
  assert.equal(await page.locator('#final-0').inputValue(),alternatives[0][3]);
  assert(await fits(),'review at '+width);
  await page.close();
 }
 assert.deepEqual(errors,[]);
});
