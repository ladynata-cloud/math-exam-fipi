'use strict';

// Run with node tools/sections-workspace.browser.cjs. All requests are served
// from this checkout. No production rooms, credentials or network are needed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { lessons, storageKey } = require('../stereo-course/sections/data/course.json');
const root = path.resolve(__dirname, '..');
const origin = 'https://sections.test';
const wrapper = '/trainers/sections-from-zero.html';
const snapshot = page => page.evaluate(() => window.__sectionsBoard.getState());

async function open(context, width, height, errors) {
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width, height });
  await page.goto(origin + wrapper + '?embed=1#ii-example-2');
  await page.waitForFunction(() => !!window.__sectionsBoard);
  return page;
}

// Test the actual rendered controls against the authored JSON, independently
// of the bundled script. Do not mark a line as built when a reason is pending.
async function walkCard({ id, steps, polygon, calculations }) {
  const app = window.SECTIONS_APP, board = window.__sectionsBoard;
  const requireState = (condition, label) => {
    if (!condition) throw new Error(id + ' · ' + label);
  };
  const click = selector => {
    const node = document.querySelector(selector);
    requireState(node && !node.disabled, 'missing or disabled ' + selector);
    node.click();
  };
  const check = count => {
    const state = board.getState(), w = state.work;
    requireState(state.lessonId === id && w.mode === 'practice' && w.interactive === true, 'wrong lesson or mode');
    requireState(w.revealed === count && w.viewCount === count, 'expected ' + count + ' steps, got ' + w.revealed);
    requireState(board.validateState(state) && window.MathExamBoard.validateState(state).ok, 'invalid shared state at ' + count);
    const card = document.querySelector('.catalog-item.current');
    requireState(card?.dataset.lessonId === id && !!card.querySelector('.progress-dot') === (count === steps.length), 'catalog progress at ' + count);
    if (count < steps.length) {
      requireState(!w.showResult && !document.querySelector('[data-section-polygon]'), 'premature solution');
      requireState(!document.querySelector('[data-action="next-calculation"]'), 'premature calculation');
    }
    return w;
  };
  app.selectLesson(id);
  click('[data-action="start-interactive"]');
  check(0);
  for (const [i, step] of steps.entries()) {
    // In this example the third question asks for a parallel direction,
    // the fourth for the edge hit by the lower trace.
    const line = id === 'ii-example-2' && ({ 2: 'KM', 3: 'AD' })[i];
    click(line ? '[data-line-choice="' + line + '"]' : '[data-plane-choice="' + step.plane + '"]');
    if (step.reason !== undefined) {
      requireState(check(i).approved === i, 'reason missing after plane selection at ' + i);
      click('[data-reason-choice="' + step.reason + '"]');
    }
    check(i + 1);
  }

  // The SVG boundary must have exactly the authored sides (in either direction),
  // not every auxiliary line and not just the right number of vertices.
  if (polygon) {
    requireState(document.querySelector('[data-section-polygon]')?.dataset.sectionPolygon === polygon.join('-'),
      'the final contour must appear before the written solution is opened');
    const key = (a, b) => [a, b].sort().join('-');
    const expected = polygon.map((p, i) => key(p, polygon[(i + 1) % polygon.length])).sort();
    const actual = [...document.querySelectorAll('.model-svg [data-segment][data-kind="section"]')]
      .map(node => key(...node.dataset.segment.split('-'))).sort();
    requireState(actual.join() === expected.join(), 'expected ' + expected + ', got ' + actual);
  }
  for (let i = 1; i <= calculations; i++) {
    click('[data-action="next-calculation"]');
    const work = check(steps.length);
    requireState(work.calculationRevealed === i && work.calculationSeen && work.helpUsed, 'calculation ' + i);
    requireState(document.querySelectorAll('[data-calculation-step]').length === i, 'missing calculation text');
  }
  if (polygon) {
    if (!board.getState().work.showResult) {
      const result = document.querySelector('.result-details');
      requireState(result && !result.open, 'missing result disclosure');
      const opened = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(id + ' · result did not open')), 2000);
        result.addEventListener('toggle', () => { clearTimeout(timer); resolve(); }, { once: true });
      });
      click('.result-details > summary');
      await opened;
    }
    requireState(check(steps.length).showResult, 'cannot reveal the final result');
    requireState(document.querySelector('[data-section-polygon]')?.dataset.sectionPolygon === polygon.join('-'), 'wrong polygon');
  } else {
    requireState(!document.querySelector('[data-section-polygon]'), 'spurious polygon in a partial construction');
  }
}

