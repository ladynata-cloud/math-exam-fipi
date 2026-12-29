(function () {
  'use strict';
  const M=window.TextbookMath, Sources=window.VilenkinSourceLabels, KEY='mathexam-vilenkin6-textbook-2024-v1';
  const managed=window.MathExamLearning?.managed===true||new URLSearchParams(location.search).get('learning')==='1';
  let managedContracts=null,managedSpec=null,managedReady=false,managedReadonly=true,managedApplying=false,managedNotify=()=>{},managedUnits=[];
  const main=document.getElementById('main');
  const bookNav=!managed&&document.querySelector('.site-header nav');
  if(bookNav){
    const catalogue=document.createElement('a');
    catalogue.href='/courses/';
    catalogue.textContent='Все курсы';
    bookNav.classList.add('book-path');
    bookNav.append(catalogue);
  }
  document.querySelector('.skip-link')?.addEventListener('click',event=>{event.preventDefault();main.focus();main.scrollIntoView?.({block:'start'});});
  const statusLabels={independent:'Решено самостоятельно',assisted:'Решено с помощью',learned:'Разобрано по шагам',manual:'Проверено по памятке',repeated:'Решено повторно'};
  const roleLabels={learn:'Разбираем вместе',practice:'Тренируемся',check:'Проверяем себя'};
  const supplementStages={example:'Разбираем примеры',practice:'Тренируемся двумя способами',check:'Проверяем себя'};
  const methodLabels={chain:'По очереди',factors:'Через простые множители'};
  let units=[], taskMap=new Map(), unitMap=new Map(), state={version:1,last:'',tasks:{}}, resetPending=false, writesBlocked=false, renderEpoch=0;
  const text=v=>M.esc(v), fmt=v=>M.fmt(v), limited=(v,n=180)=>typeof v==='string'?v.slice(0,n):'';
  const taskURL=(unit,task)=>`#unit/${unit.id}/task/${encodeURIComponent(task.id)}`;
  const unitURL=unit=>`#unit/${unit.id}`;
  const isSupplement=unit=>unit?.kind==='author-supplement'&&unit.id===1008;
  const bookUnits=()=>units.filter(unit=>!isSupplement(unit));
  function setSupplementView(value){document.body.classList.toggle('supplement-task',value);}
  const viewIsCurrent=(epoch,hash)=>epoch===renderEpoch&&location.hash===hash&&(!managed||managedReady&&!managedReadonly&&!managedApplying);
  function guardLinks(epoch,hash){main.querySelectorAll('a').forEach(link=>{
    // The isolated task returns to its owning cabinet's existing catalogue.
    if(managed&&link.getAttribute('href')==='#'){
      link.dataset.managedCourseCatalog='';
      link.setAttribute('aria-label','Все темы курса в кабинете');
      link.setAttribute('aria-disabled',String(managedReadonly||!managedReady));
      link.addEventListener('click',event=>{
        event.preventDefault();
        if(viewIsCurrent(epoch,hash))managedNotify({kind:'navigate',details:{target:'vilenkin-textbook-catalog'},state:managedSnapshot()});
      });
      return;
    }
    if(managed&&link.getAttribute('href')?.startsWith('#')&&link.getAttribute('href')!==managedRoute()){
      link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.title='Другую задачу можно выбрать в маршруте кабинета.';
    }
    link.addEventListener('click',event=>{if(!viewIsCurrent(epoch,hash))event.preventDefault();});
  });}
  function resultStatus(task,p,manual){return manual?'manual':task.role==='learn'?'learned':p.helped||p.mode==='guided'?'assisted':p.repeated?'repeated':'independent';}
  function hasPriorWork(p){return !!p&&(!!p.status||p.helped||p.solution||p.repeated||p.attempts>0||p.step>0||p.hintKeys?.length>0||p.hiddenHints?.length>0||p.revealedSteps?.length>0);}
  function getProgress(task) {
    if (!state.tasks[task.id]) state.tasks[task.id]={mode:task.role==='learn'?'guided':'independent',step:0,draft:'',stepDrafts:[],hintKeys:[],hiddenHints:[],revealedSteps:[],manualChecks:{},feedback:{},wrongCounts:{},helped:false,solution:false,reviewedAfter:false,status:'',repeated:false,attempts:0};
    return state.tasks[task.id];
  }
  function safeProgress(raw,task) {
    if (!raw || typeof raw!=='object' || Array.isArray(raw)) return null;
    const steps=task.steps || [], max=steps.length;
    const p={mode:task.role==='learn'?'guided':raw.mode==='guided'?'guided':'independent',step:Number.isInteger(raw.step)?Math.max(0,Math.min(max,raw.step)):0,
      draft:limited(raw.draft),stepDrafts:Array.isArray(raw.stepDrafts)?raw.stepDrafts.slice(0,max).map(v=>limited(v)):[],
      hintKeys:Array.isArray(raw.hintKeys)?[...new Set(raw.hintKeys.filter(k=>k==='final'||Number.isInteger(k)&&k>=0&&k<max))].slice(0,max+1):[],
      hiddenHints:Array.isArray(raw.hiddenHints)?raw.hiddenHints.filter(k=>k==='final'||Number.isInteger(k)&&k>=0&&k<max).slice(0,max+1):[],
      revealedSteps:Array.isArray(raw.revealedSteps)?raw.revealedSteps.filter(k=>Number.isInteger(k)&&k>=0&&k<max).slice(0,max):[],
      manualChecks:{},feedback:{},wrongCounts:{},reviewedAfter:false,ruleOpen:raw.ruleOpen===true,helped:raw.helped===true,solution:raw.solution===true,status:Object.hasOwn(statusLabels,raw.status)?raw.status:'',repeated:raw.repeated===true||raw.status==='repeated',attempts:Number.isInteger(raw.attempts)?Math.max(0,Math.min(10000,raw.attempts)):0};
    const keys=['final',...steps.map((_,i)=>String(i))];
    for (const k of keys) {
      const item=k==='final'?task:steps[Number(k)], checks=raw.manualChecks?.[k];
      if (Array.isArray(checks)) p.manualChecks[k]=checks.slice(0,(item.selfCheck || []).length).map(v=>v===true);
      const f=raw.feedback?.[k];
      if (f && ['wrong','format','manual'].includes(f.kind)) p.feedback[k]={kind:f.kind};
      const wrong=raw.wrongCounts?.[k];
      if(Number.isInteger(wrong)&&wrong>0)p.wrongCounts[k]=Math.min(10000,wrong);
    }
    // A stored label is not evidence of a valid answer. Rebuild it from the
    // checked draft/step prefix and preserve every surviving sign of help.
    p.helped=p.helped||p.solution||p.ruleOpen||p.hintKeys.length>0||p.hiddenHints.length>0||p.revealedSteps.length>0||raw.status==='assisted'||(task.role!=='learn'&&p.mode==='guided');
    const verified=(item,key,value)=>item.answerType==='self-check'
      ? (item.selfCheck || []).length>0&&item.selfCheck.every((_,i)=>p.manualChecks[String(key)]?.[i]===true)
      : M.check(value,item.answer,item.answerType || 'number').ok;
    const claimedStep=p.step;
    p.step=0;
    while(p.step<claimedStep){
      const item=steps[p.step],revealed=item.answerType!=='self-check'&&p.revealedSteps.includes(p.step);
      if(!revealed&&!verified(item,p.step,p.stepDrafts[p.step] || ''))break;
      p.step++;
    }
    const claimedComplete=Object.hasOwn(statusLabels,raw.status);
    const validComplete=p.mode==='guided'?p.step===max&&max>0:verified(task,'final',p.draft);
    const manual=task.answerType==='self-check'||(p.mode==='guided'&&steps[max-1]?.answerType==='self-check');
    if(raw.status==='learned'&&task.role!=='learn'||raw.status==='manual'&&!manual)p.repeated=true;
    p.status=claimedComplete&&validComplete?resultStatus(task,p,manual):'';
    if(claimedComplete&&!validComplete)p.repeated=true;
    if(!p.status&&p.mode==='guided'&&p.step===max&&max>0)p.status=resultStatus(task,p,manual);
    p.reviewedAfter=!!p.status&&raw.reviewedAfter===true;
    return p;
  }
  function loadState() {
    if(managed)return;
    try {
      const raw=localStorage.getItem(KEY); if (!raw) return; if(raw.length>250000)throw new Error('oversize');
      const saved=JSON.parse(raw); if (!saved || saved.version!==1 || typeof saved.tasks!=='object' || !saved.tasks || Array.isArray(saved.tasks))throw new Error('invalid state');
      state.last=limited(saved.last,220);
      if(taskMap.get(saved.activeCheck)?.role==='check')state.activeCheck=saved.activeCheck;
      units.forEach(u=>{if(saved[`pitfalls${u.id}`]===true)state[`pitfalls${u.id}`]=true;});
      for (const [id,task] of taskMap) { const p=safeProgress(saved.tasks[id],task); if(p) state.tasks[id]=p; }
    } catch (_) { writesBlocked=true;announceStorage(false); }
  }
  function announceStorage(ok) { const n=document.getElementById('save-status'); if(n)n.textContent=managed?(ok?'Статус облачного сохранения показан в кабинете над заданием.':'Это изменение ещё не передано в кабинет. Не закрывай работу; проверь сообщение над заданием.'):writesBlocked?'Не удалось прочитать сохранённую работу. Прежняя запись сохранена без изменений; новые ответы останутся только в этой вкладке.':ok?'Работа сохраняется в этом браузере.':'Браузер не разрешил сохранить работу. Не закрывай эту вкладку до конца занятия.'; }
  function save(kind='input',details={}) {
    if(managed){
      if(!managedReady||managedReadonly||managedApplying)return false;
      try{const snapshot=managedSnapshot();managedNotify({kind,details,state:snapshot});announceStorage(true);return true;}
      catch(_){announceStorage(false);return false;}
    }
    if(writesBlocked){announceStorage(false);return false;}try {localStorage.setItem(KEY,JSON.stringify(state));announceStorage(true);return true;}catch(_){announceStorage(false);return false;}
  }
  function progressSummary(unit) {
    const counts={independent:0,assisted:0,learned:0,manual:0,repeated:0};
    unit.tasks.forEach(t=>{const s=state.tasks[t.id]?.status;if(Object.hasOwn(counts,s))counts[s]++;});
    return {counts,total:Object.values(counts).reduce((a,b)=>a+b,0)};
  }
  function sourceHTML(task,unit) {
    const s=task.source;
    if(s.kind==='author')return `<p class="source source-author"><strong>${fmt(Sources.taskLabel(task))}</strong><br>К теме НОК · пункт ${text(unit.relatedPoint)}</p>`;
    return `<p class="source"><strong>${fmt(Sources.taskLabel(task))}</strong><br>${text(Sources.sectionLabel(unit.id))}<br><a href="textbook.pdf#page=${Number(s.page)+1}" target="_blank" rel="noopener">с. ${Number(s.page)} учебника</a></p>`;
  }
  function mountSupport(unit,epoch,hash,task=null,p=null) {
    const host=main.querySelector('[data-study-support]');
    if(!host||!window.VilenkinStudySupport)return;
    window.VilenkinStudySupport.mount(host,{unitId:isSupplement(unit)?unit.relatedPoint:unit.id,answerType:task?.answerType,actionsHost:main.querySelector('.work .help-actions'),isCurrent:()=>viewIsCurrent(epoch,hash)&&(!task||state.tasks[task.id]===p),onUse(reason){
      if(!task||p.status)return;
      p.helped=true;
      save('hint',{resource:reason});
      const note=host.querySelector('[data-help-status]')||document.createElement('p');
      note.dataset.helpStatus='true';note.className='status-detail';note.textContent='В этой задаче ты воспользовался справкой. Работа будет отмечена как выполненная с помощью.';
      if(!note.parentNode)host.append(note);
    }});
  }
  function visualHTML(visual) {
    if (!visual) return '';
    if (visual.type==='image' && /^textbook-data\/figures\/[A-Za-z0-9._-]+\.(png|jpg|webp|svg)$/.test(visual.src)) return `<figure><img class="task-image" src="${text(visual.src)}" alt="${text(visual.alt || 'Рисунок к заданию из учебника')}"><figcaption class="figure-note">Рисунок из учебника</figcaption></figure>`;
    if (visual.type==='table') return `<div class="table-wrap"><table>${visual.headers?`<thead><tr>${visual.headers.map(h=>`<th scope="col">${fmt(h)}</th>`).join('')}</tr></thead>`:''}<tbody>${(visual.rows || []).map(row=>`<tr>${row.map(cell=>`<td>${fmt(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return '';
  }
  function supplementGroups(unit,stage) {
    const groups=new Map();
    for(const task of unit.tasks.filter(task=>task.stage===stage)){
      if(!groups.has(task.groupId))groups.set(task.groupId,{id:task.groupId,numbers:task.numbers,tasks:[]});
      groups.get(task.groupId).tasks.push(task);
    }
    return [...groups.values()];
  }
  function supplementOverviewHTML(unit) {
    const count=stage=>supplementGroups(unit,stage).length;
    return `<section class="card supplement-overview" data-author-supplement="${unit.id}"><p class="eyebrow">Авторское дополнение MathExam · к теме НОК</p><h2>${text(unit.title)}</h2><p>Сначала научимся находить НОК по очереди для двух чисел. Затем соберём его из простых множителей всех исходных чисел.</p><p class="muted">${count('example')} разобранных примера, ${count('practice')} тренировочных условий с выбором способа и ${count('check')} новых проверочных заданий.</p><a class="button-link" href="${unitURL(unit)}">НОК трёх и более чисел →</a></section>`;
  }
  function supplementTasksHTML(unit) {
    const names={example:'Пример',practice:'Тренировка',check:'Проверка'};
    return Object.entries(supplementStages).map(([stage,title])=>`<section class="supplement-stage" data-lcm-stage="${stage}"><h2>${title}</h2>${stage==='check'?'<p class="muted">Это новые условия. Реши выбранным в задании способом на листе или в уме и введи ответ. Подсказку можно открыть, если понадобится.</p>':'<p class="muted">У каждого условия два способа. Пройди один, затем сравни со вторым. Шаги каждого способа сохраняются отдельно.</p>'}<div class="supplement-cases">${supplementGroups(unit,stage).map((group,index)=>`<article class="card lcm-group" data-lcm-group="${text(group.id)}"><h3>${names[stage]} ${index+1}</h3><p>Найди НОК чисел <strong>${group.numbers.map(text).join(', ')}</strong>.</p><div class="lcm-methods">${group.tasks.map(task=>`<div><a class="button-link${task.method==='factors'?' secondary':''}" data-lcm-method="${text(task.method)}" href="${taskURL(unit,task)}">${text(methodLabels[task.method])}${stage==='check'?' · проверить себя':''}</a><small>${text(progressLabel(state.tasks[task.id])||(hasPriorWork(state.tasks[task.id])||state.tasks[task.id]?.draft||state.tasks[task.id]?.stepDrafts?.some(Boolean)?'Продолжить сохранённые шаги':stage==='check'?'Ещё не решали':'Начать по шагам'))}</small></div>`).join('')}</div></article>`).join('')}</div></section>`).join('');
  }
  function renderSupplementUnit(unit) {
    setSupplementView(false);
    const epoch=++renderEpoch,hash=location.hash,progress=progressSummary(unit);
    const next=unit.tasks.find(task=>!state.tasks[task.id]?.status)||unit.tasks[0];
    main.innerHTML=`<nav class="breadcrumb" aria-label="Путь"><a href="#">Все темы</a><span>›</span><span>НОК трёх и более чисел</span></nav><p class="eyebrow">${text(Sources.unitSectionLabel(unit))}</p><h1>${text(unit.title)}</h1><p class="intro">${fmt(unit.goal)}</p><a class="button-link" href="${taskURL(unit,next)}">${progress.total?'Продолжить разборы':'Начать с первого примера'} →</a><details class="card rules supplement-rules"><summary>Правила двух способов и частые ошибки</summary>${unit.rules.map(rule=>`<article><h2>${text(rule.title)}</h2><p>${fmt(rule.text)}</p></article>`).join('')}<h2>Где легко ошибиться</h2><ul>${unit.pitfalls.map(pitfall=>`<li>${fmt(pitfall)}</li>`).join('')}</ul></details><details class="card supplement-support"><summary>Вспомнить простые числа и действия</summary><aside data-study-support aria-label="Справка и повторение"></aside></details>${unit.prereq?.length?`<p class="unit-rule-link">Прежние темы: ${unit.prereq.map(id=>unitMap.get(id)).filter(Boolean).map(topic=>`<a href="${unitURL(topic)}">${text(topic.title)}</a>`).join(' · ')}.</p>`:''}${supplementTasksHTML(unit)}<p class="status-detail">Завершено разборов по шагам: ${progress.counts.learned+progress.counts.assisted}. Самостоятельных решений: ${progress.counts.independent}. Повторных решений: ${progress.counts.repeated}. Каждое условие в двух способах хранится как две отдельные работы.</p><a href="#">Вернуться ко всем прежним темам</a>`;
    mountSupport(unit,epoch,hash);
    guardLinks(epoch,hash);
  }
  function alternativeMethodHTML(unit,task) {
    if(!isSupplement(unit)||task.stage==='check')return '';
    if(managed)return '<p class="method-return-note">Другой способ можно открыть в маршруте кабинета. Шаги текущей работы сохраняются отдельно.</p>';
    const alternative=unit.tasks.find(candidate=>candidate.id===task.alternativeId)||unit.tasks.find(candidate=>candidate.groupId===task.groupId&&candidate.stage===task.stage&&candidate.method!==task.method);
    if(!alternative)return '';
    return `<div class="method-switch"><a class="button-link secondary" href="${taskURL(unit,alternative)}">Другой способ: ${text(methodLabels[alternative.method])}</a><small>Шаги обоих способов сохраняются отдельно. Можно вернуться к начатому решению.</small></div>`;
  }
  function renderHome() {
    setSupplementView(false);
    const epoch=++renderEpoch,hash=location.hash;
    const last=parseRoute(state.last), resume=last && unitMap.has(last.unit)?state.last:'';
    main.innerHTML=`<div class="intro"><p class="eyebrow">Математика · 6 класс · часть 1</p><h1>Разберёмся по учебнику</h1><p>Сначала — короткое правило и решение по шагам. Затем — задания из учебника для самостоятельной работы. Рядом с условием — номер упражнения или название примера и ссылка на страницу учебника.</p><p class="muted">Начни с нужной темы. Если что-то не получается, открой подсказку: условие и уже выполненные действия останутся перед тобой.</p>${resume?`<a class="button-link" href="${text(resume)}">Продолжить занятие</a>`:''}</div>${units.filter(isSupplement).map(supplementOverviewHTML).join('')}<div class="topic-grid">${bookUnits().map(u=>{const p=progressSummary(u);return `<a class="topic-card" href="${unitURL(u)}"><span class="eyebrow">${text(Sources.pointLabel(u.id))} · с. ${u.page}–${u.endPage}</span><strong>${text(u.title)}</strong><small>${p.total?`Выполнено заданий: ${p.total} из ${u.tasks.length}`:'Правило · решение по шагам · практика'}</small></a>`;}).join('')}</div><p class="muted">Здесь собраны выбранные упражнения из всех 23 тем первой части и примеры для повторения. Выполненные упражнения показывают твою работу, но сами по себе не означают, что вся тема уже освоена.</p>`;
    guardLinks(epoch,hash);
  }
  function renderUnit(unit) {
    if(isSupplement(unit)){renderSupplementUnit(unit);return;}
    setSupplementView(false);
    const epoch=++renderEpoch,hash=location.hash,live=()=>viewIsCurrent(epoch,hash);
    const progress=progressSummary(unit), next=unit.tasks.find(t=>!state.tasks[t.id]?.status) || unit.tasks[0];
    main.innerHTML=`<nav class="breadcrumb" aria-label="Путь"><a href="#">Все темы</a><span>›</span><span>${text(Sources.pointLabel(unit.id))}</span></nav><p class="eyebrow">${text(Sources.sectionLabel(unit.id))} · с. ${unit.page}–${unit.endPage}</p><h1>${text(unit.title)}</h1><p class="intro">${fmt(unit.goal)}</p>${!managed && [18,19,20].includes(unit.id)?'<div data-ratio-board-links></div>':''}${unit.prereq?.length?`<p class="unit-rule-link">Пригодится: ${unit.prereq.map(id=>unitMap.get(id)).filter(Boolean).map(u=>`<a href="${unitURL(u)}">${text(u.title)}</a>`).join(' · ')}.</p>`:''}<section class="card rules" aria-label="Коротко о главном">${unit.rules.map(r=>`<article><h2>${text(r.title)}</h2><p>${fmt(r.text)}</p></article>`).join('')}${unit.pitfalls?.length?`<details data-disclosure="pitfalls"><summary>Где легко ошибиться</summary><ul>${unit.pitfalls.map(p=>`<li>${fmt(p)}</li>`).join('')}</ul></details>`:''}</section><aside class="card" data-study-support aria-label="Справка и повторение"></aside><a class="button-link" href="${taskURL(unit,next)}">${progress.total?'Продолжить задания':'Начать с решения по шагам'}</a><div class="task-groups">${['learn','practice','check'].map(role=>`<section class="card"><h2>${roleLabels[role]}</h2><ol>${unit.tasks.filter(t=>t.role===role).map(t=>`<li><a href="${taskURL(unit,t)}">${fmt(Sources.taskLabel(t))}</a><small>${progressLabel(state.tasks[t.id]) || (role==='learn'?'Один шаг за другим':'Попробуй решить сам')}</small></li>`).join('')}</ol></section>`).join('')}</div>${progress.total?`<p class="status-detail">Выполнено ${progress.total} из ${unit.tasks.length}. Без подсказки, включая исправления: ${progress.counts.independent}. По шагам и с помощью: ${progress.counts.learned+progress.counts.assisted}. По памятке: ${progress.counts.manual}. Повторно: ${progress.counts.repeated}.</p>`:''}<p class="muted">После этой подборки попробуй ещё одно задание того же вида в учебнике. Не торопись переходить дальше, если пока нужна помощь.</p><div class="reset"><button type="button" data-action="ask-reset">Начать эту тему заново</button>${resetPending?`<div class="reset-confirm"><p>Очистить только ответы и отметки этой темы в этом браузере?</p><button type="button" data-action="confirm-reset">Да, начать заново</button> <button type="button" data-action="cancel-reset">Отмена</button></div>`:''}</div>`;
    if (!managed && window.self === window.top && unit.id >= 1 && unit.id <= 23) {
      const annualLink = document.createElement('a');
      annualLink.href = '/school/index.html?course=vilenkin6#v6-unit/' + unit.id;
      annualLink.textContent = 'К урокам по этой теме';
      main.querySelector('.breadcrumb').prepend(annualLink, document.createTextNode(' › '));
    }
    const boardLinks=main.querySelector('[data-ratio-board-links]');
    if(boardLinks){
      const showBoardLinks=()=>{
        if(live())boardLinks.innerHTML=window.RatioBoardTopics.linksForUnit(unit.id);
      };
      if(window.RatioBoardTopics)showBoardLinks();
      else import('../../learning/ratio-board-topics.js?v=20261127-topics').then(showBoardLinks).catch(()=>{
        if(live())boardLinks.textContent='Переходы на доску временно недоступны.';
      });
    }
    mountSupport(unit,epoch,hash);
    main.querySelector('[data-action="ask-reset"]').addEventListener('click',()=>{if(!live())return;resetPending=true;renderUnit(unit);});
    main.querySelector('[data-action="cancel-reset"]')?.addEventListener('click',()=>{if(!live())return;resetPending=false;renderUnit(unit);});
    main.querySelector('[data-action="confirm-reset"]')?.addEventListener('click',()=>{if(!live())return;unit.tasks.forEach(t=>{const old=state.tasks[t.id];delete state.tasks[t.id];if(hasPriorWork(old))getProgress(t).repeated=true;});resetPending=false;save();renderUnit(unit);});
    const disclosure=main.querySelector('[data-disclosure="pitfalls"]');
    if(disclosure){disclosure.open=state[`pitfalls${unit.id}`]===true;disclosure.addEventListener('toggle',()=>{if(!live())return;state[`pitfalls${unit.id}`]=disclosure.open;save();});}
    guardLinks(epoch,hash);
  }
  function itemKey(p) {return p.mode==='guided'?p.step:'final';}
  function activeItem(task,p) {return p.mode==='guided'?task.steps[p.step]:task;}
  // These are observable quantities in the question, not an inferred diagnosis.
  // Match exact rational values, including equivalent fractions and comma notation.
  const partialAnswers={
    'v6-book-1-1-3-v':[['8,9','Это сумма. На сколько измерений нужно разделить её, чтобы найти среднее?']],
    'v6-book-1-1-5':[['42','Это сумма оценок. Посчитай все отметки, включая повторяющиеся.']],
    'v6-book-1-1-11':[['10,6','Это сумма двух чисел. Одно из них известно. Как найти другое?']],
    'v6-book-1-1-7':[['24,5','Это путь в километрах. Сколько времени заняли все участки вместе?']],
    'v6-book-1-1-29-a':[['42,7375','Среднее найдено. До какого разряда его просят округлить?']],
    'v6-book-1-1-33':[['6,4','Это сумма двух чисел. Какое из слагаемых известно?']],
    'v6-book-2-1-42-d':[['0,75','Так записывается сама доля. Сколько в ней сотых?']],
    'v6-book-2-1-54':[['4','Это число посетителей, соответствующее 1 %. Сколько таких частей во всей группе?'],['16','Столько человек было бы в двух группах по восемь. Здесь восемь человек уже составляют 2 %. Найди сначала 1 %.']],
    'v6-book-2-1-60':[['0,2','Это доля экспонатов. Вырази её в сотых, чтобы получить число процентов.']],
    'v6-book-2-1-49':[['270','Столько литров ушло на полив. Найди, сколько осталось от 450 л.'],['40','Столько процентов воды осталось. В вопросе нужны литры.']],
    'v6-book-2-1-87':[['5','Это число страниц, соответствующее 1 %. Сколько таких частей во всей книге?']],
    'v6-book-2-1-93':[['98','Столько процентов ручек пишут. Какая часть от 100 % остаётся?'],['6','Столько ручек не пишут. Как выразить их долю от всех 300 ручек в процентах?'],['0,02','Это доля бракованных ручек. Запиши её в процентах.']],
    'v6-book-2-322-b':[['52','Столько литров осталось. В вопросе нужна та часть, которую израсходовали.']],
    'v6-book-2-323':[['9','Столько было иномарок. Какие машины составляют оставшуюся часть из 20?']],
    'v6-book-2-328':[['12,75','Это объём израсходованного бензина. Как найти остаток в баке?']],
    'v6-book-2-330':[['7200','Столько рублей составляют дополнительные 20 %. Какова цена с учётом прибавки?']],
    'v6-book-2-473':[['0,961','Так получается 0,62 от первой части. Сравни свой ответ с продолжительностью этой части.']],
    'v6-book-2-481':[['10,8','Это треть числа. Сколько таких частей в целом?']],
    'v6-book-2-499':[['397,44','Здесь вычтены 8 % от фактической площади. По условию 8 % взяты от плана. Какому проценту плана соответствует 432?']],
    'v6-book-2-476':[['81','Остаток сена соответствует оставшейся доле. Найди её, вычтя из целого израсходованную часть.']],
    'v6-book-2-483':[['15','Это доля никеля в процентах. Сколько килограммов соответствует 1 %?']],
    'v6-book-3-13-b':[['2','Таков процент невзошедших семян. Какую часть из ста составляют остальные?'],['980','Это количество взошедших семян. Вырази их долю от тысячи семян в процентах.']],
    'v6-book-3-101-a':[['250000','Проверь единицы длины. На карте даны миллиметры. Вырази в них и расстояние на местности.']],
    'v6-book-3-124':[['450000','Это расстояние в сантиметрах. Сколько сантиметров приходится на один километр?'],['4500','Это расстояние в метрах. Вырази его в километрах.']]
  };
  const numericTypes=new Set(['number','integer','decimal','fraction','reduced-fraction','improper-fraction','mixed','reduced-mixed']);
  function answerObservation(item,raw,key){
    if(item.answerType==='ordered-pair'||item.answerType==='fixed-denominator-pair'){
      const reversed=String(raw).split(';').reverse().join(';');
      if(M.check(reversed,item.answer,item.answerType).ok)return 'Оба значения найдены. Проверь, в каком порядке они требуются в условии.';
      if(item.answerType==='fixed-denominator-pair'){
        if(M.check(raw,item.answer,'ordered-pair').ok)return 'Значения дробей сохранены. Проверь, что у обеих дробей один и тот же наименьший общий знаменатель.';
        const inputs=String(raw).split(';'),expected=String(item.answer).split(';');
        const right=expected.map((v,i)=>M.check(inputs[i],v,'number').ok);
        if(right[0]!==right[1])return (right[0]?'У второй':'У первой')+' дроби проверь, что числитель и знаменатель умножены на один и тот же множитель.';
      }
    }
    if(key!=='final')return '';
    const observed=partialAnswers[item.id]?.find(([value])=>M.check(raw,value,'number').ok);
    if(observed)return observed[1];
    const operation=item.prompt.match(/^Найдите (наибольший общий делитель|наименьшее общее кратное) чисел ([0-9, и]+)\.$/);
    if(operation&&item.answerType==='integer'){
      const parsed=M.parse(raw);
      if(!parsed||parsed.d!==1n)return '';
      const values=operation[2].match(/\d+/g).map(BigInt),n=parsed.n;
      if(n<=0n)return 'Ищем положительное натуральное число.';
      const divisor=operation[1].startsWith('наибольший');
      const failed=values.find(v=>divisor?v%n:n%v);
      if(failed)return divisor?'Проверь, делится ли '+failed+' на твой ответ без остатка.':'Проверь, делится ли твой ответ на '+failed+' без остатка.';
      return divisor?'Это общий делитель. Можно ли взять ещё один общий простой множитель?':'Это общее кратное, но есть меньшее. Проверь, не взят ли один из множителей лишний раз.';
    }
    return '';
  }
  function progressLabel(p){
    if(!p?.status)return '';
    return statusLabels[p.status]+(p.status==='independent'&&p.wrongCounts?.final?' · после исправления':'');
  }
  // Только личная практика. Идентификаторы исходных упражнений не меняются.
  // Действие после ошибки, новая задача, допустимые ответы, разбор, формат, способ проверки, подход, рисунок.
  const secondPractice = {
    "v6-book-0-intro-reduce": ["Раздели верхнее и нижнее числа на один и тот же общий делитель. Остался ли ещё общий делитель больше единицы?", "Сократи 15/35 до несократимой дроби.", ["3/7"], "Делим оба числа на 5. Получаем 3/7, у 3 и 7 общий делитель только один.", "reduced-fraction", "Проверь равенство с 15/35 крест-накрест. Убедись, что общий делитель числителя и знаменателя остался только один.", "Оба числа заканчиваются на 5. Проверь делимость каждого на 5 и запиши частные вместо них."],
    "v6-book-0-intro-improper": ["Посчитай, сколько долей в целой части. Прибавь числитель, сохрани знаменатель.", "Запиши 4 5/9 неправильной дробью.", ["41/9"], "Четыре целых содержат 36 девятых. Добавляем ещё пять, получаем 41/9.", "improper-fraction", "Раздели свой числитель на 9 с остатком. Должно получиться 4 целых и ещё 5 девятых.", "Нарисуй четыре целые полоски по девять делений и ещё пять отдельных делений. Сосчитай все девятые."],
    "v6-book-0-intro-mixed-subtract": ["Если дробной части мало, займи единицу у целой части и запиши её дробью с тем же знаменателем.", "Вычти 6 1/5 − 3 4/5. Введи смешанное число.", ["2 2/5"], "6 1/5 = 5 6/5. Вычитаем три целых и четыре пятых, остаётся 2 2/5.", "mixed", "Прибавь к своему результату 3 4/5. Должно получиться 6 1/5.", "Представь оба числа в пятых, вычти числители и выдели целую часть делением с остатком."],
    "v6-book-0-intro-divide-fractions": ["Замени деление умножением. Поменяй местами числитель и знаменатель только у делителя.", "Найди 4/9 : 2/27.", ["6"], "4/9 · 27/2 = 2 · 3 = 6.", "number", "Умножь своё частное на 2/27 и сравни с 4/9.", "Приведи обе дроби к знаменателю 27 и посчитай, сколько групп по две двадцать седьмых помещается в первой."],
    "v6-book-1-1-3-v": ["Поставь запятые друг под другом. Раздели сумму измерений на их количество.", "Найди среднее четырёх длин в метрах. Измерения дали 1,23 м, 1,32 м, 1,25 м и 1,30 м.", ["1,275"], "Сумма равна 5,10 м. Делим на четыре и получаем 1,275 м.", "number", "Умножь среднюю длину на четыре и сравни с суммой четырёх измерений.", "Возьми за ориентир 1,30 м. Найди среднее отклонение четырёх длин от этой величины и прибавь его к ориентиру."],
    "v6-book-1-1-5": ["Выпиши, сколько раз встретилась каждая оценка. В делителе учти все оценки, включая повторы.", "Найди среднюю оценку за пять работ с баллами 3, 5, 5, 4, 5.", ["4,4"], "Три пятёрки, четвёрка и тройка дают 22 балла. 22 : 5 = 4,4.", "number", "Умножь средний балл на пять. Сравни с суммой трёх пятёрок, четвёрки и тройки.", "Отметь у каждой оценки, сколько ей не хватает до пяти. Найди среднюю потерю и вычти её из пяти."],
    "v6-book-1-1-11": ["Восстанови сумму чисел по среднему. Какая часть этой суммы уже известна?", "Среднее двух чисел равно 6,4. Одно число равно 8. Найди другое.", ["4,8"], "Сумма равна 2 · 6,4 = 12,8. Вычитаем 8 и получаем 4,8.", "number", "Найди среднее своего числа и восьми. Получилось 6,4?", "Число 8 выше среднего. Второе должно быть ниже среднего на столько же."],
    "v6-book-1-1-7": ["Найди расстояние на каждом участке. Раздели весь путь на всё время, учитывая продолжительность каждого участка.", "Велосипедист ехал 2 ч со скоростью 12 км/ч и 1 ч со скоростью 18 км/ч. Найди среднюю скорость за весь путь в км/ч.", ["14"], "За 3 ч проехал 24 + 18 = 42 км. Средняя скорость равна 42 : 3 = 14 км/ч.", "number", "Сколько километров проехал бы велосипедист за три часа с твоей скоростью? Сравни с двумя участками.", "Составь строку расстояний за каждый час. Участок со скоростью 12 км/ч занимает две клетки, следующий одну."],
    "v6-book-2-1-42-d": ["Приведи дробь к знаменателю 100 или умножь её на 100. Запиши число процентов.", "Сколько процентов составляет 7/20?", ["35"], "Домножаем на 5 и получаем 35/100, то есть 35 %.", "number", "Запиши своё число процентов дробью со знаменателем 100. Сократи и сравни с 7/20.", "Для перехода от двадцатых к сотым выясни, во сколько раз надо увеличить знаменатель. Так же измени числитель."],
    "v6-book-2-1-54": ["Узнай, сколько человек приходится на один процент. Восстанови число для ста процентов.", "12 человек составили 4 % всех гостей. Сколько было гостей?", ["300"], "На 1 % приходятся 12 : 4 = 3 гостя. Всего 3 · 100 = 300.", "integer", "Возьми 4 % от своего числа гостей. Должно получиться 12 человек.", "Поставь рядом пары 12 человек и 4 %, неизвестное число гостей и 100 %. Обе величины меняются в одинаковое число раз."],
    "v6-book-2-1-60": ["Раздели количество в выбранной группе на общее количество. Переведи долю в проценты.", "Из 240 экспонатов 36 были моделями кораблей. Сколько это процентов?", ["15"], "36/240 = 3/20 = 15/100. Модели составили 15 %.", "number", "Вычисли найденный процент от 240. Получилось 36 экспонатов?", "Возьми за основу 10 % от 240. Узнай, какую долю этой группы нужно добавить, чтобы получить 36."],
    "v6-book-2-1-49": ["Сначала вычти потраченный процент из ста. Применяй к объёму долю остатка.", "Из бака на 320 л, полного воды, вылили 35 % воды. Сколько литров осталось?", ["208"], "Осталось 65 % воды. 320 · 0,65 = 208 л.", "number", "Добавь к своему остатку 35 % от 320 л. Проверь полный объём.", "Можно сначала найти расход. Вычисли 35 сотых от 320 л и вычти результат из объёма бака."],
    "v6-book-3-1-97-b": ["Сравни углы секторов у центра круга. Найди самый узкий сектор и прочитай его номер.", "В каком квартале продали меньше всего билетов? Введи номер от 1 до 4.", ["2"], "У сектора II угол 30°. Остальные углы больше. Это второй квартал.", "integer", "Узнай, поместится ли выбранный сектор внутри каждого из остальных при совмещении центров и одного радиуса.", "Приложи мысленно прямой угол к каждому сектору. Отложи сектора, которые его вмещают.", "sales"],
    "v6-book-3-1-97-v": ["Четверти круга соответствует прямой угол. Проследи оба радиуса до границ сектора.", "В каком квартале продали четверть всех билетов? Введи номер от 1 до 4.", ["1"], "Прямой угол у сектора I. 90 из 360 градусов дают четверть круга.", "integer", "Мысленно расставь четыре копии выбранного сектора вокруг центра. Заполнят ли они круг без наложений и щелей?", "Найди пару радиусов, которые могли бы служить сторонами угольника. Смотри на угол между ними внутри сектора.", "sales"],
    "v6-book-3-1-97-g": ["Сложи углы двух указанных секторов и сравни с углом оставшегося указанного сектора.", "Правда ли, что в IV квартале продали столько же билетов, сколько в I и II вместе? Введи да или нет.", ["Да", "Верно"], "90° + 30° = 120°. У IV сектора угол тоже 120°, поэтому да.", "text", "Сравни вместе I, II и IV с остальным кругом. Для равенства сумма I и II должна составлять половину этих трёх секторов.", "Объедини первые два сектора, не учитывая разделяющий их радиус. Сопоставь угол между крайними радиусами с IV.", "sales"],
    "v6-book-3-1-98-b": ["Найди обе подписи и сравни ширину секторов у центра, игнорируя длину надписей.", "В I квартале продали больше билетов, чем в IV? Введи да или нет.", ["Нет", "Неверно"], "90° меньше 120°, поэтому в первом продали меньше. Ответ — нет.", "text", "Сравни оба сектора с прямым углом. Какой из них занимает больше четверти?", "Сравни дуги по краю круга от одной границы сектора до другой. На одном круге большей дуге отвечает большая доля.", "sales"],
    "v6-book-4-1-134-a-2": ["Приложи прямой угол к самой широкой вершине. Определи, какая сторона выходит за границу прямого угла или совпадает с ней.", "Какой это треугольник по углам? Введи название одним словом.", ["Прямоугольный", "Прямоугольный треугольник"], "У вершины B стоит знак прямого угла. Треугольник прямоугольный.", "text", "Сверь название с отметкой у B. Если один угол занимает четверть полного оборота, какую часть оборота занимают два других вместе?", "Проследи стороны BA и BC. Сравни их направления с краями прямоугольного листа бумаги.", "angle"],
    "v6-book-4-1-134-b-7": ["Сравни все три длины попарно. Учитывай равенство сразу трёх сторон, если оно есть.", "Определи вид треугольника по сторонам. Введи самое точное название.", ["Равносторонний", "Равносторонний треугольник"], "Все три стороны отмечены одинаковыми штрихами. Это равносторонний треугольник.", "text", "Пересчитай одинаково отмеченные стороны. Подходит ли выбранное название к такому числу равных сторон?", "Сначала сравни наклонные стороны по отметкам. Затем проверь, есть ли такая же отметка у основания.", "sides"],
    "v6-book-4-1-144": ["Сложи известные углы. Сколько градусов осталось до развёрнутого угла?", "Два угла треугольника равны 38° и 71°. Найди третий в градусах.", ["71"], "180° − (38° + 71°) = 71°.", "number", "Сложи свой угол с 38° и 71°. Получился развёрнутый угол?", "Считай остаток от развёрнутого угла по частям. Вычти 38°, затем ещё 71°."],
    "v6-book-4-1-145": ["Вычти известный угол из суммы углов треугольника. Раздели остаток поровну и запиши все три угла.", "Два угла треугольника равны, третий равен 74°. Введи три величины в градусах через точку с запятой.", ["53;53;74"], "Осталось 106°. Делим поровну и проверяем сумму 53° + 53° + 74° = 180°.", "number-list", "Проверь три условия. Указан угол 74°, два других совпадают, сумма всех трёх равна 180°.", "Обозначь один из двух одинаковых углов буквой. К удвоенному углу прибавь 74°, чтобы получить 180°."],
    "v6-book-5-1-166-v": ["Начни с ненулевой цифры десятков. Для каждой разрешённой цифры допиши такую же цифру единиц.", "Запиши все двузначные числа с одинаковыми чётными цифрами. Раздели числа точкой с запятой.", ["22;44;66;88"], "Ноль в начале не даёт двузначного числа. Для 2, 4, 6 и 8 получаем 22, 44, 66 и 88.", "number-list", "Раздели каждое число на 11. В частных должны по одному разу встретиться все ненулевые чётные цифры.", "Представь число как 10 · a + a. Перебери ненулевые чётные цифры a."],
    "v6-book-5-1-170-g": ["Строгий знак исключает граничное число. Проверь каждый элемент и оставь только подходящие.", "Какие числа из множества {4, 8, 12, 16, 20} больше 12? Раздели числа точкой с запятой.", ["16;20"], "Само 12 исключаем. Подходят 16 и 20.", "number-list", "Пройди исходный список справа налево до 12. Поставь галочку напротив каждого выписанного числа.", "Изобрази пять чисел на прямой. Прикрой точку 12 и все числа левее неё."],
    "v6-book-5-1-173-intersection": ["Выпиши делители каждого числа парами. Отметь те, что попали в оба списка.", "Найди пересечение множеств натуральных делителей 12 и 18. Раздели числа точкой с запятой.", ["1;2;3;6"], "У 12 делители 1, 2, 3, 4, 6, 12. У 18 — 1, 2, 3, 6, 9, 18. Общие — 1, 2, 3, 6.", "number-list", "Каждое число должно делить и 12, и 18. Проверь также делители их разности.", "Разложи оба числа на простые множители. Из общих множителей составь все возможные делители, не забывая единицу."],
    "v6-book-5-1-173-union": ["Выпиши делители первого числа и допиши ещё не записанные делители второго.", "Объедини множества натуральных делителей 6 и 10. Раздели числа точкой с запятой.", ["1;2;3;5;6;10"], "Берём 1, 2, 3, 6 и добавляем из делителей 10 только 5 и 10. Получаем 1, 2, 3, 5, 6, 10.", "number-list", "Каждый делитель 6 и каждый делитель 10 должен встретиться ровно один раз, даже если делит оба.", "Нарисуй два пересекающихся круга. Общие делители помести в пересечение, остальные в оставшиеся части кругов."],
    "v6-book-2-14-а-270": ["Проверь делимость на 2, 3 и 5. Продолжай делить каждое составное частное, сохраняя повторы.", "Разложи 180 на простые множители.", ["2 · 2 · 3 · 3 · 5"], "180 = 18 · 10. У числа 18 множители 2, 3, 3. У 10 — 2, 5. Получаем 2² · 3² · 5.", "prime-factors", "Перемножь простые множители и проверь, что получилось 180. Проверь кратность тройки.", "Начни дерево с произведения 18 и 10. У каждого составного множителя продолжи ветки."],
    "v6-book-2-14-б-90": ["У числа с нулём на конце выдели десятку. Разложи на простые множители и десятку, и оставшуюся часть.", "Разложи 150 на простые множители.", ["2 · 3 · 5 · 5"], "150 = 15 · 10 = 3 · 5 · 2 · 5. Пятёрка входит дважды.", "prime-factors", "Собери из множителей десятку и проверь, что оставшиеся дают 15.", "Раздели 150 на 2, а затем проверяй делимость частных на 3 и 5."],
    "v6-book-2-14-б-350": ["После деления на 10 проверь, делится ли частное ещё раз на 5. Составные множители разложи дальше.", "Разложи 550 на простые множители.", ["2 · 5 · 5 · 11"], "550 = 10 · 55 = 2 · 5 · 5 · 11. Все множители простые.", "prime-factors", "После выделения множителей десятки проверь, что произведение остальных равно 55.", "Выдели в числе 550 множитель 11. Преврати второй множитель в произведение простых чисел."],
    "v6-book-2-14-в-2002": ["Если 2, 3 и 5 больше не подходят, проверь деление на 7 и следующие простые числа.", "Разложи 1001 на простые множители.", ["7 · 11 · 13"], "1001 : 7 = 143. Далее 143 : 11 = 13, значит, 1001 = 7 · 11 · 13.", "prime-factors", "Перемножь множители. Число 1001 нечётное и не делится на 5. Проверь также каждое полученное число на простоту.", "Раздели 1001 на 11. У полученного двузначного числа ищи самый маленький простой делитель."],
    "v6-book-2-60-б": ["Выпиши делители меньшего числа в порядке убывания. Проверь их на втором числе.", "Найди НОД чисел 48 и 60.", ["12"], "Делители 48, начиная с наибольшего, — 48, 24, 16, 12. Из них первым подходит 12, так как 60 = 12 · 5.", "integer", "Общий делитель 48 и 60 делит также их разность. Проверь это для своего числа.", "Вместо 60 возьми разность 60 и 48. Общие делители пары от этого не изменятся."],
    "v6-book-2-61-а": ["Проверь, делится ли большее число на меньшее без остатка. Может ли общий делитель быть больше меньшего числа?", "Найди НОД чисел 26 и 104.", ["26"], "104 = 4 · 26. Число 26 делит оба числа, большего делителя у 26 нет.", "integer", "Раздели 26 и 104 на ответ. Нет ли ещё общего делителя у частных?", "Выпиши первые кратные 26 и отметь, где встретится 104. Сравни списки делителей."],
    "v6-book-2-63-а": ["Найди НОД первой пары и проверь, делит ли он третье число. Если нужно, найди их НОД.", "Найди НОД чисел 36, 54 и 42.", ["6"], "НОД первых двух равен 18. При делении 42 на 18 остаётся 6. Число 6 делит и 18, и 42.", "integer", "Твой делитель должен делить все три числа и разность 42 и 36.", "Разложи все три числа на простые множители. В каждой строке отметь общий множитель, затем вычеркни его сразу во всех трёх строках."],
    "v6-book-2-64-а": ["Сопоставь простые множители двух чисел. Учти, что единица делит оба числа даже при отсутствии общих простых множителей.", "Найди НОД чисел 35 и 49.", ["7"], "35 = 5 · 7, а 49 = 7 · 7. Общая семёрка только одна. НОД равен 7.", "integer", "Проверь оба частных. Если одно из них всё ещё делится на общий множитель второго, делитель можно увеличить.", "Разложи 35 и 49. Оставь по одной копии множителя за каждое совпадение между строками."],
    "v6-book-2-97-в": ["Разложи оба числа. Для НОК возьми каждый простой множитель столько раз, сколько он встречается в более длинной из двух его групп.", "Найди НОК чисел 48 и 72.", ["144"], "48 = 2⁴ · 3, 72 = 2³ · 3². Нужны четыре двойки и две тройки. 16 · 9 = 144.", "integer", "У результата проверь делимость на 48 и 72. Попробуй разделить его на 2 или 3 и проверить снова.", "Найди НОД пары чисел и раздели на него 48. Умножь полученное число на 72."],
    "v6-book-2-97-г": ["Перебирай кратные большего числа по порядку, пока не найдёшь первое, которое делится на меньшее.", "Найди НОК чисел 28 и 42.", ["84"], "42 на 28 не делится. Следующее кратное 84 делится на 28, поскольку 84 = 3 · 28.", "integer", "Проверь делимость на 28 и 42. Если вычесть 42, останется ли меньшее положительное общее кратное?", "Разложи 28 и 42 на простые множители. Оставь для каждого простого числа наибольшую кратность."],
    "v6-book-2-97-д": ["Проверь, делится ли самое большое из трёх чисел на каждое из двух остальных.", "Найди НОК чисел 8, 12 и 48.", ["48"], "48 = 6 · 8 = 4 · 12. Число 48 подходит, меньшего положительного кратного 48 нет.", "integer", "Сравни найденное кратное с наибольшим из трёх чисел. Не пропустил ли ты самое первое подходящее?", "Разложи 48, 12 и 8. Сопоставь степени двойки и тройки в трёх разложениях."],
    "v6-book-2-97-е": ["Для начала найди НОК первой пары. Затем найди НОК результата и третьего числа.", "Найди НОК чисел 8, 10 и 12.", ["120"], "Для 8 и 10 получаем 40. Первое кратное 40, кратное ещё и 12, — 120, так как 40 и 80 не подходят.", "integer", "Раздели свой ответ по очереди на 8, 10 и 12. Затем попробуй убрать один простой множитель и снова проверить все три деления.", "Выпиши кратные 12. Сначала оставь кратные 10, затем проверь делимость на 8."],
    "v6-book-2-98-а": ["Выпиши только знаменатели. Найди первое положительное кратное большего из них, делящееся на второй.", "Найди НОК знаменателей дробей 5/18 и 7/24.", ["72"], "24 и 48 на 18 не делятся. Дальше 72 = 3 · 24 = 4 · 18.", "integer", "Раздели свой ответ на 18 и 24. Если частные имеют общий множитель, кратное можно уменьшить.", "Рассмотри разложения 18 и 24. Собери степени двойки и тройки, достаточные для обоих знаменателей."],
    "v6-book-2-97-ж": ["Попробуй разделить самое большое число на два остальных. Ищи наименьшее положительное число, кратное всем трём.", "Найди НОК чисел 7, 14 и 42.", ["42"], "42 делится и на 7, и на 14. Само 42 уже подходит.", "integer", "Сначала проверь кратность 42. У каждого ли предыдущего положительного кратного 42 нарушается хотя бы одно условие?", "Выпиши кратные 14 и проверяй одновременно делимость на 7 и 42."],
    "v6-book-2-134-в": ["Найди НОК знаменателей. Для каждой дроби раздели его на прежний знаменатель и умножь числитель на это частное.", "Приведи 7/18 и 5/12 к наименьшему общему знаменателю. Введи обе дроби через точку с запятой в том же порядке.", ["14/36;15/36"], "НОК равен 36. Домножаем первую дробь на 2/2, вторую на 3/3 и получаем 14/36 и 15/36.", "fixed-denominator-pair", "Первая дробь должна сокращаться до 7/18, вторая до 5/12. Проверь и минимальность знаменателя.", "Выпиши кратные 12. Рядом пиши кратные 18. Номера первого совпадения подскажут множители."],
    "v6-book-2-134-г": ["Проверь, нет ли общего знаменателя меньше произведения. Домножь обе части каждой дроби на её дополнительный множитель.", "Приведи 3/8 и 7/20 к наименьшему общему знаменателю. Запиши по порядку через точку с запятой.", ["15/40;14/40"], "НОК равен 40. Дополнительные множители 5 и 2. Получаем 15/40 и 14/40.", "fixed-denominator-pair", "Верни обе дроби к исходному виду сокращением. Проверь, что множители для 8 и 20 взаимно просты.", "Найди НОД чисел 8 и 20. Подели на него произведение знаменателей и получи новый знаменатель."],
    "v6-book-2-134-д": ["Выдели общий простой множитель знаменателей. В их произведении убери его лишний повтор и пересчитай числители.", "Приведи 4/21 и 5/14 к наименьшему общему знаменателю. Запиши по порядку через точку с запятой.", ["8/42;15/42"], "НОК равен 21 · 14 : 7 = 42. Множители 2 и 3 дают 8/42 и 15/42.", "fixed-denominator-pair", "Сравни первую дробь с 4/21, вторую с 5/14 крест-накрест. Множители для 21 и 14 должны быть взаимно просты.", "Начни с произведения 21 и 14 и раздели его на общий делитель 7. Проверь обе дроби."],
    "v6-book-2-134-е": ["Выпиши кратные большего знаменателя до первого совпадения. Не сокращай получившиеся дроби обратно.", "Приведи 5/24 и 13/36 к наименьшему общему знаменателю. Запиши по порядку через точку с запятой.", ["15/72;26/72"], "Первое совпадение 72 = 3 · 24 = 2 · 36. Получаем 15/72 и 26/72.", "fixed-denominator-pair", "Проверь совпадение обоих знаменателей и сократи дроби обратно до 5/24 и 13/36.", "Разложи 24 и 36 на двойки и тройки. Для каждой группы возьми наибольшее число повторов."],
    "v6-book-2-162-е": ["Приведи дроби к общему знаменателю. Вычитай только новые числители.", "Найди 3/4 − 2/5.", ["7/20"], "Общий знаменатель 20. Множители 5 и 4 дают 15/20 − 8/20 = 7/20.", "number", "Прибавь к ответу 2/5 и сравни с 3/4.", "Общий знаменатель можно получить умножением 4 на 5. Проверь, какой множитель понадобится для каждой дроби."],
    "v6-book-2-164-а": ["Сравни кратные знаменателей и выбери первое совпадение. Домножь числители перед сложением.", "Вычисли 7/12 + 3/8.", ["23/24"], "14/24 + 9/24 = 23/24.", "number", "Вычти 3/8 из результата. Вернулся ли ты к 7/12?", "Выпиши кратные 12, пока не встретишь кратное 8. Посчитай, сколько новых долей соответствует одной восьмой."],
    "v6-book-2-165-а": ["Попробуй сначала сократить вторую дробь. Приведи её к знаменателю первой.", "Найди 7/8 − 6/12.", ["3/8"], "6/12 = 1/2 = 4/8. Остаётся 7/8 − 4/8 = 3/8.", "number", "Прибавь к разности половину. Получилось 7/8?", "Изобрази 7/8 полоской и отмерь на ней 6/12 целого. Сколько восьмых нужно убрать?"],
    "v6-book-2-148-г": ["Запиши обе дроби в одинаковых долях и сравни числители. В ответ вернись к исходной записи большей дроби.", "Какая дробь больше, 7/18 или 5/12? Запиши её.", ["5/12"], "7/18 = 14/36, а 5/12 = 15/36. Из двух дробей больше 5/12.", "number", "Сравни 7 · 12 и 5 · 18. Какая из исходных дробей дала большее произведение?", "Перемножь 7 и 12, затем 5 и 18. Сравни числители при знаменателе 18 · 12."],
    "v6-book-2-205-б": ["Отдельно сложи целые части и дробные. Проверь, не набралась ли ещё одна целая единица.", "Вычисли 3 5/6 + 2 3/4.", ["6 7/12"], "Сумма дробных частей 10/12 + 9/12 = 1 7/12. Добавляем 5 и получаем 6 7/12.", "number", "Вычти из суммы 2 3/4 и проверь, что осталось 3 5/6.", "Переходи к неправильным дробям и работай в двенадцатых. Для выделения целой части дели числитель с остатком."],
    "v6-book-2-205-е": ["Приведи дробную часть смешанного числа к знаменателю второго слагаемого. Сохрани целую часть.", "Найди 4 2/5 + 3/15.", ["4 3/5"], "6/15 + 3/15 = 9/15 = 3/5. В сумме 4 3/5.", "number", "Вычти 3/15 из ответа. Сравни остаток с 4 2/5.", "Сначала сократи 3/15 и сравни получившийся знаменатель с пятыми долями первой дроби."],
    "v6-book-2-206-б": ["Замени одну целую единицу дробью со знаменателем вычитаемого.", "Вычисли 5 − 3/8.", ["4 5/8"], "5 = 4 8/8. Вычитаем три восьмых и получаем 4 5/8.", "number", "Верни к ответу вычтенные 3/8. Получилось ровно пять целых?", "Переведи 5 целых в восьмые. После вычитания выдели целые из неправильной дроби."],
    "v6-book-2-207-г": ["Приведи дробные части к общему знаменателю. Сравни их перед вычитанием, чтобы понять, нужна ли целая единица.", "Найди 8 5/6 − 3 3/4.", ["5 1/12"], "Из 10/12 вычитаем 9/12. Разность целых частей равна 5. Вместе 5 1/12.", "number", "Прибавь к разности 3 3/4. Получилось 8 5/6?", "Переведи оба числа в неправильные дроби. Приведи их к двенадцатым, затем вычти."],
    "v6-book-2-278-a": ["Перейди к неправильной дроби. Сократи общие множители числителей и знаменателей до умножения.", "Вычисли 1 5/6 · 3/4.", ["11/8"], "11/6 · 3/4 = 11/8 после сокращения на 3.", "number", "Раздели свой результат на 3/4. Должно получиться 1 5/6.", "Представь выражение как сумму 3/4 и произведения 5/6 на 3/4."],
    "v6-book-2-279-b": ["Преобразуй оба множителя в неправильные дроби. Проверь, какие множители можно сократить крест-накрест.", "Найди 1 5/7 · 2 1/3.", ["4"], "12/7 · 7/3 = 12/3 = 4.", "number", "Раздели ответ на 2 1/3 и сравни с 1 5/7.", "Запиши одно произведение числителей над произведением знаменателей. Выдели множители 7 и 3."],
    "v6-book-2-271-a": ["Запиши десятичную дробь целым числом сотых. Сократи и только потом умножай.", "Найди 0,45 · 5/6.", ["3/8"], "45/100 = 9/20. Умножая на 5/6, получаем 45/120 = 3/8.", "number", "Пять шестых от 0,45 меньше 0,45. Умножь ответ на 6/5 для точной проверки.", "Запиши 0,45 как 45/100 и сократи на 5. Затем умножай на 5/6."],
    "v6-book-2-280-a": ["Проверь единицы времени и скорости. Для пути умножь скорость на время, записав оба числа неправильными дробями.", "Лодка движется со скоростью 5 1/2 км/ч в течение 2 1/4 ч. Сколько километров она пройдёт?", ["99/8"], "Путь равен 11/2 · 9/4 = 99/8 км.", "number", "Раздели свой путь на 2 1/4 часа. Получилась ли скорость 5 1/2 км/ч?", "Найди путь за два часа и за четверть часа по отдельности. Сложи оба расстояния."],
    "v6-book-2-317-b": ["Представь долю сотыми. Найди один процент числа и умножь его на число процентов.", "Найди 0,45 от 80.", ["36"], "Одна сотая от 80 равна 0,8. Берём 45 таких частей и получаем 36.", "number", "Раздели результат на 80. Должна получиться доля 0,45.", "Разложи 45 % на 40 % и 5 %. Отдельно найди обе части от 80."],
    "v6-book-2-318-b": ["Раздели смешанное число на целую и дробную части. Сложи соответствующие доли исходного количества.", "Найди 1 3/4 от 120.", ["210"], "К 120 добавляем ещё 120 : 4 · 3 = 90. Итого 210.", "number", "Вычти 120 из ответа. Оставшееся должно составлять три четверти от 120.", "Возьми два раза по 120. Сколько четвертей от 120 придётся убрать?"],
    "v6-book-2-322-b": ["Раздели весь объём на знаменатель. Умножь одну долю на числитель и проверь, что нашёл расход.", "Из 84 л краски израсходовали 5/7. Сколько литров ушло?", ["60"], "Одна седьмая равна 12 л. Пять седьмых составляют 60 л.", "number", "Вычисли, сколько осталось. Должно остаться 2/7 от 84 л.", "Распредели 84 л поровну между семью сосудами. Сосчитай, сколько литров в пяти из них."],
    "v6-book-2-323": ["Определи долю второй группы, вычитая известную долю из единицы. Умножь остаток на общее количество.", "Из 40 велосипедов доля горных равна 0,35, остальные городские. Сколько городских велосипедов?", ["26"], "Доля городских 1 − 0,35 = 0,65. Получаем 40 · 0,65 = 26.", "integer", "Добавь число горных велосипедов к ответу. Получилось всего 40?", "Найди число горных велосипедов, а затем вычти его из сорока."],
    "v6-book-2-364-b": ["Умножь каждую дробь в скобках на внешний множитель. Между произведениями сохрани знак вычитания.", "Вычисли (19/20 − 3/4) · 20.", ["4"], "Сокращаем 20 со знаменателями в обоих произведениях. Получаем 19 − 3 · 5 = 4.", "number", "Сначала сосчитай разность в скобках в двадцатых. Проверь, сколько двадцатых получилось.", "Сначала преврати 3/4 в двадцатые и вычисли разность в скобках."],
    "v6-book-2-367-a": ["Вынеси повторяющийся множитель за скобки. Сложи оставшиеся смешанные числа прежде, чем умножать.", "Найди 3 2/9 · 4 1/3 + 3 2/9 · 4 2/3.", ["29"], "4 1/3 + 4 2/3 = 9. Умножаем 29/9 на 9 и получаем 29.", "number", "Верни общий множитель в каждое произведение и вычисли их по отдельности.", "Мысленно закрой одинаковые множители. Сложи целые части оставшихся чисел, затем их третьи доли."],
    "v6-book-2-368-a": ["Оставь одну букву за скобками, сложи коэффициенты и сократи результат, если возможно.", "Запиши дробью коэффициент при b в выражении 3/11 · b + 5/11 · b.", ["8/11"], "Выносим b. В скобках 3/11 + 5/11 = 8/11.", "fraction", "Подставь b = 11. Значения исходной суммы и произведения с твоим коэффициентом должны совпасть.", "Запиши рядом, сколько одиннадцатых b было в первом и втором слагаемых. Объедини доли."],
    "v6-book-2-369-a": ["Приведи коэффициенты к общему знаменателю. Перепиши знаки вместе с числителями.", "Запиши дробью коэффициент при y в выражении 2/3 · y + 1/12 · y − 5/12 · y.", ["1/3"], "Считаем (8 + 1 − 5) : 12 = 4/12 = 1/3.", "fraction", "Подставь y = 12 в оба выражения. Сравни значения с учётом минуса.", "Сначала объедини последние два слагаемых с общим знаменателем 12. Затем прибавь результат к первому."],
    "v6-book-2-417-a": ["Запиши дробь, обратную делителю. После замены деления умножением проверь сокращение.", "Вычисли 5/6 : 25/36.", ["6/5"], "Сокращаем на 5 и на 6 в произведении. Получаем 5/6 · 36/25 = 6/5.", "number", "Умножь свой результат на 25/36 и сравни с 5/6.", "Приведи оба числа к тридцать шестым долям. Раздели их числители."],
    "v6-book-2-418-a": ["Запиши делитель дробью со знаменателем 1 и переверни только эту дробь.", "Найди 7/10 : 14.", ["1/20"], "7/10 · 1/14 = 7/140 = 1/20.", "number", "Умножь частное на 14. Получилось 7/10?", "Раздели сначала 7 на 14 и затем получившуюся дробь ещё на 10."],
    "v6-book-2-419-b": ["Преврати смешанный делитель в неправильную дробь и только потом запиши обратную дробь.", "Найди 3/8 : 2 1/4.", ["1/6"], "Делитель равен 9/4. Получаем 3/8 · 4/9 = 1/6.", "number", "Умножь результат на 2 1/4. Должно получиться 3/8.", "Запиши 2 1/4 в восьмых. Сравни количество восьмых в делимом и в делителе."],
    "v6-book-2-425-a": ["Замени обыкновенную дробь десятичной. Умножь оба числа на одну степень десяти, чтобы делитель стал целым.", "Вычисли 0,84 : 1/5.", ["4,2"], "1/5 = 0,2. Значит, 0,84 : 0,2 = 8,4 : 2 = 4,2.", "number", "Возьми пятую часть от полученного числа и сравни с 0,84.", "Узнай, сколько пятых в единице. Умножь 0,84 на это количество."],
    "v6-book-2-473": ["Чтобы восстановить весь промежуток, раздели известную длительность на её долю.", "Занятие длилось 1,2 ч. Это 0,4 всей тренировки. Сколько часов длилась тренировка?", ["3"], "0,4 полного времени равно 1,2 ч. Всё время 1,2 : 0,4 = 3 ч.", "number", "Возьми 0,4 от своего времени. Получилось 1,2 ч?", "В 0,4 четыре десятых. Найди время для одной десятой и восстанови все десять."],
    "v6-book-2-472": ["Из единицы вычти долю скрытой части. Раздели видимую длину на долю, которая ей соответствует.", "Над водой видно 3 3/4 м сваи. Под водой 2/5 её длины. Найди всю длину в метрах.", ["25/4"], "Видим 3/5 сваи. 15/4 : 3/5 = 25/4 м.", "number", "Проверь, что после вычитания двух пятых длины осталось 3 3/4 м.", "Над водой три одинаковых части сваи. Найди длину одной части, затем пяти."],
    "v6-book-2-481": ["Сперва вычисли известную часть числа по правой части условия. Затем восстанови всё число делением на его долю.", "Две пятых числа равны 0,3 от 24. Найди число.", ["18"], "0,3 · 24 = 7,2. Всё число равно 7,2 · 5 : 2 = 18.", "number", "Сравни 2/5 своего ответа и 0,3 от 24.", "Найди 30 % от 24. Эта величина отвечает двум пятым, сначала восстанови одну пятую."],
    "v6-book-2-499": ["Прими план за 100 %. Определи, скольким процентам соответствует фактический результат, и восстанови план.", "В мастерской изготовили 276 деталей, на 15 % больше плана. Сколько планировали?", ["240"], "276 деталей составляют 115 % плана. Делим на 1,15 и получаем 240 деталей.", "number", "Увеличь свой план на 15 %. Получилось 276 деталей?", "Найди количество деталей в 1 % плана. В фактическом количестве таких частей 115."],
    "v6-book-2-511-b": ["Главная черта означает деление. Выпиши верхнее число, а нижнюю дробь замени обратной при переходе к умножению.", "Найди значение дроби, у которой сверху 8, а снизу 4/7.", ["14"], "8 : (4/7) = 8 · 7/4 = 14.", "number", "Умножь результат на 4/7. Должно получиться 8.", "Запиши 8 в седьмых долях, а потом раздели числитель на 4."],
    "v6-book-2-511-v": ["Перепиши всё, что над главной чертой, как делимое. При делении на целое умножай на обратную ему дробь.", "Над главной чертой 7/12, под ней 3. Найди значение дроби.", ["7/36"], "7/12 : 3 = 7/12 · 1/3 = 7/36.", "number", "Умножь ответ на 3 и сравни с 7/12.", "Раздели каждую двенадцатую на три равные части. Семь новых долей дадут треть от 7/12."],
    "v6-book-2-512-a": ["Запиши каждое смешанное число одной дробью. Замени главную черту знаком деления.", "В числителе 2 2/5, в знаменателе 1 1/3. Найди значение дроби.", ["9/5"], "12/5 : (4/3) = 12/5 · 3/4 = 9/5.", "number", "Умножь ответ на 1 1/3. Должно получиться 2 2/5.", "Запиши оба смешанных числа в пятнадцатых. Подели верхний числитель на нижний."],
    "v6-book-2-514-a": ["Умножь числитель и знаменатель каждой дроби на 10. Приведи получившиеся дроби к общему знаменателю.", "Найди [[2,7/1,2]] + [[1,5/3,6]].", ["8/3"], "27/12 + 15/36 = 81/36 + 15/36 = 96/36 = 8/3.", "number", "Умножь сумму на 3,6. Сравни с 2,7 · 3 + 1,5.", "Вырази все десятичные числа в десятых долях. У второй дроби знаменатель в три раза больше, чем у первой."],
    "v6-book-3-4": ["Найди длину всего отрезка. Делителем для обеих частей станет эта длина. Проверь порядок частей.", "Точка M внутри отрезка PQ. PM = 9 см, MQ = 15 см. Какие доли PQ составляют MQ, затем PM? Раздели ответы точкой с запятой.", ["5/8;3/8"], "PQ = 24 см. Доли 15/24 = 5/8 и 9/24 = 3/8. Вместе они дают единицу.", "ordered-pair", "Доли в сумме дают единицу. Первая должна быть больше второй, так как MQ длиннее PM.", "Общее число сантиметров — сумма двух участков. Раздели длину каждого участка на сумму, начиная с MQ."],
    "v6-book-3-13-a": ["Раздели число выбранных учеников на общее. Затем умножь долю на сто, сохрани оба результата по порядку.", "В группе из 25 ребят восемь играют в шахматы. Запиши их долю и число процентов через точку с запятой.", ["8/25;32"], "Доля 8/25 = 32/100. Сначала пишем 8/25, затем 32.", "ordered-pair", "Умножь первую долю на 25, а затем на 100. Сравни первый результат с 8, второй с числом процентов.", "Умножь долю шахматистов на 4/4. Получится запись со знаменателем 100."],
    "v6-book-3-10": ["Вычти долю первой бригады из единицы. Проверь, чью работу сравниваешь с чьей, и раздели доли в этом порядке.", "Первая бригада уложила 7/10 дороги, вторая — остаток. Во сколько раз больше уложила первая, чем вторая?", ["7/3"], "Вторая уложила 3/10. Делим 7/10 на 3/10 и получаем 7/3.", "number", "Умножь долю второй бригады на свой ответ и сравни с 7/10.", "Представь дорогу в виде десяти равных отрезков. Сравни количества отрезков у двух бригад."],
    "v6-book-3-31": ["Для каждого участника раздели число попаданий на его собственное число попыток. Сравни доли.", "Лена попала в цель 9 раз из 12, Ира — 14 из 20. У кого доля попаданий больше? Введи имя.", ["Лена", "У Лены"], "У Лены 9/12 = 0,75, у Иры 14/20 = 0,7. Точнее Лена.", "text", "Домножь обе дроби до знаменателя 60. Сравни числа попаданий при одинаковом числе попыток.", "Сравни доли промахов. Больше попаданий в расчёте на одну попытку у той, чья доля промахов меньше."],
    "v6-book-3-41-e": ["Найди оба произведения крест-накрест. Сравни их, не округляя частные.", "Верно ли, что [[3,6/0,8]] = [[2,7/0,6]]? Напиши да или нет.", ["Да", "Верно"], "3,6 · 0,6 = 2,16 и 0,8 · 2,7 = 2,16. Произведения равны, значит, да.", "text", "Умножь все четыре числа на 10 и сравни отношения уже целых чисел.", "Вырази обе дроби отношениями целых чисел и сократи их по отдельности."],
    "v6-book-3-42-a": ["Перемножь средние члены и раздели на известный крайний член.", "Реши пропорцию t : 18 = 7,5 : 30.", ["4,5"], "30 · t = 18 · 7,5 = 135. Значит, t = 135 : 30 = 4,5.", "number", "Раздели значение t на 18 и сравни с 7,5 : 30.", "Сравни 18 и 30. Умножь 7,5 на такую же долю."],
    "v6-book-3-43-a": ["Неизвестный знаменатель входит в одно из произведений крест-накрест. Запиши равенство этих произведений.", "Реши пропорцию 12,6 : x = 4,2 : 3,5.", ["10,5"], "4,2 · x = 12,6 · 3,5. Делим на 4,2 и получаем 10,5.", "number", "Раздели 12,6 на свой ответ. Получилось то же, что и при делении 4,2 на 3,5?", "Сравни 12,6 с 4,2. Во столько же раз должны различаться x и 3,5."],
    "v6-book-3-43-b": ["Найди значение левого отношения. Умножь его на знаменатель правой дроби.", "Реши пропорцию 15,6 : 6 = y : 0,5.", ["1,3"], "15,6 : 6 = 2,6. Тогда y = 2,6 · 0,5 = 1,3.", "number", "Удвой свой ответ и сравни с 15,6 : 6.", "Перемножь 15,6 и 0,5. Твоё произведение равно 6 · y."],
    "v6-book-3-63-a": ["Удвой первую величину. Проверь, что остаётся постоянным — отношение величин или произведение.", "Для одного пути скорость увеличили вдвое. Какая пропорциональность связывает скорость и время без остановок? Напиши прямая или обратная.", ["Обратная", "Обратно пропорциональная", "Обратная пропорциональность"], "Путь равен произведению скорости и времени. Он постоянен, поэтому при удвоении скорости время уменьшается вдвое. Зависимость обратная.", "text", "Выбери путь в 12 км. Сравни время при 3 км/ч и при 6 км/ч.", "Сравни поездки по одному маршруту. Если скорость вдвое больше, что происходит со временем?"],
    "v6-book-3-63-zh": ["Проверь, обязано ли удвоение одной величины удваивать вторую или уменьшать её ровно вдвое.", "Длина стороны квадрата меняется. Какая зависимость у периметра от стороны? Напиши прямая, обратная или непропорциональная.", ["Прямая", "Прямо пропорциональная", "Прямая пропорциональность"], "Периметр равен четырём сторонам. Отношение периметра к стороне всегда 4. Зависимость прямая.", "text", "Вычисли периметры квадратов со стороной 2 см и 6 см. Сравни, во сколько раз изменились сторона и периметр.", "Начерти рядом два квадрата. Увеличь каждую сторону вдвое и сравни суммы длин."],
    "v6-book-3-65": ["Найди расход материала на одно изделие, затем умножь на новое количество.", "На 8 одинаковых фартуков ушло 12,8 м ткани. Сколько метров нужно на 6 таких фартуков?", ["9,6"], "На один нужно 12,8 : 8 = 1,6 м. На шесть уйдёт 1,6 · 6 = 9,6 м.", "number", "Раздели свой расход на 6. Сравни с расходом 12,8 м на 8 фартуков в расчёте на один фартук.", "Шесть фартуков составляют такую же долю от восьми, как новый расход от 12,8 м. Сократи эту долю."],
    "v6-book-3-68": ["Сопоставь всему выпуску 100 %. Запиши, какую часть выпуска составляет выбранная группа.", "Из 150 выпускников 54 продолжили занятия в секциях. Сколько это процентов?", ["36"], "54 : 150 = 0,36. Умножаем на сто и получаем 36 %.", "number", "Возьми найденный процент от 150 и сравни с 54.", "Выпиши равенство отношений 54 к 150 и неизвестного числа к 100. Перемножь крест-накрест."],
    "v6-book-3-101-a": ["Переведи расстояния в одни и те же единицы. Для записи 1 к n раздели реальную длину на длину на карте.", "На карте 36 мм изображают 54 км. В масштабе 1 к n найди n.", ["1500000"], "54 км = 54 000 000 мм. Делим на 36 мм, получаем 1 500 000.", "integer", "Умножь 36 мм на ответ и переведи результат в километры. Получилось 54 км?", "Найди, сколько километров приходится на 1 мм карты, затем переведи километры в миллиметры."],
    "v6-book-3-107-1": ["Переведи километры в сантиметры. Раздели результат на знаменатель масштаба.", "На карте масштаба 1 к 5 000 000 изображена дорога длиной 375 км. Найди длину линии в сантиметрах.", ["7,5"], "375 км = 37 500 000 см. Делим на 5 000 000 и получаем 7,5 см.", "number", "Один сантиметр карты изображает 50 км. Проверь, дают ли твои сантиметры 375 км.", "Переведи 5 000 000 см в километры. Раздели длину дороги на длину, отвечающую 1 см."],
    "v6-book-3-109": ["Сначала восстанови действительное ребро, затем отдельно примени каждый из двух новых масштабов.", "На развёртке масштаба 1 к 3 ребро куба равно 8 см. Найди длины ребра в см при масштабах 1 к 2 и 1 к 6 по порядку через точку с запятой.", ["12;4"], "Настоящее ребро равно 8 · 3 = 24 см. Получаем 24 : 2 = 12 см и 24 : 6 = 4 см.", "ordered-pair", "Первую длину умножь на 2, вторую на 6. Обе должны дать ту же длину, что 8 · 3.", "Сравни новые масштабы со старым. Для каждого чертежа умножь 8 на отношение старого знаменателя к новому."],
    "v6-book-3-126": ["От уменьшенного чертежа перейди к реальной детали. Проверь, во сколько раз новый чертёж увеличивает её.", "На чертеже масштаба 1 к 4 отрезок имеет длину 2,5 см. Какова его длина на чертеже масштаба 3 к 1 в см?", ["30"], "Настоящая длина 2,5 · 4 = 10 см. Увеличение втрое даёт 30 см.", "number", "Уменьши новую длину втрое и раздели на 4. Получилось 2,5 см?", "Сравни размеры для одной реальной единицы. В первом случае это четверть, во втором — три единицы."],
    "v6-book-3-128-b": ["Найди оба центра. Какая прямая при отражении оставит каждый из них на месте?", "Окружности разных радиусов с центрами A и B. Назови их общую ось симметрии по двум точкам.", ["AB", "BA", "АВ", "ВА", "Прямая AB", "Прямая АВ", "Прямая BA", "Прямая ВА"], "Ось каждой окружности проходит через её центр. Оба центра лежат на прямой AB.", "text", "Отметь, куда при отражении попадут центры обеих окружностей. Каждый должен остаться на месте.", "Проведи через A несколько прямых. Выбери ту, которая при сгибе сохраняет также положение центра второй окружности.", "centers"],
    "v6-book-3-131": ["Проведи из вершины перпендикуляр к оси. Отложи столько же клеток по другую сторону оси.", "Отрази точку P(3, 2) относительно вертикальной оси x = 4. Введи x и y её образа через точку с запятой.", ["5;2"], "До оси одна клетка. Идём от неё ещё на клетку вправо и сохраняем высоту. Получаем (5, 2).", "ordered-pair", "Среднее двух координат x должно быть 4, а высота точки не меняется.", "Веди пальцем от точки по горизонтали до вертикальной оси, затем пройди ещё столько же клеток.", "axis"],
    "v6-book-3-135-b": ["Соедини вершину с центром симметрии. Продолжи отрезок за центр на ту же длину.", "Отрази точку P(2, 1) относительно точки C(4, 3). Введи x и y её образа через точку с запятой.", ["6;5"], "От P до C две клетки вправо и две вверх. Повторяем это движение от C и получаем (6, 5).", "ordered-pair", "Проверь середину отрезка между исходной и новой точками. Её координаты должны быть 4 и 3.", "Поверни лист на пол-оборота вокруг C. В какую сторону теперь направлен отрезок от центра к P?", "point"],
    "v6-book-3-153-a": ["У каждой пары соответствующих вершин проверь равенство расстояний до оси и положение на одном перпендикуляре.", "Симметричны ли два треугольника относительно вертикальной прямой m? Введи да или нет.", ["Нет", "Неверно"], "Верхняя вершина справа находится выше левой. Вертикальная ось при отражении сохраняет высоту. Ответ — нет.", "text", "Мысленно сложи рисунок по m. Совпадут ли основания и совпадут ли при этом вершины?", "Сравни расстояние каждой верхней вершины до горизонтального основания. Меняется ли оно при отражении в вертикальной прямой?", "mirrors"],
    "v6-book-3-165-168": ["Проверь, дан ли радиус или диаметр. Умножай π именно на диаметр.", "Радиус равен 2,1 см. Чему равна длина окружности в см при π = 22/7?", ["13,2"], "Диаметр равен 4,2 см. Умножаем 4,2 на 22/7 и получаем 13,2 см.", "number", "Раздели длину на 22/7 и затем пополам. Вернулся ли ты к радиусу 2,1 см?", "Запиши 2,1 в десятых, затем умножь на 2 и на 22/7. Сократи до вычисления."],
    "v6-book-3-166-5966": ["Запиши длину окружности как произведение π на диаметр. Найди неизвестный множитель.", "Длина окружности равна 37,68 м. Найди диаметр в метрах при π = 3,14.", ["12"], "Диаметр равен 37,68 : 3,14 = 12 м.", "number", "Умножь диаметр на 3,14 и сравни результат с 37,68 м.", "Умножь делимое и делитель на 100. Найди частное целых чисел 3768 и 314."],
    "v6-book-3-170": ["Из длины окружности получи диаметр. Для площади сначала раздели его пополам и возведи радиус в квадрат.", "Длина границы круглой клумбы 31,4 м. При π = 3,14 найди диаметр в метрах и площадь в квадратных метрах через точку с запятой.", ["10;78,5"], "Диаметр равен 31,4 : 3,14 = 10 м. Радиус 5 м, площадь 3,14 · 25 = 78,5 м².", "ordered-pair", "Перемножь 3,14 и диаметр, сравни с 31,4 м. Раздели площадь на 3,14 и сравни с квадратом половины диаметра.", "Восстанови радиус из длины окружности делением на удвоенное π. Диаметр равен двум радиусам, площадь равна π, умноженному на квадрат радиуса."],
    "v6-book-p150-sphere-section": ["Определи, рассматриваешь ли ты весь объём или только поверхность. Будет ли в сечении внутренняя часть?", "Плоскость проходит через центр сферы. Сечение самой поверхности — круг или окружность?", ["Окружность"], "Сфера состоит только из точек поверхности. В плоскости остаётся граница круга — окружность.", "text", "Проверь, принадлежит ли центр сферы самой сфере. Будет ли эта точка частью сечения поверхности?", "Представь тонкую оболочку мяча. Что окажется на линии соприкосновения оболочки с секущей плоскостью?"]
  };
  function practicePicture(name){
    if(!name)return '';
    const svg=(alt,body)=>'<svg role="img" aria-label="'+text(alt)+'" viewBox="0 0 220 170" width="220" style="display:block;max-width:100%;height:auto;background:white;color:#133553;margin:auto" fill="currentColor" font-size="15">'+body+'</svg>';
    if(name==='sales')return svg('Продажи по кварталам. Углы от центра по часовой стрелке. I — 90°, II — 30°, III — 120°, IV — 120°.',
      '<g stroke="#163558" stroke-width="1.5"><path fill="#d9eee8" d="M110 85V7A78 78 0 0 1 188 85Z"/><path fill="#fff1bc" d="M110 85H188A78 78 0 0 1 177.55 124Z"/><path fill="#e1e9fa" d="M110 85L177.55 124A78 78 0 0 1 42.45 124Z"/><path fill="#ffe5dc" d="M110 85L42.45 124A78 78 0 0 1 110 7Z"/><path fill="none" d="M110 72h13v13"/></g><text x="144" y="52">I</text><text x="159" y="105">II</text><text x="101" y="143">III</text><text x="60" y="68">IV</text>');
    if(name==='angle')return svg('Треугольник ABC, у вершины B стоит квадратный знак угла.',
      '<path stroke="currentColor" stroke-width="2" fill="#dbf2ee" d="M40 23V139H190Z M40 124H55V139"/><text x="24" y="22">A</text><text x="21" y="152">B</text><text x="193" y="148">C</text>');
    if(name==='sides')return svg('На каждой из трёх сторон стоит одна одинаковая засечка.',
      '<path stroke="currentColor" stroke-width="2" fill="#dbf2ee" d="M110 16L35 146H185Z M110 138V154 M66 77L79 85 M141 85L154 77"/>');
    if(name==='centers')return svg('Слева окружность с центром A, справа окружность меньшего радиуса с центром B.',
      '<g stroke="currentColor" fill="none" stroke-width="2"><circle cx="60" cy="85" r="52"/><circle cx="171" cy="85" r="36"/></g><circle cx="60" cy="85" r="3"/><circle cx="171" cy="85" r="3"/><text x="49" y="75">A</text><text x="160" y="75">B</text>');
    if(name==='mirrors')return svg('Прямая m вертикальна. Основания на одной высоте отражаются друг в друга. Вершина слева на 4 клетки над основанием, справа на 5.',
      '<path fill="none" stroke="currentColor" stroke-width="2" d="M110 26V160"/><text x="103" y="20">m</text><path fill="#dbf2ee" stroke="#22625a" stroke-width="2" d="M18 142H83V62Z M202 142H137V42Z"/><text x="56" y="54">4</text><text x="147" y="36">5</text>');
    const axis=name==='axis';
    const grid=Array.from({length:9},(_,i)=>'<path d="M'+(30+i*20)+' 15V135"/><text x="'+(26+i*20)+'" y="153">'+i+'</text>').join('')+
      Array.from({length:7},(_,i)=>'<path d="M30 '+(135-i*20)+'H190"/><text x="12" y="'+(140-i*20)+'">'+i+'</text>').join('');
    return svg('Клетки с шагом один. Отсчёт вправо и вверх от левого нижнего угла. '+(axis?'P(3, 2), ось x = 4.':'P(2, 1), центр C(4, 3).'),
      '<g stroke="#8da7b7" stroke-width=".4" font-size="12">'+grid+'</g><text x="198" y="139">x</text><text x="19" y="12">y</text>'+
      (axis?'<path stroke="#125289" stroke-width="2" d="M110 15V135"/><circle cx="90" cy="95" r="4"/><text x="74" y="89">P</text>':
        '<circle cx="70" cy="115" r="4"/><text x="55" y="109">P</text><circle cx="110" cy="75" r="4"/><text x="116" y="69">C</text>'));
  }
  // Черновики проб живут только в этой вкладке. В журнал курса их не отправляем.
  const practiceDrafts=new Map();
  function mountSecondPractice(unit,task,p,epoch,hash){
    if(managed||task.role!=='practice'||!secondPractice[task.id])return;
    const image=main.querySelector('.condition .task-image');
    if(image){
      const extra={
        'A-figure-1-7.png':'Приблизительные углы секторов по рисунку. I — 130°, II — 80°, III — 60°, IV — 90°.',
        'A-figure-1-8.png':'По рисунку сектор белков занимает около одной десятой круга, углеводов — около одной двадцатой.',
        'A-figure-1-16.png':'У треугольника 2 две верхние вершины на одной высоте, нижняя отстоит от середины верхней стороны примерно на четверть её длины. У треугольника 7 длины сторон на рисунке примерно 10, 10 и 14 условных единиц.',
        'D-3-131.png':'Отсчёт от пересечения оси m с верхом сетки. Числа клеток вправо и вниз соответственно. A (1, 4), B (8, 8), C (10, 5), D (7, 1).',
        'D-sphere-section.png':'В каждом срезе цветом отмечена и граница, и вся область внутри неё.'
      }[task.visual?.src?.split('/').pop()];
      if(extra)image.alt+=' '+extra;
      if(task.visual?.src?.endsWith('/D-3-153-a.png'))image.alt+=' На одинаковой высоте расположены основания и вершины треугольников. Кружки обращены к оси, короткие деления на подставках — к внешним краям. Все соответствующие точки равноудалены от оси.';
    }
    if(!p.status&&!p.attempts&&!p.helped&&p.feedback.final?.kind!=='manual'&&!p.repeated)return;
    const [cue,question,answers,solution,type,verify,method,picture]=secondPractice[task.id];
    const storageKey=KEY+'-practice-v1-'+task.id;
    let d=practiceDrafts.get(task.id),volatile=false;
    if(!d){
      let r;
      try{r=JSON.parse(sessionStorage.getItem(storageKey));}catch(_){volatile=true;}
      d={value:limited(r?.value),attempt:r?.attempt===true,method:r?.method===true,check:r?.check===true,solution:r?.solution===true,
        seen:r?.seen===true,open:r?.open===true,checked:r?.checked===true,verdict:['solo','seen','method','shown'].includes(r?.verdict)?r.verdict:''};
      practiceDrafts.set(task.id,d);
    }
    const here=()=>viewIsCurrent(epoch,hash)&&state.tasks[task.id]===p&&host.isConnected;
    const host=document.createElement('section');
    host.className='card practice-transfer';
    host.setAttribute('aria-label','Проба на новых данных');
    main.querySelector('.task-layout').after(host);
    host.innerHTML='<button type="button" aria-controls="trial-box" id="trial-toggle">Тот же навык на новых данных</button>'+
      '<div id="trial-box" hidden><p id="trial-note"></p><p id="trial-question">'+fmt(question)+'</p>'+practicePicture(picture)+
      '<form><label for="trial-input">Ответ для самопроверки</label><input id="trial-input" autocomplete="off" maxlength="180" style="display:block;width:100%;box-sizing:border-box;font:inherit;padding:.6em" aria-describedby="trial-question trial-feedback">'+
      '<button class="primary" type="submit">Проверить себя</button></form><p id="trial-feedback" role="status"></p>'+
      '<div class="help-actions"><button type="button" id="trial-method" aria-controls="trial-hint">С чего начать?</button><button type="button" id="trial-check" aria-controls="trial-plan">Как проверить?</button>'+
      '<button type="button" id="trial-solution" aria-controls="trial-details">Открыть разбор</button></div>'+
      '<p id="trial-plan" hidden></p><p id="trial-hint" hidden></p><p id="trial-details" hidden></p>'+
      '<button type="button" id="trial-back">К исходной задаче</button></div><small role="status" id="trial-storage"></small>';
    const get=id=>host.querySelector('#trial-'+id);
    // Keep the text clear of the floating public navigation button.
    host.style.paddingInlineEnd='max(3.1rem, 42px)';
    host.style.overflowWrap='anywhere';
    const input=get('input'),note=get('feedback');
    input.value=d.value;
    function persist(){
      try{sessionStorage.setItem(storageKey,JSON.stringify(d));volatile=false;}catch(_){volatile=true;}
      get('storage').textContent=volatile?'Проба хранится только до закрытия страницы.':'';
    }
    function render(){
      get('toggle').setAttribute('aria-expanded',String(d.open));
      get('box').hidden=!d.open;
      const result=M.check(d.value,answers,type);
      const solved=d.checked&&result.ok;
      get('note').textContent=(d.seen?'Знакомая проба. ':'Проба без отметки. ')+
        (d.solution?'Разбор открыт. ':(d.method||d.check)?'С подсказкой. ':'')+'Результат не влияет на зачёт курса.';
      get('method').hidden=!d.attempt||solved||d.solution;
      get('solution').hidden=!d.attempt||d.solution;
      get('method').setAttribute('aria-expanded',String(d.method));
      get('check').setAttribute('aria-expanded',String(d.check));
      get('solution').setAttribute('aria-expanded',String(d.solution));
      get('check').hidden=get('method').hidden||d.check;
      get('plan').hidden=!d.check;
      if(d.check)get('plan').innerHTML=fmt(verify);
      get('method').hidden=get('method').hidden||d.method;
      get('hint').hidden=!d.method;
      if(d.method)get('hint').innerHTML=fmt(method);
      get('details').hidden=!d.solution;
      if(d.solution)get('details').innerHTML='<strong>Разбор. </strong>'+fmt(solution);
      note.textContent=!d.checked?'':solved?
        ({shown:'Верно после разбора.',method:'Верно с подсказкой.',seen:'Верно на знакомой задаче.',solo:'Верно без подсказки в этой пробе.'}[d.verdict]||'Верно.') :
        !d.value.trim()?'Сначала введи ответ.':M.check(d.value,task.answer,task.answerType).ok?'Это ответ к исходному условию. Здесь изменились данные. '+cue:
        !result.format?M.formats[type]:cue;
      if(solved)d.seen=true;
    }
    function update(){render();persist();}
    function toggle(){
      if(!here())return;
      d.open=!d.open;
      if(!d.open&&d.attempt)d.seen=true;
      update();
      if(d.open)input.focus();else get('toggle').focus();
    }
    get('toggle').onclick=toggle;
    get('back').onclick=()=>{
      if(!here())return;
      toggle();
      (main.querySelector('#answer:not([disabled]),.work [data-criterion],.work button:not([disabled])')||get('toggle')).focus();
    };
    input.oninput=()=>{
      if(!here())return;
      d.value=input.value.slice(0,180);d.checked=false;note.textContent='';persist();
    };
    host.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      if(!here()||!d.open)return;
      d.value=input.value.slice(0,180);
      if(M.check(d.value,answers,type).format||M.check(d.value,task.answer,task.answerType).ok)d.attempt=true;
      d.verdict=M.check(d.value,answers,type).ok?
        (d.solution?'shown':d.method||d.check?'method':d.seen?'seen':'solo'):'';
      d.checked=true;update();input.focus();
    };
    function explain(which){
      if(!here()||!d.open||!d.attempt)return;
      d[which]=true;update();
      const content=get(which==='method'?'hint':which==='check'?'plan':'details');
      content.tabIndex=-1;content.focus();
    }
    get('check').onclick=()=>explain('check');
    get('method').onclick=()=>explain('method');
    get('solution').onclick=()=>explain('solution');
    render();
    if(volatile)get('storage').textContent='Не удалось прочитать черновик пробы.';
  }

  function feedbackHTML(item,p,key,author=false) {
    const f=p.feedback[String(key)]; if(!f)return '';
    const hintVisible=p.hintKeys.includes(key)&&!p.hiddenHints.includes(key);
    const help=item.hint&&hintVisible?'В подсказке ниже указано, с какого действия начать. Можешь попробовать ещё раз.':item.hint&&(p.wrongCounts[String(key)]||0)>=2?'Хочешь подсказку? Нажми «Подсказка к этому шагу» или попробуй ещё раз.':'Сверь числа с условием и проверь последнее действие. Можно попробовать ещё раз.';
    let message=f.kind==='format'?`Проверь запись ответа. ${M.formats[item.answerType || 'number']}`:f.kind==='manual'?'Проверь каждый пункт памятки и поставь отметку, когда он выполнен.':`Пока не получилось. ${help}`;
    const operands=Array.isArray(item.lcmInputs)?item.lcmInputs:key==='final'&&item.source?.kind==='author'?item.numbers:null;
    const raw=key==='final'?p.draft:p.stepDrafts[key],answer=Number(raw),expected=Number(item.answer);
    const type=item.answerType||'number';
    if(f.kind==='format'&&numericTypes.has(type)){
      if(M.check(raw,item.answer,'number').ok)message='Значение верное. Осталось изменить запись. '+M.formats[type];
      else if(/\/\s*0+\s*$/.test(raw))message='Знаменатель не может быть нулём. Проверь число под чертой дроби.';
      else if(!M.parse(raw))message='Запись пока не распознана. '+M.formats[type];
    }
    if(!author&&f.kind==='wrong'){
      const observation=answerObservation(item,raw,key);
      const action=observation||(!managed&&key==='final'&&item.role==='practice'&&secondPractice[item.id]?.[0]);
      if(action)message=action+((p.wrongCounts[String(key)]||0)>=2?' '+help:'');
    }
    if(author&&f.kind==='wrong'&&item.answerType==='integer'&&typeof raw==='string'&&/^\+?\d+$/.test(raw.trim())&&Number.isSafeInteger(answer)&&Number.isSafeInteger(expected)&&answer>expected&&Array.isArray(operands)&&operands.length>=2&&operands.every(number=>Number.isSafeInteger(number)&&number>0&&answer%number===0)){
      message='Это общее кратное, но есть меньшее. Найди наименьшее.'+((p.wrongCounts[String(key)]||0)>=2?' '+help:'');
    }
    return `<div class="feedback" role="status">${fmt(message)}</div>`;
  }
  function entryHTML(item,p,key) {
    if(item.answerType==='self-check'){
      const checks=p.manualChecks[String(key)] || [], criteria=item.selfCheck || [];
      return `<p class="manual-note">Это задание с построением в тетради. Программа не проверяет рисунок: ты сверяешь его с памяткой. Если есть сомнение, покажи рисунок учителю.</p><div class="checklist">${criteria.map((c,i)=>`<label><input type="checkbox" data-criterion="${i}" ${checks[i]?'checked':''}> <span>${fmt(c)}</span></label>`).join('')}</div><button class="primary" type="submit">Я проверил каждый пункт</button>`;
    }
    const draft=key==='final'?p.draft:p.stepDrafts[key] || '';
    return `<label class="entry-label" for="answer">${fmt(item.inputLabel || item.prompt || 'Твой ответ')}${item.unit?` (${text(item.unit)})`:''}</label>${item.options?.length?`<div class="options" aria-label="Варианты ответа">${item.options.map(option=>`<button type="button" data-option="${text(option)}" class="${draft===option?'selected':''}" aria-pressed="${draft===option}">${fmt(option)}</button>`).join('')}</div>`:''}<div class="answer-row"><input id="answer" name="answer" type="text" maxlength="180" autocomplete="off" spellcheck="false" aria-describedby="answer-format" value="${text(draft)}"><button class="primary" type="submit">Проверить</button></div><p class="format-help" id="answer-format">${fmt(M.formats[item.answerType || 'number'])}</p>`;
  }
  function mountFractionEntry(input, type) {
    const pair = type === 'fixed-denominator-pair';
    if (!input || !['number', 'fraction', 'reduced-fraction', 'improper-fraction', 'mixed', 'reduced-mixed', 'fixed-denominator-pair'].includes(type)) return;
    const mixed = ['number', 'mixed', 'reduced-mixed'].includes(type);
    const details = document.createElement('details');
    details.className = 'book-fraction-entry';
    const summary = document.createElement('summary');
    summary.textContent = pair ? 'Вписать две дроби по частям' : 'Вписать дробь по частям';
    details.append(summary);
    const groups = [];
    function field(parent, caption) {
      const label = document.createElement('label');
      label.textContent = caption;
      const value = document.createElement('input');
      value.type = 'text';
      value.autocomplete = 'off';
      value.maxLength = 18;
      label.append(value);
      parent.append(label);
      return value;
    }
    for (let index = 0; index < (pair ? 2 : 1); index++) {
      const group = document.createElement('fieldset');
      if (pair) {
        const legend = document.createElement('legend');
        legend.textContent = index === 0 ? 'Первая дробь' : 'Вторая дробь';
        group.append(legend);
      }
      const whole = mixed ? field(group, 'Целая часть, если есть') : null;
      const stack = document.createElement('div');
      stack.className = 'book-fraction-stack';
      group.append(stack);
      groups.push({whole, top: field(stack, 'Числитель'), bottom: field(stack, 'Знаменатель')});
      details.append(group);
    }
    input.closest('.answer-row').before(details);
    function showDraft() {
      const pieces = input.value.split(';');
      groups.forEach(({whole, top, bottom}, i) => {
        const part = (pieces[i] || '').trim();
        const match = part.match(/^(?:([+−-]?\d+)\s+)?([+−-]?\d*)\s*\/\s*([+−-]?\d*)$/);
        if (whole) whole.value = match ? match[1] || '' : (/^[+−-]?\d+$/.test(part) ? part : '');
        top.value = match ? match[2] : '';
        bottom.value = match ? match[3] : '';
      });
    }
    let editingParts = false;
    details.addEventListener('input', () => {
      const values = groups.map(({whole, top, bottom}) => {
        const fraction = top.value || bottom.value ? top.value + '/' + bottom.value : '';
        return [whole && whole.value, fraction].filter(Boolean).join(' ');
      });
      input.value = values.some(Boolean) ? values.join('; ') : '';
      editingParts = true;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      editingParts = false;
    });
    input.addEventListener('input', () => { if (!editingParts) showDraft(); });
    showDraft();
    details.open = input.value.includes('/');
  }
  function complete(task,p,manual=false) {
    if(state.activeCheck===task.id)delete state.activeCheck;
    p.status=resultStatus(task,p,manual);
  }
  // Contextual teaching model: it does not change textbook step indices or
  // cloud source identities, so earlier pupil responses remain valid.
  function mountFractionCoach(unit,task,item,p,live){
    const host=main.querySelector('[data-fraction-coach]');
    if(!host||!item||![9,10,11].includes(unit.id))return;
    const matches=Array.from(task.prompt.matchAll(/\[\[(\d+)\/(\d+)\]\]/g));
    const operands=matches.map(m=>({n:Number(m[1]),d:Number(m[2]),whole:Number(task.prompt.slice(0,m.index).match(/(\d+)\s*$/)?.[1]||0)}));
    if(operands.length===1&&unit.id===11&&/−/.test(task.prompt)){
      const w=Number(task.prompt.match(/(\d+)\s*−/)?.[1]||0);
      if(w>0)operands.unshift({n:0,d:1,whole:w});
    }
    if(operands.length!==2||operands.some(x=>x.d<1||x.d>10000))return;
    const gcd=(a,b)=>b?gcd(b,a%b):a,den=operands[0].d*operands[1].d/gcd(operands[0].d,operands[1].d);
    const frac=(n,d)=>fmt('[['+n+'/'+d+']]');
    if(/НОК|наименьший общий знаменатель/i.test(item.prompt)){
      const primes=n=>{const a=[];for(let i=2;i*i<=n;i++){while(n%i===0){a.push(i);n/=i;}}if(n>1)a.push(n);return a;};
      const columns=operands.map(x=>({start:x.d,remaining:x.d,rows:[]}));
      const choices=[...new Set([2,3,5,7,11,13,17,19,...columns.flatMap(c=>primes(c.start))])].sort((a,b)=>a-b);
      let used=false,note='Выбери простой делитель для выделенного числа.';
      function draw(){
        const side=columns.findIndex(c=>c.remaining>1),done=side===-1;
        const left=columns[0].rows.map(r=>r[1]),right=columns[1].rows.map(r=>r[1]);
        const matched=new Set(),common=left.map(p=>{const j=right.findIndex((q,i)=>q===p&&!matched.has(i));if(j>=0)matched.add(j);return j>=0;});
        const columnsHTML=columns.map((c,i)=>'<div class="book-factor-column '+(i===side?'active':'')+'"><b>'+c.start+'</b>'+c.rows.map((r,j)=>'<div><span>'+r[0]+'</span><span class="'+(done?((i===0?common[j]:matched.has(j))?'common':'extra'):'')+'">'+r[1]+'</span></div>').join('')+'<div><span>'+c.remaining+'</span><span>'+(c.remaining>1&&i===side?'?':'')+'</span></div></div>').join('');
        host.innerHTML='<section class="book-fraction-coach"><h3>НОК по шагам — знаменатели этого примера</h3><div class="book-factor-columns">'+columnsHTML+'</div>'+(done?'<p><b>Зелёные множители — общие, жёлтые — оставшиеся.</b> Для НОК возьми все множители первого знаменателя и только недостающие из второго. Введи НОК в основном поле ниже.</p>':'<p>Какой наименьший простой делитель у '+columns[side].remaining+'?</p><div class="options">'+choices.map(q=>'<button type="button" data-coach-prime="'+q+'">'+q+'</button>').join('')+'</div>')+'<p class="status-detail" role="status">'+text(note)+'</p></section>';
      }
      host.addEventListener('click',e=>{
        const button=e.target.closest('[data-coach-prime]');if(!button||!live())return;
        if(!used){used=true;p.helped=true;save('hint',{resource:'practice-link'});}
        const c=columns.find(c=>c.remaining>1);if(!c)return;
        const q=Number(button.dataset.coachPrime);
        if(q!==primes(c.remaining)[0]){note='Проверь делимость и начни с наименьшего подходящего простого числа.';draw();return;}
        c.rows.push([c.remaining,q]);c.remaining/=q;note='Верно! Продолжай, пока не получится 1.';draw();
      });draw();
    }else if(unit.id===11&&/Уменьши целую часть|Собери ответ/.test(item.prompt)){
      const [a,b]=operands,un=a.n*den/a.d,wn=b.n*den/b.d;
      const minus=/−/.test(task.prompt),borrow=minus&&un<wn,carry=!minus&&un+wn>=den;
      if(!borrow&&!carry)return;
      const strip=(n,orange)=>den<=80?'<div class="book-fraction-strip" style="--cells:'+den+'" aria-hidden="true">'+Array.from({length:den},(_,j)=>'<span class="'+(j<n?(orange?'borrowed':'filled'):'')+'"></span>').join('')+'</div>':'';
      let label,body;
      if(borrow&&/Уменьши целую часть/.test(item.prompt)){
        label='Занимаем ровно одну целую';
        body='<p class="book-fraction-equation">'+a.whole+' + '+frac(un,den)+' = '+(a.whole-1)+' + '+frac(den,den)+' + '+frac(un,den)+'</p><div class="book-fraction-bars"><div>Занятая единица'+strip(den,true)+'</div><div>Прежняя дробная часть'+strip(un,false)+'</div></div><p>Теперь сложи два числителя. Только после этого вычитай дробную часть второго числа.</p>';
      }else if(carry&&/Собери ответ/.test(item.prompt)){
        label='Возвращаем целую единицу в целую часть';
        body='<p class="book-fraction-equation">'+(a.whole+b.whole)+' + '+frac(un+wn,den)+' = '+(a.whole+b.whole)+' + '+frac(den,den)+' + '+frac('?',den)+'</p><div class="book-fraction-bars"><div>Одна целая единица'+strip(den,true)+'</div><div>Остаток'+strip(un+wn-den,false)+'</div></div><p>Прибавь единицу к целым. Найди оставшийся числитель и сократи дробь, если это возможно.</p>';
      }else return;
      host.innerHTML='<section class="book-fraction-coach"><h3>'+label+'</h3>'+body+'</section>';
    }
  }
  function renderTask(unit,task,focusAnswer=false) {
    const author=isSupplement(unit);
    setSupplementView(author);
    const epoch=++renderEpoch,hash=location.hash;
    const p=getProgress(task), isComplete=!!p.status, guided=p.mode==='guided', item=activeItem(task,p), key=itemKey(p), idx=unit.tasks.findIndex(t=>t.id===task.id), next=unit.tasks[idx+1];
    const doneSteps=guided?task.steps.slice(0,p.step):[];
    const live=()=>viewIsCurrent(epoch,hash)&&state.tasks[task.id]===p&&!p.status&&p.mode===(guided?'guided':'independent')&&itemKey(p)===key;
    const hintVisible=p.hintKeys.includes(key)&&!p.hiddenHints.includes(key);
    main.innerHTML=`<nav class="breadcrumb" aria-label="Путь"><a href="#">Все темы</a><span>›</span><a href="${unitURL(unit)}">${text(unit.title)}</a></nav><p class="eyebrow">${author?supplementStages[task.stage]:roleLabels[task.role]} · задание ${managed?(managedUnits.find(u=>u.id===unit.id)?.tasks.findIndex(t=>t.id===task.id)??idx)+1:idx+1} из ${managed?(managedUnits.find(u=>u.id===unit.id)?.tasks.length??unit.tasks.length):unit.tasks.length}</p><div class="task-layout"><section class="card condition">${author?`<h1>Найди НОК</h1><p class="prompt">${fmt(task.prompt)}</p>${sourceHTML(task,unit)}`:`<h1>Условие задания</h1>${sourceHTML(task,unit)}<p class="prompt">${fmt(task.prompt)}</p>`}${visualHTML(task.visual)}<details data-disclosure="rule" ${p.ruleOpen?'open':''}><summary>Вспомнить правило</summary>${unit.rules.map(r=>`<h3>${text(r.title)}</h3><p>${fmt(r.text)}</p>`).join('')}</details>${author?'<details class="supplement-support"><summary>Вспомнить простые числа и действия</summary><aside data-study-support aria-label="Справка и повторение"></aside></details>':'<aside data-study-support aria-label="Справка и повторение"></aside>'}</section><section class="card work" aria-label="Решение">${p.repeated?'<p class="pill">Повторное решение знакомого задания</p>':''}${doneSteps.length?`<ol class="step-history">${doneSteps.map((step,i)=>`<li><span class="step-label">Шаг ${i+1} ${p.revealedSteps.includes(i)?'разобран с объяснением':'выполнен'}</span><p>${fmt(step.prompt)}</p><p class="equation">${fmt(step.explain || p.stepDrafts[i] || '')}</p>${step.answerType==='self-check'?'<small>Отмечено по памятке, без автоматической проверки рисунка.</small>':''}</li>`).join('')}</ol>`:''}${isComplete?`<h2>${text(progressLabel(p))}</h2>${!guided&&task.answerType!=='self-check'?`<p>Твой ответ: <strong>${fmt(p.draft)}</strong>${task.unit?` ${text(task.unit)}`:''}.</p>`:''}<p class="status-detail">${p.status==='independent'?'Ты справился без подсказки в этом задании.':p.status==='manual'?'Сохранена твоя отметка самопроверки. Правильность рисунка программа не оценивала.':p.status==='repeated'?'Это повтор знакомого задания. Для проверки темы реши ещё одно из учебника.':p.status==='learned'?'Теперь попробуй похожее задание самостоятельно.':'Подсказки помогли выполнить задание. Позже попробуй ещё одно без помощи.'}</p><div class="actions">${next?`<a class="button-link" href="${taskURL(unit,next)}">${next.role!==task.role?roleLabels[next.role]:'Следующее задание'}</a>`:`<a class="button-link" href="${unitURL(unit)}">К итогам темы</a>`}<button type="button" data-action="repeat">Решить ещё раз</button>${task.solution.length&&!p.solution?`<button type="button" data-action="review-solution">${p.reviewedAfter?'Скрыть решение':'Посмотреть решение после ответа'}</button>`:''}</div>`:`<h2>${guided?`Шаг ${p.step+1} из ${task.steps.length}`:task.answerType==='self-check'?'Выполни и проверь построение':'Попробуй решить самостоятельно'}</h2>${guided&&item.answerType==='self-check'?`<p>${fmt(item.prompt)}</p>`:''}<div data-fraction-coach></div><form id="answer-form" novalidate>${entryHTML(item,p,key)}</form>${feedbackHTML(item,p,key,author)}${hintVisible&&item.hint?`<div class="hint"><strong>Подсказка.</strong> ${fmt(item.hint)}</div>`:''}<div class="help-actions">${item.hint?`<button type="button" data-action="hint">${hintVisible?'Скрыть подсказку':'Подсказка к этому шагу'}</button>`:''}${guided&&item.answerType!=='self-check'?'<button type="button" data-action="reveal-step">Показать этот шаг</button>':''}${!guided&&task.steps.length?'<button type="button" data-action="guide">Разобрать по шагам</button>':''}${p.hintKeys.includes(key)||guided&&p.step>0?'<button type="button" data-action="solution">Посмотреть всё решение</button>':''}</div>${guided&&p.revealedSteps.includes(key)?`<div class="solution"><h3>Разбор этого шага</h3><p>${fmt(item.explain || `Ответ: ${Array.isArray(item.answer)?item.answer[0]:item.answer}`)}</p><button type="button" data-action="continue-step">Понятно, перейти дальше</button></div>`:''}${p.helped?'<p class="status-detail">Это задание выполняется с помощью.</p>':''}`}${p.solution||p.reviewedAfter?`<div class="solution"><h3>Решение для проверки</h3>${p.reviewedAfter?'<p class="status-detail">Ты открыл решение после ответа. Отметка за выполненное задание сохранена.</p>':''}${task.solution.map(line=>`<p>${fmt(line)}</p>`).join('')}</div>`:''}</section></div>${alternativeMethodHTML(unit,task)}<div class="actions">${idx>0?`<a class="button-link secondary" href="${taskURL(unit,unit.tasks[idx-1])}">Предыдущее задание</a>`:''}<a href="${unitURL(unit)}">К правилу и списку заданий</a>${!isComplete&&next?`<a href="${taskURL(unit,next)}">Пропустить пока</a>`:''}</div>`;
    if(author){
      // Keep the condition and active entry first on small screens. Help remains
      // available below the work area and still records assistance normally.
      const reference=document.createElement('section');reference.className='card supplement-task-reference';
      // The cabinet already names this author task above the frame. Keep its
      // stage/count available with the reference material without repeating
      // that heading above the current input on a small managed screen.
      const position=managed?main.querySelector(':scope > .eyebrow'):null;
      if(position)reference.append(position);
      const condition=main.querySelector('.condition');
      reference.append(condition.querySelector('[data-disclosure="rule"]'),condition.querySelector('.supplement-support'));
      main.querySelector('.task-layout').after(reference);
      if(!isComplete){
        const history=main.querySelector('.step-history');
        if(history){const heading=document.createElement('h2');heading.className='retained-step-heading';heading.textContent='Уже выполненные шаги';main.querySelector('.work').append(heading,history);}
      }
    }
    mountSupport(unit,epoch,hash,task,p);
    if(!author)mountSecondPractice(unit,task,p,epoch,hash);
    if(guided&&!isComplete)mountFractionCoach(unit,task,item,p,live);
    const consultSource=event=>{
      if(event.type==='auxclick'&&event.button!==1)return;
      if(!viewIsCurrent(epoch,hash)||state.tasks[task.id]!==p){event.preventDefault();return;}
      if(!p.status){p.helped=true;save();}
    };
    const sourceLink=main.querySelector('.source a');
    sourceLink?.addEventListener('click',consultSource);
    sourceLink?.addEventListener('auxclick',consultSource);
    const rule=main.querySelector('[data-disclosure="rule"]');
    rule.addEventListener('toggle',()=>{if(!viewIsCurrent(epoch,hash)||isComplete)return;p.ruleOpen=rule.open;if(rule.open){p.helped=true;}save();});
    main.querySelector('[data-action="repeat"]')?.addEventListener('click',()=>{if(!viewIsCurrent(epoch,hash)||state.tasks[task.id]!==p||!p.status)return;if(managed){save('new-task');return;}const old=p;delete state.tasks[task.id];const fresh=getProgress(task);fresh.repeated=true;fresh.attempts=old.attempts;save();renderTask(unit,task,true);});
    main.querySelector('[data-action="review-solution"]')?.addEventListener('click',()=>{if(!viewIsCurrent(epoch,hash)||state.tasks[task.id]!==p||!p.status)return;p.reviewedAfter=!p.reviewedAfter;save();renderTask(unit,task);});
    guardLinks(epoch,hash);
    if(isComplete)return;
    function clearFeedback(){
      delete p.feedback[String(key)];
      main.querySelector('.work .feedback')?.remove();
    }
    const input=main.querySelector('#answer');
    mountFractionEntry(input, item.answerType || 'number');
    input?.addEventListener('input',()=>{if(!live())return;input.value=input.value.slice(0,180);if(key==='final')p.draft=input.value;else p.stepDrafts[key]=input.value;clearFeedback();save();});
    main.querySelectorAll('[data-option]').forEach(button=>button.addEventListener('click',()=>{if(!live())return;const v=button.dataset.option;if(key==='final')p.draft=v;else p.stepDrafts[key]=v;delete p.feedback[String(key)];save();renderTask(unit,task,true);}));
    main.querySelectorAll('[data-criterion]').forEach(box=>box.addEventListener('change',()=>{if(!live())return;const previous=p.manualChecks[String(key)] || [],list=Array.from({length:(item.selfCheck||[]).length},(_,i)=>previous[i]===true);list[Number(box.dataset.criterion)]=box.checked;p.manualChecks[String(key)]=list;clearFeedback();save();}));
    const answerForm=main.querySelector('#answer-form');
    const submitAnswer=event=>{
      event.preventDefault();
      if(!live())return;
      let ok=false;
      if(item.answerType==='self-check'){
        const criteria=item.selfCheck || [],checks=p.manualChecks[String(key)] || [];ok=criteria.length>0&&criteria.every((_,i)=>checks[i]);
        if(!ok)p.feedback[String(key)]={kind:'manual'};
      }else{
        const value=input.value.slice(0,180);input.value=value;if(!value.trim()){let note=main.querySelector('.work .feedback');if(!note){note=document.createElement('div');note.className='feedback';note.setAttribute('role','status');answerForm.after(note);}note.textContent='Сначала запиши ответ. Пустое поле не считается попыткой.';input.focus();return;}
        if(key==='final')p.draft=value;else p.stepDrafts[key]=value;
        const result=M.check(value,item.answer,item.answerType || 'number');ok=result.ok;
        // Keep an unreadable draft or a correct value in the wrong notation
        // as input. A readable, unequal number is still a mathematical attempt.
        const numeric=numericTypes.has(item.answerType||'number');
        if(!result.format&&(!numeric||!M.parse(value)||M.check(value,item.answer,'number').ok)){
          p.feedback[String(key)]={kind:'format'};
          save('input');renderTask(unit,task,true);return;
        }
        p.attempts=Math.min(10000,p.attempts+1);
        if(!ok){
          p.feedback[String(key)]={kind:result.format?'wrong':'format'};
          p.wrongCounts[String(key)]=Math.min(10000,(p.wrongCounts[String(key)]||0)+1);
        }
      }
      if(ok){delete p.feedback[String(key)];if(guided){p.step++;if(p.step>=task.steps.length)complete(task,p,task.answerType==='self-check'||item.answerType==='self-check');}else complete(task,p,task.answerType==='self-check');}
      save(item.answerType==='self-check'&&!ok?'input':'check',{scope:item.answerType==='self-check'?'manual':guided?'step':'final',...(item.answerType==='self-check'?{}:guided?{step:key,answer:input.value.slice(0,180)}:{answer:input.value.slice(0,180)})});renderTask(unit,task,true);
    };
    answerForm.addEventListener('submit',submitAnswer);
    // Answer checking never needs native form navigation. Explicit UI actions
    // also work when this renderer is hosted in a form-restricted frame.
    answerForm.querySelector('[type=submit]')?.addEventListener('click',submitAnswer);
    answerForm.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&(event.target===input||event.target.closest('.book-fraction-entry input')))submitAnswer(event);});
    main.querySelector('[data-action="hint"]')?.addEventListener('click',()=>{if(!live())return;if(hintVisible)p.hiddenHints.push(key);else{p.hiddenHints=p.hiddenHints.filter(k=>k!==key);if(!p.hintKeys.includes(key))p.hintKeys.push(key);}p.helped=true;save();renderTask(unit,task);});
    main.querySelector('[data-action="reveal-step"]')?.addEventListener('click',()=>{if(!live())return;if(!p.revealedSteps.includes(key))p.revealedSteps.push(key);p.helped=true;save();renderTask(unit,task);});
    main.querySelector('[data-action="continue-step"]')?.addEventListener('click',()=>{if(!live()||!p.revealedSteps.includes(key))return;p.step++;if(p.step>=task.steps.length)complete(task,p,task.answerType==='self-check');save('check',{scope:'guided'});renderTask(unit,task,true);});
    main.querySelector('[data-action="guide"]')?.addEventListener('click',()=>{if(!live())return;p.mode='guided';p.helped=true;save();renderTask(unit,task,true);});
    main.querySelector('[data-action="solution"]')?.addEventListener('click',()=>{if(!live())return;p.solution=true;p.helped=true;save();renderTask(unit,task);});
    if(focusAnswer){
      input?.focus({preventScroll:true});
      // A new author step can be longer than the previous one. Reveal the
      // whole current form, including its question and check button, inside
      // this document; the cabinet also reveals the owning frame on checks.
      if(author)answerForm.scrollIntoView?.({block:'center',inline:'nearest'});
    }
  }
  function renderProgress() {
    setSupplementView(false);
    const epoch=++renderEpoch,hash=location.hash;
    const practiced=units.filter(u=>progressSummary(u).total>0);
    main.innerHTML=`<nav class="breadcrumb" aria-label="Путь"><a href="#">Все темы</a></nav><h1>Моя работа</h1><p class="intro">Здесь видны выполненные задания. Отдельно отмечены решения с помощью, самопроверка рисунков и повторные решения знакомых примеров. Эти отметки не заменяют проверку понимания всей темы.</p>${practiced.length?practiced.map(u=>`<section class="card rules"><h2><a href="${unitURL(u)}">${text(u.title)}</a></h2><ul>${u.tasks.filter(t=>state.tasks[t.id]?.status).map(t=>`<li><a href="${taskURL(u,t)}">${t.source.kind==='author'?fmt(Sources.taskLabel(t)):t.source.number?`№ ${text(t.source.number)}`:text(t.source.kind==='question'?'Вопрос из учебника':t.source.kind==='check'?'Проверочная работа из учебника':'Пример из учебника')}${t.source.part?` · ${fmt(t.source.part)}`:''}</a> — ${text(progressLabel(state.tasks[t.id]))}</li>`).join('')}</ul></section>`).join(''):'<p>Пока нет выполненных заданий. Начни с нужной темы — ответы сохранятся в этом браузере.</p>'}<a class="button-link" href="#">Выбрать тему</a>`;
    guardLinks(epoch,hash);
  }
  function renderBook() {
    setSupplementView(false);
    const epoch=++renderEpoch,hash=location.hash;
    main.innerHTML=`<nav class="breadcrumb" aria-label="Путь"><a href="#">Все темы</a></nav><h1>Учебник, часть 1</h1><p class="intro">Н. Я. Виленкин и соавторы. «Математика. 6 класс», часть 1, 2024 год. В заданиях курса указан номер упражнения и печатная страница этого издания.</p><a class="button-link" href="textbook.pdf" target="_blank" rel="noopener">Открыть учебник</a><div class="topic-grid">${bookUnits().map(u=>`<a class="topic-card" href="textbook.pdf#page=${u.page+1}" target="_blank" rel="noopener"><strong>${text(u.title)}</strong><small>С. ${u.page}–${u.endPage}</small></a>`).join('')}</div>`;
    guardLinks(epoch,hash);
  }
  function managedRoute(){return managedSpec?`#unit/${managedSpec.unitId}/task/${encodeURIComponent(managedSpec.contentId)}`:'';}
  function managedSnapshot(){
    if(!managedSpec||!managedContracts)throw Error('MANAGED_TASK_NOT_READY');
    const task=getProgress(taskMap.get(managedSpec.contentId));
    // A revealed step can leave holes before the next typed answer.
    const record={...task,ruleOpen:task.ruleOpen===true,stepDrafts:Array.from(task.stepDrafts,value=>value||''),manualChecks:Object.fromEntries(Object.entries(task.manualChecks).map(([key,checks])=>[key,Array.from(checks,value=>value===true)]))};
    return managedContracts.normalize(managedSpec,{schema:'mathexam-vilenkin6-textbook-state',version:1,contentId:managedSpec.contentId,seed:managedSpec.seed,route:managedRoute(),task:record});
  }
  function managedAccess(value){
    managedReadonly=!!value;main.inert=managedReadonly||!managedReady;
    document.body.dataset.managedReadonly=String(managedReadonly);
    main.querySelectorAll('[data-managed-course-catalog]').forEach(link=>link.setAttribute('aria-disabled',String(managedReadonly||!managedReady)));
  }
  function initManaged(){
    document.body.classList.add('managed');
    main.innerHTML='<h1>Задание курса</h1><p role="status">Открываем сохранённую работу из кабинета…</p>';
    document.querySelector('.site-header nav')?.replaceChildren();
    const brand=document.querySelector('.site-header .brand');if(brand)brand.removeAttribute('href');
    const note=document.createElement('p');note.className='managed-course-note';note.textContent='Работа сохраняется в кабинете. Вернуться к каталогу можно по ссылке «Все темы курса» над заданием.';main.before(note);
    announceStorage(true);managedAccess(true);
    if(!window.MathExamLearning?.enabled||!window.VilenkinTextbookLearning?.createFactory){
      main.innerHTML='<h1>Открой задание из кабинета</h1><p>Связь с кабинетом не установлена. Сохранённые работы остаются на сервере.</p>';return;
    }
    managedUnits=units;
    managedContracts=window.VilenkinTextbookLearning.createFactory(managedUnits,M,window.VilenkinTextbookCatalog);
    window.MathExamLearning.register({trainerId:'vilenkin6-textbook',contentVersion:1,getState:managedSnapshot,setReadOnly:managedAccess,
      subscribe(callback){managedNotify=callback;return()=>{managedNotify=()=>{};};},
      applyState({taskSpec,state:incomingState,readOnly}){
        const incoming=managedContracts.normalize(taskSpec,incomingState);
        const canonical=managedContracts.create(taskSpec.contentId,taskSpec.seed).taskSpec;
        if(JSON.stringify(canonical)!==JSON.stringify(taskSpec))throw Error('MANAGED_TASK_MISMATCH');
        const same=managedReady&&JSON.stringify(managedSpec)===JSON.stringify(taskSpec)&&JSON.stringify(managedSnapshot())===JSON.stringify(incoming);
        managedAccess(readOnly);if(same)return;
        const active=document.activeElement,selection=active?.id==='answer'&&typeof active.selectionStart==='number'?[active.selectionStart,active.selectionEnd]:null;
        managedApplying=true;
        try{
          managedSpec=JSON.parse(JSON.stringify(taskSpec));
          const sourceUnit=managedUnits.find(unit=>unit.id===managedSpec.unitId),task=sourceUnit?.tasks.find(item=>item.id===managedSpec.contentId);
          if(!task)throw Error('MANAGED_TASK_UNKNOWN');
          const unit={...sourceUnit,tasks:[task]};units=[unit];unitMap=new Map([[unit.id,unit]]);taskMap=new Map([[task.id,task]]);
          state={version:1,last:incoming.route,tasks:{[task.id]:JSON.parse(JSON.stringify(incoming.task))}};
          history.replaceState(null,'',incoming.route);managedReady=true;renderTask(unit,task);
          if(selection&&!readOnly){const field=main.querySelector('#answer');field?.focus({preventScroll:true});field?.setSelectionRange?.(...selection);}
        }finally{managedApplying=false;managedAccess(readOnly);}
      }
    });
  }
  function parseRoute(hash) {
    const s=String(hash || '').slice(0,250),m=s.match(/^#(?:unit|module)\/(\d+)(?:\/task\/([^/]+))?$/);
    if(!m)return null;try{return {unit:Number(m[1]),task:m[2]?decodeURIComponent(m[2]):null};}catch(_){return null;}
  }
  function route() {
    if(managed){
      if(!managedReady)return;
      if(location.hash!==managedRoute())history.replaceState(null,'',managedRoute());
      if(managedReadonly||managedApplying)return;
      const unit=unitMap.get(managedSpec.unitId),task=taskMap.get(managedSpec.contentId);renderTask(unit,task);return;
    }
    resetPending=false;
    const arriving=parseRoute(location.hash);
    if(state.activeCheck&&(location.hash==='#book'||arriving&&!arriving.task)){const checked=taskMap.get(state.activeCheck);if(checked&&!getProgress(checked).status)getProgress(checked).helped=true;delete state.activeCheck;save();}
    if(location.hash==='#progress'){renderProgress();return;}
    if(location.hash==='#book'){renderBook();return;}
    const parsed=parseRoute(location.hash),unit=parsed&&unitMap.get(parsed.unit);
    if(!unit){renderHome();return;}
    state.last=location.hash;save();
    const task=parsed.task&&unit.tasks.find(t=>t.id===parsed.task);
    if(task){if(task.role==='check'&&!getProgress(task).status){state.activeCheck=task.id;save();}else if(task.role!=='check'&&state.activeCheck){const checked=taskMap.get(state.activeCheck);if(checked&&!getProgress(checked).status)getProgress(checked).helped=true;delete state.activeCheck;save();}renderTask(unit,task);}else renderUnit(unit);
    main.focus({preventScroll:true});window.scrollTo?.(0,0);
  }
  async function start() {
    try{
      const files=['A','B','C','D'].map(name=>`textbook-data/units-${name}.json`).concat('textbook-data/supplement-lcm-multi.json');
      const groups=await Promise.all(files.map(async name=>{const r=await fetch(name,{cache:'no-cache'});if(!r.ok)throw new Error('load');return r.json();}));
      const originals=groups.slice(0,4).flat().sort((a,b)=>a.id-b.id);
      if(originals.length!==24||originals.some((u,i)=>u.id!==i||!Array.isArray(u.tasks)||!u.tasks.length||!Array.isArray(u.rules)))throw new Error('data');
      // Authored practice is validated separately; it never becomes a textbook
      // point or weakens the original 24-unit/source-number contract.
      const supplements=groups[4],supplement=Array.isArray(supplements)&&supplements[0];
      if(!Array.isArray(supplements)||supplements.length!==1||!isSupplement(supplement)||supplement.relatedPoint!==8||!Array.isArray(supplement.rules)||!supplement.rules.length||!Array.isArray(supplement.pitfalls)||!Array.isArray(supplement.tasks)||supplement.tasks.length!==44)throw new Error('supplement');
      for(const task of supplement.tasks){
        if(!/^v6-author-lcm-(example|practice|check)-[0-9]{2}-(chain|factors)$/.test(task.id)||task.source?.kind!=='author'||typeof task.source.label!=='string'||!task.source.label.trim()||task.source.relatedPoint!==8||Object.hasOwn(task.source,'number')||Object.hasOwn(task.source,'page')||!Object.hasOwn(supplementStages,task.stage)||!Object.hasOwn(methodLabels,task.method)||task.role!==(task.stage==='check'?'check':'learn')||typeof task.groupId!=='string'||!Array.isArray(task.numbers)||task.numbers.length<3||task.numbers.length>5||task.numbers.some(number=>!Number.isSafeInteger(number)||number<1))throw new Error('author task');
      }
      units=originals.concat(supplements);
      units.forEach(u=>{unitMap.set(u.id,u);u.tasks.forEach(t=>{if(taskMap.has(t.id)||!t.source||!Array.isArray(t.steps)||!t.steps.length||!Array.isArray(t.solution))throw new Error('task');taskMap.set(t.id,t);});});
      if(managed)initManaged();else{loadState();route();}window.addEventListener('hashchange',route);
      window.VilenkinTextbook={key:KEY,units,math:M,ready:true};
    }catch(_){const epoch=++renderEpoch,hash=location.hash;main.innerHTML='<section class="card error-card"><h1>Не удалось открыть задания</h1><p>Проверь соединение и попробуй ещё раз. Сохранённые ответы останутся в этом браузере.</p><button type="button" id="retry-load">Открыть снова</button> <a href="textbook.pdf">Открыть учебник</a></section>';main.querySelector('#retry-load').addEventListener('click',()=>{if(viewIsCurrent(epoch,hash))location.reload();});guardLinks(epoch,hash);}
  }
  start();
})();
