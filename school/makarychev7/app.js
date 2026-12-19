(function () {
'use strict';
const D=window.MakarychevCourse, M=window.PetersonMath, main=document.getElementById('main');
if(!D||!M){main.innerHTML='<div class="error-page"><h1>Не все файлы курса загрузились</h1><p>Обновите страницу. Для работы без интернета распакуйте весь архив курса в одну папку.</p></div>';return;}
const KEY='mathexam.makarychev7.2024.v1', blank=()=>({version:1,tasks:{},practice:{},last:null,origin:null});
const demoMode=window.self!==window.top;
let state=blank(), writable=true, cleanup=null, active=null;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fmt(v){return e(v).replace(/\{\{mix:([−\-\d]+):([\d]+):([\d]+)\}\}/g,(_,w,n,d)=>'<span class="mixed">'+w+'<span class="fra"><span>'+n+'</span><span>'+d+'</span></span></span>').replace(/\{\{frac:([^{}:]+):([^{}]+)\}\}/g,(_,n,d)=>'<span class="fra" role="math" aria-label="('+n+') разделить на ('+d+')"><span>'+n+'</span><span>'+d+'</span></span>').replace(/\n/g,'<br>');}
const byId=Object.fromEntries(D.lessons.map(l=>[l.id,l])), skills=Object.fromEntries(M.skills.map(s=>[s.id,s])), taskById=Object.fromEntries(D.lessons.flatMap(l=>l.tasks.map(t=>[t.id,t])));

function record(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function taskSignature(t){return t.prompt+'\u241f'+t.answer+'\u241f'+(t.answerFormat||'');}
function resolveTask(id){const repeat=/^review:(p\d{2}-t\d{2}):(\d+)$/.exec(id);if(repeat&&taskById[repeat[1]]&&Number(repeat[2])>=1&&Number(repeat[2])<1000000)return {...taskById[repeat[1]],id};if(Object.prototype.hasOwnProperty.call(taskById,id))return taskById[id];const m=/^practice:([a-z-]+):([123]):(\d+)$/.exec(id);if(!m||!skills[m[1]])return null;const seed=Number(m[3]);if(!Number.isSafeInteger(seed)||seed<1||seed>=1000000)return null;try{const t=M.generate(m[1],seed,Number(m[2]));t.id=id;return t;}catch(_){return null;}}
function validRoute(hash){if(typeof hash!=='string')return null;const repeat=/^#review\/(p\d{2})\/(\d+)\/(\d+)$/.exec(hash);if(repeat&&byId[repeat[1]]&&Number(repeat[2])<byId[repeat[1]].tasks.length&&Number(repeat[3])>=1&&Number(repeat[3])<1000000)return hash;let m=/^#lesson\/(p\d{2})(?:\/(\d+))?$/.exec(hash);if(m&&byId[m[1]]){const i=Number(m[2]||0);return i<byId[m[1]].tasks.length?'#lesson/'+m[1]+'/'+i:null;}m=/^#practice\/([a-z-]+)\/([123])$/.exec(hash);return m&&skills[m[1]]?hash:null;}
// Older saved sets could contain empty separators. Recheck the same numbers
// without changing the pupil’s original record or relaxing new submissions.
function checkSaved(value,q){
 if(check(value,q))return true;
 if(q.kind!=='set'||value.length>1000||!value.includes(';'))return false;
 const s=value.trim(),body=s.startsWith('{')&&s.endsWith('}')?s.slice(1,-1):s;
 const entries=body.split(';').filter(x=>x.trim());
 return entries.length>0&&check(entries.join(';'),q);
}
function sanitizeTask(raw,t){const safe=fresh();if(!record(raw))return safe;safe.learning=sanitizeLearning(raw.learning,t);for(const k of ['value','note','feedback'])if(typeof raw[k]==='string')safe[k]=raw[k].slice(0,15000);for(const k of ['guided','assisted','hint'])safe[k]=raw[k]===true;safe.attempts=Number.isSafeInteger(raw.attempts)?Math.max(0,Math.min(1000000,raw.attempts)):0;safe.values=Array.isArray(raw.values)?raw.values.slice(0,t.steps.length).map(v=>typeof v==='string'?v.slice(0,1000):''):[];for(const k of ['stepHints','reveals'])if(record(raw[k]))for(const [i,v] of Object.entries(raw[k]))if(/^\d{1,2}$/.test(i)&&Number(i)<t.steps.length&&v===true)safe[k][i]=true;
 const target=Number.isInteger(raw.step)?Math.max(0,Math.min(t.steps.length,raw.step)):0;while(safe.step<target&&checkSaved(safe.values[safe.step]||'',t.steps[safe.step]))safe.step++;
 safe.correct=raw.correct===true&&checkSaved(safe.value,t);
 const help=safe.assisted||safe.guided||safe.hint||Object.keys(safe.stepHints).length>0||Object.keys(safe.reveals).length>0||safe.step>0||safe.learning.model?.started===true;
 const c=raw.completion,hasCompletion=safe.correct&&record(c)&&Number.isInteger(c.attempts)&&c.attempts>=1&&c.attempts<=1000000&&typeof c.assisted==='boolean';
 safe.provenanceKnown=raw.provenanceKnown!==false&&(hasCompletion||typeof raw.assisted==='boolean');
 if(hasCompletion){safe.attempts=c.attempts;safe.assisted=c.assisted;safe.independent=c.independent===true&&!c.assisted&&c.attempts===1;}else{safe.assisted=help;safe.independent=safe.correct&&raw.independent===true&&!help&&safe.attempts===1;}
 if(!safe.provenanceKnown)safe.independent=false;
 if(safe.correct)safe.completion={attempts:safe.attempts,assisted:safe.assisted,independent:safe.independent,...(validTime(c?.at)?{at:c.at}:{})};
 if(t.id.startsWith('practice:'))safe.signature=taskSignature(t);if(t.id.startsWith('review:')){safe.repeated=true;safe.independent=false;if(safe.completion)safe.completion.independent=false;}
 return safe;
}
function sanitizeState(raw){if(!record(raw)||raw.version!==1||!record(raw.tasks)||!record(raw.practice))throw Error('Неподдерживаемый формат сохранения.');const safe=blank(),seen=new Set();for(const [id,taskState] of Object.entries(raw.tasks)){const t=resolveTask(id);if(!t)continue;const r=sanitizeTask(taskState,t);if(r.signature){r.repeated=seen.has(r.signature);seen.add(r.signature);if(r.repeated){r.independent=false;if(r.completion)r.completion.independent=false;}}safe.tasks[id]=r;}for(const [key,p]of Object.entries(raw.practice)){const m=/^([a-z-]+):([123])$/.exec(key);if(m&&skills[m[1]]&&record(p)&&Number.isSafeInteger(p.seed)&&p.seed>=1&&p.seed<1000000)safe.practice[key]={seed:p.seed};}const last=validRoute(raw.last?.hash);if(last)safe.last={hash:last};const origin=validRoute(raw.origin?.hash);if(origin&&(origin.startsWith('#lesson/')||origin.startsWith('#review/')))safe.origin={hash:origin,scroll:Number.isFinite(raw.origin.scroll)?Math.max(0,Math.min(10000000,raw.origin.scroll)):0};return safe;}

function validTime(value){return Number.isSafeInteger(value)&&value>0&&value<=Date.now()+86400000;}
function sanitizeLearning(raw,t){
 const safe={events:[],firstAnswer:null,model:null};if(!record(raw))return safe;
 if(Array.isArray(raw.events))safe.events=raw.events.slice(-80).filter(x=>record(x)&&['answer','step','hint','guided','reveal','model','theory','detour'].includes(x.kind)&&validTime(x.at)).map(x=>({kind:x.kind,at:x.at,...(typeof x.value==='string'?{value:x.value.slice(0,1000)}:{}),...(typeof x.correct==='boolean'?{correct:x.correct}:{}),...(Number.isInteger(x.step)&&x.step>=0&&x.step<t.steps.length?{step:x.step}:{})}));
 if(record(raw.firstAnswer)&&typeof raw.firstAnswer.value==='string'&&typeof raw.firstAnswer.correct==='boolean'&&validTime(raw.firstAnswer.at))safe.firstAnswer={value:raw.firstAnswer.value.slice(0,1000),correct:raw.firstAnswer.correct,at:raw.firstAnswer.at};
 if(record(raw.model))safe.model={prediction:typeof raw.model.prediction==='string'?raw.model.prediction.slice(0,2000):'',started:raw.model.started===true,changes:Number.isSafeInteger(raw.model.changes)?Math.max(0,Math.min(10000,raw.model.changes)):0,choice:Number.isInteger(raw.model.choice)&&raw.model.choice>=0&&raw.model.choice<3?raw.model.choice:-1,checked:raw.model.checked===true,stage:Number.isInteger(raw.model.stage)&&raw.model.stage>=0&&raw.model.stage<=2?raw.model.stage:0,controls:Array.isArray(raw.model.controls)?raw.model.controls.slice(0,30).map(x=>typeof x==='string'?x.slice(0,40):''):[]};
 return safe;
}
function logLearning(s,kind,details){s.learning.events.push({kind,at:Date.now(),...details});s.learning.events=s.learning.events.slice(-80);}
function resultLabel(s){return s.provenanceKnown===false?'Исторический результат: помощь неизвестна':s.repeated?'Знакомое условие':s.independent?'Самостоятельно':s.assisted?'С помощью':'Исправлено самостоятельно';}
function formatProblem(q,value){
 const C=window.MakarychevCheck;
 if(q.kind==='set')return C.setEntries(value)?'':'Уточни запись множества. Между числами поставь одну точку с запятой. Для двух противоположных чисел можно использовать ±. Математическая попытка ещё не засчитана.';
 if(q.kind==='text'&&C.pairTarget(q)&&!C.orderedPair(value)&&!check(value,q))return 'Нужны два числа в порядке вопроса. Раздели их точкой с запятой. Запятая внутри числа обозначает десятичную дробь. Математическая попытка ещё не засчитана.';
 if(['choice','text'].includes(q.kind))return '';
 const number=window.MakarychevCheck.numericInput(value);
 if(!M.parse(number))return 'Запись числа пока не распознана. '+inputNote(q);
 if(!M.equal(number,q.answer)||check(number,q))return '';
 if(q.answerFormat==='reduced-fraction'){
  const fraction=/^([+-]?\d+)\s*\/\s*(\d+)$/.exec(number);
  if(fraction){
   const n=Number(fraction[1]),d=Number(fraction[2]);
   if(d===1)return 'Значение верное. Знаменатель равен единице. Запиши результат целым числом.';
   const clue=n%2===0&&d%2===0?'Числа '+n+' и '+d+' чётные. На какое число больше единицы можно разделить оба?':'Найди наибольший общий делитель чисел '+n+' и '+d+'.';
   return 'Значение верное. '+clue+' Раздели на него и числитель, и знаменатель. Проверь, можно ли ещё сократить дробь.';
  }
  return 'Значение верное. Запиши его одной несократимой обыкновенной дробью через /.';
 }
 return 'Значение верное; нужна другая форма записи. '+inputNote(q);
}
// Connect each cumulative error to a check the pupil can do on the given data.
const semesterChecks={
 'p03-t07':[142,'Это стоимость до применения купона. Сколько раз нужно вычесть скидку за весь визит?'],
 'p08-t07':[24,'Это разница в литрах в начале опыта. На сколько литров она уменьшается за одну минуту, если меняются оба бака?'],
 'p10-t07':[27,'Это сумма двух соседних сторон. Если убрать лишние 5 см у длинной стороны, сколько равных отрезков останется?'],
 'p13-t07':[7,'Это произведение 2t. Температура начиналась с 3 °C. Что с ней произошло за это время?'],
 'p16-t07':[6,'Столько часов прошло до встречи графиков. Подставь это время в одну из формул и найди высоту в сантиметрах.'],
 'p17-t07':[60,'Учтены 20 платных минут по первому тарифу. Сколько минут оставалось после тридцатой и сколько стоила каждая?'],
 'p19-t07':[7,'Это показатель степени после деления. Сколько папок даёт степень двойки с таким показателем?'],
 'p20-t07':[6,'Во столько раз выросло ребро. Запиши объём как произведение трёх рёбер и сравни его с исходным.'],
 'p22-t07':[16,'Столько получилось бы при сложении длин сторон. Как найти площадь прямоугольника по двум длинам?']
};
function mistakeFeedback(q,value){
 const C=window.MakarychevCheck,taskId=q.id?.split(':').find(x=>x.startsWith('p')),rule=semesterChecks[taskId];
 if(taskId==='p01-t01'){
  const number=C.numericInput(value),r=M.parse(number);
  if(r&&r.n>=0&&r.n<r.d)return 'Твой ответ меньше единицы, а 4,2 лежит между 4 и 5. Сколько десятых в четырёх целых? Прибавь к ним ещё две десятых и сократи дробь.';
  if(M.equal(number,'21/10'))return 'Получилась половина числа 4,2. Если числитель разделить на 2, что нужно сделать со знаменателем, чтобы значение дроби сохранилось?';
  if(M.equal(number,'42/5'))return 'Получилось вдвое больше 4,2. Если знаменатель разделить на 2, что нужно сделать с числителем, чтобы значение дроби сохранилось?';
 }
 if(rule&&M.equal(C.numericInput(value),rule[0]))return rule[1];
 const expectedPair=C.pairTarget(q);
 if(expectedPair){
  const [x,y]=C.orderedPair(value)||[];
  if(M.equal(x,expectedPair[1])&&M.equal(y,expectedPair[0]))return 'Два найденных числа подходят в обратном порядке. Сверь, какую величину просят записать первой.';
  if(M.equal(x,expectedPair[0]))return 'Первое число подходит. Оставь его и проверь второе по условию.';
  if(M.equal(y,expectedPair[1]))return 'Второе число подходит. Сохрани его и проверь первое по условию.';
  return q.hint;
 }
 if(q.kind==='set'){
  const entries=C.setEntries(value),expected=C.setEntries(q.answer);
  if(entries?.length&&expected){
   if(new Set(entries).size<entries.length)return 'Одно значение встречается несколько раз. Запиши его один раз и проверь полноту набора.';
   if(entries.every(x=>expected.includes(x))){
    if(expected.length===2&&M.equal(expected[0],-Number(expected[1])))return 'Это число подходит. Проверь, как изменится квадрат, если заменить число противоположным.';
    return 'Перечисленные значения подходят. Проверь, все ли возможности рассмотрены. '+q.hint;
   }
   const extra=entries.find(x=>!expected.includes(x));
   return 'Проверь по исходному условию значение '+extra+'. '+q.hint;
  }
  return q.hint;
 }
 if(q.kind==='choice')return q.hint||'Сверь выбранное утверждение со всеми условиями.';
 const actual=M.parse(C.numericInput(value)),expected=M.parse(q.answer);
 if(actual&&expected){const a=Number(actual.n)/Number(actual.d),b=Number(expected.n)/Number(expected.d);if(Number.isFinite(a)&&Number.isFinite(b)&&a===-b&&b!==0)return 'Модуль результата совпал, но знак другой. Проверь минус перед скобками и знаки множителей.';if(a===b&&q.answerFormat)return 'Значение верное. Проверь требуемую форму записи: '+inputNote(q);}
 if(q.kind==='text')return q.hint||inputNote(q);
 return q.hint||'Сначала определи действие, затем проверь вычисления и знак результата.';
}
function hasWork(s){return !!s&&(s.correct||s.attempts||s.assisted||s.guided||s.hint||s.value||s.note||s.step||(s.values||[]).some(Boolean)||s.learning?.model);}
function freshIndex(lesson,current){const used=new Set(Object.entries(state.tasks).filter(([,s])=>hasWork(s)).map(([id])=>resolveTask(id)).filter(Boolean).map(taskSignature));return lesson.tasks.findIndex((t,i)=>i!==current&&!hasWork(state.tasks[t.id])&&!used.has(taskSignature(t)));}
function freshTopic(){if(!active)return;if(active.practice)return newPractice();const i=freshIndex(active.lesson,active.index);if(i>=0)go('#lesson/'+active.lesson.id+'/'+i);}
function learningSummary(t,s){
 const next=active.practice?button('Новый пример без помощи →','new'):freshIndex(active.lesson,active.index)>=0?button('Проверить себя на новом условии →','fresh-topic'):'';
 const labels={answer:'Ответ',step:'Шаг',hint:'Подсказка',guided:'Разбор',reveal:'Показ шага',model:'Исследование на модели',theory:'Теория',detour:'Возврат к вычислительной основе'};
 let html=s.correct?'<section class="learning-next"><h3>'+e(resultLabel(s))+'</h3><p class="small">'+(s.provenanceKnown===false?'В старой записи нет достаточных сведений о помощи. Самостоятельность можно подтвердить на новом условии.':s.independent?'Первый ответ принят без помощи.':s.assisted?'Разбор сохранён как работа с помощью.':s.repeated?'Повтор знакомого условия закрепляет навык.':'Исправление сохранено отдельно от успеха с первой попытки.')+'</p>'+next+(!next&&!active.practice?'<p class="small">Все условия этой темы уже знакомы. Повтор сохраняется отдельной попыткой и не повышает самостоятельное освоение.</p><a class="button quiet" href="'+reviewRoute(active.lesson,active.index)+'">Повторить знакомое условие</a>':'')+'</section>':'';
 if(s.learning.events.length)html+='<details class="attempt-log"><summary>Мои попытки и помощь ('+s.learning.events.length+')</summary>'+(s.learning.firstAnswer?'<p class="small">Первый ответ: '+e(s.learning.firstAnswer.value)+' · '+(s.learning.firstAnswer.correct?'верно':'нужно исправить')+'</p>':'')+'<ol>'+s.learning.events.map(x=>'<li>'+e(labels[x.kind])+(Number.isInteger(x.step)?' '+(x.step+1):'')+(x.value!==undefined?': '+e(x.value)+' · '+(x.correct?'верно':'пока неверно'):'')+'</li>').join('')+'</ol><p class="small">Сохраняются последние 80 событий; первый ответ хранится отдельно.</p></details>';
 return html;
}
function reviewRoute(lesson,index){const prefix='review:'+lesson.tasks[index].id+':',seeds=Object.keys(state.tasks).filter(id=>id.startsWith(prefix)).map(id=>Number(id.slice(prefix.length)));return '#review/'+lesson.id+'/'+index+'/'+Math.min(999999,Math.max(0,...seeds)+1);}
function reviewSummary(){const due=D.lessons.filter(l=>{const ids=new Set(l.tasks.map(t=>t.id)),times=Object.entries(state.tasks).filter(([id,s])=>s.correct&&(ids.has(id)||(id.startsWith('review:')&&ids.has(id.split(':')[1])))&&validTime(s.completion?.at)).map(([,s])=>s.completion.at);return times.length&&Date.now()-Math.max(...times)>=5*86400000;});if(!due.length)return '';return '<section class="panel"><h2>Повторить после паузы</h2><p>С последнего сохранённого решения прошло не меньше пяти дней. Новый пример проверяет перенос навыка; знакомый остаётся повторением.</p>'+due.map(l=>{const i=freshIndex(l,-1);return '<p><a href="'+(i>=0?'#lesson/'+l.id+'/'+i:reviewRoute(l,0))+'">'+e(l.title)+(i>=0?' — новое условие':' — знакомое условие, отдельная попытка')+'</a></p>';}).join('')+'</section>';}

function markAssisted(s){if(!s.correct)s.assisted=true;}
function displayValue(value,form){const str=window.MakarychevCheck.numericInput(value??'').replace(/−/g,'-');if(form==='decimal'){try{return M.decimal(str);}catch(_){return str;}}const mixed=/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(str);if(mixed)return '{{mix:'+mixed[1]+':'+mixed[2]+':'+mixed[3]+'}}';const fraction=/^([+-]?\d+)\s*\/\s*(\d+)$/.exec(str);if(fraction)return '{{frac:'+fraction[1]+':'+fraction[2]+'}}';const compact=str.replace(/\s+/g,'');let depth=0,slash=-1;for(let i=0;i<compact.length;i++){if(compact[i]==='(')depth++;else if(compact[i]===')')depth--;else if(compact[i]==='/'&&depth===0){if(slash!==-1)return str;slash=i;}}if(slash>0&&depth===0){const a=compact.slice(0,slash),b=compact.slice(slash+1),term=v=>{let d=0;for(let j=0;j<v.length;j++){if(v[j]==='(')d++;else if(v[j]===')')d--;else if(d===0&&j>0&&/[+−-]/.test(v[j])&&v[j-1]!=='^')return false;}return d===0&&!/[;=<>]/.test(v);},unwrap=v=>{if(v[0]!=='('||v.at(-1)!==')')return v;let d=0;for(let i=0;i<v.length-1;i++){if(v[i]==='(')d++;if(v[i]===')')d--;if(d===0)return v;}return v.slice(1,-1);};if(a&&b&&term(a)&&term(b))return '{{frac:'+unwrap(a)+':'+unwrap(b)+'}}';}return str;}

function warn(msg){const el=document.getElementById('storage-warning');el.hidden=false;el.textContent=msg;}
try{const raw=demoMode?null:localStorage.getItem(KEY);if(raw)state=sanitizeState(JSON.parse(raw));}catch(err){writable=false;warn('Не удалось прочитать сохранение. Оно не перезаписано. Текущую работу можно скачать в разделе результатов.');}
function save(){if(demoMode||!writable)return;try{localStorage.setItem(KEY,JSON.stringify(state));}catch(err){writable=false;warn('Браузер не смог сохранить работу. Продолжайте занятие и скачайте результаты перед закрытием.');}}
function fresh(){return {value:'',values:[],step:0,guided:false,assisted:false,hint:false,stepHints:{},reveals:{},attempts:0,correct:false,independent:false,note:'',feedback:'',signature:'',repeated:false,completion:null,provenanceKnown:true,learning:{events:[],firstAnswer:null,model:null}};}
function ts(id){if(!state.tasks[id]||typeof state.tasks[id]!=='object')state.tasks[id]=fresh();const s=state.tasks[id];for(const [k,v] of Object.entries(fresh()))if(s[k]===undefined)s[k]=v;return s;}
function button(text,action,extra='',quiet=false){return '<button type="button" data-action="'+action+'" '+extra+(quiet?' class="quiet"':'')+'>'+text+'</button>';}
function go(hash){if(location.hash===hash)route();else location.hash=hash;}
function count(lesson){return lesson.tasks.filter(t=>ts(t.id).correct).length;}
function independent(lesson){return lesson.tasks.filter(t=>ts(t.id).independent).length;}
function returnBanner(){return state.origin?'<div class="return-banner"><div><strong>Тренируем отдельный навык</strong><br><span class="small">Условие, ответы и шаги исходной задачи сохранены.</span></div>'+button('← Вернуться к задаче','return')+'</div>':'';}
function skillLinks(ids){return (ids||[]).filter(id=>skills[id]).map(id=>button(e(skills[id].title),'detour','data-skill="'+id+'"',true)).join('');}
function semesterPractice() {
 const chapters = D.chapters.slice(0, 3);
 const groups = chapters.map(chapter => {
  const [first, last] = chapter.topics;
  const cards = D.lessons.filter(lesson => lesson.order >= first && lesson.order <= last).flatMap(lesson =>
   lesson.tasks.flatMap((task, index) => {
    if (!task.semesterPractice) return [];
    const saved = state.tasks[task.id];
    const status = saved?.correct ? resultLabel(saved) : hasWork(saved) ? 'В работе' : 'Начать';
    return '<a class="lesson-card" href="#lesson/' + lesson.id + '/' + index + '">' +
     '<div><h3>' + e(task.title) + '</h3><p class="small">' + e(lesson.title) +
     '</p><span class="tag">' + e(status) + '</span></div></a>';
   })
  );
  return '<section class="section"><h2>' + e(chapter.title) + '</h2><div class="grid">' + cards.join('') + '</div></section>';
 });
 main.innerHTML = '<div class="breadcrumb"><a href="#home">← Все темы</a></div>' +
  '<h1>Практика первого полугодия</h1><p class="lead">Девять задач по первым трём главам. Решай в любом порядке. Если застрянешь, открой разбор по шагам.</p>' +
  groups.join('');
}
function home(){const total=D.lessons.reduce((s,l)=>s+l.tasks.length,0),done=D.lessons.reduce((s,l)=>s+count(l),0),original=D.lessons.flatMap(l=>l.tasks).filter(t=>t.source?.type==='textbook').length;main.innerHTML=`
<section class="hero"><div><p class="eyebrow">Макарычев · Алгебра · 7 класс · 2024</p><h1>Разобраться.<br>Сделать по шагам.<br>Решить самому.</h1><p class="lead">От первых выражений до систем уравнений. Все темы учебника — с наглядными моделями, объяснениями и решениями.</p><div class="row"><a class="button" href="${e(state.last?.hash||'#lesson/p01')}">${state.last?'Продолжить занятие':'Начать с первой темы'} →</a><a class="button quiet" href="#semester">Практика первого полугодия</a><a class="button quiet" href="#skills">Потренировать вычисления</a></div></div><div class="hero-art"><span class="eyebrow">Сначала увидим связь</span><div class="equation">3(x + 2) = 3x + 6</div><p>Один множитель → каждый член скобки</p><p class="small">Проверь на числах. Посмотри на модели. Объясни своими словами.</p></div></section>
<div class="stats"><div class="stat"><strong>${D.lessons.length}</strong><span>тем · 6 глав</span></div><div class="stat"><strong>${total}</strong><span>задач с разбором</span></div><div class="stat"><strong>${original}</strong><span>разборов номеров и подпунктов учебника</span></div><div class="stat"><strong>${done}</strong><span>решено в этом браузере</span></div></div>
<section class="panel section"><h2>Найти номер из учебника</h2><form id="number-form" class="number-form"><label for="exercise-number">Номер упражнения (1–1247)<input id="exercise-number" type="number" min="1" max="1247" required inputmode="numeric"></label><button>Найти тему и разбор</button></form><div id="number-result" class="search-results" aria-live="polite"></div><p class="small">Карта охватывает все номера. Индивидуальные решения подготовлены для выбранных упражнений и подпунктов; остальные номера ведут к соответствующей теме.</p></section>
<nav class="chapter-jumps section" aria-label="Главы курса">${D.chapters.map(c=>'<a class="button quiet" href="#chapter/'+c.id+'">'+c.id+'. '+e(c.title)+'</a>').join('')}</nav>
${D.chapters.map((chapter,i)=>'<section class="section" id="chapter-'+chapter.id+'"><p class="eyebrow">Глава '+(i+1)+'</p><h2>'+e(chapter.title)+'</h2><div class="grid">'+D.lessons.filter(l=>l.order>=chapter.topics[0]&&l.order<=chapter.topics[1]).map(l=>'<a class="lesson-card" href="#lesson/'+l.id+'"><span class="lesson-number">'+String(l.order).padStart(2,'0')+'</span><div><h3>'+e(l.title)+'</h3><p class="small">С. '+l.page+' · '+l.tasks.length+' задач · наглядная модель</p><p>'+(l.advanced?'<span class="tag warm">Хочу знать больше</span>':'')+'<span class="tag">'+count(l)+' / '+l.tasks.length+' решено</span>'+(independent(l)?'<span class="tag">'+independent(l)+' самостоятельно</span>':'')+'</p></div></a>').join('')+'</div></section>').join('')}
<details class="panel section"><summary>Как устроен курс</summary><p>Порядок и темы соответствуют учебнику Ю. Н. Макарычева, Н. Г. Миндюк, К. И. Нешкова, С. Б. Суворовой «Алгебра. 7 класс», Просвещение, 2024. Объяснения и дополнительные задачи созданы для этого курса. Оригинальные задания имеют номер, подпункт и страницу.</p><p>Все 46 тем представлены. Это не сборник готовых решений всех 1247 номеров. Дополнительные упражнения и задачи повышенной трудности включены в карту; наличие конкретного разбора показывает поиск.</p><p>Шаги остаются видимыми. Помощь и самостоятельное решение учитываются отдельно. Тренировка вычислений сохраняет исходную задачу и возвращает к тем же записям.</p><p>Ответы и записи сохраняются в этом браузере. В разделе результатов можно скачать копию для переноса на другой компьютер.</p></details>`;document.getElementById('number-form').onsubmit=ev=>{ev.preventDefault();const n=Number(document.getElementById('exercise-number').value);
 findNumber(n);
 // Keep the list on browser Back, without adding a history entry for each number.
 if(!demoMode&&window.history?.replaceState&&/^https?:$/.test(location.protocol)){
  const hash=Number.isInteger(n)&&n>0&&n<=1247?'#number/'+n:'#home';
  window.history.replaceState(window.history.state,'',hash);
 }
};}
function numberReturn(task){
 if(demoMode)return '';
 const n=task.source?.originalNumber||/№\s*(\d+)/.exec(task.source?.reference||'')?.[1];
 return n&&/^\d+$/.test(n)?'<a href="#number/'+n+'">← К № '+n+'</a>':'';
}
function restoreNumber(){
 const match=/^#number\/(\d{1,4})$/.exec(location.hash);
 if(demoMode||!match)return;
 const n=Number(match[1]);
 document.getElementById('exercise-number').value=String(n);
 findNumber(n);
 const section=document.getElementById('number-form');
 section.querySelector('input')?.focus({preventScroll:true});
 section.scrollIntoView?.({block:'center'});
}
function findNumber(n){const r=document.getElementById('number-result');if(!Number.isInteger(n)||n<1||n>1247){r.textContent='Введи целый номер от 1 до 1247.';return;}const ref=D.sourceMap.sections.find(s=>s.exerciseRange&&n>=s.exerciseRange[0]&&n<=s.exerciseRange[1]);if(!ref){r.textContent='Номер не найден.';return;}const matches=D.lessons.flatMap(l=>l.tasks.map((t,i)=>({t,l,i}))).filter(x=>x.t.source?.type==='textbook'&&new RegExp('№\\s*'+n+'(?!\\d)').test(x.t.source.reference));let related=ref.kind==='topic'?D.lessons.filter(l=>l.order===ref.id):D.lessons.filter(l=>(()=>{const c=D.chapters.find(c=>c.id===ref.chapter);return c&&l.order>=c.topics[0]&&l.order<=c.topics[1];})());if(ref.kind==='difficult')related=[];r.innerHTML='<h3>№ '+n+'</h3><p>'+e(ref.title)+' · с. '+ref.printedPage+'–'+ref.printedEndPage+'</p><div class="row">'+matches.map(x=>'<a class="button" href="#lesson/'+x.l.id+'/'+x.i+'">'+e(x.t.source.reference)+'</a>').join('')+related.map(l=>'<a class="button quiet" href="#lesson/'+l.id+'">'+e(l.title)+'</a>').join('')+'</div>'+(matches.length?'':'<p class="small">Индивидуального разбора этого номера в курсе пока нет. Для повторения воспользуйся темами курса ниже или картой глав.</p>');}
function skillPage(){main.innerHTML=returnBanner()+'<p class="eyebrow">Вычислительная мастерская</p><h1>Потренируй один навык</h1><p class="lead">Выбери действие. Начни с простых чисел, затем переходи к более сложным. Кнопка «Новый пример» даёт другое задание.</p><div class="skill-grid">'+M.skills.map(s=>'<article class="skill-card"><span class="eyebrow">Практика</span><h2>'+e(s.title)+'</h2><p>'+e(s.description)+'</p><a class="button quiet" href="#practice/'+s.id+'/1">Начать →</a></article>').join('')+'</div>';}
function lessonView(id,index,reviewSeed){const l=byId[id];if(!l)return home();index=Math.max(0,Math.min(l.tasks.length-1,Math.trunc(Number(index))||0));const original=l.tasks[index],repeat=Number.isSafeInteger(Number(reviewSeed))&&Number(reviewSeed)>=1&&Number(reviewSeed)<1000000;const t=repeat?{...original,id:'review:'+original.id+':'+Number(reviewSeed)}:original;active={lesson:l,task:t,index,practice:false,repeat};if(repeat)ts(t.id).repeated=true;state.last={hash:repeat?'#review/'+id+'/'+index+'/'+reviewSeed:'#lesson/'+id+'/'+index};save();main.innerHTML='<div class="breadcrumb">'+numberReturn(t)+'<a href="#home">← Все темы</a>'+ (t.semesterPractice ? '<a href="#semester">К задачам полугодия</a>' : '') +'<span>/ '+l.chapter+'</span></div><p class="eyebrow">Тема '+l.order+' · с. '+l.page+' · № '+e(l.sourceRange)+'</p><h1 class="lesson-title">'+e(l.title)+'</h1><details class="panel"><summary>Коротко о главном</summary>'+l.theory.map(p=>'<div class="theory-block"><h3>'+e(p.title)+'</h3><p>'+fmt(p.text)+'</p>'+(p.example?'<div class="theory-example">'+fmt(p.example)+'</div>':'')+'</div>').join('')+'</details><div class="lesson-layout"><aside class="side"><details class="task-menu"'+(window.matchMedia&&window.matchMedia('(min-width: 901px)').matches?' open':'')+'><summary>Задачи этой темы</summary><div class="side-list">'+l.tasks.map((q,i)=>'<button type="button" data-action="task" data-index="'+i+'" class="'+(i===index?'current':'')+'" '+(i===index?'aria-current="step"':'')+'><span class="status">'+(ts(q.id).correct?'✓':'')+'</span>'+(i+1)+'. '+e(q.title)+'</button>').join('')+'</div></details></aside><div class="content-column"><div id="problem"></div><details class="panel model-panel"><summary>Исследовать на модели</summary><div id="model" class="model"></div></details><div class="navigation">'+(index?button('← Предыдущая','task','data-index="'+(index-1)+'"',true):'<span></span>')+(index<l.tasks.length-1?button('Следующая задача →','task','data-index="'+(index+1)+'"',true):l.order<D.lessons.length?'<a class="button quiet" href="#lesson/p'+String(l.order+1).padStart(2,'0')+'">Следующая тема →</a>':'<a class="button" href="#progress">Мои результаты →</a>')+'</div></div></div>';cleanup=window.MakarychevModels?.mount(document.getElementById('model'),l,{draft:ts(t.id).learning.model,onChange:draft=>{const current=ts(t.id);if(draft.started&&!current.learning.model?.started&&!current.correct)logLearning(current,'model',{});current.learning.model=draft;if(draft.started)markAssisted(current);save();}});renderProblem();const theory=document.querySelector('main > details.panel');if(theory){const column=document.querySelector('.content-column');if(column?.insertBefore&&column?.querySelector)column.insertBefore(theory,column.querySelector('.model-panel'));}document.querySelectorAll('main details.panel').forEach(el=>{el.addEventListener('toggle',()=>{if(el.open&&!el.classList.contains('model-panel')){const current=ts(t.id);if(!current.correct)logLearning(current,'theory',{});markAssisted(current);save();}});});}
function practiceView(id,level){if(!skills[id])return skillPage();level=[1,2,3].includes(Number(level))?Number(level):1;const key=id+':'+level;let p=state.practice[key];if(!p||!Number.isSafeInteger(p.seed))p=state.practice[key]={seed:1};const t=M.generate(id,p.seed,level);t.id='practice:'+id+':'+level+':'+p.seed;t.signature=taskSignature(t);const saved=ts(t.id);if(!saved.signature){saved.signature=t.signature;saved.repeated=Object.entries(state.tasks).some(([other,r])=>other!==t.id&&r.signature===t.signature);}active={task:t,practice:true,skill:id,level,key};if(!state.origin)state.last={hash:'#practice/'+id+'/'+level};save();main.innerHTML=returnBanner()+'<div class="breadcrumb"><a href="#skills">← Выбрать другой навык</a></div><p class="eyebrow">Отдельная тренировка · пример '+p.seed+'</p><h1 class="lesson-title">'+e(skills[id].title)+'</h1><div class="row"><label for="level">Сложность</label><select id="level" class="level-select"><option value="1">1 · Начинаем с простого</option><option value="2">2 · Закрепляем</option><option value="3">3 · Проверяем себя</option></select><span class="small">Без ограничения времени</span></div><div id="problem" class="section"></div><div class="navigation">'+button('Новый пример →','new')+(state.origin?button('Вернуться к исходной задаче','return','',true):'<a class="button quiet" href="#skills">Другой навык</a>')+'</div><p class="small">Для самостоятельного результата реши новый пример без подсказок и с первой попытки. Разобранный пример остаётся в результатах как решение с помощью.</p>';document.getElementById('level').value=level;document.getElementById('level').onchange=ev=>go('#practice/'+id+'/'+ev.target.value);renderProblem();}
function inputNote(target){if(target.inputNote)return target.inputNote;if(window.MakarychevCheck.pairTarget(target))return 'Два числа через точку с запятой в порядке вопроса. Можно использовать обыкновенные и десятичные дроби.';if(target.kind==='text'&&/^(да|нет)$/i.test(target.answer))return 'Напиши «да» или «нет».';if(target.kind==='text')return 'Следуй формату, указанному в вопросе. Дробь можно вводить через /, квадрат — как ^2 или ².';if(target.kind==='set')return 'Введи все значения через точку с запятой. Порядок не важен. Для пустого множества можно ввести: нет.';const f=target.answerFormat;return {'decimal':'Введи десятичную дробь с запятой или точкой.','reduced-fraction':'Введи несократимую дробь, например 3/4, или целое число.','improper-fraction':'Введи неправильную дробь, например 7/3.','mixed-number':'Введи смешанное число с пробелом: 2 1/3.','integer':'Введи целое число.'}[f]||'Можно ввести 3/4, 0,75 или 2 1/3. Единицы измерения не вводи.';}
function renderProblem(){if(!active)return;const t=active.task,s=ts(t.id),host=document.getElementById('problem');host.innerHTML='<article class="problem"><div class="task-heading"><h2>'+e(t.title)+'</h2><span class="tag">'+(s.correct?resultLabel(s):'Твоя задача')+'</span></div>'+(t.source?'<p class="source-note">'+e(t.source.type==='textbook'?'Из учебника: '+t.source.reference+', с. '+t.source.page:'Авторская задача по теме учебника')+'</p>':'')+'<div class="prompt">'+fmt(t.prompt)+'</div><div class="row">'+button(s.hint?'Закрыть подсказку':'Хочешь подсказку?','hint','',true)+(t.steps?.length?button(s.guided?'Скрыть разбор':'Разобрать по шагам','guided','',true):'')+'</div>'+(s.hint?'<div class="help"><strong>Подсказка</strong><p>'+fmt(t.hint||'Выдели, что известно и что требуется найти. Вспомни правило из раздела «Коротко о главном».')+'</p></div>':'')+(s.guided?renderSteps(t,s):'')+'<form class="answer-form" id="answer-form"><label for="final-answer">'+fmt(t.finalLabel||(t.kind==='choice'?'Выбери верный ответ на вопрос задачи.':'Чему равен результат? Введи число.'))+'</label>'+(t.kind==='choice'?'<div class="choices" role="group" aria-label="Варианты ответа">'+t.choices.map((v,i)=>'<button type="button" data-action="choice" data-choice="'+i+'" class="'+(s.value===v?'selected':'')+'" aria-pressed="'+(s.value===v)+'">'+fmt(v)+'</button>').join('')+'</div><button type="submit" '+(s.correct?'disabled':'')+'>Проверить ответ</button>':'<p class="small">'+inputNote(t)+'</p><div class="answer-controls"><input id="final-answer" name="final-answer" type="text" inputmode="text" autocomplete="off" spellcheck="false" value="'+e(s.value)+'" '+(s.correct?'readonly':'')+'><button type="submit" '+(s.correct?'disabled':'')+'>Проверить ответ</button></div><div id="answer-preview" class="answer-preview small" aria-live="polite"></div>')+'<div class="feedback '+(s.feedback&&!s.correct?'error':'')+'" role="status">'+e(s.feedback)+'</div></form>'+(s.correct?'<div class="feedback"><strong>'+(s.independent?'Верно, самостоятельно.':'Верно. Теперь закрепи навык на новом примере.')+'</strong><p>'+fmt(t.explanation)+'</p></div>':'')+((t.skills?.length)?'<section class="detour"><h3>С вычислением нужна помощь?</h3><p class="small">Потренируй отдельное действие. Затем вернись к этому же условию и записям.</p><div class="row">'+skillLinks(t.skills)+'</div></section>':'')+learningSummary(t,s)+'<details '+(s.note?'open':'')+'><summary>Мои записи к задаче</summary><label class="small" for="notebook">Сохраняются вместе с этой задачей</label><textarea id="notebook" placeholder="Запиши свою мысль или промежуточные вычисления">'+e(s.note)+'</textarea></details></article>';
// In the first attempt the answer follows the condition. An opened hint or
// guided solution keeps its explanation before the final answer.
if(!s.guided&&!s.hint&&host.querySelector){const prompt=host.querySelector('.prompt'),form=host.querySelector('#answer-form');if(prompt?.after&&form)prompt.after(form);}
document.getElementById('answer-form').onsubmit=ev=>{ev.preventDefault();checkFinal();};const inp=document.getElementById('final-answer');if(inp){inp.oninput=()=>{if(s.correct)return;
 s.value=inp.value.slice(0,1000);inp.value=s.value;
 // The verdict belongs to the submitted answer, not the new draft.
 if(s.feedback){
  s.feedback='';
  const notice=document.querySelector('#answer-form .feedback');
  if(notice){notice.textContent='';notice.classList.remove('error');}
 }
 save();preview(inp.value);};preview(inp.value);}document.getElementById('notebook').oninput=ev=>{s.note=ev.target.value.slice(0,15000);ev.target.value=s.note;save();};host.querySelectorAll('[data-step-input]').forEach(el=>{el.oninput=()=>{s.values[Number(el.dataset.stepInput)]=el.value.slice(0,1000);el.value=s.values[Number(el.dataset.stepInput)];
 const notice=document.getElementById('step-feedback-'+el.dataset.stepInput);
 if(notice)notice.textContent='';
 save();};});host.querySelectorAll('[data-step-form]').forEach(el=>{el.onsubmit=ev=>{ev.preventDefault();checkStep(Number(el.dataset.stepForm));};});}
function preview(value){const p=document.getElementById('answer-preview');if(!p)return;if(active?.task.kind==='text'||active?.task.kind==='set'){p.textContent=value.trim()?'Твоя запись: '+value:'';return;}const r=M.parse(window.MakarychevCheck.numericInput(value));p.innerHTML=value.trim()?(r?'Ты ввёл: '+fmt(displayValue(value)):'Формат пока не распознан. Примеры: 0,5 · 1/2 · 2 1/3') : '';}
function renderSteps(t,s){let html='<section class="steps"><p class="small">Каждый завершённый шаг остаётся видимым. Разбор считается помощью.</p>';for(let i=0;i<Math.min(t.steps.length,s.step+1);i++){const q=t.steps[i],done=i<s.step;html+='<div class="step '+(done?'completed':'')+'"><span class="step-label">Шаг '+(i+1)+(done?' · готово':'')+'</span><h3>'+fmt(q.prompt)+'</h3>'+(done?'<div class="recorded">Твоя запись: '+fmt(displayValue(s.values[i]))+' ✓</div><p>'+fmt(q.explanation||'')+'</p>':'<form data-step-form="'+i+'"><p class="small">'+inputNote(q)+'</p><div class="answer-controls"><input aria-label="Ответ к шагу '+(i+1)+'" data-step-input="'+i+'" type="text" autocomplete="off" value="'+e(s.values[i]||'')+'"><button>Проверить шаг</button></div></form><div class="row">'+button(s.stepHints[i]?'Скрыть подсказку':'Подсказка к этому шагу','step-hint','data-step="'+i+'"',true)+(s.stepHints[i]?button('Показать этот шаг','reveal','data-step="'+i+'"',true):'')+'</div>'+(s.stepHints[i]?'<div class="help">'+fmt(q.hint||q.explanation)+'</div>':'')+(s.reveals[i]?'<div class="help">'+fmt(q.explanation||'Выполни указанное действие.')+'<p>Результат шага: '+fmt(displayValue(q.answer,q.answerFormat))+'. Введи его и проверь.</p></div>':'')+'<div id="step-feedback-'+i+'" class="feedback error" role="status"></div>')+'</div>';}if(s.step>=t.steps.length)html+='<p class="feedback">Все шаги готовы. Теперь ответь на вопрос исходной задачи ниже.</p>';return html+'</section>';}
function check(user,q){return window.MakarychevCheck.check(user,q);}
function checkFinal(){const t=active.task,s=ts(t.id);if(s.correct)return;if(!s.value.trim()){s.feedback=t.kind==='choice'?'Сначала выбери ответ.':'Сначала введи результат.';renderProblem();return;}const format=formatProblem(t,s.value);if(format){s.feedback=format;save();renderProblem();return;}s.attempts++;const accepted=check(s.value,t);logLearning(s,'answer',{value:s.value,correct:accepted});if(!s.learning.firstAnswer)s.learning.firstAnswer={value:s.value,correct:accepted,at:Date.now()};if(accepted){s.correct=true;s.independent=!demoMode&&!s.assisted&&!s.repeated&&s.attempts===1;s.completion={attempts:s.attempts,assisted:s.assisted,independent:s.independent,at:Date.now()};s.feedback='';}else{s.feedback=mistakeFeedback(t,s.value)+(s.attempts>=2?' Две попытки уже есть: можно открыть подсказку или разобрать один шаг.':'');}save();renderProblem();}
function checkStep(i){const t=active.task,s=ts(t.id),q=t.steps[i];if(i!==s.step)return;const v=s.values[i]||'';if(!v.trim()){document.getElementById('step-feedback-'+i).textContent='Сначала введи результат этого шага.';return;}const format=formatProblem(q,v);if(format){document.getElementById('step-feedback-'+i).textContent=format;return;}const accepted=check(v,q);logLearning(s,'step',{step:i,value:v,correct:accepted});if(accepted){s.step++;save();renderProblem();}else{save();document.getElementById('step-feedback-'+i).textContent=mistakeFeedback(q,v);}}
function progress(){const lessonRows=D.lessons.map(l=>'<tr><td><a href="#lesson/'+l.id+'">'+e(l.title)+'</a></td><td>'+independent(l)+'</td><td>'+(count(l)-independent(l))+'</td><td>'+l.tasks.length+'</td></tr>').join(''),pr=Object.entries(state.tasks).filter(([id,s])=>id.startsWith('practice:')&&s.correct);main.innerHTML=reviewSummary()+'<p class="eyebrow">Мои результаты</p><h1>Виден каждый шаг</h1><p class="lead">Самостоятельно — с первой попытки, без открытого разбора и подсказок. Решение с помощью тоже полезно: оно учитывается отдельно.</p><div class="panel table-scroll" role="region" aria-label="Результаты по темам" tabindex="0"><table class="progress-table"><thead><tr><th>Тема</th><th>Сам</th><th>С опорой / исправлено / неизвестно</th><th>Всего задач</th></tr></thead><tbody>'+lessonRows+'</tbody></table></div><h2>Отдельные тренировки</h2><p>Решено '+pr.length+' примеров, из них '+pr.filter(([,s])=>s.independent).length+' самостоятельно.</p><div class="grid">'+M.skills.map(sk=>{const list=pr.filter(([id])=>id.split(':')[1]===sk.id);return list.length?'<div class="panel"><h3>'+e(sk.title)+'</h3><p>'+list.filter(([,s])=>s.independent).length+' самостоятельно · '+list.filter(([,s])=>!s.independent).length+' с помощью / после попыток</p><a href="#practice/'+sk.id+'/1">Продолжить</a></div>':'';}).join('')+'</div><div class="panel"><h2>Сохранить свою работу</h2><p>Результаты и черновики находятся в этом браузере. Скачай резервную копию, чтобы перенести их на другое устройство.</p><div class="row">'+button('Скачать сохранение','export')+'<label class="button quiet" for="import-file">Открыть сохранение<input class="sr-only" id="import-file" type="file" accept="application/json,.json"></label></div><p id="import-status" role="status" class="small"></p></div>';document.getElementById('import-file').onchange=importState;}
function download(){if(demoMode)return;const blob=new Blob([JSON.stringify({course:'makarychev7-2024',exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Makarychev7-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function importState(ev){if(demoMode)return;const file=ev.target.files[0],status=document.getElementById('import-status');if(!file)return;try{if(file.size>5000000)throw Error('Файл слишком большой.');const data=JSON.parse(await file.text());if(data.course!=='makarychev7-2024')throw Error('Это не сохранение данного курса.');const incoming=sanitizeState(data.state);for(const [id,s]of Object.entries(incoming.tasks)){const current=state.tasks[id];const hasWork=current&&(current.correct||current.value||current.note||current.step>0||current.attempts>0||current.assisted||current.guided||current.hint||current.learning?.model||current.learning?.events?.length||(current.values||[]).some(Boolean)||Object.keys(current.stepHints||{}).length||Object.keys(current.reveals||{}).length);if(!hasWork)state.tasks[id]=s;}for(const [key,p]of Object.entries(incoming.practice))state.practice[key]={seed:Math.max(p.seed,state.practice[key]?.seed||1)};state=sanitizeState(state);save();progress();document.getElementById('import-status').textContent='Сохранения объединены. Для задач, над которыми уже работали здесь, сохранены текущие ответы, шаги и записи.';}catch(err){status.textContent='Не удалось открыть: '+err.message;}}
function newPractice(){const used=new Set(Object.values(state.tasks).map(s=>s.signature).filter(Boolean));let seed=state.practice[active.key].seed;for(let i=0;i<1000&&seed<999999;i++){seed++;const task=M.generate(active.skill,seed,active.level);if(!used.has(taskSignature(task))){state.practice[active.key].seed=seed;save();practiceView(active.skill,active.level);return;}}ts(active.task.id).feedback='В этой подборке пока не нашёлся новый пример. Выбери другую сложность или другой навык.';renderProblem();}

function openDetour(id){if(!skills[id])return;if(active&&!active.practice){state.origin={hash:state.last.hash,scroll:window.scrollY};logLearning(ts(active.task.id),'detour',{});markAssisted(ts(active.task.id));save();}go('#practice/'+id+'/1');}
document.addEventListener('click',ev=>{if(ev.target.closest('a.skip')){ev.preventDefault();main.focus();return;}const b=ev.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;
 if(action==='detour'){openDetour(b.dataset.skill);return;}
 if(action==='return'){const origin=state.origin;state.origin=null;save();if(origin){go(origin.hash);requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,origin.scroll||0)));}else go('#home');return;}
 if(action==='export'){download();return;}
 if(!active)return;const s=ts(active.task.id);
 if(action==='task'){go('#lesson/'+active.lesson.id+'/'+b.dataset.index);return;}
 if(action==='new'){newPractice();return;}
 if(action==='fresh-topic'){freshTopic();return;}
 if(action==='choice'){if(s.correct)return;s.value=active.task.choices[Number(b.dataset.choice)];s.feedback='';}
 if(action==='hint'){s.hint=!s.hint;if(s.hint)logLearning(s,'hint',{});markAssisted(s);}
 if(action==='guided'){s.guided=!s.guided;if(s.guided)logLearning(s,'guided',{});markAssisted(s);}
 if(action==='step-hint'){const i=Number(b.dataset.step);s.stepHints[i]=!s.stepHints[i];if(s.stepHints[i])logLearning(s,'hint',{step:i});markAssisted(s);}
 if(action==='reveal'){s.reveals[Number(b.dataset.step)]=true;logLearning(s,'reveal',{step:Number(b.dataset.step)});markAssisted(s);}
 save();renderProblem();
});
function route(){if(typeof cleanup==='function')cleanup();cleanup=null;active=null;const parts=location.hash.replace(/^#/,'').split('/');document.documentElement?.classList?.toggle('m7-task-page',['lesson','review','practice'].includes(parts[0]));document.querySelectorAll('nav a').forEach(a=>a.removeAttribute('aria-current'));try{if(parts[0]==='semester')semesterPractice();else if(parts[0]==='lesson')lessonView(parts[1],parts[2]);else if(parts[0]==='review')lessonView(parts[1],parts[2],parts[3]);else if(parts[0]==='practice')practiceView(parts[1],parts[2]);else if(parts[0]==='skills')skillPage();else if(parts[0]==='progress')progress();else home();const nav=parts[0]==='practice'||parts[0]==='skills'?'skills':parts[0]==='progress'?'progress':'home';document.querySelector('nav a[href="#'+nav+'"]').setAttribute('aria-current','page');}catch(err){main.innerHTML='<div class="error-page"><h1>Не удалось открыть занятие</h1><p>Сохранённые ответы остаются в браузере. Обнови страницу или вернись к курсу.</p><a class="button" href="#home">К началу</a></div>';console.error(err);}if(demoMode&&main.insertAdjacentHTML){main.insertAdjacentHTML('afterbegin','<p class="demo-notice" role="status">Совместный разбор · личный прогресс не меняется</p>');main.querySelectorAll('[data-action=export],label[for=import-file]').forEach(el=>el.hidden=true);}window.scrollTo(0,0);if(parts[0]==='number')restoreNumber();if(parts[0]==='chapter'){const target=document.getElementById('chapter-'+parts[1]);if(target)target.scrollIntoView({block:'start'});}}
window.addEventListener('hashchange',route);route();
window.MakarychevApp={getState:()=>JSON.parse(JSON.stringify(state)),format:fmt,route,validateState:sanitizeState,displayValue,check,resultLabel,mistakeFeedback,demoMode};
})();
