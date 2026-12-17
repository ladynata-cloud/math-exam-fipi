'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'https://school.test';
const root = path.resolve(__dirname, '..');
const url = origin + '/soviet-math/index.html';

async function exercise(browser, width) {
  const errors = [];
  const page = await browser.newPage({viewport:{width,height:880}, reducedMotion:'reduce'});
  try {
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => {
      const u = new URL(r.request().url()), file = path.join(root, u.pathname);
      if (u.pathname.endsWith('/')) return u.origin === origin && /^\/(?:soviet-math|topics\/metod-arzhenikova)\/$/.test(u.pathname) ? r.fulfill({path:path.join(file, 'index.html')}) : r.abort();
      if (u.origin === origin && file.startsWith(root + path.sep) &&
          fs.existsSync(file) && fs.statSync(file).isFile()) return r.fulfill({path:file});
      return r.abort();
    });
    const state = () => page.evaluate(() => window.__soviet.state());
    const session = async id => (await state()).sessions[id + ':practice'];
    const submit = async v => {
      await page.fill('#answer', v);
      await page.press('#answer', 'Enter');
    };
    const choose = async id => {
      await page.goto(url + '#' + id);
      await page.waitForFunction(id => window.__soviet?.plan()?.topicId === id, id);
      await page.click('#mode-practice');
    };
    await page.goto(origin + '/topics/metod-arzhenikova/');
    await page.click('a[href="/soviet-math/#percent-whole"]');
    await page.waitForFunction(() => window.__soviet?.plan()?.topicId === 'percent-whole');
    await page.click('#mode-practice');
    await submit('18 книг');
    assert.equal((await session('percent-whole')).errors, 0);
    assert.match(await page.innerText('#feedback'), /только число/);
    await submit('1800');
    await page.click('#continue');
    await submit('18');
    assert.match(await page.innerText('#feedback'), /книг со сказками.*1800 на 15/);
    await page.fill('#answer', '12');
    assert.equal(await page.innerText('#feedback'), '');
    await page.click('#hint');
    const saved = await session('percent-whole');
    assert.equal(saved.errors, 1);
    assert.equal(saved.help, 1);
    assert.equal(saved.step, 1);
    await page.click('#mode-video');
    assert.match(await page.innerText('#after-video'), /Продолжить/);
    await page.click('#after-video');
    assert.deepEqual(await session('percent-whole'), saved);
    await page.click('#mode-learn');
    await page.click('#reveal');
    await page.click('#learn-next');
    await page.click('#reveal');
    await page.click('#new-task');
    assert.deepEqual(await session('percent-whole'), saved);
    await page.reload();
    assert.equal(await page.inputValue('#answer'), '12');
    await submit('120');
    assert.equal((await state()).records.length, 1);
    assert.match(await page.textContent('#report-summary'), /с помощью — 1/);
    await page.click('#discussion summary');
    assert.match(await page.innerText('#discussion-question'), /книг со сказками/);
    const target = await page.getAttribute('#another-setting','href');
    assert(target.endsWith('arzhenikov-map.html#course-f-whole-from-part'));
    assert.equal(await page.getAttribute('#another-setting','target'), '_blank');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.SOVIET_SCREENSHOTS) {
      await page.locator('#discussion').screenshot({path:path.join(process.env.SOVIET_SCREENSHOTS,'discussion-'+width+'.png')});
    }
    await page.click('.lesson-nav a[href="#"]');
    await page.waitForFunction(() => document.activeElement.id === 'topic-percent-whole');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.getElementById('lesson').hidden);
    assert.equal((await session('percent-whole')).done, true);

    await choose('fraction-add');
    await submit('2');
    await page.click('#continue');
    await submit('3/');
    assert.equal((await session('fraction-add')).errors, 0);
    await submit('3/6');
    assert.match(await page.innerText('#feedback'), /Значение верное.*сократи/);
    await submit('1/2');
    assert.match(await page.textContent('#report-summary'), /после исправления без подсказки — 1/);
    await choose('divide-two');
    await submit('3');
    assert.match(await page.innerText('#feedback'), /36.*28.*меньшую/);
    await submit('1');
    assert.match(await page.innerText('#feedback'), /останется 16.*большую/);

    // The 12th exercise returns to the video condition. An unseen record
    // must not turn the publicly worked example into new independent work.
    await choose('bonds');
    await page.evaluate(() => {
      const api = window.__soviet, snapshot = api.state();
      snapshot.sessions['bonds:practice'].index = 12;
      localStorage.setItem(api.key, JSON.stringify(snapshot));
    });
    await page.reload();
    assert.match(await page.innerText('#work-status'), /Повторение/);
    await submit('3');
    assert.equal((await state()).records.at(-1).repeated, true);
    assert.match(await page.textContent('#report-summary'), /повторы — 1/);
    await page.click('.lesson-nav a[href="#"]');
    await page.click('.oral > summary');
    await page.click('#sharing summary');
    assert.equal(await page.locator('.oral li').count(), 4);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('.oral li:visible').count(), 4);
    assert.equal(await page.locator('.oral li details:visible').count(), 0);
    assert.equal(await page.locator('main > :visible, #catalog > :visible').count(), 2);
    const pdf = await page.pdf({format:'A4', margin:{top:'15mm',bottom:'15mm',left:'15mm',right:'15mm'}});
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length, 1);
    if (process.env.SOVIET_SCREENSHOTS) fs.writeFileSync(path.join(process.env.SOVIET_SCREENSHOTS, 'pencils-'+width+'.pdf'), pdf);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    for (const width of [320, 1280]) await exercise(browser, width);
    console.log('BOOKS_SOVIET_OK: entry, feedback, video, return, repetition and reporting at 320 and 1280 px.');
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
