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

const stages = new Map([
  ['problem', 'Исходные задачи'], ['practice', 'Короткие упражнения'], ['later', 'Задания для повторения'],
]);

const powers = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻ˣ';
const lowered = '₀₁₂₃₄₅₆₇₈₉';
function normalize(value) {
  return value.toLowerCase().replaceAll('ё', 'е')
    .replaceAll('х', 'x').replace(/[−–—]/g, '-').replace(/[×·]/g, '*')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ˣ]+/g, n => '^' + [...n].map(c => '0123456789-x'[powers.indexOf(c)]).join(''))
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, n => lowered.indexOf(n))
    .replaceAll('≤', '<=').replaceAll('≥', '>=')
    .replace(/(\d)\.(?=\d)/g, '$1,').replace(/\s*([+*/=()^<>:%-])\s*/g, '$1').replace(/\s+/g, ' ').trim();
}

function searchText(text) {
  // A teacher often types a sum without the units, or a familiar abbreviation.
  const bare = text.replace(/(\d) (?:км|мм|см|дм|м|л|кг|г|руб|₽)(?=\s|[.=,]|$)/g, '$1');
  const aliases = [
    [/допустим[а-я]* знач|област[а-я]* определ|знаменател[а-я]* (?:не |равен )?нул|запрещенн/, 'одз'],
    [/логарифм|log\d/, 'логарифмы'],
    [/корн[еияю]|корень|√/, 'корень корни'],
    [/дроб[ьиеня]/, 'дроби дробь'],
    [/вектор/, 'векторы'],
    [/неравенств/, 'неравенство неравенства'],
    [/уравнен/, 'уравнение уравнения'],
    [/производн/, 'производная производной'],
    [/процент|%/, 'проценты'],
    [/пифагор/, 'теорема пифагора'],
    [/наибольш[а-я]* общ[а-я]* делител/, 'нод'],
    [/наименьш[а-я]* общ[а-я]* кратн/, 'нок'],
  ];
  const base = normalize(text);
  return [base, bare === text ? '' : normalize(bare),
    ...aliases.filter(([pattern]) => pattern.test(base)).map(([, words]) => words)].join(' ');
}

function termTest(term) {
  // Distinguish e.g. 1/11 from 11/11. Free text is always a literal substring.
  if (/^\d+(?:[/,]\d+)?$/.test(term)) {
    const number = new RegExp('(?:^|[^0-9])' + term + '(?![0-9])');
    return value => number.test(value);
  }
  return value => value.includes(term);
}

