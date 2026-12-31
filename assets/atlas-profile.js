// Home exercises use the course's own catalogue. In particular, № 16 is in START.
import '../ege-profil/exam-map.js';
import {steps} from './atlas-profile-steps.js';

const exam = window.ProfileExamMap;
// These small illustrations belong to the links. Load the interactive models on demand.
const workshops = new Map([
  [14, {name:'Угол с плоскостью', short:'Угол', sketch:
    `<path d="M4 51H56L76 21H24Z" fill="#bce5db"/>
    <path d="M18 43L58 37V5" stroke="#142e42" stroke-dasharray="4 3"/>
    <path d="M50 38.2V30.2L58 29" stroke="#142e42"/>
    <path d="M18 43L58 5" stroke="#b85219" stroke-width="3"/>
    <path d="M29 32.55Q34 36 33 40.75" stroke="#b85219"/>`}],
  [17, {name:'Площади в трапеции', short:'Площади', sketch:
    `<path d="M26 8H54L40 20Z" fill="#f4be83" stroke="none"/>
    <path d="M5 50H75L40 20Z" fill="#bce5db" stroke="none"/>
    <path d="M5 50L26 8H54L75 50Z"/>
    <path d="M5 50L54 8M26 8L75 50" stroke="#142e42"/>
    <circle cx="40" cy="20" r="3.5" fill="#b85219" stroke="#fff" stroke-width="1"/>`}],
  [18, {name:'Параметр на отрезке', short:'Параметр', sketch:
    `<path d="M10 8Q40 88 70 8" stroke-width="3"/>
    <path d="M5 38H75" stroke="#b85219" stroke-width="2.5"/>
    <g fill="#142e42" stroke="#fff" stroke-width="1.5">
      <circle cx="25" cy="38" r="4.5"/><circle cx="55" cy="38" r="4.5"/>
    </g>`}],
  [19, {name:'Как доказать максимум', short:'Максимум', sketch:
    `<g transform="rotate(-12 24 29)">
      <rect x="9" y="8" width="30" height="42" rx="5" fill="#fff"/>
      <text x="24" y="38" stroke="none" fill="#06665c">5</text>
    </g>
    <g transform="rotate(10 56 27)">
      <rect x="41" y="6" width="30" height="42" rx="5" fill="#fff0d8" stroke="#b85219"/>
      <text x="56" y="36" stroke="none" fill="#923a0b">6</text>
    </g>`}]
]);

function practiceURL(n, stage, {method,card,sheet} = {}) {
  const url = new URL(location.href);
  url.searchParams.set('ege', n);
  if (stage) url.searchParams.set('proof', stage);
  else url.searchParams.delete('proof');
  for (const [k,v] of Object.entries({method,card,sheet})) {
    if (v) url.searchParams.set(k, v);
    else url.searchParams.delete(k);
  }
  return url.pathname + url.search + '#10-11';
}

