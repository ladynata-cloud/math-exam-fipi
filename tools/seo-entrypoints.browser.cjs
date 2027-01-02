'use strict';

// Public navigation only: local static files, isolated storage, no real accounts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { checkSectionWorkshop } = require('./sections-workshop-entry.cjs');
const root = path.resolve(__dirname, '..');
const targets = [
  '/trainers/oge-basics/multiplication-division/multiplication-mixed.html',
  '/trainers/oge-basics/multiplication-division/multiplication-pythagoras-table.html',
  '/trainers/oge-basics/multiplication-division/multiplication-tricks.html',
  '/trainers/grade6-nok.html',
  '/trainers/grade6-nod.html',
];
const legacy = ['index.html', 'pythagoras.html', 'times-9.html'];
const vilenkinUnits = {
  5: [[14, 'Деление с остатком'], [35, 'Общий знаменатель'],
    [44, 'Округление и прикидка'], [51, 'Транспортир и построения']],
  6: [[8, 'Наименьшее общее кратное'], [19, 'Пропорция'],
    [24, 'Положительные и отрицательные числа'], [43, 'Координатная плоскость']],
};
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

async function checkSearchEntries(page, origin, js) {
  const trainer = '/trainers/oge-basics/fraction-common-denominator.html';
  const topic = '/topics/obyknovennye-drobi/';
  const route = '/route/fractions/';
  const previousSize = page.viewportSize();
  await page.setViewportSize({width: 320, height: 640});
  for (const [url, heading] of [
    ['/', 'Тренажёры по математике'],
    [trainer, 'Дроби: общий знаменатель, сложение и вычитание'],
    [route, 'Сложение дробей'],
  ]) {
    await page.goto(origin + url);
    // The enhanced fractions view replaces the static panel, leaving its title hidden.
    const h1 = page.locator('h1:visible');
    assert(await h1.isVisible(), url);
    assert.equal(await h1.innerText(), heading);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://mathexam.space' + url);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), url);
    if (url === '/') {
      const entries = page.locator('#vybor .mx-doors > a:visible');
      assert.deepEqual(await entries.evaluateAll(nodes => nodes.map(a=>a.getAttribute('href'))),
        ['/catalog/?view=school','/catalog/?view=exam','/pedagogam/']);
      assert(await entries.evaluateAll(nodes=>nodes.every(a=>{
        const r=a.getBoundingClientRect();
        return r.x>=0 && r.right<=innerWidth+1 && r.height>=44 && r.bottom<=innerHeight+1;
      })), 'Every role has an accessible first-screen entrance');
    }
    if (url === '/' && js) {
      const button = page.locator('#atlas-part-5-6 article .at-main');
      const box = await button.boundingBox();
      assert(box && box.y + box.height <= 640, 'First answer fits on a 320×640 phone');
    } else if (url !== '/') {
      assert(await page.locator('a[href="' + topic + '"]').count() > 0, url);
      if (js && url === trainer) {
        assert.equal(await page.getByRole('heading', {level:1}).count(), 1);
        assert(await page.locator('.hero-copy :is(button,a)').evaluateAll(controls =>
          controls.length > 0 && controls.every(el => {
            el.focus();
            return document.activeElement !== el;
          })), 'Replaced panel cannot receive keyboard focus');
      }
      if (!js) {
        const exercise = page.locator(url === trainer ? '.hero-copy details' : '#work details');
        await exercise.locator('summary').press('Enter');
        assert(await exercise.locator('p').isVisible());
        assert.match(await exercise.innerText(), url === trainer ? /30 см|30 сантиметров/ : /пять двенадцатых/);
      }
    }
  }
  if (js) {
    // Going home from a lesson adds a Back button that changes header layout.
    await page.goto(origin + '/');
    await page.locator('header #mx-site-return').waitFor({state:'visible'});
    for (const [width, height] of [[320, 640], [1280, 768]]) {
      await page.setViewportSize({width, height});
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const box = await page.locator('#atlas-part-5-6 article .at-main').boundingBox();
      assert(box && box.y + box.height <= height, 'Return visit at ' + width + '×' + height + ' ' + JSON.stringify(box));
    }
    await page.setViewportSize({width: 320, height: 640});
  }
  const base = '/trainers/oge-basics/multiplication-division/';
  for (const from of ['/foundations/', '/mcko/', '/trainers/tablica-umnozheniya-trainer.html', base + 'division-path.html']) {
    await page.goto(origin + from);
    const target = base + (from.endsWith('/') ? 'multiplication-mixed.html' : '#multiplication-table');
    assert.equal(await page.locator('a[href="/trainers/multiplication-table/"]').count(), 0, from);
    if (from === '/mcko/') await page.locator('a[href="#class4"]').click();
    if (from === '/trainers/tablica-umnozheniya-trainer.html') {
      await page.getByText('Как связаны три примера', {exact:true}).click();
    }
    const link = page.locator('a[href="' + target + '"]').first();
    await link.click();
    await page.waitForURL(origin + target);
    if (target.includes('#')) assert.match(await page.locator(':target h2').innerText(), /таблицу умножения/);
  }
  await page.setViewportSize(previousSize);
  console.log('SEARCH_ENTRIES_OK: headings, fractions, multiplication, JS', js);
}

