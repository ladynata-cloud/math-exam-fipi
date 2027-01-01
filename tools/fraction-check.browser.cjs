'use strict';
// Load the exact site documents, scripts and styles locally. No analytics or outbound requests.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium, firefox, webkit } = require('playwright');
const { bank } = require('../route/fractions/check/check.js');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const base = origin + '/route/fractions/';
const url = base + 'check/';
const evidence = process.env.ARTIFACT_DIR;
const engine = process.argv[2] || 'chromium';
const normalize = (s) => s.replaceAll(' ', ' ');
const read = async (p, selector) =>
  p.locator(selector).evaluate((el) => {
    const copy = el.cloneNode(true);
    for (const node of copy.querySelectorAll('.fraction'))
      node.textContent = node.getAttribute('aria-label').replace(/Дробь (\d+) на (\d+)/, '$1/$2');
    return copy.textContent;
  });
async function verify(browser, width, height, seed, deep) {
  const touch = width === 320;
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch && engine !== 'firefox',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const errors = [],
    requests = [];
  await ctx.addInitScript((seed) => {
    for (const name of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, name, {
        get() {
          throw new Error('Storage blocked');
        },
      });
    // Complementary draws exercise both stories in every pair.
    const original = Math.random;
    Math.random = () => (document.currentScript?.src.endsWith('/check.js') ? seed : original());
  }, seed);
  await ctx.route('**/*', async (r) => {
    const req = r.request(),
      u = new URL(req.url());
    const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
    requests.push(req.url());
    if (
      req.method() !== 'GET' ||
      u.origin !== origin ||
      req.postData() !== null ||
      req.url().includes('TEST_NOTE') ||
      !file.startsWith(root + path.sep) ||
      !fs.statSync(file, { throwIfNoEntry: false })?.isFile()
    ) {
      errors.push(req.method() + ' ' + u.href);
      return r.abort();
    }
    return r.fulfill({ path: file });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(9000);
  const el = (s) => page.locator(s);
  const act = (s) => (touch ? el(s).tap() : el(s).press('Enter'));
  async function shot(name) {
    if (!evidence || engine !== 'chromium') return;
    fs.mkdirSync(evidence, { recursive: true });
    await page.screenshot({ path: path.join(evidence, name + '-' + width + '.png'), fullPage: true });
  }
  const fits = async () =>
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      width + 'px ' + page.url(),
    );
  const choose = async (op) => {
    if (touch) await el('.options label').nth(op).tap();
    else await el('#op' + op).press('Space');
  };
  try {
    await page.goto(url);
    await el('#current').waitFor();
    await el('header #maxexam-public-assistant .launcher').waitFor();
    await el('body > #atlas-tools').waitFor({ state: 'attached' });
    assert(
      await page.evaluate(
        () =>
          document.querySelector('main').compareDocumentPosition(document.querySelector('#atlas-tools')) &
          4,
      ),
    );
    assert.equal(await el('link[rel=canonical]').getAttribute('href'), url);
    assert.equal(await el('.resources a[href="worksheets.pdf"]').count(), 1);
    assert.equal(await el('input:checked').count(), 0);
    await shot('start');
    await fits();
    await act('#help');
    await el('dialog[open]').waitFor();
    await act('dialog button');
    if (!deep) return;
    await act('#save');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'op0');
    for (const [n, d] of [
      ['', ''],
      ['3', '0'],
      ['3x', '7'],
      ['2', '4/5'],
      ['', '4'],
      ['1', '0000000'],
    ]) {
      const messages = [];
      for (const op of [0, 1]) {
        await choose(op);
        await el('#num').fill(n);
        await el('#den').fill(d);
        await act('#save');
        messages.push(await el('#error').innerText());
        assert.equal(await el('.equation,.review,.twist').count(), 0);
      }
      assert(messages[0]);
      assert.equal(messages[0], messages[1]);
    }
    await el('#num').fill('');
    await el('#num').pressSequentially('99/11/18');
    await act('#save');
    assert.equal(await el('#num').inputValue(), '99');
    assert(await el('#error').innerText());
    await el('#num').fill('2/3');
    await act('.details summary');
    await el('#why').fill('TEST_NOTE <b>запись</b> & □');
    await act('#save');
    await act('#back');
    assert.equal(await el('#num').inputValue(), '2');
    assert.match(await el('#why').inputValue(), /TEST_NOTE/);
    const before = requests.length;
    const entries = [];
    for (let i = 0; i < 7; i++) {
      const story = normalize(await read(page, 'p.story:not(.ask)'));
      const j = bank.findIndex((pair) => pair.some((t) => t.story === story));
      assert(j >= 0, story);
      const op = bank[j].findIndex((t) => t.story === story),
        p = bank[j][op];
      entries.push({ j, op });
      assert.equal(normalize(await el('.ask').innerText()), p.question);
      assert.equal(j === 6, i === 6);
      assert.equal(await el('.equation,.review,.twist').count(), 0);
      await fits();
      await choose(op);
      await el('#num').fill(2 * p.n + '/' + 2 * p.d);
      if (i === 0) {
        await act('.details summary');
        await shot('choice');
      }
      await el('#den').press('Enter');
    }
    assert.equal(new Set(entries.map((t) => t.j)).size, 7);
    assert.deepEqual(await el('.score b').allTextContents(), ['6 из 6', '6 из 6', '0']);
    assert.equal(await el('.review .note b').count(), 0);
    assert.match(await el('.review .note').textContent(), /TEST_NOTE/);
    assert.equal(
      await el('.review > summary span')
        .allInnerTexts()
        .then((a) => a.filter((s) => s === 'Действие и ответ верны').length),
      7,
    );
    await fits();
    for (const [i, { j, op }] of entries.entries()) {
      const block = el('.review').nth(i);
      if (i < 6) await block.locator('summary').first().press('Enter');
      if (i === 0) assert.match(await block.locator('.note').innerText(), /TEST_NOTE/);
      const twist = block.locator('.twist');
      await twist.locator('summary').press('Enter');
      assert.equal(await twist.locator('.try').innerText(), '');
      const other = bank[j][1 - op];
      const revised = await read(page, '.review:nth-of-type(' + (i + 1) + ') .twist .revised');
      assert.equal(normalize(revised), other.story + ' ' + other.question);
      for (const v of [op, 1 - op]) {
        const button = twist.locator('button').nth(v);
        await button.press('Enter');
        assert.match(await twist.locator('.try').textContent(), v === op ? /^Этот знак/ : /^Верно/);
        assert(await button.evaluate((b) => b === document.activeElement));
        assert(
          await twist.locator('.response').evaluate((e) => {
            const r = e.getBoundingClientRect();
            return r.top >= -1 && r.bottom <= innerHeight + 1;
          }),
          'Отклик вне экрана ' + other.title,
        );
      }
      assert.equal(
        normalize(await read(page, '.review:nth-of-type(' + (i + 1) + ') .twist strong')),
        bank[j][1 - op].middle,
      );
      await fits();
      if (j === 0 && i !== 0) await shot('compare');
      if (i < 6) await block.locator('summary').first().press('Enter');
    }
    assert.equal(before, requests.length);
    assert.equal(page.url(), url);
    if (engine === 'chromium') {
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '10mm', bottom: '10mm', left: '12mm', right: '12mm' },
      });
      assert(pdf.length > 10000);
      if (evidence) fs.writeFileSync(path.join(evidence, 'review-' + width + '.pdf'), pdf);
    }
    page.once('dialog', (d) => d.accept());
    await act('#again');
    await el('#num').waitFor();
    assert.equal(await el('#num').inputValue(), '');
    assert.equal(await el('#why').inputValue(), '');
    for (let i = 0; i < 7; i++) {
      if (i > 1) {
        await act('#skip');
        continue;
      }
      const story = normalize(await read(page, 'p.story:not(.ask)'));
      const pair = bank.find((pair) => pair.some((t) => t.story === story));
      const op = pair.findIndex((t) => t.story === story),
        p = pair[op];
      await choose(i ? op : 1 - op);
      await el('#num').fill(p.n + i + '/' + p.d);
      await act('#save');
    }
    assert.deepEqual(await el('.score b').allTextContents(), ['1 из 6', '0 из 6', '4']);
    assert.match(await el('.review > summary').first().innerText(), /Число совпало/);
    assert.match(await el('.review').first().innerText(), /равенство с окошком/);
    await shot('error');
    await act('.resources a[href="/route/fractions/change/"]');
    await el('#experiment').waitFor();
    await act('.below a[href="/route/fractions/check/"]');
    await el('#num').waitFor();
    await act('.resources a[href="/route/fractions/"]');
    await act('.practice-links a[href="/route/fractions/check/"]');
    await el('#num').waitFor();
    await el('#num').fill('8');
    await page.reload();
    assert.equal(await el('#num').inputValue(), '');
    return entries;
  } finally {
    await ctx.close();
    assert.deepEqual(errors, []);
  }
}
async function verifyStoredAttempt(browser) {
  const ctx=await browser.newContext({viewport:{width:390,height:840},serviceWorkers:'block'});
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url());
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return r.abort();
    return r.fulfill({path:file});
  });
  const p=await ctx.newPage();
  try {
    await p.goto(url);
    const story=await p.locator('p.story:not(.ask)').innerText();
    await p.locator('.options label').first().click();
    await p.locator('#num').fill('3');await p.locator('#den').fill('7');
    await p.locator('details:has(#why) > summary').click();
    await p.locator('#why').fill('TEST_NOTE_DO_NOT_STORE');
    await p.reload();
    assert.equal(await p.locator('p.story:not(.ask)').innerText(),story);
    assert.equal(await p.locator('input[type=radio]:checked').count(),1);
    assert.equal(await p.locator('#num').inputValue(),'3');
    assert.equal(await p.locator('#den').inputValue(),'7');
    assert.equal(await p.locator('#why').inputValue(),'');
    assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(sessionStorage)),/TEST_NOTE_DO_NOT_STORE/);
    await p.locator('#save').click();
    const next=await p.locator('p.story:not(.ask)').innerText();
    await p.reload();assert.equal(await p.locator('p.story:not(.ask)').innerText(),next);
    await p.locator('#back').click();assert.equal(await p.locator('#num').inputValue(),'3');
  } finally {await ctx.close();}
}
(async () => {
  const browser = await { chromium, firefox, webkit }[engine].launch({
    executablePath: process.env.BROWSER_EXECUTABLE_PATH,
  });
  try {
    await verifyStoredAttempt(browser);
    const seen = new Set();
    for (const [w, h, seed, deep] of [
      [320, 640, 0.001, true],
      [360, 740, 0.4, false],
      [768, 865, 0.5, false],
      [1280, 900, 0.999, true],
    ]) {
      const items = await verify(browser, w, h, seed, deep);
      if (items) for (const { j, op } of items) seen.add(j + '_' + op);
      console.log('PASS', engine, w);
    }
    assert.equal(seen.size, 14);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
