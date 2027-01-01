(function(){
 'use strict';
 var main=document.getElementById('main'),notice=document.getElementById('notice');
 // Cached workshop pages can load app.js and state.js from different releases.
 if(main.dataset.workshopBoot)return;
 main.dataset.workshopBoot='starting';
 function readyState(){
  var api=window.WorkshopState;
  return api&&api.preservesV6FractionDrafts===true&&typeof api.checkpointVilenkin==='function'&&typeof api.restoreVilenkin==='function'&&typeof api.clearVilenkin==='function';
 }
 function loadState(event){
  if(main.dataset.workshopBoot==='loading'||main.dataset.workshopBoot==='ready')return;
  main.dataset.workshopBoot='loading';
  main.setAttribute('aria-busy','true');
  main.replaceChildren();
  notice.textContent='Загружаем мастерскую…';
  var script=document.createElement('script');
  script.src=new URL('state.js?v=20261203-v6-archive-recovery',window.location.href).href;
  script.onload=script.onerror=function(){
   script.onload=script.onerror=null;
   script.remove();
   main.removeAttribute('aria-busy');
   if(readyState()){
    notice.textContent='';
    startWorkshop(window.WorkshopState);
    if(event&&document.activeElement===document.body)main.focus({preventScroll:true});
    return;
   }
   main.dataset.workshopBoot='failed';
   notice.textContent='Не удалось загрузить мастерскую. Сохранённые записи останутся в этом браузере.';
   var retry=document.createElement('button');
   retry.type='button';
   retry.id='retry-workshop-state';
   retry.textContent='Повторить загрузку';
   retry.addEventListener('click',loadState);
   main.replaceChildren(retry);
   if(document.activeElement===document.body||document.activeElement===main)retry.focus({preventScroll:true});
  };
  document.head.appendChild(script);
 }
 if(readyState())startWorkshop(window.WorkshopState);else loadState();
 function startWorkshop(S){
 main.dataset.workshopBoot='ready';
 var C=window.WorkshopCurriculum,M=window.WorkshopMath,ids=C.lessons.map(function(l){return l.id;}),V5Q=window.Vilenkin5Quality;
 var boardFrame=['board','room','embed','embedded','groupLesson'].some(k=>new URLSearchParams(location.search).has(k))||document.body.hasAttribute('data-vilenkin5-board')||window.self!==window.top&&(/^(?:#lesson\/(?:m9|v[56]f-)|#(?:m9-check|m9-unit|v[56]-unit)\/|#course\/(?:makarychev9|vilenkin[56])$)/.test(location.hash)||['makarychev9','vilenkin5','vilenkin6'].includes(new URLSearchParams(location.search).get('course')));
 // Some browsers reject the storage getter itself before load can catch it.
 var personalStore;
 if(!boardFrame){try{personalStore=localStorage;}catch(e){personalStore=null;}}
 var storageOff=!boardFrame&&!personalStore;
 var restored=boardFrame?{state:S.blank(),warning:''}:storageOff?
   {state:S.blank(),warning:'Сохранение отключено. Можно заниматься до закрытия страницы.',blocked:true}:
   S.load(personalStore,ids,M),state=restored.state,blocked=restored.blocked||false,session=null,returns=[],filter='',area='',teacher=S.teacherBlank(),filePurpose='',activeGroup='',assignmentCode='',flash='',teacherBlocked=storageOff,lastDiagnostic=null;
 // A bounded history must not freeze practice at one seed after 3000 answers.
 // Remember the last practice seed before opening the lesson's explanation.
 var practiceSeeds=Object.create(null);if(state.last&&state.last.mode==='practice')practiceSeeds[state.last.skill]=state.last.seed;
 var missingCourses=!C.pathById;if(missingCourses){C.paths=[];C.pathById=Object.create(null);notice.textContent='Обновите страницу, чтобы загрузить новые учебные маршруты. Прежние уроки и данные доступны.';}
 var activeCourse=new URLSearchParams(location.search).get('course')||'';if(!C.pathById[activeCourse])activeCourse='';
 if(restored.warning)notice.textContent=restored.warning;
 try{var t=boardFrame||storageOff?null:personalStore.getItem(S.TEACHER);if(t)teacher=S.validateTeacher(JSON.parse(t),ids);}catch(e){teacherBlocked=true;notice.textContent='Не удалось прочитать кабинет преподавателя. Исходная запись сохранена; новая работа доступна после импорта корректной копии.';}
 function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
 // Display only; input values and stored answer fingerprints remain plain text.
 function v6Display(value){
  var source=String(value),out='',last=0,re=/(\([^()\n]+\)|\d+|[a-zA-Z]|\?)\s*\/\s*(\([^()\n]+\)|\d+|[a-zA-Z]|\?)/g,m;
  while((m=re.exec(source))){
   if(/[\w/]/.test(source[m.index-1]||'')||/[\w/]/.test(source[re.lastIndex]||''))continue;
   var part=function(x){return x[0]==='('?v6Display(x.slice(1,-1)):esc(x);};
   out+=esc(source.slice(last,m.index))+'<span class="v6-stacked-fraction" role="math" aria-label="'+esc(m[0])+'"><span>'+part(m[1])+'</span><span>'+part(m[2])+'</span></span>';
   last=re.lastIndex;
  }
  return out+esc(source.slice(last));
 }
 function v6FactorWork(part,correct){
  var w=part.factorWork;if(!w)return '';
  function factors(n){var a=[];for(var p=2;p*p<=n;p++){while(n%p===0){a.push(p);n/=p;}}if(n>1)a.push(n);return a;}
  var left=factors(w.x),right=factors(w.y),matchLeft=[],matchRight=[],used=new Set();
  left.forEach(function(p,i){var j=right.findIndex(function(q,k){return q===p&&!used.has(k);});if(j>=0){used.add(j);matchLeft.push(i);matchRight.push(j);}});
  var matching=w.phase!=='divide';
  function column(n,parts,count,side){
   var shown=Math.min(parts.length,count+(correct&&w.phase==='divide'&&w.side===side?1:0)),rows='',remaining=n;
   for(var i=0;i<shown;i++){
    var common=(side==='left'?matchLeft:matchRight).includes(i),cls=matching?(common?' factor-common':' factor-extra'):'';
    rows+='<div class="v6-factor-row"><span>'+remaining+'</span><span class="v6-factor-chip'+cls+'">'+parts[i]+'</span></div>';
    remaining/=parts[i];
   }
   rows+='<div class="v6-factor-row"><span>'+remaining+'</span><span>'+(remaining!==1&&w.side===side&&!correct?'?':'')+'</span></div>';
   return '<div class="v6-factor-col"><strong>'+n+'</strong><div>'+rows+'</div></div>';
  }
  return '<div class="v6-factor-work" aria-label="Разложение на простые множители"><div class="v6-factor-columns">'+column(w.x,left,w.leftCount,'left')+column(w.y,right,w.rightCount,'right')+'</div>'+(matching?'<div class="v6-factor-legend"><span class="factor-common">Одинаковые множители</span><span class="factor-extra">Оставшиеся множители</span></div>':'<p class="tiny">Дели на простое число, пока слева не получится 1.</p>')+'</div>';
 }
 function v6MixedWork(part,correct){
  var w=part.mixedWork;if(!w)return '';
  var d=w.den,n=w.un,m=w.wn,phase=w.phase,borrow=w.borrow,minus=w.minus;
  function frac(a,b){return '<span class="v6-stacked-fraction" role="math" aria-label="'+esc(a)+' из '+esc(b)+'"><span>'+esc(a)+'</span><span>'+esc(b)+'</span></span>';}
  function mixed(i,a){if(a===0)return esc(i);if(i===0)return frac(a,d);return '<span class="v6-mixed-whole">'+esc(i)+'</span> '+frac(a,d);}
  function strip(k,extra){var html='<div class="v6-mixed-strip" style="--cells:'+d+'" aria-hidden="true">';for(var j=0;j<d;j++)html+='<span class="'+(j<k?(extra?'borrowed':'filled'):'')+'"></span>';return html+'</div>';}
  var original=mixed(w.whole,n)+(minus?' − ':' + ')+mixed(w.other,m);
  var eq=original,visual='',label='';
  if(phase==='compare'){
   label='После приведения к общему знаменателю';
   visual='<div class="v6-mixed-bars"><div>'+frac(n,d)+strip(n,false)+'</div><div>'+frac(m,d)+strip(m,false)+'</div></div>';
  }else if(phase==='fraction-result'&&minus&&n===m){
   label='Вычитаем одинаковые дробные части';
   eq=frac(n,d)+' − '+frac(m,d)+' = '+(correct?'0':'?');
   visual='<div class="v6-mixed-bars"><div>'+strip(n,false)+'</div><div>'+strip(m,false)+'</div></div>';
   if(correct)visual+='<p>Дробная часть равна нулю. Осталась разность целых частей.</p>';
  }else if(phase==='borrow-whole'||phase==='borrow-unit'||phase==='borrow-fraction'){
   label='Занимаем одну целую единицу';
   var whole=phase==='borrow-whole'&&!correct?'?':w.whole-1;
   var unit=phase==='borrow-whole'||phase==='borrow-unit'&&!correct?'?':d;
   eq=mixed(w.whole,n)+' = '+esc(whole)+' + '+frac(unit,d)+' + '+frac(n,d);
   visual='<div class="v6-mixed-bars"><div><b>Одна целая единица</b>'+strip(d,true)+'</div><div><b>Исходная дробная часть</b>'+strip(n,false)+'</div></div>';
   if(phase==='borrow-fraction')eq+=' = '+esc(w.whole-1)+' + '+frac(correct?n+d:'?',d);
  }else if(phase==='carry-unit'||phase==='carry-whole'||phase==='carry-fraction'){
   label='Из дробной суммы выделяем целую единицу';
   var sum=n+m,total=w.whole+w.other;
   eq=esc(total)+' + '+frac(sum,d)+' = '+esc(phase==='carry-whole'&&!correct?'?':phase==='carry-unit'&&!correct?total:total+1)+' + '+frac(phase!=='carry-fraction'||!correct?'?':sum-d,d);
   if(phase==='carry-unit'&&!correct)eq=esc(total)+' + '+frac(sum,d)+' = '+esc(total)+' + ? + '+frac('?',d);
   visual='<div class="v6-mixed-bars"><div><b>Одна целая единица</b>'+strip(d,true)+'</div><div><b>Остаток дробной части</b>'+strip(sum-d,false)+'</div></div>';
  }else{
   label='Целые части отдельно, дробные части отдельно';
   var leftWhole=w.whole-(borrow?1:0),leftNum=n+(borrow?d:0);
   eq='('+esc(leftWhole)+(minus?' − ':' + ')+esc(w.other)+') '+' + '+'('+frac(leftNum,d)+(minus?' − ':' + ')+frac(m,d)+')';
  }
  return '<section class="v6-mixed-work"><p class="tiny">'+label+'</p><div class="v6-mixed-equation">'+eq+'</div>'+visual+'</section>';
 }
 function v6NumberTheoryLinks(l){
  if(!l.v6Course||l.point<6||l.point>11)return '';
  return '<aside class="panel v6-prerequisite-links"><b>'+(l.point===7?'Сокращение и НОД':l.point===8||l.point>=9?'НОК и общий знаменатель':'Разложение на простые множители')+'</b><p>Разложи числа столбиком, сопоставь одинаковые множители. Для НОК возьми все множители одного числа и добавь недостающие из другого; для НОД — только общие.</p><div class="row"><a class="button quiet" href="/trainers/grade6-nok.html" target="_blank" rel="noopener noreferrer">НОК по шагам ↗</a><a class="button quiet" href="/trainers/grade6-nod.html" target="_blank" rel="noopener noreferrer">НОД по шагам ↗</a></div></aside>';
 }
 function fmt(a){return Array.isArray(a)?a.map(fmt).join('; '):typeof a==='object'?M.fmt(a):String(a);}
 function answerText(target){if(target.answerFormat==='m9-pairs')return target.answer.map(function(p){return '('+p.map(fmt).join(';')+')';}).join(';');if(target.answerFormat==='prime-factors')return target.answer.join(' · ');if(target.answerFormat==='decimal'){var n=typeof target.answer==='object'?target.answer.n/target.answer.d:target.answer;return Number.isInteger(n)?n+',0':String(n).replace('.',',');}return fmt(target.answer);}
 function button(label,cmd,value,cls){return '<button type="button" data-cmd="'+cmd+'" data-value="'+esc(value||'')+'" class="'+(cls||'')+'">'+label+'</button>';}
 function save(){if(blocked)return;if(window.WorkshopM9Learning)window.WorkshopM9Learning.checkpoint(state,session,Date.now());if(boardFrame)return;try{S.save(localStorage,state);}catch(e){notice.textContent='Браузер не сохранил изменения. Скачайте резервную копию в разделе прогресса.';}}
 function isVilenkin(id){var l=C.byId[id];return l&&(l.v5Course||l.v6Course);}
 var draftTimer;
 function hasVilenkinSession(){
  return session&&isVilenkin(session.id)||returns.some(function(parent){return isVilenkin(parent.id);});
 }
 function forgetVilenkinSession(){if(hasVilenkinSession()){session=null;returns=[];}}
 function canUsePersonalVilenkin(){return window.self===window.top&&!boardFrame&&!state.assignment&&!returns.length;}
 function personalVilenkin(){return canUsePersonalVilenkin()&&session&&isVilenkin(session.id)&&!session.diagnostic;}
 function saveLesson(){
  clearTimeout(draftTimer);
  if(V5Q&&session&&C.byId[session.id]?.v5Course)V5Q.checkpoint(session);
  if(personalVilenkin()){
   S.checkpointVilenkin(state,session);
   session.dirtyInput=false;
   if(session.incompatibleDraft){
    session.incompatibleDraft=false;
    document.getElementById('previous-vilenkin-draft')?.remove();
   }
  }
  save();
 }
 function flushDraftInput(){if(session&&session.dirtyInput)saveLesson();}
 function savedVilenkin(key){if(!canUsePersonalVilenkin())return null;return V5Q&&(key==='vilenkin5'||C.byId[key]?.v5Course)&&V5Q.restore(key)||S.restoreVilenkin(state,key,M);}
 function reconcileVilenkinQuality(draft){
  if(!canUsePersonalVilenkin())return null;
  if(!state.vilenkinDrafts[draft.id])return draft;
  // The canonical workshop draft owns generator compatibility and run evidence.
  // A richer scene must not hide an incompatible imported task or start a new run.
  var previous=S.restoreVilenkin(state,draft.id,M);
  if(!previous)return null;
  if(previous.mode!==draft.mode||previous.seed!==draft.seed)return draft;
  var detail=draft.v5Detail;
  if(detail){
   if(draft.step!==previous.step||!previous.attempt)detail.firstAttempt=null;
   if(detail.firstWrong&&detail.firstWrong.step>previous.step)detail.firstWrong=null;
   detail.atStep=previous.step;
  }
  return Object.assign(draft,previous,{v5Detail:detail});
 }
 function vilenkinCourseAction(course,next){
  var draft=savedVilenkin(course);
  var heading=draft?'Твоя сохранённая задача':'Твой следующий шаг';
  var action=draft?button('Вернуться к своей задаче','resume-vilenkin',course):button('Продолжить обучение','learn',next);
  if(draft&&next!==draft.id)action+=button('К следующему навыку','learn',next,'quiet');
  return '<p class="eyebrow">'+heading+'</p><h2>'+esc(C.byId[draft?draft.id:next].title)+'</h2><div class="row">'+action;
 }
 function saveTeacher(){if(boardFrame)return;if(teacherBlocked)throw Error('Сначала восстановите кабинет из корректной копии, чтобы не затереть повреждённую запись.');try{localStorage.setItem(S.TEACHER,JSON.stringify(teacher));}catch(e){notice.textContent='Кабинет не удалось сохранить. Скачайте его резервную копию.';}}
 function download(name,data,raw){var a=document.createElement('a'),url=URL.createObjectURL(new Blob([raw?data:JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
 function routeIds(){return state.route==='5'?C.grade5:state.route==='6'?C.grade6:ids;}
 function enterBoardFrame(){if((window.self!==window.top||document.body.hasAttribute('data-vilenkin5-board'))&&!boardFrame){boardFrame=true;state=S.blank();session=null;returns=[];practiceSeeds=Object.create(null);teacher=S.teacherBlank();teacherBlocked=false;activeGroup='';assignmentCode='';blocked=false;}}
 function nextSkill(){var list=state.assignment?state.assignment.skills:activeCourse?(C.pathById[activeCourse].coreIds||C.pathById[activeCourse].ids):routeIds();return list.find(function(id){return !state.skills[id]||state.skills[id].checks.length<2;})||list[0];}
 function stats(){return {learned:ids.filter(function(id){return state.skills[id]&&state.skills[id].learned>0;}).length,independent:ids.filter(function(id){return state.skills[id]&&state.skills[id].checks.length>=2;}).length,retained:ids.filter(function(id){return state.skills[id]&&state.skills[id].reviews>0;}).length};}
 function routeSelect(){return '<label>Маршрут <select id="route"><option value="5" '+(state.route==='5'?'selected':'')+'>5 класс</option><option value="6" '+(state.route==='6'?'selected':'')+'>6 класс</option><option value="all" '+(state.route==='all'?'selected':'')+'>Все темы</option></select></label>';}
 function boardLink(hash,label){var u=new URL(location.href);u.hash=hash;var relative='/school/index.html'+u.search+u.hash,boardBase=location.protocol==='file:'?'https://mathexam.space/trainers/trainer-board.html':'../trainers/trainer-board.html';return window.self===window.top?'<a class="button quiet" href="'+boardBase+'?trainer='+encodeURIComponent(relative)+'" target="_blank" rel="noopener">'+(label||'Открыть на доске')+'</a>':'';}
 function skillRow(id,index){var l=C.byId[id];return '<article class="skill-row"><div><span class="badge">'+esc(l.area)+'</span>'+(l.enrichment?'<span class="badge warm">Дополнительно</span>':'')+'<h3>'+(index===undefined||l.edition||(l.v6Course||l.v5Course||l.m9Course)?'':String(index+1).padStart(2,'0')+'. ')+esc(l.title)+'</h3><p>'+esc(S.status(state,id,Date.now()))+' · около '+l.minutes+' минут</p></div>'+'<div class="row">'+button('Открыть','learn',id,'quiet')+boardLink('#lesson/'+id,'На доске')+'</div></article>';}
 function home(){
  var st=stats(),next=nextSkill(),due=S.due(state,routeIds(),Date.now());
  main.innerHTML='<section class="hero"><p class="eyebrow">Понять математику шаг за шагом</p><h1>У каждого открытия<br>есть первый шаг.</h1><p class="lead">Выбирай маршрут, исследуй модели и учись объяснять решение своими словами.</p>'+routeSelect()+'</section>'+
   (state.assignment?'<div class="panel featured"><span class="badge">Задание преподавателя</span><h2>'+esc(state.assignment.title)+'</h2><p>'+state.assignment.skills.map(function(id){return esc(C.byId[id].title);}).join(' · ')+'</p>'+button('Начать задание','learn',next)+' '+button('Завершить режим задания','leave-assignment','','quiet')+'</div>':'')+
   '<div class="grid section"><article class="card featured"><p class="eyebrow">Следующее занятие</p><h2>'+esc(C.byId[next].title)+'</h2><p>Наглядная модель, несколько понятных шагов, затем твоя самостоятельная попытка.</p>'+button(state.last?'Продолжить маршрут':'Начать учиться','learn',next)+'</article><article class="card"><p class="eyebrow">Проверка отправной точки</p><h2>Что уже получается?</h2><p>Короткая диагностика из восьми вопросов. Если не знаешь — можно пропустить и получить направление для работы.</p>'+button('Пройти диагностику','diagnostic','','quiet')+'</article></div>'+
   '<div class="grid three section"><div class="card stat"><span class="number">'+st.learned+'</span><p>тем разобрано по шагам</p></div><div class="card stat"><span class="number">'+st.independent+'</span><p>тем с двумя самостоятельными успехами</p></div><div class="card stat"><span class="number">'+due.length+'</span><p>тем ждут повторения</p></div></div>'+
   '<section class="panel section"><h2>Курсы 5–11 классов</h2><p>Последовательность уроков, диагностика и следующий шаг в каждом курсе.</p><a class="button" href="#courses">Выбрать курс →</a></section>'+
   '<section class="section"><h2>Выбери удобный вход</h2><div class="grid"><a class="card" href="#map"><h3>Найти трудную тему</h3><p>Дроби, знаки, проценты, задачи и геометрия.</p></a><a class="card" href="#books"><h3>Заниматься по учебнику</h3><p>Привязка к конкретному изданию с отметками полноты.</p></a><a class="card" href="#teacher"><h3>Подготовить занятие группы</h3><p>Выбрать темы, выдать код задания и разобрать отчёты.</p></a><a class="card" href="https://mathexam.space/ege-baza/"><h3>Готовиться к базовому ЕГЭ ↗</h3><p>Основное направление MathExam. Откроется опубликованный сайт.</p></a></div></section>'+
   '<section class="panel section"><h2>Есть код от преподавателя?</h2><label for="assignment-code" class="label">Вставь код задания</label><textarea class="code" id="assignment-code" spellcheck="false"></textarea>'+button('Открыть задание','load-code','','quiet')+'</section>';
 }
 function selectCourse(id){activeCourse=C.pathById[id]?id:'';var u=new URL(location.href);if(activeCourse)u.searchParams.set('course',activeCourse);else u.searchParams.delete('course');history.replaceState(null,'',u.pathname+u.search+u.hash);}
 function courseLinks(){return '<div class="grid">'+C.paths.map(function(p){var done=p.ids.filter(function(id){return state.skills[id]&&state.skills[id].checks.length>=2;}).length;return '<a class="card" href="#course/'+p.id+'"><span class="badge">'+(p.id==='vilenkin6'?'44 пункта учебника':p.ids.length+' тем')+'</span><h2>'+esc(p.title)+'</h2><p>'+esc(p.about)+'</p><p class="tiny">Два самостоятельных успеха: '+done+' / '+p.ids.length+'</p></a>';}).join('')+'</div>';}
 function courses(){main.innerHTML='<p class="eyebrow">Один навык — разные маршруты</p><h1>Выбери свой курс</h1><p class="lead">По классу, по теме или для восстановления основы. Можно начать с диагностики и вернуться к одному пробелу.</p><p class="tiny">Это рабочие учебные маршруты. Отдельные типы задач ещё расширяются; полное совпадение со всеми параграфами учебников не заявляется.</p>'+'<section class="panel"><h2>Макарычев: курсы и тренажёры</h2><div class="row"><a class="button" href="makarychev7/">7 класс · полный курс</a><a class="button" href="makarychev8/">8 класс · полный курс</a><a class="button" href="m9-exercises/">9 класс · тренажёр № 1–97</a></div><p class="tiny">Курсы 7–8 сохраняют свою работу отдельно от обзорной мастерской.</p></section>'+courseLinks()+'<section class="panel section"><h2>Геометрия: строить и доказывать</h2><div class="row"><a href="../geometry-course/index.html">Атанасян 7–9</a><a href="../stereo-course/index.html">Атанасян 10–11 · объёмные модели</a><a href="../geometry-merzlyak/index.html">Мерзляк 7–9</a><a href="../geometry-pogorelov/index.html">Погорелов 7–9</a></div><p>В этих мастерских — построения, доказательства и собственный прогресс.</p></section><section class="panel section"><h2>Целевые мастерские</h2><div class="row"><a href="../equations/index.html">Уравнения со 2 класса</a><a href="../ege-baza/percent/index.html">Проценты и части</a><a href="../ege-baza/work-rate/index.html">Землекопы без x</a><a href="../trainers/oge-basics/multiplication-division/division-lab.html">Деление уголком</a><a href="../ege-baza/index.html">ЕГЭ база</a></div></section>';}
 function v5Achievements(p){
  var groups=[['Первый самостоятельный шаг',p.ids,1],['Точные вычисления',['natural-add','natural-subtract','multiply-column','division-column'].map(function(k){return 'v5f-'+k;}),4],['Дроби в деле',['fraction-same-add','fraction-same-sub','fraction-multiply','fraction-divide'].map(function(k){return 'v5f-'+k;}),4],['Запятая на месте',['decimal-add','decimal-subtract','decimal-multiply','decimal-divide'].map(function(k){return 'v5f-'+k;}),4]];
  return '<section class="panel"><p class="eyebrow">Мои открытия</p><h2>Достижения за самостоятельность</h2><p>Навык учитывается после двух новых задач, решённых с первой попытки без подсказки. Работа с помощью остаётся полезным отдельным этапом.</p><div class="v5-achievements">'+groups.map(function(g){var n=g[1].filter(function(id){return state.skills[id]&&state.skills[id].checks.length>=2;}).length,unlocked=n>=g[2];return '<div class="v5-achievement '+(unlocked?'unlocked':'')+'"><b>'+(unlocked?'✓ ':'')+g[0]+'</b><p>'+Math.min(n,g[2])+' / '+g[2]+' навыков</p></div>';}).join('')+'</div></section>';
 }
 function v5Course(p){
  enterBoardFrame();selectCourse(p.id);var next=nextSkill(),done=p.ids.filter(function(id){return state.skills[id]&&state.skills[id].checks.length>=2;}).length;
  main.innerHTML='<a href="#courses">← Все курсы</a><section class="v6-hero v5-hero"><p class="eyebrow">Виленкин · 5 класс · 2023 · две части</p><h1>Понимать. Пробовать.<br>Решать самому.</h1><p class="lead">'+p.ids.length+' подробных занятий. Собирай числа, исследуй дроби, строй фигуры и объясняй каждый шаг.</p><div class="v6-summary"><span><b>51</b> пункт учебника</span><span><b>8</b> действий с дробями</span><span><b>5 → 6</b> связанный маршрут</span></div></section><section class="panel featured">'+vilenkinCourseAction(p.id,next)+button('Определить пробелы','course-diagnostic',p.id,'quiet')+boardLink('#course/vilenkin5')+'</div><p>'+done+' из '+p.ids.length+' навыков прошли самостоятельную проверку.</p><progress max="'+p.ids.length+'" value="'+done+'" aria-label="Самостоятельно проверенные навыки"></progress></section>'+v5Achievements(p)+'<section class="panel"><h2>Быстрый вход в дроби</h2><div class="v5-fraction-links">'+[['fraction-same-add','Обыкновенные: +'],['fraction-same-sub','Обыкновенные: −'],['fraction-multiply','Обыкновенные: ×'],['fraction-divide','Обыкновенные: ÷'],['decimal-add','Десятичные: +'],['decimal-subtract','Десятичные: −'],['decimal-multiply','Десятичные: ×'],['decimal-divide','Десятичные: ÷']].map(function(x){return '<a href="#lesson/v5f-'+x[0]+'">'+x[1]+'</a>';}).join('')+'</div><p>Действия сначала видны на модели, затем выполняются по шагам и самостоятельно.</p></section><section class="panel"><label for="v5-search">Найти занятие<input type="search" id="v5-search" placeholder="Например: 1.47, 5.46, дроби"></label><div id="v5-search-results" aria-live="polite"></div></section>'+p.chapters.map(function(ch,i){return '<section class="section"><p class="eyebrow">Раздел '+(i+1)+'</p><h2>'+esc(ch[0])+'</h2><div class="v6-unit-grid">'+p.units.filter(function(u){return u.point>=ch[1]&&u.point<=ch[2];}).map(function(u){return '<a class="v6-unit-card v5-unit-card" href="#v5-unit/'+u.point+'"><span class="badge">'+(u.point<=51?'Пункт '+u.point:u.point===52?'Применяем знания':'Дополнительно')+'</span><h3>'+esc(u.title)+'</h3><p>'+u.ids.length+' занятий</p><span>Открыть →</span></a>';}).join('')+'</div></section>';}).join('')+'<section class="panel"><h2>Продолжаем в шестом классе</h2><p>В уроках шестого класса есть кнопки возврата к конкретной основе пятого. При таком переходе сохраняется текущий шаг и введённый ответ.</p><a class="button" href="#course/vilenkin6">Открыть Виленкина 6 →</a></section><p class="tiny">Авторские объяснения и упражнения по 51 пункту учебника. Это не сборник решений каждого номера. Проценты и среднее вынесены в дополнительный мост к шестому классу. Прогресс хранится в этом браузере; резервная копия доступна в разделе «Мой прогресс».</p>';
  main.querySelector('.v5-hero h1').insertAdjacentHTML('afterend',finalCheckLink(p.id));
  if(V5Q)V5Q.courseView(main,p);
  main.insertAdjacentHTML('beforeend',v5NumberedLinks(p));
  document.getElementById('v5-search').oninput=function(e){var q=e.target.value.trim().toLowerCase();document.getElementById('v5-search-results').innerHTML=q.length<2?'':p.ids.concat(p.numbered||[],p.printedChecks||[]).filter(function(id){var l=C.byId[id];return (l.title+' '+l.explanation+' пункт '+l.point).toLowerCase().includes(q);}).map(function(id){return '<p><a href="#lesson/'+id+'">'+esc(C.byId[id].title)+'</a></p>';}).join('');};
 }
 function v5NumberedLinks(path,point){
  if(!path.numbered?.length)return '';
  const groups=new Map();
  for(const id of path.numbered){
   const lesson=C.byId[id],source=lesson.source;
   if(point&&source.point!==point)continue;
   const label='Часть '+source.part+', пункт '+source.point;
   if(!groups.has(label))groups.set(label,[]);
   groups.get(label).push('<li><a href="#lesson/'+id+'">'+esc(lesson.title)+'</a> · с. '+source.page+(source.pageEnd?'–'+source.pageEnd:'')+'</li>');
  }
  const checks=(path.printedChecks||[]).filter(id=>!point||C.byId[id].point===point);
  const checkLinks=checks.length?'<h3>Проверочные работы из учебника</h3><ul>'+checks.map(id=>{const l=C.byId[id];return '<li><a href="#lesson/'+id+'">'+esc(l.title)+'</a> · часть '+l.source.part+', с. '+l.source.page+'</li>';}).join('')+'</ul>':'';
  if(!groups.size&&!checks.length)return '';
  return '<section class="panel"><h2>Решаем по номерам учебника</h2><p>Виленкин, 5 класс, издание 2023 года.</p>'+Array.from(groups,([label,items])=>'<h3>'+label+'</h3><ul>'+items.join('')+'</ul>').join('')+checkLinks+'</section>';
 }
 function v5Unit(point){enterBoardFrame();var p=C.pathById.vilenkin5,u=p&&p.units[Number(point)-1];if(!u)return course('vilenkin5');selectCourse('vilenkin5');main.innerHTML='<a href="#course/vilenkin5">← Весь курс Виленкина 5</a><p class="eyebrow section">'+(u.point<=51?'Пункт '+u.point+' · часть '+u.part+' · с. '+u.page:'Практикум')+'</p><h1>'+esc(u.title)+'</h1><p class="lead">Смысл → модель → шаги решения → новая самостоятельная задача.</p><div class="skill-list">'+u.ids.map(skillRow).join('')+'</div>'+v5NumberedLinks(p,u.point)+boardLink('#v5-unit/'+u.point)+(u.point<p.units.length?'<p><a href="#v5-unit/'+(u.point+1)+'">Следующий пункт →</a></p>':'');}
 function v6Course(p){
  enterBoardFrame();selectCourse(p.id);var next=nextSkill(),done=p.ids.filter(function(id){return state.skills[id]&&state.skills[id].checks.length>=2;}).length;
  var chapters=[['Считаем и исследуем данные',1,5],['Делимость и дроби',6,17],['Отношения и геометрия',18,23],['Положительные и отрицательные числа',24,36],['Выражения, уравнения и графики',37,44],['Собираем знания вместе',45,46]];
  var standalone=canUsePersonalVilenkin();
  var previousEntry=standalone?'':'<section class="panel featured"><p class="eyebrow">Первая часть · задания учебника</p><h2>Разобраться шаг за шагом</h2><p>Короткие правила, настоящие номера Виленкина и решение по одному действию. Условие и выполненные шаги всегда видны.</p><a class="button" href="/courses/vilenkin-6-part-1/">Открыть обновлённую первую часть →</a></section>';
  var textbookEntry=standalone?'<section class="panel"><h2>Найти номер учебника</h2><p>В пунктах 1–23 можно разобрать выбранные номера первой части. В пунктах 24–44 есть практика по темам. Ответы в двух режимах сохраняются отдельно.</p><a class="button quiet" href="/courses/vilenkin-6-part-1/textbook.html#book">Указатель номеров первой части →</a><p><a href="/courses/vilenkin-6/#program">Оглавление обеих частей →</a></p></section>':'';
  main.innerHTML='<a href="#courses">← Все курсы</a>'+previousEntry+'<section class="v6-hero"><p class="eyebrow">Виленкин · 6 класс · '+(standalone?'единый годовой маршрут':'прежняя редакция')+' · две части</p><h1>Математика, которую<br>можно понять.</h1><p class="lead">В годовом курсе 44 пункта учебника. Выбери тему или открой указатель номеров первой части.</p><div class="v6-summary"><span><b>185</b> тематических занятий</span><span><b>6</b> проверочных работ</span><span><b>3</b> проекта</span></div></section><section class="panel featured">'+vilenkinCourseAction(p.id,next)+button('Определить пробелы','course-diagnostic',p.id,'quiet')+boardLink('#course/vilenkin6')+'</div><p>'+done+' из '+p.ids.length+' навыков прошли самостоятельную проверку. Подсказки и знакомые задания учитываются отдельно.</p><progress max="'+p.ids.length+'" value="'+done+'" aria-label="Самостоятельно проверенные навыки"></progress></section>'+textbookEntry+'<section class="panel"><h2>Выбери тему</h2><label for="v6-search">Найти занятие или пункт<input type="search" id="v6-search" placeholder="Например: проценты, смесь, дроби"></label><div id="v6-search-results" aria-live="polite"></div></section>'+chapters.map(function(ch,i){return '<section class="section v6-chapter"><p class="eyebrow">Раздел '+(i+1)+'</p><h2>'+ch[0]+'</h2><div class="v6-unit-grid">'+p.units.filter(function(u){return u.point>=ch[1]&&u.point<=ch[2];}).map(function(u){var n=u.ids.filter(function(id){return state.skills[id]&&state.skills[id].checks.length>=2;}).length;return '<a class="v6-unit-card" href="#v6-unit/'+u.point+'"><span class="badge">'+(u.point<=44?'Пункт '+u.point:'Практикум')+'</span><h3>'+esc(u.title)+'</h3><p>'+u.ids.length+' занятий · '+n+' проверено</p><span aria-hidden="true">Открыть маршрут →</span></a>';}).join('')+'</div></section>';}).join('')+'<section class="panel"><h2>Нужна основа пятого класса?</h2><p>Дроби, разряды, письменные вычисления и измерения доступны отдельными подробными уроками.</p><a class="button quiet" href="#course/vilenkin5">Открыть Виленкина 5 →</a></section><p class="tiny">Авторский подробный курс по темам учебника. Решения каждого нумерованного упражнения учебника не заявляются. Старые обзорные уроки и их результаты сохранены.</p>';
  main.querySelector('.v6-hero').insertAdjacentHTML('beforebegin',finalCheckLink(p.id));
  document.getElementById('v6-search').oninput=function(e){var q=e.target.value.trim().toLowerCase(),results=document.getElementById('v6-search-results');if(q.length<2){results.innerHTML='';return;}var found=p.ids.filter(function(id){var l=C.byId[id];return (l.title+' '+l.explanation+' пункт '+l.point).toLowerCase().includes(q);});results.innerHTML='<p>Найдено занятий: '+found.length+(found.length>30?'. Показаны первые 30 — уточни запрос.':'')+'</p>'+found.slice(0,30).map(function(id){return '<p><a href="#lesson/'+id+'">Пункт '+C.byId[id].point+' · '+esc(C.byId[id].title)+'</a></p>';}).join('');};
 }
 function v6Unit(point){enterBoardFrame();var p=C.pathById.vilenkin6,u=p.units&&p.units[Number(point)-1];if(!u)return course('vilenkin6');selectCourse('vilenkin6');main.innerHTML='<a href="#course/vilenkin6">← Весь курс Виленкина</a><p class="eyebrow section">'+(u.point<=44?'Пункт '+u.point+' · часть '+u.part+' · с. '+u.page:'Практикум')+'</p><h1>'+esc(u.title)+'</h1><p class="lead">Иди по порядку или выбери нужный навык. В каждом занятии: смысл, пример, исследование, решение по шагам и новые задачи.</p>'+(u.point===11?'<section class="panel featured"><p class="eyebrow">Короткий маршрут</p><h2>Вычитание смешанных чисел: три случая</h2><p>Одинаковые дробные части, вычитание без размена и размен одной целой — по порядку, затем новые самостоятельные примеры.</p><a class="button" href="#mixed-subtraction">Пройти три случая →</a></section>':'')+'<div class="skill-list">'+u.ids.map(skillRow).join('')+'</div>'+(u.point<=23&&canUsePersonalVilenkin()?'<section class="panel"><h2>Задания учебника</h2><p>Выбранные номера этого пункта с пошаговым разбором и самостоятельной практикой.</p><a class="button quiet" href="/courses/vilenkin-6-part-1/textbook.html#unit/'+u.point+'">Открыть номера пункта '+u.point+' →</a></section>':'')+(u.point<=44?'<p><a href="#lesson/v6-'+String(u.point).padStart(2,'0')+'">Краткий обзор пункта и прежние результаты →</a></p>':'')+boardLink('#v6-unit/'+u.point)+(u.point<46?'<p><a href="#v6-unit/'+(u.point+1)+'">Следующий пункт →</a></p>':'');}
 function mixedSubtraction(){
  enterBoardFrame();selectCourse('vilenkin6');
  var stages=[
   ['1','Одинаковые дробные части','После приведения дробные части взаимно уничтожаются.'],
   ['2','Дробной части хватает','Сначала НОК, затем вычитание целых и дробных частей.'],
   ['3','Нужно разменять одну целую','Одна целая превращается в доли общего знаменателя.'],
   ['4','Новые числа без подсказки','Три самостоятельных примера; помощь учитывается отдельно.']
  ];
  main.innerHTML='<a href="#v6-unit/11">← Пункт 11 Виленкина 6</a><p class="eyebrow section">Смешанные числа · вычитание</p>'+
   (flash?'<p class="feedback">'+esc(flash)+'</p>':'')+
   '<h1>Три случая — одно решение</h1><p class="lead">Сравни дробные части после приведения к общему знаменателю. Так станет видно, нужен ли размен одной целой.</p>'+
   '<ol class="mixed-route-list">'+stages.map(function(stage){return '<li><span class="badge">Шаг '+stage[0]+'</span><h2>'+stage[1]+'</h2><p>'+stage[2]+'</p></li>';}).join('')+'</ol>'+
   '<section class="panel featured"><h2>Начать с первого случая</h2><p>На каждом шаге вводи ответ сама. Дроби показаны с горизонтальной чертой; для разных знаменателей маршрут начинается с НОК.</p>'+
   button('Начать маршрут','mixed-route','0')+'</section><p><a href="#v6-unit/11">Вернуться ко всем занятиям пункта 11</a></p>';
 }
 function v6Theory(l){var display=l.v6Course?v6Display:esc;return '<section class="panel v6-theory" id="v6-theory"><p class="eyebrow">Понять</p><h2>В чём смысл</h2><p class="lead">'+display(l.explanation)+'</p><h2>Разберём на примере</h2><ol class="v6-worked">'+l.worked.map(function(step){return '<li>'+display(step)+'</li>';}).join('')+'</ol><details><summary>Частая ошибка — проверь себя</summary><p><b>Неверное рассуждение:</b> '+display(l.misconception)+'</p><p>'+display(l.explanation)+'</p></details><details><summary>Остановись и объясни</summary>'+l.reflect.map(function(q){return '<p>'+display(q)+'</p>';}).join('')+'</details></section>';}
  function m9Course(p){
  selectCourse(p.id);var next=nextSkill(),done=p.coreIds.filter(function(id){return state.skills[id]&&state.skills[id].checks.length>=2;}).length;
  main.innerHTML='<a href="#courses">← Все курсы</a><section class="v6-hero m9-hero"><p class="eyebrow">Макарычев · 9 класс · базовый уровень · 2023</p><h1>Алгебра становится<br>понятной.</h1><p class="lead">Исследуй графики, объясняй преобразования и решай самостоятельно. От первого смысла — к уверенной практике.</p><div class="v6-summary"><span><b>31</b> пункт учебника</span><span><b>'+p.ids.length+'</b> подробных занятия</span><span><b>5</b> лабораторий</span></div></section><section class="panel featured"><p class="eyebrow">Твой следующий шаг</p><h2>'+esc(C.byId[next].title)+'</h2><div class="row">'+button('Продолжить обучение','learn',next)+button('Определить пробелы','course-diagnostic',p.id,'quiet')+boardLink('#course/makarychev9')+'</div><p>'+done+' из '+p.coreIds.length+' навыков основного маршрута прошли самостоятельную проверку.</p><progress value="'+done+'" max="'+p.coreIds.length+'" aria-label="Самостоятельно проверенные навыки"></progress><p class="tiny">Подсказки помогают учиться. Для освоения нужны два новых самостоятельных успеха с первой попытки. Знакомые условия не повышают этот показатель.</p></section><section class="panel"><h2>На сегодняшнем уроке</h2><div class="m9-quick">'+[['root-square','Начать с чисел'],['shift-vertex','Двигать параболу'],['rational-solve','Решать уравнения'],['interval-rational','Собирать интервалы'],['system-substitute','Исследовать системы'],['arithmetic-sum','Открыть прогрессии']].map(function(x){return '<a href="#lesson/m9f-'+x[0]+'">'+x[1]+' →</a>';}).join('')+'</div><p>Начните с нужного пункта учебника или короткой диагностики. Один навык: объяснение → исследование → шаги решения → новые самостоятельные задачи.</p></section><section class="panel"><label for="m9-search">Найти тему или пункт<input id="m9-search" type="search" placeholder="Например: парабола, ОДЗ, пункт 17"></label><div id="m9-search-results" aria-live="polite"></div></section>'+p.chapters.map(function(ch,i){return '<section class="section"><p class="eyebrow">Глава '+(i+1)+'</p><h2>'+esc(ch[0])+'</h2><div class="v6-unit-grid">'+p.units.filter(function(u){return u.point>=ch[1]&&u.point<=ch[2];}).map(function(u){return '<a class="v6-unit-card m9-unit-card" href="#m9-unit/'+u.point+'"><span class="badge">Пункт '+u.point+' · с. '+u.page+'</span>'+(u.extra?'<span class="badge warm">Углубление</span>':'')+'<h3>'+esc(u.title)+'</h3><p>'+u.ids.length+' занятия · '+(u.extra?'по желанию':'основной маршрут')+'</p><span>Открыть →</span></a>';}).join('')+'</div></section>';}).join('')+'<section class="panel"><h2>Если не хватает основы</h2><p>Внутри занятий есть переходы к нужным дробям, знакам, формулам и преобразованиям. Кнопка возврата сохраняет исходное условие, шаг и введённый ответ на время перехода.</p><div class="row"><a class="button quiet" href="#course/vilenkin6">Виленкин · 6 класс</a><a class="button quiet" href="#progress">Мой прогресс и резервная копия</a></div></section><p class="tiny">По учебнику Макарычева, Миндюк, Нешкова, Суворовой под редакцией Теляковского: 15-е переработанное издание, Просвещение, 2023. Авторские объяснения и упражнения охватывают темы всех 31 пунктов. Это не решения каждого номера учебника. Пункты 6, 12, 18, 25 и 31 — дополнительные. Прогресс сохраняется в этом браузере; автоматического облачного журнала здесь нет.</p>';
  main.querySelector('.m9-hero h1').insertAdjacentHTML('afterend',
    '<div class="row"><a class="button quiet" href="../trainers/school-workshop-check/index.html?course=makarychev9">Итоговая работа за год</a>' +
    '<a class="button quiet" href="../trainers/school-workshop-check/index.html?course=makarychev9-semester1">Самостоятельная за первое полугодие</a></div>');
  main.querySelector('.m9-hero').insertAdjacentHTML('afterend','<section class="panel"><h2>Задачи по номерам учебника</h2><p>№ 1–97: 311 частей с пошаговыми решениями, своими примерами и построениями. Остальные номера ещё разрабатываются.</p><a class="button" href="m9-exercises/index.html">Найти свой номер →</a></section>');
  if(window.WorkshopM9Learning){var ms=window.WorkshopM9Learning.summary(state,p.ids,Date.now()),saved=state.last&&C.byId[state.last.skill]?.m9Course&&state.m9Drafts?.[state.last.skill];main.querySelector('.m9-hero').insertAdjacentHTML('afterend','<section class="panel"><h2>Твоя работа</h2><p>'+ms.independent+' самостоятельных ответов · '+ms.assisted+' с помощью · '+ms.corrected+' после исправления · '+ms.practice+' ответов в тренировке.</p>'+(saved?button('Продолжить сохранённую задачу','learn',state.last.skill):'')+(ms.due.length?'<p>Пора вспомнить: '+ms.due.length+' тем. '+button('Проверить новое условие','review',ms.due[0],'quiet')+'</p>':'<p class="tiny">Первое повторение — через день после самостоятельного успеха.</p>')+'<p class="tiny">Объяснения и ход работы сохраняются отдельно; эти числа описывают проверенные ответы.</p></section>');}
  document.getElementById('m9-search').oninput=function(e){var q=e.target.value.trim().toLowerCase();document.getElementById('m9-search-results').innerHTML=q.length<2?'':p.ids.filter(function(id){var l=C.byId[id];return (l.title+' '+l.explanation+' пункт '+l.point).toLowerCase().includes(q);}).map(function(id){return '<p><a href="#lesson/'+id+'">'+esc(C.byId[id].title)+'</a></p>';}).join('');};
 }
 function m9Unit(point){enterBoardFrame();var p=C.pathById.makarychev9,u=p.units[Number(point)-1];if(!u)return m9Course(p);selectCourse(p.id);main.innerHTML='<a href="#course/makarychev9">← Весь курс Макарычева 9</a><p class="eyebrow section">Пункт '+u.point+' · с. '+u.page+' · издание 2023'+(u.extra?' · углубление':'')+'</p><h1>'+esc(u.title)+'</h1><p class="lead">Сначала смысл и модель, затем решение с уменьшающейся помощью и самостоятельная практика.</p><div class="skill-list">'+u.ids.map(skillRow).join('')+'</div>'+boardLink('#m9-unit/'+u.point)+'<details class="panel"><summary>Краткий обзор пункта</summary><p>Прежний обзорный урок и его результаты сохранены отдельно.</p><a href="#lesson/m9-'+String(u.point).padStart(2,'0')+'">Открыть обзор →</a></details>'+(u.point<31?'<p><a href="#m9-unit/'+(u.point+1)+'">Следующий пункт →</a></p>':'');}

 function finalCheckLink(id){
  if(!['foundation','5','6','7','8','9','10','11','probability','makarychev7-start','vilenkin5','vilenkin6','makarychev9'].includes(id))return '';
  return '<p><a class="button quiet" href="../trainers/school-workshop-check/index.html?course='+id+'">Итоговая работа по шести темам</a></p>';
 }
 function course(id){if(id==='makarychev9'||id==='9')enterBoardFrame();if(id==='makarychev7'||id==='makarychev8'){var grade=id.slice(-1);main.innerHTML='<a href="#courses">← Все курсы</a><h1>Макарычев · '+grade+' класс</h1><p>Последовательный курс, задания по темам и отдельные тренажёры.</p><a class="button" href="makarychev'+grade+'/">Открыть курс и тренажёры →</a><p><a href="#course/'+grade+'">Обзорная мастерская и её прежний прогресс</a></p><p class="tiny">Сохранения двух разделов остаются отдельными.</p>';return;}var p=C.pathById[id];if(!p)return courses();if(p.id==='makarychev9'&&p.fullCourse)return m9Course(p);if(p.id==='vilenkin5'&&p.fullCourse)return v5Course(p);if(p.fullCourse)return v6Course(p);selectCourse(id);var next=nextSkill(),complete=p.ids.every(function(k){return state.skills[k]&&state.skills[k].checks.length>=2;});main.innerHTML='<a href="#courses">← Все курсы</a><p class="eyebrow section">Учебный маршрут</p><h1>'+esc(p.title)+'</h1>'+finalCheckLink(id)+'<p class="lead">'+esc(p.about)+'</p>'+(p.relatedCourse?'<section class="panel"><h2>Начало алгебры по Макарычеву</h2><p>24 подробных занятия с видео, моделями и новыми примерами — от чисел до текстовых задач с уравнениями.</p><a class="button" href="#course/'+esc(p.relatedCourse)+'">Открыть последовательный маршрут →</a></section>':'')+'<section class="panel featured"><h2>'+(complete?'Повторить после завершения проверок: ':'Следующий шаг: ')+esc(C.byId[next].title)+'</h2><p>Разбор → тренировка → три самостоятельные задачи. Два успеха с первой попытки без помощи переводят рекомендацию к следующему навыку.</p><div class="row">'+button('Продолжить','learn',next)+' '+button('Определить пробелы','course-diagnostic',id,'quiet')+'</div></section>'+p.stages.map(function(g){return '<section class="section"><h2>'+esc(g.title)+'</h2><div class="skill-list">'+g.ids.map(skillRow).join('')+'</div></section>';}).join('')+(p.exactEdition?'<p class="tiny">Порядок пунктов сверён с указанным изданием. Упражнения авторские: это не банк решений всех номеров учебника.</p>':'<p class="tiny">Порядок — авторский маршрут общих навыков. Геометрия доступна на странице всех курсов.</p>')+boardLink('#course/'+id);}
 function map(){
  var list=routeIds().filter(function(id){var l=C.byId[id];return (!area||l.area===area)&&(!filter||(l.title+' '+l.explanation).toLowerCase().includes(filter.toLowerCase()));});
  main.innerHTML='<p class="eyebrow">Общая основа</p><h1>Карта тем</h1><p class="lead">Каждый навык встречается один раз. Его результат сохраняется при переходе между маршрутами.</p><div class="filters">'+routeSelect()+'<input id="search" aria-label="Поиск темы" placeholder="Например, дроби или площадь" value="'+esc(filter)+'"><select id="area" aria-label="Раздел"><option value="">Все разделы</option>'+Array.from(new Set(C.lessons.map(function(l){return l.area;}))).map(function(a){return '<option '+(a===area?'selected':'')+'>'+esc(a)+'</option>';}).join('')+'</select></div><p class="tiny">'+list.length+' учебных блоков в выбранном маршруте. Это обзор тем, а не утверждение о полном прохождении годовой программы.</p><div class="skill-list">'+list.map(skillRow).join('')+'</div>';
 }
 var bookFilter='';
 function printTopics(b) {
  if (!b || !b.source || !C.printPractice) return [];
  const entry = C.printPractice.bySource[b.source.number];
  return entry && entry[0] === b.source.sha256 ? entry[1] : [];
 }
 function printLink(b) {
  const count = printTopics(b).length;
  return count ? '<p><a href="#print/'+esc(b.id)+'">Работы для печати</a></p>' : '';
 }
 function printEdition(id) {
  const b = C.books.find(book => book.id === id);
  const topics = printTopics(b);
  if (!topics.length) return b ? book(id) : books();
  const grades = [...new Set(topics.flatMap(topic => topic[1]))].sort((a,z) => a-z);
  function packs(grade) {
   return topics.filter(topic => topic[1].includes(grade)).map(([pack,,note]) => {
    const title = esc(C.printPractice.packTitles[pack]);
    const path = '../pedagogam/raboty/'+encodeURIComponent(pack)+'/';
    const links = [['samostoyatelnaya','Самостоятельная работа'],['kontrolnaya','Контрольная работа']].map(([file,label]) =>
     '<a class="button quiet" href="'+path+file+'.pdf" aria-label="'+label+' в PDF. '+title+'">'+label+' · PDF</a>');
    return '<article class="skill-row" data-print-topic="'+esc(pack)+'"><div><h3>'+title+'</h3>'+
     (note === undefined ? '' : '<p class="tiny">'+esc(C.printPractice.notes[note])+'</p>')+
     '</div><div class="row">'+links.join(' ')+'</div></article>';
   }).join('');
  }
  main.innerHTML = '<a href="#book/'+esc(b.id)+'">← К учебнику</a><p class="eyebrow section">Работы для печати</p>'+
   '<h1>'+esc(b.title)+'</h1><p>Выбери тему и открой задания для ученика. Можно распечатать выбранный вариант.</p>'+
   '<p><a href="'+esc(b.source.source_url)+'">Сведения об издании · '+esc(b.source.year)+'</a></p>'+
   grades.map(grade => '<section data-print-grade="'+grade+'"><h2>'+grade+' класс</h2><div class="skill-list">'+packs(grade)+'</div></section>').join('');
 }
 // Restrict the grade to the book heading. A “9” in a publication year
 // must never turn an eighth-grade edition into a ninth-grade result.
 const editionShelf={grade:'',kind:'',from:null,query:'',row:-1};
 function gradesOf(b){
  const range=b.title.match(/\b(\d{1,2})[–-](\d{1,2})\b/);
  if(range&&+range[1]>=5&&+range[2]<=11&&+range[1]<+range[2])
   return Array.from({length:+range[2]-range[1]+1},(_,i)=>+range[1]+i);
  const g=Number(b.grade)||Number(b.title.match(/(\d{1,2})\s+класс/)?.[1]);
  return g?[g]:[];
 }
 function words(value){return value.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);}
 function bookRequest(value){
  const point=value.match(/(?:§|(?:^|[\s,])(?:параграф|пункт|п\.))\s*(\d+(?:\.\d+)?)/i);
  const page=value.match(/(?:^|[\s,])(?:с\.|стр\.?|страница)\s*(\d+)/i);
  const part=value.match(/(?:^|[\s,])(?:ч\.|часть)\s*(\d+)/i);
  const number=value.match(/(?:№|номер|упр(?:ажнени[ея])?\.?|задани[ея]|задач[ауи])\s*(?:№\s*)?\d+(?:\.\d+)?(?:\s*[, ]?\s*(?:подпункт[а-я]*\s*|\(\s*)?(?:\d*[а-я]|\d{1,2})\)?)?(?=[,\s]|$)/i);
  let title=value;
  for(const match of [point,page,part,number])if(match)title=title.replace(match[0],' ');
  return {query:words(title),section:Number(point?.[1]),page:Number(page?.[1]),part:Number(part?.[1]),number:!!number};
 }
 function matchingRows(b,request){
  if(!request.section&&!request.page)return [];
  if(b.id==='merzlyak'){
   const grade=editionShelf.grade||request.query.find(term=>term==='5'||term==='6');
   const catalogue=window.MathExamPublicAssistantData?.catalogue||[];
   return catalogue.filter(entry=>/^edition-mz[56]p\d+$/.test(entry.id)&&
    (!grade||entry.grades.includes(+grade))&&(!request.section||entry.url.endsWith('/p'+request.section))&&
    (!request.page||entry.title.endsWith('с. '+request.page)))
    .map(entry=>({label:entry.title,lessonPath:entry.url}));
  }
  const rows=b.id==='vilenkin6'?(C.pathById.vilenkin6?.units||[]).filter(u=>u.point<=44):b.verifiedSource?b.mapping:[];
  return rows.filter(m=>(!request.section||request.section===(m.section||m.point))&&
   (!request.page||request.page===m.page)&&(!request.part||request.part===m.part));
 }
 function bookHit(b,query){
  const grades=gradesOf(b),name=words(b.title+' '+b.edition+(b.id==='merzlyak'?' 2022':'')).join(' ');
  if(editionShelf.grade&&!grades.includes(Number(editionShelf.grade)))return false;
  if(editionShelf.kind==='practice'&&!b.publicPath&&!b.course&&!b.verifiedSource&&b.id!=='peterson'&&b.id!=='merzlyak')return false;
  if(editionShelf.kind==='print'&&!printTopics(b).length)return false;
  return query.every(q=>/^(?:[5-9]|10|11)$/.test(q)?grades.includes(+q):/^класс[а-я]*$/.test(q)||name.includes(q));
 }
 // These courses have their own contents outside the edition index.
 // Include them in search without treating them as indexed print editions.
 const otherCourses=[
  {title:'Макарычев 8 · 2024',grade:8,edition:'Алгебра',publicPath:'makarychev8/'},
  {title:'Атанасян 7–9',edition:'Геометрия планиметрия',publicPath:'../geometry-course/index.html'},
  {title:'Мерзляк · алгебра 7',grade:7,edition:'2022 Полонский Якир',publicPath:'merzlyak/#g7'},
  {title:'Мерзляк · алгебра 9',grade:9,edition:'2022 Полонский Якир',publicPath:'merzlyak/#g9'},
  {title:'Мерзляк 7–9',edition:'Геометрия планиметрия',publicPath:'../geometry-merzlyak/'},
  {title:'Погорелов 7–9',edition:'Геометрия планиметрия',publicPath:'../geometry-pogorelov/'},
  {title:'Никольский · алгебра 11',grade:11,edition:'2022 начала анализа Потапов Решетников Шевкин',publicPath:'nikolsky11/'},
  {title:'Иченская 7',grade:7,edition:'Геометрия планиметрия самостоятельные работы',publicPath:'../geometry-course/ichenskaya-7-works/'},
  {title:'Атанасян 10–11',edition:'Геометрия стереометрия',publicPath:'../stereo-course/index.html'}
 ];
 function bookCard(b,request){
  const mapped=b.publicPath||b.verifiedSource||b.course;
  let status=mapped?b.status:'Упражнения по темам класса';
  let go='<a class="button quiet" href="#book/'+esc(b.id)+'">'+(b.verifiedSource?'Найти пункт':b.course?'Перейти к занятиям':'Выбрать тему')+'</a>';
  if(b.publicPath)go='<p>'+esc(b.note)+'</p><a class="button quiet" href="'+esc(b.publicPath)+'">Открыть курс</a>';
  if(b.id==='peterson'||b.id==='merzlyak'){
   status=b.id==='merzlyak'?'85 параграфов · 2022':'5 и 6 классы · 2019';
   const selected=editionShelf.grade||words(bookFilter).find(q=>q==='5'||q==='6');
   const choices=selected==='6'?[6,5]:[5,6];
   go='<div class="row">'+choices.map(g=>'<a class="button quiet" href="'+(b.id==='peterson'?'peterson'+g+'/':'merzlyak/#g'+g)+'">'+g+' класс</a>').join('')+'</div>';
  }
  if(b.id==='source-64')go='<a class="button" href="merzlyak/#g8">Курс по параграфам</a> '+go;
  if(b.id==='makarychev7-2024'){
   status='46 тем · 2024';
   go='<div class="row"><a class="button quiet" href="makarychev7/">Весь курс</a><a href="#book/makarychev7-2024">Повторить начало</a></div>';
  }
  if(b.id==='vilenkin6'){
   status='185 тематических занятий · 6 проверочных работ · 3 проекта';
   go='<a class="button" href="?course=vilenkin6#course/vilenkin6">Годовой курс</a> <a href="/courses/vilenkin-6-part-1/textbook.html#book">По номеру · часть 1</a>';
  }
  const exact=matchingRows(b,request);
  if(exact.length)go=exact.map(m=>{
   const url=m.lessonPath||m.externalPath||(b.id==='vilenkin6'?'?course=vilenkin6#v6-unit/'+m.point:'#book/'+b.id);
   const label=m.label||((m.point?'Пункт '+m.point:'§ '+m.section)+' · с. '+m.page+' · '+(m.title||m.focus));
   return '<a class="button" href="'+esc(url)+'">'+esc(label)+'</a>';
  }).join(' ');
  return '<article class="card" data-edition="'+esc(b.id)+'"><span class="badge">'+esc(status)+'</span><h2>'+esc(b.title)+'</h2><p>'+esc(b.edition)+'</p>'+go+printLink(b)+'</article>';
 }
 // Keep the existing directory usable during loading and offline.
 let lookupRevision=0;
 async function findBookLink(request,hasRow){
  const revision=++lookupRevision,box=document.getElementById('book-match');
  box.hidden=true;box.replaceChildren();
  const needLocation=!hasRow&&(request.page||request.section);
  if(boardFrame||editionShelf.kind==='print'||!(request.number||needLocation))return;
  const grade=editionShelf.grade,typed=request.query.find(q=>/^(?:[5-9]|10|11)$/.test(q));
  if(grade&&typed&&grade!==typed)return;
  const text=bookFilter+(grade&&!typed?' класс '+grade:'');
  try{
   const {searchBooks}=await import('/assets/assistant/book-search.js?v=20261219');
   if(revision!==lookupRevision||!box.isConnected)return;
   const hit=await searchBooks(text);
   if(revision!==lookupRevision||!box.isConnected||!hit)return;
   const links=hit.links.filter(item=>item.url!=='/school/index.html#books');
   if(!links.length)return;
   box.innerHTML='<p>'+esc(hit.text)+'</p><div class="row">'+links.map((item,i)=>
    '<a class="button'+(i?' quiet':'')+'" href="'+esc(item.url)+'">'+esc(item.title)+'</a>').join('')+'</div>';
   box.hidden=false;
   for(const action of main.querySelectorAll('#book-list a.button'))action.classList.add('quiet');
   document.getElementById('book-empty').hidden=true;
  }catch{
   if(revision!==lookupRevision||!box.isConnected)return;
   box.textContent='Не удалось проверить задание. Выбери своё издание или попробуй ещё раз позже.';
   box.hidden=false;
  }
 }
 function refreshBooks(){
  const request=bookRequest(bookFilter),query=request.query;
  const direct=b=>!!(b.verifiedSource||b.publicPath||b.course||b.id==='peterson'||b.id==='merzlyak');
  const hasPart=b=>!request.part||Number(b.source?.part)===request.part||
    b.mapping?.some(m=>m.part===request.part)||(b.id==='peterson'&&request.part<=3);
  const booksByTitle=C.books.filter(b=>bookHit(b,query)&&hasPart(b))
    .sort((a,b)=>Number(direct(b))-Number(direct(a))||gradesOf(a)[0]-gradesOf(b)[0]);
  let list=booksByTitle.filter(b=>!(request.section||request.page)||matchingRows(b,request).length);
  const coursesByTitle=editionShelf.kind==='print'||request.part?[]:otherCourses.filter(b=>bookHit(b,query));
  let separate=coursesByTitle.flatMap(b=>{
   if(!request.section&&!request.page)return [b];
   if(!/^merzlyak\/#g[79]$/.test(b.publicPath))return [];
   return (window.MathExamPublicAssistantData?.catalogue||[]).filter(r=>r.url.startsWith('/school/'+b.publicPath+'/p')&&
    (!request.section||r.url.endsWith('/p'+request.section))&&(!request.page||r.title.endsWith('с. '+request.page)))
    .map(r=>({title:r.title+' · 2022',publicPath:r.url}));
  });
  const hasRow=!!(list.length||separate.length);
  if(!hasRow&&query.length&&editionShelf.kind!=='print'){
   list=booksByTitle;
   separate=coursesByTitle;
  }
  const extra=document.getElementById('other-courses'),cards=document.getElementById('book-list');
  const filtered=bookFilter.trim()||editionShelf.grade||editionShelf.kind;
  document.getElementById('book-count').textContent='Издания в указателе · '+list.length+' из '+C.books.length+
    (separate.length?' · Отдельные курсы · '+separate.length:'');
  extra.hidden=!separate.length;
  extra.innerHTML=separate.length?'<h2>Отдельные курсы</h2><div class="row">'+separate.map(c=>'<a href="'+esc(c.publicPath)+'">'+esc(c.title)+'</a>').join('')+'</div>':'';
  if(filtered)cards.before(extra);else cards.after(extra);
  cards.innerHTML=list.map(b=>bookCard(b,request)).join('');
  document.getElementById('book-empty').hidden=!!(list.length||separate.length);
  findBookLink(request,hasRow);
 }
 function books(){
  const options=(pairs,current)=>pairs.map(([v,t])=>'<option value="'+v+'" '+(current===v?'selected':'')+'>'+t+'</option>').join('');
  main.innerHTML='<h1>По своему учебнику</h1>'+
   '<p class="lead">Сначала показаны издания с курсом или оглавлением. Для остальных подбери упражнения по теме класса.</p>'+
   '<div class="book-filters"><label>Автор, год, пункт, страница или номер<input id="book-search" class="ym-disable-keys ym-hide-content" type="search" maxlength="100" placeholder="Мерзляк 8 § 20" value="'+esc(bookFilter)+'"></label>'+
   '<label>Класс<select id="book-grade">'+options([['','Все классы'],...[5,6,7,8,9,10,11].map(g=>[String(g),g+' класс'])],editionShelf.grade)+'</select></label>'+
   '<label>Материалы<select id="book-kind">'+options([['','Все материалы'],['practice','Курс или оглавление'],['print','Работы для печати']],editionShelf.kind)+'</select></label>'+
   '<button type="button" class="quiet" data-reset-books>Сбросить</button></div>'+
   '<section id="book-match" class="panel section" role="status" hidden></section>'+
   '<p class="tiny" id="book-count" role="status"></p><p id="book-empty" hidden>В указателе нет такого сочетания. Убери год или выбери все классы. Можно также открыть <a href="../courses/">каталог курсов</a>.</p>'+
   '<div id="book-list" class="grid"></div><section class="panel section" id="other-courses" hidden></section>';
  refreshBooks();
 }
 function filterSections(){
  const rows=main.querySelectorAll('.skill-list .skill-row');
  const request=bookRequest(editionShelf.query);
  const terms=request.query;
  const book=C.books.find(b=>location.hash==='#book/'+b.id);
  const exact=book?.verifiedSource?matchingRows(book,request):[];
  let count=0;
  for(const row of rows){
   const text=words([...row.querySelector('div').children].map(el=>el.textContent).join(' '));
   const match=(!request.section&&!request.page||exact.some(m=>m.section===Number(row.dataset.section)))&&terms.every(q=>/^\d+$/.test(q)?text.includes(q):text.some(word=>word.includes(q)));
   row.hidden=!match;
   if(match)count++;
  }
  document.getElementById('section-count').textContent=request.number?'Точного разбора пока нет в этом указателе. Ниже — авторская практика по темам.':count?'Показано '+count+' из '+rows.length:'Совпадений нет. Убери часть запроса или укажи номер пункта.';
 }
 function enableSections(id){
  const list=main.querySelector('.skill-list');
  if(!list)return;
  if(editionShelf.from!==id){editionShelf.query='';editionShelf.row=-1;editionShelf.skill=null;}
  const b=C.books.find(b=>b.id===id);
  list.insertAdjacentHTML('beforebegin','<div class="section-search"><label for="section-term">'+(b.verifiedSource?'Найти пункт, страницу или тему':'Найти тему')+'</label>'+
    '<input id="section-term" class="ym-disable-keys ym-hide-content" type="search" maxlength="90" value="'+esc(editionShelf.query)+'">'+
    '<span class="tiny" id="section-count" role="status"></span></div>');
  filterSections();
 }
 // These in-document positions are deliberately absent from account, report
 // and board state. No search strings or pupil answers go to other pages.
 main.addEventListener('change',e=>{
  if(e.target.id==='book-grade'||e.target.id==='book-kind'){
   editionShelf[e.target.id==='book-grade'?'grade':'kind']=e.target.value;refreshBooks();
  }
 });
 main.addEventListener('input',e=>{
  if(e.target.id==='book-search'){bookFilter=e.target.value;refreshBooks();}
  if(e.target.id==='section-term'){editionShelf.query=e.target.value;filterSections();}
 });
 main.addEventListener('click',e=>{
  if(e.target.closest('[data-reset-books]')){
   bookFilter=editionShelf.grade=editionShelf.kind='';
   for(const name of ['book-search','book-grade','book-kind'])document.getElementById(name).value='';
   refreshBooks();document.getElementById('book-search').focus();return;
  }
  const card=e.target.closest('[data-edition]');
  if(card&&e.target.closest('a'))editionShelf.last=card.dataset.edition;
  const item=e.target.closest('.skill-row');
  const current=location.hash.match(/^#book\/([a-z0-9-]+)$/);
  if(!current||!item||!e.target.closest('a,button'))return;
  editionShelf.from=current[1];editionShelf.row=Array.from(main.querySelectorAll('.skill-list .skill-row')).indexOf(item);
  const action=e.target.closest('[data-cmd]');
  editionShelf.bookButton=action?.dataset.cmd==='book-skill';
  if(!action)return;
  const m=C.books.find(b=>b.id===current[1])?.mapping?.find(entry=>entry.section===+action.dataset.value.split('/')[1]);
  editionShelf.skill=m?.skill||action.dataset.value;
  editionShelf.point=m?.section;
 });
 // Save only the shelf in its own history entry. Chromium may reconstruct
 // the document on Back instead of retaining it in the page cache.
 main.addEventListener('click',e=>{
  if(boardFrame||!/^#(?:books|book\/[a-z0-9-]+)$/.test(location.hash)||!e.target.closest('a'))return;
  const {grade,kind,query,from,row,last}=editionShelf;
  try{history.replaceState({...history.state,bookPosition:{hash:location.hash,bookFilter,grade,kind,query,from,row,last}},'');}catch{}
 });
 function readPosition(){
  const p=history.state?.bookPosition;
  if(boardFrame||!p||location.hash!==p.hash||typeof p.bookFilter!=='string'||typeof p.query!=='string')return false;
  bookFilter=p.bookFilter.slice(0,100);
  Object.assign(editionShelf,{grade:p.grade,kind:p.kind,from:p.from,query:p.query.slice(0,90),row:p.row,last:p.last});
  return true;
 }
 function restoreShelf(){
  let target;
  if(location.hash==='#books'&&editionShelf.last){
   target=[...main.querySelectorAll('[data-edition]')].find(el=>el.dataset.edition===editionShelf.last)?.querySelector('a');
   editionShelf.last=null;
  }else if(location.hash==='#book/'+editionShelf.from&&editionShelf.row>=0){
   const row=main.querySelectorAll('.skill-list .skill-row')[editionShelf.row];
   if(row&&!row.hidden)target=(editionShelf.bookButton&&row.querySelector('[data-cmd="book-skill"]'))||row.querySelector('a,button');
  }
  if(!target)return false;
  target.focus({preventScroll:true});target.scrollIntoView({block:'center'});return true;
 }
 function verifiedBook(b){
  var rows=b.mapping.map(function(m){
   var label=(m.paragraph?'§ '+m.paragraph+' · ':m.supplementaryChapter?'Глава '+m.supplementaryChapter+' · Для тех, кто хочет знать больше · ':'')+'Пункт '+m.section+' · с. '+m.page;
   var entry=m.externalPath?'<a class="button" href="'+esc(m.externalPath)+'">Разобрать и решить</a>':button('Разобрать и решить','book-skill',b.id+'/'+m.section);
   if(m.relatedPractice!==undefined){
    const earlier=m.relatedPractice?'<a class="button quiet" href="'+esc(m.relatedPractice)+'">Ещё по теме</a>':button('Ещё по теме','book-skill',b.id+'/'+m.section);
    entry+=earlier;
   }
   var checkpoint=m.checkpoint?'<a class="button quiet" href="'+esc(m.checkpoint.href)+'">Самопроверка · '+esc(m.checkpoint.title)+'</a>':'';
   var boardUrl=m.boardPath;
   const merzlyak=b.id==='source-64';
   if(merzlyak){
    label='§ '+m.section+' · с. '+m.page;
    const related=m.externalPath?'<a class="button quiet" href="'+esc(m.externalPath)+'">Ещё практика · Макарычев, 8 класс</a>':button('Ещё практика · мастерская','book-skill',b.id+'/'+m.section,'quiet');
    entry='<a class="button" href="'+esc(m.lessonPath||'merzlyak/#g8/p'+m.section)+'">Разобрать и решить</a>'+related;
   }
   var mirror=boardUrl?'<a class="button quiet" href="../trainers/trainer-board.html?trainer='+encodeURIComponent(boardUrl)+'">'+(merzlyak?'На доске · Макарычев, 8 класс':'Решать на общей доске')+'</a>':'';
   return '<article class="skill-row" data-section="'+m.section+'"><div><p class="eyebrow">'+label+'</p><h3>'+esc(m.title||m.focus)+'</h3>'+(m.title?'<p>'+esc(m.focus)+'</p>':'')+'</div><div class="row">'+entry+mirror+checkpoint+'</div></article>';
  }).join('');
  main.innerHTML='<a href="#books">← Все учебники</a><h1>'+esc(b.title)+'</h1><p class="lead">'+esc(b.note)+'</p><p>'+esc(b.status)+'. '+esc(b.remaining)+'</p><p><a href="'+esc(b.verifiedSource)+'">'+esc(b.sourceLabel)+'</a></p><div class="skill-list">'+rows+'</div>';
 }
 function book(id){
  var b=C.books.find(function(b){return b.id===id;});
  if(!b)return books();
  if(b.verifiedSource){
   verifiedBook(b);
   if(b.alsoShowGradeRoute){
    const link=document.createElement('a');
    const destination=new URL(location.href);
    destination.searchParams.set('course',b.workshopRoute);
    destination.hash='course/'+b.workshopRoute;
    link.href=destination.href;
    link.textContent='Все общие темы · '+b.grade+' класс';
    main.append(link);
   }
   return;
  }
  if(b.course)return course(b.course);
  if(b.publicPath){
   main.innerHTML='<a href="#books">← Все учебники</a><h1 class="section">'+esc(b.title)+'</h1><p>'+esc(b.edition)+'</p><p class="lead">'+esc(b.note)+'</p><a class="button" href="'+esc(b.publicPath)+'">Открыть курс</a>';
   return;
  }
  const grades=gradesOf(b);
  const overview=grades.filter(g=>C.pathById[g]).map(g=>'<a class="button quiet" href="#course/'+g+'">Темы '+g+' класса</a>').join('');
  if(b.id==='peterson'||b.id==='merzlyak'){
   main.innerHTML='<a href="#books">← Все учебники</a><h1>'+esc(b.title)+'</h1><p>'+esc(b.edition)+'</p>'+
    (b.id==='peterson'?'<div class="row"><a class="button" href="peterson5/">5 класс</a><a class="button" href="peterson6/">6 класс</a></div>':'<p>Выбери класс, найди параграф или страницу и проверь себя на трёх заданиях.</p><div class="row"><a class="button" href="merzlyak/#g5">5 класс</a><a class="button" href="merzlyak/#g6">6 класс</a></div><div class="row">'+overview+'</div>');return;
  }
  var common=b.common?C.lessons.filter(function(l){return b.source.section.indexOf('Вероятность')>=0?l.area==='Вероятность и статистика':grades.includes(l.grade)&&!l.m9Course&&l.edition!=='m9';}):[];
  var routeId=b.source&&b.source.section.indexOf('Вероятность')>=0?'probability':String(b.grade);
  main.innerHTML='<a href="#books">← Все учебники</a><h1 class="section">'+esc(b.title)+'</h1><p>'+esc(b.edition)+'</p>'+(b.common?'<p class="lead">Упражнения по темам класса</p><p>Выбери навык по теме параграфа. Привязка упражнений к номерам этой книги пока не проверена.</p>':'<p class="lead">'+esc(b.note)+'</p>')+(b.common?'<div class="row">'+overview+(C.pathById[routeId]?finalCheckLink(routeId):'')+'</div>':'')+(b.source?'<p class="tiny"><a href="'+esc(b.source.source_url)+'" rel="noreferrer">Сведения об издании ↗</a></p>':'')+(b.totalPoints?'<p class="tiny">Частичные связи: '+new Set(b.mapping.map(function(m){return m.section;})).size+' из '+b.totalPoints+' пунктов. Это не процент освоенного учебника.</p>':'')+(b.mapping.length?'<h2>Пункты с учебными материалами</h2><p class="tiny">Номера страниц — печатные. Даже отметка «модуль по теме» не означает разбора всех упражнений пункта.</p><div class="skill-list">'+b.mapping.map(function(m){return '<article class="skill-row"><div><span class="badge">Часть '+m.part+' · пункт '+m.section+' · с. '+m.page+'</span><span class="badge warm">'+(m.coverage==='partial'?'Часть темы':'Модуль по теме')+'</span><h3>'+esc(C.byId[m.skill].title)+'</h3></div>'+button('Заниматься','learn',m.skill,'quiet')+'</article>';}).join('')+'</div>':'')+(common.length?'<h2 class="section">Общие навыки для этого уровня</h2><p>Открой упражнение, затем проверь себя на новых числах.</p><div class="skill-list">'+common.map(function(l,i){return skillRow(l.id,i);}).join('')+'</div>':'')+(!common.length&&!b.mapping.length?'<a class="button quiet" href="#map">Выбрать общую тему</a>':'');
 }
 function begin(id,mode,opts){
  if(!C.byId[id])return;
  flushDraftInput();
  if(isVilenkin(id)||C.byId[id].m9Course||/^m9-\d{2}$/.test(id))enterBoardFrame();
  opts=opts||{};
  if(opts.qualityResume&&V5Q&&C.byId[id].v5Course&&canUsePersonalVilenkin()){var previous=V5Q.restore(id,mode);if(previous)return openVilenkin(previous);}
  if(opts.resume&&!returns.length&&isVilenkin(id)){
   var saved=savedVilenkin(id);
   if(saved)return openVilenkin(saved);
  }
  if(opts.resume&&C.byId[id].m9Course&&window.WorkshopM9Learning){var draft=window.WorkshopM9Learning.restore(state,id,M);if(draft){session=draft;state.last={skill:id,mode:draft.mode,seed:draft.seed};save();if(location.hash!=='#lesson/'+id)location.hash='#lesson/'+id;else lesson();return;}}
  var count=state.events.filter(function(e){return e.skill===id;}).length,seed=opts.seed===undefined?(mode==='learn'?0:mode==='practice'?(practiceSeeds[id]===undefined?17+count:(practiceSeeds[id]+1)%1000001):1001+count*37):opts.seed;
  var chosen=['check','review','diagnostic'].includes(mode)?S.selectTask(state,id,seed,M.generate):{seed:seed,task:M.generate(id,seed)};
  if(mode==='practice'&&opts.seed===undefined&&id.startsWith('v5f-printed-')){
   var sourceKey=M.generate(id,0).conditionKey;
   var previousKey=practiceSeeds[id]===undefined?sourceKey:M.generate(id,practiceSeeds[id]).conditionKey;
   // Some drawings have only two arrangements. Prefer one different from both, then from the last one.
   var different=null;
   for(var retry=0;retry<32;retry++){
    if(chosen.seed!==0&&chosen.task.conditionKey!==previousKey){
     different=chosen;
     if(chosen.task.conditionKey!==sourceKey)break;
    }
    var nextSeed=(chosen.seed+7918)%1000000+1;
    chosen={seed:nextSeed,task:M.generate(id,nextSeed)};
   }
   if(different)chosen=different;
  }
  seed=chosen.seed;
  if(mode==='practice')practiceSeeds[id]=seed;
  var t=chosen.task,f=S.fingerprint(id,t),seen=S.expose(state,f);
  session={id:id,mode:mode,seed:seed,task:t,step:0,attempt:0,assisted:false,exposed:seen,correct:false,message:'',claimAnswered:false,diagnostic:opts.diagnostic||null,checkIndex:opts.checkIndex||0,mixedRoute:Number.isInteger(opts.mixedRoute)?opts.mixedRoute:null};
  state.last={skill:id,mode:mode,seed:seed};
  if(opts.resume&&personalVilenkin()&&state.vilenkinDrafts[id]){
   // The stored task failed restore. Leave its text available for backup until the new attempt starts.
   session.incompatibleDraft=true;
   save();
  }else saveLesson();
  if(location.hash!=='#lesson/'+id)location.hash='#lesson/'+id;else lesson();
 }
 function openVilenkin(draft){
  returns=[];
  session=draft;
  if(draft.mode==='practice')practiceSeeds[draft.id]=draft.seed;
  state.last={skill:draft.id,mode:draft.mode,seed:draft.seed};
  if(!V5Q||!V5Q.isLegacy(draft))saveLesson();
  if(location.hash!=='#lesson/'+draft.id)location.hash='#lesson/'+draft.id;else lesson();
 }
 function steps(){var task=session.task;return task.steps.concat([{alternatives:task.alternatives,columnRules:task.columnRules,scheduleRules:task.scheduleRules,weekRules:task.weekRules,clarifications:task.clarifications,nearSets:task.nearSets,arcNames:task.arcNames,otherArc:task.otherArc,prompt:'Теперь запиши окончательный ответ к задаче.',answer:session.task.answer,answerFormat:session.task.answerFormat,why:'Сопоставь результат с условием и единицами.',v6Full:session.task.v6Full,errors:session.task.errors,hints:task.m9Full&&window.WorkshopM9Learning?.finalHints?window.WorkshopM9Learning.finalHints(task):['Сопоставь ответ с вопросом: часть, целое, значение или изменение?','Используй результаты предыдущих шагов. Проверь знак и единицы.']}]);}
 function formatNote(target){return {'v5-ray-label':'Запиши букву точки с луча.','v5-clock-time':'Укажи часы и две цифры минут, например 3:05.','v5-object-shape':'Назови форму: окружность, круг, цилиндр или шар.','v5-length-pairs':'Запиши обе единицы в каждой строке, а между строками поставь точку с запятой.','v5-equal-segments':'Разделяй две равные длины знаком =, а два равенства — точкой с запятой.','v5-segments':'Запиши пары букв через пробел. Можно поменять порядок отрезков и концов каждой пары.','v5-line-points':'Перечисли буквы точек в любом порядке.','v5-classes':'Отделяй группы по три цифры, начиная справа.','v5-natural':'Можно ставить пробелы между классами по три цифры.','v5-reading':'Запиши, как число звучит целиком.','v5-list':'Запиши числа в порядке вопроса, разделяя их точкой с запятой.','v5-arc':'Три буквы по порядку. Можно начать с любого конца дуги.','v5-point-set':'Перечисли буквы в любом порядке. Можно писать подряд, через пробел или запятую.','v5-triple':'Запиши три целых числа через точку с запятой в порядке вопроса.','v5-pair':'Запиши два числа через точку с запятой в порядке вопроса.','m9-pairs':'Все пары: (1;2);(3;4). Порядок пар не важен, порядок координат в паре важен.','m9-set':'Интервалы: (1;3), [1;3], (-∞;1)∪[3;+∞). Вместо ∪ можно U или «или»; вместо ∞ — inf. Отдельная точка: {2}.','decimal':'Запиши десятичную дробь с запятой или точкой, например 0,25.','improper-fraction':'Запиши неправильную дробь, например 7/3.','reduced-fraction':'Запиши несократимую дробь или целое число.','unordered':'Запиши все ответы через точку с запятой; порядок не важен.','prime-factors':'Запиши произведение простых чисел, например 2 · 2 · 3. Вместо · можно использовать * или ×.'}[target.answerFormat]||'Можно ввести целое число, десятичную дробь (с запятой), обычную дробь 3/4 или смешанное число 2 1/3. Для координат: 2; −3. Для вопроса словами — указанный в нём ответ.';}
 function mountV6FractionInput(input,target){
  if(!target.answer||!Number.isSafeInteger(target.answer.d)||target.answer.d<=1||input.disabled)return;
  var extra=document.createElement('details');
  extra.className='v6-fraction-entry';
  extra.innerHTML='<summary>Вписать дробь по частям</summary><div class="v6-entry-fields"><label>Целая часть<input data-part="whole" inputmode="text" maxlength="16" placeholder="если есть"></label><div class="v6-entry-fraction"><label>Числитель<input data-part="top" inputmode="text" maxlength="16"></label><label>Знаменатель<input data-part="bottom" inputmode="numeric" maxlength="16"></label></div></div>';
  input.closest('.answer-line').before(extra);
  var whole=extra.querySelector('[data-part="whole"]'),top=extra.querySelector('[data-part="top"]'),bottom=extra.querySelector('[data-part="bottom"]');
  function readInput(){
   var match=input.value.trim().match(/^(?:([+−-]?\d+)\s+)?([+−-]?\d*)\s*\/\s*([+−-]?\d*)$/);
   whole.value=match?match[1]||'':'';top.value=match?match[2]:'';bottom.value=match?match[3]:'';
  }
  var editingParts=false;
  input.addEventListener('input',function(){if(!editingParts)readInput();});
  readInput();
  extra.addEventListener('input',function(){
   var fraction=top.value||bottom.value?top.value+'/'+bottom.value:'';
   input.value=(whole.value+(whole.value&&fraction?' ':'')+fraction).trim();
   editingParts=true;
   input.dispatchEvent(new Event('input',{bubbles:true}));
   editingParts=false;
  });
 }
 // A quick observation before the existing factor columns. No extra scored step
 // or saved field, so earlier drafts keep their step numbers and signatures.
 function denominatorObservation(container,first,second){
  var high=Math.max(first,second),low=Math.min(first,second);
  var box=document.createElement('div');
  box.className='v5-lcd-observation';
  box.innerHTML='<p><b>Сравни знаменатели.</b> Делится ли '+high+' на '+low+' без остатка?</p>'+
   '<div class="row"><button type="button" class="quiet">Да</button><button type="button" class="quiet">Нет</button></div>'+
   '<p role="status"></p>';
  var feedback=box.querySelector('[role="status"]'),choices=box.querySelectorAll('button');
  choices.forEach(function(choice,index){
   choice.setAttribute('aria-pressed','false');
   choice.addEventListener('click',function(){
    choices.forEach(function(b){b.setAttribute('aria-pressed',String(b===choice));});
    var divides=high%low===0;
    if((index===0)!==divides){
     feedback.textContent='Проверь. Умножай '+low+' по очереди на 1, 2, 3 и дальше. Получится ровно '+high+' или ты перескочишь через него?';
    }else if(high===low){
     feedback.textContent='Верно. Доли уже одинаковые. Проверь это по разложению чисел ниже.';
    }else if(divides){
     feedback.textContent='Верно. Сколько долей со знаменателем '+high+' составляют одну долю со знаменателем '+low+'? Проверь свою догадку с помощью НОК.';
    }else{
     feedback.textContent='Верно. Ищи первое кратное числа '+high+', которое делится и на '+low+'. Ниже проверь его с помощью НОК.';
    }
   });
  });
  container.after(box);
 }
 function arithmeticPractice(l){
  if(boardFrame||!/^https?:$/.test(location.protocol)||!['learn','practice'].includes(session.mode)||
     session.correct||!(l.v5Course||l.v6Course))return;
  const skill=l.id.slice(4); // Both annual courses use v5f- and v6f- lesson IDs.
  const routes={
   'heavy-nodes':['natural-multiply','division-share','division-measure','equation-product'],
   'zero-multiplier':['multiply-column'],
   'zero-mid':['division-column','decimal-divide-zero'],
   'decimal-tail':['decimal-divide-int','rational-finite'],
   'decimal-shift':['decimal-divide','decimal-portion','decimal-reverse','divide-decimal'],
   'lcm-denom':['fraction-lcd','fraction-add','fraction-subtract','fraction-compare','fraction-convert','lcm-find','lcm-primes'],
   cancel:['fraction-multiply','fraction-cancel','mixed-multiply','fraction-divide','mixed-divide'],
   'minus-minus':['negative-add','negative-decimal-add','mixed-sign-add','mixed-sign-decimal','subtract-rule','subtract-chain','multiply-sign'],
   brackets:['minus-minus','subtract-negative','brackets-minus'],
   powers:['properties-order']
  };
  const trap=Object.keys(routes).find(key=>routes[key].includes(skill));
  if(!trap)return;
  const host=main.querySelector('#task-panel .feedback.error')||document.getElementById('help');
  import('/likbez/course-links.js').then(({offer})=>{
   offer(host,trap,()=>{
    session.assisted=true;
    session.savedInput=document.getElementById('answer').value;
    saveLesson();
   });
  },()=>{});
 }
 function lesson(){
  if(!session){var id=location.hash.split('/')[1];return begin(id,'learn');}
  var l=C.byId[session.id],t=session.task,isLearn=session.mode==='learn',parts=steps(),current=isLearn?parts[Math.min(session.step,parts.length-1)]:t,display=l.v6Course||l.edition==='v6'?v6Display:esc;
  if(!t.m9Full)main.removeAttribute('data-m9-lesson');
  var modeLabel={learn:'Разбираемся',practice:'Тренировка',check:'Самостоятельная проверка',review:'Повторение спустя время',diagnostic:'Диагностика'}[session.mode];
  var exactTrainerVideo=['numeric-expressions','variable-expressions','compare-expressions','arithmetic-properties','identities','equation-roots','linear-cases','equation-word-problems'].includes(l.video);
  main.innerHTML='<div class="lesson-head">'+(activeCourse?'<a href="#course/'+activeCourse+'">← '+esc(C.pathById[activeCourse].title)+'</a>':'<a href="#map">← Карта тем</a>')+'<p class="eyebrow section">'+esc(l.area)+' · '+modeLabel+'</p><h1>'+esc(l.title)+'</h1>'+(returns.length?button('← Вернуться к исходному шагу','return','','quiet'):'')+
   '<div class="row">'+boardLink('#lesson/'+session.id)+button('Разбор','mode','learn','quiet')+button('Тренировка','mode','practice','quiet')+button('Проверить себя','mode','check','quiet')+'</div>'+(l.edition||(l.v6Course||l.v5Course||l.m9Course)?'<div class="row lesson-jumps">'+(isLearn?button('К модели ↓','jump','model','quiet'):'')+button('К задаче ↓','jump','task-panel','quiet')+'</div>':'')+'</div>'+
   (isLearn&&l.video?'<section class="panel"><p class="eyebrow">'+(l.videoFoundation?'Вспомни основу перед новой темой':'Сначала посмотри похожий пример')+'</p><h2>Пошаговый разбор без звука</h2><video controls playsinline preload="none" muted style="width:100%;max-width:900px;aspect-ratio:16/9;border-radius:16px" aria-label="Видео к теме '+esc(l.title)+'" src="../video-lessons/media/'+esc(l.video)+'.mp4?v=grade7-silent-motion-20261005"></video><p>Можно поставить на паузу и повторить шаг. Просмотр не считается самостоятельным решением.</p><a href="../video-lessons/cheatsheets.html?v=grade7-silent-motion-20261005#'+esc(l.video)+'" target="_blank" rel="noopener">Шпаргалка и анимация по шагам ↗</a><p><a href="../video-lessons/cheatsheets.html?v=grade7-silent-motion-20261005&type=trainer#'+esc(exactTrainerVideo?l.video:'equation-roots')+'" target="_blank" rel="noopener">'+(exactTrainerVideo?'Как работать в тренажёре ↗':'Как работать в курсе · пример ↗')+'</a></p></section>':'')+
   (isLearn&&(l.v6Course||l.v5Course||l.m9Course)?v6Theory(l):isLearn&&l.detail?'<section class="panel alg-theory"><p class="eyebrow">'+(l.source?esc(l.source.book)+' · пункт '+l.source.point+(l.source.page?' · с. '+l.source.page:''):'Авторский урок · общие школьные навыки')+'</p>'+l.detail.map(function(pair){return '<h2>'+esc(pair[0])+'</h2><p>'+esc(pair[1])+'</p>';}).join('')+'<details><summary>Объясни своими словами</summary><ul>'+l.reflect.map(function(q){return '<li>'+esc(q)+'</li>';}).join('')+'</ul></details><p><a href="#books">← Маршруты по учебникам</a></p></section>':'')+
   (isLearn?'<section class="panel">'+(l.edition||(l.v6Course||l.v5Course||l.m9Course)?'':'<h2>Идея</h2><p>'+display(l.explanation)+'</p>')+'<p><b>Проверь мысль:</b> '+display(l.claim)+'</p><div class="row">'+button('Верно','claim','true','quiet')+button('Неверно','claim','false','quiet')+'</div><p id="claim-feedback" role="status"></p></section><div id="model" class="model"></div>':'<p class="tiny">'+(session.exposed?'Это условие уже открывалось: результат будет отмечен как работа со знакомым заданием.':'Успех с первой попытки без помощи отмечается как самостоятельный.')+'</p>')+
   ((l.v6Course||l.v5Course||l.m9Course)?'<p><a href="#'+(l.m9Course?'m9-unit/':l.v5Course?'v5-unit/':'v6-unit/')+l.point+'">← Занятия этого пункта</a></p>':'')+(isLearn?v6NumberTheoryLinks(l):'')+'<section class="panel" id="task-panel"><p class="eyebrow">'+(isLearn?'Решаем по шагам':'Решаем самостоятельно')+'</p><p class="question">'+display(t.prompt)+'</p>'+
   (isLearn&&(l.v6Course||l.v5Course||l.m9Course||l.m7Course)&&session.step?'<details class="v6-history"'+(l.m7Course?' open':'')+'><summary>Уже выполненные шаги ('+session.step+')</summary><ol>'+parts.slice(0,session.step).map(function(p,i){var value=session.answers&&session.answers[i]||(!isVilenkin(l.id)&&answerText(p));return '<li>'+display(p.inputPrompt||p.prompt)+(value?' <b>'+display(value)+'</b>':'')+'<p>'+display(p.why)+'</p></li>';}).join('')+'</ol></details>':'')+(isLearn?'<ol class="steps">'+parts.map(function(s,i){return '<li class="'+(i===session.step?'current':'')+'">'+(i+1)+'</li>';}).join('')+'</ol><h2>Шаг '+(session.step+1)+' из '+parts.length+'</h2><p>'+display(current.inputPrompt||current.prompt)+'</p>':'')+
   (isLearn?v6FactorWork(current,session.correct)+v6MixedWork(current,session.correct):'')+'<form id="answer-form"><label for="answer" class="label">'+(t.unit&&!isLearn?'Ответ, '+esc(t.unit):'Твой ответ')+'</label><div class="answer-line"><input id="answer" autocomplete="off" autocapitalize="none" aria-describedby="format-note" '+(session.correct?'disabled':'')+'><button type="submit" '+(session.correct?'disabled':'')+'>Проверить</button></div><p class="tiny" id="format-note">'+display(formatNote(current))+'</p></form>'+
   (session.message?'<div class="feedback '+(session.correct?'':'error')+'" role="status">'+display(session.message)+'</div>':'')+
   (session.remedy?'<p>'+button('Вернуться к основе: '+esc(C.byId[session.remedy].title),'prerequisite',session.remedy,'quiet')+'</p>':'')+'<div class="row section">'+(!session.correct?button('Подсказка','hint','','quiet'):'')+
   (session.correct?button(isLearn&&session.step<parts.length-1?'Следующий шаг':session.diagnostic?'Следующий вопрос':isLearn&&Number.isInteger(session.mixedRoute)?(session.mixedRoute<2?'Следующий случай':'Новые числа без подсказки'):isLearn?'Перейти к тренировке':'Следующая задача','next'):'')+
   (session.diagnostic&&!session.correct?button('Пока не знаю','skip','','quiet'):'')+'</div><div id="help"></div></section>'+
   ((l.v6Course||l.v5Course||l.m9Course)&&l.next?'<section class="panel"><p class="eyebrow">Дальше по маршруту</p><a href="#lesson/'+l.next+'">'+esc(C.byId[l.next].title)+' →</a><p class="tiny">Лучше переходить после тренировки и самостоятельной проверки.</p></section>':'')+(l.edition==='v6'&&C.pathById.vilenkin6.fullCourse?'<section class="panel featured"><h2>Этот пункт теперь разобран подробнее</h2><a href="#v6-unit/'+Number(l.id.slice(-2))+'">Открыть подробные занятия →</a><p>Результат этого обзорного урока сохранится отдельно.</p></section>':'')+(l.related&&l.related.length?'<section class="panel"><h2>Связано с этим уроком</h2><p>Открой объяснение или другой способ решения. Кнопка возврата вернёт тебя к текущему шагу.</p><div class="row">'+l.related.map(function(id){return button(esc(C.byId[id].title),'prerequisite',id,'quiet');}).join('')+'</div></section>':'')+
   '<section class="panel"><h2>Если не хватает основы</h2><p class="tiny">Открой нужную тему и вернись на этот же шаг. Условие и введённый ход работы сохранятся на время перехода.</p><div class="row">'+(l.requires.length?l.requires.map(function(id){return button(esc(C.byId[id].title),'prerequisite',id,'quiet');}).join(''):'<p>Для этого занятия специальных предварительных тем нет.</p>')+'</div></section>';
  if(!boardFrame&&editionShelf.from&&editionShelf.skill===l.id){
   main.querySelector('.lesson-head').insertAdjacentHTML('afterbegin','<p><a data-book-return href="#book/'+esc(editionShelf.from)+'">← К учебнику'+(editionShelf.point?' · пункт '+editionShelf.point:'')+'</a></p>');
  }
  if(isLearn){var model=t.model;if(t.m9Full){model=Object.assign({},t.model,{state:session.modelState,onState:function(value){session.modelState=value;save();}});}if(l.v5Course&&V5Q)V5Q.mountModel(document.getElementById('model'),l,session);else window.WorkshopModels.mount(document.getElementById('model'),model);}
  var input=document.getElementById('answer');
  if(session.savedInput&&(!session.correct||t.v6Full))input.value=session.savedInput;
  if(isVilenkin(l.id)){
   if(session.incompatibleDraft)document.getElementById('task-panel').insertAdjacentHTML('afterbegin','<p id="previous-vilenkin-draft">Открыт новый вариант задачи. Перед началом работы можно <a href="#progress">скачать резервную копию с прежним черновиком</a>.</p>');
   var level=session.hintLevels&&session.hintLevels[isLearn?session.step:'check'];
   if(level)document.getElementById('help').innerHTML=vilenkinHint(isLearn?current:t.steps[0],level);
   if(personalVilenkin()||V5Q&&l.v5Course){
    input.maxLength=240;var inputSession=session;
    input.oninput=function(){
     if(V5Q&&l.v5Course){if(inputSession!==session||!input.isConnected)return;if(session.correct){input.value=session.savedInput||'';return;}input.value=V5Q.safeDraft(input.value,240);}
     if(!session.correct&&session.message&&input.value!==session.savedInput){
      session.message='';session.remedy='';
      main.querySelector('#task-panel .feedback.error')?.remove();
      main.querySelector('#task-panel [data-cmd="prerequisite"]')?.closest('p')?.remove();
     }
     session.savedInput=input.value;
     session.dirtyInput=true;
     if(V5Q&&l.v5Course){saveLesson();return;}
     clearTimeout(draftTimer);
     draftTimer=setTimeout(flushDraftInput,300);
    };
   }
  }
  if(isLearn&&session.id==='v5f-fraction-lcd'&&session.step===0&&!session.correct&&!boardFrame&&current.factorWork){
   denominatorObservation(main.querySelector('#task-panel .question'),current.factorWork.x,current.factorWork.y);
  }
  if(l.v6Course)mountV6FractionInput(input,current);
  document.getElementById('answer-form').onsubmit=function(e){e.preventDefault();check(document.getElementById('answer').value);};
  if(t.v6Full&&boardFrame)main.querySelector('.lesson-head').insertAdjacentHTML('beforeend','<p class="tiny">На доске: общий разбор. Личный прогресс в этом окне не читается и не записывается.</p>');
  if(t.m9Full&&window.WorkshopM9Learning)window.WorkshopM9Learning.bind(main,l,session,save,M,answerText);
  if(l.v5Course&&V5Q)V5Q.decorate(main,l,session);else if(V5Q)V5Q.routeRendered(main);
  arithmeticPractice(l);
  if(/^m9-\d{2}$/.test(l.id)){main.querySelector('.lesson-head').insertAdjacentHTML('beforeend','<p><a href="#m9-unit/'+Number(l.id.slice(-2))+'">Подробный пункт: новые занятия и самостоятельная практика →</a></p>');}
  if(l.m7Course){var mp=Number(l.source?.point);main.querySelector('.lesson-head').insertAdjacentHTML('beforeend','<p><a href="makarychev7/'+(mp>=1&&mp<=46?'#lesson/p'+String(mp).padStart(2,'0'):'')+'">Полный курс Макарычева 7 и тренажёры →</a></p>');}
 }
 function check(value){
  if(session.correct)return;
  if(V5Q&&C.byId[session.id]?.v5Course){value=V5Q.safeDraft(value,240);var answerInput=document.getElementById('answer');if(answerInput)answerInput.value=value;var issue=V5Q.inputIssue(String(value),session.mode==='learn'?steps()[session.step]:session.task);if(issue){session.savedInput=String(value).slice(0,400);session.message=issue;saveLesson();lesson();return;}}
  if(!String(value).trim()){
   var form=document.getElementById('answer-form'),input=document.getElementById('answer'),note=document.getElementById('answer-required');
   if(!note){note=document.createElement('p');note.id='answer-required';note.setAttribute('role','status');form.appendChild(note);input.addEventListener('input',function clear(){note.remove();},{once:true});}
   note.textContent='Сначала введи ответ. Пустое поле не считается ошибкой.';input.focus();return;
  }
  session.savedInput=value;var m9Target=session.mode==='learn'?steps()[session.step]:session.task;if(session.task.m9Full&&window.WorkshopM9Learning&&(!window.WorkshopM9Learning.readable(value,m9Target,M,session.task)||!M.accepts(value,m9Target)&&m9Target.answerFormat&&M.equal(value,m9Target.answer))){session.message=(window.WorkshopM9Learning.readable(value,m9Target,M,session.task)?'Значение верное. Измени только запись ответа: ':'Запись пока не распознана. Это не математическая ошибка: ')+(window.WorkshopM9Learning.answerNote?.(m9Target,session.task)||formatNote(m9Target));session.attemptLog=session.attemptLog||[];session.attemptLog.push({value:value.slice(0,400),step:session.step,correct:false,assisted:session.assisted,kind:'format',time:Date.now()});if(session.attemptLog.length>20)session.attemptLog.shift();save();lesson();return;}session.attempt++;
  var isLearn=session.mode==='learn',target=isLearn?steps()[session.step]:session.task,correct=M.accepts(value,target);
  if(V5Q&&C.byId[session.id]?.v5Course)V5Q.recordAttempt(session,value,target,correct);
  if(isVilenkin(session.id)&&isLearn&&correct){
   session.answers=session.answers||[];
   session.answers[session.step]=value;
  }
  session.correct=correct;if(session.task.m9Full){session.answers=session.answers||[];if(correct&&isLearn)session.answers[session.step]=value;session.attemptLog=session.attemptLog||[];if(!session.firstAttempt)session.firstAttempt={value:value.slice(0,400),correct:correct,assisted:session.assisted};session.attemptLog.push({value:value.slice(0,400),step:session.step,correct:correct,assisted:session.assisted,time:Date.now()});if(session.attemptLog.length>20)session.attemptLog.shift();}
  session.message=correct?(isLearn?steps()[session.step].why:'Ответ верный. '+(session.assisted?'Использована помощь.':session.exposed?'Условие уже было знакомо.':session.attempt>1?'Решено после исправления.':'Получилось с первой попытки без помощи.')):(target.answerFormat&&M.equal(value,target.answer)?'Значение верное, теперь выполни требуемое преобразование. '+formatNote(target):'Пока не совпало. Проверь смысл действия, знак и единицы. Подсказка поможет разобрать именно этот шаг.');
  if(!correct&&session.task.m9Full&&window.WorkshopM9Learning?.feedback)session.message=window.WorkshopM9Learning.feedback(session,value,M)||session.message;
  if(V5Q&&boardFrame&&C.byId[session.id]?.v5Course&&correct&&!isLearn)session.message='Верно. Совместный разбор.';
  session.remedy='';if(!correct&&session.task.v6Full){var errorInput=target.answerFormat==='v5-natural'?(window.Vilenkin5PrintedDigits.natural(value)??value):value;var err=(target.errors||[]).find(function(e){return M.equal(errorInput,e.value);});if(target.answerFormat==='v5-classes'){
    session.message=value.replace(/[\s|]/g,'')===String(target.answer).replace(/\s/g,'')?'Цифры сохранены. Отсчитай тройки с правого края и отметь границы всех классов.':'После удаления пробелов должны остаться все исходные цифры в прежнем порядке. Проверь, не исчез ли внутренний ноль.';
  }if(target.answerFormat==='v5-reading'){
    if(/ноль|нуль/i.test(value))session.message='Нулевая цифра сохраняет место в записи. При чтении большого числа отдельно слово «ноль» не произносят.';
    else if(/два тыся|один тысяч/i.test(value))session.message='У слова «тысяча» женский род: одна тысяча, две тысячи. Прочитай число ещё раз.';
  }if(target.answerFormat==='v5-figure124'){session.message=window.Vilenkin5PrintedCheck4.diagnosis(value,target);}if(['v5-seven-ray','v5-drawn-angles','v5-positioned-segment'].includes(target.answerFormat)){session.message=window.Vilenkin5Constructions26.check(value,target);}if(['v5-subrays','v5-free-line-plot'].includes(target.answerFormat)){session.message=window.Vilenkin5Constructions25.feedback(value,target.answerFormat);}if(target.answerFormat==='v5-polygon-path'){session.message='Проверь соседей каждой вершины. После конца разреза можно вернуться по KL, по другую сторону от разреза обход не переходит.';}if(target.answerFormat==='v5-equivalent-length'){session.message='Переведи заданные части в одну единицу и сверь всю длину. Число должно соответствовать подписанной единице.';}if(target.subtractionColumn||target.zeroWitness){session.message=window.Vilenkin5OralSubtraction.mistake(value,target,M);}if(target.answerFormat==='v5-ray-objects'){session.message=window.Vilenkin5RayObjects.analyze(value,target.objectRule).message;  }if(['v5-segments','v5-line-points','v5-equal-segments'].includes(target.answerFormat)){session.message=window.Vilenkin5PrintedSegments.mistake(value,target)||session.message;}if(target.answerFormat==='v5-ray-label'&&window.Vilenkin5PrintedRay.read(value)===target.wrongLetter)session.message=target.rayReason;if(target.answerFormat==='v5-clock-time'){const time=window.Vilenkin5ClockSteps.readTime(value);const reason=(target.errors||[]).find(item=>item.value===time);if(reason)session.message=reason.text;}if(target.answerFormat==='v5-object-shape'){const word=window.Vilenkin5RoundObjects.read(value);const feedback=(target.errors||[]).find(item=>item.value===word);if(feedback)session.message=feedback.text;}if(target.answerFormat==='v5-arc'&&target.otherArc.includes(window.Vilenkin5Numbered.readArc(value)))session.message='Концы верные. Средняя буква попала на другую дугу. Проследи нужный путь от первого конца до второго.';if(['v5-point-set','v5-membership-set'].includes(target.answerFormat)){const set=target.answerFormat==='v5-membership-set'?window.Vilenkin5DiskMembership.read(value):window.Vilenkin5Numbered.readPointSet(value),mistake=(target.nearSets||[]).find(item=>item.set===set);if(mistake)session.message=mistake.text;}if(err){session.message=err.text;session.remedy=err.remedy&&C.byId[err.remedy]?err.remedy:'';}else if(target.columnRules||target.scheduleRules||target.orderRules||target.weekRules){session.message=window.Vilenkin5Numbered.mistake(value,target,M)||session.message;}}
  if(!isLearn||session.step===steps().length-1){
   S.result(state,{skill:session.id,mode:session.mode,vilenkinRun:personalVilenkin()?session.vilenkinRun:undefined,correct:correct,assisted:session.assisted,exposed:session.exposed,attempt:session.attempt,time:Date.now(),fingerprint:S.fingerprint(session.id,session.task)});saveLesson();
  }else if(session.task.v6Full)saveLesson();
  lesson();
 }
 function vilenkinHint(part,level){
  if(session?.id==='v5f-printed-check-4'&&session.mode!=='learn'&&session.task.variantPrompt)part=session.task;
  var display=session&&C.byId[session.id]?.v6Course?v6Display:esc;var hints=part.hints||[part.why,part.prompt];return '<div class="helper"><b>Подсказка '+level+' из 3</b><ol><li>'+display(hints[0])+'</li>'+(level>=2?'<li>'+display(hints[1]||part.prompt)+'</li>':'')+(level>=3?'<li>'+display(part.inputPrompt||part.prompt)+' Ответ этого шага: <b>'+display(answerText(part))+'</b></li>':'')+'</ol><p class="tiny">Использование помощи отмечено. Чтобы проверить самостоятельность, возьми новое задание.</p></div>';
 }
 function hint(){
  session.assisted=true;
  var part=session.mode==='learn'?steps()[session.step]:session.task.steps[0],h=document.getElementById('help');
  if(session.task.v6Full){
   session.hintLevels=session.hintLevels||{};
   var key=session.mode==='learn'?session.step:'check',level=Math.min(3,(session.hintLevels[key]||0)+1);
   session.hintLevels[key]=level;
   saveLesson();
   h.innerHTML=vilenkinHint(part,level);
   h.scrollIntoView({block:'nearest'});
   return;
  }
  save();
  h.innerHTML='<div class="helper"><b>Разберём направление</b><p>'+esc(C.byId[session.id].explanation)+'</p><p>'+esc(part.prompt)+' '+esc(part.why||'')+'</p>'+button('Показать один шаг','show-step','','quiet')+'</div><div id="help-model" class="model"></div>';
  window.WorkshopModels.mount(document.getElementById('help-model'),session.task.model);
 }
 function next(){
  if(session.mode==='learn'&&session.step<steps().length-1){session.step++;session.remedy='';session.correct=false;session.message='';session.savedInput='';session.attempt=0;if(session.task.v6Full)saveLesson();return lesson();}
  if(Number.isInteger(session.mixedRoute)&&session.mode==='learn'){
   var routeStage=session.mixedRoute+1;
   if(routeStage===1)return begin('v6f-mixed-subtract','learn',{seed:1,mixedRoute:1});
   if(routeStage===2)return begin('v6f-mixed-borrow','learn',{seed:1,mixedRoute:2});
   return begin('v6f-mixed-borrow','check',{seed:1001,mixedRoute:3});
  }
  if(session.diagnostic){var d=session.diagnostic;d.results.push({skill:session.id,correct:session.correct,independent:session.correct&&!session.assisted&&!session.exposed&&session.attempt===1});d.index++;if(d.index>=d.list.length){lastDiagnostic=d;session=null;location.hash='#diagnostic-result';return diagnosticResult();}return begin(d.list[d.index],'diagnostic',{seed:d.seed+d.index,diagnostic:d});}
  if(session.mode==='check'||session.mode==='review'){
   var idx=session.checkIndex+1;if(idx>=3){if(V5Q&&C.byId[session.id]?.v5Course)V5Q.finish(session);if(personalVilenkin()){S.clearVilenkin(state,session.id);save();}flash='Проверка завершена. В прогрессе отдельно показаны самостоятельные успехи и работа с помощью.';var mixedDone=Number.isInteger(session.mixedRoute);session=null;location.hash=mixedDone?'#mixed-subtraction':'#progress';return;}
   return begin(session.id,session.mode,{seed:session.seed+79,checkIndex:idx,mixedRoute:session.mixedRoute});
  }
  begin(session.id,'practice');
 }
 function diagnostic(courseId){var courseDef=C.pathById[courseId||activeCourse],list=courseDef?courseDef.diagnostic:state.route==='6'?['fraction','unlike','decimaldiv','percent','signed','equation','area','ratio']:['place','add','divide','fraction','decimal','segment','area','motion'],d={list:list,index:0,seed:6000+state.events.length,results:[]};begin(list[0],'diagnostic',{seed:d.seed,diagnostic:d});}
 function diagnosticResult(){if(!lastDiagnostic){main.innerHTML='<h1>Проверка отправной точки</h1><p>Подробный итог диагностики доступен до закрытия вкладки. Сохранённые успехи и ошибки остаются в прогрессе.</p>'+button('Пройти диагностику','diagnostic','','quiet');return;}main.innerHTML='<h1>Отправная точка найдена</h1><p class="lead">Один вопрос показывает направление для работы, но не доказывает освоение всей темы.</p><div class="skill-list">'+lastDiagnostic.results.map(function(e){return '<div class="skill-row"><div><h3>'+esc(C.byId[e.skill].title)+'</h3><p>'+(e.independent?'Первая самостоятельная попытка успешна':e.correct?'Получилось с помощью или после исправления':'Стоит начать с объяснения')+'</p></div>'+button('Разобраться','learn',e.skill,'quiet')+'</div>';}).join('')+'</div><a href="#home" class="button section">Продолжить маршрут</a>';}
 function previousFractionWork(){
  if(boardFrame||state.assignment||!state.priorV6FractionDrafts)return '';
  var rows=Object.values(state.priorV6FractionDrafts).map(function(draft){
   var prompt=draft.fingerprint.slice(draft.skill.length+1).split('|')[0];
   var answers=draft.answers.map(function(value,i){return '<li>Шаг '+(i+1)+': '+v6Display(value)+'</li>';}).join('');
   return '<details><summary>'+esc(C.byId[draft.skill].title)+'</summary><p>'+v6Display(prompt)+'</p>'+
    (answers?'<ol>'+answers+'</ol>':'')+(draft.savedInput?'<p>В поле ответа: '+v6Display(draft.savedInput)+'</p>':'')+'</details>';
  });
  return '<section class="panel section"><h2>Черновики до обновления задач</h2>'+rows.join('')+'</section>';
 }
 function progress(){
  var st=stats();
  main.innerHTML='<p class="eyebrow">Три разных результата</p><h1>Мой прогресс</h1>'+(flash?'<p class="feedback">'+esc(flash)+'</p>':'')+'<div class="grid three"><div class="card stat"><span class="number">'+st.learned+'</span><p>тем разобрано</p></div><div class="card stat"><span class="number">'+st.independent+'</span><p>тем с двумя самостоятельными решениями</p></div><div class="card stat"><span class="number">'+st.retained+'</span><p>тем подтверждено повторением спустя день или больше</p></div></div>'+
   '<section class="panel section"><h2>Сохранить и передать</h2><p>Результаты находятся только в этом браузере. Отчёт передаёт их преподавателю файлом; автоматической отправки нет.</p><label for="alias" class="label">Как подписать отчёт (имя или условное обозначение)</label><input id="alias" maxlength="60" placeholder="Например, Ученик 1"><div class="row section">'+button('Скачать отчёт','report')+button('Резервная копия','backup','','quiet')+button('Загрузить копию','import-progress','','quiet')+'</div><p class="tiny">Импорт заменяет только данные этой мастерской. Результаты остальных тренажёров не меняются. Импортированные файлы не подтверждают личность и самостоятельность работы.</p>'+(blocked?button('Скачать исходную запись','raw-progress','','quiet')+' '+button('Разрешить новую запись в этом браузере','unblock','','quiet'):'')+'</section>'+
   previousFractionWork()+(activeCourse?'<section class="panel section"><h2>Продолжить курс</h2><p>'+esc(C.byId[nextSkill()].title)+'</p>'+button('К следующему шагу','learn',nextSkill())+' <a href="#course/'+activeCourse+'">Карта курса</a></section>':'')+
   '<section class="section"><h2>Темы, с которыми ты работал</h2><div class="skill-list">'+Object.keys(state.skills).map(function(id){return skillRow(id);}).join('')+'</div></section>';flash='';
 }
 function review(){var due=S.due(state,ids,Date.now());main.innerHTML='<p class="eyebrow">Проверяем, что осталось в памяти</p><h1>Время вспомнить</h1><p class="lead">Первое повторение появляется через день после самостоятельного успеха. Дальше интервалы постепенно увеличиваются.</p>'+(due.length?'<div class="skill-list">'+due.map(function(id){return '<article class="skill-row"><div><h3>'+esc(C.byId[id].title)+'</h3><p>Попробуй новое условие без подсказки.</p></div>'+button('Вспомнить','review',id)+'</article>';}).join('')+'</div>':'<div class="empty-state">Пока обязательных повторений нет. Можно продолжить занятия или выбрать тему на карте.</div>');}
 function getGroup(){return teacher.groups.find(function(g){return g.id===activeGroup;})||teacher.groups[0];}
 function teacherView(){
  var g=getGroup();if(g)activeGroup=g.id;
  main.innerHTML='<p class="eyebrow">Организовать занятие</p><h1>Преподавателю</h1><p class="lead">Соберите темы для группы и изучите отчёты учеников. Кабинет сохраняется в этом браузере; отчёты загружаются вручную.</p>'+
   '<section class="panel"><h2>Группы</h2><div class="row"><label>Выбранная группа <select id="group">'+teacher.groups.map(function(g){return '<option value="'+g.id+'" '+(g.id===activeGroup?'selected':'')+'>'+esc(g.name)+'</option>';}).join('')+'</select></label><input id="group-name" placeholder="Название новой группы" maxlength="80" aria-label="Название новой группы">'+button('Добавить','new-group','','quiet')+'</div></section>'+
   (g?'<section class="panel"><h2>Задание для «'+esc(g.name)+'»</h2><label class="label" for="assignment-title">Название занятия</label><input id="assignment-title" maxlength="100" value="Следующий шаг"><p class="tiny">Выберите до 30 тем. Для одного занятия обычно достаточно 2–4.</p><div class="checklist">'+C.lessons.map(function(l){return '<label><input type="checkbox" name="skills" value="'+l.id+'">'+esc(l.title)+'</label>';}).join('')+'</div><div class="row section">'+button('Собрать задание','assignment')+button('Выбрать трудные темы по отчётам','choose-weak','','quiet')+'</div>'+(assignmentCode?'<label class="label" for="generated-code">Код задания для учеников</label><textarea readonly id="generated-code" class="code">'+esc(assignmentCode)+'</textarea><p class="tiny">Ученик открывает эту же версию мастерской и вставляет код на странице «Сегодня». Код содержит только темы и номер задания, без имён учеников.</p>'+button('Скачать задание','download-assignment','','quiet'):'')+'</section><section class="panel"><h2>Отчёты группы</h2>'+button('Добавить отчёт ученика','import-report','','quiet')+'<p class="tiny">Отчёты являются файлами ученика; это не защищённый журнал оценок. Последний отчёт ученика по тому же заданию заменяет предыдущий.</p>'+reportTable(g.id)+'</section>':'<div class="empty-state">Добавьте группу, чтобы собрать первое задание.</div>')+
   '<section class="panel"><h2>Копия кабинета</h2><div class="row">'+button('Скачать кабинет','teacher-backup','','quiet')+button('Загрузить кабинет','import-teacher','','quiet')+(teacherBlocked?' '+button('Скачать исходную запись','raw-teacher','','quiet'):'')+'</div></section>';
 }
 function reportTable(gid){var rr=teacher.reports.filter(function(r){return r.groupId===gid;});if(!rr.length)return '<p>Отчётов пока нет.</p>';return '<div class="table-wrap"><table><thead><tr><th>Ученик</th><th>Самостоятельные темы</th><th>Помощь и ошибки</th><th>Следующий шаг</th></tr></thead><tbody>'+rr.map(function(r){var p=r.data.progress,weak=weakSkills(p),good=Object.keys(p.skills).filter(function(id){return p.skills[id].checks.length>=2;});return '<tr><td>'+esc(r.data.alias||'Без подписи')+'<br><small>'+esc(r.data.assignmentId||'Свободная работа')+'</small></td><td>'+good.length+'</td><td>'+p.events.filter(function(e){return e.assisted;}).length+' с помощью<br>'+p.events.filter(function(e){return !e.correct;}).length+' ошибок</td><td>'+weak.slice(0,3).map(function(id){return esc(C.byId[id].title);}).join('<br>')+'</td></tr>';}).join('')+'</tbody></table></div>';}
 function weakSkills(p){var counts={};p.events.forEach(function(e){if(!e.correct||e.assisted)counts[e.skill]=(counts[e.skill]||0)+1;});return Object.keys(counts).sort(function(a,b){return counts[b]-counts[a];});}
 function concept(){main.innerHTML='<p class="eyebrow">Концепция MathExam</p><h1>Один навык.<br>Несколько путей к нему.</h1><p class="lead">Основа мастерской — связанные математические умения. Класс, учебник и экзамен задают последовательность, а данные навыка остаются общими внутри этой мастерской.</p><div class="grid"><article class="card"><h2>По классу</h2><p>Маршруты 5–11 классов и вероятности собирают темы в учебную последовательность. Перед новой темой можно освежить нужную основу.</p><a href="#courses">Открыть курсы</a></article><article class="card"><h2>По учебнику</h2><p>Каждое соответствие хранит издание, часть, пункт и печатную страницу. Неполное покрытие помечено явно.</p><a href="#books">Посмотреть источники</a></article><article class="card"><h2>К экзамену</h2><p>ЕГЭ база остаётся главным направлением сайта. Экзаменационный маршрут и школьные уроки постепенно связываются через навыки.</p><a href="https://mathexam.space/ege-baza/">ЕГЭ база ↗</a> · <a href="https://mathexam.space/trainers/oge-course/">ОГЭ ↗</a></article><article class="card"><h2>Для урока с группой</h2><p>Общее задание, разные трудности, адресное повторение. Преподаватель видит помощь и ошибки отдельно от самостоятельных успехов.</p><a href="#teacher">Открыть кабинет</a></article></div><section class="panel section"><h2>Как проходит занятие</h2><ol><li>Понять задачу и проверить предположение.</li><li>Изменить модель и объяснить наблюдение.</li><li>Пройти разбор по шагам.</li><li>Решить новые условия без подсказки.</li><li>Вернуться к теме спустя время.</li></ol><h2>Что ещё требует развития</h2><p>Это работающая обзорная версия, а не законченный многолетний курс. Нужны расширение типов задач, точные маршруты Мерзляка и Петерсон, занятия с реальными учениками, общий серверный журнал и адаптеры прогресса прежних тренажёров. Самостоятельные решения в файле не являются удостоверенной оценкой.</p><p>ОГЭ, профиль и геометрия 7–9 классов пока открываются как существующие отдельные курсы. Их новое содержание здесь не заявляется готовым.</p><p><a href="https://edsoo.ru/wp-content/uploads/2026/08/matematika.pdf">Методические рекомендации по математике, 2026/27 ↗</a><br><a href="https://files.sch2000.ru/doc/lessons/kurs-matematika-1-9-klassy/metodicheskie-materialy/osnovnaya-shkola/prog_pet_5-6.pdf">Программа «Учусь учиться», 2019 ↗</a></p></section>';}
 function encode(a){return btoa(unescape(encodeURIComponent(JSON.stringify(a))));}
 function decode(code){if(code.length>16000)throw Error('Слишком длинный код.');return S.validateAssignment(JSON.parse(decodeURIComponent(escape(atob(code.trim())))),ids);}
 function fileLoad(purpose){filePurpose=purpose;document.getElementById('file-input').value='';document.getElementById('file-input').click();}
 document.getElementById('file-input').addEventListener('change',async function(e){
  var f=e.target.files[0];if(!f)return;if(f.size>3000000){notice.textContent='Файл слишком большой: предел 3 МБ.';return;}
  try{var data=JSON.parse(await f.text()),prepared;
   if(filePurpose==='progress'){var qualityCopy=V5Q?V5Q.validateStore(Object.hasOwn(data,'vilenkin5Quality')?data.vilenkin5Quality:{version:1,records:{},last:''}):null;prepared=S.validate(data,ids,M);if(!confirm('Заменить прогресс только этой мастерской данными файла?'))return;state=prepared;if(V5Q)V5Q.importState(qualityCopy);forgetVilenkinSession();if(session?.task.m9Full)session=null;practiceSeeds=Object.create(null);if(state.last&&state.last.mode==='practice')practiceSeeds[state.last.skill]=state.last.seed;blocked=false;save();flash='Резервная копия загружена.';location.hash='#progress';progress();}
   else if(filePurpose==='teacher'){prepared=S.validateTeacher(data,ids);if(!confirm('Заменить локальный кабинет преподавателя данными файла?'))return;teacher=prepared;teacherBlocked=false;activeGroup='';saveTeacher();teacherView();}
   else if(filePurpose==='report'){prepared=S.validateReport(data,ids);var g=getGroup();if(!g)throw Error('Сначала создайте группу.');var sameReport=function(r){return r.groupId===g.id&&r.data.alias===prepared.alias&&r.data.assignmentId===prepared.assignmentId;},existing=teacher.reports.find(sameReport);if(existing&&existing.data.createdAt>prepared.createdAt){notice.textContent='В кабинете уже есть более новый отчёт этого ученика по заданию. Сохранена более новая запись.';return;}var updatedReports=teacher.reports.filter(function(r){return !sameReport(r);});if(updatedReports.length>=300)throw Error('Достигнут предел 300 отчётов. Сохраните отдельную копию кабинета.');updatedReports.push({groupId:g.id,data:prepared});teacher.reports=updatedReports;saveTeacher();teacherView();}
   notice.textContent='';
  }catch(err){notice.textContent='Файл не загружен: '+err.message;}
 });
 main.addEventListener('change',function(e){if(e.target.id==='route'){state.route=e.target.value;selectCourse('');save();render();}if(e.target.id==='area'){area=e.target.value;map();}if(e.target.id==='group'){activeGroup=e.target.value;assignmentCode='';teacherView();}});
 main.addEventListener('input',function(e){if(e.target.id==='search'){filter=e.target.value;var pos=e.target.selectionStart;map();var input=document.getElementById('search');input.focus();input.setSelectionRange(pos,pos);}});
 main.addEventListener('click',function(e){
  var b=e.target.closest('[data-cmd]');if(!b)return;var cmd=b.dataset.cmd,val=b.dataset.value;
  if(V5Q&&document.body.hasAttribute('data-vilenkin5-board')&&(['diagnostic','course-diagnostic'].includes(cmd)||cmd==='prerequisite'&&!C.byId[val]?.v5Course))return;
  try{
   if(cmd==='jump'){var target=document.getElementById(val);if(target){if(session?.task.m9Full&&val==='model'){var disclosure=target.closest('details');if(disclosure)disclosure.open=true;}target.scrollIntoView({block:'start'});if(val==='task-panel')document.getElementById('answer').focus({preventScroll:true});}}
   else if(cmd==='learn'){returns=[];begin(val,'learn',{resume:true});}
   else if(cmd==='mixed-route'){returns=[];begin('v6f-mixed-subtract','learn',{seed:0,mixedRoute:0});}
   else if(cmd==='book-skill'){
    var pair=val.split('/'),bookEntry=C.books.find(function(b){return b.id===pair[0]&&b.verifiedSource;});
    var mapped=bookEntry&&bookEntry.mapping.find(function(m){return m.section===Number(pair[1]);});
    if(mapped&&(!mapped.externalPath||mapped.relatedPractice===null)){returns=[];selectCourse(bookEntry.workshopRoute);begin(mapped.skill,'learn',{seed:mapped.seed});}
   }
   else if(cmd==='resume-vilenkin'){var draft=savedVilenkin(val);if(draft)openVilenkin(draft);}
   else if(cmd==='mode'){if(V5Q&&C.byId[session.id]?.v5Course&&['check','review'].includes(session.mode)&&!session.correct&&val!==session.mode){session.assisted=true;saveLesson();}begin(session.id,val,{qualityResume:true});}
   else if(cmd==='review')begin(val,'review');
   else if(cmd==='next')next();
   else if(cmd==='hint')hint();
   else if(cmd==='show-step'){session.assisted=true;var st=session.mode==='learn'?steps()[session.step]:session.task.steps[0];document.getElementById('help').insertAdjacentHTML('beforeend','<p class="helper">Ответ к показанному шагу: <b>'+esc(answerText(st))+'</b>. '+esc(st.why||'')+'</p>');b.disabled=true;}
   else if(cmd==='claim'){if(V5Q&&C.byId[session.id]?.v5Course)V5Q.setClaim(session,val);session.claimAnswered=true;document.getElementById('claim-feedback').textContent=(String(C.byId[session.id].claimTrue)===val?'Да, верно определено. ':'Посмотри ещё раз на объяснение. ')+C.byId[session.id].explanation;}
   else if(cmd==='prerequisite'){session.savedInput=document.getElementById('answer').value;session.assisted=true;if(personalVilenkin())saveLesson();returns.push(session);begin(val,'learn');}
   else if(cmd==='return'){session=returns.pop();if(!session)return;if(personalVilenkin()){state.last={skill:session.id,mode:session.mode,seed:session.seed};saveLesson();}location.hash='#lesson/'+session.id;lesson();document.getElementById('answer').value=session.savedInput||'';}
   else if(cmd==='diagnostic')diagnostic();
   else if(cmd==='course-diagnostic'){selectCourse(val);diagnostic(val);}
   else if(cmd==='skip'){S.result(state,{skill:session.id,mode:session.mode,correct:false,assisted:false,exposed:session.exposed,attempt:1,time:Date.now(),fingerprint:S.fingerprint(session.id,session.task)});save();next();}
   else if(cmd==='raw-progress')download('MathExam-progress-recovery.txt',localStorage.getItem(S.KEY)||'',true);
   else if(cmd==='raw-teacher')download('MathExam-teacher-recovery.txt',localStorage.getItem(S.TEACHER)||'',true);
   else if(cmd==='backup')download('MathExam-progress.json',V5Q?Object.assign({},state,{vilenkin5Quality:V5Q.exportState()}):state);
   else if(cmd==='import-progress')fileLoad('progress');
   else if(cmd==='report'){var reportProgress=Object.assign({},state);delete reportProgress.vilenkinDrafts;delete reportProgress.priorV6FractionDrafts;download('MathExam-report.json',{schema:'mathexam-report',version:1,alias:document.getElementById('alias').value.trim(),assignmentId:state.assignment?state.assignment.id:'',createdAt:Date.now(),progress:reportProgress});}
   else if(cmd==='unblock'){if(confirm('Начать новую запись прогресса мастерской? Повреждённая запись будет заменена.')){blocked=false;save();notice.textContent='';progress();}}
   else if(cmd==='new-group'){var name=document.getElementById('group-name').value.trim();if(!name)throw Error('Введите название группы.');if(teacher.groups.length>=100)throw Error('Достигнут предел 100 групп.');activeGroup='g-'+Date.now().toString(36);teacher.groups.push({id:activeGroup,name:name});saveTeacher();teacherView();}
   else if(cmd==='assignment'){var skills=Array.from(main.querySelectorAll('input[name=skills]:checked')).map(function(el){return el.value;}),g=getGroup(),a=S.validateAssignment({schema:'mathexam-assignment',version:1,id:'a-'+Date.now().toString(36),title:document.getElementById('assignment-title').value.trim()||'Занятие',skills:skills,seed:1+Date.now()%999999},ids);teacher.assignments.push({groupId:g.id,data:a});if(teacher.assignments.length>300)teacher.assignments.shift();assignmentCode=encode(a);saveTeacher();teacherView();}
   else if(cmd==='download-assignment'){var a=decode(assignmentCode);download('MathExam-assignment.json',Object.assign({},a,{code:assignmentCode,instructions:'Откройте мастерскую и вставьте код на странице Сегодня.'}));}
   else if(cmd==='load-code'){var assignment=decode(document.getElementById('assignment-code').value);flushDraftInput();forgetVilenkinSession();state.assignment=assignment;save();home();}
   else if(cmd==='leave-assignment'){forgetVilenkinSession();state.assignment=null;save();home();}
   else if(cmd==='teacher-backup')download('MathExam-teacher.json',teacher);
   else if(cmd==='import-teacher')fileLoad('teacher');
   else if(cmd==='import-report')fileLoad('report');
   else if(cmd==='choose-weak'){var g=getGroup(),weak=[];teacher.reports.filter(function(r){return r.groupId===g.id;}).forEach(function(r){weak=weak.concat(weakSkills(r.data.progress));});weak=Array.from(new Set(weak)).slice(0,30);main.querySelectorAll('input[name=skills]').forEach(function(el){el.checked=weak.includes(el.value);});if(!weak.length)throw Error('Пока нет ошибок в загруженных отчётах этой группы.');}
  }catch(err){notice.textContent=err.message;notice.scrollIntoView({block:'nearest'});}
 });
 // Keep exam navigation on the page. For a pupil entering a book directly,
 // the way back to the exercise or its contents comes first.
 const workshopMenu=document.querySelector('.sidebar nav');
 const examBar=document.querySelector('body > nav.oge-wayfinding');
 const fromExam=(()=>{
  try{
   const url=new URL(document.referrer);
   return url.origin===location.origin&&/^\/(?:trainers\/)?oge[-/]/.test(url.pathname);
  }catch{return false;}
 })();
 let sectionButton;
 if(workshopMenu&&window.self===window.top&&!boardFrame){
  sectionButton=document.createElement('button');
  sectionButton.type='button';sectionButton.className='workshop-sections';
  workshopMenu.id='workshop-menu';
  sectionButton.setAttribute('aria-controls',workshopMenu.id);
  sectionButton.setAttribute('aria-expanded','false');
  sectionButton.innerHTML='<span>Разделы</span><span></span>';
  workshopMenu.before(sectionButton);
  sectionButton.addEventListener('click',()=>{
   sectionButton.setAttribute('aria-expanded',String(sectionButton.getAttribute('aria-expanded')!=='true'));
  });
  workshopMenu.parentElement.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&sectionButton.getAttribute('aria-expanded')==='true'){
    sectionButton.setAttribute('aria-expanded','false');sectionButton.focus();
   }
  });
  workshopMenu.addEventListener('click',e=>{
   if(e.target.closest('a')&&sectionButton.getAttribute('aria-expanded')==='true'){
    sectionButton.setAttribute('aria-expanded','false');sectionButton.focus();
   }
  });
 }
 function markSection(page){
  const group=page==='book'||page==='print'?'books':page==='lesson'?(editionShelf.skill?'books':'map'):
   /^(?:course|v[56]-unit|m9-unit|m9-check)$/.test(page)?'courses':page;
  let title='';
  document.querySelectorAll('[data-nav]').forEach(a=>{
   const current=a.dataset.nav===group;
   a.classList.toggle('active',current);
   if(current){a.setAttribute('aria-current','location');title=a.textContent;}
   else a.removeAttribute('aria-current');
  });
  if(!sectionButton)return;
  sectionButton.lastElementChild.textContent=title||'Мастерская';
  sectionButton.setAttribute('aria-expanded','false');
  if(examBar&&!fromExam){
   const layout=workshopMenu.closest('.layout');
   if(!layout)return;
   const route=location.hash.slice(1);
   examBar.hidden=page==='v5-unit'||route==='course/vilenkin5'||route.startsWith('lesson/v5f-');
   if(page==='home'){
    const first=document.querySelector('body > .skip');
    if(first&&examBar.nextElementSibling!==first)first.before(examBar);
   }else if(layout.nextElementSibling!==examBar)layout.after(examBar);
  }
 }
 function render(){
  main.removeAttribute('data-m9-lesson');
  if(V5Q)V5Q.destroyModel();
  var hash=location.hash.slice(1)||'home',parts=hash.split('/');
  if(V5Q&&V5Q.memoryOnly&&document.body.hasAttribute('data-vilenkin5-board')){if(!V5Q.validRoute('#'+hash)){history.replaceState(null,'',location.pathname+location.search+'#course/vilenkin5');hash='course/vilenkin5';parts=hash.split('/');}if(parts[0]!=='lesson'){state=S.blank();session=null;returns=[];}}
  markSection(parts[0]);
  if(!['book','lesson'].includes(parts[0]))editionShelf.skill=null;
  if(parts[0]==='lesson'){if(!C.byId[parts[1]]){location.hash='#map';return;}if(!session||session.id!==parts[1]){if(returns.length&&hasVilenkinSession())returns=[];return begin(parts[1],'learn',{resume:true});}lesson();}
  else if(parts[0]==='m9-check'){enterBoardFrame();if(C.byId[parts[1]])begin(parts[1],'check');else location.hash='#courses';}
  else if(parts[0]==='m9-unit')m9Unit(parts[1]);else if(parts[0]==='v5-unit')v5Unit(parts[1]);else if(parts[0]==='v6-unit')v6Unit(parts[1]);else if(parts[0]==='mixed-subtraction')mixedSubtraction();else if(parts[0]==='courses')courses();else if(parts[0]==='course')course(parts[1]);else if(parts[0]==='map')map();else if(parts[0]==='books')books();else if(parts[0]==='book')book(parts[1]);else if(parts[0]==='print')printEdition(parts[1]);else if(parts[0]==='progress')progress();else if(parts[0]==='review')review();else if(parts[0]==='teacher')teacherView();else if(parts[0]==='concept')concept();else if(parts[0]==='diagnostic-result')diagnosticResult();else home();
  if(parts[0]==='v6-unit'&&parts[1]==='22'&&canUsePersonalVilenkin()){
   const intro=main.querySelector('h1');
   intro?.insertAdjacentHTML('afterend','<div class="row" data-symmetry-lesson><a class="button" href="/trainers/symmetry-6.html?book=vilenkin#task-2">Построить на сетке</a><a href="/trainers/symmetry-6.html?book=vilenkin#task-33">Найти ошибку в отражении</a><a href="/trainers/symmetry-6.html?book=vilenkin#task-5">Точка и центр</a><a href="/trainers/symmetry-6.html?book=vilenkin#task-6">Фигура и центр</a></div>');
  }
  if(parts[0]==='book'){
   if(C.books.some(b=>b.id===parts[1]))enableSections(parts[1]);
   const link=printLink(C.books.find(b=>b.id===parts[1]));
   if(link)main.querySelector('h1').insertAdjacentHTML('afterend',link);
  }
  if(V5Q)V5Q.routeRendered(main);
  if(parts[0]==='course'&&['7','8','makarychev7-start'].includes(parts[1])){var nativeGrade=parts[1]==='8'?'8':'7';main.insertAdjacentHTML('afterbegin','<p class="panel"><a href="makarychev'+nativeGrade+'/">Макарычев '+nativeGrade+': полный курс и тренажёры →</a><br><span class="tiny">Работа в этом обзорном маршруте сохранена отдельно.</span></p>');}
 }
 document.querySelector('.skip[href="#main"]')?.addEventListener('click',function(event){
  event.preventDefault();
  main.focus();
  main.scrollIntoView({block:'start'});
 });
 window.addEventListener('pagehide',flushDraftInput);
 document.addEventListener('visibilitychange',function(){if(document.hidden)flushDraftInput();});
 window.addEventListener('hashchange',function(){flushDraftInput();render();if(!restoreShelf()){main.focus({preventScroll:true});window.scrollTo(0,0);}});
 window.addEventListener('storage',function(e){if(boardFrame)return;if(e.key===S.TEACHER){teacherBlocked=true;notice.textContent='Кабинет изменился в другой вкладке. Обновите страницу перед продолжением.';}if(e.key===S.KEY){blocked=true;notice.textContent='Прогресс изменился в другой вкладке. Чтобы не перезаписать его, обновите эту страницу перед продолжением.';}});
 var exerciseReturn=new URLSearchParams(location.search).get('exerciseReturn');
 if(exerciseReturn&&/^\d{1,3}\.\d{1,3}$/.test(exerciseReturn)){
  var returnLink=document.createElement('a');returnLink.className='button quiet';returnLink.href='m9-exercises/index.html#'+exerciseReturn.replace('.','/');returnLink.textContent='← Вернуться к задаче и сохранённому шагу';main.parentNode.insertBefore(returnLink,main);
 }
 if(V5Q)V5Q.connect({chooseSourceDrawing:function(seed){
  if(!session||!['1.56','1.57','1.59','1.80','1.84','5.30','check-25-2'].includes(C.byId[session.id]?.number)||!['learn','practice'].includes(session.mode)||!Number.isInteger(seed)||seed<0||seed>1000000)return;
  begin(session.id,session.mode,{seed:seed});
 },choosePrintedNumber:function(number){
  if(session?.id!=='v5f-printed-check-2-2'||!['learn','practice'].includes(session.mode)||!Number.isInteger(number)||number<100||number>999||session.task.data.original===number)return;
  begin(session.id,session.mode,{seed:number});
 },getSession:function(){return session;},canUsePersonal:canUsePersonalVilenkin,canPersistSession:function(draft){return draft===session&&personalVilenkin();},reconcilePersonal:reconcileVilenkinQuality,save:saveLesson,applyScene:function(route,draft){clearTimeout(draftTimer);session=draft;returns=[];if(draft?.mode==='practice')practiceSeeds[draft.id]=draft.seed;if(boardFrame)state=S.blank();activeCourse='vilenkin5';history.replaceState(null,'',location.pathname+location.search+route);render();}});
 window.addEventListener('DOMContentLoaded',()=>{if(location.hash==='#books'&&bookFilter)refreshBooks();},{once:true});
 const returning=readPosition();
 render();
 if(returning)restoreShelf();
 // The topic id is public. Answers, the search and the draft never enter the URL.
 const statsReturn=/^(11[34])-([1-9]\d?)$/.exec(new URLSearchParams(location.search).get('statsReturn')||'');
 if(statsReturn && location.hash==='#book/source-'+statsReturn[1]){
  const link=main.querySelector('.skill-row a[href="../trainers/tyurin-statistics/index.html#lesson/'+statsReturn[0]+'"]');
  if(link){link.focus({preventScroll:true});link.scrollIntoView({block:'center'});}
 }
 }
})();
