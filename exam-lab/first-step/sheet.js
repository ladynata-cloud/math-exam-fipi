import { tasks } from './tasks.js';

const $ = selector => document.querySelector(selector);
const query = new URLSearchParams(location.search);
const id = query.get('task') ?? '13';
const later = query.get('later') === '1';
const phase = later ? 'later' : 'today';
const {active,projector} = window.MathExamClassroom ?? {};
// Never fall through to the teacher view if a classroom script fails to load.
const pupil = active || ['class','projector'].includes(query.get('mode')) ||
  ['wl','class','clean','student','embed','projector'].some(key => query.get(key) === '1');

function address(mode, follow = later) {
  const url = new URL('/exam-lab/first-step/', location.href);
  url.searchParams.set('task',id);
  if (follow) url.searchParams.set('later','1');
  if (mode) url.searchParams.set('mode',mode);
  return url.href;
}

function attempt() {
  $('article').append($('#attempt').content.cloneNode(true));
  const draft = $('#draft');
  const save = $('#save');
  draft.oninput = () => { save.disabled = !draft.value.trim(); };
  save.onclick = () => {
    if (!draft.value.trim()) return;
    draft.readOnly = !draft.readOnly;
    save.textContent = draft.readOnly ? 'Дополнить запись' : 'Зафиксировать ход';
    $('#status').textContent = draft.readOnly ? 'Первый ход записан. Продолжи решение в тетради.' : '';
    if (!draft.readOnly) draft.focus();
  };
  document.addEventListener('mx-class-reset',event => {
    event.preventDefault();
    draft.value = '';
    draft.readOnly = false;
    save.disabled = true;
    save.textContent = 'Зафиксировать ход';
    $('#status').textContent = '';
    draft.focus();
  });
}

function teacher(notes) {
  $('article').append($('#teacher').content.cloneNode(true));
  for (const key of ['question','trap','answer']) $('#' + key).textContent = notes[key];
  for (const step of notes.proof) {
    const paragraph = document.createElement('p');
    paragraph.textContent = step;
    $('#proof').append(paragraph);
  }
  $('#next').textContent = later ? 'Сравните с первой попыткой' : 'Через 3–5 дней · проверка без подсказки';
  $('#follow').href = address('class', !later);
  $('#follow').textContent = later ? 'Первое задание для ученика' : 'Контрольная задача для ученика';
  $('#companion').href = address('', !later);
  $('#companion').textContent = later ? 'Разбор первой задачи' : 'Разбор контрольной задачи';
  $('#student').href = address('class');
  $('[data-class-share]').dataset.classShare = address('class');
  $('[data-class-share]').dataset.classTitle = document.title;
  $('#project').href = address('projector');
  $('#print').onclick = () => window.print();
}

async function render() {
  if (!Object.hasOwn(tasks,id)) {
    $('#notice').textContent = 'Такого задания нет. Проверьте номер в ссылке.';
    return;
  }
  const task = tasks[id];
  const label = id === 'oge25' ? 'ОГЭ № 25' : id === 'base21' ? 'ЕГЭ · база № 21' : 'ЕГЭ · профиль № ' + id;
  const title = label.replace(' · ',' ') + ' · ' + task.topic + (later ? ' · контрольная задача' : '');
  document.title = title;
  $('#label').textContent = label;
  $('h1').textContent = task.topic;
  $('#edition').textContent = (pupil ? '' : 'Преподавателю · ') + (later ? 'Контрольная задача' : 'Первый ход');
  $('#statement').textContent = task[phase];
  $('article').hidden = false;
  $('#notice').hidden = true;

  if (pupil) attempt();
  if (pupil && !projector) return;
  const {guide} = await import('./guide.js');
  const notes = guide[id][phase];
  if (projector) {
    window.MathExamProjection = () => ({title, question:notes.question, answer:notes.answer, url:address('class')});
  } else {
    teacher(notes);
  }
}

render().catch(() => {
  $('#notice').hidden = false;
  $('#notice').textContent = 'Не удалось загрузить карточку целиком. Обновите страницу.';
});
