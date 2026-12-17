/* The board/cabinet owns navigation inside its embedded trainer. */
(function () {
  'use strict';
  const nav = document.querySelector('nav.oge-wayfinding');
  if (!nav) return;
  if (window.self !== window.top || new URLSearchParams(location.search).get('board') === '1') {
    nav.hidden = true;
    return;
  }

  // Keep the six assessed items and their progress intact. The optional primer
  // is outside #map, which the module replaces when marks change.
  const path = (location.pathname || '').replace(/index\.html$/, '');
  // Keep the standard two return links intact. The worksheet is an optional
  // practice route, outside saved assignments, book editions and shared rooms.
  const collections = {
    '/trainers/oge-task6-fractions.html': ['6', 'Дробь в знаменателе'],
    '/trainers/oge-task8-powers-roots.html': ['8', 'Дроби с корнями'],
    '/trainers/oge-task9-equations.html': ['9.1', '5 типов уравнений'],
    '/trainers/oge-task10-probability.html': ['10.1', '7 типов задач на вероятность'],
    '/trainers/oge-task15-triangles.html': ['15.1', 'Биссектриса и медиана'],
    '/trainers/oge-task16-circle.html': ['16.1', '4 типа задач на окружность'],
    '/trainers/oge-task17-quadrilaterals.html': ['17.1', 'Ромб и трапеция'],
    '/trainers/oge-task20-equations.html': ['20.1', 'Неравенства и системы']
  };
  const collection = collections[path];
  if (collection && /^https?:$/.test(location.protocol) && !window.MathExamBookEdition) {
    const query = new URLSearchParams(location.search);
    if (!['board','learning','embed','embedded','groupLesson','room','exam','teacher','homework'].some(k=>query.has(k))
        && !query.getAll('mode').includes('exam') && !document.querySelector('[data-oge-collection]')) {
      const link = document.createElement('a');
      link.dataset.ogeCollection = collection[0];
      link.href = '/oge/novye-zadaniya/#' + collection[0] + '/1';
      link.textContent = 'Сборник ОГЭ-2026 · ' + collection[1] + ' →';
      link.style.cssText = 'box-sizing:border-box;display:flex;align-items:center;min-height:44px;width:100%;max-width:1100px;margin:0 auto;padding:9px 24px;color:#135743;background:#e9f5ee;font:600 16px/1.4 system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere';
      nav.after(link);
    }
  }

  const percentStart = {
    '/trainers/oge-basics/': ['#percentages .percent-card .actions', 'oge-basics'],
    '/trainers/oge-basics/percentages/': ['header.card', 'oge-percent'],
    '/trainers/oge-basics/percentages/percent-meaning.html': ['#view-home', 'oge-meaning']
  }[path];
  if (percentStart && /^https?:$/.test(location.protocol) && !window.MathExamBookEdition) {
    const params = new URLSearchParams(location.search);
    const parent = document.querySelector(percentStart[0]);
    if (parent && !['board','learning','embed','embedded','groupLesson','room','exam','teacher'].some(k => params.has(k))
        && !params.getAll('mode').includes('exam') && !parent.querySelector('[data-percent-intro]')) {
      const intro = document.createElement('a');
      intro.dataset.percentIntro = percentStart[1];
      intro.href = '/trainers/prosto-procenty-6.html?from=' + percentStart[1];
      intro.className = 'btn ' + (percentStart[1] === 'oge-basics' ? 'secondary' : 'ghost');
      intro.textContent = 'Просто проценты с нуля';
      if (percentStart[1] === 'oge-basics') parent.prepend(intro);
      else {
        const lead = document.createElement('p');
        lead.append('Трудно представить 1%? ', intro);
        if (percentStart[1] === 'oge-percent') parent.append(lead);
        else parent.prepend(lead);
      }
    }
  }

  // This route is opened only by the graph example on the teacher's page.
  if (location.pathname !== '/trainers/oge-task11-graphs-trainer.html' ||
      location.search !== '?from=lessons' || location.protocol === 'file:') return;
  const check = document.getElementById('m4-check');
  const explanation = document.getElementById('m4-show');
  const success = document.getElementById('m4-good');
  const next = document.getElementById('m4-next');
  if (!check || !explanation || !success || !next) return;
  function showAfterAttempt() {
    // The exercise reveals its explanation on an accepted wrong attempt and
    // its success panel on a correct one. Empty or repeated choices do neither.
    if (explanation.hidden && !success.classList.contains('show')) return;
    const link = document.createElement('a');
    link.className = 'btn btn-ghost';
    link.href = '/lessons/#contact-graphs';
    link.rel = 'noreferrer';
    link.textContent = 'Обсудить графики ОГЭ с Натальей Михайловной';
    next.after(link);
    // The local-copy button serializes the live document in its click handler.
    document.getElementById('dl-html').addEventListener('click', () => {
      link.remove();
      window.setTimeout(() => next.after(link), 0);
    }, {capture: true});
    check.removeEventListener('click', showAfterAttempt);
  }
  check.addEventListener('click', showAfterAttempt);
})();
