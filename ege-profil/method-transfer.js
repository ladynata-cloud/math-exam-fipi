// Shared independent practice. No network, no automatic scoring of free-form proofs.
(function(root){
 'use strict';
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const style=`
 *{box-sizing:border-box} .sheet{font:17px/1.5 system-ui,sans-serif;color:#183541;overflow-wrap:anywhere;background:#f6f8f5;}
 header,nav,.row{display:flex;align-items:center;flex-wrap:wrap;gap:9px}
 header{background:#0a504c;color:white;padding:10px 16px;justify-content:space-between;position:sticky;top:0;z-index:1}
 nav{padding:14px 20px 0} h2,h3,p{margin:0 0 12px} h2{font-size:1.25em} h3{font-size:1.08em}
 button,input,textarea{font:inherit;border:1px solid #82a6a6;padding:9px 13px;border-radius:11px;color:inherit;max-width:100%;background:white;min-height:44px}
 button{cursor:pointer;line-height:1.25;color:#125551;font-weight:600}
 button.main{color:#fff;background:#09665b;border-color:#09665b}
 button:hover{box-shadow:0 0 0 2px #8acac0} :focus-visible{outline:3px solid #c8761f;outline-offset:2px}
 small,.meta{font-size:14px;color:#436261} .meta{font-weight:bold;letter-spacing:.04em}
 main{padding:14px 20px 24px} section{border:1px solid #cedfda;background:white;padding:17px;border-radius:16px;margin:0 0 12px}
 .prompt{font-weight:600;font-size:1.1em} .hint{background:#fff3d9;border-left:4px solid #d69c36;padding:11px;margin-top:10px}
 .good{border-left:4px solid #08796b;padding:12px;background:#e4f4ed;margin:10px 0}
 textarea{display:block;resize:vertical;width:100%;margin:5px 0 12px} input[type=text]{flex:1 1 10em;min-width:0}
 input[type=checkbox]{min-height:0;width:21px;height:21px;accent-color:#08796b;flex-shrink:0}
 .checks label{display:flex;gap:8px;align-items:flex-start;padding:7px 0}
 .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin:12px 0}
 .grid button{text-align:left} .grid small{display:block;font-weight:400} summary{cursor:pointer;color:#115e58;font-weight:600;padding:10px 0}
 .methods button{display:block;width:100%;margin-top:7px;text-align:left}
 [role=status]:not(:empty){padding-top:10px;font-weight:600;color:#864215}
 .foot{margin-top:12px} details p{margin-top:8px} ol{padding-left:24px} li{margin-bottom:8px}
 [tabindex]{scroll-margin-top:78px} [tabindex="-1"]:focus{outline:none}
 @media(max-width:480px){main,nav{padding:10px}section{padding:12px}header{padding:7px 10px}button,input,textarea{padding:9px 10px}.sheet{font-size:16px}.prompt{font-size:1.04em}header b{font-size:14px}}
 `;
 const memory=new Map();
 let dialog,ui,course,bank,t,state,source,failed=false,trigger;
 const get=selector=>ui.querySelector(selector);
 const key=id=>'mathexam.method-search.v1.'+id;
 const initial=()=>({notes:'',teacher:0,final:'',step:'',level:0,n:0,flags:[],steps:false,matched:false,shown:false,errors:0});
 function read(id){
  if(memory.has(id))return memory.get(id);
  let s=initial();
  try{
   const r=JSON.parse(localStorage.getItem(key(id)));
   if(id==='N09'&&r?.matched&&r.final?.trim()!=='1 3'&&!r.moves){
    r.matched=false;r.previous=true;r.shown=true;r.flags=[];r.teacher=0;
   }
   if(r&&typeof r==='object'&&Array.isArray(r.flags)&&Number.isInteger(r.n))s=Object.assign(s,r);
  }catch(e){failed=true}
  memory.set(id,s);return s;
 }
 function save(){
  try{localStorage.setItem(key(t.id),JSON.stringify(state))}
  catch(e){failed=true;if(get('#storage'))get('#storage').textContent='Черновик доступен только до закрытия страницы.'}
 }
 function button(id,label,main=false){return '<button type="button" id="'+id+'"'+(main?' class="main"':'')+'>'+label+'</button>'}
 function on(id,fn){const node=get('#'+id);if(node)node.onclick=fn}
 function focus(id){
  const el=get('#'+id);
  if(!el)return;
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest'});
 }
 function label(s){return s.matched?(s.level||s.steps||s.shown||s.byMethod?'С опорой':s.inSet||s.previous?'Повторно':s.errors?'Исправлено':'Самостоятельно'):s.shown?'Разобрано':s.inSet?'В диагностике':s.previous?'Повтор':s.notes||s.final||s.level||s.steps?'Начато':s.visited?'Просмотрено':'Новая'}
 function choose(pool){
  const fresh=pool.filter(p=>label(read(p.id))==='Новая');
  const work=pool.filter(p=>!read(p.id).matched&&!read(p.id).shown);
  const a=fresh.length?fresh:work.length?work:pool;
  return a[Math.floor(Math.random()*a.length)];
 }
 // A blind three-problem set has its own draft. Opening a worked example
 // must not overwrite that draft or count as an independent solution.
 const groups = {
  18:[[1,4,6,14,16,27,28,39,40],[2,8,9,11,12,13,25,26,33,34,35,36],[3,5,7,10,15,17,18,19,20,21,22,23,24,29,30,31,32,37,38]],
  19:[[3,5,6,10,13,14,15,21,22,23,24,25,26,29,30,31],[1,8,11,12,16,17,18,32],[2,4,7,9,19,20,27,28]]
 };
 const cache={};
 const roundKey=()=>key('set.'+course);
 function recall(){
  let a=cache[course];
  try{a=JSON.parse(localStorage.getItem(roundKey()))||a}catch(e){failed=true}
  if(Array.isArray(a?.items)&&a.items.length===3&&a.items.every(x=>bank.some(p=>p.id===x.id)))return a;
  return null;
 }
 function remember(a){
  cache[course]=a;
  try{localStorage.setItem(roundKey(),JSON.stringify(a))}
  catch(e){failed=true;if(get('#storage'))get('#storage').textContent='Сохраняется только до закрытия страницы.'}
 }
 function sortition(old){
  const used=old?.used||[];
  const items=groups[course].map(g=>{
   const pool=bank.filter(p=>g.includes(+p.id.slice(1)));
   const untouched=pool.filter(p=>!used.includes(p.id)&&label(read(p.id))==='Новая');
   const unseen=pool.filter(p=>!used.includes(p.id));
   const different=pool.filter(p=>!old?.items.some(x=>x.id===p.id));
   const task=choose([untouched,unseen,different,pool].find(x=>x.length));
   return {id:task.id,plan:'',answer:'',paper:false,earlier:used.includes(task.id)||label(read(task.id))!=='Новая',checked:[],teacher:false};
  });
  for(let i=2;i>0;i--){let k=Math.floor(Math.random()*(i+1));[items[k],items[i]]=[items[i],items[k]]}
  return {items,used:[...new Set([...used,...items.map(x=>x.id)])],done:false};
 }
 function round(old=recall(),replace=false){
  t=null;
  const a=(!old||replace)?sortition(old):old,done=a.done;
  const question=x=>bank.find(p=>p.id===x.id);
  if(!done)for(const x of a.items)if(label(read(x.id))!=='Новая')x.earlier=true;
  remember(a);
  get('nav').innerHTML=button('menu','Все задачи')+'<span class="meta">№'+course+' · Три задачи</span>';
  on('menu',list);
  function reason(x){return !x.answer.trim()?'Ответ пропущен':check(x.answer,question(x).answer)}
  const n=a.items.filter(x=>!reason(x)).length;
  const head=done?'Сверка работы':'Сначала реши все три задачи';
  const top=done?'<p>Верных ответов <b>'+n+' из 3</b>. '+(a.items.some(x=>x.earlier)?'Есть знакомые условия. ':'')+'Это проверка коротких ответов. Для каждой задачи отдельно сверь доводы.</p>':
   '<p>Работай на бумаге или здесь. Для каждой задачи запиши первый ход, объясни, почему он работает, и укажи ответ. Подсказки и решения появятся после сдачи.</p><small>Условия из разных разделов. Если задача знакома, это будет видно в итогах. Можно выйти и продолжить в этом браузере.</small>';
  get('main').innerHTML='<section><h2 tabindex="-1" id="roundtop">'+head+'</h2>'+top+'</section>'+
   a.items.map((x,i)=>{
    const q=question(x);
    const lead='<section><p class="meta">ЗАДАЧА '+(i+1)+' ИЗ 3'+(x.earlier?' · ЗНАКОМАЯ':'')+'</p><p class="prompt">'+escape(q.problem)+'</p>';
    if(!done)return lead+'<label>Первый ход и обоснование<textarea data-plan="'+i+'" maxlength="6000" rows="3" placeholder="Я заметил… Надо проверить…">'+escape(x.plan)+'</textarea></label>'+
     '<div class="checks"><label><input type="checkbox" data-paper="'+i+'" '+(x.paper?'checked':'')+'> Решение в тетради</label></div>'+
     '<label>'+escape(q.ask)+'<input style="display:block;width:100%;margin-top:7px" type="text" data-answer="'+i+'" maxlength="280" autocomplete="off" value="'+escape(x.answer)+'"></label></section>';
    return lead+'<p>'+escape(q.ask)+'</p><p>Мой ответ · '+escape(x.answer||'пропущен')+'</p>'+
     '<p class="'+(reason(x)?'hint':'good')+'">'+escape(reason(x)||'Ответ совпал.')+' <b>Эталон поля · '+escape(q.answer)+'</b></p>'+
     (x.plan?'<p style="white-space:pre-wrap">'+escape(x.plan)+'</p>':'')+
     '<p class="meta">'+(x.paper?'Есть запись в тетради':x.plan.trim()?'Есть запись в поле':'Обоснование не отмечено')+'</p>'+
     '<details><summary>Сверить рассуждение · '+q.id+'</summary><p><b>'+escape(q.method)+'</b></p><ol>'+q.proof.map(s=>'<li>'+escape(s)+'</li>').join('')+'</ol>'+
     '<div class="checks">'+q.checks.map((s,k)=>'<label><input type="checkbox" data-rubric="'+i+'-'+k+'" '+(x.checked[k]?'checked':'')+'>'+escape(s)+'</label>').join('')+
     '<label><input type="checkbox" data-talk="'+i+'" '+(x.teacher?'checked':'')+'> Обсудили доказательство с учителем</label></div></details>'+
     '<div class="row foot"><button data-review="'+i+'">Разобрать по шагам</button><button data-follow="'+i+'">Родственная задача</button></div></section>';
   }).join('')+
   (done?'<section><p id="quality" role="status"></p><p><small>Отметки ставишь ты. При смене набора сохраняется список встречавшихся заданий. Разбор этой тройки будет заменён.</small></p>'+button('newset','Взять три другие задачи')+'<div id="confirmSet"></div></section>':
    '<section><small>'+(course===18?'Для объединения множеств пиши «или» или ∪. ':'')+'До сдачи можно изменить любую запись.</small><div class="row foot">'+button('finish','Завершить работу',true)+'</div><div id="confirmSet" role="status"></div></section>');
  function quality(){
   if(get('#quality'))get('#quality').textContent='Все доводы сверены самостоятельно в '+a.items.filter(x=>(x.paper||x.plan.trim())&&question(x).checks.every((_,i)=>x.checked[i])).length+' из 3. Обсуждены с учителем · '+a.items.filter(x=>x.teacher).length+' из 3.';
  }
  quality();
  function connect(kind,cb){ui.querySelectorAll('[data-'+kind+']').forEach(b=>b.oninput=()=>{
   const [i,k]=b.dataset[kind].split('-').map(Number);cb(a.items[i],b,k);remember(a);quality();
   if(!done)get('#confirmSet').textContent='';
  })}
  connect('plan',(x,b)=>x.plan=b.value);connect('answer',(x,b)=>x.answer=b.value);
  connect('paper',(x,b)=>x.paper=b.checked);connect('rubric',(x,b,k)=>x.checked[k]=b.checked);
  connect('talk',(x,b)=>x.teacher=b.checked);
  function confirmSet(msg,fn){
   get('#confirmSet').innerHTML='<p class="foot">'+msg+'</p><div class="row">'+button('yes',done?'Заменить набор':'Сдать и открыть разбор',true)+button('no','Отмена')+'</div>';
   on('yes',fn);on('no',()=>{get('#confirmSet').textContent='';focus(done?'newset':'finish')});focus('yes');
  }
  on('finish',()=>{
   const skipped=a.items.filter(x=>!x.answer.trim()).length;
   confirmSet('Пропущено ответов · '+skipped+'. После сдачи изменить ответы нельзя.',()=>{
    a.done=true;
    a.items.forEach(x=>{
     const s=read(x.id);if(label(s)!=='Новая')x.earlier=true;
     s.inSet=true;
     try{localStorage.setItem(key(x.id),JSON.stringify(s))}catch(e){failed=true}
    });
    remember(a);round(a);
   });
  });
  on('newset',()=>confirmSet('Заменить разобранную тройку и её записи?',()=>round(a,true)));
  ui.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>pick(question(a.items[b.dataset.review])));
  ui.querySelectorAll('[data-follow]').forEach(b=>b.onclick=()=>follow(question(a.items[b.dataset.follow])));
  dialog.scrollTop=0;focus('roundtop');
 }
 // Use the stable task ID. A missing entry must never shift the remaining pairs.
 const mates={
  P01:'P39',P02:'P08',P03:'P21',P04:'P28',P05:'P31',P06:'P38',P07:'P37',P08:'P02',
  P09:'P12',P10:'P24',P11:'P33',P12:'P09',P13:'P34',P14:'P17',P15:'P24',P16:'P40',
  P17:'P18',P18:'P17',P19:'P20',P20:'P19',P21:'P22',P22:'P21',P23:'P15',P24:'P15',
  P25:'P26',P26:'P25',P27:'P28',P28:'P27',P29:'P30',P30:'P29',P31:'P32',P32:'P31',
  P33:'P34',P34:'P33',P35:'P36',P36:'P35',P37:'P38',P38:'P37',P39:'P40',P40:'P39',
  N01:'N32',N02:'N04',N03:'N20',N04:'N19',N05:'N21',N06:'N25',N07:'N09',N08:'N24',
  N09:'N28',N10:'N05',N11:'N24',N12:'N17',N13:'N21',N14:'N23',N15:'N25',N16:'N24',
  N17:'N18',N18:'N17',N19:'N04',N20:'N03',N21:'N13',N22:'N21',N23:'N14',N24:'N16',
  N25:'N15',N26:'N25',N27:'N28',N28:'N27',N29:'N30',N30:'N29',N31:'N25',N32:'N01'
 };
 function follow(task){
  const same=bank.filter(p=>p!==task&&p.id===mates[task.id]);
  const more=bank.filter(p=>p!==task&&task.from.some(id=>p.from.includes(id)));
  const present=recall()?.items.map(x=>x.id)||[];
  const outside=pool=>pool.filter(p=>!present.includes(p.id));
  const fresh=pool=>outside(pool).filter(p=>label(read(p.id))==='Новая');
  pick(choose([fresh(same),fresh(more),outside(same),outside(more),same,more,bank.filter(p=>p!==task)].find(p=>p.length)));
 }

 function list(){
  t=null;
  const picked=bank.filter(p=>source&&p.from.includes(source));
  const prev=recall();
  get('nav').innerHTML='';
  get('main').innerHTML='<section><h2 tabindex="-1" id="top">Какой ход попробовать?</h2><p>Выбери задачу по номеру. Запиши наблюдение и реши на бумаге. Если застрянешь, открой один вопрос. К разбору можно вернуться позже.</p><div class="row">'+button('diagnose',prev?(prev.done?'Итоги трёх задач':'Продолжить три задачи'):'Три задачи без подсказок',true)+button('mix','Случайная задача')+(picked.length?button('near','По следам предыдущей задачи'):'')+'</div><div class="grid">'+bank.map(p=>'<button data-pick="'+p.id+'">'+p.id+'<small>'+label(read(p.id))+'</small></button>').join('')+'</div><small>Подписи относятся к ответу. Полноту решения проверь отдельно.</small></section><section><details id="catalog"><summary>Подобрать задачу по методу</summary><p>Здесь видны идеи решений. Для самостоятельной пробы выбери номер выше.</p><div class="methods">'+bank.map(p=>'<button data-pick="'+p.id+'">'+p.id+' · '+escape(p.method)+'</button>').join('')+'</div></details></section>';
  ui.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
   const task=bank.find(p=>p.id===b.dataset.pick);
   if(b.closest('#catalog')&&!read(task.id).matched)read(task.id).byMethod=true;
   pick(task);save();
  });
  on('diagnose',()=>round());
  on('mix',()=>pick(choose(bank)));on('near',()=>pick(choose(picked)));
  dialog.scrollTop=0;focus('top');
 }
 function pick(task){
  t=task;state=read(t.id);
  if(!state.visited){state.visited=true;save()}
  if(state.n<0||state.n>t.steps.length)state.n=0;
  render('task');dialog.scrollTop=0;
 }
 function answerBox(isStep,question,field){
  const id=isStep?'part':'result';
  return '<form id="'+id+'Form"><p><label for="'+id+'">'+escape(question)+'</label></p><div class="row"><input type="text" id="'+id+'" value="'+escape(field)+'" autocomplete="off" maxlength="280" spellcheck="false"><button class="main" type="submit">'+(isStep?'Проверить шаг':'Проверить ответ')+'</button></div><div role="status"></div></form>';
 }
 function check(v,expected,step=false){
  const a=v.trim().toLowerCase(),b=String(expected).toLowerCase();
  if(!a)return 'Запиши ответ в поле.';
  if(b==='да'||b==='нет')return /^(да|нет)$/.test(a)?a===b?'':'Проверь вывод.':'Введи «да» или «нет».';
  if(course===18){
   return root.formatFeedback(a,b,step?root.parameterVariable(t,state.n):'a');
  }
  if(b==='1 3'){
   const moves=a.split(/(?:\s*[,;]\s*|\s+и\s+|\s+)/);
   if(!moves.every(x=>/^[134]$/.test(x)))return 'Укажи разрешённые ходы по отдельности, через пробел.';
   return moves.sort().join(' ')===b?'':'Проверь, какую позицию каждый ход оставляет сопернику.';
  }
  const m=a.replace(/−/g,'-').match(/^([+-]?\d+)(?:[.,]0+)?$/);
  if(!m)return 'Здесь нужно целое число.';
  return BigInt(m[1])===BigInt(b)?'':'Число не совпало.';
 }
 function retry18(step,input,row,expected,error,msg){
  const name=step?root.parameterVariable(t,state.n):'a';
  const raw=input.value.trim();
  if(!raw||root.parameterFormatError(raw,expected,name)){
   msg.textContent=error;
   return;
  }
  const key=step?'stepWrong':'finalWrong';
  const repeated=state[key]&&root.sameAnswer(raw,state[key],name);
  state[key]=raw;
  const attempts=step?'stepErrors':'errors';
  state[attempts]=(Number(state[attempts])||0)+1;
  msg.textContent=(repeated?'Получился тот же ответ. ':'')+error;
  if(step)msg.textContent+=' '+row[2];
  if(state[attempts]>=2){
   msg.textContent+=' '+root.parameterRetry(t,step?state.n:undefined);
   const actions=document.createElement('div');
   actions.className='row';
   actions.innerHTML=button('note'+(step?'Part':'Result'),'Проверить в черновике');
   actions.firstElementChild.onclick=()=>focus('plan');
   msg.appendChild(actions);
  }else if(!step)msg.textContent+=state.level||state.steps?' Сверь последний переход с условием.':' Можно открыть один вопрос к первому ходу.';
 }
 function wire(step){
  const id=step?'part':'result',input=get('#'+id);
  if(!input)return;
  const form=get('#'+id+'Form'),msg=form.querySelector('[role=status]');
  input.oninput=()=>{
   state[step?'step':'final']=input.value;msg.textContent='';
   if(!step&&state.matched){state.shown=true;state.matched=false;state.teacher=0;state.flags=[];ui.querySelectorAll('.checks input').forEach(e=>e.checked=false);if(get('#discussed'))get('#discussed').textContent='';get('#confirmed')?.remove()}
   save();
  };
  form.onsubmit=e=>{
   e.preventDefault();
   const row=step?t.steps[state.n]:null;
   state[step?'step':'final']=input.value;
   const expected=step?row[1]:t.answer;
   const error=check(input.value,expected,step);
   if(!step && input.value.trim()) root.MathExamBridge?.mark('profile:practice:'+t.id,error?'neutral':'correct',{
    assisted:!!(state.level||state.steps||state.shown||state.byMethod),corrected:state.errors>0,proof:true});
   if(error){
    if(course===18){
     if(!step){state.matched=false;get('#confirmed')?.remove()}
     retry18(step,input,row,expected,error,msg);
     save();return;
    }
    if(!step){state.matched=false;get('#confirmed')?.remove();if(input.value.trim())state.errors++}
    msg.textContent=error+(input.value.trim()?(step?' '+row[2]:state.level||state.steps?' Сверь последний переход с условием.':' Можно открыть один вопрос к первому ходу.'):'');
    save();return;
   }
   if(course===18&&step){state.stepErrors=0;state.stepWrong=''}
   if(step){state.n++;state.step=''}else{state.matched=true;if(t.id==='N09')state.moves=true}
   save();render(step?'last':'confirmed');
  };
 }
 function diagram(host,t){
  if(!host)return;
  const id=t.id,p2=id==='P02',p3=id==='P03',p5=id==='P05',p6=id==='P06';
  host.hidden=!(p2||p3||p5||p6);
  if(host.hidden){host.replaceChildren();return;}
  const pi=Math.PI,top=Math.SQRT2,l7=Math.log2(7),l12=Math.log2(12),l15=Math.log2(15);
  const cfg=p2?{
   title:'Почему вершина и концы дают разные ответы?',formula:'a = x² − x при −2 < x < 2',
   extra:'Оранжевая прямая a = 4 − x всегда даёт одну пару. Пустые кружки на параболе уже учтены на прямой.',
   stops:[[-.25,'−1/4'],[2,'2'],[6,'6']],initial:1,range:[-1,7],bounds:[-3.5,5.5,-1.5,7.5],
   xs:[-2,0,2,4],ys:[0,2,4,6],f:x=>x*x-x
  }:p3?{
   title:'Как корни покидают отрезок?',formula:'a = (x² − 2/x) / 3',
   extra:'Точка x = 0 исключена. По разные стороны от неё график уходит в разные стороны без ограничения.',
   stops:[[1,'1'],[5/3,'5/3'],[25/9,'25/9']],initial:1.3,range:[-1,3.5],bounds:[-2.4,3.4,-1.3,3.8],
   xs:[-2,-1,0,1,2,3],ys:[0,1,2,3],f:x=>(x*x-2/x)/3
  }:p5?{
   title:'Сколько раз волна достигает уровня?',formula:'a = sin x + cos x на [0; π]',
   extra:'Закрашенные концы входят в график. У общей вершины две ветви дают один и тот же x.',
   stops:[[-1,'−1'],[1,'1'],[top,'√2']],initial:1.2,range:[-1.4,1.7],bounds:[-.26,pi+.24,-1.58,1.9],
   xs:[0,pi/4,pi/2,3*pi/4,pi],xnames:['0','π/4','π/2','3π/4','π'],ys:[-1,0,1],f:x=>Math.sin(x)+Math.cos(x)
  }:{
   title:'Какие целые точки останутся?',formula:'a ≤ log₂(16 − (x − 2)²)',
   extra:'Считай целые точки на уровне и выше. Пунктир показывает непрерывный график. При x = −2 и x = 6 логарифма нет.',
   stops:[[l7,'log₂7'],[l12,'log₂12'],[l15,'log₂15'],[4,'4']],initial:3.7,range:[2.5,4.2],bounds:[-2.4,6.4,2.4,4.3],
   xs:[-2,-1,0,1,2,3,4,5,6],ys:[2.5,3,3.5,4],f:x=>Math.log2(16-(x-2)**2)
  };
  const num=n=>String(+n.toFixed(4)).replace('-','−').replace('.',',');
  const vals=cfg.stops.map(s=>s[0]);
  // Узлы ползунка включают точные критические уровни. Сравнения ведём до округления.
  const levels=[...new Set([...vals,...Array.from({length:Math.round((cfg.range[1]-cfg.range[0])*100)+1},(_,i)=>+(cfg.range[0]+i/100).toFixed(2))])].sort((a,b)=>a-b);
  host.innerHTML=`<details data-experiment>
   <summary>${cfg.title}</summary>
   <div style="margin:auto;max-width:570px">
   <b>${cfg.formula.replace(/</g,'&lt;')}</b>
   <svg role="img" viewBox="0 0 430 270" style="display:block;width:100%;max-height:41vh;margin:6px 0"></svg>
   <div class="row" style="flex-wrap:nowrap">
    <output style="font-weight:700;min-width:6em;color:#563399"></output>
    <input type="range" data-level aria-label="Уровень a" min="0" max="${levels.length-1}" step="1" style="min-width:0;width:100%;padding:0;accent-color:#6038a0">
   </div>
   <div class="row" style="gap:6px">${cfg.stops.map((s,i)=>`<button type="button" style="padding:7px 9px" data-stop="${i}" aria-label="Установить уровень ${s[1]}">${s[1]}</button>`).join('')}</div>
   <div class="good" aria-live="polite"><b>${p2?'Различных пар':p6?'Целых решений':'Различных корней'} — <span data-count></span></b><div data-reason></div></div>
   <small>${cfg.extra}</small>
   </div></details>`;
  const slider=host.querySelector('[data-level]'),svg=host.querySelector('svg');
  const [left,right,low,high]=cfg.bounds,X=x=>36+376*(x-left)/(right-left),Y=y=>15+218*(high-y)/(high-low);
  const teal='#00776c',violet='#6038a0',orange='#ba530f',ink='#15364b';
  const line=(x,y,u,v,c,w=1,d='none')=>`<line x1="${X(x)}" y1="${Y(y)}" x2="${X(u)}" y2="${Y(v)}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/>`;
  const dot=(x,y,fill,stroke,r=5)=>`<circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  const text=(x,y,s,c=ink)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="16" font-family="system-ui,sans-serif" font-weight="600">${s}</text>`;
  const {f}=cfg;
  function inverse(a,l,r){
   if(a===f(l))return l;
   if(a===f(r))return r;
   const up=f(r)>f(l);
   for(let i=0;i<58;i++){const mid=(l+r)/2;if((f(mid)<a)===up)l=mid;else r=mid;}
   return (l+r)/2;
  }
  function curve(l,r){
   const points=Array.from({length:241},(_,i)=>{const x=l+(r-l)*i/240;return X(x)+','+Y(f(x));});
   return `<polyline points="${points.join(' ')}" stroke="${p6?'#779d94':teal}" stroke-width="${p6?2:3.3}" stroke-dasharray="${p6?'5 4':'none'}" fill="none"/>`;
  }
  let base='<rect x="36" y="15" width="376" height="218" rx="5" fill="#f5f9f7"/>';
  cfg.xs.forEach((x,i)=>{
   base+=line(x,low,x,high,x===0&&!p6?'#93a9b4':'#dce7e5',1,p3&&x===0?'5 4':'none');
   base+=text(X(x),255,cfg.xnames?.[i]??num(x));
  });
  for(const y of cfg.ys)base+=line(left,y,right,y,!y?'#93a9b4':'#dce7e5')+text(17,Y(y)+5,num(y));
  base+=text(16,13,'a')+text(419,255,'x');
  if(p2)base+=line(5.5,-1.5,-3.5,7.5,orange,2.7)+curve(-2,.5)+curve(.5,2);
  if(p3)base+=curve(-2,-1)+curve(-1,inverse(high,-1,-.001))+curve(inverse(low,.001,3),3);
  if(p5)base+=curve(0,pi/4)+curve(pi/4,pi);
  if(p6){
   const r=Math.sqrt(16-2**low);
   base+=curve(2-r,2+r);
   for(const x of [-2,6])base+=dot(x,low,'white','#78959b',4.6);
  }
  function draw(a){
   const index=vals.indexOf(a),label=index<0?num(a):cfg.stops[index][1];
   slider.value=levels.indexOf(a);slider.setAttribute('aria-valuetext','a = '+label);
   host.querySelector('output').textContent='a = '+label;
   host.querySelectorAll('[data-stop]').forEach((b,i)=>{b.classList.toggle('main',i===index);b.setAttribute('aria-pressed',String(i===index));});
   let picture=base+line(left,a,right,a,violet,2.7,'9 4'),why='';
   const xs=[];
   if(p2){
    if(a===-.25)xs.push(.5);
    else if(a>-.25){
     const r=Math.sqrt(1+4*a);
     if(a<6)xs.push((1-r)/2);
     if(a<2)xs.push((1+r)/2);
    }
    picture+=dot(-2,6,'white',teal,7)+dot(2,2,'white',teal,7);
    picture+=dot(4-a,a,orange,'white',a===2||a===6?4:6);
    why=a<-.25?'Горизонталь ниже вершины. Остаётся только пара на y = 4.':
     a===-.25?'Касание даёт одну новую точку при x = 1/2. Плюс одна пара на y = 4.':
     a<2?'Две точки внутри параболы и ещё одна пара на y = 4.':
     a===2?'При x = 2 обе ветви дают пару (2, 4). Ещё одна пара — (−1, 1).':
     a<6?'Правый корень вышел за x = 2. Левый ещё даёт новую пару, а прямая даёт одну всегда.':
     a===6?'При x = −2 получается та же пара (−2, 4). Второй корень вне отрезка.':
     'Парабола больше не добавляет пар. Осталась точка прямой.';
   }else if(p3){
    picture+=dot(-2,5/3,teal,'white')+dot(3,25/9,teal,'white');
    if(a===1)xs.push(-1);
    if(a>1){if(a<=5/3)xs.push(inverse(a,-2,-1));xs.push(inverse(a,-1,-.001));}
    if(a<=25/9)xs.push(inverse(a,.001,3));
    why=a<1?'Слева от нуля уровень ниже минимума. Справа один корень.':
     a===1?'В x = −1 обе отрицательные ветви сходятся. Считаем один раз. Второй корень равен 2.':
     a<5/3?'Уровень пересекает две ветви при x < 0 и одну при x > 0.':
     a===5/3?'Левый корень x = −2 ещё входит. Есть ещё один отрицательный и один положительный корень.':
     a<25/9?'Левый корень уже за отрезком. По разные стороны от нуля осталось по одному корню.':
     a===25/9?'Корень x = 3 ещё входит. Второй корень между −1 и 0.':
     'Оба крайних корня вне отрезка. Остался только корень между −1 и 0.';
   }else if(p5){
    picture+=dot(0,1,teal,'white')+dot(pi,-1,teal,'white');
    if(a===top)xs.push(pi/4);
    else if(a>=-1&&a<top){
     if(a>=1)xs.push(inverse(a,0,pi/4));
     xs.push(a===-1?pi:inverse(a,pi/4,pi));
    }
    why=a< -1||a>top?'Уровень за пределами значений функции.':
     a===-1?'Правый конец x = π входит в отрезок. Других точек нет.':
     a<1?'Слева значения не меньше 1. Только убывающая ветвь доходит до этого уровня.':
     a===1?'Две разные точки — левый конец x = 0 и точка x = π/2.':
     a<top?'На каждой ветви по одной точке.':
     'Вершина общая. Получаем единственный корень x = π/4.';
   }else{
    for(let x=-1;x<=5;x++){
     const y=f(x);
     if(y>=a)xs.push(x);
     picture+=line(x,low,x,y,y>=a?'#86bfb2':'#d8e3e1',2);
     picture+=dot(x,y,y>=a?teal:'white',y>=a?'white':'#698185',6);
    }
    why=a>4?'Даже центральная точка ниже уровня.':a>l15?'Только x = 2 достигает уровня.':
     a>l12?'Подходят 1, 2 и 3. Точки 0 и 4 ниже уровня.':
     a>l7?'Подходят целые от 0 до 4. При равенстве с log₂12 крайние точки уже входят.':
     'Даже крайние точки x = −1 и x = 5 достигают уровня. Входят все семь.';
   }
   if(!p6)for(const x of xs){
    picture+=line(x,low,x,a,'#7358a6',1.4,'4 4')+dot(x,a,ink,'white',6);
   }
   const count=xs.length+Number(p2);
   svg.innerHTML=picture;svg.setAttribute('aria-label','Уровень a = '+label+'. '+why);
   const out=host.querySelector('[data-count]');out.dataset.count=String(count);out.textContent=count;
   host.querySelector('[data-reason]').textContent=why;
  }
  slider.oninput=()=>draw(levels[+slider.value]);
  host.querySelectorAll('[data-stop]').forEach((b,i)=>b.onclick=()=>draw(vals[i]));
  draw(cfg.initial);
 }

 function render(anchor){
  const s=state;
  get('nav').innerHTML=button('menu','Все задачи')+button('next','Другая задача')+(recall()?.done?button('returnSet','Итоги тройки'):'')+'<span class="meta">'+t.id+' · '+bank.length+' задач</span>';
  on('menu',list);on('returnSet',()=>round());on('next',()=>pick(choose(bank.filter(x=>x.id!==t.id))));
  const progress=s.steps?'<section><h3 tabindex="-1" id="guided">По шагам · '+s.n+' из '+t.steps.length+'</h3>'+
   t.steps.slice(0,s.n).map((row,i)=>'<div class="good" '+(i===s.n-1?'id="last" tabindex="-1"':'')+'><b>'+escape(row[0])+' '+escape(row[1])+'</b><br>'+escape(row[3])+'</div>').join('')+
   (s.n<t.steps.length?answerBox(true,t.steps[s.n][0],s.step):'<p>Теперь собери доводы и запиши итог ниже.</p>')+'</section>':'';
  const proof=s.shown||s.matched;
  const visible=s.level&&(course!==18||!s.hideClue);
  const aid18=course===18&&!proof&&(s.level||s.steps||s.byMethod)?'<small>В этой попытке уже была опора. После решения проверь себя на родственной задаче.</small>':'';
  get('main').innerHTML='<section><p id="task" tabindex="-1" class="prompt">'+escape(t.problem)+'</p>'+
   '<label for="plan">Что заметил? Как проверишь свою идею?</label><textarea id="plan" rows="3" placeholder="Мой первый ход…">'+escape(s.notes)+'</textarea>'+
   aid18+'<div class="row">'+(course===18&&s.level?button('toggleClue',visible?'Скрыть подсказку':'Вернуть подсказку'):'')+(s.level<2&&!proof?button('hint',s.level?'Ещё подсказка':'Вопрос к первому ходу'):'')+(!s.steps&&!proof?button('walk','По шагам'):'')+'</div>'+
   (visible?'<div id="clue" tabindex="-1" class="hint">'+escape(t.hint)+(s.level>1?'<br><br>'+escape(t.deeper):'')+'</div>':'')+'</section>'+
   (course===18&&(s.steps||proof||visible&&s.level===2)?'<section id="experiment"></section>':'')+
   progress+'<section>'+answerBox(false,t.ask,s.final)+
   (s.matched?'<div id="confirmed" class="good" tabindex="-1"><b>Ответ верен · '+label(s).toLowerCase()+'.</b> Обоснование требует сверки. Проверь письменное обоснование по пунктам ниже.</div>':'')+
   '<small>Проверяется только ответ. '+(course===18?'Для объединения используй ∪ или слово «или».':'Построение и доказательство запиши на бумаге.')+'</small></section>'+
   (proof?'<section><h3 id="sample" tabindex="-1">'+escape(t.method)+'</h3><ol>'+t.proof.map(x=>'<li>'+escape(x)+'</li>').join('')+'</ol><p><b>Ответ для проверки поля</b> · '+escape(t.answer)+'</p>'+
     '<details id="other"><summary>Сравнить способы и проверить идею</summary><p>'+escape(t.other)+'</p></details></section>'+
     '<section class="checks"><h3>Проверяю своё доказательство</h3>'+t.checks.map((x,i)=>'<label><input type="checkbox" data-flag="'+i+'" '+(s.flags[i]?'checked':'')+'>'+escape(x)+'</label>').join('')+
     '<label><input type="checkbox" id="teacher" '+(s.teacher?'checked':'')+'> Преподаватель прочитал решение <span id="discussed"></span></label><small>Это твоя отметка после разбора на уроке.</small>'+
     '<div class="row foot">'+button('similar','Родственная задача')+button('more','Попробовать новую задачу',true)+button('again','Решить заново')+'</div><div id="askAgain" role="status"></div></section>':
     '<div class="row">'+button('show','Показать разбор')+'<small>Попытка будет отмечена «С опорой».</small></div>');
  const date=()=>{if(get('#discussed'))get('#discussed').textContent=s.teacher?new Date(s.teacher).toLocaleDateString('ru-RU'):''};
  date();
  if(get('#teacher'))get('#teacher').onchange=e=>{s.teacher=e.target.checked?Date.now():0;save();date()};
  get('#plan').oninput=e=>{
   if(s.notes!==e.target.value&&proof){
    s.teacher=0;s.flags=[];date();
    ui.querySelectorAll('.checks input').forEach(b=>b.checked=false);
   }
   s.notes=e.target.value;save();
  };
  on('hint',()=>{root.MathExamBridge?.mark('profile:practice:'+t.id,'hint');s.level++;if(course===18)s.hideClue=false;save();render('clue')});
  if(course===18)on('toggleClue',()=>{s.hideClue=!s.hideClue;save();render(s.hideClue?'toggleClue':'clue')});
  on('walk',()=>{s.steps=true;save();render('guided')});
  on('show',()=>{root.MathExamBridge?.mark('profile:practice:'+t.id,'step');s.shown=true;save();render('sample')});
  on('again',()=>{
   get('#askAgain').innerHTML='Стереть черновик этой задачи и скрыть разбор? <div class="row">'+button('reset','Начать заново')+button('cancel','Оставить')+'</div>';
   on('cancel',()=>{get('#askAgain').textContent='';focus('again')});
   on('reset',()=>{state={...initial(),previous:true};memory.set(t.id,state);save();pick(t)});
  });
  on('similar',()=>follow(t));
  on('more',()=>get('#next').click());
  ui.querySelectorAll('[data-flag]').forEach(b=>b.onchange=()=>{s.flags[Number(b.dataset.flag)]=b.checked;save()});
  if(get('#experiment'))diagram(get('#experiment'),t);
  wire(false);wire(true);focus(anchor);
 }
 function open(number,related='',id='',mode=''){
  course=number;source=related;bank=root['MathTransfer'+course];
  if(!bank?.length)return;
  trigger=document.activeElement;
  if(!dialog){
   dialog=document.createElement('dialog');dialog.setAttribute('data-method-search','');
   dialog.style.cssText='box-sizing:border-box;width:min(760px,96vw);max-width:96vw;max-height:94dvh;padding:0;border:0;border-radius:18px;margin:auto;background:#f6f8f5;color:#183541;overflow:auto;overscroll-behavior:contain;box-shadow:0 12px 75px #1238';
   ui=dialog.appendChild(document.createElement('div')).attachShadow({mode:'open'});
   document.body.appendChild(dialog);
   dialog.onclose=()=>{if(trigger?.isConnected)trigger.focus({preventScroll:true})};
  }
  dialog.setAttribute('aria-label','Незнакомые задачи №'+course);
  ui.innerHTML='<style>'+style+'</style><div class="sheet"><header><b>№'+course+' · Ищу решение</b>'+button('close','Закрыть ×')+'</header><nav></nav><main></main><footer style="padding:0 20px 16px"><small id="storage"></small></footer></div>';
  on('close',()=>dialog.close());
  if(!dialog.open)dialog.showModal();
  const selected=bank.find(p=>p.id===id);
  const candidates=related?bank.filter(p=>p.from.includes(related)):[];
  if(mode==='near'&&candidates.length){
   const preferred=course===19&&({D6:'N32',B7:'N24',F4:'N19',E7:'N20',E5:'N28',G8:'N22',A7:'N29'})[related];
   pick(candidates.find(p=>p.id===preferred&&label(read(p.id))==='Новая')||choose(candidates));
  }
  else if(mode==='diagnose')round();
  else if(selected)pick(selected);else list();
  get('#storage').textContent=failed?'Черновик доступен только до закрытия страницы.':'Черновики хранятся в этом браузере.';
 }
 root.MathTransfer={open};
 document.addEventListener('DOMContentLoaded',()=>{
  const id=new URLSearchParams(location.search).get('practice');
  if((id==='mix18'||id==='mix19')&&root['MathTransfer'+id.slice(3)]?.length)open(Number(id.slice(3)),'','','diagnose');
  else if(id&&/^[PN]\d{2}$/.test(id)){
   const n=id[0]==='P'?18:19;
   if(root['MathTransfer'+n]?.some(x=>x.id===id))open(n,'',id);
  }
 });
})(globalThis);
