'use strict';
// Draw each cross-section in its own plane. Dual views use independent scales.
// Rebuild each stage so the large dialog, printed sheet and lesson share the same rays.
const ink='#1c414d',accent='#087564',red='#a03720',muted='#547084',wash='#def3eb',mist='#edf2fa';
const out={};

const round=x=>Number(x.toFixed(4));
const xy=p=>p.map(round).join(' ');
function diagram(id,description,render){
  out[id]=[1,2,3].map(step=>{
    const nodes=[];
    const path=(p,color=ink,width=2.3,fill='none',close=false,dash='')=>{
      nodes.push('<path d="M '+p.map(xy).join(' L ')+(close?' Z':'')+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>');
    };
    const line=(a,b,color,width)=>path([a,b],color,width);
    const tri=(a,b,c,fill=mist)=>path([a,b,c],ink,2.25,fill,true);
    const poly=(ps,fill='none')=>path(ps,ink,2.3,fill,true);
    const circle=(p,r,color=ink,fill='none',w=2.2)=>nodes.push('<circle cx="'+round(p[0])+'" cy="'+round(p[1])+'" r="'+round(r)+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+w+'"/>');
    const text=(x,y,s,color=ink,size=16)=>nodes.push('<text x="'+round(x)+'" y="'+round(y)+'" font-size="'+size+'" text-anchor="middle" fill="'+color+'" font-family="DejaVu Sans,sans-serif">'+s+'</text>');
    const point=(p,label,dx,dy,color=ink)=>{
      circle(p,2.5,color,color,1);
      text(p[0]+dx,p[1]+dy,label,color);
    };
    function square(a,v,b,size=10){
      const unit=p=>{
        const x=p[0]-v[0],y=p[1]-v[1],d=Math.hypot(x,y);
        if(d<=size*1.25)throw Error('Short ray '+id);
        return [size*x/d,size*y/d];
      };
      const u=unit(a),w=unit(b);
      if(Math.abs(u[0]*w[0]+u[1]*w[1])>1e-6)throw Error('Not perpendicular '+id);
      path([[v[0]+u[0],v[1]+u[1]],[v[0]+u[0]+w[0],v[1]+u[1]+w[1]],[v[0]+w[0],v[1]+w[1]]],red,1.9);
    }
    function box(points){
      points.forEach((v,i)=>square(points[(i+3)%4],v,points[(i+1)%4],9));
    }
    render({step,line,path,tri,poly,point,square,box,text,circle});
    return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+description[step-1]+'" viewBox="0 0 420 230">'+nodes.join('')+'</svg>';
  });
}
diagram('slab',[
  'Следы плоскостей параллельны. В треугольнике AHB отрезок AH перпендикулярен HB.',
  'Перпендикуляр BC замыкает прямоугольник ACBH.',
  'Проекции AC и HB выделены. Это противоположные стороны прямоугольника ACBH.'
],({step:s,line,point,tri,text,box,square})=>{
  const A=[92,48],B=[328,182],H=[92,182],C=[328,48];
  tri(A,H,B,s===3?wash:mist);
  for(const y of [48,182])line([35,y],[385,y],muted,1.7);
  line(A,B,ink,3);line(A,H,accent,3);
  if(s>1){
    line(B,C,accent,3);
    box([A,C,B,H]);point(C,'C',0,-12);
    if(s===3){line(A,C,red,3);line(H,B,red,3);}
  }else square(A,H,B);
  point(A,'A',0,-12);point(B,'B',0,24);point(H,'H',0,24);
  text(69,119,'a',accent);text(222,103,'b');
});
diagram('edge',[
  'В поперечном сечении видны перпендикулярные следы плоскостей. Линия их пересечения видна как точка O.',
  'Из P к горизонтальному и вертикальному следам проведены перпендикуляры PA и PB.',
  'Диагональ OP прямоугольника образует с катетами OA и AP прямоугольный треугольник.'
],({step:s,line,tri,box,point,square,text})=>{
  const O=[95,185],A=[317,185],B=[95,45],P=[317,45];
  if(s===3)tri(O,A,P,wash);
  line([48,185],[374,185]);line([95,208],[95,16]);
  line(O,P,s===3?red:muted,s===3?3.5:2);
  if(s>1){
    line(A,P,accent,3);line(B,P,accent,3);box([O,A,P,B]);
    point(A,'A',0,25);point(B,'B',-20,5);text(338,119,'a',accent);text(206,33,'b',accent);
    if(s===3)text(208,209,'b');
  }else square(A,O,[95,16]);
  point(O,'O',-18,21);point(P,'P',14,-8);
});
diagram('vertices',[
  'Вид сверху. Проекция O равноудалена от вершин A, B и C.',
  'Медиана AM перпендикулярна BC. Точка O делит медиану в отношении два к одному.',
  'Слева основание, справа сечение SOA в истинную величину. В нём SA — гипотенуза.'
],({step:s,line,tri,point,square,text})=>{
  const h=94*Math.sqrt(3),x=s===3?111:210;
  const A=[x,191-h],B=[x-94,191],C=[x+94,191],O=[x,191-h/3],M=[x,191];
  tri(A,B,C);line(O,A,accent,3);line(O,B,muted);line(O,C,muted);
  if(s>1){line(O,M,accent);square(A,M,C);point(M,'M',0,24);}
  point(A,'A',0,-9);point(B,'B',0,23);point(C,'C',0,23);point(O,'O',-16,-4);text(x-64,107,'3');
  if(s===3){
    const I=[250,163],S=[250,78],Q=[250+85*Math.sqrt(3),163];
    tri(I,S,Q,wash);line(I,S,red,3);line(I,Q,accent,3);square(S,I,Q);
    point(I,'O',-14,17);point(S,'S',-7,-11);point(Q,'A',2,22);
    text(327,107,'2');text(324,186,'√3',accent);
  }
});
diagram('sides',[
  'На виде сверху высота AM делит основание BC пополам.',
  'Вписанная окружность касается BC в точке M. Её центр I лежит на AM.',
  'Слева вид сверху, справа прямоугольный треугольник SIM. Проекция SM — радиус IM.'
],({step:s,line,point,tri,text,circle,square})=>{
  const x=s===3?106:210,A=[x,44],B=[x-93,168],C=[x+93,168],M=[x,168],I=[x,121.5];
  tri(A,B,C);if(s>1)circle(I,46.5,accent);
  line(A,M,muted);if(s>1){line(I,M,accent,3);point(I,'I',-12,5);}
  square(A,M,C);point(A,'A',0,-12);point(B,'B',1,22);point(C,'C',-1,22);point(M,'M',0,22);
  text(x-64,103,'5');text(x+64,103,'5');text(x-49,190,'3');text(x+49,190,'3');
  if(s===3){
    const J=[259,180],S=[259,40],Q=[364,180];
    tri(S,J,Q,wash);line(S,Q,red,3);line(J,Q,accent,3);square(S,J,Q);
    point(S,'S',0,-11);point(J,'I',-14,14);point(Q,'M',9,20);
    text(240,118,'2');text(313,202,'1,5',accent);
  }
});
diagram('prism-altitude',[
  'Основание призмы — треугольник ABC. Самая длинная сторона AB равна 21 см.',
  'Высота CH делит основание AB на отрезки AH и HB. Угол AHC прямой.',
  'Слева вид сверху, справа сечение CHH₁C₁. У прямоугольника стороны 8 и 18 см.'
],({step:s,tri,line,box,text,point,square,poly})=>{
  const k=s===3?10:15,x=s===3?22:52;
  const A=[x,168],B=[x+21*k,168],C=[x+6*k,168-8*k],H=[C[0],168];
  tri(A,B,C);point(A,'A',-8,20);point(B,'B',7,20);point(C,'C',0,-11);
  text(x+3*k-15,168-4*k,'10');text(x+13.5*k+10,156-4*k,'17');text(x+10.5*k,211,'21');
  if(s>1){
    line(C,H,accent,3);square(C,H,A);point(H,'H',0,22);text(x+3*k,190,s===2?'x':'6',accent);
  }
  if(s===3){
    const R=[[282,192],[354,192],[354,30],[282,30]];
    poly(R,wash);line(R[0],R[1],accent,3);box(R);
    for(const [j,l] of ['C','H','H₁','C₁'].entries())point(R[j],l,j===0||j===3?-17:17,j<2?14:-4);
    text(318,214,'8',accent);text(376,118,'18');
  }
});
diagram('prism-distance',[
  'Вид вдоль AB. B проецируется в A, B₁ — в A₁. Диагональ DB₁ видна как DA₁.',
  'В проекции проведена высота AH прямоугольного треугольника ADA₁ к гипотенузе DA₁.',
  'Длина AH равна расстоянию между ребром и диагональю. Сравни две записи площади треугольника ADA₁.'
],({step:s,poly,line,point,box,tri,square,text})=>{
  const A=[143,195],D=[269,195],E=[269,27],F=[143,27],H=[143+8.4*9.6,195-8.4*7.2];
  poly([A,D,E,F]);if(s===3)tri(A,D,F,wash);
  line(D,F,accent,2.8);box([A,D,E,F]);
  if(s>1){line(A,H,red,3);square(A,H,D,9);point(H,'H',16,-5);}
  point(A,'A (B)',-31,7);point(F,'A₁ (B₁)',-37,6);point(E,'D₁',20,3);point(D,'D',19,6);
  text(206,216,'15');text(119,118,'20');
  if(s===3){text(228,98,'25',accent);text(173,152,'12',red);}
});
diagram('cut-level',[
  'Плоскость разреза проходит через высоту SO. О лежит на AB.',
  'След MN параллелен AB, на высоте появилась точка O₁.',
  'Отрезок SO₁ равен 5 м. От основания до сечения остаётся OO₁.'
],({step:s,line,point,tri,text,square})=>{
  const S=[210,30],O=[210,190],A=[90,190],B=[330,190],M=[172.5,80],N=[247.5,80],J=[210,80];
  tri(S,A,B);
  if(s>1){
    tri(S,M,N,wash);line(M,N,accent,3);point(M,'M',-19,4);point(N,'N',17,4);point(J,'O₁',-17,20);
  }
  line(S,O,muted,2.5);
  if(s===3)line(J,O,red,3.2);
  if(s>1)square(S,J,N,7);square(S,O,B);
  point(S,'S',0,-10);point(O,'O',0,23);point(A,'A',-10,15);point(B,'B',10,15);
  if(s===3){text(220,67,'5',accent,14);text(230,146,'11',red);}else if(s===1)text(231,140,'16');
});
diagram('cut-frustum',[
  'Трапеция в плоскости двух параллельных диагоналей AC и A₁C₁.',
  'Отрезок между серединами диагоналей — высота OO₁. У обоих оснований отмечены прямые углы.',
  'Высота трапеции равна 4, длины оснований равны 8√2 и 2√2.'
],({step:s,poly,line,point,text,square})=>{
  const t=27*Math.sqrt(2),A=[210-4*t,169],C=[210+4*t,169],U=[210-t,61],V=[210+t,61],O=[210,169],P=[210,61];
  poly([A,C,V,U],s===3?wash:mist);line(A,C,accent,3);line(U,V,accent,3);
  point(A,'A',-14,6);point(C,'C',14,6);point(U,'A₁',-12,-11);point(V,'C₁',12,-11);
  if(s>1){
    line(P,O,red,3);square(P,O,C);square(O,P,V);point(P,'O₁',-18,22);point(O,'O',-16,-11);text(227,122,'4',red);
  }
  if(s===3){text(210,30,'2√2',accent);text(210,199,'8√2',accent);}
});
diagram('cylinder-chord',[
  'В треугольнике ABB₁ наклонный отрезок AB₁ равен 10, его проекция на основание — AB.',
  'Слева проекция AB. Справа вид основания сверху, OM перпендикулярен хорде AB.',
  'В прямоугольном треугольнике OMA радиус OA равен 5, половина хорды AM равна 4.'
],({step:s,tri,line,point,square,text,circle})=>{
  const k=s===1?25:17,A=[s===1?110:25,178],B=[A[0]+8*k,178],T=[B[0],178-6*k];
  tri(A,B,T);line(A,B,accent,3);point(A,'A',-5,21);point(B,'B',5,21);point(T,'B₁',9,-10);square(A,B,T);
  text(A[0]+4*k-15,168-3*k,'10');text(B[0]+18,183-3*k,'6');
  if(s>1){
    const O=[307,111],P=[239,162],Q=[375,162],M=[307,162];
    text((A[0]+B[0])/2,200,'8',accent);circle(O,85,ink,mist);
    if(s===3)tri(O,M,P,wash);
    line(P,Q,accent,3);line(O,M,red,3);square(O,M,P);
    point(O,'O',0,-11);point(P,'A',-14,6);point(Q,'B',15,6);point(M,'M',0,21);
    if(s===3){text(264,126,'5');text(272,181,'4',accent);}
  }
});
diagram('cone-chord',[
  'На половине осевого сечения KT параллелен OA, точка K делит SO пополам.',
  'Справа горизонтальное сечение с центром K. Расстояние от центра до хорды CD равно 2.',
  'Перпендикуляр KM делит хорду пополам. Гипотенуза KC равна радиусу KT.'
],({step:s,tri,line,point,square,text,circle})=>{
  const x=s===1?168:53,S=[x,28],O=[x,196],A=[x+70,196],K=[x,112],T=[x+35,112];
  tri(S,O,A);line(K,T,accent,3);square(S,K,T,8);square(S,O,A);
  point(O,'O',-15,13);point(S,'S',0,-10);point(A,'A',10,15);point(T,'T',16,-3);point(K,'K',-17,4);
  text(x-25,65,'6');text(x-25,162,'6');text(x+98,136,'SA = 13');if(s>1)text(x+36,217,'5');
  if(s>1){
    const I=[300,107],C=[246,179],D=[354,179],M=[300,179];
    circle(I,90,ink,mist);
    if(s===3){tri(C,I,M,wash);line(C,I,accent,3);text(253,132,'2,5',accent);}
    line(C,D,red,3);line(M,I);square(I,M,C);
    point(C,'C',-15,9);point(D,'D',15,9);point(M,'M',0,36);point(I,'K',0,-12);text(315,147,'2');
  }
});
diagram('frustum',[
  'Осевое сечение усечённого конуса. Основания трапеции равны 14 и 6, образующая AD равна 5.',
  'Высота DH выделяет на основании отрезок AH длиной 4.',
  'В треугольнике AHD высота DH равна 3. Она же служит высотой трапеции.'
],({step:s,poly,line,point,text,tri,square})=>{
  const A=[42,154],B=[378,154],C=[282,82],D=[138,82],H=[138,154];
  poly([A,B,C,D],s===3?wash:mist);if(s===3)tri(A,H,D,'#fce5d2');
  point(A,'A',-13,6);point(B,'B',13,6);point(C,'C',15,2);point(D,'D',-15,-5);
  text(210,67,'6');text(210,185,'14');text(79,106,'5');
  if(s>1){line(D,H,red,3);point(H,'H',0,22);square(A,H,D);text(91,177,'4',accent);}
  if(s===3)text(155,126,'3',red);
});
diagram('sphere-angle',[
  'Большой круг в плоскости радиуса OA и перпендикуляра OK к секущей плоскости.',
  'Радиус OA образует с проекцией AK угол 60 градусов. В K отмечен прямой угол.',
  'В треугольнике OKA гипотенуза OA равна R, катет AK равен половине R.'
],({step:s,circle,tri,path,line,point,text,square})=>{
  const O=[210,110],y=110+48*Math.sqrt(3),K=[210,y],A=[162,y],B=[258,y];
  circle(O,96,ink,mist);if(s===3)tri(A,K,O,wash);
  line(A,B,muted);line(O,K,accent);line(A,O,ink,3);square(O,K,A,8);
  if(s>1){
    line(A,K,red,3.3);
    const arc=Array.from({length:13},(_,i)=>[162+17*Math.cos(Math.PI*i/36),y-17*Math.sin(Math.PI*i/36)]);
    path(arc,red,1.8);text(193,177,'60°',red,12);
  }
  point(O,'O',4,-12);point(A,'A',-16,16);point(K,'K',12,-7);text(172,144,'R');
  if(s===3)text(186,221,'R/2',red,15);
});
module.exports=out;
