'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const lesson = require('../school-discovery/labs/tangent-rise-run/lesson.json');
const site = process.env.ATLAS_BASE_URL;
if (!site) throw Error('Set ATLAS_BASE_URL to the local site root.');
const slopes = [2,-3,5,2/5,-2/5,-6];
const endpoints = [[1,3,4,9],[2,10,5,1],[0,2,1,7],[3,8,8,10],[1,7,6,5],[2,15,4,3]];
async function exercise(browser, width) {
  const context = await browser.newContext({viewport:{width,height:800}});
  const page = await context.newPage(), errors=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await context.route('**/*',r => r.request().url().startsWith(site) ? r.continue() : r.abort());
  try {
    await page.goto(site + 'school-discovery/atlas/#area/profile/skill/analysis');
    await page.getByRole('link',{name:'Домашнее занятие · Наклон касательной'}).click();
    await page.getByRole('link',{name:'К домашним занятиям'}).click();
    await page.getByRole('link',{name:'Наклон касательной',exact:true}).click();
    await page.getByRole('link',{name:'Откуда берётся наклон?'}).click();
    await page.locator('#canvas1').waitFor();
    const slider=page.locator('#hSlider');
    await slider.press('Home');
    assert.match(await page.locator('#ratioDisplay').innerText(),/1/);
    await page.goBack();
    await page.getByRole('link',{name:'Откуда берётся наклон?'}).waitFor();
    for (const [i,row] of lesson.cases.entries()) {
      const [x1,y1,x2,y2]=endpoints[i], correct=slopes[i];
      assert.equal((y2-y1)/(x2-x1),correct);
      assert.equal(Number(row.choices[row.correct].replace(',','.')),correct);
      if (i) {
        assert.equal(await page.locator('[data-slope-step], .formula').count(),0);
        assert.equal(await page.locator('#message').innerText(),'');
      }
      if (i < 2 || width === 1280) {
        if (i) await page.getByRole('button',{name:'Открыть модель'}).click();
        const step=page.getByRole('button',{name:'Построить следующий шаг'});
        await step.focus(); await page.keyboard.press('Enter');
        assert.equal(await page.locator('[data-segment=dx]').count(),1);
        assert.equal(await page.locator('[data-segment=dy]').count(),0);
        await step.click();
        const s=await page.locator('[data-segment=tangent]').evaluate(l=>
          (Number(l.getAttribute('y1'))-Number(l.getAttribute('y2')))/(Number(l.getAttribute('x2'))-Number(l.getAttribute('x1'))));
        assert.ok(Math.abs(s-correct)<1e-8, row.id + ': drawn slope ' + s + ', expected ' + correct);
      }
      if (i===2) {
        const hint=row.hints[0];
        await page.getByRole('button',{name:row.choices[hint.wrong],exact:true}).click();
        await page.getByRole('button',{name:'Первая подсказка'}).click();
        assert.equal(await page.locator('#message').innerText(),hint.notice);
        await page.getByRole('button',{name:'Вторая подсказка'}).click();
        assert.equal(await page.locator('#message').innerText(),hint.action);
      }
      await page.getByRole('button',{name:row.choices[row.correct],exact:true}).click();
      await page.getByRole('button',{name:i===5?'Посмотреть результат':'Следующая задача'}).click();
    }
    assert.deepEqual((await page.locator('#work ol li').allTextContents()).map(v=>v.split(' · ')[1]),
      width === 1280 ? ['с разбором', ...Array(5).fill('с помощью')]
        : ['с разбором','с помощью','с помощью','с первой попытки','с первой попытки','с первой попытки']);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.deepEqual(errors,[]);
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for(const width of [320,1280]) await exercise(browser,width);
    const context=await browser.newContext({javaScriptEnabled:false});
    const page=await context.newPage();
    await page.goto(site+'school-discovery/');
    await page.getByRole('link',{name:'Домашний практикум'}).click();
    await page.getByRole('link',{name:'Наклон касательной'}).click();
    assert.ok(page.url().endsWith('/labs/tangent-rise-run/'));
    await context.close();
    console.log('SCHOOL_DAY_TANGENT_OK: six slopes, classroom links, equal coordinate scales, guided and five transfers, 320/1280, no-JS entry');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
