// Load in <head> before the first paint. Only explicitly supported lesson pages
// participate. No session IDs, drafts or messages belong in a classroom URL.
(() => {
  'use strict';
  if (window.MathExamClassroom) return;
  const root = document.documentElement;
  const query = new URLSearchParams(location.search);
  const file = location.protocol === 'file:';
  const base = file ? document.querySelector('link[rel="canonical"]')?.href : location.href;
  if (!base || window.self !== window.top) return;
  const path = new URL(base).pathname;
  const projector = query.get('mode') === 'projector' || query.get('projector') === '1';
  const explicit = projector || query.get('mode') === 'class' ||
    ['wl','class','student','clean','embed'].some(key => query.get(key) === '1');
  const legacy = query.get('wl') === '1' && !['class','projector'].includes(query.get('mode'));
  const isTeacher = path.startsWith('/pedagogam/');
  const noHints = query.get('hints') === '0';
  const qrSource = new URL('../learning/qr.js', document.currentScript?.src || new URL('/shared/classroom-mode.js',base)).href;
  let active = explicit;
  // Preserve a same-tab lesson through redirects, never on a fresh visit from
  // search or in the teacher's own window. Direct links also work without storage.
  try {
    const ref = document.referrer && new URL(document.referrer);
    if (!isTeacher && !query.has('mode') && !query.has('wl') && !query.has('teacher') && ref &&
        ref.origin === location.origin && ref.searchParams.get('wl') === '1' &&
        sessionStorage.getItem('mathexam_view_mode') === 'class') active = true;
    if (active) sessionStorage.setItem('mathexam_view_mode', 'class');
    else sessionStorage.removeItem('mathexam_view_mode');
  } catch { /* The parameter alone is sufficient. */ }
  if (active) {
    root.dataset.viewMode = 'class';
    root.dataset.hints = noHints ? 'off' : 'on';
    if (projector) root.dataset.projector = 'on';
  }

  const checks = ['/trainers/oge-basics/negative-add-subtract.html', '/ege-profil/trainers/part2-recon.html'];
  const settings = ['set','level','pairs','seed','v','timer','count','scene','task','trap','track','pair','edition','probe',
    'work','later','method','phase','view','exam','number','lesson','step','skill','variant','grade'];
  function shareUrl(button, target) {
    const source = new URL(button?.dataset.classShare || target || (file ? base : location.href), base);
    if (file && !button?.dataset.classShare) {
      source.search = location.search;
      source.hash = location.hash;
    }
    const url = new URL(source.pathname, base);
    // Keep the pre-existing course router's wl links. New classroom links use mode.
    if (!target && button && path.startsWith('/ege-profil/')) url.searchParams.set('wl','1');
    else url.searchParams.set('mode','class');
    const code = source.searchParams.get('c');
    if (source.pathname === '/school-discovery/class-set.html' && /^1[qs][01][0-9a-z][a-o]{3,5}$/.test(code)) {
      url.searchParams.set('c',code);
    }
    for (const key of settings) {
      const value = source.searchParams.get(key);
      if (value && /^[a-zA-Z0-9._,-]{1,64}$/.test(value)) url.searchParams.set(key, value);
    }
    if (source.pathname.startsWith('/trainers/vilenkin6-percent/') && source.searchParams.get('lesson') === 'chocolate') {
      url.searchParams.set('lesson', 'chocolate');
      if (source.searchParams.get('all') === '1') url.searchParams.set('all', '1');
    }
    if (source.searchParams.get('mode') === 'week-check' || source.searchParams.get('week') === '1') {
      url.searchParams.set('week','1');
    }
    if (source.searchParams.get('hints') === '0' || noHints) url.searchParams.set('hints','0');
    if (/^#(?:p1[3-9]-[ab]|lesson\/(?:1[3-9]|[0-9])\/(?:try|steps|solve|again|quick|pair-a|pair-b|bridge)|(?:lab|repeat|beyond)\/\d{1,3}|review\/\d{1,2}\/\d{1,2}|19a|v=1&route=[a-z-]+(?:(?:%2[cC]|,)[a-z-]+)*)$/.test(source.hash)) {
      url.hash = source.hash;
    }
    if (/^#(?:step-(?:10|[1-9])|number-\d{1,2}|fipi\/2027\/\d{1,2}|exam|calm|course-catalog|[a-z-]+(?:\/[a-z-]+)?)$/.test(source.hash)) url.hash = source.hash;
    if (/^#(?:teacher|answers?|keys?|editor|solution)(?:\/|$)/i.test(url.hash)) url.hash = '';
    return url;
  }
  window.MathExamClassroom = Object.freeze({active,projector,shareUrl});

  let encoder;
  async function draw(target, text) {
    target.dataset.link = text;
    try {
      if (!window.QR && !encoder) encoder = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = qrSource;
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      await encoder;
      if (target.dataset.link !== text) return;
      target.innerHTML = window.QR.svg(window.QR.encode(text), {label:'QR-код задания'});
    } catch {
      target.textContent = 'QR-код недоступен. ' + (projector ? text : 'Скопируйте ссылку ниже.');
    }
  }

  function show(button) {
    const url = shareUrl(button);
    const dialog = document.createElement('dialog');
    dialog.className = 'mx-issue';
    dialog.setAttribute('aria-labelledby','mx-issue-title');
    dialog.setAttribute('data-nosnippet','');
    dialog.innerHTML = `
      <form method="dialog"><strong id="mx-issue-title">Выдать классу</strong><button autofocus>Закрыть</button></form>
      <p class="mx-topic"></p>
      <div class="mx-issue-body">
        <div class="mx-code"></div>
        <div class="mx-options">
          <p>Ученик откроет задание без меню сайта и записи на занятия. Попросите показать результат на экране.</p>
          <label><input type="checkbox"> Без подсказок</label>
          <button type="button" class="mx-expand" aria-pressed="false">Увеличить QR-код</button>
          <a class="mx-download" download="MathExam-QR.svg" hidden>Скачать QR-код · SVG</a>
          <a class="mx-project" target="_blank" rel="noopener noreferrer">На проектор →</a>
        </div>
      </div>
      <input type="text" readonly aria-label="Чистая ссылка на задание">
      <div class="mx-send"><button type="button">Скопировать ссылку</button>
      <a target="_blank" rel="noopener noreferrer">Глазами ученика →</a></div>
      <div role="status"></div>`;
    const find = css => dialog.querySelector(css);
    find('.mx-topic').textContent = button.dataset.classTitle || document.querySelector('h1')?.innerText || document.title;
    const check = find('[type=checkbox]');
    check.parentElement.hidden = !(checks.includes(url.pathname) ||
      (url.pathname === path && document.body.hasAttribute('data-class-check')));
    const field = find('[readonly]');
    const status = find('[role=status]');
    const download = find('.mx-download');
    function update() {
      if (check.checked) url.searchParams.set('hints','0');
      else url.searchParams.delete('hints');
      field.value = find('.mx-send a').href = url.href;
      const screen = new URL(url);
      screen.searchParams.delete('wl');
      screen.searchParams.set('mode','projector');
      find('.mx-project').href = screen.href;
      status.textContent = '';
      download.hidden = true;
      const text = url.href;
      draw(find('.mx-code'), text).then(() => {
        const svg = find('.mx-code svg');
        if (!svg || text !== url.href) return;
        download.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
        download.hidden = false;
      });
    }
    check.onchange = update;
    find('.mx-send button').onclick = async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        status.textContent = 'Ссылка скопирована. Можно вставить её в дневник.';
      } catch {
        field.focus();
        field.select();
        status.textContent = 'Ссылка выделена. Скопируйте её вручную.';
      }
    };
    const zoom = find('.mx-expand');
    zoom.onclick = () => {
      const large = dialog.classList.toggle('mx-big');
      zoom.setAttribute('aria-pressed', String(large));
      zoom.textContent = large ? 'Уменьшить QR-код' : 'Увеличить QR-код';
      dialog.scrollTop = 0;
    };
    dialog.onclose = () => { dialog.remove(); button.focus({preventScroll:true}); };
    document.body.append(dialog);
    update();
    dialog.showModal();
  }

  // Keep the student within pages that implement this mode. The original
  // fragment and the exercise's own parameters remain available to its router.
  function lesson(u) {
    return u.origin === location.origin && (
      u.pathname === path ||
      /^\/school-discovery\/(?:labs|atlas)\//.test(u.pathname) ||
      /^\/school-discovery\/(?:class-set|grid-area|percent-check|riddles-practice)\.html$/.test(u.pathname) ||
      /^\/exam-lab\/(?:[a-z0-9-]+\/)*(?:[a-z0-9-]+\.html)?$/.test(u.pathname) ||
      /^\/docs\/(?:tasks\/)?exam-lab\/(?:[a-z0-9-]+\.html|worksheets\/profile19-coins\/(?:index\.html)?)$/.test(u.pathname) ||
      /^\/ege-profil\/masterskaya\/(?:index\.html)?$/.test(u.pathname) ||
      /^\/trainers\/vilenkin6-(?:percent|proportion)\/(?:index\.html)?$/.test(u.pathname) ||
      /^\/ege-profil\/(?:index\.html|(?:start|part-two|azbuka-metodov)\/(?:index\.html)?|trainers\/(?:part2-recon|contrast-pairs|parameters-visual-start|geometry-bridges|expert-eye)\.html)?$/.test(u.pathname) ||
      /^\/likbez\/(?:index\.html|oge\.html|rentgen-scheta\.html)?$/.test(u.pathname) ||
      /^\/trainers\/oge-1-5-trainers\/(?:practice-1-5-[a-z0-9-]+|percent-table-trainer)\.html$/.test(u.pathname) ||
      /^\/trainers\/(?:delenie-ugolkom|umnozhenie-stolbikom|obyknovennye-drobi|otricatelnye-chisla|tablica-umnozheniya)-trainer\.html$/.test(u.pathname) ||
      checks.includes(u.pathname)
    );
  }

  function adapt(a) {
    const raw = a.getAttribute('href');
    if (a.closest('.mx-issue, .mx-projection')) return;
    if (!raw || raw[0] === '#') {
      a.removeAttribute('data-class-out');
      return;
    }
    let u;
    try { u = new URL(a.href); } catch { return; }
    const plots = '/trainers/oge-1-5-trainers/';
    if (u.pathname === plots || u.pathname === plots + 'index.html') u.pathname = plots + 'practice-1-5-map.html';
    const allowed = lesson(u);
    a.toggleAttribute('data-class-out', !allowed);
    if (!allowed || file) return;
    if (u.pathname !== '/school-discovery/class-set.html') u.searchParams.delete('c');
    if (legacy || (u.searchParams.has('mode') && !['class','projector'].includes(u.searchParams.get('mode')))) {
      u.searchParams.set('wl','1');
      if (projector) u.searchParams.set('projector','1');
    } else u.searchParams.set('mode',projector?'projector':'class');
    if (noHints) u.searchParams.set('hints','0');
    if (u.href !== a.href) a.href = u.href;
  }
  // A page may supply live task text via MathExamProjection(). For older
  // interactive trainers the final panel is an independent verification,
  // never a made-up numerical answer for a randomly generated example.
  const prompts = [
    [/decimal-(?:add|subtract)|desyatichnye/, 'Какие цифры отвечают за десятые и за сотые?', 'Запиши запятые друг под другом. Для проверки суммы вычти одно слагаемое, а для проверки разности прибавь вычитаемое.'],
    [/decimal-divisor/, 'Как сделать делитель целым и сохранить частное?', 'Умножь делимое и делитель на одну и ту же степень десяти. Умножь полученное частное на исходный делитель.'],
    [/division|delenie|decimal-division/, 'Может ли в этом разряде частного появиться ноль?', 'Умножь частное на делитель, прибавь остаток. Должно получиться делимое, а остаток меньше делителя.'],
    [/multiplication|umnozhenie|tablica/, 'Сколько единиц в каждой группе и сколько таких групп?', 'Разложи один множитель на сумму удобных чисел. Сложи частичные произведения и сравни с результатом.'],
    [/fraction|drobi/, 'Что здесь целое? Равны ли части, которые мы считаем?', 'Сверь размер каждой доли и число долей. Для двух равных дробей произведения числителей на противоположные знаменатели совпадают.'],
    [/percent|procent|proportion/, 'Какую величину принимаем за 100% именно на этом шаге?', 'Раздели часть на соответствующее целое и умножь на 100. При последовательных изменениях проверь, от какой величины считали каждый процент.'],
    [/negative|otricatelnye/, 'Из какой точки начинаем движение и в какую сторону идём?', 'Замени вычитание прибавлением противоположного числа. Пройди по оси в обратном направлении и сверь начальную точку.'],
    [/order-of-operations/, 'Какое действие первое? Что здесь меняют скобки?', 'Сначала проверь действия в скобках. Умножение и деление выполняй слева направо, затем так же сложение и вычитание.'],
    [/grade6-nod/, 'Какие простые множители встречаются в обоих числах?', 'Возьми общие простые множители с меньшими показателями. Оба исходных числа делятся на полученное число без остатка.'],
    [/grade6-nok/, 'Какие множители нужны, чтобы результат делился на оба числа?', 'Возьми все простые множители с наибольшими показателями и проверь делимость результата на оба числа.'],
    [/inequalit/, 'Входит ли граничная точка в ответ? Когда меняется знак неравенства?', 'Проверь по одной точке каждого промежутка в исходном неравенстве. Границы проверь отдельно с учётом области определения.'],
    [/equation|like-terms|formuly/, 'Что сделали с обеими частями равенства? Какие слагаемые можно объединить?', 'Подставь найденное значение в исходную запись. Сравни обе части. Для тождества обоснуй преобразование раскрытием скобок.'],
    [/roots|pythagoras/, 'Может ли арифметический корень быть отрицательным?', 'Проверь, что корень неотрицателен. Возведи его в квадрат и сравни с подкоренным выражением.'],
    [/units-area|area|apartments|land-plots|paper-sheets/, 'Считаем длину границы или число квадратов внутри?', 'Для площади переведи обе длины в одну единицу и проверь размерность произведения. При увеличении всех длин вдвое площадь вырастет в четыре раза.'],
    [/units-length|roads|routes|river|motion/, 'В одних ли единицах даны расстояние, время и скорость?', 'Сверь единицы для каждого участка. Произведение времени движения на скорость должно дать расстояние.'],
    [/external-angle/, 'Какой из внутренних углов смежный с внешним?', 'Внешний угол равен сумме двух несмежных с ним внутренних углов. В сумме со смежным он даёт 180°.'],
    [/work-rate/, 'Какую часть всей работы выполняют за единицу времени?', 'Умножь производительность каждого участника на его время работы. В сумме должна получиться вся работа.'],
    [/upakovki|stoves|tariffs/, 'За какую единицу указана цена? Когда нужно округлить количество вверх?', 'Сравни полные затраты по каждому подходящему варианту. Учти постоянные платежи один раз, а количество неделимых покупок округляй вверх.'],
    [/tires/, 'В каких единицах указаны ширина профиля и диаметр диска?', 'Переведи дюймы в миллиметры. К диаметру диска прибавь две высоты профиля и сверь единицу ответа.'],
    [/oge-1-5/, 'Какую величину нужно найти? Отметь нужные данные в тексте и на схеме.', 'Сопоставь каждый объект с обозначением на схеме. Проверь масштаб, порядок записи и единицу ответа по последней строке условия.'],
    [/recon|exam-lab/, 'Какое ограничение из условия повлияет на выбор первого шага?', 'Обоснуй ключевой переход. Проверь ограничения, граничные случаи и то, все ли пункты вопроса разобраны.']
  ];
  // The established arithmetic engine exposes the current task, including
  // the worked check. Read only its authored text, never a pupil's answer.
  function arithmeticTask() {
    if (!path.startsWith('/trainers/oge-basics/')) return;
    const engine = window.__trainerDebug;
    if (typeof engine?.state !== 'function') return;
    const state = engine.state();
    const card = state?.route === 'check' ? state.check?.tasks?.[state.check.i] :
      state?.route === 'practice' ? state.current : null;
    if (!card || typeof card.solution !== 'string') return;
    const plain = document.createElement('template');
    plain.innerHTML = card.solution;
    return {answer:plain.content.textContent};
  }
  // Separate opt-in paper task. A generator seed can reproduce this card,
  // never an unrelated random practice attempt already in progress.
  const canAssign = !file && /^\/trainers\/oge-basics\/(?:order-of-operations|decimal-add-subtract|fraction-meaning|fraction-common-denominator|negative-add-subtract|units-area|units-length-time|multiplication-division\/(?:multiplication-meaning|multiplication-pythagoras-table|tabular-division|column-multiplication-(?:one|two)-digit|division-with-remainder|long-division-(?:quotient-digit|zero-in-quotient)|decimal-division-natural|decimal-divisor-shift)|percentages\/(?:percent-(?:meaning|of-number-and-whole|change|choose-question|final-checkpoint)|proportion))\.html$/.test(path);
  let example;
  async function assign(title,button) {
    const sheet = document.getElementById('mx-notebook') || document.createElement('section');
    sheet.id = 'mx-notebook';
    sheet.setAttribute('aria-live','polite');
    sheet.textContent = 'Открываем пример…';
    if (!sheet.isConnected) document.body.append(sheet);
    root.dataset.notebook = 'on';
    if (button) button.disabled = true;
    example = null;
    try {
      const {render} = await import('./classroom-notebook.js');
      example = render(sheet, path, projector ? null : query.get('seed') || '');
      title.textContent = example.title;
      if (button) button.textContent = 'Другой пример';
      window.scrollTo(0,0);
    } catch {
      sheet.textContent = 'Не удалось открыть этот пример. Проверьте ссылку и обновите страницу.';
    } finally {
      if (button) button.disabled = false;
    }
  }
  function currentTask() {
    const item = example || window.MathExamProjection?.() || arithmeticTask() || {};
    const checks = prompts.find(([pattern]) => pattern.test(path));
    return {
      title: item.title || document.title.split(/ [|·—] /)[0],
      question: item.question || checks?.[1] || 'Что дано и что нужно найти? Обоснуй первое действие.',
      answer: item.answer || checks?.[2] || 'Сопоставь результат с каждым условием. Проверь его обратным действием или вторым способом и объясни расхождения.',
      url: shareUrl(null,item.url || location.href).href
    };
  }

  function projectQR(button) {
    const task = currentTask();
    const dialog = document.createElement('dialog');
    dialog.className = 'mx-issue mx-qr-screen';
    dialog.setAttribute('aria-labelledby','mx-qr-label');
    dialog.setAttribute('data-nosnippet','');
    dialog.innerHTML = `
      <div class="mx-send"><strong id="mx-qr-label"></strong><button type="button" autofocus>Закрыть</button></div>
      <div class="mx-code"></div>
      <div class="mx-send"><button type="button" class="mx-diary">Скопировать текст и ссылку для ЭЖД</button>
        <button type="button" class="mx-print" disabled>Печать QR</button></div>
      <p role="status"></p>
      <textarea readonly hidden rows="5" aria-label="Текст для дневника"></textarea>
      <p class="mx-qr-link"></p>`;
    const find = selector => dialog.querySelector(selector);
    find('#mx-qr-label').textContent = task.title;
    if (!example && canAssign) {
      const notice = document.createElement('p');
      notice.textContent = 'Откроется тренажёр. Числа могут измениться. Для одинакового задания выберите «Общий пример».';
      find('.mx-code').before(notice);
    }
    find('.mx-qr-link').textContent = task.url;
    const text = task.title + '\n' + task.url + '\nЗапиши в тетради первый шаг и ответь на вопрос. ' + task.question;
    const fallback = find('textarea');
    fallback.value = text;
    find('.mx-diary').onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        find('[role=status]').textContent = 'Текст и ссылка скопированы.';
      } catch {
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
        find('[role=status]').textContent = 'Текст выделен. Скопируйте его вручную.';
      }
    };
    find('.mx-print').onclick = () => window.print();
    find('[autofocus]').onclick = () => dialog.close();
    dialog.onclose = () => { dialog.remove(); button.focus({preventScroll:true}); };
    document.body.append(dialog);
    dialog.showModal();
    draw(find('.mx-code'),task.url).then(() => {
      find('.mx-print').disabled = !find('.mx-code svg');
    });
  }

  function present(title) {
    const panel = document.createElement('section');
    panel.className = 'mx-projection mx-projector-panel';
    panel.setAttribute('data-nosnippet','');
    panel.setAttribute('aria-label','Управление показом');
    panel.innerHTML = `
      <div id="mx-stage" role="status" hidden></div>
      <div class="mx-buttons">
        <button type="button" data-mx="start" aria-pressed="true">1 · Условие на экране</button>
        <button type="button" data-mx="timer" aria-pressed="false">Старт · 00:00</button>
        <button type="button" data-mx="question" aria-controls="mx-stage" aria-pressed="false">2 · Сверить первый шаг</button>
        <button type="button" data-mx="answer" aria-controls="mx-stage" aria-pressed="false">3 · Показать проверку / ответ</button>
        <button type="button" data-mx="qr" aria-haspopup="dialog">1 крупный QR на весь экран</button>
      </div>`;
    document.body.append(panel);
    // Several trainers focus the first answer automatically. On desktop
    // the presenter controls must remain available even after autofocus.
    document.addEventListener('focusin', event => {
      if (event.target.matches('input,textarea,select') && !event.target.closest('dialog')) {
        requestAnimationFrame(() => event.target.scrollIntoView({block:'nearest'}));
      }
    });
    const find = key => panel.querySelector('[data-mx="'+key+'"]');
    const stage = panel.querySelector('#mx-stage');
    const timer = find('timer');
    let elapsed = 0, running = null, tick;
    function update() {
      const seconds = Math.floor((elapsed+(running === null ? 0 : Date.now()-running))/1000);
      const format = n => String(n).padStart(2,'0');
      timer.textContent = (running === null ? 'Старт' : 'Пауза')+' · '+format(Math.floor(seconds/60))+':'+format(seconds%60);
    }
    function pause() {
      if (running !== null) elapsed += Date.now()-running;
      running = null;
      clearInterval(tick);
      timer.setAttribute('aria-pressed','false');
      update();
    }
    timer.onclick = () => {
      if (running !== null) return pause();
      running = Date.now();
      timer.setAttribute('aria-pressed','true');
      tick = setInterval(update,500);
      update();
    };
    function change(key) {
      if (key === 'start') { elapsed = 0; running = null; }
      pause();
      for (const name of ['start','question','answer']) find(name).setAttribute('aria-pressed',String(key === name));
      stage.hidden = key === 'start';
      stage.textContent = key === 'start' ? '' : currentTask()[key];
      stage.scrollTop = 0;
    }
    for (const name of ['start','question','answer']) find(name).onclick = () => change(name);
    if (canAssign) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.mx = 'example';
      button.textContent = 'Общий пример';
      find('qr').before(button);
      button.onclick = async () => {
        change('start');
        find('qr').disabled = true;
        await assign(title,button);
        find('qr').disabled = !example;
      };
    }
    find('qr').onclick = () => projectQR(find('qr'));
    // Leaving a card should not disclose its solution on the next card.
    const hide = () => { if (!stage.hidden) change('start'); };
    document.addEventListener('click', e => {
      if (!panel.contains(e.target) && !e.target.closest('.mx-issue')) hide();
    },true);
    window.addEventListener('hashchange', hide);
    new ResizeObserver(() => {
      root.style.setProperty('--mx-controls',panel.offsetHeight + 'px');
    }).observe(panel);
    title.textContent = currentTask().title;
  }

  function mount() {
    if (!active) {
      for (const button of document.querySelectorAll('[data-class-share]')) {
        button.hidden = false;
        button.setAttribute('aria-haspopup','dialog');
      }
      document.addEventListener('click', event => {
        const button = event.target.closest('button[data-class-share]');
        if (button) show(button);
      });
      return;
    }
    // Frozen OGE editions may restore the teacher's last mode. Return to
    // practice with the trainer's own control so prefilled cells are cleared.
    const pupilMode = () => {
      if (document.body.matches('[data-practical-page=tires][data-mode=teacher]')) {
        document.querySelector('#mode-switch button[data-mode=practice]')?.click();
      }
      document.querySelectorAll('button[data-mode=teacher]').forEach(b => {
        b.disabled = true;
        b.hidden = true;
      });
    };
    pupilMode();
    if (document.readyState !== 'complete') window.addEventListener('load',pupilMode,{once:true});
    if (path === '/trainers/oge-1-5-trainers/practice-1-5-map.html') {
      const heading = document.querySelector('section:has([data-topic=percentTableTrainer]) .section-title');
      if (heading) heading.textContent = 'Тренировка процентов';
    }
    // Use the original five-question check and its answer evaluator.
    if (noHints && path === checks[0]) {
      // The standalone enhancement can auto-start practice after this link
      // has opened the check. Keep that action from replacing a pupil's work.
      document.addEventListener('click', event => {
        if (event.target.closest?.('[data-route]:not([data-route="check"])')) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, true);
      document.querySelector('#view-home [data-route="check"]')?.click();
    }
    const strip = document.createElement('div');
    strip.className = 'mx-classbar';
    strip.setAttribute('data-nosnippet','');
    const title = document.createElement('span');
    title.textContent = document.title.split(/ [|·—] /)[0];
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.id = 'mx-reset';
    reset.textContent = 'Сначала';
    reset.setAttribute('aria-label','Начать задание сначала');
    reset.onclick = () => {
      if (document.dispatchEvent(new Event('mx-class-reset',{cancelable:true}))) location.reload();
    };
    strip.append(title,reset);
    document.body.prepend(strip);
    if (projector) present(title);
    if (canAssign && query.get('view') === 'notebook' && !projector) assign(title);
    document.querySelectorAll('a[href]').forEach(adapt);
    if (document.querySelector('link[href*="/classroom.css"],link[href*="/classroom-mode.css"]')?.sheet) {
      document.getElementById('mx-class-pending')?.remove();
    }
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes') {
          if (record.target.matches('a')) adapt(record.target);
          continue;
        }
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.matches('a[href]')) adapt(node);
          node.querySelectorAll('a[href]').forEach(adapt);
        }
      }
    }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
