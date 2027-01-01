(function(){'use strict';
const lessons=globalThis.ProfileLessons||[],byId=new Map(lessons.map(l=>[l.id,l])),main=document.getElementById('main'),groups=[['foundations','00','Вспомнить нужную основу','Короткие темы по пробелам, без повторения всего курса'],['geometry','01','Планиметрия','Научиться видеть решение на чертеже'],['vectors','02','Векторы','От перемещения — к скалярному произведению'],['stereometry','03','Стереометрия','Увидеть основание, высоту и нужное сечение'],['trigonometry','04','Тригонометрия','Понять круг, координаты и знаки'],['algebra','05','Алгебра для экзамена','Уравнения, степени, корни и логарифмы'],['probability','06','Вероятность и случайные величины','Исходы, события и распределения'],['calculus','07','Производная','Наклон, изменение и экстремумы'],['functions','08','Функции и графики','Связать формулу с рисунком'],['applied','09','Прикладные и текстовые задачи','Из условия — в понятную запись'],['finance','10','Финансовые расчёты','Проценты, долг и платежи']];
const examMap=globalThis.ProfileExamMap;
const boardWrapper=[
 globalThis.ProfileExpressionsBoard, globalThis.ProfileStereoBoard, globalThis.ProfilePlanimetryBoard,
 globalThis.ProfileVectorsBoard, globalThis.ProfileProbabilityBoard, globalThis.ProfileRandomVariablesBoard,
 globalThis.ProfileEquationsBoard, globalThis.ProfileLogTrigBoard, ...(globalThis.ProfileFirstPartBoardAdapters||[])
].find(adapter=>adapter?.path===location.pathname);
const boardAdapter=boardWrapper&&boardWrapper.marker===document.body.dataset.profileBoard?boardWrapper:null;
if(!boardAdapter&&(boardWrapper||document.body.dataset.profileBoard||location.pathname==='/trainers/ege-profile-log-trig.html')){
 main.textContent='Совместный урок не загрузился. Обновите страницу, чтобы продолжить на общей доске.';main.inert=true;document.getElementById('calm-toggle').disabled=true;return;
}
const boardSession=boardAdapter?boardAdapter.create(lessons):null;
let applyingBoardState=false,boardNotifyTimer=null,boardNotify=()=>{},boardViews=new Map(),boardFeedback='none',boardHelp=null,boardConnectionWarning='';
let boardRenderFeedback=()=>{},boardRenderHint=()=>{},boardRenderHelp=()=>{};
// Keep selection for a new study link local to this page. The shared
// catalogue, the board and the saved-attempt format keep their own order.
function personalDrawings(id){
 if(boardSession)return;
 if(id==='fn-line')return globalThis.ProfileLinePractice;
 if(id==='fn-explog')return globalThis.ProfileLogarithmPractice;
 if(id==='calc-graph')return globalThis.ProfileSlopePractice;
 if(id==='fn-parabola')return globalThis.ProfileParabolaPractice;
 if(id==='fn-hyperbola')return globalThis.ProfileHyperbolaPractice;
 if(id.startsWith('vec-basics-'))return globalThis.ProfileVectorPractice?.[id];
}
const practiceCatalog=boardSession?lessons:lessons.map(lesson=>{
 const tasks=personalDrawings(lesson.id);
 return tasks ? {...lesson,tasks} : {...lesson};
});
function createState(){
 let result;try{result=ProfileState.create(practiceCatalog,boardSession?boardSession.storage:localStorage,{publicAttempts:!boardSession});}catch(_){result=ProfileState.create(practiceCatalog,{getItem(){throw Error();}},{publicAttempts:!boardSession});}
 if(boardSession){const persist=result.persist,start=result.start;result.persist=()=>applyingBoardState?true:persist();result.start=(id,mode,fresh)=>{if(!applyingBoardState)return start(id,mode,fresh);const session=result.data.sessions[id+':'+mode];if(!session||fresh)throw new TypeError('Remote render cannot start an attempt');return session;};}
 return result;
}
function trackBoardView(key,dispose,afterApply){if(boardSession)boardViews.set(key,{dispose,afterApply});return dispose;}
let cleanup=()=>{},returnToTask=null,state=createState(),calm;
if(!boardSession)try{const saved=sessionStorage.getItem('mathexam.profileReturn');returnToTask=validReturn(saved)?saved:null;}catch(_){}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(text,action,cls='button')=>'<button type="button" class="'+cls+'" id="'+action+'">'+text+'</button>';
function save(){if(applyingBoardState)return;state.persist();warn();}
function validReturn(hash){return hash==='#checkpoint'||/^#practice\/[a-z0-9-]+\/(guided|plan|independent)$/.test(hash||'');}
function setReturn(hash){if(applyingBoardState)return;hash=validReturn(hash)?hash:null;if(hash&&returnToTask)return;returnToTask=hash;if(boardSession)return;try{if(hash)sessionStorage.setItem('mathexam.profileReturn',hash);else sessionStorage.removeItem('mathexam.profileReturn');}catch(_){}}
function activeIndependent(l){state.persist();return state.data.sessions[l.id+':independent']?state.start(l.id,'independent'):null;}
function markHelp(s,mode,kind='support'){if(applyingBoardState)return;if(mode!=='independent'||!s.answers.length){s.assisted=true;if(!boardSession)state.noteHelp(s,kind);save();}}
function warn(){const box=document.getElementById('storage-warning'),message=[state.warning,diagnosticWarning,boardConnectionWarning].filter(Boolean).join(' ');box.hidden=!message;if(message)box.textContent=message;}
function board(hash,label='Открыть на доске'){if(boardSession||window.self!==window.top)return '';return '<a class="button quiet board-link" href="/trainers/trainer-board.html?trainer='+encodeURIComponent('/ege-profil/start/index.html'+(globalThis.ProfileRouteNav?.query()||'')+hash)+'">'+esc(label)+'</a>';}
function formatDisplay(container=main){globalThis.ProfileSolutions?.formatFractions(container);}
function mountSkills(){
 if(boardSession||!globalThis.ProfileSkillMap)return;
 const [page,id,mode]=location.hash.slice(1).split('/');
 if(page==='exam'||page==='calm'||page==='fipi'||page==='topic'){
  const entry=page==='fipi'&&id==='2027'?examMap?.get(Number(mode)):page==='topic'?examMap?.topic(id):null;
  const key=entry?(entry.legacyStart??entry.legacyPartTwo):/^\d+$/.test(id||'')?id:null;
  if(key!==null)ProfileSkillMap.mount(main.querySelector('.lesson-head,.exam-head,.inequalities-entry'),[String(key)]);
  return;
 }
 if(!['lesson','practice','example','repair'].includes(page))return;
 const lesson=byId.get(id);if(!lesson)return;
 const directlyMapped=lesson.vectorBasics?'2':String(lesson.position||'').match(/\d+/)?.[0];
 const relevant=globalThis.ProfileCalmData?.exams.filter(exam=>exam.lessonIds.includes(id)||exam.prerequisites.includes(id)).map(exam=>exam.number)||[];
 const keys=directlyMapped?[directlyMapped]:relevant;
 const target=main.querySelector('.focused-practice .task-panel,.lesson-head,.repair-panel,.complete,.result-panel')||main;
 ProfileSkillMap.mount(target,keys,{
  lesson:{title:lesson.title,skill:lesson.summary},
  beforeLeave:page==='practice'?()=>{
   const session=state.data.sessions[id+':'+mode];
   if(session&&!session.done)markHelp(session,mode);
  }:undefined
 });
}
function shell(html){cleanup();cleanup=()=>{};boardViews=new Map();boardFeedback='none';boardHelp=null;boardRenderFeedback=()=>{};boardRenderHint=()=>{};boardRenderHelp=()=>{};if(returnToTask&&location.hash===returnToTask)setReturn(null);main.innerHTML=(returnToTask?'<p class="return-to-task"><a href="'+esc(returnToTask)+'">← Вернуться на сохранённый шаг исходной задачи</a></p>':'')+html;formatDisplay();boardSession?.scopeLinks(main);globalThis.ProfileRouteNav?.render();mountSkills();warn();const h=main.querySelector('h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}window.scrollTo(0,0);}
function status(l){const r=state.record(l.id);if(r.independent.length>=2)return 'Две новые задачи самостоятельно';if(state.canAdvance(l.id))return 'Закреплено на знакомых задачах';const repeat=state.data.sessions[l.id+':independent'];if(repeat?.done&&repeat.familiar&&!repeat.wrong&&!repeat.assisted)return 'Повтор решён без подсказок';return r.independent.length?'Одна новая задача самостоятельно':r.guided.length?'Есть пошаговая практика':'Можно начать по шагам';}
function allCompleted(){return lessons.filter(l=>state.record(l.id).independent.length>=2).length;}
function home(){
 const next=lessons.find(l=>!state.canAdvance(l.id))||lessons[0];const nextHref=(next.group==='trigonometry'||['algebra-cosine','algebra-double-angle'].includes(next.id))?'#readiness':'#lesson/'+next.id;
 shell(readinessEntry()+'<aside class="first-three-entry"><a class="button" href="#part-one">Вся первая часть · выбрать номер →</a> <a class="button quiet" href="#exam/16">Неравенства второй части →</a></aside><section class="hero"><div><p class="eyebrow">ЕГЭ профиль · ФИПИ 2027</p><h1>Математика,<br>которую <em>понимаешь.</em></h1><p class="lead">Выберите тему. Разберите пример по шагам. Затем решите новое условие самостоятельно.</p><div class="actions"><a class="button" href="'+nextHref+'">'+(allCompleted()===lessons.length?'Повторить маршрут':lessons.every(l=>state.canAdvance(l.id))?'Выбрать тему для повторения':'Мой следующий урок')+' <span aria-hidden="true">→</span></a>'+board('#home')+'</div><p class="muted">'+allCompleted()+' из '+lessons.length+' тем: две новые самостоятельные задачи.</p></div><div class="hero-art" aria-hidden="true"><svg viewBox="0 0 320 310"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#d8dfeb" stroke-width=".7"/></pattern></defs><rect width="320" height="310" fill="url(#grid)"/><circle cx="158" cy="150" r="104" fill="#edf3ff" stroke="#3162d3" stroke-width="2"/><path d="M22 150H295M158 280V20" stroke="#8693ae"/><path d="M158 150L232 76L232 150Z" fill="#f8af65" fill-opacity=".35" stroke="#d67b28" stroke-width="2"/><path d="M158 150L232 76" stroke="#183967" stroke-width="3"/><circle cx="232" cy="76" r="7" fill="#3162d3"/><text x="196" y="173" fill="#315fd0">cos α</text><text x="242" y="120" fill="#a74764">sin α</text><text x="25" y="287" fill="#64718c" font-size="13">одна идея → несколько задач</text></svg></div></section><aside class="note"><h2>Урок и домашняя работа одним маршрутом</h2><p>Задания 1 и 2, затем начало тригонометрии. Шесть блоков с моделями и самостоятельной проверкой.</p><div class="actions"><a class="button" href="../lesson/index.html">Урок с репетитором</a><a class="button quiet" href="../homework/index.html">Домашка ученику</a></div></aside><section class="how"><span><b>1</b> Исследуй модель</span><span><b>2</b> Реши по шагам</span><span><b>3</b> Проверь себя</span></section><section class="route-list" aria-label="Учебный маршрут">'+groups.map(([id,n,title,sub])=>'<section class="topic-group" id="group-'+id+'"><div class="group-title"><span>'+n+'</span><div><h2>'+title+'</h2><p>'+sub+'</p></div></div>'+(id==='trigonometry'?'<aside class="note"><h3>От окружности к ЕГЭ — один последовательный курс</h3><p>Короткий маршрут помогает восстановить основы и перейти к экзаменационным выражениям. Подробные §§4–6 Мордковича доступны для дополнительного разбора.</p><a class="button" href="#readiness">Начать с основ тригонометрии →</a><p><a href="../trigonometry/index.html">Подробный курс тригонометрии</a></p></aside>':'')+'<div class="lesson-grid">'+lessons.filter(l=>l.group===id&&id!=='trigonometry'&&!['algebra-cosine','algebra-double-angle'].includes(l.id)).map(l=>'<a class="lesson-card" href="#lesson/'+l.id+'"><span class="position">'+position(l)+'</span><h3>'+esc(l.title)+'</h3><p>'+esc(l.summary)+'</p><span class="lesson-status">'+status(l)+' <span aria-hidden="true">↗</span></span></a>').join('')+'</div></section>').join('')+'</section><aside class="note"><b>Пошаговые темы для всей первой части и неравенств второй части.</b> Более широкие подборки и сохранённые варианты 2026 года доступны в <a href="../index.html">общем навигаторе</a>.</aside>');
}
function hasPractice(l){const r=state.record(l.id);return !!(r.guided.length||r.independent.length||['guided','plan','independent'].some(mode=>state.data.sessions[l.id+':'+mode]?.done));}
function readinessEntry(){return '<aside class="readiness-entry panel"><p class="eyebrow">Уже сдали ОГЭ, но есть пробелы?</p><h2>Начните с того, что нужно именно вам.</h2><p>12 коротких вопросов помогут выбрать повторение. Для тригонометрии есть отдельный короткий маршрут.</p><a class="button" href="#readiness">Подобрать начало →</a></aside>';}
const DIAGNOSTIC_KEY='mathexam.profileReadinessDiagnostic.v1';
let diagnostic=null,diagnosticWarning='',diagnosticBlocked=false;
function saveDiagnostic(){if(boardSession||diagnosticBlocked)return;try{localStorage.setItem(DIAGNOSTIC_KEY,JSON.stringify({version:1,checkIds:ProfileReadiness.checks.map(q=>q.id),...diagnostic}));}catch(_){diagnosticBlocked=true;diagnosticWarning='Не удалось сохранить проверку основы. Текущие ответы останутся до закрытия страницы.';}warn();}
if(!boardSession)try{const raw=localStorage.getItem(DIAGNOSTIC_KEY);if(raw){const v=JSON.parse(raw),ids=ProfileReadiness.checks.map(q=>q.id);if(v.version!==1||JSON.stringify(v.checkIds)!==JSON.stringify(ids)||!Number.isInteger(v.index)||v.index<0||v.index>ids.length||typeof v.accepted!=='boolean'||typeof v.draft!=='string'||v.draft.length>200||!v.results||typeof v.results!=='object'||Array.isArray(v.results))throw Error();const answered=ids.slice(0,v.index+(v.accepted?1:0));if(v.index===ids.length&&v.accepted||Object.keys(v.results).length!==answered.length||answered.some(id=>typeof v.results[id]!=='boolean'))throw Error();diagnostic={index:v.index,accepted:v.accepted,draft:v.draft,results:Object.fromEntries(answered.map(id=>[id,v.results[id]]))};}}catch(_){diagnosticBlocked=true;diagnosticWarning='Сохранение проверки основы не удалось прочитать. Оно оставлено без изменений; новую проверку можно пройти до закрытия страницы.';}
function readinessCards(ids){return ids.map(id=>{const l=byId.get(id);if(!l)return '';return '<article class="readiness-card"><div><h3>'+esc(l.title)+'</h3><p>'+status(l)+'</p></div><a class="button quiet" href="#lesson/'+id+'">'+(hasPractice(l)?'Повторить':'Разобрать')+'</a></article>';}).join('');}
function readiness(){
 const D=globalThis.ProfileReadiness,finished=diagnostic&&diagnostic.index>=D.checks.length;
 const recommended=finished?D.recommend(diagnostic.results):D.foundation;
 shell('<section class="lesson-head"><p class="eyebrow">От ОГЭ к профилю</p><h1>Знаете основу. Закроем пробелы.</h1><p class="lead">Не нужно начинать всю математику заново. Выберите короткую проверку или сразу откройте нужную тему.</p><div class="actions">'+button(diagnostic&&!finished?'Продолжить проверку':'Проверить основу · 12 вопросов','diagnostic-start')+'<a class="button quiet" href="#part-one">Выбрать номер ЕГЭ</a></div><p class="small">Без таймера и оценки. Можно ответить «Не помню». Вопросы, введённый ответ и рекомендации сохраняются в этом браузере. Можно сделать паузу и продолжить после обновления страницы.</p></section>'+
 (finished?'<section class="panel" id="diagnostic-result"><h2>Ваше начало</h2><p>'+Object.values(diagnostic.results).filter(Boolean).length+' из 12 вопросов решены с первой попытки. Это ориентир для повторения, а не прогноз балла ЕГЭ.</p>'+(recommended.length?'<p>Стоит разобрать:</p>'+readinessCards(recommended):'<p>По короткой проверке пробелов не обнаружено. Попробуйте самостоятельные задания выбранной темы.</p>')+'</section>':'<details class="panel"><summary>Выбрать пробел без проверки</summary>'+readinessCards(recommended)+'</details>')+
 '<section class="panel"><h2>Короткий маршрут по тригонометрии</h2><p>За один подход: одна тема, одна задача по шагам, затем новое условие самостоятельно. Если уверенно получается — переходите дальше.</p>'+readinessCards(D.trig)+'<p><a href="../trigonometry/index.html">Подробный курс с окружностью и дополнительными темами</a></p></section>'+
 D.routes.map(group=>'<details class="panel"><summary>'+esc(group.title)+'</summary><p>'+esc(group.text)+'</p>'+readinessCards(group.ids)+'</details>').join('')+
 '<aside class="note"><h2>После ошибки можно продолжать</h2><p>Разберите правило, закончите текущую задачу и возьмите новое условие. Ошибка не закрывает другие темы. В каждой теме три отдельных условия для проверки. Когда они закончатся, повторы будут отмечены как тренировка.</p><a href="#progress">Посмотреть работу и скачать отчёт</a></aside>');
 document.getElementById('diagnostic-start').onclick=()=>{if(!diagnostic||finished)diagnostic={index:0,results:{},accepted:false,draft:''};saveDiagnostic();location.hash='diagnostic';};
}
function diagnose(){
 const D=globalThis.ProfileReadiness;if(!diagnostic){diagnostic={index:0,results:{},accepted:false,draft:''};saveDiagnostic();}
 if(diagnostic.index>=D.checks.length){location.hash='readiness';return;}
 const q=D.checks[diagnostic.index];
 shell('<p class="breadcrumb"><a href="#readiness">← К маршруту</a></p><section class="panel diagnostic-panel"><p class="eyebrow">Короткая проверка · '+(diagnostic.index+1)+' из '+D.checks.length+'</p><h1>'+esc(q.title)+'</h1><div class="question">'+q.prompt+'</div><form id="diagnostic-form">'+questionInput(q,diagnostic.draft)+'<div class="actions"><button type="submit" class="button" id="diagnostic-check">Проверить</button>'+button('Не помню','diagnostic-skip','button quiet')+'</div></form><div id="diagnostic-feedback" class="feedback" role="status" aria-live="polite"></div><button type="button" class="button" id="diagnostic-next" hidden>Следующий вопрос →</button></section>');
 const input=document.getElementById('answer'),feed=document.getElementById('diagnostic-feedback'),next=document.getElementById('diagnostic-next');
 function show(){const ok=diagnostic.results[q.id]===true;feed.className='feedback '+(ok?'good':'bad');feed.textContent=(ok?'Верно. ':'Добавим тему для повторения. ')+q.why;input.disabled=true;document.getElementById('diagnostic-check').disabled=true;document.getElementById('diagnostic-skip').disabled=true;next.hidden=false;next.textContent=diagnostic.index===D.checks.length-1?'Показать мой маршрут →':'Следующий вопрос →';}
 input.oninput=()=>{diagnostic.draft=input.value.slice(0,200);saveDiagnostic();};
 document.getElementById('diagnostic-form').onsubmit=e=>{e.preventDefault();if(diagnostic.accepted)return;diagnostic.draft=input.value.slice(0,200);if(!input.value.trim()||!Number.isFinite(ProfileCheck.number(input.value))){feed.textContent='Введите число, например 0,75 или 3/4, либо выберите «Не помню». Это не считается ошибкой.';return;}diagnostic.results[q.id]=ProfileCheck.check(q.answer,input.value);diagnostic.accepted=true;saveDiagnostic();show();next.focus();};
 document.getElementById('diagnostic-skip').onclick=()=>{if(diagnostic.accepted)return;diagnostic.results[q.id]=false;diagnostic.accepted=true;saveDiagnostic();show();next.focus();};
 next.onclick=()=>{if(!diagnostic.accepted)return;diagnostic.index++;diagnostic.accepted=false;diagnostic.draft='';saveDiagnostic();diagnose();};if(diagnostic.accepted)show();
}
function prerequisiteIds(l){if(l.id==='geo-angles'&&!boardAdapter&&!boardSession)return [];const exact=globalThis.ProfileReadiness?.prerequisites[l.id];const exam=globalThis.ProfileCalmData?.exams.find(e=>e.number===l.position);return [...new Set(exact||exam?.prerequisites||[])].filter(id=>id!==l.id&&byId.has(id));}
function prerequisiteChoices(l){return prerequisiteIds(l).map(id=>'<p><a class="prerequisite-link" href="#lesson/'+id+'">'+esc(byId.get(id).title)+'</a></p>').join('');}
function prerequisiteLinks(l){const links=prerequisiteChoices(l);return links?'<section class="panel"><h2>Если мешает забытое правило</h2><p>Откройте только то, что сейчас нужно. Затем вернитесь к задаче.</p>'+links+'</section>':'';}
function difficultyHelp(l,mode,s,solved){
 if(!boardAdapter&&!boardSession&&l.id==='geo-angles'){
  return '<section id="difficulty-help" class="difficulty-help" '+(!s.wrong||solved?'hidden':'')+'><button type="button" class="button quiet" id="angle-current-help">Разобрать этот шаг</button></section>';
 }
 const here=!boardAdapter&&!boardSession?'<button type="button" class="button quiet" id="current-help">К подсказке этого шага</button>':'';
 return '<section id="difficulty-help" class="difficulty-help" '+(!s.wrong||solved?'hidden':'')+'>'+here+'<h2>Нужно вспомнить основу?</h2><p>Одна ошибка ещё не означает пробел. Можно исправить ответ или разобрать нужное правило:</p>'+prerequisiteChoices(l)+'<a class="difficulty-repair" href="#repair/'+l.id+'/'+mode+'">Разобраться с правилом этой задачи</a><p class="small">После повторения вернётесь к этой же задаче. Ответ и текущий шаг сохраняются.</p></section>';}
function position(l){const entry=examMap?.forLesson(l.id);return entry?(entry.number?'ЕГЭ 2027 · №'+entry.number:'Дополнительная тема · '+esc(entry.title)):esc(typeof l.position==='string'?l.position:'Основа для профиля');}
function breadcrumb(l){
 if(boardAdapter?.marker==='log-trig')return '<p class="breadcrumb"><a href="#course">← Логарифмы и тригонометрия</a></p>';
 const entry=boardAdapter?.examNumber?examMap.get(boardAdapter.examNumber):examMap?.forLesson(l.id);
 const href=boardAdapter?.examNumber?boardAdapter.defaultRoute:boardAdapter?.number?'#exam/'+boardAdapter.number:entry?examMap.hash(entry):'#home';
 return '<p class="breadcrumb"><a href="'+href+'">'+(entry?(entry.number?'№'+entry.number+' · Все темы':esc(entry.title)):'Маршрут')+'</a></p>';
}
const examNames={1:'Планиметрия',2:'Векторы',3:'Стереометрия',4:'Простая вероятность',5:'Сложные события',6:'Случайные величины',7:'Уравнения',8:'Вычисления и выражения',9:'Производная',10:'Задачи с формулами',11:'Текстовые задачи',12:'Функции и графики',13:'Финансовые расчёты'};
const examStarts={1:'geo-right',2:'vec-coordinates',3:'stereo-box',7:'eq-linear',8:'expr-powers'};
const examDescriptions={1:'Треугольники, площади и окружность.',2:'Координаты, длина и действия с векторами.',3:'Объёмные фигуры, площади и объёмы.',4:'Все исходы и подходящие исходы.',5:'Несколько событий. Как связаны их вероятности.',6:'Таблица значений, среднее и разброс.',7:'Преобразуем равенство и проверяем корень.',8:'Степени, корни, дроби, логарифмы и тригонометрия.',9:'Наклон касательной, изменение функции и экстремумы.',10:'Подставляем данные и находим нужную величину.',11:'Движение, работа и смеси. Сначала таблица.',12:'Читаем график и восстанавливаем формулу.',13:'Проценты, платежи и остаток долга.'};
const examBanks={1:'../trainers/planimetry-t1.html',2:'../trainers/vectors-t2.html',3:'../trainers/stereo/index.html'};
function partOne(){
 calm.route('first',{preserveView:true});
 main.insertAdjacentHTML('beforeend',stereometryEntry()+'<section class="inequalities-entry panel"><p class="eyebrow">Вторая часть · №15 ФИПИ 2027</p><h2>Неравенства — с записью всего решения</h2><p>Собираем ограничения в систему. Решаем каждую строку. Отмечаем решения на числовых прямых и пересекаем.</p><a class="button" href="#exam/16">Разобрать неравенство →</a></section>');
}
function stereometryEntry(){return '<section class="inequalities-entry panel"><p class="eyebrow">Вторая часть · №14 ФИПИ 2027</p><h2>Стереометрия по Атанасяну · 10–11</h2><p>От пространственного чертежа — к доказательствам, углам, расстояниям и объёмам. Отдельный курс с моделями и записью каждого шага.</p><a class="button" href="../atanasyan-10-11/index.html">Открыть курс к задаче №14 →</a><p class="small muted">Стереометрия с обоснованием решения.</p></section>';}
function stereometryCourse(){shell(stereometryEntry());}
function inequalities(){
 shell('<p class="breadcrumb"><a href="#calm">← Все задания: №1–19 и дополнительные темы</a></p><section class="exam-head"><p class="eyebrow">Вторая часть · №15 ФИПИ 2027</p><h1>Неравенства.</h1><p class="lead">Сначала выясним, какие значения x допустимы. Затем решим неравенство и оставим общую часть на числовой прямой.</p><a class="button" href="../../trainers/ege-profile/inequalities/index.html">Выбрать пример и начать по шагам →</a></section><section class="panel"><h2>Как будет устроено решение</h2><ol class="plain-steps"><li>Записываем каждое ограничение и объясняем, откуда оно взялось.</li><li>Собираем ограничения в систему.</li><li>Решаем строки по отдельности и отмечаем ответы на осях.</li><li>Пересекаем решения. Проверяем граничные точки.</li></ol><p>Уже выполненные шаги остаются в тетради. Результат можно скопировать или скачать и отправить учителю.</p></section><section class="panel"><h2>Подробные разборы логарифмов</h2><div class="actions"><a class="button quiet" href="../../trainers/ege-profile/log-inequalities/lesson.html">Логарифм с переменным основанием</a><a class="button quiet" href="../../trainers/ege-profile/log-inequalities/nested.html">Внутренний и внешний логарифмы</a></div><p><a href="../../trainers/ege-profile/log-inequalities/index.html">Ещё 48 вариантов логарифмических неравенств</a></p></section>'+globalThis.ProfileCourse.resources(16)+'<details class="panel"><summary>Вспомнить основу, если трудно</summary>'+readinessCards(['bridge-signs','bridge-equations','expr-powers','expr-logarithms'])+'</details>');
}
function firstThree(){
 shell('<section class="first-three-head"><p class="eyebrow">ЕГЭ профиль · задания 1–3</p><h1>Разобраться. Решить. Закрепить.</h1><p class="lead">Выберите номер. Рисунок и условие будут рядом. Будем решать по одному шагу.</p></section><div class="exam-grid">'+[1,2,3].map(n=>'<a class="exam-card" href="#exam/'+n+'"><span class="exam-number">'+n+'</span><h2>'+examNames[n]+'</h2><p>'+({1:'Треугольники, площади и окружность.',2:'Действия со стрелками на чертеже, затем задачи ЕГЭ.',3:'Объёмные фигуры, площади и объёмы.'}[n])+'</p><span class="exam-open">Начать →</span></a>').join('')+'</div><p class="first-three-note">Можно ошибаться и брать подсказки. Пройденные шаги останутся на экране.</p><div class="actions"><a class="button quiet" href="#progress">Мои результаты</a><a class="text-link" href="../index.html">Все материалы профиля</a></div>');
}
function exam(n){
 if(n===2&&globalThis.ProfileVectorBasics?.length&&!boardSession)return calm.route(2,{preserveView:true});
 const entry=globalThis.ProfileCalmData.fromLegacy(n),list=lessons.filter(l=>l.position===n);
 if(!list.length){partOne();return;}
 const ongoing=list.flatMap(l=>['guided','plan','independent'].map(mode=>({l,mode,s:state.data.sessions[l.id+':'+mode]}))).filter(x=>x.s&&!x.s.done).sort((a,b)=>String(b.s.started).localeCompare(String(a.s.started)))[0];
 const initial=list.find(l=>l.id===examStarts[n])||list[0];
 const next=ongoing?.l||(list.some(l=>state.record(l.id).attempts)?list.find(l=>!state.record(l.id).guided.length):initial)||initial;
 shell('<p class="breadcrumb"><a href="#calm">← Все задания: №1–19 и дополнительные темы</a></p><section class="exam-head"><p class="eyebrow">ЕГЭ профиль · ФИПИ 2027 · '+esc(globalThis.ProfileCalmData.label(entry))+'</p><h1>'+examNames[n]+'</h1><p class="lead">'+examDescriptions[n]+'</p><a class="button" id="exam-start" href="#practice/'+next.id+'/'+(ongoing?.mode||'independent')+'">'+(ongoing?(ongoing.mode==='independent'?'Продолжить самостоятельно':'Продолжить по шагам'):'Попробовать задачу')+' →</a><p class="small">'+esc(next.title)+'</p>'+(entry?.coverage?'<p class="course-coverage">'+esc(entry.coverage)+'</p>':'')+([1,2,3,4,6,7,8].includes(n)?board('#exam/'+n):'')+'</section><h2 class="topic-heading">Или выберите тему</h2><div class="exam-topics">'+list.map((l,i)=>'<article class="exam-topic"><span class="topic-number">'+String(i+1).padStart(2,'0')+'</span><div><h3>'+esc(l.title).replace('противоположные','противо&shy;положные')+'</h3><p>'+esc(l.summary)+'</p><span class="small">'+status(l)+'</span></div><div class="topic-actions"><a class="button" href="#practice/'+l.id+'/independent">Решить самому</a><a href="#practice/'+l.id+'/guided">По шагам</a><a href="#lesson/'+l.id+'">Вспомнить правило</a></div></article>').join('')+'</div><p class="small">'+list.reduce((n,l)=>n+l.tasks.length,0)+' задач в этом маршруте.'+'</p>'+globalThis.ProfileCourse.resourcesFor(entry));
}
const researchInstructions={
 'calc-extreme':[
  'Как найти на рисунке точку минимума и значение в ней?',
  'Нажмите «Исследовать график» под рисунком. Перемещайте точку к вершине параболы.',
  'Прочитайте x и f(x). Объясните, какое число отвечает на вопрос «где?».'
 ],
 'geo-area':[
  'Предположите, изменится ли площадь треугольника при сдвиге вершины C параллельно основанию.',
  'Нажмите «Сдвинуть C на единицу вправо», оставив высоту прежней. Сравните две площади.',
  'Объясните результат через длину основания AB и высоту CH.'
 ],
 'geo-quadrilaterals':[
  'Предположите, равны ли площади двух треугольников по разные стороны диагонали AC.',
  'В поле «Что требуется найти?» выберите площади двух треугольников и нажмите «Провести диагональ». Измените высоту и сравните площади ещё раз.',
  'Объясните результат через длины оснований AB и DC и общую высоту.'
 ],
 'vec-coordinates':[
  'Предположите, какая координата вектора AB изменится, если сдвинуть B на клетку вправо.',
  'Выберите «От точки A к точке B». Увеличьте число в поле «b: x» на 1. Точка A остаётся на месте.',
  'Объясните результат через правило «координаты конца минус координаты начала».'
 ]
};
const researchDemos={
 'geo-quadrilaterals':{
  slug:'trapezoid',title:'Исследование: диагональ трапеции',steps:[
   'В списке «Что требуется найти?» выберите площади двух треугольников. Как вы думаете, будут ли они равны?',
   'Нажмите «Провести диагональ». При высоте 5 площади треугольников ABC и ACD равны 35 и 15.',
   'В поле «Высота модели» введите 6. Площади стали 42 и 18. Отношение сохранилось и равно 7 : 3.'
  ]
 },
 'vec-coordinates':{
  slug:'vector-coordinates',title:'Исследование: сдвигаем конец вектора',steps:[
   'Выберите «От точки A к точке B». Координаты вектора AB равны (−6; 1).',
   'В поле «b: x» замените −2 на −1. Конец B сдвинется на клетку вправо, а A останется на месте.',
   'Координаты AB стали (−5; 1). Первая выросла на 1, вторая сохранилась.'
  ]
 }
};
function lessonResearch(l){
 if(!l.model||!globalThis.ProfileModels?.[l.model])return '';
 const note='<p class="small muted">Это свободная модель. Во время решения будет рисунок именно к вашей задаче.</p>';
 if(boardSession)return '<details class="panel model-panel" id="explore-lab"><summary>Исследовать правило на модели</summary><div id="lab"></div>'+note+'</details>';
 const [predict,change,explain]=researchInstructions[l.id]||[
  'Предположите, что на рисунке изменится, а что останется прежним.',
  'Прочитайте указание над моделью. Измените один параметр и сравните рисунок и значения до и после.',
  'Объясните своими словами, почему получился такой результат.'
 ];
 const demo=researchDemos[l.id]&&globalThis.MathExamTrainerSkillGif?'<details class="trainer-skill-gif" id="research-demo"><summary>Посмотреть, как работать с моделью (GIF)</summary><p data-trainer-gif-status role="status">Загружаем демонстрацию…</p></details>':'';
 return '<div class="lesson-research"><p class="research-prediction">'+esc(predict)+'</p><details class="panel model-panel" id="explore-lab"><summary>Исследовать правило на модели</summary><div class="research-instructions"><p>'+esc(change)+'</p><p>'+esc(explain)+'</p></div>'+demo+'<div id="lab"></div>'+note+'</details></div>';
}
function oppositeVectorCheck(l){
 if(l.id!=='vec-basics-equality')return '';
 return '<details class="panel" id="opposite-vector-check"><summary>Два коротких вопроса о противоположном векторе</summary><p>Можно попробовать без оценки. Это не влияет на результат темы.</p><p>Дана стрелка из A в B: <strong>A → B</strong>. Мысленно поменяй её начало и конец.</p><fieldset><legend>Как теперь обозначить вектор?</legend><div class="actions"><button type="button" class="button quiet" data-opposite-direction="AB">AB</button><button type="button" class="button quiet" data-opposite-direction="BA">BA</button></div></fieldset><p data-opposite-direction-feedback role="status"></p><button type="button" class="button quiet" data-opposite-hint aria-expanded="false">Нужна подсказка?</button><p data-opposite-hint-text hidden>Первая буква обозначает начало, вторая — конец. После разворота стрелка начинается в точке B.</p><div data-opposite-length-step hidden><fieldset><legend>Что произошло с длиной после разворота?</legend><div class="actions"><button type="button" class="button quiet" data-opposite-length="shorter">Стала меньше</button><button type="button" class="button quiet" data-opposite-length="same">Осталась прежней</button><button type="button" class="button quiet" data-opposite-length="longer">Стала больше</button></div></fieldset><p data-opposite-length-feedback role="status"></p></div></details>';
}
function bindOppositeVectorCheck(){
 const box=document.getElementById('opposite-vector-check');if(!box)return;
 box.querySelectorAll('[data-opposite-direction]').forEach(button=>button.onclick=()=>{
  const correct=button.dataset.oppositeDirection==='BA';
  box.querySelector('[data-opposite-direction-feedback]').textContent=correct?'Верно: BA идёт из B в A. Направление изменилось на противоположное.':'Сравни начало и конец: AB по-прежнему идёт из A в B. Попробуй ещё раз.';
  if(correct)box.querySelector('[data-opposite-length-step]').hidden=false;
 });
 const hint=box.querySelector('[data-opposite-hint]');hint.onclick=()=>{
  const text=box.querySelector('[data-opposite-hint-text]');text.hidden=!text.hidden;hint.setAttribute('aria-expanded',String(!text.hidden));
 };
 box.querySelectorAll('[data-opposite-length]').forEach(button=>button.onclick=()=>{
  box.querySelector('[data-opposite-length-feedback]').textContent=button.dataset.oppositeLength==='same'?'Верно: отрезок тот же, длина сохранилась. Поэтому BA = −AB.':'Мы поменяли местами только начало и конец. Сравни длину отрезка до и после разворота и попробуй ещё раз.';
 });
}
function bookPractice(l,target){
 if(!boardSession && !boardAdapter && window.self===window.top){
  const n=examMap?.forLesson(l.id)?.number;
  if(Number.isInteger(n) && ((n>=1 && n<=12) || n===16)){
   target.insertAdjacentHTML('beforeend',
    `<p data-ege-book><a href="/books/ege/profile.html#try${n}">Книга · самостоятельная попытка №${n}</a></p>`);
  }
 }
}
function lesson(l){
 const active=activeIndependent(l);if(active&&!active.done&&!active.answers.length)markHelp(active,'independent');
 const s=state.data.sessions[l.id+':guided'],research=lessonResearch(l);
 const actions='<div class="actions">'+button(s&&!s.done?'Продолжить по шагам':'Решать по шагам','guided')+button('Решить с коротким планом','plan','button quiet')+button('Проверить себя','independent','button quiet')+'</div>';
 shell(breadcrumb(l)+'<section class="lesson-head"><p class="eyebrow">'+position(l)+'</p><h1>'+esc(l.title)+'</h1><p class="lead">'+esc(l.summary)+'</p>'+(boardSession?'':research)+actions+'</section><details class="panel theory"><summary>Что понадобится: открыть справку</summary><p><a href="#example/'+l.id+'">Сначала посмотреть разобранный образец</a></p>'+l.intro+'</details>'+oppositeVectorCheck(l)+prerequisiteLinks(l)+(boardSession?research:'')+'<details class="panel extra-help"><summary>Дополнительные материалы</summary><ul class="resource-list">'+(l.links||[]).map(x=>'<li><a href="'+esc(x.href)+'">'+esc(x.title)+'</a></li>').join('')+'</ul>'+(l.vectorBasics?'':board('#lesson/'+l.id))+'</details>');
 bookPractice(l,main.querySelector('.lesson-head'));
 bindOppositeVectorCheck();
 if(l.id==='calc-extreme'&&!boardSession&&!boardAdapter){
  globalThis.ProfileExtremePractice?.mount(main.querySelector('.lesson-head'));
 }
 if(research)cleanup=trackBoardView('model',ProfileModels[l.model](document.getElementById('lab'))||(()=>{}));
 const demo=document.getElementById('research-demo');
 if(demo){
  const lab=document.getElementById('explore-lab');
  demo.addEventListener('toggle',function loadDemo(){
   if(!demo.open)return;
   demo.removeEventListener('toggle',loadDemo);
   const example=researchDemos[l.id];
   globalThis.MathExamTrainerSkillGif.mount(demo,example.slug,{example,directory:'/ege-profil/start/research/'}).catch(()=>{
    const status=demo.querySelector('[data-trainer-gif-status]');
    if(status)status.textContent='GIF не загрузился. Шаги исследования доступны выше.';
   });
  });
  lab.addEventListener('toggle',()=>{if(!lab.open)demo.open=false;});
 }
 formatDisplay();
 for(const mode of ['guided','plan','independent'])document.getElementById(mode).onclick=()=>{state.start(l.id,mode,!!state.data.sessions[l.id+':'+mode]?.done);location.hash='practice/'+l.id+'/'+mode;};
}
function current(l,mode){
 const s=state.start(l.id,mode);
 // Resolve the lesson together with its drawing so that feedback, a retry
 // and the worked solution all refer to the same set of points.
 if(personalDrawings(l.id)){
  const updated=practiceCatalog.find(item=>item.id===l.id);
  const revised=updated.tasks.find(task=>task.id===s.taskId);
  const edition=revised?.conditionVersion&&s.conditionVersion===revised.conditionVersion ? updated : byId.get(l.id);
  return {s,t:edition.tasks.find(task=>task.id===s.taskId),edition};
 }
 const t=l.tasks.find(t=>t.id===s.taskId);
 return {s,t:!boardSession&&t?.conditionVersion&&globalThis.ProfileVectorCondition?ProfileVectorCondition(t,s):t};
}
function questionInput(q,draft){
 const answerUnit=ProfileTaskFirst.unit?.(q)||q.unit;
 const unit=answerUnit?'<p class="answer-unit-label">Единица ответа: <strong id="answer-unit" data-answer-unit>'+esc(answerUnit)+'</strong></p>':'';
 if(q.choices)return '<fieldset class="choices"><legend>Выберите ответ на вопрос выше</legend>'+q.choices.map(v=>'<label><input type="radio" name="answer" aria-label="'+esc(q.choiceLabels?.[v]||v)+'" value="'+esc(v)+'" '+(draft===String(v)?'checked':'')+'><span>'+esc(q.choiceLabels?.[v]||v)+'</span></label>').join('')+'</fieldset>'+unit;
 return '<label class="answer-label" for="answer">Запишите ответ на вопрос выше<input id="answer" name="answer" type="text" autocomplete="off" inputmode="text" value="'+esc(draft)+'" aria-describedby="input-note'+(answerUnit?' answer-unit':'')+'"></label>'+unit+'<p class="small muted" id="input-note">Введите число. Дробь — например, 3/4. Можно с запятой: 0,75.</p><details class="number-help"><summary>Как ввести корень или π</summary><p>Корень: √2 или sqrt(2). Число π: π или pi. Например, 3π/4. Если в знаменателе произведение, нужны скобки: 3/(4π).</p></details>';
}
function answerFeedback(q,input,l,t,mode,step){
 if(t.id==='geo-angles-ratio'&&!boardSession&&!boardAdapter){
  const n=ProfileCheck.number(input);
  if(mode==='guided'&&step===0)return 'Углов три, а долей у каждого своё количество. Сложи 2, 3 и 4.';
  if(mode==='guided'&&step===1)return 'Раздели 180° на 9. Умножь результат на 9 для проверки.';
  if(n===9)return 'Ты нашёл число долей. Раздели 180° на это число, чтобы узнать величину одной доли.';
  if(n===20)return 'Это одна доля. В самом большом угле четыре такие доли. Умножь свой результат на 4.';
  if(n===40||n===60)return 'Это угол из '+(n===40?'двух':'трёх')+' долей. Найди угол из четырёх долей.';
  if(n===4)return 'Четыре — число долей в угле C. Сколько градусов в одной доле?';
  return 'Сначала сложи 2, 3 и 4. Все эти доли вместе составляют 180°. Найди одну долю, затем четыре.';
 }
 if(!boardSession&&!boardAdapter&&angleSteps[t.id]){
  const n=ProfileCheck.number(input),guided=mode==='guided',first=guided&&step===0;
  // A correct intermediate result can be a wrong answer to a different question.
  switch(t.id){
   case 'geo-angles-sum':
    if(first&&(n===48||n===67))return 'Это один известный угол. Прибавь к нему второй.';
    if(!first&&n===115)return 'Это сумма углов A и B. Вычти её из 180°, чтобы найти угол C.';
    break;
   case 'geo-angles-isosceles':
    if(n===38)return 'Это угол при вершине A. Вычти его из 180°, чтобы найти сумму углов при основании.';
    if(!first&&n===142)return 'Это сумма двух равных углов при основании. Раздели её пополам.';
    break;
   case 'geo-angles-exterior':
    if(n===124)return first?'Это внешний угол ACD. Вычти его из 180°, чтобы получить внутренний угол ACB.':
     'Внешний угол 124° равен сумме углов A и B. Вычти угол A, чтобы найти B.';
    if(!first&&n===56)return 'Это внутренний угол C. Вычти из 180° его и угол A.';
    break;
   case 'geo-angles-bisector':
    if((first||!guided)&&n===110)return 'Это сумма углов A и B. Вычти её из 180°, чтобы найти угол C.';
    if((!guided||step===1)&&n===64)return 'Это весь угол A. Биссектриса делит его пополам. Найди угол DAC.';
    if((!guided||step===2)&&n===32)return 'Это угол DAC. В треугольнике ADC вычти из 180° углы DAC и ACD.';
    if((!guided||step===2)&&n===70)return 'Это угол C. Чтобы найти угол ADC, вычти из 180° угол C и половину угла A.';
    break;
   case 'geo-angles-parallel':
    if(first&&n===73)return 'Это угол A. Найди при B угол, соответствующий углу ADE при параллельных DE и BC.';
    if(!first&&n===58)return 'Это угол B, равный углу ADE. Вычти из 180° углы B и A, чтобы найти C.';
    break;
  }
  return angleSteps[t.id][guided?step:0];
 }
 if(!boardSession&&globalThis.ProfilePracticeFeedback){
  const specific=ProfilePracticeFeedback.forAnswer({lesson:l,task:t,question:q,step,mode,input});
  if(specific)return specific;
 }
 if(!boardSession&&!boardAdapter&&mode!=='guided'&&!q.strictNumeric&&!q.retry&&!q.choices){
  // Keep the authored diagnostics above. A final-answer attempt has no active guided step.
  const value=ProfileCheck.number(input);
  if((l.id==='prob-count'||l.id==='prob-independent')&&(value<0||value>1))return 'Вероятность лежит от 0 до 1. Проверьте, не записано ли число исходов или количество процентов вместо вероятности.';
  if(l.id==='applied-formula-limit'&&t.meta?.kind==='braking'&&value>t.meta.speed/t.meta.acceleration)return 'Сравните время с моментом остановки. Разделите начальную скорость на замедление. После остановки эта формула пути уже не действует.';
  if(['vec-length','stereo-cube','applied-motion'].includes(l.id)&&value<=0)return l.id==='vec-length'?'Длина не бывает отрицательной. Проверьте, допускает ли условие нулевой ответ.':'Искомая величина должна быть положительной. Проверьте знак и смысл результата.';
  if(['geo-angles','vec-length','stereo-cube','prob-count','prob-independent','algebra-exponential','expr-powers','calc-tangent','applied-formula-limit','applied-motion','fn-line','calc-extreme'].includes(l.id)){
   const intermediate=t.steps.slice(0,-1).some(row=>typeof row.answer==='number'&&ProfileCheck.check(row.answer,input,null,row));
   if(intermediate)return 'Это значение встречается в промежуточном вычислении. Перечитайте последний вопрос и проверьте, какое действие осталось выполнить.';
  }
 }
 if(!boardSession&&!boardAdapter&&mode==='guided'&&!q.strictNumeric&&!q.retry){
  const cue=shortCue(t,step,mode)||q.hint;
  if(cue&&!/<[a-z]/i.test(cue))return cue;
 }
 if(!q.strictNumeric)return q.retry||'Попробуйте ещё раз. Если трудно — откройте подсказку к этому шагу.';
 const value=ProfileCheck.number(input);
 if(q.domain==='integer'&&!Number.isInteger(value))return 'Здесь нужно целое число. Проверьте количество периодов или целую границу из условия.';
 if(/руб/.test(q.unit||'')&&q.answer!==0&&[1000,0.001,1000000,0.000001].some(f=>Math.abs(value-q.answer*f)<=Math.max(1e-9,8*Number.EPSILON*Math.abs(q.answer*f))))return 'Сверьте единицы: ответ нужен в '+q.unit+'. В расчётах могли остаться тысячи или миллионы.';
 return q.retry||'Проверьте, от какой суммы начислены проценты, порядок платежей и единицу ответа.';
}
function submissionHistory(t,s,mode){
 if(boardSession)return '';
 const trace=s.submissions,steps=trace?.steps||[];
 const context=e=>e.help==='solution'?'после открытия разбора':e.help==='support'?'после подсказки или правила':mode==='guided'?'с пошаговой опорой':mode==='plan'?'с коротким планом':trace.fromStart?'без открытой помощи':'сведения о предыдущей помощи неизвестны';
 const answer=(event,step)=>{const q=mode==='guided'?t.steps[step]:t;return esc(q.choiceLabels?.[event.answer]||event.answer);};
 return '<details id="submission-history" class="earned-explanation" '+(!steps.length?'hidden':'')+'><summary>Мои ответы и исправления</summary><p class="small">'+(trace?.fromStart?'Здесь сохраняются первая и последняя отправки в этой попытке. Черновые правки сюда не попадают.':'История начата в уже открытой попытке. Более ранние ответы и помощь могли не сохраниться.')+'</p><ol>'+steps.map(item=>'<li data-submission-step="'+item.step+'">'+(mode==='guided'?'<b>Шаг '+(item.step+1)+'</b>':'<b>Ответ на задачу</b>')+'<p data-submission-first data-raw-math>'+(trace.fromStart?'Первая отправка':'Первая сохранённая отправка')+': '+answer(item.first,item.step)+' — '+(item.first.correct?'верно':'нужна правка')+'; '+context(item.first)+'.</p>'+(item.last.at!==item.first.at?'<p data-submission-latest data-raw-math>Последняя отправка: '+answer(item.last,item.step)+' — '+(item.last.correct?'верно':'нужна правка')+'; '+context(item.last)+'.</p>':'')+'</li>').join('')+'</ol></details>';
}
// Format only what the learner reads. Mistake-specific feedback and restored
// work must keep the original task and question objects from the lesson.
function displayPrompt(t,q=t){
 if(boardSession||boardAdapter||t.meta?.kind!=='braking')return q.prompt;
 if(q===t.steps[2]){
  const {speed,acceleration}=t.meta;
  return `Корни имеют вид (${format(2*speed/acceleration)} ± ${format(t.steps[1].answer)}) : 2. Какой из них задаёт время до остановки? Запиши это время в секундах.`;
 }
 return q.prompt.replace(' − 1t²',' − t²');
}
function solutionView(t){
 if(boardSession||boardAdapter||t.meta?.kind!=='braking')return t;
 return {...t,prompt:displayPrompt(t),steps:t.steps.map(q=>({...q,prompt:displayPrompt(t,q)}))};
}
function history(t,s,mode){
 const count=mode==='guided'?Math.min(s.answers.length,t.steps.length):0;
 return '<section id="solution-history" class="solution-history" '+(!count?'hidden':'')+'><h2>Уже нашли</h2><ol>'+t.steps.slice(0,count).map((q,i)=>'<li data-step="'+i+'"><span class="earned-number">'+(i+1)+'</span><div><p>'+displayPrompt(t,q)+'</p><strong>'+esc(q.choiceLabels?.[q.answer]||format(q.answerExact??q.answer))+(q.unit?' '+esc(q.unit):'')+'</strong>'+('<details class="earned-explanation"><summary>Почему так</summary><p>'+q.why+'</p></details>')+'</div></li>').join('')+'</ol></section>';
}
const firstQuestions=Object.freeze({
 "geo-angles": "Какое условие связывает углы именно в этом треугольнике?",
 "geo-right": "Отметь прямой угол. Где гипотенуза и какие катеты нужны для выбранного отношения?",
 "geo-similarity": "Какие вершины соответствуют друг другу? Запиши две пары сторон в одном порядке.",
 "geo-area": "Какое основание удобнее выбрать и откуда опустить к нему высоту?",
 "geo-quadrilaterals": "Какая диагональ или высота разобьёт фигуру на знакомые части?",
 "geo-circle": "Где центр окружности и какая дуга связана с искомым углом?",
 "vec-basics-reading": "Где хвост стрелки и куда указывает её остриё? Какой конец обозначается первой буквой?",
 "vec-basics-equality": "Если параллельно перенести одну стрелку к началу другой, совпадут ли их направления и длины?",
 "vec-basics-triangle": "Конец какого вектора совпадает с началом следующего? Проследи весь путь одной стрелкой.",
 "vec-basics-parallelogram": "Где общее начало векторов? Какая диагональ начинается в этой же точке?",
 "vec-basics-difference": "Как заменить вычитание сложением? Какую стрелку при этом надо развернуть?",
 "vec-basics-scale": "Как знак множителя влияет на направление, а его модуль на длину?",
 "vec-basics-coordinates": "От какой точки начинается отсчёт? Сколько клеток пройдено вправо или влево?",
 "vec-basics-length": "Какие катеты получатся, если соединить начало и конец вектора по линиям сетки?",
 "vec-basics-dot": "Перенеси стрелки в общее начало. Что можно сказать о знаке косинуса угла между ними?",
 "vec-coordinates": "Какая точка служит концом вектора? Из каких координат будешь вычитать координаты начала?",
 "vec-length": "Чему равны горизонтальное и вертикальное перемещения? Где гипотенуза?",
 "vec-operations": "Выпиши отдельно первые и вторые координаты. На какие слагаемые действует каждый множитель?",
 "vec-dot": "Какие координаты нужно перемножить попарно? Где в сумме может появиться минус?",
 "stereo-box": "Подпиши три измерения прямоугольного параллелепипеда. Что требуется найти — длину, площадь или объём?",
 "stereo-cube": "Во сколько раз меняется ребро? Сколько множителей с такой длиной входит в искомую величину?",
 "stereo-prism": "Какую грань берёшь за основание и где расстояние между основаниями?",
 "stereo-pyramid": "Чему равна площадь основания? С какой призмой можно сравнить пирамиду по высоте и основанию?",
 "stereo-cylinder": "Радиус или диаметр дан в условии? Начни с одного основания.",
 "stereo-cone": "Где прямой угол в осевом сечении? Различи радиус, высоту и образующую.",
 "stereo-sphere": "Что дано — радиус или диаметр? В каких единицах должен получиться ответ?",
 "stereo-compound": "Какие простые тела видны в модели? Какие объёмы добавлены и какие удалены?",
 "trig-angle": "Сколько четвертей поворота сделано и в какую сторону идёт отсчёт?",
 "trig-coordinates": "Каковы знаки обеих координат точки на окружности? Определи четверть.",
 "trig-special": "Как убрать полные обороты и сохранить положение точки на окружности?",
 "trig-tangent": "Из каких двух функций составлен тангенс? Когда его знаменатель обращается в нуль?",
 "algebra-exponential": "Как записать числа в виде степеней одного основания?",
 "algebra-logarithmic": "Какие выражения стоят под знаком логарифма? Какие ограничения они дают?",
 "algebra-cosine": "Что можно найти из основного тригонометрического тождества и как затем выбрать знак?",
 "algebra-double-angle": "Какие из углов дополняют друг друга до прямого угла? Получится ли свести выражение к одному углу?",
 "prob-count": "Перечисли все равновозможные исходы. Сколько из них удовлетворяют условию?",
 "prob-complement": "Какое событие дополняет требуемое до достоверного? Сколько исходов остаётся за пределами события?",
 "prob-range": "Вложены ли интервалы друг в друга? Отметь обе границы на оси.",
 "prob-independent": "Нужно ли, чтобы произошли оба события? Что позволяет считать их независимыми?",
 "prob-conditional": "Какие исходы ещё возможны после первого события? Измени и общее число, и число подходящих исходов.",
 "prob-exact": "Сколько способов разместить требуемое число успехов? Какова вероятность одного такого порядка?",
 "prob-distribution": "Какую сумму должны дать вероятности всех возможных значений?",
 "prob-variance": "Какие значения принимает величина и с какими вероятностями? Начни с её среднего.",
 "prob-continuous": "Какой отрезок отвечает за все возможные исходы? Как измерить его подходящую часть?",
 "eq-linear": "Какие слагаемые с x удобно собрать на одной стороне уравнения?",
 "eq-rational": "Выпиши все значения, при которых знаменатели превращаются в нуль.",
 "eq-quadratic": "Сколько корней можно ожидать по знаку дискриминанта? Как проверить их по коэффициентам?",
 "eq-root": "Что должно быть неотрицательным до возведения в квадрат?",
 "expr-powers": "Какие степени имеют общее основание? Сначала разберись с произведением в числителе.",
 "expr-roots": "Какие корни можно объединить? Есть ли в произведении полный квадрат?",
 "expr-fractions": "При каких значениях знаменатель равен нулю? Выпиши ограничения до сокращения.",
 "expr-logarithms": "Как выразить аргумент в виде степени основания? Проверь, допустимы ли оба числа.",
 "calc-tangent": "На сколько изменились координаты при движении по касательной слева направо?",
 "calc-sign": "Где производная меняет знак? Отметь отдельно нули и промежутки между ними.",
 "calc-graph": "Следи за наклоном графика функции слева направо. В каких точках он идёт вниз?",
 "calc-value": "Как изменятся коэффициент и показатель степени после дифференцирования?",
 "calc-special": "Выпиши производную каждой функции отдельно. В какой точке её нужно вычислить?",
 "calc-extreme": "Где производная равна нулю или не существует? Какие точки принадлежат заданному промежутку?",
 "calc-integral": "Какие пределы интегрирования заданы? Выпиши значения первообразной на обоих концах.",
 "fn-line": "Как по двум точкам узнать наклон прямой? Сохраняй одинаковый порядок вычитания.",
 "fn-parabola": "Где вершина параболы? Какие координаты останется подставить, чтобы узнать коэффициент?",
 "fn-hyperbola": "Какая точка лежит на графике и какие сдвиги видны по асимптотам?",
 "fn-explog": "Какую точку графика удобно подставить, чтобы определить основание степени или логарифма?",
 "applied-formula": "Все ли величины записаны в единицах, для которых дана формула?",
 "applied-formula-limit": "Какие значения неизвестной имеют смысл по условию? Запиши ограничение до вычисления.",
 "applied-motion": "Какую величину можно считать одинаковой на двух участках? Вырази каждое время через путь и скорость.",
 "applied-work": "Прими всю работу за единицу. Какую часть каждый участник делает за час?",
 "applied-mixture": "Где дана масса раствора и где доля соли? Выпиши массу соли отдельно для каждой смеси.",
 "applied-percent": "От какой суммы считают проценты? Какой множитель соответствует одному изменению?",
 "applied-loan-linear": "Какая часть основного долга погашается каждый раз? На какую сумму начисляют очередные проценты?",
 "applied-loan-equal": "Что остаётся одинаковым по годам? Запиши остаток после первого начисления и платежа.",
 "finance-lesson-01-ledger": "В каком порядке происходят начисление и платёж? Выпиши сумму до и после каждого события.",
 "finance-lesson-02-deposits": "Когда вносят или снимают деньги — до начисления процентов или после него?",
 "finance-lesson-03-interest-progression": "На какие остатки начисляют проценты? Чем соседние остатки отличаются друг от друга?",
 "finance-lesson-04-first-last-payment": "Какая часть первого и последнего платежей одинакова? Чем объясняется разница?",
 "finance-lesson-05-balance-tables": "Какую величину в таблице принимают за единицу? Переведи доли в суммы через S.",
 "finance-lesson-06-payment-bounds": "На что наложен предел — на один платёж или на всю сумму? Какая выплата самая большая?",
 "finance-lesson-07-equal-payments": "Какую букву взять для одинакового платежа? Что останется после первого года?",
 "finance-lesson-08-unknown-in-ledger": "Как связаны два соседних остатка, начисление и платёж между ними?",
 "finance-lesson-09-rates": "Как получить коэффициент роста из двух сумм? Какие платежи сначала надо учесть?",
 "finance-lesson-10-inverse-equal-payments": "Как восстановить долг до последнего начисления, если после платежа он стал нулевым?",
 "finance-lesson-11-changing-conditions": "В каком периоде меняются условия? Раздели таблицу на строки до и после этой даты.",
 "finance-lesson-12-calendar": "Какие события происходят каждый месяц, а какие раз в год? Расставь их по календарю.",
 "finance-lesson-13-two-stages": "Какой остаток соединяет конец первого этапа с началом второго?",
 "bridge-fractions": "Какую из дробей нужно перевернуть при замене деления умножением?",
 "bridge-signs": "Относится ли знак минус к основанию степени? Покажи границы основания скобками.",
 "bridge-roots": "Почему корень из квадрата не может быть отрицательным? Что известно о знаке выражения?",
 "bridge-equations": "Какой множитель стоит перед скобками? Что произойдёт со знаком каждого слагаемого?",
 "bridge-coordinates": "Какая координата меняется при движении вправо? Какая меняется при движении вверх?",
 "bridge-triangle": "Отметь прямой угол и назови сторону напротив него. Какие длины известны?"
});
// Short, ungraded retrieval practice. No write to a lesson, exam or shared session.
function morePractice(host,rows){
 if(!host||!rows||host.querySelector('[data-after-practice]'))return;
 const panel=document.createElement('details');
 panel.dataset.afterPractice='';panel.className='callout';
 panel.innerHTML='<summary>Проверить себя на других данных</summary><p>Пять коротких задач без отметки в журнале. Запиши решение на бумаге.</p><form><p><label><span></span><br><input type="text" inputmode="decimal" maxlength="24" autocomplete="off" placeholder="Ответ числом"></label></p><button type="submit">Проверить</button> <button type="button" data-why>Показать разбор</button><p role="status"></p><button type="button" data-next hidden>Следующая задача</button></form>';
 const $=s=>panel.querySelector(s),field=$('input'),note=$('[role=status]'),next=$('[data-next]');
 let i=0;
 function draw(){
  $('span').textContent=(i+1)+' из '+rows.length+'. '+rows[i][0];
  field.value='';note.textContent='';next.hidden=true;
  next.textContent=i+1<rows.length?'Следующая задача':'Повторить сначала';
 }
 function explain(){
  note.textContent=rows[i][3];next.hidden=false;
 }
 $('form').onsubmit=e=>{
  e.preventDefault();
  const raw=field.value.trim().replace(',','.').replace('−','-');
  if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw)){
   note.textContent='Введи одно число. Десятичную часть можно отделить запятой.';return;
  }
  if(Number(raw)===rows[i][1]){
   explain();note.textContent='Верно. '+note.textContent;
  }else{
   note.textContent='Попробуй ещё раз. '+rows[i][2];next.hidden=true;
  }
 };
 $('[data-why]').onclick=explain;
 next.onclick=()=>{i=(i+1)%rows.length;draw();field.focus();};
 draw();host.append(panel);
}
function vectorRows(id){
 const build={
  'vec-basics-triangle'(i){
   const a=2+i,b=3+i,c=10-2*i;
   return [`Даны A(${a}, 1), B(${b}, 4), C(${c}, 7). Найди первую координату суммы векторов AB и BC.`,c-a,'Нарисуй два перемещения подряд. Где конец второго?',`AB + BC = AC. Первая координата равна ${c} − ${a} = ${c-a}. Координата B сократилась.`];
  },
  'vec-basics-parallelogram'(i){
   const a=1+i,b=8-i,c=3+i;
   return [`В параллелограмме ABCD вершины даны по порядку. Ординаты A, B и D равны ${a}, ${b} и ${c}. Чему равна ордината C?`,b+c-a,'Диагонали имеют общую середину. Сравни суммы ординат их концов.',`Ординаты A и C в сумме дают ${b} + ${c}. Вычитаем ${a} и получаем ${b+c-a}.`];
  },
  'vec-basics-scale'(i){
   const k=[-2,3,-4,5,-6][i],x=2+i;
   return [`Вектор u имеет координаты (${x}, −3). Найди первую координату вектора ${k}u.`,k*x,'Что происходит с направлением при отрицательном множителе?',`Умножаем каждую координату на одно и то же число. Первая равна ${k} · ${x} = ${k*x}.`];
  },
  'vec-basics-length'(i){
   const [x,y,h]=[[6,8,10],[5,12,13],[8,15,17],[7,24,25],[20,21,29]][i];
   return [`У вектора координаты (−${x}, ${y}). Чему равна его длина?`,h,'Отрицательная координата даёт положительный вклад в квадрат длины.',`Квадрат длины равен ${x*x} + ${y*y} = ${h*h}. Берём положительный корень, получаем ${h}.`];
  }
 }[id];
 return typeof build==='function'?Array.from({length:5},(_,i)=>build(i)):null;
}
const angleSteps={
 'geo-angles-sum':['Сколько градусов вместе занимают известные углы 48° и 67°?', 'Три угла составляют 180°. Сколько останется, если убрать уже найденную сумму?'],
 'geo-angles-isosceles':['Против равных сторон AB и AC лежат равные углы. Сколько градусов остаётся им вместе после вычитания 38°?', 'При основании два равных угла. Как разделить между ними оставшуюся сумму?'],
 'geo-angles-exterior':['Лучи CB и CD противоположны. Как найти угол ACB, если смежный с ним угол равен 124°?', 'Сложи найденный угол C с углом A. Сколько градусов не хватает до 180°?'],
 'geo-angles-ratio':['Угол A занимает 2 равные доли, B — 3, C — 4. Сколько всего таких долей в 180°?', 'Все три угла вместе составляют 180°. Раздели эту сумму на найденное число равных долей.', 'У наибольшего угла четыре доли. Сколько раз надо взять градусную меру одной доли?'],
 'geo-angles-bisector':['Сначала посмотри на весь треугольник ABC. Сколько градусов остаётся углу C после вычитания 64° и 46°?', 'Биссектриса AD делит угол A поровну. Сколько градусов из 64° приходится на угол DAC?', 'В треугольнике ADC уже известны углы при A и C. Вычти их сумму из 180°.'],
 'geo-angles-parallel':['Прямая AB пересекает параллельные DE и BC. Какой угол при B равен углу ADE?', 'Вычти из 180° угол A и найденный угол B.']
};
function ratioGuide(task){
 const parts=task.meta.ratio;
 const blocks=parts.map((n,i)=>'<span style="display:flex;flex:'+n+';gap:2px">'+
  ('<i style="flex:1;height:22px;border-radius:3px;background:'+['#29766b','#396197','#ae5318'][i]+'"></i>').repeat(n)+'</span>').join('');
 return '<div data-ratio-guide><div aria-hidden="true" style="display:flex;gap:7px;margin:12px 0">'+blocks+'</div>'+
  '<div aria-hidden="true" style="display:flex;text-align:center;font-weight:650">'+parts.map((n,i)=>'<span style="flex:'+n+'">'+('ABC'[i])+'</span>').join('')+'</div>'+
  '<form id="ratio-work" style="margin-top:12px"><label for="ratio-number">Число долей</label> <input id="ratio-number" type="text" autocomplete="off" maxlength="50" inputmode="numeric" style="width:6em;max-width:100%;min-height:44px;font:inherit">'+
  ' <button class="button quiet" type="submit">Проверить шаг</button></form><p data-ratio-note role="status"></p></div>';
}
function bindRatioGuide(task,ensureCurrent){
 const form=main.querySelector('#ratio-work');
 if(!form)return;
 const field=form.querySelector('input'),note=main.querySelector('[data-ratio-note]');
 let i=0;
 form.onsubmit=e=>{
  e.preventDefault();
  if(!ensureCurrent()||i>=2)return;
  const n=ProfileCheck.number(field.value);
  if(!Number.isFinite(n))note.textContent='Введи число для этого шага.';
  else if(n!==task.steps[i].answer){
   note.textContent=i===0?(n===3?'Три — это число углов. Посчитай все цветные деления.':'Сложи доли всех углов. Сколько получится, если к 2 прибавить 3 и ещё 4?'):
    'Раздели 180° поровну между девятью долями. Если умножить твой ответ на 9, должно получиться 180°.';
  }else if(i===0){
   i++;field.value='';form.querySelector('label').textContent='Градусов в одной доле';
   note.textContent='Верно, 2 + 3 + 4 = 9 долей. Теперь раздели 180° на 9.';
  }else{
   i++;form.hidden=true;
   note.textContent='Одна доля равна 180° : 9 = 20°. Угол C занимает четыре доли. Вычисли 4 · 20° и введи результат в поле ответа.';
   const back=document.createElement('button');back.type='button';back.className='button quiet';back.textContent='К полю ответа';
   back.onclick=()=>{if(ensureCurrent())document.getElementById('answer')?.focus();};note.after(back);
   return;
  }
  field.focus();field.select();
 };
}
function shortCue(task,index,mode){
 if(index!==0)return '';
 const m=task.meta;
 if(m?.kind!=='motion'&&m?.kind!=='production')return '';
 const amount=m.kind==='motion'?m.distance:m.amount;
 if(mode==='guided')return 'Умножь '+amount+' на '+m.difference+' и раздели произведение на '+String(m.gap).replace('.',',')+'.';
 return (m.kind==='motion'?'Обозначь меньшую скорость через x.':'Пусть второй мастер делает x деталей в час.')+
  ' Сравни времена '+amount+'/x и '+amount+'/(x + '+m.difference+'). Из большего времени вычти меньшее.';
}
function helpForStep(lesson,task,record,mode,original){
 // Keep the board's existing synchronised panel and field identities.
 if(boardSession||boardAdapter)return original;
 const index=mode==='guided'?record.step:0;
 // For geometry use the current condition and the actual step, even in a mixed lesson.
 let ask=angleSteps[task.id]?.[index];
 if(!index&&task.id==='geo-right-hypotenuse')ask='Что даёт сумма квадратов катетов — длину гипотенузы или её квадрат?';
 if(!index&&['geo-right-leg','geo-right-perimeter'].includes(task.id))ask='Как найти квадрат недостающего катета, если известны гипотенуза и другой катет?';
 if(task.id==='stereo-box-diagonal'&&index===2){
  ask='Между какими соседними десятками находится длина? Проверь предполагаемое число возведением в квадрат.';
  original='Квадрат 12 равен 144. Увеличь основание на единицу и сравни полученный квадрат со 169.';
 }
 if(!ask&&/^(geo-|stereo-)/.test(lesson.id)){
  if(mode==='guided')return original;
  ask=task.steps[0].prompt;
 }
 // A prompt about the whole chapter can contradict the action in this question.
 // Start with its own cue. Keep a longer derivation behind an explicit request.
 if(!ask)ask=shortCue(task,index,mode);
 if(!ask)return original||esc(firstQuestions[lesson.id]);
 const guide=task.id==='geo-angles-ratio'&&mode!=='guided'?ratioGuide(task):'';
 return '<p data-method-question>'+esc(ask)+'</p>'+guide+'<details><summary>Посмотреть подсказку к вычислению</summary><div>'+original+'</div></details>';
}
// These four lessons have no dedicated task drawing. Show the relation
// to complete, using the current condition and leaving the answer open.
function algebraStep(m){
 switch(m?.kind){
  case 'exponential':return `Начни с ${m.base}<sup>0</sup> = 1. Один шаг вправо увеличивает показатель на 1.<br><b>÷ ${m.base} ← 1 → × ${m.base}</b>`;
  case 'logarithmic':return `Граница области определения<br><b>x = ? → ${m.a===1?'':m.a===-1?'−':m.a}x ${m.b<0?'−':'+'} ${Math.abs(m.b)} → 0</b>`;
  case 'recover-cosine':return `Квадрат дроби<br><b>sin² α = (${m.sinNum}/${m.den})² = (${m.sinNum})² / ${m.den}²</b>`;
  case 'double-angle':return `Собери прямой угол из двух острых<br><b>${m.angle}° + □° = 90°</b>`;
 }
}
function practice(l,mode){
 if(mode!=='independent'){const active=activeIndependent(l);if(active&&!active.done&&!active.answers.length)markHelp(active,'independent');}
 const {s,t,edition}=current(l,mode);
 if(edition)l=edition;
 if(s.done){result(l,mode,s,t);return;}
 const q=mode==='guided'?t.steps[s.step]:{prompt:t.question||ProfileTaskFirst.question(t),answer:t.answer,answerExact:t.answerExact,choices:t.choices,choiceLabels:t.choiceLabels,unit:ProfileTaskFirst.unit?.(t)||t.unit,domain:t.domain,strictNumeric:t.strictNumeric,retry:t.retry,hint:t.steps[0].hint,why:t.explanation};
 const solved=mode==='guided'?s.answers.length>s.step:s.answers.length>0;
 const hasModel=!!globalThis.ProfileTaskModels?.[t.id],hasDrawingWalkthrough=['geo-right-sine','geo-right-cosine','geo-right-tangent'].includes(t.id)&&hasModel;
 const stamp=x=>[x.taskId,x.started,x.step,x.answers.length,x.done].join('|');let rendered=stamp(s);
 function ensureCurrent(){const live=state.start(l.id,mode);if(live!==s||stamp(live)!==rendered){practice(l,mode);return false;}return true;}
 shell(breadcrumb(l)+'<section class="practice-head"><div><p class="eyebrow">'+(mode==='guided'?'Решаем по шагам':mode==='plan'?'Решаем с коротким планом':'Решаем самостоятельно')+' · '+position(l)+'</p><h1>'+esc(l.title.split(':')[0])+'</h1></div><a class="text-link" href="#lesson/'+l.id+'">Вспомнить правило</a></section><div class="focused-practice '+(hasModel?'with-model':'')+(t.finance?' finance-practice':'')+'"><section class="panel condition-panel"><h2>Задача</h2><div class="task-condition">'+displayPrompt(t)+'</div>'+(t.finance?'<p class="finance-goal"><b>Нужно найти:</b> '+esc(t.targetLabel||t.diagram?.target||t.question||'ответ на вопрос задачи')+(t.unit?' <span>('+esc(t.unit)+')</span>':'')+'</p>':'')+'<div class="task-help-entry">'+button('Хочешь подсказку?','hint','button quiet')+'<section id="hint-box" class="hint-box" aria-label="Помощь к текущему шагу" hidden><h2>Что сделать сейчас?</h2><div class="short-hint">'+helpForStep(l,t,s,mode,q.hint||t.steps[0].hint)+'</div>'+(!hasDrawingWalkthrough?'<div id="task-solution"></div>':'')+'<details class="task-foundation"><summary>Нужно вспомнить правило?</summary><div>'+l.intro+'</div>'+(l.prereq?.text?'<details><summary>Объяснить ещё проще</summary>'+l.prereq.text+'</details>':'')+'</details><p class="small" id="hint-credit"></p></section></div>'+(hasModel&&!t.finance?'<div id="task-model" aria-label="Рисунок к задаче"></div>':'')+'<p class="small task-kind">'+(s.familiar?'Повтор знакомой задачи':'Новое условие')+'</p></section><section class="panel task-panel">'+(mode==='plan'?calm.plan(l):'')+(t.finance?'':history(t,s,mode))+'<div class="current-question"><p id="current-step" class="current-step">'+(mode==='guided'?'Шаг '+(s.step+1)+' из '+t.steps.length:'Ваше решение')+'</p><div class="question">'+displayPrompt(t,q)+'</div>'+(hasModel&&t.finance?'<div id="task-model" aria-label="Таблица к текущему шагу"></div>':'')+'<form id="answer-form">'+questionInput(q,s.draft)+'<div class="actions answer-actions"><button class="button" type="submit" id="submit-answer" '+(solved?'disabled hidden':'')+'>Проверить</button></div></form><div id="feedback" role="status" aria-live="polite" class="feedback '+(solved?'good':'')+'">'+(solved?'Верно. '+(mode==='guided'?q.why:'Можно завершить задачу.'):'')+'</div>'+submissionHistory(t,s,mode)+difficultyHelp(l,mode,s,solved)+'<div class="actions next-actions">'+button(mode==='guided'&&s.step<t.steps.length-1?'Следующий шаг →':'Завершить задачу','next')+'</div></div>'+(t.finance?history(t,s,mode):'')+'<details class="support-details"><summary>Нужна дополнительная помощь?</summary><p>Можно вспомнить основное правило и вернуться к этому шагу.</p>'+button('Разобраться с основой','repair','button quiet')+(mode!=='guided'?button('Разобрать эту задачу по шагам','repair-current','button quiet'):'')+'</details></section></div>');
 if(!boardSession&&mode==='guided'&&!l.vectorBasics&&s.step===0){
  const scheme=!hasModel&&algebraStep(t.meta);
  if(scheme)main.querySelector('.task-help-entry').insertAdjacentHTML('beforebegin','<p class="note" id="step-model">'+scheme+'</p>');
  const solo=document.createElement('button');solo.type='button';solo.id='practice-independent';solo.className='button quiet';
  const attempt=state.data.sessions[l.id+':independent'];
  solo.textContent=attempt&&!attempt.done?'К своей попытке':'Самостоятельно';
  solo.onclick=()=>{if(state.start(l.id,'independent').done)state.start(l.id,'independent',true);historyReplace('#practice/'+l.id+'/independent');route();};
  main.querySelector('.practice-head').append(solo);
 }
 if(hasModel&&!t.finance){const model=main.querySelector('#task-model'),help=main.querySelector('.task-help-entry');if(model&&help)help.before(model);}
 // Keep the current answer directly under its question on narrow screens.
 // Finance tables and help remain available without pushing the input below them.
 if(t.finance){
  const workspace=main.querySelector('.current-question');
  for(const selector of ['#task-model','.task-help-entry','.task-kind']){
   const element=main.querySelector(selector);if(element)workspace.append(element);
  }
 }
 let modelCleanup=()=>{},solutionCleanup=()=>{},coachCleanup=()=>{};
 function helpLink(kind,controlIndex=-1){
  boardHelp={kind,controlIndex};
  const note=main.querySelector('.task-kind');if(!note)return;
  const link=document.createElement('a');link.className='task-help-link';
  link.href=kind==='solution'?'#task-solution':'#task-model';
  link.textContent=kind==='solution'?'Открыт разбор задачи · решение с помощью':'Открыто объяснение на рисунке · решение с помощью';
  link.onclick=e=>{
   // These are in-page destinations, not new routes in the hash router.
   e.preventDefault();if(!ensureCurrent())return;
   const container=document.getElementById(kind==='solution'?'task-solution':'task-model');if(!container)return;if(kind==='solution'&&document.getElementById('hint-box')?.hidden)document.getElementById('hint').click();
   const control=kind==='solution'?container.querySelector('[data-solution-open]'):
    container.querySelector('[data-trig-open]')||container.querySelectorAll('button,summary')[controlIndex];
   if(control?.getAttribute('aria-expanded')==='false'||control?.getAttribute('aria-pressed')==='false')control.click();
   else if(control?.tagName==='SUMMARY'&&!control.parentElement.open)control.parentElement.open=true;
   if(!container.isConnected)return;
   const target=container.querySelector('.profile-solution-title')||
    (control?.tagName==='SUMMARY'?control.parentElement:null)||
    container.querySelector('[data-expression-parts]:not([hidden])')||container.querySelector('.profile-model-note')||
    [...container.querySelectorAll('[aria-live]')].find(node=>!node.hidden&&!node.closest('details:not([open])'))||container;
   target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});
  };
  note.replaceChildren(link);
 }
 boardRenderHelp=value=>{if(value)helpLink(value.kind,value.controlIndex);};
 function solutionHelp(){if(applyingBoardState)return true;if(!ensureCurrent())return false;markHelp(s,mode,'solution');helpLink('solution');return true;}
 function mountModel(){
  modelCleanup();if(!hasModel)return;
  const container=document.getElementById('task-model');let controlIndex=-1;
  if(boardSession)container.replaceChildren();
  const rememberControl=e=>{const control=e.target.closest('button,summary');if(control&&container.contains(control))controlIndex=[...container.querySelectorAll('button,summary')].indexOf(control);};
  container.addEventListener('click',rememberControl,true);
  const dispose=globalThis.ProfileTaskModels[t.id](container,t,{individualPractice:!boardSession,vectorForm:!boardSession&&t.conditionVersion&&!edition?document.getElementById('answer-form'):null,step:s.step,solved:mode==='guided'?s.answers.length>s.step:s.answers.length>0,mode:mode==='plan'?'independent':mode,completed:s.answers.length,isCurrent:ensureCurrent,onHelp(){
   if(applyingBoardState)return true;if(!ensureCurrent())return false;markHelp(s,mode);helpLink('model',controlIndex);return true;
  },onExplain(){
   if(applyingBoardState)return true;if(!ensureCurrent())return false;helpLink('model',controlIndex);return true;
  }})||(()=>{});
  trackBoardView('model',dispose);formatDisplay(container);
  modelCleanup=()=>{container.removeEventListener('click',rememberControl,true);dispose();};
 }
 mountModel();
 // In text/finance problems the drawing repeats the supplied data. Keep it
 // available after the current answer instead of making the learner scroll
 // past the whole diagram and table before doing the first calculation.
 // Geometry and shared-board wrappers keep their original drawing position.
 if(document.body.classList.contains('profile-journey-page')&&!boardSession&&main.querySelector('#task-model .applied-model')){
  const workspace=main.querySelector('.current-question');
  for(const selector of ['#task-model','.task-help-entry','.task-kind']){
   const element=main.querySelector(selector);if(element)workspace.append(element);
  }
 }
 if(!hasDrawingWalkthrough&&globalThis.ProfileSolutions)solutionCleanup=trackBoardView('solution',ProfileSolutions.mount(document.getElementById('task-solution'),solutionView(t),{onHelp:solutionHelp}));cleanup=()=>{modelCleanup();solutionCleanup();coachCleanup();};
 if(!boardSession&&mode!=='independent'&&globalThis.ProfilePracticeCoach?.supports(l)){
  const host=document.createElement('section');host.className='practice-coach-host';
  main.querySelector('.task-panel').append(host);
  coachCleanup=ProfilePracticeCoach.mount(host,{lesson:l,task:t,mode,session:s,isCurrent:ensureCurrent})||(()=>{});
 }
 calm.micro(l,t,s,mode);const pause=document.createElement('button');pause.type='button';pause.id='pause-practice';pause.className='button quiet';pause.textContent='Сделать паузу';main.querySelector('.practice-head').append(pause);pause.onclick=()=>{save();location.hash='pause/'+l.id+'/'+mode;};
 const repairCurrent=document.getElementById('repair-current');
 if(repairCurrent)repairCurrent.onclick=()=>{
  if(!ensureCurrent())return;
  markHelp(s,mode);
  const guided=boardSession?state.remediate(l.id,t.id):state.remediate(l.id,t.id,mode);
  if(!guided){
   // Keep both drafts. Opening the worked solution remains a separate choice.
   const open=main.querySelector(hasDrawingWalkthrough?'#task-model [data-trig-open]':'#task-solution [data-solution-open]');
   if(open?.getAttribute('aria-expanded')==='true')open.click();
   if(!hasDrawingWalkthrough)showHint(true);
   let note=main.querySelector('#guided-draft-note');
   if(!note){
    note=document.createElement('p');note.id='guided-draft-note';note.className='small';note.tabIndex=-1;
    note.textContent='В пошаговом режиме сохранён другой черновик. Эту задачу можно разобрать здесь.';
    (open||repairCurrent).before(note);
   }
   note.focus();note.scrollIntoView({block:'center'});
   return;
  }
  setReturn('#practice/'+l.id+'/'+mode);location.hash='practice/'+l.id+'/guided';
 };
 const form=document.getElementById('answer-form'),feed=document.getElementById('feedback'),next=document.getElementById('next'),submit=document.getElementById('submit-answer');next.disabled=!solved;next.hidden=!solved;
 if(!boardSession&&mode==='guided'&&l.id==='prob-independent'&&t.meta?.kind==='atleast'&&s.step===0)
  feed.dataset.rehearsalStep='complement';
 function showFeedback(kind){
  boardFeedback=kind;feed.className='feedback'+(kind==='right'?' good':kind==='wrong'?' bad':'');
  if(kind==='right')feed.innerHTML='Верно. '+(mode==='guided'?(q.why||'Можно продолжить.'):'Теперь завершите задачу, чтобы сохранить результат.');
  else feed.textContent=kind==='empty'?'Сначала введите или выберите ответ.':kind==='format'?'Не удалось прочитать число. Введите, например, 0,75 или 3/4. Это не считается ошибкой решения.':kind==='wrong'?'Пока не сходится. '+answerFeedback(q,s.draft,l,t,mode,s.step) : '';
  formatDisplay(feed);
  if(kind==='wrong'&&!boardSession&&!q.choices&&!globalThis.MathExamTrainerOffline&&/^https?:$/.test(location.protocol)){
   const opposite=Number.isFinite(q.answer)&&q.answer!==0&&ProfileCheck.number(s.draft)===-q.answer;
   const division=['classical','complement-count','afterdraw','conditional'].includes(t.meta?.kind)&&
    (mode!=='guided'||s.step===t.steps.length-1);
   const squared=t.meta?.kind==='root-expression'&&t.meta.operation==='square'&&t.meta.a<0;
   const trap=squared?'powers':opposite?'minus-minus':division?'decimal-tail':null;
   const note=feed.firstChild;
   if(trap)import('/likbez/course-links.js').then(({offer})=>{
    if(note?.isConnected)offer(feed,trap,()=>{
     if(!ensureCurrent())return false;
     markHelp(s,mode);
    });
   },()=>{});
  }
 }
 // A past error affects credit for this attempt, but does not make a later step wrong.
 const submitted=s.submissions;
 const last=!boardSession&&submitted?.taskId===t.id&&submitted.started===s.started?
  submitted.steps.find(item=>item.step===(mode==='guided'?s.step:0))?.last:null;
 const currentWrong=!solved&&s.wrong&&last?.correct===false&&last.answer===s.draft;
 boardRenderFeedback=showFeedback;showFeedback(solved?'right':currentWrong?'wrong':'none');
 if(!boardSession&&submitted?.taskId===t.id&&submitted.started===s.started)document.getElementById('difficulty-help').hidden=!currentWrong;
 if(solved)for(const input of form.querySelectorAll('input'))input.disabled=true;
 if(boardSession)for(const input of form.querySelectorAll('input[type="text"]'))input.maxLength=200;
 function draft(){if(!ensureCurrent())return false;s.draft=String(new FormData(form).get('answer')||'');if(boardSession){s.draft=s.draft.slice(0,200);const input=form.querySelector('input[type="text"]');if(input){s.draft=s.draft.replace(/</g,'‹').replace(/>/g,'›');input.value=s.draft;}}save();return true;}
 form.addEventListener('input',draft);form.addEventListener('change',draft);
 if(!boardSession)form.addEventListener('input',()=>{
  if(!submit.disabled){showFeedback('none');document.getElementById('difficulty-help').hidden=true;}
 });
 form.onsubmit=e=>{
  e.preventDefault();if(submit.disabled||!draft())return;
  if(!s.draft.trim()){showFeedback('empty');return;}
  if(!q.choices&&!Number.isFinite(ProfileCheck.number(s.draft))){showFeedback('format');return;}
  const ok=ProfileCheck.check(q.answer,s.draft,q.choices,q);if(!boardSession)state.submitTrace(l.id,mode,s,s.draft,ok);showFeedback(ok?'right':'wrong');
  const traceView=document.getElementById('submission-history');if(traceView){const open=traceView.open;traceView.outerHTML=submissionHistory(t,s,mode);document.getElementById('submission-history').open=open;}
  if(ok){
   document.getElementById('difficulty-help').hidden=true;
   next.disabled=false;next.hidden=false;submit.disabled=true;submit.hidden=true;
   if(mode==='guided')s.answers[s.step]=s.draft;else s.answers[0]=s.draft;
   if(boardSession)main.querySelector('.micro-support')?.remove();
   for(const input of form.querySelectorAll('input'))input.disabled=true;
   save();rendered=stamp(s);document.getElementById('solution-history').outerHTML=history(t,s,mode);mountModel();if(boardSession)boardRenderHint(!document.getElementById('hint-box').hidden);formatDisplay();next.focus({preventScroll:true});
  }else{s.wrong=true;document.getElementById('difficulty-help').hidden=false;save();}
 };
 const hintButton=document.getElementById('hint'),hintBox=document.getElementById('hint-box');
 if(t.id==='geo-angles-ratio'&&!boardSession&&!boardAdapter)bindRatioGuide(t,ensureCurrent);
 hintButton.setAttribute('aria-controls','hint-box');hintButton.setAttribute('aria-expanded','false');
 function showHint(opening){hintBox.hidden=!opening;hintButton.setAttribute('aria-expanded',String(opening));hintButton.textContent=opening?'Убрать подсказку':'Хочешь подсказку?';document.getElementById('hint-credit').textContent=opening&&mode==='independent'&&!s.answers.length?'Это решение сохранится как работа с помощью. Затем можно решить новую задачу самостоятельно.':'';}
 boardRenderHint=showHint;
 const here=document.getElementById('angle-current-help')||document.getElementById('current-help');
 if(here){
  const back=document.createElement('button');
  back.type='button';back.className='button quiet';back.id='back-to-answer';back.textContent='К моему ответу';
  back.onclick=()=>{
   if(!ensureCurrent())return;
   const target=!next.disabled?next:form.querySelector('input:checked')||form.querySelector('input');
   target?.focus();target?.scrollIntoView({block:'center'});
  };
  hintBox.querySelector('.short-hint').after(back);
 }
 if(here)here.onclick=()=>{
  if(!ensureCurrent())return;
  if(hintBox.hidden)hintButton.click();
  hintBox.tabIndex=-1;hintBox.focus();hintBox.scrollIntoView({block:'start'});
 };
 hintButton.onclick=()=>{if(!ensureCurrent())return;const opening=hintBox.hidden;if(opening)markHelp(s,mode);showHint(opening);};
 document.getElementById('repair').onclick=()=>{if(!ensureCurrent())return;markHelp(s,mode);location.hash='repair/'+l.id+'/'+mode;};
 for(const link of main.querySelectorAll('#difficulty-help .prerequisite-link,#difficulty-help .difficulty-repair'))link.onclick=e=>{if(!ensureCurrent()){e.preventDefault();return;}markHelp(s,mode);if(!boardSession||link.target!=='_blank')setReturn('#practice/'+l.id+'/'+mode);};
 main.querySelector('a[href="#lesson/'+l.id+'"]').onclick=e=>{if(!ensureCurrent()){e.preventDefault();return;}markHelp(s,mode);setReturn('#practice/'+l.id+'/'+mode);};
 next.onclick=()=>{if(next.disabled||!ensureCurrent())return;if(mode==='guided'&&s.step<t.steps.length-1){s.step++;s.draft='';save();practice(l,mode);document.getElementById(t.vectorDiagram?'task-model':'current-step').scrollIntoView({block:'nearest'});}else{if(state.finish(l.id,mode,s)===false)practice(l,mode);else {
   const number=examMap?.forLesson(l.id)?.number;
   if(number && globalThis.ProfileStore) globalThis.ProfileStore.record(number,{
    source:'course',id:'start-'+s.taskId,stage:'solo',difficulty:number===16?'warmup':'exam',
    correct:true,assisted:!!(mode!=='independent'||s.assisted||s.wrong||s.familiar)
   });
   result(l,mode,s,t);
  }}};
 if(mode==='guided')bookPractice(l,main);
}
function repair(l,mode){const {s}=current(l,mode);markHelp(s,mode);const p=l.prereq||{title:'Проверяем основы',text:'<p>Выделите известные величины. Сформулируйте, что нужно найти, и выберите одно действие.</p>'};shell(breadcrumb(l)+'<section class="panel repair-panel"><p class="eyebrow">Короткое возвращение к основе</p><h1>'+esc(p.title)+'</h1><div class="theory">'+p.text+'</div>'+prerequisiteLinks(l)+(p.href?'<p><a target="_blank" rel="noopener" href="'+esc(p.href)+'">Открыть дополнительный тренажёр в новой вкладке</a></p>':'')+'<a class="button" href="#practice/'+l.id+'/'+mode+'">Вернуться на сохранённый шаг</a><p class="small muted">'+(s.assisted?'Помощь отмечена. Закончите эту задачу, затем попробуйте новую.':'Ответ уже принят. Просмотр правила не меняет результат.')+'</p></section>');for(const link of main.querySelectorAll('.prerequisite-link'))link.onclick=()=>{if(!boardSession||link.target!=='_blank')setReturn('#practice/'+l.id+'/'+mode);};}
function result(l,mode,s,t){
 const success=mode==='independent'&&!s.wrong&&!s.assisted&&!s.familiar;
 const idx=lessons.findIndex(item=>item.id===l.id),next=byId.get(globalThis.ProfileReadiness?.next[l.id])||lessons.slice(idx+1).find(x=>x.group===l.group);
 const handoff=!boardSession?state.independentHandoff(l.id,s):null;
 const basicsDone=l.vectorBasics&&ProfileVectorBasics.every(topic=>ProfileJourney.starterProgress(topic,state)===3);
 const starterResult=l.vectorBasics?'<a class="button" data-vector-continue href="#calm/2">'+(basicsDone?'К задачам ЕГЭ':'К основам векторов')+' →</a>':'';
 const handoffLabel=handoff?.kind==='resume'?'Продолжить начатую задачу':handoff?.kind==='familiar'?'Повторить другое знакомое условие':'Проверить себя на другом условии';
 const handoffNote=handoff?.kind==='resume'?'Сначала продолжите уже начатую попытку: ответ и шаг сохранены.'+(handoff.assisted?' Она уже с помощью или после ошибки и останется тренировкой.':handoff.familiar?' Это повтор знакомого условия.':''):handoff?.kind==='familiar'?'Подходящие условия уже знакомы. Повтор поможет закрепить тему; он не увеличит число новых самостоятельных решений.':'Другое условие ещё не открывалось. Попробуйте решить его без подсказок.';
 const lead=success?'Новое условие, первая попытка, без подсказок.':mode!=='independent'?(boardSession?(mode==='plan'?'Решение с коротким планом завершено. Теперь попробуйте новое условие без помощи.':'Пошаговая практика завершена. Следующее новое условие поможет проверить понимание.'):(mode==='plan'?'Решение с коротким планом завершено.':'Пошаговая практика завершена.')):s.familiar?(!s.wrong&&!s.assisted?'Повтор решён без подсказок. Этот повтор знакомой задачи сохранён как закрепление; он не увеличивает число новых самостоятельных успехов.':'Это повтор знакомой задачи. Он сохранён как тренировка.'):'Решение с подсказкой или после ошибки сохранено как тренировка.';
 shell(breadcrumb(l)+'<section class="panel result-panel"><span class="result-symbol" aria-hidden="true">✓</span><p class="eyebrow">Задача завершена</p><h1>'+(success?'Вы решили самостоятельно.':'Разобрались — теперь закрепим.')+'</h1><p class="lead">'+lead+'</p>'+starterResult+(handoff?'<div class="result-handoff"><div class="actions">'+button(handoffLabel,'independent-check')+'</div><p class="small" id="independent-check-note">'+handoffNote+'</p></div>':'')+submissionHistory(t,s,mode)+history(t,s,mode)+(mode==='independent'&&l.tasks.slice(-3).every(task=>state.data.seen[task.id])?'<aside class="note"><b>Все три проверочных условия уже открывались.</b><p>Продолжайте без подсказок: два разных условия, решённых в новой попытке с первого раза, дадут отметку «Закреплено на знакомых задачах». После этого маршрут предложит следующую тему. Число новых самостоятельных решений останется прежним.</p></aside>':'')+'<div class="solution"><h2>Решение этой задачи</h2><div class="task-condition">'+displayPrompt(t)+'</div>'+(globalThis.ProfileTaskModels?.[t.id]?'<div id="result-model" aria-label="Рисунок к решённой задаче"></div>':'')+'<div id="result-solution"></div></div><p>'+status(l)+'</p><div class="actions">'+button(mode==='guided'?'Ещё задача по шагам':'Следующая задача','another',boardSession?'button':'button quiet')+button(mode==='guided'?(calm.enabled()&&!l.vectorBasics?'Попробовать короткий план':'Проверить себя'):mode==='plan'?'Проверить себя':'Вернуться к объяснению','switch','button quiet')+'</div>'+(next&&!l.vectorBasics?'<p><a href="#lesson/'+next.id+'">Следующая тема: '+esc(next.title)+' →</a></p>':'')+'<p><a href="#calm">Весь маршрут профиля</a></p><p><a href="#progress">Мой отчёт</a> · <a href="#part-one">Вся первая часть</a></p></section>');
 if(!boardSession&&!boardAdapter)morePractice(main.querySelector('.result-panel'),vectorRows(l.id));
 if(l.id==='calc-extreme'&&!boardSession&&!boardAdapter&&globalThis.ProfileExtremePractice){
  main.querySelector('.result-panel .lead').insertAdjacentHTML('afterend',
   '<p><a href="#lesson/calc-extreme">Потренироваться с логарифмом и экспонентой</a></p>');
 }
 const resultModel=document.getElementById('result-model'),modelCleanup=resultModel?(ProfileTaskModels[t.id](resultModel,t,{individualPractice:!boardSession,mode:'independent',step:0,completed:t.finance?.schema===1?t.steps.length:0,solved:t.finance?.schema===1||!!t.vectorDiagram,hideWalkthrough:true,onHelp(){return true;}})||(()=>{})):(()=>{}),solutionCleanup=globalThis.ProfileSolutions?ProfileSolutions.mount(document.getElementById('result-solution'),t,{initialOpen:false}):(()=>{});
 trackBoardView('model',modelCleanup);trackBoardView('solution',solutionCleanup);formatDisplay();cleanup=()=>{modelCleanup();solutionCleanup();};
 if(handoff){
  const check=document.getElementById('independent-check');check.setAttribute('aria-describedby','independent-check-note');
  check.onclick=()=>{state.independentHandoff(l.id,s,true);const target='#practice/'+l.id+'/independent';if(location.hash===target)practice(l,'independent');else location.hash=target;};
 }
 document.getElementById('another').onclick=()=>{if(boardSession)state.start(l.id,mode,true);else if(state.start(l.id,mode).done)state.start(l.id,mode,true);practice(l,mode);};
 document.getElementById('switch').onclick=()=>{if(mode!=='independent'){const dest=mode==='guided'&&calm.enabled()&&!l.vectorBasics?'plan':'independent';if(boardSession)state.start(l.id,dest,!!state.data.sessions[l.id+':'+dest]?.done);else if(state.start(l.id,dest).done)state.start(l.id,dest,true);location.hash='practice/'+l.id+'/'+dest;}else location.hash='lesson/'+l.id;};
}
function format(n){return typeof n==='number'?Number(n.toFixed(8)).toLocaleString('ru-RU',{maximumFractionDigits:8}):n;}
function download(data,name,type='application/json'){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function progress(){
 const exams=[...(globalThis.ProfileCalmData?.official||[]),...(globalThis.ProfileCalmData?.extras||[])],journey=globalThis.ProfileJourney;
 const rows=lessons.map(l=>{
  const r=state.data.records[l.id]||{},guided=(r.guided||[]).length,independent=(r.independent||[]).length,recovered=(r.recovered||[]).length;
  const sessions=['guided','plan','independent'].map(mode=>state.data.sessions[l.id+':'+mode]).filter(Boolean);
  const active=sessions.some(s=>!s.done),started=!!(guided||independent||recovered||r.attempts||sessions.length);
  const mastered=independent>=2,canAdvance=new Set([...(r.independent||[]),...(r.recovered||[])]).size>=2;
  return {lesson:l,guided,independent,recovered,attempts:r.attempts||0,active,started,mastered,
   label:mastered?'Две новые задачи самостоятельно':canAdvance?'Закреплено на знакомых задачах':independent?'Одна новая задача самостоятельно':guided?'Есть пошаговая практика':active?'Есть незавершённая задача':'Можно начать по шагам'};
 });
 const next=journey?.choose({lessons,state,exams});
 const supported=rows.filter(r=>r.guided>0).length,independent=rows.filter(r=>r.independent>0).length,mastered=rows.filter(r=>r.mastered).length;
 const topic=r=>'<article class="progress-topic" data-progress-topic="'+r.lesson.id+'"><h3><a href="#lesson/'+r.lesson.id+'">'+esc(r.lesson.title)+'</a></h3><p class="lesson-status">'+esc(r.label)+'</p><progress value="'+Math.min(2,r.independent)+'" max="2" aria-label="'+esc(r.lesson.title)+': самостоятельное освоение"></progress><details class="progress-topic-evidence"><summary>Попытки и помощь</summary><p>С опорой: '+r.guided+' разных задач<br>Новые самостоятельно: '+r.independent+' из 3<br>Знакомые без ошибок и подсказок: '+r.recovered+'<br>Завершённых попыток: '+r.attempts+'</p></details></article>';
 const used=new Set(),sections=exams.map(e=>{const ids=new Set([...(e.starterIds||[]),...e.lessonIds]),items=rows.filter(r=>ids.has(r.lesson.id));items.forEach(r=>used.add(r.lesson.id));return {id:String(e.number||e.id),title:(e.number?'№'+e.number+' · ':'Дополнительно · ')+e.title,href:globalThis.ProfileCalmData.hash(e),items};});
 const foundations=rows.filter(r=>!used.has(r.lesson.id));if(foundations.length)sections.push({id:'foundations',title:'Основа и тригонометрия',href:'#readiness',items:foundations});
 const groupsHTML=sections.filter(g=>g.items.length).map(g=>{
  const worked=g.items.filter(r=>r.started),unstarted=g.items.filter(r=>!r.started),done=g.items.filter(r=>r.mastered).length;
  return '<details class="panel progress-group" data-progress-group="'+g.id+'"><summary><span>'+esc(g.title)+'</span><span class="progress-group-count">'+done+' из '+g.items.length+' тем · начато '+worked.length+'</span></summary><p class="small">Два новых самостоятельных условия: '+done+' из '+g.items.length+' тем.</p><p><a href="'+g.href+'">Открыть раздел →</a></p><div class="progress-topic-list">'+worked.map(topic).join('')+'</div>'+(unstarted.length?'<details class="progress-unstarted"><summary>Ещё не начинали · '+unstarted.length+' тем</summary><div class="progress-topic-list">'+unstarted.map(topic).join('')+'</div></details>':'')+'</details>';
 }).join('');
 let secondPart='';
 if(globalThis.ProfileSecondPart){let storage;try{storage=localStorage;}catch(_){}secondPart='<section class="progress-second-part"><h2>Вторая часть</h2><p class="small">У каждого раздела свои проверки. Ниже сохранены результаты прежних дополнительных тренажёров.</p><p><a href="/ege-profil/part-two/index.html#progress">Прогресс курса второй части №13–19 →</a></p>'+ProfileSecondPart.items.map(item=>{const p=ProfileSecondPart.progress(item,storage);return '<details class="panel progress-group"><summary><span>№'+item.number+' · '+esc(item.title)+'</span><span class="progress-group-count">Прежние материалы: '+esc(p.text)+'</span></summary>'+(p.detail?'<p>'+esc(p.detail)+'</p>':'')+'<p class="small">'+esc(item.coverage)+'</p><a href="'+esc(item.href)+'">Открыть раздел →</a></details>';}).join('')+'</section>';}
 shell('<section class="lesson-head"><p class="eyebrow">Мой прогресс</p><h1>Что уже получается.</h1><p class="lead">Каждый шаг виден: работа с помощью, самостоятельный результат и две новые задачи без подсказок.</p></section>'+
 '<section class="journey-progress-summary" aria-label="Результаты учебного маршрута"><div class="journey-progress-metric"><strong>'+supported+'</strong><span>тем разобрано с опорой</span></div><div class="journey-progress-metric"><strong>'+independent+'</strong><span>тем с самостоятельным результатом</span></div><div class="journey-progress-metric"><strong>'+mastered+' из '+lessons.length+'</strong><span>тем: два новых условия самостоятельно</span></div></section>'+
 (next?'<section class="panel journey-next progress-next"><p class="eyebrow">Следующий шаг</p><h2>'+esc(byId.get(next.lessonId)?.title||next.label)+'</h2><p>'+esc(next.reason)+'</p><a class="button" id="progress-continue" href="'+esc(next.href)+'">'+esc(next.label)+'</a></section>':'')+
 '<section class="progress-course-groups"><h2>Темы и результаты</h2><p class="small">Раскройте нужный номер, чтобы посмотреть темы, попытки и помощь.</p>'+groupsHTML+'</section>'+secondPart+
 '<section class="panel progress-report"><h2>Отчёт для учителя</h2><details><summary>Как передать результаты</summary><p>Это локальная история этого браузера. Скачанный отчёт можно передать учителю или родителю: его откроет <a href="../teacher.html">кабинет учителя</a> кнопкой «Открыть полный отчёт». Облачный журнал групп здесь не подключён.</p></details><div class="actions">'+button('Скачать полный отчёт','export')+(state.original?button('Скачать исходное сохранение','raw-export','button quiet'):'')+'</div></section>'+
 '<details class="panel progress-explainer"><summary>Как читать результаты</summary><p>Две разные новые задачи решены с первой попытки без помощи — текущий рубеж темы. Он не подтверждает сохранение умения после перерыва.</p><p>Самостоятельные задачи берутся из отдельного набора. Когда все три уже открывались, начнутся повторы с явной отметкой. Два разных чистых решения знакомых условий отмечаются отдельно: «Закреплено на знакомых задачах». Они позволяют продолжить маршрут, но не увеличивают число новых самостоятельных успехов.</p><p>Одна тема может иметь несколько отметок: например, сначала работу с опорой, затем самостоятельное решение.</p></details>');
 const continueButton=document.getElementById('progress-continue');if(continueButton)continueButton.onclick=()=>{if(next.lessonId){const current=state.start(next.lessonId,next.mode,false);if(next.fresh&&current.done)state.start(next.lessonId,next.mode,true);}};
 document.getElementById('export').onclick=()=>download(JSON.stringify(globalThis.PROGRESS_CODE?.fullReport?PROGRESS_CODE.fullReport(state.export(),lessons):state.export(),null,2),'ege-profile-full-report.json');
 const raw=document.getElementById('raw-export');if(raw)raw.onclick=()=>download(state.original,'ege-profile-original-save.txt','text/plain');
}
function sources(){
 const rows=examMap.entries.map(entry=>'<tr><td>'+entry.number+'</td><td>'+esc(entry.title)+'</td><td>'+entry.part+'</td><td>'+entry.points+'</td></tr>').join('');
 shell('<section class="panel repair-panel"><p class="eyebrow">Содержание и источники</p><h1>Подготовка к профильному ЕГЭ 2027</h1><p>'+lessons.length+' учебных тем, '+lessons.reduce((n,l)=>n+l.tasks.length,0)+' авторских задач в программе START. Первая часть экзамена — №1–12, вторая — №13–19. Максимум — 32 первичных балла.</p><p>Нумерация сверена с <b>утверждённой спецификацией ФИПИ 2027</b> 15 ноября 2026 года. <a href="https://fipi.ru/ege/demoversii-specifikacii-kodifikatory" target="_blank" rel="noopener">Официальная страница ФИПИ</a> · <a href="https://doc.fipi.ru/ege/demoversii-specifikacii-kodifikatory/2027/ma_11_2027.zip">Архив по математике</a>.</p><div class="course-table-wrap"><table class="course-numbering"><thead><tr><th>№</th><th>Тема</th><th>Часть</th><th>Баллы на экзамене</th></tr></thead><tbody>'+rows+'</tbody></table></div><h2>Финансовая подготовка к №16</h2><p>В финансовом разделе 16 тем и 96 задач. В 13 подробных темах — 39 пар: разобранное условие и другое условие для самостоятельной работы. Это авторские упражнения на проценты, долг, платежи и порядок событий.</p><p>Проверка числового ответа помогает освоить расчёт. Она не подтверждает полноту письменного решения и не выставляет экзаменационные баллы. Маршрут не охватывает все возможные финансовые модели экзамена.</p><h2>Дополнительные темы и старые ссылки</h2><p>Первообразную и площадь изучаем в <a href="#fipi/2027/8">задании №8</a>. Случайные величины и оптимизация доступны в дополнительных разделах. Старые закладки сохраняют прежнюю тему; на странице показан её актуальный экзаменационный номер или статус дополнительной подготовки.</p><p>Упражнения и смешанная проверка помогают выбирать способ решения. Это учебный маршрут, а не полный пробный экзамен. Собственное письменное обоснование второй части проверяется отдельно по критериям и с преподавателем.</p><p>Результаты сохраняются в этом браузере; их можно скачать. У отдельных курсов свои тетради и отчёты.</p><a class="button" href="#calm">К карте подготовки</a></section>');
}
function currentExam(number){
 const entry=examMap?.get(Number(number));if(!entry)return calm.route();
 if(entry.source==='start')return calm.route(globalThis.ProfileCalmData.project(entry));
 if(entry.number===15)return inequalities();
 const item=globalThis.ProfileSecondPart?.items.find(item=>item.number===entry.number);
 shell('<p class="breadcrumb"><a href="#calm">← Весь маршрут профиля</a></p><section class="lesson-head"><p class="eyebrow">Вторая часть · №'+entry.number+'</p><h1>'+esc(entry.title)+'</h1><p>'+esc(item?.goal||'Подготовка развёрнутого решения')+'</p><p>'+esc(item?.coverage||'Письменное обоснование проверяется отдельно.')+'</p><a class="button" href="'+esc(examMap.href(entry))+'">Открыть учебный маршрут</a></section>');
}
function courseBoard(){
 const sections=[['Логарифмы',['expr-logarithms','algebra-logarithmic','fn-explog']],['Тригонометрия: понять основу',['trig-angle','trig-coordinates','trig-special','trig-tangent']],['Тригонометрия: применить формулы',['algebra-cosine','algebra-double-angle']]];
 shell('<section class="lesson-head"><p class="eyebrow">ЕГЭ профиль · совместный урок</p><h1>Логарифмы и тригонометрия</h1><p class="lead">Выберите тему. Исследуйте модель вместе, решите задачу по шагам и попробуйте новое условие.</p><p>Для основ с нуля откройте «Тригонометрия с нуля · окружность» в выборе тренажёра на доске.</p></section>'+sections.map(([title,ids])=>'<section><h2>'+title+'</h2><div class="exam-topics">'+ids.map(id=>{const l=byId.get(id);return '<article class="exam-topic"><div><h3>'+esc(l.title)+'</h3><p>'+esc(l.summary)+'</p><span class="small">'+status(l)+'</span></div><div class="topic-actions"><a class="button" href="#lesson/'+id+'">Открыть тему</a><a href="#practice/'+id+'/guided">Решить вместе по шагам</a><a href="#practice/'+id+'/independent">Проверить себя</a></div></article>';}).join('')+'</div></section>').join(''));
}
// New study links enter the first checked step. An unfinished test takes
// precedence over automatic help, even when it was started in another tab.
function learn(l){
 const current=activeIndependent(l),round=calm.checkpoint.snapshot().round;
 const item=round&&!round.complete&&round.items[round.index];
 const checkpoint=item?.taskId&&!item.submitted&&!item.assisted;
 const test=current&&!current.done&&!current.assisted&&!current.answers.length;
 function begin(){
  // Prefer an unseen multi-step example in the study pool. The last
  // three tasks are reserved for independent attempts. start() resumes
  // existing work by its original ID, regardless of the ordering here.
  const entry=practiceCatalog.find(item=>item.id===l.id),tasks=entry.tasks;
  const first=tasks.slice(0,-3).find(t=>t.steps.length>1&&!state.data.seen[t.id]);
  if(first&&first!==tasks[0])entry.tasks=[first,...tasks.filter(t=>t!==first)];
  try{
   if(state.start(l.id,'guided').done)state.start(l.id,'guided',true);
  }finally{entry.tasks=tasks;}
  historyReplace('#practice/'+l.id+'/guided');route();
 }
 if(!test&&!checkpoint)return begin();
 const affected=[checkpoint&&'в текущем вопросе смешанной проверки',test&&'в самостоятельной задаче по этой теме'].filter(Boolean).join(' и ');
 shell('<section class="lesson-head"><h1>'+esc(l.title)+'</h1><p>Сохранена незавершённая работа. Если открыть разбор, мы отметим помощь '+affected+'.</p><div class="actions">'+
  (checkpoint?'<a class="button" href="#checkpoint">Продолжить проверку</a>':'<a class="button" href="#practice/'+l.id+'/independent">Продолжить самостоятельно</a>')+
  button('Разобрать с помощью','learn-with-help','button quiet')+'</div></section>');
 document.getElementById('learn-with-help').onclick=begin;
}
function route(){
 if(!boardSession&&location.hash.startsWith('#learn/')){
  const lesson=byId.get(location.hash.slice(7));if(lesson)return learn(lesson);
 }
 if(boardSession&&!boardAdapter.validRoute(location.hash))historyReplace(boardAdapter.defaultRoute);const [page,id,mode]=location.hash.slice(1).split('/');if(boardAdapter?.marker==='log-trig'&&page==='course')return courseBoard();if(!boardSession)calm?.beforeRoute(page);if(page==='fipi'&&id==='2027')return currentExam(mode);if(page==='topic'){const entry=examMap?.topic(id);if(entry?.source==='start')return calm.route(globalThis.ProfileCalmData.project(entry));if(entry)return shell('<section class="panel"><h1>'+esc(entry.title)+'</h1><p>Дополнительная учебная тема.</p><a class="button" href="'+esc(examMap.href(entry))+'">Открыть тему</a></section>');}if(page==='calm')return calm.route(id);if(page==='example')return calm.example(id);if(page==='checkpoint')return calm.check();if(page==='checkpoint-pause')return calm.checkPause();if(page==='pause'&&byId.has(id)&&['guided','plan','independent'].includes(mode)){const l=byId.get(id),s=state.data.sessions[id+':'+mode];return shell('<section class="panel"><h1>Можно сделать паузу.</h1><p>'+esc(l.title)+'. '+(mode==='guided'?'Текущий шаг: '+((s?.step||0)+1)+'.':'')+' Введённый ответ сохранён.</p><a class="button" href="#practice/'+id+'/'+mode+'">Продолжить с того же места</a></section>');}if(page==='repair-task'&&byId.has(id)){const s=activeIndependent(byId.get(id));if(s&&!s.done){markHelp(s,'independent');setReturn('#practice/'+id+'/independent');state.remediate(id,s.taskId);location.hash='practice/'+id+'/guided';return;}}if(page==='readiness')return readiness();if(page==='diagnostic')return diagnose();if(page==='part-one')return partOne();if(page==='first-three')return firstThree();if(page==='exam'&&id==='15')return stereometryCourse();if(page==='exam'&&id==='16')return inequalities();if(page==='exam'&&examNames[Number(id)])return exam(Number(id));const l=byId.get(id);if(page==='lesson'&&l)return lesson(l);if(page==='practice'&&l&&['guided','plan','independent'].includes(mode))return practice(l,mode);if(page==='repair'&&l&&['guided','plan','independent'].includes(mode))return repair(l,mode);if(page==='progress')return progress();if(page==='sources')return sources();if(page==='home')return home();calm.route();}
function createCalm(){return ProfileCalmUI.create({lessons,state,main,shell,esc,format,questionInput,save,route,download,setReturn,board,storage:boardSession?.storage,shared:!!boardSession,isApplyingRemoteState:()=>applyingBoardState,trackBoardView,setCleanup(fn){cleanup=fn;}});}
function historyReplace(hash){window.history.replaceState(null,'',location.pathname+location.search+hash);}
function getBoardState(){return {
 route:location.hash,returnToTask,progress:boardSession.progress(state.data),preferences:boardSession.preferences(calm.getBoardState(),state.data.sessions),
 view:{hintOpen:!!document.getElementById('hint-box')&&!document.getElementById('hint-box').hidden,difficultyOpen:!!document.getElementById('difficulty-help')&&!document.getElementById('difficulty-help').hidden,feedback:boardFeedback,details:boardSession.readDetails(main),help:boardHelp?{...boardHelp}:null,model:boardViews.get('model')?.dispose.getBoardState?.()||null,solution:boardViews.get('solution')?.dispose.getBoardState?.()||null}
};}
function applyBoardState(value){
 if(!boardSession.validateState(value))throw new TypeError('Invalid '+boardAdapter.marker+' board state');
 // Validate every value before changing memory, route or DOM. Rendering a remote
 // snapshot must not start/finish attempts, award help, persist or publish.
 clearTimeout(boardNotifyTimer);applyingBoardState=true;
 try{
  boardSession.replace(value);returnToTask=value.returnToTask;state=createState();calm=createCalm();calm.bindToggle();historyReplace(value.route);route();
  for(const key of ['model','solution']){const view=boardViews.get(key);if(value.view[key]!==null){view.dispose.applyBoardState(value.view[key]);view.afterApply?.(value.view[key]);}}
  boardRenderHint(value.view.hintOpen);boardRenderFeedback(value.view.feedback);boardRenderHelp(value.view.help);
  const difficulty=document.getElementById('difficulty-help');if(difficulty)difficulty.hidden=!value.view.difficultyOpen;
  boardSession.applyDetails(main,value.view.details);
 }finally{applyingBoardState=false;}
}
function connectBoard(){
 const api={getState:getBoardState,applyState:applyBoardState,validateState:boardSession.validateState};
 window[boardAdapter.debugKey]=Object.freeze(api);
 if(typeof globalThis.MathExamBoard?.register!=='function'){
  boardConnectionWarning='Не удалось подключить общую доску. Обновите страницу, чтобы продолжить совместный урок.';warn();main.inert=true;document.getElementById('calm-toggle').disabled=true;return;
 }
 const schedule=()=>{if(applyingBoardState)return;clearTimeout(boardNotifyTimer);boardNotifyTimer=setTimeout(()=>{if(!applyingBoardState)boardNotify();},0);};
 MathExamBoard.register({id:boardAdapter.id,version:'1.0.0',stateSchemaVersion:1,parentOrigin:location.origin,getState(){const value=getBoardState();if(!boardSession.validateState(value))throw new TypeError('Profile board view is not ready to publish');return value;},applyState:applyBoardState,subscribe(notify){
  boardNotify=notify;const events=['click','input','change','submit','toggle','keydown','pointermove','pointerup'];
  events.forEach(name=>document.addEventListener(name,schedule,true));window.addEventListener('hashchange',schedule);
  return ()=>{clearTimeout(boardNotifyTimer);events.forEach(name=>document.removeEventListener(name,schedule,true));window.removeEventListener('hashchange',schedule);boardNotify=()=>{};};
 }});
}
// Consume a book entry only once, so “Вспомнить правило” remains a lesson.
if(!boardSession&&location.hash.startsWith('#lesson/')&&byId.has(location.hash.slice(8))){
 const entry=new URL(location.href);
 if(entry.searchParams.get('guide')==='steps'){
  entry.searchParams.delete('guide');entry.hash='learn/'+location.hash.slice(8);
  window.history.replaceState(null,'',entry.href);
 }
}
calm=createCalm();calm.bindToggle();window.addEventListener('hashchange',route);route();if(boardSession)connectBoard();
})();
