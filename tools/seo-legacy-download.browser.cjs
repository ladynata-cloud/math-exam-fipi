'use strict';

// All six standalone downloads must work in an otherwise empty folder.
// Check ZIP contents separately so that a nearby asset cannot mask a defect.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const bank = require('../data/task14-progressions-2022-2025.json').tasks;
const slugs = [
  'bisector-trainer-v2', 'ege-profile-vectors-trainer', 'formuly-sokrashchennogo-umnozheniya',
  'mcko-linejka', 'teatr-formul-daily', 'task14-progressions-trainer'
];

async function checkProgressions(page) {
  assert.equal(bank.length, 44);
  assert.equal(new Set(bank.map(t => t.id)).size, 44);
  await page.locator('#chips .chip').first().waitFor();
  assert.equal(await page.locator('#taskText').textContent(), bank[0].text);
  await page.locator('#modeQuickBtn').click();
  let pictures = 0;
  for (const [i, task] of bank.entries()) {
    // Select the middle of each random bin. Use the real new-task handler.
    await page.evaluate(value => { Math.random = () => value; }, (i + 0.5) / bank.length);
    await page.locator('#newBtn').click();
    const label = 'Progression ' + task.id;
    assert.equal(await page.locator('#chips .chip').first().textContent(), '№ ' + task.id, label);
    assert.equal(await page.locator('#taskText').textContent(), task.text, label);
    const image = page.locator('#taskImg');
    assert.equal(await image.isVisible(), Boolean(task.image), label);
    if (task.image) {
      const actual = await image.evaluate(async el => {
        await el.decode();
        if (!el.naturalWidth || !el.naturalHeight) throw Error('Empty task illustration');
        return el.currentSrc;
      });
      const jpeg = fs.readFileSync(path.join(root, task.image)).toString('base64');
      assert(actual === 'data:image/jpeg;base64,' + jpeg, label + ': wrong illustration');
      pictures++;
    }
    const input = page.locator('#quickAnswer');
    const check = page.locator('#quickCheckBtn');
    assert.equal(await input.inputValue(), '', label);
    if (i === 0) {
      await input.fill(String(Number(task.answer.canonical) + 1));
      await check.click();
      await page.locator('#quickMsg.bad').waitFor();
    }
    await input.fill(String(task.answer.canonical));
    await check.click();
    assert.equal(await page.locator('#quickMsg').textContent(), '✅ Верно!', label);
    assert.equal(await page.locator('#quickCorrect').textContent(), '', label);
  }
  assert.equal(pictures, 6);
}

async function checkOne(browser, dir, slug) {
  const source = path.join(root, 'downloads/trainers', slug, slug + '.html');
  const archive = path.join(path.dirname(source), slug + '-package.zip');
  const target = path.join(dir, slug, slug + '.html');
  fs.mkdirSync(path.dirname(target));
  fs.copyFileSync(source, target);
  execFileSync('python3', ['-c', `
from pathlib import Path
import sys, zipfile
archive, single = map(Path, sys.argv[1:])
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None, archive
    assert z.namelist().count(single.name) == 1, archive
    assert z.read(single.name) == single.read_bytes(), archive
`, archive, target]);

  const context = await browser.newContext({offline:true, viewport:{width:1280, height:960}});
  const errors = [];
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const href = pathToFileURL(target).href;
    page.on('request', r => { if (r.url() !== href) errors.push('Unexpected request: ' + r.url()); });
    page.on('requestfailed', r => errors.push(r.url() + ': ' + r.failure()?.errorText));
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    if (slug === 'task14-progressions-trainer') await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto(href);
    switch (slug) {
      case 'bisector-trainer-v2':
        await page.locator('canvas#cv').waitFor();
        await page.locator('#rulerBtn').click();
        await page.locator('#rulerBtn.on').waitFor();
        break;
      case 'ege-profile-vectors-trainer':
        await page.locator('[data-mode="dot"]').click();
        await page.locator('[data-mode="dot"][aria-selected="true"]').waitFor();
        break;
      case 'formuly-sokrashchennogo-umnozheniya':
        await page.locator('button.hubcard').first().click();
        await page.locator('#screen-formulas').waitFor();
        break;
      case 'mcko-linejka':
        await page.locator('button.card').first().click();
        await page.locator('#tabbody').waitFor();
        break;
      case 'teatr-formul-daily':
        await page.locator('#act-2').click();
        await page.locator('#act-2[aria-selected="true"]').waitFor();
        break;
      case 'task14-progressions-trainer':
        await checkProgressions(page);
        break;
      default:
        assert.fail('Missing offline scenario for ' + slug);
    }
  } finally {
    await context.close();
    assert.deepEqual(errors, [], slug + ': ' + errors.join(' | '));
  }
  console.log('PASS file:// and ZIP', slug);
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'legacy-trainers-'));
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for (const slug of slugs) await checkOne(browser, dir, slug);
    console.log('LEGACY_DOWNLOADS_OK: 6 HTML/ZIP pairs, 44 progression answers, 6 illustrated tasks, no network');
  } finally {
    await browser?.close();
    fs.rmSync(dir, {recursive:true, force:true});
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
