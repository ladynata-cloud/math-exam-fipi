(async function(){'use strict';if(new URLSearchParams(location.search).get('learning')==='1')return;const D=PathData,$=s=>document.querySelector(s),root=$('#main'),E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));let writable=true,state={version:1,serial:11,lessons:{},seen:{},runs:[],active:null};
// A classroom or challenge shared by the original workshop owns its page.
// Do not attach the personal lesson or its save-on-pagehide handler there.
if(window.EgeLessonExtras?.workshop && await window.EgeLessonExtras.workshop)return;
const separatePractice=new URLSearchParams(location.search).get('practice')==='recovery';
const isolated=window.EgeClassroom?.active||new URLSearchParams(location.search).get('challenge')==='1';
const courseKey='mathexam.ege-baza.path.v1';
const KEY=separatePractice?courseKey+'.separate':courseKey;
let lastSeparateSave=null;
const M=text=>PathPracticeView.math(text);
const integer=(n,max=1e9)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const answerOK=a=>a&&D.meta.some(m=>m.id===a.id)&&integer(a.seed)&&typeof a.value==='string'&&a.value.length<10000&&typeof a.correct==='boolean';
const runOK=r=>r&&['exam','diagnostic'].includes(r.kind)&&Array.isArray(r.ids)&&r.ids.length===21&&r.ids.every(id=>D.meta.some(l=>l.id===id))&&Array.isArray(r.answers)&&r.answers.length<=21&&r.answers.every(answerOK)&&integer(r.seed)&&integer(r.i,21)&&Number.isFinite(r.start)&&(r.draft===undefined||typeof r.draft==='string'&&r.draft.length<=10000);
function validLesson(k,l){return D.meta.some(m=>m.id===k)&&l&&integer(l.seed)&&(l.unitsVersion===undefined||k==='practice-units-match'&&[1,2].includes(l.unitsVersion))&&(l.graphVersion===undefined||k==='practice-graph-match'&&l.graphVersion===2)&&(l.ratioVersion===undefined||k==='practice-right-ratio'&&l.ratioVersion===2)&&(l.roundVersion===undefined||k==='round'&&l.roundVersion===2)&&integer(l.stage,4)&&integer(l.step,20)&&integer(l.independent)&&integer(l.guided)&&typeof l.note==='string'&&l.note.length<=10000&&typeof l.draft==='string'&&l.draft.length<=10000&&typeof l.help==='boolean'&&typeof l.attempted==='boolean'&&Array.isArray(l.checks)&&(!window.PathTaskFirst||PathTaskFirst.valid(l.taskFirst));}
function valid(x){return x&&x.version===1&&integer(x.serial)&&x.lessons&&typeof x.lessons==='object'&&!Array.isArray(x.lessons)&&x.seen&&typeof x.seen==='object'&&!Array.isArray(x.seen)&&Object.keys(x.seen).length<20000&&Object.values(x.seen).every(v=>v===true)&&Array.isArray(x.runs)&&x.runs.length<=200&&x.runs.every(runOK)&&Object.entries(x.lessons).every(([k,l])=>validLesson(k,l))&&
 (x.page20===undefined||x.lessons.probability&&validLesson("probability",x.page20)&&x.page20.bankVersion===2)&&(!x.active||runOK(x.active));}

