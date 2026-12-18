'use strict';
// Use the real practice buttons and the same first exercises as the book audit.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const lessons = [
  // 23a + 5b + 16 = 16 + 6(1 − 3)
  ['20-equations', 2534464194, '#body', '.prompt', '.qbox > div .numin:visible', [4], 'Дальше →'],
  // The second cyclist travels 19(109 + 10 × 42/60)/(10 + 19) km.
  ['21-word-problems', 1711263371, '#content', '.problem', '.af input.num', [76], 'Следующая задача →'],
  ['25-geometry', 1616223798, '#panel-train', '.cond', 'input[data-ai]',
    [7 * Math.sqrt(13), 14 * Math.sqrt(13), 21 * Math.sqrt(5)], 'Следующая задача →']
];

async function run(browser, width, [lesson, seed, container, statement, input, answers, next]) {
  const page = await browser.newPage({viewport:{width, height:715}, hasTouch:true, isMobile:true, serviceWorkers:'block'});
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    return route.fulfill({path:path.join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '')});
  });
  await page.addInitScript(initial => {
    let n = initial;
    Math.random = () => {
      n ^= n << 13; n ^= n >>> 17; n ^= n << 5;
      return (n >>> 0) / 4294967296;
    };
  }, seed);
  const url = origin + '/trainers/oge-task' + lesson + '.html';
  await page.goto(url);
  const area = page.locator(container), question = area.locator(statement);
  const action = name => area.getByRole('button', {name, exact:true});
  const start = await question.innerText();
  for (const [i, answer] of answers.entries()) await area.locator(input).nth(i).fill(String(answer));
  await action('Проверить').tap();
  await action(next).waitFor();
  assert.equal(await question.innerText(), start);
  assert.equal(await question.getAttribute('tabindex'), null, 'Checking alone keeps the existing exercise');
  for (const name of container === '#panel-train' ? [next] : [next, 'Другая задача →']) {
    const before = await question.innerText();
    await action(name).tap();
    await page.waitForFunction(selector => document.activeElement.matches(selector), container + ' ' + statement);
    assert.notEqual(await question.innerText(), before);
    const first = container === '#panel-train' ? area.locator('.fig') : question;
    const box = await first.boundingBox();
    assert(box && box.y >= -1 && box.y < 715, lesson + ' new question in view at ' + width);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(page.url(), url);
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log('OGE_BOOK_NEXT_QUESTION_OK', width, lesson);
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROME75});
  try {
    for (const width of [320, 390]) for (const lesson of lessons) await run(browser, width, lesson);
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
