'use strict';
// Local Chromium only. Exercise a real cached document, not a simulated pageshow.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'..');
const site = 'https://mathexam.space';
const name = 'mathexam:proof:v1:14:solve';

async function run(browser) {
  const page = await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url = new URL(route.request().url());
    if (url.origin !== site) return route.abort();
    const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile())
      return route.abort();
    return route.fulfill({path:file});
  });
  await page.addInitScript(key=>{
    window.addEventListener('pageshow',e=>{ window.fromCache=e.persisted; });
    for (const method of ['setItem','removeItem']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function(k,...args) {
        if (this === sessionStorage && k === key && window.failStorage === method)
          throw new DOMException('Test storage failure',method==='setItem'?'QuotaExceededError':'SecurityError');
        return original.call(this,k,...args);
      };
    }
  },name);
  const draft = page.locator('.pw textarea');
  const button = page.locator('.pq-save button');
  const read = ()=>page.evaluate(key=>sessionStorage.getItem(key),name);
  const replace = value=>page.evaluate(([key,v])=>sessionStorage.setItem(key,v),[name,value]);
  const fail = method=>page.evaluate(m=>{window.failStorage=m;},method);
  const open = async stage=>{
    await page.goto(site+'/?ege=14&proof='+stage+'#10-11');
    await page.locator('.pw [data-stage='+stage+'] textarea').waitFor();
  };

  await open('solve');
  await draft.fill('Первая запись');
  assert.equal(await read(),null);
  await button.click();
  const valid = JSON.parse(await read());
  assert.equal(valid.key,'14:solve');
  // A later page revokes storage. The older page still has the original text in memory.
  await open('again');
  await open('solve');
  assert.equal(await draft.inputValue(),'Первая запись');
  await button.click();
  assert.equal(await read(),null);
  for (const stage of ['again','solve']) {
    await page.goBack({waitUntil:'commit'});
    await page.locator('.pw [data-stage='+stage+'] textarea').waitFor();
  }
  await page.waitForFunction(()=>window.fromCache===true);
  assert.match(await button.innerText(),/Сохранять/);
  await draft.fill('После удаления');
  assert.equal(await read(),null);

  // Even without a pageshow, a newer copy must survive an old form's next input.
  await button.click();
  const newer = JSON.stringify(valid);
  await replace(newer);
  await draft.fill('Правка старой версии');
  assert.equal(await read(),newer);
  await page.reload();
  assert.equal(await draft.inputValue(),'Первая запись');

  await fail('setItem');
  await draft.fill('После переполнения');
  assert.equal(await read(),null);
  assert.match(await page.locator('.pq-save small').innerText(),/не сохранил/);
  await fail(null);
  await draft.fill('Попробовать снова');
  assert.equal(await read(),null);
  await button.click();
  const saved = await read();
  assert(saved.includes('Попробовать снова'));
  await fail('removeItem');
  await button.click();
  assert.match(await button.innerText(),/Повторить удаление/);
  await draft.fill('Сохранение остановлено');
  assert.equal(await read(),saved);
  await fail(null);
  await button.click();
  assert.equal(await read(),null);
  assert.equal(await draft.inputValue(),'Сохранение остановлено');

  for (const invalid of ['{',JSON.stringify({...valid,key:'14:again'}),JSON.stringify({...valid,cards:[0]})]) {
    await replace(invalid);
    await page.reload();
    assert.equal(await draft.inputValue(),'');
    assert.equal(await read(),null);
    await draft.fill('Без сохранения');
    assert.equal(await read(),null);
  }
  assert.deepEqual(errors,[]);
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    ignoreDefaultArgs:['--disable-back-forward-cache']});
  try { await run(browser); console.log('PASS profile drafts, BFCache and storage failures'); }
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
