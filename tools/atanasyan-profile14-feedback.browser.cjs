'use strict';

// Run with Playwright. The default fixture uses the repository files.
// Set MATH_EXAM_ORIGIN for an existing local server.
const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const lessons = [...require('../ege-profil/atanasyan-10-11/lessons-a.js'), ...require('../ege-profil/atanasyan-10-11/lessons-b.js')];
const root = path.resolve(__dirname, '..');
const base = (process.env.MATH_EXAM_ORIGIN || 'http://localhost') + '/ege-profil/atanasyan-10-11/';

function checkGeometry(lesson) {
  const { points, views, rightAngles } = lesson.model;
  for (const view of Object.values(views)) {
    for (const [a, vertex, b] of [...rightAngles || [], ...view.rightAngles || []]) {
      const ray = point => points[point].map((x, i) => x - points[vertex][i]);
      const u = ray(a), v = ray(b);
      assert.ok(Math.hypot(...u) > 0 && Math.hypot(...v) > 0);
      assert.ok(Math.abs(u.reduce((sum, x, i) => sum + x * v[i], 0)) < 1e-9, lesson.id + ': false right angle at ' + vertex);
    }
  }
  if (lesson.family === 'distance-plane') assert.deepEqual(views.foot.rightAngles, [['C1', 'H', 'B']]);
  if (lesson.family === 'skew-distance') assert.deepEqual(views.perpendicular.rightAngles, [['A', 'B', 'C'], ['B', 'C', 'C1']]);
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    if (!process.env.MATH_EXAM_ORIGIN) {
      await page.route('http://localhost/**', async route => {
        const pathname = new URL(route.request().url()).pathname;
        const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
        assert.ok(file.startsWith(root + path.sep));
        await route.fulfill({ path: file });
      });
    }
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.waitForSelector('#modules .module');
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 780 });
      const reveal = page.locator('#show-face');
      assert.ok(await reveal.isVisible());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      assert.equal(await page.locator('.hero-diagram svg').isVisible(), true);
      assert.equal(await reveal.getAttribute('aria-pressed'), 'false');
      await reveal.click();
      assert.equal(await reveal.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.hero-diagram.show-face').count(), 1);
      await reveal.click();
    }
    await page.locator('#pyramid-link').click();
    await page.waitForSelector('#model svg');
    assert.equal(await page.evaluate(() => MathExamGuidedLesson.id), 'dihedral-1');
    assert.equal(await page.evaluate(() => window.__atanasyanLesson.getState().solved.length), 0);
    await page.setViewportSize({ width: 320, height: 760 });
    let steps = 0, wrong = 0;
    for (const lesson of lessons) {
      checkGeometry(lesson);
      await page.goto(base + 'lesson.html?lesson=' + lesson.id);
      await page.waitForSelector('#model svg');
      const result = await page.evaluate(async () => {
        const api = window.__atanasyanLesson;
        const lesson = window.MathExamGuidedLesson, p = lesson.params;
        const wrongNumber = {
          'side-ratio': 2, 'area-ratio': '1/2', 'base-area': p.ab * p.ac, 'section-area': p.baseArea / 2,
          'diagonal-square': p.baseDiagonal, diagonal: p.baseDiagonal ** 2, 'angle-degrees': '90°',
          'center-side': p.side, 'dihedral-degrees': 90, 'dot-bd': 2 * p.a, 'dot-ba1': 2 * p.a,
          'h-coordinate': p.a / 2, 'height-divisor': .5, 'm-height': p.heightS,
          'first-right-angle': 180, 'second-right-angle': 180, 'distance-square': p.distance,
          'skew-distance-answer': p.h
        };
        const el = id => document.getElementById(id);
        const check = (ok, message) => { if (!ok) throw Error(lesson.id + '/' + api.getState().step + ' ' + message); };
        const marked = () => [...new Set([...document.querySelectorAll('[data-right-angle]')].map(n => n.dataset.rightAngle))];
        const before = {
          'bc-perpendicular': 'B C C₁', 'cd-perpendicular': 'D C C₁', 'side-altitude': 'S M A',
          'base-altitude': 'O M A', 'foot-reason': 'C1 H B', 'base-perpendicular': 'P B C',
          'first-right-angle': 'A B C', 'second-right-angle': 'B C C1'
        };
        const attempt = async (field, value) => {
          if (field.kind === 'number') {
            const input = el('fields').querySelector('input');
            input.value = value;
            input.dispatchEvent(new Event('input', { bubbles: true }));
          } else {
            el('fields').querySelector('[data-choice="' + value + '"]').click();
          }
          check(!el('feedback').textContent, 'stale feedback after editing');
          el('check').click();
          await Promise.resolve();
        };
        let wrong = 0;
        for (const [index, step] of lesson.steps.entries()) {
          const field = step.fields[0], id = field.id;
          const mistakes = field.options?.map(o => o.id).filter(id => id !== field.correct) || [wrongNumber[id]];
          const answers = new Set();
          for (const mistake of mistakes) {
            await attempt(field, mistake);
            wrong++;
            check(api.getState().errors === wrong && api.getState().solved.length === index, 'wrong answer passed');
            const text = el('feedback').textContent;
            check(text.length >= 22 && text !== step.hint && !/Пока не совпало|Проверьте вычисление|одно число без|NaN|undefined/.test(text), id + ' ' + text);
            answers.add(text);
            check(!marked().includes(before[id]), 'premature right angle ' + before[id]);
          }
          check(answers.size === mistakes.length, 'repeated feedback');
          el('hint').click();
          await Promise.resolve();
          check(!el('hint-text').hidden && el('hint-text').textContent === step.hint, 'missing hint');
          check(api.getState().solved.length === index && api.getState().helps.includes(index), 'hint changed credit');
          if (id !== 'bc-perpendicular') check(!marked().includes(before[id]), 'hint revealed unproved perpendicular');
          const correct = id === 'side-ratio' ? '1/2' : id === 'area-ratio' ? '2 / 8' :
            /degrees|right-angle/.test(id) ? field.correct + '°' : field.correct;
          await attempt(field, correct);
          check(api.getState().solved.length === index + 1, 'retry did not pass');
          if (before[id]) check(marked().includes(before[id]), 'missing mark ' + before[id]);
          if (id === 'second-right-angle') check(marked().includes('A B C'), 'lost mark at first endpoint');
          check(document.documentElement.scrollWidth <= innerWidth + 1, 'overflow');
          el('next').click();
          await Promise.resolve();
        }
        return { steps: api.getState().solved.length, wrong };
      });
      steps += result.steps;
      wrong += result.wrong;
    }
    await page.goto(base);
    await page.waitForSelector('#modules .module');
    const summary = await page.locator('#summary').inputValue();
    for (const text of ['подсказки на шагах', 'проверок с ошибкой']) assert.equal(summary.split(text).length - 1, lessons.length);
    assert.equal(steps, 124);
    assert.deepEqual(errors, []);
    console.log('ATANASYAN_PROFILE14_FEEDBACK_OK', JSON.stringify({ lessons: lessons.length, steps, wrong, hints: steps }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
