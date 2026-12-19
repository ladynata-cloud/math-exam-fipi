'use strict';

function makeButton(label, className = 'btn secondary') {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.className = className;
  return button;
}

async function copyAddress(url, status) {
  status.textContent = '';
  try {
    await navigator.clipboard.writeText(url);
    status.textContent = 'Ссылка скопирована';
  } catch {
    const link = document.createElement('span');
    link.textContent = url;
    status.append('Скопируйте выделенную ссылку вручную. ', link);
    const range = document.createRange();
    range.selectNodeContents(link);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
}

// Only class-view links are used here, never the address of the answer key.
for (const source of document.querySelectorAll('.for-class')) {
  const copy = makeButton('Скопировать ссылку ученикам', 'link-button');
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  copy.addEventListener('click', () => copyAddress(source.href, status));
  source.before(copy, status);
  source.hidden = true;
}

function showClasswork() {
  const slides = [...document.querySelectorAll('.slide')];
  const toolbar = document.querySelector('.slide-toolbar');
  const pager = document.querySelector('.pager');
  const prev = pager.querySelector('[data-back]');
  const next = pager.querySelector('[data-next]');
  const status = pager.querySelector('[role=status]');
  const toggle = makeButton('По одной задаче', 'btn');
  const print = makeButton('Печать', 'link-button');
  toolbar.prepend(toggle);
  toolbar.append(print);
  let current = 0;
  let single = false;

  function display(index) {
    current = Math.min(slides.length - 1, Math.max(0, index));
    slides.forEach((s, i) => { s.hidden = single && i !== current; });
    document.body.classList.toggle('project', single);
    toggle.textContent = single ? 'Все задачи' : 'По одной задаче';
    pager.hidden = !single;
    status.textContent = (current + 1) + ' из ' + slides.length;
    prev.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    if (single) {
      // Scroll only if the question is off screen after changing slides.
      const bounds = slides[current].getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > innerHeight) slides[current].scrollIntoView({block:'start'});
    }
  }
  toggle.addEventListener('click', () => { single = !single; display(current); });
  prev.addEventListener('click', () => display(current - 1));
  next.addEventListener('click', () => display(current + 1));
  print.addEventListener('click', () => window.print());
  document.addEventListener('keydown', event => {
    if (!single || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft') display(current - 1);
    if (event.key === 'ArrowRight') display(current + 1);
    if (event.key === 'Escape') { single = false; display(current); toggle.focus(); }
  });
}

function setupLibrary(form) {
  const groups = [...document.querySelectorAll('.case-group')];
  const cards = [...document.querySelectorAll('.case')];
  const query = form.querySelector('#query');
  const grade = form.querySelector('#grade');
  const results = document.querySelector('.results');
  const selection = document.querySelector('.selection');
  const link = selection.querySelector('#selection-link');
  const copy = selection.querySelector('#copy-list');
  const clear = selection.querySelector('#clear-list');
  const status = selection.querySelector('[role=status]');
  const picked = new Set();
  const buttons = new Map();
  const normalize = value => value.toLowerCase().replaceAll('ё', 'е')
    .replaceAll('х', 'x').replace(/[−–—]/g, '-').replace(/[×·]/g, '*')
    .replace(/\s*([+*/=()−-])\s*/g, '$1').replace(/\s+/g, ' ').trim();
  const index = new Map();
  const pupil = selection.querySelector('#pupil-link');
  const jump = document.createElement('a');
  jump.className = 'back-to-selection';
  jump.href = '#chosen';
  selection.after(jump);
  let selectedOnly = false;
  form.hidden = false;
  for (const card of cards) {
    const key = card.dataset.key;
    // Index the teacher's actual texts, excluding menu labels and actions.
    const topic = card.closest('.case-group').querySelector('h2').textContent;
    const text = topic + ' ' + [...card.querySelectorAll('h3, p, blockquote')].map(e => e.textContent).join(' ');
    index.set(key, normalize(text));
    const button = makeButton('В подборку');
    buttons.set(key, button);
    card.querySelector('.tools').prepend(button);
    button.addEventListener('click', () => {
      if (picked.has(key)) picked.delete(key);
      else picked.add(key);
      if (!picked.size) selectedOnly = false;
      refreshSelection();
      if (selectedOnly || location.hash.startsWith('#pick=')) {
        history.replaceState(null, '', picked.size ? link.hash : location.pathname);
        filter();
        if (card.hidden) link.focus();
      }
    });
  }

  function refreshSelection() {
    selection.hidden = !picked.size;
    status.textContent = '';
    const ordered = [...buttons.keys()].filter(key => picked.has(key)).join(',');
    link.href = '#pick=' + ordered;
    pupil.href = '/kollegam/list.html#set=' + ordered;
    jump.hidden = !picked.size;
    jump.textContent = '↑ К подборке (' + picked.size + ')';
    link.textContent = 'Моя подборка (' + picked.size + ')';
    for (const [key, button] of buttons) {
      const active = picked.has(key);
      button.textContent = active ? 'Убрать из подборки' : 'В подборку';
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function filter() {
    const terms = normalize(query.value).split(' ');
    let count = 0;
    for (const card of cards) {
      const {key, grade: level} = card.dataset;
      card.hidden = (selectedOnly && !picked.has(key)) || (grade.value !== '' && grade.value !== level)
        || !terms.every(term => index.get(key).includes(term));
      if (!card.hidden) count++;
    }
    for (const group of groups) group.hidden = !group.querySelector('.case:not([hidden])');
    const prefix = selectedOnly ? 'Моя подборка. ' : '';
    results.textContent = prefix + (count ? 'Показано ' + count + ' из ' + cards.length +
      (selectedOnly ? '. Нажмите «Сбросить», чтобы увидеть все разборы.' : '. Соберите нужные разборы в подборку и сохраните её по ссылке.')
      : 'Совпадений нет. Измените запрос или сбросьте фильтры.');
  }

  function followHash() {
    grade.value = '';
    query.value = '';
    selectedOnly = false;
    const hash = location.hash.slice(1);
    if (hash.startsWith('pick=')) {
      // Accept only known IDs, ignoring any unrecognised values in a shared URL.
      const ids = hash.slice(5).split(',').filter(id => buttons.has(id));
      picked.clear();
      ids.forEach(id => picked.add(id));
      selectedOnly = picked.size > 0;
    } else if (hash.startsWith('grade=')) {
      grade.value = hash.slice(6);
      if (grade.selectedIndex < 0) grade.value = '';
    }
    refreshSelection();
    filter();
    if (hash.startsWith('grade=') && grade.value) form.scrollIntoView();
    if (hash.startsWith('case-')) {
      const card = document.getElementById(hash);
      if (card?.classList.contains('case')) {
        card.querySelector('.reason').open = true;
        card.scrollIntoView();
      }
    }
  }

  function resetFilters() {
    grade.value = '';
    query.value = '';
    selectedOnly = false;
    history.replaceState(null, '', location.pathname);
    filter();
  }
  function search() {
    if (!selectedOnly && location.hash) history.replaceState(null, '', location.pathname);
    filter();
  }
  form.addEventListener('input', search);
  form.addEventListener('submit', event => { event.preventDefault(); filter(); });
  form.addEventListener('reset', event => { event.preventDefault(); resetFilters(); query.focus(); });
  jump.addEventListener('click', event => {
    event.preventDefault();
    link.focus({preventScroll:true});
    selection.scrollIntoView({block:'center'});
  });
  document.getElementById('copy-pupil').addEventListener('click', () => copyAddress(pupil.href, status));
  copy.addEventListener('click', () => copyAddress(link.href, status));
  clear.addEventListener('click', () => {
    picked.clear();
    refreshSelection();
    resetFilters();
    query.focus();
  });
  link.addEventListener('click', event => {
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    followHash();
    results.scrollIntoView({block:'center'});
  });
  window.addEventListener('hashchange', followHash);
  followHash();
}

function showSelection(sheet) {
  const available = [...sheet.querySelectorAll('.slide')];
  const keys = new Set(available.map(item => item.dataset.key));
  const requested = location.hash.startsWith('#set=') ? location.hash.slice(5).split(',') : [];
  const valid = requested.length && requested.every(key => keys.has(key));
  const items = valid ? available.filter(item => requested.includes(item.dataset.key)) : [];
  // Removing unused tasks also keeps them out of the browser printout.
  sheet.replaceChildren(...items);
  if (!items.length) {
    document.getElementById('list-help').textContent =
      'В ссылке нет номеров заданий или часть адреса потерялась. Попроси учителя прислать полную ссылку.';
    return;
  }
  items.forEach((item, i) => { item.querySelector('h2').textContent = 'Задание ' + (i + 1); });
  showClasswork();
}

// The fragment holds the shareable lesson, so the skip link must not replace it.
document.querySelector('.jump').addEventListener('click', event => {
  event.preventDefault();
  const main = document.querySelector('main');
  main.tabIndex = -1;
  main.focus({preventScroll:true});
  main.scrollIntoView();
});

const exercises = document.getElementById('exercises');
if (exercises) {
  showSelection(exercises);
  const initial = location.hash;
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#set=') && location.hash !== initial) location.reload();
  });
} else if (document.querySelector('.slides')) showClasswork();
const form = document.querySelector('.filter');
if (form) setupLibrary(form);

// As on the landing page, keep the shared launcher clear of lesson controls.
document.addEventListener('DOMContentLoaded', () => {
  const assistant = document.getElementById('maxexam-public-assistant');
  const slot = document.querySelector('.colleague .last');
  if (!slot || !assistant?.shadowRoot?.querySelector('.launcher')) return;
  const style = document.createElement('style');
  style.textContent = '@media screen{.launcher{position:static;width:auto;height:auto;min-height:44px;padding:8px 14px;box-shadow:none;border-radius:8px}.launcher-mark,.launcher-label>span{display:none}.launcher-label{display:block;position:static;clip-path:none;width:auto;height:auto}.panel{bottom:12px}}';
  assistant.shadowRoot.append(style);
  slot.append(assistant);
});
