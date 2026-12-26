'use strict';
// Each diagram is built in a separate local frame. The same three stages go to the page and the print generator.
const {diagram,out,ink,accent,red,muted,wash,mist}=require('./soviet-math-space-art.cjs')();
{
diagram('axial-diagonal',[
  'На виде сверху диаметр AB состоит из двух радиусов AO и OB длиной по 2 м.',
  'Справа дано сечение в том же масштабе. Диагональ AC прямоугольника соединяет концы пути вдоль AB и BC.',
  'Выделен прямоугольный треугольник ABC со сторонами 4, 3 и 5 м. Прямой угол при B.'
],({step,circle,point,text,line,poly,tri,box})=>{
  const O=[102,100],A=[28,100],B=[176,100];
  circle(O,74,ink,mist);
  line(A,B,accent,3);
  point(A,'A',-11,6);point(B,'B',13,6);point(O,'O',0,23);
  text(65,88,'2 м');text(139,88,'2 м');
  if(step===1){
    text(293,73,'Вид сверху',muted,17);
    text(293,109,'AB = AO + OB',ink,18);
    text(293,145,'AB = 2 м + 2 м',accent,18);
  }else{
    const P=[224,156],Q=[372,156],C=[372,45],D=[224,45];
    poly([P,Q,C,D],mist);
    if(step===3)tri(P,Q,C,wash);
    line(P,Q,accent,3);line(P,C,step===3?accent:ink,3);
    box([P,Q,C,D]);
    point(P,'A',0,22);point(Q,'B',0,22);point(C,'C',0,-11);
    text(298,178,'4 м');text(396,106,'3 м');
    text(280,87,step===2?'?':'5 м',accent,18);
  }
  text(210,215,['AB = 4 м','AC² = AB² + BC²','AC = √(16 + 9) = 5 м'][step-1],accent,18);
});

diagram('square-cut',[
  'Квадратное сечение имеет высоту 8 дм. Хорда AB служит его нижней стороной.',
  'Справа вид сверху. Перпендикуляр OM из центра основания к хорде AB делит её на две части по 4 дм.',
  'На виде сверху в прямоугольном треугольнике AMO радиус OA равен 5 дм, AM равен 4 дм и OM равен 3 дм.'
],({step,poly,box,point,line,square,tri,text,circle})=>{
  const corners=[[44,155],[156,155],[156,43],[44,43]];
  poly(corners,mist);box(corners);
  line(corners[0],corners[1],accent,3);
  point(corners[0],'A',0,22);point(corners[1],'B',0,22);
  text(100,177,'8 дм',accent);
  text(185,105,'8 дм');
  if(step===1){
    text(301,79,'Сечение',muted,17);
    text(301,110,'h = 8 дм',ink,18);
    text(301,141,'AB = h',accent,18);
  }else{
    const O=[305,103],A=[249,61],B=[361,61],M=[305,61];
    circle(O,70,ink,mist);
    if(step===3)tri(A,M,O,wash);
    line(A,B,accent,3);line(O,M,red,2.7);square(A,M,O,8);
    point(A,'A',-15,0);point(B,'B',15,0);point(M,'M',0,-10);
    point(O,'O',0,22);
    line([277,56],[277,66],accent);line([333,56],[333,66],accent);
    text(320,90,step===2?'?':'3',red,17);
    if(step===3)text(263,101,'5',ink,17);
  }
  text(210,215,['AB = 8 дм','AM = MB = 4 дм','OM = √(25 − 16) = 3 дм'][step-1],accent,17);
});

diagram('hex-prism',[
  'Слева в основании правильный шестиугольник. Радиусы OA и OB образуют угол 60°. Хорда AB равна радиусу.',
  'Справа боковая грань в увеличенном масштабе. Ребро BC параллельно оси и равно AB. Получился квадрат.',
  'Дуга при C отмечает угол диагонали AC с вертикальным ребром CB. Равные катеты AB и BC дают угол 45°.'
],({step,poly,box,tri,line,point,path,text})=>{
  const r=80,k=r*Math.sqrt(3)/2,O=[99,93],A=[59,93+k],B=[139,93+k];
  poly([A,B,[179,93],[139,93-k],[59,93-k],[19,93]],mist);
  tri(A,O,B,wash);line(A,B,accent,3);
  point(A,'A',0,22);point(B,'B',0,22);point(O,'O',0,-10);
  text(99,184,'R',accent,17);text(65,129,'R');text(133,129,'R');
  text(99,140,'60°',red,15);
  const arc=(p,a,b,radius)=>path(Array.from({length:25},(_,i)=>{
    const t=(a+(b-a)*i/24)*Math.PI/180;
    return [p[0]+radius*Math.cos(t),p[1]+radius*Math.sin(t)];
  }),red,2);
  arc(O,60,120,21);
  if(step===1){
    text(293,78,'Основание',muted,17);
    text(293,109,'360°/6 = 60°',ink,18);
    text(293,141,'OA = OB = AB',accent,17);
  }else{
    const P=[228,158],Q=[352,158],C=[352,34],D=[228,34];
    poly([P,Q,C,D],mist);
    if(step===3){
      tri(P,Q,C,wash);
      line(P,C,accent,3);arc(C,90,135,36);
      text(326,104,'45°',red,16);
    }
    line(P,Q,accent,3);line(Q,C,accent,3);box([P,Q,C,D]);
    point(P,'A',0,23);point(Q,'B',0,23);point(C,'C',16,6);
    text(290,181,'R',accent,17);text(384,102,'h = R',accent);
  }
  text(210,216,['AB = R','AB = BC = R','∠ACB = 45°'][step-1],accent,18);
});

diagram('right-cone',[
  'Осевое сечение ASB с прямым углом при S. Образующие SA и SB равны, диаметр AB равен 2R.',
  'Высота SO перпендикулярна AB и делит угол ASB пополам. Отрезок OB равен радиусу R.',
  'В выделенном треугольнике SOB катеты SO и OB равны R. Полное сечение состоит из двух таких треугольников.'
],({step,tri,line,point,text,square})=>{
  const S=[210,33],A=[80,163],B=[340,163],O=[210,163];
  tri(A,S,B);
  if(step>=2){
    tri(S,O,B,wash);line(S,O,accent,3);square(S,O,B,10);
    point(O,'O',0,22);
    text(145,185,'R');text(275,185,'R');
    text(193,124,step===2?'?':'R',accent,18);
    text(237,105,'45°',red,16);
  }else{
    text(210,185,'2R',accent,18);
  }
  square(A,S,B,13);
  point(A,'A',-16,6);point(B,'B',16,6);point(S,'S',0,-11);
  line([140,93],[150,103]);line([270,103],[280,93]);
  if(step===3){text(112,91,'R√2',ink,18);text(308,91,'R√2',ink,18);}
  text(210,217,['SA = SB','SO = OB','Площадь сечения равна R²'][step-1],accent,17);
});
}
{
{
  diagram('half-area',[
    'В осевом сечении конуса радиус MB параллелен радиусу OA. Оба перпендикулярны оси SO. Искомое расстояние SM обозначено через x.',
    'Вложенные прямоугольные треугольники SMB и SOA подобны по общему углу при S.',
    'Малый конус занимает долю 1/√2 высоты. Его основание лежит ниже середины оси и имеет половину площади большого основания.'
  ],({step,tri,point,line,square,text})=>{
    const S=[210,29],O=[210,165],A=[340,165],M=[210,29+136/Math.SQRT2],B=[210+130/Math.SQRT2,M[1]];
    tri(S,[80,165],A,'none');
    if(step>1){
      tri(S,O,A,mist);
      tri(S,M,B,wash);
    }
    line(S,O,ink);
    line(M,B,accent,3);
    line([420-B[0],M[1]],M,muted,2);
    line(O,A,accent,3);
    square(S,M,B);
    square(S,O,A);
    point(S,'S',0,-11);
    point(O,'O',0,22);
    point(A,'A',16,6);
    point(M,'M',-19,-7);
    point(B,'B',18,3);
    text(192,75,'x',accent,18);
    text(258,116,'r',accent,18);
    text(276,187,'R',accent,18);
    text(330,53,'SO = H');
    if(step===3){
      line([200,97],[220,97],red,2);
      text(91,80,'Середина',red,16);
      text(91,105,'высоты',red,16);
      line([134,97],[200,97],red,1.5);
    }
    text(210,217,['MB ∥ OA','r/R = x/H','(x/H)² = 1/2,  x = H/√2'][step-1],accent,17);
  });

  diagram('frustum-side',[
    'Осевое сечение усечённого конуса. Радиусы PB и OA равны 3 и 6 м, высота OP равна 4 м.',
    'Перпендикуляр BN отсекает прямоугольник OPBN и прямоугольный треугольник BNA. Катет NA равен разности радиусов.',
    'Треугольник BNA с катетами 4 и 3 м. Его гипотенуза AB равна 5 м.'
  ],({step,point,line,square,text,poly,tri})=>{
    const O=[210,157],P=[210,49],A=[372,157],B=[291,49],N=[291,157];
    poly([[129,49],B,A,[48,157]]);
    if(step>1){
      poly([O,P,B,N],mist);
      tri(B,N,A,wash);
      line(B,N,accent,2.7);
      line(N,A,accent,2.7);
      square(P,B,N);
      square(B,N,A);
      point(N,'N',0,22);
      text(272,109,'4 м',accent);
      text(250,180,'3 м');
      text(336,180,'3 м',accent);
    }else{
      line(O,A,accent,2.7);
      text(291,180,'6 м',accent);
    }
    line(P,B,accent,2.7);
    line(P,O);
    line(A,B,step===3?red:ink,step===3?3:2.3);
    square(B,P,O);
    square(P,O,A);
    point(O,'O',-10,22);
    point(P,'P',-10,-12);
    point(A,'A',16,6);
    point(B,'B',15,-7);
    text(250,37,'3 м',accent);
    text(185,109,'4 м');
    text(365,104,step===3?'5 м':'?',red,18);
    text(210,215,['OP ⊥ PB,  OP ⊥ OA','NA = OA − ON','AB² = BN² + NA² = 25 м²'][step-1],accent,17);
  });

  diagram('middle-disk',[
    'В осевой трапеции половины параллельных сторон равны радиусам r и R. Площади оснований равны 4 и 16 квадратных дециметров.',
    'Отрезок через середину M высоты параллелен основаниям. MN составляет половину средней линии трапеции.',
    'Радиусы относятся как 2 к 3 к 4. Площади соответствующих кругов равны 4, 9 и 16 квадратным дециметрам.'
  ],({step,point,line,poly,square,text})=>{
    const O=[210,162],P=[210,42],A=[354,162],B=[282,42],M=[210,102],N=[318,102];
    poly([[138,42],B,A,[66,162]],mist);
    line(O,P);
    line(P,B,accent,3);
    line(O,A,accent,3);
    square(B,P,O);
    square(P,O,A);
    text(246,30,step===3?'2/√π':'r',accent,17);
    text(282,184,step===3?'4/√π':'R',accent,17);
    if(step>1){
      line([102,102],M,muted);
      line(M,N,red,3);
      point(N,'N',16,5);
      point(M,'M',-17,-8);
      square(P,M,N);
      line([204,72],[216,72],ink,2);
      line([204,132],[216,132],ink,2);
      text(265,91,step===2?'?':'3/√π',red,17);
    }
    text(210,215,['πr² = 4 дм²,  πR² = 16 дм²','MN = (r + R)/2','S = π · MN² = 9 дм²'][step-1],accent,17);
  });

  diagram('half-radius',[
    'В диаметральном сечении шара прямая через середину M радиуса OB перпендикулярна OB. Точка A лежит на сфере.',
    'Соединяем центр O с A. Радиус OA служит гипотенузой, а катеты OM и MA равны R/2 и r.',
    'Справа круг сечения и большой круг совмещены центрами. Зелёный круг сечения покрывает три четверти площади большого круга.'
  ],({step,point,line,circle,square,text,tri})=>{
    const x=step===3?112:210;
    const O=[x,107],B=[x,27],A=[x+40*Math.sqrt(3),67],M=[x,67];
    circle(O,80,ink,mist);
    if(step>1)tri(O,M,A,wash);
    line(O,B);
    line([2*x-A[0],67],M,muted);
    line(M,A,accent,3);
    line([x-6,47],[x+6,47],ink,2);
    line([x-6,87],[x+6,87],ink,2);
    square(O,M,A,9);
    point(O,'O',-8,20);
    point(A,'A',16,4);
    point(M,'M',-17,-6);
    point(B,'B',0,-10);
    text(x-24,95,'R/2');
    text(x+33,59,'r',accent,18);
    if(step>1)text(x+42,105,'R',ink,18);
    if(step===3){
      const C=[305,107];
      circle(C,80,ink,mist);
      circle(C,40*Math.sqrt(3),accent,wash);
      text(C[0],101,'Сечение',accent,17);
      text(C[0],128,'3/4',accent,22);
    }
    text(210,216,['OM = MB','r² = R² − (R/2)²','πr² / (πR²) = 3/4'][step-1],accent,17);
  });
}
}
{
{
function arc(path,[x,y],r,t0,t1) {
  path(Array.from({length:25},(_,i)=>{
    const t=(t0+(t1-t0)*i/24)*Math.PI/180;
    return [x+r*Math.cos(t),y+r*Math.sin(t)];
  }),red,2);
}
diagram('latitude',[
  'Сечение вдоль земной оси. Радиус OA образует с направлением экватора OE угол 60°.',
  'AH проведён к оси под прямым углом. Отрезки AH и OE параллельны, поэтому угол OAH равен 60°.',
  'Радиус параллели AH лежит напротив угла 30° при O и равен половине радиуса Земли OA.'
],({step:s,line,circle,path,point,text,square})=>{
  const O=[112,115], E=[200,115], A=[156,115-44*Math.sqrt(3)], H=[112,A[1]];
  circle(O,88,ink,mist);
  line([112,14],[112,210],muted,1.8);
  line([24,115],E,muted,1.8);
  square(H,O,[24,115],10);
  line(O,A,ink,2.7);arc(path,O,25,-60,0);
  text(165,93,'60°',red,16);
  point(O,'O',-16,22);point(E,'E',15,5);point(A,'A',16,-8);
  text(316,42,'Сечение по меридиану',muted,15);
  text(316,78,'OA = R');
  text(316,109,'∠AOE = 60°');
  if(s>1){
    line(H,A,accent,3.3);square(O,H,A,9);
    point(H,'H',-16,22,accent);
    arc(path,A,18,120,180);
    text(316,144,s===2?'∠OAH = 60°':'∠AOH = 30°',red,16);
    text(316,175,'AH = R · cos 60°',accent,16);
  }
  if(s===3){
    arc(path,O,37,-90,-60);
    text(313,209,'2π · AH = πR',accent,18);
  }
});

diagram('three-points',[
  'В плоскости ABC треугольник со сторонами 6, 8 и 10 см прямоугольный при C. Гипотенуза AB проходит через центр окружности сечения.',
  'Слева H делит диаметр AB пополам. Справа в другом масштабе показано сечение через O и AB. Отрезок OH перпендикулярен HA.',
  'Гипотенуза OA равна 13 см, радиус сечения HA равен 5 см. Катет OH равен 12 см.'
],({step:s,circle,tri,line,point,text,square})=>{
  const x=s===1?210:105;
  const H=[x,113],A=[x-68,113],B=[x+68,113],C=[x-68*0.28,113-68*0.96];
  text(x,21,'Плоскость ABC',muted,15);
  circle(H,68);tri(A,C,B,wash);square(A,C,B,10);
  point(A,'A',-15,5);point(B,'B',15,5);
  point(C,'C',-29,-2);
  text(x-29,93,'6');text(x+15,95,'8');
  if(s===1){
    text(x,139,'10');
    text(210,215,'6² + 8² = 10²',accent,18);
    return;
  }
  line(A,H,accent,3.3);point(H,'H',0,22,accent);
  text(x-36,135,'5',accent);text(x+36,135,'5');
  const O=[244,132],K=[376,132],T=[376,77];
  text(311,21,'Плоскость OAB',muted,15);
  tri(O,K,T,mist);line(K,T,accent,3.3);square(O,K,T,10);
  point(O,'O',-16,5);point(K,'H',0,22);point(T,'A',0,-11);
  text(306,91,'13');text(393,109,'5',accent);
  text(310,154,s===2?'?':'12',red,17);
  text(210,215,s===2?'AH = AB/2 = 5 см':'OH² = 13² − 5² = 144',accent,17);
});

diagram('shell',[
  'Центральное сечение полого шара — кольцо с внешним радиусом R и внутренним r.',
  'Вид сбоку. Касательная плоскость проходит через H перпендикулярно радиусу OH. Отрезок HA — радиус нового сечения.',
  'Слева треугольник OHA в разрезе, справа вид на круг с центром H. Квадрат его радиуса равен разности квадратов радиусов сфер.'
],({step:s,circle,line,text,point,square,tri})=>{
  const O=[105,110], H=[105,63.2], A=[167.4,63.2];
  text(105,20,s===1?'Через центр':'Вид сбоку',muted,15);
  circle(O,78,ink,wash);circle(O,46.8,ink,'#ffffff');
  if(s===1){
    line(O,[183,110],accent,3);
    line(O,[58.2,110],red,3);
    point(O,'O',0,24);
    text(83,100,'r',red,17);text(137,100,'R',accent,17);
    text(307,65,'Внешний круг',muted);
    text(307,96,'πR²',accent,18);
    text(307,136,'Отверстие',muted);
    text(307,167,'πr²',red,18);
    text(210,216,'Площадь кольца  π(R² − r²)',ink,17);
    return;
  }
  tri(O,H,A,'none');
  line([16,H[1]],[193,H[1]],muted,1.8);
  line(H,A,accent,3.3);line(O,H,red,2.6);
  square(O,H,A,9);
  point(O,'O',0,22);point(H,'H',-15,-9);point(A,'A',16,-9);
  if(s===2){
    text(306,59,'OA = R');
    text(306,95,'OH = r',red,17);
    text(306,130,'OH ⊥ HA');
    text(306,165,'HA² = OA² − OH²',accent,17);
    text(210,216,'Плоскость касается сферы в H',ink,16);
    return;
  }
  text(314,20,'Вид на сечение',muted,15);
  const K=[314,110],B=[376.4,110];
  circle(K,62.4,ink,wash);line(K,B,accent,3.3);
  point(K,'H',-13,5);point(B,'A',14,5);
  text(210,216,'π · HA² = π(R² − r²)',accent,17);
});

diagram('two-spheres',[
  'Сечение через центры A и B. Точка P принадлежит обеим сферам. PH перпендикулярен AB и служит радиусом общей окружности.',
  'Радиусы AP и BP равны 25 и 29 дм. Центральный отрезок длиной 36 дм разбит на AH и HB длинами x и 36 минус x.',
  'Центр H общей окружности находится в 15 дм от A и в 21 дм от B. Оба прямоугольных треугольника дают PH, равный 20 дм.'
],({step:s,circle,line,point,text,square,tri})=>{
  const k=s===1?2.9:6.4, x=s===1?192.5:190, y=s===1?111:159;
  const A=[x-15*k,y], B=[x+21*k,y], H=[x,y], P=[x,y-20*k];
  if(s===1){circle(A,25*k);circle(B,29*k);}
  tri(A,H,P,s===1?'none':mist);tri(B,H,P,s===1?'none':wash);
  line(H,P,accent,3.2);square(A,H,P,9);
  point(A,'A',-15,16);point(B,'B',15,16);
  point(H,'H',0,s===1?30:23,accent);point(P,'P',0,s===1?-20:-12,accent);
  if(s===1){
    text(147,75,'25');text(251,75,'29');
  }else{
    text(116,90,'25');text(282,90,'29');
    text(142,182,s===2?'x':'15');text(257,182,s===2?'36 − x':'21');
    text(213,101,s===2?'?':'20',accent,17);
  }
  text(210,218,['AB = 36 дм','25² − x² = 29² − (36 − x)²','PH = 20 дм,  L = 40π дм'][s-1],accent,17);
});
}
}
module.exports=out;
