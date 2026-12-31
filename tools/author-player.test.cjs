'use strict';
// node tools/author-player.test.cjs — Playwright/Chromium; no server or internet.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const dir = process.env.ARTIFACT_DIR || fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'player-'));
fs.mkdirSync(dir, { recursive: true });
const scope = { window: {} };
require('node:vm').runInNewContext(fs.readFileSync(path.resolve(__dirname, '../pedagogam/konstruktor/player.js'), 'utf8'), scope);
const { parseNumber, equal, html } = scope.window.MathExamPlayer;
for (const pair of [['.5','1/2'],['0,50','2 / 4'],['−0,125','1/-8'],['+3','-9/-3'],['0','−0'],['1/3','2/6'],['+,7','0.7']]) {
  assert.ok(equal(...pair), pair.join(' = '));
}
for (const value of ['', '  ', '+', '−', '.', '-,', '1,', '1e3', '0x10', '1,2.3', '1 / 0', '0/00', '1 / 2 / 3', '1 2', '1,2/2', '2+1', '9'.repeat(129), null, undefined]) {
  assert.equal(parseNumber(value), null, value);
  assert.ok(!equal(value, value));
}
assert.ok(!equal('0.33333333333333333', '1/3'));
assert.ok(!equal('9007199254740993', '9007199254740992'));
const project = { title: 'Какую часть закрасили?', tasks: [
  { question:'Из 8 клеток закрасили 4. Какая часть полоски закрашена?', answer:'1/2',
    wrong:'2', feedback:'Вы разделили 8 на 4. Сколько закрашенных клеток приходится на все 8?',
    hint:'В знаменатель запишите, сколько клеток в целой полоске.', explanation:'Половина полоски занимает пять десятых её длины.' },
  { question:'Из 12 клеток закрасили 4. Какую часть закрасили?', answer:'1/3', hint:'Разделите 4 на 12.' },
  { question:'Вычислите 3 − 3,5.', answer:'−0,5', hint:'Отсчитайте от трёх сначала три единицы влево.' }
] };
const exported = path.join(dir, 'drobi.html');
fs.writeFileSync(exported, html(project));

(async () => {
  const executablePath = process.env.CHROMIUM_PATH ||
    (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({ executablePath });
  try {
    const errors = [], network = [];
    const page = await browser.newPage({ hasTouch:true, reducedMotion:'reduce', offline:true });
    page.setDefaultTimeout(4000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) network.push(r.url()); });
    const input = page.getByLabel('Ваш ответ'), click = id => page.locator('#' + id).tap();
    const answer = async value => { await input.fill(value); await input.press('Enter'); };
    const screen = async label => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, label);
      if (process.env.ARTIFACT_DIR) await page.screenshot({ path: path.join(dir, label + '.png'), fullPage:true });
    };
    await page.setContent(fs.readFileSync(exported, 'utf8'));
    assert.deepEqual(JSON.parse(await page.locator('#math-exam-project').textContent()), project);
    for (const width of [280, 320, 360, 450, 768, 1280]) {
      await page.setViewportSize({ width, height:680 });
      assert.ok(await input.isVisible());
      assert.ok(!(await page.locator('main').innerText()).includes('1/2'));
      await screen('start-' + width);
      await answer('2/0');
      assert.match(await page.locator('#message').textContent(), /ноль/);
      await answer('4/2');
      assert.equal(await page.locator('#message').textContent(), project.tasks[0].feedback);
      await click('hint');
      assert.equal(await page.locator('#hintText').innerText(), project.tasks[0].hint);
      await screen('mistake-' + width);
      await input.fill('0');
      await page.getByLabel('Запятая').tap();
      await input.press('5');
      await page.getByRole('button', { name:'Проверить' }).tap();
      assert.match(await page.locator('#correct').innerText(), /0,5 = 1\/2/);
      assert.deepEqual(await page.locator('#model div').allTextContents(), ['1/2','5/10']);
      await screen('correct-' + width);
      await click('next');
      await answer('0.3333333333333333');
      assert.match(await page.locator('#message').textContent(), /Пока/);
      await input.fill('1');
      await page.getByLabel('Черта дроби').tap();
      await input.press('3');
      await input.press('Enter');
      await click('next');
      await answer('');
      await input.fill('0.5');
      await page.getByLabel('Сменить знак').tap();
      await input.press('Enter');
      await click('next');
      assert.deepEqual((await page.locator('#explanation').innerText()).match(/\d+/g), ['1','1','1']);
      await screen('finish-' + width);
      await click('again');
    }
    const hostile = '</script><img src=x onerror="throw 1"><script>throw 2</script>';
    const payload = html({ title:hostile, tasks:[{ question: hostile, hint:hostile, answer:'0', explanation:hostile }] });
    await page.setContent('<iframe sandbox="allow-scripts" width="280"></iframe>');
    await page.locator('iframe').evaluate((frame, src) => { frame.srcdoc = src; }, payload);
    const preview = page.frameLocator('iframe');
    assert.equal(await preview.locator('h1').innerText(), hostile);
    await preview.locator('#hint').click();
    assert.equal(await preview.locator('#hintText').innerText(), hostile);
    await preview.locator('#answer').fill('0');
    await preview.locator('#answer').press('Enter');
    assert.equal(await preview.locator('#explanation').innerText(), hostile);
    assert.equal(await preview.locator('img').count(), 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(network, []);
    console.log('PASS author player: exact answers, offline HTML, six widths, feedback, replay, safe preview');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
