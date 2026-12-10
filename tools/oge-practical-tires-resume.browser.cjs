'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const file = '/trainers/oge-1-5-trainers/practice-1-5-tires.html';
const offline = fs.mkdtempSync(path.join(os.tmpdir(), 'oge-tires-resume-'));
const types = {'.html':'text/html', '.js':'application/javascript', '.css':'text/css'};
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const downloaded = pathname.startsWith('/offline/');
  const base = downloaded ? offline : root;
  const asset = path.resolve(base, downloaded ? pathname.slice('/offline/'.length) : '.' + pathname);
  if (!asset.startsWith(base + path.sep) || !fs.existsSync(asset) || !fs.statSync(asset).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type', (types[path.extname(asset)] || 'application/octet-stream') + '; charset=utf-8');
  fs.createReadStream(asset).pipe(res);
});

async function score(page, solved, total) {
  assert.equal(await page.locator('#stat-solved').textContent(), String(solved));
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('mathExamCourseProgress.v1')).practiceTiresTrainer);
  assert.deepEqual(progress, {solved:total, total:147});
}

async function answer(page, id, value) {
  const sub = page.locator('#' + id);
  await sub.locator('input').fill(value);
  await sub.getByRole('button', {name:'Проверить', exact:true}).click();
  return sub.locator('.substep-feedback').innerText();
}

async function journey(browser, origin, entry) {
  const page = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, isMobile:true, reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
  await page.goto(origin + entry);
  const ready = () => page.waitForFunction(() => document.documentElement.dataset.tireVariantLayout === 'ready');
  await ready();
  await score(page, 0, 0);

  assert.match(await answer(page, 't2-H', '40'), /40% от ширины/i);
  const help = page.locator('#section-3 .pd-toggle').first();
  assert.equal(await help.innerText(), 'Как найти высоту боковины?');
  await help.click();
  assert.equal(await help.getAttribute('aria-expanded'), 'true');
  await score(page, 0, 0);
  assert.match(await answer(page, 't2-H', '90'), /Верно/);
  assert.match(await answer(page, 't3-D', '614,6'), /Верно/);
  assert.match(await answer(page, 't4-diff', '0,4'), /Верно/);
  await page.getByText('Перейти к вопросу', {exact:true}).click();
  await page.locator('#step-stepper [data-step="5"]').click();
  await score(page, 3, 3);

  await page.reload();
  await ready();
  await score(page, 3, 3);
  assert.equal(await page.locator('#step-stepper .active').getAttribute('data-step'), '5');
  assert.equal(await page.locator('#stat-streak').textContent(), '3');
  for (const [id, value] of [['t2-H','90'], ['t3-D','614,6'], ['t4-diff','0,4']]) {
    assert.equal(await page.locator('#' + id + ' input').inputValue(), value);
    assert.equal(await page.locator('#' + id + ' input').isDisabled(), true);
    assert.equal(await page.locator('#' + id + ' .substep-feedback').innerText(), 'Решено ранее.');
  }
  assert.equal(await page.locator('#t5-final input').inputValue(), '');
  assert.equal(await page.locator('#t5-final input').isEnabled(), true);
  await page.locator('#vb-next').click();
  await score(page, 0, 3);
  assert.match(await answer(page, 't2-H', '135'), /Верно/);
  await score(page, 1, 4);
  await page.locator('#vb-prev').click();
  await score(page, 3, 4);
  await page.getByText('Результаты этого варианта', {exact:true}).click();
  await page.getByRole('button', {name:'Сбросить этот вариант'}).click();
  await score(page, 0, 1);
  assert.equal(await page.locator('#t2-H input').inputValue(), '');
  await page.locator('#variant-select').selectOption('1');
  await page.reload();
  await ready();
  await score(page, 1, 1);
  assert.equal(await page.locator('#t2-H input').inputValue(), '135');
  // The old store has seven checkmarks but no saved answer strings or help classification.
  await page.evaluate(() => {
    localStorage.setItem('tiresTrainerV2', JSON.stringify({
      mode:'practice', selectedCode:'0ACF28',
      byCode:{'0ACF28':{solvedSteps:[true,true,false,true,false,false,false],streak:2,currentStep:1}}
    }));
  });
  await page.reload();
  await ready();
  await score(page, 3, 3);
  assert.equal(await page.locator('#stat-streak').textContent(), '2');
  assert.equal(await page.locator('#step-stepper .active').getAttribute('data-step'), '1');
  assert.equal(await page.locator('#section-0 [data-mquiz] .correct').count(), 3);
  const table = page.locator('#master-table .calc-cell');
  assert.ok(await table.count() > 0);
  assert.equal(await table.evaluateAll(cells => cells.every(c => c.value && c.disabled && c.classList.contains('correct'))), true);
  assert.equal(await page.locator('#t2-H input').inputValue(), '90');
  assert.deepEqual(errors, []);
  await page.close();
}

async function run() {
  execFileSync('unzip', ['-q', path.join(root, 'downloads/trainers/oge-1-5-trainers/oge-1-5-trainers-package.zip'), '-d', offline]);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch();
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    await journey(browser, origin, file);
    await journey(browser, origin, '/offline/practice-1-5-tires.html');
    console.log('OGE_TIRES_RESUME_OK online + downloaded package');
  } finally {
    await browser.close();
  }
}

run().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => {
  server.close();
  fs.rmSync(offline, {recursive:true, force:true});
});
