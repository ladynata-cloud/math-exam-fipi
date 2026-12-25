'use strict';
const {diagram,out,ink,accent,red,muted,wash,mist}=require('./soviet-math-space-art.cjs')();
// Plan views, profiles and axial sections are drawn in their own planes.
// Unless a separate view is captioned, the lengths in a figure share one scale.
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const arc=([x,y],r,from,to)=>Array.from({length:61},(_,i)=>{
  const t=from+(to-from)*i/60;
  return [x+r*Math.cos(t),y+r*Math.sin(t)];
});
diagram('tank',[
  'Дно резервуара. Прямоугольник со сторонами 2,5 и 1,75 метра.',
  'Слева дно, справа длинная стенка. Высота h перпендикулярна нижнему ребру.',
  'Площадь дна равна 35/8 квадратного метра. Высота равна 16/7 метра.'
],({step:s,poly,box,text,line})=>{
  const x=s===1?210:132,base=rect(x-72,64,144,100.8);
  poly(base,mist);box(base);
  text(x,48,'2,5 м');text(x-103,119,'1,75 м',ink,15);
  text(x,119,s===3?'35/8 м²':'Дно',ink,18);
  if(s>1){
    const wall=rect(246,180-57.6*16/7,144,57.6*16/7);
    poly(wall,wash);line(wall[0],wall[3],accent,3.3);box(wall);
    text(225,119,'h',accent,18);
    text(318,119,s===3?'h = 16/7 м':'Стенка',accent);
    text(318,206,'2,5 м');
  }
});
diagram('pipe',[
  'Наружный квадрат трубы со стороной 25 сантиметров.',
  'Отложены две стенки по 3 сантиметра. Внутренний квадрат имеет сторону 19 сантиметров.',
  'Выделена рамка площадью 264 квадратных сантиметра. Рамку образуют стенки трубы.'
],({step:s,poly,box,text,line,square})=>{
  const outer=rect(122.5,35,175,175),inner=rect(143.5,56,133,133);
  poly(outer,s===1?mist:wash);box(outer);text(210,24,'25 см');
  if(s>1){
    poly(inner,'#ffffff');box(inner);
    for(const [x,y] of [[122.5,143.5],[276.5,297.5]]){
      const a=[x,124],b=[y,124];
      line(a,b,red,3);square([x,56],a,b,6.5);square(a,b,[y,56],6.5);
    }
    text(92,129,'3 см',red);text(328,129,'3 см',red);
    text(210,111,'19 см');
    if(s===3){text(359,56,'Стенка',accent);text(359,77,'264 см²',accent);line([322,66],[287,80],accent,1.6);}
  }
});
diagram('embankment',[
  'Профиль насыпи. Высота 3,2 метра проведена от верхнего основания до нижнего.',
  'Средняя линия соединяет середины боковых сторон и пересекает высоту под прямым углом.',
  'Площадь трапеции равна произведению средней линии на высоту.'
],({step:s,poly,line,square,circle,text})=>{
  const A=[28,154],B=[106,70.8],C=[314,70.8],D=[392,154],H=[106,154];
  const M=[67,112.4],N=[353,112.4],K=[106,112.4];
  poly([A,B,C,D],s===3?wash:mist);
  line(B,H,accent,2.7);square(C,B,H);square(B,H,D);
  text(210,55,'8 м');text(210,178,'14 м');
  text(152,140,'3,2 м',accent);
  if(s>1){
    line(M,N,red,2.8);square(H,K,N,8);
    for(const v of [M,N])circle(v,3,red,red);
    text(226,101,'11 м',red);
    if(s===3)text(210,211,'11 м × 3,2 м = 35,2 м²',accent,17);
  }
});
diagram('corner',[
  'Три равных ребра SA, SB, SC попарно перпендикулярны. Вид со стороны вершины S.',
  'Грань SAB выбрана основанием. Ребро CS служит высотой пирамиды.',
  'В основании прямоугольный треугольник площадью 18, высота равна 6.'
],({step:s,tri,poly,path,line,point,text})=>{
  // Isometric projection viewed along the space diagonal. The three
  // projected axes make angles of 120°. Each mark projects a real square.
  const S=[179,127],axes=[5*Math.PI/6,Math.PI/6,-Math.PI/2];
  const [A,B,C]=axes.map(t=>[S[0]+101*Math.cos(t),S[1]+101*Math.sin(t)]);
  poly([A,B,C],mist);
  if(s>1)tri(A,S,B,wash);
  line(S,A);line(S,B);line(S,C,s>1?accent:ink,s>1?3.5:2.3);
  const mark=(a,b)=>a.map((v,i)=>S[i]+.155*(v+b[i]-2*S[i]));
  for(const [a,b] of [[A,B],[B,C],[C,A]])path([mark(a,S),mark(a,b),mark(b,S)],red,2);
  point(A,'A',-14,18);point(B,'B',14,18);point(C,'C',0,-9);
  point(S,'S',-23,-17);text(125,145,'6');text(231,145,'6');text(198,88,'6',s>1?accent:ink);
  if(s>1){
    text(337,87,'Основание',muted,15);text(337,110,s===3?'S = 18':'△ SAB');
    text(337,145,'Высота',muted,15);text(337,167,s===3?'CS = 6':'CS',accent);
  }
});
diagram('hex-cylinder',[
  'Основание правильной призмы. Треугольник OAB равносторонний.',
  'Радиус OM вписанной окружности перпендикулярен стороне AB в её середине.',
  'В прямоугольном треугольнике OMB гипотенуза равна a, катет MB равен половине a.'
],({step:s,poly,circle,line,point,tri,text,square})=>{
  const O=[196,105],r=96,h=r*Math.sqrt(3)/2;
  const hex=Array.from({length:6},(_,i)=>[O[0]+r*Math.cos(i*Math.PI/3),O[1]+r*Math.sin(i*Math.PI/3)]);
  const A=hex[2],B=hex[1],M=[196,O[1]+h];
  poly(hex,mist);
  if(s>1)circle(O,h,accent,wash,1.8);
  tri(A,O,B,'#ffffff');
  if(s>1){
    if(s===3)tri(O,M,B,wash);
    line(O,M,accent,3);square(O,M,B,9);
    point(M,'M',0,24);
    text(178,157,'r',accent);
    if(s===3)text(216,177,'a/2',red,14);
  }
  if(s>1)circle(O,h,accent,'none',1.8);
  point(O,'O',0,-12);point(A,'A',-15,21);point(B,'B',15,21);
  text(232,143,'a');text(336,88,'Вид сверху',muted,15);
  text(336,118,'AB = a');if(s===3)text(336,148,'h = a',accent);
});
diagram('axial-cone',[
  'Осевое сечение ASB с прямым углом при S и равными боковыми сторонами.',
  'Высота SO делит прямой угол пополам. Отрезок OB равен высоте.',
  'Выделен прямоугольный равнобедренный треугольник SOB с катетами по 3 метра.'
],({step:s,tri,line,point,square,text})=>{
  const S=[210,36],A=[55,191],B=[365,191],O=[210,191];
  tri(A,S,B,mist);
  if(s===3)tri(S,O,B,wash);
  square(A,S,B,13);
  if(s>1){
    line(S,O,accent,3);square(S,O,B);line(O,B,accent,3);
    point(O,'O',0,24);text(179,144,s===3?'3 м':'h',accent);
    text(284,215,s===3?'3 м':'r',accent);
  }else text(210,143,'9 м²');
  point(A,'A',-14,17);point(B,'B',14,17);point(S,'S',0,-14);
});
diagram('pour',[
  'Осевые сечения конуса и слоя в цилиндре в одном масштабе. Диаметры 24 и 10 сантиметров.',
  'Выделены радиусы. Высота конуса и ось цилиндра перпендикулярны основаниям.',
  'В цилиндре жидкость занимает прежний объём, а уровень достигает 34,56 сантиметра.'
],({step:s,tri,line,box,poly,text,square})=>{
  const S=[103,182],A=[43,92],B=[163,92],O=[103,92],T=[311,35],D=[311,207.8];
  const wall=rect(286,35,50,172.8);
  tri(A,S,B,mist);poly(wall,s===3?wash:mist);box(wall);
  line(O,S,muted);square(B,O,S,7);
  text(103,47,'24 см');text(311,23,'10 см');
  text(37,148,'18 см');text(378,132,s===3?'34,56 см':'x см',accent,15);
  if(s>1){
    line(O,B,accent,3);line(T,D,muted);line(T,wall[1],accent,3);
    square(wall[1],T,D,7);square(T,D,wall[2],7);
    text(137,84,'12 см',accent,14);text(370,47,'5 см',accent);
    if(s===3)text(200,190,'864π см³',accent);
  }
  line([186,118],[254,118],muted);line([254,118],[244,110],muted);line([254,118],[244,126],muted);
});
diagram('hollow-ball',[
  'Диаметр AB внешней сферы равен 18 сантиметрам. O — центр шара.',
  'Полость ограничена сферой радиуса OC. Отрезок CB показывает толщину стенки.',
  'Из объёма шара радиуса 9 сантиметров вычитаем объём полости радиуса 6 сантиметров.'
],({step:s,circle,point,text,line})=>{
  const O=[210,115],A=[120,115],B=[300,115],C=[270,115];
  circle(O,90,ink,s>1?wash:mist);
  if(s>1)circle(O,60,accent,'#ffffff');
  line(A,B);point(A,'A',-14,5);point(B,'B',14,5);point(O,'O',0,23);
  if(s===1)text(210,88,'18 см');
  if(s>1){
    line(O,C,accent,3);line(C,B,red,3);point(C,'C',-17,23);
    text(235,103,'6 см',accent);text(344,93,'3 см',red);
    line([319,96],[287,112],red,1.4);
    if(s===3)text(210,81,'R = 9 см',ink,15);
  }
});
diagram('cylinder-net',[
  'Осевое сечение цилиндра — прямоугольник шириной 2r и высотой h.',
  'Слева осевое сечение, справа развёртка стенки шириной 2πr. Высоты одинаковы.',
  'К площади боковой поверхности πM добавлены площади двух оснований Q.'
],({step:s,poly,text,box,circle})=>{
  const r=28,h=66,x=42,y=82,w=2*Math.PI*r;
  const slice=rect(x,y,2*r,h);
  poly(slice,mist);box(slice);text(x+r,69,'2r');text(x+r,121,'M');
  text(24,121,'h');text(x+r,182,'Сечение',muted,15);
  if(s>1){
    const net=rect(166,y,w,h);
    poly(net,wash);box(net);text(151,121,'h');
    text(166+w/2,120,'πM',accent,18);text(315,70,'2πr');
    if(s===3)for(const cy of [y-r,y+h+r]){
      circle([219,cy],r,ink,mist);text(219,cy+6,'Q');
    }
    text(320,182,'Стенка',muted,15);
  }
});
diagram('cone-roof',[
  'Осевое сечение крыши. Диаметр основания AB равен 6 метрам.',
  'Высота SO равна 2 метрам и перпендикулярна основанию. Радиус OB равен 3 метрам.',
  'В выделенном треугольнике наклонная сторона SB равна корню из 13 метров.'
],({step:s,tri,line,point,text,square})=>{
  const A=[42,170],S=[210,58],B=[378,170],O=[210,170];
  tri(A,S,B,mist);
  if(s>1){
    if(s===3){tri(S,O,B,wash);line(S,B,red,3.8);text(317,96,'√13 м',red);}
    line(S,O,accent,3);square(S,O,B);
    point(O,'O',0,24);text(182,140,'2 м',accent);
    text(294,194,'3 м',accent);
  }else text(210,194,'6 м');
  point(A,'A',-14,18);point(B,'B',14,18);point(S,'S',0,-13);
});
diagram('sector',[
  'Две стороны сектора длиной по 3 метра образуют угол 120 градусов.',
  'Выделена дуга, составляющая треть окружности радиуса 3 метра.',
  'Дуга сектора и окружность основания имеют одинаковую длину. Масштаб одинаковый.'
],({step:s,path,poly,circle,line,text})=>{
  const O=[133,169],a=-5*Math.PI/6,b=-Math.PI/6;
  const edge=arc(O,126,a,b);
  poly([O,...edge],mist);path(arc(O,35,a,b),muted,1.8);
  text(133,124,'120°');text(64,156,'3 м');
  if(s>1){path(edge,accent,3.6);text(133,29,'2π м',accent);}
  if(s===3){
    circle([333,110],42,accent,wash,3.6);line([333,110],[375,110]);
    circle([333,110],2,ink,ink);text(351,100,'r');
    text(333,54,'2πr',accent);text(333,179,'Основание',muted);
  }
});
diagram('visible-cap',[
  'Отрезок PT касается окружности в T. Радиус OT перпендикулярен PT. Точка A ближе всего к P.',
  'Перпендикуляр TH опущен на OP. Малый треугольник OHT подобен большому OTP.',
  'Выделена видимая дуга с серединой A. При вращении вокруг OP она образует часть сферы высотой HA.'
],({step:s,circle,tri,path,line,text,point,square})=>{
  const O=[143,115],k=6.4,T=[143+9*k,115-12*k],H=[T[0],115],A=[239,115],P=[303,115];
  circle(O,15*k,ink,mist);
  if(s===3){
    const t=Math.acos(9/15);
    path(arc(O,15*k,-t,t),accent,4,wash);
    line(H,[H[0],115+12*k],accent,1.8);
  }
  if(s>1)tri(O,H,T,wash);
  line(O,P);line(O,T);line(T,P);square(O,T,P);
  if(s>1){
    line(T,H,accent,2.6);square(T,H,O,8);point(H,'H',-13,23);
    if(s===3){line(H,A,red,4);text(323,173,'HA = 6 см',red);}
  }
  point(O,'O',-10,23);point(P,'P',14,5);point(A,'A',10,21);
  point(T,'T',8,-12);text(124,67,'15 см');text(327,88,'OP = 25 см');
});
module.exports=out;
