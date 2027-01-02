'use strict';

// Real Chromium checks supplement the exact arithmetic and jsdom state tests.
// Run with the pinned Playwright installation from task6-minimal.yml.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const trainerPath = '/trainers/oge-task6-fractions.html';
const artifacts = path.resolve(root, process.env.TASK6_BROWSER_ARTIFACTS || 'artifacts/task6-minimal');
const errors = [];
const requests = [];
fs.mkdirSync(artifacts, { recursive: true });

const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/test-frame') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end('<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Встроенный тренажёр</title><style>html,body{margin:0;height:100%}iframe{display:block;border:0;width:100%;height:100%}</style><iframe title="Задание 6" src="' + trainerPath + '?embedded=1"></iframe></html>');
    return;
  }
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404); response.end(); return;
  }
  const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(file)] || 'application/octet-stream';
  response.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
  fs.createReadStream(file).pipe(response);
});

function watch(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!/^(?:https?:\/\/127\.0\.0\.1:|file:|data:)/.test(request.url())) requests.push(request.url());
  });
}
async function state(page, expression) { return page.evaluate(source => eval(source), expression); }
async function showTask(page, index) {
  await state(page, `cat='all';startSet();pos=${index};renderTask()`);
}
async function exactStep(page, offset = 0) {
  return state(page, `Task6Hints.plan(TASKS[order[pos]]).steps[${offset}].expected.map(String).join('/')`);
}
async function noOverflow(page, label) {
  const box = await page.evaluate(() => ({
    width: innerWidth,
    body: document.body.scrollWidth,
    root: document.documentElement.scrollWidth,
    expression: document.querySelector('#card .expr')?.getBoundingClientRect().toJSON(),
  }));
  assert.ok(box.root <= box.width + 1, label + ': document does not scroll sideways ' + JSON.stringify(box));
  assert.ok(box.body <= box.width + 1, label + ': body does not scroll sideways');
  if (box.expression) {
    assert.ok(box.expression.left >= -1 && box.expression.right <= box.width + 1, label + ': expression stays in its own viewport');
  }
}
async function initialScreen(page) {
  await page.locator('#ans').waitFor();
  assert.equal(await page.locator('#settings').evaluate(element => element.open), false);
  assert.equal(await page.locator('#hintPanel').isVisible(), false);
  assert.equal(await page.locator('#hintToggle').getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('#reveal').isVisible(), false);
  assert.equal(await page.locator('#stats').isVisible(), false);
  assert.equal(await page.locator('#taskJump').isVisible(), false);
  assert.equal(await page.locator('#card > .expr, #card .task-expression').count(), 1);
  for (const id of ['hintToggle', 'ans', 'check', 'skip']) {
    assert.ok(await page.locator('#' + id).isVisible(), id + ' is visible');
    const box = await page.locator('#' + id).boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44, id + ' has a 44px touch target');
  }
}
async function screenshot(page, name) {
  await page.screenshot({ path: path.join(artifacts, name + '.png'), fullPage: true });
}

async function retainedProgress(page, width) {
  const persisted = 'JSON.stringify({cat,order,pos,shuffle,records,streak})';
  const before = await state(page, persisted);
  await page.reload();
  await page.locator('#ans').waitFor();
  assert.equal(await state(page, persisted), before, width + 'px: next position and earned result survive reload');
  assert.equal(await state(page, 'pos'), 1);
  assert.equal(await state(page, 'summarizeRecords(order,records).independent'), 1);

  // This is a real navigation action followed by reload: a restored correct
  // result must not force the learner forward over a requested previous task.
  await page.locator('#previous').click();
  assert.equal(await state(page, 'pos'), 0);
  await page.reload();
  await page.locator('#ans').waitFor();
  assert.equal(await state(page, 'pos'), 0, width + 'px: previous position survives reload');
  assert.equal(await page.locator('#ans').inputValue(), '-0,62');
  assert.equal(await state(page, 'currentRecord().status'), 'solved-first');
  await page.locator('#settings > summary').click();
  assert.ok(await page.locator('#counter').isVisible());
  assert.match(await page.locator('#counter').innerText(), /самостоятельно 1\s/);
  await page.locator('#settings > summary').click();
  await page.locator('#check').click();
  assert.match(await page.locator('#mark').innerText(), /результат уже учтён/);
  assert.equal(await state(page, 'streak'), 1, width + 'px: replay after reload cannot increase streak');
  assert.equal(await state(page, 'summarizeRecords(order,records).independent'), 1,
    width + 'px: replay after reload cannot award duplicate credit');
  await page.locator('#check').click();
  assert.equal(await state(page, 'pos'), 1);
  console.log('PASS retained result, next/previous reload and single credit at ' + width + 'px');
}

