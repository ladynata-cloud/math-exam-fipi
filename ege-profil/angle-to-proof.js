(() => {
'use strict';
const $=s=>document.getElementById(s);
const rad=Math.PI/180,fmt=x=>+x.toFixed(3);
const ink='#183d49',teal='#067469',rust='#b34716',dull='#7d9792',violet='#56579b';
const vector=(p,q,len)=>{const x=q[0]-p[0],y=q[1]-p[1],f=len/Math.hypot(x,y);return [p[0]+x*f,p[1]+y*f]};
const pt=(x,y)=>[fmt(x),fmt(y)];
const circ=(c,r,stroke=dull,extra='')=>`<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="none" stroke="${stroke}" stroke-width="1.9" ${extra}/>`;
const line=(a,color=ink,w=2.5,more='')=>`<polyline points="${a.map(x=>x.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const label=(p,s,dx,dy,c=ink)=>`<circle cx="${p[0]}" cy="${p[1]}" r="4.1" fill="${c}"/><text x="${p[0]+dx}" y="${p[1]+dy}" font-size="21" font-style="italic" font-family="Georgia, serif" font-weight="600" fill="${c}" text-anchor="middle">${s}</text>`;
const angle=(p,a,b,r,c=rust)=>{let x=vector(p,a,r),y=vector(p,b,r),cross=(x[0]-p[0])*(y[1]-p[1])-(x[1]-p[1])*(y[0]-p[0]);return `<path d="M${x} A${r} ${r} 0 0 ${cross>0?1:0} ${y}" fill="none" stroke="${c}" stroke-width="2.7"/>`};
const right=(p,a,b)=>{let x=vector(p,a,13),y=vector(p,b,13);return line([x,[x[0]+y[0]-p[0],x[1]+y[1]-p[1]],y],teal,1.8)};
const svg=(s,txt)=>`<svg viewBox="0 0 390 320" role="img" aria-label="${txt}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
function pair(d){
 const o=[195,155],r=123,p=t=>pt(o[0]+r*Math.cos(t*rad),o[1]+r*Math.sin(t*rad)),a=p(90+d.arc/2),b=p(90-d.arc/2),c=p(d.side?90:d.pos);
 let path=`<path d="M${a} A123 123 0 0 0 ${b}" fill="none" stroke="${teal}" stroke-width="4"/>`;
 return svg(circ(o,r)+path+line([a,b],dull,1.8,'stroke-dasharray="6 5"')+line([a,c,b])+angle(c,a,b,d.side?20:35)+label(a,'A',-17,11)+label(b,'B',17,11)+label(c,'C',d.side?0:Math.round((c[0]-195)/8),d.side?26:-11,rust),`Окружность с хордой AB. Вершина C лежит на ${d.side?'меньшей':'большей'} дуге.`);
}
function doubleArc(d){
 let r=122,o=[195,155],p=t=>pt(o[0]+r*Math.cos(t*rad),o[1]+r*Math.sin(t*rad)),a=p(90+d.arc/2),b=p(90-d.arc/2),c=p(248),e=p(90);
 return svg(circ(o,r)+line([a,c,b],teal)+line([b,e,a],violet)+line([a,b],dull,1.6,'stroke-dasharray="6 5"')+angle(c,a,b,32,teal)+angle(e,a,b,19,violet)+label(a,'A',-17,9)+label(b,'B',17,9)+label(c,'C',-11,-10,teal)+label(e,'D',0,27,violet),'Четырёхугольник ACBD. Вершины C и D лежат на разных дугах AB.');
}
function trap(d){
 const a=[45,250],b=[345,250],c=[d.shift+260,80],e=[d.shift+130,80];
 let s=line([a,b,c,e,a])+angle(a,b,e,31,teal)+angle(b,c,a,31,teal)+angle(c,e,b,30,violet);
 for(let y of [80,250]){const x=y===80?195+d.shift:195;s+=line([[x-5,y-6],[x+4,y],[x-5,y+6]],teal,2)}
 return svg(s+label(a,'A',-15,20)+label(b,'B',14,20)+label(c,'C',11,-11)+label(e,'D',-12,-11),d.shift?'Трапеция с параллельными основаниями. Верхнее основание сдвинуто.':'Равнобедренная трапеция ABCD. Основания AB и CD параллельны.');
}
function last(d,show=false){
 const a=[45,281],l=245,t=(d.alpha+d.beta)*rad,p=pt(a[0]+l*Math.cos(d.alpha*rad),a[1]-l*Math.sin(d.alpha*rad)),b=[367,281],c=pt(a[0]+270*Math.cos(t),a[1]-270*Math.sin(t)),f=[p[0],281],e=pt(a[0]+l*Math.cos(d.beta*rad)*Math.cos(t),a[1]-l*Math.cos(d.beta*rad)*Math.sin(t));
 const center=[(p[0]+a[0])/2,(p[1]+a[1])/2];
 return svg((show?circ(center,l/2,teal,'stroke-dasharray="6 4"'):'')+line([b,a,c])+line([a,p],teal,2.1)+line([e,p,f])+line([e,f],violet,2.3)+right(f,a,p)+right(e,a,p)+label(a,'A',-14,14)+label(b,'B',5,23)+label(c,'C',13,0)+label(p,'P',15,-4)+label(f,'D',-2,24)+label(e,'E',-17,1),'P внутри угла BAC. D и E — основания перпендикуляров из P к AB и AC. Проведены отрезки AP и DE.'+(show?' Добавлена окружность с диаметром AP.':''));
}

const fresh=()=>({last:1,variant:0,log:[],pages:Array.from({length:4},(_,j)=>({arc:j===0?104:116,side:0,pos:251,shift:0,alpha:24,beta:37,fields:{},help:0,errors:0,feedback:'',style:'',done:false,seen:false}))});
const key='mathexam.geometry.angles.v1';
let state=fresh(),local=self===top && !window.MATHEXAM_BRIDGE_OFF &&
 !['board','clean','teacher','c','demo','room','exam','embed','print','learning','mode'].some(k=>new URLSearchParams(location.search).has(k));
if(local)try{
 const t=JSON.parse(sessionStorage.getItem(key));
 if(t && [1,2,3,4].includes(t.last) && Array.isArray(t.pages) && t.pages.length===4 &&
    Array.isArray(t.log) && t.pages.concat(t.log).every(d=>d && d.fields && typeof d.fields==='object' &&
    ['arc','side','pos','shift','alpha','beta','help','errors'].every(n=>Number.isFinite(d[n])) &&
    (d.kind===undefined || [0,1,2,3].includes(d.kind))))state=t;
}catch{local=false}
const save=()=>{if(local)try{
 sessionStorage.setItem(key,JSON.stringify(state));
 document.dispatchEvent(new CustomEvent('mx:angle',{detail:state.last}));
}catch{local=false}
$('saveStatus').textContent=local?'Черновик хранится в этой вкладке до её закрытия. Результаты не передаются на сайт.':'Хранилище недоступно. Работа сохранится до обновления страницы.'};
const desc=['Вершина угла','Два угла','Чужой довод','Своя задача'];
const titles=['Одна хорда, две позиции','Что останется прежним?','Можно ли так рассуждать?','Найди угол и докажи'];
const finalTask=d=>{
 const total=d.alpha+d.beta;
 const variants=[
  ['DAP',d.alpha,'PDE',d.beta,'BAC',total],
  ['BAC',total,'PED',d.alpha,'PAE',d.beta],
  ['DPE',180-total,'DAP',d.alpha,'PDE',d.beta],
  ['PED',d.alpha,'PDE',d.beta,'DPE',180-total]
 ];
 const [x,u,y,v,z,w]=variants[d.kind||0];
 return {text:'Внутри острого угла BAC взята точка P. Из неё опустили перпендикуляры PD и PE на стороны AB и AC соответственно. ∠'+x+' = '+u+'°, ∠'+y+' = '+v+'°. Найди ∠'+z+' и обоснуй ответ.',label:'∠'+z,answer:w};
};
function solveLast(d){
 let total=d.alpha+d.beta;
 const intro='Углы ADP и AEP прямые. Поэтому D и E лежат на окружности с диаметром AP. ';
 const first='Углы PDE и PAE опираются на одну дугу PE. ';
 const second='Углы PED и PAD опираются на одну дугу PD. ';
 const sum='Луч AP делит угол BAC на две части. ';
 let result=[
  first+'Значит, ∠PAE = '+d.beta+'°. '+sum+'Получаем '+d.alpha+'° + '+d.beta+'° = '+total+'°.',
  second+'Поэтому ∠PAD = '+d.alpha+'°. '+sum+'Вычитаем ∠PAD из ∠BAC. Получаем '+total+'° − '+d.alpha+'° = '+d.beta+'°.',
  'В четырёхугольнике ADPE углы при A и P противоположны. Поэтому ∠DAE = 180° − '+(180-total)+'° = '+total+'°. Вычтем ∠DAP и получим ∠PAE = '+d.beta+'°. '+first+'Искомый угол равен '+d.beta+'°.',
  'В треугольнике PDE сумма углов равна 180°. Сразу получаем ∠DPE = 180° − '+d.alpha+'° − '+d.beta+'° = '+(180-total)+'°. Окружность в этом случае проводить не требуется.'
 ];
 return d.kind===3?result[3]:intro+result[d.kind||0];
}
const questions=[
 d=>`Меньшая дуга AB равна ${d.arc}°. Точка C лежит на окружности и не совпадает с A и B. Найди ∠ACB, когда C на большей дуге и когда на меньшей. Что изменится при переходе с одной дуги на другую?`,
 d=>`Теперь на разных дугах AB взяты две точки C и D. Меняй дугу AB. Чему равна сумма ∠ACB и ∠ADB? Объясни, почему твой вывод верен при любом положении A и B, если точки C и D остаются на разных дугах.`,
 d=>`В равнобедренной трапеции ABCD основания AB и CD параллельны. Надо доказать, что около трапеции можно описать окружность.`,
 d=>finalTask(d).text
];
const quote='«AB ∥ CD, поэтому ∠ABC + ∠BCD = 180°. Значит, около трапеции можно описать окружность».';
const solutions=[
 d=>`Когда C лежит на большей дуге, угол опирается на меньшую. Получаем ${d.arc}° : 2 = ${d.arc/2}°. Когда C лежит на меньшей дуге, угол опирается на оставшуюся часть окружности. Получаем (360° − ${d.arc}°) : 2 = ${180-d.arc/2}°.`,
 d=>`Обозначим градусную меру меньшей дуги через α. Два угла опираются на разные дуги с общими концами A и B. Складываем половины мер этих дуг. Получаем α/2 + (360° − α)/2 = 180°. В четырёхугольнике ACBD углы при C и D противоположные. Это свойство вписанного четырёхугольника.`,
 d=>`Сумма соседних углов B и C равна 180° в любой такой трапеции. Для признака вписанного четырёхугольника нужна пара противоположных углов. В равнобедренной трапеции ∠DAB = ∠ABC. Поэтому ∠DAB + ∠BCD = 180°. Теперь применяем обратное утверждение. Около ABCD можно описать окружность.`,
 d=>solveLast(d)
];
const hints=[
 ['Проследи стороны угла от C. С какой из двух дуг AB ты будешь работать в каждом положении?','Вписанный угол равен половине градусной меры той дуги между концами его сторон, которая не содержит вершину угла.'],
 ['Обозначь меру одной дуги буквой. Как записать меру другой?','Вершины C и D лежат на разных дугах. Запиши каждый вписанный угол через дугу, на которую он опирается.'],
 ['Какое условие о трапеции автор чужого решения пока не использовал?','В чужой записи названы соседние вершины. Какая пара углов нужна для признака вписанного четырёхугольника?'],
 ['На рисунке два прямых угла. Какой отрезок соединяет концы сторон каждого из них?','Где лежат все точки X, для которых ∠AXP = 90°? Какие равные углы теперь можно увидеть?']
];
const diagram=(i,d)=>[pair,doubleArc,trap,last][i](d);
const controls=[
 d=>`<div class="row"><button type="button" id="big" aria-pressed="${!d.side}">C на большей</button><button type="button" id="small" aria-pressed="${!!d.side}">C на меньшей</button></div><label style="margin-top:8px" id="moveLabel" ${d.side?'hidden':''}>Перемести C по большей дуге<input type="range" min="183" max="357" value="${d.pos}" id="pos"></label>`,
 d=>`<label>Меньшая дуга AB &nbsp; <output id="arcOut">${d.arc}°</output><input type="range" id="arc" min="64" max="164" value="${d.arc}" step="2"></label>`,
 d=>`<button type="button" id="shift">${d.shift?'Вернуть равнобедренную':'Сдвинуть верхнее основание'}</button><p class="caption" id="shiftText">${d.shift?'Это другой рисунок. Основания параллельны, боковые стороны теперь разные.':'На рисунке трапеция из условия. Попробуй изменить одно условие.'}</p>`,
 d=>''];
const status=d=>d.seen?'Образец открыт'+(d.done?' после записи':'') : d.done?(d.help?'С подсказкой':d.errors?'Самоисправление':'Без подсказки'):(d.help?'Открыта подсказка':d.errors?'Есть попытка':'Пока без проверки');
const describe=(i,d)=>d.done?(i===2?'Довод записан. Сверь его с образцом.':`Числа верны. ${d.help?'Была подсказка.':d.errors?'Ты исправил ответ без подсказки.':'Ответ получен без подсказки.'} ${i===0?'': 'Обоснование нужно проверить отдельно.'}`):'';
const input=(id,text)=>`<label>${text} <input type="text" autocomplete="off" inputmode="decimal" id="${id}" data-value="${id}" maxlength="24" aria-describedby="reply"> °</label>`;
const nexts=['Сравнить два угла','Проверить чужой довод','Перейти к своей задаче'];
function show(){
 const step=/^#step([1-4])$/.exec(location.hash);
 state.last=step ? Number(step[1]) : state.last;
 $('lesson').hidden=false;
 render(state.last-1);
 save();
 window.scrollTo(0,0);
}
function render(i){
 const d=state.pages[i], frozen=d.done||d.seen;
 $('steps').innerHTML=desc.map((x,j)=>`<a href="#step${j+1}" ${i===j?'aria-current="step"':''}><span>0${j+1}</span>${x}</a>`).join('');
 const tip=controls[i](d);
 let ask=i===0?input('a','C на большей дуге')+input('b','C на меньшей дуге'):i===1?input('a','Сумма'):i===3?input('a',finalTask(d).label):'';
 let label=i===1?'Почему сумма такая?':i===2?'Какой переход требует обоснования? Запиши свой довод.':'Твоё обоснование';
 let isHelp=d.help>0;
 $('exercise').innerHTML=`<div><figure><div id="graph">${diagram(i,d)}</div>${tip?`<div class="controls">${tip}</div>`:''}</figure><p class="caption">${['Проверь оба положения. Точка C меняет место, хорда AB остаётся.','Вершины C и D находятся по разные стороны хорды AB.','После сдвига сравни новый рисунок с исходным.','Чертёж к условию. Обоснуй ответ без измерений.'][i]}</p></div>
 <div class="stack"><div class="tag">${['№ 1 · Опыт','От наблюдения к объяснению','№ 17 · Обоснование','Самостоятельная проба'][i]}</div>
 <h1 id="worktitle" tabindex="-1">${titles[i]}</h1>
 <p>${questions[i](d)}</p>${i===2?`<blockquote class="proof">${quote}</blockquote>`:''}
 <form class="stack" id="attempt">
 ${ask?`<div class="answer">${ask}</div>`:''}
 ${i!==0?`<label style="display:block">${label}<textarea data-value="draft" id="draft" maxlength="4000" placeholder="Запиши здесь или объясни на бумаге"></textarea></label><label class="row" style="margin-top:5px"><input type="checkbox" id="paper" style="width:20px;height:20px"> Объяснение дано устно или на бумаге</label>`:''}
 ${!frozen?`<div class="row"><button class="primary" id="verify">${i===2?'Записать довод':'Проверить '+(i?'число':'углы')}</button><button type="button" id="tip">${!isHelp?'Подсказка':d.help===1?'Ещё вопрос':'К подсказкам'}</button></div>`:''}
 <div class="msg" role="status" id="reply"></div></form>
 ${d.done&&!d.seen&&i!==0?'<p class="note">Сравни свой ход с одним из возможных решений. Другой строгий способ тоже подходит.</p>':''}
 ${!d.seen&&(d.done||d.help>=2)?`<button id="model">${d.done?'Сверить решение':'Открыть разбор с ответом'}</button>`:''}
 ${d.seen?`<div class="sol"><h3>${d.done?'Один из способов':'Разбор с ответом'}</h3><p>${solutions[i](d)}</p>${i===3&&d.kind!==3?last(d,true):''}<p class="note">${i===0?'Попробуй объяснить, почему при движении C по одной дуге угол не меняется.':'Текст автоматически не оценивался. Сверь основания каждого перехода.'}</p></div>`:''}
 ${frozen?i<3?`<div class="row"><a class="btn primary" href="#step${i+2}">${nexts[i]} →</a></div>`:`<div class="row"><button class="primary" id="another">Ещё одно условие</button><a class="btn" target="_blank" rel="noopener" href="/ege-profil/part-two/plane-exam.html">Полная задача № 17</a></div>`:''}
 ${i===3&&state.log.length?'<details id="history"><summary>Последние попытки (до 30)</summary><div id="old"></div></details>':''}</div>`;
 function update(){ $('graph').innerHTML=diagram(i,d);save()}
 function message(txt,kind=''){ $('reply').textContent=txt;$('reply').className='msg '+kind}
 message(d.feedback,d.style);
 if(i===0){
   for(let [id,v] of [['big',0],['small',1]])$(id).onclick=()=>{d.side=v;$('big').setAttribute('aria-pressed',String(!v));$('small').setAttribute('aria-pressed',String(!!v));$('moveLabel').hidden=!!v;update()};
   $('pos').oninput=e=>{d.pos=+e.target.value;update()}
 }
 if(i===1)$('arc').oninput=e=>{d.arc=+e.target.value;$('arcOut').textContent=d.arc+'°';update()};
 if(i===2)$('shift').onclick=()=>{d.shift=d.shift?0:54;update();$('shift').textContent=d.shift?'Вернуть равнобедренную':'Сдвинуть верхнее основание';$('shiftText').textContent=d.shift?'Это другой рисунок. Основания параллельны, боковые стороны теперь разные.':'На рисунке трапеция из условия. Попробуй изменить одно условие.'};
 for(let el of document.querySelectorAll('[data-value]')){
  el.value=d.fields[el.id]||'';el.readOnly=frozen;
  el.oninput=()=>{if(frozen)return;d.fields[el.id]=el.value;save()};
 }
 if($('paper')){$('paper').checked=!!d.paper;$('paper').disabled=frozen;$('paper').onchange=e=>{d.paper=e.target.checked;save()}}
 function refresh(){save();render(i);const r=$('reply');r.setAttribute('tabindex','-1');r.focus({preventScroll:true});r.scrollIntoView({block:'nearest'})}
 function log(text,kind){d.feedback=text;d.style=kind;message(text,kind);save()}
 $('attempt').onsubmit=e=>{
  e.preventDefault();if(frozen)return;
  const ids=i===0?['a','b']:i===2?[]:['a'];
  const values=ids.map(id=>$(id).value.trim().replace(/°$/,'').trim().replace(',','.').replace('−','-'));
  if(values.some(v=>!/^[-+]?\d+(?:\.\d+)?$/.test(v))){log('Введи градусную меру числом в каждое поле. Эта запись не считается ошибкой.','warn');return}
  if(i!==0&&!$('draft').value.trim()&&!d.paper){log('Запиши объяснение или отметь, что дал его устно или на бумаге.','warn');return}
  const answers=i===0?[d.arc/2,180-d.arc/2]:i===1?[180]:i===2?[]:[finalTask(d).answer];
  let wrong=values.map((v,j)=>{let [a,b='']=v.split('.');return Number(a)!==answers[j]||/[1-9]/.test(b)});
  if(wrong.some(Boolean)){
   d.errors++;if(!d.first)d.first=values;
   let msg=i===0?(wrong[0]&&wrong[1]?'Проверь оба значения.':wrong[0]?'Проверь первую строку.':'Проверь вторую строку.'):'Число пока не совпало. Проверь свою запись.';
   log(msg+' Можно исправить самостоятельно.','warn');$('status').textContent=status(d);return;
  }
  d.done=true;
  d.attempt=d.help?'assisted':d.errors?'self_fixed':'clean';
  if(i!==0)d.proof='proof_pending';
  window.MathExamBridge?.mark('angles:'+i+':'+(i===3?state.variant:0),'correct',{
    assisted:!!d.help,corrected:!!d.errors,proof:i!==0});
  d.outcome=i===2?(d.help?'Довод записан с подсказкой':'Довод записан без подсказки'):status(d);d.feedback=describe(i,d);d.style=i===2?'':'yes';refresh()
 };
 if($('tip'))$('tip').onclick=()=>{
  d.help=Math.min(d.help+1,2);save();
  $('hintText').innerHTML=(i===3&&d.kind===3?['Где одновременно встречаются оба данных угла?','Рассмотри треугольник PDE. Какие его углы уже известны?']:hints[i]).slice(0,d.help).map(x=>`<p>${x}</p>`).join('');
  $('tip').textContent=d.help===1?'Ещё вопрос':'К подсказкам';$('status').textContent=status(d);
  if(d.help===2&&!$('model')){let b=document.createElement('button');b.id='model';b.textContent='Открыть разбор с ответом';$('attempt').after(b);b.onclick=model}
  $('hintBox').showModal()
 };
 function model(){d.seen=true;if(!d.done){d.feedback='Открыт разбор. Эта задача остаётся учебной.';d.style=''}refresh();document.querySelector('.sol').scrollIntoView({block:'nearest'})}
 if($('model'))$('model').onclick=model;
 if($('another'))$('another').onclick=()=>{
  state.log.push(d);if(state.log.length>30)state.log.shift();state.variant++;
  const t=fresh().pages[3];t.kind=[0,3,1,2][state.variant%4];t.alpha=23+((state.variant*7)%14);t.beta=29+((state.variant*3)%17);
  state.pages[3]=t;render(3);save();window.scrollTo(0,0)
 };
 if($('old'))for(let past of state.log.slice().reverse()){
   let el=document.createElement('p');el.className="note";el.textContent=questions[3](past)+' '+(past.outcome||'Открыт разбор')+'. '+(past.fields.a||'—')+'°. '+(past.fields.draft||'');$('old').append(el)
 }
 $('status').textContent=(d.outcome||status(d))+(d.seen&&d.done?' · Образец просмотрен':'')+(i!==0&&d.done?' · Обоснование для сверки':'');
 $('worktitle').focus({preventScroll:true})
}
function printDoc(){
 const pages=fresh().pages;pages[3]=state.pages[3];const forPaper=(i)=>i===0?'Меньшая дуга AB равна 104°. Найди ∠ACB, если C лежит на большей дуге AB. Перенеси C на меньшую дугу. Найди новый угол.':i===1?'Точки C и D лежат на разных дугах AB. Чему равна сумма ∠ACB и ∠ADB? Объясни ответ для любой хорды AB.':questions[i](pages[i]);const sheet=(i)=>`<section class="piece"><h2>${i+1}. ${titles[i]}</h2><p>${forPaper(i)}</p>${i===2?'<p>'+quote+' Исправь довод при необходимости.</p>':''}${diagram(i,pages[i])}<div class="paperlines ${i===3?'wide':''}"></div></section>`;
 $('printable').innerHTML=`<div class="sheet"><div class="tag">MathExam · Профиль · 1 / 2</div><h1>Углы на окружности</h1>${sheet(0)}${sheet(1)}</div><div class="sheet"><div class="tag">MathExam · Профиль · 2 / 2</div><h1>Рассуждение и задача</h1>${sheet(2)}${sheet(3)}</div>`;
}
$('print').onclick=()=>window.print();
window.addEventListener('beforeprint',printDoc);window.addEventListener('hashchange',show);window.addEventListener('DOMContentLoaded',show);
})();
