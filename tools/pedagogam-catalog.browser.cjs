'use strict';
// Run against a static checkout. No board rooms are created.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const origin = new URL(process.env.BASE_URL || 'http://127.0.0.1:8765').origin;
const hub = origin + '/pedagogam/';
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

async function check() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({viewport:{width:390,height:700},reducedMotion:'reduce'});
    context.setDefaultTimeout(6500);
    await context.route('**/*',r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
    const errors = [];
    const page = await context.newPage();
    page.on('pageerror',e => errors.push(e.message));
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
    const first = page.locator('.lesson-item').first();
    await page.goto(hub);
    await page.waitForFunction(() => Number(document.querySelector('#result-count').textContent) > 140);
    // The topic filter and the cross-site teacher search have separate jobs.
    const globalSearch = page.locator('#mx-school-query');
    await globalSearch.fill('Рабочий лист по процентам');
    await globalSearch.press('Enter');
    const result = page.locator('#mx-school-answer a').first();
    assert.equal(await result.getAttribute('href'),'/pedagogam/materialy/procenty/');
    assert.equal(await page.locator('#lesson-search').inputValue(),'');
    await page.locator('#mx-school-answer .mx-reset').click();
    const data = await page.evaluate(() => window.MathExamCatalog);
    assert.equal(new Set(data.map(x => x.id)).size,data.length);
    for (const lesson of data.filter(t => t.grades)) {
      assert.ok(lesson.diary.includes('?') && lesson.diary.includes('тетрад'));
      if (!lesson.kit) continue;
      for (const file of ['compact.pdf','zadaniya.pdf','otvety.pdf','list.html']) {
        assert.ok(fs.existsSync('pedagogam/materialy/'+lesson.kit+'/4-varianta/'+file));
      }
    }
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width,height:700});
      assert.ok(await fits(page));
      for (const b of await page.locator('#grade-buttons button').all()) {
        await b.click();
        assert.ok(await first.isVisible());
        assert.equal(await b.getAttribute('aria-pressed'),'true');
        assert.ok(await fits(page));
      }
      await page.click('[data-route="tutor"]');
      assert.equal(page.url(), hub+'#tutor');
      assert.ok(await fits(page));
      assert.ok(await page.locator('#school').isHidden());
      await page.click('[data-route="school"]');
    }
    await page.click('[data-grade="5"]');
    await page.selectOption('#lesson-format','print');
    await page.selectOption('#lesson-book','Виленкин');
    await page.fill('#lesson-search','десятичные дроби');
    assert.equal(await first.locator('h3').innerText(),'Десятичные дроби');
    await first.locator('.print').click();
    const files = await page.locator('#dialog-body a').evaluateAll(links => links.map(a => a.pathname));
    assert.equal(files.length,6);
    for (const file of files) {
      const pdf = await page.request.get(origin+file);
      assert.equal((await pdf.body()).subarray(0,5).toString(),'%PDF-');
    }
    await page.keyboard.press('Escape');
    await page.selectOption('#lesson-book','Мерзляк');
    assert.equal(await page.locator('.lesson-item').count(),0,'Printed works must match the numbering registry');
    await page.selectOption('#lesson-book','Атанасян');
    assert.equal(await page.locator('.lesson-item').count(),0);
    await page.click('#clear-lessons');
    await page.selectOption('#lesson-format','projector');
    await page.click('#more-lessons');
    assert.equal(await page.locator('.projector').count(),data.filter(t => t.grades).length);
    await first.locator('.diary').click();
    const field = page.locator('#dialog-body textarea');
    const text = await field.inputValue();
    assert.ok(text.endsWith(hub+'task.html?mode=class&id=decimals'));
    assert.equal(await field.evaluate(el => el.selectionEnd-el.selectionStart),text.length);
    await page.keyboard.press('Escape');
    for (let grade=5; grade<=11; grade++) {
      await page.selectOption('#check-grade',String(grade));
      for (const name of ['teacher','student']) {
        const href = await page.getByRole('link',{name:name === 'teacher'?'Разбор учителя ↓':'Лист ученика ↓',exact:true}).getAttribute('href');
        assert.equal(href,'/pedagogam/ponimanie/'+grade+'-'+name+'.pdf');
        assert.ok(fs.existsSync('.'+href));
      }
    }
    await page.click('[data-route="tutor"]');
    await page.goto(hub);
    assert.ok(await page.locator('#tutor').isVisible());
    const picker = page.locator('#exam-picker button');
    assert.deepEqual(await picker.allTextContents(),['№ 13','№ 14','№ 15','№ 16','№ 17','№ 18','№ 19','ОГЭ','ЕГЭ база']);
    for (const control of await picker.all()) {
      await control.click();
      const [student,teacher] = await page.locator('#exam-pair a').evaluateAll(links => links.map(a=>a.href));
      assert.equal(teacher,student.replace('mode=class','mode=teacher'));
      const id = new URL(student).searchParams.get('id');
      const task = data.find(t => t.id === id);
      assert.equal(task.exam,await control.innerText());
      assert.ok(task.commonError && task.solution && data.some(t => t.id === task.followUp));
    }
    await page.goto(hub+'#school');
    await page.waitForSelector('#school:visible');
    await page.click('[data-route="tutor"]');
    await page.goBack();
    await page.waitForSelector('#school:visible');
    await page.goto(hub+'#masterskaya-resheniy');
    await page.waitForSelector('#masterskaya-resheniy:visible');
    await page.goto(hub+'#materialy-webcoding-drobi');
    await page.waitForSelector('.md-studio:visible');
    await page.goto(hub+'#shared-board');
    await page.waitForSelector('#shared-board:visible');
    assert.deepEqual(errors,[]);
    console.log('PASS teacher routes, grade/format/book/topic, PDFs, fallback, workshop, old hashes');
  } finally { await browser.close(); }
}
check().catch(e => { console.error(e); process.exitCode=1; });
