(function () {
'use strict';
const $=v=>document.querySelector(v), main=$('#content');
const bank=globalThis.MEBank||[], V=MEVectorLessons, C=MECoordinateLessons, M=MEChallenges;
const extra=window.SpaceLessonRoom?[]:window.MEExtra14||[];
const all=[...V,...C,...M,...bank,...extra], items=new Map(all.map(x=>[x.id,x]));
const tracks={
 vectors:[V,'Векторы в пространстве','От равенства векторов до доказательства перпендикулярности прямой и плоскости.'],
 coordinates:[C,'Метод координат','Выбери оси, опиши плоскость и найди угол или расстояние.'],
 methods:[M,'Выбираю способ решения','Сравни несколько доказательств одной и той же задачи.'],
 bank:[bank,'Задачи второй части ЕГЭ','Реши оба пункта. Если застрянешь, открой разбор по шагам. Чтобы потренировать конкретный метод, выбери его в списке тем.']
};
const group=x=>({v:'vectors',c:'coordinates',m:'methods',b:'bank',x:'bank'})[x.id[0]];
const prefix='me.space14.v1.',cache=new Map();
let id='',mode='',lesson,record,plot,selected=[],answer='',ok=false,homePoint=null,activeField,helpOpen=false,after='',viewStep=0;
let bankTag='',bankYear='',hideUsed=false,online=location.protocol!=='file:';
const room=window.SpaceLessonRoom;
// Never reveal a personal draft when the shared entry cannot load its adapter.
if(window!==parent&&(!room||!window.MathExamBoard)){
 const entry=location.pathname.endsWith('/trainers/ege-profile-space-methods.html');
 let onBoard=false;
 try{onBoard=parent.location.origin===location.origin&&/^\/trainers\/(?:trainer-board|group-board)\.html$/.test(parent.location.pathname);}catch{}
 if(entry||onBoard){
  main.textContent='Не удалось подключить общий урок. Обновите доску, когда восстановится связь.';
  document.querySelector('header').hidden=true;
  document.querySelector('footer').hidden=true;
  return;
 }
}
let homeSelection='',storageFailed=false;
function read(key){
 if(room||(cache.has(key)&&storageFailed))return cache.get(key);
 try{const val=localStorage.getItem(prefix+key);if(val!==null)return JSON.parse(val);}
 catch{warn();}
 return cache.get(key);
}
function warn(){ storageFailed=true;$('#warning').hidden=false;$('#warning').textContent='Браузер не сохраняет прогресс. Перед закрытием скачай свою запись в «Моих результатах».'; }
function write(key,value){
 if(room)cache.delete(key);
 cache.set(key,value);
 if(room){room.trim(cache);return;}
 try{localStorage.setItem(prefix+key,JSON.stringify(value));}catch{warn();}
}
// The first two questions are unchanged. The former third question now
// follows two short questions on the ordinates of the endpoints.
function upgradeOrdinateSteps(r){
 if(!r||r.ordinates===true)return r;
 const v={...r,ordinates:true};
 if(r.step>=3)v.step+=2;
 if(r.step===2)delete v.draft;
 if(r.lastError?.step>=2)v.lastError={...r.lastError,step:r.lastError.step+2};
 if(r.lastError?.step===2)v.lastError.why='Сравни ординаты точек C и D. Чтобы найти вторую координату вектора [[DC]], из ординаты C вычти ординату D.';
 return v;
}
function data(k){
 const d=read(k)||{};
 // Keep the work on the old base-plane exercise accessible, but separate
 // from the new side-face target. A read alone does not migrate any data.
 if(!room&&k==='c8'&&d.modes?.transfer&&!d.sideFace14){
  const {transfer,...rest}=d.modes;
  return {...d,sideFace14:true,oldBase14:transfer,modes:rest};
 }
 if(!room&&k==='v1'&&d.modes?.learn)return {...d,modes:{...d.modes,learn:upgradeOrdinateSteps(d.modes.learn)}};
 return d;
}
const state=(k,kind)=>data(k).modes?.[kind]||{};
function save(){
 if(!lesson)return;
 const prev=data(id);
 if(id==='v1'&&mode==='learn')record.ordinates=true;
 if(!room&&id==='c8')prev.sideFace14=true;
 if(lesson.pathIndex!=null){
  write(id,{...prev,paths:{...prev.paths,[lesson.pathIndex]:record}});
  write('pathLast',[id,lesson.pathIndex]);return;
 }
 const modes={...prev.modes,[mode]:record};
 write(id,{...prev,modes});
 write('last',[id,mode]);
}
function modeHelp(){
 if(!record.help){record.help=true;save();}
}
function esc(t){return String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const vectorToken=/\[\[([A-Za-z][₀-₉]?(?:[A-Za-z][₀-₉]?)?)\]\]/g;
const notation=t=>esc(t).replace(vectorToken,'<span class="vec" role="math" aria-label="вектор $1">$1</span>');
const plainMath=t=>t.replace(vectorToken,'→$1');
const rich=t=>notation(t).replace(/\n/g,'<br>').replace(/([аб]\))\s/g,'<b>$1</b> ').replace(/sqrt\((\d+)\)/g,'√$1').replace(/\*√/g,'√');
const link=(href,label,css='')=>`<a href="${esc(href)}" class="${css}">${notation(label)}</a>`;
const nav=(path,label,css='btn')=>link('#'+path,label,css);
const btn=(key,label,css='',extra='')=>`<button type="button" data-act="${key}" class="${css}" ${extra}>${notation(label)}</button>`;
const route=(x,k='learn')=>x.id+(k==='learn'?'':'/'+k);
const path=x=>route(x,group(x)==='bank'?'solo':'learn');
const today=()=>Date.now();
// Only the personal entry loads these views. Never add local evidence to a room snapshot.
const skills=!room&&window.MECoursePath&&window.MESpacePath?.create({items,data,read,nav,link,notation,rich,route,used});
const exam14=room?null:window.MEExam14?.create({main,items,bank,extra,read,write,state,nav,esc,rich,render,marks:(x,i)=>marks(x,i),sceneFrame,diagnoseSolo,used,route});
function status(x){
 const r=data(x.id), m=r.modes||{},p=group(x)==='bank'?m.solo:m.transfer;
 if(m.later?.done)return m.later.credit||m.later.prior?'Повторено самостоятельно':m.later.assisted?'Повторено с опорой':'Повторено';
 if(p?.done)return p.credit||p.prior?'Свой ответ ✓':p.assisted?'С опорой':p.repeat?'Повторено':'После исправления';
 if(!room&&Object.values(r.paths||{}).some(p=>p.done))return 'Разобрано другим способом';
 if(!room&&Object.keys(r.paths||{}).length)return 'Продолжить другой способ →';
 if(m.learn?.done)return group(x)==='bank'?'Разобрано':'Новая задача →';
 if(m.learn?.pending||m.learn?.choice!=null||m.learn?.started||m.learn?.step||p?.wrong||m.learn?.wrong||p?.note||m.learn?.note)return 'Продолжить →';
 return 'Открыть →';
}
const due=x=>{const m=data(x.id).modes;return m?.transfer?.done&&!m.later?.done&&today()>=m.transfer.done+3*86400000;};
function niceSource(x){
 return x.source?x.source.name:'Авторская задача';
}
function list(xs,hide=false){
 if(!xs.length)return '<div class="soft">По таким условиям пока нет задач. Попробуй сменить фильтр.</div>';
 return '<div class="list">'+xs.map(x=>{
  let g=group(x),i=tracks[g][0].indexOf(x)+1,s=status(x);
  return `<a class="item" href="#${path(x)}"><span class="seq">${String(i).padStart(2,'0')}</span>
   <span><b>${notation(x.title)}</b><small>${notation(g==='bank'?niceSource(x):x.goal)}</small>${g==='bank'&&!hide?'<em>'+x.tags.map(esc).join(' · ')+'</em>':''}</span>
   <span class="status ${s.includes('опорой')?'warm':''}">${s}</span></a>`;
 }).join('')+'</div>';
}
function bar(n,d){return `<div class="tinybar" aria-hidden="true"><span style="width:${100*n/d}%"></span></div>`;}
function paintNav(tab){
 $('#courseMenu')?.setAttribute('aria-expanded','false');
 document.querySelectorAll('header nav a').forEach(a=>{if(a.hash==='#'+tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 const meter=$('#meter'),repeat=all.some(due)||!!exam14?.pending().length;
 meter.textContent=room?'Записи занятия':repeat?'Пора повторить':'Мои результаты';
 if(!room){
  meter.dataset.label=repeat?'Повторить':'Итоги';
  meter.setAttribute('aria-label',meter.textContent);
 }
}
// Small illustrations of the three existing routes. The large figure below
// uses the lesson renderer, including its keyboard and room controls.
function trackIcon(key){
 const paths={
  vectors:'<path d="M10 53 32 14H86L64 53Z" fill="#c2eade" stroke-dasharray="4 4"/><path d="M10 53H64L86 14M57 49 64 53 57 57M79 18 86 14 86 22"/><path d="M10 53 86 14M75 13 86 14 81 23" stroke="#ba4c23" stroke-width="3"/>',
  coordinates:'<path d="M10 56 37 37H88M37 37V5M33 11 37 5 41 11M81 33 88 37 81 41M12 49 10 56 18 56"/><path d="M22 48H60V20H22Z" fill="#c2eade" stroke="none"/><path d="M37 9H75L60 20H22ZM22 48V20M22 48H60L75 37M60 20V48M75 9V37" stroke-dasharray="4 4"/><path d="M37 37 60 20" stroke="#ba4c23"/><circle cx="60" cy="20" r="4" fill="#ba4c23" stroke="none"/>',
  methods:'<path d="M7 44 41 32 88 44M41 32 45 4" stroke-dasharray="4 4"/><path d="M7 44 45 4 88 44 54 59ZM45 4 54 59"/><path d="M26 24 43 18 66.5 24 49.5 31.5Z" fill="#88d5be" stroke="none"/><path d="M26 24 43 18 66.5 24" stroke-dasharray="3 4"/><path d="M26 24 49.5 31.5 66.5 24" stroke="#ba4c23" stroke-width="3"/>'
 };
 return '<svg aria-hidden="true" class="track-icon" width="96" height="64" viewBox="0 0 96 64" fill="none" stroke="#096d63" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg>';
}
function menu(){
 const last=read('last'),x=items.get(last?.[0]);
 const resume=skills&&skills.resume();
 const cta=resume?nav(resume.href,resume.label+' →','btn primary'):x?nav(route(x,last[1]),'Продолжить занятие →','btn primary'):nav('v1','К первому уроку →','btn');
 main.innerHTML=`<div class="hero">
 <div class="intro"><p class="kicker">Профильный ЕГЭ · Задание №14</p>
 <h1>Школа стереометрии</h1>
 <p class="lead">Отложи от точки <b>D</b> вектор, равный ${rich("[[AB]]")}.</p>
 <p class="invitation" id="pick-end">Нажми на вершину, где окажется конец вектора.</p></div>
 <div class="home3d"><div class="model" id="model"></div>
 <div class="orbit"><span>Фигуру можно вращать</span>${btn('reset','Исходный вид','quiet')}</div></div>
 <div class="next-lesson"><div id="preview" role="status" aria-live="polite"></div>
 <div class="actions">${cta}${nav('bank','Задачи ЕГЭ','')}</div>
 ${x?`<p class="mini">${notation(resume?.title||x.title)}</p>`:''}</div></div>
 ${exam14?exam14.banner():''}
 <h2 class="section">Разделы курса</h2>
 <div class="tilegrid">${Object.entries(tracks).slice(0,3).map(([k,[xs,t,sub]])=>{
  const n=xs.filter(x=>state(x.id,'learn').done).length;
  return `<a class="track" href="#${k}"><div class="row">${trackIcon(k)}<span class="num">${xs.length} ${k==='methods'?'мастерских':'уроков'}</span></div>
   <h3>${t}</h3><p>${sub}</p>${n?bar(n,xs.length):''}<strong>${n?'Разобрано '+n+' из '+xs.length:'К занятиям'} →</strong></a>`;
 }).join('')}</div>
 <div class="card row bank-link"><div><h2>Задачи прошлых лет</h2><p>В банке ${bank.length} задача с доказательством и вычислением. В каждой можно сравнить два или три решения.</p></div><div class="actions">${nav('bank','Открыть банк','btn primary')+btn('random','Случайная задача')}</div></div>
 <p class="mini">${room?'В комнате ведётся отдельная общая запись.':'Черновики и результаты сохраняются в этом браузере.'} Развёрнутое доказательство проверяет учитель.</p>`;
 homePoint=k=>{
  homeSelection=k;
  const right=k==='C';
  plot.update({selected:right?[]:[k],mark:{arrows:right?[['D','C']]:[]}});
  const message=right?'<b>Верно!</b> '+rich("[[DC]] и [[AB]]")+' сонаправлены и равны по длине.':
   k==='D'?'Точка D уже отмечена. Это начало стрелки. Найди её конец.':
   k.includes('₁')?'Из D в '+k+' стрелка идёт вверх. Посмотри на '+rich("[[AB]]")+', меняется ли высота?':
   k==='B'?'DB — диагональ основания. Ищи ребро из D, параллельное AB.':
   'DA и AB — соседние рёбра прямоугольника. Сравни их направления.';
  const feedback=$('#preview');
  feedback.className=right?'good':'notice';
  feedback.innerHTML=message+(right&&x?' '+nav('v1','Найти координаты →',''):'');
  if(!x){
   const link=$('.next-lesson .btn');
   link.textContent=right?'Найти координаты →':'К первому уроку →';
   link.classList.toggle('primary',right);
  }
 };
 plot=MEScene.mount($('#model'),{...V[0].scene,axes:false},{interactive:true,origin:'D',onPoint:homePoint});
 $('#model svg').setAttribute('aria-describedby','pick-end');
}
function section(which){
 const [xs,t,s]=tracks[which];
 main.innerHTML=`<div class="crumb">${nav('home','← Весь курс','')}</div><p class="kicker">Стереометрия · №14</p><h1>${t}</h1><p class="lead">${s}</p><div id="sectionbody"></div>`;
 if(which==='bank'){bankBody();return;}
 const first=xs.find(x=>!state(x.id,'learn').done);
 $('#sectionbody').innerHTML=`<div class="actions">${nav((first||xs[0]).id,first?'К следующему уроку →':'Повторить с начала','btn primary')}${which==='vectors'?nav('lab','Лаборатория векторов')+nav('bank/vectors','ЕГЭ · Векторный метод'):which==='coordinates'?nav('bank/coordinates','ЕГЭ · Метод координат'):nav('bank','К экзаменационным задачам')}</div>${list(xs)}
 <h2 class="section">Когда освоишь тему</h2><div class="actions">${which==='vectors'?nav('coordinates','Метод координат →'):which==='coordinates'?nav('methods','Сравнить методы →'):nav('bank','Решать без подсказок →')}</div>`;
}
const bankRows=()=>bank.filter(x=>(!bankTag||x.tags.includes(bankTag))&&(!bankYear||niceSource(x).includes(bankYear))&&(!hideUsed||!used(x)));
function used(x){if(!room&&(read('seen14.'+x.id)||read('paper.'+x.id)?.started||Object.keys(data(x.id).paths||{}).length))return true;const m=data(x.id).modes||{};return Object.values(m).some(r=>r.pending||r.choice!=null||r.started||r.step||r.help||r.done||r.note||r.wrong||r.draft?.some(Boolean));}
function historyRoute(){window.history.replaceState(null,'','#bank');}
function bankBody(){
 const options=(label,values,cur)=>`<option value="">${label}</option>`+values.map(a=>`<option ${a===cur?'selected':''}>${esc(a)}</option>`).join('');
 $('#sectionbody').innerHTML=`${exam14?exam14.bankHead():''}<div class="actions bankrow">
 <select aria-label="Год экзамена" id="year">${options('Все годы',[...new Set(bank.map(x=>niceSource(x).match(/20\d\d/)?.[0]).filter(Boolean))].sort().reverse(),bankYear)}</select>
 <select aria-label="Тема задачи" id="tag">${options('Все темы',[...new Set(bank.flatMap(x=>x.tags))].sort(),bankTag)}</select>
 ${btn('random','Случайная задача','primary')+btn('fresh','Только новые','',`aria-pressed="${hideUsed}"`)}</div>
 <p class="mini">Найдено задач — ${bankRows().length}. Условия пересказаны по открытым публикациям экзаменационных вариантов. Источники указаны в карточках. Чертежи, вопросы и решения составлены для курса.</p>${list(bankRows(),!bankTag)}`;
}
function randomTask(xs){
 const fresh=xs.filter(x=>!used(x)),a=fresh.length?fresh:xs;
 if(a.length)location.hash=path(a[Math.floor(Math.random()*a.length)]);
 else {bankTag=bankYear='';hideUsed=false;bankBody();}
}


function sceneFrame(){
 return `<div class="diagram"><div class="model" id="model"></div><div class="model-tools">
 ${btn('top','Сверху')}
 <button type="button" data-act="reset" title="Исходный вид" aria-label="Исходный вид"><span>Исходный вид</span>
 <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4V10H9M3 10A9 9 0 1 1 5 18"/></svg></button>
 ${btn('minus','−','','aria-label="Уменьшить чертёж"')+btn('plus','+','','aria-label="Увеличить чертёж"')}</div></div>
 <p class="scenehelp">Поворачивай фигуру мышью, пальцем или клавишами со стрелками.</p>`;
}
const marks=(x,i)=>x.steps.slice(0,i).reduce((m,s)=>{
 if(s.mark)for(const [k,a] of Object.entries(s.mark))m[k]=k==='shade'?a:[...(m[k]||[]),...a];
 return m;
},{});
// Use final-step diagnostics for the independent attempt too. All names in
// these messages must be understandable without the intermediate construction.
const soloErrors={
 b2605:{'2048*sqrt(10)':'Проверь коэффициент в формуле объёма пирамиды.','1024*sqrt(10)/3':'Из угла наклона MK получается высота точки K над основанием. Как она связана с высотой S?'},
 b2502:{'sqrt(267)/2':'Проверь высоту равнобедренного сечения. Она делит основание пополам. Ещё одно деление на два возникает в формуле площади.'},
 b2503:{'5/11':'Это квадрат искомого косинуса. Выбери знак по величине угла между плоскостями.','sqrt(66)/11':'Похоже, ты нашёл синус. Какая сторона прилежит к углу между сечением и основанием?'},
 b2301:{'4*sqrt(6)':'Верхнее основание призмы отсекает часть большого треугольника. Проверь, все ли вершины твоего сечения лежат на рёбрах.'},
 b2303:{'8/3':'Проверь размерность. После теоремы косинусов или суммы квадратов координат получается квадрат длины.'},
 b2305:{'9*sqrt(19)':'Это площадь части сечения по одну сторону от MC. Что находится по другую сторону?','6*sqrt(19)':'Нашлась площадь треугольника MNC. Определи, на каком ещё ребре плоскость оставляет след.'},
 b2306:{'14':'Длина SO известна, но само SO вне сечения. Найди высоту трапеции через подобие.','24':'Площадь трапеции равна произведению полусуммы оснований на высоту. Где ты разделил на два?'},
 b1903:{'54':'Основание и высота дают объём соответствующей призмы. Какую долю занимает пирамида?'},
 b1908:{'4/sqrt(17)':'Проверь, какой катет прилежит к линейному углу. Полученное число равно синусу.'}
};
function diagnoseSolo(x,value){
 const known={...x.steps[x.steps.length-1].errors,...soloErrors[x.id],...x.final.errors};
 const hit=Object.entries(known).find(([v])=>MEMath.eq(v,value));
 if(hit)return hit[1];
 const v=MEMath.read(value),target=MEMath.read(x.final.a);
 if(/косинус/i.test(x.final.q)){
  if(v>1||v<0)return 'Для угла между прямыми или плоскостями здесь нужен косинус от 0 до 1. Проверь модуль и длины векторов.';
  if(MEMath.eq(value,target*target))return 'Похоже, получен квадрат косинуса. Как перейти от него к косинусу острого угла?';
  if(MEMath.eq(value,Math.sqrt(1-target*target)))return 'Получилось значение синуса. Покажи на чертеже нужный угол и отличи его от дополнительного до 90°.';
 }
 if(v<=0)return 'Проверь знак. Длины, площади, объёмы и отношения отрезков в этой задаче положительны.';
 if(MEMath.eq(value,target*target))return 'Твоё число совпадает с квадратом ответа. Проверь, что обозначает последняя вычисленная величина.';
 if(/объём/i.test(x.final.q)&&MEMath.eq(value,3*target))return 'Проверь, к какому телу относится формула площади основания, умноженной на высоту. Как изменится объём у пирамиды?';
 if(/площадь/i.test(x.final.q)&&MEMath.eq(value,2*target))return 'Получилось вдвое больше. Проверь коэффициент в формуле площади и количество частей сечения.';
 return x.soloHints?.check||x.final.hint||x.steps.at(-1).hint;
}
// The existing room snapshot carries the feedback heading. Rebuild the same
// highlights from the public problem on either screen without transmitting a model.
const cueTitles={proof:'Подсказка к а)',calculation:'Подсказка к б)'};
function soloCue(heading){
 if(mode!=='solo'||!lesson.soloHints||record.solution)return;
 const part=Object.keys(cueTitles).find(k=>cueTitles[k]===heading);
 const cue=lesson.soloHints[part];
 plot?.update({focus:cue?.focus||[]});
 const caption=$('#modelCue');
 if(!caption)return;
 caption.hidden=!cue;
 caption.innerHTML=cue?rich(cue.text)+btn('back-to-answer','К ответу ↓','quiet'):'';
}
function hintButtons(){
 if(record.solution)return '';
 if(mode==='solo'&&lesson.soloHints)
  return btn('proof-hint',cueTitles.proof,'quiet')+btn('hint',cueTitles.calculation,'quiet');
 return btn('hint','Подсказка','quiet');
}
function current(){
 return mode==='learn'?lesson.steps[viewStep]:mode==='solo'?lesson.final:lesson[mode];
}
function openLesson(x){
 const g=group(x),isBank=g==='bank',guided=mode==='learn',isExtra=extra.some(p=>p.id===x.id),xs=isExtra?extra:tracks[g][0];
 record=x.pathIndex!=null?data(x.id).paths?.[x.pathIndex]||{}:state(x.id,mode);viewStep=record.step||0;
 const t=guided||isBank?x:x[mode];
 let tabs=isBank?[['solo','Решаю сам'],['learn','Разбор по шагам']]:[['learn','По шагам'],['transfer','Новая задача'],['later','Повторение']];
 const caption=guided?x.title:mode==='solo'?x.title:mode==='transfer'?'Самостоятельная задача':'Повторение';
 const model=t.scene;
 const paths=!room&&window.MEPaths14?.[x.id];
 const primary=paths?x.methods.findIndex((_,i)=>!paths[i]):0;
 const picker=paths&&guided?`<div class="paths14"><strong>Решить по шагам</strong>${x.methods.map((m,i)=>{
  const path=i===primary?x.id:x.id+'/path'+i,active=(x.pathIndex??primary)===i;
  const done=i===primary?state(x.id,'learn').done:data(x.id).paths?.[i]?.done;
  return `<a href="#${path}" class="btn" ${active?'aria-current="page"':''}>${esc(m.title)}${done?' ✓':''}</a>`;
 }).join('')}</div>`:'';
 if(exam14&&isBank)tabs.push(['exam','Зачёт без модели']);
 const keys=tabs.map(([key,text])=>`<a class="btn" href="#${key==='exam'?'exam/'+x.id:route(x,key)}" ${key===mode?'aria-current="page"':''}>${text}</a>`).join('');
 main.innerHTML=`<div class="row crumb">${isExtra?nav('practice','← Практикум',''):nav(g,'← '+tracks[g][1],'')}${skills?skills.back(id,location.hash.split('/')[2]):''}<span class="muted">${isBank?'Задача':'Тема'} ${xs.findIndex(t=>t.id===x.id)+1} из ${xs.length}</span></div>
 <div class="lesson-head"><h1 class="lessonTitle">${notation(caption)}</h1><div class="tabs">${keys}</div></div>${picker}
 <div class="learn"><article class="card paper"><div class="row paper-head"><p class="kicker">${isBank?'ЕГЭ · Задание №14':'Условие'}</p>${btn('jump-task',guided?'К шагу ↓':'К ответу ↓','quiet jump')}</div>
 <p class="statement">${rich(t.problem)}</p>${model?sceneFrame():'<p class="soft">Построй чертёж на бумаге. Отметь известные длины и углы.</p>'}
 ${isBank?`<p class="source">${x.source&&!isExtra?link(x.source.url,x.source.name+' ↗'):esc(niceSource(x))}</p>`:''}
 </article><div class="card task" id="activity"></div></div>`;
 if(skills&&guided&&model)main.querySelector('.diagram').insertAdjacentHTML('afterend','<div id="cp-review"></div>');
 if(model)plot=MEScene.mount($('#model'),model,{onPoint:pickPoint});
 if(mode==='solo'&&x.soloHints&&model)
  $('.diagram').insertAdjacentHTML('afterend','<div id="modelCue" hidden></div>');
 if(exam14&&isBank){
  if(!read('seen14.'+x.id))write('seen14.'+x.id,Date.now());
  for(const name of ['paper.','again.']){
   const paper=read(name+x.id);
   if(paper?.started&&!paper.finished)write(name+x.id,{...paper,openHelp:true});
  }
 }
 if(isBank&&guided){record.started=true;save();}
 if(exam14&&['b2601','b2602'].includes(id)&&guided){
  $('.paper').insertAdjacentHTML('beforeend',nav('predict/'+id,'Изменить высоту и проверить прогноз →','lab14-link'));
 }
 paintQuestion();
}
function closeReplay(){
 const panel=$('#cp-review');
 if(panel)panel.replaceChildren();
}
function reviewDrawing(){
 if(!skills||!lesson||mode!=='learn'||!plot||!record.step)return;
 const panel=$('#cp-review');
 skills.replay(panel,{
  captions:lesson.steps.slice(0,record.step).map(s=>s.why),format:rich,
  draw:n=>plot.update({mark:marks(lesson,n),selected:[],...vectorView(n-1),interactive:false}),
  restore:()=>{syncPlot();$('#activity').scrollIntoView({block:'start'});$('#activity [data-act="review"]')?.focus({preventScroll:true});}
 });
 panel.scrollIntoView({block:'end'});
 panel.querySelector('[data-path="prev"]').focus({preventScroll:true});
}
function vectorView(i){
 const dc=id==='v1'&&mode==='learn'&&i>=2;
 const focus=dc?(i===2?['D']:i===3?['C']:['D','C']):[];
 const direction=dc?[i>=6?['C','D']:['D','C']]:null;
 return {focus,direction};
}
function syncPlot(){
 closeReplay();
 const allow=mode==='learn'&&current()?.type==='points'&&!ok;
 const sideFace=id==='c8'&&mode==='transfer'&&record.solution;
 plot?.update({mark:sideFace?{segments:[['A','D₁'],['D₁','C₁']],angles:[['A','D₁','C₁']],shade:['A','D','D₁','A₁']}:mode==='learn'?marks(lesson,viewStep+Number(ok)):mode==='solo'&&record.solution?marks(lesson,lesson.steps.length):{},interactive:!!allow,selected,...vectorView(viewStep)});
}
function shuffle(arr){
 const r=arr.slice();
 // Both participants see the same order even when the board changes hands.
 let seed=Array.from(id).reduce((a,c)=>a*31+c.charCodeAt(0),viewStep+5)>>>0;
 for(let j=r.length-1;j>0;j--){const k=room?((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%(j+1)):Math.floor(Math.random()*(j+1));[r[k],r[j]]=[r[j],r[k]];}
 return r;
}
function controls(q){
 if(q.options)return shuffle(q.options).map(v=>btn('option',v,'opt',`aria-pressed="false" data-index="${q.options.indexOf(v)}"`)).join('');
 if(q.type==='points'){
  const reveal=new Set(Object.values(marks(lesson,viewStep)).flat(2));
  const names=Object.keys(lesson.scene.points).filter(k=>!lesson.scene.hidden?.includes(k)||reveal.has(k));
  return `<p class="mini">Отметь на фигуре или здесь ${q.a.length===1?'одну точку':q.a.length+' точки'+(q.ordered?' по порядку':' в любом порядке')}. Повторное нажатие снимает выбор.</p>
   <div class="letters">${names.map((k,i)=>btn('point',k,'',`aria-pressed="false"`)).join('')}</div><div class="row"><b id="picked" aria-live="polite">Ничего не выбрано</b>${btn('erase','Очистить','quiet')}</div>`;
 }
 const simple=id==='v1'&&mode==='learn';
 const fields=q.type==='tuple'?q.labels||['x','y','z']:['Ответ'];
 const pad=simple?['−','+','(',')']:['−','/','√','(',')','²','·'];
 return `<div class="field">${fields.map((f,i)=>`<label>${notation(f)}<input type="text" name="n${i}" autocomplete="off" spellcheck="false" inputmode="decimal" maxlength="130" value="${esc(record.draft?.[i])}"></label>`).join('')}</div>
 <div class="keypad">${pad.map(k=>btn('symbol',k)).join('')}</div>
 ${simple?'':'<p class="mini">Можно ввести 0,5 или 1/2, √3 или sqrt(3).</p>'}`;
}
function clearOldCheck(){
 const f=$('#fb');
 // Leave open hints and reasoning visible while the student is working.
 if(f&&(f.querySelector('strong')?.textContent==='Проверь ещё раз'||!f.querySelector('strong'))){
  f.replaceChildren();f.className='fb';
 }
}
function pickPoint(k){
 if(mode!=='learn'||current()?.type!=='points'||ok)return;
 if(selected.includes(k))selected=selected.filter(v=>v!==k);
 else{if(selected.length>=current().a.length)selected.shift();selected.push(k);}
 if(skills){record.pending={step:viewStep,value:[...selected]};save();}
 clearOldCheck();showPicked();
 syncPlot();
}
function showPicked(){
 document.querySelectorAll('.letters button').forEach(b=>b.setAttribute('aria-pressed',String(selected.includes(b.textContent))));
 $('#picked').textContent=selected.join(current().ordered?' → ':' · ')||'Ничего не выбрано';
}
function proofBox(x){
 const confirm=x.proof&&['learn','solo'].includes(mode)&&(record.solution||mode==='learn'&&record.done);
 return `<details id="notes" ${(confirm||record.note)?'open':''}><summary>Записать обоснование</summary>
 <p class="mini">Что построено и почему это помогает? Какие условия теоремы выполнены?</p>
 <label>Моя запись<textarea id="note" maxlength="${room?1600:8000}" rows="5" placeholder="Начну с…">${esc(record.note)}</textarea></label>
 <div class="printtext" hidden>${esc(record.note)}</div>
 ${confirm?'<h3>Сверь своё решение</h3>'+x.proof.map((k,i)=>`<label class="checkrow"><input type="checkbox" data-proof="${i}" ${record.checks?.[i]?'checked':''}><span>${rich(k)}</span></label>`).join(''):''}
 <p class="mini">Проверяется численный ответ. Полноту доказательства оценивает учитель. ${room?'Запись видна участникам комнаты.':'Черновик хранится в этом браузере.'}</p></details>`;
}
function ways(x){
 if(mode==='transfer'||mode==='later')return `<div class="method"><h3>Разбор</h3><p>${rich(x[mode].solution)}</p></div>`;
 const chosen=skills&&mode==='learn'&&!window.MEPaths14?.[x.id]&&skills.solutions(x,record);
 if(chosen)return chosen;
 const preferred=x.pathIndex??(mode==='learn'&&window.MEPaths14?.[x.id]?x.methods.findIndex((_,i)=>!MEPaths14[x.id][i]):0);
 const methods=[x.methods[preferred],...x.methods.filter((_,i)=>i!==preferred)];
 return methods.map(m=>`<div class="method"><h3>${notation(m.title)}</h3><p>${rich(m.text)}</p></div>`).join('');
}
function theory(x){
 return `<details id="reference"><summary>Вспомнить правило</summary><p>${rich(x.theory)}</p><p class="formula">${rich(x.rule)}</p>
 ${(x.prep||[]).map(k=>items.get(k)?'<p>'+nav(k,items.get(k).title+' →','')+'</p>':'').join('')}</details>`;
}
function nextButtons(x){
 const g=group(x),xs=extra.some(p=>p.id===x.id)?extra:tracks[g][0],next=xs[xs.findIndex(t=>t.id===x.id)+1];
 if(skills){
  const solo=mode==='learn'&&g!=='bank'?nav(route(x,'transfer'),'Решить самому →','btn primary'):'';
  const later=mode==='transfer'&&!state(id,'later').done?'<p class="mini">Вернись через 3 дня для повторения.</p>':'';
  const exam=g==='bank'&&exam14?nav('exam/'+id,'Записать оба пункта →','btn primary')+(id==='b2601'?nav('exam/b2602','Проверить себя на другой пирамиде'):id==='x01'?nav('exam/x02','Изменить положение точек'):''):'';
  return solo+later+exam+skills.follow(x)+(exam14?nav('route','К маршруту №14','cp-back'):'');
 }
 const n=next?nav(path(next),g==='bank'?'Следующая задача →':'Следующая тема →',mode==='learn'&&g!=='bank'?'btn':'btn primary'):nav(g==='vectors'?'coordinates':g==='coordinates'?'methods':g==='methods'?'bank':'progress',g==='bank'?'Мои результаты →':'Следующий раздел →','btn primary');
 const needed=bank.filter(p=>p.prep?.includes(x.id));
 const pool=needed.length?needed:bank.filter(p=>p.tags.includes(g==='vectors'?'Векторы':'Координаты'));
 const rec=g==='bank'?null:pool.find(p=>!used(p))||pool[0];
 return `<div class="actions">${mode==='learn'&&g!=='bank'?nav(route(x,'transfer'),'Решить самому →','btn primary'):''}${n}</div>
 ${mode==='transfer'&&!state(id,'later').done?'<p class="mini">Вернись через 3 дня. Задача для повторения уже доступна.</p>':''}
 ${rec?`<div class="soft"><b>Применить на ЕГЭ</b><br>${nav(path(rec),rec.title+' →','')}</div>`:''}`;
}
function replayButton(){
 return skills&&mode==='learn'&&plot&&record.step?btn('review','Повторить на чертеже','cp-watch'):'';
}
function history(x){
 if(mode!=='learn'||!viewStep)return '';
 return `<details><summary>Уже доказано и вычислено · ${viewStep}</summary><ol>${x.steps.slice(0,viewStep).map(s=>'<li>'+rich(s.why)+'</li>').join('')}</ol></details>`;
}
function ordinateGuide(){
 if(id!=='v1'||mode!=='learn'||viewStep<2||viewStep>6)return '';
 if(viewStep===2)return '<div class="ord"><b>Ордината</b> — вторая координата точки. На чертеже выделена точка D на оси y.</div>';
 if(viewStep===3)return '<div class="ord">У точки D ордината равна <b>3</b>. Ребро DC параллельно оси x.</div>';
 const reverse=viewStep===6;
 const point=k=>`<span>${k}(${k==='C'?5:0}; <b>3</b>; 0)</span>`;
 const [start,end]=reverse?['C','D']:['D','C'];
 const formula=viewStep===4?'Вычти из ординаты C ординату D.':reverse?'Из координат D вычти координаты C.':'Из координат C вычти координаты D.';
 return `<div class="ord"><div class="ord-pair"><div><small>Начало</small>${point(start)}</div><div><small>Конец</small>${point(end)}</div></div>${formula}</div>`;
}
function paintQuestion(){
 const x=lesson, guided=mode==='learn',q=current(),steps=x.steps.length;
 selected=[];answer='';ok=false;activeField=null;helpOpen=false;
 if($('#modelCue'))$('#modelCue').hidden=true;
 let html='';
 if(record.done){
  const title=guided?'Разбор завершён':record.credit?'Ответ получен самостоятельно':record.assisted?'Ответ найден с опорой':record.repeat?'Ответ верен при повторении':'Ответ исправлен после попытки';
  html=`<div class="good"><h2>${title}</h2><p>${guided?'Восстанови решение на бумаге и сравни его с разбором.':'Численный ответ верен. Проверь, что каждое построение обосновано.'}</p></div>
  ${replayButton()}${nextButtons(x)}${proofBox(x)}${history(x)}${ways(x)}<div class="actions">${btn('retry','Пройти ещё раз','sm')+nav('progress','Мои результаты','sm btn')}</div>`;
 }else{
  const top=guided?`<p class="kicker">Шаг ${viewStep+1} из ${steps}</p>${bar(viewStep,steps)}`:`<p class="kicker">${mode==='solo'?'Тренировка · численный ответ б)':'Самостоятельная работа'}</p>`;
  const heading=q.q||(q.type==='tuple'?'Введи компоненты ответа':'Запиши численный ответ');
  html=`${skills&&guided&&group(x)==='methods'&&x.pathIndex==null&&!viewStep?'<div id="cp-choice"></div>':''}<div class="step-head">${top}${btn('jump-model','К условию ↑','quiet jump')}</div>${replayButton()}<h2 id="question">${rich(heading)}</h2>${ordinateGuide()}
  ${mode==='solo'?'<p class="mini">Здесь проверяется только число. Чтобы записать и сверить оба пункта, выбери зачёт без модели.'+(['b2405','b1905','b1908'].includes(id)?' В тетради укажи сам угол.':'')+'</p>':''}
  <form id="step" aria-labelledby="question"><div id="inputs">${controls(q)}</div>
  <div id="fb" role="status" aria-live="polite" class="fb"></div><div class="actions" id="submit">
  <button class="primary" type="submit">Проверить${guided?' шаг':''}</button>
  ${hintButtons()}</div></form>
  ${record.solution?ways(x):''}
  ${history(x)}${proofBox(x)}
  ${guided?theory(x):''}
  ${!guided&&!record.solution?'<div class="actions">'+btn('solution','Показать разбор','quiet')+'</div>':''}
  ${!guided?'<p class="mini" id="with-help" '+(record.help?'':'hidden')+'>Эта попытка отмечена «с опорой».</p>':''}`;
 }
 $('#activity').innerHTML=html;
 if(skills&&$('#cp-choice')){
  skills.method($('#cp-choice'),x,record,save,focus=>{
   closeReplay();
   plot?.update({focus});
  },syncPlot,modeHelp);
 }
 if(skills&&guided&&!record.done){
  const pending=record.pending;
  if(pending?.step===viewStep){
   if(q.options?.includes(pending.value)){
    answer=pending.value;
    $('#inputs .opt[data-index="'+q.options.indexOf(answer)+'"]')?.setAttribute('aria-pressed','true');
   }else if(q.type==='points'&&Array.isArray(pending.value)){
    const names=[...document.querySelectorAll('.letters button')].map(b=>b.textContent);
    selected=pending.value.filter(k=>names.includes(k)).slice(0,q.a.length);
    showPicked();
   }
  }
 }

 const ref=$('#reference');if(ref)ref.addEventListener('toggle',()=>{if(ref.isConnected&&ref.open)modeHelp();});
 syncPlot();
}
function feedback(content,kind=''){
 const f=$('#fb');f.className='fb '+kind;f.innerHTML=content;
 soloCue(f.querySelector('strong')?.textContent);
 if(f.getBoundingClientRect().bottom>innerHeight-100)f.scrollIntoView({block:'center'});
}
function askHint(part='calculation'){
 if(skills)syncPlot();
 const q=current();modeHelp();
 if($('#with-help'))$('#with-help').hidden=false;
 if(mode==='solo'&&lesson.soloHints){
  helpOpen=true;
  feedback('<strong>'+cueTitles[part]+'</strong>'+rich(lesson.soloHints[part].text),'neutral');
  if(matchMedia('(max-width:900px)').matches)$('#model')?.scrollIntoView({block:'start'});
  return;
 }
 if(!helpOpen){
  feedback('<strong>Подсказка</strong>'+rich(q.hint||lesson.steps[0].hint),'neutral');
  helpOpen=true;const b=$('[data-act="hint"]');b.textContent=mode==='learn'?'Объяснить шаг':'Открыть решение';
 }else if(mode==='learn'){
  accept(true);
 }else{record.solution=true;save();paintQuestion();}
}
function accept(shown=false){
 if(mode==='learn'){
  const q=current();ok=true;
  record.step=viewStep+1;
  if(shown){record.shown=(record.shown||0)+1;record.help=true;}
  if(record.step===lesson.steps.length)record.done=today();
  delete record.draft;delete record.pending;save();syncPlot();
  $('#cp-choice')?.remove();
  $('#activity > .cp-watch')?.remove();
  $('#inputs').hidden=true;
  $('#submit').innerHTML=btn('next',record.done?'Собрать решение →':'Дальше →','primary')+replayButton();
  feedback('<strong>'+(shown?'Разбираем шаг': 'Верно')+'</strong>'+rich(q.why),shown?'neutral':'ok');
  $('#submit button').focus({preventScroll:true});
 }else{
  const assisted=!!record.help||(mode==='solo'&&((!room&&(Object.keys(data(id).paths||{}).length||!!(read('paper.'+id)?.started||read('predict14.'+id))))||state(id,'learn').started||state(id,'learn').done||state(id,'learn').step>0));
  record.assisted=assisted;record.credit=!assisted&&!record.wrong&&!record.repeat;
  record.done=today();record.solution=true;save();paintQuestion();revealTask();
 }
}
function check(){
 if(ok||!lesson||record.done)return;
 if(skills)syncPlot();
 const q=current();
 let valid=false,wrong='',value;
 if(q.options){
  if(!answer)return feedback('Выбери один из вариантов.','neutral');
  valid=answer===q.a;wrong=q.errors?.[answer];value=answer;
 }else if(q.type==='points'){
  if(selected.length!==q.a.length)return feedback('Нужно отметить ещё точек — '+(q.a.length-selected.length)+'.','neutral');
  valid=[q.a,...q.also||[]].some(a=>q.ordered?a.every((v,i)=>selected[i]===v):a.every(v=>selected.includes(v)));
  value=selected.join(' ');wrong=q.errors?.[value];
  if(!wrong&&q.ordered&&q.a.every(k=>selected.includes(k)))wrong='Нужные точки найдены. Проверь порядок, в котором ты их отметил.';
  if(!wrong&&q.a.length>1&&q.a.some(k=>selected.includes(k)))wrong='Часть точек выбрана верно. Проверь остальные по условию.';
 }else{
  const fields=[...document.querySelectorAll('#step input')],vals=fields.map(f=>f.value.trim()),expected=q.type==='tuple'?q.a:[q.a];
  const bad=vals.findIndex(v=>!Number.isFinite(MEMath.read(v)));
  if(bad>=0){fields[bad].focus();return feedback('Введи число, дробь или выражение с корнем. Проверь скобки и знак деления.','neutral');}
  const flags=vals.map((v,i)=>MEMath.eq(v,expected[i]));valid=flags.every(Boolean);value=vals.join(' ');
  fields.forEach((f,i)=>f.classList.toggle('bad',!flags[i]));
  wrong=q.errors?.[value]||q.errors?.[vals.join(',')];
  if(!wrong&&!valid&&q.type==='tuple'&&id==='v1'&&mode==='learn'&&MEMath.eq(vals[1],3))wrong='Посмотри на вторую координату. Ординаты обоих концов равны 3. Чему равна их разность?';
  if(!wrong&&q.type==='tuple'){
   if(vals.every((v,i)=>MEMath.eq(v,-MEMath.read(expected[i]))))wrong='Все знаки противоположны. Проверь порядок вычитания или направление осей.';
   else wrong='Проверь '+(q.labels?'коэффициенты':'координаты')+' '+flags.map((f,i)=>f?'':String(i+1)).filter(Boolean).join(', ')+'. '+q.hint;
  }
  if(!wrong)wrong=Object.entries(q.errors||{}).find(([k])=>MEMath.eq(k,value))?.[1];
  if(!wrong&&!valid&&mode==='solo')wrong=diagnoseSolo(lesson,value);
  if(!wrong&&MEMath.eq(value,-MEMath.read(q.a)))wrong='Проверь знак. Посмотри, требуется ли длина, проекция или направленная величина.';
 }
 if(valid)return accept();
 const last=record.lastError;
 if(!room&&last?.step===viewStep&&(last.value===value||(!q.options&&q.type!=='points'&&MEMath.eq(last.value,value)))){
  const next=mode==='solo'?lesson.soloHints?.calculation?.text:q.retry||q.hint;
  const fallback=mode==='learn'?'Назови, что уже известно, и открой «Подсказка». Если понадобится, затем нажми «Объяснить шаг».':'Открой разбор и найди первое расхождение со своей записью.';
  wrong='Разберём иначе. '+(next&&last.why!==next?next:fallback);
  if(id==='b2601'&&mode==='learn'&&viewStep===3&&lesson.pathIndex==null&&MEMath.eq(value,18))wrong='Сравни треугольники AMP и ASO. Во сколько раз AM короче AS? Примени тот же коэффициент к высоте 18.';
 }
 record.wrong=(record.wrong||0)+1;record.lastError={step:viewStep,value,why:wrong||q.hint||lesson.steps[0].hint};save();
 feedback('<strong>Проверь ещё раз</strong>'+rich(record.lastError.why));
}
function revealTask(){
 const a=$('#activity');if(a.getBoundingClientRect().top<0||a.getBoundingClientRect().top>innerHeight*.52)a.scrollIntoView({block:'start'});
}


function progress(){
 const rows=all.filter(x=>Object.values(data(x.id).modes||{}).some(r=>r.pending||r.choice!=null||r.note||r.done||r.wrong||r.help||r.started||r.step||r.draft?.some(Boolean)));
 const variants=room?[]:all.flatMap(x=>Object.entries(data(x.id).paths||{}).filter(([i])=>window.MEPaths14?.[x.id]?.[i]).map(([i,v])=>({x,i,v})));
 const n=rows.filter(x=>state(x.id,'learn').done).length+variants.filter(({v})=>v.done).length;
 const credit=rows.reduce((k,x)=>k+Object.values(data(x.id).modes).filter(r=>r.credit||r.prior).length,0);
 const left=all.filter(due);
 main.innerHTML=`<p class="crumb">${nav('home','← К началу','')}</p><h1>Мои результаты</h1>
 <p>${room?'Здесь видны недавние ответы только этого занятия. Скачайте общую запись перед завершением.':'Прогресс хранится на этом устройстве.'} «Свой ответ» означает верный численный результат с первой попытки без разбора. Письменное доказательство проверь с учителем.</p>
 ${exam14?exam14.progress():''}
 ${variants.length?`<section class="r14-log"><h2>Другие способы решения</h2>${variants.map(({x,i,v})=>`<div>${nav(x.id+'/path'+i,x.title+' · '+x.methods[i].title,'')}<span>${v.step||0} из ${MEPaths14[x.id][i].steps.length} шагов</span></div>`).join('')}<button data-act="export">Скачать записи</button></section>`:''}
 <div class="stats"><div class="card"><b>${n}</b>Разборы</div><div class="card"><b>${credit}</b>Свои ответы</div><div class="card"><b>${left.length+(exam14?.pending().length||0)}</b>К повторению</div></div>
 ${left.length?'<h2>Пора повторить</h2><div class="actions">'+left.map(x=>nav(x.id+'/later',x.title)).join('')+'</div>':''}
 ${rows.length?'<div class="actions">'+btn('export','Скачать записи и результаты','primary')+btn('print','Распечатать')+'</div><h2 class="section">Занятия</h2>':variants.length||exam14?.progress()?'':'<div class="actions">'+nav('v1','Первая задача →','btn primary')+'</div>'}
 ${rows.map(x=>`<article class="card" style="margin-bottom:12px"><div class="row"><h3>${notation(x.title)}</h3><span class="status">${status(x)}</span></div>${Object.entries(data(x.id).modes).map(([k,v])=>`<p>${nav(route(x,k),modeName(k),'')} · ${summary(v,k,x)}</p>${v.lastError?`<p class="mini">Что повторить · ${rich(v.lastError.why)}</p>`:''}${v.note?`<p class="formula">${rich(v.note)}</p>`:''}`).join('')}</article>`).join('')}`;
}
function modeName(k){return {learn:'По шагам',solo:'Решаю сам',transfer:'Новая задача',later:'Повторение'}[k];}
function summary(v,k,x){
 let s=k==='learn'?(v.step||0)+' из '+x.steps.length+' шагов':v.credit?'Свой ответ':v.done?(v.assisted?'С опорой':v.repeat?'Повторная попытка':'После исправления'):'В работе';
 return s+(v.prior?' · первый ответ самостоятельный':'')+(v.help?' · открыта помощь':'')+(v.wrong?' · ошибок '+v.wrong:'');
}
function download(){
 const lines=['MathExam · Стереометрия №14',new Date().toLocaleDateString('ru-RU'),'Оценку доказательства даёт преподаватель.'];
 for(const x of all){
  const m=data(x.id).modes;if(!m)continue;
  lines.push('',plainMath(x.title));
  for(const [k,v] of Object.entries(m)){
   lines.push(modeName(k)+' · '+summary(v,k,x),plainMath(x[k]?.problem||x.problem));
   if(v.draft?.length)lines.push('Введено '+v.draft.join('  '));
   if(v.note)lines.push(v.note);
   if(v.lastError)lines.push('Повторить. '+plainMath(v.lastError.why));
   if(v.checks)lines.push('Самопроверка. '+plainMath(x.proof.filter((_,i)=>v.checks[i]).join(' ')));
  }
 }
 if(exam14)lines.push(...exam14.report());
 if(!room&&data('c8').oldBase14)lines.push('Архив · прежняя задача на угол с основанием',data('c8').oldBase14.note||'',...(data('c8').oldBase14.draft||[]));
 if(!room)for(const x of all)for(const [i,r] of Object.entries(data(x.id).paths||{})){
  lines.push(x.title+' · '+x.methods[i].title,'Пройдено шагов '+(r.step||0),r.note||'');
 }
 const url=URL.createObjectURL(new Blob(['\ufeff',lines.join('\n')],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='MathExam_14_moi_resheniya.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function render(){
 plot?.destroy();plot=null;lesson=null;record=null;homePoint=null;homeSelection='';
 viewStep=0;selected=[];answer='';helpOpen=false;ok=false;mode='';
 const launch=$('#boardLink');
 if(launch)launch.hidden=false;
 if(launch)launch.href='/trainers/trainer-board.html?trainer='+encodeURIComponent('/trainers/ege-profile-space-methods.html'+boardRoute());
 const [k,m]=(location.hash.slice(1)||'home').split('/');
 id=k;const x=items.get(k),g=x?group(x):k;
 document.body.classList.toggle('writing14',!!exam14&&exam14.handles(k,m));
 paintNav(g==='lab'?'vectors':g);
 if(exam14&&exam14.handles(k,m)){
  if(launch)launch.hidden=true;
  plot=exam14.show(k,m);
 }else if(skills&&k==='skills'){
  skills.show(main,m);
  if(launch)launch.hidden=true;
 }else if(x){
  lesson=x;
  mode=g==='bank'?(m==='solo'?'solo':'learn'):['later','transfer'].includes(m)?m:'learn';
  const i=/^path[0-9]$/.test(m)?+m.slice(4):null,alt=!room&&window.MEPaths14?.[x.id]?.[i];
  if(alt){
   mode='learn';
   const scene={...x.scene,...alt.scene,points:{...x.scene.points,...alt.scene?.points}};
   lesson={...x,scene,steps:alt.steps,pathIndex:i};
   if(launch)launch.hidden=true;
  }else if(launch&&extra.includes(x))launch.hidden=true;
  openLesson(lesson);
 }else if(Object.hasOwn(tracks,k)){
  if(k==='bank'&&(m==='vectors'||m==='coordinates')){bankTag=m==='vectors'?'Векторы':'Координаты';bankYear='';hideUsed=false;}
  section(k);
 }
 else if(k==='lab'){
  plot=MEVectorLab.mount(main,notation);
 }else if(k==='progress')progress();else menu();
 if(room)room.adapt(main);
 if(exam14&&k!=='route'&&k!=='home'&&k!=='predict'&&!exam14.handles(k,m)){
  main.insertAdjacentHTML('beforeend','<div class="actions to14">'+nav('route','← Мой маршрут №14')+nav('practice','Авторский практикум')+'</div>');
 }
 if(!online)document.querySelectorAll('a[href^="/"]').forEach(a=>a.href='https://mathexam.space'+a.getAttribute('href'));
 window.scrollTo(0,0);
 document.title=(main.querySelector('h1')?.textContent||'Стереометрия')+' · №14 · MathExam';
}
function keepDraft(){
 record.draft=[...document.querySelectorAll('#step input')].map(f=>f.value);save();
}
function chooseSymbol(s){
 const el=activeField&&activeField.isConnected?activeField:$('#step input');if(!el)return;
 const i=el.selectionStart,j=el.selectionEnd;if(el.value.length>126)return;
 el.setRangeText(s==='√'?'√()':s,i,j,'end');
 el.focus();if(s==='√')el.setSelectionRange(i+2,i+2);
 el.dispatchEvent(new Event('input',{bubbles:true}));
}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip')){e.preventDefault();main.focus();return;}
 const b=e.target.closest('button[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='sections'){b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')!=='true'));return;}
 if(a==='print'){window.print();return;}
 if(a==='export'){download();return;}
 if(a==='fresh'){hideUsed=!hideUsed;bankBody();return;}
 if(a==='random'){randomTask(id==='bank'?bankRows():bank);return;}
 if(a==='reset'||a==='top'){plot?.[a]();return;}
 if(a==='plus'||a==='minus'){plot?.zoom(a==='plus'?1.15:1/1.15);return;}
 if(!lesson)return;
 switch(a){
  case 'review':reviewDrawing();break;
  case 'point':pickPoint(b.textContent);break;
  case 'erase':if(selected.length){selected=[selected[0]];pickPoint(selected[0]);}break;
  case 'option':answer=current().options[Number(b.dataset.index)];if(skills){record.pending={step:viewStep,value:answer};save();}document.querySelectorAll('.opt').forEach(el=>el.setAttribute('aria-pressed',String(b===el)));$('#fb').innerHTML='';break;
  case 'symbol':chooseSymbol(b.textContent);break;
  case 'proof-hint':askHint('proof');break;
  case 'hint':askHint();break;
  case 'jump-task':case 'jump-model':{
    const target=$(a==='jump-task'?'#activity':'.paper');
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
    break;
  }
  case 'back-to-answer':revealTask();$('#step input')?.focus({preventScroll:true});break;
  case 'solution':modeHelp();record.solution=true;save();paintQuestion();$('#activity .method')?.scrollIntoView({block:'center'});break;
  case 'next':viewStep=record.step;paintQuestion();revealTask();break;
  case 'retry':{
    record={repeat:true,note:record.note||'',started:true,help:record.help,prior:record.credit||record.prior||false};
    viewStep=0;save();paintQuestion();revealTask();break;
  }
 }
});
document.addEventListener('submit',e=>{if(e.target.id==='step'){e.preventDefault();check();}});
document.addEventListener('focusin',e=>{if(e.target.matches('#step input'))activeField=e.target;});
document.addEventListener('input',e=>{
 if(!lesson)return;
 if(e.target.matches('#step input')){e.target.classList.remove('bad');clearOldCheck();keepDraft();}
 if(e.target.id==='note'){record.note=e.target.value;$('.printtext').textContent=record.note;save();}
});
document.addEventListener('change',e=>{
 if(e.target.id==='year'){bankYear=e.target.value;bankBody();}
 if(e.target.id==='tag'){bankTag=e.target.value;if(location.hash.startsWith('#bank/'))historyRoute();bankBody();}
 if(e.target.hasAttribute('data-proof')){(record.checks||=(room?[]:{}))[e.target.dataset.proof]=e.target.checked;save();}
});
// Send only the public lesson address when opening a new board. No student
// notes, local scores, query parameters or room credentials travel in the link.
const boardRoutes=new Set(['','#home','#lab','#progress','#bank/vectors','#bank/coordinates',...Object.keys(tracks).map(k=>'#'+k)]);
for(const x of all.filter(t=>!extra.includes(t)))for(const k of (group(x)==='bank'?['learn','solo']:['learn','transfer','later']))boardRoutes.add('#'+route(x,k));
const boardRoute=()=>{
 const hash=location.hash;
 if(boardRoutes.has(hash))return hash;
 const [target,kind]=hash.split('/');
 return skills&&kind==='learn'&&items.has(target.slice(1))?target:'#home';
};
if(online&&!room&&parent===window){
 const a=document.createElement('a');a.id='boardLink';a.textContent='Открыть на доске';
 a.title='Откроется текущая задача. Личные ответы останутся здесь.';
 $('#meter').before(a);
}
if(!room){
 const nav=$('header nav');
 nav.id='sectionList';
 nav.insertAdjacentHTML('afterbegin',btn('sections','Разделы','','id="courseMenu" aria-expanded="false" aria-controls="sectionList"'));
 nav.addEventListener('click',()=>$('#courseMenu').setAttribute('aria-expanded','false'));
}
if(room&&!boardRoutes.has(location.hash))window.history.replaceState(null,'','#home');
window.addEventListener('hashchange',render);
render();

if(room){
 // Only the board entry loads the room adapter. This map never reads or
 // writes the standalone course's localStorage, even in the teacher's tab.
 const boxes=()=>[$('#notes'),$('#reference'),$('#activity details:not([id])')];
 function snapshot(){
  const f=$('#fb'),head=f?.querySelector('strong')?.textContent||'';
  const body=f?[...f.childNodes].map(n=>n.nodeName==='STRONG'?'':n.nodeName==='BR'?'\n':n.classList?.contains('vec')?'[['+n.textContent+']]':n.textContent).join(''):'';
  const index=lesson?current()?.options?.indexOf(answer)??-1:-1;
  return {
   route:boardRoute(),records:[...cache.entries()],stage:viewStep,passed:ok,
   chosen:selected.slice(),choice:index,hint:helpOpen,home:homeSelection,
   filters:[bankTag,bankYear,hideUsed],open:boxes().map(b=>!!b?.open),
   result:f?.textContent?[head,body,f.classList.contains('ok')?'ok':f.classList.contains('neutral')?'neutral':'']:null,
   bad:[...document.querySelectorAll('#step input')].map(el=>el.classList.contains('bad')),
   view:plot?.getState()||null
  };
 }
 function restore(s,viewOnly){
  if(!viewOnly){
   cache.clear();
   for(const [key,val] of s.records)cache.set(key,val);
   if(location.hash!==s.route)window.history.replaceState(null,'',s.route||location.pathname+location.search);
   [bankTag,bankYear,hideUsed]=s.filters;
   render();
   if(id==='home'&&s.home)homePoint(s.home);
   if(lesson){
    // A passed step remains visible until the controller asks for the next.
    if(s.passed){
     const complete=record;record={...complete,done:0,step:s.stage};viewStep=s.stage;
     paintQuestion();record=complete;
    }
    if(s.choice>=0){
     answer=current().options[s.choice];
     document.querySelectorAll('.opt').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.index)===s.choice)));
    }
    if(s.chosen.length)for(const pt of s.chosen)pickPoint(pt);
    if(s.passed){
     ok=true;$('#inputs').hidden=true;
     $('#submit').innerHTML=btn('next',record.done?'Собрать решение →':'Дальше →','primary');
     syncPlot();
    }
    helpOpen=s.hint;
    if(helpOpen&&!(mode==='solo'&&lesson.soloHints)&&$('[data-act=hint]'))$('[data-act=hint]').textContent=mode==='learn'?'Объяснить шаг':'Открыть решение';
    if(s.result&&$('#fb')){
     const [head,body,style]=s.result,f=$('#fb');f.className='fb '+style;
     if(head){const strong=document.createElement('strong');strong.textContent=head;f.append(strong);}
     f.insertAdjacentHTML('beforeend',rich(body));
     soloCue(head);
    }
    document.querySelectorAll('#step input').forEach((el,i)=>el.classList.toggle('bad',s.bad[i]===true));
    boxes().forEach((el,i)=>{if(el)el.open=s.open[i];});
   }
  }
  if(s.view)plot?.setState(s.view);
 }
 room.install({items,bank,routes:boardRoutes,snapshot,restore,upgradeOrdinateSteps});
}
if (!room && window.self === window.top && /^https?:$/.test(location.protocol) && location.pathname.startsWith('/ege-profil/space-methods/')) {
 const practice = document.createElement('script');
 practice.src = '/ege-profil/rehearsal/entry.js';
 document.head.append(practice);
}
})();
