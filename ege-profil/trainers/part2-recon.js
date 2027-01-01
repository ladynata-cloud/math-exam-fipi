(() => {
  'use strict';
  const checkOnly = document.documentElement.dataset.hints === 'off';
  const screen = document.documentElement.dataset.projector === 'on';
  const key = 'ege_prof_part2_recon_v1' + (checkOnly ? '_check' : '');
  const root = document.getElementById('recon');
  const ids = ['14', '15', '16', '17', '19'];
  const probes = ['p1', 'p2'];
  const check = ['w1', 'w2'];
  const query = new URLSearchParams(location.search);
  const week = query.get('mode') === 'week-check' || query.get('week') === '1';
  const direct = query.get('task');
  const labels = {
    14:'№14а · Призма', 15:'№15 · Логарифмы', 16:'№16 · Кредит',
    17:'№17а · Высоты', 19:'№19а · Пять чисел',
    p1:'Проба 1 · Пирамида', p2:'Проба 2 · Остатки',
    w1:'1 · Потерянные решения', w2:'2 · Высоты'
  };
  const continueWith = {
    14:'stereo-t14', 15:'inequalities', 16:'finance', 17:'planimetry-t17', 19:'numbers-t19'
  };
  const prompts = {
    14:'В правильной треугольной призме ABCA₁B₁C₁ точка M — середина ребра AB. Докажите, что CM ⟂ A₁B.',
    15:'Решите неравенство <span class="fraction"><span>log₃((x − 2)²) − log₃(x + 4)</span><span>x² − 5x − 6</span></span> ≥ 0.',
    16:'В июле 2027 года взяли кредит на 4 года. Каждый январь долг растёт на целое число r процентов, с февраля по июнь вносят платёж. Долг в июле по годам, в тысячах рублей, меняется так <b>800 → 650 → 450 → 250 → 0</b>. Всего выплатили 1144 тыс. рублей. Найдите r.',
    17:'В остроугольном треугольнике ABC провели высоты AA₁ и CC₁. Докажите, что ∠CC₁A₁ = ∠CAA₁.',
    19:'Пять различных натуральных чисел записали по возрастанию. Сумма любых двух соседних чисел делится на 3. Может ли сумма всех пяти чисел равняться 40?',
    p1:'В правильной четырёхугольной пирамиде SABCD точка K — середина ребра SC. Найдите угол между прямыми BD и SK в градусах.',
    p2:'Запиши в строку четыре различных натуральных числа с суммой 40. Ни одно из них не делится на 4, а произведение любых двух соседних чисел делится на 4.',
    w1:'Решая log₅((x + 1)²) ≤ 2, ученик перешёл к 2log₅(x + 1) ≤ 2 при x + 1 > 0 и получил (−1; 4]. Сколько целых решений исходного неравенства он потерял?',
    w2:'В остроугольном треугольнике ABC проведены высоты BB₁ и CC₁. Угол BB₁C₁ равен 25°. Найдите ∠ABC в градусах.'
  };
  const support = {
    14:'Признак перпендикулярности прямой и плоскости требует двух пересекающихся прямых в этой плоскости. Вспомни, как боковые рёбра прямой призмы расположены относительно основания.',
    15:'Для log₃u нужен строго положительный аргумент u. При основании больше единицы порядок логарифмов совпадает с порядком аргументов. Не забудь про нули знаменателя.',
    16:'Запиши четыре строки. В каждой умножь июльский долг перед очередным январём на r/100. Сумма начислений равна разности всех выплат и суммы кредита.',
    17:'Где лежат вершины прямых углов всех прямоугольных треугольников с одной и той же гипотенузой?',
    19:'У соседей с ненулевыми остатками при делении на 3 остатки чередуются. Выбери первый остаток так, чтобы сумма пяти остатков давала тот же остаток, что и 40.',
    p1:'Проведи высоту SO к центру квадрата. Найди в плоскости SAC две пересекающиеся прямые, перпендикулярные BD.',
    p2:'Сколько множителей 2 должен дать каждый сосед, если ни одно число не кратно четырём?',
    w1:'Какие отрицательные значения x + 1 имеют положительный квадрат не больше 25?',
    w2:'Посмотри на окружность с диаметром BC. Найди ещё один вписанный угол, опирающийся на дугу BC₁.'
  };
  const paper = {
    14:'В равностороннем треугольнике ABC медиана CM перпендикулярна AB. Так как AA₁ ⟂ (ABC), то CM ⟂ AA₁. Прямые AB и AA₁ пересекаются, поэтому CM ⟂ (ABB₁A₁). Следовательно, CM ⟂ A₁B.',
    15:'ОДЗ даёт x > −4 и x ≠ −1, 2, 6. Логарифм по основанию 3 возрастает, поэтому на ОДЗ достаточно решить x(x − 5) / ((x + 1)(x − 6)) ≥ 0. Метод интервалов даёт (−4; −1) ∪ [0; 2) ∪ (2; 5] ∪ (6; +∞).',
    16:'Проценты за четыре года составили 1144 − 800 = 344 тыс. рублей. Значит, (800 + 650 + 450 + 250) · r/100 = 344. Отсюда 21,5r = 344 и r = 16.',
    17:'Углы AC₁C и AA₁C прямые, поэтому C₁ и A₁ лежат на окружности с диаметром AC. Вписанные углы CC₁A₁ и CAA₁ опираются на одну дугу CA₁, следовательно, они равны.',
    p1:'В квадрате BD ⟂ AC. Высота SO перпендикулярна BD, где O — центр основания. Поэтому BD ⟂ (SAC), а SK лежит в этой плоскости. Угол равен 90°.',
    w1:'Получаем 0 < (x + 1)² ≤ 25. Потеряна ветвь −5 ≤ x + 1 < 0. На ней пять целых чисел от −6 до −2 включительно.',
    w2:'Прямые углы BB₁C и BC₁C опираются на BC. На этой окружности ∠BCC₁ = ∠BB₁C₁ = 25° по дуге BC₁. В прямоугольном треугольнике BCC₁ получаем ∠ABC = 90° − 25° = 65°.'
  };
  const fields = {
    16:'Годовая ставка, %', 19:'Пять чисел через пробел или запятую', p1:'Угол, °', p2:'Четыре числа через пробел или запятую',
    w1:'Число целых решений', w2:'Угол, °'
  };
  const bonus = {
    14:['Найди расстояние между CM и A₁B, если AB = 8 и AA₁ = 6.', 2.4,
      'Проведи из M перпендикуляр к A₁B в боковой грани. Сравни две формулы площади треугольника A₁MB.',
      'Общий перпендикуляр лежит в боковой грани и проходит через M. Площадь A₁MB равна 4 · 6 / 2 = 12. Длина A₁B равна 10. Расстояние равно 24 / 10 = 2,4.'],
    17:['Найди A₁C₁, если AC = 12 и ∠ABC = 60°.', 6,
      'Вырази угол A₁AC₁ через ∠ABC в прямоугольном треугольнике ABA₁. Затем воспользуйся диаметром окружности.',
      '∠A₁AC₁ = 90° − ∠ABC = 30°. По теореме синусов A₁C₁ = AC · sin 30° = 6.']
  };

  const fresh = () => ({bets:[], fixed:false, page:'start', current:'14', cards:{}});
  let state = fresh();
  let local = true;
  try {
    const old = screen ? null : JSON.parse(localStorage.getItem(key));
    if (old && Array.isArray(old.bets) && old.cards && ids.includes(old.current)) state = old;
  } catch { local = false; }
  if (!week && ids.includes(direct)) {
    state.current = direct;
    state.page = 'cards';
  }
  if (!week && document.documentElement.dataset.viewMode === 'class' && query.get('view') === 'mirror') {
    state.page = 'mirror';
  }
  if (screen) window.MathExamProjection = () => {
    if (week || state.page === 'mirror') {
      const group = week ? check : probes;
      const pair = values => group.map(id=>labels[id]+' · '+values[id]).join('\n');
      return {
        title:week?'Проверка через неделю':'Две новые задачи',
        question:pair(support),
        answer:pair({...paper,p2:'Например, 2, 6, 14, 18. Сумма равна 40. Каждое число даёт остаток 2 при делении на 4. Поэтому произведение соседей делится на 4.'}),
        url:location.pathname+(week?'?week=1':'?view=mirror')
      };
    }
    if (state.page !== 'cards') return {};
    const id = state.current;
    return {
      title:'Разведка второй части · '+labels[id],question:support[id],
      answer:paper[id] || 'Например, 1, 5, 7, 11, 16. Сумма равна 40. Соседние суммы равны 6, 12, 18 и 27. Они делятся на 3.',
      url:location.pathname+'?task='+id
    };
  };
  const card = id => (state.cards[id] ??= {stage:0, time:0, hints:0, errors:0, axis:[]});
  const complete = set => set.every(id => card(id).done);
  const save = () => {
    if (screen || !local) return;
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { local = false; }
  };
  const time = ms => Math.floor(ms / 60000) + ' мин ' + Math.floor(ms / 1000 % 60) + ' с';
  const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');

  // Count only visible work, stopping after 60 seconds of inactivity.
  let last = performance.now(), activity = last;
  function tick() {
    const now = performance.now();
    if (!week && state.page === 'cards' && !document.hidden && !card(state.current).done) {
      card(state.current).time += Math.max(0, Math.min(now, activity + 60000) - last);
    }
    last = now;
  }
  for (const name of ['keydown','pointerdown','input','scroll']) {
    document.addEventListener(name, () => { tick(); activity = last; }, {passive:true});
  }
  document.addEventListener('visibilitychange', () => { last = activity = performance.now(); save(); });
  window.addEventListener('pagehide', () => { tick(); save(); });
  setInterval(() => { tick(); if (!document.hidden && !week && state.page === 'cards' && !card(state.current).done) save(); }, 5000);

  function prism(done) {
    return `<svg viewBox="0 0 290 230" role="img" aria-label="Призма с медианой CM в основании и диагональю A₁B на передней грани">
      <g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
        <path d="M36 98L183 28L244 98Z" fill="#b3ddea" fill-opacity=".25"/>
        <path d="M36 198L183 128L244 198M183 128V28" stroke-dasharray="5 5"/>
        <path d="M36 98V198H244V98Z" fill="#77b6cd" fill-opacity=".09"/>
        <path d="M36 185H49V198M80 194V202M193 194V202"/>
        <path d="M36 98L244 198" stroke="#a14a13" stroke-width="3"/>
        <path d="M183 128L140 198" stroke="#067663" stroke-width="3" stroke-dasharray="5 3"/>
        ${done ? '<path d="M128 198l3 -5h12" stroke="#067663"/>' : ''}
      </g>
      <text x="14" y="214">A</text><text x="249" y="214">B</text><text x="190" y="134">C</text>
      <text x="9" y="93">A₁</text><text x="249" y="93">B₁</text><text x="174" y="20">C₁</text>
      <text x="132" y="220">M</text></svg>`;
  }

  // AC = 190, ∠A = 70°, ∠B = 60°, ∠C = 50°. Project each altitude onto its side.
  function triangle(circle) {
    const r = Math.PI / 180;
    const A = [45,180], C = [235,180];
    const along = (o,angle,length) => [o[0]+length*Math.cos(angle*r), o[1]+length*Math.sin(angle*r)];
    const B = along(A,-70,190*Math.sin(50*r)/Math.sin(60*r));
    const A1 = along(C,-130,190*Math.cos(50*r)), C1 = along(A,-70,190*Math.cos(70*r));
    const right = (p,t) => `M${along(p,t,10)}L${along(p,t-45,10*Math.SQRT2)}L${along(p,t-90,10)}`;
    return `<svg viewBox="0 0 280 ${circle ? 286 : 215}" role="img" aria-label="Высоты AA₁ и CC₁ треугольника ABC${circle ? ', окружность на диаметре AC' : ''}">
      <g stroke-width="2" fill="none" stroke="currentColor" stroke-linejoin="round">
        ${circle ? '<circle cx="140" cy="180" r="95" stroke="#a14a13"/>' : ''}
        <path d="M${A}L${B}L${C}Z"/>
        <path d="M${A}L${A1}M${C}L${C1}" stroke="#067663"/>
        <path d="M${C1}L${A1}" stroke="#a14a13"/>
        <path d="${right(C1,110)} ${right(A1,140)}"/>
      </g>
      <text x="23" y="191">A</text><text x="97" y="17">B</text><text x="242" y="191">C</text>
      <text x="165" y="81">A₁</text><text x="40" y="118">C₁</text></svg>`;
  }

  const choices = {
    14:[['Какие прямые боковой грани позволят доказать, что CM ⟂ (ABB₁A₁)?',
      ['Только AB','AB и A₁B₁','AB и AA₁','Без координат и длин рёбер доказать нельзя'],
      ['CM ⟂ AB, но одного направления мало. Найди в грани вторую прямую, которая пересекает AB.',
       'AB и A₁B₁ параллельны. Какая прямая грани пересекает AB и перпендикулярна основанию?', null,
       'Вспомни, какой треугольник лежит в основании и под каким углом стоит боковое ребро. Для этого нужны длины?']]],
    17:[['Почему A, C₁, A₁ и C лежат на одной окружности?',
      ['∠AC₁C и ∠AA₁C противоположны в AC₁A₁C и дают в сумме 180°','C₁A₁ всегда параллельна AC, и это трапеция','Оба прямых угла опираются на AC, точки C₁ и A₁ лежат по одну сторону от AC'],
      ['Пройди по контуру A → C₁ → A₁ → C. Вершины C₁ и A₁ соседние или противоположные?',
       'На чертеже треугольник разносторонний. Проследи направления C₁A₁ и AC. Найди общую гипотенузу двух прямоугольных треугольников.', null]],
      ['Окружность на диаметре AC построена. На какую дугу опираются ∠CC₁A₁ и ∠CAA₁?',
       ['Дуга CA₁','Дуга AC₁','Дуга C₁A₁'],
       [null,'Проведи взглядом лучи угла CAA₁. Какие две точки, кроме вершины, лежат на них?',
        'C₁ — вершина одного из углов. Отметь две другие точки пересечения его лучей с окружностью.']]],
    15:[['Как сохранить все решения при замене числителя выражением того же знака?',
      ['Потребовать x > 2 и x² − 5x − 6 ≠ 0, вынести 2 перед log₃(x − 2)',
       'Учесть только x > −4 и x² − 5x − 6 ≠ 0, ведь квадрат неотрицателен',
       'Потребовать x > −4, x ≠ 2 и x² − 5x − 6 ≠ 0. Сравнить (x − 2)² и x + 4'],
      ['Подставь x = −2. Аргументы логарифмов равны 16 и 2, знаменатель равен 8. Дробь положительна. Почему x > 2 выбрасывает решение? Что нужно при выносе чётной степени?',
       'Подставь x = 2. Чему равен первый аргумент? Определён ли логарифм нуля?',null]],
      ['Найди корни знаменателя x² − 5x − 6. Какие две точки нужно исключить?',
       ['2 и 3','−1 и 6','1 и −6'],
       ['У 2 и 3 произведение +6. По теореме Виета нужно −6. Проверь знак свободного члена.',null,
        'Произведение верно. Проверь сумму корней по коэффициенту при x.']]]
  };
  const axisLabels = ['(−∞; −4)','−4','(−4; −1)','−1','(−1; 0)','0','(0; 2)','2','(2; 5)','5','(5; 6)','6','(6; +∞)'];
  const needed = [2,5,6,8,9,12];
  function axis(c) {
    const pressed = i => c.axis.includes(i);
    const buttons = axisLabels.map((label,i) =>
      `<button type="button" aria-pressed="${pressed(i)}" data-axis="${i}">${label}</button>`);
    return `<p>На ОДЗ знак дроби совпадает со знаком x(x − 5) / ((x + 1)(x − 6)). Выбери подходящие интервалы и отдельно отметь точки, которые входят в ответ.</p>
      <svg viewBox="0 0 336 60" role="img" aria-label="Отмеченные интервалы и точки на числовой оси">
      <path d="M4 20H331l-6 -4m6 4l-6 4" fill="none" stroke="currentColor"/>
      ${axisLabels.map((label,i) => i%2 ? `<circle cx="${24*(i+1)}" cy="20" r="6" stroke="#066453" stroke-width="2" fill="${pressed(i)?'#066453':'white'}"/><text text-anchor="middle" x="${24*(i+1)}" y="48">${label}</text>` :
        pressed(i) ? `<path d="M${24*i+7} 20h34" stroke="#066453" stroke-width="5"/>` : '').join('')}</svg>
      <div class="axis">${buttons.filter((_,i)=>i%2===0).join('')}</div>
      <p>Отдельные точки</p><div class="axis">${buttons.filter((_,i)=>i%2).join('')}</div>
      <button class="primary" data-action="checkAxis">Проверить ответ</button>`;
  }
  function numberList(input, id, c) {
    const five = id === '19';
    const n = five ? 5 : 4;
    if (!/^\s*\d+(?:(?:\s*,\s*|\s+)\d+)*\s*$/.test(input))
      return 'Нужны целые положительные числа через пробел или запятую. Проверь знаки и разделители.';
    const nums = input.trim().split(/[\s,]+/).map(Number);
    if (nums.length !== n) return `Сейчас чисел ${nums.length}. Нужно ровно ${n}.`;
    if (nums.includes(0)) return 'Здесь натуральные числа начинаются с единицы. Замени ноль.';
    if (nums.some(x => x > 40)) return 'Одно число уже больше 40. Каким будет итог после сложения?';
    const dup = nums.find((x,i)=>nums.indexOf(x)!==i);
    if (dup) return `Число ${dup} повторяется. Нужны различные числа. Попробуй изменить пару чисел, сохранив сумму.`;
    const a = five ? [...nums].sort((x,y)=>x-y) : nums;
    const total = a.reduce((s,x)=>s+x,0);
    if (five && a.every(x=>x%3===0))
      return 'Все числа кратны 3. Какой остаток даст их сумма? А число 40? Попробуй два ненулевых остатка.';
    if (!five && a.some(x=>x%4===0)) return `Число ${a.find(x=>x%4===0)} само делится на 4. Проверь условие.`;
    const results = [];
    for (let i=1;i<a.length;i++) {
      const x = a[i-1], y = a[i];
      if (five && (x+y)%3) return `По возрастанию получаем ${a.join(', ')}. Сумма ${x} + ${y} = ${x+y} не делится на 3. Проверь остатки соседей.`;
      if (!five && (x*y)%4) return `Произведение ${x} · ${y} = ${x*y} не делится на 4. Сколько множителей 2 есть у этой пары?`;
      results.push(five ? x+y : x*y);
    }
    if (total!==40) {
      const delta = 40-total;
      let tip = 'Подбери меньшие числа с теми же остатками.';
      if (five && delta%3) tip = 'Изменение на тройки не поможет. Попробуй начать чередование с другого остатка.';
      else if (delta>0) tip = `Попробуй увеличить наибольшее число ряда на ${delta}.`;
      return `Все пары подходят. Сумма равна ${total}, разница с 40 равна ${Math.abs(delta)}. ${tip}`;
    }
    c.proof = `${a.join(' + ')} = 40. Все числа натуральные и различные. ${five ? 'Суммы соседей' : 'Сами числа не кратны 4. Произведения соседей'} равны ${results.join(', ')}. Все они делятся на ${five ? 3 : 4}.`;
    return null;
  }

  function errorFor(id, c, extra) {
    const input = String(extra ? c.more || '' : c.answer || '');
    if (id==='19' || id==='p2') return numberList(input,id,c);
    const value = input.trim().replace('−','-').replace(',','.');
    if (!/^-?\d+(\.\d+)?$/.test(value)) return 'Введи одно число. Дробную часть можно отделить запятой.';
    const n = Number(value);
    if (extra) return n===bonus[id][1] ? null : bonus[id][2];
    if (id==='16') {
      if ([17,17.2].includes(n)) return 'Проверь, одинаково ли снижается долг. Шаги равны 150, 200, 200 и 250. Посчитай проценты за каждый январь отдельно.';
      if (n===344) return '344 тысячи рублей — переплата. Как связать её с суммой долгов перед четырьмя начислениями?';
      if ([53,53.2].includes(n)) return 'В 1144 тысячи входят и 800 тысяч основного долга. Какая сумма приходится только на проценты?';
      if (!Number.isInteger(n)) return 'По условию ставка целая. Перепроверь, на какие суммы начисляют проценты.';
      return n===16 ? null : 'Проверь свою ставку. Умножь сумму четырёх июльских остатков на r/100 и прибавь начальные 800. Получилось 1144?';
    }
    return n===({p1:90,w1:5,w2:65})[id] ? null : support[id];
  }

  function entry(id,c,extra=false) {
    const list = id==='19' || id==='p2';
    return `<form data-id="${id}" data-extra="${extra}">
      <label for="answer-${id}">${extra?'Длина отрезка':fields[id]}</label>
        <input id="answer-${id}" name="answer" type="text" inputmode="${list?'text':'decimal'}" autocomplete="off" maxlength="110" value="${escape(extra?c.more:c.answer)}">
      <button class="primary">Проверить</button>
      ${id==='19'?'<button type="button" data-action="no">Нет, не может</button>':''}
    </form>`;
  }
  function hint(id,c) {
    if (id==='15' && c.stage===1) return 'По теореме Виета найди два числа с суммой 5 и произведением −6.';
    if (id==='15' && c.stage===2) return 'Выбери на каждом интервале одно значение x. Проверь сначала ОДЗ, затем знак дроби. Отдельно проверь нули числителя.';
    if (id==='17' && c.stage===1) return 'Начни с угла CAA₁. Продли оба его луча до пересечения с окружностью. Какие две точки ты получил?';
    return support[id];
  }
  function exercise(id) {
    const c = card(id);
    const choice = choices[id]?.[c.stage];
    const fig = id==='14' ? prism(c.done) : id==='17' ? triangle(c.stage>0) : '';
    const question = () => {
      if (c.done) {
        const plus = bonus[id];
        return `<div class="feedback success"><strong>${ids.includes(id)?'В чистовик':'Верно'}</strong>
          <p>${escape(c.proof || paper[id])}</p></div>
          ${plus ? `<details ${c.open?'open':''} data-more><summary>Попробовать №${id}б</summary>
          <p>${plus[0]}</p>${c.bonusDone?`<p class="feedback success">${plus[3]}</p>`:entry(id,c,true)}</details>`:''}`;
      }
      if (choice) return `<p><b>${choice[0]}</b></p>` + choice[1].map((s,i) =>
        `<button data-option="${i}" aria-pressed="${c.selected===i}">${s}</button>`).join('');
      return id==='15' ? axis(c) : entry(id,c);
    };
    return `<article class="card" data-card="${id}">
      <h2>${labels[id]}${c.done?' ✓':''}</h2><p>${prompts[id]}</p>
      <div class="${fig?'recon-grid':''}">${fig}<div>
      ${question()}
      <div role="status" class="feedback error" ${!c.msg?'hidden':''}>${escape(c.msg)}</div>
      ${!checkOnly && !c.done ? `<details data-help="${id}" ${c.help?'open':''}><summary>Опора</summary><p>${hint(id,c)}</p></details>`:''}
      </div></div>
      ${ids.includes(id) && c.done ? `<div class="row">
        ${!complete(ids)?'<button data-action="next" class="primary">Следующая задача</button>':''}
        <a href="${continueWith[id]}.html">Продолжить в тренажёре №${id}</a></div>`:''}
      </article>`;
  }
  function intro() {
    return `<h2>С чего начнёшь?</h2><p>За минуту прочитай пять условий без вычислений. Отметь три задачи, в которых быстрее всего найдёшь первый ход. Позже сравнишь прогноз со своей работой.</p>
      <div class="bet-grid">${ids.map(id=>`<button data-bet="${id}" aria-pressed="${state.bets.includes(id)}"><b>${labels[id]}</b> ${prompts[id]}</button>`).join('')}</div>
      <div class="row"><strong aria-live="polite">Выбрано ${state.bets.length} из 3</strong>
      <button class="primary" data-action="begin" ${state.bets.length===3?'':'disabled'}>Зафиксировать ставку и начать разведку</button></div>
      ${state.bets.length===3?'<p class="muted">Чтобы изменить выбор, сначала сними одну отметку.</p>':''}
      <details data-class-hide><summary>План урока на 10 минут для учителя</summary>
      <p>Первые 2 минуты отведите на личный выбор. За следующие 3 минуты соберите вместе первые шаги №17а, №14а и №19а. Затем за 3 минуты проверьте подстановку −2 в №15 и сравните изменения долга в №16. За последние 2 минуты дайте одну новую задачу и откройте QR-код на доске.</p>
      <p>Попросите назвать обе пересекающиеся прямые в №14а, обосновать окружность в №17а и изменить пример в №19а за 20 секунд. В №15 проверьте модуль и исключение нуля аргумента.</p></details>`;
  }
  function cards() {
    return `<nav class="row" aria-label="Выбрать задачу">${ids.map(id=>`<button data-task="${id}" aria-pressed="${id===state.current}">${labels[id]}${card(id).done?' ✓':''}</button>`).join('')}</nav>
      ${exercise(state.current)}
      <div class="row">
      ${state.fixed?'':'<button data-action="start">Выбрать три задачи</button>'}
      <button data-action="mirror" class="${complete(ids)?'primary':''}">Зеркало разведки и пробы</button>
      </div>`;
  }
  function summary() {
    return `<h2>Зеркало разведки</h2>
      <p>${state.fixed?'Твой выбор отмечен звёздочкой. В каких задачах прогноз совпал с результатом?':'Ты открыл задачу напрямую. Первоначальный выбор не зафиксирован.'}</p>
      <table><thead><tr><th>Номер</th><th>Время</th><th>Помощь</th><th>Готово</th></tr></thead><tbody>
      ${ids.map(id=>`<tr><th>${labels[id].split(' ')[0]}${state.fixed && state.bets.includes(id)?' ★':''}</th>
        <td>${time(card(id).time)}</td><td>${card(id).hints}</td><td>${card(id).done?'Да':'—'}</td></tr>`).join('')}</tbody></table>
      <p class="muted">Время до верного ответа на открытой вкладке. Через минуту без действий отсчёт приостанавливается. Помощь включает разборы ошибочных попыток и открытия опоры.</p>
      <button data-action="cards">К пяти задачам</button>`;
  }
  function report() {
    const set = week ? check : [...ids,...probes];
    const final = set.filter(id=>card(id).done).length;
    return `Разведка второй части${week?' · проверка через неделю':''}. Решено ${final} из ${set.length}. Без помощи — ${set.filter(id=>card(id).done && !card(id).hints).length}. ` +
      set.map(id=>`${labels[id]} — ${card(id).done?'готово':'в работе'}, обращений за помощью ${card(id).hints}`).join('. ');
  }
  function passport() {
    return `<section class="card"><h2>Паспорт попытки</h2><p>${report()}</p>
      <button data-action="copy">Скопировать результат</button><p aria-live="polite" id="copy-note"></p>
      <h3>Объясни за 20 секунд</h3><p>${week?'Почему при выносе квадрата из логарифма возникает модуль?':'Как изменить свой пример из №19а, сохранив сумму и делимость всех соседних пар? Проверь порядок чисел.'}</p>
      <p>${week?'<a href="part2-recon.html">К основной разведке</a>':`Через 5–7 дней <a href="part2-recon.html?mode=week-check">пройди две задачи без образца</a>.`}</p>
      </section>`;
  }
  function render(heading=false) {
    let content;
    if (week) content = '<h2>Проверка через неделю</h2>'+check.map(exercise).join('')+(complete(check)?passport():'');
    else if (state.page==='cards') content = cards();
    else if (state.page==='mirror') content = summary()+'<h2>Две новые задачи</h2>'+probes.map(exercise).join('')+
      (complete(probes)?'<button class="primary" data-action="passport">Открыть паспорт попытки</button>':'');
    else if (state.page==='passport') content = passport()+'<button data-action="mirror">Назад к пробам</button>';
    else content = intro();
    root.innerHTML = content + (!local?'<p>Хранилище браузера недоступно. После перезагрузки черновик исчезнет.</p>':'') +
      (state.page!=='start' || week ? '<details><summary>Новая попытка</summary><p>Текущие ответы в этом режиме будут удалены.</p><button data-action="restart">Начать заново</button></details>':'');
    if (heading) root.scrollIntoView({block:'start'});
    save();
  }
  function change(action) {
    tick();
    state.page=action;
    const url = new URL(location.href);
    url.searchParams.delete('view');
    if (action==='cards') url.searchParams.set('task',state.current);
    else url.searchParams.delete('task');
    history.replaceState(null,'',url);
    render(true);
  }
  function respond(id, message, extra=false) {
    const c = card(id);
    tick();
    if (message && checkOnly) message = 'Пока неверно. Проверь условие и попробуй ещё раз.';
    c.msg = message;
    if (message) {
      if (!extra) { c.errors++; if (!checkOnly) c.hints++; }
      const feedback = root.querySelector(`[data-card="${id}"] [role=status]`);
      feedback.textContent = message;
      feedback.hidden = false;
      save();
      feedback.scrollIntoView({block:'nearest'});
      return;
    }
    if (extra) c.bonusDone = true;
    else if (choices[id] && ++c.stage < (id==='15'?3:choices[id].length)) {
      c.selected = undefined;
      c.help = false;
    } else {
      c.done = true;
    }
    render();
    root.querySelector(`[data-card="${id}"]`).scrollIntoView({block:'start'});
  }
  root.addEventListener('input', e => {
    const form = e.target.form;
    if (!form) return;
    card(form.dataset.id)[form.dataset.extra==='true'?'more':'answer'] = e.target.value;
    save();
  });
  root.addEventListener('submit', e => {
    e.preventDefault();
    const form = e.target;
    const id = form.dataset.id, extra = form.dataset.extra==='true';
    const c = card(id);
    c[extra?'more':'answer'] = form.elements.answer.value;
    respond(id,errorFor(id,c,extra),extra);
  });
  root.addEventListener('toggle', e => {
    const el = e.target;
    if (!el.isConnected) return;
    if (el.dataset.help) {
      const c = card(el.dataset.help);
      if (el.open && !c.help) c.hints++;
      c.help = el.open;
    }
    if (el.hasAttribute('data-more')) card(state.current).open=el.open;
    save();
  },true);
  root.addEventListener('click', async e => {
    const button = e.target.closest('button');
    if (!button || button.form && button.type==='submit') return;
    const {action,bet,task,option,axis:part} = button.dataset;
    const id = state.current, c = card(id);
    if (bet) {
      if (state.bets.includes(bet)) state.bets = state.bets.filter(n=>n!==bet);
      else if (state.bets.length<3) state.bets.push(bet);
      render();
      root.querySelector(`[data-bet="${bet}"]`).focus({preventScroll:true});
    } else if (action==='begin') {
      state.fixed=true;
      state.current=state.bets[0];
      change('cards');
    } else if (task || action==='next') {
      state.current=task || ids.find(n=>!card(n).done);
      change('cards');
    } else if (option!==undefined) {
      c.selected=Number(option);
      button.parentElement.querySelectorAll('[data-option]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      respond(id,choices[id][c.stage][2][c.selected]);
    } else if (action==='no') {
      respond(id,'Проверь начало ряда 1, 2, 4. Как продолжить его до пяти чисел и подогнать сумму под 40?');
    } else if (part!==undefined) {
      const i=Number(part);
      c.axis = c.axis.includes(i) ? c.axis.filter(x=>x!==i) : [...c.axis,i];
      c.msg = '';
      render();
      root.querySelector(`[data-axis="${part}"]`).focus({preventScroll:true});
    } else if (action==='checkAxis') {
      const wrong = c.axis.find(i=>!needed.includes(i));
      const missing = needed.find(i=>!c.axis.includes(i));
      let msg;
      if (wrong===7) msg='Проверь аргумент первого логарифма в точке 2.';
      else if (wrong!==undefined) msg=`Проверь ${axisLabels[wrong]}. ${wrong%2?'Все ли выражения определены?':'Подставь внутреннюю точку и проверь ОДЗ и знак дроби.'}`;
      else if (missing!==undefined) msg=missing%2?'В каких точках числитель равен нулю? Проверь знак неравенства.':'Проверь оставшиеся интервалы по одной внутренней точке.';
      respond(id,msg);
    } else if (action==='copy') {
      const notice = document.getElementById('copy-note');
      try { await navigator.clipboard.writeText(report()); notice.textContent='Результат скопирован.'; }
      catch { notice.textContent='Скопируй текст паспорта вручную.'; }
    } else if (action==='restart') {
      if (week) { check.forEach(k=>delete state.cards[k]); render(true); }
      else { const old = state.cards; state=fresh(); check.forEach(k=>state.cards[k]=old[k]); change('start'); }
    } else if (action) change(action);
  });
  const lines = ['CM ⟂ ______, AA₁ ⟂ ______. Вывод по признаку перпендикулярности', 'ОДЗ, числовая ось и ответ', 'Сумма процентов по годам и ставка', 'Обоснование окружности и общая дуга', 'Пример и проверка всех условий'];
  document.getElementById('recon-paper').innerHTML = `<h1>Разведка второй части ЕГЭ</h1><p>Имя и класс ______________________</p>`+
    (week?'<p>Проверка через неделю</p>':'<p>За минуту выбери и обведи три номера для быстрого старта.　14а　15　16　17а　19а</p>')+
    (week?check:ids).map((id,i)=>`<section><b>${labels[id]}</b> · ${prompts[id]}<p>${week?'Решение':lines[i]}</p></section>`).join('')+
    '<p>С чего начнёшь в следующий раз? ____________________________________</p><p>mathexam.space/ege-profil/</p>';
  render();
})();
