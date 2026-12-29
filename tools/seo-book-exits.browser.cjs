'use strict';
// Reproduce the 21 Dec 2026 static audit separately from the reader's actual
// clicks. Serve files from this checkout only. Never patch the protected book.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const prefix = '/book/oge/2026-10-31/v2/';
const targets = ['oge/', 'trainers/', 'trainers/oge-1-5-trainers/'];
const practical = targets[2] + 'practice-1-5-map.html';
const manifest = JSON.parse(fs.readFileSync(path.join(root, prefix, 'manifest.json')));
const cases = [];
for (const {path: name} of manifest.files) {
  if (!('/' + name).startsWith(prefix) || !name.endsWith('.html')) continue;
  const source = fs.readFileSync(path.join(root, name), 'utf8');
  for (const target of targets) {
    const count = source.split('href="' + origin + prefix + target + '"').length - 1;
    if (count) cases.push({source: origin + '/' + name.replace(/index\.html$/, ''), target, count});
  }
}
assert.deepEqual(targets.map(t => cases.filter(c => c.target === t).length), [16, 1, 1]);
assert.equal(new Set(cases.map(c => c.source)).size, 17);

async function run(browser, javaScriptEnabled) {
  const context = await browser.newContext({javaScriptEnabled, serviceWorkers: 'block'});
  try {
    const errors = [];
    await context.route('**/*', route => {
      const req = route.request();
      const url = new URL(req.url());
      const frozen = url.pathname.startsWith(prefix);
      // Only follow the exact public documents, including the real meta
      // refresh to the practical map. No third-party or live web requests.
      if (url.origin !== origin || (!frozen && ![...targets, practical].includes(url.pathname.slice(1)))) {
        if (req.isNavigationRequest()) errors.push(req.url());
        return route.abort();
      }
      const file = path.resolve(root, '.' + url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
        if (javaScriptEnabled || !req.isNavigationRequest()) errors.push(req.url());
        return route.fulfill({status: 404, body: 'Missing static file'});
      }
      return route.fulfill({path: file});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => { if (page.url().startsWith(origin + prefix)) errors.push(e.message); });
    let clicks = 0;
    for (const {source, target, count} of cases) {
      const href = origin + (javaScriptEnabled ? '/' : prefix) + target;
      for (let i = 0; i < count; ++i) {
        assert.equal((await page.goto(source)).status(), 200);
        if (source.endsWith('task-15-external-angle.html')) await page.locator('#settings > summary').click();
        const links = page.locator('a[href="' + href + '"]');
        assert.equal(await links.count(), count, source + ' -> ' + href);
        const link = links.nth(i);
        assert.equal((await link.getAttribute('data-book-exit')) !== null, javaScriptEnabled, source);
        const [response] = await Promise.all([page.waitForResponse(href), link.click()]);
        if (javaScriptEnabled) {
          assert.equal(response.status(), 200, href);
          const final = target === targets[2] ? origin + '/' + practical : href;
          await page.waitForURL(final);
          assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), final);
        } else {
          // Negative control for the frozen, unmodified Pages tree: the
          // directories do not contain a generated index in the archive.
          assert.equal(response.status(), 404, href);
        }
        clicks++;
      }
    }
    assert.deepEqual(errors, []);
    return clicks;
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const raw404 = await run(browser, false);
    const rendered200 = await run(browser, true);
    assert.equal(raw404, 19); // 18 pairs. One pair has two distinct anchors.
    assert.equal(rendered200, raw404);
    console.log(JSON.stringify({pairs: cases.length, raw404, rendered200}));
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
