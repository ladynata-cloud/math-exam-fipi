// Keep the one-click practice links as the default, including without JS.
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const grid = document.querySelector('.profile-numbers');
  const buttons = document.querySelectorAll('[data-guide]');
  const numbers = [...grid.querySelectorAll('a')];
  const links = numbers.map(a => a.getAttribute('href'));

  function choose(mode) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.guide === mode)));
    grid.hidden = mode === 'help';
    get('guide-help').hidden = mode !== 'help';
    numbers.forEach((a, i) => {
      a.setAttribute('href', mode === 'plan' ? '#number-' + (i + 1) : links[i]);
    });
  }
  buttons.forEach(button => button.onclick = () => choose(button.dataset.guide));
  // Restore direct links before strategy.js applies the teacher's clean=1.
  // A fragment alone would keep ?c=… in a copied link. Give the return
  // and the separate finance worksheet the same clean URLs as the course.
  const extraLinks = [...document.querySelectorAll(
    '.number-plan a[href="#profile-top"], .number-plan a[href="/docs/exam-lab/profile16-repayment-plans.html"]'
  )].map(a => [a, a.getAttribute('href')]);
  const query = new URLSearchParams(location.search);
  document.addEventListener('ege:teacher', event => {
    choose('solve');
    const clean = event.detail || query.has('c') || query.get('clean') === '1';
    for (const [a, raw] of extraLinks) {
      if (!clean) a.setAttribute('href', raw);
      else {
        const target = new URL(raw, location.href);
        target.search = '?clean=1';
        a.setAttribute('href', target.pathname + target.search + target.hash);
      }
    }
  }, true);
  document.querySelector('.guide-switch').hidden = false;
  get('guide-help').hidden = true;

  function openPlan() {
    const match = /^#number-([1-9]|1[0-9])$/.exec(location.hash);
    if (!match) return;
    const card = get('number-' + match[1]);
    if (card.hidden) {
      const area = get('study-area');
      area.value = '';
      area.dispatchEvent(new Event('change'));
    }
    const plan = card.querySelector('.number-plan');
    plan.open = true;
    if (match[1] === '18') get('level-demo').open = true;
    card.scrollIntoView({block:'start',behavior:'instant'});
    plan.querySelector('summary').focus({preventScroll:true});
  }
  window.addEventListener('hashchange', openPlan);
  document.addEventListener('click', event => {
    if (location.hash && event.target.closest('a')?.getAttribute('href') === location.hash) openPlan();
  });
  openPlan();

  const plans = [...document.querySelectorAll('.number-plan')];
  // Separate from scored work and from the 14 legacy checkboxes. Each record
  // is independent, so changes in another tab cannot erase the entire map.
  const dates = new Map();
  const day = (stamp, offset) => {
    const date = new Date(stamp);
    date.setHours(0,0,0,0);
    date.setDate(date.getDate() + offset);
    return date;
  };
  const format = date => date.toLocaleDateString('ru-RU', {day:'numeric',month:'long'});
  function schedule() {
    const box = get('due-numbers');
    box.replaceChildren();
    for (const [n,stamp] of [...dates].sort((a,b) => a[1]-b[1])) {
      const first = day(stamp,2), second = day(stamp,7);
      const a = document.createElement('a');
      a.href = '#number-' + n;
      a.textContent = '№' + n + ' · ' + format(first) + ' и ' + format(second);
      if (Date.now() >= first) a.textContent += ' · можно повторить';
      box.append(a);
    }
  }
  plans.forEach((plan, i) => {
    const n = i + 1;
    const log = plan.querySelector('.plan-log');
    const key = 'ege_prof_plan_v1_' + n;
    const select = log.querySelector('select');
    const status = log.querySelector('p');
    let saved = true;
    function update(record) {
      const stamp = record?.time;
      select.value = [...select.options].some(option => option.value === record?.mark) ? record.mark : '';
      if (select.value === 'repeat' && Number.isSafeInteger(stamp) && stamp > 0 && stamp <= Date.now()) {
        dates.set(n, stamp);
        status.textContent = 'Новая задача без образца — ' + format(day(stamp,2)) +
          '. Объясни решение — ' + format(day(stamp,7)) + '.';
      } else {
        dates.delete(n);
        if (select.value === 'repeat') select.value = '';
        status.textContent = 'Личная отметка в этом браузере. На результат задачи не влияет.';
      }
      if (!saved) status.textContent += ' Хранилище недоступно. Отметка видна до закрытия страницы.';
    }
    let initial;
    try { initial = JSON.parse(localStorage.getItem(key)); } catch { saved = false; }
    update(initial);
    select.onchange = () => {
      const record = {mark:select.value, time:Date.now()};
      try {
        if (record.mark) localStorage.setItem(key,JSON.stringify(record));
        else localStorage.removeItem(key);
        saved = true;
      } catch { saved = false; }
      update(record);
      schedule();
    };
    log.hidden = false;
  });
  schedule();

  // y = |(x - 5)^2 - 5|. Sample the curve for display only; solve for
  // intersections exactly, including a coincident pair and the tangent.
  const x = t => 140 + t * 25;
  const y = v => 136 - 11 * v;
  const points = Array.from({length:161}, (_, i) => i/20 - 4);
  points.push(-Math.sqrt(5), Math.sqrt(5));
  points.sort((a,b) => a-b);
  get('level-curve').setAttribute('d',points.map(t => x(t) + ' ' + y(Math.abs(t*t-5))).join(' L').replace(/^/,'M'));
  function plot() {
    const b = Number(get('level').value);
    const roots = new Set();
    if (b >= 0) for (const square of [5+b,5-b]) {
      if (square < 0) continue;
      roots.add(Math.sqrt(square));
      roots.add(-Math.sqrt(square));
    }
    get('level-line').setAttribute('d','M12 '+y(b)+'H269');
    get('level-points').replaceChildren(...[...roots].map(t => {
      const point = document.createElementNS('http://www.w3.org/2000/svg','circle');
      point.setAttribute('cx', x(t));
      point.setAttribute('cy', y(b));
      point.setAttribute('r','4.5');
      return point;
    }));
    const result = get('level-count');
    const locale = document.documentElement.lang || 'ru';
    const values = {count:roots.size.toLocaleString(locale), height:b.toLocaleString(locale)};
    get('level-value').value = values.height;
    result.textContent = result.dataset.template.replace(/\{(count|height)\}/g, (_, key) => values[key]);
  }
  get('level').oninput = plot;
  get('level-graph').hidden = false;
  plot();
})();
