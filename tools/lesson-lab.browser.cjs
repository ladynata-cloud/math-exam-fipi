// CHROMIUM_PATH=/path/to/chromium node tools/lesson-lab.browser.cjs
// Exercise the shipped lessons, including their actual SVG hit regions and board state.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..','trainers'),file='lesson-lab.html';
const markup=fs.readFileSync(path.join(root,file),'utf8');
const modules=markup.split('function register(key,unit){')[1].split('\n}\n').slice(1).join('\n}\n').split('const board=window!==parent')[0];
const plans={};
let sets;
Function('register',modules)((unit,data)=>{
 if(unit==='pyth')sets=data.tasks.filter(t=>t.oge!==undefined);
 plans[unit]=data.tasks.map(t=>t.steps.map(s=>({
 type:s.options?'button':s.pick?'pick':'input',
 answer:s.options?s.options.indexOf(s.answer):s.answer,
 invalid:s.options?s.options.findIndex(v=>v!==s.answer):'999999'
})))});
assert.deepEqual(Object.keys(plans),['pyth','quad','sections','college']);
assert.deepEqual(Object.values(plans).map(t=>t.length),[55,26,10,27]);
assert.equal(plans.pyth.length-sets.length,31);
assert.deepEqual(sets.map(t=>t.oge),Array.from({length:24},(_,i)=>i));
assert.deepEqual(sets.map(t=>Number(t.steps.at(-1).answer)),[
 5,20,12,24,108,10,8,15,6,24,12,12,
 10,39,15,84,46,52,12,15,10,30,13,24
]);
for(const [i,t] of sets.entries()){
 assert.ok(t.steps.length>=4&&t.steps.length<=7,t.name);
 assert.ok(t.view(t.steps.length-1,[],true).includes('class="pt-right"'),t.name);
 if(i>=12)assert.notEqual(t.intro,sets[i-12].intro);
 for(const step of t.steps){
   if(step.options){
     assert.equal(new Set(step.options).size,3);
     assert(step.options.includes(step.answer));
     for(const option of step.options.filter(a=>a!==step.answer))assert(step.error(option).length>18);
   }else assert(Number.isInteger(Number(step.answer))&&Number(step.answer)>0,t.name);
 }
}
const courseSource=fs.readFileSync(path.join(root,'atanasyan-sections.js'),'utf8');
const book=Function('window',courseSource+';return window.AtanasyanSections()')({});
assert.equal(book.tasks.length,new Set(book.tasks.map(t=>t.code)).size);
assert.equal(book.tasks[0].code,'п. 14 · 1а');
for(const t of book.tasks){
 assert.ok(t.steps.length>=2,t.code);
 for(const step of t.steps.filter(s=>s.pick)){
  const cycle=step.answer.split(',');
  assert(step.check([...cycle.slice(1),cycle[0]].reverse().join(',')),t.code);
  assert(!step.after.includes('в ,')&&!step.after.includes('в .'),t.code);
 }
}
plans.atansections=book.tasks.map(t=>t.steps.map(s=>({
 type:s.options?'button':s.pick?'pick':'input',
 answer:s.options?s.options.indexOf(s.answer):s.answer,
 invalid:s.options?s.options.findIndex(v=>v!==s.answer):'999999'
})));
const list=JSON.parse(fs.readFileSync(path.join(root,'board-compat.json'))).trainers;
const entry=list.find(t=>t.trainerId==='lesson-lab');
assert.equal(entry.file,'trainers/'+file);assert(entry.supportsBoardMirror&&!entry.allowLegacyHtml);
const picker=JSON.parse(fs.readFileSync(path.join(root,'board-picker-data.json'))).entries;
for(const unit of Object.keys(plans)){
 assert.equal(picker.filter(e=>e.href==='/trainers/'+file+'?unit='+unit).length,1);
}
const host='http://localhost:41019';
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
  const page=await browser.newPage({viewport:{width:360,height:780}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin!==host)return route.abort();
   if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><style>body{margin:0}iframe{border:0;width:100%;height:100vh}</style><iframe id="trainerFrame" src="/trainers/lesson-lab.html?unit=pyth"></iframe>'});
   if([file,'board-bridge.js','atanasyan-sections.js'].includes(path.basename(u.pathname)))return route.fulfill({path:path.join(root,path.basename(u.pathname))});
   return route.abort();
  });
  await page.addInitScript(()=>{
   if(window===top){if(location.pathname==='/')localStorage.setItem('MathExam.lesson-lab.v1.pyth','private')}
   else for(const k of ['getItem','setItem','removeItem'])Storage.prototype[k]=function(){throw Error('personal progress accessed')};
  });
  await page.goto(host);const f=page.frames()[1];await f.waitForSelector('#question',{timeout:5000});
  for(const [unit,plan] of Object.entries(plans)){
   const counts=await f.evaluate(({unit,plan})=>{
    const sdk=window.LessonLabBoard,$=q=>document.querySelector(q);
    const select=(id,v)=>{$(id).value=String(v);$(id).dispatchEvent(new Event('change',{bubbles:true}))};
    const click=q=>{if(!$(q))throw Error('missing '+q);$(q).dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,cancelable:true}))};
    const state=()=>sdk.getState();
    function check(cond,msg){if(!cond)throw Error(unit+' '+JSON.stringify(state())+' '+msg)}
    function verify(){
     const x=state();
     check(sdk.validateState(x)&&MathExamBoard.validateState(x).ok,'state');
     check(!/undefined|NaN|Infinity|private/.test($('#sheet').innerText),'bad text');
     check(document.documentElement.scrollWidth<=innerWidth+1,'overflow '+document.documentElement.scrollWidth);
     return x;
    }
    function input(v){$('#answer').value=v;$('#answer').dispatchEvent(new Event('input',{bubbles:true}));click('#check')}
    select('#unit',unit);
    let hints=0,errors=0,n=0;
    plan.forEach((steps,i)=>{
     select('#task',i);
     steps.forEach(({type,answer,invalid},k)=>{
      const before=verify();check(before.task===i&&before.k===k,'navigation');
      if(type==='button')click('[data-choice="'+invalid+'"]');
      if(type==='input')input(invalid);
      if(type==='pick'){
       const choices=Array.from(document.querySelectorAll('[data-pick]')).map(v=>v.dataset.pick);
       const expected=answer.split(',');
       const alt=choices.find(v=>!expected.includes(v));
       if(alt)[alt,...expected.slice(1)].forEach(v=>click('[data-pick="'+v+'"]'));
      }
      const wrong=verify();
      if(wrong.result===-1){errors++;check($('#response').innerText.length>19,'feedback')}
      check(wrong.result!==1,'wrong accepted');
      click('#help');check(verify().hint&&$('#tip').innerText.length>12,'hint');hints++;
      if(type==='pick'){
       for(const p of answer.split(',')){click('[data-pick="'+p+'"]');verify()}
      }else if(type==='button')click('[data-choice="'+answer+'"]');
      else input(answer);
      const ok=verify();
      check(ok.result===1,'correct rejected');
      const text=$('#work').innerText;sdk.applyState(before);sdk.applyState(ok);
      check($('#work').innerText===text,'restore');n++;
      if(k<steps.length-1)click('#forward');
     });
    });
    const x=state();
    for(const bad of [{...x,unit:'toString'},{...x,k:-1},{...x,choice:9999},{...x,draft:'<i>'},{...x,extra:true},{...x,sel:['!']}])check(!sdk.validateState(bad),'invalid accepted');
    return {tasks:x.done.length,steps:n,hints,errors};
   },{unit,plan});
   if(unit==='atansections')assert.equal(counts.errors,counts.steps);
   console.log(unit,counts);assert.equal(counts.tasks,plan.length);
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('MathExam.lesson-lab.v1.pyth')),'private');
  await f.locator('#unit').selectOption('pyth');
  await f.locator('#task').selectOption('0');
  await f.locator('[data-oge-start]').click();
  assert.equal(await f.locator('#task').inputValue(),'31');
  await f.locator('#ogeType').selectOption('5');
  await f.getByRole('button',{name:'Вариант Б'}).click();
  assert.equal(await f.locator('#task').inputValue(),'48');
  await f.locator('#ogeType').selectOption('11');
  assert.equal(await f.locator('#task').inputValue(),'54');
  await f.getByRole('button',{name:'Вариант А'}).click();
  assert.equal(await f.locator('#task').inputValue(),'42');
  await f.locator('#unit').selectOption('college');
  const buttons=f.locator('[data-ticket]');
  assert.equal(await buttons.count(),18);
  for(let n=7;n<=24;n++){
    const select=f.locator('[data-ticket="'+n+'"]');
    await select.click();
    assert.equal(await f.locator('#task').inputValue(),String(n+2));
    assert.equal(await select.getAttribute('aria-current'),'step');
    assert.match(await f.locator('#work .meta').innerText(),new RegExp('№ '+n+' '));
    await f.locator('#help').click();
    await select.click();
    assert.equal(await f.locator('#tip').count(),1);
    assert.equal(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  await f.locator('[data-ticket="10"]').click();
  await f.locator('[data-choice="1"]').click();
  assert.match(await f.locator('#response').innerText(),/существования корня/);
  await f.locator('#help').click();
  assert.match(await f.locator('#tip').innerText(),/отрицательным/);
  await page.goto(host+'/trainers/'+file+'?unit=college&n=25');
  assert.equal(await page.locator('[data-ticket="22"]').getAttribute('aria-current'),'step');
  await page.goto(host+'/trainers/'+file+'?unit=college&n=1');await page.locator('#answer').fill('789');
  await page.reload();assert.equal(await page.locator('#answer').inputValue(),'789');
  await page.goto(host+'/trainers/'+file+'?unit=atansections&n=1');
  await page.locator('#numberList').click();
  await page.locator('[data-problem="3"]').click();
  assert.match(await page.locator('#work .meta').innerText(),/3а/);
  await page.locator('#help').click();
  await page.reload();
  assert.equal(await page.locator('#tip').count(),1);
  assert.equal(new URL(new URL(await page.locator('#board').getAttribute('href')).searchParams.get('trainer'),host).searchParams.get('n'),'4');
  await page.goto(host+'/trainers/'+file+'?unit=pyth&n=32');
  await page.locator('#answer').fill('5');
  await page.locator('#check').click();
  assert.match(await page.locator('#response').innerText(),/промежутки/);
  await page.locator('#help').click();
  await page.reload();
  assert.equal(await page.locator('#answer').inputValue(),'5');
  assert.match(await page.locator('#tip').innerText(),/вправо/);
  assert.equal(new URL(new URL(await page.locator('#board').getAttribute('href')).searchParams.get('trainer'),host).searchParams.get('n'),'32');
  assert.deepEqual(errors,[]);
  console.log('LESSON_LAB_BROWSER_OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
