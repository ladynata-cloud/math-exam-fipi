import {drawingArea,savePanel,escape} from './notebook.js';
import {studioDraft,attachDrawing} from './autosave.js';
import {track} from './checks.js';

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
  controls:[['Наклон a',-2,2,.6,.05]],model:'Вращай прямую вокруг начала координат. Число точек меняется при касании. Для ответа найди точные границы.',
  fields:[['Множество значений a','set','(-2√5/5;2√5/5)']],
  hint:'После подстановки y = ax выпиши коэффициент при x². Какое условие на дискриминант даёт две разные точки?',
  error:'Подставь граничное значение в дискриминант. Две совпавшие точки дают только одно решение.',
  proof:'Уравнение (1 + a²)x² − 6x + 5 = 0 имеет два разных корня при 36 − 20(1 + a²) > 0. Отсюда −2√5/5 < a < 2√5/5.'},
 19:{title:'Среднее и крайнее число',question:'Среднее арифметическое пяти различных положительных целых чисел равно 8. Найди наибольшее возможное число и предъяви весь набор.',
  controls:[['Первое из четырёх последовательных чисел',1,7,4,1]],model:'Пятый столбик дополняет сумму до нужной. Когда последний столбик повторяет один из предыдущих, такой набор не годится.',
  fields:[['Наибольшее число','number','30'],['Пять чисел через пробел','witness','']],
  hint:'Какая наименьшая сумма возможна у четырёх остальных чисел? Учти различность и положительность.',
  error:'В наборе должны быть пять различных положительных целых чисел с суммой 40. Проверь, можно ли уменьшить сумму четырёх меньших.',
  proof:'Сумма равна 40. Четыре меньших в сумме дают не менее 1 + 2 + 3 + 4 = 10. Число 30 достижимо на наборе 1, 2, 3, 4, 30.'}
};
const fmt=x=>String(+x.toFixed(3)).replace('.',',').replace('-','−');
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
  const disc=16-20*v*v;
  const roots=disc<0?[]:disc===0?[3/(1+v*v)]:[-1,1].map(k=>(6+k*Math.sqrt(disc))/(2+2*v*v));
  return [plane(line('M12 102H328M60 7V197','#80948a')+'<circle cx="192" cy="102" r="88" fill="none" stroke="#06665c" stroke-width="2"/>'+line('M12 '+(102+48*v)+'L330 '+(102-270*v),'#b24716')+roots.map(x=>dot(60+44*x,102-44*x*v,'')).join('')),'Наклон '+fmt(v)+'. Точек пересечения — '+roots.length+'.'];
 }
 const nums=[v,v+1,v+2,v+3,34-4*v];
 return [plane(nums.map((x,i)=>'<rect x="'+(24+63*i)+'" y="'+(186-x*5)+'" width="38" height="'+x*5+'" fill="'+(i===4?'#b24716':'#06665c')+'"/><text x="'+(43+63*i)+'" y="'+(180-x*5)+'">'+x+'</text>').join('')),nums.join(' + ')+' = 40. '+(new Set(nums).size===5?'Все числа различны.':'Есть повтор.')];
};
export function shelf(){
 return '<nav class="experiments" aria-label="Задания с опытами">'+Object.entries(content).map(([n,t])=>'<a class="text-link" href="#experiment/'+n+'">№'+n+' · '+t.title+'</a>').join('')+'</nav>';
}
export const hasExperiment=n=>Object.hasOwn(content,n);
function check(kind,raw,expected){
 if(kind==='witness'){
  const nums=raw.trim().split(/[\s,;]+/).map(v=>/^\d+$/.test(v)?Number(v):0);
  return nums.length===5 && nums.every(v=>v>0) && new Set(nums).size===5 && Math.max(...nums)===30 && nums.reduce((a,b)=>a+b)===40;
 }
 const parse=window.ProfileMath[{set:'parseIntervalSet',angles:'parseAngleSet',number:'parseRadicalExpr'}[kind]];
 const actual=parse(raw);
 return actual.ok&&actual.key===parse(expected).key;
}
export function experiment(n){
 const t=content[n],id='experiment/'+n,root=document.createElement('div');
 root.className='wrap study card-page experiment';
 root.innerHTML='<a class="text-link" href="#lab">← Все опыты</a><div class="eyebrow">Профиль · №'+n+'</div>'+
  '<h1>'+t.title+'</h1><div class="columns"><div class="source"><h2>Задача</h2><p>'+escape(t.question)+'</p>'+
  '<details class="explore"><summary>Открыть опыт (с опорой)</summary><p>'+t.model+'</p>'+
  t.controls.map(([label,min,max,value,step])=>'<label>'+label+' <output></output><input type="range" min="'+min+'" max="'+max+'" value="'+value+'" step="'+step+'"></label>').join('')+
  '<div class="diagram"></div><p class="explain" aria-live="polite"></p></details></div>'+
  '<div class="work"><h2>Самостоятельно</h2><form autocomplete="off"><label class="write">Обоснование<textarea maxlength="6000" rows="3"></textarea></label>'+
  t.fields.map(([label])=>'<label class="write">'+label+'<input type="text" maxlength="160"></label>').join('')+
  '<button class="primary" type="submit">Проверить</button><p class="response" role="status"></p><div class="pq-save"><button type="button"></button><small role="status"></small></div></form>'+
  '<details><summary>Подсказка</summary><p>'+t.hint+'</p></details><details><summary>Разбор</summary><p>'+t.proof+'</p></details><p class="meta support"></p></div></div><div class="deposit"></div>';
 const q=sel=>root.querySelector(sel),controls=[...root.querySelectorAll('[type=range]')];
 function update(){
  const values=controls.map(el=>{el.previousElementSibling.value=fmt(el.valueAsNumber);return el.valueAsNumber;});
  const [diagram,text]=draw(n,values);q('.diagram').innerHTML=diagram;q('.explain').textContent=text;
 }
 controls.forEach(el=>el.oninput=update);update();
 const form=q('form'),fields=[...form.querySelectorAll('[type=text]')],draft=q('textarea'),feedback=q('.response');
 let help=false,first='',ok=false;
 const text=()=>[draft.value,...fields.map(el=>el.value)].filter(Boolean).join('\n');
 const freeze=()=>{if(!first)first=text()};
 const mark=()=>{help=true;q('.support').textContent='С опорой. Обоснование проверь отдельно.'};
 const save=studioDraft(form,'studio:'+id,()=>({text:[draft.value,...fields.map(f=>f.value)],help,first}),data=>{
  if(!Array.isArray(data.text)||data.text.length!==1+fields.length||!data.text.every(v=>typeof v==='string'))throw Error('Invalid draft');
  [draft,...fields].forEach((f,i)=>f.value=data.text[i]);
  first=typeof data.first==='string'?data.first:'';
  if(data.help)mark();
 });
 const sketch=drawingArea(q('.source'));
 attachDrawing(form,root,sketch);
 const clear=savePanel(q('.deposit'),()=>({id,title:'№'+n+' · '+t.title,problem:[t.question],first:first||text(),draft:draft.value,
  answer:fields.map(el=>el.value).join(' · '),sketch:sketch.snapshot(),help:q('.support').textContent,status:feedback.textContent}));
 new MutationObserver(records=>{
  if(!ok&&records.some(e=>e.oldValue===null&&!e.target.classList.contains('sk-sheet'))){freeze();mark();clear();save();}
 }).observe(root,{subtree:true,attributes:true,attributeFilter:['open'],attributeOldValue:true});
 form.oninput=()=>{ok=false;feedback.textContent='';clear()};
 root.addEventListener('sketchchange',clear);
 const ready=()=>fields.every(f=>f.value.trim());
 form.onsubmit=e=>{
  e.preventDefault();
  if(!ready()){feedback.textContent='Заполни все поля ответа.';return}
  freeze();
  const error=fields.findIndex((el,i)=>!check(t.fields[i][1],el.value,t.fields[i][2]));
  ok=error===-1;
  let message=t.error;
  if(n===13&&window.ProfileMath.parseAngleSet(fields[0].value).value?.some(Number.isInteger))message='При целом кратном π знаменатель равен нулю. Удали такие точки и проверь оставшиеся.';
  if(!ok){mark();fields[error].focus();}
  feedback.textContent=ok?'Ответ совпал. Сверь своё обоснование с разбором.':message;
  feedback.classList.toggle('success',ok);clear();save();
 };
 track(form,{n,id,ready,answer:fields[0],expected:t.fields[0][2],correct:()=>ok,assisted:()=>help});
 return root;
}
