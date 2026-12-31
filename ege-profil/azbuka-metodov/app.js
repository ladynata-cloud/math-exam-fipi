(() => {
  'use strict';

  const catalog = globalThis.ProfileAlphabetCatalog;
  const lessons = globalThis.ProfileAlphabetLessons;
  const engine = globalThis.ProfileAlphabetEngine;
  const main = document.querySelector('#alphabet-main');
  const site = main.dataset.mathSite || '';
  const base = location.protocol === 'file:' ? new URL(location.pathname, location.href).href : location.pathname;
  let storage;
  try { storage = localStorage; } catch { /* The page can still be used for the current session. */ }
  const store = engine.create(storage);
  const params = new URLSearchParams(location.search);
  const context = catalog.readContext(params);
  const number = context.number;
  const contextLabel = context.kind !== 'legacy' && context.entry ? globalThis.ProfileExamMap.label(context.entry) : catalog.displayLabel(number);
  const back = catalog.safeBack(params.get('back'));
  const inCabinet = Boolean(site);
  const teacher = inCabinet && params.get('mode') === 'teacher';
  const keyFor = (alphabetId, skillId) => (teacher ? 'teacher/' : '') + alphabetId + '/' + skillId;
  const status = {
    new: 'Можно начать', started: 'В работе', supported: 'Нужна новая проверка',
    verified: 'Самостоятельно'
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, letter =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter]);
  const linkTo = (id, skill) => {
    const url = new URL(catalog.href(id, skill, context, back, base), location.href);
    if (teacher) url.searchParams.set('mode', 'teacher');
    return url.protocol === 'file:' ? url.href : url.pathname + url.search + url.hash;
  };
  const examLink = n => site + catalog.examHref(n);
  const labels = { wrong: 'Ошибка', hint: 'Подсказка', correct: 'Верно', repeat: 'Начато повторение' };
  const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const parameterGraphs = {
    plateau: {
      lesson: 'param-modules', title: 'Горизонтальный участок',
      prompt: 'Поставьте горизонталь ниже участка, на его уровне и выше. Каждый раз сначала назовите число решений, затем откройте проверку.',
      hints: ['Сравните уровень горизонтали с высотой участка. Включать ли саму границу?',
        'При совпадении горизонтали с участком проверьте, какие его точки удовлетворяют уравнению.']
    },
    hole: {
      lesson: 'param-hole', title: 'Выколотая точка',
      prompt: 'Переместите горизонталь через выколотую точку и чуть выше. Предскажите, сколько пересечений в каждом случае, затем откройте проверку.',
      hints: ['В своём условии выразите x через a и найдите, при каком уровне кандидат равен нулю.',
        'Возьмите запрещённый x из исходного знаменателя и найдите соответствующий уровень горизонтали.']
    }
  };

  function statusOf(alphabetId, skillId) {
    const lesson = lessons[alphabetId][skillId];
    return engine.progress(store.read(keyFor(alphabetId, skillId)), lesson);
  }

  function returnLinks(alphabet) {
    const selected = alphabet?.numbers.includes(number) ? number : null;
    const returnLink = back ? '<a class="az-button secondary" href="' + escape(site + back) + '">Вернуться к исходному заданию</a>' :
      selected ? '<a class="az-button secondary" href="' + examLink(selected) + '">Вернуться: ' + catalog.displayLabel(selected) + '</a>' : '';
    return '<nav class="az-navigation" aria-label="Навигация по теме">' +
      '<a href="' + escape(linkTo('')) + '">← К списку тем</a>' +
      (alphabet && location.hash.split('/').length === 3 ? '<a href="' + escape(linkTo(alphabet.id)) + '">К навыкам темы</a>' : '') +
      returnLink + '</nav>';
  }

  function modeLink(alphabet, id) {
    if (!inCabinet) return '';
    const query = new URLSearchParams(params);
    if (teacher) query.delete('mode');
    else query.set('mode', 'teacher');
    const href = base + (query.size ? '?' + query : '') + '#/' + alphabet.id + '/' + id;
    return '<a class="az-button secondary" href="' + escape(href) + '">' +
      (teacher ? 'Самостоятельно' : 'Разобрать с преподавателем') + '</a>';
  }

  function resources(alphabet) {
    return '<section class="az-panel az-resources"><h2>Подготовка к экзамену и дополнительные темы</h2><div class="az-numbers">' +
      alphabet.numbers.map(n => '<a href="' + examLink(n) + '">' + catalog.displayLabel(n) + '</a>').join('') +
      '</div><h2>Материалы MathExam</h2><ul>' +
      alphabet.refs.map(([label, url]) => '<li><a href="' + site + url + '">' + label + '</a></li>').join('') +
      '</ul></section>';
  }

  function routeStart(alphabet, ids) {
    const available = ids.map(id => {
      const record = store.read(keyFor(alphabet.id, id));
      return { id, record };
    }).filter(({ id, record }) => engine.question(record, lessons[alphabet.id][id]));
    return available.find(({ record }) => record.phase || record.attempts.length || record.draft || record.helped)?.id ??
      available.find(({ record }) => !record.independent)?.id ?? ids[0];
  }

  function routeContinuation(alphabet, current) {
    if (!alphabet.route && !alphabet.practiceAfterSkills) return '';
    const ids = Object.keys(alphabet.skills);
    const index = ids.indexOf(current);
    if (alphabet.practiceAfterSkills) {
      const otherSkills = ids.slice(index + 1).concat(ids.slice(0, index));
      const next = otherSkills.find(id => engine.question(store.read(keyFor(alphabet.id, id)), lessons[alphabet.id][id]));
      const href = next ? linkTo(alphabet.id, next) : site + alphabet.practiceAfterSkills.href;
      const label = next ? alphabet.skills[next].title : alphabet.practiceAfterSkills.label;
      return '<a class="az-button primary" href="' + escape(href) + '">' + escape(label) + '</a>';
    }
    const nextId = ids[index + 1];
    const target = nextId ? linkTo(alphabet.id, nextId) : alphabet.next ?
      linkTo(alphabet.next) : examLink(alphabet.numbers[0]);
    const label = nextId ? 'Следующий шаг' : alphabet.next ? 'К методам решения задач с параметром' :
      'К подготовке: ' + catalog.displayLabel(alphabet.numbers[0]);
    return '<a class="az-button primary" href="' + escape(target) + '">' + label + '</a>';
  }

  function renderCatalog() {
    const selected = catalog.forNumber(number);
    const title = selected.length ? context.entry?.number == null ? 'Основы: ' + (context.entry?.title || contextLabel) : 'Основы для ' + contextLabel : 'Основы и методы';
    main.innerHTML = (selected.length ? '<nav class="az-navigation" aria-label="Навигация по теме"><a href="' +
      escape(base) + '">← Все темы</a><a class="az-button secondary" href="' + examLink(number) + '">К подготовке: ' +
      contextLabel + '</a></nav>' : '') + '<p class="az-kicker">ЕГЭ профиль · 2027</p><h1>' + title + '</h1>' +
      '<p class="az-lead">Разбери один приём, проверь себя на другом примере и переходи к задачам ЕГЭ.</p>' +
      '<div class="az-catalog">' + (selected.length ? selected : catalog.list).map(alphabet => {
        const total = Object.keys(alphabet.skills).length;
        const count = Object.keys(alphabet.skills).filter(id => statusOf(alphabet.id, id) === 'verified').length;
        return '<a class="az-panel az-card" href="' + escape(linkTo(alphabet.id)) + '"><span class="az-kicker">' +
          alphabet.numbers.map(catalog.displayLabel).join(' · ') + '</span><h2>' + alphabet.title + '</h2><p>' +
          alphabet.description + '</p><span class="az-count">Самостоятельно: ' + count + ' из ' + total + '</span></a>';
      }).join('') + '</div>';
  }

  function skillList(alphabet, current) {
    const entries = Object.entries(alphabet.skills);
    const relevant = entries.filter(([, skill]) => skill.numbers.includes(number));
    const items = [...relevant, ...entries.filter(entry => !entry[1].numbers.includes(number))];
    return '<section class="az-panel az-skill-list"><h2>Карта навыков</h2><ul>' +
      items.map(([id, skill]) => {
        const state = statusOf(alphabet.id, id);
        return '<li><a href="' + escape(linkTo(alphabet.id, id)) + '"' + (id === current ? ' aria-current="page"' : '') +
        '><strong>' + skill.title + '</strong><span class="az-status az-' + state + '">' + status[state] + '</span></a></li>';
      }).join('') + '</ul></section>';
  }

  function journal(record) {
    const entries = record.events.filter(event => Object.hasOwn(labels, event.type));
    if (!entries.length) return '';
    return '<details class="az-panel az-history"><summary>Журнал попыток</summary><ol>' +
      [...entries].reverse().map(event => {
        const time = new Date(event.at);
        return '<li><span>' + (Number.isFinite(+time) ? date.format(time) + ' · ' : '') + labels[event.type] +
          (event.answer ? ' · ' + escape(event.answer) : '') + (event.helped ? ' · с подсказкой' : '') + '</span></li>';
      }).join('') + '</ol></details>';
  }

  function exerciseMarkup(record, lesson, alphabet, id) {
    const current = engine.question(record, lesson);
    if (!current) {
      return '<section class="az-panel az-exercise"><h2>' +
        (record.independent ? 'Самостоятельная проверка пройдена' : 'Тренировка завершена') + '</h2><p>' +
        (record.independent ? 'Ключевой шаг получился на отдельном условии с первой попытки без подсказки.' :
          'В проверке были ошибки или подсказки. К навыку можно вернуться и потренироваться ещё.') +
        '</p><div class="az-actions">' + routeContinuation(alphabet, id) +
        '<button class="az-button secondary" type="button" data-restart>Повторить навык</button></div></section>';
    }
    const solved = record.attempts.at(-1) === true;
    const stage = record.phase ? (teacher ? 'Проверка после разбора' : 'Самопроверка') : (teacher ? 'Шаг для урока' : 'Учебный шаг');
    const diagram = current.diagram === 'parameter-plane' ?
      '<div data-parameter-plane><p>Общая область лежит между a ≥ x² и a ≤ 1 − (x + 1)².</p></div>' :
      globalThis.ProfileAlphabetDiagram(current.diagram);
    const support = !record.phase ? '<details class="az-support"><summary>Правило и пример</summary><p>' +
      lesson.rule + '</p><p>' + lesson.example + '</p></details>' : '';
    const message = solved ? 'Верно. ' + current.explanation : record.attempts.includes(false) ?
      'Пока не сходится. ' + (record.attempts.length >= 2 ? 'Можно открыть подсказку.' : 'Сверь запись с условием.') : '';
    return '<section class="az-panel az-exercise" aria-label="' + stage + '"><p class="az-kicker">' + stage + '</p>' +
      '<h2 id="az-question" tabindex="-1">' + current.prompt + '</h2>' + diagram +
      '<form id="az-form" novalidate><label for="az-answer">' + current.label + '</label>' +
      '<input id="az-answer" name="answer" type="text" maxlength="120" autocomplete="off" spellcheck="false" value="' +
      escape(record.draft) + '"' + (solved ? ' readonly' : '') + ' aria-describedby="az-feedback">' +
      '<p id="az-feedback" role="status" class="az-feedback ' + (solved ? 'ok' : message ? 'retry' : '') + '">' + message + '</p>' +
      (record.helped && !solved ? '<p class="az-hint">' + current.hint + '</p>' : '') +
      '<div class="az-actions">' + (solved ? '<button class="az-button primary" type="button" data-advance>' +
        (record.phase ? record.independent || record.phase === lesson.checks.length ? 'Завершить' : 'Решить другое условие' : 'Проверить себя на новом условии') +
        '</button>' : '<button class="az-button primary" type="submit">Проверить</button>' +
        (record.helped ? '' : '<button class="az-button secondary" type="button" data-hint>Подсказка</button>')) +
      '</div></form>' + support + '</section>';
  }

  function renderSkill(alphabet, id, previousPlane) {
    const lesson = lessons[alphabet.id][id];
    const key = keyFor(alphabet.id, id);
    const record = store.read(key);
    main.innerHTML = returnLinks(alphabet) + '<p class="az-kicker">' + alphabet.short + '</p><h1' +
      (lesson.reasoning ? ' class="az-skill-heading"' : '') + '>' +
      alphabet.skills[id].title + '</h1><div class="az-grid"><div class="az-work">' +
      exerciseMarkup(record, lesson, alphabet, id) + (teacher || alphabet.id === 'written-solution' || lesson.reasoning ?
        '<section class="az-panel az-notes"><h2>' + (lesson.reasoning ? 'Черновик обоснований' : 'Запиши обоснование') + '</h2><label for="az-note">' +
        (lesson.reasoning?.[Math.min(record.phase, lesson.checks.length)] ||
          'Запиши свой ход рассуждений. Затем сверь существенный шаг с разбором.') + '</label>' +
        '<textarea id="az-note" maxlength="4000">' + escape(record.note) + '</textarea><p>Запись сохраняется в браузере. Полное доказательство можно проверить с преподавателем.</p></section>' : '') +
      journal(record) + '</div><aside class="az-aside">' +
      modeLink(alphabet, id) + skillList(alphabet, id) + resources(alphabet) + '</aside></div>';
    const form = main.querySelector('#az-form');
    const input = main.querySelector('#az-answer');
    const planePlaceholder = main.querySelector('[data-parameter-plane]');
    const plane = planePlaceholder && (previousPlane || planePlaceholder);
    if (planePlaceholder && previousPlane) planePlaceholder.replaceWith(previousPlane);
    else if (plane) globalThis.ProfileParameterPlane?.mount(plane);

    function update(change, focus) {
      const latest = store.read(key);
      if (latest.phase === record.phase) {
        store.save(key, change(latest) ?? latest);
      }
      const open = main.querySelector('.az-support')?.open;
      renderSkill(alphabet, id, plane);
      const detail = main.querySelector('.az-support');
      if (detail && open) detail.open = true;
      main.querySelector(focus)?.focus({ preventScroll: true });
      updateStorageMessage();
    }

    input?.addEventListener('input', () => {
      const latest = store.read(key);
      if (latest.phase !== record.phase || latest.attempts.at(-1) === true) return;
      latest.draft = input.value;
      store.save(key, latest);
      updateStorageMessage();
    });
    main.querySelector('#az-note')?.addEventListener('input', event => {
      const latest = store.read(key);
      latest.note = event.target.value;
      store.save(key, latest);
      updateStorageMessage();
    });
    form?.addEventListener('submit', event => {
      event.preventDefault();
      const value = input.value.trim();
      if (!value) {
        const feedback = main.querySelector('#az-feedback');
        feedback.className = 'az-feedback retry';
        feedback.textContent = 'Введи ответ, чтобы проверить шаг.';
        input.focus();
        return;
      }
      const correct = engine.matches(value, engine.question(record, lesson).answers);
      update(latest => { engine.check(latest, lesson, value); }, correct ? '[data-advance]' : '#az-answer');
    });
    main.querySelector('[data-hint]')?.addEventListener('click', () => {
      update(latest => engine.hint(latest, lesson), '#az-answer');
    });
    main.querySelector('[data-advance]')?.addEventListener('click', () => {
      update(latest => engine.advance(latest, lesson), '#az-question, [data-restart]');
    });
    main.querySelector('[data-restart]')?.addEventListener('click', () => {
      update(engine.restart, '#az-question');
    });
  }

  function updateStorageMessage() {
    document.querySelector('#az-storage').hidden = store.available();
  }

  function renderParameterGraph() {
    const key = params.get('graph');
    if (inCabinet || number !== 19 || !back || !Object.hasOwn(parameterGraphs, key) || !globalThis.ProfileFunctionAtlas) return false;
    const graph = parameterGraphs[key];
    const target = new URL(back, location.href);
    if (!['/ege-profil/part-two/', '/ege-profil/part-two/index.html'].includes(target.pathname)) return false;
    const task = new RegExp('^#task/' + graph.lesson + '-[456]/independent$').test(target.hash);
    if (!task && target.hash !== '#lesson/' + graph.lesson) return false;
    const help = params.get('help');
    const assisted = task && ['1', '2', '12'].includes(help);
    const tips = assisted ? '<p class="az-hint">' + [...help].map(field => graph.hints[Number(field) - 1]).join(' ') + '</p>' : '';
    const label = assisted ? 'Вернуться к своему условию' : task ? 'К самостоятельному условию' : 'К условиям темы';
    main.innerHTML = '<nav class="az-navigation" aria-label="Навигация по теме"><a href="' + examLink(19) +
      '">← Задачи №18</a></nav><h1>' + graph.title + '</h1><p class="az-lead">' + graph.prompt + '</p>' +
      tips + '<div data-az-atlas></div><div class="az-actions"><a class="az-button primary" href="' + escape(back) +
      '">' + label + '</a><a href="' + escape(catalog.href('function-atlas', '', 19)) + '">Полный атлас функций</a></div>';
    globalThis.ProfileFunctionAtlas.mount(main.querySelector('[data-az-atlas]'), key);
    return true;
  }

  function renderRoute(alphabet) {
    if (alphabet.atlas && renderParameterGraph()) return;
    const nav = alphabet.route ? (() => {
      const ids = Object.keys(alphabet.skills);
      const done = ids.filter(id => statusOf(alphabet.id, id) === 'verified').length;
      const id = routeStart(alphabet, ids);
      const records = ids.map(skill => store.read(keyFor(alphabet.id, skill)));
      const inProgress = records.some(record => record.draft || record.attempts.length || record.helped);
      const label = done === ids.length && !inProgress ? 'Повторить маршрут' :
        ids.some(skill => statusOf(alphabet.id, skill) !== 'new') ? 'Продолжить маршрут' : 'Начать маршрут';
      return '<div class="az-actions"><a class="az-button primary" href="' + escape(linkTo(alphabet.id, id)) + '">' +
        label + '</a><span class="az-count">Самостоятельно: ' + done + ' из ' + ids.length + '</span></div>';
    })() : '';
    const atlas = alphabet.atlas ? '<div data-az-atlas></div>' : '';
    main.innerHTML = returnLinks(alphabet) + '<p class="az-kicker">ЕГЭ профиль · 2027</p><h1>' +
      alphabet.title + '</h1><p class="az-lead">' + alphabet.description + '</p>' + nav + atlas + '<div class="az-grid">' +
      skillList(alphabet) + resources(alphabet) + '</div>';
    if (alphabet.atlas) globalThis.ProfileFunctionAtlas?.mount(main.querySelector('[data-az-atlas]'));
  }

  function render() {
    const [id, skill] = location.hash.replace(/^#\/?/, '').split('/');
    const alphabet = Object.hasOwn(catalog.index, id) ? catalog.index[id] : null;
    if (!alphabet) renderCatalog();
    else if (Object.hasOwn(alphabet.skills, skill)) renderSkill(alphabet, skill);
    else renderRoute(alphabet);
    updateStorageMessage();
    document.title = main.querySelector('h1').textContent + ' · MathExam';
  }

  addEventListener('hashchange', () => {
    render();
    scrollTo(0, 0);
    main.focus({ preventScroll: true });
  });
  addEventListener('pageshow', event => { if (event.persisted) render(); });
  render();
  if (window.self === window.top && /^https?:$/.test(location.protocol) && location.pathname.startsWith('/ege-profil/azbuka-metodov/')) {
    const practice = document.createElement('script');
    practice.src = '/ege-profil/rehearsal/entry.js';
    document.head.append(practice);
  }
})();
