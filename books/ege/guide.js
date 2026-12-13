'use strict';
(() => {
  const key = 'mathExam:book:chapter:v1:' + document.body.className;
  const lessons = Array.from(document.querySelectorAll('article a.study, article a.book-steps, article a.second-try[data-n]'));
  const last = document.getElementById('last');
  const resume = document.getElementById('resume');

  function restore() {
    try {
      const number = localStorage.getItem(key);
      const mode=localStorage.getItem(key+':steps');
      const lesson = lessons.find(link => link.dataset.n === number && (mode==='yes' ? !link.classList.contains('study') : link.classList.contains('study'))) || lessons.find(link=>link.dataset.n===number);
      if (!lesson) { last.hidden = true; return; }
      resume.href = lesson.href;
      const topic = lesson.closest('article').querySelector('h3').textContent;
      resume.textContent = 'Вернуться к №' + number + ' · ' + topic;
      last.hidden = false;
    } catch { last.hidden = true; }
  }
  for (const link of document.querySelectorAll('a.study, a.book-steps, a.second-try[data-n]')) {
    link.addEventListener('click', () => {
      try { localStorage.setItem(key, link.dataset.n);
        localStorage.setItem(key+':steps',link.classList.contains('study')?'no':'yes'); } catch {}
      restore();
    });
  }
  restore();
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', restore);
  const form = document.getElementById('calc');
  if (!form) return;
  form.hidden = false;
  const input = document.getElementById('value');
  const feedback = document.getElementById('feedback');
  const fresh = document.getElementById('fresh');
  let second = false;
  input.addEventListener('input', () => {
    feedback.textContent = '';
    fresh.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const raw = input.value.trim();
    if (!/^\d{1,7}$/.test(raw)) {
      feedback.textContent = 'Запишите целое число без пробелов.';
      return;
    }
    const n = Number(raw);
    const answer = second ? 39204 : 9409;
    if (n === answer) {
      feedback.textContent = second
        ? 'Верно. 198² = 40 000 − 800 + 4 = 39 204. Какой квадрат пришлось вернуть?'
        : 'Верно. Две полосы вычли по 300, угол площадью 9 вернули. Теперь проверьте этот приём на другом числе.';
      fresh.hidden = second;
    } else if (n === (second ? 39996 : 9991)) {
      feedback.textContent = 'Разность квадратов и квадрат разности дают разные числа. Раскройте скобки, умножив их друг на друга.';
    } else if (n === (second ? 39200 : 9400)) {
      feedback.textContent = 'Обе полосы убраны. Найдите площадь уголка, который вычли дважды.';
    } else {
      feedback.textContent = second
        ? 'От какого круглого числа отличается 198? Проверьте ширину каждой полосы.'
        : 'Запишите 97 как 100 − 3. Найдите площадь двух полос и их пересечения.';
    }
  });
  fresh.addEventListener('click', () => {
    second = true;
    form.querySelector('label').textContent = 'На бумаге вычислите 198². Каков ответ?';
    feedback.textContent = '';
    fresh.hidden = true;
    input.value = '';
    input.focus();
  });
})();

(() => {
  const form = document.getElementById('div-form');
  if (!form) return;
  const digit = document.getElementById('div-digit');
  const note = document.getElementById('div-note');
  const more = document.getElementById('div-more');
  const steps = [
    [51,17,'Первая цифра частного','Вычитаем 51. Остаток равен нулю.'],
    [2,17,'Снесли двойку. Какую цифру запишем теперь?','Двойка меньше 17. На месте десятков нужен ноль.'],
    [24,17,'Снесли четвёрку. Сколько раз 17 помещается в 24?','Получили 301 с остатком 7. Проверьте, что 17 · 301 + 7 = 5124.'],
    [265,38,'Новый пример. 265 разделим на 38. Какое целое частное получится?','38 · 6 = 228, а 38 · 7 = 266. Не хватает всего единицы. Остаток 37 меньше 38.']
  ];
  let n = 0;
  form.hidden = false;
  digit.oninput = () => { note.textContent = ''; more.hidden = true; };
  form.onsubmit = event => {
    event.preventDefault();
    more.hidden = true;
    if (!/^[0-9]$/.test(digit.value)) {
      note.textContent = 'Нужна одна цифра от 0 до 9.';
      return;
    }
    const [value,d,,why] = steps[n], c = Number(digit.value);
    if (d*c > value) note.textContent = d+' · '+c+' = '+d*c+'. Больше, чем '+value+'. Попробуйте цифру поменьше.';
    else if (d*(c+1) <= value) note.textContent = 'Остаётся '+(value-d*c)+'. Поместится ещё хотя бы один раз.';
    else {
      note.textContent = 'Верно. '+why;
      more.hidden = n === steps.length-1;
      more.textContent = n === 2 ? 'Проверить себя на другом примере' : 'Следующий шаг';
    }
  };
  more.onclick = () => {
    form.querySelector('label').textContent = steps[++n][2];
    more.hidden = true;
    digit.value = note.textContent = '';
    digit.focus();
  };
})();
