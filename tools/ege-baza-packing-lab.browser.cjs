'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = fs.realpathSync(process.env.MATHEXAM_ROOT || path.join(__dirname, '..'));
const route = '/ege-baza/topics/upakovki-okruglenie/';
const screens = [{width: 320, height: 568}, {width: 390, height: 844}, {width: 1280, height: 800}];
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.gif':'image/gif'};

async function staticServer() {
  const server = http.createServer((req, res) => {
    if (req.method !== 'GET') return res.writeHead(405).end();
    const url = new URL(req.url, 'http://localhost');
    const name = path.resolve(root, '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!name.startsWith(root + path.sep) || !fs.existsSync(name) || !fs.statSync(name).isFile() ||
        !fs.realpathSync(name).startsWith(root + path.sep)) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type':types[path.extname(name)] || 'application/octet-stream'});
    return fs.createReadStream(name).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return {server, origin: 'http://127.0.0.1:' + server.address().port};
}

async function score(page) {
  const value = await page.locator('#pack-score').evaluate(node => {
    const names = ['model', 'independent', 'supported'];
    return names.map(name => node.getAttribute('data-' + name));
  });
  assert(value.every(x => x !== null && /^\d+$/.test(x)), 'Три доступных числовых счётчика');
  return value.map(Number);
}

async function model(page, groups, capacity, need) {
  const grid = page.locator('#pack-grid');
  assert(await grid.isVisible(), 'Показана предметная модель');
  const boxes = grid.locator('.pk-box');
  assert.equal(await boxes.count(), groups, 'Количество целых упаковок');
  assert.deepEqual(await boxes.evaluateAll(nodes => nodes.map(e => e.querySelectorAll('.pk-slot').length)),
    Array(groups).fill(capacity), 'Ёмкость одинакова у каждой упаковки');
  assert.equal(await grid.locator('.pk-extra').count(), Math.max(0, groups * capacity - need), 'Запас мест');
  assert.equal(await page.locator('#pack-lab .pk-missing').count(), Math.max(0, need - groups * capacity), 'Предметы без места');
  assert.equal(await boxes.locator('.pk-missing').count(), 0, 'Предметы без места лежат вне упаковок');
}

async function noOverflow(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Нет горизонтальной прокрутки');
}

async function keyboardPress(page, selector) {
  const button = page.locator(selector);
  assert(await button.isEnabled(), 'Кнопка доступна ' + selector);
  await button.focus();
  await button.press('Enter');
}

async function transfer(page, demonstrateErrors) {
  assert.deepEqual(await score(page), [0,0,0]);
  if (demonstrateErrors) {
    for (let i = 0; i < 4; i++) await keyboardPress(page,'#pack-add');
    await model(page,4,6,28);
    await keyboardPress(page,'#pack-check');
    assert.match(await page.locator('#pack-result').innerText(), /не хват|мало|недоста|не помест|остал[ио]с|без (?:мест|упаков)/i);
    assert.deepEqual(await score(page), [0,0,0]);
    await keyboardPress(page,'#pack-add');
    await keyboardPress(page,'#pack-add');
    await model(page,6,6,28);
    await keyboardPress(page,'#pack-check');
    assert.match(await page.locator('#pack-result').innerText(), /лишн|убра|убер|меньш|минимал|избыто|хватит и/i);
    assert.deepEqual(await score(page), [0,0,0]);
    await keyboardPress(page,'#pack-remove');
  } else {
    for (let i = 0; i < 5; i++) await keyboardPress(page,'#pack-add');
  }
  await model(page,5,6,28);
  await keyboardPress(page,'#pack-check');
  const proof = await page.locator('#pack-result').innerText();
  assert.match(proof, /4\s*[×·*]\s*6\s*=\s*24/, 'Четыре упаковки недостаточны');
  assert.match(proof, /5\s*[×·*]\s*6\s*=\s*30/, 'Пять упаковок вмещают весь заказ');
  assert.match(proof, /30\s*[−–-]\s*28\s*=\s*2/, 'Ученик видит, откуда взялся запас двух мест');
  assert.deepEqual(await score(page), [1,0,0], 'Работа с моделью учитывается отдельно');
  await noOverflow(page);
  await keyboardPress(page,'#pack-next');
  assert(await page.locator('#pack-answer').isVisible(), 'Свободный ввод на переносе');
  const prompt = await page.locator('#pack-lab').innerText();
  assert.match(prompt, /\b24\b/);
  assert.match(prompt, /\b8\b/);
  assert(await page.locator('#pack-grid').isHidden(), 'Рисунок не показывает ответ до попытки');
  assert.equal(await page.locator('#pack-grid .pk-box').count(), 0);
}

async function attempt(page, raw) {
  await page.locator('#pack-answer').fill(raw);
  await keyboardPress(page,'#pack-check');
}

async function learner(browser, origin, viewport, mode) {
  const context = await browser.newContext({viewport, serviceWorkers:'block', reducedMotion:'reduce'});
  const errors = [];
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    page.on('pageerror', err => errors.push(err.message));
    page.setDefaultTimeout(6000);
    const response = await page.goto(origin+route, {waitUntil:'domcontentloaded'});
    assert.equal(response.status(), 200);
    await page.locator('#pack-lab').waitFor({state:'visible'});
    await noOverflow(page);
    await transfer(page, mode === 'independent');
    if (mode === 'mistake') {
      await attempt(page,'4');
      assert.deepEqual(await score(page), [1,0,0]);
      assert(await page.locator('#pack-grid').isHidden());
    } else if (mode === 'hint') {
      await keyboardPress(page,'#pack-hint');
      assert.deepEqual(await score(page), [1,0,0]);
      assert(await page.locator('#pack-grid').isHidden());
    } else if (mode === 'format') {
      await attempt(page,'');
      assert.deepEqual(await score(page), [1,0,0]);
      assert(await page.locator('#pack-grid').isHidden());
    }
    await attempt(page,'3');
    const expected = (mode === 'independent' || mode === 'format') ? [1,1,0] : [1,0,1];
    assert.deepEqual(await score(page), expected, 'Независимая попытка и решение после помощи различаются');
    await model(page,3,8,24);
    await noOverflow(page);
    await page.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await score(page), expected, 'Перезагрузка сохраняет результат без повторного начисления');
    assert.deepEqual(errors, [], 'Ошибки браузерного JavaScript');
    console.log('PASS',viewport.width+'×'+viewport.height,mode,expected.join('/'));
  } finally {
    await context.close();
  }
}

async function main() {
  const {origin,server} = await staticServer();
  let browser;
  try {
    const candidates = [process.env.CHROMIUM_EXECUTABLE_PATH, chromium.executablePath(),
      '/usr/bin/chromium'];
    const executablePath = candidates.find(p => p && fs.existsSync(p));
    browser = await chromium.launch({headless:true,...(executablePath ? {executablePath} : {})});
    for (const viewport of screens) {
      for (const mode of ['independent','mistake','hint','format']) await learner(browser,origin,viewport,mode);
    }
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
