'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../trainers/college-stereometry');
const base='https://mathexam.test/trainers/college-stereometry/';
const answers=[
 [1,'Скрещиваются'],[12,6,'Есть'],[4,8],['AC и A₁C₁','Параллельны'],[8,'3/5'],['∠MON',60],
 [84,36],[10,240],[6,5,180],['Равносторонний',2],[5,8],[10,'66π',72],[5,15,12],[5,35,52],
 [16,100,'500/3'],[10],['(1;2;2)','2;1;-2','3;3;0','0;3;6',3,0,90],['0;0;12',60,6,10],
 [24],[13,360],[676,240],['1/3'],['Параллельны','Вся прямая AC'],[60,52],[65,58],[12,288,24],[6,80,128],['0;0;−12',-60,12,60]
];
async function run(width,browser){
 const p=await browser.newPage({viewport:{width,height:820}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(6000);
 try{
  await p.route('**/*',r=>{
   const u=r.request().url().split('#')[0];
   const item=new Map([[base,'index.html'],[base+'pyramids/lesson.css?v=1','pyramids/lesson.css'],[base+'course/','course/index.html'],[base+'course/index.html','course/index.html'],[base+'course/worksheet-11.pdf','course/worksheet-11.pdf']]).get(u);
   return item?r.fulfill({path:path.join(root,item)}):r.abort();
  });
  await p.goto(base);
  const entry=p.locator('.course-card[href="course/#lesson-11"]');
  await entry.click();
  const f=p.frameLocator('#stage iframe');
  const ready=async()=>{await f.locator('#graph svg').waitFor();assert.equal(await p.inputValue('#jump'),'11')};
  await ready();
  const frame=()=>p.frames()[1];
  await p.click('#prev');await p.waitForFunction(()=>document.querySelector('#jump').value==='10');
  await p.click('#next');await ready();
  assert.equal(await p.locator('#jump option').count(),11);
  assert.equal(await f.locator('#sheet').getAttribute('href'),'worksheet-11.pdf');
  assert.equal(fs.readFileSync(path.join(root,'course/worksheet-11.pdf')).subarray(0,4).toString(),'%PDF');
  const check=async(n,exam=false)=>{
   const report=await frame().evaluate(({n,values,exam})=>{
    go(n);
    const q=question();
    if(q.id!==n||q.f.length!==values.length)throw Error('Card '+n);
    const fill=(i,v)=>{
     let x=el('answer'+i);x.value=String(v);x.dispatchEvent(new Event('input',{bubbles:true}));
    };
    values.forEach((v,i)=>fill(i,v));
    if(exam){
     if(!el('highlight').hidden||el('explain').textContent.trim()||document.querySelector('button[type="submit"]'))throw Error('Exam help');
    }else{
     for(let i=0;i<values.length;i++){
      let wrong=q.f[i].choices?.find(x=>x!==values[i])??(n===5&&i===1?'4/5':n===7&&i===0?'84 см³':'9999');
      fill(i,wrong);verify();
      if(record(q).ok||!el('answer'+i).classList.contains('invalid'))throw Error('Wrong answer accepted '+n+' '+i);
      assist('hint');
      let hint=document.querySelector('.question > .feedback:not(#feedback)').textContent;
      if(hint.length<12)throw Error('Missing hint '+n);
      if(n===5&&i===1&&!/прилежащ|косинус|HB/.test(hint))throw Error(hint);
      assist('hint');fill(i,values[i]);
     }
     verify();if(!record(q).ok)throw Error('Wrong key '+n);
     assist('solution');if(!el('explain').querySelector('li'))throw Error('Solution '+n);
     for(let t of [-25,0,25]){rotate(t);if(/NaN|undefined/.test(el('graph').innerHTML))throw Error('SVG '+n)}
    }
    return document.documentElement.scrollWidth-innerWidth;
   },{n,values:answers[n-1],exam});
   assert.ok(report<=1,'Layout '+n+' '+report);
  };
  for(let n=1;n<=18;n++)await check(n);
  await p.reload();await ready();
  assert.equal(await frame().evaluate(()=>state.page),18);
  await f.locator('.nav .primary').click();await f.locator('.ticket button').click();
  for(let n=19;n<=22;n++)await check(n,true);
  await f.locator('.nav .primary').click();await f.locator('#modal .primary').click();
  for(let n=19;n<=22;n++){
   await frame().evaluate(n=>{go(n);assist('hint');if(!record(question()).ok||!hOpen)throw Error('Exam grading '+n);mark(2)},n);
  }
  for(let n=23;n<=28;n++)await check(n);
  await p.click('#next');
  const last=p.locator('#rows .reportline').last();
  assert.match(await last.textContent(),/оценка за билет 8\/8/);
  assert.equal(await last.locator('b').textContent(),'28 / 28');
  await p.click('#close');await p.click('#back');
  await p.locator('[data-lesson="11"]').waitFor();
  assert.equal(await p.locator('#list button').count(),11);
  await p.click('#resume');await ready();assert.equal(await frame().evaluate(()=>state.page),28);
  await p.goto(base+'course/#lesson-11-homework');
  await f.locator('[data-num="23"].now').waitFor();
  assert.deepEqual(errors,[]);
  console.log('COLLEGE_STEREOMETRY_FINAL_OK',width);
 }finally{await p.close()}
}
(async()=>{const b=await chromium.launch();try{for(const w of [360,1280])await run(w,b)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
