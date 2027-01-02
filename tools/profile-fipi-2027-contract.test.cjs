'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {JSDOM, ResourceLoader, VirtualConsole} = require('jsdom');
const {resolvePublicScript} = require('./public-page-script.cjs');
const map = require('../ege-profil/exam-map.js');
const root = path.resolve(__dirname, '..');
const start = ['geometry', 'stereo', 'algebra', 'probability', 'equations', 'functions', 'applied', 'finance', 'readiness', 'vector-basics']
  .flatMap(name => require('../ege-profil/start/' + name + '-data.js'));
const partTwo = ['algebra', 'geometry', 'models'].flatMap(name => require('../ege-profil/part-two/content-' + name + '.js'));
const digest = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const plain = value => JSON.parse(JSON.stringify(value));
const pause = () => new Promise(resolve => setTimeout(resolve, 5));

async function boot(area, hash, saved = []) {
  const file = path.join(root, 'ege-profil', area, 'index.html');
  const dom = new JSDOM(fs.readFileSync(file, 'utf8'), {url: 'https://mathexam.space/ege-profil/' + area + '/' + hash, runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window;
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  saved.forEach(([key, value]) => w.localStorage.setItem(key, value));
  for (const script of w.document.querySelectorAll('script[src]')) {
    const src = script.getAttribute('src');
    if (src.startsWith('/assets/')) continue;
    w.eval(fs.readFileSync(resolvePublicScript(root, path.dirname(file), src), 'utf8'));
  }
  await pause();
  if (w.ProfilePartTwoApp) await w.ProfilePartTwoApp.store.flush();
  return dom;
}
async function go(w, hash) {
  w.location.hash = hash;
  await pause();
  if (w.ProfilePartTwoApp) await w.ProfilePartTwoApp.store.flush();
}
function lessonLinks(w, ids) {
  const hrefs = [...w.document.querySelectorAll('main a[href]')].map(link => link.getAttribute('href'));
  for (const id of ids) assert(hrefs.some(href => href.includes('/' + id)), 'Actual lesson remains reachable: ' + id);
}

async function delayedMapConsumers(file, {supplied = false, reversed = false, fail = false, preFailed = false, late = false} = {}) {
  const url = 'https://mathexam.space/' + file;
  const page = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'), {url});
  // Use the real consumers, order, URLs and data attributes from each unchanged
  // page. This isolates their dependency contract from unrelated trainer code.
  let tags = [...page.window.document.querySelectorAll('script[src]')].filter(script =>
    /\/ege-profil\/(?:start\/course-links|skill-map(?:-data)?)\.js$/.test(new URL(script.src).pathname));
  assert.equal(tags.length, 3, file);
  if (reversed) tags = [tags[1], tags[2], tags[0]];
  const attributes = tags.map(script => [...script.attributes].map(attribute => [attribute.name, attribute.value]));
  const html = '<html><head>' + (supplied ? '<script ' + (preFailed ? 'defer' : 'async') + ' src="/ege-profil/exam-map.js?v=20261115-fipi-map"></script>' : '') +
    (late ? '' : tags.map(script => script.outerHTML).join('')) + '</head><body><h1>Учебная тема</h1></body></html>';
  page.window.close();
  const pending = [], errors = [];
  class Loader extends ResourceLoader {
    fetch(request) {
      const pathname = new URL(request).pathname;
      if (pathname === '/ege-profil/exam-map.js') {
        const waiting = new Promise((resolve, reject) => pending.push({resolve, reject}));
        waiting.abort = () => {}; // JSDOM may close after a dependency assertion fails.
        if (preFailed) pending[pending.length - 1].reject(new Error('Intentional earlier registry transport failure'));
        return waiting;
      }
      assert.match(pathname, /\/ege-profil\/(?:start\/course-links|skill-map(?:-data)?)\.js$/);
      return Promise.resolve(fs.readFileSync(path.join(root, pathname)));
    }
  }
  const console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(html, {url, runScripts: 'dangerously', resources: new Loader(), virtualConsole: console});
  const w = dom.window;
  try {
    await new Promise(resolve => w.document.addEventListener('DOMContentLoaded', resolve, {once: true}));
    if (late) {
      if (w.document.readyState !== 'complete') await new Promise(resolve => w.addEventListener('load', resolve, {once: true}));
      assert.equal(w.document.readyState, 'complete');
      for (const list of attributes) {
        const script = w.document.createElement('script');
        for (const [name, value] of list) script.setAttribute(name, value);
        await new Promise((resolve, reject) => {
          script.addEventListener('load', resolve, {once: true});
          script.addEventListener('error', () => reject(new Error('Consumer failed to load')), {once: true});
          w.document.head.append(script);
        });
      }
    }
    assert.equal(pending.length, 1, file + ': one pending map request');
    assert.equal([...w.document.querySelectorAll('script[src]')].filter(script =>
      new URL(script.src).pathname === '/ege-profil/exam-map.js').length, 1, file + ': one map script');
    assert.equal(w.ProfileExamMap, undefined, 'The registry is still unavailable');
    assert(w.ProfileExamMapReady && typeof w.ProfileExamMapReady.then === 'function', 'Consumers share readiness');
    if (preFailed) assert.equal(errors.length, 1, 'The supplied script failed before the consumers subscribed');
    else if (fail) pending[0].reject(new Error('Intentional registry transport failure'));
    else pending[0].resolve(fs.readFileSync(path.join(root, 'ege-profil/exam-map.js')));
    const registry = await w.ProfileExamMapReady;
    await pause();
    if (fail || preFailed) {
      assert.equal(registry, null, 'A failed request cannot report a loaded registry');
      assert.equal(w.ProfileExamMap, undefined);
      assert.equal(errors.length, 1, 'The transport error remains observable');
      assert.match(errors[0].message, /Could not load script/);
    } else {
      assert.equal(registry, w.ProfileExamMap);
      assert.equal(registry.entries.length, 19);
      assert.deepEqual(errors, []);
    }
    assert.equal(pending.length, 1, 'No second request after settlement');
    assert.equal(w.document.querySelectorAll('#profile-course-nav').length, 1);
    assert.equal(w.document.querySelectorAll('[data-profile-skill-trigger]').length, 1);
  } finally {
    // Settle every pending request even when an assertion exposes a duplicate.
    for (const request of pending) request.resolve(fs.readFileSync(path.join(root, 'ege-profil/exam-map.js')));
    w.close();
  }
}

test('H02 unchanged nested pages share one delayed map request across navigation and skill maps', {timeout: 5000}, async () => {
  for (const file of ['ege-profil/trainers/stereo/index.html', 'ege-profil/trainers/stereo/trainer.html', 'ege-profil/trigonometry/index.html']) {
    await delayedMapConsumers(file);
  }
  await delayedMapConsumers('ege-profil/trainers/stereo/trainer.html', {reversed: true});
  await delayedMapConsumers('ege-profil/trainers/stereo/trainer.html', {supplied: true});
});

test('H02 failed map loading stays observable without duplicate requests or false readiness', {timeout: 5000}, async () => {
  await delayedMapConsumers('ege-profil/trainers/stereo/trainer.html', {fail: true});
});

test('H02 an earlier failed deferred map settles for consumers before and after window load', {timeout: 5000}, async () => {
  await delayedMapConsumers('ege-profil/trainers/stereo/trainer.html', {supplied: true, preFailed: true});
  await delayedMapConsumers('ege-profil/trainers/stereo/trainer.html', {supplied: true, preFailed: true, late: true});
});

test('H02 official registry has exactly 19 positions, correct parts and 32 primary points', () => {
  assert.deepEqual(map.entries.map(entry => entry.number), Array.from({length: 19}, (_, i) => i + 1));
  assert.equal(new Set(map.entries.map(entry => entry.id)).size, 19);
  // Independent expected subject order from the approved FIPI/H02 table.
  assert.deepEqual(map.entries.map(entry => entry.id), [
    'planimetry', 'vectors', 'stereometry', 'probability', 'compound-probability',
    'equations', 'expressions', 'derivative', 'formulas', 'word-problems', 'functions', 'extrema',
    'part-two-equations', 'part-two-stereometry', 'inequalities', 'finance', 'part-two-planimetry', 'parameters', 'numbers'
  ]);
  assert.deepEqual(map.entries.filter(entry => entry.source === 'start').map(entry => [entry.number, entry.legacyStart]),
    [[1,1],[2,2],[3,3],[4,4],[5,5],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,9],[16,13]]);
  assert.deepEqual(map.entries.filter(entry => entry.part === 1).map(entry => entry.number), Array.from({length: 12}, (_, i) => i + 1));
  assert.deepEqual(map.entries.filter(entry => entry.part === 2).map(entry => entry.points), [2, 3, 2, 2, 3, 4, 4]);
  assert.equal(map.entries.reduce((sum, entry) => sum + entry.points, 0), 32);
  assert.deepEqual(map.extras.map(entry => entry.id), ['random-variables', 'optimization']);
  const startIds = new Set(start.map(lesson => lesson.id)), partIds = new Set(partTwo.map(lesson => lesson.id));
  for (const entry of [...map.entries, ...map.extras]) {
    assert(Object.isFrozen(entry) && Object.isFrozen(entry.lessonIds));
    assert(entry.lessonIds.includes(entry.entry));
    for (const id of [...entry.lessonIds, ...entry.preparationIds]) assert((entry.source === 'start' ? startIds : partIds).has(id), entry.id + ' -> ' + id);
    assert.equal(map.topic(entry.id), entry);
    assert.equal(map.href(entry), '/ege-profil/' + entry.source + '/' + map.hash(entry));
  }
  for (const value of [0, 20, -1, 1.5, NaN, Infinity, '01', '1e1', ' 1', '1/2', {}, null]) assert.equal(map.get(value), null);
});

test('H02 legacy routing identities preserve their subjects and the split calculus group', () => {
  assert.equal(map.fromLegacyStart(6).id, 'random-variables');
  assert.equal(map.fromLegacyStart(7).number, 6);
  assert.equal(map.fromLegacyStart(8).number, 7);
  assert.equal(map.fromLegacyStart(13).number, 16);
  assert.equal(map.fromLegacyStart(16).number, 15);
  assert.deepEqual(map.fromLegacyStart(9).lessonIds, start.filter(lesson => lesson.position === 9).map(lesson => lesson.id));
  assert.equal(map.forLesson('calc-extreme').number, 12);
  assert.equal(map.forLesson('calc-tangent').number, 8);
  assert.equal(map.forLesson('calc-value').number, 8);
  assert.equal(map.forLesson('calc-integral').number, 8);
  assert.deepEqual(map.topic('integral').lessonIds, ['calc-integral']);
  assert.equal(map.get(16).lessonIds.length, 16);
  assert.equal(map.fromLegacyPartTwo(17).id, 'optimization');
  assert.deepEqual([14, 15, 16, 18, 19, 20].map(number => map.fromLegacyPartTwo(number).number), [13, 14, 15, 17, 18, 19]);
});

function restorePlaneEdition(bank) {
  const lessons = bank.filter(lesson => lesson.exam === 18); // Legacy key for FIPI 2027 №17.
  const tasks = lessons.flatMap(lesson => lesson.tasks);
  const byId = new Map([...lessons, ...tasks].map(row => [row.id, row]));
  assert.equal(lessons.length, 6);
  assert.equal(tasks.length, 36);
  assert.equal(byId.size, 42);
  // This seal is identical for the reviewed bank and 80ca03e. It covers
  // order, routing identities, givens, step keys, final keys and formats.
  const keys = () => digest(lessons.map(l => [l.id, l.exam, l.tasks.map(t =>
    [t.id, t.meta, t.steps.map(s => [s.answers, s.answerFormat]), t.final])]));
  const previousKeys = '2a93103151dcc572e4fe4c1bd25946bfedd177c3bb592d0f00dc6fd332e9a4ff';
  assert.equal(keys(), previousKeys);

  // Only the previous strings, grouped by field and ID. Never replace
  // whole tasks, steps, proof objects, answer arrays or lesson lists.
  const seen = new Set();
  for (const [field, before, ids] of require('./fixtures/profile-plane-previous.json')) {
    assert.equal(typeof before, 'string');
    assert(Array.isArray(ids) && ids.length > 0);
    for (const id of ids) {
      const row = byId.get(id);
      const name = id + ':' + field;
      assert(row && !seen.has(name), name);
      seen.add(name);
      if (lessons.includes(row)) assert.match(field, /^theory\.[0-2]$/);
      else assert.match(field, /^(?:diagram|prompt|proof\.(?:prompt|criteria\.[0-2])|solution\.[0-2]|steps\.[0-2]\.(?:hint|explanation))$/);
      if (field === 'prompt') assert.match(id, /^p2-18-cyclic-[1-6]$/);
      if (field === 'diagram') assert.match(before, /^<svg /);
      const path = field.split('.');
      const key = path.pop();
      const target = path.reduce((node, part) => node[part], row);
      assert.equal(typeof target[key], 'string', name);
      assert.notEqual(target[key], before, name);
      target[key] = before;
    }
  }
  assert.equal(seen.size, 362);

  // Only these four families added figures. The bisector derivation now
  // explains its last algebraic transition on a separate fourth line.
  for (const task of tasks) {
    const hasFigures = /^p2-18-(?:similarity|tangents|cyclic|cevians)-[1-6]$/.test(task.id);
    assert.equal(Object.hasOwn(task, 'solutionFigures'), hasFigures, task.id);
    if (hasFigures) {
      assert(Array.isArray(task.solutionFigures) && task.solutionFigures.length);
      delete task.solutionFigures;
    }
    if (/^p2-18-bisector-[1-6]$/.test(task.id)) {
      assert.equal(task.solution.length, 4);
      assert.equal(typeof task.solution.pop(), 'string');
    }
  }
  assert.equal(keys(), previousKeys);
}

// Restore only the 72 edited text fields in the 16 №7 problems. The earlier
// wording is generated from the same untouched parameters and step answers.
function restoreAlgebraWording(lessons) {
  const tasks = new Map(lessons.flatMap(l => l.tasks).map(t => [t.id, t]));
  let edits = 0;
  function restore(record, field, previous) {
    assert.equal(typeof record[field], 'string');
    assert.notEqual(record[field], previous);
    record[field] = previous;
    edits++;
  }
  for (let i = 1; i <= 6; i++) {
    const angle = tasks.get(`trig-angle-${i}`);
    restore(angle.steps[2], 'retry', `Не берите угол из предыдущего шага: там мы нашли только луч. Для ответа нужно ${angle.meta.degrees}/180, без символа π.`);
    const special = tasks.get(`trig-special-${i}`);
    const {meta: {degrees, fn, scaleLabel}, steps, answer} = special;
    const positive = steps[2].answer === 1;
    const magnitude = scaleLabel === '2' ? '1/2' : `${scaleLabel}/2`;
    restore(steps[1], 'hint', 'Во II четверти вычтите угол из 180°; в III — вычтите 180° из угла; в IV — угол из 360°.');
    restore(steps[2], 'prompt', `Какой знак имеет ${fn} этого угла? Введите 1 или −1.`);
    restore(steps[2], 'hint', 'Синус — y, косинус — x. Посмотрите, по какую сторону нужной оси находится точка.');
    restore(steps[2], 'why', 'Сначала выбираем знак и только после этого умножаем точное значение.');
    restore(steps[2], 'retry', 'Синус положителен сверху, косинус — справа. Отрицательный угол сам по себе не означает отрицательное значение любой функции.');
    restore(steps[3], 'hint', 'Откройте таблицу в теории: найдите строку с острым углом и столбец нужной функции. Корень можно ввести как √2/2 или sqrt(2)/2.');
    restore(steps[3], 'why', 'Симметрия сохраняет этот модуль. Знак исходного угла добавим при умножении.');
    restore(steps[4], 'why', 'В ответ идёт значение всего произведения, включая множитель перед функцией.');
    restore(steps[4], 'retry', `Одного знака или табличного значения недостаточно. Умножьте ${positive ? '' : '−'}${magnitude} на ${scaleLabel}; знак сохраните.`);
    restore(special, 'explanation', `Угол ${degrees}° задаёт тот же луч, что ${steps[0].answer}°. Опорный острый угол — ${steps[1].answer}°, знак ${fn} — ${positive ? 'плюс' : 'минус'}. Подставив табличное значение и сократив произведение корней, получаем ${answer}.`);
  }
  for (const id of ['algebra-cosine-1', 'algebra-cosine-4']) {
    restore(tasks.get(id).steps[4], 'why', 'В исходном задании нужен сам косинус, поэтому учитываем и корень, и четверть.');
  }
  const powers = tasks.get('expr-powers-6'), logs = tasks.get('expr-logarithms-2');
  for (const task of [powers, logs]) restore(task.steps[2], 'why', `Значение выражения: ${task.answer}.`);
  restore(powers, 'explanation', '(3^(−1) · 3^(4))/3^(2) = 3^(−1 + (4) − (2)) = 3^(1) = 3.');
  restore(logs, 'explanation', '3^4 = 81, значит log₃81 = 4. 3^2 = 9, значит log₃9 = 2. Поэтому ответ 4 − 2 = 2. Основание 3 > 0 и не равно 1; оба аргумента положительны.');
  assert.equal(edits, 72);
}

// Restore exactly 34 text fields for №9–10. The full digest immediately
// before and after this inverse also covers every numeric and structural field.
function restoreAppliedWording(lessons) {
  const tasks = new Map(lessons.flatMap(l => l.tasks).map(t => [t.id, t]));
  let edits = 0;
  function restore(record, field, previous) {
    assert.equal(typeof record[field], 'string');
    assert.notEqual(record[field], previous);
    record[field] = previous;
    edits++;
  }
  function restoreWhy(task, index, text) {
    restore(task.steps[index], 'why', text);
    restore(task, 'explanation', task.steps.map(s => s.why).join(' '));
  }
  const motion = lessons.find(l => l.id === 'applied-motion');
  const work = lessons.find(l => l.id === 'applied-work');
  restore(motion, 'intro', motion.intro.replace('72 · 6 : 2</b>. Вычисли правую часть, раскрой скобки и перенеси число влево. Получится квадратное уравнение.',
    '72 · 6 : 2 = 216</b>. Теперь раскрываем скобки и переносим 216 влево: x² + 6x − 216 = 0. Дроби исчезли; осталось знакомое квадратное уравнение.'));
  restore(work, 'intro', work.intro
    .replace('Чтобы найти долю работы за час, раздели единицу на время всей работы в часах.', 'Если всю работу делают за 6 часов, за час выполняют 1/6 работы.')
    .replace('тратит на заказ на 1 ч меньше.', 'заканчивает на 1 ч раньше.')
    .replace('120 · 4 : 1</b>. Вычисли правую часть, раскрой скобки и перенеси число влево.', '120 · 4 : 1 = 480</b>. После раскрытия скобок получаем x² + 4x − 480 = 0.'));
  for (const suffix of ['', '-new']) {
    const get = name => tasks.get('applied-' + name + suffix);
    const heat = get('formula-heat');
    restore(heat.diagram.rows[1], 'name', 'Теплоёмкость c');
    restore(heat.steps[0], 'hint', 'Два первых множителя — теплоёмкость и масса.');
    restoreWhy(heat, 0, `c · m = ${heat.steps[0].answer}.`);
    const brake = get('limit-braking');
    const {speed, distance} = brake.meta;
    restore(brake.diagram, 'target', 'Время до остановки t, с');
    restore(brake.steps[0], 'prompt', `Подставляем S = ${distance}: ${speed}t − 1t² = ${distance}. Делим на 1 и переносим всё влево: t² − ${speed}t + ${distance} = 0. Вычисли дискриминант: ${speed}² − 4 · ${distance}.`);
    restore(brake.steps[2], 'hint', `Второй корень равен ${speed - brake.answer}. Автомобиль остановится через ${speed / 2} с, поэтому второй корень не подходит.`);
    const joint = get('work-joint'), missing = get('work-missing');
    restore(joint.steps[0], 'prompt', `Какую долю бассейна заполняет первый насос за час? Запиши 1/${joint.meta.first}.`);
    restore(joint.steps[0], 'hint', 'Весь бассейн принимаем за 1.');
    restore(joint.steps[1], 'prompt', `Какую долю бассейна заполняет второй насос за час? Запиши 1/${joint.meta.second}.`);
    restore(missing.steps[0], 'prompt', `Какую долю резервуара трубы наполняют вместе за час? Запиши 1/${missing.meta.joint}.`);
    restore(missing.steps[0], 'hint', 'Весь резервуар — одна работа.');
    const production = get('work-production');
    const {amount, difference, gap} = production.meta;
    restore(production, 'prompt', `Два мастера по отдельности выполняют заказ из ${amount} деталей. Первый делает на ${difference} детали в час больше и заканчивает на ${gap} ч раньше второго. Производительность постоянна. Сколько деталей в час делает второй мастер?`);
    const mix = get('mixture-mix');
    restoreWhy(mix, 4, `Нужно ${mix.answer} кг ${mix.meta.low}%-го раствора.`);
  }
  restoreWhy(tasks.get('applied-mixture-two-new'), 5, 'Взяли 24 кг 20%-го раствора.');
  assert.equal(edits, 34);
}

// Only the reviewed №6 text fields can differ from the sealed START bank.
function restoreEquationWording(lessons) {
  const tasks = new Map(lessons.flatMap(l => l.tasks).map(t => [t.id, t]));
  let edits = 0;
  function restore(record, field, previous) {
    assert.equal(typeof record[field], 'string');
    assert.notEqual(record[field], previous);
    record[field] = previous;
    edits++;
  }
  for (let i = 1; i <= 6; i++) {
    const pole = ['2', '−0,5', '7', '4/3', '2,5', '4,5'][i-1];
    restore(tasks.get(`eq-rational-${i}`).steps[0], 'why', `ОДЗ: x ≠ ${pole}. При этом x дробь не определена.`);
    const {meta:{base, a, b, power}, steps} = tasks.get(`algebra-logarithmic-${i}`);
    const arg = base ** power;
    restore(steps[0], 'retry', `Для границы решите ${a}x = ${-b}: разделите ${-b} на ${a}. Нельзя просто потребовать x > 0: положительным должен быть весь аргумент.`);
    restore(steps[1], 'retry', a>0 ? `Делим неравенство на положительное число ${a}: знак > сохраняется. Граница не включается.` : `Делим неравенство на отрицательное число ${a}: знак > меняется на <. Граница не включается.`);
    restore(steps[2], 'hint', 'Нулевой показатель даёт 1; отрицательный — число, обратное соответствующей положительной степени.');
    restore(steps[2], 'retry', `Нужно возвести ${base} в степень ${power}, а не умножить эти числа. При отрицательной степени переверните дробь; при нулевой получите 1.`);
    if (Math.abs(a) === 1) restore(steps[4], 'prompt', `Теперь ${a}x = ${arg-b}. Найдите x, пока без проверки ОДЗ.`);
    if (a === 1) restore(steps[4], 'hint', `Разделите ${arg-b} на ${a}. Дробь можно ввести без округления.`);
    restore(steps[4], 'retry', `Нужен x, а не ${a}x. Делите обе части на ${a}; сохраните знак результата.`);
    restore(steps[6], 'hint', `Вернитесь к найденному x из уравнения ${a}x = ${arg-b}. Последний шаг проверял аргумент, а не искомое x.`);
    restore(steps[6], 'retry', `Не записывайте значение аргумента ${arg} вместо x. Решите ${a}x = ${arg-b} и введите x.`);
  }
  for (const id of ['eq-linear-3', 'eq-rational-1', 'eq-rational-5', 'eq-root-5', 'eq-root-6']) {
    const task = tasks.get(id), last = task.steps.at(-1);
    const suffix = last.why.match(/ (?:Корень здесь|Корень случайно|Здесь квадрат|Искомый x) [^.]*совпал.+$/u)?.[0];
    assert.ok(suffix, id);
    assert.ok(task.explanation.endsWith(suffix));
    restore(last, 'why', last.why.slice(0, -suffix.length));
    restore(task, 'explanation', task.explanation.slice(0, -suffix.length));
  }
  assert.equal(edits, 65);
}

// №8 changes eleven text fields. Use the literal prior wording before checking every older seal.
function restoreCalculusWording(lessons) {
  const lesson = id => lessons.find(l => l.id === id);
  const tasks = new Map(lessons.flatMap(l => l.tasks).map(t => [t.id, t]));
  let edits = 0;
  function restore(record, field, previous) {
    assert.equal(typeof record[field], 'string');
    assert.notEqual(record[field], previous);
    record[field] = previous;
    edits++;
  }
  restore(tasks.get('calc-tangent-2').steps[2], 'why', 'f′(0) = −1.');
  restore(tasks.get('calc-tangent-2'), 'explanation', 'По касательной: Δx = 4, Δy = −4. Поэтому f′(0) = (−4) / 4 = −1.');
  restore(tasks.get('calc-tangent-4').steps[2], 'why', 'f′(0) = 3.');
  restore(tasks.get('calc-tangent-4'), 'explanation', 'По касательной: Δx = 3, Δy = 9. Поэтому f′(0) = 9 / 3 = 3.');
  restore(lesson('calc-sign'), 'intro', '<p>Сначала прочитай подпись: здесь дан <b>y = f′(x)</b>.</p><p>Выше оси x: f′ > 0, сама функция возрастает. Ниже оси x: f′ < 0, сама функция убывает.</p><p><b>+ → −</b> означает максимум. <b>− → +</b> означает минимум. Если знак не сменился, экстремума нет.</p>');
  restore(lesson('calc-graph'), 'intro', '<p>Здесь дан график <b>самой функции y = f(x)</b>.</p><p>Двигаемся слева направо. График идёт вверх — производная положительна. Вниз — отрицательна. Касательная горизонтальна — производная равна нулю.</p><p>Функция может быть выше оси x и при этом убывать. Высота графика и знак производной — разные вещи.</p>');
  restore(lesson('calc-value'), 'intro', '<p>Для степеней: <b>(x²)′ = 2x</b>, <b>(x³)′ = 3x²</b>. Для числа: <b>(c)′ = 0</b>. Постоянный множитель сохраняется.</p><p>Ещё четыре правила: <b>(1/x)′ = −1/x²</b>; <b>(eˣ)′ = eˣ</b>; <b>(ln x)′ = 1/x</b> при x > 0; <b>(√x)′ = 1/(2√x)</b> при x > 0.</p><p>Чтобы найти f′(2), сначала запиши производную. Только потом подставь 2.</p>');
  restore(lesson('calc-value'), 'why', 'Значение функции f(x) и значение её производной f′(x) — разные числа.');
  restore(tasks.get('calc-value-3').steps[1], 'hint', 'Минус в формуле производной сохраняется.');
  restore(tasks.get('calc-value-6').steps[1], 'hint', 'Минус в формуле производной сохраняется.');
  restore(lesson('calc-special').prereq, 'text', '<p>√9 = 3. Число в нулевой степени равно 1. Для a/x сначала определяем ненулевой знаменатель.</p>');
  assert.equal(edits, 11);
}

// Restore only the four appended questions, the new retry prompts and the
// previous wording. All original IDs, task prompts, step keys and finals
// remain in place for every historical assertion below.
function restoreParameterEdition(lessons) {
  const group = lessons.filter(l => l.id.startsWith('param-'));
  assert.equal(group.length, 6);
  for (const l of group) {
    assert.equal(l.tasks.length, 6);
    for (const t of l.tasks) {
      for (const s of t.steps) {
        assert.ok(typeof s.revisit === 'string' && s.revisit.trim().length > 0);
        delete s.revisit;
      }
      if (l.id !== 'param-system') continue;
      const R = t.meta.R;
      assert.deepEqual(t.steps.slice(3).map(s=>s.answers), [[2*R*R], [0], [R*R], [-R-1]]);
      t.steps.splice(3, 4);
      t.steps[0].prompt = 'Сколько значений x даёт один корень t = |x| > 0?';
      t.steps[0].hint = 'Отметьте на оси все точки на расстоянии t от нуля. Проверьте, все ли возможные знаки x вы учли.';
      t.steps[0].explanation = 'Каждый положительный t даёт две точки системы.';
      t.steps[1].prompt = `При t = 0 необходимо a² = ${R*R}. Какое отрицательное значение a является кандидатом?`;
      t.steps[1].explanation = `Проверяем a = −${R} и a = ${R}.`;
      t.steps[2].hint = 'Ищем t > 0. Разделите 2t(t − ' + R + ') = 0 на 2t и решите оставшееся уравнение.';
      t.steps[2].explanation = `t = 0 даёт одну точку, t = ${R} — две: всего три.`;
      t.finalHints = [`Для нечётного числа точек нужен x = 0. Какая из возможностей a = ±${R} даёт ещё и положительный корень по t = |x|?`,
        'Найдите, сколько различных положительных корней может иметь квадратное уравнение по t = |x|. Сколько точек даёт каждый такой корень?'];
      t.solution = [
        `Положим t = |x| ≥ 0. Тогда t² + (t + a)² = ${R*R}, то есть 2t² + 2at + a² − ${R*R} = 0.`,
        `Для трёх точек необходим t = 0, значит a = ±${R}. При a = ${R} вторым корнем будет −${R}, он недопустим; остаётся одна точка.`,
        `При a = −${R} корни t = 0 и t = ${R}. Получаем (0; −${R}), (${R}; 0), (−${R}; 0): ровно три точки.`,
        `Квадратное уравнение даёт не более двух положительных t, то есть не более четырёх точек. При a = −6·${R}/5 оба корня положительны и различны: a² < 2R², a < 0, a² > R². Поэтому максимум четыре достижим.`
      ];
    }
  }
  const system = group.find(l=>l.id === 'param-system');
  system.title = 'Система с |x|: считать точки, а не корни замены';
  system.goal = 'Различать число неотрицательных корней замены и число решений исходной системы.';
  system.theory = [
    'После замены t = |x| нужно сохранить t ≥ 0.',
    'Корень t &gt; 0 даёт два значения x: ±t. Корень t = 0 даёт только одно.',
    'Для нечётного числа точек системы сначала проверьте возможность t = 0; затем считайте остальные допустимые корни.'
  ];
}

// Preserve the exact pre-guidance banks from #1094. The new seals include all
// fields and all extra conditions. Restore the earlier vectors before undoing literal copy changes.
function beforeCourseGuidance() {
  const banks = plain([start, partTwo, require('../ege-profil/part-two/content-finance.js')]);
  // №15. Seal the entire current Part Two bank before undoing only the
  // 36 follow-up blocks, six revised prompts and four appended explanations.
  assert.equal(digest(banks[1]), '15f791a930c9bbca548ad65fb94a2e0b03ab54bb2d0c65e1ad554d78bad73108');
  {
    const tasks = banks[1].filter(l => l.exam === 16).flatMap(l => l.tasks);
    assert.equal(tasks.length, 36);
    const prompts = [], explanations = [];
    for (const task of tasks) {
      assert.match(task.id, /^p16-(?:repeated-root|exponential-interval|fixed-log|variable-base|radical-inequality|cancelled-hole)-[1-6]$/);
      assert.deepEqual(Object.keys(task.followup), ['retry', 'fields']);
      assert.equal(task.followup.retry.length, task.steps.length);
      assert.equal(task.followup.fields.length, task.final.length);
      delete task.followup;
      if (!task.id.startsWith('p16-variable-base-')) continue;
      const step = task.steps[2];
      const match = /^При 0 < (.+?) < 1 и допустимом аргументе какой знак нужен между аргументом \((.+?)\) и основанием \(\1\)\? Совместимость условий проверим отдельно\.$/.exec(step.prompt);
      assert(match, task.id);
      step.prompt = `В случае 0 < ${match[1]} < 1 какой знак нужен между аргументом (${match[2]}) и основанием (${match[1]})?`;
      prompts.push(task.id);
      if (/[1236]$/.test(task.id)) {
        const suffix = ' Теперь проверим, совместимы ли условия на основание и аргумент.';
        assert(step.explanation.endsWith(suffix), task.id);
        step.explanation = step.explanation.slice(0, -suffix.length);
        explanations.push(task.id);
      }
    }
    assert.equal(prompts.length, 6);
    assert.equal(explanations.length, 4);
  }

  assert.equal(digest(banks[1]), '0592094acdc492b1129472143558b30ba317ef29c39dd7721b35354ef490c428');
  restoreParameterEdition(banks[1]);
  // The new geometry explanations precede the historical inverse for plane geometry.
  // Check the whole bank and permit only the 46 text edits, never answer keys or task IDs.
  assert.equal(digest(banks[1]), '21bf0ee0f477b1d9d4567fa09f5fa543cb2238cab6cbcff35267802adc284a75');
  const stereoCopy = require('./fixtures/profile14-before-proof-20261227.json');
  assert.equal(stereoCopy.length, 46);
  const fields = new Set();
  for (const [[id, ...keys], oldText] of stereoCopy) {
    const lesson = banks[1].find(row => row.id === id);
    assert.equal(lesson.exam, 15);
    const field = keys.join('.');
    assert.match(field, /^(?:theory[.][0-9]+|tasks[.][0-9]+[.](?:prompt|solution[.][0-9]+|steps[.][0-9]+[.]prompt|finalHints[.][0-9]+))$/);
    const row = keys.slice(0, -1).reduce((obj, key) => obj[key], lesson);
    const key = keys.at(-1);
    assert.equal(typeof row[key], 'string');
    assert.equal(typeof oldText, 'string');
    assert.notEqual(row[key], oldText);
    row[key] = oldText;
    fields.add(id + '/' + field);
  }
  assert.equal(fields.size, 46);
  // Check every field of the new edition before restoring the old wording and drawings.
  assert.equal(digest(banks[1]), '47fa4c49b516a4309e286fd01618fecfe0830d42b93bc4e9dbe02bd32117c500');
  restorePlaneEdition(banks[1]);
  // Check the complete probability edition before restoring the four previous prompts.
  assert.equal(digest(banks[0]), '696b6ed936a00e5ad8811d3e010d2fd9fc34ec23122348c412e044232d40081c');
  const previousProbabilityPrompts = new Map([
    ['prob-both-1', 'Два датчика работают независимо. Вероятность, что первый сработает, равна 0,8, второй — 0,9. Найди вероятность, что сработают оба.'],
    ['prob-atleast-2', 'Два игрока независимо бросают по одному мячу в корзину. Вероятности попадания равны 0,6 и 0,7. Найди вероятность хотя бы одного попадания.'],
    ['prob-both-4', 'Два датчика работают независимо. Вероятность, что первый сработает, равна 0,7, второй — 0,95. Найди вероятность, что сработают оба.'],
    ['prob-atleast-5', 'Два игрока независимо бросают по одному мячу в корзину. Вероятности попадания равны 0,8 и 0,75. Найди вероятность хотя бы одного попадания.'],
  ]);
  for (const task of banks[0].filter(l => l.group === 'probability').flatMap(l => l.tasks)) {
    if (previousProbabilityPrompts.has(task.id)) task.prompt = previousProbabilityPrompts.get(task.id);
  }
  assert.equal(digest(banks[0]), 'e7689548c5e2651ecb45e433aa7620b69cf3eb2491639af34a54ca8d766bd1e6');
  restoreCalculusWording(banks[0]);
  assert.equal(digest(banks[0]), 'fcbfefc9a774df2f9c12d0af38c7074e11ef014a80621bbb444be7928eb8011f');
  restoreEquationWording(banks[0]);
  assert.equal(digest(banks[0]), 'b66e1b447c5d0fbe37eca8965b2bc93adb64231d8f352c8f2cc8423aff839c10');
  restoreAppliedWording(banks[0]);
  // Seal the combined №3 + №7 bank before rolling back either set of edits.
  assert.equal(digest(banks[0]), 'fffbe07f64401575e6ec4f01ab98160620c2c80b83d65a12133bb151bc05bb5c');
  restoreAlgebraWording(banks[0]);
  // №3 only changes three short reminders, one retry hint, six explanations and three model
  // captions. Seal every field, then put the earlier wording back for the
  // existing bank digests. In particular no numbers or task IDs are remapped.
  assert.equal(digest(banks[0]), 'd0c046c65b5d04d936655ab16029ea538342cf4f074b65b09ebbfe67c148da20');
  const stereo = new Map(banks[0].filter(l => l.group === 'stereometry').map(l => [l.id, l]));
  stereo.get('stereo-prism').tasks.find(t => t.id === 'stereo-prism-volume-new').explanation = 'V = (5 · 12 : 2) · 6 = 180.';
  stereo.get('stereo-prism').tasks.find(t => t.id === 'stereo-prism-lateral').explanation = 'Три боковые грани: 5 · 3 + 12 · 3 + 13 · 3 = 90. Основания в боковую поверхность не входят.';
  stereo.get('stereo-pyramid').tasks.find(t => t.id === 'stereo-pyramid-height').explanation = 'S основания = 8² = 64. h = 3 · 64 : 64 = 3.';
  stereo.get('stereo-cone').tasks.find(t => t.id === 'stereo-cone-volume').explanation = 'V/π = 3² · 8 : 3 = 24.';
  stereo.get('stereo-sphere').tasks.find(t => t.id === 'stereo-sphere-area').explanation = 'S/π = 4 · 3² = 36.';
  stereo.get('stereo-sphere').tasks.find(t => t.id === 'stereo-sphere-volume').explanation = 'V/π = 4 · 3³ : 3 = 36.';
  const diagonal = stereo.get('stereo-box').tasks.find(t => t.id === 'stereo-box-diagonal');
  diagonal.steps[2].hint = '13 · 13 = 169.';
  diagonal.diagram.note = 'Оранжевая диагональ проходит внутри тела.';
  stereo.get('stereo-box').prereq.text = '<p>Площадь прямоугольника: длина × ширина. Квадрат числа: число × само себя. Если d² = 169, то положительная длина d = 13.</p>';
  stereo.get('stereo-cube').prereq.text = '<p>3² = 3 · 3 = 9. 3³ = 3 · 3 · 3 = 27. У куба шесть равных квадратных граней.</p>';
  stereo.get('stereo-cylinder').prereq.text = '<p>Если диаметр равен 10, радиус равен 10 : 2 = 5. Запись V/π означает объём, делённый на π.</p>';
  const pyramids = stereo.get('stereo-pyramid').tasks;
  pyramids.find(t => t.id === 'stereo-pyramid-volume').diagram.note = 'Оранжевая высота перпендикулярна основанию. Это не боковое ребро.';
  pyramids.find(t => t.id === 'stereo-pyramid-prism').diagram.labels.area = 'Основание как у призмы';
  // Nine vector diagrams have a second edition. Verify the entire new bank
  // before replaying the exact first edition for the older curriculum seals.
  assert.equal(digest(banks[0]), 'dbe27bb56c86d68e0fbf2b6aaac0ab3161a0a593974098ecc6bd440084c0f2cf');
  let revised = 0;
  for (const lesson of banks[0]) {
    lesson.tasks = lesson.tasks.map(task => {
      if (!Object.hasOwn(task, 'conditionVersion')) return task;
      assert.equal(task.conditionVersion, 2);
      assert.match(task.id, /^vec-basics-(?:parallelogram-|length-)/);
      const prior = globalThis.ProfileVectorCondition(task, {});
      assert.equal(prior.id, task.id);
      assert.notEqual(prior, task);
      revised++;
      return plain(prior);
    });
  }
  assert.equal(revised, 9);
  assert.deepEqual(banks.map(digest), [
    'ebec3e44be70e9da5578cc410266e0d789b64bf1eb34e9b45c1d7ea43c2d864e',
    'a66b3fd476558bbd1f178c885b4071003b092b8a8527dbf24419a09b2e558f5a',
    'c03da545517197b54c8927fe9c756ef2f894f5bf80082b4c0545e064c43c359b'
  ]);
  const tasks = banks.flatMap(bank => bank.flatMap(lesson => lesson.tasks));
  const byId = new Map(tasks.map(task => [task.id, task]));
  assert.equal(byId.size, tasks.length);
  const first = new Set(banks[0].flatMap(lesson => lesson.tasks));
  const edits = require('./fixtures/profile-course-copy.json');
  const seen = new Set();
  for (const [field, before, ids] of edits) {
    assert.match(field, /^(?:steps\.\d+\.(?:hint|prompt|explanation)|prompt|proof\.criteria\.\d+|proof\.prompt|final\.\d+\.label)$/);
    assert.equal(typeof before, 'string');
    for (const id of ids) {
      const task = byId.get(id);
      assert(task && !seen.has(id + ':' + field), id + ':' + field);
      if (first.has(task)) assert.match(field, /^steps\.\d+\.hint$/);
      seen.add(id + ':' + field);
      const keys = field.split('.');
      const key = keys.pop();
      const target = keys.reduce((node, k) => node[k], task);
      assert.equal(typeof target[key], 'string');
      assert.notEqual(target[key], before);
      target[key] = before;
    }
  }
  assert.equal(seen.size, 1460);
  let added = 0;
  for (const task of tasks) {
    if (!Object.hasOwn(task, 'finalHints')) continue;
    assert(!first.has(task) && Array.isArray(task.finalHints));
    assert.equal(task.finalHints.length, task.final.length);
    assert(task.finalHints.every(cue => typeof cue === 'string' && cue.trim()));
    delete task.finalHints;
    added++;
  }
  assert.equal(added, 198);
  assert.deepEqual(banks.map(digest), [
    '1a346b954dc06d67ccbf2b8bdf206d5aeb575f42dd4e1e1f94f3cc44971fd1b6',
    '8f3c1bada1b65c98ca1889105e7f3841da0b879efed64918c81465720f6dc2e8',
    'ffd9790a1ea580a47de26dbc4195c5ae095cbaca6ee3e3a6ab0c2cc8eee2c158'
  ]);
  return {start: banks[0], partTwo: banks[1]};
}

test('H02 preserves the approved base curriculum, all task IDs, answers and ordering', () => {
  // Snapshots were computed from c6d0643c05962be5065f531a5910b81fe3d4262d.
  // START differs only in three confirmed FIPI source captions and the two
  // corresponding printed-page references (15), plus the applied-percent intro
  // number 13 -> 16; mathematical content is intact.
  assert.equal(start.length, 90);
  assert.equal(start.reduce((count, lesson) => count + lesson.tasks.length, 0), 540);
  assert.equal(partTwo.length, 42);
  assert.equal(partTwo.reduce((count, lesson) => count + lesson.tasks.length, 0), 264);
  for (const lesson of partTwo) {
    assert.deepEqual(lesson.tasks.slice(6).map(task => task.id),
      lesson.exam === 14 ? [`${lesson.id}-7`, `${lesson.id}-8`] : []);
  }
  const original = beforeCourseGuidance();
  const preservedPartTwo = original.partTwo.map(lesson => ({ ...lesson, tasks: lesson.tasks.slice(0, 6) }));
  // №13 corrects one theory paragraph: cancellation requires a nonzero divisor.
  // Check the new wording, then reconstruct the exact earlier bank for the two historical digests.
  const factors = preservedPartTwo.find(lesson => lesson.id === 'p14-trig-factors');
  assert.equal(factors.theory[1], 'Произведение равно нулю, когда хотя бы один множитель равен нулю. Делить на sin x можно лишь при sin x ≠ 0. Отдельно рассмотрите случай sin x = 0, затем объедините решения.');
  factors.theory = factors.theory.slice();
  factors.theory[1] = 'Произведение равно нулю, когда хотя бы один множитель равен нулю. Деление на sin x потеряло бы все корни sin x = 0.';
  // PR 664 clarifies only 20 prompt/hint/why strings in similar-triangle and
  // cube-edge steps. Seal the reviewed copy and independently restore the H02
  // bank: IDs, numerical answers, task ordering and every other field stay exact.
  assert.equal(digest(original.start), '1a346b954dc06d67ccbf2b8bdf206d5aeb575f42dd4e1e1f94f3cc44971fd1b6');
  // Use the already restored stereometry wording for this older inverse.
  const restoredModules = {
    'ege-profil/start/stereo-data.js': plain(original.start.filter(l => l.group === 'stereometry'))
  };
  const inverse = require('./fixtures/profile-reviewed-ratio-copy.json');
  assert.equal(inverse.length, 20);
  for (const entry of inverse) {
    assert(['ege-profil/start/geometry-data.js', 'ege-profil/start/stereo-data.js'].includes(entry.file));
    assert(['prompt', 'hint', 'why'].includes(entry.path.at(-1)));
    const rows = restoredModules[entry.file] ||= plain(require('../' + entry.file));
    const parent = entry.path.slice(0, -1).reduce((value, key) => value[key], rows);
    const key = entry.path.at(-1);
    assert.equal(parent[key], entry.after, entry.file + ':' + entry.path.join('.'));
    parent[key] = entry.before;
  }
  const restoredLessons = new Map(Object.values(restoredModules).flat().map(lesson => [lesson.id, lesson]));
  const beforeRatioCopy = original.start.map(lesson => restoredLessons.get(lesson.id) || lesson);
  // PR 655 revises only the six explanatory fields of the earlier vector lesson.
  // Restore them after the ratio inverse, so both reviews share the original seal.
  const earlierStart = plain(beforeRatioCopy);
  const opposites = earlierStart.find(lesson => lesson.id === 'vec-basics-equality');
  opposites.title = 'Направление, равенство и перенос';
  opposites.summary = 'Сравни стрелки и отложи равный вектор от новой точки.';
  opposites.intro = '<p>Ненулевые векторы коллинеарны, если лежат на одной прямой или на параллельных прямых. Коллинеарные ненулевые векторы могут быть сонаправлены или противоположно направлены. Равные ненулевые векторы сонаправлены и имеют одинаковую длину. Все нулевые векторы равны.</p>';
  opposites.prereq.text = '<p>Сравни поворот и длину двух стрелок. При переносе повтори от новой точки тот же ход по клеткам.</p>';
  const example = opposites.tasks.find(task => task.id === 'vec-basics-parallel-opposite');
  example.explanation = 'Стрелки лежат на параллельных прямых, но направлены в противоположные стороны.';
  example.steps.at(-1).why = example.explanation;
  assert.equal(digest(earlierStart), 'c60b1e343d35b0039601e5e41d8a3862537807adb0d1c64c6cc671a2f5211d9b');

  // Accepted H04 adds explicit answerFormat descriptors without changing the
  // mathematical bank. Preserve its full snapshot from main 1469ad50 as well
  // as the original H02 snapshot with only that metadata removed.
  assert.equal(digest(preservedPartTwo), '1e81234793712d0c5f61ce416b62a6044aada8598b0ee4766aa81f1fb59cfbdd');
  const beforeAnswerFormat = JSON.parse(JSON.stringify(preservedPartTwo, (key, value) => key === 'answerFormat' ? undefined : value));
  assert.equal(digest(beforeAnswerFormat), '826602f90743e1e0fe8d4e0f825441eb8fa090a63575f1fa6dc99d9a1bdd74e7');
  const skills = require('../ege-profil/skill-map-data.js');
  assert.equal(digest(Object.entries(skills.maps).map(([key, value]) => [key, value.challenges])), '99ecc0b2b022473b160f41537a346022e162973ed8350ad67e500fb85ca5b37a');
  assert.equal(digest(Object.entries(skills.trainers).map(([key, value]) => [key, value.challenges])), 'b1f864936a7b3521099dbf0dd4dba18a47205388427a7f635c2eba65c237cb68');
});

test('H02 preserves H01 parsing, START persistence and the existing exam bank', () => {
  // The shared timed exam page serves both editions. The 2027 exam browser
  // suite checks the legacy page using fixed 2026 task and scoring fixtures.
  const files = {
    'ege-profil/start/checks.js': 'cf2db7ec857df82b6aa5a2097a827f96f2da6e2c0e9a56f79c8087664715f242',
    'ege-profil/start/state.js': '62705a036b6e9c1b27b9a930dcfcf6ccb8676331a72d4509f0b7029fe03165ff',
    'ege-profil/exam/bank.js': '305b6bf3477df7c7c238f2b5885c177a144b2e7753d589c1357db8819fa377b8',
    'ege-profil/exam/variant.html': '4e97ede1c18d91de60fd48b4f92841305a3755616bcab28d9cbf8347674fabf4'
  };
  // The task 15 update is limited to the following line spans. Seal both
  // current files and each changed block before replaying the old lines.
  // The original hashes and the independent task 19 inverse remain mandatory.
  const source15 = require('./fixtures/profile15-exam-previous.json');
  assert.deepEqual(Object.keys(source15), ['bank.js', 'variant.html']);
  const hash15 = text => crypto.createHash('sha256').update(text).digest('hex');
  const previous15 = {};
  for (const [file, {current, edits}] of Object.entries(source15)) {
    const name = 'ege-profil/exam/' + file;
    let source = fs.readFileSync(path.join(root, name), 'utf8');
    // Verify the single new SEO line before replaying the unchanged task 15 snapshot.
    if (file === 'variant.html') {
      source = require('./seo-preservation.cjs').beforeMetadata(name,source).toString('utf8');
      assert.equal(hash15(source), 'd8d12cf701699c5dca1ae2b0944594184ca5ed7798ce2447ed99cf981d2c981d');
      const line = '<meta name="description" content="Пройдите тренировочный вариант профильного ЕГЭ по математике. В первой части проверьте ответы, во второй сравните ход решения с образцом.">\n';
      assert.equal(source.split('\n')[6] + '\n', line);
      source = source.replace(line, '');
    }
    assert.equal(hash15(source), current, name + ' current version');
    const lines = source.split(/(?<=\n)/);
    let at = 0, prior = '';
    for (const [start, end, seal, oldLines] of edits) {
      assert(at <= start && start <= end && end <= lines.length);
      assert.equal(hash15(lines.slice(start, end).join('')), seal, name + ' line ' + (start + 1));
      prior += lines.slice(at, start).join('') + oldLines.join('');
      at = end;
    }
    previous15[name] = prior + lines.slice(at).join('');
  }
  // Each current file and its full predecessor are sealed independently.
  // Restore only the reviewed №17 hunks, from the end of the file upwards.
  // Each hunk is [first line, line count in the new text, original lines].
  // Hash both sides before running the pre-existing №19 preservation check.
  const prior17=(file,digest,edits)=>{
    const current=previous15[file];
    assert.equal(crypto.createHash('sha256').update(current).digest('hex'),digest,file+' with the plane geometry update');
    const lines=current.split('\n');
    for(const [first,count,before] of edits)lines.splice(first-1,count,...before);
    const previous=lines.join('\n');
    assert.equal(crypto.createHash('sha256').update(previous).digest('hex'),files[file],file+' before the plane geometry update');
    files[file]=digest;
    return previous;
  };
  prior17('ege-profil/exam/bank.js','195c38604909e7cc26431564d277131ff2a86120971d0c5e11d04f45ce43e31f',[
    [165, 33, ["          theory: \"Пункт а) — обычно подобие по двум углам или свойство окружности: назовите равные углы и обоснуйте, почему они равны (вписанные на одну дугу, касательная и хорда, накрест лежащие). Пункт б): коэффициент подобия k для отрезков и k² для площадей. Чертёж по линейке с обозначениями из условия — часть решения.\",", "          prototypes: \"Прототипы: доказательство и вычисление в окружностях, треугольниках и четырёхугольниках.\",", "          make() {", "            const p=pick([[9,16,12],[4,9,6],[16,25,20]]);", "            return longTask(`Высота прямоугольного треугольника, проведённая к гипотенузе, делит гипотенузу на отрезки ${p[0]} и ${p[1]}. Найдите длину этой высоты.`, \"Используйте свойство: квадрат высоты к гипотенузе равен произведению её проекций.\",", "              [`Обозначим высоту h, а отрезки гипотенузы p = ${p[0]} и q = ${p[1]}.`,`Из подобия треугольников следует h² = pq.`,`h² = ${p[0]}·${p[1]} = ${p[0]*p[1]}.`,`Так как h > 0, получаем h = ${p[2]}.`],", "              `Ответ: ${p[2]}.`);"]]
  ]);
  const beforeVariant17=prior17('ege-profil/exam/variant.html','eecf9f4fbf3cb2bab2e05f9528913fbe6f246f53ca4d0ad1e7c5fcad49f339f3',[
    [548, 1, []],
    [519, 1, ["            $(\"#feedback\").innerHTML = `<strong>Вариант завершён: зачтено ${variantSolved} из 19 тренировочных заданий. №19 здесь представлен фрагментом.</strong> Для нового варианта нажмите кнопку режима ещё раз.`;"]],
    [509, 4, []],
    [478, 19, []],
    [422, 2, ["      const scoreText = (module, s) => module.detailed ? `${s.points} баллов за ${s.attempts} попыток` : `${s.correct} верных из ${s.attempts}`;"]],
    [411, 1, ["          const pool = modules.filter(module => !mastered(module.id));"]],
    [395, 3, ["        $(\"#feedback\").textContent = module.detailed"]],
    [380, 3, ["        $(\"#topic-score\").textContent = module.detailed ? `${s.points} баллов за ${s.attempts} попыток` : `${s.correct} верных из ${s.attempts}`;"]],
    [356, 11, ["        $(\"#topic-group\").innerHTML = `${module.group} · №${module.id}<span class=\"badge\">${module.id === 19 ? \"фрагмент · самооценка 0–2\" : module.detailed ? \"самооценка 0–2\" : \"автопроверка\"}</span>`;", "        $(\"#topic-title\").textContent = module.title;"]],
    [339, 1, ["        $(\"#mastered-label\").textContent = `${count} из 19`;"]],
    [328, 1, []],
    [297, 1, []],
    [284, 1, []],
    [274, 1, ["  <script src=\"bank.js\"></script>"]],
    [257, 1, []],
    [198, 3, ["        <div class=\"progress-label\"><span>Освоено линий</span><strong id=\"mastered-label\">0 из 19</strong></div>", "        <progress id=\"course-progress\" max=\"19\" value=\"0\">0 из 19</progress>"]]
  ]);
  // Verify the exact pre-№19 edition as well.
  const priorVariant = beforeVariant17
    .replace('(module.id === 19 ? "фрагмент освоен" : "освоено")', '"освоено"')
    .replace('module.id === 19 ? "фрагмент · самооценка 0–2" : ', '')
    .replace(/module\.id === 19 \? "В вопросе о возможности [^"]+" : /, '')
    .replace(/        if \(module\.id === 19\) \{\n          const full = [^]*?\n        \}\n/, '')
    .replace('зачтено ${variantSolved} из 19 тренировочных заданий. №19 здесь представлен фрагментом.', 'полностью решено ${variantSolved} из 19 заданий.');
  assert.equal(crypto.createHash('sha256').update(priorVariant).digest('hex'), '5e434dd78f68e58425998d00375b7c79bcbef14c77086f1bc01f8e246709d34d');
  // Pin all four generations byte for byte. The files loop below checks
  // the entire current file, including the new ordering and history logic.
  // Undo only those edits and verify the full previously reviewed file too.
  // The personal handoff takes the source mode into account. Pin the entire
  // new file above and restore just the previous remediate function so every
  // earlier byte-for-byte contract also runs on the exact edition it covers.
  const currentState = fs.readFileSync(path.join(root, 'ege-profil/start/state.js'), 'utf8');
  const beforeHandoff = currentState.replace(
    / function remediate\(id,taskId,fromMode=''\)\{[^]*?(?= return \{KEY,data,record,start,)/,
    [
      " function remediate(id,taskId){const l=known.get(id),t=l?.tasks.find(t=>t.id===taskId);if(!t)throw Error('Unknown remediation task');const saved=persist();const source=saved?refreshSession(id+':independent'):data.sessions[id+':independent'];if(source?.taskId===taskId&&!source.answers.length&&!source.done&&!source.registered){source.assisted=true;}",
      " const key=id+':guided',old=saved?refreshSession(key):data.sessions[key];if(old?.taskId===taskId&&!old.done){persist();return old;}",
      " const s={...condition(t,source?.taskId===taskId?source:null),taskId,step:0,wrong:false,assisted:true,familiar:!!data.seen[taskId],done:false,draft:'',answers:[],started:startedAt(),registered:false};data.seen[taskId]=Math.max(1,data.seen[taskId]||0);initTrace(s,key,true);data.sessions[key]=s;persist();return s;}",
      ""
    ].join('\n')
  );
  assert.equal(crypto.createHash('sha256').update(beforeHandoff).digest('hex'), 'dfa5eedcfbc8cb1316968cd3c16d6d6aa8ab7e791a3da038c6e1c5af3ae1619a');
  const beforeHistory = beforeHandoff
    .replace(/const historyLessons = new Set\(\[[^]*?\]\);\n/, '')
    .replace('historyLessons.has(id)?priorWork', 'targetLessons.has(id)?priorWork')
    .replace('priorWork(id,includeIndependent=true)', 'priorWork(id)')
    .replace("(mode!=='independent'||includeIndependent)&&", '')
    .replace(/ \/\/ An old independent draft[^]*?(?= function start\(id,mode,)/, '')
    .replace('{checkDraft(id,mode,old);return old;}', 'return old;')
    .replace("  checkDraft(id,'independent',current);\n", '')
    .replace('  checkDraft(id,mode,s);\n', '');
  assert.equal(crypto.createHash('sha256').update(beforeHistory).digest('hex'), 'a92dad7ed9e973ae7f4852d8a4a8f2947a085ba87dd6a5b276ccd87a74ba75c2');
  const beforeTransfer = beforeHistory
    .replace(/\/\/ The optional public practice dialog[^]*?(?=function create\(lessons,storage)/, '')
    .replace(/ if\(publicAttempts\)publicTask=[^]*?(?= function start\(id,mode,)/, '')
    .replace(/;\n const seen=publicAttempts&&mode[^]*?\n if\(!t\)t=pool.reduce/, ';let t=pool.find(t=>!data.seen[t.id]);if(!t)t=pool.reduce')
    .replace('familiar:familiar(t)', 'familiar:!!data.seen[t.id]')
    .replace('  const seen=priorWork(id);seen.add(completed.taskId);', [
      '  const r=data.records[id]||{},seen=new Set([completed.taskId]);',
      "  for(const kind of ['guided','independent','recovered','checkpointIndependent','mistakes'])for(const taskId of r[kind]||[])seen.add(taskId);",
      "  for(const mode of ['guided','plan','independent'])if(data.sessions[id+':'+mode])seen.add(data.sessions[id+':'+mode].taskId);"
    ].join('\n'))
    .replace('chooseFresh(l,pool.filter(t=>!knownTask(t)),completed)', 'pool.find(t=>!knownTask(t))')
    .replace('const api={KEY,create,currentTask}', 'const api={KEY,create}');
  assert.equal(crypto.createHash('sha256').update(beforeTransfer).digest('hex'), '69e1f4e3b052a9a7484c5bb9cadffcf942449d200c2cd8ab4447ad4aa4ca4f70');
  // Remove only the optional per-condition stamp. No key or record migration.
  const legacyState = beforeTransfer
    .replace(/ \/\/ Only changed, versioned public conditions[^]*?(?= function sessionFor)/, '')
    .replaceAll('...condition(t),', '').replace('...condition(t,s),', '')
    .replace('...condition(t,source?.taskId===taskId?source:null),', '');
  assert.equal(crypto.createHash('sha256').update(legacyState).digest('hex'), '3ebfbbd56d01d0a710e253acbc086c3a9a6b0a59d2302ee3ae8904dce29d2bac');
  for (const [file, expected] of Object.entries(files)) assert.equal(crypto.createHash('sha256').update(previous15[file] ?? fs.readFileSync(path.join(root, file))).digest('hex'), expected, file);
});

test('H02 all canonical routes show their number and real lessons without writing progress', async () => {
  for (const area of ['start', 'part-two']) {
    const dom = await boot(area, area === 'start' ? '#calm' : '#map', [['unrelated-progress', 'unchanged']]);
    const w = dom.window;
    try {
      for (const entry of map.entries.filter(item => item.source === area)) {
        await go(w, map.hash(entry));
        const text = w.document.querySelector('main').textContent;
        assert.match(text, new RegExp('№\\s*' + entry.number + '(?:\\D|$)'), entry.id);
        lessonLinks(w, entry.number === 2 ? entry.preparationIds : entry.lessonIds);
      }
      for (const entry of map.extras.filter(item => item.source === area)) {
        await go(w, map.hash(entry));
        assert.match(w.document.querySelector('main').textContent, /[Дд]ополнительн/);
        lessonLinks(w, entry.number === 2 ? entry.preparationIds : entry.lessonIds);
      }
      assert.equal(w.localStorage.getItem('mathexam.profileStart2027.v1'), null, 'Navigation creates no START record');
      assert.equal(Object.keys(w.localStorage).filter(key => key.startsWith('mathExam.profile.partTwo.v1.')).length, 0, 'Navigation creates no Part Two completion');
      assert.equal(w.localStorage.getItem('unrelated-progress'), 'unchanged');
    } finally { w.close(); }
  }
});

test('H02 bookmarked numeric routes still expose their original subjects', async () => {
  const dom = await boot('start', '#calm/13'), w = dom.window;
  try {
    for (const hash of ['#calm/13', '#exam/13']) {
      await go(w, hash);
      lessonLinks(w, map.get(16).lessonIds);
      assert.match(w.document.querySelector('main').textContent, /№\s*16/);
    }
    for (const hash of ['#calm/9', '#exam/9']) {
      await go(w, hash);
      lessonLinks(w, map.fromLegacyStart(9).lessonIds);
    }
    await go(w, '#exam/16');
    assert.match(w.document.querySelector('main h1').textContent, /Неравенства/);
    assert.match(w.document.querySelector('main').textContent, /№\s*15/);
  } finally { w.close(); }
  const other = await boot('part-two', '#exam/14');
  try {
    for (let legacy = 14; legacy <= 20; legacy++) {
      await go(other.window, '#exam/' + legacy);
      lessonLinks(other.window, map.fromLegacyPartTwo(legacy).lessonIds);
    }
  } finally { other.window.close(); }
});

test('H02 saved Part Two proof, attempts, help and lab identity survive official navigation', async () => {
  const API = require('../ege-profil/part-two/state.js');
  const values = new Map();
  const storage = {getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, String(value))};
  const store = API.create(storage), task = partTwo.find(lesson => lesson.id === 'param-linear').tasks[3];
  await store.attempt(task.id, {kind: 'final', answers: ['wrong'], correct: false, mode: 'independent', independentEligible: true});
  await store.patch(task.id, record => {record.drafts.proof = 'Сохранённое обоснование'; record.drafts.final = task.final.map(() => '12/5'); record.helped = true;});
  const labKey = 'mathexam.profilePartTwoLab.v1.19';
  const lab = {version: 1, p: 3, changed: true, prediction: {value: '2', correct: false}, transferFirst: null, transferLast: null, draft: '7'};
  values.set(labKey, JSON.stringify(lab));
  const snapshot = [...values.entries()];
  const dom = await boot('part-two', '#fipi/2027/18', snapshot), w = dom.window;
  try {
    await go(w, '#task/' + task.id + '/independent');
    assert.equal(w.document.getElementById('proof-draft').value, 'Сохранённое обоснование');
    assert.equal(w.ProfilePartTwoApp.store.read(task.id).attempts[0].answers[0], 'wrong');
    assert.equal(w.ProfilePartTwoApp.store.read(task.id).helped, true);
    await go(w, '#fipi/2027/18');
    for (const [key, value] of snapshot) assert.equal(w.localStorage.getItem(key), value, key);
    assert.equal(w.localStorage.getItem('mathexam.profilePartTwoLab.v1.18'), null, 'Official 18 must not migrate legacy lab 19');
    assert.deepEqual(plain(w.ProfilePartTwoLabs.createStore(19, w.localStorage).snapshot()), lab);
  } finally { w.close(); }
});

test('Vector construction keeps a draft, allows reversal, and checks only on submit', async () => {
  const route = '#practice/vec-basics-parallelogram/independent';
  const dom = await boot('start', route);
  const d = dom.window.document;
  try {
    const task = start.find(l => l.id === 'vec-basics-parallelogram').tasks[3];
    const point = name => d.querySelector('[aria-label="Выбрать точку ' + name + '"]');
    const click = name => point(name).dispatchEvent(new dom.window.MouseEvent('click', {bubbles:true}));
    const saved = () => JSON.parse(dom.window.localStorage.getItem('mathexam.profileStart2027.v1'))
      .sessions['vec-basics-parallelogram:independent'];
    const [a,b] = task.answer;
    click(b); click(a);
    assert.equal(saved().draft, b + a);
    assert.equal(saved().wrong, false);
    assert.equal(d.querySelector('[data-vector-draft]').getAttribute('data-vector-draft'), b + a);
    click(a);
    assert.equal(saved().draft, '');
    point(b).dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    assert.equal(saved().draft, a + b);
    assert.equal(saved().answers.length, 0);
    assert.equal(saved().assisted, false);
    d.getElementById('submit-answer').click();
    assert.deepEqual(saved().answers, [a+b]);
    assert.equal(d.querySelector('[data-vector-draft]'), null);
    assert.equal(d.querySelector('[data-vector-role="result"]').getAttribute('data-vector-arrow'), a+b);
  } finally {dom.window.close();}
});
