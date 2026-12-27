/* Interactive geometry. Native generators and progress, with strict input for the two-length task. */
(function(global){
'use strict';
const doc=global.document;
if(!doc)return;
const page=Number(doc.body.dataset.ogeGeometry);
if(![15,16,17,18].includes(page)||new URLSearchParams(doc.location.search).has('selftest'))return;
const q=(s,r=doc)=>r.querySelector(s),all=(s,r=doc)=>Array.from(r.querySelectorAll(s));
const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const fmt=n=>Number(n.toFixed(2)).toLocaleString('ru-RU');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const memories=new Map();

// Карточки выбора типа задания должны работать и без мыши.
function prepareTypeCards(){
 for(const card of doc.querySelectorAll('#main .rzcard,#main .tcard')){
  if(card.hasAttribute('tabindex'))continue;
  card.setAttribute('role','button');card.tabIndex=0;
  card.addEventListener('keydown',event=>{
   if(event.target!==card||event.defaultPrevented||!['Enter',' '].includes(event.key))return;
   event.preventDefault();if(!event.repeat)card.click();
  });
 }
}

// После зачёта показываем именно отправленное число, включая неверные ответы.
// У №17 остаётся ещё одна попытка, пока «Ответить» доступна.
function refreshControls(){
 prepareTypeCards();
 const [answer,check,next]=({16:['#qAns','#qCheck','#qNext'],17:['#ans','#chk','#nxt'],18:['#qIn','#qOk','#qNext']})[page];
 const field=q(answer),submit=q(check),proceed=q(next);
 if(!field||!submit)return;
 if(page===18&&proceed&&!submit.disabled)submit.disabled=true;
 if(submit.disabled&&proceed&&!field.disabled)field.disabled=true;
}
if(page===16&&!global.OgeGeometryBoardMode){

// Пробел между цифрами не должен превращать два числа в один ответ.
function checkNumberFormat(event){
 const action=event.target.closest?.('#qCheck,#check');
 if(event.type==='click'&&!action)return;
 if(event.type==='keydown'&&(event.key!=='Enter'||!event.target.matches('#qAns,#ans')))return;
 const field=doc.querySelector((action||event.target).id.startsWith('q')?'#qAns':'#ans');
 if(!field||field.disabled||!/\d\s+\d/.test(field.value))return;
 event.preventDefault();event.stopImmediatePropagation();
 field.setCustomValidity('Запишите одно число без пробелов между цифрами.');
 field.reportValidity();field.setCustomValidity('');
}
doc.addEventListener('click',checkNumberFormat,true);
doc.addEventListener('keydown',checkNumberFormat,true);

}
if(page!==15&&!global.OgeGeometryBoardMode&&q('#main')){
 refreshControls();
 new MutationObserver(refreshControls).observe(q('#main'),{subtree:true,childList:true,attributes:true,attributeFilter:['disabled']});
}

// One archive task asks for two whole lengths written back to back. Treat
// them as a string, never as a decimal, a fraction, or digits stripped of signs.
// This file runs before the board registers its check and replay handlers.
function isLengthPair(task){
 return task?.key==='rhombHeightSegments'&&task.ansFmt==='concat';
}
if(page===17&&typeof global.isRight==='function'){
 const nativeCheck=global.isRight;
 global.isRight=function(task,raw){
  // Recreate an already recorded v1 verdict under the rule it was given.
  if(!isLengthPair(task)||global.OgeGeometryBoard?.isApplyingState?.())return nativeCheck.apply(this,arguments);
  return String(raw??'').trim()===String(task.ans);
 };
 const checkFormat=event=>{
  if(typeof CUR==='undefined'||!isLengthPair(CUR)||global.OgeGeometryBoard?.isApplyingState?.())return;
  const answer=q('#tzone #ans'),check=q('#tzone #chk');
  if(!answer||!check||check.disabled||answer.disabled)return;
  if(event.type==='keydown'?(event.key!=='Enter'||event.target!==answer):event.target.closest?.('button')!==check)return;
  if(/^\d+$/.test(answer.value.trim()))return;
  // Intercept both Enter and the button before the trainer, board or managed
  // homework can count a formatting mistake as a mathematical attempt.
  event.preventDefault();
  event.stopImmediatePropagation();
  const feedback=q('#tzone #fb');
  if(feedback){
   feedback.className='msg warn';
   feedback.textContent='Запиши две длины подряд без пробелов, запятых и других знаков. Например, для 12 и 15 получится 1215.';
  }
  answer.focus();
 };
 doc.addEventListener('click',checkFormat,true);
 doc.addEventListener('keydown',checkFormat,true);
}
function details(label){const d=el('details',null,'ocg-details');d.append(el('summary',label));return d;}
function button(text,action){const b=el('button',text,'ocg-button');b.type='button';b.addEventListener('click',action);return b;}
function range(host,key,label,min,max,value,step=1){const wrap=el('label',null,'ocg-control'),caption=el('span',label),out=el('output',fmt(value)),input=el('input');input.type='range';Object.assign(input,{min,max,value,step});input.dataset.geometryControl=key;input.setAttribute('aria-label',label);wrap.append(caption,out,input);host.append(wrap);input.addEventListener('input',()=>out.textContent=fmt(+input.value));return input;}
function point(x,y,label,dx=10,dy=-8){return `<circle cx="${x}" cy="${y}" r="4" fill="#233c30"/><text x="${x+dx}" y="${y+dy}">${esc(label)}</text>`;}
function line(x1,y1,x2,y2,cls=''){return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;}
function label(x,y,text,anchor='middle'){return `<text x="${x}" y="${y}" text-anchor="${anchor}">${esc(text)}</text>`;}
function poly(points,cls='ocg-shape'){return `<polygon points="${points.map(p=>p.join(',')).join(' ')}" class="${cls}"/>`;}
function rad(deg){return deg*Math.PI/180;}
function circ(cx,cy,r,a){return[cx+r*Math.cos(rad(a)),cy-r*Math.sin(rad(a))];}
const figureFrames=new Map();
const figureObserver=global.ResizeObserver?new global.ResizeObserver(()=>figureFrames.forEach(update=>update())):null;
function figureNavigation(wrap,title){
 for(const [old] of figureFrames)if(!old.isConnected){figureObserver?.unobserve(old);figureFrames.delete(old);}
 wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',title+'; рисунок можно прокручивать');
 const nav=el('div',null,'ocg-figure-nav');nav.append(el('p','Если рисунок не помещается, прокрути его пальцем или кнопками. Стрелки клавиатуры тоже работают.','ocg-scroll-note'));
 const left=button('← Влево',()=>{wrap.scrollLeft-=Math.max(160,wrap.clientWidth*.8);}),right=button('Вправо →',()=>{wrap.scrollLeft+=Math.max(160,wrap.clientWidth*.8);});
 left.dataset.geometryPan='left';right.dataset.geometryPan='right';nav.append(left,right);wrap.before(nav);
 const update=()=>{const max=wrap.scrollWidth-wrap.clientWidth,overflow=wrap.clientWidth>0&&max>2;nav.hidden=!overflow;left.disabled=!overflow||wrap.scrollLeft<=1;right.disabled=!overflow||wrap.scrollLeft>=max-1;wrap.tabIndex=overflow?0:-1;wrap.setAttribute('aria-label',title+(overflow?'; рисунок можно прокручивать':''));};
 figureFrames.set(wrap,update);figureObserver?.observe(wrap);wrap.addEventListener('scroll',update,{passive:true});
 left.addEventListener('click',update);right.addEventListener('click',update);update();
 return nav;
}
global.addEventListener('resize',()=>figureFrames.forEach(update=>update()));
doc.addEventListener('toggle',()=>global.requestAnimationFrame(()=>figureFrames.forEach(update=>update())),true);
function frame(host,title){const wrap=el('div',null,'ocg-figure-scroll');const figure=el('div',null,'ocg-figure');wrap.append(figure);host.append(wrap);if(host.dataset.geometryDiscovery)figureNavigation(wrap,title);return svg=>{figure.innerHTML=`<svg viewBox="0 0 440 290" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${svg}</svg>`;};}
function controls(host){const box=el('div',null,'ocg-controls');host.append(box);return box;}
function watch(inputs,run){inputs.forEach(i=>i.addEventListener('input',run));run();}
// Only use this mark at a proven right angle. The two rays define its
// orientation even when a radius, chord or side rotates. Never mark a point.
function right(P,A,B,size=11){
 const unit=Q=>{const x=Q[0]-P[0],y=Q[1]-P[1],d=Math.hypot(x,y);return d?[x/d,y/d,d]:null;};
 const u=unit(A),v=unit(B);
 if(!u||!v||Math.abs(u[0]*v[0]+u[1]*v[1])>1e-8)return '';
 const k=Math.min(size,u[2]*.4,v[2]*.4),at=(a,b)=>P.map((x,i)=>x+k*(a*u[i]+b*v[i])).join(',');
 return '<polyline class="ocg-right" points="'+at(1,0)+' '+at(1,1)+' '+at(0,1)+'" fill="none" stroke="#203c2d" stroke-width="2" stroke-linejoin="round"/>';
}
function corners(points){
 return points.map((P,i)=>right(P,points[(i+points.length-1)%points.length],points[(i+1)%points.length])).join('');
}
function circle(x,y,r){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="ocg-circle"/>';}
function grid(){
 let lines='';
 for(let x=35;x<=395;x+=30)lines+=line(x,25,x,265,'ocg-grid');
 for(let y=25;y<=265;y+=30)lines+=line(35,y,395,y,'ocg-grid');
 return lines;
}
function names(points,letters,offsets){
 return points.map((p,i)=>point(...p,letters[i],...offsets[i])).join('');
}
function fourNames(points){
 return names(points,'ABCD',[[-22,22],[-22,-8],[10,-8],[10,22]]);
}
function arcLabels(x,y,degrees,r=110){
 return label(...circ(x,y,r,180-degrees/2),degrees+'°')+label(...circ(x,y,r,(180-degrees)/2),(180-degrees)+'°');
}
const captions={
 adjacent:'Меняй внутренний угол. Что происходит с соседним внешним углом?',
 tangentChord:'Меняй дугу AB. Сравни её с углом между хордой и верхним лучом касательной в A.',
 cyclic:'Двигай вершину D по окружности. Сравни противоположные углы A и C.',
 sine:'Меняй радиус и угол. Сравни длину хорды AB с синусом вписанного угла C.',
 isosceles:'Меняй угол при основании. Сравни два угла при основании и угол при вершине.',
 trapezoidAngles:'Меняй нижний угол равнобедренной трапеции. Сравни углы при каждом основании.',
 circleAngle:'Передвигай C по дуге AB. Сравни центральный и вписанный углы, которые опираются на дугу AB без точки C.',
 tangent:'Отодвигай точку P от окружности. Что происходит с углами между радиусами и касательными?',
 chord:'Отодвигай хорду от центра. Сравни расстояние OM и длину хорды AB.',
 incircle:'Измени радиус. Как меняется высота описанной трапеции?',
 squareIncircle:'Сравни диаметр вписанной окружности со стороной квадрата. Что можно узнать о диагонали и площади?',
 trapezoidMidSegments:'Меняй основания трапеции. Проведи диагональ и сравни два отрезка средней линии с основаниями.',
 regular:'Выбери число сторон. Сравни радиус описанной окружности с расстоянием от центра до стороны.',
 power:'Передвигай точку P внутри окружности. Сравни произведения отрезков двух хорд.',
 area:'Меняй наклон, сохраняя основание и высоту. Изменится ли площадь?',
 square:'Меняй сторону квадрата. Сравни сторону, периметр и площадь: как пройти от периметра к площади?',
 rhombArea:'Меняй диагонали ромба. Дострой прямоугольник и сравни площади: какую его часть занимает ромб?',
 rhombHeight:'Меняй сторону и угол ромба. Сравни сторону с высотой; затем найди площадь по основанию и высоте.',
 diagonal:'Меняй фигуру. Следи за длинами диагоналей и точкой их пересечения.',
 angles:'Меняй угол. Сравни соседние и противоположные углы.',
 gridLength:'Меняй горизонтальный и вертикальный шаги. Как найти прямое расстояние между концами?',
 gridArea:'Сначала выбери основание и высоту. Нажми «Достроить прямоугольник» и сравни площади.',
 midline:'Меняй размеры. Нажми «Показать среднюю линию»: какие стороны она соединяет?',
 ratio:'Меняй коэффициент подобия. Сравни, во сколько раз меняются длины и площади.',
 radii:'Меняй угол при основании MN. Что происходит с центральным углом MON?',
 twoDiam:'Поверни один из диаметров. Сравни углы при основаниях AB и CD.',
 diameterPair:'Измени угол AOD. Сначала найди центральный угол над дугой AB, затем вписанный.',
 diameter:'Двигай точку C по полуокружности. Какой угол остаётся прямым? Как связаны стороны и радиус?',
 sameArc:'Передвигай точку N. Какие два вписанных угла опираются на одну дугу NB?',
 rectCircle:'Меняй стороны прямоугольника. Как связаны диагональ и диаметр описанной окружности?',
 cyclicTrap:'Меняй угол A. Сравни углы A и C, пока все вершины остаются на окружности и AD ∥ BC.',
 midSquare:'Двигай вершины квадрата. Какие два катета связывают радиус с его стороной?',
 triangleIncircle:'Раздели треугольник на три треугольника с общей вершиной O. Что у них служит высотой?',
 tangentSides:'Меняй размер трапеции. Сравни суммы двух пар противоположных сторон.',
 rhombIncircle:'Меняй полудиагонали. Найди радиус как высоту прямоугольного треугольника.',
 secant:'Отодвигай A от окружности. Как меняются квадрат касательной и произведение отрезков секущей?',
 rightTrap:'Измени острый угол прямоугольной трапеции. Какие два угла дополняют друг друга до 180°?',
 trapDiagonal:'Меняй высоту. Сравни углы, которые образует диагональ с двумя основаниями.',
 trapRatio:'Меняй основания. Как точка O делит диагональ AC?',
 trapProjection:'Опусти две высоты. Как восстановить меньшее основание по частям большего?',
 trapLeg45:'Меняй высоту при угле 45° у основания. Какая часть основания равна высоте?',
 trapDiag45:'Измени основания. Какую часть большого основания отсекает высота, если диагональ наклонена под 45°?',
 trapBisector:'Меняй угол при основании. Сравни две части угла A и найди угол ACD.',
 parDiagonal:'Сдвинь верхнее основание параллелограмма. Что делится пополам? Равны ли сами диагонали?',
 parPart:'E — середина AB. Сравни площади треугольника CBE и параллелограмма.',
 parBisector:'Поворачивай сторону AB. Где на прямой BC видна половина угла A?',
 parSplit:'Меняй наклон стороны. Какие углы при A вместе дают полный угол BAD?',
 rhombAngles:'Меняй острый угол ромба. Как диагонали делят углы при вершинах?',
 rhombSegments:'Опусти высоту BH на AD. Как угол A влияет на длины AH и HD?',
 gridCells:'Сосчитай целые клетки двумя способами. Где провести разрез, чтобы получить два прямоугольника?',
 gridCircles:'Сравни радиусы двух кругов по клеткам. Во сколько раз отличаются их площади?',
 gridSimilar:'Проведи AB параллельно основанию. Какую долю полной высоты занимает малый треугольник?',
 gridParts:'Сдвигай M вдоль AC. Сравни длины MC и AM в клетках.',
 gridTangent:'Измени шаги по клеткам. Какой катет лежит напротив угла AOB?',
 right45:'Меняй гипотенузу. Какие два равных отрезка получились после проведения высоты?',
 equilateral:'Меняй размер равностороннего треугольника. Сравни радиусы вписанной и описанной окружностей.',
 squareAround:'Меняй сторону квадрата. Как связаны диагональ и радиус описанной окружности?',
 trapBD:'Проведи BD. Из каких частей складывается угол при D?',
 gridMid:'Найди середину BC. Как изменяется расстояние от A до середины?',
 gridLegs:'Сравни катеты по клеткам, не включая в счёт гипотенузу.',
 tangentAngle:'Меняй угол между касательными из C. Какой угол получается при центре и как найти угол ABO?'
};
// Some old controls have the same meaning for a more precise drawing.
// Keep the original serialized kind, names, ranges, initial values and buttons.
const boardDrawings=new Set(['Spr','rhombR','cyclTrap','tanQuad','tanTrap','secTan','rhombAngle','rhombSideSmallDiag','trapRect','trapDiagFindC','trapDiagBS','trapDiagSmallBase','trapBDA','trapBisector','circRatio','tanA','areaFig','midBC','leg']);
function model(host,wire,shape,boardKey){
 const requested=boardKey&&bySubtype[page]?.[boardKey]?.[0];
 const kind=boardDrawings.has(boardKey)?requested:wire;
 host.dataset.geometryModel=wire;host.append(el('p',captions[kind],'ocg-instruction'),el('p','Это отдельная учебная модель. Её числа не являются ответом к твоей задаче.','ocg-note'));
 if(requested&&requested!==kind){
  host.append(el('p','На доске эта модель показывает отдельное свойство. Сверяй условия с основным чертежом. Первое действие для своей задачи смотри в начале подсказки.','ocg-note'));
 }
 const ctl=controls(host),draw=frame(host,captions[kind]),out=el('output',null,'ocg-reading');out.setAttribute('aria-live','polite');host.append(out);
 if(kind==='adjacent'){
  const angle=range(ctl,'angle','Внутренний угол, °',25,160,110);
  watch([angle],()=>{const a=+angle.value,C=[220,220],B=circ(220,220,160,180-a);draw(poly([[40,220],B,C])+line(220,220,410,220,'ocg-dashed')+point(40,220,'A',-12,24)+point(...B,'B')+point(...C,'C',0,24)+arcLabels(...C,a)+(a===90?right(C,B,[40,220]):''));out.textContent=`Внутренний ${a}° и внешний ${180-a}° вместе дают 180°. Они смежные: одна сторона общая, две другие — противоположные лучи.`;});
 }else if(kind==='circleAngle'){
  const angle=range(ctl,'central','Центральный угол AOB, °',40,180,80,2),position=range(ctl,'vertex','Положение точки C на другой дуге, °',220,340,255,5);
  watch([angle,position],()=>{const a=+angle.value,A=circ(220,145,105,20),B=circ(220,145,105,20+a),C=circ(220,145,105,+position.value);draw(`<circle cx="220" cy="145" r="105" class="ocg-circle"/>`+line(...A,...B,'ocg-dashed')+line(220,145,...A)+line(220,145,...B)+line(...C,...A,'ocg-blue')+line(...C,...B,'ocg-blue')+(a===180?right(C,A,B):'')+point(...A,'A')+point(...B,'B')+point(...C,'C',8,22)+point(220,145,'O',-24,6));out.textContent=`Центральный угол: ${a}°. Вписанный угол ACB: ${a/2}°. ${a===180?'AB — диаметр. Обе дуги — полуокружности.':'При движении C по этой дуге вписанный угол не меняется.'}`;});
 }else if(kind==='tangentChord'){
  const angle=range(ctl,'arc','Дуга AB, °',40,160,100,5);
  watch([angle],()=>{const a=+angle.value,A=[325,145],B=circ(220,145,105,a);draw(`<circle cx="220" cy="145" r="105" class="ocg-circle"/>`+line(325,25,325,260,'ocg-dashed')+line(...A,...B,'ocg-blue')+line(220,145,...A)+right(A,[220,145],[325,260])+point(...A,'A',10,20)+point(...B,'B',a<65?7:-20,-8)+point(220,145,'O',-20,20)+label(355,21,'касательная'));out.textContent=`Угол между хордой AB и верхним лучом касательной равен ${a/2}° — половине дуги AB (${a}°). Радиус OA перпендикулярен касательной.`;});
 }else if(kind==='cyclicTrap'){
  const angle=wire==='cyclic'?range(ctl,'vertex','Положение вершин на окружности',220,320,270,5):range(ctl,'angle','Угол A, °',62,87,75);
  watch([angle],()=>{
   // Two horizontal chords. The intercepted arc gives
   // angle A = (180 + alpha - beta)/2 and BC is strictly shorter than AD.
   const a=wire==='cyclic'?65+(angle.value-220)/5:+angle.value,alpha=18,beta=alpha+2*(90-a);
   const pts=[180+alpha,180-beta,beta,360-alpha].map(t=>circ(220,145,105,t));
   draw(circle(220,145,105)+poly(pts)+fourNames(pts));
   out.textContent='AD ∥ BC. Вписанная трапеция равнобедренная, поэтому ∠A = ∠D = '+a+'°. Углы A и C противоположные, их сумма равна 180°. Получаем ∠C = ∠B = '+(180-a)+'°.';
  });
 }else if(kind==='cyclic'){
  const angle=range(ctl,'vertex','Положение вершины D, °',220,320,270,5);
  watch([angle],()=>{const D=+angle.value,pts=[0,60,180,D].map(a=>circ(220,145,105,a));draw(`<circle cx="220" cy="145" r="105" class="ocg-circle"/>`+poly(pts)+right(pts[1],pts[0],pts[2])+right(pts[3],pts[0],pts[2])+pts.map((p,i)=>point(...p,'ABCD'[i],i===3&&D<270?-24:8,i===3?22:-8)).join(''));out.textContent=`Угол A = ${(D-60)/2}°; угол C = ${(420-D)/2}°. AC — диаметр, поэтому углы B и D прямые. Сумма противоположных углов равна 180°: они опираются на две дуги, которые вместе составляют окружность.`;});
 }else if(kind==='sine'){
  const angle=range(ctl,'angle','Вписанный угол C, °',20,75,40,5),radius=range(ctl,'radius','Радиус описанной окружности R',2,5,4);
  watch([angle,radius],()=>{const A=+angle.value,R=+radius.value,r=R*22,pts=[250,20,20+2*A].map(a=>circ(220,145,r,a)),side=2*R*Math.sin(rad(A));draw(`<circle cx="220" cy="145" r="${r}" class="ocg-circle"/>`+poly(pts)+pts.map((p,i)=>point(...p,'CAB'[i],8,i===0?22:-8)).join('')+point(220,145,'O'));out.textContent=`R = ${R}, ∠C = ${A}°. AB ≈ ${fmt(side)}; sin C ≈ ${fmt(Math.sin(rad(A)))}. Отношение AB : sin C = 2R = ${2*R}. Угол C лежит напротив стороны AB.`;});
 }else if(kind==='isosceles'){
  const angle=range(ctl,'angle','Угол при основании, °',30,65,50,5);
  watch([angle],()=>{const A=+angle.value,h=90*Math.tan(rad(A)),bottom=260,top=bottom-h;draw(poly([[130,bottom],[310,bottom],[220,top]])+point(130,bottom,'A',-24,15)+point(310,bottom,'B',10,15)+point(220,top,'C',10,-8)+label(162,bottom-14,`${A}°`)+label(278,bottom-14,`${A}°`));out.textContent=`CA = CB, поэтому углы A и B равны ${A}°. Угол C = 180° − 2 · ${A}° = ${180-2*A}°.`;});
 }else if(kind==='trapezoidAngles'){
  const angle=range(ctl,'angle','Нижний угол равнобедренной трапеции, °',45,80,60,5);
  watch([angle],()=>{const A=+angle.value,shift=90/Math.tan(rad(A));draw(poly([[55,230],[385,230],[385-shift,140],[55+shift,140]])+label(104,221,`${A}°`)+label(336,221,`${A}°`)+label(55+shift,125,`${180-A}°`)+label(385-shift,125,`${180-A}°`));out.textContent=`Боковые стороны равны. Углы при нижнем основании: ${A}° и ${A}°. При верхнем: ${180-A}° и ${180-A}°. Углы при одной боковой стороне дают 180°.`;});
 }else if(kind==='tangent'){
  const distance=range(ctl,'distance','Расстояние OP при радиусе 5',6,12,9);
  watch([distance],()=>{const d=+distance.value,r=70,px=125+14*d,tx=125+r*5/d,ty=160-r*Math.sqrt(1-25/d/d);draw(`<circle cx="125" cy="160" r="70" class="ocg-circle"/>`+line(125,160,px,160,'ocg-dashed')+line(125,160,tx,ty)+line(tx,ty,px,160,'ocg-blue')+point(125,160,'O',-22,7)+point(tx,ty,'T',-8,-12)+line(125,160,tx,320-ty)+line(tx,320-ty,px,160,'ocg-blue')+point(tx,320-ty,'U',-8,24)+right([tx,ty],[125,160],[px,160])+right([tx,320-ty],[125,160],[px,160])+point(px,160,'P',6,25)+label(220,280,'OT ⟂ PT; OU ⟂ PU'));out.textContent=`OT = 5; OP = ${d}; PT = √(${d}² − 5²) ≈ ${fmt(Math.sqrt(d*d-25))}. PT = PU: отрезки касательных из P равны. Радиус в точку касания перпендикулярен касательной.`;});
 }else if(kind==='chord'){
  const distance=range(ctl,'distance','Расстояние от центра до хорды (радиус 5)',0,4.5,3,.5);
  watch([distance],()=>{
   const d=+distance.value,y=145-20*d,half=20*Math.sqrt(25-d*d),A=[220-half,y],B=[220+half,y],O=[220,145],M=[220,y];
   draw(circle(...O,100)+line(...A,...B,'ocg-blue')+(d?line(...O,...M,'ocg-dashed')+line(...O,...B)+right(M,O,B)+point(...O,'O',-23,22)+point(...M,'M',-7,-9):point(...O,'O = M',-28,27))+
    point(...A,'A',-20,-8)+point(...B,'B')+label(220,275,'AM = MB'));
   out.textContent=d?'OM = '+fmt(d)+'. Половина хорды MB = √(5² − '+fmt(d)+'²). AB ≈ '+fmt(2*Math.sqrt(25-d*d))+'. Перпендикуляр из центра делит хорду пополам.':
    'O и M совпадают. Хорда проходит через центр и становится диаметром. AB = 2 · 5 = 10.';
  });
 }else if(kind==='radii'||kind==='twoDiam'){
  const angle=range(ctl,'baseAngle','Угол при основании, °',15,70,35);
  watch([angle],()=>{
   const a=+angle.value,O=[220,145],A=circ(...O,103,180-a),B=circ(...O,103,a);
   if(kind==='radii'){
    draw(circle(...O,103)+poly([A,O,B])+names([A,B,O],'MNO',[[-24,-8],[10,-8],[-7,26]]));
    out.textContent='OM = ON. Два угла при основании MN равны по '+a+'°. Поэтому ∠MON = 180° − 2 · '+a+'° = '+(180-2*a)+'°.';
   }else{
    const C=circ(...O,103,180+a),D=circ(...O,103,360-a);
    draw(circle(...O,103)+poly([A,O,B])+poly([C,O,D])+names([A,B,C,D,O],'ABCDO',[[-24,-8],[10,-8],[-22,22],[10,22],[12,6]]));
    out.textContent='∠AOB = ∠COD = '+(180-2*a)+'° как вертикальные. В каждом треугольнике две стороны — радиусы. Углы при каждом из оснований AB и CD равны по '+a+'°.';
   }
  });
 }else if(kind==='diameterPair'){
  const angle=range(ctl,'angle','Угол AOD, °',35,145,110,5);
  watch([angle],()=>{
   const a=+angle.value,O=[220,145],A=[325,145],C=[115,145],D=circ(...O,105,360-a),B=circ(...O,105,180-a);
   draw(circle(...O,105)+line(...A,...C)+line(...B,...D)+line(...C,...B,'ocg-blue')+names([A,B,C,D,O],'ABCDO',[[10,6],[6,-8],[-24,6],[4,24],[-24,23]]));
   out.textContent='OB и OD — противоположные лучи. ∠AOB = 180° − '+a+'° = '+(180-a)+'°. Вписанный угол ACB опирается на ту же дугу AB и равен '+fmt((180-a)/2)+'°.';
  });
 }else if(kind==='diameter'||kind==='sameArc'){
  const angle=range(ctl,'vertex','Положение вершины на полуокружности, °',30,150,60,5);
  watch([angle],()=>{
   const a=+angle.value,A=[115,145],B=[325,145],O=[220,145],C=circ(...O,105,a),M=[220,250],same=kind==='sameArc';
   draw(circle(...O,105)+poly([A,B,C])+right(C,A,B)+(same?line(...M,...C,'ocg-blue')+line(...B,...M,'ocg-blue')+point(...M,'M',-8,25):'')+
    names([A,B,C,O],same?'ABNO':'ABCO',[[-24,5],[10,5],[-7,-8],[8,25]]));
   out.textContent=same?'∠ANB = 90° по диаметру AB. ∠NBA = '+(90-a/2)+'°, поэтому ∠NAB = '+fmt(a/2)+'°. Углы NAB и NMB опираются на одну дугу NB и равны.':
    'AB — диаметр, ∠ACB = 90°. При этом ∠CAB = '+fmt(a/2)+'°, ∠ABC = '+fmt(90-a/2)+'°. AB = 2R, поэтому AC² + BC² = (2R)².';
  });
 }else if(kind==='rectCircle'||kind==='midSquare'){
  const side=range(ctl,'side','Сторона AD',3,7,5),height=kind==='rectCircle'?range(ctl,'height','Сторона AB',2,6,3):null;
  watch(height?[side,height]:[side],()=>{
   const a=+side.value,b=height?+height.value:a,w=a*(height?12:8),h=b*(height?12:8),cx=height?220:195,cy=145;
   const A=[cx-w,cy+h],B=[cx-w,cy-h],C=[cx+w,cy-h],D=[cx+w,cy+h],pts=[A,B,C,D];
   const O=[cx+(height?0:w),cy],R=Math.hypot(O[0]-A[0],h);
   draw(circle(...O,R)+poly(pts)+corners(pts)+line(...A,...(height?C:O),'ocg-blue')+fourNames(pts)+point(...O,'O',height?-23:10,height?5:0));
   out.textContent=height?'Диагональ AC — диаметр. Если ∠CAD = α, то CD = AC · sin α. При AD = '+a+' и CD = '+b+' получаем AC = √'+(a*a+b*b)+', S = '+a+' · '+b+' = '+a*b+'.':
    'OD = AD : 2 = '+fmt(a/2)+'. По теореме Пифагора OA² = AD² + OD² = 5AD² : 4 = '+fmt(1.25*a*a)+'. Площадь квадрата равна AD² = '+a*a+'.';
  });
 }else if(kind==='triangleIncircle'){
  // A 3–4–5 triangle has inradius 1. The projection of the incenter
  // onto its hypotenuse is (1.6, 1.8) in coordinates with origin A.
  const radius=range(ctl,'radius','Радиус вписанной окружности r',2,wire==='incircle'?5:4,3,.5);
  watch([radius],()=>{
   const r=+radius.value,k=wire==='incircle'?14*r+6:19*r,X=220-2*k,Y=145+1.5*k;
   const pos=(x,y)=>[X+k*x,Y-k*y],A=pos(0,0),B=pos(0,3),C=pos(4,0),O=pos(1,1);
   const feet=[pos(0,1),pos(1.6,1.8),pos(1,0)];
   draw(poly([A,B,C])+circle(...O,k)+right(A,B,C)+[A,B,C].map((P,i)=>
    line(...P,...O,'ocg-dashed')+line(...O,...feet[i],'ocg-blue')+right(feet[i],O,P,8)).join('')+
    names([A,B,C,O],'ABCO',[[-22,24],[-20,-8],[12,22],[12,29]]));
   out.textContent='AB = '+3*r+', BC = '+5*r+', CA = '+4*r+'. Каждая синяя высота равна радиусу '+fmt(r)+'. Сложи площади AOB, BOC и COA. Получится S = (AB + BC + CA) · r : 2 = '+fmt(6*r*r)+'. Полупериметр p = '+fmt(6*r)+'.';
  });
 }else if(kind==='incircle'||kind==='tangentSides'){
  // Half-bases 3r/2 and 2r/3 give four tangencies, not just two.
  const radius=wire==='tangent'?range(ctl,'distance','Расстояние между основаниями',6,12,9):range(ctl,'radius','Радиус вписанной окружности r',2,5,3,.5);
  watch([radius],()=>{
   const r=wire==='tangent'?radius.value/2:+radius.value,R=(wire==='tangent'?17:20)*r,O=[220,145],top=[220,145-R],bottom=[220,145+R];
   const A=[220-1.5*R,bottom[1]],B=[220-2*R/3,top[1]],C=[220+2*R/3,top[1]],D=[220+1.5*R,bottom[1]];
   draw(poly([A,B,C,D])+circle(...O,R)+line(...top,...bottom,'ocg-blue')+right(top,O,C)+right(bottom,O,D)+fourNames([A,B,C,D])+point(...O,'O',10,6)+label(202,145-R/2+4,'r')+label(202,145+R/2+6,'r'));
   out.textContent=kind==='incircle'?'Радиусы к основаниям перпендикулярны им и лежат на одной прямой. Высота h = 2r = '+fmt(2*r)+'. Это верно и для описанной трапеции с разными боковыми сторонами.':
    'От каждой вершины до двух соседних точек касания отрезки равны. Поэтому AB + CD = BC + AD ≈ '+fmt(13*r/3)+'. В любом описанном четырёхугольнике каждая сумма содержит по одному такому отрезку от каждой вершины.';
  });
 }else if(kind==='rhombIncircle'){
  const a=wire==='incircle'?range(ctl,'radius','Радиус вписанной окружности',2,5,3,.5):range(ctl,'horizontal','Полудиагональ OC',4,7,6);
  const b=wire==='incircle'?null:range(ctl,'vertical','Полудиагональ OB',2,5,4);
  watch(b?[a,b]:[a],()=>{
   const m=b?+a.value:a.value*5/3,n=b?+b.value:a.value*5/4,k=b?20:16,O=[220,145],A=[220-k*m,145],B=[220,145-k*n],C=[220+k*m,145],D=[220,145+k*n];
   const c=Math.hypot(m,n),r=m*n/c,T=[220+k*r*n/c,145-k*r*m/c];
   draw(poly([A,B,C,D])+circle(...O,k*r)+line(...A,...C)+line(...B,...D)+line(...O,...T,'ocg-blue')+
    right(O,A,D)+right(T,O,B,9)+names([A,B,C,D,O,T],'ABCDOT',[[-24,7],[-7,-10],[10,7],[-8,25],[-23,-10],[8,-8]]));
   out.textContent=(b?'В прямоугольном треугольнике BOC катеты '+n+' и '+m+'. Гипотенуза BC = √'+(m*m+n*n)+'. ':'В этой модели OB : OC = 3 : 4. ')+
    'По двум формулам площади OB · OC = BC · OT. Радиус OT ≈ '+fmt(r)+'.';
  });
 }else if(kind==='secant'){
  const dist=wire==='power'?range(ctl,'offset','Изменение расстояния AO относительно 9',-3,3,1,.5):range(ctl,'distance','Расстояние AO при радиусе 5',6,12,9);
  watch([dist],()=>{
   const d=+dist.value+(wire==='power'?9:0),O=[260,145],A=[260-15*d,145],B=[185,145],C=[335,145],K=[260-375/d,145-75*Math.sqrt(1-25/d/d)];
   draw(circle(...O,75)+line(...A,...C)+line(...K,...A,'ocg-blue')+line(...K,...O,'ocg-dashed')+right(K,O,A)+names([A,B,C,K,O],'ABCKO',[[-19,24],[2,24],[9,22],[-12,-10],[-7,24]]));
   out.textContent='Секущая проходит через центр, поэтому AB = '+(d-5)+', AC = '+(d+5)+'. В произведении нужна вся длина AC. Для любой секущей из A верно AK² = AB · AC = '+(d*d-25)+'. Длина AK ≈ '+fmt(Math.sqrt(d*d-25))+'.';
  });
 }else if(kind==='right45'){
  const c=range(ctl,'hypotenuse','Гипотенуза AB',4,12,8);
  watch([c],()=>{
   const n=+c.value,h=n*12,A=[220-h,225],B=[220+h,225],C=[220,225-h],H=[220,225];
   draw(poly([A,B,C])+line(...C,...H,'ocg-blue')+right(C,A,B)+right(H,C,B)+names([A,B,C,H],'ABCH',[[-22,22],[10,22],[-7,-10],[-7,24]]));
   out.textContent='Оба острых угла по 45°. Высота CH делит гипотенузу пополам, а CH = AH = '+fmt(n/2)+'. Площадь AB · CH : 2 = '+fmt(n*n/4)+'.';
  });
 }else if(kind==='equilateral'||kind==='squareAround'){
  const radius=range(ctl,'radius','Радиус описанной окружности R',2,5,4,.5);
  watch([radius],()=>{
   const R=+radius.value,k=22,O=[220,145];
   if(kind==='equilateral'){
    const A=circ(...O,k*R,210),B=circ(...O,k*R,90),C=circ(...O,k*R,330),H=[220,A[1]];
    draw(circle(...O,k*R)+poly([A,B,C])+circle(...O,k*R/2)+line(...B,...O,'ocg-blue')+line(...O,...H,'ocg-dashed')+
     right(H,O,C)+names([A,B,C,O,H],'ABCOH',[[-20,22],[-7,-10],[10,22],[-25,6],[-8,24]]));
    out.textContent='BO = R = '+fmt(R)+', OH = r = '+fmt(R/2)+'. Высота BH равна R + r = 3r = '+fmt(R*1.5)+'. Сторона a = R√3 = 2r√3 ≈ '+fmt(R*Math.sqrt(3))+'.';
   }else{
    const pts=[225,135,45,315].map(a=>circ(...O,k*R,a));
    draw(circle(...O,k*R)+poly(pts)+corners(pts)+line(...pts[0],...pts[2],'ocg-blue')+fourNames(pts)+point(...O,'O',-7,-10));
    out.textContent='Диагональ AC равна диаметру 2R = '+fmt(2*R)+'. По теореме Пифагора 2a² = AC². Сторона a = R√2 ≈ '+fmt(R*Math.SQRT2)+'.';
   }
  });
 }else if(kind==='tangentAngle'){
  const angle=range(ctl,'angle','Угол между касательными ACB, °',36,120,72,2);
  watch([angle],()=>{
   const a=+angle.value,O=[132,145],r=80,C=[132+r/Math.sin(rad(a/2)),145];
   const A=circ(...O,r,90-a/2),B=circ(...O,r,270+a/2);
   draw(circle(...O,r)+poly([A,O,B])+line(...A,...C,'ocg-blue')+line(...B,...C,'ocg-blue')+right(A,O,C,9)+right(B,O,C,9)+
    names([A,B,C,O],'ABCO',[[-7,-10],[-7,25],[12,6],[-24,6]]));
   out.textContent='OA ⟂ AC и OB ⟂ BC. Значит, ∠AOB = 180° − '+a+'° = '+(180-a)+'°. Так как OA = OB, оставшиеся '+a+'° в треугольнике AOB делятся поровну. ∠ABO = '+a/2+'°.';
  });
 }else if(kind==='rightTrap'){
  const angle=wire==='angles'?range(ctl,'angle','Угол при вершине D, °',35,85,60):range(ctl,'angle','Угол при вершине D, °',30,80,60,5);
  watch([angle],()=>{
   const a=+angle.value,A=[65,220],B=[65,95],C=[375-125/Math.tan(rad(a)),95],D=[375,220];
   draw(poly([A,B,C,D])+right(A,B,D)+right(B,A,C)+fourNames([A,B,C,D]));
   out.textContent='Углы A и B прямые. От суммы 360° на углы при боковой стороне CD остаётся 180°. Поэтому ∠C = 180° − '+a+'° = '+(180-a)+'°.';
  });
 }else if(kind==='trapDiagonal'||kind==='trapBisector'||kind==='trapBD'){
  const bisect=kind==='trapBisector',angular=wire==='angles'||wire==='trapezoidAngles';
  const control=wire==='angles'?range(ctl,'angle','Угол BAD, °',35,85,60):
   wire==='trapezoidAngles'?range(ctl,'angle','Угол BAD, °',45,80,60,5):
   wire==='isosceles'?range(ctl,'angle','Угол BAD, °',30,65,50,5):
   bisect?range(ctl,'angle','Угол BAD, °',40,80,60,5):range(ctl,'height','Высота трапеции',3,10,6);
  watch([control],()=>{
   // AC bisects A exactly when AB = BC in this configuration.
   const v=+control.value,h=bisect||angular?120*Math.sin(rad(v)):18*v,x=bisect||angular?120*Math.cos(rad(v)):70;
   const A=[160-x,235],B=[160,235-h],C=[280,235-h],D=[280+x,235];
   const alpha=Math.atan2(h,x)*180/Math.PI,part=Math.atan2(h,120+x)*180/Math.PI;
   draw(poly([A,B,C,D])+(kind==='trapBD'?line(...B,...D,'ocg-blue'):line(...A,...C,'ocg-blue'))+fourNames([A,B,C,D]));
   out.textContent=kind==='trapBD'?'∠ADC = ∠BDA + ∠BDC ≈ '+fmt(alpha)+'°. Угол BAD равен ему. В треугольнике ABD на ∠ABD остаётся примерно '+fmt(180-alpha-part)+'°.':bisect?'∠CAD = ∠BAC = '+v/2+'°. Так как ∠ADC = ∠BAD = '+v+'°, в треугольнике ACD остаётся ∠ACD = '+(180-v*1.5)+'°.':
    'BC ∥ AD, поэтому ∠BCA = ∠CAD ≈ '+fmt(part)+'°. Диагональ делит ∠BAD ≈ '+fmt(alpha)+'° на ∠BAC и ∠CAD. Угол при другом основании ∠ABC ≈ '+fmt(180-alpha)+'°.';
  });
 }else if(kind==='trapRatio'){
  const top=range(ctl,'top','Основание BC',2,7,4),base=range(ctl,'base','Основание AD',8,12,10);
  watch([top,base],()=>{
   const a=+top.value,b=+base.value,A=[65,230],B=[120,60],C=[120+a*24,60],D=[65+b*24,230];
   const O=A.map((x,i)=>x+(C[i]-x)*b/(a+b));
   draw(poly([A,B,C,D])+line(...A,...C,'ocg-blue')+line(...B,...D)+fourNames([A,B,C,D])+point(...O,'O',15,7));
   out.textContent='Треугольники AOD и COB подобны по двум углам. AO : OC = AD : BC = '+b+' : '+a+'. Отрезок AO составляет '+b+'/'+(a+b)+' длины AC.';
  });
 }else if(kind==='trapProjection'||kind==='trapLeg45'||kind==='trapDiag45'){
  const control=kind==='trapLeg45'?range(ctl,'height','Высота трапеции',2,5,3):range(ctl,'top','Меньшее основание BC',2,7,5);
  watch([control],()=>{
   const a=kind==='trapLeg45'?4:+control.value,b=kind==='trapLeg45'?a+2*control.value:10;
   const t=(b-a)/2,diag=kind==='trapDiag45',h=diag?(a+b)/2:kind==='trapLeg45'?t:5,k=22;
   const A=[220-b*k/2,235],B=[220-a*k/2,235-k*h],C=[220+a*k/2,235-k*h],D=[220+b*k/2,235],H=[B[0],235],K=[C[0],235];
   draw(poly([A,B,C,D])+line(...B,...H,'ocg-dashed')+line(...C,...K,'ocg-dashed')+right(H,B,K)+right(K,C,H)+right(B,H,C)+right(C,K,B)+
    (diag?line(...A,...C,'ocg-blue'):'')+fourNames([A,B,C,D])+point(...H,'H',-7,24)+point(...K,'K',-7,24));
   out.textContent=diag?'∠CAK = 45°, поэтому CK = AK. AK = (AD + BC) : 2 = ('+b+' + '+a+') : 2 = '+fmt(h)+'.':
    'AH = KD = '+fmt(t)+', HK = BC = '+a+'. '+(kind==='trapLeg45'?'При угле 45° высота BH равна AH. Значит, AD = BC + 2 · BH = '+b+'.':'Из AK = '+fmt(a+t)+' вычти KD = '+fmt(t)+'. Получится BC = '+a+'.');
  });
 }else if(kind==='parDiagonal'||kind==='parPart'||kind==='parSplit'||kind==='parBisector'){
  const shift=range(ctl,'shift','Сдвиг стороны BC вправо',1,6,4);
  watch([shift],()=>{
   const x=+shift.value*18,h=120,w=212,A=[55,220],B=[55+x,100],C=[55+x+w,100],D=[55+w,220];
   const O=[55+(w+x)/2,160],E=[55+x/2,160],F=[55+x+Math.hypot(x,h),100];
   const angle=Math.atan2(h,x)*180/Math.PI,part=Math.atan2(h,w+x)*180/Math.PI;
   let drawing=poly([A,B,C,D])+fourNames([A,B,C,D]);
   if(kind==='parPart'){
    drawing+=poly([C,B,E],'ocg-complement')+point(...E,'E',-24,6);
    out.textContent='BE = AB : 2. У треугольника CBE и параллелограмма одна высота к прямой AB. Половина основания и ещё множитель ½ в формуле дают четверть площади. На DAEC остаётся три четверти.';
   }else if(kind==='parDiagonal'){
    drawing+=line(...A,...C,'ocg-blue')+line(...B,...D)+point(...O,'O',-7,-19);
    out.textContent='AO = OC и BO = OD. В этой модели AC ≈ '+fmt(Math.hypot(w+x,h)/10)+', BD ≈ '+fmt(Math.hypot(w-x,h)/10)+'. Бери половину именно той диагонали, на которой лежит отрезок.';
   }else if(kind==='parBisector'){
    drawing+=line(...A,...F,'ocg-blue')+point(...F,'F',-7,-10);
    out.textContent='∠BFA = ∠FAD ≈ '+fmt(angle/2)+'° как накрест лежащие. Поскольку AF — биссектриса, ∠BAD = 2 · ∠FAD ≈ '+fmt(angle)+'°.';
   }else{
    drawing+=line(...A,...C,'ocg-blue');
    out.textContent='∠BCA = ∠CAD ≈ '+fmt(part)+'°. ∠BAD = ∠BAC + ∠CAD ≈ '+fmt(angle)+'°. Угол ABC дополняет его до 180°.';
   }
   draw(drawing);
  });
 }else if(kind==='rhombAngles'){
  const angle=wire==='angles'?range(ctl,'angle','Острый угол ромба, °',35,85,60):wire==='isosceles'?range(ctl,'angle','Острый угол ромба, °',30,65,50,5):range(ctl,'angle','Острый угол ромба, °',30,80,60,5);
  watch([angle],()=>{
   const a=+angle.value,x=153*Math.cos(rad(a/2)),y=153*Math.sin(rad(a/2));
   const O=[220,145],A=[220-x,145],B=[220,145-y],C=[220+x,145],D=[220,145+y],T=[220+x*y*y/153**2,145-y*x*x/153**2];
   draw(poly([A,B,C,D])+line(...A,...C)+line(...B,...D)+line(...O,...T,'ocg-blue')+right(O,A,D)+right(T,O,C)+
    names([A,B,C,D,O,T],'ABCDOT',[[-24,7],[-7,-10],[10,7],[-8,25],[-23,-10],[8,-8]]));
   out.textContent='Большая диагональ AC делит острый угол пополам: ∠ACB = '+fmt(a/2)+'°. Меньшая BD делит тупой угол пополам: ∠CBD = '+fmt(90-a/2)+'°. Так как OT ⟂ BC, то ∠TOC = 90° − ∠ACB.';
  });
 }else if(kind==='rhombSegments'){
  const angle=range(ctl,'angle','Острый угол A, °',45,75,60,5);
  watch([angle],()=>{
   const a=+angle.value,x=164*Math.cos(rad(a)),y=164*Math.sin(rad(a));
   const A=[65,230],B=[65+x,230-y],C=[229+x,230-y],D=[229,230],H=[65+x,230];
   draw(poly([A,B,C,D])+line(...B,...H,'ocg-blue')+right(H,B,A)+fourNames([A,B,C,D])+point(...H,'H',-7,24));
   out.textContent='В треугольнике ABH гипотенуза AB равна стороне AD. AH = AD · cos '+a+'° ≈ '+fmt(Math.cos(rad(a)))+' · AD. Остаток HD = AD − AH.';
  });
 }else if(kind==='gridCells'&&wire==='gridArea'){
  const width=range(ctl,'base','Ширина верхней части, клеток',3,9,6),height=range(ctl,'height','Общая высота, клеток',2,6,4);
  let shown=false;
  const toggle=button('Достроить прямоугольник',()=>{
   shown=!shown;toggle.setAttribute('aria-pressed',String(shown));
   toggle.textContent=shown?'Убрать достроение':'Достроить прямоугольник';run();
  });
  toggle.setAttribute('aria-pressed','false');ctl.append(toggle);
  const run=()=>{
   const w=+width.value,h=+height.value,x=65+30*w,y=235-30*h;
   const pts=[[65,235],[365,235],[365,205],[x,205],[x,y],[65,y]];
   draw((shown?poly([[x,y],[365,y],[365,205],[x,205]],'ocg-complement'):'')+grid()+
    pts.map((P,i)=>line(...P,...pts[(i+1)%pts.length])).join('')+line(65,205,x,205,'ocg-blue')+
    corners([[65,235],[365,235],[365,205],[65,205]])+corners([[65,205],[x,205],[x,y],[65,y]]));
   out.textContent=shown?'Из '+10*h+' клеток прямоугольника вычти '+(10-w)*(h-1)+' клеток достроенной части. Осталось '+(10+w*(h-1))+'.':
    'В нижнем ряду 10 клеток, выше ещё '+(h-1)+' рядов по '+w+'. Всего '+(10+w*(h-1))+' клеток.';
  };
  watch([width,height],run);
 }else if(kind==='gridCells'){
  const width=range(ctl,'width','Ширина верхней части, клеток',2,7,4);
  watch([width],()=>{
   const w=+width.value,x=65+30*w;
   const pts=[[65,235],[335,235],[335,175],[x,175],[x,55],[65,55]];
   draw(grid()+pts.map((P,i)=>line(...P,...pts[(i+1)%pts.length])).join('')+line(65,175,x,175,'ocg-blue')+corners([[65,235],[335,235],[335,175],[65,175]])+corners([[65,175],[x,175],[x,55],[65,55]])+label(200,260,'9')+label((65+x)/2,45,w));
   out.textContent='Внизу 9 · 2 = 18 клеток. Выше ещё '+w+' · 4 = '+4*w+'. Всего '+(18+4*w)+'. Проверка по рядам: два ряда по 9 и четыре по '+w+'.';
  });
 }else if(kind==='gridCircles'){
  const small=wire==='ratio'?null:range(ctl,'small','Меньший радиус, клеток',1,2,1),large=wire==='ratio'?range(ctl,'scale','Отношение радиусов R : r при r = 1',1,3,2,.25):range(ctl,'large','Больший радиус, клеток',2.5,4,3,.5);
  watch(small?[small,large]:[large],()=>{
   const r=small?+small.value:1,R=+large.value;
   draw(grid()+circle(95,145,r*30)+circle(275,145,R*30)+line(95,145,95+30*r,145,'ocg-blue')+
    line(275,145,275+30*R,145,'ocg-blue')+label(95+15*r,133,'r')+label(275+15*R,133,'R'));
   out.textContent='r = '+fmt(r)+', R = '+fmt(R)+'. В отношении площадей π сокращается. Осталось R² : r² = '+fmt(R*R)+' : '+fmt(r*r)+' = '+String(R*R/(r*r)).replace('.',',')+'.';
  });
 }else if(kind==='gridSimilar'){
  const width=range(ctl,'base','Основание CD, клеток',5,9,8),rise=range(ctl,'rise','От CD до AB, клеток',1,5,2);
  watch([width,rise],()=>{
   const w=+width.value,h=+rise.value,y=235-h*30,P=[155,55],C=[65,235],D=[65+30*w,235];
   const A=[65+15*h,y],B=[A[0]+5*w*(6-h),y];
   draw(grid()+line(...C,...P)+line(...P,...D)+line(...C,...D)+line(...A,...B,'ocg-blue')+
    names([C,D,P,A,B],'CDPAB',[[-18,23],[10,23],[-7,-10],[-21,2],[10,2]]));
   out.textContent='AB ∥ CD. Высота верхнего треугольника равна 6 − '+h+' = '+(6-h)+'. По подобию AB : CD = '+(6-h)+' : 6. Значит, AB = '+w+' · '+(6-h)+' : 6 ≈ '+fmt(w*(6-h)/6)+'.';
  });
 }else if(kind==='gridParts'){
  const left=range(ctl,'left','Длина AM, клеток',1,4,3);
  watch([left],()=>{
   const n=+left.value,A=[65,235],C=[335,235],M=[65+n*30,235];
   draw(grid()+line(...A,...M,'ocg-blue')+line(...M,...C)+names([A,M,C],'AMC',[[-9,26],[-8,26],[-7,26]]));
   out.textContent='MC = 9 − '+n+' = '+(9-n)+'. Делим длину большего отрезка на длину меньшего. MC : AM = '+(9-n)+' : '+n+' = '+fmt((9-n)/n)+'.';
  });
 }else if(kind==='gridTangent'){
  const run=range(ctl,wire==='gridLength'?'horizontal':'run','Горизонтальный катет OH',1,8,4),rise=range(ctl,wire==='gridLength'?'vertical':'rise','Вертикальный катет BH',1,6,3);
  watch([run,rise],()=>{
   const x=65+30*run.value,O=[65,235],A=[365,235],B=[x,235-30*rise.value],H=[x,235];
   draw(grid()+line(...O,...A)+line(...O,...B,'ocg-blue')+line(...B,...H,'ocg-dashed')+right(H,B,O)+
    names([O,A,B,H],'OABH',[[-17,24],[8,24],[8,-8],[-7,24]]));
   out.textContent='Напротив угла AOB лежит BH. Прилежащий катет — OH. tg ∠AOB = BH : OH = '+rise.value+' : '+run.value+' ≈ '+fmt(rise.value/run.value)+'.';
  });
 }else if(kind==='gridMid'||kind==='gridLegs'){
  const dx=wire==='gridLength'?range(ctl,'horizontal','Горизонтальный шаг, клеток',1,8,4):range(ctl,'dx','Горизонтальный шаг, клеток',2,8,4);
  const dy=wire==='gridLength'?range(ctl,'vertical','Вертикальный шаг, клеток',1,6,3):range(ctl,'dy','Вертикальный шаг, клеток',2,5,3);
  watch([dx,dy],()=>{
   const x=+dx.value,y=+dy.value,A=[65,235],H=[65+x*30,235],M=[H[0],235-y*30];
   let drawing=grid()+line(...A,...H)+line(...M,...H)+right(H,M,A);
   if(kind==='gridMid'){
    const B=[M[0]-30,M[1]-30],C=[M[0]+30,M[1]+30];
    drawing+=line(...B,...C)+line(...A,...M,'ocg-blue')+names([A,B,C,M],'ABCM',[[-16,22],[-22,10],[8,5],[7,-10]]);
    out.textContent='Точка M находится на один шаг вправо и вниз от B и на один шаг влево и вверх от C. От A до M по прямой AM = √('+x+'² + '+y+'²) ≈ '+fmt(Math.hypot(x,y))+'.';
   }else{
    drawing+=line(...A,...M,'ocg-dashed')+label((A[0]+H[0])/2,260,x)+label(H[0]+18,(H[1]+M[1])/2,y);
    out.textContent='Катеты сходятся под прямым углом. Их длины '+x+' и '+y+'. '+(x===y?'Катеты равны.':'Больший катет равен '+Math.max(x,y)+'.');
   }
   draw(drawing);
  });
 }else if(kind==='squareIncircle'){
  const radius=range(ctl,'radius','Радиус вписанной окружности r',2,5,3,.5);
  watch([radius],()=>{const r=+radius.value,R=20*r,cx=220,cy=145;
   const pts=[[cx-R,cy-R],[cx+R,cy-R],[cx+R,cy+R],[cx-R,cy+R]];
   draw(poly(pts)+corners(pts)+right([cx-R,cy],[cx,cy],pts[0])+right([cx+R,cy],[cx,cy],pts[1])+line(...pts[0],...pts[2],'ocg-dashed')+`<circle cx="${cx}" cy="${cy}" r="${R}" class="ocg-circle"/>`+line(cx-R,cy,cx+R,cy,'ocg-blue')+point(cx,cy,'O',-8,28)+label(cx-R/2,cy-15,'r')+label(cx+R/2,cy-15,'r')+label(cx,cy-R-14,`a = ${fmt(2*r)}`)+label(cx,277,`a = 2r = ${fmt(2*r)}`));
   out.textContent=`Окружность касается всех четырёх сторон квадрата. Его сторона равна диаметру: a = 2r = ${fmt(2*r)}. Площадь S = a² = ${fmt(2*r)}² = ${fmt(4*r*r)}. Радиус r — только половина стороны. Диагональ d = a√2 ≈ ${fmt(2*r*Math.SQRT2)}.`;
  });
 }else if(kind==='trapezoidMidSegments'){
  const top=range(ctl,'top','Меньшее основание BC',1,6,4),base=range(ctl,'base','Большее основание AD',7,12,10);let shown=false;
  const toggle=button('Провести диагональ AC',()=>{shown=!shown;toggle.setAttribute('aria-pressed',String(shown));toggle.textContent=shown?'Убрать диагональ AC':'Провести диагональ AC';run();});toggle.setAttribute('aria-pressed','false');ctl.append(toggle);
  const run=()=>{const a=+top.value,b=+base.value,k=24,A=[65,230],B=[105,60],C=[105+k*a,60],D=[65+k*b,230],M=[85,145],N=[85+k*(a+b)/2,145],P=[85+k*a/2,145];
   draw(poly([A,B,C,D])+line(...M,...N,'ocg-blue')+(shown?line(...A,...C,'ocg-dashed')+line(...P,...N)+point(...P,'P',10,-20)+label((M[0]+P[0])/2,195,fmt(a/2))+label((P[0]+N[0])/2,173,fmt(b/2)):'')+point(...A,'A',-20,12)+point(...B,'B',-20,-10)+point(...C,'C',10,-10)+point(...D,'D',10,12)+point(...M,'M',-25,20)+point(...N,'N',10,20)+label((B[0]+C[0])/2,31,`a = ${a}`)+label((A[0]+D[0])/2,273,`b = ${b}`));
   out.textContent=shown?`M и N — середины боковых сторон. Диагональ AC пересекает MN в своей середине P. В треугольнике ABC: MP = BC : 2 = ${fmt(a/2)}. В треугольнике ACD: PN = AD : 2 = ${fmt(b/2)}. Больший отрезок — половина большего основания, ${fmt(b/2)}; вся средняя линия равна ${fmt((a+b)/2)}.`:'M и N — середины боковых сторон. Проведи диагональ AC. Какие два треугольника получатся и где окажутся их средние линии?';
  };watch([top,base],run);
 }else if(kind==='regular'){
  const n=range(ctl,'sides','Число сторон правильного многоугольника',3,6,3),r=range(ctl,'radius','Радиус описанной окружности R',2,5,4);
  watch([n,r],()=>{const N=+n.value,R=+r.value,scale=22,vertices=Array.from({length:N},(_,i)=>circ(220,145,R*scale,90+360*i/N)),mid=[(vertices[0][0]+vertices[1][0])/2,(vertices[0][1]+vertices[1][1])/2];draw(`<circle cx="220" cy="145" r="${R*scale}" class="ocg-circle"/>`+poly(vertices)+line(220,145,...vertices[0],'ocg-blue')+line(220,145,...mid,'ocg-dashed')+right(mid,[220,145],vertices[0])+point(220,145,'O')+label(220,275,`n = ${N}; R = ${R}`));out.textContent=`Сторона a ≈ ${fmt(2*R*Math.sin(Math.PI/N))}; расстояние от центра до стороны r ≈ ${fmt(R*Math.cos(Math.PI/N))}. R и r — разные отрезки.`;});
 }else if(kind==='power'){
  const offset=range(ctl,'offset','Смещение P от центра (радиус 5)',-3,3,1,.5);
  watch([offset],()=>{const p=+offset.value,x=220+20*p,h=Math.sqrt(25-p*p)*20;draw(`<circle cx="220" cy="145" r="100" class="ocg-circle"/>`+line(120,145,320,145)+line(x,145-h,x,145+h,'ocg-blue')+point(120,145,'A',-22,-8)+point(320,145,'C')+point(x,145-h,'B')+point(x,145+h,'D',8,22)+point(x,145,'P',8,20));out.textContent=`PA · PC = (${fmt(5+p)}) · (${fmt(5-p)}) = ${fmt(25-p*p)}. PB · PD = ${fmt(25-p*p)}. Обе хорды проходят через одну точку P внутри окружности.`;});
 }else if(kind==='area'){
  const a=range(ctl,'base','Нижнее основание',4,9,7),h=range(ctl,'height','Высота',2,5,4),shift=range(ctl,'shift','Сдвиг верхней стороны',-2,2,1,.5);
  const top=shape==='trap'?range(ctl,'top','Верхнее основание',2,6,4):null;
  watch([a,h,shift,...top?[top]:[]],()=>{const A=+a.value,H=+h.value,S=+shift.value,B=top?+top.value:A,x=65,y=235,k=25,verts=[[x,y],[x+A*k,y],[x+(S+B)*k,y-H*k],[x+S*k,y-H*k]];
   const foot=[x+S*k,y],extension=S<0?line(...foot,x,y,'ocg-dashed'):'';
   draw(poly(verts)+extension+line(...verts[3],...foot,'ocg-dashed')+right(foot,verts[3],verts[1])+right(verts[3],foot,verts[2])+label(x+A*k/2,y+26,`a=${A}`)+label(x+S*k+34,y-H*k/2+6,`h=${H}`)+(top?label(x+(S+B/2)*k,y-H*k-10,`b=${B}`):''));out.textContent=top?`S = (a + b) · h : 2 = ${fmt((A+B)*H/2)}. ${A===B?'Основания равны, получился параллелограмм. Формула даёт a · h.':'Сдвиг не меняет оснований и высоты.'}`:`S = a · h = ${A*H}. Высота перпендикулярна основанию. ${shape==='par'?'Для другой стороны b ≈ '+fmt(Math.hypot(S,H))+' соответствующая высота равна S : b ≈ '+fmt(A*H/Math.hypot(S,H))+'.':'Наклонная сторона может меняться.'}`;});
 }else if(kind==='square'){
  const side=range(ctl,'side','Сторона квадрата a',2,8,5);
  watch([side],()=>{const a=+side.value,k=25,l=220-a*k/2,t=145-a*k/2,vertices=[[l,t],[l+a*k,t],[l+a*k,t+a*k],[l,t+a*k]];
   draw(poly(vertices)+corners(vertices)+line(...vertices[0],...vertices[2],'ocg-dashed')+vertices.map((p,i)=>point(...p,'ABCD'[i],i===0||i===3?-24:10,i>1?22:-8)).join('')+label(220,t-12,`a = ${a}`)+label(l+a*k+10,148,`a = ${a}`,'start')+label(220,279,`P = ${4*a}; S = ${a*a}`));
   out.textContent=`Все четыре стороны равны ${a}. P = 4a = ${4*a}, поэтому a = P : 4 = ${a}. Затем S = a² = ${a*a}. Диагональ d = a√2 ≈ ${fmt(a*Math.SQRT2)}. При движении ползунка фигура остаётся квадратом.`;
  });
 }else if(kind==='rhombArea'){
  const a=range(ctl,'diagonal1','Горизонтальная диагональ d₁',4,12,8),b=range(ctl,'diagonal2','Вертикальная диагональ d₂',4,8,6);let shown=false;
  const toggle=button('Достроить прямоугольник',()=>{shown=!shown;toggle.setAttribute('aria-pressed',String(shown));toggle.textContent=shown?'Убрать достроение':'Достроить прямоугольник';run();});toggle.setAttribute('aria-pressed','false');ctl.append(toggle);
  const run=()=>{const d1=+a.value,d2=+b.value,A=d1*12.5,B=d2*12.5,vertices=[[220-A,145],[220,145-B],[220+A,145],[220,145+B]];
   draw((shown?poly([[220-A,145-B],[220+A,145-B],[220+A,145+B],[220-A,145+B]],'ocg-complement')+corners([[220-A,145-B],[220+A,145-B],[220+A,145+B],[220-A,145+B]]):'')+poly(vertices)+line(...vertices[0],...vertices[2],'ocg-blue')+line(...vertices[1],...vertices[3],'ocg-dashed')+right([220,145],vertices[0],vertices[1])+label(220,145+B+28,`d₁ = ${d1}`)+label(220,145-B-15,`d₂ = ${d2}`));
   out.textContent=`Диагонали ромба: d₁ = ${d1}, d₂ = ${d2}. Прямоугольник со сторонами d₁ и d₂ имеет площадь ${d1*d2}. Ромб занимает его половину: S = d₁ · d₂ : 2 = ${d1*d2/2}. Четыре угловых треугольника вместе равны ромбу по площади.`;
  };watch([a,b],run);
 }else if(kind==='rhombHeight'){
  const side=range(ctl,'side','Сторона ромба a',3,7,5),angle=range(ctl,'angle','Острый угол ромба α, °',30,80,60,5);
  watch([side,angle],()=>{const a=+side.value,A=+angle.value,k=22,h=a*Math.sin(rad(A)),dx=a*Math.cos(rad(A))*k,x=45,y=235,w=a*k,vertices=[[x,y],[x+w,y],[x+w+dx,y-h*k],[x+dx,y-h*k]],cx=x+(w+dx)/2,cy=y-h*k/2;
   draw(poly(vertices)+line(x+dx,y-h*k,x+dx,y,'ocg-dashed')+line(cx,cy,cx,y,'ocg-blue')+right([x+dx,y],vertices[3],vertices[0],8)+right(vertices[3],[x+dx,y],vertices[2],8)+right([cx,y],[cx,cy],vertices[1],8)+point(cx,cy,'O',10,-8)+label(x+w/2,y+27,`a = ${a}`)+label(x+dx-10,y-h*k/2,`h`,'end'));
   out.textContent=`P = 4a = ${4*a}; a = P : 4 = ${a}. Угол α = ${A}°. Высота h = a · sin α ≈ ${fmt(h)}. Площадь S = a · h ≈ ${fmt(a*h)}. Синий отрезок от центра O до стороны имеет длину ρ = h : 2 ≈ ${fmt(h/2)}. Для тупого угла ${180-A}° синус такой же, как для ${A}°.`;
  });
 }else if(kind==='diagonal'){
  const a=range(ctl,'width',shape==='rect'||shape==='sq'?'Половина ширины прямоугольника':'Половина горизонтальной диагонали ромба',2,6,4),b=range(ctl,'height',shape==='rect'||shape==='sq'?'Половина высоты прямоугольника':'Половина вертикальной диагонали ромба',2,4,3);
  watch([a,b],()=>{const A=+a.value*25,B=+b.value*25;let vertices;
   if(shape==='rect'||shape==='sq')vertices=[[220-A,145-B],[220+A,145-B],[220+A,145+B],[220-A,145+B]];
   else vertices=[[220-A,145],[220,145-B],[220+A,145],[220,145+B]];
   draw(poly(vertices)+line(...vertices[0],...vertices[2],'ocg-blue')+line(...vertices[1],...vertices[3],'ocg-dashed')+(shape==='rect'||shape==='sq'?corners(vertices):right([220,145],vertices[0],vertices[3]))+point(220,145,'O',shape==='rect'?A>B?-8:14:10,shape==='rect'?A>B?-14:7:-8)+vertices.map((p,i)=>point(...p,'ABCD'[i],!i?-24:8,i>1?22:-8)).join(''));
   out.textContent=shape==='rect'||shape==='sq'?`Это прямоугольник: диагонали равны и делятся пополам. Каждая ≈ ${fmt(2*Math.hypot(+a.value,+b.value))}. Меньший угол между диагоналями ≈ ${fmt(2*Math.atan2(Math.min(A,B),Math.max(A,B))*180/Math.PI)}°. Для квадрата он равен 90°.`:`Это ромб: диагонали ${2*a.value} и ${2*b.value} перпендикулярны и делятся пополам. Они могут иметь разные длины.`;
  });
 }else if(kind==='angles'){
  const a=range(ctl,'angle','Острый угол параллелограмма, °',35,85,60);
  watch([a],()=>{const A=+a.value,dx=100/Math.tan(rad(A));draw(poly([[45,235],[245,235],[245+dx,135],[45+dx,135]])+label(102,222,`${A}°`)+label(220,218,`${180-A}°`)+label(70+dx,125,`${180-A}°`)+label(240+dx,125,`${A}°`));out.textContent=`Соседние углы: ${A}° + ${180-A}° = 180°. Противоположные углы равны. Причина — параллельность противоположных сторон.`;});
 }else if(kind==='gridLength'){
  const a=range(ctl,'horizontal','Горизонтальный шаг, клеток',1,8,4),b=range(ctl,'vertical','Вертикальный шаг, клеток',1,6,3);
  watch([a,b],()=>{
   const x=65+30*a.value,y=235-30*b.value,A=[65,235],B=[x,y],H=[x,235];
   draw(grid()+line(...A,...H,'ocg-dashed')+line(...H,...B,'ocg-dashed')+line(...A,...B,'ocg-blue')+
    right(H,A,B)+point(...A,'A',-20,22)+point(...B,'B')+label((65+x)/2,260,a.value)+label(x+18,(235+y)/2,b.value));
   out.textContent='По прямой AB = √('+a.value+'² + '+b.value+'²) ≈ '+fmt(Math.hypot(+a.value,+b.value))+'. Число клеток вдоль ломаной — другая длина.';
  });
 }else if(kind==='gridArea'){
  const a=range(ctl,'base','Основание треугольника, клеток',3,9,6),h=range(ctl,'height','Высота, клеток',2,6,4);let shown=false;
  const toggle=button('Достроить прямоугольник',()=>{shown=!shown;toggle.setAttribute('aria-pressed',String(shown));toggle.textContent=shown?'Убрать достроение':'Достроить прямоугольник';run();});toggle.setAttribute('aria-pressed','false');ctl.append(toggle);
  const run=()=>{
   const x=65+30*a.value,y=235-30*h.value,pts=[[65,235],[x,235],[x,y],[65,y]];
   draw(grid()+(shown?poly(pts,'ocg-complement'):'')+poly([pts[0],pts[1],pts[3]])+(shown?corners(pts):right(pts[0],pts[1],pts[3]))+
    label((65+x)/2,260,'a='+a.value)+label(40,(235+y)/2,'h='+h.value));
   out.textContent='Площадь прямоугольника '+a.value+' · '+h.value+' = '+a.value*h.value+' кв. ед. Треугольник занимает половину, его площадь '+fmt(a.value*h.value/2)+' кв. ед.';
  };watch([a,h],run);
 }else if(kind==='midline'){
  const a=range(ctl,'base','Нижнее основание',4,10,8),b=range(ctl,'top',shape==='trap'?'Верхнее основание':'Верхняя вершина: смещение',shape==='trap'?2:0,shape==='trap'?6:4,shape==='trap'?4:2);let shown=false;
  const toggle=button('Показать среднюю линию',()=>{shown=!shown;toggle.textContent=shown?'Убрать среднюю линию':'Показать среднюю линию';toggle.setAttribute('aria-pressed',String(shown));run();});toggle.setAttribute('aria-pressed','false');ctl.append(toggle);
  const run=()=>{const A=+a.value,B=shape==='trap'?+b.value:0,left=shape==='trap'?2:+b.value,k=27,x=60,mid1=[x+left*k/2,160],mid2=[x+(A+left+B)*k/2,160];const pts=[[x,235],[x+A*k,235],[x+(left+B)*k,85]];if(B)pts.push([x+left*k,85]);draw(poly(pts)+(shown?line(...mid1,...mid2,'ocg-blue'):'')+label(x+A*k/2,263,`a=${A}`)+(B?label(x+(left+B/2)*k,65,`b=${B}`):''));out.textContent=shown?`${A===B?'При равных основаниях получился параллелограмм. Сравни отрезок между серединами сторон с основанием.':'Средняя линия соединяет середины боковых сторон.'} Её длина ${B?'(a + b) : 2':'a : 2'} = ${fmt((A+B)/2)}.`:'Найди середину каждой боковой стороны. Какой отрезок их соединяет?';};watch([a,b],run);
 }else{
  const k=range(ctl,'scale','Коэффициент подобия',1,3,2,.25);
  watch([k],()=>{const K=+k.value,s=38;draw(poly([[25,240],[25+s,240],[25,240-s]])+poly([[150,240],[150+s*K,240],[150,240-s*K]])+right([25,240],[25+s,240],[25,240-s])+right([150,240],[150+s*K,240],[150,240-s*K])+label(46,270,'1')+label(150+s*K/2,270,fmt(K)));out.textContent=`Длины увеличились в ${fmt(K)} раза; площади — в ${fmt(K*K)} раза. Для кругов действует та же связь: площадь зависит от квадрата радиуса.`;});
 }
 return host;
}
// The same reference page can serve very different tasks. Select a first
// action by subtype, not by the name of the reference page.
const actions={
 rtHyp45:()=>'Определи второй острый угол. Что можно сказать о катетах, если оба острых угла равны?',
 insCen:p=>p.rev?'Найди дугу AB, на которую опирается угол C. Как перейти от вписанного угла к центральному над этой дугой?':'Отметь дугу AB, на которую опирается угол C. Сравни его с центральным углом AOB над той же дугой.',
 twoDiam:p=>'Соедини концы радиусов в треугольнике '+(p.given==='A'?'AOB':'COD')+'. Какой ещё угол при основании равен '+p.x+'°?',
 diamMON:p=>'Луч NP проходит через O. Отметь угол MNO и отметь второй угол при основании MN, если ∠MNO = '+p.x+'°.',
 diamsPair:p=>p.given==='O'?'Замени AOD смежным углом AOB. Именно дуга AB нужна для угла ACB.':'Начни с дуги AB и вырази ∠AOB через ∠ACB. Как связаны лучи OB и OD?',
 mnDiam:()=>'Проведи AN. Какой угол в треугольнике ABN опирается на диаметр AB?',
 diamTri:p=>'Диаметр здесь '+(p.side==='AC'?'AC':'AB')+'. Отметь прямой угол напротив него и найди, сколько остаётся на два других угла.',
 diamPif:p=>'AB проходит через центр. Найди длину гипотенузы AB по радиусу '+fmt(p.R)+' и только потом используй катет BC.',
 cyclQuad:()=>'Проследи порядок A, B, C, D по окружности. Какими по отношению друг к другу будут углы A и C?',
 cyclTrap:()=>'Отметь именно противоположные углы A и C вписанной трапеции. Какова их сумма?',
 eqR2a:()=>'Соедини центр с вершиной. В равностороннем треугольнике этот радиус составляет две трети высоты. Сначала восстанови высоту.',
 eqDist2a:()=>'Расстояние от O до стороны — радиус вписанной окружности. Какую часть высоты он составляет?',
 sqR2a:()=>'Проведи диагональ квадрата через центр. Как перейти от радиуса к длине этой диагонали?',
 sinR:()=>'Найди сторону напротив угла C. В теореме синусов раздели её длину на sin C. Что получится — радиус или диаметр?',
 sqMidO:()=>'Соедини O с A. Вырази OD через сторону AD и запиши теорему Пифагора для ADO.',
 rectDiag:()=>'Прими диагональ за гипотенузу. Умножь её длину на данный синус. Какую сторону прямоугольника ты получишь?',
 sqCircum:p=>'Проведи через центр диаметр между параллельными сторонами. Сколько радиусов по '+p.r+' укладывается на стороне квадрата?',
 trapH:p=>'Отметь точки касания на основаниях и соедини их с центром. Сколько радиусов длины '+p.r+' составляют высоту?',
 Spr:p=>'В формуле S = p · r нужна половина периметра. Раздели '+p.P+' на 2. Какое из двух оставшихся чисел обозначает радиус?',
 sqInD:()=>'Восстанови сторону квадрата по диаметру вписанной окружности. Затем проведи диагональ и сравни её со стороной.',
 sqInR:()=>'Проведи диаметр между противоположными сторонами квадрата. Как он связан с данной длиной стороны?',
 eqA2r:()=>'Проведи высоту равностороннего треугольника. Найди её по стороне и отметь, где на ней расположен центр.',
 eqR2h:()=>'На высоте отметь центр вписанной окружности. Сравни расстояния от него до основания и до вершины.',
 eqR2aIn:()=>'Сначала восстанови высоту по радиусу вписанной окружности. Он занимает треть высоты равностороннего треугольника.',
 tanQuad:()=>'Укажи сторону напротив AD. Запиши сумму этой пары и приравняй её сумме оставшихся сторон.',
 tanTrap:()=>'Сгруппируй основания BC и AD в одной сумме, боковые стороны в другой. Какая из сумм уже известна?',
 rhombR:()=>'Обозначь пересечение диагоналей O. В треугольнике BOC вырази OC через AC. Какая полудиагональ лежит напротив угла BCA?',
 tanExt:p=>'Сложи AC и CB, чтобы найти расстояние от центра A до B. В прямоугольном треугольнике оно будет гипотенузой. Какой катет равен '+p.ac+'?',
 twoTan:()=>'Радиусы OA и OB перпендикулярны касательным. В четырёхугольнике OACB найди угол при O по сумме четырёх углов.',
 chordDist:p=>'Обозначь середину хорды M. Какой катет равен '+fmt(p.d)+', если провести радиус к концу хорды? Второй катет — только половина хорды.',
 secTan:()=>'Отметь на секущей отрезки от одной точки A до B и до C. Какое произведение равно квадрату AK?',
 chordsX:()=>'Собери отрезки в пары по хордам AC и BD. В какой паре известны обе длины?',
 tanChord:()=>'Выдели меньшую дугу AB. Как относится к ней острый угол между хордой BA и касательной BC?',
 sqDiag:()=>'Составь прямоугольный треугольник из двух сторон квадрата и диагонали. Какой множитель связывает диагональ со стороной?',
 sqAreaSide:()=>'Заключи всю длину стороны вместе с корнем в скобки. Какие два множителя нужно возвести в квадрат?',
 sqAreaPerim:p=>'Раздели периметр '+p.P+' на число сторон квадрата. Какая длина нужна для вычисления площади?',
 rectDiagAngle:()=>'Отметь два равных отрезка от центра прямоугольника до концов одной стороны. Чему равны углы при основании полученного треугольника?',
 rectDiagBO:p=>'Найди на чертеже '+p.hn+'. Это половина диагонали. Вспомни, как связаны длины двух диагоналей прямоугольника.',
 rhombAngle:()=>'Выбери угол, соседний с данным. Какую сумму они составляют у ромба?',
 rhombACD:()=>'Сначала найди угол BCD по углу ABC. Как диагональ AC делит угол при C?',
 rhombHeight:p=>'Найди соседний острый угол ромба. Вычти '+p.ang+'° из 180°. В прямоугольном треугольнике вырази высоту через синус полученного угла.',
 rhombAreaDiag:()=>'Дострой прямоугольник со сторонами, равными диагоналям. Какую часть его площади занимает ромб?',
 rhombAreaPerim:p=>'Равные стороны дают в сумме '+p.P+'. Сначала найди одну сторону, затем высоту к ней.',
 rhombAreaDist:p=>'Расстояние от центра до стороны равно '+fmt(p.dist)+'. Сравни его с полной высотой между двумя параллельными сторонами.',
 rhombPerpDiag:()=>'Проведи вторую диагональ. Она перпендикулярна первой. Найди угол между ней и данным перпендикуляром.',
 rhombHeightBigDiag:()=>'Найди острый угол ромба. Большая диагональ делит его пополам. Как перейти от угла со стороной к углу с высотой?',
 rhombSideSmallDiag:()=>'Меньшая диагональ выходит из вершины тупого угла. Найди этот угол по известному острому.',
 rhombHeightSegments:p=>'В прямоугольном треугольнике гипотенуза равна '+p.a+'. Найди проекцию стороны на основание через косинус угла '+p.ang+'°.',
 parTrapDAEC:()=>'Отдели треугольник CBE. Сравни основание BE со стороной AB и проведи к ним общую высоту из C.',
 parTriCBE:()=>'Возьми BE за основание треугольника. Как соотносятся BE и AB, если у фигур одна высота к прямой AB?',
 parDiagHalf:p=>'Определи, на какой диагонали лежит '+p.tgt+'. Какая из двух данных длин относится к ней?',
 parHeights:p=>'Возьми сторону '+p.s1+' за основание и раздели на неё площадь '+p.S+'. Как найти вторую высоту?',
 parAngle:()=>'Отметь угол, соседний с данным. Какую сумму дают эти углы при параллельных сторонах?',
 parDiagAngles:()=>'Перенеси один из углов вдоль AC с помощью параллельности сторон. Какие две части получились при одной вершине?',
 parBisector:()=>'Перенеси угол при BC к параллельной стороне AD. Какую часть угла A даёт биссектриса?',
 trapMid:()=>'Отметь оба основания. Нужна их полусумма. Для чего могла бы понадобиться высота, если бы спрашивали площадь?',
 trapArea:()=>'Отметь два параллельных основания. Начни с их полусуммы, затем найди высоту между ними.',
 trapIso:()=>'Выбери два угла при одной боковой стороне. Какова их сумма при параллельных основаниях?',
 trapSum:p=>'Углы при одной боковой стороне дают 180°. Значит, какие два равных угла дали сумму '+p.sum+'°?',
 trapRect:p=>'Отметь два прямых угла. Из суммы углов четырёхугольника вычти 90° дважды. Какая часть остатка приходится на известные '+p.given+'°?',
 trapDiagAO:()=>'Сравни треугольники AOD и COB. Найди вертикальные и накрест лежащие углы, затем запиши отношение AO к OC.',
 trapMidSeg:()=>'Раздели трапецию диагональю на два треугольника. В каком из них средняя линия соответствует большему основанию?',
 trapDiagFindC:()=>'Перенеси угол между AC и одним основанием к другому основанию. В какой вершине теперь известны обе части угла?',
 trapDiagBS:()=>'Собери два угла по разные стороны от AC при одной вершине. Определи, острый или тупой угол получился.',
 trapCutBase:()=>'Проведи вторую высоту к AD. Какие два крайних отрезка равны и какой из них входит в больший из данных отрезков?',
 trapDiag45h:()=>'Опусти высоту из конца диагонали. Какой отрезок основания равен высоте в получившемся треугольнике с углом 45°?',
 trap45Base:()=>'Опусти две высоты. Сравни каждый крайний отрезок большего основания с высотой в треугольнике с углом 45°.',
 trap45Area:()=>'Вычти меньшее основание из большего. Раздели разность поровну между краями. Что можно сказать о высоте при угле 45°?',
 trapBisector:()=>'Сравни углы A и D. Какую часть угла A составляет угол CAD? Рассмотри треугольник ACD.',
 trapDiagSmallBase:()=>'Начни с равных углов A и D. Вычти угол BAC из угла A. Как перенести оставшийся угол к основанию BC?',
 trapBDA:()=>'Сложи углы BDA и BDC при D. Какой угол треугольника ABD равен полученной сумме?',
 dist:()=>'Из одной точки иди по горизонтали, затем по вертикали к другой. Сосчитай клетки на двух катетах.',
 midBC:()=>'Отметь середину BC. До неё от A сосчитай отдельно горизонтальный и вертикальный шаги.',
 leg:()=>'Найди вершину с прямым углом. Сосчитай клетки вдоль двух сторон, которые из неё выходят.',
 rhombDiag:()=>'Соедини противоположные вершины ромба. Сосчитай клетки вдоль обеих диагоналей и выбери большую.',
 midTri:()=>'Найди на сетке сторону AC и сосчитай её длину. Какая доля этой длины приходится на среднюю линию?',
 midTrap:()=>'Найди на сетке две параллельные стороны и сосчитай клетки по каждой. Нужна полусумма этих длин.',
 areaTri:()=>'Выбери сторону на линии сетки. Сосчитай её длину и расстояние до противоположной вершины по перпендикуляру.',
 areaPar:()=>'Выбери основание на линии сетки. Сосчитай ряды клеток до параллельной стороны.',
 areaRhomb:()=>'Проведи обе диагонали ромба и сосчитай их длины в клетках. Какую долю их произведения даёт площадь?',
 areaTrap:()=>'Сосчитай длины параллельных сторон. Затем сосчитай ряды клеток между ними по перпендикуляру.',
 areaFig:()=>'Проведи разрез по сетке от внутреннего угла фигуры до края. Удобно ли считать получившиеся прямоугольники по рядам?',
 tanA:()=>'Опусти из B перпендикуляр на луч OA. Сосчитай вертикальные клетки. Какой катет будет в знаменателе?',
 segAB:()=>'Отметь треугольник над AB. Сосчитай его высоту от вершины до AB, затем высоту всего треугольника.',
 segCmp:()=>'Сосчитай отдельно клетки от M до C и от A до M. Какой из отрезков нужно делить на другой?',
 circRatio:()=>'Найди квадраты радиусов по клеткам. Для наклонного радиуса сложи квадраты двух шагов. Как сократится π в отношении площадей?'
};


function current(){
 if(page===16&&typeof trTask!=='undefined'&&trTask)return{key:trTask.k,text:trTask.text,law:trTask.sub.law,ref:trTask.sub.ref,shape:'',task:trTask};
 if(page===17&&typeof CUR!=='undefined'&&CUR)return{key:CUR.key,text:CUR.text,law:CUR.law,ref:CUR.ref,shape:CUR.topic,task:CUR};
 if(page===18&&typeof TR!=='undefined'&&TR.task)return{key:TR.task.sub,text:TR.task.text,law:typeof SUBS!=='undefined'&&SUBS[TR.task.sub]?SUBS[TR.task.sub].law:'',ref:TR.task.ref,shape:TR.task.ref==='midtrap'||TR.task.ref==='strap'?'trap':'',task:TR.task};
 return null;
}
// Keep the key mapping independent of the DOM. The shared board also uses
// it to validate incoming controls for the next task before changing pages.
const bySubtype={
 16:{
  insCen:['circleAngle',['inscribed_angles'],[]],
  twoDiam:['twoDiam',['isosceles','adjacent_vertical'],[]],
  diamMON:['radii',['isosceles','triangle_angles'],[]],
  diamsPair:['diameterPair',['inscribed_angles','adjacent_vertical'],[]],
  mnDiam:['sameArc',['inscribed_angles','triangle_angles'],[]],
  diamTri:['diameter',['inscribed_angles','triangle_angles'],[]],
  diamPif:['diameter',['inscribed_angles','pythagoras'],['pythagoras']],
  cyclQuad:['cyclic',['inscribed_angles','circumcircle'],[]],
  cyclTrap:['cyclicTrap',['inscribed_angles','isosceles_trapezoid'],[]],
  eqR2a:['equilateral',['regular_polygon'],['equilateral-triangle']],
  eqDist2a:['equilateral',['regular_polygon'],['equilateral-triangle']],
  sqR2a:['squareAround',['square','circumcircle'],['pythagoras']],
  sinR:['sine',['circumcircle','trigonometry'],['sine-cosine']],
  sqMidO:['midSquare',['square','pythagoras'],['pythagoras']],
  rectDiag:['rectCircle',['rectangle','trigonometry'],['trig-values']],
  sqCircum:['squareIncircle',['square','incircle'],[]],
  trapH:['incircle',['incircle','tangent'],[]],
  Spr:['triangleIncircle',['incircle_area','triangle_area'],['triangle-area']],
  sqInD:['squareIncircle',['square','incircle'],[]],
  sqInR:['squareIncircle',['square','incircle'],[]],
  eqA2r:['equilateral',['regular_polygon'],['equilateral-triangle']],
  eqR2h:['equilateral',['regular_polygon'],['equilateral-triangle']],
  eqR2aIn:['equilateral',['regular_polygon'],['equilateral-triangle']],
  tanQuad:['tangentSides',['tangent','incircle'],[]],
  tanTrap:['tangentSides',['tangent','incircle'],[]],
  rhombR:['rhombIncircle',['rhombus','trigonometry'],['pythagoras']],
  tanExt:['tangent',['tangent'],[]],
  twoTan:['tangentAngle',['tangent','isosceles','polygon_angles'],['polygon-angles']],
  chordDist:['chord',['equal_chords','pythagoras'],['pythagoras']],
  secTan:['secant',['triangle_similarity','tangent'],[]],
  chordsX:['power',['triangle_similarity','inscribed_angles'],[]],
  tanChord:['tangentChord',['tangent','inscribed_angles'],[]],
  rtHyp45:['right45',['isosceles','triangle_area'],['triangle-area']]
 },
 17:{
  sqDiag:['square',['square','pythagoras'],['pythagoras']],
  sqAreaSide:['square',['square','pythagoras'],['pythagoras']],
  sqAreaPerim:['square',['square','pythagoras'],['pythagoras']],
  rectDiagAngle:['diagonal',['rectangle','isosceles'],[]],
  rectDiagBO:['diagonal',['rectangle'],[]],
  rhombAngle:['rhombAngles',['rhombus','angle_bisector'],[]],
  rhombACD:['rhombAngles',['rhombus','angle_bisector'],[]],
  rhombHeight:['rhombHeight',['rhombus_area','trigonometry'],['rhombus-area','trig-values']],
  rhombAreaDiag:['rhombArea',['rhombus_area'],['rhombus-area']],
  rhombAreaPerim:['rhombHeight',['rhombus_area','trigonometry'],['rhombus-area','trig-values']],
  rhombAreaDist:['rhombHeight',['rhombus_area','trigonometry'],['rhombus-area','trig-values']],
  rhombPerpDiag:['rhombAngles',['rhombus','angle_bisector'],[]],
  rhombHeightBigDiag:['rhombAngles',['rhombus','angle_bisector'],[]],
  rhombSideSmallDiag:['rhombAngles',['rhombus','angle_bisector'],[]],
  rhombHeightSegments:['rhombSegments',['rhombus','trigonometry'],['trig-values']],
  parTrapDAEC:['parPart',['triangle_area','parallelogram_area'],['triangle-area','parallelogram-area']],
  parTriCBE:['parPart',['triangle_area','parallelogram_area'],['triangle-area','parallelogram-area']],
  parDiagHalf:['parDiagonal',['parallelogram'],[]],
  parHeights:['area',['parallelogram_area'],['parallelogram-area']],
  parAngle:['angles',['parallelogram'],[]],
  parDiagAngles:['parSplit',['parallelogram','parallel_angles'],[]],
  parBisector:['parBisector',['parallel_angles','angle_bisector'],[]],
  trapMid:['midline',['trapezoid_midline'],['midlines']],
  trapArea:['area',['trapezoid_area'],['trapezoid-area']],
  trapIso:['trapezoidAngles',['isosceles_trapezoid'],[]],
  trapSum:['trapezoidAngles',['isosceles_trapezoid'],[]],
  trapRect:['rightTrap',['polygon_angles','parallel_angles'],['polygon-angles']],
  trapDiagAO:['trapRatio',['triangle_similarity','parallel_angles'],[]],
  trapMidSeg:['trapezoidMidSegments',['triangle_midline','trapezoid_midline'],['midlines']],
  trapDiagFindC:['trapDiagonal',['isosceles_trapezoid','parallel_angles'],[]],
  trapDiagBS:['trapDiagonal',['isosceles_trapezoid','parallel_angles'],[]],
  trapCutBase:['trapProjection',['isosceles_trapezoid'],[]],
  trapDiag45h:['trapDiag45',['isosceles_trapezoid','isosceles'],[]],
  trap45Base:['trapLeg45',['isosceles_trapezoid','trapezoid_area'],['trapezoid-area']],
  trap45Area:['trapLeg45',['isosceles_trapezoid','trapezoid_area'],['trapezoid-area']],
  trapBisector:['trapBisector',['isosceles_trapezoid','angle_bisector'],[]],
  trapDiagSmallBase:['trapDiagonal',['isosceles_trapezoid','parallel_angles'],[]],
  trapBDA:['trapBD',['isosceles_trapezoid','triangle_angles'],[]]
 },
 18:{
  dist:['gridLength',['pythagoras'],['pythagoras']],
  midBC:['gridMid',['pythagoras'],['pythagoras']],
  leg:['gridLegs',['right_triangle'],[]],
  rhombDiag:['diagonal',['rhombus'],[]],
  midTri:['midline',['triangle_midline'],['midlines']],
  midTrap:['midline',['trapezoid_midline'],['midlines']],
  areaTri:['gridArea',['triangle_area'],['triangle-area']],
  areaPar:['area',['parallelogram_area'],['parallelogram-area']],
  areaRhomb:['rhombArea',['rhombus_area'],['rhombus-area']],
  areaTrap:['area',['trapezoid_area'],['trapezoid-area']],
  areaFig:['gridCells',['equal_area'],[]],
  tanA:['gridTangent',['trigonometry'],['trig-values']],
  segAB:['gridSimilar',['triangle_similarity','parallel_angles'],[]],
  segCmp:['gridParts',['segment_lengths'],[]],
  circRatio:['gridCircles',['circle_length_area','similarity_area'],['circle']]
 }
};
// Homework and boards persist v1 packets. Their details and zoom arrays
// also depend on the order and number of reference cards, not just on kind.
// Keep this original mapping separate from the public study catalogue.
const refs16={insc:['circleAngle',['inscribed_angles'],[]],radiso:['circleAngle',['isosceles','circle_definition'],[]],cyclq:['cyclic',['inscribed_angles','circumcircle'],[]],reg:['regular',['regular_polygon'],['equilateral-triangle']],sinr:['sine',['circumcircle','trigonometry'],['sine-cosine']],chord:['chord',['equal_chords','pythagoras'],['pythagoras']],spr:['incircle',['incircle','triangle_area'],['triangle-area']],tangq:['tangent',['tangent','incircle'],[]],tang:['tangent',['tangent'],[]],power:['power',['triangle_similarity','inscribed_angles'],[]]};
const refs17={sqf:['square',['square','pythagoras'],['pythagoras']],rectd:['diagonal',['rectangle','pythagoras'],['pythagoras']],rhombprop:['diagonal',['rhombus'],[]],parprop:['angles',['parallelogram'],[]],parallel:['angles',['parallel_angles'],[]],anglesum:['angles',['polygon_angles'],['polygon-angles']],isotri:['isosceles',['isosceles'],[]],isotrap:['trapezoidAngles',['isosceles_trapezoid'],[]],simtri:['ratio',['triangle_similarity'],[]],spar:['area',['parallelogram_area'],['parallelogram-area']],srhomb:['diagonal',['rhombus_area'],['rhombus-area']],strap:['area',['trapezoid_area'],['trapezoid-area']]};
const refs18={pyth:['gridLength',['pythagoras'],['pythagoras']],midtri:['midline',['triangle_midline'],['midlines']],midtrap:['midline',['trapezoid_midline'],['midlines']],stri:['gridArea',['triangle_area'],['triangle-area']],spar:['area',['parallelogram_area'],['parallelogram-area']],srhomb:['diagonal',['rhombus_area'],['rhombus-area']],strap:['area',['trapezoid_area'],['trapezoid-area']],tan:['gridLength',['trigonometry'],['pythagoras','trig-values']],sim:['ratio',['triangle_similarity'],[]],circ:['ratio',['circle_length_area','similarity_area'],['circle']],cells:['gridArea',['equal_area','triangle_area'],['triangle-area']]};
function boardConfig(info){if(page===16&&info.key==='sqCircum')return ['squareIncircle',['square','incircle'],[]];if(page===17&&info.key==='trapMidSeg')return ['trapezoidMidSegments',['triangle_midline','trapezoid_midline'],['midlines']];if(page===16&&info.key==='tanChord')return ['tangentChord',['tangent','inscribed_angles'],[]];if(info.ref==='srhomb'&&((page===17&&info.key==='rhombAreaDiag')||(page===18&&info.key==='areaRhomb')))return ['rhombArea',['rhombus_area'],['rhombus-area']];if(page===17&&['rhombHeight','rhombAreaPerim','rhombAreaDist'].includes(info.key))return ['rhombHeight',['rhombus_area','trigonometry'],['rhombus-area','trig-values']];return (page===16?refs16:page===17?refs17:refs18)[info.ref]||['gridLength',['pythagoras'],['pythagoras']];}
function config(info){return global.OgeGeometryBoardMode===true?boardConfig(info):bySubtype[page]?.[info.key];}

function answerInstruction(info){
 const d=doc.createElement('div');d.innerHTML=info.text;
 for(const fraction of all('.frac',d)){
  const [top,bottom]=fraction.children;
  if(top&&bottom)fraction.textContent=top.textContent+'/'+bottom.textContent;
 }
 const text=d.textContent;
 if(info.key==='parHeights')return 'Найди обе высоты. Запиши '+(info.task.p.q==='big'?'большую':'меньшую')+' из них.';
 if(isLengthPair(info.task))return 'Запиши две длины по возрастанию, подряд без пробелов. Используй только цифры.';
 const sentences=text.split(/(?<=[.!?])\s+/);let ask=sentences.filter(s=>/найд|определ|вычисл|чему рав|во сколько раз/i.test(s)).pop()||'Найди величину, которую спрашивают в условии.';
 ask=ask.replace(/^.*?(?=Найдите|Найди|Определите|Вычислите)/,'').trim();
 const unit=/ответ.{0,10}градус/i.test(text)?' Запиши число градусов без значка °.':/площад/i.test(ask)?' Запиши числовое значение площади в единицах условия.':/отношени|тангенс|косинус|синус/i.test(ask)?' Запиши число.':' Запиши число в единицах условия.';
 return ask+unit;
}
function preserveDraft(input,identity){
 const stored=memories.get(identity);if(stored!=null&&!input.value)input.value=stored;
 input.addEventListener('input',()=>{memories.set(identity,input.value);if(memories.size>100)memories.delete(memories.keys().next().value);});
}
function references(host,topics,crops){
 if(global.OgeCourseReference){global.OgeCourseReference.topicCards(host,topics);global.OgeCourseReference.sheetCards(host,crops);}
 else{const p=el('p','Справочные материалы: '),a=el('a','официальная страница ФИПИ');a.href='https://fipi.ru/oge/demoversii-specifikacii-kodifikatory';a.target='_blank';a.rel='noopener';p.append(a);host.append(p);}
}
function enhance(){
 const panel=q('#courseHintPanel'),toggle=q('#courseHintToggle'),input=q(page===18?'#ansIn':'#ans'),info=current();
 if(!panel||!toggle||!input||!info||!config(info)||panel.dataset.geometryReady)return;
 panel.dataset.geometryReady='1';doc.body.classList.add('ocg-page');
 const identity=page+'|'+info.key+'|'+info.text;
 if(isLengthPair(info.task))input.inputMode='numeric';
 input.setAttribute('aria-label',answerInstruction(info));preserveDraft(input,identity);
 const prompt=el('label',answerInstruction(info),'ocg-answer-label');prompt.htmlFor=input.id;input.parentElement.before(prompt);
 const [kind,topics,crops]=config(info),explore=details('Дополнительно: попробовать на других числах');explore.dataset.geometryDiscovery='1';model(explore,kind,info.shape,global.OgeGeometryBoardMode===true?info.key:null);panel.append(explore);
 const applied=details('Какое правило здесь пригодится?');
 const move=el('p',actions[info.key](info.task.p),'ocg-first-move');
 const heading=q('h3',panel);
 if(heading)heading.after(move);else panel.prepend(move);
 if(info.law){const law=el('div',null,'ocg-law');law.innerHTML=info.law;applied.append(law);}
 panel.insertBefore(applied,explore);
 const referenceBox=el('section',null,'ocg-reference-box');references(referenceBox,topics,crops);panel.append(referenceBox);
 const returnButton=button('Вернуться к моему ответу',()=>{if(!panel.hidden)toggle.click();input.focus();});panel.append(returnButton);
 const update=()=>toggle.textContent=panel.hidden?'Разобрать по шагам':'Скрыть объяснение';toggle.addEventListener('click',update);update();
 // Same-page references must not replace the task or discard its typed answer.
 const main=q('#main');if(main&&!main.dataset.geometryReferences){main.dataset.geometryReferences='1';main.addEventListener('click',event=>{const link=event.target.closest('.refcall,[data-act="ref"],#toRef2,#toSheet2');if(!link||!q('#courseHintPanel'))return;event.preventDefault();event.stopImmediatePropagation();const live=q('#courseHintPanel');if(live.hidden)q('#courseHintToggle').click();const box=q('.ocg-reference-box',live);if(box){all('details',box).forEach(d=>d.open=true);box.scrollIntoView?.({block:'nearest'});q('summary',box)?.focus();}},true);}
 for(const figure of all('#main .diagram,#main .fig,#main .figwrap')){if(figure.closest('#courseHintPanel'))continue;figure.classList.add('ocg-primary-figure');
  const svg=q('svg',figure);if(svg){const vb=(svg.getAttribute('viewBox')||'0 0 440 290').split(/\s+/).map(Number),fonts=all('text',svg).map(t=>+t.getAttribute('font-size')).filter(n=>n>0),smallest=fonts.length?Math.min(...fonts):18;svg.style.width=Math.max(440,vb[2]*Math.max(1,18/smallest))+'px';svg.style.maxWidth='none';}
  figureNavigation(figure,'Чертёж к условию');
 }
 doc.documentElement.dataset.ogeGeometry='ready';
}
function lesson15(){
 const article=q('article.task'),figure=q('.diagram'),hint=q('#hintPanel');if(!article||!figure||!hint)return;
 doc.body.classList.add('ocg-page');
 // The given diagram is part of the task. The explanation stays in the help.
 const originalCaption=q('figcaption',figure);if(originalCaption)q('.hint-body',hint).prepend(originalCaption);
 const relation=q('.fig-sum',figure);if(relation)relation.remove();hint.before(figure);figure.classList.add('ocg-primary-figure');figureNavigation(figure,'Чертёж к условию');
 const form=el('div',null,'ocg-lesson-answer'),lab=el('label','Чему равен внешний угол при вершине C? Запиши число градусов без значка °.','ocg-answer-label'),input=el('input'),fb=el('p',null,'ocg-feedback');input.id='ocg15-answer';input.inputMode='decimal';input.autocomplete='off';lab.htmlFor=input.id;fb.setAttribute('role','status');
 const check=button('Проверить',()=>{
  const value=input.value.trim().replace(',','.');
  if(!/^\d+(?:\.\d+)?$/.test(value)){fb.textContent='Запиши число градусов, например 25.';return;}
  const n=Number(value);
  if(/^0*38(?:\.0+)?$/.test(value))fb.textContent='Верно. Проверка по чертежу: 142° + 38° = 180°.';
  else if(n===142)fb.textContent='142° — внутренний угол ACB. Посмотри по другую сторону луча CB. Сколько градусов осталось до 180°?';
  else if(n===180)fb.textContent='180° — весь развёрнутый угол ACD. Какая его часть останется после вычитания угла ACB?';
  else if(n===322)fb.textContent='Ты сложил 180° и 142°. Но угол ACB уже входит в развёрнутый угол ACD. Как найти оставшуюся часть?';
  else if(n===0||n>=90)fb.textContent='Внутренний угол тупой. Смежный с ним угол должен быть больше 0° и меньше 90°. Сколько не хватает до 180°?';
  else fb.textContent='Прибавь свой ответ к 142°. Получается ли ровно 180°?';
 });
 input.addEventListener('input',()=>{fb.textContent='';});
 input.addEventListener('keydown',e=>{if(e.key==='Enter')check.click();});form.append(lab,input,check,fb);hint.before(form);preserveDraft(input,'15|external142');
 const explore=details('Проверить на подвижной модели?');explore.dataset.geometryDiscovery='1';model(explore,'adjacent');q('.hint-body',hint).prepend(explore);
 const ref=el('section',null,'ocg-reference-box');references(ref,['adjacent_vertical','triangle_exterior'],[]);q('.hint-body',hint).append(ref,button('Вернуться к моему ответу',()=>{hint.open=false;input.focus();}));
 const summary=q('summary',hint);hint.addEventListener('toggle',()=>summary.textContent=hint.open?'Убрать подсказку':'Хочешь подсказку?');
 doc.documentElement.dataset.ogeGeometry='ready';
}
if(page===15)lesson15();
else{if(page===18&&typeof drawTrain==='function'){const native=drawTrain;drawTrain=function(){const result=native.apply(this,arguments);enhance();return result;};}else if(typeof renderTrain==='function'){const native=renderTrain;renderTrain=function(){const result=native.apply(this,arguments);enhance();return result;};}enhance();}
// Only semantic controls are shared; figures and explanatory text are rebuilt locally.
function activeModel(){return q('#courseHintPanel [data-geometry-model]');}
function modelState(host){
 if(!host)return null;
 return {kind:host.dataset.geometryModel,open:host.open===true,controls:Object.fromEntries(all('[data-geometry-control]',host).map(input=>[input.dataset.geometryControl,+input.value])),toggles:all('.ocg-controls button[aria-pressed]',host).map(b=>b.getAttribute('aria-pressed')==='true')};
}
function validateModelState(state,host){
 if(!host)return state===null;
 if(!state||typeof state!=='object'||Array.isArray(state)||Object.keys(state).sort().join(',')!=='controls,kind,open,toggles'||state.kind!==host.dataset.geometryModel||typeof state.open!=='boolean')return false;
 if(!state.controls||typeof state.controls!=='object'||Array.isArray(state.controls)||!Array.isArray(state.toggles))return false;
 const inputs=all('[data-geometry-control]',host),keys=inputs.map(i=>i.dataset.geometryControl).sort(),given=Object.keys(state.controls).sort();
 if(keys.join(',')!==given.join(','))return false;
 for(const input of inputs){const value=state.controls[input.dataset.geometryControl],min=+input.min,max=+input.max,step=+input.step||1;if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max||Math.abs((value-min)/step-Math.round((value-min)/step))>1e-7)return false;}
 const toggles=all('.ocg-controls button[aria-pressed]',host);return state.toggles.length===toggles.length&&state.toggles.every(v=>typeof v==='boolean');
}
function captureState(){return modelState(activeModel());}
function validateState(state,expected){
 if(expected===undefined)return validateModelState(state,activeModel());
 if(!expected||typeof expected.kind!=='string'||!Object.prototype.hasOwnProperty.call(captions,expected.kind))return false;
 // A detached model supports validating the next task before any current state changes.
 return validateModelState(state,model(el('details'),expected.kind,expected.shape));
}
function applyState(state){
 const host=activeModel();if(!validateModelState(state,host))return false;if(!host)return true;
 for(const input of all('[data-geometry-control]',host)){const value=state.controls[input.dataset.geometryControl];if(+input.value!==value){input.value=String(value);input.dispatchEvent(new global.Event('input',{bubbles:true}));}}
 all('.ocg-controls button[aria-pressed]',host).forEach((b,i)=>{if((b.getAttribute('aria-pressed')==='true')!==state.toggles[i])b.click();});
 if(host.open!==state.open)host.open=state.open;
 return true;
}
global.OgeGeometryDiscovery={config,answerInstruction,model,enhance,captureState,validateState,applyState};
})(window);
