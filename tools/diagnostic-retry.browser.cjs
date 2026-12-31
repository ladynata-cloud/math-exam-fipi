'use strict';
// Local UI regression. The production scripts run unchanged. No requests leave the fixture.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const base = 'https://mathexam.space/lessons/diagnostika/';
const keys = {school:[1,2,2,1],grade7:[1,2,0,1],grade8:[2,0,0,2],oge:[1,0,2,0],base:[1,2,1,2],profile:[1,0,2,1]};
async function run() {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM || process.env.CHROMIUM_BIN || undefined});
  const errors = [];
  let totals = {tracks:0, steps:0, traps:0, links:0};
  try {
    const page = await b.newPage();
    page.setDefaultTimeout(4500);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
      if (url.origin !== new URL(base).origin || !file.startsWith(root+path.sep) ||
          route.request().method() !== 'GET' || !fs.existsSync(file)) {
        errors.push('Unexpected request ' + url.pathname);
        return route.abort();
      }
      return route.fulfill({path:file});
    });
    const fit = async () => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
    const capture = async name => {
      if (process.env.CAPTURE) {
        fs.mkdirSync(process.env.CAPTURE,{recursive:true});
        await page.screenshot({path:path.join(process.env.CAPTURE,name+'.png'),fullPage:true});
      }
    };
    const quiz = async (id,answers) => {
      await page.goto(base+'?track='+id);
      await page.evaluate(choices => {
        for (const n of choices) {
          document.querySelectorAll('#answers input')[n].click();
          document.querySelector('#submit').click();
        }
      },answers);
      assert.ok(await page.isVisible('#report'));
      await fit();
    };
    async function enter(value) {
      await page.fill('#response',value);
      await page.press('#response','Enter');
    }
    // Every first error, skip-only, and success route at all five sizes.
    for (const width of [320,360,390,768,1280]) {
      await page.setViewportSize({width,height:800});
      await page.goto(base);
      await fit();
      assert.equal(await page.locator('.tracks a').count(),6);
      if (width===320 || width===1280) await capture('index-'+width);
      for (const [id,right] of Object.entries(keys)) {
        await quiz(id,right);
        assert.equal(await page.locator('#retry-start').isVisible(),false);
        assert.match(await page.innerText('#observation'),/Все четыре ответа верны/);
        assert.equal(await page.locator('#review button').count(),4);
        await quiz(id,[3,3,3,3]);
        assert.ok(await page.isVisible('#retry-start'));
        assert.equal(await page.locator('#review summary').count(),4);
        for (let i=0;i<4;i++) {
          const answers = right.slice();
          answers[i]=(answers[i]+1)%3;
          if (i>0) answers[0]=3; // A mistake has priority over an earlier skip.
          await quiz(id,answers);
          if (id==='base' && i>=2) assert.match(await page.innerText('#practice'),/максимум и минимум/);
          await page.locator('#retry-start').click();
          await fit();
          const tasks = await page.evaluate(({id,i}) =>
            (window.MathExamMiddle[id]?.[i]?.practice || window.MathExamExamPractice[id]?.[i] ||
             window.MathExamBasicPractice[id][i]), {id,i});
          const parts = tasks[0].lead ? [tasks[0].lead,...tasks] : tasks;
          for (let n=0;n<parts.length;n++) {
            const t=parts[n];
            const shown=await page.locator('#retry-title').evaluate(title=>{
              const copy=title.cloneNode(true);
              for(const f of copy.querySelectorAll('.frac')) f.replaceWith(f.getAttribute('aria-label').replace(' делить на ','/'));
              return copy.textContent;
            });
            assert.equal(shown,t.prompt,id+' routing '+i+'/'+n);
            if(t.figure?.type==='right') assert.equal(await page.locator('#retry-visual svg path').count(),2);
            if(t.figure?.type==='table') assert.equal(await page.locator('#retry-visual tr').count(),4);
            if(width===320 && t.figure) await capture(id+'-'+i+'-'+n);
            if(width===320) {
              // No inferred success from a malformed answer, nor an early reveal.
              await page.evaluate(()=>{ document.querySelector('#response').value='1/0'; document.querySelector('#check').click(); });
              assert.match(await page.innerText('#reply'),/знаменатель|Знаменатель/);
              const feedback=await page.evaluate(keys=> {
                const input=document.querySelector('#response');
                const read=()=>{
                  const copy=document.querySelector('#reply p').cloneNode(true);
                  for(const f of copy.querySelectorAll('.frac')) f.replaceWith(f.getAttribute('aria-label').replace(' делить на ','/'));
                  return copy.textContent;
                };
                const seen=keys.map(k=>{
                  input.value=k;
                  input.dispatchEvent(new Event('input'));
                  document.querySelector('#check').click();
                  return read();
                });
                document.querySelector('#hint').click();
                return [...seen,read()];
              },Object.keys(t.trap));
              assert.deepEqual(feedback,[...Object.values(t.trap),t.hint]);
              totals.traps+=feedback.length-1;
              await fit();
            }
            const value=t.answer.includes('/') ? t.answer.split('/').map(x=>Number(x)*2).join(' / ') :
              t.answer.replace(',','.').replace('-','−');
            await enter(value);
            assert.match(await page.innerText('#reply'),width===320?/Верно после помощи/:/Верно с первой попытки/);
            await fit();
            if(n===parts.length-2) {
              assert.equal(await page.getAttribute('#repeat-link','href'),'?track='+id+'&repeat='+(i+1));
              assert.ok(await page.isVisible('#later'));
            }
            if(n+1<parts.length) await page.locator('#advance').click();
          }
          assert.ok(!await page.isVisible('#advance'));
          await page.locator('#return-report').click();
          assert.ok(await page.isVisible('#report'));
          assert.match(await page.locator('.retry-mark').nth(i).textContent(),/Повторение/);
          totals.steps++;
        }
        totals.tracks++;
      }
      console.log(width,'passed',totals);
    }
    for (const id of Object.keys(keys)) for(let pos=1;pos<=4;pos++) {
      await page.goto(base+'?track='+id+'&repeat='+pos);
      assert.match(await page.innerText('#retry-stage'),/Повторение/);
      assert.ok(!await page.isVisible('#return-report'));
      await page.locator('#explain').click();
      assert.match(await page.innerText('#reply'),/Разобрано по решению/);
      assert.equal(await page.isVisible('#advance'),false);
      totals.links++;
    }
    await page.setViewportSize({width:390,height:844});
    // A student who found 10% must use the total, not the partial result, for the remaining 5%.
    await quiz('base',[0,2,1,2]);
    await page.locator('#retry-start').click();
    assert.match(await page.innerText('#retry-title'),/240/);
    await enter('24');
    assert.match(await page.innerText('#reply'),/5% от всех 240 книг/);
    assert.ok(!await page.isDisabled('#response'));
    await enter('36');
    assert.match(await page.innerText('#reply'),/Верно после помощи/);
    await page.locator('#advance').click();
    await enter('960');
    assert.match(await page.innerText('#reply'),/Верно с первой попытки/);
    await quiz('base',[1,0,1,2]);
    assert.match(await page.innerText('#step-why'),/99/);
    await page.locator('#retry-start').press('Enter');
    await enter('120');
    await page.locator('#advance').press('Enter');
    await enter('288');
    await capture('price-error');
    assert.match(await page.innerText('#reply'),/20% от 360/);
    await page.locator('#return-report').click();
    await page.locator('#retry-start').click();
    assert.match(await page.innerText('#retry-stage'), /Шаг 2 из 2/);
    assert.equal(await page.inputValue('#response'),'288');
    assert.match(await page.innerText('#reply'),/20% от 360/);
    await page.fill('#response','300');
    assert.equal(await page.innerText('#reply'),'');
    await page.locator('#return-report').click();
    await page.locator('#retry-start').click();
    assert.equal(await page.inputValue('#response'),'300');
    assert.equal(await page.innerText('#reply'),'');
    await enter('300');
    assert.match(await page.innerText('#reply'),/после помощи/);
    await page.locator('#advance').click();
    await enter('600');
    assert.match(await page.innerText('#reply'),/с первой попытки/);
    await page.locator('#return-report').click();
    await page.locator('#review summary').first().click();
    await page.locator('#review button').first().click();
    assert.match(await page.innerText('#retry-title'),/240/);
    await page.locator('#explain').click();
    assert.ok(await page.isDisabled('#response'));
    assert.match(await page.innerText('#reply'),/Разобрано/);
    await page.goto(base+'?track=grade7&repeat=2');
    await page.fill('#response','21');
    await page.click('#minus');
    assert.equal(await page.inputValue('#response'),'-21');
    await page.click('#check');
    assert.match(await page.innerText('#reply'),/Верно/);
    await page.goto(base+'?track=oge&repeat=1');
    await page.fill('#response','3');
    await page.click('#slash');
    await page.keyboard.type('4');
    assert.equal(await page.inputValue('#response'),'3/4');
    await page.click('#check');
    assert.match(await page.innerText('#reply'),/Верно/);
    await page.goto(base+'?track=base&repeat=0');
    assert.ok(await page.isVisible('#quiz'));
    assert.deepEqual(errors,[]);
    console.log('DIAGNOSTIC_RETRY_OK',totals);
  } finally { await b.close(); }
}
run().catch(e=>{ console.error(e);process.exitCode=1; });
