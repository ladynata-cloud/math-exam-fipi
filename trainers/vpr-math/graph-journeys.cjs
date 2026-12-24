'use strict';

// Private test contexts, using the existing VPR test server only.
const assert = require('node:assert/strict');
const data = require('./data.js');
const trainer = '/trainers/vpr-math/';
const tasks = new Map(data.lessons.flatMap(l => l.tasks.map(t => [t.id,t])));
const cases = [
  ['g5','g5-ray',1,2,['3','4'],['2','6'],'0,75'],
  ['g6','g6-coordinates',2,3,['4','-1'],['1','-2'],'-3/4'],
  ['g7','g7-process-graphs',5,6,[1,0],[2,'24','5','4,8'],'8/3'],
  ['g7u','g7-linear-function',5,6,['11','4'],['8','2'],'-3'],
  ['g8','g8-functions',1,2,['0','-2'],['2','3'],'4'],
  ['g8u','g8-functions',1,2,['1','0'],['2','3'],'4'],
  ['g10','g10-graphs-read',5,6,['-1','2'],['1','-2',1,'-2'],'1']
];
const cur = '.step.current ';
const input = cur+'[data-answer=task]';
const hint = cur+'[data-action=hint]';
const freshBtn = '.complete [data-purpose=fresh]';
const backBtn = '[data-purpose=return]';
const save = p=>p.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.vpr2027.offline.v1')));
async function tabTo(p, selector, reverse=false) {
  const handle = p.locator(selector);
  await handle.waitFor({state:'visible'});
  for(let n=0;n<70;n++){
    if(await handle.evaluate(el=>document.activeElement===el))return;
    await p.keyboard.press(reverse?'Shift+Tab':'Tab');
  }
  throw Error('Not keyboard reachable '+selector);
}
async function activate(p, sel, reverse=false){
  await tabTo(p,sel,reverse);
  await p.keyboard.press('Enter');
}
async function enter(p,v,reverse=false){
  if(typeof v==='number'){
    await activate(p,cur+'[data-choice="'+v+'"]',reverse);
    await activate(p,cur+'[data-action=check]');
  }else{
    await tabTo(p,input,reverse);
    await p.keyboard.press('Control+a');
    await p.keyboard.type(v);
    assert.equal(await p.locator(input).inputValue(),v);
    await p.keyboard.press('Enter');
  }
}
async function layout(p,label){
  const metrics=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  assert.equal(metrics[0],320);
  assert(metrics[1]<=metrics[2],label+' overflow '+metrics);
}
async function journey(browser,origin,test){
  const [route,lesson,n,f,wrong,solution,answer] = test;
  const source=lesson+'-'+n, fresh=lesson+'-'+f;
  const sourceData=tasks.get(source), targetData=tasks.get(fresh);
  const context=await browser.newContext({viewport:{width:320,height:740},locale:'ru-RU',reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));

  page.setDefaultTimeout(8000);
  const url=origin+trainer+'index.html?'+new URLSearchParams({route,lesson,task:source,mode:'learn'});
  const confirmView=async(id,mode)=>{
    await page.waitForFunction(({route,lesson,id,mode})=>{
      const params=new URLSearchParams(location.hash.slice(1));
      return params.get('route')===route && params.get('lesson')===lesson && params.get('task')===id && params.get('mode')===mode &&
        document.querySelector('.task-tab.active')?.dataset.task===id && document.querySelector('.segmented .selected')?.dataset.mode===mode;
    },{route,lesson,id,mode});
    await layout(page,id+' '+mode);
  };
  try {
    await page.goto(url);
    await confirmView(source,'learn');
    const oldPrompt=await page.locator('.task-prompt').innerText();
    const oldGraph=await page.locator('.task-card svg').evaluateAll(s=>s.map(el=>el.innerHTML).join(''));
    const first=typeof wrong[0]==='number' ? cur+'[data-choice="'+wrong[0]+'"]' : input;
    await page.locator(first).focus();
    if(route==='g10'){
      await enter(page,'-2');
      assert.match(await page.locator(cur+'.feedback').innerText(),/Итоговый ответ верный.*Абсцисса/i);
      assert.equal((await save(page)).learning.verified[source],undefined);
    }
    for(let i=0;i<2;i++) {
      await enter(page,wrong[i],typeof wrong[i]==='number'&&i>0);
      assert.match(await page.locator(cur+'.feedback').innerText(),/Пока не совпало/);
      assert.equal(await page.locator(hint).count(),i);
      assert.equal(await page.locator('.hint-text,.step.done').count(),0);
    }
    await activate(page,hint);
    await layout(page,'hint');
    const text=await page.locator(cur+'.hint-text').innerText();
    assert(text.length>10);
    assert.equal(await page.locator('.task-card [data-guide]').evaluateAll(els=>els.filter(el=>getComputedStyle(el).display!=='none').length), sourceData.svg ? 1 : 0);
    assert.equal((await save(page)).attempts['learn:'+source].hints[0],true);
    assert.equal((await save(page)).learning.verified[source],undefined);
    assert.equal(sourceData.steps.length,solution.length);
    for(let i=0;i<solution.length;i++){
      await enter(page,solution[i],i===0);
      assert.equal(await page.locator('.step.done').count(),i+1,source+' solved '+i);
    }
    assert.match(await page.locator('.complete').innerText(),/разобраны с помощью/);
    assert.equal((await save(page)).achievements['learn:'+source].assisted,true);
    assert.equal((await save(page)).learning.verified[source],undefined);
    assert.match(await page.locator(freshBtn).innerText(),/похожую задачу самому/);
    assert.equal(await page.locator(freshBtn).getAttribute('data-task'),fresh);
    await activate(page,freshBtn);
    await confirmView(fresh,'solo');
    assert.equal(await page.locator(backBtn).getAttribute('data-task'),source);
    assert.equal(await page.locator('.hint-text,.hint-area,.step.done,.theory').count(),0);
    assert.equal(await page.locator('.task-card [data-guide]').evaluateAll(els=>els.filter(el=>getComputedStyle(el).display!=='none').length),0);
    assert.equal(await page.locator(input).inputValue(),'');
    const newPrompt=await page.locator('.task-prompt').innerText();
    const newGraph=await page.locator('.task-card svg').evaluateAll(s=>s.map(el=>el.innerHTML).join(''));
    assert(oldPrompt!==newPrompt || oldGraph!==newGraph,'New condition is identical');
    assert.notDeepEqual(sourceData.steps.at(-1).answer,targetData.steps.at(-1).answer);
    await activate(page,'.notes summary');
    await tabTo(page,'#task-notes');
    await page.keyboard.type(route+' check');
    await tabTo(page,input,true);
    await page.keyboard.type(answer);
    await page.reload();
    await confirmView(fresh,'solo');
    assert.equal(await page.locator('#task-notes').inputValue(),route+' check');
    assert.equal(await page.locator(input).inputValue(),answer);
    assert.equal(await page.locator(backBtn).getAttribute('data-task'),source);
    assert.equal((await save(page)).learning.verified[fresh],undefined);
    await activate(page,input);
    assert.match(await page.locator('.complete h3').innerText(),/Новая задача решена самостоятельно/);
    const progress=await save(page);
    assert.ok(progress.learning.verified[fresh]);
    assert.equal(progress.learning.verified[source],undefined);
    await activate(page,backBtn);
    await confirmView(source,'learn');
    assert.equal(await page.locator('.step.done').count(),solution.length);
    assert.match(await page.locator('.complete').innerText(),/разобраны с помощью/);
    await activate(page,'.segmented [data-mode=solo]',true);
    await confirmView(source,'solo');
    await enter(page,solution.at(-1));
    assert.match(await page.locator('.complete').innerText(),/Это повтор/);
    await page.reload();
    await confirmView(source,'solo');
    const final=await save(page);
    assert.equal(final.learning.verified[source],undefined);
    assert.equal(final.learning.verified[fresh],progress.learning.verified[fresh]);
    assert.deepEqual(errors,[]);
    console.log('PASS',route,source,'→',fresh,'→',source,'|',text);
  }finally{await context.close()}
}

