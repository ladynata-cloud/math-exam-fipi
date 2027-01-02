(function(root){
'use strict';
const lessons=(root.ProfilePartTwoLessons||[]).slice().sort((a,b)=>a.exam-b.exam);
const financeLessons=root.ProfileFinanceWrittenLessons||[];
const financeIds=new Set(financeLessons.map(lesson=>lesson.id));
const isFinance=lesson=>financeIds.has(lesson.id);
const allLessons=lessons.concat(financeLessons);

const examMap=root.ProfileExamMap;
const numbers=root.ProfileNumbersDiscovery;
// Legacy exam keys identify the existing lessons, labs and saved work.
const entryFor=number=>examMap?.fromLegacyPartTwo(number);
const labelFor=number=>{const entry=entryFor(number);return entry?examMap.label(entry):'Учебная тема';};
const groupURL=number=>{const entry=entryFor(number);return entry?examMap.hash(entry):'#exam/'+number;};
const titles={14:'Уравнения и отбор корней',15:'Стереометрия с доказательством',16:'Неравенства',17:'Моделирование и оптимизация',18:'Планиметрия с доказательством',19:'Задачи с параметром',20:'Числа и их свойства'};
const lessonLabel=lesson=>isFinance(lesson)?examMap.label(16):labelFor(lesson.exam);
const lessonGroupURL=lesson=>isFinance(lesson)?examMap.hash(16):groupURL(lesson.exam);
// Route by the public exam map. The stored legacy keys put optimization
// between inequalities and geometry, and finance has a separate question bank.
function chapterLessons(number){
 const group=lessons.filter(l=>l.exam===number);
 return number===20&&root.Profile19Route?root.Profile19Route.order(group):group;
}
const writtenCourse=(examMap?.entries||[]).filter(e=>e.part===2).flatMap(e=>
 e.number===16?financeLessons:chapterLessons(e.legacyPartTwo));
function lessonSequence(lesson){
 if(writtenCourse.includes(lesson))return writtenCourse;
 return isFinance(lesson)?financeLessons:chapterLessons(lesson.exam);
}
const main=document.getElementById('main'),banner=document.getElementById('save-warning'),API=root.ProfilePartTwoState;
const byLesson=new Map(allLessons.map(l=>[l.id,l])),byTask=new Map();
allLessons.forEach(lesson=>lesson.tasks.forEach((task,index)=>{
 const presentation=lesson.exam===15?root.ProfileSpatialView?.(task):null;
 byTask.set(task.id,{lesson,task:presentation?{...task,...presentation}:task,index});
}));
let storage;try{storage=root.localStorage;}catch(_){}
const store=API.create(storage,{locks:root.navigator?.locks,validate:(v,id)=>{const task=byTask.get(id)?.task;return !!task&&v.solvedSteps.length<=task.steps.length&&v.drafts.steps.length<=task.steps.length&&v.drafts.final.length<=task.final.length&&v.solutionSteps<=task.solution.length;},onWarning:text=>{banner.hidden=false;banner.textContent=text;}});
// Один и тот же вход для книжной темы, шага решения и мастерской №19.
// В скачанной копии сохраняется её собственная навигация.
if(root.self===root.top&&root.location.protocol!=='file:'&&!root.MathExamTrainerOffline){
 const catalog=document.querySelector('header nav a[href="/ege-profil/"]');
 if(catalog){
  catalog.href='/ege-profil/#course-catalog';
  catalog.textContent='Каталог курса · №1–19';
  catalog.className='button';
  const nav=catalog.parentElement;
  const header=nav.parentElement;
  header.style.display='flex';
  header.style.flexWrap='wrap';
  header.style.alignItems='center';
  catalog.style.fontSize='.88rem';
  catalog.style.paddingInline='10px';
  nav.before(catalog);
  const map=nav.querySelector('a[href="#map"]');
  if(map)map.textContent='Вторая часть · №13–19';
  catalog.addEventListener('click',async event=>{
   if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   // Если работа осталась только на экране, не закрываем её вместе с заданием.
   if(!banner.hidden||main.querySelector('.w19 [data-save]')?.textContent.includes('недоступно')||main.querySelector('[data-conflict]:not([hidden])')){
    catalog.target='_blank';
    catalog.rel='noopener';
    return;
   }
   event.preventDefault();
   const source=root.location.hash;
   await store.flush();
   if(root.location.hash===source)root.location.assign(catalog.href);
  });
 }
}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const taskURL=(id,mode)=>'#task/'+encodeURIComponent(id)+'/'+mode;
const modeFor=index=>index>=3?'independent':'guided';
const modeLabels={guided:'С опорой по шагам',plan:'С коротким планом',independent:'Самостоятельно'};
const check=(answers,value)=>API.matches(answers,value,root.ProfileCheck);
const proofReviewFor=(lesson,task)=>lesson.exam===19?root.ProfileParameterProofReviews?.[task.meta?.family]:null;
const hasFinalAttempt=r=>r.completed||r.attempts.some(attempt=>attempt.kind==='final');
// Guided steps and the general answer hint already use other values in hints.
const proofHintStart=80,proofExampleHint=84,proofSkillHint=85;
const parameterGraphs={
 'param-modules':{
  preset:'plateau',title:'Горизонтальный участок',
  question:'Когда горизонталь пересекает две ветви, а когда совпадает с целым отрезком?'
 },
 'param-hole':{
  preset:'hole',title:'Выколотая точка',
  question:'Почему пересечение может исчезнуть при одном уровне горизонтали?'
 }
};
let routeVersion=0,active=null,labCleanup=null;
function graphURL(graph,target,help=''){
 const offline=root.MathExamTrainerOffline;
 const url=new URL(root.ProfileAlphabetCatalog.href('function-atlas','',19,target),offline?.origin||root.location.origin);
 url.searchParams.set('graph',graph.preset);
 if(help)url.searchParams.set('help',help);
 return offline?url.href:url.pathname+url.search+url.hash;
}
function parameterGraphRoutes(){
 const cards=Object.entries(parameterGraphs).map(([lessonId,graph])=>{
  const lesson=byLesson.get(lessonId);
  if(!lesson)return '';
  const available=lesson.tasks.slice(3).map(task=>({task,record:store.read(task.id)}))
   .filter(({record})=>!record.completed&&!record.helped);
  const draft=available.filter(({record})=>record.attemptCount||record.drafts.proof.trim()||record.drafts.openFinal?.trim()||record.drafts.final.some(value=>value.trim()))
   .sort((a,b)=>b.record.updatedAt-a.record.updatedAt)[0];
  const next=draft??available[0];
  const target=next?taskURL(next.task.id,'independent'):'#lesson/'+lessonId;
  const label=draft?'Продолжить условие':next?'Решить новое условие':'Открыть условия для повторения';
  const back=root.location.pathname+root.location.search+target;
  return `<article class="card"><h3>${graph.title}</h3><p>${graph.question}</p><div class="actions"><a class="button" href="${esc(graphURL(graph,back))}">Исследовать график</a><a class="button quiet" href="${target}">${label}</a></div></article>`;
 }).join('');
 return `<section id="parameter-graphs" class="panel" aria-labelledby="parameter-graphs-title"><h2 id="parameter-graphs-title">От графика к задаче №18</h2><div class="grid">${cards}</div></section>`;
}
function mountSkills(number,lesson){
 if(!root.ProfileSkillMap||root.self!==root.top)return;
 let target=main.querySelector('.modes');
 if(number===18&&main.querySelector('.path17 .p17grid'))target=main.querySelector('.path17 .p17grid>div');
 else if(number===18&&target)target=main.querySelector('.task-theory .panel')||target;
 if(!target){
  target=document.createElement('div');
  const path=number===20&&!lesson&&main.querySelector('.r19-path');
  if(path)path.append(target);else main.querySelector('h1').after(target);
 }
 root.ProfileSkillMap.mount(target,[number],{
  lesson:lesson&&{title:lesson.title,skill:lesson.goal},
  beforeLeave:async()=>{if(active)await store.patch(active.item.task.id,r=>{if(!r.completed)r.helped=true;});await store.flush();}
 });
}
function correctedWithoutHelp(record){return record.independent&&record.attempts.find(a=>a.kind==='final')?.correct===false;}
const inequality=task=>task.id.startsWith('p16-');
function inequalityStatus(r){
 if(r.independent)return correctedWithoutHelp(r)?'Ответ исправлен самостоятельно после замечания':'Верно с первой попытки';
 if(r.completed&&!r.helped&&/-[123]$/.test(r.taskId))return 'Выполнено учебное условие';
 return r.completed?'Решено с опорой':r.helped?'Продолжить с опорой':'';
}
function status(task,record){
 if(record.completed && root.MathExamBridge?.enabled())return '<span class="tag help" data-proof="proof_pending">Ответ принят. Обоснование требует сверки</span>';
 if(inequality(task)&&inequalityStatus(record))return `<span class="tag ${record.independent?'ok':'help'}">${inequalityStatus(record)}</span>`;
 if(record.independent)return `<span class="tag ok">${correctedWithoutHelp(record)?'Исправлено без подсказки':'Ответы самостоятельно'}</span>`;if(record.completed)return '<span class="tag help">Ответы с опорой</span>';if(record.constructionStep>0||record.attemptCount||record.drafts.proof||record.drafts.openFinal?.trim()||record.drafts.final.some(Boolean)||record.drafts.steps.some(Boolean)||record.solvedSteps.length)return '<span class="tag">Продолжить работу</span>';return '<span class="tag">Можно начать</span>';}
function stats(items){const out={total:0,completed:0,independent:0,helped:0,pending:0};items.forEach(l=>l.tasks.forEach(task=>{const r=store.read(task.id);out.total++;if(r.completed)out.completed++;if(r.independent)out.independent++;else if(r.completed)out.helped++;if(r.completed)out.pending++;}));return out;}
function badges(s){return `<div class="stats"><span class="tag">${s.total} условий</span><span class="tag ok">Самостоятельные ответы: ${s.independent}</span><span class="tag help">С опорой: ${s.helped}</span>${s.pending?'<span class="tag help">Обоснование требует сверки · '+s.pending+'</span>':''}</div>`;}
function resume(items=allLessons){let best=null;for(const lesson of items)for(let index=0;index<lesson.tasks.length;index++){const task=lesson.tasks[index],r=store.read(task.id);if(r.updatedAt&&!r.completed&&(!best||r.updatedAt>best.r.updatedAt))best={lesson,task,index,r};}return best;}
function courseCard(entry){
 if(!entry.legacyPartTwo){
  const count=stats(financeLessons).total;
  return `<section class="card"><h2><span class="number">${entry.number}</span>${esc(entry.title)}</h2><p>${count?count+' условий с письменным решением.':'Подготовка по процентам и кредитам.'}</p><p class="caption">Проверьте расчёт и запишите полное обоснование.</p><div class="actions"><a class="button" href="${examMap.hash(entry)}">Открыть №16</a><a class="button quiet" href="${esc(examMap.href(entry))}">К финансовой подготовке</a></div></section>`;
 }
 const group=lessons.filter(l=>l.exam===entry.legacyPartTwo),s=stats(group);
 return `<section class="card"><h2><span class="number">${entry.number??'+'}</span>${esc(entry.title)}</h2><p>${group.length} тем · ${s.total} условий</p><p class="caption">Самостоятельные ответы: ${s.independent}; с опорой: ${s.helped}.</p><a class="button" href="${examMap.hash(entry)}">${entry.number?'Открыть №'+entry.number:'Открыть дополнительную тему'}</a></section>`;
}
function home(){
 const official=examMap.entries.filter(entry=>entry.part===2),extras=examMap.extras.filter(entry=>entry.legacyPartTwo);
 const topics=lessons.filter(lesson=>entryFor(lesson.exam)?.number);
 const s=stats(topics),last=resume();
 main.innerHTML=`<p class="eyebrow">Профильный ЕГЭ · ФИПИ 2027</p><h1>Вторая часть: от метода до обоснования</h1><p class="lead">Задания экзамена №13–19. В каждой теме можно решить первые три условия с опорой, затем взять новое условие для самостоятельной проверки. Сохраняются ответы, первая попытка и ваше обоснование.</p><p>Здесь ${topics.length} тем и ${s.total} условий по уравнениям, геометрии, неравенствам, параметрам и числам. Отдельный раздел №16 посвящён письменному решению финансовых задач. Ещё 6 тем и 36 условий по оптимизации находятся в дополнительном разделе ниже.</p>${badges(s)}${last?`<a class="button" href="${taskURL(last.task.id,(last.r.helped||last.r.constructionStep>0)&&!last.r.drafts.openFinal?.trim()?'guided':modeFor(last.index))}">Продолжить: ${inequality(last.task)&&last.index>=3&&!last.r.helped?"№15 · самостоятельная работа":esc(last.lesson.title)}</a>`:''}<h2>Подготовка к №13–19</h2><div class="grid">${official.map(courseCard).join('')}</div><h2>Дополнительная подготовка</h2><p>Оптимизация развивает работу с моделью и ограничениями. Это дополнительная тема, а не отдельный официальный номер экзамена.</p><div class="grid">${extras.map(courseCard).join('')}</div><aside class="panel"><h2>Как оценивать результат</h2><p>Запишите ход рассуждений и проверьте его по критериям. Доказательство остаётся на проверку преподавателю.</p><p>После подсказки условие отмечается как работа с опорой. Для новой самостоятельной проверки откройте другое условие.</p><a href="/ege-profil/start/#calm">Первая часть №1–12 и школьные основы →</a></aside>`;
}
function finance(){
 const entry=examMap.get(16),last=resume(financeLessons);
 const cards=financeLessons.map(lesson=>{const choice=practiceChoice(lesson);return `<section class="card"><h2>${esc(lesson.title)}</h2><p>${esc(lesson.goal)}</p><p class="caption">Условий с верным числовым ответом: ${stats([lesson]).completed} из ${lesson.tasks.length}.</p><div class="actions"><a class="button" href="#lesson/${lesson.id}">К условиям</a><a class="button quiet" href="${taskURL((choice?.task||lesson.tasks[3]).id,'independent')}">${choice?hasIndependentWork(choice.r)?'Продолжить самостоятельное условие':'Решить самостоятельно':'Повторить знакомое условие'}</a></div></section>`;}).join('');
 const continuing=last?`<p><a class="button" href="${taskURL(last.task.id,modeFor(last.index))}">Продолжить сохранённое условие</a></p>`:'';
 main.innerHTML=`<a class="back" href="#map">← Карта второй части</a><p class="eyebrow">ЕГЭ 2027 · №16</p><h1>${esc(entry.title)}</h1><p class="lead">Разберите календарь выплат и запишите, откуда берётся каждый платёж. Тренажёр сверит числовой ответ. Полное решение можно сверить с образцом и показать преподавателю.</p>${continuing}<div class="grid">${cards}</div><section class="panel"><h2>Вспомнить проценты и платежи</h2><p>16 тем и 96 числовых упражнений для подготовки к письменным задачам.</p><a class="button quiet" href="${esc(examMap.href(entry))}">Открыть финансовую подготовку</a></section>`;
}
const stereoRoutes=[
  {
    "id": "p2-15-projection",
    "space": [
      ["Перпендикулярность векторов", "v8"],
      ["Доказательство по двум прямым", "v10"]
    ],
    "title": "Проекция и перпендикуляр",
    "phase": "1 · Пространственные построения",
    "first": "Назови основание перпендикуляра, затем проекцию наклонной. Только после этого выбирай теорему.",
    "prep": [
      [
        "Пространственная грамотность",
        "/stereo-course/literacy/"
      ],
      [
        "Пифагор и треугольники",
        "/ege-profil/start/#calm/1"
      ]
    ],
    "q": "SA ⟂ (ABC), K лежит в (ABC). Какой отрезок — ортогональная проекция SK на (ABC), если K ≠ A?",
    "opts": [
      "SA",
      "AK",
      "SK"
    ],
    "correct": 1,
    "why": "S проектируется в A, K остаётся на месте. Поэтому проекция — AK."
  },
  {
    "id": "p2-15-line-plane",
    "space": [
      ["Угол через нормаль", "c8"],
      ["Задача на призме", "m6"]
    ],
    "title": "Угол прямой с плоскостью",
    "phase": "2 · Углы",
    "first": "Построй проекцию наклонной и выдели угол между ней и проекцией.",
    "prep": [
      [
        "Проекции",
        "#lesson/p2-15-projection"
      ],
      [
        "Треугольники и тригонометрия",
        "/ege-profil/start/#calm/1"
      ]
    ],
    "q": "В прямоугольном параллелепипеде проекция AC₁ на основание — AC. Какой угол надо вычислять?",
    "opts": [
      "∠C₁AC",
      "∠AC₁C",
      "∠ACC₁"
    ],
    "correct": 0,
    "why": "Нужен угол между наклонной AC₁ и её проекцией AC, с вершиной A."
  },
  {
    "id": "p2-15-dihedral",
    "space": [
      ["Угол между плоскостями", "c9"],
      ["Пирамида с неравными сторонами основания", "m2"]
    ],
    "title": "Двугранный угол",
    "phase": "2 · Углы",
    "first": "Найди общее ребро плоскостей. Из одной точки этого ребра проведи два перпендикуляра — по одному в каждой плоскости.",
    "prep": [
      [
        "Проекции и перпендикулярность",
        "#lesson/p2-15-projection"
      ],
      [
        "Сечения и линейный угол",
        "/stereo-course/literacy/"
      ],
      [
        "Построить линейный угол на чертеже",
        "/exam-lab/profile14.html#lesson"
      ]
    ],
    "q": "Как построить линейный угол заданного двугранного угла?",
    "opts": [
      "Взять любые два ребра граней",
      "Взять высоту и любое ребро основания",
      "В каждой грани провести луч из одной точки общего ребра перпендикулярно этому ребру"
    ],
    "correct": 2,
    "why": "Оба луча должны лежать в соответствующих гранях и быть перпендикулярны общему ребру в одной точке."
  },
  {
    "id": "p2-15-section-volume",
    "space": [
      ["Плоскость сечения", "c10"],
      ["Объём части тела", "m5"]
    ],
    "title": "Сечения, подобие и объёмы",
    "phase": "2 · Сечения",
    "first": "Определи плоскость сечения, её пересечения с гранями и подобные фигуры; затем выбери квадрат или куб отношения.",
    "prep": [
      [
        "Сечения с нуля",
        "/stereo-course/sections/"
      ],
      [
        "Атанасян: маршрут по темам",
        "/ege-profil/atanasyan-10-11/#route"
      ]
    ],
    "q": "Малая пирамида подобна большой с коэффициентом 1/2. Какую часть её объёма занимает малая пирамида?",
    "opts": [
      "1/2",
      "1/8",
      "1/4"
    ],
    "correct": 1,
    "why": "Объём меняется в куб коэффициента подобия: (1/2)³ = 1/8."
  },
  {
    "id": "p2-15-distance",
    "space": [
      ["Основание перпендикуляра", "c7"],
      ["Расстояние в тетраэдре тремя способами", "m1"]
    ],
    "title": "Расстояние от точки до плоскости",
    "phase": "3 · Метрические задачи",
    "first": "Выбери способ: построение перпендикуляра или координаты. Проверь, что найденная длина действительно является расстоянием.",
    "prep": [
      [
        "Перпендикуляр и проекция",
        "#lesson/p2-15-projection"
      ],
      [
        "Векторы и координаты",
        "/ege-profil/start/#calm/2"
      ]
    ],
    "q": "Что является расстоянием от точки вне плоскости до этой плоскости?",
    "opts": [
      "Длина любой наклонной",
      "Длина любой прямой, пересекающей плоскость",
      "Длина перпендикуляра, опущенного из точки на плоскость"
    ],
    "correct": 2,
    "why": "Наклонная длиннее перпендикуляра. В прямоугольном треугольнике она служит гипотенузой, а перпендикуляр — катетом."
  },
  {
    "id": "p2-15-coordinate-angle",
    "space": [
      ["Угол через векторы", "v9"],
      ["Расстояние между скрещивающимися прямыми", "c11"]
    ],
    "title": "Угол между скрещивающимися прямыми",
    "phase": "3 · Координатный метод",
    "first": "Перенеси направления параллельно в одну точку или выпиши направляющие векторы; используй модуль скалярного произведения.",
    "prep": [
      [
        "Векторы и скалярное произведение",
        "/ege-profil/start/#calm/2"
      ],
      [
        "Угол прямой с плоскостью",
        "#lesson/p2-15-line-plane"
      ]
    ],
    "q": "Как вычислить косинус угла между двумя скрещивающимися прямыми по ненулевым направляющим векторам u и v?",
    "opts": [
      "|u·v|/(|u|·|v|)",
      "u·v без деления",
      "|u|+|v|"
    ],
    "correct": 0,
    "why": "Угол между прямыми не больше 90°; модуль скалярного произведения устраняет выбор направления вектора."
  }
];
const spaceCourse='/ege-profil/space-methods/';
function stereoSpaceLinks(route){
 return route.space.map(([title,id])=>`<a href="${spaceCourse}#${esc(id)}">${esc(title)}</a>`).join(' · ');
}
function stereoSpaceEntry(){
 return `<p>Поворачивай фигуру, отмечай точки и проверяй каждый шаг. В задачах на выбор метода сравни разные решения.</p>
 <nav class="actions" aria-label="Векторы и координаты в пространстве">
  <a class="button" href="${spaceCourse}#route">С нуля до зачёта · 12 этапов</a>
  <a class="button quiet" href="${spaceCourse}#practice">Новые задачи с доказательством</a>
  <a class="button quiet" href="${spaceCourse}#skills">Карта навыков №14</a>
  <a class="button quiet" href="${spaceCourse}#vectors">Векторы в пространстве</a>
  <a class="button quiet" href="${spaceCourse}#coordinates">Метод координат</a>
  <a class="button quiet" href="${spaceCourse}#methods">Выбор метода</a>
  <a class="button quiet" href="${spaceCourse}#bank">Банк задач №14</a>
 </nav>`;
}
function stereoPrep(route){
 return route.prep.map(([title,href])=>`<a href="${esc(href)}">${esc(title)}</a>`).join(' · ');
}
function hasIndependentWork(r){
 return r.attemptCount||r.drafts.proof.trim()||r.drafts.final.some(v=>v.trim())||
  r.drafts.steps.some(v=>v.trim())||r.drafts.openFinal?.trim()||
  Object.values(r.drafts.equationFinal||{}).some(v=>v.trim());
}
function practiceChoice(lesson,exclude,resumeFirst=false){
 return lesson.tasks.slice(3).filter(t=>t.id!==exclude)
  .map(task=>({task,r:store.read(task.id)})).filter(({r})=>!r.completed&&!r.helped)
  .sort((a,b)=>(resumeFirst?-1:1)*(Number(!!hasIndependentWork(a.r))-Number(!!hasIndependentWork(b.r))))[0];
}
function stereoFresh(lesson){
 const result=practiceChoice(lesson);
 if(result)return {href:taskURL(result.task.id,'independent'),label:hasIndependentWork(result.r)?
  'Продолжить самостоятельное условие':'Новое условие без подсказок'};
 return {href:'#lesson/'+lesson.id,label:'Выбрать условие для повторения'};
}
// The same number may describe an intermediate length or a requested ratio.
// Match only the fields in the currently displayed spatial condition.
function spatialFeedback(task,index,input){
 const meta=task.meta;if(!meta||!task.id.startsWith('p2-15-'))return '';
 const {kind,u,v,h,a,m,n}=meta;
 const value=root.ProfileCheck.number(input);
 const near=x=>Number.isFinite(value)&&Math.abs(x-value)<1e-8;
 if(value<0)return 'Здесь ответ положительный. Проверьте, на каком шаге появился знак минус.';
 switch(kind){
  case 'projection':{
   const ak=u*v/Math.hypot(u,v);
   if(near(ak))return 'Это длина AK. Найдите гипотенузу треугольника SAK по этой проекции и высоте SA.';
   if(near(h*h+ak*ak))return 'Получен квадрат SK. В ответе нужна длина. Извлеките квадратный корень.';
   if(near(h))return 'Это длина SA. Наклонная SK длиннее высоты. Учтите проекцию AK.';
   break;
  }
  case 'line-plane':{
   const base=Math.hypot(u,v),d=Math.hypot(u,v,h);
   if(near(base/d))return 'Отношение AC к AC₁ даёт косинус. Для синуса возьмите катет, лежащий напротив вершины A.';
   if(near(h/base))return 'Отношение высоты к проекции даёт тангенс. Что должно стоять в знаменателе синуса?';
   if(value>1)return 'Синус не больше единицы. Проверьте, что гипотенуза оказалась в знаменателе.';
   break;
  }
  case 'dihedral':
   if(near(a/(2*h)))return 'Это отношение прилежащего катета к противолежащему. Для тангенса при M поменяйте их местами.';
   if(near(h/a))return 'В основании нужен отрезок OM. Сравните его длину с полной стороной квадрата.';
   break;
  case 'distance':{
   const N=u*v*h,Q=(v*h)**2+(u*h)**2+(u*v)**2;
   if(near(N/Q))return 'Проверьте знаменатель. Сумма квадратов коэффициентов даёт квадрат длины нормали. Нужна длина.';
   if(near(Math.sqrt(Q)))return 'Это длина нормали. На неё нужно разделить модуль свободного члена.';
   if(value>=Math.min(u,v,h))return 'B, C и S лежат в искомой плоскости. Перпендикуляр из A короче каждого из наклонных отрезков AB, AC, AS.';
   break;
  }
  case 'section':{
   const t=m/n,V=u*v*h/6,S=u*v/2;
   if(!index&&near(S*t))return 'Учтено изменение одной длины. При подобии во столько же раз меняется и высота треугольника.';
   if(!index&&near(S))return 'Это площадь ABC. Учтите, как изменились обе стороны при переходе к сечению.';
   if(index&&near(V*t**3))return 'Найден объём у вершины S. Вычтите его из объёма всей пирамиды.';
   if(index&&near(V*(1-t*t)))return 'Для площади подходит квадрат коэффициента. В объёме меняется ещё и высота.';
   if(index&&near(V))return 'Это весь объём SABC. Какую часть нужно убрать над сечением?';
   break;
  }
  case 'coordinate-angle':
   if(near(h*h))return 'Это скалярное произведение. Разделите его модуль на произведение длин направляющих векторов.';
   if(near(h*h/((u*u+h*h)*(v*v+h*h))))return 'Проверьте знаменатель. Для каждой длины надо извлечь корень из суммы квадратов.';
   if(value>1)return 'Косинус угла между прямыми не превышает 1. Проверьте обе длины в знаменателе.';
 }
 return '';
}
// The two trials use different faces. No trial writes an exam result.
function cubeTrial(){
 const section=document.createElement('section');
 section.className='cube-proof';
 section.setAttribute('aria-label','Признак перпендикулярности прямой и плоскости');
 main.querySelector('h1').after(section);
 function render(next){
  const [target,plane,answer]=next?
   ['BC','ABB₁A₁',['AB','BB₁']]:
   ['AB','ADD₁A₁',['AD','AA₁']];
  const points={A:[61,236],B:[217,236],C:[302,184],D:[146,184],'A₁':[61,80],'B₁':[217,80],'C₁':[302,28],'D₁':[146,28]};
  const offsets={A:[-20,13],B:[4,23],C:[9,7],D:[-22,-7],'A₁':[-30,-5],'B₁':[5,-6],'C₁':[6,3],'D₁':[-23,-4]};
  const choices=next?['BC₁','AB','BB₁','BD']:['AD','AC','AB₁','AA₁'];
  const selected=new Set();
  section.innerHTML=`<div class="cube-paper"><svg viewBox="0 0 350 276" role="img" aria-label="Куб ABCDA₁B₁C₁D₁. Выделены ребро ${target} и грань ${plane}.">
   <polygon points="61,80 217,80 302,28 146,28" fill="#d9eae2"/>
   <polygon points="217,80 302,28 302,184 217,236" fill="#bbd9d3"/>
   <polygon points="${next?'61,80 217,80 217,236 61,236':'61,80 146,28 146,184 61,236'}" fill="#47b69e" fill-opacity=".48"/>
   <g fill="none" stroke="#204b52" stroke-linejoin="round" stroke-width="2.1">
    <path d="M61 236V80H217V236ZM61 80L146 28H302V184L217 236M217 80L302 28"/>
    <path d="M61 236L146 184H302M146 184V28" stroke-dasharray="6 5"/>
    <path d="${next?'M217 236L302 184':'M61 236H217'}" stroke="#bb4812" stroke-width="5"/>
   </g>
   <g fill="#183b43" font-size="21" font-family="Georgia,serif" font-style="italic">${Object.entries(points).map(([name,[x,y]])=>`<text x="${x+offsets[name][0]}" y="${y+offsets[name][1]}">${name}</text>`).join('')}</g>
   <g data-marks fill="none" stroke-width="3" stroke="#006b5f"></g></svg></div>
   <div class="cube-question"><p>Куб · ${next?'Другая грань':'Первый ход'}</p><h2>Почему ${target} ⟂ (${plane})?</h2>
   <div>Выбери в выделенной грани две пересекающиеся прямые, перпендикулярные ${target}.</div>
   <div class="cube-actions">${choices.map(name=>`<button type="button" aria-pressed="false">${name}</button>`).join('')}</div>
   <div class="cube-note" role="status">Оранжевым выделено ребро ${target}.</div>
   <p><a href="${spaceCourse}#route">Мой маршрут №14 · начать с нуля или продолжить →</a></p>
   <button type="button" class="cube-next" hidden>${next?'Вернуться к первой грани':'Попробовать на другой грани'} →</button></div>`;
  const note=section.querySelector('.cube-note'),more=section.querySelector('.cube-next');
  const marks=next?
   ['<path d="M61 236H217M199 236l9.8 -6h18"/>','<path d="M217 80V236M217 218l9.8 -6v18"/>']:
   ['<path stroke-dasharray="6 5" d="M61 236L146 184M79 236l9.8 -6h-18"/>','<path d="M61 80V236M79 236v-18h-18"/>'];
  for(const b of section.querySelectorAll('.cube-actions button'))b.onclick=()=>{
   const name=b.textContent;
   if(!answer.includes(name)){
    note.textContent=next?(name==='BD'?'D не лежит в выделенной грани. Найди её ребро, проходящее через B.':'C₁ лежит вне плоскости ABB₁A₁. Проверь, куда ведёт выбранная диагональ.'):
     (name==='AC'?'AC лежит в основании и образует с AB угол 45°. Проверь, лежит ли C в выделенной грани.':'B₁ не лежит в плоскости ADD₁A₁. Ищи прямую в грани, проходящую через A.');
    return;
   }
   selected.add(name);b.setAttribute('aria-pressed','true');
   section.querySelector('[data-marks]').innerHTML=answer.map((n,i)=>selected.has(n)?marks[i]:'').join('');
   if(selected.size===1){note.textContent=`${name} подходит. Для признака нужна ещё одна прямая в той же грани, пересекающая ${name}.`;return;}
   note.textContent=`Рёбра ${answer.join(' и ')} пересекаются в ${next?'B':'A'}. Каждое перпендикулярно ${target}, так как грани куба — квадраты. Значит, ${target} перпендикулярно всей плоскости ${plane}.`;
   more.hidden=false;
   for(const option of section.querySelectorAll('.cube-actions button'))option.disabled=true;
  };
  more.onclick=()=>{render(!next);section.querySelector('button').focus();};
 }
 render(false);
}
function stereoRouteMap(group){
 if(stereoRoutes.length!==group.length||!stereoRoutes.every(r=>group.some(l=>l.id===r.id)))return '';
 const cards=stereoRoutes.map(route=>{
  const lesson=group.find(l=>l.id===route.id),s=stats([lesson]),next=stereoFresh(lesson);
  return `<article class="card" data-stereo-route="${route.id}"><p class="eyebrow">${esc(route.phase)}</p><h3>${esc(route.title)}</h3><p><strong>Первый ход:</strong> ${esc(route.first)}</p><p>${stereoSpaceLinks(route)}</p><p class="caption">Если трудно: ${stereoPrep(route)}</p><p class="caption">Всего условий — ${s.total} · самостоятельных ответов — ${s.independent} из ${lesson.tasks.length-3} · с опорой: ${s.helped}. Письменное доказательство проверяет учитель.</p><div class="actions"><a class="button" href="#lesson/${lesson.id}">Вся тема</a><a class="button quiet" href="${taskURL(lesson.tasks[0].id,'guided')}">Разбор по шагам</a><a class="button quiet" href="${next.href}">${next.label}</a></div></article>`;
 }).join('');
 return `<section class="panel" id="stereo-route-map" aria-labelledby="stereo-route-title"><p class="eyebrow">Учебная карта · задание №14</p><h2 id="stereo-route-title">От чертежа до полного решения</h2>${stereoSpaceEntry()}<div class="grid"><article class="card"><h3>1. Восстановить основу</h3><p><a href="/ege-profil/start/#calm/1">Планиметрия</a> · <a href="/ege-profil/start/#calm/2">Векторы из №2</a> · <a href="/stereo-course/literacy/">Пространственная грамотность</a></p><p><a href="/ege-profil/atanasyan-10-11/#route">Весь маршрут по Атанасяну</a> · <a href="/stereo-course/sections/">Сечения с нуля</a></p><p><a href="/ege-profil/trainers/geometry-bridges.html?task=14&amp;clean=1">От сечения к доказательству · три задачи №14а →</a></p></article><article class="card"><h3>2. Выбрать метод</h3><p>Что легче найти на рисунке — проекцию, высоту или координаты точек? Если сомневаешься, попробуй диагностику ниже.</p><p><a href="/ege-profil/atanasyan-10-11/#practice">Дополнительные полные задачи с двумя пунктами</a></p></article></div><details id="stereo-diagnostic"><summary>Мини-диагностика: шесть первых ходов (без зачёта)</summary><form id="stereo-diagnostic-form"><p>Ответь на вопросы. Если не знаешь — пропусти. Проверка подскажет, что повторить. Это не оценка экзамена и не меняет прогресс.</p>${stereoRoutes.map((r,i)=>`<fieldset class="checklist"><legend><strong>${i+1}. ${esc(r.q)}</strong></legend>${r.opts.map((o,j)=>`<label><input type="radio" name="stereo-q-${i}" value="${j}">${esc(o)}</label>`).join('')}</fieldset>`).join('')}<button type="submit">Показать мой маршрут</button><div id="stereo-diagnostic-result" aria-live="polite"></div></form></details><h2>3. Шесть связанных маршрутов</h2><div class="grid">${cards}</div><h2>4. Решить оба пункта</h2><p>Сначала выполни построение и напиши доказательство пункта а), затем расчёт пункта б). Проверь ответ, сопоставь доказательство с критериями и покажи его преподавателю. Подсказка или просмотр решения — работа с опорой; затем возьми новое условие.</p><p><a href="/books/ege/second-try.html#p14">Проверить три ученических решения</a> · <a href="/ege-profil/trainers/stereo-t14.html">Дополнительная подборка задач</a> · <a href="#progress">Журнал ответов</a></p></section>`;
}
function bindStereoRouteMap(){
 const form=document.getElementById('stereo-diagnostic-form');
 if(!form)return;
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const selected=stereoRoutes.map((route,i)=>{
   const value=form.querySelector('input[name="stereo-q-'+i+'"]:checked')?.value;
   return {route,answer:value===undefined?null:Number(value)};
  });
  const correct=selected.filter(({route,answer})=>answer===route.correct).length;
  const wrong=selected.filter(({route,answer})=>answer!==null&&answer!==route.correct);
  const missing=selected.filter(({answer})=>answer===null);
  const target=wrong[0]?.route||missing[0]?.route;
  const next=target?`<p><strong>Начни здесь:</strong> <a href="#lesson/${target.id}">${esc(target.title)}</a>.</p>`:'<p><strong>Дальше:</strong> выбери новое самостоятельное условие в карте. Понимание первых ходов ещё не означает готовность к полному доказательству.</p>';
  document.getElementById('stereo-diagnostic-result').innerHTML=`<p><strong>Верно: ${correct} из 6 · ошибок: ${wrong.length} · пропущено: ${missing.length}.</strong></p>${next}<ul>${selected.map(({route,answer})=>`<li><strong>${esc(route.title)}:</strong> ${answer===null?'Пропущено':answer===route.correct?'Верно':'Нужно повторить'}. ${esc(route.why)} <a href="#lesson/${route.id}">К тренажёру</a>${answer===route.correct?'':' · '+stereoSpaceLinks(route)+' · '+stereoPrep(route)}</li>`).join('')}</ul>`;
 });
}
function practicePanel(group,number){
 return `<section class="panel"><h2>Проверка без подсказок</h2><p>Выберите по одному новому условию каждой темы. Сначала сами определите способ решения. После проверки вернитесь к темам, где понадобилась помощь.</p><div class="actions">${practiceOrder(group,number).map((l,i)=>{const choice=practiceChoice(l,null,number===19),unseen=choice?.task||l.tasks[3];return `<a class="button quiet" href="${taskURL(unseen.id,'independent')}">${number===19?'Задача '+(i+1):esc(l.title)}${!choice?' · повтор':hasIndependentWork(choice.r)?' · продолжить':''}</a>`;}).join('')}</div></section>`;
}
function inequalityPractice(group){
 // Do not mirror the order of the named lesson cards. Keep each label
 // stable on back navigation so the learner can resume the same exercise.
 const order=[2,5,0,3,1,4];
 const choices=order.map(i=>group[i]).filter(Boolean).concat(group.slice(order.length));
 const links=choices.map((lesson,i)=>{
  const choice=practiceChoice(lesson),t=choice?.task||lesson.tasks[3];
  const note=!choice?' · повтор':hasIndependentWork(choice.r)?' · продолжить':'';
  return `<a class="button quiet" href="${taskURL(t.id,'independent')}">Задача ${i+1}${note}</a>`;
 }).join('');
 const records=group.flatMap(l=>l.tasks.slice(3).map(t=>store.read(t.id)));
 const first=records.filter(r=>r.independent&&!correctedWithoutHelp(r)).length;
 const fixed=records.filter(correctedWithoutHelp).length;
 const helped=records.filter(r=>r.completed&&!r.independent).length;
 return `<section class="panel" id="inequality-check"><h2>Проверка без подсказок</h2>
  <p>Выберите задачу и сами определите способ решения. Введите всё множество решений и запишите обоснование для учителя.</p>
  <div class="actions">${links}</div>
  <p class="caption">В проверке ${records.length} условий. Верно с первой попытки — ${first}. Исправлено после замечания — ${fixed}. Решено с опорой — ${helped}.</p>
  <p class="caption">План, подсказка, разбор и помощь при повторной ошибке считаются опорой. После них для самостоятельной проверки откроется другое условие, если оно осталось.</p>
 </section>`;
}
const parameterSchool='../trainers/parameters-18/school.html';
let parameterOrder;
function practiceOrder(group,number){
 if(number!==19)return group;
 // Keep the blind set stable when the learner comes back from a task.
 if(!parameterOrder){
  const key='mathExam.profile.partTwo.control18.order';
  // A refresh should keep the same numbering in this tab, too.
  try{
   const ids=JSON.parse(root.sessionStorage.getItem(key));
   if(Array.isArray(ids)&&ids.length===group.length&&group.every(l=>ids.includes(l.id))){
    parameterOrder=ids.map(id=>group.find(l=>l.id===id));
    return parameterOrder;
   }
  }catch{}
  parameterOrder=group.slice();
  for(let i=parameterOrder.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [parameterOrder[i],parameterOrder[j]]=[parameterOrder[j],parameterOrder[i]];
  }
  try{root.sessionStorage.setItem(key,JSON.stringify(parameterOrder.map(l=>l.id)));}catch{}
 }
 return parameterOrder;
}
function exam(number){
 const group=chapterLessons(number);if(!group.length)return missing();const s=stats(group),last=resume(group);
 const blind=entryFor(number)?.number===15;
 main.innerHTML=`<a class="back" href="#map">← Все номера второй части</a><p class="eyebrow">ЕГЭ 2027 · ${esc(labelFor(number))}</p><h1>${titles[number]}</h1>${badges(s)}${number===20&&root.self===root.top?`<p><a class="button quiet" href="/trainers/ege-methods.html">Оценка плюс пример</a></p>`:''}${last?`<p><a class="button" href="${taskURL(last.task.id,(last.r.helped||last.r.constructionStep>0)&&!last.r.drafts.openFinal?.trim()?'guided':modeFor(last.index))}">Продолжить сохранённое условие</a></p>`:''}${blind?inequalityPractice(group)+'<h2>Практика по темам</h2>':''}<div class="grid">${group.map((lesson,i)=>`<section class="card"><span class="eyebrow">Тема ${i+1} из ${group.length}</span><h2>${esc(lesson.title)}</h2><p>${esc(lesson.goal)}</p><p class="caption">${lesson.tasks.length} условий · ${stats([lesson]).independent} самостоятельных ответов</p><a class="button" href="#lesson/${lesson.id}">Начать или продолжить</a></section>`).join('')}</div>${blind?'':practicePanel(group,number)}`;
 if(number===18)root.PlaneRoute17?.map(main,group,store);
 if(number===15){
  const markup=stereoRouteMap(group);
  if(markup){
   const grid=main.querySelector('.grid');
   // The map already selects genuinely fresh conditions; the generic panel
   // could recommend a previously attempted or completed condition as new.
   const genericPractice=grid.nextElementSibling;
   grid.outerHTML=markup;genericPractice.remove();bindStereoRouteMap();cubeTrial();
  }
 }
 if(number===20&&numbers){
  numbers.decorateMap(main,group,store);
  root.Profile19Workshop?.entry(main);
  root.Profile19Route?.mount(main,group,store);
 }
 mountSkills(number);
 if(number===14)root.ProfileEquationSchoolWorkshop?.mount(main,root.ProfileEquationSchoolRoute);
 const catalog=root.ProfileAlphabetCatalog;
 const learningRoutes=catalog?.forNumber(number).filter(topic=>topic.route)??[];
 if(root.self===root.top&&learningRoutes.length){
  const nav=document.createElement('nav');
  nav.className='actions';
  nav.setAttribute('aria-label','Подготовка: '+labelFor(number));
  for(const topic of learningRoutes){
   const link=document.createElement('a');
   link.className='button quiet';
   link.href=catalog.href(topic.id,'',number,root.location.pathname+root.location.hash);
   link.textContent=topic.title;
   nav.append(link);
  }
  if(number===20)main.append(nav);else main.querySelector('.stats').after(nav);
 }
 if(blind&&root.location.protocol!=='file:'&&!root.MathExamTrainerOffline){
  main.querySelector('h1').insertAdjacentHTML('afterend',
   '<nav class="actions" id="school-15-entry" aria-label="Школа неравенств"><a class="button" href="../school-15/">Начать с нуля · диагностика и 12 этапов</a><a class="button quiet" href="../school-15/#exam">Смешанный зачёт</a></nav>');
  const actions=document.createElement('div');
  actions.className='actions';
  actions.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));margin-block:16px;';
  actions.innerHTML='<a class="button" href="/ege-profil/trainers/racionalizaciya-18.html">Рационализация · выведи 18 правил по шагам</a><a class="button quiet" href="/ege-profil/trainers/racionalizaciya-68.html#task-21">Практика · 68 задач</a>';
  main.querySelector('.stats').after(actions);
 }
 if(number===19&&catalog&&root.self===root.top)main.querySelector('.stats').insertAdjacentHTML('afterend',parameterGraphRoutes());
 if(number===19&&root.self===root.top&&root.location.protocol!=='file:'){
  main.querySelector('.stats').insertAdjacentHTML('beforebegin',`<section class="panel" id="parameter-school">
   <h2>С чего начать №18?</h2>
   <p>Если пока путаете x и a, начните с коротких примеров. Вы научитесь фиксировать a, считать решения и проверять границы.</p>
   <div class="actions"><a class="button" href="${parameterSchool}">Начать с нуля</a><a class="button quiet" href="${parameterSchool}#proof">Как написать доказательство</a></div>
   <p>Уже знаете основы? Выберите тему ниже. Решите первое условие по шагам, затем нажмите «Проверить себя» для самостоятельной задачи. Затем пройдите проверку без подсказок в конце страницы. К каждому ответу запишите обоснование.</p>
  </section>`);
  const lab='/ege-profil/trainers/parameters-18/workshop.html';
  main.querySelector('.stats').insertAdjacentHTML('afterend',`<div class="actions" id="parameter-workshop"><a class="button" href="${lab}">По шагам · 60 задач с параметром</a><a class="button quiet" href="${lab}#methods">Как выбрать метод</a></div>`);
 }
}
function prerequisites(lesson){return lesson.prerequisites?.length?`<details class="prerequisites"><summary>Вспомнить основу и прежние материалы</summary><ul>${lesson.prerequisites.map(p=>`<li><a href="${esc(p.href)}">${esc(p.title)}</a></li>`).join('')}</ul><p class="caption">Черновик сохранится. Вернитесь кнопкой браузера, чтобы продолжить это условие.</p></details>`:'';}
function lessonView(lesson){
 const sequence=lessonSequence(lesson),next=sequence[sequence.indexOf(lesson)+1];
 const selfTest=practiceChoice(lesson);
 const checkTask=selfTest?.task||lesson.tasks[3];
 const checkLabel=!selfTest?'Повторить знакомое условие':hasIndependentWork(selfTest.r)?'Продолжить самостоятельное условие':'Проверить себя';
 const equationLabs=!isFinance(lesson)&&Array.isArray(root.ProfileEquationInvestigationData)&&root.ProfileEquationAnswers?
  root.ProfilePartTwoEquationLabs?.create(root.ProfileEquationInvestigationData,root.ProfileEquationAnswers):null;
 const hasEquationLab=equationLabs?.has(lesson.id);
 const numberLab=numbers?.has(lesson);
 const labMarkup=`<details id="model-lab"${hasEquationLab?' class="equation-investigation"':''}><summary>${hasEquationLab?'Сначала исследуйте на модели':'Исследование на модели · не зачёт'}</summary><div id="model-lab-content" class="panel"></div></details>`;
 main.innerHTML=`<a class="back" href="${lessonGroupURL(lesson)}">← Все темы · ${esc(lessonLabel(lesson))}</a><p class="eyebrow">${esc(lessonLabel(lesson))} · учебная тема</p><h1>${esc(lesson.title)}</h1><p class="lead">${esc(lesson.goal)}</p>${hasEquationLab||numberLab?labMarkup:''}<div class="panel"><h2>Начать с задачи</h2><p>Попробуйте первый шаг сами; объяснение и помощь можно открыть рядом с условием.</p><div class="actions"><a class="button" href="${taskURL(lesson.tasks[0].id,'guided')}">Первое условие по шагам</a><a class="button quiet" href="${taskURL(checkTask.id,'independent')}" data-self-check>${checkLabel}</a></div></div><details><summary>Короткая теория и выбор метода</summary><div class="panel">${lesson.theory.map(p=>`<p>${p}</p>`).join('')}</div></details>${prerequisites(lesson)}${hasEquationLab||numberLab||isFinance(lesson)?'':labMarkup}<h2>Сначала — разобраться</h2><div class="task-grid">${lesson.tasks.slice(0,3).map((task,i)=>taskCard(task,i,'guided')).join('')}</div><h2>Затем — другое условие самостоятельно</h2><p class="caption">Это отдельные условия. Если открыть подсказку или разбор, результат будет отмечен как работа с опорой.</p><div class="task-grid">${lesson.tasks.slice(3).map((task,i)=>taskCard(task,i+3,'independent')).join('')}</div>${next?`<p class="next"><a href="#lesson/${next.id}">Следующая тема: ${esc(next.title)} →</a></p>`:''}`;
 const chapter=isFinance(lesson)?16:entryFor(lesson.exam)?.number;
 if(lesson.id==='param-system'&&root.self===root.top&&root.location.protocol!=='file:'){
  main.querySelector('.actions').insertAdjacentHTML('beforeend',`<a class="button quiet" href="${parameterSchool}#system">На графике · когда три точки, а когда четыре?</a>`);
 }
 if(Number.isInteger(chapter) && chapter>=13 && chapter<=19 && root.self===root.top){
  const lab=chapter===19?'<a href="/books/ege/profile-19.html">Синие и красные карточки</a>':
   chapter===13?'<a href="/books/ege/profile-13.html">Отбор корней на окружности</a>':'';
  main.querySelector('.actions').insertAdjacentHTML('afterend',
   `<p data-ege-book><a href="/books/ege/profile.html#try${chapter}">Книга · самостоятельная попытка №${chapter}</a>${lab?' · '+lab:''}</p>`);
 }
 if(isFinance(lesson))return;
 const stereoRoute=lesson.exam===15&&stereoRoutes.find(r=>r.id===lesson.id);
 if(stereoRoute)main.querySelector('h1').insertAdjacentHTML('afterend',`<section class="panel" aria-label="Маршрут стереометрии"><p><a href="${spaceCourse}#route">Мой маршрут №14 · 12 этапов</a></p><p><strong>Первый ход:</strong> ${esc(stereoRoute.first)}</p><p>${stereoSpaceLinks(stereoRoute)}</p><p>Если не получается: ${stereoPrep(stereoRoute)}</p><p><a href="${groupURL(15)}">← Вся карта маршрутов стереометрии</a></p></section>`);
 if(numberLab){numbers.session(main,lesson);mountSkills(lesson.exam);workshopLink(lesson,true);return;}
 if(lesson.exam===18)root.PlaneRoute17?.lesson(main,lesson);
 mountSkills(lesson.exam,lesson);
 const lab=document.getElementById('model-lab');
 if(!hasEquationLab&&!root.ProfilePartTwoLabs){lab.hidden=true;return;}
 lab.addEventListener('toggle',()=>{
  if(!lab.open||labCleanup)return;
  const host=document.getElementById('model-lab-content');
  labCleanup=hasEquationLab?equationLabs.mount(host,lesson.id,{storage}):root.ProfilePartTwoLabs.mount(host,lesson.exam,{storage});
 });
 if(hasEquationLab && root.location.hash.split('/')[2]==='model')lab.open=true;
}
function taskCard(task,i,mode){const r=store.read(task.id);if(task.proofPlan&&r.constructionStep>0&&!r.completed)mode="guided";return `<a class="task-link" href="${taskURL(task.id,mode)}"><strong>Условие ${i+1}</strong><small>${i<3?'Учимся решать':'Проверяем себя'}</small>${status(task,store.read(task.id))}</a>`;}
function resetStepDescription(){
 const input=document.getElementById('step-answer');
 if(!input)return;
 if(document.getElementById('step-advice'))input.setAttribute('aria-describedby','step-advice');
 else input.removeAttribute('aria-describedby');
}
function feedback(text,kind='',local=false){
 const box=document.getElementById('feedback');
 if(!box)return;
 const step=local&&document.getElementById('step-form');
 if(step){
  step.append(box);
  const input=document.getElementById('step-answer');
  input.setAttribute('aria-describedby',document.getElementById('step-advice')?'feedback step-advice':'feedback');
 }else if(box.closest('#step-form')){
  resetStepDescription();
  document.getElementById('final-form').after(box);
 }
 box.className='feedback '+kind;box.hidden=false;box.textContent=text;
 return box;
}
function nearby(element){
 element?.focus({preventScroll:true});
 element?.scrollIntoView?.({block:'nearest'});
}
function bind(id,event,fn){document.getElementById(id)?.addEventListener(event,fn);}
function bindSubmit(id,fn){
 const form=document.getElementById(id);let pending=false;
 form?.addEventListener('submit',async event=>{
  event.preventDefault();
  if(pending||!form.isConnected)return;
  pending=true;const button=form.querySelector('button[type="submit"]');button.disabled=true;
  try{await fn(event);}finally{pending=false;button.disabled=button.dataset.syncBlocked==='true';}
 });
}
function recentTrace(r,review){if(!r.attempts.length)return '';const first=r.attempts[0],last=r.attempts[r.attempts.length-1];return `<details class="history"><summary>Первая попытка и последнее исправление</summary><dl><dt>Первая отправка</dt><dd>${esc(first.answers.join('; '))} · ${first.correct?'верно':'нужна проверка'} · ${first.helped?'с опорой':'без подсказки'}</dd><dt>Последняя отправка</dt><dd>${esc(last.answers.join('; '))} · ${last.correct?'верно':'нужна проверка'} · ${last.coached?'с подсказкой при повторной ошибке':last.helped?'с опорой':'без подсказки'}</dd></dl><p>Отправок: ${r.attemptCount}. Сохраняются первая и последние 59 отправок этого условия.</p>${review?'<p id="proof-help-history" hidden></p>':''}</details>`;}
const {normalizedProof,currentProofChecks}=API;
function reviewCount(review,r){
 const checks=currentProofChecks(r);
 return review.criteria.reduce((count,_,i)=>count+Number(checks.includes(i)),0);
}
function parameterProofView(review,r,nextLink){
 const catalog=root.ProfileAlphabetCatalog,skill=catalog?.index['parameter-methods']?.skills[review.skill];
 const back=(root.MathExamTrainerOffline?'/ege-profil/part-two/':root.location.pathname)+root.location.search+root.location.hash;
 const skillLink=skill&&root.self===root.top?`<p><a id="proof-skill" href="${esc(catalog.href('parameter-methods',review.skill,19,back))}">${esc(skill.title)} →</a></p>`:'';
 const {example}=review;
 return `<p id="proof-review-instruction" class="caption"></p>
  <details id="proof-review" hidden>
   <summary>Критерии самопроверки</summary>
   <p>Отметьте пункты, для которых нашли довод в своём тексте. Остальные можно дописать после подсказки.</p>
   <ol class="proof-review-list">${review.criteria.map(([title,criterion,hint],i)=>`
    <li>
     <label><input type="checkbox" data-proof-check="${i}" disabled><span><strong>${esc(title)}</strong>${esc(criterion)}</span></label>
     <details data-proof-help="${proofHintStart+i}"><summary aria-label="Подсказка к пункту «${esc(title)}»">Подсказка</summary><p class="hint">${esc(hint)}</p></details>
    </li>`).join('')}
   </ol>
   <p id="proof-review-count" class="caption" role="status"></p>
   <details class="proof-example" data-proof-help="${proofExampleHint}">
    <summary>Сравнить рассуждения на других данных</summary>
    <p>${esc(example.task)}</p>
    <p><strong>Неполный довод.</strong> ${esc(example.incomplete)}</p>
    <p><strong>Исправленный довод.</strong> ${esc(example.revised)}</p>
   </details>
   ${skillLink}${!r.completed&&nextLink?`<p>${nextLink}</p>`:''}
  </details>`;
}
function proofView(task,r,review,nextLink,blind,currentSet){
 if(!task.proof)return '';
 const draftNote=blind?'Критерии появятся после верного ответа и записи своего обоснования.':'Запишите хотя бы один довод, чтобы отметить пункты.';
 const note=`<p id="proof-needs-draft" class="caption">${draftNote}</p>`;
 const criteria=review?parameterProofView(review,r,nextLink):`
  <p id="proof-sync-warning" class="caption" role="status" hidden>Обоснование изменилось в другой вкладке. Можно скопировать текст на экране или открыть сохранённый вариант.</p>
  <button type="button" id="proof-open-saved" class="button quiet" hidden>Открыть сохранённое обоснование</button>
  ${blind?note:''}
  ${blind&&!currentSet?'':`<details class="proof-criteria"${blind?' hidden':''}>
   <summary>Критерии самопроверки</summary>
   ${blind?'':note}
   <div class="checklist">${task.proof.criteria.map((c,i)=>`<label><input type="checkbox" data-proof-check="${i}" disabled><span>${c}</span></label>`).join('')}</div>
  </details>`}`;
 return `<section class="panel" aria-labelledby="proof-heading"><h2 id="proof-heading">Ваше обоснование</h2><p>${task.proof.prompt}</p><label class="field"><span>Запишите ход решения</span><textarea id="proof-draft" maxlength="12000" placeholder="Почему выбранный способ работает? Какие ограничения проверены?"></textarea></label>${criteria}<p class="proof-status"><strong>Обоснование требует проверки.</strong> ${blind?'Тренажёр сверяет множество решений. Полноту обоснования оценивает учитель. Ваши отметки служат для самопроверки.':review?'Ответы сверяет тренажёр. Полноту доводов оцениваете вы по своему тексту.':'Галочки — ваша самопроверка; они не подтверждают правильность доказательства автоматически.'}</p></section>`;
}
function updateProofReview(review,r,staleDraft,ready){
 const reviewPanel=document.getElementById('proof-review'),instruction=document.getElementById('proof-review-instruction');
 const attempted=hasFinalAttempt(r);
 reviewPanel.hidden=!ready;
 if(!ready)reviewPanel.open=false;
 instruction.hidden=ready;
 instruction.textContent=staleDraft?'Обоснование изменилось в другой вкладке. Можно скопировать текст на экране или открыть сохранённый вариант.':attempted?'Запишите хотя бы один довод, чтобы открыть критерии.':'Отправьте ответы и запишите свой довод, чтобы открыть критерии.';
 const jump=document.getElementById('proof-jump');
 jump.hidden=!attempted&&!staleDraft;
 jump.textContent=staleDraft?'Открыть сохранённое обоснование':ready?'К критериям обоснования':'Записать обоснование';
 document.getElementById('proof-review-count').textContent=staleDraft?'Сверка приостановлена до открытия сохранённого довода.':`Вы отметили ${reviewCount(review,r)} из ${review.criteria.length} пунктов.`;
 const history=document.getElementById('proof-help-history');
 if(history){
  const opened=review.criteria.flatMap(([title],i)=>r.hints.includes(proofHintStart+i)?[title]:[]);
  if(r.hints.includes(proofExampleHint))opened.push('пример на других данных');
  if(r.hints.includes(proofSkillHint))opened.push('упражнение из карты навыков');
  history.hidden=!opened.length;
  history.textContent=opened.length?`Помощь к обоснованию — ${opened.join(', ')}.`:'';
 }
}
function bindProof(task,review,r,isCurrent,conflictingDraft,blind=false){
 const criteria=blind&&main.querySelector('.proof-criteria');
 function mayReview(record){
  if(!blind)return true;
  const last=record.attempts.findLast(a=>a.kind==='final');
  return !!criteria&&last?.correct&&last.answers.length===1&&last.answers[0]===record.drafts.openFinal?.trim()&&
   last.answers[0]===document.getElementById('final-0').value.trim();
 }
 const draft=document.getElementById('proof-draft');
 if(!draft)return;
 const inputs=main.querySelectorAll('[data-proof-check]');
 const syncWarning=document.getElementById('proof-sync-warning');
 const openSaved=document.getElementById('proof-open-saved');
 const needsDraft=document.getElementById('proof-needs-draft');
 let savedProof=r.drafts.proof;
 draft.value=conflictingDraft??savedProof;
 draft.readOnly=conflictingDraft!==null;
 function captureProofConflict(storedProof){
  if(!draft.isConnected)return null;
  const visible=draft.value,stored=normalizedProof(storedProof);
  const conflict=draft.readOnly||stored!==normalizedProof(savedProof);
  return conflict&&normalizedProof(visible)!==stored?visible:null;
 }
 function refresh(record){
  if(!isCurrent()||!draft.isConnected)return;
  const stored=normalizedProof(record.drafts.proof),shown=normalizedProof(draft.value);
  const staleDraft=stored!==normalizedProof(savedProof)||(draft.readOnly&&shown!==stored);
  if(!staleDraft&&shown!==stored)return;
  const ready=!staleDraft&&!!shown&&(!review||hasFinalAttempt(record))&&mayReview(record);
  if(criteria){
   criteria.hidden=!ready;
   if(!ready)criteria.open=false;
  }
  const checks=ready?currentProofChecks(record):[];
  draft.readOnly=staleDraft;
  inputs.forEach(input=>{input.disabled=!ready;input.checked=checks.includes(Number(input.dataset.proofCheck));});
  if(review)updateProofReview(review,record,staleDraft,ready);
  else{
   syncWarning.hidden=!staleDraft;
   openSaved.hidden=!staleDraft;
   needsDraft.hidden=ready||staleDraft;
  }
 }
 bind('proof-draft','input',event=>{
  if(draft.readOnly)return;
  const value=event.target.value;
  store.patch(task.id,record=>{
   const stored=normalizedProof(record.drafts.proof);
   if(stored!==normalizedProof(savedProof))return false;
   if(stored!==normalizedProof(value)){
    record.proofChecks=[];
    delete record.proofReviewSnapshot;
   }
   record.drafts.proof=value;
   savedProof=value;
  }).then(refresh);
 });
 inputs.forEach(input=>input.addEventListener('change',()=>{
  const index=Number(input.dataset.proofCheck),checked=input.checked;
  const proof=normalizedProof(draft.value);
  store.patch(task.id,record=>{
   if(!proof||!mayReview(record)||normalizedProof(savedProof)!==proof||normalizedProof(record.drafts.proof)!==proof||(review&&!hasFinalAttempt(record)))return false;
   const checks=currentProofChecks(record);
   if(checked===checks.includes(index))return false;
   record.proofChecks=checked?[...checks,index]:checks.filter(i=>i!==index);
   if(record.proofChecks.length)record.proofReviewSnapshot={proof,checks:[...record.proofChecks]};
   else delete record.proofReviewSnapshot;
  }).then(refresh);
 }));
 async function restoreDraft(){
  await store.flush();
  if(!isCurrent()||!draft.isConnected)return false;
  const saved=store.read(task.id);
  if(!draft.readOnly&&normalizedProof(saved.drafts.proof)===normalizedProof(savedProof))return false;
  draft.value=savedProof=saved.drafts.proof;
  refresh(saved);
  draft.focus();
  return true;
 }
 bind('proof-open-saved','click',restoreDraft);
 refresh(r);
 const hooks={refreshProof:refresh,captureProofConflict};
 if(!review)return hooks;
 function recordHelp(index){
  return store.patch(task.id,record=>{
   record.helped=true;
   if(!record.hints.includes(index))record.hints.push(index);
  }).then(refresh);
 }
 bind('proof-jump','click',async()=>{
  if(await restoreDraft()||!isCurrent()||!draft.isConnected)return;
  const panel=document.getElementById('proof-review');
  if(panel.hidden)draft.focus();
  else{panel.open=true;panel.querySelector('summary').focus();}
 });
 main.querySelectorAll('[data-proof-help]').forEach(details=>{
  details.querySelector('summary').addEventListener('click',()=>{
   if(!details.open)recordHelp(Number(details.dataset.proofHelp));
  });
 });
 bind('proof-skill','click',async event=>{
  const href=event.currentTarget.href,save=recordHelp(proofSkillHint);
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  await save;
  await store.flush();
  if(isCurrent())root.location.assign(href);
 });
 bind('proof-skill','auxclick',event=>{
  if(event.button===1)recordHelp(proofSkillHint);
 });
 return hooks;
}
function nextPractice(lesson,task){
 return practiceChoice(lesson,task.id)?.task;
}
function practiceLink(task){return task?`<a class="button" href="${taskURL(task.id,'independent')}">Другое условие самостоятельно →</a>`:'';}
function parameterPracticeLink(lesson,task){return practiceLink(task)||`<a class="button quiet" href="#lesson/${lesson.id}">Выбрать условие для повторения →</a>`;}
function completion(item,r,mode,nextIndependent,review,equation){
 if(!r.completed)return '';
 if(equation&&!equation.fields.every(field=>API.equationCheck(r,field.key)==='correct')){
  return '<section class="panel complete" id="historical-completion"><h2>Ранее решённое условие</h2><p>Прежний результат сохранён. Проверьте текущую запись в новых полях.</p></section>';
 }
 const {lesson,task,index}=item;
 const sequence=lessonSequence(lesson),nextTask=lesson.tasks[index+1],nextLesson=sequence[sequence.indexOf(lesson)+1];
 const offerFresh=mode!=='independent'||r.helped||inequality(task)&&correctedWithoutHelp(r);
 const nextLink=review?parameterPracticeLink(lesson,nextIndependent):
  nextIndependent&&offerFresh?practiceLink(nextIndependent):
  nextTask?`<a class="button" href="${taskURL(nextTask.id,modeFor(index+1))}">Следующее условие →</a>`:
  nextLesson?`<a class="button" href="#lesson/${nextLesson.id}">Следующая тема →</a>`:'';
 return `<section class="panel complete" id="completion"><h2>Ответы приняты</h2><p>${inequality(task)?inequalityStatus(r)+'. Принят ответ, обоснование проверит учитель.':correctedWithoutHelp(r)?'Ответ исправлен самостоятельно после первой попытки.':r.independent?'Вычислительная часть решена самостоятельно.':'Это работа с опорой или повтор учебного условия.'}${root.MathExamBridge?.enabled()?' Обоснование требует сверки.':task.proof&&!inequality(task)?' Письменное обоснование требует проверки.':''}</p><div class="actions">${lesson.exam===20&&root.Profile19Route?root.Profile19Route.after(lesson,r,mode,nextLink):nextLink}<a class="button quiet" href="${lessonGroupURL(lesson)}">Все темы · ${esc(lessonLabel(lesson))}</a></div>${!nextIndependent?'<p class="caption">Новые самостоятельные условия этой темы закончились. Повтор знакомого условия не увеличивает счётчик.</p>':''}</section>`;
}
function equationFeedback(status){
 if(status==='correct')return 'Ответ верен.';
 const text=[];
 if(status.startsWith('missing'))text.push('В ответе не хватает решений.');
 if(status.includes('extra')){
  if(status.endsWith('outside-interval'))text.push('Есть корень вне промежутка или на исключённой границе.');
  else if(status.endsWith('outside-domain'))text.push('Один из ответов нарушает область определения.');
  else if(status.endsWith('not-root'))text.push('Одно из чисел не решает исходное уравнение.');
  else text.push('В ответе есть лишние решения.');
 }
 return text.join(' ');
}
function earlierEquationDraft(task,record){
 const own=record.drafts.final.flatMap((value,index)=>value.trim()&&task.final[index]?
  [`<p>${esc(task.final[index].label)} · ${esc(value)}</p>`]:[]);
 if(record.drafts.openFinal?.trim())own.push(`<p>${esc(record.drafts.openFinal)}</p>`);
 return own.length?`<details class="earlier-equation"><summary>Мои ответы из прежней формы</summary>${own.join('')}</details>`:'';
}
function bindEquationForm(equation,context){
 const {item,mode,viewVersion,isCurrent,record,priorConflict,independentEligible,proofBindings}=context;
 const id=item.task.id;
 const fields=equation.fields.map((descriptor,index)=>({descriptor,input:document.getElementById('final-'+index),
  message:document.getElementById('equation-result-'+index)}));
 const entries=callback=>Object.fromEntries(fields.map(({descriptor,input})=>[descriptor.key,callback(descriptor,input)]));
 let observed=entries(descriptor=>API.equationDraft(record,descriptor.key));
 let blocked=!!priorConflict;
 const visible=()=>entries((_,input)=>input.value);
 const conflictButton=document.getElementById('equation-open-saved');
 const conflictNotice=document.getElementById('equation-sync-warning');
 function show(record){
  if(!isCurrent())return;
  conflictNotice.hidden=conflictButton.hidden=!blocked;
  for(const {descriptor,input,message} of fields){
   const matches=input.value===API.equationDraft(record,descriptor.key);
   const status=matches?API.equationCheck(record,descriptor.key):'';
   input.readOnly=blocked;
   input.setAttribute('aria-invalid',String(!!status&&status!=='correct'));
   message.textContent=equationFeedback(status);
  }
  const button=document.querySelector('#final-form button[type="submit"]');
  if(blocked){button.dataset.syncBlocked='true';button.disabled=true;}
  else if(button.dataset.syncBlocked){delete button.dataset.syncBlocked;button.disabled=false;}
 }
 function refreshEquation(record){
  if(!isCurrent())return;
  if(Object.entries(observed).some(([key,value])=>API.equationDraft(record,key)!==value))blocked=true;
  show(record);
 }
 if(priorConflict)for(const {descriptor,input} of fields)input.value=priorConflict[descriptor.key]??input.value;
 for(const {descriptor,input} of fields)input.addEventListener('input',async()=>{
  if(blocked)return;
  const key=descriptor.key,before=observed[key],value=input.value;
  observed[key]=value;
  const updated=await store.patch(id,state=>{
   if(blocked)return false;
   const change=API.updateEquationDraft(state,{[key]:before},{[key]:value});
   if(change==='conflict')blocked=true;
   return change==='updated';
  });
  show(updated);
 });
 conflictButton.addEventListener('click',async()=>{
  await store.flush();
  if(!isCurrent())return;
  const saved=store.read(id);
  observed=entries(descriptor=>API.equationDraft(saved,descriptor.key));
  for(const {descriptor,input} of fields)input.value=observed[descriptor.key];
  blocked=false;
  show(saved);
  fields[0].input.focus();
 });
 bindSubmit('final-form',async()=>{
  const raw=visible(),expected={...observed};
  const parser=root.ProfileEquationAnswers;
  const results=fields.map(({descriptor})=>parser.compare(parser.parse(raw[descriptor.key],descriptor.type),equation.answer));
  const invalid=results.findIndex(result=>!result.recognized);
  let outcome='format';
  const updated=await store.patch(id,state=>{
   if(blocked){outcome='conflict';return false;}
   const change=API.updateEquationDraft(state,expected,raw);
   if(change==='conflict'){blocked=true;outcome='conflict';return false;}
   if(invalid!==-1)return change==='updated';
   const statuses=Object.fromEntries(fields.map(({descriptor},index)=>[descriptor.key,results[index].status]));
   outcome=store.finishEquation(state,raw,statuses,{mode,independentEligible});
   return change==='updated'||outcome==='correct'||outcome==='wrong';
  });
  if(!isCurrent())return;
  if(outcome==='conflict'){show(updated);conflictButton.focus();return;}
  for(const {descriptor} of fields){
   const key=descriptor.key;
   if(observed[key]===expected[key])observed[key]=raw[key];
  }
  show(updated);
  if(fields.some(({descriptor,input})=>input.value!==raw[descriptor.key]))return;
  if(invalid!==-1){
   fields.forEach(({input},index)=>{if(!results[index].recognized)input.setAttribute('aria-invalid','true');});
   const {input,descriptor}=fields[invalid],result=results[invalid];
   const message=result.reason==='empty'?'Заполните поле. Пустой ввод не заменяет ∅.':
    result.reason==='complexity'?'Упростите запись и повторите проверку.':'Проверьте формат записи. '+descriptor.format;
   feedback(message,'error');
   input.focus();
   return;
  }
  if(outcome==='correct'||outcome==='duplicate'){
   root.MathExamBridge?.mark('profile:written:'+id,'correct',{proof:true,assisted:!!updated.helped,
    corrected:updated.attempts.some(a=>a.kind==='final'&&!a.correct)});
   await taskView(item,mode,viewVersion);
   if(!isCurrent())return;
   feedback('Ответы верны. Обоснование требует сверки. Сохраните обоснование и проверьте его с преподавателем.','ok');
   document.getElementById('completion')?.scrollIntoView?.({block:'nearest',behavior:'auto'});
   return;
  }
  root.MathExamBridge?.mark('profile:written:'+id,'neutral');
  feedback('Проверьте поля с замечаниями. Результаты каждого ответа сохранены.','error');
  const trace=document.getElementById('equation-trace'),opened=trace.querySelector('details')?.open;
  trace.innerHTML=recentTrace(updated);
  if(opened)trace.querySelector('details').open=true;
  proofBindings?.refreshProof(updated);
 });
 show(record);
 return {refreshEquation,captureEquationConflict:()=>blocked?visible():null};
}
function proofFigure(figure){
 return figure?`<figure class="diagram solution-figure">${figure.diagram}<figcaption>${esc(figure.caption)}</figcaption></figure>`:'';
}
function constructionIndex(task,record){
 // Calculation drafts saved before the proof activity stay intact.
 // Only the explicit construction counter proves a choice was made.
 if(!task.proofPlan&&(record.solvedSteps.length||record.drafts.steps[0]?.trim()))return task.construction.length;
 return record.constructionStep||0;
}
function constructionForm(task,record){
 const index=constructionIndex(task,record),item=task.construction[index];
 if(!item)return '';
 return `<section class="panel" data-construction="${index}"><p class="eyebrow">Пункт а) · довод ${index+1} из ${task.construction.length}</p><h2 tabindex="-1" data-proof-question>${esc(task.constructionTitle||'Построим линейный угол')}</h2>${index&&task.construction[index-1].why?`<p class="feedback ok">${esc(task.construction[index-1].why)}</p>`:''}${proofFigure(item.figure)}<p>${esc(item.prompt)}</p><div class="actions">${item.choices.map((choice,i)=>`<button type="button" data-ray="${i}">${esc(choice)}</button>`).join('')}</div><p role="status" data-ray-feedback></p></section>`;
}
function workshopLink(lesson,inLesson=false){
 if(!root.Profile19Explore)return;
 const trail=document.createElement('div');
 trail.className='n19-choices x-book';
 trail.innerHTML='<a href="#work19">Практикум №19 · все опыты и задачи →</a>';
 if(lesson.id==='numbers-extremum'&&inLesson)trail.insertAdjacentHTML('afterbegin','<a href="#work19/explore/D1">Ещё один опыт с оценкой · жетоны</a>');
 (main.querySelector('#model-lab')||main.lastElementChild)?.after(trail);
}
function inequalityStepAdvice(task,i,value,followup){
 const {kind,a,b,c,r,bad}=task.meta,n=root.ProfileCheck.number(value);
 const step=task.steps[i];
 const cue=followup?task.followup.retry[i]:step.hint;
 let problem='';
 if(kind==='rational-repeated'){
  if(i===0&&(n===a||n===b))problem='Вы нашли нуль числителя. Деление запрещает нуль знаменателя.';
  if(i===1&&n===c)problem='При этом x дробь не определена. Нужен нуль числителя.';
  if(i===1&&n===b)problem='Этот множитель входит в первой степени. Его знак меняется.';
  if(i===2&&n===a)problem='Вы записали x. Требуется значение дроби в этой точке.';
  if(i===3&&n===a)problem='Это отдельное решение. Левый луч заканчивается раньше.';
 }
 if(kind==='exponential-inequality'&&i<2&&check(task.steps[1-i].answers,value))problem='Это второй из двух корней. Сверьте их порядок.';
 if(kind==='fixed-log-inequality'&&(i===0&&n===c||i===1&&n===a))problem=i?'Это нуль числителя.':'Это нуль знаменателя.';
 if(kind==='variable-log-inequality'&&i===0&&n===a)problem='При таком x основание равно нулю.';
 if(kind==='variable-log-inequality'&&i===1&&n===a+1)problem='При таком x основание равно единице. Теперь проверяется аргумент.';
 if(kind==='radical-inequality'&&(i===1&&n===r||i===2&&n===bad))problem='Найден другой корень квадратного уравнения.';
 if(kind==='cancelled-inequality'&&i===1&&n===a)problem='Вы назвали запрет знаменателя. Он не обязательно совпадает с границей луча.';
 return problem?problem+' '+cue:cue;
}
function inequalityFieldAdvice(task,i,value,followup){
 const {kind,a,c,bad}=task.meta,n=root.ProfileCheck.number(value);
 const hint=followup?task.followup.fields[i]:task.finalHints[i];
 if(kind==='rational-repeated'&&i===1&&n===c)return 'В этой точке знаменатель равен нулю. '+hint;
 if(kind==='rational-repeated'&&i===2&&n===a)return 'Вы записали отдельное решение вместо границы луча. '+hint;
 if(kind==='radical-inequality'&&i===1&&n===bad)return 'При этом x правая часть отрицательна. '+hint;
 if(kind==='fixed-log-inequality'&&i===0&&/[=≤≥]/.test(value))return 'Аргумент не может равняться единице, так как числитель и знаменатель отличаются на постоянную величину. '+hint;
 return hint;
}
function parameterStepError(task,index,value){
 const {family,h,k,m,r,R,R2}=task.meta;
 const is=n=>check([n],value);
 switch(family){
  case 'linear':
   if(index===0&&is(-r))return 'Это нуль второго множителя в правой части. Проверьте множитель перед x.';
   if(index===1&&is(r))return 'Это случай, когда нельзя делить на коэффициент. Сейчас ищем границу положительности x.';
   if(index===2&&is(-r))return 'Здесь x равен нулю. Проверьте другой случай, когда исчезает коэффициент при x.';
   break;
  case 'positive-roots':
   if(index===1&&is(1-m))return 'Это меньший корень. Найдите второй по сумме корней.';
   if(index===2&&is(0))return 'Это граница по сумме корней. Осталось учесть их различие.';
   break;
  case 'modules':
   if(index===0&&is(h))return 'Это расстояние от нуля до одного конца отрезка. Учтите оба расстояния.';
   if(index===1&&is(2))return 'У отрезка два конца. Проверьте при x = 0 точку между ними.';
   if(index===2&&is(1))return 'Сумма модулей не меняется при замене x на −x. Проверьте вторую ветвь.';
   break;
  case 'hole':
   if(index===1&&is(h))return 'Это запрещённое x. Теперь нужен соответствующий параметр a.';
   if(index===2&&is(2*h))return 'Это выколотая точка. Граница положительности возникает при x = 0.';
   break;
  case 'tangent':
   if(index===1&&is(R2))return 'Это квадрат радиуса. Чем квадрат параметра отличается от него?';
   if(index===2&&is(2*R2))return 'Это квадрат параметра. Нужен сам параметр.';
   if(index===2&&is(-2*k))return 'Это одно из двух значений a. Сейчас требуется положительное.';
   break;
  case 'system':
   if(index===0&&is(1))return 'Одно значение даёт t = 0. В этом шаге t положительно.';
   if(index===1&&is(R))return 'Это верхняя точка окружности. Сейчас нужна нижняя.';
   if(index===2&&is(0))return 'Нулевой корень уже учтён. Остался второй корень.';
   if(index===3&&is(R*R))return 'Здесь один корень нулевой. Для границы двух разных корней ищите случай их совпадения.';
   if(index===4&&is(-R))return 'Это параметр для трёх точек. Сейчас изучаем только знак суммы.';
   if(index===5&&is(2*R*R))return 'Это граница по дискриминанту. Теперь нужно положительное произведение.';
   if(index===6&&is(-R))return 'На этом конце один из двух корней нулевой. Интервал открытый.';
 }
 return '';
}
function guidedView(task,r,lesson){
 if(task.construction){const form=constructionForm(task,r);if(form)return form;}
 const stepIndex=r.solvedSteps.length,step=task.steps[stepIndex];
 const retry=step?.revisit&&r.attempts.some(a=>a.kind==='step-'+stepIndex&&!a.correct);
 const advice=step&&r.hints.includes(stepIndex)?(retry?step.revisit:(numbers?.has(lesson)&&numbers.hint(task,stepIndex))||step.hint):'';
 const cue=advice?`<div class="hint" id="step-advice" tabindex="-1"><p data-method-question>${advice}</p></div>`:'';
 return `<section class="panel"><h2>Решение по шагам</h2>${r.solvedSteps.length?`<ol class="steps">${r.solvedSteps.map(i=>`<li class="step-done">${task.steps[i].prompt}<br><strong>${task.steps[i].explanation}</strong></li>`).join('')}</ol>`:''}${step?`<form id="step-form">${task.construction?proofFigure(task.calculationFigures?.[stepIndex]||(stepIndex===1?task.angleQuestionFigure:task.solutionFigures[stepIndex])):''}<p class="eyebrow">Шаг ${stepIndex+1} из ${task.steps.length}</p><label class="field"><span>${step.prompt}</span><input id="step-answer" type="text" maxlength="500" autocomplete="off" value="${esc(r.drafts.steps[stepIndex]||'')}"${cue?' aria-describedby="step-advice"':''}></label>
 <div class="actions"><button type="submit">Проверить шаг</button><button type="button" id="step-hint" class="quiet">${cue?'К подсказке':'Нужна подсказка'}</button></div></form>${cue}`:'<p class="feedback ok">Шаги пройдены. Теперь соберите итоговые ответы ниже.</p>'}</section>`;}
