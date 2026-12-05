'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');
const {pathToFileURL} = require('node:url');

const root = process.env.MATHEXAM_TEST_ROOT || path.resolve(__dirname, '..');
const url = 'http://localhost/ege-profil/part-two/';
const prefix = 'mathExam.profile.partTwo.v1.';
const day = 24 * 60 * 60 * 1000;
const primaryLessons = new Map([
  [13, 'p14-trig-factors'], [14, 'p2-15-line-plane'], [15, 'p16-variable-base'],
  [16, 'h12-two-stage-balance'], [17, 'p2-18-tangents'], [18, 'param-hole'], [19, 'numbers-extremum']
]);
const mime = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json'};

const targetedRepairs = {
  14: '#lesson/p2-15-projection',
  17: '/ege-profil/part-two/planimetry-school.html?route=tangents',
  18: '/ege-profil/trainers/parameters-18/index.html#route-fractional',
  19: '/ege-profil/trainers/numbers-t19.html#route/extremum'
};

// Supply the actual checked-out course and its scripts to Chromium. Each test
// context has independent storage; no published site or GitHub service is used.
async function serveFile(route) {
  const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
  const filename = path.resolve(root, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
  if (!filename.startsWith(root + path.sep)) return route.abort();
  try {
    const body = await fs.readFile(filename);
    await route.fulfill({body, contentType: mime[path.extname(filename)] || 'application/octet-stream'});
  } catch { await route.fulfill({status: 404, body: 'missing fixture'}); }
}

async function saveRecord(page, id, change) {
  await page.evaluate(({id, change, prefix}) => {
    const record = window.ProfilePartTwoApp.store.read(id);
    Object.assign(record, change);
    localStorage.setItem(prefix + id, JSON.stringify(record));
  }, {id, change, prefix});
}

async function finalAttempt(page, id, correct, at) {
  await saveRecord(page, id, {
    completed: correct, independent: correct, attemptCount: 1, wrong: correct ? 0 : 1, updatedAt: Date.now(),
    attempts: [{id: 'synthetic', kind: 'final', answers: ['1'], correct, helped: false, at}]
  });
}

test('school entrance recommends the selected skill and a genuinely fresh delayed task', {
  timeout: 90000
}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport: {width: 320, height: 850}});
  await context.route('http://localhost/**', serveFile);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  const number = page.locator('#start-number');
  const skill = page.locator('#start-skill');
  const result = page.locator('#start-result');
  const route = result.locator('a.button');
  const review = page.locator('[aria-labelledby="return-practice"]');
  await number.waitFor();
  assert.equal(await review.count(), 0, 'no synthetic progress for a new pupil');
  assert.deepEqual(await number.locator('option').evaluateAll(options => options.map(o => Number(o.value))), [...primaryLessons.keys()]);

  for (const [official, lesson] of primaryLessons) {
    await number.selectOption(String(official));
    await skill.selectOption(lesson);
    assert(await result.isHidden(), 'old recommendation disappears on changing skill');
    await page.locator('[data-start="repair"]').click();
    const prerequisite = await route.getAttribute('href');
    assert(prerequisite && prerequisite !== '#map' && prerequisite !== '#lesson/'+lesson, 'repair points to a prerequisite');
    if (targetedRepairs[official]) assert.equal(prerequisite, targetedRepairs[official]);
    assert.equal(await result.locator('a').last().getAttribute('href'), '#lesson/'+lesson);
    await page.locator('[data-start="guided"]').click();
    assert.equal(await route.getAttribute('href'), '#task/'+lesson+'-1/guided');
    await page.locator('[data-start="independent"]').click();
    assert.equal(await route.getAttribute('href'), '#task/'+lesson+'-4/independent');
  }

  const lesson = 'numbers-extremum';
  await route.click();
  await page.locator('#proof-draft').fill('Начну с оценки минимальной суммы.');
  await page.locator('a[href="#map"]').first().click();
  await number.waitFor();
  await number.selectOption('19'); await skill.selectOption(lesson);
  await page.locator('[data-start="independent"]').click();
  assert.equal(await route.getAttribute('href'), '#task/'+lesson+'-5/independent', 'an existing draft is excluded');

  const now = Date.now();
  await finalAttempt(page, lesson+'-1', true, now - 4*day);
  await finalAttempt(page, lesson+'-2', false, now - day);
  await finalAttempt(page, 'param-hole-1', true, now - 2*day);
  await page.reload();
  await review.waitFor();
  assert.equal(await review.locator('li').count(), 1, 'recent success and recent failure have distinct meanings');
  assert.equal(await review.locator('a[data-delayed-task]').getAttribute('href'), '#task/'+lesson+'-5/independent');
  assert.match(await review.innerText(), /4 дн/);
  await review.locator('a[data-delayed-task]').click();
  await page.locator('#proof-draft').waitFor();
  await page.locator('a[href="#map"]').first().click();
  await review.waitFor();
  assert.equal(await review.locator('a[data-delayed-task]').getAttribute('href'), '#task/'+lesson+'-6/independent', 'a statement the pupil has already read cannot serve as unseen transfer');

  await saveRecord(page, lesson+'-6', {helped: true, updatedAt: now, hints: [0]});
  await page.reload();
  assert.equal(await review.locator('a[data-delayed-task]').getAttribute('href'), '#lesson/'+lesson);
  assert.match(await review.innerText(), /повтор/i, 'exhausted bank offers a labelled repeat');
  const overflow = await page.evaluate(() => [...document.querySelectorAll('main *')].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1).map(el => el.tagName + '#' + el.id + '.' + el.className + ':' + Math.ceil(el.getBoundingClientRect().right)).slice(0, 12));
  assert.deepEqual(overflow, [], 'no horizontal overflow at 320px');
  await number.selectOption('19'); await skill.selectOption(lesson);
  await page.locator('[data-start="independent"]').click();
  assert.equal(await route.getAttribute('href'), '#lesson/'+lesson);
  await finalAttempt(page, lesson+'-3', true, now);
  await page.reload();
  await number.waitFor();
  assert.equal(await review.count(), 0, 'a more recent successful solution restarts the delay');
  const oldDraft = await page.evaluate(({key}) => JSON.parse(localStorage.getItem(key)).drafts.proof, {key:prefix+lesson+'-4'});
  assert.equal(oldDraft, 'Начну с оценки минимальной суммы.');
  assert.deepEqual(errors, []);

  // Exercise the real standalone distribution with the network disabled.
  const offline = await browser.newContext({offline: true, viewport: {width: 390, height: 844}});
  const standalone = await offline.newPage();
  const offlineFile = path.join(root, 'downloads/trainers/ege-profil-part-two/ege-profil-part-two.html');
  const offlineURL = pathToFileURL(offlineFile).href;
  await standalone.goto(offlineURL);
  await standalone.locator('#start-number').selectOption('14', {timeout: 8000});
  await standalone.locator('#start-skill').selectOption('p2-15-line-plane');
  await standalone.locator('[data-start="repair"]').click();
  const internal = standalone.locator('#start-result a.button');
  assert.equal(await internal.getAttribute('href'), '#lesson/p2-15-projection');
  await internal.click();
  await standalone.locator('main h1').filter({hasText: /проекц/i}).waitFor();
  assert.equal(standalone.url(), offlineURL + '#lesson/p2-15-projection');
  await offline.close();
});

