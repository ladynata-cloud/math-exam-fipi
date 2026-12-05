/* A room view of the course bank. Only the current task's collaborative work
 * crosses the existing board bridge. All content and figures come from the bank. */
(function (root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const map = root.ProfileExamMap;
  const labs = root.ProfilePartTwoLabs;
  const methods=root.ProfileBoardTaskMethods;
  const firstDraft=$('first-draft'),firstInput=$('first-move');
  const rows = [];
  for (const lesson of root.ProfilePartTwoLessons.concat(root.ProfileFinanceWrittenLessons)) {
    const finance = root.ProfileFinanceWrittenLessons.includes(lesson);
    const entry = finance ? map.get(16) : map.fromLegacyPartTwo(lesson.exam);
    const group = entry.number || entry.id;
    for (const [index, source] of lesson.tasks.entries()) {
      // Dihedral tasks have a course-owned progressive view. Begin with the
      // unmarked diagram, then reveal each authorised line/angle in order.
      const view = root.ProfileDihedralView?.(source.id);
      // Twelve independent equations deliberately contain no guided steps.
      // Use the same equation field descriptors as the independent task page.
      const answerForm = source.steps.length ? null :
        root.ProfileEquationFields.forTask(lesson,source,'independent',true);
      let task = view ? {...source, ...view, steps:[
        ...view.construction, ...source.steps.map((step,i) => ({...step,
          figure:i === 1 ? view.angleQuestionFigure : view.solutionFigures[i]}))
      ]} : source;
      if (answerForm) {
        const prompts = answerForm.fields.map(f => f.label + '. ' + f.format);
        if (prompts.length === 1) prompts.unshift(source.proof.prompt);
        task = {...source, steps:prompts.map((prompt,i) => ({prompt,hint:source.hints[i]}))};
      }
      rows.push({lesson, task, index, group:String(group), entry,
        modelId:finance ? null : lesson.exam});
    }
  }
  const optimal = root.ProfileOptimalChoice;
  for (const station of optimal?.stations || []) {
    const lesson = {id:'oc-'+station.id,title:station.title,tasks:station.tasks.map((task,i) => ({
      id:optimal.roomId(station.id,i),source:task
    }))};
    for (const [index,task] of lesson.tasks.entries()) {
      rows.push({lesson,task,index,group:'optimal-choice', entry:{title:'Школа оптимального выбора · дополнительные задачи'},
        specialized:true,guided:station.id!=='mixed' && index===0});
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
    if (row.specialized) return {task:row.task.id,firstMove:'',work:optimal.emptyRoom(row.task.source,row.guided)};
    return {task:row.task.id, firstMove:'', recovery:methods.empty(row.task), comparison:methods.emptyComparison(row.group), step:0, hints:row.task.steps.map(() => false),
      answers:row.task.steps.map(() => ''), proof:'', model:false, parameter:labFor(row)?.initial ?? 0};
  }
  function valid(s) {
    if (!s || !byId.has(s.task) || typeof s.firstMove!=='string' || s.firstMove.length>480) return false;
    const row = byId.get(s.task);
    if (row.specialized) return Object.keys(s).length === 3 && optimal.validRoom(row.task.source,s.work);
    const base = blank(row), lab = labFor(row);
    return Object.keys(s).length === Object.keys(base).length && Object.keys(base).every(k => Object.hasOwn(s,k))
      && methods.valid(row.task,s.recovery) && methods.validComparison(row.group,s.comparison)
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
  function actor(){
    if(!bridge)return 'local';
    return root.parent.document.body.classList.contains('student-mode')?'student':'teacher';
  }
  function placeFirstDraft(after){
    after.after(firstDraft);firstInput.value=state.firstMove;
  }
  function paint() {
    const row = byId.get(state.task);
    const peers = rows.filter(item => item.group === row.group && item.index === 0);
    $('exam').value = row.group;
    $('lesson').replaceChildren(...peers.map(x => option(x.lesson.title,x.lesson.id)));
    $('lesson').value = row.lesson.id;
    $('task').replaceChildren(...row.lesson.tasks.map((t,i) => option('Условие ' + (i+1), t.id)));
    $('task').value = state.task;
    methods.mountComparison($('comparison'),row.group,state.comparison,actor,send,id=>{
      if(id===state.task)update();else selectTask(byId.get(id));
      $('title').tabIndex=-1;$('title').focus({preventScroll:true});
    });
    $('common').hidden = !!row.specialized;
    $('specialized').hidden = !row.specialized;
    if (row.specialized) {
      $('lab').hidden = true;
      optimal.mountRoom($('specialized'),row.task.source,row.index,state.work,work => {
        // Re-rendering a details element can dispatch a deferred native toggle.
        // A receiver publishes only a material change to the current form.
        if (state.task !== row.task.id || JSON.stringify(work) === JSON.stringify(state.work)) return;
        state.work = work; send();
      },actor);
      placeFirstDraft($('specialized').querySelector('.condition > p'));
      return;
    }
    placeFirstDraft($('prompt'));
    $('specialized').replaceChildren();
    const current = row.task.steps[state.step];
    $('title').textContent = row.lesson.title;
    // HTML in the three fields below is generated exclusively by authored course scripts.
    $('prompt').innerHTML = row.task.meta?.kind==='rational-repeated'?row.task.independentFinal.prompt:row.task.prompt;
    $('figure').innerHTML = current.figure?.diagram || row.task.diagram || '';
    methods.mount($('recovery'),$('figure'),row.task,state.recovery,actor,send);
    $('caption').textContent = current.figure?.caption || '';
    $('construction').replaceChildren();
    if (current.choices) {
      current.choices.forEach(choice => {
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = choice;
        button.setAttribute('aria-pressed',String(state.answers[state.step] === choice));
        button.onclick = () => {state.answers[state.step] = choice; update();};
        $('construction').append(button);
      });
    }
    const choiceIndex = current.choices?.indexOf(state.answers[state.step]) ?? -1;
    $('choice-feedback').textContent = choiceIndex < 0 ? '' : choiceIndex === current.answer ?
      'Верно. Объясните выбор луча или ребра.' : 'Проверьте, в какой грани лежит выбранная линия.';
    $('answer').readOnly = !!current.choices;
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
  function selectTask(row) {
    const prior=state;state=blank(row);
    // The pair belongs to the direction. Actual task drafts remain task-specific.
    if(state.comparison && byId.get(prior.task).group===row.group)state.comparison=prior.comparison;
    update();
  }
  $('exam').onchange = () => selectTask(sample($('exam').value));
  $('lesson').onchange = () => selectTask(rows.find(r => r.lesson.id === $('lesson').value));
  $('task').onchange = () => selectTask(byId.get($('task').value));
  $('prev').onclick = () => { if (state.step > 0) { state.step--; update(); } };
  $('next').onclick = () => { if (state.step+1 < state.answers.length) { state.step++; update(); } };
  $('hint').onclick = () => { state.hints[state.step] = !state.hints[state.step]; update(); };
  $('answer').oninput = () => { state.answers[state.step] = $('answer').value; send(); };
  firstInput.oninput=()=>{state.firstMove=firstInput.value;send();};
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
          // The first preview contained the three calculation steps only.
          // Retain their drafts if a room restores that unsplit dihedral view.
          const prefix = byId.get(value?.task)?.task.construction?.length;
          if (prefix && Array.isArray(value.answers) && Array.isArray(value.hints) &&
              value.answers.length + prefix === byId.get(value.task).task.steps.length) {
            value = {...value, step:value.step+prefix, hints:[...Array(prefix).fill(false), ...value.hints],
              answers:[...Array(prefix).fill(''), ...value.answers]};
          }
          // Add room-only fields when reopening snapshots from the original workshop.
          const row=byId.get(value?.task);
          if(row?.specialized)value={...value,work:optimal.restoreRoom(value.work)};
          if(row && !Object.hasOwn(value,'firstMove'))value={...value,firstMove:''};
          if(row && !row.specialized && !Object.hasOwn(value,'recovery'))value={...value,recovery:methods.empty(row.task)};
          if(row && !row.specialized && !Object.hasOwn(value,'comparison'))value={...value,comparison:methods.emptyComparison(row.group)};
          if (!valid(value)) throw Error('Не удалось прочитать состояние совместного разбора');
          state = structuredClone(value); paint();
        }});
    }
  }
})(window);
