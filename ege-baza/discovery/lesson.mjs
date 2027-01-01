import {routes, canonical, legacy, grade, norm} from './catalog.mjs';
import {lessons} from './lessons.mjs';
import {visual, labControls} from './svg-micro-labs.mjs';

const ru = {
  tabs:['Вопрос', 'Опыт', 'Задача', 'Вызов'],
  before:'Выберите ответ. Можно думать дольше 15 секунд.',
  yes:'Верно. Проверьте, почему это работает.',
  no:'У этой версии есть слабое место. Найдите его в опыте.',
  changed:'Поменяйте число и проверьте ещё раз.',
  empty:'Запишите число до конца.',
  independent:'Верно. Вы справились самостоятельно.',
  guided:'Верно. Теперь попробуйте новое условие без подсказки.',
  idle:'Самостоятельная задача пока не решена.',
  actions:{lab:'Проверить на модели →', solve:'Попробовать самому →', share:'Проверить друга →',
    another:'↻ Другое условие', submit:'Проверить', hint:'Подсказка', ref:'Лист КИМ',
    copy:'Скопировать ссылку', report:'Скопировать итог', send:'Поделиться', reset:'Ещё раз'},
  header:n => 'ЕГЭ База · №' + n,
  variant:n => 'Задача ' + n + ' из 3',
  report:({title, idea, status}) => [title, idea, status].join('\n')
};
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const button = (key, text, cls = '') => `<button type="button" class="${cls}" data-action="${key}">${text}</button>`;
const amount = (value, unit) => escape(value) + (unit ? ' ' + unit : '');
const blank = () => ({input:'', hint:false, sheet:false, result:null, mistakes:0});
export function mount(host, position, messages = ru) {
  if (!Object.hasOwn(routes, position)) throw Error('Unknown lesson');
  const params = new URLSearchParams(location.search);
  const challenge = params.get('challenge') === '1';
  const projector = !challenge && params.get('mode') === 'class';
  const standalone = host.id === 'lesson-4beat-root';
  const lesson = lessons[position], id = 'discovery-' + position;
  const url = canonical(position), friend = url + '?challenge=1', show = url + '?mode=class';
  // Isolate the mini-lesson from the host page typography and shortcut handlers.
  const root = host.shadowRoot || host.attachShadow({mode:'open'});
  const style = new URL('./lesson-4beat.css', import.meta.url);
  root.innerHTML = `<link rel="stylesheet" href="${style.href}"><article class="${projector ? 'class' : ''}"></article>`;
  const card = root.querySelector('article'), get = selector => root.querySelector(selector);
  const state = {step:0, bet:null, value:null, k:2, variant:0, work:lesson.tasks.map(blank)};
  const active = () => state.work[state.variant], task = () => lesson.tasks[state.variant];
  const solved = () => active().result?.result === 'correct';
  const action = (key, cls) => button(key, messages.actions[key], cls);
  const record = patch => {
    if (!projector && !challenge) window.EgeProgress?.record(id, {
      pos:position, title:lesson.title, href:new URL(url).pathname, ...patch
    });
  };
  record({status:'viewed'});
  function drawLab() {
    const model = visual(position, state);
    get('.board').innerHTML = model.svg;
    get('.readout').textContent = model.readout;
  }
  function lab() {
    const cfg = labControls(position, state);
    if (state.value === null) state.value = cfg.start;
    const scale = position === 12 ? `<div class="pair">${[2,3].map(k =>
      button('scale-'+k, 'Сторона в '+k+' раза меньше', k === state.k ? 'active' : '')).join('')}</div>` : '';
    return `<div class="board"></div><div class="control">
      <label for="value">${cfg.label}</label>
      <input id="value" type="range" min="${cfg.min}" max="${cfg.max}" step="${cfg.step || 1}" value="${state.value}">
      ${scale}</div><p class="readout" aria-live="polite"></p>`;
  }
  function hook() {
    const picked = state.bet !== null;
    const figure = !picked ? visual(position, state, true).svg : '';
    const result = state.bet === lesson.answer ? messages.yes : messages.no;
    return `<h1>${lesson.question}</h1>
      ${picked ? '' : `<div class="board">${figure}</div><div class="clock"></div>`}
      <div class="options">${lesson.bets.map((v,i) =>
        button('bet-'+i, amount(v,lesson.unit), picked && v === state.bet ? 'active' : '')).join('')}</div>
      ${!picked ? `<p class="note">${messages.before}</p>` :
        (challenge ? lab() + `<a class="go" href="${url}">Открыть полный урок →</a>` :
        `<p role="status">${result}</p>` + action('lab','go'))}`;
  }
  function practice() {
    const a = active(), t = task();
    const feedback = solved() ? (a.hint ? messages.guided : messages.independent) : a.result?.feedback;
    const keys = ['1','2','3','4','5','6','7','8','9','0',',','⌫'];
    return `<div class="row"><span>${messages.variant(state.variant+1)}</span>${action('another','text')}</div>
      <h1>${t.question}</h1>
      <div class="row input"><output aria-label="Ответ">${a.input || '…'}</output>${!solved() ? button('sign','±','sign') : ''}</div>
      <p role="status" class="feedback${solved() ? ' ok' : ''}">${escape(feedback || '')}</p>
      ${solved() ? action('share','go') : `
        <div class="pad">${keys.map((k,i)=>button('digit-'+i,k)).join('')}</div>
        ${action('submit','go')}
        <div class="pair">${action('hint')}${action('ref')}</div>
        ${a.hint ? '<p class="tip">'+t.hint+'</p>' : ''}`}`;
  }
  function summary() {
    const a = active();
    const status = solved() ? (a.hint ? messages.guided : messages.independent) :
      a.mistakes ? 'Ответ пока не сошёлся с условием.' : messages.idle;
    return messages.report({title:messages.header(position)+' · '+lesson.title, idea:lesson.idea,
      status:status+' Ошибок в этом варианте — '+a.mistakes+'.'});
  }
  function share() {
    const qr = window.QR?.encode(show);
    return `<h1>Проверить друга</h1><p>По ссылке откроется только вопрос. Ваши ответы останутся здесь.</p>
      <div class="pair">${action('copy','go')}${navigator.share ? action('send') : `<a class="go" href="${friend}">Открыть вызов</a>`}</div>
      <p class="summary">${escape(summary())}</p>${action('report')}
      <div class="classroom"><div>${qr ? window.QR.svg(qr,{label:'QR для показа в классе'}) : ''}</div>
      <a href="${show}">Показать опыт в классе →</a></div>
      <p role="status"></p><a href="${legacy(position)}">Перейти к задачам курса →</a>`;
  }
  function render(focus) {
    const top = challenge ? 'Проверка для друга' : projector ? 'Разбор в классе' : messages.header(position);
    const right = challenge ? '' : projector ? `<a href="${url}">Обычный режим</a>` :
      '<a href="/ege-baza/#task?pos='+position+'">К заданию №'+position+'</a>';
    const tabs = challenge ? '' : '<nav aria-label="Шаги урока">'+messages.tabs.slice(0,projector ? 2 : 4)
      .map((t,i) => button('step-'+i,t,i===state.step ? 'active' : '')).join('')+'</nav>';
    const body = [
      hook,
      () => `<h1>${lesson.question}</h1>
        ${state.bet === null ? '' : '<p class="note">Ваш ответ — '+amount(state.bet,lesson.unit)+'</p>'}
        ${lab()}${projector ? action('reset') : action('solve','go')}`,
      practice, share
    ][state.step]();
    card.innerHTML = `<header class="row"><strong>${top}</strong>${right}</header>${tabs}${body}`;
    get('nav .active')?.setAttribute('aria-current','step');
    if (get('#value')) drawLab();
    if (focus) {
      const target = get(focus) || get('h1');
      if (target.tagName === 'H1') target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
  }
  function check() {
    const a = active();
    if (solved()) return;
    const result = grade(task(), a.input);
    if (!result) {
      get('.feedback').textContent = messages.empty;
      return;
    }
    a.result = result;
    if (!solved()) a.mistakes++;
    const previous = window.EgeProgress?.read()[id];
    const answer = norm(a.input);
    record({status:solved() ? (a.hint ? 'solved_with_hint' : 'solved_independent') : 'needs_review',
      answer, variant:state.variant, firstAttemptValue:previous?.firstAttemptValue ?? answer,
      lastAttemptValue:answer, usedHint:a.hint, usedRefSheet:a.sheet, reason:result.result});
    render(solved() ? '[data-action="share"]' : '[data-action="submit"]');
  }
  function type(key) {
    const a = active();
    if (solved()) return;
    if (a.result) {
      a.result = null;
      if (key !== '⌫' && key !== '±') a.input = '';
    }
    if (key === '⌫') a.input = a.input.slice(0,-1);
    else if (key === '±') a.input = a.input.startsWith('-') ? a.input.slice(1) : '-'+a.input;
    else if (a.input.length < 10 && !(key === ',' && a.input.includes(','))) {
      if (key === ',' && (!a.input || a.input === '-')) a.input += '0';
      a.input += key;
    }
    get('output').textContent = a.input || '…';
    get('.feedback').textContent = '';
  }
  function keyboard(e) {
    if (state.step !== 2 || solved() || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented ||
        (!standalone && !root.activeElement) || document.querySelector('dialog[open]')) return;
    const k = {Backspace:'⌫', '-':'±', '.':','}[e.key] || e.key;
    if (/^[0-9,±⌫]$/.test(k)) {
      e.preventDefault();
      type(k);
      if (e.key !== 'Backspace') get('[data-action="submit"]').focus({preventScroll:true});
    } else if (k === 'Enter' && !root.activeElement?.matches('button,a')) {
      e.preventDefault();
      check();
    }
  }
  async function copy(key) {
    const data = key === 'report' ? summary() : friend;
    try {
      if (key === 'send') await navigator.share({url:friend, title:lesson.title});
      else {
        await navigator.clipboard.writeText(data);
        get('[role=status]').textContent = 'Скопировано';
      }
    } catch (error) {
      if (error.name !== 'AbortError' && state.step === 3) get('[role=status]').textContent = data;
    }
  }
  card.oninput = e => {
    if (e.target.id !== 'value') return;
    state.value = Number(e.target.value);
    drawLab();
  };
  card.onclick = e => {
    const k = e.target.closest('button')?.dataset.action;
    if (!k) return;
    const [command, i] = k.split('-');
    const a = active();
    switch (command) {
      case 'step': state.step = Number(i); break;
      case 'bet':
        state.bet = lesson.bets[i];
        state.value = null;
        record({hookBet:String(state.bet),hookCaught:state.bet !== lesson.answer});
        break;
      case 'scale': state.k = Number(i); return render('[data-action="'+k+'"]');
      case 'lab': state.step = 1; break;
      case 'solve': state.step = 2; break;
      case 'share': state.step = 3; break;
      case 'reset': Object.assign(state,{step:0,bet:null,value:null,k:2}); break;
      case 'another': state.variant = (state.variant+1)%lesson.tasks.length; break;
      case 'digit': return type(e.target.textContent);
      case 'sign': return type('±');
      case 'submit': return check();
      case 'hint': a.hint = true; record({usedHint:true}); return render('[data-action="hint"]');
      case 'ref':
        if (!window.EgeKim) { location.href = '/ege-baza/kim/?task='+position; return; }
        a.sheet = true;
        record({usedRefSheet:true});
        return window.EgeKim.open(position, {summary:task().question});
      case 'copy': case 'send': case 'report': return copy(k);
    }
    render(command === 'bet' ? (challenge ? '#value' : '[data-action="lab"]') : 'h1');
  };
  render();
  window.addEventListener('keydown',keyboard);
  return () => {
    window.removeEventListener('keydown',keyboard);
    root.replaceChildren();
  };
}
