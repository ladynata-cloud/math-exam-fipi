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

// Optional practice is entered only by a dedicated link on the public map.
// Keep the normal trainer usable when modules or styles cannot be loaded.
(function () {
  'use strict';
  const hit = /^[?]lesson=([1-9]|1[0-9]|2[0-5])$/.exec(location.search);
  if (!hit || !/^https?:$/.test(location.protocol) || location.hash ||
      window.self !== window.top || window.MathExamBookEdition) return;
  import('/oge/lesson-practice.js').then(m => m.start(Number(hit[1]))).catch(() => {});
})();

// Keep the native division model and gradebook in charge of the exercise.
(() => {
  if (window.self !== window.top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
      !/^\/trainers\/oge-basics\/(?:multiplication-division|percentages)\/(?!index\.)/.test(location.pathname) ||
      !location.pathname.endsWith('.html') || /[?&](board|learning|teacher|exam|room|embed|groupLesson)\b/.test(location.search)) return;
  const s = document.createElement('script');
  s.src = location.pathname.includes('/percentages/') ? '/assets/oge-percent-support.js' : '/assets/oge-division-support.js';
  document.head.append(s);
})();

// Optional united book route. Never load the personal course in shared or exam views.
(() => {
  if (self !== top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
      window.OgeCourseSharedMode || window.MathExamLearning?.managed ||
      /[?&](?:board|teacher|learning|groupLesson|g7-board|room|exam|embed|embedded|offline|preview|print)(?:=|&|$)/.test(location.search) ||
      document.querySelector('script[data-oge-school-entry]')) return;
  const src = document.createElement('script');
  src.dataset.ogeSchoolEntry = '1';
  src.src = '/assets/oge-book-path.js';
  document.head.append(src);
})();
