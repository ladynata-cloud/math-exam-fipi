(function(){'use strict';const C=window.COURSE_CONFIG,U=C.unit,P=C.proof,T=GeoTasks,E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notice=document.getElementById('storage-notice'),store=GeoStore.open(C.catalog.map(x=>x.id),m=>{notice.hidden=false;notice.textContent=m;}),root=document.getElementById('lesson'),labels=['Понять','Исследовать','Доказать','Решить с опорой','Самостоятельно','Своими словами'];let state=store.get(U.id),lab=null,timer=null,pending=null,showHint=false;
if (new URLSearchParams(location.search).get('term') === '1') {
  const returnLink = document.createElement('a');
  returnLink.href = '../semester/index.html#grade-' + U.grade;
  returnLink.textContent = 'К полугодию · ' + U.grade + ' класс';
  document.querySelector('.toplinks').prepend(returnLink);
}
function save(event){store.put(U.id,state,event);}function defer(){clearTimeout(timer);timer=setTimeout(()=>save(),200);}window.addEventListener('pagehide',()=>{clearTimeout(timer);save();});
// Retain old conditions and drafts, even if a pupil last left the task
// to read theory. Only a new attempt uses the revised generator.
const active=state.currentTaskKey||state.draft||state.guidedDraft||state.checked||state.taskStep||
 state.assisted||state.stage===3||state.stage===4||state.seenTasks.length;
if(state.practiceEdition!==2&&!active){
 state.practiceEdition=2;
 state.seed=T.initialSeed(U.id,state.seed);
 state.attemptSchema=2;
}
function task(){return T.task(U.calc,state.seed,state.practiceEdition!==2);}
// Shared, local assets run in order. Resolve against this script so that a
// mirrored site under a path (or file://) works without a network dependency.
const diagramBase=new URL('../../geometry-course/assets/',document.currentScript?.src||document.baseURI);
for(const file of ['proof-diagrams.js','task-diagrams.js','atlas-practice-diagrams.js']){
 const script=document.createElement('script');
 script.async=false;
 script.src=new URL(file,diagramBase).href;
 if(file==='atlas-practice-diagrams.js')script.onload=()=>{
  // The learner may already have switched tasks or started typing.
  const slot=root.querySelector('[data-pending-figure]');
  if(slot&&window.AtlasPracticeDiagrams)slot.outerHTML=practiceFigure(task());
 };
 document.head.appendChild(script);
}
function practiceFigure(t){
 if(t.meta?.topicSvg)return t.meta.topicSvg;
 if(hasMidlineDiagram)return midlineDiagram(false,0,true);
 const step=state.stage===3?state.taskStep:
  state.solved||state.fullSolution?t.steps.length:state.helpExplained.includes(0)?1:0;
 return window.AtlasPracticeDiagrams?.figure(U,t,step)??'<div data-pending-figure></div>';
}
function shuffle(a,s=state.seed){return a.map((v,i)=>({v,key:Math.sin((i+1)*19.17+s*2.39)})).sort((a,b)=>a.key-b.key).map(x=>x.v);}
function nav(){document.querySelector('.stage-nav').innerHTML=labels.map((l,i)=>'<button data-stage="'+i+'" class="'+(i===state.stage?'on':'')+'"'+(i===state.stage?' aria-current="step"':'')+'>'+String(i+1).padStart(2,'0')+' '+l+'</button>').join('');}
function footer(){return '<div class="stage-footer">'+(state.stage?'<button data-action="prev">← '+labels[state.stage-1]+'</button>':'<a href="../index.html">Все темы</a>')+(state.stage<5?'<button class="primary" data-action="next">'+labels[state.stage+1]+' →</button>':'<button class="primary" data-action="finish">Завершить занятие</button>')+'</div>';}
const hasMidlineDiagram=U.id==='pogorelov-base-8-58'&&!!window.MathExamMidlineDiagram;
if(hasMidlineDiagram)window.MathExamMidlineDiagram.preparePage();
function midlineDiagram(proof=false,step=state.proofDone.length,computing=false){
 if(proof&&U.topicQuestion&&window.PogorelovTopicLabs)return window.PogorelovTopicLabs.proofFigure(U.points[0]);
 return hasMidlineDiagram?
  window.MathExamMidlineDiagram.figure({proof:proof?U.proof:'',step,computing}):'';
}
const topicNumber=U.topicQuestion?U.points[0]:null;
function topicLab(){
 const spec={figure:U.figure,goal:U.goal};
 if(topicNumber&&window.PogorelovTopicLabs){
  spec.scene=window.PogorelovTopicLabs.scene(topicNumber);
  spec.measure=board=>window.PogorelovTopicLabs.measure(topicNumber,board);
  spec.paint=(board,ctx)=>window.PogorelovTopicLabs.paint(topicNumber,board,ctx);
 }
 return spec;
}
const areaProof=P.id==='area-triangle' && window.MathExamAreaProof;
function proofUI(){const done=new Set(state.proofDone),remaining=P.steps.filter(s=>!done.has(s.id));let h='<p class="step-label">Доказательство · '+done.size+' / '+P.steps.length+'</p><h2>'+E(P.title)+'</h2><div class="callout"><p><strong>Дано.</strong> '+E(P.given)+'</p><p><strong>Цель.</strong> '+E(P.goal)+'</p></div>'+(areaProof?areaProof.figure(done.size):midlineDiagram(true)+((hasMidlineDiagram||U.topicQuestion)?(remaining.length?'<p>Сверь обозначения на чертеже и выбери следующий довод.</p>':''):'<p class="muted">Это отдельная задача со своими обозначениями. Сначала набросай её чертёж на бумаге или на свободном поле ниже. Затем собери обоснование. Не используй требуемый результат как известный факт.</p>'));const history='<ol class="proof-list">'+P.steps.filter(s=>done.has(s.id)).map(s=>'<li><strong>'+E(s.text)+'</strong><small>'+E(s.reason)+'</small></li>').join('')+'</ol>';
if(!areaProof)h+=history;
if(!remaining.length)h+='<div class="callout"><strong>Цепочка собрана с опорой.</strong><p>Закрой карточки и попробуй восстановить рассуждение в разделе «Своими словами». Самостоятельное доказательство проверяет учитель.</p></div><button data-action="proof-reset">Собрать ещё раз</button>';
else{h+='<p>Какой переход сейчас можно обосновать?</p><div class="proof-options">';for(const s of shuffle(remaining.slice(0,3)))h+='<button data-proof="'+s.id+'">'+E(s.text)+'</button>';h+='<button class="trap" data-action="proof-trap">Это верно, потому что на рисунке выглядит именно так.</button></div><div id="reason"></div><p id="proof-feedback" class="feedback" role="status"></p>';}
const angleCases=document.getElementById('inscribed-angle-cases');
if(angleCases)h+=angleCases.innerHTML;
if(areaProof&&done.size)h+='<details class="area-proof-history"'+(remaining.length?'':' open')+'><summary>Ход доказательства</summary>'+history+'</details>';
h+='<details><summary>Свободное поле для чертежа к доказательству</summary><p>Добавляй точки и линии. Имена точек на этом поле задаются автоматически: в записи можно явно указать соответствие своим обозначениям. Чертёж не проверяет логическое доказательство.</p><div id="proof-board"></div></details>';return h;}
const resultText={
 first:'Верно с первой попытки без подсказки. Этот вариант учтён один раз.',
 corrected:'Верно! Ты исправил(а) ответ самостоятельно, без подсказки. Этот результат учтён отдельно.',
 helped:'Верно после обращения к помощи. Для проверки без помощи возьми новый вариант.',
 repeated:'Верно. Это знакомое условие: повторение не добавляет новый самостоятельный успех.',
 legacy:'Верно. Для прежней попытки подробности помощи не установлены. Новый вариант позволит проверить самостоятельность.'
};
function checkMode(){return state.stage===3?'guided':'independent';}
function currentCheck(){
 if(!state.lastCheck||state.lastCheckMode!==checkMode())return '';
 const guided=state.stage===3,draft=(guided?state.guidedDraft:state.draft).trim();
 if(!draft)return '';
 if(state.lastCheck==='wrong'){
  if(guided&&state.guidedErrorStep!==state.taskStep)return '';
  return draft===state.lastWrong?'wrong':'';
 }
 // Old saves may contain a later, ungraded draft beside a previous success.
 return !guided&&state.solved&&T.checkTask(task(),draft).status==='correct'?'correct':'';
}
function editAnswer(value,invalid=false){
 const field=state.stage===3?'guidedDraft':'draft';
 const changed=state[field].trim()!==value.trim();
 state[field]=value;
 if((changed||invalid)&&state.lastCheckMode===checkMode()){
  // Keep the earned result, assistance and archived explanation. Only the
  // verdict and the link from this field to a specific answer are obsolete.
  state.lastCheck='';state.lastCheckMode='';state.lastWrong='';state.errorAdviceAnswer='';
  refreshAnswer();
 }else if(changed){
  const feedback=document.getElementById('answer-feedback');
  feedback.className='feedback';feedback.textContent='';
 }
}
function answerFeedback(){return currentCheck()==='wrong'?'Пока не совпало. Можно исправить ответ самостоятельно или по желанию открыть помощь.':state.stage===4&&currentCheck()==='correct'?(resultText[state.result]||'Верно.') : '';}
function adviceUI(){return (currentCheck()==='wrong'?'<div class="help-offer">'+(state.mistakes>=2?'<p id="help-offer">Две или больше ошибок — повод проверить ход мысли. Подсказка откроется только по твоему выбору.</p>':'')+'<button data-action="error-advice">Понять ошибку</button></div>':'')+(state.errorAdvice&&currentCheck()==='wrong'&&state.errorAdviceAnswer===state.lastWrong?'<div id="error-advice-box" tabindex="-1" class="callout"><strong>Подсказка к попытке «'+E(state.errorAdviceAnswer)+'»</strong><p>'+E(state.errorAdvice)+'</p></div>':'');}
function helpUI(){const t=task();return '<ol aria-live="polite" class="proof-list help-steps">'+t.steps.slice(0,state.helpRevealed).map((s,i)=>'<li tabindex="-1" data-help-step="'+i+'"><strong>Шаг '+(i+1)+'. '+E(s.question)+'</strong>'+(state.helpExplained.includes(i)?'<div data-help-explanation="'+i+'"><p>'+E(s.reason)+'</p><p>Ответ шага: '+E(T.format(s.answer))+'.</p></div>':'<button data-help-explain="'+i+'">Объяснить этот шаг</button>')+'</li>').join('')+'</ol>'+(state.fullSolution?'<p class="callout">Ответ: '+E(T.format(t.answer))+'. Закрой разбор и проверь себя на новом условии.</p>':'');}
function outcomeLabel(v){
 if(v.assisted&&v.result==='first')return 'Сначала решено с первого раза без помощи; затем открыт разбор';
 if(v.assisted&&v.result==='corrected')return 'Сначала исправлено самостоятельно; затем открыт разбор';
 return {first:'С первого раза без помощи',corrected:'Самостоятельное исправление',helped:'Решено с помощью',repeated:'Повторение знакомого условия',legacy:'Подробности прежней попытки неизвестны'}[v.result]||(v.assisted?'Помощь открыта; решение не завершено':'Решение не завершено');
}
function historyUI(){
 if(!state.recentAttempts.length)return '';
 return '<details id="attempt-history"><summary>Предыдущая работа: '+state.recentAttempts.length+' '+(state.recentAttempts.length===1?'вариант':state.recentAttempts.length<5?'варианта':'вариантов')+'</summary><p class="muted">Здесь последние 20 вариантов. Общие счётчики сохраняются отдельно.</p>'+state.recentAttempts.slice().reverse().map(v=>
  '<article class="attempt-record"><p><strong>'+E(v.question)+'</strong></p>'+
  (v.solvedDraft?'<p>Успешный ответ: '+E(v.solvedDraft)+'</p>':v.result?'<p>Успешный ответ в прежней записи не сохранён.</p>':'')+
  (!v.solvedDraft||v.draft!==v.solvedDraft?'<p>Последняя запись: '+(v.draft?E(v.draft):'не записана')+'</p>':'')+
  (v.guidedDraft?'<p>Ответ на шаг разбора: '+E(v.guidedDraft)+'</p>':'')+
  '<p>'+E(outcomeLabel(v))+'. Ошибок: '+v.mistakes+'.</p>'+
  (v.assisted?'<p>Помощь открывалась. Шагов подсказки: '+v.helpRevealed+'; объяснений: '+v.helpExplained.length+'.</p>':'')+
  (v.errorAdvice?'<p>'+E(v.errorAdvice)+'</p>':'')+'</article>'
 ).join('')+'</details>';
}
function independentSupport(){const status=state.assisted?'Помощь открыта':state.repeatedTask?'Знакомое условие':state.attemptSchema!==2?'Подробности прежней помощи неизвестны':'Помощь не открывалась';return '<p id="attempt-summary" class="attempt-summary"><strong>'+status+'.</strong> '+(state.solved&&currentCheck()!=='correct'?'Прежнее решение сохранено. '+(currentCheck()==='wrong'?'Исправь новую запись.':'Новую запись нужно проверить.') :state.solved?E(outcomeLabel(state))+'. '+(state.assisted?'Следующий шаг — новый вариант без помощи.':'Попробуй ещё один вариант или объясни решение своими словами.'):state.mistakes?'Ошибок: '+state.mistakes+'. Можно продолжить самому.':'Начни с собственного решения.')+'</p>'+adviceUI()+'<div class="row support-actions"><button data-action="show-solution"'+(state.helpRevealed>=task().steps.length?' disabled':'')+'>'+(state.helpRevealed?'Следующий шаг':'Маленькая подсказка')+'</button><button data-action="full-solution"'+(state.fullSolution?' disabled':'')+'>Полный разбор с ответом</button></div><div id="hint-box">'+helpUI()+'</div>'+(state.noFreshTask?'<p id="fresh-task-notice" class="callout">В следующих вариантах новых условий не нашлось. Текущая работа сохранена: можно повторить её или выбрать другую тему. Повторение не добавляет новый самостоятельный успех.</p>':'')+'<button data-action="new-task"'+(state.noFreshTask?' disabled':'')+' class="'+(state.solved||state.fullSolution?'primary':'')+'">'+(state.solved||state.assisted?'Новый вариант без помощи':'Другой самостоятельный вариант')+'</button><p id="attempt-totals" class="muted">С первого раза без помощи: '+state.independent+'. Самостоятельно исправлено: '+state.selfCorrected+'. С помощью: '+state.assistedSolved+'. Это результаты задач, а не оценка освоения всей темы.</p>'+historyUI();}
function refreshAnswer(){const f=document.getElementById('answer-feedback');if(f){f.textContent=answerFeedback();f.className='feedback '+(currentCheck()==='correct'?'good':currentCheck()==='wrong'?'error':'');}const box=document.getElementById('independent-support');if(box)box.innerHTML=independentSupport();const advice=document.getElementById('guided-advice');if(advice)advice.innerHTML=adviceUI();}
function markHelp(event){state.assisted=true;state.hints++;save(event||'hint');}
function render(){clearTimeout(timer);if(lab?.destroy)lab.destroy();lab=null;pending=null;showHint=false;nav();let h='<p class="step-label">'+String(state.stage+1).padStart(2,'0')+' / '+labels.length+'</p>';
if(state.stage===0&&hasMidlineDiagram){
 h+='<h2>Сначала посмотри на рисунок</h2>'+midlineDiagram()+'<p>Точки M и N — середины сторон AC и BC. Предположи, как длина MN связана с длиной AB.</p><button class="primary" data-action="next">Проверить на модели</button><details><summary>Открыть формулировку</summary><p class="law">'+E(U.idea)+'</p></details>';
}
else if(state.stage===0&&U.topicQuestion){
 h+='<h2>Сначала предположи</h2><p class="law">'+E(U.topicQuestion)+'</p><label>Мой прогноз (можно пропустить)<textarea id="forecast">'+E(state.forecast||'')+'</textarea></label><button class="primary" data-action="next">Проверить на чертеже</button><details><summary>Посмотреть объяснение</summary><p>'+E(U.idea)+'</p><p>'+E(U.bridge)+'</p><p>Найди контрпример к утверждению «'+E(U.trap)+'».</p></details>';
}
else if(state.stage===0){h+='<h2>Что будем понимать</h2><p class="law">'+E(U.idea)+'</p><div class="callout"><strong>Связь с тем, что уже известно</strong><p>'+E(U.bridge)+'</p></div><h3>Найди слабое место в утверждении</h3><p>«'+E(U.trap)+'»</p><label>Какое условие пропущено? Придумай пример или контрпример.<textarea id="diagnosis" placeholder="Например: это сработает только если…">'+E(state.diagnosis||'')+'</textarea></label><button data-action="diagnosis">Сравнить с объяснением</button><div id="diagnosis-feedback" role="status"></div><div id="extra-model"></div>';}
if(state.stage===1){h+='<h2>Измени фигуру своими руками</h2><p>'+E(C.investigation)+'</p><div id="geo-board"></div><label>Моя догадка: что сохраняется и почему?<textarea id="observation" placeholder="Я изменил(а)… При этом… Думаю, причина в том, что…">'+E(state.observation)+'</textarea></label><p class="muted">Числа на экране округлены. Проверка построения опирается на его связи, а для общего вывода понадобится доказательство.</p><div id="extra-model"></div>';}
if(state.stage===2)h=proofUI();
if(state.stage===3){const t=task(),i=state.taskStep;h+='<h2>Решение с опорой</h2><p class="task-question">'+E(t.question)+'</p>'+practiceFigure(t)+'<ol class="proof-list">'+t.steps.slice(0,i).map(s=>'<li><strong>'+E(s.question)+' '+E(T.format(s.answer))+'</strong><small>'+E(s.reason)+'</small></li>').join('')+'</ol>';if(i<t.steps.length)h+='<div class="callout"><strong>Шаг '+(i+1)+' из '+t.steps.length+'</strong><p>'+E(t.steps[i].question)+'</p></div>'+answerUI('guided')+'<div id="guided-advice">'+adviceUI()+'</div><button data-action="hint">Показать смысл шага</button><div id="hint-box">'+(state.guidedHintSteps.includes(i)?'<div class="callout">'+E(t.steps[i].hint||t.steps[i].reason)+'</div>':'')+'</div>';else h+='<div class="callout"><strong>Разбор завершён.</strong><p>Ответ: '+E(T.format(t.answer))+'. Теперь попробуй новый вариант без подсказок.</p></div><button data-action="independent-start" class="primary">Перейти к новому варианту</button>';}
if(state.stage===4){const t=task();h+='<h2>Попробуй самостоятельно</h2><p class="task-question">'+E(t.question)+'</p>'+practiceFigure(t)+answerUI('independent')+'<div id="independent-support">'+independentSupport()+'</div>';}
if(state.stage===5)h+='<h2>Теперь объясни сам</h2><p><strong>Задача для письменного доказательства:</strong> '+E(P.given)+' '+E(P.goal)+'</p>'+midlineDiagram(true,0)+'<label>Моё доказательство<textarea id="written" rows="10" placeholder="Дано… Нужно доказать… Проведём… Это полезно, потому что… По… получаем… Следовательно…">'+E(state.written)+'</textarea></label><div class="rubric"><label><input type="checkbox"> Я отделил(а) условие от того, что нужно доказать.</label><label><input type="checkbox"> Объяснил(а) назначение дополнительного построения, если использовал(а) его.</label><label><input type="checkbox"> У каждого перехода есть основание; нет ссылки «видно на рисунке».</label><label><input type="checkbox"> Проверил(а) особые случаи и не использовал(а) вывод в качестве предпосылки.</label></div><p class="muted">Эти отметки — самопроверка. Система сохраняет текст для учителя и не выдаёт его за автоматически проверенное доказательство.</p><button data-action="download">Скачать работу и прогресс</button>';
if(state.previousEdition){
 const old=state.previousEdition;
 h+='<details><summary>Моя работа в предыдущей версии урока</summary><p>Самостоятельных решений: '+old.independent+'.</p>';
 for(const [label,value] of [['Наблюдение',old.observation],['Доказательство',old.written],['Черновик ответа',old.draft||old.guidedDraft]]){
  if(value)h+='<p><strong>'+label+'</strong></p><p class="report-note">'+E(value)+'</p>';
 }
 h+='<p>Исходная запись с чертежом и шагами доступна в скачиваемом прогрессе.</p></details>';
}
root.innerHTML=h+footer();
if(state.stage===0&&document.getElementById('extra-model')){GeoExperiments.mount(document.getElementById('extra-model'),C.experiment);}
if(state.stage===1&&U.space){SpaceViewer.mount(document.getElementById('geo-board'),{kind:U.space,saved:state.model},ev=>{state.model=ev.state;state.moved=true;if(ev.type==='solved-construction')state.construction=true;defer();});}if(state.stage===1&&!U.space){lab=GeoLab.mount(document.getElementById('geo-board'),topicLab(),ev=>{state.moved=ev.moved||state.moved;state.drawing=JSON.parse(ev.board.snapshot());state.construction=ev.board.goal(U.goal).ok;if(ev.type==='reset')state.moved=false;defer();});if(state.drawing){lab.board.points=state.drawing.points;lab.board.objects=state.drawing.objects;lab.board.update();lab.redraw();}GeoExperiments.mount(document.getElementById('extra-model'),C.experiment);}
if(state.stage===1 && topicNumber && !U.space) window.PogorelovTopicLabs?.mountGuide(document.getElementById('geo-board'),topicNumber);
if(state.stage===2){const el=document.getElementById('proof-board');GeoLab.mount(el,{figure:'triangle',goal:'explore'},()=>{});}
if(state.stage===3||state.stage===4){const a=document.getElementById('answer');if(a)a.value=state.stage===3?state.guidedDraft:state.draft;}
root.querySelector('h2')?.setAttribute('tabindex','-1');}
function answerUI(mode){
 const t=task(),target=mode==='guided'?t.steps[state.taskStep]:t;
 const a=target.answer;
 const numeric=typeof a==='number'||Array.isArray(a);
 const hint=Array.isArray(a)?'Координаты через точку с запятой':numeric?'Число, дробь или выражение':
  /недостаточно данных/i.test(target.question)?'Да, нет или недостаточно данных':
  ['да','нет'].includes(a)?'Да или нет':'Запиши ответ по условию';
 return '<form id="answer-form" data-mode="'+mode+'"><label for="answer">Твой ответ</label>'+
  '<div class="answer-row"><input id="answer" autocomplete="off" spellcheck="false" aria-describedby="answer-feedback" placeholder="'+hint+'">'+
  '<button class="primary" type="submit">Проверить</button></div></form>'+
  '<p id="answer-feedback" class="feedback '+(currentCheck()==='correct'?'good':currentCheck()==='wrong'?'error':'')+'" role="status">'+E(answerFeedback())+'</p>'+
  (numeric?'<details class="answer-format"><summary>Как ввести ответ</summary><p class="muted">Примеры записи дроби <code>3/4</code>, корня <code>sqrt(5)</code>, числа с π <code>2*pi</code>. Координаты разделяй точкой с запятой, например <code>2; −3</code>. Десятичную дробь округли до тысячных.</p></details>':'');
}
function stage(n){
 if(n===4&&state.stage!==4&&state.currentTaskKey!==T.fingerprint(task()))newTask(false);
 if(n===3&&state.stage!==3){state.assisted=true;rememberTask();}
 state.stage=n;save('step');render();root.querySelector('h2')?.focus({preventScroll:true});
}
function rememberTask(){const key=T.fingerprint(task());if(!state.seenTasks.includes(key))state.seenTasks.push(key);return key;}
function openIndependentTask(){const key=T.fingerprint(task());state.repeatedTask=state.seenTasks.includes(key);rememberTask();state.currentTaskKey=key;}
function newTask(redraw=true){
 const current=task(),key=T.fingerprint(current);
 const start=state.practiceEdition===2?state.seed:T.initialSeed(U.id,state.seed+1)-1;
 const fresh=GeoStore.findFreshTask(seed=>T.task(U.calc,seed),T.fingerprint,[...state.seenTasks,key],start);
 if(!fresh){state.noFreshTask=true;if(state.currentTaskKey!==key)openIndependentTask();save('no_fresh_task');if(redraw)render();return false;}
 GeoStore.archiveAttempt(state,current,key);
 Object.assign(state,{practiceEdition:2,seed:fresh.seed,taskStep:0,draft:'',solvedDraft:'',guidedDraft:'',assisted:false,checked:false,attemptSchema:2,tries:0,solved:false,result:'',helpRevealed:0,helpExplained:[],fullSolution:false,guidedHintSteps:[],mistakes:0,lastCheck:'',lastCheckMode:'',lastWrong:'',errorAdvice:'',errorAdviceCode:'',errorAdviceAnswer:'',guidedErrorStep:0,noFreshTask:false});
 openIndependentTask();save('task_start');if(redraw)render();return true;
}
function finish(){save('finish');const done=state.guided&&state.proof&&(U.goal==='explore'?state.moved:state.construction)&&state.observation.trim().length>=10;state.complete=done;save();const f=document.createElement('div');f.className='fin';f.innerHTML='<div class="fin-inner"><div class="result-icon">◇</div><p class="eyebrow">Итог занятия</p><h1>'+(done?'Маршрут с опорой пройден':'Ты продвинулся в теме')+'</h1><p class="law">'+E(U.idea)+'</p><div class="summary-grid"><div><strong>Построение и наблюдение</strong><p>'+((U.goal==='explore'?state.moved:state.construction)&&state.observation.trim().length>=10?'Выполнены':'Можно вернуться и продолжить')+'</p></div><div><strong>Доказательство с опорой</strong><p>'+(state.proof?'Цепочка собрана':'Ещё не закончено')+'</p></div><div><strong>Самостоятельная задача</strong><p>'+state.independent+' с первого раза, '+state.selfCorrected+' исправлено без помощи</p></div><div><strong>Письменное доказательство</strong><p>'+(state.written.trim()?'Сохранено для проверки учителем':'Можно дописать в своём темпе')+'</p></div></div><p id="success" role="status">Результат занятия записан. '+(notice.hidden?'':'Проверь предупреждение о сохранении и скачай файл.')+'</p><p>Вернись к задаче без карточек через день, затем через неделю. Поменяй расположение фигуры и объясни, почему рассуждение сохраняется.</p><div class="row"><button class="primary" data-close>Вернуться к работе</button><button data-export>Скачать прогресс</button><a class="button" href="../index.html">Карта курса</a></div></div>';document.body.appendChild(f);f.querySelector('[data-close]').onclick=()=>f.remove();f.querySelector('[data-export]').onclick=()=>GeoStore.download(store.export(),'geometry-progress.json');f.querySelector('[data-close]').focus();}
document.querySelector('.stage-nav').addEventListener('click',e=>{const b=e.target.closest('[data-stage]');if(b)stage(+b.dataset.stage);});
root.addEventListener('input',e=>{if(e.target.id==='diagnosis')state.diagnosis=e.target.value;if(e.target.id==='forecast')state.forecast=e.target.value;if(e.target.id==='observation')state.observation=e.target.value;if(e.target.id==='written')state.written=e.target.value;if(e.target.id==='answer')editAnswer(e.target.value);defer();});
root.addEventListener('submit',e=>{
 if(e.target.id!=='answer-form')return;e.preventDefault();
 const t=task(),mode=e.target.dataset.mode,feedback=document.getElementById('answer-feedback'),a=document.getElementById('answer').value.trim();
 if(!a){editAnswer('',true);feedback.className='feedback';feedback.textContent='Сначала введи ответ.';save('format');return;}
 const index=mode==='guided'?state.taskStep:null,expected=index===null?t.answer:t.steps[index]?.answer;
 if(expected===undefined)return;
 const result=T.checkTask(t,a,index);
 if(result.status==='format'){
  editAnswer(a,true);
  feedback.className='feedback';
  feedback.textContent=result.message;
  save('format');
  return;
 }
 const ok=result.status==='correct';
 if(mode==='guided'){
  state.guidedDraft=a;state.lastCheckMode='guided';state.lastCheck=ok?'correct':'wrong';
  if(ok){state.taskStep++;state.guidedDraft='';state.lastCheck='';state.errorAdvice='';state.lastWrong='';if(state.taskStep===t.steps.length)state.guided=true;save('solved');render();}
  else{state.mistakes++;state.lastWrong=a;state.guidedErrorStep=state.taskStep;save('attempt');refreshAnswer();}
 }else{state.draft=a;GeoStore.recordAnswer(state,ok);if(!ok)state.lastWrong=a;save(ok?'solved':'attempt');refreshAnswer();
  if(ok){
   const current=root.querySelector('figure[data-figure-kind="practice"]');
   if(current&&window.AtlasPracticeDiagrams)current.outerHTML=practiceFigure(t);
  }}
});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-help-explain')){const i=+b.dataset.helpExplain;if(i<state.helpRevealed&&!state.helpExplained.includes(i)){state.helpExplained.push(i);markHelp('step_explanation');render();root.querySelector('[data-help-step="'+i+'"]')?.focus();}return;}if(b.dataset.proof){const s=P.steps.find(s=>s.id===b.dataset.proof),done=new Set(state.proofDone),f=document.getElementById('proof-feedback');if(!s.depends.every(x=>done.has(x))){f.textContent='Этот вывод появится позже. Сначала установи факт, на который он опирается.';f.className='feedback error';save('proof_order_error');return;}pending=s;if(areaProof)areaProof.preview(root,s.id);const candidates=shuffle([{text:s.reason,ok:true},{text:'Это следует из того утверждения, которое мы сейчас должны доказать.',ok:false},{text:'Я измерил(а) линии или углы на одном чертеже и получил(а) подходящее число.',ok:false}],state.seed+state.proofDone.length);document.getElementById('reason').innerHTML='<div class="reason-panel">'+midlineDiagram(true,P.steps.indexOf(s)+1)+'<strong>'+E(s.text)+'</strong><label>Какое основание разрешает этот переход?<select id="reason-choice"><option value="">Выбери основание</option>'+candidates.map((r,i)=>'<option value="'+(r.ok?'yes':'no'+i)+'">'+E(r.text)+'</option>').join('')+'</select></label><button data-action="reason-check" class="primary">Обосновать переход</button></div>';return;}
const a=b.dataset.action;
if(a==='next')stage(Math.min(5,state.stage+1));if(a==='prev')stage(Math.max(0,state.stage-1));
if(a==='diagnosis'){const text=document.getElementById('diagnosis').value.trim();document.getElementById('diagnosis-feedback').innerHTML='<div class="callout"><p>'+E(U.bridge)+'</p><p>'+E(U.idea)+'</p><small>'+(text?'Сравни свою формулировку: указаны ли нужные условия?':'Попробуй теперь сформулировать исправление своими словами.')+'</small></div>';save('diagnosis');}
if(a==='proof-trap'){document.getElementById('proof-feedback').textContent='Один чертёж показывает только один случай. Нужны условия, определение, аксиома или уже доказанная теорема. Измерение с округлением также не устанавливает точного равенства.';save('proof_trap');}
if(a==='reason-check'&&pending){const v=document.getElementById('reason-choice').value,f=document.getElementById('proof-feedback');if(v==='yes'){state.proofDone.push(pending.id);state.proof=state.proofDone.length===P.steps.length;save('proof_step');render();}else{f.className='feedback error';f.textContent=v?'Это создаёт круг в рассуждении или подменяет доказательство наблюдением. Выбери уже установленное основание.':'Выбери основание перехода.';save('proof_reason_error');}}
if(a==='proof-reset'){state.proofDone=[];save();render();}
if(a==='hint'){const i=state.taskStep,step=task().steps[i];if(!state.guidedHintSteps.includes(i)){state.guidedHintSteps.push(i);markHelp('hint');}document.getElementById('hint-box').innerHTML='<div class="callout">'+E(step.hint||step.reason)+'</div>';}
if(a==='error-advice'&&currentCheck()==='wrong'){
 const t=task(),index=state.stage===3?state.taskStep:null,advice=T.practiceAdvice(U.calc,t,state.lastWrong,index);
 state.errorAdvice=advice?.message||'Сопоставь свой ответ с первым вопросом разбора: '+t.steps[index===null?0:index].question;
 state.errorAdviceCode=advice?.code||'first_step';state.errorAdviceAnswer=state.lastWrong;markHelp('error_advice');refreshAnswer();root.querySelector('#error-advice-box')?.focus();
}
if(a==='show-solution'&&state.helpRevealed<task().steps.length){state.helpRevealed++;markHelp('hint');render();root.querySelector('[data-help-step="'+(state.helpRevealed-1)+'"]')?.focus();}
if(a==='full-solution'&&!state.fullSolution){state.fullSolution=true;state.helpRevealed=task().steps.length;state.helpExplained=task().steps.map((_,i)=>i);markHelp('full_solution');render();root.querySelector('[data-help-step]')?.focus();}
if(a==='independent-start'){newTask(false);state.stage=4;save('step');render();}if(a==='new-task')newTask();if(a==='finish')finish();if(a==='download'){save();GeoStore.download(store.export(),'geometry-progress.json');}
});
document.getElementById('export-progress').onclick=()=>{save();GeoStore.download(store.export(),'geometry-progress.json');};
// Restore only steps from this proof; corrupt/obsolete state cannot skip its prerequisites.
state.proofDone=state.proofDone.filter((id,i)=>P.steps[i]?.id===id);state.proof=state.proofDone.length===P.steps.length;state.taskStep=Math.min(state.taskStep,task().steps.length);if(state.stage===3){state.assisted=true;rememberTask();}if(state.stage===4&&state.currentTaskKey!==T.fingerprint(task()))openIndependentTask();save('start');render();
})();
