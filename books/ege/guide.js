'use strict';
(() => {
  const key = 'mathExam:book:chapter:v1:' + document.body.className;
  const lessons = Array.from(document.querySelectorAll('article a.study'));
  const last = document.getElementById('last');
  const resume = document.getElementById('resume');

  function restore() {
    try {
      const number = localStorage.getItem(key);
      const lesson = lessons.find(link => link.dataset.n === number);
      if (!lesson) { last.hidden = true; return; }
      resume.href = lesson.href;
      const topic = lesson.closest('article').querySelector('h3').textContent;
      resume.textContent = 'Вернуться к №' + number + ' · ' + topic;
      last.hidden = false;
    } catch { last.hidden = true; }
  }
  for (const link of document.querySelectorAll('a.study')) {
    link.addEventListener('click', () => {
      try { localStorage.setItem(key, link.dataset.n); } catch {}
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
