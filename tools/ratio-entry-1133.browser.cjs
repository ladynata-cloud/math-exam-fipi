// Serve the site at http://127.0.0.1:8185, then run this file with Node and Playwright.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const origin = process.env.MATHEXAM_ORIGIN || 'http://127.0.0.1:8185';
const worksheet = '/pedagogam/raboty/arith-fraction-add-subtract/';
const fractions = '/topics/obyknovennye-drobi/';
const percent = '/topics/procenty/';
const routes = [
  ['/school/peterson6/topics/zadachi-na-procenty/', [[15, 36], [36, 144]], /сотых/],
  ['/ege-baza/topics/izmenenie-tseny-procenty/', [[1000, 960], [2000, 1980]], /новой цены/],
];

async function enter(field, value) {
  await field.fill(String(value));
  await field.press('Enter');
}

async function check(browser, width, javaScriptEnabled) {
  const page = await browser.newPage({ viewport: { width, height: 640 }, javaScriptEnabled });
  page.setDefaultTimeout(6500);
  const find = selector => page.locator(selector);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  const fits = async () => assert(await page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth + 1), page.url());
  async function follow(link, path) {
    const box = await link.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= 640, 'First screen ' + path);
    await link.focus();
    await link.press('Enter');
    await page.waitForURL(origin + path);
    await page.waitForLoadState();
    await fits();
  }
  async function reveal(details, answer) {
    const content = details.locator('p').first();
    assert(!await content.isVisible());
    await details.locator('summary').press('Enter');
    assert(await content.isVisible());
    assert.match(await content.innerText(), answer);
    await fits();
  }
  const action = id => find('.me-live [data-action="' + id + '"]');
  const feedback = () => find('.me-live-answer').innerText();
  const fallback = find('.me-live-fallback details');
  await page.goto(origin + worksheet);
  await fits();
  const pdf = find('button[data-numbered-source$=".pdf"]');
  assert.deepEqual(await pdf.evaluateAll(nodes => nodes.map(n => n.dataset.numberedRole)),
    ['student', 'teacher', 'student', 'teacher']);
  assert.equal(await find('a[href$=".pdf"],a[href$=".zip"]').count(), 0);
  assert.equal(await find('#practice a[href="' + fractions + '#addition"]').count(), 1);
  for (const button of await pdf.all()) assert.equal(await button.isEnabled(), javaScriptEnabled);
  await follow(find('.jump-links a[href*="#fraction-practice"]'), fractions + '#fraction-practice');
  // Check the actual destination before any interaction can scroll it into view.
  const card = find('#fraction-practice');
  for (let i = 0; i < 40; i++) {
    const { y } = await card.boundingBox();
    if (y >= 0 && y < 80) break;
    await page.waitForTimeout(50);
  }
  const { y } = await card.boundingBox();
  assert(y >= 0 && y < 80, 'strips near top, y=' + y);
  if (javaScriptEnabled) {
    assert(!await fallback.isVisible());
    await action('den-5').click();
    assert.match(await feedback(), /делиться и на 2, и на 3/);
    await action('den-12').click();
    assert.match(await feedback(), /не самое маленькое/);
    for (const [d, a, b] of [[6, 3, 2], [12, 3, 2], [12, 8, 3]]) {
      await action('den-' + d).click();
      await find('[data-first]').fill(String(a));
      await enter(find('[data-second]'), b);
      await enter(find('[data-sum]'), a + b + 1);
      assert.match(await feedback(), /Сложи/);
      await enter(find('[data-sum]'), a + b);
      assert.match(await feedback(), /Верно/);
      await action('next').press('Enter');
      assert.doesNotMatch(await find('#me-live-heading').innerText(), /половину/);
      await fits();
    }
  } else await reveal(fallback, /5 шестых/);

  await page.goto(origin + fractions);
  await follow(find('.first-practice a[href="#subtraction"]'), fractions + '#subtraction');
  const steps = find('.fraction-check');
  await reveal(steps.first(), /шестёрками/);
  await reveal(steps.last(), /7\/12/);
  await page.goto(origin + percent);
  if (javaScriptEnabled) {
    assert(!await fallback.isVisible());
    const slider = find('.me-live input[type=range]');
    for (const [rate, discount, price] of [[25, 500, 1500], [15, 120, 680], [40, 600, 900]]) {
      await slider.fill(String(rate));
      assert.equal(await find('.me-live .discount').count(), rate);
      await action('target').click();
      await enter(find('.me-live [data-answer]'), discount);
      assert.match(await feedback(), /скидку, а не новую цену/);
      await enter(find('.me-live [data-answer]'), price);
      assert.match(await feedback(), /Верно/);
      await action('next').press('Enter');
      assert.doesNotMatch(await find('#me-live-heading').innerText(), /25%/);
      await fits();
    }
  } else await reveal(fallback, /1 500/);

  for (const [path, attempts, hint] of routes) {
    await page.goto(origin + percent);
    await follow(find('.first-practice a[href="' + path + '"]'), path);
    const forms = find('[data-ce-quiz]');
    assert.equal(await forms.count(), 2);
    for (const [i, [wrong, right]] of attempts.entries()) {
      const form = forms.nth(i);
      assert(await form.locator('label').isVisible());
      if (!javaScriptEnabled) continue;
      await enter(form.locator('input'), wrong);
      const result = form.locator('[role=status]');
      assert.match(await result.innerText(), i ? /исправить/ : hint);
      await enter(form.locator('input'), right);
      assert.match(await result.innerText(), /^Верн/);
      await fits();
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', width, { javaScriptEnabled });
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    for (const width of [320, 390, 1280]) {
      for (const js of [true, false]) await check(browser, width, js);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
