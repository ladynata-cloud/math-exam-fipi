/* The board/cabinet owns navigation inside its embedded trainer. */
(function () {
  'use strict';
  const nav = document.querySelector('nav.oge-wayfinding');
  if (!nav) return;
  if (window.self !== window.top || new URLSearchParams(location.search).get('board') === '1') {
    nav.hidden = true;
    return;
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
