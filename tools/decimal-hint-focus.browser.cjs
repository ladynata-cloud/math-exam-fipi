'use strict';
// Exercise the real keyboard handoff. Do not scroll the target into view for the app.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://mathexam.space';

async function exercise(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(6000);
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    const file=path.resolve(root,'.'+url.pathname);
    if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
  });
  const $=selector=>page.locator(selector);
  const answer=$('#practiceAnswer input'),hint=$('#hintStack [data-h="2"]');
  const text=async (node,re)=>assert.match(await node.innerText(),re);
  const press=key=>page.keyboard.press(key);
  async function visible(node){
    const rect=await node.boundingBox();
    assert(rect&&rect.y>=-1&&rect.y+rect.height<=height+1&&rect.x>=-1&&rect.x+rect.width<=width+1,
      node+' outside '+width+' × '+height+' '+JSON.stringify(rect));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  async function focused(node){
    assert(await node.evaluate(el=>el===document.activeElement),node+' should receive focus');
    await visible(node);
  }
  try{
    await page.goto(origin+'/trainers/oge-basics/decimal-add-subtract.html');
    await $('.bh-toggle').waitFor();
    await answer.fill('3,39');await press('Enter');
    await text($('#practiceFeedback'),/десятые/);
    await $('.bh-toggle').press('Enter');
    await text($('#hintStack [data-h="1"]'),/2,4/);
    await $('#hint2').press('Enter');
    await visible(hint);await text(hint,/Выбери.*2,4.*десятых/);
    assert(!/3,75/.test(await hint.innerText()));
    const choices=$('#decimalSteps [role=group]').getByRole('button');
    await focused(choices.first());await visible($('#dcQuestion'));await visible(choices.last());
    await text(choices.first(),/^2,04$/);
    await press('Enter');
    await text($('#decimalSteps [role=status]'),/сотых.*десятые/s);
    await visible($('#decimalSteps .dc-compare'));
    await press('Tab');await focused(choices.last());await press('Enter');
    const digit=$('#dcValue');
    await focused(digit);await text(hint,/сотые.*0 \+ 5/);
    await page.keyboard.type('4');await press('Enter');
    await text($('#decimalSteps [role=status]'),/прибавь 5/);
    await visible($('#decimalSteps [role=status]'));
    for(const [place,value] of [['сотые','5'],['десятые','7'],['целые','3']]){
      await focused(digit);await text(hint,new RegExp(place));
      await page.keyboard.type(value);await press('Enter');
    }
    await focused(answer);await text(hint,/нижнюю строку/);
    assert.equal(await answer.inputValue(),'3,39');
    await press('Control+a');await page.keyboard.type('3,75');await press('Enter');
    await focused($('#nextTask'));await text($('#practiceFeedback.good'),/с поддержкой/);
    await visible($('#practiceFeedback.good'));
    assert.equal(await hint.count(),0);
    assert.equal(await $('#supportedCount').textContent(),'1');
    assert.equal(await $('#independentCount').textContent(),'0');
    await press('Enter');
    // Two errors open the same guided step without forcing the help menu open.
    for(const value of ['4,79','4,80']){await answer.fill(value);await press('Enter');}
    await focused(choices.first());
    assert.equal(await $('.bh-toggle').getAttribute('aria-expanded'),'false');
    await $('#showSteps').press('Enter');await focused(answer);
    assert.equal(await answer.inputValue(),'4,80');
    await $('#showSteps').press('Enter');await focused(choices.first());
    assert.deepEqual(errors,[]);
    console.log('DECIMAL_HINT_FOCUS_OK',width);
  }finally{await page.context().close();}
}

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  try{for(const [width,height] of [[320,640],[390,800],[1280,800]])await exercise(browser,width,height);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
