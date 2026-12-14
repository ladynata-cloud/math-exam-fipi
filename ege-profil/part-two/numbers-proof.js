/* The student checks a single argument in the original problem, then changes
   the conditions. The notebook stores attempts, not grades for written work. */
(function(root){
'use strict';
const rows=root.Profile19ProofCases,extra=root.Profile19Extensions,base='#work19/proof';
if(!rows||!extra)return;
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
// The first 66 source questions use plain-text fractions. Only the
// numeric and single-variable forms present there should be stacked.
const fractionText=x=>String(x??'').replace(/\((\d+n \+ \d+)\)\/\((\d+n \+ \d+)\)/g,'⟦$1|$2⟧')
 .replace(/\b(\d+|p|N)\/(\d+|n|x|y|q|S)\b/g,'⟦$1|$2⟧');
const math=x=>esc(fractionText(x)).replace(/⟦([^⟦⟧|]+)\|([^⟦⟧|]+)⟧/g,(_,u,v)=>'<span class="x-frac"><span>'+u+'</span><span class="x-over">/</span><span>'+v+'</span></span>');
const norm=x=>String(x??'').toLowerCase().replace(/ё/g,'е').replace(/[−–]/g,'-').trim();
const clean=(x,n=80)=>typeof x==='string'?x.slice(0,n):'';
const button=(name,text,cl='chip',props='')=>'<button type="button" data-pf="'+name+'" class="'+cl+'" '+props+'>'+text+'</button>';
const link=(to,text,cl='chip')=>'<a class="'+cl+'" href="'+to+'">'+esc(text)+'</a>';
const deep=root.Profile19ProofLabs||{};
const path=n=>base+'/'+n;
const lab=n=>base+'/deep/'+n;
const fmt=n=>'№'+String(n).padStart(2,'0');
const accomplished=s=>s?.done||s?.previous>0;
const key=n=>'proof.v1.'+n;
const isDeep=n=>Object.prototype.hasOwnProperty.call(deep,n);
function info(row,a){
 const {n,part}=row;
 const t=a.tasks[n-1]||extra[n-1-a.tasks.length];
 const old=n<=a.tasks.length;
 return {row,n,part,t,source:old?a.url(t,'learn',part):'#work19/more/'+t.id,
  tryIt:old?'#work19/explore/'+t.id:'#work19/more/'+t.id,
  title:t.title,text:old?t.intro:t.story,ask:old?t.parts[part].q:part===2?t.ask:t.parts[part][0],
  tags:old?a.methods(t):[t.method],level:t.level,old};
}
const place=(p,a)=>fmt(p.n)+a.letters[p.part]+')';
function backTo(p,from,a){
 const ix=/^from([0-2])(s?)$/.exec(from);
 if(p.old&&ix)return a.url(p.t,ix[2]?'solo':'learn',+ix[1]);
 const more=/^more([A-Z]\d{1,3})(s?)$/.exec(from);
 if(more&&(p.old?more[1].slice(0,-1)===p.t.id&&root.Profile19Witness?.[more[1]]:more[1]===p.t.id))
  return '#work19/more/'+more[1]+(more[2]?'/solo':'');
 return p.source;
}
function action(n,from){
 const r=rows[n-1];if(!r)return '';
 return '<div class="pf-actions noprint">'+link(path(n)+'/'+from,'Проверить довод · '+fmt(n)+'абв'[r.part]+')')+
  (isDeep(n)?link(lab(n),deep[n].short+' →'):'')+'</div>';
}
function start(read){
 const n=rows.reduce((s,r)=>s+(accomplished(read(key(r.n)))?1:0),0);
 return link(base,'Проверить довод · '+n+' из '+rows.length,'pf-go');
}
function home(el,a,all){
 const records=new Map(all.map(p=>[p.n,a.read(key(p.n))]));
 const state=p=>records.get(p.n),due=p=>state(p)?.done&&!state(p).later&&Date.now()-state(p).finished>=3*86400000;
 const started=p=>!!state(p)?.started&&!state(p)?.done;
 const needs=p=>state(p)?.trouble&&!state(p).later;
 const priority=p=>due(p)?0:started(p)?1:!state(p)?.done?p.level+2:7;
 const recent=all.find(p=>p.n===a.read('proof.last'));
 const named=all.find(p=>p.n===67)||all[0];
 const first=all.find(due)||(recent&&started(recent)?recent:null)||all.find(started)||(!state(named)?.done?named:null)||
  all.slice().sort((p,q)=>priority(p)-priority(q))[0];
 const count=all.filter(p=>accomplished(state(p))).length;
 const address=p=>path(p.n)+(due(p)?'/review':'');
 el.innerHTML='<div class="path">'+link('#work19','← Практикум №19')+link('#work19/more/new','Оценка + пример')+'</div>'+
  '<section class="hero"><div><small>ПРАКТИКУМ №19 · '+count+' из '+all.length+'</small><h1>Какой довод верен?</h1>'+
  '<p>Найди ошибку, проверь один шаг и примени идею в новой задаче.</p></div>'+
  link(address(first),(due(first)?'Повторить без ответов':started(first)?'Продолжить':'Попробовать')+' '+fmt(first.n)+' →','button')+'</section>'+
  '<section class="pf-research"><h2>Четыре опыта с изменёнными условиями</h2><div class="pf-labs">'+
  Object.entries(deep).map(([n,t])=>'<a href="'+lab(n)+'"><small>'+fmt(n)+(accomplished(a.read(key('d'+n)))?' · пройдено':'')+'</small><b>'+esc(t.short)+' →</b></a>').join('')+'</div></section>'+
  '<div class="tools"><label>Номер, тема или метод<input type="search" data-find maxlength="75" placeholder="Например, 22 или остатки"></label>'+
  '<label>Сложность<select data-lev><option value="">Любая</option><option value="1">Разминка</option><option value="2">Основной</option><option value="3">Сложный</option></select></label>'+
  '<label>Моя работа<select data-progress>'+['Все задачи','Ещё не пробовал','Продолжить','Были ошибки или помощь','Пора повторить через три дня','Проверены три шага'].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></label>'+
  '<label>Выбор задачи<select data-blind><option value="0">С названиями методов</option><option value="1">Без названий методов</option></select></label></div>'+
  '<div class="line"><b data-count role="status"></b>'+button('clear','Сбросить')+button('print','Печать заданий')+'</div>'+
  '<div class="pf-catalog"></div><p class="mut" data-save>'+a.recall()+'</p>';
 const q=s=>el.querySelector(s);
 const controls=['find','lev','progress','blind'].map(s=>q('[data-'+s+']'));
 const [find,lev,progress,blind]=controls, saved=a.read('proof.filters');
 controls.forEach((x,i)=>{const v=clean(saved?.[i]);if(i===0||[...x.options].some(o=>o.value===v))x.value=v});
 let selection=[];
 function show(){
  const words=norm(find.value).replace(/^№\s*/,'').split(/\s+/);
  selection=all.filter(p=>{
   if(lev.value&&p.level!==Number(lev.value))return false;
   if(![true,!state(p)?.started,started(p),needs(p),due(p),state(p)?.done][+progress.value])return false;
   const hay=norm([p.title,p.text,p.ask,...p.tags].join(' '));
   return words.every(w=>/^\d+$/.test(w)?Number(w)===p.n:hay.includes(w));
  });
  q('[data-count]').textContent=selection.length?'В подборке · '+selection.length:'Здесь пока нет задач. Измени фильтр.';
  q('[data-pf="print"]').hidden=!selection.length;
  q('.pf-catalog').innerHTML=selection.map(p=>{
   const status=due(p)?'Пора повторить':state(p)?.later?'Повторено':state(p)?.done?(needs(p)?'С разбором':'Три шага ✓'):started(p)?'Продолжить':['','Разминка','Основной','Сложный'][p.level];
   return '<a href="'+address(p)+'"><small>'+place(p,a)+' · '+status+'</small><strong>'+esc(p.title)+'</strong>'+
    (blind.value==='1'?'':'<span>'+esc(p.tags.slice(0,2).join(' · '))+'</span>')+'</a>';
  }).join('');
  a.write('proof.filters',controls.map(e=>e.value));
 }
 controls.forEach(e=>e.oninput=show);
 q('[data-pf="clear"]').onclick=()=>{find.value='';controls.slice(1).forEach(e=>e.selectedIndex=0);show()};
 q('[data-pf="print"]').onclick=()=>{
  el.parentElement.querySelector('.print-only').innerHTML=selection.map(p=>sheet(p,a,Math.random()<.5)).join('');root.print();
 };
 show();
}
function sheet(p,a,flip){
 const {row:r}=p;if(r.lab)return '<article class="print-item"><b>'+esc(p.title)+'</b><p>'+math(p.text)+'</p>'+r.questions.map(x=>'<p>'+math(x[0])+'</p>').join('')+'</article>';
 return '<article class="print-item"><b>'+place(p,a)+' '+esc(p.title)+'</b><p>'+math(p.text)+' '+math(p.ask)+'</p><p>Какой довод верен? Объясни ошибку в другом.</p>'+
  (flip?[r.trap,r.ok]:[r.ok,r.trap]).map((x,i)=>'<p>'+'АБ'[i]+'. '+math(x)+'</p>').join('')+
  '<p>'+math(r.fix[0])+'</p><p>'+math(r.change[0])+'</p></article>';
}
function lesson(el,a,all,p,from){
 const r=p.row,L=!!r.lab,id=L?'d'+p.n:p.n;
 const questions=L?r.questions:[null,r.fix,r.change],len=questions.length;
 const q=s=>el.querySelector(s),qa=s=>[...el.querySelectorAll(s)];
 const saved=a.read(key(id))||{};
 let baseline=JSON.stringify(saved);
 let state;
 const blank=()=>({done:false,started:false,step:0,flip:Math.random()<.5,wrong:[],hint:[],seen:[],values:[],passed:[],note:'',first:'',trouble:false,check:[],board:{}});
 function restore(){
  const s=blank();
  for(const k of ['started','done','trouble','flip','later'])if(typeof saved[k]==='boolean')s[k]=saved[k];
  for(const k of ['wrong','hint','seen','passed','check'])if(Array.isArray(saved[k]))s[k]=saved[k].slice(0,len+1).map(x=>x===true);
  s.values=questions.map((_,i)=>clean(saved.values?.[i]));
  s.note=clean(saved.note,1300);s.first=clean(saved.first,1300);
  s.finished=Number(saved.finished)||0;s.previous=Number(saved.previous)||0;
  s.step=Math.max(0,Math.min(len,Number.isInteger(saved.step)?saved.step:0));
  if(saved.board&&typeof saved.board==='object')s.board=saved.board;
  let count=0;
  for(const [i,cur] of questions.entries()){
   const v=norm(s.values[i]);
   const valid=!cur?v===(s.flip?'1':'0'):typeof cur[1]==='number'?/^[-+]?\d+$/.test(v)&&Number(v)===cur[1]:v===cur[1];
   s.passed[i]=s.passed[i]===true&&valid&&i===count;if(s.passed[i])count++;
  }
  s.done=count===len;
  s.step=Math.min(s.step,count);
  return s;
 }
 state=restore();
 function fresh(){
  const prev=state;state=blank();state.first=prev.note||prev.first;state.previous=prev.finished;
 }
 if(from==='review'&&state.done&&state.finished&&Date.now()-state.finished>=259200000)fresh();
 function save(){
  if(JSON.stringify(a.read(key(id))||{})!==baseline){
   const panel=q('[data-conflict]');
   if(panel){
    panel.hidden=false;
    panel.innerHTML='<p>Задача изменилась в другой вкладке. Эта попытка пока не сохранена. Скопируй нужный текст перед загрузкой другой записи.</p>'+button('load','Загрузить сохранённую запись')+button('keep','Сохранить эту попытку вместо неё');
    const current=JSON.stringify(a.read(key(id))||{});
    q('[data-pf="keep"]').onclick=()=>{baseline=current;panel.hidden=true;save()};
    q('[data-pf="load"]').onclick=()=>lesson(el,a,all,p,from==='review'?'':from);
   }
   return false;
  }
  state.started=true;
  a.write(key(id),state);
  baseline=JSON.stringify(state);
  if(!L)a.write('proof.last',id);
  return true;
 }
 function support(){
  state.trouble=true;
  if(!L){
   if(p.old)a.markHelp(p.t,p.part);
   a.write('proof.help.'+p.n,true);
  }
 }
 const returnTo=backTo(p,from,a);
 const labels=L?r.labels:['Довод','Проверка','Новая задача'];
 const source=()=>'<p>'+math(p.text)+'</p>'+(L?'':'<p class="pf-question"><b>'+a.letters[p.part]+')</b> '+math(p.ask)+'</p>');
 function shell(){
  el.innerHTML='<div class="path">'+link(base,'Все доводы')+link(returnTo,from&&from!=='review'?'Вернуться к задаче '+fmt(p.n):'Решить '+fmt(p.n))+
   (L?link(path(p.n),'Проверить довод'):link(p.tryIt,p.old?'Опыт к задаче':'К модели и примеру'))+'</div>'+
   '<div class="pf-heading"><div><small>'+(L?'ОПЫТ К ЗАДАЧЕ '+fmt(p.n):'ПРОВЕРЬ ДОВОД · '+place(p,a))+'</small><h1>'+esc(p.title)+'</h1></div>'+
   button('print','На бумаге')+'</div><div data-conflict class="oops" role="alert" hidden></div><nav class="pf-steps" aria-label="Шаги работы"></nav>'+
   '<div class="pf-grid"><div><section class="pf-stem box"></section><div data-board></div></div>'+
   '<div class="box pf-main" tabindex="-1"></div></div><p class="mut" data-save>'+a.recall()+'</p>';
  el.parentElement.querySelector('.print-only').innerHTML=sheet(p,a,state.flip);
  q('[data-pf="print"]').onclick=()=>root.print();
  if(L)r.mount(q('[data-board]'),state.board,b=>{state.board=b;save()});
 }
 function writeNote(){
  return '<details class="pf-notes" '+(state.note?'open':'')+'><summary>Моё обоснование</summary>'+
   '<label>Напиши, почему твой вывод верен.<textarea rows="3" maxlength="1300" data-note placeholder="Из условия следует… Значит…"></textarea></label>'+
   '<small>Черновик для сверки с учителем. Текст программа не оценивает.</small></details>';
 }
 function answerInput(cur,i){
  const binary=['да','нет'].includes(cur[1]);
  return '<h2 id="pf-q">'+math(cur[0])+'</h2><form autocomplete="off">'+(binary?
   '<div class="line">'+['да','нет'].map(v=>button(v,v==='да'?'Да':'Нет','chip','aria-pressed="'+(state.values[i]===v)+'"')).join('')+'</div>':'')+
   '<div class="pf-form"><input aria-labelledby="pf-q" maxlength="40" placeholder="'+(binary?'Да или нет':'Целое число')+'" '+
   (binary||cur[1]<0?'':'inputmode="numeric"')+'><button type="submit">Проверить</button></div></form>';
 }
 function feedback(status,cl){
  q('[data-message]').innerHTML=status;q('[data-message]').className=status?cl:'';
 }
 function paint(focus=false){
  const i=state.step,cur=questions[i],choose=!L&&i===0,finish=i===len;
  const moves=state.flip?[r.trap,r.ok]:[r.ok,r.trap];
  const choice=state.flip?'1':'0';
  const stem=q('.pf-stem');
  if(!L&&i===2){
   stem.innerHTML='<small>ЗАМЕНИМ УСЛОВИЕ</small><p>Проверь, что осталось прежним и что теперь придётся доказывать заново.</p><details><summary>Исходная задача</summary>'+source()+'</details>';
  }else stem.innerHTML='<small>'+(L?'УСЛОВИЕ ОПЫТА':'УСЛОВИЕ')+'</small>'+source();
  q('.pf-steps').innerHTML=labels.concat('Итог').map((label,j)=>button('to'+j,(state.passed[j]?'✓ ':j<len?j+1+'. ':'')+label,'chip',(j===i?'aria-current="step" ':'')+(j>0&&!state.passed[j-1]?'disabled':''))).join('');
  const panel=q('.pf-main');
  function go(index){if(index>0&&!state.passed[index-1])return;state.step=index;save();paint(true)}
  qa('.pf-steps button').forEach((b,j)=>b.onclick=()=>go(j));
  function bindNote(){
   const note=q('[data-note]');if(!note)return;
   note.value=state.note;
   note.oninput=()=>{state.note=note.value;save()};
  }
  if(finish){
   const next=all.find(t=>t.n!==p.n&&!a.read(key(t.n))?.done&&(p.tags.some(v=>t.tags.includes(v))||t.old===p.old&&t.t.id[0]===p.t.id[0]))||
    all.find(t=>t.n!==p.n&&!a.read(key(t.n))?.done)||all[p.n%all.length];
   const checks=L?r.checks:['Могу объяснить ошибку в другом доводе.','Объяснил, почему ключевой шаг допустим.','Проверил вывод для изменённого условия.'];
   panel.innerHTML='<small>САМОПРОВЕРКА</small><h2>'+(state.trouble?'Шаги пройдены с разбором':'В этой попытке все ответы верны сразу')+'</h2>'+
    '<p>Осталось обосновать решение своими словами.</p>'+writeNote()+
    '<div class="pf-checks">'+checks.map((v,j)=>'<label><input type="checkbox" '+(state.check[j]?'checked':'')+'>'+esc(v)+'</label>').join('')+'</div>'+
    '<details class="pf-notes"><summary>Сверить обоснование</summary>'+ (L?math(r.proof):'<p>'+math(r.why)+'</p><p>'+math(r.fix[3])+'</p><p>'+math(r.change[3])+'</p>')+'</details>'+
    (state.first?'<details><summary>Мой предыдущий довод</summary><p class="pf-saved">'+esc(state.first)+'</p></details>':'')+
    '<div class="pf-actions">'+(!L&&isDeep(p.n)?link(lab(p.n),deep[p.n].short+' →','button'):'')+link(returnTo,'К исходной задаче')+link(path(next.n),'Следующий довод →','button')+'</div>'+
    '<p class="mut">При повторе ответы скроются, предыдущий довод останется для сравнения.</p>'+button('retry','Пройти заново');
   bindNote();qa('.pf-checks input').forEach((b,j)=>b.onchange=()=>{state.check[j]=b.checked;save()});
   q('[data-pf="retry"]').onclick=()=>{
    const prev=state;fresh();if(!save()){state=prev;return}shell();paint(true);
   };
  }else{
   const unpack=choose?'Какой довод верен?':cur[0];
   panel.innerHTML='<small>'+(L?'ШАГ '+(i+1)+' ИЗ '+len:['СРАВНИ','ПРОВЕРЬ КЛЮЧЕВОЙ ШАГ','ПРИМЕНИ ИДЕЮ'][i])+'</small>'+
    (choose?'<h2>'+unpack+'</h2><div class="pf-options">'+moves.map((v,j)=>button('pick'+j,'<b>'+'АБ'[j]+'</b><span>'+math(v)+'</span>','pf-choice','aria-pressed="'+(state.values[i]===String(j))+'"')).join('')+'</div>':answerInput(cur,i))+
    '<div role="status" aria-live="polite" data-message></div>'+
    '<div class="pf-actions" data-next>'+button('next',i===len-1?'Подвести итог →':labels[i+1]+' →','button')+'</div>'+
    '<div class="pf-actions" data-aid>'+button('hint','Подсказка')+(choose?'':button('reveal','Разобрать шаг'))+'</div>'+
    '<div data-explain></div>'+writeNote();
   bindNote();
   const answer=choose?r.why:cur[3],hint=choose?r.tip:cur[2];
   const input=q('.pf-form input'),picks=qa('.pf-choice');
   const explain=()=>{q('[data-explain]').innerHTML=(state.hint[i]?'<div class="note">'+math(hint)+'</div>':'')+
     (state.seen[i]?'<div class="note"><b>Разбор</b><p>'+math(answer)+'</p><p>Теперь запиши ответ сам.</p></div>':'')};
   const sync=()=>{
    const done=!!state.passed[i];q('[data-next]').hidden=!done;q('[data-aid]').hidden=done;
    if(input){input.readOnly=done;q('.pf-form button').hidden=done;qa('form [data-pf]').forEach(b=>b.disabled=done)}
    picks.forEach((b,j)=>{b.disabled=done;b.setAttribute('aria-pressed',String(state.values[i]===String(j)));b.classList.toggle('pf-bad',!done&&!!state.wrong[i]&&state.values[i]===String(j))});
    if(done){q('[data-explain]').innerHTML='';feedback('<b>Верно.</b> '+math(answer),'ok')}
    else explain();
   };
   function attempt(v){
    if(state.passed[i])return;
    if(!choose){
     const binary=['да','нет'].includes(cur[1]);
     if(binary?!['да','нет'].includes(v):!/^[-+]?\d+$/.test(v)||!Number.isSafeInteger(Number(v))){
      feedback(binary?'Выбери «Да» или «Нет».':'Запиши одно целое число.','note');return;
     }
    }
    state.values[i]=v;
    const ok=choose?v===choice:typeof cur[1]==='number'?Number(v)===cur[1]:v===cur[1];
    if(ok){
     state.passed[i]=true;
     if(!L&&i<2){if(p.old)a.markHelp(p.t,p.part);a.write('proof.help.'+p.n,true)}
     if(i===len-1){state.done=true;state.finished=Date.now();state.later=!!state.previous&&!state.trouble&&state.finished-state.previous>=259200000}
    }else{
     const again=state.wrong[i];state.wrong[i]=true;support();
     feedback((choose?'В этом рассуждении есть ошибка. ':'Ответ «'+esc(v)+'» не подходит. ')+math(hint),'oops');
     if(again&&!choose)state.seen[i]=true;
    }
    save();sync();
    if(ok){q('.pf-steps button[aria-current]').textContent='✓ '+labels[i];qa('.pf-steps button')[i+1].disabled=false;q('[data-pf="next"]').focus({preventScroll:true})}
   }
   if(input){
    input.value=state.values[i];input.oninput=()=>{state.values[i]=input.value;save();feedback('','')};
    q('.pf-main form').onsubmit=e=>{e.preventDefault();attempt(norm(input.value))};
    qa('form [data-pf]').forEach(b=>b.onclick=()=>{input.value=b.dataset.pf;attempt(input.value);qa('form [data-pf]').forEach(k=>k.setAttribute('aria-pressed',String(k===b)))});
   }else picks.forEach((b,j)=>b.onclick=()=>attempt(String(j)));
   q('[data-pf="hint"]').onclick=()=>{support();state.hint[i]=true;save();feedback('','');explain()};
   const reveal=q('[data-pf="reveal"]');
   if(reveal)reveal.onclick=()=>{support();state.seen[i]=true;save();feedback('','');explain()};
   q('[data-pf="next"]').onclick=()=>go(i+1);
   sync();
  }
  if(focus){panel.focus({preventScroll:true});panel.scrollIntoView?.({block:'start'})}
 }
 shell();paint();
}
function render(container,[,n,arg],a){
 const all=rows.map(r=>info(r,a));
 container.innerHTML='<div class="pf noprint"></div><div class="print-only"></div>';
 const el=container.firstElementChild;
 if(n==='deep'&&/^[1-9]\d{0,2}$/.test(arg)&&isDeep(arg)){
  const orig=all[Number(arg)-1],r=deep[arg];lesson(el,a,all,{...orig,row:r,text:r.story,title:r.title},'');
 }else if(/^[1-9]\d{0,2}$/.test(n)&&all[n-1])lesson(el,a,all,all[n-1],arg);
 else home(el,a,all);
}
root.Profile19Proof={render,action,start};
})(globalThis);
