(() => {
  'use strict';
  const catalog = document.querySelector('#catalog');
  if (catalog.hidden) return;
  const initialTitle = document.title;
  const grades = [...catalog.querySelectorAll('article')];
  const links = [...catalog.querySelectorAll('#classes nav a')];
  const controls = catalog.querySelector('#controls');
  const levels = catalog.querySelector('#levels');
  const copy = catalog.querySelector('#copy-class');
  const fallback = catalog.querySelector('#copy-fallback');
  const status = copy.querySelector('span');
  const copyLabel = status.textContent;
  let selected, level, statusTimer;

  function hideStatus() {
    clearTimeout(statusTimer);
    status.textContent = copyLabel;
    fallback.hidden = true;
  }

  function render() {
    const [, grade, filter] = /^#(class\d+)(?:-(base|adv))?$/.exec(location.hash) || [];
    selected = grades.find(article => article.id === grade) || catalog.querySelector('#class7');
    const hasLevels = !!selected.querySelector('.tracks');
    level = (hasLevels && filter) || '';
    for (const article of grades) article.hidden = article !== selected;
    for (const link of links) {
      if (link.hash === '#' + selected.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (controls.parentElement !== selected.querySelector('.grade-head')) {
      selected.querySelector('.grade-head').append(controls);
    }
    controls.hidden = false;
    levels.hidden = !hasLevels;
    for (const button of levels.children) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === level));
    }
    for (const section of selected.querySelectorAll('[data-level]')) {
      section.hidden = !!level && section.dataset.level !== level;
    }
    // The 10th grade has no separate advanced PDF. Hide an empty group.
    for (const group of selected.querySelectorAll('details')) {
      group.hidden = !group.querySelector('.run:not([hidden]), :scope > .links, :scope > [data-level]:not([hidden])');
    }
    document.title = grade === selected.id
      ? 'МЦКО по математике · ' + selected.querySelector('h2').textContent + ' — MathExam'
      : initialTitle;
    hideStatus();
  }

  // Keep the grade bar in view on selection. Without JS, every link is a regular anchor.
  function select(hash) {
    if (location.hash !== hash) history.pushState(null, '', hash);
    render();
  }
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(link.hash);
    });
  }
  for (const button of levels.children) {
    button.addEventListener('click', () => {
      const value = button.dataset.filter;
      select('#' + selected.id + (value ? '-' + value : ''));
    });
  }
  catalog.querySelector('footer a[href="#classes"]').addEventListener('click', event => {
    event.preventDefault();
    catalog.querySelector('#classes').scrollIntoView();
    links.find(link => link.hasAttribute('aria-current')).focus({ preventScroll: true });
  });

  function classURL() {
    return new URL('./#' + selected.id + (level ? '-' + level : ''), location.href).href;
  }

  copy.addEventListener('click', async () => {
    const url = classURL();
    hideStatus();
    try {
      await navigator.clipboard.writeText(url);
      if (classURL() !== url) return;
      status.textContent = 'Ссылка скопирована';
      statusTimer = setTimeout(hideStatus, 2200);
    } catch {
      if (classURL() !== url) return;
      fallback.hidden = false;
      fallback.value = url;
      fallback.focus();
      fallback.select();
      status.textContent = 'Скопируй ссылку ниже';
    }
  });
  window.addEventListener('hashchange', render);
  render();
})();
