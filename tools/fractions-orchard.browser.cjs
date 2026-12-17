'use strict';
// Run with Playwright and, optionally, BROWSER_EXECUTABLE_PATH.
// Only local files are served; no room or registration service is contacted.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const http = require('node:http');
let origin,board;
const lesson = '/trainers/lesson-practice/fractions-orchard.html';
const link = key => board + '?trainer=' + encodeURIComponent(lesson + '?set=' + key);
const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.woff':'font/woff', '.svg':'image/svg+xml', '.pdf':'application/pdf'
};
// Answers computed independently of the lesson generator, in displayed field order.
const answers = {
  a:[4,[6,18],[140],[90],25,[540,4140],0,[810,7010],[8,1,2],[8,4,7],[6,5,8],['',1,2]],
  b:[2,[1,4],[80],[120],14,[480,3680],3,[1040,9040],[12,1,3],[7,2,9],[3,5,9],['',1,3]]
};

// Each row holds one task, with one value or field array per step.
// Only the final step of tasks 0, 4 and 6 uses a grid or choice.
const guided={
  a:[
    [8,4],[[12,18],[6,18]],[20,140],[[1,10],[5,10],18,90],
    [10,25],[36,540,4140],[3000,5400,0],[1800,3800,570,240,810,7010],
    [7,9,3,[8,1,2]],[13,4,[8,4,7]],[21,6,10,[6,5,8]],[21,0,8,['',1,2]]
  ],
  b:[
    [8,2],[[12,16],[4,16]],[20,80],[[1,10],[5,10],24,120],
    [10,14],[32,480,3680],[2400,4700,3],[2800,4800,720,320,1040,9040],
    [11,16,4,[12,1,3]],[14,2,[7,2,9]],[23,3,10,[3,5,9]],[21,0,6,['',1,3]]
  ]
};

async function openPage(browser,errors){
  const page=await browser.newPage({acceptDownloads:true,viewport:{width:1366,height:900}});
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const panel=page.frameLocator('#trainerFrame');
  const action=name=>panel.locator('[data-do="'+name+'"]').first().click();
  const fill=async values=>{
    const fields=panel.locator('input[data-field]');
    assert.equal(await fields.count(),values.length);
    for(const [j,value] of values.entries())await fields.nth(j).fill(String(value));
  };
  const method=n=>panel.locator('[data-do="method"][data-x="'+n+'"]');
  const answer=async(i,response,final=true)=>{
    if(final&&(i===0||i===4)){
      for(let k=0;k<response;k++)await panel.locator('.tile').nth(k).click();
    }else if(final&&i===6)await panel.locator('.choice').nth(response).click();
    else await fill(Array.isArray(response)?response:[response]);
  };
  return {page,panel,action,fill,answer,method};
}

async function checkGuided({page,panel,action,fill,answer,method}){
  const step=panel.locator('.step-number'),fields=panel.locator('input[data-field]');
  // One plausible error per task in A, followed by its hint and a correct retry.
  const mistakes=[
    [0,[12],/два числителя/], [0,[12,54],/сложены и знаменатели/],
    [0,[140],/одну часть/], [1,[7,10],/творог/],
    [0,[1],/одной клетки/], [1,[36],/только 1%/],
    [0,[600],/одного стула/], [2,[380],/10%/],
    [1,[3],/остаток/], [0,[14],/увеличится/],
    [0,[6],/долей/], [1,[1],/уже разменяли/]
  ];
  for(const key of ['a','b']){
    await page.goto(link(key));
    await method(1).click();
    assert.equal(await method(1).getAttribute('aria-pressed'),'true');
    await action('start');
    for(const [i,steps] of guided[key].entries()){
      for(const [j,response] of steps.entries()){
        const label='Шаг '+(j+1)+' из '+steps.length,final=j===steps.length-1;
        assert.equal((await step.textContent()).trim(),label,key+' task '+i);
        assert.equal(await method(1).getAttribute('aria-pressed'),'true');
        const [when,attempt,feedback]=mistakes[i];
        if(j===when&&(key==='a'||i===3)){
          await fill(attempt);await action('check');
          assert.match(await panel.locator('.warn').innerText(),feedback);
          assert.equal((await step.textContent()).trim(),label);
        }
        if(i===3&&j===1){
          // Preserve two independent drafts for the same problem.
          await method(0).click();
          assert.equal(await method(0).getAttribute('aria-pressed'),'true');
          assert.equal(await fields.count(),1);
          await fill([70]);
          await method(1).click();
          assert.equal((await step.textContent()).trim(),label);
          await page.reload();
          await panel.locator('.person.selected').waitFor();
          assert.equal(await method(1).getAttribute('aria-pressed'),'true');
          await action('start');
          assert.equal((await step.textContent()).trim(),label);
          assert.deepEqual(await fields.evaluateAll(els=>els.map(el=>el.value)),['7','10']);
          await method(0).click();
          assert.equal(await fields.inputValue(),'70');
          await method(1).click();
        }
        await action('hint');
        const hint=await panel.locator('.hintbox').innerText();
        assert.ok(hint.trim());
        assert.doesNotMatch(hint,/undefined|NaN/);
        assert.ok(await panel.locator('body').evaluate(el=>el.scrollWidth<=el.ownerDocument.documentElement.clientWidth+1),'guided width '+key+' '+i+' '+j);
        await answer(i,response,final);
        await action('check');
        assert.equal(await panel.locator('.feedback.correct').count(),final?1:0,'guided '+key+' '+i+' '+j);
      }
      await action('next');
    }
    assert.match(await panel.locator('.summary').innerText(),/12 из 12/);
    await page.setViewportSize({width:390,height:844});
  }
}