async function miniChecks(page, url) {
  const source = '.step.current [data-answer=task]';
  const check = page.locator('.short-check');
  const type = async (field, value) => {
    await field.focus();
    await page.keyboard.press('Control+a');
    await page.keyboard.type(value);
    await page.keyboard.press('Enter');
  };
  const layout = async id => {
    const okay = await page.evaluate(() => innerWidth === 320 && document.documentElement.scrollWidth <= 320);
    assert.ok(okay, id + ' mini-check exceeds narrow viewport');
  };
  for (const [id, steps, mistake, feedback, result] of [
    ['g5-data-1', ['30'], '33', /вторник/, '31'],
    ['g5-data-2', ['8'], '43', /вместе/, '11'],
    ['g6-data-1', ['52'], '74', /три дня/, '51'],
    ['g6-coordinates-4', ['-2','3;-2'], '3;-4', /горизонтальной/, '-4;3']
  ]) {
    const params = new URLSearchParams({route:id.slice(0,2), lesson:id.slice(0,-2), task:id, mode:'learn'});
    await page.goto(url+'index.html?'+params);
    for (let i=0;i<2;i++) await type(page.locator(source), '999');
    for (const a of ['hint','solution']) await page.locator('.step.current [data-action='+a+']').press('Enter');
    for (const v of steps) await type(page.locator(source), v);
    await check.locator('svg').waitFor({state:'visible'});
    await layout(id);
    assert.doesNotMatch(await check.locator('.retry-question').innerText(), /\d/);
    const summary = check.locator('summary'), text = check.locator('#retry-data'), input = check.locator('input');
    assert.equal(await text.isVisible(), false);
    await summary.press('Enter');
    assert.equal(await text.isVisible(), true);
    const description = await text.innerText();
    assert.equal(await check.getByRole('img',{name:description}).count(), 1);
    await layout(id);
    await summary.press('Enter');
    await page.keyboard.press('Tab');
    assert.ok(await input.evaluate(el=>document.activeElement===el));
    await type(input, mistake);
    assert.match(await check.locator('#retry-message').innerText(), feedback);
    assert.ok(await input.evaluate(el=>document.activeElement===el));
    await layout(id);
    await page.reload();
    assert.equal(await input.inputValue(), mistake);
    await type(input, result);
    await check.locator('.retry-result').waitFor({state:'visible'});
    await layout(id);
    await page.reload();
    await check.locator('.retry-result').waitFor({state:'visible'});
    const state = await page.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.vpr2027.offline.v1')));
    assert.equal(state.learning.practice[id].correct, true);
    assert.equal(state.learning.practice[id].errors, 1);
    assert.equal(state.achievements['learn:'+id].assisted, true);
    assert.equal(state.learning.verified[id], undefined);
  }
}

