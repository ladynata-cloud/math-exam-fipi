'use strict';
// The public entry points must work with the static site alone, including
// keyboard navigation on a narrow screen. Don't contact external services.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const arithmetic = '/trainers/oge-basics/';
const division = arithmetic + 'multiplication-division/';
const pathPage = division + 'division-path.html';
const practice = '/trainers/long-division-claude.html';

async function exercise(browser, width, javaScriptEnabled) {
  const context = await browser.newContext({javaScriptEnabled, viewport:{width,height:760},
    reducedMotion:'reduce', serviceWorkers:'block'});
  await context.route('**/*', route => {
    const u = new URL(route.request().url());
    const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/')?'index.html':''));
    if (u.origin !== origin || !file.startsWith(root+path.sep) || !fs.existsSync(file) ||
        !fs.statSync(file).isFile()) return route.abort();
    return route.fulfill({path:file});
  });
  try {
    const p = await context.newPage(), errors = [];
    p.setDefaultTimeout(6000);
    p.on('pageerror', error => errors.push(error.message));
    async function open(url) {
      await p.goto(origin + url);
      const metrics = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      assert(metrics[0] <= metrics[1] + 1, url + ' overflow ' + metrics);
      assert.doesNotMatch(await p.locator('body').innerText(),/тренаж[её]р Клода/i);
    }
    async function follow(link, target) {
      assert.equal(await link.count(),1, target);
      assert(await link.isVisible(), target);
      await link.focus();
      await link.press('Enter');
      await p.waitForURL(origin + target, {waitUntil:'load'});
      assert.equal(p.url(),origin + target);
    }
    for (const url of ['/topics/','/foundations/']) {
      await open(url);
      const nav = p.locator('header nav').first();
      const expanded = javaScriptEnabled && url==='/topics/';
      if (expanded) await nav.locator('details.mx-hub-more').waitFor({state:'attached'});
      const toggle = p.getByRole('button',{name:'Разделы',exact:true});
      if (expanded && await toggle.isVisible()) await toggle.press('Enter');
      if (expanded) await nav.locator('summary').press('Enter');
      for (const [name,href] of [['По учебнику','/courses/'], ['По теме','/topics/'], [expanded?'Экзамены':'ОГЭ и ЕГЭ','/#ekzameny']]) {
        const link = nav.getByRole('link',{name,exact:true});
        assert.equal(await link.count(),1,url+name);
        assert(await link.isVisible(),url+name);
        assert.equal(await link.getAttribute('href'),href);
      }
      for(const href of ['/trainers/oge-course/','/lessons/'])
        assert(await p.locator('a[href="'+href+'"]:visible').count(),url+href);
    }
    for (const href of ['/okruglenie-trener.html','/trainers/inequalities-workshop-ege18.html']) {
      await open('/topics/');
      await follow(p.locator('#topic-practice + ul a[href="'+href+'"]'),href);
      assert(await p.locator('h1:visible').count(),href);
    }
    await open('/topics/');
    await follow(p.locator('.topic-actions').getByRole('link',{name:'Повторить основы',exact:true}),'/foundations/');
    await follow(p.locator('#division-learning a[href="'+pathPage+'"]'),pathPage);
    for (const url of [arithmetic+'arithmetic-route.html',division,division+'division-course.html']){
      await open(url);
      const entry = p.locator('a[href$="division-path.html"]:visible').first();
      await follow(entry,pathPage);
    }
    await open(pathPage);
    await follow(p.locator('.path-hero a[href="#other-trainers"]'),pathPage+'#other-trainers');
    await follow(p.getByRole('link',{name:'Делить с таблицей кратных →',exact:true}),practice);
    await open(practice);
    assert.match(await p.locator('h1').innerText(),/выбор цифры частного/);
    if (!javaScriptEnabled) {
      assert.equal(await p.locator('.grid').isVisible(),false);
      await follow(p.locator('noscript a[href="/topics/delenie-ugolkom/"]'),'/topics/delenie-ugolkom/');
    }
    await open('/topics/delenie-ugolkom/');
    await follow(p.locator('a[href="'+practice+'"]').first(),practice);
    assert.deepEqual(errors,[]);
    console.log('SCHOOL_BASICS_ENTRY_OK',width,javaScriptEnabled);
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch();
  try{
    for (const width of [320,390,820,1280]) for(const js of [false,true])
      await exercise(browser,width,js);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
