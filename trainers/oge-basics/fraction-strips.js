(function () {
'use strict';
const KEY = 'mathexam.fraction-strips.v1';
const stages = ['grid', 'convert', 'sum', 'try', 'guide-grid', 'guide-convert', 'guide-sum', 'done'];
const fresh = () => ({stage:'grid', grid:null, inputs:{}, note:'', tone:'', support:false, retried:false});

function readProgress() {
  const clean = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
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
  } catch { /* The lesson also runs with storage disabled. */ }
  return clean;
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
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('fraction-strips.css?v=20261204', location.href).href;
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
  const guided = {left:4, right:6, common:12};
  const transfer = {left:6, right:9, common:18};
  for (const example of [guided, transfer]) {
    example.leftParts = example.common / example.left;
    example.rightParts = example.common / example.right;
    example.sum = example.leftParts + example.rightParts;
  }
  const frac = (numerator, denominator) => '<span class="fs-frac" role="math"><span>' + numerator +
    '</span><span class="fs-divider">/</span><span>' + denominator + '</span></span>';
  let state = readProgress();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
  const problem = () => ['grid','convert','sum'].includes(state.stage) ? guided : transfer;
  const input = (id, label) => '<input id="fs-' + id + '" data-field="' + id + '" aria-label="' + label + '" inputmode="numeric" autocomplete="off" maxlength="6">';
  const read = id => {
    const value = (state.inputs[id] || '').trim();
    return /^\d+$/.test(value) ? Number(value) : NaN;
  };
  const addends = p => frac(1,p.left) + '<span>+</span>' + frac(1,p.right);
  const numberOfCuts = grid => Array.from({length:Math.max(0, grid - 1)}, (_, i) =>
    '<i class="fs-seam" style="left:' + (i+1)*100/grid + '%"></i>').join('');
  function strips(p) {
    // At higher densities individual cells become indistinguishable on a phone.
    const grid = state.grid && state.grid <= 60 ? state.grid : 0;
    return '<div class="fs-bars">' + [p.left, p.right].map(d => {
      const alignment = !state.grid ? '' : state.grid % d === 0 ? ' Цветной край на линии.' : ' Цветной край внутри клетки.';
      const label = 'Закрашена одна из ' + d + ' равных частей.' + alignment;
      return '<div class="fs-row">' + frac(1,d) + '<div class="fs-strip" role="img" aria-label="' + label + '">' +
        '<span class="fs-fill" style="width:' + 100/d + '%"></span>' + numberOfCuts(grid) + '</div></div>';
    }).join('') + '</div>';
  }
  function combined(p) {
    return '<div class="fs-combined fs-strip" role="img" aria-label="Сначала ' + p.leftParts + ' клетки, затем ещё ' + p.rightParts +
      ' из ' + p.common + '."><span class="fs-fill" style="width:' + 100/p.left + '%"></span>' +
      '<span class="fs-fill" style="left:' + 100/p.left + '%;width:' + 100/p.right + '%"></span>' + numberOfCuts(p.common) + '</div>';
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
      : dense + 'Подходит! Цветные части занимают ' + (grid/p.left) + ' и ' + (grid/p.right) +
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
      announce('Введи числитель над чертой и положительный знаменатель под ней.');
      return;
    }
    if (n * p.common !== d * p.sum) {
      if (state.stage === 'try') state.retried = true;
      const msg = d === p.left + p.right
        ? 'Сложены знаменатели. Сначала выбери одинаковый размер долей для обеих дробей.'
        : state.stage === 'try' ? 'Проверь, к какому общему знаменателю приводятся обе дроби.' :
          'Сосчитай все цветные клетки. Под чертой запиши, сколько клеток в целом.';
      announce(msg);
      return;
    }
    if (p === guided) {
      state.grid = null;
      move('try', 'Первый пример решён. Теперь попробуй на других числах.');
    } else {
      move('done');
    }
  }
  function render(focus = false) {
    const p = problem();
    const grid = state.stage.endsWith('grid'), convert = state.stage.endsWith('convert');
    const independent = state.stage === 'try', done = state.stage === 'done';
    const title = p === guided ? 'Сложи дроби на полосках' : done ? 'Оба примера решены' : independent ? 'Попробуй самостоятельно' : 'Разбери второй пример на полосках';
    let body;
    if (done) {
      const result = state.support ? 'Второй пример решён с полосками.' : state.retried ? 'Второй пример решён после исправления.' : 'Второй пример решён самостоятельно с первой попытки.';
      body = '<p>' + result + '</p><div class="fs-expression">' + addends(transfer) + ' = ' + frac(transfer.sum,transfer.common) + '</div>';
    } else {
      const question = grid ? 'Раздели обе полоски на равные клетки. При каком наименьшем числе клеток оба цветных края попадут на линии?' :
        convert ? 'Сколько новых клеток заняла каждая дробь?' :
        independent ? 'Запиши сумму двух дробей.' : 'Сколько клеток получилось вместе? Запиши сумму дробью.';
      const controls = grid ? '<label for="fs-parts">Число частей</label>' + input('parts','Число частей') :
        convert ? frac(1,p.left) + ' = ' + frac(input('left','Числитель первой дроби'),p.common) + '<span>и</span>' +
          frac(1,p.right) + ' = ' + frac(input('right','Числитель второй дроби'),p.common) :
          frac(input('top','Числитель суммы'),input('bottom','Знаменатель суммы'));
      body = '<div class="fs-expression">' + addends(p) + '</div><p class="fs-question" id="fs-question">' + question + '</p>' +
        (independent ? '' : grid || convert ? strips(p) : combined(p)) +
        '<form aria-labelledby="fs-question"><div class="fs-answer">' + controls + '</div><button class="fs-action">' +
        (grid ? 'Разделить полоски' : 'Проверить') + '</button></form>';
      if (independent) body += '<button type="button" class="fs-support">Показать полоски</button>';
    }
    host.setAttribute('aria-label','Сложение дробей на полосках');
    host.innerHTML = '<div class="fs-lesson"><h1 tabindex="-1">' + title + '</h1>' + body +
      '<p class="fs-feedback" role="status" aria-live="polite"></p><div class="fs-footer"><a>Разложить знаменатели столбиком →</a>' +
      (done ? '<button type="button" class="fs-reset">Начать заново</button>' : '') + '</div></div>';
    host.querySelector('.fs-footer a').href = practiceUrl;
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
    host.querySelector('.fs-reset')?.addEventListener('click', () => { state = fresh(); save(); render(true); });
    if (focus) (host.querySelector('input') || host.querySelector('h1')).focus({preventScroll:true});
  }
  render();
}

offerStripLesson().catch(() => {}); // The original trainer is available if an optional asset fails.
})();
