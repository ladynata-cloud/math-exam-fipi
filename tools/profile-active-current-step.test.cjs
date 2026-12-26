'use strict';
// A repeated number belongs to the preceding question. The next action must
// produce the value requested now, before the final operation is allowed.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const dir = path.join(__dirname, '../ege-profil/rehearsal');
const { feedback } = require(path.join(dir, 'practice.js'));

function check(bank, skill, step, expected, requireText, premature, verify) {
  const make = require(path.join(dir, bank + '-transfer.js'))[skill];
  for (let i = 0; i < 3; i++) {
    test(skill + ' · условие ' + (i + 1) + ' · повтор перед шагом ' + (step + 1), () => {
      const q = make(i);
      const old = q.steps[step - 1][2];
      const goal = expected[i];
      assert.equal(q.steps[step][2], goal);
      for (const hint of [false, true]) {
        const action = feedback(q, String(old).replace('.', ','), step, hint);
        assert.equal(action.help, true);
        const text = action.message;
        for (const word of requireText) assert.match(text, word);
        assert.doesNotMatch(text, premature);
        if (verify) verify(text, i, q);
        assert.equal(feedback(q, String(goal), step, hint), null);
        if (step < q.steps.length - 1) assert.ok(feedback(q, String(q.answer), step, hint));
      }
    });
  }
}

check('vector', 'vAngle', 1, [1/2, -1/2, 1/2],
  [/только косинус/, /60°/], /домнож|умножь|произведение на/,
  (text, i) => { if (i === 1) assert.match(text, /120°.*знак/); });
check('arrow', 'arCollapse', 1, [2, 3, 1],
  [/оба сдвига/, /номер варианта/], /какое расстояние/i);
check('solid', 'soConeArea', 2, [4**2, 6**2, 7**2],
  [/площадь основания/, /радиус в квадрат/], /прибавь|добавь|сложи/i);
check('solid', 'soCylinderArea', 2, [2*3**2, 2*5**2, 2*4**2],
  [/двух оснований/, /удвой/, /квадрат/], /прибавь|добавь|сложи/i);
check('solid', 'soJoin', 1, [4**2*6/3, 3**2*9/3, 5**2*12/3],
  [/только объём конуса/, /квадрат радиуса/, /раздели на три/], /прибавь|добавь|сложи/i);
check('chance', 'pTotal', 1, [15*80/10000, 30*75/10000, 65*2/10000],
  [/первого случая/, /умножь/i], /затем учти|добавь|сложи/i,
  (text, i) => assert.ok(text.includes(['0,15 на 0,8', '0,3 на 0,75', '0,65 на 0,02'][i])));
check('chance', 'pTotal', 2, [85*4/10000, 70*5/10000, 35*14/10000],
  [/второго случая/, /умножь/i], /прибавь|добавь|сложи/i,
  (text, i) => assert.ok(text.includes(['0,85 на 0,04', '0,7 на 0,05', '0,35 на 0,14'][i])));
check('applied', 'aBrake', 1, [16**2-4*39, 20**2-4*84, 18**2-4*77],
  [/пути/, /дискриминант/, /b² − 4c/], /корни|выбери время/i);
check('graph', 'dInterval', 1, [-3, -1, -2],
  [/абсциссу/, /знаки/, /одинаковы/], /недостаточно|исключи/i);
check('applied', 'aMotion', 1, [240*20, 12*2, 60*10/0.5],
  [/длину пути/, /разность скоростей/, /раздели.*разниц/], /вычти время/i);
check('applied', 'aMotion', 2, [140, 10, 70],
  [/квадрат разности скоростей/, /корень/], /реши .*уравнение/i);
check('applied', 'aProduction', 1, [27, 132, 72],
  [/квадрат разности выработок/, /корень/], /реши .*уравнение/i);
check('extrema', 'eEnds', 1, [-2, 1, 4],
  [/расстояния/, /координату/, /дальн/], /направлению ветвей/i);
check('extrema', 'eCubic', 2, [1-12+7, 1-27+5, 1-48+9],
  [/левого конца/, /подставь/i, /саму функцию/], /сравни/i);
check('extrema', 'eTrig', 1, [1, -1, 0.5],
  [/окружности/, /ординату/], /какое значение синуса нужно искать/i,
  (text, i) => assert.match(text, i === 1 ? /нижн/ : /верхн/));

