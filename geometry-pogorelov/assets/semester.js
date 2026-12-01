'use strict';

function revealGrade() {
  const grade = document.getElementById(location.hash.slice(1));
  if (grade && grade.matches('details.term')) grade.open = true;
}
window.addEventListener('hashchange', revealGrade);
revealGrade();

for (const form of document.querySelectorAll('.practice form')) {
  const steps = [...form.querySelectorAll('.step')];
  const feedback = form.querySelector('.feedback');
  const retry = form.querySelector('[type="reset"]');
  let current = 0;

  function activate(index) {
    retry.hidden = index < steps.length;
    steps.forEach((step, position) => {
      step.hidden = position > index;
      step.querySelector('input').readOnly = position < index;
      step.querySelector('input').disabled = position > index;
      step.querySelector('button').hidden = position !== index;
    });
  }
  activate(current);

  form.addEventListener('reset', () => {
    current = 0;
    feedback.textContent = '';
    steps.forEach(step => step.querySelector('input').removeAttribute('aria-invalid'));
    activate(current);
    steps[0].querySelector('input').focus();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (current === steps.length) return;
    const step = steps[current];
    const input = step.querySelector('input');
    const hint = step.querySelector('.hint');
    const correct = GeoTasks.equal(input.value, Number(step.dataset.answer));
    input.setAttribute('aria-invalid', String(!correct));
    if (!correct) {
      feedback.textContent = hint.textContent;
      input.focus();
      return;
    }
    current++;
    activate(current);
    feedback.textContent = current === steps.length ? 'Оба шага верны. Можно перейти к следующей теме.' : 'Первый шаг верен.';
    if (current < steps.length) steps[current].querySelector('input').focus();
  });
}
