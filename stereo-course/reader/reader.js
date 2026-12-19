(function (root) {
  'use strict';
  const names = {
    main: 'Задача', theory: 'Пункт', selfcheck: 'Вопрос', practical: 'Практика', research: 'Исследование', ege: 'ЕГЭ'
  };
  const marks = {
    solo: 'Самостоятельно', retry: 'После исправления', help: 'С помощью',
    self: 'Сверено с разбором', review: 'Повторить', work: 'В работе'
  };
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function maths(tag, text, cls) {
    const node=element(tag,undefined,cls);
    if (root.StereoMath && text.length<800 && !/√\(\(|√\([^)]{16,}|\([^)]{16,}\)\s*\/|\/\s*\([^)]{16,}/.test(text))
      root.StereoMath.appendText(node,text);
    else node.textContent=text;
    return node;
  }
  function action(text, fn, cls = '') {
    const b = element('button', text, cls);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function link(text, href) {
    const a = element('a', text);
    a.href = href;
    return a;
  }
  function title(card) {
    const n = card.number;
    if (String(n).startsWith('appendix-')) return 'Приложение ' + n.slice(9);
    if (card.exam) return 'ЕГЭ ' + card.exam + ' · № ' + n;
    return names[card.kind] + (card.kind === 'main' ? ' № ' : ' ') + n;
  }
  // Automatic checking is limited to a single, unambiguous quantity.
  // Do not convert lists, intervals, conclusions or variable expressions to numbers.
  function numerical(text, math) {
    const units = text.match(/\s*(см[²³]?|мм[²³]?|дм[²³]?|м[²³]?|°)$/u);
    const value = (units ? text.slice(0, units.index) : text).trim();
    if (!/^[\d+\-.−,·×π√²³^*/() ]+$/u.test(value) || /\d\s+\d|\/\d+\s*[√π(]|,\s|\d+,\d+,/.test(value)) return null;
    try {
      math.numericAnswer(value);
      return {value, unit: units?.[1] || ''};
    } catch { return null; }
  }
  // § 6, № 29 asks for m², although the printed answer is just the number.
  // Match equivalent expressions through the same bounded checker as the answer.
  const sectionHints = {
    squareUnits: [
      'Такой коэффициент при π получается для площади в дм². Как выразить её в м²?',
      'Представь квадрат со стороной 1 м. Сколько квадратов со стороной 1 дм поместится в ряду? Сколько будет рядов?',
      'В одном квадратном метре 10 · 10 = 100 квадратных дециметров. Раздели коэффициент при π на 100.'
    ],
    dimension: [
      'Проверь число и единицу измерения. В условии ответ требуется в м².',
      'Вернись к радиусу сечения. В каких единицах он записан и какую единицу даст его квадрат?',
      'Запиши радиус в метрах до возведения в квадрат. В формуле площади круга единицей станет м².'
    ],
    squareRadius: [
      'Множитель при π совпадает с радиусом сечения в метрах. Что входит в формулу площади круга — радиус или его квадрат?',
      'Произведение числа π на длину по-прежнему измеряется в метрах. Как получить квадратные метры?',
      'Запиши S = π · r². Возведи в квадрат только радиус, выраженный в метрах.'
    ],
    coefficient: [
      'Получился квадрат радиуса сечения в м². Как перейти к площади круга?',
      'Сравни площадь квадрата со стороной r и площадь круга радиуса r. Какой множитель их связывает?',
      'В формуле S = π · r² значение r² уже известно. Сохрани в ответе множитель π.'
    ],
    radius: [
      'Это длина радиуса сечения. Как перейти от длины к площади?',
      'Сначала вырази радиус в метрах. Какие единицы получатся, если умножить его на себя?',
      'Для площади круга умножь квадрат радиуса в метрах на π.'
    ]
  };
  function sectionAnswer(raw, expected, math) {
    // Accept a typed unit or no suffix. Keep the unit separate while checking
    // intermediate values so that 16π дм² can never count as 16π м².
    const suffix = raw.match(/(дм|dm|м|m)(²|\^2|2)?\s*$/iu);
    const unit = suffix ? (/^(дм|dm)$/iu.test(suffix[1]) ? 'дм' : 'м') + (suffix[2] ? '²' : '') : '';
    const value = suffix ? raw.slice(0, suffix.index).trim() : raw;
    const result = math.classifyAnswer(value, [expected]);
    if (result.status !== 'wrong' && result.status !== 'correct') return result;
    if (result.status === 'wrong') {
      const is = x => math.classifyAnswer(value, [x]).status === 'correct';
      if (is('1600π') && (!unit || unit.endsWith('²'))) return {
        ...result, issue:'squareUnits', equivalentArea:unit==='дм²'
      };
      if (is('4π') && (!unit || unit==='м²')) return {...result, issue: 'squareRadius'};
      if (is('16') && (!unit || unit === 'м²')) return {...result, issue: 'coefficient'};
      if ((is('40') && (!unit || unit === 'дм')) || (is('4') && (!unit || unit === 'м'))) return {...result, issue: 'radius'};
    }
    if (unit && unit !== 'м²') return {status:'wrong', issue:'dimension'};
    return result;
  }

  function unpack(data, catalog = []) {
    const atan = data.edition === 2024;
    const source = new Map(catalog.map(e => [e.id, e.source]));
    const map = new Map();
    for (const row of data.cards) {
      const [id, heading, task, question, good, bad, clue, solution, answer, model, section, point, page, advanced] = row;
      const s = source.get(id);
      if (atan && !s) continue;
      const kind = s?.collection || (id.startsWith('pog-theory-') ? 'theory' : id.startsWith('pog-quiz-') ? 'selfcheck' : 'main');
      const number = s ? s.point || s.exercise : Number(id.split('-').pop());
      const chapter = s?.chapter || ('§ ' + section + '. ' + data.chapters[section - 1]);
      map.set(id, {id, heading, task, question, good, bad, clue, steps: solution.split(' | '), answer, model,
        section, point, page: s ? s.printedPages[0] : page, advanced, chapter, kind, number, exam: s?.examTask});
    }
    return map;
  }

  function create({data, catalog, storage, math, open, home, paragraphFor}) {
    const cards = unpack(data, catalog?.entries);
    const atan = data.edition === 2024;
    const prefix = 'mathexam.reader.v1.' + data.edition + '.';
    const temporary = new Map();
    const sources = new Map(catalog?.entries.map(e => [e.id, e]));
    const sequence = Array.from(cards.values());
    const read = k => { try { return storage?.getItem(prefix + k) || ''; } catch { return ''; } };
    const raw = id => temporary.get(id)?.raw || read(id);
    function parse(json) {
      try {
        const o = JSON.parse(json);
        if (o && typeof o === 'object' && typeof o.draft === 'string' && Number.isInteger(o.revealed)) return o;
      } catch { /* No valid attempt to resume. */ }
      return {draft: '', revealed: 0};
    }
    const state = id => parse(raw(id));
    const mark = id => state(id).mark || (raw(id) ? 'work' : '');
    const outcome = id => marks[mark(id)] || '';
    const last = () => cards.get(temporary.get('last')?.raw || read('last'));
    const remember = id => {
      try { storage.setItem(prefix + 'last', id); temporary.delete('last'); }
      catch { temporary.set('last', {raw: id}); }
      if (atan) try { storage.setItem('mathexam.atanasyan.early.v1.last', id); } catch { /* private browsing */ }
    };
    function neighbours(card) {
      const same = sequence.filter(c => c.kind === card.kind && c.exam === card.exam && c.chapter === card.chapter)
        .sort((a, b) => String(a.number).localeCompare(String(b.number), 'ru', {numeric: true}));
      const i = same.indexOf(card);
      let theory, practice;
      if (atan) {
        const src = sources.get(card.id).source, p = paragraphFor(src);
        const pool = p && catalog.entries.filter(e => paragraphFor(e.source)?.key === p.key);
        theory = pool?.find(e => e.kind === 'theory' && e.id !== card.id);
        practice = pool?.find(e => e.source.collection === 'main' && e.id !== card.id);
      } else if (card.point) {
        theory = cards.get('pog-theory-' + card.point);
        practice = sequence.find(c => c.kind === 'main' && c.point === card.point && c.id !== card.id);
      }
      return {prev: same[i - 1], next: same[i + 1], theory, practice};
    }
    let cleanup;
    function close() { cleanup?.(); cleanup = undefined; }
    function show(view, id) {
      close();
      const c = cards.get(id);
      remember(id);
      const sectionArea = id === 'pog-ex-6-29';
      const answer = sectionArea ? c.answer + ' м²' : c.answer;
      const target = numerical(answer, math);
      let expected = temporary.get(id)?.base ?? read(id);
      const s = state(id);
      const wrap = element('article', undefined, 'br br-lesson');
      wrap.dataset.card = id;
      const warning = element('aside', undefined, 'br-warning');
      warning.setAttribute('role', 'status');
      const persistentError = () => {
        warning.textContent = 'Сейчас записи хранятся только на открытой странице. Скопируй решение перед выходом.';
      };
      let conflict = false;
      function lock() {
        if (conflict) return;
        conflict = true;
        warning.replaceChildren(element('p', 'В другой вкладке появилась новая версия. Твоя запись осталась здесь, её можно скопировать.'),
          action('Открыть сохранённую версию', () => { temporary.delete(id); open(id); }));
        wrap.querySelectorAll('button:not(.br-back),input,textarea').forEach(n => {
          if (!warning.contains(n)) n.disabled = true;
        });
        field.disabled = false;
        field.readOnly = true;
      }
      const onChange = evt => { if ((!evt.key || evt.key === prefix + id) && expected !== read(id)) lock(); };
      root.addEventListener('storage', onChange);
      cleanup = () => root.removeEventListener('storage', onChange);
      function save() {
        if (conflict || expected !== read(id)) { lock(); return false; }
        const json = JSON.stringify(s);
        try {
          storage.setItem(prefix + id, json);
          expected = json;
          temporary.delete(id);
          warning.replaceChildren();
          saved.textContent=s.draft?'Запись сохранена на этом устройстве.':'';
        } catch {
          saved.textContent='';
          temporary.set(id, {raw: json, base: expected});
          persistentError();
        }
        progress.textContent = outcome(id);
        return true;
      }
      const header = element('header', undefined, 'br-head');
      const back = action('← К каталогу', home, 'br-back');
      const progress = element('span', outcome(id), 'br-mark');
      const path = element('div', undefined, 'br-path');
      path.append(back, element('span', (atan ? 'Атанасян' : 'Погорелов') + ' · ' + c.chapter), progress);
      const caption = element('p', title(c) + '   ·   с. ' + c.page + (c.advanced ? '   ·   Повышенная сложность' : ''), 'br-kicker');
      const h1 = element('h1', c.heading);
      h1.tabIndex = -1;
      header.append(path, caption, h1);
      const task = maths('p', c.task, 'br-statement');
      const panel = element('div', undefined, 'br-paper');
      const side = element('aside', undefined, 'br-models');
      const body = element('div', undefined, 'br-layout');
      body.append(panel, side);
      panel.append(task);
      wrap.append(warning, header, body);
      view.replaceChildren(wrap);
      const scene = root.BookScenes?.mount(panel,c);
      const illustration = !scene && root.BookFigures?.mount(c);
      if (scene) cleanup=()=>{ root.removeEventListener('storage',onChange); scene.destroy(); };
      if (illustration) {
        if (illustration.dataset.exact) task.after(illustration);
        else {
          const experiment=element('details',undefined,'br-experiment');
          experiment.open=root.matchMedia('(min-width:701px)').matches;
          experiment.append(element('summary','Исследовать модель'),illustration);
          side.append(experiment);
        }
      }
      const {prev, next, theory, practice} = neighbours(c);
      const directions = element('nav', undefined, 'br-move');
      directions.setAttribute('aria-label', 'По учебнику');
      if (prev) directions.append(action('← ' + title(prev), () => open(prev.id)));
      if (next) directions.append(action(title(next) + ' →', () => open(next.id), 'br-primary'));
      else directions.append(action('Выбрать другую тему →', home));
      if (theory && theory.id !== id && c.kind !== 'theory') {
        const name = theory.heading || theory.title;
        side.append(action('Вспомнить теорию · ' + name, () => open(theory.id), 'br-related'));
      }
      if (practice && practice.id !== id && c.kind === 'theory') {
        side.append(action('Применить в задаче → ' + (practice.heading || practice.title), () => open(practice.id), 'br-related'));
      }
      if (!side.childElementCount) body.classList.add('br-single');
      const relocate=()=>{
        const experiment=wrap.querySelector('.br-experiment');
        if(!experiment)return;
        if(root.matchMedia('(max-width:700px)').matches)task.after(experiment);
        else side.prepend(experiment);
      };
      if(side.querySelector('.br-experiment')){
        relocate();
        root.addEventListener('resize',relocate);
        cleanup=()=>{root.removeEventListener('storage',onChange);root.removeEventListener('resize',relocate);};
      }
      // A student may solve immediately. Looking at the method is a separate choice.
      const first = element('details', undefined, 'br-first');
      const summary = element('summary', 'С чего начать?');
      const choices = element('div', undefined, 'br-options');
      const advice = element('p', '', 'br-feedback');
      advice.setAttribute('role', 'status');
      first.append(summary, element('p', c.question), choices, advice);
      const good = action(c.good, () => choose(true));
      const bad = action(c.bad, () => choose(false));
      const parity = Array.from(id).reduce((a, x) => Math.imul(a ^ x.charCodeAt(0), 16777619), 2166136261);
      choices.append(...(parity & 1 ? [bad, good] : [good, bad]));
      function reflect() {
        good.classList.toggle('br-right', !!s.first);
        bad.classList.toggle('br-miss', !!s.miss && !s.first);
        advice.textContent = s.first ? 'Верно. Теперь продолжи решение своими словами.' : s.miss ? c.clue : '';
        summary.textContent = s.first ? 'Первый шаг выбран' : 'С чего начать?';
        good.disabled = bad.disabled = !!s.first;
      }
      function choose(ok) {
        if (ok) s.first = true;
        else s.miss = true;
        s.assisted = true;
        if (save()) reflect();
      }
      first.open = !!(s.miss || s.first);
      reflect();
      first.addEventListener('toggle', () => {
        if (first.open && !s.assisted && !conflict) { s.assisted = true; save(); }
      });
      const own = element('form', undefined, 'br-own');
      const label = element('label', target ? 'Твой ответ' + (target.unit ? ', ' + target.unit : '') :
        c.kind === 'main' ? 'Твоё решение' : 'Твой ответ и обоснование');
      label.htmlFor = 'br-answer';
      const field = element(target ? 'input' : 'textarea');
      field.id = label.htmlFor;
      field.autocomplete = 'off';
      field.placeholder = target ? 'Число, дробь или выражение' : 'Запиши ход мысли или реши в тетради';
      field.value = s.draft;
      if (target) field.maxLength = 180;
      else field.rows = 3;
      const reply = element('p', '', 'br-feedback');
      reply.setAttribute('role', 'status');
      field.addEventListener('input', () => {
        if (conflict) return;
        if (s.mark && s.mark !== 'review') { s.mark = ''; s.repeated = true; }
        s.draft = field.value;
        reply.textContent = '';
        save();
      });
      own.append(label, field);
      if (target) {
        const submit = element('button', 'Проверить ответ', 'br-primary');
        submit.type = 'submit';
        own.append(submit, element('small', 'Можно вводить √ или sqrt(...), π или pi. Единицы писать не обязательно.'));
      } else own.append(element('small', 'Сравни своё решение с разбором. Письменное обоснование ты проверяешь сам.'));
      own.append(reply);
      const saved=element('p','', 'br-saved');
      own.append(saved);
      if(storage && s.draft && !temporary.has(id))saved.textContent='Запись восстановлена на этом устройстве.';
      // A repeated equivalent answer gets a more concrete prompt. Only an
      // explicit request for another hint changes the assistance flag.
      function showSectionHint(issue, level) {
        const prompts = sectionHints[issue];
        reply.textContent = prompts[level];
        if (level < 2) reply.append(action(level ? 'Ещё подсказка' : 'Подсказка', () => {
          s.assisted = true;
          s.sectionHint = level + 1;
          if (save()) showSectionHint(issue, level + 1);
        }));
      }
      if (sectionArea && s.sectionIssue && !s.mark) {
        const restored = sectionAnswer(s.draft, target.value, math);
        if (restored.issue === s.sectionIssue) showSectionHint(restored.issue, s.sectionHint === 2 ? 2 : s.sectionHint === 1 ? 1 : 0);
      }
      own.addEventListener('submit', event => {
        event.preventDefault();
        if (!target || conflict) return;
        const check = sectionArea ? sectionAnswer(field.value, target.value, math) :
          math.classifyAnswer(field.value, [target.value, c.answer]);
        if (check.issue) {
          // A physically equivalent area only needs conversion to the requested notation.
          if (!check.equivalentArea) s.wrong = true;
          s.sectionHint = s.sectionIssue === check.issue ? (s.sectionHint === 2 ? 2 : 1) : 0;
          s.sectionIssue = check.issue;
          if (save()) showSectionHint(check.issue, s.sectionHint);
          return;
        }
        if (sectionArea && (check.status === 'correct' || check.status === 'wrong')) {
          delete s.sectionIssue;
          delete s.sectionHint;
        }
        if (check.status === 'correct') {
          s.mark = s.assisted || s.revealed || first.open ? 'help' : s.wrong || s.repeated ? 'retry' : 'solo';
          if (save()) reply.textContent = 'Верно! ' + marks[s.mark] + '. ' + (next ? 'Попробуй следующий номер.' : 'Можно выбрать другую тему.');
        } else if (check.status === 'wrong') {
          s.wrong = true;
          if (save()) {
            reply.textContent = 'Пока не сходится. ' + (s.revealed ? 'Сопоставь свои вычисления с открытыми шагами.' : 'Проверь первый шаг или открой подсказку.');
            reply.append(action('Подсказка', () => { first.open = true; s.miss = true; s.assisted = true; if (save()) {
              advice.textContent = c.clue;
              summary.focus();
            } }));
          }
        } else reply.textContent = check.message;
      });
      const steps = element('section', undefined, 'br-steps');
      const list = element('ol');
      const more = action('', () => {
        if (s.revealed <= c.steps.length) {
          s.revealed++;
          s.assisted = true;
          if (save()) { drawSteps(); (more.hidden ? finish : more).scrollIntoView({block: 'nearest'}); }
        }
      });
      const finish = element('div', undefined, 'br-finish');
      steps.append(list, more, finish);
      function assess(key) {
        s.mark = key;
        if (save()) drawSteps();
      }
      function drawSteps() {
        list.replaceChildren();
        scene?.step(s.revealed);
        illustration?.drawStep?.(s.revealed);
        for (const line of c.steps.slice(0, s.revealed)) list.append(maths('li', line));
        finish.replaceChildren();
        more.hidden = s.revealed > c.steps.length;
        more.textContent = !s.revealed ? 'Разобрать по шагам' : s.revealed === c.steps.length ? 'Сверить итог' : 'Следующий шаг';
        if (!more.hidden) return;
        finish.append(element('strong', c.kind === 'theory' ? 'Запомни' : 'Итог'), maths('p', answer));
        if (!target && s.mark !== 'self') finish.append(action('Решение совпало', () => assess('self')));
        if (s.mark !== 'review') finish.append(action('Повторить позже', () => assess('review')));
        if (s.mark) finish.append(element('p', marks[s.mark], 'br-mark'));
      }
      drawSteps();
      const reset = action('Новая попытка', () => {
        const confirm = action('Начать заново', () => {
          for (const key of Object.keys(s)) delete s[key];
          Object.assign(s, {draft: '', revealed: 0, repeated: true});
          if (save()) open(id);
        }, 'br-primary');
        const cancel = action('Отмена', () => box.replaceWith(reset));
        const box = element('div', undefined, 'br-reset');
        box.append(element('p', 'Очистить твою запись в этом номере и скрыть разбор?'), confirm, cancel);
        reset.replaceWith(box);
        cancel.focus();
      }, 'br-reset');
      panel.append(first, own, steps, reset);
      const extra = root.BookExtra?.mount(c, math);
      if (extra) panel.append(extra);
      wrap.append(directions);
      if (!storage || temporary.has(id)) persistentError();
      if (expected !== read(id)) lock();
      h1.focus({preventScroll: true});
      root.scrollTo(0, 0);
    }
    return {cards, show, close, outcome, mark, last};
  }
  const api = {create, unpack, title, numerical, element, action, link};
  root.BookReader = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
