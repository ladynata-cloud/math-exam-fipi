import {modes, completeNumber, evaluate, bridgeUrl} from './bank.mjs';
import {titles, exercises, drills, feedback} from './ru.mjs';
import {diagram, busExperiment} from './figures.mjs';
import {restore, save, recordResults} from './state.mjs';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const projector = query.get('mode') === 'class' || query.get('clean') === '1';
const requested = projector && query.has('set') ? query.get('set') : query.get('mode');
const focus = query.get('resume') === '1' ? query.get('focus') : '';
const fromFocus = Object.keys(modes).find(key => modes[key].some(item => item.id === focus));
const mode = fromFocus || (requested === 'express' ? 'base' : requested);
const items = Object.hasOwn(modes, mode) ? modes[mode] : null;
const number = value => value.replace('-', '−');
const blank = () => ({index:0, answers:items.map(() => ''), usedRef:items.map(() => false), complete:false});
let state;

function show(section) {
  for (const node of document.querySelectorAll('main > section')) node.hidden = node.id !== section;
  window.scrollTo(0, 0);
  $(section).querySelector('h1').focus({preventScroll:true});
}

function showQuestion(index, write = false) {
  if (write) {
    const current = state.answers[state.index];
    if (current && !completeNumber(current)) return incomplete();
  }
  state.index = index;
  if (write) save(mode, state);
  const item = items[index];
  const text = exercises[item.id];
  $('counter').textContent = `Вопрос ${index + 1} из ${items.length} · №${item.pos}`;
  $('question').innerHTML = text.question + (text.formula ? `<span class="formula">${text.formula}</span>` : '');
  $('picture').innerHTML = diagram(text.figure);
  $('next').textContent = index < items.length - 1 ? 'Ответить →' : 'К проверке →';
  $('reference').hidden = !window.EgeKim;
  $('reference').onclick = () => {
    window.EgeKim.open(item.pos, {summary: [text.question, text.summary || text.formula].filter(Boolean).join(' ')});
    state.usedRef[index] = true;
    save(mode, state);
  };
  update();
  show('quiz');
}

