// Run with playwright, pngjs and jsqr. Only fixture files are served, including the QR encoder.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {PNG}=require('pngjs');
const decode=require('jsqr');
const fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const output=process.env.ARTIFACT_DIR||'/tmp/atlas-class';
fs.mkdirSync(output,{recursive:true});
const base='https://mathexam.space/school-discovery/class-set.html';
const errors=[];
async function tab(browser, width=1280) {
  const p=await browser.newPage({viewport:{width,height:820},permissions:['clipboard-read','clipboard-write']});
  p.setDefaultTimeout(18000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const url=new URL(r.request().url());
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
    if (url.origin!=='https://mathexam.space'||!file.startsWith(root+path.sep)||!fs.existsSync(file)) {
      errors.push(url.href);return r.abort();
    }
    return r.fulfill({path:file});
  });
  return p;
}
async function qr(page,url) {
  const img=page.locator('#mx-presentation svg');
  const png=PNG.sync.read(await img.screenshot());
  const value=decode(new Uint8ClampedArray(png.data),png.width,png.height);
  assert.equal(value?.data,url);
  await page.screenshot({path:output+'/QR.png'});
  await page.keyboard.press('Escape');
  await img.waitFor({state:'detached'});
}
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
async function answer(p,value) {
  await p.fill('#answer',String(value));await p.press('#answer','Enter');
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  try {
    const p=await tab(b);
    await p.goto(base);
    await p.context().setOffline(true);
    await click(p,'Скопировать ссылку для класса');
    const url=await p.evaluate(()=>navigator.clipboard.readText());
    assert.equal(url,base+'?mode=class&c=1q00abc#two-shops');
    await click(p,'Скопировать текст для дневника');
    assert((await p.evaluate(()=>navigator.clipboard.readText())).includes(url));
    await p.keyboard.press('Alt+p');
    assert(await p.locator('body.projecting').isVisible());
    assert.equal(await p.locator('.choice:visible').count(),3);
    assert(await p.locator('label.choice:visible input').first().isDisabled());
    await p.locator('label.choice:visible').first().evaluate(label=>label.click());
    assert.equal(await p.locator('.choice input:checked').count(),3);
    await click(p,'QR на доску');
    await qr(p,url);
    await p.keyboard.press('Escape');
    await p.emulateMedia({media:'print'});
    assert.equal(await p.locator('.choice:visible').count(),3);
    assert.equal(await p.locator('button:visible').count(),0);
    await p.pdf({format:'A4',path:output+'/sheet.pdf'});
    await p.emulateMedia({media:'screen'});
    await p.locator('[value="d"][type=checkbox]').check();
    await p.locator('[value="e"][type=checkbox]').check();
    assert.equal(await p.locator('aside a[target]').getAttribute('href'),base+'?mode=class&c=1q00abcde');
    await p.locator('[value="f"][type=checkbox]').check();
    assert(await p.locator('#board').isDisabled());
    assert.equal(await p.locator('aside a[target]').isVisible(),false);
    await p.close();
    const s=await tab(b,390);
    await s.goto(url);
    assert.equal(await s.evaluate(()=>location.hash),'#two-shops');
    assert(!(await s.locator('#teachers').isVisible()));
    assert(!(await s.locator('aside').count()));
    await answer(s,'1/0');assert.match(await s.innerText('#feedback'),/знаменател/);
    await answer(s,'800');assert.match(await s.innerText('#feedback'),/новая цена/);
    await answer(s,'200');
    await click(s,'Следующая задача →');
    await s.reload();
    assert.match(await s.innerText('#eyebrow'),/2 из 3/);
    await answer(s,600);assert.match(await s.innerText('#feedback'),/сложил две скидки/);
    await s.reload();
    assert.equal(await s.inputValue('#answer'),'600');
    assert.match(await s.innerText('#feedback'),/сложил две скидки/);
    await answer(s,20);
    await click(s,'Показать разбор');
    await answer(s,640);
    await click(s,'Следующая задача →');
    await answer(s,'1 000');await click(s,'Посмотреть итог');
    await s.screenshot({path:output+'/report.png',fullPage:true});
    await click(s,'Скопировать отчёт учителю');
    const report=await s.evaluate(()=>navigator.clipboard.readText());
    for(const marker of ['Верно 3 из 3','исправлено после вопроса','с разбором','с первой попытки',url]) assert(report.includes(marker),marker);
    assert.match(report,/Код сверки · [A-Z0-9]{4}/);
    await s.reload();
    assert((await s.innerText('main')).includes(report.match(/Код сверки · [A-Z0-9]{4}/)[0]));
    await click(s,'Решить ещё раз');
    await s.reload();
    assert.match(await s.innerText('#eyebrow'),/1 из 3/);
    assert.equal(await s.inputValue('#answer'),'');
    await s.goto(base+'?c=1q00ghi');
    await answer(s,'0,8333333333');
    assert(await s.locator('#answer').isVisible());
    await s.goto(base+'?c=1s1bdfe');
    assert.equal(await s.locator('button:text("Подсказка")').count(),0);
    for(const a of [9,0,180])await answer(s,a);
    assert.match(await s.innerText('.score'),/Верно 2 из 3/);
    await s.goto(base+'?c=1q00aaa');
    assert.match(await s.innerText('h1'),/неполная/);
    // Test all 30 authored contexts and calculate independently of the lesson's JS.
    const keys=[[[200,640,1000],[4,72,36],['10/12','14/24',20],['−3,5',-2,6],[2,4,2]],
      [[300,960,1500],[9,180,54],['7/10','0,625',24],['-4.5',-2,7],[3,6,3]]];
    for(const v of [0,1])for(const [i,ids] of ['abc','def','ghi','jkl','mno'].entries()) {
      await s.goto(base+'?c=1q'+v+'1'+ids);
      for(const [j,value] of keys[v][i].entries()) {
        await answer(s,9001);
        assert((await s.innerText('#feedback')).length>12);
        await click(s,'Подсказка');
        await answer(s,value);
        assert.match(await s.innerText('#feedback'),/Верно/);
        await click(s,j===2?'Посмотреть итог':'Следующая задача →');
      }
      assert.match(await s.innerText('.score'),/Верно 3 из 3/);
      assert(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    await s.close();
    const off=await tab(b,900);
    await off.goto('https://mathexam.space/downloads/class-set.html');
    await off.context().setOffline(true);
    await off.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
    await click(off,'Скопировать ссылку для класса');
    assert.equal(await off.locator('textarea').inputValue(),url);
    await click(off,'QR на доску');
    await qr(off,url);
    await off.close();
    assert.deepEqual(errors,[]);
    console.log('ATLAS_CLASS_PASS 30 conditions, recovery, statuses, check mode, offline, print and independent QR decoding');
  } finally {await b.close();}
})().catch(err=>{console.error(err,errors);process.exitCode=1;});