// A plausible valid mistake per step. Integers for choices are option indices.
const mistakes = {
  'g5-ray': [[4,3],[4,3],[0,10],[6,8],[8,15],[0.3,0.4]],
  'g5-data': [[18,12],[16,40],[18,32,50],[0,85,1],[15,40],[260,140,400,1220]],
  'g6-coordinates': [[-7,0],[4,2],[4,0.75],[-2,2,"-2;3"],[-3.5,1],[7,7,"-1;3"]],
  'g6-data': [[30,24],[34,36],[10,4],[12,0],[40,0],[48,60,48]],
  'g7-numberline': [[2,6,5],[2,4,1.5],[4,4,0.75],[4,6,5],[1,0,1],[1.5,0,0.25]],
  'g7-process-graphs': [[1,3,3],[0,2.5,2.5],[2,3,10],[3,6,12],[1,12,4,6],[0,8,4,4]],
  'g7-linear-function': [[3,6],[-2,1],[8,12],[4,3],[11,8],[-1,3]],
  'g8-functions': [[1,2],[1,0],[36,7,"12;4"],[-3,18,"-18;3"],[0,"3"],[0,"4"]],
  'g10-graphs-read': [[0,3],[0,4],[4,0,8],[1,0,1],[-1,1,2,1],[0,-1,1,-1]],
  'g10-graphs-build': [[-1,3,2,0],[2,-2,-3,2],[2,4,"4"],[8,4,"1"],[-3,2,2,3],[2,-4,2,-2]]
};

