(function () {
'use strict';
const KEY = 'mathexam.fraction-strips.v1';
const stages = ['grid', 'convert', 'sum', 'try', 'guide-grid', 'guide-convert', 'guide-sum', 'done'];
const fresh = () => ({stage:'grid', grid:null, inputs:{}, draft:{}, note:'', tone:'', support:false, retried:false});

const PRACTICE_KEY = 'mathexam.fraction-strips.practice.v1';
const checkFrom = 6; // Two final examples without scaffolds. Earlier saved attempts can finish with their original support.
const outcomes = {
  first: 'С первой попытки',
  retry: 'После исправления',
  supported: 'С полосками',
  skipped: 'Отложено'
};
function gcd(a,b) { return b ? gcd(b,a % b) : a; }
function example(leftNumerator, left, rightNumerator, right) {
  const common = left / gcd(left,right) * right;
  const leftParts = leftNumerator * (common / left);
  const rightParts = rightNumerator * (common / right);
  return {leftNumerator, left, rightNumerator, right, common, leftParts, rightParts, sum:leftParts + rightParts};
}
const guided = example(1,4,1,6);
const transfer = example(1,6,1,9);
// Reduced addends ensure that a coloured edge on a grid line means the denominator divides the grid.
// All sums fit on one whole strip. Several become shorter when reduced.
const practiceSet = [
  example(2,3,1,6), example(1,6,3,10), example(3,8,1,4), example(2,5,1,4),
  example(1,3,5,12), example(2,9,1,6), example(3,8,5,12), example(1,12,1,4)
];
function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function restoreStep(saved) {
  const clean = fresh();
  if (!saved || !stages.includes(saved.stage)) return clean;
  clean.stage = saved.stage;
  clean.grid = Number.isSafeInteger(saved.grid) && saved.grid > 0 && saved.grid <= 999999 ? saved.grid : null;
  clean.support = saved.support === true;
  clean.retried = saved.retried === true;
  for (const id of ['parts', 'left', 'right', 'top', 'bottom']) {
    if (typeof saved.inputs?.[id] === 'string') clean.inputs[id] = saved.inputs[id].slice(0, 7);
  }
  for (const id of ['top','bottom']) {
    if (typeof saved.draft?.[id] === 'string') clean.draft[id] = saved.draft[id].slice(0,7);
  }
  clean.note = typeof saved.note === 'string' ? saved.note.slice(0, 350) : '';
  clean.tone = ['ok','retry'].includes(saved.tone) ? saved.tone : '';
  return clean;
}
function newAttempt() { return {...fresh(), stage:'try'}; }
function restorePractice(saved) {
  if (Array.isArray(saved?.results) && saved.results.length <= practiceSet.length &&
      saved.results.every(result => typeof result === 'string' && Object.hasOwn(outcomes,result))) {
    const step = restoreStep(saved.step);
    const finished = step.stage === 'done' && saved.results.length > 0;
    const active = ['try','guide-grid','guide-convert','guide-sum'].includes(step.stage) && saved.results.length < practiceSet.length;
    if (active && saved.results.length >= checkFrom && !step.support && !saved.checkMode) {
      step.note = ''; // An older practice prompt can contain a hint for this example.
      step.tone = '';
    }
    if (finished || active) {
      return {step, results:saved.results};
    }
  }
  return {step:newAttempt(), results:[]};
}

async function offerStripLesson() {
  const url = new URL(location.href);
  if (window.self !== window.top || window.MathExamRemediationManaged || window.MathExamBookEdition ||
      url.searchParams.get('board') === '1') return;
  if (url.searchParams.get('start') !== 'strips') {
    url.searchParams.set('start', 'strips');
    const link = document.createElement('a');
    link.href = url.href;
    link.textContent = 'Начать с двух дробных полосок';
    link.className = 'link';
    const practice = document.getElementById('view-practice');
    practice.after(link);
    const sync = () => { link.hidden = practice.hidden; };
    sync();
    new MutationObserver(sync).observe(practice, {attributes:true, attributeFilter:['hidden']});
    return;
  }
  url.searchParams.delete('start');
  url.hash = '';
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('fraction-strips.css?v=20261214-grid', location.href).href;
  const styled = new Promise((resolve, reject) => { css.onload = resolve; css.onerror = reject; });
  document.head.append(css);
  await styled;
  const main = document.querySelector('main.wrap');
  const host = document.createElement('section');
  host.id = 'fs-entry';
  main.prepend(host);
  // Keep return links reachable after the first action on short screens.
  const nav = document.querySelector('body > nav.oge-wayfinding');
  if (nav) main.after(nav);
  mountStripLesson(host, url.href);
  main.classList.add('fs-direct');
  document.body.classList.add('fs-show-entry');
}

function mountStripLesson(host, practiceUrl) {
  const frac = (numerator, denominator) => '<span class="fs-frac" role="math"><span>' + numerator +
    '</span><span class="fs-divider">/</span><span>' + denominator + '</span></span>';
  let intro = restoreStep(load(KEY));
  let practice = restorePractice(load(PRACTICE_KEY));
  let inPractice, state;
  function route(event) {
    inPractice = location.hash === '#practice';
    state = inPractice ? practice.step : intro;
    render(Boolean(event));
  }
  function write(key, progress) {
    try { localStorage.setItem(key, JSON.stringify(progress)); }
    catch { /* Continue without saving when browser storage is unavailable. */ }
  }
  const save = () => inPractice ? write(PRACTICE_KEY,{...practice,checkMode:true}) : write(KEY,intro);
  const practiceIndex = () => practice.results.length - (practice.step.stage === 'done' ? 1 : 0);
  const isCheck = () => inPractice && practiceIndex() >= checkFrom && !state.support;
  const problem = () => inPractice ? practiceSet[practiceIndex()] :
    ['grid','convert','sum'].includes(state.stage) ? guided : transfer;
  const input = (id, label) => '<input id="fs-' + id + '" data-field="' + id + '" aria-label="' + label + '" inputmode="numeric" autocomplete="off" maxlength="7">';
  const read = id => {
    const value = (state.inputs[id] || '').trim();
    return /^\d{1,6}$/.test(value) ? Number(value) : NaN;
  };
  const addends = p => frac(p.leftNumerator,p.left) + '<span>+</span>' + frac(p.rightNumerator,p.right);
  function sumResult(p) {
    const factor = gcd(p.sum,p.common);
    const equals = (n,d) => '<span class="fs-equal"> = ' + frac(n,d) + '</span>';
    return equals(p.sum,p.common) + (factor > 1 ? equals(p.sum/factor,p.common/factor) : '');
  }
  const converted = p => frac(p.leftParts,p.common) + ' + ' + frac(p.rightParts,p.common);
  const numberOfCuts = grid => Array.from({length:Math.max(0, grid - 1)}, (_, i) =>
    '<i class="fs-seam" style="left:' + (i+1)*100/grid + '%"></i>').join('');
  function strips(p) {
    // At higher densities individual cells become indistinguishable on a phone.
    const grid = state.grid && state.grid <= 60 ? state.grid : null;
    return '<div class="fs-bars">' + [[p.leftNumerator,p.left], [p.rightNumerator,p.right]].map(([n,d]) => {
      const alignment = !grid ? '' : grid % d === 0 ? ' Цветной край на линии.' : ' Цветной край внутри клетки.';
      const label = 'Закрашено частей: ' + n + ' из ' + d + '.' + alignment;
      const mark = grid && grid % d ? ' fs-split' : '';
      return '<div class="fs-row' + mark + '">' + frac(n,d) + '<div class="fs-strip" role="img" aria-label="' + label + '">' +
        '<span class="fs-fill" style="width:' + 100*n/d + '%"></span>' + numberOfCuts(grid || d) + '</div></div>';
    }).join('') + '</div>';
  }
  function combined(p) {
    return '<div class="fs-combined fs-strip" role="img" aria-label="Закрашено клеток: ' + p.leftParts + ', затем ещё ' + p.rightParts +
      ' из ' + p.common + '."><span class="fs-fill" style="width:' + 100*p.leftNumerator/p.left + '%"></span>' +
      '<span class="fs-fill" style="left:' + 100*p.leftNumerator/p.left + '%;width:' + 100*p.rightNumerator/p.right + '%"></span>' + numberOfCuts(p.common) + '</div>';
  }
  function announce(message, tone = 'retry') {
    state.note = message;
    state.tone = tone;
    const el = host.querySelector('.fs-feedback');
    el.textContent = message;
    el.dataset.tone = tone;
    save();
    el.scrollIntoView({block:'nearest', behavior:'instant'});
  }
  function move(stage, note = '', inputs = {}) {
    state.stage = stage;
    state.inputs = inputs;
    state.note = note;
    state.tone = note ? 'ok' : '';
    save();
    render(true);
  }
  function checkGrid(p, preview = false) {
    const grid = read('parts');
    if (!Number.isSafeInteger(grid) || grid < 1) {
      announce('Введи целое число частей, большее нуля.');
      return;
    }
    state.grid = grid;
    if (grid === p.common && !preview) {
      move(p === guided ? 'convert' : 'guide-convert', 'Оба края попали на линии. ' + grid + ' — наименьшее общее кратное знаменателей.');
      return;
    }
    const split = [p.left,p.right].filter(d => grid % d !== 0);
    const larger = Math.max(p.left,p.right);
    const smaller = Math.min(p.left,p.right);
    const dense = grid > 60 ? 'Оставим исходные деления. Проверим число ' + grid + '. ' : '';
    let msg;
    if (split.length) {
      const edge = split.length === 2 ? 'Оба цветных края оказались внутри клеток.' :
        'Цветной край ' + (split[0] === p.left ? 'верхней' : 'нижней') + ' полоски внутри клетки.';
      const step = grid % larger === 0 && grid < p.common ?
        'Прибавь ещё ' + larger + '. Разделится ли новое число на ' + smaller + ' без остатка?' :
        'Начни с ' + larger + ' и прибавляй по ' + larger + ' до первого числа, которое делится на ' + smaller + '.';
      msg = (grid > 60 ? 'Число не делится на ' + split.join(' и на ') + '.' : edge) + ' ' + step;
    } else if (grid === p.common) {
      msg = 'Оба края на линиях. Есть ли меньшее число, которое делится и на ' + p.left + ', и на ' + p.right + '? Проверь свой выбор.';
    } else {
      msg = 'Подходит! Но можно взять меньше клеток. Проверь числа ' + larger + ', ' + (larger*2) + ', … Какое первым разделится на ' + smaller + ' без остатка?';
    }
    host.querySelector('.fs-bars').outerHTML = strips(p);
    announce(dense + msg, split.length ? 'retry' : 'ok');
    if (!preview) host.querySelector('#fs-parts').select();
  }
  function gridChoices(p) {
    return '<details class="fs-choices"><summary>Как выбрать число?</summary>' +
      '<p>Какая сетка подойдёт обеим дробям? Проверь догадку.</p>' +
      '<button type="button" data-trial="' + Math.max(p.left,p.right) + '">Большее из двух</button> ' +
      '<button type="button" data-trial="' + (p.left+p.right) + '">' + p.left + ' + ' + p.right + '</button> ' +
      '<button type="button" data-trial="' + (p.left*p.right) + '">' + p.left + ' · ' + p.right + '</button></details>';
  }
  function helpConvert(p, hint) {
    const first = read('left') !== p.leftParts;
    const id = first ? 'left' : 'right';
    const n = p[id + 'Numerator'], d = p[id], entered = read(id);
    const factor = p.common / d;
    const row = first ? 'верхнюю' : 'нижнюю';
    const prefix = first ? '' : 'Верхняя дробь верна. ';
    const field = host.querySelector('#fs-' + id);
    host.querySelectorAll('.fs-row').forEach((el, index) => el.classList.toggle('fs-focus', index === (first ? 0 : 1)));
    let reason = '';
    if (!Number.isSafeInteger(entered) && !hint) {
      reason = 'Впиши целое число над чертой ' + (first ? 'первой' : 'второй') + ' дроби.';
    } else if (factor === 1) {
      reason = 'Размер клетки уже тот же. Сверь число цветных клеток с числителем этой дроби.';
    } else if (entered === (first ? p.rightParts : p.leftParts) && entered !== n) {
      reason = 'Столько закрашено на другой полоске. Пересчитай клетки от начала до цветного края на этой.';
    } else if (hint) {
      reason = 'Клеток в одной доле: ' + p.common + ' : ' + d + ' = ' + factor + '.' +
        (n > 1 ? ' Сколько клеток в ' + n + ' таких долях?' : ' Проверь по закрашенной части.');
    } else if (entered === p.common) {
      reason = 'Это все клетки полоски. Сосчитай только закрашенные.';
    } else if (entered === factor && n > 1) {
      reason = 'Столько клеток в одной доле. Сколько их в ' + n + ' таких долях?';
    } else if (entered === n) {
      reason = 'Это прежний числитель. Во сколько раз увеличился знаменатель с ' + d + ' до ' + p.common + '? Умножь ' + n + ' на это число.';
    } else {
      reason = 'Узнай, сколько клеток в одной доле: ' + p.common + ' : ' + d + '. Умножь на число закрашенных долей (' + n + ').';
    }
    announce(prefix + 'Посмотри на ' + row + ' полоску. ' + reason, hint ? 'ok' : 'retry');
    field.select();
  }
  function helpSum(p, n, d) {
    if (d === 2*p.common && n === p.sum) {
      return 'Закрашенные клетки сосчитаны верно. За целое берём одну полоску. Сколько клеток в ней?';
    }
    if (d === p.left + p.right) {
      return 'Сложены знаменатели? ' + p.left + ' + ' + p.right + ' = ' + d + '. Проверь, делится ли ' + d + ' на оба знаменателя без остатка.';
    }
    if (d % p.left === 0 && d % p.right === 0) {
      if (n === p.leftNumerator + p.rightNumerator) {
        return 'Знаменатель подходит. Вверху сумма старых числителей. Вычисли ' + p.leftNumerator + ' · ' + d/p.left + ' + ' + p.rightNumerator + ' · ' + d/p.right + '.';
      }
      if (n === p.leftNumerator*d/p.left || n === p.rightNumerator*d/p.right) {
        return 'Получилась только ' + (n === p.leftNumerator*d/p.left ? 'первая' : 'вторая') + ' дробь. Прибавь числитель другой дроби со знаменателем ' + d + '.';
      }
      return 'Знаменатель подходит. Пересчитай числитель: ' + p.leftNumerator + ' · ' + d/p.left + ' + ' + p.rightNumerator + ' · ' + d/p.right + '.';
    }
    if (state.stage.endsWith('sum')) {
      return 'Посмотри на полоску. Над чертой запиши число цветных клеток, под чертой — всех клеток целой полоски.';
    }
    if (p.common % d === 0 && p.sum % (p.common/d) === 0) {
      return 'При сокращении дели оба числа на одно и то же число. Какой числитель получился до сокращения? Проверь его на полосках.';
    }
    return 'Проверь сумму до сокращения. Найди первое число, которое делится и на ' + p.left + ', и на ' + p.right + '.';
  }
  function check() {
    const p = problem();
    if (Object.values(state.inputs).some(value => value.trim().length > 6)) {
      announce('Запиши в каждом поле не больше шести цифр.');
      return;
    }
    if (state.stage.endsWith('grid')) return checkGrid(p);
    if (state.stage.endsWith('convert')) {
      if (read('left') !== p.leftParts || read('right') !== p.rightParts) return helpConvert(p, false);
      move(p === guided ? 'sum' : 'guide-sum');
      return;
    }
    const n = read('top'), d = read('bottom');
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d <= 0) {
      if (d === 0 && Number.isSafeInteger(n)) {
        if (state.stage === 'try') state.retried = true;
        if (isCheck()) host.querySelector('.fs-skip').hidden = false;
        announce('Знаменатель не может быть нулём. Измени число под чертой.');
      } else {
        announce('Введи числитель над чертой и положительный знаменатель под ней.');
      }
      return;
    }
    if (n * p.common !== d * p.sum) {
      if (state.stage === 'try') state.retried = true;
      if (isCheck()) {
        announce('Ответ пока не совпал. Проверь свою запись или отложи пример до разбора.');
        host.querySelector('.fs-skip').hidden = false;
      } else {
        announce(helpSum(p,n,d));
      }
      return;
    }
    if (p === guided) {
      state.grid = null;
      move('try', 'Первый пример решён. Теперь попробуй на других числах.');
    } else {
      if (inPractice) practice.results.push(state.support ? 'supported' : state.retried ? 'retry' : 'first');
      move('done');
    }
  }
  function review() {
    const missed = practice.results.flatMap((result,i) => result === 'first' ? [] : [i]);
    let body = '<ul class="fs-totals">' + Object.entries(outcomes).filter(([key]) => key !== 'skipped' || practice.results.includes(key)).map(([key,label]) =>
      '<li>' + label + ': <b>' + practice.results.filter(value => value === key).length + '</b></li>').join('') + '</ul>';
    if (!missed.length) return body + '<p>Все восемь с первой попытки. Попробуй теперь разложить знаменатели столбиком.</p>';
    body += '<p>Мысленно приведи дроби к одному знаменателю. Затем открой строку и сравни числители.</p>';
    return body + missed.map(i => {
      const p = practiceSet[i];
      return '<details class="fs-review"><summary>№ ' + (i+1) + ' · ' + addends(p) + '</summary>' +
        '<p>Клеток на каждой полоске: ' + p.common + '. Закрашено на верхней: ' +
        p.leftNumerator + ' · ' + p.common/p.left + ', на нижней: ' + p.rightNumerator + ' · ' + p.common/p.right + '.</p>' +
        '<div class="fs-expression">' + converted(p) + sumResult(p) + '</div></details>';
    }).join('');
  }
  function render(focus = false) {
    const p = problem();
    const grid = state.stage.endsWith('grid'), convert = state.stage.endsWith('convert');
    const independent = state.stage === 'try', done = state.stage === 'done';
    const completedSeries = practice.results.length === practiceSet.length;
    const number = practiceIndex() + 1;
    const practiceTitle = isCheck() ? 'Без подсказок · ' + (number-checkFrom) + ' из ' + (practiceSet.length-checkFrom) :
      (state.support ? 'Пример с полосками ' : 'Самостоятельный пример ') + number + ' из ' + practiceSet.length;
    const title = inPractice ? completedSeries ? 'Серия завершена' : practiceTitle :
      p === guided ? 'Сложи дроби' : done ? 'Оба примера решены' : independent ? 'Попробуй самостоятельно' : 'Разбери второй пример на полосках';
    let body;
    if (done) {
      const introResult = state.support ? 'Второй пример решён с полосками.' : state.retried ?
        'Второй пример решён после исправления.' : 'Второй пример решён самостоятельно с первой попытки.';
      const skipped = inPractice && practice.results[number-1] === 'skipped';
      const result = skipped ? 'Пример отложен до разбора.' :
        inPractice ? 'Пример решён ' + outcomes[practice.results[number-1]].toLowerCase() + '.' : introResult;
      const partial = practice.results.length > 0 || practice.step.support || practice.step.retried || Object.keys(practice.step.inputs).length > 0;
      const nextLabel = completedSeries ? (inPractice ? 'Начать серию заново' : 'Результат самостоятельной серии') :
        !inPractice && partial && practice.step.stage !== 'done' ? 'Продолжить самостоятельный пример' :
        practice.results.length >= checkFrom ? 'Дальше без подсказок' : 'Попробовать следующий пример';
      body = '<p>' + result + '</p>' + (skipped ? '' : '<div class="fs-expression">' + addends(p) + sumResult(p) + '</div>');
      if (inPractice && completedSeries) body += review();
      body += '<button type="button" class="fs-action fs-next">' + nextLabel + '</button>';
    } else {
      const question = grid ? 'На сколько равных клеток разделить каждую полоску, чтобы оба цветных края легли на линии? Найди минимум.' :
        convert ? 'Сколько новых клеток заняла каждая дробь?' :
        isCheck() && number === practiceSet.length ? 'Утром прочитали первую долю книги, вечером — вторую. Какую часть книги прочитали за день?' :
        independent ? 'Запиши сумму двух дробей.' : 'Сколько клеток получилось вместе? Запиши сумму дробью.';
      const controls = grid ? '<label for="fs-parts">Число частей</label>' + input('parts','Число частей') :
        convert ? frac(p.leftNumerator,p.left) + ' = ' + frac(input('left','Числитель первой дроби'),p.common) + '<span>и</span>' +
          frac(p.rightNumerator,p.right) + ' = ' + frac(input('right','Числитель второй дроби'),p.common) :
          frac(input('top','Числитель суммы'),input('bottom','Знаменатель суммы'));
      body = '<div class="fs-expression">' + addends(p) + '</div><p class="fs-question" id="fs-question">' + question + '</p>' +
        (independent ? '' : grid || convert ? strips(p) : '<div class="fs-converted">' + converted(p) + '</div>' + combined(p)) +
        '<form aria-labelledby="fs-question"' + (grid ? ' class="fs-grid-form"' : '') + '><div class="fs-answer">' + controls + '</div><button class="fs-action">' +
        (grid ? 'Разделить полоски' : 'Проверить') + '</button></form>' +
        '<p class="fs-feedback" role="status" aria-live="polite"></p>';
      if (isCheck()) {
        body += '<button type="button" class="fs-skip"' + (state.retried ? '' : ' hidden') + '>Отложить до разбора</button>';
      } else if (independent) {
        body += '<button type="button" class="fs-support">Показать полоски</button>';
      } else if (grid) {
        body += gridChoices(p);
      } else {
        body += '<button type="button" class="fs-hint">' + (convert ? 'Как пересчитать клетки?' : 'Что писать под чертой?') + '</button>';
      }
    }
    host.setAttribute('aria-label','Сложение дробей на полосках');
    host.innerHTML = '<div class="fs-lesson"><h1 tabindex="-1">' + title + '</h1>' + body +
      '<div class="fs-footer"><a>Разложить знаменатели столбиком →</a>' +
      (state.stage.startsWith('guide-') ? '<button type="button" class="fs-unassist">Вернуться к своему ответу</button>' : '') +
      (inPractice ? '<a class="fs-intro"></a>' : done ? '<button type="button" class="fs-reset">Начать заново</button>' : '') + '</div></div>';
    host.querySelector('.fs-footer a').href = practiceUrl;
    const back = host.querySelector('.fs-intro');
    if (back) {
      const introUrl = new URL(location.href);
      introUrl.hash = '';
      back.href = introUrl.href;
      back.textContent = intro.stage === 'done' ? 'К результату первых двух' : 'К вводному разбору';
    }
    for (const field of host.querySelectorAll('[data-field]')) {
      const id = field.dataset.field;
      field.value = state.inputs[id] || '';
      field.addEventListener('input', () => { state.inputs[id] = field.value; save(); });
    }
    const feedback = host.querySelector('.fs-feedback');
    if (feedback) {
      feedback.textContent = state.note;
      feedback.dataset.tone = state.tone;
    }
    host.querySelector('form')?.addEventListener('submit', event => { event.preventDefault(); check(); });
    for (const button of host.querySelectorAll('[data-trial]')) {
      button.addEventListener('click', () => {
        const field = host.querySelector('#fs-parts');
        field.value = state.inputs.parts = button.dataset.trial;
        host.querySelector('.fs-choices').open = false;
        checkGrid(p, true);
        field.focus({preventScroll:true});
        field.select();
      });
    }
    host.querySelector('.fs-hint')?.addEventListener('click', () => {
      if (convert) {
        if (read('left') === p.leftParts && read('right') === p.rightParts) {
          announce('Оба числителя подходят. Нажми «Проверить», чтобы соединить полоски.', 'ok');
        } else helpConvert(p, true);
      } else {
        announce('Размер клетки остался прежним. Оставь общий знаменатель. Вверху сложи ' + p.leftParts + ' и ' + p.rightParts + '.', 'ok');
      }
    });
    host.querySelector('.fs-skip')?.addEventListener('click', () => {
      practice.results.push('skipped');
      move('done');
    });
    host.querySelector('.fs-unassist')?.addEventListener('click', () => {
      state.grid = null;
      move('try', '', {...state.draft});
    });
    host.querySelector('.fs-support')?.addEventListener('click', () => {
      state.support = true;
      state.draft = {...state.inputs};
      state.grid = null;
      move('guide-grid');
    });
    host.querySelector('.fs-reset')?.addEventListener('click', () => { intro = state = fresh(); save(); render(true); });
    host.querySelector('.fs-next')?.addEventListener('click', () => {
      if (inPractice && completedSeries) practice = {step:newAttempt(), results:[]};
      else if (!completedSeries && practice.step.stage === 'done') practice.step = newAttempt();
      if (!inPractice) {
        write(PRACTICE_KEY,{...practice,checkMode:true});
        location.hash = 'practice';
      } else {
        state = practice.step;
        save();
        render(true);
      }
    });
    if (focus) {
      const next = host.querySelector('input') || host.querySelector('h1');
      next.focus({preventScroll:true});
      const rect = next.getBoundingClientRect();
      const top = window.visualViewport?.offsetTop || 0;
      const bottom = top + (window.visualViewport?.height || window.innerHeight);
      if (rect.top < top || rect.bottom > bottom) next.scrollIntoView({block:'nearest', behavior:'instant'});
    }
  }
  window.addEventListener('hashchange', route);
  route();
}

offerStripLesson().catch(() => {}); // The original trainer is available if an optional asset fails.
})();