async function checkNews(page, origin, javaScriptEnabled) {
  const { items } = JSON.parse(fs.readFileSync(path.join(root, 'tools/novinki.json'), 'utf8'));
  await page.goto(origin + '/novinki/');
  const cards = page.locator('main a.card');
  assert.equal(await cards.count(), items.length);
  assert.deepEqual((await cards.evaluateAll(nodes => nodes.map(a => a.getAttribute('href')))).sort(),
    items.map(item => item.url).sort());
  for (const width of [320, 1280]) {
    await page.setViewportSize({width, height: 900});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Novinki overflow at ' + width);
    assert.equal(await cards.filter({visible:true}).count(), items.length);
    if (!javaScriptEnabled) {
      assert.equal(await page.locator('#controls').isVisible(), false);
      continue;
    }
    for (const button of await page.locator('#controls button[data-tag]').all()) {
      const tag = await button.getAttribute('data-tag');
      await button.press('Enter');
      for (const kind of ['new', 'updated', '']) {
        await page.locator('#kind').selectOption(kind);
        const expected = items.filter(item => (!tag || item.tags.split(' ').includes(tag)) &&
          (!kind || item.kind === (kind === 'new' ? 'Новое' : 'Обновлено')));
        assert.equal(await cards.filter({visible:true}).count(), expected.length);
        assert(await page.locator('main section').evaluateAll(sections => sections.every(section => {
          const count = section.querySelectorAll('a.card:not([hidden])').length;
          return section.hidden === !count && Number(section.querySelector('small').textContent) === count;
        })));
      }
    }
    await page.locator('#reset').click();
    await page.locator('#controls input').fill(items[0].title.toUpperCase());
    assert(await cards.filter({visible:true}).count() >= 1);
    await page.locator('#controls input').fill('not-a-mathexam-topic-923781');
    assert.equal(await cards.filter({visible:true}).count(), 0);
    await page.locator('#reset').press('Enter');
    assert.equal(await cards.filter({visible:true}).count(), items.length);
  }
  console.log('NOVINKI_OK', items.length, 'static links, 320/1280, JS', javaScriptEnabled);
}

