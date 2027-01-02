'use strict';
// Exercise real checks through the button and Enter, without network access.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
async function exercise(browser, width, height) {
  const phone = width < 500;
  const context = await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,serviceWorkers:'block'});
  try {
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(4000);
    page.on('pageerror',e=>errors.push(String(e)));
    await page.route('**/*',route=>{
      const u = new URL(route.request().url()), file = path.resolve(root,'.'+decodeURIComponent(u.pathname));
      if (u.origin!==origin || !file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin+'/trainers/oge-task6-fractions.html');
    await page.waitForSelector('#task6-credit',{state:'attached'});
    const main = page.locator('#ans'), step = page.locator('#stepAnswer');
    assert.equal(await main.inputValue(),'');
    async function submit(field, value, button, selector, expected, keyboard) {
      await field.fill(value);
      if (keyboard) await field.press('Enter');
      else await page.locator(button).click();
      await page.waitForFunction(([id,re])=>new RegExp(re,'i').test(document.querySelector(id)?.textContent||''),[selector,expected.source]);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      const rect = await page.locator(selector).evaluate(e=>{
        const r=e.getBoundingClientRect(), v=visualViewport;
        return [r.top-v.offsetTop, r.bottom-v.offsetTop, v.height];
      });
      assert.ok(rect[0]>=-1 && rect[1]<=rect[2]+1, selector+' outside viewport '+rect);
      assert.equal(await field.inputValue(),value);
      if (keyboard) assert.ok(await field.evaluate(e=>e===document.activeElement));
    }
    await main.fill('31/50');
    await main.press('Enter');
    assert.equal(await page.innerText('#mark'),'Пока неверно. Попробуй ещё раз.');
    assert.equal(await page.locator('#task6-advice').count(),0);
    await page.locator('#hintToggle').click();
    assert.match(await page.innerText('#task6-advice'),/знак разности/);
    await submit(main,'31/50','#check','#task6-advice',/знак разности/,false);
    await submit(main,'40/45','#check','#task6-advice',/знаменател/,true);
    await submit(step,'45','#stepCheck','#task6-step-advice',/делится ли 45/,false);
    await submit(step,'100','#stepCheck','#task6-step-advice',/взять меньше/,true);
    await main.fill('-31/50');
    await main.press('Enter');
    await page.waitForSelector('#mark.ok');
    assert.equal(await page.locator('#task6-advice,#task6-step-advice').count(),0);
    assert.match(await page.locator('#taskState').innerText(),/помощ/);
    assert.deepEqual(errors,[]);
    console.log('PASS OGE 6 advice, input, focus and assisted credit at',width,height);
  } finally { await context.close(); }
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try { for(const [width,height] of [[360,800],[320,568],[1280,800]])await exercise(browser,width,height); }
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
