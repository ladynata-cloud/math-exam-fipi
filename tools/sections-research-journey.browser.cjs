'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const offline = pathToFileURL(path.resolve(__dirname, '../stereo-course/sections/download/Sections_From_Zero.html')).href;

async function check(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:width<600, isMobile:width<600});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(process.env.SECTIONS_ENTRY_URL || offline);
    const noConclusion = async () => {
      assert.equal(await page.locator('.research-conclusion').count(), 0);
      assert.doesNotMatch(await page.locator('body').innerText(), /M осталась внутри ABCD|M по-прежнему|точка остаётся в той же грани|Принадлежность M грани ABCD остаётся|Поворот модели меняет вид/);
    };
    await noConclusion();
    await page.click('[data-stage-prediction="0"]');
    await page.click('[data-experiment="view-1"]');
    await noConclusion();
    const model = await page.locator('.research-model').boundingBox();
    const finding = await page.locator('.research-finding').boundingBox();
    assert(model.y >= 0 && finding.y + finding.height < height, 'first action brings both model and observation into view');
    await page.click('[data-experiment="view-2"]');
    assert.match(await page.locator('label[for="research-note"]').innerText(), /грани.*M/);
    await noConclusion();
    await page.fill('#research-note', 'M осталась в ABCD.');
    await page.reload();
    assert.equal(await page.inputValue('#research-note'), 'M осталась в ABCD.');
    await noConclusion();
    await page.click('[data-action="research-finish"]');
    await page.reload();
    assert.equal(await page.inputValue('#research-note'), 'M осталась в ABCD.');
    assert.equal(await page.inputValue('#research-prediction'), '0');
    assert.match(await page.locator('.research-conclusion').innerText(), /Принадлежность M грани ABCD остаётся/);
    await page.fill('#research-note', 'Нужен ещё один опыт.');
    await noConclusion();
    await page.click('[data-action="research-restart"]');
    assert(await page.locator('#research-prediction').evaluate(node => node === document.activeElement));
    const rows = await page.evaluate(() => COURSE.learningPath.map(stage => {
      SECTIONS_MASTER.openResearch(stage.id);
      const get = selector => document.querySelector(selector);
      const select = get('#research-prediction');
      const index = stage.research.predictions[0].length > stage.research.predictions[1].length ? 0 : 1;
      select.value = String(index);
      select.dispatchEvent(new Event('change', {bubbles:true}));
      const mirror = get('.research-picker span');
      const wrapped = mirror.innerText === stage.research.predictions[index] &&
        mirror.scrollWidth <= mirror.clientWidth + 1 && mirror.scrollHeight <= mirror.clientHeight + 1;
      const states = [];
      const act = action => get('[data-experiment="'+action.id+'"]').click();
      for (const action of stage.research.actions) {
        act(action);
        const svg = get('.research-model svg').getBoundingClientRect();
        const finding = get('.research-finding').getBoundingClientRect();
        const visible = svg.top >= -1 && svg.bottom <= innerHeight + 1 && finding.top < innerHeight;
        states.push({visible, active:document.activeElement.dataset.experiment === action.id,
          overflow:document.documentElement.scrollWidth - innerWidth,
          compared:document.querySelectorAll('[data-observed-position]').length,
          camera:SECTIONS_MASTER.getState().research.states[stage.id].camera});
      }
      const first = stage.research.actions[0];
      act(first);
      const restored = SECTIONS_MASTER.getState().research.states[stage.id].camera;
      return {id:stage.id, wrapped, states, restored, lab:stage.research.source === 'lab',
        note:get('label[for="research-note"]').innerText, results:get('.research-comparison')?.innerText};
    }));
    assert.equal(rows.length, 26);
    assert.equal(new Set(rows.map(row => row.note)).size, 26, 'note questions address the individual models');
    for (const row of rows) {
      assert(row.wrapped, row.id + ': the selected forecast fits without truncation');
      assert.deepEqual(row.restored, row.states[0].camera, row.id + ': returning to the first view restores its camera');
      for (const [i, state] of row.states.entries()) {
        const context = [width, row.id, i + 1].join('/');
        assert(state.active && state.visible && state.overflow < 2, context + ': ' + JSON.stringify(state));
        assert.equal(state.compared, row.lab ? i+1 : 0, context + ': only visited lab positions may be compared');
      }
    }
    const results = id => rows.find(row => row.id === id).results;
    assert.match(results('main-07'), /2,25[\s\S]*0,5625/);
    assert.match(results('main-13'), /Треугольник[\s\S]*Треугольник[\s\S]*Шестиугольник/);
    assert.match(results('main-14'), /t ≥ 0,5 и t ≤ 0,34/);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const [width,height] of [[320,640],[390,800],[1280,800]]) await check(browser,width,height);
  } finally { await browser.close(); }
  console.log('Sections research: forecasts, observations, comparisons, focus and camera at 3 widths.');
})().catch(error => { console.error(error); process.exitCode=1; });