async function checkHints(page, url, shot) {
  let opened = 0;
  for(const [lesson,sets] of Object.entries(mistakes)) {
    const section = data.lessons.find(l=>l.id===lesson);
    for(const [i,task] of section.tasks.entries()) {
      const params = new URLSearchParams({route:section.routes[0],lesson,task:task.id,mode:'learn'});
      await page.goto(url+'index.html?'+params);
      const current=page.locator('.step.current');
      const overlay=page.locator('.task-card [data-guide]');
      const activeGuides=()=>overlay.evaluateAll(els=>els.filter(el=>getComputedStyle(el).display!=='none').map(el=>Number(el.dataset.guide)));
      for(const [j,step] of task.steps.entries()){
        const stepId=task.id+' step '+(j+1);
        assert.equal(await current.getAttribute('data-step'),String(j),stepId);
        assert.deepEqual(await activeGuides(),[],stepId);
        const submit=async value=>{
          if(step.answer.kind==='choice')await current.locator('[data-choice="'+value+'"]').press('Enter');
          else await current.locator('[data-answer]').fill(String(value));
          await current.locator('[data-action=check]').press('Enter');
        };
        for(let k=0;k<2;k++){
          await submit(sets[i][j]);
          assert.match(await current.locator('.feedback').innerText(),/Пока не совпало/,stepId);
          assert.equal(await current.locator('[data-action=hint]').count(),k,stepId);
          assert.deepEqual(await activeGuides(),[],stepId);
        }
        await current.locator('[data-action=hint]').press('Enter');
        assert.equal(await current.locator('.hint-text').innerText(),step.hint,stepId);
        const guides=await activeGuides();
        const expected=await page.locator('.task-card [data-guide="'+j+'"]').count();
        assert.deepEqual(guides,expected?[j]:[],stepId);
        await layout(page,stepId);
        if(expected && j===0) {
          await page.locator('.task-card').evaluate(el=>el.scrollIntoView({block:'start'}));
          await shot(page, 'hint-'+task.id);
        }
        const a=step.answer;
        await submit(a.values?a.values.join(';'):a.value);
        assert.equal(await page.locator('.step.done').count(),j+1,stepId);
        opened++;
      }
      assert.equal((await save(page)).learning.verified[task.id],undefined,task.id);
    }
  }
  console.log('VPR_GRAPH_HINTS_OK',opened);
}

async function checkLab(page,url) {
  await page.goto(url+'index.html?route=g7&lesson=g7-linear-function&task=g7-linear-function-5&mode=learn');
  const lab=page.locator('.plot-lab');
  await lab.locator('summary').press('Enter');
  assert.match(await lab.innerText(),/y = kx/);
  assert.doesNotMatch(await lab.innerText(),/y = 2x/);
  const add=async (x,y)=>{
    await lab.locator('#plot-x').fill(String(x));
    await lab.locator('#plot-y').fill(String(y));
    await lab.locator('[data-action=plot-add]').press('Enter');
  };
  await add(0,3);
  await add(4,10);
  assert.match(await lab.locator('.plot-message').innerText(),/Проверь точку \(4; 10\)/);
  await lab.locator('[data-action=plot-clear]').press('Enter');
  await add(0,3);
  await add(4,11);
  assert.match(await lab.locator('.plot-message').innerText(),/Построение верно/);
  await layout(page,'lab');
  assert.equal((await save(page)).learning.verified['g7-linear-function-5'],undefined);
}

module.exports = async function graphJourneys(browser,origin,shot) {
  for(const test of cases)await journey(browser,origin,test);
  for(const run of [miniChecks,checkLab,checkHints]){
    const context=await browser.newContext({viewport:{width:320,height:750},locale:'ru-RU',reducedMotion:'reduce'});
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(8000);
    page.on('pageerror',err=>errors.push(err.message));
    try{
      await run(page,origin+trainer,shot);
      assert.deepEqual(errors,[]);
    }catch(error){
      await shot(page,'failure-'+run.name);
      throw error;
    }finally{await context.close()}
  }
  console.log('VPR_GRAPH_JOURNEYS_OK 7 routes, 4 short checks, lab and individual hints');
};