// Special equation, union and number-theory checkers have their own help.
// In ordinary multipart tasks the cue belongs to one field, not to the whole lesson.
function fieldHelp(fields,hints){
 return `<section id="field-help" class="hint" aria-label="Подсказки к ответам" hidden>
  ${fields.length>1?`<div class="actions">${fields.map((f,i)=>`<button class="quiet" type="button" data-cue="${i}" aria-label="Поле ${i+1}. ${esc(f.label)}">Поле ${i+1}</button>`).join('')}</div>`:''}
  ${hints.map((hint,i)=>`<div id="field-help-${i}" hidden><strong>${esc(fields[i].label)}</strong><p>${esc(hint)}</p></div>`).join('')}
  <button class="quiet" id="field-back" type="button">К моему ответу</button>
 </section>`;
}
function selectFieldHelp(i,focus){
 const panel=document.getElementById('field-help');
 if(!panel)return;
 panel.hidden=false;
 panel.querySelectorAll('[data-cue]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.cue===i)));
 for(const field of main.querySelectorAll('input[data-final]')){
  const id='field-help-'+field.dataset.final,selected=+field.dataset.final===i;
  document.getElementById(id).hidden=!selected;
  if(selected)field.setAttribute('aria-describedby',id);
  else field.removeAttribute('aria-describedby');
 }
 const back=document.getElementById('field-back');
 back.onclick=()=>nearby(document.getElementById('final-'+i));
 if(focus){
  const note=document.getElementById('field-help-'+i);
  note.tabIndex=-1;nearby(note);
 }
}
async function taskView(item,mode,viewVersion=routeVersion,previous=active){
 if(viewVersion!==routeVersion)return;
 const {lesson,index}=item;
 const isNumber=numbers?.has(lesson);
 const plane=lesson.exam===18,planeBlind=plane&&mode==='independent';
 const noMethod=isNumber&&mode==='independent';
 const task=noMethod?numbers.independent(item.task):item.task;
 const sameTask=previous?.item.task.id===task.id;
 const captureProofConflict=sameTask?previous.captureProofConflict:null;
 const priorEquationConflict=sameTask?previous.captureEquationConflict?.()??null:null;
 active={item,mode,captureProofConflict,captureEquationConflict:()=>priorEquationConflict};
 if(mode!=='independent')await store.patch(task.id,r=>{r.helped=true;});
 if(viewVersion!==routeVersion)return;
 const isCurrent=()=>viewVersion===routeVersion&&active?.item.task.id===task.id&&active.mode===mode;
 const r=store.read(task.id),displayedStep=r.solvedSteps.length,independentEligible=index>=3;
 const conflictingDraft=captureProofConflict?.(r.drafts.proof)??null;
 const equation=root.ProfileEquationFields?.forTask(lesson,task,mode,independentEligible);
 const examPractice=mode==='independent' && equation?.answer.type==='finite-pi' && root.location.hash.endsWith('/trig-exam');
 const returnURL=planeBlind?'#fipi/2027/17':examPractice?'#fipi/2027/13/school/exam':'#lesson/'+lesson.id;
 const backLabel=planeBlind?'К маршруту № 17':noMethod?'К теме':examPractice?'К самостоятельным работам':lesson.title;
 const taskTitle=planeBlind?'Самостоятельная задача № 17':noMethod?'Самостоятельная задача №19':examPractice?'Самостоятельная работа №13':lesson.title;
 const proofTask=planeBlind?{...task,proof:{...task.proof,prompt:'Сначала запишите пункт а). Обоснуйте каждый переход. Затем решите б) и отметьте, где использован результат а), или приведите независимый способ.'}}:examPractice?{...task,proof:{prompt:'Запишите решение обоих пунктов и обоснуйте полноту ответа.',criteria:[
  'Каждый переход обоснован с учётом его условий.',
  'Записаны все решения исходного уравнения.',
  'Для каждого выбранного угла показано, почему он входит в промежуток. Обосновано, почему других подходящих углов нет.'
 ]}}:task;
 const is15=inequality(task),blind=is15&&mode==='independent';
 const free=!equation&&mode==='independent'&&(independentEligible||blind);
 const setFields=free&&API.independentSet?.(task);
 const openFinal=setFields?.[0]||(free?task.independentFinal:null);
 const previousSet=blind&&r.attempts.findLast(a=>a.kind==='final');
 const sameAnswer=previousSet?.answers?.length===1&&previousSet.answers[0]===r.drafts.openFinal?.trim();
 const currentSet=!blind||!!(sameAnswer&&previousSet.correct);
 const lastIssue=blind&&sameAnswer&&!previousSet.correct?API.openAnswer(openFinal,r.drafts.openFinal):null;
 const activeAdvice=lastIssue?.next;
 const presentDiagram=task.diagram&&(!setFields||r.hints.includes(99)||r.solution);
 const proofPrompt=setFields&&lesson.id==='param-linear'&&r.completed?
  'Сравните случаи a = '+String(task.final[0].answers[0]).replace('-','−')+' и a = '+task.final[1].answers[0]+'. Сколько положительных решений у исходного уравнения в каждом случае? Обоснуйте ответ для остальных значений a.':
  'Объясните, как нашли все решения и почему других нет.';
 const finalFields=equation?.fields||setFields||(openFinal?[openFinal]:task.final);
 const finalDraft=equation?finalFields.map(field=>API.equationDraft(r,field.key)):openFinal?finalFields.map((_,i)=>i?r.drafts.final[i]:r.drafts.openFinal):r.drafts.final;
 const equationHints=equation?(task.hints||task.steps.slice(0,2).map(step=>step.hint)):[];
 const parameterHints=lesson.exam===19&&setFields&&task.finalHints
  ? (setFields.length===2?task.finalHints:[task.finalHints.join(' ')]) : null;
 const fieldHints=parameterHints||(!equation&&!openFinal&&!isNumber&&task.finalHints?.length===finalFields.length?task.finalHints:null);
 const observedFinal=finalFields.map((_,i)=>finalDraft[i]||'');
 let observedStep=r.drafts.steps[displayedStep]||'';
 const earlierDraft=equation?earlierEquationDraft(task,r):openFinal&&r.drafts.final.some((value,i)=>value.trim()&&(!i||finalFields.length===1))?
  `<details class="earlier-final"><summary>Ответы из пошаговой формы</summary>${task.final.map((field,i)=>r.drafts.final[i]?`<p>${esc(field.label)}: ${esc(r.drafts.final[i])}</p>`:'').join('')}</details>`:'';
 const review=proofReviewFor(lesson,task),nextIndependent=review||r.completed?nextPractice(lesson,task):null;
 const parameterCondition=Object.hasOwn(parameterGraphs,lesson.id);
 const graph=mode==='independent'&&independentEligible&&root.ProfileAlphabetCatalog&&root.self===root.top?parameterGraphs[lesson.id]:null;
 const wrongFinal=attempt=>attempt.kind==='final'&&!attempt.correct;
 function offerGraph(record){
  if(!graph||record.completed||record.attempts.filter(wrongFinal).length<2||document.getElementById('parameter-graph-help'))return;
  const actions=document.createElement('div');
  actions.className='actions';
  const button=document.createElement('button');
  button.id='parameter-graph-help';
  button.type='button';
  button.className='quiet';
  button.textContent='Посмотреть подсказку на графике';
  button.addEventListener('click',async()=>{
   button.disabled=true;
   const last=store.read(task.id).attempts.findLast(wrongFinal);
   const fields=setFields&&lesson.id==='param-hole'&&last?.answers.length===1?
    API.holeMistakes(task,last.answers[0]):
    finalFields.flatMap((field,i)=>{
     const value=last?.answers[i]??'';
     const ok=!i&&openFinal?API.openAnswer(field,value).correct:check(field.answers,value);
     return ok?[]:[i+1];
    });
   const href=graphURL(graph,root.location.pathname+root.location.search+root.location.hash,fields.join('')||'12');
   await store.patch(task.id,s=>{if(!s.completed)s.helped=true;});
   await store.flush();
   if(isCurrent())root.location.assign(href);
  });
  actions.append(button);
  document.getElementById('feedback').after(actions);
 }
 main.innerHTML=`<a class="back" href="${blind?lessonGroupURL(lesson):returnURL}">← ${esc(blind?'К проверке №15':setFields?'К теме':backLabel)}</a><p class="eyebrow">${esc(lessonLabel(lesson))} · ${blind?'Неравенства':`условие ${index+1} из ${lesson.tasks.length}`}</p><h1>${esc(setFields?'Самостоятельная задача · '+lessonLabel(lesson):taskTitle)}</h1><nav class="modes" aria-label="Способ работы">${Object.entries(modeLabels).map(([key,label])=>`<a href="${examPractice && key==='independent'?root.location.hash:taskURL(task.id,key)}" ${mode===key?'aria-current="page"':''}>${label}</a>`).join('')}</nav>${mode==='independent'&&(r.helped||!independentEligible)?'<p class="hint">Это знакомое учебное условие или условие с уже открытой помощью. Его повтор не считается новой самостоятельной проверкой.</p>':''}<div class="task-layout"><section class="panel condition"><h2>Условие</h2><div>${equation?.prompt||openFinal?.prompt||task.prompt}</div>${presentDiagram&&!(mode==='guided'&&task.construction&&displayedStep<task.steps.length)?`<div class="diagram">${task.diagram}</div>`:''}${presentDiagram&&!task.construction?'<p class="caption">Рисунок относится к этому условию. Для доказательства используйте данные и свойства, а не измерения по экрану.</p>':''}</section><div class="work">${!task.steps.length&&mode!=='independent'?'<section class="panel"><h2>Работа с опорой</h2><p>Введите свой ответ или откройте подсказку ниже.</p></section>':mode==='guided'?guidedView(task,r,lesson):mode==='plan'?`<section class="panel"><h2>План решения</h2><ol class="steps">${task.steps.map(s=>`<li>${s.prompt}</li>`).join('')}</ol><p class="caption">План — опора. Для самостоятельного зачёта затем откройте другое условие.</p></section>`:''}<section class="panel"><h2>Итоговые ответы</h2><form id="final-form">${finalFields.map((field,i)=>`<label class="field"><span>${field.label}</span><input id="final-${i}" data-final="${i}" type="text" maxlength="500" autocomplete="off" value="${esc(finalDraft[i]||'')}"${equation?` aria-describedby="equation-format-${i} equation-result-${i}"`:openFinal&&!i?' aria-describedby="set-format"':''}></label>${equation?`<p class="caption" id="equation-format-${i}">${esc(field.format)}</p><p class="caption" id="equation-result-${i}" role="status"></p>`:''}`).join('')}${equation?'':`<p class="caption" id="set-format">${openFinal?esc(openFinal.format):isNumber?'Введите целые числа. Обоснование можно записать ниже.':'Можно вводить дроби, π и корни: 3/4, π/6, sqrt(2). Ограничения и формат ответа указаны у поля.'}</p>`}<button type="submit">${(openFinal||equation)&&finalFields.length===1?'Проверить ответ':'Проверить ответы'}</button></form>${equation?'<p id="equation-sync-warning" class="caption" role="status" hidden>Ответы изменились в другой вкладке. Можно скопировать текущий ввод или открыть сохранённый вариант.</p><button id="equation-open-saved" type="button" class="quiet" hidden>Открыть сохранённые ответы</button>':''}${earlierDraft}<div id="feedback" class="feedback" role="status" hidden></div>${review?'<button id="proof-jump" type="button" class="quiet" hidden>К критериям обоснования</button>':''}<div class="actions"><button type="button" id="request-help" class="quiet">Хочу подсказку</button><button type="button" id="show-solution" class="quiet">Открыть разбор</button></div>${fieldHints?(r.hints.includes(99)?fieldHelp(finalFields,fieldHints):''):r.hints.includes(99)?`<p class="hint"${blind?' id="inequality-advice"':''}>${activeAdvice||equationHints[0]||(isNumber&&numbers.hint(task,0))||task.steps[0]?.hint||lesson.goal}</p>${equationHints[1]&&!r.hints.includes(98)?'<button type="button" id="equation-next-hint" class="quiet">Открыть вторую подсказку</button>':''}`:''}${equationHints[1]&&r.hints.includes(98)?`<p class="hint">${equationHints[1]}</p>`:''}${r.solution?`<div class="hint"><h3>Разбор с опорой</h3><ol class="solution-list">${task.solution.slice(0,r.solutionSteps).map((p,i)=>`<li>${p}${proofFigure(task.solutionFigures?.[i])}</li>`).join('')}</ol>${r.solutionSteps<task.solution.length?'<button type="button" id="solution-next" class="quiet">Следующий шаг разбора</button>':''}</div>`:''}${equation?`<div id="equation-trace">${recentTrace(r)}</div>`:review||is15?`<div id="task-trace">${recentTrace(r,review)}</div>`:recentTrace(r)}</section></div></div>${proofView(openFinal?{...task,proof:{...task.proof,prompt:proofPrompt}}:proofTask,r,review,review&&parameterPracticeLink(lesson,nextIndependent),blind,currentSet)}${currentSet?completion(item,r,mode,nextIndependent,review,equation):''}${blind&&!r.helped&&!r.completed?'':`<details class="task-theory"><summary>Теория для этой темы</summary><div class="panel">${lesson.theory.map(p=>`<p>${p}</p>`).join('')}</div></details>${prerequisites(lesson)}`}<p><a href="${lessonGroupURL(lesson)}">Вернуться к темам · ${esc(lessonLabel(lesson))}</a> · <a href="#map">Все задания второй части</a></p>`;
 if(blind){
  document.getElementById('final-form').insertAdjacentHTML('beforebegin','<p class="caption">Самостоятельная проверка. Если повторить ту же ошибку, откроется подсказка. План, разбор и подсказки отмечаются как помощь.</p>');
 }
 if(lesson.exam===15){
  const layout=main.querySelector('.task-layout');
  layout.classList.add('stereo-work');
  const stage=({projection:4,'line-plane':6,dihedral:6,distance:6,section:7,'coordinate-angle':6})[task.meta.kind];
  if(stage)main.querySelector('.back').insertAdjacentHTML('afterend',`<p><a href="${spaceCourse}#route/${stage}">Мой маршрут №14 · проверить этап ${stage}</a></p>`);
  if(task.proofPlan){
   const work=layout.querySelector('.work');
   if(mode==='plan')work.querySelector('.steps')?.insertAdjacentHTML('afterbegin','<li><strong>Пункт а).</strong> '+esc(task.proofPlan)+'</li>');
   if(mode==='guided'){
    const pending=constructionIndex(task,r)<task.construction.length;
    const final=work.querySelector('#final-form');
    if(pending){
     final.hidden=true;
     final.previousElementSibling.textContent='Сначала обоснуйте пункт а)';
     work.querySelector('#request-help').remove();
     work.querySelector('#field-help')?.remove();
    }else{
     work.querySelector('h2').textContent='Пункт б) · вычисления';
     work.insertAdjacentHTML('afterbegin',`<section class="panel" data-proof-outline><h2 tabindex="-1" data-proof-question>Пункт а) · доводы собраны</h2><ol class="steps">${task.construction.map(q=>`<li>${esc(q.why)}</li>`).join('')}</ol><p>Свяжите доводы своими словами. Полноту записи проверит учитель.</p><button class="quiet" type="button" data-write-proof>Записать доказательство</button></section>`);
     work.querySelector('[data-write-proof]').onclick=()=>nearby(document.getElementById('proof-draft'));
    }
   }
  }
  const note=layout.querySelector('.condition>.caption');
  if(note)note.textContent='Размеры бери из условия. Проекция искажает углы и длины.';
 }
 // Книжные QR открывают сразу задание. В №18 одна из микропрактик повторяет условие.
 if(mode==='guided'&&root.self===root.top&&root.location.protocol!=='file:'){
  const number=isFinance(lesson)?16:entryFor(lesson.exam)?.number;
  if(number>=13&&number<=19){
   const first=document.createElement('a');
   first.className='button quiet';
   first.href='../visual-steps/first.html?task='+encodeURIComponent(task.id)+'&number='+number+'#'+number;
   first.textContent=number===18?(task.id==='param-positive-roots-1'?'Первый шаг · задача А повторяет это условие №18':'Тренировка первого шага · №18'):'Первый шаг самостоятельно · другая задача №'+number;
   if(lesson.id==='param-system'){
    main.querySelector('.task-layout').insertAdjacentHTML('afterend',`<div class="actions"><a class="button quiet" href="${parameterSchool}#system">Исследовать на графике три и четыре точки</a><a class="button quiet" href="${parameterSchool}#proof">Как обосновать ответ</a></div>`);
   }
   first.addEventListener('click',async event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    await store.flush();
    if(isCurrent())root.location.assign(first.href);
   });
   if(lesson.exam===15||plane)main.querySelector('.task-layout').after(first);
   else main.querySelector('h1').after(first);
  }
 }
 if(parameterCondition){
  const layout=main.querySelector('.task-layout'),modes=main.querySelector('.modes');
  layout.querySelector('.work').prepend(modes);
 }
 if(plane)root.PlaneRoute17?.task(main,item,mode,r,store);
 if(!isFinance(lesson)&&!examPractice&&!noMethod&&!planeBlind&&!blind)mountSkills(lesson.exam,setFields?undefined:lesson);
 if(lesson.exam===15){
  const modes=main.querySelector('.modes');
  // Keep every mode directly reachable, including when returning from a
  // printed exercise. The compact labels fit side by side on a 320px screen.
  modes.classList.add('space-modes');
  const short={guided:'По шагам',plan:'С планом'};
  for(const link of modes.querySelectorAll('a')){
   const key=link.hash.split('/').pop();
   if(!short[key])continue;
   link.setAttribute('aria-label',modeLabels[key]);
   link.textContent=short[key];
  }
  const skills=modes.querySelector('.profile-skill-entry,.profile-skill-slot');
  if(skills){
   const back=main.querySelector('.back'),row=document.createElement('div');
   row.className='space-tools';
   back.before(row);
   row.append(back,skills);
  }
 }
 if(isNumber){
  if(mode==='guided')workshopLink(lesson);
  if(noMethod&&!r.completed){
   const criteria=main.querySelector('.proof-criteria');
   if(criteria){
    criteria.querySelector('summary').textContent='Критерии самопроверки · с подсказкой';
    criteria.addEventListener('toggle',()=>{if(criteria.open)store.patch(task.id,s=>{s.helped=true;});});
   }
  }
  const form=document.getElementById('step-form');
  if(form){
   form.insertAdjacentHTML('beforeend','<div id="number-step-error" role="status" hidden></div>');
   form.addEventListener('input',()=>{form.querySelector('#number-step-error').hidden=true;});
  }
 }
 function helpIndex(){
  const marked=main.querySelector('input[data-final][aria-invalid="true"]');
  if(marked)return Number(marked.dataset.final);
  const missing=observedFinal.findIndex(v=>!v.trim());
  if(missing>=0)return missing;
  // A previous check is evidence only while the submitted draft still matches.
  const last=r.attempts.findLast(a=>a.kind==='final');
  if(last&&!last.correct&&last.answers?.length===observedFinal.length&&
     last.answers.every((value,i)=>String(value)===observedFinal[i].trim())){
   const index=finalFields.findIndex((f,i)=>!i&&parameterHints?!API.openAnswer(f,observedFinal[i]).correct:!check(f.answers,observedFinal[i]));
   if(index>=0)return index;
  }
  return 0;
 }
 if(fieldHints&&r.hints.includes(99)&&document.getElementById('field-help')){
  for(const button of main.querySelectorAll('[data-cue]'))button.onclick=()=>selectFieldHelp(+button.dataset.cue,true);
  selectFieldHelp(helpIndex(),false);
  if(plane&&root.PlaneRoute17){
   const last=r.attempts.findLast(a=>a.kind==='final');
   if(last&&!last.correct)finalFields.forEach((f,i)=>{
    const value=observedFinal[i].trim();
    if(value&&value===last.answers[i]&&!check(f.answers,value)){
     const note=document.createElement('p');
     note.className='p17-cue';note.textContent=root.PlaneRoute17.feedback(task,'final',i,value,r);
     document.getElementById('field-help-'+i).prepend(note);
    }
   });
  }
 }
 offerGraph(r);
 if(lastIssue?.mistake){
  const suffix=previousSet.coached&&!r.hints.includes(99)?' '+lastIssue.next+' Подсказка учтена.':'';
  feedback(lastIssue.hint+suffix,'error');
 }
 main.querySelectorAll('.modes a').forEach(link=>link.addEventListener('click',event=>{if(link.getAttribute('href')===root.location.hash){event.preventDefault();render();}}));
 if(!equation)document.querySelectorAll('[data-final]').forEach(input=>input.addEventListener('input',()=>{
  const i=Number(input.dataset.final),value=input.value;
  input.removeAttribute('aria-invalid');
  observedFinal[i]=value;
  if(blind){
   const completion=document.getElementById('completion');
   if(completion)completion.hidden=!(currentSet&&value.trim()===previousSet.answers[0]);
   document.getElementById('feedback').hidden=true;
   document.getElementById('inequality-advice')?.remove();
  }
  store.patch(task.id,s=>{
   if(openFinal&&i===0){s.drafts.openFinal=value;return;}
   while(s.drafts.final.length<=i)s.drafts.final.push('');
   s.drafts.final[i]=value;
  }).then(record=>{if(blind)proofBindings?.refreshProof(record);});
 }));
 bind('step-answer','input',e=>{
  e.target.removeAttribute('aria-invalid');
  const local=main.querySelector('#step-form #feedback');
  if(local){local.hidden=true;local.textContent='';resetStepDescription();}
  const value=e.target.value;observedStep=value;store.patch(task.id,s=>{while(s.drafts.steps.length<=displayedStep)s.drafts.steps.push('');s.drafts.steps[displayedStep]=value;});});
 const proofBindings=bindProof(task,review,r,isCurrent,conflictingDraft,blind);
 Object.assign(active,proofBindings);
 if(equation)Object.assign(active,bindEquationForm(equation,{item,mode,viewVersion,isCurrent,record:r,priorConflict:priorEquationConflict,independentEligible,proofBindings}));
 else bindSubmit('final-form',async()=>{
  const fields=finalFields.map((_,i)=>document.getElementById('final-'+i)),rawValues=fields.map(f=>f.value),values=rawValues.map(v=>v.trim());
  const formats=finalFields.map((field,i)=>API.recognize(field,values[i],root.ProfileCheck));
  const invalid=formats.findIndex(result=>!result.recognized);
  if(invalid!==-1){
   // Input events already save individual fields. Only persist changes which
   // arrived without an input event (for example autofill), never a stale form.
   const changed=rawValues.flatMap((value,i)=>value===observedFinal[i]?[]:[i]);
   for(const i of changed)observedFinal[i]=rawValues[i];
   if(changed.length)await store.patch(task.id,s=>{for(const i of changed){
    if(openFinal&&i===0)s.drafts.openFinal=rawValues[i];
    else{while(s.drafts.final.length<=i)s.drafts.final.push('');s.drafts.final[i]=rawValues[i];}
   }});
   else await store.flush();
   if(!isCurrent())return;
   fields.forEach((f,i)=>f.setAttribute('aria-invalid',String(!formats[i].recognized)));
   feedback(values[invalid]?`Проверьте запись в поле «${finalFields[invalid].label}». ${formats[invalid].format} Это уточнение формата; попытка не засчитывается.`:'Заполните каждое поле. Пустое поле не считается ошибкой.','error');
   fields[invalid].focus();return;
  }
  const openResult=openFinal&&API.openAnswer(openFinal,values[0]);
  const results=finalFields.map((field,i)=>{
   if(openResult&&!i)return openResult.correct;
   if(is15&&field.answerFormat==='solution-set')return API.openAnswer(API.independentSet(task)[0],values[i]).correct;
   return check(field.answers,values[i]);
  }),correct=results.every(Boolean);
  const mistake=is15&&!correct?(openResult?.mistake||'field-'+results.indexOf(false)):undefined;
  const updated=await store.attempt(task.id,{kind:'final',answers:values,correct,mode,independentEligible,openFinal:!!openFinal,saveFinalDraft:true,mistake});
  if(!isCurrent())return;
  root.MathExamBridge?.mark('profile:written:'+task.id,correct?'correct':'neutral',{
   proof:true,assisted:!!(updated.helped||updated.attempts.at(-1)?.helped),corrected:updated.attempts.some(wrongFinal)});
  if(correct){
   await taskView(item,mode,viewVersion);if(!isCurrent())return;
   const message=blind?'Множество решений верно. Обоснование проверит учитель.':review?'Ответы верны.':task.proof?'Ответы верны. Обоснование требует сверки. Сохраните обоснование и проверьте его с преподавателем.':'Ответы верны. Можно перейти к другому условию.';
   feedback(message+' Обоснование требует сверки.','ok');
   if(review)document.getElementById('final-form').querySelector('button[type="submit"]').focus();
   else document.getElementById('completion')?.scrollIntoView?.({block:'nearest',behavior:'auto'});
  }
  else{
   fields.forEach((f,i)=>f.setAttribute('aria-invalid',String(!results[i])));
   const wrongFields=results.flatMap((ok,i)=>ok?[]:[i]);
   const first=wrongFields[0];
   if(blind){
    const coached=updated.attempts.at(-1)?.coached;
    const note=coached?' '+openResult.next+' Это подсказка. Решение будет отмечено как работа с опорой.':
      updated.helped?'':' При повторении этой ошибки появится подсказка.';
    document.getElementById('inequality-advice')?.remove();
    feedback(openResult.hint+note,'error');
    fields[0].setAttribute('aria-describedby','set-format feedback');
    const completion=document.getElementById('completion');
    if(completion)completion.hidden=true;
   }else if(fieldHints){
    const shown=r.hints.includes(99);
    const rest=wrongFields.slice(1).map(i=>i+1);
    const detail=is15?inequalityFieldAdvice(task,first,values[first],updated.attempts.at(-1)?.coached):plane&&(!planeBlind||shown)?root.PlaneRoute17?.feedback(task,'final',first,values[first],updated):spatialFeedback(task,first,values[first]);
    const message='Проверьте поле «'+finalFields[first].label+'».'+(detail?' '+detail:'')+
     (rest.length?' Ещё нужно исправить '+(rest.length===1?'поле ':'поля ')+rest.join(', ')+'.':'')+
     (shown?' Подсказка к нему открыта ниже.':' Нажмите «Хочу подсказку», чтобы разобрать это поле.');
    feedback(message,'error');
    if(shown){
     if(plane)main.querySelectorAll('.p17-cue').forEach(node=>node.remove());
     selectFieldHelp(first,false);
    }
   }else{
    const guidance=(isNumber?numbers.finalError(task,first):'Сверьте ограничения и вычисления.')+(updated.wrong>=2?' Можно открыть подсказку.':'');
    feedback(openResult?(first===0?openResult.hint:'Проверьте поле «'+finalFields[first].label+'».'):`Проверьте поля ${wrongFields.map(i=>i+1).join(', ')}. ${guidance}`,'error');
   }
   offerGraph(updated);
   if(review||is15){
    const trace=document.getElementById('task-trace'),wasOpen=trace.querySelector('details')?.open;
    trace.innerHTML=recentTrace(updated,review);
    if(wasOpen)trace.querySelector('details').open=true;
   }
   proofBindings?.refreshProof(updated);
  }
 });
 bindSubmit('step-form',async()=>{
  const input=document.getElementById('step-answer'),raw=input.value,value=raw.trim();
  if(raw!==observedStep){observedStep=raw;await store.patch(task.id,s=>{while(s.drafts.steps.length<=displayedStep)s.drafts.steps.push('');s.drafts.steps[displayedStep]=raw;});}
  else await store.flush();
  const current=store.read(task.id),i=current.solvedSteps.length;if(i!==displayedStep){if(isCurrent())feedback('Этот шаг уже изменён в другой вкладке. Ваш ввод сохранён к прежнему шагу. Откройте заново «С опорой по шагам», чтобы увидеть текущий шаг.','error',true);return;}const step=task.steps[i];if(!step)return;
  const format=API.recognize(step,value,root.ProfileCheck);
  input.setAttribute('aria-invalid',String(!format.recognized));
  if(!format.recognized){if(isCurrent()){feedback(value?`Проверьте запись ответа. ${format.format} Это уточнение формата; попытка не засчитывается.`:'Введите ответ на текущий шаг. Пустое поле не считается ошибкой.','error',true);input.focus();}return;}
  const correct=check(step.answers,value);
  const updated=await store.attempt(task.id,{kind:'step-'+i,answers:[value],correct,mode,mistake:is15?'step-'+i:undefined});
  if(correct){
   await store.patch(task.id,s=>{if(s.solvedSteps.length===i)s.solvedSteps.push(i);});
   if(!isCurrent())return;
   await taskView(item,mode,viewVersion);if(!isCurrent())return;const next=document.getElementById('step-answer');
   if(next)feedback('Шаг верный. Предыдущие шаги остались выше.','ok',true);
   nearby(next||document.getElementById('final-0'));}
  else if(isCurrent()){
   if(isNumber){
    const box=document.getElementById('number-step-error');
    box.className='feedback error';box.hidden=false;
    const misses=store.read(task.id).attempts.filter(a=>a.kind==='step-'+i&&!a.correct).length;
    box.textContent=numbers.guidedError(task,i,value,misses);
    input.setAttribute('aria-invalid','true');
    return;
   }
   input.setAttribute('aria-invalid','true');
   const opened=document.getElementById('step-advice');
   const revisit=step.revisit&&(opened||current.attempts.some(a=>a.kind==='step-'+i&&!a.correct));
   const message=is15?inequalityStepAdvice(task,i,value,updated.attempts.at(-1)?.coached||opened):(plane&&root.PlaneRoute17?.feedback(task,'step-'+i,0,value,store.read(task.id)))||(revisit?step.revisit:opened?'Пока не совпало. Проверьте этот шаг по подсказке ниже.':step.hint);
   const diagnosis=lesson.exam===19?parameterStepError(task,i,value):'';
   const note=feedback(diagnosis?diagnosis+' '+message:message,'error',true);
   input.focus({preventScroll:true});
   (revisit?note:opened||note).scrollIntoView?.({block:'nearest'});
   const catalog=root.ProfileAlphabetCatalog;
   if(catalog&&root.self===root.top&&lesson.exam===16&&i===0&&/^p16-(repeated-root|cancelled-hole)$/.test(lesson.id)){
    const link=document.createElement('a');
    link.className='button quiet';
    link.href=catalog.href('domain','denominator',16,root.location.pathname+root.location.search+root.location.hash);
    link.textContent='Как исключить нули знаменателя';
    link.addEventListener('click',async e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();await store.flush();root.location.assign(link.href);});
    document.getElementById('feedback').append(document.createElement('br'),link);
   }
  }
 });
 bind('step-hint','click',async()=>{
  const opened=document.getElementById('step-advice');
  if(opened){nearby(opened);return;}
  await store.patch(task.id,s=>{
   if(s.solvedSteps.length!==displayedStep)return;
   s.helped=true;
   if(!s.hints.includes(displayedStep))s.hints.push(displayedStep);
  });
  if(!isCurrent())return;
  await taskView(item,mode,viewVersion);
  if(isCurrent())nearby(document.getElementById('step-advice'));
 });
 bind('request-help','click',async()=>{
  const target=fieldHints?helpIndex():0;
  await store.patch(task.id,s=>{s.helped=true;if(!s.hints.includes(99))s.hints.push(99);});
  if(!isCurrent())return;
  await taskView(item,mode,viewVersion);
  if(!isCurrent())return;
  feedback('Подсказка открыта. Для самостоятельной проверки потом выберите другое условие.');
  if(fieldHints)selectFieldHelp(target,true);
  if(blind)document.getElementById('inequality-advice')?.scrollIntoView?.({block:'nearest'});
 });
 bind('equation-next-hint','click',async()=>{await store.patch(task.id,s=>{s.helped=true;if(!s.hints.includes(98))s.hints.push(98);});await taskView(item,mode,viewVersion);if(isCurrent())feedback('Открыта вторая подсказка.');});
 if(mode==='guided'&&task.construction){
  const index=constructionIndex(task,r),question=task.construction[index];
  for(const button of main.querySelectorAll('[data-ray]'))button.onclick=async()=>{
   if(!isCurrent()||!question)return;
   const picked=Number(button.dataset.ray);
   if(picked!==question.answer){
    const note=main.querySelector('[data-ray-feedback]');
    note.className='feedback error';
    note.textContent=question.errors?.[picked]||question.hint;
    return;
   }
   await store.patch(task.id,s=>{s.constructionStep=Math.max(s.constructionStep||0,index+1);});
   if(isCurrent()){
    await taskView(item,mode,viewVersion);
    if(isCurrent())nearby(main.querySelector('[data-proof-question], [data-ray], #step-answer'));
   }
  };
 }
 bind('show-solution','click',async()=>{await store.patch(task.id,s=>{s.helped=true;s.solution=true;s.solutionSteps=Math.max(1,s.solutionSteps);});await taskView(item,mode,viewVersion);if(!isCurrent())return;feedback('Разбор открыт; это условие отмечено как работа с опорой.');});
 bind('solution-next','click',async()=>{await store.patch(task.id,s=>{s.helped=true;s.solutionSteps=Math.min(task.solution.length,s.solutionSteps+1);});await taskView(item,mode,viewVersion);});
 main.querySelectorAll('.task-theory,.prerequisites,.earlier-final').forEach(details=>details.addEventListener('toggle',()=>{if(details.open)store.patch(task.id,s=>{s.helped=true;});}));
}
function parameterProofProgress(){
 let drafts=0,reviewed=0,resume=null;
 for(const lesson of lessons.filter(lesson=>lesson.exam===19))for(const task of lesson.tasks){
  const review=proofReviewFor(lesson,task),r=store.read(task.id);
  if(!review||!hasFinalAttempt(r)||!r.drafts.proof.trim())continue;
  drafts++;
  if(reviewCount(review,r)===review.criteria.length)reviewed++;
  else if(!resume||r.updatedAt>resume.r.updatedAt)resume={task,r};
 }
 if(!drafts)return '';
 const continuation=resume?` <a href="${taskURL(resume.task.id,'independent')}">Вернуться к обоснованию</a>`:'';
 return `<section class="panel"><h2>Самопроверка обоснований · ${esc(labelFor(19))}</h2><p>Вы отметили все пункты в ${reviewed} из ${drafts} обоснований.${continuation}</p></section>`;
}
function progress(){
 const s=stats(lessons);
 const written=stats(financeLessons);
 main.innerHTML=`<a class="back" href="#map">← Все номера второй части</a><h1>Мой прогресс</h1><p>Все ${lessons.length} темы и ${s.total} условий этого курса, включая дополнительную оптимизацию.</p>${badges(s)}<p>Это результаты проверки ответов. Письменные обоснования автоматически не оцениваются. На проверку обоснования: <strong>${s.pending}</strong>.</p>${parameterProofProgress()}<section class="panel" aria-labelledby="finance-progress-title"><h2 id="finance-progress-title">№16 · Письменные финансовые задачи</h2>${badges(written)}<a href="#fipi/2027/16">К задачам и сохранённым решениям №16 →</a></section><div class="table-wrap"><table><thead><tr><th>Тема</th><th>Самостоятельные ответы</th><th>С опорой</th><th>Всего условий</th></tr></thead><tbody>${lessons.map(l=>{const a=stats([l]);return `<tr><td><a href="#lesson/${l.id}">${esc(labelFor(l.exam))} · ${esc(l.title)}</a></td><td>${a.independent} / ${l.tasks.slice(3).length}</td><td>${a.helped}</td><td>${a.total}</td></tr>`;}).join('')}</tbody></table></div><section class="panel"><h2>Как продолжить</h2><p>После помощи решите другое условие. После завершения темы вернитесь к ней через несколько дней и попробуйте объяснить способ без подсказок. Знакомый повтор не добавляет новое самостоятельное решение.</p><a class="button" href="#map">Выбрать номер</a></section>`;}
