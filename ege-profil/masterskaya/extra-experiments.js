import {drawingArea,savePanel,escape} from './notebook.js';
import {back,observeHelp} from './practice.js';
import {report,waitForBoundary,bracketError} from './progress.js';

// Insert both exact tangencies between the regular 0.05 slope increments.
const tangent=2/Math.sqrt(5);
const slopes=[...Array.from({length:81},(_,i)=>(i-40)/20),-tangent,tangent].sort((a,b)=>a-b);

// Only these keys select the checker. Model changes never alter the exercise.
const content={
 13:{title:'Углы на отрезке',question:'Реши (sin 2x · cos x) / sin x + cos x = 1. Запиши все корни на [0; 2π].',
  controls:[['Левый конец в долях π/3',-6,6,-3,1]],
  model:'Сдвигай отрезок длины 2π. Пустая точка означает, что выражение не определено для этого кандидата. Для ответа верни левый конец в 0.',
  fields:[['Углы через точку с запятой','angles','π/3;5π/3']],
  hint:'До сокращения выпиши нули знаменателя. Какие из них могут появиться после замены sin 2x?',
  error:'Сравни каждый найденный угол с границами. Не потеряна ли вторая точка с тем же косинусом?',
  proof:'При sin x ≠ 0 имеем (cos x + 1)(2cos x − 1) = 0. Ветвь cos x = −1 запрещена. От второй ветви остаются π/3 и 5π/3.'},
 14:{title:'Две скрещивающиеся прямые',question:'На первой прямой точки (t; t; 0), на второй (u; −u; 4), где t и u произвольны. Найди наименьшее расстояние между ними и предъяви параметры ближайшей пары.',
  controls:[['t',-4,4,3,1],['u',-4,4,-1,1]],model:'Вид сверху. Двигай обе точки по их прямым. Высоты отличаются на 4 даже при совпадении проекций.',
  fields:[['t','number','0'],['u','number','0'],['Расстояние','number','4']],
  hint:'Запиши квадрат расстояния. Что произойдёт со смешанными слагаемыми при сложении двух квадратов?',
  error:'Проверь, можно ли уменьшить обе горизонтальные составляющие при той же разности высот.',
  proof:'Квадрат расстояния равен (t − u)² + (t + u)² + 16 = 2t² + 2u² + 16. Он не меньше 16. Равенство достигается только при t = u = 0, расстояние равно 4.'},
 15:{title:'Основание меняет знак неравенства',question:'Реши log₍ₓ₊₂₎(1 + (x − 2)²) ≤ 0. Укажи всё множество решений, включая отдельные точки.',
  controls:[['Значение x',-3,4,0,.25]],model:'Сравни основание и аргумент с единицей. Пройди через x = −2, −1 и 2. Где выражение вообще существует?',
  fields:[['Промежутки через ∪, точки в { }','set','(-2;-1) ∪ {2}']],
  hint:'Найди, когда аргумент равен единице. Отдельно определи, при каких основаниях логарифм числа больше единицы отрицателен.',
  error:'Проверь область определения и равенство нулю. Квадрат может обратиться в ноль, не меняя знак.',
  proof:'При x > −2 и x ≠ −1 знак задаёт произведение (x + 1)(x − 2)². Оно неположительно на (−2; −1) и в точке 2.'},
 16:{title:'Два способа вернуть долг',question:'Кредит 210 тыс. ₽ на два года. Каждый год перед платежом долг вырастает на 10 %. Найди переплату при равном погашении основного долга и при двух равных платежах.',
  controls:[['Первый платёж, тыс. ₽',100,140,108,1]],model:'Меняй первый платёж. Второй гасит весь остаток. Синий участок показывает основной долг в платеже, оранжевый — проценты. Сравни длины столбиков и их синих частей.',
  fields:[['Переплата при равном погашении долга, тыс. ₽','number','31.5'],['Переплата при аннуитете, тыс. ₽','number','32']],
  hint:'Запиши остаток после первого взноса p. Какую сумму нужно вернуть во втором году, если первый платёж уже внесён?',
  error:'Переплата равна сумме процентов. Во втором году проценты начисляются на остаток.',
  proof:'При равных долях по 105 проценты равны 21 и 10,5. Переплата 31,5. При равных платежах 1,1(231 − p) = p, откуда p = 121. Переплата 242 − 210 = 32.'},
 17:{title:'Общая касательная и вписанный угол',question:'Две окружности радиусов 9 и 4 касаются внешним образом в T. Общая внешняя касательная касается их в A и B. Найди AB и угол ATB в градусах.',
  controls:[['Малый радиус',1,8,4,1]],model:'Меняй малый радиус. Через T проведена вторая общая касательная до пересечения с AB в M. Какие три отрезка равны? Верни радиус 4.',
  fields:[['Длина AB','number','12'],['Угол ATB в градусах','number','90']],
  hint:'У отрезков касательных из одной точки равные длины. Какую окружность можно провести с центром M?',
  error:'Сравни разность радиусов с расстоянием между центрами. Для угла проверь, является ли AB диаметром окружности через T.',
  proof:'Проекции отрезка между центрами дают AB² = 13² − 5² = 144. Из равенства касательных MA = MT = MB. Поэтому A, T, B лежат на окружности с диаметром AB и ∠ATB = 90°.'},
 18:{title:'Пучок прямых и окружность',question:'При каких a система (x − 3)² + y² = 4, y = ax имеет ровно два различных решения?',
  controls:[['Наклон a',0,slopes.length-1,slopes.indexOf(.6),1]],model:'Вращай прямую вокруг начала координат. Найди оба положения касания. Сравни число точек пересечения до и после каждого касания.',
  fields:[['Множество значений a','set','(-2√5/5;2√5/5)']],
  hint:'После подстановки y = ax выпиши коэффициент при x². Какое условие на дискриминант даёт две разные точки?',
  error:'Подставь граничное значение в дискриминант. Две совпавшие точки дают только одно решение.',
  proof:'Уравнение (1 + a²)x² − 6x + 5 = 0 имеет два разных корня при 36 − 20(1 + a²) > 0. Отсюда −2√5/5 < a < 2√5/5.'},
 19:{title:'Среднее и крайнее число',question:'Среднее арифметическое пяти различных положительных целых чисел равно 8. Найди наибольшее возможное число и предъяви весь набор.',
  controls:[['Первое из трёх последовательных чисел',1,7,4,1],['Разность четвёртого и третьего чисел',1,5,1,1]],model:'Пятый столбик дополняет сумму до 40. Меняй четвёртое число и следи, чтобы пятое не повторяло ни одно из первых четырёх.',
  fields:[['Наибольшее число','number','30'],['Пять чисел через пробел','witness','']],
  hint:'Какая наименьшая сумма возможна у четырёх остальных чисел? Учти различность и положительность.',
  error:'В наборе должны быть пять различных положительных целых чисел с суммой 40. Проверь, можно ли уменьшить сумму четырёх меньших.',
  proof:'Сумма равна 40. Четыре меньших в сумме дают не менее 1 + 2 + 3 + 4 = 10. Число 30 достижимо на наборе 1, 2, 3, 4, 30.'}
};
const fmt=x=>String(+x.toFixed(3)).replace('.',',').replace('-','−');
const slopeLabel=x=>Math.abs(x)===tangent?(x<0?'−':'')+'2/√5':fmt(x);
const draw=(n,[v,u])=>{
 const dot=(x,y,label,open=false)=>'<circle cx="'+x+'" cy="'+y+'" r="5" stroke="#06665c" stroke-width="2" fill="'+(open?'white':'#06665c')+'"/><text x="'+x+'" y="'+(y+22)+'">'+label+'</text>';
 const plane=svg=>'<svg viewBox="0 0 340 204" aria-hidden="true" text-anchor="middle" font-size="14" fill="currentColor">'+svg+'</svg>';
 const line=(d,color='#096d61')=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="2"/>';
 if(n===13){
  const angle=i=>i===0?'0':(i<0?'−':'')+(Math.abs(i)===1?'':Math.abs(i))+'π/3';
  const xs=Array.from({length:7},(_,i)=>v+i).filter(i=>i%2);
  return [plane(line('M20 90H320')+xs.map(i=>dot(20+(i-v)*50,90,angle(i),i%3===0)).join('')),
   'Левый конец '+angle(v)+'. Кандидаты до проверки знаменателя — '+xs.map(i=>angle(i)+(i%3?'':' (исключён)')).join(', ')+'.'];
 }
 if(n===14)return [plane(line('M80 192L260 12M80 12L260 192M162 94L170 86L178 94')+line('M'+(170+v*22)+' '+(102-v*22)+'L'+(170+u*22)+' '+(102+u*22),'#b24716')+dot(170+22*v,102-v*22,'')+dot(170+22*u,102+u*22,'')),'Квадрат расстояния равен '+(2*v*v+2*u*u+16)+'.'];
 if(n===15){
  const x=150+40*v,valid=v>-2&&v!==-1;
  return [plane(line('M15 99H325')+[-2,-1,2].map(t=>dot(150+t*40,99,t,t<0)).join('')+line('M'+x+' 32v55','#b24716')),
   'Основание '+fmt(v+2)+', аргумент '+fmt(1+(v-2)**2)+'. '+(valid?'Логарифм '+(v===2?'равен нулю':v<-1?'отрицателен':'положителен')+'.':'Логарифм не определён.')];
 }
 if(n===16){
  const debt=231-v,paid=[v,debt*1.1],interest=[21,debt/10];
  return [plane(paid.map((p,i)=>'<rect x="14" y="'+(45+i*92)+'" width="'+2*p+'" height="28" fill="#b24716"/><rect x="14" y="'+(45+i*92)+'" width="'+2*(p-interest[i])+'" height="28" fill="#16589f"/>').join('')),
   paid.map((p,i)=>'Год '+(i+1)+'. Платёж '+fmt(p)+', в том числе проценты '+fmt(interest[i])+'.').join(' ')];
 }
 if(n===17){
  const r=v*9,R=81,d=2*Math.sqrt(r*R),x=100+d*R/(R+r),y=21+2*r*R/(R+r),m=100+d/2;
  const circle=(cx,radius)=>'<circle cx="'+cx+'" cy="'+(21+radius)+'" r="'+radius+'" fill="none" stroke="#06665c" stroke-width="2"/>';
  const right=(cx,dir)=>line('M'+cx+' 31h'+(10*dir)+'v-10');
  const scale=(cx,cy)=>{const f=10/Math.hypot(cx,cy);return [cx*f,cy*f]};
  const [ax,ay]=scale(100-x,21-y),[bx,by]=scale(100+d-x,21-y);
  const corner=line('M'+(x+ax)+' '+(y+ay)+'l'+bx+' '+by+'l'+(-ax)+' '+(-ay),'#b24716');
  return [plane(corner+circle(100,R)+circle(100+d,r)+line('M15 21H325')+line('M100 102V21M'+(100+d)+' '+(21+r)+'V21')+right(100,1)+right(100+d,-1)+line('M'+m+' 21L'+x+' '+y+'L100 21M'+x+' '+y+'L'+(100+d)+' 21','#b24716')+dot(100,21,'A')+dot(100+d,21,'B')+dot(m,21,'M')+dot(x,y,'T')),'Радиусы 9 и '+v+'. Точка M делит отрезок AB пополам.'];
 }
 if(n===18){
  const disc=Math.abs(v)===tangent?0:16-20*v*v;
  const roots=disc<0?[]:disc===0?[3/(1+v*v)]:[-1,1].map(k=>(6+k*Math.sqrt(disc))/(2+2*v*v));
  return [plane(line('M12 102H328M60 7V197','#80948a')+'<circle cx="192" cy="102" r="88" fill="none" stroke="#06665c" stroke-width="2"/>'+line('M12 '+(102+48*v)+'L330 '+(102-270*v),'#b24716')+roots.map(x=>dot(60+44*x,102-44*x*v,'')).join('')),'Наклон '+slopeLabel(v)+'. Точек пересечения — '+roots.length+'.'];
 }
 const nums=[v,v+1,v+2,v+2+u];
 nums.push(40-nums.reduce((a,b)=>a+b,0));
 return [plane(nums.map((x,i)=>'<rect x="'+(24+63*i)+'" y="'+(186-x*5)+'" width="38" height="'+x*5+'" fill="'+(i===4?'#b24716':'#06665c')+'"/><text x="'+(43+63*i)+'" y="'+(180-x*5)+'">'+x+'</text>').join('')),nums.join(' + ')+' = 40. '+(new Set(nums).size===5?'Все числа различны.':'Есть повтор.')];
};
export function shelf(){
 return '<h2>Опыты с проверкой ответа</h2><nav class="experiments" aria-label="Задания с опытами">'+Object.entries(content).map(([n,t])=>'<a class="text-link" href="#experiment/'+n+'">№'+n+' · '+t.title+'</a>').join('')+'</nav>';
}
export const hasExperiment=n=>Object.hasOwn(content,n);
function check(kind,raw,expected){
 if(kind==='witness'){
  const nums=raw.trim().split(/[\s,;]+/).map(v=>/^\d+$/.test(v)?Number(v):0);
  return nums.length===5 && nums.every(v=>v>0) && new Set(nums).size===5 && Math.max(...nums)===30 && nums.reduce((a,b)=>a+b)===40;
 }
 return window.ProfileMath.equal({set:'intervals',angles:'angles',number:'radical'}[kind],raw,expected);
}
export function experiment(n){
 const t=content[n],id='experiment/'+n,root=document.createElement('div');
 root.className='wrap study card-page experiment extra-model';
 root.dataset.draftRoute=id;
 root.innerHTML=back('lab','Все опыты')+'<div class="eyebrow">Профиль · №'+n+'</div>'+
  '<h1>'+t.title+'</h1><div class="columns"><div class="source"><h2>Задача</h2><p>'+escape(t.question)+'</p>'+
  '<details class="explore"><summary>Открыть опыт (с опорой)</summary><p>'+t.model+'</p>'+
  t.controls.map(([label,min,max,value,step])=>'<label>'+label+' <output></output><input type="range" min="'+min+'" max="'+max+'" value="'+value+'" step="'+step+'"></label>').join('')+
  '<div class="diagram"></div><p class="explain" aria-live="polite"></p></details></div>'+
  '<div class="work"><h2>Самостоятельно</h2><form autocomplete="off"><label class="write">Обоснование<textarea maxlength="6000" rows="3"></textarea></label>'+
  t.fields.map(([label])=>'<label class="write">'+label+'<input type="text" maxlength="160"></label>').join('')+
  '<button class="primary" type="submit">Проверить</button><p class="response" role="status"></p></form>'+
  '<div class="help"><details><summary>Подсказка</summary><p>'+t.hint+'</p></details><details><summary>Разбор</summary><p>'+t.proof+'</p></details></div><p class="meta assist support"></p><div class="deposit"></div></div></div>';
 const q=sel=>root.querySelector(sel),controls=[...root.querySelectorAll('[type=range]')];
 function update(){
  const values=controls.map(el=>{
   const value=n===18?slopes[el.valueAsNumber]:el.valueAsNumber;
   const label=n===18?slopeLabel(value):fmt(value);
   el.previousElementSibling.value=label;
   el.setAttribute('aria-valuetext',label);
   return value;
  });
  const [diagram,text]=draw(n,values);q('.diagram').innerHTML=diagram;q('.explain').textContent=text;
 }
 controls.forEach(el=>el.oninput=update);update();
 const form=q('form'),fields=[...form.querySelectorAll('[type=text]')],draft=q('textarea'),feedback=q('.response');
 const pause=n===15||n===18?waitForBoundary(form):null;
 let first='',solved=false;
 const written=()=>fields.map((el,i)=>el.value.trim()?t.fields[i][0]+' — '+el.value:'').filter(Boolean).join('\n');
 const capture=()=>{if(!first)first=[draft.value,written()].filter(v=>v.trim()).join('\n')};
 const sketch=drawingArea(q('.source'));
 const clear=savePanel(q('.deposit'),()=>{
  capture();
  return {id,title:'№'+n+' · '+t.title,problem:[t.question],first,draft:draft.value,
   answer:written(),sketch:sketch.snapshot(),help:q('.support').textContent,status:feedback.textContent};
 });
 function assist(){
  if(solved)return;
  capture();
  root.dispatchEvent(new Event('studio-assist',{bubbles:true}));
  q('.support').textContent='С опорой. Обоснование проверь отдельно.';
  clear();
 }
 observeHelp(q('.explore'),assist);
 observeHelp(q('.help'),assist);
 root.addEventListener('studio-restored',e=>{
  if(typeof e.detail.first==='string')first=e.detail.first;
  if(e.detail.assisted)q('.support').textContent='В черновике уже была помощь.';
 });
 root.addEventListener('studio-draft',e=>e.detail.first=first);
 root.addEventListener('sketchchange',clear);
 form.oninput=()=>{
  solved=false;feedback.textContent='';feedback.classList.remove('success');clear();
  fields.forEach(f=>f.removeAttribute('aria-invalid'));
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const missing=fields.find(f=>!f.value.trim());
  if(missing){feedback.textContent='Заполни все поля ответа.';missing.focus();return}
  capture();
  const error=fields.findIndex((el,i)=>!check(t.fields[i][1],el.value,t.fields[i][2]));
  solved=error===-1;
  let message=t.error,tag;
  if(!solved){
   const field=fields[error];
   tag='incorrect';
   if(pause&&bracketError(field.value,v=>check('set',v,t.fields[error][2]))){
    tag='boundary';pause();
   }
   if(n===13&&window.ProfileMath.parseAngleSet(field.value).coefficients?.some(c=>!c.includes('/'))){
    tag='odz_lost';message='При целом кратном π знаменатель равен нулю. Удали такие точки и проверь оставшиеся.';
   }
   assist();field.setAttribute('aria-invalid','true');field.focus();
  }
  feedback.textContent=solved?'Ответ совпал. Сверь своё обоснование с разбором.':message;
  feedback.classList.toggle('success',solved);
  clear();
  report(root,n,'solo',id,solved,root.dataset.usedHelp==='true',tag);
 };
 return root;
}