test('method comparison checks both openings by keyboard and preserves independent work', {timeout: 90000}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport: {width: 320, height: 850}});
  await context.route('http://localhost/**', serveFile);
  const page = await context.newPage();
  await page.goto(url);
  const pairs = [
    [13, ['p14-trig-factors-1','p14-trig-factors-3'], 0, [/1 или −1/, /3π\/2/]],
    [14, ['p2-15-line-plane-1','p2-15-dihedral-1'], 1, [/проецируется в C/, /SM ⟂ AB/]],
    [15, ['p16-cancelled-hole-3','p16-cancelled-hole-1'], 0, [/не содержит −1/, /4; \+∞/]],
    [16, ['h12-equal-annual-payments-1','h12-monthly-balance-1'], 1, [/700/, /220/]],
    [17, ['p2-18-similarity-1','p2-18-cevians-3'], 0, [/9\/64/, /1\/5/]],
    [18, ['param-linear-2','param-hole-2'], 1, [/0 · x = 0/, /a = 6/]],
    [19, ['numbers-extremum-1','numbers-extremum-2'], 1, [/56/, /81/]]
  ];
  const number = page.locator('#start-number');
  const host = page.locator('#method-comparison');
  for (const [official, ids, first, feedback] of pairs) {
    await number.selectOption(String(official));
    assert(await host.isHidden());
    const guided = page.getByRole('button', {name:'Не вижу первого хода'});
    await guided.focus();
    await page.keyboard.press('Enter');
    assert(await host.isVisible());
    assert.equal(await host.locator('h3').innerText(), 'Сравнить два условия · №'+official);
    for (const [index, id] of ids.entries()) {
      const card = host.locator('section').nth(index);
      const choices = card.getByRole('button');
      const correctIndex = index ? 1-first : first;
      const note = card.getByRole('status');
      assert.equal(await note.innerText(), '');
      const wrong = choices.nth(1-correctIndex);
      await wrong.focus();
      await page.keyboard.press('Space');
      assert.match(await note.innerText(), /^Проверьте выбор\./);
      assert.equal(await wrong.getAttribute('aria-pressed'),'true');
      const correct = choices.nth(correctIndex);
      await correct.focus();
      await page.keyboard.press('Enter');
      assert.match(await note.innerText(), /^Верно\./);
      assert.match(await note.innerText(), feedback[index]);
      assert.equal(await wrong.getAttribute('aria-pressed'),'false');
      assert.deepEqual(await card.getByRole('link').getAttribute('href'), '#task/'+id+'/guided');
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
    await page.locator('[data-start="independent"]').click();
    assert(await host.isHidden());
  }
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('mathExam.profile.partTwo.v1.')||key.startsWith('mathexam.part2.opened.v1.'))),[]);
  await page.locator('[data-start="guided"]').click();
  await host.getByRole('link').last().click();
  await page.locator('#proof-draft').waitFor();
  assert.match(page.url(), /#task\/numbers-extremum-2\/guided$/);
});

