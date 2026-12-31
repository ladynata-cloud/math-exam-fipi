// Only included in the exported EGE Base practice file. The shared runtime
// resolves site URLs first, including links added after a wrong answer.
(() => {
  'use strict';
  function prepare(link) {
    if (!/^https?:$/.test(link.protocol) ||
        (link.origin === location.origin && link.pathname === location.pathname)) return;
    if (link.origin === MathExamTrainerOffline.origin) {
      if (link.matches('header .path-home')) {
        link.href = '#map';
        link.setAttribute('aria-label', 'MathExam · все задания');
        return;
      }
      if (/^\/ege-baza\/(index\.html)?$/.test(link.pathname)) {
        if (link.matches('header .reader-parent > a')) {
          const label = document.createElement('span');
          label.className = 'offline-edition';
          label.textContent = 'ЕГЭ база · без интернета';
          link.replaceWith(label);
          return;
        }
        if (link.matches('header .course-catalog')) {
          link.href = '#map';
          link.removeAttribute('target');
          link.removeAttribute('rel');
          link.removeAttribute('aria-label');
          link.textContent = 'Каталог заданий №1–21';
          return;
        }
        if (/^#task\?pos=([1-9]|1\d|2[01])$/.test(link.hash)) {
          link.setAttribute('href', link.hash);
          return;
        }
        if (link.hash === '#today') {
          const home = new URL(location.href);
          home.search = '';
          home.hash = 'map';
          link.href = home.href;
          return;
        }
      }
    }
    link.target = '_blank';
    link.relList.add('noopener');
    link.dataset.online = '';
    link.title = 'Нужен интернет. Откроется в новой вкладке.';
  }

  function scan(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.matches('a[href]')) prepare(node);
    node.querySelectorAll('a[href]').forEach(prepare);
  }
  scan(document.documentElement);
  new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(scan);
  }).observe(document.body, { childList: true, subtree: true });

  // The lesson router already draws the 21 cards for an exam-position hash.
  // Expand the actual position after rendering, even on reload or Back.
  function showPosition() {
    if (location.hash === '#map') {
      document.querySelector('#search')?.scrollIntoView({ block: 'center' });
      return;
    }
    const match = /^#task\?pos=([1-9]|1\d|2[01])$/.exec(location.hash);
    if (!match) return;
    const card = document.querySelectorAll('#cards .card')[Number(match[1]) - 1];
    if (!card) return;
    card.querySelector('details').open = true;
    card.querySelector('summary').focus({ preventScroll: true });
    card.scrollIntoView({ block: 'start' });
  }
  document.addEventListener('click', event => {
    if (location.hash !== '#map' || !event.target.closest('a.course-catalog')) return;
    const search = document.querySelector('#search');
    if (search?.value) {
      search.value = '';
      search.dispatchEvent(new Event('input'));
    }
    showPosition();
  });
  window.addEventListener('hashchange', showPosition);
  showPosition();
})();
