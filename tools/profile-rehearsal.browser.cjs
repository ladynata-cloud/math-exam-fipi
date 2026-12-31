'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const {matches} = require('../ege-profil/rehearsal/practice.js');
const bank = Object.assign({}, ...['core','geometry','deep','parameters','equations'].map(
  key => require('../ege-profil/rehearsal/'+key+'.js')));
const keys = Object.keys(bank);
const base = process.env.PROFILE_BASE || 'http://localhost';
const url = path => base + '/ege-profil/' + path;
const prefix = 'mathexam.profile.rehearsal.v1.';
const asText = x => {
  for (let d=1;d<=10000;d++) {
    const n = Math.round(x*d);
    if (n/d === x) return d===1 ? String(n) : n+'/'+d;
  }
  throw new Error('Unrepresentable answer '+x);
};
function numbers() {
  for (const bad of ['',' ','1/0','Infinity','2x','-','0x2','..2','2e0','1/2/3','0,00000000000001','2.00000000000001'])
    assert(!matches(bad,2) && !matches(bad,0),bad);
  assert(matches('−3,5',-3.5) && matches(' -7 / 2 ',-3.5) && matches('1/3',1/3));
  assert(!matches('0.3333333333333333',1/3));
  for (const make of Object.values(bank)) for (let i=0;i<3;i++) {
    const q = make(i);
    for (const x of [q.mistake[0], q.answer, ...q.steps.map(step=>step[2])]) {
      assert(matches(asText(x),x),q.prompt);
      assert(!matches(asText(x),x+1),q.prompt);
    }
  }
}
async function run(browser) {
  const page = await browser.newPage({viewport:{width:320,height:640}});
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  if (!process.env.PROFILE_BASE) await page.route('**/*',r=>{
    const u = new URL(r.request().url());
    if (u.origin !== base) return r.abort();
    const file = '.' + decodeURIComponent(u.pathname) + (u.pathname.endsWith('/') ? 'index.html' : '');
    if (file.includes('..') || !fs.existsSync(file)) return r.fulfill({status:404,body:''});
    return r.fulfill({path:file});
  });
  const a = page.locator('[data-rehearse]').first();
  const d = page.locator('[data-profile-practice] dialog[open]');
  const state = key => page.evaluate(k=>JSON.parse(localStorage[k]), prefix+key);
  const input = d.locator('#value');
  const submit = async value => { await input.fill(value); await input.press('Enter'); };
  async function close() {
    await page.keyboard.press('Escape');
    await d.waitFor({state:'detached'});
    await page.waitForFunction(()=>!document.querySelector('[data-profile-practice]'));
    assert(await page.evaluate(()=>document.activeElement?.hasAttribute('data-rehearse')));
  }
  const go = async route => {
    await page.goto(url(route),{waitUntil:'domcontentloaded'});
    await a.waitFor({state:'visible'});
  };
  await go('');
  const hub = page.locator('#practice select');
  assert.deepEqual((await hub.locator('option').evaluateAll(options=>options.map(o=>o.value))).sort(),keys.slice().sort());
  let checked = 0;
  // Exercise every hint and diagnostic using the actual rendered controls.
  for (const key of keys) {
    await hub.selectOption(key);
    await a.press('Enter');
    await d.waitFor();
    for (let i=0;i<3;i++) {
      const q = bank[key](i);
      const data = await d.evaluate((dialog,{q,wrong,answers})=>{
        const el = sel => dialog.querySelector(sel);
        const click = sel => el(sel).click();
        const check = (v,reason) => {if (!v) throw Error(q.title+': '+reason);};
        const size = () => check(dialog.scrollWidth <= dialog.clientWidth+1,'horizontal overflow');
        const enter = value => {
          el('input').value = value;
          el('input').dispatchEvent(new Event('input',{bubbles:true}));
          el('form').requestSubmit();
        };
        check(el('.prompt').textContent===q.prompt,'prompt'); size();
        check(!el('.hint,.solution,.method,.good'),'early disclosure');
        enter(wrong);
        check(el('#message').textContent===q.mistake[1],'wrong answer');
        click('.row button:last-child');
        q.steps.forEach((s,j)=>{
          check(el('#step').textContent.includes(s[0]),'step '+j);
          if (!el('.hint')) click('.row button:first-child');
          check(el('.hint')?.textContent === s[1] && !el('.solution'),'hint '+j);
          size();
          enter(answers[j]);
        });
        check(el('.solution')?.textContent===q.solution,'solution');
        check(el('#status').textContent.includes('с помощью'),'false credit');
        const href = el('.continue').href;
        size();
        click('.row button.primary');
        check(el('input').value==='' && !el('.hint,.solution,.good'),'not clean');
        return [href,el('.prompt').textContent,el('.eyebrow').textContent];
      },{q,wrong:asText(q.mistake[0]),answers:q.steps.map(s=>asText(s[2]))});
      const link = new URL(data[0]);
      assert.equal(link.origin,base);
      assert(fs.existsSync('.'+link.pathname),'missing lesson '+link.pathname);
      assert.equal(data[1],bank[key]((i+1)%3).prompt);
      assert.equal(data[2].includes('Знакомый'),i===2);
      checked+=q.steps.length;
    }
    await submit(asText(bank[key](0).answer));
    assert.equal((await state(key)).result,'repeat');
    await close();
  }
  console.log(keys.length*3,'conditions and',checked,'step prompts and hints');
  await page.evaluate(prefix=>{
    for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k);
  },prefix);
  for (const n of [...Array.from({length:19},(_,i)=>i+1),'random','opt']) {
    const route = n==='random' ? 'start/#topic/random-variables' : n==='opt' ? 'part-two/#topic/optimization' :
      (n<=12 || n===16?'start/':'part-two/')+'#fipi/2027/'+n;
    await go(route);
    await page.locator('[data-rehearse="'+n+'"]').first().press('Enter');
    await d.waitFor();
    assert.equal(await d.locator('.prompt').textContent(),bank[n](0).prompt);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),route);
    await close();
  }
  // Wrong answer, wrong method, help, clean retry and draft recovery.
  await go('start/#practice/geo-right/independent');
  await page.locator('#answer').fill('998');
  await page.locator('#submit-answer').press('Enter');
  await page.locator('#feedback [data-rehearse]').press('Enter');
  await d.waitFor();
  // The direct retry now targets the cosine in the active condition. Retain
  // the original tangent scenario as well, including all its saved states.
  const cosine = require('../ege-profil/rehearsal/triangle-transfer.js').gCos(0);
  const toTangent = async () => {
    await d.getByText(cosine.prompt,{exact:true}).waitFor();
    assert.equal(await d.locator('select').inputValue(),'gCos');
    await d.locator('select').selectOption('1');
    await d.getByText(bank[1](0).prompt,{exact:true}).waitFor();
  };
  await toTangent();
  await submit('1/0');
  assert.equal((await state(1)).mistake,false);
  await submit('999');
  await d.getByText('Выбрать способ',{exact:true}).press('Enter');
  const q = bank[1](0);
  await d.getByText(q.methods[1][0],{exact:true}).press('Enter');
  assert((await d.innerText()).includes(q.methods[1][1]));
  await d.getByText(q.methods[0][0],{exact:true}).press('Enter');
  await submit('989');
  await close();
  assert.equal(await page.locator('#answer').inputValue(),'998');
  const saved = await page.evaluate(()=>JSON.parse(localStorage['mathexam.profileStart2027.v1']).sessions['geo-right:independent']);
  assert(saved.assisted && !saved.done);
  await a.press('Enter');
  await toTangent();
  assert.equal(await input.inputValue(),'989');
  await input.fill('17');
  await d.getByText('Подсказка',{exact:true}).press('Enter');
  assert.equal(await d.locator('.hint').textContent(),q.steps[0][1]);
  await page.reload();
  await a.press('Enter');
  await toTangent();
  assert.equal(await input.inputValue(),'17');
  await d.getByText('Показать решение',{exact:true}).press('Enter');
  assert.equal((await state(1)).result,'shown');
  await d.getByText('Решить другую задачу',{exact:true}).press('Enter');
  await submit(asText(bank[1](1).answer));
  assert.equal((await state(1)).result,'alone');
  await close();
  await go('part-two/#task/h12-monthly-balance-4/independent');
  await page.locator('#final-0').fill('987654');
  await page.locator('#final-form button').first().press('Enter');
  await page.locator('#feedback [data-rehearse]').press('Enter');
  await d.waitFor();
  await close();
  assert.equal(await page.locator('#final-0').inputValue(),'987654');
  const record=await page.evaluate(()=>ProfilePartTwoApp.store.read('h12-monthly-balance-4'));
  assert(record.helped && !record.completed && !record.independent);
  await page.goto(url('?practice=14'));
  await d.waitFor();
  assert.equal(await d.locator('.prompt').textContent(),bank[14](0).prompt);
  await close();
  await page.goto(url('exam/variant.html?m=1'));
  assert.equal(await page.locator('[data-rehearse]').count(),0);
  await page.goto(url('start/?groupLesson=1#fipi/2027/1'));
  assert.equal(await page.locator('[data-rehearse]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('19 numbers, 2 extras, independent attempts, keyboard, assistance, return, exam and group exclusions OK');
}
(async()=>{
  numbers();
  const browser = await chromium.launch({args:['--no-sandbox']});
  try { await run(browser); } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
