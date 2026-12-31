'use strict';
// Run with Node + Playwright, optionally --live and ARTIFACT_DIR.
// No requests to analytics, accounts or third parties. Only synthetic drafts.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'..');
const site = 'https://mathexam.space';
const live = process.argv.includes('--live');
const out = process.env.ARTIFACT_DIR;
const {quick} = require('../assets/profile-workshops/quick-data.js');
const token = '<b>Пробная запись</b>';
if (out) fs.mkdirSync(out,{recursive:true});

async function run(browser,width,height) {
  const page = await browser.newPage({viewport:{width,height},isMobile:width<760,
    hasTouch:width<760, reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(live ? 30000 : 8000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const req = route.request();
    const u = new URL(req.url());
    if (decodeURI(u.search).includes('Пробная') || req.postData()?.includes('Пробная')) errors.push('draft leaked');
    if (u.origin !== site) return route.abort();
    if (live) return route.continue();
    const file = path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const q = s=>page.locator('#atlas-part-10-11 '+s);
  const fullyVisible = el=>el.evaluate(e=>{
    const r=e.getBoundingClientRect();
    return r.top>=0 && r.bottom<=innerHeight+1 && r.left>=0 && r.right<=innerWidth+1 && e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  const screenshot = async name=>{
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
    if (out) await page.screenshot({path:path.join(out,name+'-'+width+'.png'),animations:'disabled'});
  };
  const open = async s=>{
    await q(s+' > summary').first().press('Enter');
    await q(s+'[open]').first().waitFor();
  };
  const direct = async (n, stage)=>{
    const result=await page.goto(site+'/?ege='+n+'&proof='+stage+'#10-11',{waitUntil:'domcontentloaded'});
    assert(result.ok());
    await q('[data-stage='+stage+']').waitFor();
  };
  const save = q('.pq-save button');
  const card = i=>q('[data-card="'+i+'"]');
  const step = q('.pq-step');
  const answer = q('.pq-answer');
  const feedback = q('form + .pw-feedback');
  const activate = el=>width<760 ? el.tap() : el.click();
  const submit = ()=>activate(q('button[type=submit]'));
  const stored = ()=>page.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('mathexam:proof:')));
  try {
    await page.goto(site+'/');
    await page.locator('#atlas-tab-10-11').click();
    await q('.ap-lessons').waitFor();
    assert.equal(await q('.ap-lessons a svg').count(),4);
    for (const el of await q('.ap-lessons a').all()) assert(await fullyVisible(el),await el.innerText());
    await screenshot('start');
    for (const n of [19,18,14,17]) {
      const task = quick[n];
      await q('.ap-lessons a[href*="ege='+n+'&"]').click();
      await q('[data-stage=try]').waitFor();
      const action = q(({19:'.pw-deck button',18:'.pw-controls button:nth-child(2)',
        14:'[data-face=side]',17:'[data-p17-shift]'})[n]).first();
      assert(await fullyVisible(action),n+' first control at '+width);
      await screenshot(n+'-try');
      if (width<760) {
        const figure = q(n===19 ? '.pw-deck' : '.pw-pad svg');
        const status = q('.pw-pad output');
        const before = await figure.innerHTML();
        const caption = await status.innerText();
        assert(await fullyVisible(figure) && await fullyVisible(status),n+' model before touch at '+width);
        const pos = await action.boundingBox();
        const scroll = await page.evaluate(()=>scrollY);
        // Use viewport coordinates. Locator.tap() would silently scroll a clipped target into view.
        await page.touchscreen.tap(pos.x+pos.width/2,pos.y+pos.height/2);
        assert.notEqual(await figure.innerHTML(),before);
        assert.notEqual(await status.innerText(),caption);
        assert.deepEqual(await action.boundingBox(),pos);
        assert.equal(await page.evaluate(()=>scrollY),scroll);
        assert(await fullyVisible(figure) && await fullyVisible(status),n+' model after touch at '+width);
        await screenshot(n+'-result');
        const plan = q('.pw-plan');
        assert(await q('.pw-stages').isHidden());
        await plan.press('Enter');
        assert.equal(await page.evaluate(()=>scrollY),scroll);
        assert(await fullyVisible(q('.pw-stages [aria-current=step]')));
        assert(await q('.pw-goal').isVisible());
        await page.keyboard.press('Tab');
        assert(await q('.pw-stages [aria-current=step]:focus').count());
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Space');
        assert(await q('.pw-stages').isHidden());
        assert.notEqual(await status.innerText(),caption);
        if (width===320 && n===19) {
          await page.setViewportSize({width:761,height:844});
          await q('.pw-stages [aria-current=step]:focus').waitFor();
          await page.keyboard.press('Tab');
          const steps = q('.pw-stages a[href*="proof=steps"]:focus');
          await steps.waitFor();
          await page.setViewportSize({width,height});
          await steps.waitFor();
          assert.equal(await plan.getAttribute('aria-expanded'),'true');
          await plan.press('Enter');
          assert(await q('.pw-stages').isHidden());
        }
      }
      await q('.pq-link').press('Enter');
      await q('[data-stage=quick]').waitFor();
      assert.equal(await q('.pw h2:focus').innerText(),task.title);
      assert.equal(await q('details[open], .pw-right').count(),0);
      assert(!(await q('.pw').innerText()).includes(task.solution[0]));
      await screenshot(n+'-quick');
      await step.fill('0');
      if (n===19) {
        await card(0).click();
        for (const value of [1,2,7,8]) await activate(card(value));
        assert.equal(await card(0).getAttribute('aria-pressed'),'false');
      } else if (n===18) {
        for (const ch of '[2;6)') {
          if (/\d/.test(ch)) await answer.press(ch);
          else await q('.pq-keys button').filter({hasText:ch}).click();
        }
        assert.equal(await answer.inputValue(),'[2;6)');
      } else await answer.fill(n===17?'4':'16/34');
      await submit();
      assert.match(await feedback.innerText(),/Сначала проверь первый шаг/);
      assert.equal(await q('.pw-right').count(),0);
      await step.fill(task.step.answer);
      if (n===19) await activate(card(3));
      else await answer.fill(({14:'15/17',18:'[2;6]',17:'1,6'})[n]);
      await submit();
      assert.match(await feedback.innerText(),/Первый шаг совпал/);
      assert.equal(await q('.pw-right').count(),0);
      await feedback.evaluate(e=>e.scrollIntoView({block:'center'}));
      await screenshot(n+'-wrong');
      await open('.pw-lab');
      const lab = q('.pw-lab');
      if (n===19) {
        const sets=lab.locator('fieldset');
        const pick=(i,x)=>sets.nth(i).locator('button').nth(x-1).click();
        await pick(0,1);
        await pick(0,4);
        assert.match(await lab.locator('output').innerText(),/1 и 4/);
        await lab.locator('.pw-clear').click();
        for (const i of [0,1]) for (const x of [1,2,i?6:3,7,8]) await pick(i,x);
        assert.match(await lab.locator('output').innerText(),/1, 2, 7, 8/);
        assert.equal(await card(3).getAttribute('aria-pressed'),'true');
      } else if (n===18) {
        const slider=lab.locator('input');
        for (let i=0;i<16;i++) {
          await slider.press(i?'ArrowRight':'Home');
          const roots=[1,2,6,7].filter(v=>v>i/2);
          const text=await lab.locator('output').innerText();
          if (roots.length) assert(text.includes('Это '+roots.join(', ')+'.'),text);
          else assert.match(text,/корней нет/);
        }
        await slider.press('Home');
        for(let i=0;i<4;i++) await slider.press('ArrowRight');
      } else if (n===14) {
        const slider=lab.locator('input');
        const mark=lab.locator('[data-right-angle="ABC₁"]');
        await slider.press('ArrowRight');
        assert.equal(await mark.count(),0);
        await slider.press('End');
        assert.equal(await mark.count(),1);
      } else {
        for (const v of ['MNO','MBO','both']) {
          await lab.locator('[data-q17-view="'+v+'"]').press('Enter');
          assert.equal(await lab.locator('[data-right-angle="MHB"]').count(),1);
        }
      }
      await lab.evaluate(e=>e.scrollIntoView({block:'center'}));
      await screenshot(n+'-lab');
      await q('.pw-lab summary').click();
      await open('.pw-tip');
      assert.equal(await q('.pw-tip p').first().innerText(),task.hints[0]);
      assert.match(await q('.pw-assisted').innerText(),/опыт.+подсказки/);
      if(n===19) await activate(card(3));
      else await answer.fill(n===18?'6 > а >= 2':task.answer);
      await submit();
      assert.match(await q('.pw-right').innerText(),/Шаг и ответ совпали/);
      assert.match(await feedback.innerText(),/была помощь/);
      assert.doesNotMatch(await feedback.innerText(),/самостоятельно|зачтено|доказано/i);
      await open('.pw-model');
      assert((await q('.pw-model').innerText()).includes(task.solution.at(-1)));
      await q('.pw-model').evaluate(e=>e.scrollIntoView({block:'start'}));
      await screenshot(n+'-model');
      await open('.pq-note');
      await q('textarea').fill(token);
      assert.deepEqual(await stored(),[]);
      await save.click();
      await q('textarea').fill(token+'!');
      await page.reload({waitUntil:'domcontentloaded'});
      await q('[data-stage=quick]').waitFor();
      assert.equal(await q('textarea').inputValue(),token+'!');
      assert.equal(await step.inputValue(),task.step.answer);
      assert.equal(await q('.pw-model[open], .pw-right, .pw-lab[open]').count(),0);
      assert.match(await q('.pw-assisted').innerText(),/опыт.+подсказки.+разбор решения/);
      if (n===19) assert.deepEqual(await q('[data-card][aria-pressed=true]').allTextContents(),['1','2','7','8']);
      await open('.pw-first');
      assert.match(await q('.pw-draft').textContent(),/Первый шаг — 0/);
      await save.click();
      assert.deepEqual(await stored(),[]);
      await q('.pw-head a:not(.pq-link)').press('Enter');
      await q('.ap-resume:focus').waitFor();
      assert(await fullyVisible(q('.ap-resume')));
      await q('.ap-resume').press('Enter');
      await q('[data-stage=quick]').waitFor();
      assert.equal(await q('textarea').inputValue(),token+'!');
      await q('.pw-retry').click();
      assert.equal(await q('[data-card][aria-pressed=true], .pw-right, details[open]').count(),0);
      assert.equal(await step.inputValue(),'');
      await page.emulateMedia({media:'print'});
      assert(await q('.pw-source').isVisible() && await q('.pw-action').isHidden() && await lab.isHidden());
      await page.emulateMedia({media:'screen'});
      await page.goBack();
      await q('.ap-lessons').waitFor();
    }
    await direct(18,'bridge');
    await save.click();
    await q('textarea').fill(token);
    await open('.pw-model');
    await q('.pq-after').click();
    await q('[data-stage=quick]').waitFor();
    assert.equal(await q('textarea').inputValue(),'');
    await q('.pq-link').click();
    await q('[data-stage=bridge]').waitFor();
    await page.reload();
    await q('[data-stage=bridge]').waitFor();
    await open('.pw-first');
    assert.equal(await q('.pw-draft').textContent(),token);
    assert.equal(await q('.pw-draft b').count(),0);
    await save.click();
    assert.deepEqual(await stored(),[]);
    await page.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked');}}));
    await direct(18,'quick');
    await open('.pq-note');
    assert.match(await q('.pq-save small').innerText(),/не разрешает/);
    await step.fill('2');
    await answer.fill('[2;6)');
    await submit();
    assert.equal(await q('.pw-right').count(),1);
    assert.doesNotMatch(await feedback.innerText(),/была помощь/);
    assert.deepEqual(errors,[]);
    console.log('PASS profile quick',width,live?'live':'local');
  } finally {await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const [width,height] of [[390,844],[320,568],[360,740],[1280,820],[768,1024]]) await run(browser,width,height);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
