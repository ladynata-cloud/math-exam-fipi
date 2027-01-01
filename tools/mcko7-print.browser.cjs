'use strict';
// Local rendering test. Requires Chromium, Playwright and Poppler's pdftotext.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {chromium} = require('playwright');

const folder = path.resolve(__dirname, '../mcko/7-klass-baza-1');
const settings = [
  [7001, 'student'], [7001, 'key'], [7001, 'both'],
  [1000, 'both'], [2469, 'both'], [5243, 'both'], [9999, 'both']
];

async function verify(page, seed, mode) {
  const expected = await page.evaluate(({seed, mode}) => {
    const tasks = Mcko7Tasks.buildVariant(seed);
    const studentUrl = `https://mathexam.space/mcko/7-klass-baza-1/?seed=${seed}&mode=student`;
    const out = document.querySelector('#printout');
    out.innerHTML = Mcko7Print.render({seed, tasks, studentUrl, mode});
    const all = selector => [...out.querySelectorAll(selector)];
    if (mode !== 'key') {
      const link = out.querySelector('.p-qr');
      if (link.href !== studentUrl || !link.querySelector('svg path')) throw Error('QR link');
      if (all('.graphs-row svg').length !== 3 || !out.querySelector('.geom-figure svg')) throw Error('Diagrams');
      for (const [i, task] of tasks.entries()) {
        const prompt = all('.p-prompt')[i];
        const box = document.createElement('div');
        box.innerHTML = task.promptHtml;
        if (prompt.innerHTML !== box.innerHTML) throw Error('Prompt ' + task.id);
        if (task.anchor) {
          const choices = all('.p-task-' + task.id + ' .p-choices div');
          task.anchor.options.forEach((item, j) => {
            if (!choices[j].textContent.endsWith(item)) throw Error('Choice ' + task.id);
          });
        }
      }
    }
    return {
      printed: all('.p-value strong').map(el => el.textContent),
      answers: tasks.map(task => task.type === 'matching' ? task.answer : task.displayAnswer),
      reasons: tasks.filter(task => task.anchor).map(task => task.anchor.correctIdx + 1)
    };
  }, {seed, mode});
  assert.deepEqual(expected.printed, mode === 'student' ? [] : expected.answers);
  assert.equal(await page.locator('#printout').isVisible(), false);
  const bytes = await page.pdf({format:'A4', preferCSSPageSize:true});
  const text = execFileSync('pdftotext', ['-layout', '-', '-'], {input:bytes, encoding:'utf8'});
  const pages = text.split('\f').map(t => t.trim());
  assert.equal(pages.pop(), '');
  assert.equal(pages.length, {student:2,key:1,both:3}[mode], seed + ' ' + mode);
  for (const part of pages) {
    assert.match(part, new RegExp('Вариант №' + seed));
    assert.doesNotMatch(part, /private-draft|undefined|NaN/);
  }
  if (mode !== 'student') {
    const key = pages.pop();
    assert.match(key, /Ключ для учителя/);
    assert.deepEqual([...key.matchAll(/Объяснение (\d)/g)].map(m => Number(m[1])), expected.reasons);
    assert.doesNotMatch(key, /Имя и фамилия/);
  }
  if (mode !== 'key') {
    for (const [index, part] of pages.entries()) {
      assert.match(part, new RegExp('Лист ' + (index + 1) + ' из 2'));
      assert.equal(part.match(/Сомневаюсь/g).length, index === 0 ? 6 : 4);
      assert.doesNotMatch(part, /Ключ для учителя|Объяснение \d|Ответы и ход решения/);
    }
  }
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const page = await browser.newPage({viewport:{width:390,height:790}});
    await page.setContent('<!doctype html><html lang="ru"><body><main>private-draft</main><div id="printout"></div></body></html>');
    for (const css of ['player.css', 'print.css']) await page.addStyleTag({path:path.join(folder, css)});
    for (const js of ['../bank.js', '../../learning/qr.js', 'tasks-ru.js', 'tasks.js', 'print.js']) {
      await page.addScriptTag({path:path.join(folder, js)});
    }
    for (const [seed, mode] of settings) await verify(page, seed, mode);
    console.log('MCKO 7 | A4 sheets and answer keys verified across 7 PDF exports');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
