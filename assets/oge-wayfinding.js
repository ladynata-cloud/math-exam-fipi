/* The board/cabinet owns navigation inside its embedded trainer. */
(function () {
  'use strict';
  const nav = document.querySelector('nav.oge-wayfinding');
  if (!nav) return;
  if (window.self !== window.top || new URLSearchParams(location.search).get('board') === '1') {
    nav.hidden = true;
    return;
  }

  // Support for the live exercise after a learner leaves the edition index.
  // Keep the edition and the original navigation functional without this enhancement.
  function bookRoute() {
    if (!location.pathname || !/^https?:$/.test(location.protocol)) return;
    // Two variant selectors replace the query with ?v=... while parsing.
    // Check the incoming URL too, so board/learning mode can never disappear.
    const landing = performance.getEntriesByType?.('navigation')[0];
    const incoming = landing?.name && new URL(landing.name);
    const params = new URLSearchParams(location.search);
    if (['board','learning','embed','embedded','groupLesson','g7-board','room','teacher','exam'].some(k => params.has(k) || incoming?.searchParams.has(k))) return;
    const pagePath = location.pathname.replace(/\/index\.html$/, '/');
    const lessons = {
      "/oge/geometry/task-15-external-angle.html": ["02", "15", [49], "Отметь два внутренних угла, не смежных с внешним. Сравни их сумму с внешним углом."],
      "/trainers/oge-1-5-trainers/percent-table-trainer.html": ["03", "1–5", [12], "Определи, какое число принято за 100 %. Заполни таблицу, начиная с известной пары."],
      "/trainers/oge-1-5-trainers/practice-1-5-apartments.html": ["04", "1–5", [25], "Сначала найди в условии длину стороны клетки. Для площади понадобится квадрат этой длины."],
      "/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html": ["05", "1–5", [13, 14], "Выбери сюжет, прочитай общее условие и попробуй одно задание без помощи."],
      "/trainers/oge-1-5-trainers/practice-1-5-land-plots.html": ["06", "1–5", [23], "Найди масштаб на плане. Периметр нужен для ограды, площадь — для покрытия участка."],
      "/trainers/oge-1-5-trainers/practice-1-5-map.html": ["07", "1–5", [14], "Выбери знакомый сюжет. Если не знаешь, с чего начать, открой диагностику №1–5."],
      "/trainers/oge-1-5-trainers/practice-1-5-paper-sheets.html": ["08", "1–5", [28], "Разрежь лист пополам. Число листов удваивается, площадь каждого уменьшается вдвое."],
      "/trainers/oge-1-5-trainers/practice-1-5-roads-grid.html": ["09", "1–5", [17], "Посчитай отдельно клетки по горизонтали и вертикали. Сравни путь по дорогам и путь по прямой."],
      "/trainers/oge-1-5-trainers/practice-1-5-roads-schema.html": ["10", "1–5", [19], "Подпиши длину и скорость для каждого участка. Сначала найди время по каждому отрезку пути."],
      "/trainers/oge-1-5-trainers/practice-1-5-stoves.html": ["11", "1–5", [22], "Сверь единицы длины. Чтобы подобрать печь, умножь площадь пола на высоту парной."],
      "/trainers/oge-1-5-trainers/practice-1-5-tariffs.html": ["12", "1–5", [26], "Выпиши, что входит в тариф. Посчитай, на сколько минут или гигабайтов превышен пакет."],
      "/trainers/oge-1-5-trainers/practice-1-5-tires.html": ["13", "1–5", [20], "Найди ширину шины и высоту профиля в процентах. Переведи дюймы в миллиметры, если нужен диаметр."],
      "/trainers/oge-basics/": ["14", "6", [9], "Открой один навык. Если путаешь знаки, начни со сложения и вычитания на прямой."],
      "/trainers/oge-basics/decimal-add-subtract.html": ["15", "6", [9], "Запиши запятую под запятой. Допиши нули справа, чтобы уравнять число знаков после запятой."],
      "/trainers/oge-basics/fraction-common-denominator.html": ["16", "6", [11], "Найди НОК знаменателей. Определи, во сколько раз нужно увеличить каждый знаменатель и числитель."],
      "/trainers/oge-basics/fraction-meaning.html": ["17", "6", [11, 13], "Посчитай равные части целого, затем выделенные части. Проверь, можно ли сократить дробь."],
      "/trainers/oge-basics/multiplication-division.html": ["18", "6", [10], "Если пропущен множитель, раздели произведение на известный множитель."],
      "/trainers/oge-basics/multiplication-division/": ["19", "6", [10, 13], "Выбери деление на одну цифру. После каждого вычитания остаток должен стать меньше делителя."],
      "/trainers/oge-basics/multiplication-division/column-multiplication-one-digit.html": ["20", "6", [10], "Начни с единиц. Десятки из полученного произведения прибавь в следующем разряде."],
      "/trainers/oge-basics/multiplication-division/column-multiplication-two-digit.html": ["21", "6", [10], "Умножь сначала на единицы, затем на десятки. Второе произведение запиши со сдвигом на разряд."],
      "/trainers/oge-basics/multiplication-division/decimal-division-natural.html": ["22", "6", [10], "Дели по разрядам. Перед тем как снести цифру десятых, поставь запятую в частном."],
      "/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html": ["23", "6", [10], "Сделай делитель целым. Передвинь запятую в делимом на столько же знаков вправо."],
      "/trainers/oge-basics/multiplication-division/division-append-zeros.html": ["24", "6", [10], "Если остался остаток, поставь запятую в частном и допиши ноль справа к остатку."],
      "/trainers/oge-basics/multiplication-division/division-with-remainder.html": ["25", "6", [10], "Найди наибольшее кратное делителя, которое не больше делимого. Вычти его из делимого."],
      "/trainers/oge-basics/multiplication-division/long-division-from-simple-to-decimals.html": ["26", "6", [10], "Выбери первый незнакомый шаг деления. Проверь пробную цифру умножением."],
      "/trainers/oge-basics/multiplication-division/long-division-mixed-checkpoint.html": ["27", "6", [10], "Начни без помощи. После деления умножь частное на делитель и сравни с исходным числом."],
      "/trainers/oge-basics/multiplication-division/long-division-one-digit.html": ["28", "6", [10], "Возьми слева столько цифр, чтобы полученное число было не меньше делителя."],
      "/trainers/oge-basics/multiplication-division/long-division-quotient-digit.html": ["29", "6", [10], "На линейке кратных найди последнее число, не превосходящее неполное делимое."],
      "/trainers/oge-basics/multiplication-division/long-division-two-digit.html": ["30", "6", [10], "Округли делитель для прикидки, затем проверь пробную цифру умножением на исходный делитель."],
      "/trainers/oge-basics/multiplication-division/long-division-with-remainder.html": ["31", "6", [10], "В конце прибавь остаток к произведению частного и делителя. Должно получиться делимое."],
      "/trainers/oge-basics/multiplication-division/long-division-zero-in-quotient.html": ["32", "6", [10], "Если после сноса очередной цифры число меньше делителя, запиши 0 в соответствующем разряде частного."],
      "/trainers/oge-basics/multiplication-division/multiplication-ladder.html": ["33", "6", [10], "Возьми известную строку таблицы. Чтобы перейти к следующей, прибавь ещё одну такую же группу."],
      "/trainers/oge-basics/multiplication-division/multiplication-meaning.html": ["34", "6", [10], "Посчитай группы и число предметов в каждой. Покажи на рисунке, что повторяется."],
      "/trainers/oge-basics/multiplication-division/multiplication-mixed.html": ["35", "6", [10], "Вспомни ближайшее известное произведение. Проверь неизвестный множитель делением."],
      "/trainers/oge-basics/multiplication-division/multiplication-pythagoras-table.html": ["36", "6", [10], "Найди строку первого множителя и столбец второго. Прочитай число на пересечении."],
      "/trainers/oge-basics/multiplication-division/multiplication-tricks.html": ["37", "6", [10], "Разложи неудобное число на сумму или разность. Умножь каждую часть отдельно."],
      "/trainers/oge-basics/multiplication-division/tabular-division.html": ["38", "6", [10], "Подбери множитель. Если делишь на 6, спроси себя, на что умножить 6, чтобы получить делимое."],
      "/trainers/oge-basics/negative-add-subtract.html": ["39", "6", [11], "Замени вычитание прибавлением противоположного числа. Проверь знак по числовой прямой."],
      "/trainers/oge-basics/negative-number-line.html": ["40", "7", [11, 13, 31], "Отметь ноль. Слева числа меньше, справа больше. Модуль показывает расстояние до нуля."],
      "/trainers/oge-basics/order-of-operations.html": ["41", "6", [9, 13], "Сначала посмотри на скобки. На каждом уровне умножение и деление выполняй слева направо."],
      "/trainers/oge-basics/percentages/": ["42", "1–5", [12], "Определи целое, часть и процент. Выбери навык по тому, какая величина неизвестна."],
      "/trainers/oge-basics/percentages/percent-change.html": ["43", "1–5", [12], "Сравни новую величину с исходной. Изменение в процентах считай от исходного значения."],
      "/trainers/oge-basics/percentages/percent-choose-question.html": ["44", "1–5", [12, 13], "Подчеркни вопрос. Если ищешь целое, поставь рядом с ним 100 %."],
      "/trainers/oge-basics/percentages/percent-final-checkpoint.html": ["45", "1–5", [12], "Реши без подсказки. Проверь, правильно ли выбрана величина, которая составляет 100 %."],
      "/trainers/oge-basics/percentages/percent-meaning.html": ["46", "1–5", [12], "Чтобы получить 1 %, раздели всё количество на 100."],
      "/trainers/oge-basics/percentages/percent-of-number-and-whole.html": ["47", "1–5", [12], "Подпиши целое и часть. Составь две пары из величин и соответствующих им процентов."],
      "/trainers/oge-basics/percentages/proportion.html": ["48", "1–5", [12], "Поставь неизвестное слева. Проверь пропорцию равенством произведений крайних и средних членов."],
      "/trainers/oge-basics/rounding.html": ["49", "1–5", [11, 13], "Если нужны целые упаковки, проверь, хватит ли меньшего целого количества."],
      "/trainers/oge-basics/units-area.html": ["50", "1–5", [11], "Нарисуй квадрат. Если сторона выражена в 100 раз большим числом, для площади множитель равен 100²."],
      "/trainers/oge-basics/units-length-time.html": ["51", "1–5", [11], "Укажи, в каких единицах нужен ответ. Переведи каждую часть в эти единицы и только потом складывай."],
      "/trainers/oge-task10-probability.html": ["53", "10", [36], "Назови нужное событие. Для равновозможных исходов раздели число подходящих на общее число исходов."],
      "/trainers/oge-task12-formulas-trainer.html": ["55", "12", [39], "Обведи в формуле неизвестную величину. Подставь известные числа вместе со знаками."],
      "/trainers/oge13-inequalities-series.html": ["56", "13", [44], "Отметь границы на прямой и проверь знак на каждом промежутке. Учти строгий или нестрогий знак."],
      "/trainers/oge-task14-progressions.html": ["57", "14", [48], "Посчитай число переходов от первого члена к нужному. До седьмого члена шесть переходов."],
      "/trainers/oge-task17-quadrilaterals.html": ["59", "17", [52], "Отметь на рисунке известные длины и углы. Реши, какое свойство связывает их с искомой величиной."],
      "/trainers/oge-task18-grid.html": ["60", "18", [54], "Определи цену клетки. Для площади ищи основание и перпендикулярную к нему высоту."],
      "/trainers/oge-task20-equations.html": ["61", "20", [57], "Запиши ограничения в тетради. Сохрани все допустимые корни или промежутки и проверь границы."],
      "/trainers/oge-task21-word-problems.html": ["62", "21", [59], "Подпиши, что означает неизвестное и в каких единицах оно измеряется. Вырази остальные величины через него."],
      "/trainers/oge-task22-functions-graphs.html": ["63", "22", [60], "Выпиши область определения. На рисунке отметь исключённые точки, границы частей и точки касания."],
      "/trainers/oge-task23-geometry-calculations.html": ["64", "23", [62], "Перенеси данные на чертёж. Назови теорему, которая свяжет искомый отрезок с известными."],
      "/trainers/oge-task6-fractions.html": ["67", "6", [30], "Определи первое действие. Для сложения дробей нужен общий знаменатель, для умножения можно сразу сокращать."],
      "/trainers/oge-task8-powers-roots.html": ["69", "8", [33], "Проверь, что находится под корнем. Квадратный корень из квадрата числа равен его модулю."],
      "/trainers/task19-trainer.html": ["71", "19", [55], "Проверь каждое утверждение. Для опровержения достаточно одного подходящего контрпримера."],
      "/trainers/oge-task7-number-line.html": ["40", "7", [31], "Найди соседние целые числа, квадраты которых окружают подкоренное число. Сравни положение точек на прямой."],
      "/trainers/oge-task15-triangles.html": ["02", "15", [49], "Подпиши углы и равные стороны. Для внешнего угла возьми два внутренних, не смежных с ним."],
      "/trainers/oge-task16-circle.html": ["d02", "16", [51], "Проверь, где находится вершина угла. Для вписанного угла отметь дугу, не содержащую вершину."],
      "/trainers/oge-task24-proofs.html": ["d03", "24", [63], "Выпиши, что дано и что нужно доказать. Укажи основания для каждого равенства. Запиши доказательство в тетради."],
      "/trainers/oge-task25-geometry.html": ["d01", "25", [65], "Сделай чертёж и выпиши цель. Перед вычислением обоснуй, какие треугольники или отрезки можно связать."]
    };
    const lesson = lessons[pagePath];
    if (!lesson || !nav.attachShadow || document.querySelector('[data-oge-reader-path]')) return;
    const [key, number, pages, move] = lesson;
    const host = document.createElement('div');
    host.setAttribute('data-oge-reader-path', key);
    const shadow = host.attachShadow({mode:'open'});
    const styles = document.createElement('style');
    styles.textContent = `
      :host{display:block;color-scheme:light;width:100%;max-width:100%;flex:0 0 auto}
      *{box-sizing:border-box}
      nav{background:#f2f9f5;border:1px solid #c5ded1;border-radius:11px;
        width:min(100% - 20px,920px);margin:5px auto 8px;display:grid;align-items:center;
        grid-template-columns:minmax(0,1fr) minmax(0,auto);padding:3px;gap:0 8px;
        font:16px/1.35 system-ui,sans-serif;text-align:left;color:#153e31}
      a,button{font:inherit;min-height:44px;display:flex;align-items:center;justify-content:center;
        max-width:100%;font-weight:650;text-align:center;text-decoration:underline;text-underline-offset:3px;
        padding:4px 9px;color:#18563e;border:0;border-radius:8px;cursor:pointer;background:none}
      a.full{background:#145e48;color:white;text-decoration:none}
      button{gap:6px;justify-self:start;font-weight:600;text-decoration:none}
      button:after{content:'+';font-size:22px;line-height:1}
      button[aria-expanded=true]:after{content:'−'}
      a:hover,button:hover{text-decoration:underline}
      :focus-visible{outline:3px solid #995711;outline-offset:2px}
      section{grid-column:1/-1;padding:8px;border-top:1px solid #c5ded1;margin-top:3px}
      p{margin:0 0 8px;line-height:1.46}
      div{display:flex;flex-wrap:wrap;gap:4px}
      .lesson{color:#104330;background:#dcefe5}
      @media(max-width:465px){
        nav{grid-template-columns:39fr 61fr;gap:0 3px}
        a,button{font-size:15px;padding:3px 5px}
        button{justify-self:stretch;gap:3px}
        div a{flex:1 0 100%}
      }
      @media print{:host{display:none}}
    `;
    function link(href, label, style) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      if (style) a.className = style;
      return a;
    }
    const strip = document.createElement('nav');
    strip.setAttribute('aria-label','Книга и курс ОГЭ');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.textContent = 'Книга · №' + number;
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-controls','reader');
    const panel = document.createElement('section');
    panel.id = 'reader';
    panel.hidden = true;
    const first = document.createElement('p');
    first.textContent = move;
    const practice = document.createElement('p');
    practice.textContent = 'В трёх задачах по книге вводи одно число без единиц, например 2,5. Если трудно, нажми «Подсказка». После проверки открой следующую задачу.';
    const actions = document.createElement('div');
    for (const p of pages) {
      const topic = key === '40' ? (p === 31 ? 'Корни' : 'Числа на прямой') : '3 задачи';
      actions.append(link('/books/oge-practice/?edition=75&t=' + key + '&p=' + p,topic + ' · с. ' + p,'lesson'));
      actions.append(link('/books/oge-links.html?edition=75&p=' + p + '#find-topic','Указатель · с. ' + p));
    }
    // Lines 1–5 are a single shared story, not five fixed task types.
    const start = number === '1–5' ? '/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html'
      : '/oge/skills/?topic=' + (number === '6' && key !== '67' ? 'base' : 'n' + number);
    if (pagePath !== start) actions.append(link(start,number === '1–5' ? 'Диагностика №1–5' :
      number === '6' && key !== '67' ? 'Проверить основы вычислений' : 'Короткая практика №' + number));
    panel.append(first, practice, actions);
    strip.append(toggle,link('/oge/#all-topics','Весь курс ОГЭ — 25 заданий','full'),panel);
    function expand(open) {
      toggle.setAttribute('aria-expanded',String(open));
      panel.hidden = !open;
    }
    toggle.addEventListener('click',() => expand(panel.hidden));
    strip.addEventListener('keydown',event => {
      if (event.key === 'Escape' && !panel.hidden) {
        event.stopPropagation();
        expand(false);
        toggle.focus();
      }
    });
    shadow.append(styles,strip);
    nav.after(host);
    // An older menu can be added after the return bar during page load.
    // Keep the order of all existing controls, including the reviewed examples.
    function arrange() {
      if (nav.nextElementSibling !== host && !host.matches(':focus-within')) nav.after(host);
    }
    // Several older pages focus the answer before the problem can be read.
    // Do not change a deep link, a restored scroll position or an active visit.
    const isNew = landing?.type === 'navigate' && !location.hash && !incoming.hash;
    const affected = ['03','06','10','12','23','60','64','d02'].includes(key);
    const stop = new AbortController();
    if (isNew && affected) {
      for (const name of ['pointerdown','keydown','touchstart','wheel','input']) {
        window.addEventListener(name, () => stop.abort(), {capture:true,once:true,passive:true,signal:stop.signal});
      }
    }
    function prepareLanding() {
      arrange();
      if (!isNew || !affected || stop.signal.aborted) return;
      // A hidden legacy field can relinquish focus while the personal sheet
      // is mounting. The first viewport still belongs to the new condition.
      function showQuestion() {
        if (stop.signal.aborted || location.hash || navigator.userActivation?.hasBeenActive) return;
        const field = document.activeElement;
        const empty = field?.matches('input,textarea') && !field.value;
        if ((!empty && field !== document.body) || host.getBoundingClientRect().top >= -1) return;
        if (empty) field.blur();
        window.scrollTo({top:0, behavior:'instant'});
      }
      window.addEventListener('scroll',showQuestion,{passive:true,signal:stop.signal});
      window.setTimeout(() => stop.abort(),1200);
      requestAnimationFrame(showQuestion);
    }
    if (document.readyState === 'complete') prepareLanding();
    else document.addEventListener('DOMContentLoaded',prepareLanding,{once:true});
  }
  bookRoute();

  // This route is opened only by the graph example on the teacher's page.
  if (location.pathname !== '/trainers/oge-task11-graphs-trainer.html' ||
      location.search !== '?from=lessons' || location.protocol === 'file:') return;
  const check = document.getElementById('m4-check');
  const explanation = document.getElementById('m4-show');
  const success = document.getElementById('m4-good');
  const next = document.getElementById('m4-next');
  if (!check || !explanation || !success || !next) return;
  function showAfterAttempt() {
    // The exercise reveals its explanation on an accepted wrong attempt and
    // its success panel on a correct one. Empty or repeated choices do neither.
    if (explanation.hidden && !success.classList.contains('show')) return;
    const link = document.createElement('a');
    link.className = 'btn btn-ghost';
    link.href = '/lessons/#contact-graphs';
    link.rel = 'noreferrer';
    link.textContent = 'Обсудить графики ОГЭ с Натальей Михайловной';
    next.after(link);
    // The local-copy button serializes the live document in its click handler.
    document.getElementById('dl-html').addEventListener('click', () => {
      link.remove();
      window.setTimeout(() => next.after(link), 0);
    }, {capture: true});
    check.removeEventListener('click', showAfterAttempt);
  }
  check.addEventListener('click', showAfterAttempt);
})();
