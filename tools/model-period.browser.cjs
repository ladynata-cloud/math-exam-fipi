'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const lesson = path.resolve(__dirname, '../ege-profil/trainers/model-period.html');
const url = 'http://lesson.test/ege-profil/trainers/model-period.html';

async function exercise(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.request().url() === url
    ? route.fulfill({ path: lesson, contentType: 'text/html; charset=utf-8' })
    : route.abort());

  async function checkLayout() {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  async function submit(...values) {
    for (const [i, value] of values.entries()) await page.locator('#answer-' + i).fill(value);
    await page.locator('#answer-' + (values.length - 1)).press('Enter');
  }
  async function expectFeedback(pattern) {
    assert.match(await page.locator('#feedback').innerText(), pattern);
  }

  await page.goto(url);
  const home = page.locator('a[data-mathexam-home-link]');
  assert.ok((await home.boundingBox()).height >= 44, 'home link touch target');
  await home.click({trial:true});
  await checkLayout();
  await page.locator('#tick').press('Enter');
  await submit('120', '120');
  await expectFeedback(/четверть от 100/);
  await submit('120', '125');
  await expectFeedback(/125/);
  await page.click('#next');

  await checkLayout();
  await page.click('#show-hint');
  await page.locator('summary').click();
  assert.ok(await page.getByText('За первые три минуты прибор потерял', {exact:false}).isVisible());
  await submit('4', '270');
  await expectFeedback(/промежутки/);
  await submit('3', '10');
  await expectFeedback(/Четверть исчезает/);
  await submit('3', '160');
  await expectFeedback(/одинаковых потерях/);
  await submit('3', '270');
  await page.click('#next');

  await checkLayout();
  await submit('4', '1,2', '259,20000000000001');
  await expectFeedback(/сколько раз/);
  await submit('4', '6/5', '225');
  await expectFeedback(/начального значения/);
  await page.reload();
  assert.equal(await page.inputValue('#answer-1'), '6/5');
  await page.click('#show-hint');
  await page.reload();
  assert.match(await page.locator('#hint').innerText(), /Переведи 2 минуты/);
  await submit('4', '1/0', '259,2');
  await expectFeedback(/Введи число/);
  await submit('4', '6/5', '259,2');
  await page.click('#next');
  await submit('3');
  await expectFeedback(/Три — число периодов/);
  await submit('15');
  await page.click('#next');
  assert.match(await page.locator('.summary').innerText(), /Модель для новой задачи — решено с подсказкой/);

  await page.click('#fresh');
  assert.match(await page.locator('#content').innerText(), /уменьшается наполовину/);
  await submit('3', '1/2', '20');
  await page.click('#next');
  await checkLayout();
  await page.click('#next');
  await checkLayout();
  assert.match(await page.locator('.summary').innerText(), /есть верное решение нового варианта с первой попытки без подсказки/);
  assert.match(await page.locator('.summary').innerText(), /Что остаётся после потери\? — решено с подсказкой/);
  await page.reload();
  assert.ok(await page.locator('.summary').isVisible());
  await page.click('#fresh');
  await submit('2', '2', '320');
  await expectFeedback(/320/);
  await page.click('#next');
  await page.click('#next');
  await page.click('#inverse');
  assert.match(await page.locator('#content').innerText(), /впервые появится 5/);
  assert.equal(await page.locator('.axis').count(), 0);
  await submit('5', '1/2', '40');
  await expectFeedback(/сосчитал отметки/);
  await submit('4', '1/2', '30');
  await expectFeedback(/Через 30 мин прибор ещё показывает 10/);
  await submit('4', '1/2', '4');
  await expectFeedback(/Это число переходов/);
  await page.click('#show-hint');
  assert.equal(await page.locator('#hint .axis li').count(), 5);
  assert.match(await page.locator('#hint').innerText(), /Промежутков между ними — 4/);
  await checkLayout();
  await page.reload();
  await submit('4', '1/2', '40');
  await expectFeedback(/4 · 10 = 40 мин/);
  assert.deepEqual(await page.locator('#content .axis b').allTextContents(), ['80','40','20','10','5']);
  assert.deepEqual(await page.locator('#content .axis span').allTextContents(), ['0 мин','10 мин','20 мин','30 мин','40 мин']);
  await page.click('#next');
  await page.click('#next');
  await page.click('#inverse');
  await submit('3', '0,5', '18');
  await expectFeedback(/3 · 6 = 18 мин/);
  assert.deepEqual(errors, []);
  await page.close();
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BIN || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || process.env.CHROMIUM_EXECUTABLE_PATH,
  });
  try {
    for (const width of [320, 390, 1280]) {
      await exercise(browser, width);
      console.log('Model period passed at ' + width + ' px.');
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
