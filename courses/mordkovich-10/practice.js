'use strict';
const courseWeeks = Array.from(document.querySelectorAll('.week'));
const keyPrefix = 'mathexam.mordkovich10.2020.semester1.v1.';
const storageMessage = document.getElementById('storage-message');

function restoreWeek() {
  const week = courseWeeks.find(item => '#' + item.id === location.hash);
  if (week) {
    week.open = true;
    week.scrollIntoView({ block: 'start' });
  }
}
window.addEventListener('hashchange', restoreWeek);
restoreWeek();

for (const week of courseWeeks) {
  week.querySelector('summary').addEventListener('click', () => {
    if (!week.open) history.replaceState(null, '', '#' + week.id);
  });
}

for (const question of document.querySelectorAll('.question')) {
  const form = question.querySelector('form');
  const input = form.querySelector('input');
  const feedback = question.querySelector('.feedback');
  const solution = question.querySelector('.solution');
  const expected = question.dataset.answer;
  const key = keyPrefix + question.id;

  function showSuccess() {
    feedback.textContent = 'Верно.';
    solution.hidden = false;
  }

  try {
    const saved = localStorage.getItem(key);
    if (saved !== null && PetersonMath.equal(saved, expected)) {
      input.value = saved;
      showSuccess();
    }
  } catch {
    storageMessage.textContent = 'Сохранение в браузере недоступно. Проверка ответов работает.';
  }

  input.addEventListener('input', () => {
    feedback.textContent = '';
    solution.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!PetersonMath.parse(input.value)) {
      feedback.textContent = 'Введи число. Для дроби подойдёт запись 3/4 или 0,75.';
      input.focus();
      return;
    }
    if (!PetersonMath.equal(input.value, expected)) {
      feedback.textContent = 'Пока не сходится. Открой подсказку и проверь свой ход.';
      return;
    }
    showSuccess();
    try {
      localStorage.setItem(key, input.value.trim());
    } catch {
      storageMessage.textContent = 'Ответ проверен. Браузеру не удалось его сохранить.';
    }
  });
}
