'use strict';
(()=>{
const {esc:E,fmt:F,equivalent}=CourseMath;
const KEY='mathexam-vilenkin5-part1-v1',ANSWER_LIMIT=2000,NOTE_LIMIT=50000,STORE_LIMIT=5000000;
const bounded=(value,limit)=>String(value).slice(0,limit);
let DATA=[],BOOK=null,store={version:1,lessons:{},notes:{},last:null,returnTo:null,focus:false},storageOK=true,cleanup=null;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const groups=[{name:'Числа, таблицы и фигуры',ids:[1,2,3,4,5,6,7,25],range:'стр. 7–43'},{name:'Сложение, вычитание и уравнения',ids:[8,9,10,11,26],range:'стр. 44–78'},{name:'Умножение, деление и делимость',ids:[12,13,14,15,16,17,18,19,27],range:'стр. 79–131'},{name:'Формулы, площади и объёмы',ids:[20,21,22,23,24,28],range:'стр. 132–157'}];
let route={view:'home'},bookPage=0;
function ls(id){return store.lessons[id]||(store.lessons[id]={theory:false,example:0,examples:{},practice:0,tasks:{},lab:{},exam:null})}
function taskstate(id,t){const s=ls(id);return s.tasks[t.id]||(s.tasks[t.id]={draft:'',attempts:0,help:0,solved:false,result:null})}
function save(){
 if(!storageOK)return false;
 try{
  const serialized=JSON.stringify(store);
  if(serialized.length>STORE_LIMIT){storageOK=false;warn('Записей стало слишком много для сохранения в браузере. Прежняя сохранённая копия не изменена. Скачай текущий прогресс, чтобы сохранить последние записи. Этот файл превысит лимит загрузки обратно в курс.');return false}
  localStorage.setItem(KEY,serialized);return true;
 }catch(e){storageOK=false;warn('Не удалось сохранить изменения в этом браузере. Можно продолжать и скачать результаты.');return false}
}
function warn(t){$('#saveWarning').hidden=false;$('#saveWarning').textContent=t;$('#saveNote').textContent='Сохранение в браузере недоступно.'}
// Accept only the state shapes the course actually writes. Build a fresh object before
// replacing live state, so an invalid backup can never partly overwrite a session.
function decodeStore(v){
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
 const fail=()=>{throw Error('invalid progress schema')};
 const object=o=>{if(!obj(o))fail();return o};
 const integer=(n,min,max)=>{if(!Number.isSafeInteger(n)||n<min||n>max)fail();return n};
 const string=(x,max=2000)=>{if(typeof x!=='string'||x.length>max)fail();return x};
 const bool=x=>{if(typeof x!=='boolean')fail();return x};
 const opt=(o,k,def,read)=>own(o,k)?read(o[k]):def;
 object(v);if(v.version!==1)fail();object(v.lessons);
 const next={version:1,lessons:{},notes:{},last:null,returnTo:null,focus:opt(v,'focus',false,bool)};
 if(Object.keys(v.lessons).length>DATA.length)fail();
 for(const [key,raw] of Object.entries(v.lessons)){
  if(!/^(0|[1-9]\d*)$/.test(key))fail();const l=lesson(key);if(!l)fail();object(raw);
  const st={theory:opt(raw,'theory',false,bool),example:opt(raw,'example',0,n=>integer(n,0,l.examples.length-1)),examples:{},practice:opt(raw,'practice',0,n=>integer(n,0,practicePool(l).length-1)),tasks:{},lab:{},exam:null};
  const examples=opt(raw,'examples',{},object);if(Object.keys(examples).length>l.examples.length)fail();
  for(const [k,x] of Object.entries(examples)){
   if(!/^(0|[1-9]\d*)$/.test(k)||!l.examples[Number(k)])fail();object(x);
   const n=integer(x.n,0,l.examples[Number(k)].steps.length);
   if(!Array.isArray(x.rows)||x.rows.length!==n)fail();
   st.examples[k]={n,rows:x.rows.map(r=>({help:bool(object(r).help)})),draft:opt(x,'draft','',string),help:opt(x,'help',false,bool),revealed:opt(x,'revealed',false,bool)};
  }
  const tasks=opt(raw,'tasks',{},object);if(Object.keys(tasks).length>l.tasks.length)fail();
  for(const [k,x] of Object.entries(tasks)){
   const t=l.tasks.find(t=>t.id===k);if(!t)fail();object(x);
   const ts={draft:opt(x,'draft','',string),attempts:integer(x.attempts,0,1000000),help:integer(x.help,0,2),solved:bool(x.solved),result:x.result};
   if(![null,'independent','corrected','assisted'].includes(ts.result))fail();
   if(ts.solved){
    if(!ts.result||ts.attempts<1||!equivalent(ts.draft,t.answer))fail();
    if(ts.result==='independent'&&ts.attempts!==1||ts.result==='corrected'&&ts.attempts<2||ts.result==='assisted'&&ts.help<1)fail();
   }else if(ts.result!==null)fail();
   if(own(x,'solvedAt'))ts.solvedAt=string(x.solvedAt,80);st.tasks[k]=ts;
  }
  const lab=opt(raw,'lab',{},object);if(Object.keys(lab).length>30)fail();
  for(const [k,x] of Object.entries(lab)){if(!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(k)||['constructor','prototype'].includes(k))fail();if(typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<1e9)st.lab[k]=x;else if(typeof x==='string')st.lab[k]=string(x,100);else fail()}
  if(raw.exam!==undefined&&raw.exam!==null){
   const x=object(raw.exam),n=integer(x.n,0,5),complete=bool(x.complete);
   if(!Array.isArray(x.answers)||x.answers.length!==n||complete!==(n===5))fail();
   const answers=x.answers.map(a=>{object(a);return{value:string(a.value),ok:bool(a.ok)}});
   const score=complete?answers.filter(a=>a.ok).length:null;if(x.score!==score)fail();
   st.exam={n,answers,draft:opt(x,'draft','',string),score,complete,aided:opt(x,'aided',false,bool)};
   for(const k of ['started','finished'])if(own(x,k))st.exam[k]=string(x[k],80);
  }
  next.lessons[key]=st;
 }
 const notes=opt(v,'notes',{},object),numbers=new Set(BOOK.exercises.map(e=>e.number));if(Object.keys(notes).length>numbers.size)fail();
 for(const [k,n] of Object.entries(notes)){if(!numbers.has(k))fail();object(n);next.notes[k]={text:string(n.text,50000),done:bool(n.done)}}
 if(v.last!==undefined&&v.last!==null){object(v.last);if(!lesson(v.last.id)||!['theory','steps','practice','check'].includes(v.last.tab))fail();next.last={id:Number(v.last.id),tab:v.last.tab}}
 if(v.returnTo!==undefined&&v.returnTo!==null){const h=string(v.returnTo,200),m=h.match(/^#lesson\/(\d+)\/(theory|steps|practice|check)(?:\/\d+)?$/);if(!m||!lesson(m[1]))fail();next.returnTo=h}
 return next;
}
function load(){try{const raw=localStorage.getItem(KEY);if(raw){if(raw.length>STORE_LIMIT)throw Error('size');store=decodeStore(JSON.parse(raw));}}catch(e){storageOK=false;warn('Сохранённые данные не удалось прочитать. Прежняя запись сохранена без изменений; результаты этой сессии можно скачать.')}}
function validAnswer(value,expected){
 const v=String(value).trim();if(!v){feedback('Сначала запиши ответ.');return false}
 if(v.length>2000){feedback('Ответ слишком длинный. Запиши только ответ.');return false}
 const answers=Array.isArray(expected)?expected:[expected];
 if(answers.every(a=>CourseMath.parse(a)!==null)&&CourseMath.parse(v)===null){feedback('Запиши число без букв и знаков действий. Например, 125. Попытка пока не засчитана.','error');return false}
 return true;
}
function markOpenExamHelp(nextRoute){
 if(!(nextRoute.view==='book'||nextRoute.view==='lesson'&&nextRoute.tab!=='check'))return;
 let changed=false;for(const s of Object.values(store.lessons)){if(s.exam&&!s.exam.complete&&!s.exam.aided){s.exam.aided=true;changed=true}}
 if(changed)save();
}

function openArithmetic(...contexts){
 if(!window.ArithmeticPractice?.open){warn('Тренировка вычислений пока не загрузилась. Обнови страницу; введённые ответы сохранены.');return}
 const l=route.view==='lesson'?lesson(route.id):null,s=l?ls(l.id):null;
 let task=null,example=null,step=null;
 if(l&&route.tab==='practice')task=practicePool(l)[s.practice||0];
 if(l&&route.tab==='steps'){example=l.examples[s.example||0];const st=s.examples[s.example||0];if(st)step=example.steps[st.n]}
 if(!contexts.length)contexts=[step,task,example,l];
 const skills=contexts.find(x=>Array.isArray(x?.skills)&&x.skills.length)?.skills||['add','subtract','multiply','divide'];
 window.ArithmeticPractice.open({skills,onHelp:()=>{
  markOpenExamHelp({view:'book'});
  if(task){const st=taskstate(l.id,task);if(!st.solved)st.help=Math.max(1,st.help)}
  if(example){const st=s.examples[s.example||0];if(st&&st.n<example.steps.length)st.help=true}
  save();const note=$('#examHelpNote');if(note)note.textContent='Открыта арифметическая тренировка: результат будет отмечен как работа с помощью. Ответы и разбор появятся после всех пяти заданий.';
 }});
}
function arithmeticButton(){return '<div class="arithmetic-detour"><button type="button" id="trainArithmetic">Потренировать вычисления</button><p class="note">Другие похожие примеры. Текущая задача и твой ответ сохранятся.</p></div>'}

function lesson(id){return DATA.find(l=>l.id===Number(id))}
function done(id){const x=ls(id).exam;return !!x?.complete&&!x.aided&&x.score>=4}
function resultCount(id,type){return Object.values(ls(id).tasks).filter(t=>t.solved&&(!type||t.result===type)).length}
function total(type){return DATA.reduce((n,l)=>n+resultCount(l.id,type),0)}
function badge(t){return t?.solved?`<span class="badge ${E(t.result)}">${({independent:'Самостоятельно',corrected:'После исправления',assisted:'С подсказкой'})[t.result]}</span>`:''}
function go(hash){if(location.hash===hash){render()}else location.hash=hash}
function parseRoute(){const h=location.hash.slice(1);const m=h.match(/^lesson\/(\d+)(?:\/(theory|steps|practice|check))?(?:\/(\d+))?$/);if(m&&lesson(m[1]))return{view:'lesson',id:Number(m[1]),tab:m[2]||'theory',index:m[3]!==undefined?Number(m[3]):null};if(h.startsWith('book/')){try{return{view:'book',number:decodeURIComponent(h.slice(5))}}catch(e){return{view:'book',number:''}}};return{view:['book','progress'].includes(h)?h:'home'}}
function linkFor(l){return `#lesson/${l.id}/theory`}
function home(){
 const completed=DATA.filter(l=>done(l.id)).length,last=store.last,target=last?`#lesson/${last.id}/${last.tab}`:'#lesson/0/theory';
 const topics=DATA.filter(l=>l.id>0&&l.id<=24).length,workshops=DATA.filter(l=>l.id>24).length;
 $('#main').innerHTML=`<section class="hero"><div><p class="eyebrow">Виленкин · 5 класс · 2023 · часть 1</p><h1>Сначала понятно.<br>Потом получается.</h1><p class="muted">Исследуй модель. Собери решение по шагам. Если трудно считать — потренируйся на других примерах и вернись к своей задаче.</p><div class="actions"><button class="primary" id="startCourse">${last?'Продолжить занятие':'Начать с повторения'} →</button><a href="#book">Найти страницу учебника</a></div><p class="metric-line">${topics} темы · ${workshops} практикума · повторение основ</p></div><div class="hero-art" aria-label="В числе 347 три сотни, четыре десятка и семь единиц"><div class="dots"><i></i><i></i><i></i></div><p class="eyebrow">У каждой цифры — своё место</p><div class="place-preview"><div><span>Сотни</span><strong>3</strong></div><div><span>Десятки</span><strong>4</strong></div><div><span>Единицы</span><strong>7</strong></div></div><div class="formula">347 = 300 + 40 + 7</div><p>Разложим число по разрядам.<br>Так удобнее понимать вычисления.</p></div></section><section class="arithmetic-entry"><div><h2>Застрял в вычислениях?</h2><p>Выбери действие и сложность. Реши новые примеры сам или по шагам. Исходная задача и твои записи останутся на месте.</p></div><button class="primary" id="homeArithmetic">Потренировать вычисления →</button></section><div class="intro-line"><div><strong>Перед началом</strong><p class="muted">Разряды и четыре действия с натуральными числами</p></div><a href="#lesson/0/theory">Повторить основы →</a></div><div class="row space"><h2>Твой маршрут</h2><span class="muted">Проверено: ${completed} из ${DATA.length}</span></div><div class="course-grid">${groups.map((g,i)=>`<section class="course-section"><span class="section-num">${i+1}</span><h2>${g.name}</h2><p class="note">${g.range}</p>${g.ids.map(id=>{const l=lesson(id);return l?`<a class="topic-link" href="${linkFor(l)}"><span>${id>24?'↗':String(id).padStart(2,'0')}</span><b>${E(l.title)}</b><span class="status" aria-label="${done(id)?'Проверка пройдена':'Тема доступна'}">${done(id)?'✓':'›'}</span></a>`:''}).join('')}</section>`).join('')}</div><details class="panel"><summary>Что входит в курс</summary><p>Все ${topics} основные темы первой части, вводное повторение и ${workshops} практикума. Авторских разборов по шагам: ${DATA.reduce((n,l)=>n+l.examples.length,0)}. Заданий с проверкой: ${DATA.reduce((n,l)=>n+l.tasks.length,0)}.</p><p>Отдельная арифметическая тренировка создаёт новые примеры по выбранному действию. Её результаты хранятся отдельно от заданий курса.</p><p>В разделе «Учебник» можно найти страницу или проверочную работу, а также сохранить свои записи. Авторские упражнения охватывают темы; это не готовые решения всех номеров учебника.</p><p>Прогресс хранится только в этом браузере. Для передачи результата учителю используй сводку в «Результатах». Автоматической отправки в кабинет нет.</p></details>`;
 $('#startCourse').onclick=()=>go(target);$('#homeArithmetic').onclick=()=>openArithmetic();
}
function sidebar(id){return `<aside class="sidebar"><button id="mobileMenu" aria-expanded="false">☰ Темы курса</button><div class="side-topics"><a href="#home">← Весь курс</a><a class="${id===0?'current':''}" href="#lesson/0/theory">Повторение основ</a>${groups.map(g=>`<details ${g.ids.includes(id)?'open':''}><summary>${g.name}</summary>${g.ids.map(n=>lesson(n)?`<a class="${id===n?'current':''}" href="#lesson/${n}/theory">${n<=24?n+'. ':''}${E(lesson(n).title)} ${done(n)?'✓':''}</a>`:'').join('')}</details>`).join('')}</div></aside>`}
function renderLesson(){const l=lesson(route.id),s=ls(l.id);store.last={id:l.id,tab:route.tab};save();const seq=[0,...groups.flatMap(g=>g.ids)],idx=seq.indexOf(l.id);$('#main').innerHTML=`<div class="layout">${sidebar(l.id)}<article class="lesson">${store.returnTo&&store.returnTo!==location.hash?`<div class="return-box"><button id="returnTask">← Вернуться к прежнему заданию</button></div>`:''}<header class="lesson-head"><div class="row"><span class="eyebrow">${l.id>24?'Практикум':l.id===0?'Вводное повторение':`Тема ${l.id} из 24`}</span><a href="textbook.pdf#page=${l.pdfPage||Math.max(1,l.page-2)}" target="_blank" rel="noopener">Учебник · стр. ${l.page}${l.endPage!==l.page?'–'+l.endPage:''} ↗</a></div><h1>${E(l.title)}</h1><p>${E(l.goal)}</p></header><nav class="tabs" aria-label="Этапы занятия">${[['theory','Понять'],['steps','По шагам'],['practice','Тренировка'],['check','Проверка']].map(([k,t])=>`<button data-tab="${k}" class="${route.tab===k?'active':''}" aria-current="${route.tab===k?'step':'false'}">${t}</button>`).join('')}</nav><div id="lessonBody"></div><div class="lesson-nav">${idx>0?`<a href="#lesson/${seq[idx-1]}/theory">← ${E(lesson(seq[idx-1]).title)}</a>`:'<span></span>'}${idx<seq.length-1?`<a href="#lesson/${seq[idx+1]}/theory">${E(lesson(seq[idx+1]).title)} →</a>`:''}</div></article></div>`;
 $$('.tabs button').forEach(b=>b.onclick=()=>go(`#lesson/${l.id}/${b.dataset.tab}`));$('#mobileMenu').onclick=()=>{const side=$('.sidebar');side.classList.toggle('open');$('#mobileMenu').setAttribute('aria-expanded',side.classList.contains('open'))};if($('#returnTask'))$('#returnTask').onclick=()=>{const h=store.returnTo;store.returnTo=null;save();go(h)};
 ({theory:theory,steps:steps,practice:practice,check:examView})[route.tab](l,s);
}
function theory(l,s){$('#lessonBody').innerHTML=`<section class="panel"><p class="eyebrow">Исследуй</p><div id="labHost"></div></section><section class="panel"><h2>Главная мысль</h2>${l.rules.map(r=>`<div class="rule"><h3>${E(r.title)}</h3><p class="formula">${F(r.text)}</p></div>`).join('')}<details><summary>Где легко ошибиться</summary>${l.pitfalls.map(t=>`<p class="formula">${F(t)}</p>`).join('')}</details><div class="actions"><button class="primary" id="theoryNext">Попробовать по шагам →</button><button class="help-link" id="openBasics">Нужны основы</button></div></section>`;
 if(window.mountLab)cleanup=window.mountLab($('#labHost'),l.lab,{state:s.lab,onChange:v=>{s.lab=v;save()}});else $('#labHost').textContent='Модель недоступна. Теория и задания работают.';
 $('#theoryNext').onclick=()=>{s.theory=true;save();go(`#lesson/${l.id}/steps`)};$('#openBasics').onclick=()=>basics(l);
}
function inputQuestion(prompt){
 const parts=String(prompt||'').trim().split(/(?<=[.!?])\s+/u).filter(Boolean);
 const question=[...parts].reverse().find(p=>/\?|^(?:Найди|Сколько|Каков|Какое|Какую|Назови|Вычисли|Запиши|Укажи|Определи|Выбери|Реши|На сколько|Во сколько|Что)/u.test(p));
 return question||parts[parts.length-1]||'Запиши результат вычисления.';
}
function answerUI(answer,options,value='',id='answer',context={}){
 const question=inputQuestion(context.prompt),unit=context.unit?` Единица ответа: ${E(context.unit)}.`:'',numeric=CourseMath.parse(Array.isArray(answer)?answer[0]:answer)!==null;
 const format=numeric?' Введи только число.':' Запиши только ответ.';
 return options?.length?`<p class="answer-instruction formula">${F(question)}${unit} Выбери один вариант.</p><div class="options" role="group" aria-label="${E(question)}">${options.map((o,i)=>`<button type="button" data-option="${i}">${F(o)}</button>`).join('')}</div>`:`<form class="answer-form" id="answerForm"><label class="formula" for="${id}">${F(question)}${unit}${format}</label><input id="${id}" maxlength="${ANSWER_LIMIT}" autocomplete="off" spellcheck="false" inputmode="${String(answer).includes('/')?'text':numeric?'decimal':'text'}" value="${E(bounded(value,ANSWER_LIMIT))}"><button class="primary" type="submit">Проверить</button></form>`;
}
function bindAnswer(options,submit,onDraft=()=>{},visibleHint=""){if(options?.length){$$('[data-option]').forEach(b=>b.onclick=()=>submit(options[Number(b.dataset.option)]))}else{const a=$('#answer');a.oninput=()=>{a.value=bounded(a.value,ANSWER_LIMIT);onDraft(a.value);if(!$("#feedback").classList.contains("hint"))feedback(visibleHint,visibleHint?"hint":"")};$('#answerForm').onsubmit=e=>{e.preventDefault();a.value=bounded(a.value,ANSWER_LIMIT);submit(a.value)}}}
function feedback(text,cls=''){const el=$('#feedback');el.className='feedback '+cls;el.innerHTML=F(text)}
function steps(l,s){const i=route.index!==null?Math.min(route.index,l.examples.length-1):s.example||0;s.example=i;const ex=l.examples[i];const st=s.examples[i]||(s.examples[i]={n:0,rows:[],draft:'',help:false,revealed:false});const complete=st.n>=ex.steps.length;
 $('#lessonBody').innerHTML=`<section class="panel"><div class="row space"><p class="eyebrow">Авторский разбор · ${i+1} из ${l.examples.length}</p><div class="step-choice">${l.examples.map((e,n)=>`<button data-example="${n}" class="${n===i?'selected':''}" aria-label="Разбор ${n+1}">${n+1}</button>`).join('')}</div></div><div class="exercise-prompt formula">${F(ex.prompt)}</div><div class="steps">${ex.steps.slice(0,st.n).map((step,n)=>`<section class="step completed"><p class="step-num">Шаг ${n+1} · ${st.rows[n]?.help?'с подсказкой':'собран'}</p><p class="formula">${F(step.prompt)}</p><div class="result formula">${F(step.explain)} <strong>${F(displayAnswer(step.answer))}</strong></div></section>`).join('')}${complete?`<div class="callout"><h3>Решение собрано</h3><p class="formula">Ответ: <strong>${F(displayAnswer(ex.answer))}</strong> ${E(ex.unit||'')}.</p><p class="note">Разбор — это обучение. Самостоятельность проверим на других заданиях.</p></div><div class="actions"><button class="primary" id="nextExample">${i<l.examples.length-1?'Следующий разбор →':'К тренировке →'}</button></div>`:`<section class="step current"><p class="step-num">Шаг ${st.n+1} из ${ex.steps.length}</p><p class="formula">${F(ex.steps[st.n].prompt)}</p>${answerUI(ex.steps[st.n].answer,ex.steps[st.n].options,st.draft,'answer',ex.steps[st.n])}<button id="stepHint">Хочешь подсказку?</button><button class="help-link" id="stepReveal">Показать этот шаг</button><div id="feedback" class="feedback" role="status" aria-live="polite"></div><div id="stepHelp"></div>${arithmeticButton()}</section>`}</div><button class="help-link" id="openBasics">Нужны основы</button></section>`;
 $$('[data-example]').forEach(b=>b.onclick=()=>{s.example=Number(b.dataset.example);save();go(`#lesson/${l.id}/steps/${s.example}`)});$('#openBasics').onclick=()=>basics(l);
 if(complete){$('#nextExample').onclick=()=>{if(i<l.examples.length-1){s.example=i+1;save();go(`#lesson/${l.id}/steps/${i+1}`)}else go(`#lesson/${l.id}/practice`)};return}
 const step=ex.steps[st.n];$('#trainArithmetic').onclick=()=>openArithmetic(step,ex,l);let advanced=false;function advance(help){if(advanced)return;advanced=true;st.rows.push({help:help||st.help});st.n++;st.help=false;st.revealed=false;st.draft='';save();steps(l,s);$('.step.current')?.scrollIntoView({block:'nearest'})}
 function showStepHelp(){if(!st.revealed)return;$('#stepHelp').innerHTML=`<div class="callout"><p class="formula">${F(step.explain)}</p><p class="formula">Результат этого шага: <strong>${F(displayAnswer(step.answer))}</strong>${step.unit?' '+E(step.unit):''}.</p><button id="continueStep" class="primary" type="button">Продолжить с подсказкой →</button></div>`;$('#continueStep').onclick=()=>advance(true)}
 if(st.help)feedback(step.hint,'hint');showStepHelp();bindAnswer(step.options,v=>{if(advanced||!validAnswer(v,step.answer))return;if(equivalent(v,step.answer)){advance(false)}else{st.draft=v;save();feedback(st.n<ex.steps.length-1&&equivalent(v,ex.answer)?'Введён ответ ко всей задаче. Проверь, что требуется на текущем шаге.':st.n>0&&equivalent(v,ex.steps[st.n-1].answer)?'Это результат прошлого шага. Прочитай вопрос следующего шага.':'Пока не совпало. Попробуй ещё раз или открой подсказку.','error')}},v=>{st.draft=v;save()},st.help?step.hint:'');$('#stepHint').onclick=()=>{if(advanced)return;st.help=true;save();feedback(step.hint,'hint')};$('#stepReveal').onclick=()=>{if(advanced)return;st.help=true;st.revealed=true;save();showStepHelp()};
}
function displayAnswer(a){if(Array.isArray(a))a=a[0];return String(a).replace(/^(-?\d+)\/(\d+)$/,'[[$1/$2]]').replace(/^(-?\d+) (\d+)\/(\d+)$/,'$1 [[$2/$3]]')}
// Only numerical observations from the practice pool. The independent
// five-question check never calls this function or displays these prompts.
const practiceChecks={
 '5-03':[12,'Это расстояние между крайними отметками. Сколько равных промежутков нужно им заполнить?'],
 '5-04':[30,'Это разность подписанных чисел. Распредели её поровну между промежутками.'],
 '5-05':[4,'Столько штрихов внутри. Проведи пальцем от левого края до первого штриха и считай каждый переход до правого края.'],
 '5-12':[40,'Столько получилось бы при отсчёте от нуля. С какого значения начинается участок шкалы?'],
 '5-13':[12,'Столько прибавили к исходной отметке. От какого числа началось движение?'],
 '11-01':[103,'Вместе с 28 должно получиться 75. Может ли первое слагаемое быть больше всей суммы?'],
 '11-02':[131,'Подставь это число вместо x. Можно ли вычесть его из 94 и получить 37?'],
 '11-07':[68,'Это значение всей скобки. Чему равен x, если к нему уже прибавили 18?'],
 '11-08':[55,'Это значение скобки. Как связаны x, 12 и это число?'],
 '14-05':[7,'Столько осталось после деления. Сколько полных групп по 8 можно составить?'],
 '14-06':[126,'Это делитель, умноженный на неполное частное. Как учесть ещё и остаток?'],
 '14-07':[6,'Из такого остатка можно собрать ещё одну полную группу. Проверь границу остатка.'],
 '14-09':[7,'В последней коробке не хватит яблок до восьми. Сколько коробок удалось заполнить доверху?'],
 '14-10':[6,'В этих коробках поместится 48 яблок. Осталось ли место для остальных?'],
 '16-01':[224,'Так получилось бы со скобками вокруг разности. Какое действие в исходном примере имеет приоритет?'],
 '16-02':[8,'Так получилось бы без скобок. Найди сначала значение выражения в скобках.'],
 '16-03':[3,'Здесь 72 делят только на 8. Деление и умножение одной ступени выполняют слева направо.'],
 '16-04':[50,'Это результат вычитания суммы двух последних чисел. Проверь, какие знаки стоят перед 25 и 15.'],
 '16-05':[10,'Здесь на 6 делят только 42. Какое слагаемое пока остаётся без изменений?'],
 '16-10':[96,'Множители 2 и 4 стоят в скобках. Какое число служит делителем?'],
 '17-07':[3,'Это показатель. Какое число повторяется в произведении?'],
 '17-08':[5,'Это основание. Сколько раз его нужно взять множителем?'],
 '17-11':[13,'Это сумма квадратов. Здесь в квадрат возводится вся скобка. Чему равно её значение?'],
 '18-01':[3,'Получилось три пары множителей. Выпиши оба числа каждой пары и пересчитай разные делители.'],
 '18-12':[3,'Это число разных простых множителей. Сколько множителей записано с учётом повторений?'],
 '21-01':[26,'Это длина границы в сантиметрах. Сколько квадратов 1 см² поместится внутри, если в ряду их 8?'],
 '21-02':[28,'Это периметр квадрата. Представь ряды по 7 квадратных метров. Сколько рядов?'],
 '21-05':[42,'Столько метров займёт ограда. Сколько рядов по 15 квадратных метров внутри площадки?'],
 '21-06':[9,'Это длина стороны. Сколько единичных квадратов заполнят всю фигуру?'],
 '21-08':[70,'Это площадь исходного листа. Найди площадь вырезанного квадрата.'],
 '21-10':[14,'В условии разные единицы длины. Вырази обе стороны в сантиметрах.'],
 '21-13':[112,'Это площадь всей клумбы. Какая её часть занята розами?'],
 '22-01':[70,'Так меняется длина. В квадратном дециметре по 10 см и в длину, и в ширину. Сколько квадратных сантиметров в одном таком квадрате?'],
 '22-02':[40,'Изменился только один размер. Сколько рядов по 10 дм² помещается в одном квадратном метре?'],
 '22-03':[90,'В одном ряду 10 см². Сколько таких рядов образуют квадратный дециметр?'],
 '22-06':[2000,'Здесь изменилась только длина. Представь квадрат со стороной 1000 м и найди его площадь.'],
 '22-08':[80,'Посчитай миллиметры и по длине, и по ширине квадрата со стороной 1 см.'],
 '22-13':[3000,'Это площадь в квадратных метрах. Сколько полных групп по 100 м² получится?'],
 '23-08':[16,'Это площадь одной грани куба. Сколько таких граней нужно покрыть?'],
 '23-09':[31,'Такова площадь трёх соседних граней. Найди для каждой из них противоположную.'],
 '24-01':[20,'Столько кубиков в одном слое. Сколько слоёв поместится по высоте?'],
 '24-02':[16,'Это площадь грани. Сколько слоёв единичных кубиков нужно уложить?'],
 '24-04':[700,'Столько квадратных сантиметров в основаниях семи кубов. Сколько слоёв высотой 1 см помещается в 1 дм?'],
 '24-06':[60,'Столько кубиков в одном слое. Что показывает высота коробки?'],
 '24-10':[30000,'Это объём в кубических сантиметрах. Сколько групп по 1000 см³ составит весь объём?'],
 '24-11':[30,'Одна длина указана в дециметрах. Сначала вырази её в сантиметрах.'],
 '24-12':[4,'Во столько раз выросла площадь основания. Как изменилась высота?'],
 '28-01':[24,'Это площадь клумбы в квадратных метрах. Сколько цветов приходится на каждый из них?'],
 '28-02':[5,'В пяти упаковках 30 плиток. Хватит ли их на всю дорожку?'],
 '28-03':[63,'Это площадь огорода. Чтобы измерить ограду, пройди вдоль всех четырёх сторон.'],
 '28-05':[4,'Столько упаковок покроют 16 м². Как купить плитки для оставшегося участка?'],
 '28-12':[4,'Этих упаковок хватит на 40 подарков. Все ли подарки получили коробочку?']
};
function checkPractice(t,value){
 const row=practiceChecks[t.id];
 if(row&&equivalent(value,row[0]))return row[1];
 const division=t.prompt.match(/^Найди остаток при делении (\d+) на (\d+)\./);
 if(division){
  const a=Number(division[1]),b=Number(division[2]),v=CourseMath.parse(value);
  if(equivalent(value,Math.floor(a/b)))return 'Это число полных групп. Сколько единиц останется вне этих групп?';
  if(v&&v.n>=BigInt(b)*v.d)return 'Из такого остатка можно выделить ещё одну группу по '+b+'. Проверь, сколько полных групп помещается в '+a+'.';
 }
 const power=t.prompt.match(/^Вычисли (\d+)\^(\d+)\./);
 if(power&&equivalent(value,power[1]*power[2]))return 'Получилось произведение основания и показателя. Запиши ряд из '+power[2]+' одинаковых множителей, каждый из которых равен '+power[1]+'.';
 return 'Пока не совпало. Проверь вычисления. Подсказка доступна, когда понадобится.';
}
function practicePool(l){return l.tasks.slice(0,-5)}
function practice(l,s){const pool=practicePool(l);let i=route.index!==null?Math.min(route.index,pool.length-1):s.practice||0;i=Math.max(0,Math.min(i,pool.length-1));s.practice=i;const t=pool[i],st=taskstate(l.id,t);save();$('#lessonBody').innerHTML=`<section class="panel"><div class="row space"><p class="eyebrow">Авторская тренировка · ${i+1} из ${pool.length}</p>${badge(st)}</div><div class="progressbar"><span style="width:${100*pool.filter(t=>taskstate(l.id,t).solved).length/pool.length}%"></span></div><div class="exercise-prompt formula">${F(t.prompt)}</div>${st.solved?`<div class="feedback good formula">Верно. Ответ: <strong>${F(displayAnswer(t.answer))}</strong> ${E(t.unit||'')}.</div>`:answerUI(t.answer,t.options,st.draft,'answer',t)}<div class="row"><button id="hint">Хочешь подсказку?</button><button class="help-link" id="showSolution">Разобрать по шагам</button></div><div id="feedback" class="feedback" role="status" aria-live="polite"></div><div id="solution"></div>${arithmeticButton()}<div class="actions"><button class="${st.solved?'primary':''}" id="nextTask">${i===pool.length-1?'К проверке →':st.solved?'Следующее задание →':'Пока пропустить →'}</button>${i>0?'<button id="previousTask">← Назад</button>':''}</div><button class="help-link" id="openBasics">Нужны основы</button><p class="note">${pool.filter(t=>taskstate(l.id,t).solved).length} из ${pool.length} решено. Повторная проверка одного задания не прибавляет баллы.</p></section>`;
 $('#trainArithmetic').onclick=()=>openArithmetic(t,l);
 function renderHelp(){if(st.help>=1)feedback(t.hint,'hint');if(st.help>=2)$('#solution').innerHTML=`<div class="callout"><h3>Разбор</h3>${t.solution.map((x,n)=>`<p class="formula">${n+1}. ${F(x)}</p>`).join('')}<p class="formula">Ответ: ${F(displayAnswer(t.answer))} ${E(t.unit||'')}</p></div>`}renderHelp();
 if(!st.solved)bindAnswer(t.options,v=>{if(st.solved||!validAnswer(v,t.answer))return;st.draft=v;st.attempts++;if(equivalent(v,t.answer)){st.solved=true;st.result=st.help?'assisted':st.attempts>1?'corrected':'independent';st.solvedAt=new Date().toISOString();save();practice(l,s)}else{save();feedback(checkPractice(t,v),'error')}},v=>{st.draft=v;save()},st.help?t.hint:'');
 $('#hint').onclick=()=>{st.help=Math.max(1,st.help);save();renderHelp()};$('#showSolution').onclick=()=>{st.help=2;save();renderHelp()};$('#nextTask').onclick=()=>{if(i===pool.length-1)go(`#lesson/${l.id}/check`);else{s.practice=i+1;save();go(`#lesson/${l.id}/practice/${i+1}`)}};if($('#previousTask'))$('#previousTask').onclick=()=>{s.practice=i-1;save();go(`#lesson/${l.id}/practice/${i-1}`)};$('#openBasics').onclick=()=>{if(!st.solved){st.help=Math.max(1,st.help);save()}basics(l)};
}
function examView(l,s){const pool=l.tasks.slice(-5),x=s.exam;$('#lessonBody').innerHTML=`<section class="panel" id="examPanel"></section>`;const host=$('#examPanel');
 if(!x){host.innerHTML=`<p class="eyebrow">Проверка понимания</p><h2>Пять новых заданий</h2><p>Эти задания не встречались в тренировке. Работай без подсказок. На каждый ответ — одна попытка; после проверки можно разобрать ошибки.</p><p class="note">Четыре или пять верных ответов — тема проверена. Время не ограничено.</p><button class="primary" id="startExam">Начать проверку →</button>`;$('#startExam').onclick=()=>{s.exam={n:0,answers:[],draft:'',score:null,complete:false,aided:false,started:new Date().toISOString()};save();examView(l,s)};return}
 if(x.complete){host.innerHTML=`<p class="eyebrow">Результат проверки</p><h2>${x.score} из 5 ${x.aided?'· с повторением':x.score>=4?'· тема проверена':'· есть что потренировать'}</h2><p>${x.aided?'Во время проверки были открыты учебные материалы. Этот результат сохранён как работа с повторением.':x.score>=4?'Можно переходить к следующей теме.':'Вернись к нужным правилам и разборам. Здесь виден первый самостоятельный результат.'}</p>${pool.map((t,i)=>`<details class="rule"><summary>${x.answers[i]?.ok?'✓':'↗'} Задание ${i+1} · ${x.answers[i]?.ok?'верно':'нужен разбор'}</summary><p class="formula">${F(t.prompt)}</p><p>Твой ответ: ${E(x.answers[i]?.value||'—')}</p>${t.solution.map((r,n)=>`<p class="formula">${n+1}. ${F(r)}</p>`).join('')}<p class="formula">Ответ: ${F(displayAnswer(t.answer))} ${E(t.unit||'')}</p></details>`).join('')}<div class="actions"><button class="primary" id="examPractice">Вернуться к тренировке</button><a href="#progress">Посмотреть весь прогресс →</a></div><p class="note">Этот результат сохранён. Повторение этих же заданий не выдаётся за новую самостоятельную проверку.</p>`;$('#examPractice').onclick=()=>go(`#lesson/${l.id}/practice`);return}
 const t=pool[x.n];let submitted=false;host.innerHTML=`<p class="eyebrow">Проверка · ${x.n+1} из 5</p><div class="progressbar"><span style="width:${x.n*20}%"></span></div><div class="exercise-prompt formula">${F(t.prompt)}</div>${answerUI(t.answer,t.options,x.draft,'answer',t)}<div id="feedback" class="feedback" role="status" aria-live="polite"></div><p class="note" id="examHelpNote">${x.aided?'Открыто повторение: результат будет отмечен как работа с помощью. ':'Переход к учебным материалам отметит проверку как работу с повторением. '}Ответы и разбор появятся после всех пяти заданий.</p>`;bindAnswer(t.options,v=>{if(submitted||!validAnswer(v,t.answer))return;submitted=true;x.answers.push({value:v,ok:equivalent(v,t.answer)});x.n++;x.draft='';if(x.n===5){x.complete=true;x.score=x.answers.filter(a=>a.ok).length;x.finished=new Date().toISOString()}save();examView(l,s)},v=>{x.draft=v;save()});
}
function basics(l){$('#helpContent').innerHTML=`<p class="eyebrow">Можно сделать шаг назад</p><h2>Повторим основу</h2><p>Текущее задание и введённый ответ сохранены. После повторения нажми «Вернуться к прежнему заданию».</p>${(l.prereq?.length?l.prereq:[0]).filter(id=>id!==l.id).map(id=>lesson(id)?`<a class="prereq-link" href="#lesson/${id}/theory" data-prereq>${E(lesson(id).title)} →</a>`:'').join('')}<details><summary>Подсмотреть таблицу умножения</summary><label>Число <select id="multiplyNumber">${Array.from({length:8},(_,i)=>`<option>${i+2}</option>`).join('')}</select></label><div id="multiplyTable" class="formula"></div></details>`;const sel=$('#multiplyNumber');const table=()=>{$('#multiplyTable').innerHTML=Array.from({length:9},(_,i)=>`${sel.value} × ${i+1} = ${Number(sel.value)*(i+1)}`).join('<br>')};sel.onchange=table;table();$$('[data-prereq]').forEach(a=>a.onclick=()=>{store.returnTo=location.hash;save();$('#helpDialog').close()});$('#helpDialog').showModal()}
function reportText(){return ['Виленкин · 5 класс · часть 1','Дата: '+new Date().toLocaleString('ru-RU'),'Самостоятельно: '+total('independent'),'После исправления: '+total('corrected'),'С подсказкой: '+total('assisted'),'',...DATA.map(l=>`${l.id>24?'Практикум':l.id+'.'} ${l.title}: практика ${resultCount(l.id)}/${practicePool(l).length}, проверка ${ls(l.id).exam?.complete?ls(l.id).exam.score+'/5'+(ls(l.id).exam.aided?' (с повторением)':''):'не завершена'}`),'','Прогресс этого браузера; отправка в кабинет не выполнялась.'].join('\n')}
function download(name,content,mime){const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function progress(){const checked=DATA.filter(l=>done(l.id)).length;$('#main').innerHTML=`<p class="eyebrow">Твоя работа</p><h1>Уже получается</h1><p class="muted">Здесь отдельно видны самостоятельные решения и работа с помощью.</p><div class="metrics"><div class="metric"><strong>${total('independent')}</strong><span>Самостоятельно</span></div><div class="metric"><strong>${total('corrected')}</strong><span>После исправления</span></div><div class="metric"><strong>${total('assisted')}</strong><span>С подсказкой</span></div><div class="metric"><strong>${checked}/${DATA.length}</strong><span>Тем проверено</span></div></div><div class="actions"><button class="primary" id="copyReport">Скопировать сводку учителю</button><button id="downloadReport">Скачать сводку</button><button id="backupProgress">Сохранить прогресс в файл</button><button id="printReport">Распечатать</button></div><div id="reportFeedback" role="status"></div><div class="panel table-wrap"><table class="results-table"><thead><tr><th>Тема</th><th>Практика</th><th>С помощью</th><th>Проверка</th></tr></thead><tbody>${DATA.map(l=>`<tr><td><a href="#lesson/${l.id}/practice">${E(l.title)}</a></td><td>${resultCount(l.id)}/${practicePool(l).length}</td><td>${resultCount(l.id,'assisted')}</td><td>${ls(l.id).exam?.complete?ls(l.id).exam.score+' / 5'+(ls(l.id).exam.aided?' · с повторением':''):'—'}</td></tr>`).join('')}</tbody></table></div><details class="panel"><summary>Вернуться к затруднениям</summary>${DATA.flatMap(l=>practicePool(l).map((t,i)=>({l,t,i,s:taskstate(l.id,t)}))).filter(x=>x.s.attempts>0&&(!x.s.solved||x.s.result!=='independent')).map(x=>`<p><a href="#lesson/${x.l.id}/practice/${x.i}">${E(x.l.title)} · задание ${x.i+1}</a></p>`).join('')||'<p>Пока здесь пусто.</p>'}</details><p class="note">Сводка никуда не отправляется автоматически. Для другого устройства можно перенести файл прогресса.</p><details class="panel"><summary>Перенести прогресс на это устройство</summary><p>Загрузи ранее сохранённый файл. Перед заменой текущего прогресса появится подтверждение.</p><input type="file" id="importProgress" accept="application/json"><div id="importFeedback" role="status"></div></details>`;
 $('#copyReport').onclick=async()=>{try{await navigator.clipboard.writeText(reportText());$('#reportFeedback').textContent='Сводка скопирована. Можно вставить её в сообщение учителю.'}catch(e){$('#reportFeedback').innerHTML='<label>Скопируй текст из поля<textarea id="reportCopy" readonly></textarea></label>';$('#reportCopy').value=reportText();$('#reportCopy').select()}};$('#downloadReport').onclick=()=>download('vilenkin-5-part1-results.txt',reportText(),'text/plain;charset=utf-8');$('#backupProgress').onclick=()=>download('vilenkin-5-part1-progress.json',JSON.stringify(store),'application/json');$('#printReport').onclick=()=>window.print();$('#importProgress').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>STORE_LIMIT*4)throw Error('size');const text=await f.text();if(text.length>STORE_LIMIT)throw Error('size');const next=decodeStore(JSON.parse(text));if(!confirm('Заменить текущий прогресс данными из файла? Сначала можно отменить и сохранить нынешний прогресс.'))return;store=next;storageOK=true;if(save()){$('#saveWarning').hidden=true;$('#saveNote').textContent='Прогресс сохраняется в этом браузере.'}render()}catch(err){$('#importFeedback').textContent=err.message==='size'?'В файле слишком много записей для загрузки в курс. Текущие результаты сохранены.':'Не удалось прочитать файл прогресса. Текущие результаты сохранены.'}};
}
function book(){
 const exs=BOOK.exercises||[],q=route.number||'',found=exs.find(e=>e.number===q||/^\d+$/.test(q)&&e.kind==='page'&&e.printedPage===Number(q));if(found){bookExercise(found);return}
 $('#main').innerHTML=`<p class="eyebrow">Навигатор по оригиналу</p><h1>Страницы учебника</h1><p class="muted">Открой нужную страницу или проверочную работу. Рядом найдёшь тему курса и тренировку вычислений.</p><div class="row book-tools"><label>Страница или проверочная работа<input class="search" id="bookSearch" placeholder="Например, 7 или К15.1" value="${E(q)}"></label><label>Тема<select id="bookLesson"><option value="all">Все темы</option>${DATA.map(l=>`<option value="${l.id}">${E(l.title)}</option>`).join('')}</select></label><a href="textbook.pdf" target="_blank" rel="noopener">Открыть весь учебник ↗</a></div><details class="panel"><summary>О навигаторе и учебнике</summary><p>Виленкин и соавторы, «Математика. 5 класс», часть 1, 2023.</p><p>${E(BOOK.source?.note||'Навигатор ведёт к страницам оригинального учебника. Авторские задания курса не являются готовыми решениями всех его номеров.')}</p></details><div id="bookResults"></div>`;
 const update=()=>{bookPage=0;renderBookList()};$('#bookSearch').oninput=update;$('#bookLesson').onchange=update;renderBookList();
}
function renderBookList(){
 const q=$('#bookSearch').value.trim().toLowerCase().replace(/,/g,'.'),tid=$('#bookLesson').value;
 const rows=BOOK.exercises.filter(e=>(!q||e.number.toLowerCase().includes(q)||String(e.title||'').toLowerCase().includes(q))&&(tid==='all'||e.lesson===Number(tid))),page=rows.slice(bookPage*40,(bookPage+1)*40);
 $('#bookResults').innerHTML=`<p class="note">Найдено страниц и работ: ${rows.length}</p><div class="book-list">${page.map(e=>`<div class="book-card"><a href="#book/${encodeURIComponent(e.number)}">${E(e.number)}</a><small>${e.kind==='check'?E(e.title)+' · стр. '+e.printedPage:'Страница учебника'}</small><small>${store.notes[e.number]?.done?'✓ Работа разобрана с учителем':''}</small></div>`).join('')}</div><div class="actions">${bookPage>0?'<button id="bookPrev">← Назад</button>':''}${(bookPage+1)*40<rows.length?'<button id="bookNext">Далее →</button>':''}</div>`;
 if($('#bookPrev'))$('#bookPrev').onclick=()=>{bookPage--;renderBookList()};if($('#bookNext'))$('#bookNext').onclick=()=>{bookPage++;renderBookList()};
}
function bookExercise(e){
 const n=store.notes[e.number]||(store.notes[e.number]={text:'',done:false}),l=lesson(e.lesson),title=e.kind==='page'?'Страница '+e.printedPage:(e.title||e.number)+' · стр. '+e.printedPage;
 $('#main').innerHTML=`<a href="#book">← Навигатор по учебнику</a><div class="row space" style="margin-top:20px"><h1>${E(title)}</h1><a href="textbook.pdf#page=${e.pdfPage}" target="_blank" rel="noopener">Страница ${e.printedPage} · открыть отдельно ↗</a></div>${l?`<div class="callout"><p>Тема: <a href="#lesson/${l.id}/theory">${E(l.title)}</a> · <a href="#lesson/${l.id}/steps">Авторские примеры по шагам</a></p></div>`:''}${arithmeticButton()}<iframe title="Оригинальная страница ${e.printedPage} учебника" class="book-view" src="textbook.pdf#page=${e.pdfPage}&view=FitH"></iframe><p class="note">Если страница не видна на телефоне, нажми «открыть отдельно» выше. Здесь показана страница оригинала. Автоматического разбора каждого её задания нет.</p><div class="panel"><label for="bookNote">${e.kind==='page'?'Мои записи к этой странице':'Мои записи к проверочной работе'}</label><textarea id="bookNote" maxlength="${NOTE_LIMIT}" placeholder="Укажи номер задания и запиши вычисления или вопрос учителю…">${E(n.text)}</textarea><label><input type="checkbox" id="bookDone" ${n.done?'checked':''}> Моя работа разобрана с учителем</label><p class="note">Эта отметка — твоя запись. Она не засчитывается как автоматическая проверка ответов.</p></div>`;
 $('#trainArithmetic').onclick=()=>openArithmetic(l);$('#bookNote').oninput=e=>{e.target.value=bounded(e.target.value,NOTE_LIMIT);n.text=e.target.value;save()};$('#bookDone').onchange=e=>{n.done=e.target.checked;save()};
}
// Direct/new-tab PDF links also count as consultation during an unfinished check.
function recordPdfHelp(event){
 if(event.type==='auxclick'&&event.button!==1)return;
 const link=event.target?.closest?.('a[href]');if(!link||!/^textbook\.pdf(?:[?#]|$)/.test(link.getAttribute('href')||''))return;
 markOpenExamHelp({view:'book'});
 const note=$('#examHelpNote');if(note)note.textContent='Открыто повторение: результат будет отмечен как работа с помощью. Ответы и разбор появятся после всех пяти заданий.';
}
function render(){if(cleanup){cleanup();cleanup=null}route=parseRoute();markOpenExamHelp(route);document.body.classList.toggle('focus-mode',store.focus);$('#focusToggle').textContent=store.focus?'Обычный вид':'На уроке';$('#focusToggle').setAttribute('aria-pressed',String(store.focus));({home,lesson:renderLesson,progress,book})[route.view]();document.title=route.view==='lesson'?`${lesson(route.id).title} · Виленкин 5`:'Виленкин · 5 класс · Часть 1'}
async function init(){try{const files=window.VILENKIN_DATA?.lessons||await Promise.all([1,2,3,4,5].map(n=>fetch(`data/lessons-${n}.json`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()})));DATA=files.flat().sort((a,b)=>a.id-b.id);const rawBook=window.VILENKIN_DATA?.book||await fetch('data/textbook-index.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()});BOOK={...rawBook,exercises:(rawBook.exercises||[]).concat(rawBook.checks||[])};if(DATA.length!==29||new Set(DATA.map(l=>l.id)).size!==29||!Array.from({length:29},(_,i)=>i).every(id=>lesson(id)))throw Error('incomplete course');load();render();$('#openArithmetic').onclick=()=>openArithmetic();document.addEventListener('click',recordPdfHelp);document.addEventListener('auxclick',recordPdfHelp);window.addEventListener('hashchange',()=>{render();window.scrollTo({top:0})});$('#focusToggle').onclick=()=>{store.focus=!store.focus;save();render()};$('#closeHelp').onclick=()=>$('#helpDialog').close();$('.skip').onclick=e=>{e.preventDefault();$('#main').focus();$('#main').scrollIntoView({block:'start'})};}catch(e){
 const notice=document.createElement('div');notice.setAttribute('role','alert');
 notice.innerHTML='<p>Задания не загрузились. Проверь соединение и попробуй ещё раз. Сохранённые результаты остаются в браузере.</p><button type="button">Повторить загрузку</button>';
 notice.querySelector('button').onclick=()=>location.reload();
 const entry=$('.grade5-entry');
 if(entry)entry.querySelector('.entry-start').replaceWith(notice);
 else $('#main').replaceChildren(notice);
 console.error(e);
}}
// The offline bundle has an absolute catalogue link and no local year pages.
const catalogue=$('.top nav a[href="/courses/"]');
if(catalogue&&!window.VILENKIN_DATA){
 catalogue.textContent='Все курсы';
 const annual=document.createElement('a');
 annual.href='/courses/vilenkin-5/';
 annual.textContent='Обе части';
 catalogue.after(annual);
 $('.top nav a[href="#home"]').textContent='Часть 1';
}
init();

// Keep the existing site's navigation button in the course menu as on Peterson 5.
// The dialogue stays positioned relative to the viewport inside the same shadow root.
function placeVilenkinNavigator() {
  const host = document.getElementById('maxexam-public-assistant');
  const menu = document.querySelector('header.top nav');
  if (!host?.shadowRoot || !menu) return;
  const style = document.createElement('style');
  style.textContent = `
    :host { display: inline-flex !important; position: static !important; contain: none !important; min-height: 0 !important; }
    .launcher { position: static; width: auto; height: auto; min-height: 44px; padding: 6px 10px; gap: 6px; border-radius: 10px; box-shadow: none; }
    .launcher-mark { width: 22px; height: 22px; font-size: 18px; }
    .launcher-label { display: block; position: static; width: auto; height: auto; overflow: visible; clip-path: none; white-space: normal; }
    .launcher-label strong { font-size: 15px; }
    .launcher-label > span { display: none; }
  `;
  host.shadowRoot.append(style);
  menu.append(host);
}
if (document.readyState === 'complete') placeVilenkinNavigator();
else window.addEventListener('DOMContentLoaded', placeVilenkinNavigator, {once: true});
})();
