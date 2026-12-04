'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const file = path.resolve(process.argv[2] || path.join(__dirname, '../foundations/fraction-studio.html'));
const fileURL = pathToFileURL(file).href;
const executable = process.env.CHROMIUM_EXECUTABLE_PATH;
const statistics = {runs:0, grids:0, compositions:0, transferAttempts:0};
const numeratorHint = /(?:\b3\s*[\/⁄]\s*4\b|¾|\b7\s*[\/⁄]\s*12\b)/u;

async function button(page, label, keyboard) {
  const control = page.getByRole('button', {name:label, exact:true});
  await control.waitFor({state:'visible'});
  assert(await control.isEnabled(), 'Disabled action: '+label);
  if (keyboard) {
    let reached = false;
    for (let n = 0; n < 100; n++) {
      if (await control.evaluate(el=>el===document.activeElement)) {reached=true;break;}
      await page.keyboard.press('Tab');
    }
    assert(reached, 'Action unreachable through Tab: '+label);
    await page.keyboard.press('Enter');
  } else {
    await control.click();
  }
}
async function geometry(locator) {
  assert(await locator.isVisible(), 'Expected visible geometry '+locator);
  return locator.evaluate(el=>{
    const b=el.getBBox();
    return {x:b.x,y:b.y,width:b.width,height:b.height,color:getComputedStyle(el).fill};
  });
}
function closeTo(actual,expected,message) {
  assert(Math.abs(actual-expected) < 0.002, message+' '+actual+' vs '+expected);
}
async function layout(page, where) {
  const shape=await page.evaluate(()=>({page:document.documentElement.scrollWidth, width:innerWidth}));
  assert(shape.page<=shape.width+1,where+' overflow '+JSON.stringify(shape));
}
async function checkGrid(page, n) {
  const canvas=page.locator('#verifyCanvas');
  const rows={};
  for(const [color,division] of [['green',2],['copper',3]]) {
    const base=await geometry(canvas.locator('[data-track="'+color+'"]'));
    const painted=await geometry(canvas.locator('[data-color="'+color+'"]'));
    assert(base.width>0&&base.height>0);
    closeTo(painted.x,base.x,'common left edge');
    closeTo(painted.width,base.width/division,'true '+color+' fraction on grid '+n);
    if(color==='green'){
      const cuts=await canvas.locator('[data-cut="green"]').evaluateAll(lines=>lines.map(el=>el.getBBox().x).sort((a,b)=>a-b));
      assert.equal(cuts.length,n-1,n+' equally spaced divisions');
      cuts.forEach((x,i)=>closeTo(x,base.x+(i+1)*base.width/n,'cut '+(i+1)+' of '+n));
    }
    rows[color]={base,painted};
  }
  closeTo(rows.green.base.x,rows.copper.base.x,'same unit origin');
  closeTo(rows.green.base.width,rows.copper.base.width,'same whole for both bars');
  statistics.grids++;
  return rows;
}
async function compareFifths(page) {
  const opener=page.locator('#compareButton');
  assert(await opener.isVisible());
  await opener.click();
  const compare=page.locator('#compareCanvas');
  const less=await geometry(compare.locator('[data-color="guess"]'));
  const half=await geometry(compare.locator('[data-color="half"]'));
  assert(less.width>0&&half.width>0, 'visible 2/5 and 1/2');
  closeTo(less.x,half.x,'comparison start');
  closeTo(less.width/half.width,0.8,'2/5 compared with 1/2');
  await layout(page,'fifths comparison');
}
async function nextAvailable(page,label){
  const next=page.getByRole('button',{name:label,exact:true});
  return (await next.count())>0&&(await next.isVisible())&&(await next.isEnabled());
}
async function transfer(page, first,kbd,independent){
  const instruction=page.locator('#answer-instruction'), input=page.locator('#answerInput'), feedback=page.locator('#feedback-answer');
  assert(await input.isVisible());
  const prompt=await instruction.innerText();
  const numbers=prompt.replace(/\s/g,'');
  const problems=first?['1/2','1/4']:['1/3','1/4'];
  for(const term of problems)assert(numbers.includes(term),'Transfer operands '+prompt);
  assert.equal(await input.inputValue(),'');
  assert(!(await input.getAttribute('placeholder')),'Answer placeholder must be empty');
  assert(!numeratorHint.test(await page.locator('body').innerText()), 'Leaked transfer answer before attempt');
  for(const selector of ['#answerHelp','#answer-model'])assert(!(await page.locator(selector).isVisible()),selector+' shown prematurely');
  const hiddenChannels=await page.locator('button:visible,input:visible,svg:visible').evaluateAll(items=>items.map(el=>[el.getAttribute('aria-label'),el.getAttribute('title')].filter(Boolean).join(' ')).join(' '));
  assert(!numeratorHint.test(hiddenChannels),'Accessible label gives answer');
  const scale=100000000000000000000n, num=first?3n:7n,den=first?4n:12n;
  const incorrect=first?['','0.75000000000000000000000000000001','0,75001','0.75хвост','3/4xyz','0/0','3/0',String(num*scale+1n)+'/'+String(den*scale)]:['7/12остаток','0,5833333333333333333333333333333',String(num*scale+1n)+'/'+String(den*scale)];
  const valid=first?(kbd?'0,7500':'300000000000000000000/400000000000000000000'):'700000000000000000000/1200000000000000000000';
  for(const wrong of independent?[]:incorrect){
    await input.fill(wrong);await button(page,'Проверить',kbd);
    assert(await feedback.isVisible()&&(await feedback.innerText()).trim(),'Missing rejection: '+wrong);
    assert(await feedback.evaluate(el=>el.classList.contains('error')),'error classification for '+wrong);
    assert(!(await nextAvailable(page,'Следующая задача')), 'Accepted wrong or malformed '+wrong);
    assert(!/^(?:верно|правильно|отлично|точно[!.])/iu.test((await feedback.innerText()).trim()),'Incorrect accepted: '+wrong);
    if(first&&wrong==='0,75001'&&!kbd){
      await button(page,'Показать две полосы',false);
      assert(await page.locator('#answer-model').isVisible());
      for(const [color,den] of [['green',2],['copper',4]]){
        const base=await geometry(page.locator('#answerCanvas [data-track="'+color+'"]'));
        const painted=await geometry(page.locator('#answerCanvas [data-color="'+color+'"]'));
        closeTo(painted.width,base.width/den,'hint shows only actual addends');
      }
    }
    statistics.transferAttempts++;
  }
  await input.fill(valid);await button(page,'Проверить',kbd);
  const success=await feedback.innerText();
  assert(await feedback.evaluate(el=>el.classList.contains('success')),'exact rational equality was rejected');
  assert((await nextAvailable(page,'Следующая задача'))||/верно|правильно|отлично|точно|успеш|готово|получил|равн|самостоятельн|проверено/iu.test(success),'Unconfirmed exact answer '+success);
  if(first)await button(page,'Следующая задача',kbd);
  statistics.transferAttempts++;
}
async function run(browser,width,independent=false) {
  const keyboard=width===320, issues=[],requests=[];
  const context=await browser.newContext({viewport:{width,height:820},offline:true,serviceWorkers:'block'});
  await context.addInitScript(()=>{
    const timers=[];window.__fractionBrowserTimers=timers;
    for(const method of ['setTimeout','setInterval']){
      const native=window[method];
      window[method]=function(handler,duration,...rest){
        timers.push({method,duration});return native.call(this,handler,duration,...rest);
      };
    }
  });
  try{
    const page=await context.newPage();page.setDefaultTimeout(6000);
    page.on('pageerror',e=>issues.push(e.message));
    page.on('request',r=>{if(r.url()!==fileURL&&!r.url().startsWith('data:'))requests.push(r.url());});
    for(const n of independent?[6]:[2,3,5,6,12]){
      await page.goto(fileURL);await layout(page,'initial '+width);
      await button(page,'Начнём',keyboard);
      const field=page.locator('#customDivisor');
      if(keyboard){await field.fill(String(n));}else{await button(page,String(n),false);}
      await button(page,'Разделить',keyboard);
      await checkGrid(page,n);
      await layout(page,'verify '+width+'/'+n);
      if(n===5)await compareFifths(page);
      if(n===2||n===3||n===5){
        assert(!(await nextAvailable(page,'Собрать сумму')),'Invalid grid advanced');
        await button(page,'Изменить сетку',keyboard);
        assert(await field.isVisible());
      }else{
        await button(page,'Собрать сумму',keyboard);
        assert(!(await nextAvailable(page,'К самостоятельной задаче')),'Transfer open before composition');
        const colors=[...Array(n/2).fill('зелёная'),...Array(n/3).fill('медная')];
        const baseline=await geometry(page.locator('#composeCanvas [data-track="compose"]'));
        const pieces=page.locator('#composeCanvas [data-piece]');
        await button(page,'+ зелёная',keyboard);await button(page,'Убрать последнюю',keyboard);
        assert.equal(await pieces.count(),0,'undo returns to empty composition');
        for(let index=0;index<colors.length;index++){
          await button(page,'+ '+colors[index],keyboard);
          assert.equal(await pieces.count(),index+1,'one new physical piece per input');
          const piece=pieces.nth(index);
          assert.equal(await piece.getAttribute('data-piece'),colors[index]==='зелёная'?'green':'copper');
          const current=await geometry(piece);
          closeTo(current.x,baseline.x+index*baseline.width/n,'pieces touch end to end');
          closeTo(current.width,baseline.width/n,'piece has chosen denominator');
          if(index<colors.length-1)assert(!(await nextAvailable(page,'К самостоятельной задаче')),'Transfer open with only '+(index+1)+' pieces');
        }
        await layout(page,'composition '+n+'/'+width);
        await button(page,'К самостоятельной задаче',keyboard);statistics.compositions++;
        await transfer(page,true,keyboard,independent);await transfer(page,false,keyboard,independent);
        await layout(page,'final '+n+'/'+width);
      }
      assert.deepEqual(await page.evaluate(()=>window.__fractionBrowserTimers),[],'App scheduled automatic work at '+width+'/'+n);
    }
    assert.deepEqual(issues,[],'Uncaught browser errors');assert.deepEqual(requests,[],'Unexpected offline dependency');
    statistics.runs++;
  }finally{await context.close();}
}
(async()=>{
  assert(fs.existsSync(file),'Missing candidate '+file);
  const browser=await chromium.launch({headless:true,executablePath:executable});
  try{for(const width of [320,1280])await run(browser,width);await run(browser,320,true);console.log('FRACTION_BROWSER_OK',JSON.stringify(statistics));}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
