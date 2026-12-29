// CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node tools/ege15-school.browser.cjs
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {topics, diagnostics, papers, get} = require('../ege-profil/school-15/bank.js');
const primer = require('../ege-profil/school-15/primer.js');
const entry = pathToFileURL(process.env.EGE15_HTML ? path.resolve(process.env.EGE15_HTML) : path.resolve(__dirname, '../ege-profil/school-15/index.html')).href;
const widths = [320, 768, 1280];
const viewport = width => ({width, height: 840});

async function layout(page) {
  const issues = await page.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('horizontal page scroll');
    for (const n of document.querySelectorAll('main .math, main .frac, main .axis, main input, main textarea, main button')) {
      const rect = n.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      if (rect.left < -1 || rect.right > innerWidth + 1 ||
          (n.matches('.math, .frac') && n.scrollWidth > n.clientWidth + 1)) bad.push(n.outerHTML.slice(0, 180));
    }
    for (const f of document.querySelectorAll('main .math .frac')) {
      const [a,b] = f.children;
      if (f.children.length !== 2 || !a.textContent.trim() || !b.textContent.trim() ||
          a.getBoundingClientRect().bottom > b.getBoundingClientRect().top + 1 ||
          !parseFloat(getComputedStyle(b).borderTopWidth)) bad.push(f.outerHTML);
    }
    if (/undefined|NaN|\[object Object\]/.test(document.querySelector('main').innerText)) bad.push('unresolved text');
    return bad;
  });
  assert.deepEqual(issues, [], page.url() + ' at ' + page.viewportSize().width + 'px');
}

async function formula(page, task) {
  const el = page.locator('main .math').first();
  await el.waitFor({state:'visible'});
  const equal = await el.evaluate((n, source) => {
    const expected = document.createElement('div');
    expected.innerHTML = source;
    return n.innerHTML === expected.innerHTML;
  }, task.formula);
  assert(equal, page.url() + ' should show ' + task.formula + ', got ' + await el.innerHTML());
  await layout(page);
}

async function unseen(page, task) {
  await formula(page, task);
  // A collapsed solution or an accessible label would disclose the same answer.
  const text = await page.locator('main').evaluate(el => [
    el.textContent, ...[...el.querySelectorAll('*')].flatMap(n => [...n.attributes].map(a => a.value))
  ].join(' '));
  const compact = s => s.replace(/\s/g, '').replaceAll('−', '-');
  for (const cue of [task.answer, task.idea, task.why, task.steps[0].q, ...task.steps[0].hints]) {
    assert(!compact(text).includes(compact(cue)), page.url() + ' discloses ' + cue);
  }
  assert.doesNotMatch(text, /Сверь ход решения|Вложенный логарифм|Сумма дробей|Общий нуль|Чётный корень|метод интервалов|рационализаци/iu);
  assert.equal(await page.locator('main aside, main .axis, main [data-do="view"]').count(), 0);
  for (const field of ['textarea#first', 'textarea#proof', 'input#draft']) {
    assert.equal(await page.locator(field).inputValue(), '');
  }
}

async function explore(page) {
  for (const width of widths) {
    await page.setViewportSize(viewport(width));
    for (const [hash, selector] of [
      ['#home','.stagegrid'], ['#1','[data-do="skip"]'], ['#primer/1','.idea'],
      ['#2/1/1','main aside'], ['#2/1/3','textarea#proof'], ['#results','#report']
    ]) {
      await page.goto(entry + hash);
      await page.locator(selector).first().waitFor({state:'visible'});
      await layout(page);
    }
    // Render one real formula for each method, including large fractions.
    for (const [stage, topic] of topics.entries()) {
      for (const [index, kind] of topic.slice(2).entries()) {
        await page.goto(entry + '#' + (stage + 1) + '/' + (index + 1) + '/1');
        await formula(page, get(kind,0));
      }
    }
    for (const [p,paper] of papers.entries()) {
      for (const [j,{kind,i}] of paper.entries()) {
        await page.goto(entry + '#exam/' + (p + 1) + '/' + (j + 1));
        await unseen(page, get(kind,i));
      }
    }
  }
}

async function follow(page, selector) {
  // Navigating to a fragment and re-rendering the old form are separate events.
  const before = await page.locator('main h1').elementHandle();
  await page.locator(selector).click();
  await before.waitForElementState('hidden');
}

async function submit(page, answer) {
  await page.locator('#draft').fill(answer);
  await page.locator('button[type="submit"]').click();
}

async function written(page, first, proof) {
  await page.locator('textarea#first').fill(first);
  await page.locator('textarea#proof').fill(proof);
}

