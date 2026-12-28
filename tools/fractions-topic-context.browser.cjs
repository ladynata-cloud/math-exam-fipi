// Exercise the actual home page, check, strip lesson and both book editions offline.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname,'..');
const origin = 'https://mathexam.space';
const exercise = '/trainers/oge-basics/fraction-common-denominator.html';
const strips = exercise + '?start=strips';
const check = '/route/fractions/';
const panels = ['nav.oge-wayfinding','[data-oge-reader-path]','[data-oge-school]'];

async function run(browser,width,legacy) {
  const ctx = await browser.newContext({viewport:{width,height:640},reducedMotion:'reduce',serviceWorkers:'block'});
  if (legacy) await ctx.addInitScript(() => Object.defineProperty(window,'navigation',{value:undefined,configurable:true}));
  await ctx.route('**/*',route => {
    const url = new URL(route.request().url());
    const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if (url.origin !== origin || !file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
    return route.fulfill({path:file});
  });
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror',error => errors.push(String(error)));
  const one = s => page.locator(s);
  const back = one('#mx-school-return nav > a[href^="/"]');
  const solo = one('#mx-school-return a[href="#practice"]');
  const navigator = one('#maxexam-public-assistant .launcher');
  async function minimal(parent) {
    await one('#fs-entry input').first().waitFor();
    await page.waitForLoadState('load');
    await back.waitFor();
    assert.equal(await back.getAttribute('href'),parent);
    for (const s of panels) assert.equal(await one(s).isVisible(),false,s+' should be hidden from the topic');
    assert.equal(await one('#mathexam-home-navigation a').isVisible(),true);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1));
    const action = await one('#fs-entry form button').boundingBox();
    assert(action && action.y>=0 && action.y+action.height <= 640,'Submit must fit the first screen');
    const home = await one('#mathexam-home-navigation a').boundingBox();
    const launcher = await navigator.boundingBox();
    const shortcut = await solo.boundingBox();
    for (const target of [home,shortcut,action]) {
      assert(launcher && target && (launcher.y+launcher.height <= target.y || launcher.x >= target.x+target.width ||
        launcher.y >= target.y+target.height || launcher.x+launcher.width <= target.x),'Navigator must not cover a control');
    }
  }
  try {
    await page.goto(origin+'/');
    await one('a.picker-card[href="#drobi"]').click();
    const entry = one('#drobi a[href="'+strips+'"]');
    await entry.click();
    await page.waitForURL(origin+strips);
    await minimal('/#drobi');
    await one('#fs-parts').fill('12');
    await navigator.click();
    await one('#maxexam-public-panel').waitFor();
    await page.keyboard.press('Escape');
    await one('#maxexam-public-panel').waitFor({state:'hidden'});
    await solo.press('Enter');
    await one('#fs-top').waitFor();
    await one('#fs-top').fill('5');
    await page.reload();
    assert.equal(await one('#fs-top').inputValue(),'5');
    assert.equal(await back.getAttribute('href'),'/#drobi');
    assert.equal(await solo.count(),0);
    await one('#fs-entry .fs-intro').click();
    assert.equal(await one('#fs-parts').inputValue(),'12');
    await solo.click();
    assert.equal(await one('#fs-top').inputValue(),'5');
    await one('#fs-bottom').fill('6');
    await one('#fs-bottom').press('Enter');
    await one('#fs-entry .fs-next').waitFor();
    await back.click();
    await page.waitForURL(origin+'/#drobi');
    await entry.waitFor();

    await one('#drobi a[href="'+check+'"]').first().click();
    await page.waitForURL(origin+check);
    await page.waitForLoadState('load');
    await one('#mathexam-home-navigation a[href="/#drobi"]').waitFor();
    assert.equal(await back.count(),0,'The short check already has a return to fractions');
    await one('#guide').click();
    await one('#work input').fill('12');
    await one('#more summary').click();
    await one('#more a[href="'+strips+'"]').click();
    await page.waitForURL(origin+strips);
    await minimal(check);
    await page.reload();
    await minimal(check);
    await back.press('Enter');
    await page.waitForURL(origin+check);
    assert.equal(await one('#work input').inputValue(),'12');
    assert.match(await one('#work h2').innerText(),/общий знаменатель/);

    await page.goto(origin+'/trainers/');
    const group = one('#chips button[data-filter="Числа и дроби"]');
    await group.click();
    await one('#chisla a[href$="fraction-common-denominator.html?start=strips"]').click();
    await page.waitForURL(origin+strips);
    await minimal('/trainers/');
    await back.click();
    await page.waitForURL(origin+'/trainers/');
    if (!legacy) await one('#chips button.active[data-filter="Числа и дроби"]').waitFor();

    const plan = '/#learning-journey';
    await page.goto(origin+plan);
    await one('#sj-goal').selectOption('school');
    await one('#sj-topic').selectOption('fractions');
    const primary = one('#sj-resources a').first();
    assert.equal(await primary.getAttribute('href'),strips);
    await primary.click();
    await page.waitForURL(origin+strips);
    await minimal(plan);
    await page.reload();
    await minimal(plan);
    assert.match(await back.innerText(),/К плану занятий/);
    await back.click();
    await page.waitForURL(origin+plan);
    await one('#sj-goal').waitFor();
    assert.equal(await one('#sj-goal').inputValue(),'school');
    assert.equal(await one('#sj-topic').inputValue(),'fractions');
    await one('#sj-goal').selectOption('oge');
    assert.equal(await primary.getAttribute('href'),'/oge/skills/?topic=n6');

    for (const variant of [strips, exercise, exercise+'?edition=79']) {
      await page.goto(origin+variant);
      for (const s of panels) await one(s).waitFor();
      assert.equal(await solo.count(),0);
      const url = await one('[data-oge-school] a.go').getAttribute('href');
      assert.equal(new URL(url,origin).searchParams.get('edition'),variant.endsWith('79')?'79':'75');
    }
    // A failed optional stylesheet must leave the original exercise usable.
    await page.route('**/fraction-strips.css*',route=>route.abort());
    await page.goto(origin+'/#drobi');
    await entry.click();
    await page.waitForURL(origin+strips);
    await page.waitForLoadState('load');
    for (const s of panels) await one(s).waitFor();
    assert.equal(await one('#fs-entry').count(),0);
    assert.equal(await solo.count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS fractions topic, practice, check draft, catalogue, plan, direct and book links',width,legacy?'without Navigation API':'with Navigation API');
  } finally { await ctx.close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM_PATH});
  try {
    for (const width of [320,390,1280]) await run(browser,width,width===390);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err); process.exitCode=1;});
