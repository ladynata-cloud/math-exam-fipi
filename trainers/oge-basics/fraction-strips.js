(function () {
'use strict';
const KEY = 'mathexam.fraction-strips.v1';
const stages = ['grid', 'convert', 'sum', 'try', 'guide-grid', 'guide-convert', 'guide-sum', 'done'];
const fresh = () => ({stage:'grid', grid:null, inputs:{}, note:'', tone:'', support:false, retried:false});

const PRACTICE_KEY = 'mathexam.fraction-strips.practice.v1';
const outcomes = {
  first: 'С первой попытки',
  retry: 'После исправления',
  supported: 'С полосками'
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
    if (typeof saved.inputs?.[id] === 'string') clean.inputs[id] = saved.inputs[id].slice(0, 6);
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
  css.href = new URL('fraction-strips.css?v=20261204-practice-screen', location.href).href;
  const styled = new Promise((resolve, reject) => { css.onload = resolve; css.onerror = reject; });
  document.head.append(css);
  await styled;
  const main = document.querySelector('main.wrap');
  const host = document.createElement('section');
  host.id = 'fs-entry';
  main.prepend(host);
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
  const save = () => inPractice ? write(PRACTICE_KEY,practice) : write(KEY,intro);
  const practiceIndex = () => practice.results.length - (practice.step.stage === 'done' ? 1 : 0);
  const problem = () => inPractice ? practiceSet[practiceIndex()] :
    ['grid','convert','sum'].includes(state.stage) ? guided : transfer;
  const input = (id, label) => '<input id="fs-' + id + '" data-field="' + id + '" aria-label="' + label + '" inputmode="numeric" autocomplete="off" maxlength="6">';
  const read = id => {
    const value = (state.inputs[id] || '').trim();
    return /^\d+$/.test(value) ? Number(value) : NaN;
  };
  const addends = p => frac(p.leftNumerator,p.left) + '<span>+</span>' + frac(p.rightNumerator,p.right);
  function sumResult(p) {
    const factor = gcd(p.sum,p.common);
    const equals = (n,d) => '<span class="fs-equal"> = ' + frac(n,d) + '</span>';
    return equals(p.sum,p.common) + (factor > 1 ? equals(p.sum/factor,p.common/factor) : '');
  }
  const numberOfCuts = grid => Array.from({length:Math.max(0, grid - 1)}, (_, i) =>
    '<i class="fs-seam" style="left:' + (i+1)*100/grid + '%"></i>').join('');
  function strips(p) {
    // At higher densities individual cells become indistinguishable on a phone.
    const grid = state.grid && state.grid <= 60 ? state.grid : 0;
    return '<div class="fs-bars">' + [[p.leftNumerator,p.left], [p.rightNumerator,p.right]].map(([n,d]) => {
      const alignment = !state.grid ? '' : state.grid % d === 0 ? ' Цветной край на линии.' : ' Цветной край внутри клетки.';
      const label = 'Закрашено частей: ' + n + ' из ' + d + '.' + alignment;
      return '<div class="fs-row">' + frac(n,d) + '<div class="fs-strip" role="img" aria-label="' + label + '">' +
        '<span class="fs-fill" style="width:' + 100*n/d + '%"></span>' + numberOfCuts(grid) + '</div></div>';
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
  }
  function move(stage, note = '') {
    state.stage = stage;
    state.inputs = {};
    state.note = note;
    state.tone = note ? 'ok' : '';
    save();
    render(true);
  }
  function checkGrid(p) {
    const grid = read('parts');
    if (!Number.isSafeInteger(grid) || grid < 1) {
      announce('Введи целое число частей, большее нуля.');
      return;
    }
    state.grid = grid;
    if (grid === p.common) {
      move(p === guided ? 'convert' : 'guide-convert', 'Оба края попали на линии. ' + grid + ' — наименьшее общее кратное знаменателей.');
      return;
    }
    const split = [p.left,p.right].filter(d => grid % d !== 0);
    const dense = grid > 60 ? 'Для такой частой сетки проверим делимость чисел. ' : '';
    const msg = split.length
      ? dense + (split.length === 2 ? 'Оба цветных края оказались внутри клеток.' :
          'Цветной край ' + (split[0] === p.left ? 'верхней' : 'нижней') + ' полоски внутри клетки.') +
        ' Найди число, которое делится и на ' + p.left + ', и на ' + p.right + '.'
      : dense + 'Подходит! Цветные части занимают ' + (grid/p.left*p.leftNumerator) + ' и ' + (grid/p.right*p.rightNumerator) +
        ' целых клеток. Найдёшь сетку с меньшим числом равных частей?';
    host.querySelector('.fs-bars').outerHTML = strips(p);
    announce(msg, split.length ? 'retry' : 'ok');
    host.querySelector('#fs-parts').select();
  }
  function check() {
    const p = problem();
    if (state.stage.endsWith('grid')) return checkGrid(p);
    if (state.stage.endsWith('convert')) {
      if (read('left') !== p.leftParts || read('right') !== p.rightParts) {
        const first = read('left') !== p.leftParts;
        announce('Проверь ' + (first ? 'верхнюю' : 'нижнюю') + ' полоску. Сколько клеток из ' + p.common + ' закрашено?');
        host.querySelector(first ? '#fs-left' : '#fs-right').select();
        return;
      }
      move(p === guided ? 'sum' : 'guide-sum');
      return;
    }
    const n = read('top'), d = read('bottom');
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d <= 0) {
      if (state.stage === 'try' && Number.isSafeInteger(n) && d === 0) state.retried = true;
      announce('Введи числитель над чертой и положительный знаменатель под ней.');
      return;
    }
    if (n * p.common !== d * p.sum) {
      if (state.stage === 'try') state.retried = true;
      let msg;
      if (d === p.left + p.right) {
        msg = 'Сложены знаменатели. Сначала выбери одинаковый размер долей для обеих дробей.';
      } else if (d % p.left === 0 && d % p.right === 0 && n === p.leftNumerator + p.rightNumerator) {
        msg = 'Ты сложил исходные числители. При приведении умножь каждый числитель на тот же множитель, что и его знаменатель.';
      } else if (d % p.left === 0 && d % p.right === 0) {
        msg = 'Знаменатель подходит. Приведи обе дроби к нему и сложи новые числители.';
      } else {
        msg = state.stage === 'try' ? 'Проверь сумму до сокращения: сначала найди общий знаменатель и дополнительные множители.' :
          'Сосчитай все цветные клетки. Под чертой запиши, сколько клеток в целом.';
      }
      announce(msg);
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
  function render(focus = false) {
    const p = problem();
    const grid = state.stage.endsWith('grid'), convert = state.stage.endsWith('convert');
    const independent = state.stage === 'try', done = state.stage === 'done';
    const completedSeries = practice.results.length === practiceSet.length;
    const number = practiceIndex() + 1;
    const practiceTitle = (state.support ? 'Пример с полосками ' : 'Самостоятельный пример ') + number + ' из ' + practiceSet.length;
    const title = inPractice ? completedSeries ? 'Серия завершена' : practiceTitle :
      p === guided ? 'Сложи дроби' : done ? 'Оба примера решены' : independent ? 'Попробуй самостоятельно' : 'Разбери второй пример на полосках';
    let body;
    if (done) {
      const introResult = state.support ? 'Второй пример решён с полосками.' : state.retried ?
        'Второй пример решён после исправления.' : 'Второй пример решён самостоятельно с первой попытки.';
      const result = inPractice ? 'Пример решён ' + outcomes[practice.results[number-1]].toLowerCase() + '.' : introResult;
      const partial = practice.results.length > 0 || practice.step.support || practice.step.retried || Object.keys(practice.step.inputs).length > 0;
      const nextLabel = completedSeries ? (inPractice ? 'Начать серию заново' : 'Результат самостоятельной серии') :
        !inPractice && partial && practice.step.stage !== 'done' ? 'Продолжить самостоятельный пример' : 'Ещё один пример без подсказки';
      body = '<p>' + result + '</p><div class="fs-expression">' + addends(p) + sumResult(p) + '</div>';
      if (inPractice && completedSeries) {
        body += '<ul class="fs-totals">' + Object.entries(outcomes).map(([key,label]) =>
          '<li>' + label + ': <b>' + practice.results.filter(value => value === key).length + '</b></li>').join('') + '</ul>';
      }
      body += '<button type="button" class="fs-action fs-next">' + nextLabel + '</button>';
    } else {
      const question = grid ? 'Подбери наименьшее число равных клеток, чтобы оба цветных края попали на линии.' :
        convert ? 'Сколько новых клеток заняла каждая дробь?' :
        independent ? 'Запиши сумму двух дробей.' : 'Сколько клеток получилось вместе? Запиши сумму дробью.';
      const controls = grid ? '<label for="fs-parts">Число частей</label>' + input('parts','Число частей') :
        convert ? frac(p.leftNumerator,p.left) + ' = ' + frac(input('left','Числитель первой дроби'),p.common) + '<span>и</span>' +
          frac(p.rightNumerator,p.right) + ' = ' + frac(input('right','Числитель второй дроби'),p.common) :
          frac(input('top','Числитель суммы'),input('bottom','Знаменатель суммы'));
      body = '<div class="fs-expression">' + addends(p) + '</div><p class="fs-question" id="fs-question">' + question + '</p>' +
        (independent ? '' : grid || convert ? strips(p) : combined(p)) +
        '<form aria-labelledby="fs-question"' + (grid ? ' class="fs-grid-form"' : '') + '><div class="fs-answer">' + controls + '</div><button class="fs-action">' +
        (grid ? 'Разделить полоски' : 'Проверить') + '</button></form>';
      if (independent) body += '<button type="button" class="fs-support">Показать полоски</button>';
    }
    host.setAttribute('aria-label','Сложение дробей на полосках');
    host.innerHTML = '<div class="fs-lesson"><h1 tabindex="-1">' + title + '</h1>' + body +
      '<p class="fs-feedback" role="status" aria-live="polite"></p><div class="fs-footer"><a>Разложить знаменатели столбиком →</a>' +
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
    feedback.textContent = state.note;
    feedback.dataset.tone = state.tone;
    host.querySelector('form')?.addEventListener('submit', event => { event.preventDefault(); check(); });
    host.querySelector('.fs-support')?.addEventListener('click', () => {
      state.support = true;
      state.grid = null;
      move('guide-grid');
    });
    host.querySelector('.fs-reset')?.addEventListener('click', () => { intro = state = fresh(); save(); render(true); });
    host.querySelector('.fs-next')?.addEventListener('click', () => {
      if (inPractice && completedSeries) practice = {step:newAttempt(), results:[]};
      else if (!completedSeries && practice.step.stage === 'done') practice.step = newAttempt();
      if (!inPractice) {
        write(PRACTICE_KEY,practice);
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