async function run(){
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE_PATH||undefined,headless:true});
 const server=http.createServer((req,res)=>{
   const file=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);
   if(!['GET','HEAD'].includes(req.method)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
     res.writeHead(404);res.end();return;
   }
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
   res.end(req.method==='HEAD'?'':fs.readFileSync(file));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 origin='http://127.0.0.1:'+server.address().port;
 board=origin+'/trainers/trainer-board.html';
 const errors=[];
 try{
  const {page,panel,action,fill,answer,method}=await openPage(browser,errors);
  for(const key of ['a','b']){
    const label='Вариант '+(key==='a'?'А':'Б');
    await page.goto(link(key));
    await panel.locator('.person.selected').waitFor();
    assert.equal(await panel.locator('.person.selected').innerText(),label);
    assert.equal(await panel.locator('[data-mathexam-home-link]').isVisible(),false);
    assert.equal(await page.locator('#trainerFrame').getAttribute('src'),lesson+'?set='+key);
    const [download]=await Promise.all([page.waitForEvent('download'),action('sheet')]);
    assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync(path.join(root,'trainers/lesson-practice/orchard/practice-'+key+'.pdf')));
    await method(0).click();
    assert.equal(await method(0).getAttribute('aria-pressed'),'true');
    await action('start');
    for(const [i,response] of answers[key].entries()){
      if(i===0){
        await action('more');await action('check');
        assert.match(await panel.locator('#response').innerText(),/больше места/);
        await action('erase');
      }
      if(i===1){
        await fill([1,0]);await action('check');
        assert.match(await panel.locator('#response').innerText(),/нулём/);
      }
      if(i===7&&key==='a'){
        await fill([630,7010]);await action('check');
        assert.match(await panel.locator('#response').innerText(),/один стул/);
      }
      if(i===5||i===8||i===10){
        await fill(response.map(()=>1));await action('check');
        assert.ok(await panel.locator('.warn').isVisible());
      }
      await action('hint');
      const first=await panel.locator('.hintbox').innerText();
      assert.match(first,/Шаг 1/);
      await action('hint');
      const hints=await panel.locator('.hintbox').innerText();
      assert.match(hints,/Шаг 2/);
      assert.doesNotMatch(hints,/undefined|NaN/);
      if(i===7)assert.match(first, /цену стула/);
      await answer(i,response);
      await action('check');
      assert.ok(await panel.locator('.feedback.correct').count(),'incorrect check '+key+' '+i);
      assert.ok(await panel.locator('body').evaluate(el=>el.scrollWidth<=el.ownerDocument.documentElement.clientWidth+1),'width '+key+' '+i);
      await action('next');
    }
    assert.match(await panel.locator('.summary').innerText(),/12 из 12/);
    await action('review');
    assert.match(await panel.locator('.problem').innerText(),key==='a'?/10 равных/:/12 равных/);
    await page.setViewportSize({width:390,height:844});
  }
  await page.setViewportSize({width:1366,height:900});
  await page.locator('#chooseTrainer').click();
  await page.locator('#pickerSearch').fill('Фруктовый сад');
  const matches=page.locator('.picker-item').filter({hasText:'Дроби и проценты · Фруктовый сад'});
  assert.equal(await matches.count(),2);
  await matches.first().click();
  await panel.getByRole('button',{name:'Вариант А',pressed:true}).waitFor();
  await page.goto(origin+lesson+'?set=b');
  assert.ok(await page.locator('[data-mathexam-home-link]').isVisible());
  assert.equal(await page.locator('#openBoard').evaluate(a=>a.href),link('b'));
  await page.close();
  await checkGuided(await openPage(browser,errors));
  assert.deepEqual(errors,[]);
  console.log('ORCHARD_BOARD_OK: picker, both deep links, 24 direct and 24 guided tasks, hints, mode switch, draft recovery, PDFs, retry, desktop and mobile.');
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
