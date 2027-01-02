'use strict';
// node tools/home-choices.browser.cjs [site root] — local files only.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..')), origin = 'https://mathexam.space';
const grades = ['5','6','7','8','9','10-11'];
const parents = [['/lessons/diagnostika/#goals','#goals'], ['/lessons/#formats','#formats-title']];

async function check(browser, width, height) {
  const touch = width <= 760, errors = [];
  const p = await browser.newPage({viewport:{width,height}, hasTouch:touch, isMobile:touch,
    reducedMotion:'reduce', serviceWorkers:'block'});
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errors.push(e.message));
  let block = false, requests = 0, delayedSearch, delayedProfile;
  await p.context().route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin !== origin || route.request().method() !== 'GET') return route.abort();
    if (u.pathname === '/assets/oge-home-topics.js') { requests++; if (block) return route.abort(); }
    if (delayedSearch && u.pathname.endsWith('/book-search.js')) await delayedSearch;
    if (delayedProfile && u.pathname === '/assets/atlas-profile.js') await delayedProfile;
    const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(u.pathname); return route.abort();
    }
    return route.fulfill({path:file});
  });
  const el = s => p.locator(s), summary = part => el('.at-choices details:has(.at-'+part+') > summary');
  const activate = item => touch ? item.tap() : item.press('Enter');
  const focused = item => item.evaluate(e => document.activeElement === e);
  const tab = async (item,key='Tab') => { await p.keyboard.press(key); assert(await focused(item)); };
  const open = async () => { await p.goto(origin+'/'); await el('#home-title').click(); await summary('grades').waitFor(); };
  const hits = async (list,count=1) => assert(await list.evaluateAll((nodes,n) => nodes.length === n &&
    document.documentElement.scrollWidth <= document.documentElement.clientWidth+1 && nodes.every(e => {
      const r = e.getBoundingClientRect();
      return r.height >= 44 && r.width >= 44 && e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),count), width+'px '+list);
  try {
    await open();
    await hits(el('.at-choices summary'),3);
    if (width === 390) {
      // Mobile Chromium can widen both innerWidth and scrollWidth to fit a long label.
      // Compare to the requested device width and keep all three controls inside their row.
      const face = await p.addStyleTag({content:'.at-choices summary {font-family:"DejaVu Sans",sans-serif}'});
      for (const w of [320,369,370,374,375,390,414,419,420]) {
        await p.setViewportSize({width:w,height});
        await hits(el('.at-choices summary'),3);
        const metrics = await el('.at-choices').evaluate(menu=>{
          const row = menu.getBoundingClientRect();
          const items = Array.from(menu.querySelectorAll('summary'),e=>e.getBoundingClientRect());
          return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,
            fits:items.every(r=>r.left>=row.left-1 && r.right<=row.right+1)};
        });
        assert(metrics.viewport<=w+1 && metrics.scroll<=w+1 && metrics.fits,w+'px '+JSON.stringify(metrics));
      }
      await face.evaluate(el=>el.remove());
      await p.setViewportSize({width,height});
    }
    if (touch) {
      const menu = el('.atlas-header .mx-menu-toggle');
      await hits(el('.atlas-header a[href="/trainers/"],.atlas-header .mx-menu-toggle'),2);
      await menu.tap();
      await hits(el('.atlas-header a[href="/pedagogam/"],.atlas-header a[href="/lessons/"]'),2);
      await p.keyboard.press('Escape');
      assert(await focused(menu) && await menu.getAttribute('aria-expanded') === 'false');
    }
    if (width === 320 || width === 1280) {
      // Type a query, then choose another action before the book index is ready.
      let hold;
      delayedSearch = new Promise(resolve => { hold=resolve; });
      await el('.mx-lab-heading a').click();
      const query = el('#mx-school-query');
      await query.fill('ОГЭ №15');
      const pending = p.waitForRequest(r => new URL(r.url()).pathname.endsWith('/book-search.js'));
      await query.press('Enter');
      await pending;
      await el('#home-title').click();
      await summary('family').waitFor();
      await summary('family').press('Enter');
      const diagnostic = el('.at-family a').first();
      await tab(diagnostic);
      hold();
      const match=el('#mx-school-answer a[href="/trainers/oge-task15-triangles.html"]');
      await match.waitFor({state:'attached'});
      assert(!await match.isVisible(),'Late search shifted the exercise');
      assert(await focused(diagnostic) && await diagnostic.isVisible(),'Late search stole focus');
      await p.keyboard.press('Escape');
      await el('.mx-lab-heading a').click();
      await query.focus();
      await match.waitFor();
      await open();
    }
    if (width === 390 || width === 1280) {
      await el('.mx-lab-heading a').click();
      // The initial tangent is usable before the rest of the exam loads.
      let release;
      delayedProfile = new Promise(resolve => { release=resolve; });
      await activate(el('#atlas-tab-10-11'));
      const slider = el('#atlas-part-10-11 input[type=range]');
      await slider.focus();
      assert(await focused(slider));
      release();
      await el('#atlas-part-10-11 .ap-picker').waitFor();
      assert(await focused(slider),'Loading the exam moved keyboard focus off the slider');
      await p.keyboard.press('Home');
      assert.match(await el('.ap-work svg[role=img]').getAttribute('aria-label'),/касательная/);
      await activate(el('#atlas-tab-5-6'));
      await el('#home-title').click();
    }
    const links = el('.at-grades a');
    await summary('grades').press('Enter');
    await hits(links,6);
    assert.deepEqual(await links.evaluateAll(a => a.map(x => x.getAttribute('href'))), grades.map(g => '/courses/#class-'+g));
    for (const link of await links.all()) await tab(link);
    await p.keyboard.press('Escape');
    assert(await focused(summary('grades')) && !await links.first().isVisible());
    if (width === 390) for (const [i,g] of grades.entries()) {
      await summary('grades').tap();
      await links.nth(i).tap();
      await p.waitForURL(origin+'/courses/#class-'+g);
      assert.equal((await el('.mx-grade [aria-pressed=true]').innerText()).replace(/\D+/g,'-'),g);
      await open();
    }
    for (const [href,heading] of parents) {
      await activate(summary('family'));
      const link = el('.at-family a[href="'+href+'"]');
      await hits(link); await activate(link);
      await p.waitForURL(origin+href);
      await p.waitForFunction(selector => {
        const h = document.querySelector(selector), r = h?.getBoundingClientRect();
        return r && r.top >= -1 && r.bottom <= innerHeight && h.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }, heading);
      await open();
    }
    await activate(summary('family'));
    await hits(el('.at-family a'),2);
    await el('.at-family p').click();
    await p.keyboard.press('Escape');
    assert(await focused(summary('family')) && !await el('.at-family').isVisible());
    await activate(summary('family'));
    assert.equal(requests,0);
    if (!touch) await tab(summary('numbers'),'Shift+Tab');
    await activate(summary('numbers'));
    const numbers = el('.at-numbers a'), fifteen = el('.at-numbers a[href="/trainers/oge-task15-triangles.html"]');
    await fifteen.waitFor();
    assert.equal(requests,1);
    assert(!await el('.at-family').isVisible());
    await hits(numbers,21);
    const expected = await p.evaluate(html => Array.from(new DOMParser().parseFromString(html,'text/html')
      .querySelectorAll('[data-oge-topic]'), a => a.getAttribute('href')), fs.readFileSync(path.join(root,'oge/index.html'),'utf8'));
    assert(expected.length === 25 && expected.slice(0,5).every(href => href === expected[0]));
    assert.deepEqual(await numbers.evaluateAll(a => a.map(x => [x.innerText.match(/\d+/g).join('-'),x.getAttribute('href')])),
      expected.slice(4).map((href,i) => [i ? String(i+5) : '1-5',href]));
    await activate(fifteen);
    await p.waitForURL(origin+'/trainers/oge-task15-triangles.html');
    assert.match(await p.title(),/15/);
    if (width === 320) {
      block = true;
      await open();
      const initial = await el('.at-numbers').textContent();
      await activate(summary('numbers'));
      await p.waitForFunction(before => document.querySelector('.at-numbers').textContent !== before, initial);
      assert.equal(requests,2);
      assert.equal(await numbers.count(),0);
      const fallback = el('.at-choices a[href="/oge/#all-topics"]');
      await hits(fallback); await fallback.tap();
      await p.waitForURL(origin+'/oge/#all-topics');
      await el('#all-topics [data-oge-topic="15"]').waitFor();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS home choices',width,height);
  } finally { await p.close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try { for (const size of [[303,640],[320,640],[390,844],[1280,850]]) await check(browser,...size); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
