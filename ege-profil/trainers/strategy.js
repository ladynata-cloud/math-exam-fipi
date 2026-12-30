// Shared utilities for the EGE course entrances and practice sheets.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const root = document.documentElement;
  const entrance = !!document.querySelector('script[data-course][src$="strategy.js"]');
  const forced = params.has('c') || params.get('clean') === '1';
  const links = new WeakMap();

  // Pass the clean flag, never a class token, to exercises inserted by a course router.
  function cleanLink(a) {
    if (!a.matches('a[href]') || a.hasAttribute('download') || a.getAttribute('href')?.startsWith('#')) return;
    let url;
    try { url = new URL(a.href); } catch { return; }
    if (url.origin !== location.origin || url.searchParams.get('clean') === '1' ||
        !/^\/(ege-profil|ege-baza|trainers|books|exam-lab|geometry-memory|stereo-course)\//.test(url.pathname)) return;
    url.searchParams.set('clean', '1');
    links.set(a, a.getAttribute('href'));
    a.href = url.pathname + url.search + url.hash;
  }
  const observer = new MutationObserver(records => {
      for (const rec of records) {
        if (rec.type === 'attributes') cleanLink(rec.target);
        for (const el of rec.addedNodes) {
          if (el.nodeType !== 1) continue;
          if (el.matches('a[href]')) cleanLink(el);
          el.querySelectorAll('a[href]').forEach(cleanLink);
        }
      }
  });
  function setClean(on) {
    const active = forced || on;
    root.classList.toggle('clean-course', active);
    observer.disconnect();
    if (active) {
      document.querySelectorAll('a[href]').forEach(cleanLink);
      observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['href'] });
    } else {
      for (const link of document.links) {
        if (links.has(link)) link.setAttribute('href', links.get(link));
      }
    }
  }
  if (forced) setClean(true);
  if (entrance) {
    document.addEventListener('ege:teacher', e => setClean(e.detail));
    return;
  }

  const pairs = location.pathname.endsWith('/contrast-pairs.html');
  const nav = document.createElement('nav');
  nav.className = 'study-nav no-print';
  nav.setAttribute('aria-label', 'Учебные материалы');
  nav.innerHTML = '<a href="/ege-profil/#course-catalog">← Профиль</a>' +
    (pairs ? '<a href="/ege-baza/">База</a>' : '') +
    '<button type="button" aria-pressed="false">На доску</button><button type="button">Печать А4</button>';
  const panel = document.createElement('div');
  panel.hidden = true;
  panel.className = 'study-qr no-print';
  document.body.prepend(nav, panel);
  const [show, print] = nav.querySelectorAll('button');
  print.onclick = () => window.print();
  const board = document.createElement('a');
  board.textContent = 'Открыть на общей доске';
  board.target = '_blank';
  board.rel = 'noopener';
  if (window.self === window.top) nav.append(board);

  // Share only exercise selectors. Room IDs and any classroom metadata stay here.
  function exerciseURL() {
    const url = new URL(location.pathname, location.origin);
    const current = new URLSearchParams(location.search);
    for (const key of ['track', 'pair', 'mode', 'task', 'scene']) {
      const value = current.get(key);
      if (/^[a-z0-9-]{1,40}$/.test(value || '')) url.searchParams.set(key, value);
    }
    url.searchParams.set('clean', '1');
    return url;
  }
  function updateBoard() {
    const url = exerciseURL();
    board.href = '/trainers/trainer-board.html?trainer=' + encodeURIComponent(url.pathname + url.search);
  }
  updateBoard();
  board.addEventListener('pointerdown', updateBoard);
  board.addEventListener('click', updateBoard);
  show.onclick = () => {
    const on = root.classList.toggle('projecting');
    show.setAttribute('aria-pressed', String(on));
    show.textContent = on ? 'Закрыть доску' : 'На доску';
    panel.hidden = !on;
    if (on) renderQR();
  };
  let sharedSearch = location.search;
  function refresh() {
    if (sharedSearch === location.search) return;
    sharedSearch = location.search;
    updateBoard();
    if (!panel.hidden) renderQR();
  }
  // Exercises update their URL after a card change, including keyboard activation.
  document.addEventListener('click', () => queueMicrotask(refresh));
  window.addEventListener('popstate', refresh);
  window.addEventListener('DOMContentLoaded', refresh);
  function renderQR() {
    panel.replaceChildren();
    const mixed = pairs && (!params.has('track') || params.get('track') === 'mixed');
    for (const track of mixed ? ['baza', 'profil'] : ['']) {
      const url = exerciseURL();
      if (track) {
        url.searchParams.set('track', track);
        const pair = url.searchParams.get('pair');
        if ((track === 'baza' && ['extremum-x-vs-y','func-vs-deriv'].includes(pair)) ||
            (track === 'profil' && pair === 'temp-axes-baza')) url.searchParams.delete('pair');
      }
      const link = document.createElement('a');
      link.href = url.href;
      link.textContent = track ? (track === 'baza' ? 'База' : 'Профиль') : 'Открыть задание';
      const code = window.QR?.encode(url.href);
      if (code) link.insertAdjacentHTML('afterbegin', QR.svg(code, {label: link.textContent}));
      panel.append(link);
    }
  }

  // In-flow keypad. Never float over an answer or change a draft without an input event.
  const keys = document.createElement('div');
  keys.className = 'study-keys no-print';
  keys.setAttribute('role', 'group');
  keys.setAttribute('aria-label', 'Ввод числа');
  let field;
  for (const key of ['1','2','3','4','5','6','7','8','9','0',',','−','⌫','×']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = key;
    if (key === '⌫' || key === '×') button.setAttribute('aria-label', key === '×' ? 'Скрыть клавиши' : 'Стереть символ');
    button.onpointerdown = e => e.preventDefault();
    button.onclick = () => {
      if (key === '×') { keys.remove(); return; }
      if (!field?.isConnected || field.disabled || field.readOnly) return;
      const { selectionStart: from, selectionEnd: to } = field;
      const start = key === '⌫' && from === to ? Math.max(0, from - 1) : from;
      if (key !== '⌫' && field.maxLength >= 0 && field.value.length - to + from >= field.maxLength) return;
      field.setRangeText(key === '⌫' ? '' : key, start, to, 'end');
      field.dispatchEvent(new Event('input', {bubbles: true}));
    };
    keys.append(button);
  }
  document.addEventListener('focusin', e => {
    if (keys.contains(e.target) || e.target.closest('button, a')) return;
    const el = e.target;
    if (!el.matches('input:not([data-no-keys]):not([readonly])') || el.type !== 'text' ||
        !matchMedia('(max-width: 700px), (pointer: coarse)').matches) {
      keys.remove();
      return;
    }
    field = el;
    const line = field.closest('form') || field.closest('.row, label') || field;
    line.after(keys);
  });
})();
