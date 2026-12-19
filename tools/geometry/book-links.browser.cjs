'use strict';
// Run against a static server serving the checkout, e.g. python3 -m http.server 3113
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const origin = new URL(process.env.GEOMETRY_BASE_URL || 'http://127.0.0.1:3113/').origin;
const courses = origin + '/courses/#plane';
const links = [
  {
    course: 'course', alias: 'ravenstvo', file: 'triangle-signs', other: 'segments',
    title: 'Признаки равенства и соответствие вершин', text: 'Три равных угла гарантируют равенство треугольников?',
    action: async p => {
      await p.locator('.research-predict select').selectOption({label: 'Нет, размер может различаться'});
      await p.locator('.research-predict button').press('Enter');
      assert.ok(await p.locator('.research-controls').isVisible());
    }
  },
  {
    course: 'merzlyak', alias: 'podobie', file: 'merzlyak-base-8-13', other: 'merzlyak-base-7-2',
    title: 'Первый признак подобия треугольников', text: 'Два треугольника с одним одинаковым углом обязательно подобны.',
    action: async p => {
      await p.locator('#diagnosis').fill('Углы 30°, 60°, 90° и 30°, 70°, 80° дают контрпример.');
      await p.locator('[data-action="diagnosis"]').press('Enter');
      assert.match(await p.locator('#diagnosis-feedback').innerText(), /Одной пары равных углов недостаточно/);
    }
  },
  {
    course: 'pogorelov', alias: 'podobie-krug', file: 'pogorelov-base-9-108', other: 'pogorelov-base-9-107',
    hash: '#chords', title: 'Углы и произведения отрезков', text: 'Произведения отрезков хорд',
    action: async p => {
      assert.equal(await p.locator('#lesson h2').innerText(), 'Произведения отрезков хорд');
      assert.match(await p.locator('#lesson').innerText(), /Хорды AB и CD пересекаются внутри окружности в P/);
      await p.locator('[data-proof=s3]').press('Enter');
      assert.match(await p.locator('#proof-feedback').innerText(), /Сначала установи факт/);
      await p.getByRole('button', {name: '∠APC=∠DPB', exact: true}).press('Enter');
      await p.locator('#reason-choice').selectOption({label: 'Вертикальные углы.'});
      await p.locator('[data-action="reason-check"]').press('Enter');
      assert.match(await p.locator('.proof-list').innerText(), /Вертикальные углы/);
    }
  }
];

async function checkLesson(p, link, url) {
  await p.waitForURL(url);
  const title = p.locator('h1');
  assert.ok(await title.isVisible());
  assert.equal(await title.innerText(), link.title);
  assert.ok((await p.locator('#lesson').innerText()).includes(link.text), url);
  assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),
    'https://mathexam.space' + new URL(url).pathname);
  assert.equal(await p.locator('meta[name=robots][content*=noindex]').count(), 0);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url);
  await p.emulateMedia({media: 'print'});
  assert.ok(await title.isVisible() && await p.locator('#lesson h2').first().isVisible());
  await p.emulateMedia({media: 'screen'});
}

async function scenario(browser, link, width, mode) {
  const base = origin + '/geometry-' + link.course + '/';
  const lesson = base + 'atlas/' + link.file + '.html';
  const target = lesson + (link.hash || '');
  const other = base + 'atlas/' + link.other + '.html';
  const query = '?grade=8&from=book';
  const p = await browser.newPage({viewport: {width, height: 840}, reducedMotion: 'reduce', javaScriptEnabled: mode !== 'static'});
  const errors = [];
  p.setDefaultTimeout(7500);
  p.on('pageerror', e => errors.push(e.message));
  if (mode === 'static') {
    await p.goto(base + '#' + link.alias);
    assert.equal(await p.locator(':target h3 a').getAttribute('href'), 'atlas/' + link.file + '.html');
    await p.close();
    return;
  }
  if (mode === 'denied') {
    await p.addInitScript(() => {
      for (const key of ['localStorage', 'sessionStorage']) Object.defineProperty(window, key, {
        get() { throw new DOMException('Storage unavailable', 'SecurityError'); }
      });
    });
  }
  if (mode === 'draft') {
    await p.goto(other);
    await p.locator('[data-stage="4"]').press('Enter');
    await p.locator('#answer').fill('7/12');
    await p.reload();
    assert.equal(await p.locator('#answer').inputValue(), '7/12');
  }
  await p.goto(courses);
  await p.locator('#plane a[href="' + target.slice(origin.length) + '"]').press('Enter');
  await checkLesson(p, link, target);
  await p.goBack();
  assert.equal(p.url(), courses);
  await p.goto(base + query + '#' + link.alias, {waitUntil:'commit'});
  await checkLesson(p, link, lesson + query + (link.hash || ''));
  if (mode === 'denied') assert.ok(await p.locator('#storage-notice').isVisible());
  await link.action(p);
  await p.goBack();
  assert.equal(p.url(), courses, 'the obsolete shortcut must not trap Back');
  if (mode === 'draft') {
    await p.goto(other);
    assert.equal(await p.locator('#answer').inputValue(), '7/12');
    // Also cover a same-document navigation from a filtered map.
    await p.goto(base + query + '#course');
    await p.evaluate(alias => { location.hash = alias; }, link.alias);
    await checkLesson(p, link, lesson + query + (link.hash || ''));
    if (link.hash) {
      await p.locator('[data-stage="4"]').press('Enter');
      assert.equal(p.url(), lesson + query);
      await p.locator('#answer').fill('3/11');
      await p.reload();
      assert.equal(await p.locator('#answer').inputValue(), '3/11');
      await p.goto(lesson + query + link.hash);
      await p.locator('.proof-list').waitFor();
      assert.match(await p.locator('.proof-list').innerText(), /Вертикальные углы/);
      await p.locator('[data-stage="4"]').press('Enter');
      assert.equal(await p.locator('#answer').inputValue(), '3/11');
    }
  }
  assert.deepEqual(errors, []);
  await p.close();
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.GEOMETRY_CHROMIUM || chromium.executablePath()});
  try {
    for (const link of links) {
      for (const width of [320,390,768,1280]) {
        console.log(link.alias, width);
        for (const mode of ['fresh','draft','denied','static']) {
          try { await scenario(browser, link, width, mode); }
          catch (error) { console.error(link.alias, width, mode); throw error; }
        }
      }
    }
    console.log('GEOMETRY_BOOK_LINKS_OK 3 lessons × 4 widths × 4 contexts');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
