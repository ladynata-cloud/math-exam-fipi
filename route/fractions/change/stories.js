(() => {
'use strict';
const plus = '+', minus = '−';
const gcd = (a,b) => b ? gcd(b,a%b) : a;
const reduce = (a,b) => {
  const k=gcd(a,b);
  return [a/k,b/k];
};
const plain = (a,b) => a+'/'+b;
function task(a,b,c,d,sign,unit,text,why,clue) {
  const n=b/gcd(b,d)*d, left=a*(n/b), right=c*(n/d);
  const sum=left+right, diff=left-right;
  return {a,b,c,d,unit,sign,n,left,right,sum,diff,answer:sign===plus?sum:diff,text,why,clue};
}
// The metre is the unit. Both hypothetical lengths on this ruler fit the same scale.
function ribbons(thirds) {
  const first=thirds?[2,3,1,4]:[3,4,1,6];
  const [a,b,c,d]=first;
  return [
    {...task(...first,plus,'м',
      `К ленте длиной ${plain(a,b)} м пришили встык ещё ${plain(c,d)} м. Какой длины стала лента?`,
      'Нужна вся новая лента. Оба куска остались в ней.',
      'Проследи, куда сдвинется правый край, если пришить кусок вплотную.'),
      labels:['Было','Пришили'],short:'Стало',other:'Так было бы, если бы кусок отрезали. В задаче его пришили. Где теперь правый край?'},
    {...task(2,3,1,5,minus,'м',
      'К ленте длиной 1/5 м пришили встык ещё один кусок. Получилось 2/3 м. Какой длины был пришитый кусок?',
      'В готовой ленте уже есть начальный отрезок. Уберём его и увидим добавку.',
      'Покажи на готовой ленте ту часть, которая была в начале. Какая часть останется?'),
      labels:['Стало','Было'],short:'Пришили',other:'Так начальный отрезок учтён дважды. Он уже внутри готовой ленты. Как оставить одну добавку?'},
    {...task(3,8,1,4,plus,'м',
      'От ленты отрезали 1/4 м. Осталось 3/8 м. Какой длины была лента до разреза?',
      'Чтобы восстановить прежнюю ленту, вернём к остатку отрезанный кусок.',
      'Перед тобой остаток и отрезанный кусок. Как собрать то, что было до разреза?'),
      labels:['Осталось','Отрезали'],short:'Было',other:'Получился ещё один разрез. А нужно узнать длину до первого. Что сделать с отрезанным куском?'}
  ];
}
// Each pair shares a verb, but asks for different quantities. Order varies.
const pairs=[
  [task(3,5,1,4,plus,'л',
    'В кувшине было 3/5 л воды. Долили 1/4 л. Сколько воды стало в кувшине?',
    'Ищем всю воду после добавления. Она состоит из двух порций.',
    'Какие две порции оказались в кувшине вместе?'),
   task(2,5,1,4,minus,'л',
    'В кувшин долили 1/4 л воды. Стало 2/5 л. Сколько воды было до этого?',
    'Новая порция уже входит в 2/5 л. Уберём её и получим прежний объём.',
    'Покажи долитую воду внутри конечного объёма. Как вернуться к началу?')],
  [task(5,6,1,4,minus,'кг',
    'В пакете было 5/6 кг крупы. Отсыпали 1/4 кг. Сколько крупы осталось?',
    'Из начальной массы убрали одну порцию. Ищем оставшуюся часть.',
    'После того как часть крупы отсыпали, её стало больше или меньше, чем 5/6 кг?'),
   task(3,5,1,6,plus,'кг',
    'Из пакета отсыпали 1/6 кг крупы. Осталось 3/5 кг. Сколько крупы было сначала?',
    'Начальная масса равна массе остатка вместе с отсыпанной порцией.',
    'Мысленно верни отсыпанную крупу в пакет. Какая масса получится?')],
  [task(3,4,1,5,minus,'м',
    'К шнуру привязали ещё 1/5 м без потери длины. Получилось 3/4 м. Какой длины был шнур сначала?',
    'В длину готового шнура входит и добавленная часть. Ищем остальное.',
    'Отметь на готовом шнуре добавку. Где первоначальный шнур?'),
   task(1,2,1,7,plus,'м',
    'К шнуру длиной 1/2 м привязали ещё 1/7 м без потери длины. Какой длины стал шнур?',
    'Вся длина складывается из двух отрезков.',
    'Положи оба отрезка в линию. Конец станет ближе или дальше?')],
  [task(5,12,1,3,plus,'л',
    'Из бутылки выпили 1/3 л сока. Осталось 5/12 л. Сколько сока было в бутылке сначала?',
    'В бутылке сначала был и тот сок, который выпили, и тот, который остался.',
    'Что должно войти в начальный объём, кроме остатка?'),
   task(4,5,1,3,minus,'л',
    'В бутылке было 4/5 л сока. Выпили 1/3 л. Сколько сока осталось?',
    'Известен начальный объём. Нужно убрать выпитую часть.',
    'Сколько литров из начальных 4/5 л уже выпили? Что осталось в бутылке?')],
  [task(5,8,1,6,plus,'кг',
    'В коробке было 5/8 кг чая. Досыпали 1/6 кг. Сколько чая стало в коробке?',
    'Чай, который был в коробке, и добавленный чай теперь вместе.',
    'Из каких двух порций состоит весь чай?'),
   task(7,10,1,4,minus,'кг',
    'В коробку досыпали 1/4 кг чая. Стало 7/10 кг. Сколько чая было сначала?',
    'Чтобы найти прежнюю массу, из нового количества уберём добавку.',
    'Где находится добавленный чай в момент, когда в коробке 7/10 кг?')],
  [task(7,9,1,3,minus,'км',
    'Длина тропы 7/9 км. Туристы прошли 1/3 км. Сколько километров осталось?',
    'Вся тропа состоит из пройденного и оставшегося пути. Нужна вторая часть.',
    'Известна вся тропа. Какая часть пути уже позади?'),
   task(3,10,1,4,plus,'км',
    'Туристы прошли 1/4 км. Осталось пройти 3/10 км. Какова длина всей тропы?',
    'Пройденная и оставшаяся части вместе составляют всю тропу.',
    'Представь путь от старта до финиша. Какие части пути известны?')]
];
// Each follow-up stands alone. The pupil gets no ordered expression and no paired sign.
const solo=[
  task(5,6,2,9,minus,'л','В графин долили 2/9 л воды. В нём стало 5/6 л. Сколько воды было в графине сначала?',
    'Весь объём уже включает долитую воду. Убираем добавку.','Входит ли добавленная вода в 5/6 л?'),
  task(1,3,2,7,plus,'кг','Из банки отсыпали 2/7 кг риса. В ней осталось 1/3 кг. Сколько риса было в банке сначала?',
    'Собираем вместе рис, который остался, и рис, который отсыпали.','Представь банку до того, как из неё взяли рис. Из каких частей состояла эта масса?'),
  task(7,8,1,6,minus,'м','Из двух отрезков получился шнур длиной 7/8 м. На один отрезок пришлось 1/6 м. Какова длина другого?',
    'Вся длина уже известна. Из неё убираем известную часть.','Какая из длин относится ко всему шнуру?'),
  task(3,4,2,5,minus,'л','Утром в бутылке было 3/4 л сока. К обеду осталось 2/5 л. Сколько сока выпили?',
    'Начальный объём состоит из выпитой порции и остатка. Убираем остаток.','Какая часть утреннего объёма всё ещё в бутылке?'),
  task(3,7,1,4,plus,'кг','Расфасовали весь чай. В одном пакете оказалось 3/7 кг, во втором 1/4 кг. Сколько чая было до расфасовки?',
    'Весь чай находится в этих двух пакетах. Находим их общую массу.','Что нужно взвесить, чтобы узнать массу всего чая?'),
  task(2,5,1,6,plus,'км','До моста туристы прошли 2/5 км, после моста до финиша ещё 1/6 км. Какова длина всего пути?',
    'Весь путь проходит до моста и затем от моста до финиша.','Где начало и где конец пути? Какие отрезки соединяет мост?')
];
function assess(p,sign,x,y) {
  if (!sign) return {kind:'sign',message:'Выбери знак действия между дробями.'};
  if(sign!==p.sign) return {kind:'operation',message:p.other||p.clue};
  if(!/^\d{1,6}$/.test(x)||!/^\d{1,6}$/.test(y)) return {kind:'format',message:'Впиши целые числа над чертой и под ней. До шести цифр в каждом окошке.'};
  x=Number(x); y=Number(y);
  if (!y) return {kind:'zero',message:'На ноль равных частей разделить нельзя. Проверь знаменатель.'};
  if (x*p.n===y*p.answer) return {kind:'ok',message:p.why};
  if (x*p.n===y*(sign===plus?p.diff:p.sum)) return {kind:'reverse',message:sign===plus?
    'Так получилось бы при вычитании. Знак выбран верно. Проверь, как объединил доли.':
    'Это сумма обеих величин. Знак выбран верно. Убери из большего числа долей меньшее.'};
  if (x===p.a+p.c && y===p.b+p.d && sign===plus) return {kind:'both',message:
    `Доли разного размера. Сумма должна быть больше ${p.a}/${p.b} ${p.unit}. Проверь, выполняется ли это для ${x}/${y}.`};
  if (sign===minus && x>=0 && x*p.b>=p.a*y) return {kind:'bound',message:
    `После вычитания должно остаться меньше ${p.a}/${p.b} ${p.unit}. Сравни свой ответ с этим числом.`};
  if (sign===plus && x*p.b<=p.a*y) return {kind:'bound',message:
    `Прибавили положительную величину. Сумма должна быть больше ${p.a}/${p.b} ${p.unit}.`};
  if (y%p.b || y%p.d) return {kind:'scale',message:
    `Для начала выбери общий знаменатель, который делится и на ${p.b}, и на ${p.d}. Позже дробь можно сократить.`};
  return {kind:'count',message:
    `В одной доле размера 1/${p.b} теперь ${y/p.b} маленьких долей, а в 1/${p.d} их ${y/p.d}. Сначала пересчитай оба числителя.`};
}
if (typeof module==='object' && module.exports) {
  module.exports={task,ribbons,pairs,solo,assess,reduce};
  return;
}

const root=document.querySelector('#lesson');
const $=id=>document.getElementById(id);
// Keep the launcher in the header, outside the answer and hint controls.
document.addEventListener('DOMContentLoaded',()=>{
  const host=$('maxexam-public-assistant'),slot=document.querySelector('header [data-school-navigator]');
  if(!slot||!host?.shadowRoot||slot.contains(host))return;
  const style=document.createElement('style');
  style.textContent='.launcher{position:static;display:flex;min-height:44px;width:44px;height:44px;padding:6px;justify-content:center;border-radius:50%;box-shadow:none}.launcher-label{display:none}';
  host.setAttribute('data-oge-inline','');
  host.shadowRoot.append(style);
  slot.append(host);
});
const many=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
// Keep a slash in textContent and an explicit reading for assistive technology.
const typeset=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/(\d+)\/(\d+)(?:[  ](км|кг|м|л)(?![а-яё]))?/gu,(_,a,b,unit)=>
    `<span class="amount"><span class="smallfrac" role="img" aria-label="Дробь ${a} на ${b}"><span>${a}</span><span hidden>/</span><span>${b}</span></span>${unit?' '+unit:''}</span>`);
const frac=(a,b)=>`<span class="frac" role="img" aria-label="Дробь ${a} на ${b}"><span>${a}</span><span>${b}</span></span>`;
const scaled=p=>`${plain(p.a,p.b)} ${p.sign} ${plain(p.c,p.d)} = ${p.left}/${p.n} ${p.sign} ${p.right}/${p.n} = ${p.answer}/${p.n}${gcd(p.answer,p.n)>1?' = '+plain(...reduce(p.answer,p.n)):''} ${p.unit}`;
const illustration=`<svg class="thread" aria-hidden="true" viewBox="0 0 145 90" fill="none" stroke="#163e4b" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">
  <ellipse cx="68" cy="76" rx="61" ry="6" fill="#122f40" opacity=".08" stroke="none"/>
  <path d="M50 50Q47 77 16 65L7 75Q47 91 62 59Z" fill="#139686"/>
  <path d="M14 75Q40 82 55 63" stroke="#b2f5d7" stroke-dasharray="3 3"/>
  <g transform="rotate(-17 56 42)">
   <path d="M31 24H83V64Q57 81 31 64Z" fill="#03685e"/>
   <path d="M32 33Q57 48 82 33M32 39Q57 54 82 39M32 45Q57 60 82 45M32 51Q57 66 82 51M32 57Q57 72 82 57" stroke="#4ab6a3" stroke-width="2"/>
   <path d="M28 60Q55 77 86 60V67Q56 86 28 67Z" fill="#ffd995"/>
   <ellipse cx="57" cy="24" rx="29" ry="11" fill="#ffdb9d"/>
   <ellipse cx="57" cy="24" rx="21" ry="7" stroke="#cc813d"/>
   <ellipse cx="57" cy="24" rx="8" ry="3.6" fill="#924b23"/>
   <path d="M39 36V61" stroke="#fff" opacity=".45" stroke-width="3"/>
  </g>
  <path d="M82 63Q104 61 111 72T136 71M92 52Q66 39 95 24Q116 16 122 30T105 39" stroke="#bb5013" stroke-width="2"/>
  <path d="M86 75L119 15Q122 10 125 13Q127 16 123 21Z" fill="#d0dedb"/>
  <path d="M122 16L119 21"/>
  <path d="M10 26h10M15 21v10M104 9h7M107.5 5.5v7M132 45h8M136 41v8" stroke="#de7629" stroke-width="2"/>
</svg>`;

function ribbonDiagram(p,sign,grid,solved) {
  const start=p.left/p.n*100, piece=p.right/p.n*100;
  const result=sign===plus?start+piece:start-piece;
  const caption=sign? (sign===plus?'Кусок приложен справа':'Справа убрали кусок'):'Одна линейка для двух длин';
  const bar=(v,w,kind)=>`<span class="strip ${kind}" style="left:${v}%;width:${w}%"></span>`;
  const ruler=many(101,i=>`<i style="left:${i}%;height:${i%10===0?13:i%5===0?8:4}px"></i>`);
  const lines=grid?many(p.n-1,i=>`<i style="left:${(i+1)*100/p.n}%"></i>`):'';
  const labelA=`${p.labels[0]} · ${plain(p.a,p.b)} м`;
  const labelB=`${p.labels[1]} · ${plain(p.c,p.d)} м`;
  const totalLabel=solved?plain(...reduce(p.answer,p.n))+' м':'?';
  const desc=`Линейка длиной один метр. ${labelA}. ${labelB}. ${caption}.`+
    (grid?` Метр разделён на ${p.n} равных долей. Первый отрезок занимает ${p.left}, второй ${p.right}.`:'')+
    (solved?' '+p.short+' '+totalLabel+'.':'');
  return `<div class="drawing" role="img" aria-label="${desc}" data-sign="${sign||'start'}">
    <div class="measure"><strong>${typeset(labelA)}</strong><b>${typeset(labelB)}</b></div>
    <div class="track">
      <div class="rule">${ruler}<span>0</span><span>50 см</span><span>1 м</span></div>
      <div class="lengths">
        ${bar(0,sign===minus?result:start,'long')}
        ${sign===minus?bar(result,piece,'gap'):''}
        ${bar(sign===plus?start:sign===minus?result:0,piece,'short')}
        ${sign?`<span class="pin" style="left:${result}%"></span><span class="old" style="left:${start}%"></span>`:''}
        <span class="divisions">${lines}</span>
        ${sign===plus?`<span class="join" style="left:${start}%">×</span>`:''}
        ${sign===plus?`<span class="shift" style="left:${start}%;width:${piece}%"></span>`:''}
      </div>
    </div>
    <div class="legend"><span>${caption}</span>${sign===p.sign?`<b>${p.short} ${typeset(totalLabel)}</b>`:''}</div>
  </div>`;
}

function compare(p,index){
  const line=(sign,length)=>`<div>${typeset(`${plain(p.a,p.b)} ${sign} ${plain(p.c,p.d)} = ${plain(...reduce(length,p.n))} м`)}
    <span class="compare-track" aria-hidden="true"><i style="width:${Math.min(length,p.left)/p.n*100}%"></i><i class="${sign===minus?'away':''}" style="left:${Math.min(length,p.left)/p.n*100}%;width:${p.right/p.n*100}%"></i></span></div>`;
  const stories=[
    'Пришить кусок или отрезать его от той же ленты? Сравни, где окажется край.',
    'При сложении мы бы дважды посчитали начальный кусок. Вычитание оставляет только ту часть, которую пришили.',
    'Сложение возвращает отрезанный кусок. При вычитании мы бы отрезали ещё столько же.'
  ];
  return `<details class="contrast"><summary>Сравнить два действия</summary><p>${stories[index]}</p>${line(plus,p.sum)}${line(minus,p.diff)}</details>`;
}
function progress(stage) {
  return `<ol class="steps" aria-label="Этапы урока">${['Лента','Две задачи','Итог'].map((name,i)=>
    `<li${stage===i?' aria-current="step"':''}><span>${i+1}</span>${name}</li>`).join('')}</ol>`;
}
const button=(id,text,style='')=>`<button type="button" id="${id}" class="${style}">${text}</button>`;
function controls(i,choice,model) {
  return `<div class="choice" role="group" aria-label="${model?'Что сделать с отрезками?':i===2?'Действие в дополнительной задаче':'Действие в задаче '+(i+1)}">${
    [plus,minus].map((s,j)=>`<button type="button" data-op="${s}" aria-pressed="${s===choice}" id="sign-${i}-${j}">
      <b aria-hidden="true">${s}</b> ${j?'Вычесть':'Сложить'}</button>`).join('')}</div>`;
}
function fields(i){
  const field=(part,name)=>`<input id="${part}${i}" aria-label="${name} ответа${phase===3?' '+(i+1):''}" type="text" class="ym-disable-keys" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="?" maxlength="16">`;
  return field('x','Числитель')+field('y','Знаменатель');
}
function inputs(p,i) {
  return `<div class="expression">${frac(p.a,p.b)}<span id="chosen${i}" class="operator">?</span>${frac(p.c,p.d)}
    <span>=</span><span class="frac entry">${fields(i)}</span><span class="unit">${p.unit}</span></div>`;
}
function bindEntry(i,edit) {
  const a=$('x'+i), b=$('y'+i);
  for (const input of [a,b]) {
    input.oninput=()=>{
      const m=input.value.match(/^\s*(\d{1,6})\s*[\/⁄]\s*(\d{1,6})\s*$/);
      const slash=input===a && a.value.match(/^\s*(\d{1,6})\s*[\/⁄]\s*$/);
      if(slash){
        a.value=slash[1];
        b.value='';
        b.focus();
      }else if(input===a && m){a.value=m[1];b.value=m[2];}
      for(const field of [a,b])field.classList.toggle('compact',field.value.length>4);
      for (const field of [a,b])field.removeAttribute('aria-invalid');
      edit();
    };
  }
}
function setSign(i,value) {
  if($('chosen'+i))$('chosen'+i).textContent=value||'?';
  for(let j=0;j<2;j++) {
    const el=$('sign-'+i+'-'+j);
    el.setAttribute('aria-pressed',String(el.dataset.op===value));
  }
}
function bindSigns(i,choose) {
  for(let j=0;j<2;j++){
    const el=$('sign-'+i+'-'+j);
    el.onclick=()=>choose(el.dataset.op);
  }
}
function feedback(id,text='',kind='') {
  const box=$(id);
  box.className='feedback '+kind;
  box.innerHTML=typeset(text);
}
function focusNear(el){
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest'});
}
function showError(el,message){
  message.scrollIntoView({block:'nearest'});
  focusNear(el);
}
function focusQuestion(){
  $('question').focus({preventScroll:true});
  root.scrollIntoView({block:'start'});
}
function read(p,i,sign){
  return assess(p,sign,$('x'+i).value.trim(),$('y'+i).value.trim());
}
function explainError(r){
  if(r.kind==='sign')return 'Выбери действие.';
  if(r.kind==='reverse')return r.message;
  return (r.kind==='operation'?'Проверь действие. ':'Знак верен. ')+r.message;
}
function wrongTarget(i,r){
  if(r.kind==='sign'||r.kind==='operation') return $('sign-'+i+'-0');
  const first=$('x'+i);
  const field=['zero','scale','both'].includes(r.kind) || (r.kind==='format' && /^\d{1,6}$/.test(first.value.trim()))?$('y'+i):first;
  field.setAttribute('aria-invalid','true');
  return field;
}
let phase=0, pairIndex=0, models, active=[], ribbonHash='';
// Only anonymous eligibility flags survive reloads. Actual entries are in memory.
const drafts=new Map(), attempted=new Set();
const attemptKey=i=>'mathexam.ribbon.tried.v1.'+i;
function used(i){
  if(attempted.has(i))return true;
  try{return sessionStorage.getItem(attemptKey(i))==='1';}catch{return false;}
}
function remember(i){
  attempted.add(i);
  try{sessionStorage.setItem(attemptKey(i),'1');}catch{}
}
function setHash(hash){
  if(location.hash===hash)return;
  try{history.replaceState({...history.state,ribbonThirds:ribbonHash==='#thirds'},'',location.pathname+location.search+hash);}
  catch{ /* Offline file viewers may forbid history changes. */ }
}
function begin(focus=false){
  const hash=location.hash;
  const match=hash.match(/^#pair-([1-6])$/);
  if(!match)ribbonHash=hash==='#thirds'?hash:'';
  else if(!focus&&history.state?.ribbonThirds)ribbonHash='#thirds';
  models=ribbons(ribbonHash==='#thirds');
  pairIndex=match?Number(match[1])-1:ribbonHash?1:0;
  if(match) startPair(focus);
  else showRibbon(0,focus);
}

function showRibbon(index,focus=true) {
  phase=index;
  if(focus)setHash(ribbonHash);
  const p=models[index];
  let sign='',grid=false,solved=false;
  root.innerHTML=progress(0)+`<form id="experiment" novalidate>
    <div class="prompt">
      <div><p class="kicker">Опыт ${index+1} из 3</p>
      <h2 id="question" tabindex="-1">${typeset(p.text)}</h2></div>${illustration}
    </div>
    <div class="bench">
      <section class="paper" aria-label="Опыт на линейке">
        <div id="diagram"></div>
        <div class="tools">${button('grid','Равные доли','tool')}${button('reset','Вернуть ленты','tool')}</div>
      </section>
      <section class="solve" aria-label="Решение">
        <h3>Какое действие подходит?</h3>
        ${controls(0,'',true)}
        <div class="feedback" id="meaning" role="status"></div>
        ${inputs(p,0)}
        <div id="note" role="status" class="feedback"></div>
        <div class="actions"><button type="submit" id="check" class="primary">Проверить</button>${button('hint','Подсказка','quiet')}</div>
      </section>
    </div>
    <div class="success" id="success" hidden>
      <div><h3>Верно!</h3><p id="solution"></p><p id="reason"></p></div>
      ${button('next',index===2?'Решить без рисунка →':'Следующая лента →','primary')}
    </div>
    <div class="endrow">${button('skip','Сразу к двум задачам →','quiet')}</div>
  </form>`;
  function draw(animate=false) {
    const before=$('diagram').querySelector('.short')?.getBoundingClientRect();
    $('diagram').innerHTML=ribbonDiagram(p,sign,grid,solved);
    const swatch=$('diagram').querySelector('.short');
    if(animate && before && swatch.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const after=swatch.getBoundingClientRect();
      swatch.animate([{transform:`translate(${before.left-after.left}px,${before.top-after.top}px)`},{transform:'translate(0,0)'}],
        {duration:420,easing:'cubic-bezier(.25,.74,.23,1)'});
    }
    $('grid').setAttribute('aria-pressed',String(grid));
    $('grid').textContent=grid?'Убрать деления':'Равные доли';
    $('reset').disabled=!sign&&!grid;
  }
  function choose(s) {
    const changed=s!==sign;
    sign=s;
    setSign(0,s);
    feedback('note');
    for(const id of ['x0','y0'])$(id).removeAttribute('aria-invalid');
    feedback('meaning',!s?'':s===p.sign?p.why:p.other,s===p.sign?'good':'warn');
    draw(changed);
  }
  bindSigns(0,choose);
  bindEntry(0,()=>feedback('note'));
  $('grid').onclick=()=>{
    grid=!grid;
    draw();
    if(!solved)feedback('note',grid?`На метре ${p.n} равных делений. Сколько занимает каждый отрезок?`:'');
  };
  $('reset').onclick=()=>{
    grid=false;
    choose('');
    focusNear($('sign-0-0'));
  };
  $('hint').onclick=()=>{
    if(!sign){feedback('note',p.clue);return;}
    if(sign!==p.sign){feedback('note',p.clue,'warn');return;}
    if(!grid){
      grid=true;draw();
      feedback('note',`Общий знаменатель ${p.n}. Посчитай доли на линейке или раздели ${p.n} на ${p.b} и на ${p.d}, чтобы найти множители.`);
    }else{
      feedback('note',`Метр разделили на ${p.n} равных частей. Первый отрезок занимает ${p.left} из них, второй — ${p.right}. Сколько их ${p.sign===plus?'вместе':'останется после вычитания'}?`);
    }
  };
  $('experiment').onsubmit=e=>{
    e.preventDefault();
    if(solved)return;
    const r=read(p,0,sign);
    if(r.kind!=='ok'){
      feedback('note',r.kind==='operation'?'Измени знак между дробями.':r.message,'warn');
      const target=wrongTarget(0,r);
      showError(target,$('note'));
      if(target.select)target.select();
      return;
    }
    solved=true;
    grid=true;
    draw();
    feedback('note');feedback('meaning');
    $('success').hidden=false;
    $('success').insertAdjacentHTML('beforeend',compare(p,index));
    const contrast=$('success').querySelector('.contrast');
    contrast.ontoggle=()=>{if(contrast.open)contrast.scrollIntoView({block:'nearest'});};
    $('solution').innerHTML=typeset(scaled(p));
    $('reason').textContent=p.why;
    for(const field of [$('x0'),$('y0')])field.readOnly=true;
    root.querySelectorAll('[data-op]').forEach(el=>el.disabled=true);
    $('reset').hidden=true;
    $('check').parentElement.hidden=true;
    $('skip').hidden=true;
    focusNear($('next'));
    if($('success').offsetHeight<=innerHeight)$('success').scrollIntoView({block:'nearest'});
  };
  $('skip').onclick=()=>startPair();
  $('next').onclick=()=>index===2?startPair():showRibbon(index+1);
  draw();
  if(focus)focusQuestion();
}

function startPair(focus=true){
  phase=3;
  setHash('#pair-'+(pairIndex+1));
  $('pick').selectedIndex=pairIndex;
  $('shareStatus').textContent='';
  const tasks=pairs[pairIndex];
  active=drafts.get(pairIndex)||tasks.map(()=>({sign:'',x:'',y:'',help:false,tries:0,first:null,correct:false,seen:false,repeat:used(pairIndex)}));
  drafts.set(pairIndex,active);
  root.innerHTML=progress(1)+`<form id="pair" novalidate>
    <p class="kicker">Без рисунка · набор ${pairIndex+1}</p>
    <h2 id="question" tabindex="-1">Что ищем в каждой задаче?</h2>
    <p class="instruction">Выбери знаки и запиши оба ответа. Проверим всё вместе.</p>
    <div class="twins">${tasks.map((p,i)=>`<section class="story" aria-labelledby="problem${i}">
      <h3 id="problem${i}"><span>${i+1}</span> ${typeset(p.text)}</h3>
      ${controls(i,'',false)}${inputs(p,i)}
      <div id="notice${i}" role="status" class="feedback"></div>
      <div class="help">${button('clue'+i,'Подсказка','quiet')}<button type="button" class="quiet" id="reveal${i}" hidden>Разбор</button></div>
    </section>`).join('')}</div>
    <p id="prompt" role="status" class="feedback"></p>
    <div class="submit"><button type="submit" class="primary" id="checkPair">Проверить обе задачи</button>
    ${button('goRibbon','Вернуться к ленте','quiet')}</div>
  </form>`;
  tasks.forEach((p,i)=>{
    const a=active[i];
    setSign(i,a.sign);
    $('x'+i).value=a.x;
    $('y'+i).value=a.y;
    for(const field of [$('x'+i),$('y'+i)])field.classList.toggle('compact',field.value.length>4);
    $('reveal'+i).hidden=!a.tries||a.correct;
    $('clue'+i).hidden=a.correct;
    if(a.correct)feedback('notice'+i,'Действие и ответ верны.','good');
    const clear=()=>{
      feedback('notice'+i);feedback('prompt');
      a.x=$('x'+i).value;
      a.y=$('y'+i).value;
      a.correct=false;
      $('clue'+i).hidden=false;
      $('x'+i).removeAttribute('aria-invalid');$('y'+i).removeAttribute('aria-invalid');
    };
    bindSigns(i,sign=>{a.sign=sign;setSign(i,sign);clear();});
    bindEntry(i,clear);
    $('clue'+i).onclick=()=>{
      remember(pairIndex);
      a.help=true;
      if(a.sign!==p.sign || !a.tries)feedback('notice'+i,p.clue);
      else feedback('notice'+i,`Для одинаковых долей попробуй знаменатель ${p.n}. Во сколько раз нужно увеличить каждый знаменатель и его числитель?`);
      $('notice'+i).scrollIntoView({block:'nearest'});
    };
    $('reveal'+i).onclick=()=>{
      a.seen=true;
      feedback('notice'+i,p.why+' '+scaled(p));
      $('notice'+i).scrollIntoView({block:'nearest'});
    };
  });
  $('goRibbon').onclick=()=>showRibbon(0);
  $('pair').onsubmit=e=>{
    e.preventDefault();
    // An incomplete form cannot be used to discover a correct choice in the other task.
    for(const [i,a] of active.entries()){
      const bad=['x','y'].find(k=>!/^\d{1,6}$/.test($(k+i).value.trim()));
      if(!a.sign||bad||Number($('y'+i).value)===0) {
        const msg=!a.sign?'Сначала выбери действие.':bad?'Заполни оба окошка целыми числами.':'Знаменатель не может быть нулём.';
        feedback('notice'+i,msg,'warn');
        const field=!a.sign?$('sign-'+i+'-0'):$((bad||'y')+i);
        if(a.sign)field.setAttribute('aria-invalid','true');
        showError(field,$('notice'+i));
        return;
      }
    }
    remember(pairIndex);
    let first;
    tasks.forEach((p,i)=>{
      const a=active[i],r=read(p,i,a.sign);
      const correct=r.kind==='ok';
      if(!a.tries)a.first={operation:a.sign===p.sign,correct};
      a.tries++;
      a.correct=correct;
      $('reveal'+i).hidden=correct;
      $('clue'+i).hidden=correct;
      feedback('notice'+i,correct?'Действие и ответ верны.':explainError(r),correct?'good':'warn');
      if(!correct&&!first) first={i,r};
    });
    if(first) {
      feedback('prompt','После исправления проверь обе задачи ещё раз.');
      showError(wrongTarget(first.i,first.r),$('notice'+first.i));
    }else finish();
  };
  if(focus)focusQuestion();
}
function nextIndex(){return (pairIndex+1)%pairs.length;}
const linkFor=i=>'https://mathexam.space/route/fractions/change/#pair-'+(i+1);
function verdict(a) {
  if(a.seen)return 'С открытым разбором';
  if(a.help)return 'С подсказкой';
  if(!a.first.operation)return 'После исправления знака';
  if(!a.first.correct)return 'После исправления расчёта';
  if(a.repeat)return 'При повторении';
  return 'С первой попытки';
}
function mountSolo(p){
  const area=$('solo');
  let sign='';
  area.innerHTML=`<summary>Ещё одна задача без готовой записи</summary>
    <form id="soloForm" novalidate>
      <h3>${typeset(p.text)}</h3>
      <p>Запиши решение на бумаге. Здесь выбери действие и впиши ответ.</p>
      ${controls(2,'',false)}
      <div class="expression"><span class="unit">Ответ</span>
        <span class="frac entry">${fields(2)}</span><span class="unit">${p.unit}</span></div>
      <div id="soloNote" class="feedback" role="status"></div>
      <div class="actions"><button type="submit" class="primary" id="checkSolo">Проверить</button>
        ${button('hintSolo','Подсказка','quiet')}<button id="explainSolo" type="button" class="quiet" hidden>Разбор</button></div>
    </form>`;
  area.ontoggle=()=>{if(area.open)area.scrollIntoView({block:'nearest'});};
  const clear=()=>{feedback('soloNote');for(const k of ['x2','y2'])$(k).removeAttribute('aria-invalid');};
  bindSigns(2,value=>{sign=value;setSign(2,sign);clear();});
  bindEntry(2,clear);
  const note=(msg,tone='')=>{
    feedback('soloNote',msg,tone);
    $('soloNote').scrollIntoView({block:'nearest'});
  };
  $('hintSolo').onclick=()=>note(p.clue);
  $('explainSolo').onclick=()=>note(p.why+' '+scaled(p));
  $('soloForm').onsubmit=e=>{
    e.preventDefault();
    // Do not reveal whether the sign is correct until the fraction is complete.
    const bad=['x2','y2'].find(id=>!/^\d{1,6}$/.test($(id).value.trim()));
    if(!sign||bad||Number($('y2').value)===0){
      const field=!sign?$('sign-2-0'):$(bad||'y2');
      if(sign)field.setAttribute('aria-invalid','true');
      note(!sign?'Выбери действие.':bad?'Заполни оба окошка целыми числами.':'Знаменатель не может быть нулём.','warn');
      focusNear(field);
      return;
    }
    const r=read(p,2,sign);
    if(r.kind==='ok'){
      $('explainSolo').hidden=true;
      note('Верно! '+p.why+' '+scaled(p),'good');
      return;
    }
    $('explainSolo').hidden=false;
    note(explainError(r),'warn');
    focusNear(wrongTarget(2,r));
  };
}
function finish(){
  phase=4;
  drafts.delete(pairIndex);
  const fresh=active.every(a=>a.first.correct&&!a.help&&!a.seen&&!a.repeat);
  const nextURL=linkFor(nextIndex());
  root.innerHTML=progress(2)+`<section class="finish">
    <p class="kicker">Набор ${pairIndex+1} · результат</p>
    <h2 id="question" tabindex="-1">${fresh?'Обе задачи решены с первой попытки':'Теперь оба ответа верны'}</h2>
    <p class="instruction">${fresh?'Объясни, почему в двух похожих условиях понадобились разные знаки.':'Сравни вопросы. Затем попробуй другую пару без подсказок.'}</p>
    <div class="twins">${pairs[pairIndex].map((p,i)=>`<section class="story">
      <p class="status">${i+1}. ${verdict(active[i])}</p><p>${typeset(p.text)}</p>
      <p class="equation">${typeset(scaled(p))}</p><p>${typeset(p.why)}</p>
    </section>`).join('')}</div>
    <details id="solo" class="contrast"></details>
    <div class="submit"><a class="primary" href="/route/fractions/check/">Решить 6 задач самостоятельно →</a>
      ${button('another','Ещё две задачи →','primary')}<a href="/route/fractions/">Сложение по шагам</a></div>
    <section class="later"><h3>Попробуй через пару дней</h3>
      <p>По ссылке откроется следующий набор без твоих ответов. Можно отправить её другу.</p>
      <div class="share"><a id="repeat" href="${nextURL}">Набор ${nextIndex()+1}</a>${button('copy','Скопировать ссылку','tool')}</div>
      <p id="copyStatus" role="status"></p>
    </section>
    ${button('fromStart','Вернуться к ленте','quiet')}
  </section>`;
  mountSolo(solo[pairIndex]);
  $('another').onclick=()=>{pairIndex=nextIndex();startPair();};
  $('fromStart').onclick=()=>showRibbon(0);
  $('copy').onclick=()=>copyURL(nextURL,$('copyStatus'));
  focusQuestion();
}
async function copyURL(url,status){
  try{
    await navigator.clipboard.writeText(url);
    status.textContent='Ссылка скопирована.';
  }catch{
    status.textContent='Скопируйте адрес вручную. ';
    const input=document.createElement('input');input.readOnly=true;
    input.setAttribute('aria-label','Ссылка на новые задачи');
    input.value=url;status.append(input);input.select();
  }
}
function prepareSheet(){
  // A clean sheet never contains typed answers, personal data or progress.
  const tasks=[0,1,2].flatMap(i=>pairs[(pairIndex+i)%pairs.length]);
  $('worksheet').innerHTML=`<p class="kicker">MathExam · 5–6 классы · Дроби</p>
    <h2>Сложить или вычесть?</h2><p>Подчеркни, что нужно найти. Запиши действие, решение и единицы измерения.</p>
    ${tasks.map((p,i)=>`<section><strong>${i+1}.</strong> ${typeset(p.text)}<div></div></section>`).join('')}
    <p>Выбери две похожие задачи и объясни, почему у них разные знаки.</p>
    <p>mathexam.space/route/fractions/change/</p>`;
}
$('print').hidden=false;
$('assign').hidden=false;
$('assign').ontoggle=()=>{if($('assign').open)$('assign').scrollIntoView({block:'nearest'});};
$('pick').onchange=()=>{$('shareStatus').textContent='';};
$('sendPair').onclick=()=>copyURL(linkFor($('pick').selectedIndex),$('shareStatus'));
$('openPair').onclick=()=>{
  pairIndex=$('pick').selectedIndex;
  $('assign').open=false;
  startPair();
};
$('print').onclick=()=>{prepareSheet();window.print();};
window.addEventListener('beforeprint',prepareSheet);
window.addEventListener('hashchange',()=>begin(true));
begin();
})();
