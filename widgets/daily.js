import { activities } from './catalog.js';
import { todayTask, dailyProgress, watchToday } from './daily-task.js';

const by = id => document.getElementById(id);
const answer = by('warm-answer');
const feedback = by('warm-feedback');
const next = by('warm-next');
const status = by('daily-streak');
let task;

function render(current) {
  status.textContent = dailyProgress(current.day).label;
  if (current.day === task?.day) return;
  const changed = !!task;
  task = current;
  const destination = 'play.html?kind=' + task.kind + '&variant=' + task.variant;
  by('daily-date').textContent = task.dateLabel;
  by('daily-title').textContent = activities[task.kind].title;
  by('daily-goal').textContent = task.goal;
  by('daily-link').href = destination;
  by('warm-prompt').textContent = task.prompt;
  by('warm-hint').textContent = task.hint;
  next.href = destination;
  next.hidden = true;
  answer.value = '';
  feedback.textContent = changed ? 'Наступил новый день. Попробуйте новую разминку.' : '';
  by('warmup').querySelector('.hint').open = false;

  const model = by('warm-model');
  model.replaceChildren();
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
}

by('warm-form').addEventListener('submit', event => {
  event.preventDefault();
  const current = todayTask();
  if (current.day !== task.day) return render(current);
  const raw = answer.value.trim();
  const number = /^\d{1,6}$/.test(raw) ? Number(raw) : NaN;
  next.hidden = number !== task.answer;
  if (!Number.isFinite(number)) feedback.textContent = 'Введите ответ целым числом.';
  else if (number === task.answer) {
    feedback.textContent = task.success;
    status.textContent = dailyProgress(task.day, true).label;
  } else if (number === task.common) feedback.textContent = task.correction;
  else feedback.textContent = task.hint;
});
answer.addEventListener('input', () => {
  feedback.textContent = '';
  next.hidden = true;
});
function showAnchor() {
  if (['#daily','#warmup'].includes(location.hash)) by('warmup').open = true;
}
watchToday(render);
by('daily').hidden = false;
showAnchor();
window.addEventListener('hashchange', showAnchor);
