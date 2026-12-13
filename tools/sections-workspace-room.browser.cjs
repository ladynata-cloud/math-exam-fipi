'use strict';
// Exercise the production teacher and pupil UIs, bridge and Socket.IO service
// with ephemeral local rooms. No external servers, accounts or saved lessons.
const assert = require('node:assert/strict');
const { withLocalBoard, connected } = require('./profile-added-board.browser.cjs');
const lesson = 'ii-example-2';
const wrapper = '/trainers/sections-from-zero.html';
const marker = 'mathexam.sections.master.v1';

async function participant(browser, site, board, viewport, errors) {
  const page = await browser.newPage({ viewport, locale: 'ru-RU', serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  await page.routeWebSocket(url => url.origin !== board.replace(/^http:/, 'ws:'), socket => {
    errors.push('nonlocal WebSocket'); return socket.close();
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if ([site, board].includes(url.origin) || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    errors.push('external request to ' + url.origin); return route.abort();
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + new URL(response.url()).pathname);
  });
  await page.addInitScript(({ site, marker }) => {
    if (location.origin !== site || window !== top) return;
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem(marker, 'personal progress sentinel');
      sessionStorage.setItem('seeded', 'yes');
    }
    window.observedPublications = 0;
    addEventListener('message', event => {
      if (event.source === document.querySelector('#trainerFrame')?.contentWindow &&
          event.data?.type === 'mathexam:trainer-state') window.observedPublications++;
    });
  }, { site, marker });
  return page;
}

async function course(page) {
  await connected(page);
  const frame = await (await page.locator('#trainerFrame').elementHandle()).contentFrame();
  assert.equal(new URL(frame.url()).pathname, wrapper);
  await frame.waitForFunction(id => window.__sectionsBoard?.getState().lessonId === id, lesson);
  return frame;
}

const snapshot = frame => frame.evaluate(() => window.__sectionsBoard.getState());
const visibleWork = frame => frame.evaluate(() => ({
  question: document.querySelector('.step-panel')?.textContent,
  projectedEdges: Array.from(document.querySelectorAll('.course-main .model-svg [data-edge]'),
    node => [node.dataset.edge, node.dataset.hidden]),
  hint: document.querySelector('.step-hint')?.open,
  panel: document.querySelector('[data-workspace-panel="why"]')?.open,
  polygon: document.querySelector('.course-main [data-section-polygon]')?.dataset.sectionPolygon,
  segments: Array.from(document.querySelectorAll('.course-main .model-svg [data-segment]'), node => node.dataset.segment)
}));

async function sync(writer, viewer, count) {
  const state = await snapshot(writer);
  assert.equal(state.lessonId, lesson);
  assert.equal(state.work.revealed, count);
  assert.equal(await writer.evaluate(value => window.__sectionsBoard.validateState(value), state), true);
  await viewer.waitForFunction(expected => {
    const ordered = obj => Array.isArray(obj) ? obj.map(ordered) : obj && typeof obj === 'object'
      ? Object.fromEntries(Object.keys(obj).sort().map(key => [key, ordered(obj[key])])) : obj;
    const api = window.__sectionsBoard;
    return !api.isApplying() && JSON.stringify(ordered(api.getState())) === JSON.stringify(ordered(expected));
  }, state, { polling: 30 });
  // SVG draws on requestAnimationFrame after state and DOM restoration.
  await Promise.all([writer, viewer].map(frame => frame.waitForFunction(count =>
    document.querySelectorAll('.course-main .model-svg [data-segment]').length === count, count)));
  const result = await visibleWork(viewer);
  assert(result.projectedEdges.length === 12, 'parallelepiped has twelve rendered edges');
  assert.deepEqual(result, await visibleWork(writer), 'model, prompt and help agree at different widths');
  assert.deepEqual(result.segments, ['K-N', 'K-M', 'N-Q', 'M-P', 'Q-P'].slice(0, count));
  assert.equal(result.polygon, count === 5 ? 'N-Q-P-M-K' : undefined);
  return state.work;
}

async function layout(frame, start = false) {
  const view = await frame.evaluate(start => {
    const geometry = selector => {
      const r = document.querySelector(selector).getBoundingClientRect();
      if (r.width < 1 || r.left < -1 || r.right > innerWidth + 1) throw new Error('Bad horizontal bounds for ' + selector);
      return [Math.floor(r.top), Math.ceil(r.bottom)];
    };
    return { width: innerWidth, height: innerHeight, scroll: document.documentElement.scrollWidth,
      condition: geometry('.lesson-condition'), model: geometry('.course-main .model-svg'),
      question: geometry('.step-panel h3'),
      actions: geometry(start ? '[data-action="start-interactive"]' : '.workspace-question .plane-choice, .workspace-question .line-choice') };
  }, start);
  assert(view.scroll <= view.width + 1, 'no horizontal overflow');
  for (const key of ['condition', 'model', 'question', 'actions']) {
    const [top, bottom] = view[key];
    assert(top >= -1 && bottom > top && bottom <= view.height + 1,
      key + ' visible at ' + view.width + '×' + view.height + ', got y=' + top + '…' + bottom);
  }
  return view;
}

async function ownership(page, active) {
  await page.waitForFunction(active => {
    const frame = document.querySelector('#trainerFrame');
    return document.body.classList.contains('control-owner') === active && frame.inert === !active &&
      (getComputedStyle(frame).pointerEvents === 'none') === !active;
  }, active);
}

async function hint(frame, step, open) {
  await frame.locator('.step-hint > summary').click();
  await frame.waitForFunction(({ step, open }) =>
    window.__sectionsBoard.getState().work.hintOpen[step] === open, { step, open });
}

// The server replaces the original creation timestamp when accepting a stroke.
const strokes = page => page.evaluate(() => publicSnapshot().pages[0].strokes.map(({ createdAt, ...stroke }) => stroke));

async function draw(writer, viewer, role, count) {
  await writer.locator('[data-tool="pen"]').click();
  const canvas = writer.locator('#canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  assert(box && box.width > 220 && box.height > 200);
  const y = box.y + count * 60;
  await writer.mouse.move(box.x + 80, y);
  await writer.mouse.down();
  await writer.mouse.move(box.x + 200, y + 40, { steps: 8 });
  await writer.mouse.up();
  await viewer.waitForFunction(n => publicSnapshot().pages[0].strokes.length === n, count);
  const lines = await strokes(viewer);
  assert.equal(lines.at(-1).authorRole, role);
  assert.deepEqual(lines, await strokes(writer), 'board drawings stay synchronized alongside the trainer');
  return lines;
}

async function run(browser, site, board) {
  const errors = [];
  const teacher = await participant(browser, site, board, { width: 1440, height: 900 }, errors);
  const pupil = await participant(browser, site, board, { width: 390, height: 844 }, errors);
  const url = new URL('/trainers/trainer-board.html', site);
  url.searchParams.set('server', board);
  url.searchParams.set('trainer', wrapper + '#' + lesson);
  await teacher.goto(url.href);
  await teacher.waitForFunction(id => document.querySelector('#trainerFrame')?.contentWindow
    ?.__sectionsBoard?.getState().lessonId === id, lesson);
  await teacher.locator('#openShare').click();
  await teacher.locator('#createRoom').click();
  await teacher.waitForFunction(() => document.querySelector('#studentLink').value.includes('role=student'));
  await teacher.locator('#copyStudentLink').click();
  const invite = await teacher.locator('#studentLink').inputValue();
  assert.equal(new URL(invite).origin, site);
  assert.equal(new URL(invite).searchParams.get('server'), board);
  assert.equal(new URL(teacher.url()).searchParams.has('token'), false);
  await teacher.locator('#sharePanel [data-close-panel]').click();
  const t = await course(teacher);
  await pupil.goto(invite);
  let p = await course(pupil);
  await Promise.all([ownership(teacher, true), ownership(pupil, false)]);
  await sync(t, p, 0);
  await Promise.all([layout(t, true), layout(p, true)]);
  const readOnlyMessages = await pupil.evaluate(() => window.observedPublications);
  await t.locator('[data-action="start-interactive"]').click();
  const start = await sync(t, p, 0);
  assert.equal(start.mode, 'practice');
  assert.equal(start.interactive, true);
  await t.locator('[data-plane-choice="ABCD"]').click();
  const mistake = await sync(t, p, 0);
  assert.deepEqual(mistake.planeAttempts[0].wrong, ['ABCD']);
  assert.equal(mistake.planeAttempts[0].correct, false);
  assert(await p.locator('.workspace-question .feedback').evaluate(node => {
    const r = node.getBoundingClientRect();
    return node.textContent.trim() && r.height > 0 && r.top >= -1 && r.bottom <= innerHeight + 1;
  }), 'the narrow read-only frame scrolls to the explanation of the mistake');

  await hint(t, 0, true);
  const aided = await sync(t, p, 0);
  assert(aided.helpUsed && (await visibleWork(p)).hint);
  await hint(t, 0, false);
  await sync(t, p, 0);
  assert.equal((await visibleWork(p)).hint, false);

  await t.locator('[data-pick-plane="A1B1C1D1"]').click();
  const first = await sync(t, p, 1);
  assert.equal(first.independentSteps, 0, 'assisted step stays assisted');
  const split = await layout(t);
  const mobile = await layout(p);
  const why = t.locator('[data-workspace-panel="why"] > summary');
  await why.click();
  await sync(t, p, 1);
  assert.equal((await visibleWork(p)).panel, true);
  await why.click();
  assert.deepEqual(await sync(t, p, 1), first);
  await draw(teacher, pupil, 'teacher', 1);

  // The spectator changes only their layout. The controller's camera and
  // construction, on the other hand, must reach both screens.
  await pupil.setViewportSize({ width: 1366, height: 850 });
  await pupil.locator('[data-workspace-view="trainer"]').click();
  await p.waitForFunction(() => innerWidth > 1000);
  const wide = await layout(p);
  assert.deepEqual(await sync(t, p, 1), first);
  const segment = p.locator('.course-main [data-segment="K-N"]');
  const before = await segment.getAttribute('x1');
  await t.locator('.course-main .model-svg').press('ArrowRight');
  const rotated = await sync(t, p, 1);
  assert.notEqual(rotated.camera.yaw, first.camera.yaw);
  assert.notEqual(await segment.getAttribute('x1'), before);
  assert.equal(await pupil.evaluate(() => window.observedPublications), readOnlyMessages, 'observer never republishes');

  // A fresh device with no earlier messages must get the same drawing,
  // question and orientation directly from room state.
  const late = await participant(browser, site, board, { width: 390, height: 844 }, errors);
  await late.goto(invite);
  const lateFrame = await course(late);
  await ownership(late, false);
  assert.deepEqual(await sync(t, lateFrame, 1), rotated);
  const lateView = await layout(lateFrame);
  // The host can auto-scroll to a previous board drawing during handshake.
  // Check real screen coordinates, not only coordinates inside the iframe.
  await late.waitForFunction(({ condition, actions }) => {
    const top = document.querySelector('#trainerFrame').getBoundingClientRect().top;
    return top + condition[0] >= -1 && top + actions[1] <= innerHeight + 1;
  }, lateView);
  assert.deepEqual(await strokes(late), await strokes(teacher));
  await late.close();

  await pupil.reload();
  p = await course(pupil);
  assert.deepEqual(await sync(t, p, 1), rotated);
  await layout(p);
  await teacher.locator('#openShare').click();
  await teacher.locator('#controlToggle').click();
  await Promise.all([ownership(teacher, false), ownership(pupil, true)]);
  await teacher.locator('#sharePanel [data-close-panel]').click();

  await p.locator('[data-plane-choice="AA1B1B"]').click();
  await sync(p, t, 2);
  await pupil.locator('[data-workspace-view="split"]').click();
  const drawings = await draw(pupil, teacher, 'student', 2);
  // Close without waiting for a round trip. Even coalesced updates must
  // retain the assistance record and the last open/closed state.
  await hint(p, 2, true);
  await hint(p, 2, false);
  const quickHint = await sync(p, t, 2);
  assert(quickHint.hints.includes(2));
  assert.equal((await visibleWork(t)).hint, false);
  await p.locator('[data-line-choice="KN"]').click();
  assert.equal((await sync(p, t, 2)).lineError, 'KN');
  await p.locator('[data-pick-line="KM"]').click();
  const third = await sync(p, t, 3);
  assert.equal(third.lineError, undefined);

  // Hold just the new Socket.IO script, allowing the server to observe
  // disconnection and hand control back before the pupil reconnects.
  const client = board + '/socket.io/socket.io.js';
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const hold = async route => { await gate; await route.fallback(); };
  await pupil.route(client, hold);
  try {
    await Promise.all([pupil.waitForRequest(client), pupil.reload({ waitUntil: 'domcontentloaded' })]);
    await ownership(teacher, true);
  } finally {
    release();
    await pupil.unroute(client, hold);
  }
  p = await course(pupil);
  await ownership(pupil, false);
  assert.deepEqual(await sync(t, p, 3), third, 'student reconnect preserves both construction and feedback');

  await layout(p);
  await t.locator('[data-line-choice="AD"]').click();
  await sync(t, p, 4);
  await t.locator('[data-action="undo-interactive"]').click();
  assert.deepEqual(await sync(t, p, 3), third, 'undo restores the previous step for both participants');
  await t.locator('[data-line-choice="AD"]').click();
  await sync(t, p, 4);
  await t.locator('[data-plane-choice="DD1A1A"]').click();
  const completed = await sync(t, p, 5);
  assert.equal(completed.independentSteps, 0);
  for (const page of [teacher, pupil]) {
    assert.deepEqual(await strokes(page), drawings, 'both drawings survive reconnect and later construction steps');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), marker), 'personal progress sentinel');
  }
  assert.deepEqual(errors, []);
  console.log('SECTIONS_WORKSPACE_ROOM_OK', { split, mobile, wide });
}
withLocalBoard(run).catch(error => {
  console.error(String(error.stack || error).replace(/https?:\/\/\S+/g, '[local room URL]'));
  process.exitCode = 1;
});
