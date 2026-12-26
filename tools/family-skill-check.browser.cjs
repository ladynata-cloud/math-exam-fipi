'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'http://mathexam.test';
const entry = '/lessons/diagnostika/';
const files = new Map([
  [entry, 'lessons/diagnostika/index.html'],
  ['/assets/study-events.js', 'assets/study-events.js'],
  [entry + 'diagnostika.css', 'lessons/diagnostika/diagnostika.css'],
  ...['foundations', 'middle', 'exams', 'retry'].map(name => [entry + name + '.js', 'lessons/diagnostika/' + name + '.js']),
  [entry + 'diagnostika.js', 'lessons/diagnostika/diagnostika.js'],
  ['/learning/school-journey.js', 'learning/school-journey.js'],
  ['/assets/assistant/navigator-data.js', 'assets/assistant/navigator-data.js'],
  ['/assets/assistant/navigator-widget.js', 'assets/assistant/navigator-widget.js'],
  ['/assets/assistant/widget.css', 'assets/assistant/widget.css']
]);
const cases = [
  {
    track: 'school', answers: ['1', '2', '0', '1'],
    statuses: ['Верно', 'Верно', 'Стоит разобрать', 'Верно'],
    feedback: 'Сравните 75 сотых и 80 сотых',
    practice: '/school/index.html?course=vilenkin5#lesson/v5f-decimal-compare'
  },
  {
    track: 'oge', answers: ['0', '0', '?', '0'],
    statuses: ['Стоит разобрать', 'Верно', 'Пропущено', 'Верно'],
    feedback: 'сложены и числители, и знаменатели',
    practice: '/trainers/oge-basics/fraction-common-denominator.html'
  },
  {
    track: 'base', answers: ['1', '0', '1', '?'],
    statuses: ['Верно', 'Стоит разобрать', 'Верно', 'Пропущено'],
    feedback: 'вычесть 10% от новой цены',
    practice: '/trainers/oge-basics/percentages/percent-of-number-and-whole.html'
  },
  {
    track: 'profile', answers: ['1', '0', '0', '1'],
    statuses: ['Верно', 'Верно', 'Стоит разобрать', 'Верно'],
    feedback: 'только когда сама дробь определена',
    practice: '/ege-profil/trainers/interval-method.html#t2'
  },
  {
    track: 'profile', answers: ['1', '0', '2', '2'],
    statuses: ['Верно', 'Верно', 'Верно', 'Стоит разобрать'],
    feedback: 'оба множителя положительны',
    practice: '/ege-profil/trainers/interval-method.html#t1'
  },
  {
    track: 'school', answers: ['?', '?', '?', '?'],
    statuses: Array(4).fill('Пропущено'), feedback: 'Все четыре задачи пропущены',
    practice: '/trainers/oge-basics/fraction-meaning.html'
  }
];

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_BIN || undefined});
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 740}});
    const errors = [];
    let requests = 0;
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      requests++;
      const url = new URL(route.request().url());
      const file = files.get(url.pathname);
      if (url.origin !== origin || !file || route.request().method() !== 'GET') {
        errors.push('Unexpected request: ' + url.origin + url.pathname);
        return route.abort();
      }
      return route.fulfill({path: path.join(root, file)});
    });
    for (const test of cases) {
      await page.goto(origin + entry + '?track=' + test.track);
      await page.locator('#submit').click();
      assert.match(await page.locator('#validation').innerText(), /Выберите ответ/);
      for (const answer of test.answers) {
        await page.locator('input[name="choice"][value="' + answer + '"]').check();
        await page.locator('#submit').click();
      }
      const review = page.locator('#review details');
      assert.equal(await review.count(), test.statuses.length);
      for (const [index, status] of test.statuses.entries()) {
        const item = review.nth(index);
        const summary = item.locator('summary');
        assert.equal((await summary.innerText()).split(' · ').pop(), status);
        await summary.click();
        assert.match(await item.innerText(), /Разбор:/);
        if (status === 'Пропущено') assert.match(await item.innerText(), /Вы выбрали «Пока не знаю»/);
        if (status === 'Стоит разобрать') assert.ok((await item.innerText()).includes(test.feedback));
      }
      const feedback = test.statuses.includes('Стоит разобрать') ? '#step-why' : '#observation';
      assert.ok((await page.locator(feedback).innerText()).includes(test.feedback));
      assert.equal(await page.locator('#practice').getAttribute('href'), test.practice);
      assert.ok(await page.locator('#contact').isVisible());
      assert.equal(await page.locator('#contact').getAttribute('href'), '/lessons/#contact');
    }
    const navigator = page.locator('#maxexam-public-assistant');
    await navigator.getByRole('button', {name:'Открыть навигатор по MathExam'}).click();
    const beforeQuestion = requests;
    await navigator.getByLabel('Что хотите найти?').fill('Как складывать дроби с разными знаменателями?');
    await navigator.getByRole('button', {name:'Найти материал'}).click();
    assert.ok(await navigator.locator('.message.navigator').count() >= 2);
    assert.equal(requests, beforeQuestion, 'Free-text navigation stays on this page');
    assert.deepEqual(errors, []);
    console.log('PASS family skill check: mixed answers, chosen-error feedback and skipped-only route');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
