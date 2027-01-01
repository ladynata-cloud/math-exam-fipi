'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const key = 'mathexam.profile.rehearsal.v1.evAny';

async function run(browser, width, blocked, standalone = false) {
  const url = 'http://localhost/' + (standalone ? 'copy.html' : 'ege-profil/start/index.html') + '#practice/prob-independent/';
  const page = await browser.newPage({viewport:{width,height:width===320 ? 568 : 800},serviceWorkers:'block'});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u = new URL(r.request().url());
    // Serve only the renamed download, with no site assets available.
    if (standalone) return u.origin==='http://localhost' && u.pathname==='/copy.html'
      ? r.fulfill({path:path.join(root,'downloads/trainers/ege-profil-start/ege-profil-start.html')}) : r.abort();
    const file = path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
    if (u.origin!=='http://localhost' || !file.startsWith(root+path.sep) || !fs.existsSync(file)) return r.abort();
    return r.fulfill({path:file});
  });
  if (blocked) await page.addInitScript(()=>{
    Storage.prototype.setItem = ()=>{throw new DOMException('No storage','QuotaExceededError');};
  });
  const answer = page.locator('#answer');
  const trigger = page.locator('#feedback [data-rehearse="evAny"]');
  const practice = page.locator('[data-profile-practice]');
  const dialog = practice.locator('dialog[open]');
  // Closing removes [open] before the close handler removes the host and restores focus.
  const waitForClose = ()=>practice.waitFor({state:'detached'});
  const input = dialog.locator('#value');
  const enter = async (field,value)=>{await field.fill(value);await field.press('Enter');};
  const close = async ()=>{
    await dialog.getByRole('button',{name:'К уроку',exact:true}).press('Enter');
    await waitForClose();
    assert.ok(await trigger.evaluate(el=>el===document.activeElement));
  };
  const original = ()=>page.evaluate(()=>[
    location.href, ...['.task-condition','#current-step','.current-question .question','#feedback'].map(s=>document.querySelector(s).innerText),
    document.getElementById('answer').value,document.getElementById('next').disabled
  ]);
  const fits = async ()=>assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1 &&
    document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow at '+width);
  const ordinary = async ()=>{
    await dialog.getByLabel('Ответ ко всей задаче').waitFor();
    assert.match(await dialog.locator('.prompt').innerText(),/Два будильника/);
    assert.equal(await dialog.locator('#step').count(),0);
  };
  await page.goto(url+'guided',{waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>!!window.MathExamTrainerOffline),standalone);
  // A new student encounters the sensors before the basketball players.
  assert.match(await page.locator('.task-condition').innerText(),/срабатывания первого датчика.*Их срабатывания независимы/);
  await enter(answer,'0,9');
  await page.locator('#feedback [data-rehearse="evBoth"]').press('Enter');
  await dialog.getByLabel('Ответ ко всей задаче').waitFor();
  await page.keyboard.press('Escape');
  await waitForClose();
  await enter(answer,'0,72');
  await page.locator('#next').press('Enter');
  await page.locator('#another').click();
  await enter(answer,'0,9');
  await trigger.waitFor();
  const before = await original();
  assert.match(before[1],/Два игрока/);
  assert.match(before[2],/Шаг 1 из 4/);
  assert.match(before[4],/Дополни вероятность попадания 0,6 до единицы/);
  assert.deepEqual(before.slice(-2),['0,9',true]);
  // The general launcher keeps the whole exercise even beside an active error.
  await page.locator('.task-panel [data-rehearse="evAny"]:not(#feedback *)').press('Enter');
  await ordinary();
  await input.fill('17/20');
  await page.keyboard.press('Escape');
  await waitForClose();
  const draft = await page.evaluate(k=>localStorage.getItem(k),key);
  if (!blocked) assert.equal(JSON.parse(draft).draft,'17/20');
  await trigger.press('Enter');
  await dialog.getByLabel('Ответ на шаг').waitFor();
  assert.match(await dialog.locator('#step').innerText(),/Будильник.*0,7.*не сработает/);
  assert.doesNotMatch(await dialog.innerText(),/Ответ ко всей задаче|0[.,][34]\b/);
  assert.equal(await input.inputValue(),'');
  await fits();
  await enter(input,'0,7');
  assert.match(await dialog.locator('#message').innerText(),/Вычти.*1 − 0,7/);
  assert.equal(await input.getAttribute('aria-invalid'),'true');
  await fits();
  await enter(input,blocked?'3/10':'0,3');
  assert.match(await dialog.locator('#status').innerText(),/Верно.*1 − 0,7 = 0,3.*промаха первого игрока/);
  await fits();
  await close();
  assert.deepEqual(await original(),before);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),draft);
  if (!blocked) {
    await page.reload({waitUntil:'domcontentloaded'});
    await trigger.waitFor();
    assert.deepEqual(await original(),before);
  }
  await trigger.press('Enter');
  await dialog.getByText('Открыть полную тренировку').press('Enter');
  await ordinary();
  assert.equal(await input.inputValue(),'17/20');
  await close();
  await enter(answer,'0,4');
  await page.locator('#next').press('Enter');
  await enter(answer,'0,9');
  assert.match(await page.locator('#current-step').innerText(),/Шаг 2/);
  await trigger.press('Enter');
  await ordinary();
  await close();
  // The same skill in plan and independent modes still asks for the whole answer.
  if (!blocked && !standalone) for (const [mode,taskId] of [['plan','prob-atleast-2'],['independent','prob-atleast-5']]) {
    await page.evaluate(({mode,taskId})=>{
      localStorage.setItem(ProfileState.KEY,JSON.stringify({version:1,records:{},seen:{[taskId]:1},sessions:{
        ['prob-independent:'+mode]:{taskId,step:0,wrong:false,assisted:mode==='plan',familiar:false,done:false,
          draft:'',answers:[],started:'2026-10-07T00:00:00.000Z',registered:false}
      }}));
    },{mode,taskId});
    const target = new URL(url+mode);
    target.searchParams.set('task-fixture',taskId);
    await page.goto(target.href,{waitUntil:'domcontentloaded'});
    await enter(answer,'0,9');
    await trigger.press('Enter');
    await ordinary();
    await close();
    assert.equal(await answer.inputValue(),'0,9');
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('№5 · возврат к промаху первого игрока OK',width,standalone?'скачанный HTML':blocked?'без сохранения':'с черновиком');
}
test('№5 · только ошибка на первом шаге с промахом открывает пробу на дополнение вероятности',async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    await run(browser,390,false,true);
    await run(browser,320,false);
    await run(browser,1280,true);
  }
  finally { await browser.close(); }
});