async function resume(page, first, proof, draft) {
  await page.reload();
  for (const [id,value] of Object.entries({first, proof, draft})) {
    assert.equal(await page.locator('#'+id).inputValue(), value, page.url() + ' lost ' + id);
  }
}

async function route(page) {
  await page.goto(entry + '#home');
  assert.equal(await page.locator('.stagegrid a').count(), 12);
  await page.locator('#slider').press('End');
  assert.match(await page.locator('#reading').innerText(), /> 0/);
  await follow(page,'.hero a[href="#1"]');
  assert.match(await page.locator('h1').innerText(), /−2x ≤ 6/);
  await submit(page,'x<=-3');
  assert(await page.locator('#feedback.error').isVisible());
  await submit(page,diagnostics[0].key);
  for (const step of diagnostics.slice(1)) {
    assert.equal(await page.locator('h1').textContent(), step.q);
    await submit(page,step.key);
  }
  assert.match(await page.locator('main').innerText(), /5 из 6/);
  await follow(page,'main a.primary[href="#primer/1"]');
  assert.equal(await page.locator('h1').innerText(), primer[0].title);
  for (const step of primer[0].steps) await submit(page,step.key);
  await follow(page,'main a.primary[href="#2/1/1"]');
  const task = get('line',0);
  await formula(page,task);
  for (const [j,step] of task.steps.entries()) {
    await submit(page, step.key);
    if (!j) await page.reload();
    assert.equal(await page.locator('.history li').count(), j + 1);
  }
  await submit(page, '[2;5]');
  assert(await page.locator('.card .axis').isVisible());
  await follow(page,'.card a.primary[href="#2/1/3"]');
  await formula(page, get('line',2));
  const first = 'Найду нули скобок, чтобы определить знак произведения на каждом промежутке.';
  const proof = 'Нули равны 4 и 7. При 4 < x < 7 множители разных знаков.\nВне отрезка знаки совпадают. В концах равенство допустимо.';
  await written(page,first,proof);
  await submit(page,'(4;7)');
  const feedback = page.locator('#feedback.error');
  assert(await feedback.isVisible());
  const message = await feedback.innerText();
  await resume(page,first,proof,'(4;7)');
  assert.equal(await feedback.innerText(), message);
  await submit(page,'(4;7)');
  assert(await feedback.isVisible());
  assert.notEqual(await feedback.innerText(), message, 'the second error should prompt a more specific hint');
  await submit(page,'[4;7]');
  assert.match(await page.locator('main').innerText(), /С помощью/);
  assert((await page.locator('main pre').textContent()).includes(proof));
  await follow(page,'main a.primary[href="#2/1/4"]');
  await written(page,first,proof.replaceAll('4','5').replaceAll('7','8'));
  await submit(page,'5<=x<=8');
  assert.match(await page.locator('main').innerText(), /Верно сразу/);
  assert(await page.locator('main a.primary[href="#3/1/1"]').isVisible());
  await page.goto(entry + '#2/1/5');
  await page.locator('[data-do="hint"]').click();
  await page.locator('[data-do="guided"]').click();
  await page.locator('[data-do="close"]').click();
  assert.doesNotMatch(await page.locator('main').innerText(), /Множество решений верное|Верно сразу/);
}

async function workshop(page) {
  // Distinguish audit, audit2 and audit3 even when the save key ends in a digit.
  const claims = [];
  for (const [i,kind] of ['audit','audit2','audit3'].entries()) {
    const task = get(kind,0);
    await page.goto(entry + '#11/' + (i + 1) + '/1');
    await formula(page,task);
    await submit(page,task.steps[0].key);
    assert.equal(await page.locator('.history li').count(),1);
    claims.push(task.claim);
  }
  await follow(page,'header a[href="#results"]');
  await page.reload();
  const report = await page.locator('#report').textContent();
  for (const claim of claims) assert(report.includes(claim), 'Missing from report: ' + claim);
}

// These are worked by hand so the end-to-end check is independent of the answer key.
const solutions = [
  ['Пусть t = log₄(x − 4). Для внешнего логарифма необходимо t > 0.',
   'Получаем t + t²/4 ≤ 8. Тогда (t + 8)(t − 4) ≤ 0. На ОДЗ остаётся 0 < t ≤ 4. Так как 4 > 1, имеем 1 < x − 4 ≤ 256.', '(5;260]'],
  ['Исключаю x = 6, при котором знаменатель равен нулю.',
   'Квадрат равен нулю в точке 3. При других x знак дроби равен знаку (x − 1)/(x − 6), неотрицательному при x ≤ 1 или x > 6.', '(−∞;1] ∪ {3} ∪ (6;+∞)'],
  ['Заменю 64^x на t > 0. Тогда 4096^x = t², знаменатели исключают 1 и 16.',
   'После переноса получаю (t − 4)²/((t − 1)(t − 16)) ≥ 0. Подходят 0 < t < 1, t = 4 или t > 16. Возрастающая степень сохраняет порядок.', '(−∞;0) ∪ {1/3} ∪ (2/3;+∞)'],
  ['Введу t = 2^(x − 3) > 0. Знаменатель требует t ≠ 1.',
   'Числитель равен (t − 1)(t − 4). При t ≠ 1 отношение (t − 1)/log₅(t) положительно. Значит, t ≤ 4 и t ≠ 1, то есть x ≤ 5 и x ≠ 3.', '(−∞;3) ∪ (3;5]']
];

