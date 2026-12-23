'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const url='https://course.test/ege-baza/path/index.html';
const shots=process.env.BAZA_METHOD_SHOTS;

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
  const errors=[];
  const context=await browser.newContext({reducedMotion:'reduce'});
  await context.route('**/*',route=>{
   const u=new URL(route.request().url()),file=path.resolve(root,'.'+u.pathname);
   if(u.host!=='course.test'||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return route.abort();
   return route.fulfill({path:file});
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  const screenshot=async name=>{
   if(!shots)return;
   fs.mkdirSync(shots,{recursive:true});
   await page.screenshot({path:path.join(shots,name+'.png')});
  };
  await page.setViewportSize({width:320,height:820});
  await page.goto(url+'#map');
  const count=await page.evaluate(async()=>{
   const $=selector=>document.querySelector(selector),visible=node=>node.checkVisibility();
   const ids=PathData.meta.filter(m=>!m.grade7&&!m.pre7).map(m=>m.id);
   const firstPositions=new Set();
   for(const id of ids){
    const check=(condition,place)=>{if(!condition)throw Error(id+': '+place);};
    await new Promise(resolve=>{
     addEventListener('hashchange',resolve,{once:true});
     location.hash='lesson='+id;
    });
    const entry=PathCourse.state().lessons[id];
    const task=entry.roundVersion===2?PathData.roundPractice(entry.seed)
      :entry.graphVersion===2?PathData.graphMatchPractice(entry.seed)
      :entry.ratioVersion===2?PathData.rightRatioPractice(entry.seed)
      :PathData.replayTask(id,entry.seed,entry.bankVersion);
    const [question,yes,no,next,retry]=PathTaskFirst.methodPlan(task);
    const host=$('#methodOpening'),answer=$('#answer');
    check(!visible(host)&&!entry.help&&visible(answer),'optional on entry');
    answer.value='7/';
    answer.dispatchEvent(new Event('input',{bubbles:true}));
    $('#taskHelp>summary').click();
    const group=host.querySelector('[role=group]'),note=host.querySelector('[role=status]');
    check(visible(host)&&entry.help,'help available and recorded');
    check(group.getAttribute('aria-label')===question&&host.firstChild.textContent===question,'same accessible question');
    check(note.textContent===''&&!visible($('#taskHint')),'no feedback or step hint before choosing a method');
    const buttons=[...group.querySelectorAll('button')];
    check(buttons.length===2&&buttons.every(b=>b.type==='button'&&b.getAttribute('aria-pressed')==='false'),'neutral options');
    const wrong=buttons.find(b=>b.textContent===no),correct=buttons.find(b=>b.textContent===yes);
    firstPositions.add(buttons[0]===correct);
    const before=JSON.stringify(entry);
    for(const b of [wrong,correct]){
     check(visible(b)&&b.getBoundingClientRect().height>=44,'reachable choice');
     b.click();
     check(group.querySelectorAll('[aria-pressed=true]').length===1&&b.getAttribute('aria-pressed')==='true','selection');
     check(note.classList.contains(b===wrong?'bad':'good')&&note.textContent.endsWith(b===wrong?retry:next),'specific feedback');
     check(visible(note)&&group.clientWidth>=b.clientWidth&&b.scrollWidth<=b.clientWidth+1,'no clipped choice');
     check(document.documentElement.scrollWidth<=innerWidth+1,'no horizontal scroll with feedback');
     check(JSON.stringify(entry)===before&&answer.value==='7/','no grading, progress change or draft replacement');
    }
   }
   if(firstPositions.size!==2)throw Error('same placement for every lesson');
   return ids.length;
  });
  assert.equal(count,113);
  // Fresh variants cover mouse-free operation, retry, reload and transfer.
  for(const [width,id] of [[320,'practice-grid-cut'],[390,'practice-percent-change'],[1280,'practice-graph-match']]){
   await page.setViewportSize({width,height:850});
   await page.goto(url+'#lesson='+id);
   await page.locator('#new').click();
   const answer=page.locator('#answer'),summary=page.locator('#taskHelp>summary');
   assert(!await page.locator('#methodOpening').isVisible());
   await answer.fill('6/');
   await summary.press('Enter');
   const details=page.locator('#methodOpening');
   const labels=await details.locator('button').allTextContents();
   const plan=await page.evaluate(id=>{
    const l=PathCourse.state().lessons[id];
    const t=l.graphVersion===2?PathData.graphMatchPractice(l.seed):PathData.task(id,l.seed);
    return PathTaskFirst.methodPlan(t);
   },id);
   const wrong=details.getByRole('button',{name:plan[2],exact:true});
   const good=details.getByRole('button',{name:plan[1],exact:true});
   await wrong.press('Space');
   assert(await details.locator('[role=status].bad').isVisible());
   assert(await details.evaluate(node=>node.getBoundingClientRect().bottom<=innerHeight-50),'retry stays above the mobile navigator');
   assert(await wrong.evaluate(b=>b===document.activeElement));
   await screenshot(width+'-'+id+'-retry');
   await good.press('Enter');
   assert(await details.locator('[role=status].good').isVisible());
   assert(await details.evaluate(node=>node.getBoundingClientRect().bottom<=innerHeight-50),'next action stays visible');
   assert(await good.evaluate(b=>b===document.activeElement));
   await screenshot(width+'-'+id+'-ok');
   await page.reload();
   assert.equal(await answer.inputValue(),'6/');
   assert.deepEqual(await details.locator('button').allTextContents(),labels);
   assert.equal(await details.locator('[role=status]').textContent(),'');
   await page.locator('#startSteps').press('Enter');
   assert(!await details.isVisible(),'one active question while solving a step');
   await page.locator('#returnToAnswer').press('Enter');
   assert(await answer.evaluate(input=>input===document.activeElement&&input.value==='6/'));
   assert(await page.evaluate(id=>{
    const l=PathCourse.state().lessons[id];
    return l.help&&!l.attempted&&!l.independent&&!l.guided;
   },id));
  }
  for(const suffix of ['?learning=1#lesson=box','?mode=exam#lesson=box','#exam']){
   await page.goto(url+suffix);
   assert.equal(await page.locator('#methodOpening button').count(),0,'personal controls excluded from '+suffix);
  }
  // Two different placements of a repeated minimum. Only the personal
  // wording changes. The replayed task and the checked day stay untouched.
  for(const [seed,min,first,later] of [[4,6,2,5],[18,5,1,3]]){
   const chart=await context.newPage();
   chart.on('pageerror',e=>errors.push(e.message));
   await chart.setViewportSize({width:320,height:720});
   await chart.addInitScript(seed=>{
    const lesson={seed,stage:3,step:0,help:false,attempted:false,done:false,independent:0,guided:0,note:'',draft:'',checks:[]};
    const state={version:1,serial:30,lessons:{'practice-chart':lesson},seen:{},runs:[],active:null};
    localStorage.setItem('mathexam.ege-baza.path.v1',JSON.stringify(state));
   },seed);
   await chart.goto(url+'#lesson=practice-chart');
   const original=await chart.evaluate(seed=>PathData.task('practice-chart',seed),seed);
   assert(!original.q.includes('первого дня'));
   assert.equal(original.answer,first);
   assert.equal(original.params.values[later-1],min);
   assert.match(await chart.locator('.task-first-problem>.task').innerText(),/номер первого дня/);
   assert.match(await chart.locator('#answerForm label').textContent(),/номер первого дня/);
   const submit=async(field,value)=>{
    await chart.locator(field).fill(String(value));
    await chart.locator(field).press('Enter');
   };
   await submit('#answer',later);
   assert.match(await chart.locator('#feedback').innerText(),/левее/);
   await chart.locator('#taskHelp>summary').click();
   assert.match(await chart.locator('#methodOpening').innerText(),/левым из самых низких/);
   await chart.locator('#startSteps').click();
   await submit('#stepAnswer',min);
   assert.match(await chart.locator('#stepAnswerForm label').textContent(),/первым/);
   await submit('#stepAnswer',later);
   assert.match(await chart.locator('#stepFeedback').innerText(),/левее/);
   await submit('#stepAnswer',first);
   await submit('#answer',first);
   assert(await chart.evaluate(()=>{
    const entry=PathCourse.state().lessons['practice-chart'];
    return entry.done&&entry.guided===1&&entry.independent===0;
   }));
   await chart.close();
  }
  assert.deepEqual(errors,[]);
  console.log('BAZA_METHODS_BROWSER_OK', {count,widths:[320,390,1280]});
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
