// Keep the one-click practice links as the default, including without JS.
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const grid = document.querySelector('.profile-numbers');
  const buttons = document.querySelectorAll('[data-guide]');
  const numbers = [...grid.querySelectorAll('a')];
  const links = numbers.map(a => a.getAttribute('href'));

  function choose(mode) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.guide === mode)));
    grid.hidden = mode === 'help';
    get('guide-help').hidden = mode !== 'help';
    numbers.forEach((a, i) => {
      a.setAttribute('href', mode === 'plan' ? '#number-' + (i + 1) : links[i]);
    });
  }
  buttons.forEach(button => button.onclick = () => choose(button.dataset.guide));
  // Restore direct links before strategy.js applies the teacher's clean=1.
  // A fragment alone would keep ?c=… in a copied link. Give the return
  // and the separate finance worksheet the same clean URLs as the course.
  const extraLinks = [...document.querySelectorAll(
    '.number-plan a[href="#profile-top"], .number-plan a[href="/docs/exam-lab/profile16-repayment-plans.html"]'
  )].map(a => [a, a.getAttribute('href')]);
  const query = new URLSearchParams(location.search);
  document.addEventListener('ege:teacher', event => {
    choose('solve');
    const clean = event.detail || query.has('c') || query.get('clean') === '1';
    for (const [a, raw] of extraLinks) {
      if (!clean) a.setAttribute('href', raw);
      else {
        const target = new URL(raw, location.href);
        target.search = '?clean=1';
        a.setAttribute('href', target.pathname + target.search + target.hash);
      }
    }
  }, true);
  document.querySelector('.guide-switch').hidden = false;
  get('guide-help').hidden = true;

  function openPlan() {
    const match = /^#number-([1-9]|1[0-9])$/.exec(location.hash);
    if (!match) return;
    const card = get('number-' + match[1]);
    if (card.hidden) {
      const area = get('study-area');
      area.value = '';
      area.dispatchEvent(new Event('change'));
    }
    const plan = card.querySelector('.number-plan');
    plan.open = true;
    if (match[1] === '17') get('trapezoid-demo').open = true;
    if (match[1] === '18') get('level-demo').open = true;
    card.scrollIntoView({block:'start',behavior:'instant'});
    plan.querySelector('summary').focus({preventScroll:true});
  }
  window.addEventListener('hashchange', openPlan);
  document.addEventListener('click', event => {
    if (location.hash && event.target.closest('a')?.getAttribute('href') === location.hash) openPlan();
  });
  openPlan();

  const plans = [...document.querySelectorAll('.number-plan')];
  // Separate from scored work and from the 14 legacy checkboxes. Each record
  // is independent, so changes in another tab cannot erase the entire map.
  const dates = new Map();
  const marks = new Set();
  const loaders = new Map();
  const maxPoints = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3, 2, 2, 3, 4, 4];
  const totals = get('plan-totals');
  const day = (stamp, offset) => {
    const date = new Date(stamp);
    date.setHours(0,0,0,0);
    date.setDate(date.getDate() + offset);
    return date;
  };
  const format = date => date.toLocaleDateString('ru-RU', {day:'numeric',month:'long'});
  function schedule() {
    const box = get('due-numbers');
    box.replaceChildren();
    const weight = [...dates.keys()].reduce((sum, n) => sum + maxPoints[n - 1], 0);
    totals.hidden = marks.size === 0;
    totals.textContent = 'Отмечено номеров — ' + marks.size + ' из 19. К повторению — ' + dates.size + '.';
    if (weight) totals.textContent += ' Максимум за номера к повторению при полном решении — ' +
      weight + ' из 32 первичных баллов. Это ориентир для планирования. Решения здесь не оценивались.';
    for (const [n,stamp] of [...dates].sort((a,b) => a[1]-b[1])) {
      const first = day(stamp,2), second = day(stamp,7);
      const a = document.createElement('a');
      a.href = '#number-' + n;
      a.textContent = '№' + n + ' · ' + format(first) + ' и ' + format(second);
      if (Date.now() >= first) a.textContent += ' · можно повторить';
      box.append(a);
    }
  }
  plans.forEach((plan, i) => {
    const n = i + 1;
    const log = plan.querySelector('.plan-log');
    const share = document.createElement('button');
    share.type = 'button';
    share.hidden = true;
    share.className = 'plan-share';
    // In a clean session strategy.js has already rooted the practice links.
    const target = new URL(links[i], document.querySelector('link[rel="canonical"]').href);
    share.dataset.classShare = target.pathname + target.hash;
    share.dataset.classTitle = numbers[i].getAttribute('aria-label');
    share.textContent = 'Выдать №' + n + ' классу · QR';
    log.after(share);
    const key = 'ege_prof_plan_v1_' + n;
    const select = log.querySelector('select');
    const status = log.querySelector('p');
    let saved = true;
    function update(record) {
      const stamp = record?.time;
      select.value = [...select.options].some(option => option.value === record?.mark) ? record.mark : '';
      if (select.value === 'repeat' && Number.isSafeInteger(stamp) && stamp > 0 && stamp <= Date.now()) {
        dates.set(n, stamp);
        status.textContent = 'Новая задача без образца — ' + format(day(stamp,2)) +
          '. Объясни решение — ' + format(day(stamp,7)) + '.';
      } else {
        dates.delete(n);
        if (select.value === 'repeat') select.value = '';
        status.textContent = 'Личная отметка в этом браузере. На результат задачи не влияет.';
      }
      if (select.value) marks.add(n);
      else marks.delete(n);
      numbers[i].dataset.mark = select.value;
      const topic = share.dataset.classTitle;
      numbers[i].setAttribute('aria-label', select.value ? topic + '. ' + select.selectedOptions[0].textContent : topic);
      if (!saved) status.textContent += ' Хранилище недоступно. Отметка видна до закрытия страницы.';
    }
    function loadMark() {
      let record;
      try { record = JSON.parse(localStorage.getItem(key)); saved = true; }
      catch { saved = false; }
      update(record);
    }
    loaders.set(key, loadMark);
    loadMark();
    select.onchange = () => {
      const record = {mark:select.value, time:Date.now()};
      try {
        if (record.mark) localStorage.setItem(key,JSON.stringify(record));
        else localStorage.removeItem(key);
        saved = true;
      } catch { saved = false; }
      update(record);
      schedule();
    };
    log.hidden = false;
  });
  window.addEventListener('storage', event => {
    if (event.key === null) loaders.forEach(load => load());
    else if (loaders.has(event.key)) loaders.get(event.key)();
    else return;
    schedule();
  });
  schedule();

  // One unit is 18 SVG units. Both bases stay parallel, 72 units apart.
  const slider = get('shift-distance');
  const result = get('shift-result');
  function slideBase() {
    const offset = slider.valueAsNumber;
    const left = 32 + offset * 18;
    get('shift-outline').setAttribute('d', 'M32 105L' + left + ' 33h108L248 105Z');
    get('shift-top').setAttribute('transform', 'translate(' + left + ' 0)');
    result.textContent = result.dataset.format.replace('{x}', offset.toLocaleString('ru-RU')).replace('{area}', 36);
  }
  slider.addEventListener('input', slideBase);
  slideBase();
  get('shift-graph').hidden = false;

  // y = |(x - 5)^2 - 5|. Sample the curve for display only; solve for
  // intersections exactly, including a coincident pair and the tangent.
  const x = t => 140 + t * 25;
  const y = v => 136 - 11 * v;
  const points = Array.from({length:161}, (_, i) => i/20 - 4);
  points.push(-Math.sqrt(5), Math.sqrt(5));
  points.sort((a,b) => a-b);
  get('level-curve').setAttribute('d',points.map(t => x(t) + ' ' + y(Math.abs(t*t-5))).join(' L').replace(/^/,'M'));
  function plot() {
    const b = Number(get('level').value);
    const roots = new Set();
    if (b >= 0) for (const square of [5+b,5-b]) {
      if (square < 0) continue;
      roots.add(Math.sqrt(square));
      roots.add(-Math.sqrt(square));
    }
    get('level-line').setAttribute('d','M12 '+y(b)+'H269');
    get('level-points').replaceChildren(...[...roots].map(t => {
      const point = document.createElementNS('http://www.w3.org/2000/svg','circle');
      point.setAttribute('cx', x(t));
      point.setAttribute('cy', y(b));
      point.setAttribute('r','4.5');
      return point;
    }));
    const result = get('level-count');
    const locale = document.documentElement.lang || 'ru';
    const values = {count:roots.size.toLocaleString(locale), height:b.toLocaleString(locale)};
    get('level-value').value = values.height;
    result.textContent = result.dataset.template.replace(/\{(count|height)\}/g, (_, key) => values[key]);
  }
  get('level').oninput = plot;
  get('level-graph').hidden = false;
  plot();
})();

