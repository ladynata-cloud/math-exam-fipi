'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function textbook(browser, origin, out) {
  const base = origin + '/geometry-course/textbook/';
  const task = (n, part = 1) => 'atanasyan-7-9-main-' + n + '-part-' + part;
  const point = n => 'atanasyan-7-9-theory-' + n + '-part-1';
  const context = await browser.newContext({viewport: {width:390, height:844}});
  await context.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const find = s => page.locator(s);
  const press = async item => {
    await item.evaluate(node => node.scrollIntoView({block:'center'}));
    await item.click();
  };
  const visible = async id => {
    await find('.lesson-permalink[href="#' + id + '"]').waitFor({state:'attached'});
    await find('.book-path').waitFor();
    assert.equal(new URL(page.url()).hash, '#' + id);
  };
  const open = async id => {
    await page.goto(base + '#' + id);
    await visible(id);
  };
  const focused = node => node.evaluate(n => n === document.activeElement);
  const proof = async () => {
    const first = find('[data-step="step-1"]');
    await press(find('[data-main-help] > summary'));
    await press(page.getByRole('button', {name:'Разобрать по шагам', exact:true}));
    await press(first.locator(':scope > details > summary'));
    await press(first.locator(':scope > details > details > summary'));
  };
  const dialog = async n => {
    const start = find('[data-book-theory="' + n + '"]').first();
    await press(start);
    const box = find('dialog.theory-dialog[data-theory="' + point(n) + '"]');
    await box.waitFor();
    await press(box.getByRole('button', {name:'Вернуться к задаче', exact:true}));
    await box.waitFor({state:'detached'});
    assert(await focused(start), 'Restore focus to the button in the same proof');
  };
  const home = () => press(page.getByRole('button', {name:'← Все материалы курса', exact:true}));
  const destination = async slug => assert.equal(await find('.book-practice').getAttribute('href'), '/geometry-course/#' + slug);
  const noOverflow = async () => assert(await page.evaluate(() =>
    [...document.querySelectorAll('.book-path,.book-point,[data-square-proof],.book-figure')].every(node =>
      !node.getClientRects().length || (node.getBoundingClientRect().right <= innerWidth + 1 &&
      node.getBoundingClientRect().left >= -1 && node.scrollWidth <= node.clientWidth + 1))));
  try {
    await page.goto(base);
    await find('#textbook-app[data-book-path] [data-grade-routes]').waitFor();
    await find('#catalog-kind').selectOption('exercise');
    await find('#catalog-collection').selectOption('main');
    await find('#catalog-chapter').selectOption('VIII');
    await find('#catalog-search').fill('№659');
    const start = find('[data-lesson="' + task(659, 2) + '"]');
    await press(start);
    await visible(task(659, 2));
    await destination('podobie');
    await find('#final-answer').fill('Сравню два угла');
    await proof();
    await dialog(66);
    await noOverflow();
    await press(find('.book-path a[href="#' + task(659, 3) + '"]'));
    await visible(task(659, 3));
    await destination('podobie');
    await home();
    assert.deepEqual(await page.evaluate(() =>
      ['search','kind','collection','chapter'].map(s => document.getElementById('catalog-' + s).value)),
      ['№659','exercise','main','VIII']);
    assert(await focused(start));
    await press(start);
    await visible(task(659, 2));
    assert.equal(await find('#final-answer').inputValue(), 'Сравню два угла');
    await home();

    // Preserve pagination, not just the search text.
    await find('#catalog-search').fill('');
    const pager = find('[data-catalog-ready] > nav');
    await press(pager.locator('button').last());
    const onSecondPage = await find('[data-lesson]').first().getAttribute('data-lesson');
    await press(find('[data-lesson]').first());
    await visible(onSecondPage);
    await home();
    assert.match(await pager.locator(':scope > span').textContent(), /^2 из (?:[2-9]|[1-9]\d+)$/);
    assert.equal(await pager.locator('.stereo-fraction').count(),0);
    assert(await focused(find('[data-lesson="' + onSecondPage + '"]')));

    await open(task(651));
    await destination('podobie');
    await press(find('.book-path button'));
    const entry = find('[data-route-card="' + task(651) + '"]');
    await entry.waitFor();
    assert(await focused(entry));
    assert.equal(await entry.evaluate(a => a.closest('[data-route-chapter]').dataset.routeChapter), 'VIII');
    await open(task(846));
    await proof();
    await dialog(59);

    // A direct permalink may arrive before the grade directory has ever mounted.
    await page.goto('about:blank');
    await page.setViewportSize({width:320, height:900});
    await open(task(847));
    await destination('podobie-sam');
    assert.equal(await find('[data-book-theory]').count(), 0);
    await find('#final-answer').fill('Углы при O вертикальные');
    await proof();
    const ratio = find('[data-book-theory="65"]');
    await press(ratio);
    await visible(point(65));
    await press(find('[data-book-resume]'));
    await visible(task(847));
    assert(await focused(ratio));
    assert.equal(await find('#final-answer').inputValue(), 'Углы при O вертикальные');
    for (let i = 0; i < 2; i++) await press(page.getByRole('button', {name:'Следующий шаг', exact:true}));
    const example = find('[data-step="step-3"] form');
    const areas = await example.locator('polygon').evaluateAll(shapes => shapes.map(p => {
      const [a,b,c] = [0,1,2].map(i => p.points.getItem(i));
      return Math.abs((b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x)) / (2*21*21);
    }));
    assert.deepEqual(areas, [4,25], 'The fresh question must have the given areas');
    await example.locator('input').fill('49');
    await press(example.locator('button'));
    assert.match(await example.locator('[role="status"]').innerText(), /совпал/);
    await noOverflow();

    await open(task(864));
    const alternate = find('[data-square-proof]');
    assert(!await alternate.isVisible());
    await press(find('[data-main-help] > summary'));
    await press(alternate.locator(':scope > summary'));
    for (const item of await alternate.locator('details > summary').all()) {
      if (!await item.evaluate(node => node.parentElement.open)) await press(item);
    }
    assert.equal(await alternate.locator('svg').count(), 2);
    assert.match(await alternate.innerText(), /CO = d√2 = a\/√2/);
    await noOverflow();
    await press(alternate.locator('[data-book-theory="80"]'));
    await visible(point(80));
    await press(find('[data-book-resume]'));
    await visible(task(864));
    assert(await focused(alternate.locator('[data-book-theory="80"]')));
    await page.screenshot({path:path.join(out, 'atanasyan-864-320.png')});
    await page.setViewportSize({width:1280, height:900});
    await open(task(862));
    await destination('podobie-krug');
    await noOverflow();
    await page.goto(base + '?board=1#' + task(659));
    await find('[data-main-model]').waitFor();
    assert.equal(await find('[data-book-path],.book-path').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PLANIMETRY_TEXTBOOK_OK');
  } finally {
    await context.close();
  }
};
