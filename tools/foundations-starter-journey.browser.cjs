'use strict';

const assert = require('node:assert/strict');
const { readFile, stat } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const coursePath = '/foundations/';
const hash = '#course-5-6';
const visitsKey = 'mathExamFoundations.visits.v1';
const progressKey = 'mathExamFoundations.grade56.v1';
const content = require('../foundations/grades-56-content.js');
const lessons = content.lessons || content;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let filename = path.resolve(root, '.' + pathname);
    if (!filename.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    if ((await stat(filename)).isDirectory()) filename = path.join(filename, 'index.html');
    response.setHeader('Content-Type', (mime[path.extname(filename)] || 'application/octet-stream') + '; charset=utf-8');
    response.end(await readFile(filename));
  } catch { response.writeHead(404).end(); }
});

async function chooseLesson(course, id) {
  const button = course.locator('[data-lesson="' + id + '"]');
  if (!await button.isVisible()) await course.locator('#f56-lessons-toggle').click();
  await button.click();
}

async function finishFractionScaffold(course) {
  const choice = value => course.locator('[data-action=micro][data-value="' + value + '"]');
  const next = course.locator('[data-action=next]');
  assert.equal(await next.isVisible(), false, 'the explanation waits for the pupil to construct it');
  assert.equal(await course.locator('.f56-example-answer').isVisible(), false);
  await course.locator('[data-model-action=partition][data-value="6"]').click();
  const wrongChoice = course.locator('[data-action=micro]:not([data-value="3"])').first();
  await wrongChoice.click();
  assert.equal(await next.isVisible(), false, 'a wrong count cannot bypass the model');
  await choice('3').focus();
  await choice('3').press('Enter');
  await choice('2').click();
  assert(await next.isVisible(), 'three completed arithmetic choices unlock the worked explanation');
}