async function checkCatalogPracticeGuide(page, origin, javaScriptEnabled) {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({width, height: 900});
    await page.goto(origin + '/trainers/');
    const heading = page.locator('main h1');
    assert.match(await heading.innerText(), /Каталог тренажёров по математике/);
    if (javaScriptEnabled) {
      const search = page.locator('#search');
      await search.fill('проценты, 6 класс');
      assert(await page.locator('#catalog [data-card]:visible').count() > 0);
      await page.locator('#catalog-reset').click();
    }
    const jump = page.locator('nav.topic-index a[href="#kak-zanimatsya"]');
    await jump.click();
    assert.equal(new URL(page.url()).hash, '#kak-zanimatsya');
    // A native anchor scrolls even when page scripts are off. Poll from Node
    // so the assertion does not rely on requestAnimationFrame in that page.
    const deadline = Date.now() + 30000;
    let previous, visibleAndSettled = false;
    do {
      const view = await page.evaluate(() => {
        const title = document.getElementById('kak-zanimatsya-title').getBoundingClientRect();
        const header = document.querySelector('header.site-header').getBoundingClientRect();
        return {top: title.top, bottom: title.bottom, header: header.bottom, height: innerHeight, scrollY};
      });
      visibleAndSettled = view.top >= view.header - 1 && view.bottom <= view.height &&
        view.bottom > view.top && view.top === previous?.top && view.scrollY === previous?.scrollY;
      previous = view;
      if (!visibleAndSettled) await new Promise(resolve => setTimeout(resolve, 80));
    } while (!visibleAndSettled && Date.now() < deadline);
    assert(visibleAndSettled, 'catalog guide obscured: ' + JSON.stringify({width, javaScriptEnabled, ...previous}));
    const guide = page.locator('#kak-zanimatsya');
    const links = guide.locator('a');
    assert.equal(await links.count(), 7);
    for (let i = 0; i < await links.count(); i++) {
      const link = links.nth(i);
      await link.scrollIntoViewIfNeeded();
      const rects = await link.evaluate(a => [...a.getClientRects()].map(r => ({left:r.left, right:r.right, width:r.width, height:r.height})));
      assert(rects.length && rects.every(r => r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= width + 1), 'catalog guide link fits ' + width);
    }
    const first = guide.locator('a[href="/route/fractions/"]');
    await Promise.all([page.waitForURL(url => url.pathname === '/route/fractions/'), first.click()]);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://mathexam.space/route/fractions/');
  }
  console.log('SEO_CATALOG_GUIDE_BROWSER_OK: 320/390/1280, real guide link and direct jump, JavaScript ' + javaScriptEnabled);
}

async function checkWorkshopEntrance(page, origin, javaScriptEnabled) {
  const path = '/trainers/discovery-workshop.html';
  const canonical = 'https://mathexam.space' + path;
  await page.goto(origin + '/trainers/');
  if (javaScriptEnabled) await page.locator('#search').fill('сечения куба');
  await page.locator('#catalog a[href="' + path + '"]').click();
  assert.equal(page.url(), origin + path);
  assert.match(await page.title(), /Математическая мастерская/);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonical);
  await page.getByRole('link', {name: 'Все тренажёры', exact: true}).click();
  assert.equal(page.url(), origin + '/trainers/');
  if (!javaScriptEnabled) return;

  await checkSectionWorkshop(page, origin, path, canonical);

  await page.goto(origin + '/');
  await page.locator('#home-title[href="#laboratoriya"]').click();
  await page.locator('#mxq-riddle').waitFor({state:'visible'});
  // The original scene and the switchable home card share one practice URL.
  const practice = await page.locator('#section3d a.mx-practice').getAttribute('href');
  assert.equal(practice, path + '?topic=section&start=practice');
  const cardLink = page.locator('a#mxq-seniorLink');
  await page.locator('#mxq-toWave').click();
  assert.equal(await cardLink.evaluate(a => a.href), origin + '/ege-profil/trainers/trigonometry.html#sine-wave');
  await page.locator('#mxq-toCube').click();
  assert(await cardLink.isVisible());
  assert.equal(await cardLink.evaluate(a => a.href), origin + practice);
  await page.goto(origin + practice);
  assert.match(await page.title(), /Сечения куба/);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonical);
  assert.equal(await page.locator('#practice').isVisible(), true);
  // x + y + z = 0.5 crosses the three edges at the origin.
  await page.locator('#answer').fill('3');
  await page.locator('#check').click();
  assert.equal(await page.locator('#feedback').getAttribute('class'), 'feedback ok');
}

