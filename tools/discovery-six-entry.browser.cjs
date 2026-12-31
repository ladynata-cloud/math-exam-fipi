'use strict';
// node tools/discovery-six-entry.browser.cjs — all requests stay in the checkout.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const scenes = ['percent', 'pythagoras', 'graph', 'probability', 'derivative', 'section3d'];
const artifacts = process.env.ARTIFACT_DIR;

async function fits(view) {
  const overflow = await view.locator('html').evaluate(el => el.scrollWidth - innerWidth);
  assert(overflow <= 1, 'Horizontal overflow: ' + overflow + 'px');
}

async function checkMode(view, topic, mode) {
  const discovery = mode === 'discovery';
  await view.locator('#choose-' + mode + '[aria-pressed="true"]').waitFor();
  assert.equal(await view.locator('#stage').innerText(), discovery ? '1. Открытие' : '2. По шагам');
  const current = view.locator('#topics [aria-current="page"]');
  assert.equal(await current.evaluate(a => new URL(a.href).searchParams.get('topic')), topic);
  for (const id of ['discovery', 'practice']) {
    const button = view.locator('button#choose-' + id);
    assert(await button.isVisible() && (await button.innerText()).trim(), 'Visible mode: ' + id);
    assert.equal(await button.getAttribute('aria-pressed'), String(id === mode));
    assert.equal(await view.locator('#' + id).isVisible(), id === mode);
  }
  assert(await view.locator('#visual').isVisible());
  assert(await view.locator(discovery ? '#controls' : '#answer').isVisible());
  await fits(view);
}

async function checkDraft(view, topic) {
  const input = view.locator('#answer');
  const task = () => view.locator('#problem, #step-number, #question').allInnerTexts();
  const before = await task();
  assert(before.length === 3 && before.every(text => text.trim()));
  await input.fill('17,25');
  await view.locator('#choose-discovery').press('Space');
  await checkMode(view, topic, 'discovery');
  await view.locator('#choose-practice').press('Enter');
  await checkMode(view, topic, 'practice');
  assert(await input.evaluate(el=>{const rect=el.getBoundingClientRect();
    return document.activeElement===el && rect.top>=0 && rect.bottom<=innerHeight+1;
  }), 'Keyboard focus remains visible after returning');
  assert.deepEqual(await task(), before, 'Return to the same problem and step');
  assert.equal(await input.inputValue(), '17,25', 'Unsubmitted answer survives switching modes');
}

async function checkScene(page, scene, width) {
  const topic = scene === 'section3d' ? 'section' : scene;
  const cardURL = origin + '/?discovery=' + scene + '#school-discovery';
  const workshop = origin + '/trainers/discovery-workshop.html?topic=' + topic;
  const exploreURL = workshop + '&from=gallery';
  const practiceURL = workshop + '&start=practice';
  const card = page.locator('#mx-discover #' + scene);
  const explore = card.locator('a.mx-explore');
  const practice = card.locator('a.mx-practice');
  const activate = link => width === 390 ? link.tap() : link.press('Enter');
  const shot = async (name, target = page) => {
    if (artifacts) await target.screenshot({
      path: path.join(artifacts, topic + '-' + width + '-' + name + '.png'),
      animations: 'disabled', ...(target === page && name !== 'viewer' ? {fullPage: true} : {})
    });
  };
  await page.goto(cardURL);
  await card.waitFor();
  for (const [link, url] of [[explore, exploreURL], [practice, practiceURL]]) {
    assert(await link.isVisible() && (await link.innerText()).trim(), 'Visible link: ' + url);
    assert.equal(await link.evaluate(a => a.href), url);
  }
  await fits(page);
  await shot('card', card);
  await activate(explore);
  await page.waitForURL(exploreURL);
  await checkMode(page, topic, 'discovery');
  await shot('discovery');
  await page.locator('#choose-practice').press('Enter');
  await checkMode(page, topic, 'practice');
  await checkDraft(page, topic);
  const back = page.locator('header [data-mathexam-home-link]');
  assert.equal(await back.evaluate(a => a.href), cardURL);
  await activate(back);
  await page.waitForURL(cardURL);
  await card.waitFor();

  await activate(practice);
  const iframe = '#home-view-stage iframe';
  const view = page.frameLocator(iframe);
  await checkMode(view, topic, 'practice');
  assert.equal(await page.locator(iframe).evaluate(frame => frame.src), practiceURL);
  await fits(page);
  await shot('viewer');
  await checkDraft(view, topic);
  await activate(page.locator('#home-view-back'));
  await card.waitFor();
  assert(await page.locator(iframe).isHidden());
  assert.equal(page.context().pages().length, 1);

  await page.goto(practiceURL);
  await checkMode(page, topic, 'practice');
  assert(await page.locator('#choose-practice').evaluate(el=>{
    const rect=el.getBoundingClientRect();
    return document.activeElement===el && rect.top>=0 && rect.bottom<=innerHeight+1;
  }), 'A direct start keeps keyboard focus on screen without hiding the model');
  await shot('practice');
}

async function verify(browser, width, height) {
  const context = await browser.newContext({
    viewport: {width, height}, hasTouch: width < 760, reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  try {
    const errors = [];
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(root + path.sep) || !fs.statSync(file, {throwIfNoEntry: false})?.isFile()) {
        if (['script', 'stylesheet', 'document'].includes(route.request().resourceType())) errors.push(url.pathname);
        return route.abort();
      }
      return route.fulfill({path: file});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6500);
    page.on('pageerror', error => errors.push(error.message));
    for (const scene of scenes) {
      try {
        await checkScene(page, scene, width);
        assert.deepEqual(errors, []);
      } catch (error) {
        console.error(width, scene, page.url(), errors);
        throw error;
      }
    }
    console.log('PASS', width, 'px: six gallery returns, viewers, drafts and direct practice links');
  } finally { await context.close(); }
}

(async () => {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath});
  try {
    for (const [width, height] of [[320, 740], [360, 800], [390, 844], [1280, 900]]) await verify(browser, width, height);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
