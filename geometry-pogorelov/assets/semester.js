'use strict';

function revealGrade() {
  const grade = document.getElementById(location.hash.slice(1));
  if (grade && grade.matches('details.term')) grade.open = true;
}
window.addEventListener('hashchange', revealGrade);
revealGrade();

function matches(value, expected) {
  // Fractions and decimal literals use exact rational arithmetic. Keep the
  // atlas expression parser for arithmetic such as (360−84)/2.
  if (/^[+−–-]?(?:\d+[.,]?\d*|[.,]\d+)(?:\s*\/\s*\d+)?$/.test(value.trim())) {
    return PetersonMath.equal(value.replace(/–/g, '-'), expected);
  }
  try {
    const answer = GeoTasks.number(value);
    const target = Number(expected);
    return Math.abs(answer - target) <= 4 * Number.EPSILON * Math.max(1, Math.abs(target));
  } catch { return false; }
}

for (const form of document.querySelectorAll('.practice form')) {
  const steps = [...form.querySelectorAll('.step')];
  const feedback = form.querySelector('.feedback');
  const retry = form.querySelector('[type="reset"]');
  const example = form.parentElement.querySelector('details');
  const key = 'mathexam.pogorelov.semester.' + form.dataset.checkpoint;
  let answers = [];
  let assisted = false;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Array.isArray(saved.answers) && saved.answers.length <= steps.length &&
        saved.answers.every((value, i) => typeof value === 'string' && matches(value, steps[i].dataset.answer))) {
      answers = saved.answers;
      assisted = saved.assisted === true;
    }
  } catch { /* Practice also works without storage. */ }

  function save() {
    try { localStorage.setItem(key, JSON.stringify({answers, assisted})); } catch { /* Optional. */ }
  }

  function render() {
    const current = answers.length;
    retry.hidden = current < steps.length;
    steps.forEach((step, index) => {
      const input = step.querySelector('input');
      step.hidden = index > current;
      input.readOnly = index < current;
      input.disabled = index > current;
      if (index < current) input.value = answers[index];
      step.querySelector('button').hidden = index !== current;
    });
    if (current === steps.length) {
      feedback.textContent = 'Оба шага верны. ' + (assisted ? 'Задача решена с помощью.' : 'Ты решил задачу самостоятельно.');
    } else if (current === 1) feedback.textContent = 'Первый шаг верен.';
    else feedback.textContent = '';
  }
  render();

  example.addEventListener('toggle', () => {
    if (example.open && answers.length < steps.length) { assisted = true; save(); }
  });
  form.addEventListener('reset', () => {
    answers = [];
    assisted = false;
    example.open = false;
    save();
    steps.forEach(step => step.querySelector('input').removeAttribute('aria-invalid'));
    render();
    steps[0].querySelector('input').focus();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const step = steps[answers.length];
    if (!step) return;
    const input = step.querySelector('input');
    const correct = matches(input.value, step.dataset.answer);
    input.setAttribute('aria-invalid', String(!correct));
    if (!correct) {
      assisted = true;
      save();
      feedback.textContent = step.querySelector('.hint').textContent;
      input.focus();
      return;
    }
    assisted ||= example.open;
    answers.push(input.value.trim());
    save();
    render();
    if (answers.length < steps.length) steps[answers.length].querySelector('input').focus();
  });
}
