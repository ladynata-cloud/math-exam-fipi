(() => {
  'use strict';

  const filter = document.getElementById('catalog-filter');
  const list = document.getElementById('catalog-results');
  const count = document.getElementById('catalog-count');
  const more = document.getElementById('catalog-more');
  const reset = document.getElementById('catalog-reset');
  const views = [...filter.querySelectorAll('[data-view]')];
  const {q, grade, book, task, exam, format} = filter.elements;
  const names = control => Object.fromEntries([...control.options].map(item => [item.value, item.text]));
  const exams = names(exam);
  const formats = names(format);
  const pageSize = 18;
  let view = '';
  let index = [];
  let matches = [];
  let shown = 0;

  const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const words = text => normalize(text).match(/[а-яa-z]+|[0-9]+/g) || [];
  const stem = word => word.length < 5 ? word : word.replace(/(?:иями|ами|ого|ому|ые|ий|ая|ие|ов|ах|ях|ы|и|а|я|у|е|ь)$/, '');
  const books = row => Object.keys(row.bookGrades || (row.textbook ? {[row.textbook]: true} : {}));

  function prepare(row) {
    const title = normalize(row.title);
    const terms = words([title, row.keywords, ...books(row), exams[row.exam], formats[row.format],
      row.examTaskNumber, ...row.grades].join(' '));
    return {row, title, terms};
  }

  function description(levels) {
    if (!levels.length) return '';
    if (levels.length === 1) return levels[0] + ' класс';
    return (levels.at(-1) - levels[0] === levels.length - 1 ?
      levels[0] + '–' + levels.at(-1) : levels.join(', ')) + ' классы';
  }

  function make(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function card(row) {
    const li = make('li');
    const link = make('a');
    link.href = row.url;
    const labels = make('div', '', 'cat-labels');
    if (row.exam) labels.append(make('span', exams[row.exam] + (row.examTaskNumber ? ' № ' + row.examTaskNumber : '')));
    labels.append(document.createTextNode(description(row.grades)));
    const by = book.value || row.textbook;
    const note = [formats[row.format], by && !row.title.includes(by) ? by : ''].filter(Boolean);
    link.append(labels, make('strong', row.title), make('small', note.join(' · ')));
    li.append(link);
    return li;
  }

  function append(amount) {
    const batch = matches.slice(shown, shown + amount).map(card);
    list.append(...batch);
    shown += batch.length;
    more.hidden = shown === matches.length;
    more.textContent = 'Показать ещё ' + Math.min(pageSize, matches.length - shown);
    return batch;
  }

  function chooseView(next) {
    view = views.some(b => b.dataset.view === next) ? next : '';
    for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    const school = view === 'school';
    const examsOnly = view === 'exam';
    for (const el of [exam, task]) {
      el.parentElement.hidden = school;
      if (school) el.value = '';
    }
    book.parentElement.hidden = examsOnly;
    if (examsOnly) book.value = '';
  }

  function taskOptions() {
    const old = task.value;
    const numbers = new Set(index.filter(({row}) => row.examTaskNumber && (!exam.value || row.exam === exam.value))
      .map(({row}) => row.examTaskNumber));
    task.replaceChildren(new Option('Все номера', ''));
    for (const n of [...numbers].sort((a, b) => a - b)) task.add(new Option('№ ' + n, n));
    if (numbers.has(Number(old))) task.value = old;
    task.parentElement.hidden = view === 'school' || !numbers.size;
  }

  function remember() {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({view, grade: grade.value, book: book.value,
      exam: exam.value, task: task.value, format: format.value})) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    // Keep typed searches out of referral URLs. Back restores the query and page size.
    if (url.searchParams.get('q') !== q.value) url.searchParams.delete('q');
    history.replaceState({...history.state, mxCatalog: {q: q.value, shown}}, '', url);
  }

  function render(amount = pageSize) {
    const text = normalize(q.value.trim())
      .replace(/профильн(?:ый|ого|ом)/g, 'профиль')
      .replace(/базов(?:ый|ого|ом)/g, 'база');
    const search = text.replace(/(\d+)\s*класс[а-я]*/g, ' ');
    const level = Number(text.match(/(\d+)\s*класс/)?.[1]);
    const number = Number(search.match(/(?:№|номер|задани[ея]|огэ|егэ|впр)\s*№?\s*(\d+)/)?.[1]);
    const terms = words(search).filter(word => !/^(номер|задани[ея])$/.test(word)).map(stem);
    const hits = [];
    for (const {row, title, terms: haystack} of index) {
      if (view === 'school' && (row.exam || !row.grades.length)) continue;
      if (view === 'exam' && !row.exam) continue;
      if (exam.value && row.exam !== exam.value) continue;
      if (task.value && row.examTaskNumber !== Number(task.value)) continue;
      if (book.value && !books(row).includes(book.value)) continue;
      if (format.value && row.format !== format.value) continue;
      const grades = row.bookGrades?.[book.value] || row.grades;
      if (grade.value && !grades.includes(Number(grade.value))) continue;
      if (level && !grades.includes(level)) continue;
      if (number && row.examTaskNumber !== number) continue;
      if (!terms.every(term => haystack.some(word => /^\d+$/.test(term) ? term === word : word.includes(term)))) continue;
      let score = text && title.startsWith(text) ? 8 : 0;
      if (terms.length && terms.every(term => title.includes(term))) score += 4;
      if (row.format === 'teacher_pack' && !format.value) score -= 1;
      if (book.value && row.section === 'courses') score += 2;
      hits.push({row, score});
    }
    matches = hits.sort((a, b) => b.score - a.score).map(item => item.row);
    list.replaceChildren();
    shown = 0;
    append(amount);
    count.textContent = matches.length ? 'Найдено · ' + matches.length :
      'Совпадений нет. Попробуйте другую тему или снимите один фильтр.';
    reset.hidden = !view && ![q, grade, book, task, exam, format].some(field => field.value);
    remember();
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const previous = history.state?.mxCatalog;
    filter.reset();
    q.value = (previous?.q ?? params.get('q') ?? '').slice(0, q.maxLength);
    chooseView(params.get('view'));
    for (const field of [grade, book, exam, format, task]) {
      if (field === task) taskOptions();
      const value = params.get(field.name);
      if (value && !field.parentElement.hidden && [...field.options].some(o => o.value === value)) {
        field.value = value;
      }
    }
    render(previous?.shown || pageSize);
  }

  async function start() {
    count.textContent = 'Загружаем каталог…';
    const response = await fetch('/catalog/catalog.json');
    if (!response.ok) throw new Error('Catalog unavailable');
    const rows = await response.json();
    index = rows.filter(row => /^\/(?![\\/])/.test(row.url) && new URL(row.url, location.origin).origin === location.origin).map(prepare);
    for (let i = 5; i <= 11; i++) grade.add(new Option(i + ' класс', i));
    const authors = [...new Set(rows.flatMap(books))].sort((a, b) => a.localeCompare(b, 'ru'));
    for (const author of authors) book.add(new Option(author, author));
    restore();
    filter.hidden = false;
    filter.addEventListener('submit', event => event.preventDefault());
    filter.addEventListener('input', event => {
      if (event.target === exam) taskOptions();
      render();
    });
    for (const button of views) button.addEventListener('click', () => {
      chooseView(button.dataset.view);
      taskOptions();
      render();
    });
    reset.addEventListener('click', () => {
      filter.reset();
      chooseView('');
      taskOptions();
      render();
      q.focus();
    });
    more.addEventListener('click', () => {
      const batch = append(pageSize);
      batch[0]?.firstElementChild.focus();
      remember();
    });
    window.addEventListener('popstate', restore);
  }

  start().catch(() => {
    filter.hidden = reset.hidden = more.hidden = true;
    count.textContent = 'Каталог не загрузился. Откройте нужный раздел по прямой ссылке.';
  });
})();