// Exercise the public button. Opening a number keeps its normal target unless
// the last pending exercise belongs to that very number.
test('№1–12 · возврат к ошибке через кнопку номера без подмены входа из урока', async () => {
  const { chromium } = require('playwright');
  const fs = require('node:fs');
  const browser = await chromium.launch();
  const root = path.resolve(__dirname, '..');
  const origin = 'http://localhost';
  const base = origin + '/ege-profil/start/';
  const ids = ['gShare', 'vCos', 'sHeight', 'pCount', 'pGiven', 'lLog',
    'rRatio', 'dInterval', 'aVoltage', 'aCompare', 'fShift', 'eTrig'];
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' });
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
      if (u.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({ path: file });
    });
    const dialog = page.locator('[data-profile-practice] dialog[open]');
    const menu = dialog.locator('select');
    const field = dialog.locator('#value');
    const selectSkill = async id => {
      await menu.selectOption(id);
      // Each selection loads its bank before it replaces the previous form.
      await dialog.locator('select:enabled').waitFor();
      assert.equal(await menu.inputValue(), id);
    };
    const close = async () => {
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached' });
      assert(await page.evaluate(() => document.activeElement?.hasAttribute('data-rehearse')));
    };
    const open = async n => {
      await page.locator('[data-rehearse="' + n + '"]').first().press('Enter');
      await menu.waitFor();
      return menu.inputValue();
    };
    for (const [index, id] of ids.entries()) {
      const n = String(index + 1);
      await page.goto(base + '#fipi/2027/' + n);
      assert.equal(await open(n), n);
      await selectSkill(id);
      await field.fill('999999999');
      await field.press('Enter');
      const message = await dialog.locator('#message').textContent();
      assert.match(message, /Проверь первый шаг/, id);
      await close();
      if (index % 2) await page.reload();
      assert.equal(await open(n), id);
      assert.equal(await field.inputValue(), '999999999');
      assert.equal(await dialog.locator('#message').textContent(), message);
      assert.match(await dialog.locator('.eyebrow').textContent(), /с помощью/);
      await close();
    }
    await page.goto(base + '#fipi/2027/2');
    assert.equal(await open('2'), '2');
    await selectSkill('arCollapse');
    await dialog.getByText('Подсказка к первому шагу', { exact: true }).press('Enter');
    await field.fill('4');
    await field.press('Enter');
    await field.fill('4');
    await field.press('Enter');
    await close();
    await page.reload();
    assert.equal(await open('2'), 'arCollapse');
    assert.match(await dialog.locator('#message').textContent(), /номер варианта/);
    await field.fill('2');
    await field.press('Enter');
    assert.match(await dialog.locator('#status').textContent(), /с помощью/);
    await close();
    assert.equal(await open('2'), '2');
    await selectSkill('arCollapse');
    await dialog.getByText('Решить другую задачу', { exact: true }).press('Enter');
    await close();
    assert.equal(await open('2'), 'arCollapse');
    assert.equal(await field.inputValue(), '');
    assert.doesNotMatch(await dialog.locator('.eyebrow').textContent(), /с помощью/);
    await close();
    await page.goto(base + '#lesson/vec-dot');
    await page.locator('[data-rehearse]').first().press('Enter');
    assert.equal(await menu.inputValue(), 'vDot');
  } finally {
    await browser.close();
  }
});

