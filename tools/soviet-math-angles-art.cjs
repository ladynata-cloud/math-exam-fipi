'use strict';
// Each diagram is built in a separate local frame. The same three stages go to the page and the print generator.
const {diagram,out,ink,accent,red,muted,wash,mist}=require('./soviet-math-space-art.cjs')();
{
// Planar cuts in true shape. Use short chords so the same arcs print in the vector PDF.
function mark(path,p,r,start,end) {
  path(Array.from({length:25},(_,i)=>{
    const t=(start+(end-start)*i/24)*Math.PI/180;
    return [p[0]+r*Math.cos(t),p[1]+r*Math.sin(t)];
  }),red,2);
}

diagram('slope-length',[
  'Из A опущен перпендикуляр AH высоты h. Отрезок HB лежит в плоскости и образует с BA угол 30°.',
  'Дуга при B отмечает угол 30° между AB и HB. Катет AH находится напротив этого угла.',
  'При отражении A относительно H получается точка A′. Два угла по 30° при B дают 60°, а стороны треугольника ABA′ равны.'
],({step,path,line,tri,square,point,text})=>{
  const mirror=step===3, h=mirror?72:128, x=mirror?142:98, y=mirror?105:167;
  const A=[x,y-h],H=[x,y],B=[x+h*Math.sqrt(3),y],P=[x,y+h];
  tri(A,H,B,mist);
  if(mirror){
    tri(P,H,B,wash);
    mark(path,B,32,150,180);
    point(P,'A′',-18,6);
    text(x-25,y+h/2+6,'h',accent,18);
    text(x+65,y+h/2+22,'2h',accent,17);
  }else{
    line(H,B,accent,3);
  }
  square(A,H,B,10);
  line(A,H,accent,3);
  point(A,'A',-15,4);point(H,'H',-16,6);point(B,'B',17,6);
  text(x-25,y-h/2+5,'h',accent,18);
  text(x+h*Math.sqrt(3)/2+13,y-h/2-9,mirror?'2h':'?',ink,18);
  if(step===2)line(A,B,accent,3);
  mark(path,B,32,180,210);
  text(B[0]-82,y-16,'30°',red,16);
  if(mirror)text(B[0]-82,y+27,'30°',red,16);
  text(210,216,['HB — проекция AB','sin 30° = AH/AB','AB = AA′ = 2h'][step-1],accent,17);
});

diagram('slope-shadow',[
  'Наклонная AB длины a образует угол 60° с горизонтальным лучом в плоскости.',
  'Перпендикуляр AH к плоскости отсекает на луче проекцию BH. Это катет, прилежащий к углу 60°.',
  'Углы при A и B равны 30° и 60°. Против угла 30° лежит проекция BH длины a/2.'
],({step,path,line,square,point,text})=>{
  const B=[156,162],H=[234,162],A=[234,162-78*Math.sqrt(3)];
  line([67,162],[332,162],muted,1.8);
  line(B,A,ink,2.7);
  mark(path,B,25,-60,0);
  text(202,141,'60°',red);
  point(A,'A',16,6);point(B,'B',-10,23);
  text(178,93,'a',ink,18);
  if(step>=2){
    line(A,H,muted,2.1);
    line(B,H,accent,3.8);
    square(B,H,A);
    point(H,'H',11,23);
    text(195,186,step===2?'?':'a/2',accent,17);
  }
  if(step===3){
    mark(path,A,27,90,120);
    text(214,109,'30°',red);
  }
  text(210,218,['AB = a','BH/AB = cos 60°','BH = a/2'][step-1],accent,17);
});

diagram('crossing',[
  'A на 2 м выше плоскости, B на 3 м ниже. AB пересекает проекцию HK в точке C. Угол наклона отмечен при C.',
  'Продолжаем AH вниз до точки D на уровне B. У прямоугольника HKBD вертикальные стороны длиной по 3 м.',
  'BD параллелен CH. Равные углы при B и C составляют по 30°. Высота AD вдвое короче гипотенузы AB.'
],({step,path,line,square,point,text})=>{
  const u=28,v=u*Math.sqrt(3);
  const A=[75,36],H=[75,36+2*u],B=[75+5*v,36+5*u],K=[B[0],H[1]],D=[H[0],B[1]],C=[75+2*v,H[1]];
  line([30,H[1]],[377,H[1]],muted,1.8);
  line(H,K,accent,2.5);
  line(A,H);line(K,B);
  square(A,H,C,9);square(C,K,B,9);
  line(A,B,ink,2.7);
  mark(path,C,27,180,210);
  text(C[0]-57,C[1]-10,'α',red,17);
  point(A,'A',-15,2);point(B,'B',step===1?16:0,step===1?6:23);point(C,'C',7,-11,red);
  point(H,'H',-16,19);point(K,'K',7,-12);
  text(47,69,'2 м');text(348,140,'3 м');
  text(225,33,'AB = 10 м',muted,17);
  if(step>=2){
    const E=[B[0]+28,B[1]];
    line(H,D,accent,2.6);line(D,B,accent,2.6);line(B,E,muted,1.8);
    square(H,D,B,9);square(K,B,E,9);
    point(D,'D',-16,6);text(45,147,'3 м',accent);
  }
  if(step===3){
    mark(path,B,30,180,210);text(B[0]-82,B[1]-16,'30°',red);
  }
  text(210,217,['α = ∠ACH','AD = 2 м + 3 м = 5 м','sin α = AD/AB = 1/2'][step-1],accent,17);
});

diagram('triangle-tilt',[
  'В плоскости ABC катеты AC и BC имеют длину a. Гипотенуза AB имеет длину a√2.',
  'Рядом в том же масштабе построен треугольник BCH. Угол при C равен 45°. Перпендикуляр BH к плоскости имеет длину a/√2.',
  'В третьем виде общая высота BH лежит напротив угла наклона гипотенузы AB. Этот угол равен 30°.'
],({step,path,line,tri,square,point,text})=>{
  const a=90,h=a/Math.sqrt(2),y=144;
  const A=[24,y],C=[114,y],B=[114,y-a];
  const C2=[160,y],H2=[160+h,y],B2=[160+h,y-h];
  const A3=[274,y],H3=[274+h*Math.sqrt(3),y],B3=[H3[0],y-h];
  text(210,22,'Треугольники в одном масштабе',muted,15);
  tri(A,C,B);square(A,C,B,9);line(A,B,accent,2.8);
  point(A,'A',0,22);point(C,'C',0,22);point(B,'B',0,-11);
  text(69,166,'a');text(130,105,'a');
  text(48,92,'a√2',accent,16);
  if(step===1){
    text(277,85,'AC = BC = a',ink,18);
    text(277,120,'AB² = a² + a²',accent,18);
  }
  if(step>=2){
    tri(C2,H2,B2,wash);line(B2,H2,red,2.8);square(C2,H2,B2,8);
    point(C2,'C',0,22);point(H2,'H',0,22);point(B2,'B',0,-11);
    mark(path,C2,17,-45,0);
    text(202,130,'45°',red,15);
  }
  if(step===2){
    text(323,95,'BC = a');text(323,129,'BH = a/√2',red,17);
  }
  if(step===3){
    tri(A3,H3,B3);line(B3,H3,red,2.8);line(A3,B3,accent,2.8);
    square(A3,H3,B3,8);mark(path,A3,27,-30,0);
    text(335,132,'α',red,17);
    point(A3,'A',0,22);point(H3,'H',0,22);point(B3,'B',0,-11);
  }
  text(210,207,['AB = a√2','BH = BC · sin 45°','sin α = BH/AB = 1/2'][step-1],accent,17);
});
}
{
{
  // Each stage looks straight at one indicated plane. Lengths within it
  // have a single scale. Angles here increase clockwise in SVG coordinates.
  const rad = deg => Math.PI * deg / 180;
  const polar = ([x,y],r,deg) => [x + r * Math.cos(rad(deg)),y + r * Math.sin(rad(deg))];
  function arc(path,p,r,start,end) {
    const n = Math.ceil((end-start)/4);
    path(Array.from({length:n+1},(_,i)=>polar(p,r,start+(end-start)*i/n)),red,2);
  }
  function tick(line,p,q) {
    const mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
    const a=90+Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;
    line(polar(mid,6,a),polar(mid,6,a+180),red,2);
  }
  function slope({tri,point,text,line,path,square},angle,end,caption,shadow=false) {
    const h=124, w=h/Math.tan(rad(angle)), x=210-w/2;
    const P=[x,38], H=[x,162], T=[x+w,162];
    tri(P,H,T);
    line(...(shadow?[H,T]:[P,T]),accent,3);
    square(P,H,T,11);
    arc(path,T,30,180,180+angle);
    point(P,'P',-12,-6);
    point(H,'H',-14,12);
    point(T,end,14,9);
    text(x-19,104,'a');
    text(235,86,angle===45?'a√2':'2a',shadow?ink:accent,17);
    text(T[0]-(angle===45?59:80),angle===45?144:146,angle+'°',red);
    text(210,212,caption,accent,17);
  }
  diagram('perpendicular-slopes',[
    'Сечение PHA. Угол A равен 45°, H — вершина прямого угла. Гипотенуза PA равна a√2.',
    'Сечение PHB. Угол B равен 30°, а угол H прямой. Гипотенуза PB вдвое длиннее PH.',
    'В плоскости APB наклонные PA и PB образуют прямой угол при P. Искомая длина AB равна a√6.'
  ],g=>{
    if(g.step===1)return slope(g,45,'A','PA² = a² + a² = 2a²');
    if(g.step===2)return slope(g,30,'B','PB = 2 · PH = 2a');
    const {tri,line,point,text,square}=g;
    const P=[124,164], A=[124,42], B=[124+122*Math.SQRT2,164];
    tri(A,P,B,wash);
    line(A,B,accent,3);
    square(A,P,B,11);
    point(A,'A',-14,-5);
    point(P,'P',-14,10);
    point(B,'B',15,9);
    text(95,108,'a√2');
    text(210,184,'2a');
    text(240,88,'a√6',accent,18);
    text(210,217,'AB² = PA² + PB² = 6a²',accent,17);
  });
  diagram('equal-slopes',[
    'В прямоугольном треугольнике PHA угол при A равен 45°. У наклонной PB та же высота и тот же наклон.',
    'В плоскости APB стороны PA и PB отмечены одинаковыми штрихами. Угол между ними равен 60°.',
    'В равностороннем треугольнике APB все три угла по 60°. Длина AB равна a√2.'
  ],g=>{
    if(g.step===1)return slope(g,45,'A','PA = PB = a√2');
    const {step,tri,line,point,text,path}=g;
    const P=[210,34], A=polar(P,151,120), B=polar(P,151,60);
    tri(P,A,B,step===3?wash:mist);
    tick(line,P,A); tick(line,P,B);
    point(P,'P',0,-10);
    point(A,'A',-15,9);
    point(B,'B',15,9);
    text(143,97,'a√2');
    text(277,97,'a√2');
    arc(path,P,25,60,120);
    text(210,89,'60°',red);
    if(step===3){
      line(A,B,accent,3);
      tick(line,A,B);
      arc(path,A,24,-60,0);
      arc(path,B,24,180,240);
      text(176,149,'60°',red,15);
      text(244,149,'60°',red,15);
    }
    text(210,211,step===2?'∠PAB = ∠PBA':'AB = PA = PB = a√2',accent,17);
  });
  diagram('shadow-angle',[
    'Сечение PHA с прямым углом при H. Катет AH, прилежащий к углу 30°, равен a√3.',
    'Вид сверху. Проекции HA и HB длины a√3 образуют угол 120°. Соединяем A и B.',
    'Высота HM делит угол при H пополам. Угол AHM равен 60°, угол AMH прямой, а половина основания равна 3a/2.'
  ],g=>{
    if(g.step===1)return slope(g,30,'A','AH = BH = a√3',true);
    const {step,tri,line,point,text,path,square}=g;
    const H=[210,48], A=polar(H,186,150), B=polar(H,186,30), M=[210,141];
    tri(H,A,B,mist);
    line(A,B,accent,3);
    point(H,'H',0,-13);
    point(A,'A',-15,8);
    point(B,'B',15,8);
    text(114,83,'a√3');
    text(306,83,'a√3');
    if(step===2) {
      arc(path,H,29,30,150);
      text(210,110,'120°',red,17);
      text(210,205,'HA = HB,  ∠AHB = 120°',accent,17);
    }else{
      line(H,M,muted,2);
      square(A,M,H,10);
      arc(path,H,30,90,150);
      text(175,110,'60°',red);
      tick(line,A,M); tick(line,M,B);
      point(M,'M',0,24);
      text(130,169,'3a/2',accent);
      text(290,169,'3a/2',accent);
      text(210,211,'AB = 2 · AM = 3a',accent,17);
    }
  });
  diagram('plane-edge',[
    'Поперечное сечение. Линия пересечения плоскостей видна с торца как точка O. Следы плоскостей образуют угол 30°.',
    'Отрезок AB перпендикулярен плоскости β. В сечении отмечен прямой угол ABO. Длина AB равна a.',
    'В треугольнике AOB отрезок AO лежит против прямого угла. Он вдвое длиннее катета AB.'
  ],({step,tri,line,point,circle,text,path,square})=>{
    const O=[88,162], A=polar(O,244,-30), B=[A[0],162], D=[357,162];
    if(step>=2)tri(O,A,B,wash);
    line(O,D,ink);
    line(O,polar(O,278,-30),ink);
    line(O,A,step===2?ink:accent,step===2?2.3:3);
    arc(path,O,35,-30,0);
    text(170,146,'30°',red);
    text(354,30,'α');
    text(374,167,'β');
    point(A,'A',-7,-14);
    circle(O,7,ink,'#ffffff',1.8);
    point(O,'O',-18,6);
    if(step>=2){
      line(A,B,accent,3);
      square(O,B,A,11);
      point(B,'B',0,23);
      text(318,107,'a',accent,18);
    }
    if(step===3)text(187,84,'2a',accent,18);
    text(210,214,['Сечение через A поперёк l','AB ⟂ β,  AB = a','AO = AB / sin 30° = 2a'][step-1],accent,17);
  });
}
}
{
{
// Arc in a true-size section. Its endpoint rays lie along v→a and v→b.
function mark(path,a,v,b,r){
  const bearing=p=>Math.atan2(p[1]-v[1],p[0]-v[0]);
  const start=bearing(a), diff=bearing(b)-start;
  const turn=Math.atan2(Math.sin(diff),Math.cos(diff));
  path(Array.from({length:25},(_,i)=>{
    const t=start+turn*i/24;
    return [v[0]+r*Math.cos(t),v[1]+r*Math.sin(t)];
  }),red,2.4);
}
diagram('plane-ratio',[
  'Слева AH перпендикулярен линии пересечения m. Справа в сечении поперёк m видны следы плоскостей с вершиной H.',
  'Перпендикуляр AK длины x опущен на второй след. Гипотенуза AH вдвое длиннее. Дугой отмечен угол AHK.',
  'В поперечном сечении катет AK лежит напротив угла 30°. Отношение AK к AH равно одной второй.'
],({step:s,path,line,tri,point,square,text})=>{
  const U=[72,66],V=[72,166],right=[132,166];
  const H=[181,166], K=[181+100*Math.sqrt(3),166], A=[K[0],66];
  text(78,26,'Первая плоскость',muted,15);
  line([19,166],right);
  line(U,V,accent,2.8);
  square(U,V,right,11);
  point(U,'A',-16,3);point(V,'H',0,22);text(132,151,'m');
  text(284,26,'Сечение поперёк m',muted,15);
  if(s>1)tri(H,K,A,wash);
  line(H,[392,166]);
  line(H,A,accent,2.8);
  mark(path,A,H,K,39);
  point(H,'H',-9,22);
  point(A,'A',15,1);
  if(s>1){
    line(A,K,ink,2.6);
    square(H,K,A,11);
    point(K,'K',4,22);
    text(K[0]+18,121,'x');text(254,102,'2x',accent,18);
    text(255,154,s===2?'α':'30°',red,17);
  }
  text(210,217,['AH ⊥ m','AK ⊥ HK','sin α = AK/AH = 1/2'][s-1],accent,17);
});

diagram('common-base',[
  'Два отдельных вида на треугольники ABC и ABD. Высоты CM и DM перпендикулярны общему основанию в его середине M.',
  'Вид вдоль AB. В треугольнике CMD сторона CM равна 5 м, а стороны CD и DM равны 35 м. Дуга отмечает угол CMD.',
  'Из D проведена высота DN к середине N стороны CM. Катет MN равен 2,5 м, гипотенуза MD равна 35 м.'
],({step:s,line,path,tri,point,square,text})=>{
  if(s===1){
    text(210,23,'Два вида · разные масштабы',muted,15);
    for(const [x,y,k,h,v,n] of [[109,138,7,5,'C',13],[308,167,3.5,35,'D',37]]){
      const A=[x-12*k,y],B=[x+12*k,y],M=[x,y],T=[x,y-h*k];
      tri(A,T,B,wash);
      line(T,M,accent,2.5);
      square(A,M,T,8);
      point(A,'A',0,22);point(B,'B',0,22);
      point(T,v,v==='D'?22:0,v==='D'?3:-12);point(M,'M',0,22,accent);
      text((x+A[0])/2-(v==='C'?6:15),(y+T[1])/2-12,String(n));
      text(x,212,'AB = 24 м',muted);
    }
    return;
  }
  // With CM vertical the base angles are equal. Keep the 1:7 ratio exact.
  const C=[54,75], M=[54,123], N=[54,99], D=[54+24*Math.sqrt(195),99];
  text(210,24,'Вид вдоль AB · длины в метрах',muted,15);
  tri(C,M,D,wash);
  line(C,M,accent,2.7);
  point(C,'C',0,-12);point(M,'M',0,23);point(D,'D',10,-12);
  text(218,74,'35');text(218,137,'35');
  if(s===2)text(31,105,'5',accent,17);
  else{
    path([N,D],muted,1.8,'none',false,'5 4');
    square(C,N,D,9);
    point(N,'N',-17,6);
  }
  mark(path,C,M,D,17);
  text(210,174,s===2?'CM = 5 м':'MN = 5/2 м',accent,17);
  text(210,209,s===2?'∠CMD — угол между высотами':'cos ∠CMD = MN/DM = 1/14',red,17);
});

diagram('dihedral',[
  'Отдельные виды на грани. На первой AA₁ перпендикулярен ребру. На второй отрезок B₁B переносится к A₁C, образуя прямоугольник.',
  'Треугольник ACB прямоугольный при C. Гипотенуза AB равна 7, катет CB равен 6. В поперечном сечении AC соединяет концы лучей угла.',
  'В плоскости, перпендикулярной ребру, стороны A₁A и A₁C равны 3 и 4. Угол между ними равен 60°.'
],({step:s,line,tri,poly,point,square,box,text,path})=>{
  if(s===1){
    text(106,25,'Первая грань',muted);
    text(311,25,'Вторая грань',muted);
    const H=[38,163], K=[176,163], A=[38,94];
    line(H,K);line(H,A,accent,2.7);square(A,H,K,10);
    point(H,'A₁',0,23);point(K,'B₁',0,23);point(A,'A',0,-12);
    text(18,134,'3',accent);text(107,151,'6');
    const F=[242,163],G=[380,163],B=[380,71],C=[242,71];
    const rect=[F,G,B,C];
    poly(rect,wash);line(F,C,accent,2.7);box(rect);
    point(F,'A₁',0,23);point(G,'B₁',0,23);
    point(B,'B',0,-12);point(C,'C',0,-12,accent);
    text(310,151,'6');text(399,123,'4');text(223,123,'4',accent);
    path([[345,112],[276,112]],accent,2.5);
    path([[285,106],[276,112],[285,118]],accent,2.5);
    text(210,215,'Перенос вдоль ребра · B → C',accent,16);
    return;
  }
  text(101,25,'Плоскость ACB',muted);
  text(310,25,'Поперёк ребра',muted);
  const J=[29,162], K=[173,162], T=[29,162-24*Math.sqrt(13)];
  tri(T,J,K);line(T,J,accent,2.6);square(T,J,K,10);
  point(T,'A',-6,-12);point(J,'C',0,22,accent);point(K,'B',0,22);
  text(101,148,'6');text(110,106,'7');
  const H=[236,162], C=[380,162], A=[290,162-54*Math.sqrt(3)];
  tri(H,A,C,wash);line(A,C,accent,2.6);
  mark(path,A,H,C,27);
  point(A,'A',0,-12);point(H,'A₁',0,22);point(C,'C',0,22,accent);
  text(244,111,'3');text(310,184,'4');
  if(s===3){
    text(357,110,'√13',accent,16);
    text(289,145,'60°',red,17);
  }
  text(210,215,s===2?'AC² = AB² − BC²':'cos ∠AA₁C = (9 + 16 − 13)/24',accent,17);
});

diagram('face-area',[
  'Пример с шестиугольным основанием. В основании OM перпендикулярен AB. В боковой грани апофема VM перпендикулярна той же стороне в её середине.',
  'В сечении MOV высота VO перпендикулярна OM. При сложении площадей треугольников общий множитель равен половине периметра.',
  'Угол OMV отмечен дугой при M. Отношение OM к VM равно отношению площади основания к площади боковой поверхности.'
],({step:s,line,tri,point,square,text,path})=>{
  if(s===1){
    // A regular hexagonal base. The scales of the two faces agree.
    const r=46*Math.sqrt(3);
    for(const [x,h,id,label] of [[107,r,'O','В основании'],[312,5*r/3,'V','На боковой грани']]){
      const A=[x-46,174],B=[x+46,174],M=[x,174],T=[x,174-h];
      text(x,22,label,muted,15);
      tri(A,T,B,id==='O'?wash:mist);
      line(T,M,accent,2.7);
      square(T,M,B,10);
      point(A,'A',0,22);point(B,'B',0,22);
      point(M,'M',0,22,accent);
      point(T,id,id==='O'?0:20,id==='O'?-12:2);
    }
    text(210,219,'Пример для шестиугольной пирамиды',muted,15);
    return;
  }
  const M=[36,176],O=[138,176],V=[138,40];
  text(100,23,'Сечение',muted);
  tri(M,O,V,wash);line(V,M,accent,2.7);square(M,O,V,12);
  point(M,'M',-3,23);point(O,'O',3,23);point(V,'V',17,5);
  mark(path,O,M,V,33);text(87,158,'α',red,19);
  text(291,48,'P — периметр основания',muted,16);
  text(291,86,'Q = P · OM/2',ink,18);
  text(291,121,'S = P · VM/2',ink,18);
  if(s===3){
    text(291,161,'cos α = OM/VM',accent,18);
    text(291,197,'α = arccos(Q/S)',red,18);
  }
});
}
}
module.exports=out;
