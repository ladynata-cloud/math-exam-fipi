'use strict';
// Use the same static server as mcko-practice.browser.cjs.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {buildVariant} = require('../mcko/7-klass-baza-1/tasks.js');
const {encode,decode} = require('../mcko/7-klass-baza-1/report-code.js');
const origin = process.env.MCKO_ORIGIN || 'http://localhost:8183';
const path = origin + '/mcko/7-klass-baza-1/';
const out = process.env.MCKO_SHOTS;

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const errors = [];
    const ctx = await browser.newContext({permissions:['clipboard-read','clipboard-write']});
    ctx.on('page', p => p.on('pageerror',e => errors.push(e.message)));
    ctx.on('request', req => {
      if (req.url().includes('MX7-') || !req.url().startsWith(origin)) errors.push('Unexpected request');
    });
    ctx.setDefaultTimeout(5000);
    const p = await ctx.newPage();
    const click = (a,scope='')=>p.locator(`${scope} [data-action="${a}"]`).first().click();
    const go = id=>p.click(`.strip [data-id="${id}"]`);
    const snap = async name => {
      if (out) {
        await p.mouse.move(0,0);
        await p.screenshot({path:`${out}/${name}.png`,fullPage:true});
      }
    };
    const fits = async () => assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
    const stats = ()=>p.locator('.stats b').allTextContents();
    await p.goto(path);
    await snap('start');
    await p.locator('.site #maxexam-public-assistant .launcher').click();
    await p.locator('#maxexam-public-assistant .panel:visible').waitFor();
    await p.keyboard.press('Escape');
    for (const width of [1280,768,390,320]) {
      await p.setViewportSize({width,height:800});
      for (let i=1;i<=10;i++) {
        await go(i);
        await fits();
        if (i===7 && width===390) await snap('graphs');
        if (i===4) assert.ok(await p.locator('.math-box sup').evaluate(el =>
          el.getBoundingClientRect().bottom < el.parentElement.getBoundingClientRect().bottom-2));
      }
    }
    await go(1);
    await p.fill('#value','4');
    await click('comma');
    await p.keyboard.type('5');
    await click('sign');
    await click('timer');
    assert.equal(await p.locator('#value').count(),0);
    await p.reload();
    await click('resume');
    assert.equal(await p.inputValue('#value'),'-4,5');
    const tasks = buildVariant(7001);
    for (const task of tasks.slice(1,9)) {
      await go(task.id);
      if (task.id === 7) {
        for (const [i,k] of ['A','B','V'].entries()) await p.click(`[data-key=${k}][data-index="${task.answer[i]}"]`);
      } else await p.fill('#value',task.answer);
      if (task.anchor) await p.click(`.choice[data-index="${task.id===5 ? 0 : task.anchor.correctIdx}"]`);
      if (task.id===8) await click('doubt');
    }
    await p.reload();
    await click('submit');
    assert.match(await p.innerText('#modal'),/№ 10/);
    await click('finish');
    assert.deepEqual(await stats(),['8','6','1']);
    await fits();
    await go(1);
    assert.match(await p.innerText('.feedback'),/знак/);
    await p.click('.solution summary');
    assert.match(await p.innerText('.solution'),/4,5/);
    await go(5);
    await p.click('.solution summary');
    await snap('reason');
    const translated = await p.evaluate(() => {
      const original = Mcko7Ru.price;
      const key = 'mcko7.v1.practice.7001';
      const before = localStorage[key];
      const current = JSON.parse(before);
      Mcko7Ru.price = params => ({...original(params),failMsg:'',
        question:'A longer question to test the width of the translated explanation',
        promptHtml: params.down+'% after '+params.up+'% on '+params.price});
      const other = Mcko7Tasks.buildVariant(7001)[4];
      Mcko7Ru.price = original;
      const result = Mcko7Tasks.evaluateTaskAgainst(other,current);
      return [before===localStorage[key],result.errorId,result.reliableOk];
    });
    assert.deepEqual(translated,[true,'reason',false]);
    await click('summary');
    await p.fill('#label','<svg onload=1>');
    await click('copyReview');
    const link = await p.evaluate(()=>navigator.clipboard.readText());
    const code = await p.inputValue('#code');
    assert.equal(link,path+'#review='+code);
    assert.equal(decode(code).pauseUsed,true);
    await p.setViewportSize({width:1280,height:860});
    await p.fill('#label','');
    await snap('report');
    const second = encode({...decode(code),name:'B',seed:2027});
    const review = await ctx.newPage();
    await review.goto(link);
    assert.equal(await review.locator('#banner svg').count(),0);
    assert.deepEqual(await review.locator('.stats b').allTextContents(),['8','6','1']);
    await review.goto(path+'#review='+second);
    await review.getByRole('heading',{name:/№2027/}).waitFor();
    await p.fill('#label','C');
    await review.click('[data-action=leave]');
    await review.locator('#label').waitFor();
    assert.equal(await review.inputValue('#label'),'C');
    await review.close();
    await p.goto(path+'#teacher');
    await p.waitForSelector('#url');
    const url = await p.inputValue('#url');
    assert.equal(url,path+'?seed=7001&mode=student');
    await snap('teacher');
    await p.evaluate(() => {
      window.print = () => {
        dispatchEvent(new Event('beforeprint'));
        document.body.dataset.job = String(document.querySelectorAll('.p-sheet').length);
        dispatchEvent(new Event('afterprint'));
      };
    });
    for (const [mode,pages] of [['student','2'],['key','1'],['both','3']]) {
      await p.click(`[data-mode="${mode}"]`);
      assert.equal(await p.getAttribute('body','data-job'),pages);
      assert.equal(await p.locator('#printout *').count(),0);
      await click('teacher');
    }
    await click('check');
    await p.fill('#batch',`A ${code} ${link}\nB ${second}\nMX7-xxx`);
    await click('decode');
    assert.equal(await p.locator('.group tbody tr').count(),2);
    await p.click('[data-row="1"][data-id="7"]');
    assert.match(await p.innerText('h1'),/2027/);
    assert.equal(await p.locator('.graphs-row svg').count(),3);
    await click('group');
    await click('close');
    await click('leave');
    assert.equal(await p.inputValue('#label'),'C');
    await p.goto(path+'?seed=2027&mode=projector');
    assert.equal(await p.locator('#value').count(),0);
    await click('fields');
    await p.fill('#value','3');
    await click('qr');
    assert.equal(await p.locator('.corner').count(),0);
    await p.goto(url);
    assert.equal(await p.locator('#tools button').count(),0);
    await p.fill('#value','4.5');
    await p.evaluate(()=> {
      const key = 'mcko7.v1.student.7001';
      localStorage[key] = JSON.stringify({...JSON.parse(localStorage[key]),deadline:Date.now()-1});
    });
    await p.reload();
    assert.deepEqual(await stats(),['1','1','9']);
    await click('more');
    await p.locator('#value').waitFor();
    const clone = Number(new URL(p.url()).searchParams.get('seed'));
    assert.ok(buildVariant(clone).every((task,i)=>task.answer!==tasks[i].answer));
    await p.addInitScript(()=>{ Storage.prototype.setItem = () => {throw new DOMException('Full','QuotaExceededError');}; });
    await p.goto(path+'?seed=5099');
    await p.fill('#value','3');
    assert.match(await p.innerText('#storage'),/не сохранил/);
    assert.deepEqual(errors,[]);
    console.log('MCKO7 player OK | 4 widths, timer, print, codes, projector, no remote requests');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error); process.exitCode=1;});
