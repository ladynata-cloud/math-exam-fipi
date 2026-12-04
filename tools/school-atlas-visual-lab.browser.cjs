'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const local = pathToFileURL(path.resolve(__dirname,'../school-discovery/atlas/visual-lab/index.html')).href;
async function run(browser, width) {
  const context = await browser.newContext({viewport:{width,height:760},offline:true,reducedMotion:'reduce'});
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [], requests = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if (/^https?:/.test(r.url())) requests.push(r.url());});
  try {
    await page.goto(local+'#witness');
    const press = async (text) => {
      const button=page.getByRole('button',{name:text,exact:true});
      await button.focus();
      await page.keyboard.press('Enter');
    };
    assert.equal(await page.locator('[aria-current=page]').innerText(),'Свидетель');
    const raw = page.locator('#lab-witness'), feedback = page.locator('#lab-feedback');
    const tryWitness = async value=>{await raw.fill(value);await raw.press('Enter');};
    assert.equal(await raw.inputValue(),'');
    assert.equal(await page.locator('.logic-row strong').count(),0);
    await tryWitness('0,5');assert.match(await feedback.innerText(),/целое/);
    await tryWitness('16');assert.match(await feedback.innerText(),/диапазоне/);
    await tryWitness('4');assert.match(await feedback.innerText(),/не выполнено условие/);
    await tryWitness('7');assert.match(await feedback.innerText(),/условие, и вывод верны/);
    await tryWitness('3');assert.match(await feedback.innerText(),/достаточно/);
    assert.equal(await page.locator('#lab-next').evaluate(el=>el===document.activeElement),true);
    await press('Проверить верное утверждение');
    await page.locator('input[value="0"]').check();await press('Проверить обоснование');
    assert.equal(await page.locator('#lab-next').count(),0);
    await page.locator('input[value="1"]').check();await press('Проверить обоснование');
    await press('К самостоятельной задаче');
    assert.equal(await raw.inputValue(),'');
    assert.equal(await page.locator('.logic-row strong').count(),0);
    await tryWitness('0.5');assert.match(await feedback.innerText(),/целое/);
    await tryWitness('2');assert.match(await feedback.innerText(),/условие, и вывод верны/);
    await tryWitness('1');assert.match(await page.locator('#problem').innerText(),/Самостоятельная задача решена/);
    await press('Открыть «Рост»');
    assert.equal(await page.locator('[aria-current=page]').innerText(),'Рост');
    const ds=[1,2,3].map(i=>page.locator('#lab-diff-'+i));
    assert.equal(await ds[0].inputValue(),'');
    assert.doesNotMatch(await page.locator('#exercise').innerText(),/\b125\b/);
    await ds[0].fill('7');await ds[1].fill('19');await press('Проверить приросты');
    assert.match(await feedback.innerText(),/три строки/);
    await ds[2].fill('37');await ds[2].press('Enter');
    await page.locator('#lab-prediction').fill('100');await press('Проверить прогноз');
    assert.doesNotMatch(await feedback.innerText(),/125/);
    await page.locator('#lab-prediction').fill('125');await press('Проверить прогноз');
    await press('К самостоятельной задаче');
    assert(!/\b30\b/.test(await page.locator('#exercise').innerText()));
    for(const [i,v] of ['4','6','8'].entries()) await ds[i].fill(v);
    await press('Проверить приросты');
    await page.locator('#lab-change').fill('2');await press('Проверить');
    await page.locator('#lab-prediction').fill('30');await press('Проверить прогноз');
    assert.match(await page.locator('#question').innerText(),/решена/);
    await page.goBack();
    assert.equal(await page.locator('[aria-current=page]').innerText(),'Свидетель');
    assert.match(await page.locator('#exercise').innerText(),/Самостоятельная задача решена/);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.goto(local+'#growth');await page.reload();assert.equal(await ds[0].inputValue(),'');
    assert.equal(await page.locator('a.back').getAttribute('href'),'../');
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    console.log('Visual alphabet, both guided and independent cases, keyboard, history, offline, '+width+'px: OK');
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
  try {for(const width of [320,1280]) await run(browser,width);}
  finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
