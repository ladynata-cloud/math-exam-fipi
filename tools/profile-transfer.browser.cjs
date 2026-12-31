'use strict';
// Direct entry, unassisted attempts, optional help and transfer. Local by default.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const live = process.argv.includes('--live');
const out = process.env.ARTIFACT_DIR;
if (out) fs.mkdirSync(out, {recursive:true});

async function check(browser, width) {
  const page = await browser.newPage({viewport:{width,height:920},
    hasTouch:width<760, reducedMotion:'reduce', serviceWorkers:'block'});
  const errors = [];
  page.setDefaultTimeout(live ? 30000 : 9000);
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin !== origin) return route.abort();
    if (live) return route.continue();
    const file = path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  if (width===320) await page.addInitScript(() => {
    Object.defineProperty(window,'localStorage',{get(){throw new Error('No storage');}});
  });
  const panel = page.locator('#atlas-part-10-11 .pw');
  const q = sel => panel.locator(sel);
  const goto = async (n,stage) => {
    const url = origin+'/?ege='+n+'&proof='+stage+'#10-11';
    const res = await page.goto(url, {waitUntil:'domcontentloaded'});
    assert.ok(res.ok(),url);
    await q('[data-stage='+stage+']').waitFor();
    assert.equal(await q('.pw-stages a').count(),n>=18?5:4);
    assert((await q('.pw-stages a[aria-current=step]').getAttribute('href')).includes('proof='+stage));
    assert.doesNotMatch(await panel.innerText(),/undefined|NaN/);
    assert.equal(await q('.pw-notebook,.pw-extension,.pw-first:visible,details[open]').count(),0);
  };
  const fits = async name => {
    assert.deepEqual(await panel.evaluate(el => [
      ...(document.documentElement.scrollWidth > innerWidth+1 ? ['page'] : []),
      ...[...el.querySelectorAll('button,summary,p,label,li,h2,h3,output,a')].filter(e =>
        e.clientWidth && e.scrollWidth>e.clientWidth+2).map(e=>e.textContent.slice(0,50))
    ]),[],name);
    if (name && out && [1280,320].includes(width)) {
      const region = name.endsWith('-check') ? q('.pw-extension .pw-question').nth(name.startsWith('17')?1:0)
        : name==='18-contrast' ? q('.pw-contrast')
        : ['19-chains','18-endpoint'].includes(name) ? q('.pw-lab') : null;
      const shot = {path:path.join(out,name+'-'+width+'.png'), animations:'disabled'};
      if (region) {
        await region.evaluate(el=>el.scrollIntoView({block:'center'}));
        await region.screenshot(shot);
      } else {
        await panel.evaluate(el=>el.scrollIntoView({block:'start'}));
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot(shot);
      }
    }
  };
  const enter = async value => {
    const field = q('form input');
    await field.fill(value);
    await field.press('Enter');
  };
  const open = async sel => {
    const summary = q(sel+' > summary');
    await summary.waitFor();
    await summary.press('Enter');
    await q(sel+'[open]').waitFor();
  };
  try {
    for (const n of [19,18]) {
      const {lesson} = require('../assets/profile-workshops/'+n+'.js');
      const b = lesson.bridge;
      await goto(n,'solve');
      await q('textarea').fill('Черновик до перехода');
      await q('.pw-bottom a').press('Enter');
      await q('[data-stage=bridge]').waitFor();
      assert.match(page.url(),/proof=bridge/);
      await page.goBack();
      await q('[data-stage=solve]').waitFor();
      assert.equal(await q('textarea').inputValue(),'Черновик до перехода');
      await goto(n,'bridge');
      assert.equal(await q('.pw-source h3').innerText(),b.title);
      await fits(n+'-start');
      await q('textarea').fill('<b>Первая запись</b>');
      await open('.pw-prompt');
      assert.equal(await q('.pw-prompt p').innerText(),b.prompt);
      await open('.pw-first');
      assert.equal(await q('.pw-draft').textContent(),'<b>Первая запись</b>');
      assert.equal(await q('.pw-draft b').count(),0);
      await q('textarea').fill('Исправление');
      await q('.pw-retry').click();
      await open('.pw-lab');
      await q('.pw-assisted').filter({hasText:'опыт'}).waitFor();
      if (n===19) {
        const choose = a => q('[data-link="'+a+'"]').press('Enter');
        await choose(9);
        assert.match(await q('.pw-lab output').innerText(),/1 \+ 9 = 10/);
        for (const a of [16,5,12,9,8,13,4,17,15,6,11,10,7,14,3,18]) await choose(a);
        assert.equal(await q('.pw-chain-deck button:disabled').count(),18);
        const rows = await q('[data-chain]').allTextContents();
        assert.deepEqual(rows.map(s=>s.split(' — ').map(Number)),
          [[1,16,5,12,9,8,13,4,17],[2,15,6,11,10,7,14,3,18]]);
        await fits('19-chains');
        await q('.pw-clear').click();
        assert.equal(await q('.pw-chain-deck button:disabled').count(),2);
      } else {
        const slider = q('.pw-lab input[type=range]');
        await slider.press('ArrowRight');
        await slider.press('ArrowRight');
        assert.match(await q('.pw-lab output').innerText(),/совпала/);
        await fits('18-endpoint');
        await slider.press('ArrowRight');
        assert.match(await q('.pw-lab output').innerText(),/внутри/);
      }
      for (const [v,help] of Object.entries(b.mistakes)) {
        await enter(v);
        assert.equal(await q('form + .pw-feedback').innerText(),help);
      }
      for (const [i,hint] of b.hints.entries()) {
        const item=q('.pw-hints .pw-tip').nth(i);
        await item.locator('summary').press('Enter');
        assert.equal(await item.locator('p').innerText(),hint);
      }
      await fits();
      await q('.pw-retry').click();
      assert.equal(await q('details[open]').count(),0);
      await enter(n===18?'3 <= а < 2 + sqrt(3)':'10');
      assert.match(await q('form + .pw-feedback').innerText(),/Ответ совпал/);
      assert.equal(await q('.pw-draft').textContent(),'<b>Первая запись</b>');
      await open('.pw-model');
      assert((await q('.pw-model').innerText()).includes(b.solution.at(-1)));
      await open('.pw-check');
      await q('.pw-check input').evaluateAll(all=>all.forEach(b=>b.click()));
      assert.match(await q('.pw-review').innerText(),/Самопроверка/);
      await fits();
      await page.emulateMedia({media:'print'});
      assert(await q('.pw-source').isVisible() && await q('.pw-action').isHidden() && await q('.pw-lab').isHidden());
      await page.emulateMedia({media:'screen'});
      await q('.pw-bottom a').press('Enter');
      await q('[data-stage=again]').waitFor();
      assert.equal(await q('textarea').inputValue(),'');
    }
    for (const [n,stage] of [[19,'again'],[18,'again'],[14,'solve'],[14,'again'],[17,'again']]) {
      const {lesson} = require('../assets/profile-workshops/'+n+'.js');
      const task = stage==='solve'?lesson.independent:lesson.transfer;
      await goto(n,stage);
      if(n===17) {
        assert.match(await q('.pw-stages [aria-current=step]').innerText(),/Новый приём/);
        assert.doesNotMatch(await panel.innerText(),/Задача для повторения/);
      }
      if (n===14 || n===17) await fits(n+'-'+stage);
      if (n===17) {
        await open('.pw-prompt');
        await q('.pw-assisted').filter({hasText:'вопрос без подсказки'}).waitFor();
        assert.equal(await q('.pw-first').isVisible(),false);
      }
      await enter(Object.keys(task.mistakes)[0]);
      assert.equal(await q('.pw-notebook,.pw-extension').count(),0);
      if (n===17) {
        await open('.pw-first');
        assert.match(await q('.pw-before').innerText(),/уже открывал помощь.+вопрос без подсказки/);
        assert.equal(await q('.pw-draft').innerText(),'Итог — '+Object.keys(task.mistakes)[0]);
      }
      await enter(task.answer);
      if(task.diagnosis) {
        await open('.pw-notebook');
        assert.equal(await q('.pw-notebook li').count(),task.diagnosis.sample.length);
        assert.equal(await q('.pw-notebook strong').innerText(),task.diagnosis.ask);
        assert(!(await q('.pw-notebook').innerText()).includes(task.diagnosis.explanation[0]));
        await open('.pw-notebook details');
        await fits();
        await q('.pw-notebook > summary').click();
      }
      if(task.checkpoint) {
        await open('.pw-extension');
        // The next answer can close a hint before the browser dispatches toggle.
        const firstBox=q('.pw-extension .pw-question').first();
        await firstBox.waitFor();
        assert.doesNotMatch(await q('.pw-assisted').innerText(),/подсказка к дополнительному/);
        const wrong=task.checkpoint[0].correct===0?1:0;
        await firstBox.evaluate((box,index)=>{
          const choice=box.querySelectorAll('button')[index];
          choice.click();
          box.querySelector('summary').click();
          choice.click();
        },wrong);
        assert.match(await q('.pw-assisted').innerText(),/подсказка к дополнительному/);
        assert.equal(await firstBox.locator('details[open]').count(),0);
        for(const [i,item] of task.checkpoint.entries()) {
          const box=q('.pw-extension .pw-question').nth(i);
          await box.waitFor();
          const order=item.options.map((_,j)=>j).filter(j=>j!==item.correct).concat(item.correct);
          for(const j of order) {
            await box.locator('button').nth(j).press('Enter');
            assert((await box.locator('.pw-feedback').innerText()).endsWith(item.feedback[j]));
            if(j!==item.correct) {
              await box.locator('summary').press('Enter');
              assert.equal(await box.locator('.pw-tip p').innerText(),item.hint);
            }
          }
          assert.equal(await box.locator('.pw-right').count(),1);
        }
        await q('.pw-assisted').filter({hasText:'подсказка к дополнительному'}).waitFor();
        assert.equal((await q('.pw-assisted').innerText()).split('подсказка к дополнительному').length,2);
        await q('textarea').fill('Добавляю доказательство');
        assert.equal(await q('.pw-extension .pw-right').count(),task.checkpoint.length);
        await fits(n+'-'+stage+'-check');
      }
      if (n===18) {
        assert(!await q('.pw-contrast').isVisible());
        await open('.pw-model');
        const slider=q('.pw-contrast input');
        for (let i=1;i<=16;i++) {
          const a=i/2;
          await slider.press(i===1?'Home':'ArrowRight');
          const text=await q('.pw-contrast output').innerText();
          const lists=text.split('С правым концом');
          for (const [j,list] of lists.entries()) {
            const xs=[1,3,5,7].filter(x=>j?x<=a:x<a);
            assert(list.includes(xs.length?'('+xs.join(', ')+')':'корней нет'),text);
          }
          if(a===7) await fits('18-contrast');
        }
      }
      await q('.pw-retry').click();
      assert.equal(await q('.pw-notebook,.pw-extension,details[open],.pw-right').count(),0);
      await panel.evaluate(el=>{
        el.querySelector('.pw-model > summary').click();
        el.querySelector('.pw-retry').click();
      });
      assert.equal(await q('.pw-follow details,details[open]').count(),0);
      assert.match(await q('.pw-assisted').innerText(),/разбор решения/);
      await open('.pw-model');
      await q('.pw-follow details').first().waitFor();
      assert(!page.url().includes('запись'));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS profile transfer',width,live?'production':'local');
  } finally {await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {for (const width of live?[1280,320]:[1280,320,360,768]) await check(browser,width);}
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
