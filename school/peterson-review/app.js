'use strict';
(() => {
  const grade = new URLSearchParams(location.search).get('grade');
  if (grade !== '5' && grade !== '6') return;
  const topics = reviewCourses[grade];
  const storageKey = 'mathexam:peterson:review:v1:' + grade;
  const lessonReturnKey = storageKey + ':lesson-return';
  const byId = id => document.getElementById(id);
  let records;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || '{}');
    records = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { records = {}; }
  function save() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(records)); } catch { /* Keep working in memory. */ }
  }

  // The author-supplied expressions are simple fractions, with at most one unknown.
  function maths(node, value, markProportion = false) {
    node.replaceChildren();
    const ns = 'http://www.w3.org/1998/Math/MathML';
    let end = 0;
    let position = 0;
    for (const match of value.matchAll(/(\d+|x)\/(\d+|x)/g)) {
      node.append(value.slice(end, match.index));
      const math = document.createElementNS(ns, 'math');
      const frac = document.createElementNS(ns, 'mfrac');
      for (const part of match.slice(1)) {
        const atom = document.createElementNS(ns, part === 'x' ? 'mi' : 'mn');
        if (markProportion) {
          const outer = position === 0 || position === 3;
          atom.setAttribute('mathcolor', outer ? '#9d352e' : '#174f93');
          position++;
        }
        atom.textContent = part;
        frac.append(atom);
      }
      math.append(frac);
      node.append(math);
      end = match.index + match[0].length;
    }
    node.append(value.slice(end));
  }

  const course = '../peterson' + grade + '/';
  byId('course-link').href = course;
  byId('course-link').textContent = 'К курсу ' + grade + ' класса';
  byId('grade-label').textContent = 'Дорофеев — Петерсон · ' + grade + ' класс';
  byId('choose').hidden = true;
  byId('work').hidden = false;
  byId('sequence-' + grade).hidden = false;
  const select = byId('topic');
  topics.forEach(topic => select.add(new Option(topic.title, topic.id)));
  let topic, record;
  // The course menu leads back to the grade without a topic fragment.
  let returningTopic;
  try {
    const previous = sessionStorage.getItem(lessonReturnKey);
    sessionStorage.removeItem(lessonReturnKey);
    if (!location.hash && topics.some(item => item.id === previous)) {
      history.replaceState(history.state, '', '#' + previous);
      returningTopic = previous;
    }
  } catch { /* A direct link still works when session storage is unavailable. */ }
  function render() {
    topic = topics.find(item => item.id === location.hash.slice(1)) || topics[0];
    select.value = topic.id;
    record = records[topic.id];
    if (!record || !Number.isInteger(record.step) || record.step < 0 || record.step > 2 || typeof record.value !== 'string') {
      record = records[topic.id] = {step: 0, value: '', done: false, helped: false, missed: false};
    }
    const last = record.step === 2;
    const complete = last && record.done;
    const stage = ['Разбор · шаг 1 из 2', 'Разбор · шаг 2 из 2', 'Новое условие · реши самостоятельно'];
    byId('step-label').textContent = stage[record.step];
    byId('task-title').textContent = topic.title;
    byId('lesson-link').href = course + (grade === '5' ? '#topic/' + topic.id + '/discover' : '#lesson/' + topic.id);
    byId('story').hidden = last;
    const proportion = grade === '6' && topic.id === 'p17';
    byId('pairs').hidden = !proportion;
    maths(byId('story'), last ? '' : topic.story, proportion);
    const recap = byId('recap');
    recap.hidden = record.step !== 1;
    if (!recap.hidden) maths(recap, 'Первый шаг: ' + topic.steps[0][1] + '.');
    const [question, , hint] = topic.steps[record.step];
    maths(byId('question'), question, proportion);
    byId('answer').value = record.value;
    byId('answer').readOnly = !!record.done;
    byId('verify').hidden = byId('hint').hidden = !!record.done;
    byId('help').hidden = !record.helped;
    maths(byId('help'), hint);
    const independent = !record.missed && !record.helped && !record.consulted;
    byId('status').textContent = record.done
      ? complete ? (independent ? 'Верно с первой попытки, без подсказки.' : 'Верно. Новую задачу удалось решить после повторной попытки, подсказки или обращения к уроку.') : 'Верно. Можно перейти к следующему шагу.'
      : record.missed ? 'Пока не сходится. Проверь действие и попробуй ещё раз.' : '';
    const next = byId('advance');
    next.hidden = !record.done;
    if (record.done) {
      if (!last) next.textContent = record.step === 0 ? 'Второй шаг →' : 'Решить новую задачу →';
      else {
        const nextTopic = topics.find(t => !(records[t.id]?.step === 2 && records[t.id]?.done));
        next.hidden = !nextTopic;
        next.textContent = 'Следующая тема →';
      }
    }
    const finished = topics.filter(t => records[t.id]?.step === 2 && records[t.id]?.done);
    const first = finished.filter(t => !records[t.id].missed && !records[t.id].helped && !records[t.id].consulted);
    byId('summary').textContent = 'Новые задачи в этой вкладке: ' + finished.length + ' из ' + topics.length +
      '. С первой попытки без подсказки: ' + first.length + '.';
  }
  select.addEventListener('change', () => { location.hash = select.value; });
  byId('answer').addEventListener('input', event => {
    record.value = event.target.value;
    save();
  });
  function consultLesson(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    if (event.type === 'click' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      try { sessionStorage.setItem(lessonReturnKey, topic.id); } catch { /* Storage is optional. */ }
    }
    if (record.step === 2 && !record.done) {
      record.consulted = true;
      save();
    }
  }
  byId('lesson-link').addEventListener('click', consultLesson);
  byId('lesson-link').addEventListener('auxclick', consultLesson);
  const sequence = byId('sequence-' + grade);
  function consultFromSequence(event) {
    const link = event.target.closest('a');
    if (link?.closest('[data-lesson]')?.dataset.lesson === topic.id && link.hash !== '#' + topic.id) consultLesson(event);
    if (event.type === 'click' && link?.hash === '#' + topic.id && location.hash === link.hash) byId('task-title').focus();
  }
  sequence.addEventListener('click', consultFromSequence);
  sequence.addEventListener('auxclick', consultFromSequence);
  byId('hint').addEventListener('click', () => {
    record.helped = true;
    save();
    render();
    byId('answer').focus();
  });
  byId('answer-form').addEventListener('submit', event => {
    event.preventDefault();
    if (record.done) return;
    const value = byId('answer').value.trim();
    if (!value) return;
    record.value = value;
    record.done = PetersonMath.equal(value, topic.steps[record.step][1]);
    if (!record.done) record.missed = true;
    save();
    render();
    if (record.done && !byId('advance').hidden) byId('advance').focus();
    if (!record.done) byId('answer').select();
  });
  byId('advance').addEventListener('click', () => {
    if (!record.done) return;
    if (record.step === 2) {
      const next = topics.find(t => !(records[t.id]?.step === 2 && records[t.id]?.done));
      if (next) location.hash = next.id;
      return;
    }
    Object.assign(record, {step: record.step + 1, value: '', done: false, helped: false, missed: false});
    save();
    render();
    byId('answer').focus();
  });
  window.addEventListener('hashchange', () => { render(); byId('task-title').focus(); });
  render();
  if (returningTopic) byId('task-title').focus();
})();
