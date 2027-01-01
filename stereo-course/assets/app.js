(function(){'use strict';
const C=STEREO_COURSE, PROOFS=STEREO_PROOFS;
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const root=document.getElementById('app'), notice=document.getElementById('storage-notice');
const store=StereoStore.open(C.units.map(u=>u.id),message=>{notice.hidden=false;if(notice.querySelector('[data-recovery-drafts]')){const p=document.createElement('p');p.textContent=message;notice.append(p);}else notice.textContent=message;});
let unit=null, record=null, viewer=null, taskViewer=null, proofViewer=null, investigationViewer=null, stage=4, timer=null, pending=null, conflict=false;
// Keep the public launcher on the map. In a lesson on a phone, give that
// same control room in the header so it cannot cover a prediction or proof.
function syncNavigator(){
 document.getElementById('maxexam-public-assistant')?.toggleAttribute('data-stereo-lesson',!!unit);
}
window.addEventListener('load',()=>{
 const navigator=document.getElementById('maxexam-public-assistant'),nav=document.querySelector('.topbar .toplinks');
 if(!navigator?.shadowRoot||!nav)return;
 const style=document.createElement('style');
 style.textContent='@media screen and (max-width:600px){:host([data-stereo-lesson]) .launcher{position:static;width:44px;height:44px;min-height:44px;padding:7px;box-shadow:none}:host([data-stereo-lesson]) .panel{bottom:12px;max-height:calc(100dvh - 24px)}}';
 navigator.shadowRoot.append(style);
 nav.prepend(navigator);
 syncNavigator();
},{once:true});
const helpFields={'task-help':'helpOpen','task-theory':'theoryOpen','task-guide':'guideOpen','task-source':'sourceOpen','answer-format':'formatOpen'};
function snapshotCamera(){if(record&&investigationViewer)record.investigation=investigationViewer.getState();if(record?.taskFirst&&taskViewer)record.taskFirst.camera=taskViewer.getState();if(record?.taskFirst&&proofViewer)record.taskFirst.proofCamera=proofViewer.getState();}
function save(event){
 clearTimeout(timer);if(!unit||!record)return true;if(conflict)return false;
 snapshotCamera();record.stage=stage;const result=store.put(unit.id,record,event,record.updated);
 if(result?.status==='conflict'){showConflict();return false;}
 if(result?.status==='saved')record.updated=result.record.updated;
 return true;
}
function ensureCurrent(){
 if(!unit||!record)return true;if(conflict)return false;
 if(store.get(unit.id).updated!==record.updated){showConflict();return false;}
 return true;
}
function showConflict(){
 clearTimeout(timer);if(conflict)return;conflict=true;
 const t=task(),p=proof(),condition=root.dataset.condition||t.q,writtenCondition=root.dataset.proofCondition||(p?p.given+' '+p.goal:unit.investigate),older=[...notice.querySelectorAll('[data-recovery-drafts]')].map(el=>el.outerHTML).join(''),main=document.getElementById('answer')?.value??record.taskFirst.mainDraft,step=document.getElementById('step-answer')?.value??record.taskFirst.stepDraft;
 const written=document.getElementById('written')?.value??record.written,observation=document.getElementById('observation')?.value??record.observation,investigation=investigationViewer?.getState()||record.investigation;
 notice.hidden=false;notice.innerHTML='<strong>В другом окне уже сохранена новая работа по этой теме.</strong><p>Чтобы не затереть её, это окно приостановлено. Твои записи остались ниже: их можно скопировать. Они не переносятся в другое условие автоматически.</p>'+older+'<details data-recovery-drafts open><summary>Записи из этого окна</summary><p><strong>Условие:</strong> '+E(condition)+'</p><label>Ответ на задачу<textarea readonly>'+E(main)+'</textarea></label><label>Промежуточный ответ<textarea readonly>'+E(step)+'</textarea></label>'+(written?'<p><strong>Условие письменной работы:</strong> '+E(writtenCondition)+'</p><label>Моё рассуждение<textarea readonly>'+E(written)+'</textarea></label>':'')+(observation?'<label>Наблюдение в лаборатории<textarea readonly>'+E(observation)+'</textarea></label>':'')+(investigation?'<label>Наблюдение предметного исследования<textarea readonly>'+E(investigation.observation)+'</textarea></label><p>Модель: '+E(JSON.stringify(investigation.values))+'. Прогноз: '+E(StereoInvestigations.specs[unit.id]?.choices[investigation.firstPrediction]||'не записан')+'.</p>':'')+'</details><p><button data-recover-latest class="primary">Открыть сохранённую версию</button></p><p>Эти записи останутся здесь и после открытия новой версии.</p>';
 root.querySelectorAll('button,select').forEach(el=>el.disabled=true);
 root.querySelectorAll('input,textarea').forEach(el=>el.readOnly=true);
 notice.scrollIntoView({block:'start'});
}
notice.addEventListener('click',event=>{
 const button=event.target.closest('[data-recover-latest]');if(!button)return;
 destroyViewers();conflict=false;const fresh=!Object.hasOwn(store.all().units,unit.id);record=store.get(unit.id);migrateUI(fresh);stage=record.stage;
 render();if(!conflict){button.remove();notice.querySelector('strong').textContent='Сохранённая версия открыта. Записи прежнего окна доступны ниже.';}
});
window.addEventListener('storage',event=>{if(event.key===StereoStore.KEY&&unit&&record)ensureCurrent();});
function later(){clearTimeout(timer);timer=setTimeout(()=>save(),180);}
function destroyViewers(){snapshotCamera();viewer?.destroy();taskViewer?.destroy();proofViewer?.destroy();investigationViewer?.destroy();viewer=null;taskViewer=null;proofViewer=null;investigationViewer=null;}
window.addEventListener('pagehide',()=>save());
function setHash(value){history.replaceState(null,'','#'+value);syncNavigator();}
function sitePath(path){return location.protocol==='file:'?'https://mathexam.space'+path:path;}
function home(){if(!save())return;destroyViewers();unit=null;record=null;setHash('');const all=store.all().units;root.innerHTML='<section class="stereo-hero"><div><p class="eyebrow">Атанасян · 10–11 классы · 2024</p><h1>Увидеть пространство.<br>Построить доказательство.</h1><p class="lead">Вращай тела, двигай точки на рёбрах, создавай секущие плоскости. Разбирайся, откуда берутся углы, расстояния и объёмы.</p><div class="row"><button class="primary" data-unit="sections">Попробовать сечения →</button><button data-unit="space">Начать с основ</button></div><a class="section-course-link" href="'+sitePath('/stereo-course/sections/')+'">Курс «Сечения с нуля»</a><div class="stats"><div class="stat"><strong>39</strong><span>учебных узлов</span></div><div class="stat"><strong>99</strong><span>пунктов в карте</span></div><div class="stat"><strong>3D</strong><span>зависимые построения</span></div></div></div><div class="hero-art"><svg viewBox="0 0 400 330" aria-hidden="true"><path data-hero-fill="section" d="M65 160L235 220L345 130L180 95Z" fill="#eeb66d55" stroke="none"/><path data-hero-lines="body-hidden" d="M65 240L180 165L345 210M180 165L180 20" fill="none" stroke="#95cbbb" stroke-width="2.5" stroke-dasharray="6 5"/><path data-hero-lines="section-hidden" d="M65 160L180 95L345 130" fill="none" stroke="#f0bd76" stroke-width="2.5" stroke-dasharray="6 5"/><path data-hero-lines="body-visible" d="M65 240L235 290L345 210M65 240L65 85L180 20L345 70L345 210M65 85L235 135L345 70M235 135L235 290" fill="none" stroke="#95cbbb" stroke-width="2.5"/><path data-hero-lines="section-visible" d="M65 160L235 220L345 130" fill="none" stroke="#f0bd76" stroke-width="2.5"/><g fill="#ffdf97"><circle cx="65" cy="160" r="7"/><circle cx="235" cy="220" r="7"/><circle cx="345" cy="130" r="7"/></g></svg></div></section><section class="panel"><p>В основе — реальная пространственная геометрия. Ракурс можно менять, но длины, углы и условия задачи от этого не меняются. Карта включает введение, семь глав стереометрии и углублённую планиметрию по учебнику Атанасяна 10–11.</p><p class="muted">В каждом узле — исследование, объяснение, основной тип задачи и место для собственного рассуждения. Это не решебник всех упражнений. Звёздочкой отмечены узлы, полностью относящиеся к углублённому материалу; в остальных могут встречаться отдельные дополнительные пункты.</p></section><div class="filters"><input id="course-search" type="search" placeholder="Пункт или тема, например 61 или шар" aria-label="Найти тему"><button data-action="reports">Работы учеников</button><label>Восстановить прогресс<input id="import" type="file" accept=".json,application/json"></label></div><p id="search-result" role="status" hidden></p>'+C.chapters.map((title,i)=>'<section class="chapter"><div class="chapter-head"><span class="chapter-number">'+(i?'ГЛАВА '+i:'ВВЕДЕНИЕ')+'</span><h2>'+E(title)+'</h2></div><div class="cards">'+C.units.filter(u=>u.chapter===i).map(u=>'<article class="card"><p class="eyebrow">Пункты '+u.points.join(', ')+(u.advanced?' · ★ Углубление':'')+'</p><h3>'+E(u.title)+'</h3><p>'+E(u.investigate)+'</p><details><summary>Пункты учебника</summary><ul>'+u.source.map(item=>'<li>'+item.point+'. '+E(item.title)+'</li>').join('')+'</ul></details><div class="card-bottom"><span class="status">'+(all[u.id]?.independent?'Самостоятельных: '+all[u.id].independent:all[u.id]?.investigation?.completed?'Исследование выполнено':all[u.id]?'В работе':'Можно начать')+'</span><button data-unit="'+u.id+'">Открыть →</button></div></article>').join('')+'</div></section>').join('');}
// Five older links shared a different unit's proof. Keep the former work
// with its own condition instead of awarding those steps in a new chain.
const previousChains={polyhedra:'section',coordinates:'box-diagonal','sphere-equation':'sphere-cut','plane-equation':'dot',slices:'pyramid-volume'};
function migrateProof(){
 const current=proof(),old=record.proofId||previousChains[unit.id];
 if(!current||old===current.id)return;
 if(current.replacesInvestigation
    &&(record.proofDone.length||record.proof||record.written)){
  record.previousProof={id:old||'',done:record.proofDone,complete:record.proof,written:record.written};
  record.proofDone=[];record.proof=false;record.written='';
  if(record.taskFirst)record.taskFirst.proofCamera=null;
 }
 record.proofId=current.id;
}
function previousWork(r){
 const old=r.previousProof;if(!old)return '';
 const p=Object.hasOwn(PROOFS,old.id)?PROOFS[old.id]:null;
 return '<details class="previous-proof"><summary>Моя работа по прежнему условию</summary><p>'+E(p?p.given+' '+p.goal:'Обоснование исследования')+'</p>'+
  (p?'<p>Собрано шагов: '+old.done.length+' из '+p.steps.length+'.</p>':'')+
  '<p class="report-note">'+E(old.written)+'</p></details>';
}
function migrateUI(fresh=false){
 migrateProof();
 if(record.taskFirst){if(fresh&&window.StereoInvestigations){record.stage=6;record.journeyVersion=1;record.practiceVersion=2;}else if(!record.journeyVersion&&record.stage===0)record.taskFirst.stageZeroTask=true;return;}
 const legacy=record.stage, draft=record.draft;
 record.taskFirst={version:1,mainDraft:legacy===4?draft:'',stepDraft:legacy===3?draft:'',legacyDraft:![3,4].includes(legacy)?draft:'',helpOpen:legacy===3,guideOpen:legacy===3,theoryOpen:false,sourceOpen:false,formatOpen:false,camera:null,proofCamera:null};
 if(legacy===3)record.assisted=true;
 // Semantic stages 0–5 remain unchanged for saved work. New research is 6.
 if(window.StereoInvestigations){record.journeyVersion=1;if(fresh){record.stage=6;record.practiceVersion=2;}}else record.stage=4;
}
function open(id){
 if(!save())return;destroyViewers();unit=C.units.find(u=>u.id===id)||C.units[0];const fresh=!Object.hasOwn(store.all().units,unit.id);record=store.get(unit.id);migrateUI(fresh);stage=record.stage;setHash(unit.id);if(!save('start'))return;render();window.scrollTo(0,0);
}
function task(){
 const item=StereoTasks.make(unit.task,record.seed,record.practiceVersion,unit.id);
 return record.practiceVersion===1&&unit.task==='euler'?StereoTasks.readableTask(item):item;
}
function proof(){return PROOFS[unit.proof||unit.task]||null;}
function rememberTask(){
 const t=task(),key=JSON.stringify([t.q,t.a]);if(record.currentTaskKey===key)return;
 record.repeatedTask=record.seenTasks.includes(key)||(t.legacyKeys||[]).some(k=>record.seenTasks.includes(k));record.currentTaskKey=key;
 if(!record.repeatedTask)record.seenTasks.push(key);save();
}
function markAssisted(){if(!record.assisted){record.assisted=true;record.hints++;save('hint');}}
function nextTask(){
 destroyViewers();const proofCamera=record.taskFirst.proofCamera;record.seed++;if(window.StereoPractice)record.practiceVersion=2;record.currentTaskKey='';record.repeatedTask=false;record.taskStep=0;record.draft='';record.assisted=false;record.checked=false;
 record.taskFirst={version:1,mainDraft:'',stepDraft:'',legacyDraft:'',helpOpen:false,guideOpen:false,theoryOpen:false,sourceOpen:false,formatOpen:false,camera:null,proofCamera:null};
 record.taskFirst.proofCamera=proofCamera;stage=4;return save('task_start');
}
function taskQuestion(t){
 // The final label may use only the actual condition, never an intermediate step or answer.
 const text=String(t.q).trim(), sentences=text.match(/[^.!?]+[.!?]?/g)||[text];
 const wanted=sentences.findIndex(s=>/\b(?:Find)\b|Найди|Сколько|Какое|Какую|Какой|Могут ли|Пересекаются ли|Назови|Во сколько|прямая .+ параллельна/.test(s));
 return wanted<0?text:sentences.slice(wanted).join('').trim();
}
function reference(){
 return '<p>'+E(C.edition)+'.</p><ul class="source-points">'+unit.source.map(s=>'<li>Пункт '+s.point+(s.advanced?' ★':'')+' «'+E(s.title)+'», страница '+s.page+'.</li>').join('')+'</ul><p class="muted">Выше — авторское объяснение по темам учебника. Это ссылка на нужный пункт, а не дословная цитата.</p>';
}
function nav(){
 const journey=window.StereoInvestigations?'<div class="learning-stages">'+[[6,'Исследуй'],[0,'Пойми'],[2,'Обоснуй'],[4,'Реши']].map(([n,label],i)=>'<button data-stage="'+n+'"'+(stage===n?' aria-current="step"':'')+'><span class="stage-number">'+(i+1)+'.</span> <span class="stage-label">'+label+'</span></button>').join('')+'</div>':'';
 return journey+(stage===6&&window.StereoInvestigations?'':topicNav());
}
function sectionExamples(){
 return '<nav class="section-examples" aria-label="Другие задания на сечения">'+
   '<a href="'+sitePath('/stereo-course/sections/')+'">Курс «Сечения с нуля»</a>'+
   '<a href="'+sitePath('/topics/sechenie-kuba/')+'">Сечение куба через середины рёбер</a>'+
   '<a href="'+sitePath('/stereo-course/sections/#ii-example-2')+'">Метод параллельных граней</a></nav>';
}
// Keep the lab's own construction history, validation and progress events.
// A tap or keyboard choice supplies the same endpoints as its two selectors.
function mountSectionSketch(host,model){
 const canvas=host.querySelector('canvas'),surface=host.querySelector('.space-canvas');
 const action=name=>host.querySelector('[data-action="'+name+'"]');
 const tools=document.createElement('div');
 tools.className='sketch-tools';
 tools.innerHTML='<div class="sketch-points" role="group" aria-label="Вершины сечения"></div>'+
  '<div class="row"><button class="primary" data-sketch-check>Проверить контур</button><button data-sketch-undo>Отменить</button></div>'+
  '<p role="status" class="sketch-status"></p>';
 surface.after(tools);
 host.querySelector('.space-tip').textContent='Вращай фигуру за свободное поле. Выбирай точки на рисунке или кнопками под ним.';
 const points=tools.querySelector('.sketch-points'),status=tools.querySelector('.sketch-status');
 const check=tools.querySelector('[data-sketch-check]'),undo=tools.querySelector('[data-sketch-undo]');
 const marks=document.createElement('div');
 marks.className='sketch-marks';marks.setAttribute('aria-hidden','true');surface.append(marks);
 const instruction=document.createElement('p');
 instruction.textContent=unit.investigate;
 host.querySelector('.construction-panel summary').after(instruction);
 let from='',pointer=null;
 function message(text,error=false){status.textContent=text;status.classList.toggle('error',error);}
 function position(){
  // Perspective-independent screen positions in the viewer's logical canvas.
  const center=model.project([0,0,model.state.h/2]);
  for(const dot of marks.children){
   const p=model.project(model.coords[dot.dataset.vertex]);
   dot.style.left=50*p.x/center.x+'%';dot.style.top=50*p.y/center.y+'%';
  }
 }
 function update(){
  const count=model.section.length;
  if(points.childElementCount!==count){
   from='';points.replaceChildren();marks.replaceChildren();
   for(let i=1;i<=count;i++){
    const key=document.createElement('button'),dot=document.createElement('span');
    key.textContent=key.dataset.vertex=dot.dataset.vertex='X'+i;
    key.addEventListener('click',()=>choose(key.dataset.vertex));
    points.append(key);marks.append(dot);
   }
  }
  check.disabled=count<3;undo.disabled=!model.state.history.length;
  for(const key of points.children){
   key.disabled=count<3;key.setAttribute('aria-pressed',String(key.dataset.vertex===from));
  }
  for(const dot of marks.children)dot.classList.toggle('selected',dot.dataset.vertex===from);
  if(count<3)message('Сейчас многоугольника нет. Измени уровень плоскости или положение её точек.');
  position();
 }
 function choose(to){
  if(!ensureCurrent()||model.section.length<3)return;
  if(!from||from===to){
   from=from?'':to;
   message(from?'Выбрана '+from+'. Найди вторую точку на этой же грани.':'Выбери начало стороны.');
  }else{
   const n=model.section.length,d=Math.abs(Number(from.slice(1))-Number(to.slice(1)));
   // Space.section orders the actual edge intersections cyclically.
   if(d!==1&&d!==n-1){
    message(from+'–'+to+' — диагональ. От '+from+' иди вдоль границы сечения до ближайшей вершины.',true);
    return;
   }
   const has=(a,b)=>model.state.lines.some(line=>line.a===a&&line.b===b||line.a===b&&line.b===a);
   if(has(from,to)){message('Сторона '+from+'–'+to+' уже есть. Выбери другую точку или снова нажми '+from+', чтобы сменить начало.');return;}
   const start=from,picks=[...host.querySelectorAll('.pick')].slice(0,2),previous=picks.map(p=>p.value);
   picks[0].value=from;picks[1].value=to;action('line').click();
   picks.forEach((p,i)=>p.value=previous[i]);
   const closed=model.section.every((_,i)=>has('X'+(i+1),'X'+((i+1)%n+1)));
   message('Проведена сторона '+start+'–'+to+'. '+(closed?'Теперь проверь контур.':'Продолжи от '+to+'.'));
   from=closed?'':to;
  }
  update();
 }
 check.addEventListener('click',()=>{
  if(!ensureCurrent())return;
  from='';action('check').click();
  const result=host.querySelector('.space-feedback');
  message(result.textContent,result.classList.contains('error'));update();
 });
 undo.addEventListener('click',()=>{
  if(!ensureCurrent())return;
  action('undo').click();
 });
 host.addEventListener('click',event=>{
  const op=event.target.closest('[data-action]')?.dataset.action;
  if(!op)return;
  if(['undo','clear','three-plane','line','point','foot'].includes(op)){
   from='';message(op==='undo'?'Последнее действие отменено.':'');
  }
  update();
 });
 host.addEventListener('input',event=>{
  if(event.target.matches('[data-param]:not([data-param=zoom]):not([data-param=opacity]),.move-t')){
   from='';message('');
  }
  update();
 });
 canvas.addEventListener('keydown',position);
 canvas.addEventListener('wheel',position,{passive:true});
 canvas.addEventListener('pointerdown',e=>{pointer=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY}:null;});
 canvas.addEventListener('pointermove',e=>{
  if(pointer&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>5)pointer=null;
  if(e.buttons)update();
 });
 canvas.addEventListener('pointercancel',()=>{pointer=null;});
 canvas.addEventListener('pointerup',e=>{
  if(!pointer)return;
  pointer=null;
  const near=[...marks.children].map(dot=>{
   const r=dot.getBoundingClientRect();
   return {id:dot.dataset.vertex,d:Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)};
  }).sort((a,b)=>a.d-b.d);
  if(near[0]?.d<=18){
   if(near[1]?.d-near[0].d<3)message('Точки на рисунке совпали. Поверни фигуру или воспользуйся кнопками.');
   else choose(near[0].id);
  }
 });
 update();
}
function topicNav(){
 const contour=unit.id==='sections'&&stage!==1?'<button data-action="trace-section">Построить контур на модели</button>':'';
 return '<nav class="lesson-actions" aria-label="Разделы темы">'+contour+'<button data-stage="4"'+([0,3,4].includes(stage)?' aria-current="page"':'')+'>К задаче</button><details class="more-sections"><summary>Ещё по теме</summary><div class="section-links"><button data-stage="0">Вспомнить теорию</button><button data-stage="1">Свободная 3D-лаборатория</button><button data-stage="2">Отдельная задача на доказательство</button><button data-stage="3">Разобрать текущую задачу</button><button data-stage="5">'+(proof()?'Записать доказательство':'Обосновать исследование')+'</button></div></details></nav>';
}
function answerNote(){
 if(['cylinder-area','cone-area','sphere-cut','cylinder-volume','sphere-volume'].includes(unit.task))
  return 'Для π введи pi или π. Например, 7*pi или 7*pi/3. Можно округлить результат до тысячных.';
 return 'Впиши ответ на задачу. Для промежуточных вычислений открой подсказку.';
}
function answerFormat(){
 return '<details id="answer-format"'+(record.taskFirst.formatOpen?' open':'')+'><summary>Как записать ответ?</summary><p>Дробь вводи через <code>/</code>, например <code>1/3</code>; корень — <code>√2</code> или <code>sqrt(2)</code>. Для π подойдут <code>pi</code> и <code>π</code>. Координаты разделяй <code>;</code>, для умножения используй <code>*</code> или <code>·</code>. В вопросе «да или нет» введи одно из этих слов.</p></details>';
}
// Accept a degree sign only when the question actually asks for an angle.
function response(t,input,step=-1){
 const expected=step<0?t.a:t.steps[step].a;
 if(typeof expected!=='number'||!input.endsWith('°'))return input;
 const angular=step<0?/в градусах|найди угол|какой угол/iu.test(t.q)
  :/градус|угол|углов|угла|углы/iu.test(t.steps[step].q)&&!/(?:отношения|сколько|360°)/iu.test(t.steps[step].q)
   ||step===1&&/в градусах/iu.test(t.q);
 return angular?input.slice(0,-1):input;
}
function guidedBody(t){
 const i=Math.min(record.taskStep,t.steps.length);
 let h='<ol class="proof-list">'+t.steps.slice(0,i).map(s=>'<li><strong>'+E(s.q)+' '+E(Answer.format(s.a))+'</strong><small>Почему: '+E(s.why)+'</small></li>').join('')+'</ol>';
 if(i<t.steps.length){
  const s=t.steps[i];h+='<p class="step-number">Шаг '+(i+1)+' из '+t.steps.length+'</p><form id="step-answer-form"><label for="step-answer">'+E(s.q)+'</label><div class="answer-row"><input id="step-answer" autocomplete="off" value="'+E(record.taskFirst.stepDraft)+'"><button class="primary" type="submit">Проверить шаг</button></div></form><p id="step-feedback" class="feedback" role="status"></p><details id="step-why"><summary>Почему именно так?</summary><p>'+E(s.why)+'</p></details>';
 }else h+='<p class="good">Разбор завершён. Ответ: '+E(Answer.format(t.a))+'.</p><p>Вернись к полю ответа под условием или возьми новый вариант для самостоятельной проверки.</p><button data-action="independent" class="primary">Новый вариант без подсказки</button>';
 return h;
}
function taskPanel(){
 rememberTask();const t=task(),ui=record.taskFirst;
 return '<div class="task-layout"><section class="panel task-main" aria-labelledby="task-title"><h2 id="task-title">Задача</h2><p class="task-question">'+E(t.q)+'</p><button data-action="help" aria-controls="task-help" aria-expanded="'+ui.helpOpen+'">'+(ui.helpOpen?'Убрать подсказку':'Хочешь подсказку?')+'</button><div id="task-model" aria-label="Рисунок к условию"></div><form id="answer-form" data-mode="independent"><label for="answer">'+E(taskQuestion(t))+'</label><div class="answer-row"><input id="answer" autocomplete="off" aria-describedby="final-answer-note" value="'+E(ui.mainDraft)+'"><button type="submit" class="primary">Проверить ответ</button></div><p id="final-answer-note" class="muted">'+answerNote()+'</p></form><p id="feedback" class="feedback" role="status"></p>'+answerFormat()+(record.repeatedTask?'<p class="callout">Это условие уже открывалось. Повторить его можно; новый самостоятельный зачёт за повтор не начисляется.</p>':'')+'<div class="row"><button data-action="new">Другой вариант</button></div><p class="stage-status">Первые самостоятельные решения новых условий: '+record.independent+'.</p></section><aside class="help-column"><details id="task-help"'+(ui.helpOpen?' open':'')+'><summary>'+(ui.helpOpen?'Убрать подсказку':'Хочешь подсказку?')+'</summary><p>Условие, рисунок и твой ответ остаются на месте. Выбери, что нужно разобрать.</p>'+(ui.legacyDraft?'<p class="callout"><strong>Ранее записано:</strong> '+E(ui.legacyDraft)+'</p>':'')+'<details id="task-guide"'+(ui.guideOpen?' open':'')+'><summary>Помочь решить по шагам?</summary><div id="task-guide-body">'+guidedBody(t)+'</div></details><details id="task-theory"'+(ui.theoryOpen?' open':'')+'><summary>Какое правило здесь пригодится?</summary><p class="law">'+E(unit.idea)+'</p><details><summary>На что обратить внимание?</summary><p>'+E(unit.pitfall)+'</p></details></details><details id="task-source"'+(ui.sourceOpen?' open':'')+'><summary>Для ценителей строгости и точности</summary>'+reference()+'</details><p><button data-action="close-help">Вернуться к задаче</button></p></details></aside></div>';
}
// Each order depends only on stable identifiers and the attempt. Redrawing
// or translating labels must not rearrange an unfinished choice.
function proofOrder(items,kind,index){
 const token=[unit.proof,record.seed,record.proofRun||0,kind,index].join('/');
 let seed=2166136261;
 for(const ch of token)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
 const result=items.slice();
 for(let n=result.length-1;n>0;n--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const j=Math.floor((seed/4294967296)*(n+1));
  [result[n],result[j]]=[result[j],result[n]];
 }
 return result;
}
function proofPanel(){
 const p=proof();
 if(!p)return '<section class="panel"><h2>Обоснуй своё исследование</h2><p>'+E(unit.investigate)+'</p><p>Назови точки и плоскости. Запиши, что дано, что нужно доказать и какие определения или теоремы обосновывают каждый переход.</p><p>'+E(unit.pitfall)+'</p><p>Для этого узла готовая цепочка пока не включена. Сохрани рассуждение в своей работе и обсуди с учителем.</p><button data-stage="5">Записать рассуждение</button></section>';
 const count=record.proofDone.length;
 let h='<section class="panel proof-problem">'+previousWork(record)+'<p class="eyebrow">Отдельная задача на доказательство</p><h2>'+E(p.title)+'</h2><p><strong>Дано:</strong> '+E(p.given)+'</p><p><strong>Доказать:</strong> '+E(p.goal)+'</p><div id="proof-model" aria-label="Рисунок к задаче на доказательство"></div><p class="muted">Собери рассуждение: выбирай очередной шаг и обосновывай его определением, условием или теоремой.</p><ol class="proof-list">'+p.steps.slice(0,count).map(s=>'<li><strong>'+E(s.text)+'</strong><small>Основание: '+E(s.reason)+'</small></li>').join('')+'</ol>';
 if(count<p.steps.length){
  const step=p.steps[count];
  const options=p.steps.slice(count,count+2).map((item,n)=>({id:count+n,text:item.text}));
  step.wrongSteps.forEach((text,n)=>options.push({id:-1-n,text}));
  const choices=proofOrder(options,'step',count);
  h+='<h3 tabindex="-1" id="proof-question">Шаг '+(count+1)+' из '+p.steps.length+'. '+E(step.question)+'</h3><div class="proof-options">'+choices.map(x=>'<button data-proof="'+x.id+'">'+E(x.text)+'</button>').join('')+'</div><div id="reason"></div><p id="proof-feedback" class="feedback" role="status"></p>';
 }else h+='<p class="callout">Цепочка обоснований собрана. Теперь восстанови доказательство своими словами.</p><button data-stage="5" class="primary">Написать доказательство</button><button data-action="reset-proof">Повторить цепочку</button>';
 return h+'<details><summary>Для ценителей строгости и точности</summary>'+reference()+'</details></section>';
}
function formatProofChoices(container){
 // Only authored proof choices opt in: the general text formatter skips controls.
 // Keep the button (and its action/listeners) and its exact original accessible name.
 container.querySelectorAll('.proof-options button').forEach(button=>{
  const raw=button.getAttribute('aria-label')??button.textContent,content=document.createElement('span');
  content.className='proof-choice-text';content.setAttribute('aria-hidden','true');
  StereoMath.appendText(content,raw);button.setAttribute('aria-label',raw);button.replaceChildren(content);
 });
}
function writtenPanel(){
 const p=proof();return '<section class="panel">'+previousWork(record)+'<p class="eyebrow">'+(p?'Отдельная задача на доказательство':'Обоснование исследования')+'</p><h2>Объяснение своими словами</h2><p>'+E(p?p.given+' '+p.goal:unit.investigate)+'</p>'+(p?'<div id="proof-model" aria-label="Рисунок к задаче на доказательство"></div>':'')+'<label for="written">Запиши рассуждение: условие, необходимые построения, основания переходов и вывод.</label><textarea id="written" rows="9">'+E(record.written)+'</textarea><div class="rubric"><label><input type="checkbox"> Названы объекты и условия.</label><label><input type="checkbox"> Объяснено назначение каждой дополнительной линии или плоскости.</label><label><input type="checkbox"> У каждого перехода есть основание: условие, определение или теорема.</label><label><input type="checkbox"> Проверены особые случаи.</label></div><p class="muted">Это самопроверка. Рассуждение сохраняется для учителя и не получает автоматическую отметку за верность.</p><button class="primary" data-action="finish">Сохранить итог занятия</button><div id="finish-result" role="status"></div></section>';
}
function render(){
 if(conflict)return;if([2,5].includes(stage)&&(record.currentTaskKey||!window.StereoInvestigations))markAssisted();if(conflict)return;destroyViewers();pending=null;
 let h='<div class="workspace"><div class="back-row"><button data-action="home">← Карта курса</button><span class="pill">Пункты '+unit.points.join(', ')+'</span></div><p class="eyebrow">'+E(C.chapters[unit.chapter])+'</p><h1>'+E(unit.title)+'</h1>'+nav();
 if([3,4].includes(stage)||stage===0&&(!window.StereoInvestigations||record.taskFirst.stageZeroTask))h+=taskPanel();
 if(stage===0&&window.StereoInvestigations&&!record.taskFirst.stageZeroTask)h+='<section class="panel topic-explanation"><h2>Понять наблюдение</h2><p class="law">'+E(unit.idea)+'</p><p>'+E(StereoInvestigations.specs[unit.id].reason)+'</p><details><summary>Когда нельзя применять вывод?</summary><p>'+E(unit.pitfall)+'</p><p>'+E(StereoInvestigations.specs[unit.id].boundary)+'</p></details><details><summary>Где это в учебнике?</summary>'+reference()+'</details><button data-stage="2" class="primary">Построить обоснование →</button></section>';
 if(stage===6&&window.StereoInvestigations)h+='<div id="topic-investigation"></div>'+topicNav();
 if(stage===1&&unit.id==='sections')h+='<section class="panel section-sketch"><h2 id="sketch-title" tabindex="-1">Замкни контур сечения</h2>'+
   '<p>На рёбрах параллелепипеда отмечены точки X. Нажми на две точки одной грани, чтобы провести сторону. Продолжай от последней точки, пока не вернёшься к первой.</p>'+
   '<div id="viewer"></div><label for="observation">На каких гранях лежат стороны твоего сечения?</label><textarea id="observation">'+E(record.observation)+'</textarea></section>';
 else if(stage===1)h+='<section class="panel"><h2>Свободная 3D-лаборатория</h2><p>'+E(unit.investigate)+'</p><p class="callout">Это отдельное исследование. Параметры здесь можно менять; условие твоей задачи сохранено. Вернись к нему кнопкой «К задаче».</p><div id="viewer"></div><label for="observation">Что ты изменил(а), какое свойство заметил(а) и как его объяснишь?</label><textarea id="observation">'+E(record.observation)+'</textarea></section>';
 if(stage===2)h+=proofPanel();
 if(stage===5)h+=writtenPanel();
 if(unit.id==='sections')h+=sectionExamples();
 h+='<div class="stage-footer"><button data-action="home">← Карта курса</button>'+(stage===4?'<button data-stage="5">'+(proof()?'Записать доказательство отдельной задачи':'Обосновать исследование')+'</button>':'')+'</div></div>';if(conflict)return;root.innerHTML=h;root.dataset.condition=task().q;root.dataset.proofCondition=proof()?proof().given+' '+proof().goal:unit.investigate;StereoMath.formatFractions(root);formatProofChoices(root);
 if([3,4].includes(stage)||stage===0&&(!window.StereoInvestigations||record.taskFirst.stageZeroTask)){
  // The answer field immediately below the figure already labels the goal.
  taskViewer=StereoTaskScenes.mount(document.getElementById('task-model'),{kind:unit.task,task:task(),showGoal:false,savedCamera:record.taskFirst.camera,step:activeStep(),onChange:camera=>{record.taskFirst.camera=camera;later();}});
  StereoMath.formatFractions(document.getElementById('task-model'));bindHelp();
 }
 if((stage===2||stage===5)&&proof())proofViewer=StereoTaskScenes.mountProof(document.getElementById('proof-model'),{key:unit.proof||unit.task,proof:proof(),showGoal:false,showGiven:false,savedCamera:record.taskFirst.proofCamera,step:stage===2?record.proofDone.length-1:-1,onChange:camera=>{record.taskFirst.proofCamera=camera;later();}});
 if(stage===6&&window.StereoInvestigations)investigationViewer=StereoInvestigations.mount(document.getElementById('topic-investigation'),{id:unit.id,saved:record.investigation,onChange:state=>{record.investigation=state;save('investigation');},canEdit:ensureCurrent,onExplain:()=>changeStage(0),onPractice:()=>changeStage(4)});
 if(stage===1)viewer=SpaceViewer.mount(document.getElementById('viewer'),{kind:unit.kind,mode:unit.id==='sections'?'section':'explore',saved:record.model},ev=>{record.model=ev.state;record.moved=true;if(ev.type==='solved-construction')record.construction=true;if(ev.type==='hint')record.hints++;later();});
 if(stage===1&&unit.id==='sections')mountSectionSketch(document.getElementById('viewer'),viewer);
}
function activeStep(){return record.taskFirst.helpOpen&&record.taskFirst.guideOpen?Math.min(record.taskStep,task().steps.length-1):-1;}
function syncHelp(id,opened){
 if(!ensureCurrent())return;const key=helpFields[id];if(!key)return;
 if(record.taskFirst[key]===opened&&(!opened||id==='answer-format'||record.assisted))return;
 record.taskFirst[key]=opened;
 if(opened&&id!=='answer-format')markAssisted();
 if(id==='task-help'){document.querySelector('#task-help>summary').textContent=opened?'Убрать подсказку':'Хочешь подсказку?';const button=document.querySelector('[data-action=help]');button.textContent=opened?'Убрать подсказку':'Хочешь подсказку?';button.setAttribute('aria-expanded',String(opened));}
 taskViewer?.setStep(activeStep());save();
}
function bindHelp(){
 for(const id of Object.keys(helpFields)){
  const el=document.getElementById(id);if(!el)continue;
  el.querySelector('summary').addEventListener('click',()=>syncHelp(id,!el.open));
  el.addEventListener('toggle',()=>{if(unit&&record&&el.isConnected)syncHelp(id,el.open);});
 }
}
function changeStage(n){
 if(!ensureCurrent()||!save())return;
 if(n===0&&window.StereoInvestigations){stage=0;record.taskFirst.stageZeroTask=false;record.journeyVersion=1;if(record.currentTaskKey)markAssisted();}
 else if(n===0||n===3){stage=4;record.taskFirst.helpOpen=true;record.taskFirst[n===0?'theoryOpen':'guideOpen']=true;markAssisted();}
 else {stage=n;if((n===2||n===5)&&(record.currentTaskKey||!window.StereoInvestigations))markAssisted();}
 if(!save('step'))return;render();window.scrollTo(0,0);
}
function checkFinal(){
 if(!ensureCurrent())return;const input=document.getElementById('answer'),f=document.getElementById('feedback'),a=input.value.trim(),t=task();record.taskFirst.mainDraft=input.value;record.draft=input.value;
 if(!a){f.textContent='Впиши ответ на вопрос над полем.';f.className='feedback error';save();return;}
 // A script-triggered native disclosure must not race an immediate submission.
 if(document.getElementById('task-help').open)markAssisted();
 const verdict=Answer.inspect(response(t,a),t.a);if(verdict.kind==='empty'||verdict.kind==='invalid'){f.textContent=verdict.message;f.className='feedback error';save();return;}
 const ok=verdict.kind==='correct',first=!record.checked;record.checked=true;if(first)record.attempts++;
 if(ok){if(first&&!record.assisted&&!record.repeatedTask)record.independent++;f.textContent=record.repeatedTask?'Верно. Это условие уже открывалось; повтор решён без нового самостоятельного зачёта.':!record.assisted?(first?'Верно с первой попытки без подсказки. Засчитан самостоятельный вариант.':'Ответ верный. Этот вариант уже учтён.'):'Верно после исправления или с подсказкой. Возьми другой вариант для самостоятельной проверки.';f.className='feedback good';}
 else{record.assisted=true;record.taskFirst.errors=(record.taskFirst.errors||0)+1;f.textContent=(record.taskFirst.errors>=2?'Две содержательные попытки: можно открыть помощь по шагам. ':'')+'Пока неверно. '+StereoTasks.advice(unit.task,record.seed,t,a);f.className='feedback error';}
 document.querySelector('.stage-status').textContent='Первые самостоятельные решения новых условий: '+record.independent+'.';
 if(!save(ok?'solved':'attempt')){f.textContent='Результат этого окна не сохранён: открой сохранённую версию выше.';document.querySelector('.stage-status').textContent='Сохранённый результат не изменён.';}
}
function checkStep(){
 if(!ensureCurrent())return;const input=document.getElementById('step-answer'),a=input.value.trim(),f=document.getElementById('step-feedback'),t=task();record.taskFirst.stepDraft=input.value;markAssisted();
 if(!a){f.textContent='Впиши ответ на вопрос этого шага.';f.className='feedback error';save();return;}
 if(record.taskStep>=t.steps.length)return;
 const verdict=Answer.inspect(response(t,a,record.taskStep),t.steps[record.taskStep].a);if(verdict.kind==='empty'||verdict.kind==='invalid'){f.textContent=verdict.message;f.className='feedback error';save();return;}
 if(verdict.kind==='correct'){
  record.taskStep++;record.taskFirst.stepDraft='';if(record.taskStep===t.steps.length)record.guided=true;if(!save('solved'))return;
  document.getElementById('task-guide-body').innerHTML=guidedBody(t);StereoMath.formatFractions(document.getElementById('task-guide-body'));taskViewer?.setStep(activeStep());
 }else{f.textContent='Пока неверно. '+StereoTasks.advice(unit.task,record.seed,t,a,record.taskStep);f.className='feedback error';save('attempt');}
}
root.addEventListener('input',event=>{
 const el=event.target;
 if(el.id==='course-search'){
  const normalize=value=>value.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
  const query=normalize(el.value),point=query.match(/^(?:(?:п(?:ункт)?\.?|№)\s*)?(\d+)$/u);
  let count=0;
  for(const card of root.querySelectorAll('.card')){
   const id=card.querySelector('[data-unit]').dataset.unit,u=C.units.find(u=>u.id===id);
   card.hidden=point?!u.points.includes(Number(point[1])):!normalize(card.textContent).includes(query);
   if(!card.hidden)count++;
  }
  root.querySelectorAll('.chapter').forEach(ch=>ch.hidden=!ch.querySelector('.card:not([hidden])'));
  const status=root.querySelector('#search-result');status.hidden=!query;
  status.textContent=count?'Найдено тем: '+count+'.':'Такой темы нет. Введи номер пункта от 1 до 99 или часть названия темы.';
  return;
 }
 // The investigation saves its own controls synchronously. A second delayed
 // write would advance the revision after another tab has recovered this draft.
 if(!record||el.closest('#topic-investigation'))return;
 if(el.id==='answer'){document.getElementById('feedback').textContent='';record.taskFirst.mainDraft=el.value;record.draft=el.value;}
 if(el.id==='step-answer'){document.getElementById('step-feedback').textContent='';record.taskFirst.stepDraft=el.value;}
 if(el.id==='observation')record.observation=el.value;
 if(el.id==='written')record.written=el.value;
 later();
});
root.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.dataset.unit){open(b.dataset.unit);return;}
 if(b.dataset.stage!==undefined){changeStage(+b.dataset.stage);return;}
 const a=b.dataset.action;if(a==='home')return home();if(a==='export')return download();if(a==='reports')return reports();if(!unit||!ensureCurrent())return;
 if(a==='trace-section'&&unit.id==='sections'){
  changeStage(1);
  const heading=document.getElementById('sketch-title');
  heading?.focus({preventScroll:true});heading?.scrollIntoView({block:'start'});return;
 }
 if(b.dataset.proof!==undefined){
  const i=Number(b.dataset.proof),count=record.proofDone.length,step=proof().steps[count];
  const feedback=document.getElementById('proof-feedback'),panel=document.getElementById('reason');
  pending=null;panel.replaceChildren();
  if(i!==count){
   proofViewer?.setStep(count-1);
   feedback.textContent=(i<0?'Проверь это утверждение по условию. ':'К этому выводу вернёмся позже. ')+step.question;
   feedback.className='feedback error';save('proof-error');return;
  }
  pending=i;proofViewer?.setStep(i);feedback.textContent='';
  const reasons=proofOrder([step.reason,...step.wrongReasons].map((text,id)=>({text,id})),'reason',i);
  panel.innerHTML='<div class="reason-panel"><strong tabindex="-1">Почему выбранный шаг верен?</strong><div class="proof-options">'+reasons.map(r=>'<button data-action="'+(r.id?'bad-reason':'good-reason')+'">'+E(r.text)+'</button>').join('')+'</div></div>';
  formatProofChoices(panel);panel.querySelector('strong').focus();
 }
 if(a==='bad-reason'&&pending!==null){
  const f=document.getElementById('proof-feedback');
  f.textContent='Проверь, объясняет ли это основание выбранный переход. '+proof().steps[pending].question;
  f.className='feedback error';save('proof-error');
 }
 if(a==='good-reason'&&pending!==null&&pending===record.proofDone.length){
  record.proofDone.push('s'+pending);record.proof=record.proofDone.length===proof().steps.length;
  if(save('proof-step')){render();document.querySelector('#proof-question,.proof-problem [data-stage="5"]')?.focus();}
 }
 if(a==='reset-proof'){record.proofRun=(record.proofRun||0)+1;record.proofDone=[];record.proof=false;if(save())render();}
 if(a==='independent'||a==='new'){if(nextTask())render();}
 if(a==='help'){const el=document.getElementById('task-help');el.open=!el.open;syncHelp('task-help',el.open);if(el.open&&window.innerWidth<861)el.scrollIntoView({block:'nearest'});}
 if(a==='close-help'){const el=document.getElementById('task-help');el.open=false;syncHelp('task-help',false);document.getElementById('answer').focus();}
 if(a==='finish'){
  record.complete=record.guided&&record.moved&&record.observation.trim().length>=10;if(!save('finish'))return;
  document.getElementById('finish-result').innerHTML='<div class="callout"><strong id="success">Итог занятия сохранён.</strong><p>Самостоятельных первых попыток: '+record.independent+'. '+(record.written.trim()?'Письменная работа сохранена для проверки учителем.':'Письменную работу можно дописать позже.')+'</p><p>Позже реши новый вариант и восстанови объяснение без карточек.</p></div>';
 }
});
root.addEventListener('submit',event=>{if(!['answer-form','step-answer-form'].includes(event.target.id))return;event.preventDefault();if(event.target.id==='answer-form')checkFinal();else checkStep();});
function download(){if(!save())return;StereoStore.download(store.export(),'stereometry-progress.json');}
document.getElementById('export-progress').onclick=download;document.getElementById('home').onclick=home;
root.addEventListener('change',async event=>{
 if(event.target.id!=='import'&&event.target.id!=='reports-files')return;
 const report=event.target.id==='reports-files';
 for(const f of event.target.files){try{if(f.size>8e6)throw Error('Слишком большой файл');const raw=JSON.parse(await f.text());if(report)renderReport(StereoStore.validate(raw,C.units.map(u=>u.id)),f.name);else{store.import(raw);home();}}catch(err){notice.hidden=false;notice.textContent='Не удалось прочитать файл: '+err.message;}}
});
function reports(){if(!save())return;destroyViewers();root.innerHTML='<div class="workspace"><button data-action="home">← Карта</button><h1>Работы учеников</h1><section class="panel"><p>Выберите файлы прогресса. Тексты и результаты читаются локально, без отправки на сервер.</p><label>Файлы работ<input id="reports-files" type="file" accept=".json,application/json" multiple></label><p>Разбор с опорой и самостоятельная первая попытка учитываются отдельно. Письменные доказательства проверьте по условиям, построениям, основаниям и полноте вывода.</p></section><div id="reports-output"></div></div>';renderReport(store.export(),'Этот браузер');}
function renderReport(d,name){const el=document.createElement('section');el.className='panel';el.style.marginTop='20px';el.innerHTML='<h2>'+E(name)+'</h2>'+Object.entries(d.units).map(([id,r])=>'<details><summary>'+E(C.units.find(u=>u.id===id).title)+' · самостоятельно '+r.independent+' / попыток '+r.attempts+'</summary><p>Разбор: '+(r.guided?'пройден':'не закончен')+'. Цепочка: '+(r.proof?'собрана':'не закончена')+'.</p>'+(r.investigation?'<h3>Предметное исследование</h3><p>Вывод: '+(r.investigation.completed?'проверен':'ещё не проверен')+'. Попыток: '+r.investigation.attempts+'. Помощь: '+(r.investigation.helped?'открывалась':'не открывалась')+'.</p><p class="report-note">'+E(r.investigation.observation||'Нет записи')+'</p>':'')+'<h3>Наблюдение свободной лаборатории</h3><p class="report-note">'+E(r.observation||'Нет записи')+'</p>'+previousWork(r)+'<h3>Рассуждение</h3><p class="report-note">'+E(r.written||'Нет записи')+'</p></details>').join('');document.getElementById('reports-output').appendChild(el);}

const returnRoutes={ege15:['../ege-profil/atanasyan-10-11/index.html#route','← К маршруту задания №14'],ege3:['../ege-profil/start/index.html#exam/3','← К заданию №3 ЕГЭ']};
const routeName=new URLSearchParams(location.search).get('route');
const returnRoute=Object.hasOwn(returnRoutes,routeName)?returnRoutes[routeName]:null;
if(returnRoute){const link=document.createElement('a');link.href=returnRoute[0];link.textContent=returnRoute[1];document.querySelector('.toplinks').prepend(link);}
let start='';try{start=decodeURIComponent(location.hash.slice(1));}catch(_){}
if(C.units.some(u=>u.id===start))open(start);else home();
})();