test('trapezoid projection repair reconstructs both observed errors on the actual diagram', {timeout: 90000}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args:['--no-sandbox']});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport:{width:320,height:850}});
  await context.route('http://localhost/**', serveFile);
  const page = await context.newPage();
  const repair = page.locator('#trapezoid-projection-repair');
  const field = page.locator('#step-answer');
  const variants = [[14,6,3],[18,8,12],[16,10,4],[20,6,24],[22,12,12],[18,10,3]];
  const submit = async value => {
    await field.fill(String(value));
    await field.press('Enter');
  };
  for (const [i,[a,b,height]] of variants.entries()) {
    const id='p2-18-cyclic-'+(i+1);
    const offset=(a-b)/2;
    await page.goto(url+'#task/'+id+'/guided');
    await field.waitFor();
    assert.equal(await repair.count(),0);
    await submit(offset);
    await page.locator('#step-form').getByText('Найдите высоту DH.').waitFor();
    await submit(height);
    await page.locator('#step-form').getByText('Найдите длину проекции AC на AB.').waitFor();
    await submit('нет');
    assert.equal(await repair.count(),0,'unknown numerical format does not trigger geometry diagnosis');
    for (const [value,part,wrong,correct] of [[offset,'side','В H','В K'],[b,'upper','Через B','Через H']]) {
      await submit(value);
      const box=page.locator('#trapezoid-projection-repair[data-part="'+part+'"]');
      await box.waitFor();
      if(i===0&&part==='side'){
        await page.reload();
        await box.waitFor();
      }
      const getRecord=()=>page.evaluate(id=>window.ProfilePartTwoApp.store.read(id),id);
      const before=await getRecord();
      await box.getByRole('button',{name:wrong,exact:true}).press('Space');
      assert.match(await box.getByRole('status').innerText(), /из D|другую сторону/);
      await box.getByRole('button',{name:correct,exact:true}).press('Enter');
      assert.match(await box.getByRole('status').innerText(), /KB = AH/);
      const geometry=await box.locator('svg').evaluate(svg=>{
        const vertices={};
        for(const label of svg.querySelectorAll('circle + text')){
          const p=label.previousElementSibling;
          vertices[label.textContent]=[Number(p.getAttribute('cx')),Number(p.getAttribute('cy'))];
        }
        const segment=name=>{
          const el=svg.querySelector('[data-segment="'+name+'"]');
          return ['x1','y1','x2','y2'].map(attr=>Number(el.getAttribute(attr)));
        };
        return {vertices,altitude:segment('CK'),projection:segment('AK')};
      });
      const {A,B,C,H,K}=geometry.vertices;
      assert.deepEqual(K,[C[0],A[1]]);
      assert(H[0]>A[0]&&K[0]>H[0]&&B[0]>K[0]);
      assert.deepEqual(geometry.altitude,[...C,...K]);
      assert.deepEqual(geometry.projection,[...A,...K]);
      await box.getByRole('button',{name:'Ввести длину проекции'}).press('Enter');
      assert(await field.evaluate(el=>el===document.activeElement));
      const after=await getRecord();
      assert.equal(after.attemptCount,before.attemptCount);
      assert.deepEqual(after.solvedSteps,before.solvedSteps);
      assert.equal(after.independent,false);
      assert.equal(after.completed,false);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    const projectionExpression=i%2===0?String(a)+'−'+String(offset):String(offset)+'+'+String(b);
    await submit(projectionExpression);
    await page.getByText('Шаги пройдены.',{exact:false}).waitFor();
    assert.equal(await repair.count(),0);
    await page.goto(url+'#task/'+id+'/independent');
    await page.locator('#proof-draft').waitFor();
    assert.equal(await repair.count(),0);
  }
});

