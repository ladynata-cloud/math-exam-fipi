'use strict';
// Run with Node and Playwright from the checkout. All resources are local.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const exam = require('../ege-profil/exam-map.js');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const out = process.env.ARTIFACT_DIR;
if (out) fs.mkdirSync(out, {recursive:true});
const key = [1,0,2,1,2,0,1,null,1,2,0,2,1,2,0,2,0,1,1];
const answers = ['12.', '= 4.', '= 13.', '5/36', '0,027', '3.', '50.', 'к 2.', '12 м/с',
  '2,5 км/ч', '−1 и 3', '−2.', '17π/6', '12/5', '[4; +∞)', '121 тыс.', '1/4', 'x = 2', 'равен 5'];

async function check(browser, width) {
  const page = await browser.newPage({viewport:{width,height:930}, hasTouch:width<760,
    reducedMotion:'reduce', serviceWorkers:'block'});
  const errors = [];
  let unavailable = false, loads = 0;
  page.setDefaultTimeout(7500);
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin !== origin) return route.abort();
    if (u.pathname === '/assets/atlas-profile.js') {
      loads++;
      if (unavailable) return route.abort();
    }
    const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const panel = page.locator('#atlas-part-10-11');
  const q = sel => panel.locator(sel);
  const number = n => q('.ap-numbers button').nth(n-1);
  const capture = async name => {
    if (!out) return;
    await page.evaluate(() => window.scrollTo(0,0));
    if (name === 'proof') await q('.ap-work').screenshot({path:path.join(out,name+'-'+width+'.png')});
    else await page.screenshot({path:path.join(out,name+'-'+width+'.png')});
  };
  const fits = async () => assert.deepEqual(await panel.evaluate(el => [
    ...(document.documentElement.scrollWidth > innerWidth+1 ? ['page'] : []),
    ...[...el.querySelectorAll('button, p, a, h2, summary')]
      .filter(x => x.clientWidth && x.scrollWidth > x.clientWidth+2).map(x => x.textContent.slice(0,25))
  ]), []);
  try {
    if (width===320) await page.addInitScript(() => {
      Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled');}});
    });
    await page.goto(origin+'/');
    assert.equal(loads,0);
    await page.locator('#atlas-tab-10-11').click();
    await q('.ap-picker').waitFor();
    assert.equal(await q('.ap-numbers button').count(),19);
    assert.equal(await number(8).getAttribute('aria-pressed'),'true');
    await capture('start');
    await number(8).press('End');
    assert.equal(await number(19).getAttribute('aria-pressed'),'true');
    await number(19).press('ArrowRight');
    assert.equal(await number(1).getAttribute('aria-pressed'),'true');
    await q('select').press('ArrowDown');
    await q('select').press('ArrowDown');
    assert.equal(await number(3).getAttribute('aria-pressed'),'true');
    await q('select').selectOption('18');
    const slider = q('.ap-work input[type=range]');
    for (const [action,count] of [['Home',0],['ArrowRight',0],['ArrowRight',1],['End',2]]) {
      await slider.press(action);
      assert.equal(await q('.ap-cross circle').count(),count);
    }
    await slider.press('Home');
    await slider.press('ArrowRight');
    await slider.press('ArrowRight');
    await capture('tangent');
    await number(19).click();
    const card = i => q('.ap-cards button').nth(i-1);
    await card(1).click();
    await card(9).click();
    assert.match(await q('.ap-total').innerText(),/1 \+ 9/);
    await capture('clash');
    await card(9).click();
    for (const n of [2,3,4,5]) await card(n).click();
    assert.match(await q('.ap-total').innerText(),/5 из 9.*пар нет/);
    await capture('five');
    await q('.ap-total button').click();
    assert.equal(await q('.ap-cards button[aria-pressed=true]').count(),0);
    const lab = page.locator('#home-title[href="#laboratoriya"]');
    const home = page.locator('#laboratoriya .mx-lab-heading a[href="#vybor"]');
    await lab.click();
    await page.locator('.at-shortcuts a[href="#mxq-riddle"]').click();
    await page.locator('#mxq-riddle').waitFor();
    await home.click();
    await number(3).click();
    assert.equal(new URL(page.url()).searchParams.get('ege'),'3');
    await page.goBack();
    await page.locator('#mxq-riddle').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('ege'),'19');
    await page.goBack();
    await page.waitForURL('**#laboratoriya');
    await page.goBack();
    await page.waitForURL('**#10-11');
    await q('.ap-cards').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('ege'),'19');
    await page.reload();
    await q('.ap-cards').waitFor();
    assert.equal(await q('.ap-cards button[aria-pressed=true]').count(),0);
    for (const n of [1,3,8,11]) {
      await number(n).click();
      await q('.ap-pair').click();
      assert.equal(await number(({1:17,3:14,8:12,11:18})[n]).getAttribute('aria-pressed'),'true');
      await q('.ap-pair').click();
      assert.equal(await number(n).getAttribute('aria-pressed'),'true');
    }
    for (let n=1;n<=19;n++) {
      await number(n).click();
      assert.equal(await q('.ap-tools a').getAttribute('href'),exam.href(n));
      assert.equal(await q('.ap-tools details[open]').count(),0);
      assert.match(await q('.ap-work .at-meta').innerText(),new RegExp('№ '+n+'\\s'));
      if (n!==8) assert.equal(await q('.ap-work h2').innerText(),exam.get(n).title);
      if ([1,2,3,14,17].includes(n)) {
        await q('.ap-work svg[aria-label]').waitFor();
        await capture('geometry-'+n);
      }
      const help = q('.ap-help summary');
      await help.click();
      assert((await q('.ap-help p').innerText()).length>25);
      await help.click();
      if (n===8) {
        const input = q('[name=guess]');
        await input.fill('3');
        await input.press('Enter');
        assert.match(await q('.at-note').innerText(),/секущей/);
        await help.click();
        await input.fill('2');
        await input.press('Enter');
        assert.match(await q('.at-note').innerText(),/Верно/);
      } else {
        const choices = q('.ap-choices button');
        const responses = new Set();
        for (const i of [(key[n-1]+1)%3,(key[n-1]+2)%3,key[n-1]]) {
          await choices.nth(i).click();
          const msg = await q('.ap-feedback').innerText();
          responses.add(msg);
          assert.equal(msg.startsWith('Верный шаг.'), i===key[n-1], n+' / '+msg);
          assert.equal(await q('.ap-choices [aria-pressed=true]').count(),1);
          await help.click();
          assert(await q('.ap-help p').isVisible());
          await help.click();
        }
        assert.equal(responses.size,3);
      }
      await q('.ap-tools details:last-of-type summary').click();
      assert((await q('.ap-tools details:last-of-type p').innerText()).includes(answers[n-1]),'solution '+n);
      await fits();
      if (n===19) await capture('proof');
    }
    await page.emulateMedia({media:'print'});
    assert(await q('.ap-tools').isHidden() && await q('.ap-feedback').isHidden());
    assert(await q('.ap-cards').isHidden());
    await page.emulateMedia({media:'screen'});
    await lab.click();
    await page.locator('#laboratoriya a[href="#teacher"]').click();
    await page.locator('#atlas-part-teacher').waitFor();
    assert(await panel.isHidden());
    await page.locator('#atlas-tab-10-11').click();
    assert.equal(await q('.ap-feedback.ap-good').count(),1);
    assert.equal(loads,2);
    unavailable = true;
    await page.goto(origin+'/?ege=77#10-11');
    await q('.at-profile-error a').waitFor();
    assert(await q('.at-slide').isVisible());
    await q('.mx-related > summary').click();
    assert(await q('a[href="/books/ege/profile-notebook.html"]').isVisible());
    assert.deepEqual(errors,[]);
    console.log('PASS profile 1–19', width);
  } finally { await page.close(); }
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try { for (const width of [1280,320,360,768]) await check(browser,width); }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
