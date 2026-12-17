'use strict';
// Exercise the published entry pages with local assets. No network or shared progress.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const open = (page, name) => page.goto(origin+'/trainers/'+name+'.html');

async function powers(page) {
  await open(page,'oge-task8-powers-roots');
  const task=page.locator('#view-mar .mtask:visible').first();
  await task.locator('input').fill('0/0');
  await task.locator('.ck').click();
  assert.match(await task.locator('.fb').innerText(),/Знаменатель/);
  assert.equal(await task.locator('.ck').isEnabled(),true);
  await page.click('.minimal-settings > summary');
  await page.click('[data-v="quiz"]');
  await page.click('#quizStart');
  const input=page.locator('#qBox input');
  for (const raw of ['1/0','0 / 000','−9/0','1 1/2','2 2','+-5','abc']) {
    await input.fill(raw);
    await page.click('.qok');
    assert.match(await page.innerText('#qBox .fb'),/Знаменатель|пробел|Впиши/);
    assert.equal(await input.isEnabled(),true);
    assert.equal(await page.locator('.qnx').isVisible(),false);
    assert.match(await page.innerText('#qProg'),/Задача 1 из 10/);
  }
  assert.deepEqual(await page.evaluate(()=>['−3 / 6','+9','1,25','1/0','1 1/2'].map(value=>{
    const x=parseAns(value);
    return x ? fmtFr(x) : null;
  })),['−0,5','9','1,25',null,null]);
  for(let n=0;n<10;n++){
    await input.fill('1 / 2');
    await page.click('.qok');
    await page.click('.qnx');
  }
  assert.equal(await page.locator('#view-quiz .qrow').count(),10);
}

async function order(page) {
  await open(page,'oge-basics/order-of-operations');
  await page.locator('#practiceAnswer input').waitFor();
  const state=()=>page.evaluate(()=>window.__trainerDebug.state());
  const task=(await state()).current;
  const answer=String(task.answer);
  for(const raw of ['0 '+answer, '1/0','a'+answer,'']){
    await page.fill('#practiceAnswer input', raw);
    await page.click('#checkTask');
    assert.match(await page.innerText('#practiceFeedback'),/пробел|ноль|Введите/);
    assert.equal((await state()).attempts,0);
  }
  await page.fill('#practiceAnswer input',2*task.answer+' / 2');
  await page.click('#checkTask');
  assert.equal((await state()).independent,1);
  await page.click('details.bs-navigation > summary');
  await page.locator('[data-route="check"]:visible').first().click();
  await page.fill('#checkAnswer input','2 2');
  await page.click('#checkNext');
  assert.equal((await state()).check.i,0);
  assert.match(await page.innerText('#checkFeedback'),/пробел/);
  for (let n=0;n<5;n++){
    const current=(await state()).check.tasks[n];
    const raw=current.answer+(n===0?',000000000000001':',00');
    await page.fill('#checkAnswer input',raw);
    await page.click('#checkNext');
  }
  assert.equal((await state()).lastCheck,4);
}

async function grade8(page) {
  await open(page,'grade8-square-roots');
  await page.click('#practice');
  for(const raw of ['9abc','9/0','9 0']){
    await page.fill('#entry',raw);
    await page.click('#check');
    assert.match(await page.innerText('#feedback'),/одно число/);
    assert.equal(await page.inputValue('#entry'),raw);
  }
  for(const raw of ['−9','9,00000000001']){
    await page.fill('#entry',raw);
    await page.click('#check');
    assert.equal(await page.locator('#next').count(),0);
    assert.equal(await page.evaluate(()=>SquareRootsBoard.getState().positions[0].feedback),2);
  }
  await page.fill('#entry','+09,00');
  await page.click('#check');
  await page.click('#next');
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>SquareRootsBoard.getState().positions[0].results),[false]);
  // Submit all 54 tasks through their real controls, including the leading minus in −√49.
  const counts=await page.evaluate(()=>{
    const counts={total:1,negative:0};
    for (const [i,lesson] of lessons.entries()){
      document.querySelector('[data-nav="'+i+'"]').click();
      document.getElementById('practice').click();
      for(const q of lesson.practice.slice(i===0?1:0)){
        if(q.o)document.querySelector('[data-choice="'+q.a+'"]').click();
        else{
          const input=document.getElementById('entry');
          if(q.a<0)counts.negative++;
          input.value=String(q.a).replace('-','−').replace('.',',');
          input.dispatchEvent(new Event('input',{bubbles:true}));
        }
        document.getElementById('check').click();
        const board=SquareRootsBoard.getState();
        if(!SquareRootsBoard.validateState(board)||!document.getElementById('next'))throw new Error(q.q);
        SquareRootsBoard.applyState(board);
        document.getElementById('next').click();
        counts.total++;
      }
    }
    return counts;
  });
  assert.deepEqual(counts,{total:54,negative:1});
}