// A short diagnostic is optional. Keep every direct exam link intact.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (window.MATHEXAM_BRIDGE_OFF || self !== top ||
      ['board','clean','teacher','room','exam','embed','demo','print','learning','mode','c'].some(k=>params.has(k))) return;
  const guide = document.getElementById('guide-help');
  const grid = document.querySelector('.profile-numbers');
  if (!guide || !grid) return;
  const routes = [
    ['10-tekstovye-zadachi', 'Туда лодка шла 2 часа, обратно 3. Скорости 12 и 8 км/ч. Удастся найти среднюю скорость, просто взяв полусумму?', ['Нет','Да'],0,
     'За 5 часов пройдено 48 км. У скоростей разное время движения. Как изменится вывод при равном времени?'],
    ['13-otbor-kornej', 'Угол 30° даёт синус 0,5. Сколько ещё таких углов между 0° и 180°?', ['Два','Ни одного','Один'],2,
     'На окружности горизонталь на высоте 0,5 встречает две точки. У второй точки угол 150°.'],
    ['angle-to-proof.html','Два вписанных угла опираются на одну хорду. Вершины по разные стороны хорды. Что известно наверняка?', ['Углы равны','В сумме 180°'],1,
     'Каждый угол равен половине своей дуги. Вместе эти дуги образуют целую окружность. Проверь, перемещая точку.'],
    ['15-metod-intervalov','В дроби (x − 2)/(x − 2) сократили общий множитель. Можно теперь подставить 2?', ['Можно','Нельзя'],1,
     'В исходной записи при x = 2 знаменатель равен нулю. Сокращение сохраняет это ограничение.'],
    ['16-finansovaya-matematika','Долг 100 тыс. рублей. Внесли 30 тыс. и только затем начислили 10% на остаток. Сколько тысяч должны теперь?', ['77','80','70'],0,
     'После взноса осталось 70 тысяч. Проценты начисляют на 70. А если бы банк сначала начислил проценты?'],
    ['19-svojstva-chisel/#schools','Из группы со средним баллом 80 один ученик перешёл в группу со средним 45. При каком его балле оба средних вырастут?', ['90','40','70'],2,
     'Участник с результатом между двумя средними тянул первое среднее вниз, а второе поднимет. Хватит ли этого для поиска максимума?'],
    ['18-parametry','Сколько разных корней имеет (x − a)² = a² при a = 0?', ['Ни одного','Один','Два'],1,
     'При a = 0 остаётся x² = 0. Два выражения для корней могут давать одно и то же число. Попробуй произвольное a.']
  ];
  const more = document.createElement('details');
  const name = document.createElement('summary');
  name.textContent = 'Путаюсь в числе корней в №18';
  more.append(name);
  guide.append(more);
  const makeLink = (to,text) => {
    const a = document.createElement('a');
    a.href = '/ege-profil/'+to;
    a.textContent = text;
    return a;
  };
  guide.querySelectorAll(':scope > details').forEach((block,i)=>{
    if (!routes[i]) return;
    const [slug,task,choices,ok,why] = routes[i];
    const trial = document.createElement('div');
    trial.className = 'guide-probe';
    const cue = document.createElement('p');
    cue.textContent = task;
    trial.append(cue);
    const reply = document.createElement('p');
    reply.setAttribute('role','status');
    const explain = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Сверить рассуждение';
    const text = document.createElement('p');
    text.textContent = why;
    explain.append(summary,text);
    const cueAfterAttempt = block.querySelector(':scope > p');
    if (cueAfterAttempt) explain.append(cueAfterAttempt);
    let tried = false, assisted = false;
    explain.addEventListener('toggle', () => { if (explain.open) assisted=true; });
    const pick = choices.map((choice, n)=>{
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = choice;
      button.setAttribute('aria-pressed','false');
      button.onclick = () => {
        pick.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        if (ok === n) {
          reply.textContent = assisted || explain.open ? 'Верно после разбора. Проверь себя на другой задаче.' :
            tried ? 'Ты исправил ответ сам. Объясни свой выбор.' : 'Верно. Как объяснишь выбор?';
          pick.forEach(b=>b.disabled=true);
        } else {
          tried = true;
          reply.textContent = assisted || explain.open ? 'Перечитай рассуждение и попробуй ещё раз.' :
            'Пока не сходится. Можно исправить самостоятельно.';
        }
      };
      trial.append(button);
      return button;
    });
    const to = slug.includes('.') || slug.includes('#') ? slug : slug+'/';
    trial.append(reply,explain,makeLink(to, i===2 ? 'К чертежу №1 → №17' : i===5 ? 'К задаче о двух школах' : 'Попробовать ещё одну задачу'));
    block.querySelector('summary').after(trial);
  });
  const nav = document.createElement('nav');
  nav.className = 'guide-journeys';
  nav.setAttribute('aria-label','От первого шага к доказательству');
  const resume = document.createElement('a');
  function update() {
    resume.hidden = true;
    try {
      const list = JSON.parse(sessionStorage.getItem('mathexam.return.v1'));
      const hit = Array.isArray(list) && list.find(r => typeof r?.path==='string' &&
        /^\/ege-profil\/(?:angle-to-proof\.html|(?:start|part-two)\/index\.html(?:\?practice=[NP]\d{2}|#(?:task|lesson|work19|calm|fipi)\/[a-zA-Z0-9/_-]{1,110})|(?:[1-9]|1[0-9])-[a-z0-9-]+\/#mx-note-[123])$/.test(r.path));
      if (!hit) return;
      resume.href = hit.path;
      resume.textContent = 'Продолжить запись · '+hit.label;
      resume.hidden = false;
    } catch {}
  }
  nav.append(resume,makeLink('angle-to-proof.html','№1 → №17 · Живой чертёж'),makeLink('19-svojstva-chisel/#schools','№19 · Две школы'));
  grid.after(nav);
  document.addEventListener('ege:teacher',e=>{nav.hidden=!!e.detail;});
  update();
  addEventListener('pageshow',update);
})();
