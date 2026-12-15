'use strict';
// node --test tools/profile-second-honesty.browser.cjs
// Playwright Chromium, optionally TEST_CHROMIUM_PATH=/path/to/chromium.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const site=path.resolve(__dirname,'..');
const origin='http://localhost:3471';
const base=origin+'/ege-profil/part-two/index.html#';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json'};
async function localFiles(route){
 const url=new URL(route.request().url());
 const file=path.resolve(site,'.'+decodeURIComponent(url.pathname));
 if(url.origin!==origin||!file.startsWith(site+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
  return route.fulfill({status:404,body:''});
 }
 return route.fulfill({path:file,contentType:(mime[path.extname(file)]||'application/octet-stream')+'; charset=utf-8'});
}

for(const width of [320,1280])test('Independent sets, proof criteria and written history at '+width+'px',async t=>{
 const browser=await chromium.launch({executablePath:process.env.TEST_CHROMIUM_PATH||process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width,height:800}});
 await page.route('**/*',localFiles);
 page.setDefaultTimeout(6000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const el=selector=>page.locator(selector);
 const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+page.url());
 const run=async id=>{
  await page.goto(base+'task/'+id+'/independent');
  await page.waitForFunction(id=>document.querySelector('.modes a[aria-current="page"]')?.hash==='#task/'+id+'/independent',id);
 };
 const read=id=>page.evaluate(id=>ProfilePartTwoApp.store.read(id),id);
 const answer=async(values,correct)=>{
  for(const [i,value] of values.entries())await el('#final-'+i).fill(value);
  await el('#final-form button[type=submit]').click();
  await el(correct?'#feedback.ok':'#feedback.error').waitFor();
 };
 for(const [id,right,wrong] of [
  ['p16-repeated-root-4',['(-∞;-4] ∪ {-1} ∪ (1;+∞)'],['(-∞;-4] ∪ (1;+∞)']],
  ['param-linear-4',['a>-5 и a!=5'],['a>-5']],
  ['param-modules-4',['a>10','∞'],['a>10','2']]
 ]){
  await run(id);
  if(id.startsWith('p16-'))assert(await el('.proof-criteria').isHidden());
  await answer(right,true);
  assert.match(await el('#completion').innerText(),/обоснование требует проверки/);
  assert((await read(id)).independent);
  await el('#final-0').fill('?');
  assert.equal(await el('#completion').count(),0);
  assert(await el('#feedback').isHidden());
  assert.match(await el('#historical-completion').innerText(),/не проверена/);
  await answer(['?'],false);
  assert.equal((await read(id)).attemptCount,1);
  await answer(wrong,false);
  assert.equal(await el('#completion').count(),0);
  assert.match(await el('#historical-completion').innerText(),/есть ошибка/);
  await page.reload();
  await el('#feedback.error').waitFor();
  assert.equal(await el('#completion').count(),0);
  assert.equal(await el('#final-'+(wrong.length-1)).inputValue(),wrong.at(-1));
  assert.match(await el('#historical-completion').innerText(),/есть ошибка/);
  const previous=await read(id);
  assert(previous.independent&&previous.completed&&!previous.attempts.at(-1).correct);
  await fit();
  await answer(right,true);
  assert.equal(await el('#historical-completion').count(),0);
  assert.equal((await read(id)).attemptCount,3);
 }
 await run('param-linear-5');
 await answer(['a>-6'],false);
 assert.doesNotMatch(await el('#feedback').innerText(),/коэффициент|знак корня/);
 assert.equal((await read('param-linear-5')).helped,false);
 await el('#request-help').click();
 await page.getByText(/Проверьте, когда коэффициент/).waitFor();
 await answer(['a>-6 и a!=6'],true);
 assert.match(await el('#completion').innerText(),/с опорой/);
 assert.equal((await read('param-linear-5')).independent,false);
 await run('param-linear-6');
 await answer(['a>-7'],false);await answer(['a>-7 и a!=7'],true);
 assert((await read('param-linear-6')).independent);
 await run('param-tangent-4');
 await el('#proof-draft').fill('После подстановки y=a−x дискриминант равен 400−4a².');
 await answer(['±10'],true);
 await el('#proof-review>summary').click();
 const review=await el('#proof-review').innerText();
 assert.match(review,/расстояние/);assert.match(review,/D = 0/);await fit();
 await run('p16-variable-base-6');
 await el('#proof-draft').fill('Из ОДЗ x > 2, тогда x − 2 ≥ x невозможно.');
 assert(await el('.proof-criteria').isHidden());
 await answer(['∅'],true);
 await el('.proof-criteria>summary').click();
 assert.match(await el('.proof-criteria').innerText(),/ОДЗ сразу исключает/);
 assert.doesNotMatch(await el('.proof-criteria').innerText(),/В двух случаях/);
 await fit();

 await page.goto(base+'work19/proof/write/1');
 await page.evaluate(()=>{window.print=()=>{window.recordedSheet=document.querySelector('.print-only').textContent;};});
 const save=async text=>{
  await el('[data-write-text]').fill(text);
  await el('.pf-writing form button').click();
 };
 const act=name=>el('[data-pf="'+name+'"]').click();
 const printed=()=>page.evaluate(()=>window.recordedSheet);
 await save('Первая запись');
 await el('.pf-notes summary').click();
 await act('rubric');assert.match(await printed(),/Ответ\. 203/);
 await page.reload();
 await page.evaluate(()=>{window.print=()=>{window.recordedSheet=document.querySelector('.print-only').textContent;};});
 await act('again');await save('Вторая запись');
 await act('paper');assert.match(await printed(),/Образец просмотрен/);
 assert.doesNotMatch(await printed(),/Ответ\. 203/);
 assert.match(await el('[data-write-select] option:checked').textContent(),/образец просмотрен/);
 await fit();
 await el('[data-write-select]').selectOption('0');await act('paper');
 assert.doesNotMatch(await printed(),/Образец просмотрен|Вторая запись|Ответ\. 203/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('mathExam.nineteen.notebook.v1.proof.v1.1')),null);
 assert.deepEqual(errors,[]);
});
