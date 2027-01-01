'use strict';
// Run with CHROMIUM_PATH and optionally ARTIFACT_DIR or WORKSHOP_FILE.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {config,fmt}=require('../trainers/discovery-workshop.js');

const origin='https://mathexam.space';
const root=path.resolve(__dirname,'..');
const offline=process.env.WORKSHOP_FILE;
const source=offline?pathToFileURL(path.resolve(offline)).href:origin+'/trainers/discovery-workshop.html';
const shots=process.env.ARTIFACT_DIR;

// Check signed slopes independently of the displayed formula.
for(const [a,h] of config.derivative.cases){
  const steps=config.derivative.steps([a,h]);
  const slope=delta=>((a+delta)**2-a*a)/delta;
  assert.equal(steps[2].a,slope(h));
  assert.equal(steps[3].a,2*a);
  assert(steps[3].wrong[slope(h)].includes(fmt(h)));
  for(const delta of [-.01,.01]) assert(steps[3].q.includes(fmt(slope(delta))));
}

async function check(browser,width,height){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<=390,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(offline&&url.protocol==='file:'&&url.pathname===new URL(source).pathname)return route.continue();
    if(offline||url.origin!==origin){errors.push(url.href);return route.abort()}
    const file=path.resolve(root,'.'+url.pathname);
    if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      errors.push(url.pathname);return route.abort();
    }
    return route.fulfill({path:file});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>errors.push(e.message));
  const $=s=>page.locator(s);
  const go=async(topic,suffix='')=>{await page.goto(source+'?topic='+topic+suffix);await $('#choose-transfer').waitFor()};
  const act=async locator=>width===390?locator.tap():locator.press('Enter');
  const click=s=>act($(s));
  const type=async(s,v)=>{await $(s).fill(String(v));await $(s).press('Enter')};
  const shot=async name=>{
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name);
    if(shots&&width===390)await page.screenshot({path:path.join(shots,name+'.png'),fullPage:true,animations:'disabled'});
  };
  try{
    await go('section');
    const slider=$('#controls input');
    const control=name=>page.getByRole('button',{name,exact:true});
    assert.equal(await $('#controls .range-label').innerText(),'Параметр плоскости t = 0,5');
    await shot('cube');
    await slider.fill('1.5');
    await click('#investigation summary');
    assert(await $('#investigation details').evaluate(d=>d.open));
    assert.match(await $('#observation').innerText(),/Шестиугольник найден/);
    await shot('hexagon');
    for(const [name,formula,kind] of [['По диагонали','x = y','Прямоугольник'],['Параллельно грани','x = 0,5','Квадрат']]){
      await act(control(name));
      assert.equal(await control(name).getAttribute('aria-pressed'),'true');
      assert(await slider.isDisabled()&&await slider.isHidden());
      assert(await $('#investigation').isHidden());
      assert.equal(await $('#visual svg circle').count(),4);
      assert((await $('#cube-plane-description').textContent()).includes(formula));
      assert((await $('#observation').innerText()).includes(kind));
      assert.doesNotMatch(await $('#discovery').innerText(),/шестиугольник|t = 1,5/i);
      await click('#choose-practice');await click('#choose-discovery');
      assert(await slider.isHidden());
      assert.equal(await $('#visual svg circle').count(),4);
    }
    await shot('parallel');
    await act(control('Вернуть наклонную плоскость'));
    assert(await slider.isEnabled()&&await slider.isVisible());
    assert.equal(await slider.inputValue(),'1.5');
    assert.equal(await $('#visual svg circle').count(),6);
    assert(!(await $('#investigation details').evaluate(d=>d.open)));
    await act(control('Повторить только опыт'));
    assert.equal(await slider.inputValue(),'0.5');

    await go('derivative','&start=practice');
    assert.match(await $('#problem').innerText(),/секущей.*производную/);
    for(const v of ['2,25','1','2,5']){await type('#answer',v);await click('#next-step')}
    assert.match(await $('#question').innerText(),/2a \+ h.*2,99.*3,01/);
    assert.equal(await $('#answer').inputValue(),'');
    await type('#answer','2,5');
    assert.match(await $('#feedback').innerText(),/2,5.*секущей.*−0,5.*слева и справа/);
    await shot('limit');
    await click('#hint');
    assert.match(await $('#feedback').innerText(),/h ≠ 0.*2a \+ h/);
    await type('#answer','3');
    assert(await $('#next-step').isVisible());

    // Q14. Two worked examples must not count as a hint on a new task.
    await go('percent','&start=practice');
    for(const v of [8,120,85,680]){await type('#answer',v);await click('#next-step')}
    await click('#next-example');
    for(const v of [15,600,60,900]){await type('#answer',v);await click('#next-step')}
    await click('#choose-transfer');
    await type('#result-0',960);
    const outcome=i=>$('#transfer-message-'+i).getAttribute('data-outcome');
    assert.equal(await outcome(0),'first');
    assert.match(await $('#transfer-message-0').innerText(),/с первой попытки без подсказки/);
    assert(await $('#transfer-0 .route-history').isVisible());
    await shot('percent');

    for(const [value,expected] of [['938,4','explained'],['999','corrected'],['1/0','first'],['hint','hint']]){
      await go('percent');await click('#choose-transfer');
      if(value==='hint')await click('#transfer-0 button.secondary:not(.next-task)');
      else await type('#result-0',value);
      if(value==='938,4'){
        assert.match(await $('#transfer-message-0').innerText(),/15 %/);
        const field=$('#result-0');
        const btn=$('#transfer-0 button.secondary:not(.next-task)');
        const original=await btn.innerText();
        await btn.evaluate(b=>{b.textContent='Чтобы самому разобраться, от какой цены в этой задаче считают скидку, я хочу получить один вопрос'});
        await shot('long-label');
        assert.equal(await field.inputValue(),value);
        assert.equal(await $('#transfer-0 .note').innerText(),'Первый ответ — 938,4.');
        await btn.evaluate((b,s)=>{b.textContent=s},original);
      }
      await type('#result-0',960);
      assert.equal(await outcome(0),expected);
      assert(await $('#transfer-0 .route-history').isHidden());
      if(expected==='explained')assert.match(await $('#transfer-message-0').innerText(),/после пояснения/);
      if(expected==='corrected')assert.match(await $('#transfer-message-0').innerText(),/исправил ответ без подсказки/);
      await click('#transfer-0 .next-task');
      await type('#result-1',420);
      assert.equal(await outcome(1),'first');
      assert.equal(await $('#transfer-1 .route-history').isVisible(),['hint','explained'].includes(expected));
    }
    assert.deepEqual(errors,[]);
    console.log('WORKSHOP_INDEPENDENCE_PASS',width,height);
  }finally{await context.close()}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{for(const size of [[320,568],[390,844],[1280,900]])await check(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