test('one entry question for each of the 39 official topics uses the guided bank and keeps independent problems fresh', {timeout: 120000}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport: {width: 320, height: 850}});
  await context.route('http://localhost/**', serveFile);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  const number = page.locator('#start-number'), skill = page.locator('#start-skill');
  const panel = page.locator('#start-result'), probe = page.locator('[data-start="probe"]');
  const topics = await page.evaluate(() => window.ProfilePartTwoLessons.concat(window.ProfileFinanceWrittenLessons)
    .filter(lesson => !lesson.id.startsWith('model-'))
    .map(lesson => ({id:lesson.id, number:window.ProfileFinanceWrittenLessons.includes(lesson)?16:window.ProfileExamMap.fromLegacyPartTwo(lesson.exam).number,
      answer:String(lesson.tasks[0].steps[0].answers[0]), next:lesson.tasks[1].id, first:lesson.tasks[0].id})));
  assert.equal(topics.length,39);
  for(const topic of topics){
    await number.selectOption(String(topic.number));
    await skill.selectOption(topic.id);
    await probe.click();
    const field = panel.locator('input');
    assert(await field.evaluate(el => el === document.activeElement),topic.id);
    await field.fill(topic.answer);
    await field.press('Enter');
    await panel.locator('[data-probe-result] a').first().waitFor();
    assert.match(await panel.locator('[data-probe-result]').innerText(),/с первой попытки/,topic.id);
    assert.equal(await panel.locator('[data-probe-result] a').first().getAttribute('href'),'#task/'+topic.next+'/guided');
  }
  await number.selectOption('15');
  await skill.selectOption('p16-cancelled-hole');
  await probe.focus();
  await page.keyboard.press('Enter');
  const field = panel.locator('input'), feedback = panel.locator('[data-probe-result]');
  assert.equal(await field.inputValue(),'4','the earlier submitted answer is retained');
  await field.fill('');
  await field.press('Enter');
  assert.match(await feedback.innerText(),/Введите ответ/);
  await field.fill('три яблока');
  await field.press('Enter');
  assert.equal(await field.getAttribute('aria-invalid'),'true');
  await field.fill('5');
  await field.press('Enter');
  await feedback.locator('a').waitFor();
  assert.match(await feedback.innerText(),/исправить/);
  assert.equal(await feedback.locator('a').getAttribute('href'),'/trainers/ege-profile/inequalities/index.html');
  const hint = panel.locator('[data-probe-hint]');
  await hint.focus();
  await page.keyboard.press('Space');
  assert(await panel.locator('[data-probe-help]').isVisible());
  await field.fill('4');
  await field.press('Enter');
  await page.waitForFunction(()=>document.querySelector('[data-probe-result]')?.textContent.includes('с опорой'));
  assert.match(await panel.locator('[data-probe-history]').innerText(),/первый ответ: 4.*до подсказки.*последний: 4.*с опорой/i);
  const diagnostic = await page.evaluate(()=>window.ProfilePartTwoApp.store.read('p16-cancelled-hole-1'));
  assert.equal(diagnostic.completed,false);
  assert.equal(diagnostic.attemptCount,0);
  assert.deepEqual(diagnostic.entryProbe.first,{value:'4',correct:true,helped:false});
  assert.deepEqual(diagnostic.entryProbe.last,{value:'4',correct:true,helped:true});
  await page.reload();
  assert.equal(await skill.inputValue(),'p16-cancelled-hole');
  await probe.click();
  assert.equal(await field.inputValue(),'4');
  assert(await panel.locator('[data-probe-help]').isVisible());
  await field.press('Enter');
  await feedback.locator('a').last().waitFor();
  await feedback.locator('a').last().click();
  await page.locator('#step-answer').waitFor();
  await page.locator('a[href="#map"]').first().click();
  assert.equal(await skill.inputValue(),'p16-cancelled-hole');
  await page.locator('[data-start="independent"]').click();
  assert.equal(await panel.locator('.button').getAttribute('href'),'#task/p16-cancelled-hole-4/independent');
  await number.selectOption('13');
  await skill.selectOption('p14-exponential-substitution');
  await probe.click();
  assert.doesNotMatch(await panel.locator('label').innerText(),/>\s*0/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
  assert.deepEqual(errors,[]);
});

