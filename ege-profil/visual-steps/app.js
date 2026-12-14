'use strict';
(function(){
const $=id=>document.getElementById(id);
const topics={
  13:['Тригонометрия','Окружность и отрезок','Для обеих серий записан общий вид корней с целым n.','Каждая граница отрезка проверена. Все подходящие корни перечислены.'],
  14:['Пирамида','Построение в пирамиде','Названы перпендикулярные прямые. Указано, откуда следуют прямые углы.','Доказательство пункта а) завершено до вычисления в пункте б).'],
  15:['Неравенства','Таблица знаков','Я указал все ограничения и отдельно проверил нули знаменателя.','Знаки и скобки проверены. Ответ дан для исходной переменной.'],
  16:['Кредит','Долг и платёж','Я разделил начисление процентов и погашение долга.','Последний платёж обнуляет долг. Ответ дан в нужных единицах.'],
  18:['Параметры','Число пересечений','Я рассмотрел промежутки и каждое граничное значение параметра.','Я объяснил совпадения корней и доказал полноту ответа.'],
  19:['Целые числа','Проверка гипотезы','Я объяснил, почему более сильный результат невозможен.','Я предъявил пример и проверил все условия задачи.']
};
const nums=Object.keys(topics).map(Number), modes=['По шагам','Закрепление','Самостоятельно'];
const dataKey='mx.visualSteps.2027.1';
let data={},storeOK=true;
function readSaved(id){
  try{return JSON.parse(localStorage.getItem(dataKey+'.'+id))}catch{return null}
}
data.last=readSaved('last');
for(const num of nums)for(let i=0;i<6;i++){const code=num+'/'+i;data[code]=readSaved(code)}
let n,v,id,L,S,timer;
const init=()=>({pos:0,plan:false,review:[],done:false,draft:'',bad:false,tip:false,show:false,help:false,open:false,answer:false,attempts:0,x:null,text:'',marks:[false,false]});
const test=()=>v%3===2&&!S.open;
const steps=()=>test()?[L.final]:L.steps;
const current=()=>S.plan?L.method:steps()[S.pos];
const depth=()=>S.done?L.steps.length:test()||S.plan?0:S.pos+(S.answer?1:0);
const defaultX=(l,k)=>typeof l.control.start==='function'?l.control.start(k):l.control.start;
const escape=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const norm=x=>String(x).toLowerCase().trim().replace(/пи|pi/g,'π').replace(/[−–—]/g,'-').replace(/,/g,'.').replace(/\s+/g,'');
function equals(x,y){
  return equalStepNumbers(x,y) || (stepNumber(y)===null && norm(x)===norm(y));
}
function formatError(q,value){
  if(!value.trim()||q.choices)return '';
  const numeric=[q.a].flat().every(a=>stepNumber(a));
  if(numeric&&(!q.check||q.numeric)&&!stepNumber(value))return 'Введи одно число. Десятичную часть отдели запятой или запиши дробь через / с ненулевым знаменателем.';
  if(q.setVariable&&!compareNumberSets(value,value,q.setVariable)&&!(n===15&&compareNumberSets(value,value,'t')))
    return 'Проверь запись множества. Укажи границы через «;», отдельную точку заключи в фигурные скобки. Для объединения подойдёт U.';
  if(q.check&&n===13&&q.a.includes(';')&&value.includes(','))return 'Запятая обозначает десятичную часть. Разделяй числа в списке знаком «;».';
  if(q.check&&n===13&&/[;]\s*[;]|^;|;$/.test(value.trim()))return 'Разделяй значения одним знаком «;». Убери лишний разделитель.';
  if(q.check&&n===13&&norm(value).includes('π')&&norm(value).split(';').some(x=>!x.includes('π')))return 'Используй одну запись для всего списка. Введи либо углы с π, либо только номера делений.';
  return '';
}
function reviewStep(){
  S.help=true;
  const key=S.plan?'выбор способа':String(S.pos+1);
  if(!S.review.includes(key))S.review.push(key);
}
function correct(step,s){
  if(!s.trim() || /\d\s+\d/.test(s) && !step.choices && !step.check)return false;
  if(step.choices)return s===step.a;
  if(step.check)return step.check(s);
  return [step.a].flat().some(a=>equals(a,s));
}
function save(){
  data[id]=S;data.last=id;
  try{localStorage.setItem(dataKey+'.'+id,JSON.stringify(S));localStorage.setItem(dataKey+'.last',JSON.stringify(id));localStorage.setItem(dataKey+'.last.'+n,JSON.stringify(v));storeOK=true}catch{storeOK=false}
  const status=storeOK?'Сохранено на устройстве':'Прогресс только в этой вкладке';
  if($('saved').textContent!==status)$('saved').textContent=status;
  $('saved').classList.toggle('warning',!storeOK);
}
function freeze(){clearInterval(timer);timer=null;if($('play')){$('play').textContent='▷';$('play').setAttribute('aria-label','Показать движение')}}
function go(num,index){const h='#'+num+(index===undefined?'':'/'+index);if(location.hash!==h)location.hash=h;else load()}
function load(){
  freeze();
  const read=/^#(13|14|15|16|18|19)(?:\/([0-5]))?$/.exec(location.hash);
  const fallback=!location.hash&&/^(13|14|15|16|18|19)\/[0-5]$/.test(data.last)?data.last:'13/0';
  [n,v]=read?[+read[1],+(read[2]||0)]:fallback.split('/').map(Number);
  if(read&&read[2]===undefined){
    const last=readSaved('last.'+n);
    if(Number.isInteger(last)&&last>=0&&last<6)v=last;
  }
  id=n+'/'+v;
  L=lessons[n](v);
  L.method.choices=[L.method.a,...Object.keys(L.method.mistakes)];
  const saved=storeOK?readSaved(id):data[id];
  S=Object.assign(init(),saved);
  // Выбор способа хранится отдельно. Номера шагов действующих попыток
  // и ключи истории повторения остаются прежними.
  if(!Array.isArray(S.review))S.review=[];
  S.plan=!test()&&!S.done&&S.pos===0&&(!saved||S.plan===true);
  if(!Number.isInteger(S.pos)||S.pos<0||S.pos>=steps().length||!Array.isArray(S.marks)||typeof S.draft!=='string'||typeof S.text!=='string'){
    S=init();
    S.plan=!test();
  }
  if(!Number.isFinite(S.x)||S.x<L.control.min||S.x>L.control.max)S.x=defaultX(L,depth());
  if(!read||read[2]===undefined)try{history.replaceState(null,'','#'+id)}catch{}
  document.title='№'+n+' · '+L.title+' | MathExam';
  const query=new URLSearchParams(location.search);
  const from=query.get('lesson');
  const same=from&&query.get('number')===String(n)&&/^[a-z0-9-]{1,100}$/.test(from);
  const base=location.protocol==='file:'?'https://mathexam.space/ege-profil/part-two/index.html':'../part-two/index.html';
  $('back').href=base+(same?'#lesson/'+from:'#fipi/2027/'+n);
  $('back').textContent=(same?'← К уроку №':'← К разделу №')+n;
  $('share').href='https://mathexam.space/ege-profil/visual-steps/#'+id;
  $('title').textContent=L.title;
  $('task').innerHTML=L.task;
  $('figtitle').textContent=topics[n][1];
  $('subjects').innerHTML=nums.map(z=>'<button data-sub="'+z+'" aria-pressed="'+(z===n)+'"><b>'+z+'</b> '+topics[z][0]+'</button>').join('');
  $('series').innerHTML=[0,3].map(m=>'<button data-v="'+m+'" aria-pressed="'+(v-v%3===m)+'">Серия '+(m?2:1)+'</button>').join('');
  $('label').textContent='ЕГЭ · Профиль  /  Задание №'+n;
  render(true);
  window.scrollTo(0,0);
}
function path(){
  const start=v-v%3;
  $('path').innerHTML=modes.map((s,m)=>{
    const j=m+start,r=data[n+'/'+j],ok=r?.done;
    return '<button data-v="'+j+'" aria-pressed="'+(v===j)+'"><i>'+(ok?'✓':m+1)+'</i>'+s+(ok&&r.help?' •':'')+'</button>';
  }).join('');
  const count=nums.flatMap(num=>Array.from({length:6},(_,i)=>data[num+'/'+i])).filter(r=>r?.done);
  $('seriesNote').textContent='Завершено '+count.length+' из 36  ·  с разбором или подсказкой '+count.filter(r=>r.help).length;
}
function figure(){
  const c=L.control;
  $('picture').innerHTML=L.draw(depth(),S.x);
  $('readout').textContent=c.format(S.x);
  $('x').value=S.x;
  $('x').setAttribute('aria-valuetext',c.format(S.x));
  $('less').disabled=S.x<=c.min;
  $('more').disabled=S.x>=c.max;
}
function move(x,manual=true){
  if(manual)freeze();
  const c=L.control;
  S.x=Math.min(c.max,Math.max(c.min,Number(x.toFixed(6))));
  figure();save();
}
function control(){
  const c=L.control;
  $('ctrl').innerHTML='<div class="line"><label for="x">'+c.name+'</label><output id="readout" for="x"></output></div><div class="row"><button id="less" aria-label="На шаг назад">−</button><input type="range" id="x" min="'+c.min+'" max="'+c.max+'" step="'+c.step+'"><button id="more" aria-label="На шаг вперёд">+</button><button id="play" aria-label="Показать движение" title="Пуск или пауза">▷</button></div>';
  $('x').oninput=e=>move(+e.target.value);
  $('less').onclick=()=>move(S.x-c.step);
  $('more').onclick=()=>move(S.x+c.step);
  $('resetFig').onclick=()=>move(defaultX(L,depth()));
  $('play').onclick=()=>{
    if(timer){freeze();return}
    if(S.x>=c.max)move(c.min);
    $('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Пауза');
    timer=setInterval(()=>{move(S.x+c.step,false);if(S.x>=c.max)freeze()},Math.min(1600,Math.max(95,7600*c.step/(c.max-c.min))));
  };
  figure();
}
function keys(step){
  const a=[step.a].flat().join('');
  const arr=n===18&&a.includes('∪')?['(',')','[',']','{','}',';','∪','∞']:n===15&&a.includes('∪')?['(',')','[',']',';','∪','∞','−','/']:a.includes(';')&&n===13?['−',';','π','/']:a.includes('/')?['−','/']:a.includes('+')?['−','+']:a.includes(';')?[';']:[];
  return arr.length?'<div class="keys">'+arr.map(x=>'<button type="button" data-key="'+x+'">'+x+'</button>').join('')+'</div>':'';
}
function feedback(){
  if(!S.bad&&!S.tip)return '';
  const q=current();
  let html='',message='';
  if(S.bad){
    const issue=formatError(q,S.draft);
    if(!S.draft.trim())message=q.choices?'Выбери один вариант.':'Заполни поле.';
    else if(issue)message=issue;
    else if(test())message='Ответ пока не совпал. Можно исправить его или перейти к разбору.';
    else message=q.diagnose?.(S.draft)||
      Object.entries(q.mistakes||{}).find(([key])=>equals(S.draft,key))?.[1]||q.hint;
    html='<div class="fb bad"><strong>'+(!S.draft.trim()?'Нужен ответ':issue?'Проверь запись':'Проверь ещё раз')+'</strong>'+message+'</div>';
  }
  if(S.tip&&!test()&&message!==q.hint)html+='<div class="fb tip"><strong>Подсказка</strong>'+q.hint+'</div>';
  return html;
}
function ordered(list){
  const l=list.slice();let seed=n*31+v*23+S.pos*101;
  for(let i=l.length-1;i>0;i--){seed=seed*16807%2147483647;const j=seed%(i+1);[l[i],l[j]]=[l[j],l[i]]}
  return l;
}
function proof(l,k){return '<ol>'+l.steps.slice(0,k).map(s=>'<li>'+s.why+'</li>').join('')+'</ol>'}
function notes(){
 const full=S.done;
 const prior=full?L.steps.length:S.pos;
 const repeat=full&&S.review.length
   ? '<p class="small">Перед следующей задачей закрой решение и повтори отмеченные шаги ('+escape(S.review.join(', '))+'). Объясни каждый ход своими словами.</p>'
   : '';
 $('notes').innerHTML=repeat+(prior?'<details id="reason" '+(full?'open':'')+'><summary>'+(full?'Письменное решение':'Предыдущие шаги · '+prior)+'</summary>'+proof(L,prior)+(full?'<p><b>Ответ.</b> '+L.answer+'</p>':'')+'</details>':'')+
 '<details id="sketch" '+(S.text||test()&&!full?'open':'')+'><summary>Мой черновик</summary><p class="small">Запиши обоснование здесь или в тетради. Текст остаётся на устройстве.</p><textarea aria-label="Мой черновик" maxlength="5000" placeholder="Сначала я…"></textarea></details>'+
 (full?'<details open><summary>Сверь запись в тетради</summary><p class="small">Эти пункты проверяешь ты. Программа не оценивает текст доказательства.</p>'+topics[n].slice(2).map((t,i)=>'<label><input type="checkbox" data-mark="'+i+'" '+(S.marks[i]?'checked':'')+'> '+t+'</label>').join('')+'</details>':'');
 const text=$('sketch').querySelector('textarea');text.value=S.text;
 text.oninput=()=>{S.text=text.value;save()};
}
function render(reset=false){
 freeze();save();path();
 const solo=test()&&!S.done;
 const hide=solo&&n!==14;
 $('workspace').classList.toggle('solo',hide);
 $('picture').closest('.visual').hidden=hide;
 $('ctrl').hidden=$('resetFig').hidden=solo;
 if(!hide){
   if(reset||!$('x'))control();else figure();
   const caption=$('picture').querySelector('.caption');
   if(caption)caption.hidden=solo;
 }else{
   $('picture').replaceChildren();
   $('ctrl').replaceChildren();
 }
 const q=current(),total=steps().length,i=S.pos;
 const next=v===5?nums[(nums.indexOf(n)+1)%nums.length]:n;
 const nextLabel=v===5?'К №'+next:v===2?'Ко второй серии':v%3===0?'К закреплению':'Решить самостоятельно';
 const bar='<div class="line"><span class="label">'+(test()?'Проверка без подсказок':S.plan?'Выбор способа':'Шаг '+(i+1)+' из '+total)+'</span>'+
   (test()||S.plan?'':'<span class="dots" aria-hidden="true">'+steps().map((_,j)=>'<i class="'+(j<i||j===i&&S.answer?'past':j===i?'here':'')+'"></i>').join('')+'</span>')+'</div>';
 const h='<h3 id="question" tabindex="-1">'+q.q+'</h3>';
 const back=!test()&&(!S.plan||S.answer)?'<button class="plain" data-act="prev">← '+(S.answer?'Повторить шаг':'Шаг назад')+'</button>':'';
 if(S.done){
   $('work').innerHTML='<div class="label">'+(S.help?'Завершено с помощью':test()?(S.attempts?'Исправлено самостоятельно':'Ответ совпал с первой попытки'):'Все шаги пройдены')+'</div><h3>Сверь решение</h3><div class="fb answer">'+L.answer+'</div><p style="margin-top:14px">Проверь обоснование по образцу ниже. Учитывай каждый пункт условия.</p><div class="actions"><button class="plain" data-act="solution">К решению ↓</button><button class="primary" data-sub="'+next+'" data-v="'+((v+1)%6)+'">'+nextLabel+' →</button></div>';
 }else if(S.answer){
   $('work').innerHTML=bar+h+'<div class="fb" role="status"><strong>'+(S.show?'Разбор шага':'Верно')+'</strong>'+q.why+'</div><div class="actions">'+back+'<button class="primary" data-act="next">'+(i+1<total?'Следующий шаг →':'Сверить решение →')+'</button></div>';
 }else{
   const choice=q.choices;
   const opts=choice?'<div class="choices" role="group" aria-labelledby="question">'+ordered(choice).map(a=>'<button type="button" aria-pressed="'+(a===S.draft)+'" data-choice="'+escape(a)+'">'+escape(a)+'</button>').join('')+'</div>':'';
   const field=choice?'':'<input id="entry" type="text" maxlength="180" autocomplete="off" aria-labelledby="question" value="'+escape(S.draft)+'" placeholder="Твой ответ">'+(q.unit?'<span>'+q.unit+'</span>':'');
   const help=test()?'<button class="plain" data-act="guided">Разобрать по шагам</button>':(!S.tip?'<button class="plain" data-act="tip">Подсказка</button>':'<button class="plain" data-act="show">Показать этот шаг</button>');
   $('work').innerHTML=bar+(test()?'<p class="small" style="margin-top:10px">Сначала запиши полное решение в тетради. Здесь проверяется ответ.</p>':'')+h+'<form id="form">'+opts+'<div class="row entry">'+field+'<button class="primary" id="check">Проверить</button></div>'+(!choice?keys(q):'')+'</form><div id="feedback" aria-live="polite">'+feedback()+'</div><div class="actions">'+back+help+'</div>';
   $('form').onsubmit=e=>{
     e.preventDefault();freeze();
     S.draft=choice?S.draft:$('entry').value;
     if(!correct(q,S.draft)){
       S.bad=true;
       if(S.draft.trim()&&!formatError(q,S.draft)){
         if(!test()){
           reviewStep();
           const probe=q.probe?.(S.draft);
           if(Number.isFinite(probe))move(probe);
         }
         S.attempts++;
         if(!test()&&!S.tip&&(S.attempts>=2||!q.mistakes&&!q.diagnose)){S.tip=true;render();follow();return}
       }
       $('feedback').innerHTML=feedback();save();follow();return;
     }
     S.bad=false;S.tip=false;
     if(test())S.done=true;else S.answer=true;
     S.x=defaultX(L,depth());render();follow();
   };
   if(!choice)$('entry').oninput=e=>draft(e.target.value);
 }
 notes();
}
function draft(s){S.draft=s;if(S.bad){S.bad=false;$('feedback').innerHTML=feedback()}save()}
function follow(){
 const el=$('work');
 if(el.getBoundingClientRect().top<0||el.getBoundingClientRect().bottom>innerHeight)el.scrollIntoView({block:'nearest'});
 const b=el.querySelector('[data-act=next], [data-act=solution]')||$('question');if(b&&document.activeElement===document.body)b.focus({preventScroll:true});
}
function resetStep(){S.draft='';S.bad=S.answer=S.show=S.tip=false;S.attempts=0;S.x=defaultX(L,depth())}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.v!==undefined||d.sub){go(+(d.sub||n),d.v===undefined?undefined:+d.v);return}
 if(d.choice!==undefined){
   draft(d.choice);
   for(const btn of document.querySelectorAll('[data-choice]'))btn.setAttribute('aria-pressed',btn===b);
   return;
 }
 if(d.key){
   const el=$('entry');if(el.value.length>=el.maxLength&&el.selectionStart===el.selectionEnd)return;el.setRangeText(d.key,el.selectionStart,el.selectionEnd,'end');el.focus();draft(el.value);return;
 }
 switch(d.act){
 case 'next':
   if(S.plan){S.plan=false;resetStep()}
   else if(S.pos+1===steps().length){S.done=true;S.x=defaultX(L,L.steps.length)}
   else{S.pos++;resetStep()}
   break;
 case 'prev':if(!S.answer){if(S.pos===0)S.plan=true;else S.pos--}resetStep();break;
 case 'tip':reviewStep();S.tip=true;break;
 case 'show':reviewStep();S.show=S.answer=true;S.x=defaultX(L,depth());break;
 case 'guided':S.plan=S.open=S.help=true;S.pos=0;resetStep();break;
 case 'solution':$('reason').open=true;$('reason').scrollIntoView({block:'start'});return;
 default:return;
 }
 render();follow();
});
$('notes').onchange=e=>{if(e.target.dataset.mark!==undefined){S.marks[+e.target.dataset.mark]=e.target.checked;save()}};
$('retry').onclick=()=>{$('retryDialog').returnValue='';$('retryDialog').showModal()};
$('retryDialog').onclose=()=>{if($('retryDialog').returnValue==='yes'){delete data[id];try{localStorage.removeItem(dataKey+'.'+id)}catch{}load()}};
$('jump').onclick=()=>{$('work').scrollIntoView({block:'start'});($('question')||$('work').querySelector('button'))?.focus({preventScroll:true})};
window.addEventListener('hashchange',load);
function printMarkup(mode){
 let out='',page=0;
 const head=(num,label)=>'<section class="printPage p'+num+'"><div class="phead"><b>MathExam</b>ЕГЭ · Профильная математика<span>'+label+' &nbsp; / &nbsp; '+(++page)+'</span></div><h2>№'+num+' &nbsp; '+topics[num][0]+'</h2>';
 const foot=(num,index)=>'<div class="pfoot">Авторские учебные задачи · MathExam <a href="https://mathexam.space/ege-profil/visual-steps/#'+num+'/'+index+'">Открыть тренажёр №'+num+'</a></div></section>';
 for(const num of mode==='one'?[n]:nums){
   if(mode!=='keys')out+=head(num,'Самостоятельная работа')+'<p class="pname">Имя _____________________________________ &nbsp; Дата ___________________</p>';
   for(const j of mode==='one'?[v]:[2,5]){
     const l=lessons[num](j),numText=j<3?'1':'2';
     const desc='<h3>'+(mode==='one'?'Условие':'Серия '+numText)+' · '+l.title+'</h3><p>'+l.task+'</p>';
     if(mode==='keys')out+=head(num,'Решение')+desc+'<div class="mini">'+l.draw(l.steps.length,num===13?(j===2?7:11):num===18?(j===2?2:10):defaultX(l,l.steps.length))+'</div>'+proof(l,l.steps.length)+'<p class="pans"><b>Ответ.</b> '+l.answer+'</p>'+foot(num,j);
     else out+='<div class="pw">'+desc+(num===14?'<div class="shape">'+l.draw(0,defaultX(l,0))+'</div>':'')+'<div class="lines">'+'<div></div>'.repeat(mode==='one'?24:10)+'</div></div>';
   }
   if(mode!=='keys')out+=foot(num,mode==='one'?v:2);
 }
 return out;
}
let printMode='one';
$('paper').onclick=()=>{freeze();$('printDialog').returnValue='';$('printDialog').showModal()};
$('printDialog').onclose=()=>{
 const mode=$('printDialog').returnValue;
 if(['one','sheet','keys'].includes(mode)){printMode=mode;$('prints').innerHTML=printMarkup(mode);window.print()}
};
window.addEventListener('beforeprint',()=>{$('prints').innerHTML=printMarkup(printMode)});
window.addEventListener('afterprint',()=>{printMode='one';$('prints').innerHTML=''});
load();
})();
