/* Live mathematics: self-contained learning tasks. No API, analytics or storage. */
(function(){
'use strict';
const esc=s=>String(s);
const frac=(n,d)=>'<span class="me-live-fraction" aria-label="'+n+'/'+d+'"><span>'+n+'</span><span>'+d+'</span></span>';
const button=(label,id)=>'<button type="button" data-action="'+id+'">'+label+'</button>';
const status=(el,txt)=>{el.querySelector('.me-live-answer').textContent=txt;};
function checkOnEnter(check) {
 return event => {
  if (event.key !== 'Enter' || event.isComposing) return;
  // Checking may focus the next button. Consume this keystroke before changing focus.
  event.preventDefault();
  check();
 };
}
function fraction(el,w){
 const cases=[[1,2,1,3],[1,4,1,6],[2,3,1,4]];
 let idx=0,stage=0,den=0;
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 function render(){
  const [a,b,c,d]=cases[idx],l=b*d/gcd(b,d),n1=a*l/b,n2=c*l/d;
  const strip=(n,k,grid)=>'<div class="me-live-strip me-live-gridstrip" aria-hidden="true" style="--fill:'+(100*k/n)+'%;--unit:'+(100/grid)+'%"></div>';
  const choices=[...new Set([b+d-1,b+d,l,l*2])].sort((a,b)=>a-b);
  w.innerHTML='<div class="me-live-stage">Пример '+(idx+1)+' · '+['Найди одинаковые доли','Приведи дроби','Сложи доли','Получилось!'][stage]+'</div><div class="me-live-example">'+frac(a,b)+' + '+frac(c,d)+(stage>=2?' = '+frac(n1,l)+' + '+frac(n2,l):'')+(stage===3?' = '+frac(n1+n2,l):'')+'</div><div class="me-live-strip-row"><span>'+frac(stage>=2?n1:a,stage>=2?l:b)+'</span>'+strip(b,a,den||b)+'</div><div class="me-live-strip-row"><span>'+frac(stage>=2?n2:c,stage>=2?l:d)+'</span>'+strip(d,c,den||d)+'</div><div class="me-live-controls">'+(stage===0?'<p class="me-live-task">На сколько одинаковых частей разрезать каждое целое?</p>'+choices.map(x=>button(String(x),'den-'+x)).join(''):stage===1?'<p class="me-live-task">НОК = '+l+'. Сколько долей нового размера в каждой дроби?</p><label>Первая: <input type="number" inputmode="numeric" data-first min="0"></label><label>Вторая: <input type="number" inputmode="numeric" data-second min="0"></label>'+button('Проверить','convert'):stage===2?'<p class="me-live-task">Сколько одинаковых долей вместе?</p><label>Числитель <input type="number" inputmode="numeric" data-sum min="0"></label>'+button('Проверить','sum'):button('Другой пример','next'))+button('Заново','reset')+'</div>';
  if(stage===0)for(const n of choices)w.querySelector('[data-action=den-'+n+']').addEventListener('click',()=>{den=n;if(n===l){stage=1;render();status(el,'Совпали границы обеих закрашенных частей. Это наименьший общий знаменатель.');w.querySelector('input').focus();}else{render();status(el,n%b===0&&n%d===0?'Доли совпадают, но '+n+' не самое маленькое общее кратное. Найди меньше.':'Посмотри на границы закрашенных частей и линии разреза. Число должно делиться и на '+b+', и на '+d+'.');w.querySelector('[data-action=den-'+n+']').focus();}});
  if(stage===1){const check=()=>{const x=w.querySelector('[data-first]'),y=w.querySelector('[data-second]');if(x.value!==''&&y.value!==''&&Number(x.value)===n1&&Number(y.value)===n2){stage=2;render();status(el,'Точно! Теперь обе дроби выражены в одинаковых долях.');w.querySelector('input').focus();}else status(el,'Посчитай закрашенные новые клетки на каждой полоске. Знаменатель меняется, закрашенная длина — нет.');};w.querySelector('[data-action=convert]').addEventListener('click',check);w.querySelectorAll('input').forEach(i=>i.addEventListener('keydown',checkOnEnter(check)));}
  if(stage===2){const check=()=>{let i=w.querySelector('[data-sum]');if(i.value!==''&&Number(i.value)===n1+n2){stage=3;render();status(el,'Верно! Складываем число одинаковых долей, не их размер.');w.querySelector('[data-action=next]').focus();}else status(el,'Сложи '+n1+' и '+n2+'. Знаменатель '+l+' остаётся тем же.');};w.querySelector('[data-action=sum]').addEventListener('click',check);w.querySelector('input').addEventListener('keydown',checkOnEnter(check));}
  w.querySelector('[data-action=next]')?.addEventListener('click',()=>{idx=(idx+1)%cases.length;stage=0;den=0;render();status(el,'Попробуй теперь сам, на других дробях.');w.querySelector('button').focus();});
  w.querySelector('[data-action=reset]').addEventListener('click',()=>{stage=0;den=0;render();status(el,'');w.querySelector('button').focus();});
 }render();
}
function division(el,w){
 const cases=[[276,12],[384,16],[468,18]];
 let idx=0,step=0;
 function render(){
  const [a,b]=cases[idx],p=Math.floor(a/10),q1=Math.floor(p/b),m1=b*q1,r1=p-m1,d=a%10,next=r1*10+d,q2=Math.floor(next/b),m2=q2*b,q=q1*10+q2;
  const stages=[
   ['Сколько раз '+b+' помещается в '+p+'?',q1,'Выбирай наибольшую цифру, при которой произведение не больше '+p+'.'],
   ['Умножь '+b+' на '+q1+'. Что записать под '+p+'?',m1,'Произведение: '+b+' × '+q1+'.'],
   ['Вычти '+m1+' из '+p+'.',r1,'Остаток должен быть меньше '+b+'.'],
   ['Снеси последнюю цифру '+d+'. Какое число получилось?',next,'Запиши '+d+' справа от остатка '+r1+'.'],
   ['Сколько раз '+b+' помещается в '+next+'?',q2,'Подбери вторую цифру частного.'],
   ['Умножь '+b+' на '+q2+'. Что вычитаем?',m2,'Вычисли '+b+' × '+q2+'.'],
   ['Каков окончательный остаток?',next-m2,'Вычти '+m2+' из '+next+'.']];
  const notebook='<div class="me-live-notebook" role="img" aria-label="Деление '+a+' на '+b+', частное '+(step===0?'пока неизвестно':step<5?q1:q)+'"><div class="me-live-long-left"><div> '+a+'</div><div class="me-live-long-line">'+(step>=2?'−'+String(m1).padStart(2,' ')+' ':'　')+'</div><div>'+(step>=4?' '+String(next).padStart(3,' '):step>=3?' '+String(r1).padStart(2,' ')+' ':'　')+'</div><div class="me-live-long-line">'+(step>=6?'−'+String(m2).padStart(3,' '):'　')+'</div><div>'+(step>=7?' '+String(next-m2).padStart(3,' '):'　')+'</div></div><div class="me-live-long-right"><div>'+b+'</div><div>'+(step>=5?q:step>=1?q1+'?':'?')+'</div></div></div>';
  w.innerHTML='<div class="me-live-columns">'+notebook+'<div class="me-live-question">'+(step===stages.length?'<div class="me-live-example">'+a+' : '+b+' = '+q+'</div>'+button('Другой пример','next'):'<div class="me-live-stage">Пример '+(idx+1)+' · шаг '+(step+1)+' из '+stages.length+'</div><label class="me-live-task">'+stages[step][0]+' <input type="number" inputmode="numeric" data-answer min="0"></label><div class="me-live-controls">'+button('Проверить шаг','check')+button('Подсказка','hint')+'</div>')+button('Заново','reset')+'</div></div>';
  const check=()=>{const i=w.querySelector('input'),s=stages[step];if(i.value.trim()!==''&&Number(i.value)===s[1]){step++;render();status(el,step===stages.length?'Готово. Проверка: '+q+' × '+b+' = '+a+'.':'Верно. Запись в уголке обновилась.');w.querySelector('input,button').focus();}else status(el,'Пока нет. '+s[2]);};
  w.querySelector('[data-action=check]')?.addEventListener('click',check);w.querySelector('[data-action=hint]')?.addEventListener('click',()=>status(el,stages[step][2]));w.querySelector('input')?.addEventListener('keydown',checkOnEnter(check));w.querySelector('[data-action=next]')?.addEventListener('click',()=>{idx=(idx+1)%cases.length;step=0;render();status(el,'Теперь такой же цикл на другом примере.');w.querySelector('input').focus();});w.querySelector('[data-action=reset]').addEventListener('click',()=>{step=0;render();status(el,'');w.querySelector('input').focus();});
 }render();
}
function percent(el,w){
 const cases=[[2000,25],[800,15],[1500,40]];
 let idx=0,stage=0;
 function render(){
 const [price,target]=cases[idx],unit=price/100;
 w.innerHTML='<div class="me-live-columns"><div><div class="me-live-grid" aria-hidden="true">'+('<i></i>'.repeat(100))+'</div><p class="me-live-legend">1 клетка = 1% = '+unit+' ₽</p></div><div class="me-live-question"><div class="me-live-stage">Пример '+(idx+1)+' · '+(stage===0?'Найди нужную часть':'Проверь себя')+'</div><div class="me-live-example">'+price.toLocaleString('ru-RU')+' ₽</div><label>Скидка: <strong data-p>0%</strong><br><input type="range" min="0" max="100" step="1" value="'+(stage?target:0)+'" aria-label="Размер скидки в процентах" '+(stage?'disabled':'')+'></label><p class="me-live-legend">Оранжевая часть — скидка. Зелёная — остаток цены.</p><div class="me-live-controls">'+(stage===0?'<p class="me-live-task">Установи скидку '+target+'%.</p>'+button('Проверить скидку','target'):stage===1?'<label>Сколько рублей заплатим? <input type="number" inputmode="numeric" data-answer min="0"></label>'+button('Проверить цену','price'):button('Другой пример','next'))+button('Заново','reset')+'</div></div></div>';
 const range=w.querySelector('input[type=range]'),cells=[...w.querySelectorAll('.me-live-grid i')];
 function draw(){const n=Number(range.value);cells.forEach((c,i)=>c.classList.toggle('discount',i<n));w.querySelector('[data-p]').textContent=n+'%';if(!stage)status(el,'Закрашено '+n+' из 100 клеток. Скидка: '+(unit*n).toLocaleString('ru-RU')+' ₽.');}
 range.addEventListener('input',draw);draw();
 w.querySelector('[data-action=target]')?.addEventListener('click',()=>{if(Number(range.value)===target){stage=1;render();status(el,'Скидка '+target+'% составляет '+price*target/100+' ₽. Сколько осталось заплатить?');w.querySelector('[data-answer]').focus();}else status(el,'Нужно закрасить ровно '+target+' клеток из 100.');});
 const check=()=>{const i=w.querySelector('[data-answer]');let val=Number(i.value);if(i.value!==''&&val===price*(100-target)/100){stage=2;render();status(el,'Верно! Скидка — '+price*target/100+' ₽, платим '+val+' ₽.');w.querySelector('[data-action=next]').focus();}else status(el,val===price*target/100?'Ты нашёл скидку, а не новую цену. Вычти скидку из первоначальной цены.':'Посчитай стоимость зелёных клеток: осталось '+(100-target)+'%.');};
 w.querySelector('[data-action=price]')?.addEventListener('click',check);w.querySelector('[data-answer]')?.addEventListener('keydown',checkOnEnter(check));w.querySelector('[data-action=next]')?.addEventListener('click',()=>{idx=(idx+1)%cases.length;stage=0;render();});w.querySelector('[data-action=reset]').addEventListener('click',()=>{stage=0;render();});
 }render();
}
function equation(el,w){
 const cases=[[2,3,9],[3,2,14],[2,5,15]];
 let idx=0,step=0;
 function render(){
 const [a,b,c]=cases[idx],right=c-b,x=right/a;
 const weights=(n,k=0)=>'<div class="me-live-pan">'+('<b class="variable">x</b>'.repeat(k))+('<b>1</b>'.repeat(n))+'</div>';
 w.innerHTML='<div class="me-live-stage">Пример '+(idx+1)+' · '+['Сохрани равновесие','Найди массу одного груза','Проверь ответ'][step]+'</div><div class="me-live-example">'+[a+'x + '+b+' = '+c,a+'x = '+right,'x = '+x][step]+'</div><div class="me-live-balance" role="img" aria-label="'+[a+' неизвестных и '+b+' единиц равны '+c+' единицам',a+' неизвестных равны '+right+' единицам','Одно неизвестное равно '+x+' единицам'][step]+'">'+weights(step===0?b:0,step===2?1:a)+'<b>=</b>'+weights([c,right,x][step])+'</div><div class="me-live-controls">'+(step===0?'<p class="me-live-task">Как убрать лишние грузы, не нарушив равенство?</p>'+button('Убрать '+b+' только слева','wrong')+button('Убрать по '+b+' с обеих сторон','next'):step===1?'<p class="me-live-task">Как узнать массу одного груза?</p>'+button('Разделить обе стороны на '+a,'next')+button('Вычесть '+a+' с обеих сторон','wrong'):button('Другой пример','new'))+button('Заново','reset')+'</div>';
 w.querySelector('[data-action=wrong]')?.addEventListener('click',()=>status(el,step===0?'Если убрать грузы только слева, чаши уже не будут равны. Сделай одно и то же с обеими сторонами.':'Вычитание сохраняет равенство, но не оставляет один x. Нужно разделить обе стороны на число одинаковых грузов.'));
 w.querySelector('[data-action=next]')?.addEventListener('click',()=>{step++;render();status(el,step===1?'Одинаковое действие на обеих сторонах сохранило равенство.':'x = '+x+'. Проверка: '+a+' × '+x+' + '+b+' = '+c+'.');w.querySelector('[data-action=next], [data-action=new]').focus();});
 w.querySelector('[data-action=new]')?.addEventListener('click',()=>{idx=(idx+1)%cases.length;step=0;render();status(el,'Новое равенство — тот же принцип.');w.querySelector('button').focus();});
 w.querySelector('[data-action=reset]').addEventListener('click',()=>{step=0;render();status(el,'');w.querySelector('button').focus();});
 }render();
}
function geometry(el,w){
 let assembled=false, transferring=false, checked=false;
 w.innerHTML='<div class="me-live-columns"><svg class="me-live-geometry" viewBox="0 0 340 225" role="img" aria-label="Треугольник с изменяемым углом B"><polygon data-tr fill="#d9eee8" stroke="#256f66" stroke-width="3" stroke-linejoin="round"/><g font-size="15" font-family="system-ui" fill="#193d40" font-weight="650"><text data-a>A: 48°</text><text data-b></text><text data-c></text></g></svg><div class="me-live-question"><label>Измени угол B: <b data-bval>67°</b><br><input type="range" min="30" max="85" value="67" step="1" aria-label="Угол B в градусах"></label><div data-discovery><p class="me-live-task">Измени форму треугольника. Как думаешь, меняется ли сумма его углов?</p><div class="me-live-controls">'+button('Меняется','wrong')+button('Всегда 180°','guess')+'</div></div><div data-assembly hidden><button type="button" data-action="assemble">Сложить три угла рядом</button><svg data-wedges viewBox="0 0 280 130" role="img" aria-label="Три угла складываются в развёрнутый угол" hidden></svg><p class="me-live-example" data-expr></p><button type="button" data-action="predict" hidden>Предсказать третий угол</button></div><form data-prediction hidden><label>Чему теперь равен угол C? <input data-answer type="text" inputmode="decimal" size="5" autocomplete="off"> °</label><button type="submit">Проверить угол</button></form>'+button('Заново','reset')+'</div></div>';
 const input=w.querySelector('input[type=range]'),wedges=w.querySelector('[data-wedges]');
 const prediction=w.querySelector('[data-prediction]'), response=prediction.querySelector('[data-answer]');
 const transfer=w.querySelector('[data-action=predict]'), assembly=w.querySelector('[data-assembly]');
 const rad=n=>n*Math.PI/180;
 function sector(start,end,color){const x=140,y=110,r=85;const pt=t=>[x+r*Math.cos(rad(t)),y-r*Math.sin(rad(t))].join(' ');return '<path d="M '+x+' '+y+' L '+pt(start)+' A '+r+' '+r+' 0 0 0 '+pt(end)+' Z" fill="'+color+'" stroke="#fff" stroke-width="2"/>';}
 function render(){
 const b=Number(input.value),c=132-b,A=[42,185],B=[288,185],side=246*Math.sin(rad(b))/Math.sin(rad(c)),C=[42+side*Math.cos(rad(48)),185-side*Math.sin(rad(48))];
 const factor=Math.min(1,155/Math.max(1,185-C[1])),map=p=>[165+(p[0]-165)*factor,185+(p[1]-185)*factor],a=map(A),bb=map(B),cc=map(C);
 w.querySelector('[data-tr]').setAttribute('points',[a,bb,cc].map(p=>p.join(',')).join(' '));
 for(const [attr,p,label,color] of [['data-a',a,'A: 48°','#256f66'],['data-b',bb,'B: '+b+'°','#a76316'],['data-c',cc,transferring&&!checked?'C: ?':'C: '+c+'°','#476b9d']]){const t=w.querySelector('['+attr+']');t.textContent=label;t.setAttribute('fill',color);t.setAttribute('x',Math.min(265,Math.max(8,p[0]-28)));t.setAttribute('y',attr==='data-c'?Math.max(16,p[1]-9):p[1]+22);}
 w.querySelector('[data-bval]').textContent=b+'°';
 if(assembled&&(!transferring||checked)){wedges.innerHTML=sector(0,48,'#75b5ac')+sector(48,48+b,'#e3a55c')+sector(48+b,180,'#7798c9')+'<path d="M55 110H225" stroke="#193d40" stroke-width="2"/>';w.querySelector('[data-expr]').textContent='48° + '+b+'° + '+c+'° = 180°';}
 }
 function hideMeasurement(){
  checked=false;
  response.value='';
  wedges.setAttribute('hidden','');
  w.querySelector('[data-expr]').textContent='';
  assembly.hidden=true;
  prediction.hidden=false;
  render();
 }
 input.addEventListener('input',()=>{
  if(transferring){
   hideMeasurement();
   status(el,'Угол B изменился. Найди новый угол C.');
  }else{
   render();
   status(el,assembled?'Углы изменились, а вместе по-прежнему образуют развёрнутый угол.':'Сравни три новых значения.');
  }
 });
 transfer.addEventListener('click',()=>{
  transferring=true;
  // Use fresh angles even when the learner already explored the first transfer value.
  const alternatives=[75,55,82];
  const next=(alternatives.indexOf(Number(input.value))+1)%alternatives.length;
  input.value=alternatives[next];
  w.querySelector('[data-discovery]').hidden=true;
  w.querySelector('[data-action=assemble]').hidden=true;
  hideMeasurement();
  status(el,'Угол A остался равен 48°. Посмотри, каким стал угол B, и рассчитай угол C.');
  response.focus();
 });
 prediction.addEventListener('submit',event=>{
  event.preventDefault();
  const raw=response.value.trim(), b=Number(input.value), c=180-48-b;
  if(!/^\d+(?:[,.]0+)?$/.test(raw)){
   status(el,'Введи число градусов, например 42.');return;
  }
  const value=Number(raw.replace(',','.'));
  if(value!==c){
   status(el,value===48+b?'Это сумма двух известных углов. Сколько градусов осталось до 180°?':value===180-b||value===132?'Ты вычел только один угол. Из 180° нужно вычесть оба известных угла.':'У трёх углов вместе 180°. Сложи 48° и угол B, затем найди остаток.');
   return;
  }
  checked=true;
  assembly.hidden=false;
  prediction.hidden=true;
  wedges.removeAttribute('hidden');
  transfer.textContent='Ещё один угол';
  render();
  status(el,'Верно! Угол C равен '+c+'°. Все три угла снова образуют развёрнутый угол.');
  transfer.focus();
 });
 w.querySelector('[data-action=wrong]').addEventListener('click',()=>status(el,'Проверь на двух разных формах: сложи три подписанных угла. Получаются разные суммы?'));
 w.querySelector('[data-action=guess]').addEventListener('click',()=>{w.querySelector('[data-assembly]').hidden=false;status(el,'Проверим предположение: мысленно перенесём три угла к одной точке.');w.querySelector('[data-action=assemble]').focus();});
 w.querySelector('[data-action=assemble]').addEventListener('click',()=>{assembled=true;wedges.removeAttribute('hidden');transfer.hidden=false;render();status(el,'Получился развёрнутый угол. Это наглядное наблюдение; строгое доказательство — в следующем уроке.');});
 w.querySelector('[data-action=reset]').addEventListener('click',()=>{assembled=false;transferring=false;checked=false;transfer.hidden=true;transfer.textContent='Предсказать третий угол';w.querySelector('[data-action=assemble]').hidden=false;w.querySelector('[data-discovery]').hidden=false;prediction.hidden=true;response.value='';input.value=67;wedges.setAttribute('hidden','');w.querySelector('[data-assembly]').hidden=true;w.querySelector('[data-expr]').textContent='';render();status(el,'');input.focus();});
 render();
}
function log(el,w){
 w.innerHTML='<div class="me-live-columns"><div class="me-live-example" data-power>2⁰ = 1</div><div><label>Выбери показатель степени: <b data-exp>0</b><br><input type="range" min="-2" max="5" step="1" value="0" aria-label="Показатель степени двойки"></label><div class="me-live-example" data-log></div>'+button('Заново','reset')+'</div></div>';
 const range=w.querySelector('input');function render(){const n=Number(range.value),y=Math.pow(2,n);w.querySelector('[data-exp]').textContent=n;w.querySelector('[data-power]').innerHTML='2<sup>'+n+'</sup> = '+y.toLocaleString('ru-RU');w.querySelector('[data-log]').innerHTML='log<sub>2</sub> '+y.toLocaleString('ru-RU')+' = '+n;status(el,n===3?'Получилось! log₂ 8 = 3, потому что 2³ = 8.':'Попробуй получить степень двойки, равную 8.');}range.addEventListener('input',render);w.querySelector('button').addEventListener('click',()=>{range.value=0;render();});render();
}
const modes={fraction,division,percent,equation,geometry,log};
document.querySelectorAll('[data-live-lesson]').forEach(el=>{const w=el.querySelector('.me-live-work'),fn=modes[el.dataset.liveLesson];if(!w||!fn)return;if(el.hasAttribute('data-root-only')){const visibility=()=>{const q=new URLSearchParams(location.search);el.hidden=window.self!==window.top||q.has('board')||q.has('embed')||q.has('embedded')||Boolean(location.hash&&location.hash!=='#home'&&location.hash!=='#book');};visibility();window.addEventListener('hashchange',visibility);window.addEventListener('popstate',visibility);const app=document.getElementById('textbook-app')||document.getElementById('main');if(app&&typeof MutationObserver==='function'){new MutationObserver(visibility).observe(app,{childList:true,subtree:true});}}try{fn(el,w);el.classList.add('is-ready');}catch(e){console.warn('MathExam: preview unavailable');}});
})();

