'use strict';

const $ = id => document.getElementById(id);
const key = 'mathexam.oge-three-skills.v1';
function fresh() {
  return {current: 0, records: tasks.map(() => ({step: 0, help: false}))};
}
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(key));
    if (s && Number.isInteger(s.current) && tasks[s.current] && Array.isArray(s.records)
        && s.records.length === tasks.length && s.records.every((r, i) => r &&
          Number.isInteger(r.step) && r.step >= 0 && r.step <= tasks[i].steps.length && typeof r.help === 'boolean')) return s;
  } catch {}
  return fresh();
}
let state = restore();
function save() {try {localStorage.setItem(key, JSON.stringify(state));} catch {}}
function finished(i) {return state.records[i].step === tasks[i].steps.length;}
function pending(from) {
  for (let k = 0; k < tasks.length; k++) {
    const i = (from + k) % tasks.length;
    if (!finished(i)) return i;
  }
  return -1;
}
function current() {return tasks[state.current];}
function record() {return state.records[state.current];}
function feedback(message) {$('feedback').textContent = message;}
function assisted(message) {record().help = true; save(); feedback(message);}

function timeline(t, step) {
  const solvedLast = t.steps.slice(0, step).some(s => s.trail.startsWith('В последний день')) || finished(state.current);
  const tile = (n, v) => '<span class="tile"><small>День ' + n + '</small><b>' + v + '</b></span>';
  return '<div class="strip" aria-label="Количество по дням">' + tile(1, t.first) + tile(2, t.first - t.decrease) +
    '<span class="skip">…</span>' + tile(t.days, solvedLast ? t.last : '?') + '</div>';
}

function geometry(t, step) {
  const angle = t.central * Math.PI / 360;
  const O = {x: 125, y: 83};
  const A = {x: O.x - 70 * Math.sin(angle), y: O.y + 70 * Math.cos(angle)};
  const B = {x: 250 - A.x, y: A.y};
  const line = (a, b, color, width = 2.4) =>
    '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + color + '" stroke-width="' + width + '"/>';
  const label = (pt, dx, dy, text, css = '') =>
    '<text x="' + (pt.x + dx) + '" y="' + (pt.y + dy) + '" text-anchor="middle" class="' + css + '">' + text + '</text>';
  const arc = (v, p, q, r) => {
    const point = u => {
      const len = Math.hypot(u.x - v.x, u.y - v.y);
      return [v.x + r * (u.x - v.x) / len, v.y + r * (u.y - v.y) / len].join(' ');
    };
    const cross = (p.x - v.x) * (q.y - v.y) - (p.y - v.y) * (q.x - v.x);
    return '<path d="M ' + point(p) + ' A ' + r + ' ' + r + ' 0 0 ' + (cross > 0 ? 1 : 0) + ' ' +
      point(q) + '" fill="none" stroke="#704a96" stroke-width="2"/>';
  };
  const tick = p => {
    const x = (O.x + p.x) / 2, y = (O.y + p.y) / 2;
    const dx = (p.y - O.y) / 16, dy = (O.x - p.x) / 16;
    return line({x: x - dx, y: y - dy}, {x: x + dx, y: y + dy}, '#006e64', 2);
  };
  const showSecond = !t.build || step >= 1;
  const solved = finished(state.current);
  const alt = 'Окружность с центром O. Хорда AB, радиус OA' + (showSecond ? ' и радиус OB' : '') +
    '. Отмечен угол ' + (t.reverse ? 'AOB' : 'OAB') + '.';
  let drawing = '<circle cx="125" cy="83" r="70" fill="#fffc" stroke="#688d81" stroke-width="2"/>' +
    line(A, B, '#243a36') + line(O, A, '#006e64');
  if (showSecond) drawing += line(O, B, '#006e64') + tick(A) + tick(B);
  if (!t.reverse || solved) drawing += arc(A, O, B, 17);
  if ((t.build && step >= 2) || solved) drawing += arc(B, A, O, 17);
  if (showSecond) drawing += arc(O, A, B, 16) + label(O, 0, 34, t.reverse || solved ? t.central + '°' : '?', 'val');
  if (!t.reverse) drawing += label(A, 26, -3, t.baseAngle + '°', 'val');
  if (t.reverse && !solved) drawing += arc(B, A, O, 17) + label(B, -24, -2, '?', 'val');
  drawing += label(O, 0, -8, 'O') + label(A, -10, 12, 'A') + label(B, 10, 12, 'B');
  for (const p of [O, A, B]) drawing += '<circle cx="' + p.x + '" cy="' + p.y + '" r="3" fill="#153e37"/>';
  return '<svg class="diagram" viewBox="40 0 170 170" role="img" aria-label="' + alt + '">' + drawing + '</svg>';
}

function visual(t, step) {
  if (t.topic === 0) return timeline(t, step);
  if (t.topic === 2) return geometry(t, step);
  if (t.squareNumbers) return '<div class="formula">' +
    root(ru(t.squareNumbers[Math.min(step, t.squareNumbers.length - 1)])) + '</div>';
  let value = root(t.n);
  if (t.steps.length > 1 && step > 0) value += ' = ' + root(t.square + ' · ' + (step > 1 ? t.rest : '□'));
  return '<div class="formula">' + value + '</div>';
}