async function exercise(browser, origin, width) {
  const context = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const network = [], errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('websocket', () => network.push('socket'));
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== origin || request.method() !== 'GET' || ['xhr', 'fetch', 'eventsource'].includes(request.resourceType())) {
      network.push(request.method() + ' ' + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  try {
    await page.goto(origin + coursePath);
    const link = page.locator('a[href$="' + hash + '"]').first();
    await link.waitFor();
    for (let tab = 0; tab < 32 && !await link.evaluate(el => document.activeElement === el); tab++) {
      await page.keyboard.press('Tab');
    }
    assert(await link.evaluate(el => el === document.activeElement), 'the starter link is in the tab order');
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, hash, 'real public course link is keyboard accessible');
    const course = page.locator(hash), answer = course.locator('#f56-answer');
    const command = name => course.locator('[data-action="' + name + '"]');
    const view = () => page.evaluate(() => window.MathExamFoundation56.view());
    const stage = async name => {
      await page.waitForFunction(expected => window.MathExamFoundation56.view().stage === expected, name);
      const layout = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
      assert(layout.content <= layout.viewport + 1, name + ' fits the viewport at ' + width);
    };
    const submit = async value => {
      await answer.fill(String(value));
      await answer.press('Enter');
    };
    const beforeRehearsal = await view();
    await course.locator('#f56-how-toggle').click();
    const rehearsal = course.locator('#f56-how');
    await rehearsal.getByRole('button',{name:'2',exact:true}).click();
    assert((await rehearsal.getByRole('status').innerText()).trim());
    await rehearsal.getByRole('button',{name:'3',exact:true}).click();
    await rehearsal.getByRole('button',{name:'4',exact:true}).click();
    await rehearsal.getByRole('button',{name:'К моему уроку'}).click();
    assert.deepEqual(await view(), beforeRehearsal, 'the optional rehearsal does not alter the lesson or its results');
    const priorVisits = await page.evaluate(key => localStorage.getItem(key), visitsKey);
    const lesson = width === 320 ? lessons[2] : lessons[0];
    const other = width === 320 ? lessons[5] : lessons[4];
    const map = course.locator('#f56-map'), toggle = course.locator('#f56-map-toggle');
    const keyActivate = async target => { await target.focus(); await page.keyboard.press('Enter'); };
    const waitMap = mode => page.waitForFunction(expected => document.querySelector('#f56-map')?.dataset.mapView === expected, mode);
    if (await map.getAttribute('data-map-view') === 'list') await keyActivate(toggle);
    await waitMap('overview');
    assert.equal(await map.locator('[data-lesson]:visible').count(), 6, 'overview exposes the whole route');
    await keyActivate(map.locator('[data-map-topic="' + (width === 320 ? 'fractions' : 'decimals') + '"]'));
    await waitMap('topic');
    await keyActivate(map.locator('[data-lesson="' + lesson.id + '"]'));
    await waitMap('skill');
    await keyActivate(map.locator('[data-map-action=open]'));
    await waitMap('list');
    await stage('probe');
    assert.equal(lessons[(await view()).lessonIndex].id, lesson.id);
    assert.equal(await map.locator('[data-lesson="' + lesson.id + '"]').getAttribute('aria-current'), 'step');
    await keyActivate(toggle);
    await waitMap('overview');
    assert.equal(lessons[(await view()).lessonIndex].id, lesson.id, 'returning to overview preserves the active learner path');
    assert.equal(new URL(page.url()).hash, hash);
    assert.equal(await map.evaluate(el => el.getAnimations({subtree:true}).filter(a => a.playState === 'running').length), 0, 'reduced-motion navigation has no running animation');
    await keyActivate(toggle);
    await waitMap('list');
    const family = course.locator('#f56-family');
    await family.locator('summary').click();
    assert(await family.locator('[data-result="' + lesson.id + '"]').isVisible());
    assert(!['supported', 'independent'].includes((await view()).statuses[lesson.id]), 'visiting a lesson does not award credit');
    await command('answer').click();
    assert(!['supported', 'independent'].includes((await view()).statuses[lesson.id]), 'blank diagnostic cannot grant an outcome');
    if (lesson.id === 'place-value') {
      await course.locator('[data-digit="2"]').click();
      assert.equal(await answer.inputValue(), '2');
      assert.equal((await view()).canNext, false, 'selecting a digit prepares a draft without grading it');
      await answer.fill('');
    }

    // Continue learning with the entire browser offline after public assets have loaded.
    await context.setOffline(true);
    await command('skipProbe').click();
    await stage('worked');
    assert(await course.locator('[data-model]').isVisible(), 'worked example supplies a visible model');
    await command('next').click();
    await stage('practice');
    const knownWrong = Object.keys(lesson.practice.wrong)[0];
    await submit(knownWrong);
    assert.equal((await view()).feedback.kind, 'incorrect');
    assert((await course.locator('#f56-feedback').innerText()).includes(lesson.practice.wrong[knownWrong]), 'specific misconception gets its authored hint');
    await command('hint').click();
    await submit(lesson.practice.answer);
    await command('next').click();
    await stage('transfer');
    const first = (await view()).transferIndex;
    await command('hint').click();
    await submit(lesson.transfer[first].answer);
    if ((await view()).stage !== 'done') await command('next').click();
    await stage('done');
    assert.equal((await view()).statuses[lesson.id], 'supported', 'correct after help is supported evidence');
    const supportedText = await family.locator('[data-result="' + lesson.id + '"]').innerText();
    await command('retry').click();
    await stage('transfer');
    const fresh = (await view()).transferIndex;
    assert.notEqual(fresh, first, 'fresh independent check has a different task');
    await answer.fill('12,');
    await context.setOffline(false);
    await page.reload();
    await stage('transfer');
    assert.equal(await answer.inputValue(), '12,', 'partially typed answer survives reload');
    assert.equal((await view()).transferIndex, fresh);
    assert.equal((await view()).statuses[lesson.id], 'supported', 'reload does not clear assistance history');
    await submit(lesson.transfer[fresh].answer);
    if ((await view()).stage !== 'done') await command('next').click();
    await stage('done');
    assert.equal((await view()).statuses[lesson.id], 'independent');
    if (!await family.evaluate(el => el.open)) await family.locator('summary').click();
    const independentText = await family.locator('[data-result="' + lesson.id + '"]').innerText();
    assert.match(supportedText, /с помощью/i);
    assert.match(independentText, /самостоятельно/i, 'adult summary distinguishes assisted and independent evidence');

    await chooseLesson(course, other.id);
    await stage('probe');
    await submit(other.probe.answer);
    if ((await view()).stage === 'probe') await command('next').click();
    await stage('transfer');
    assert.notEqual((await view()).statuses[other.id], 'independent', 'correct diagnostic alone is insufficient');
    await submit(other.transfer[(await view()).transferIndex].answer);
    if ((await view()).stage !== 'done') await command('next').click();
    await stage('done');
    assert.equal((await view()).statuses[other.id], 'independent', 'a fresh first independent transfer earns evidence');
    const estimate = width === 320 ? lessons[3] : lessons[1];
    await chooseLesson(course, estimate.id);
    await command('skipProbe').click();
    await stage('worked');
    if (estimate.id === 'fraction-add') await finishFractionScaffold(course);
    await command('next').click();
    await stage('practice');
    const bounds = async (lower, upper) => {
      await course.locator('#f56-lower').fill(lower);
      await course.locator('#f56-upper').fill(upper);
      await command('bounds').click();
    };
    await bounds('1', '1');
    assert.equal((await view()).corridor.step, 'bounds');
    if (estimate.id === 'decimal-ops') {
      await bounds('3', '4');
    } else {
      await bounds('2', '3');
      await submit(estimate.practice.answer);
      assert.equal((await view()).corridor.step, 'outside', 'the fraction can lie outside a freely chosen interval');
      assert.equal((await view()).canNext, false);
      await command('reviseBounds').click();
      await bounds('0', '1');
      assert.equal(await answer.inputValue(), String(estimate.practice.answer));
    }
    await submit(estimate.practice.answer);
    assert.equal((await view()).feedback.kind, 'correct');
    await command('next').click();
    if (estimate.id === 'decimal-ops') {
      for (const value of ['3','5']) {
        await command('warmExchange').click();
        await course.locator('[data-action=warmRemainder][data-value="' + value + '"]').click();
      }
    }
    await stage('transfer');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), visitsKey), priorVisits);
    assert(await page.evaluate(key => Boolean(localStorage.getItem(key)), progressKey));
    assert.deepEqual(network, [], 'no external requests, runtime APIs or writes');
    assert.deepEqual(errors, [], 'no browser errors');
    console.log('PASS ' + width + 'px: keyboard entry, model, targeted correction, supported and new independent transfer, resume, family summary, offline learning');
  } finally { await context.close(); }
}

