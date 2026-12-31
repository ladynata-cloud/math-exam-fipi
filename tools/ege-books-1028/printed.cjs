'use strict';
// The printed destinations are deliberately independent of the current menu.
// An updated menu cannot silently change what was printed in an earlier edition.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('./printed-2027.json');
const routes = [...new Set(Object.values(registry).flat())];

function validate(root) {
  for (const [group, count] of Object.entries({base:21, profile:19, guidedSecond:7, practice:20, workshops:8, previous:119, siteBase:31, siteProfile:40})) {
    assert.equal(new Set(registry[group]).size, count, group);
  }
  registry.guidedSecond.forEach((route, i) => {
    assert.equal(route, registry.profile[12 + i].replace('#lesson/', '#task/') + '-1/guided');
  });
  for (const route of routes) {
    const u = new URL(route, 'https://mathexam.space/');
    assert.equal(u.origin, 'https://mathexam.space');
    assert.equal(route, u.pathname + u.search + u.hash);
    const doc = u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname;
    assert(fs.statSync(path.join(root, doc)).isFile(), route);
  }
  return routes.length;
}

async function check(page, address, revisit=false) {
  const u = new URL(address);
  const {pathname, hash, searchParams} = u;
  const at = selector => page.locator(selector).first();
  const text = selector => at(selector).innerText();
  const shown = selector => at(selector).waitFor({state:'visible'});
  if (revisit) {
    await page.goto(u.origin + pathname + hash);
    await shown('#answerForm');
    assert.equal(await at('#stepAnswerForm').isVisible(), false);
  }
  const result = await page.goto(address, {waitUntil:'load'});
  assert(result && result.ok(), address);
  assert.equal(new URL(page.url()).origin, u.origin);
  assert((await text('body')).trim().length > 50, 'empty document');
  let action = 'content';
  if (pathname === '/ege-baza/path/index.html' && hash.startsWith('#lesson=')) {
    const id = hash.slice(8);
    await shown('.task-first-problem');
    const lesson = await page.evaluate(id => {
      const item = window.PathData.meta.find(m => m.id === id);
      return item && {pos:item.pos, title:item.title};
    }, id);
    assert(lesson, id);
    assert.equal((await text('.task-first-heading h1')).trim(), lesson.title);
    const chapter = registry.base.indexOf(pathname + u.search + hash);
    if (chapter >= 0) assert.equal(+lesson.pos, chapter + 1);
    if (searchParams.get('guide') === 'steps') {
      assert.equal(await at('#answerForm').isVisible(), false);
      if (await at('[data-construct=yes]').isVisible()) await at('[data-construct=yes]').click();
      await shown('#stepAnswerForm');
      await shown('#new');
      if (await at('#stepAnswer').isVisible()) {
        await at('#stepAnswer').fill('987654321');
        await at('#stepAnswerForm [type=submit]').click();
        assert((await text('#stepFeedback')).trim().length > 8);
        await at('#stepAnswer').fill('1');
        action = 'feedback+editable';
      } else {
        await shown('#stepAnswerForm [data-stepanswer-choice]');
        action = 'choice';
      }
      if (chapter === 0 && revisit) {
        await page.reload();
        await shown('#stepAnswer');
        assert.equal(await at('#stepAnswer').inputValue(), '1');
        await at('#stepAnswer').fill('210');
        await at('#stepAnswerForm [type=submit]').click();
        assert.match(await text('#taskStepsBody h2'), /^Шаг 2 из 2$/iu);
        await at('#stepAnswer').fill('79');
        await at('#returnToAnswer').click();
        assert.match(await text('#startSteps'), /шага 2/);
        await page.reload();
        await shown('#stepAnswer');
        assert.equal(await at('#stepAnswer').inputValue(), '79');
        await at('#new').click();
        await at('#bookStay').click();
        assert.equal(await at('#stepAnswer').inputValue(), '79');
        await at('#new').click();
        await at('#bookReplace').click();
        await shown('#answerForm');
        assert.equal(new URL(page.url()).searchParams.has('guide'), false);
        await page.reload();
        await shown('#answerForm');
        await at('#answer').fill('55');
        await page.goto(address);
        await shown('#answer');
        assert.equal(await at('#answer').inputValue(), '55');
        assert.equal(await at('#stepAnswer').isVisible(), false);
        assert.equal(await page.evaluate(id => window.PathCourse.state().lessons[id].help, id), false);
        await shown('#bookResumeInfo');
        await at('#startSteps').click();
        await shown('#stepAnswer');
        await at('#returnToAnswer').click();
        assert.equal(await at('#answer').inputValue(), '55');
        assert.equal(await page.evaluate(id => window.PathCourse.state().lessons[id].help, id), true);
        await at('#answer').fill('720');
        await at('#answerForm [type=submit]').click();
        await shown('#feedback.good');
        await page.reload();
        await shown('#feedback.good');
        assert.equal(await at('#answerForm').isVisible(), false);
        assert.equal(await at('#bookResumeInfo').isVisible(), false);
      }
    }
  } else if (pathname === '/ege-profil/start/index.html' && hash.startsWith('#lesson/')) {
    const id = hash.slice(8);
    if (searchParams.get('guide') === 'steps') {
      await shown('#current-step');
      assert.match(await text('#current-step'), /Шаг 1/);
      assert.equal(new URL(page.url()).hash, '#practice/' + id + '/guided');
      await shown('#practice-independent');
      if (await at('#answer').isVisible()) {
        await at('#answer').fill('987654321');
        await at('#submit-answer').click();
        await shown('#feedback.bad');
        assert((await text('#feedback')).trim().length > 8);
        await at('#answer').fill('1');
        action = 'feedback+editable';
      } else {
        await shown('#answer-form .choices');
        action = 'choice';
      }
      await at('#hint').click();
      await shown('#hint-box');
      action += '+hint';
    } else {
      await shown('#guided');
      await shown('#independent');
    }
  } else if (/^#fipi\/2027\/\d+$/.test(hash)) {
    const number = Number(hash.split('/').at(-1));
    assert.equal(pathname, number <= 12 ? '/ege-profil/start/index.html' : '/ege-profil/part-two/index.html');
    await shown('main .eyebrow');
    assert.equal((await text('main .eyebrow')).match(/№\s*(\d+)/)?.[1], String(number));
    await shown(number <= 12 ? 'main a[href^="#learn/"], main a[href$="/guided"]'
      : 'main a[href="../visual-steps/first.html#' + number + '"]');
    action = 'printed-topic-' + number;
  } else if (hash.startsWith('#work19/')) {
    await shown('.condition-text');
    assert.equal(await at('.sub[aria-current=step]').getAttribute('href'), hash);
    // The jump is a narrow-screen shortcut. A desktop already shows both columns.
    const narrow = page.viewportSize().width <= 810;
    assert.equal(await at('[data-jump-answer]').isVisible(), narrow);
    if (narrow) await at('[data-jump-answer]').click();
    await shown('#w19-proof');
    await shown('#w19-answer');
    await at('[data-start-steps]').click();
    await shown('[data-hint]');
    action = 'workshop-' + hash.split('/').pop();
  } else if (pathname.endsWith('/parameters-18/workshop.html')) {
    await shown('#beginSteps');
    assert.equal(await at('#tryAlone').getAttribute('href'), '#solo/' + hash.slice(1));
    await at('#methodHint').click();
    await shown('#signal18');
    await at('#beginSteps').click();
    await shown('#question');
    action = 'method+step';
  } else if (registry.guidedSecond.includes(pathname + hash)) {
    const i = registry.guidedSecond.indexOf(pathname + hash);
    const expected = ['1/6','5','4','240','13','0','1'][i];
    if (i === 1) {
      // The book lands on №14. Verify the three arguments before the existing draft and retry checks.
      for (const [index, name] of ['В точке A', 'AK', 'Применить теорему о трёх перпендикулярах'].entries()) {
        const proof = page.locator('[data-construction="' + index + '"]');
        await proof.waitFor();
        assert.equal(await page.locator('#step-answer').count(), 0);
        await proof.getByRole('button', {name, exact:true}).click();
      }
      await shown('[data-proof-outline]');
      assert.equal(await page.locator('[data-proof-outline] li').count(), 3);
    }
    await shown('#step-answer');
    assert((await text('main > .eyebrow')).replace(/\s/g, '').startsWith('№' + (13+i) + '·'));
    assert.match(await text('#step-form .eyebrow'), /^Шаг 1 из [1-9]\d*$/iu);
    await at('#step-answer').fill('987654321');
    await at('#step-form [type=submit]').click();
    await shown(i === 6 ? '#number-step-error' : '#feedback.error');
    await at('#step-answer').fill(expected);
    await at('#step-hint').click();
    await shown('.work .hint');
    await page.reload();
    await shown('#step-answer');
    assert.equal(await at('#step-answer').inputValue(), expected);
    await at('#step-form [type=submit]').click();
    await shown('#feedback.ok');
    assert.match(await text('#step-form .eyebrow'), /^Шаг 2 из [1-9]\d*$/iu);
    await page.reload();
    await shown('#step-answer');
    assert.match(await text('#step-form .eyebrow'), /^Шаг 2 из [1-9]\d*$/iu);
    action = 'guided+draft+resume';
  } else if (pathname === '/ege-profil/part-two/index.html' && hash.startsWith('#lesson/')) {
    const id = hash.slice(8);
    await shown('a[href^="#task/' + id + '-"][href$="/guided"]');
    await shown('a[href^="#task/' + id + '-"][href$="/independent"]');
    action = 'guided+independent';
  } else if (pathname.endsWith('/second-try.html')) {
    await shown('#guided');
    assert((await text('#level')).includes('№' + hash.slice(2) + ' /'));
    if (hash !== '#b9') {
      await shown('#guided .metrics');
      assert.match(await text('#guided .metrics'), /Шаг 1/);
      await at('#guided button[type=submit]').click();
      await shown('#guided .bad');
      await page.getByText('Подсказка к шагу',{exact:true}).first().click();
      assert((await text('#guided .result')).trim());
    } else {
      await at('#lakeLesson .hit').click();
      await shown('#lakeLesson #msg svg');
    }
    await at('#solo').click();
    await shown('#panel');
    await at('#learn').click();
    await shown('#guided');
    action = 'retry+solo+back';
  } else if (hash.startsWith('#practice-a-')) {
    await shown('#work-value');
    assert((await text('#work .kicker')).includes('№' + hash.split('-').pop() + ' · А'));
    await at('#work-value').fill('99999');
    await at('#work-value').press('Enter');
    assert((await text('#work-feedback')).trim().length > 0);
    await at('#work-value').fill('1');
    action = 'feedback+editable';
  } else if (pathname.endsWith('/profile-extra.html') || pathname === '/ege-profil/exam/variant.html') {
    await shown('#task-text');
    assert.equal((await text('#topic-group')).match(/№\s*(\d+)/)?.[1], searchParams.get('m'));
    assert((await text('#task-text')).trim());
    action = 'printed-exercise-' + searchParams.get('m');
  } else if (hash === '#angles17' || hash === '#match18') {
    await shown(hash + ' form input');
    await shown(hash + ' .practice-bar button');
    action = 'interactive-panel';
  } else if (hash === '#foundation') {
    assert.match(await text('h1'), /Дроби/);
  } else if (hash === '#practice/fn-parabola/independent') {
    await shown('#answer-form');
    assert.equal(new URL(page.url()).hash, hash);
  } else if (hash) {
    await shown(hash);
  } else if (searchParams.has('place')) {
    assert.equal(await at('#place').inputValue(), searchParams.get('place'));
  } else if (searchParams.get('topic') === 'extrema') {
    assert.match(await text('#modeChips [aria-pressed=true]'), /экстремумы/);
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'overflow');
  return {action, end:page.url().slice(u.origin.length)};
}