async function examModeAndSign(page,width) {
  await initialScreen(page);
  assert.equal(await page.locator('#examFormat').isVisible(),false);
  await page.locator('#settings > summary').click();
  await page.locator('#examFormat').check();
  await noOverflow(page,width+'px notation setting');
  await page.locator('#settings > summary').click();
  assert.ok(await page.locator('#formatHint').isVisible());
  await page.locator('#ans').fill('31/50');
  await page.locator('#check').click();
  assert.equal(await page.locator('#mark').innerText(),'Пока неверно. Попробуй ещё раз.');
  assert.equal(await state(page,'currentRecord().wrongAttempts'),1);
  await page.locator('#ans').fill('-62/100');
  await page.locator('#check').click();
  assert.match(await page.locator('#mark').innerText(),/Значение верно.*бланка/);
  assert.equal(await state(page,'currentRecord().wrongAttempts'),1);
  assert.equal(await state(page,'answeredCur'),false);
  assert.equal(await state(page,'streak'),0);
  await noOverflow(page,width+'px notation feedback');
  await page.locator('#ans').fill('-0,62');
  await page.locator('#check').click();
  assert.equal(await state(page,'currentRecord().status'),'solved-retry');
  assert.equal(await state(page,'streak'),1);
  await page.locator('#ans').press('Enter');
  assert.equal(await state(page,'pos'),1);
  assert.ok(await page.locator('#formatHint').isVisible());
  await page.reload();
  await page.locator('#ans').waitFor();
  assert.equal(await state(page,'examFormatActive()'),false);
  assert.equal(await state(page,'streak'),1);
}
async function isolatedLesson(browser, origin) {
  const page=await browser.newPage({viewport:{width:320,height:640},reducedMotion:'reduce'});
  try{
    watch(page);
    page.setDefaultTimeout(5000);
    const url=origin+trainerPath;
    const storage=()=>page.evaluate(()=>[
      localStorage.getItem('mathExam.oge6.practice.v1'),
      sessionStorage.getItem('mathExam.oge6.tabDrafts.v1'),
      sessionStorage.getItem('mathExam.oge6.tabReturn.v1')
    ]);
    await page.goto(url);
    await page.locator('#ans').fill('40/51');
    await page.locator('#check').click();
    await page.locator('#ans').fill('23/51');
    const privateWork=await storage();
    assert(privateWork[0] && privateWork[1]?.includes('23/51'));
    for(const query of ['mode=class','wl=1','mode=projector','wl=1&projector=1']){
      const large=query.includes('projector');
      await page.setViewportSize(large?{width:1280,height:800}:{width:320,height:640});
      await page.goto(url+'?'+query+'#taskHeading');
      await initialScreen(page);
      assert.equal(await page.locator('#ans').inputValue(),'');
      assert.equal(await state(page,'currentRecord().wrongAttempts'),0);
      assert.equal(await page.locator('a[href]:not([href^="#"]):visible').count(),0);
      assert(await page.locator('#check').evaluate(button=>button.getBoundingClientRect().bottom<=innerHeight));
      assert.equal(await state(page,"document.documentElement.dataset.projector==='on'"),large);
      assert.equal(new URL(page.url()).hash,'#taskHeading');
      await noOverflow(page,query);
      await page.locator('#ans').fill('31/50');
      await page.locator('#check').click();
      assert.equal(await page.locator('#mark').innerText(),'Пока неверно. Попробуй ещё раз.');
      await page.locator('#ans').fill('-31/50');
      assert.equal(await page.locator('#mark').innerText(),'');
      await page.locator('#hintToggle').click();
      assert(await page.locator('#stepPrompt').isVisible());
      await page.locator('#hintToggle').click();
      await page.locator('#check').click();
      assert.equal(await state(page,'currentRecord().status'),'supported');
      await page.locator('#check').click();
      await page.locator('#ans').fill('1,8');
      await page.locator('#ans').press('Enter');
      assert.equal(await state(page,'currentRecord().status'),'solved-first');
      assert.equal(await state(page,'summarizeRecords(order,records).independent'),1);
      assert.deepEqual(await storage(),privateWork);
    }
    await page.goto(url+'?mode=class&hints=0');
    assert(await page.locator('#hintToggle').isHidden());
    assert(await page.locator('#check').isVisible());
    await page.goto(url);
    assert.equal(await page.locator('#ans').inputValue(),'23/51');
    assert.equal(await state(page,'currentRecord().wrongAttempts'),1);
    // Public pages use the common header. If it cannot load, the original
    // two links must still work. No duplicates after leaving the projector.
    for(const target of ['/','/trainers/oge-course/']){
      const links=page.locator(`:is(nav.oge-wayfinding,#mx-shell) a[href="${target}"]:visible`);
      assert.equal(await links.count(),1,target);
      assert((await links.first().innerText()).trim());
    }
    assert.deepEqual(await storage(),privateWork);
    console.log('PASS lesson and projector isolation, guided work and fresh independent task');
  }finally{await page.close();}
}