function diagram(n) {
  const ink = '#142e42', sea = '#06665c', rust = '#b85219';
  const svg = (label, drawing) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 150" role="img" aria-label="${label}" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui, sans-serif" font-size="16" text-anchor="middle">${drawing}</svg>`;
  const line = (d, color = sea, width = 2, dash = '') =>
    `<path d="${d}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const text = (x, y, value, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${ink}">${value}</text>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.7" fill="${ink}"/>`;

  if (n === 1 || n === 17) {
    const triangle = line('M160 20L115 128H205Z') +
      text(160, 15, 'A') + text(103, 134, 'B') + text(217, 134, 'C');
    if (n === 1) {
      return svg('Треугольник ABC. AB и AC равны 13, BC равно 10. Высота AH перпендикулярна BC.',
        triangle + line('M160 20V128', rust, 2.3) + line('M150 128V118H160', ink, 1.7) +
        text(119, 76, '13') + text(201, 76, '13') + text(160, 146, '10') + text(172, 122, 'H'));
    }
    return svg('Треугольник ABC. M — середина AB. Точка N лежит на AC. Отрезок MN параллелен BC.',
      '<path d="M160 20L137.5 74H182.5Z" fill="#06665c" fill-opacity=".09"/>' + triangle +
      line('M137.5 74H182.5', rust, 2.3) + dot(137.5, 74) + dot(182.5, 74) +
      line('M142.75 44.5l12 5M120.25 98.5l12 5M157 69l6 5-6 5M157 123l6 5-6 5', ink, 1.8) +
      text(122, 79, 'M') + text(198, 79, 'N'));
  }

  if (n === 2) {
    // Одинаковый масштаб по обеим осям. Начало координат в (159, 66).
    let grid = '';
    for (let i = 0; i <= 10; i++) grid += `M${107 + i * 13} 14v130M107 ${14 + i * 13}h130`;
    return svg('На координатной плоскости вектор направлен от A с координатами (−2; 3) к B с координатами (4; −5).',
      `<g opacity=".14">${line(grid, sea, 1)}</g>` +
      line('M99 66H248m-6-4 6 4-6 4M159 144V5m-4 6 4-6 4 6', ink, 1.5) +
      text(260, 71, 'x') + text(145, 15, 'y') + text(147, 84, '0') +
      line('M133 27H211V131', sea, 1.8, '5 4') + line('M202 27V36H211', sea, 1.6) +
      line('M133 27L208 127', rust, 2.6) + '<path d="M211 131L200 124L207.2 118.6Z" fill="#b85219"/>' +
      dot(133, 27) + text(123, 30, 'A(−2; 3)', 'end') + text(220, 136, 'B(4; −5)', 'start'));
  }

  if (n === 3 || n === 14) {
    // Оси на чертеже: AB/4 = (15, 0), BC/3 = (10, −10), CC₁/12 = (0, −7.5).
    // Две внутренние стороны каждого квадрата идут вдоль проекций лучей в B и C.
    return svg('Прямоугольный параллелепипед с основанием ABCD. AB равно 4, BC равно 3, CC₁ равно 12. Проведены диагонали AC и AC₁.',
      '<path d="M116 128H176L206 98H146Z" fill="#06665c" fill-opacity=".09"/>' +
      line('M116 128L146 98H206M146 98V8', sea, 1.5, '4 4') +
      line('M116 128H176L206 98V8H146L116 38ZM116 38H176L206 8M176 38V128') +
      line('M116 128L206 98', ink, 1.8, '5 3') + line('M116 128L206 8', rust, 2.5) +
      line('M164 128L172 120H184M188 104V96.5L206 90.5', ink, 1.7) +
      text(104, 134, 'A') + text(179, 146, 'B') + text(218, 104, 'C') + text(134, 94, 'D', 'end') + text(223, 17, 'C₁') +
      text(146, 146, '4') + text(203, 128, '3') + text(224, 59, '12'));
  }
  return '';
}

// x = 2 lies at 160, and one unit on either axis measures 30 px.
function parabola(pad) {
  pad.innerHTML = `<svg viewBox="0 0 320 158" role="img">
    <g stroke="#547681" stroke-width="1.5" fill="none">
      <path d="M25 136H294l-7-4m7 4-7 4M100 152V6l-4 7m4-7 4 7"/>
      <path d="M160 136V106" stroke-dasharray="3 4"/>
    </g>
    <path d="M106 8.8 Q160 203.2 214 8.8" stroke="#06665c" fill="none" stroke-width="3"/>
    <g fill="#142e42"><text x="298" y="142">x</text><text x="83" y="16">y</text>
      <text x="84" y="153">0</text><text x="155" y="153">2</text></g>
    <g class="ap-line" fill="#9e4211"><path d="M26 136H290" stroke="#b85219" stroke-width="2.5"/>
      <text x="243" y="128">y = a</text></g>
    <g class="ap-cross" fill="#122e42" stroke="white" stroke-width="1.4"></g>
  </svg>
  <label class="at-slide">Высота прямой <input type="range" min="0" max="3" value="2" step="0.5"><output></output></label>`;
  const slider = pad.querySelector('input');
  const draw = () => {
    const a = slider.valueAsNumber, caption = 'a = ' + slider.value.replace('.', ',');
    const xs = a < 1 ? [] : a === 1 ? [2] : [2 - Math.sqrt(a - 1), 2 + Math.sqrt(a - 1)];
    const description = caption + ', точек пересечения с параболой: ' + xs.length;
    pad.querySelector('.ap-line').setAttribute('transform', 'translate(0 ' + -30*a + ')');
    pad.querySelector('.ap-cross').innerHTML = xs.map(x =>
      `<circle cx="${100+30*x}" cy="${136-30*a}" r="5"/>`).join('');
    pad.querySelector('output').textContent = caption;
    slider.setAttribute('aria-valuetext', description);
    pad.querySelector('svg').setAttribute('aria-label', description);
  };
  slider.addEventListener('input', draw);
  draw();
}