async function run(browser, origin) {
  assert.equal(new URL(origin).hostname, '127.0.0.1');
  validate(path.resolve(__dirname, '../..'));
  const failed = [];
  for (const width of [360,1280]) {
    const pending = [...routes.map(route=>({route,revisit:false})),
      ...registry.base.map(route=>({route,revisit:true}))];
    async function worker() {
      while (pending.length) {
        const {route,revisit} = pending.shift();
        const ctx = await browser.newContext({viewport:{width,height:800}, reducedMotion:'reduce', serviceWorkers:'block'});
        try {
          await ctx.route('**/*', r => r.request().url().startsWith(origin + '/') ? r.continue() : r.abort());
          const page = await ctx.newPage();
          page.setDefaultTimeout(5000);
          const errors = [];
          page.on('pageerror', e => errors.push(e.message));
          const observed = await check(page, origin + route, revisit);
          assert.deepEqual(errors, []);
          console.log(revisit ? 'EGE_REPEAT_ROUTE' : 'EGE_PRINTED_ROUTE', JSON.stringify({width, route, ...observed}));
        } catch (error) {
          failed.push({width, route, revisit, error:error.message.slice(0,450)});
          console.error('EGE_PRINTED_FAILURE', JSON.stringify(failed.at(-1)));
        } finally {
          await ctx.close();
        }
      }
    }
    await Promise.all([worker(), worker()]);
  }
  assert.deepEqual(failed, []);
  console.log('EGE_PRINTED_ROUTES_OK', routes.length, '+', registry.base.length, 'repeat visits at 360 and 1280');
}
module.exports = run;
if (require.main === module) console.log('EGE_PRINTED_PATHS_OK', validate(path.resolve(__dirname, '../..')));
