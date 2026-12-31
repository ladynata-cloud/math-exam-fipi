'use strict';
(() => {
  const articles = Array.from(document.querySelectorAll('.chapter'));
  const index = Array.from(document.querySelectorAll('.numbers a'));
  const selected = [...new Set((new URLSearchParams(location.search).get('pick') || '').split(',')
    .filter(key => /^(?:oge-(?:[1-9]|1[0-9]|2[0-5])|base-(?:[1-9]|1[0-9]|2[01])|profile-(?:[1-9]|1[0-9]))$/.test(key)))];
  if (selected.length) {
    document.querySelectorAll('a[href^="index.html"]:not(.add-topic)').forEach(a => {
      a.href = 'index.html?pick=' + selected.join(',') + a.hash;
    });
  }
  function show() {
    const selected = articles.find(a => '#' + a.id === location.hash) || articles[0];
    articles.forEach(a => { a.hidden = a !== selected; });
    index.forEach(a => {
      if (a.hash === '#' + selected.id) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    linkSheet(selected.dataset.topic);
    if (location.hash === '#' + selected.id) {
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:'start'});
    }
  }
  function linkSheet(key) {
    const picked = selected.includes(key);
    const ids = picked ? selected : [...selected, key];
    document.querySelectorAll('.add-topic').forEach(link => {
      link.href = 'index.html?pick=' + ids.join(',') + '#sheet';
      link.textContent = picked ? 'В моём листе · открыть' : 'Добавить в мой лист';
    });
  }
  document.documentElement.classList.add('enhanced');
  // Preserve the selection encoded in the fragment on keyboard skip links.
  for (const link of document.querySelectorAll('a[href="#main"],a[href="#contents"]')) {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      const section = document.querySelector(link.hash);
      section.tabIndex = -1;
      section.focus({preventScroll:true});
      section.scrollIntoView();
    });
  }
  window.addEventListener('hashchange', show);
  show();
})();
