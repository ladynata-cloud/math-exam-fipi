'use strict';
// node tools/home-entrances.browser.cjs. Set CHROMIUM_PATH for a system browser.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const site = 'https://mathexam.space';
const key = 'mathExam.daily.warmup.v1';
const out = process.env.ARTIFACT_DIR;
if (out) fs.mkdirSync(out,{recursive:true});
const variants = [
  ['formula','a',2*4-1,8,'общие','squares',2],
  ['price','a',600/4,450,'покупки','parts',4],
  ['counter','a',10%3,3,'коробки','chips',3],
  ['formula','b',3*4-2,12,'общие','squares',3],
  ['price','b',450/5,360,'покупки','parts',5],
  ['counter','b',14%4,3,'коробки','chips',3]
];
const date = offset => new Date(Date.UTC(2027,0,2+offset,4));
const ordinal = date => Math.floor(+date/86400000);

async function check(browser,width) {
  const touch = width <= 360;
  const ctx = await browser.newContext({viewport:{width,height:880},hasTouch:touch,
    timezoneId:'Asia/Novosibirsk', reducedMotion:'reduce',serviceWorkers:'block'});
  const errors = [];
  let offlineModule = false;
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    if (route.request().method() !== 'GET') errors.push('Unexpected write '+url.pathname);
    if (url.origin !== site || (offlineModule && url.pathname === '/widgets/daily-task.js')) return route.abort();
    const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push('Missing '+url.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(e.message));
  const el = selector => page.locator(selector);
  const open = path => page.goto(site+path);
  const press = selector => touch ? el(selector).tap() : el(selector).press('Enter');
  const answer = async value => {
    await el('#warm-answer').fill(String(value));
    await press('#warm-form button');
  };
  const saved = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const fits = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),
    width+'px '+page.url());
  const capture = async (label,selector) => {
    if (!out || ![320,1280].includes(width)) return;
    const target = selector ? el(selector) : page;
    await target.screenshot({path:path.join(out,label+'-'+width+'.png'),animations:'disabled'});
  };
  try {
    await page.clock.setFixedTime(date(0));
    for (const [i,[kind,version,correct,wrong,word,model,groups]] of variants.entries()) {
      await page.clock.setFixedTime(date(i));
      await open('/#7-9');
      await el('#atlas-part-7-9 .mx-related summary').click();
      assert(await el('#atlas-part-7-9 a[href="/geometry-memory/?track=p"]').isVisible());
      await el('#home-title').click();
      await el('.at-daily').waitFor();
      const question = await el('.at-daily-question').innerText();
      const dateLabel = await el('.at-daily small').first().textContent();
      assert.equal(await el('a[href="/widgets/#daily"]').count(),1);
      assert.match(await el('.at-daily').innerText(),/Решить/);

      assert.equal(await el('.at-daily-streak').innerText(),i ? 'Серия · '+i+' '+(i===1?'день':i<5?'дня':'дней') : '');
      assert(!await el('#jan-ege-2027').isVisible());
      assert.match(await el('.school-foot a[href="/partners/"]').innerText(),/рекомендовать/);
      assert.match(await el('.school-foot a[href="/lessons/demos/"]').innerText(),/без регистрации/);
      await fits();
      if (!i) {
        await capture('entry','#laboratoriya');
        await el('.mx-lab-heading a').click();
        await el('#atlas-tab-10-11').click();
        assert.match(await el('#jan-ege-2027 a').innerText(),/4 400 ₽/);
        await el('#home-title').click();
      }
      await press('.at-daily');
      await el('#warm-answer').waitFor();
      assert.equal(await el('#warm-prompt').innerText(),question);
      assert.equal(await el('#daily-date').textContent(),dateLabel);
      assert.equal(await el('#warm-next').getAttribute('href'),'play.html?kind='+kind+'&variant='+version);
      assert(!await el('#warm-next').isVisible());
      const before=await saved();
      assert.equal(before?.count||0,i);
      if (!i) await capture('question','#daily');
      await answer('2x');
      assert.match(await el('#warm-feedback').innerText(),/целым/);
      await answer(wrong);
      assert((await el('#warm-feedback').innerText()).includes(word));
      await press('#warmup .hint summary');
      assert.equal(await el('.warm-'+model+' span').count(),groups);
      assert(await el('#warm-hint').isVisible());
      assert.deepEqual(await saved(),before);
      if (!i) await capture('hint','#daily');
      await answer(correct);
      const expected = {day:ordinal(date(i)),count:i+1};
      assert.deepEqual(await saved(),expected);
      assert.match(await el('#daily-streak').innerText(),/Разминка решена/);
      assert(await el('#warm-next').isVisible());
      if (!i) await capture('solved','#daily');
      await fits();
      await answer(correct);
      assert.deepEqual(await saved(),expected);
      await el('#warm-answer').fill('');
      assert(!await el('#warm-next').isVisible());
      assert.equal(await el('#warm-feedback').innerText(),'');
      await answer(correct);
      await press('#warm-next');
      await el('.step').first().waitFor();
      assert.equal(new URL(page.url()).searchParams.get('kind'),kind);
      assert.deepEqual(await saved(),expected);
    }
    await open('/#laboratoriya');
    await el('.at-daily').waitFor();
    assert.match(await el('.at-daily-solve').innerText(),/Повторить/);
    assert.equal(await el('.at-daily-streak').innerText(),'Серия · 6 дней');
    await capture('streak','.at-daily');
    await el('.mx-lab-heading a').click();
    await el('#atlas-tab-10-11').click();
    assert(!await el('#jan-ege-2027').isVisible());
    await page.clock.setFixedTime(date(7));
    await open('/widgets/#daily');
    await answer(150);
    assert.equal((await saved()).count,1,'one missed date breaks the streak');
    await page.clock.setFixedTime(date(8));
    await answer(150);
    assert.match(await el('#warm-feedback').innerText(),/новый день/);
    assert.equal((await saved()).day,ordinal(date(7)));
    await answer(1);
    assert.equal((await saved()).count,2);
    await open('/praktika/');
    await el('.practice-start').waitFor();
    await fits();
    await capture('practice');
    await el('.practice-start a[href="/geometry-memory/?track=p"]').click();
    await page.waitForURL(site+'/geometry-memory/?track=p');
    assert.match(await page.title(),/Геометрия по памяти/);
    assert.match(await el('#backCourse').innerText(),/Планиметрия 7–9/);
    await page.goBack();
    await el('.practice-start a[href="/exam-lab/"]').click();
    await page.waitForURL(site+'/exam-lab/');
    await el('#exam').selectOption('oge');
    assert(await el('a[href="./oge25.html"]').isVisible());
    await el('#exam').selectOption('profile');
    assert(await el('a[href="./first-move.html"]').isVisible());
    await open('/novinki/');
    await press('[data-tag="и"]');
    const links = await el('.card:visible').evaluateAll(nodes=>nodes.map(n=>n.pathname));
    assert.equal(links.length,4);
    assert.equal(new Set(links).size,4);
    for (const link of links) assert(fs.existsSync(path.join(root,link)));
    await fits();
    if (width===1280) await page.evaluate(()=>window.scrollTo(0,320));
    await capture('news');
    await el('#controls input').fill('Тьюринга');
    assert.equal(await el('.card:visible').count(),1);
    await press('#reset');
    for (const file of ['profile-notebook','profile-19']) {
      assert(await el('.card[href="/books/ege/'+file+'.html"]').isVisible());
    }
    offlineModule=true;
    await open('/#laboratoriya');
    assert(await el('.picker-more a[href="/widgets/#daily"]').isVisible());
    offlineModule=false;
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}}));
    await open('/widgets/#warmup');
    await answer(1);
    assert(await el('#warm-next').isVisible());
    assert.match(await el('#daily-streak').innerText(),/недоступна/);
    assert.deepEqual(errors,[]);
    console.log(width+'px: six questions, answers, retries, calendar, storage off, routes and news passed');
  } finally {
    await ctx.close();
  }
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const width of [320,1280,360,768]) await check(browser,width);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
