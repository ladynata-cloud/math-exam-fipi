'use strict';
(() => {
  const list = document.getElementById('key-list');
  const bank = new Map(Array.from(list.children, item => [item.id, item]));
  const printButton = document.getElementById('print');
  const editLink = document.getElementById('edit');
  function show() {
    const hash = location.hash.slice(1).replace(/%2c/ig, ',');
    const keys = hash ? [...new Set(hash.split(','))] : [...bank.keys()];
    const valid = keys.every(k => bank.has(k));
    const selected = valid ? keys : [];
    document.getElementById('invalid').hidden = valid;
    printButton.disabled = !valid;
    editLink.href = 'index.html?pick=' + selected.join(',') + '#sheet';
    document.querySelectorAll('[data-sequence]').forEach(node => {
      node.hidden = node.dataset.sequence !== selected.join(',');
    });
    list.querySelector('.print-question')?.remove();
    list.replaceChildren(...selected.map(k => bank.get(k)));
    const note = document.querySelector('[data-sequence]:not([hidden])');
    if (note && list.firstElementChild) {
      const question = document.createElement('p');
      question.className = 'print-question';
      question.textContent = note.querySelector('h3').textContent + ' · ' + note.querySelector('[data-question]').textContent;
      list.firstElementChild.prepend(question);
    }
    list.querySelectorAll('a[href*="#n"]').forEach(link => {
      const path = link.getAttribute('href').split('?')[0].split('#')[0];
      link.setAttribute('href', path + '?pick=' + selected.join(',') + link.hash);
    });
    window.scrollTo(0, 0);
  }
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
  window.addEventListener('load', () => window.scrollTo(0, 0), {once:true});
  printButton.addEventListener('click', () => window.print());
  show();
  document.documentElement.classList.add('enhanced');
})();