function readProgress(raw){const value=JSON.parse(raw);return D.practice?.expandTask21Progress?.(value)??value;}
function writeProgress(value){return D.practice?.packTask21Progress?.(value)??value;}
try{let raw=isolated?null:localStorage.getItem(KEY);if(separatePractice)lastSeparateSave=raw;if(raw){let x=readProgress(raw);if(!valid(x))throw Error();state=x;}}catch(e){writable=false;notice('Сохранение недоступно или повреждено. Исходные данные оставлены без изменений. Текущую работу можно скачать.');}
function notice(t){$('#storage').hidden=false;$('#storage').textContent=t;}
if(separatePractice){
 const banner=document.createElement('p');
 banner.className='notice';
 banner.innerHTML='Отдельная тренировка. Прежние решения остаются в курсе. <a href="#report">Результаты тренировки</a> · <a href="../index.html#today">Вернуться к курсу</a>';
 $('#storage').before(banner);
}
function save(){
 if(isolated||!writable)return;
 try{
  if(separatePractice&&localStorage.getItem(KEY)!==lastSeparateSave){
   writable=false;notice('Эту тренировку изменили в другой вкладке. Текущие ответы можно скачать в отчёте.');return;
  }
  const raw=JSON.stringify(writeProgress(state));
  localStorage.setItem(KEY,raw);
  if(separatePractice)lastSeparateSave=raw;
 }catch(e){writable=false;notice('Не удалось сохранить работу в браузере. Скачайте отчёт и резервную копию.');}
}
function newLesson(seed){
 return {seed,stage:0,step:0,help:false,attempted:false,independent:0,guided:0,note:'',draft:'',checks:[]};
}
function lesson(id){
 const prior=state.lessons[id],query=new URLSearchParams(location.search);
 const book=id==='probability'&&!separatePractice&&!query.has('learning')&&!query.has('practice')&&
  window.self===window.top&&(query.get('guide')==='steps'||query.get('book')==='20');
 if(prior){
  if(!book)return prior;
  // Already working on the book pair in the main slot, including pre-update drafts.
  if(!state.page20&&prior.bankVersion===2&&(prior.seed===4||prior.seed===12))return prior;
  // Never replace a previous question, its working or the pupil's own notes.
  if(!state.page20)state.page20={...newLesson(4),bankVersion:2};
  return state.page20;
 }
 const row=state.lessons[id]=newLesson(id==='equations'?10:state.serial++);
 if(id==='practice-graph-match'&&D.graphMatchPractice)row.graphVersion=2;
 if(D.revisedFamily?.(id))row.bankVersion=2;
 if(book)row.seed=4;
 return row;
}
function bookSave(l){
 if(l!==state.page20)return save;
 // The switch to independent practice removes guide=steps. Preserve the slot.
 const url=new URL(location.href);
 if(url.searchParams.get('book')!=='20'){
  url.searchParams.set('book','20');
  history.replaceState(history.state,'',url.href);
 }
 let independent=l.independent,guided=l.guided;
 return ()=>{
  if(l!==state.page20)return;
  const prior=state.lessons.probability;
  prior.independent+=l.independent-independent;
  prior.guided+=l.guided-guided;
  independent=l.independent;guided=l.guided;
  save();
 };
}
function linkPreviousProbability(l){
 if(l!==state.page20)return;
 const url=new URL(location.href);
 url.searchParams.delete('book');url.searchParams.delete('guide');
 const link=document.createElement('a');
 link.href=url.href;
 link.textContent='С. 20 · Вернуться к прежней задаче';
 link.className='back';
 const nav=root.querySelector('.journey-lesson-nav');
 if(nav)nav.append(link);else root.prepend(link);
}
function setHash(s){location.hash=s;}
function feedback(s,bad=false){let f=$('#feedback');if(f){f.innerHTML=M(s);f.className='feedback '+(bad?'bad':'good');}}
function taskKey(t){if(t.progressKey)return t.progressKey;if(t.geometryRebuild===true)return JSON.stringify([t.q,t.model?.diagram||null,(t.choices||[]).map(choice=>choice.label).sort()]);return !t.display&&!t.choices?t.q:JSON.stringify([t.q,t.display||null,(t.labels||[]).slice().sort(),(t.choices||[]).slice().sort()]);}
function seen(t){return !!state.seen[t.q]||!!state.seen[taskKey(t)];}function expose(t){state.seen[taskKey(t)]=true;}
const initialHeader=document.querySelector('header').innerHTML,initialFooter=document.querySelector('footer').innerHTML;
const grade7Subjects={algebra:'Алгебра',geometry:'Геометрия',foundation:'Базовая математика'};
function courseChrome(meta){const grade7=!!meta?.grade7,header=document.querySelector('header'),footer=document.querySelector('footer');header.classList.remove('study-head');if(grade7){header.innerHTML='<strong>MathExam · 7 класс</strong><nav aria-label="Учебная навигация"><a class="btn" href="../../grade7/">Мой курс · 7 класс</a><a class="btn" href="#grade7">Все тренажёры курса</a><a class="btn" href="https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route">Мой кабинет</a><a class="btn" href="#report">Работа в этом браузере</a></nav>';footer.innerHTML='<p>Авторские задания для 7 класса и повторения основ. Для общей истории и сдачи преподавателю открывай задания в своём кабинете. На этой отдельной странице результаты сохраняются только в текущем браузере.</p>';if(meta.geometryRebuild){header.querySelector('nav').insertAdjacentHTML('afterbegin','<a class="btn" href="../../grade7/geometry-rebuild/">Сначала понятно · все темы</a>');}}else if(header.innerHTML!==initialHeader){header.innerHTML=initialHeader;footer.innerHTML=initialFooter;}}
function grade7Map(){courseChrome({grade7:true});document.title='7 класс и основы · MathExam';const subjects=[...Object.entries(grade7Subjects),['pre7','Основы до 7 класса']];root.innerHTML='<p class="eyebrow">МОЖНО ИДТИ В СВОЁМ ТЕМПЕ</p><h1>Алгебра, геометрия и основы</h1><p class="lead">Выбирай любую тему. Посмотри модель, пройди шаги и проверь себя на новом примере.</p><p><a class="btn primary" href="https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route">Заниматься с сохранением в кабинете →</a> <a class="btn" href="../../grade7/">Курс, шпаргалки и видео →</a></p><div class="cards">'+subjects.map(([subject,title])=>'<section class="card"><h2>'+title+'</h2><ul class="trainer-list">'+D.meta.filter(m=>m.grade7&&(subject==='pre7'?m.pre7:!m.pre7&&m.subject===subject)).map(m=>'<li><a href="#lesson='+m.id+'">'+E(m.title)+'</a></li>').join('')+'</ul></section>').join('')+'</div>'; }
const stageLabels=['Понять','Исследовать','Решить по шагам','Самостоятельно','Объяснить'];
// Older personal drafts, exams and shared lessons keep the numbers they opened with.
// Opening and replacing a saved task must agree about the generator needed
// to recover the numbers. Never check a versioned answer against a legacy seed.
function missingPersonalBank(l){
 return (l.unitsVersion!==undefined && (typeof D.unitsMatchPractice!=='function'||l.unitsVersion===2&&D.unitsMatchPractice.version!==2))||
  (l.roundVersion===2 && typeof D.roundPractice!=='function')||
  (l.graphVersion===2 && typeof D.graphMatchPractice!=='function')||
  (l.ratioVersion===2 && typeof D.rightRatioPractice!=='function');
}
function personalTask(id,row){
 if(id==='practice-units-match'&&row.unitsVersion)return D.unitsMatchPractice(row.seed,row.unitsVersion);
 if(id==='practice-graph-match'&&row.graphVersion===2)return D.graphMatchPractice(row.seed);
 if(id==='practice-right-ratio'&&row.ratioVersion===2)return D.rightRatioPractice(row.seed);
 if(id==='round'&&row.roundVersion===2)return D.roundPractice(row.seed);
 return savedTask(id,row.seed,row);
}
function savedTask(id,seed,owner){
 return D.replayTask?D.replayTask(id,seed,owner.bankVersion):D.task(id,seed);
}
// Both banks have three forms, but arrange them differently in their 360 seeds.
// A stride coprime with 360 visits each seed once. Prefer an unseen question,
// then the next form, then a different numerical answer. A finite bank can run out.
function nextSchoolSeed(id,seed){
 const prior=D.task(id,seed),mode=prior.params.mode;
 let best=seed,score=-1;
 for(let i=1;i<360;i++){
  const next=(seed+137*i)%360,task=D.task(id,next);
  const rank=(seen(task)?0:4)+(task.params.mode===(mode+1)%3?2:task.params.mode!==mode?1:0);
  const value=2*rank+(D.correct(task,prior.a)?0:1);
  if(value>score){best=next;score=value;}
  if(score===13)break;
 }
 return best;
}
// Prefer a new shape, then a different answer. If nothing is unseen, use
// the ordinary replay notice and never count a familiar task as independent.
function nextRatioSeed(previous,start){
 const count=D.rightRatioPractice.count, p=previous.params;
 let best=start, score=-1;
 for(let i=0;i<count;i++){
  const seed=(start+i)%count, candidate=D.rightRatioPractice(seed), q=candidate.params;
  if(taskKey(candidate)===taskKey(previous))continue;
  const changed=Math.min(p.a,p.b)*q.c!==Math.min(q.a,q.b)*p.c;
  const rank=(seen(candidate)?0:4)+(changed?2:0)+(candidate.answer!==previous.answer?1:0);
  if(rank>score){best=seed;score=rank;}
  if(score===7)break;
 }
 return best;
}
function fresh(id,stage=3){
 const l=lesson(id),meta=D.meta.find(m=>m.id===id),ege=meta&&!meta.grade7&&!meta.pre7,previous=ege?personalTask(id,l):null;
 const takeSeed=()=>{if(!ege)return state.serial++;const seed=state.serial;state.serial=seed>=1e9?11:seed+1;return seed;};
 if(id==='practice-units-match'&&typeof D.unitsMatchPractice==='function')l.unitsVersion=D.unitsMatchPractice.version===2?2:1;
 if(id==='round'&&typeof D.roundPractice==='function')l.roundVersion=2;
 if(id==='practice-graph-match'&&D.graphMatchPractice)l.graphVersion=2;
 if(D.revisedFamily?.(id))l.bankVersion=2;
 const previousSchoolSeed=l.seed;
 l.seed=takeSeed();
 // A first unaided transfer from the book should keep the ratio model,
 // with new numbers. The usual seen check still applies.
 if(id==='probability'&&previous?.params?.ratio===4&&!previous.params.major)l.seed=12;
 if((D.grade7Foundations?.has(id)||D.grade7Algebra?.has(id))&&stage===3){
  l.seed=nextSchoolSeed(id,previousSchoolSeed);
 }
 if(id==='practice-right-ratio'&&typeof D.rightRatioPractice==='function'){
  l.ratioVersion=2;
  l.seed=nextRatioSeed(previous,l.seed);
 }else if((id==='practice-logic-all'||id==='practice-logic-order')&&D.nextLogicSeed){
  l.seed=D.nextLogicSeed(previous,l.seed,seen);
 }else if(ege){
  const limit=D.equationPractice?.has(id)?D.equationPractice.count:256;
  let candidate=personalTask(id,l);
  for(let n=1;n<limit&&(seen(candidate)||taskKey(candidate)===taskKey(previous));n++){
   l.seed=takeSeed();
   candidate=personalTask(id,l);
  }
  // Finite banks may only offer the same condition. A changed seed alone is not a new task.
  if(taskKey(candidate)===taskKey(previous))expose(candidate);
 }
 if(ege)delete l.taskFirst; // A fresh attempt resets its UI even when the bounded serial reuses the same seed.
 l.stage=stage;l.step=0;l.help=false;l.attempted=false;l.draft='';l.done=false;save();render();
}
const positionNames=['Покупки и округление','Величины и единицы','Таблицы и диаграммы','Вычисления по формулам','Вероятность','Выбор по условиям','Графики и изменение','Логические выводы','Геометрия на сетке','Практическая геометрия','Объёмы и поверхности','Планиметрия','Стереометрия','Числа и дроби','Проценты и отношения','Выражения и функции','Уравнения','Числа, неравенства и ось','Цифры и делимость','Текстовые задачи','Рассуждения и целые числа'];
function map(){
 root.innerHTML='<p class="eyebrow">Тренажёры базового ЕГЭ</p><h1>21 позиция.<br>Начни с нужного навыка.</h1><p class="lead">В каждой теме — смысл, модель, решение по шагам и новый вариант для самостоятельной работы. Открой позицию, чтобы выбрать конкретный тип задачи.</p><div class="actions"><a class="btn primary" href="../reference/index.html">Справочник с тренажёрами</a><a class="btn" href="#foundation">Дроби → проценты → пропорции</a><a class="btn" href="#diagnostic">Определить пробелы</a><a class="btn" href="#exam">Пробная работа · 21 задание</a><a class="btn" href="../work-rate/index.html">Землекопы</a></div><label>Найти тему <input id="search" type="search" placeholder="Например: скидка, логарифм, трапеция"></label><p class="muted">'+D.meta.filter(m=>!m.grade7).length+' тематических тренажёра. Это авторские семейства задач, а не полный открытый банк ФИПИ.</p><div id="cards" class="cards"></div>';
 const cards=q=>{$('#cards').innerHTML=positionNames.map((name,i)=>{const items=D.meta.filter(m=>m.pos===i+1&&(!q||(m.title+' '+m.idea+' '+m.pos).toLowerCase().includes(q.toLowerCase())));if(!items.length)return '';return `<section class="card"><span class="badge">Задание ${i+1}</span><h2>${name}</h2><details ${q?'open':''}><summary>${items.length} типов задач — выбрать</summary><ul class="trainer-list">${items.map(m=>{const l=state.lessons[m.id];return `<li><a href="#lesson=${m.id}">${E(m.title)}</a>${l?`<small>Самостоятельно: ${l.independent||0}; разборов: ${l.guided||0}</small>`:''}</li>`;}).join('')}</ul></details></section>`;}).join('')||'<p>Ничего не найдено. Попробуй «дроби», «площадь» или номер задания.</p>';};cards('');$('#search').oninput=e=>cards(e.target.value);
}
function foundation(){
 const args=new URLSearchParams(location.search);
 const primer=window.self===window.top&&/^https?:$/.test(location.protocol)&&
  !['board','learning','embed','embedded','room','groupLesson','practice','exam'].some(k=>args.has(k))&&args.get('mode')!=='exam'
  ?'<p><a class="btn" href="/trainers/prosto-procenty-6.html?from=ege-path">Просто проценты с нуля</a></p>':'';
 root.innerHTML='<a href="#map">← Все тренажёры</a><p class="eyebrow">Общий маршрут для школьной математики и ЕГЭ</p><h1>Дроби. Проценты. Пропорции.</h1><p class="lead">Начни с первого непонятного шага. Если умеешь решать без подсказок, переходи дальше. Завершение разбора — подготовка, самостоятельное новое решение — отдельный результат.</p><ol class="foundation-route">'+D.practice.foundation.map(id=>{let m=D.meta.find(x=>x.id===id),l=state.lessons[id];return `<li><h2><a href="#lesson=${id}">${E(m.title)}</a></h2><p>${E(m.idea)}</p>${id==='practice-fraction-percent'?primer:''}<span>${l?`Самостоятельно: ${l.independent||0}. Разборов: ${l.guided||0}.`:'Ещё не открывали.'}</span></li>`;}).join('')+'</ol><div class="actions"><a class="btn" href="../algebra/index.html#base">Базовые действия</a><a class="btn" href="../percent/index.html">Лаборатория процентов</a><a class="btn primary" href="#report">Мои результаты</a></div>';
}
function support(t,omitVisual=false){return window.PathPracticeView?PathPracticeView.markup(t,omitVisual):'';}
function equationPracticeLinks(id){if(id!=='equations'&&!D.equationPractice?.has(id))return '';return `<section class="panel equation-practice-menu"><h2>Потренироваться на похожих уравнениях</h2><p>Четыре набора по 240 разных условий. Выбери один тип: новые варианты останутся линейными уравнениями этого типа.</p><div class="actions">${D.equationPractice.families.map(m=>`<a class="btn ${id===m.id?'primary':''}" href="#lesson=${m.id}" ${id===m.id?'aria-current="page"':''}>${E(m.title)}</a>`).join('')}</div>${D.equationPractice.has(id)?'<p>Кнопки «Ещё по шагам» и «Ещё задача этого типа» дают новое условие выбранного типа. После 240 показанных условий начнутся повторы; они не добавляют новых самостоятельных успехов.</p>':''}</section>`;}
function fractionPracticeLink(id){return ['fractions','practice-fraction-expression'].includes(id)?'<section class="panel fraction-extra-practice"><h2>Ещё выражения с дробями</h2><p>Скобки и порядок действий: решай новые примеры по одному шагу.</p><a class="btn" href="https://mathexam.space/school/index.html?course=vilenkin6#lesson/v6f-fraction-order" target="_blank" rel="noopener">Открыть тренировку →</a><p>Она откроется в другой вкладке. Эта работа останется здесь.</p></section>':'';}
function keepSeparateLessonLinks(){
 // Course maps use absolute public URLs. A lesson-to-lesson move in this practice
 // must keep this document and its storage scope, including when opened in a new tab.
 for(const link of root.querySelectorAll('a[href^="/ege-baza/path/index.html#lesson="]')){
  link.setAttribute('href',link.hash);
 }
}
// An old task-first.js still appends its fixed sketch after the measured one.
function keepMeasuredDrawing(id){
 if(!['grid','practical','quadrilateral'].includes(id))return;
 const next=root.querySelector('.task-first-problem>.task-support>.task-support>svg[data-plan]')?.parentElement.nextElementSibling;
 if(next?.matches('svg.task-figure')){
  if(next.nextElementSibling?.matches('p.muted'))next.nextElementSibling.remove();
  next.remove();
 }
}
function showLesson(id){const meta=D.meta.find(m=>m.id===id);if(!meta)return map();courseChrome(meta);const l=lesson(id);
 if(missingPersonalBank(l)){
  root.innerHTML='<p>Чтобы открыть сохранённый пример с теми же числами, обнови страницу.</p><a href="#map">Все задания</a>';
  return;
 }
 const t=personalTask(id,l),guide=PathPracticeView.study?.(t);if(l.step>t.steps.length)l.step=0;document.title=meta.title+(meta.grade7?' · 7 класс':' · ЕГЭ база');if(!meta.grade7&&!meta.pre7&&window.PathTaskFirst){PathTaskFirst.mount(root,{meta,task:t,lesson:l,save:bookSave(l),seen,expose,fresh,setHash,equationPracticeLinks,fractionPracticeLink,learningCycle:true,journey:window.EgeBazaExamMap?{line:EgeBazaExamMap.forLesson(id),next:EgeBazaExamMap.nextLesson(id)}:window.EgeBazaJourney?{line:EgeBazaJourney.lineForLesson(id),next:EgeBazaJourney.nextLesson(id)}:null});keepMeasuredDrawing(id);linkPreviousProbability(l);if(separatePractice)keepSeparateLessonLinks();return;}if(PathPracticeView.photoProof?.supports(t)){showPhotoProof(id,t,l);return;}const source=meta.grade7?'<p class="source">Авторская практика для 7 класса: свои условия, пошаговый разбор и новые варианты. <a href="../../grade7/">Вернуться к курсу</a>.</p>':`<p class="source">Связь: базовый ЕГЭ, позиция ${meta.pos}. Задача авторская. <a href="../sources/index.html#p${meta.pos}">Что сверено с ФИПИ</a>.</p>`;
root.innerHTML=`<a href="${meta.grade7?'#grade7':'#map'}">← Все темы</a><p class="eyebrow">${meta.pre7?'Основы до 7 класса':meta.grade7?'7 класс · '+grade7Subjects[meta.subject]:'Задание '+meta.pos}</p><h1>${E(meta.title)}</h1><label>${meta.grade7?'Тема для тренировки':'Тип задачи в этой позиции'} <select id="typeSelect">${D.meta.filter(m=>meta.grade7?m.grade7&&!!m.pre7===!!meta.pre7&&m.subject===meta.subject:m.pos===meta.pos).map(m=>`<option value="${m.id}" ${m.id===id?'selected':''}>${E(m.title)}</option>`).join('')}</select></label><nav class="stage-nav" aria-label="Шаги урока">${(meta.geometryRebuild?['Главная идея','Мастерская','По шагам','Мой ответ','Объясняю']:stageLabels).map((s,i)=>`<button data-stage="${i}" ${i===l.stage?'aria-current="step"':''}>${i+1}. ${s}</button>`).join('')}</nav>${meta.geometryRebuild&&[2,3].includes(l.stage)?'<aside class="geometry-entry" aria-label="Как пройти задание"><strong>Одна задача — маленькая миссия</strong><p>Впервые здесь? Найди элементы на рисунке и собери рассуждение. Ошибки можно исправлять, подсказки — брать без штрафа.</p><button type="button" class="primary" data-geometry-explore>Сначала в мастерскую</button></aside>':''}<div id="lesson"></div>${equationPracticeLinks(id)}${fractionPracticeLink(id)}${id==='motion'?'<p class="callout">Ещё один вид текстовых задач: <a href="../work-rate/index.html">землекопы и совместная работа без уравнений</a>.</p>':''}${source}`;
if(guide){
 const head=document.querySelector('header'),nav=head.querySelector('nav');
 head.classList.add('study-head');
 const menu=document.createElement('details');
 menu.innerHTML='<summary>Меню</summary>';menu.append(nav);head.append(menu);
 const select=$('#typeSelect').closest('label'),options=document.createElement('details');
 options.className='study-themes';options.innerHTML='<summary>Сменить тему</summary>';select.before(options);options.append(select);
 const steps=root.querySelector('.stage-nav');
 steps.classList.add('study-stages');
 const active=steps.querySelector('[aria-current]');
 if(active)steps.scrollLeft=active.offsetLeft-steps.offsetLeft-8;
}
$('#typeSelect').onchange=e=>setHash('lesson='+e.target.value);root.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{let n=+b.dataset.stage;if(n===3&&l.stage!==3){fresh(id,3);return;}if(guide&&l.stage===3&&n!==3){l.draft='';l.step=0;}l.stage=n;if(n<3){l.help=true;expose(t);}save();render();});let box=$('#lesson');
if(meta.geometryRebuild&&$('[data-geometry-explore]'))$('[data-geometry-explore]').onclick=()=>{l.stage=1;l.help=true;save();render();};
if(l.stage===0){expose(t);
 if(guide){
  box.innerHTML=`<section class="panel"><p class="task">${M(t.q)}</p>${support(t)}${PathPracticeView.entry(t,guide)}<button id="next" class="primary">Исследовать модель →</button><details><summary>Вспомнить правило</summary><p>${M(meta.idea)}</p></details></section>`;
  PathPracticeView.bindEntry(box,guide);
 }else box.innerHTML=`<section class="panel"><h2>Главная идея</h2><p class="lead">${M(meta.idea)}</p><div class="callout"><b>Перед вычислением спроси себя</b><p>${(id==='equations'||D.equationPractice?.has(id))?'Что именно я переношу: слагаемое или множитель? Почему равенство останется верным?':'Что дано, что неизвестно и какая связь между ними? Какие единицы нужны в ответе?'}</p></div><p class="task">${M(t.q)}</p>${support(t)}<button class="primary" id="next">Исследовать модель →</button></section>`;$('#next').onclick=()=>{l.stage=1;save();render();};}