test('all seven argument reviews require a choice and numeric witness and preserve the first attempt', {timeout:120000}, async t=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  t.after(()=>browser.close());
  const standalone=pathToFileURL(path.join(root,'downloads/trainers/ege-profil-part-two/ege-profil-part-two.html')).href;
  const cases=require('./fixtures/profile-part2-argument-cases.cjs');
  for(const offline of [false,true]){
    const context=await browser.newContext({viewport:{width:320,height:850},offline});
    if(!offline)await context.route('http://localhost/**',serveFile);
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    async function open(official){
      await page.locator('#start-number').selectOption(String(official));
      await page.getByRole('button',{name:'Не вижу первого хода'}).press('Enter');
      await page.getByRole('button',{name:'Проверить чужое рассуждение'}).press('Space');
      assert.equal(await page.locator(':focus').innerText(),'Проверка чужого рассуждения');
    }
    const box=page.locator('#method-argument'),value=box.getByRole('textbox');
    const choices=box.getByRole('radio'),why=box.locator('[data-argument-explanation]');
    const help=box.getByRole('button',{name:'Взять подсказку'});
    const history=box.getByRole('status');
    const key=id=>'mathexam.part2.argument.v1.'+id;
    const saved=id=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key(id));
    await page.goto(offline?standalone:url);
    for(const [official,id,right,typed,calculated] of cases){
      await open(official);
      const correct=choices.nth(right),wrong=choices.nth(1-right);
      assert.equal(await choices.count(),2);
      assert(await why.isHidden());
      const numeric=await page.evaluate(text=>window.ProfileCheck.number(text),typed);
      assert(Math.abs(numeric-calculated)<1e-9);
      // With either piece missing, even choosing the correct option cannot reveal the breakdown.
      await value.fill(typed);await value.press('Enter');assert.equal(await saved(id),null);
      await correct.press('Space');await value.fill('не число');await value.press('Enter');
      assert.equal(await saved(id),null);assert(await why.isHidden());
      const before=official===14;
      if(before){await help.press('Enter');await box.locator('[data-argument-hint]').waitFor();}
      // Test the wrong argument with the correct number, and the right argument with a wrong number.
      await wrong.press('Space');await value.fill(typed);await value.press('Enter');
      await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.count===1,key(id));
      const first=(await saved(id)).first;
      assert.deepEqual(first,{choice:1-right,evidence:typed,correct:false,helped:before});
      assert(await why.isHidden());
      await correct.press('Space');await value.fill('999');await value.press('Enter');
      await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.count===2,key(id));
      assert.equal((await saved(id)).latest.correct,false);
      const useReveal=official===19;
      if(useReveal){await box.locator('[data-argument-reveal]').press('Enter');await why.waitFor();}
      if(official===13){await help.press('Enter');await box.locator('[data-argument-hint]').waitFor();}
      await value.fill(typed);await value.press('Enter');await why.waitFor();
      await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.latest.correct===true,key(id));
      const result=await saved(id);
      assert.deepEqual(result.first,first);
      assert.deepEqual(result.latest,{choice:right,evidence:typed,correct:true,helped:before||useReveal||official===13});
      assert.equal(result.count,3);assert.match(await history.innerText(),/Исправление/);
      assert.equal(await why.getByRole('link').getAttribute('href'),'#task/'+id+'/guided');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mathExam.profile.partTwo.v1.')||k.startsWith('mathexam.part2.opened.v1.'))),[]);
    }
    await page.reload();await open(19);assert(await why.isVisible());assert.match(await history.innerText(),/Первая попытка без подсказки/);
    const source=why.getByRole('link');await source.press('Enter');
    await page.locator('#proof-draft').waitFor();assert(page.url().endsWith('#task/numbers-counterexample-5/guided'));
    if(offline)assert(page.url().startsWith(standalone));
    assert.deepEqual(errors,[]);await context.close();
  }
});