// Short decisions on the two public exam entrances. No progress or score is written.
(() => {
  'use strict';

  const cards = document.querySelectorAll('[data-exam-start]');
  if (!cards.length) return;
  // An earlier smooth scroll from the experiment can override fragment navigation.
  const angle = document.getElementById('outside-angle');
  if (angle) {
    document.querySelector('a[href="#outside-angle"]')?.addEventListener('click', () => {
      requestAnimationFrame(() => {
        if (location.hash !== '#outside-angle') return;
        angle.focus({preventScroll: true});
        angle.scrollIntoView({behavior: 'instant', block: 'start'});
      });
    });
  }
  const decisions = {
    angle: {
      correct: 'sum',
      sum: 'Верно. Внешний угол равен сумме углов A и C. Какое слагаемое неизвестно?',
      inside: 'Дуга 116° лежит снаружи. В сумму 180° входит угол ABC. Посмотри, с каким углом он образует развёрнутый угол.',
      adjacent: 'Для смежных углов нужна общая вершина. Угол ABD при B, а искомый угол при C. Какие два угла не смежны с внешним?'
    },
    circle: {
      correct: 'cosine',
      cosine: 'Верно. Проведём вертикаль через ½. Получились две точки.',
      sine: 'Ордината — это синус. Посмотрите на функцию в уравнении. По какой оси откладывают косинус?',
      one: 'При абсциссе 1 левая часть равна 2. Сначала разделите обе части уравнения на 2.'
    }
  };

  function angleResponse(raw) {
    const s = raw.replace(/\s*°$/, '');
    if (!/^\+?\d+(?:[,.]\d+)?$/.test(s)) return 'Нужна одна градусная мера. Введи положительное число.';
    const value = Number(s.replace(',', '.'));
    if (value === 64) return '64° — это внутренний угол B. Вычти из 180° оба известных внутренних угла.';
    if (value === 17) return 'Ты использовал 116° как внутренний угол. Вернись к выбранному равенству и вычти 47° из правой части.';
    if (value === 58) return 'Делить пополам можно при равных углах. Здесь одно слагаемое уже известно — 47°.';
    if (value >= 116 || value <= 0) return 'Угол C должен быть больше нуля и меньше суммы 116°.';
    if (!/^\+?0*69(?:[,.]0+)?$/.test(s)) return 'Прибавь к своему числу 47°. Должно получиться 116°.';
    return '';
  }

  function circleResponse(a, b) {
    if (!a || !b) return 'Запишите коэффициенты для обеих точек. Один полный оборот содержит шесть шагов по π/3.';
    if (![a,b].every(x => /^[+-]?\d+$/.test(x))) return 'Введите только целые числа со знаками, без π и знаменателя.';
    const [x,y] = [Number(a), Number(b)];
    if (x > 0 || y > 0) return 'На отрезке от −2π до 0 нет положительных углов. Начните справа и считайте шаги по часовой стрелке со знаком минус.';
    if (x < -6 || y < -6) return 'Проверьте границы. После деления на π/3 получаем −6 ≤ k ≤ 0.';
    if ([x,y].some(k => k === 0 || k === -6)) return 'На концах отрезка мы в точке (1, 0). Подставьте её абсциссу в 2 cos x.';
    if (x === y) return 'Один и тот же поворот дважды даёт одну точку. Найдите второе пересечение вертикали с окружностью.';
    if (![x,y].every(k => k === -1 || k === -5)) return 'Нужны две точки справа от вертикальной оси. Отметьте каждый свой поворот шагами по π/3 и проверьте знак косинуса.';
    return '';
  }

  function show(node, text, correct) {
    node.classList.toggle('correct', correct);
    node.textContent = text;
    requestAnimationFrame(() => {
      if (node.getBoundingClientRect().bottom > innerHeight - 80) node.scrollIntoView({block: 'end'});
    });
  }

  for (const card of cards) {
    const type = card.dataset.examStart;
    const task = decisions[type];
    const form = card.querySelector('form');
    const fields = [...form.querySelectorAll('input')];
    const buttons = card.querySelectorAll('button[data-choice]');
    const [reason, feedback] = card.querySelectorAll('[role="status"]');
    for (const button of buttons) {
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        for (const option of buttons) option.setAttribute('aria-pressed', String(button === option));
        const choice = button.dataset.choice;
        form.hidden = choice !== task.correct;
        feedback.textContent = '';
        show(reason, task[choice], !form.hidden);
      });
    }
    form.addEventListener('input', () => { feedback.textContent = ''; });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const answers = fields.map(field => field.value.trim().replace(/^−/, '-'));
      const message = type === 'angle' ? angleResponse(answers[0]) : circleResponse(...answers);
      const success = type === 'angle'
        ? 'Верно! 47° + 69° = 116°. На следующем чертеже внешний угол уже при C.'
        : 'Верно! Корни −5π/3 и −π/3. В следующей задаче проверьте также оба конца отрезка.';
      show(feedback, message || success, !message);
    });
    card.hidden = false;
  }
})();