function update() {
  $('response').textContent = number(state.answers[state.index]);
  $('notice').textContent = '';
  [...$('steps').children].forEach((button, index) => {
    const raw = state.answers[index];
    const filled = completeNumber(raw);
    button.classList.toggle('filled', filled);
    button.toggleAttribute('data-partial', !!raw && !filled);
    button.setAttribute('aria-label', `Вопрос ${index + 1}, ${filled ? 'ответ есть' : raw ? 'допиши число' : 'без ответа'}`);
    if (state.index === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}

function enter(key) {
  let current = state.answers[state.index];
  if (key === 'Backspace') current = current.slice(0,-1);
  else if (key === 'Delete') current = '';
  else if (key === '-') current = current.startsWith('-') ? current.slice(1) : '-' + current;
  else if (key === ',' || key === '.') {
    if (current.includes(',')) return;
    current += /\d/.test(current) ? ',' : '0,';
  } else if (/^\d$/.test(key)) current += key;
  else return;
  if (current.length > 12) {
    $('notice').textContent = 'В ответ помещается 12 знаков.';
    return;
  }
  state.answers[state.index] = current;
  update();
  save(mode, state);
}

function incomplete() {
  $('notice').textContent = 'Допиши число или нажми «Пропустить».';
  $('response').focus({preventScroll:true});
}

function advance(skip) {
  if (skip) state.answers[state.index] = '';
  else if (!completeNumber(state.answers[state.index])) return incomplete();
  if (state.index === items.length - 1) review();
  else showQuestion(state.index + 1, true);
}

function review() {
  const partial = state.answers.findIndex(raw => raw !== '' && !completeNumber(raw));
  if (partial !== -1) {
    if (state.index !== partial) showQuestion(partial);
    return incomplete();
  }
  save(mode, state);
  $('answers').replaceChildren();
  items.forEach((item, index) => {
    const button = document.createElement('button');
    const raw = state.answers[index];
    if (!raw) button.className = 'empty';
    button.innerHTML = `<span>№${item.pos} · ${exercises[item.id].title}</span><b>${number(raw) || 'Пропуск'}</b>`;
    button.onclick = () => showQuestion(index, true);
    $('answers').append(button);
  });
  show('review-screen');
}

function results() {
  return items.map((item, i) => ({
    item, raw:state.answers[i], usedRef:state.usedRef[i], result:evaluate(item, state.answers[i])
  }));
}

function reportCard({item, raw, usedRef, result}) {
  const card = document.createElement('article');
  card.className = 'result';
  card.id = item.id;
  card.tabIndex = -1;
  const data = exercises[item.id];
  const right = result.kind === 'correct';
  const skipped = result.kind === 'skipped';
  const explanation = result.id === 'onlyFive'
    ? feedback.onlyFive.replace('{sum}', [...raw].reduce((sum,d) => sum + Number(d), 0))
    : feedback[result.id] || data.hint;
  const entry = raw ? `<div class="entered${right ? '' : ' wrong'}">Твой ответ · ${number(raw)}${usedRef ? ' · со справочником' : ''}</div>` : '';
  card.innerHTML = `<h3>№${item.pos} · ${data.title}</h3>${entry}
    ${right ? '' : `<p>${explanation}</p>`}
    <details><summary>${skipped ? 'Открыть разбор с первого шага' : 'Условие и решение'}</summary>
      <p>${data.question} ${data.formula || ''}</p>${diagram(data.figure,true)}
      <p>${data.solution}</p>
    </details>`;
  if (item.id === 'diag_b01_buses') card.querySelector('details').append(busExperiment(raw));
  if (!projector && !right) {
    if (result.kind === 'likbez') {
      addLink(card, bridgeUrl(mode, item, result), drills[result.bridge]);
      if (result.id === 'additionFirst') {
        const order = addLink(card, '/trainers/oge-basics/order-of-operations.html', 'Потренировать порядок действий ↗');
        order.target = '_blank';
        order.rel = 'noopener';
      }
    }
    // The midline and saw cuts are taught directly by the new lesson visuals.
    const lab = ['diag_g12_midline', 'diag_b21_cuts'].includes(item.id);
    const href = lab ? `/ege-baza/discovery/${item.pos}/` : '/ege-baza/path/index.html#lesson=' + item.lesson;
    addLink(card, href, 'К тренировке №' + item.pos + ' →');
  }
  return card;
}

function addLink(host, href, label) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = label;
  host.append(a);
  return a;
}

function showReport(rows, focused) {
  const counts = {correct:0, wrong:0, skipped:0};
  rows.forEach(({result}) => counts[Object.hasOwn(counts, result.kind) ? result.kind : 'wrong']++);
  $('totals').innerHTML = `<div><strong>${counts.correct} из ${items.length}</strong>верно</div>
    <div><strong>${counts.wrong}</strong>повторить</div><div><strong>${counts.skipped}</strong>пропущено</div>`;
  $('report').querySelector('h1').textContent = counts.wrong || counts.skipped ? 'Что повторить' : 'Все ответы верны';
  $('groups').replaceChildren();
  for (const [heading, kinds] of [
    ['Сначала проверь счёт', ['likbez']],
    ['Задания ЕГЭ для тренировки', ['concept', 'unknown']],
    ['Пропущенные задачи', ['skipped']],
    ['Верные ответы', ['correct']]
  ]) {
    const group = rows.filter(row => kinds.includes(row.result.kind));
    if (!group.length) continue;
    const title = document.createElement('h2');
    title.textContent = heading;
    $('groups').append(title);
    if (kinds.includes('likbez') && !projector && new Set(group.map(r => r.result.category)).size >= 2) {
      const row = group[0];
      const link = addLink($('groups'), bridgeUrl(mode, row.item, {...row.result, bridge:'rentgen'}),
        'Пройти «Рентген счёта» · 8 примеров');
      link.className = 'primary';
    }
    group.forEach(row => $('groups').append(reportCard(row)));
  }
  show('report');
  if (focused && items.some(item => item.id === focused)) {
    $(focused).querySelector('details').open = true;
    $(focused).focus({preventScroll:true});
    $(focused).scrollIntoView({block:'center'});
  }
}

function mount() {
  $('steps').style.setProperty('--count', items.length);
  items.forEach((_, index) => {
    const button = document.createElement('button');
    button.textContent = index + 1;
    button.onclick = () => showQuestion(index, true);
    $('steps').append(button);
  });
  $('response').dataset.placeholder = 'Твой ответ';
  const labels = {Backspace:'Стереть знак', Delete:'Очистить ответ', '-':'Сменить знак', ',':'Запятая'};
  for (const key of ['1','2','3','4','5','-','Backspace','6','7','8','9','0',',','Delete']) {
    const button = document.createElement('button');
    button.textContent = {Backspace:'⌫', Delete:'C', '-':'±'}[key] || key;
    if (labels[key]) button.setAttribute('aria-label', labels[key]);
    button.onclick = () => enter(key);
    $('pad').append(button);
  }
  document.addEventListener('keydown', event => {
    if ($('quiz').hidden || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
    if (event.key === 'Enter' && !event.target.closest('button, a')) {
      event.preventDefault();
      if (!event.repeat) advance(false);
    } else if (/^[\d.,-]$/.test(event.key) || ['Backspace','Delete'].includes(event.key)) {
      event.preventDefault();
      enter(event.key);
    }
  });
  $('next').onclick = () => advance(false);
  $('skip').onclick = () => advance(true);
  $('review').onclick = review;
  $('finish').onclick = () => {
    if (state.complete) return;
    const rows = results();
    state.complete = true;
    save(mode, state);
    recordResults(mode, rows);
    showReport(rows);
  };
  $('again').onclick = () => {
    state = blank();
    showQuestion(0);
  };
  for (const link of document.querySelectorAll('.mode-link')) {
    link.textContent = '← ' + titles[mode];
    link.href = projector ? '?mode=class' : './';
    link.setAttribute('aria-label','Выбрать другую проверку');
  }
  $('share').hidden = !projector || !window.QR;
  $('share').onclick = () => {
    const url = new URL('/ege-baza/diagnostics/?mode=class&set=' + mode, 'https://mathexam.space');
    $('code').innerHTML = QR.svg(QR.encode(url.href), {label:titles[mode]});
    $('variant').href = url.href;
    $('variant').textContent = titles[mode];
    $('class-qr').showModal();
  };

  state = restore(mode, items) || blank();
  if (state.complete) showReport(results(), focus);
  else showQuestion(Math.max(0, fromFocus ? items.findIndex(item => item.id === focus) : state.index));
}

document.body.classList.toggle('projector', projector);
$('class-note').hidden = !projector;
if (projector) $('course').href = '/ege-baza/?mode=class';
if (items) mount();
else {
  for (const choice of document.querySelectorAll('[data-mode]')) {
    const key = choice.dataset.mode;
    if (projector) choice.href = '?mode=class&set=' + key;
    else {
      const saved = restore(key, modes[key]);
      if (saved) choice.querySelector('b').textContent = saved.complete ? 'Открыть маршрут →' : 'Продолжить проверку →';
    }
  }
}
