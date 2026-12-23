'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');

(async () => {
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true});
 try {
  const page=await browser.newPage({viewport:{width:320,height:850},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const project=path.resolve(__dirname,'..');
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=path.resolve(project,'.'+url.pathname);
   if(url.host!=='course.test'||!file.startsWith(project+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return route.abort();
   return route.fulfill({path:file});
  });
  const url='https://course.test/ege-baza/path/index.html';
  await page.goto(url+'#lesson=practice-percent-chain');
  await page.locator('#answer').fill('7/');
  await page.locator('#taskHelp>summary').click();
  await page.getByRole('button',{name:'От первоначальной'}).click();
  assert.match(await page.locator('#methodOpening [role=status]').innerText(),/повышенную цену/);
  await page.getByRole('button',{name:'От выросшей'}).click();
  assert.match(await page.locator('#methodOpening [role=status]').innerText(),/100%/);
  await page.locator('#startSteps').click();
  const submit=async value=>{
   await page.locator('#stepAnswer').fill(String(value));
   await page.locator('#stepAnswer').press('Enter');
  };
  assert(!await page.locator('#answer').isVisible());
  assert.equal(await page.locator('.desk-price').count(),1);
  await submit(800);
  assert.match(await page.locator('#stepFeedback').innerText(),/прибавка/);
  await submit(2800);
  await submit(800);
  assert.match(await page.locator('#stepFeedback').innerText(),/цены после роста/);
  await page.reload();
  assert.equal(await page.locator('#stepAnswer').inputValue(),'800');
  assert(await page.locator('#stepAnswer').isVisible());
  assert(await page.locator('#answer').isVisible());
  assert.equal(await page.locator('#answer').inputValue(),'7/');
  assert(await page.locator('#answerForm').evaluate(form=>form.previousElementSibling.id==='taskHelp'));
  assert.equal(await page.locator('.desk-price').count(),2);
  assert.match(await page.locator('.desk-price.current').innerText(),/2800 ₽ 100%/);
  assert.equal(await page.locator('.desk-rail .done').count(),1);
  await submit(1120);
  await submit(1680);
  assert(await page.locator('#answer').evaluate(n=>n===document.activeElement));
  assert.equal(await page.locator('#answer').inputValue(),'7/');
  await page.locator('#answer').fill('1680');
  await page.locator('#answer').press('Enter');
  assert.equal(await page.evaluate(()=>PathCourse.state().lessons['practice-percent-chain'].independent),0);
  assert.match(await page.locator('#new').innerText(),/без подсказки/);
  await page.locator('#new').click();
  assert(!await page.locator('#taskStepsBody').isVisible());
  const result=await page.evaluate(async()=>{
   const $=s=>document.querySelector(s);
   const check=(ok,id,where)=>{if(!ok)throw Error(id+' '+where)};
   const ids=PathData.meta.filter(m=>!m.grade7&&!m.pre7).map(m=>m.id);
   let strategies=0,checked=0;
   const overflow=[];
   for(const id of ids){
    await new Promise(resolve=>{
     window.addEventListener('hashchange',resolve,{once:true});
     location.hash='lesson='+id;
    });
    const l=PathCourse.state().lessons[id];
    const task=l.graphVersion===2?PathData.graphMatchPractice(l.seed):l.ratioVersion===2?PathData.rightRatioPractice(l.seed):
      l.roundVersion===2?PathData.roundPractice(l.seed):PathData.replayTask(id,l.seed,l.bankVersion);
    const fits=()=>{if(document.documentElement.scrollWidth>innerWidth+1)overflow.push(id+' '+l.step)};
    const answer=s=>{
     if(s.rule==='digits22'){
      for(let m=1;m<1<<s.digits.length;m++){
       const n=[...s.digits].filter((_,i)=>m>>i&1).join('');
       if(PathData.correct(s,n))return n;
      }
     }
     return s.a??s.solutions?.[0];
    };
    fits();
    $('#taskHelp>summary').click();
    const options=document.querySelectorAll('#methodOpening button');
    if(options.length){
     const classes=[];
     for(const b of options){
      b.click();classes.push($('#methodOpening [role=status]').className);
      check($('#methodOpening [role=status]').textContent.length>15,id,'strategy');
     }
     check(classes.sort().join()==='feedback bad,feedback good',id,'two different messages');
     check(l.independent===0&&!l.attempted,id,'method must not check a solution');
     strategies++;
    }
    const intro=$('#methodOpening').textContent;
    if(id==='practice-ranking')check(intro.includes(task.params.rows[task.params.target][0]),id,'target team');
    if(id==='functions'&&task.q.includes('sin'))check(intro.includes('синус'),id,'sine');
    if(id==='roundbody'&&task.model.body==='sphere')check(intro.includes('шара'),id,'sphere');
    if(id==='equations'&&task.q.includes('x²'))check(intro.includes('квадратного'),id,'quadratic');
    $('#startSteps').click();
    for(const [i,s] of task.steps.entries()){
     $('#taskStepsBody [data-construct=yes]')?.click();
     check($('#taskStepsBody h2').textContent==='Шаг '+(i+1)+' из '+task.steps.length,id,'position '+i);
     check(document.querySelectorAll('.desk-rail .done').length===i,id,'progress');
     $('#stepWhy>summary').click();
     check($('#stepWhy>p').innerText.trim().length>8,id,'hint');
     const submit=value=>{$('#stepAnswer').value=value;$('#stepAnswerForm').requestSubmit()};
     submit(-123456);
     check($('#stepFeedback').textContent.length>8&&l.step===i,id,'retry '+i);
     check(!$('#stepWhy details').open,id,'worked solution stays closed');
     fits();
     submit(answer(s));
     check(l.step===i+1,id,'correct '+i);
     checked++;
    }
    check(!l.independent&&l.help,id,'guided');
    check($('#guidedFinalPrompt')&&$('#answerForm').getClientRects().length,id,'final');
   }
   return {count:ids.length,strategies,checked,overflow};
  });
  assert.equal(result.count,113);
  assert.equal(result.strategies,113);
  assert.deepEqual(result.overflow,[]);
  assert.deepEqual(errors,[]);
  console.log('BAZA_PRACTICE_FIRST_OK',result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
