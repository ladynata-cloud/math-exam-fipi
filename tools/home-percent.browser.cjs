// Run with node tools/home-percent.browser.cjs. All page requests stay in the checkout.
'use strict';
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const origin = 'https://mathexam.space';
const sheet = '/school-discovery/percent-check.html';

async function check(browser,width,height,js=true){
  const page = await browser.newPage({
    viewport:{width,height}, hasTouch:width<=760, reducedMotion:'reduce',
    serviceWorkers:'block', javaScriptEnabled:js
  });
  const errors=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin) return route.abort();
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
    if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      errors.push(u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const item=selector=>page.locator(selector);
  const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const submit=async value=>{
    await item('#answer').fill(value);
    await item('#answer').press('Enter');
    await fits();
  };
  const feedback=async pattern=>assert.match(await item('#message').innerText(),pattern);
  try{
    if(js){
      await page.goto(origin+'/');
      const query=await item('#mx-school-query').boundingBox();
      const opening=item('#atlas-part-5-6');
      const firstControls=opening.locator('.at-toggle,.at-form input,.at-main');
      assert.equal(await firstControls.count(),3);
      const firstScreen=async()=>{
        for(const control of await firstControls.all()){
          const c=await control.boundingBox();
          assert(c && c.y>=0 && c.height>=44 && c.y+c.height<=height,'Opening clipped at '+width+'×'+height);
          assert(await control.evaluate(el=>{
            const b=el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
          }), 'Opening control covered');
        }
      };
      await firstScreen();
      if(width<=375){
        const serif=await page.addStyleTag({content:
          '#atlas-entrance h2 {font-family:Georgia,"DejaVu Serif",serif!important}'});
        await firstScreen();
        await serif.evaluate(el=>el.remove());
      }
      await opening.locator('.at-toggle').click();
      assert.equal(await opening.locator('svg rect').count(),24);
      await opening.locator('input').fill('11/12');
      await opening.locator('.at-main').click();
      assert.match(await opening.locator('.at-note').innerText(),/сумму/);
      await opening.locator('input').fill('7/12');
      await opening.locator('input').press('Enter');
      assert.match(await opening.locator('.at-note').innerText(),/Верно/);
      await item('#home-title').click();
      const row=item('#mxq-play [data-try]');
      await row.first().waitFor();
      await row.first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      assert.equal(await row.count(),3);
      for(const choice of await row.all()){
        const r=await choice.boundingBox();
        assert(r.y>=0 && r.height>=44 && r.y+r.height<=height, 'Answer clipped at '+width+'×'+height);
        if(width<=760)assert(query.y>=0 && query.y+query.height < r.y);
        assert(await choice.evaluate(el=>{
          const b=el.getBoundingClientRect();
          return [6,b.width/2,b.width-6].every(x=>el.contains(document.elementFromPoint(b.left+x,b.top+b.height/2)));
        }),'An answer is covered');
      }
      await fits();
      if(width<=375){
        // Also cover a wide Cyrillic serif on a narrow screen.
        const wide=await page.addStyleTag({content:
          '#home-title, #mxq-riddle h2 {font-family:Georgia,"DejaVu Serif",serif!important}'});
        for(const choice of await row.all()){
          const r=await choice.boundingBox();
          assert(r.y+r.height<=height, 'Wide serif clipped at '+width+'×'+height);
        }
        await fits();
        await wide.evaluate(style=>style.remove());
      }
      await item('.mx-puzzle-guide > summary').first().click();
      assert.deepEqual(await item('.percent-practice a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),
        [sheet+'#skidki',sheet]);
      await item('.percent-practice a').first().click();
    }else await page.goto(origin+sheet+'#skidki');
    await item('#skidki h1').waitFor();
    assert(!await item('#water').isVisible());
    await fits();
    if(js){
      for(const [index,unit,wrong,hint,correct] of [
        [0,'₽','20',/первой скидки/,'80 ₽'],[2,'%','64',/до 100/,'36 %'],[1,'₽','100',/начальная цена/,'80']
      ]){
        await item('#choices button').nth(index).click();
        assert.equal(await item('#unit').innerText(),unit);
        assert.equal(await item('#answer').inputValue(),'');
        assert(!await item('details').isVisible());
        await submit(unit==='₽'?'80 %':'36 ₽');
        await feedback(/Введи число/);
        assert(!await item('details').isVisible());
        await submit(wrong);
        await feedback(hint);
        if(index!==1)assert.doesNotMatch(await item('main').innerText(),/36\s*%/);
        await submit(correct);
        if(unit==='₽'){
          assert.match(await item('#context').innerText(),/Верно/);
          assert(!await item('details').isVisible());
          await submit('20');
          await feedback(/пятую часть/);
          await submit('16');
          assert.equal(await item('#unit').innerText(),'%');
          await submit('64');
          await feedback(/доля оплаты/);
          await submit('36');
        }
        await feedback(/Верно/);
        await item('summary').click();
        assert.match(await item('details').innerText(),/36\s*%/);
        await item('#again').click();
        assert(!await item('details').isVisible());
      }
    }
    await page.goto(origin+sheet);
    await item('#water h1').waitFor();
    assert(!await item('#skidki').isVisible());
    assert.doesNotMatch(await item('main').innerText(),/105|скидк/);
    if(js){
      for(const invalid of ['','105 %','105₽','105л л']){
        await submit(invalid);
        await feedback(/Введи число/);
        assert(!await item('details').isVisible());
      }
      for(const [wrong,hint] of [['90',/оба раза/],['140',/после первой/],['35',/во второй раз/],['95',/за оба раза/]]){
        await submit(wrong);
        await feedback(hint);
        assert.doesNotMatch(await item('main').innerText(),/105/);
      }
      await item('summary').click();
      assert.match(await item('details').innerText(),/140 − 35 = 105/);
      await submit('105 л');
      await feedback(/Верно/);
      assert.equal(await item('#answer').inputValue(),'105');
      assert(!await item('details').evaluate(el=>el.open));
      await item('summary').click();
      await page.emulateMedia({media:'print'});
      assert(!await item('.work').isVisible());
      assert(await item('#water').isVisible());
      await page.emulateMedia({media:'screen'});
      await item('#again').click();
      assert.equal(await item('#answer').inputValue(),'');
      assert(!await item('details').isVisible());
    }else assert(!await item('.work').isVisible());
    await fits();
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,js?'interactive':'no-js');
  }finally{await page.close()}
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const size of [[303,640],[306,640],[320,640],[360,640],[375,667],[390,700],[390,866],[412,730],[430,740],[760,740],[1280,850],[390,700,false]]){
      await check(browser,...size);
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
