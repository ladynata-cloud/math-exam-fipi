'use strict';
// Run with node tools/grade9/semester.browser.cjs from any directory.
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {topics} = require('../../learning/atanasyan-grade9/semester.js');

const root = path.resolve(__dirname, '../..');
const coursePath = '/school/atanasyan9/';
const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.svg':'image/svg+xml', '.woff2':'font/woff2'
};
const server = createServer((req, res) => {
  let pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep) || !fs.statSync(file, {throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

async function fits(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Unexpected horizontal scrolling at ' + page.url());
}

async function followTopic(page, semester, key, chapter, point, practice, independent, answer, proof) {
  await page.locator('#' + semester + ' > summary').click();
  await page.locator('#topic-' + key + ' > summary').click();
  const next = page.getByRole('navigation', {name:'Продолжение темы'}).getByRole('link').last();
  const field = page.locator('[data-final-form] #final-answer');
  async function checkCard(kind, number) {
    const hash = '#atanasyan-7-9-' + kind + '-' + number + '-part-1';
    await page.locator('.lesson-permalink[href="' + hash + '"]').waitFor({state:'attached'});
    assert(page.url().endsWith(coursePath + '?chapter=' + chapter + '&topic=' + key + hash), page.url());
    await page.locator('[data-main-model] svg').first().waitFor();
    assert(await next.isVisible());
    await fits(page);
  }
  await page.locator('#topic-' + key + ' .semester-links a').first().click();
  await checkCard('theory', point);
  await next.click();
  await checkCard('main', practice);
  await field.fill(answer);
  await page.getByRole('button', {name:'Проверить ответ', exact:true}).click();
  assert.match(await page.locator('[data-final-feedback]').innerText(), /Ответ совпал/);
  await next.click();
  await checkCard('main', independent);
  await field.fill(proof);
  await page.getByRole('button', {name:'Сохранить рассуждение'}).click();
  assert.match(await page.locator('[data-final-feedback]').innerText(), /Рассуждение сохранено/);
  await page.locator('[data-main-help] > summary').click();
  await page.getByRole('button', {name:'Разобрать по шагам'}).click();
  await page.locator('[data-step] summary').first().click();
  assert(await page.locator('[data-step] details > p').first().isVisible());
  await page.reload();
  await checkCard('main', independent);
  assert.equal(await field.inputValue(), proof);
  assert(await page.locator('[data-steps] [data-step]').first().isVisible());
  await next.click();
  const form = page.locator('#check-' + key + ' form');
  await form.waitFor();
  assert(page.url().endsWith(coursePath + '#check-' + key), page.url());
  await fits(page);
  const input = form.getByRole('textbox', {name:/^1 из 2/});
  assert(await input.isEditable(), 'First question has a visible label and an editable answer');
  const status = form.getByRole('status');
  const click = name => form.getByRole('button', {name, exact:true}).click();
  async function submit(value, feedback) {
    await form.getByRole('textbox').fill(value);
    await click('Проверить');
    assert.match(await status.innerText(), feedback);
  }
  return {input:form.getByRole('textbox'), status, click, submit};
}

async function verifyChecks(page) {
  const first = await followTopic(page, 'semester-course', 'trigonometry', 12, 100, 1101, 1104,
    '±1/2', 'Пересеку верхнюю полуокружность прямой y = 2/3.');
  await first.submit('4/5', /отрицателен/);
  await first.submit('−4/5', /^Верно/);
  assert(!await first.input.isEditable());
  await first.click('Другой пример');
  assert.equal(await first.input.inputValue(), '');
  await first.submit('-0,6', /^Верно/);
  await page.reload();
  assert.equal(await first.input.inputValue(), '-0,6');
  assert.match(await first.status.innerText(), /^Верно/);
  await first.click('Другой пример');
  assert.equal(await first.input.inputValue(), '−4/5');
  const progress = semester => page.locator('#semester-' + semester + ' .semester-progress').first().textContent();
  assert.match(await progress('course'), /2 из 58.*— 1\./);
  await fits(page);

  const second = await followTopic(page, 'semester-second', 'proof', 15, 136, 1325, 1326,
    '4', 'Половина хорды равна √(4 · 8), значит, вся хорда равна 8√2.');
  await second.submit('1/0', /ненулевое/);
  await second.click('Подсказка');
  assert.match(await second.status.innerText(), /вертикальные/);
  await second.submit('1/2', /^Верно/);
  await second.click('Другой пример');
  await second.input.fill('4/');
  await page.reload();
  assert.equal(await second.input.inputValue(), '4/');
  await second.click('Показать решение');
  assert.match(await second.status.innerText(), /4\/25/);
  await fits(page);
  await page.reload();
  assert.match(await second.status.innerText(), /4\/25/);
  await second.submit('0,16000000000000001', /Проверь/);
  await second.submit('4/25', /^Верно/);
  await page.reload();
  assert.equal(await second.input.inputValue(), '4/25');
  assert.match(await progress('second'), /2 из 50.*— 0\./);
  assert.match(await progress('course'), /2 из 58.*— 1\./);
}

// Exercise every response through the actual forms. The separate unit test
// calculates the expected values independently of the bundled answer keys.
async function verifyAll(page, url) {
  await page.evaluate(() => localStorage.clear());
  await page.goto(url);
  const failures = await page.evaluate(topics => {
    const failures = [];
    for (const {key, checks} of topics) {
      const panel = document.getElementById('check-' + key);
      const form = panel.querySelector('form');
      const input = form.querySelector('input');
      const next = [...form.querySelectorAll('button')].find(button => button.textContent === 'Другой пример');
      for (let parent = panel; parent; parent = parent.parentElement) {
        if (parent.tagName === 'DETAILS') parent.open = true;
      }
      for (const [question, answer] of checks) {
        if (!input.labels[0]?.textContent.includes(question) || !input.offsetWidth || input.readOnly) failures.push('label ' + key);
        input.value = String(answer).replace('.', ',');
        input.dispatchEvent(new Event('input', {bubbles:true}));
        form.requestSubmit();
        const feedback = form.querySelector('[role=status]');
        if (!input.readOnly || !feedback.offsetHeight || !feedback.textContent.startsWith('Верно')) failures.push('answer ' + key);
        next.click();
      }
    }
    return failures;
  }, topics);
  assert.deepEqual(failures, []);
  await fits(page);
  await page.reload();
  assert.match(await page.locator('#semester-course .semester-progress').first().textContent(), /58 из 58/);
  assert.match(await page.locator('#semester-second .semester-progress').first().textContent(), /50 из 50/);
  assert.equal(await page.locator('.semester-result').filter({hasText:'2 из 2'}).count(), 54);
}

async function run(browser, url, width) {
  const context = await browser.newContext({viewport:{width, height:850}});
  try {
    const page = await context.newPage();
    const errors = [], downloads = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      const pathname = new URL(response.url()).pathname;
      if (pathname.startsWith('/learning/atanasyan-grade9/data/')) downloads.add(path.basename(pathname));
    });
    await page.goto(url);
    await fits(page);
    assert.equal(await page.locator('#semester-course .semester-check').count(), 29);
    assert.equal(await page.locator('#semester-second .semester-check').count(), 25);
    assert.equal(await page.locator('.semester-links a').count(), 162);
    assert.equal(downloads.size, 0);
    await verifyChecks(page);
    assert.deepEqual([...downloads], ['chapter-12.json', 'chapter-15.json']);
    await verifyAll(page, url);

    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Denied', 'SecurityError'); }
    }));
    await page.goto(url + '?storage=off#check-applications');
    const last = page.locator('#check-applications form');
    await last.waitFor();
    assert(await page.getByText('Хранилище недоступно', {exact:false}).last().isVisible());
    await last.getByRole('textbox').fill('8');
    await last.getByRole('button', {name:'Проверить', exact:true}).click();
    assert.match(await last.getByRole('status').innerText(), /^Верно/);
    await fits(page);
    assert.deepEqual(errors, []);
    console.log(width, 'semester routes, 108 answers, persistence and blocked storage passed');
  } finally { await context.close(); }
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    const url = 'http://127.0.0.1:' + server.address().port + coursePath;
    const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH ||
      (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
    browser = await chromium.launch({executablePath});
    for (const width of [320, 1280]) await run(browser, url, width);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
