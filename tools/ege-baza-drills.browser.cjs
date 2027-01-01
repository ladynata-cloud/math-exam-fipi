const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const home=(process.argv[2]||'http://127.0.0.1:3777')+'/ege-baza/';
const shots=process.env.ENTRY_SHOTS;
(async()=>{
 const {families,exercise}=await import('../ege-baza/drills/bank.mjs');
 const browser=await chromium.launch();
 try {
  const p=await browser.newPage({viewport:{width:390,height:700},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  const el=s=>p.locator('.base-drill '+s);
  const shot=name=>shots&&p.screenshot({path:shots+'/'+name+'.png'});
  const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
  const state=()=>p.evaluate(()=>window.EgeProgress.read());
  const fill=async value=>{await el('form input').fill(String(value));await el('form input').press('Enter');};
  const load=async hash=>{
    await p.goto(home+hash);
    await el('form input').waitFor();
    await fit();
  };
  await p.goto(home);
  for(const dest of ['base.html','base-20.html']) {
    const link=p.locator('.base-book-links a[href="/books/ege/'+dest+'"]');
    await link.waitFor({state:'visible'});
    assert(await link.isVisible());
  }
  await fit();
  await p.locator('[type=search]').first().fill('счётчика');
  await p.locator('.topic-fold a[href="#drill-meter-0"]').click();
  await el('form input').waitFor();
  await fill('12,');
  assert.deepEqual(await state(),{});
  await el('[data-sheet]').click();
  await p.locator('dialog.kim-sheet').waitFor();
  await p.keyboard.press('Escape');
  await fill(561);
  assert.equal((await state())['drill-meter-0'].status,'solved_independent');
  await p.goto(home+'#map');
  await p.locator('a.resume-course[href="#drill-meter-0"]').waitFor();
  await load('#drill-meter-0');
  await fill('222');
  assert.equal((await state())['drill-meter-0'].status,'needs_review');
  await p.reload();
  await el('form input').waitFor();
  await fill('561');
  assert.equal((await state())['drill-meter-0'].status,'solved_with_hint');
  assert.match(await el('[role=status] strong').innerText(),/после исправления/);
  assert.equal((await state())['drill-meter-0'].usedHint,false);
  await p.goto(home+'#progress');
  await p.locator('.base-history').waitFor();
  await load('#drill-sines-0');
  assert.equal(await p.locator('header [data-nav=progress]').getAttribute('aria-current'),null);
  assert.equal(await p.locator('header [data-nav=map]').getAttribute('aria-current'),'page');
  assert.equal(await p.locator('[data-nav=foundation]').first().getAttribute('href'),'#foundation?pos=12');
  for (const key of Object.keys(families)) {
   for (let i=0;i<3;i++) {
    const id='drill-'+key+'-'+i, t=exercise(key,i);
    await p.setViewportSize({width:[390,320,1280][i],height:700});
    await load('#'+id);
    if(i===0)await shot(key);
    await fill(1234);
    await el('[data-verdict=mismatch]').waitFor();
    await fit();
    await el('[data-tip]').click();
    await el('.drill-tip').waitFor();
    if(i===0)await shot(key+'-help');
    await fit();
    const text=await el('.drill-tip').innerText();
    assert.ok(text.length&&!/undefined|NaN/.test(text));
    if (key==='meter' && !i) {
     const input=el('form input'), status=el('[role=status]');
     const original=await el('.drill-tip').innerText();
     await el('.drill-tip').evaluate(node=>{node.textContent='Длинная проверочная подпись '+node.textContent.repeat(3);});
     await fit();
     assert.equal(await input.inputValue(),'1234');
     assert.equal(await status.getAttribute('data-verdict'),'mismatch');
     await el('.drill-tip').evaluate((node,text)=>node.textContent=text,original);
    }
    if (key==='train' && !i) {
     await el('[type=range]').press('End');
     await p.reload();
     await el('form input').waitFor();
    }
    await fill(String(t.answer).replace('.',','));
    await el('[data-verdict=correct]').waitFor();
    await fit();
    assert.equal((await state())[id].status,'solved_with_hint',id);
   }
  }
  const before=await state();
  await load('?mode=class#drill-quadrant-1');
  for (const digit of ['−','0',',','5'])await el('[data-digit="'+digit+'"]').click();
  await el('form [type=submit]').click();
  await el('[data-verdict=correct]').waitFor();
  await load('?mode=class#drill-meter-0');
  await fill(91);
  await el('[data-digit="5"]').click();await el('[data-digit="6"]').click();await el('[data-digit="1"]').click();
  await el('form [type=submit]').click();
  await el('[data-verdict=correct]').waitFor();
  await el('[data-share]').click();
  assert.match(await p.locator('dialog a').innerText(),/mode=class#drill-meter-0$/);
  await p.goto(home);
  assert.deepEqual(await state(),before);
  assert.deepEqual(errors,[]);
  console.log('69 additional tasks at 320, 390 and 1280 px, retry, reference, hints, QR and class isolation OK');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
