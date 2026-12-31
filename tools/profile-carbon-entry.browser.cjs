'use strict';
// PROFILE_ENTRY_LIVE=1 checks the public, read-only entrance after deployment.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const live = process.env.PROFILE_ENTRY_LIVE === '1';
const entry = origin + '/ege-profil/';

async function route(r) {
  const url = new URL(r.request().url());
  if (url.origin !== origin || r.request().method() !== 'GET') return r.abort();
  if (live) return r.continue();
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return r.fulfill({status:404});
  return r.fulfill({path:file});
}

async function check(browser, width, height, javaScriptEnabled = true) {
  const page = await browser.newPage({viewport:{width, height}, reducedMotion:'reduce', javaScriptEnabled});
  await page.route('**/*', route);
  await page.goto(entry);
  await page.evaluate(() => document.fonts.ready);
  const shell = page.locator('.profile-shell');
  for (const href of ['/', '/oge/', '/ege-baza/']) {
    assert(await shell.locator('a[href="' + href + '"]').isVisible(), href);
  }
  assert(await shell.locator('[aria-current="page"]').isVisible());
  assert(await page.locator('a[href="exam/full-exam.html?edition=2027"]').isVisible());
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width);

  const numbers = page.locator('nav.profile-numbers a');
  const items = await numbers.evaluateAll(links => links.map(a => {
    const b = a.getBoundingClientRect();
    return {
      number:a.innerText.trim(), label:a.getAttribute('aria-label'),
      reachable:b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight &&
        b.width >= 40 && b.height >= 44 && a.contains(document.elementFromPoint(b.x+b.width/2, b.y+b.height/2))
    };
  }));
  assert.equal(items.length, 19);
  assert.equal(new Set(items.map(i => i.label)).size, 19);
  items.forEach(({number, label, reachable}, i) => {
    assert.equal(number, String(i+1));
    assert.match(label, /[а-яё]/i, 'missing topic for ' + number);
    assert(reachable, 'unreachable №' + number + ' at ' + width + '×' + height);
  });
  const links = () => numbers.evaluateAll(all => all.map(a => a.href));
  // The short route to №16 goes directly to written work, unlike the preparation card.
  const targets = items.map(({number}) => entry + (Number(number) <= 12 ? 'start' : 'part-two') +
    '/index.html#fipi/2027/' + number);
  assert.deepEqual(await links(), targets);
  if (javaScriptEnabled) {
    await numbers.nth(12).focus();
    assert.match(await numbers.nth(12).evaluate(a => getComputedStyle(a, '::after').content), /№13.*Уравнения/);
    const teacher = page.locator('#teacher-kit'), student = page.locator('#student-kit');
    await page.locator('#study-teacher').click();
    assert(await teacher.isVisible() && await student.isHidden());
    assert.deepEqual(await links(), targets.map(url => url.replace('#', '?clean=1#')));
    await page.locator('#study-self').click();
    assert(await student.isVisible() && await teacher.isHidden());
    assert.deepEqual(await links(), targets);
    if (width === 320) {
      await page.locator('.profile-skip').press('Enter');
      assert(await page.locator('#course-catalog').evaluate(el => el === document.activeElement));
    }
    if (width === 390) {
      await numbers.nth(15).click();
      await page.waitForURL(targets[15]);
      await page.getByRole('heading', {name:'Остаток уменьшается равными долями'}).waitFor();
    }
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const size of [[320,568], [320,740], [390,820], [1366,850], [320,740,false]]) await check(browser, ...size);
    console.log('PROFILE_CARBON_ENTRY_OK', live ? 'live' : 'local');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
