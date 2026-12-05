(function (root) {
  'use strict';
  // Author-written bounded explorations informed by the recorded audit principles.
  // These activities never write course credit or validate a written proof.
  const KEY = 'mathexam.profilePartTwoLab.v1.';
  const esc = value => String(value).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const fmt = value => String(Math.round(value * 10000) / 10000).replace('-', '−').replace('.', ',');
  const labs = {
    14: { title: 'Отбор корней: сколько оборотов входит?', question: 'Сколько корней sin x = 1/2 попадёт в [0; 3π]?', choices: ['2','3','4'], answer: '4', initial: 1, min: 1, max: 4, step: 1, parameter: 'Правый конец интервала, в долях π', target: 'Поставьте правый конец 3π и пересчитайте отмеченные корни.', explanation: 'За один оборот есть два положения с sin x = 1/2. Важно отсчитывать угол, а не считать разные точки на окружности: одна точка может появиться после нового оборота.', transfer: 'Теперь sin x = √2/2. Сколько корней в [0; 2π]?', transferAnswers: [2], transferWhy: 'В одном полном обороте подходят π/4 и 3π/4: два корня.' },
    15: { title: 'Наклонная и её проекция', question: 'AH = 6, BH ⟂ AH. Чему станет равна AB, когда BH = 8?', choices: ['8','10','14'], answer: '10', initial: 4, min: 2, max: 8, step: 1, parameter: 'Длина перпендикуляра BH', target: 'Увеличьте только BH до 8. Проекция AH остаётся равной 6.', explanation: 'Наклонная AB, её проекция AH и перпендикуляр BH образуют прямоугольный треугольник. Поэтому AB² = AH² + BH². Меняется наклонная, а длина проекции остаётся прежней.', transfer: 'В другом прямоугольном треугольнике проекция равна 8, перпендикуляр равен 6. Найдите наклонную.', transferAnswers: [10], transferWhy: '√(8² + 6²) = √100 = 10.' },
    16: { title: 'Почему у двойного корня знак сохраняется?', question: 'У f(x) = (x − 1)²(x + 2) меняется ли знак при переходе через x = 1?', choices: ['Да','Нет'], answer: 'Нет', initial: 1, min: 1, max: 2, step: 1, parameter: 'Показатель у множителя (x − 1)', target: 'Смените степень с 1 на 2 и сравните знаки слева и справа от 1.', explanation: 'Множитель (x − 1) меняет знак, а его квадрат положителен с обеих сторон корня. В точке 1 всё произведение равно нулю. У корня −2 множитель x + 2 имеет нечётную кратность, поэтому там знак меняется.', transfer: 'Сколько точек смены знака у (x − 3)²(x + 4)²?', transferAnswers: [0], transferWhy: 'Оба множителя имеют чётную кратность. В корнях произведение нулевое, на остальных точках положительное; смены знака нет.' },
    17: { title: 'Максимум должен быть допустимым', question: 'S(x) = x(8 − x), 0 ≤ x ≤ L. При L = 6 чему равно максимальное значение S?', choices: ['12','16','36'], answer: '16', initial: 2, min: 1, max: 7, step: 1, parameter: 'Верхняя допустимая граница L', target: 'Измените L от 2 до 6: следите, когда вершина становится допустимой.', explanation: 'S(x) = 16 − (x − 4)². Если L < 4, вершина вне разрешённого отрезка: максимум достигается при x = L. Если L ≥ 4, можно взять x = 4 и получить 16. Одного уравнения S′(x) = 0 недостаточно без проверки ограничений.', transfer: 'Для той же S(x) разрешено 0 ≤ x ≤ 3. При каком x достигается максимум?', transferAnswers: [3], transferWhy: 'На [0; 3] функция возрастает. Точка 4 недопустима, поэтому максимум достигается на правом конце x = 3.' },
    18: { title: 'Подобие: длина и площадь меняются по-разному', question: 'Все длины треугольника увеличили в 2 раза. Во сколько раз увеличилась площадь?', choices: ['2','4','8'], answer: '4', initial: 1, min: .5, max: 3, step: .5, parameter: 'Коэффициент подобия k', target: 'Поставьте k = 2: сравните основание, высоту и площадь.', explanation: 'При подобии и основание, и соответствующая высота умножаются на k. Поэтому S₂ = (kb)(kh)/2 = k²S₁. Для положительного k отношение площадей равно квадрату отношения длин.', transfer: 'Коэффициент подобия равен 3/2. Найдите отношение площади нового треугольника к исходной.', transferAnswers: [2.25], transferWhy: '(3/2)² = 9/4 = 2,25. Можно ввести дробь.' },
    19: { title: 'Горизонталь и целый отрезок решений', question: 'Сколько решений у |x − 1| + |x + 1| = a при a = 2?', choices: ['0','2','Бесконечно много'], answer: 'Бесконечно много', initial: 3, min: 0, max: 4, step: .5, parameter: 'Уровень горизонтали a', target: 'Поставьте a = 2, затем чуть ниже и чуть выше. Пересечение может быть целым отрезком.', explanation: 'На [−1; 1] сумма расстояний равна 2. Ниже уровня 2 пересечений нет; на уровне 2 подходит весь отрезок; выше уровня 2 появляются два корня ±a/2. Длина нарисованной линии не означает конечное число корней.', transfer: 'Сколько решений у |x − 2| + |x + 2| = 3?', transferAnswers: [0], transferWhy: 'Минимальная сумма расстояний до −2 и 2 равна 4. Уровень 3 ниже минимума, поэтому решений нет.' },
    20: { title: 'Остаток сохраняется при добавлении кратного', question: 'К числу 17 прибавили 6 · 5. Какой остаток получится при делении на 5?', choices: ['0','1','2','3','4'], answer: '2', initial: 0, min: -3, max: 6, step: 1, parameter: 'Количество добавленных пятёрок k', target: 'Меняйте k: число меняется, а неполная последняя группа — нет.', explanation: '17 + 5k = 5(3 + k) + 2. При всех допустимых k частное меняется, но остаток 2 остаётся в диапазоне 0 ≤ 2 < 5. Это обоснование для любого целого k, а не только для нарисованных примеров.', transfer: 'Какой остаток даёт число 23 + 7 · 100 при делении на 7?', transferAnswers: [2], transferWhy: '23 + 7 · 100 = 7 · 103 + 2. Остаток равен 2.' }
  };
  function parameter(exam, value) {
    const lab = labs[exam]; if (!lab) throw Error('Unknown exploration');
    const p = Number(value);
    if (!Number.isFinite(p) || p < lab.min || p > lab.max || Math.abs((p-lab.min)/lab.step-Math.round((p-lab.min)/lab.step))>1e-9) return lab.initial;
    return p;
  }
  function evaluate(exam, raw) {
    const p = parameter(exam, raw);
    if (exam === 14) { const roots=[]; for(let k=0;k<3;k++)for(const q of [1/6+2*k,5/6+2*k])if(q<=p)roots.push(q); return {p, roots, count:roots.length}; }
    if (exam === 15) return {p, base:6, height:p, length:Math.sqrt(36+p*p)};
    if (exam === 16) return {p, roots:[-2,1], samples:[-3,0,2], signs:[-3,0,2].map(x=>Math.sign((x-1)**p*(x+2)))};
    if (exam === 17) {const x=Math.min(4,p);return {p,x,maximum:x*(8-x)};}
    if (exam === 18) return {p,base:4*p,height:3*p,area:6*p*p,ratio:p*p};
    if (exam === 19) return {p,count:p<2?0:p===2?Infinity:2,roots:p>2?[-p/2,p/2]:[]};
    return {p,n:17+5*p,quotient:3+p,remainder:2};
  }
  const text = (x,y,value,color='#173f3a') => '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-family="system-ui,sans-serif" font-size="14">'+esc(value)+'</text>';
  const line = (x1,y1,x2,y2,color='#52746f',dash='') => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="2"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
  const dot = (x,y,color='#087f6b',r=4) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  function scene(exam, value) {
    const v=evaluate(exam,value);let drawing='',summary='';
    if(exam===14){
      const X=q=>34+q*83;drawing=text(18,22,'sin x = 1/2; интервал [0; '+v.p+'π]')+line(27,85,143,85)+line(85,28,85,142)+'<circle cx="85" cy="85" r="50" fill="none" stroke="#52746f" stroke-width="2"/>'+line(30,60,140,60,'#b04431')+text(148,64,'y = 1/2');
      for(const angle of [Math.PI/6,5*Math.PI/6]){const x=85+50*Math.cos(angle),y=85-50*Math.sin(angle);drawing+=line(85,85,x,y,'#087f6b')+dot(x,y);}
      drawing+=text(218,95,'2 точки за оборот')+text(218,120,'Корней: '+v.count)+line(34,185,366,185)+text(25,213,'0');
      for(let k=1;k<=4;k++)drawing+=line(X(k),180,X(k),190)+text(X(k)-9,213,(k===1?'':k)+'π');
      drawing+=line(X(v.p),159,X(v.p),198,'#b04431','5 4');
      for(const q of v.roots)drawing+=dot(X(q),185)+line(X(q),165,X(q),179,'#087f6b');
      summary='В интервале '+v.count+' корня. Каждая зелёная точка обозначает угол, а не новую точку окружности.';
    }else if(exam===15){
      const A=[42,185],H=[150,185],B=[150,185-18*v.height];
      drawing=line(...A,...H)+line(...H,...B)+line(...A,...B,'#087f6b')+'<path d="M138 185v-12h12" fill="none" stroke="#52746f"/>'+text(26,207,'A')+text(155,207,'H')+text(B[0]+8,B[1]+4,'B')+text(93,207,'6')+text(163,(H[1]+B[1])/2,'h = '+v.height)+text(18,25,'AB² = 6² + h²');
      summary='AH = 6; BH = '+v.height+'; AB = √'+(36+v.height*v.height)+' ≈ '+fmt(v.length)+'. Рисунок сохраняет прямой угол при H.';
      drawing+=text(240,190,'AB ≈ '+fmt(v.length));
    }else if(exam===16){
      drawing=text(18,25,'f(x) = (x − 1)'+(v.p===2?'²':'')+'(x + 2)')+line(30,105,370,105);
      for(const [x,label]of [[135,'−2'],[265,'1']])drawing+=dot(x,105)+text(x-8,132,label);
      for(let i=0;i<3;i++)drawing+=text([70,195,315][i],87,v.signs[i]>0?'+':'−');
      drawing+=text(18,178,v.p===2?'В точке 1: + → 0 → +':'В точке 1: − → 0 → +');
      summary='Знаки слева направо: '+v.signs.map(s=>s>0?'плюс':'минус').join(', ')+'. В корнях −2 и 1 значение равно нулю.';
    }else if(exam===17){
      const X=x=>35+x*43,Y=y=>191-y*9;let points=[];for(let i=0;i<=80;i++){const x=i/10;points.push(X(x)+','+Y(x*(8-x)));}
      drawing=line(35,191,379,191)+line(35,200,35,30)+'<polyline points="'+points.join(' ')+'" fill="none" stroke="#839691" stroke-width="2"/>';
      drawing+='<rect x="35" y="35" width="'+(43*v.p)+'" height="156" fill="#087f6b" opacity=".09"/>'+line(X(v.p),35,X(v.p),191,'#b04431','5 4')+dot(X(v.x),Y(v.maximum),'#087f6b',6)+text(43,23,'S = x(8 − x), 0 ≤ x ≤ '+v.p)+text(X(v.p)-4,214,fmt(v.p))+(v.p===4?'':text(201,214,'4'))+text(47,62,'max S = '+fmt(v.maximum));
      summary='При L = '+v.p+' максимум '+fmt(v.maximum)+' достигается при x = '+fmt(v.x)+'. Зелёная область отмечает допустимые x, остальная кривая дана для сравнения.';
    }else if(exam===18){
      const polygon=(x,y,k)=>'<polygon points="'+x+','+y+' '+(x+40*k)+','+y+' '+x+','+(y-30*k)+'" fill="#087f6b" fill-opacity=".12" stroke="#087f6b" stroke-width="2"/>';
      drawing=text(18,24,'Один масштаб для обеих фигур')+polygon(30,175,1)+polygon(190,175,v.p)+text(25,203,'b = 4; h = 3')+text(185,203,'b = '+fmt(v.base)+'; h = '+fmt(v.height))+text(25,69,'S₁ = 6')+text(185,46,'S₂ = '+fmt(v.area))+text(185,69,'S₂ / S₁ = '+fmt(v.ratio));
      summary='k = '+fmt(v.p)+': основание '+fmt(v.base)+', высота '+fmt(v.height)+', площадь '+fmt(v.area)+'. Отношение площадей '+fmt(v.ratio)+'.';
    }else if(exam===19){
      const X=x=>200+x*48,Y=y=>194-y*34;drawing=line(X(-3.5),Y(0),X(3.5),Y(0))+line(X(0),Y(0),X(0),Y(4.6));
      drawing+='<polyline points="'+[[-2.3,4.6],[-1,2],[1,2],[2.3,4.6]].map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" fill="none" stroke="#087f6b" stroke-width="3"/>'+line(X(-3.3),Y(v.p),X(3.3),Y(v.p),'#b04431');
      if(v.count===Infinity)drawing+=line(X(-1),Y(2),X(1),Y(2),'#8e43a0');else for(const x of v.roots)drawing+=dot(X(x),Y(v.p),'#8e43a0',5);
      drawing+=text(17,21,'|x − 1| + |x + 1| = '+fmt(v.p))+text(X(-1)-12,216,'−1')+text(X(1)-4,216,'1')+text(23,50,'Решений: '+(v.count===Infinity?'бесконечно много':v.count));
      summary=v.count===Infinity?'Подходит каждая точка отрезка [−1; 1], включая концы.':v.count===0?'Горизонталь ниже минимального значения 2. Решений нет.':'Два решения: '+v.roots.map(fmt).join('; ')+'.';
    }else{
      drawing=text(18,24,'n = 17 + 5 · ('+v.p+') = '+v.n)+text(18,48,'Полных пятёрок: '+v.quotient+'; остаток: 2');
      for(let i=0;i<v.n;i++){const group=Math.floor(i/5),j=i%5;const x=28+(group%5)*75+j*11,y=90+Math.floor(group/5)*39;drawing+=dot(x,y,i<5*v.quotient?'#52746f':'#b04431',4);}
      drawing+=text(18,207,v.n+' = 5 · '+v.quotient+' + 2');summary='Число '+v.n+' разбито на '+v.quotient+' полных групп по 5 и 2 оставшихся единицы.';
    }
    return {value:v,summary,svg:'<svg viewBox="0 0 400 230" role="img" aria-label="'+esc(summary)+'" style="display:block;width:100%;max-width:640px;height:auto"><title>'+esc(summary)+'</title>'+drawing+'</svg>'};
  }
  function cleanRecord(value,lab){
    if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==1)return null;
    const validAttempt=a=>a&&typeof a==='object'&&!Array.isArray(a)&&typeof a.value==='string'&&a.value.length<=120&&typeof a.correct==='boolean';
    const r={version:1,p:parameter(lab.exam,value.p),changed:value.changed===true,prediction:null,transferFirst:null,transferLast:null,draft:typeof value.draft==='string'?value.draft.slice(0,120):''};
    for(const key of ['prediction','transferFirst','transferLast'])if(value[key]!==null&&value[key]!==undefined){if(!validAttempt(value[key]))return null;r[key]={value:value[key].value,correct:value[key].correct};}
    return r;
  }
  function createStore(exam,storage){
    const lab={...labs[exam],exam};if(!labs[exam])throw Error('Unknown exploration');
    const empty=()=>({version:1,p:lab.initial,changed:false,prediction:null,transferFirst:null,transferLast:null,draft:''});
    let record=empty(),warning='',blocked=false;
    function read(){const raw=storage?.getItem(KEY+exam);if(raw==null||raw==='')return empty();const parsed=cleanRecord(JSON.parse(raw),lab);if(!parsed)throw Error('invalid');return parsed;}
    try{if(storage)record=read();}catch(_){blocked=true;warning='Сохранённое исследование сейчас недоступно. Прежняя запись оставлена без изменений.';}
    function write(patch){
      let current=record;
      if(!blocked&&storage)try{current=read();}catch(_){blocked=true;warning='Запись исследования изменилась и не читается. Она сохранена без изменений.';}
      const next={...current,...patch};for(const key of ['prediction','transferFirst'])if(current[key])next[key]=current[key];
      record=next;
      if(!blocked&&storage)try{storage.setItem(KEY+exam,JSON.stringify(next));}catch(_){blocked=true;warning='Исследование сохраняется только до закрытия страницы.';}
      return snapshot();
    }
    const snapshot=()=>JSON.parse(JSON.stringify(record));
    return {snapshot,write,get warning(){return warning;}};
  }
  function numeric(value){
    if(root.ProfileCheck?.number)return root.ProfileCheck.number(value);
    const s=String(value).trim().replace(',','.').replace('−','-');if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return Number(s);
    const f=s.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);return f&&Number(f[2])!==0?Number(f[1])/Number(f[2]):NaN;
  }
  function mount(container,exam,options={}){
    exam=Number(exam);const lab=labs[exam];if(!container||!lab)return()=>{};
    let storage=options.storage;try{if(storage===undefined)storage=root.localStorage;}catch(_){storage=null;}
    const store=createStore(exam,storage);let active=true,helpCalled=false;
    function help(){if(!helpCalled){helpCalled=true;options.onHelp?.();}}
    function draw(){if(!active)return;const r=store.snapshot(),view=scene(exam,r.p);
      container.innerHTML='<section class="part2-lab" aria-label="'+esc(lab.title)+'"><p class="eyebrow">Исследование, не зачёт</p><h3>'+esc(lab.title)+'</h3><p>Сначала прогноз, затем изменение модели и проверка на другом условии. Результат не добавляется к освоению темы.</p><form data-lab-prediction><label for="part2-prediction-'+exam+'"><strong>1. Предскажите</strong><br>'+esc(lab.question)+'</label><select id="part2-prediction-'+exam+'"'+(r.prediction?' disabled':'')+'><option value="">Выберите прогноз</option>'+lab.choices.map(v=>'<option value="'+esc(v)+'"'+(r.prediction?.value===v?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select><button type="submit"'+(r.prediction?' disabled':'')+'>Сохранить первый прогноз</button><p data-lab-prediction-feedback role="status">'+(r.prediction?'Первый прогноз сохранён: '+esc(r.prediction.value)+'. Теперь проверьте его на модели.':'')+'</p></form><div'+(!r.prediction?' hidden':'')+' data-lab-observation><label for="part2-parameter-'+exam+'"><strong>2. Измените одно значение</strong><br>'+esc(lab.parameter)+' = <output data-lab-value>'+fmt(r.p)+'</output></label><input id="part2-parameter-'+exam+'" type="range" min="'+lab.min+'" max="'+lab.max+'" step="'+lab.step+'" value="'+r.p+'" aria-label="'+esc(lab.parameter)+'"><p>'+esc(lab.target)+'</p><div data-lab-model>'+view.svg+'</div><p data-lab-summary aria-live="polite">'+esc(view.summary)+'</p></div><div data-lab-explain'+(!r.changed?' hidden':'')+'><h4>3. Объясните связь</h4><p>'+esc(lab.explanation)+'</p><p>Сопоставьте это объяснение со своим первым прогнозом.</p><form data-lab-transfer><label for="part2-transfer-'+exam+'"><strong>4. Проверьте на другом условии</strong><br>'+esc(lab.transfer)+'</label><input id="part2-transfer-'+exam+'" type="text" inputmode="text" autocomplete="off" maxlength="120" value="'+esc(r.draft)+'"><button type="submit">Проверить перенос</button><p data-lab-transfer-feedback role="status">'+(r.transferLast?(r.transferLast.correct?'Верно. '+esc(lab.transferWhy):'Пока не совпало. Проверьте, какая связь сохранилась в новом условии.'):'')+'</p><p data-lab-transfer-first class="small">'+(r.transferFirst?'Первая попытка переноса: '+esc(r.transferFirst.value)+(r.transferFirst.correct?' — верно.':' — потребовалось исправление.'):'')+'</p></form></div><p data-lab-warning role="status">'+esc(store.warning)+'</p></section>';
      const $=selector=>container.querySelector(selector);
      $('[data-lab-prediction]').onsubmit=e=>{e.preventDefault();const value=$('#part2-prediction-'+exam).value;if(!lab.choices.includes(value)){ $('[data-lab-prediction-feedback]').textContent='Сначала выберите прогноз.';return;}help();store.write({prediction:{value,correct:value===lab.answer}});draw();};
      $('#part2-parameter-'+exam).oninput=e=>{const p=parameter(exam,e.target.value);store.write({p,changed:store.snapshot().changed||p!==lab.initial});const next=scene(exam,p);$('[data-lab-value]').textContent=fmt(p);$('[data-lab-model]').innerHTML=next.svg;$('[data-lab-summary]').textContent=next.summary;$('[data-lab-explain]').hidden=!store.snapshot().changed;$('[data-lab-warning]').textContent=store.warning;};
      $('#part2-transfer-'+exam).oninput=e=>store.write({draft:e.target.value.slice(0,120)});
      $('[data-lab-transfer]').onsubmit=e=>{e.preventDefault();const value=$('#part2-transfer-'+exam).value.trim();if(!value){$('[data-lab-transfer-feedback]').textContent='Введите ответ на новое условие.';return;}const n=numeric(value);if(!Number.isFinite(n)){$('[data-lab-transfer-feedback]').textContent='Введите число или дробь, например 9/4.';return;}const attempt={value,correct:lab.transferAnswers.some(a=>Math.abs(n-a)<1e-9)};store.write({draft:value,transferFirst:attempt,transferLast:attempt});draw();};
    }
    const storageChange=e=>{if(e.key===KEY+exam&&active){const fresh=createStore(exam,storage);store.write(fresh.snapshot());draw();}};
    root.addEventListener?.('storage',storageChange);draw();
    return()=>{active=false;root.removeEventListener?.('storage',storageChange);container.innerHTML='';};
  }
function geometryVertices(svg){
 const vertices=new Map();
 for(const label of svg.querySelectorAll('circle + text')){
  const dot=label.previousElementSibling;
  vertices.set(label.textContent,[Number(dot.getAttribute('cx')),Number(dot.getAttribute('cy'))]);
 }
 return vertices;
}

function trapezoidProjectionPart(task,value,checker){
 if(task.meta?.kind!=='cyclic')return null;
 const {a,b}=task.meta;
 const matches=answer=>root.ProfilePartTwoState.matches([answer],value,checker);
 return matches((a-b)/2)?'side':matches(b)?'upper':null;
}

function trapezoidProjectionRepair(form,original,part,focus,room={}){
 const doc=form.ownerDocument;
 const svg=original.cloneNode(true);
 const points=geometryVertices(svg),[ax,ay]=points.get('A'),[cx,cy]=points.get('C');
 const [bx]=points.get('B');
 svg.setAttribute('viewBox',[ax-22,cy-30,bx-ax+47,ay-cy+60].join(' '));
 const offsets={A:[-10,20],H:[-6,20],B:[4,20],D:[-8,-8],C:[4,-8]};
 for(const caption of svg.querySelectorAll('text')){if(!points.has(caption.textContent))caption.remove();}
 for(const label of svg.querySelectorAll('circle + text')){
  const name=label.textContent,[x,y]=points.get(name),[dx,dy]=offsets[name];
  label.setAttribute('x',x+dx);label.setAttribute('y',y+dy);label.setAttribute('font-size','19');
 }
 const legend=doc.createElement('legend'),box=doc.createElement('fieldset');
 box.id='trapezoid-projection-repair';box.dataset.part=part;
 legend.textContent='Разберите проекцию диагонали';legend.tabIndex=-1;
 const prompt=doc.createElement('p');
 const cornerMistake=part==='side';
 prompt.textContent=cornerMistake?'Введённая длина равна AH — проекции боковой стороны AD. В какую точку на AB проецируется конец C диагонали AC?':'Введённая длина равна CD. Опустим из C перпендикуляр CK на AB. Какую точку пройдём между A и K?';
 const picture=doc.createElement('div');picture.className='diagram';
 picture.append(svg);
 const actions=doc.createElement('div');actions.className='actions';
 const note=doc.createElement('p');note.setAttribute('role','status');
 const back=doc.createElement('button');back.type='button';back.className='quiet';
 back.textContent='Ввести длину проекции';
 back.addEventListener('click',()=>form.querySelector('input').focus());
 box.append(legend,prompt,picture,actions,note);form.after(box);
 const layer=svg.ownerDocument.createElementNS(svg.namespaceURI,'g');
 svg.insertBefore(layer,svg.querySelector('circle'));
 function shape(type,attrs){
  const node=doc.createElementNS(svg.namespaceURI,type);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  layer.append(node);return node;
 }
 shape('circle',{cx,cy:ay,r:3,fill:'#163e47'});
 shape('text',{x:cx-5,y:ay+20,'font-size':19,fill:'#163e47'}).textContent='K';
 function altitude(){
  if(layer.querySelector('[data-segment="CK"]'))return;
  shape('line',{x1:cx,y1:cy,x2:cx,y2:ay,stroke:'#38566b','stroke-width':2,'stroke-dasharray':'5 4','data-segment':'CK'});
  shape('polyline',{points:`${cx-7},${ay} ${cx-7},${ay-7} ${cx},${ay-7}`,stroke:'#38566b','stroke-width':2,fill:'none'});
 }
 if(!cornerMistake)altitude();
 const baseDescription='Трапеция ABCD с высотой DH. Точка K лежит на AB под C.';
 svg.setAttribute('aria-label',baseDescription);
 function paintChoice(idx,interactive){
   const correct=idx===(cornerMistake?1:0);
   if(!correct){
    note.textContent=cornerMistake?'В H приходит перпендикуляр из D. Проведите перпендикуляр к AB именно из C.':'B лежит по другую сторону K. Проследите основание от A до K слева направо.';
    return;
   }
   altitude();
   if(!layer.querySelector('[data-segment="AK"]')){
    shape('line',{x1:ax,y1:ay,x2:cx,y2:ay,stroke:'#08775c','stroke-width':5,'data-segment':'AK'});
   }
   svg.setAttribute('aria-label',baseDescription+' Проведены CK и проекция диагонали AK.');
   note.textContent='Проекция AC — отрезок AK. Проходим от A через H до K. Так как HK = CD, получаем AK = AH + CD. Можно вычесть KB из AB, поскольку в равнобедренной трапеции KB = AH.';
   actions.remove();box.append(back);if(interactive){note.tabIndex=-1;note.focus({preventScroll:true});}
 }
 for(const [idx,label] of (cornerMistake?['В H','В K']:['Через H','Через B']).entries()){
  const choice=doc.createElement('button');choice.type='button';choice.className='quiet';choice.textContent=label;
  choice.addEventListener('click',()=>{paintChoice(idx,true);room.onChoice?.(idx);});
  actions.append(choice);
 }
 if(Number.isInteger(room.selected))paintChoice(room.selected,false);
 if(focus)legend.focus();
}

function markTriangleAltitude(svg){
 const vertices=geometryVertices(svg);
 for(const angle of ['BAC','AHB']){
  const [start,vertex,end]=Array.from(angle,name=>vertices.get(name));
  const offset=point=>{
   const x=point[0]-vertex[0],y=point[1]-vertex[1],length=Math.hypot(x,y);
   return [11*x/length,11*y/length];
  };
  const first=offset(start),last=offset(end);
  const offsets=[first,[first[0]+last[0],first[1]+last[1]],last];
  const marker=svg.ownerDocument.createElementNS(svg.namespaceURI,'polyline');
  marker.setAttribute('points',offsets.map(([x,y])=>(vertex[0]+x).toFixed(3)+','+(vertex[1]+y).toFixed(3)).join(' '));
  marker.setAttribute('data-right-angle',angle);
  marker.setAttribute('fill','none');
  marker.setAttribute('stroke','#9d431f');
  marker.setAttribute('stroke-width','2');
  marker.setAttribute('aria-hidden','true');
  svg.insertBefore(marker,svg.querySelector('circle'));
 }
 svg.setAttribute('aria-label',svg.getAttribute('aria-label')+'. Отмечены прямые углы BAC и AHB.');
 return vertices;
}

const altitudeOpening=[
 {
  prompt:'Чтобы доказать AH² = BH·HC, какой первый ход свяжет все три отрезка?',
  options:['Объявить малые треугольники подобными: они прямоугольные.', 'Сравнить малые треугольники по двум углам.', 'Приравнять BH и HC: AH — высота.'],
  correct:1,
  feedback:['Одной пары прямых углов мало. Например, у прямоугольных треугольников могут различаться острые углы.', 'Оба угла при H прямые. Углы ABH и CAH равны: каждый дополняет BAH до 90°.', 'Высота перпендикулярна BC. Равенство BH и HC означало бы ещё и то, что AH — медиана.']
 },
 {
  prompt:'Слева записано △ABH. В каком порядке назвать вершины второго треугольника?',
  options:['△ACH','△HCA','△CAH'],
  correct:2,
  feedback:['При порядке ACH вершина B соответствовала бы C. Найди угол, равный ABH: это CAH, его вершина A.', 'Прямой угол при H стоит в конце первой записи. Во второй записи H тоже должен быть последним.', 'Соответствуют A и C, B и A, H и H. Получилось △ABH ∼ △CAH.']
 },
 {
  prompt:'Какая пропорция следует из этого соответствия и даёт требуемое равенство?',
  options:['BH/AH = AH/HC','BH/HC = AH/AH','BH/AH = HC/AH'],
  correct:0,
  feedback:['Стороне BH соответствует AH, а стороне AH — HC. После умножения крест-накрест получаем AH² = BH·HC.', 'BH и HC занимают разные места в двух треугольниках. Сопоставь вершины B ↔ A и H ↔ H.', 'Во второй дроби числитель и знаменатель переставлены. Проверь, какая сторона соответствует BH.']
 }
];

const altitudeIdea={
 id:'altitude-first-move',key:'altitudeOpening',steps:altitudeOpening,revealAt:1,
 finish:'Запишите в своём доказательстве две пары равных углов и пропорцию BH/AH = AH/HC.'
};
const projectionIdea={
 id:'projection-first-move',key:'projectionOpening',revealAt:3,
 finish:'Запишите цепочку: проекция SK — AK, AK ⟂ BC по построению, поэтому SK ⟂ BC по теореме о трёх перпендикулярах.',
 steps:[
  {prompt:'Для доказательства SK ⟂ BC начнём с проекции на (ABC). В какую точку проецируется S?',
   options:['В K','В A','Остаётся в S'],correct:1,
   feedback:['K — основание перпендикуляра из A на BC. Сейчас нужен перпендикуляр из S на всю плоскость основания.', 'SA ⟂ (ABC), поэтому A — ортогональная проекция S.', 'S вне плоскости основания. Найдите основание перпендикуляра из S.']},
  {prompt:'Куда при том же проектировании перейдёт K?',
   options:['В A','В B','Останется в K'],correct:2,
   feedback:['A — проекция S. Проверьте, лежит ли сама K в плоскости.', 'K лежит на BC. Ортогональное проектирование на плоскость сохраняет каждую её точку.', 'K ∈ BC, а BC лежит в (ABC). Точка K уже в плоскости и остаётся на месте.']},
  {prompt:'Соедините проекции концов. Что является ортогональной проекцией SK на (ABC)?',
   options:['AK','SA','SK'],correct:0,
   feedback:['Проекция соединяет A и K. На чертеже отрезок AK выделен зелёным.', 'SA показывает направление проектирования. Проекция отрезка должна лежать в (ABC).', 'S не лежит в (ABC), поэтому исходный отрезок SK не может быть своей проекцией.']},
  {prompt:'Чем обосновано AK ⟂ BC?',
   options:['Это видно по виду угла на рисунке.', 'K — основание перпендикуляра из A на BC.', 'Достаточно того, что SA ⟂ (ABC).'],correct:1,
   feedback:['Пространственный рисунок может искажать углы. Найдите данное о точке K.', 'Это следует из построения K. Перпендикуляр AK лежит в плоскости основания.', 'Данное о SA определяет проекцию S. Для угла между двумя прямыми в основании нужно использовать построение K.']},
  {prompt:'Как перейти от AK ⟂ BC к требуемому SK ⟂ BC?',
   options:['Достаточно пересечения SK и BC в K.', 'Любая наклонная к (ABC) перпендикулярна BC.', 'Применить теорему о трёх перпендикулярах.'],correct:2,
   feedback:['Пересекающиеся прямые могут образовывать любой угол. Используйте найденную проекцию SK.', 'Наклонная в общем случае не перпендикулярна BC. Важна именно её проекция и условие AK ⟂ BC.', 'BC лежит в (ABC), проходит через основание наклонной K и перпендикулярна её проекции AK. По теореме о трёх перпендикулярах BC ⟂ SK.']}
 ]
};

function highlightProjection(svg){
 if(svg.querySelector('[data-opening-projection]'))return;
 const vertices=geometryVertices(svg),a=vertices.get('A'),k=vertices.get('K');
 const line=svg.ownerDocument.createElementNS(svg.namespaceURI,'line');
 line.setAttribute('data-opening-projection','AK');
 line.setAttribute('x1',a[0]);line.setAttribute('y1',a[1]);
 line.setAttribute('x2',k[0]);line.setAttribute('y2',k[1]);
 line.setAttribute('stroke','#08775c');line.setAttribute('stroke-width','4');
 line.setAttribute('aria-hidden','true');
 svg.insertBefore(line,svg.querySelector('circle'));
}

function shadeAltitudeTriangles(svg,vertices){
  if(svg.querySelector('[data-altitude-triangle]'))return;
  for(const [name,colour] of [['ABH','#dceef7'],['CAH','#e3f3e7']]){
   const area=svg.ownerDocument.createElementNS(svg.namespaceURI,'polygon');
   area.setAttribute('data-altitude-triangle',name);
   area.setAttribute('points',Array.from(name,id=>vertices.get(id).join(',')).join(' '));
   area.setAttribute('fill',colour);area.setAttribute('aria-hidden','true');
   svg.insertBefore(area,svg.querySelector('line'));
  }
 }

function logDomainPoints(task){
 return task.meta?.kind==='variable-log-inequality'?task.steps.slice(0,2).map(step=>String(step.answers[0])):[];
}
function logDomainRules(task,index){
  const {a,b}=task.meta;
  const x=index===0?a+1:b;
  return [
    {label:'Основание должно быть положительным',fails:x-a<=0},
    {label:'Основание должно отличаться от единицы',fails:x-a===1},
    {label:'Аргумент должен быть положительным',fails:x-b<=0}
  ];
}
function logDomainChoiceLabels(task,index,mask){
 return logDomainRules(task,index).filter((_,i)=>mask&(1<<i)).map(rule=>rule.label).join(', ')||'ни одного условия';
}
function logDomainCheck(document,task,index,pointText,room={}){
  const rules=logDomainRules(task,index);
  const form=document.createElement('fieldset'),legend=document.createElement('legend');
  legend.textContent='Подставьте x = '+pointText+'. Какие условия существования логарифма нарушены? Отметьте все.';
  form.append(legend);
  const inputs=rules.map((rule,i)=>{
    const label=document.createElement('label'),input=document.createElement('input');
    label.className='field';input.type='checkbox';input.checked=!!(room.mask&(1<<i));label.append(input,' '+rule.label);form.append(label);
    return input;
  });
  const check=document.createElement('button'),result=document.createElement('p');
  check.type='button';check.textContent='Проверить подстановку';result.setAttribute('role','status');
  const selected=()=>inputs.reduce((mask,input,i)=>mask|(input.checked?1<<i:0),0);
  function paint(mask){
    if(!mask){result.textContent='Выберите нарушенное условие или несколько условий.';return;}
    const correct=rules.every((rule,i)=>Boolean(mask&(1<<i))===rule.fails);
    result.textContent=correct
      ?'Верно. При x = '+pointText+' логарифм не определён. Исправьте множество решений в основном поле.'
      :'Посчитайте основание и аргумент по отдельности. Проверьте каждую из трёх строк.';
  }
  for(const input of inputs)input.addEventListener('change',()=>{result.textContent='';room.onSelect?.(selected());});
  check.onclick=()=>{const mask=selected();paint(mask);room.onCheck?.(mask);};
  if(Number.isInteger(room.checked)&&room.checked===selected())paint(room.checked);
  form.append(check,result);
  return form;
}

function signProbe(document,task,point,selected=-1,onChoice){
  const {a,b,c}=task.meta;
  const form=document.createElement('fieldset'),title=document.createElement('legend');
  title.textContent='Подставьте x = '+point+'. Какой знак у дроби?';
  const calculation=document.createElement('p');
  calculation.textContent='('+String(point-a)+')² · ('+String(point-b)+') / ('+String(point-c)+')';
  const result=document.createElement('p');
  result.setAttribute('role','status');
  form.append(title,calculation);
  const signs=['−','0','+'];
  const why=['Квадрат положителен. Сопоставьте знаки второго множителя и знаменателя.',
   'Проверьте каждый множитель. Есть ли среди них нуль?',
   'Верно. Эта точка подходит, а в вашем множестве её нет. Проверьте знак на всём луче левее первой критической точки.'];
  const paint=index=>{
   result.textContent=why[index]||'';
   [...form.querySelectorAll('button')].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
  };
  for(const [index,sign] of signs.entries()){
   const choice=document.createElement('button');choice.type='button';choice.className='quiet';choice.textContent=sign;
   choice.setAttribute('aria-label',['Дробь отрицательна','Дробь равна нулю','Дробь положительна'][index]);
   choice.addEventListener('click',()=>{paint(index);onChoice?.(index);});
   form.append(choice);
  }
  form.append(result);paint(selected);return form;
}
const methodComparisons={
 13:{
  argumentCheck:{
   "anchor": "p14-circle-selection-4",
   "providerId": "chatcmpl-d403abb78914de3f6cdca8de",
   "statement": "Два ученика решают cos x = −1/2 на отрезке [0; 2π]. Оба ищут углы во второй и третьей четвертях.",
   "records": [
    "Опорный угол π/6, поэтому подходят 5π/6 и 7π/6.",
    "Опорный угол π/3, поэтому подходят 2π/3 и 4π/3."
   ],
   "correct": 1,
   "probe": "Чему равен cos(5π/6)? Для квадратного корня можно использовать запись sqrt(3).",
   "expected": "-sqrt(3)/2",
   "hint": "Вычтите 5π/6 из π. Найдите косинус этого острого угла и учтите знак во второй четверти.",
   "explanation": "5π/6 = π − π/6, поэтому cos(5π/6) = −√3/2. Числу 1/2 равен косинус π/3. Отсюда на данном отрезке x = π − π/3 = 2π/3 и x = π + π/3 = 4π/3."
  },
  question:'Можно ли разделить уравнение на cos x без потери корней?',
  choices:['Можно после проверки','Нужно сохранить корни cos x = 0'],
  cases:[
   {id:'p14-trig-factors-1',text:'sin 2x = sin x,  x ∈ [0; 2π].',answer:0,why:'При cos x = 0 слева 0, справа 1 или −1. Эти значения не решают уравнение, поэтому деление допустимо.'},
   {id:'p14-trig-factors-3',text:'sin 2x = 0,  x ∈ [0; 2π].',answer:1,why:'При x = π/2 и 3π/2 обе части равны нулю. Деление на cos x без отдельного случая потеряет эти корни.'}
  ]
 },
 14:{
  argumentCheck:{
   "anchor": "p2-15-dihedral-4",
   "providerId": "chatcmpl-310687b0f83e9eb7a86ca01a",
   "statement": "В правильной четырёхугольной пирамиде SABCD сторона основания 12, высота SO = 5. O — центр основания, M — середина AB. Два ученика вычисляют косинус угла SAB.",
   "records": [
    "В треугольнике SAM прилежащий катет AM = 6. Гипотенуза SA равна √97, поэтому cos ∠SAB = 6/√97.",
    "В треугольнике SAM прилежащий катет AM = 6. Гипотенуза SA равна √61, поэтому cos ∠SAB = 6/√61."
   ],
   "correct": 0,
   "probe": "Вычислите SA² по высоте SO и половине диагонали основания OA.",
   "expected": "97",
   "hint": "Нарисуйте отдельно прямоугольные треугольники SOA и SOM. Чем различаются OA и OM?",
   "explanation": "OA² = (12² + 12²)/4 = 72. Тогда SA² = 72 + 25 = 97. Поскольку SM ⟂ AB, треугольник SAM прямоугольный при M. Число √61 равно SM, и дробь 6/√61 даёт косинус другого угла, SMO."
  },
  question:'Как построить искомый угол?',
  choices:['Два перпендикуляра к ребру','Наклонная и её проекция'],
  cases:[
   {id:'p2-15-line-plane-1',text:'В прямоугольном параллелепипеде 3 × 4 × 12 нужен угол диагонали AC₁ с основанием ABCD.',answer:1,why:'C₁ проецируется в C, а A лежит в основании. Искомый угол C₁AC образуют наклонная AC₁ и её проекция AC.'},
   {id:'p2-15-dihedral-1',text:'У правильной пирамиды SABCD сторона основания 8, высота 3. Нужен угол между гранью SAB и основанием.',answer:0,why:'Возьмите середину M ребра AB и центр основания O. В грани SM ⟂ AB, в основании OM ⟂ AB. Обе прямые проходят через M, поэтому нужен угол SMO.'}
  ]
 },
 15:{
  argumentCheck:{
   "anchor": "p16-exponential-interval-6",
   "providerId": "chatcmpl-89c1252555fa709ab0ac0d0a",
   "statement": "Решают 3^(2x) − (10/3) · 3ˣ + 1 ≤ 0. После замены t = 3ˣ получили t² − (10/3)t + 1 ≤ 0. Как обосновать включение промежутка между 1/3 и 3?",
   "records": [
    "Для каждого t между 1/3 и 3 верно (t − 1/3)(t − 3) = 0. Поэтому весь промежуток подходит.",
    "Между 1/3 и 3 множители t − 1/3 и t − 3 разных знаков. На границах произведение равно нулю."
   ],
   "correct": 1,
   "probe": "Проверьте x = 0. Чему равно t² − (10/3)t + 1? Дробь можно ввести через /.",
   "expected": "-4/3",
   "hint": "Сначала найдите 3⁰. Для проверки подставьте это t в квадратный трёхчлен целиком.",
   "explanation": "При x = 0 имеем t = 1 и значение 1 − 10/3 + 1 = −4/3. Неравенство выполняется, хотя равенство нулю неверно. Его корни дают границы. Знак произведения между ними даёт весь промежуток. Так как 3ˣ возрастает, ответ [−1; 1]."
  },
  question:'Запишите ограничение знаменателя. Нужно ли вырезать запрещённую точку из полученного луча?',
  choices:['Точка уже вне луча','Нужно вырезать точку'],
  cases:[
   {id:'p16-cancelled-hole-3',text:'(x + 1)(x − 3) / (x + 1) ≥ 0.',answer:0,why:'При x = −1 знаменатель равен нулю. После сокращения получается x ≥ 3, этот луч уже не содержит −1.'},
   {id:'p16-cancelled-hole-1',text:'(x − 4)(x − 1) / (x − 4) ≥ 0.',answer:1,why:'После сокращения получается x ≥ 1. Число 4 попало в луч, но обращает исходный знаменатель в нуль. Ответ — [1; 4) ∪ (4; +∞).'}
  ]
 },
 16:{
  argumentCheck:{
   "anchor": "h12-two-stage-balance-5",
   "providerId": "chatcmpl-73f65443d7f71e04828cdf89",
   "statement": "Кредит 1430 тыс. рублей. За первые три платежа основной долг равными долями уменьшили до 650 тыс., а за следующие пять равными долями довели до нуля. Сколько основного долга погасили со 2-го по 7-й платёж включительно?",
   "records": [
    "Дважды по 260 тыс. и четырежды по 130 тыс. — всего 1040 тыс. рублей.",
    "Трижды по 260 тыс. и трижды по 130 тыс. — всего 1170 тыс. рублей."
   ],
   "correct": 0,
   "probe": "Сколько тысяч рублей основного долга погасили именно в четвёртом платеже?",
   "expected": "130",
   "hint": "Выпишите подряд номера платежей от 2 до 7 и отметьте, после какого номера закончился первый этап.",
   "explanation": "Первый этап заканчивается после платежа №3. Из выбранных платежей к нему относятся №2 и №3, по (1430 − 650)/3 = 260 тыс. Ко второму этапу относятся №4, 5, 6 и 7, по 650/5 = 130 тыс. Сумма равна 2 · 260 + 4 · 130 = 1040 тыс."
  },
  question:'Какую величину можно обозначить одной и той же буквой во всех периодах?',
  choices:['Уменьшение основного долга','Размер платежа'],
  cases:[
   {id:'h12-equal-annual-payments-1',text:'1456 тыс. рублей на два года. Каждый год начисляют 8%, затем вносят одинаковый платёж.',answer:1,why:'В оба года из долга после начисления вычитают один и тот же платёж P. Остатки после платежей равны 756 и 0 тыс. рублей: основной долг уменьшился сначала на 700, затем на 756.'},
   {id:'h12-monthly-balance-1',text:'880 тыс. рублей на четыре месяца. Каждый месяц начисляют 7%, затем платят. Остаток после платежа каждый раз убывает на одну и ту же сумму до нуля.',answer:0,why:'Ежемесячное уменьшение основного долга равно 880 / 4 = 220 тыс. рублей. Первые два платежа равны 220 + 0,07 · 880 и 220 + 0,07 · 660.'}
  ]
 },
 17:{
  argumentCheck:{
   "anchor": "p2-18-cevians-3",
   "providerId": "chatcmpl-6cea03874c3bb8b771e145a5",
   "statement": "В задаче о площадях дано BD : DC = 1 : 4, причём D лежит на отрезке BC. Что изменится, если разрешить D лежать на всей прямой BC? Положим B = 0, C = 3 на числовой оси.",
   "records": [
    "Вне отрезка точка D с таким отношением может лежать правее C.",
    "Вне отрезка точка D с таким отношением может лежать левее B."
   ],
   "correct": 1,
   "probe": "Укажите координату подходящей точки D вне отрезка [0; 3].",
   "expected": "-1",
   "hint": "Отношение 1 : 4 требует, чтобы D была ближе к B. Прикиньте расстояния до B и C с обеих сторон отрезка.",
   "explanation": "Для D = −1 получаем BD = 1 и DC = 4. Справа от C всегда BD = BC + CD > CD, поэтому отношение 1 : 4 там невозможно. В исходной задаче D лежит внутри отрезка. На выбранной оси это D = 3/5."
  },
  question:'Как связать отношение площадей с отношением указанных оснований?',
  choices:['Взять квадрат отношения','Взять само отношение'],
  cases:[
   {id:'p2-18-similarity-1',text:'D на стороне AB, E на AC, DE ∥ BC. При AD = 3 и DB = 5 сравните площади ADE и ABC по основаниям AD и AB.',answer:0,why:'Треугольники подобны по двум углам. И основания, и соответствующие высоты относятся как 3/8, поэтому отношение площадей равно (3/8)² = 9/64.'},
   {id:'p2-18-cevians-3',text:'D на стороне BC, BD : DC = 1 : 4. Сравните площади ABD и ABC по основаниям BD и BC.',answer:1,why:'Высота из A к прямой BC общая. Площади относятся как BD/BC = 1/5. При площади ABC, равной 90, площадь ABD равна 18.'}
  ]
 },
 18:{
  argumentCheck:{
   "anchor": "param-positive-roots-5",
   "providerId": "chatcmpl-213fc4db8262473c4cb9785f",
   "statement": "Уравнение x² − 2ax + a + 30 = 0 проверяют при a = 7. Оба ученика нашли два положительных корня, но записали разные числа.",
   "records": [
    "Корни равны 7 − 2√3 и 7 + 2√3.",
    "Корни равны 6 и 8."
   ],
   "correct": 0,
   "probe": "Подставьте x = 6 в левую часть при a = 7. Какое число получится?",
   "expected": "-11",
   "hint": "Сначала подставьте a в оба места уравнения. Затем проверьте числом один из предложенных корней.",
   "explanation": "При a = 7 получается x² − 14x + 37 = 0. При x = 6 левая часть равна 36 − 84 + 37 = −11. Если выделить квадрат, получится (x − 7)² = 12. Отсюда x = 7 ± 2√3."
  },
  question:'Как поступить со значением, при котором исчезает множитель?',
  choices:['Исключить по знаменателю','Подставить в исходное уравнение'],
  cases:[
   {id:'param-linear-2',text:'Для уравнения (a − 3)x = a² − 9 ищем ровно одно положительное решение. Что делать с a = 3?',answer:1,why:'Подстановка a = 3 даёт 0 · x = 0. Подходят все положительные x, поэтому ровно одного решения здесь нет.'},
   {id:'param-hole-2',text:'Для уравнения (x² − 9)/(x − 3) = a ищем ровно одно положительное решение. Что делать с x = 3?',answer:0,why:'Исходная дробь при x = 3 не определена. После сокращения x + 3 = a, поэтому уровень a = 6 лишается единственного кандидата x = 3.'}
  ]
 },
 19:{
  argumentCheck:{
   "anchor": "numbers-counterexample-5",
   "providerId": "chatcmpl-3b361a4c1a5aaa6db533cad7",
   "statement": "Для гипотезы «n² + n + 13 всегда простое» ищут контрпример. Ученики спорят, делится ли значение при n = 13 на 13.",
   "records": [
    "Оно составное, но на 13 не делится. Один из его делителей равен 3.",
    "Оно составное и делится на 13. Множитель 13 можно вынести за скобки."
   ],
   "correct": 1,
   "probe": "Вычислите 13² + 13 + 13 и запишите результат.",
   "expected": "195",
   "hint": "Сложите два последних слагаемых. Можно также записать 13² как 13 · 13 и вынести общий множитель.",
   "explanation": "13² + 13 + 13 = 169 + 26 = 195 = 13 · 15. Число действительно делится и на 3, и на 13. Это контрпример к простоте. Для отдельного требования минимальности в исходной задаче n(n + 1) делится на простое 13 впервые при n = 12."
  },
  question:'Достигается ли равенство x = y в оценке 4xy ≤ (x + y)²?',
  choices:['Да, числа могут совпасть','Нет, берём соседние целые'],
  cases:[
   {id:'numbers-extremum-1',text:'Два положительных целых числа имеют сумму 15. Ищем наибольшее произведение.',answer:1,why:'У равных целых чисел сумма чётна. При сумме 15 наименьшая разность равна 1, поэтому максимум дают 7 и 8. Их произведение равно 56.'},
   {id:'numbers-extremum-2',text:'Два положительных целых числа имеют сумму 18. Ищем наибольшее произведение.',answer:0,why:'18 делится на 2. Пара 9 и 9 достигает верхней границы 18²/4 = 81.'}
  ]
 }
};
  function judgeArgument(item,choice,evidence,checker=root.ProfileCheck){
    if(!item||(choice!==0&&choice!==1)||typeof evidence!=='string'||evidence.length>120||
      !Number.isFinite(checker.number(evidence)))return null;
    return choice===item.correct&&checker.check(item.expected,evidence,null,{strictNumeric:true});
  }
  const api={methodComparisons,judgeArgument,labs,evaluate,scene,createStore,mount,trapezoidProjectionPart,trapezoidProjectionRepair,markTriangleAltitude,altitudeIdea,projectionIdea,shadeAltitudeTriangles,highlightProjection,signProbe,logDomainPoints,logDomainChoiceLabels,logDomainCheck};root.ProfilePartTwoLabs=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
