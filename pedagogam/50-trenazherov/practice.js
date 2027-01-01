(() => {
  'use strict';
  const search = document.querySelector('.practice-search');
  const input = search.querySelector('input');
  const status = search.querySelector('[role=status]');
  const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const groups = new Set();
  const items = Array.from(document.querySelectorAll('a.topic'), link => {
    const row = link.closest('li');
    const group = row.closest('details');
    groups.add(group);
    const button = document.createElement('button');
    button.hidden = true;
    button.type = 'button';
    button.dataset.classShare = link.getAttribute('href');
    button.dataset.classTitle = link.textContent;
    button.textContent = 'Выдать классу · QR';
    button.setAttribute('aria-label', 'Выдать классу · ' + link.textContent);
    const project = document.createElement('a');
    const screen = new URL(link.href);
    screen.searchParams.set('mode','projector');
    project.href = screen.href;
    project.className = 'practice-project';
    project.textContent = 'На проектор';
    project.setAttribute('aria-label','На проектор · ' + link.textContent);
    row.querySelector('.links').prepend(project,button);
    return {row, text:normalize(link.textContent + ' ' + group.querySelector('summary').textContent)};
  });
  const openBeforeSearch = new Set();
  let searching = false;
  function filter() {
    const words = normalize(input.value.trim()).split(/\s+/);
    const active = Boolean(words[0]);
    if (!searching && active) {
      openBeforeSearch.clear();
      for (const group of groups) if (group.open) openBeforeSearch.add(group);
    }
    let count = 0;
    for (const {row, text} of items) {
      row.hidden = !words.every(word => text.includes(word));
      if (!row.hidden) count++;
    }
    for (const group of groups) {
      group.hidden = !group.querySelector('li:not([hidden])');
      group.open = active ? !group.hidden : openBeforeSearch.has(group);
    }
    status.textContent = count ? 'Показано ' + count + ' из ' + items.length : 'Совпадений нет. Попробуйте другое слово.';
    searching = active;
  }
  search.hidden = false;
  input.addEventListener('input', filter);
  if (input.value) filter();
})();