async function allWorkedModels(browser, origin) {
  const context = await browser.newContext({viewport:{width:320,height:850}, serviceWorkers:'block'});
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(origin + coursePath + hash);
    const course = page.locator(hash);
    const destination = await context.newPage();
    const visited = new Set();
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    for (const lesson of lessons) {
      await chooseLesson(course, lesson.id);
      await course.locator('[data-action="skipProbe"]').click();
      if (lesson.id === 'fraction-add') await finishFractionScaffold(course);
      const figure = course.locator('[data-model="' + lesson.model.kind + '"]');
      assert(await figure.getByRole('img').isVisible(), lesson.id + ': visible worked diagram');
      assert(await figure.getByRole('img').getAttribute('aria-label'), lesson.id + ': spoken description');
      assert.equal((await figure.locator('figcaption').innerText()).trim(), lesson.model.caption);
      const box = await figure.boundingBox();
      assert(box && box.width > 0 && box.x >= -1 && box.x + box.width <= 321, lesson.id + ': model fits a 320px screen');
      assert.equal(await course.locator('.f56-steps li').count(), lesson.worked.steps.length);
      const links = await page.evaluate(() => window.MathExamFoundation56.view().practiceLinks);
      for (const {href} of links) {
        const target = new URL(href, origin);
        const result = await destination.goto(target.href);
        if (result) assert.equal(result.status(), 200, href);
        assert.equal(new URL(destination.url()).origin, origin, href);
        if (target.hash.startsWith('#lesson/')) {
          await destination.waitForFunction(id => Boolean(window.WorkshopCurriculum?.byId[id]), target.hash.slice(8));
        } else if (target.hash.startsWith('#lesson=')) {
          await destination.waitForFunction(id => window.PathData?.meta.some(lesson => lesson.id === id), target.hash.slice(8));
        }
        visited.add(href);
      }
    }
    assert.equal(visited.size, 12);
    console.log('PASS 6 illustrated worked examples at 320px and 12 public practice routes');
  } finally { await context.close(); }
}

