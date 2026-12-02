'use strict';

const tasks = {
 '94-1.6': {grade:7, title:'Коэффициент и показатель', make(v) {
  const b=v+3, n=v+2;
  return [`Упрости произведение (−2a³) · (${b}a^${n}).`,[
   ['Запиши коэффициент произведения.',-2*b,'Перемножь числовые множители с учётом знаков.'],
   ['Какой показатель получился у a?',3+n,'При умножении степеней с одинаковым основанием сложи показатели.']
  ]];
 }},
 '74-1.4': {grade:8, title:'Делитель тоже накладывает ограничение', make(v) {
  const a = 2 + v, b = 5 + v;
  const gap = [4, 2, 5, 8, 10, 20][v];
  return [`Даны дроби A = (x − ${a})/(x − ${b}) и B = (x − ${a})/2. Раздели A на B.`,[
   ['Какое x обращает знаменатель A в нуль?', b, 'Приравняй знаменатель первой дроби к нулю.'],
   ['Какое ещё x запрещено, так как делитель B равен нулю?', a, 'Деление на нулевую дробь невозможно.'],
   [`После сокращения вычисли A : B при x = ${b + gap}.`, '2/' + gap, 'Переверни делитель. Перед сокращением отметь значения x, при которых исходное деление невозможно.']
  ]];
 }},
 '54-2.7': {grade:9,title:'Две граничные точки неравенства', make(v) {
  const lo = 2 + v, hi = lo + 3 + v;
  const a = v % 2 ? hi : lo, b = v % 2 ? lo : hi;
  const strict = v === 2 || v === 4;
  return [`Рассмотри неравенство (x − ${a})/(x − ${b}) ${strict ? '<' : '≤'} 0.`,[
   ['Какая точка даёт нулевое значение дроби?', a, 'Проверь, когда числитель обращается в нуль, а знаменатель определён и отличен от нуля.'],
   ['Какую точку нужно выколоть?', b, 'Нуль знаменателя запрещён при любом знаке неравенства.'],
   ['Сколько целых x удовлетворяют неравенству?', hi - lo - Number(strict), 'Отметь обе границы на оси. Проверь знак между ними и посмотри, разрешено ли равенство нулю.']
  ]];
 }},
 '29-11': {grade:10,title:'Отрицательное делимое', make(v) {
  const d = 5 + v, k = 3 + v, t = 2 + v % 3;
  const a = -(k * d + t);
  return [`Запиши ${a} = ${d}q + r, где 0 ≤ r < ${d}.`,[
   ['Каково целое частное q?', -k - 1, 'Найди наибольшее кратное делителю, не превосходящее делимого.'],
   ['Найди остаток r.', d - t, 'Вычти произведение делителя на частное из делимого. Проверь границы остатка.']
  ]];
 }},
 '29-12': {grade:10,title:'Остаток произведения', make(v) {
  const n = 7 + v, r = 2 + v % 3, s = 5 - v % 3;
  const x = n + r, y = 2 * n + s;
  return [`Найди остаток произведения ${x} · ${y} при делении на ${n}.`,[
   ['Чему равен остаток первого множителя?', r, 'Вычти наибольшее кратное делителю, не превосходящее первого множителя.'],
   ['Чему равен остаток второго множителя?', s, 'Выбери остаток от нуля до делителя, не включая делитель.'],
   ['Найди остаток произведения.', r * s % n, 'Перемножь остатки. Если результат не меньше делителя, возьми остаток ещё раз.']
  ]];
 }},
 '29-19': {grade:10,title:'Остаток без деления столбиком', make(v) {
  const a=v+2;
  return [`Многочлен P(x) = x³ − 2x + 5 делят на x − ${a}.`,[
   ['Какое x обращает делитель в нуль?',a,'Приравняй линейный делитель к нулю.'],
   ['Чему равен остаток?',a**3-2*a+5,'В равенстве P(x) = (x − '+a+')Q(x) + r подставь найденное число. Первое слагаемое обнулится.']
  ]];
 }},
 '5-1.4': {grade:11,title:'От корня к рациональной степени', make(v) {
  const a=v+2;
  return [`Вычисли ${a**3} в степени 2/3.`,[
   ['Чему равен кубический корень из основания?',a,'Знаменатель показателя определяет степень корня.'],
   ['Чему равно значение всей степени?',a**2,'Числитель показателя равен двум. Возведи найденный корень в квадрат.']
  ]];
 }}
};

