'use strict';

// Real cabinet, real SQLite and separate browser contexts with synthetic users.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { chromium } = require('playwright');
const { notebookFixture } = require('../board-server/test/helpers/notebook-fixture.cjs');

async function open(browser, f, session, hash, width = 1380) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addCookies([{ name: 'mathexam_learning_local', value: session.sessionToken,
    url: f.origin, httpOnly: true, sameSite: 'Strict' }]);
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    return [f.origin, f.trainerOrigin].includes(url.origin) ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(f.origin + '/learning/#' + hash);
  return { context, page, node: name => page.locator('[data-nb-' + name + ']') };
}

async function paint(page, offset) {
  const board = page.locator('[data-nb-drawing] canvas');
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  assert(box.width > 190 && box.height > 150);
  await page.mouse.move(box.x + 30, box.y + offset);
  await page.mouse.down();
  await page.mouse.move(box.x + 104, box.y + offset + 26, { steps: 7 });
  await page.mouse.up();
}

const waitText = (locator, exact) => locator.filter({ hasText: exact }).waitFor();

(async () => {
  const f = await notebookFixture();
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.BROWSER_EXECUTABLE_PATH,
      headless: true, args: ['--no-sandbox'] });
    const id = f.pupil.account.id;
    const teacher = await open(browser, f, f.teacher, 'students');
    const pupil = await open(browser, f, f.pupil, 'notebook=' + id, 1000);
    const peer = await open(browser, f, f.peer, 'notebook=' + id, 390);
    const pupilErrors = [], teacherErrors = [];
    pupil.page.on('pageerror', err => pupilErrors.push(err.message));
    teacher.page.on('pageerror', err => teacherErrors.push(err.message));
    await teacher.page.locator(`a[href="#notebook=${id}"]`).click();
    await waitText(teacher.node('heading'), 'Тетрадь · Ученик 1');
    await waitText(peer.node('message'), 'Эта тетрадь доступна');
    await pupil.node('empty').waitFor();
    await teacher.node('new').locator('input').fill('Отношения');
    await teacher.page.getByRole('button', { name: 'Новый лист', exact: true }).click();
    await waitText(pupil.node('title'), 'Отношения');
    await waitText(teacher.node('presence'), 'Ученик видит этот лист');
    const url = '/notebooks/' + id;
    const initial = (await f.request(f.teacher, url)).body;
    assert(initial.activePageId);
    await paint(teacher.page, 38);
    await waitText(teacher.node('status'), 'Все записи сохранены');
    await waitText(teacher.node('presence'), 'Ученик видит этот лист');
    assert.equal((await f.request(f.pupil, url)).body.page.strokes.length, 1);

    await teacher.node('material-picker').locator('summary').click();
    await teacher.node('picker-host').getByRole('searchbox').fill('3.32');
    await teacher.node('picker-host').getByRole('button', { name: /Отношения.*3.32/ }).first().click();
    await teacher.node('attach').click();
    await pupil.node('attachment').getByRole('link', { name: /Отношения.*3.32/ }).waitFor();
    assert.match(await pupil.node('attachment').locator('iframe').getAttribute('src'), /v6-book-3-32/);
    await pupil.page.waitForFunction(() => document.querySelector('[data-nb-attachment] .learning-frame')?.dataset.readonly === 'false');
    await teacher.page.waitForFunction(() => document.querySelector('[data-nb-attachment] .learning-frame')?.dataset.readonly === 'false');
    await teacher.node('turn').click();
    await waitText(pupil.node('turn-label'), 'Пишет ученик');
    await pupil.context.setOffline(true);
    await paint(pupil.page, 75);
    await waitText(pupil.node('status'), 'В браузере сохранено операций: 1');
    assert.equal((await f.request(f.teacher, url)).body.page.strokes.length, 1);
    await f.restart();
    await pupil.context.setOffline(false);
    await waitText(pupil.node('status'), 'Все записи сохранены');
    assert.equal((await f.request(f.teacher, url)).body.page.strokes.length, 2);
    await pupil.page.reload();
    await waitText(pupil.node('title'), 'Отношения');
    await waitText(pupil.node('turn-label'), 'Пишет ученик');
    await waitText(teacher.node('presence'), 'Ученик видит этот лист');
    assert.equal((await f.request(f.pupil, url)).body.activePageId, initial.activePageId);
    assert.equal((await f.request(f.pupil, url)).body.page.strokes.length, 2);
    await pupil.node('eraser').click();
    const box = await pupil.node('drawing').locator('canvas').boundingBox();
    await pupil.page.mouse.click(box.x + 31, box.y + 75);
    await waitText(pupil.node('status'), 'Все записи сохранены');
    assert.equal((await f.request(f.teacher, url)).body.page.strokes.length, 1);

    await teacher.node('new').locator('input').fill('Следующий урок');
    await teacher.page.getByRole('button', { name: 'Новый лист', exact: true }).click();
    await waitText(pupil.node('title'), 'Следующий урок');
    await pupil.node('pages').selectOption(initial.activePageId);
    await waitText(pupil.node('title'), 'Отношения');
    await waitText(pupil.node('turn-label'), 'Лист из истории');
    await pupil.page.setViewportSize({ width: 390, height: 900 });
    assert(await pupil.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await pupil.node('follow').click();
    await waitText(pupil.node('title'), 'Следующий урок');

    // The pupil draws offline while the teacher takes back the turn.
    // A rejected stroke must stay exportable and never count as saved.
    await teacher.node('turn').click();
    await waitText(pupil.node('turn-label'), 'Пишет ученик');
    const before = (await f.request(f.teacher, url)).body;
    await pupil.node('pen').click();
    await pupil.context.setOffline(true);
    await paint(pupil.page, 48);
    await waitText(pupil.node('status'), 'В браузере сохранено операций: 1');
    await teacher.node('turn').click();
    await waitText(teacher.node('turn-label'), 'Пишет учитель');
    await pupil.context.setOffline(false);
    await waitText(pupil.node('message'), 'Ход уже передан');
    const unsaved = 'Часть записей осталась только в браузере.';
    assert.equal(await pupil.node('status').innerText(), unsaved);
    await pupil.page.reload();
    await waitText(pupil.node('title'), 'Следующий урок');
    assert.equal(await pupil.node('status').innerText(), unsaved);
    assert.deepEqual((await f.request(f.teacher, url)).body.page.strokes, before.page.strokes);
    const [download] = await Promise.all([pupil.page.waitForEvent('download'), pupil.node('export').click()]);
    const copy = JSON.parse(await readFile(await download.path(), 'utf8'));
    assert.equal(copy.entries.length, 1);
    assert.equal(copy.entries[0].rejected, 'NOTEBOOK_TURN_CHANGED');
    assert.equal(copy.entries[0].request.type, 'stroke');
    assert.equal(copy.entries[0].request.pageId, before.page.id);
    assert.equal(copy.entries[0].request.turn, before.turn);
    assert(copy.entries[0].request.payload.points.length > 1);
    assert.equal(await pupil.node('status').innerText(), unsaved);
    assert.equal(await teacher.node('status').innerText(), 'Все записи сохранены');
    assert.deepEqual(teacherErrors, []);
    assert.deepEqual(pupilErrors, []);
    console.log('LEARNER_NOTEBOOK_BROWSER_OK: roster and permanent link, private sheets, trainer attachment, pen/eraser, handoff, offline writes, restart, history, rejected stroke status and export');
  } finally {
    await browser?.close();
    await f.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
