'use strict';
// Real DOM and storage for every condition, including the WebGL-free path.
// Geometry and rotation are covered by stereo-three-visibility.browser.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'http://local.test';
const routes = ['ege-profil/trainers/stereo', 'trainers/ege-profile-stereometry-3d'];
const inputs = {
  245360: 4**2+3**2, 245361: Math.hypot(4,3), 318474: Math.hypot(8,6),
  316552: Math.hypot(24,10), 324452: Math.hypot(5,12), 'par-16': Math.hypot(8,6),
  509991: 8, 'pir-06': 10/2, 27120: Math.sqrt(100-36), 324455: Math.sqrt(100-64),
  27052: '1/2', 'kon-21': '1/3', 27082: 6*8/2, 501533: '4,5', 27045: '9/12',
  27046: 2, 27163: 36+64, 'shar-08': 25-9, 27055: 2*(18/6), 27054: 94/2,
  27044: 5*3*1, 'komb-09': Math.hypot(3,4,12)
};

(async () => {
  const browser = await chromium.launch({headless: true, args:['--disable-webgl']});
  try {
    const page = await browser.newPage({viewport:{width: 320, height: 800}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root, '.'+url.pathname);
      if (url.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.abort();
      return route.fulfill({path:file});
    });
    for (const folder of routes) {
      const base = origin+'/'+folder+'/';
      const unified = folder === routes[0];
      await page.goto(base+'trainer.html?id=245360');
      await page.evaluate(() => {
        localStorage.clear();
        localStorage.setItem('stereo3.status',JSON.stringify({outside:{earned:7}, 245360:{foreign:'kept'}}));
      });
      await page.goto(base+'trainer.html');
      const result = await page.evaluate(({inputs, unified}) => {
        const $ = id => document.getElementById(id);
        const status = () => JSON.parse(localStorage.getItem('stereo3.status'));
        const assertHere = (test,id,reason) => {if (!test) throw new Error(id+' '+reason);};
        const click = id => $(id).click();
        let steps=0, diagnosed=0;
        for (const [i, p] of PROBLEMS.entries()) {
          const id = p.id;
          const task = unified && StereoPractice.tasks[id];
          const advice = unified && (task ? task.errors : StereoPractice.mistakes[id]);
          const answer = value => { $('answer').value = value; click('btnCheck'); };
          assertHere($('probCond').textContent===p.cond,id,'wrong condition');
          assertHere($('solBox').style.display==='none',id,'stale solution');
          answer(p.ans+'oops');
          assertHere(!status()[id]?.attempts,id,'credited malformed prefix');
          if (unified) {
            assertHere(advice && Object.keys(advice).length,id,'no misconception');
            for (const [value,explanation] of Object.entries(advice)) {
              answer(value);
              assertHere($('feedback').classList.contains('bad') && $('feedback').textContent.includes(explanation),id,'wrong diagnosis '+value);
              diagnosed++;
            }
            if (/рисунк/.test(p.cond)) assertHere($('description').open,id,'drawing data hidden without WebGL');
          }
          click('btnHint');
          assertHere($('hintBox').textContent.trim().length>8,id,'missing prompt');
          if (task) {
            assertHere(task.pair && PROBLEMS.some(q => q.id===task.pair) && task.pair !== id,id,'broken transfer');
            const before = status()[id].attempts;
            $('stepValue').value='-1'; click('checkStep');
            assertHere($('stepResult').textContent===task.retry,id,'wrong step feedback');
            $('stepValue').value=inputs[id]; click('checkStep');
            assertHere($('stepResult').dataset.valid==='true' && $('stepResult').textContent.includes(task.next),id,'bad intermediate value');
            assertHere(status()[id].attempts===before,id,'step recorded as exam attempt');
            steps++;
          }
          answer(p.ans);
          assertHere(status()[id].assisted && status()[id].st==='fail',id,'assisted credit');
          click('btnSolution');
          assertHere($('solBox').textContent.includes(p.ans),id,'missing solution');
          assertHere(document.documentElement.scrollWidth<=innerWidth+1,id,'mobile overflow');
          click('restart');
          assertHere(!$('answer').value && $('hintBox').style.display==='none',id,'unclean retry');
          answer(p.ans);
          assertHere(status()[id].st==='ok' && !status()[id].assisted,id,'no independent credit');
          click('btnSolution'); answer(p.ans);
          assertHere(status()[id].st==='ok',id,'lost prior credit');
          if (i<PROBLEMS.length-1) click('btnNext');
        }
        assertHere(status().outside.earned===7 && status()[245360].foreign==='kept','storage','foreign data lost');
        return {count:PROBLEMS.length,steps,diagnosed};
      }, {inputs,unified});
      assert.equal(result.count, unified ? 288 : 143);
      if (unified) assert.equal(result.steps,Object.keys(inputs).length);
      console.log(folder,result);
      await page.evaluate(() => {
        localStorage.clear();
        localStorage.setItem('stereo3.status',JSON.stringify({
          245360:{st:'fail'}, 27054:{st:'ok'}, 'razv-01':{st:'fail'}, other:{st:'fail'}
        }));
        localStorage.setItem('stereo3.last.all','7');
      });
      await page.goto(base+'index.html');
      assert.match(await page.locator('#reviewTasks').innerText(), /· 1$/);
      await page.locator('#reviewTasks').click();
      await page.waitForURL('**/trainer.html?review=1');
      await page.waitForLoadState('load');
      assert.match(await page.locator('#probMeta').innerText(), /245360/);
      assert.equal(await page.locator('#score').textContent(),'0 / 1');
      await page.goto(base+'trainer.html?review=1&id=245360');
      assert.equal(page.url(),base+'trainer.html?review=1');
      await page.locator('#answer').fill('10/2');
      await page.locator('#btnCheck').click();
      assert.equal(await page.locator('#score').textContent(),'1 / 1');
      assert.equal(await page.evaluate(()=> localStorage.getItem('stereo3.last.all')),'7');
      await page.reload();
      assert.match(await page.locator('main').innerText(),/нет задач/);
    }
    assert.deepEqual(errors,[]);
    console.log('STEREO_THREE_PRACTICE_OK');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode=1; });
