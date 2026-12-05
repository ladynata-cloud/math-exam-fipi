/* A room view of the course bank. Only the current task's collaborative work
 * crosses the existing board bridge. All content and figures come from the bank. */
(function (root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const map = root.ProfileExamMap;
  const labs = root.ProfilePartTwoLabs;
  const rows = [];
  for (const lesson of root.ProfilePartTwoLessons.concat(root.ProfileFinanceWrittenLessons)) {
    const finance = root.ProfileFinanceWrittenLessons.includes(lesson);
    const entry = finance ? map.get(16) : map.fromLegacyPartTwo(lesson.exam);
    const group = entry.number || entry.id;
    for (const [index, task] of lesson.tasks.entries()) {
      rows.push({lesson, task, index, group:String(group), entry,
        modelId:finance ? null : lesson.exam});
    }
  }
  const byId = new Map(rows.map(row => [row.task.id, row]));
  const groups = [...new Set(rows.map(row => row.group))].sort((a,b) => (Number(a)||100) - (Number(b)||100));
  const sample = group => rows.find(row => row.group === group);
  const option = (label, value) => new Option(label, value);
  const labFor = row => row.task.ledger ? {
    title:'Календарь платежей',question:'Проверьте собственный расчёт по одному периоду. Все суммы в тысячах рублей.',
    parameter:'Номер платежа',initial:1,min:1,max:row.task.ledger.length,step:1
  } : labs.labs[row.modelId];
  function blank(row) {
    return {task:row.task.id, step:0, hints:row.task.steps.map(() => false),
      answers:row.task.steps.map(() => ''), proof:'', model:false, parameter:labFor(row)?.initial ?? 0};
  }
  function valid(s) {
    if (!s || !byId.has(s.task)) return false;
    const row = byId.get(s.task), base = blank(row), lab = labFor(row);
    return Object.keys(s).length === Object.keys(base).length && Object.keys(base).every(k => Object.hasOwn(s,k))
      && Number.isInteger(s.step) && s.step >= 0 && s.step < row.task.steps.length
      && Array.isArray(s.hints) && s.hints.length === base.hints.length && s.hints.every(v => typeof v === 'boolean')
      && Array.isArray(s.answers) && s.answers.length === base.answers.length && s.answers.every(v => typeof v === 'string' && v.length <= 240)
      && typeof s.proof === 'string' && s.proof.length <= 3200 && typeof s.model === 'boolean'
      && (lab ? Number.isFinite(s.parameter) && s.parameter >= lab.min && s.parameter <= lab.max
        && Number.isInteger((s.parameter-lab.min)/lab.step) : s.parameter === 0 && !s.model);
  }
  const hash = location.hash.slice(1).split('/');
  const initial = hash[0] === 'task' ? byId.get(hash[1]) : hash[0] === 'exam' ? sample(hash[1]) : null;
  let state = blank(initial || sample('13'));
  let bridge;
  const groupLabel = row => row.entry.number ? '№' + row.entry.number + ' · ' + row.entry.title : 'Дополнительно · ' + row.entry.title;
  $('exam').replaceChildren(...groups.map(id => option(groupLabel(sample(id)), id)));
  function showScene(row) {
    if (row.task.ledger) {
      const line = row.task.ledger[state.parameter-1];
      const format = n => n.toLocaleString('ru-RU',{maximumFractionDigits:4});
      $('scene').textContent = 'Платёж №' + state.parameter;
      $('summary').textContent = 'Долг ' + format(line.before) + ' + проценты ' + format(line.interest) +
        ' − платёж ' + format(line.before+line.interest-line.after) + ' = остаток ' + format(line.after);
    } else {
      const scene = labs.scene(row.modelId, state.parameter);
      $('scene').innerHTML = scene.svg;
      $('summary').textContent = scene.summary;
    }
    $('parameter').value = state.parameter;
  }
  function paint() {
    const row = byId.get(state.task), current = row.task.steps[state.step];
    const peers = rows.filter(item => item.group === row.group && item.index === 0);
    $('exam').value = row.group;
    $('lesson').replaceChildren(...peers.map(x => option(x.lesson.title,x.lesson.id)));
    $('lesson').value = row.lesson.id;
    $('task').replaceChildren(...row.lesson.tasks.map((t,i) => option('Условие ' + (i+1), t.id)));
    $('task').value = state.task;
    $('title').textContent = row.lesson.title;
    // HTML in the three fields below is generated exclusively by authored course scripts.
    $('prompt').innerHTML = row.task.prompt;
    $('figure').innerHTML = row.task.construction ? '' : row.task.diagram || '';
    $('step-title').textContent = 'Шаг ' + (state.step+1) + ' из ' + row.task.steps.length;
    $('step-prompt').innerHTML = current.prompt;
    $('answer').value = state.answers[state.step];
    $('proof').value = state.proof;
    $('prev').disabled = state.step === 0;
    $('next').disabled = state.step+1 === row.task.steps.length;
    $('hint').setAttribute('aria-expanded',String(state.hints[state.step]));
    $('hint-text').hidden = !state.hints[state.step];
    $('hint-text').textContent = current.hint || '';
    const lab = labFor(row);
    $('lab').hidden = !lab;
    $('model-toggle').textContent = row.task.ledger ? 'Сверить расчёт по календарю' : 'Исследовать отдельный пример по теме';
    $('model').hidden = !state.model;
    $('model-toggle').setAttribute('aria-expanded',String(state.model));
    if (lab && state.model) {
      $('model-title').textContent = lab.title;
      $('model-question').textContent = lab.question;
      $('model-label').textContent = lab.parameter;
      Object.assign($('parameter'), {min:lab.min,max:lab.max,step:lab.step});
      showScene(row);
    }
  }
  function send() { bridge?.notifyStateChanged(); }
  function update() { paint(); send(); }
  function selectTask(row) { state = blank(row); update(); }
  $('exam').onchange = () => selectTask(sample($('exam').value));
  $('lesson').onchange = () => selectTask(rows.find(r => r.lesson.id === $('lesson').value));
  $('task').onchange = () => selectTask(byId.get($('task').value));
  $('prev').onclick = () => { if (state.step > 0) { state.step--; update(); } };
  $('next').onclick = () => { if (state.step+1 < state.answers.length) { state.step++; update(); } };
  $('hint').onclick = () => { state.hints[state.step] = !state.hints[state.step]; update(); };
  $('answer').oninput = () => { state.answers[state.step] = $('answer').value; send(); };
  $('proof').oninput = () => { state.proof = $('proof').value; send(); };
  $('model-toggle').onclick = () => { state.model = !state.model; update(); };
  $('parameter').oninput = () => { state.parameter = $('parameter').valueAsNumber; showScene(byId.get(state.task)); send(); };
  paint();
  if (initial) $('standalone').querySelector('a').href = 'trainer-board.html?' +
    new URLSearchParams({trainer:location.pathname+'#task/'+initial.task.id});
  if (root.parent !== root) {
    // On transport recovery the board reloads the child document. Its referrer
    // can then be the wrapper itself; parent identity is still authoritative.
    let parentURL;
    try { parentURL = new URL(root.parent.location.href); } catch { return; }
    if (parentURL.origin === location.origin && parentURL.pathname === '/trainers/trainer-board.html') {
      $('standalone').hidden = true;
      bridge = root.MathExamBoard.register({id:'ege-part-two-workshop',version:'1.0.0',stateSchemaVersion:1,
        parentOrigin:location.origin,getState:() => structuredClone(state),
        applyState(value) {
          if (!valid(value)) throw Error('Не удалось прочитать состояние совместного разбора');
          state = structuredClone(value); paint();
        }});
    }
  }
})(window);
