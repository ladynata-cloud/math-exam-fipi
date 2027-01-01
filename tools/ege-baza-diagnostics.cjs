// node tools/ege-baza-diagnostics.cjs [http://127.0.0.1:3777]
const {strict: assert} = require('node:assert');
const {readFileSync, existsSync, mkdirSync} = require('node:fs');
const {createServer} = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const shots = process.env.DIAG_SHOTS;
const route = '/ege-baza/diagnostics/';
const course = 'mathexam_ege_baza_progress_v2';
const likbez = 'mathexam_likbez_v1';
const draft = 'mathexam.ege-baza.diagnostics.v1';
const solutions = {
  base: ['7', '41,80', '31', '7', '0.72', '1980', '0,5', '6', '6', '11'],
  grade5: ['9', '12', '30', '5', '2', '75165', '78', '19']
};

async function checkBank() {
  const {modes, bridges, evaluate} = await import('../ege-baza/diagnostics/bank.mjs');
  const {exercises, feedback} = await import('../ege-baza/diagnostics/ru.mjs');
  const catalogue = readFileSync(path.join(root,'ege-baza/index.html'),'utf8');
  const ids = new Set();
  for (const [mode, items] of Object.entries(modes)) {
    items.forEach((item, index) => {
      ids.add(item.id);
      assert(exercises[item.id]?.hint && exercises[item.id].solution);
      assert(catalogue.includes('#lesson=' + item.lesson + '"'), item.lesson);
      assert.equal(evaluate(item, solutions[mode][index]).kind, 'correct', item.id);
      assert.equal(evaluate(item,'').kind,'skipped');
      for (const raw of ['41,', '-', '1b', '+']) assert.equal(evaluate(item,raw).kind, 'incomplete');
      for (const trap of item.traps) {
        assert(feedback[trap.id]);
        if (trap.kind === 'likbez') assert(bridges[trap.bridge]);
        for (const answer of trap.values) assert.equal(evaluate(item, String(answer)).id, trap.id);
      }
    });
  }
  assert.equal(ids.size,18);
  for (const [url] of Object.values(bridges)) assert(existsSync(path.join(root,url)), url);
  // Enumerate subsequences independently; a hardcoded list misses some valid answers.
  const source = '74513625', valid = new Set();
  for (let mask=0; mask<256; mask++) {
    const digits = [...source].filter((_,i) => mask & (1 << i)).join('');
    if (digits.length === 5 && Number(digits) % 15 === 0) valid.add(digits);
  }
  const verify = raw => evaluate(modes.grade5[5],raw);
  for (let num=10000; num<=99999; num++) {
    assert.equal(verify(String(num)).kind === 'correct',valid.has(String(num)), String(num));
  }
  for (const [raw, id] of Object.entries({
    '745':'discarded','15675':'order','74513':'neither','74562':'onlyThree','74515':'onlyFive',
    '074515':'length','74515,0':'natural'
  })) assert.equal(verify(raw).id,id,raw);
}