test('№2 · медленная смена навыка не изменяет оставленный черновик', async () => {
  const { chromium } = require('playwright');
  const fs = require('node:fs');
  const browser = await chromium.launch();
  const root = path.resolve(__dirname, '..');
  const origin = 'http://localhost';
  try {
    for (const fail of [true, false]) {
      const page = await browser.newPage({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' });
      let release;
      const wait = new Promise(resolve => { release = resolve; });
      await page.route('**/*', async route => {
        const u = new URL(route.request().url());
        const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
        if (u.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
        if (u.pathname.endsWith('/vector-transfer.js')) {
          await wait;
          if (fail) return route.abort();
        }
        return route.fulfill({ path: file });
      });
      await page.goto(origin + '/ege-profil/start/#fipi/2027/2');
      await page.locator('[data-rehearse="2"]').first().press('Enter');
      const dialog = page.locator('[data-profile-practice] dialog[open]');
      const menu = dialog.locator('select');
      const field = dialog.locator('#value');
      await field.fill('12');
      try {
        await menu.selectOption('vAngle');
        assert(await menu.isDisabled());
        assert(await dialog.locator('main').evaluate(el => el.inert));
        const box = await field.boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + 10);
        await page.keyboard.type('8');
        assert.equal(await field.inputValue(), '12');
      } finally {
        release();
      }
      await dialog.locator('select:enabled').waitFor();
      assert.equal(await menu.inputValue(), fail ? '2' : 'vAngle');
      assert.equal(await field.inputValue(), fail ? '12' : '');
      assert.equal(await page.evaluate(() =>
        JSON.parse(localStorage.getItem('mathexam.profile.rehearsal.v1.2')).draft), '12');
      assert.equal(await dialog.locator('main').evaluate(el => el.inert), false);
      if (fail) {
        assert.match(await dialog.locator('.notice').textContent(), /Не удалось/);
        await field.fill('29');
        assert.equal(await field.inputValue(), '29');
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('№2 · недоступный навык и конфликт двух вкладок при загрузке', async () => {
  const { chromium } = require('playwright');
  const fs = require('node:fs');
  const root = path.resolve(__dirname, '..');
  const origin = 'http://localhost';
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' });
    let missing = false, release;
    const pending = new Promise(resolve => { release = resolve; });
    await page.route('**/*', async route => {
      const u = new URL(route.request().url());
      const file = path.resolve(root, '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''));
      if (u.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
      if (missing && u.pathname.endsWith('/arrow-transfer.js')) return route.abort();
      if (u.pathname.endsWith('/vector-transfer.js')) {
        await pending;
        return route.abort();
      }
      return route.fulfill({ path: file });
    });
    const dialog = page.locator('[data-profile-practice] dialog[open]');
    const menu = dialog.locator('select');
    const field = dialog.locator('#value');
    const button = page.locator('[data-rehearse="2"]').first();
    const key = 'mathexam.profile.rehearsal.v1.arCollapse';
    const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    await page.goto(origin + '/ege-profil/start/#fipi/2027/2');
    await button.press('Enter');
    await menu.selectOption('arCollapse');
    await dialog.locator('select:enabled').waitFor();
    await field.fill('12');
    const before = await read();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    missing = true;
    await page.reload();
    await button.press('Enter');
    await page.locator('[data-rehearse="2"]:not([aria-busy])').first().waitFor();
    assert(await dialog.isVisible(), 'Unavailable saved bank must not block the ordinary example');
    assert.equal(await menu.inputValue(), '2');
    assert.deepEqual(await read(), before);
    assert.equal(await page.evaluate(() => localStorage.getItem('mathexam.profile.rehearsal.last')), 'arCollapse');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    missing = false;
    await button.press('Enter');
    assert.equal(await menu.inputValue(), 'arCollapse');
    assert.equal(await field.inputValue(), '12');
    // A previous or unreadable version may have more steps than this bank.
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    const displaced = { ...before, step: 99, stage: 'steps', help: true, work: '7' };
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [key, displaced]);
    await page.reload();
    await button.press('Enter');
    await dialog.waitFor();
    assert.deepEqual(await read(), displaced, 'Automatic entry must not rewrite unrecognised work');
    assert.equal(await menu.inputValue(), '2');
    assert.equal(await page.evaluate(() => localStorage.getItem('mathexam.profile.rehearsal.last')), 'arCollapse');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [key, before]);
    await button.press('Enter');
    assert.equal(await menu.inputValue(), 'arCollapse');
    assert.equal(await field.inputValue(), '12');
    // Simulate the write of another tab between input events.
    await page.evaluate(k => {
      const state = JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify({ ...state, draft: '28' }));
    }, key);
    await field.fill('13');
    const restore = dialog.getByText('Открыть сохранённый шаг', { exact: true });
    await restore.waitFor();
    try {
      await menu.selectOption('vAngle');
      assert(await menu.isDisabled());
      assert(await restore.isDisabled());
      assert(await dialog.locator('main').evaluate(el => el.inert));
    } finally {
      release();
    }
    await dialog.locator('select:enabled').waitFor();
    assert.equal(await menu.inputValue(), 'arCollapse');
    assert(await dialog.locator('main').evaluate(el => el.inert));
    assert.equal((await read()).draft, '28');
    await restore.press('Enter');
    assert.equal(await field.inputValue(), '28');
    assert.equal(await dialog.locator('main').evaluate(el => el.inert), false);
  } finally {
    await browser.close();
  }
});
