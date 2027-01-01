'use strict';
// The integrated short lessons. Run with Node, Playwright and a local Chromium.
const assert = require('node:assert/strict');
const http = require('node:http');
const {chromium} = require('playwright');
const server = http.createServer(require('./preview.cjs').handler);
const prefix = 'mathexam:proof:v1:';
const studio = 'mathExam.studio.1.draft.';
const draftCopy = (p,k)=>p.waitForFunction(k=>localStorage.getItem(k)!==null,k);
const eraseDraft = async p=>{
  const box=p.locator('.draft-state');
  if(!await box.isVisible())await p.locator('.pq-note summary').click();
  p.once('dialog',d=>d.accept());
  await box.locator('button').click();
  await box.locator('small').filter({hasText:'удалена'}).waitFor();
};
const tasks = [
  {n:14, step:'15', wrongStep:'17', answer:'8/17', wrong:'15/17', tip:/катет/},
  {n:17, step:'6/15', wrongStep:'5/2', answer:'4', wrong:'1,6', tip:/подобных треугольников/},
  {n:18, step:'2', wrongStep:'3', answer:'[2;6)', wrong:'[2;6]', tip:/a = 6/},
  {n:19, step:'5', wrongStep:'4', answer:[1,2,7,8], wrong:[1,2,3,7,8], tip:/3 на 6/}
];
const route = n => '#lesson/'+n+'/quick';
const display = x => Array.isArray(x) ? x.join(', ') : x;
const session = p => p.evaluate(()=>({...sessionStorage}));
const notes = p => p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mathExam.studio.1.note.')).length);
const selected = p => p.locator('form [data-card][aria-pressed=true]').evaluateAll(btns=>btns.map(b=>Number(b.dataset.card)));

async function answer(p, value) {
  if (!Array.isArray(value)) return p.locator('.pq-answer').fill(value);
  const before = await selected(p);
  for (const n of new Set([...before,...value])) {
    if (before.includes(n)!==value.includes(n)) await p.locator('[data-card="'+n+'"]').click();
  }
  assert.deepEqual(await selected(p), value);
}
async function compare(p) {
  const lab = p.locator('.pw-lab');
  await lab.locator('summary').click();
  const toggle = (row, n) => lab.locator('fieldset').nth(row).locator('button').nth(n-1).click();
  const feedback = () => lab.locator('output').innerText();
  for (const n of [1,2,3,7,8]) await toggle(0,n);
  await toggle(1,3);
  assert.match(await feedback(), /дополнить/);
  await toggle(1,4); // There are legal additions, but none leads to five without removing 4.
  assert.match(await feedback(), /заменить/);
  await toggle(1,5); // Now every remaining number is blocked.
  assert.match(await feedback(), /заменить/);
  for (const n of [4,5,3,1,2,6,7,8]) await toggle(1,n);
  assert.match(await feedback(), /1, 2, 7, 8/);
  assert.deepEqual(await selected(p), [1,2,3,7,8]);
}
async function open(p, base, n) {
  await p.goto(base+route(n));
  await p.locator('[data-stage=quick] .pw-source h2').filter({hasText:'№ '+n}).waitFor();
  await p.locator('.pq-step').waitFor();
}
async function exercise(p, base, task) {
  const {n,step,wrongStep,wrong,tip} = task;
  await open(p,base,n);
  await p.locator('.draft-consent input').check();
  const field = p.locator('.pq-step'), draft = p.locator('form textarea');
  const feedback = p.locator('form + .pw-feedback'), help = p.locator('.pw-assisted');
  const first = p.locator('.pw-first .pw-draft');
  const key = studio+n+':quick';
  const count = await notes(p);
  async function check(ok,pattern) {
    await p.locator('form button[type=submit]').click();
    assert.match(await feedback.innerText(),pattern);
    assert.equal(await p.locator('form + .pw-right').count(),Number(ok));
  }
  // Missing input gives no mathematical hint. Confirming the intermediate value does.
  await answer(p,task.answer);
  await check(false,/промежуточное значение/);
  assert.equal(await help.textContent(),'');
  await field.fill(step);
  await check(true,/Шаг и ответ совпали/);
  assert.doesNotMatch(await feedback.innerText(),/была помощь/);
  await p.reload();
  assert.equal(await field.inputValue(),step);
  await eraseDraft(p);
  await p.reload();
  assert.equal(await field.inputValue(),'');
  await field.fill(step);
  await check(false,/Первый шаг совпал/);
  assert.match(await help.innerText(),/Помощь/);
  await eraseDraft(p);
  await p.reload();

  const initial = '<b>Первая проба '+n+'</b>', revised = 'Исправление '+n;
  const summary = x => 'Первый шаг — '+x+'\nИтог — '+display(task.answer);
  const before = initial+'\n'+summary(wrongStep);
  await p.locator('.pq-note summary').click();
  await draft.fill(initial);
  await field.fill(wrongStep);
  await answer(p,task.answer);
  await check(false,/Сначала проверь первый шаг/);
  await p.locator('.pw-first summary').click();
  assert.equal(await first.innerText(),before);
  assert.match(await p.locator('.pw-before').innerText(),/не открывалась/);
  assert.match(await help.innerText(),/разбор ошибки/);
  assert.equal((await session(p))[key],undefined);
  await draftCopy(p,key);
  assert.equal((await session(p))[prefix+'studio:'+n+':quick'],undefined);
  await field.fill(step);
  await answer(p,wrong);
  await check(false,tip);
  if (n===18) {
    assert.equal(await p.locator('form [type=submit]').isDisabled(),true);
    await p.clock.fastForward(12500);
    await answer(p,'a = [2;6)');
    await check(false,/множество.*∈/);
    await answer(p,'2,1 ≤ a < 6,0');
    await check(false,/Первый шаг совпал/);
    for (const v of ['2,0 ≤ a < 6,0','а ∈ [2;6)']) {
      await answer(p,v);
      await check(true,/Шаг и ответ совпали/);
    }
  }
  if (n===19) await compare(p);
  await answer(p,task.answer);
  await draft.fill(revised);
  await check(true,/была помощь/);
  await p.locator('.pw-stages a[href="#lesson/'+n+'/solve"]').click();
  await p.locator('[data-stage=solve]').waitFor();
  assert.equal(await draft.inputValue(),'');
  if (n===14) {
    await draft.fill('Отдельная запись для самостоятельной задачи');
    await draftCopy(p,studio+'14:solve');
  }
  await p.locator('.pq-link').click();
  await p.locator('[data-stage=quick]').waitFor();
  assert.equal(await first.innerText(),before);
  assert.equal(await draft.inputValue(),revised);
  assert.equal(await notes(p),count);
  await p.locator('.save-panel button').click();
  await p.locator('.save-panel [role=status] a').click();
  const entry = p.locator('.entry').filter({has:p.locator('a[href="'+route(n)+'"]')});
  await entry.waitFor();
  assert.equal(await notes(p),count+1);
  const versions = entry.locator('.versions section');
  const original = versions.first().locator('div'), current = versions.last().locator('div').first();
  assert.ok(await original.isVisible() && await current.isVisible());
  assert.equal(await original.innerText(),before);
  assert.equal(await current.innerText(),revised+'\n'+summary(step));
  assert.equal(await versions.locator('b').count(),0);
  assert.match(await entry.innerText(),/Шаг и итог совпали/);
  await entry.locator('a').click();
  await field.waitFor();
  await p.reload();
  assert.equal(await field.inputValue(),step);
  if (n===19) assert.deepEqual(await selected(p),task.answer);
  else assert.equal(await p.locator('.pq-answer').inputValue(),task.answer);
  assert.equal(await draft.inputValue(),revised);
  assert.equal(await first.textContent(),before);
  assert.match(await help.innerText(),/разбор ошибки/);
  assert.equal(await feedback.textContent(),'');
  console.log('PASS studio quick',n,'checks, first attempt, stage switch, notebook and reload');
}

