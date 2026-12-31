'use strict';
// Serve the repository root at PROFILE_BASE. Use a fresh student session per URL.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = new URL(process.env.PROFILE_BASE || 'http://127.0.0.1:8216');
const banks = Object.assign({}, ...['core','geometry','deep','parameters','equations'].map(
  name => require('../ege-profil/rehearsal/' + name + '.js')));

// Keep expectations independent of entry.js. In particular these are displayed
// task numbers, not IDs previously used by the lesson progress store.
const routes = new Map();
function group(prefix, entries) {
  for (const [path, key] of Object.entries(entries)) {
    assert.ok(banks[key], 'Unknown exercise ' + key);
    routes.set(prefix + path, String(key));
  }
}
group('/ege-profil/', {
  'atanasyan-10-11/':'projection', 'atanasyan-10-11/lesson.html':'projection',
  'atanasyan-10-11/voice/':'projection', 'space-methods/':'space',
  'lesson/':1, 'circle/':'trig', 'trigonometry/':'trig', 'planimetry-oral/':17, 'review.html':1,
  'visual-steps/':13, 'visual-steps/first.html':13, 'visual-steps/method.html':13,
  'visual-steps/#14/0':14, 'visual-steps/first.html#17/0':17, 'visual-steps/method.html#19':19
});
group('/ege-profil/azbuka-metodov/', {
  '':'domain', '#random-variables':'random', '#modeling':'opt', '#domain':'domain',
  '#interval-signs':'interval', '#transformations':7, '#space-drawing':'projection',
  '#plane-constructions':'similar', '#written-solution':13, '#coordinate-method':'space',
  '#function-atlas':11, '#parameter-methods':18
});
group('/ege-profil/trainers/', {
  'stereo/':3, 'stereo/trainer.html':3, 'planimetry-t1.html':1, 'planimetry-yashchenko-t1.html':1,
  'pryamougolny-treugolnik-trenazher.html':1, 'vectors-t2.html':2, 'vectors-yashchenko-t2.html':2,
  'probability-t45.html':4, 'probability-t45.html?topic=basic':4, 'probability-t45.html?topic=compound':5,
  'derivative-t8.html':8, 'applied-t910.html':9, 'applied-t910.html?topic=formulas':9,
  'applied-t910.html?topic=text':10, 'functions-t1112.html':11, 'functions-t1112.html?topic=graphs':11,
  'functions-t1112.html?topic=extrema':12, 'model-period.html':'period',
  'trigonometry.html':'trig', 'trigonometry.html?topic=values':'trig', 'trigonometry.html?topic=equations':13,
  'trig-sum-to-product.html':'sum', 'stereo-t14.html':14, 'planimetry-t17.html':17,
  'inequalities.html':15, 'inequalities.html#m7':'log', 'inequalities.html#m8':'rad',
  'interval-method.html':'interval',
  'racionalizaciya-18.html':'rad', 'racionalizaciya-68.html':'rad',
  'finance.html':16, 'numbers-t19.html':19, 'parameters-t18.html':18, 'expert.html':13,
  'parameters-18/':'param', 'parameters-18/intro.html':'param', 'parameters-18/linear.html':'param',
  'parameters-18/workshop.html':18, 'parameters-18/graphic.html':'graphParam',
  'parameters-18/fractional.html':'rationalParam', 'parameters-18/quadratic.html':18,
  'parameters-18/irrational.html':'radicalParam'
});
group('/', {
  'trainers/ege-methods.html':'bound', 'stereo-course/sections/':'section',
  'geometry-course/textbook/':'angle', 'geometry-merzlyak/study/':'similar',
  'trainers/ege-profile/log-inequalities/':'log',
  'trainers/ege-profile/log-inequalities/lesson.html':'rad',
  'trainers/ege-profile/log-inequalities/nested.html':'nested',
  'trainers/ege-profile/inequalities/':15, 'trainers/ege-profile/inequalities/lesson.html':'interval',
  'trainers/ege-profile/inequalities/lesson.html?lesson=fixed-log-1':'log',
  'trainers/ege-profile/inequalities/lesson.html?lesson=variable-log-1':'rad',
  'trainers/ege-profile/inequalities/lesson.html?lesson=repeated-1':'interval',
  'trainers/ege-profile/inequalities/lesson.html?lesson=radical-1':'radical',
  'trainers/ege-profile/yashchenko-lines-1-2.html':1
});