test('argument feedback preserves simultaneous first attempts and survives unavailable storage', {timeout:45000},async t=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  t.after(()=>browser.close());
  const context=await browser.newContext();await context.route('http://localhost/**',serveFile);
  const pages=await Promise.all([context.newPage(),context.newPage()]);
  async function open(page,n){
    await page.locator('#start-number').selectOption(String(n));
    await page.locator('[data-start="guided"]').click();await page.locator('[data-argument-open]').click();
    return page.locator('#method-argument');
  }
  const key='mathexam.part2.argument.v1.param-positive-roots-5';
  const boxes=await Promise.all(pages.map(async (page,i)=>{
    await page.goto(url);const box=await open(page,18);
    await box.getByRole('radio').nth(1).check();await box.getByRole('textbox').fill(String(6+2*i));return box;
  }));
  await Promise.all(boxes.map(b=>b.getByRole('textbox').press('Enter')));
  const page=pages[0];await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.count===2,key);
  const combined=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.deepEqual(new Set([combined.first.evidence,combined.latest.evidence]),new Set(['6','8']));
  assert.equal(combined.first.correct,false);
  // Do not replace an unreadable historical entry or discard a new correction when storage refuses writes.
  const badKey='mathexam.part2.argument.v1.p2-18-cevians-3';
  await page.evaluate(k=>localStorage.setItem(k,'{"first":null,"count":2}'),badKey);
  const damaged=await open(page,17);assert.match(await damaged.getByRole('status').innerText(),/до закрытия страницы/);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),badKey),'{"first":null,"count":2}');
  await page.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
    if(k.startsWith('mathexam.part2.argument.v1.'))throw new DOMException('Full','QuotaExceededError');
    return set.call(this,k,v);
  };});
  const box=await open(page,18);await box.getByRole('radio').nth(0).check();await box.getByRole('textbox').fill('-11');
  await box.getByRole('textbox').press('Enter');await box.locator('[data-argument-explanation]').waitFor();
  await open(page,19);await open(page,18);
  assert.match(await box.getByRole('status').innerText(),/Обе части верны/);
  assert.match(await box.getByRole('status').innerText(),/до закрытия страницы/);
  assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),combined);
});