// Verify the initial position before any click can auto-scroll the document.
// The board observer cannot scroll this frame while the teacher has control.
async function assertVisibleTask(page, stage) {
  const clipped = await page.evaluate(stage => {
    const selectors = ['.lesson-condition', '.course-main .model-svg', stage];
    return selectors.filter(selector => {
      const r = document.querySelector(selector)?.getBoundingClientRect();
      return !r?.width || !r.height || r.top < -1 || r.left < -1 ||
        r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
    });
  }, stage);
  assert.deepEqual(clipped, [], 'clipped workspace at ' + page.viewportSize().width + ' px');
}

async function checkRecovery(first, second) {
  const action = id => first.locator('[data-action="' + id + '"]').click();
  const segments = page => page.locator('.model-svg [data-segment]').evaluateAll(nodes => nodes.map(n => n.dataset.segment).sort());
  const restore = async (from, to) => {
    const before = await snapshot(from);
    await to.evaluate(value => window.__sectionsBoard.applyState(value), before);
    await to.waitForFunction(() => !window.__sectionsBoard.isApplying());
    assert.deepEqual(await snapshot(to), before, 'restored work');
    assert.equal(await to.locator('.step-panel').textContent(), await from.locator('.step-panel').textContent(), 'restored feedback');
    assert.deepEqual(await segments(to), await segments(from), 'restored geometry');
  };
  async function rejectChange(patch) {
    const before = await snapshot(first);
    const malformed = {
      ...before, work: { ...before.work, ...patch.work }, ui: { ...before.ui, ...patch.ui }
    };
    assert.equal(await first.evaluate(s => window.__sectionsBoard.validateState(s), malformed), false);
    await assert.rejects(first.evaluate(s => window.__sectionsBoard.applyState(s), malformed), /Invalid sections board state/);
    assert.deepEqual(await snapshot(first), before);
  }

  for (const page of [first, second]) await assertVisibleTask(page, '[data-action="start-interactive"]');
  // Pre-workspace payloads carry no flags for the new mode, panels or line errors.
  const legacy = await snapshot(first);
  assert(!('interactive' in legacy.work) && !('lineError' in legacy.work) && !('panels' in legacy.ui));
  await action('start-interactive');
  await assertVisibleTask(first, '.workspace-question .plane-choice');
  await restore(first, second);
  await assertVisibleTask(second, '.workspace-question .plane-choice');
  await rejectChange({ ui: { panels: ['why'] } });
  await first.locator('[data-plane-choice]:not([data-plane-choice="A1B1C1D1"])').first().click();
  assert.equal((await snapshot(first)).work.revealed, 0);
  assert.deepEqual(await segments(first), []);
  await restore(first, second);
  await first.locator('[data-plane-choice="A1B1C1D1"]').press('Enter');
  await first.locator('[data-pick-plane="AA1B1B"]').click();
  assert.deepEqual(await segments(first), ['K-M', 'K-N']);
  await action('undo-interactive');
  assert.equal((await snapshot(first)).work.revealed, 1);
  assert.deepEqual(await segments(first), ['K-N']);
  await first.locator('[data-plane-choice="AA1B1B"]').click();
  await first.locator('[data-line-choice="KN"]').click();
  assert.equal((await snapshot(first)).work.lineError, 'KN');
  await rejectChange({ work: { lineError: 'KM' } });
  await rejectChange({ work: { lineError: 'unknown' } });
  await first.locator('[data-workspace-panel="why"] > summary').click();
  assert.deepEqual((await snapshot(first)).ui.panels, ['why']);
  assert.equal((await snapshot(first)).work.revealed, 2);
  assert.deepEqual(await segments(first), ['K-M', 'K-N']);
  await restore(first, second);
  await second.locator('[data-pick-line="KM"]').click();
  assert.equal((await snapshot(second)).work.revealed, 3);
  assert.equal((await snapshot(second)).work.lineError, undefined);
  await restore(second, first);
  await first.locator('[data-line-choice="AD"]').click();
  await first.locator('[data-plane-choice]:not([data-plane-choice="DD1A1A"])').first().click();
  assert.equal((await snapshot(first)).work.revealed, 4);
  assert.equal(await first.locator('.catalog-item.current .progress-dot,[data-section-polygon]').count(), 0);
  await first.locator('[data-plane-choice="DD1A1A"]').click();
  assert.equal((await snapshot(first)).work.revealed, 5);
  await restore(first, second);
  for (const work of [{ interactive: 'true' }, { mode: 'study' }, { justBuilt: true },
    { revealed: 6 }, { unknownField: 1 }, { lineError: 'AB' }]) await rejectChange({ work });
  for (const panels of [['view', 'view'], ['not-a-panel']]) await rejectChange({ ui: { panels } });
  await first.evaluate(s => window.__sectionsBoard.applyState(s), legacy);
  await first.waitForFunction(() => !window.__sectionsBoard.isApplying());
  assert.deepEqual(await snapshot(first), legacy);
  assert.deepEqual(await segments(first), []);

  await first.evaluate(() => window.SECTIONS_APP.selectLesson('auth-method-04'));
  await action('start-interactive');
  await first.locator('[data-plane-choice="ACC1A1"]').click();
  await first.locator('[data-reason-choice="0"]').click();
  assert.equal((await snapshot(first)).work.revealed, 0);
  assert.deepEqual(await segments(first), []);
  await restore(first, second);
  await second.locator('[data-reason-choice="2"]').click();
  assert.equal((await snapshot(second)).work.revealed, 1);
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const files = new Set([wrapper, '/trainers/board-bridge.js', '/assets/assistant/home-link.js']);
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin || (!files.has(url.pathname) && !/^\/stereo-course\/sections\/assets\/[\w.-]+\.(js|css)$/.test(url.pathname))) {
        return route.abort();
      }
      return route.fulfill({ path: path.join(root, url.pathname) });
    });
    const errors = [];
    const teacher = await open(context, 975, 625, errors);
    const student = await open(context, 390, 844, errors);
    await teacher.evaluate(key => localStorage.setItem(key, 'private progress'), storageKey);
    await checkRecovery(teacher, student);
    // A spectator on a phone cannot scroll an inert iframe. Verify the
    // full first choice group before Playwright has a chance to scroll it.
    await student.setViewportSize({width:372,height:667});
    const clipped=await student.evaluate(()=>{
      const bad=[];
      for(const {id} of window.SECTIONS_APP.lessons) {
        window.SECTIONS_APP.selectLesson(id);
        document.querySelector('[data-action="start-interactive"]').click();
        const title=document.querySelector('.workspace-question h3').getBoundingClientRect();
        const choices=document.querySelector('.workspace-question .plane-choice').getBoundingClientRect();
        if(title.top < -1 || choices.bottom > innerHeight + 1 || !choices.height ||
          document.documentElement.scrollWidth > innerWidth + 1)bad.push(id);
      }
      return bad;
    });
    assert.deepEqual(clipped, [], 'phone observer can read each initial question and all options');
    const tested = new Set();
    let steps = 0, reasons = 0, calculations = 0, polygons = 0;
    for (const lesson of lessons) {
      await teacher.evaluate(walkCard, {
        id: lesson.id, steps: lesson.steps.map(s => ({ plane: s.plane, reason: s.question?.correct })),
        polygon: lesson.result.polygon, calculations: lesson.calculationSteps?.length || 0
      });
      tested.add(lesson.id);
      steps += lesson.steps.length;
      reasons += lesson.steps.filter(step => step.question).length;
      calculations += lesson.calculationSteps?.length || 0;
      if (lesson.result.polygon) polygons++;
    }
    assert.deepEqual([tested.size, steps, reasons, calculations, polygons], [186, 967, 111, 81, 123]);
    assert.equal(await teacher.evaluate(key => localStorage.getItem(key), storageKey), 'private progress');
    assert.deepEqual(errors, []);
    console.log('SECTIONS_WORKSPACE_BOARD_OK', { cards: tested.size, steps, reasons, calculations, polygons });
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
