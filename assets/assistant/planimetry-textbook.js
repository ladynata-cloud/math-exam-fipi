/* Атанасян, издание 2023. Навигация дополняет открытые карточки в браузере.
   Банк, порядок частей, проверка решений и хранение черновиков остаются у учебника. */
(function () {
  'use strict';
  if (window !== window.top || location.search || window.MathExamBookEdition ||
      !/^\/geometry-course\/textbook\/(?:index\.html)?$/.test(location.pathname)) return;
  const app = document.getElementById('textbook-app');
  if (!app || app.hasAttribute('data-book-path')) return;
  app.setAttribute('data-book-path', '');

  const prefix = 'atanasyan-7-9-';
  const exercise = (n, part = 1) => prefix + 'main-' + n + '-part-' + part;
  const theory = n => prefix + 'theory-' + n + '-part-1';
  const currentId = () => app.querySelector('.lesson-permalink')?.hash.slice(1);
  const el = (tag, text) => {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    return item;
  };
  function action(text, handler) {
    const item = el('button', text);
    item.type = 'button';
    item.addEventListener('click', handler);
    return item;
  }
  function link(text, href) {
    const a = el('a', text);
    a.href = href;
    return a;
  }
  function plain(e) {
    return !e.defaultPrevented && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
  }
  function focus(item, block = 'center') {
    if (!item?.isConnected) return;
    item.focus({preventScroll: true});
    item.scrollIntoView({block});
  }
  const css = el('style', [
    '#textbook-app .book-path{margin-top:1rem;display:grid;gap:.5rem;border-top:1px solid var(--line);padding-top:.85rem}',
    '#textbook-app .book-path>*{margin:0;min-width:0}',
    '#textbook-app .book-path small{color:#466451;line-height:1.45}',
    '#textbook-app .book-way{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center}',
    '#textbook-app .book-way a,#textbook-app .book-way button,#textbook-app .book-point{display:inline-flex;align-items:center;min-height:46px;padding:.45rem .65rem;max-width:100%;min-width:0;overflow-wrap:anywhere;border:1px solid #9db8a6;border-radius:.55rem;font-size:.95rem;line-height:1.35}',
    '#textbook-app .book-practice{display:block;border:1px solid #a4c7b5;padding:.8rem;border-radius:.7rem;background:#e8f5ed;overflow-wrap:anywhere;text-decoration:none}',
    '#textbook-app .book-practice strong{display:block;text-decoration:underline;text-underline-offset:.18em}',
    '#textbook-app .book-point{margin-bottom:.5rem;margin-right:.25rem;background:#eef6ef}',
    '#textbook-app .book-way a:hover,#textbook-app .book-practice:hover,#textbook-app .book-point:hover{background:#daede0}',
    '#textbook-app .book-figure{display:block;max-width:100%;width:17rem;height:auto;margin:auto}',
    '#textbook-app [data-square-proof] details{padding:.35rem .55rem}',
    '#textbook-app [data-square-proof] summary{font-weight:600}'
  ].join('\n'));
  document.head.append(css);

  // Only the current page needs the return address. The text of a search
  // never goes to localStorage, the URL, a request or an analytics event.
  const fields = ['catalog-search', 'catalog-kind', 'catalog-collection', 'catalog-chapter'];
  let entry, contents, pointTrip, main, lastHeader;
  const pager = '[data-catalog-ready] > nav';
  app.addEventListener('click', event => {
    if (!plain(event)) return;
    const source = event.target.closest('a[data-lesson],a[data-route-card]');
    if (!source) return;
    if (source.dataset.routeCard) {
      entry = {card: source.dataset.routeCard};
    } else {
      entry = {card: source.dataset.lesson, values: fields.map(id => document.getElementById(id).value),
        page: Number(main.querySelector(pager + ' > span')?.dataset.page) || 1};
    }
  }, true);

  // The math renderer otherwise reads the page counter as a fraction.
  function labelPages(results) {
    for (const counter of results.querySelectorAll('nav[aria-label="Страницы списка"] > span')) {
      const fraction = counter.querySelector('.stereo-fraction');
      const pair = fraction
        ? [fraction.querySelector('.stereo-numerator')?.textContent, fraction.querySelector('.stereo-denominator')?.textContent]
        : counter.textContent.trim().split(/\s*\/\s*/);
      if (pair.length!==2 || !pair.every(n=>/^[1-9]\d*$/.test(n))) continue;
      counter.dataset.page = pair[0];
      counter.textContent = pair.join(' из ');
      counter.setAttribute('aria-label', 'Страница '+counter.textContent);
    }
  }
  function rememberDirectory() {
    const results=main.querySelector('.catalog-results');
    if (results && !results.hasAttribute('data-page-labels')) {
      results.dataset.pageLabels='';
      labelPages(results);
      new MutationObserver(()=>labelPages(results)).observe(results,{childList:true});
    }
    const directory = main.querySelector('[data-grade-routes]');
    if (directory && directory !== contents) contents = directory;
    if (!entry || !main.querySelector('#catalog-search')) return;
    const previous = entry;
    entry = null;
    let target;
    if (previous.values) {
      const inputs = fields.map(id => document.getElementById(id));
      inputs.forEach((field, i) => {field.value = previous.values[i];});
      inputs[0].dispatchEvent(new Event('input', {bubbles: true}));
      for (let page = 1; page < previous.page; page++) {
        const next = main.querySelector(pager + ' > button:last-child');
        if (!next || next.disabled) break;
        next.click();
      }
      target = main.querySelector('[data-lesson="' + previous.card + '"]') || inputs[0];
    } else {
      target = directory?.querySelector('[data-route-card="' + previous.card + '"]');
      for (let p = target?.parentElement; p && p !== directory; p = p.parentElement) {
        if (p.tagName === 'DETAILS') p.open = true;
      }
    }
    focus(target || main.querySelector('#catalog-search'));
  }

  // The app replaces <main>'s children and uses replaceState on every card.
  // Follow its own published links, never infer the next exercise by adding 1.
  function jump(label, id, onOpen) {
    const a = link(label, '#' + id);
    a.addEventListener('click', event => {
      if (!plain(event)) return;
      event.preventDefault();
      if (!window.textbookApp.open(id)) return;
      if (onOpen) onOpen();
      const title = main.querySelector('h1');
      title.tabIndex = -1;
      title.focus({preventScroll:true});
      main.scrollIntoView({block:'start'});
    });
    return a;
  }
  const practice = new Map([
    [exercise(651), ['podobie', 'От площадей к сторонам', 'Сравни треугольники на новом чертеже и объясни выбор отношения.']],
    [exercise(847), ['podobie-sam', 'Другой чертёж', 'Проверь, получится ли распознать подобие без разбора.']],
    [exercise(862), ['podobie-krug', 'Задача на окружность', 'Перенеси свой способ рассуждения на новую фигуру.']]
  ]);
  for (const part of [1, 2, 3]) {
    practice.set(exercise(659, part), ['podobie', 'Трапеция и площади', 'Используй соответствие вершин в задаче с другими данными.']);
  }
  function navigation(id) {
    const nav = el('nav');
    nav.className = 'book-path';
    nav.setAttribute('aria-label', 'Продолжение по учебнику');
    const row = el('div');
    row.className = 'book-way';
    const anchor = contents?.querySelector('[data-route-card="' + id + '"]');
    const chapter = anchor?.closest('[data-route-paragraph]') || anchor?.parentElement;
    const siblings = chapter ? [...chapter.querySelectorAll('[data-route-card]')] : [];
    const choices = siblings.map(a => [a.dataset.routeCard, a.textContent.trim()]);
    // A direct permalink can open a task before its directory is attached.
    if (!anchor && /^atanasyan-7-9-main-659-part-[123]$/.test(id)) {
      ['а','б','в'].forEach((part, index) => choices.push([exercise(659, index + 1), '№659 ' + part]));
    }
    const position = choices.findIndex(([card]) => card === id);
    const paragraph = chapter?.querySelector(':scope > summary');
    if (paragraph) nav.append(el('small', paragraph.textContent));
    if (position > 0) row.append(jump('← ' + choices[position - 1][1], choices[position - 1][0]));
    if (position >= 0 && position + 1 < choices.length) {
      row.append(jump(choices[position + 1][1] + ' →', choices[position + 1][0]));
    }
    row.append(action('Показать в оглавлении', () => {
      if (main.querySelector('.textbook-lesson-header > button')?.disabled) return;
      entry = {card: id};
      window.textbookApp.home();
    }));
    nav.append(row);
    if (practice.has(id)) {
      const [route, title, task] = practice.get(id);
      const a = link('', '/geometry-course/#' + route);
      a.className = 'book-practice';
      a.append(el('strong', title + ' →'), el('small', task));
      nav.append(a);
    }
    main.querySelector('.textbook-help').append(nav);
  }

  // The packaged step stores only the first authored theory reference.
  // For composite steps use the exact point already available in this
  // exercise's own "Вспомнить" list, with the native dialog and its history.
  const numberOf = button => Number(button?.textContent.match(/к\s+пункту\s*(\d+)/iu)?.[1]);
  function fromList(point, button) {
    const proxy = action(button.textContent, () => {
      if (button.disabled) return;
      button.click();
      if (!app.querySelector('dialog.theory-dialog')) return;
      const close = new MutationObserver(() => {
        if (app.querySelector('dialog.theory-dialog')) return;
        close.disconnect();
        if (proxy.isConnected) proxy.focus({preventScroll: true});
      });
      close.observe(app, {childList: true});
    });
    proxy.dataset.bookTheory = String(point);
    proxy.className = 'book-point';
    return proxy;
  }

  // Some supplements (e.g. 847) do not list the required point at all.
  // Open the actual point and take the reader back to the precise explanation.
  function pointLink(from, point, label) {
    const to = theory(point);
    const a = jump(label, to, () => {pointTrip = {from, to, point};});
    a.dataset.bookTheory = String(point);
    a.className = 'book-point';
    return a;
  }
  function returnToStep(header, id) {
    if (!pointTrip) return;
    const {from, to, point} = pointTrip;
    if (id === to) {
      const n = from.slice(prefix.length).split('-')[1];
      const a = jump('← К задаче №' + n, from);
      a.className = 'book-point';
      a.dataset.bookResume = '';
      header.prepend(a);
      return;
    }
    pointTrip = null;
    if (id !== from) return;
    const source = main.querySelector('[data-book-theory="' + point + '"]');
    for (let p = source?.parentElement; p && p !== main; p = p.parentElement) {
      if (p.tagName === 'DETAILS') p.open = true;
    }
    focus(source);
  }

  function addReasons(id, steps) {
    const number = Number(id.match(/^atanasyan-7-9-main-(\d+)-part-\d+$/)?.[1]);
    if (!(number >= 541 && number <= 736) && number !== 846 && number !== 847) return;
    const available = new Map([...main.querySelectorAll('[data-help="recall-theory"] button')].map(b => [numberOf(b), b]));
    const rules = [
      [/первый признак подобия|подобие по двум углам/iu, 66],
      [/второй признак подобия/iu, 67],
      [/третий признак подобия/iu, 68],
      [/площадей подобных треугольников/iu, 65],
      [/площад[ьи] (прямоугольного )?треугольника|площадей прямоугольных треугольников/iu, 58],
      [/площад[ьи] трапеции/iu, 59]
    ];
    for (const step of steps.children) {
      const detail = step.querySelector('details > details');
      if (!detail || detail.hasAttribute('data-book-checked')) continue;
      detail.dataset.bookChecked = '';
      const original = detail.querySelector('button');
      const reason = detail.querySelector('p')?.textContent || '';
      let point = rules.find(([match]) => match.test(reason))?.[1];
      const first = step.dataset.step === 'step-1';
      if (number === 846 && first) point = 59;
      if (number === 847 && first) point = 65;
      if (!point || numberOf(original) === point) continue;
      let extra;
      if (available.has(point)) {
        extra = fromList(point, available.get(point));
      } else if (number === 847 && point === 65) {
        extra = pointLink(id, point, 'П. 65 · Отношение площадей подобных треугольников');
      }
      if (!extra) continue;
      if (original) {
        original.before(extra);
        // Keep the other basis (e.g. vertical angles in 659) accessible.
        if ((number === 658 || number === 659) && first) original.before(el('p', 'Почему углы в точке пересечения равны?'));
        if (number === 846 && first) original.before(el('p', 'Как вычислили площади ABC и ABD?'));
        if (number === 847 && first) original.before(el('p', 'Почему BOC и DOA подобны?'));
      } else detail.append(extra);
      if (number === 847 && first) {
        extra.before(el('p', 'Поскольку AD и BC положительны, из k² = S₂/S₁ берём положительный корень.'));
      }
    }
  }

  function svg(tag, attrs, label) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (label) node.textContent = label;
    return node;
  }

  // In 847 the extra numeric question is a different trapezoid. At scale
  // 21 px per unit the bases measure 4 and 10; the heights from O are 2 and 5.
  function newTrapezoid(steps) {
    const form = steps.querySelector('[data-step="step-3"] form');
    if (!form || form.querySelector('.book-figure')) return;
    const picture = svg('svg', {class:'book-figure', role:'img', viewBox:'0 0 260 208',
      'aria-label': 'Другая трапеция. Площадь BOC равна 4, площадь AOD равна 25.'});
    picture.append(svg('polygon', {points:'129,177 159,135 213,177', fill:'#d4eee5'}),
      svg('polygon', {points:'24,30 159,135 234,30', fill:'#ffedd0'}),
      svg('path', {d:'M24 30 L129 177 H213 L234 30 Z M24 30 L213 177 M129 177 L234 30',
        fill:'none', stroke:'#183c36', 'stroke-width':2}));
    const labels = {A:[16,21], B:[120,197], C:[222,197], D:[241,21], O:[139,143], 4:[168,166], 25:[140,77]};
    for (const [name, [x,y]] of Object.entries(labels)) {
      picture.append(svg('text', {x,y,'text-anchor':'middle','font-size':20,fill:'#183c36'}, name));
    }
    form.querySelector('label').after(picture);
  }

  // №864. Keep the proportions of the book's 3:2 sample. Only the parts
  // needed for the new argument appear, after the corresponding question.
  function figure(heights) {
    const picture = svg('svg', {class:'book-figure', role:'img', viewBox:'0 0 260 248',
      'aria-label': heights ? 'Высоты OP и OQ опущены на прямые AC и BC. Точка Q лежит за B.' :
        'Прямые углы ACB и AOB опираются на диаметр AB.'});
    const line = (d, stroke, attrs = {}) =>
      svg('path', {d, fill:'none', stroke, 'stroke-width':2, ...attrs});
    const ink = '#183c36', green = '#097157', accent = '#994422';
    const names = {A:[235,193], B:[20,70], C:[23,194], O:[198,23]};
    if (heights) {
      picture.append(line('M38 184 L218 184 L188 34 Z', 'none', {fill:'#ffedd0'}),
        line('M38 184 L38 64 L188 34 Z', 'none', {fill:'#d4eee5'}),
        line('M38 184 L188 34', green),
        line('M38 64 V34 H188 V184', accent, {'stroke-dasharray':'5 3'}),
        line('M38 44 H48 V34 M178 184 V174 H188', accent));
      names.P = [188,208];
      names.Q = [20,39];
    } else {
      picture.append(svg('circle', {cx:128,cy:124,r:Math.hypot(90,60),fill:'none',stroke:green,'stroke-width':2}),
        line('M38 64 L218 184', green), line('M38 184 L188 34', green));
    }
    picture.append(line('M38 184 H218 L188 34 L38 64 Z', ink),
      line('M38 174 H48 V184 M178 36 L180 46 L190 44', ink));
    for (const [name, [x,y]] of Object.entries(names)) {
      picture.append(svg('text', {x,y,'text-anchor':'middle','font-size':20,fill:ink}, name));
    }
    return picture;
  }
  function secondProof(id) {
    const help = main.querySelector('[data-main-help] > div');
    const proof = el('details');
    proof.dataset.squareProof = '';
    proof.append(el('summary', 'Второй способ без координат'),
      el('p', 'Соедини O с A и B. Какие два прямых угла опираются на AB?'));
    const angles = el('details');
    angles.append(el('summary', 'Проверить углы'), figure(false),
      el('p', 'OA и OB лежат на диагоналях квадрата. Поэтому ∠AOB = ∠ACB = 90°. Точки O и C лежат по разные стороны AB на окружности с диаметром AB.'),
      el('p', 'Точки C и B видят одну и ту же дугу AO. Значит, ∠ACO = ∠ABO = 45°. Так же ∠BCO = ∠BAO = 45°. Луч CO делит угол C пополам.'),
      pointLink(id, 80, 'П. 80 · Теорема о вписанном угле'));
    const area = el('details');
    area.append(el('summary', 'Как дважды сосчитать площадь ACBO?'),
      el('p', 'Проведи из O перпендикуляры к прямым AC и BC. Биссектриса даёт OP = OQ. Обозначь это расстояние через d.'),
      figure(true),
      el('p', 'Пусть AC = x и BC = y. Диагональ CO даёт два треугольника с высотой d. Их суммарная площадь равна (x + y)d/2.'),
      el('p', 'По диагонали AB получим xy/2 и четверть площади квадрата, то есть AB²/4. По теореме Пифагора сумма равна (x + y)²/4.'),
      pointLink(id, 58, 'П. 58 · Площадь треугольника'));
    const finish = el('details');
    finish.append(el('summary', 'Сверить последний переход'),
      el('p', 'Так как x + y = a > 0, из ad/2 = a²/4 получаем d = a/2. В прямоугольном треугольнике CPO оба катета равны d. Значит, CO = d√2 = a/√2.'));
    proof.append(angles, area, finish);
    help.querySelector('[data-help="compare-result"]')?.before(proof);
  }

  let stepObserver;
  function followLesson() {
    const header = main.querySelector('.textbook-lesson-header');
    if (!header) {
      lastHeader = null;
      stepObserver?.disconnect();
      pointTrip = null;
      // grade-routes reattaches the same disclosure tree on return.
      queueMicrotask(rememberDirectory);
      return;
    }
    if (lastHeader === header) return;
    lastHeader = header;
    stepObserver?.disconnect();
    const id = currentId();
    if (!id?.startsWith(prefix)) return;
    navigation(id);
    if (id === exercise(864)) secondProof(id);
    const steps = main.querySelector('[data-steps]');
    if (steps) {
      const update = () => {
        addReasons(id, steps);
        if (id === exercise(847)) newTrapezoid(steps);
      };
      update();
      stepObserver = new MutationObserver(update);
      stepObserver.observe(steps, {childList:true});
    }
    returnToStep(header, id);
  }
  function start() {
    if (main || !window.textbookApp) return;
    main = app.querySelector('main');
    if (!main) return;
    new MutationObserver(followLesson).observe(main, {childList:true});
    followLesson();
  }
  const waiting = new MutationObserver(() => {
    start();
    if (main) waiting.disconnect();
  });
  start();
  if (!main) waiting.observe(app, {childList:true});
})();