async function localServer() {
  const server = createServer((req,res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    try {
      const bytes = readFileSync(file);
      const type = {'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css'}[path.extname(file)];
      res.writeHead(200, {'Content-Type':type || 'application/octet-stream'}).end(bytes);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  return server;
}

async function run(base) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:390,height:700},hasTouch:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror',e => errors.push(e.message));
    const get = id => page.locator('#' + id);
    const go = mode => page.goto(base + route + (mode ? '?mode=' + mode : ''));
    const db = key => page.evaluate(key => JSON.parse(localStorage.getItem(key)),key);
    const click = id => get(id).click();
    const step = index => get('steps').locator('button').nth(index).click();
    const take = async name => {
      if (!shots) return;
      mkdirSync(shots,{recursive:true});
      await page.screenshot({path:path.join(shots,name + '.png')});
    };
    const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await go();
    await take('start');
    const prior = {status:'solved_with_hint',attemptsCount:4};
    await page.evaluate(({likbez, course, prior}) => {
      localStorage.setItem(likbez,JSON.stringify({skills:{keep:1},incomingBridges:[{source:'other'}]}));
      localStorage.setItem(course,JSON.stringify({diag_b14_frac:prior,other:{keep:1}}));
    },{likbez, course, prior});
    await page.locator('[data-mode=base]').tap();
    await get('response').waitFor();
    await take('buses');
    for (const width of [320,360,390,768,1280]) {
      await page.setViewportSize({width,height:700});
      for (const mode of ['base','grade5']) {
        await go(mode);
        for (let i=0;i<solutions[mode].length;i++) {
          await step(i);
          await fits();
          assert.equal(await page.locator('input[type=text],input[type=number]').count(),0);
          if (width === 390) {
            const bounds = await get('next').boundingBox();
            assert(bounds.y + bounds.height <= 700, JSON.stringify([mode,i,bounds]));
            if (mode === 'base' && i === 7) await take('area');
            if (mode === 'grade5' && i === 0) await take('triangle');
          }
        }
      }
    }
    await page.setViewportSize({width:390,height:700});
    await go('base');
    await step(0);
    await page.keyboard.type('-');
    await click('next');
    assert.match(await get('notice').innerText(), /Допиши/);
    await page.keyboard.press('Delete');
    await get('pad').getByText('6',{exact:true}).tap();
    await click('next');
    await page.keyboard.type('41,');
    await click('review');
    assert.match(await get('notice').innerText(), /Допиши/);
    await page.keyboard.press('Delete');
    await page.keyboard.type('5,8');
    const before = await db(draft);
    await page.setViewportSize({width:320,height:700});
    await page.evaluate(async () => {
      const {exercises} = await import('./ru.mjs');
      exercises.diag_b14_dec.question = '1,8 + 3,2 ∶ 0,08 — expression to evaluate carefully and independently';
      document.querySelector('#reference').textContent = 'Very long reference sheet label';
    });
    await step(1);
    await fits();
    assert.equal(await get('response').innerText(),'5,8');
    assert.match(await get('question').innerText(),/expression to evaluate/);
    assert.deepEqual((await db(draft)).base.answers, before.base.answers);
    await page.setViewportSize({width:390,height:700});
    await page.reload();
    assert.equal(await get('response').innerText(),'5,8');
    await click('next');
    await page.keyboard.type('-1');
    await click('next');
    await click('skip');
    await click('reference');
    await page.locator('.kim-sheet .ks-cards section').first().waitFor();
    assert.match(await page.locator('.ks-summary').innerText(),/25 билетов/);
    await page.keyboard.press('1');
    await page.keyboard.press('Escape');
    assert.equal(await get('response').innerText(),'');
    await page.keyboard.type('0,72');
    await click('review');
    assert.equal((await db(course)).diag_b01_buses,undefined);
    assert.equal((await db(likbez)).incomingBridges.length,1);
    await get('answers').locator('button').nth(5).click();
    await page.keyboard.type('2000');
    await click('review');
    await click('finish');
    await fits();
    await take('results');
    assert.deepEqual(await get('groups').locator('h2').allTextContents(),[
      'Сначала проверь счёт','Задания ЕГЭ для тренировки','Пропущенные задачи','Верные ответы'
    ]);
    const saved = await db(course);
    assert.deepEqual(saved.diag_b14_frac,prior);
    assert.equal(saved.diag_b09_grid.attemptsCount,0);
    assert.equal(saved.diag_b05_prob.status,'solved_independent');
    assert.equal(saved.diag_b05_prob.usedRefSheet,true);
    assert.equal(saved.diag_b01_buses.status,'needs_review');
    assert.equal(saved.diag_b01_buses.firstAttemptValue,'6');
    assert.equal(saved.diag_b04_neg.detectedTrapId,'negativeSquare');
    assert.equal(saved.other.keep,1);
    const bridges = await db(likbez);
    assert.equal(bridges.skills.keep,1);
    assert.equal(bridges.incomingBridges.length,3);
    assert.equal(bridges.incomingBridges[0].source,'other');
    assert.equal((await db(draft)).base.complete,true);
    await get('diag_b01_buses').locator('summary').click();
    assert.match(await page.locator('.experiment output').innerText(),/5 пассажиров/);
    await page.locator('input[type=range]').press('ArrowRight');
    assert.match(await page.locator('.experiment output').innerText(),/196 мест/);
    await get('diag_b01_buses').evaluate(el=>el.scrollIntoView({block:'center'}));
    await take('capacity');
    await page.locator('#groups a.primary').click();
    await get('back').click();
    await page.locator('#diag_b14_dec:focus').waitFor();
    assert.equal((await db(course)).diag_b01_buses.attemptsCount,1);
    await page.locator('#diag_b04_neg a').first().click();
    await page.waitForFunction(() => window.Likbez);
    assert.deepEqual(await page.evaluate(() => Likbez.read().incomingBridges), bridges.incomingBridges);
    await get('back').click();
    await page.locator('#diag_b04_neg:focus').waitFor();
    await page.reload();
    assert.deepEqual(await db(course), saved);
    assert.deepEqual(await db(likbez), bridges);

    await go('class');
    await page.locator('[data-mode=base]').click();
    await click('share');
    assert.equal(await page.locator('#class-qr svg').count(),1);
    assert.equal(await get('variant').getAttribute('href'),'https://mathexam.space' + route + '?mode=class&set=base');
    await page.keyboard.press('Escape');
    assert.equal(await get('response').innerText(),'');
    await page.keyboard.type('7');
    await click('review');
    await click('finish');
    assert.deepEqual(await db(course),saved);
    assert.deepEqual(await db(likbez),bridges);

    for (const mode of ['base','grade5']) {
      await go(mode);
      if (mode === 'base') await click('again');
      await step(0);
      for (const answer of solutions[mode]) {
        await page.keyboard.type(answer);
        await page.keyboard.press('Enter');
      }
      await click('finish');
      assert.match(await get('report').locator('h1').innerText(),/Все ответы верны/);
      assert.equal(await get('groups').locator('h2').count(),1);
      await fits();
    }
    assert.equal((await db(course)).diag_b01_buses.attemptsCount,2);
    assert.equal((await db(course)).diag_b01_buses.firstAttemptValue,'6');
    await page.evaluate(key => localStorage.setItem(key,'{broken'),draft);
    await go('grade5');
    await page.keyboard.type('9');
    assert(await get('storage').isVisible());
    assert.equal(await page.evaluate(key => localStorage.getItem(key),draft),'{broken');
    await page.addInitScript(() => Object.defineProperty(window,'localStorage',{get() { throw Error('disabled'); }}));
    await go('grade5');
    await page.keyboard.type('9');
    await click('review');
    await click('finish');
    assert.match(await get('totals').innerText(),/1 из 8/);
    assert(await get('storage').isVisible());
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}

(async () => {
  await checkBank();
  const server = process.argv[2] ? null : await localServer();
  try {
    await run(process.argv[2] || 'http://127.0.0.1:' + server.address().port);
    console.log('PASS: 18 diagnostic tasks, 90,000 numbers, responsive input, persistence, arithmetic return and class isolation');
  } finally { server?.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
