// Run with Playwright against a static checkout on port 8765. No private board or external requests.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin=process.env.BASE_URL || 'http://127.0.0.1:8765';
const out=process.env.ARTIFACT_DIR || require('node:os').tmpdir();
fs.mkdirSync(out,{recursive:true});
async function test(){
  const browser=await chromium.launch();
  try{
    const context=await browser.newContext({reducedMotion:'reduce',hasTouch:true});
    context.setDefaultTimeout(5000);
    await context.route('**/*',r=>r.request().url().startsWith(origin) || r.request().url().startsWith('file:') ? r.continue() : r.abort());
    const p=await context.newPage();
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const go=url=>p.goto(origin+url);
    const q=s=>p.locator(s);
    const hub='/pedagogam/',lab=hub+'web-coding/',pairs=hub+'diagnostika/';
    const eq=lab+'equation.html',rope=lab+'pair.html',sheet=lab+'cards.html';
    const snap=name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:80});
    const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
    async function attempt(root,value){
      const field=root.locator('input');
      await field.fill(value);await field.press('Enter');
      return root.locator('.msg').getAttribute('data-kind');
    }
    for(const width of [320,360,768,1280]){
      await p.setViewportSize({width,height:850});
      for(const url of ['/#teacher',hub,lab,eq,rope,sheet,pairs]){
        await go(url);
        if(url===hub){
          await q('.lesson-item').first().waitFor();
          assert.equal(await q('.route-tabs a').count(),3);
          await q('[data-route=tutor]').tap();await fit();
          await q('[data-route=school]').tap();
        }
        if(url==='/#teacher'){
          await q('#atlas-part-teacher .at-four svg').waitFor();
          assert.equal(await q('header.site-header nav a[href="/pedagogam/"]').count(),1);
          assert.equal(await q('#atlas-tab-teacher').innerText(),'На доску');
          const before=await q('.at-four svg').getAttribute('aria-label');
          await q('#atlas-part-teacher [data-shift]').press('Enter');
          assert.notEqual(await q('.at-four svg').getAttribute('aria-label'),before);
          await q('#atlas-part-teacher [data-reset]').tap();
          assert.equal(await q('.at-four svg').getAttribute('aria-label'),before);
        }
        if(url===lab){
          await q('#editor').waitFor();
          await q('#settings summary').click();await fit();
          await q('#settings summary').click();
          if(width===1280)await snap('studio');
        }
        await fit();
      }
    }
    await go(hub);
    await q('[data-preset=print]').click();
    await q('#lesson-search').fill('ФСУ');
    await q('.lesson-item h3').first().waitFor();
    assert.match(await q('.lesson-item h3').first().innerText(),/сокращённого/);
    await q('#clear-lessons').click();
    await q('[data-preset=projector]').click();
    await q('.lesson-item .share').first().click();
    const student=await q('#dialog-body a').getAttribute('href');
    assert.equal(student,origin+hub+'task.html?mode=class&id=decimals');
    await q('.lesson-qr svg').waitFor();
    await p.goto(student);
    assert.equal(await q('.teacher,details,[data-role=teacher-only]').count(),0);
    await go(lab);
    await q('#name').fill('Тест «6 А»');
    const question='Что нужно изменить в обеих частях? </script><b>Только текст</b>';
    await q('#question').fill(question);
    assert.equal(await q('#save').getAttribute('href'),null);
    await q('#settings button').click();
    const frame=p.frameLocator('#view');
    await frame.locator('h1').filter({hasText:'Тест «6 А»'}).waitFor();
    assert.equal(await attempt(frame.locator('#work'),'1'),'transfer');
    assert.equal(await frame.locator('.msg').innerText(),question);
    assert.equal(await attempt(frame.locator('#work'),'10/2'),'divide');
    assert.equal(await attempt(frame.locator('#work'),'15/3'),'divide');
    assert.equal(await attempt(frame.locator('#work'),'5'),'ok');
    const link=await q('#student-link').getAttribute('href');
    const url=new URL(link);
    assert.equal(url.origin,'https://mathexam.space');
    assert.equal(await q('#lesson-qr svg').count(),1);
    const shared=await context.newPage();
    await shared.goto(origin+url.pathname+url.search);
    assert.equal(await shared.locator('h1').innerText(),'Тест «6 А»');
    assert.equal(await attempt(shared.locator('#work'),'1'),'transfer');
    assert.equal(await shared.locator('.msg').innerText(),question);
    await shared.close();
    assert.match(await frame.locator('#record').innerText(),/После исправления · 1/);
    const download=p.waitForEvent('download');
    await q('#save').click();
    const file=await download;
    assert.equal(file.suggestedFilename(),'urok.html');
    const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'teacher-web-'));
    const dest=path.join(dir,'urok.html');
    await file.saveAs(dest);
    await context.setOffline(true);
    await p.goto(require('node:url').pathToFileURL(dest).href);
    assert.equal(await q('h1').innerText(),'Тест «6 А»');
    assert.equal(await attempt(q('#work'),'5,0'),'ok');
    await context.setOffline(false);
    fs.rmSync(dir,{recursive:true,force:true});
    await go(eq);await snap('equation');
    assert.equal(await attempt(q('#work'),''),'empty');
    assert.equal(await attempt(q('#work'),'1/0'),'syntax');
    assert.equal(await attempt(q('#work'),'−5'),'sign');
    await q('.tip').click();
    await q('.tip').click();
    await q('.reveal').click();
    assert.match(await q('#record').innerText(),/С разбором · 1/);
    const x=await q('#slider').inputValue();
    await q('#slider').press('ArrowRight');
    assert.match(await q('#now').innerText(),/12/);
    await snap('slider');
    await q('#undo').click();assert.equal(await q('#slider').inputValue(),x);
    await snap('substitution');
    await q('#next').click();assert.notEqual(await q('#eq').innerText(),'3x − 6 = 9');
    const correct=await p.evaluate(()=>current.x);
    assert.equal(await attempt(q('#work'),String(correct)),'ok');
    assert.match(await q('#record').innerText(),/С первой попытки · 1/);
    await q('#next').click();await q('#next').click();
    assert.match(await q('#record').innerText(),/Пропущено · 1/);
    await p.setViewportSize({width:320,height:800});
    await go(rope);
    const left=q('.pairs section').filter({hasText:'В рулоне было'});
    const whole=q('.pairs section').filter({hasText:'От рулона отрезали'});
    assert.equal(await attempt(left,''),'empty');
    assert.equal(await attempt(left,'24/2'),'cut');
    assert.equal(await attempt(whole,'15'),'unit');
    await whole.locator('.tip').tap();
    await whole.locator('svg').waitFor();
    await p.evaluate(()=>{
      text.nextWhole=({q})=>'Прочтите вопрос, ещё раз внимательно посмотрите на рисунок и определите длину всех равных долей. Сколько их? '+q+'.';
      ru.more='Рассмотреть следующий шаг решения задачи с этой полоской';
      document.querySelectorAll('.tip').forEach(b=>b.textContent=ru.more);
    });
    await fit();
    assert.equal(await whole.locator('input').inputValue(),'15');
    assert.equal(await left.locator('.msg').getAttribute('data-kind'),'cut');
    assert.equal(await attempt(left,'18,0'),'ok');
    await whole.locator('.tip').tap();
    await fit();
    assert.equal(await attempt(whole,'150/2'),'ok');
    assert.match(await q('#record').innerText(),/С подсказкой · 1/);
    await q('#next').click();
    assert(!await q('.pairs section svg').first().isVisible());
    for(const key of ['base','fractions','oge','ege13','ege15']){
      for(const mode of ['class','projector','wl']){
        await go(pairs+'?'+(mode==='wl'?'wl=1':'mode='+mode)+'#'+key);
        assert.equal(await q('section:visible').count(),1);
        assert.equal(await q('section:visible').getAttribute('id'),key);
        assert.equal(await q('details,a,button').count(),0);
        await fit();
      }
    }
    await p.setViewportSize({width:1280,height:920});
    await go(rope);await snap('pair');
    await q('#A .tip').click();await snap('drawing');
    await go(sheet);
    const original=await q('#sheet').innerText();
    await q('#new').click();assert.notEqual(await q('#sheet').innerText(),original);
    await q('#seed').fill('241');await q('#seed').press('Enter');
    assert.equal(await q('#sheet').innerText(),original);
    assert.equal(await q('#sheet article').count(),4);
    assert.equal(await q('#keys td').count(),20);
    assert.deepEqual(errors,[]);
    console.log('TEACHER_WEB_OK · routes, 4 widths, class links, editing, offline, hints, transfer and A4 series');
  }finally{await browser.close()}
}
test().catch(err=>{console.error(err);process.exitCode=1});