const probes = {
 '94-1.6'(v) {
  const c = v + 7;
  return [`Упрости (−3b²) · (−${c}b^${c + 1}).`, [['Коэффициент', 3 * c], ['Показатель степени', c + 3]]];
 },
 '74-1.4'(v) {
  const a = 11 + v, b = 17 + v, gap = 2 + v;
  return [`Дано [(2x − ${2 * a})/(x − ${b})] : [(x − ${a})/3]. Укажи ограничения исходной записи и вычисли её значение при x = ${b + gap}.`,
   [['Нуль знаменателя первой дроби', b], ['Нуль делителя', a], ['Значение выражения', '6/' + gap]]];
 },
 '54-2.7'(v) {
  const lo = 3 + v, hi = lo + 5, strict = v % 2 === 0;
  const a = strict ? hi : lo, b = strict ? lo : hi;
  return [`Среди целых x от 0 до ${hi + 2} включительно выбери решения (x − ${a})/(x − ${b}) ${strict ? '>' : '≥'} 0.`,
   [['Где дробь не определена?', b], ['Сколько решений?', lo + (strict ? 2 : 3)]]];
 },
 '29-11'(v) {
  const d = 9 + v, q = -11 - v, r = 2 + v % 3;
  return [`Раздели ${q * d + r} на ${d} с неотрицательным остатком.`, [['Частное', q], ['Остаток', r]]];
 },
 '29-12'(v) {
  const d = 11 + v, x = 3 * d + 4 + v % 2, y = 2 * d + 6 - v % 3;
  return [`Вычисли остаток произведения ${x} · ${y} при делении на ${d}.`, [['Остаток', x * y % d]]];
 },
 '29-19'(v) {
  const a = 8 + v;
  return [`Найди остаток от деления P(x) = x² + 3x − 1 на x − ${a}.`, [['Остаток', a * a + 3 * a - 1]]];
 },
 '5-1.4'(v) {
  const a = 3 + v;
  return [`Вычисли ${a ** 4} в степени 3/4.`, [['Значение степени', a ** 3]]];
 }
};

const get = id => document.getElementById(id);
const form = get('exercise');
const namespace = 'mathexam.rubin.practice.v1.';
const variants = 6;
let key, variant, rows, draft, probe;

function read(name) {
 try { return JSON.parse(localStorage.getItem(namespace + key + '.' + name)); }
 catch { return null; }
}
function write(name, value) {
 try { localStorage.setItem(namespace + key + '.' + name, JSON.stringify(value)); }
 catch { get('storage-status').textContent = 'Браузер не сохранил ответы. Занятие можно продолжить в этой вкладке.'; }
}
function save() { write(variant, draft); }

function equalAnswer(value, expected) {
 const a = WorkshopMath.parse(value), b = WorkshopMath.parse(expected);
 return !!a && !!b && a.n === b.n && a.d === b.d;
}

function renderCondition(element, text) {
 const mathTag = name => document.createElementNS('http://www.w3.org/1998/Math/MathML', name);
 const fraction = /\(([^()/]+)\)\/(?:\(([^()/]+)\)|(\d+))/g;
 element.replaceChildren();
 let start = 0;
 for (const match of text.matchAll(fraction)) {
  element.append(text.slice(start, match.index));
  const math = mathTag('math'), f = mathTag('mfrac');
  for (const term of [match[1], match[2] || match[3]]) {
   const value = mathTag('mtext');
   value.textContent = ' ' + term + ' ';
   f.append(value);
  }
  math.append(f); element.append(math); start = match.index + match[0].length;
 }
 element.append(text.slice(start));
}

function loadVariant(number) {
 variant = number;
 write('current', variant);
 const [condition, steps] = tasks[key].make(variant);
 rows = steps;
 probe = probes[key](variant);
 const data = read(variant) || {};
 const string = value => typeof value === 'string' ? value.slice(0, 60) : '';
 const position = Number.isInteger(data.position) && data.position >= 0 && data.position <= rows.length ? data.position : 0;
 const hints = rows.map((_, i) => data.hints?.[i] === true);
 const values = probe[1].map((_, i) => string(data.values?.[i]));
 draft = {position, hints, value: string(data.value), incorrect: data.incorrect === true,
  probeOpen: data.probeOpen === true && position === rows.length, values,
  probeIncorrect: data.probeIncorrect === true, probeDone: data.probeDone === true && probe[1].every((field,i) => equalAnswer(values[i],field[1]))};
 renderCondition(get('condition'), condition);
 get('variant-count').textContent = 'Вариант ' + (variant + 1) + ' из ' + variants;
 renderCondition(get('independent-prompt'), probe[0]);
 const fields = get('independent-fields');
 fields.replaceChildren();
 for (const [i, [caption]] of probe[1].entries()) {
  const label = document.createElement('label'), input = document.createElement('input');
  input.type = 'text'; input.required = true; input.autocomplete = 'off'; input.maxLength = 60;
  input.value = draft.values[i]; input.dataset.index = i;
  label.append(caption, input); fields.append(label);
 }
 showStep();
}