async function checkRootSelection(page, origin, javaScriptEnabled) {
  const entry = origin + '/ege-profil/trigonometry/';
  await page.goto(origin + '/pedagogam/');
  await page.locator('#library-guides > summary').click();
  await page.getByRole('link', {name: 'ЕГЭ №13. Отбор корней на окружности', exact: true}).click();
  assert.equal(page.url(), entry);
  assert.match(await page.title(), /ЕГЭ №13.*отбор корней/);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://mathexam.space/ege-profil/trigonometry/');

  const sample = page.locator('#root-selection');
  const practice = sample.getByRole('link', {name: 'Тренировать отбор корней'});
  const pdf = sample.getByRole('link', {name: /Скачать лист и ключ/});
  for (const width of [320, 1280]) {
    await page.setViewportSize({width, height: 900});
    for (const link of [practice, pdf]) {
      const box = await link.boundingBox();
      assert(box && box.width > 0 && box.x >= -1 && box.x + box.width <= width + 1);
    }
  }
  assert.equal(await page.locator('main h1').count(), 1);
  await sample.getByText('Как увидеть оба угла?', {exact: true}).click();
  await sample.getByText('Сверить корни и проверить границы', {exact: true}).click();
  assert.equal(await sample.locator('math').count(), 2);
  assert(await sample.locator('math').last().isVisible());
  const file = await page.request.get(new URL(await pdf.getAttribute('href'), entry).href);
  assert.equal(file.status(), 200);
  assert.equal((await file.body()).subarray(0, 5).toString(), '%PDF-');

  const target = origin + '/ege-profil/part-two/index.html#fipi/2027/13/school/interval';
  await Promise.all([page.waitForURL(target), practice.click()]);
  if (javaScriptEnabled) {
    await page.getByRole('heading', {name: 'Отобрать корни на заданном отрезке', exact: true}).waitFor();
    await page.goto(entry + '#report');
    await page.getByRole('link', {name: 'К заданиям', exact: true}).click();
    await practice.waitFor({state: 'visible'});
    assert.equal(await sample.count(), 1);
    assert(await practice.isVisible());
  }
}

async function checkVilenkinEntrances(page, origin, javaScriptEnabled) {
  for (const grade of [5, 6]) {
    const id = `vilenkin${grade}`;
    const entry = `/courses/vilenkin-${grade}/`;
    const course = `/school/index.html?course=${id}#course/${id}`;
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(`${origin}/courses/`);
    const card = page.locator('article').filter({ has: page.locator(`h2 a[href="${entry}"]`) });
    assert.equal(await card.locator(`a[href="${course}"]`).isVisible(), true,
      `${id}: preserve the direct route from the catalog`);
    const board = await card.getByRole('link', { name: 'Открыть на доске' }).getAttribute('href');
    assert.equal(new URL(board, origin).searchParams.get('trainer'), course,
      `${id}: the board must still open the existing workshop route`);
    await Promise.all([page.waitForURL(origin + entry), card.locator('h2 a').click()]);

    const heading = page.locator('main h1');
    assert.equal(await heading.count(), 1);
    assert.match(await heading.innerText(), /Виленкин/);
    assert.match(await heading.innerText(), new RegExp(`${grade}\\s*класс`));
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),
      `https://mathexam.space${entry}`);
    for (const [unit, title] of vilenkinUnits[grade]) {
      const target = `/school/index.html?course=${id}#v${grade}-unit/${unit}`;
      const topic = page.locator(`#topics a[href="${target}"]`);
      assert.equal(await topic.isVisible(), true, `${id}: visible link to unit ${unit}`);
      if (javaScriptEnabled) {
        await Promise.all([page.waitForURL(origin + target), topic.click()]);
        assert.equal(await page.locator('#main h1').innerText(), title);
        await page.goto(origin + entry);
      }
    }
    const start = page.getByRole('link', { name: 'Открыть курс', exact: true });
    assert.equal(await start.isVisible(), true);
    assert.equal(await start.getAttribute('href'), course);
    if (!javaScriptEnabled) continue;

    await Promise.all([page.waitForURL(origin + course), start.click()]);
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex,nofollow');
    const next = page.getByRole('button', { name: 'Продолжить обучение', exact: true });
    const lesson = await next.getAttribute('data-value');
    assert(lesson.startsWith(`v${grade}f-`), `${id}: expected a lesson from this course`);
    const savedUrl = `${origin}/school/index.html?course=${id}#lesson/${lesson}`;
    await Promise.all([page.waitForURL(savedUrl), next.click()]);
    await page.locator('[data-cmd="mode"][data-value="practice"]').click();
    // A recognized, wrong number records a mathematical attempt; a format error does not.
    await page.locator('#answer').fill('-999');
    await page.getByRole('button', { name: 'Проверить', exact: true }).click();
    const savedAttempt = () => page.evaluate(() =>
      JSON.parse(localStorage.getItem(window.WorkshopState.KEY)).events.at(-1));
    const attempt = await savedAttempt();
    assert.equal(attempt.skill, lesson);
    assert.equal(attempt.mode, 'practice');
    assert.equal(attempt.correct, false);

    // A saved lesson URL still opens the same lesson with its history in the browser.
    const lessonHeading = await page.locator('#main h1').innerText();
    await page.goto(origin + entry);
    await page.goto(savedUrl);
    assert.equal(await page.locator('#main h1').innerText(), lessonHeading);
    assert.equal(await page.locator('#answer').isVisible(), true);
    assert.deepEqual(await savedAttempt(), attempt);
  }
  console.log(`SEO_VILENKIN_ENTRANCES_OK: two catalog entrances, eight topic links and original workshop routes, JavaScript ${javaScriptEnabled}`);
}