function cards(pad) {
  pad.innerHTML = `<div class="ap-cards" role="group" aria-label="Выбери карточки">
    ${Array.from({length:9}, (_,i) => `<button type="button" aria-pressed="false">${i+1}</button>`).join('')}
    </div><div class="ap-total"><span role="status">Нажимай на числа, чтобы собрать набор.</span>
    <button class="at-toggle" type="button">Сбросить</button></div>`;
  const buttons = [...pad.querySelectorAll('.ap-cards button')];
  const status = pad.querySelector('[role=status]');
  const selected = new Set();
  function draw() {
    const clashes = [...selected].filter(n => n < 5 && selected.has(10 - n));
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', selected.has(i+1));
      b.classList.toggle('ap-clash', clashes.includes(i+1) || clashes.includes(9-i));
    });
    status.textContent = !selected.size ? 'Нажимай на числа, чтобы собрать набор.' :
      clashes.length ? 'Убери одно число из каждой пары: ' + clashes.map(n => n + ' + ' + (10-n)).join(', ') + '.' :
      'В наборе ' + selected.size + ' из 9. Запретных пар нет.';
  }
  buttons.forEach((b,i) => b.addEventListener('click', () => {
    if (selected.has(i+1)) selected.delete(i+1);
    else selected.add(i+1);
    draw();
  }));
  pad.querySelector('.at-toggle').addEventListener('click', () => { selected.clear(); draw(); });
}

function example(item) {
  const n = item.number, data = steps[n], drawing = diagram(n);
  const el = document.createElement('article');
  el.innerHTML = `<p class="at-meta">№ ${n} <span>/</span> Первый шаг</p>
    <h2>${item.title}</h2><p class="at-question">${data.question}</p>
    <div class="at-pad" ${drawing || n===18 || n===19 ? '' : 'hidden'}>${drawing}</div>
    <div class="ap-choices" role="group" aria-label="Выбери один ответ">
      ${data.choices.map(answer => `<button type="button" aria-pressed="false">${answer}</button>`).join('')}
    </div><div class="ap-feedback" role="status"></div>`;
  const pad = el.querySelector('.at-pad');
  if (n === 18) parabola(pad);
  if (n === 19) cards(pad);
  const buttons = [...el.querySelectorAll('.ap-choices button')];
  const feedback = el.querySelector('.ap-feedback');
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    const ok = i === data.correct;
    feedback.classList.toggle('ap-good', ok);
    feedback.textContent = (ok ? 'Верный шаг. ' : 'Попробуй ещё. ') + data.feedback[i];
    el.querySelectorAll('details').forEach(section => { section.open = false; });
    el.querySelector('.ap-help p').textContent = ok
      ? 'Объясни свой выбор и сравни рассуждение с разбором.'
      : data.hint;
    feedback.scrollIntoView({block:'nearest'});
  }));
  return el;
}

function addTools(el, n) {
  el.insertAdjacentHTML('beforeend', `<div class="ap-tools">
    <details class="ap-help"><summary>Подсказка</summary><p>${steps[n].hint}</p></details>
    <details><summary>Разбор</summary><p>${steps[n].solution}</p></details>
    <a href="${exam.href(n)}">Тренировать № ${n} →</a>
  </div>`);
  if (workshops.has(n)) {
    el.insertAdjacentHTML('beforeend', `<a class="ap-workshop" data-practice href="${practiceURL(n,'try')}">
      <strong>От опыта до самостоятельного решения →</strong>${workshops.get(n).name} · № ${n}
    </a>
    <a class="ap-all-topics" data-practice href="${practiceURL(n,'topics')}">Все пять тем № ${n} и практика вперемешку →</a>`);
  }
}

