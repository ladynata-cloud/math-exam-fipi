'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

// Exercise the actual single-file export with the same steps as the public route.
async function checkDownload(page,url){
 await page.goto(url);
 assert.equal(await page.evaluate(()=>document.characterSet),'UTF-8');
 const entry=require('../downloads/trainers-manifest.json').trainers.find(t=>t.slug==='ege-baza-practice');
 const assets=await page.locator('[data-inline-source]').evaluateAll(nodes=>
   nodes.map(node=>[node.dataset.inlineSource,node.textContent]));
 assert.deepEqual(assets.map(([name])=>name),entry.inlineAssets);
 for(const [name,content] of assets){
  const expected=fs.readFileSync(path.join(__dirname,'..',name),'utf8')
   .replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,'').replace(/<\/(script|style)/gi,'<\\/$1');
  assert(content==='\n'+expected+'\n','Stale offline asset: '+name);
 }
 assert.equal(await page.locator('#cards .card').count(),21);
 assert.equal(await page.locator('#cards a[href^="#lesson="]').count(),113);
 assert.equal(await page.locator('script[src],link[rel=stylesheet]').count(),0);
 const external=page.locator('a[href*="/ege-baza/reference/index.html"]').first();
 assert.equal(await external.getAttribute('target'),'_blank');
 assert(await external.evaluate(a=>a.hasAttribute('data-online')&&a.relList.contains('noopener')));
 await page.locator('.course-catalog').click();
 await page.waitForURL(url+'#map');
 await page.locator('#search').fill('упаков');
 await page.locator('.course-catalog').click();
 assert.equal(await page.locator('#cards .card').count(),21);
 await page.goto(url+'#lesson=practice-percent-chain');
 await page.locator('#answer').fill('7/');
 const back=page.locator('.journey-lesson-nav a').first();
 assert.equal(await back.getAttribute('href'),'#task?pos=15');
 await back.click();
 const topic=page.locator('#cards .card').nth(14);
 await topic.locator('details[open]').waitFor();
 await page.reload();
 await topic.locator('a[href="#lesson=practice-percent-chain"]').click();
 assert.equal(await page.locator('#answer').inputValue(),'7/');
 await page.goto(url+'#report');
 await page.locator('#import').waitFor();
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'backup controls fit');
 await page.locator('.course-catalog').click();
 await page.waitForURL(url+'#map');
}

(async () => {
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true});
 try {
  const offline=process.argv.includes('--offline');
  const page=await browser.newPage({offline,viewport:{width:320,height:850},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const project=path.resolve(__dirname,'..');
  const url=offline ? pathToFileURL(path.join(project,'downloads/trainers/ege-baza-practice/ege-baza-practice.html')).href
    : 'https://course.test/ege-baza/path/index.html';
  if(offline){
   page.on('request',req=>{if(/^(https?|wss?):/.test(req.url()))errors.push(req.url());});
   page.on('requestfailed',req=>errors.push(req.url()));
   page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
   await checkDownload(page,url);
  }else await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=path.resolve(project,'.'+url.pathname);
   if(url.host!=='course.test'||!file.startsWith(project+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return route.abort();
   return route.fulfill({path:file});
  });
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
  // The pending disclosure toggles must not move focus out of the final field.
  await page.locator('#returnToAnswer').press('Enter');
  await page.waitForFunction(()=>document.querySelector('#answerForm').previousElementSibling.id!=='taskHelp');
  assert(await page.locator('#answer').evaluate(n=>n===document.activeElement&&n.value==='7/'));
  await page.locator('#taskHelp>summary').click();
  await page.locator('#taskSteps>summary').click();
  assert.equal(await page.locator('#stepAnswer').inputValue(),'800');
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
  console.log(offline?'BAZA_OFFLINE_PRACTICE_OK':'BAZA_PRACTICE_FIRST_OK',result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
