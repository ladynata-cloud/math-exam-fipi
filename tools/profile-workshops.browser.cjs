'use strict';
// Playwright, Node 24, no connection to the deployed site.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const exam = require('../ege-profil/exam-map.js');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const out = process.env.ARTIFACT_DIR;
if (out) fs.mkdirSync(out,{recursive:true});

async function run(browser, width) {
  const page = await browser.newPage({viewport:{width,height:940}, reducedMotion:'reduce',
    serviceWorkers:'block', hasTouch:width<760});
  page.setDefaultTimeout(12000);
  const errors = [];
  let unavailable = false;
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin !== origin || unavailable && u.pathname.endsWith('/14.js')) return route.abort();
    const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const q = s => page.locator('#atlas-part-10-11 '+s);
  const capture = async name => {
    if (!out || ![320,1280].includes(width)) return;
    await page.evaluate(() => window.scrollTo(0,0));
    await q('.pw').screenshot({path:path.join(out,name+'-'+width+'.png')});
  };
  const fits = async () => assert.deepEqual(await q('.pw').evaluate(el => [
    ...(document.documentElement.scrollWidth > innerWidth+1 ? ['page'] : []),
    ...[...el.querySelectorAll('button,p,h2,h3,a,label,summary')].filter(x =>
      x.clientWidth && x.scrollWidth > x.clientWidth+2).map(x => x.textContent.slice(0,20))
  ]), []);
  const click = sel => q(sel).evaluate(el => el.click());
  const jump = async stage => {
    await click('.pw-stages a[href*="proof='+stage+'"]');
    await q('[data-stage='+stage+']').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('proof'),stage);
    assert(await q('h2:focus').count());
    await fits();
  };
  try {
    if (width===320) await page.addInitScript(() => {
      Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled');}});
    });
    await page.goto(origin+'/?ege=14#10-11');
    await q('.ap-workshop').press('Enter');
    await q('.pw:visible').waitFor();
    assert.equal(await q('.ap-picker').isVisible(),false);
    await page.goBack();
    await q('.ap-workshop').waitFor();
    for (const n of [14,17,18,19]) {
      const lesson = require('../assets/profile-workshops/'+n+'.js').lesson;
      await click('.ap-lessons a[href*="ege='+n+'&"]');
      await q('[data-stage=try]').waitFor();
      assert.equal(await q('.pw h2').innerText(),lesson.title);
      assert.deepEqual(await q('.pw-links a').evaluateAll(all => all.map(a=>a.getAttribute('href'))),
        [...lesson.links.map(l=>l.href),exam.href(n)]);
      assert(await q('.ap-work').isHidden());
      await fits();
      if (n===14) {
        await capture('box');
        await q('[data-face=side]').press('Enter');
        await q('[data-flat]').press('Space');
        assert.match(await q('.pw output').innerText(),/AD₁.*4.*Дуга/);
        await capture('triangle');
        await click('[data-face=base]');
        assert.match(await q('.pw output').innerText(),/12/);
      } else if (n===17) {
        await q('[data-p17-shift]').press('End');
        await click('[data-p17-measure]');
        assert.match(await q('.pw output').innerText(),/10 и 10/);
        await click('[data-p17-common]');
        assert.match(await q('.pw output').innerText(),/15 и 15/);
        await capture('areas');
      } else if (n===18) {
        const points = q('.pw-level-plot circle[r="5"]');
        assert.equal(await points.count(),2);
        await q('.pw-controls button').last().press('Enter');
        assert.equal(await points.count(),1);
        await capture('roots');
        for (const [action,count] of [['Home',0],['ArrowRight',0],['ArrowRight',1],
            ['ArrowRight',2],['ArrowRight',2],['End',0]]) {
          await q('.pw input[type=range]').press(action);
          assert.equal(await points.count(),count);
        }
      } else {
        await q('.pw-deck button').evaluateAll(all => all.slice(0,6).forEach(b=>b.click()));
        assert.match(await q('.pw output').innerText(),/5 \+ 6/);
        await capture('cards');
        await click('[data-sum="12"]');
        assert.match(await q('.pw output').innerText(),/6 из 10.*пар нет/);
        await click('.pw-clear');
        assert.equal(await q('.pw-deck [aria-pressed=true]').count(),0);
      }
      await fits();
      // Verify every wrong choice, its hint and the correct reason on the actual step.
      for (const [i,task] of [lesson.experiment,...lesson.guided.steps].entries()) {
        if (i===1) {
          await jump('steps');
          await click('.pw-recall summary');
          assert((await q('.pw-recall').innerText()).includes(lesson.guided.recall[1]));
          await click('.pw-recall summary');
          await click('.pw-forward');
          assert.match(await q('.pw-progress').innerText(),/Без ответа — 1/);
          await click('.pw-steps button:first-child');
        }
        if (i>1) await click('.pw-forward');
        const ok = await q('.pw-question').evaluate((box,task) => {
          const btns = [...box.querySelectorAll('button')];
          const text = box.querySelector('.pw-feedback');
          const tip = box.querySelector('details');
          const order = btns.map((_,j)=>j).filter(j=>j!==task.correct).concat(task.correct);
          return box.querySelector('h3').textContent===task.ask && order.every(j => {
            btns[j].click();
            if (text.classList.contains('pw-right') !== (j===task.correct) ||
              !text.textContent.endsWith(task.feedback[j])) return false;
            if (j===task.correct) return tip.hidden;
            tip.querySelector('summary').click();
            return tip.open && tip.querySelector('p').textContent===task.hint;
          });
        },task);
        assert.ok(ok,n+' question '+i);
      }
      assert.equal(await q('.pw-done').count(),lesson.guided.steps.length);
      if (n===14) assert(await q('[data-right-angle="ACC₁"]').isVisible());
      await click('.pw-critique > summary');
      assert(!(await q('.pw-critique').innerText()).includes(lesson.guided.critique[2]));
      await click('.pw-critique details summary');
      assert((await q('.pw-critique').innerText()).includes(lesson.guided.critique[2]));
      await click('.pw-critique > summary');
      await click('.pw-model summary');
      assert((await q('.pw-model').innerText()).includes(lesson.guided.solution.at(-1)));
      await fits();
      if(n===17)await capture('proof');
      for (const [stage,task] of [['solve',lesson.independent],['again',lesson.transfer]]) {
        await jump(stage);
        assert.equal(await q('.pw details[open],.pw-choices').count(),0);
        if(n===14 || n===17) assert(await q('.pw-source svg[aria-label]').isVisible());
        await q('.pw textarea').fill('Обоснование в тетради');
        const input = q('.pw input[type=text]');
        await input.press('Enter');
        assert.match(await q('.pw-feedback').innerText(),/Впиши/);
        const mistakes = Object.entries(task.mistakes);
        const messages = await input.evaluate((field,values) => values.map(value => {
          field.value = value;
          field.dispatchEvent(new Event('input',{bubbles:true}));
          field.form.requestSubmit();
          return field.form.nextElementSibling.textContent;
        }),Object.keys(task.mistakes));
        assert.deepEqual(messages,Object.values(task.mistakes));
        await input.fill(mistakes[0][0]);
        await input.press('Enter');
        for (const [i,hint] of task.hints.entries()) {
          await q('.pw-tip summary').nth(i).evaluate(el=>el.click());
          assert.equal(await q('.pw-tip p').nth(i).innerText(),hint);
          if (n===18 && stage==='solve' && !i) await capture('boundary');
        }
        await fits();
        await click('.pw-retry');
        assert.equal(await input.inputValue(),'');
        assert.equal(await q('.pw details[open]').count(),0);
        assert.match(await q('.pw-assisted').innerText(),/подсказки/);
        const alt = {'3/13':'6 / 26','[1;2)':'1 ≤ а < 2','(5;7]':'7 >= a > 5'};
        await input.fill(alt[task.answer] || task.answer);
        await input.press('Enter');
        assert.match(await q('.pw-right').innerText(),/Ответ совпал/);
        assert.equal(await q('.pw input:checked').count(),0);
        const angle = q('[data-right-angle="' + (stage==='solve'?'AB₁C₁':'ACC₁') + '"]');
        if (n===14) assert.equal(await angle.count(),0);
        await click('.pw-model summary');
        if (n===14) {
          await angle.waitFor();
          if (stage==='solve') await capture('projection');
          await click('.pw-model summary');
          await angle.waitFor({state:'detached'});
          await click('.pw-model summary');
        }
        assert((await q('.pw-model').innerText()).includes(task.solution.at(-1)));
        await click('.pw-check summary');
        await q('.pw-check input').evaluateAll(all => all.forEach(e=>e.click()));
        assert.match(await q('.pw-review').innerText(),/Самопроверка/);
        if(n===19 && stage==='again')await capture('review');
        await fits();
        await input.fill('1/0');
        assert.equal(await q('.pw input:checked,.pw-right').count(),0);
        await input.press('Enter');
        assert.equal(await q('.pw-right').count(),0);
      }
      await jump('solve');
      assert.equal(await q('.pw textarea').inputValue(),'Обоснование в тетради');
      assert(!page.url().includes('Обоснование'));
      await page.emulateMedia({media:'print'});
      assert(await q('.pw-action').isHidden() && await q('.pw-source').isVisible());
      await page.emulateMedia({media:'screen'});
      await click('.pw-head a[href$="?ege=' + n + '#10-11"]');
      assert(await q('.ap-numbers').isVisible());
      assert.equal(await q('.ap-numbers [aria-pressed=true]').innerText(),String(n));
    }
    await page.goto(origin+'/?ege=18&proof=again#10-11');
    await q('[data-stage=again]').waitFor();
    assert.equal(await q('.pw textarea').inputValue(),'');
    await page.locator('#atlas-tab-teacher').press('Enter');
    assert(await q('.pw').isHidden());
    await page.locator('#atlas-tab-10-11').press('Enter');
    assert(await q('.pw').isVisible());
    unavailable = true;
    await page.goto(origin+'/?ege=14&proof=try#10-11');
    await q('.ap-notice').filter({hasText:'Не удалось'}).waitFor();
    assert(await q('.ap-tools a').isVisible());
    assert.deepEqual(errors,[]);
    console.log('PASS profile workshops',width);
  } finally {await page.close();}
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {for (const width of [1280,320,360,768]) await run(browser,width);}
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