async function run() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ headless: true,
      ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}),
    });
    await isolatedLesson(browser,origin);
    let context, page;

    for (const width of [320, 360, 1280]) {
      // Each viewport checks a first visit. A separate context isolates saved
      // progress; navigation in the same context must now restore that progress.
      if (context) await context.close();
      context = await browser.newContext({ viewport: { width, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce' });
      page = await context.newPage();
      watch(page);
      await page.goto(origin + trainerPath);
      await initialScreen(page);
      assert.equal(await state(page, 'pos'), 0, width + 'px: a fresh context starts at the first task');
      assert.equal(await state(page, 'Object.keys(records).length'), 0, width + 'px: fresh history is empty');
      await noOverflow(page, width + 'px initial');
      await screenshot(page, width + '-question');

      const before = await state(page, 'JSON.stringify({records,streak,pos,answeredCur})');
      await page.locator('#hintToggle').click();
      assert.ok(await page.locator('#stepAnswer').isVisible());
      assert.equal(await page.locator('#solutionDetails').evaluate(element => element.open), false);
      const prompt = await page.locator('#stepPrompt').innerText();
      const expected = await exactStep(page);
      await page.locator('#stepAnswer').fill('1/0');
      await page.locator('#stepAnswer').press('Enter');
      assert.equal(await page.locator('#stepPrompt').innerText(), prompt);
      assert.ok((await page.locator('#stepFeedback').innerText()).trim());
      await page.locator('#stepAnswer').fill(expected);
      await page.locator('#stepAnswer').press('Enter');
      const accepted = await page.locator('#hintSteps').innerText();
      assert.ok(accepted.trim(), 'Accepted intermediate result remains visible');
      await page.locator('#hintToggle').click();
      await page.locator('#hintToggle').click();
      assert.equal(await page.locator('#hintSteps').innerText(), accepted);
      assert.equal(await page.locator('#ans').inputValue(), '');
      assert.equal(await state(page, 'JSON.stringify({records,streak,pos,answeredCur})'), before);
      await noOverflow(page, width + 'px hint');
      await screenshot(page, width + '-hint');

      await page.locator('#ans').fill('-0,62');
      await page.locator('#ans').press('Enter');
      assert.equal(await state(page, 'currentRecord().status'), 'supported');
      assert.equal(await state(page, 'streak'), 0);
      assert.match(await page.locator('#mark').innerText(), /с помощью/);
      assert.equal(await state(page, 'pos'), 0);
      assert.equal(await page.locator('#ans').evaluate(element => element.readOnly), true);
      await page.locator('#ans').press('Enter');
      assert.equal(await state(page, 'pos'), 1);
      assert.equal(await page.locator('#hintPanel').isVisible(), false);
      assert.equal((await page.locator('#hintSteps').textContent()).trim(), '');
      assert.equal(await state(page, 'records[order[0]].status'), 'supported');
      await page.reload();
      await page.locator('#previous').click();
      assert.equal(await state(page, 'pos'), 0);
      assert.equal(await state(page, 'currentRecord().status'), 'supported');
      assert.equal(await page.locator('#ans').inputValue(), '-0,62');
      await page.locator('#settings > summary').click();
      assert.match(await page.locator('#counter').innerText(), /самостоятельно 0 · с помощью 1/);
      await page.locator('#settings > summary').click();
      await page.locator('#check').click();
      assert.equal(await state(page, 'streak'), 0);
      assert.equal(await state(page, 'summarizeRecords(order,records).independent'), 0);
      assert.equal(await state(page, 'summarizeRecords(order,records).supported'), 1);
      console.log('PASS minimal screen, guided step and keyboard at ' + width + 'px');

      // Keep every positive independent-credit and retention check in a clean context.
      await context.close();
      context = await browser.newContext({ viewport: { width, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce' });
      page = await context.newPage();
      watch(page);
      await page.goto(origin + trainerPath);
      await initialScreen(page);
      await page.locator('#ans').fill('-0,62');
      await page.locator('#ans').press('Enter');
      assert.equal(await state(page, 'currentRecord().status'), 'solved-first');
      assert.equal(await state(page, 'pos'), 0);
      assert.equal(await page.locator('#ans').evaluate(element => element.readOnly), true);
      await page.locator('#ans').press('Enter');
      assert.equal(await state(page, 'pos'), 1);
      assert.equal(await state(page, 'records[order[0]].status'), 'solved-first');
      assert.equal(await state(page, 'summarizeRecords(order,records).supported'), 0);
      await retainedProgress(page, width);
    }

    // Exercise the real navigation controls after explicitly requesting them.
    await page.locator('#settings > summary').click();
    assert.ok(await page.locator('#taskJump').isVisible());
    await page.locator('#taskJump').selectOption('0');
    assert.equal(await page.locator('#ans').inputValue(), '-0,62');
    await page.locator('#check').click();
    assert.equal(await state(page, 'streak'), 1, 'Revisiting cannot create repeat credit');
    console.log('PASS optional navigation and result provenance');

    await page.setViewportSize({ width: 320, height: 900 });
    const sample = await state(page, `JSON.stringify([...new Set([
      ...TASKS.map((task,index)=>({index,length:task.html.length})).sort((a,b)=>b.length-a.length).slice(0,8).map(item=>item.index),
      ...TASKS.flatMap((task,index)=>task.mode==='numerator'?[index]:[])
    ])])`);
    for (const index of JSON.parse(sample)) {
      await showTask(page, index);
      await noOverflow(page, '320px task ' + index);
      const numerator = await state(page, "TASKS[order[pos]].mode==='numerator'");
      if (numerator) {
        assert.ok(await page.locator('#card .prompt').isVisible());
        assert.match(await page.locator('#card .prompt').innerText(), /числитель/);
      }
      await page.locator('#hintToggle').click();
      await noOverflow(page, '320px task ' + index + ' hint');
      assert.ok(await page.locator('#card > .expr .f .fd').count() > 0, 'Fraction bars in complex expression ' + index);
      assert.doesNotMatch(await page.locator('#stepExpression').innerText(), /\d\s*\/\s*\d/, 'Hint renders mathematical fractions with a bar');
    }
    await screenshot(page, '320-nested-or-numerator-hint');
    console.log('PASS nested fractions and all numerator-only conditions on narrow screen');


    // Reach every distinct help family through its real step controls. This is
    // cloud CI only; arithmetic expectations are checked independently in Node.
    const familyExamples = JSON.parse(await state(page, `JSON.stringify((()=>{
      const examples={};TASKS.forEach((task,taskIndex)=>Task6Hints.plan(task).steps.forEach((step,stepIndex)=>{
        const family=Task6Labs.family(step);if(!examples[family])examples[family]={family,taskIndex,stepIndex};
      }));return Object.values(examples);
    })())`));
    assert.equal(familyExamples.length,11);
    for(const width of [320,360,1280]){
      await page.setViewportSize({width,height:900});
      for(const example of familyExamples){
        await showTask(page,example.taskIndex);
        await page.locator('#hintToggle').click();
        for(let index=0;index<example.stepIndex;index++){
          await page.locator('#stepAnswer').fill(await exactStep(page,index));
          await page.locator('#stepAnswer').press('Enter');
        }
        await page.locator('#ans').fill('main draft');
        await page.locator('#stepAnswer').fill('step draft');
        const history=await state(page,'JSON.stringify({records,streak,pos,answeredCur})');
        await page.locator('#stepHelpToggle').click();
        assert.ok(await page.locator('#labOutput').isVisible());
        const modelControl=page.locator('[data-lab-control]').first();
        let value=null;
        if(await modelControl.count()){
          if(await modelControl.getAttribute('type')==='range'){
            await modelControl.focus();await modelControl.press('End');
          }else await modelControl.fill('2');
          value=await modelControl.inputValue();
        }else if(await page.locator('[data-lab-toggle]').count())await page.locator('[data-lab-toggle]').click();
        else await page.locator('[data-lab-part="numerator"]').click();
        await page.locator('#labSimple > summary').click();
        await page.locator('#labExercise > summary').click();
        if(await page.locator('#labMiniAnswer').count())await page.locator('#labMiniAnswer').fill('mini draft');
        else await page.locator('[data-mini-choice]').first().click();
        if(example.family==='pow'){
          const fractionBars=await page.locator('.factor-tiles .f > .fn').evaluateAll(nodes=>nodes.map(node=>{
            const style=getComputedStyle(node);return {width:parseFloat(style.borderBottomWidth),kind:style.borderBottomStyle,left:parseFloat(style.borderBottomLeftRadius),right:parseFloat(style.borderBottomRightRadius),background:style.backgroundColor};
          }));
          assert.ok(fractionBars.length>0,'Power example includes fraction factors');
          for(const bar of fractionBars){assert.ok(bar.width>=1,'Fraction bar has visible thickness');assert.equal(bar.kind,'solid');assert.equal(bar.left,0,'Fraction bar left edge stays straight');assert.equal(bar.right,0,'Fraction bar right edge stays straight');assert.match(bar.background,/^(?:transparent|rgba\(0, 0, 0, 0\))$/,'Only outer factor tiles have a background');}
        }
        await noOverflow(page,width+'px '+example.family+' lab');
        const labels=await page.locator('#labOutput svg text').evaluateAll(nodes=>nodes.map(node=>({
          text:node.textContent,size:parseFloat(getComputedStyle(node).fontSize)*node.getScreenCTM().a,
          left:node.getBoundingClientRect().left,right:node.getBoundingClientRect().right
        })));
        for(const label of labels){assert.ok(label.size>=16,width+'px readable SVG label '+JSON.stringify(label));assert.ok(label.left>=-1&&label.right<=width+1,width+'px SVG label stays in viewport '+JSON.stringify(label));}

        await screenshot(page,width+'-lab-'+example.family);
        await page.locator('#hintToggle').click();await page.locator('#hintToggle').click();
        assert.equal(await page.locator('#stepAnswer').inputValue(),'step draft');
        assert.equal(await page.locator('#ans').inputValue(),'main draft');
        assert.equal(await page.locator('#labSimple').evaluate(e=>e.open),true);
        assert.equal(await page.locator('#labExercise').evaluate(e=>e.open),true);
        if(value!==null)assert.equal(await page.locator('[data-lab-control]').first().inputValue(),value);
        if(await page.locator('#labMiniAnswer').count())assert.equal(await page.locator('#labMiniAnswer').inputValue(),'mini draft');
        assert.equal(await state(page,'JSON.stringify({records,streak,pos,answeredCur})'),history,'Help cannot grade '+example.family);
        await page.locator('#labReturn').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'stepAnswer');
      }
      console.log('PASS all11 interactive families and nested draft roundtrips at '+width+'px');
    }
    await showTask(page,1);await page.locator('#ans').fill('retain previous');
    await page.locator('#previous').click();assert.equal(await state(page,'pos'),0);
    assert.equal(await page.locator('nav.oge-wayfinding a').first().getAttribute('href'),'/trainers/oge-course/');

    const fractional = await state(page, 'TASKS.findIndex(task=>task.mode!=="numerator"&&!task.term)');
    await showTask(page, fractional);
    await page.locator('#hintToggle').click();
    await page.locator('#solutionDetails > summary').click();
    await page.locator('#reveal').click();
    assert.equal(await state(page, 'currentRecord().status'), 'revealed');
    assert.ok(await page.locator('#mark .f .fn').count() > 0);
    assert.ok(await page.locator('#mark .f .fd').count() > 0);
    assert.doesNotMatch(await page.locator('#mark').innerText(), /\d\s*\/\s*\d/);
    await noOverflow(page, '320px revealed fraction');
    await screenshot(page, '320-revealed-fraction');
    console.log('PASS explicit reveal, fraction bar and provenance');

    // The iframe case is another first visit, not a continuation of the
    // previous revealed exercise in the standalone scenario.
    const frameContext = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce' });
    const framePage = await frameContext.newPage();
    watch(framePage);
    await framePage.goto(origin + '/test-frame');
    const embedded = framePage.frameLocator('iframe');
    await embedded.locator('#ans').waitFor();
    assert.equal(await embedded.locator('#ans').evaluate(() => eval('pos')), 0);
    assert.equal(await embedded.locator('#ans').evaluate(() => eval('Object.keys(records).length')), 0);
    assert.equal(await embedded.locator('#hintPanel').isVisible(), false);
    await embedded.locator('#hintToggle').click();
    assert.ok(await embedded.locator('#stepAnswer').isVisible());
    await embedded.locator('#stepHelpToggle').click();assert.ok(await embedded.locator('#labOutput').isVisible());
    await embedded.locator('#ans').fill('-31/50');
    await embedded.locator('#check').click();
    assert.match(await embedded.locator('#mark').innerText(), /Верно/);
    assert.equal(await embedded.locator('#ans').evaluate(element => element.readOnly), true);
    await framePage.reload();
    await embedded.locator('#ans').waitFor();
    assert.equal(await embedded.locator('#ans').inputValue(), '-31/50');
    assert.equal(await embedded.locator('#ans').evaluate(() => eval('currentRecord().status')), 'supported');
    assert.equal(await embedded.locator('#ans').evaluate(() => eval('summarizeRecords(order,records).independent')), 0);
    assert.equal(await embedded.locator('#ans').evaluate(() => eval('summarizeRecords(order,records).supported')), 1);
    await embedded.locator('#settings > summary').click();
    await embedded.locator('#restart').click();
    await embedded.locator('#ans').fill('-31/50');
    await embedded.locator('#check').click();
    await framePage.reload();
    await embedded.locator('#ans').waitFor();
    assert.equal(await embedded.locator('#ans').inputValue(), '-31/50');
    assert.equal(await embedded.locator('#ans').evaluate(() => eval('currentRecord().status')), 'solved-first');
    assert.equal(await embedded.locator('#ans').evaluate(() => eval('summarizeRecords(order,records).independent')), 1);
    await frameContext.close();
    console.log('PASS canonical trainer embedded in an iframe');

    const offlineContext = await browser.newContext({ viewport: { width: 360, height: 800 }, offline: true });
    const offline = await offlineContext.newPage();
    watch(offline);
    await offline.goto(pathToFileURL(path.join(root, trainerPath.slice(1))).href);
    await initialScreen(offline);
    await offline.locator('#hintToggle').click();
    await offline.locator('#stepHelpToggle').click();await offline.locator('#lab-candidate').fill('50');assert.ok(await offline.locator('#labOutput').isVisible());
    await offline.locator('#stepAnswer').fill(await exactStep(offline));
    await offline.locator('#stepAnswer').press('Enter');
    assert.ok((await offline.locator('#hintSteps').innerText()).trim());
    await offline.locator('#ans').fill('-0.62');
    await offline.locator('#ans').press('Enter');
    assert.equal(await state(offline, 'currentRecord().status'), 'supported');
    assert.equal(await state(offline, 'summarizeRecords(order,records).independent'), 0);
    await noOverflow(offline, 'offline file');
    await screenshot(offline, '360-offline-file');
    await offline.locator('#settings > summary').click();
    await offline.locator('#restart').click();
    await offline.locator('#ans').fill('-0.62');
    await offline.locator('#ans').press('Enter');
    assert.equal(await state(offline, 'currentRecord().status'), 'solved-first');
    assert.equal(await state(offline, 'streak'), 1);
    await offlineContext.close();
    console.log('PASS standalone HTML with the network disabled');

    for(const width of [320,1280]){
      const notationContext=await browser.newContext({viewport:{width,height:900}});
      const notation=await notationContext.newPage();watch(notation);
      await notation.goto(origin+trainerPath);
      await examModeAndSign(notation,width);
      await notation.goto(origin+trainerPath+'?board=1');
      assert.equal(await notation.locator('#examFormat').count(),0,'Shared board has no personal notation mode');
      assert.equal(await state(notation,'examFormatActive()'),false);
      await notationContext.close();
    }
    const downloadContext=await browser.newContext({viewport:{width:360,height:800},offline:true});
    const download=await downloadContext.newPage();watch(download);
    await download.goto(pathToFileURL(path.join(root,'downloads/trainers/oge-task6-fractions/oge-task6-fractions.html')).href);
    await examModeAndSign(download,360);
    await downloadContext.close();
    console.log('PASS opt-in notation, sign error, reload and downloadable HTML');
    assert.deepEqual(errors, [], 'No browser runtime errors');
    assert.deepEqual(requests, [], 'No external dependencies requested');
    await context.close();
    console.log('Task 6 minimal browser checks passed.');
    console.log('TASK6_INTERACTIVE_HELP_OK');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
