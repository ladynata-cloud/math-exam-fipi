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
 const initial=()=>({notes:'',final:'',step:'',level:0,n:0,flags:[],steps:false,matched:false,shown:false,errors:0});
 function read(id){
  if(memory.has(id))return memory.get(id);
  let s=initial();
  try{
   const r=JSON.parse(localStorage.getItem(key(id)));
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
 function label(s){return s.matched?(s.level||s.steps||s.shown?'С опорой':s.errors?'Исправлено':'Самостоятельно'):s.shown?'Разобрано':s.notes||s.final||s.level||s.steps?'Начато':'Новая'}
 function choose(pool){
  const fresh=pool.filter(p=>label(read(p.id))==='Новая');
  const work=pool.filter(p=>!read(p.id).matched&&!read(p.id).shown);
  const a=fresh.length?fresh:work.length?work:pool;
  return a[Math.floor(Math.random()*a.length)];
 }
 function list(){
  t=null;
  const picked=bank.filter(p=>source&&p.from.includes(source));
  get('nav').innerHTML='';
  get('main').innerHTML='<section><h2 tabindex="-1" id="top">Какой ход попробовать?</h2><p>Выбери задачу по номеру. Запиши наблюдение и реши на бумаге. Если застрянешь, открой один вопрос. К разбору можно вернуться позже.</p><div class="row">'+button('mix','Дай случайную задачу',true)+(picked.length?button('near','По следам предыдущей задачи'):'')+'</div><div class="grid">'+bank.map(p=>'<button data-pick="'+p.id+'">'+p.id+'<small>'+label(read(p.id))+'</small></button>').join('')+'</div><small>Подписи относятся к ответу. Полноту решения проверь отдельно.</small></section><section><details id="catalog"><summary>Подобрать задачу по методу</summary><p>Здесь видны идеи решений. Для самостоятельной пробы выбери номер выше.</p><div class="methods">'+bank.map(p=>'<button data-pick="'+p.id+'">'+p.id+' · '+escape(p.method)+'</button>').join('')+'</div></details></section>';
  ui.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>pick(bank.find(p=>p.id===b.dataset.pick)));
  on('mix',()=>pick(choose(bank)));on('near',()=>pick(choose(picked)));
  dialog.scrollTop=0;focus('top');
 }
 function pick(task){
  t=task;state=read(t.id);
  if(state.n<0||state.n>t.steps.length)state.n=0;
  render('task');dialog.scrollTop=0;
 }
 function answerBox(isStep,question,field){
  const id=isStep?'part':'result';
  return '<form id="'+id+'Form"><p><label for="'+id+'">'+escape(question)+'</label></p><div class="row"><input type="text" id="'+id+'" value="'+escape(field)+'" autocomplete="off" maxlength="280" spellcheck="false"><button class="main" type="submit">'+(isStep?'Проверить шаг':'Проверить ответ')+'</button></div><div role="status"></div></form>';
 }
 function check(v,expected){
  const a=v.trim().toLowerCase(),b=String(expected).toLowerCase();
  if(!a)return 'Запиши ответ в поле.';
  if(b==='да'||b==='нет')return /^(да|нет)$/.test(a)?a===b?'':'Проверь вывод.':'Введи «да» или «нет».';
  if(course===18)return root.formatFeedback(a,b);
  const m=a.replace(/−/g,'-').match(/^([+-]?\d+)(?:[.,]0+)?$/);
  if(!m)return 'Здесь нужно целое число.';
  return BigInt(m[1])===BigInt(b)?'':'Число не совпало.';
 }
 function wire(step){
  const id=step?'part':'result',input=get('#'+id);
  if(!input)return;
  const form=get('#'+id+'Form'),msg=form.querySelector('[role=status]');
  input.oninput=()=>{
   state[step?'step':'final']=input.value;msg.textContent='';
   if(!step&&state.matched){state.shown=true;state.matched=false;get('#confirmed')?.remove()}
   save();
  };
  form.onsubmit=e=>{
   e.preventDefault();
   const row=step?t.steps[state.n]:null;
   state[step?'step':'final']=input.value;
   const expected=step?row[1]:t.answer;
   const error=check(input.value,expected);
   if(error){
    if(!step){state.matched=false;get('#confirmed')?.remove();if(input.value.trim())state.errors++}
    msg.textContent=error+(input.value.trim()?(step?' '+row[2]:state.level||state.steps?' Сверь последний переход с условием.':' Можно открыть один вопрос к первому ходу.'):'');
    save();return;
   }
   if(step){state.n++;state.step=''}else state.matched=true;
   save();render(step?'last':'confirmed');
  };
 }
 function render(anchor){
  const s=state;
  get('nav').innerHTML=button('menu','Все задачи')+button('next','Другая задача')+'<span class="meta">'+t.id+' · '+bank.length+' задач</span>';
  on('menu',list);on('next',()=>pick(choose(bank.filter(x=>x.id!==t.id))));
  const progress=s.steps?'<section><h3 tabindex="-1" id="guided">По шагам · '+s.n+' из '+t.steps.length+'</h3>'+
   t.steps.slice(0,s.n).map((row,i)=>'<div class="good" '+(i===s.n-1?'id="last" tabindex="-1"':'')+'><b>'+escape(row[0])+' '+escape(row[1])+'</b><br>'+escape(row[3])+'</div>').join('')+
   (s.n<t.steps.length?answerBox(true,t.steps[s.n][0],s.step):'<p>Теперь собери доводы и запиши итог ниже.</p>')+'</section>':'';
  const proof=s.shown||s.matched;
  get('main').innerHTML='<section><p id="task" tabindex="-1" class="prompt">'+escape(t.problem)+'</p>'+
   '<label for="plan">Что заметил? Как проверишь свою идею?</label><textarea id="plan" rows="3" placeholder="Мой первый ход…">'+escape(s.notes)+'</textarea>'+
   '<div class="row">'+(s.level<2&&!proof?button('hint',s.level?'Ещё подсказка':'Вопрос к первому ходу'):'')+(!s.steps&&!proof?button('walk','По шагам'):'')+'</div>'+
   (s.level?'<div id="clue" tabindex="-1" class="hint">'+escape(t.hint)+(s.level>1?'<br><br>'+escape(t.deeper):'')+'</div>':'')+'</section>'+
   progress+'<section>'+answerBox(false,t.ask,s.final)+
   (s.matched?'<div id="confirmed" class="good" tabindex="-1"><b>Ответ верен · '+label(s).toLowerCase()+'.</b> Проверь письменное обоснование по пунктам ниже.</div>':'')+
   '<small>Проверяется только ответ. '+(course===18?'Для объединения используй ∪ или слово «или».':'Построение и доказательство запиши на бумаге.')+'</small></section>'+
   (proof?'<section><h3 id="sample" tabindex="-1">'+escape(t.method)+'</h3><ol>'+t.proof.map(x=>'<li>'+escape(x)+'</li>').join('')+'</ol><p><b>Ответ для проверки поля</b> · '+escape(t.answer)+'</p>'+
     '<details id="other"><summary>Сравнить способы и проверить идею</summary><p>'+escape(t.other)+'</p></details></section>'+
     '<section class="checks"><h3>Проверяю своё доказательство</h3>'+t.checks.map((x,i)=>'<label><input type="checkbox" data-flag="'+i+'" '+(s.flags[i]?'checked':'')+'>'+escape(x)+'</label>').join('')+
     '<div class="row foot">'+button('more','Попробовать новую задачу',true)+button('again','Решить заново')+'</div><div id="askAgain" role="status"></div></section>':
     '<div class="row">'+button('show','Показать разбор')+'<small>Попытка будет отмечена «С опорой».</small></div>');
  get('#plan').oninput=e=>{s.notes=e.target.value;save()};
  on('hint',()=>{s.level++;save();render('clue')});
  on('walk',()=>{s.steps=true;save();render('guided')});
  on('show',()=>{s.shown=true;save();render('sample')});
  on('again',()=>{
   get('#askAgain').innerHTML='Стереть черновик этой задачи и скрыть разбор? <div class="row">'+button('reset','Начать заново')+button('cancel','Оставить')+'</div>';
   on('cancel',()=>{get('#askAgain').textContent='';focus('again')});
   on('reset',()=>{state=initial();memory.set(t.id,state);save();pick(t)});
  });
  on('more',()=>get('#next').click());
  ui.querySelectorAll('[data-flag]').forEach(b=>b.onchange=()=>{s.flags[Number(b.dataset.flag)]=b.checked;save()});
  wire(false);wire(true);focus(anchor);
 }
 function open(number,related='',id=''){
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
  if(selected)pick(selected);else list();
  get('#storage').textContent=failed?'Черновик доступен только до закрытия страницы.':'Черновики хранятся в этом браузере.';
 }
 root.MathTransfer={open};
 document.addEventListener('DOMContentLoaded',()=>{
  const id=new URLSearchParams(location.search).get('practice');
  if(id&&/^[PN](0[1-9]|1[0-6])$/.test(id))open(id[0]==='P'?18:19,'',id);
 });
})(globalThis);