test('entry conditions keep answer-bearing figures in help and return from each of the 39 foundations', {timeout: 120000}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport:{width:320,height:850}});
  await context.route('http://localhost/**', serveFile);
  const page = await context.newPage();
  await page.goto(url+'#map');
  const number = page.locator('#start-number'), skill = page.locator('#start-skill');
  const host = page.locator('#start-result'), field = host.getByRole('textbox');
  const open = page.getByRole('button',{name:'Проверить себя одним вопросом'});
  const graphs = new Set(['param-modules','param-hole']);
  let count = 0;
  for(let n=13;n<=19;n++){
    await number.selectOption(String(n));
    const ids = await skill.locator('option').evaluateAll(options=>options.map(option=>option.value));
    for(const id of ids){
      await skill.selectOption(id);
      await open.press('Enter');
      assert(await field.evaluate(el=>el===document.activeElement),id);
      const condition = await host.locator('.condition').innerText();
      const question = await host.locator('label').innerText();
      if(id==='p2-15-distance'){
        assert.match(condition,/24x\+18y\+12z=d/);
        assert.doesNotMatch(condition,/72/);
      }
      if(id==='p2-18-bisector')assert.doesNotMatch(condition,/BD\/DC=AB\/AC/);
      if(id==='param-tangent'){
        assert.match(condition,/P\(2; 2\)/);
        assert.doesNotMatch(condition,/8/);
      }
      if(id==='p16-variable-base'){
        assert.doesNotMatch(question,/равно 1/);
        assert.doesNotMatch(condition,/введите обе границы/);
      }
      if(id==='p16-exponential-interval')assert.match(question,/t².*6.*8/);
      if(graphs.has(id)){
        assert.equal(await host.locator('svg').count(),0,id+' before help');
        await host.getByRole('button',{name:'Открыть подсказку'}).press('Space');
        assert(await host.locator('[data-probe-help] svg').isVisible(),id+' with help');
        assert(await field.evaluate(el=>el===document.activeElement));
      }
      const figure = host.locator('summary');
      if(await figure.count()){
        await figure.press('Enter');
        assert(await host.locator('.probe-figure svg').isVisible(),id);
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id);
      const answer = await page.evaluate(id=>{
        const lessons=window.ProfilePartTwoLessons.concat(window.ProfileFinanceWrittenLessons);
        return String(lessons.find(lesson=>lesson.id===id).tasks[0].steps[0].answers[0]);
      },id);
      await field.fill(answer);
      await field.press('Enter');
      await host.locator('[data-probe-result] a').first().waitFor();
      await page.getByRole('button',{name:'Не хватает основы'}).press('Enter');
      const foundation=host.locator('a').first();
      const target=await foundation.evaluate(el=>el.href);
      await foundation.press('Enter');
      await page.waitForURL(target);
      assert((await page.locator('body').innerText()).length>60,id+' actual foundation document');
      await page.goBack();
      await open.waitFor();
      assert.equal(await skill.inputValue(),id,id+' selected after Back');
      await open.press('Enter');
      assert.equal(await field.inputValue(),answer,id+' response after Back');
      assert.match(await host.locator('[data-probe-history]').innerText(), /верно/);
      if(graphs.has(id)){
        assert(await host.locator('[data-probe-help] svg').isVisible());
        assert.match(await host.locator('[data-probe-history]').innerText(), /с опорой/);
      }
      count++;
    }
  }
  assert.equal(count,39);
});

