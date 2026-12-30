'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const origin = 'https://mathexam.space';
const route = '/likbez/oge.html';
const root = path.resolve(__dirname,'..');

(async () => {
  const {drills} = await import('../likbez/oge-drills.js');
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:390,height:700}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',request => {
      const url = new URL(request.request().url());
      const file = path.join(root,url.pathname,url.pathname.endsWith('/')?'index.html':'');
      if (url.origin !== origin || !file.startsWith(root+path.sep) || !fs.existsSync(file)) return request.abort();
      return request.fulfill({path:file});
    });
    const open = params => page.goto(origin + route + params);
    const app = page.locator('#app');
    const btn = name => app.getByRole('button',{name});
    const check = () => btn('Проверить').click();
    const send = async value => {
      if (typeof value==='number') await app.locator('.choices button').nth(value-1).click();
      else await app.locator('#answer').fill(value);
      await check();
    };
    const stats = () => page.evaluate(()=>JSON.parse(localStorage.getItem('mathexam_oge_course_v1')));
    const profile = () => page.evaluate(()=>JSON.parse(localStorage.getItem('mathexam_likbez_v1')));
    const stop = btn(/Пит-стоп/);
    const start = '?cluster=c&task=13';
    await open('');
    assert.equal(await app.locator('.modules a').count(),7);
    assert.equal(await app.locator('.numbers a').count(),25);
    await btn(/Ступень 3/).click();
    await page.reload();
    assert.equal(await btn(/Ступень 3/).getAttribute('aria-pressed'),'true');
    await app.locator('.modules a[href$="cluster=a"]').click();
    await app.getByRole('link',{name:/Проверить себя/}).click();
    for (const answer of ['0.120','2,3','680','9']) await send(answer);
    assert.match(await app.innerText(),/3 из 4 верно/);
    assert.match(await app.innerText(),/Проверь себя умножением на 6/);
    assert.deepEqual((await stats()).clusters['cluster-a'].flaggedTraps,['zero-mid']);
    assert.equal((await profile()).traps['zero-mid'].status,'needs_work');
    assert.equal(await app.locator('.pills a[href*="trap=zero-mid"]').count(),1);

    await open('?cluster=d&mode=gate');
    for (const answer of ['−49','1','7','-2']) await send(answer);
    assert.match(await app.innerText(),/Проверь оба знака/);
    assert.match(await app.innerText(),/знаменатель формулы корней/);
    assert.match(await app.innerText(),/могло убрать корень/);

    await open(start+'&format=test');
    await send(2);
    assert.equal(await stop.count(),0);
    await btn('Разобрать мою ошибку').click();
    assert.match(await app.innerText(),/Шаг 1 из 3/);
    await send(2);
    assert.equal(await stop.count(),0);
    await send(1);
    await send(1);
    await send(1);
    assert.equal(await stop.count(),1);
    const log = (await stats()).diagnosisStats;
    assert.equal(log.methodErrorsTotal,1);
    assert.equal(log.calcTrapErrorsTotal,1);
    await stop.click();
    assert.equal(new URL(page.url()).searchParams.get('trap'),'ineq-div-neg');
    assert.deepEqual((await stats()).activePitstopReturn.completedSteps,['1']);
    await page.reload();
    const drill = drills['ineq-div-neg'];
    for (let i=0;i<7;i++) {
      const answer = Number(drill.make(i).answer);
      if (i===1) {
        await send(answer===1?2:1);
        assert.match(await app.innerText(),/0 из 4 подряд/);
      }
      if (i===2) await btn('Подсказка').click();
      await send(answer);
      if (i<6) await btn(/Дальше/).click();
    }
    assert.equal((await profile()).traps['ineq-div-neg'].status,'repaired');
    await btn(/Вернуться к заданию №13/).click();
    assert.match(page.url(),/pitstop_done=ineq-div-neg/);
    assert.match(await app.innerText(),/Шаг 2 из 3/);
    assert.match(await app.innerText(),/Приём отработан/);
    assert.equal(await app.locator('.choices [aria-pressed=true]').innerText(),'x ≥ −4');
    assert.equal((await stats()).diagnosisStats.byKim[13].solved,0);
    await check();
    assert.equal(await stop.count(),0,'first typo after repair should only trigger self-check');
    await send(2);
    await send(3);
    assert.match(await app.innerText(),/решена с помощью/);
    assert.equal((await stats()).diagnosisStats.byKim[13].solved,1);
    assert(!(await stats()).clusters['cluster-c']?.masteredKimNumbers?.includes(13));

    await open('');
    await page.click('#teacher');
    const lines = await page.locator('#lines p').allTextContents();
    assert.equal(lines.length,2);
    assert.match(lines[0],/№13 Неравенства/);
    assert.match(lines[1],/входная проверка/);
    assert(!lines[1].includes(drill.title));
    await page.click('#close');
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('storage disabled');}}));
    await open(start);
    await send(1);
    await send(1);
    await stop.click();
    await btn(/Вернуться к заданию №13/).click();
    assert.match(await app.innerText(),/Шаг 2 из 3/);
    assert.equal(await page.isVisible('#volatile'),true);
    assert.deepEqual(errors,[]);
    console.log('OK: gate feedback, method vs computation, full №13 return, cooldown, teacher summary, disabled storage');
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
