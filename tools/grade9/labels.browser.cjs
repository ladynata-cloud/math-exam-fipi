'use strict';
// Run with node tools/grade9/labels.browser.cjs from the repository root.
const assert = require('node:assert/strict');
const path = require('node:path');
const {existsSync} = require('node:fs');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '../..');
const course = path.join(root, 'learning/atanasyan-grade9');
const viewer = path.join(root, 'geometry-course/textbook/assets');
const chapters = [10, 11, 12, 13, 14, 15, 16];

async function scan(browser, width) {
  const page = await browser.newPage({viewport: {width, height: 920}, reducedMotion: 'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // Match the reading panel and its breakpoint, including help on the right.
  await page.setContent(`<!doctype html><html lang="ru"><body>
    <div id="grade9-app"><main><div class="textbook-layout">
      <section class="textbook-main"><div class="textbook-model task-scene" data-main-model></div></section>
      <aside class="textbook-help"></aside></div></main></div></body></html>`);
  await page.addStyleTag({path: path.join(viewer, 'style.css')});
  await page.addStyleTag({path: path.join(root, 'school/atanasyan9/course.css')});
  for (const file of [path.join(viewer, 'planar-viewer.js'), path.join(course, 'figure-marks.js'), path.join(course, 'grid.js')]) {
    await page.addScriptTag({path: file});
  }
  let total = 0, enlarged = 0, unresolved = 0;
  for (const chapter of chapters) {
    const {lessons} = require(path.join(course, 'data/chapter-'+chapter+'.json'));
    const stats = await page.evaluate(rows => {
      const root = document.querySelector('[data-main-model]');
      const failures = [];
      const result = {views: 0, enlarged: 0, unresolved: 0, failures};
      window.addGrade9RightAngles(rows);
      for (const lesson of rows) {
        const model = lesson.visualization.model;
        const original = JSON.stringify(model);
        const session = window.GradeNineViewer.mount(root, model, {maxStep: 100});
        const svg = root.querySelector('svg.planar-svg');
        for (const [view, variant] of Object.entries(model.views)) {
          const fail = msg => failures.push([lesson.id, view, msg]);
          if (!session.setView(view) || svg.dataset.view !== view) fail('view not selected');
          result.views++;
          const {zoom} = session.getState();
          if (zoom < 1 || zoom > 2.5) fail('zoom out of range');
          if (zoom > 1) result.enlarged++;
          if (root.querySelector('.planar-zoom').textContent !== Math.round(100*zoom)+'%') fail('wrong zoom display');
          if (document.documentElement.scrollWidth > innerWidth) fail('page overflow');
          if (svg.querySelector('[data-label-placement=unresolved]')) result.unresolved++;
          if (/NaN|Infinity/.test(svg.outerHTML)) fail('invalid coordinates');
          if (svg.querySelectorAll('polyline.planar-marker').length < (variant.rightAngles?.length || 0)) fail('missing right angle');
          const hasGrid = !!model.grid?.length || variant.dashSegments?.some(pair => pair.every(k => /^_g[xy]-?\d/.test(k)));
          if (Boolean(svg.querySelector('path[aria-hidden=true]')) !== Boolean(hasGrid)) fail('incorrect backdrop');
          const labels = [...svg.querySelectorAll('text.planar-label')];
          const expected = (variant.points || []).filter(key => !key.startsWith('_'));
          if (labels.length !== expected.length) fail('missing names');
          const bounds = svg.getBoundingClientRect();
          const boxes = [];
          for (const label of labels) {
            const id = label.dataset.point;
            if (label.textContent !== (model.labels?.[id] ?? id)) fail('renamed '+id);
            const a = label.getBoundingClientRect();
            if (a.x < bounds.x-.1 || a.y < bounds.y-.1 || a.right > bounds.right+.1 || a.bottom > bounds.bottom+.1) fail('outside '+id);
            if (a.height < 11) fail('small '+id);
            for (const [name, b] of boxes) {
              const x = Math.min(a.right,b.right)-Math.max(a.left,b.left);
              const y = Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
              if (x>.2 && y>.2) fail('overlap '+id+' / '+name);
            }
            boxes.push([id,a]);
          }
        }
        session.destroy();
        if (JSON.stringify(model) !== original) failures.push([lesson.id, 'source modified']);
      }
      return result;
    }, lessons);
    console.log({width, chapter, cards: lessons.length, ...stats});
    total += stats.views;
    enlarged += stats.enlarged;
    unresolved += stats.unresolved;
    errors.push(...stats.failures);
  }
  console.log({width, total, enlarged, unresolved});
  // A student's choice survives the next step, subsequent redraws and restoration.
  const lesson = require(path.join(course, 'data/chapter-11.json')).lessons.find(x => x.id.endsWith('main-1070-part-1'));
  const check = await page.evaluate(async model => {
    const root = document.querySelector('[data-main-model]');
    let saved;
    const open = () => window.GradeNineViewer.mount(root, model, {maxStep: 3, savedCamera: saved, onChange: s => { saved=s; }});
    let view = open();
    view.setView('step-2');
    const start = view.getState().zoom;
    const button = name => root.querySelector('.planar-tools [aria-label="'+name+' чертёж"]');
    if (start === 1) button('Увеличить').click();
    button('Уменьшить').click();
    const chosen = view.getState().zoom;
    view.setView('neutral');
    view.setView('step-2');
    view.destroy();
    view = open();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const restored = view.getState();
    view.destroy();
    return {start, chosen, restored};
  }, lesson.visualization.model);
  if (width === 320) assert(check.start > check.chosen, 'automatic zoom is reversible');
  assert.equal(check.restored.zoom, check.chosen);
  assert.equal(check.restored.viewId, 'step-2');
  await page.close();
  assert.deepEqual(errors, [], 'invalid grade 9 diagrams at '+width+'px');
}

(async () => {
  const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH ||
    (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath});
  try { await Promise.all([320, 1280].map(width => scan(browser, width))); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
