'use strict';
// Each diagram is built in a separate local frame. The same three stages go to the page and the print generator.
const {diagram,out,ink,accent,red,muted,wash,mist}=require('./soviet-math-space-art.cjs')();
{
diagram('equal-chords',[
  'Большой круг в плоскости ABC. Хорда AB равна 15 см. Угол ABC прямой, так как AC — диаметр длиной 25 см.',
  'Высота BH падает на диаметр AC. Проекция хорды AB на диаметр равна AH, то есть 9 см.',
  'Слева высота BH равна 12 см. Справа вид вдоль диаметра AC. Все точки B образуют окружность с центром H и радиусом 12 см.'
],({step,circle,tri,line,point,text,square})=>{
  const A=[28,104],C=[188,104],B=[85.6,27.2],H=[85.6,104];
  circle([108,104],80,ink,mist);
  tri(A,B,C,step===1?wash:'#ffffff');
  if(step>1){
    tri(A,B,H,wash);
    line(B,H,red,3);
    square(B,H,C,10);
    point(H,'H',0,22);
  }
  square(A,B,C,10);
  line(A,B,accent,3);
  point(A,'A',-14,6);point(B,'B',-7,-11);point(C,'C',14,6);
  if(step===1){
    text(310,56,'Диаметр AC',muted,17);
    text(310,84,'AC = 25 см',ink,18);
    text(310,116,'AB = 15 см',accent,18);
    text(310,148,'BC = ?',ink,18);
  }else if(step===2){
    text(310,55,'BC = 20 см',muted,17);
    text(310,88,'AH · AC = AB²',ink,18);
    text(310,120,'AH = 15²/25',ink,18);
    text(310,152,'AH = 9 см',accent,18);
  }else{
    const J=[314,112],P=[314,35.2];
    circle(J,76.8,accent,wash);
    line(P,J,red,3);
    point(J,'H',0,22);point(P,'B',0,-10);
    text(349,81,'12 см',red);
  }
  text(210,216,['BC² = AC² − AB²','BH ⊥ AC','BH = √(15² − 9²) = 12 см'][step-1],accent,18);
});

// Section perpendicular to the plane of the polygon, drawn in its own scale.
function normalSection({point,line,text,square,tri},width,height,labels,x=254){
  const O=[x,159-height],H=[x,159],T=[x+width,159];
  tri(O,H,T,wash);
  line(O,H,red,3);line(H,T,accent,3);
  square(O,H,T,11);
  point(O,'O',-1,-11);point(H,'H',0,23);point(T,'T',14,6);
  text(x-23,164-height/2,labels[0],red,17);
  text(x+width/2,182,labels[1],accent,17);
  text(x+27+width/2,152-height/2,labels[2],ink,17);
}

diagram('tangent-triangle',[
  'Сечение в плоскости равностороннего треугольника. Окружность с центром H касается трёх сторон. Точка T лежит в середине основания.',
  'Высота AT состоит из двух отрезков. Верхний отрезок AH вдвое длиннее нижнего HT. В точке T отмечен прямой угол.',
  'Слева радиус вписанной окружности HT. Справа плоскость OHT. Радиус сферы OT служит гипотенузой, высота OH и радиус HT — катетами.'
],draw=>{
  const {step,poly,circle,line,text,square,point}=draw;
  const r=84/Math.sqrt(3),A=[108,174-3*r],B=[24,174],C=[192,174],H=[108,174-r],T=[108,174];
  poly([A,B,C],mist);circle(H,r,accent,wash);
  for(const x of [66,150]){
    const F=[x,174-1.5*r];
    line(H,F,muted,1.8);
    square(A,F,H,8);
  }
  if(step>1)line(A,H,ink,2.4);
  line(H,T,accent,3);square(H,T,C,9);
  point(H,'H',-17,14);point(T,'T',0,21);
  if(step===1){
    text(304,56,'Вид сверху',muted,17);
    text(304,95,'Сторона a',ink,18);
    text(304,134,'HT = r',accent,19);
  }else{
    point(A,'A',0,-10);
    if(step===2){
      text(306,51,'Высота AT',muted,17);
      text(306,84,'AT = a√3/2',ink,18);
      text(306,117,'AH = 2 · HT',ink,18);
      text(306,150,'HT = AT/3',accent,18);
    }else normalSection(draw,90,120,['h','r','R']);
  }
  text(210,218,['Три касания в плоскости','r = a√3/6','h² = R² − r² = R² − a²/12'][step-1],accent,17);
});

diagram('heron',[
  'Треугольник со сторонами 13, 14 и 15 см. Полупериметр равен 21 см.',
  'Из центра H вписанной окружности проведены отрезки к трём вершинам. Высота HT к нижней стороне равна 4 см.',
  'Слева вписанный круг. Справа сечение через центр шара O, центр круга H и точку касания T. Длины HT, OT и OH равны 4, 5 и 3 см.'
],draw=>{
  const {step,poly,circle,line,text,square,point}=draw;
  const A=[88,25],B=[28,169],C=[196,169],H=[100,121],T=[100,169];
  poly([A,B,C],mist);
  text(37,95,'13');text(165,88,'15');text(155,191,'14');
  if(step===1){
    text(300,47,'Формула Герона',muted,17);
    text(300,80,'p = 21 см',ink,18);
    text(300,113,'S² = 21 · 8 · 7 · 6',ink,17);
    text(300,146,'S = ?',accent,18);
  }else{
    circle(H,48,accent,wash);
    for(const P of [A,B,C])line(H,P,muted,1.8);
    line(H,T,accent,3);square(C,T,H,9);
    point(T,'T',0,22);point(H,'H',-16,-5);
    if(step===2){
      text(303,55,'Три площади',muted,17);
      text(303,88,'S = p · HT',ink,18);
      text(303,121,'HT = 84/21',ink,18);
      text(303,154,'HT = 4 см',accent,18);
    }else normalSection(draw,120,90,['3','4','5']);
  }
  text(210,218,['p = (13 + 14 + 15)/2','HT — радиус сечения','OH = √(5² − 4²) = 3 см'][step-1],accent,17);
});

diagram('tangent-rhombus',[
  'Половины диагоналей HC и HD равны 10 и 7,5 см и взаимно перпендикулярны. Сторона CD — гипотенуза.',
  'В ромб вписана окружность. Её радиус HT равен высоте треугольника HCD к стороне CD. Отмечены прямые углы при H и T.',
  'Слева касание в плоскости ромба. Справа треугольник OHT со сторонами 6, 8 и 10 см. Катет OH равен 8 см.'
],draw=>{
  const {step,poly,circle,tri,line,text,square,point}=draw;
  const A=[16,103],B=[108,34],C=[200,103],D=[108,172],H=[108,103],T=[141.12,147.16];
  poly([A,B,C,D],mist);
  if(step===1)tri(H,C,D,wash);
  else circle(H,55.2,accent,wash);
  line(A,C,ink,2);line(B,D,ink,2);
  if(step===1){
    square(C,H,D,10);
    text(305,54,'Катеты',muted,17);
    text(305,87,'HC = 10 см',ink,18);
    text(305,120,'HD = 7,5 см',ink,18);
    text(305,153,'CD = ?',accent,18);
  }else{
    square(A,H,D,10);
    line(H,T,accent,3);
    square(H,T,C,9);
    point(T,'T',11,17);
    if(step===2){
      text(303,57,'Высота HT',muted,17);
      text(303,91,'2S = 10 · 7,5',ink,18);
      text(303,123,'2S = 12,5 · HT',ink,18);
      text(303,155,'HT = 6 см',accent,18);
    }else normalSection(draw,84,112,['8','6','10'],270);
  }
  point(H,'H',-15,-9);point(C,'C',14,6);point(D,'D',0,22);
  text(210,218,['CD² = HC² + HD²','S — площадь треугольника HCD','OH = √(10² − 6²) = 8 см'][step-1],accent,17);
});
}
{
diagram('twin-sections',[
  'Общая хорда AB разделена точкой M пополам. Центр сферы O, середина M и точка A образуют прямоугольный треугольник. Гипотенуза OA равна 7 см.',
  'Справа вид вдоль хорды. Перпендикуляры OH и OK к плоскостям сечений замыкают квадрат MHOK. Его диагональ OM соединяет центр сферы и середину хорды.',
  'Слева вид в плоскости первого сечения. Треугольник AMH прямоугольный, его гипотенуза HA равна радиусу искомой окружности. Справа выделена сторона MH квадрата.'
],({step,point,line,square,box,text,poly,tri})=>{
  const M=[37,102],A=[37,79],B=[37,125];
  const end=[37+23*Math.sqrt(step===3?24:48),102];
  text(121,25,step===3?'Первое сечение':'Разрез по AB и O',muted);
  tri(A,M,end,step===3?wash:mist);
  line(A,B,ink,2.4);
  line(A,end,step===3?red:ink,2.7);
  line(M,end,accent,3);
  square(A,M,end,9);
  point(A,'A',-16,3);point(M,'M',-17,6);point(B,'B',-15,9);
  point(end,step===3?'H':'O',16,6);
  text(106,70,step===3?'HA = ?':'7 см',step===3?red:ink,17);
  text(115,142,'AM = 1 см');
  if(step===1){
    text(322,61,'Хорда AB',muted,17);
    text(322,99,'AB = 2 см',ink,18);
    text(322,137,'OM ⊥ AB',accent,18);
  }else{
    const P=[284,152],H=[382,152],O=[382,54],K=[284,54];
    text(329,25,'Вдоль AB',muted);
    poly([P,H,O,K],mist);
    if(step===3)tri(P,H,O,wash);
    line(P,O,step===2?accent:ink,2.8);
    line(P,H,step===3?accent:ink,3);
    box([P,H,O,K]);
    point(P,'M',-19,7);point(H,'H',15,7);
    point(O,'O',15,4);point(K,'K',-16,4);
    text(333,180,step===2?'MH = MK':'MH² = 24 см²',accent);
  }
  text(210,214,['OM² = 7² − 1² = 48 см²','MH² = OM²/2','HA² = HM² + AM² = 25 см²'][step-1],accent,18);
});

diagram('four-points',[
  'Показаны три вида на координатные плоскости. В каждом отрезки от O до двух единичных точек перпендикулярны.',
  'Через середины хорд проведены перпендикуляры в соответствующих координатных плоскостях. Их пересечения дают проекции центра S.',
  'На каждом виде выделена проекция радиуса SO. В пространстве нужно сложить квадраты трёх координат центра, по одной на каждую ось.'
],({step,point,line,square,text,path,circle})=>{
  for(const [i,[axes,right,top]] of [['xy','A','B'],['xz','A','C'],['yz','B','C']].entries()){
    const x=23+139*i,y=149,d=88;
    const O=[x,y],P=[x+d,y],Q=[x,y-d],H=[x+d/2,y],K=[x,y-d/2],S=[H[0],K[1]];
    text(x+45,24,axes,muted,18);
    line(O,P);line(O,Q);
    square(Q,O,P,9);
    if(step>1){
      path([H,S,K],muted,2,'none',false,'5 4');
      square(P,H,S,8);square(Q,K,S,8);square(H,S,K,8);
      line(O,H,accent,3);line(O,K,accent,3);
      if(step===3)line(O,S,red,2.9);
      circle(H,2.5,accent,accent,1);circle(K,2.5,accent,accent,1);
      point(S,'S'+['₁','₂','₃'][i],17,-7,red);
    }else{
      text(x+44,y+22,'1');text(x+15,y-40,'1');
    }
    point(O,'O',-10,20);point(P,right,13,6);point(Q,top,0,-10);
  }
  text(210,211,['OA = OB = OC = 1','u = v = w = 1/2','SO² = 1/4 + 1/4 + 1/4 = 3/4'][step-1],accent,17);
});

diagram('two-centres',[
  'В плоскости xy катеты OA и OB равны 4. Середина H гипотенузы AB служит центром окружности через три вершины.',
  'Справа изображена плоскость через OH и перпендикуляр к сечению. Возможный центр S₁ удалён от O на 3. В треугольнике OHS₁ прямой угол при H.',
  'По разные стороны от плоскости xy лежат центры S₁ и S₂. Они находятся на единицу выше и ниже H. Оба удалены от O на 3.'
],({step,point,line,tri,circle,text,square})=>{
  const O=[47,157],A=[159,157],B=[47,45],H=[103,101];
  circle(H,56*Math.SQRT2,ink,mist);
  tri(O,A,B,'none');
  line(O,H,accent,2.6);
  square(A,O,B,9);
  square(O,H,A,9);
  point(O,'O',-13,17);point(A,'A',13,17);point(B,'B',-13,-8);point(H,'H',15,-9);
  text(103,173,'4');text(35,106,'4');
  if(step===1){
    text(299,53,'Плоскость xy',muted,17);
    text(299,95,'H(2, 2, 0)',ink,19);
    text(299,140,'OH = AB/2',accent,18);
  }else{
    const M=[355,110],P=[355-43*Math.sqrt(8),110],S=[355,67],T=[355,153];
    text(306,27,'Вид сбоку',muted,17);
    tri(P,M,S,mist);
    if(step===3){
      tri(P,M,T,wash);
      line(P,T,accent,2.7);line(M,T,red,2.7);
      point(T,'S₂',21,7);text(377,138,'1',red,17);
    }
    line(P,S,accent,2.7);line(M,S,red,2.7);
    square(P,M,S,9);
    point(P,'O',-16,6);point(M,'H',17,6);point(S,'S₁',21,-3);
    text(284,75,'3',accent,17);
    text(388,93,step===2?'?':'1',red,17);
  }
  text(210,215,['OH² = 2² + 2² = 8','HS₁² = 3² − 8 = 1','S₁(2, 2, 1)     S₂(2, 2, −1)'][step-1],accent,18);
});

diagram('cube-sphere',[
  'Справа диагональное сечение куба. Его стороны AC и CC₁ — диагональ основания и ребро. Середина O отрезка AC₁ является центром куба.',
  'Слева квадрат основания с диагональю AC. Справа тот же отрезок служит катетом в треугольнике ACC₁. Угол при C прямой.',
  'Диагональное сечение куба вписано в большой круг шара. Половина диагонали AC₁ от O до C₁ выделена как радиус.'
],({step,point,line,poly,square,box,text,circle,tri})=>{
  const side=94,w=side*Math.SQRT2;
  const O=[306,104],A=[306-w/2,151],C=[306+w/2,151],D=[C[0],57],E=[A[0],57];
  if(step===1){
    text(105,54,'Сечение по',muted,17);
    text(105,78,'диагонали AC',muted,17);
    text(105,124,'AO = OC₁',accent,18);
  }else{
    const p=[53,151],q=[147,151],r=[147,57],s=[53,57];
    poly([p,q,r,s],mist);
    line(p,r,accent,3);box([p,q,r,s]);
    point(p,'A',-15,15);point(q,'B',15,15);point(r,'C',14,-4);
    text(100,173,'a',ink,18);text(164,109,'a',ink,18);
    text(100,33,'Основание',muted,16);
  }
  if(step===3)circle(O,side*Math.sqrt(3)/2,ink,mist);
  poly([A,C,D,E],'none');
  if(step>=2){
    tri(A,C,D,wash);
    line(A,C,accent,3);
  }
  line(A,D,step===3?muted:ink,2.5);
  if(step===3)line(O,D,red,3);
  box([A,C,D,E]);
  point(A,'A',-16,10);point(C,'C',16,10);point(D,'C₁',20,-1);point(E,'A₁',-21,-1);
  point(O,'O',-13,-9);
  text(306,172,step===1?'AC':'a√2',accent,17);text(403,110,'a',ink,18);
  if(step===3)text(345,104,'R',red,18);
  text(210,216,['Диаметр шара равен AC₁','AC₁² = (a√2)² + a² = 3a²','R = AC₁/2 = a√3/2'][step-1],accent,17);
});
}
{
diagram('tetra-sphere',[
  'Слева основание тетраэдра. Центр H делит медиану AM равностороннего треугольника в отношении два к одному. Справа высота SH перпендикулярна HA.',
  'В сечении справа точка O расположена на высоте SH. Радиусы SO и OA равны. Треугольник OHA прямоугольный.',
  'От S до O три четверти высоты, от O до H одна четверть. Отрезки SO и OA показывают два равных радиуса.'
],({step,point,line,tri,square,text,path})=>{
  const r=80,k=r*Math.sqrt(3)/2,H=[98,99],A=[178,99],B=[58,99-k],C=[58,99+k],M=[58,99];
  tri(A,B,C,mist);line(A,M,ink);square(A,M,B,8);line(H,A,accent,3);
  point(A,'A',16,5);point(M,'M',-17,5);point(H,'H',0,24);
  point(B,'B',-13,-8);point(C,'C',-15,12);
  text(123,87,'b',accent,16);
  const x=269,y=164,b=94,h=b*Math.SQRT2,P=[x,y],Q=[x+b,y],S=[x,y-h],O=[x,y-h/4];
  tri(S,P,Q,mist);
  if(step>=2){
    tri(O,P,Q,wash);line(O,Q,accent,3);line(O,S,accent,3);
    point(O,'O',-15,6);text(250,81,'R',accent,17);
    if(step===3){
      for(const j of [1,2])line([x-6,y-j*h/4],[x+6,y-j*h/4],accent,2);
      text(232,154,'h/4',red,16);
    }
  }else text(250,101,'h',ink,18);
  line(P,Q,accent,3);square(S,P,Q,9);
  point(S,'S',-12,-9);point(P,'H',0,21);point(Q,'A',0,21);
  text(315,185,'b',accent,17);text(339,98,'a',ink,18);
  text(210,218,['b = a/√3,   h² = a² − b²','R² = b² + (h − R)²','R = 3h/4 = a√6/4'][step-1],accent,18);
});

diagram('prism-height',[
  'Слева правильный треугольник с центром H и радиусом HA. Справа сечение через ось призмы и ребро AB. От центра O до нижнего основания половина высоты.',
  'Слева квадрат. Отрезок HA равен половине диагонали. Справа в треугольнике OHA угол при H прямой.',
  'Слева правильный шестиугольник. Треугольник из двух соседних радиусов и стороны равносторонний. Справа OH нужно удвоить для получения высоты.'
],({step,point,line,tri,poly,square,box,text,circle})=>{
  const n=[3,4,6][step-1],r=75,x=100,y=101,H=[x,y];
  const vertices=Array.from({length:n},(_,j)=>[x+r*Math.cos(j*2*Math.PI/n),y+r*Math.sin(j*2*Math.PI/n)]);
  const A=vertices[0],D=vertices[1],E=vertices[n-1];
  circle(H,r,muted,'none',1.6);poly(vertices,mist);
  if(n===3){
    const M=[D[0],y];
    line(M,H,ink);square(E,M,A,8);
  }
  if(n===4){
    line(vertices[2],H,ink);box(vertices);
  }
  if(n===6)tri(H,A,D,wash);
  line(A,D,red,3);line(A,H,accent,3);
  point(A,'A',15,6);point(H,'H',0,-11);
  text(137,90,'b',accent);
  text(x+91*Math.cos(Math.PI/n),y+91*Math.sin(Math.PI/n)+5,'a',red,17);
  text(x,196,'n = '+n,ink,16);
  const O=[306,101],U=[306,53],V=[370,53],W=[370,149],P=[306,149];
  circle(O,80,muted,'none',1.8);
  poly([U,V,W,P],mist);tri(O,P,W,step===1?mist:wash);
  const extension=[W[0]+17,W[1]];
  line(W,extension,muted,1.7);line(P,W,accent,3);line(O,W,red,3);line(O,P,ink,3);
  square(V,U,P,8);square(U,V,W,8);square(U,P,W,8);square(V,W,extension,8);
  point(U,'K',-13,-7);point(V,'B',14,-4);point(W,'A',13,19);point(P,'H',-13,19);point(O,'O',-16,5);
  text(279,135,'h/2',ink);text(332,169,'b',accent);text(347,117,'R',red,17);
  text(210,220,['b = a/√3,   R² = b² + (h/2)²','b = a/√2,   h = 2√(R² − b²)','b = a,   h = 2√(R² − a²)'][step-1],accent,17);
});

diagram('in-pyramid',[
  'Слева вид сверху с центром основания H и серединой стороны M. Справа в сечении через ось SH и точку M виден угол HMS между основанием и боковой гранью.',
  'Справа большой круг вписанного шара касается основания в H и наклонной стороны в T. Радиусы OH и OT перпендикулярны этим сторонам.',
  'Биссектриса MO делит угол при M пополам. В выделенном треугольнике MHO радиус OH лежит напротив половины угла.'
],({step,point,line,path,tri,poly,square,text,circle})=>{
  const x=98,y=97,r=80,n=5;
  const pts=Array.from({length:n},(_,j)=>[x+r*Math.cos((2*j-1)*Math.PI/n),y+r*Math.sin((2*j-1)*Math.PI/n)]);
  const A=pts[0],B=pts[1],C=[x,y],D=[A[0],y];
  poly(pts,mist);line(C,A);line(C,B);line(C,D,accent,3);square(C,D,A,8);
  point(C,'H',-16,6);point(A,'A',13,-6);point(B,'B',14,16);point(D,'M',16,6);
  text(184,75,'a/2',ink);
  text(98,196,'Основание',muted,16);
  const b=108,h=4*b/3,H=[273,166],S=[273,166-h],M=[273+b,166],O=[273,166-b/2],T=[273+2*b/5,166-4*b/5];
  tri(S,H,M,mist);line([214,H[1]],H,ink);
  if(step>=2){
    if(step===3)tri(O,H,M,wash);
    circle(O,b/2,accent,'none',2.2);
    line(O,H,red,3);line(O,T,red,3);line(O,M,accent,2.4);
    square(O,T,M,8);
    point(O,'O',-16,6);point(T,'T',16,-3);
    text(255,148,'r',red,17);
  }
  const theta=Math.atan2(h,b);
  const arc=(start,end,radius)=>path(Array.from({length:16},(_,i)=>{
    const a=start+(end-start)*i/15;
    return [M[0]-radius*Math.cos(a),M[1]-radius*Math.sin(a)];
  }),accent,2);
  if(step===1)arc(0,theta,39);
  else {arc(0,theta/2,35);arc(theta/2,theta,35);}
  line(H,M,accent,3);square(S,H,M,9);
  point(S,'S',-14,6);point(H,'H',0,22);point(M,'M',15,6);
  text(210,218,['∠HMS = φ','OH = OT,   ∠HMO = φ/2','r = HM · tg(φ/2)'][step-1],accent,18);
});

diagram('around-pyramid',[
  'Две пирамиды с одинаковым расстоянием HA. Слева высота больше HA, справа меньше. Дуги отмечают углы наклона боковых рёбер к основанию.',
  'Проведены сечения описанных шаров. Слева центр O между S и H, справа ось продолжена за H до центра O. В обоих случаях SO равно OA.',
  'Прямоугольные треугольники OHA с одинаковыми катетами находятся по разные стороны от основания. Расстояние OH равно модулю разности высоты и радиуса.'
],({step,point,line,tri,square,circle,text,path})=>{
  for(const sign of [1,-1]){
    const x=sign===1?102:306,y=104,r=75;
    const O=[x,y],S=[x,y-r],H=[x,y+sign*21],A=[x+72,H[1]];
    if(step>=2)circle(O,r,muted,'none',2);
    tri(S,H,A,mist);
    if(step===1){
      const alpha=Math.atan2(H[1]-S[1],72);
      path(Array.from({length:21},(_,j)=>[A[0]-29*Math.cos(alpha*j/20),A[1]-29*Math.sin(alpha*j/20)]),red,2.3);
      text(x-16,(H[1]+S[1])/2+6,'h',ink);
      text(x+36,H[1]+20,'b',accent);
    }else{
      if(step===3)tri(O,H,A,wash);
      line(S,O,accent,3);line(O,A,accent,3);
      if(step===3)line(O,H,red,2.8);
      point(O,'O',-15,5);
    }
    line(H,A,ink,2.2);line(S,A,ink,2.2);
    square(step===3?O:S,H,A,7);
    point(S,'S',0,-9);point(H,'H',-15,5);point(A,'A',15,6);
    text(x,198,sign===1?'α > 45°':'α &lt; 45°',muted,16);
  }
  text(210,221,['h = b · tg α','OH = |h − R|','R = (h² + b²)/(2h)'][step-1],accent,17);
});
}
module.exports=out;
