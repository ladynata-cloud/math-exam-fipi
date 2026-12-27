/* MathExam. No network calls, student data stays on this device. */
(function(){
'use strict';
const {topics,diagnostics,resources,papers,get}=School15;
const main=document.querySelector('main'), $=id=>document.getElementById(id);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='mathExam.school15.2027.v1', day=86400000;
const kinds=n=>topics[n-1].slice(2);
const modes=topics.flatMap((t,j)=>t.slice(2).map((kind,m)=>({kind,n:j+1,m})));
const find=k=>modes.find(t=>t.kind===k);
const titles=['Произведение','Квадрат','Сокращение','Степени','Логарифм','Основание','Знак произведения','Вложенный логарифм','Сумма дробей','Общий нуль','Монотонность','Оценка','Модуль','Корень','Лишняя точка','Пропавшая точка','Скрытое ограничение'];
const title=k=>titles[modes.indexOf(find(k))];
const num=n=>String(n).padStart(2,'0');
const url=(n,m=0,i=0)=>n===12?'#exam':n===1?'#1':`#${n}/${m+1}/${i+1}`;
const tag=(s,warm=false)=>`<span class="tag${warm?' help':''}">${s}</span>`;
const link=(href,s,strong=false,current=false)=>`<a class="btn${strong?' primary':''}" href="${esc(href)}" ${current?'aria-current="page"':''}>${s}</a>`;
const button=(act,s,strong=false)=>`<button type="button" data-do="${act}" class="${strong?'primary':''}">${s}</button>`;
const row=s=>`<div class="actions">${s}</div>`;
const card=s=>`<section class="card">${s}</section>`;
const info=(s,cl='')=>`<div class="reply ${cl}" role="status">${s}</div>`;
const textHtml=s=>{const el=document.createElement('div');el.innerHTML=s.replace(/<sup>/g,'^(').replace(/<\/sup>/g,')').replace(/<sub>/g,'_(').replace(/<\/sub>/g,')').replace(/<\/span><span>/g,')/(').replace(/<span class="frac">/g,'((').replace(/<\/span><\/span>/g,'))');return el.textContent;};
const date=n=>new Date(n).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
const empty=()=>({rows:{},last:'',papers:{}});
const blank=()=>({step:0,draft:'',first:'',proof:'',history:[],attempts:[],help:0,hints:0,done:false,view:false,skipped:false});
let state=empty(),locked=false,context;
function warn(s){$('alert').hidden=false;$('alert').textContent=s+' Скачай отчёт до закрытия страницы.';}
try{
 const raw=localStorage.getItem(KEY);
 if(raw){
  const d=JSON.parse(raw);
  if(!d||!d.rows||typeof d.rows!=='object'||Array.isArray(d.rows)||!d.papers||typeof d.papers!=='object'||typeof d.last!=='string')throw Error();
  for(const [id,r] of Object.entries(d.rows)){
   if(!/^(?:d[0-5]|p[0-5]|audit[23][0-5]|[a-z]+\d{1,2})$/.test(id)||!r||!Array.isArray(r.attempts)||!Array.isArray(r.history)||
    !Number.isInteger(r.step)||r.step<0||r.step>10||!['draft','proof','first'].every(k=>typeof r[k]==='string')||
    ![r.help,r.hints].every(x=>Number.isSafeInteger(x)&&x>=0)||!r.attempts.every(a=>a&&typeof a.value==='string')||!r.history.every(h=>h&&typeof h.value==='string'))throw Error();
  }
  state=d;
 }
}catch{locked=true;warn('Не удалось прочитать сохранение. Сейчас работа хранится только до закрытия вкладки.');}
// Preserve work in other tabs. If the same problem was submitted elsewhere,
 // never overwrite that submission with an older draft.
let previous=JSON.stringify(state);
function save(){
 if(locked)return;
 try{
  const stored=localStorage.getItem(KEY);
  if(stored&&stored!==previous){
   const before=JSON.parse(previous),other=JSON.parse(stored);
   for(const [id,r] of Object.entries(other.rows)){
    if(JSON.stringify(r)===JSON.stringify(before.rows[id]))continue;
    if(state.rows[id]===context?.r&&state.rows[id]){
     locked=true;warn('Эта задача открыта и изменена в другой вкладке. Там сохранена её версия, здесь доступны твои записи.');return;
    }
    state.rows[id]=r;
   }
   Object.assign(state.papers,other.papers);
  }
  previous=JSON.stringify(state);localStorage.setItem(KEY,previous);
 }catch{locked=true;warn('Браузер не разрешил сохранение.');}
}
const rec=id=>state.rows[id]||(state.rows[id]=blank());
const at=(k,i)=>state.rows[k+i];
const wrongs=r=>r.attempts.filter(x=>!x.ok);
const clean=r=>!!(r?.done&&!r.help&&!r.view&&!r.skipped&&!wrongs(r).length);
const passed=k=>[2,3,4,5].some(i=>clean(at(k,i)));
const exhausted=k=>[2,3,4,5].every(i=>at(k,i)?.done);
const reached=n=>kinds(n).every(passed);
const diagDone=()=>diagnostics.every((_,j)=>state.rows['d'+j]?.done);
const gaps=()=>diagnostics.map((_,j)=>j).filter(j=>!clean(state.rows['d'+j])&&!state.rows['p'+j]?.done);
const finished=n=>papers[n].every(t=>at(t.kind,t.i)?.done);
const stageDone=n=>n===1?diagDone():n===12?papers.some((_,i)=>finished(i)):reached(n);
const newIndex=k=>[2,3,4,5].find(i=>!at(k,i)?.done&&!at(k,i)?.view&&!at(k,i)?.help&&!at(k,i)?.attempts.length);
function routeFor(k){
 const {n,m}=find(k);
 if(!at(k,0)?.done&&!at(k,1)?.done)return url(n,m);
 return url(n,m,newIndex(k)??[2,3,4,5].find(i=>!at(k,i)?.done)??1);
}
function recommend(){
 if(!diagDone())return '#1';
 if(gaps().length)return '#primer/'+(gaps()[0]+1);
 return routeAfter(1);
}
function routeAfter(n){
 const next=modes.find(t=>t.n>=n&&!passed(t.kind)&&!exhausted(t.kind));
 return next?routeFor(next.kind):'#exam';
}
function extras(n){
 return `<details class="bloc"><summary>Дополнительная практика на сайте</summary>${resources[n].map(([label,p])=>`<p><a target="_blank" rel="noopener" href="${new URL(p,'https://mathexam.space/ege-profil/')}">${label} ↗</a></p>`).join('')}<small>Откроется в новой вкладке. Здесь твоё место сохранится.</small></details>`;
}
function norm(s){return String(s).replace(/[tт]/gi,(letter,i,source)=>/[a-zа-я]/i.test((source[i-1]||'')+(source[i+1]||''))?letter:'x');}
function check(key,value){return ProfilePartTwoState.openAnswer({answerFormat:'complete-set',variable:'x',answers:[norm(key)]},norm(value));}
function contains(set,x){
 if(/^(?:∅|\{\s*\}|нет( решений)?|пустое множество)$/i.test(set.trim()))return false;
 if(/^(?:ℝ|r)$/i.test(set.trim()))return true;
 const r=check(set,`${set} ∪ {${x}}`);
 return r.recognized?r.correct:null;
}
function pointValue(x){const [a,b=1]=String(x).split('/');return Number(a)/Number(b);}
function axis(t){
 const list=t.axis, pos=list.map((_,j)=>62+j*(316/Math.max(1,list.length-1))+(list.length===1?158:0));
 const xs=[18,...pos,422],values=list.map(pointValue);
 const edge=[values[0]-2,...values,values.at(-1)+2];
 let marks='';
 for(let j=1;j<xs.length;j++){
  const sample=Math.round((edge[j-1]+edge[j])*500000);
  if(contains(t.answer,sample+'/1000000'))marks+=`<path d="M${xs[j-1]} 37H${xs[j]}" stroke="#098060" stroke-width="7"/>`;
 }
 list.forEach((v,j)=>{
  marks+=`<circle cx="${pos[j]}" cy="37" r="7" stroke="#085744" stroke-width="3" fill="${contains(t.answer,v)?'#085744':'white'}"/><text x="${pos[j]}" y="70" text-anchor="middle" fill="#172e42" font-size="21">${v}</text>`;
 });
 return `<svg class="axis" viewBox="0 0 440 83" role="img" aria-label="На прямой выделено решение ${esc(t.answer)}"><path d="M8 37H433l-9 -6m9 6l-9 6" fill="none" stroke="#596f7d" stroke-width="2"/>${marks}</svg><p class="sub">Схема без масштаба. Закрашенная точка входит в ответ, пустая исключена. Толстая линия показывает подходящие интервалы.</p>`;
}
function draw(){
 const x=Number($('slider').value),v=x-3;
 $('reading').textContent=`x = ${x}   →   x − 3 = ${v}   ${v<0?' < 0':v>0?' > 0':' · нуль'}`;
 $('marker').setAttribute('cx',String(28+(x+2)*32));
}
function home(){
 const next=recommend(),last=/^#(?:[1-9]\d?|exam|primer)(?:\/\d+){0,2}$/.test(state.last)?state.last:null;
 const count=topics.filter((_,i)=>stageDone(i+1)).length;
 const path=last||next;
 main.innerHTML=`<section class="hero"><div><p class="eyebrow">Профильный ЕГЭ &nbsp; / &nbsp; № 15</p><h1>Неравенства<br>с нуля</h1>
 <p>Узнай, где возникает трудность. Пройди пример по шагам и реши новый самостоятельно. В конце тебя ждут четыре задачи без названий тем.</p>
 ${row(link(path,last?'Продолжить работу →':'Начать диагностику →',true)+(last&&last!==next?`<a class="quiet" href="${next}">Что дальше</a>`:'<a class="quiet" href="#exam">Сразу к зачёту</a>'))}</div>
 <figure class="figure"><div class="eyebrow">Попробуй на прямой</div><div class="math">Какой знак у x − 3?</div>
 <svg class="axis" viewBox="0 0 376 84" role="img" aria-label="Левее трёх минус, правее плюс, в трёх нуль"><path d="M18 45H362l-9 -6m9 6l-9 6" stroke="#718491" stroke-width="2" fill="none"/>
 <path d="M28 45H188" stroke="#b65623" stroke-width="5"/><path d="M188 45H348" stroke="#0a8067" stroke-width="5"/><g text-anchor="middle" font-size="22" fill="#193953"><text x="104" y="26">−</text><text x="188" y="26">0</text><text x="274" y="26">+</text><text x="188" y="76">3</text></g><circle cx="188" cy="45" r="6" fill="#193953"/><circle id="marker" cy="45" r="9" stroke="#fff" stroke-width="2" fill="#1b60bc"/></svg>
 <output id="reading" for="slider"></output><label for="slider">Передвинь точку через 3 и сравни знаки.</label><input id="slider" type="range" min="-2" max="8" value="1" step="1"></figure></section>
 <div class="between"><h2>Твой маршрут</h2>${tag('Этапов пройдено · '+count+' из 12')}</div>
 <p class="muted">Для каждого навыка реши хотя бы одну новую задачу с первой попытки без помощи. Проверь своё объяснение по образцу и покажи учителю.</p>
 <div class="stagegrid">${topics.map(([name,desc],j)=>{
 const n=j+1,done=stageDone(n),focus=next.split('/')[0]===(n===12?'#exam':'#'+n);
 const dest=done?url(n):n>1&&n<12?routeFor(kinds(n).find(k=>!passed(k))):url(n);
 return `<a href="${dest}" class="${focus?'current':''}"><span class="between"><span class="num">${num(n)}</span>${done?tag(n===1?'Проверено':n===12?'Работа сдана':'Ответы получены'):focus?tag('Дальше'):kinds(n).some(k=>exhausted(k)&&!passed(k))?tag('Повторить',true):''}</span><strong>${name}</strong><small>${desc}</small></a>`;
 }).join('')}</div>
 <div class="box">Твои записи сохраняются только в этом браузере. В разделе «Моя работа» можно скачать результат для учителя. Оценку за письменное решение выставляет преподаватель.</div>`;
 draw();
}

function responseBox(r){
 if(!r.msg)return '<div id="feedback" aria-live="polite"></div>';
 return `<div id="feedback" tabindex="-1" class="reply ${r.status==='ok'?'good':'error'}" role="status">${esc(r.msg)}</div>`;
}
const keypad=()=>`<div class="keys" aria-label="Знаки для записи ответа">${['−','(',')','[',']',';','∞','∪','{','}','/','≤','≥','≠','∅'].map(s=>`<button type="button" data-key="${s}">${s}</button>`).join('')}</div>
 <details><summary>Как записать ответ</summary><p>Записывай границы через точку с запятой. Например, <b>(−∞; −7] ∪ {4} ∪ (6; +∞)</b> означает <b>x ≤ −7 или x = 4 или x &gt; 6</b>.</p><p>Круглая скобка исключает точку, квадратная включает её. Бесконечность всегда с круглой скобкой. Две отдельные точки можно записать как {−7;4}. Допускаются дроби 2/3 и десятичная запятая.</p></details>`;
function input(r,s,kind){
 const full=kind==='written';
 return `<form id="work" novalidate>
 ${full?`<label for="first">Мой первый ход и его причина</label><textarea id="first" class="short" maxlength="800" placeholder="С чего я начну и почему это допустимо">${esc(r.first)}</textarea>
 <label for="proof">Моё решение</label><textarea id="proof" maxlength="5000" placeholder="Запиши переходы по порядку. Можно использовать ^, /, log и обычные слова.">${esc(r.proof)}</textarea>`:''}
 <label for="draft">${s}</label><input id="draft" value="${esc(r.draft)}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="360" aria-describedby="feedback" ${r.status==='error'?'aria-invalid="true"':''}>
 ${keypad()}${responseBox(r)}
 ${row(`<button type="submit" class="primary">${full?'Сдать решение':'Проверить'}</button>`+
 (kind==='diag'?button('skip','Пока не знаю'):button('hint',r.hints>=2?(kind==='step'?'Показать шаг':'Открыть решение'):r.hints?'Ещё подсказка':'Подсказка'))+
 (kind==='written'&&r.attempts.length&&r.hints<2?button('view','Открыть разбор'):''))}
 <p class="sub spacer">${kind==='diag'?'Можно пропустить вопрос. В конце получишь короткий урок по пропущенной теме.':full?'После подсказки эта попытка сохранится как учебная. Для самостоятельного результата будет другой пример.':'Проверяю текущий шаг. Подсказки и исправления сохраняются отдельно.'}</p>
 </form>`;
}
function history(r,steps){
 return r.history.length?`<details class="history"><summary>Мои шаги · ${r.history.length}</summary><ol>${r.history.map((h,j)=>`<li>${steps[j]?.q||''}<br><b>${esc(h.value)}</b> · ${h.shown?'по образцу':'верно'}<br>${steps[j]?.why||''}</li>`).join('')}</ol></details>`:'';
}
function diag(j){
 const r=rec('d'+j),s=diagnostics[j];
 context={r,s,j,mode:'diag'};
 main.innerHTML=`<div class="narrow"><p class="eyebrow">01 / Проверка основы · вопрос ${j+1} из 6</p>
 <progress max="6" value="${diagnostics.filter((_,i)=>state.rows['d'+i]?.done).length}"></progress>
 ${card(`<h1 class="question">${s.q}</h1>`+(r.done?
   info((r.skipped?'Ты оставил вопрос для повторения.':`Твой ответ — ${esc(r.draft)}.`)+' '+s.why,r.skipped?'':'good')+
   row(link('#1',diagDone()?'Посмотреть маршрут →':'Следующий вопрос →',true)+(!clean(r)?link('#primer/'+(j+1),'Сначала понять этот шаг'):''))
  :input(r,'Мой ответ','diag')))}
 <div class="row pillrow">${diagnostics.map((_,i)=>link('#1/'+(i+1),String(i+1)+(state.rows['d'+i]?.done?' ✓':''),false,j===i)).join('')}</div></div>`;
}
function diagnosis(){
 const j=diagnostics.findIndex((_,k)=>!state.rows['d'+k]?.done);
 if(j>=0)return diag(j);
 const missing=gaps(),count=diagnostics.filter((_,i)=>clean(state.rows['d'+i])).length;
 main.innerHTML=`<div class="narrow"><p class="eyebrow">01 / Проверка основы</p><h1>С чего начать</h1>
 ${card(`<h2>С первой попытки · ${count} из 6</h2><p>${missing.length?'Сначала восстанови пропущенные навыки. У каждого есть мини-урок с новыми числами.':'Переходи к практике. Уже знакомые темы можно попробовать сразу без подсказок.'}</p>
 ${row(link(recommend(),missing.length?'Начать с трудного места →':'К следующему этапу →',true))}
 <ol>${diagnostics.map((s,i)=>`<li><a href="#primer/${i+1}">${Primer15[i].title}</a> · ${state.rows['p'+i]?.done?'повторено':clean(state.rows['d'+i])?'верно сразу':state.rows['d'+i]?.skipped?'пропущено':'с исправлением'}</li>`).join('')}</ol>`)}
 ${extras(1)}</div>`;
}
function primer(j){
 const r=rec('p'+j),p=Primer15[j],s=p.steps[r.step];
 context={r,s,j,mode:'primer',steps:p.steps};
 main.innerHTML=`<div class="narrow"><p class="eyebrow">Возвращаемся к основе · ${j+1} / 6</p><h1>${p.title}</h1>
 ${card(`<div class="idea">${p.explain}</div>${history(r,p.steps)}
 ${!r.done&&s?`<h2>Шаг ${r.step+1} из ${p.steps.length}</h2>${input(r,s.q,'step')}`:
 info(esc(r.lastWhy)+' Пример разобран. Проверь этот навык в новой задаче.','good')+row(link(diagDone()?recommend():'#1',diagDone()?'Продолжить маршрут →':'Вернуться к диагностике →',true)+link(url(diagnostics[j].stage),'К уроку по теме'))}`)}
 ${extras(1)}</div>`;
}
const taskId=t=>t.kind+t.i;
function recap(t,r){
 return `<h2>Сверь ход решения</h2><ol>${t.solution.map(x=>`<li>${x}</li>`).join('')}</ol>
 <p class="math">${esc(t.answer)}</p>${axis(t)}<div class="box"><strong>${t.why}</strong><p>Прочитай своё объяснение. Сохранил ли ты все ограничения и объяснил ли каждый переход?</p></div>
 ${r.first||r.proof?`<details><summary>Моя запись при сдаче</summary><pre>${esc(r.first)}\n${esc(r.proof)}</pre></details>`:''}
 <details><summary>Как оценить полноту решения</summary><p>За обоснованное решение и верный ответ ориентир — 2 балла. При верной последовательности всех шагов возможен 1 балл за вычислительную ошибку или предусмотренную критериями ошибку с границей. Если в ответ попало значение, при котором исходное выражение не определено, — 0 баллов.</p>
 <p>Это учебная сверка по образцу ЕГЭ 2027. Допустим другой обоснованный метод. Учитель проверит твой текст и определит балл.</p></details>`;
}
function label(r){
 if(!r)return 'Не начато';
 if(r.view&&!r.done)return 'Открыт разбор';
 if(!r.done)return r.help?'В работе с помощью':'В работе';
 if(r.skipped)return 'Пропущено';
 if(r.view||r.help)return 'С помощью';
 return clean(r)?'Верно сразу':'После исправления';
}
function after(t,r,exam){
 const {n,m}=find(t.kind),fresh=newIndex(t.kind);
 if(r.view&&!r.done)return info('Это учебный разбор. Здесь уже открыто решение, поэтому следующая попытка будет в другой задаче.')+recap(t,r)+row(button('close','Закончить с помощью',true));
 let links='',message='';
 if(exam){
  const next=papers[exam.p].findIndex(x=>!at(x.kind,x.i)?.done);
  links=link('#exam/'+(exam.p+1)+(next<0?'':'/'+(next+1)),next<0?'Итоги работы →':'Следующая задача →',true);
  if(!clean(r))links+=link(url(n,m,1),'Разобрать похожую задачу');
 }else if(t.i<2||!clean(r)){
  const pending=[2,3,4,5].find(i=>!at(t.kind,i)?.done);
  links=fresh!==undefined?link(url(n,m,fresh),'Новый пример без подсказок →',true):
   pending!==undefined?link(url(n,m,pending),'Продолжить начатый пример →',true):link(routeAfter(n),'Дальше по маршруту →',true);
  if(t.i!==1)links+=link(url(n,m,1),'Ещё раз по шагам');
  if(exhausted(t.kind))message='Все примеры по этой теме открыты. Если не получилось с первой попытки, вернись к шагам и покажи учителю трудное место.';
  else if(t.i>=2)message='Разобранный пример уже знаком. Попробуй решить другой с первой попытки.';
 }else{
  const dest=routeAfter(n);
  links=link(dest,dest==='#exam'?'К зачёту →':'Дальше по маршруту →',true)+(fresh!==undefined?link(url(n,m,fresh),'Закрепить'):'');
 }
 const guided=t.i<2;
 const result=r.view?'Разбор открыт. Попробуй повторить решение самостоятельно.':guided?'Пример разобран. Теперь попробуй без опоры.':'Множество решений верное. '+label(r)+'. Проверь своё обоснование.';
 return info(result,r.view&&!r.done?'':'good')+recap(t,r)+(message?`<p>${message}</p>`:'')+row(links);
}
function exercise(t,exam=null){
 const {n,m}=find(t.kind),i=t.i,r=rec(taskId(t)),guided=i<2,step=guided?t.steps[r.step]:null;
 const mode=step?'step':guided?'final':'written';
 context={r,t,s:step,mode,steps:t.steps,exam};
 const head=exam?`Работа ${exam.p+1} · Задача ${exam.j+1} из 4`:guided?title(t.kind):`Самостоятельная задача ${i-1} из 4`;
 let task=`<div class="between"><span class="eyebrow">${exam?'12 / Смешанный зачёт':`Этап ${num(n)} из 12`}</span>${tag(guided?'По шагам':label(r),!!r.help)}</div>
 <h1 class="question">${head}</h1><p>${t.claim?'Проверь чужое решение и запиши правильное.':'Реши неравенство.'}</p>
 <div class="math">${t.formula}</div>${t.claim?`<div class="quote"><b>Запись ученика</b><br>${t.claim}</div>`:''}`;
 if(guided)task+=history(r,t.steps);
 if(r.done||r.view)task+=after(t,r,exam);
 else{
  if(guided){
   task+=`<progress max="${t.steps.length+1}" value="${r.step}"></progress><p class="eyebrow">Шаг ${r.step+1} из ${t.steps.length+1}</p>`;
   if(!step)task+=`<p>${t.why}</p>`;
  }
  task+=input(r,step?step.q:'Введи всё множество решений по x',mode);
  if(!guided&&r.help&&r.hints<2&&!r.attempts.length)task+=row(button('guided','Открыть решение и отметить помощь'));
 }
 const buttons=`<div class="row pillrow">${Array.from({length:6},(_,q)=>link(url(n,m,q),`${q<2?'По шагам':'Самостоятельно'} ${q<2?q+1:q-1}${at(t.kind,q)?.done?' ✓':''}`,false,q===i)).join('')}</div>`;
 if(guided){
  const list=kinds(n);
  main.innerHTML=`${list.length>1?`<div class="row pillrow">${list.map((k,j)=>link(url(n,j),title(k),false,j===m)).join('')}</div>`:''}
  <div class="layout"><div>${card(task)}</div><aside>${card(`<h2>Что здесь важно</h2><p>${t.idea}</p>`+ (n<=7?`<a href="#primer/${n-1}">Вспомнить основу</a>`:'')+`<hr><h3>Практика по теме</h3>${buttons} <small>Два примера по шагам и четыре новые задачи. Для перехода достаточно одного самостоятельного решения с верным ответом без помощи.</small>`)}
  ${extras(n)}</aside></div>`;
 }else main.innerHTML=`<div class="narrow">${card(task)}${exam?paperNav(exam.p,exam.j):buttons+row(link(url(n,m),'К уроку'))}</div>`;
}

function paperNav(p,index){
 return `<nav class="pillrow" aria-label="Задачи работы">${papers[p].map(({kind,i},j)=>link(`#exam/${p+1}/${j+1}`,`Задача ${j+1}${at(kind,i)?.done?' ✓':''}`,false,index===j)).join('')}${link('#exam','Все работы')}</nav>`;
}
const unseen=p=>p.every(t=>!at(t.kind,t.i));
function exams(p){
 const fresh=papers.findIndex(unseen),old=Object.values(state.papers).filter(Number.isFinite).sort((a,b)=>a-b);
 const since=old[0],due=since+2*day,confirmed=papers.some((set,j)=>finished(j)&&set.every(t=>at(t.kind,t.i).started>=due));
 const ready=Date.now()>=due;
 const repeat=since?info((confirmed?'Есть работа после перерыва. Сравни объяснения в отчёте.':ready?'Пришло время повторить на новых задачах.':`Повтори через два дня, начиная с ${date(due)}. Оставь хотя бы один вариант закрытым до этой даты.`)+(fresh<0?' Новых комплектов здесь больше нет. Воспользуйся пробником.':''),ready?'good':''):'';
 if(p===undefined){
  main.innerHTML=`<p class="eyebrow">12 / Итоговая проверка</p><h1>Смешанный зачёт</h1>
   <p>Выбери работу и реши четыре неравенства. В каждом запиши первый ход, решение и ответ. Это авторская тренировка № 15. На экзамене дают одну задачу этого номера.</p>
   ${repeat}<div class="stagegrid">${papers.map((a,i)=>{
    const done=a.filter(x=>at(x.kind,x.i)?.done).length,j=a.findIndex(x=>!at(x.kind,x.i)?.done);
    return `<a class="${i===fresh?'current':''}" href="#exam/${i+1}${j<0?'':'/'+(j+1)}"><span class="num">РАБОТА ${num(i+1)}</span><strong>${j<0?'Посмотреть итоги':unseen(a)?'Начать →':'Продолжить →'}</strong><small>${done} из 4 завершено</small></a>`;
   }).join('')}</div>
   <div class="spacer">${extras(12)}</div>`;
  return;
 }
 const list=papers[p],done=finished(p),first=list.filter(t=>clean(at(t.kind,t.i))).length;
 main.innerHTML=`<div class="narrow"><p class="eyebrow">12 / Работа ${p+1}</p><h1>${done?'Что получилось':'Реши все четыре задачи'}</h1>
 ${card(`<h2>Верный ответ сразу без помощи · ${first} из 4</h2><ul>${list.map((t,j)=>{
 const {n,m}=find(t.kind),r=at(t.kind,t.i);
 return `<li><a href="#exam/${p+1}/${j+1}">Задача ${j+1}</a> · ${label(r)} ${r?.done&&!clean(r)?`<br><a href="${url(n,m,1)}">Повторить · ${title(t.kind)}</a>`:''}</li>`;
 }).join('')}</ul><p>Сверь объяснения с разбором и передай преподавателю. Итоговый балл зависит от обоснования.</p>
 ${row(link('#results','Моя работа →',true)+link('#exam','Другие работы'))}`)}
 ${repeat}${extras(12)}</div>`;
}
function report(){
 const lines=['MathExam · № 15 · Профильный ЕГЭ','Сформировано '+date(Date.now()),'В отчёте проверен ответ. Обоснование и балл проверяет преподаватель.'];
 for(const [id,r] of Object.entries(state.rows)){
  if(!r.done&&!r.help&&!r.attempts.length&&!r.view&&!r.draft&&!r.proof&&!r.first)continue;
  const [_,k,z]=/^(audit[23]|[a-z]+)(\d+)$/.exec(id),i=Number(z);
  let caption='',t;
  if(k==='d')caption=`Диагностика ${i+1} · ${diagnostics[i].q}`;
  else if(k==='p')caption='Основа · '+Primer15[i].title;
  else{
   if(!find(k)||i>13||(i>=6&&!papers[i-6].some(x=>x.kind===k)))continue;
   t=get(k,i);
   caption=(i<2?'По шагам':i<6?'Самостоятельная практика':`Зачёт ${i-5}, задача ${papers[i-6].findIndex(x=>x.kind===k)+1}`)+' · '+textHtml(t.formula);
  }
  lines.push('',caption,`${label(r)}. Ошибок — ${wrongs(r).length}. Обращений к помощи — ${r.help}.`);
  if(r.time)lines.push('Завершено '+date(r.time));
  if(t?.claim)lines.push(textHtml(t.claim));
  const steps=k==='p'?Primer15[i].steps:t?.steps;
  for(const a of r.attempts){
   const q=a.step==='result'?'Ответ':steps?.[a.step]?textHtml(steps[a.step].q):'Проверка';
   lines.push(`${q}   ${a.value}  ·  ${a.ok?'верно':'ошибка'}${a.message?' — '+a.message:''}`);
  }
  if(r.first)lines.push('Первый ход',r.first);
  if(r.proof)lines.push('Обоснование',r.proof);
  if(!r.done&&r.draft)lines.push('Черновик',r.draft);
  if(r.done&&t)lines.push('Для проверки учителем',textHtml(t.solution.join(' ')),'Ответ по образцу '+t.answer);
 }
 return lines.join('\n');
}
function results(){
 const rows=Object.entries(state.rows).filter(([id,r])=>r.done&&/^[a-z]{3,}\d+$/.test(id)&&Number(id.match(/^(?:audit[23]|[a-z]+)(\d+)$/)[1])>=2).map(([id,r])=>r);
 main.innerHTML=`<div class="narrow"><p class="eyebrow">№ 15 / Отчёт для учителя</p><h1>Моя работа</h1>
 ${card(`<h2>Практика и зачёты</h2><p>Верный ответ сразу без помощи — ${rows.filter(clean).length} из ${rows.length} сданных. В этом числе нет учебных примеров по шагам.</p>
 <p>Скачай текст или скопируй его и отправь учителю привычным способом. Сайт никому не передаёт записи автоматически.</p>
 ${row(button('download','Скачать отчёт',true)+button('copy','Скопировать')+button('print','Печать'))}<div id="copyStatus" role="status"></div>
 <hr><pre id="report">${esc(report())}</pre>`)}
 ${row(link(recommend(),'Продолжить маршрут →',true)+link('#exam','Зачёт'))}</div>`;
}
function render(scroll=true){
 context=null;
 let [h,a,b]=location.hash.slice(1).split('/'),n=Number(h),m=Number(a)-1,i=Number(b)-1;
 if(!Number.isInteger(m)||m<0)m=0;
 if(!Number.isInteger(i)||i<0)i=0;
 if(h==='results')results();
 else if(h==='exam'||n===12){
  h='exam';
  if(a&&m<8&&b&&i<4){const x=papers[m][i];exercise(get(x.kind,x.i),{p:m,j:i});}
  else exams(a&&m<8?m:undefined);
 }else if(n===1){if(a&&m<6)diag(m);else diagnosis();}
 else if(h==='primer'&&m<6)primer(m);
 else if(Number.isInteger(n)&&n>=2&&n<=11&&m<kinds(n).length&&i<6)exercise(get(kinds(n)[m],i));
 else{h='home';home();}
 if(context){state.last=location.hash;if(context.exam&&!context.r.started)context.r.started=Date.now();save();}
 for(const a of document.querySelectorAll('header nav a')){
  if(a.hash===(h==='exam'?'#exam':h==='results'?'#results':'#home'))a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 }
 if(scroll){window.scrollTo(0,0);main.focus({preventScroll:true});}
}
function move(hash){if(hash===location.hash)render();else location.hash=hash;}
function speak(s,status='error'){
 const {r}=context;r.msg=textHtml(s);r.status=status;
 save();render(false);
 const f=$('feedback');
 if(f){f.focus({preventScroll:true});f.scrollIntoView({block:'nearest'});}
}
function finish(){
 const {r,exam}=context;
 r.done=true;r.time=Date.now();r.msg='';
 if(exam&&finished(exam.p)&&!state.papers[exam.p])state.papers[exam.p]=r.time;
 save();render();
}
function stepAhead(shown=false){
 const {r,s,steps,mode}=context;
 r.history.push({value:shown?s.key:r.draft,shown});
 r.lastWhy=(shown?'Ответ на шаг — '+s.key+'. ':'')+textHtml(s.why);r.step++;r.draft='';r.hints=0;r.status='ok';r.msg=(shown?'По образцу. ':'Верно. ')+r.lastWhy;
 if(mode==='primer'&&r.step===steps.length){finish();return;}
 save();render(false);
 $('draft')?.focus({preventScroll:true});
 $('feedback')?.scrollIntoView({block:'nearest'});
}
function mismatch(t,value,r){
 const errors=wrongs(r).filter(a=>a.step==='result');
 const probe=t.probes.find(p=>{
  const a=contains(value,p.x),b=contains(t.answer,p.x);return a!==null&&b!==null&&a!==b;
 });
 if(probe){
  const again=errors.some(a=>a.point===probe.x);
  return {point:probe.x,message:`Проверь x = ${probe.x}. ${again?probe.second:probe.first}`,again};
 }
 const again=errors.length>0;
 return {message:again?t.idea:'Проверь по одному числу из каждого выбранного и пропущенного промежутка. Обрати внимание на направление знака.',again};
}
function submit(){
 const {r,s,t,mode}=context;
 const v=r.draft.trim();
 if(!v)return speak('Сначала введи ответ. Если нужен пример записи, открой справку.');
 if(mode==='written'&&(!r.first.trim()||!r.proof.trim()))return speak('Запиши и первый ход, и обоснование. Тогда сможешь сверить их с образцом.');
 const out=check(s?s.key:t.answer,v);
 const expectsT=t&&s&&({exp:[0,1],sum:[0,2],bound:[0,1],mix:[1],nested:[2],audit3:[3],root:[1]})[t.kind]?.includes(r.step);
 if(expectsT&&/[xх]/i.test(v))return speak('Это шаг по переменной t. Запиши ограничение или значения t. К x вернёмся после решения.');
 if(!expectsT&&norm(v)!==v)return speak('Это ответ по t. Вернись к исходной переменной x и перенеси границы.');
 if(!out.recognized)return speak('Пока не удалось прочитать запись. Между границами поставь точку с запятой, между частями ответа — ∪. Эту попытку не считаю ошибкой.');
 const a={step:s?r.step:'result',value:v,ok:out.correct};
 if(!out.correct){
  if(s){
   const old=wrongs(r).some(x=>x.step===r.step);
   const other=Object.entries(s.wrong||{}).find(([key])=>check(key,v).correct);
   a.message=textHtml(old?s.hints[1]:other?.[1]||s.hints[0]);
   a.again=old;
  }else Object.assign(a,mismatch(t,v,r));
  if(a.again)r.help++;
  r.attempts.push(a);
  return speak(a.message);
 }
 r.attempts.push(a);
 if(s&&mode!=='diag')stepAhead();else finish();
}
function modeHint(t,r){
 if(r.history.length)return t.why+' Восстанови ответ по своим предыдущим шагам.';
 return t.steps[0].q;
}
function action(act){
 if(['copy','download','print'].includes(act)){
  if(act==='print')return window.print();
  const text=$('report').textContent;
  if(act==='download'){
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));a.download='MathExam_15_result.txt';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }else{
   const manual=()=>{const range=document.createRange();range.selectNodeContents($('report'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);$('copyStatus').textContent='Текст выделен. Выбери «Копировать».';};
   if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>{$('copyStatus').textContent='Отчёт скопирован.';},manual);else manual();
  }return;
 }
 if(!context)return;
 const {r,s,t}=context;
 if(act==='skip'){r.skipped=true;return finish();}
 if(act==='close')return finish();
 r.help++;
 if(act==='view'||act==='guided'||(act==='hint'&&r.hints>=2&&!s)){r.view=true;save();render();return;}
 if(act==='hint'){
  if(r.hints>=2&&s)return stepAhead(true);
  r.hints++;
  return speak(s?s.hints[r.hints-1]:r.hints===1?t.idea:modeHint(t,r));
 }
}
main.addEventListener('input',e=>{
 const id=e.target.id;
 if(id==='slider')return draw();
 if(!context||!['draft','proof','first'].includes(id))return;
 context.r[id]=e.target.value;save();
});
main.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='work')submit();});
main.addEventListener('click',e=>{
 const same=e.target.closest('a[href]');
 if(same&&same.getAttribute('href')===location.hash&&!e.ctrlKey&&!e.metaKey){e.preventDefault();render();return;}
 const btn=e.target.closest('button');
 if(!btn)return;
 if(btn.dataset.key){
  const f=$('draft');if(f.value.length>=f.maxLength)return;
  f.setRangeText(btn.dataset.key,f.selectionStart,f.selectionEnd,'end');f.focus();f.dispatchEvent(new Event('input',{bubbles:true}));
 }else if(btn.dataset.do)action(btn.dataset.do);
});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();});
window.addEventListener('hashchange',()=>render());
render();
})();
