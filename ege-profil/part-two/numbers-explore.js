// The workshop owns routes and proof records. Experiments use their own drafts
// and can only mark help, never award credit for solving a problem.
(function(root){
'use strict';
const labs=root.Profile19Experiments, drills=root.Profile19Techniques;
if(!labs||!drills)return;
const has=t=>!!(t&&Object.hasOwn(labs,t.id));
const html=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const picked=(i,j)=>Array.isArray(j)?j.includes(i):i===j;
const hot=(i,j)=>picked(i,j)?' class="x-hot"':'';
const h={
 row:s=>'<div class="x-row">'+s+'</div>',
 note:s=>'<p class="x-readout">'+html(s)+'</p>',
 frac:(a,b)=>'<span class="x-frac"><span>'+html(a)+'</span><span class="x-over">/</span><span>'+html(b)+'</span></span>',
 tiles:(arr,mark)=>h.row(arr.map((x,i)=>'<span class="x-token'+(picked(i,mark)?' x-hot':'')+'">'+html(x)+'</span>').join('')),
 btn:(key,label,on=false,off=false)=>'<button type="button" data-act="'+html(key)+'" class="x-key" aria-pressed="'+!!on+'"'+(off?' disabled':'')+'>'+html(label)+'</button>',
 table:(headers,rows,highlight)=>'<div class="x-table"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+html(x)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map((row,i)=>'<tr'+hot(i,highlight)+'>'+row.map(x=>'<td>'+html(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>',
 bars:(values,mark,labels)=>{
  const max=Math.max(...values,1);
  return '<div class="x-bars">'+values.map((v,i)=>'<div'+hot(i,mark)+'><b>'+html(v)+'</b><i style="height:'+Math.max(0,Number(v)||0)/max*108+'px"></i>'+(labels?'<small>'+html(labels[i])+'</small>':'')+'</div>').join('')+'</div>';
 }
};
const route=(t,mode='explore',detail='')=>'#work19/'+mode+'/'+t.id+(detail?'/'+encodeURIComponent(detail):'');
const link=(hash,text,primary=false)=>'<a class="'+(primary?'button':'chip')+'" href="'+hash+'">'+html(text)+'</a>';
const choiceKey=t=>'idea.v1.'+t.id;
const key=t=>'trial.v1.'+t.id;
const txt=(s,max=700)=>typeof s==='string'?s.slice(0,max):'';
const clone=o=>JSON.parse(JSON.stringify(o));
const mark=(t,a)=>{for(let i=0;i<3;i++)a.markHelp(t,i)};
const back=()=>'<a href="#work19">← Практикум №19</a>';
function pick(tasks,read,avoid){
 const pool=tasks.filter(t=>has(t)&&t.id!==avoid);
 const unseen=pool.filter(t=>!read(choiceKey(t))?.tried&&!read(key(t))?.opened);
 const fresh=unseen.filter(t=>!read('touched.'+t.id));
 const list=fresh.length?fresh:unseen.length?unseen:pool;
 return list[Math.floor(Math.random()*list.length)];
}
function firstMove(el,t,a){
 const l=labs[t.id],k=choiceKey(t),r=a.read(k)||{};
 const flip=typeof r.flip==='boolean'?r.flip:Math.random()<.5;
 const next=pick(a.tasks,a.read,t.id);
 const action=i=>'<button class="x-choice" data-route-choice="'+i+'">'+html(l.move[i])+'</button>';
 el.innerHTML='<div class="path">'+back()+link(route(next,'idea'),'Другое условие')+'</div>'+
  '<div class="x-lab x-blind"><p class="crumb">ЕГЭ №19 · первый ход</p><h1>Как догадаться?</h1>'+
  '<section class="box"><p class="condition-text">'+html(t.intro)+'</p><p class="question">'+html(t.parts[l.part].q)+'</p>'+
  '<label for="x-plan">Что можно узнать из условия? Запиши свой первый ход.</label>'+
  '<textarea rows="2" id="x-plan" maxlength="700" placeholder="Моя идея или короткий пример"></textarea>'+
  '<div class="line"><button data-options>Сравнить два хода</button>'+link(a.url(t,'solo',l.part),'Сразу решать')+'</div>'+
  '<div data-compare hidden><h2>Какой ход можно обосновать?</h2>'+action(flip?0:1)+action(flip?1:0)+
  '<div data-reply role="status"></div><div class="line" data-go></div></div></section>'+
  '<p class="mut" data-save>'+html(a.recall())+' Варианты ходов считаются помощью.</p></div>';
 const q=s=>el.querySelector(s),plan=q('#x-plan');
 plan.value=txt(r.plan);
 let tried=!!r.tried, choice=r.choice===0||r.choice===1?r.choice:-1;
 let priorPlan=plan.value;
 const store=()=>{
  const other=a.read(k);
  const text=plan.value===priorPlan&&other?txt(other.plan):plan.value;
  a.write(k,{plan:text,tried,choice,flip});priorPlan=plan.value;
 };
 plan.oninput=store;
 function options(restore){
  tried=true;if(!restore){store();mark(t,a)}
  q('[data-options]').parentElement.hidden=true;
  q('[data-compare]').hidden=false;
  if(!restore)q('[data-route-choice]').focus();
 }
 q('[data-options]').onclick=()=>options(false);
 function decide(btn,restore){
  const i=+btn.dataset.routeChoice;choice=i;if(!restore)store();
  const result=q('[data-reply]');
  result.className=i?'oops':'ok';
  result.textContent=l.move[2+i];
  for(const b of el.querySelectorAll('[data-route-choice]'))b.setAttribute('aria-pressed',String(b===btn));
  q('[data-go]').innerHTML=link(route(t),'Проверить на модели →',true)+link(a.url(t,'learn',l.part),'К решению по шагам');
  if(!i)result.insertAdjacentHTML('beforeend','<p><b>Здесь пригодится</b> · '+html(a.methods(t).join(' · '))+'</p>');
 }
 el.querySelectorAll('[data-route-choice]').forEach(btn=>btn.onclick=()=>decide(btn,false));
 if(tried){
  options(true);
  if(choice>=0)decide(q('[data-route-choice="'+choice+'"]'),true);
 }
}
function controls(l){
 return (l.controls||[]).map(([name,label,min,max,step=1],i)=>
  '<div class="x-control"><label for="x-slide-'+i+'">'+html(label)+' <b></b></label><div class="x-range">'+
  '<button type="button" class="quiet" data-step="-1" aria-label="Уменьшить · '+html(label)+'">−</button>'+
  '<input id="x-slide-'+i+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'">'+
  '<button type="button" class="quiet" data-step="1" aria-label="Увеличить · '+html(label)+'">+</button></div></div>').join('');
}
function field(answer,id,question){
 const yes=typeof answer==='string';
 return '<form autocomplete="off"><label class="question" for="'+id+'">'+html(question)+'</label><div class="answer">'+
  '<input id="'+id+'" placeholder="'+(yes?'Да или нет':'Целое число')+'" '+(!yes&&answer>=0?'inputmode="numeric"':'')+' maxlength="32">'+
  '<button type="submit">Проверить</button></div>'+(yes?'<div class="line"><button type="button" class="chip" data-yn="да">Да</button><button type="button" class="chip" data-yn="нет">Нет</button></div>':'')+'</form><div data-verdict role="status"></div>';
}
function bindField(box,answer,error,success,update){
 const input=box.querySelector('form input'),v=box.querySelector('[data-verdict]'),form=box.querySelector('form');
 input.oninput=()=>{v.className='';v.textContent='';update(input.value)};
 form.onsubmit=e=>{
  e.preventDefault();
  const raw=input.value.trim().toLowerCase().replace(/^−/,'-');
  const boolean=typeof answer==='string';
  const value=boolean?raw:Number(raw);
  const valid=boolean?['да','нет'].includes(raw):/^[+-]?\d+$/.test(raw)&&Number.isSafeInteger(value);
  v.className=valid&&value===answer?'ok':'oops';
  v.textContent=!valid?(boolean?'Ответь «да» или «нет».':'Введи одно целое число без единиц измерения.'):
   value===answer?success():error(value);
 };
 box.querySelectorAll('[data-yn]').forEach(b=>b.onclick=()=>{input.value=b.dataset.yn;input.oninput();form.requestSubmit()});
 return input;
}
function variant(box,t,selected,a){
 const names=a.methods(t).filter(m=>drills[m]);
 if(!names.length){box.hidden=true;return}
 const select=box.querySelector('select'),pane=box.querySelector('[data-mini]');
 select.innerHTML=names.map(m=>'<option>'+html(m)+'</option>').join('');
 if(names.includes(selected))select.value=selected;
 function mount(){
  const method=select.value,[ask,answer,hint,proof]=drills[method];
  pane.innerHTML=field(answer,'x-mini',ask)+'<div class="line"><button class="quiet" data-mini-hint>Нужен первый шаг</button><button class="chip" data-mini-proof>Разбор</button></div><div role="status" data-mini-msg></div>';
  const msg=pane.querySelector('[data-mini-msg]');
  pane.querySelector('[data-mini-hint]').onclick=()=>{msg.className='note';msg.textContent=hint};
  pane.querySelector('[data-mini-proof]').onclick=()=>{msg.className='note';msg.textContent=proof};
  bindField(pane,answer,v=>'Ответ «'+v+'» не подходит. '+hint,()=>{msg.textContent='';msg.className='';return 'Верно. '+proof},()=>{});
 }
 select.onchange=mount;mount();
}
// Only replay actual bounded controls and buttons. No persisted text is used as markup.
function experiment(el,t,a,detail){
 const l=labs[t.id],k=key(t),draft=a.read(k)||{},last=txt(detail,220);
 let selected='';
 try{selected=decodeURIComponent(last)}catch{}
 const origin=/^p([012])([slg]?)$/.exec(last);
 const requested=origin?Number(origin[1]):l.part;
 const prior=a.read(choiceKey(t));
 const problem=a.url(t,origin&&origin[2]!=='s'?'learn':'solo',requested)+(origin?.[2]==='g'?'/steps':'');
 const near=typeof root.MathTransfer?.open==='function';
 const next=pick(a.tasks,a.read,t.id);
 mark(t,a);
 const done=!!draft.done;
 let restoring=true;
 const trace=event=>{if(!restoring)root.MathExamBridge?.mark('work19:'+t.id+':model',event,
   {assisted:!!(step||tipIndex),proof:true})};
 el.innerHTML='<div class="path">'+back()+link(problem,'К задаче '+a.number(t)+' · '+a.letters[requested]+')')+'</div>'+
  '<div class="x-lab"><div class="x-head"><div><p class="crumb">Опыт к задаче '+a.number(t)+'</p><h1>'+html(t.title)+'</h1></div>'+
  '<div class="line"><button class="chip x-mobile" data-jump>К догадке ↓</button>'+link(route(t,'idea'),'Как догадаться?')+'</div></div>'+
  '<div class="x-layout"><section class="box x-board"><p class="condition-text">'+html(l.intro)+'</p>'+
  '<p class="question x-mobile">'+html(l.ask)+'</p><div class="x-controls">'+controls(l)+'</div><div class="x-figure"></div><div class="x-event" role="status"></div>'+
  '<div class="line noprint"><button class="quiet" data-tip>Подсказка к опыту</button><button class="chip" data-undo>Отменить ход</button><button class="chip" data-reset>Сбросить модель</button></div><div role="status" data-clue></div></section>'+
  '<div><section class="box x-hyp"><div class="line"><h2>Проверь догадку</h2><button class="chip x-mobile" data-return>К модели ↑</button></div>'+
  (txt(prior?.plan)?'<details><summary>Моя первая идея</summary><p>'+html(txt(prior.plan))+'</p></details>':'')+
  field(l.answer,'x-answer',l.ask)+
  '<label for="x-note">Почему это верно? Запиши довод или реши на бумаге.</label>'+
  '<textarea id="x-note" maxlength="700" rows="2" placeholder="Я заметил…"></textarea>'+
  '<div data-steps></div><div class="line"><button class="quiet" data-proof>Сверить доказательство по шагам</button></div>'+
  '<div class="line x-final">'+link(problem,'Решить задачу '+a.number(t)+' →',true)+link(a.url(t,'solo',3),'Новое условие без подсказок')+'</div></section>'+
  '<details class="box x-extra" '+(a.methods(t).includes(selected)?'open':'')+'><summary>Потренировать отдельный приём</summary><label>Приём<select></select></label><div data-mini></div></details></div></div>'+
  '<div class="line x-final">'+(near?'<button data-other class="quiet">Перенести идею на другую задачу</button>':'')+link(route(next,'idea'),'Найти первый ход в другой задаче')+'</div>'+
  '<p class="mut" data-save>'+html(a.recall())+' Опыт отмечается как помощь. Решение и повторение проверяются отдельно.</p></div>';
 const q=s=>el.querySelector(s),note=q('#x-note'),figure=q('.x-figure'),tip=q('[data-tip]'),clue=q('[data-clue]');
 q('[data-jump]').onclick=()=>{q('.x-hyp').scrollIntoView();q('#x-answer').focus({preventScroll:true})};
 q('[data-return]').onclick=()=>{q('.x-board').scrollIntoView();q('.x-head [data-jump]').focus({preventScroll:true})};
 if(near)q('[data-other]').onclick=()=>root.MathTransfer.open(19,t.id,'','near');
 variant(q('.x-extra'),t,selected,a);
 const ranges=Array.from(el.querySelectorAll('.x-control'));
 let s=clone(l.init),history=[],tipIndex=0,already=done,step=0,checked=false;
 let priorNote=txt(draft.note);
 const maxActions=512;
 const persist=()=>{
  const other=a.read(k);
  const text=note.value===priorNote&&other?txt(other.note):note.value;
  a.write(k,{opened:true,done:already||!!other?.done,note:text,value:q('#x-answer').value,history,step,tipIndex,checked});
  priorNote=note.value;
  a.write('recentTrial',t.id);
 };
 note.value=txt(draft.note);
 note.oninput=persist;
 const result=q('.x-hyp [data-verdict]');
 const input=bindField(q('.x-hyp'),l.answer,v=>{checked=true;persist();trace('help');return l.error(v,s)},()=>{
  already=true;checked=true;persist();trace('correct');
  return 'Верно. Проверь, объясняет ли твой довод все случаи.'+(t.id==='H1'?' Обоснование требует сверки.':'');
 },()=>{checked=false;persist()});
 input.value=txt(draft.value,32);
 const steps=q('[data-steps]'),proof=q('[data-proof]');
 function showStep(restore){
  const line=document.createElement('p');
  line.innerHTML='<b>'+String(step+1)+'.</b> '+html(l.proof[step]);
  steps.append(line);step++;
  if(step===l.proof.length){proof.hidden=true;steps.insertAdjacentHTML('beforeend','<p><b>Ответ · '+html(l.answer)+'</b></p>')}
  else proof.textContent='Следующий шаг · '+(step+1)+' из '+l.proof.length;
  if(!restore){line.setAttribute('tabindex','-1');line.focus({preventScroll:true});line.scrollIntoView({block:'nearest'});persist()}
 }
 proof.onclick=()=>{trace('step');showStep(false)};
 function draw(message='',focusKey){
  ranges.forEach((r,i)=>{
   const [name,,min,max]=l.controls[i],v=s[name];
   r.querySelector('b').textContent=v;
   r.querySelector('input').value=v;
   r.querySelector('[data-step="-1"]').disabled=v<=min;
   r.querySelector('[data-step="1"]').disabled=v>=max;
  });
  figure.innerHTML=l.view(s,h);
  if(focusKey!==undefined){
   const b=Array.from(figure.querySelectorAll('[data-act]')).find(b=>b.dataset.act===focusKey);
   if(b&&!b.disabled)b.focus({preventScroll:true});
  }
  q('.x-event').textContent=typeof message==='string'?message:'';
  tipIndex=0;tip.disabled=false;tip.textContent='Подсказка к опыту';clue.className='';clue.textContent='';
  checked=false;result.textContent='';result.className='';
  q('[data-undo]').disabled=!history.length;
 }
 function apply(evt,restore=false){
  if(!Array.isArray(evt))return;
  const [kind,n,v]=evt;
  if(!restore&&history.length>=maxActions){
   draw('История заполнена. Отмени ход или сбрось модель. Твой довод сохранится.');return;
  }
  const previous=JSON.stringify(s);
  let msg;
  if(kind==='slide'){
   const ctrl=Number.isInteger(n)&&l.controls?.[n];if(!ctrl)return;
   const [key,,min,max,step=1]=ctrl;
   if(!Number.isFinite(v)||v<min||v>max||Math.abs((v-min)/step-Math.round((v-min)/step))>1e-7)return;
   s[key]=v;
  }else if(kind==='act'&&typeof n==='string'&&l.act){
   if(restore){
    const host=document.createElement('div');host.innerHTML=l.view(s,h);
    if(!Array.from(host.querySelectorAll('button[data-act]')).some(b=>b.dataset.act===n&&!b.disabled))return;
   }
   msg=l.act(s,n);
  }else return;
  if(previous!==JSON.stringify(s))history.push(evt);
  if(!restore){draw(msg,kind==='act'?n:undefined);persist()}
 }
 function replay(items){
  history=[];s=clone(l.init);
  if(Array.isArray(items))for(const evt of items.slice(0,maxActions))apply(evt,true);
  draw();
 }
 figure.onclick=e=>{
  const b=e.target.closest('button[data-act]');
  if(b&&!b.disabled)apply(['act',b.dataset.act]);
 };
 ranges.forEach((r,i)=>{
  const slider=r.querySelector('input');
  slider.oninput=()=>apply(['slide',i,Number(slider.value)]);
  r.querySelectorAll('button').forEach(b=>b.onclick=()=>{slider.stepUp(Number(b.dataset.step));slider.oninput()});
 });
 q('[data-reset]').onclick=()=>{replay([]);persist()};
 q('[data-undo]').onclick=()=>{replay(history.slice(0,-1));persist()};
 function revealTip(){
  const hints=[].concat(l.hint(s));
  if(tipIndex>=hints.length)return;
  clue.className='note';
  const p=document.createElement('p');p.textContent=hints[tipIndex++];clue.append(p);
  tip.disabled=tipIndex>=hints.length;
  tip.textContent=tip.disabled?'Подсказка открыта':'Ещё подсказка';
 };
 tip.onclick=()=>{trace('hint');revealTip();persist()};
 replay(draft.history);
 if(Number.isInteger(draft.tipIndex))for(let n=0;n<Math.min(10,draft.tipIndex);n++)revealTip();
 if(Number.isInteger(draft.step))for(let n=0;n<Math.min(l.proof.length,draft.step);n++)showStep(true);
 if(draft.checked===true&&input.value)q('.x-hyp form').requestSubmit();
 restoring=false;
 persist();
}
function render(el,[mode,id,detail],a){
 const t=a.tasks.find(t=>t.id===id);
 if(!has(t))return false;
 if(mode==='explore')experiment(el,t,a,detail);
 else if(mode==='idea')firstMove(el,t,a);
 else return false;
 return true;
}
root.Profile19Explore={has,render,route,pick,key,helpers:h};
})(globalThis);
