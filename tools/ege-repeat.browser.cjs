'use strict';
// Synthetic students. Serve repository files only, with no live site requests.
// LOCAL_CHROMIUM is optional when the Playwright browser is already installed.
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='https://mathexam.space';
const mixed=level=>origin+'/books/ege/repeat/?level='+level;
const lesson=level=>level==='base'?'/ege-baza/#map':'/ege-profil/#course-catalog';
async function local(route) {
  const u=new URL(route.request().url());
  if (u.origin!==origin || route.request().method()!=='GET') return route.abort();
  let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
  if (u.pathname.endsWith('/')) file=path.join(file,'index.html');
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({status:404});
  return route.fulfill({path:file});
}
const click=(p,id)=>p.locator('[data-do="'+id+'"]').first().click();
const state=p=>p.evaluate(()=>JSON.parse(localStorage.getItem(MERepeatSchedule.key(document.body.dataset.level))));
const entry='a[data-mixed]';
async function pick(p,level,n) {
  await p.goto(mixed(level));
  await p.evaluate(([l,n])=>{
    const s=MERepeatSchedule.fresh(l);
    MERepeatSession.begin(s,MERepeatSchedule.day(),[{n,help:true}],l==='base'?'all':'two');
    localStorage.setItem(MERepeatSchedule.key(l),JSON.stringify(s));
  },[level,n]);
  await p.reload();
  assert.equal((await state(p)).active.items[0].n,n);
  assert.equal(await p.locator('.explain,.tip,.rubric,#panel .kicker').count(),0);
}
async function visible(p,selector){
  const node=p.locator(selector);
  await node.first().waitFor();
  assert.equal(await node.count(),1,selector);
  const rect=await node.boundingBox();
  assert.ok(rect && rect.y>=-1 && rect.y+rect.height<=p.viewportSize().height+1,selector+' outside viewport');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
test('catalogues, shared PDF/QR entry, calendar, guided work and written comparison',async t=>{
  const browser=await chromium.launch({executablePath:process.env.LOCAL_CHROMIUM || process.env.CHROMIUM_EXECUTABLE_PATH});
  t.after(()=>browser.close());
  for(const width of [320,1280]) {
    const ctx=await browser.newContext({viewport:{width,height:800},locale:'ru-RU',timezoneId:'Asia/Novosibirsk',reducedMotion:'reduce'});
    await ctx.route('**/*',local);
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(8000);
    await p.clock.setFixedTime(new Date('2026-12-31T16:59:00Z'));
    const round=origin+'/trainers/rounding-stepwise.html?place=';
    const toggle='button[aria-controls="reader-levels"]';
    for (const place of [1,2]) {
      await p.goto(round+place);
      await visible(p,toggle);
      assert.equal(await p.locator('.reader-routes').count(),1);
      assert.equal(await p.locator('[data-oge-book-entry]').count(),1);
      await p.locator(toggle).press('Enter');
      for(const l of ['base','profile']) await visible(p,'.reader-routes a[href="'+lesson(l)+'"]');
      await p.keyboard.press('Escape');
      assert.equal(await p.locator(toggle).getAttribute('aria-expanded'),'false');
      assert.ok(await p.evaluate(()=>document.querySelector('main').compareDocumentPosition(
        document.querySelector('.reader-routes')) & Node.DOCUMENT_POSITION_FOLLOWING));
      await p.goto(round+place,{referer:origin+'/books/ege/base.html'});
      assert.equal(await p.locator(toggle+',[data-oge-book-entry]').count(),0);
      await visible(p,'.reader-routes summary');
      await p.goto(round+place,{referer:origin+'/oge/'});
      assert.equal(await p.locator(toggle+ ',.reader-routes:visible').count(),0);
      await p.goto(round+place+'&board=1');
      assert.equal(await p.locator(toggle+ ',.reader-routes:visible').count(),0);
    }
    await p.goto(origin+'/ege-baza/');
    await p.locator('[data-nav="map"]').click();
    await visible(p,entry);
    await p.locator(entry).click();
    await p.waitForURL(mixed('base'));
    await pick(p,'base',3);
    await p.fill('#plan','Проверю цену деления');
    await p.click('#catalog');
    await visible(p,entry);
    assert.match(await p.locator(entry).innerText(),/Продолжить/);
    await p.locator(entry).click();
    assert.equal(await p.inputValue('#plan'),'Проверю цену деления');
    await click(p,'guide');
    await p.fill('#answer','10');await p.click('#check');
    assert.match(await p.locator('#feedback').innerText(),/промежут/);
    await click(p,'hint');assert.match(await p.locator('.tip').innerText(),/40.*50/);
    await p.reload();
    assert.equal(await p.inputValue('#answer'),'10');
    for (const v of ['5','3','150']) {
      await p.fill('#answer',v);await p.click('#check');
      if(v!=='150') await click(p,'step');
    }
    const r=(await state(p)).by[3];
    assert.equal(r.result,'guided');assert.equal(r.solo,0);assert.equal(r.due,r.day+1);
    await p.locator('.repair > summary').first().click();
    await p.fill('.retry input','5');await p.click('.retry button');
    assert.deepEqual((await state(p)).by[3],r);
    await click(p,'home');await p.locator('details:has([data-do=end]) > summary').click();await click(p,'end');
    assert.equal((await state(p)).last.length,1);
    await p.clock.setFixedTime(new Date('2026-12-31T17:01:00Z'));
    await p.goto(origin+lesson('base'));
    assert.match(await p.locator(entry).innerText(),/Пора повторить/);
    await p.locator(entry).click();await click(p,'start');
    const next=(await state(p)).active.items[0];
    assert.ok(next.n===3 && next.index===1 && !next.known);
    await p.goto(origin+lesson('profile'));await visible(p,entry);
    await pick(p,'profile',15);
    await p.check('#paper');await p.fill('#answer','(5/3;2) ∪ (2;3]');await p.click('#check');
    await p.locator('[data-tick]').first().check();await p.reload();
    await click(p,'verified');assert.equal((await state(p)).by[15],undefined);
    await click(p,'gap');
    const gap=(await state(p)).by[15];
    assert.equal(gap.solo,0);assert.equal(gap.result,'gap');
    assert.equal(gap.due,gap.day+1);assert.equal(gap.trouble.missing[0],false);
    assert.deepEqual(errors,[]);
    await ctx.close();
  }
});
