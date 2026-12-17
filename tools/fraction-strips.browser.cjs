'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const pageUrl = origin + '/trainers/oge-basics/fraction-common-denominator.html';
const mime = {'.js':'text/javascript', '.css':'text/css', '.html':'text/html'};

const practiceCases = [
  {left:[2,3], right:[1,6], answer:[5,6]},
  {left:[1,6], right:[3,10], answer:[7,15]},
  {left:[3,8], right:[1,4], answer:[5,8]},
  {left:[2,5], right:[1,4], answer:[13,20]},
  {left:[1,3], right:[5,12], answer:[9,12]},
  {left:[2,9], right:[1,6], answer:[7,18]},
  {left:[3,8], right:[5,12], answer:[19,24]},
  {left:[1,12], right:[1,4], answer:[1,3]}
];
const practiceUrl = pageUrl + '?start=strips#practice';

async function answerSum(lesson, numerator, denominator) {
  await lesson.locator('#fs-top').fill(String(numerator));
  await lesson.locator('#fs-bottom').fill(String(denominator));
  await lesson.locator('#fs-bottom').press('Enter');
}

async function checkFirstAction(lesson, width) {
  const box = await lesson.locator('form button').boundingBox();
  assert(box && box.y >= 0 && box.y + box.height <= 640,
    'Первая кнопка при ширине ' + width + ' должна помещаться на экране высотой 640, координаты: ' + JSON.stringify(box));
}

async function checkPractice(page, lesson, width) {
  // A pupil opening the homework link for the first time has no introductory result.
  await page.goto(practiceUrl);
  await lesson.locator('#fs-top').waitFor();
  await checkFirstAction(lesson, width);
  await lesson.locator('#fs-top').fill('2');
  await page.reload();
  assert.equal(await lesson.locator('#fs-top').inputValue(), '2');
  await lesson.getByRole('link', {name:'К вводному разбору'}).click();
  await lesson.locator('#fs-parts').fill('10');
  await lesson.locator('#fs-parts').press('Enter');
  await page.goto(practiceUrl);
  assert.equal(await lesson.locator('#fs-top').inputValue(), '2');
  for (const [i, task] of practiceCases.entries()) {
    if (i) await lesson.locator('.fs-next').click();
    const [a,b] = task.left, [c,d] = task.right;
    const fractions = await lesson.locator('.fs-expression .fs-frac').allTextContents();
    assert.deepEqual(fractions.map(t => t.trim()), [a + '/' + b, c + '/' + d]);
    const [n,k] = task.answer;
    assert.equal(n*b*d, (a*d+b*c)*k);
    if (i === 0) {
      await answerSum(lesson, 3, 6);
      assert(await lesson.locator('#fs-top').isVisible());
      assert.match(await lesson.locator('[role=status]').innerText(), /числител|домнож|привед|привес|дополнительн/i);
    }
    if (i === 1 && width === 320) {
      await lesson.getByRole('button', {name:'Показать полоски'}).click();
      await lesson.locator('#fs-parts').fill('30');
      await lesson.locator('#fs-parts').press('Enter');
      await lesson.locator('#fs-left').fill('5');
      await lesson.locator('#fs-right').fill('9');
      await lesson.locator('#fs-right').press('Enter');
    }
    await answerSum(lesson,n,k);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Горизонтальная прокрутка после примера ' + (i + 1) + ' при ширине ' + width);
  }
  await page.reload();
  const restart = lesson.getByRole('button', {name:'Начать серию заново'});
  await restart.waitFor();
  const totals = await lesson.locator('.fs-totals li').allTextContents();
  assert.deepEqual(totals, width === 320
    ? ['С первой попытки: 6', 'После исправления: 1', 'С полосками: 1']
    : ['С первой попытки: 7', 'После исправления: 1', 'С полосками: 0']);
  await restart.click();
  await lesson.locator('#fs-top').waitFor();
  assert.equal(await lesson.locator('#fs-top').inputValue(), '');
  await lesson.getByRole('link', {name:'К вводному разбору'}).click();
  assert.equal(await lesson.locator('#fs-parts').inputValue(), '10');
}

