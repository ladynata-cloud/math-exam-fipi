'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const origin = 'https://mathexam.space';
const catalog = '/books/oge-links.html';
const proof = '/geometry-course/trainers/ch2-p1-t3-proof-sas.html';
const tangent = '/geometry-course/atlas/chords-tangent.html';
const types = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml'};

async function openPrinted(page, entry) {
  await page.goto(origin + catalog);
  await page.locator('article a.go[href="' + entry + '"]').click();
  assert.equal(new URL(page.url()).pathname, entry);
}
// A late redraw from the first wrong card used to replace all three
// quiz options after a fast transition. Keep the normal click path too.
async function checkFastProof(page, entry) {
  await page.goto(entry);
  await page.evaluate(() => {
    const pick = text => {
      const card = [...document.querySelectorAll('#pool button')].find(b => b.textContent.startsWith(text));
      if (!card) throw Error('Missing proof card ' + text);
      card.click();
    };
    for (const text of ['Измерим стороны', 'Так как ∠A', 'AB = A₁B₁, поэтому',
      'AC = A₁C₁, поэтому', 'Точки B и C', 'Треугольники полностью']) pick(text);
    document.querySelector('#nextBtn').click();
  });
  const question = page.getByRole('button', {name: /^Если равный угол лежит не между/});
  assert(await question.isVisible(), 'Quiz should open immediately');
  // Span the original 420 ms timer, even if the question was initially visible.
  await page.waitForTimeout(650);
  assert(await question.isVisible(), 'Old distractor erased the quiz');
  assert.equal(await page.locator('#pool button').count(), 3);
  const wrong = page.getByRole('button', {name: /^Без разницы/});
  await wrong.click();
  assert(await wrong.isDisabled());
  assert(await page.locator('#fin').isHidden());
  await question.click();
  assert.match(await page.locator('#finLbl').innerText(), /Ошибок по пути: 2\./);
  await page.getByRole('button', {name: 'Собрать ещё раз'}).click();
  assert(await page.getByRole('button', {name: /Измерим стороны/}).isEnabled());
}
async function finishProof(page) {
  await page.getByRole('button', {name: /Измерим стороны/}).click();
  await page.getByRole('button', {name: /Подсказка/}).click();
  for (const step of [/^Так как ∠A/, /^AB = A₁B₁, поэтому/, /^AC = A₁C₁/, /^Точки B и C совпали/, /^Треугольники полностью/]) {
    await page.getByRole('button', {name: step}).click();
  }
  await page.getByRole('button', {name: /Дальше/}).click();
  await page.getByRole('button', {name: /^Если равный угол лежит не между/}).click();
}
async function finishTangent(page) {
  await page.locator('.stage-nav button').last().click();
  await page.getByRole('button', {name: 'Завершить занятие'}).click();
}
async function checkPractice(page, number, answer, route) {
  const section = page.locator('section[aria-labelledby="oge' + number + '-written"]');
  const solution = section.locator('details p').last();
  assert(await section.isVisible());
  assert.equal(await solution.isVisible(), false);
  assert(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'No horizontal scrolling within the exercise');
  const [support] = await Promise.all([page.waitForEvent('popup'), section.getByRole('link').click()]);
  await support.waitForLoadState('domcontentloaded');
  assert.equal(new URL(support.url()).searchParams.get('route'), route);
  if (number === 24) {
    await support.getByRole('button', {name: /тр[её]м сторонам/i}).click();
  } else {
    await support.locator('#skill-answer').fill('12');
  }
  await support.locator('[data-action="check"]').click();
  await support.locator('.feedback.good').waitFor();
  await support.close();
  assert.equal(await solution.isVisible(), false);
  await section.locator('summary').click();
  assert((await solution.innerText()).includes(answer));
}
async function checkProofSketch(context, url) {
  let page = await context.newPage();
  try {
    await page.goto(url);
    await page.locator('[data-stage="1"]').click();
    const investigation = page.locator('#geo-board');
    const originalPoints = await investigation.locator('.point-select option').count();
    await page.locator('[data-stage="5"]').click();
    const text = 'Радиус перпендикулярен касательной в точке касания.';
    await page.locator('#written').fill(text);
    await page.locator('[data-stage="2"]').click();
    const online = new URL(url).protocol === 'https:';
    const examLinks = page.locator('.layout ~ .exam-links');
    async function checkExamLinks() {
      if (!online) return;
      await examLinks.locator(':scope > [data-oge-school] + #oge-book-step + .bk-course').waitFor();
      assert.equal(await page.locator('[data-oge-school]').count(), 1);
      assert.equal(await examLinks.getByRole('heading', {level: 2}).first().innerText(), 'Где это встретится на экзамене');
    }
    await checkExamLinks();
    const sketch = () => page.locator('#proof-board');
    const openSketch = () => page.getByText('Свободное поле для чертежа к доказательству', {exact: true}).click();
    await openSketch();
    const initialPoints = await sketch().locator('.point-select option').count();
    const initialSegments = await sketch().locator('.object-select option').count();

    async function addPoint() {
      await sketch().getByText('Все инструменты и точный выбор', {exact: true}).click();
      await sketch().locator('[data-tool="point"]').click();
      await sketch().locator('.point-x').fill('320');
      await sketch().locator('.point-y').fill('85');
      await sketch().locator('[data-act="move"]').click();
    }
    await addPoint();
    const added = await sketch().locator('.point-select option').last().getAttribute('value');
    await sketch().locator('[data-tool="segment"]').click();
    for (const point of ['A', added]) {
      await sketch().locator('.point-select').selectOption(point);
      await sketch().locator('[data-act="select"]').click();
    }
    assert.equal(await sketch().locator('.object-select option').count(), initialSegments + 1);
    await page.locator('[data-stage="1"]').click();
    await checkExamLinks();
    assert.equal(await investigation.locator('.point-select option').count(), originalPoints);
    await page.locator('[data-stage="2"]').click();
    assert.equal(await sketch().locator('.object-select option').count(), initialSegments + 1);

    await page.close();
    page = await context.newPage();
    await page.goto(url);
    assert.equal(await sketch().locator('.point-select option').count(), initialPoints + 1);
    assert.equal(await sketch().locator('.object-select option').count(), initialSegments + 1);
    await openSketch();
    await sketch().locator('[data-act="reset"]').click();
    await page.reload();
    assert.equal(await sketch().locator('.object-select option').count(), initialSegments);
    assert.equal(await sketch().locator('.point-select option').count(), initialPoints);
    await page.locator('[data-stage="5"]').click();
    assert.equal(await page.locator('#written').inputValue(), text);
  } finally {
    await page.close();
  }
}
async function run() {
  const browser = await chromium.launch({executablePath: process.env.GEOMETRY_CHROMIUM || undefined, args: ['--no-sandbox']});
  try {
    for (const width of [320, 390, 1280]) {
      const context = await browser.newContext({viewport: {width, height: 820}});
      await context.route('https://**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        const pathname = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
        try {
          const body = await fs.readFile(path.join(root, pathname));
          return route.fulfill({body, contentType: types[path.extname(pathname)] || 'application/octet-stream'});
        } catch { return route.fulfill({status: 404, body: 'Not found'}); }
      });
      const page = await context.newPage();
      await openPrinted(page, proof);
      await checkFastProof(page, page.url());
      await openPrinted(page, proof);
      await finishProof(page);
      await checkPractice(page, 24, 'AB ∥ CD', 'route-second-n24-congruence');
      await page.getByRole('button', {name: 'Собрать ещё раз'}).click();
      assert(await page.locator('#pool').isVisible());
      await openPrinted(page, tangent);
      await finishTangent(page);
      assert((await page.locator('.fin .summary-grid').innerText()).includes('Можно дописать'));
      await checkPractice(page, 25, '24 см', 'task:n23-q-tangent');
      await page.getByRole('button', {name: 'Вернуться к работе'}).click();
      assert(await page.locator('#written').isVisible());
      await checkProofSketch(context, origin + tangent);
      await context.close();
    }
    if (process.env.GEOMETRY_OFFLINE_FOLDER) {
      const context = await browser.newContext({offline: true, viewport: {width: 390, height: 820}});
      const page = await context.newPage();
      for (const [id, file, finish, expected] of [[24, proof, finishProof, 'AB ∥ CD'], [25, tangent, finishTangent, '24 см']]) {
        const local = path.join(process.env.GEOMETRY_OFFLINE_FOLDER, file.slice('/geometry-course/'.length));
        if (id === 24) await checkFastProof(page, pathToFileURL(local).href);
        await page.goto(pathToFileURL(local).href);
        await finish(page);
        const section = page.locator('section[aria-labelledby="oge' + id + '-written"]');
        const solution = section.locator('details p').last();
        assert.equal(await solution.isVisible(), false);
        await section.locator('summary').click();
        assert((await solution.innerText()).includes(expected));
        assert.equal(new URL(await section.getByRole('link').getAttribute('href')).origin, origin);
      }
      await checkProofSketch(context, pathToFileURL(path.join(
        process.env.GEOMETRY_OFFLINE_FOLDER, tangent.slice('/geometry-course/'.length)
      )).href);
      await context.close();
      console.log('OGE_BOOK_GEOMETRY_OFFLINE_OK');
    }
    console.log('OGE_BOOK_GEOMETRY_WRITTEN_OK');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
