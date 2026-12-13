/* Local experiments. Moving a point preserves the student's camera angle. */
(function(root){
'use strict';
const n=x=>String(Math.round(x*100)/100).replace('-', '−').replace('.', ',');
const sign=x=>x<0?'тупой':x>0?'острый':'прямой';
const experiments=[
 {
  short:'Знак и угол',title:'Когда угол станет прямым?',
  intro:'Даны точки O(0; 0; 0), A(3; 1; 0) и B(t; 3; 2). При каком значении t векторы [[OA]] и [[OB]] перпендикулярны?',
  param:'t',min:-4,max:4,step:.5,start:2,target:-1,
  scene:()=>({points:{O:[0,0,0],A:[3,1,0],B:[2,3,2],X:[-4,3,2],Y:[4,3,2]},hidden:['X','Y'],faces:[],arrows:[['O','A'],['O','B']],axes:true}),
  change:(p,t)=>{p.B[0]=t;},right:[['A','O','B']],
  readout:t=>{const v=3*t+3;
   return {v,scale:15,main:'Скалярное произведение векторов [[OA]] и [[OB]] равно '+n(v),note:'Угол AOB '+sign(v)+'. Его величина '+(v===0?'равна 90°':'примерно '+n(Math.acos(v/Math.sqrt(10*(t*t+13)))*180/Math.PI)+'°')+'.'};},
  feedback:t=>t===0?'Первая координата B обнулилась. Но вторые координаты всё ещё дают 1 · 3. Чем компенсировать их вклад?':t>-1?'Произведение положительно. Попробуй уменьшить первую координату B.':'Произведение отрицательно. Увеличь t и поймай момент смены знака.',
  prompt:'Для проверки сдвинь B по обе стороны от найденного положения.',
  discovery:'Скалярное произведение векторов [[OA]] и [[OB]] равно 3t + 3. Оно обращается в нуль при t = −1. Длины обоих векторов положительны, поэтому знак скалярного произведения совпадает со знаком косинуса. Если t меньше −1, угол тупой. Если больше −1, острый.',
  task:'Пусть теперь A(3; 2; 0), B(t; 3; 2). При каком t угол AOB прямой?',
  answer:-2,hint:'Вторые координаты теперь дают 2 · 3. Как получить противоположное число из 3t?',why:'3t + 6 = 0, поэтому t = −2.',
  href:'#v7',lesson:'Скалярное произведение'
 },
 {
  short:'Точка на ребре',title:'Подойдёт ли середина ребра?',
  intro:'В пирамиде SABC угол ABC прямой. AB = 15, BC = 20, AC = 25. Ребро SB перпендикулярно основанию, SB = 9. Выбери T на AC так, чтобы угол BTS стал линейным углом при ребре AC.',
  param:'AT',min:1,max:24,step:.5,start:12.5,target:9,
  scene:()=>({points:{A:[0,0,0],B:[9,12,0],C:[25,0,0],S:[9,12,9],T:[12.5,0,0]},faces:[['A','B','C'],['A','B','S'],['C','S','A'],['B','C','S']],segments:[['B','T'],['S','T']],angles:[['A','B','C'],['S','B','C']]}),
  change:(p,t)=>{p.T[0]=t;},right:[['B','T','C'],['S','T','A']],
  readout:t=>{const v=25*(9-t),h=Math.hypot(t-9,12);
   return {v,scale:375,main:'Скалярное произведение векторов [[TB]] и [[AC]] равно '+n(v),note:'Угол BTC '+sign(v)+'. Длина BT '+(v?'≈ ':'= ')+n(h)+'.'};},
  feedback:t=>t===12.5?'Медиана делит AC поровну. Но AB и BC различны, поэтому медиана из B не является высотой. Включи вид сверху и попробуй укоротить BT.':t>9?'Угол BTC тупой. Сдвинь T к A и проверь, уменьшается ли BT.':'Угол BTC острый. Сдвинь T в сторону C, чтобы получить прямой угол.',
  prompt:'Поверни пирамиду. Проверь, почему оба перпендикуляра встречают AC в одной точке.',
  discovery:'Из подобия ABT и ACB для высоты BT получаем AT = AB² / AC = 9. По площади BT = AB · BC / AC = 12. Отрезок BT — проекция ST, поэтому по теореме о трёх перпендикулярах ST ⊥ AC. Теперь оба луча перпендикулярны AC, и угол BTS — искомый линейный угол.',
  task:'В такой же пирамиде сохрани основание, но возьми SB = 8. Чему теперь равен тангенс линейного угла?',
  answer:'2/3',hint:'Найди противолежащий и прилежащий катеты в прямоугольном треугольнике SBT. При изменении SB длина BT осталась прежней.',why:'Точка T не сдвинулась. Тангенс равен SB / BT = 8/12 = 2/3.',
  href:'#v10',lesson:'Перпендикулярность в пространстве'
 },
 {
  short:'Нормаль',title:'Один прямой угол уже есть. Хватит?',
  intro:'Даны точки O(0; 0; 0), A(2; 1; 0), B(0; 2; 2) и N(1; −2; t). При любом t прямые ON и OA перпендикулярны. При каком t прямая ON перпендикулярна плоскости OAB?',
  param:'t',min:-3,max:4,step:.5,start:0,target:2,
  scene:()=>({points:{O:[0,0,0],A:[2,1,0],B:[0,2,2],N:[1,-2,0],X:[1,-2,-3],Y:[1,-2,4]},hidden:['X','Y'],faces:[],segments:[['O','A'],['O','B'],['A','B']],arrows:[['O','N']],shade:['O','A','B'],angles:[['A','O','N']]}),
  change:(p,t)=>{p.N[2]=t;},right:[['B','O','N']],
  readout:t=>{const v=2*t-4;
   return {v,scale:10,main:'Скалярное произведение векторов [[ON]] и [[OB]] равно '+n(v),note:'Угол NOA прямой. Угол NOB '+sign(v)+'.'};},
  feedback:t=>t<2?'Угол NOA прямой, но угол NOB тупой. Увеличь третью координату точки N и сравни углы.':'Угол NOB уже острый. Уменьши t. Какой угол остаётся прямым?',
  prompt:'Сдвинь N выше. Какой из двух прямых углов исчезнет?',
  discovery:'Скалярное произведение векторов [[ON]] и [[OA]] равно 2 − 2 = 0. Для векторов [[ON]] и [[OB]] оно равно −4 + 2t. При t = 2 прямая ON перпендикулярна двум пересекающимся прямым OA и OB, значит, и плоскости OAB.',
  task:'При каком t вектор с координатами {−3; 6; t} тоже перпендикулярен плоскости OAB?',
  answer:-6,hint:'Первые две координаты умножили на −3. Что нужно сделать с третьей?',why:'Получаем −3 · (1, −2, 2) = (−3, 6, −6). Векторы противоположно направлены и перпендикулярны одной плоскости.',
  href:'#c5',lesson:'Как найти нормаль'
 }
];
function mount(el,notation){
 let index=0,plot,model,trial=null,found=false,dead=false;
 let value=0,answer='',checked=false;
 const doc=el.ownerDocument||root.document;
 const locked=()=>dead||!!doc?.documentElement?.hasAttribute('data-space-readonly');
 function announce(){
  const Event=doc?.defaultView?.CustomEvent||root.CustomEvent;
  if(!locked()&&doc&&Event)doc.dispatchEvent(new Event('me-space-interaction'));
 }
 const expression=v=>typeof v==='string'&&v.length<=90&&/^[0-9\s.,+−*/^()²³⋅×·∙∶:÷⁄√πsqrtpiкорень-]*$/iu.test(v)?v:'';
 const $=s=>el.querySelector(s);
 const button=(key,label,cls='')=>'<button type="button" class="'+cls+'" data-vl="'+key+'">'+label+'</button>';
 const fmt=x=>experiments[index].param+' = '+n(x);
 function show(){
  if(dead)return;
  plot?.destroy();trial=null;found=false;
  const a=experiments[index];model=a.scene();value=a.start;answer='';checked=false;
  el.innerHTML=`<div class="v-lab">
  <style>
  .v-lab .vl-adjust{padding:10px 5px 0}
  .v-lab input[type=range]{accent-color:var(--teal);min-height:36px;border:0;padding:0;margin:0;cursor:pointer;background:transparent}
  .v-lab .vl-rail{position:relative;height:12px;border-radius:8px;background:linear-gradient(90deg,#f5ded2 0 50%,#c1e4da 50%)}
  .v-lab .vl-rail:before{content:"";position:absolute;left:50%;top:-4px;height:20px;width:2px;background:var(--ink)}
  .v-lab .vl-pin{position:absolute;top:-2px;width:16px;height:16px;background:var(--ink);border:2px solid white;border-radius:50%;transform:translateX(-50%)}
  .v-lab .vl-scale{font-size:14px;font-weight:620;margin:9px 0;color:var(--muted)}
  .v-lab .vl-meter{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}
  .v-lab .vl-meter strong,.v-lab output{font-size:19px;font-variant-numeric:tabular-nums;color:var(--teal);font-weight:730}
  .v-lab .vl-check{margin-top:14px;display:flex;gap:8px;align-items:end;flex-wrap:wrap}
  .v-lab .vl-check label{min-width:115px;flex:1}
  .v-lab .vl-check input{min-height:46px;padding:9px}
  .v-lab .vl-rule{border-top:1px solid var(--line);margin-top:15px;padding-top:15px}
  </style>
  <div class="row crumb"><a href="#vectors">← Векторы в пространстве</a><span class="muted">Опыт ${index+1} из 3</span></div>
  <h1>Лаборатория векторов</h1>
  <div class="tabs" role="group" aria-label="Выбери опыт">${experiments.map((v,i)=>'<button type="button" data-vl="'+i+'" aria-pressed="'+(i===index)+'">'+(i+1)+'. '+v.short+'</button>').join('')}</div>
  <div class="learn">
   <section class="paper card">
    <h2>${a.title}</h2><p>${notation(a.intro)}</p>
    <div class="diagram"><div class="model"></div>
     <div class="model-tools">${button('top','Сверху')}${button('reset','Исходный вид')}</div>
    </div>
    <div class="vl-adjust">
     <label class="row"><b>Твой прогноз</b><output>${fmt(a.start)}</output>
     <input type="range" min="${a.min}" max="${a.max}" step="${a.step}" value="${a.start}" aria-label="${a.param}"></label>
     <div class="row mini"><span>${n(a.min)}</span><span>Шаг ${n(a.step)}</span><span>${n(a.max)}</span></div>
     <div class="actions">${button('try','Проверить прогноз','primary')}${button('again','Сначала','quiet')}</div>
    </div>
   </section>
   <section class="task card">
    <p class="kicker">Наблюдение</p>
    <h2 class="vl-title">Проверь свою догадку</h2>
    <p class="vl-lead">Передвинь ползунок до выбранного значения и проверь прогноз. Чертёж можно вращать. На плоской проекции угол выглядит иначе, чем в пространстве.</p>
    <div class="vl-meter" hidden><strong></strong>
     <div class="row vl-scale"><span>Отрицательное</span><span>0</span><span>Положительное</span></div>
     <div class="vl-rail" aria-hidden="true"><span class="vl-pin"></span></div><p class="mini"></p>
    </div>
    <div role="status" class="vl-result fb"></div>
    <div class="vl-rule" hidden><h3>Почему это работает</h3><p>${notation(a.discovery)}</p>
     <div class="soft"><h3>Новое условие</h3><p>${notation(a.task)}</p>
      <form class="vl-check"><label>Твой ответ<input name="vl-number" type="text" spellcheck="false" autocomplete="off" maxlength="90" placeholder="Число или дробь"></label><button class="primary" type="submit">Проверить</button></form>
      <div role="status" class="vl-note fb"></div>
     </div>
    </div>
    <div class="actions"><a href="${a.href}">${a.lesson} →</a>${index<2?button('next','Следующий опыт →','sm'):'<a class="btn sm" href="#methods">К задачам №14 →</a>'}</div>
   </section>
  </div></div>`;
  plot=root.MEScene.mount($('.model'),model);
 }
 function refresh(){
  const a=experiments[index],val=value;
  $('output').textContent=fmt(val);
  a.change(model.points,val);
  const exact=val===a.target,unlocked=trial!==null;
  plot.update({mark:{angles:unlocked&&exact?a.right:[]}});
  if(!unlocked)return;
  const {v,scale,main,note}=a.readout(val);
  $('.vl-meter').hidden=false;
  $('.vl-pin').style.left=(50+48*v/scale)+'%';
  $('.vl-meter strong').innerHTML=notation(main);
  $('.vl-meter .mini').textContent=note;
  $('.vl-title').textContent=exact?'Положение найдено':found?'Продолжай эксперимент':'Поймай прямой угол';
  $('.vl-lead').textContent='Первый прогноз — '+fmt(trial)+'. '+(found||exact?'Подвигай ползунок и сравни значения.':'Теперь проверка идёт сразу при движении ползунка.');
  $('.vl-adjust b').textContent='На модели';
  $('[data-vl=try]').hidden=true;
  const msg=$('.vl-result');
  msg.className='vl-result fb '+(exact?'ok':found?'neutral':'');
  msg.textContent=exact?(trial===a.target?'Верный прогноз. ':'Получилось! ')+fmt(val)+'. '+a.prompt:found?'Вернись к '+fmt(a.target)+' и сравни рисунки.':a.feedback(val);
  if(exact)found=true;
  $('.vl-rule').hidden=!found;
 }
 function clicked(e){
  if(locked()){e.preventDefault();return;}
  const b=e.target.closest?.('button[data-vl]');if(!b)return;
  const op=b.dataset.vl;
  if(op==='top')plot.top();
  else if(op==='reset')plot.reset();
  else if(op==='try'){
   value=Number($('[type=range]').value);trial=value;refresh();announce();
   if(root.innerWidth<=900)$('.v-lab .task').scrollIntoView({block:'nearest'});
  }else{
   if(op==='next')index=(index+1)%experiments.length;
   else if(op!=='again')index=Number(op);
   show();announce();
   if(op==='again')$('[type=range]').focus({preventScroll:true});
   else $('[data-vl="'+index+'"]').focus();
  }
 }
 function change(e){
  if(e.target.matches('input[type=range]')){
   if(locked()){e.target.value=String(value);return;}
   value=Number(e.target.value);refresh();announce();
  }else if(e.target.matches('.vl-check input')){
   if(locked()||!found){e.target.value=answer;return;}
   answer=expression(e.target.value);checked=false;
   showAnswer();announce();
  }
 }
 function check(e){
  if(!e.target.matches('.vl-check'))return;
  e.preventDefault();
  if(locked()||!found)return;
  answer=expression($('.vl-check input').value);checked=true;showAnswer();announce();
 }
 function showAnswer(){
  if(!checked){$('.vl-note').className='vl-note fb';$('.vl-note').textContent='';return;}
  const a=experiments[index],v=answer.trim(),ok=root.MEMath.eq(v,a.answer);
  $('.vl-note').className='vl-note fb'+(ok?' ok':'');
  $('.vl-note').textContent=ok?'Верно. '+a.why:!Number.isFinite(root.MEMath.read(v))?'Введи число или обыкновенную дробь.':a.hint;
 }
 function getState(){return {index,value,trial,found,answer,checked,view:plot.getState()};}
 // Derive all hints, labels and answer feedback from the local lesson.
 // Applying a received snapshot neither clicks controls nor publishes a new event.
 function setState(state){
  if(dead||!state||typeof state!=='object'||Array.isArray(state))return false;
  const i=state.index;
  if(!Number.isInteger(i)||i<0||i>=experiments.length)return false;
  const a=experiments[i],valid=v=>Number.isFinite(v)&&v>=a.min&&v<=a.max&&Number.isInteger((v-a.min)/a.step);
  if(!valid(state.value)||(state.trial!=null&&!valid(state.trial)))return false;
  const first=state.trial??null;
  if(i!==index||(first===null&&trial!==null)){index=i;show();}
  trial=first;value=state.value;
  found=trial!==null&&(state.found===true||trial===a.target||value===a.target);
  answer=found?expression(state.answer):'';checked=found&&state.checked===true;
  $('[type=range]').value=String(value);
  $('.vl-check input').value=answer;
  refresh();showAnswer();
  if(state.view)plot.setState(state.view);
  return true;
 }
 el.addEventListener('click',clicked);el.addEventListener('input',change);el.addEventListener('submit',check);
 show();
 return {getState,setState,destroy(){dead=true;plot?.destroy();el.removeEventListener('click',clicked);el.removeEventListener('input',change);el.removeEventListener('submit',check);}};
}
root.MEVectorLab={mount};
})(globalThis);
