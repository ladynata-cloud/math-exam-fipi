'use strict';
// Run against a static server serving the checkout, e.g. python3 -m http.server 3113
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const origin = new URL(process.env.GEOMETRY_BASE_URL || 'http://127.0.0.1:3113/').origin;
const courses = origin + '/courses/#plane';
const links = [
  {
    course: 'course', practice: 'ravenstvo', file: 'triangle-signs', other: 'segments',
    question: 3, goal: 'Как найти сторону второго треугольника?', ask: 'Найди CD.',
    wrong: '26', feedback: /Это периметр/, hint: /из AC и какие из BD/, length: 26 - 8 - 6,
    title: 'Признаки равенства и соответствие вершин', text: 'Три равных угла гарантируют равенство треугольников?',
    action: async p => {
      await p.locator('.research-predict select').selectOption({label: 'Нет, размер может различаться'});
      await p.locator('.research-predict button').press('Enter');
      assert.ok(await p.locator('.research-controls').isVisible());
    }
  },
  {
    course: 'merzlyak', practice: 'podobie', file: 'merzlyak-base-8-13', other: 'merzlyak-base-7-2',
    question: 0, goal: 'Как найти меньшее основание?', ask: 'Найди AB.',
    wrong: '10,8', feedback: /отношение площадей/, hint: /обе диагонали/, length: 30 * Math.sqrt(9 / 25),
    title: 'Первый признак подобия треугольников', text: 'Два треугольника с одним одинаковым углом обязательно подобны.',
    action: async p => {
      await p.locator('#diagnosis').fill('Углы 30°, 60°, 90° и 30°, 70°, 80° дают контрпример.');
      await p.locator('[data-action="diagnosis"]').press('Enter');
      assert.match(await p.locator('#diagnosis-feedback').innerText(), /Одной пары равных углов недостаточно/);
    }
  },
  {
    course: 'pogorelov', practice: 'podobie-krug', file: 'pogorelov-base-9-108', other: 'pogorelov-base-9-107',
    question: 2, goal: 'Что связывает отрезки хорд?', ask: 'Найди XL.',
    wrong: '15', feedback: /это центр/, hint: /вертикальные углы при X/, length: 15 * Math.sqrt(4 / 9),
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
  const menu=p.locator('.atlas-strip button');
  const compact=await menu.isVisible();
  if(compact){
    assert.equal(await menu.getAttribute('aria-expanded'),'false');
    await menu.press('Enter');
    assert.equal(await menu.getAttribute('aria-expanded'),'true');
  }
  assert.ok(await title.isVisible());
  assert.equal(await title.innerText(), link.title);
  if(compact)await menu.press('Enter');
  assert.ok((await p.locator('#lesson').innerText()).includes(link.text), url);
  assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),
    'https://mathexam.space' + new URL(url).pathname);
  assert.equal(await p.locator('meta[name=robots][content*=noindex]').count(), 0);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url);
  await p.emulateMedia({media: 'print'});
  assert.ok(await title.isVisible() && await p.locator('#lesson h2').first().isVisible());
  await p.emulateMedia({media: 'screen'});
}