async function decimalEstimateOnScreen(browser, origin, width) {
  const context = await browser.newContext({viewport:{width,height:740}});
  try {
    const page = await context.newPage();
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin + '/foundations/?lesson=decimal-ops#course-5-6');
    const course = page.locator('#course-5-6');
    await course.locator('[data-action=skipProbe]').click();
    await course.locator('[data-action=next]').click();
    const panel = course.locator('#f56-corridor'), feedback = course.locator('#f56-feedback');
    const fill = async (low,high) => {
      await panel.getByLabel('Меньшее число',{exact:true}).fill(low);
      await panel.getByLabel('Большее число',{exact:true}).fill(high);
      await panel.getByRole('button',{name:'Проверить',exact:true}).click();
    };
    assert.match(await panel.innerText(),/Между какими двумя соседними натуральными числами находится сумма 3,2 \+ 0,15/);
    assert.ok(!(await panel.innerText()).includes('3,35'));
    assert.equal(await panel.locator('figure').count(),0);
    assert.equal(await panel.locator('#f56-answer').count(),0);
    await fill('2','3');
    assert.match(await feedback.innerText(),/3,2/);
    assert.equal(await panel.locator('#f56-answer').count(),0);
    const first=panel.locator('.f56-decimal-estimate-axis span').first(), mark=panel.locator('.f56-decimal-estimate-axis span').nth(1);
    await first.waitFor();
    assert.equal(await mark.innerText(),'3,2');
    const center=loc=>loc.evaluate(e=>{const b=e.getBoundingClientRect();return b.x+b.width/2});
    const end=panel.locator('.f56-decimal-estimate-axis span').last();
    const a=await center(first),b=await center(end),x=await center(mark);
    assert.ok(Math.abs((x-a)/(b-a)-.2)<.01);
    assert.match(await panel.locator('figcaption').innerText(),/0,8.*0,15/);
    await fill('3','5');
    assert.match(await feedback.innerText(),/подряд/);
    assert.ok(!(await panel.innerText()).includes('3,35'));
    await fill('3','4');
    const exact=panel.locator('#f56-answer');
    await exact.waitFor();
    assert.match(await panel.innerText(),/больше 3 и меньше 4/);
    await exact.fill('3,19');
    // A previous course release accepted any ordered pair and kept the unfinished exact draft.
    await page.evaluate(k=>{const v=JSON.parse(localStorage.getItem(k));Object.assign(v.fields['decimal-ops'].corridor,{low:'2',high:'3',step:'answer'});localStorage.setItem(k,JSON.stringify(v));}, progressKey);
    await page.reload();
    await panel.getByLabel('Меньшее число',{exact:true}).waitFor();
    assert.equal(await panel.getByLabel('Меньшее число').inputValue(),'2');
    await fill('3','4');
    assert.equal(await exact.inputValue(),'3,19');
    await exact.fill('3,35');
    await panel.locator('[data-action=answer]').click();
    assert.equal(await page.evaluate(()=>window.MathExamFoundation56.view().canNext),true);
    await page.evaluate(k=>{const v=JSON.parse(localStorage.getItem(k));Object.assign(v.fields['decimal-ops'].corridor,{low:'2',high:'3',step:'answer'});localStorage.setItem(k,JSON.stringify(v));},progressKey);
    await page.reload();
    await course.getByText('Точный ответ уже проверен.',{exact:false}).waitFor();
    assert.equal(await page.evaluate(()=>window.MathExamFoundation56.view().canNext),true);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  } finally { await context.close(); }
}