// Recompute each target independently, then take the common wrong turns before solving.
async function checkHints(page, lesson, [a,b], [c,d]) {
  const field = id => lesson.locator('#fs-' + id);
  const notice = () => lesson.locator('[role=status]').innerText();
  const hint = () => lesson.locator('.fs-hint').click();
  const submit = async (id, value) => {
    await field(id).fill(String(value));
    await field(id).press('Enter');
  };
  let m = 1;
  while (m % b || m % d) m++;
  const x = a*m/b, y = c*m/d;
  assert.equal(await lesson.locator('.fs-seam').count(), b+d-2, 'both original grids are visible');
  for (const k of [Math.max(b,d), b+d, b*d]) {
    await lesson.locator('.fs-choices summary').click();
    await lesson.locator('[data-trial="' + k + '"]').click();
    assert.equal(await field('parts').inputValue(), String(k));
    const split = [b,d].filter(n => k % n !== 0);
    assert.equal(await lesson.locator('.fs-split').count(), k <= 60 ? split.length : 0);
    const message = await notice();
    if (split.length) assert.match(message, /внутри/);
    else assert.match(message, k === m ? /Оба края на линиях/ : /Подходит!/);
    assert(message.includes(String(Math.min(b,d))));
  }
  await submit('parts', m);
  await submit('left', '');
  assert.match(await notice(), /целое число/);
  for (const [id,n,k,answer,row] of [['left',a,b,x,'верхнюю'],['right',c,d,y,'нижнюю']]) {
    await submit(id, n === answer ? m : n);
    assert((await notice()).includes(row));
    assert.equal(await lesson.locator('.fs-row.fs-focus .fs-frac').textContent(), n + '/' + k);
    await hint();
    const help = await notice();
    assert(help.includes(row));
    assert(k === m ? help.includes('Размер клетки') : help.includes(m + ' : ' + k + ' = ' + m/k));
    await field(id).fill(String(answer));
  }
  await field('right').press('Enter');
  assert.deepEqual(await lesson.locator('.fs-converted .fs-frac').allTextContents(), [x+'/'+m,y+'/'+m]);
  await hint();
  assert((await notice()).includes(x + ' и ' + y + '.'));
  await answerSum(lesson,a+c,b+d);
  assert((await notice()).includes(b + ' + ' + d + ' = ' + (b+d)));
  await answerSum(lesson,a+c,m);
  assert.match(await notice(), /сумма старых числителей/);
  await answerSum(lesson,x+y,m);
  assert.equal(await lesson.locator('.fs-hint').count(), 0);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function checkRemediation(page, lesson) {
  await page.evaluate(() => localStorage.clear());
  await page.goto(pageUrl + '?start=strips');
  await lesson.locator('#fs-parts').waitFor();
  await checkHints(page,lesson,[1,4],[1,6]);
  await answerSum(lesson,'0000059',18);
  assert.match(await lesson.locator('[role=status]').innerText(), /шести цифр/);
  await lesson.locator('#fs-top').fill('4');
  await lesson.locator('.fs-support').click();
  await page.reload();
  await lesson.locator('.fs-unassist').click();
  assert.equal(await lesson.locator('#fs-top').inputValue(), '4');
  assert.equal(await lesson.locator('#fs-bottom').inputValue(), '18');
  await lesson.locator('.fs-support').click();
  await checkHints(page,lesson,[1,6],[1,9]);
  for (const [i,{left,right}] of practiceCases.entries()) {
    await lesson.locator('.fs-next').click();
    if (i < 6) {
      await lesson.locator('.fs-support').click();
      await checkHints(page,lesson,left,right);
      continue;
    }
    assert.match(await lesson.locator('h1').innerText(), /Без подсказок/);
    assert.equal(await lesson.locator('.fs-support,.fs-bars,.fs-hint,.fs-choices,.fs-review').count(), 0);
    await answerSum(lesson, left[0]+right[0], left[1]+right[1]);
    assert.equal(await lesson.locator('[role=status]').innerText(), 'Ответ пока не совпал. Проверь свою запись или отложи пример до разбора.');
    if (i === 6) {
      await lesson.locator('.fs-skip').click();
      assert.equal(await lesson.locator('.fs-review,.fs-expression').count(), 0);
    } else {
      assert.match(await lesson.locator('.fs-question').innerText(), /книги/);
      await answerSum(lesson,1,3);
    }
  }
  await page.reload();
  await lesson.locator('.fs-totals').waitFor();
  assert.deepEqual(await lesson.locator('.fs-totals li').allTextContents(),
    ['С первой попытки: 0', 'После исправления: 1', 'С полосками: 6', 'Отложено: 1']);
  assert.equal(await lesson.locator('.fs-review').count(), 8);
  for (const [i,{left:[a,b],right:[c,d]}] of practiceCases.entries()) {
    const review = lesson.locator('.fs-review').nth(i);
    await review.locator('summary').click();
    const [n,k] = (await review.locator('.fs-expression .fs-frac').last().textContent()).split('/').map(Number);
    assert.equal(n*b*d,(a*d+b*c)*k);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
}

async function exercise(browser, width) {
  const page = await browser.newPage({viewport:{width, height:640}});
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = path.resolve(root, '.' + url.pathname);
    if (!file.startsWith(root + path.sep)) return route.abort();
    try {
      await route.fulfill({body:await fs.readFile(file), contentType:mime[path.extname(file)] || 'application/octet-stream'});
    } catch { await route.fulfill({status:404, body:''}); }
  });
  const lesson = page.locator('#fs-entry');
  const field = name => lesson.locator('#fs-' + name);
  const fill = (name, value) => field(name).fill(String(value));
  const check = () => lesson.locator('form button').click();
  const notice = () => lesson.locator('[role=status]').innerText();
  try {
    await checkPractice(page, lesson, width);
    if (width === 320) await checkRemediation(page, lesson);
    await page.evaluate(() => localStorage.clear());
    await page.goto('about:blank');
    await page.goto(pageUrl + '?start=strips');
    await field('parts').waitFor();
    assert(await page.locator('#view-home').isHidden());
    const nav = page.locator('nav.oge-wayfinding');
    assert(await nav.evaluate(el => Boolean(document.querySelector('#fs-entry').compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)));
    assert.deepEqual(await nav.locator('a').evaluateAll(xs => xs.map(el => el.getAttribute('href'))), ['/trainers/oge-course/', '/']);
    assert.equal(await field('parts').inputValue(), '');
    await checkFirstAction(lesson, width);
    for (const [grid, feedback, lines] of [[10,'внутри',18],[24,'Подходит!',46],[4,'нижней',6]]) {
      await fill('parts', grid);
      await check();
      assert((await notice()).includes(feedback));
      assert.equal(await lesson.locator('.fs-seam').count(), lines);
    }
    await fill('parts', 12);
    await field('parts').press('Enter');
    await fill('left', 3);
    await fill('right', 1);
    await check();
    assert((await notice()).includes('нижнюю'));
    await page.reload();
    assert.equal(await field('left').inputValue(), '3');
    assert.equal(await field('right').inputValue(), '1');
    assert((await notice()).includes('нижнюю'));
    await fill('right', 2);
    await check();
    assert(await lesson.locator('.fs-combined').isVisible());
    await fill('top', 10);
    await fill('bottom', 24);
    await check();
    assert.equal(await lesson.locator('.fs-bars').count(), 0);
    if (width === 320) {
      await fill('top', 2);
      await fill('bottom', 15);
      await check();
      assert((await notice()).includes('Сложены знаменатели'));
      await lesson.getByRole('button', {name:'Показать полоски'}).click();
      await fill('parts', 36);
      await check();
      assert((await notice()).includes('Подходит!'));
      await fill('parts', 18);
      await check();
      await fill('left', 3);
      await fill('right', 2);
      await check();
    }
    await fill('top', 5);
    await fill('bottom', 18);
    await check();
    await page.reload();
    await lesson.getByText('Оба примера решены').waitFor();
    assert((await lesson.innerText()).includes(width === 320 ? 'с полосками' : 'с первой попытки'));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await lesson.getByRole('link', {name:/Разложить знаменатели столбиком/}).click();
    await page.locator('#fg-select').waitFor();
    assert.equal(await lesson.count(), 0);
    await page.getByText('Начать с двух дробных полосок').click();
    await lesson.getByText('Оба примера решены').waitFor();
    await lesson.locator('.fs-next').click();
    await field('top').waitFor();
    await answerSum(lesson,5,6);
    await lesson.getByRole('link', {name:'К результату первых двух'}).click();
    await lesson.getByText('Оба примера решены').waitFor();
    await lesson.locator('.fs-next').click();
    await field('top').waitFor();
    await page.reload();
    await lesson.getByRole('heading', {name:'Самостоятельный пример 2 из 8'}).waitFor();
    assert.equal(await field('top').inputValue(), '');
    await page.goto(pageUrl + '?start=strips&board=1');
    assert.equal(await lesson.count(), 0);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

async function checkFractionStripRoutes(browser) {
  for (const width of [320, 390, 1280]) await exercise(browser, width);
}

module.exports = {checkFractionStripRoutes};
if (require.main === module) {
  (async () => {
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    try {
      await checkFractionStripRoutes(browser);
      console.log('FRACTION_STRIPS_OK (320, 390, 1280)');
    } finally { await browser.close(); }
  })().catch(err => { console.error(err); process.exitCode = 1; });
}
