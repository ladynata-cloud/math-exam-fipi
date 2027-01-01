(function(){'use strict';const C=window.COURSE_CONFIG,U=C.unit,P=C.topicProof||C.proof,T=GeoTasks,E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const demo=new URLSearchParams(location.search).get('demo')==='1';
function presentation(){
 const work=GeoStore.fresh();
 return {get:()=>work,put:(_,value)=>value,checkpoint:()=>{},export:()=>({version:1,units:{}})};
}
const notice=document.getElementById('storage-notice'),store=demo&&!C.areaCards&&!C.simCards?presentation():GeoStore.open(C.catalog.map(x=>x.id),m=>{notice.hidden=false;notice.textContent=m;},U.id),root=document.getElementById('lesson'),labels=['Понять','Исследовать','Доказать','Решить с опорой','Самостоятельно','Своими словами'],sequence=[1,0,2,3,4,5];let state=store.get(U.id),lab=null,timer=null,pending=null,showHint=false;
function save(event){state=store.put(U.id,state,event)||state;if(state._conflict)setTimeout(render,0);}function defer(){store.checkpoint(U.id,state);clearTimeout(timer);timer=setTimeout(()=>save(),200);}window.addEventListener('pagehide',()=>{clearTimeout(timer);save();});
function task(){return state.practiceVersion===1&&window.GeoPractice?.supports(U.id)?GeoPractice.task(U.id,state.seed):T.task(U.calc,state.seed);}function shuffle(a,s=state.seed){return a.map((v,i)=>({v,key:Math.sin((i+1)*19.17+s*2.39)})).sort((a,b)=>a.key-b.key).map(x=>x.v);}
function nav(){document.querySelector('.stage-nav').innerHTML=sequence.map((i,pos)=>'<button data-stage="'+i+'" class="'+(i===state.stage?'on':'')+'"'+(i===state.stage?' aria-current="step"':'')+'>'+String(pos+1).padStart(2,'0')+' '+labels[i]+'</button>').join('');}
function footer(){const pos=sequence.indexOf(state.stage);return '<div class="stage-footer">'+(pos>0?'<button data-action="prev">← '+labels[sequence[pos-1]]+'</button>':'<a href="../index.html">Все темы</a>')+(pos<5?'<button class="primary" data-action="next">'+labels[sequence[pos+1]]+' →</button>':'<button class="primary" data-action="finish">Завершить занятие</button>')+'</div>';}
function proofFigure(step=state.proofDone.length){return areaProof?areaProof.figure(step):hasMidlineDiagram?midlineDiagram(true,step):window.GeoProofDiagrams?.figure(P.id,step)||'';}
function taskFigure(t,step=0){return hasMidlineDiagram?midlineDiagram(false,0,true):window.GeoTaskDiagrams?.figure(U,t,{step})||'';}
function retainedUI(){let h='';if(state.retainedProof)h+='<details class="retained-work"><summary>Сохранённая работа прежнего разбора</summary><p>'+E(C.proof.title)+': '+E(C.proof.given)+'</p><ol>'+C.proof.steps.filter(x=>state.retainedProof.done.includes(x.id)).map(x=>'<li>'+E(x.text)+' — '+E(x.reason)+'</li>').join('')+'</ol><p class="report-note">'+E(state.retainedProof.written)+'</p></details>';if(state.recoveries.length)h+='<details class="retained-work"><summary>Сохранённые варианты из другой вкладки</summary>'+state.recoveries.map(v=>'<article><p>'+E(v.reason)+'</p><p>Ответ: '+E(v.draft||'не введён')+'</p><p class="report-note">'+E(v.written||v.observation||v.research?.observation||'Чертёж сохранён в файле прогресса.')+'</p></article>').join('')+'<button data-action="download">Скачать все сохранённые варианты</button></details>';return h;}
const hasMidlineDiagram=U.id==='midline'&&!!window.MathExamMidlineDiagram;
const areaProof=P.id==='area-triangle'&&window.MathExamAreaProof;
if(hasMidlineDiagram)window.MathExamMidlineDiagram.preparePage();
function midlineDiagram(proof=false,step=state.proofDone.length,computing=false){
 return hasMidlineDiagram?
  window.MathExamMidlineDiagram.figure({proof:proof?U.proof:'',step,computing}):'';
}
function proofUI(){const done=new Set(state.proofDone),remaining=P.steps.filter(s=>!done.has(s.id));const history='<ol class="proof-list">'+P.steps.filter(s=>done.has(s.id)).map(s=>'<li><strong>'+E(s.text)+'</strong><small>'+E(s.reason)+'</small></li>').join('')+'</ol>';let h='<p class="step-label">Доказательство · '+done.size+' / '+P.steps.length+'</p><h2>'+E(P.title)+'</h2><div class="callout proof-condition"><p><strong>Дано.</strong> '+E(P.given)+'</p><p><strong>Цель.</strong> '+E(P.goal)+'</p></div>'+proofFigure();
if(!areaProof)h+=history;
if(!remaining.length)h+='<div class="callout"><strong>Цепочка собрана с опорой.</strong><p>Закрой карточки и попробуй восстановить рассуждение в разделе «Своими словами». Самостоятельное доказательство проверяет учитель.</p></div><button data-action="proof-reset">Собрать ещё раз</button>';
else{h+='<p class="proof-prompt">Выбери следующий довод.</p><div class="proof-options">';const options=[...remaining.slice(0,3),{text:remaining[0].wrongReasons[state.seed%remaining[0].wrongReasons.length]}];
for(const s of shuffle(options,state.seed+state.proofDone.length))h+='<button '+(s.id?'data-proof="'+s.id+'"':'data-action="proof-trap"')+'>'+E(s.text)+'</button>';
h+='</div><div id="reason"></div><p id="proof-feedback" class="feedback" role="status"></p>';}
if(areaProof&&done.size)h+='<details class="area-proof-history"'+(remaining.length?'':' open')+'><summary>Ход доказательства</summary>'+history+'</details>';
h+='<details><summary>Свободное поле для чертежа к доказательству</summary><p>Добавляй точки и линии. Имена точек на этом поле задаются автоматически: в записи можно явно указать соответствие своим обозначениям. Чертёж не проверяет логическое доказательство.</p><div id="proof-board"></div></details>';return h;}
document.body.classList.add('thematic-lesson');
function render(){clearTimeout(timer);if(lab)lab.destroy();lab=null;pending=null;showHint=false;document.body.classList.toggle('construction-active',state.stage===1);root.dataset.lessonStage=state.stage;nav();
const strip=document.querySelector('.stage-nav'),current=strip?.querySelector('[aria-current="step"]');
if(current&&strip.scrollWidth>strip.clientWidth){
 const target=current.getBoundingClientRect(),bounds=strip.getBoundingClientRect();
 if(target.left<bounds.left||target.right>bounds.right)strip.scrollLeft+=target.left-bounds.left-(bounds.width-target.width)/2;
}
let h='<p class="step-label">'+String(sequence.indexOf(state.stage)+1).padStart(2,'0')+' / '+labels.length+'</p>';
if(state.stage===0&&hasMidlineDiagram){
 h+='<h2>Сначала посмотри на рисунок</h2>'+midlineDiagram()+'<p>Точки M и N — середины сторон CA и CB. Предположи, как длина MN связана с длиной AB.</p><button class="primary" data-action="next">Проверить на модели</button><details><summary>Открыть формулировку</summary><p class="law">'+E(U.idea)+'</p></details>';
}
else if(state.stage===0){h+='<h2>Объясним наблюдение</h2>'+GeoInvestigations.svg(GeoInvestigations.model(U.id,state.research?.values||GeoInvestigations.defaults(U.id)),U.title)+'<p class="law">'+E(U.idea)+'</p><div class="callout"><strong>Связь с тем, что уже известно</strong><p>'+E(U.bridge)+'</p></div><h3>Найди слабое место в утверждении</h3><p>«'+E(U.trap)+'»</p><label>Какое условие пропущено? Придумай пример или контрпример.<textarea id="diagnosis" placeholder="Например: это сработает только если…"></textarea></label><button data-action="diagnosis">Сравнить с объяснением</button><div id="diagnosis-feedback" role="status"></div><div id="extra-model"></div>';}
if(state.stage===1){h+='<div id="topic-investigation"></div><details class="manual-research"><summary>Свободные построения и прежний чертёж</summary><p>'+E(C.investigation)+'</p><div id="geo-board"></div><label>Прежние записи к свободному построению<textarea id="legacy-observation">'+E(state.observation)+'</textarea></label><p class="muted">Это дополнительное поле: оно сохраняет старую работу и не заменяет исследование темы выше.</p><div id="extra-model"></div></details>';}
if(state.stage===2)h=proofUI();
if(state.stage===3){const t=task(),i=state.taskStep;h+='<h2>Решение с опорой</h2><p class="task-question">'+E(t.question)+'</p>'+taskFigure(t,state.stage===3?state.taskStep:0)+'<ol class="proof-list guided-history">'+t.steps.slice(0,i).map(s=>'<li><strong>'+E(s.question)+' '+E(T.format(s.answer))+'</strong><small>'+E(s.reason)+'</small></li>').join('')+'</ol>';if(i<t.steps.length)h+='<div class="callout guided-step"><p><strong>Шаг '+(i+1)+' из '+t.steps.length+'.</strong> '+E(t.steps[i].question)+'</p></div>'+answerUI('guided',t.steps[i].answer)+'<button data-action="hint">Показать смысл шага</button><div id="hint-box"></div>';else h+='<div class="callout"><strong>Разбор завершён.</strong><p>Ответ: '+E(T.format(t.answer))+'. Теперь попробуй новый вариант без подсказок.</p></div><button data-action="independent-start" class="primary">Перейти к новому варианту</button>';}
if(state.stage===4){const t=task();h+='<h2>Проверим самостоятельность</h2><details class="score-note"><summary>Как учитывается ответ?</summary><p class="muted">Учитывается первый верный ответ на новое условие без подсказок. Один ответ не подтверждает освоение всей темы.</p></details>'+(state.repeatedTask?'<p class="callout"><strong>Знакомое условие.</strong> Ты уже открывал(а) эту задачу. Повтори её для тренировки; новый самостоятельный успех за неё не добавляется.</p>':'')+'<p class="task-question">'+E(t.question)+'</p>'+taskFigure(t,state.stage===3?state.taskStep:0)+answerUI('independent',t.answer)+'<div class="row"><button data-action="show-solution">Нужен разбор</button><button data-action="new-task">Другой вариант</button></div><div id="hint-box"></div><p class="muted">Успешных самостоятельных вариантов в этом узле: '+state.independent+'.</p>';}
if(state.stage===5)h+='<h2>Теперь объясни сам</h2><p><strong>Задача для письменного доказательства:</strong> '+E(P.given)+' '+E(P.goal)+'</p>'+proofFigure(0)+'<label>Моё доказательство<textarea id="written" rows="10" placeholder="Дано… Нужно доказать… Проведём… Это полезно, потому что… По… получаем… Следовательно…">'+E(state.written)+'</textarea></label><div class="rubric"><label><input type="checkbox"> Я отделил(а) условие от того, что нужно доказать.</label><label><input type="checkbox"> Объяснил(а) назначение дополнительного построения, если использовал(а) его.</label><label><input type="checkbox"> У каждого перехода есть основание; нет ссылки «видно на рисунке».</label><label><input type="checkbox"> Проверил(а) особые случаи и не использовал(а) вывод в качестве предпосылки.</label></div><p class="muted">Эти отметки — самопроверка. Система сохраняет текст для учителя и не выдаёт его за автоматически проверенное доказательство.</p><button data-action="download">Скачать работу и прогресс</button>';
root.innerHTML=h+footer()+retainedUI();
document.body.dataset.atlasStage=String(state.stage);
const history=root.querySelector('.guided-history');
if(history?.children.length){
 const recap=document.createElement('details');
 recap.innerHTML='<summary>Предыдущие шаги</summary>';
 history.before(recap);recap.append(history);
}
if(state.stage===4&&!C.areaCards&&!C.simCards){
 const challenge=document.createElement('details');
 challenge.className='transfer-question';
 challenge.innerHTML='<summary>Найди ошибку в рассуждении</summary><p>«'+E(U.trap)+'»</p><p>Приведи контрпример или назови пропущенное условие.</p><details><summary>Сверить объяснение</summary><p>'+E(U.idea)+'</p><p>'+E(U.bridge)+'</p></details>';
 challenge.querySelector('details').addEventListener('toggle',e=>{
   if(e.target.open&&!state.checked){state.assisted=true;save('transfer_hint');}
 });
 root.querySelector('.stage-footer').before(challenge);
}
if(demo)root.querySelectorAll('[data-action="download"]').forEach(el=>el.hidden=true);
if(state.stage===0&&document.getElementById('extra-model')){GeoExperiments.mount(document.getElementById('extra-model'),C.experiment);}
if(state.stage===1){GeoInvestigations.mount(document.getElementById('topic-investigation'),U.id,state.research,v=>{state.research=v;defer();});lab=GeoLab.mount(document.getElementById('geo-board'),{figure:U.figure,goal:U.goal},ev=>{state.moved=ev.moved||state.moved;state.drawing=JSON.parse(ev.board.snapshot());state.construction=ev.board.goal(U.goal).ok;if(ev.type==='reset')state.moved=false;defer();});if(state.drawing){lab.board.points=state.drawing.points;lab.board.objects=state.drawing.objects;lab.board.update();lab.redraw();}GeoExperiments.mount(document.getElementById('extra-model'),C.experiment);}
if(state.stage===2){const el=document.getElementById('proof-board');GeoLab.mount(el,{figure:'triangle',goal:'explore'},()=>{});}
if(state.stage===3||state.stage===4){const a=document.getElementById('answer');if(a)a.value=state.draft;}
root.querySelector('h2')?.setAttribute('tabindex','-1');}
const formats={
 boolean:'Выбери ответ',rational:'Число или дробь, например 3/4',coords:'Координаты через ;',
 radical:'Корень можно записать как √5 или sqrt(5)',pi:'Используй π или pi',text:'Ответ словами или буквами'
};
function answerUI(mode,expected){
 const format=T.answerFormat(expected);
 const controls=format==='boolean'?
  '<input type="hidden" id="answer"><div class="binary-answer"><button value="да" type="submit">Да</button><button value="нет" type="submit">Нет</button></div>':
  '<label for="answer">Твой ответ</label><div class="answer-row"><input id="answer" maxlength="300" autocomplete="off" spellcheck="false" aria-describedby="format-help"><button class="primary" type="submit">Проверить</button></div>';
 return '<form id="answer-form" data-mode="'+mode+'">'+controls+'</form><p class="muted" id="format-help">'+formats[format]+'</p><p id="answer-feedback" class="feedback" role="status"></p>';
}
function stage(n){if(n===4&&state.currentTaskKey!==T.fingerprint(task()))newTask(false);if(n===3){rememberTask();if(state.currentTaskKey===T.fingerprint(task()))state.assisted=true;}state.stage=n;save('step');render();root.querySelector('h2')?.focus({preventScroll:true});}
function rememberTask(){const key=T.fingerprint(task());if(!state.seenTasks.includes(key))state.seenTasks.push(key);return key;}
function openIndependentTask(){const key=T.fingerprint(task());state.repeatedTask=state.seenTasks.includes(key);rememberTask();state.currentTaskKey=key;}
function newTask(redraw=true){state.seed++;state.practiceVersion=1;state.errors=0;state.taskStep=0;state.draft='';state.assisted=false;state.checked=false;openIndependentTask();save('task_start');if(redraw)render();}
function finish(){save('finish');const researchDone=!!state.research?.opened&&state.research.changed&&state.research.observation.trim().length>=10,done=state.guided&&state.proof&&researchDone;state.complete=state.complete||done;save();const f=document.createElement('div');f.className='fin';f.innerHTML='<div class="fin-inner"><div class="result-icon">◇</div><p class="eyebrow">Итог занятия</p><h1>'+(done?'Маршрут с опорой пройден':'Ты продвинулся в теме')+'</h1><p class="law">'+E(U.idea)+'</p><div class="summary-grid"><div><strong>Построение и наблюдение</strong><p>'+(researchDone?'Выполнены':'Можно вернуться и продолжить')+'</p></div><div><strong>Доказательство с опорой</strong><p>'+(state.proof?'Цепочка собрана':'Ещё не закончено')+'</p></div><div><strong>Самостоятельная задача</strong><p>'+state.independent+' успешных первых попыток</p></div><div><strong>Письменное доказательство</strong><p>'+(state.written.trim()?'Сохранено для проверки учителем':'Можно дописать в своём темпе')+'</p></div></div><p id="success" role="status">Результат занятия записан. '+(notice.hidden?'':'Проверь предупреждение о сохранении и скачай файл.')+'</p><p>Вернись к задаче без карточек через день, затем через неделю. Поменяй расположение фигуры и объясни, почему рассуждение сохраняется.</p>'+(state.complete&&!demo?'<p><a href="https://mathexam.space/geometry-memory/?track=r">Повторить пройденные темы по памяти</a></p>':'')+'<!--written-continuation--><div class="row"><button class="primary" data-close>Вернуться к работе</button><button data-export>Скачать прогресс</button><a class="button" href="../index.html">Карта курса</a></div></div>';document.body.appendChild(f);f.querySelector('[data-close]').onclick=()=>f.remove();if(demo){f.querySelector('[data-export]').hidden=true;f.querySelector('#success').textContent='Показ без сохранения.';}f.querySelector('[data-export]').onclick=()=>GeoStore.download(store.export(),'geometry-progress.json');f.querySelector('[data-close]').focus();}
document.querySelector('.stage-nav').addEventListener('click',e=>{const b=e.target.closest('[data-stage]');if(b)stage(+b.dataset.stage);});
root.addEventListener('input',e=>{if(e.target.id==='legacy-observation')state.observation=e.target.value;if(e.target.id==='written')state.written=e.target.value;if(e.target.id==='answer')state.draft=e.target.value;defer();});
root.addEventListener('submit',e=>{
 if(e.target.id!=='answer-form')return;e.preventDefault();const t=task(),mode=e.target.dataset.mode,feedback=document.getElementById('answer-feedback'),a=e.submitter?.value||document.getElementById('answer').value.trim(),expected=mode==='guided'?t.steps[state.taskStep]?.answer:t.answer;if(expected===undefined)return;
 const result=T.check(a,expected);if(!['correct','wrong'].includes(result.status)){feedback.className='feedback';feedback.textContent=result.message||'Проверь запись ответа.';return;}
 const ok=result.status==='correct';
 if(mode==='guided'){
  if(ok){state.taskStep++;state.draft='';state.errors=0;if(state.taskStep===t.steps.length)state.guided=true;save('solved');render();}
  else{state.errors++;feedback.className='feedback error';feedback.textContent='Проверь смысл шага: '+t.steps[state.taskStep].reason+(state.errors>=2?' Можно открыть пошаговую помощь кнопкой ниже.':'');save('attempt');}
 }else{
  const first=!state.checked;state.checked=true;if(first)state.attempts++;
  if(ok){if(first&&!state.assisted&&!state.repeatedTask)state.independent++;feedback.className='feedback good';feedback.textContent=state.repeatedTask?'Верно. Это знакомое условие: повторение не добавляет новый самостоятельный успех.':first&&!state.assisted?'Верно с первой попытки без подсказки. Этот вариант учтён как самостоятельный.':'Верно. Этот вариант решён с помощью или после исправления; для самостоятельной проверки возьми другой.';save('solved');}
  else{state.assisted=true;state.errors++;feedback.className='feedback error';feedback.textContent='Пока ответ не совпал. '+(independentPracticeFeedback(U.calc,t,result.value??a)||U.bridge)+(state.errors>=2?' Открой «Нужен разбор»: шаги помогут найти причину ошибки.':'');save('attempt');}
 }
});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.proof){const s=P.steps.find(s=>s.id===b.dataset.proof),done=new Set(state.proofDone),f=document.getElementById('proof-feedback');if(!s.depends.every(x=>done.has(x))){pending=null;document.getElementById('reason').replaceChildren();f.textContent='Этот вывод появится позже. Сначала установи факт, на который он опирается.';f.className='feedback error';save('proof_order_error');return;}pending=s;if(areaProof)areaProof.preview(root,s.id);const candidates=shuffle([{text:s.reason,ok:true},...s.wrongReasons.map(text=>({text,ok:false}))],state.seed+state.proofDone.length);document.getElementById('reason').innerHTML='<div class="reason-panel">'+(areaProof?'':proofFigure(P.steps.indexOf(s)+1))+'<strong>'+E(s.text)+'</strong><label>Какое основание разрешает этот переход?<select id="reason-choice"><option value="">Выбери основание</option>'+candidates.map((r,i)=>'<option value="'+(r.ok?'yes':'no'+i)+'">'+E(r.text)+'</option>').join('')+'</select></label><button data-action="reason-check" class="primary">Обосновать переход</button></div>';return;}
const a=b.dataset.action;
if(a==='next')stage(sequence[Math.min(5,sequence.indexOf(state.stage)+1)]);if(a==='prev')stage(sequence[Math.max(0,sequence.indexOf(state.stage)-1)]);
if(a==='diagnosis'){const text=document.getElementById('diagnosis').value.trim();document.getElementById('diagnosis-feedback').innerHTML='<div class="callout"><p>'+E(U.bridge)+'</p><p>'+E(U.idea)+'</p><small>'+(text?'Сравни свою формулировку: указаны ли нужные условия?':'Попробуй теперь сформулировать исправление своими словами.')+'</small></div>';save('diagnosis');}
if(a==='proof-trap'){pending=null;document.getElementById('reason').replaceChildren();document.getElementById('proof-feedback').textContent='Проверь это утверждение на другом примере. Один чертёж не доказывает общее правило. Вернись к данным задачи.';save('proof_trap');}
if(a==='reason-check'&&pending){const v=document.getElementById('reason-choice').value,f=document.getElementById('proof-feedback');if(v==='yes'){state.proofDone.push(pending.id);state.proof=state.proofDone.length===P.steps.length;save('proof_step');render();}else{f.className='feedback error';f.textContent=v?'Проверь, выполняются ли условия выбранного правила. Какой факт из условия или предыдущего шага обосновывает этот переход?':'Выбери основание перехода.';save('proof_reason_error');}}
if(a==='proof-reset'){state.proofDone=[];state.proof=false;save();render();}
if(a==='hint'){state.hints++;state.assisted=true;const s=task().steps[state.taskStep];document.getElementById('hint-box').innerHTML='<div class="callout">'+E(s.reason)+'</div>';save('hint');}
if(a==='show-solution'){state.hints++;state.assisted=true;document.getElementById('hint-box').innerHTML='<ol class="proof-list">'+task().steps.map(s=>'<li><strong>'+E(s.question)+' '+E(T.format(s.answer))+'</strong><small>'+E(s.reason)+'</small></li>').join('')+'</ol>';save('hint');}
if(a==='independent-start'){newTask(false);stage(4);}if(a==='new-task')newTask();if(a==='finish')finish();if(a==='download'){save();GeoStore.download(store.export(),'geometry-progress.json');}
});
const mobile=document.querySelector('.atlas-strip');
if(mobile){
 mobile.querySelector('button').onclick=()=>{
  const expanded=document.body.classList.toggle('atlas-tools');
  mobile.querySelector('button').setAttribute('aria-expanded',String(expanded));
 };
 if(demo){
  mobile.querySelector('.show-class').textContent='В свой урок';
  mobile.querySelector('.show-class').href=U.id+'.html';
  document.getElementById('export-progress').hidden=true;
 }
}
document.getElementById('export-progress').onclick=()=>{save();GeoStore.download(store.export(),'geometry-progress.json');};
if(C.topicProof&&state.proofId!==P.id){
 if(state.proofDone.length||state.written.trim())state.retainedProof=state.retainedProof||{id:C.proof.id,done:state.proofDone.slice(),written:state.written};
 state.proofDone=[];state.proof=false;if(state.retainedProof)state.written='';
}
state.proofId=P.id;
if(state.currentTaskKey&&state.currentTaskKey!==T.fingerprint(task())){
 if(state.draft)state.recoveries.push({at:Date.now(),reason:'Ответ к предыдущему условию',draft:state.draft,seed:state.seed,stage:state.stage});
 state.draft='';state.checked=false;state.assisted=false;state.errors=0;state.taskStep=0;
}
// Restore only steps from this proof; corrupt/obsolete state cannot skip its prerequisites.
state.proofDone=state.proofDone.filter((id,i)=>P.steps[i]?.id===id);state.proof=state.proofDone.length===P.steps.length;state.taskStep=Math.min(state.taskStep,task().steps.length);if(state.stage===3)rememberTask();if(state.stage===4&&state.currentTaskKey!==T.fingerprint(task()))openIndependentTask();save('start');render();
})();
