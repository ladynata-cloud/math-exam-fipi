'use strict';
// Serve the repository root on 8183. All attempts stay in isolated contexts.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const origin = new URL(process.env.MATHEXAM_ORIGIN || 'http://127.0.0.1:8183/').origin;
const oge = origin + '/topics/oge-geometriya/';
const ege = origin + '/ege-profil/trigonometry/';

async function examine(browser, width, height, js) {
  const page = await browser.newPage({viewport: {width, height}, javaScriptEnabled: js});
  const errors = [];
  page.setDefaultTimeout(14000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400 && new URL(r.url()).origin === origin) errors.push(r.url());
  });
  const l = selector => page.locator(selector);
  const card = l('[data-exam-start]');
  const form = card.locator('form');
  const message = form.locator('[role=status]');
  const click = async locator => !js || width === 390 ? locator.press('Enter') : locator.click();
  async function choose(id, expected, opened = false) {
    const option = card.locator('[data-choice="' + id + '"]');
    await click(option);
    assert.match(await card.locator('[role=status]').first().innerText(),expected);
    assert.equal(await form.isVisible(), opened);
    assert.equal(await card.locator('[aria-pressed=true]').count(), 1);
    assert.equal(await option.getAttribute('aria-pressed'),'true');
  }
  async function attempt(values, expected) {
    for (const [i, v] of values.entries()) await form.locator('input').nth(i).fill(v);
    assert.equal(await message.innerText(), '');
    if (width === 390) await form.locator('input').last().press('Enter');
    else await form.locator('button').click();
    assert.match(await message.innerText(), expected);
    await page.waitForFunction(() => {
      const rect = document.querySelector('[data-exam-start] form [role=status]').getBoundingClientRect();
      return rect.top >= 0 && rect.bottom < innerHeight - 48;
    });
  }
  async function fits() {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), page.url());
  }
  try {
    assert.equal((await page.goto(oge)).status(),200);
    assert.equal(await l('#outside-angle').count(),1);
    if (js) {
      await click(l('[data-action=guess]'));
      await click(l('[data-action=assemble]'));
      await click(l('[data-action=predict]'));
      const input = l('.me-live-work [data-answer]');
      await input.fill('123');
      await input.press('Enter');
      assert.match(await l('.me-live-answer').innerText(),/сумма двух/);
      await input.fill('57');
      await input.press('Enter');
      assert.match(await l('.me-live-answer').innerText(),/Верно/);
    }
    await click(l('a[href="#outside-angle"]'));
    await page.waitForURL(oge + '#outside-angle');
    // Native fragment scrolling works even when page scripts and timers are off.
    for (let i=0; i<40 && Math.abs((await l('#outside-angle').boundingBox()).y)>95; i++) {
      await page.waitForTimeout(100);
    }
    assert(Math.abs((await l('#outside-angle').boundingBox()).y)<=95);
    assert.equal(await card.isVisible(),js);
    assert.equal(await l('#outside-angle details[open]').count(),0);
    if (js) {
      await choose('inside', /снаружи/);
      await choose('adjacent', /общая вершина/);
      await choose('sum', /сумме/, true);
      for (const [value, reaction] of [['17',/внутренний/],['64',/угол B/],['58',/пополам/],
        ['69x',/положительное/],['67',/Прибавь/],['69,0°',/Верно/]]) await attempt([value],reaction);
      await choose('adjacent',/общая вершина/);
      await choose('sum',/сумме/,true);
      assert.equal(await message.innerText(),'');
      assert.equal(await form.locator('input').inputValue(),'69,0°');
    }
    await click(l('#outside-angle summary'));
    assert.match(await l('#outside-angle details').innerText(),/116° − 47° = 69°/);
    await fits();
    await click(l('#outside-angle a'));
    await page.waitForURL(origin+'/oge/geometry/task-15-external-angle.html#practiceSection');
    if (js) {
      await l('#btnC').press('Enter');
      assert.match(await l('#warningMsg').innerText(),/смежные/);
      for (const id of ['A','B']) await l('#btn'+id).press('Enter');
      await l('#practiceInput').fill('102');
      await page.reload();
      assert.equal(await l('#practiceInput').inputValue(),'102');
      await click(l('#practiceCheck'));
      assert.match(await l('#practiceFeedback').innerText(),/Верно/);
    } else assert.match(await l('#practiceSection').innerText(),/бумажного опыта/);

    assert.equal((await page.goto(ege + (js ? '#report' : ''))).status(),200);
    if (js) await click(page.getByRole('link',{name:'К заданиям', exact:true}));
    const sample = l('#root-selection');
    await sample.waitFor({state:"visible"});
    assert.equal(await sample.count(),1);
    assert.equal(await card.isVisible(),js);
    assert.equal(await sample.locator('details[open]').count(),0);
    if (js) {
      await choose('one',/разделите/);
      await choose('sine',/синус/);
      await choose('cosine',/вертикаль/,true);
      for (const [a,b,expected] of [['-1','',/обеих/],['π','1',/целые/],['-1','1',/положительных/],
        ['-7','-1',/границы/],['0','-6',/концах/],['-1','-1',/второе/],['-2','-4',/справа/],
        ['−1','−5',/Верно/],['-5','-1',/Верно/]]) await attempt([a,b],expected);
    }
    const paper = l('#paper-interval');
    if (js) {
      assert.equal(await paper.count(), 0);
      assert.equal(await sample.locator('a[href="#paper-interval"]').count(), 0);
    } else {
      await click(sample.locator('a[href="#paper-interval"]'));
      await page.waitForURL(ege + '#paper-interval');
      assert.equal(await paper.evaluate(e => document.activeElement === e), true);
      assert.equal(await paper.locator('details[open]').count(), 0);
      assert.match(await paper.innerText(), /2 sin x = 1/);
      assert.match(await paper.innerText(), /π\/6; 13π\/6/);
      assert.doesNotMatch(await paper.innerText(), /5π/);
      await click(paper.locator('summary').first());
      assert.match(await paper.innerText(), /горизонталь/);
      assert.doesNotMatch(await paper.innerText(), /5π/);
      await click(paper.locator('summary').last());
      const roots = Array.from({length:13}, (_, i) => i + 1)
        .filter(k => Math.abs(2 * Math.sin(k * Math.PI / 6) - 1) < 1e-10);
      assert.deepEqual(roots, [1,5,13]);
      const answer = roots.map(k => (k === 1 ? '' : k) + 'π/6').join(', ');
      assert((await paper.innerText()).includes(answer));
      await fits();
      await click(paper.locator('a[href="#root-selection"]'));
      await page.waitForURL(ege + '#root-selection');
    }
    await click(sample.locator('summary').first());
    await click(sample.locator('summary').last());
    assert.equal(await sample.locator('math').count(),2);
    await fits();
    const pdf = await page.request.get(new URL(await sample.locator('a[download]').getAttribute('href'),ege).href);
    assert.equal((await pdf.body()).subarray(0,5).toString(),'%PDF-');
    await click(sample.locator('a[href*="school/interval"]'));
    await page.waitForURL(origin+'/ege-profil/part-two/index.html#fipi/2027/13/school/interval');
    if (js) {
      const field = l('[data-school-answer]');
      await field.fill('7π/6;11π/6');
      await field.press('Enter');
      assert.match(await l('[data-school-feedback]').innerText(),/неполный/);
      await page.reload();
      assert.equal(await field.inputValue(),'7π/6;11π/6');
      await field.fill('7π/6;11π/6;19π/6');
      await field.press('Enter');
      assert.match(await l('[data-school-feedback]').innerText(),/Верно/);
    }
    assert.deepEqual(errors,[]);
    console.log(width,height,js?'interactive':'HTML','OK');
  } finally { await page.close(); }
}
(async () => {
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    for (const [w,h] of [[320,568],[390,844],[844,390],[1280,900]]) {
      for (const js of [false,true]) await examine(browser,w,h,js);
    }
    console.log('EXAM_START_1133_OK');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