test('each personal and room argument uses the same checked number and a bound comparative receipt',()=>{
  const {methodComparisons,judgeArgument}=require('../ege-profil/part-two/models.js');
  const checker=require('../ege-profil/start/checks.js');
  const cases=require('./fixtures/profile-part2-argument-cases.cjs');
  const {receipts}=require('../docs/exam-lab/part-two-school/acceptance/argument-receipts.json');
  assert.deepEqual(receipts.map(r=>r.number),cases.map(c=>c[0]));
  const idSet=new Set();
  for(const [i,[number,anchor,choice,text,computed]] of cases.entries()){
    const item=methodComparisons[number].argumentCheck,r=receipts[i];
    assert.equal(item.anchor,anchor);assert.equal(r.anchor,anchor);
    assert.equal(item.providerId,r.providerId);idSet.add(r.providerId);
    assert.equal([r.primary,...r.partners]['ABCD'.indexOf(r.position)],anchor);
    assert.match(r.requestSha256,/^[a-f\d]{64}$/);assert.match(r.answerSha256,/^[a-f\d]{64}$/);
    assert(Math.abs(checker.number(text)-computed)<1e-9);
    assert.equal(judgeArgument(item,choice,text,checker),true);
    assert.equal(judgeArgument(item,choice,'999',checker),false);
    assert.equal(judgeArgument(item,1-choice,text,checker),false);
    assert.equal(judgeArgument(item,choice,'не число',checker),null);
    assert.equal(judgeArgument(item,-1,text,checker),null);
  }
  assert.equal(idSet.size,7);
});

test('six guided circle captions fit the SVG and preserve the unaided wording on a phone', async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  t.after(()=>browser.close());
  const context = await browser.newContext({viewport:{width:302,height:740}});
  await context.route('http://localhost/**',serveFile);
  const page = await context.newPage();
  for(let index=1;index<=6;index++){
    const id='p14-circle-selection-'+index;
    await page.goto('http://localhost/trainers/ege-part-two-workshop.html#task/'+id);
    await page.waitForFunction(id=>document.querySelector('#task')?.value===id,id);
    const metrics=await page.locator('#figure svg').evaluate(svg=>{
      svg.style.fontFamily='"DejaVu Sans", system-ui, sans-serif';
      const frame=svg.viewBox.baseVal;
      const lines=[...svg.querySelectorAll('tspan')].map(span=>{
        const box=span.getBBox();
        return {top:box.y,bottom:box.y+box.height,inside:box.width>0&&box.x>=frame.x&&
          box.y>=frame.y&&box.x+box.width<=frame.x+frame.width&&box.y+box.height<=frame.y+frame.height};
      });
      return {lines,labels:[...svg.querySelectorAll('text')].map(text=>text.textContent)};
    });
    assert.deepEqual(metrics.labels,['x','y','1','1','Уровень дан в условии; углы найдите точно.'],id);
    assert.equal(metrics.lines.length,2,id);
    assert(metrics.lines.every(line=>line.inside),id+' caption stays in the viewBox');
    assert(metrics.lines[0].bottom<=metrics.lines[1].top,id+' two legible caption lines');
  }
});
