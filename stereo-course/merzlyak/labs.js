/* Independent experiments. Distances in the drawing live in model coordinates.
   Rotation changes only the projection, never the data or the computed answer. */
(function(root) {
'use strict';
const {cos,sin,sqrt,PI,abs,hypot}=Math, rad=PI/180;
const lab=(title,param,min,max,step,start,ask,yes,no,explain)=>({title,param,min,max,step,start,ask,yes,no,explain});
const labs={
  skew:lab('Мимо друг друга','Высота второй прямой',0,5,1,3,
    'Сверху кажется, что прямые пересекаются. Достаточно ли для пересечения совпадения их проекций в одной точке?',
    'Нужно сравнить ещё и высоты','Да, общей точки проекций достаточно','Общая точка у самих прямых появится, только когда высота второй прямой станет нулевой.'),
  multiple:lab('Длина и направление','Множитель k',-3,3,.5,1.5,
    'Вектор b равен k · a. При каком k вектор b окажется противоположным вектору a?',
    'При k = −1','При любом отрицательном k','Отрицательный знак отвечает за направление. У противоположных векторов длины тоже должны совпасть.'),
  prismCircle:lab('Призма в цилиндре','Число сторон основания',3,10,1,4,
    'Вид сверху. В цилиндр радиуса 5 вписали правильную призму. Как изменится сторона основания при переходе от квадрата к шестиугольнику?',
    'Станет короче','Станет длиннее','Радиус тот же, а центральный угол меньше. Ему соответствует более короткая хорда.'),
  circum:lab('Цилиндр внутри шара','Половина высоты',1,4.5,.5,2,
    'В шар радиуса 5 вписан цилиндр. Каков радиус основания при высоте 6? Посмотри на осевое сечение.',
    '4','3','У прямоугольника половина диагонали равна радиусу шара. Половина высоты и радиус основания образуют катеты.'),
  incircle:lab('Шар внутри конуса','Высота конуса',2,8,1,5,
    'В осевом сечении конуса с радиусом основания 3 вписана окружность. Что произойдёт с её радиусом при увеличении высоты?',
    'Он вырастет','Он останется равным 3','Радиус основания постоянен. Чем круче боковые стороны треугольника, тем больше места для окружности у основания.'),
  growth:lab('Как растёт шар','Радиус',1,5,.5,1.5,
    'Радиус шара увеличили вдвое. Какой множитель получится у площади поверхности и у объёма?',
    'У площади 4, у объёма 8','У обеих величин 4','Квадрат радиуса в формуле площади и куб радиуса в формуле объёма дают разные множители.'),
  cube:lab('Срез куба','Путь по диагонали, %',10,90,5,20,
    'Плоскость перпендикулярна диагонали куба. Какое сечение получится, когда плоскость пройдёт через центр?',
    'Шестиугольник','Треугольник','В середине пути плоскость уже пересекает все шесть граней. На каждой из них появляется одна сторона.'),
  sphere:lab('Круг внутри шара','Расстояние от центра',0,5,.5,2,
    'Радиус шара равен 5. Что станет с радиусом сечения, если отодвигать плоскость от центра?',
    'Уменьшится до нуля','Останется равным 5','Радиус шара образует гипотенузу. При росте одного катета другой убывает. В пределе остаётся точка.'),
  cylinder:lab('Вертикальный разрез','Отступ от оси',0,4,.5,1,
    'Плоскость перпендикулярна основанию цилиндра радиуса 5. В каком сечении ширина наибольшая?',
    'Через ось','У самой боковой поверхности','Ширина прямоугольника равна хорде. Самая длинная хорда основания проходит через центр.'),
  cone:lab('Конус в конусе','Высота среза от основания',0,8,1,3,
    'Конус высоты 8 пересекли посередине параллельно основанию. Какую долю площади основания составляет площадь сечения?',
    'Одна четверть','Половина','На половине высоты радиус уменьшается вдвое. В формулу площади он входит в квадрате.'),
  frustum:lab('Разные радиусы','Верхний радиус',1,5,1,2,
    'Нижний радиус 6, высота 4. Как меняется образующая при увеличении верхнего радиуса до 5?',
    'Укорачивается','Удлиняется','В прямоугольном треугольнике один катет постоянен, другой равен разности радиусов.'),
  pyramid:lab('Параллельно основанию','Высота среза',0,6,.5,0,
    'В пирамиде высоты 6 сдвинь сечение с основания на высоту 3. Как изменится периметр?',
    'Уменьшится вдвое','Уменьшится вчетверо','Каждое ребро маленькой пирамиды уменьшилось вдвое, поэтому сумма сторон тоже уменьшилась вдвое.'),
  tetra:lab('Срез тетраэдра','Высота среза',0,6,.5,3,
    'Плоскость между основанием и вершиной остаётся параллельной основанию. Может ли сечение стать четырёхугольником?',
    'Нет, пересечены три ребра','Да, ближе к основанию','Плоскость встречает только три ребра из верхней вершины. Четвёртая точка на ребре основания здесь невозможна.'),
  frustumPyramid:lab('Подобные квадраты','Сторона верхнего квадрата',1,5,.5,4,
    'У правильной усечённой пирамиды нижняя сторона равна 6. При какой верхней стороне площади оснований относятся как 4 к 1?',
    'При 3','При 1,5','Отношение площадей квадратов равно квадрату отношения сторон.'),
  box:lab('Диагональ коробки','Высота',1,8,1,4,
    'Основание имеет стороны 3 и 4. Чему равна пространственная диагональ при высоте 5?',
    '5√2','10','Сначала вычисли диагональ основания. Вместе с высотой она образует два перпендикулярных катета.'),
  prism:lab('Призма и её высота','Высота',1,8,1,4,
    'Основание призмы остаётся тем же. Что произойдёт с объёмом при удвоении высоты?',
    'Вырастет вдвое','Вырастет в восемь раз','Меняется только одна длина. Объём равен произведению неизменной площади основания и высоты.'),
  plane:lab('Точка и плоскость','Высота точки',0,5,1,3,
    'Точка движется по прямой, перпендикулярной плоскости. Когда через неё и прямую в плоскости пройдёт сама эта плоскость?',
    'Когда высота равна нулю','При любой высоте','Все точки прямой уже в плоскости. Для третьей точки нужно проверить, лежит ли она в этой же плоскости. Основание перпендикуляра здесь вне прямой.'),
  axes:lab('Три координаты','Координата z',0,6,1,2,
    'У точки P координаты (3, 4, z). Какое расстояние от P до начала координат наименьшее?',
    '5','0','Проекция точки на плоскость xy неподвижна и удалена от начала на 5. Длина OP меньше 5 быть не может.'),
  vectors:lab('Сумма двух векторов','Угол между векторами',0,180,15,60,
    'Длины двух векторов равны 4 и 3. При каком угле длина их суммы наименьшая?',
    'При 180°','При 90°','При противоположных направлениях один вектор частично компенсирует другой. Перпендикулярные векторы дают диагональ прямоугольника.'),
  dot:lab('Знак скалярного произведения','Угол между векторами',0,180,15,60,
    'Когда скалярное произведение ненулевых векторов отрицательно?',
    'При угле больше 90°','При угле меньше 90°','Модули положительны. Знак произведения определяет косинус угла.'),
  projection:lab('Тень прямоугольника','Наклон к плоскости',0,90,5,40,
    'Площадь прямоугольника равна 24. Какова площадь его ортогональной проекции при наклоне 60°?',
    '12','6','Сторона вдоль оси поворота сохраняет длину. Вдвое сокращается только поперечный размер.'),
  dihedral:lab('Линейный угол','Угол между полуплоскостями',15,165,15,60,
    'Угол между полуплоскостями равен 120°. Под каким углом пересекаются их плоскости?',
    '60°','120°','У пересекающихся плоскостей выбирают меньший из смежных углов. Линейный угол выбранного двугранного угла может быть тупым.'),
  angle:lab('Наклонная и проекция','Высота над плоскостью',1,7,1,3,
    'Проекция наклонной равна 4. При какой высоте угол между прямой и плоскостью равен 45°?',
    'При 4','При 2','Тангенс угла равен отношению высоты к длине проекции. Для 45° катеты равны.'),
  triangle:lab('Одна высота, разные треугольники','Положение вершины',-2,8,1,2,
    'Вершина движется параллельно основанию. Что происходит с площадью при выходе основания высоты за сторону?',
    'Площадь сохраняется','Площадь уменьшается','Расстояние до прямой основания постоянно. Высота может падать на продолжение стороны.'),
  circle:lab('Расстояние до хорды','Отступ от центра',0,4,.5,2,
    'Радиус окружности 5. На расстоянии 3 от центра проведена хорда. Какова её длина?',
    '8','4','Перпендикуляр из центра делит хорду пополам. По теореме Пифагора получишь только одну половину.')
};
// A forecast is checked only after the pupil has actually seen the relevant configuration.
const experiments={
  skew:[0,'Опусти вторую прямую до высоты 0.'],
  multiple:[-1,'Проверь k = −1 и сравни длины стрелок.'],
  prismCircle:[6,'Увеличь число сторон с 4 до 6.'],
  circum:[3,'Поставь половину высоты 3.'],
  incircle:[8,'Увеличь высоту с 5 до 8.'],
  growth:[3,'Удвой радиус с 1,5 до 3.'],
  cube:[50,'Проведи плоскость через середину диагонали, на отметке 50 %.'],
  sphere:[5,'Увеличь расстояние до 5. Проследи, как окружность стягивается в точку.'],
  cylinder:[0,'Доведи сечение до оси. Для этого убери отступ.'],
  cone:[4,'Подними сечение на высоту 4.'],
  frustum:[5,'Увеличь верхний радиус до 5.'],
  pyramid:[3,'Передвинь сечение на высоту 3.'],
  tetra:[5,'Подними плоскость до высоты 5. Проследи, по каким рёбрам движутся вершины сечения.'],
  frustumPyramid:[3,'Уменьши верхнюю сторону до 3. Сравни площади оснований.'],
  box:[5,'Увеличь высоту до 5.'],
  prism:[8,'Удвой высоту с 4 до 8.'],
  plane:[0,'Опусти точку до высоты 0.'],
  axes:[0,'Уменьши координату z до 0.'],
  vectors:[180,'Разверни векторы в противоположные стороны. Угол должен стать равным 180°.'],
  dot:[120,'Проверь знак при угле 120°.'],
  projection:[60,'Наклони прямоугольник на 60°.'],
  dihedral:[120,'Раскрой двугранный угол до 120°.'],
  angle:[4,'Проверь высоту 4. Сравни катеты.'],
  triangle:[8,'Сдвинь вершину вправо до отметки 8.'],
  circle:[3,'Выставь отступ 3.']
};
for(const [kind,[target,instruction]] of Object.entries(experiments))Object.assign(labs[kind],{target,instruction});
const sub=(a,b)=>a.map((x,i)=>x-b[i]),plus=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k);
const dot=(u,v)=>u.reduce((a,x,i)=>a+x*v[i],0);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=a=>mul(a,1/(hypot(...a)||1));
const fmt=x=>Number(x.toFixed(2)).toLocaleString('ru-RU',{maximumFractionDigits:2});
const measure=(name,x)=>name+(abs(Math.round(x*100)-x*100)<1e-8?' = ':' ≈ ')+fmt(x);
const ink='#173952',blue='#116883',red='#bb3c24',gold='#ffae54',sea='#098678';
const ring=(n,r,z,shift=0)=>Array.from({length:n},(_,i)=>[r*cos(i*2*PI/n+shift),r*sin(i*2*PI/n+shift),z]);
function drawing(kind,t,yaw=-33){
  const flat=['dot','vectors','circle','triangle','multiple','prismCircle','circum','incircle','growth'].includes(kind);
  let az=yaw*rad,el=.42;
  if(kind==='sphere')az=0;
  const c=cos(az),s=sin(az),h=sin(el),v=cos(el);
  const eye=[s*v,c*v,h];
  const camera=([x,y,z])=>flat?[x,-y]:[x*c-y*s,h*(x*s+y*c)-v*z];
  let center=[0,0,0],scale=22;
  const point=a=>{
    const [x,y]=camera(sub(a,center));
    return [220+x*scale,151+y*scale];
  };
  const body=[],marks=[],labels=[];
  const attr=a=>a.map(n=>+n.toFixed(3)).join(',');
  const xy=a=>attr(point(a));
  function stroke(a,b,color=ink,dashed=false,w=2.2,extra=''){
    body.push('<path d="M'+xy(a)+' L'+xy(b)+'" stroke="'+color+'" stroke-width="'+w+'"'+(dashed?' stroke-dasharray="5 5"':'')+' '+extra+'/>');
  }
  function poly(p,fill,stroke='none',w=1){
    body.push('<polygon points="'+p.map(xy).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>');
  }
  function circle(a,r,fill,color='none'){
    const [x,y]=point(a);
    body.push('<circle cx="'+x+'" cy="'+y+'" r="'+r*scale+'" fill="'+fill+'" stroke="'+color+'" stroke-width="2"/>');
  }
  function pin(a,label,color=ink,dx=10,dy=-12){
    const [x,y]=point(a);
    if(label)labels.push({x,y,dx,dy,label,color});
    body.push('<circle cx="'+x+'" cy="'+y+'" r="4.7" stroke="white" stroke-width="1.6" fill="'+color+'"/>');
  }
  function square(o,a,b,dash=false){
    const u=sub(a,o),w=sub(b,o),size=Math.min(11/scale,hypot(...u)*.42,hypot(...w)*.42);
    if(size<.08)return;
    if(abs(dot(u,w))>1e-6)throw new Error('Non-orthogonal rays in '+kind);
    const p=plus(o,mul(unit(u),size)),q=plus(o,mul(unit(w),size));
    marks.push([p,plus(p,sub(q,o)),q,dash]);
  }
  function result(reading,reason){
    for(const [p,m,q,dash] of marks)body.push('<polyline data-right points="'+[p,m,q].map(xy).join(' ')+'" fill="none" stroke="'+ink+'" stroke-width="1.7"'+(dash?' stroke-dasharray="3 2"':'')+'/>');
    const used=[];
    for(const {x,y,dx,dy,label,color} of labels){
      const loc=[[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy],[0,22],[0,-20],[25,0],[-25,0]].map(([u,w])=>[x+u,y+w]);
      const [tx,ty]=loc.find(([a,b])=>a>=14&&a<425&&b>=16&&b<=292&&used.every(([xx,yy])=>abs(xx-a)>22||abs(yy-b)>20)&&labels.every(z=>hypot(a-z.x,b-z.y)>12))||loc[0];
      used.push([tx,ty]);
      body.push('<text x="'+tx+'" y="'+ty+'" text-anchor="middle" dy=".32em" fill="'+color+'">'+label+'</text>');
    }
    return {svg:body.join(''),reading,reason,flat:flat||kind==='sphere'};
  }
  function frame(p){
    const bounds=p.map(x=>camera(x)),x=bounds.map(a=>a[0]),y=bounds.map(a=>a[1]);
    scale=Math.min(343/(Math.max(...x)-Math.min(...x)||1),245/(Math.max(...y)-Math.min(...y)||1));
    const u=(Math.max(...x)+Math.min(...x))/2,w=(Math.max(...y)+Math.min(...y))/2;
    center=flat?[u,-w,0]:[u*c+w*h*s,-u*s+w*h*c,-w*v];
  }
  // Convex hull faces. An edge is visible if at least one adjacent face faces the viewer.
  function solid(P,faces,smooth=0){
    const ctr=mul(P.reduce(plus),1/P.length),edges=new Map(),facing=[];
    for(const F of faces){
      const [o,a,b]=F.map(i=>P[i]),normal=cross(sub(a,o),sub(b,o));
      const outward=unit(mul(normal,dot(sub(o,ctr),normal)<0?-1:1)),front=dot(outward,eye)>1e-9;
      facing.push({F,front,outward});
      if(front){
        const light=dot(outward,[-.64,.32,.69]);
        const color='hsla('+(180-8*light)+',51%,'+(72+14*light)+'%,'+(smooth?.87:.66)+')';
        poly(F.map(i=>P[i]),color,smooth?color:'none',.75);
      }
      F.forEach((j,i)=>{
        const l=F[(i+1)%F.length],key=[j,l].sort().join('-');
        if(!edges.has(key))edges.set(key,{a:j,b:l,count:0});
        if(front)edges.get(key).count++;
      });
    }
    for(const {a,b,count} of edges.values()){
      if(smooth && (a<smooth)!==(b<smooth) && count!==1)continue;
      if(smooth && !count && Math.min(a,b)%4>1)continue;
      stroke(P[a],P[b],count?ink:blue,!count&&!smooth,count?2.35:1.65);
    }
    return (a,b)=>facing.some(({front,outward,F})=>front&&[a,b].every(x=>abs(dot(sub(x,P[F[0]]),outward))<1e-7));
  }
  function hull(bottom,top,smooth=false){
    const n=bottom.length,F=[bottom.map((_,i)=>i)];
    if(top.length>1)F.push(top.map((_,i)=>i+n));
    for(let i=0;i<n;i++){const j=(i+1)%n;F.push(top.length===1?[i,j,n]:[i,j,j+n,i+n]);}
    return solid([...bottom,...top],F,smooth?n:0);
  }
  function cut(p,visible){
    poly(p,'#ffbe62aa');
    p.forEach((a,i)=>{
      const b=p[(i+1)%p.length],back=!visible(a,b);
      if(p.length>25 && back && i%4>1)return;
      stroke(a,b,red,back&&p.length<=25,3.2);
    });
    if(p.length<10)for(const x of p)pin(x,'',red);
  }
  const O=[0,0,0];
  if(kind==='skew'){
    const a=[-4,0,0],b=[4,0,0],p=[0,-4,t],q=[0,4,t],m=[0,0,t];
    frame([a,b,p,q,[0,0,5],O]);stroke(a,b,ink,false,3.4);stroke(p,q,red,false,3.4);
    stroke(O,m,blue,true);pin(O,t?'H':'H, M');pin(a,'a',ink,-14,-10);pin(q,'b',red);
    if(t){pin(m,'M',red);square(O,b,m);square(m,p,O);}else square(O,p,b);
    return result(t?'Скрещивающиеся прямые':'Пересекающиеся прямые',t?'Общий перпендикуляр HM имеет длину '+t+'. Поверни чертёж и проверь, почему проекции могут обманывать.':'Теперь прямые лежат в одной плоскости. Их общая точка — H.');
  }
  if(kind==='multiple'){
    scale=48;
    const a=[1,0,0],u=[0,-1,0],b=[t,-1,0];
    stroke(O,a,ink,false,4,'marker-end="url(#arrow)"');pin(O,'',ink);pin(a,'a',ink,8,-16);
    if(t)stroke(u,b,red,false,4,'marker-end="url(#sum)"');
    pin(u,'',red);pin(b,'b',red,9,16);
    return result(t===0?'Нулевой вектор':t>0?'Сонаправленные':'Противоположно направленные','Длина a равна 1. Длина b равна |k| = '+fmt(abs(t))+'.');
  }
  if(kind==='prismCircle'){
    const p=ring(t,5,0,PI/2-PI/t),a=p[0],b=p[1],m=mul(plus(a,b),.5);scale=24;
    circle(O,5,'#a8e0d6a3',ink);poly(p,'#f8bc66a6',blue,2.1);stroke(O,a);stroke(O,b);
    stroke(O,m,blue,true);square(m,O,a);stroke(a,b,red,false,3.5);pin(O,'O');pin(a,'A',red);pin(b,'B',red,-13,-12);
    return result(measure('Сторона AB',hypot(...sub(a,b))),'Радиус равен 5. Половина стороны равна 5 · sin(180° / '+t+').');
  }
  if(kind==='growth'){
    scale=24;
    const p=[t,0,0];circle(O,t,'url(#pearl)',ink);stroke(O,p,red,false,2.8);pin(O,'O');pin(p,'R',red);
    return result('Площадь · '+fmt(4*t*t)+'π',measure('Объём в единицах π',4*t*t*t/3)+'. Сравни при радиусах 1 и 2.');
  }
  if(kind==='circum'){
    const x=sqrt(25-t*t),P=[x,t,0],H=[0,t,0],q=[-x,-t,0],B=[x,-t,0];
    scale=24;circle(O,5,'#a8e0d6a3',ink);poly([q,B,P,[-x,t,0]],'#f8bc66a6',blue,2.4);
    stroke(O,H);stroke(q,P,red,false,2.7);square(H,O,P);square(B,P,q);
    pin(O,'O',ink,-12,11);pin(H,'H',ink,-10,-15);pin(P,'P',red);
    return result(measure('Радиус цилиндра',x),'При высоте '+fmt(2*t)+' имеем HP² = OP² − OH² = 25 − '+fmt(t*t)+'.');
  }
  if(kind==='incircle'){
    const l=hypot(3,t),r=3*t/(3+l),o=[0,r,0],p=[3,0,0],S=[0,t,0],tangent=plus(o,mul([t,3,0],r/l));
    frame([S,p,[-3,0,0]]);poly([S,p,[-3,0,0]],'#ffe2ae',ink,2.4);circle(o,r,'#78cec5aa',sea);
    stroke(O,S,blue,true);stroke(o,O,red);stroke(tangent,o,red);square(O,o,p);square(tangent,o,S);
    pin(o,'O');pin(tangent,'T',red);pin(S,'S');
    return result(measure('Радиус шара',r),'Площадь осевого треугольника равна 3h. Раздели её на полупериметр 3 + √(9 + h²).');
  }
  if(kind==='cube'){
    t=3*t/100;
    const B=[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],T=B.map(([x,y])=>[x,y,1]),P=[...B,...T];
    frame(P);
    const front=hull(B,T),section=[];
    stroke(B[0],T[2],ink,true,1.6);pin([t/3,t/3,t/3],'',ink);
    for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
      const a=P[i],b=P[j],u=sub(b,a);
      if(hypot(...u)!==1)continue;
      const k=(t-a[0]-a[1]-a[2])/(u[0]+u[1]+u[2]);
      if(k>=0&&k<=1){
        const p=plus(a,mul(u,k));
        if(!section.some(q=>hypot(...sub(p,q))<1e-7))section.push(p);
      }
    }
    const phi=([x,y,z])=>Math.atan2((2*z-x-y)/sqrt(3),x-y);
    section.sort((a,b)=>phi(a)-phi(b));
    cut(section,front);
    const six=section.length===6;
    return result(six?'6 сторон · шестиугольник':'3 стороны · треугольник',
      six?'Точки лежат на шести рёбрах. В середине пути они делят эти рёбра пополам.':'Плоскость отсекает угол куба. Перемести срез в середину куба. Где появятся новые вершины?');
  }
  if(kind==='sphere'){
    const r=sqrt(25-t*t),H=[0,0,t],P=[r,0,t];scale=24.8;
    circle(O,5,'url(#pearl)',ink);
    if(r>0){
      const slice=ring(144,r,t);
      cut(slice,(a,b)=>dot(plus(a,b),eye)>=0);
      stroke(H,P,red,true,2.6);stroke(O,P,ink,true);
      square(H,O,P,true);pin(P,'P',red,16,-14);
    }
    if(t>0){stroke(O,H,ink,true);pin(H,t===5?'P':'H',red,-16,-10);}
    pin(O,t===0?'O, H':'O',ink,-18,13);
    return result(t===5?'Касание · одна точка':measure('Радиус сечения',r),
      t===0?'Плоскость проходит через центр шара. Сечение — большой круг.':t===5?'Расстояние от центра до плоскости равно радиусу шара.':'В прямоугольном треугольнике OHP имеем HP² = 25 − OH².');
  }
  if(['prism','box','pyramid','tetra','cone','frustum','frustumPyramid','cylinder'].includes(kind)){
    const round=['cone','frustum','cylinder'].includes(kind),tip=['pyramid','tetra','cone'].includes(kind);
    const n=round?96:(kind==='tetra'||kind==='prism')?3:4;
    const height=kind==='cone'?8:kind==='frustum'?4:['prism','box'].includes(kind)?t:6;
    const radius=kind==='cone'?4:kind==='cylinder'?5:kind==='frustum'?6:n===4?3*sqrt(2):4;
    const low=kind==='box'?[[0,0,0],[3,0,0],[3,4,0],[0,4,0]]:ring(n,radius,0,n===4?PI/4:0);
    const high=tip?[[0,0,height]]:low.map(([x,y])=>[x,y,height].map((k,i)=>i<2&&['frustum','frustumPyramid'].includes(kind)?k*t/6:k));
    const points=[...low,...high];frame(points);const front=hull(low,high,round);
    if(tip){
      const r=1-t/height;
      if(r>0)cut(low.map(([x,y])=>[x*r,y*r,t]),front);
      else pin(high[0],'S',red);
      if(kind==='cone')return result('Радиус среза = '+fmt(4*r),'Высота малого конуса равна 8 − '+fmt(t)+'. Радиусы относятся так же, как высоты конусов.');
      if(kind==='tetra')return result(measure('Сторона среза',4*sqrt(3)*r),'Сечение подобно основанию. Коэффициент подобия равен (6 − h) / 6.');
      return result('Периметр среза = '+fmt(24*r),'У основания четыре стороны по 6. На высоте h длина каждой стороны равна 6 − h.');
    }
    if(kind==='cylinder'){
      const x=sqrt(25-t*t),a=[-x,t,0],b=[x,t,0],u=[x,t,6],w=[-x,t,6];
      poly([a,b,u,w],'#ffb147ad');
      for(const [j,k] of [[a,b],[b,u],[u,w],[w,a]])stroke(j,k,red,j[2]===k[2]?j[2]===0:dot([j[0],j[1],0],eye)<0,2.8);
      square(u,b,w);return result(measure('Ширина',2*x),'Половина хорды, отступ от оси и радиус 5 образуют прямоугольный треугольник при ненулевом отступе.');
    }
    if(kind==='frustum'){
      const a=low[24],b=high[24],u=[0,t,0];
      stroke(a,b,red,!front(a,b),3);stroke(a,u,red,true);stroke(u,b,ink,true);square(u,a,b,true);
      return result(measure('Образующая',hypot(6-t,4)),'Катеты осевого треугольника равны 4 и '+fmt(6-t)+'.');
    }
    if(kind==='frustumPyramid'){
      cut(high,front);return result('Площади оснований · 36 и '+fmt(t*t),'Если верхняя сторона в k раз меньше нижней, то верхняя площадь в k² раз меньше нижней.');
    }
    if(kind==='box'){
      const a=low[0],b=low[2],p=high[2]; stroke(a,b,blue,true);stroke(b,p,blue,!front(b,p),3);stroke(a,p,red,true,3);
      square(b,a,p,true);square(low[1],a,b,!front(a,low[1])||!front(b,low[1]));
      pin(p,'P',red);pin(a,'A');pin(b,'H',ink,10,14);
      return result(measure('AP',hypot(5,t)),'AH² = 3² + 4² = 25. В треугольнике AHP прибавь к этому числу квадрат высоты.');
    }
    const a=low[0],p=high[0];
    stroke(a,p,red,!front(a,p),3.2);square(p,high[1],a,!front(a,p));
    return result(measure('Объём',12*sqrt(3)*t),'Основание — правильный треугольник с радиусом описанной окружности 4. Его площадь равна 12√3. Умножь её на высоту.');
  }
  if(kind==='circle'){
    const x=sqrt(25-t*t),p=[-x,t,0],q=[x,t,0],o=[0,t,0];scale=24;
    circle(O,5,'#7bcec164',ink);poly([O,p,q],'#efab523f');
    stroke(p,q,red,false,3.3);stroke(O,q);stroke(O,o);square(o,O,q);
    pin(O,t?'O':'O, H',ink,-12,15);if(t)pin(o,'H',ink,-8,-16);pin(q,'B',red);pin(p,'A',red,-15,-10);
    return result(measure('AB',2*x),'Половина хорды равна √(25 − OH²). Когда отступ равен нулю, хорда становится диаметром.');
  }
  if(kind==='triangle'){
    const a=[0,0,0],b=[6,0,0],p=[t,4,0],o=[t,0,0];
    center=[3,2,0];scale=32;
    poly([a,p,b],'#67c8bc66',ink,2.5);
    if(t<0||t>6)stroke(o,t<0?a:b,ink,true);
    stroke(p,o,red);square(o,p,t<3?b:a);
    pin(p,'C',red,-10,-14);pin(a,t===0?'A, H':'A',ink,-12,14);pin(b,t===6?'B, H':'B',ink,10,14);
    if(t!==0&&t!==6)pin(o,'H',red,0,18);
    return result('Площадь = 12','Основание равно 6, высота равна 4. Площадь треугольника составляет половину их произведения.');
  }
  if(flat){
    const a=t*rad,p=[4,0,0],q=[3*cos(a),3*sin(a),0],r=plus(p,q);
    center=[2,1.5,0];scale=33;
    if(kind==='vectors'){
      poly([O,p,r,q],'#6ac7c05e');
      stroke(p,r,ink,true);stroke(q,r,ink,true);stroke(O,r,red,false,3.4,'marker-end="url(#sum)"');
    }
    stroke(O,p,ink,false,3.4,'marker-end="url(#arrow)"');
    stroke(O,q,sea,false,3.4,'marker-end="url(#green)"');
    if(t===90)square(O,p,q);
    pin(O,'O',ink,-10,15);pin(p,'a',ink,10,16);pin(q,'b',sea,-10,-14);
    if(kind==='vectors'){
      pin(r,'a + b',red,6,-18);
      return result(measure('Длина суммы',hypot(...r)),'Длины векторов равны 4 и 3. Для квадрата длины суммы получаем 25 + 24 cos α.');
    }
    return result(measure('a · b',12*cos(a)),'Длины векторов равны 4 и 3. Умножь 12 на косинус угла между векторами.');
  }
  if(kind==='projection'||kind==='dihedral'){
    const a=t*rad,A=[-3,0,0],B=[3,0,0],U=[0,4*cos(a),4*sin(a)],V=[0,4,0],H=[0,U[1],0];
    const quad=u=>[A,B,plus(B,u),plus(A,u)];
    frame([...quad(U),...quad(V),...quad(H)]);
    poly(quad(V),'#6ad1c75e',blue,1.8);
    if(kind==='projection'){
      poly(quad(H),'#83ccaf95',sea,1.8);
      for(const q of [A,B])stroke(plus(q,H),plus(q,U),blue,true);
    }
    poly(quad(U),'#ffc6778c',red,2.1);
    stroke(A,B);stroke(O,U,red,false,3.5);stroke(O,V,sea,false,3.3);
    square(O,A,V);square(O,B,U);
    if(kind==='projection'&&t>0&&t<90){
      stroke(U,H,blue,true);square(H,O,U);
    }
    if(t===90)square(O,V,U);
    pin(O,'O',ink,-10,-12);pin(U,t===0?'P, Q':'P',red);
    if(t!==0)pin(V,'Q',sea,10,15);
    if(kind==='dihedral')return result('Угол между плоскостями · '+Math.min(t,180-t)+'°','Оба луча перпендикулярны ребру. Угол POQ равен '+t+'°. Рассмотри и смежный с ним угол.');
    return result(measure('Площадь проекции',24*cos(a)),'Площадь равна 6 · 4 · cos '+t+'°. При 90° проекция превращается в отрезок.');
  }
  const axes=kind==='axes',plane=kind==='plane',u=axes?3:4,w=axes?4:0;
  const H=[u,w,0],p=[u,w,t],k=[u,0,0],b=[0,w,0];
  const lo=[[-1,-1,0],[5,-1,0],[5,w+1.6,0],[-1,w+1.6,0]];
  frame([...lo,[u,w,axes?6:5],axes?[0,0,6]:p,p]);
  poly(lo,'#79c9c266',blue,1.6);
  stroke(O,H,sea,false,3);
  if(axes){
    for(const d of [[5,0,0],[0,5.6,0],[0,0,6]]){
      stroke(O,d,ink,false,1.7);pin(d,['x','y','z'][d.findIndex(x=>x>0)],ink,12,-6);
    }
    stroke(k,H,blue,true);stroke(b,H,blue,true);square(k,O,H);square(O,k,b);
  }else if(plane){
    stroke([0,-1,0],[0,1.6,0],ink,false,3.1);pin([0,1.6,0],'a');
  }
  if(!plane)stroke(O,p,red,false,3.2);
  stroke(H,p,ink,false,2.8);
  if(t>0){square(H,O,p);pin(H,'H',sea,10,14);}
  pin(p,t?'P':'P, H',red,15,-12);pin(O,'O',ink,-9,14);
  if(axes)return result(measure('OP',hypot(5,t)),'OH² = 3² + 4². Высота PH равна '+t+'. Длина OP равна √(25 + PH²).');
  if(plane)return result(t===0?'P лежит в плоскости':'Расстояние до плоскости · '+t,'Прямая a и точка H лежат в плоскости. Точку P можно опустить в H по перпендикуляру.');
  return result(measure('Угол POH',Math.atan(t/4)/rad)+'°','OH = 4. Тангенс угла при O равен PH / OH. Он растёт вместе с высотой PH.');
}
const defs='<defs><radialGradient id="pearl" cx=".35" cy=".21" r=".78"><stop stop-color="#f1fffc"/><stop offset=".69" stop-color="#83d6c6"/><stop offset="1" stop-color="#3e9cae"/></radialGradient>'+
  [['arrow',ink],['green',sea],['sum',red]].map(([id,color])=>'<marker id="'+id+'" markerWidth="6" markerHeight="6" refX="5.7" refY="3" orient="auto"><path d="M0 0L6 3L0 6L1.1 3Z" fill="'+color+'"/></marker>').join('')+'</defs>';
const api={labs,drawing,defs};
if(typeof module!=='undefined')module.exports=api;
else root.MerzlyakLabs=api;
})(typeof window==='undefined'?globalThis:window);
