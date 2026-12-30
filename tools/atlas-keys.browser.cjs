'use strict';
// Offline local replay of the real class exercise, including its native grading.
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const origin = 'https://example.invalid';

(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport:{width:390,height:700}, hasTouch:true, isMobile:true, serviceWorkers:'block'
    });
    await context.setOffline(true);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root,'.'+url.pathname);
      if (url.origin !== origin || !file.startsWith(root+path.sep) ||
          !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin+'/school-discovery/class-set.html?c=1q00jkl');
    const field = page.locator('input#answer');
    const trigger = page.locator('#mx-atlas-keys-trigger');
    const pad = page.locator('#mx-atlas-keys-panel');
    const button = name => pad.getByRole('button',{name,exact:true});
    await field.tap();
    await pad.waitFor();
    assert.equal(await field.getAttribute('inputmode'),'none');
    assert.equal(await page.evaluate(() => navigator.onLine),false);
    await field.evaluate(el => {
      window.events = [];
      for (const event of ['input','change']) el.addEventListener(event,e => events.push(e.type));
    });
    for (const key of ['Минус','3','Запятая','5']) await button(key).tap();
    assert.equal(await field.inputValue(),'-3,5');
    assert.deepEqual(await page.evaluate(()=>window.events),Array(4).fill(['input','change']).flat());
    const box = await pad.boundingBox();
    assert.ok(box.height <= 215);
    for (const el of [field,page.locator('.answer-card .question'),page.locator('.answer-card button[type=submit]')]) {
      const b = await el.boundingBox();
      assert.ok(b.y>=0 && b.y+b.height<=box.y,'visible above keypad: '+JSON.stringify(b));
    }
    assert.ok(await pad.locator('button:visible').evaluateAll(keys => keys.every(k => k.offsetHeight>=44)));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if (process.env.ATLAS_KEYS_SCREENSHOT) await page.screenshot({path:process.env.ATLAS_KEYS_SCREENSHOT});
    await button('Проверить').tap();
    await page.locator('.answer-card .good').waitFor();
    assert.match(await page.locator('.answer-card .good').innerText(),/Верно/);
    assert.equal(await pad.isVisible(),false);
    await page.reload();
    await page.locator('.answer-card .good').waitFor();

    // Exercise a legacy field without altering the trainer's own markup.
    await page.goto('about:blank');
    await page.setContent('<main><input id="answer" type="text" inputmode="decimal" maxlength="5" data-math-keys="²"><input id="other"><button id="check">Проверить</button></main>');
    const script = {path:path.join(root,'assets/atlas-keys.js')};
    await page.evaluate(()=>{window.mediaAPI=window.matchMedia;window.matchMedia=undefined;});
    await page.addScriptTag(script);
    assert.equal(await page.evaluate(()=>window.MathExamAtlasKeys),undefined);
    await page.evaluate(()=>{window.matchMedia=window.mediaAPI;});
    await page.addScriptTag(script);
    await field.tap();
    assert.equal(await pad.isVisible(),false);
    async function assertUniqueActions() {
      assert.equal(await page.locator('#check').count(),1);
      assert.equal(await page.getByText('Проверить',{exact:true}).count(),1);
      assert.equal(await page.getByRole('button',{name:'Проверить',exact:true}).count(),1);
      assert.equal(await page.getByText('Закрыть',{exact:true}).count(),0);
    }
    await assertUniqueActions();
    await trigger.tap();
    assert.equal(await page.locator('#check').count(),1);
    assert.ok(await page.locator('#mx-atlas-keys [id]').evaluateAll(nodes =>
      nodes.length >= 5 && nodes.every(n => n.id.startsWith('mx-atlas-keys-'))));
    await field.fill('12345');
    await button('6').tap();
    assert.equal(await field.inputValue(),'12345');
    await field.evaluate(el => el.setSelectionRange(2,4));
    await button('В квадрате').tap();
    assert.equal(await field.inputValue(),'12²5');
    await button('Удалить слева').tap();
    assert.equal(await field.inputValue(),'125');
    await button('Обычная клавиатура').tap();
    assert.equal(await field.getAttribute('inputmode'),'decimal');
    await trigger.tap();
    await button('Закрыть').tap();
    assert.equal(await pad.isVisible(),false);
    await assertUniqueActions();
    await page.locator('#other').focus();
    assert.equal(await trigger.count(),0);
    await page.evaluate(()=>{
      document.querySelector('main').insertAdjacentHTML('beforeend',
        '<div id="answerArea"><input class="answer-input" inputmode="decimal"><button>Проверить</button></div><div id="actionButtons"></div>');
    });
    await page.evaluate(()=>{
      const another = document.getElementById('answerArea').cloneNode(true);
      another.id='checkAnswer';
      document.querySelector('main').append(another);
    });
    for(const row of ['#answerArea','#checkAnswer']) {
      await page.locator(row+' input').focus();
      assert.equal(await page.locator(row+' button').count(),1);
      assert.equal(await trigger.count(),0);
    }
    await page.evaluate(()=>document.querySelectorAll('#answerArea,#checkAnswer,#actionButtons').forEach(el=>el.remove()));
    await page.evaluate(()=>{document.body.appendChild(document.createElement('div')).className='keyboard';});
    await field.focus();
    assert.equal(await trigger.count(),0);
    assert.deepEqual(await page.evaluate(()=>['3 960','−3.5','−3,5','1 2'].map(MathExamAtlasKeys.normalize)),
      ['3960','-3.5','-3.5','1 2']);
    assert.deepEqual(errors,[]);
    console.log('ATLAS_KEYS_PASS 390x700',box.height,'px; offline -3,5; native submit; manual fallback');
  } finally { await browser.close(); }
})().catch(err => {console.error(err);process.exitCode=1;});
