'use strict';
// Run against a static checkout, e.g. python3 -m http.server 8765 --bind 127.0.0.1
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = new URL(process.env.BASE_URL || 'http://127.0.0.1:8765').origin;
const teacher = origin + '/pedagogam/';
const counting = '/likbez/rentgen-scheta.html';
const signs = '/trainers/oge-basics/negative-add-subtract.html';
const map = '/trainers/oge-1-5-trainers/practice-1-5-map.html';
const recon = '/ege-profil/trainers/part2-recon.html';
const out = process.env.ARTIFACT_DIR;

async function fit(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
}
async function classroom(page, assignedTopic) {
  await page.locator('html[data-view-mode="class"] .mx-classbar').waitFor();
  await fit(page);
  // This also checks links in the book and school navigation shadow roots.
  const links = await page.locator('a[href]:visible').evaluateAll(nodes => nodes.map(node => node.href));
  for (const link of links) {
    const url = new URL(link);
    assert.equal(url.origin, origin);
    assert.ok(url.searchParams.get('wl') === '1' || ['projector','class'].includes(url.searchParams.get('mode')), link);
    // This lesson links to its own practice section within the OGE catalogue.
    if (assignedTopic === '/oge/geometry/task-15-external-angle.html') {
      assert.equal(url.href, origin + assignedTopic + '?wl=1#practiceSection');
      assert.equal(await page.locator('#practiceSection').count(),1);
      continue;
    }
    assert.doesNotMatch(url.pathname, /^\/(?:$|lessons\/|pedagogam\/|books\/|oge\/|learning\/)/);
  }
  assert.equal(await page.locator('[data-class-share]:visible, #maxexam-public-assistant .launcher:visible').count(), 0);
}
async function check(browser) {
  const errors = [];
  const context = await browser.newContext({viewport:{width:390,height:700}, reducedMotion:'reduce'});
  await context.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
  context.on('page', tab => tab.on('pageerror', e => errors.push(e.message)));
  const tab = await context.newPage();
  // Deliberately unavailable clipboard. The teacher must still be able to copy the selected URL.
  await tab.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await tab.goto(teacher + '?utm_source=diary');
  await tab.locator('a[href="#na-urok"]').click();
  for (const [grade,count] of [['5',1],['6',2],['7',2],['8',3],['9',3],['10-11',1],['',4]]) {
    const button = tab.locator('[data-lesson-grade="'+grade+'"]');
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await tab.locator('#na-urok article:visible').count(), count);
    await fit(tab);
  }
  const pupil = await context.newPage();
  for (const dest of [counting,signs,map,recon]) {
    const button = tab.locator('[data-class-share="'+dest+'"]');
    const row = tab.locator('#na-urok article').filter({has:button});
    assert.equal(await row.locator('h3 a').getAttribute('href'), dest);
    await button.click();
    const dialog = tab.locator('dialog.mx-issue[open]');
    const options = dialog.locator('input[type=checkbox]');
    const noHints = dest === signs || dest === recon;
    assert.equal(await options.isVisible(), noHints);
    if (noHints) await options.check();
    const url = origin + dest + '?mode=class' + (noHints ? '&hints=0' : '');
    assert.equal(await dialog.locator('.mx-send a').getAttribute('href'), url);
    assert.equal(await dialog.locator('input[readonly]').inputValue(), url);
    const screen = await dialog.locator('.mx-project').getAttribute('href');
    assert.equal(screen, url.replace('mode=class','mode=projector'));
    await dialog.locator('.mx-send button').click();
    assert.ok(await dialog.locator('input[readonly]').evaluate(el =>
      document.activeElement===el && el.selectionStart===0 && el.selectionEnd===el.value.length));
    await dialog.locator('.mx-expand').click();
    const qr = dialog.locator('.mx-code svg');
    await qr.waitFor();
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (out) await qr.screenshot({path:path.join(out,path.basename(dest,'.html')+'-qr.png')});
    await tab.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    assert.ok(await button.evaluate(el => el === document.activeElement));

    await pupil.goto(dest===counting ? screen : url);
    await classroom(pupil);
    if (dest===counting) {
      await pupil.locator('[data-mx=qr]').click();
      const dialog = pupil.locator('dialog.mx-qr-screen[open]');
      const qr = dialog.locator('.mx-code svg');
      await qr.waitFor();
      assert.ok((await qr.boundingBox()).width>=320);
      assert.equal(await dialog.locator('[data-link]').getAttribute('data-link'),url);
      await pupil.keyboard.press('Escape');
      await dialog.waitFor({state:'detached'});
      await pupil.locator('#begin').click();
      await pupil.locator('#pad').waitFor();
    } else if (dest===signs) {
      await pupil.locator('#checkAnswer input').fill('0');
      await pupil.locator('#checkNext').click();
      assert.equal(await pupil.locator('#hint1:visible, .bh-toggle:visible, #solutionBtn:visible').count(),0);
    } else if (dest===map) {
      assert.ok(await pupil.locator('a.card:visible').count()>=8);
      await pupil.locator('a[data-topic="practiceLandPlotsTrainer"]').click();
      await pupil.locator('.pv-check').first().waitFor();
      await classroom(pupil);
      await pupil.locator('a[href*="practice-1-5-map.html"]:visible').first().click();
      await pupil.waitForURL(u => u.pathname===map && u.searchParams.get('mode')==='class');
      await classroom(pupil);
    } else {
      for (const id of [14,17,19]) await pupil.locator('[data-bet="'+id+'"]').click();
      await pupil.locator('[data-action=begin]').click();
      await pupil.locator('[data-card]').first().waitFor();
      assert.equal(await pupil.locator('details[data-help]').count(),0);
    }
    await fit(pupil);
  }
  await pupil.goto(origin + counting + '?mode=class');
  await pupil.locator('html[data-view-mode="class"] #begin').waitFor();
  await pupil.goto(origin + counting);
  await pupil.locator('header.bar a[href="/"]').waitFor();
  assert.equal(await pupil.locator('.mx-classbar').count(),0);
  await tab.setViewportSize({width:1280,height:900});
  await fit(tab);
  assert.equal(await tab.locator('#na-urok [data-class-share]:visible').count(),4);
  await tab.setViewportSize({width:390,height:720});
  await tab.goto(teacher+'50-trenazherov/');
  const entries = tab.locator('a.topic');
  assert.equal(await entries.count(),50);
  await tab.fill('#practice-search','шины');
  assert.equal(await tab.locator('button[data-class-share]:visible').count(),1);
  await tab.fill('#practice-search','');
  const topics = await entries.evaluateAll(links => links.map(link => {
    const button = link.closest('li').querySelector('button[data-class-share]');
    return [link.pathname,button.dataset.classShare,button.hidden];
  }));
  for (const [topic,share,hidden] of topics) {
    assert.equal(topic,share);
    assert.equal(hidden,false);
    await pupil.goto(origin + share + '?wl=1');
    assert.equal(new URL(pupil.url()).pathname,topic);
    await classroom(pupil,topic);
  }
  await tab.goto(teacher+'raboty/');
  assert.equal(await tab.locator('.preview-button').count(),290);
  for (const kind of ['sr','kr']) {
    const button = tab.locator('[data-work-id*="arith-percent"] .preview-button').filter({hasText:'А4'});
    await button.evaluateAll((buttons, kind) => {
      const {works} = window.MathExamTeacherNumbering.registry;
      buttons.find(btn => {
        const work = works[btn.closest('[data-work-id]').dataset.workId];
        return work.bankId === 'arith-percent' && work.kind === kind;
      }).click();
    }, kind);
    const sheet = tab.locator('dialog.sheet-preview[open]');
    await sheet.locator('img.'+kind).evaluate(img=>img.decode());
    assert(await sheet.evaluate(dialog=>dialog.scrollWidth <= dialog.clientWidth+1));
    await sheet.locator('[data-class-share]').click();
    const link = tab.locator('.mx-issue .mx-send a');
    assert.equal(await link.getAttribute('href'),origin + '/trainers/oge-basics/percentages/percent-of-number-and-whole.html?mode=class');
    await tab.locator('.mx-download:visible').waitFor();
    assert.match(await tab.locator('.mx-download').getAttribute('href'),/^data:image\/svg\+xml/);
    await tab.keyboard.press('Escape');
    await tab.keyboard.press('Escape');
    await sheet.waitFor({state:'detached'});
  }
  assert.deepEqual(errors,[]);
  await context.close();

  const plain = await browser.newPage({javaScriptEnabled:false, viewport:{width:320,height:640}});
  await plain.route('**/*', r => new URL(r.request().url()).origin===origin ? r.continue() : r.abort());
  await plain.goto(teacher+'#na-urok');
  assert.equal(await plain.locator('#na-urok h3 a:visible').count(),5);
  assert.equal(await plain.locator('#na-urok button:visible').count(),0);
  await fit(plain);
  console.log('CLASSROOM_LINKS_OK');
}
(async() => {
  if (out) fs.mkdirSync(out,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode=1;});
