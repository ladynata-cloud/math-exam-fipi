/* Permanent MathExam collection numbers. Filters select a saved collection;
 * they never assign or compact its numbers. No student data is used. */
(function () {
  'use strict';
  try {
  const data = document.getElementById('work-numbering-data');
  if (!data) throw new Error('Не удалось загрузить номера работ. Обновите страницу.');
  const registry = JSON.parse(data.textContent);
  const grade = document.getElementById('grade');
  const book = document.getElementById('book');
  const search = document.getElementById('search');
  const catalog = document.getElementById('catalog');
  const cards = [...document.querySelectorAll('.pack')];
  const sections = [...document.querySelectorAll('[data-work-id]')];
  const isCatalog = Boolean(grade && book && search && catalog);
  const fixedGrade = Number(document.querySelector('[data-numbering-grade]')?.dataset.numberingGrade || 0);
  const topicParams = new URL(location.href).searchParams;
  const booksByTitle = new Map(registry.books.map(item => [item.title, item]));
  const norm = value => String(value).toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const names = { sr: 'Самостоятельная работа', kr: 'Контрольная работа' };
  const position = new Map();
  for (const collection of registry.collections) {
    for (const kind of ['sr', 'kr']) {
      collection[kind].forEach((id, index) => {
        const existing = position.get(id) || [];
        existing.push({ collectionId: collection.id, grade: collection.grade,
          bookId: collection.bookId, bookTitle: collection.bookTitle,
          number: index + 1, kind });
        position.set(id, existing);
      });
    }
  }

  const subject = document.createElement('select');
  const kindFilter = document.createElement('select');
  const subjectByBank = new Map(cards.map(card => [card.id, card.dataset.subject]));
  const subjectOf = id => subjectByBank.get(registry.works[id].bankId);
  const subjects = collection => new Set([...collection.sr, ...collection.kr].map(subjectOf));
  const choices = (isCatalog ? registry.collections : []).map(collection => ({ ...collection, subjects: subjects(collection) }));

  function addFilter(control, id, title, options, before) {
    control.id = id;
    const label = document.createElement('label');
    label.append(title, control);
    for (const [value, text] of options) control.add(new Option(text, value));
    before.closest('label').before(label);
  }

  function syncFilters() {
    const level = Number.parseInt(grade.value, 10);
    const available = choices.filter(item => !level || item.grade === level);
    const allowed = new Set(available.flatMap(item => [...item.subjects]));
    const previous = subject.value;
    subject.replaceChildren(new Option('Все предметы', ''));
    for (const title of allowed) subject.add(new Option(title, title));
    if (allowed.has(previous)) subject.value = previous;
    const titles = new Set(available.filter(item => !subject.value || item.subjects.has(subject.value))
      .map(item => item.bookTitle));
    const current = book.value;
    book.replaceChildren(new Option('Все учебники', ''));
    for (const item of registry.books) {
      if (titles.has(item.title)) book.add(new Option(item.title, item.title));
    }
    if (titles.has(current)) book.value = current;
  }

  const banks = new Map();
  function loadBank(format) {
    if (!banks.has(format)) {
      const file = format === 'pdf' ? 'bank' : 'word-packs';
      const request = fetch('/pedagogam/raboty/' + file + '.json')
        .then(response => {
          if (!response.ok) throw new Error(response.status);
          return response.json();
        })
        .then(data => new Map((data.packs || data).map(pack => [pack.id, pack])))
        .catch(error => { banks.delete(format); throw error; });
      banks.set(format, request);
    }
    return banks.get(format);
  }

  function addPreview(section) {
    const work = registry.works[section.dataset.workId];
    const details = document.createElement('details');
    details.className = 'work-preview';
    const summary = document.createElement('summary');
    summary.textContent = 'Посмотреть задания · 4 варианта';
    const body = document.createElement('div');
    details.append(summary, body);
    section.querySelector('.work-number-label').after(details);
    details.addEventListener('toggle', async () => {
      if (!details.open || body.childElementCount) return;
      body.textContent = 'Загружаем задания…';
      try {
        const bank = await loadBank(work.format);
        const word = work.format === 'docx';
        const pack = bank.get(word ? work.id.slice(5) : work.bankId);
        const variants = document.createElement('select');
        variants.setAttribute('aria-label', 'Вариант работы');
        pack.variants.forEach((item, i) => variants.add(new Option('Вариант ' + item.name, i)));
        const list = document.createElement('ol');
        const render = () => {
          const variant = pack.variants[variants.selectedIndex];
          list.replaceChildren();
          if (work.bankId === 'alg-roots') {
            const template = document.getElementById('roots-' + work.kind + '-' + variant.name);
            list.append(template.content.cloneNode(true));
            return;
          }
          for (const task of word ? variant.tasks : variant[work.kind]) {
            const item = document.createElement('li');
            item.textContent = word ? task.prompt.replace(/\[\[|\]\]/g, '') : task.q;
            if (task.pie) {
              const diagram = document.createElement('div');
              diagram.setAttribute('role', 'img');
              diagram.setAttribute('aria-label', 'Закрашена четверть круга');
              diagram.className = 'work-sector';
              item.append(diagram);
            }
            list.append(item);
          }
        };
        variants.addEventListener('change', render);
        render();
        body.replaceChildren(variants, list);
        summary.textContent = 'Задания · ' + (word ? pack.minutes : pack[work.kind + '_minutes']) + ' мин';
      } catch {
        body.textContent = 'Не удалось открыть задания. Закройте и раскройте блок ещё раз или скачайте файл ниже.';
      }
    });
  }

  function selection() {
    if (isCatalog) return { grade: Number.parseInt(grade.value, 10) || 0,
      bookId: book.value ? booksByTitle.get(book.value)?.id || '__unknown__' : null };
    const requestedGrade = Number(topicParams.get('grade'));
    const requestedBook = topicParams.get('book');
    return { grade: requestedGrade >= 5 && requestedGrade <= 11 ? requestedGrade : fixedGrade,
      bookId: requestedBook || null };
  }

  function activeCollections() {
    const selected = selection();
    return registry.collections.filter(item => (!selected.grade || item.grade === selected.grade)
      && (item.bookId || null) === selected.bookId);
  }

  function getContexts(id) {
    const selected = selection();
    return (position.get(id) || []).filter(item => (!selected.grade || item.grade === selected.grade)
      && (item.bookId || null) === selected.bookId).map(item => ({ ...item }));
  }

  function contextText(contexts) {
    return contexts.map(item => `${item.grade} класс — № ${item.number}`).join('; ');
  }

  function updateSection(section) {
    const id = section.dataset.workId;
    const work = registry.works[id];
    if (!work) throw new Error(`Unknown numbered work: ${id}`);
    const contexts = getContexts(id);
    section.hidden = contexts.length === 0;
    const heading = section.querySelector('.work-heading');
    if (heading) heading.textContent = names[work.kind]
      + (contexts.length === 1 ? ` № ${contexts[0].number}` : '')
      + (work.format === 'docx' ? ' · Word' : '') + ' · 4 варианта';
    const label = section.querySelector('.work-number-label');
    if (label) label.textContent = contextText(contexts);
    section.dataset.workNumbers = contexts.map(item => `${item.collectionId}:${item.number}`).join('|');
    for (const link of section.querySelectorAll('[data-numbered-role]')) {
      const label = link.textContent.trim().replace(/\s+/g, ' ');
      link.setAttribute('aria-label', `${label}. ${names[work.kind]} ${contextText(contexts)}. ${work.title}.`);
    }
  }

  // Additional practice in the same topic. Never present it as a copy of a numbered sheet.
  const basics = '/trainers/oge-basics/';
  const practiceByBank = {
    'arith-gcd-lcm': '/trainers/grade6-nod.html',
    'arith-fraction-meaning': basics + 'fraction-meaning.html',
    'arith-common-denominator': basics + 'fraction-common-denominator.html',
    'arith-fraction-add-subtract': basics + 'fraction-common-denominator.html',
    'arith-fraction-part-whole': basics + 'fraction-meaning.html',
    'arith-decimals': '/trainers/desyatichnye-drobi-level-1.html',
    'arith-rectangle-area': basics + 'units-area.html',
    'arith-signed-add-subtract': basics + 'negative-add-subtract.html',
    'arith-order-powers': basics + 'order-of-operations.html',
    'arith-multiply-divide': basics + 'multiplication-division/column-multiplication-two-digit.html',
    'arith-percent': basics + 'percentages/percent-of-number-and-whole.html',
    'arith-percent-growth': basics + 'percentages/percent-change.html',
    'arith-ratio-proportion': basics + 'percentages/proportion.html',
    'arith-river': '/trainers/motion-grade6/river-lab.html',
    'arith-joint-work': '/ege-baza/work-rate/',
    'arith-brackets-like-terms': '/trainers/like-terms-trainer.html',
    'arith-equations6': '/trainers/equations-builder.html',
    'alg-inequalities': '/trainers/linear-inequalities-stepwise.html',
    'alg-linear': '/trainers/equations-builder.html',
    'alg-identities': '/trainers/formuly-sokrashchennogo-umnozheniya-trainer.html',
    'alg-factoring': '/trainers/formuly-sokrashchennogo-umnozheniya-trainer.html',
    'alg-roots': '/trainers/grade8-square-roots.html',
    'alg-quadratic-inequalities': '/trainers/quadratic-inequalities-visual.html',
    'geo-ploshchadi': '/trainers/geometry-area-repair.html',
    'geo-pifagor': '/trainers/grade8-roots-pythagoras.html',
    'geo-ugly-treugolnika': '/oge/geometry/task-15-external-angle.html'
  };
  function addPractice(dialog, work) {
    const path = practiceByBank[work.bankId];
    if (!path || window.self !== window.top) return;
    const share = document.createElement('button');
    share.type = 'button';
    share.hidden = true;
    share.dataset.classShare = path;
    share.dataset.classTitle = 'Дополнительная тренировка по теме «' + work.title + '»';
    share.textContent = 'Тренажёр по теме · QR';
    share.setAttribute('aria-haspopup', 'dialog');
    dialog.querySelector('a').before(share);
    let script = document.querySelector('script[src*="/classroom.js"]');
    if (!script) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = '/learning/classroom.css';
      script = document.createElement('script');
      script.src = '/learning/classroom.js';
      script.onerror = () => { script.remove(); css.remove(); };
      document.head.append(css, script);
    }
    if (script.dataset.ready) share.hidden = false;
    else script.addEventListener('load', () => {
      script.dataset.ready = '1';
      share.hidden = false;
    }, {once:true});
  }

  // The image comes from page one of the student PDF, before adding collection numbers.
  function viewSheet(section, work) {
    const dialog = document.createElement('dialog');
    dialog.className = 'sheet-preview';
    dialog.setAttribute('aria-labelledby', 'preview-heading');
    dialog.setAttribute('data-nosnippet', '');
    dialog.innerHTML = `
      <form method="dialog"><strong id="preview-heading"></strong>
        <button autofocus>Закрыть</button></form>
      <p></p>
      <figure><img></figure>
      <div><button type="button">Скачать PDF · 4 варианта</button>
        <a>Сообщить о неточности</a></div>`;
    const title = names[work.kind] + ' · ' + work.title;
    dialog.querySelector('strong').textContent = title;
    const description = dialog.querySelector('p');
    description.textContent = 'Вариант 1 · ' + contextText(getContexts(work.id)) +
      '. Номер подборки добавится при скачивании.';
    const image = dialog.querySelector('img');
    image.alt = title + '. Первый вариант, лист ученика.';
    image.onerror = () => {
      image.hidden = true;
      description.textContent = 'Не удалось показать лист. Откройте PDF с заданиями.';
    };
    image.className = work.kind;
    image.src = '/pedagogam/previews/sheets/' + work.bankId + '.webp';
    addPractice(dialog, work);
    dialog.querySelector('a').href = 'mailto:nata4os@bk.ru?subject=' +
      encodeURIComponent('MathExam · ' + title) + '&body=' +
      encodeURIComponent(contextText(getContexts(work.id)) + '\nВариант и задание: \nЧто стоит исправить: ');
    dialog.querySelector('div button').onclick = () => {
      dialog.close();
      section.querySelector('[data-numbered-role="student"]').click();
    };
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }

  function addSheetPreview(section) {
    const work = registry.works[section.dataset.workId];
    if (work.format !== 'pdf' || !section.querySelector('[data-numbered-role="student"]')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preview-button';
    button.textContent = 'Посмотреть первый вариант · А4';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', button.textContent + '. ' + names[work.kind] + ' · ' + work.title);
    button.onclick = () => viewSheet(section, work);
    const preview = section.querySelector('.work-preview');
    if (preview) preview.append(button);
    else section.querySelector('.work-number-label')?.after(button);
  }

  function queryParts(query) {
    let kind = null, number = null;
    const full = /(?:самостоятельная(?:\s+работа)?|контрольная(?:\s+работа)?|ср|кр)\s*(?:№\s*)?(\d+)\b/iu;
    const found = query.match(full);
    if (found) {
      kind = /^(?:кр|контрольная)/iu.test(found[0]) ? 'kr' : 'sr';
      number = Number(found[1]);
      query = query.replace(found[0], '');
    } else {
      const type = query.match(/(?:^|\s)(самостоятельная(?:\s+работа)?|контрольная(?:\s+работа)?|ср|кр)(?=\s|$)/iu);
      if (type) {
        kind = /^(?:кр|контрольная)/iu.test(type[1]) ? 'kr' : 'sr';
        query = query.replace(type[0], ' ');
      }
      const numeric = query.match(/№\s*(\d+)\b/u);
      if (numeric) { number = Number(numeric[1]); query = query.replace(numeric[0], ''); }
    }
    return { kind, number, tokens: norm(query).split(/\s+/u).filter(Boolean) };
  }

  function updateReferences(card) {
    const target = card.querySelector('.numbering-reference');
    if (!target) return;
    target.replaceChildren();
    const selected = activeCollections();
    const notes = new Set();
    if (selection().bookId) {
      for (const section of card.querySelectorAll('[data-work-id]')) {
        if (section.hidden) continue;
        for (const collection of selected) {
          const text = collection.references?.[section.dataset.workId];
          if (text) notes.add(text);
        }
      }
    }
    target.hidden = notes.size === 0;
    if (!target.hidden) {
      const heading = document.createElement('strong');
      heading.textContent = 'Соответствие выбранному учебнику';
      target.append(heading);
      for (const note of notes) {
        const paragraph = document.createElement('p');
        paragraph.textContent = note;
        target.append(paragraph);
      }
    }
  }

  function updateContents() {
    const target = document.getElementById('numbering-contents');
    const selected = activeCollections();
    if (!target) return;
    target.hidden = selected.length !== 1;
    if (target.hidden) return;
    const collection = selected[0];
    target.querySelector('summary').textContent = `Содержание подборки · ${collection.grade} класс`;
    const body = target.querySelector('.numbering-contents-body');
    body.replaceChildren();
    for (const kind of ['sr', 'kr']) {
      const title = document.createElement('h3');
      title.textContent = kind === 'sr' ? 'Самостоятельные работы' : 'Контрольные работы';
      const list = document.createElement('ol');
      list.className = 'numbering-list';
      list.dataset.kind = kind;
      collection[kind].forEach((id, index) => {
        const work = registry.works[id];
        if (!work) return;
        if (subject.value && subjectOf(id) !== subject.value) return;
        const item = document.createElement('li');
        item.value = index + 1;
        const link = document.createElement('a');
        link.href = `#${work.bankId}`;
        link.dataset.numberedContents = id;
        link.textContent = work.title + (work.format === 'docx' ? ' · Word' : '');
        item.append(link); list.append(item);
      });
      if (list.children.length && (!kindFilter.value || kindFilter.value === kind)) body.append(title, list);
    }
    const note = document.createElement('p');
    note.className = 'numbering-small';
    note.textContent = [collection.orderBasis, collection.scopeNote].filter(Boolean).join(' ')
      || 'Номера закреплены в подборке MathExam. Поиск их не меняет.';
    body.append(note);
  }

  function updateURL() {
    if (!isCatalog) return;
    const url = new URL(location.href);
    const selected = selection();
    url.searchParams.delete('class');
    if (selected.grade) url.searchParams.set('grade', String(selected.grade));
    else url.searchParams.delete('grade');
    if (selected.bookId) url.searchParams.set('book', selected.bookId);
    else url.searchParams.delete('book');
    if (search.value.trim()) url.searchParams.set('q', search.value.trim());
    else url.searchParams.delete('q');
    for (const control of [subject, kindFilter]) {
      if (control.value) url.searchParams.set(control.id, control.value);
      else url.searchParams.delete(control.id);
    }
    if (url.href !== location.href) history.replaceState(null, '', url);
    const link = document.getElementById('numbering-selection-link');
    if (link) link.href = url.pathname + url.search;
  }

  function topicLink(link, contexts) {
    const selected = selection();
    const url = new URL(link.href);
    url.search = '';
    const selectedGrade = selected.grade || (selected.bookId ? contexts[0]?.grade : null);
    if (selectedGrade) url.searchParams.set('grade', String(selectedGrade));
    if (selected.bookId) url.searchParams.set('book', selected.bookId);
    link.href = url.pathname + url.search + url.hash;
  }

  function refresh(updateAddress = true) {
    sections.forEach(updateSection);
    if (!isCatalog) {
      const note = document.getElementById('numbering-topic-note');
      const selected = activeCollections();
      const available = sections.some(section => !section.hidden);
      if (note) note.textContent = selected.length === 1 && available
        ? 'Номера и скачиваемые файлы: ' + selected[0].title + '.'
          + (selected[0].grade !== fixedGrade ? ` Методические рекомендации ниже подготовлены для ${fixedGrade} класса; перед работой проверьте указанные необходимые навыки.` : '')
        : 'Для этого сочетания класса и учебника работа не назначена. Выберите подборку в общем каталоге.';
      for (const link of document.querySelectorAll('[data-numbering-return]')) {
        topicLink(link, []);
      }
      if (available && selection().grade !== fixedGrade) {
        const title = document.querySelector('[data-numbered-title]');
        if (title) title.textContent = title.textContent.replace(/,?\s*(?:[5-9]|1[01])\s+класс(?![а-яё])/u, '');
        const eyebrow = document.querySelector('[data-numbered-grade-label]');
        if (eyebrow) eyebrow.textContent = eyebrow.textContent.replace(/^(?:[5-9]|1[01])\s+класс/u, selection().grade + ' класс');
      }
      for (const link of document.querySelectorAll('[data-numbered-pack]')) link.hidden = !available;
      return;
    }
    const query = queryParts(search.value);
    let count = 0;
    const totals = { sr: 0, kr: 0 };
    const shown = new Set();
    for (const card of cards) {
      const matchesSubject = !subject.value || subject.value === card.dataset.subject;
      const eligible = [...card.querySelectorAll('[data-work-id]')].filter(item => {
        const work = registry.works[item.dataset.workId];
        item.hidden = item.hidden || !matchesSubject || Boolean(kindFilter.value && kindFilter.value !== work.kind)
          || Boolean(query.kind && query.kind !== work.kind)
          || (query.number !== null && !getContexts(work.id).some(context => context.number === query.number));
        return !item.hidden;
      });
      const contexts = eligible.flatMap(item => getContexts(item.dataset.workId));
      const grades = [...new Set(contexts.map(item => item.grade))].sort((a, b) => a - b);
      const kicker = card.querySelector('.kicker');
      if (kicker && grades.length) kicker.textContent = grades.join(', ')
        + (grades.length === 1 ? ' класс' : ' классы') + ' · ' + card.dataset.subject;
      const alias = card.id === 'alg-roots' ? 'квадратные корни' : '';
      const haystack = norm(card.dataset.search + ' ' + alias + ' ' + contexts.map(item => `${item.grade} класс`).join(' '));
      card.hidden = !eligible.length || !query.tokens.every(token => haystack.includes(token));
      if (!card.hidden) {
        count++;
        shown.add(card.id);
        for (const item of eligible) totals[registry.works[item.dataset.workId].kind]++;
      }
      updateReferences(card);
      for (const link of card.querySelectorAll('[data-numbered-topic]')) topicLink(link, contexts);
      for (const link of card.querySelectorAll('[data-numbered-pack]')) link.hidden = !eligible
        .some(section => registry.works[section.dataset.workId].format === 'pdf');
    }
    const rank = card => {
      const contexts = [...card.querySelectorAll('[data-work-id]')].flatMap(item => getContexts(item.dataset.workId));
      return contexts.length ? Math.min(...contexts.map(item => item.grade * 10000 + item.number)) : Infinity;
    };
    catalog.append(...[...cards].sort((left, right) => rank(left) - rank(right)
      || cards.indexOf(left) - cards.indexOf(right)));
    document.getElementById('count').textContent = `Комплектов: ${count}. Номера работ показаны для выбранной подборки.`;
    document.getElementById('empty').hidden = count > 0;
    for (const link of document.querySelectorAll('[data-numbered-archive]')) {
      link.hidden = visibleWorks(link.dataset.numberedArchive).length === 0;
    }
    const navigation = document.querySelector('[data-numbered-topic-nav]');
    if (navigation) {
      let visible = 0;
      for (const link of navigation.querySelectorAll('[data-numbered-bank-id]')) {
        const contexts = shown.has(link.dataset.numberedBankId)
          ? [...getContexts(link.dataset.numberedBankId + ':sr'), ...getContexts(link.dataset.numberedBankId + ':kr')] : [];
        link.closest('li').hidden = contexts.length === 0;
        if (contexts.length) { topicLink(link, contexts); visible++; }
      }
      navigation.hidden = visible === 0;
    }
    const selected = activeCollections();
    const note = document.getElementById('numbering-note');
    const heading = selected.length === 1 ? selected[0].title : (subject.value || 'Все предметы');
    note.textContent = `${heading}. Самостоятельных: ${totals.sr}. Контрольных: ${totals.kr}.`;
    const filtered = grade.value || book.value || subject.value || kindFilter.value || search.value.trim();
    document.querySelector('.all-works').hidden = Boolean(filtered);
    // This supplement has no textbook or number. Include it in text searches
    // without changing the permanent numbers or the numbered download set.
    const extra = document.getElementById('procenty');
    if (extra) {
      const level = selection().grade;
      const text = norm(extra.querySelector('summary').textContent + ' математика 6 7 8 9 класс');
      extra.hidden = Boolean(book.value || (level && (level < 6 || level > 9))
        || (subject.value && subject.value !== 'Математика') || kindFilter.value === 'kr'
        || query.kind === 'kr' || query.number !== null
        || !query.tokens.every(token => text.includes(token)));
      if (!extra.hidden && query.tokens.length) {
        extra.open = true;
        document.getElementById('empty').hidden = true;
        document.getElementById('count').textContent = count
          ? 'Комплектов: ' + count + '. Также найдена дополнительная работа «Проценты и целое».'
          : 'Найдена дополнительная работа «Проценты и целое» без номера подборки.';
      }
    }
    updateContents();
    if (updateAddress) updateURL();
  }

  function restoreURL() {
    if (!isCatalog) return;
    const params = new URL(location.href).searchParams;
    const selectedGrade = params.get('grade') || params.get('class');
    if (/^[5-9]$|^1[01]$/u.test(selectedGrade || '')) grade.value = `${selectedGrade} класс`;
    const selectedBook = registry.books.find(item => item.id === params.get('book'));
    subject.value = '';
    syncFilters();
    subject.value = params.get('subject') || '';
    kindFilter.value = names[params.get('kind')] ? params.get('kind') : '';
    syncFilters();
    book.value = selectedBook?.title || '';
    if (!book.value) book.selectedIndex = 0;
    if (params.has('q')) search.value = params.get('q');
  }

  let busy = false;
  const status = document.getElementById('numbering-download-status');
  function say(text, error = false) {
    if (!status) return;
    status.hidden = false;
    status.textContent = text;
    status.dataset.error = String(error);
  }

  function visibleWorks(format, bankId) {
    return [...new Set(sections.filter(section => !section.hidden
      && !section.closest('.pack')?.hidden
      && (!bankId || registry.works[section.dataset.workId].bankId === bankId))
      .map(section => section.dataset.workId))]
      .map(id => registry.works[id]).filter(work => !format || work.format === format);
  }

  async function download(link) {
    if (busy) { say('Подождите, предыдущая загрузка ещё готовится.'); return; }
    busy = true;
    if (status) status.setAttribute('aria-busy', 'true');
    try {
      if (!window.MathExamNumberedDownloads) throw new Error('Модуль загрузки не загрузился. Обновите страницу и повторите.');
      const exporter = window.MathExamNumberedDownloads;
      const section = link.closest('[data-work-id]');
      if (link.dataset.numberedRole && section) {
        const work = registry.works[section.dataset.workId];
        const contexts = getContexts(work.id);
        if (!contexts.length) throw new Error('Для этой работы нет выбранной подборки.');
        say(`Готовлю ${names[work.kind].toLocaleLowerCase('ru')} ${contextText(contexts)}…`);
        await exporter.download(work, link.dataset.numberedRole, contexts);
      } else {
        const format = link.dataset.numberedArchive || 'pdf';
        const bankId = link.dataset.numberedPack || null;
        const works = visibleWorks(format, bankId);
        if (!works.length) throw new Error('В выбранной подборке нет работ этого формата. Измените фильтры.');
        const entries = works.flatMap(work => ['student', 'teacher'].map(role => ({ work, role, contexts: getContexts(work.id) })));
        if (format === 'docx') entries.push({ unchanged: true,
          url: '/pedagogam/raboty/rabota-nad-oshibkami.docx', filename: 'rabota-nad-oshibkami.docx' });
        const selected = selection();
        const suffix = selected.bookId || (selected.grade ? `${selected.grade}-klass` : 'vse-klassy');
        say(`Готовлю архив с номерами: ${entries.length} файлов…`);
        await exporter.archive(entries, `mathexam-${bankId || suffix}-${format}.zip`, (done, total) => {
          const current = typeof done === 'object' ? done.completed ?? done.done ?? done.current ?? 0 : done;
          const length = typeof done === 'object' ? done.total ?? entries.length : total ?? entries.length;
          say(`Готовлю архив с номерами: ${current} из ${length} файлов…`);
        });
      }
      say('Готово. Файл с номерами работ передан в загрузки браузера.');
    } catch (error) {
      say(`Не удалось подготовить файл с номером. ${error.message || 'Повторите загрузку.'}`, true);
    } finally {
      busy = false;
      if (status) status.setAttribute('aria-busy', 'false');
    }
  }

  document.addEventListener('click', event => {
    if (event.button !== 0) return;
    const action = event.target.closest('button[data-numbered-role],button[data-numbered-archive],button[data-numbered-pack]');
    if (action) {
      event.preventDefault();
      if (!action.disabled && !action.closest('[hidden]')) void download(action);
      return;
    }
    const link = event.target.closest('a[data-numbered-contents]');
    if (link) {
      if (isCatalog) { search.value = ''; refresh(); }
    }
  });

  if (isCatalog) {
    addFilter(subject, 'subject', 'Предмет', [], book);
    addFilter(kindFilter, 'kind', 'Вид работы', [
      ['', 'Все работы'], ['sr', 'Самостоятельные'], ['kr', 'Контрольные']
    ], search);
    document.getElementById('empty').textContent = 'Работ не найдено. Измените запрос или сбросьте фильтры.';
    sections.forEach(addPreview);
    restoreURL();
    for (const element of [grade, subject, book, kindFilter, search]) {
      element.addEventListener('input', () => {
        if (element === grade || element === subject) syncFilters();
        refresh();
      });
    }
    document.querySelector('.filters').addEventListener('reset', event => {
      event.preventDefault(); grade.value = book.value = subject.value = kindFilter.value = search.value = ''; syncFilters(); refresh();
    });
    addEventListener('popstate', () => { grade.value = book.value = subject.value = kindFilter.value = search.value = ''; restoreURL(); refresh(); });
  }
  refresh();
  if (!window.MathExamNumberedDownloads) {
    throw new Error('Скачивание с номерами пока недоступно. Проверьте соединение и обновите страницу.');
  }
  window.MathExamTeacherNumbering = Object.freeze({ registry, getContexts, refresh });
  for (const action of document.querySelectorAll('button[data-numbered-role],button[data-numbered-archive],button[data-numbered-pack]')) {
    action.disabled = false;
  }
  if (typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
    sections.forEach(addSheetPreview);
  }
  if (status) { status.hidden = true; status.setAttribute('aria-busy', 'false'); }
  document.documentElement.dataset.workNumberingReady = 'true';
  } catch (error) {
    for (const action of document.querySelectorAll('[data-numbered-role],[data-numbered-archive],[data-numbered-pack]')) {
      action.disabled = true;
    }
    document.documentElement.dataset.workNumberingReady = 'false';
    const status = document.getElementById('numbering-download-status');
    if (status) {
      status.hidden = false;
      status.dataset.error = 'true';
      status.setAttribute('aria-busy', 'false');
      status.textContent = 'Скачивание с номерами пока недоступно. Проверьте соединение и обновите страницу.';
    }
  }
}());
