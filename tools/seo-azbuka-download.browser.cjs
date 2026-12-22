'use strict';
// Run with node tools/seo-azbuka-download.browser.cjs. No local web server:
// one isolated HTML and both real ZIP entry points must work from disk.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');

const slug = 'azbuka-postroeniy-reviewed';
const folder = path.resolve(__dirname, '../downloads/trainers', slug);
const tasks = ['отрезка', 'угла', 'биссектрисы', 'середины отрезка',
  'перпендикуляра', 'перпендикуляра из внешней точки'];

async function drawing(view, index) {
  // Match the actual exercise inside the document, independent of whether
  // the export uses srcdoc, a blob URL, or a packaged relative path.
  const canvas = view.locator('canvas#cv[aria-label="Поле построения ' + tasks[index] + '"]');
  await canvas.waitFor();
  assert(await canvas.evaluate(el => {
    const c = el.getContext('2d');
    const pixels = new Uint32Array(c.getImageData(0, 0, el.width, el.height).data.buffer);
    return pixels.some(pixel => pixel !== pixels[0]);
  }), 'The exercise must actually draw its construction: ' + tasks[index]);
  return canvas;
}

async function constructSegment(page) {
  const view = page.frameLocator('#trainerFrame');
  const canvas = await drawing(view, 0);
  // Read the random givens. Compute D from AB and ray OC independently.
  // Drive the original pointer handlers, never set the exercise state.
  const {A,B,O,C,w,h} = await canvas.evaluate(el => {
    const {A,B,O,C} = S.task;
    return {A,B,O,C,w:el.clientWidth / el.width,h:el.clientHeight / el.height};
  });
  const k = Math.hypot(B.x-A.x,B.y-A.y) / Math.hypot(C.x-O.x,C.y-O.y);
  const D = {x:O.x+k*(C.x-O.x), y:O.y+k*(C.y-O.y)};
  for (const p of [A,B,O,D,O,D]) {
    await canvas.click({position:{x:p.x*w,y:p.y*h}});
  }
  await view.locator('#success').waitFor();
  await view.locator('#proof').waitFor();
  await page.waitForFunction(() => document.getElementById('attemptsValue').textContent === '1');
}

async function exercise(browser, file, width) {
  const ctx = await browser.newContext({offline:true, viewport:{width,height:940}});
  ctx.setDefaultTimeout(7000);
  const errors = [];
  ctx.on('request', r => { if (/^(https?|wss?):/i.test(r.url())) errors.push('Network: ' + r.url()); });
  ctx.on('requestfailed', r => errors.push(r.url() + ': ' + r.failure()?.errorText));
  ctx.on('page', p => {
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  });
  try {
    const page = await ctx.newPage();
    await page.goto(pathToFileURL(file).href);
    const view = page.frameLocator('#trainerFrame');
    assert.equal(await page.locator('#timeline button.card').count(), 6);
    await constructSegment(page);
    await page.locator('#reloadTrainer').click();
    await view.locator('#st1.active').waitFor();
    await drawing(view,0);
    assert(await view.locator('#success').isHidden());
    for (let i = 1; i < tasks.length; ++i) {
      await page.locator('#nextBtn').click();
      await drawing(view,i);
      assert.match(await page.locator('#runnerEyebrow').textContent(), new RegExp('Шаг ' + (i+1)));
    }
    assert(await page.locator('#nextBtn').isDisabled());
    const [separate] = await Promise.all([ctx.waitForEvent('page'),page.locator('#openSeparate').click()]);
    await drawing(separate,5);
    await separate.close();
    await page.locator('#prevBtn').click();
    await drawing(view,4);
    await page.reload();
    await drawing(view,4);
    assert.equal(await page.locator('#attemptsValue').textContent(),'1');
    assert.equal(await page.locator('#progressValue').textContent(),'1 из 6');
    assert.equal(await page.locator('#timeline .card.done').count(),1);
    assert(await page.locator('#timeline .card').first().evaluate(el => el.classList.contains('done')));
  } finally {
    await ctx.close();
    assert.deepEqual(errors, [], path.basename(file) + ' offline errors: ' + errors.join(' | '));
  }
}

(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'azbuka-offline-'));
  const standalone = path.join(temp,'single',slug + '.html');
  const extracted = path.join(temp,'package');
  let browser;
  try {
    fs.mkdirSync(path.dirname(standalone));
    fs.copyFileSync(path.join(folder, slug + '.html'), standalone);
    execFileSync('python3',['-c',String.raw`
import pathlib, sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    assert z.testzip() is None
    for name in z.namelist():
        p = pathlib.PurePosixPath(name)
        assert not p.is_absolute() and '..' not in p.parts and chr(92) not in name, name
    z.extractall(sys.argv[2])
`,path.join(folder, slug + '-package.zip'), extracted]);
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    await exercise(browser, standalone, 1280);
    await exercise(browser, path.join(extracted,'index.html'), 390);
    await exercise(browser, path.join(extracted, slug + '.html'), 1280);
    console.log('AZBUKA_OFFLINE_OK: 3 entry points, 18 drawings, segment construction, restart, popup, saved progress');
  } finally {
    await browser?.close();
    fs.rmSync(temp,{recursive:true,force:true});
  }
})().catch(e=>{ console.error(e); process.exitCode=1; });
