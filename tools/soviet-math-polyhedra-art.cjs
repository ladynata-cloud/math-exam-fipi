'use strict';
// Each diagram is built in a separate local frame. The same three stages go to the page and the print generator.
const {diagram,out,ink,accent,red,muted,wash,mist}=require('./soviet-math-space-art.cjs')();
{
// The plane through the edge and its orthogonal projection is shown face on.
diagram('tilted-height',[
  'Ребро AB образует с нижней плоскостью угол 30°. Из B проведена высота BH. В точке H отмечен прямой угол.',
  'Ребро AB длиной 15 см образует с проекцией AH угол 30°. Высота BH лежит напротив этого угла.',
  'Точка C симметрична B относительно AH. Два угла по 30° при A дают 60°. Треугольник ABC равносторонний, H — середина BC.'
],({step,path,tri,line,point,text,square})=>{
  const check=step===3, h=check?85:106;
  const A=[28,check?106:157], H=[28+h*Math.sqrt(3),A[1]];
  const B=[H[0],H[1]-h], C=[H[0],H[1]+h];
  function angle(sign){
    const arc=Array.from({length:13},(_,i)=>{
      const t=sign*i*Math.PI/72;
      return [A[0]+37*Math.cos(t),A[1]+37*Math.sin(t)];
    });
    path(arc,red,2);
    text(A[0]+69,A[1]+sign*18+5,'30°',red);
  }
  if(check){
    tri(A,B,C,mist);
    line(A,C,accent,2.8);
    angle(1);
    point(C,'C',0,22);
  }else{
    line([12,H[1]],[H[0]+21,H[1]],muted,1.8);
    line([12,B[1]],[H[0]+21,B[1]],muted,1.8);
  }
  tri(A,B,H,wash);
  line(A,B,step===2?ink:accent,3);
  if(step===2)line(A,H,accent,3.2);
  line(B,H,red,3);
  square(B,H,A,11);
  point(A,'A',-11,check?6:20);
  point(B,'B',check?16:0,check?5:-11);
  point(H,'H',check?16:0,check?6:22);
  text((A[0]+B[0])/2-14,(A[1]+B[1])/2-15,'15 см',step===2?ink:accent,16);
  angle(-1);
  if(!check){
    text(327,57,step===1?'Высота':'Проекция',muted,17);
    text(327,91,step===1?'BH ⊥ AH':'∠BAH = 30°',ink,18);
    text(327,126,step===1?'BH = ?':'BH = 15 · sin 30°',red,17);
    text(210,214,step===1?'AB — боковое ребро':'AH — проекция ребра AB',accent,17);
  }else{
    text(310,44,'Проверка',muted,17);
    text(310,78,'∠BAC = 60°',ink,18);
    text(310,111,'AB = AC = BC',ink,18);
    text(310,144,'BC = 15 см',accent,18);
    text(310,180,'BH = 7,5 см',red,18);
  }
});

// In these two problems the base and section share a segment, drawn in each plane separately.
function baseSquare({poly,box,point,line,text},x,y,a,label){
  const A=[x,y],B=[x+a,y],C=[x+a,y-a],D=[x,y-a],corners=[A,B,C,D];
  poly(corners,mist);
  box(corners);
  line(A,C,accent,3);
  point(A,'A',-14,6);point(B,'B',14,6);
  point(C,'C',14,6);point(D,'D',-14,6);
  text(x+a/2,y+22,label,ink,17);
  text(x+a+16,y-a/2+5,label,ink,17);
}

function prismRectangle({poly,box,point,line,text},x,y,w,h,top,labels,fill,diagonal=false){
  const A=[x,y],P=[x+w,y],U=[x+w,y-h],V=[x,y-h],corners=[A,P,U,V];
  poly(corners,fill);
  box(corners);
  if(diagonal)line(A,U,red,3);
  line(A,P,accent,3);
  point(A,'A',-14,5);point(P,top,14,5);
  point(U,top+'₁',17,5);point(V,'A₁',-17,5);
  text(x+w/2,y+22,labels[0],accent,17);
  text(x+w+17,y-h/2+5,labels[1],ink,17);
}

diagram('square-diagonal',[
  'В квадрате ABCD сторона равна 12 см. Диагональ AC служит гипотенузой прямоугольного треугольника ABC.',
  'Слева квадрат основания. Справа прямоугольное сечение ACC₁A₁. Один и тот же отрезок AC показан в обеих плоскостях.',
  'В сечении диагональ призмы AC₁ соединяет противоположные вершины прямоугольника. Её квадрат равен квадрату AC плюс квадрат CC₁.'
],draw=>{
  const {step,text}=draw;
  baseSquare(draw,30,162,126,'12');
  if(step===1){
    text(302,51,'Основание',muted,17);
    text(302,85,'AB² = 144 см²',ink,18);
    text(302,119,'AC² = 2 · AB²',ink,18);
    text(302,153,'AC² = 288 см²',accent,18);
  }else{
    prismRectangle(draw,227,162,108*Math.SQRT2,126,'C',['12√2','14'],wash,step===3);
    if(step===3)text(282,94,'22',red,17);
  }
  text(210,217,['AC² = 12² + 12²','AC ⟂ CC₁','AC₁ = √(288 + 14²) = 22 см'][step-1],step===3?red:accent,17);
});

diagram('diagonal-area',[
  'Боковая грань ABB₁A₁ — прямоугольник со сторонами a и h. Его площадь Q равна ah.',
  'Слева боковая грань, справа квадрат основания. Его диагональ AC в корень из двух раз длиннее AB.',
  'Слева грань ширины a, справа сечение ширины a√2. Оба прямоугольника имеют высоту h. Их площади равны Q и Q√2.'
],draw=>{
  const {step,text}=draw;
  prismRectangle(draw,43,161,110,122,'B',['a','h'],mist);
  text(98,107,'Q',ink,20);
  if(step===1){
    text(302,56,'Боковая грань',muted,17);
    text(302,91,'AB = a',accent,18);
    text(302,126,'AA₁ = h',ink,18);
  }else if(step===2){
    baseSquare(draw,245,161,110,'a');
    text(300,24,'Основание',muted,16);
  }else{
    const w=110*Math.SQRT2;
    prismRectangle(draw,220,161,w,122,'C',['a√2','h'],wash);
    text(220+w/2,107,'Q√2',accent,20);
  }
  text(210,217,['Q = a · h','AC² = a² + a² = 2a²','S = a√2 · h = Q√2'][step-1],accent,18);
});

// Three independent face views at a common scale. Signed offsets around the base sum to zero.
diagram('edge-gaps',[
  'Боковая грань с вертикальными рёбрами длиной 5 см. Высота 2 см проведена горизонтально. Оба конца общего перпендикуляра отмечены квадратиками.',
  'Три боковые грани показаны каждая в своей плоскости. Боковые рёбра по 5 см. Высоты к этим рёбрам равны 2, 3 и 4 см.',
  'Под каждой гранью подписана её площадь. Сумма 10, 15 и 20 квадратных сантиметров равна 45 квадратным сантиметрам.'
],({step,poly,line,square,text})=>{
  function face(cx,cy,scale,gap,offset){
    const x=cx-gap*scale/2,z=cx+gap*scale/2,h=5*scale/2,k=offset*scale/2;
    const A=[x,cy+h+k],B=[x,cy-h+k],C=[z,cy-h-k],D=[z,cy+h-k];
    const M=[x,cy],N=[z,cy];
    poly([A,B,C,D],mist);
    line(A,B,accent,3);line(C,D,accent,3);
    line(M,N,red,2.8);
    square(A,M,N,9);square(M,N,D,9);
    text(x-16,cy+5,'5',accent,17);
    text(cx,cy-10,String(gap),red,17);
    if(step===2)text(cx,184,'5 · '+gap,ink,17);
    if(step===3)text(cx,184,String(5*gap)+' см²',ink,17);
  }
  if(step===1){
    face(102,99,29,2,0.6);
    text(290,56,'Боковая грань',muted,17);
    text(290,90,'Ребро 5 см',accent,18);
    text(290,124,'Высота 2 см',red,18);
  }else{
    face(68,88,21,2,0.6);
    face(208,88,21,3,0.8);
    face(348,88,21,4,-1.4);
  }
  text(210,216,['5 · 2 = 10 см²','На каждой грани ребро равно 5 см','5 · (2 + 3 + 4) = 45 см²'][step-1],accent,17);
});
}
{
diagram('box-length',[
  'Первый случай. Вид на основание. Отрезки AB длиной 2 и BC длиной 1 образуют прямой угол. Диагональ AC служит гипотенузой.',
  'Слева основание, справа сечение через AC и CK. В обоих треугольниках выделен один и тот же отрезок AC длиной √5. Прямые углы при B и C.',
  'Три сечения в разных масштабах. Катеты равны √5 и 2, √13 и 6, √72 и 7. Пространственные диагонали равны 3, 7 и 11.'
],({step,tri,line,point,text,square})=>{
  if(step<3){
    const A=[26,150],B=[182,150],C=[182,72];
    text(104,30,'Основание',muted,17);
    tri(A,B,C,mist);square(A,B,C);
    line(A,C,accent,3);
    point(A,'A',-13,6);point(B,'B',14,6);point(C,'C',14,6);
    text(104,175,'2');text(198,117,'1');
    text(95,99,step===1?'?':'√5',accent,18);
    if(step===1){
      text(310,55,'Первый случай',muted,17);
      text(310,94,'AC² = AB² + BC²',ink,18);
      text(310,131,'AC² = 2² + 1²',ink,18);
    }else{
      const P=[245,150],Q=[385,150],K=[385,150-280/Math.sqrt(5)];
      tri(P,Q,K,wash);square(P,Q,K);
      line(P,Q,accent,3);line(P,K,red,3);
      point(P,'A',-13,6);point(Q,'C',14,6);point(K,'K',14,6);
      text(315,175,'√5',accent,18);text(403,94,'2');
      text(286,75,'AK',red,18);
    }
    text(210,216,step===1?'AC² = 5':'AK² = AC² + CK² = 5 + 2²',accent,18);
  }else{
    const cases=[[67,5,2,3,41,'1, 2, 2'],[200,13,6,7,17,'2, 3, 6'],[334,72,7,11,12,'6, 6, 7']];
    for(const [x,p,h,d,k,label] of cases){
      const w=Math.sqrt(p)*k,A=[x-w/2,151],C=[x+w/2,151],K=[x+w/2,151-k*h];
      tri(A,C,K,wash);square(A,C,K,9);line(A,K,red,3);
      text(x,23,label,muted,17);
      text(x,176,'√'+p,accent,17);
      text(C[0]+15,157-k*h/2,String(h));
      text(x-16,145-k*h/2,String(d),red,18);
    }
    text(210,216,'AK² = a² + b² + c²',accent,18);
  }
});

diagram('two-diagonals',[
  'Основание ABCD — параллелограмм со сторонами 8 и 6 м. Выделены диагонали AC и BD. Длина AC равна 12 м, квадрат BD равен 56 м².',
  'В двух прямоугольных треугольниках одинаковый вертикальный катет 5 м. Горизонтальные катеты равны 12 и √56 м. Прямые углы при C и D.',
  'Два прямоугольных сечения в одном масштабе. В левом сечении обе диагонали имеют длину 13 м, в правом обе имеют длину 9 м.'
],({step,poly,tri,line,point,text,square})=>{
  if(step===1){
    // cos DAB = (12² − 8² − 6²)/(2 · 8 · 6) = 11/24.
    const A=[24,155],B=[168,155],D=[73.5,155-4.5*Math.sqrt(455)],C=[D[0]+144,D[1]];
    poly([A,B,C,D],mist);line(A,C,accent,3);line(B,D,red,3);
    point(A,'A',-13,6);point(B,'B',4,22);point(C,'C',12,-6);point(D,'D',-6,-10);
    text(96,179,'8 м');text(25,106,'6 м');
    text(326,45,'Основание',muted,17);
    text(326,82,'AC = 12 м',accent,18);
    text(326,119,'BD² = 200 − 144',ink,17);
    text(326,156,'BD² = 56 м²',red,18);
    text(210,216,'AC² + BD² = 2 · (8² + 6²)',accent,18);
  }else{
    function section(x,w,names,len,calc,answer){
      const P=[x,150],Q=[x+w,150],T=[x+w,70],U=[x,70];
      if(step===2)tri(P,Q,T,wash);
      else{
        poly([P,Q,T,U],mist);
        square(P,U,T,9);
      }
      line(P,T,red,3);square(P,Q,T,9);
      point(P,names[0],-13,6);point(Q,names[1],13,6);point(T,names[2],13,6);
      text(x+w/2,28,step===2?calc:answer,step===2?ink:red,17);
      text(x+w/2,175,len,accent,17);
      text(x+w+14,113,'5');
    }
    section(24,192,'ACK','12 м','AK² = 144 + 25','Две по 13 м');
    section(267,16*Math.sqrt(56),'BDL','√56 м','BL² = 56 + 25','Две по 9 м');
    text(210,216,step===2?'CK = DL = 5 м':'13² − 9² = 12² − 56 = 88',accent,18);
  }
});

diagram('cube-distance',[
  'Сечение плоскостью через ребро AB и диагональ куба BK. Угол A прямой, AK — диагональ грани. На рисунке A не совпадает с концами BK.',
  'Из вершины A проведена высота AH к гипотенузе BK. Угол AHK прямой. Катеты исходного треугольника равны a и a√2, гипотенуза равна a√3.',
  'В сечении выделены высота AH и проекция BH ребра AB. Удвоенную площадь можно вычислить по двум катетам или по гипотенузе и высоте.'
],({step,tri,line,point,text,square})=>{
  const B=[22,157],K=[238,157],H=[94,157],A=[94,157-72*Math.SQRT2];
  tri(B,A,K,mist);
  if(step>1){
    tri(A,H,K,wash);line(A,H,red,3);
    square(A,H,K,10);point(H,'H',0,22);
    if(step===3)line(B,H,accent,3);
  }
  square(B,A,K,14);
  line(A,B,accent,3);
  point(B,'B',-13,6);point(A,'A',0,-11);point(K,'K',13,6);
  text(39,104,'a',accent,18);
  text(180,95,step===1?'AK':'a√2',ink,17);
  if(step===1){
    text(331,44,'На конце BK',muted,17);
    text(331,76,'Расстояние 0',ink,17);
    text(331,122,'Вне BK',muted,17);
    text(331,154,'AB — ребро',accent,17);
  }else{
    text(177,181,'BK = a√3',ink,17);
    if(step===2){
      text(331,48,'Сечение ABK',muted,17);
      text(331,84,'BK² = a² + 2a²',ink,17);
      text(331,120,'BK² = 3a²',ink,18);
      text(331,156,'AH ⊥ BK',red,18);
    }else{
      text(331,48,'Одна площадь',muted,17);
      text(331,84,'2S = a · a√2',ink,17);
      text(331,120,'2S = a√3 · AH',ink,17);
      text(331,156,'BH = a/√3',accent,17);
    }
  }
  text(210,216,['AK — диагональ грани','AH — расстояние от A до BK','AH = a√6/3'][step-1],step===1?accent:red,18);
});

diagram('slanted-base',[
  'Основание ABCD. Угол DAB равен 30°. Высота DH к стороне AB образует прямой угол с AB и равна половине стороны AD длиной 6 м.',
  'Развёртка боковых граней. Полоса высотой 5 м состоит из прямоугольников шириной 8, 6, 8 и 6 м. Их площади равны 40, 30, 40 и 30 м².',
  'Развёртка всего параллелепипеда. К боковой полосе присоединены два одинаковых основания площадью по 24 м². Площади граней подписаны в квадратных метрах.'
],({step,path,poly,tri,line,point,text,square,box})=>{
  if(step===1){
    const A=[30,148],B=[158,148],D=[30+48*Math.sqrt(3),100],C=[D[0]+128,100],H=[D[0],148];
    poly([A,B,C,D],mist);tri(A,H,D,wash);
    line(D,H,red,3);square(D,H,B,9);
    path(Array.from({length:13},(_,i)=>{
      const t=i*Math.PI/72;
      return [A[0]+24*Math.cos(t),A[1]-24*Math.sin(t)];
    }),accent,2);
    point(A,'A',-13,6);point(B,'B',8,20);point(C,'C',12,-6);
    point(D,'D',-4,-11);point(H,'H',0,22);
    text(87,143,'30°',accent);text(60,106,'6 м');text(73,175,'8 м');
    text(332,47,'Высота DH',muted,17);
    text(332,83,'DH = 6/2',ink,18);
    text(332,119,'DH = 3 м',red,18);
    text(332,155,'8 · 3 = 24 м²',accent,18);
    text(210,216,'Площадь одного основания',accent,18);
  }else{
    const full=step===3,k=full?13:12,y=full?83:72,x=210-14*k;
    const P=[x,y],Q=[x+28*k,y],R=[Q[0],y+5*k],T=[x,R[1]];
    if(full){
      const u=3*Math.sqrt(3)*k;
      for(const [a,sign] of [[P,-1],[T,1]]){
        const b=[a[0]+8*k,a[1]],c=[b[0]+u,a[1]+sign*3*k],d=[a[0]+u,c[1]];
        poly([a,b,c,d],wash);
        text(x+4*k+u/2,(a[1]+c[1])/2+6,'24',accent,17);
      }
      text(302,61,'Площади в м²',muted,17);
    }else text(210,37,'Площади боковых граней в м²',muted,17);
    poly([P,Q,R,T],mist);box([P,Q,R,T]);
    for(const t of [8,14,22]){
      const U=[x+t*k,y],V=[U[0],T[1]];
      line(U,V);square(V,U,Q,9);square(U,V,R,9);
    }
    for(const t of [4,11,18,25]){
      const width=(t===4||t===18)?8:6;
      text(x+t*k,y+2.5*k+6,String(5*width),ink,18);
      if(!full)text(x+t*k,T[1]+25,width+' м',accent,17);
    }
    if(!full)text(20,108,'5 м',accent,17);
    text(210,218,full?'2 · (24 + 40 + 30) = 188 м²':'28 · 5 = 140 м²',accent,18);
  }
});
}
{
diagram('equal-edges',[
  'Высота SO перпендикулярна проекции OA бокового ребра SA. У всех четырёх рёбер длина 13 см, а высота SO общая.',
  'Вид сверху. В прямоугольнике ABCD со сторонами 8 и 6 см диагонали пересекаются в центре O. Отрезок OA равен половине диагонали AC.',
  'Сечение SAC. Высота SO делит диагональ AC пополам. Гипотенуза SA равна 13 см, катет OA равен 5 см. Высота равна 12 см.'
],({step,tri,poly,box,line,text,square,point})=>{
  if(step===1){
    const S=[49,33],O=[49,165],A=[104,165];
    tri(S,O,A,wash);
    line(S,O,red,3);line(O,A,accent,3);square(S,O,A,10);
    point(S,'S',0,-11);point(O,'O',-14,6);point(A,'A',14,6);
    text(32,103,'h',red,18);
    text(111,96,'13 см',ink,17);
    text(77,186,'?',accent,17);
    text(281,47,'Высота SO = h',muted,17);
    text(281,84,'SA = SB = SC = SD',ink,17);
    text(281,121,'OA² = 13² − h²',ink,18);
    text(281,158,'OA = OB = OC = OD',accent,17);
  }else if(step===2){
    const A=[32,166],B=[208,166],C=[208,34],D=[32,34],O=[120,100];
    poly([A,B,C,D],mist);line(B,D,muted,1.8);line(A,C,ink,2);
    line(A,O,accent,2.7);box([A,B,C,D]);
    point(A,'A',-14,6);point(B,'B',14,6);point(C,'C',14,6);point(D,'D',-14,6);
    point(O,'O',0,-11);text(120,187,'8');text(17,106,'6');
    text(315,51,'Основание',muted,17);
    text(315,87,'AC² = 8² + 6²',ink,18);
    text(315,123,'AC = 10 см',ink,18);
    text(315,159,'OA = AC/2',accent,18);
  }else{
    const S=[105,33],O=[105,165],A=[50,165],C=[160,165];
    tri(S,A,C,mist);tri(S,O,A,wash);
    line(S,O,red,3);line(A,O,accent,3);square(S,O,A,10);
    point(S,'S',0,-11);point(O,'O',0,22);point(A,'A',-14,6);point(C,'C',14,6);
    text(55,95,'13');text(155,95,'13');text(77,187,'5',accent);text(133,187,'5');
    text(298,52,'Сечение SAC',muted,17);
    text(298,89,'SO² = 13² − 5²',ink,18);
    text(298,126,'SO² = 144 см²',ink,18);
    text(298,163,'SO = 12 см',red,18);
  }
  text(210,218,['O — центр описанной окружности','OA = 5 см','Для ребра SB имеем 12² + 5² = 13²'][step-1],accent,17);
});

diagram('parallel-areas',[
  'Разрез через высоту SO. Следы трёх параллельных плоскостей делят SO на четыре одинаковых отрезка. Доли высоты отсчитываются от S.',
  'В разрезе справа от SO выделен треугольник SHA₁. Отрезок HA₁ параллелен OA. Отношение SH к SO равно отношению SA₁ к SA.',
  'Площади сечений сверху вниз составляют 25, 100 и 225 квадратных сантиметров. Площадь основания 400 квадратных сантиметров.'
],({step,tri,point,line,square,text})=>{
  const S=[113,30],O=[113,174],A=[213,174],B=[13,174];
  const at=(P,n)=>[S[0]+(P[0]-S[0])*n/4,S[1]+36*n];
  tri(S,B,A,mist);
  if(step===2)tri(S,at(O,3),at(A,3),wash);
  line(S,O,red,2.8);
  for(let n=1;n<=4;n++){
    const H=at(O,n),T=at(A,n);
    if(n<4)line(at(B,n),T,step!==2||n===3?accent:muted,n===3?2.8:2);
    square(S,H,step===2&&n===3?T:at(B,n),9);
    if(step!==2){
      const distances=['SO/4','SO/2','3 · SO/4','SO'];
      const areas=['25','100','225','400'];
      text(306,H[1]+5,step===1?distances[n-1]:areas[n-1]+' см²',n<4?accent:ink,18);
    }
  }
  point(S,'S',0,-10);point(O,'O',0,21);point(A,'A',13,6);
  if(step===2){
    point(at(O,3),'H',-15,21);point(at(A,3),'A₁',19,3);
    text(314,45,'HA₁ ∥ OA',muted,18);
    text(314,83,'SH/SO = 3/4',ink,18);
    text(314,121,'SA₁/SA = 3/4',ink,18);
    text(314,159,'k = 3/4',accent,18);
  }else text(306,32,step===1?'Расстояние от S':'Площадь',muted,17);
  text(210,219,['Четыре равных отрезка','Треугольники SHA₁ и SOA подобны','Площадь сечения равна 400k² см²'][step-1],accent,17);
});

diagram('apothem',[
  'Слева боковая грань SAB. Апофема SM перпендикулярна AB в её середине M. Справа треугольник SOM с прямым углом при O. Отрезок SO равен b, OM равен r.',
  'Три основания в разных масштабах. Отрезок OM перпендикулярен стороне в её середине. Для треугольника он равен трети высоты, для квадрата половине стороны, для шестиугольника высоте равностороннего треугольника.',
  'Треугольники SOM в одном масштабе при одинаковых a и b. Слева направо радиус OM растёт. Под каждым треугольником указана длина апофемы SM.'
],({step,tri,poly,box,line,point,square,text})=>{
  if(step===1){
    // Example with a square base. The face and its normal section share SM.
    const A=[51,163],B=[141,163],M=[96,163],S=[96,163-Math.hypot(120,45)];
    const P=[284,43],O=[284,163],Q=[329,163];
    tri(A,S,B,mist);line(S,M,accent,3);square(S,M,B,10);
    point(A,'A',-14,6);point(B,'B',14,6);point(S,'S',0,-11);point(M,'M',0,22);
    tri(P,O,Q,wash);line(P,O,red,3);line(P,Q,accent,3);square(P,O,Q,10);
    point(P,'S',0,-11);point(O,'O',-15,6);point(Q,'M',15,6);
    text(263,103,'b',red,18);text(307,185,'r',ink,18);
    text(210,218,'SM² = SO² + OM² = b² + r²',accent,18);
  }else if(step===2){
    const h=50*Math.sqrt(3),A=[16,141],B=[116,141],C=[66,141-h],M=[66,141],O=[66,141-h/3];
    tri(A,B,C,mist);line(C,O,muted,2);
    const q=[[155,141],[255,141],[255,41],[155,41]];
    poly(q,mist);box(q);
    const r=30*Math.sqrt(3),K=[343,141-r];
    const hex=[[313,141],[373,141],[403,K[1]],[373,141-2*r],[313,141-2*r],[283,K[1]]];
    poly(hex,mist);tri(K,hex[0],hex[1],wash);
    for(const [center,foot,end] of [[O,M,B],[[205,91],[205,141],q[1]],[K,[343,141],hex[1]]]){
      line(center,foot,accent,3);square(center,foot,end,9);
      point(center,'O',-14,-4);point(foot,'M',0,21);
    }
    text(66,22,'Треугольник');text(205,22,'Квадрат');text(343,22,'Шестиугольник');
    text(66,190,'a√3/6',accent,18);text(205,190,'a/2',accent,18);text(343,190,'a√3/2',accent,18);
    text(210,219,'OM — радиус вписанной окружности',muted,17);
  }else{
    const a=112,b=78;
    for(const [x,r,center,sides,value] of [
      [45,a*Math.sqrt(3)/6,65,3,'b² + a²/12'],
      [169,a/2,200,4,'b² + a²/4'],
      [292,a*Math.sqrt(3)/2,345,6,'b² + 3a²/4']
    ]){
      const S=[x,148-b],O=[x,148],M=[x+r,148];
      text(center,23,sides===6?'6 сторон':sides+' стороны',muted);
      tri(S,O,M,wash);line(S,O,red,3);line(S,M,accent,3);square(S,O,M,9);
      point(S,'S',0,-10);point(O,'O',-14,6);point(M,'M',15,6);
      text(x-15,113,'b',red,17);text(center,187,'√('+value+')',accent,16);
    }
    text(210,218,'Апофемы SM при равных a и b',ink,17);
  }
});

diagram('recover-height',[
  'Квадрат ABCD в основании. Его площадь равна разности полной и боковой площадей. Сторона квадрата равна 1,8 м.',
  'Боковая грань SAB площадью 3,69 квадратного метра. Её высота SM перпендикулярна AB и равна 4,1 м.',
  'Слева квадрат основания. OM равен половине стороны. Справа треугольник SOM с прямым углом при O. По гипотенузе 4,1 м и катету 0,9 м находим высоту SO.'
],({step,tri,poly,box,line,point,square,text})=>{
  const A=[37,163],B=[165,163],C=[165,35],D=[37,35],M=[101,163],O=[101,99];
  if(step!==2){
    poly([A,B,C,D],mist);box([A,B,C,D]);
    point(A,'A',-14,6);point(B,'B',14,6);point(C,'C',14,6);point(D,'D',-14,6);
  }
  if(step===1){
    text(101,106,'3,24 м²',accent,18);text(101,186,'1,8 м',ink,17);
    text(300,51,'Основание',muted,17);
    text(300,86,'18 − 14,76 = 3,24',ink,18);
    text(300,121,'AB² = 3,24 м²',ink,18);
    text(300,156,'AB = 1,8 м',accent,18);
  }else if(step===2){
    const S=[101,33],L=[72.2,164.2],R=[129.8,164.2],T=[101,164.2];
    tri(S,L,R,mist);line(S,T,accent,3);square(S,T,R,9);
    point(S,'S',0,-11);point(L,'A',-14,6);point(R,'B',14,6);point(T,'M',0,22);
    text(283,47,'Одна грань',muted,17);
    text(283,84,'14,76/4 = 3,69',ink,18);
    text(283,121,'1,8 · SM/2 = 3,69',ink,18);
    text(283,158,'SM = 4,1 м',accent,18);
  }else{
    line(O,M,accent,3);square(O,M,B,10);
    point(O,'O',0,-11);point(M,'M',0,22);text(69,135,'0,9',accent);
    const P=[281,31],Q=[281,163],T=[310.7,163];
    tri(P,Q,T,wash);line(P,Q,red,3);line(P,T,accent,3);square(P,Q,T,9);
    point(P,'S',0,-10);point(Q,'O',-15,6);point(T,'M',16,6);
    text(249,103,'4 м',red,18);text(337,98,'4,1 м',accent,17);text(296,186,'0,9 м',ink,17);
  }
  text(210,218,['AB = √(18 − 14,76) = 1,8 м','SM = 2 · 3,69/1,8 = 4,1 м','SO = √(4,1² − 0,9²) = 4 м'][step-1],accent,18);
});
}
module.exports=out;
