'use strict';
// Run with node tools/decimal-practice.browser.cjs. All browser requests stay local.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const route='/trainers/oge-basics/decimal-add-subtract.html';
const html = fs.readFileSync(path.join(root,'trainers/oge-basics/decimal-practice.js'),'utf8');
const source=html.slice(html.indexOf('  const labels='), html.indexOf('  function grid('));
const {columnStep,readDecimal}=vm.runInNewContext(source+';({columnStep,readDecimal})');

// Independent invariant: each accepted column contributes one digit, except
// the whole-number part. Carrying and exchanges must preserve the exact total.
let count=0;
for(const skill of ['add','sub']){
  for(const a of [100,101,110,199,200,300,345,515,999,1000,1001,1090,1901,1999]){
    for(let b=1; b<= (skill==='add'?999:a); b++){
      const t={a,b,skill};
      const last=columnStep(t,0);
      const total=last.value*100 + last.result[1]*10 + last.result[2];
      const expected=skill==='add'?a+b:a-b;
      assert.equal(total,expected,JSON.stringify(t));
      assert(readDecimal(expected+'/100',expected/100).ok);
      assert(!readDecimal((expected/100).toFixed(2)+'00000001',expected/100).ok);
      count++;
    }
  }
}
console.log(count+' exact arithmetic cases passed');

async function exercise(browser,width){
  const page=await browser.newPage({viewport:{width,height:750}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    const file=path.resolve(root,'.'+url.pathname);
    if(url.hostname!=='mathexam.space'||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    await r.fulfill({path:file});
  });
  page.setDefaultTimeout(6000);
  const $=s=>page.locator(s);
  const input=$('#practiceAnswer input');
  const key='mathExamBasics.decimal-add-subtract.v1';
  const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  async function fit(){
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+width);
  }
  async function ready(){await $('.bh-toggle').waitFor();await fit()}
  async function answer(field,raw){
    await field.fill(raw);
    await field.press('Enter');
  }
  await page.goto('https://mathexam.space'+route);
  await ready();
  assert.match(await $('#practicePrompt').innerText(),/2,4 \+ 1,35/);
  for(const raw of ['','3 75','1/0','3,']){
    await answer(input,raw);
    assert(await $('#practiceFeedback.warn').isVisible());
  }
  assert.equal((await state()).pending.attempts,0);
  await answer(input,'3,39');
  assert.match(await $('#practiceFeedback').innerText(),/десятые/);
  await $('.bh-toggle').click();
  assert.match(await $('#hintStack').innerText(),/2,4/);
  await $('#hint2').click();
  await $('.bh-toggle').click();
  await $('#decimalSteps button').getByText('2,04',{exact:true}).click();
  assert.match(await $('#decimalSteps [role=status]').innerText(),/сотых/);
  await $('#decimalSteps button').getByText('2,40',{exact:true}).click();
  await answer($('#dcValue'),'4');
  assert.match(await $('#decimalSteps [role=status]').innerText(),/прибавь/);
  await answer($('#dcValue'),'5');
  await page.reload();await ready();
  assert.equal(await input.inputValue(),'3,39');
  assert.match(await $('#decimalSteps').innerText(),/4 \+ 3/);
  await answer($('#dcValue'),'7');await answer($('#dcValue'),'3');
  await answer(input,'15/4');
  assert.equal((await state()).supported,1);
  assert.equal((await state()).independent,0);
  await $('#nextTask').click();
  await answer(input,'4.520000001');
  assert.match(await $('#practiceFeedback').innerText(),/двух знаков/);
  await answer(input,'4,520');
  assert.equal((await state()).supported,2);

  const cases=[
    ['Сотые под сотыми',[11,16,7],'7,61'],
    ['5,20',[3,8,3],'3,83'],
    ['Сотые под сотыми',[5,5,3],'3,55'],
    ['7,50',[4,6,4],'4,64','sub'],
    ['2,40',[5,11,4],'4,15','add']
  ];
  for(const [start,steps,final,story] of cases){
    await $('#nextTask').click();
    await $('#showSteps').click();
    if(story){
      await $('#decimalSteps [data-op='+ (story==='add'?'sub':'add')+']').click();
      assert.match(await $('#decimalSteps [role=status]').innerText(),/больше или меньше/);
      await $('#decimalSteps [data-op='+story+']').click();
    }
    await $('#decimalSteps button').getByText(start,{exact:true}).click();
    for(const value of steps){
      await fit();
      const current=await $('#decimalSteps label').textContent();
      const terms=current.match(/\d+/g).map(Number);
      assert.equal(terms.reduce((a,b)=>current.includes('−')?a-b:a+b),value);
      await answer($('#dcValue'),String(value));
    }
    await answer(input,final);
    assert(await $('#practiceFeedback.good').isVisible());
  }
  assert.equal((await state()).supported,7);
  await $('#nextTask').click();
  await $('#decimalCheck').click();
  for(let index=0;index<5;index++){
    assert.equal(await $('.bh-toggle:visible,#decimalSteps:visible,#hint1:visible').count(),0);
    const prompt=await $('#checkPrompt').innerText();
    const [x,y]=prompt.match(/\d+(?:,\d+)?/g).map(n=>Math.round(Number(n.replace(',','.'))*100));
    const q=$('#checkAnswer input');
    await answer(q,'1/0');
    assert.equal(await $('#checkPrompt').innerText(),prompt);
    await answer(q,String((prompt.includes('+')?x+y:x-y)/100));
  }
  assert.equal(await $('#resultScore').textContent(),'5/5');
  assert.equal((await state()).best,5);
  await $('#nextSkill').click();
  await $('#problem').waitFor();
  assert.match(await $('#problem').innerText(),/12,6/);
  assert.equal(await $('[data-division-board="ratio-division-tenths"]').count(),1);
  await fit();
  await page.goto('https://mathexam.space'+route);await ready();
  await $('.bs-navigation summary').click();
  await $('.bs-navigation [data-route="learn"]').click();
  await $('#learnRail button').nth(2).click();
  await $('#lessonContent button').click();
  assert.match(await $('#lessonContent [role=status]').innerText(),/70 сотых/);
  await answer($('#lessonQuestion input'),'8,3');
  assert.match(await $('#lessonFeedback').innerText(),/два знака/);
  await answer($('#lessonQuestion input'),'8,30');assert(await $('#lessonNext').isEnabled());
  await fit();
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width+'px · column work, drafts, transfer, check, division and lesson OK');
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  try{for(const w of [320,390,1280])await exercise(browser,w)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
