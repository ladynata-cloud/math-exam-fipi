'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const server = http.createServer((req,res)=>{
  let file = path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if (!file.startsWith(root+path.sep)) return res.writeHead(403).end();
  try {
    if (fs.statSync(file).isDirectory()) file=path.join(file,'index.html');
    res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  } catch { res.writeHead(404).end(); }
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/ege-baza/';
  const browser=await chromium.launch({headless:true});
  try {
    const errors=[];
    const page=await browser.newPage({viewport:{width:390,height:700},reducedMotion:'reduce'});
    page.setDefaultTimeout(7500);
    page.on('pageerror',e=>errors.push(e.message));
    const snap=async name=>{
      if (!process.env.BASE_SHOTS) return;
      fs.mkdirSync(process.env.BASE_SHOTS,{recursive:true});
      await page.screenshot({path:path.join(process.env.BASE_SHOTS,name+'.png')});
    };
    const fit=async label=>assert(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].every(n=>n.scrollWidth<=n.clientWidth+1)),label);
    const saved=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage)));
    const answer=async text=>{
      await page.locator('.bw-body').focus();
      await page.keyboard.type(String(text));
      await page.locator('[data-act=check]').click();
    };
    const row=()=>page.evaluate(()=>BaseWorkshop.read()['lesson.budget']);
    await page.goto(base);
    await snap('home');
    assert.equal(await page.locator('[data-topic-list] li').count(),113);
    assert.equal(await page.locator('.base-return').count(),0);
    await page.locator('[href="#catalogue"]').click();
    await page.locator('.catalogue-tools input').fill('№17');
    assert.equal(await page.locator('[data-exam-position]:visible').count(),1);
    await page.locator('.catalogue-tools input').fill('дробный ответ');
    await page.locator('[data-exam-position="17"] details[open]').first().waitFor();
    await page.locator('.catalogue-tools input').fill('');
    await page.locator('[data-filter=geometry]').click();
    assert.equal(await page.locator('[data-exam-position]:visible').count(),5);
    assert.equal(await saved(),'[]');
    await page.locator('[data-diagnose]').click();
    await page.locator('.base-choice a[href*="mode=base"]').waitFor();
    await page.keyboard.press('Escape');
    await page.goto(base+'?workshop=diagnostic');
    await page.locator('[data-workshop=basic]').click();
    await page.locator('[data-bd-key="7"]').click();
    await snap('diagnostic');
    await page.locator('.bw-window [data-close]').click();
    await page.goto(base+'?workshop=graphs');
    await page.locator('.cx svg').first().waitFor();
    await fit('graphs');await snap('graphs');
    const lessons=await page.evaluate(()=>Object.entries(BaseWorkshop.lessons));
    assert.equal(lessons.length,15);
    for (const [family,id] of lessons) {
      const url=base+'path/index.html?experience=1#lesson='+family;
      await page.goto(url);
      const dialog=page.locator('dialog.bw-window[open]');
      await dialog.locator('.bw-bets').waitFor();
      await fit(id);
      assert.equal(await dialog.locator('.bw-bets button').count(),4);
      assert.equal(await dialog.locator('input[type=text],input[type=number]').count(),0);
      if (id==='budget') await snap('first');
      await dialog.locator('[data-act=bet0]').click();
      await fit('lab '+id);
      const range=dialog.locator('.bw-range input');
      await range.press('Home');
      const before=await dialog.locator('.bw-figure').innerHTML();
      await range.press('End');
      assert.notEqual(await dialog.locator('.bw-figure').innerHTML(),before);
      if (id==='midpoint' || id==='budget') await snap('lab-'+id);
      await dialog.locator('[data-act=practice]').click();
      if (id==='budget') {
        assert.equal((await row()).attemptsCount,0);
        await answer('1,');
        assert.equal((await row()).attemptsCount,0);
        await page.keyboard.press('Backspace');await page.keyboard.press('Backspace');
        await answer('8');
        await dialog.locator('[data-act=hint]').click();
        await snap('hint');
        const output=dialog.locator('output');
        await dialog.locator('[data-act=change]').evaluate(b=>b.textContent='Выбрать другое условие для самостоятельной проверки');
        await fit('expanded controls');
        assert.equal(await output.textContent(),'8');
        await page.keyboard.press('Backspace');
        await answer('7');
        assert.equal((await row()).status,'solved_with_hint');
        await page.reload();
        await dialog.locator('[data-page="2"]').click();
        await answer('7');
        assert.equal((await row()).status,'solved_with_hint');
        await dialog.locator('[data-act=change]').click();
        await answer('3');
        assert.equal((await row()).status,'solved_with_hint');
        await page.keyboard.press('Backspace');
        await dialog.locator('[data-sheet]').click();
        assert(await page.locator('#bw-sheet .bw-pin').isVisible());
        assert(await page.locator('#bw-sheet').evaluate(el=>el.offsetHeight<=innerHeight*.64+1));
        await page.locator('#bw-sheet .bw-bar button').click();
        await answer('4');
        assert.equal((await row()).status,'solved_independent');
        assert.equal((await row()).usedRefSheet,true);
        await snap('result');
      }
      await dialog.locator('[data-page="3"]').click();
      await dialog.locator('.bw-qr summary').click();
      assert(await dialog.locator('.bw-qr svg').isVisible());
      const projection=await dialog.locator('.bw-qr a').getAttribute('href');
      const challenge=await dialog.locator('.bw-share a').getAttribute('href');
      assert.equal(new URL(challenge).search,'?challenge=1');
      assert.equal(new URL(projection).search,'?mode=class');
      if (id==='budget') {
        await page.goto(base);
        const initial=await saved();
        for (const link of [projection,challenge]) {
          await page.goto(link);
          await dialog.locator('[data-act=bet1]').click();
          await dialog.locator('.bw-figure').waitFor();
          if (link===challenge) assert.equal(await dialog.locator('nav').count(),0);
          else {
            await dialog.locator('[data-font]').click();
            await page.goto(new URL('#lesson=practice-cone-area',link).href);
            await dialog.locator('[data-sheet]').click();
            assert.equal(await dialog.locator('[data-font]').getAttribute('aria-pressed'),'true');
            assert.equal(await page.locator('#bw-sheet [data-cx="ref:4"]').getAttribute('aria-pressed'),'true');
            await snap('sheet');
            await page.locator('#bw-sheet .bw-bar button').click();
          }
          await page.goto(base);
          assert.equal(await saved(),initial);
        }
      }
    }
    await page.goto(base+'#progress');
    // The unified report must include an actual link to the earlier attempt.
    const prior=page.locator('.base-history a[href*="?experience=1#lesson=round"]');
    await prior.waitFor();
    const history=()=>page.evaluate(()=>localStorage.getItem('mathexam_ege_baza_progress_v1'));
    const original=await history();
    assert.equal(JSON.parse(original)['lesson.budget'].status,'solved_independent');
    await prior.click();
    await page.locator('dialog.bw-window[open] .bw-bets').waitFor();
    await page.goto(base);
    await page.evaluate(()=>EgeProgress.record('discovery-9',{pos:9,status:'needs_review',answer:'7'}));
    assert.equal(await history(),original);
    await page.goto(base+'#progress');
    await prior.waitFor();
    await page.locator('.base-history a[href*="discovery/9/"]').waitFor();
    for (const flag of ['mode=class','clean=1','challenge=1']) {
      await page.goto(base+'?'+flag+'#progress');
      assert.equal(await page.locator('.base-history,.resume-course').count(),0);
    }
    assert.equal(await history(),original);
    await page.setViewportSize({width:1280,height:850});
    await page.goto(base);
    await snap('desktop');
    await page.setViewportSize({width:320,height:700});
    await page.goto(base+'path/index.html#lesson=box');
    const reference=await page.locator('.task-first-help-actions').getByRole('button',{name:'Лист КИМ',exact:true}).boundingBox();
    const submit=await page.locator('#answerForm button[type=submit]').boundingBox();
    assert(reference.y>=submit.y+submit.height,'reference must follow the main answer even on a narrow screen');
    await page.goto(base+'path/index.html#lesson=round');
    await page.locator('#answer').fill('123');
    await page.locator('.task-first-help-actions a[href*="/discovery/1/"]').click();
    await page.locator('dialog article').first().waitFor();
    await fit('embedded');
    await page.getByText('Вернуться к условию',{exact:true}).first().click();
    assert.equal(await page.locator('#answer').inputValue(),'123');
    const reader=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:700}});
    await reader.goto(base);
    assert.equal(await reader.locator('.base-sections li').count(),113);
    const schema=JSON.parse(await reader.locator('script[type="application/ld+json"]').first().textContent());
    assert.equal(schema['@graph'].filter(item=>item['@type']==='LearningResource').length,15);
    await reader.goto(base+'path/index.html#lesson=round');
    assert.equal(await reader.locator('[itemtype="https://schema.org/LearningResource"]:visible').count(),15);
    assert.deepEqual(errors,[]);
    console.log('BASE_INTERACTIVE_OK: catalogue, 15 live labs, hints, independent work, draft, QR and isolated links.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
