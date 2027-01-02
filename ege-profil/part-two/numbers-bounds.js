/* An accepted vector proves attainability, never optimality.
   Keep the first response and the guided proof separate from graded records. */
(function(root){
'use strict';
const bank=root.Profile19Extensions,original=root.Profile19Witness,tools=root.Profile19Explore?.helpers;
if(!bank||!original||!tools)return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const math=v=>esc(v).replace(/⟦([^|⟦⟧]+)\|([^⟦⟧]+)⟧/g,(_,p,q)=>'<span class="x-frac"><span>'+p+'</span><span class="x-over">/</span><span>'+q+'</span></span>');
const h={...tools,grid(rows,cols,active=[],marked=[]){
 return '<div class="bd-grid" role="img" aria-label="Поле '+rows+' на '+cols+'" style="--bd-cols:'+cols+'">'+Array.from({length:rows*cols},(_,i)=>'<i class="'+(marked.includes(i)?'marked':active.includes(i)?'on':'')+'"></i>').join('')+'</div>';
}};
const names={O:'Суммы и произведения',P:'Множества с запретами',G:'Таблицы, графы и покрытия',H:'Ходы и стратегии',N:'Делимость и дроби',C:'Цифры и коды',R:'Проверка утверждений',S:'Построения'};
const labels=['','Разминка','Основной','Сложный'];
const norm=x=>String(x).toLowerCase().replace(/ё/g,'е').trim();
function asNum(s){
 const v=root.Profile19Coach?root.Profile19Coach.integer(s):(/^[+-]?\d+$/.test(s)?s:null);
 return v!==null&&Number.isSafeInteger(Number(v))?Number(v):NaN;
}
const intText=s=>String(s??'').trim().replace(/[−–]/g,'-');
function parse(raw){
 const s=intText(raw);
 if(!s)return {error:'Сначала введи свой пример. Отделяй соседние числа пробелами.'};
 if(!/^[+-]?\d+(?:(?:\s*[,;]\s*|\s+)[+-]?\d+)*$/.test(s))return {error:'Вводи только целые числа через пробел. Скобки и знаки равенства не нужны.'};
 const v=s.split(/[\s,;]+/).map(Number);
 if(v.length>40||v.some(x=>Math.abs(x)>1000000))return {error:'Для этих примеров достаточно 40 чисел от −1 000 000 до 1 000 000.'};
 return {v};
}
const base='#work19/more';
const addr=(t,blind=false)=>base+'/'+t.id+(blind?'/solo':'');
const link=(href,x,main=false)=>'<a class="'+(main?'button':'chip')+'" href="'+href+'">'+esc(x)+'</a>';
const btn=(a,s,cl='chip')=>'<button type="button" class="'+cl+'" data-b="'+a+'">'+esc(s)+'</button>';
const limited=(s,n=700)=>typeof s==='string'?s.slice(0,n):'';
const mixed=(t)=>['construct','counter'].includes(t.dir);
const criterion=t=>mixed(t)?'Обоснование':'Оценка';
const key=(t,b=false)=>'bound.v1.'+t.id+(b?'.solo':'');
const origin=t=>!!t.source;
const menu=()=>link('#work19','← Практикум №19');
const oldLabel=(t,a)=>'№'+a.number(t.source)+a.letters[t.i];
const label=(t,a)=>origin(t)?oldLabel(t,a):'№'+(a.tasks.length+bank.indexOf(t)+1);
function legacy(a){
 return Object.entries(original).map(([id,spec])=>{
  const source=a.tasks.find(t=>t.id===id.slice(0,-1)),i=+id.slice(-1),p=source.parts[i];
  return {id,...spec,source,i,title:source.title,method:a.methods(source).join(' · '),level:source.level,story:source.intro,parts:[],ask:p.q,
   answer:p.answer,proof:p.proof,steps:p.steps.map(s=>[s[0],s[1],s[3]||s[2],s[4]]),hint:source.signal};
 });
}
const viewText=x=>String(x).replace(/(^|\s)-(\d)/g,'$1−$2');
const purpose=t=>mixed(t)||t.id==='F11'?'Проверка примера':'Достижимость';
function printItem(t,a){
 return '<article class="print-item"><b>'+label(t,a)+' · '+esc(t.title)+'</b><p>'+math(t.story)+'</p>'+t.parts.map((p,i)=>'<p>'+a.letters[i]+') '+math(p[0])+'</p>').join('')+'<p>'+a.letters[t.i??2]+') '+math(t.ask)+'</p><p>Обоснуй ответ и проверь свой пример по всем условиям.</p></article>';
}
function choose(list){return list[Math.floor(Math.random()*list.length)]}
function intro(){
 return '<a class="bd-banner noprint" href="'+base+'"><span><strong>Оценка + пример</strong><small>Ещё '+bank.length+' задач с пунктами а, б, в · проверка своего примера</small></span><b>К новым задачам →</b></a>';
}
function catalogue(el,a,all,group){
 const q=s=>el.querySelector(s),last=a.read('bound.last');
 const current=all.find(t=>t.id===last?.id),old=all.filter(origin);
 const flags=t=>[a.read(key(t)),a.read(key(t,true))].filter(Boolean);
 const finished=t=>flags(t).some(s=>s.complete===true),seen=t=>flags(t).length>0;
 const carry=a.read('bound.filter')||{};
 const pick=bank.filter(t=>!seen(t));
 const warm=pick.filter(t=>t.level===1);
 const starter=bank.filter(t=>t.level===1&&!mixed(t));
 const entry=starter.find(t=>!finished(t))||bank.find(t=>!finished(t))||starter[0];
 const due=bank.filter(t=>flags(t).some(s=>s.complete&&s.at&&Date.now()-s.at>259200000)&&!a.read(key(t,true))?.complete);
 el.innerHTML='<div class="path">'+menu()+link('#work19/explore/D1','Попробовать со стопками')+(root.Profile19Proof?link('#work19/proof','Как обосновать ответ?'):'')+'</div>'+
 '<section class="hero"><div><small>№19 · '+bank.length+' новых задач</small><h1>Оценка + пример</h1><p>36 задач на максимум и минимум. Ещё 12 — на проверку утверждений и построения.</p></div>'+
 link(addr(current||entry,!!current&&last.blind),current?'Продолжить '+label(current,a):'Начать с разминки',true)+'</section>'+
 '<div class="line">'+link(addr(choose(warm.length?warm:pick.length?pick:bank),true),'Задача без названия метода')+
 (due.length?link(addr(due[0],true),'Повторить через три дня · '+due.length):'')+
 btn('print','Печать подборки')+'</div>'+
 '<p class="bd-progress">Новые задачи с ответами и примером · '+bank.filter(finished).length+' из '+bank.length+' &nbsp; Примеры к прежним пунктам · '+old.filter(t=>flags(t).some(s=>s.vectorOK)).length+' из '+old.length+'</p>'+
 '<div class="tools"><label>Подборка<select data-group><option value="all">Все новые задачи</option><option value="max">Наибольшее значение</option><option value="min">Наименьшее значение</option>'+
 Object.entries(names).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+
 '<option value="old">Прежние пункты · '+old.length+'</option><option value="unfinished">Начатые задачи</option></select></label>'+
 '<label>Уровень<select data-lev><option value="">Любой</option>'+labels.slice(1).map((s,i)=>'<option value="'+(i+1)+'">'+s+'</option>').join('')+'</select></label>'+
 '<label>Сюжет или метод<input data-search type="search" maxlength="70" placeholder="Например, инверсии"></label></div>'+
 '<div class="line"><strong data-n role="status"></strong>'+btn('reset','Сбросить фильтры')+btn('old','Примеры к задачам 01–66')+'</div><div class="bd-list"></div>'+
 '<p class="mut">Авторские задачи, в том числе повышенной сложности. Проверяем числа и конструкции. Письменное доказательство обсуди с преподавателем.</p>';
 const set=q('[data-group]'),lev=q('[data-lev]'),search=q('[data-search]');
 set.value=group==='old'?'old':group==='new'?'all':carry.set||'all';if(!set.value)set.value='all';
 if(!group){lev.value=carry.level||'';search.value=limited(carry.q,70)}
 let result=[];
 function update(){
  const topic=set.value,words=norm(search.value).split(/\s+/);
  const list=topic==='old'?old:topic==='unfinished'?all.filter(t=>seen(t)&&!finished(t)):bank;
  result=list.filter(t=>{
   const text=norm([label(t,a),t.title,t.story,t.method,t.ask,...t.parts.map(p=>p[0])].join(' '));
   return (!lev.value||t.level===+lev.value)&&(['old','all','unfinished'].includes(topic)||topic===t.id[0]||topic===t.dir)&&words.every(w=>text.includes(w));
  });
  const stat=t=>finished(t)?'Ответы и пример ✓':flags(t).some(s=>s.vectorOK)?'Пример ✓':seen(t)?'Продолжить':'';
  q('[data-n]').textContent=result.length?'В подборке · '+result.length:'Не найдено. Попробуй другое слово или сними фильтры.';
  q('[data-b="print"]').hidden=!result.length;
  q('.bd-list').innerHTML=result.map(t=>'<article class="box"><small>'+label(t,a)+' · '+labels[t.level]+' · '+esc(stat(t))+'</small><a class="bd-title" href="'+addr(t)+'">'+esc(t.title)+'</a><p>'+esc(t.method)+'</p><a href="'+addr(t,true)+'">Самостоятельно →</a></article>').join('');
  a.write('bound.filter',{set:topic,level:lev.value,q:search.value});
 }
 q('[data-b="reset"]').onclick=()=>{set.value='all';lev.value='';search.value='';update()};
 q('[data-b="old"]').onclick=()=>{set.value='old';lev.value='';search.value='';update()};
 q('[data-b="print"]').onclick=()=>{el.parentElement.querySelector('.print-only').innerHTML=result.map(t=>printItem(t,a)).join('');root.print()};
 set.onchange=lev.onchange=search.oninput=update;update();
}
function lesson(el,t,a,blind){
 const k=key(t,blind),saved=a.read(k)||{},q=s=>el.querySelector(s);
 if(!origin(t))a.write('last',{more:t.id,blind});
 const prompts=[...t.parts,[t.ask,t.answer]],final=prompts.length-1,letter=i=>a.letters[origin(t)?t.i:i];
 const entry=i=>i<=final?prompts[i]:t.steps[i-final-1];
 const len=prompts.length+t.steps.length;
 const slots=Array.from({length:len},(_,i)=>{
  const x=saved.slots?.[i]||{},raw=limited(x.raw,40);
  return {raw,ok:!!x.ok&&match(raw,entry(i)[1]),assist:!!x.assist,shown:!!x.shown,first:limited(x.first,40)};
 });
 const r={slots,step:Number.isInteger(saved.step)&&saved.step>=0&&saved.step<len&&(!blind||saved.step<=final)?saved.step:0,help:!!saved.help,
  part0:limited(saved.part0,3600),part1:limited(saved.part1,3600),draft:limited(saved.draft,3600),plan:limited(saved.plan,800),vector:limited(saved.vector,420),model:!!saved.model,
  vectorOK:false,firstVector:limited(saved.firstVector,420),flip:typeof saved.flip==='boolean'?saved.flip:Math.random()<.5,
  at:Number(saved.at)||0,solution:!!saved.solution,sample:!!saved.sample,reason:!!saved.reason,record:!!saved.record,
  note:limited(saved.note,1400)};
 function match(x,target){
  const v=norm(intText(x));
  return ['да','нет'].includes(target)?v===target:asNum(v)===Number(target);
 }
 const validate=s=>{const p=parse(s);return p.error||t.check(p.v)};
 r.vectorOK=!!saved.vectorOK&&!validate(r.vector);
 const nextPool=bank.filter(x=>x!==t&&!a.read(key(x))&&!a.read(key(x,true)));
 const sameLevel=nextPool.filter(x=>x.level===t.level);
 const next=choose(sameLevel.length?sameLevel:nextPool.length?nextPool:bank.filter(x=>x!==t));
 const same=bank.filter(x=>x!==t&&x.id[0]===t.id[0]);
 const follow=same.find(x=>!a.read(key(x))&&!a.read(key(x,true)))||choose(same);
 const back=origin(t)?link(a.url(t.source,blind?'solo':'learn',t.i),'Вернуться к '+oldLabel(t,a)):menu();
 const pickPage=origin(t)?base+'/old':base;
 const number=label(t,a);
 const bound=mixed(t)?'Как обосновать ответ?':t.dir==='max'?'Почему больше нельзя?':t.dir==='min'?'Почему меньше нельзя?':'Почему границу нельзя улучшить?';
 const wasHelp=!!a.read(key(t,!blind))?.help||!!a.read('proof.help.'+(origin(t)?a.tasks.indexOf(t.source)+1:a.tasks.length+bank.indexOf(t)+1));
 const self=blind?'Самостоятельно':'С опорой по запросу';
 el.innerHTML='<div class="path">'+link(pickPage,'← Подборка')+back+'</div>'+
 '<div class="x-head"><div><p class="crumb">ЕГЭ 19 · задача '+number+' · '+self+'</p><h1>'+esc(t.title)+'</h1></div><div class="line">'+
 link(addr(t,!blind),blind?'Решать по шагам':'Самостоятельно')+btn('print','На бумаге')+'</div></div>'+
 '<section class="box bd-story"><p>'+math(t.story)+'</p><nav class="line" aria-label="Пункты задачи" data-tabs></nav></section>'+
 '<div class="bd-panes"><div><section class="box bd-active" data-active></section>'+
 '<section class="box bd-draft"><details data-plan><summary>Мой первый ход</summary><label>Что попробуешь и почему?<textarea rows="2" data-idea maxlength="800"></textarea></label></details>'+
 '<label>'+bound+'<textarea data-prooftext rows="3" maxlength="3600" placeholder="Запиши довод здесь или на бумаге"></textarea></label>'+
 '<p class="mut">Текст остаётся для сверки с учителем. Программа проверяет ответы и пример.</p><div data-checkpoint></div></section></div>'+
 '<section class="box bd-build"></section></div><section class="box bd-summary"></section>'+
 '<p class="mut" data-save></p>';
 el.parentElement.querySelector('.print-only').innerHTML=printItem(t,a);
 q('[data-b="print"]').onclick=()=>root.print();
 const prooftext=q('[data-prooftext]'),idea=q('[data-idea]');
 const mark=()=>{r.help=true;if(origin(t))a.markHelp(t.source,t.i)};
 let dirty=false;
 function save(){
  r.complete=slots.slice(0,prompts.length).every(x=>x.ok)&&r.vectorOK;
  if(r.complete&&!r.at)r.at=Date.now();
  a.write(k,r);
  q('[data-save]').textContent=a.recall()+(r.help?' Использована помощь.':wasHelp?' В другом режиме уже открывали помощь.':'');
  if(!dirty){a.write('bound.last',{id:t.id,blind});dirty=true}
 }
 function aim(node){if(!node)return;node.focus({preventScroll:true});node.scrollIntoView?.({block:'nearest'})}
 idea.value=r.plan;prooftext.value=r.draft;
 idea.oninput=()=>{r.plan=idea.value;save()};

 function tabs(){
  const panel=q('[data-tabs]');
  panel.innerHTML=prompts.map((p,i)=>'<button class="chip" data-part="'+i+'" '+(r.step===i?'aria-current="step"':'')+'>'+letter(i)+')'+(slots[i].ok?' ✓':'')+'</button>').join('')+
   (!blind?'<button class="chip" data-part="'+(final+1)+'" '+(r.step>final?'aria-current="step"':'')+'>'+criterion(t)+' · '+slots.slice(final+1).filter(x=>x.ok).length+'/'+t.steps.length+'</button>':'')+
   btn('witness',(mixed(t)?'Пример':'Достижимость')+(r.vectorOK?' ✓':''));
  panel.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{
   const i=+b.dataset.part;
   if(i>final){guide();return}r.step=i;show(true);
  });
  panel.querySelector('[data-b="witness"]').onclick=()=>{
   if(r.step<final){r.step=final;show()}
   if(q('.bd-build').hidden){q('[data-feedback]').className='note';q('[data-feedback]').textContent='Сначала проверь ответ на пункт в). Затем откроется поле для примера.';aim(q('#bd-answer'))}
   else aim(q('[data-vector]'));
  };
 }
 function guide(){
  if(blind)return;
  mark();
  const index=slots.findIndex((s,i)=>i>final&&!s.ok);
  r.step=index<0?final+1:index;show(true);
 }
 const targetLabel='Пункт '+letter(final)+')';
 function show(focus=false){
  const i=r.step,x=slots[i],part=i<=final,p=entry(i),binary=['да','нет'].includes(p[1]),last=i===final;
  const panel=q('[data-active]');
  const build=q('.bd-build'),opening=i<final;
  build.hidden=opening||(blind&&binary&&!x.ok);
  q('.bd-panes').classList.toggle('bd-start',opening);
  q('[data-prooftext]').parentNode.firstChild.nodeValue=opening?'Мой довод к пункту '+letter(i)+')':bound;
  q('[data-prooftext]').value=opening?r['part'+i]:r.draft;
  q('[data-prooftext]').oninput=()=>{r[opening?'part'+i:'draft']=prooftext.value;r.record=false;save();syncReview()};
  const jump=last?'К своему примеру':i===len-1?'Вернуться к ответу':part?'К пункту '+letter(i+1)+')':'Следующий шаг';
  const ask=part?'Пункт '+letter(i)+')':criterion(t)+' · шаг '+(i-final)+' из '+t.steps.length;
  const tip=p[2]||t.steps[0][2],solution=p[3]||t.proof;
  panel.innerHTML='<p class="crumb">'+ask+'</p>'+
   (!part?'<p>'+math(t.ask)+'</p><details><summary>Предыдущие шаги</summary>'+t.steps.map((z,j)=>j<i-final-1&&slots[final+1+j].ok?'<p>'+math(z[0])+' <b>'+esc(z[1])+'</b> '+math(z[3])+'</p>':'').join('')+'</details>':'')+
   (t.id==='D12'&&!part&&i===final+1?'<p>Пусть h — наибольшая высота. Для шести стопок получаем не больше h + (h − 4) + … + (h − 20) = 6h − 60 жетонов. Их должно быть 89.</p>':'')+
   '<form autocomplete="off"><label for="bd-answer" class="question">'+math(p[0])+'</label>'+
   '<div class="bd-answer"><input id="bd-answer" maxlength="40" placeholder="'+(binary?'Да или нет':'Целое число')+'" '+(binary||Number(p[1])<0?'':'inputmode="numeric"')+'><button>Проверить</button></div>'+
   (binary?'<div class="line">'+btn('да','Да')+btn('нет','Нет')+'</div>':'')+'</form>'+
   '<div data-feedback role="status"></div><div class="line" data-advance '+(x.ok?'':'hidden')+'>'+btn('next',jump,'')+'</div>'+
   (!blind?'<div class="line bd-gap">'+(last?btn('guide',bound):btn('tip','Подсказка'))+(last&&t.moves?btn('moves','Как догадаться?'):'')+btn('explain',last?'Сверить довод':'Объяснить шаг')+'</div><div data-coach></div>':'')+
   (x.first?'<small>Первый ответ · '+esc(x.first)+'</small>':'');
  const field=q('#bd-answer'),reply=q('[data-feedback]'),coach=q('[data-coach]');
  const reveal=(s,cl='note')=>{reply.className=cl;reply.innerHTML=math(s)};
  const correct=()=>{
   const text=last?'Ответ верный. Обоснование требует сверки. Проверь свой пример и довод.':blind?'Верно. Запиши, как это получилось.':'Верно. '+solution;
   if(last)q('.bd-build').hidden=false;
   reveal(text,'ok');q('[data-advance]').hidden=false;
  };
  field.value=x.raw;if(x.ok)correct();
  field.oninput=()=>{
   if(last&&blind&&binary)q('.bd-build').hidden=true;
   x.raw=field.value;x.ok=false;r.record=false;q('[data-advance]').hidden=true;
   reply.className='';reply.textContent='';save();tabs();summary();
  };
  for(const s of ['да','нет'])if(binary)q('[data-b="'+s+'"]').onclick=()=>{field.value=s;field.oninput();aim(field)};
  panel.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   const raw=intText(field.value),valid=binary?['да','нет'].includes(norm(raw)):Number.isSafeInteger(asNum(raw));
   if(!valid){reveal(binary?'Введи «да» или «нет».':'Нужно одно целое число.','oops');return}
   x.raw=field.value;if(!x.first){x.first=x.raw;const first=document.createElement('small');first.textContent='Первый ответ · '+x.first;panel.append(first)}
   x.ok=match(raw,p[1]);
   root.MathExamBridge?.mark('ege:19:more:'+t.id+':'+i,x.ok?'correct':blind?'neutral':'explanation',
     {proof:true,assisted:!!(x.assist||r.help||wasHelp)});
   if(x.ok)correct();
   else if(blind)reveal('Пока неверно. Проверь условие ещё раз или перейди к решению по шагам.','oops');
   else{
    mark();x.assist=true;
    if(last&&!mixed(t)&&!origin(t)){
     const impossible=t.dir==='max'?asNum(raw)>+p[1]:asNum(raw)<+p[1];
     reveal(impossible?'Для '+raw+' ограничения не выполнятся. '+t.steps[0][2]:'Границу '+raw+' можно улучшить. '+t.hint,'oops');
    }else reveal((binary?'Сверь вывод с условием. ':'Проверь результат '+raw+'. ')+tip,'oops');
   }
   save();tabs();summary();
  };
  q('[data-b="next"]').onclick=()=>{
   if(last){aim(q('[data-vector]'));return}
   r.step=i===len-1?final:i+1;show(true);
  };
  if(!blind){
   if(last)q('[data-b="guide"]').onclick=guide;
   else q('[data-b="tip"]').onclick=()=>{mark();x.assist=true;reveal(tip);save()};
   q('[data-b="explain"]').onclick=()=>{
    mark();x.shown=true;save();coach.innerHTML='<p class="note">'+math(solution)+'</p>';
   };
   const mb=q('[data-b="moves"]');
   if(mb)mb.onclick=()=>{
    mark();save();q('[data-plan]').open=true;
    coach.innerHTML='<h3>Какой первый ход можно обосновать?</h3>'+[r.flip?1:0,r.flip?0:1].map(n=>'<button class="x-choice" data-choice="'+n+'">'+math(t.moves[n])+'</button>').join('')+'<div role="status" data-choice-note></div>';
    coach.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
     const j=Number(b.dataset.choice),output=q('[data-choice-note]');
     output.className=j?'oops':'ok';output.innerHTML=math(t.moves[j+2]);
     coach.querySelectorAll('[data-choice]').forEach(n=>n.setAttribute('aria-pressed',String(b===n)));
    });
   };
  }
  save();tabs();summary();if(focus)aim(field);
 }
 function builder(){
  const panel=q('.bd-build');
  panel.innerHTML='<p class="crumb">'+targetLabel+' · '+purpose(t)+'</p><h2>'+math(t.ask)+'</h2>'+
   '<p>'+math(t.format)+'</p><form autocomplete="off"><label>Твой пример · целые числа через пробел'+
   '<input data-vector maxlength="420" type="text" autocomplete="off" placeholder="Например, 3 8 12"></label>'+
   '<div class="line"><button>Проверить пример</button>'+(!blind&&t.seed?btn('model',r.model?'Скрыть модель':'Открыть модель'):'')+'</div></form>'+
   '<div data-result role="status"></div><div data-live class="x-figure"></div>'+
   '<div data-tune></div><div data-tools class="line bd-gap"></div>'+
   (!blind?'<div class="line bd-gap">'+btn('hint','С чего начать пример?')+btn('sample','Разобрать один пример')+'</div><div data-clue></div>':'')+
   '<details class="bd-log"><summary>Моя первая попытка</summary><p data-attempt></p></details>';
  const list=q('[data-vector]'),msg=q('[data-result]'),live=q('[data-live]'),tune=q('[data-tune]'),controls=q('[data-tools]');
  list.value=r.vector;
  const showAttempt=()=>{q('[data-attempt]').textContent=r.firstVector||'Появится после проверки примера.'};
  const history=[];
  function verdict(error){
   msg.className=error?'oops':'ok';
   msg.innerHTML=error?math(error):t.id==='F11'?'В этом наборе из 21 карточки нет нужной четвёрки. Объясни, почему 22 карточки уже дают гарантию.':mixed(t)?'Пример проверен. Объясни, какой вывод он доказывает.':'Пример проверен. Он достигает границы. Осталось обосновать, почему её нельзя улучшить.';
   if(!error)msg.append(' Обоснование требует сверки.');
  }
  function draw(){
   const {v,error}=parse(list.value);
   live.innerHTML=tune.innerHTML=controls.innerHTML='';
   if(blind||!t.view||!r.model)return;
   if(!v)live.innerHTML='<p>'+esc(error)+'</p>';
   else{
    live.innerHTML=t.view([...v],h);
    tune.innerHTML='<p class="mut">Измени одно число или отредактируй всю строку.</p><div class="bd-controls">'+v.map((n,i)=>
     '<div><button type="button" aria-label="Уменьшить число '+(i+1)+'" data-change="'+i+'-" '+(n<=-1000000?'disabled':'')+'>−</button><b>'+n+'</b>'+
     '<button type="button" aria-label="Увеличить число '+(i+1)+'" data-change="'+i+'+" '+(n>=1000000?'disabled':'')+'>+</button></div>').join('')+'</div>';
    tune.querySelectorAll('[data-change]').forEach(b=>b.onclick=()=>{
     const action=b.dataset.change,pos=+action.slice(0,-1);
     v[pos]+=action.endsWith('+')?1:-1;change(v.join(' '));
     tune.querySelector('[data-change="'+action+'"]')?.focus({preventScroll:true});
    });
   }
   controls.innerHTML=btn('seed','Начальная раскладка')+(history.length?btn('undo','Отменить ход'):'');
   q('[data-b="seed"]').onclick=()=>change(t.seed.join(' '));
   const undo=q('[data-b="undo"]');if(undo)undo.onclick=()=>change(history.pop(),false);
  }
  function change(value,remember=true){
   if(remember&&r.vector!==value){history.push(r.vector);if(history.length>80)history.shift()}
   r.vector=list.value=value;r.vectorOK=false;r.record=false;msg.textContent='';msg.className='';
   draw();save();tabs();summary();
  }
  list.oninput=()=>change(list.value);
  const model=q('[data-b="model"]');
  if(model)model.onclick=()=>{
   mark();r.model=!r.model;model.textContent=r.model?'Скрыть модель':'Открыть модель';
   if(r.model&&!r.vector.trim())change(t.seed.join(' '));else{draw();save()}
  };
  panel.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   const {error,v}=parse(list.value);
   if(error){verdict(error);return}
   if(!r.firstVector)r.firstVector=list.value;
   r.vector=list.value;
   const why=t.check(v);
   r.vectorOK=!why;
   if(why&&!blind)mark();
   verdict(why&&blind?'Пример пока не подтверждён. Проверь каждое ограничение или перейди к решению по шагам.':why);
   showAttempt();save();tabs();summary();
  };
  if(!blind){
   q('[data-b="hint"]').onclick=()=>{
    mark();save();const p=parse(list.value);
    const feedback=p.v&&t.check(p.v);
    q('[data-clue]').innerHTML='<p class="note">'+(feedback?math(feedback)+' ':'')+math(t.hint)+'</p>';
   };
   q('[data-b="sample"]').onclick=()=>{
    mark();r.sample=true;save();
    q('[data-clue]').innerHTML='<div class="note"><b>Один подходящий пример</b><p>'+esc(viewText(t.witness.join(' ')))+'</p><p>'+math(t.explain||t.proof)+'</p></div>';
   };
  }
  if(r.vectorOK)verdict('');
  showAttempt();draw();
 }
 function syncReview(){
  const item=q('[data-reviewed-extra]');
  if(item)item.checked=r.record;
 }
 function summary(){
  const panel=q('.bd-summary'),n=slots.slice(0,final+1).filter(x=>x.ok).length;
  const allDone=n===final+1&&r.vectorOK;
  const doneSteps=slots.slice(final+1).filter(x=>x.ok).length;
  const wrong=slots.some((s,i)=>s.first&&!match(s.first,entry(i)[1]))||r.firstVector&&validate(r.firstVector);
  const help=r.help?'С опорой':wasHelp?'В другой попытке была помощь':wrong?'После исправления':'Без подсказок в этой попытке';
  panel.innerHTML='<h2>Сверка решения</h2><div class="bd-count">'+
   '<b>Ответы · '+n+' из '+(final+1)+'</b><b>Пример · '+(r.vectorOK?'проверен':'нужна проверка')+'</b>'+
   (!blind?'<b>Шаги · '+doneSteps+' из '+t.steps.length+'</b>':'')+'</div>'+
   (allDone?'<p class="ok">'+help+'. Ответы и пример проверены. '+(mixed(t)?'Объясни, почему твой пример решает вопрос.':'Отдельно сверь общий довод. Даже верный пример доказывает только достижимость.')+'</p>':'')+
   (allDone&&!origin(t)?'<div class="checks"><label><input type="checkbox" data-reviewed-extra>Я сверил доводы ко всем трём пунктам с разбором или с учителем</label></div>':'')+
   '<div class="line">'+(!blind||allDone?btn('compare','Сверить полное решение','quiet'):'')+
   (follow?link(addr(follow,true),'Другая задача этой темы'):'')+link(addr(next,true),'Задача без названия метода →',allDone)+'</div><div data-full></div>'+
   (root.Profile19Proof?.action(origin(t)?a.tasks.indexOf(t.source)+1:a.tasks.length+bank.indexOf(t)+1,'more'+t.id+(blind?'s':''))||'');
  const review=q('[data-reviewed-extra]');
  if(review){syncReview();review.onchange=()=>{r.record=review.checked;save()}}
  const compare=q('[data-b="compare"]');
  if(compare)compare.onclick=()=>{
   mark();r.solution=true;save();
   const s=q('[data-full]');
   s.innerHTML='<div class="note"><h3>'+esc(t.method)+'</h3>'+
    t.parts.map((p,i)=>'<p><b>'+letter(i)+') '+esc(p[1])+'.</b> '+math(p[3])+'</p>').join('')+
    '<p><b>'+targetLabel+'. '+esc(t.answer)+'.</b> '+math(t.proof)+'</p>'+
    '<p><b>Проверенный пример</b> · '+esc(viewText(t.witness.join(' ')))+'</p>'+
    (t.explain?'<p>'+math(t.explain)+'</p>':'')+
    (t.alt?'<details><summary>Посмотреть с другой стороны</summary><p>'+math(t.alt)+'</p></details>':'')+'</div>';
   compare.hidden=true;s.scrollIntoView?.({block:'nearest'});
  };
 }
 builder();show();
}
function render(container,[,id,mode],a){
 const all=[...bank,...legacy(a)];
 const t=all.find(x=>x.id===id);
 container.innerHTML='<div class="x-lab bd noprint"></div><div class="print-only"></div>';
 const el=container.firstElementChild;
 if(t)lesson(el,t,a,mode==='solo');
 else catalogue(el,a,all,id);
}
// Keep the two attempts separate. A result is complete only if the
// three answers AND the example belong to the same attempt.
function cards(read,offset){
 return bank.map((t,i)=>{
  const guided=read(key(t)),solo=read(key(t,true));
  const attempts=[guided,solo].filter(Boolean);
  const number=offset+i+1;
  const count=r=>r?.slots?.slice(0,3).filter(x=>x?.ok).length||0;
  const n=Math.max(count(guided),count(solo));
  const complete=attempts.some(x=>x.complete&&x.vectorOK&&count(x)===3);
  const reviewed=attempts.some(x=>x.complete&&x.record);
  const began=attempts.some(x=>x.help||x.vector||x.draft||x.part0||x.part1||x.plan||x.slots?.some(z=>z?.raw||z?.first||z?.ok));
  const help=attempts.some(x=>x.help)||!!read('proof.help.'+number);
  const tags=root.Profile19Coach?.methods(t)||[mixed(t)?'Конструкция':'Оценка и пример'];
  return {t,number,tags,group:names[t.id[0]],n,complete,reviewed,began,help,
   blind:count(solo)>count(guided)||!guided&&!!solo,
   example:attempts.some(x=>x.vectorOK)};
 });
}
root.Profile19Bounds={render,parse,intro,bank,cards,addr,printItem};
})(globalThis);
