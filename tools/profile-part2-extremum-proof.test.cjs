'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');

const root = process.env.MATHEXAM_TEST_ROOT || path.resolve(__dirname, '..');
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'};
async function serve(route) {
  const pathname = new URL(route.request().url()).pathname;
  const file = path.resolve(root,'.'+pathname,pathname.endsWith('/')?'index.html':'');
  if(!file.startsWith(path.resolve(root)+path.sep)) return route.abort();
  try { await route.fulfill({contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)}); }
  catch { await route.fulfill({status:404,body:'Missing fixture'}); }
}

test('№19 distinguishes a bound, a feasible example and attainment without grading a written proof', {timeout:90000}, async t => {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  t.after(()=>browser.close());
  const context = await browser.newContext({viewport:{width:320,height:760}});
  await context.route('http://localhost/**',serve);
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const sums=[15,18,21,24,27,30];
  for(const [i,S] of sums.entries()) {
    const id='numbers-extremum-'+(i+1);
    const pair=[];for(let x=1;x*2<=S;x++)pair.push([x,S-x]);
    const max=Math.max(...pair.map(([x,y])=>x*y));const [x,y]=pair.find(([u,v])=>u*v===max);
    await page.goto('http://localhost/ege-profil/part-two/#task/'+id+'/independent');
    const open=page.locator('#extremum-proof-open');await open.waitFor();
    assert.equal(await page.locator('#extremum-proof-probe').count(),0);
    await open.click();const box=page.locator('#extremum-proof-probe');await box.waitFor();
    const bound=box.locator('#extremum-bound-result'), witness=box.locator('#extremum-pair-result');
    await box.locator('[data-extremum-gap="2"]').click();assert.match(await bound.innerText(),/Подберите/);
    await box.locator('[data-extremum-gap="'+(y-x)+'"]').click();assert((await bound.innerText()).includes('= '+max+'.'));
    async function tryPair(a,b){await page.locator('#final-1').fill(a);await page.locator('#final-2').fill(b);await box.locator('#extremum-pair-check').click();return witness.innerText();}
    assert.match(await tryPair('-2',String(S+2)),/положительные целые/);
    assert.match(await tryPair('2','4'),/x \+ y = 6/);
    assert.match(await tryPair('1',String(S-1)),/произведение возрастает/);
    assert.match(await tryPair(String(x),String(y)),new RegExp('xy = '+max+'\\. Это пример достижения'));
    await page.locator('#proof-draft').fill('Произведение — самое большое, потому что так кажется.');
    await page.locator('#proof-draft').blur();
    const record=await page.evaluate(async key=>{await window.ProfilePartTwoApp.store.flush();return window.ProfilePartTwoApp.store.read(key);},id);
    assert.equal(record.helped,true);assert.equal(record.completed,false);assert.equal(record.independent,false);
    assert.equal(record.attemptCount,0);assert.deepEqual(record.proofChecks,[]);
    await page.locator('#final-0').fill(String(max));await page.locator('#final-form button[type=submit]').click();
    await page.locator('#completion').waitFor();
    assert.match(await page.locator('#completion').innerText(),/обоснование требует проверки/);
    const completed=await page.evaluate(key=>window.ProfilePartTwoApp.store.read(key),id);
    assert.equal(completed.independent,false);assert.deepEqual(completed.proofChecks,[]);
    assert.match(await page.locator('#proof-draft').inputValue(),/так кажется/);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  }
  await page.goto('http://localhost/ege-profil/part-two/#task/numbers-digits-1/guided');
  await page.locator('#proof-draft').waitFor();assert.equal(await page.locator('#extremum-proof-open').count(),0);
  assert.deepEqual(errors,[]);
});