async function testTwoTabs(browser, origin, width) {
  const context = await browser.newContext({viewport:{width, height:810}, reducedMotion:'reduce'});
  const errors=[];
  const entry=origin+'/foundations/?lesson=place-value#course-5-6';
  const tab=async()=>{
    const page=await context.newPage();
    page.setDefaultTimeout(6500);
    page.on('pageerror',err=>errors.push(String(err)));
    await page.goto(entry);
    await page.locator('#course-5-6[data-lesson-id="place-value"]').waitFor();
    return page;
  };
  const action=(p,name)=>p.locator('#course-5-6 [data-action="'+name+'"]').first();
  const commit=async (page,value)=>{
    const field=page.locator('#f56-answer');
    await field.fill(value);
    await field.press('Enter');
    await action(page,'next').click();
  };
  try {
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const a=await tab(), b=await tab();
    const input=b.locator('#f56-answer');
    await commit(a,'4');
    await input.fill('4');
    await b.locator('#course-5-6[data-stage="transfer"]').waitFor();
    assert.equal(await input.inputValue(),'');
    assert.match(await b.locator('#f56-feedback').innerText(),/другой вкладке/);
    await commit(a,'12,63');
    await action(a,'retry').click();
    await action(b,'hint').click();
    assert.match(await b.locator('#f56-feedback').innerText(),/другой вкладке/);
    const stale=await b.evaluate(()=>window.MathExamFoundation56.view());
    assert.equal(stale.transferIndex,1);
    assert.equal(stale.feedback,null);
    await action(a,'hint').click();
    await commit(a,'7,08');
    await a.reload();
    const history=await a.evaluate(()=>window.MathExamFoundation56.view().attempts['place-value']);
    assert.deepEqual(history,['independent','hint']);
    await a.locator('#f56-family summary').click();
    const label=await a.locator('[data-result="place-value"]').innerText();
    assert.match(label,/самостоятельно.*помощью подсказки/s);
    assert.equal(await action(a,'retry').count(),0);
    assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    // Put the lesson at its estimate step before both tabs render the form.
    await a.evaluate(()=>{
      const c=window.MathExamFoundation56;
      c.act('choose','fraction-add');c.act('skipProbe');
      for(const x of ['6','3','2'])c.act('micro',x);
      c.act('next');
    });
    for(const page of [a,b]){
      await page.goto(origin+'/foundations/?lesson=fraction-add#course-5-6');
      await page.locator('#f56-lower').waitFor();
    }
    await a.locator('#f56-lower').fill('1/3');
    await a.locator('#f56-upper').fill('2/3');
    await b.locator('#f56-lessons-toggle').click();
    await b.locator('#f56-lessons [data-lesson="fraction-add"]').click();
    assert.equal(await b.locator('#f56-lower').inputValue(),'1/3');
    assert.equal(await b.locator('#f56-upper').inputValue(),'2/3');
    await b.locator('#f56-lower').fill('0');
    await b.reload();
    await b.locator('#f56-lower').waitFor();
    assert.equal(await b.locator('#f56-upper').inputValue(),'2/3');
    assert.deepEqual(errors,[]);
    console.log('FOUNDATION_TWO_TABS_OK',width);
  } finally {await context.close()}
}

async function enterChosenLesson(browser, origin) {
  const context = await browser.newContext({ viewport: {width:320,height:740} });
  const page = await context.newPage();
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin + '/school-discovery/');
    await page.getByRole('link', {name:'Сложить доли одной полоски'}).click();
    const course = page.locator('#course-5-6');
    await page.locator('#course-5-6[data-lesson-id="fraction-add"]').waitFor();
    const draft = page.locator('#f56-answer');
    await draft.fill('2/5');
    await page.goto(origin + '/school-discovery/atlas/#area/school/skill/ratio');
    await page.getByRole('link',{name:'Решить задачу на пропорцию'}).click();
    await page.locator('#course-5-6[data-lesson-id="proportion"]').waitFor();
    await chooseLesson(course,'fraction-add');
    assert.equal(new URL(page.url()).searchParams.get('lesson'),'fraction-add');
    assert.equal(await draft.inputValue(),'2/5');
    await page.reload();
    await page.locator('#course-5-6[data-lesson-id="fraction-add"]').waitFor();
    assert.equal(await draft.inputValue(),'2/5');
    await page.goto(origin + '/foundations/?lesson=unknown#course-5-6');
    await page.locator('#course-5-6[data-lesson-id="fraction-add"]').waitFor();
    const report = await page.evaluate(() => window.MathExamFoundation56.view().statuses);
    assert.ok(Object.values(report).every(s => !['supported','independent'].includes(s)));
    console.log('PASS workshop and atlas open the chosen skill, preserving drafts and results after reload');
  } finally { await context.close(); }
}

(async () => {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, headless: true });
    const origin = 'http://127.0.0.1:' + server.address().port;
    for (const width of [320,390,1280]) await decimalEstimateOnScreen(browser,origin,width);
    console.log('PASS decimal estimate: adjacent natural numbers, exact visual scale, feedback, restored drafts and earned credit at 320/390/1280');
    await enterChosenLesson(browser, origin);
    for (const width of [320,1280]) await testTwoTabs(browser,origin,width);
    for (const width of [320, 1280]) await exercise(browser, origin, width);
    await allWorkedModels(browser, origin);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