function showHelpStatus() {
 const numbers = draft.hints.flatMap((used,i) => used ? [i + 1] : []);
 get('assistance').textContent = numbers.length ? 'Использована помощь. Шаги: ' + numbers.join(', ') + '.' : '';
}

function showStep() {
 const finished = draft.position === rows.length;
 const help = get('help');
 help.open = false;
 form.hidden = finished;
 get('result').textContent = finished ? 'Все шаги верны.' : '';
 get('again').hidden = !finished;
 get('try-independent').hidden = !finished || draft.probeOpen;
 get('independent').hidden = !finished || !draft.probeOpen;
 get('independent-feedback').textContent = draft.probeDone ? 'Самостоятельная проба выполнена.' :
  draft.probeIncorrect ? 'Пока не сходится. Перепроверь ответ по условию.' : '';
 showHelpStatus();
 if (finished) return;
 const [prompt,,hint] = rows[draft.position];
 get('step-count').textContent = 'Шаг ' + (draft.position + 1) + ' из ' + rows.length;
 get('prompt').textContent = prompt;
 get('answer').value = draft.value;
 get('hint').textContent = hint;
 get('feedback').textContent = draft.incorrect ? 'Пока не сходится. Проверь вычисления или открой подсказку.' : '';
}
function route() {
 key = location.hash.slice(1);
 const current = Object.hasOwn(tasks,key) ? tasks[key] : null;
 get('menu').hidden = !!current;
 get('lesson').hidden = !current;
 const offline = document.body.hasAttribute('data-offline');
 const back = get('back');
 back.href = offline ? '#' : '../index.html#' + (current ? 'book/source-' + key.split('-')[0] : 'books');
 if (offline) back.textContent = 'К списку тем';
 if (!current) return;
 get('heading').textContent = current.title;
 get('edition').textContent = current.grade + ' класс · Рубин и Чулков · п. ' + key.split('-')[1];
 const remembered = read('current');
 loadVariant(Number.isInteger(remembered) && remembered >= 0 && remembered < variants ? remembered : 0);
}

for (const [id, task] of Object.entries(tasks)) {
 const item = document.createElement('li'), link = document.createElement('a');
 link.href = '#' + id; link.textContent = task.grade + ' класс · ' + task.title;
 item.append(link); get('choices').append(item);
}
get('answer').addEventListener('input', event => {
 draft.value = event.target.value;
 draft.incorrect = false;
 get('feedback').textContent = '';
 save();
});
get('help').addEventListener('toggle', event => {
 if (!event.target.open || !draft || draft.position >= rows.length) return;
 draft.hints[draft.position] = true;
 showHelpStatus(); save();
});
form.addEventListener('submit', event => {
 event.preventDefault();
 const field = get('answer');
 if (!equalAnswer(field.value, rows[draft.position][1])) {
  draft.value = field.value;
  draft.incorrect = true;
  get('feedback').textContent = 'Пока не сходится. Проверь вычисления или открой подсказку.';
  save(); field.focus(); return;
 }
 draft.position++; draft.value = ''; draft.incorrect = false;
 save(); showStep();
 if (draft.position < rows.length) {
  get('feedback').textContent = 'Верно, переходи к следующему шагу.';
  field.focus();
 } else get('try-independent').focus();
});
get('try-independent').addEventListener('click', () => {
 draft.probeOpen = true; save(); showStep();
 get('independent-fields').querySelector('input').focus();
});
get('independent-fields').addEventListener('input', event => {
 const index = event.target.dataset.index;
 if (index === undefined) return;
 draft.values[index] = event.target.value; draft.probeDone = false; draft.probeIncorrect = false;
 get('independent-feedback').textContent = ''; save();
});
get('independent').addEventListener('submit', event => {
 event.preventDefault();
 draft.values = Array.from(get('independent-fields').querySelectorAll('input'), input => input.value);
 draft.probeDone = probe[1].every((field,i) => equalAnswer(draft.values[i],field[1]));
 draft.probeIncorrect = !draft.probeDone;
 save(); showStep();
});
get('again').addEventListener('click', () => {
 loadVariant((variant + 1) % variants);
 (form.hidden ? get('again') : get('answer')).focus();
});
window.addEventListener('hashchange', route);
route();