function nav() {
  const nodes = topicNames.map((name, topic) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.setAttribute('aria-current', String(!$('card').hidden && current().topic === topic));
    button.onclick = () => {
      const first = tasks.findIndex((t, i) => t.topic === topic && !finished(i));
      go(first >= 0 ? first : tasks.findIndex(t => t.topic === topic));
    };
    return button;
  });
  $('topics').replaceChildren(...nodes);
  $('counter').textContent = 'Решено задач: ' + tasks.filter((_, i) => finished(i)).length + ' из ' + tasks.length;
}
function field(id, label) {
  return '<input id="' + id + '" aria-label="' + label + '" type="text" inputmode="decimal" autocomplete="off" placeholder="…">';
}
function render(focus = false) {
  const t = current(), r = record(), s = t.steps[r.step];
  $('summary').hidden = true; $('card').hidden = false;
  nav();
  const topicTasks = tasks.filter(task => task.topic === t.topic);
  $('position').textContent = topicNames[t.topic] + ' · Задача ' + (topicTasks.indexOf(t) + 1) + ' из ' + topicTasks.length;
  $('title').textContent = t.title; $('story').textContent = t.story;
  $('visual').innerHTML = visual(t, r.step);
  $('trail').textContent = s && r.step ? t.steps[r.step - 1].trail : '';
  $('form').hidden = !s; $('done').hidden = !!s; feedback('');
  if (!s) {
    $('solution').textContent = t.solution;
    $('next').textContent = pending(state.current + 1) < 0 ? 'Посмотреть результат' : 'Следующая задача →';
    if (focus) $('doneTitle').focus();
    return;
  }
  $('question').textContent = s.prompt;
  $('check').hidden = s.kind === 'segment';
  if (s.kind === 'segment') {
    $('entry').innerHTML = '<div class="strip"></div>';
    ['OA', 'AB', 'OB'].forEach(value => {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = 'Провести ' + value;
      button.onclick = () => value === s.answer ? advance() : assisted(value + ' уже есть на чертеже. Ищи недостающую сторону.');
      $('entry').firstChild.append(button);
    });
  } else {
    const fields = s.kind === 'radical' ? field('answer', 'Множитель перед корнем') +
      '<span class="rad">√<span>' + field('rest', 'Число под корнем') + '</span></span>' :
      field('answer', 'Числовой ответ') + '<span class="unit">' + s.unit + '</span>';
    $('entry').innerHTML = '<div class="entry-line">' + fields + '</div>';
  }
  if (focus) $('question').focus();
}
function go(index) {
  state.current = index; save(); render(); $('title').focus();
}
function advance() {record().step++; save(); render(true);}
function readNumber(id) {
  const text = $(id).value.trim().replace('−', '-').replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) ? Number(text) : NaN;
}
$('form').onsubmit = event => {
  event.preventDefault();
  const t = current(), s = t.steps[record().step];
  if (!s || s.kind === 'segment') return;
  const a = readNumber('answer');
  if (!Number.isFinite(a)) {feedback('Введи число. Для десятичной дроби подойдёт запятая или точка.'); $('answer').focus(); return;}
  if (s.kind === 'radical') {
    const b = readNumber('rest');
    if (!Number.isFinite(b)) {feedback('Заполни окошко под корнем.'); $('rest').focus(); return;}
    if (a === s.answer[0] && b === s.answer[1]) {advance(); return;}
    if (Number.isSafeInteger(a) && Number.isSafeInteger(b) && a > 0 && b > 0 && a * a * b === t.n) {
      assisted('Равенство верно! Под корнем остался квадратный множитель. Вынеси его тоже.');
    } else if (a === t.square && b === t.rest) {
      assisted('Разложение верное. Перед корнем запиши квадратный корень из ' + t.square + '.');
    } else {assisted('Проверь себя: квадрат числа перед корнем, умноженный на число под корнем, должен дать ' + t.n + '.');}
    return;
  }
  if (a === s.answer) {advance(); return;}
  assisted(s.mistakes[String(a)] || s.hint);
};
$('hint').onclick = () => assisted(current().steps[record().step].hint);
function summary() {
  $('card').hidden = true; $('summary').hidden = false; nav();
  const done = tasks.filter((_, i) => finished(i)).length;
  const solo = state.records.filter((r, i) => finished(i) && !r.help).length;
  $('counts').textContent = 'Решено ' + done + ' из ' + tasks.length + '. Без подсказок и исправлений — ' + solo + '.';
  $('byTopic').replaceChildren(...topicNames.map((name, group) => {
    const li = document.createElement('li');
    li.textContent = name + ' — ' + tasks.filter((t, i) => t.topic === group && finished(i)).length + ' из ' +
      tasks.filter(t => t.topic === group).length;
    return li;
  }));
  $('resume').textContent = done === tasks.length ? 'Пройти заново' : 'Продолжить';
  $('summaryTitle').focus();
}
$('next').onclick = () => {const i = pending(state.current + 1); if (i < 0) summary(); else go(i);};
$('results').onclick = summary;
$('resume').onclick = () => {
  const i = pending(state.current);
  if (i >= 0) go(i);
  else {state = fresh(); go(0);}
};
render();
