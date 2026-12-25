'use strict';
// Run with Playwright and Chromium. Every navigation and asset comes from the checkout.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const trainers = [
  'ege-informatics-19-21-yandex', 'ege-informatics-task15-logic-operations-mini',
  'logarithm-radar-basic', 'python-for-nested-if-trainer',
  'turing-trainer-modular-checked', 'turing-trainer-student'
];
const urls = ['/school/nikolsky10/', ...trainers.map(name => '/trainers/' + name + '.html')];
const widths = [320, 390, 1280];

async function layout(page, step) {
  const issues = await page.evaluate(() => {
    const found = [];
    const size = document.documentElement.clientWidth;
    if (size !== innerWidth || document.documentElement.scrollWidth > size || scrollX !== 0) {
      found.push('document ' + document.documentElement.scrollWidth + ' / ' + size);
    }
    const selector = [
      'button', 'input', 'textarea', 'select', 'main.main', 'aside.sidebar', '.method-panel',
      '.library-card', '.lawCard', '.taskgrid', '.taskfig svg', '.formulaBox', '.venn', '.stats', '.stat'
    ].join(',');
    for (const element of document.querySelectorAll(selector)) {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height || getComputedStyle(element).visibility === 'hidden') continue;
      const name = element.id || element.className || element.tagName;
      if (rect.left < -0.5 || rect.right > size + 0.5) found.push(name + ' outside viewport');
      if (element.scrollWidth > element.clientWidth + 1 && !element.matches('input,textarea,select')) {
        found.push(name + ' content wider than container');
      }
    }
    return found;
  });
  assert.deepEqual(issues, [], step);
}

async function checkScroll(page, selector) {
  const measurements = await page.locator(selector).first().evaluate(element => {
    const extra = element.scrollWidth - element.clientWidth;
    element.scrollLeft = extra;
    const scrolled = element.scrollLeft;
    element.scrollLeft = 0;
    return { extra, scrolled, overflow: getComputedStyle(element).overflowX };
  });
  if (page.viewportSize().width === 320) assert.ok(measurements.extra > 0, selector);
  if (measurements.extra > 0) {
    assert.match(measurements.overflow, /^(auto|scroll)$/);
    assert.ok(measurements.scrolled >= measurements.extra - 1, selector + ' cannot reach last column');
  }
}

async function exercise(page, url) {
  const visit = async selector => {
    await page.locator(selector).first().click();
    await layout(page, selector);
  };
  if (url.startsWith('/school/')) {
    const number = page.locator('#exercise-number');
    await number.fill('1.17');
    await number.press('Enter');
    await page.locator('#number-result h3').waitFor();
    assert.match(await page.locator('#number-result h3').innerText(), /1\.17/);
    await layout(page, 'textbook lookup');
  } else if (url.includes('19-21-yandex')) {
    assert.equal(await page.locator('.task').count(), 240);
    const wide = await page.locator('h3, p').evaluateAll(nodes =>
      nodes.filter(node => node.scrollWidth > node.clientWidth + 1).length);
    assert.equal(wide, 0, 'long task identifiers and links');
  } else if (url.includes('logic-operations')) {
    await visit('.lawListBtn[data-law-idx="1"]');
    const modes = await page.locator('button[data-mode]').evaluateAll(nodes => nodes.map(n => n.dataset.mode));
    assert.ok(modes.includes('practice') && modes.includes('quiz'));
    for (const mode of modes) {
      const selector = 'button[data-mode="' + mode + '"]';
      await visit(selector);
      assert.equal(await page.locator(selector).getAttribute('aria-selected'), 'true');
    }
  } else if (url.includes('logarithm')) {
    await visit('#trainBtn');
    assert.ok(await page.locator('#trainBtn.on').isVisible());
    await visit('.taskBtn:last-child');
    await visit('#learnBtn');
  } else if (url.includes('python')) {
    const title = await page.locator('#taskTitle').innerText();
    await visit('#next');
    assert.notEqual(await page.locator('#taskTitle').innerText(), title);
    await visit('#showSolution');
    assert.match(await page.locator('.code').innerText(), /for /);
  } else {
    assert.ok(url.includes('turing-trainer-'));
    const student = url.includes('-student.');
    if (!student) await visit('button[data-tab="right-tail"]');
    await checkScroll(page, '.program-table-wrap:visible');
    await page.locator('#guide-next').press('Enter');
    assert.match(await page.locator('#guide-nav .active').innerText(), /^2\./);
    await layout(page, 'guide step 2');
    if (!student) {
      for (const tab of ['left-prefix', 'binary', 'universal', 'library']) {
        await visit('button[data-tab="' + tab + '"]');
        assert.ok(await page.locator('#panel-' + tab).isVisible());
      }
      await visit('#panel-library .library-card');
      assert.ok(await page.locator('#lib-detail-meta').isVisible());
    }
  }
}

async function check(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 720 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const request = route.request(), target = new URL(request.url());
    if (target.origin !== origin || request.method() !== 'GET') return route.abort();
    const file = path.resolve(root, '.' + decodeURIComponent(target.pathname),
      target.pathname.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      if (['document', 'stylesheet', 'script'].includes(request.resourceType())) errors.push(target.pathname);
      return route.fulfill({ status: 404, body: '' });
    }
    return route.fulfill({ path: file });
  });
  try {
    await page.goto(origin + url, { waitUntil: 'load' });
    await layout(page, 'initial');
    await exercise(page, url);
    assert.deepEqual(errors, [], 'load or script errors');
  } catch (error) {
    throw new Error(url + ' at ' + width + 'px: ' + error.message, { cause: error });
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    for (const url of urls) await Promise.all(widths.map(width => check(browser, url, width)));
    console.log('TRAINER_NARROW_WIDTH_OK', urls.length, 'pages at', widths.join('/'));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
