'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const fold = s => s.toLocaleLowerCase('ru').replaceAll('ё', 'е').replaceAll('−', '-').trim();
  const search = $('#query');
  const buttons = all('[data-level]');
  const groups = all('[data-course]');
  const entries = new Map();
  for (const li of all('[data-key]')) {
    const group = li.closest('[data-course]');
    const title = li.querySelector('a span:last-child').textContent;
    const level = group.dataset.course;
    const subject = group.querySelector('h3').firstChild.textContent.trim();
    const label = subject + ' № ' + li.dataset.n + ' · ' + title;
    const words = fold(label + ' ' + li.dataset.search);
    const tokens = new Set(words.split(/[^а-яa-z0-9]+/u));
    const link = li.querySelector('a');
    entries.set(li.dataset.key, {li, level, label, words, tokens, link, href:link.getAttribute('href'), box:li.querySelector('input')});
  }
  let level = 'all';

  function filter() {
    const raw = fold(search.value);
    const page = raw.match(/^(?:с|стр|страница|c)\.?\s*(\d+)$/u);
    const combined = /^(?:(?:огэ|егэ|база|профиль|базовый|профильный)\s+)+\d+$/u.test(raw);
    const number = (combined && raw.match(/(\d+)$/u)) || raw.match(/^(\d+)$/u) || raw.match(/(?:№|номер|задание|#)\s*(\d+)(?!\d)/u);
    const remainder = (number ? raw.replace(number[0], ' ') : raw).trim();
    const terms = remainder.split(/\s+/u).filter(Boolean)
      .map(t => t.replace(/^дроб(?:ь|и|ями|ей)$/u,'дроб').replace(/^базовый$/u, 'база').replace(/^профильный$/u, 'профиль').replace(/(?:ами|ыми|ого|ов|ом|ы|а|я|и|у|е)$/u, m => t.length > 5 ? '' : m));
    let found = 0;
    for (const [key, item] of entries) {
      const li = item.li;
      const matches = page ? li.dataset.pages.split(' ').includes(String(+page[1]))
        : (!number || +li.dataset.n === +number[1]) && terms.every(t => ['нок','нод','одз','огэ','егэ'].includes(t) ? item.tokens.has(t) : item.words.includes(t));
      li.hidden = (level !== 'all' && item.level !== level) || !matches;
      if (!li.hidden) found++;
    }
    groups.forEach(g => {
      const count = g.querySelectorAll('li:not([hidden])').length;
      g.hidden = !count;
      g.querySelector('h3 span').textContent = count;
    });
    $('.columns').classList.toggle('single', groups.filter(g => !g.hidden).length === 1);
    $('#result').textContent = !found ? 'Ничего не найдено. Попробуйте указать номер или часть слова.'
      : raw ? (page ? 'Тем на странице · ' : 'Найдено заданий · ') + found : '';
    const source = $('#source-page');
    source.replaceChildren();
    source.hidden = !page;
    if (page) {
      const group = groups.find(g => g.dataset.course === level);
      const pageNo = +page[1];
      const valid = group && pageNo >= 1 && pageNo <= +group.dataset.length;
      source.hidden = false;
      if (!group) {
        source.textContent = 'Чтобы открыть страницу книги, выберите один экзамен.';
      } else if (!valid) {
        $('#result').textContent = 'В этой книге страницы с 1 по ' + group.dataset.length + '.';
      } else {
        if (!found) $('#result').textContent = 'Для этой страницы отдельный номер не указан.';
        const a = document.createElement('a');
        a.href = group.dataset.book + '#page=' + pageNo;
        a.textContent = 'Открыть страницу ' + pageNo + ' в книге' + (isFile ? ' онлайн' : '');
        a.target = '_blank';
        a.rel = 'noopener';
        source.append(a);
      }
    }
    $('#reset').hidden = !raw && level === 'all';
  }

  function choose(key) {
    level = key;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(level === b.dataset.level)));
    filter();
  }
  buttons.forEach(b => b.addEventListener('click', () => choose(b.dataset.level)));
  search.addEventListener('input', filter);
  $('#reset').addEventListener('click', () => {
    search.value = '';
    choose('all');
    search.focus();
  });

  const params = new URLSearchParams(location.search);
  const selected = [];
  function restore() {
    const ids = new URLSearchParams(location.search).get('pick') || '';
    selected.splice(0, selected.length, ...new Set(ids.split(',').filter(k => entries.has(k))));
    update();
  }
  const list = $('#selected');
  const status = $('#sheet-status');
  const manual = $('#manual');
  const isFile = location.protocol === 'file:';
  const publicBase = 'https://mathexam.space/books/ponimanie/exam/';
  const boardURL = path => path + '#' + selected.join(',');
  const copyURL = a => new URL(a.getAttribute('href'), publicBase).href;
  const actions = new Set(['up','down','remove']);
  let version = 0;

  const jump = $('.jump-sheet');
  function positionJump() {
    const numbers = $('#numbers').getBoundingClientRect();
    jump.hidden = !selected.length || numbers.top > -80 || numbers.bottom < innerHeight * .55;
  }
  window.addEventListener('scroll', positionJump, {passive:true});
  window.addEventListener('resize', positionJump);
  function update() {
    version++;
    const count = selected.length;
    $('#quantity').textContent = count;
    jump.querySelector('span').textContent = count;
    positionJump();
    $('.to-sheet').classList.toggle('filled', count > 0);
    $('#empty').hidden = count > 0;
    $('#selection').hidden = count === 0;
    $('#show-now').href = boardURL('class.html');
    $('#show-later').href = boardURL('repeat.html');
    $('#my-keys').href = boardURL('keys.html');
    for (const [key, item] of entries) {
      item.box.checked = selected.includes(key);
      item.link.href = count ? item.href.replace('#', '?pick=' + selected.join(',') + '#') : item.href;
    }
    const map = $('#map-note');
    map.hidden = selected.filter(k => /^oge-[1-5]$/.test(k)).length < 2;
    map.querySelector('a').href = 'oge.html?pick=' + selected.join(',') + '#n1';
    all('[data-sequence]').forEach(node => { node.hidden = node.dataset.sequence !== selected.join(','); });
    manual.hidden = true;
    status.textContent = '';
    list.replaceChildren();
    selected.forEach((key, index) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = (index + 1) + '. ' + entries.get(key).label;
      li.append(name);
      const bar = document.createElement('div');
      for (const [action, text, label] of [
        ['up', '↑', 'Выше'], ['down', '↓', 'Ниже'], ['remove', 'Убрать', 'Убрать']
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.dataset.action = action;
        b.dataset.index = index;
        b.setAttribute('aria-label', label + ' · ' + entries.get(key).label);
        b.disabled = (action === 'up' && !index) || (action === 'down' && index === count - 1);
        bar.append(b);
      }
      li.append(bar);
      list.append(li);
    });
    // Preserve this sheet on reload, including in browsers with storage blocked.
    const url = new URL(location.href);
    if (count) url.searchParams.set('pick', selected.join(','));
    else url.searchParams.delete('pick');
    if (url.href !== location.href) {
      try { history.replaceState(null, '', url); } catch (_) { /* Some file: viewers disallow this. */ }
    }
  }

  for (const [key, item] of entries) {
    item.box.addEventListener('change', () => {
      const index = selected.indexOf(key);
      if (item.box.checked && index === -1) selected.push(key);
      if (!item.box.checked && index !== -1) selected.splice(index, 1);
      update();
    });
  }
  $('#clear').addEventListener('click', () => {
    selected.length = 0;
    update();
    $('#sheet a').focus();
  });
  list.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b || !actions.has(b.dataset.action) || b.disabled) return;
    const from = +b.dataset.index;
    const action = b.dataset.action;
    const to = from + (action === 'up' ? -1 : action === 'down' ? 1 : 0);
    const [key] = selected.splice(from, 1);
    if (action !== 'remove') selected.splice(to, 0, key);
    update();
    const row = list.children[Math.min(to, selected.length-1)];
    const next = row && (row.querySelector('[data-action="' + action + '"]:enabled') || row.querySelector('button:enabled'));
    (next || $('#sheet a')).focus();
  });
  for (const button of all('[data-copy]')) {
    if (isFile) button.textContent += ' · сайт';
    button.addEventListener('click', async () => {
      const value = copyURL(document.getElementById(button.dataset.copy));
      const current = version;
      try {
        await navigator.clipboard.writeText(value);
        if (version !== current) return;
        manual.hidden = true;
        status.textContent = 'Ссылка скопирована. Она откроет ученику только задания.';
      } catch (_) {
        if (version !== current) return;
        status.textContent = 'Скопируйте выделенную ссылку.';
        manual.hidden = false;
        manual.value = value;
        manual.select();
      }
    });
  }
  window.addEventListener('popstate', restore);
  window.addEventListener('pageshow', e => { if (e.persisted) restore(); });
  document.addEventListener('focusin', e => {
    const target = e.target.closest('.pick, .column li a, #sheet button, #sheet a, .edition a');
    if (target && e.target.matches(':focus-visible') && target.getBoundingClientRect().bottom > innerHeight - 86) {
      target.scrollIntoView({block:'center'});
    }
  });
  restore();
  const requested = params.get('course');
  choose(groups.some(g => g.dataset.course === requested) ? requested : 'all');
  document.documentElement.classList.add('enhanced');
  positionJump();
})();
