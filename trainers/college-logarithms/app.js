(function(){'use strict';
const C=window.LogCourseCore,D=C.D,E=C.E,P=window.LogCoursePlot,$=id=>document.getElementById(id),esc=E.escapeHTML,BOARD=window.LogCourseBoardMode,KEY='mathExam.collegeLogarithms.v1';
const rich=v=>esc(v).replace(/x − \((-?\d+)\)/g,(_,h)=>Number(h)===0?'x':Number(h)>0?'x − '+h:'x + '+(-Number(h))).replace(/ \+ \((-?\d+)\)/g,(_,k)=>Number(k)===0?'':Number(k)>0?' + '+k:' − '+(-Number(k))).replace(/log\[([^\]]+)\]/g,'log<sub>$1</sub>').replace(/\^(-?\d+)/g,'<sup>$1</sup>');
let state=C.blank(),saved={},storageOK=true,adapter;
if(!BOARD)try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw&&raw.attempts&&typeof raw.attempts==='object'){for(const [k,s]of Object.entries(raw.attempts)){if(C.validate(s)&&k===s.mode+':'+s.taskId)saved[k]=s;}if(C.validate(raw.current))state=raw.current;}}catch(_){storageOK=false;}
// Lesson links select an existing task only. Room hydration remains authoritative.
const requestedTask=new URLSearchParams(location.search).get('task');
if(C.task(requestedTask))state=!BOARD&&saved['learn:'+requestedTask]?C.clone(saved['learn:'+requestedTask]):C.blank(requestedTask,'learn');
function save(){if(BOARD)return;saved[state.mode+':'+state.taskId]=C.clone(state);try{localStorage.setItem(KEY,JSON.stringify({current:state,attempts:saved}));}catch(_){storageOK=false;}}
function changed(renderAll=true){if(!C.validate(state))throw Error('Invalid local logarithm state');save();if(renderAll)render();if(adapter)adapter.changed();}
function select(id,mode=state.mode){if(!C.task(id))return;save();const previous=!BOARD?saved[mode+':'+id]:null;state=previous&&C.validate(previous)?C.clone(previous):C.blank(id,mode);changed();}
function check(){const t=C.task(state.taskId),step=t.steps[state.stage];if(!step)return;
if(!state.drafts[state.stage].trim()){$('feedback').className='';$('feedback').textContent=step.kind==='choice'?'Сначала выбери ответ. Это ещё не попытка решения.':'Сначала введи ответ. Пустое поле не считается ошибкой.';$('answer')?.focus();return;}
if(C.correct(step,state.drafts[state.stage])){state.stage++;state.hint=0;state.feedback='correct';}else{state.errors=Math.min(100000,state.errors+1);state.feedback='wrong';}changed();if(state.stage<t.steps.length)$('answer')?.focus();}
function setDraft(v){state.drafts[state.stage]=String(v).slice(0,200);state.feedback='none';changed(false);if(!BOARD&&!state.hint)$('interval-methods')?.remove();$('feedback').textContent='';$('feedback').className='';}
// The six personal lessons use the bank's own parameters. The companion
// changes both the shift and the exponent, preserving monotonicity and sign.
const companions={
 'inequalities-1':[3,3], 'inequalities-2':[-3,2], 'inequalities-3':[1,3],
 'inequalities-4':[-2,-2], 'inequalities-5':[2,1], 'inequalities-6':[2,2]
};
function comparison(t,extra=false){
 const {a,op}=t.audit;
 const [h,c]=extra?companions[t.id]:[t.audit.h,t.audit.c];
 const n=E.formatNumber,base=n(a),u=h>0?'x − '+h:h<0?'x + '+(-h):'x';
 const sign=a>1?op:({'>':'<','<':'>','≥':'≤','≤':'≥'})[op];
 const upper=sign==='<'||sign==='≤',closed=sign==='≤'||sign==='≥';
 const q=a**c,b=n(h+q),power='('+base+')^('+c+')';
 const result=upper?'('+h+'; '+b+(closed?']':')'):(closed?'[':'(')+b+'; +∞)';
 const prompt='log['+base+']('+u+') '+op+' '+c;
 const reason=a>1?'возрастает, поэтому знак сохраняем':'убывает, поэтому знак меняем на противоположный';
 const steps=[
  'Основание '+base+' положительно и отлично от единицы.',
  'Нужно '+u+' > 0, откуда x > '+h+'. При x = '+h+' аргумент равен нулю.',
  'Логарифм по основанию '+base+' '+reason+'.',
  'На границе '+u+' = '+power+' = '+n(q)+', откуда x = '+b+'.',
  'Получаем x '+sign+' '+b+'. Пересечение с x > '+h+' даёт '+result+'.'
 ];
 const hints=[
  ['Выпиши число у основания логарифма. Сравни '+base+' по очереди с нулём и единицей.',
   'Основание должно быть положительным. Из всех положительных чисел исключается только единица.'],
  ['Запиши условие положительности для выражения '+u+'. Значение справа от знака '+op+' здесь не используется.',
   'Подставь в '+u+' левый конец своего промежутка. Если получится ноль, на оси нужна пустая точка.'],
  ['Сравни две точки графика. При аргументе 1 значение равно 0, при аргументе '+base+' оно равно 1.',
   'Расположи аргументы слева направо. Если значения убывают, при переходе к аргументам разверни знак '+op+'.'],
  ['Замени знак '+op+' равенством. Получится '+u+' = '+power+'.',
   c<0?'Сначала переверни дробь, затем возведи её в положительную степень. Вырази x.':'Вычисли степень и вырази x. Подставь результат в '+u+'.'],
  ['Нанеси границу ОДЗ и найденную точку равенства на ось. Оставь только допустимую сторону.',
   'Для проверки направления подставь x = '+n(h+1)+'. Аргумент станет единицей. Сравни 0 и '+c+' со знаком '+op+'.']
 ];
 function advice(i,v){
  if(i===0)return 'Основание — '+base+'. Проверь, есть ли причина исключить его из-за нуля, единицы или отрицательного знака.';
  if(i===1){
   const set=E.parseSet(v);
   if(set?.intervals.some(r=>r.lo===h&&r.lc))return 'Ты включил точку '+h+'. Подставь её в '+u+' и проверь, определён ли логарифм нуля.';
   return 'Приравняй именно '+u+' к нулю. Проверь знак аргумента по обе стороны от этой точки.';
  }
  if(i===2)return 'Сравни основание '+base+' с единицей. Применяется ли здесь правило для возрастающей функции?';
  if(i===3){
   const x=E.parseNumber(v);
   if(h!==0&&x!==null&&E.near(x,q))return 'Ты нашёл значение аргумента. Приравняй к нему '+u+' и выдели x.';
   return 'Подставь своё число вместо x в '+u+' и сравни с '+power+'.';
  }
  const set=E.parseSet(v);
  if(!set||!set.intervals.length)return 'Запиши промежуток через точку с запятой. Проверь скобки и укажи обе границы.';
  if(set.intervals.some(r=>r.lo<h||r.lo==='-inf'||r.lo===h&&r.lc)||set.points.some(x=>x<=h))
   return 'В ответ попали недопустимые значения. Вычеркни точки, где '+u+' равно нулю или отрицательно.';
  if(set.intervals.some(r=>r.lo===h+q&&r.lc!==closed||r.hi===h+q&&r.rc!==closed))
   return 'Проверь скобку у точки равенства. Допускает ли знак '+op+' равные значения?';
  return 'Возьми точку внутри своего промежутка. Подставь её в '+u+' и сравни с '+power+' с учётом монотонности.';
 }
 return {steps,hints,advice,prompt,result};
}
function lessonFor(t){
 return !BOARD&&state.mode==='learn'&&Object.hasOwn(companions,t.id)?comparison(t):null;
}
function retry(t){
 const q=comparison(t,true),key=KEY+'.interval.v1.'+t.id;
 const read=()=>{
  try{
   const r=JSON.parse(localStorage.getItem(key)||'null');
   if(r?.prompt===q.prompt&&typeof r.draft==='string'&&r.draft.length<=200)
    return {prompt:q.prompt,draft:r.draft,checked:r.checked===true,help:r.help===true,miss:r.miss===true};
  }catch(_){storageOK=false;}
  return {prompt:q.prompt,draft:'',checked:false,help:false,miss:false};
 };
 const done=r=>r.checked&&E.sameSet(r.draft,q.result);
 let r=read();
 const box=document.createElement('section');
 box.id='interval-repeat';
 box.className='done-step';
 box.innerHTML='<h3>Тот же способ, другие числа</h3><p>Дополнительная попытка без зачёта. После возврата условие останется прежним.</p>'+
  '<p class="formula">'+rich(q.prompt)+'</p><form><label for="interval-value">Запиши решение промежутком</label>'+
  '<input id="interval-value" autocomplete="off" maxlength="200"><div class="actions">'+
  '<button class="primary" type="submit">Проверить промежуток</button>'+
  '<button id="interval-show" type="button" hidden>Разобрать решение</button></div></form>'+
  '<p role="status" tabindex="-1"></p><div class="hint-box" hidden></div>';
 $('completion').after(box);
 const input=$('interval-value'),show=$('interval-show'),note=box.querySelector('[role=status]'),solution=box.lastElementChild;
 input.value=r.draft;
 function paint(){
  const ok=done(r);
  input.readOnly=ok;
  box.querySelector('[type=submit]').disabled=ok;
  show.hidden=ok||!r.miss||r.help;
  solution.hidden=!r.help;
  solution.textContent=r.help?q.steps.join(' '):'';
  note.textContent=ok?(r.help?'Верно после разбора.':r.miss?'Ошибка исправлена.':'Верно с первой попытки.') :
    r.checked?q.advice(4,r.draft):'';
 }
 function write(){
  const last=read();
  if(done(last)){r=last;input.value=r.draft;paint();return;}
  r.help=r.help||last.help;
  r.miss=r.miss||last.miss;
  try{localStorage.setItem(key,JSON.stringify(r));}catch(_){
   storageOK=false;
   $('storage-note').textContent='Дополнительная попытка не сохранилась. Оставь страницу открытой.';
  }
  paint();
 }
 input.oninput=()=>{r.draft=input.value;r.checked=false;write();};
 box.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  if(!input.value.trim()){note.textContent='Сначала запиши промежуток.';input.focus();return;}
  r.draft=input.value;r.checked=true;
  if(!done(r))r.miss=true;
  write();
  if(done(r))note.focus();else input.focus();
 };
 show.onclick=()=>{r.help=true;write();solution.tabIndex=-1;solution.focus();};
 paint();
}
function renderLesson(t,step){
 $('interval-repeat')?.remove();
 $('interval-methods')?.remove();
 const lesson=lessonFor(t);
 if(!lesson)return;
 if(!step){
  if(state.helped)$('completion').textContent='Задача выполнена с помощью. Ошибок: '+state.errors+'.';
  else if(state.errors)$('completion').textContent='Ты исправил ошибки без подсказок. Ошибок: '+state.errors+'.';
  retry(t);return;
 }
 const index=state.stage;
 if(state.feedback==='wrong'){
  $('feedback').textContent=lesson.advice(index,state.drafts[index]);
 }
 const hints=lesson.hints[index];
 $('hint').textContent=['Подсказка','Ещё подсказка','Разбор шага с ответом','Разбор открыт'][state.hint];
 const chain=[...hints,lesson.steps[index]];
 $('hint-text').innerHTML=chain.slice(0,state.hint).map((v,i)=>'<p><b>'+(i+1)+'.</b> '+esc(v)+'</p>').join('');
 if(state.feedback!=='wrong'&&!state.hint)return;
 const methods=document.createElement('div');
 methods.id='interval-methods';
 methods.className='actions';
 const key=KEY+'.way.'+t.id+'.'+index;
 const labels=['По правилу','Проверить на примере'];
 const guide=[
  ['Вспомни оба ограничения на основание. Проверь каждое отдельно.','Представь график степени с этим основанием. Получатся ли разные значения при показателях 0 и 1?'],
  ['Составь линейное неравенство для аргумента, затем перенеси постоянное слагаемое.','Возьми по одному числу слева и справа от '+t.audit.h+'. В каком случае логарифм существует?'],
  ['Для возрастающей функции сравнивай аргументы в том же порядке, для убывающей — в обратном.','Вычисли логарифмы 1 и '+E.formatNumber(t.audit.a)+'. Сопоставь порядок аргументов с порядком значений.'],
  ['Перейди от равенства логарифма числу к степени основания. Учитывай сдвиг по x.','Вычисли аргумент при своём x. Должно получиться основание в степени '+t.audit.c+'.'],
  ['Пересеки ОДЗ с решением линейного неравенства. Проверь строгость каждой границы отдельно.',
   'Проверь по одному числу с каждой стороны от точки равенства. Сначала исключи числа, при которых аргумент неположителен.']
 ][index];
 const output=document.createElement('p');
 output.setAttribute('role','status');
 function display(which){
  Array.from(methods.querySelectorAll('button')).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===which)));
  output.textContent=guide[which]||'';
 }
 labels.forEach((v,i)=>{
  const button=document.createElement('button');
  button.type='button';button.textContent=v;
  button.onclick=()=>{
   state.helped=true;save();
   try{localStorage.setItem(key,String(i));}catch(_){storageOK=false;}
   display(i);
  };
  methods.append(button);
 });
 methods.append(output);
 $('hint-text').after(methods);
 let selected=-1;
 if(state.helped)try{const value=localStorage.getItem(key);if(value==='0'||value==='1')selected=Number(value);}catch(_){storageOK=false;}
 display(selected);
}
function lab(){const p=state.lab;$('base').value=String(p.a);$('shift-h').value=p.h;$('shift-k').value=p.k;$('h-value').textContent=p.h;$('k-value').textContent=p.k;$('lab-formula').innerHTML=rich(`y = log[${E.formatNumber(p.a)}](x − (${p.h})) + (${p.k})`);
const pts=[[p.h+1,p.k],[p.h+p.a,p.k+1],[p.h+1/p.a,p.k-1]];P.render($('lab-graph'),p,pts,true);
$('lab-facts').innerHTML=`<p><b>ОДЗ:</b> x &gt; ${p.h}. Значения y — все действительные числа.</p><p><b>${p.a>1?'Возрастает':'Убывает'}</b> на (${p.h}; +∞), потому что ${p.a>1?'a > 1':'0 < a < 1'}.</p><p><b>Асимптота:</b> x = ${p.h}; график приближается к ней, но не пересекает.</p><p><b>Опорные точки:</b> ${pts.map(([x,y])=>'('+E.formatNumber(x)+'; '+E.formatNumber(y)+')').join(', ')}.</p>`;}
function render(){const t=C.task(state.taskId),chapter=D.chapters.find(c=>c.id===t.chapter),step=t.steps[state.stage];
$('open-board').href='../trainer-board.html?trainer='+encodeURIComponent('/trainers/college-logarithms/index.html?task='+t.id);
$('chapter').value=t.chapter;$('task').innerHTML=D.tasks.filter(q=>q.chapter===t.chapter).map((q,i)=>`<option value="${q.id}">${i+1}. ${esc(q.title)}</option>`).join('');$('task').value=t.id;
$('learn').setAttribute('aria-pressed',state.mode==='learn');$('test').setAttribute('aria-pressed',state.mode==='test');
$('mode-note').textContent=BOARD?'Совместная работа: состояние задачи и записи передаются участнику комнаты.':state.mode==='learn'?'Учимся: используй подсказки по необходимости. Каждый выполненный шаг остаётся на экране.':'Режим без подсказок: решай в тетради или в поле записей, затем проверяй шаги.';
$('position').textContent=`РАЗДЕЛ ${D.chapters.indexOf(chapter)+1} / 10 · ЗАДАЧА ${D.tasks.indexOf(t)+1} / 60`;$('task-title').textContent=t.title;$('condition').innerHTML=rich(t.prompt);
$('step-count').textContent=step?`Шаг ${state.stage+1} из ${t.steps.length}`:`Все ${t.steps.length} шагов выполнены`;$('error-count').textContent=`Ошибок: ${state.errors}`;$('step-progress').max=t.steps.length;$('step-progress').value=state.stage;
$('history').innerHTML=t.steps.slice(0,state.stage).map((s,i)=>`<div class="done-step"><span>${i+1}. ${esc(s.label)}</span><b>✓ ${esc(state.drafts[i])}</b></div>`).join('');
$('answer-form').hidden=!step;$('completion').hidden=!!step;
if(step){$('current-step').innerHTML=`<label for="answer">${rich(step.label)}</label>`+(step.kind==='choice'?`<select id="answer"><option value="">Выбери ответ…</option>${step.options.map(v=>`<option value="${esc(v)}" ${state.drafts[state.stage]===v?'selected':''}>${esc(v)}</option>`).join('')}</select>`:`<input id="answer" type="text" autocomplete="off" spellcheck="false" maxlength="200" value="${esc(state.drafts[state.stage])}" placeholder="${step.kind==='set'?'Например: (2; +∞)':step.kind==='point'?'x; y':'Число или дробь'}">`);
$('symbol-pad').hidden=step.kind!=='set'&&step.kind!=='point';$('hint').hidden=state.mode==='test';$('hint').disabled=state.hint===3;$('hint').textContent=state.hint?`Ещё подсказка (${state.hint}/3)`:'Подсказка';
}else{$('current-step').textContent='';$('completion').textContent=`Готово! ${state.mode==='test'?'Задание выполнено в режиме без подсказок.':state.helped?'Задание разобрано с помощью. Попробуй следующую задачу без подсказок.':'Все шаги выполнены без подсказок.'} Ошибок: ${state.errors}.`;}
$('feedback').className=state.feedback==='wrong'?'bad':state.feedback==='correct'?'good':'';
$('feedback').textContent=state.feedback==='wrong'?`Пока не получилось. ${step.error}${state.errors>=2&&state.mode==='learn'?' Можно открыть подсказку.':''}`:state.feedback==='correct'?'Верно. Этот шаг сохранён.':'';
$('hint-text').hidden=!state.hint;$('hint-text').innerHTML=step?step.hints.slice(0,state.hint).map((v,i)=>`<p><b>${i+1}.</b> ${esc(v)}</p>`).join(''):'';
$('theory').hidden=state.mode==='test';$('lab').hidden=state.mode==='test';$('theory-content').textContent=chapter.theory;
$('theory').open=state.theory;$('reference').open=state.reference;$('lab').open=state.lab.open;$('notes').value=state.note;
$('previous').disabled=D.tasks.indexOf(t)===0;$('next').disabled=D.tasks.indexOf(t)===D.tasks.length-1;
$('exercise-graph').hidden=!t.graph;
if(t.graph){const pts=t.steps.slice(0,state.stage).filter(s=>s.kind==='point').map(s=>s.answer);P.render($('task-graph'),t.graph,pts,state.stage===t.steps.length);$('graph-caption').textContent=state.stage===t.steps.length?'Точки проверены, теперь виден график и его асимптота.':'График появится после построения трёх точек. Щелчок по сетке: шаг 1/4; дроби можно ввести точно.';}
if(state.lab.open)lab();
if(!BOARD)renderLesson(t,step);
const completed=new Set(Object.values(saved).filter(s=>C.task(s.taskId)?.steps.length===s.stage).map(s=>s.taskId));$('progress').textContent=BOARD?'Общая доска':`Выполнено ${completed.size} / 60`;
$('storage-note').textContent=BOARD?'Совместная работа не записывается как личный результат.':storageOK?'Прогресс сохраняется в этом браузере. Учебные и самостоятельные попытки хранятся отдельно.':'Сохранение в браузере недоступно. Текущая работа продолжится до закрытия страницы.';
}
$('chapter').innerHTML=D.chapters.map((c,i)=>`<option value="${c.id}">${i+1}. ${esc(c.title)}</option>`).join('');
$('base').innerHTML=C.bases.map(a=>`<option value="${a}">${E.formatNumber(a)}</option>`).join('');
$('symbol-pad').innerHTML=['−','∞','(',')','[',']',';'].map(s=>`<button type="button" data-symbol="${s}" aria-label="Вставить ${s}">${s}</button>`).join('');
$('answer-form').addEventListener('submit',e=>{e.preventDefault();check();});
$('current-step').addEventListener('input',e=>{if(e.target.id==='answer')setDraft(e.target.value);});
$('current-step').addEventListener('change',e=>{if(e.target.id==='answer')setDraft(e.target.value);});
$('symbol-pad').addEventListener('click',e=>{const b=e.target.closest('[data-symbol]');if(!b)return;const el=$('answer');if(!el||el.tagName!=='INPUT')return;const pos=el.selectionStart??el.value.length,end=el.selectionEnd??pos;el.value=el.value.slice(0,pos)+b.dataset.symbol+el.value.slice(end);setDraft(el.value);el.focus();el.setSelectionRange(pos+b.dataset.symbol.length,pos+b.dataset.symbol.length);});
$('chapter').addEventListener('change',e=>select(D.tasks.find(t=>t.chapter===e.target.value).id));$('task').addEventListener('change',e=>select(e.target.value));
$('learn').addEventListener('click',()=>{if(state.mode!=='learn')select(state.taskId,'learn');});$('test').addEventListener('click',()=>{if(state.mode!=='test')select(state.taskId,'test');});
$('previous').addEventListener('click',()=>{const t=D.tasks[D.tasks.findIndex(t=>t.id===state.taskId)-1];if(t)select(t.id);});$('next').addEventListener('click',()=>{const t=D.tasks[D.tasks.findIndex(t=>t.id===state.taskId)+1];if(t)select(t.id);});
$('hint').addEventListener('click',()=>{if(state.mode==='learn'&&state.stage<C.task(state.taskId).steps.length&&state.hint<3){state.hint++;state.helped=true;changed();}});
$('notes').addEventListener('input',e=>{state.note=e.target.value.slice(0,1500);changed(false);});
for(const id of ['theory','reference','lab'])$(id).addEventListener('toggle',()=>{const current=id==='lab'?state.lab.open:state[id],next=$(id).open;if(current===next)return;if(state.mode==='test'&&id!=='reference'){$(id).open=false;return;}if(id==='lab')state.lab.open=next;else state[id]=next;changed(false);if(id==='lab'&&next)lab();});
for(const [id,key]of [['base','a'],['shift-h','h'],['shift-k','k']])$(id).addEventListener(id==='base'?'change':'input',e=>{const n=Number(e.target.value);if(key==='a'?!C.bases.includes(n):!Number.isInteger(n)||Math.abs(n)>3)return;state.lab[key]=n;changed(false);lab();});
$('task-graph').addEventListener('click',e=>{const t=C.task(state.taskId),s=t.steps[state.stage];if(!t.graph||s?.kind!=='point')return;const p=P.coordinates($('task-graph'),e,t.graph);if(p){$('answer').value=p.map(E.formatNumber).join('; ');setDraft($('answer').value);check();}});
// Consume a standalone entry link once; later reloads resume the learner's
// current task instead of jumping back to the original lesson target.
if(!BOARD&&C.task(requestedTask)){save();const entryURL=new URL(location.href);entryURL.searchParams.delete('task');history.replaceState(null,'',entryURL.href);}
render();
adapter=window.LogCourseBoardAdapter.create({read:()=>state,write:value=>{state=value;render();}});
window.LogCourseApp={snapshot:()=>({state:C.clone(state),attempts:C.clone(saved),board:BOARD}),select};
})();
