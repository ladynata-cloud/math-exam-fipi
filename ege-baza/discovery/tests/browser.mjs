import assert from 'node:assert/strict';
import {mkdirSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {canonical, legacy} from '../catalog.mjs';

export async function testBrowser(chromium, lessons, positions) {
  const origin = process.env.BASE_URL || 'https://mathexam.space';
  const root = fileURLToPath(new URL('../../../',import.meta.url));
  const captures = process.env.DISCOVERY_SHOTS;
  if (captures) mkdirSync(captures,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const p = await browser.newPage({viewport:{width:390,height:700},hasTouch:true});
    p.setDefaultTimeout(5500);
    const errors = [];
    if (!process.env.BASE_URL) {
      await p.route('**/*',route => {
        const url = new URL(route.request().url());
        const file = path.resolve(root,'.'+url.pathname,url.pathname.endsWith('/') ? 'index.html' : '');
        if (url.origin !== origin || !file.startsWith(root) || !existsSync(file)) {
          errors.push('Unexpected request '+url);
          return route.abort();
        }
        return route.fulfill({path:file});
      });
    }
    p.on('pageerror',e=>errors.push(e.message));
    const act = name=>p.locator('[data-action="'+name+'"]');
    const screen = label=>captures && p.screenshot({path:captures+'/'+label+'.png',fullPage:true});
    const fit = async label=>{
      assert(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),label);
      assert.equal(await p.locator('input[type=text],input[type=number]').count(),0);
    };
    for (const n of positions) {
      const lesson = lessons[n], url = origin+'/ege-baza/discovery/'+n+'/';
      const row = ()=>p.evaluate(pos=>window.EgeProgress.read()['discovery-'+pos],n);
      assert.equal((await p.goto(url)).status(),200);
      await act('step-0').waitFor();
      assert.equal(await p.locator('.options button').count(),4);
      await fit(n+' hook');
      await screen(n+'-hook');
      const wrong = lesson.bets.findIndex(s=>s!==lesson.answer);
      await act('bet-'+wrong).tap();
      assert.equal((await row()).attemptsCount,0);
      assert.equal((await row()).hookCaught,true);
      await act('lab').tap();
      await fit(n+' lab');
      await screen(n+'-lab');
      const slider = p.locator('#value');
      await slider.press('Home');
      const start = await p.locator('.readout').innerText();
      await slider.press('End');
      const end = await p.locator('.readout').innerText();
      assert.notEqual(start,end,n+' lab did not update');
      if (n === 11) await slider.press('ArrowLeft');
      if (n === 15) await slider.fill('160');
      if (n === 21) await slider.fill('10');
      if (n === 1) await slider.fill('6');
      if (n === 7) await slider.fill('7');
      if (n === 5) await slider.fill('18');
      if (n === 13) await slider.fill('1');
      if (n === 17) await slider.fill('5');
      if (n === 20) await slider.fill('15');
      await screen(n+'-reveal');
      if (n===12) {
        await act('scale-3').tap();
        assert.match(await p.locator('.readout').innerText(),/9/);
        await screen('12-third');
        await act('step-0').tap();
        await act('bet-0').tap();
        await act('lab').tap();
        assert.ok(await act('scale-2').evaluate(btn=>btn.classList.contains('active')));
      }
      await act('solve').tap();
      await act('submit').click();
      await p.keyboard.type('12,');
      await p.keyboard.press('Enter');
      assert.equal((await row()).attemptsCount,0);
      for (let i=0;i<3;i++) await p.keyboard.press('Backspace');
      await act('ref').tap();
      assert.ok(await p.locator('.ks-summary').isVisible());
      assert.match(await p.locator('.ks-summary').innerText(),new RegExp('№'+n));
      await p.keyboard.press('Escape');
      assert((await row()).usedRefSheet);
      for (const [i,t] of lesson.tasks.entries()) {
        if (i>0) await act('another').tap();
        const trap = Object.keys(t.traps)[0];
        await p.keyboard.type(trap);
        await p.keyboard.press('Enter');
        assert.equal((await row()).status,'needs_review',n+' trap '+trap);
        assert.equal(await p.locator('.feedback').innerText(), t.traps[trap]);
        await p.keyboard.type('931');
        await p.keyboard.press('Enter');
        assert.equal(await p.locator('.feedback').innerText(), t.reverseCheck(931));
        if (i>0) {
          await act('hint').tap();
          assert.equal(await p.locator('.tip').innerText(),t.hint);
        }
        if (n===15 && i===1) {
          // A long label and reversed named parameters must not wipe the
          // example, input, selected hint, feedback or assistance flags.
          const swap = async translated=>p.evaluate(async on=>{
            const {setCopy} = await import('/ege-baza/discovery/lesson.mjs');
            setCopy(document.querySelector('main'), on ? {
              variant:({number,total})=>'Всего '+total+' упражнения, сейчас номер '+number,
              actions:{submit:'Проверить введённый ответ ещё раз'},
              task:({question})=>'Уточнённое условие. '+question
            } : {});
          },translated);
          const prev = await row();
          await swap(true);
          await fit('translation');
          assert.match(await act('submit').innerText(), /ещё раз/);
          assert.equal(await p.locator('output').innerText(),'931');
          assert.equal(await p.locator('.tip').innerText(),t.hint);
          assert.equal(await p.locator('.feedback').innerText(),t.reverseCheck(931));
          await swap(false);
          assert.deepEqual(await row(),prev);
          await p.goto(url+'?resume=1');
          await act('submit').waitFor();
          assert.equal(await p.locator('output').innerText(),'931');
          assert.equal(await p.locator('.tip').innerText(),t.hint);
          assert.equal(await p.locator('.feedback').innerText(),t.reverseCheck(931));
        }
        await fit(n+' practice '+i);
        if (i===1) await screen(n+'-practice');
        await p.keyboard.type(String(t.answer).replace('.',','));
        await p.keyboard.press('Enter');
        assert.equal((await row()).status,i?'solved_with_hint':'solved_independent',n+' answer '+t.answer);
        assert.equal((await row()).attemptsCount,3*(i+1));
      }
      await act('share').tap();
      await fit(n+' share');
      assert.equal(await p.locator('.classroom svg').count(),1);
      assert.equal(await p.locator('.classroom a').getAttribute('href'),canonical(n)+'?mode=class');
      assert.equal(await p.locator('article a[href*="#lesson="]').getAttribute('href'),legacy(n));
      const before = await row();
      await p.goto(url+'?challenge=1');
      await act('bet-0').click();
      assert.equal(await p.locator('nav').count(),0);
      await slider.waitFor();
      await fit(n+' challenge');
      if (n===12) await screen('12-challenge');
      await p.goto(url+'?mode=class');
      await act('step-1').tap();
      assert.equal(await p.locator('nav button').count(),2);
      await slider.waitFor();
      assert.equal(await row(),undefined);
      assert.deepEqual(await p.evaluate(pos=>JSON.parse(localStorage.getItem(EgeProgress.key))['discovery-'+pos],n),before);
      await p.goto(url);
      await act('step-0').waitFor();
      assert.equal((await row()).status,'solved_with_hint');
      for(const width of [320,360,768,1280]) {
        await p.setViewportSize({width,height:866});
        await fit(n+' hook '+width);
        await act('step-1').click();
        await fit(n+' lab '+width);
        await act('step-0').click();
      }
      await p.setViewportSize({width:390,height:700});
    }
    await p.goto(origin+'/ege-baza/discovery/1/?preset=%3Cscript%3E');
    await act('step-2').click();
    await act('digit-0').tap();
    await act('digit-9').tap();
    await act('submit').tap();
    assert.ok(await act('share').isVisible());
    await p.goto(origin+'/ege-baza/discovery/1/?resume=1');
    await act('share').waitFor();
    assert.equal(await p.locator('output').innerText(),'10');
    assert.deepEqual(errors,[]);
    console.log('Browser verified 15 models, 45 attempts/hints, challenge, projector and mobile widths');
  } finally { await browser.close(); }
}
