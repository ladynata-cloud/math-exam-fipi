/* Practice is independent of the atlas, teacher marks and board state. */
(() => {
  'use strict';
  const one = (sel, root = document) => root.querySelector(sel);
  const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const book = document.body.dataset.book;
  const prefix = 'mathexam.study.' + book + '.v1.';
  const topics = all('.topic');
  const byId = new Map(topics.map(t => [t.id, t]));
  const grades = all('.tabs button');
  const term = one('#term');
  const line = one('#line');
  const filters = one('#filters');
  const search = one('#lookup');
  const problems = one('#problems');
  const numbers = all('.numbers a');
  const matches = one('#matches');
  const reset = one('#reset');
  const warning = one('#warning');
  const resume = one('#continue');
  const start = one('#start');
  const selected = new URLSearchParams(location.search).get('grade');
  let grade = grades.some(b => b.value === selected) ? selected : 'all';

  // Compare signed integers, fractions and terminating decimals without rounding.
  function rational(text) {
    const s = text.trim().replace(/−/g, '-').replace(',', '.');
    if (s.length > 48) return null;
    const fraction = s.match(/^([+-]?\d+)\s*\/\s*(\d+)$/);
    if (fraction) return BigInt(fraction[2]) ? [BigInt(fraction[1]), BigInt(fraction[2])] : null;
    if (!/^[+-]?(?:\d+|\d*\.\d+)$/.test(s)) return null;
    const [i, f = ''] = s.split('.');
    return [BigInt(i + f), 10n ** BigInt(f.length)];
  }
  function verdict(text, answer, choice) {
    if (!text.trim()) return 'empty';
    if (choice) return text === answer ? 'yes' : 'no';
    const actual = rational(text);
    if (!actual) return 'invalid';
    const expected = rational(answer);
    return actual[0] * expected[1] === actual[1] * expected[0] ? 'yes' : 'no';
  }
  function message(text) {
    warning.hidden = false;
    warning.textContent = text;
  }
  function unavailable() {
    message('Браузер не даёт сохранить ответы. Ты можешь продолжать до закрытия страницы.');
  }
  function read(key) {
    try { return localStorage.getItem(prefix + key); }
    catch { unavailable(); return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(prefix + key, value); return true; }
    catch { unavailable(); return false; }
  }
  const earned = new Set();
  const record = one('#record');
  function showProgress(topic) {
    const solved = all('.problem', topic).filter(p => earned.has(p.dataset.key)).length;
    const score = one('.score', topic);
    score.hidden = solved === 0;
    score.textContent = solved + ' из 2';
    score.classList.toggle('done', solved === 2);
    const total = one('progress', record);
    total.value = earned.size;
    one('span', record).textContent = 'Верно ' + earned.size + ' из ' + total.max;
  }
  function check(problem) {
    const key = problem.dataset.key;
    const form = one('form', problem);
    const radio = !!one('input[type=radio]', form);
    const feedback = one('.feedback', form);
    const hint = one('.hint', problem);
    const solution = one('.reason', problem);
    const topic = problem.closest('.topic');
    const answer = form.elements.namedItem('answer');
    let stored = read(key);
    let conflict = false;
    let attempted = false;
    let helped = false;

    function save() {
      if (conflict) return;
      if (read(key) !== stored) {
        conflict = true;
        message('В другой вкладке изменилась запись. Твой ответ остался здесь, но не заменит другую запись. Скопируй его перед обновлением страницы.');
        return;
      }
      const data = JSON.stringify({value: answer.value, attempted, helped, hint: hint.open, solution: solution.open});
      if (write(key, data)) stored = data;
    }
    function display() {
      const state = attempted ? verdict(answer.value, form.dataset.expected, radio) : '';
      const right = state === 'yes';
      if (right) earned.add(key);
      else earned.delete(key);
      feedback.textContent = ({
        yes: helped ? 'Верно. При решении была открыта помощь.' : 'Верно! Сравни свой способ с разбором.',
        no: 'Пока не совпало. Попробуй ещё раз или открой подсказку.',
        empty: radio ? 'Выбери один ответ.' : 'Введи ответ.',
        invalid: 'Запиши целое число, десятичную дробь или дробь с ненулевым знаменателем. Например, 0,5 или 1/2.'
      })[state] || '';
      feedback.classList.toggle('right', right);
      showProgress(topic);
    }
    if (stored) {
      try {
        const data = JSON.parse(stored);
        if (typeof data?.value === 'string' && data.value.length <= 48) {
          answer.value = data.value;
          attempted = data.attempted === true;
          helped = data.helped === true;
          hint.open = data.hint === true;
          solution.open = data.solution === true;
          display();
        }
      } catch { /* Ignore damaged data until the learner makes a fresh attempt. */ }
    }
    form.addEventListener('input', () => {
      attempted = false;
      display();
      save();
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      attempted = true;
      display();
      save();
    });
    for (const d of [hint, solution]) d.addEventListener('toggle', () => {
      if (d.open && !earned.has(key)) helped = true;
      save();
    });
    form.hidden = false;
  }

  function bookmark(topic) {
    if (!topic) return;
    resume.href = '#' + topic.id;
    resume.textContent = 'Продолжить · ' + topic.closest('.term').dataset.grade + ' класс →';
    resume.title = one('summary > span', topic).textContent;
    start.textContent = 'К списку тем';
    start.href = '#contents';
  }
  const normalize = s => s.toLocaleLowerCase('ru').replaceAll('ё','е').trim().replace(/\s+/g,' ');
  const entries = topics.map(t => ({
    node: t,
    title: normalize(one('summary', t).textContent),
    sources: all('.sources li', t).map(li => ({li, name: normalize(li.textContent), ...li.dataset}))
  }));
  function parse(s) {
    const task = s.match(/^(?:§\s*(\d+)\s*[,·]?\s*)?№\s*(\d+)\s*(?:\((\d+)\))?$/);
    if (task) return {kind: 'task', par: task[1], num: task[2], part: task[3]};
    const ref = s.match(/^(пункт|п\.?|страница|стр\.?|с\.?|§)?\s*(\d+)$/);
    if (ref) {
      const marker = ref[1] || '';
      const kind = marker.startsWith('с') ? 'page' :
        marker === '§' && problems ? 'section' : 'point';
      return {kind, number: String(Number(ref[2]))};
    }
    return {kind: 'text', text: s};
  }
  function filter() {
    const input = normalize(search.value);
    const parsed = parse(input);
    const level = line?.value || 'all';
    const useGrade = g => grade === 'all' || grade === g;
    grades.forEach(b => b.setAttribute('aria-pressed', String(grade === b.value)));
    let visible = 0;
    for (const {node, title, sources} of entries) {
      const section = node.closest('.term').dataset;
      const sourceMatches = sources.map(src => {
        const chosen = level === 'all' || level === src.line;
        const match = parsed.kind === 'text' ? (title.includes(input) || src.name.includes(input)) :
          parsed.kind !== 'task' && src[parsed.kind] === parsed.number;
        src.li.hidden = !chosen;
        src.li.classList.toggle('match', !!input && chosen && match);
        return chosen && match;
      });
      node.hidden = !useGrade(section.grade) || (term.value !== 'all' && section.term !== term.value)
        || !sourceMatches.some(Boolean);
      if (!node.hidden) visible++;
    }
    for (const section of all('.term')) section.hidden = !one('.topic:not([hidden])', section);
    let count = 0;
    if (problems) {
      for (const a of numbers) {
        const x = a.dataset;
        const ok = parsed.kind === 'task'
          ? (!parsed.par || x.par === parsed.par) && parsed.num === x.num && (!parsed.part || x.part === parsed.part)
          : parsed.kind === 'section' ? parsed.number === x.par
          : parsed.kind === 'page' ? parsed.number === x.page : !input;
        const half = Number(x.par) <= ({7: 3, 8: 7, 9: 13})[x.grade] ? '1' : '2';
        a.hidden = !ok || !useGrade(x.grade) || (term.value !== 'all' && term.value !== half);
        if (!a.hidden) count++;
      }
      problems.hidden = !count;
      problems.open = !!input && count > 0;
    }
    reset.hidden = !input && grade === 'all' && term.value === 'all' && level === 'all';
    let caption = 'Тем по запросу — ' + visible + (count && input ? '. Заданий из подборки — ' + count : '');
    if (!visible && !count) {
      caption = parsed.kind === 'task' ?
        problems ? 'Задачи нет в выбранной подборке. Проверь параграф, номер и класс.' :
          'Введи номер пункта вместо номера упражнения, например п. 13.' :
        'Совпадений нет. Проверь класс, полугодие и запись в строке поиска.';
    }
    matches.textContent = caption;
  }
  function clearFilters() {
    grade = 'all';
    term.value = 'all';
    if (line) line.value = 'all';
    search.value = '';
    filter();
  }
  function replaceHash(hash) {
    const url = new URL(location.href);
    url.hash = hash;
    try { history.replaceState(history.state, '', url); } catch { /* Local copies can still open details. */ }
  }
  function selectedTopic() { return byId.get(location.hash.slice(1)); }
  function openTopic(topic) {
    if (!topic) return;
    if (topic.hidden) clearFilters();
    topic.open = true;
    one('summary', topic).focus({preventScroll: true});
    topic.scrollIntoView({block:'start'});
  }
  function goToHash() {
    if (selectedTopic()) openTopic(selectedTopic());
    else if (location.hash === '#problems' && problems) { clearFilters(); problems.open = true; }
  }
  function refresh() {
    filter();
    if (selectedTopic()?.hidden) replaceHash('contents');
  }
  for (const topic of topics) {
    for (const p of all('.problem', topic)) check(p);
    topic.addEventListener('toggle', () => {
      if (topic.open) {
        bookmark(topic);
        write('last', topic.id);
        replaceHash(topic.id);
      } else if (topic === selectedTopic()) replaceHash('contents');
    });
  }
  for (const btn of grades) btn.addEventListener('click', () => {
    grade = btn.value;
    refresh();
  });
  search.addEventListener('input', refresh);
  term.addEventListener('change', refresh);
  line?.addEventListener('change', refresh);
  filters.addEventListener('submit', event => {
    event.preventDefault();
    refresh();
    const found = all('.topic:not([hidden])');
    if (found.length === 1 && !one('.numbers a:not([hidden])')) openTopic(found[0]);
    else (one('#problems:not([hidden])[open] a:not([hidden])') || one('.topic:not([hidden]) summary'))?.focus();
  });
  reset.addEventListener('click', () => { clearFilters(); search.focus(); });
  window.addEventListener('hashchange', goToHash);
  window.addEventListener('pageshow', e => { if (e.persisted) bookmark(byId.get(read('last'))); });
  filters.hidden = record.hidden = false;
  bookmark(byId.get(read('last')));
  showProgress(topics[0]);
  filter();
  goToHash();
})();