// The published fragments are separate proof problems in an open shadow root.
// A catalogue lesson must never replace them or steal focus from their question.
async function checkPractice(p, link, expected) {
  const panel = p.locator('#planimetry');
  const question = panel.locator('#question-' + link.question);
  await question.waitFor();
  assert.equal(p.url(), expected);
  assert.equal(await question.innerText(), link.goal);
  assert.ok((await panel.locator('.statement strong').innerText()).startsWith(link.ask));
  assert.equal(await panel.locator('.switch [aria-current=step]').getAttribute('href'), '#'+link.practice);
  assert.equal(await panel.locator('[data-aid]').innerText(), 'Нужен первый шаг');
  assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),
    'https://mathexam.space' + new URL(expected).pathname);
  const position = await question.evaluate(async h => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    const shadow = h.getRootNode();
    const label = h.getBoundingClientRect();
    const prompt = shadow.querySelector('.statement strong').getBoundingClientRect();
    return {
      focused: shadow.activeElement === h && document.activeElement === shadow.host,
      visible: label.top >= 0 && prompt.bottom <= innerHeight && scrollY > 0,
      fits: document.documentElement.scrollWidth <= innerWidth + 1
    };
  });
  assert.deepEqual(position, {focused:true,visible:true,fits:true}, expected);
  const input = panel.locator('.answer input');
  await input.fill(link.wrong);
  await input.press('Enter');
  assert.match(await panel.locator('.message').innerText(), link.feedback);
  await panel.locator('[data-aid]').press('Enter');
  assert.match(await panel.locator('.hint').innerText(), link.hint);
  await input.fill(2 * link.length + '/2');
  await input.press('Enter');
  assert.match(await panel.locator('.message').innerText(), /Длина верна после помощи/);
}

async function scenario(browser, link, width, mode) {
  const base = origin + '/geometry-' + link.course + '/';
  const lesson = base + 'atlas/' + link.file + '.html';
  const target = lesson + (link.hash || '');
  const other = base + 'atlas/' + link.other + '.html';
  const query = '?grade=8&from=book';
  const published = base + '#' + link.practice;
  const fromMap = base + (link.course === 'merzlyak' ? '?grade=8' : '');
  const p = await browser.newPage({viewport: {width, height: 840}, reducedMotion: 'reduce', javaScriptEnabled: mode !== 'static'});
  const errors = [];
  p.setDefaultTimeout(12000);
  await p.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  p.on('pageerror', e => errors.push(e.message));
  if (mode === 'static') {
    await p.goto(courses);
    assert.ok(await p.locator('#plane a[href="' + target.slice(origin.length) + '"]').isVisible());
    await p.goto(published);
    assert.equal(p.url(), published);
    assert.ok(await p.locator('.course-card h3 a[href="atlas/' + link.file + '.html"]').first().isVisible());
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
    if(link.course==='course'){
      assert.equal(await p.locator('.binary-answer button').count(),2);
      await p.locator('[data-action=new-task]').press('Enter');
    }
    await p.locator('#answer').fill('7/12');
    await p.reload();
    assert.equal(await p.locator('#answer').inputValue(), '7/12');
  }
  await p.goto(published);
  await checkPractice(p,link,published);
  if (mode === 'draft') {
    await p.goBack();
    assert.equal(p.url(), other);
    assert.equal(await p.locator('#answer').inputValue(), '7/12');
  }
  await p.goto(courses);
  await p.locator('#plane a[href="' + target.slice(origin.length) + '"]').press('Enter');
  await checkLesson(p, link, target);
  if (mode === 'denied') assert.ok(await p.locator('#storage-notice').isVisible());
  await link.action(p);
  await p.goBack();
  assert.equal(p.url(), courses);
  await p.goto(lesson + query + (link.hash || ''));
  await checkLesson(p, link, lesson + query + (link.hash || ''));
  await p.goBack();
  assert.equal(p.url(), courses);
  if (mode === 'draft') {
    await p.goto(other);
    assert.equal(await p.locator('#answer').inputValue(), '7/12');
    // Keep an existing grade filter on the map when switching to the old task.
    await p.goto(fromMap + '#course');
    await p.locator('#planimetry .map').waitFor();
    await p.evaluate(hash => { location.hash = hash; }, link.practice);
    await checkPractice(p,link,fromMap+'#'+link.practice);
    await p.goto(lesson + query + (link.hash || ''));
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
        console.log(link.practice, width);
        for (const mode of ['fresh','draft','denied','static']) {
          try { await scenario(browser, link, width, mode); }
          catch (error) { console.error(link.practice, width, mode); throw error; }
        }
      }
    }
    console.log('GEOMETRY_BOOK_LINKS_OK 3 lessons × 4 widths × 4 contexts');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