async function stepwise(page){
  await open(page,'linear-inequalities-stepwise');
  const submit=async(raw,sign='lt')=>{
    await page.selectOption('#sg',sign);
    await page.fill('#val',raw);
    await page.click('#check');
  };
  const stats=async()=>Promise.all(['#total','#right'].map(id=>page.innerText(id)));
  for(const raw of ['','1 2','-2abc','-2e0']){
    await submit(raw);
    assert.deepEqual(await stats(),['0','0']);
  }
  await submit('−2');
  assert.deepEqual(await stats(),['1','1']);
  await page.click('#next');
  await submit('0,5','gt');
  assert.match(await page.innerText('#fb'),/знак/);
  await page.evaluate(()=>applyBoardTrainerState(getBoardTrainerState()));
  await submit('0.5');
  assert.match(await page.innerText('#fb'),/Теперь верно/);
  assert.deepEqual(await stats(),['2','1']);
  await page.click('#next');
  await page.click('#solution');
  await page.click('#check');
  assert.deepEqual(await stats(),['2','1']);
  await page.click('#next');
  await page.click('#hint');
  assert.match(await page.innerText('#fb'),/3x/);
  await submit('−33','lte');
  assert.deepEqual(await stats(),['2','1']);
  assert.equal(await page.evaluate(()=>getBoardTrainerState().numberLine.value),-33);
  const original=page.viewportSize();
  for(const width of [320,original.width]){
    await page.setViewportSize({width,height:original.height});
    for(const sign of ['lte','gt']){
      const geometry=await page.evaluate(sign=>{
        const state=getBoardTrainerState();
        applyBoardTrainerState({...state,numberLine:{...state.numberLine,sign}});
        const rect=selector=>document.querySelector('#line '+selector).getBoundingClientRect();
        const axis=rect('.axis'),dot=rect('.dot'),ray=rect('.ray');
        return {
          width:document.documentElement.scrollWidth,
          midpoint:Math.abs((dot.left+dot.right-axis.left-axis.right)/2),
          edge:Math.abs(sign==='lte'?ray.left-axis.left:ray.right-axis.right),
          closed:!!document.querySelector('#line .dot.closed')
        };
      },sign);
      assert.equal(geometry.width,width);
      assert(geometry.midpoint<1&&geometry.edge<1);
      assert.equal(geometry.closed,sign==='lte');
    }
  }
  await page.goto(origin+'/trainers/linear-inequalities-stepwise.html?groupLesson=1');
  assert.deepEqual(await stats(),['0','0']);
  await submit('−2');
  assert.equal(await page.evaluate(()=>getBoardTrainerState().done),true);
  await open(page,'linear-inequalities-stepwise');
  assert.deepEqual(await stats(),['2','1']);
}

async function basic(page){
  await open(page,'linear-inequalities-basic');
  await page.locator('.menuBtn').first().click();
  const options=page.locator('.choice');
  const select=async text=>options.filter({hasText:text}).first().click();
  const noReveal=async()=>{
    assert.equal(await page.locator('.choice.goodC,.choice.badC,#board circle[cy="390"]').count(),0);
  };
  await noReveal();
  const initial=await options.allTextContents();
  await select('−10x ≥ −4');
  await noReveal();
  assert.deepEqual(await options.allTextContents(),initial);
  await page.click('.primary');
  await noReveal();
  await page.click('.primary');
  assert.equal(await page.innerText('#solved'),'0');
  await select('x ≤ 0,4');
  await noReveal();
  await page.click('.primary');
  assert.equal(await page.locator('.goodC').count(),1);
  assert.equal(await page.locator('.primary').isDisabled(),true);
  assert.equal(await page.innerText('#solved'),'1');
  await page.click('.good');
  await page.click('[onclick="showSolution()"]');
  assert.equal(await page.locator('.primary').isDisabled(),true);
  assert.equal(await page.innerText('#correct'),'1');
  assert.equal(await page.innerText('#solved'),'1');
  await page.getByRole('button',{name:'В меню'}).click();
  await page.locator('.menuBtn').last().click();
  assert.equal(await page.locator('.warnBtn,[onclick="showSolution()"]').count(),0);
  // Independent oracle for all 11 solution rays, including negative coefficients.
  assert.deepEqual(await page.evaluate(()=>TASKS.map(t=>[t.b,t.dir,t.closed])),[
    [0.4,'left',true],[-2,'left',true],[1.3,'right',true],[0.5,'left',false],
    [3.1,'right',false],[-1.5,'left',false],[18,'right',true],[3.6,'right',true],
    [2.5,'right',true],[3,'left',true],[-8,'left',true]
  ]);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try{
    for(const width of [360,1280]){
      const page=await browser.newPage({viewport:{width,height:800}});
      page.setDefaultTimeout(5000);
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!==origin)return route.abort();
        const file=path.resolve(root,'.'+url.pathname);
        if(!file.startsWith(root+path.sep))return route.abort();
        try{await route.fulfill({path:file});}catch{await route.fulfill({status:404,body:''});}
      });
      for(const check of [powers,order,grade8,stepwise,basic]){
        await check(page);
        assert.deepEqual(errors,[]);
        console.log('PASS',check.name,width);
      }
      await page.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