function missing(){main.innerHTML='<section class="panel"><h1>Такое условие не найдено</h1><p>Выберите тему из карты курса. Сохранённая работа остаётся в браузере.</p><a class="button" href="#map">Открыть карту</a></section>';}
function addVisualPractice(route){
 if(root.self!==root.top||root.location.protocol==='file:')return;
 const chapter=route[0]==='fipi'&&route[1]==='2027'&&route.length===3
   ?examMap.get(route[2]):route[0]==='exam'?entryFor(Number(route[1])):null;
 const labels={
  13:'Отбери корни на окружности',14:'Исследуй угол и расстояние в пирамиде',
  15:'Проверь знаки на промежутках',16:'Проследи за долгом по годам',
  18:'Измени параметр и посчитай корни',19:'Проверь гипотезу и докажи оценку'
 };
 const lesson=route[0]==='lesson'?byLesson.get(route[1]):null;
 const number=lesson?(isFinance(lesson)?16:entryFor(lesson.exam)?.number):chapter?.number;
 const title=lesson?main.querySelector('[data-ege-book]'):main.querySelector('h1');
 if(!title||(!Object.hasOwn(labels,number)&&number!==17))return;
 const box=document.createElement('p');
 const first=document.createElement('a');
 first.className='button quiet';
 first.href='../visual-steps/first.html'+(lesson?'?lesson='+encodeURIComponent(lesson.id)+'&number='+number:'')+'#'+number;
 first.textContent='Первый шаг самостоятельно';
 first.setAttribute('aria-label','Первый шаг самостоятельно · №'+number);
 if(lesson)title.before(first);
 else{
  box.append(first);
  const related=number===19&&main.querySelector('.n19-more');
  const panel=number===17&&main.querySelector('.path17 .p17grid>div');
  if(panel)panel.append(box);else if(related)related.after(box);else (main.querySelector('#school-15-entry')||title).after(box);
 }
 if(number===17)return;
 const link=document.createElement('a');
 link.className='button quiet';
 link.href='../visual-steps/'+(lesson?'?lesson='+encodeURIComponent(lesson.id)+'&number='+number:'')+'#'+number;
 link.textContent='Разбор с рисунком · '+labels[number]+' →';
 if(lesson){
  link.textContent='Разбор с рисунком';
  link.setAttribute('aria-label','Разбор с рисунком. '+labels[number]);
  title.before(' ',link);
 }else{
  box.append(' ',link);
 }
}
async function render(){const version=++routeVersion;await store.flush();if(version!==routeVersion)return;const previous=active;active=null;if(labCleanup){labCleanup();labCleanup=null;}const route=root.location.hash.slice(1).split('/');
 if(route[0]==='lesson'&&examMap?.lessonId)route[1]=examMap.lessonId(route[1]);
 if(!lessons.length||!examMap){main.innerHTML='<section class="panel"><h1>Не удалось загрузить темы</h1><p>Обновите страницу. Если ошибка остаётся, <a href="/ege-profil/">откройте прежние материалы курса</a>.</p></section>';return;}if(route[0]==='work19'&&root.Profile19Workshop){
 const view=route[1]==='first'?root.Profile19First:route[1]==='bridge'?root.Profile19Route:null;
 (view||root.Profile19Workshop).render(main,route.slice(1));
}else if(route[0]==='fipi'&&route[1]==='2027'){const entry=examMap.get(route[2]);if(entry?.legacyPartTwo)exam(entry.legacyPartTwo);else if(entry?.number===16)finance();else missing();}else if(route[0]==='topic'){const entry=examMap.topic(route[1]);if(entry?.legacyPartTwo&&!entry.number)exam(entry.legacyPartTwo);else missing();}else if(route[0]==='exam')exam(Number(route[1]));else if(route[0]==='lesson'&&byLesson.has(route[1]))lessonView(byLesson.get(route[1]));else if(route[0]==='task'&&byTask.has(route[1])){const item=byTask.get(route[1]),mode=modeLabels[route[2]]?route[2]:modeFor(item.index);await taskView(item,mode,version,previous);if(version!==routeVersion)return;}else if(route[0]==='progress')progress();else if(!route[0]||route[0]==='map')home();else missing();addVisualPractice(route);
 const trial=main.querySelector('.cube-proof');
 if(trial)main.querySelector('h1').after(trial);
 const schoolHeading=main.querySelector('[data-school-title]');
 if(schoolHeading)schoolHeading.focus();
 else main.focus({preventScroll:true});
}
root.addEventListener('hashchange',async()=>{
 const hash=root.location.hash,[page,id]=hash.slice(1).split('/');
 const lessonId=(page==='task'?byTask.get(id)?.lesson.id:page==='lesson'?(examMap?.lessonId?.(id)||id):'')||'';
 await render();
 if(root.location.hash===hash&&(lessonId.startsWith('p16-')||hash==='#fipi/2027/15'||hash==='#fipi/2027/17'||lessonId.startsWith('p2-18-')||page==='work19'||(page==='exam'&&id==='20')||hash==='#fipi/2027/19'||lessonId.startsWith('numbers-')||(page==='exam'&&id==='19')||(page==='fipi'&&hash==='#fipi/2027/18')||Object.hasOwn(parameterGraphs,lessonId)))root.scrollTo(0,0);
});
root.addEventListener('storage',event=>{
 if(!event.key?.startsWith(API.PREFIX)||main.querySelector('.w19'))return;
 if(!active){
  // Refresh task badges without discarding the experiment in this tab.
  if(main.querySelector('#model-lab .n19-experiment')){
   main.querySelectorAll('.task-grid .task-link').forEach(link=>{
    const item=byTask.get(link.hash.split('/')[1]);
    if(item&&event.key===store.key(item.task.id)){
     link.querySelector('.tag').outerHTML=status(item.task,store.read(item.task.id));
    }
   });
   return;
  }
  render();return;
 }
 const taskId=active.item.task.id;
 if(event.key===store.key(taskId)){const record=store.read(taskId);active.refreshProof?.(record);active.refreshEquation?.(record);}
 banner.hidden=false;
 banner.textContent='Работа обновлена в другой вкладке. Перед следующей проверкой будет прочитано свежее сохранение; текущий ввод остаётся на экране.';
});
root.ProfilePartTwoApp={render,store,lessons,financeLessons,byTask};render();
})(globalThis);
