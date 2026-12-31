'use strict';
// Static site at BASE_URL. No login, server state or external requests.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const origin = new URL(process.env.BASE_URL || 'http://127.0.0.1:8765').origin;
const base = origin + '/ege-profil/';
const out = process.env.ARTIFACT_DIR;
if (out) fs.mkdirSync(out,{recursive:true});

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const errors = [];
    const page = await browser.newPage({viewport:{width:390,height:700},reducedMotion:'reduce'});
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    page.on('pageerror', e => errors.push(e.message));
    const el = s => page.locator(s);
    const shot = name => out && page.screenshot({path:path.join(out,name + '.png')});
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    assert(await fits());
    assert.equal(await el('.number-plan').count(),19);
    const data = JSON.parse(await el('script[type="application/ld+json"]').first().textContent());
    assert.equal(data['@graph'].find(x => x['@type'] === 'Course').hasPart.length,19);
    assert.equal(await el('.profile-numbers a:visible').count(),19);
    await shot('map-mobile');
    await el('[data-guide=help]').click();
    await el('#guide-help summary').nth(1).click();
    assert(await el('#guide-help a[href="/exam-lab/profile13.html"]').isVisible());
    await el('#study-teacher').click();
    assert.equal(await el('.profile-numbers a[href*="clean=1"]:visible').count(),19);
    await el('#study-self').click();
    await el('[data-guide=plan]').click();
    await el('.profile-numbers a').nth(17).press('Enter');
    await page.waitForURL(base+'#number-18');
    assert.equal(page.url(), base+'#number-18');
    await el('#level:visible').waitFor();
    await el('#level-graph').scrollIntoViewIfNeeded();
    assert(await fits());
    for (const [b,n] of [[-1,0],[0,2],[0.5,4],[4.5,4],[5,3],[5.5,2],[8,2]]) {
      await el('#level').fill(String(b));
      assert.equal(await el('#level-points circle').count(),n);
      assert((await el('#level-count').innerText()).includes(String(n)));
      if (b===5 || b===4.5) await shot('parameter-'+n);
    }
    // Translation rehearsal during the same attempt, with the explanation open.
    await page.setViewportSize({width:320,height:700});
    await el('#level').fill('5');
    await el('[data-level-text=reasonTitle]').click();
    const snapshot = () => page.evaluate(() => ({
      level: document.getElementById('level').value,
      points: document.getElementById('level-points').innerHTML,
      hint: document.querySelector('[data-level-text=reasonTitle]').parentElement.open
    }));
    const beforeSwap = await snapshot();
    assert(beforeSwap.hint);
    const swap = values => page.evaluate(values => {
      const original = {};
      for (const [key, text] of Object.entries(values)) {
        const node = document.querySelector('[data-level-text="' + key + '"]');
        const attr = {result:'data-template',graph:'aria-label'}[key];
        original[key] = attr ? node.getAttribute(attr) : node.textContent;
        if (attr) node.setAttribute(attr,text);
        else node.textContent = text;
      }
      document.getElementById('level').dispatchEvent(new Event('input'));
      return original;
    }, values);
    const ru = await swap({result:'{count} different intersections when the horizontal line has height {height}.',
      height:'Move the line to choose a new height for the next observation ',
      graph:'Absolute value of the quadratic function and the horizontal line',
      reasonTitle:'Explain why two of the intersections have come together.'});
    assert.equal(await el('#level-count').innerText(),'3 different intersections when the horizontal line has height 5.');
    assert(await fits());
    assert.deepEqual(await snapshot(), beforeSwap);
    await swap(ru);
    assert.deepEqual(await snapshot(), beforeSwap);
    assert.equal(await el('#level-count').innerText(),'Различных корней — 3.');
    await page.setViewportSize({width:390,height:700});
    const select = el('#number-18 select');
    await select.selectOption('repeat');
    const dates = await el('#due-numbers a').innerText();
    for (const days of [2,7]) {
      const day = await page.evaluate(days=>{
        const d=new Date(); d.setDate(d.getDate()+days);
        return d.toLocaleDateString('ru-RU',{day:'numeric', month:'long'});
      }, days);
      assert(dates.includes(day), dates);
    }
    await page.reload();
    assert.equal(await select.inputValue(),'repeat');
    assert.equal(await el('#due-numbers a').innerText(),dates);
    assert.match(await el('#plan-totals').innerText(),/4 из 32/);
    assert.equal(await el('.profile-numbers a').nth(17).getAttribute('data-mark'),'repeat');
    await select.selectOption('');
    assert.equal(await el('#due-numbers a').count(),0);
    assert(await el('#plan-totals').isHidden());
    await page.goto(base+'#number-17');
    assert(await el('#trapezoid-demo[open]').isVisible());
    for (const offset of [1, 3, 5]) {
      await el('#shift-distance').fill(String(offset));
      const left = 32 + offset * 18;
      assert.equal(await el('#shift-top').getAttribute('transform'),'translate(' + left + ' 0)');
      assert.equal(await el('#shift-outline').getAttribute('d'),'M32 105L' + left + ' 33h108L248 105Z');
      assert.equal(await el('#shift-result').innerText(),'Сдвиг ' + offset + '. Площадь 36.');
      assert(await fits());
    }
    await el('#shift-result').evaluate(out => out.dataset.format = 'Area {area} at horizontal offset {x}.');
    await el('#shift-distance').fill('3');
    assert.equal(await el('#shift-result').innerText(),'Area 36 at horizontal offset 3.');
    await el('#shift-graph').scrollIntoViewIfNeeded();
    await shot('trapezoid');
    await page.goto(base+'?c=private-example');
    for (let n = 1; n <= 19; n++) {
      const share = el('#number-' + n + ' .plan-share');
      await share.evaluate(button => button.click());
      const part = n <= 12 ? 'start' : 'part-two';
      assert.equal(await el('.mx-issue [readonly]').inputValue(),base + part + '/index.html?wl=1#fipi/2027/' + n);
      assert.equal(await el('.mx-issue .mx-send a').getAttribute('href'),await el('.mx-issue [readonly]').inputValue());
      await page.keyboard.press('Escape');
      await el('.mx-issue').waitFor({state:'detached'});
    }
    await page.goto(base);
    await el('#study-area').selectOption('1');
    await el('[data-guide=plan]').click();
    await el('.profile-numbers a').first().click();
    assert(await el('#number-1 .number-plan[open]').isVisible());
    await el('#number-1 a[href*="umnozhenie-stolbikom"]').click();
    await page.waitForLoadState('domcontentloaded');
    assert.equal(await el('#back').evaluate(a=>a.href),base+'#number-1');
    await el('#back').click();
    await page.waitForURL(base+'#number-1');
    await page.goto(base+'?teacher=1');
    await el('#study-self').click();
    assert.equal(await el('.profile-numbers a[href*="clean=1"]').count(),0);
    await page.setViewportSize({width:1280,height:850});
    await shot('map-desktop');
    await page.goto(base+'?mode=class#number-1');
    await el('#number-1 a[href*="umnozhenie-stolbikom"]').click();
    await el('.mx-classbar').waitFor();
    assert.equal(await el('#back').evaluate(a=>a.href),base+'?wl=1#number-1');
    await el('[data-view-mode=class] #back').click();
    await page.waitForURL(base+'?wl=1#number-1');
    assert.equal(await el('a[href="/"]:visible, a[href^="/lessons/"]:visible, .profile-role:visible').count(),0);
    await page.addInitScript(() => {
      for (const k of ['localStorage','sessionStorage']) Object.defineProperty(window,k,{get(){throw new Error('storage blocked')}});
    });
    await page.goto(base+'?wl=1#number-19');
    await page.reload();
    await el('#number-19 select').selectOption('repeat');
    assert.match(await el('#number-19 .plan-log p').textContent(),/недоступно/);
    assert.equal(await el('#due-numbers a').count(),1);
    assert.deepEqual(errors, []);
    const plain = await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:568}});
    await plain.goto(base);
    assert.equal(await plain.locator('.number-plan summary:visible').count(),19);
    assert.equal(await plain.locator('.profile-numbers a:visible').count(),19);
    assert(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log('CLASS_PROFILE_OK');
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