if(l.stage===1){expose(t);l.help=true;box.innerHTML=`<section class="panel"><p class="task">${M(t.q)}</p>${support(t,['polygon-build','pre7-lab','grade7-construction'].includes(t.model.kind))}${t.model.expansion?`<p class="callout">${M(t.model.expansion)}</p>`:''}<div id="model"></div><button id="next" class="primary">Перейти к решению →</button></section>`;PathModels.mount($('#model'),t);$('#next').onclick=()=>{l.stage=2;save();render();};}
if(l.stage===2){expose(t);let lastError=null;box.innerHTML=`<section class="panel"><p class="task">${M(t.q)}</p>${support(t)}${guide&&l.step>1?`<details class="study-past"><summary>Верные шаги · ${l.step}</summary>`:''}<ol class="steps">${t.steps.slice(0,l.step).map(s=>`<li>${M(s.q)} <b>${M(s.a===undefined?'Условия выполнены':PathPracticeView.answerText(s))}</b><br>${M(s.why)}</li>`).join('')}</ol>${guide&&l.step>1?'</details>':''}${l.step<t.steps.length?`<div class="callout"><b>Шаг ${l.step+1}/${t.steps.length}</b><p>${M(t.steps[l.step].q)}</p></div>${answerForm(t.steps[l.step],l.seed)}<button id="hint">${guide?'Подсказка к шагу':'Подсказать смысл шага'}</button><div id="hintText"></div>`:'<h2>Разбор завершён</h2><p>Теперь реши новый вариант, выбрав способ самостоятельно.</p><button id="new" class="primary">Новый самостоятельный вариант</button>'}${(id==='equations'||D.equationPractice?.has(id))?'<button id="moreGuided">Ещё по шагам: похожее уравнение</button>':''}<p id="feedback" class="feedback" role="status"></p><details id="gap"><summary>Мешает пробел в основе?</summary><p>Откройте нужный навык; эта вкладка сохраняет текущий шаг. После тренировки вернитесь сюда.</p><a class="btn" href="#foundation">Маршрут: дроби, проценты, пропорции</a><a class="btn" target="_blank" rel="noopener" href="../algebra/index.html">Знаки, дроби и действия</a> <a class="btn" target="_blank" rel="noopener" href="../percent/index.html">Проценты и пропорции</a></details></section>`;if($('#answerForm')){$('#answer').value=l.draft||'';PathPracticeView.bindChoices(root,value=>{l.draft=value;save();});$('#answer').oninput=e=>{l.draft=e.target.value.slice(0,10000);save();};$('#answerForm').onsubmit=e=>{e.preventDefault();let s=t.steps[l.step];if(!$('#answer').value.trim())return feedback(s.choices?'Сначала выбери вариант.':'Сначала введи ответ.',true);if(D.correct(s,$('#answer').value)){l.step++;l.draft='';if(l.step===t.steps.length)l.guided=(l.guided||0)+1;save();render();$('#answer')?.focus();}else if(guide){
 const v=$('#answer').value,reason=PathPracticeView.diagnosis(t,l.step,v);
 if(lastError===reason){
  $('#hintText').innerHTML=PathPracticeView.guidedHint(t,l.step);
  $('#hintText details').open=true;
 }else $('#hintText').textContent='';
 lastError=reason;l.help=true;save();feedback(reason,true);
 ($('#hintText details')?$('#hintText'):$('#feedback')).scrollIntoView?.({block:'nearest'});
 }else{l.help=true;save();feedback(PathPracticeView.wrongFeedback(s,$('#answer').value,PathPracticeView.stepQuestion?.(t,l.step)||s.q),true);EgeRemediation.show({id,meta,task:t,stepIndex:l.step,value:$('#answer').value,expected:s.a});}};$('#hint').onclick=()=>{l.help=true;$('#hintText').innerHTML=PathPracticeView.guidedHint?.(t,l.step)||M(t.steps[l.step].why);if(guide)$('#hintText').scrollIntoView?.({block:'nearest'});save();};}else $('#new').onclick=()=>fresh(id);if(guide&&l.step>0&&l.step<t.steps.length){
 const back=document.createElement('button');back.type='button';back.id='previousStep';back.textContent='Назад на шаг';
 back.onclick=()=>{l.step--;l.draft='';l.help=true;save();render();};$('#hint').after(back);
}if($('#moreGuided'))$('#moreGuided').onclick=()=>{const target=id==='equations'?'equations-linear':id;if(target!==id)setHash('lesson='+target);fresh(target,2);};$('#gap').ontoggle=()=>{if($('#gap').open){l.help=true;save();}};}
if(l.stage===3){box.innerHTML=`<section class="panel"><span class="badge">${t.geometryRebuild ? (id.startsWith('grade7-r-photo-proof-') ? 'Мой ответ по рисунку' : 'Мой ответ') : 'Новый вариант · без открытого разбора'}</span><p class="task">${M(t.q)}</p>${support(t)}${answerForm(t)}<p id="feedback" class="feedback" role="status"></p><div class="actions"><button id="explain">Разобрать этот вариант</button><button id="new">Другие числа</button><button id="next">Объяснить своими словами →</button></div><p class="muted">Засчитывается первая верная попытка без подсказки на ранее не показанном условии. Повтор и исправление полезны, но отмечаются отдельно.</p></section>`;$('#answer').value=l.draft||'';PathPracticeView.bindChoices(root,value=>{l.draft=value;save();});$('#answer').oninput=e=>{l.draft=e.target.value.slice(0,10000);save();};$('#answerForm').onsubmit=e=>{e.preventDefault();const v=$('#answer').value;if(!v.trim())return feedback('Сначала введи ответ.',true);if(guide&&!D.rationalParts(v))return feedback('Запиши число или дробь с ненулевым знаменателем. Это ещё не попытка решения.',true);if(l.done)return feedback('Этот вариант уже проверен. Возьми другие числа.');const ok=D.correct(t,v),clean=!l.attempted&&!l.help&&!seen(t);
 const key='base:'+id+':'+l.seed;
 const method=window.MathExamBridge?.mark(key,ok?'correct':guide||window.MathExamBridge?.enabled()&&!l.help?'neutral':'help',{assisted:l.help,corrected:l.attempted,proof:[19,21].includes(meta.pos)});
 l.attempted=true;expose(t);if(ok){EgeRemediation.clear();l.done=true;if(clean)l.independent=(l.independent||0)+1;l.checks=(l.checks||[]).concat({seed:l.seed,correct:true,independent:clean}).slice(-100);feedback(clean?'Верно с первой попытки на новом варианте.':method?.method==='self_fixed'?'Верно. Ты исправил ответ самостоятельно.':'Верно после помощи, повторного показа или исправления.');}else if(guide){
  feedback('Пока не совпало. Можно исправить ответ самостоятельно или перейти к разбору этого примера.',true);
 }else if(window.MathExamBridge?.enabled()&&!l.help){feedback('Пока неверно. Можно исправить ответ самостоятельно.',true);
 }else{l.help=true;feedback(PathPracticeView.wrongFeedback(t,v,'Пока неверно. Проверь знак, единицы и то, что спрашивается. Можно разобрать этот вариант по шагам.'),true);EgeRemediation.show({id,meta,task:t,value:v,expected:t.answer,openSteps:()=>$('#explain').click()});}save();};$('#explain').onclick=()=>{window.MathExamBridge?.mark('base:'+id+':'+l.seed,'help');if(guide){l.draft='';l.step=0;}l.help=true;l.stage=2;expose(t);save();render();};$('#new').onclick=()=>fresh(id);$('#next').onclick=()=>{if(guide){l.draft='';l.step=0;}l.stage=4;save();render();};}