async function check(browser, path, key) {
  const page = await browser.newPage({viewport:{width:360,height:800}, isMobile:true,
    hasTouch:true, locale:'ru-RU', serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
    if (r.status()>=400 && ['script','stylesheet'].includes(r.request().resourceType()))
      errors.push(r.status() + ' ' + new URL(r.url()).pathname);
  });
  const widths = [];
  try {
    // Separately versioned geometry books and courses retain their reviewed HTML.
    // Exercise their launchers on the profile map and the real outbound link.
    const textbook = path.startsWith('/geometry-') || path === '/stereo-course/sections/' ||
      path === '/ege-profil/atanasyan-10-11/voice/';
    const url = new URL(textbook ? '/ege-profil/' : path,base);
    const response = await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:20000});
    assert.ok(response?.ok(), 'HTTP ' + response?.status());
    if (textbook) await page.locator('#practice summary').click();
    const trigger = textbook ? page.locator('#practice details [data-rehearse="'+key+'"]') :
      page.locator('[data-rehearse]:visible').first();
    await trigger.waitFor();
    assert.equal(await trigger.getAttribute('data-rehearse'),key);
    await trigger.scrollIntoViewIfNeeded();
    const start = page.url();
    const rect = await trigger.boundingBox();
    assert.ok(rect && rect.x >= -1 && rect.x + rect.width <= 361, 'Launcher outside narrow viewport');
    const width = () => page.evaluate(() => document.documentElement.scrollWidth);
    widths.push(await width());
    await trigger.click();
    const dialog = page.locator('[data-profile-practice] dialog[open]');
    const prompt = dialog.locator('.prompt');
    await prompt.waitFor({state:'visible'});
    assert.equal(await dialog.locator('select').inputValue(),key);
    assert.equal((await prompt.textContent()).trim(), banks[key](0).prompt);
    widths.push(await width());
    const spill = await dialog.evaluate(d => Math.max(...[d,d.querySelector('main'),d.querySelector('.prompt')]
      .map(e=>e.scrollWidth-e.clientWidth), -d.getBoundingClientRect().left, d.getBoundingClientRect().right-innerWidth));
    await dialog.getByRole('button',{name:textbook ? 'К курсу' : 'К уроку',exact:true}).click();
    await dialog.waitFor({state:'detached'});
    assert.equal(page.url(),start,'Changed course URL on return');
    assert.ok(await trigger.evaluate(b=>document.activeElement===b),'Focus did not return to launcher');
    widths.push(await width());
    if (textbook) {
      await page.locator('#practice details a[href="'+path+'"]').click();
      await page.waitForURL(new URL(path,base).href);
      assert(await page.locator('h1').first().isVisible(),path+' course heading');
      widths.push(await width());
    }
    assert.ok(spill<=1,'Overflow inside practice dialog: '+spill+' px');
    assert.ok(widths.every(n=>n<=361),'Document widths: '+widths.join(', '));
    assert.deepEqual(errors,[]);
  } catch (e) {
    throw new Error([path, e.message, ...errors].join(' · '));
  } finally {
    await page.close();
  }
}

(async()=>{
  const browser = await chromium.launch();
  const queue = [...routes], failures = [];
  try {
    async function worker() {
      while (queue.length) {
        const [path,key] = queue.shift();
        try { await check(browser,path,key); }
        catch (e) { failures.push(path); console.error(e.message); }
      }
    }
    await Promise.all(Array.from({length:3},worker));
  } finally { await browser.close(); }
  const pages = new Set([...routes.keys()].map(path=>new URL(path,base).pathname));
  console.log(`Profile companions · ${routes.size-failures.length}/${routes.size} routes · ${pages.size} pages · 360 px`);
  if (failures.length) process.exitCode = 1;
})().catch(err=>{console.error(err); process.exitCode=1;});
