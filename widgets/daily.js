import { activities } from './catalog.js';

// Two warm-ups per workshop. Each visual leads to the first decision in the full task.
function squares(count) {
  const sticks = 3 * count + 1;
  return {
    kind: 'formula',
    goal: 'Постройте ряд из спичек и найдите формулу для ряда любой длины.',
    prompt: 'В ряд положили ' + count + ' квадрата из спичек. Соседи делят одну сторону. Сколько спичек в ряду?',
    model: 'squares', groups: count, answer: sticks, common: 4 * count,
    hint: 'У первого квадрата четыре спички. Каждый следующий добавляет верх, низ и правую сторону.',
    correction: 'Так получилось бы у раздельных квадратов. Найдите на рисунке стороны, общие для соседей.',
    success: 'Получилось ' + sticks + '. К первым четырём прибавили по три на каждый следующий квадрат.'
  };
}

function discount(price, parts) {
  const discount = price / parts;
  const percent = 100 / parts;
  const portions = parts === 4 ? 'четыре равные части' : 'пять равных частей';
  return {
    kind: 'price',
    goal: 'Узнайте, вернётся ли прежняя цена, если после скидки повысить её на тот же процент.',
    prompt: 'На ценнике ' + price + ' ₽, скидка ' + percent + '%. Сколько рублей снимут с цены?',
    model: 'parts', groups: parts, answer: discount, common: price - discount,
    hint: 'Вся полоска — ' + price + ' ₽. Её разделили на ' + portions + '. Со знаком «−» показана одна часть, которую снимают с цены.',
    correction: 'Это цена покупки после скидки. Сколько стоит одна отмеченная часть полоски?',
    success: 'Верно. Сняли ' + discount + ' ₽, потому что ' + price + ' : ' + parts + ' = ' + discount + '.'
  };
}

function remainder(total, groupSize) {
  const groups = Math.floor(total / groupSize);
  const rest = total % groupSize;
  return {
    kind: 'counter',
    goal: 'Найдите пару чисел, которая опровергает утверждение о делимости.',
    prompt: 'Разложите ' + total + ' фишек по ' + groupSize + ' в коробку. Сколько фишек останется вне полных коробок?',
    model: 'chips', groups, groupSize, rest, answer: rest, common: groups,
    hint: 'В трёх полных коробках по ' + groupSize + ' фишки. Вычтите число упакованных фишек из ' + total + '.',
    correction: 'Вы посчитали полные коробки. Сколько фишек осталось рядом с ними?',
    success: 'Верно. ' + total + ' = ' + groupSize + ' · ' + groups + ' + ' + rest + '. Остаток ' + rest + ' показывает, что нацело разделить нельзя.'
  };
}

const warmups = [squares(2), discount(600, 4), remainder(10, 3),
                 squares(3), discount(450, 5), remainder(14, 4)];
const today = new Date();
const dayIndex = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
const index = ((dayIndex % warmups.length) + warmups.length) % warmups.length;
const task = warmups[index];
const variant = index < 3 ? 'a' : 'b';
const destination = 'play.html?kind=' + task.kind + '&variant=' + variant;

document.getElementById('daily-date').textContent = today.toLocaleDateString('ru-RU', {day: 'numeric', month: 'long'});
document.getElementById('daily-title').textContent = activities[task.kind].title;
document.getElementById('daily-goal').textContent = task.goal;
document.getElementById('daily-link').href = destination;
document.getElementById('warm-prompt').textContent = task.prompt;
document.getElementById('warm-hint').textContent = task.hint;
const next = document.getElementById('warm-next');
next.href = destination;

const model = document.getElementById('warm-model');
model.className = 'warm-model warm-' + task.model;
for (let i = 0; i < task.groups; i++) {
  const part = document.createElement('span');
  if (task.model === 'chips') part.textContent = '●'.repeat(task.groupSize);
  if (task.model === 'parts' && i === 0) part.textContent = '−';
  model.append(part);
}
if (task.model === 'chips') {
  const loose = document.createElement('b');
  loose.textContent = '●'.repeat(task.rest);
  model.append(loose);
}

const answer = document.getElementById('warm-answer');
const feedback = document.getElementById('warm-feedback');
document.getElementById('warm-form').addEventListener('submit', event => {
  event.preventDefault();
  const raw = answer.value.trim();
  const number = /^\d{1,6}$/.test(raw) ? Number(raw) : NaN;
  next.hidden = number !== task.answer;
  if (!Number.isFinite(number)) feedback.textContent = 'Введите ответ целым числом.';
  else if (number === task.answer) feedback.textContent = task.success;
  else if (number === task.common) feedback.textContent = task.correction;
  else feedback.textContent = task.hint;
});
answer.addEventListener('input', () => {
  feedback.textContent = '';
  next.hidden = true;
});

function showAnchor() {
  if (location.hash === '#warmup') document.getElementById('warmup').open = true;
}
document.getElementById('daily').hidden = false;
showAnchor();
window.addEventListener('hashchange', showAnchor);