if(l.stage===4){box.innerHTML=`<section class="panel"><h2>Объясни ход мысли</h2><p>${guide?M(guide.question+' Объясни свой выбор и проверь его на другом примере.'):'Какую связь ты использовал? Почему действие допустимо? Как можно проверить ответ другим способом?'}</p><textarea id="note" placeholder="Я выбрал(а)… потому что… Проверил(а)…">${E(l.note||'')}</textarea><p class="muted">Текст сохранится для обсуждения с преподавателем. Автоматическая проверка не оценивает качество объяснения.</p><div class="actions"><a class="btn" href="#report">Мой отчёт</a>${guide?'<button id="study-repeat">Повторить на других числах</button>':''}${nextLesson(id)?`<a class="btn primary" href="#lesson=${nextLesson(id)}">Следующая тема →</a>`:`<a class="btn primary" href="../../grade7/geometry-rebuild/">Конец списка · выбрать, что повторить</a>`}</div></section>`;if(guide&&$('#study-repeat'))$('#study-repeat').onclick=()=>fresh(id,3);$('#note').oninput=e=>{l.note=e.target.value.slice(0,10000);save();};}if(id.startsWith('grade7-r-photo-proof-')){if($('#new'))$('#new').textContent='Повторить этот рисунок';const note=document.createElement('p');note.className='muted';note.textContent='Этот рисунок повторяется. Для нового условия выбери похожий урок в маршруте; полноту доказательства проверит преподаватель.';box.append(note);if(l.stage===2&&l.step===t.steps.length)box.querySelector('h2 + p').textContent='Теперь объясни доказательство своими словами.';}save();}
function showPhotoProof(id,t,l){
 const P=PathPracticeView.photoProof,data=P.lesson(t);
 document.querySelector('header').innerHTML='<strong>MathExam · Геометрия</strong><nav aria-label="Учебная навигация"><a class="btn" href="../../grade7/geometry-rebuild/">Все темы</a></nav>';
 root.innerHTML=P.markup(t,l);
 const go=stage=>{l.stage=stage;if(stage===2){l.help=true;expose(t);}save();render();};
 P.bind(root,t,l,{
  start:()=>go(2),write:()=>go(4),noteLimit:10000,
  select(value){l.draft=value;save();},
  check(answer){
   if(l.stage!==2||l.step>=6)return;
   if(!answer.trim())return feedback('Сначала выбери ответ.',true);
   const step=l.step;l.draft=answer;l.help=true;l.attempted=true;expose(t);
   if(D.correct(t.steps[step],answer)){
    l.step++;l.draft='';l.done=l.step===6;if(l.done)l.guided++;
    save();render();feedback(data.reasons[step]);$('#photo-question')?.focus({preventScroll:true});
   }else{save();feedback(data.wrong[step],true);}
  },
  hint(){l.help=true;$('#hintText').innerHTML=PathPracticeView.guidedHint?.(t,l.step,data.hints[l.step])||M(data.hints[l.step]);save();},
  note(value){l.note=value;save();}
 });
 save();
}
function nextLesson(id){const list=D.practice.foundation;if(list.includes(id)&&list.indexOf(id)<list.length-1)return list[list.indexOf(id)+1];const rebuild=D.meta.find(m=>m.id===id)?.geometryRebuild===true,photo=id.startsWith('grade7-r-photo-proof-');if(photo){const photos=['grade7-r-photo-proof-1','grade7-r-photo-proof-3','grade7-r-photo-proof-2'];return photos[photos.indexOf(id)+1]||null;}const course=D.meta.filter(m=>(m.geometryRebuild===true)===rebuild&&!m.id.startsWith('grade7-r-photo-proof-'));if(rebuild)course.sort((a,b)=>a.section-b.section);const next=course.findIndex(m=>m.id===id)+1;return rebuild?(course[next]?.id||null):course[next%course.length].id;}
function answerForm(t,seed=t?.seed){return PathPracticeView.answerForm(t,10000,seed);}
function examPool(pos){return PathExamPool.select(D.meta,pos);}
function startRun(kind){if(state.active&&state.active.kind!==kind){root.innerHTML='<h1>Есть незавершённая проверка</h1><p>Сначала завершите её или сохраните как прерванную.</p><button id="resume">Продолжить</button> <button id="finish">Завершить с текущими ответами</button>';$('#resume').onclick=()=>setHash(state.active.kind);$('#finish').onclick=()=>finishRun(true);return;}if(!state.active){root.innerHTML=`<h1>${kind==='exam'?'Пробная работа':'Найдём точку старта'}</h1><p>21 авторская задача, по одной на позицию. Можно пропускать. Ответы и разбор появятся после завершения. Эта выборка не охватывает все подтипы экзамена.</p><p>${kind==='exam'?'Ориентир — 180 минут. Часы не отправляют работу автоматически.':'Время не ограничено. Диагностика нужна для выбора темы, а не для отметки.'}</p><button id="start" class="primary">Начать</button>`;$('#start').onclick=()=>{state.active={kind,bankVersion:2,seed:state.serial++,ids:Array.from({length:21},(_,i)=>examPool(i+1)[state.serial%examPool(i+1).length].id),i:0,answers:[],start:Date.now(),assisted:false};save();render();};return;}const r=state.active;if(r.i>=21)return finishRun(false);let id=r.ids[r.i],t=savedTask(id,r.seed+r.i,r);root.innerHTML=`<p class="eyebrow">${r.kind==='exam'?'Пробная работа':'Диагностика'} · ${r.i+1}/21</p><div class="meter"><span style="width:${r.i/21*100}%"></span></div><section class="panel"><p class="task">${M(t.q)}</p>${support(t)}${answerForm(t)}<p id="feedback" role="status"></p><div class="actions"><button id="skip">Пока не знаю</button><button id="finish">Завершить сейчас</button></div><p class="muted">Прошло ${Math.floor((Date.now()-r.start)/60000)} мин. Открытие обучения во время проверки будет отмечено как помощь.</p></section>`;$('#answer').value=r.draft||'';$('#answer').oninput=e=>{r.draft=e.target.value.slice(0,10000);save();};const next=skip=>{let v=skip?'':$('#answer').value;if(!skip&&!v.trim())return feedback('Введите ответ или выберите «Пока не знаю».',true);r.answers.push({id,seed:r.seed+r.i,value:v,correct:!skip&&D.correct(t,v),previouslySeen:seen(t)});expose(t);r.draft='';r.i++;save();render();};$('#answerForm').onsubmit=e=>{e.preventDefault();next(false);};$('#skip').onclick=()=>next(true);$('#finish').onclick=()=>finishRun(true);}
function finishRun(interrupted){let r=state.active;if(!r)return;while(r.answers.length<21){let i=r.answers.length;r.answers.push({id:r.ids[i],seed:r.seed+i,value:'',correct:false,skipped:true});}r.finished=Date.now();r.interrupted=interrupted;state.runs.push(r);state.runs=state.runs.slice(-200);state.active=null;save();setHash('report');}
// Revisiting the exact task is a correction, not another independent point.
function reviewHint(t,raw){
 const value=String(raw??'').trim();
 if(t.answerKind==='match'){
  const i=[...String(t.answer)].findIndex((digit,index)=>value[index]!==digit);
  if(i>=0)return 'Проверь пару №'+(i+1)+'. '+t.steps[i].why;
  return 'Введи ровно четыре цифры без пробелов, в порядке букв.';
 }
 if(t.id==='practice-grid-cut'){
  const {w,h,a,b}=t.params;
  if(D.parse(value)===w*h)return 'Ты посчитал весь прямоугольник. Какие клетки в него входят, но не закрашены?';
  if(D.parse(value)===a*b)return 'Это площадь выреза. Из какой площади её нужно вычесть?';
  return 'Дострой фигуру до прямоугольника. Отдельно посчитай строки и столбцы в вырезе.';
 }
 return window.PathTaskHints?.hint(t,0)||t.steps[0].q;
}
function reviewTask(number){
 const run=state.runs.at(-1),row=run?.answers[number-1];
 if(!row||row.skipped||row.correct||row.corrected||state.active)return report();
 const t=savedTask(row.id,row.seed,run);
 const lessonLink='<a class="btn" href="#lesson='+row.id+'">Перейти к теме</a>';
 root.innerHTML=`<a href="#report">← К результатам</a><h1>Исправление · №${number}</h1>
 <section class="panel"><p class="task">${M(t.q)}</p>${support(t)}
 <p>Твой ответ в работе — ${E(row.value||'пропуск')}.</p>
 <p class="callout" id="retryHint">${M(reviewHint(t,row.value))}</p>
 ${answerForm(t)}<p id="feedback" aria-live="polite"></p>
 <details><summary>Разобрать по шагам</summary><ol>${t.steps.map(s=>`<li>${M(s.q)} ${M(s.why)} ${s.answerKind==='solutions'?'':M(D.answerText(s))}</li>`).join('')}</ol></details>
 <p class="muted">Исправление не меняет исходный результат работы.</p>${lessonLink}</section>`;
 if(PathPracticeView.answerChoices(t))PathPracticeView.bindChoices(root,()=>{});
 $('#answerForm').onsubmit=e=>{
  e.preventDefault();
  const input=$('#answer').value;
  if(!input.trim())return feedback('Сначала введи ответ.',true);
  if(!D.correct(t,input))return feedback(reviewHint(t,input),true);
  row.corrected=true;expose(t);save();
  $('#answerForm').hidden=true;$('#retryHint').hidden=true;
  feedback('Верно. Ошибка исправлена. Теперь попробуй другое условие по этой теме.');
 };
}
function checkReport(run){
 if(!run)return '';
 const diagnostic=run.kind==='diagnostic';
 // Older saves use skipped:true only for slots filled in when finishing early.
 // A deliberate «Пока не знаю» was recorded as an empty submitted answer.
 const checked=diagnostic?run.answers.filter(answer=>!answer.skipped):run.answers;
 const unchecked=run.ids.length-checked.length;
 const correct=checked.filter(answer=>answer.correct).length;
 const difficulty=checked.find(answer=>!answer.correct&&!answer.skipped&&!answer.corrected);
 const topic=answer=>D.meta.find(m=>m.id===answer.id).title;
 const next=difficulty?`<div class="callout"><b>Следующий шаг</b><p>Начни с темы «${E(topic(difficulty))}».</p><button class="primary" id="reviewOriginal" type="button" data-number="${run.answers.indexOf(difficulty)+1}">Исправить в том же условии</button> <a class="btn" href="#lesson=${difficulty.id}">Разобраться в первой трудности</a></div>`:
  checked.some(answer=>!answer.correct&&!answer.skipped)?'<p>Ошибки проверенной части разобраны. Исходная оценка сохранена.</p>':
  !diagnostic&&run.answers.some(answer=>answer.skipped)?'<p>Работа прервана. Пропущенные задания остались без ответа.</p>':
  unchecked?`<p>${checked.length?'В проверенных заданиях все ответы верны.':'Диагностика завершилась до первого ответа.'}</p><a class="btn" href="#diagnostic">Начать диагностику</a>`:'<p>Эта выборка решена. Попробуй новые варианты и вернись к темам через день.</p>';
 const review=run.answers.map((answer,index)=>{
  const title=E(topic(answer));
  if(diagnostic&&answer.skipped)return `<li><b>Не проверено · ${title}</b></li>`;
  const task=savedTask(answer.id,answer.seed,run),last=task.steps.at(-1);
  const status=answer.correct?'Верно':diagnostic?(answer.value?'Ошибка':'Пока не знаю'):'Повторить';
  const solution=task.rule||task.answerKind==='solutions'?'Возможны разные ответы; проверяются все условия.':'Ответ: '+M(D.answerText(task))+'.';
  return `<li><b>${status} · ${title}</b><p>${M(task.q)}</p>${support(task)}
   <p>Ваш ответ: ${M(answer.value||'пропуск')}. ${solution} ${task.answerKind==='match'?task.steps.map((s,i)=>'Пара №'+(i+1)+'. '+M(s.why)).join(' '):M(last.why)}</p>
   ${answer.correct||answer.skipped?'':answer.corrected?'Исправлено после работы. ':`<a href="#review=${index+1}">Исправить здесь</a> · `}<a href="#lesson=${answer.id}">Урок</a></li>`;
 }).join('');
 return `<section class="panel"><h2>Последняя ${diagnostic?'диагностика':'пробная работа'}${unchecked?'':': '+correct+'/'+run.ids.length}</h2>${unchecked?`<p>Верно ${correct} из ${checked.length} проверенных. Ещё не проверено: ${unchecked} из ${run.ids.length}.</p>`:''}<p>${run.interrupted?'Завершена досрочно. ':''}${run.assisted?'С обращением к обучению. ':''}${run.answers.some(answer=>answer.previouslySeen)?'Часть условий была показана раньше.':''}</p>${next}<details><summary>Ответы и объяснения</summary><ol>${review}</ol></details></section>`;
}
function report(){root.innerHTML=`<h1>Что уже получается</h1><p>Подсказки, исправления и ранее показанные условия учитываются отдельно. Отчёт не означает полного освоения позиции экзамена.</p>${checkReport(state.runs.at(-1))}<div class="scroll"><table><thead><tr><th>Тема</th><th>Разборов</th><th>Новых самостоятельных</th></tr></thead><tbody>${D.meta.map(m=>{let l=state.lessons[m.id]||{};return `<tr><td><a href="#lesson=${m.id}">${m.grade7?'7 класс':m.pos+'.'} ${E(m.title)}</a></td><td>${l.guided||0}</td><td>${l.independent||0}</td></tr>`;}).join('')}</tbody></table></div><div class="actions"><button id="export">Скачать работу и резервную копию</button><label>Восстановить свою копию <input type="file" id="import" accept="application/json"></label></div><p id="feedback" role="status"></p><p class="muted">Восстановление заменяет только данные этого нового маршрута. Старые модули, тренажёры и их ключи не затрагиваются.</p>`;const review=$('#reviewOriginal');
 if(review)review.onclick=()=>setHash('review='+review.dataset.number);
 $('#export').onclick=()=>download(state);$('#import').onchange=async e=>{try{let f=e.target.files[0];if(!f||f.size>2000000)throw Error();let x=readProgress(await f.text());if(!valid(x))throw Error();download(state,'before-import.json');state=x;writable=true;save();report();feedback('Копия восстановлена; предыдущая работа выгружена отдельным файлом.');}catch(e){feedback('Файл не подходит. Текущая работа не изменена.',true);}};}
