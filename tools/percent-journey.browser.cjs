// Run with a local static server on port 8765. Only public, synthetic examples.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const out=process.env.ARTIFACT_DIR;
const origin='http://127.0.0.1:8765';
const sheet=origin+'/school-discovery/percent-check.html';
async function journey(browser,width,js=true) {
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<600,javaScriptEnabled:js,
    reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.setDefaultTimeout(18000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>{
    const req=r.request();
    if(req.method()!=='GET')errors.push(req.method());
    if(new URL(req.url()).origin!==origin||req.method()!=='GET')return r.abort();
    return r.continue();
  });
  const el=sel=>page.locator(sel);
  const check=async(id)=>{
    await el('#'+id+' h1').waitFor();
    assert.equal(await el('.task h1:visible').count(),1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflow '+width);
    if(out && width===390 && js)await page.screenshot({path:out+'/'+id+'.png',fullPage:true});
  };
  const submit=async (value,re)=>{
    await el('#answer').fill(value);
    await el('#answer').press('Enter');
    assert.match(await el('#message').innerText() || await el('#context').innerText(),re);
  };
  const go=async selector=>{
    await el(selector).click();
    await page.waitForLoadState('domcontentloaded');
  };
  try{
    if(!js){
      for(const id of ['skidki','water','club','week']){
        await page.goto(sheet+'#'+id);
        await check(id);
        assert(!await el('form').isVisible());
        assert(await el('.route a:visible').count()>0);
      }
      return;
    }
    await page.goto(origin+'/#two-shops');
    await go('#mxq-play [data-try="2"]');
    await go('#mxq-base [data-base="100"]');
    assert.doesNotMatch(await el('#mxq-receipt').innerText(),/16\s*₽|64\s*₽/);
    await go('#mxq-base [data-base="80"]');
    assert.match(await el('#mxq-receipt').innerText(),/16\s*₽/);
    assert.equal(await el('#mxq-schoolPercent').getAttribute('href'),'/topics/procenty/#change');
    await go('#mxq-discount');
    await check('skidki');
    await go('#choices button:first-child');
    await submit('80',/после первой/);
    await el('#answer').fill('1');
    await page.reload();
    assert.equal(await el('#answer').inputValue(),'1');
    assert.match(await el('form label').innerText(),/вторые/);
    await submit('16',/вторая/);
    await submit('36',/Верно/);
    await go('.after-discount .continue');
    await check('water');
    await submit('110',/55\s*%/);
    await go('#support a');
    await el('#sheet-back a').waitFor();
    assert.equal(await el('#repeat-shops').evaluate(link=>link.href),origin+'/#two-shops');
    assert.equal(await el('#repeat-changes').evaluate(link=>link.href),origin+'/trainers/oge-basics/percentages/percent-change.html#two-changes');
    if(out && width===390)await page.screenshot({path:out+'/change.png'});
    await go('#sheet-back a');
    await check('water');
    assert.equal(await el('#answer').inputValue(),'110');
    await submit('105',/Верно/);
    await go('.after-water .continue');
    await check('club');
    await submit('24',/набора/);
    await submit('30',/весной/i);
    await submit('29',/шесть/);
    await submit('7',/ушедших/);
    await submit('28 чел.',/Верно/);
    await page.emulateMedia({media:'print'});
    await page.evaluate(()=>window.print=()=>{});
    await page.evaluate(()=>document.querySelector('#printWeek').click());
    assert(await el('#week').isVisible());
    assert(!await el('#club').isVisible());
    assert(!await el('.work').isVisible());
    assert(await el('.family').isVisible());
    assert.doesNotMatch(await el('body').innerText(),/25\s*%|1 000/);
    if(out && width===390)await page.pdf({path:out+'/week.pdf',format:'A4'});
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await page.emulateMedia({media:'screen'});
    assert(await el('#club').isVisible());
    await go('.later a');
    await check('week');
    await submit('20',/пятую часть/);
    await submit('1000',/сколько рублей/i);
    await submit('200',/долю/);
    await submit('25%',/Верно/);
    assert.equal(await el('.after-week .continue').getAttribute('href'),'/topics/procenty/');
    await go('#again');
    await el('#answer').fill('2');
    await go('.after-week a[href="#club"]');
    await go('.later a');
    assert.equal(await el('#answer').inputValue(),'2');
    await go('#again');
    await page.reload();
    assert.equal(await el('#answer').inputValue(),'');
    await page.goto(origin+'/topics/procenty/?sheet=https://example.org/#change');
    assert(!await el('#sheet-back').isVisible());
    await page.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw Error('Storage disabled')}}));
    await page.goto(sheet+'#week');
    await submit('25',/Верно/);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const width of [390,320,768,1280]){
      await journey(browser,width);
      console.log('PASS',width);
    }
    await journey(browser,320,false);
    console.log('PERCENT_ROUTE_OK');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