/* Short practice is a progressive enhancement. The paper tasks stay readable
   if the script does not load. Answers never leave the page. */
(()=>{
'use strict';
const root=document.querySelector('[data-short-lesson]');
if (!root) return;
const $=name=>root.querySelector('#tp-'+name);
const qs=JSON.parse($('interactive').dataset.questions);
const topic=root.dataset.shortLesson;
if(topic==='percent'){
 const shops=document.getElementById('repeat-shops');
 const changes=document.getElementById('repeat-changes');
 if(shops){shops.hash='two-shops';shops.textContent='Вернуться к двум магазинам';}
 if(changes) changes.hash='two-changes';
 const sheet=new URLSearchParams(location.search).get('sheet');
 const back=document.getElementById('sheet-back');
 if(back && ['skidki','water','club','week'].includes(sheet)){
   back.querySelector('a').href='/school-discovery/percent-check.html#'+sheet;
   back.hidden=false;
   document.getElementById('discount-start')?.classList.remove('tp-primary');
 }
}
let index=0,mistakes=0,help=0,done=false,solo=0,total=0,review=0,second=0;
function evaluate(key,n){
 if(typeof key==='number')return key===n?'':qs[index].mistakes?.[n]||qs[index].hint;
 if(key==='odd2'){
  if(n<10||n>99)return 'Требуется двузначное число от 10 до 99.';
  if(n%2===0)return 'Это чётное число. В условии речь только о нечётных.';
  return n%3===0?'Это число делится на 3. Оно подтверждает вывод в одном случае. Найди исключение.':'';
 }
 if(key==='four'){
  if(n<2||n>50)return 'Число должно быть от 2 до 50 включительно.';
  if(n%4)return 'Условие не выполнено. Сначала выбери число, кратное 4.';
  return n%8===0?'Выбранное число делится и на 8. Для опровержения вывод должен быть ложным.':'';
 }
 if(key==='five'){
  if(n<10||n>99||n%10!==5)return 'Нужно двузначное число с последней цифрой 5.';
  return n%15===0?'Это число делится на 15. Поищи такое, которое не делится на 3.':'';
 }
 if(key==='six'){
  if(n<1||n>50)return 'Выбери натуральное число от 1 до 50.';
  if(n%6||n%4)return 'Проверь оба условия. Число должно делиться и на 6, и на 4.';
  return n%24===0?'У этого числа выполняется и вывод. Нужно, чтобы оно не делилось на 24.':'';
 }
 throw Error('Unknown exercise');
}
function conclusion(key,n){
 if(typeof key==='number')return qs[index].solution;
 const d={odd2:3,four:8,five:15,six:24}[key];
 const test={odd2:'двузначное и нечётное',four:'делится на 4',five:'двузначное и оканчивается на 5',six:'делится на 6 и на 4'}[key];
 return 'Число '+n+' '+test+'. При делении на '+d+' остаётся '+(n%d)+'. Этого исключения достаточно.';
}
function feedback(s,good=false){$('feedback').className=good?'good':'';$('feedback').textContent=s}
function stats(){if(total===0){$('stats').textContent='';return}$('stats').textContent='С первой попытки без помощи — '+solo+' из '+total+' завершённых. После исправления или подсказки — '+second+'. С разбором — '+review+'.'}
function draw(){
 const t=qs[index];help=mistakes=0;done=false;
 $('questionNo').textContent='Задача '+(index+1)+' из '+qs.length;
 $('qtitle').textContent=index===qs.length-1?'Проверь себя на новой задаче':'Попробуй самостоятельно';
 $('prompt').textContent=t.prompt;$('unit').textContent=t.unit;
 $('answer').value='';$('answer').disabled=false;$('answer').inputMode=topic==='percent'?'decimal':'numeric';
 $('hint').textContent='Подсказка';$('hint').hidden=false;$('send').hidden=false;$('next').hidden=true;
 $('final').hidden=true;$('restart').hidden=true;feedback('');stats()
}
function finish(showed){
 done=true;total++;
 if(showed)review++;else if(!mistakes&&!help)solo++;else second++;
 $('answer').disabled=true;$('send').hidden=true;$('hint').hidden=true;stats();
 if(index+1<qs.length){$('next').hidden=false;$('next').textContent=showed?'Новая задача →':'Следующая задача →';$('next').focus({preventScroll:true})}
 else{
  $('restart').hidden=false;$('final').hidden=false;
  $('conclusion').textContent = showed ? 'Открыт разбор последней задачи. Проверь себя на других числах в тренажёре.'
    : help ? 'Последняя задача решена с подсказкой. Попробуй ещё одну без помощи.'
    : mistakes ? 'Ты исправил ошибку в последней задаче. Проверь свой способ на новых числах.'
    : (solo===qs.length?'Все четыре задачи решены с первой попытки. ':'Последняя задача решена самостоятельно. ') +
      'Теперь попробуй объяснить свой ход и решить задачу в тренажёре.';

 }
}
$('form').addEventListener('submit',e=>{
 e.preventDefault();if(done)return;
 const t=qs[index];let v=$('answer').value.trim();
 if(t.unit==='%'&&v.endsWith('%'))v=v.slice(0,-1).trim();
 if(t.unit==='₽'&&v.endsWith('₽'))v=v.slice(0,-1).trim();
 if(/^\d{1,3}([ \u00a0\u202f]\d{3})+$/.test(v))v=v.replace(/\s/g,'');
 if(!/^\d{1,9}([.,]\d{1,5})?$/.test(v)){feedback('Введи одно неотрицательное число. Единицы уже указаны рядом.');return}
 const n=Number(v.replace(',','.'));
 if(topic!=='percent'&&!Number.isInteger(n)){feedback('Здесь нужно целое число.');return}

 const err=evaluate(t.answer,n);
 if(!err){
  const independent=mistakes===0&&help===0;
  feedback((independent?'Верно с первой попытки. ':'Верно после подсказки или исправления. ')+conclusion(t.answer,n),true);finish(false);return;
 }
 mistakes++;feedback(err+(mistakes>=2&&err!==t.hint?' '+t.hint:'')+(mistakes>=3?' Можно открыть разбор и проверить ход решения.':''));
 if(mistakes>=2){help=1;$('hint').textContent='Показать разбор'}
 $('answer').select();
});
$('hint').onclick=()=>{
 if(done)return;const t=qs[index];
 if(help===0){help=1;feedback(t.hint);$('hint').textContent='Показать разбор'}
 else{feedback('Разбор. '+t.solution);finish(true)}
};
$('next').onclick=()=>{if(!done||index>=qs.length-1)return;index++;draw();$('answer').focus()};
$('restart').onclick=()=>{index=solo=total=review=second=0;draw();$('answer').focus()};
draw();
if($('slide')) $('slide').disabled=false;
if($('slide')) $('slide').oninput=()=>{
 const v=Number($('slide').value);
 [...$('squares').children].forEach((c,i)=>c.classList.toggle('on',i<v));
 $('rate').textContent=v+'%';$('saved').textContent='Скидка '+(v*8).toLocaleString('ru-RU')+' ₽';
 $('receipt').innerHTML='К оплате <b>'+((100-v)*8).toLocaleString('ru-RU')+' ₽</b>. Одна клетка стоит 8 ₽.';
};

$('interactive').hidden=false;
$('paper').hidden=true;
root.querySelector('a.tp-primary').addEventListener('click',event=>{
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 root.querySelector('.tp-test').scrollIntoView({block:'start'});
 $(done?(index===qs.length-1?'restart':'next'):'answer').focus({preventScroll:true});
});
$('print').addEventListener('click',()=>{
 const sheet=document.createElement('section');
 sheet.className='tp-worksheet';
 const heading=document.createElement('h2');
 heading.textContent=root.querySelector('h1').textContent;
 const line=document.createElement('p');
 line.textContent='MathExam · Имя __________________  Дата ____________';
 const note=document.createElement('p');
 note.textContent='Запиши решение и объясни, почему ответ подходит.';
 sheet.append(line,heading,note,$('paper').querySelector('ol').cloneNode(true));
 document.body.append(sheet);
 document.body.classList.add('tp-printing');
 try{window.print()}finally{document.body.classList.remove('tp-printing');sheet.remove()}
});
if(topic==='counter'){
 const stage=document.getElementById('stage');
 const back=document.getElementById('tp-back');
 // The workshop owns these ten fragment names. Preserve links to every stage.
 function syncWorkshop(){
  const active=Array.from(stage.options).some(opt=>'#'+opt.value===location.hash);
  const heading=stage.closest('header').querySelector('h2');
  if(active) heading.setAttribute('aria-level','1');
  else heading.removeAttribute('aria-level');
  root.hidden=active;
  back.hidden=!active;
  if(active) window.scrollTo(0,0);
 }
 window.addEventListener('hashchange',syncWorkshop);
 syncWorkshop();
}
})();