async function run(browser,base) {
  const p = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors = [];
  p.setDefaultTimeout(8000);
  await p.clock.install();
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url());});
  await p.route('**/*',r=>{
    const req = r.request(), u = new URL(req.url());
    // Permit exactly the public static versions. No learner input may appear in a URL.
    const staticVersion =
      (u.search==='?v=20261105-site1' && /^\/assets\/assistant\/navigator-(?:data|widget)\.js$/.test(u.pathname)) ||
      (u.search==='?v=20261227routes' && u.pathname==='/assets/assistant/widget.css') ||
      (u.search==='?v=20261231-studio' && /^\/assets\/profile-workshops\/(?:14|17|18|19|answer|workshop|quick-form|pair\/(?:view|models))\.js$/.test(u.pathname));
    if (u.origin===new URL(base).origin && req.method()==='GET' && (!u.search || staticVersion)) return r.continue();
    errors.push('Unexpected request '+req.url());
    return r.abort();
  });
  await p.goto(base+'#book');
  const keep = {[prefix+'14:solve']:'course', [prefix+'studio-other:19:quick']:'other', unrelated:'intact'};
  for (const {n} of tasks) keep[prefix+n+':quick']='source '+n;
  await p.evaluate(data=>{
    Object.assign(sessionStorage,data);
    localStorage.setItem('unrelated','intact');
  },keep);
  for (const task of tasks) await exercise(p,base,task);
  await p.locator('.notebook').click();
  await p.locator('.entry').first().waitFor();
  assert.equal(await p.locator('.entry').count(),4);
  const saved = {...await session(p),...await p.evaluate(()=>({...localStorage}))};
  for (const [k,v] of Object.entries(keep)) assert.equal(saved[k],v);
  for (const {n} of tasks) assert.ok(saved[studio+n+':quick']);
  assert.ok(saved[studio+'14:solve']);
  await p.locator('.privacy summary').click();
  await p.locator('#erase').click();
  await p.locator('dialog[open] [value=erase]').click();
  await p.locator('.blank').waitFor();
  assert.deepEqual(await session(p),keep);
  assert.equal(await p.evaluate(()=>localStorage.getItem('unrelated')),'intact');
  assert.equal(await notes(p),0);
  assert.equal(await p.evaluate(k=>Object.keys(localStorage).some(x=>x.startsWith(k)),studio),false);
  for (const {n} of tasks) {
    await open(p,base,n);
    assert.equal(await p.locator('.pq-step').inputValue(),'');
    if (n===19) assert.deepEqual(await selected(p),[]);
    else assert.equal(await p.locator('.pq-answer').inputValue(),'');
    assert.equal(await p.locator('form textarea').inputValue(),'');
    assert.equal(await p.locator('.pw-first').isVisible(),false);
    assert.equal(await p.locator('.pw-assisted').textContent(),'');
  }
  await p.reload();
  assert.deepEqual(await selected(p),[]);
  await p.locator('.notebook').click();
  await p.locator('.blank').waitFor();
  assert.deepEqual(await session(p),keep);
  assert.deepEqual(errors,[]);
  console.log('PASS studio erase, original course keys intact, no external requests or page errors');
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
    try { await run(browser,'http://127.0.0.1:'+server.address().port+'/ege-profil/masterskaya/'); }
    finally { await browser.close(); }
  } finally { server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