async function exam(page) {
  await page.goto(entry + '#9/1/7');
  await page.locator('#slider').waitFor();
  assert.equal(await page.locator('main .question').count(), 0, 'practice must not open a test item');
  await follow(page,'header a[href="#exam"]');
  await follow(page,'.stagegrid a[href="#exam/1/1"]');
  for (const [j, [first,proof,draft]] of solutions.entries()) {
    const {kind,i} = papers[0][j];
    const task = get(kind,i);
    assert.equal(new URL(page.url()).hash, '#exam/1/' + (j+1));
    await unseen(page,task);
    if (!j) {
      await submit(page,'[5;260]');
      assert.match(await page.locator('#feedback').innerText(), /первый ход/);
      await page.locator('#first').fill(first);
      await submit(page,'[5;260]');
      assert.match(await page.locator('#feedback').innerText(), /обоснование/);
    }
    await written(page,first,proof);
    if (!j) {
      await resume(page,first,proof,'[5;260]');
      await follow(page,'header a[href="#results"]');
      const interim = await page.locator('#report').textContent();
      assert(interim.includes(first) && interim.includes(proof));
      assert(!interim.replace(/\s/g,'').includes(draft));
      assert(!interim.includes(task.idea));
      await page.goBack();
    }
    await submit(page,draft);
    assert.match(await page.locator('main').innerText(), /Верно сразу/);
    assert.equal(await page.locator('main .axis circle').count(),task.axis.length);
    await layout(page);
    const next = j === solutions.length-1 ? '#exam/1' : '#exam/1/' + (j+2);
    await follow(page,'main a.primary[href="'+next+'"]');
  }
  assert.match(await page.locator('main h2').innerText(), /4 из 4/);
  assert.match(await page.locator('main').innerText(), /через два дня/);
  await page.reload();
  assert.match(await page.locator('main h2').innerText(), /4 из 4/);
  await follow(page,'main a.primary[href="#results"]');
  const report = await page.locator('#report').textContent();
  assert.match(report,/Обоснование и балл проверяет преподаватель/);
  assert.match(report,/Ошибок — 2/);
  for (const [j,[first,proof]] of solutions.entries()) {
    const {kind,i} = papers[0][j];
    assert(report.includes('Зачёт 1, задача ' + (j + 1)));
    assert(report.includes(first) && report.includes(proof));
    assert(report.includes('Ответ по образцу ' + get(kind,i).answer));
  }
  const [file] = await Promise.all([page.waitForEvent('download'),page.locator('[data-do="download"]').click()]);
  assert(file.suggestedFilename().endsWith('.txt'));
  const chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  assert.equal(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/,''),report);
  await file.delete();
  await layout(page);
  await page.clock.setFixedTime(new Date(Date.now() + 49 * 3600000));
  await follow(page,'header a[href="#exam"]');
  assert.match(await page.locator('main').innerText(), /Пришло время повторить/);
  assert(await page.locator('.stagegrid a.current[href="#exam/2/1"]').isVisible());
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH, headless:true});
  const errors = [];
  try {
    for (const run of [explore,route]) {
      const page = await browser.newPage({viewport:viewport(320),reducedMotion:'reduce',offline:true});
      page.setDefaultTimeout(4500);
      page.on('pageerror', e => errors.push(page.url() + ': ' + e.message));
      page.on('requestfailed', r => {
        if (!r.url().includes('/assets/assistant/')) errors.push(r.url() + ' failed');
      });
      try {
        await run(page);
        if (run === route) {
          await workshop(page);
          await exam(page);
        }
        assert.deepEqual(errors,[]);
      } catch (e) {
        console.error(page.url(), errors, (await page.locator('main').innerText()).slice(0,420));
        throw e;
      } finally {
        await page.close();
      }
    }
    console.log('№ 15 · file:// · 320/768/1280 px · диагностика, мини-урок, практика, зачёт, отчёт ✓');
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
