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
  const transfers=root.ProfilePartTwoTransfer;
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
    if(s && Object.hasOwn(s,'argumentChecks')){
      const {argumentChecks,...rest}=s;
      return methods.validArgumentChecks(argumentChecks)&&valid(rest);
    }
    if(s && Object.hasOwn(s,'transfer')){
      const {transfer,...base}=s;
      const card=transfers.byId.get(transfer?.id);
      return !!card && Object.keys(transfer).length===3 && typeof transfer.open==='boolean' &&
        transfers.anchorId(card)===base.task && transfers.validRoom(card,transfer.work) && valid(base);
    }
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
  function entryFromHash(){
    const [type,id]=location.hash.slice(1).split('/');
    const transfer=type==='transfer-check'?(id?transfers.byId.get(id):transfers.cards[0]):
      type==='task'?transfers.byId.get(id):null;
    const row=transfer?byId.get(transfers.anchorId(transfer)):type==='task'?byId.get(id):type==='exam'?sample(id):null;
    return {transfer,row};
  }
  const entry=entryFromHash();
  let state=blank(entry.row || sample('13'));
  if(entry.transfer)state.transfer={id:entry.transfer.id,open:true,work:transfers.emptyRoom(entry.transfer)};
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
  function showTransfer(row){
    const choices=transfers.cards.filter(c=>String(c.number)===(row.specialized?'16':row.group));
    const slot=state.transfer;
    $('transfer-picker').hidden=!choices.length;
    $('transfer-select').replaceChildren(option('Выберите пробу',''),...choices.map(c=>option(c.title,c.id)));
    $('transfer-select').value=slot?.id||'';
    const linked=slot?.id || choices.find(c=>transfers.anchorId(c)===row.task.id)?.id;
    $('transfer-return').hidden=!linked || !!slot?.open;
    $('transfer-return').textContent=slot?'Вернуться к этой пробе':'Изменить условие этой задачи';
    $('transfer-return').dataset.transferId=linked||'';
    $('transfer-room').hidden=!slot?.open;
    if(!slot?.open){$('transfer-room').replaceChildren();return false;}
    const active=()=>state.transfer===slot && slot.open && (!bridge || root.parent.document.body.classList.contains('control-owner'));
    transfers.mountRoom($('transfer-room'),transfers.byId.get(slot.id),slot.work,{active,actor,send,
      back(){if(active()){slot.open=false;update();$('transfer-return').focus({preventScroll:true});}}
    });
    for(const id of ['comparison','common','specialized','lab'])$(id).hidden=true;
    $('specialized').replaceChildren();
    return true;
  }
  function openTransfer(id){
    const card=transfers.byId.get(id);
    if(!card)return;
    const anchor=byId.get(transfers.anchorId(card));
    if(state.task!==anchor.task.id)state=freshTask(anchor);
    if(state.transfer?.id!==id)state.transfer={id,work:transfers.emptyRoom(card),open:true};
    state.transfer.open=true;
    update();
    const heading=$('transfer-room').querySelector('h1');heading.tabIndex=-1;heading.focus({preventScroll:true});
  }
  function paint() {
    const row = byId.get(state.task);
    $('standalone').querySelector('a').href='trainer-board.html?'+new URLSearchParams({
      trainer:location.pathname+(state.transfer?.open?transfers.hash(state.transfer.id):'#task/'+state.task)
    });
    const peers = rows.filter(item => item.group === row.group && item.index === 0);
    $('exam').value = row.group;
    $('lesson').replaceChildren(...peers.map(x => option(x.lesson.title,x.lesson.id)));
    $('lesson').value = row.lesson.id;
    $('task').replaceChildren(...row.lesson.tasks.map((t,i) => option('Условие ' + (i+1), t.id)));
    $('task').value = state.task;
    if(showTransfer(row))return;
    const roomState=state,comparison=roomState.comparison;
    const argument=roomState.argumentChecks?.[row.group]||methods.emptyArgument();
    methods.mountComparison($('comparison'),row.group,comparison,actor,send,id=>{
      if(id===state.task)update();else selectTask(byId.get(id));
      $('title').tabIndex=-1;$('title').focus({preventScroll:true});
    },{work:argument,active:()=>state===roomState&&(!bridge||root.parent.document.body.classList.contains('control-owner')),
      save:()=>{(roomState.argumentChecks??={})[row.group]=argument;send();}});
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
    $('prompt').innerHTML = ['rational-repeated','variable-log-inequality'].includes(row.task.meta?.kind)?row.task.independentFinal.prompt:row.task.prompt;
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
  function freshTask(row){
    const prior=state,next=blank(row);
    if(prior.argumentChecks)next.argumentChecks=prior.argumentChecks;
    // The pair belongs to the direction. Actual task drafts remain task-specific.
    if(next.comparison && byId.get(prior.task).group===row.group)next.comparison=prior.comparison;
    return next;
  }
  function selectTask(row){
    state=freshTask(row);update();
  }
  $('transfer-select').onchange=()=>{if($('transfer-select').value)openTransfer($('transfer-select').value);else $('transfer-select').value=state.transfer?.id||'';};
  $('transfer-return').onclick=()=>openTransfer($('transfer-return').dataset.transferId);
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
  // The board host owns iframe navigation. In a standalone tab, changing
  // only the fragment keeps the document alive and must update the exercise.
  if(root.parent===root)root.addEventListener('hashchange',()=>{
    const next=entryFromHash();
    if(next.transfer)openTransfer(next.transfer.id);
    else if(next.row)selectTask(next.row);
  });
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
          if(row && !row.specialized)value={...value,recovery:methods.restoreRecovery(row.task,value.recovery)};
          if(row && !row.specialized && !Object.hasOwn(value,'comparison'))value={...value,comparison:methods.emptyComparison(row.group)};
          if (!valid(value)) throw Error('Не удалось прочитать состояние совместного разбора');
          state = structuredClone(value); paint();
        }});
    }
  }
})(window);