function download(x,name='EGE_baza_work.json'){let u=URL.createObjectURL(new Blob([JSON.stringify(writeProgress(x),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function openSeparateLesson(hash){
 const params=new URLSearchParams(hash),id=params.get('practice');
 if(!separatePractice||!D.meta.some(meta=>meta.id===id&&!meta.grade7&&!meta.pre7))return map();
 const row=state.lessons[id];
 const previous=params.get('previous'),missingBank=row&&missingPersonalBank(row);
 if(!missingBank&&previous!==null&&/^\d{1,10}$/.test(previous)&&integer(Number(previous))){
  expose(D.task(id,Number(previous)));
  if(id==='practice-right-ratio'&&typeof D.rightRatioPractice==='function')expose(D.rightRatioPractice(Number(previous)));
  if(id==='round'&&D.roundPractice)expose(D.roundPractice(Number(previous)));
  if(id==='practice-graph-match'&&D.graphMatchPractice)expose(D.graphMatchPractice(Number(previous)));
 }
 // Drop the entry action from the URL so reload restores the new problem/draft.
 history.replaceState(null,'','#lesson='+id);
 if(row&&(!row.done||missingBank)){render();return;}
 fresh(id);
}
function render(){window.EgeLessonExtras?.clear();let h=location.hash.slice(1)||'map';if(h.startsWith('practice='))return openSeparateLesson(h);if(!h.startsWith('lesson=')&&h!=='grade7')courseChrome(null);if(state.active&&!['exam','diagnostic','report'].includes(h)){state.active.assisted=true;save();}if(h.startsWith('lesson='))showLesson(h.slice(7));else if(h==='diagnostic'||h==='exam'){
  startRun(h);
  if(h==='diagnostic'&&!isolated&&state.active?.i===0&&!state.active.draft){
   root.insertAdjacentHTML('beforeend','<p><a href="../diagnostics/">Выбрать короткую диагностику · 10 или 8 задач</a></p>');
  }
 }else if(/^review=\d{1,2}$/.test(h))reviewTask(Number(h.slice(7)));else if(h==='report')report();else if(h==='foundation')foundation();else if(h==='grade7')grade7Map();else map();}
window.addEventListener('hashchange',()=>{render();root.focus({preventScroll:true});});window.addEventListener('pagehide',save);window.PathCourse={state:()=>state,valid,KEY};render();})();
