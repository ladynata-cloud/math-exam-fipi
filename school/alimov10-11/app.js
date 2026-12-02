(function () {
'use strict';
const D=window.AlimovCourse, M=window.PetersonMath, main=document.getElementById('main');
if(!D||!M){main.innerHTML='<div class="error-page"><h1>Не все файлы курса загрузились</h1><p>Обновите страницу. Для работы без интернета распакуйте весь архив курса в одну папку.</p></div>';return;}
const KEY='mathexam.alimov10-11.2016.v1', blank=()=>({version:1,tasks:{},practice:{},models:{},last:null,origin:null});
let state=blank(), writable=true, cleanup=null, active=null;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fmt(v){v=String(v??'').replace(/abs\(([^()]*)\)/g,'|$1|');v=v.split(/(\{\{[^}]+\}\})/g).map(x=>x.startsWith('{{')?x:x.replace(/(?<![\w/])([−-]?\d+)\/(\d+)(?![\w/])/g,'{{frac:$1:$2}}')).join('');return e(v).replace(/\{\{mix:([−\-\d]+):([\d]+):([\d]+)\}\}/g,(_,w,n,d)=>'<span class="mixed">'+w+'<span class="fra"><span>'+n+'</span><span>'+d+'</span></span></span>').replace(/\{\{frac:([^{}:]+):([^{}]+)\}\}/g,(_,n,d)=>'<span class="fra" role="math" aria-label="('+n+') разделить на ('+d+')"><span>'+n+'</span><span>'+d+'</span></span>').replace(/\n/g,'<br>');}
const byId=Object.fromEntries(D.lessons.map(l=>[l.id,l])), skills=Object.fromEntries(M.skills.map(s=>[s.id,s])), taskById=Object.fromEntries(D.lessons.flatMap(l=>l.tasks.map(t=>[t.id,t])));

function record(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function taskSignature(t){return t.prompt+'\u241f'+t.answer+'\u241f'+(t.answerFormat||'');}
function resolveTask(id){if(Object.prototype.hasOwnProperty.call(taskById,id))return taskById[id];const m=/^practice:([a-z-]+):([123]):(\d+)$/.exec(id);if(!m||!skills[m[1]])return null;const seed=Number(m[3]);if(!Number.isSafeInteger(seed)||seed<1||seed>=1000000)return null;try{const t=M.generate(m[1],seed,Number(m[2]));t.id=id;return t;}catch(_){return null;}}
function validRoute(hash){if(typeof hash!=='string')return null;let m=/^#lesson\/(p\d{2})(?:\/(\d+))?$/.exec(hash);if(m&&byId[m[1]]){const i=Number(m[2]||0);return i<byId[m[1]].tasks.length?'#lesson/'+m[1]+'/'+i:null;}m=/^#practice\/([a-z-]+)\/([123])$/.exec(hash);return m&&skills[m[1]]?hash:null;}
function sanitizeTask(raw,t){const safe=fresh();if(!record(raw))return safe;for(const k of ['value','note','feedback'])if(typeof raw[k]==='string')safe[k]=raw[k].slice(0,15000);for(const k of ['guided','assisted','hint'])safe[k]=raw[k]===true;safe.attempts=Number.isSafeInteger(raw.attempts)?Math.max(0,Math.min(1000000,raw.attempts)):0;safe.values=Array.isArray(raw.values)?raw.values.slice(0,t.steps.length).map(v=>typeof v==='string'?v.slice(0,1000):''):[];for(const k of ['stepHints','reveals'])if(record(raw[k]))for(const [i,v] of Object.entries(raw[k]))if(/^\d{1,2}$/.test(i)&&Number(i)<t.steps.length&&v===true)safe[k][i]=true;
 const target=Number.isInteger(raw.step)?Math.max(0,Math.min(t.steps.length,raw.step)):0;
 while(safe.step<target){
  const value=safe.values[safe.step]||'';
  if(!check(value,t.steps[safe.step])&&!(isFinalStep(t,safe.step)&&check(value,t)))break;
  safe.step++;
 }
 safe.correct=raw.correct===true&&check(safe.value,t);
 const help=safe.assisted||safe.guided||safe.hint||Object.keys(safe.stepHints).length>0||Object.keys(safe.reveals).length>0||safe.step>0;
 const c=raw.completion,hasCompletion=safe.correct&&record(c)&&Number.isInteger(c.attempts)&&c.attempts>=1&&c.attempts<=1000000&&typeof c.assisted==='boolean';
 if(hasCompletion){safe.attempts=c.attempts;safe.assisted=c.assisted;safe.independent=c.independent===true&&!c.assisted&&c.attempts===1;}else{safe.assisted=help;safe.independent=safe.correct&&raw.independent===true&&!help&&safe.attempts===1;}
 if(safe.correct)safe.completion={attempts:safe.attempts,assisted:safe.assisted,independent:safe.independent};
 if(t.lastStepIsFinal&&!safe.correct&&safe.step===t.steps.length){
  const value=safe.values.at(-1);
  if(check(value,t)){
   safe.value=value;
   safe.attempts=Math.max(safe.attempts,1);
   completeAnswer(safe);
  }else safe.step--;
 }
 if(t.id.startsWith('practice:'))safe.signature=taskSignature(t);
 return safe;
}
function sanitizeState(raw){if(!record(raw)||raw.version!==1||!record(raw.tasks)||!record(raw.practice))throw Error('Неподдерживаемый формат сохранения.');const safe=blank(),seen=new Set();for(const [id,taskState] of Object.entries(raw.tasks)){const t=resolveTask(id);if(!t)continue;const r=sanitizeTask(taskState,t);if(r.signature){r.repeated=seen.has(r.signature);seen.add(r.signature);if(r.repeated){r.independent=false;if(r.completion)r.completion.independent=false;}}safe.tasks[id]=r;}for(const [key,p]of Object.entries(raw.practice)){const m=/^([a-z-]+):([123])$/.exec(key);if(m&&skills[m[1]]&&record(p)&&Number.isSafeInteger(p.seed)&&p.seed>=1&&p.seed<1000000)safe.practice[key]={seed:p.seed};}if(record(raw.models)){for(const [id,values] of Object.entries(raw.models)){if(/^p\d{2}$/.test(id)&&Object.prototype.hasOwnProperty.call(byId,id)&&record(values)){safe.models[id]={};for(const [k,v]of Object.entries(values))if(/^[a-z][a-z0-9]{0,20}$/.test(k)&&((typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=10000)||(typeof v==='string'&&v.length<=100)))safe.models[id][k]=v;}}}const last=validRoute(raw.last?.hash);if(last)safe.last={hash:last};const origin=validRoute(raw.origin?.hash);if(origin&&origin.startsWith('#lesson/'))safe.origin={hash:origin,scroll:Number.isFinite(raw.origin.scroll)?Math.max(0,Math.min(10000000,raw.origin.scroll)):0};return safe;}
function markAssisted(s){if(!s.correct)s.assisted=true;}
function displayValue(value,form){if(form==='decimal'){try{return M.decimal(value);}catch(_){return String(value);}}const str=String(value??'').trim().replace(/−/g,'-');const mixed=/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(str);if(mixed)return '{{mix:'+mixed[1]+':'+mixed[2]+':'+mixed[3]+'}}';const fraction=/^([+-]?\d+)\s*\/\s*(\d+)$/.exec(str);if(fraction)return '{{frac:'+fraction[1]+':'+fraction[2]+'}}';const compact=str.replace(/\s+/g,'');let depth=0,slash=-1;for(let i=0;i<compact.length;i++){if(compact[i]==='(')depth++;else if(compact[i]===')')depth--;else if(compact[i]==='/'&&depth===0){if(slash!==-1)return str;slash=i;}}if(slash>0&&depth===0){const a=compact.slice(0,slash),b=compact.slice(slash+1),term=v=>{let d=0;for(let j=0;j<v.length;j++){if(v[j]==='(')d++;else if(v[j]===')')d--;else if(d===0&&j>0&&/[+−-]/.test(v[j])&&v[j-1]!=='^')return false;}return d===0&&!/[;=<>]/.test(v);},unwrap=v=>{if(v[0]!=='('||v.at(-1)!==')')return v;let d=0;for(let i=0;i<v.length-1;i++){if(v[i]==='(')d++;if(v[i]===')')d--;if(d===0)return v;}return v.slice(1,-1);};if(a&&b&&term(a)&&term(b))return '{{frac:'+unwrap(a)+':'+unwrap(b)+'}}';}return str;}

function warn(msg){const el=document.getElementById('storage-warning');el.hidden=false;el.textContent=msg;}
try{const raw=localStorage.getItem(KEY);if(raw)state=sanitizeState(JSON.parse(raw));}catch(err){writable=false;warn('Не удалось прочитать сохранение. Оно не перезаписано. Текущую работу можно скачать в разделе результатов.');}
function save(){if(!writable)return;try{localStorage.setItem(KEY,JSON.stringify(state));}catch(err){writable=false;warn('Браузер не смог сохранить работу. Продолжайте занятие и скачайте результаты перед закрытием.');}}
function fresh(){return {value:'',values:[],step:0,guided:false,assisted:false,hint:false,stepHints:{},reveals:{},attempts:0,correct:false,independent:false,note:'',feedback:'',signature:'',repeated:false,completion:null};}
function ts(id){if(!state.tasks[id]||typeof state.tasks[id]!=='object')state.tasks[id]=fresh();const s=state.tasks[id];for(const [k,v] of Object.entries(fresh()))if(s[k]===undefined)s[k]=v;return s;}
function button(text,action,extra='',quiet=false){return '<button type="button" data-action="'+action+'" '+extra+(quiet?' class="quiet"':'')+'>'+text+'</button>';}
function go(hash){if(location.hash===hash)route();else location.hash=hash;}
function count(lesson){return lesson.tasks.filter(t=>ts(t.id).correct).length;}
function independent(lesson){return lesson.tasks.filter(t=>ts(t.id).independent).length;}
function returnBanner(){return state.origin?'<div class="return-banner"><div><strong>Тренируем отдельный навык</strong><br><span class="small">Условие, ответы и шаги исходной задачи сохранены.</span></div>'+button('← Вернуться к задаче','return')+'</div>':'';}
function skillLinks(ids){return (ids||[]).filter(id=>skills[id]).map(id=>button(e(skills[id].title),'detour','data-skill="'+id+'"',true)).join('');}
function home(){const all=D.lessons.flatMap(l=>l.tasks),done=D.lessons.reduce((s,l)=>s+count(l),0);main.innerHTML=`
<section class="hero"><div><p class="eyebrow">Алимов · Алгебра и начала анализа · 10–11 классы</p><h1>Увидеть связь.<br>Разобраться по шагам.<br>Решить самому.</h1><p class="lead">От степеней и логарифмов — к тригонометрии, производной, интегралу и вероятности. Идём в порядке учебника.</p><div class="row"><a class="button" href="${e(state.last?.hash||'#lesson/p01')}">${state.last?'Продолжить занятие':'Начать с первой темы'} →</a><a class="button" href="#grade11">11 класс · первое полугодие</a><a class="button quiet" href="#skills">Потренировать вычисления</a></div></div><div class="hero-art"><span class="eyebrow">Одно отношение — два взгляда</span><div class="equation">2³ = 8<br>↕<br>log₂ 8 = 3</div><p>Степень находит результат.<br>Логарифм находит показатель.</p></div></section>
<div class="stats"><div class="stat"><strong>78</strong><span>тем: 73 параграфа + 5 тем приложения</span></div><div class="stat"><strong>${all.length}</strong><span>задач с пошаговым разбором</span></div><div class="stat"><strong>${all.filter(t=>t.source.type==='textbook').length}</strong><span>выбранных разборов учебника</span></div><div class="stat"><strong>${done}</strong><span>решено в этом браузере</span></div></div>
<section class="panel section"><h2>Найти тему или готовый разбор</h2><form id="number-form" class="number-form"><label for="exercise-number">Тема, § или номер выбранного упражнения<input id="exercise-number" type="search" placeholder="Например: логарифм, § 19 или № 277" required></label><button>Найти</button></form><div id="number-result" class="search-results" aria-live="polite"></div><p class="small">Поиск по номерам охватывает только выбранные упражнения. Полного решебника всех номеров здесь пока нет.</p></section>
<nav class="chapter-jumps section" aria-label="Главы курса">${D.chapters.map(c=>'<a class="button quiet" href="#chapter/'+c.id+'">'+(c.id===14?'Приложение':c.id+'. '+e(c.title))+'</a>').join('')}</nav>
${D.chapters.map(c=>'<section class="section" id="chapter-'+c.id+'"><p class="eyebrow">'+(c.id===14?'Дополнительные темы':'Глава '+c.id)+'</p><h2>'+e(c.title)+'</h2><div class="grid">'+D.lessons.filter(l=>l.order>=c.topics[0]&&l.order<=c.topics[1]).map(l=>'<a class="lesson-card" href="#lesson/'+l.id+'"><span class="lesson-number">'+(l.order<=73?l.order:'П'+(l.order-73))+'</span><div><h3>'+e(l.title)+'</h3><p class="small">С. '+l.page+' · '+l.tasks.length+' задачи · наглядная модель</p><p>'+(l.advanced?'<span class="tag warm">Углубление</span>':'')+'<span class="tag">'+count(l)+' / '+l.tasks.length+' решено</span>'+(independent(l)?'<span class="tag">'+independent(l)+' самостоятельно</span>':'')+'</p></div></a>').join('')+'</div></section>').join('')}
<details class="panel section"><summary>Источник, полнота и сохранение работы</summary><p>Ш. А. Алимов и др. «Алгебра и начала математического анализа. 10–11 классы», 2016. Порядок всех 73 параграфов и пяти тем приложения сверен с оглавлением на с. 461–463. Указаны печатные страницы; в приложенном PDF к ним нужно прибавить 3.</p><p>Все темы представлены краткой авторской теорией, тренировкой и моделями. ${all.filter(t=>t.source.type==='authored').length} авторских задач и ${all.filter(t=>t.source.type==='textbook').length} выбранных упражнений и примеров учебника. Это тематический курс, а не решение каждого номера и подпункта. Повторение и внеклассные задачи учебника полностью не перенесены.</p><p>Завершённые шаги остаются видимыми. Подсказки, разбор и самостоятельное решение учитываются отдельно. Из вычислительной тренировки можно вернуться к тем же записям.</p><p>Ответы сохраняются в этом браузере. Раздел «Мои результаты» позволяет скачать и перенести сохранение. Совместная работа на доске и перенос результатов между устройствами через кабинет к этому курсу ещё не подключены.</p></details>`;
document.getElementById('number-form').onsubmit=ev=>{ev.preventDefault();findNumber(document.getElementById('exercise-number').value);};}
function integralRoute(){
 const tasks=[byId.p56,byId.p57,byId.p58].map(l=>({l,index:l.tasks.findIndex(t=>t.kind==='tuple')}));
 if(tasks.some(({index})=>index<0))return '';
 const rows=tasks.map(({l,index})=>{const t=l.tasks[index],r=state.tasks[t.id];return '<li><a href="#lesson/'+l.id+'/'+index+'">§ '+l.order+' · '+e(t.title)+'</a> '+(r?.correct?(r.independent?'Самостоятельно':'После помощи или исправления'):'')+'</li>';});
 const passed=tasks.filter(({l,index})=>state.tasks[l.tasks[index].id]?.independent).length;
 return '<section class="panel section" id="integral-check"><h2>Интеграл и площадь</h2><p>Три проверки знака и площади. Самостоятельно с первой попытки: <strong>'+passed+' из 3</strong>.</p><ul>'+rows.join('')+'</ul><p><a href="worksheets/integral-area-student.pdf" download>Скачать лист ученика · 3 страницы PDF</a>. Страницы 1–2 — для урока, страница 3 — для самостоятельной работы через 24–48 часов.</p><h3>На бумаге через 24–48 часов</h3><p>Закрой предыдущие разборы. Найди площадь между графиками y = 3x − 4 и y = x на [0; 4]. Нарисуй обе прямые, отметь точку их пересечения и запиши интегралы. Объясни, почему модуль одного интеграла разности может дать другой результат. Передай решение учителю.</p></section>';
}
function semester11() {
 const groups = D.chapters.filter(chapter => chapter.id >= 7 && chapter.id <= 10);
 const range = D.lessons.filter(lesson => lesson.order >= 38 && lesson.order <= 58);
 function taskLink(lesson, index, label) {
  return '<a href="#lesson/'+lesson.id+'/'+index+'">'+label+'</a>';
 }
 function topicRow(lesson) {
  // The first of the three authored conditions is used for teaching. The other
  // two have different prompts and independent first-success records.
  const checks = [2, 1];
  const completed = checks.find(index => state.tasks[lesson.tasks[index].id]?.independent);
  const fresh = checks.find(index => {
   const record = state.tasks[lesson.tasks[index].id];
   return !record || (!record.correct && !record.assisted && !record.attempts && !record.value && !record.note);
  });
  const started = checks.find(index => {
   const record = state.tasks[lesson.tasks[index].id];
   return record && !record.correct && (record.assisted || record.attempts || record.value || record.note);
  });
  const index = completed ?? fresh ?? started ?? 2;
  const resume = started !== undefined && started !== index ? taskLink(lesson, started, 'Продолжить начатое условие') : '';
  const label = completed !== undefined ? 'Посмотреть самостоятельное решение' :
   fresh !== undefined ? 'Проверить себя' : 'Вернуться к проверке';
  const status = completed !== undefined ? '<span class="tag">Самостоятельно</span>' :
   fresh === undefined ? '<span class="small">Оба условия уже начаты</span>' : '';
  return '<li class="semester-topic" data-topic="'+lesson.id+'"><div><strong>§ '+lesson.order+
   ' · '+e(lesson.title)+'</strong> <span class="small">с. '+lesson.page+'</span></div><div class="row">'+
   taskLink(lesson, 0, 'Разобрать по шагам')+taskLink(lesson, index, label)+resume+status+'</div></li>';
 }
 const passed = range.filter(lesson => [1, 2].some(index => state.tasks[lesson.tasks[index].id]?.independent)).length;
 const sections = groups.map(group => {
  const lessons = range.filter(lesson => lesson.order >= group.topics[0] && lesson.order <= group.topics[1]);
  return '<section class="section"><h2>'+e(group.title)+'</h2><ul class="semester-list">'+lessons.map(topicRow).join('')+'</ul></section>';
 });
 main.innerHTML='<div class="breadcrumb"><a href="#home">← Весь курс Алимова</a></div>'+
  '<p class="eyebrow">11 класс · первое полугодие</p><h1>От графиков к интегралу</h1>'+
  '<p class="lead">Начни с графиков тригонометрических функций. В каждой теме разбери пример, затем реши другое условие самостоятельно.</p>'+
  '<div class="row"><a class="button" href="#lesson/p38/0">Начать с § 38 →</a><a class="button quiet" href="#lesson/p44/0">Перейти к производной</a></div>'+
  '<p>Самостоятельно проверено тем: <strong>'+passed+' из '+range.length+'</strong>. Засчитывается верный ответ с первой попытки на проверочное условие без помощи.</p>'+
  '<details class="panel"><summary>Повторить нужное за 10 класс</summary><p class="row">'+
  taskLink(byId.p12,0,'Показательные уравнения')+taskLink(byId.p19,0,'Логарифмические уравнения')+
  taskLink(byId.p36,0,'Тригонометрические уравнения')+taskLink(byId.p37,0,'Неравенства')+'</p></details>'+
  sections.join('')+integralRoute()+'<p><a href="#lesson/p59/0">Дальше · производная и интеграл в прикладной задаче →</a></p>'+
  '<details class="panel"><summary>Как выбран порядок</summary><p>Параграфы и страницы соответствуют изданию Алимова 2016 года. В школьном плане на три часа в неделю после повторения идут тригонометрические функции, производная, исследование функций и первые задачи с интегралом. § 53 включает дополнительную тему о перегибе. Темп можно менять.</p>'+
  '<a href="https://official.school-1000.ru/shared/documents/rab_prog_algebraAlimov10-11.pdf#page=22">Школьное тематическое планирование, с. 22–25</a></details>';
}
function findNumber(query){const host=document.getElementById('number-result'),q=String(query).trim().toLowerCase(),isSection=q.startsWith('§'),num=/^(?:№|§)?\s*(\d+)$/.exec(q);let lessons=[],matches=[];if(num){const n=Number(num[1]);if(isSection)lessons=D.lessons.filter(l=>l.order===n&&n<=73);else matches=D.lessons.flatMap(l=>l.tasks.map((t,i)=>({t,l,i}))).filter(x=>x.t.source.type==='textbook'&&new RegExp('№\\s*'+n+'(?!\\d)').test(x.t.source.reference));}else lessons=D.lessons.filter(l=>l.title.toLowerCase().includes(q));host.innerHTML='<h3>Результаты поиска</h3><div class="row">'+matches.map(x=>'<a class="button" href="#lesson/'+x.l.id+'/'+x.i+'">'+e(x.t.source.reference)+' · с. '+x.t.source.page+'</a>').join('')+lessons.map(l=>'<a class="button quiet" href="#lesson/'+l.id+'">'+e(l.title)+'</a>').join('')+'</div>'+(!matches.length&&!lessons.length?'<p>Такой разбор не найден. Введи название темы или § и номер параграфа. Разобраны выбранные номера учебника.</p>':'');}
function skillPage(){main.innerHTML=returnBanner()+'<p class="eyebrow">Вычислительная мастерская</p><h1>Потренируй один навык</h1><p class="lead">Выбери действие. Начни с простых чисел, затем переходи к более сложным. Кнопка «Новый пример» даёт другое задание.</p><div class="skill-grid">'+M.skills.map(s=>'<article class="skill-card"><span class="eyebrow">Практика</span><h2>'+e(s.title)+'</h2><p>'+e(s.description)+'</p><a class="button quiet" href="#practice/'+s.id+'/1">Начать →</a></article>').join('')+'</div>';}
function lessonView(id,index){const l=byId[id];if(!l)return home();index=Math.max(0,Math.min(l.tasks.length-1,Math.trunc(Number(index))||0));const t=l.tasks[index];active={lesson:l,task:t,index,practice:false};state.last={hash:'#lesson/'+id+'/'+index};save();main.innerHTML='<div class="breadcrumb"><a href="#home">← Все темы</a><span>/ '+l.chapter+'</span></div><p class="eyebrow">Тема '+l.order+' · с. '+l.page+' · '+(l.order<=73?'§ '+l.order:'Приложение '+(l.order-73))+'</p><h1 class="lesson-title">'+e(l.title)+'</h1>'+(l.tasks.some(q=>q.kind==='tuple')?'<p><a href="#lesson/'+l.id+'/'+l.tasks.findIndex(q=>q.kind==='tuple')+'">Проверка переноса · интеграл и площадь</a> · <a href="#grade11">Маршрут полугодия</a></p>':'')+'<details class="panel"><summary>Коротко о главном</summary>'+l.theory.map(p=>'<div class="theory-block"><h3>'+e(p.title)+'</h3><p>'+fmt(p.text)+'</p>'+(p.example?'<div class="theory-example">'+fmt(p.example)+'</div>':'')+'</div>').join('')+'</details><div class="lesson-layout"><aside class="side"><details'+(window.innerWidth>=760?' open':'')+'><summary>Задачи этой темы</summary><div class="side-list">'+l.tasks.map((q,i)=>'<button type="button" data-action="task" data-index="'+i+'" class="'+(i===index?'current':'')+'" '+(i===index?'aria-current="step"':'')+'><span class="status">'+(ts(q.id).correct?'✓':'')+'</span>'+(i+1)+'. '+e(q.title)+'</button>').join('')+'</div></details></aside><div class="content-column"><div id="problem"></div><details class="panel model-panel"><summary>Исследовать на модели</summary><div id="model" class="model"></div></details><div class="navigation">'+(index?button('← Предыдущая','task','data-index="'+(index-1)+'"',true):'<span></span>')+(index<l.tasks.length-1?button('Следующая задача →','task','data-index="'+(index+1)+'"',true):D.lessons[l.order]?'<a class="button quiet" href="#lesson/'+D.lessons[l.order].id+'">Следующая тема →</a>':'<a class="button" href="#progress">Мои результаты →</a>')+'</div></div></div>';cleanup=window.AlimovModels?.mount(document.getElementById('model'),l,t,state.models?.[l.id],values=>{state.models[l.id]=values;markAssisted(ts(t.id));save();});renderProblem();document.querySelectorAll('main details.panel').forEach(el=>{el.addEventListener('toggle',()=>{if(el.open){markAssisted(ts(t.id));save();}});});}
function practiceView(id,level){if(!skills[id])return skillPage();level=[1,2,3].includes(Number(level))?Number(level):1;const key=id+':'+level;let p=state.practice[key];if(!p||!Number.isSafeInteger(p.seed))p=state.practice[key]={seed:1};const t=M.generate(id,p.seed,level);t.id='practice:'+id+':'+level+':'+p.seed;t.signature=taskSignature(t);const saved=ts(t.id);if(!saved.signature){saved.signature=t.signature;saved.repeated=Object.entries(state.tasks).some(([other,r])=>other!==t.id&&r.signature===t.signature);}active={task:t,practice:true,skill:id,level,key};if(!state.origin)state.last={hash:'#practice/'+id+'/'+level};save();main.innerHTML=returnBanner()+'<div class="breadcrumb"><a href="#skills">← Выбрать другой навык</a></div><p class="eyebrow">Отдельная тренировка · пример '+p.seed+'</p><h1 class="lesson-title">'+e(skills[id].title)+'</h1><div class="row"><label for="level">Сложность</label><select id="level" class="level-select"><option value="1">1 · Начинаем с простого</option><option value="2">2 · Закрепляем</option><option value="3">3 · Проверяем себя</option></select><span class="small">Без ограничения времени</span></div><div id="problem" class="section"></div><div class="navigation">'+button('Новый пример →','new')+(state.origin?button('Вернуться к исходной задаче','return','',true):'<a class="button quiet" href="#skills">Другой навык</a>')+'</div><p class="small">Для самостоятельного результата реши новый пример без подсказок и с первой попытки. Разобранный пример остаётся в результатах как решение с помощью.</p>';document.getElementById('level').value=level;document.getElementById('level').onchange=ev=>go('#practice/'+id+'/'+ev.target.value);renderProblem();}
function inputNote(target){if(target.inputNote)return target.inputNote;if(target.kind==='text')return 'Следуй формату, указанному в вопросе. Дробь можно вводить через /, квадрат — как ^2 или ².';if(target.kind==='set')return 'Введи все значения через точку с запятой. Порядок не важен. Для пустого множества можно ввести: нет.';const f=target.answerFormat;return {'decimal':'Введи десятичную дробь с запятой или точкой.','reduced-fraction':'Введи несократимую дробь, например 3/4, или целое число.','improper-fraction':'Введи неправильную дробь, например 7/3.','mixed-number':'Введи смешанное число с пробелом: 2 1/3.','integer':'Введи целое число.'}[f]||'Можно ввести 3/4, 0,75 или 2 1/3. Единицы измерения не вводи.';}
function integralGraphic(t){
 if(t.kind!=='tuple')return '';
 if(t.id==='p57-a4')return '<p class="integral-formula"><math aria-label="Интеграл от трёх до одного функции два икс по икс"><mrow><msubsup><mo>∫</mo><mn>3</mn><mn>1</mn></msubsup><mn>2</mn><mi>x</mi><mspace width=".2em"></mspace><mi>d</mi><mi>x</mi></mrow></math></p>';
 const axes=t.id==='p56-a4', left=axes?-1:-2, right=axes?3:4;
 const X=x=>52+(x-left)*48, Y=y=>axes?141-y*35:138-y*13;
 const pts=list=>list.map(([x,y])=>X(x)+','+Y(y)).join(' ');
 const labels=(x,y,text)=>'<text x="'+x+'" y="'+y+'" font-size="13">'+text+'</text>';
 const line=(a,b,color)=>'<polyline points="'+pts([a,b])+'" fill="none" stroke="'+color+'" stroke-width="3"/>';
 const polygon=(vertices,color,id)=>'<polygon data-part="'+id+'" points="'+pts(vertices)+'" fill="'+color+'" opacity=".24"/>';
 const regions=axes?polygon([[-1,0],[-1,-1],[0,0]],'#b46b2b','left')+polygon([[0,0],[3,3],[3,0]],'#167863','right'):'';
 const scales=Array.from({length:right-left+1},(_,i)=>left+i).map(x=>'<path d="M'+X(x)+' '+(Y(0)-3)+'v6" stroke="currentColor"/>'+labels(X(x)-4,Y(0)+18,x)).join('');
 const legend=axes?'y = x':'y = 2x (синяя), y = x + 1 (оранжевая)';
 return '<figure class="integral-graph"><svg viewBox="0 0 390 211" role="img" aria-label="'+legend+' на отрезке от '+left+' до '+right+'">'+regions+
  '<path d="M24 '+Y(0)+'H370 M'+X(0)+' 198V13" fill="none" stroke="currentColor"/>'+scales+labels(372,Y(0)+4,'x')+labels(X(0)+6,15,'y')+
  (axes?line([-1,-1],[3,3],'#135f8c'):line([-2,-4],[4,8],'#135f8c')+line([-2,-1],[4,5],'#a74a10'))+
  (axes?'':'<g data-probe><line stroke="#4b5250" stroke-dasharray="3 3"/><circle r="4" fill="#135f8c"/><circle r="4" fill="#a74a10"/></g>')+
  '</svg><figcaption>'+legend+'</figcaption>'+(axes?'':'<label>Сравни высоты при x = <output id="probe-x">0</output><input type="range" id="line-probe" min="-2" max="4" step=".25" value="0"></label>')+'</figure>';
}
function tupleForm(t,s){
 const values=s.value.split(';');
 const fields=t.fields.map((f,i)=>{
  const value=values[i]||'', id='tuple-'+i;
  const control=f.options?'<select id="'+id+'"><option value="">Выбери</option>'+f.options.map(o=>'<option'+(o===value?' selected':'')+'>'+e(o)+'</option>').join('')+'</select>':
   '<input id="'+id+'" type="text" autocomplete="off" value="'+e(value)+'">';
  return '<label for="'+id+'">'+e(f.label)+control+'</label>';
 });
 return '<form class="answer-form" id="answer-form"><fieldset class="integral-fields" '+(s.correct?'disabled':'')+'><legend>'+e(t.finalLabel)+'</legend>'+fields.join('')+'<button>Проверить все записи</button></fieldset><div class="feedback" role="status">'+e(s.feedback)+'</div></form>';
}
function bindTuple(t,s,host){
 const inputs=[...host.querySelectorAll('.integral-fields input,.integral-fields select')];
 const probe=host.querySelector('#line-probe');
 if(probe){
  const update=()=>{
   const x=Number(probe.value), px=52+(x+2)*48, ys=[138-26*x,138-13*(x+1)];
   const group=host.querySelector('[data-probe]'), guide=group.querySelector('line');
   guide.setAttribute('x1',px);guide.setAttribute('x2',px);guide.setAttribute('y1',ys[0]);guide.setAttribute('y2',ys[1]);
   group.querySelectorAll('circle').forEach((circle,i)=>{circle.setAttribute('cx',px);circle.setAttribute('cy',ys[i]);});
   host.querySelector('#probe-x').textContent=probe.value.replace('.',',');
  };
  probe.addEventListener('input',update);update();
 }
 const sync=()=>{
  let previous=true;
  for(const input of inputs){
   input.disabled=s.correct||!previous;
   previous=previous&&Boolean(input.value.trim());
  }
  if(t.id==='p56-a4')for(const el of host.querySelectorAll('[data-part]')){
   const name=el.dataset.part==='left'?'слева':'справа';
   el.setAttribute('opacity',inputs.slice(0,2).some(input=>input.value===name)?'.58':'.24');
  }
 };
 for(const input of inputs)input.addEventListener('input',()=>{
  s.value=inputs.map(el=>el.value.replace(/;/g,'；').slice(0,80)).join(';');save();sync();
 });
 sync();
}
function renderProblem(){if(!active)return;const t=active.task,s=ts(t.id),host=document.getElementById('problem');host.innerHTML='<article class="problem"><div class="task-heading"><h2>'+e(t.title)+'</h2><span class="tag">'+(s.correct?(s.independent?'Самостоятельно':'С помощью / после попыток'):'Твоя задача')+'</span></div>'+(t.source?'<p class="source-note">'+e(t.source.type==='textbook'?'Из учебника: '+t.source.reference+', с. '+t.source.page:'Авторская задача по теме учебника')+'</p>':'')+'<div class="prompt">'+fmt(t.prompt)+'</div>'+integralGraphic(t)+'<div class="row">'+button(s.hint?'Закрыть подсказку':'Хочешь подсказку?','hint','',true)+(t.steps?.length?button(s.guided?'Скрыть разбор':'Разобрать по шагам','guided','',true):'')+'</div>'+(s.hint?'<div class="help"><strong>Подсказка</strong><p>'+fmt(t.hint||'Выдели, что известно и что требуется найти. Вспомни правило из раздела «Коротко о главном».')+'</p></div>':'')+(s.guided?renderSteps(t,s):'')+(t.kind==='tuple'?tupleForm(t,s):s.guided&&t.lastStepIsFinal?'':'<form class="answer-form" id="answer-form"><label for="final-answer">'+fmt(t.finalLabel||(t.kind==='choice'?'Выбери верный ответ на вопрос задачи.':'Чему равен результат? Введи число.'))+'</label>'+(t.kind==='choice'?'<div class="choices" role="group" aria-label="Варианты ответа">'+t.choices.map((v,i)=>'<button type="button" data-action="choice" data-choice="'+i+'" class="'+(s.value===v?'selected':'')+'" aria-pressed="'+(s.value===v)+'">'+fmt(v)+'</button>').join('')+'</div><button type="submit" '+(s.correct?'disabled':'')+'>Проверить ответ</button>':'<p class="small">'+inputNote(t)+'</p><div class="answer-controls"><input id="final-answer" name="final-answer" type="text" inputmode="text" autocomplete="off" spellcheck="false" value="'+e(s.value)+'" '+(s.correct?'readonly':'')+'><button type="submit" '+(s.correct?'disabled':'')+'>Проверить ответ</button></div><div id="answer-preview" class="answer-preview small" aria-live="polite"></div>')+'<div class="feedback '+(s.feedback&&!s.correct?'error':'')+'" role="status">'+e(s.feedback)+'</div></form>')+(s.correct?'<div class="feedback"><strong>'+(s.independent?'Верно, самостоятельно.':'Верно. Теперь закрепи навык на новом примере.')+'</strong><p>'+fmt(t.explanation)+'</p></div>':'')+((t.skills?.length)?'<section class="detour"><h3>С вычислением нужна помощь?</h3><p class="small">Потренируй отдельное действие. Затем вернись к этому же условию и записям.</p><div class="row">'+skillLinks(t.skills)+'</div></section>':'')+'<details '+(s.note?'open':'')+'><summary>Мои записи к задаче</summary><label class="small" for="notebook">Сохраняются вместе с этой задачей</label><textarea id="notebook" placeholder="Запиши свою мысль или промежуточные вычисления">'+e(s.note)+'</textarea></details></article>';
if(t.kind==='tuple')bindTuple(t,s,host);
const finalForm=document.getElementById('answer-form');if(finalForm)finalForm.onsubmit=ev=>{ev.preventDefault();checkFinal();};const inp=document.getElementById('final-answer');if(inp){inp.oninput=()=>{s.value=inp.value.slice(0,1000);if(t.lastStepIsFinal)s.values[t.steps.length-1]=s.value;inp.value=s.value;save();preview(inp.value);};preview(inp.value);}document.getElementById('notebook').oninput=ev=>{s.note=ev.target.value.slice(0,15000);ev.target.value=s.note;save();};host.querySelectorAll('[data-step-input]').forEach(el=>{el.oninput=()=>{const i=Number(el.dataset.stepInput);s.values[i]=el.value.slice(0,1000);if(isFinalStep(t,i))s.value=s.values[i];el.value=s.values[i];save();};});host.querySelectorAll('[data-step-form]').forEach(el=>{el.onsubmit=ev=>{ev.preventDefault();checkStep(Number(el.dataset.stepForm));};});}
function preview(value){const p=document.getElementById('answer-preview');if(!p)return;if(active?.task.kind==='text'||active?.task.kind==='set'){p.textContent=value.trim()?'Твоя запись: '+value:'';return;}const r=M.parse(value);p.innerHTML=value.trim()?(r?'Ты ввёл: '+fmt(displayValue(value)):'Формат пока не распознан. Примеры: 0,5 · 1/2 · 2 1/3') : '';}
function isFinalStep(t,i){return t.lastStepIsFinal===true&&i===t.steps.length-1;}
function renderSteps(t,s){
 let html='<section class="steps"><p class="small">Каждый завершённый шаг остаётся видимым. Разбор считается помощью.</p>';
 for(let i=0;i<Math.min(t.steps.length,s.step+1);i++){
  const q=t.steps[i],final=isFinalStep(t,i),done=i<s.step||(final&&s.correct);
  const value=(final?(s.correct?s.value:s.values[i]??s.value):s.values[i])||'';
  html+='<div class="step '+(done?'completed':'')+'"><span class="step-label">Шаг '+(i+1)+(final?' · ответ задачи':'')+(done?' · готово':'')+'</span><h3>'+fmt(q.prompt)+'</h3>';
  if(done){
   html+='<div class="recorded">Твоя запись: '+fmt(displayValue(value))+' ✓</div><p>'+fmt(q.explanation||'')+'</p>';
  }else{
   html+='<form data-step-form="'+i+'"><p class="small">'+inputNote(final?t:q)+'</p><div class="answer-controls"><input aria-label="'+(final?'Ответ задачи':'Ответ к шагу '+(i+1))+'" data-step-input="'+i+'" type="text" autocomplete="off" value="'+e(value)+'"><button>'+(final?'Проверить ответ':'Проверить шаг')+'</button></div></form>';
   html+='<div class="row">'+button(s.stepHints[i]?'Скрыть подсказку':'Подсказка к этому шагу','step-hint','data-step="'+i+'"',true)+(s.stepHints[i]?button('Показать этот шаг','reveal','data-step="'+i+'"',true):'')+'</div>';
   if(s.stepHints[i])html+='<div class="help">'+fmt(q.hint||q.explanation)+'</div>';
   if(s.reveals[i])html+='<div class="help">'+fmt(q.explanation||'Выполни указанное действие.')+'<p>Результат шага: '+fmt(displayValue(final?t.answer:q.answer,final?t.answerFormat:q.answerFormat))+'. Введи его и проверь.</p></div>';
   html+='<div id="step-feedback-'+i+'" class="feedback error" role="status"></div>';
  }
  html+='</div>';
 }
 if(!s.correct&&!t.lastStepIsFinal&&s.step>=t.steps.length)html+='<p class="feedback">Все шаги готовы. Теперь ответь на вопрос исходной задачи ниже.</p>';
 return html+'</section>';
}
function check(user,q){return window.AlimovCheck.check(user,q);}
function formatFeedback(value,target){
 if(!target.answerFormat||!M.equal(value,target.answer)||check(value,target))return '';
 return 'Значение верное. '+inputNote(target);
}
function checkFinal(){const t=active.task,s=ts(t.id);if(s.correct)return;if(t.kind==='tuple'&&(s.value.split(';').length!==t.fields.length||s.value.split(';').some(v=>!v.trim()))){s.feedback='Заполни все поля по порядку.';renderProblem();return;}if(!s.value.trim()){s.feedback=t.kind==='choice'?'Сначала выбери ответ.':'Сначала введи результат.';renderProblem();return;}
 const formatMessage=formatFeedback(s.value,t);
 if(formatMessage){s.feedback=formatMessage;save();renderProblem();return;}
 s.attempts++;if(check(s.value,t)){completeAnswer(s);}else{s.feedback='Пока не совпало. '+(t.kind==='tuple'?t.hint:t.kind==='choice'?'Проверь смысл каждого варианта.':t.kind==='text'?'Проверь решение и форму записи, указанную перед полем. Проверка формул принимает перечисленные формы, а не любые равносильные выражения.':t.answerFormat?'Проверь вычисление и требуемую запись ответа.':'Проверь действие и вычисление. Можно открыть подсказку или отдельную тренировку.');}save();renderProblem();}
function completeAnswer(s){
 s.correct=true;
 s.independent=!s.assisted&&!s.repeated&&s.attempts===1;
 s.completion={attempts:s.attempts,assisted:s.assisted,independent:s.independent};
 s.feedback='';
}
function checkStep(i){
 const t=active.task,s=ts(t.id),q=t.steps[i],final=isFinalStep(t,i);
 if(i!==s.step||!q||(final&&s.correct))return;
 const v=s.values[i]||'',feedback=document.getElementById('step-feedback-'+i);
 if(!v.trim()){
  feedback.textContent=final?'Сначала введи ответ.':'Сначала введи результат этого шага.';
  return;
 }
 const formatMessage=formatFeedback(v,final?t:q);
 if(formatMessage){feedback.textContent=formatMessage;return;}
 if(final)s.attempts++;
 if(check(v,final?t:q)){
  s.step++;
  if(final){s.value=v;markAssisted(s);completeAnswer(s);}
  save();renderProblem();
 }else{
  if(final)save();
  feedback.textContent=final?'Проверь результат и форму записи ответа.':'Проверь вычисление в этом шаге. Подсказка поможет выбрать действие.';
 }
}
function progress(){const lessonRows=D.lessons.map(l=>'<tr><td><a href="#lesson/'+l.id+'">'+e(l.title)+'</a></td><td>'+independent(l)+'</td><td>'+(count(l)-independent(l))+'</td><td>'+l.tasks.length+'</td></tr>').join(''),pr=Object.entries(state.tasks).filter(([id,s])=>id.startsWith('practice:')&&s.correct);main.innerHTML='<p class="eyebrow">Мои результаты</p><h1>Виден каждый шаг</h1><p class="lead">Самостоятельно — с первой попытки, без открытого разбора и подсказок. Решение с помощью тоже полезно: оно учитывается отдельно.</p><div class="panel table-scroll" role="region" aria-label="Результаты по темам" tabindex="0"><table class="progress-table"><thead><tr><th>Тема</th><th>Сам</th><th>С помощью / после попыток</th><th>Всего задач</th></tr></thead><tbody>'+lessonRows+'</tbody></table></div><h2>Отдельные тренировки</h2><p>Решено '+pr.length+' примеров, из них '+pr.filter(([,s])=>s.independent).length+' самостоятельно.</p><div class="grid">'+M.skills.map(sk=>{const list=pr.filter(([id])=>id.split(':')[1]===sk.id);return list.length?'<div class="panel"><h3>'+e(sk.title)+'</h3><p>'+list.filter(([,s])=>s.independent).length+' самостоятельно · '+list.filter(([,s])=>!s.independent).length+' с помощью / после попыток</p><a href="#practice/'+sk.id+'/1">Продолжить</a></div>':'';}).join('')+'</div><div class="panel"><h2>Сохранить свою работу</h2><p>Результаты и черновики находятся в этом браузере. Скачай резервную копию, чтобы перенести их на другое устройство.</p><div class="row">'+button('Скачать сохранение','export')+'<label class="button quiet" for="import-file">Открыть сохранение<input class="sr-only" id="import-file" type="file" accept="application/json,.json"></label></div><p id="import-status" role="status" class="small"></p></div>';document.getElementById('import-file').onchange=importState;}
function download(){const blob=new Blob([JSON.stringify({course:'alimov10-11-2016',exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Alimov10-11-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function importState(ev){const file=ev.target.files[0],status=document.getElementById('import-status');if(!file)return;try{if(file.size>5000000)throw Error('Файл слишком большой.');const data=JSON.parse(await file.text());if(data.course!=='alimov10-11-2016')throw Error('Это не сохранение данного курса.');const incoming=sanitizeState(data.state);for(const [id,s]of Object.entries(incoming.tasks)){const current=state.tasks[id];const hasWork=current&&(current.correct||current.value||current.note||current.step>0||current.attempts>0||current.assisted||current.guided||current.hint||(current.values||[]).some(Boolean)||Object.keys(current.stepHints||{}).length||Object.keys(current.reveals||{}).length);if(!hasWork)state.tasks[id]=s;}for(const [key,p]of Object.entries(incoming.practice))state.practice[key]={seed:Math.max(p.seed,state.practice[key]?.seed||1)};for(const [id,values]of Object.entries(incoming.models))if(!state.models[id])state.models[id]=values;state=sanitizeState(state);save();progress();document.getElementById('import-status').textContent='Сохранения объединены. Для задач, над которыми уже работали здесь, сохранены текущие ответы, шаги и записи.';}catch(err){status.textContent='Не удалось открыть: '+err.message;}}
function newPractice(){const used=new Set(Object.values(state.tasks).map(s=>s.signature).filter(Boolean));let seed=state.practice[active.key].seed;for(let i=0;i<1000&&seed<999999;i++){seed++;const task=M.generate(active.skill,seed,active.level);if(!used.has(taskSignature(task))){state.practice[active.key].seed=seed;save();practiceView(active.skill,active.level);return;}}ts(active.task.id).feedback='В этой подборке пока не нашёлся новый пример. Выбери другую сложность или другой навык.';renderProblem();}

function openDetour(id){if(!skills[id])return;if(active&&!active.practice){state.origin={hash:'#lesson/'+active.lesson.id+'/'+active.index,scroll:window.scrollY};markAssisted(ts(active.task.id));save();}go('#practice/'+id+'/1');}
document.addEventListener('click',ev=>{if(ev.target.closest('a.skip')){ev.preventDefault();main.focus();return;}const b=ev.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;
 if(action==='detour'){openDetour(b.dataset.skill);return;}
 if(action==='return'){const origin=state.origin;state.origin=null;save();if(origin){go(origin.hash);requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,origin.scroll||0)));}else go('#home');return;}
 if(action==='export'){download();return;}
 if(!active)return;const s=ts(active.task.id);
 if(action==='task'){go('#lesson/'+active.lesson.id+'/'+b.dataset.index);return;}
 if(action==='new'){newPractice();return;}
 if(action==='choice'){if(s.correct)return;s.value=active.task.choices[Number(b.dataset.choice)];s.feedback='';}
 if(action==='hint'){s.hint=!s.hint;markAssisted(s);}
 if(action==='guided'){s.guided=!s.guided;markAssisted(s);}
 if(action==='step-hint'){const i=Number(b.dataset.step);s.stepHints[i]=!s.stepHints[i];markAssisted(s);}
 if(action==='reveal'){s.reveals[Number(b.dataset.step)]=true;markAssisted(s);}
 save();renderProblem();
});
function route(){if(typeof cleanup==='function')cleanup();cleanup=null;active=null;const parts=location.hash.replace(/^#/,'').split('/');document.querySelectorAll('nav a').forEach(a=>a.removeAttribute('aria-current'));try{if(parts[0]==='lesson')lessonView(parts[1],parts[2]);else if(parts[0]==='practice')practiceView(parts[1],parts[2]);else if(parts[0]==='grade11')semester11();else if(parts[0]==='skills')skillPage();else if(parts[0]==='progress')progress();else home();const nav=parts[0]==='practice'||parts[0]==='skills'?'skills':parts[0]==='progress'?'progress':parts[0]==='grade11'?'grade11':'home';document.querySelector('nav a[href="#'+nav+'"]').setAttribute('aria-current','page');}catch(err){main.innerHTML='<div class="error-page"><h1>Не удалось открыть занятие</h1><p>Сохранённые ответы остаются в браузере. Обнови страницу или вернись к курсу.</p><a class="button" href="#home">К началу</a></div>';console.error(err);}window.scrollTo(0,0);if(parts[0]==='chapter'){const target=document.getElementById('chapter-'+parts[1]);if(target)target.scrollIntoView({block:'start'});}}
window.addEventListener('hashchange',route);route();
window.AlimovApp={getState:()=>JSON.parse(JSON.stringify(state)),format:fmt,route,validateState:sanitizeState,displayValue,check};
})();