/* Second exterior-angle problem with the extension on a different side. */
  (() => {
    const form = document.querySelector('#angle-transfer form');
    if (!form) return;
    const field = form.querySelector('input');
    const message = document.getElementById('angle-transfer-message');
    form.addEventListener('input', () => { message.textContent = ''; });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const value = field.value.trim().replace(/\s*°$/, '').replace(',', '.');
      const numeric = /^\+?\d+(?:\.\d+)?$/.test(value);
      const angle = Number(value);
      const correct = /^\+?0*71(?:\.0+)?$/.test(value);
      message.classList.toggle('correct', correct);
      if (!numeric) message.textContent = 'Введи градусную меру угла B одним числом.';
      else if (correct) message.textContent = 'Верно! Углы при A и B дают 47° + 71° = 118°. Проверь, найдёшь ли ты нужную пару на другом чертеже.';
      else if (angle === 62) message.textContent = '62° — внутренний угол при C. Ты уже знаешь два внутренних угла. Вычти оба из 180°.';
      else if (angle === 15) message.textContent = 'В сумму 180° ты включил внешний угол. Найди сначала смежный с ним внутренний угол при C.';
      else if (angle === 69) message.textContent = '69° подходило в первом примере. Здесь внешний угол на 2° больше, а угол A тот же. Как изменится искомый угол?';
      else if (angle === 59) message.textContent = 'Пополам делят сумму равных углов. Один из двух углов здесь равен 47°. Вычти его из суммы.';
      else if (angle <= 0 || angle >= 118) message.textContent = 'Угол B — одно из двух положительных слагаемых. Их сумма равна 118°. Угол B должен быть меньше неё.';
      else message.textContent = 'Прибавь к своему ответу 47°. Если сумма отличается от 118°, измени ответ на эту разницу.';
      if (message.getBoundingClientRect().bottom > innerHeight - 80) message.scrollIntoView({block:'end'});
    });
    form.hidden = false;
  })();
