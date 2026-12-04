/*
 * Compact derivative-foundations bridge adapted from reviewed Fable materials:
 * MathExam-prirashchenie-funktsii.html sha256 911ac09411d59fbd49fff1ae7a93eeb58920907ee659197e19ba38abd47546ea
 * MathExam-naklon-kasatelnoy.html sha256 13e818aa1c97122a43402bdd943b2d748ed42540f1881ae05388fb113e2948a8
 * Exact conditions, answers and error-specific feedback are retained below.
 */
(function(){'use strict';
const BANK={
 functions:{
  title:'Сначала увидь изменение',
  intro:'Два значения — один переход. Открой начало и конец, затем найди разность.',
  cases:[
   {kind:'values',label:'Разбор',prompt:'f(x) = x² + 1. Найди Δf при переходе от x = 3 к x = 5.',start:'f(3) = 10',end:'f(5) = 26',choices:['−16','16','36'],correct:1,
    feedback:['С какого значения начали? Запиши f(5) первым, затем вычти f(3).','Верно. В конце 26, в начале 10: 26 − 10 = 16.','36 получилось при сложении значений. Нужно узнать, на сколько одно больше другого.']},
   {kind:'values',label:'Самостоятельно',prompt:'f(x) = 2x² − 3x. Найди Δf при переходе от x = 1 к x = 4.',start:'f(1) = −1',end:'f(4) = 20',choices:['−21','20','21'],correct:2,
    feedback:['Так получится при движении от 4 к 1. Проверь направление перехода.','20 — значение функции в конце. От какой отметки началось изменение?','Верно. Конечное значение 20 минус начальное −1 даёт 21.']}
  ]
 },
 derivative:{
  title:'Пройди по касательной',
  intro:'Сначала шаг вправо, потом изменение высоты. Наклон — это Δy ÷ Δx.',
  cases:[
   {kind:'slope',label:'Разбор',prompt:'Касательная проходит через (1; 3) и (4; 9). Найди производную в точке касания.',start:'Δx = 4 − 1 = 3',end:'Δy = 9 − 3 = 6',choices:['3','2','6'],correct:1,
    feedback:['3 — шаг по горизонтали. Для наклона нужен ещё подъём.','Верно. Подъём 6 делим на шаг вправо 3: производная равна 2.','6 — весь подъём. Вопрос просит подъём за один шаг вправо.']},
   {kind:'slope',label:'Самостоятельно',prompt:'Касательная проходит через (2; 10) и (5; 1). Найди её наклон. Сохрани знак.',start:'Δx = 5 − 2 = 3',end:'Δy = 1 − 10 = −9',choices:['9','3','−3'],correct:2,
    feedback:['9 — расстояние по вертикали без направления и без шага вправо.','3 — величина без знака. Посмотри: при движении вправо касательная опускается.','Верно. Спуск −9 делим на шаг вправо 3: наклон равен −3.']}
  ]
 }
};
const template=document.createElement('template');
template.innerHTML=`<style>
:host{display:block;max-width:72rem;margin:1rem auto;padding:0 1rem;color:#17372c;font:1rem/1.45 system-ui,sans-serif}
section{background:#fff;border:1px solid #b9cbc2;border-radius:16px;padding:clamp(1rem,3vw,1.5rem);box-shadow:0 6px 22px #17372c0c}
.eyebrow{margin:0;color:#6b4c19;font-size:.8rem;font-weight:800;letter-spacing:.05em;text-transform:uppercase}h2{margin:.25rem 0 .35rem;font-size:clamp(1.25rem,4vw,1.65rem)}.intro{margin:.2rem 0 1rem;color:#4e635a}.prompt{font-size:1.08rem;font-weight:650}
.motion{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:.55rem;margin:.8rem 0}.slot{min-height:3.25rem;padding:.65rem;border:2px dashed #9eb3a8;border-radius:10px;background:#f5f8f3;font-variant-numeric:tabular-nums}.slot b{display:block}.arrow{font-size:1.3rem;color:#35705a}
.actions,.choices{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.7rem}button{min-height:44px;padding:.55rem .85rem;border:1px solid #527865;border-radius:9px;background:#fff;color:inherit;font:inherit;font-weight:700;cursor:pointer}button.primary{background:#176c5b;color:white}button:disabled{opacity:.48;cursor:not-allowed}button:focus-visible{outline:3px solid #bf5b18;outline-offset:2px}.wrong{background:#fff0e4;border-color:#a64e24}.correct{background:#dcefe2;border-color:#2e704c}.feedback{min-height:1.5em;margin:.75rem 0 0}.feedback[data-kind=wrong]{border-left:4px solid #b65b29;padding-left:.65rem}.feedback[data-kind=right]{border-left:4px solid #39805b;padding-left:.65rem}.counter{font-size:.9rem;color:#53695f}
[hidden]{display:none!important}@media(max-width:520px){:host{padding:0 .55rem}.motion{grid-template-columns:1fr}.arrow{transform:rotate(90deg);justify-self:center}.choices button{flex:1 1 28%}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style><section aria-labelledby="bridge-title"><p class="eyebrow"></p><h2 id="bridge-title"></h2><p class="intro"></p><p class="prompt"></p><div id="bridge-steps" class="motion" aria-live="polite"><div class="slot first">Нажми «Сделать первый шаг»</div><span class="arrow" aria-hidden="true">→</span><div class="slot second">Затем открой второй шаг</div></div><div class="actions"><button type="button" class="primary act" aria-controls="bridge-steps"></button></div><div class="choices" aria-label="Варианты ответа"></div><p class="feedback" role="status" aria-live="polite"></p><div class="actions"><button type="button" class="next" hidden></button></div><p class="counter"></p></section>`;
class FableDerivativeBridge extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'}).append(template.content.cloneNode(true));this.caseIndex=0;this.step=0;this.wrong=new Set();}
 connectedCallback(){this.topic=this.getAttribute('topic');this.bank=BANK[this.topic];if(!this.bank){this.hidden=true;return;}this.$=s=>this.shadowRoot.querySelector(s);this.$('.act').addEventListener('click',()=>this.reveal());this.$('.next').addEventListener('click',()=>this.advance());this.render();}
 reveal(){if(this.step>=2)return;this.step++;this.renderSteps();if(this.step===2)this.$('.choices button:not(:disabled)')?.focus();}
 advance(){if(this.caseIndex===0){this.caseIndex=1;this.step=0;this.wrong.clear();this.render();this.$('.prompt').focus();}else{this.caseIndex=0;this.step=0;this.wrong.clear();this.render();this.$('.act').focus();}}
 get independent(){return this.caseIndex>0;}
 render(){
  const task=this.bank.cases[this.caseIndex];
  this.$('.eyebrow').textContent='Мини-практикум · '+task.label;
  this.$('h2').textContent=this.bank.title;
  this.$('.intro').textContent=this.independent?'Выбери ответ. Если понадобится, открой подсказку.':this.bank.intro;
  this.$('.prompt').textContent=task.prompt;
  this.$('.prompt').tabIndex=-1;
  this.$('.feedback').textContent='';
  this.$('.feedback').removeAttribute('data-kind');
  this.$('.next').hidden=true;
  this.$('.counter').textContent=(this.caseIndex+1)+' из '+this.bank.cases.length;
  this.renderChoices();
  this.renderSteps();
 }
 renderSteps(){
  const task=this.bank.cases[this.caseIndex],act=this.$('.act');
  this.$('.motion').hidden=this.independent&&this.step===0;
  this.$('.first').innerHTML=this.step>=1?'<b>Первый шаг</b>'+task.start:'Нажми «Сделать первый шаг»';
  this.$('.second').innerHTML=this.step>=2?'<b>Второй шаг</b>'+task.end:'Затем открой второй шаг';
  act.hidden=this.step>=2;
  if(this.independent){
   act.textContent=this.step?'Открыть вторую подсказку':'Открыть подсказку';
   act.setAttribute('aria-expanded',String(this.step>0));
  }else{
   act.textContent=this.step?'Сделать второй шаг':'Сделать первый шаг';
   act.removeAttribute('aria-expanded');
  }
  for(const button of this.shadowRoot.querySelectorAll('.choices button')){
   button.disabled=(!this.independent&&this.step<2)||this.wrong.has(Number(button.dataset.choice));
  }
 }
 renderChoices(){
  const task=this.bank.cases[this.caseIndex],box=this.$('.choices');
  box.replaceChildren();
  task.choices.forEach((label,index)=>{
   const button=document.createElement('button');
   button.type='button';
   button.textContent=label;
   button.dataset.choice=index;
   button.addEventListener('click',()=>this.choose(index,button));
   box.append(button);
  });
 }
 choose(index,button){
  const task=this.bank.cases[this.caseIndex],feedback=this.$('.feedback');
  feedback.textContent=task.feedback[index];
  if(index!==task.correct){
   this.wrong.add(index);
   button.classList.add('wrong');
   button.disabled=true;
   feedback.dataset.kind='wrong';
   this.shadowRoot.querySelector('.choices button:not(:disabled)')?.focus();
   return;
  }
  if(this.independent){
   let result='С первой попытки без подсказки.';
   if(this.step>0)result='Решено с подсказкой.';
   else if(this.wrong.size)result='Решено после исправления.';
   feedback.textContent+=' '+result;
  }
  feedback.dataset.kind='right';
  button.classList.add('correct');
  for(const choice of this.shadowRoot.querySelectorAll('.choices button'))choice.disabled=true;
  this.$('.act').hidden=true;
  const next=this.$('.next');
  next.hidden=false;
  next.textContent=this.independent?'Пройти ещё раз':'Новая задача без подсказки';
  next.focus();
 }
}
customElements.define('fable-derivative-bridge',FableDerivativeBridge);
})();