async function checkLearningEntries(page, origin, javaScriptEnabled) {
  const textbook = '/courses/vilenkin-6-part-1/textbook.html';
  const units = ['units-A', 'units-B', 'units-C', 'units-D', 'supplement-lcm-multi'].flatMap(name =>
    JSON.parse(fs.readFileSync(path.join(root, 'courses/vilenkin-6-part-1/textbook-data', name + '.json'), 'utf8')));
  await page.setViewportSize({width: 360, height: 800});
  await page.goto(origin + textbook);
  if (!javaScriptEnabled) {
    const links = page.locator('#book a[href^="#unit/"]');
    assert.deepEqual(await links.evaluateAll(items => items.map(a => a.hash)), units.map(u => '#unit/' + u.id));
    for (const unit of units) {
      const content = await page.locator('[id="unit/' + unit.id + '"]').innerText();
      const rule = unit.rules[0].text.replace(/\[\[([^\]]+)\]\]/g, '$1');
      assert(content.includes(unit.title) && content.includes(rule), 'static unit ' + unit.id);
    }
  }
  for (const id of [1, 19, 1008]) {
    const unit = units.find(u => u.id === id);
    await page.goto(origin + textbook + '#unit/' + id);
    const heading = javaScriptEnabled ? page.locator('main h1') : page.locator(':target h3');
    await page.waitForFunction(title => document.querySelector('main h1')?.textContent === title ||
      document.querySelector(':target h3')?.textContent.includes(title), unit.title);
    assert((await heading.innerText()).includes(unit.title));
  }

  const decimal = '/trainers/desyatichnye-drobi-level-1.html';
  await page.goto(origin + '/topics/');
  await page.locator('a[href="' + decimal + '"]').click();
  assert.equal(new URL(page.url()).pathname, decimal);
  assert.equal(await page.locator('#quiz').isVisible(), javaScriptEnabled);
  if (javaScriptEnabled) {
    await page.locator('#task').filter({hasText:'7,6 + 4,8'}).waitFor();
    await page.locator('#ans').fill('12,4');
    await page.locator('#check').click();
    assert.equal(await page.locator('#fb').innerText(), 'Верно!');
  }
  await page.getByText('Сверить решение', {exact: true}).click();
  assert((await page.locator('details[open]').innerText()).includes('3,45'));
  await page.locator('a[href="/trainers/oge-basics/decimal-add-subtract.html"]').click();
  assert.equal(new URL(page.url()).pathname, '/trainers/oge-basics/decimal-add-subtract.html');

  for (const destination of ['/equations/linear-pilot/', '/trainers/oge-task9-equations.html']) {
    await page.goto(origin + '/topics/lineynye-uravneniya/');
    await page.locator('.topic-hero a[href="' + destination + '"]').click();
    assert.equal(new URL(page.url()).pathname, destination);
    assert.match(await page.locator('h1').first().innerText(), /уравнен/i);
  }
  console.log('SEO_FIRST_LEARNING_ENTRIES_OK: JavaScript ' + javaScriptEnabled);
}

