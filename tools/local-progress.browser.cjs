// Run from the repository root with Playwright and Chromium available.
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const base='http://127.0.0.1:8129';
const root=process.cwd();
const assistant='#maxexam-public-assistant';
const history='mathexam.navigator.topics.v1';
const key='mathexam.praktika.v1.';
const signed='mathexam.localProgress.signed.v1';
const plan='mathExam.schoolJourney.selection.v1';
const prof='ege_prof_map_v1';
const a='school-foundation-01-method', b='school-foundation-01-edge', c='school-foundation-01-evidence';
const extra='school-foundation-01-transfer';
const sample={
  [key+'results']:{[a]:'ok',[b]:'retry'}, [key+'seen.'+c]:true, [key+'last']:b,
  [key+'lastContext']:{key:b,from:a,origin:c,set:a+','+b},
  [key+'draft.'+a]:'MY_PRIVATE_TEXT', [plan]:{goal:'oge',node:'fractions'},
  [prof]:['13-1','14-2'], 'mathexam.skillLab.v1':{q:{independent:1,helped:0},r:{independent:0,helped:1}},
  'mathexam.skillLab.session.v2':{topic:'n11',taskStates:{secret:'secret'}},
  mathexam_ege_baza_progress_v2:{check:{pos:3,status:'solved_with_hint',lastAnswer:'PRIVATE'}},
  [signed]:[1,1,1,1,0,3]
};
const errors=[];
async function getPage(browser, width=360, deny=false) {
  const page=await browser.newPage({viewport:{width,height:820}});
  page.setDefaultTimeout(5000);
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if (u.origin!==base) return r.abort();
    const file=path.resolve(root,'.'+u.pathname.replace(/\/$/,'/index.html'));
    if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return r.fulfill({status:404});
    return r.fulfill({path:file});
  });
  if(deny) await page.addInitScript(()=>{
    for (const k of ['sessionStorage','localStorage']) Object.defineProperty(window,k,{get(){throw Error('denied');}});
  });
  await page.goto(base+'/progress/');
  return page;
}
async function set(page,data) {
  await page.evaluate(obj=>{for (const [k,v] of Object.entries(obj)) localStorage.setItem(k,JSON.stringify(v));},data);
  await page.reload();
}
const read=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
async function progress(browser) {
  const page=await getPage(browser,320);
  await set(page,sample);
  const result=await page.locator('#mx-p-results').innerText();
  assert.match(result,/самостоятельно — 1/);
  assert.match(result,/Повторить — 1/);
  assert.match(result,/ОГЭ · тренировка/);
  assert.match(result,/ЕГЭ база · дополнительные/);
  assert.match(result,/13–19/);
  assert.match(result,/Ошибок — 3/);
  const resume=new URL(await page.locator('#mx-p-results article a').first().getAttribute('href'),base);
  assert.equal(resume.searchParams.get('origin'),c);
  assert.equal(resume.searchParams.get('set'),a+','+b);
  assert.match(result,/Действия с обыкновенными дробями/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
  await page.locator('#mx-p-export summary').click();
  const code=await page.locator('#mx-p-code').inputValue();
  assert.match(code,/^MX1-[\w-]+$/);
  assert.ok(code.length < 60);
  await set(page,{[key+'draft.'+a]:'OTHER', 'mathexam.skillLab.session.v2':{topic:'n11'}, other:true});
  assert.equal(await page.locator('#mx-p-code').inputValue(),code);
  const dest=await getPage(browser,1050);
  await set(dest,{[key+'results']:{[extra]:'ok'},[prof]:['19-1']});
  const enter=async token=>{
    await dest.locator('#mx-p-input').fill(token);
    await dest.locator('#mx-p-check').click();
  };
  await dest.locator('#mx-p-import summary').click();
  await enter(code.slice(0,-1));
  assert.ok(await dest.locator('#mx-p-preview').isHidden());
  await enter(code);
  assert.ok(await dest.locator('#mx-p-preview').isVisible());
  assert.equal(await read(dest,plan),null);
  await dest.locator('#mx-p-apply').click();
  assert.deepEqual(await read(dest,plan),sample[plan]);
  assert.deepEqual(await read(dest,key+'results'),{[extra]:'ok',[a]:'ok',[b]:'retry'});
  assert.equal(await read(dest,key+'last'),b);
  assert.equal(await read(dest,key+'seen.'+c),true);
  assert.deepEqual(await read(dest,prof),['19-1','13-1','14-2']);
  for(const k of ['mathexam.skillLab.v1','mathexam.skillLab.session.v2',key+'draft.'+a,signed]) assert.equal(await read(dest,k),null);
  await enter(code);
  await dest.locator('#mx-p-apply').click();
  assert.match(await dest.locator('#mx-p-status').innerText(),/Новых отметок/);
  await set(dest,{[key+'results']:{[b]:'ok'},[key+'seen.'+a]:true,[plan]:{goal:'school',node:'signed'}});
  if (!await dest.locator('#mx-p-input').isVisible()) await dest.locator('#mx-p-import summary').click();
  await enter(code);
  await dest.locator('#mx-p-apply').click();
  assert.deepEqual(await read(dest,key+'results'),{[b]:'ok'});
  assert.deepEqual(await read(dest,plan),{goal:'school',node:'signed'});
  await dest.goto(base+'/trainers/negative-numbers-line.html');
  await dest.waitForFunction(()=>window.MathExamLocalProgressLoaded);
  await dest.evaluate(()=>document.dispatchEvent(new CustomEvent('mx:series',{
    detail:{size:4,solo:2,assisted:1,corrected:1,shown:0,skipped:0,errors:3}
  })));
  assert.deepEqual(await read(dest,signed),[2,1,1,0,0,3]);
  await dest.goto(base+'/progress/?mode=projector');
  assert.equal(await dest.locator('#mx-p-results').innerText(),'');
  assert.ok(await dest.locator('#mx-transfer').isHidden());
  await dest.close();
  await page.close();
  console.log('Preview, code transfer, conflict preservation, 320px and projector passed. Example length:',code.length);
}
async function chat(browser) {
  const page=await getPage(browser);
  const log=page.locator(assistant+' .log');
  const open=()=>page.locator(assistant+' .launcher').click();
  const enter=async msg=>{
    const q=page.locator(assistant+' textarea');
    await q.fill(msg);
    await q.press('Enter');
  };
  await open();
  await enter('мой PIN — 1234');
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),history),null);
  await enter('Я в 6 классе, надо делить уголком');
  await enter('ОГЭ №11');
  const saved=await page.evaluate(k=>sessionStorage.getItem(k),history);
  assert.ok(saved && !/1234|Я в 6 классе/.test(saved));
  await page.goto(base+'/praktika/');
  await open();
  assert.match(await log.innerText(),/ОГЭ №11/);
  assert.ok(await log.locator('a[href="/trainers/long-division-stepwise.html"]').count());
  await enter('6');
  assert.match(await log.locator('.navigator').last().innerText(),/6|числа|вычисления/i);
  await page.goto(base+'/progress/?wl=1');
  if(await page.locator(assistant+' .launcher').isVisible()) {
    await open();
    assert.doesNotMatch(await log.innerText(),/ОГЭ №11/);
  }
  await page.goto(base+'/progress/');
  await open();
  await page.locator(assistant+' .clear').click();
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),history),null);
  await page.reload();
  await open();
  assert.equal(await log.locator('.visitor').count(),0);
  await page.close();
  const denied=await getPage(browser,350,true);
  assert.ok(await denied.locator('#mx-p-export').isHidden());
  await denied.locator(assistant+' .launcher').click();
  await denied.locator(assistant+' textarea').fill('Дроби');
  await denied.locator(assistant+' .send').click();
  assert.ok(await denied.locator(assistant+' .visitor').count());
  await denied.close();
  console.log('Navigator, privacy, follow-up, clear and unavailable storage passed.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
  try { await progress(browser); await chat(browser); assert.deepEqual(errors,[]);}
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
