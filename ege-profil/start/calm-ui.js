(function(root){'use strict';
const KEY='mathexam.profileCalmPreferences.v1';
function create(A){
 const {lessons,state,main,shell,esc,format,questionInput,save}=A,byId=new Map(lessons.map(l=>[l.id,l])),D=root.ProfileCalmData;
 let storage;try{storage=A.storage||localStorage;}catch(_){storage={getItem(){throw Error();}};}
 const remote=()=>!!A.isApplyingRemoteState?.();
 let warning='',blocked=false,prefs={version:1,enabled:false,examples:{},micro:{}};
 try{const raw=storage.getItem(KEY);if(raw){const v=JSON.parse(raw);if(v.version!==1||typeof v.enabled!=='boolean'||!v.examples||!v.micro)throw Error();prefs={version:1,enabled:v.enabled,examples:{},micro:{}};for(const [id,n]of Object.entries(v.examples))if(byId.has(id)&&Number.isInteger(n)&&n>=0&&n<15)prefs.examples[id]=n;for(const [k,vv]of Object.entries(v.micro).slice(-100))if(vv&&Array.isArray(vv.answers)&&typeof vv.draft==='string')prefs.micro[k]={answers:vv.answers.slice(0,4).map(String),draft:vv.draft.slice(0,200),...(A.shared?{feedback:vv.feedback||'none'}:{})};}}catch(_){blocked=true;warning='Настройки спокойного вида не удалось прочитать. Прежние данные сохранены без изменений.';}
 const ordered=D.exams.map(e=>byId.get(e.entry)).concat(lessons.filter(l=>!D.exams.some(e=>e.entry===l.id)));
 const checkpoint=root.ProfileCheckpoint.create(ordered,storage,state,root.ProfileExamMap);
 function persist(){if(blocked||remote())return;try{storage.setItem(KEY,JSON.stringify(prefs));}catch(_){warning='Настройки и мелкие действия сейчас сохраняются только до закрытия страницы. Основные шаги можно скачать в отчёте.';}}
 function apply(){document.body.classList.toggle('calm-view',prefs.enabled);const toggle=document.getElementById('calm-toggle');if(toggle){toggle.setAttribute('aria-pressed',String(prefs.enabled));toggle.textContent=prefs.enabled?'Спокойный вид: включён':'Спокойный вид';}}
 function setEnabled(value){if(!remote()){prefs.enabled=value;persist();}apply();}
 function bindToggle(){const toggle=document.getElementById('calm-toggle');if(toggle)toggle.onclick=()=>{setEnabled(!prefs.enabled);A.route();};apply();}
 function lessonStatus(id){const r=state.record(id);if(r.independent.length<2&&state.canAdvance?.(id))return 'Закреплено на знакомых задачах';return r.independent.length?`Самостоятельно на новых условиях: ${r.independent.length}`:r.guided.length?'Есть работа с опорой':'Можно начать по шагам';}
 function studyLink(id){
  const session=state.data.sessions[id+':guided'];
  return '<a class="button" href="#learn/'+esc(id)+'">'+(session&&!session.done?'Продолжить по шагам':'Решать по шагам')+'</a>';
 }
 function item(id,practice=false){
  const l=byId.get(id);if(!l)return '';
  const session=state.data.sessions[id+':independent'];
  const action=!practice?'<a class="button quiet" href="#lesson/'+id+'">Вспомнить правило</a>':
   '<div class="actions">'+(A.shared?'':studyLink(id))+'<a class="button quiet" href="#practice/'+id+'/independent" data-next-lesson="'+id+'" data-next-mode="independent" data-next-fresh="'+String(!!session?.done)+'">'+(session&&!session.done?'Продолжить самостоятельно':'Самостоятельно')+'</a></div>';
  return '<article class="readiness-card"><div><h3>'+esc(l.title)+'</h3><p>'+lessonStatus(id)+'</p></div>'+action+'</article>';
 }
 function nextChoice(e){
  if(root.ProfileJourney)return root.ProfileJourney.choose({lessons,state,exam:e,exams:[...D.official,...D.extras]});
  const id=e?.entry||D.exams[0].entry,s=state.data.sessions[id+':independent'];
  return {lessonId:id,mode:'independent',href:'#practice/'+id+'/independent',label:s&&!s.done?'Продолжить задачу':'Попробовать задачу',reason:'',fresh:!!s?.done};
 }
 function choiceLink(choice,exam){
  const id=choice.lessonId;
  // The exam link still opens its separate, unseen pool. On a new topic
  // put an explicit learning path first, without starting either attempt.
  const learn=!A.shared&&id&&choice.mode==='independent'&&choice.kind==='next'&&!root.ProfileJourney.lessonSummary(byId.get(id),state).started;
  const action='<a class="'+(learn?'text-link':'button')+'" '+(exam?'data-exam-start="'+(exam.number||exam.id)+'"':'data-journey-start')+' href="'+esc(choice.href)+'"'+(id?' data-next-lesson="'+esc(id)+'" data-next-mode="'+esc(choice.mode)+'" data-next-fresh="'+String(choice.fresh)+'"':'')+'>'+esc(choice.label)+'</a>';
  return learn?'<div class="actions">'+studyLink(id)+'<span class="small">Самостоятельно · '+action+'</span></div>':action;
 }
 function startLink(e){return choiceLink(nextChoice(e),e);}
 function bindStarts(){for(const link of main.querySelectorAll('[data-next-lesson]'))link.onclick=()=>{
  if(remote())return;const id=link.dataset.nextLesson,mode=link.dataset.nextMode;if(byId.has(id)&&['guided','plan','independent'].includes(mode)){
   // Another tab may have started this next condition since the link rendered.
   const current=state.start(id,mode,false);
   if(link.dataset.nextFresh==='true'&&current.done)state.start(id,mode,true);
  }
 };}
 function secondPart(){
  if(!root.ProfileSecondPart)return root.ProfileCourse.card16();
  return '<section class="journey-section" aria-labelledby="second-part-title"><div class="journey-section-title"><p class="eyebrow">Развёрнутое решение</p><h2 id="second-part-title">Вторая часть · №13–19</h2><p>Для экзамена нужен обоснованный письменный ответ. Здесь доступны учебные маршруты и подготовительные упражнения; их формат указан в каждой карточке.</p><p><a href="/ege-profil/part-two/index.html#progress">Мой прогресс второй части →</a></p></div><div class="exam-grid second-part-grid">'+root.ProfileSecondPart.items.map(e=>{
   const p=root.ProfileSecondPart.progress(e,storage);
   return '<article class="exam-card" data-course-extra="'+e.number+'"><span class="exam-number">'+e.number+'</span><h2>'+esc(e.title)+'</h2><p>'+esc(e.goal)+'</p><p class="course-coverage">'+esc(e.coverage)+'</p><p class="small course-card-status">'+(e.number===16?'Финансовая подготовка: ':'Прежние материалы: ')+esc(p.text)+'</p><div class="exam-card-actions"><a class="button" href="'+esc(e.href)+'">Открыть маршрут</a></div>'+(p.detail?'<details class="course-progress-detail"><summary>Как считается результат</summary><p>'+esc(p.detail)+'</p></details>':'')+'</article>';
  }).join('')+'</div></section>';
 }
 function extraTopics(){
  const items=[...D.extras,...(root.ProfileSecondPart?.extras||[])];
  return '<section class="journey-section" aria-labelledby="extra-topics-title"><h2 id="extra-topics-title">Дополнительные темы</h2><p>Эти материалы сохраняются для расширенной подготовки. У них нет отдельного номера в официальной карте экзамена.</p><div class="exam-grid">'+items.map(e=>'<article class="exam-card" data-extra-topic="'+esc(e.id)+'"><h3>'+esc(e.title)+'</h3><p>'+esc(e.goal||e.coverage||'Дополнительная практика')+'</p><a class="button quiet" href="'+esc(e.href||D.hash(e))+'">Открыть тему</a></article>').join('')+'</div></section>';
 }
 function overview(){
  if(!root.ProfileJourney)return '';
  const summary=root.ProfileJourney.summarize(lessons,state),next=nextChoice();
  const partial=summary.topics.filter(t=>t.independent>0&&!t.mastered).length;
  return '<section class="journey-next" aria-label="Следующий шаг"><div><p class="eyebrow">Ваш следующий шаг</p><h2>'+esc(byId.get(next.lessonId)?.title||next.label)+'</h2><p>'+esc(next.reason)+'</p></div>'+choiceLink(next)+'</section><div class="journey-progress-summary" aria-label="Результаты основной программы"><a class="journey-progress-metric" href="#progress"><strong>'+summary.mastered+' / '+summary.total+'</strong><span>тем: две новые задачи самостоятельно</span></a><a class="journey-progress-metric" href="#progress"><strong>'+partial+'</strong><span>тем: первый самостоятельный успех</span></a><a class="journey-progress-metric" href="#progress"><strong>'+summary.practiced+'</strong><span>тем с завершённой практикой</span></a></div><p class="small journey-metric-note">Сводка основной программы. Отдельные курсы второй части показывают свои результаты ниже. <a href="#progress">Открыть подробности →</a></p>';
 }
 function vectorRoute(e,starters,next){
  const completed=starters.filter(l=>root.ProfileJourney.starterProgress(l,state)===3).length;
  const examWork=e.lessonIds.some(id=>state.data.records[id]?.attempts||['guided','plan','independent'].some(mode=>{
   const attempt=state.data.sessions[id+':'+mode];return attempt&&(attempt.draft||attempt.answers.length||attempt.done);
  }));
  const ready=completed===starters.length;
  const first=starters.find(l=>root.ProfileJourney.starterProgress(l,state)<3);
  const stages=starters.map(l=>{
   const count=root.ProfileJourney.starterProgress(l,state);
   return '<li><a href="#lesson/'+l.id+'">'+esc(l.title).replace('противоположные','противо&shy;положные')+'</a><span class="small"> · '+(count===3?'пройдено':count+' из 3 задач')+'</span></li>';
  }).join('');
  const savedExam=next.kind==='resume'&&e.lessonIds.includes(next.lessonId);
  const classroom=A.board?.('#exam/2','Задачи ЕГЭ на доске с преподавателем');
  shell('<p class="breadcrumb"><a href="#calm">← Весь маршрут профиля</a></p><section class="lesson-head" data-vector-basics-entry><p class="eyebrow">ЕГЭ профиль · №2</p><h1>Векторы с нуля</h1><p class="lead">'+esc(e.goal)+'</p>'+
   (savedExam&&first?choiceLink({href:'#lesson/'+first.id,label:'Продолжить изучение основ'},e)+'<p><a id="exam-start" href="'+esc(next.href)+'">Вернуться к сохранённой задаче ЕГЭ</a></p>':choiceLink(next,e)+'<p class="small">'+esc(next.reason)+'</p>')+'</section>'+
   '<section class="panel" aria-labelledby="vector-basics-title"><h2 id="vector-basics-title">Основы векторов</h2><p><strong>'+completed+' из '+starters.length+' тем пройдено</strong>. В каждой теме три задачи по шагам с чертежом.</p><ol class="plain-steps">'+stages+'</ol></section>'+
   '<details class="panel calm-start-help"><summary>Если решение не получается</summary><p>Открой подсказку в задаче. Посмотри, где начинается стрелка и куда указывает её наконечник. Каждый проверенный шаг остаётся на экране.</p></details>'+
   '<details class="panel calm-number-foundations"><summary>Вспомнить координаты, знаки и корни</summary>'+e.prerequisites.map(id=>item(id)).join('')+'</details>'+
   (ready||examWork?'<section class="panel" data-vector-exam-practice><h2>Задачи ЕГЭ №2</h2>'+e.lessonIds.map(id=>item(id,true)).join('')+'</section>'+root.ProfileCourse.resourcesFor(e)
     :'<p class="small">Задачи ЕГЭ №2 откроются после тренировки по основам.</p>')+(classroom?'<p>'+classroom+'</p>':''));
  bindStarts();
 }
 // An ungraded prediction. All layers come from the same unit grid.
 function layers(){
  const hero=main.querySelector('.lesson-head');
  if(!hero||A.shared)return;
  const sheet=document.createElement('section');
  sheet.className='box-study';
  sheet.setAttribute('aria-label','Как высота влияет на объём');
  sheet.innerHTML=`<div class="layer-image"></div><div class="layer-question"><p>Проверь на модели</p>
    <h2>Удвоим только высоту. Во сколько раз вырастет объём?</h2>
    <div class="layer-answers">${[2,4,8].map(n=>`<button type="button" data-factor="${n}">В ${n} ${n===8?'раз':'раза'}</button>`).join('')}</div>
    <div role="status">Основание остаётся прежним. Один слой состоит из 4 × 3 кубиков.</div></div>`;
  const picture=sheet.firstElementChild, note=sheet.querySelector('[role=status]');
  function draw(h){
   // Project all three visible faces, separating the original and added layers.
   const pt=(x,y,z)=>[37+44*x+31*y,168+12*x-18*y-33*z].join(',');
   const face=(a,b,c,d,fill)=>`<polygon points="${[a,b,c,d].join(' ')}" fill="${fill}" stroke="#144d51" stroke-width="1.4" stroke-linejoin="round"/>`;
   let mesh='';
   for(let z=0;z<h;z++){
    for(let x=0;x<4;x++)mesh+=face(pt(x,0,z),pt(x+1,0,z),pt(x+1,0,z+1),pt(x,0,z+1),z<2?'#61bcad':'#ffbf70');
    for(let y=0;y<3;y++)mesh+=face(pt(4,y,z),pt(4,y+1,z),pt(4,y+1,z+1),pt(4,y,z+1),z<2?'#238f87':'#d87a3b');
   }
   for(let x=0;x<4;x++)for(let y=0;y<3;y++)mesh+=face(pt(x,y,h),pt(x+1,y,h),pt(x+1,y+1,h),pt(x,y+1,h),h===2?'#cef0d8':'#ffdc9f');
   picture.innerHTML=`<svg viewBox="0 -36 344 293" role="img" aria-label="В основании 4 на 3 кубика. Число слоёв по высоте — ${h}.">
    <ellipse cx="174" cy="199" rx="139" ry="21" fill="#0c282e" opacity=".46"/>${mesh}
    <path d="M23 168v-${33*h}m-5 0h10M18 168h10" fill="none" stroke="#a5ddd1" stroke-width="1.5"/>
    <g fill="#fff7df" text-anchor="middle" font-size="19" font-weight="650"><text x="10" y="${174-16.5*h}">${h}</text><text x="122" y="220">4</text><text x="276" y="211">3</text></g></svg>`;
  }
  draw(2);
  sheet.addEventListener('click',event=>{
   const pick=event.target.closest('[data-factor]');
   if(!pick)return;
   const n=Number(pick.dataset.factor);
   for(const b of sheet.querySelectorAll('[data-factor]'))b.setAttribute('aria-pressed',String(b===pick));
   draw(n===2?4:2);
   note.textContent=n===2?'Верно. К двум слоям прибавились ещё два таких же. В каждом по 12 кубиков, так что вместо 24 стало 48.':
     n===4?'Вчетверо объём вырос бы при удвоении двух измерений. Здесь меняется только число слоёв. Сравни четыре слоя с двумя.':
     'Восемь получается при удвоении всех трёх измерений. Проверь, изменилось ли число кубиков в нижнем слое.';
   if(n===2){
    const reset=document.createElement('button');reset.type='button';reset.textContent='Сравнить с исходной фигурой';
    reset.onclick=()=>{const old=reset.getAttribute('aria-pressed')==='true';draw(old?4:2);reset.setAttribute('aria-pressed',String(!old));reset.textContent=old?'Сравнить с исходной фигурой':'Показать добавленные слои';};
    note.append(reset);
   }
  });
  const text=document.createElement('div');text.className='layer-intro';
  text.append(...hero.childNodes);hero.classList.add('stereo-welcome');hero.append(text,sheet);
 }
 function route(number,{preserveView=false}={}){
  if(!preserveView)setEnabled(true);
  const e=typeof number==='object'&&number?number:D.fromLegacy(number);
  if(e){
   const next=nextChoice(e),starters=(e.starterIds||[]).map(id=>byId.get(id)).filter(Boolean);
   if(starters.length&&root.ProfileJourney)return vectorRoute(e,starters,next);
   const currentLabel=D.label(e),numbered=!!e.number;
   const classroom=e.part===1?A.board?.(D.hash(e),'Открыть на общей доске'):'';
   const related=e.aggregate?'<p class="note">Эта старая ссылка сохраняет все прежние темы. Отдельно доступны <a href="#fipi/2027/8">№8 · производная и первообразная</a> и <a href="#fipi/2027/12">№12 · наибольшее и наименьшее значение</a>.</p>':'';
   shell('<p class="breadcrumb"><a href="#calm">← Весь маршрут профиля</a></p><section class="lesson-head"><p class="eyebrow">ЕГЭ профиль · '+esc(currentLabel)+'</p><h1>'+esc(e.title)+'</h1><p class="lead">'+esc(e.goal)+'</p>'+choiceLink(next,e)+'<p class="small">'+esc(next.reason||'Выполните первый шаг и проверьте его. Для самостоятельного решения откроется другое условие.')+'</p>'+(e.coverage?'<p class="course-coverage">'+esc(e.coverage)+'</p>':'')+(classroom?'<p>'+classroom+'</p>':'')+'</section>'+related+'<details class="panel calm-start-help"><summary>Если решение не получается</summary><ol class="plain-steps"><li>Вспомните только нужное правило школьной математики или тригонометрии.</li><li>Вернитесь к той же задаче: условие и введённый ответ сохранятся.</li><li>После разбора попробуйте другое условие самостоятельно.</li></ol><p>Проходить весь школьный курс перед заданиями ЕГЭ не нужно.</p><a href="#example/'+e.entry+'">Посмотреть разобранный образец</a></details><details class="panel calm-number-foundations"><summary>Вспомнить основу, если трудно</summary>'+e.prerequisites.map(id=>item(id)).join('')+'</details>'+(e.legacyNumber===8?'<details class="panel calm-trig-foundations"><summary>Если трудно с тригонометрией</summary>'+D.trigFoundations.lessonIds.map(id=>item(id)).join('')+'</details>':'')+'<section class="panel"><h2>'+(numbered?'Все темы этого номера':'Все темы раздела')+'</h2><p>Попробуйте разные типы задач '+(numbered?'этого номера':'этой темы')+'.</p>'+e.lessonIds.map(id=>item(id,true)).join('')+'</section>'+root.ProfileCourse.resourcesFor(e)+'<a href="#checkpoint">Смешанная проверка первой части · №1–12</a>');
   if(e.number===3)layers();
   bindStarts();return;
  }
  const snap=checkpoint.snapshot(),onlySecond=number==='second';
  const firstPart='<section class="journey-section" aria-labelledby="first-part-title"><div class="journey-section-title"><p class="eyebrow">Краткий ответ</p><h2 id="first-part-title">Первая часть · №1–12</h2><p>Каждая линия разбита на темы. Можно продолжить текущую работу или выбрать другую.</p></div><div class="exam-grid full-course-grid">'+D.official.filter(e=>e.part===1).map(e=>{const done=e.lessonIds.filter(id=>state.record(id).independent.length>=2).length,recovered=e.lessonIds.filter(id=>state.record(id).independent.length<2&&state.canAdvance?.(id)).length;return '<article class="exam-card" data-calm-exam="'+e.number+'"><span class="exam-number">'+e.number+'</span><h2>'+esc(e.title)+'</h2><p>'+esc(e.goal)+'</p><progress value="'+done+'" max="'+e.lessonIds.length+'" aria-label="'+esc(e.title)+': темы с самостоятельным результатом"></progress><span class="small course-card-status">'+done+' из '+e.lessonIds.length+' тем: два новых самостоятельных условия'+(recovered?'<br>Закреплено на знакомых задачах: '+recovered:'')+'</span><div class="exam-card-actions">'+startLink(e)+'<a href="'+D.hash(e)+'">Все темы номера →</a></div></article>';}).join('')+'</div></section>';
  shell('<section class="lesson-head journey-head"><p class="eyebrow">ЕГЭ профиль · ФИПИ 2027</p><h1>Ваш маршрут к профильному ЕГЭ</h1><p class="lead">Продолжайте с сохранённого места или выберите тему на карте.</p><nav class="journey-tabs" aria-label="Разделы маршрута"><a href="#calm"'+(!number?' aria-current="page"':'')+'>Весь маршрут</a><a href="#calm/first"'+(number==='first'?' aria-current="page"':'')+'>Первая часть</a><a href="#calm/second"'+(onlySecond?' aria-current="page"':'')+'>Вторая часть</a><a href="#readiness">Вспомнить основу</a></nav></section>'+(!number?overview():'')+(!onlySecond?firstPart:'')+(number!=='first'?secondPart():'')+(!number?extraTopics():'')+(!onlySecond?'<section class="panel calm-check-entry"><h2>Смешанная проверка первой части · №1–12</h2><details class="calm-check-guide"><summary>Как проходит проверка</summary><p>По одному новому условию каждого номера первой части, в смешанном порядке. Без таймера. Название темы не подсказывает способ. Удобный вид, пауза и рисунки остаются.</p><p>Один такой круг не проверяет все возможные типы номера. В следующем круге выбираются другие ещё не открытые условия. Незаконченный круг по прежним учебным группам можно продолжить с сохранённого места.</p></details><a class="button" href="#checkpoint">'+(snap.round&&!snap.round.complete?'Продолжить проверку':'Открыть проверку')+'</a></section>':'')+'<p><a href="#readiness">При необходимости: выбрать школьную тему для повторения</a></p>'+(warning?'<p class="storage-warning" role="status">'+esc(warning)+'</p>':''));bindStarts();
 }
 function example(id){const l=byId.get(id);if(!l)return route();setEnabled(true);state.persist();const active=state.data.sessions[id+':independent']?state.start(id,'independent'):null;if(!remote()&&active&&!active.done&&!active.answers.length){active.assisted=true;}
  const t=l.tasks[0];if(!remote()){state.data.seen[t.id]=Math.max(1,state.data.seen[t.id]||0);save();}
  shell('<p class="breadcrumb"><a href="#lesson/'+id+'">← К теме</a></p><section class="lesson-head"><p class="eyebrow">Образец · чтение решения с помощью</p><h1>'+esc(l.title)+'</h1><p>Это показ решения. Самостоятельный результат проверим на другом условии.</p></section><section class="panel"><h2>Условие</h2><div class="task-condition">'+t.prompt+'</div>'+(root.ProfileTaskModels?.[t.id]?'<div id="example-model" aria-label="Рисунок к образцу"></div>':'')+'</section><section class="panel" id="worked-example"><h2>Разобранные шаги</h2><div id="example-solution"></div><div id="example-complete" hidden><p>Образец разобран. Теперь попробуйте решить задачу с опорой. Знакомое условие будет отмечено как повтор.</p><button class="button" id="example-practice" type="button">Решать по шагам</button></div></section>');
  let modelCleanup=()=>{};
  if(root.ProfileTaskModels?.[t.id])modelCleanup=root.ProfileTaskModels[t.id](document.getElementById('example-model'),t,{mode:'independent',strict:true,step:0,solved:false,completed:0,hideWalkthrough:true,onHelp(){}})||modelCleanup;root.ProfileSolutions?.formatFractions(document.getElementById('example-model'));
  function showExampleProgress(count,total){const done=count===total;document.getElementById('example-complete').hidden=!done;const next=main.querySelector('[data-solution-next]');if(next){if(done)next.removeAttribute('id');else next.id='example-next';}}
  const solutionCleanup=root.ProfileSolutions.mount(document.getElementById('example-solution'),t,{
   initialOpen:true,initialCount:(prefs.examples[id]||0)+1,nextId:'example-next',stepAttribute:'data-example-step',
   onHelp(){if(remote())return true;if(location.hash!=='#example/'+id)return false;state.persist();const current=state.data.sessions[id+':independent']?state.start(id,'independent'):null;if(current&&!current.done&&!current.answers.length){current.assisted=true;save();}return true;},
   onProgress(count,total){if(!remote()){prefs.examples[id]=count-1;persist();}showExampleProgress(count,total);}
  });
  A.trackBoardView?.('model',modelCleanup);A.trackBoardView?.('solution',solutionCleanup,value=>showExampleProgress(value.count,root.ProfileSolutions.steps(t).length));
  A.setCleanup(()=>{modelCleanup();solutionCleanup();});
  document.getElementById('example-practice').onclick=()=>{state.start(id,'guided',true);location.hash='practice/'+id+'/guided';};
 }

 function plan(l){const e=D.exams.find(e=>e.number===l.position),rows=e?.plan||['Назовите, что нужно найти.',l.vectorBasics?'Посмотрите, откуда и куда направлены стрелки.':'Выберите действие и выполните вычисление.','Проверьте результат по исходному условию.'];return '<section class="plan-support"><h2>Короткий план</h2><ol>'+rows.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p class="small">Это тренировка с опорой. Подставленные числа и результаты шагов здесь не показаны.</p></section>';}
 function micro(l,t,s,mode){
  if(!prefs.enabled||mode!=='guided')return;const qs=root.ProfileCalmMicro?.steps(t,s.step)||[];if(!qs.length||s.answers.length>s.step)return;
  const panel=document.createElement('section');panel.className='micro-support';panel.innerHTML='<button type="button" class="button quiet" id="micro-start">Разбить это действие на маленькие шаги</button>';document.querySelector('.current-question').prepend(panel);
  const key=t.id+'|'+s.started+'|'+s.step;let rec=prefs.micro[key]||{answers:[],draft:'',...(A.shared?{feedback:'none'}:{})};
  // Revalidate assistance values so stale content never skips a changed question.
  let valid=0;while(valid<rec.answers.length&&qs[valid]&&root.ProfileCheck.check(qs[valid].answer,rec.answers[valid],qs[valid].choices))valid++;rec.answers=rec.answers.slice(0,valid);
  function write(){prefs.micro[key]=rec;const keys=Object.keys(prefs.micro);if(keys.length>100)delete prefs.micro[keys[0]];persist();}
  function draw(){const index=rec.answers.length;for(const element of document.querySelectorAll('.current-question > .question,.current-question > #answer-form,.current-question > #feedback,.current-question > .next-actions'))element.hidden=index<qs.length;panel.innerHTML='<h2>Одно маленькое действие</h2><ol>'+qs.slice(0,index).map((q,i)=>'<li><span>'+q.prompt+'</span> <strong>'+esc(rec.answers[i])+'</strong></li>').join('')+'</ol>'+(index<qs.length?'<p class="small">Подготовка '+(index+1)+' из '+qs.length+'</p><p id="micro-question">'+qs[index].prompt+'</p><form id="micro-form">'+(qs[index].choices?'<label for="micro-answer">Выберите ответ</label><select id="micro-answer"><option value="">Выберите…</option>'+qs[index].choices.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select>':'<label for="micro-answer">Ответ</label><input id="micro-answer" type="text" maxlength="200" autocomplete="off">')+'<button class="button" type="submit">Проверить маленький шаг</button></form><p id="micro-feedback" role="status" aria-live="polite"></p>':'<p>Подготовительные действия выполнены. Теперь вернитесь к основному вопросу ниже.</p>');
   root.ProfileSolutions?.formatFractions(panel);
   if(index>=qs.length){if(!remote())document.getElementById('answer')?.focus({preventScroll:true});return;}
   const input=panel.querySelector('#micro-answer'),feedback=panel.querySelector('#micro-feedback'),question=qs[index];
   const messages={none:'',empty:'Сначала введите или выберите ответ.',format:'Не удалось прочитать число. Можно ввести дробь.',wrong:question.hint||'Вернитесь к данным этого маленького шага.'};
   function showFeedback(kind){feedback.textContent=messages[kind]||'';root.ProfileSolutions?.formatFractions(feedback);}
   input.value=rec.draft;input.setAttribute('aria-describedby','micro-question');
   if(!remote())input.focus({preventScroll:true});
   if(A.shared)showFeedback(rec.feedback);
   function readDraft(){
    if(A.shared&&!question.choices)input.value=input.value.slice(0,200).replace(/</g,'‹').replace(/>/g,'›');
    return input.value;
   }
   input.oninput=()=>{rec.draft=readDraft();if(A.shared){rec.feedback='none';showFeedback('none');}write();};
   panel.querySelector('#micro-form').onsubmit=e=>{
    e.preventDefault();const value=readDraft();
    let kind='wrong';
    if(!value.trim())kind='empty';
    else if(!question.choices&&!Number.isFinite(root.ProfileCheck.number(value)))kind='format';
    else if(root.ProfileCheck.check(question.answer,value,question.choices)){
     rec.answers.push(value);rec.draft='';if(A.shared)rec.feedback='none';write();draw();return;
    }
    if(A.shared){rec.draft=value;rec.feedback=kind;write();}showFeedback(kind);
   };
  }
  panel.querySelector('#micro-start').onclick=()=>{if(A.shared)write();draw();};
  if((A.shared&&Object.hasOwn(prefs.micro,key))||rec.answers.length||rec.draft)draw();
 }
 function warningText(){return [warning,checkpoint.warning].filter(Boolean).map(x=>'<p class="storage-warning" role="status">'+esc(x)+'</p>').join('');}
 function checkpointEntry(row,round){
  if(!root.ProfileExamMap)return D.fromLegacy(row.number);
  return root.ProfileCheckpoint.isCurrentRound(round)?root.ProfileExamMap.get(row.number):row.lessonId?root.ProfileExamMap.forLesson(row.lessonId):D.fromLegacy(row.number);
 }
 function checkpointLabel(row,round){const entry=checkpointEntry(row,round);return entry?D.label(entry):'Учебная тема';}
 function checkpointHref(row,round){const entry=checkpointEntry(row,round);return entry?D.hash(entry):'#calm';}
 function check(){setEnabled(true);let c=checkpoint.current();if(!c){checkpoint.startRound();c=checkpoint.current();}if(!c){shell('<h1>Проверка недоступна</h1>'+warningText()+'<a href="#calm">К учебному маршруту</a>');return;}
  const snap=checkpoint.snapshot();if(c.complete){const rows=snap.round.items;const correct=rows.filter(r=>r.submitted&&r.correct&&!r.assisted&&!r.unavailable).length;shell('<section class="panel" id="checkpoint-result"><p class="eyebrow">Итог смешанной проверки</p><h1>Что получилось без опор.</h1><p>'+correct+' из '+snap.summary.total+' условий решены с первой попытки без помощи. Это результат этого круга, а не освоение всех типов каждого номера.</p><ul>'+rows.map(r=>'<li>'+esc(checkpointLabel(r,snap.round))+': '+(r.unavailable?'не было нового условия':r.assisted?'разобрано с помощью':r.correct?'самостоятельно':'нужно повторение')+' · <a href="'+esc(checkpointHref(r,snap.round))+'">Учебный маршрут</a></li>').join('')+'</ul><div class="actions"><button type="button" class="button" id="checkpoint-again">Новый круг с другими условиями</button><button type="button" class="button quiet" id="checkpoint-export">Скачать отчёт проверки</button></div><p>После практики вернитесь к проверке в другой день. Дата каждого круга есть в отчёте.</p></section>'+warningText());document.getElementById('checkpoint-again').onclick=()=>{checkpoint.startRound(true);check();};document.getElementById('checkpoint-export').onclick=()=>A.download(JSON.stringify(checkpoint.export(),null,2),'profile-checkpoint.json');return;}
  if(c.unavailable){shell('<section class="panel"><h1>Новые условия закончились: '+esc(checkpointLabel(c,snap.round))+'.</h1><p>Знакомое условие не будет выдано за новую самостоятельную проверку. Этот номер останется без результата в текущем круге.</p><button type="button" class="button" id="checkpoint-next">Продолжить круг</button><p><a href="'+esc(checkpointHref(c,snap.round))+'">Повторять эту тему с опорой</a></p></section>'+warningText());document.getElementById('checkpoint-next').onclick=()=>{checkpoint.next(c.token);check();};return;}
  shell('<section class="practice-head"><div><p class="eyebrow">Смешанная проверка · '+(c.position+1)+' из '+c.total+'</p><h1>'+esc(checkpointLabel(c,snap.round))+'</h1></div><button type="button" class="button quiet" id="checkpoint-pause">Сделать паузу</button></section><section class="panel condition-panel"><h2>Условие</h2><div class="task-condition">'+c.task.prompt+'</div>'+(root.ProfileTaskModels?.[c.task.id]?'<div id="checkpoint-model" aria-label="Рисунок и данные к задаче"></div>':'')+'</section><section class="panel" id="checkpoint-solution" aria-label="Пошаговый разбор текущей задачи"></section><section class="panel"><form id="checkpoint-form">'+questionInput(c.task,c.draft)+'<button class="button" id="checkpoint-submit" type="submit" '+(c.submitted?'disabled':'')+'>Принять ответ</button></form><p id="checkpoint-feedback" role="status">'+(c.submitted?(c.assisted?'Ответ сохранён как работа с помощью.':c.correct?'Ответ верный. Самостоятельное условие засчитано.':'Ответ сохранён. Эту тему стоит повторить.'):'Проверяем первое решение. Если нужна помощь, можно перейти к разбору.')+'</p><div class="actions">'+(c.submitted?'<button class="button" type="button" id="checkpoint-next">Следующее задание →</button>':'')+'<button class="button quiet" type="button" id="checkpoint-help">Разобрать эту задачу</button></div></section>'+warningText());
  function recordHelp(){const after=checkpoint.help(c.token);if(after.token!==c.token||after.submitted!==c.submitted){check();return false;}document.getElementById('checkpoint-feedback').textContent=c.submitted?'Показано объяснение после принятого ответа. Результат не меняется.':'Открыта математическая помощь. Это условие сохранится как тренировка.';return true;}
  let modelCleanup=()=>{};if(root.ProfileTaskModels?.[c.task.id])modelCleanup=root.ProfileTaskModels[c.task.id](document.getElementById('checkpoint-model'),c.task,{mode:'independent',strict:true,step:0,solved:c.submitted,completed:c.submitted?1:0,hideWalkthrough:true,onHelp:recordHelp})||modelCleanup;root.ProfileSolutions?.formatFractions(document.getElementById('checkpoint-model'));
  const solutionCleanup=root.ProfileSolutions.mount(document.getElementById('checkpoint-solution'),c.task,{onHelp:recordHelp});
  A.setCleanup(()=>{modelCleanup();solutionCleanup();});
  const input=document.getElementById('answer');if(input){input.disabled=c.submitted;input.oninput=()=>{const after=checkpoint.persistDraft(input.value,c.token);if(after.token!==c.token||after.submitted!==c.submitted)check();};}
  document.getElementById('checkpoint-form').onsubmit=e=>{e.preventDefault();const shown=checkpoint.current();if(shown.token!==c.token||shown.submitted!==c.submitted){check();return;}if(c.submitted)return;const value=input?.value||'';if(!value.trim()||!Number.isFinite(root.ProfileCheck.number(value))){document.getElementById('checkpoint-feedback').textContent='Введите число, например 0,75 или 3/4. Это не считается ошибкой решения.';return;}checkpoint.submit(value,root.ProfileCheck.check,c.token);check();};
  const next=document.getElementById('checkpoint-next');if(next)next.onclick=()=>{checkpoint.next(c.token);check();};
  document.getElementById('checkpoint-help').onclick=()=>{const after=checkpoint.help(c.token);if(after.token!==c.token||after.submitted!==c.submitted){check();return;}state.remediate(c.lesson.id,c.task.id);A.setReturn('#checkpoint');location.hash='practice/'+c.lesson.id+'/guided';};
  document.getElementById('checkpoint-pause').onclick=()=>{location.hash='checkpoint-pause';};
 }
 function checkPause(){shell('<section class="panel"><h1>Можно сделать паузу.</h1><p>Условие и ваш введённый ответ сохранены. Ограничения времени нет.</p><a class="button" href="#checkpoint">Продолжить с того же места</a><p><a href="#calm">К маршруту</a></p></section>'+warningText());}
 function beforeRoute(page){if(['lesson','example','practice','repair','repair-task'].includes(page)){const s=checkpoint.snapshot();if(s.round&&!s.round.complete&&s.round.items[s.round.index]?.taskId&&!s.round.items[s.round.index]?.submitted)checkpoint.help();}}
 return {KEY,bindToggle,apply,setEnabled,enabled:()=>prefs.enabled,getBoardState:()=>JSON.parse(JSON.stringify(prefs)),route,example,plan,micro,check,checkPause,beforeRoute,checkpoint};
}
root.ProfileCalmUI={create,KEY};
})(globalThis);