export function mount(page) {
  const tangent = page.querySelector('article');
  const picker = document.createElement('div');
  picker.className = 'ap-picker';
  picker.innerHTML = `<div class="ap-heading">
      <h2>Профильный ЕГЭ</h2>
      <span>От опыта до доказательства</span>
      <label class="ap-by-topic">По теме
        <select aria-label="Выбрать задание по теме">
          ${exam.entries.map(t => `<option value="${t.number}">№ ${t.number} · ${t.title}</option>`).join('')}
        </select>
      </label>
    </div>
    <a class="ap-resume" data-practice hidden></a>
    <nav class="ap-lessons" aria-label="От опыта до доказательства">
      ${[...workshops].map(([n, {name,short,sketch}]) =>
        `<a data-practice href="${practiceURL(n,'try')}" aria-label="№ ${n} · ${name}">
          <svg aria-hidden="true" focusable="false" viewBox="0 0 80 56" fill="none" stroke="#06665c"
            stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" text-anchor="middle">${sketch}</svg>
          <span><b>№ ${n} →</b><span>${name}</span><small>${short}</small></span>
        </a>`).join('')}
    </nav>
    <a class="ap-all-topics" data-practice href="${practiceURL(14,'topics')}">Выбрать из 20 тем →</a>
    <div class="ap-numbers" role="group" aria-label="Номер задания">
      ${exam.entries.map(t => `<button type="button" title="${t.title}" aria-label="№ ${t.number} · ${t.title}">${t.number}</button>`).join('')}
    </div>`;
  const menu = picker.querySelector('select');
  const resume = picker.querySelector('.ap-resume');
  const numbers = [...picker.querySelectorAll('button')];
  const examples = new Map([[8, tangent]]);
  const pairs = {
    1:[17, 'Тот же треугольник. Как изменится площадь?'],
    17:[1, 'Найди высоту исходного треугольника'],
    3:[14, 'Та же фигура. Найди угол с основанием'],
    14:[3, 'Найди длину диагонали этого параллелепипеда'],
    8:[12, 'Где производная помогает найти минимум?'],
    12:[8, 'Посмотри, как возникает производная'],
    11:[18, 'Сколько точек пересечения останется, если двигать прямую?'],
    18:[11, 'Найди точки пересечения прямой и параболы']
  };
  const host = document.createElement('div');
  host.className = 'ap-work';
  tangent.before(picker, host);
  host.append(tangent);
  const sidebar = page.querySelector('.at-aside');
  sidebar.querySelector('h2').insertAdjacentHTML('afterend',
    '<p><a href="/ege-profil/masterskaya/">Мастерская решений. Опыты и разборы →</a></p>');
  tangent.querySelector('.at-meta').innerHTML = '№ 8 <span>/</span> Производная';
  addTools(tangent, 8);
  const related = document.createElement('button');
  related.type = 'button';
  related.className = 'ap-pair';
  related.addEventListener('click', () => {
    choose(pairs[active][0]);
    numbers[active-1].focus({preventScroll:true});
    picker.scrollIntoView({block:'start'});
  });
  const notice = document.createElement('p');
  notice.className = 'ap-notice';
  notice.setAttribute('role','status');
  let active, version = 0;
  function choose(n, remember = true) {
    if (remember) {
      version++;
      notice.textContent = '';
      history.replaceState(history.state, '', practiceURL(n));
    }
    menu.value = String(n);
    if (active === n) return;
    const item = exam.get(n);
    if (!item) return;
    if (!examples.has(n)) {
      const task = example(item);
      addTools(task, n);
      examples.set(n, task);
    }
    host.replaceChildren(examples.get(n));
    if (pairs[n]) {
      related.textContent = '№ ' + pairs[n][0] + ' · ' + pairs[n][1] + ' →';
      host.append(related);
    }
    numbers.forEach((b,i) => {
      b.setAttribute('aria-pressed', i+1 === n);
      b.tabIndex = i+1 === n ? 0 : -1;
    });
    active = n;
    if (remember && innerWidth <= 760 && picker.getBoundingClientRect().top > 100)
      picker.scrollIntoView({block:'start'});
  }
  menu.addEventListener('change', () => choose(Number(menu.value)));
  numbers.forEach((button, i) => {
    button.addEventListener('click', () => choose(i+1));
    button.addEventListener('keydown', e => {
      const last = numbers.length - 1;
      const next = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:last}[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const j = (next + numbers.length) % numbers.length;
      choose(j+1);
      numbers[j].focus();
    });
  });
  // Keep the original question and the student's work in memory between stages.
  let library, routes;
  // Only the validated route belongs in the continue link and help history.
  // Ordinary navigation keeps unrelated query parameters from the original URL.
  function rememberView(n, params, root) {
    const {kind,stage,method,card,sheet} = routes.readRoute(n, params);
    const saved = new URLSearchParams({ege:n, proof:kind === 'lesson' ? stage : kind});
    let title;
    if (kind === 'pair') {
      saved.set('proof',stage);
      title = stage === 'pair-a' ? 'Практикум А' : 'Практикум Б';
    } else if (kind === 'mix') {
      saved.set('card',card);
      title = 'Задача ' + card + ' из 15';
    } else if (kind === 'sheet') {
      saved.set('sheet',sheet);
      title = 'Лист ' + sheet;
    } else if (kind === 'topics') {
      title = 'Все пять тем';
    } else {
      if (method) saved.set('method',method);
      const name = stage === 'quick' ? 'Короткая задача' :
        routes.lessonStages(n,method).find(([id]) => id === stage)?.[1];
      title = method ? root.querySelector('h2').textContent + ' · ' + name : name;
    }
    resume.href = location.pathname + '?' + saved + '#10-11';
    resume.textContent = `Продолжить № ${n} · ${title}\u00a0→`;
    resume.hidden = false;
  }
  const panel = document.createElement('section');
  panel.className = 'pw';
  panel.hidden = true;
  page.prepend(notice, panel);
  async function fromAddress(focus = false) {
    const request = ++version;
    panel.querySelector('.pw-reference-box[open]')?.close();
    const params = new URLSearchParams(location.search);
    const n = exam.get(params.get('ege'))?.number || 8;
    const stage = params.get('proof');
    choose(n, false);
    notice.textContent = '';
    if (workshops.has(n) && stage) {
      try {
        notice.textContent = 'Загружаем задание № ' + n + '…';
        if (!library) {
          const [{createLibrary}, catalogue] = await Promise.all([
            import('./profile-workshops/library.js'), import('./profile-workshops/catalog.js')
          ]);
          if (request !== version) return;
          routes = catalogue;
          library = createLibrary(practiceURL, exam);
        }
        const loadView = await library.prepare(n, params, history.state?.proofReturn);
        if (request !== version) return;
        notice.textContent = '';
        if (loadView) {
          const root = loadView();
          rememberView(n, params, root);
          if (panel.firstChild !== root) panel.replaceChildren(root);
          picker.hidden = host.hidden = sidebar.hidden = true;
          panel.hidden = false;
          if (location.hash === '#10-11' && !page.hidden) {
            if (focus) root.querySelector('h2').focus({preventScroll:true});
            panel.scrollIntoView({block:'start'});
          }
          return;
        }
      } catch {
        if (request !== version) return;
        notice.textContent = 'Не удалось открыть занятие. Обнови страницу или продолжи в курсе ниже.';
      }
    }
    const returning = !panel.hidden;
    panel.hidden = true;
    picker.hidden = host.hidden = sidebar.hidden = false;
    if ((focus || returning) && !page.hidden) {
      const target = returning ? resume : numbers[n-1];
      target.focus({preventScroll:true});
      picker.scrollIntoView({block:'start'});
    }
  }
  page.addEventListener('click', event => {
    const link = event.target.closest('a[data-practice]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey ||
        event.altKey || event.metaKey) return;
    event.preventDefault();
    if (link.matches('.pw-resume') && history.state?.proofReturn && history.length > 1) {
      history.back();
      return;
    }
    // Keep each stage in history so Back returns to the previous draft.
    // During a help detour, Back and the resume link both lead to its source.
    if (link.href !== location.href) {
      if (history.state?.proofReturn && link.closest('.pw-stages,.pw-bottom'))
        history.replaceState(history.state, '', link.href);
      else {
        const state = {...history.state};
        delete state.proofReturn;
        if (link.closest('.pw-signal')) {
          // Back and Forward restore the origin of this particular help request.
          // Never store form values, unrelated query parameters or any user text.
          state.proofReturn = new URL(resume.href).searchParams.toString();
        }
        history.pushState(state, '', link.href);
      }
    }
    fromAddress(true);
  });
  fromAddress();
  window.addEventListener('popstate', () => {
    // Restoring a task removes the focused control. Treat browser history
    // like an in-workshop link without stealing focus from other grade tabs.
    fromAddress(!panel.hidden && location.hash === '#10-11');
  });
}