function setupLibrary(form) {
  const groups = [...document.querySelectorAll('.case-group')];
  const cards = [...document.querySelectorAll('.case')];
  const byKey = new Map(cards.map(c => [c.dataset.key, c]));
  const {grade, subject, topic, query} = form.elements;
  const subjects = new Map([...subject.options].slice(1).map(o => [o.value, o.text]));
  const results = document.querySelector('.results');
  const selection = document.querySelector('.selection');
  const link = selection.querySelector('#selection-link');
  const part = selection.querySelector('#part');
  const pupil = selection.querySelector('#pupil-link');
  const status = selection.querySelector('[role=status]');
  const quick = document.querySelector('.quick-nav');
  const jump = quick.querySelector('.back-to-selection');
  const picked = new Set();
  const index = new Map();
  const topics = new Map();
  let selectedOnly = false;
  let single = null;

  // Links to a topic use its first permanent card number, independent of title edits.
  for (const card of cards) {
    const {key, grade: level, subject: area} = card.dataset;
    const label = card.querySelector('.case-topic');
    const name = label.textContent;
    const tag = area + '/' + name;
    if (!topics.has(tag)) topics.set(tag, {id:key, area, name});
    card.dataset.topic = topics.get(tag).id;
    const destination = document.createElement('a');
    destination.href = '#grade=' + level + '&topic=' + card.dataset.topic;
    destination.textContent = name;
    label.replaceChildren(destination);
    const packet = card.querySelector('.tools a[href^="/kollegam/urok/"]')
      ? card.closest('section').querySelector('.packet').textContent : '';
    const words = [...card.querySelectorAll('h3,p,blockquote,.next')].map(e => e.textContent);
    const areaLabel = area === 'fractions' ? '' : subjects.get(area);
    index.set(card, searchText([areaLabel, name, packet, ...words].join(' ')));
    const button = makeButton('В подборку');
    button.setAttribute('aria-pressed', 'false');
    card.querySelector('.tools').prepend(button);
    button.addEventListener('click', () => {
      if (picked.has(key)) picked.delete(key);
      else picked.add(key);
      if (selectedOnly && !picked.size) selectedOnly = false;
      refreshSelection();
      if (location.hash.startsWith('#pick=')) {
        remember(picked.size ? link.hash : location.pathname);
        filter();
        if (!card.isConnected) link.focus();
      }
    });
  }

  const sorter = new Intl.Collator('ru');
  const alphabetic = [...topics.values()].sort((a, b) => sorter.compare(a.name, b.name));
  const banks = groups.map(group => {
    const grid = group.querySelector('.case-grid');
    const entries = [...grid.children];
    // Offer a mix of subjects before the visitor narrows down the bank.
    const areas = new Set();
    const sample = entries.filter(c => {
      if (areas.has(c.dataset.subject)) return false;
      areas.add(c.dataset.subject);
      return true;
    }).slice(0, 3);
    const more = makeButton('', 'link-button more-cases');
    grid.after(more);
    more.addEventListener('click', () => { location.hash = 'grade=' + group.dataset.grade; });
    return {group, grid, entries, sample, more};
  });

  function remember(address = location.href) {
    // Restore the selection after visiting a pupil sheet, even without the back-forward cache.
    history.replaceState({cases:[...picked], part:part.value, term:query.value}, '', address);
  }

  function refreshSelection() {
    remember();
    selection.hidden = jump.hidden = !picked.size;
    status.textContent = '';
    // Identical order across teacher notes, the three pupil sheets and print.
    const ordered = [...byKey.keys()].filter(k => picked.has(k)).join(',');
    const suffix = ordered + (part.value === 'practice' ? '' : '&part=' + part.value);
    link.href = '#pick=' + suffix;
    pupil.href = '/kollegam/list.html#set=' + suffix;
    jump.textContent = '↑ К подборке (' + picked.size + ')';
    link.textContent = 'Моя подборка (' + picked.size + ')';
    for (const [key, card] of byKey) {
      const active = picked.has(key);
      const button = card.querySelector('button');
      if (button.getAttribute('aria-pressed') === String(active)) continue;
      button.textContent = active ? 'Убрать из подборки' : 'В подборку';
      button.setAttribute('aria-pressed', String(active));
    }
  }

  // Browse one subject at a time instead of scrolling a long alphabetical menu.
  const directory = document.querySelector('.directory');
  directory.hidden = false;
  function showTopics(valid) {
    const grid = directory.querySelector('.topic-grid');
    const counts = new Map();
    for (const card of valid) {
      const id = card.dataset.topic;
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    const label = grade.value ? grade.value + ' класс' : 'все классы';
    directory.querySelector('summary').textContent = 'Карта тем · ' + label + ' (' + counts.size + ')';
    grid.replaceChildren();
    for (const [area, title] of subjects) {
      const included = alphabetic.filter(t => t.area === area && counts.has(t.id));
      if (!included.length) continue;
      const group = document.createElement('details');
      const heading = document.createElement('summary');
      heading.textContent = title;
      group.append(heading);
      for (const {id, name} of included) {
        const a = document.createElement('a');
        const prefix = grade.value ? 'grade=' + grade.value + '&' : '';
        a.href = '#' + prefix + 'subject=' + area + '&topic=' + id;
        const count = document.createElement('span');
        count.textContent = counts.get(id);
        a.append(name, count);
        group.append(a);
      }
      grid.append(group);
    }
  }
  directory.addEventListener('click', event => {
    const dest = event.target.closest('a');
    if (!dest) return;
    directory.open = false;
    if (location.hash === dest.hash) form.scrollIntoView();
  });

  function options(area, chosen) {
    const valid = cards.filter(c => !grade.value || c.dataset.grade === grade.value);
    showTopics(valid);
    const available = new Set(valid.map(c => c.dataset.subject));
    subject.replaceChildren(new Option('Все разделы', ''));
    for (const [id, name] of subjects) {
      if (available.has(id)) subject.add(new Option(name, id));
    }
    subject.value = available.has(area) ? area : '';
    const ids = new Set(valid.filter(c => !subject.value || c.dataset.subject === subject.value)
      .map(c => c.dataset.topic));
    topic.replaceChildren(new Option('Все темы', ''));
    for (const {id, name} of alphabetic) {
      if (ids.has(id)) topic.add(new Option(name, id));
    }
    topic.value = ids.has(chosen) ? chosen : '';
  }

  function filter() {
    const terms = normalize(query.value).split(' ').filter(Boolean).map(termTest);
    const overview = !(single || selectedOnly || grade.value || subject.value || topic.value || terms.length);
    let count = 0;
    for (const {group, grid, entries, sample, more} of banks) {
      const matches = overview ? sample : entries.filter(card => {
        const d = card.dataset;
        return (!single || card === single) && (!selectedOnly || picked.has(d.key))
          && (!grade.value || grade.value === d.grade) && (!subject.value || subject.value === d.subject)
          && (!topic.value || topic.value === d.topic) && terms.every(test => test(index.get(card)));
      });
      // Keep only the requested cards in the live grid, preserving open disclosures.
      if (grid.childElementCount !== matches.length || matches.some((item, i) => item !== grid.children[i])) {
        grid.replaceChildren(...matches);
      }
      group.hidden = !matches.length;
      for (const [i, card] of matches.entries()) {
        if (selectedOnly) card.dataset.number = 'Задание ' + (count + i + 1);
        else delete card.dataset.number;
      }
      count += matches.length;
      more.hidden = !overview;
      more.textContent = 'Все разборы за ' + group.dataset.grade + ' класс (' + entries.length + ') →';
    }
    let message = 'Найдено ' + count + ' из ' + cards.length;
    if (overview) message = 'Всего разборов — ' + cards.length + '. Ниже по три примера для каждого класса.';
    if (selectedOnly) message = 'Моя подборка · ' + count + '. Чтобы добавить задания, сбросьте фильтры.';
    if (single) message = 'Открыт один разбор. Нажмите на тему, чтобы найти похожие ошибки.';
    if (!count) message = 'Совпадений нет. Попробуйте часть слова, другой класс или сбросьте фильтры.';
    results.textContent = message;
  }

  function followHash() {
    directory.open = false;
    const hash = location.hash.slice(1);
    const params = new URLSearchParams(hash);
    single = hash.startsWith('case-') && byKey.get(hash.slice(5));
    grade.value = params.get('grade') || '';
    if (grade.selectedIndex < 0) grade.value = '';
    query.value = history.state?.term || '';
    selectedOnly = false;
    if (params.has('pick')) {
      picked.clear();
      for (const id of params.get('pick').split(',')) if (byKey.has(id)) picked.add(id);
      part.value = stages.has(params.get('part')) ? params.get('part') : 'practice';
      selectedOnly = Boolean(picked.size);
    }
    options(params.get('subject'), params.get('topic'));
    refreshSelection();
    filter();
    if (params.has('pick') && !selectedOnly) {
      results.textContent = 'Не удалось найти разборы в этой ссылке. Выберите тему или проверьте адрес.';
    }
    if (selectedOnly && params.get('pick').split(',').some(id => !byKey.has(id))) {
      results.textContent = 'Часть номеров не найдена. Проверьте адрес подборки. Доступно разборов — ' + picked.size + '.';
    }
    if (single) {
      single.querySelector('.reason').open = true;
      single.scrollIntoView();
    } else if (selectedOnly) {
      selection.scrollIntoView();
    } else if (grade.value || subject.value || topic.value || query.value) form.scrollIntoView();
  }

  function search(event) {
    if (event?.target === grade) options(subject.value, topic.value);
    if (event?.target === subject) options(subject.value, '');
    selectedOnly = false;
    single = null;
    const params = new URLSearchParams();
    for (const control of [grade, subject, topic]) {
      if (control.value) params.set(control.id, control.value);
    }
    // Never add a teacher's free-text search to the address.
    remember(params.size ? '#' + params : location.pathname);
    filter();
  }
  function resetFilters() {
    grade.value = query.value = '';
    options('', '');
    search();
    query.focus();
  }

  form.addEventListener('input', search);
  form.addEventListener('submit', event => { event.preventDefault(); search(); });
  form.addEventListener('reset', event => { event.preventDefault(); resetFilters(); });
  part.addEventListener('change', () => {
    refreshSelection();
    if (selectedOnly) remember(link.hash);
  });
  quick.querySelector('.back-to-filter').addEventListener('click', event => {
    event.preventDefault();
    grade.focus({preventScroll:true});
    form.scrollIntoView({block:'center'});
  });
  jump.addEventListener('click', event => {
    event.preventDefault();
    link.focus({preventScroll:true});
    selection.scrollIntoView({block:'center'});
  });
  document.getElementById('copy-pupil').addEventListener('click', () => copyAddress(pupil.href, status));
  document.getElementById('copy-list').addEventListener('click', () => copyAddress(link.href, status));
  document.getElementById('clear-list').addEventListener('click', () => {
    picked.clear();
    refreshSelection();
    resetFilters();
  });
  link.addEventListener('click', event => {
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    followHash();
  });
  document.getElementById('print-list').addEventListener('click', () => {
    const paper = document.createElement('div');
    paper.className = 'print-notes';
    const title = document.createElement('h1');
    title.textContent = 'MathExam · Разборы для учителя';
    paper.append(title);
    let i = 0;
    for (const [key, card] of byKey) {
      if (!picked.has(key)) continue;
      const note = card.cloneNode(true);
      note.removeAttribute('id');
      delete note.dataset.number;
      note.querySelector('.tools').remove();
      note.querySelectorAll('details').forEach(el => { el.open = true; });
      note.querySelector('h3').prepend(++i + '. ');
      paper.append(note);
    }
    document.body.append(paper);
    window.print();
    paper.remove();
  });
  window.addEventListener('hashchange', followHash);
  const saved = history.state;
  if (Array.isArray(saved?.cases)) {
    for (const id of saved.cases) if (byKey.has(id)) picked.add(id);
    if (stages.has(saved.part)) part.value = saved.part;
  }
  document.body.classList.add('bank-ready');
  form.hidden = quick.hidden = false;
  document.querySelector('.featured').hidden = false;
  if ('IntersectionObserver' in window) {
    // Do not cover the first row of results while the filters are in view.
    const observer = new IntersectionObserver(([entry]) => {
      quick.classList.toggle('away', entry.isIntersecting || entry.boundingClientRect.top > 0);
    });
    observer.observe(document.querySelector('.bank-summary'));
  }
  followHash();
}

function showSelection(sheet) {
  const available = [...sheet.querySelectorAll('.slide')];
  const keys = new Set(available.map(item => item.dataset.key));
  const params = new URLSearchParams(location.hash.slice(1));
  const requested = (params.get('set') || '').split(',');
  const part = params.get('part') ?? 'practice';
  const valid = stages.has(part) && requested.every(key => keys.has(key));
  const items = valid ? available.filter(item => requested.includes(item.dataset.key)) : [];
  sheet.replaceChildren(...items);
  if (!items.length) {
    document.getElementById('list-help').textContent =
      'В ссылке нет номеров заданий или часть адреса потерялась. Попроси учителя прислать полную ссылку.';
    return;
  }
  document.querySelector('h1').textContent = stages.get(part);
  items.forEach((item, i) => {
    item.querySelector('h2').textContent = 'Задание ' + (i + 1);
    for (const p of item.querySelectorAll('p')) if (p.dataset.part !== part) p.remove();
  });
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
    if (location.hash !== initial) location.reload();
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
