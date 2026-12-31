'use strict';
(()=>{
const {esc:E,fmt:F,equivalent}=CourseMath;
const managed=window.MathExamLearning?.managed===true||/(?:^|[?&])learning=1(?:&|$)/.test(location.search||'');
const KEY='mathexam-vilenkin6-v1',ANSWER_LIMIT=managed?200:2000,NOTE_LIMIT=managed?4000:50000;
let contracts=null,managedSpec=null,managedReady=false,managedReadonly=true,applying=false,rendering=false,notify=()=>{},allData=[],allBook=null;
let managedBook={query:'',page:0,filter:'all'},managedHelp=null,pendingNote=null;
const bounded=(value,limit)=>String(value).slice(0,limit);
let DATA=[],BOOK=null,store={version:1,lessons:{},notes:{},last:null,returnTo:null,focus:false},storageOK=true,cleanup=null;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const groups=[{name:'Вычисления и построения',ids:[1,2,3,4,5,24],range:'стр. 14–42'},{name:'Смешанные числа',ids:[6,7,8,9,10,11,12,13,14,15,16,17,25],range:'стр. 43–118'},{name:'Отношения и пропорции',ids:[18,19,20,21,22,23,26],range:'стр. 119–156'}];
let route={view:'home'},bookPage=0;
function ls(id){return store.lessons[id]||(store.lessons[id]={theory:false,example:0,examples:{},practice:0,tasks:{},lab:{},exam:null})}
function taskstate(id,t){const s=ls(id);return s.tasks[t.id]||(s.tasks[t.id]={draft:'',attempts:0,help:0,solved:false,result:null})}
let previousRaw=null;
function save(kind='input',details={}){
 if(managed)return saveManaged(kind,details);
 if(!storageOK)return false;
 try{
  if(route.tab==='practice'&&localStorage.getItem(KEY)!==previousRaw){
   storageOK=false;
   warn('В другой вкладке есть изменения. Они сохранены. Здесь можно продолжить до обновления страницы и скачать свою копию в разделе результатов.');
   return false;
  }
  previousRaw=JSON.stringify(store);
  localStorage.setItem(KEY,previousRaw);
  return true;
 }catch(e){storageOK=false;warn('Не удалось сохранить изменения в этом браузере. Можно продолжать и скачать результаты.');return false}}
function warn(t){$('#saveWarning').hidden=false;$('#saveWarning').textContent=t;$('#saveNote').textContent=managed?'Статус облачного сохранения показан в кабинете.':'Сохранение в браузере недоступно.'}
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
   if(!ts.solved&&ts.attempts&&ts.draft&&x.checked===true)ts.checked=true;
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
function load(){if(managed)return;try{const raw=localStorage.getItem(KEY);previousRaw=raw;if(raw){if(raw.length>5e6)throw Error('size');store=decodeStore(JSON.parse(raw));}}catch(e){storageOK=false;warn('Сохранённые данные не удалось прочитать. Прежняя запись сохранена без изменений; результаты этой сессии можно скачать.')}}
function validAnswer(value,expected,practiceOnly=false){
 const v=String(value).trim();if(!v){feedback('Сначала запиши ответ.');return false}
 if(v.length>ANSWER_LIMIT){feedback('Ответ слишком длинный. Запиши только ответ.');return false}
 const answers=Array.isArray(expected)?expected:[expected];
 if(answers.every(a=>CourseMath.parse(a)!==null)&&CourseMath.parse(v)===null){feedback(practiceOnly?'Запиши число. Если вводишь дробь, проверь, что знаменатель не равен нулю. Попытка пока не засчитана.':'Запиши число: например, 0,75, 3/4 или 2 1/3. Знаменатель не может быть нулём. Попытка пока не засчитана.','error');return false}
 return true;
}
function markOpenExamHelp(nextRoute){
 if(!(nextRoute.view==='book'||nextRoute.view==='lesson'&&nextRoute.tab!=='check'))return;
 let changed=false;for(const s of Object.values(store.lessons)){if(s.exam&&!s.exam.complete&&!s.exam.aided){s.exam.aided=true;changed=true}}
 if(changed)save();
}

function lesson(id){return DATA.find(l=>l.id===Number(id))}
function done(id){const x=ls(id).exam;return !!x?.complete&&!x.aided&&x.score>=4}
function resultCount(id,type){return Object.values(ls(id).tasks).filter(t=>t.solved&&(!type||t.result===type)).length}
function total(type){return DATA.reduce((n,l)=>n+resultCount(l.id,type),0)}
function badge(t){return t?.solved?`<span class="badge ${E(t.result)}">${({independent:'Самостоятельно',corrected:'После исправления',assisted:'С подсказкой'})[t.result]}</span>`:''}
function go(hash){if(managed&&(!managedReady||managedReadonly))return;if(pendingNote){showPendingNote();return;}hash=managed?safeManagedRoute(hash):hash;if(location.hash===hash){render();save('navigate')}else location.hash=hash}
function parseRoute(){const h=location.hash.slice(1);const m=h.match(/^lesson\/(\d+)(?:\/(theory|steps|practice|check))?(?:\/(\d+))?$/);if(m&&lesson(m[1]))return{view:'lesson',id:Number(m[1]),tab:m[2]||'theory',index:m[3]!==undefined?Number(m[3]):null};if(h.startsWith('book/')){try{return{view:'book',number:decodeURIComponent(h.slice(5))}}catch(e){return{view:'book',number:''}}};return{view:['book','progress'].includes(h)?h:'home'}}
function linkFor(l){return `#lesson/${l.id}/theory`}
function home(){const completed=DATA.filter(l=>done(l.id)).length;const last=store.last;const target=last?`#lesson/${last.id}/${last.tab}`:'#lesson/0/theory';$('#main').innerHTML=`<section class="hero"><div><p class="eyebrow">Виленкин · 2024 · часть 1</p><h1>Математика,<br>которая становится понятной.</h1><p class="muted">Посмотри на модель. Собери решение по шагам. Попробуй сам — в своём темпе.</p><div class="actions"><button class="primary" id="startCourse">${last?'Продолжить занятие':'Начать с повторения'} →</button><a href="#book">Найти номер учебника</a><a href="https://mathexam-board-ladynata.msk1.amvera.tech/learning/#course=vilenkin6" class="cloud-entry">Открыть в кабинете →</a></div><p class="metric-line">23 темы · 3 практикума · повторение основ</p></div><div class="hero-art" aria-label="Одна вторая равна трём шестым"><div class="dots"><i></i><i></i><i></i></div><p class="eyebrow">Одна мысль — один шаг</p><div class="fraction-strip"><span class="filled"></span><span class="filled"></span><span class="filled"></span><span></span><span></span><span></span></div><div class="formula">${F('[[1/2]] = [[3/6]]')}</div><p>Части стали меньше.<br>Закрашенная доля осталась прежней.</p></div></section><div class="intro-line"><div><strong>Перед началом</strong><p class="muted">Разряды, действия с числами и признаки делимости</p></div><a href="#lesson/0/theory">Повторить основы →</a></div><div class="row space"><h2>Твой маршрут</h2><span class="muted">Проверено: ${completed} из ${DATA.length}</span></div><div class="course-grid">${groups.map((g,i)=>`<section class="course-section"><span class="section-num">${i+1}</span><h2>${g.name}</h2><p class="note">${g.range}</p>${g.ids.map(id=>{let l=lesson(id);return l?`<a class="topic-link" href="${linkFor(l)}"><span>${id>23?'↗':String(id).padStart(2,'0')}</span><b>${E(l.title)}</b><span class="status" aria-label="${done(id)?'Проверка пройдена':'Тема доступна'}">${done(id)?'✓':'›'}</span></a>`:''}).join('')}</section>`).join('')}</div><details class="panel"><summary>Что входит в курс</summary><p>Все 23 основные темы первой части, вводное повторение и три практикума. ${DATA.reduce((n,l)=>n+l.examples.length,0)} авторских пошаговых разбора и ${DATA.reduce((n,l)=>n+l.tasks.length,0)} заданий с проверкой.</p><p>Оригинальные номера учебника доступны в разделе «Учебник». Авторские упражнения созданы по темам и не являются сплошным решебником всех номеров. Дополнительные темы из рубрик учебника включены в правила и практикумы.</p><p>На этой открытой странице прогресс хранится в браузере. Чтобы продолжать с другого устройства и работать вместе с учителем, открой курс в кабинете. Прежние записи из браузера туда автоматически не переносятся.</p></details>`;$('#startCourse').onclick=()=>go(target)}
function sidebar(id){if(managed)return '';return `<aside class="sidebar"><button id="mobileMenu" aria-expanded="false">☰ Темы курса</button><div class="side-topics"><a href="#home">← Весь курс</a><a class="${id===0?'current':''}" href="#lesson/0/theory">Повторение основ</a>${groups.map(g=>`<details ${g.ids.includes(id)?'open':''}><summary>${g.name}</summary>${g.ids.map(n=>lesson(n)?`<a class="${id===n?'current':''}" href="#lesson/${n}/theory">${n<=23?n+'. ':''}${E(lesson(n).title)} ${done(n)?'✓':''}</a>`:'').join('')}</details>`).join('')}</div></aside>`}
function renderLesson(){const l=lesson(route.id),s=ls(l.id);store.last={id:l.id,tab:route.tab};save();const seq=managed?[l.id]:[0,...groups.flatMap(g=>g.ids)],idx=seq.indexOf(l.id);$('#main').innerHTML=`<div class="layout">${sidebar(l.id)}<article class="lesson">${store.returnTo&&store.returnTo!==location.hash?`<div class="return-box"><button id="returnTask">← Вернуться к прежнему заданию</button></div>`:''}<header class="lesson-head"><div class="row"><span class="eyebrow">${l.id>23?'Практикум':l.id===0?'Вводное повторение':`Тема ${l.id} из 23`}</span><a href="textbook.pdf#page=${l.page+1}" target="_blank" rel="noopener">Учебник · стр. ${l.page}${l.endPage!==l.page?'–'+l.endPage:''} ↗</a></div><h1>${E(l.title)}</h1><p>${E(l.goal)}</p></header><nav class="tabs" aria-label="Этапы занятия">${[['theory','Понять'],['steps','По шагам'],['practice','Тренировка'],['check','Проверка']].map(([k,t])=>`<button data-tab="${k}" class="${route.tab===k?'active':''}" aria-current="${route.tab===k?'step':'false'}">${t}</button>`).join('')}</nav><div id="lessonBody"></div><div class="lesson-nav">${idx>0?`<a href="#lesson/${seq[idx-1]}/theory">← ${E(lesson(seq[idx-1]).title)}</a>`:'<span></span>'}${idx<seq.length-1?`<a href="#lesson/${seq[idx+1]}/theory">${E(lesson(seq[idx+1]).title)} →</a>`:''}</div></article></div>`;
 $$('.tabs button').forEach(b=>b.onclick=()=>go(`#lesson/${l.id}/${b.dataset.tab}`));if($('#mobileMenu'))$('#mobileMenu').onclick=()=>{const side=$('.sidebar');side.classList.toggle('open');$('#mobileMenu').setAttribute('aria-expanded',side.classList.contains('open'))};if($('#returnTask'))$('#returnTask').onclick=()=>{const h=store.returnTo;store.returnTo=null;save();go(h)};
 ({theory:theory,steps:steps,practice:practice,check:examView})[route.tab](l,s);
}
function theory(l,s){$('#lessonBody').innerHTML=`<section class="panel"><p class="eyebrow">Исследуй</p><div id="labHost"></div></section><section class="panel"><h2>Главная мысль</h2>${l.rules.map(r=>`<div class="rule"><h3>${E(r.title)}</h3><p class="formula">${F(r.text)}</p></div>`).join('')}<details><summary>Где легко ошибиться</summary>${l.pitfalls.map(t=>`<p class="formula">${F(t)}</p>`).join('')}</details><div class="actions"><button class="primary" id="theoryNext">Попробовать по шагам →</button><button class="help-link" id="openBasics">Нужны основы</button></div></section>`;
 if(window.mountLab)cleanup=window.mountLab($('#labHost'),l.lab,{state:s.lab,onChange:v=>{s.lab=v;save('model')}});else $('#labHost').textContent='Модель недоступна. Теория и задания работают.';
 $('#theoryNext').onclick=()=>{s.theory=true;save();go(`#lesson/${l.id}/steps`)};$('#openBasics').onclick=()=>basics(l);
}
function inputQuestion(prompt){
 const parts=String(prompt||'').trim().split(/(?<=[.!?])\s+/u).filter(Boolean);
 const question=[...parts].reverse().find(p=>/\?|^(?:Найди|Сколько|Каков|Какое|Какую|Назови|Вычисли|Запиши|Укажи|Определи|Выбери|Реши|На сколько|Во сколько|Что)/u.test(p));
 return question||parts[parts.length-1]||'Запиши результат вычисления.';
}
function answerUI(answer,options,value='',id='answer',context={}){
 const question=inputQuestion(context.prompt),unit=context.unit?` Единица ответа: ${E(context.unit)}.`:'',numeric=CourseMath.parse(Array.isArray(answer)?answer[0]:answer)!==null;
 const format=numeric?' Введи только число. Можно записать 0,75, 3/4 или 2 1/3.':' Запиши только ответ.';
 return options?.length?`<p class="answer-instruction formula">${F(question)}${unit} Выбери один вариант.</p><div class="options" role="group" aria-label="${E(question)}">${options.map((o,i)=>`<button type="button" data-option="${i}">${F(o)}</button>`).join('')}</div>`:`<form class="answer-form" id="answerForm"><label class="formula" for="${id}">${F(question)}${unit}${format}</label><input id="${id}" maxlength="${ANSWER_LIMIT}" autocomplete="off" spellcheck="false" inputmode="${String(answer).includes('/')?'text':numeric?'decimal':'text'}" value="${E(bounded(value,ANSWER_LIMIT))}"><button class="primary" type="submit">Проверить</button></form>`;
}
function bindAnswer(options,submit,onDraft=()=>{}){if(options?.length){$$('[data-option]').forEach(b=>b.onclick=()=>submit(options[Number(b.dataset.option)]))}else{const a=$('#answer');a.oninput=()=>{a.value=bounded(a.value,ANSWER_LIMIT);onDraft(a.value)};$('#answerForm').onsubmit=e=>{e.preventDefault();a.value=bounded(a.value,ANSWER_LIMIT);submit(a.value)}}}
function feedback(text,cls=''){const el=$('#feedback');el.className='feedback '+cls;el.innerHTML=F(text)}
function steps(l,s){const i=route.index!==null?Math.min(route.index,l.examples.length-1):s.example||0;s.example=i;const ex=l.examples[i];const st=s.examples[i]||(s.examples[i]={n:0,rows:[],draft:'',help:false,revealed:false});const complete=st.n>=ex.steps.length;
 $('#lessonBody').innerHTML=`<section class="panel"><div class="row space"><p class="eyebrow">Авторский разбор · ${i+1} из ${l.examples.length}</p><div class="step-choice">${l.examples.map((e,n)=>`<button data-example="${n}" class="${n===i?'selected':''}" aria-label="Разбор ${n+1}">${n+1}</button>`).join('')}</div></div><div class="exercise-prompt formula">${F(ex.prompt)}</div><div class="steps">${ex.steps.slice(0,st.n).map((step,n)=>`<section class="step completed"><p class="step-num">Шаг ${n+1} · ${st.rows[n]?.help?'с подсказкой':'собран'}</p><p class="formula">${F(step.prompt)}</p><div class="result formula">${F(step.explain)} <strong>${F(displayAnswer(step.answer))}</strong></div></section>`).join('')}${complete?`<div class="callout"><h3>Решение собрано</h3><p class="formula">Ответ: <strong>${F(displayAnswer(ex.answer))}</strong> ${E(ex.unit||'')}.</p><p class="note">Разбор — это обучение. Самостоятельность проверим на других заданиях.</p></div><div class="actions"><button class="primary" id="nextExample">${i<l.examples.length-1?'Следующий разбор →':'К тренировке →'}</button></div>`:`<section class="step current"><p class="step-num">Шаг ${st.n+1} из ${ex.steps.length}</p><p class="formula">${F(ex.steps[st.n].prompt)}</p>${answerUI(ex.steps[st.n].answer,ex.steps[st.n].options,st.draft,'answer',ex.steps[st.n])}<button id="stepHint">Хочешь подсказку?</button><button class="help-link" id="stepReveal">Показать этот шаг</button><div id="feedback" class="feedback" role="status" aria-live="polite"></div><div id="stepHelp"></div></section>`}</div><button class="help-link" id="openBasics">Нужны основы</button></section>`;
 $$('[data-example]').forEach(b=>b.onclick=()=>{s.example=Number(b.dataset.example);save();go(`#lesson/${l.id}/steps/${s.example}`)});$('#openBasics').onclick=()=>basics(l);
 if(complete){$('#nextExample').onclick=()=>{if(i<l.examples.length-1){s.example=i+1;save();go(`#lesson/${l.id}/steps/${i+1}`)}else go(`#lesson/${l.id}/practice`)};return}
 const step=ex.steps[st.n];let advanced=false;function advance(help,answer){if(advanced)return;advanced=true;const checkedStep=st.n;st.rows.push({help:help||st.help});st.n++;st.help=false;st.revealed=false;st.draft='';save(answer===undefined?'hint':'check',answer===undefined?{}:{scope:'example',exampleIndex:i,step:checkedStep,answer});steps(l,s);$('.step.current')?.scrollIntoView({block:'nearest'})}
 function showStepHelp(){if(!st.revealed)return;$('#stepHelp').innerHTML=`<div class="callout"><p class="formula">${F(step.explain)}</p><p class="formula">Результат этого шага: <strong>${F(displayAnswer(step.answer))}</strong>${step.unit?' '+E(step.unit):''}.</p><button id="continueStep" class="primary" type="button">Продолжить с подсказкой →</button></div>`;$('#continueStep').onclick=()=>advance(true)}
 if(st.help)feedback(step.hint,'hint');showStepHelp();bindAnswer(step.options,v=>{if(advanced||!validAnswer(v,step.answer))return;if(equivalent(v,step.answer)){advance(false,v)}else{st.draft=v;save('check',{scope:'example',exampleIndex:i,step:st.n,answer:v});feedback('Пока не совпало. Попробуй ещё раз или открой подсказку.','error')}},v=>{st.draft=v;save()});$('#stepHint').onclick=()=>{if(advanced)return;st.help=true;save('hint');feedback(step.hint,'hint')};$('#stepReveal').onclick=()=>{if(advanced)return;st.help=true;st.revealed=true;save('hint');showStepHelp()};
}
function displayAnswer(a){if(Array.isArray(a))a=a[0];return String(a).replace(/^(-?\d+)\/(\d+)$/,'[[$1/$2]]').replace(/^(-?\d+) (\d+)\/(\d+)$/,'$1 [[$2/$3]]')}
// Supplementary checks are shared by exercises practising the same skill.
// The first source ID names the trial, so seeing it elsewhere is a repeat.
const topicPairs=new Map();
if(!managed)for(const [ids,action,check,prompt,answer,solution,options] of [
 [["0-01"], "Раздели выражение на два слагаемых. В каждом сначала выполни своё действие.", "Подчеркни знаки умножения и деления. Что нужно выполнить до сложения?", "Вычисли 36 : 4 + 2 × 7.", "23", "Сначала 36 : 4 = 9 и 2 × 7 = 14. Сложи результаты.", null],
 [["0-02"], "Обведи скобки и досчитай их до конца, прежде чем умножать.", "Проверь, что внешний множитель относится ко всей сумме.", "Вычисли (30 : 5 + 2) × 4.", "32", "В скобках 6 + 2 = 8. Умножь всю восьмёрку на 4.", null],
 [["0-03"], "Совмести запятые, допиши нуль в пустом разряде сотых.", "Начни с сотых и проверь перенос десятка в следующий разряд.", "Вычисли 5,8 + 0,47.", "6,27", "5,80 + 0,47 даёт 6 целых и 27 сотых.", null],
 [["0-04"], "Запиши целое число с двумя нулями после запятой. Для вычитания сотых размени единицу.", "Сложи предполагаемую разность с вычитаемым.", "Вычисли 9 − 3,42.", "5,58", "Из 900 сотых вычитаем 342 сотых.", null],
 [["0-05"], "Умножь числа без запятых. Сосчитай все знаки после обеих запятых.", "Сравни результат с первым множителем. Второй меньше единицы.", "Вычисли 1,4 × 0,6.", "0,84", "14 × 6 = 84. Возвращаем две цифры после запятой.", null],
 [["0-06"], "Передвинь запятую в обоих числах на столько знаков, чтобы делитель стал целым.", "Умножь частное на исходный делитель.", "Вычисли 6,3 : 0,7.", "9", "Увеличиваем оба числа в 10 раз и делим 63 на 7.", null],
 [["0-07"], "Подпиши разряды справа от запятой по порядку, не пропуская ноль.", "Первая цифра после запятой показывает десятые. Сдвинься ещё на один разряд.", "Какая цифра стоит в разряде сотых числа 9,263?", "6", "За цифрой десятых 2 стоит цифра сотых 6.", null],
 [["0-08"], "Вычисли сумму цифр. Проверь её делимость на девять.", "Сравни сумму цифр с ближайшими кратными девяти.", "Делится ли 452 на 9? Введи да или нет.", "нет", "4 + 5 + 2 = 11. Между 9 и 18 кратных девяти нет.", null],
 [["0-09"], "Оставь только чётные числа и проверь у них последнюю цифру на делимость на 5.", "В списке нужны кратные десяти. Подсчитай их.", "Сколько чисел из 14, 20, 35, 40 и 70 делятся и на 2, и на 5?", "3", "Подходят числа 20, 40 и 70.", null],
 [["0-10"], "Если число записано десятичной дробью, сначала вырази его в долях единицы. Найди наибольший общий делитель числителя и знаменателя.", "Найди наибольший общий делитель обоих чисел. Раздели на него числитель.", "При сокращении [[30/45]] на наибольший общий делитель какой получится числитель?", "2", "Обе части дроби делятся на 15. Делим 30 на 15 и получаем числитель 2.", null],
 [["0-12"], "Сколько раз длина одного куска помещается во всей ленте? Приведи обе длины к одной единице.", "Умножь число кусков на длину одного.", "Сколько кусков по 0,4 м получится из 6 м ленты?", "15", "600 см делим на 40 см.", null],
 [["0-13"], "Запиши стоимость одной тетради столько раз, сколько их купили. Замени сумму умножением.", "Раздели общую стоимость на количество.", "Сколько рублей стоят 8 блокнотов по 23 рубля?", "184", "20 × 8 + 3 × 8 = 160 + 24.", null],
 [["1-01", "1-02", "1-03", "1-04", "1-07", "1-08", "1-09"], "Сосчитай все значения, включая нули и повторы. Раздели сумму именно на это количество.", "Если каждому дать поровну, сумма останется прежней. Умножь найденное среднее на количество.", "Найди среднее арифметическое 0, 7 и 14.", "7", "Сумма равна 21. Нуль участвует наравне с остальными числами. Делим на 3.", null],
 [["1-05"], "Среднее показывает одинаковую долю каждого слагаемого. Восстанови сумму умножением.", "Раздели предполагаемую сумму на число слагаемых.", "Среднее шести чисел равно 9. Чему равна сумма?", "54", "Заменяем каждое число средним. Получаем 6 × 9.", null],
 [["1-06"], "Восстанови сумму всей группы по среднему. Вычти сумму известных чисел.", "Подставь своё число и пересчитай среднее.", "Среднее трёх чисел равно 11. Два из них 7 и 12. Найди третье.", "14", "Нужна сумма 33. Известные числа дают 19. Вычитаем 19 из 33.", null],
 [["1-10", "1-11", "1-12", "1-13"], "Запиши для каждого участка путь и время. Весь путь раздели на всё время, учитывая и остановку, если она есть.", "Умножь среднюю скорость на общее время. Сравни со всем пройденным путём.", "Велосипедист ехал 1 ч со скоростью 12 км/ч и 2 ч со скоростью 18 км/ч, затем отдыхал 1 ч. Найди среднюю скорость за всё время в км/ч.", "12", "Путь равен 12 + 36 = 48 км. Делим на 4 часа с учётом отдыха.", null],
 [["2-01"], "Запиши процент как число сотых. Проверь место запятой.", "Сколько единиц получится, если таких долей взять сто?", "Запиши 18 % десятичной дробью.", "0,18", "18 % — это 18 сотых.", null],
 [["2-02"], "Единица соответствует ста процентам. Вырази данное число в сотых.", "Раздели полученное число процентов на 100.", "Сколько процентов составляет 0,62?", "62", "В числе 0,62 содержатся 62 сотых.", null],
 [["2-03", "2-04", "2-07", "3-09", "13-06", "26-10"], "Найди величину одного процента от целого. Умножь её на заданное число процентов.", "Раздели найденную часть на всё количество и переведи в проценты.", "В коробке 150 карандашей, 16 % из них синие. Сколько синих карандашей?", "24", "Один процент равен 1,5. Берём 16 таких долей.", null],
 [["2-05", "2-11", "16-04"], "Раздели указанную часть на число соответствующих ей процентов. Восстанови сто процентов.", "Вычисли названный процент от своего результата.", "Вычисли 24 страницы составляют 15 % книги. Сколько страниц в книге?.", "160", "На один процент приходится 24 : 15 страницы. Умножаем на 100.", null],
 [["2-06", "2-10", "18-09"], "Назови число, которое здесь принимают за сто процентов. Раздели часть на это число и умножь на 100.", "Найди свой процент от общего числа и сравни с данной частью.", "Из 40 задач решены 18. Какой процент решён?", "45", "Доля решённых равна 18/40. Умножаем на 100.", null],
 [["2-08", "13-08", "24-01"], "Ты ищешь цену после скидки. Вычти процент скидки из ста и найди эту часть цены.", "Прибавь к новой цене сумму скидки. Сравни с исходной ценой.", "Пенал стоил 600 рублей. Найди цену в рублях после скидки 15 %.", "510", "Платим 85 % цены. Стоимость одного процента 6 рублей, берём 85 таких частей.", null],
 [["2-09", "24-03"], "Найди величину прибавки от первоначальной цены. Прибавь её к этой цене.", "Увеличенная цена должна быть больше исходной ровно на сумму повышения.", "Цена 900 рублей выросла на 20 %. Какова новая цена в рублях?", "1080", "20 % от 900 равны 180. Добавляем 180 к 900.", null],
 [["2-12"], "Вырази в процентах ту часть саженцев, которая не прижилась. Найди её от общего числа.", "Сложи обе группы и сопоставь с общей посадкой.", "Из 400 саженцев прижились 95 %. Сколько не прижилось?", "20", "Не прижились 5 %. Это 4 × 5 саженцев.", null],
 [["3-01", "3-02", "3-03", "3-04", "3-07"], "Установи, какую долю полного оборота занимает сектор. Возьми эту долю от 360°.", "Раздели полученный угол на 360° и сравни доли.", "На круговой диаграмме 15 % круга заняты спортом. Найди угол сектора в градусах.", "54", "Один процент круга составляет 3,6°. Берём 15 таких частей.", null],
 [["3-05", "3-06"], "Сначала найди отношение угла сектора к полному обороту. Переведи эту долю в проценты.", "Проверь, какой угол приходится на один процент от полного круга.", "Сектор имеет угол 162°. Сколько процентов круга он занимает?", "45", "Умножаем долю 162/360 на 100.", null],
 [["3-08", "3-12"], "Раздели угол сектора на 360°. Умножь на величину, соответствующую всему кругу.", "Сравни долю найденного количества с долей угла.", "Расходы составляют 800 рублей. Сектор книг равен 135°. Сколько рублей потрачено на книги?", "300", "Сектор занимает 135/360 = 3/8 круга. Берём три восьмых всех расходов.", null],
 [["3-10", "3-13"], "Сложи известные части в одних единицах. Вычти их из целого круга и вырази остаток в процентах.", "Переведи известные углы в проценты и проверь сумму всех долей.", "Два сектора равны 72° и 144°. Сколько процентов круга осталось?", "40", "Осталось 360° − 216° = 144°. В процентах это 144 : 360 × 100.", null],
 [["3-11"], "Сложи два известных угла и вычти сумму из полного оборота.", "Все три сектора вместе составляют полный круг.", "Круг разделён на три сектора. Два угла 110° и 85°. Найди третий в градусах.", "165", "Два сектора занимают 195°. Вычитаем из 360°.", null],
 [["4-01", "4-03", "4-07", "4-09"], "Найди наибольший угол, вычислив недостающий при необходимости. Сравни его с прямым углом.", "Проверь, есть ли угол в 90° или больше него.", "Углы треугольника равны 35°, 55° и 90°. Какой это треугольник по углам?", "прямоугольный", "Угол 90° прямой, поэтому треугольник прямоугольный.", ["остроугольный", "прямоугольный", "тупоугольный"]],
 [["4-02"], "Сопоставь угол с прямым углом. Выбирай название по углам, а не по сторонам.", "Найди наибольший из углов и определи его вид.", "Углы равны 35°, 40° и 105°. Определи вид треугольника по углам.", "тупоугольный", "Наибольший угол больше прямого. Это тупоугольный треугольник.", ["остроугольный", "прямоугольный", "тупоугольный"]],
 [["4-04", "4-06"], "Сравни три длины попарно. Установи, сколько сторон совпадают по длине.", "Отметь равные стороны одинаковыми штрихами.", "У треугольника стороны 8, 8 и 5 см. Выбери вид по сторонам.", "равнобедренный", "Две стороны имеют равную длину, третья отличается. Треугольник равнобедренный.", ["разносторонний", "равнобедренный", "равносторонний"]],
 [["4-05"], "Для классификации по сторонам сравни длины, углы здесь вычислять не нужно.", "Проверь отдельно каждую пару сторон.", "Стороны треугольника 5, 6 и 8 см. Выбери вид по сторонам.", "разносторонний", "Все три длины разные. Это разносторонний треугольник.", ["разносторонний", "равнобедренный", "равносторонний"]],
 [["4-08"], "Вычти оба известных угла из суммы углов треугольника.", "Сумма всех трёх углов равна развёрнутому углу.", "Два угла треугольника 47° и 65°. Найди третий в градусах.", "68", "Из 180° вычитаем сумму 112°.", null],
 [["4-10"], "Сложи все три числа и сравни с суммой внутренних углов треугольника.", "Проверь, что все углы положительны и вместе составляют 180°.", "Существует ли треугольник с углами 70°, 85°, 25°? Введи да или нет.", "да", "Все углы положительны, их сумма 180°. Такой треугольник существует.", null],
 [["4-11", "4-12"], "Обведи весь контур треугольника. Сложи длины всех сторон, включая равные.", "Каждая сторона должна войти в сумму один раз.", "У рамки стороны 8, 8 и 9 см. Сколько сантиметров ленты нужно по контуру?", "25", "Складываем три стороны 8 + 8 + 9.", null],
 [["4-13"], "Сначала найди суммарную длину двух равных сторон. Вычти её из периметра.", "Подставь третью сторону и пересчитай периметр.", "Периметр равен 40 см. Две стороны по 13 см. Какова третья в см?", "14", "Две стороны занимают 26 см из 40.", null],
 [["5-01", "5-02", "5-09"], "Запиши каждый различный элемент один раз. Ноль тоже может быть элементом.", "Зачеркни повторы и пересчитай оставшиеся записи.", "Сколько разных букв в слове «кошка»?", "4", "Разные буквы к, о, ш, а. Проверь каждую букву слева направо.", null],
 [["5-03"], "Проверь, есть ли хотя бы один подходящий элемент. Одна запись в фигурных скобках уже задаёт непустое множество.", "Выпиши все подходящие числа по одному разу.", "Сколько натуральных чисел строго между 7 и 8?", "0", "После 7 сразу идёт 8. Концы промежутка исключены.", null],
 [["5-05"], "Проверь каждый элемент выбранного набора по исходному списку. Одного лишнего элемента достаточно для отказа.", "Попробуй найти контрпример для каждого варианта.", "Какое множество является подмножеством {1, 3, 5}?", "{1, 5}", "У 1 и 5 есть место в исходном множестве. В других парах есть лишняя цифра.", ["{1, 2}", "{1, 5}", "{3, 4}"]],
 [["5-06", "5-08"], "Для пересечения оставь лишь то, что есть одновременно в обоих множествах.", "Отметь совпадающие числа двумя цветами. Посчитай отмеченные дважды.", "Сколько элементов в пересечении {1, 4, 6, 9} и {2, 4, 9}?", "2", "Общие элементы 4 и 9.", null],
 [["5-07", "5-10", "5-11"], "При сложении размеров двух групп общая часть попадает в сумму дважды. Убери одну её копию.", "Сначала найди тех, кто входит только во вторую группу, затем добавь всю первую.", "В двух кружках по 12 человек, пятеро входят в оба. Сколько разных участников?", "19", "Второй кружок добавляет 12 − 5 новых участников к первым 12.", null],
 [["5-12", "5-13"], "Раздели участников на непересекающиеся группы. Вычти тех, кто не подходит под вопрос.", "Из группы с известной общей численностью вычти пересечение.", "Из 17 пловцов 8 ещё и бегают. Сколько пловцов не бегают?", "9", "Из 17 участников исключаем 8 бегунов.", null],
 [["6-01", "6-02", "6-03"], "Посчитай различные натуральные делители. У простого числа их ровно два.", "Для каждого кандидата поищи делитель, отличный от единицы и самого числа.", "Какое из чисел 15, 23 и 27 простое?", "23", "15 и 27 делятся на 3. Для 23 проверяем простые 2 и 3, следующий простой в квадрате уже больше 23.", null],
 [["6-04", "6-10"], "Пробуй простые делители по возрастанию, учитывая ограничение на их размер.", "Убедись, что выбранное число делит исходное без остатка и меньших подходящих нет.", "Назови наименьший простой делитель 55.", "5", "Число 55 не делится на 2 и на 3, но делится на 5.", null],
 [["6-05", "6-06", "6-08"], "Деление на один и тот же простой множитель можно повторять. Проверь произведение всех полученных множителей.", "Выдели все множители 2, затем проверь делимость остатка на 3.", "В разложении 84 = 2 · 2 · 3 · □ какой простой множитель пропущен?", "7", "Произведение известных множителей 12. Делим 84 на 12.", null],
 [["7-01", "7-02", "7-03", "7-04", "7-05", "7-06", "7-09", "7-10"], "Ищи число, на которое делятся обе величины без остатка. Из подходящих выбери наибольшее.", "Разложи оба числа на простые множители и перемножь общие с учётом повторов.", "Найди НОД чисел 40 и 60.", "20", "60 − 40 = 20. Общий делитель обязан делить разность. Проверяем, что 20 делит оба числа.", null],
 [["7-07"], "Ищи общий простой делитель. Обоим числам не обязательно быть простыми.", "Проверь, чему равен НОД.", "Взаимно просты ли 22 и 33? Введи да или нет.", "нет", "Оба числа делятся на 11, значит, они не взаимно просты.", null],
 [["7-08"], "Проверь, имеется ли у двух чисел общий делитель больше единицы.", "Сравни простые множители двух чисел.", "Взаимно просты ли 9 и 16? Введи да или нет.", "да", "У 9 есть только простой множитель 3, а у 16 только 2. Общих простых множителей нет.", null],
 [["8-01", "8-02", "8-03", "8-04", "8-05", "8-06", "8-07", "8-08", "8-10"], "Начни с большего числа и перебери его кратные до первого, которое делится и на меньшее.", "Разложи числа на простые множители. Возьми каждый в максимальной из двух степеней.", "Найди НОК чисел 12 и 15.", "60", "Проверяем 15, 30, 45, 60. Впервые на 12 делится 60.", null],
 [["8-09"], "Проверь утверждение на двух числах, из которых одно делится на другое.", "Сопоставь простые множители двух чисел.", "Равен ли НОК чисел 8 и 9 их произведению? Введи да или нет.", "да", "Числа взаимно простые. Для них НОК равен произведению.", null],
 [["8-11"], "Начни с 2. Вычеркни единицу и составные числа, затем проверь разность, если ищешь пару.", "Проверь простоту обеих границ каждой пары с разностью 2.", "Сколько пар простых чисел с разностью 2 есть среди чисел от 1 до 10?", "2", "Остаются 2, 3, 5 и 7. Подходят пары 3 и 5, 5 и 7.", null],
 [["8-12"], "Выпиши делители парами, затем исключи само число и сложи оставшиеся различные делители.", "Проверь, что единица осталась в списке, а само число исключено.", "Найди сумму натуральных делителей 6, кроме самого числа.", "6", "Складываем 1, 2 и 3.", null],
 [["9-01", "9-04", "9-05", "9-09", "9-10"], "Выпиши знаменатели. Найди первое кратное наибольшего, которое делится на каждый из остальных.", "Раздели найденный знаменатель на каждый из исходных. Затем проверь, нет ли меньшего общего кратного.", "Найди наименьший общий знаменатель дробей [[1/6]] и [[3/14]].", "42", "Среди 14, 28, 42 первым на 6 делится 42.", null],
 [["9-02", "9-03", "9-07"], "Сначала раздели новый знаменатель на прежний. Этим множителем умножь числитель нужной дроби.", "Сократи полученную дробь. Сравни с исходной.", "Дробь [[3/7]] приводят к знаменателю 35. Чему равен числитель?", "15", "Знаменатель вырос в 5 раз. Числитель тоже умножаем на 5.", null],
 [["9-06", "9-08"], "Сравни знаменатели. Чтобы значение дроби сохранилось, числитель изменяют во столько же раз.", "Умножь старый знаменатель на найденное число и проверь новый знаменатель.", "Какой дополнительный множитель нужен для перехода от [[2/9]] к знаменателю 36?", "4", "Чтобы из 9 получить 36, нужно умножить на 36 : 9.", null],
 [["9-11"], "Проверь два требования одновременно. Сравни и стороны, и углы.", "Проверь каждую фигуру по обоим условиям правильности.", "Какой треугольник обязательно правильный?", "равносторонний", "При равных сторонах треугольника равны и все его углы.", ["прямоугольный", "равносторонний", "разносторонний"]],
 [["10-01", "10-03", "10-05", "10-10"], "Найди общий знаменатель и вырази каждую дробь в одинаковых долях. Складывай числители.", "Вычти из полученной суммы второе слагаемое и сравни с первым.", "Вычисли [[1/6]] + [[3/8]].", "13/24", "Общий знаменатель 24. Складываем 4 и 9 двадцать четвёртых.", null],
 [["10-02", "10-04", "10-06", "10-11", "25-08"], "Если ищешь слагаемое, вычти известное из суммы. Приведи дроби к общему знаменателю до вычитания.", "Прибавь вычтенную дробь к полученной разности.", "Найди x, если x + [[1/4]] = [[2/3]].", "5/12", "От 8 двенадцатых отнимаем 3 двенадцатых.", null],
 [["10-07", "10-08"], "Приведи обе дроби к общему знаменателю. Сравни новые числители, сохраняя порядок дробей.", "Умножь числитель каждой дроби на знаменатель другой и сравни произведения.", "Сравни [[4/10]] и [[6/15]].", "=", "Обе дроби сокращаются до двух пятых.", ["<", "=", ">"]],
 [["10-09"], "Сократи каждую дробь до несократимой и сравни результаты.", "Запиши обе дроби с одним знаменателем.", "Сравни [[5/6]] и [[7/9]].", ">", "Получаются 15 и 14 восемнадцатых. Первая дробь больше.", ["<", "=", ">"]],
 [["10-12", "10-13"], "Перепиши все части с общим знаменателем. Сначала выполни действие в скобках, если они есть.", "Проследи за знаком перед скобками, вычитается вся разность.", "Вычисли 1 − ([[5/8]] − [[1/4]]).", "5/8", "В скобках 5/8 − 2/8 = 3/8. Из восьми восьмых вычитаем три.", null],
 [["11-01", "11-02", "11-03", "11-10"], "Сложи отдельно целые и дробные части. Если в дробной сумме есть целая единица, перенеси её в целую часть.", "Сложи только дробные части и оцени, понадобится ли ещё одна целая единица.", "Вычисли 3 [[2/3]] + 2 [[5/6]].", "13/2", "Целые дают 5. Дробные части дают 4/6 + 5/6 = 1 и 3/6. Итого 6 и 1/2.", null],
 [["11-04", "11-06", "11-12"], "Уравняй знаменатели дробных частей. Проверь, можно ли вычесть дробную часть без размена единицы.", "Прибавь к результату вычитаемое по частям.", "Вычисли 7 [[5/6]] − 3 [[1/3]].", "9/2", "Целые дают 4. Из пяти шестых вычитаем две шестых, остаётся половина.", null],
 [["11-05", "11-07", "11-08", "11-11"], "Приведи дробные части к общему знаменателю. Если не хватает долей, уменьши целую часть на единицу и добавь эту единицу долями.", "Проверь размен. Число целых уменьшилось на один, а дробная часть увеличилась ровно на единицу.", "Вычисли 8 [[1/5]] − 3 [[7/10]].", "9/2", "Вместо 8 и 2/10 берём 7 и 12/10. Теперь 7 − 3 = 4, а 12/10 − 7/10 = 5/10.", null],
 [["11-13"], "При смене направления собственная скорость та же. Определи, сколько скоростей течения составляет разность.", "Сравни расстояния от средней скорости до каждого значения.", "Скорости по течению и против него 16,5 и 10,5 км/ч. Найди скорость течения в км/ч.", "3", "Разность 6 км/ч соответствует двум скоростям течения. Делим пополам.", null],
 [["12-01", "12-02", "12-05", "12-08", "12-10"], "Распредели множитель на целую и на дробную части. Сократи дроби до вычисления произведений.", "Умножь каждую часть смешанного числа отдельно и сложи результаты.", "Вычисли 2 [[1/4]] × 6.", "27/2", "Удваиваем 6 и добавляем четверть от 6. Получаем 12 + 1 и 1/2.", null],
 [["12-03", "12-04", "12-06", "12-07"], "Разложи один множитель на целую и дробную части. Умножь второй на каждую из них и сложи.", "Прикинь, между какими целыми лежит произведение. Затем проверь распределительное свойство.", "Вычисли 2 [[1/2]] × 1 [[1/2]].", "15/4", "Берём 2 и 1/2, прибавляем половину этого числа, то есть 1 и 1/4. Получаем 3 и 3/4.", null],
 [["12-11", "12-13"], "До последнего действия вычисли значения каждой части. Сохрани скобки и множители при подстановке.", "Подставь числа со скобками, отметь, где выполняется умножение.", "Найди (x + [[1/4]]) × 4 при x = 1 [[1/2]].", "7", "В скобках 1 и 3/4. Умножаем отдельно целую и дробную части на 4.", null],
 [["12-12", "23-19"], "Сначала найди площадь пола в квадратных метрах. Затем примени расход на один квадратный метр.", "Раздели весь расход на площадь. Должна получиться норма на единицу площади.", "Комната 3 [[1/2]] м на 4 м. Сколько граммов краски нужно при расходе 120 г на квадратный метр?", "1680", "Площадь равна 14 м². На каждый метр площади берём по 120 г.", null],
 [["13-01", "13-02", "13-03", "13-04", "13-05", "13-07"], "Установи, что принято за целое. Найди одну долю по знаменателю, затем возьми столько долей, сколько указывает числитель.", "Раздели найденную часть на исходное число. Сверь отношение с заданной дробью.", "Найди [[5/6]] от 42.", "35", "Одна шестая равна 7. Берём пять таких долей.", null],
 [["13-09", "13-10"], "Вычти из целого израсходованную часть. Если в вопросе нужна доля остатка, считай её от новой величины.", "После каждого действия подписывай, что теперь принято за целое.", "Из 90 л воды израсходовали треть, затем четверть остатка. Сколько литров взяли во второй раз?", "15", "Осталось 90 − 30 = 60 л. Во второй раз взяли четверть от 60.", null],
 [["13-16", "13-18", "14-16"], "Выдели основание и вершину вне его. Каждой стороне основания соответствует одна боковая грань.", "Посчитай стороны основания. Само основание тоже входит в число граней.", "Сколько всего граней у шестиугольной пирамиды?", "7", "К шести боковым треугольникам добавляется одно основание.", null],
 [["13-19"], "Найди сторону одного из четырёх равных треугольников. Длина его стороны при сгибании сохраняется.", "Сложи длины двух рёбер модели, чтобы получить сторону исходной заготовки.", "Середины сторон равностороннего треугольника со стороной 18 см соединили. Заготовку сложили по этим линиям в пирамиду. Найди длину ребра в см.", "9", "Сторона маленького треугольника равна половине 18 см.", null],
 [["14-01", "14-02", "14-05", "14-06"], "Разбей число на удобные слагаемые или раскрой скобки. Проверь, что множитель применён к обеим частям.", "Выполни вычисление двумя способами, сначала раскрыв скобки, а затем сложив дроби.", "Вычисли 24 × ([[1/6]] + [[3/8]]).", "13", "После распределения получаем 24 : 6 + 24 : 8 × 3, то есть 4 + 9.", null],
 [["14-03", "14-04", "14-10"], "Найди повторяющийся множитель и вынеси за скобки. Сохрани знак между оставшимися числами.", "Для проверки вычисли два произведения отдельно.", "Вычисли [[3/7]] × 26 − [[3/7]] × 5.", "9", "Выносим 3/7. В скобках 26 − 5 = 21. Берём три седьмых от 21.", null],
 [["14-07", "14-08", "14-09"], "Запиши перед одиноким x коэффициент 1. После вынесения x выполни действие с коэффициентами.", "Подставь x = 1 в исходное выражение и проверь коэффициент.", "Вынеси x в выражении x − [[2/5]]x. Чему равен итоговый коэффициент?", "3/5", "У первого слагаемого коэффициент 1. Вычитаем 2/5 из пяти пятых.", null],
 [["14-17"], "Отметь все вершины основания. Осталась ещё вершина вне него.", "Проверь, откуда выходят боковые рёбра пирамиды.", "Сколько вершин у семиугольной пирамиды?", "8", "К семи вершинам основания добавляем одну вершину вне основания.", null],
 [["14-18"], "Разбей рёбра на две группы, в основании и идущие к вершине.", "Сравни количество боковых рёбер с количеством вершин основания.", "Сколько рёбер у пятиугольной пирамиды?", "10", "В основании пять рёбер, ещё пять соединяют вершины основания с верхней точкой.", null],
 [["15-01", "15-02", "15-03"], "Произведение числа и обратного равно единице. Проверь, возможно ли это для выбранного числа.", "Умножь свой результат на исходное число.", "Найди число, обратное [[5/8]].", "8/5", "В произведении дробей 5 и 8 должны сократиться. Меняем числитель и знаменатель местами.", null],
 [["15-09", "15-10"], "Найди делимое и делитель. Обрати только делитель и замени деление умножением.", "Умножь частное на размер одного куска. Получится общая длина.", "На сколько кусков по [[3/4]] м разрежут ленту длиной 5 [[1/4]] м?", "7", "Всего 21 четверть метра. В одном куске 3 четверти. Делим 21 на 3.", null],
 [["15-07", "15-08"], "Проверь место нуля относительно знака деления. Попробуй подобрать частное с помощью умножения.", "Существует ли единственное число, которое при умножении на делитель даёт делимое?", "Можно ли разделить нуль на [[4/5]]? Введи да или нет.", "да", "Делитель отличен от нуля. Частное равно нулю, что проверяется умножением.", null],
 [["15-16", "15-17", "15-18", "15-19", "15-20"], "Поставь точки на границах. Равенство разрешено только там, где есть черта под знаком. Выпиши подходящие натуральные числа.", "Проверь оба крайних числа и их ближайших соседей.", "Сколько натуральных чисел удовлетворяют условию 3 ≤ n < 9?", "6", "Подходят числа от 3 до 8 включительно. Считаем 8 − 3 + 1.", null],
 [["16-01", "16-02", "16-03", "16-06", "16-07", "16-08"], "Дана часть, требуется целое. Дели значение части на её долю. Для обыкновенной дроби можно сначала найти одну долю по числителю.", "Умножь предполагаемое целое на указанную дробь.", "Известно, что [[4/7]] книги составляют 36 страниц. Сколько страниц в книге?", "63", "На одну седьмую приходится 36 : 4 = 9 страниц. Берём семь долей.", null],
 [["16-09", "16-10"], "Найди долю, которая осталась после расхода или скидки. Данная величина соответствует именно остатку.", "Вычти из своего первоначального значения указанную часть и сравни с остатком.", "После скидки 20 % цена равна 640 рублям. Найди исходную цену в рублях.", "800", "640 рублей составляют 80 %. Делим на 80 и умножаем на 100.", null],
 [["17-01", "17-02", "17-03", "17-07", "17-09"], "Отдельно вычисли числитель и знаменатель с учётом порядка действий. Затем раздели верхнее значение на нижнее.", "Умножь своё частное на значение знаменателя. Сверь с числителем.", "Числитель 6 + 4 × 3, знаменатель 8 − 5. Найди значение дроби.", "6", "Сначала в числителе умножаем 4 на 3. Получаем 18 сверху и 3 снизу.", null],
 [["17-04", "17-05", "17-06"], "Сначала выполни действия над чертой. При делении на дробь обрати только значение под чертой.", "Проверь результат умножением на дробь в знаменателе.", "Числитель [[1/4]] + [[1/2]], знаменатель [[1/5]]. Найди значение.", "15/4", "В числителе 3/4. Деление на 1/5 заменяем умножением на 5.", null],
 [["17-08"], "Вычисли выражение под чертой. От него зависит, допустимо ли деление.", "Проверь, какая часть дроби равна нулю.", "Числитель 8 − 8, знаменатель 7. Имеет ли дробь значение? Введи да или нет.", "да", "Знаменатель не равен нулю, нулевой числитель допустим.", null],
 [["17-10", "25-10"], "Сложи все расходы и отдельно найди общее количество товара в нужных единицах. Раздели первую сумму на вторую.", "Умножь среднюю цену на общую массу покупки и сравни с затратами.", "Купили 2 кг по 100 рублей за кг и 3 кг по 150 рублей за кг. Какова средняя цена в рублях за кг?", "130", "Заплатили 200 + 450 = 650 рублей за 5 кг. Делим 650 на 5.", null],
 [["17-16", "17-17", "17-18", "17-19"], "Нарисуй два основания призмы. Каждой стороне одного основания соответствует боковая грань.", "Отдельно посчитай многоугольники оснований и боковые прямоугольники.", "Сколько всего граней у прямой пятиугольной призмы?", "7", "Пять боковых граней и два основания.", null],
 [["17-20", "17-21"], "Рассмотри оба основания и рёбра между ними. Различай точки и соединяющие их отрезки.", "Посчитай рёбра каждого основания и отдельно боковые рёбра.", "Сколько рёбер у четырёхугольной призмы?", "12", "В двух основаниях 8 рёбер. Ещё 4 соединяют соответствующие вершины.", null],
 [["17-22"], "Представь поверхность тела. Можно ли составить её целиком из плоских многоугольников?", "Сравни границу шара с плоскими гранями призмы.", "Какое тело ограничено только плоскими многоугольниками?", "куб", "У куба шесть квадратных граней. У остальных тел есть криволинейная поверхность.", ["шар", "куб", "цилиндр"]],
 [["18-01", "18-02", "18-03", "18-04"], "Запиши отношение в заданном порядке. Первое число дели на второе. Сравни частное с единицей.", "Умножь результат на второе число. Должно получиться первое.", "Найди отношение 1,2 к 0,8.", "3/2", "Умножаем оба числа на 10. Отношение 12 к 8 сокращаем на 4.", null],
 [["18-05"], "Поменяй члены отношения местами. Затем проверь произведение двух отношений.", "Умножь исходную дробь на предполагаемую обратную.", "Найди обратное отношение для 5 : 12. Ответ запиши дробью.", "12/5", "Начинаем со второго числа и делим его на первое.", null],
 [["18-07", "19-09", "19-10", "20-05", "20-06", "20-07", "25-04"], "Установи расход, цену или выработку на одну единицу. Затем возьми нужное количество единиц.", "Составь таблицу из двух строк. Проверь, одинаково ли отношение стоимости к количеству.", "За 3 м ткани заплатили 510 рублей. Сколько рублей стоят 4 м такой ткани?", "680", "Один метр стоит 510 : 3 = 170 рублей. Умножаем эту цену на 4.", null],
 [["18-08"], "Сначала вырази обе длины в одной единице. Потом раздели первую на вторую.", "Переведи всё в сантиметры, чтобы избежать десятичных дробей.", "Найди отношение 75 см к 3 м.", "1/4", "3 м = 300 см. Сокращаем дробь 75/300.", null],
 [["18-10", "18-16", "25-05", "26-09"], "Сложи числа отношения. Различай количество частей в целом и в названной группе. Найди величину одной части, если известна масса или количество.", "Распредели всё поровну между частями и сложи части нужной группы.", "Вычисли 42 флажка разделили в отношении 2 к 5. Сколько во второй группе?.", "30", "Всего 7 частей. Одна часть равна 6 флажкам. Во второй группе 5 частей.", null],
 [["18-17", "24-05"], "Вычти прежнее значение из нового. Процент изменения считай от первоначального значения.", "Сравни коэффициент роста с единицей и переведи разницу в проценты.", "Вчера было 60 книг, сегодня 78. На сколько процентов увеличилось число книг?", "30", "Прибавка 18 относится к исходным 60. Делим и умножаем на 100.", null],
 [["19-01"], "Отметь крайние и средние члены. Сравни их произведения.", "Сократи обе дроби и сравни их значения.", "Верна ли пропорция 3 : 8 = 9 : 20? Введи да или нет.", "нет", "3 × 20 = 60, а 8 × 9 = 72. Произведения различаются.", null],
 [["19-02"], "Сократи обе дроби или сравни произведение крайних членов с произведением средних.", "Проверь, во сколько раз изменились оба члена первого отношения.", "Верна ли пропорция 5 : 9 = 15 : 27? Введи да или нет.", "да", "Во втором отношении оба числа увеличились втрое. Отношения равны.", null],
 [["19-03"], "Запиши четыре члена в одну строку. Отметь первый и последний красным, два внутренних синим.", "Проверь, что у выбранных чисел разные места относительно знаков деления.", "В пропорции 3 : 4 = 6 : 8 найди произведение крайних членов.", "24", "Крайние члены стоят на концах строки. Перемножаем 3 и 8.", null],
 [["19-04", "19-05", "19-06", "19-07", "19-08", "19-16", "19-17"], "Отметь крайние и средние члены. Запиши равенство произведений с неизвестным слева. Если есть скобки, сохрани их.", "Подставь результат в пропорцию и сравни оба отношения.", "Реши пропорцию x : 9 = 4 : 3.", "12", "Слева оставляем x. Получаем 3x = 9 × 4. Делим обе части на 3.", null],
 [["20-01", "20-02", "20-03", "20-04"], "Проверь, что остаётся постоянным при изменении первой величины. При прямой зависимости это отношение, при обратной — произведение. Может не подходить ни одно.", "Удвой первую величину. Для того же пути выясни, как должно измениться время.", "Для одного пути без остановок скорость и время движения связаны какой пропорциональностью?", "обратная", "Произведение скорости на время равно неизменному пути. Значит, зависимость обратная.", ["прямая", "обратная", "никакая"]],
 [["20-08", "20-09"], "Запиши произведение двух величин для исходного случая. Какое произведение остаётся постоянным для той же работы или пути?", "Сравни новое и старое количество работников. Изменение времени должно быть обратным.", "Три одинаковых станка выполняют заказ за 8 часов. За сколько часов сделают его четыре таких станка?", "6", "Всего 24 станко-часа. Делим на 4.", null],
 [["20-10"], "Запиши данное отношение в виде частного. Умножь обе части равенства на знаменатель.", "Проверь отношение найденного значения к x.", "Если y : x = 5, чему равно y при x = 9?", "45", "Умножаем 5 на значение x.", null],
 [["21-01", "21-02", "21-04", "21-05", "21-06"], "Умножь длину на плане на знаменатель масштаба. Полученную длину в сантиметрах переведи в требуемые единицы.", "Определи, сколько метров соответствует одному сантиметру. Умножь на длину отрезка.", "Масштаб плана 1 : 500. Дорожка на плане 7 см. Какова её длина в метрах?", "35", "Один сантиметр означает 500 см, или 5 м. Берём 7 таких участков.", null],
 [["21-03", "21-10"], "Запиши отношение длины изображения к реальной длине в одинаковых единицах. Проверь, что именно увеличили.", "Умножь размер детали на коэффициент увеличения и сравни с изображением.", "На чертеже масштаба 3 : 1 отрезок имеет длину 27 мм. Сколько миллиметров в действительности?", "9", "Изображение втрое больше детали. Делим 27 на 3.", null],
 [["21-07", "21-08", "21-09"], "Переведи реальное расстояние в сантиметры. Раздели его на знаменатель масштаба.", "Умножь длину на карте на знаменатель масштаба. Восстанови реальную длину.", "Дорога длиной 3 км показана в масштабе 1 : 50 000. Сколько сантиметров на карте?", "6", "В 3 км содержится 300 000 см. Делим на 50 000.", null],
 [["21-16", "21-17"], "Раздели отрезок на две части. Сравни отношение меньшей к большей с отношением большей ко всему отрезку.", "Проверь, что большая часть длиннее половины, но меньше целого.", "Приближённое отношение большей части ко всему отрезку равно 0,618. Найди большую часть отрезка длиной 50 см в сантиметрах.", "30,9", "Доля 0,618 от 50 равна половине 61,8.", null],
 [["21-18"], "Раздели числитель на знаменатель. Выровняй запятые перед вычитанием.", "Прибавь разность к меньшему числу и сравни с дробью.", "На сколько [[3/4]] больше 0,618?", "0,132", "3/4 = 0,750. Из 750 тысячных вычитаем 618 тысячных.", null],
 [["21-19"], "Перемножь массу груза и длину плеча с каждой стороны. При равновесии произведения совпадают.", "Сравни отношения плеч и масс. Длинное плечо требует меньшей массы.", "Груз 9 кг находится в 20 см от опоры. Какая масса в кг на плече 30 см уравновесит рычаг?", "6", "Приравниваем произведения. Делим 9 × 20 на 30.", null],
 [["22-01", "22-02", "22-08", "22-09"], "Опусти перпендикуляр на ось. Сравни расстояние до оси и расстояние между точкой и отражением.", "Представь сгиб бумаги по оси. Отмеченные точки должны совпасть.", "До оси от точки 4 см. Найди расстояние в см от точки до её отражения.", "8", "До линии сгиба 4 см и ещё 4 см за ней.", null],
 [["22-17"], "Мысленно выполни полуоборот вокруг центра. Сравни положение всех вершин после поворота с исходным.", "Соедини противоположные вершины и найди общую середину.", "Есть ли у квадрата центр симметрии? Введи да или нет.", "да", "При полуобороте вокруг пересечения диагоналей противоположные вершины меняются местами.", null],
 [["22-04", "22-05", "22-06", "22-07", "22-16"], "Перебери линии сгиба через центр или вершину фигуры. При наложении должны совпадать обе половины.", "Отметь возможные оси через вершины и через середины сторон. Убери повторы.", "Сколько осей симметрии имеет правильный шестиугольник?", "6", "Три оси через пары противоположных вершин и ещё три через середины противоположных сторон.", null],
 [["22-10"], "Построй отражения обоих концов. Проверь, может ли отражение растянуть отрезок.", "Сложи лист по оси. Оба отрезка должны совместиться.", "Длина отрезка 4,6 см. Найди в сантиметрах длину отражённого отрезка.", "4,6", "Отражение сохраняет длины. Длина остаётся 4,6 см.", null],
 [["22-18"], "Сравни цвета у каждой пары зеркальных точек, а не только контур.", "Сложи рисунок по предложенной линии и сравни цвет каждой половины с её отражением.", "У квадрата верхняя половина белая, нижняя синяя. Вертикальная прямая через центр является осью симметрии рисунка? Введи да или нет.", "да", "При вертикальном сгибе верх совмещается с верхом, а низ с низом. Цвета совпадают.", null],
 [["23-01", "23-02"], "Отметь центр на диаметре. Сколько радиусов отложено вдоль этого отрезка?", "Проверь, что удвоенный радиус даёт полный диаметр.", "Диаметр мяча 26 см. Каков радиус в см?", "13", "Центр делит диаметр пополам. Делим 26 на 2.", null],
 [["23-04", "23-05", "23-08", "26-01", "26-02"], "Требуется длина границы. Найди диаметр, если дан радиус, и умножь диаметр на указанное значение π.", "Раздели длину на π и сравни с диаметром.", "Найди длину окружности радиуса 5 см в см при π = 3,14.", "31,4", "Диаметр равен 10 см. Умножаем 10 на 3,14.", null],
 [["23-06", "23-07", "23-09", "26-03"], "Для площади нужен квадрат радиуса. Сначала проверь, радиус дан или диаметр.", "Раздели площадь на π и проверь квадрат радиуса.", "Диаметр круглой наклейки 8 см. Найди площадь в см² при π = 3,14.", "50,24", "Радиус равен 4 см. Умножаем 16 на 3,14.", null],
 [["23-10"], "Раздели длину окружности на π. Какой отрезок получился?", "Подставь найденный диаметр в формулу длины окружности.", "Длина окружности 28,26 см. Найди диаметр в см при π = 3,14.", "9", "В формуле длины делим обе части на π. Получаем 28,26 : 3,14.", null],
 [["23-16", "23-17"], "Выясни, нужна только дуга или весь контур, включая диаметр. Сначала найди половину длины окружности.", "Выдели отдельно прямую и кривую части границы.", "У полукруга радиус 5 см. Найди длину всей границы в см при π = 3,14.", "25,7", "Длина дуги 15,7 см. Прибавляем диаметр 10 см.", null],
 [["23-18"], "Найди площадь всего круга. Какая её доля требуется в вопросе?", "Умножь найденное значение на четыре и сравни с площадью всего круга.", "Радиус круга 8 см. Найди площадь его четверти в см² при π = 3,14.", "50,24", "Площадь круга 3,14 × 64. Четверть этой площади равна 3,14 × 16.", null],
 [["23-20"], "Раздели площадь на π. Получишь квадрат радиуса. Подбери положительное число с таким квадратом.", "Возведи свой ответ в квадрат и умножь на π.", "Площадь круга 113,04 см². Найди радиус в см при π = 3,14.", "6", "Квадрат радиуса равен 113,04 : 3,14 = 36. Положительный радиус равен 6.", null],
 [["23-21", "26-07"], "За один оборот проходит длина окружности. Умножь на число оборотов и проверь единицы длины.", "Раздели путь на количество оборотов и сверь с длиной окружности.", "Колесо диаметра 50 см без проскальзывания сделало 20 оборотов. Найди путь в метрах при π = 3,14.", "31,4", "Один оборот даёт 157 см. За 20 оборотов пройдено 3140 см.", null],
 [["24-02", "24-04", "24-06", "24-07"], "После первого изменения подпиши новую сумму. Второй процент вычисляй уже от неё.", "Составь два множителя роста или уменьшения. Примени их последовательно к исходной цене.", "Цена 2000 рублей сначала выросла на 20 %, а затем снизилась на 20 %. Какова новая цена в рублях?", "1920", "После роста имеем 2400 рублей. Скидка составляет 480 рублей. Вычитаем её из 2400.", null],
 [["24-08", "24-09"], "Запиши для каждого товара количество оплаченных единиц. Умножь на цену каждой единицы и сложи суммы.", "Вычисли обычную цену всей покупки. Затем вычти стоимость бесплатного товара.", "Купили 3 сока по 65 рублей и 2 булочки по 40 рублей. Третий сок бесплатный. Сколько рублей нужно заплатить?", "210", "Платим за два сока и две булочки. Складываем 130 и 80 рублей.", null],
 [["24-10"], "Приведи обе цены к суммам после скидок. Разность вычисляй только после этого.", "Посчитай экономию для каждого магазина относительно одной и той же исходной цены.", "За покупку ценой 800 рублей в первом магазине дают скидку 15 %, во втором просят 655 рублей. На сколько рублей различаются платежи?", "25", "В первом платим 680 рублей. Вычитаем 655 из 680.", null],
 [["25-02"], "Всю работу прими за единицу. Сравни, сколько каждый исполнитель успевает именно за один час.", "Найди часовую долю каждого насоса по отдельности. Общая доля должна быть больше каждой отдельной.", "Насосы наполняют бак по отдельности за 6 и 4 часа. Какую часть они наполняют вместе за час?", "5/12", "Складываем шестую и четвёртую части. Это 2 и 3 двенадцатых.", null],
 [["25-03"], "Выясни, сколько раз часовая доля помещается в единице.", "Умножь время на долю за час и сравни с целым баком.", "Насос заполняет [[2/7]] бака в час. За сколько часов наполнится пустой бак?", "7/2", "Делим целый бак на 2/7 бака за час. Получаем 3 и 1/2 часа.", null],
 [["25-06"], "Разности масс соответствует разность числа частей. Найди массу одной части, затем массу всего сплава.", "Найди обе массы и сравни их разность с условием.", "В смеси две части ягод и пять частей воды. Воды на 600 г больше, чем ягод. Сколько граммов смеси?", "1400", "Три части весят 600 г, одна 200 г. Всего семь частей.", null],
 [["25-07"], "Мысленно раздели каждый пирог на столько долей, сколько гостей. Сколько долей получит один гость?", "Умножь долю гостя на число гостей и сравни с количеством пирогов.", "Пять пирогов разделили поровну между восемью гостями. Какая часть одного пирога досталась каждому?", "5/8", "Каждый гость получает одну восьмую от каждого из пяти пирогов.", null],
 [["25-09"], "Время от полуночи прими за одну часть. Прибавь части оставшегося времени и сравни с длиной суток.", "Сложи прошедшие часы и утроенное их количество. Сверь с продолжительностью суток.", "Осталось втрое больше времени, чем прошло от начала суток. Сколько часов прошло?", "6", "Всего четыре части по 24 : 4 часа. Прошла одна часть.", null],
 [["25-16", "25-17"], "Начни с остатка. Верни добавочную выдачу и только затем восстанавливай целое из половины.", "Проверь свой ответ, выполнив выдачу в прямом порядке.", "Раздали половину значков и ещё 4. Осталось 10. Сколько значков было сначала?", "28", "Возвращаем четыре, получаем половину 14. Удваиваем результат.", null],
 [["26-04"], "Сравни диаметр круга с обеими сторонами листа. Надо уместиться и по длине, и по ширине.", "Удвой предполагаемый радиус. Поместится ли такой диаметр по меньшей стороне?", "Каков наибольший радиус круга в см, который можно вырезать из листа 38 × 24 см?", "12", "Диаметр ограничен шириной 24 см. Радиус равен её половине.", null],
 [["26-05"], "Вычисли площади прямоугольника и круга в квадратных сантиметрах. Вычти только вырезанную часть.", "Сложи площадь остатка и площадь круга. Должна восстановиться площадь листа.", "Из листа 20 × 30 см вырезали круг радиуса 10 см. Найди оставшуюся площадь в см² при π = 3,14.", "286", "От площади листа 600 см² отнимаем 314 см² круга.", null],
 [["26-06"], "Подставь изменённый радиус в квадрат радиуса. Сравни множители до и после изменения.", "Найди отношение площадей двух кругов по формуле. Сократи π.", "Радиус круга увеличили втрое. Во сколько раз выросла площадь?", "9", "При возведении нового радиуса в квадрат множитель 3 входит дважды.", null],
 [["26-08"], "Путь ремня на обоих шкивах одинаков. Приравняй произведения длин окружностей на число оборотов.", "Сравни диаметры. У меньшего шкива оборотов должно быть больше.", "Диаметры шкивов 30 и 12 см. Ремень не проскальзывает. Большой шкив сделал 8 оборотов. Сколько сделал малый?", "20", "Равенство путей даёт 30 × 8 = 12 × n. Делим на 12.", null],
 [["0-11"], "Посчитай знаки после запятой и запиши дробь со знаменателем 10, 100 или 1000. Затем сократи.", "Раздели числитель и знаменатель на их наибольший общий делитель.", "После сокращения десятичной дроби 0,625 до несократимой обыкновенной какой числитель получится?", "5", "625/1000 сокращаем на 125, получаем 5/8. Вопрос о числителе.", null],
 [["5-04"], "Сравни указанное число с каждым элементом между фигурными скобками.", "Нужна точная запись элемента, а не его делителя или кратного.", "Принадлежит ли число 4 множеству {2, 6, 8}? Введи да или нет.", "нет", "Запись 4 отсутствует среди перечисленных чисел.", null],
 [["18-06"], "Раздели весь путь на число часов. Получишь расстояние за один час.", "Обратная проверка — умножить скорость на время.", "Пешеход прошёл 15 км за 3 часа. Какова скорость в км/ч?", "5", "Распределяем 15 км поровну на три часа.", null],
 [["23-03"], "Различай объёмное тело и его границу. Мысленно оставь только тонкую оболочку.", "Проверь, включены ли точки внутри поверхности.", "Как называется тело, ограниченное сферой?", "шар", "Сфера ограничивает шар, который включает и внутренние точки.", ["окружность", "круг", "шар"]],
 [["13-17"], "Рассмотри одну сторону основания и вершину вне основания. Сколько точек задаёт боковую грань?", "Проверь, сколько отрезков образуют границу одной боковой грани.", "Сколько сторон у одной боковой грани семиугольной пирамиды?", "3", "Грань ограничивают сторона основания и два боковых ребра.", null],
 [["9-12"], "Подели полный оборот поровну между дугами. Число дуг — это делитель.", "Умножь угол одной дуги на их количество и проверь полный оборот.", "Окружность разделили на 8 равных дуг. Найди центральный угол одной дуги в градусах.", "45", "Полный оборот 360° делим на 8.", null],
 [["25-01"], "Прими бак за единицу. Раздели её на время заполнения в часах.", "Умножь часовую долю на число часов.", "За 7 часов насос наполняет бак. Какую часть бака при постоянной скорости он заполнит за час?", "1/7", "Делим единицу на 7 равных частей.", null],
 [["6-07"], "Последовательно дели на 2 до нечётного частного. Считай выполненные деления.", "Собери число обратно из нечётного остаточного множителя и всех извлечённых двоек.", "Сколько двоек в разложении 48 на простые множители?", "4", "Последовательные частные равны 24, 12, 6 и 3. Последнее нечётное.", null],
 [["6-09"], "Для проверки слова «всегда» попробуй подобрать составное число другой чётности.", "Покажи делитель, отличный от единицы и самого числа.", "Верно ли, что любое чётное натуральное число больше двух составное? Введи да или нет.", "да", "Такое число делится на 2, а 2 меньше самого числа и больше единицы.", null],
 [["8-13"], "Вычеркни единицу. Затем последовательно убирай составные кратные каждого простого числа.", "Проверь каждое оставшееся число на делимость простыми числами, не превосходящими его квадратного корня.", "Сколько простых чисел среди чисел от 1 до 12 включительно?", "5", "Остаются 2, 3, 5, 7 и 11.", null],
 [["22-03"], "Проведи прямую от точки через центр к её образу. Какую долю полного оборота ты сделал?", "Сопоставь угол поворота с полным оборотом в 360°.", "Сколько последовательных поворотов на 90° вокруг одной точки дают центральную симметрию при первом достижении полуоборота?", "2", "Полуоборот равен 180°. Делим его на 90°.", null],
 [["2-13"], "Процент больше ста. Разбей его на целое и добавочную часть.", "Ответ должен превысить исходное значение на указанную прибавку сверх ста процентов.", "Найди 125 % от 80.", "100", "100 % дают 80. Ещё четверть от 80 прибавляет 20.", null],
 [["15-04", "15-05", "15-06"], "Умножь делимое на дробь, обратную делителю. Скобками отметь, какую дробь нужно перевернуть.", "Умножь найденное частное на делитель и получи делимое.", "Вычисли 3 [[1/2]] : [[7/8]].", "4", "Три целых и половина — это 28 восьмых. В них четыре раза содержатся семь восьмых.", null],
 [["11-09"], "За каждую уменьшенную целую единицу прибавь к дробной части столько долей, сколько в знаменателе.", "Проверь, на сколько шестых выросла дробная часть при размене одной целой.", "Число 5 [[1/6]] записали как 4 целых и несколько шестых. Сколько шестых записали после четвёрки?", "7", "К одной шестой добавляем шесть шестых.", null],
 [["16-05"], "Доля больше единицы. Восстанови одну долю по числителю, затем возьми столько долей, сколько в знаменателе.", "Сравни исходное число с данной величиной. Умножение на неправильную дробь больше единицы увеличивает число.", "Пять третьих числа равны 30. Найди число.", "18", "Одна треть равна 30 : 5 = 6. Целое содержит три трети.", null],
 [["12-09"], "При умножении суммы на число оно должно умножить обе части. Проверь отдельно дробную часть.", "Сложи исходное смешанное число с самим собой и сравни с утверждением.", "Верно ли, что 2 [[1/4]] × 2 = 4 [[1/2]]? Введи да или нет.", "да", "Целые при удвоении дают 4, две четверти дают половину.", null]
]){
 const trial={key:ids[0],action,check,prompt,answer,solution,options};
 for(const id of ids)topicPairs.set(id,trial);
}
const practiceHelp={
 '4-02':'Приложи угол чертёжного угольника к углу, указанному в условии. Как называется такой угол?',
 '4-03':'Сравни указанный угол с углом между соседними сторонами квадрата.',
 '4-04':'Подчеркни одинаковые длины одним цветом. Осталась ли сторона другого цвета?',
 '4-05':'Сравни третью сторону с первой. Проверь, все ли стороны можно отметить одинаковыми штрихами.',
 '6-03':'Проверь, делится ли 27 на сумму своих цифр. Будет ли это ещё один делитель?',
 '6-09':'Начни с первого чётного числа после двух. Сколько у него натуральных делителей?',
 '7-08':'Разложи каждое число на два простых множителя и сравни списки.',
 '8-12':'Начни с пары 1 и 28. Найди другие пары множителей с тем же произведением.',
 '9-08':'Изобрази две равные полоски. Раздели одну на пятые доли, другую на пятнадцатые. Закрась по две доли.',
 '9-11':'Нарисуй прямоугольник с разными сторонами и ромб с острым углом. Проверь каждый по определению.',
 '15-03':'Попробуй подобрать множитель, который даст единицу, для каждого из трёх чисел.',
 '20-01':'Представь три одинаковых покупки по одной цене. Сравни общую стоимость со стоимостью одной покупки.',
 '20-04':'Проверь оба предположения на примере возраста в 5 и 10 лет. Должен ли рост измениться ровно вдвое?',
 '22-16':'Наметь два диаметра и проверь сгиб по каждому. Можно ли провести ещё одну такую линию?',
 '23-03':'Представь апельсин. Что требуется назвать, только наружную оболочку или всё тело вместе с мякотью?',
 '8-08':'Начни с большего из двух чисел. Проверь, делится ли оно без остатка на меньшее.',
 '9-01':'Сравни две сетки долей. Можно ли разделить каждую четверть на целое число восьмых?',
 '15-20':'Проверь, включены ли концы отрезка и являются ли они натуральными числами.',
 '19-05':'Оставь неизвестный множитель слева. Произведение крайних членов запиши справа.',
 '21-01':'Сначала получи длину в сантиметрах. Раздели её на число сантиметров в метре.',
 '26-07':'За один оборот проходит длина окружности. Используй указанное в условии значение π.'
};
const parts={
 '11-01':['Для дробных частей возьми шестые доли.','2 + 1 = 3. Складываем 2/6 и 1/6, получаем половину. Всего 3 и 1/2.'],
 '11-02':['Сравни сумму дробных частей с восемью восьмыми.','2 + 1 = 3. Дробные части дают 6/8 + 5/8 = 1 и 3/8. Добавляем ещё одну целую, получаем 4 и 3/8.'],
 '11-03':['Посчитай пятые. Отдели от них целую единицу, если её можно выделить.','3 + 2 = 5. Вместе 6 пятых, то есть 1 и 1/5. Получаем 6 и 1/5.'],
 '11-04':['Вырази треть в шестых и сравни дробные части.','4 − 2 = 2. Дробные части дают 5/6 − 2/6 = 3/6. Итого 2 и 1/2.'],
 '11-05':['В одной целой четыре четверти. Размени одну целую у уменьшаемого.','Из 6 и 1/4 делаем 5 и 5/4. Теперь 5 − 2 = 3, а 5/4 − 3/4 = 2/4. Получаем 3 и 1/2.'],
 '11-06':['Сколько восьмых содержит четверть? Вычти их из дробной части.','3 − 1 = 2. Вычитаем 2/8 из 7/8. Получаем 2 и 5/8.']
};
function remedy(t,v){
 if(t.id==='21-16')return 'На рисунке отметь меньшую, большую части и целое. Исключи равенства, в которых одна дробь больше единицы, а вторая меньше, или разные числители стоят над одинаковым знаменателем.';
 if(t.id==='22-01')return 'Представь сгиб листа точно по оси. Проследи за карандашной отметкой прямо на сгибе.';
 if(t.id==='22-16')return 'Выбери прямую через центр. Проверь наложение половин после сгиба. Поверни прямую и повтори проверку.';
 if(t.id==='20-01')return 'Запиши отношение величин до изменения и после него. Подбери множитель, при котором отношение сохранится.';
 if(t.id==='20-02')return 'Запиши произведение двух величин. Подбери изменение второго множителя, которое компенсирует увеличение первого в четыре раза.';
 const known={
  '0-01':[['35','Ты умножил на пять всю сумму. Скобок нет. Сначала выполни деление и умножение.']],
  '0-02':[['19','Так получилось бы без скобок. Сначала найди сумму внутри скобок.']],
  '0-03':[['13,2','Сравни запятые. Вторая дробь меньше единицы, поэтому сумма не может вырасти на несколько единиц.']],
  '1-01':[['20','Ты нашёл сумму двух чисел. Теперь распредели эту сумму поровну между ними.']],
  '1-03':[['8','В сумме нуль ничего не прибавляет, но при делении учитывай и его.']],
  '1-10':[['55','Ты усреднил скорости поровну. На втором участке автобус ехал дольше. Сначала сложи пройденные пути.']],
  '1-12':[['18','Пути равны, времена разные. Раздели длину каждого участка на его скорость, затем сложи времена.']],
  '1-13':[['60','Это скорость в движении. Добавь к времени в пути час стоянки.']],
  '2-08':[['300','Это размер скидки. Вычти его из цены куртки.']],
  '2-09':[['40','Это сумма повышения. Прибавь её к прежней цене.']],
  '2-12':[['552','Ты нашёл прижившиеся саженцы. Вычти их число из всех посаженных.']],
  '3-05':[['72','Это градусы. Вырази угол как долю от 360° и умножь на 100.']],
  '5-10':[['24','Шестеро детей вошли в сумму два раза. Исключи одну копию общей группы.']],
  '7-01':[['36','Это кратное. Проверь, делится ли каждое исходное число на твой ответ.']],
  '8-02':[['24','Произведение подходит как кратное. Проверь, нет ли меньшего числа в обоих списках.']],
  '9-02':[['4','Это дополнительный множитель. Примени его к числителю.']],
  '10-01':[['2/12','Ты сложил и знаменатели. Сначала вырази четверть в восьмых.']],
  '11-05':[['4 1/2','Нельзя вычесть меньшую дробную часть из большей в обратном порядке. Размени одну целую на четверти.']],
  '11-13':[['5','Разность скоростей учитывает влияние течения дважды. Найди половину этой разности.']],
  '13-08':[['600','Это сумма скидки. Вычти её из цены рюкзака.']],
  '13-09':[['30','Это израсходованная вода. Найди остаток вычитанием.']],
  '13-10':[['50','Ты взял треть всей книги. Во второй день нужна треть оставшихся страниц.']],
  '16-01':[['12','Ты нашёл долю от 18. По условию 18 уже соответствует двум долям. Сначала найди одну.']],
  '18-10':[['2/3','Ты сравнил орехи с изюмом. Для доли всех орехов сравни их с массой всей смеси.']],
  '22-09':[['2,5','Это расстояние до сгиба. До изображения нужно пройти такой же путь по другую сторону сгиба.']],
  '23-17':[['12,56','Ты нашёл длину дуги. Добавь ещё прямую часть границы.']],
  '24-06':[['1000','Второй процент берут от уже выросшей цены. Сравни величины прибавки и скидки.']]
 };
 return known[t.id]?.find(([a])=>equivalent(v,a))?.[1]||topicPairs.get(t.id).action;
}
const trialMemory=new Map();
function makeTrial(t,st){
 const pair=topicPairs.get(t.id);
 if(!pair)return ()=>{};
 const formError=v=>pair.key==='2-01'&&equivalent(v,pair.answer)?requestedForm(pair.key,v):'';
 const panel=document.createElement('section');
 panel.id='topicTrial';panel.setAttribute('aria-label','Самопроверка навыка');
 $('#solution').parentNode.insertBefore(panel,$('#solution').nextSibling);
 const key=KEY+':topic.v1:'+pair.key;
 const blank=()=>({draft:'',owner:'',open:false,wrong:false,checked:false,help:false,reveal:false,done:false,repeat:false,assisted:false});
 let trial=trialMemory.get(key);
 if(!trial){
  trial=blank();
  try{
   const prev=JSON.parse(sessionStorage.getItem(key));
   if(prev&&typeof prev.draft==='string'&&typeof prev.owner==='string'){
    trial.draft=prev.draft.slice(0,180);trial.owner=prev.owner;
    for(const k of Object.keys(trial))if(typeof trial[k]==='boolean')trial[k]=prev[k]===true;
    trial.done=trial.done&&equivalent(trial.draft,pair.answer)&&!formError(trial.draft);
   }
  }catch{/* Work in memory when session storage is disabled. */}
  trialMemory.set(key,trial);
 }
 function keep(){
  try{sessionStorage.setItem(key,JSON.stringify(trial));}
  catch{const note=$('#trialMemory');if(note)note.textContent='Черновик доступен до обновления страницы.';}
 }
 function change(target){
  show();keep();
  const el=panel.querySelector(target);
  if(el){el.focus();el.scrollIntoView?.({block:'nearest'});}
 }
 function show(){
  if(!st.attempts&&!st.help&&!st.solved)return;
  const another=trial.owner&&trial.owner!==t.id;
  if(!trial.open||another){
   panel.innerHTML='<button id="openTrial">'+(trial.done||trial.repeat?'Вернуться к знакомой задаче':trial.owner?'Продолжить самопроверку':'Решить на новых данных')+'</button>';
   $('#openTrial').onclick=()=>{
    if(another)trial.repeat=true;
    trial.owner=t.id;trial.open=true;change(trial.done?'#trialFeedback':'#trialPrompt');
   };
   return;
  }
  const button=(id,label)=>'<button type="button" id="'+id+'">'+label+'</button>';
  const typed='<form class="answer-form" id="trialForm"><label for="trialAnswer">'+(pair.key==='2-01'?'Десятичная дробь':CourseMath.parse(pair.answer)?'Число или дробь':'Короткий ответ')+'</label><input id="trialAnswer" type="text" autocomplete="off" maxlength="180" value="'+E(trial.draft)+'"><button class="primary">Проверить ответ</button></form>';
  const choices=pair.options?'<div class="options">'+pair.options.map((o,i)=>'<button data-trial="'+i+'" aria-pressed="'+(trial.draft===o)+'">'+F(o)+'</button>').join('')+'</div>':typed;
  const outcome=trial.repeat?'знакомый повтор':trial.assisted?'с помощью':trial.wrong?'после исправления':'самостоятельно';
  panel.innerHTML='<div class="callout"><p id="trialMemory" class="note">'+(trial.repeat?'Знакомое условие. ':'')+'Самопроверка без баллов. Черновик в этой вкладке.</p>'+
   '<h3 class="formula" id="trialPrompt" tabindex="-1">'+F(pair.prompt)+'</h3>'+
   (trial.done?'':choices)+'<p class="feedback '+(trial.done?'good':trial.checked?'error':'')+'" id="trialFeedback" role="status" tabindex="-1">'+
   (trial.done?'Верно, '+outcome+'. Твой ответ — '+F(trial.draft):trial.checked?(formError(trial.draft)?'Значение верно. '+formError(trial.draft):'Пока не совпало. '+F(pair.check)):'')+'</p>'+
   (trial.wrong||trial.done?(trial.reveal?'<div id="trialWhy" tabindex="-1" class="formula"><p>'+F(pair.solution)+'</p><p>Ответ — '+F(displayAnswer(pair.answer))+'.</p></div>':button('trialReveal','Показать разбор')):'')+
   (trial.done?button('trialAgain','Повторить знакомое условие'):'')+button('trialBack','К исходной задаче')+'</div>';
  if($('#trialAgain'))$('#trialAgain').onclick=()=>{Object.assign(trial,blank(),{open:true,owner:t.id,repeat:true});change('#trialPrompt');};
  if($('#trialReveal'))$('#trialReveal').onclick=()=>{if(!trial.done)trial.help=true;trial.reveal=true;change('#trialWhy');};
  $('#trialBack').onclick=()=>{trial.open=false;show();keep();($('#answer')||$('[data-option]')||$('#openTrial')).focus();};
  function submit(value){
   if(trial.done)return;
   if(!value.trim()||CourseMath.parse(pair.answer)&&!CourseMath.parse(value)){
    $('#trialFeedback').textContent=value.trim()?'Запиши число или дробь с ненулевым знаменателем.':'Сначала дай свой ответ.';return;
   }
   trial.draft=value;trial.done=equivalent(value,pair.answer)&&!formError(value);trial.checked=!trial.done;
   if(!trial.done)trial.wrong=true;
   else trial.assisted=trial.help;
   change('#trialFeedback');
  }
  if($('#trialForm')){
   $('#trialAnswer').oninput=e=>{trial.draft=e.target.value;trial.checked=false;$('#trialFeedback').textContent='';keep();};
   $('#trialForm').onsubmit=e=>{e.preventDefault();submit($('#trialAnswer').value);};
  }
  for(const node of panel.querySelectorAll('[data-trial]'))node.onclick=()=>submit(pair.options[Number(node.dataset.trial)]);
 }
 show();
 return show;
}
function practicePool(l){return l.tasks.slice(0,-5)}
// Only these prompts ask for a particular representation. Previously earned
// results still load by value, even if they used another representation.
function requestedForm(id,v){
 if(id==='2-01')return /^\+?\d+[.,]\d+$/.test(v.trim())?'':'Запиши число сотых десятичной дробью. Отдели запятой два разряда справа.';
 if(id!=='0-10'&&id!=='0-11')return '';
 const m=v.trim().match(/^\+?(\d+)\s*\/\s*(\d+)$/);
 if(!m)return 'Нужна обыкновенная дробь. Запиши числитель и знаменатель через косую черту.';
 return BigInt(m[2])===CourseMath.parse(v).d?'':'У числителя и знаменателя остался общий делитель. Раздели оба числа на него.';
}
function practice(l,s){const pool=practicePool(l);let i=route.index!==null?Math.min(route.index,pool.length-1):s.practice||0;i=Math.max(0,Math.min(i,pool.length-1));s.practice=i;const t=pool[i],st=taskstate(l.id,t);save();$('#lessonBody').innerHTML=`<section class="panel"><div class="row space"><p class="eyebrow">Авторская тренировка · ${i+1} из ${pool.length}</p>${badge(st)}</div><div class="progressbar"><span style="width:${100*pool.filter(t=>taskstate(l.id,t).solved).length/pool.length}%"></span></div><div class="exercise-prompt formula">${F(t.prompt)}</div>${st.solved?`<div class="feedback good formula">Верно. Ответ: <strong>${F(displayAnswer(t.answer))}</strong> ${E(t.unit||'')}.</div>`:answerUI(t.answer,t.options,st.draft,'answer',t)}<div class="row"><button id="hint">Хочешь подсказку?</button><button class="help-link" id="showSolution">Разобрать по шагам</button></div><div id="feedback" class="feedback" role="status" aria-live="polite"></div><div id="solution"></div><div class="actions"><button class="${st.solved?'primary':''}" id="nextTask">${i===pool.length-1?'К проверке →':st.solved?'Следующее задание →':'Пока пропустить →'}</button>${i>0?'<button id="previousTask">← Назад</button>':''}</div><button class="help-link" id="openBasics">Нужны основы</button><p class="note">${pool.filter(t=>taskstate(l.id,t).solved).length} из ${pool.length} решено. Повторная проверка одного задания не прибавляет баллы.</p></section>`;
 const personal=!managed&&topicPairs.has(t.id);
 if(personal){
  document.querySelector('.lesson').style.overflowWrap='anywhere';
  const label=$('label[for="answer"]');
  if(label&&label.textContent.includes('Можно записать')){
   label.innerHTML=F(inputQuestion(t.prompt))+(t.unit?' Единица ответа — '+E(t.unit)+'.':'')+' Введи только число. '+
    (t.id==='2-01'?'Нужна десятичная дробь.':t.id==='0-10'||t.id==='0-11'?'Запиши несократимую дробь через косую черту.':'Допустимы десятичные, обыкновенные и смешанные дроби.');
  }
 }
 const showTrial=personal?makeTrial(t,st):()=>{};
 function advice(){
  const issue=equivalent(st.draft,t.answer)&&requestedForm(t.id,st.draft);
  return issue?'Значение верно. '+issue:'Пока не совпало. '+remedy(t,st.draft);
 }
 function retry(){
  if(!personal||st.solved||!st.checked)return;
  feedback(advice(),'error');
  for(const node of $$('[data-option]'))node.setAttribute('aria-pressed',String(t.options[Number(node.dataset.option)]===st.draft));
 }
 function renderHelp(){
  if(st.help>=1)feedback(personal?(parts[t.id]?.[0]||practiceHelp[t.id]||t.hint):t.hint,'hint');
  if(st.help>=1&&personal&&st.checked&&!st.solved)$('#feedback').innerHTML='<p>'+F(advice())+'</p><strong>Подсказка</strong> '+$('#feedback').innerHTML;
  if(st.help>=2)$('#solution').innerHTML=`<div class="callout"><h3>Разбор</h3>${(personal&&parts[t.id]?[parts[t.id][1]]:t.solution).map((x,n)=>`<p class="formula">${n+1}. ${F(x)}</p>`).join('')}<p class="formula">Ответ: ${F(displayAnswer(t.answer))} ${E(t.unit||'')}</p></div>`}retry();renderHelp();
 if(!st.solved)bindAnswer(t.options,v=>{if(st.solved||!validAnswer(v,t.answer,personal))return;st.draft=v;st.attempts++;if(equivalent(v,t.answer)&&(!personal||!requestedForm(t.id,v))){if(personal)delete st.checked;st.solved=true;st.result=st.help?'assisted':st.attempts>1?'corrected':'independent';st.solvedAt=new Date().toISOString();save('check',{scope:'practice',taskId:t.id,answer:v});practice(l,s);if(personal)$('#nextTask').focus?.()}else{
  if(personal)st.checked=true;
  save('check',{scope:'practice',taskId:t.id,answer:v});
  if(personal){retry();renderHelp();showTrial();}
  else feedback('Пока не совпало. Проверь вычисления. Подсказка доступна, когда понадобится.','error')
 }},v=>{
  st.draft=v;
  if(personal){delete st.checked;feedback('');renderHelp();}
  save();
 });
 $('#hint').onclick=()=>{st.help=Math.max(1,st.help);if(managed&&st.solved)st.result='assisted';save('hint');renderHelp();showTrial()};$('#showSolution').onclick=()=>{st.help=2;if(managed&&st.solved)st.result='assisted';save('hint');renderHelp();showTrial()};$('#nextTask').onclick=()=>{if(i===pool.length-1)go(`#lesson/${l.id}/check`);else{s.practice=i+1;save();go(`#lesson/${l.id}/practice/${i+1}`)}};if($('#previousTask'))$('#previousTask').onclick=()=>{s.practice=i-1;save();go(`#lesson/${l.id}/practice/${i-1}`)};$('#openBasics').onclick=()=>{if(!st.solved){st.help=Math.max(1,st.help);save('hint')}basics(l)};
}
function examView(l,s){const pool=l.tasks.slice(-5),x=s.exam;$('#lessonBody').innerHTML=`<section class="panel" id="examPanel"></section>`;const host=$('#examPanel');
 if(!x){host.innerHTML=`<p class="eyebrow">Проверка понимания</p><h2>Пять новых заданий</h2><p>Эти задания не встречались в тренировке. Работай без подсказок. На каждый ответ — одна попытка; после проверки можно разобрать ошибки.</p><p class="note">Четыре или пять верных ответов — тема проверена. Время не ограничено.</p><button class="primary" id="startExam">Начать проверку →</button>`;$('#startExam').onclick=()=>{s.exam={n:0,answers:[],draft:'',score:null,complete:false,aided:false,started:new Date().toISOString()};save();examView(l,s)};return}
 if(x.complete){host.innerHTML=`<p class="eyebrow">Результат проверки</p><h2>${x.score} из 5 ${x.aided?'· с повторением':x.score>=4?'· тема проверена':'· есть что потренировать'}</h2><p>${x.aided?'Во время проверки были открыты учебные материалы. Этот результат сохранён как работа с повторением.':x.score>=4?'Можно переходить к следующей теме.':'Вернись к нужным правилам и разборам. Здесь виден первый самостоятельный результат.'}</p>${pool.map((t,i)=>`<details class="rule"><summary>${x.answers[i]?.ok?'✓':'↗'} Задание ${i+1} · ${x.answers[i]?.ok?'верно':'нужен разбор'}</summary><p class="formula">${F(t.prompt)}</p><p>Твой ответ: ${E(x.answers[i]?.value||'—')}</p>${t.solution.map((r,n)=>`<p class="formula">${n+1}. ${F(r)}</p>`).join('')}<p class="formula">Ответ: ${F(displayAnswer(t.answer))} ${E(t.unit||'')}</p></details>`).join('')}<div class="actions"><button class="primary" id="examPractice">Вернуться к тренировке</button><a href="#progress">Посмотреть весь прогресс →</a></div><p class="note">Этот результат сохранён. Повторение этих же заданий не выдаётся за новую самостоятельную проверку.</p>`;$('#examPractice').onclick=()=>go(`#lesson/${l.id}/practice`);return}
 const t=pool[x.n];let submitted=false;host.innerHTML=`<p class="eyebrow">Проверка · ${x.n+1} из 5</p><div class="progressbar"><span style="width:${x.n*20}%"></span></div><div class="exercise-prompt formula">${F(t.prompt)}</div>${answerUI(t.answer,t.options,x.draft,'answer',t)}<div id="feedback" class="feedback" role="status" aria-live="polite"></div><p class="note" id="examHelpNote">${x.aided?'Открыто повторение: результат будет отмечен как работа с помощью. ':'Переход к учебным материалам отметит проверку как работу с повторением. '}Ответы и разбор появятся после всех пяти заданий.</p>`;bindAnswer(t.options,v=>{if(submitted||!validAnswer(v,t.answer))return;submitted=true;x.answers.push({value:v,ok:equivalent(v,t.answer)});x.n++;x.draft='';if(x.n===5){x.complete=true;x.score=x.answers.filter(a=>a.ok).length;x.finished=new Date().toISOString()}save(x.complete?'check':'input',x.complete?{scope:'checkpoint'}:{});examView(l,s)},v=>{x.draft=v;save()});
}
function basics(l){if(managed){managedHelp=managedHelp||{open:true,multiplier:2,tableOpen:false};renderManagedHelp(l);save('hint');return;}$('#helpContent').innerHTML=`<p class="eyebrow">Можно сделать шаг назад</p><h2>Повторим основу</h2><p>Текущее задание и введённый ответ сохранены. После повторения нажми «Вернуться к прежнему заданию».</p>${(l.prereq?.length?l.prereq:[0]).filter(id=>id!==l.id).map(id=>lesson(id)?`<a class="prereq-link" href="#lesson/${id}/theory" data-prereq>${E(lesson(id).title)} →</a>`:'').join('')}<details><summary>Подсмотреть таблицу умножения</summary><label>Число <select id="multiplyNumber">${Array.from({length:8},(_,i)=>`<option>${i+2}</option>`).join('')}</select></label><div id="multiplyTable" class="formula"></div></details>`;const sel=$('#multiplyNumber');const table=()=>{$('#multiplyTable').innerHTML=Array.from({length:9},(_,i)=>`${sel.value} × ${i+1} = ${Number(sel.value)*(i+1)}`).join('<br>')};sel.onchange=table;table();$$('[data-prereq]').forEach(a=>a.onclick=()=>{store.returnTo=location.hash;save();$('#helpDialog').close()});$('#helpDialog').showModal()}
function reportText(){return ['Виленкин · 6 класс · часть 1','Дата: '+new Date().toLocaleString('ru-RU'),'Самостоятельно: '+total('independent'),'После исправления: '+total('corrected'),'С подсказкой: '+total('assisted'),'',...DATA.map(l=>`${l.id>23?'Практикум':l.id+'.'} ${l.title}: практика ${resultCount(l.id)}/${practicePool(l).length}, проверка ${ls(l.id).exam?.complete?ls(l.id).exam.score+'/5'+(ls(l.id).exam.aided?' (с повторением)':''):'не завершена'}`),'','Прогресс этого браузера; отправка в кабинет не выполнялась.'].join('\n')}
function download(name,content,mime){const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function progress(){if(managed){managedProgress();return;}const checked=DATA.filter(l=>done(l.id)).length;$('#main').innerHTML=`<p class="eyebrow">Твоя работа</p><h1>Уже получается</h1><p class="muted">Здесь отдельно видны самостоятельные решения и работа с помощью.</p><div class="metrics"><div class="metric"><strong>${total('independent')}</strong><span>Самостоятельно</span></div><div class="metric"><strong>${total('corrected')}</strong><span>После исправления</span></div><div class="metric"><strong>${total('assisted')}</strong><span>С подсказкой</span></div><div class="metric"><strong>${checked}/${DATA.length}</strong><span>Тем проверено</span></div></div><div class="actions"><button class="primary" id="copyReport">Скопировать сводку учителю</button><button id="downloadReport">Скачать сводку</button><button id="backupProgress">Сохранить прогресс в файл</button><button id="printReport">Распечатать</button></div><div id="reportFeedback" role="status"></div><div class="panel table-wrap"><table class="results-table"><thead><tr><th>Тема</th><th>Практика</th><th>С помощью</th><th>Проверка</th></tr></thead><tbody>${DATA.map(l=>`<tr><td><a href="#lesson/${l.id}/practice">${E(l.title)}</a></td><td>${resultCount(l.id)}/${practicePool(l).length}</td><td>${resultCount(l.id,'assisted')}</td><td>${ls(l.id).exam?.complete?ls(l.id).exam.score+' / 5'+(ls(l.id).exam.aided?' · с повторением':''):'—'}</td></tr>`).join('')}</tbody></table></div><details class="panel"><summary>Вернуться к затруднениям</summary>${DATA.flatMap(l=>practicePool(l).map((t,i)=>({l,t,i,s:taskstate(l.id,t)}))).filter(x=>x.s.attempts>0&&(!x.s.solved||x.s.result!=='independent')).map(x=>`<p><a href="#lesson/${x.l.id}/practice/${x.i}">${E(x.l.title)} · задание ${x.i+1}</a></p>`).join('')||'<p>Пока здесь пусто.</p>'}</details><p class="note">Сводка никуда не отправляется автоматически. Для другого устройства можно перенести файл прогресса.</p><details class="panel"><summary>Перенести прогресс на это устройство</summary><p>Загрузи ранее сохранённый файл. Перед заменой текущего прогресса появится подтверждение.</p><input type="file" id="importProgress" accept="application/json"><div id="importFeedback" role="status"></div></details>`;
 $('#copyReport').onclick=async()=>{try{await navigator.clipboard.writeText(reportText());$('#reportFeedback').textContent='Сводка скопирована. Можно вставить её в сообщение учителю.'}catch(e){$('#reportFeedback').innerHTML='<label>Скопируй текст из поля<textarea id="reportCopy" readonly></textarea></label>';$('#reportCopy').value=reportText();$('#reportCopy').select()}};$('#downloadReport').onclick=()=>download('vilenkin-6-results.txt',reportText(),'text/plain;charset=utf-8');$('#backupProgress').onclick=()=>download('vilenkin-6-progress.json',JSON.stringify(store,null,2),'application/json');$('#printReport').onclick=()=>window.print();$('#importProgress').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>5e6)throw Error('size');const next=decodeStore(JSON.parse(await f.text()));if(!confirm('Заменить текущий прогресс данными из файла? Сначала можно отменить и сохранить нынешний прогресс.'))return;store=next;storageOK=true;if(save()){$('#saveWarning').hidden=true;$('#saveNote').textContent='Прогресс сохраняется в этом браузере.'}render()}catch(err){$('#importFeedback').textContent='Не удалось прочитать файл прогресса. Текущие результаты сохранены.'}};
}
function book(){const exs=BOOK.exercises||[],q=route.number||(managed?managedBook.query:''),found=route.number?exs.find(e=>e.number===q):null;if(found){bookExercise(found);return}$('#main').innerHTML=`<p class="eyebrow">Поиск по оригиналу</p><h1>Задачи учебника</h1><p class="muted">Найди номер и открой нужную страницу. Рядом — соответствующая тема курса.</p><div class="row book-tools"><label>Номер задания<input class="search" id="bookSearch" placeholder="Например, 2.117" value="${E(q)}"></label><label>Тема<select id="bookLesson"><option value="all">Все темы</option>${DATA.map(l=>`<option value="${l.id}">${E(l.title)}</option>`).join('')}</select></label><a href="textbook.pdf" target="_blank" rel="noopener">Открыть весь учебник ↗</a></div><p class="note">Оригинал: Виленкин и соавторы, «Математика. 6 класс», часть 1, 2024. Здесь хранятся страницы и заметки, а не готовые решения всех номеров.</p><div id="bookResults"></div>`;
 if(managed){$('#bookSearch').maxLength=100;$('#bookLesson').value=managedBook.filter;bookPage=managedBook.page;}const update=()=>{bookPage=0;if(managed){$('#bookSearch').value=bounded($('#bookSearch').value,100);managedBook.query=$('#bookSearch').value;managedBook.filter=$('#bookLesson').value;managedBook.page=0;}renderBookList();save('navigate')};$('#bookSearch').oninput=update;$('#bookLesson').onchange=update;renderBookList();
}
function renderBookList(){const q=$('#bookSearch').value.trim().toLowerCase().replace(/,/g,'.'),tid=$('#bookLesson').value;const rows=BOOK.exercises.filter(e=>(!q||e.number.toLowerCase().includes(q))&&(tid==='all'||e.lesson===Number(tid)));const page=rows.slice(bookPage*40,(bookPage+1)*40);$('#bookResults').innerHTML=`<p class="note">Найдено: ${rows.length}</p><div class="book-list">${page.map(e=>`<div class="book-card"><a href="#book/${encodeURIComponent(e.number)}">№ ${E(e.number)}</a><small>Страница ${e.printedPage}</small><small>${store.notes[e.number]?.done?'✓ Разобрано с учителем':''}</small></div>`).join('')}</div><div class="actions">${bookPage>0?'<button id="bookPrev">← Назад</button>':''}${(bookPage+1)*40<rows.length?'<button id="bookNext">Далее →</button>':''}</div>`;if($('#bookPrev'))$('#bookPrev').onclick=()=>{bookPage--;if(managed)managedBook.page=bookPage;renderBookList();save('navigate')};if($('#bookNext'))$('#bookNext').onclick=()=>{bookPage++;if(managed)managedBook.page=bookPage;renderBookList();save('navigate')}}
function bookExercise(e){const n=store.notes[e.number]||(store.notes[e.number]={text:'',done:false});const l=lesson(e.lesson);$('#main').innerHTML=`<a href="#book">← Поиск по учебнику</a><div class="row space" style="margin-top:20px"><h1>Задание ${E(e.number)}</h1><a href="textbook.pdf#page=${e.pdfPage}" target="_blank" rel="noopener">Страница ${e.printedPage} · открыть отдельно ↗</a></div>${l?`<div class="callout"><p>Тема: <a href="#lesson/${l.id}/theory">${E(l.title)}</a> · <a href="#lesson/${l.id}/steps">Авторские примеры по шагам</a></p></div>`:''}<iframe title="Оригинальная страница ${e.printedPage} учебника" class="book-view" src="textbook.pdf#page=${e.pdfPage}&view=FitH"></iframe><p class="note">Если страница не видна на телефоне, нажми «открыть отдельно» выше. Это оригинал задания, не его автоматический разбор.</p><div class="panel"><label for="bookNote">Мои записи к задаче</label><textarea id="bookNote" maxlength="${NOTE_LIMIT}" placeholder="Запиши первый шаг, вычисления или вопрос учителю…">${E(n.text)}</textarea><label><input type="checkbox" id="bookDone" ${n.done?'checked':''}> Разобрано с учителем</label><p class="note">Эта отметка — твоя запись. Она не засчитывается как автоматическая проверка ответа.</p></div>`;if(managed)$('#bookNote').insertAdjacentHTML('afterend','<p class="note" id="noteBudget" role="status">До 4000 знаков в записи. Общий объём записей темы ограничен; кабинет показывает статус сохранения.</p>');$('#bookNote').oninput=e=>{if(managed){const previous=n.text;n.text=e.target.value;try{managedSnapshot();pendingNote=null;showPendingNote();$('#noteBudget').textContent='Запись передана кабинету для сохранения.';save()}catch(_){n.text=previous;pendingNote={number:route.number,text:e.target.value,route:location.hash};$('#noteBudget').textContent='Новый текст пока не отправлен: превышен объём записи или записей темы. Сократи запись или скопируй текст ниже перед выходом.';showPendingNote();}}else{e.target.value=bounded(e.target.value,NOTE_LIMIT);n.text=e.target.value;save()}};$('#bookDone').onchange=e=>{n.done=e.target.checked;save()}}
// Direct/new-tab PDF links also count as consultation during an unfinished check.
function recordPdfHelp(event){
 if(event.type==='auxclick'&&event.button!==1)return;
 const link=event.target?.closest?.('a[href]');if(!link||!/^textbook\.pdf(?:[?#]|$)/.test(link.getAttribute('href')||''))return;
 markOpenExamHelp({view:'book'});
 const note=$('#examHelpNote');if(note)note.textContent='Открыто повторение: результат будет отмечен как работа с помощью. Ответы и разбор появятся после всех пяти заданий.';
}
function render(){if(managed&&!managedReady)return;if(managed){const safe=safeManagedRoute(location.hash);if(safe!==location.hash)replaceHash(safe);}rendering=true;try{if(cleanup){cleanup();cleanup=null}route=parseRoute();markOpenExamHelp(route);document.body.classList.toggle('focus-mode',store.focus);$('#focusToggle').textContent=store.focus?'Обычный вид':'На уроке';$('#focusToggle').setAttribute('aria-pressed',String(store.focus));({home,lesson:renderLesson,progress,book})[route.view]();document.title=route.view==='lesson'?`${lesson(route.id).title} · Виленкин 6`:'Виленкин · 6 класс · Часть 1'}finally{rendering=false;}if(managed){renderManagedHelp(lesson(managedSpec.lessonId));showPendingNote();setManagedReadOnly(managedReadonly);}}
let managedRoute='';
function replaceHash(hash){if(window.history?.replaceState)window.history.replaceState(null,'',hash);else location.hash=hash;}
function safeManagedRoute(hash){
 const own=`#lesson/${managedSpec?.lessonId}/theory`;
 if(!managedSpec)return own;
 if(hash==='#progress'||hash==='#book')return hash;
 const match=String(hash).match(/^#lesson\/(\d+)\/(theory|steps|practice|check)(?:\/(\d+))?$/);
 if(match&&Number(match[1])===managedSpec.lessonId){const l=lesson(managedSpec.lessonId),max=match[2]==='steps'?l.examples.length-1:match[2]==='practice'?practicePool(l).length-1:0;return `#lesson/${l.id}/${match[2]}`+(match[3]!==undefined&&['steps','practice'].includes(match[2])?'/'+Math.min(Number(match[3]),max):'');}
 if(String(hash).startsWith('#book/')){try{const number=decodeURIComponent(hash.slice(6));if(BOOK.exercises.some(e=>e.number===number))return '#book/'+encodeURIComponent(number);}catch(_){}return '#book';}
 return own;
}
function managedSnapshot(){
 if(!managedSpec)throw Error('Занятие ещё не открыто.');
 return contracts.normalize(managedSpec,{schema:'mathexam-vilenkin6-state',version:1,contentId:managedSpec.contentId,seed:managedSpec.seed,
  route:safeManagedRoute(location.hash),focus:store.focus,lesson:ls(managedSpec.lessonId),notes:store.notes,book:managedBook,returnTo:store.returnTo,help:managedHelp});
}
function saveManaged(kind='input',details={}){
 if(!managedReady||managedReadonly||applying||rendering)return false;
 try{const state=managedSnapshot();managedRoute=state.route;notify({kind,details,state});$('#saveWarning').hidden=true;return true;}
 catch(_){warn('Это изменение не передано в облако. Проверь длину записи. Подтверждённая работа остаётся в кабинете.');return false;}
}
function showPendingNote(){
 let box=$('#pendingNoteBox');if(!pendingNote){box?.remove();return;}if(!box){box=document.createElement('section');box.id='pendingNoteBox';box.className='warning';box.setAttribute('role','status');$('#saveWarning').after(box);}
 box.innerHTML='<p>Этот текст ещё не отправлен в облако. Сократи запись или скопируй её из поля. Предыдущая запись остаётся сохранённой.</p><label for="pendingNoteCopy">Неотправленный текст</label><textarea id="pendingNoteCopy" readonly></textarea><button id="discardNote">Отменить это добавление и вернуться к сохранённой записи</button>';$('#pendingNoteCopy').value=pendingNote.text;$('#discardNote').onclick=()=>{pendingNote=null;showPendingNote();render();};
}
function setManagedReadOnly(value){managedReadonly=!!value;for(const el of [$('#main'),$('.top'),$('#helpDialog')])if(el)el.inert=managedReadonly||!managedReady;document.body.dataset.managedReadonly=String(managedReadonly);}
function renderManagedHelp(l){
 const dialog=$('#helpDialog');
 if(!managedHelp){if(dialog.open)dialog.close();return;}
 const prereqs=(l.prereq?.length?l.prereq:[0]).filter(id=>id!==l.id).map(id=>allData.find(x=>x.id===id)).filter(Boolean);
 $('#helpContent').innerHTML=`<p class="eyebrow">Можно сделать шаг назад</p><h2>Повторим основу</h2><p>Ответ и выполненные шаги остаются в этом занятии. Закрой подсказку, чтобы продолжить.</p>${prereqs.map(x=>`<section class="rule"><h3>${E(x.title)}</h3>${x.rules.slice(0,2).map(rule=>`<h3>${E(rule.title)}</h3><p class="formula">${F(rule.text)}</p>`).join('')}</section>`).join('')}<details id="multiplyDetails" ${managedHelp.tableOpen?'open':''}><summary>Подсмотреть таблицу умножения</summary><label>Число <select id="multiplyNumber">${Array.from({length:8},(_,i)=>`<option value="${i+2}">${i+2}</option>`).join('')}</select></label><div id="multiplyTable" class="formula"></div></details><p class="note">Другую тему можно открыть из маршрута в кабинете. Эта работа сохранится отдельно.</p>`;
 const sel=$('#multiplyNumber'),table=()=>{$('#multiplyTable').innerHTML=Array.from({length:9},(_,i)=>`${sel.value} × ${i+1} = ${Number(sel.value)*(i+1)}`).join('<br>');};sel.value=String(managedHelp.multiplier);table();sel.onchange=()=>{managedHelp.multiplier=Number(sel.value);table();save('hint')};$('#multiplyDetails').ontoggle=()=>{const next=$('#multiplyDetails').open;if(managedHelp&&managedHelp.tableOpen!==next){managedHelp.tableOpen=next;save('hint')}};
 if(!dialog.open)dialog.showModal();
}
function closeHelp(){if(managed){if(managedReadonly)return;managedHelp=null;$('#helpDialog').close();save('navigate')}else $('#helpDialog').close();}
function managedProgress(){const l=lesson(managedSpec.lessonId),s=ls(l.id);$('#main').innerHTML=`<p class="eyebrow">Работа в кабинете</p><h1>${E(l.title)}</h1><p>Результаты этой темы хранятся отдельно от остальных занятий. Статус отправки и сохранения показан в кабинете над тренажёром.</p><div class="metrics"><div class="metric"><strong>${resultCount(l.id,'independent')}</strong><span>Самостоятельно</span></div><div class="metric"><strong>${resultCount(l.id,'corrected')}</strong><span>После исправления</span></div><div class="metric"><strong>${resultCount(l.id,'assisted')}</strong><span>С подсказкой</span></div><div class="metric"><strong>${s.exam?.complete?s.exam.score+'/5':'—'}</strong><span>Проверка${s.exam?.aided?' · с повторением':''}</span></div></div><p class="note">Отметка кабинета учитывает помощь во всём занятии. Повторение тех же заданий не считается новой независимой проверкой.</p><a href="#lesson/${l.id}/practice">Продолжить тренировку →</a>`;}
function initManaged(){
 document.body.classList.add('managed');$('#main').innerHTML='<h1>Занятие в кабинете</h1><p role="status">Открываем сохранённую работу…</p>';$('#saveNote').textContent='Облачное занятие. Статус сохранения показан в кабинете.';$('.top nav a[href="/courses/"]')?.remove();$('footer a[download]')?.remove();$('.top nav a[href="#home"]').textContent='Тема';$('.top nav a[href="#progress"]').textContent='Итог темы';setManagedReadOnly(true);
 if(!window.MathExamLearning?.enabled||typeof window.VilenkinLearningContractsFactory!=='function'){warn('Открой эту работу из личного кабинета. Облачная связь не установлена.');return;}
 contracts=window.VilenkinLearningContractsFactory(allData,allBook,CourseMath);
 window.MathExamLearning.register({trainerId:'vilenkin6-part1',contentVersion:1,getState:managedSnapshot,setReadOnly:setManagedReadOnly,subscribe(fn){notify=fn;return()=>{notify=()=>{}}},
  applyState({taskSpec,state,readOnly}){
   const canonical=contracts.create(taskSpec.contentId,taskSpec.seed).taskSpec;
   if(JSON.stringify(canonical)!==JSON.stringify(taskSpec))throw Error('Неизвестное занятие.');
   const incoming=contracts.normalize(taskSpec,state);
   const same=managedReady&&JSON.stringify(managedSpec)===JSON.stringify(taskSpec)&&JSON.stringify(managedSnapshot())===JSON.stringify(incoming);
   setManagedReadOnly(readOnly);if(same)return;
   const active=document.activeElement,activeId=['answer','bookNote','bookSearch'].includes(active?.id)?active.id:null;
   const selection=activeId&&typeof active.selectionStart==='number'?[active.selectionStart,active.selectionEnd]:null;
   applying=true;
   try{if(cleanup){cleanup();cleanup=null;}managedSpec=JSON.parse(JSON.stringify(taskSpec));DATA=allData.filter(l=>l.id===managedSpec.lessonId);BOOK={...allBook,exercises:allBook.exercises.filter(e=>e.lesson===managedSpec.lessonId)};
    store={version:1,lessons:{[managedSpec.lessonId]:incoming.lesson},notes:incoming.notes,last:null,returnTo:incoming.returnTo,focus:incoming.focus};managedBook=incoming.book;managedHelp=incoming.help;bookPage=managedBook.page;managedRoute=incoming.route;replaceHash(incoming.route);managedReady=true;render();
    if(activeId&&!readOnly){const field=$('#'+activeId);field?.focus({preventScroll:true});if(field&&selection&&field.setSelectionRange)field.setSelectionRange(...selection);}
   }finally{applying=false;setManagedReadOnly(readOnly);}
  }
 });
}
async function init(){try{const files=window.VILENKIN_DATA?.lessons||await Promise.all([1,2,3,4,5].map(n=>fetch(`data/lessons-${n}.json`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()})));DATA=files.flat().sort((a,b)=>a.id-b.id);const rawBook=window.VILENKIN_DATA?.book||await fetch('data/textbook-index.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()});BOOK={...rawBook,exercises:(rawBook.exercises||[]).concat(rawBook.checks||[])};if(DATA.length<27)throw Error('incomplete course');allData=DATA;allBook=BOOK;if(managed)initManaged();else{load();render();}document.addEventListener('click',recordPdfHelp);document.addEventListener('auxclick',recordPdfHelp);window.addEventListener('hashchange',()=>{if(pendingNote){replaceHash(pendingNote.route);showPendingNote();return;}if(managed&&(!managedReady||managedReadonly||applying)){if(managedSpec)replaceHash(managedRoute);return;}render();save('navigate');window.scrollTo({top:0})});$('#focusToggle').onclick=()=>{if(pendingNote){showPendingNote();return;}store.focus=!store.focus;save();render()};$('#closeHelp').onclick=closeHelp;$('#helpDialog').addEventListener('cancel',event=>{if(managed){event.preventDefault();closeHelp();}});$('.skip').onclick=e=>{e.preventDefault();$('#main').focus();$('#main').scrollIntoView({block:'start'})};}catch(e){$('#main').innerHTML='<h1>Курс не загрузился</h1><p>Проверь соединение и обнови страницу. '+(managed?'Подтверждённая работа остаётся в кабинете.':'Сохранённые результаты остаются в браузере.')+'</p><button onclick="location.reload()">Повторить загрузку</button>';console.error(e)}}
init();
})();