(async () => {
  let browser;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}) });
    for (const javaScriptEnabled of [true, false]) {
      const context = await browser.newContext({ javaScriptEnabled });
      await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await checkSearchEntries(page, origin, javaScriptEnabled);
      await checkNews(page, origin, javaScriptEnabled);
      await checkRootSelection(page, origin, javaScriptEnabled);
      await checkWorkshopEntrance(page, origin, javaScriptEnabled);
      await checkCatalogPracticeGuide(page, origin, javaScriptEnabled);
      await checkLearningEntries(page, origin, javaScriptEnabled);
      await checkVilenkinEntrances(page, origin, javaScriptEnabled);
      for (let i = 0; i < legacy.length; i++) {
        await page.goto(`${origin}/trainers/multiplication-table/${legacy[i]}?source=compat-check#saved-route`, { waitUntil: 'commit' });
        await page.waitForURL(url => url.pathname === targets[i]);
        const url = new URL(page.url());
        assert.equal(url.search, javaScriptEnabled ? '?source=compat-check' : '');
        assert.equal(url.hash, javaScriptEnabled ? '#saved-route' : '');
        assert((await page.locator('h1').first().innerText()).trim());
      }
      for (const width of [320, 390, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        for (const [source, target] of [
          ['/trainers/oge-course/', '/oge/variants/2027/'],
          ['/articles/stroynost-kursa-geometrii/', '/geometry-course/first-steps/'],
        ]) {
          await page.goto(origin + source);
          const link = page.locator(`a[href="${target}"]`);
          assert.equal(await link.count(), 1, `${source}: one direct practice entrance`);
          assert.equal(await link.isVisible(), true);
          await link.scrollIntoViewIfNeeded();
          const rects = await link.evaluate(a => [...a.getClientRects()].map(r => ({left:r.left, right:r.right, width:r.width, height:r.height})));
          assert(rects.length && rects.every(r => r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= width + 1), `${source}: practice link fits ${width}px`);
          await Promise.all([page.waitForURL(url => url.pathname === target), link.click()]);
          assert((await page.locator('h1').first().innerText()).trim());
          assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://mathexam.space' + target);
        }
        console.log(`SEO_PRACTICE_ENTRANCES_OK: two actual clicks, ${width}px, JavaScript ${javaScriptEnabled}`);
        for (const target of targets) {
          await page.goto(`${origin}/trainers/`);
          const links = page.locator('#catalog .actions a');
          const hrefs = await links.evaluateAll(elements => elements.map(a => new URL(a.href).pathname));
          const index = hrefs.indexOf(target);
          assert(index >= 0, `missing catalog destination: ${target}`);
          await Promise.all([page.waitForURL(url => url.pathname === target), links.nth(index).click()]);
          assert((await page.locator('h1').first().innerText()).trim());
          if (javaScriptEnabled && target.includes('grade6-')) {
            await page.locator('#trainer button').first().waitFor();
            assert.equal(await page.locator('.public-explanation').isVisible(), true);
            await page.goto(`${origin}/trainers/`);
            await page.setContent(`<iframe title="Embedded practice" src="${origin}${target}" style="width:100%;height:800px"></iframe>`);
            const frame = page.frameLocator('iframe');
            await frame.locator('#trainer button').first().waitFor();
            assert.equal(await frame.locator('.public-explanation').isVisible(), false);
          }
        }
      }
      for (const width of [320, 390, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        for (const catalog of ['/geometry-course/', '/grade7/']) {
          for (const target of ['/geometry-course/first-steps/', '/geometry-course/ichenskaya-7-works/']) {
            await page.goto(origin + catalog);
            const link = page.locator(`a[href="${catalog === '/grade7/' ? '..' + target : target.replace('/geometry-course/', '')}"]`).first();
            assert.equal(await link.isVisible(), true, `${catalog}: visible link to ${target}`);
            await link.scrollIntoViewIfNeeded();
            const rects = await link.evaluate(a => [...a.getClientRects()].map(r => ({left:r.left, right:r.right, width:r.width, height:r.height})));
            assert(rects.length && rects.every(r => r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= width + 1), `${catalog}: link fits ${width}px`);
            await Promise.all([page.waitForURL(url => url.pathname === target), link.click()]);
            assert((await page.locator('h1').first().innerText()).trim());
            assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://mathexam.space' + target);
          }
        }
      }
      assert.deepEqual(errors, [], 'public navigation must not raise JavaScript errors');
      await context.close();
    }
    console.log('SEO_ENTRYPOINTS_BROWSER_OK: 6 compatibility routes, 30 trainer catalog clicks and 24 grade-seven geometry course clicks; 320/390/1280 px; JavaScript on/off; course link bounds and canonicals; public/embedded NOK/NOD.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
