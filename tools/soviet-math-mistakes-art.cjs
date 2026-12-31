'use strict';
// Geometry for the two original problems on each sheet. SVG coordinates in px.
const ink='#18343c', teal='#106456', rust='#9d3e25', blue='#4a6875';
const f=x=>Number(x.toFixed(3));
const point=([x,y])=>f(x)+' '+f(y);
function frame(alt,body){
  return `<svg viewBox="0 0 340 232" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}
const path=(ps,color=ink,w=2,dash='',fill='none')=>
  `<path d="M${ps.map(point).join('L')}" stroke="${color}" stroke-width="${w}" fill="${fill}"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const line=(a,b,c,w)=>path([a,b],c,w);
const aux=(a,b)=>path([a,b],blue,1.6,'5 4');
const circle=([x,y],r,c=teal,fill='none')=>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" stroke="${c}" stroke-width="2" fill="${fill}"/>`;
const text=(x,y,s,c=ink,size=16)=>`<text x="${f(x)}" y="${f(y)}" fill="${c}" text-anchor="middle" font-size="${size}" font-family="DejaVu Sans,sans-serif" font-weight="600">${s}</text>`;
const dot=(p,name,dx,dy,c=ink)=>circle(p,1.9,c,c)+text(p[0]+dx,p[1]+dy,name,c);
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
// The ends are on the two rays. The square is made before any 3D projection.
function right(a,o,b,size=9,project=p=>p){
  function leg(p){
    const d=p.map((x,i)=>x-o[i]), length=Math.hypot(...d);
    if(length<=size)throw Error('Short ray');
    return d.map(x=>x*size/length);
  }
  const u=leg(a),v=leg(b);
  if(Math.abs(u.reduce((s,x,i)=>s+x*v[i],0))>1e-7)throw Error('Not a right angle');
  return `<path class="right-angle" d="M${[u,plus(u,v),v].map(d=>point(project(plus(o,d)))).join('L')}" stroke="${ink}" stroke-width="1.6"/>`;
}

function triangle(again){
  const [a,b]=again?[20,21]:[12,16], h=Math.hypot(a,b), r=(a+b-h)/2;
  const k=160/a, x=(340-b*k)/2, at=(u,v)=>[x+k*u,190-k*v];
  const C=at(0,0),A=at(0,a),B=at(b,0),P=at(0,r),Q=at(r,0),I=at(r,r);
  const T=at(r+r*a/h,r+r*b/h);
  return frame('Прямой угол при C. Касания на AC, BC и AB обозначены P, Q и T. '+
      (again?'Выделен отрезок AT.':'Выделен отрезок CP.'),
    circle(I,r*k,teal,'#e2f2ed')+path([C,A,B,C])+line(...(again?[A,T]:[C,P]),rust,4)+right(A,C,B,11)+
    dot(A,'A',-9,-9)+dot(B,'B',14,5)+dot(C,'C',-13,16)+dot(P,'P',-14,5,teal)+
    dot(Q,'Q',0,21,teal)+dot(T,'T',9,-10,teal)+text(x-27,94,a)+text(x+k*(r+b)/2,213,b));
}

function trapezoid(again){
  const [r,t]=again?[15,12]:[25,7],h=Math.sqrt(r*r-t*t),k=88/r;
  const at=(x,y)=>[170+k*x,119-k*y],A=at(-r,0),B=at(r,0),C=at(t,h),D=at(-t,h);
  const O=at(0,0),M=at(0,h),H=at(t,0);
  return frame('Диаметр AB и хорда CD параллельны. M — середина CD, H — проекция C на AB. '+
      (again?'Выделена боковая сторона BC.':'Выделена диагональ AC.'),
    circle(O,88,teal)+path([A,D,C,B,A])+aux(O,M)+aux(C,H)+line(O,C,blue,1.5)+
    (again?line(B,C,rust,3.2):line(A,C,rust,3.2)+right(A,C,B,8))+
    right(D,M,O,7)+right(C,H,B,7)+right(A,O,M,7)+
    dot(A,'A',-16,6)+dot(B,'B',16,6)+dot(C,'C',13,-5)+dot(D,'D',-13,-5)+
    dot(O,'O',-3,21)+dot(M,'M',0,-10)+dot(H,'H',1,21)+
    text(170,161,'AB = '+2*r)+text(170,183,'CD = '+2*t));
}

function belt(again){
  const [r,s,d]=again?[12,3,15]:[11,4,25];
  const w=Math.sqrt(d*d-(r-s)**2),k=Math.min(174/(2*r),286/(r+w+s));
  const x=(340-k*(w+s-r))/2, y=34, A=[x,y],B=[x+k*w,y],O=[x,y+k*r],K=[B[0],y+k*s],H=[x,K[1]];
  return frame('Общая внешняя касательная AB. Радиусы OA и KB перпендикулярны AB. Через K проведена прямая KH, параллельная AB.',
    circle(O,r*k,teal,'#e2f2ed')+circle(K,s*k,teal,'#e2f2ed')+
    path([O,A,B,K])+aux(H,K)+line(O,K,blue)+line(A,B,rust,3.4)+
    right(O,A,B,8)+right(A,B,K,8)+right(O,H,K,8)+
    dot(A,'A',-6,-11)+dot(B,'B',5,-11)+dot(H,'H',-15,4)+dot(O,'O',-10,19)+dot(K,'K',again?36:15,6)+
    text(170,226,'OA = '+r+'   ·   KB = '+s+(again?'':'   ·   OK = '+d),ink,15));
}

function box(again){
  // Both faces in the second drawing lie flat after unfolding along the common edge.
  if(again){
    const k=14, p=(x,y)=>[36+x*k,135-y*k];
    const A=p(0,0),B=p(5,0),C=p(19,0),D=p(19,2),E=p(5,2),F=p(0,2);
    return frame('Две соседние грани развёрнуты в плоскость. Выделены их диагонали и общее ребро.',
      path([A,B,E,F,A],ink,2,'','#e2f2ed')+path([B,C,D,E])+line(B,E,rust,3.5)+
      line(A,E,teal,2.5)+line(B,D,teal,2.5)+right(B,A,F,6)+right(A,F,E,6)+
      right(F,E,B,6)+right(E,B,C,6)+right(B,C,D,6)+right(C,D,E,6)+
      text(170,39,'Развёртка двух граней')+text(71,92,'d₁² = 29',teal,15)+text(209,92,'d₂² = 200',teal,15)+
      path([[106,141],[106,161],[136,161]],rust,1.5)+text(203,166,'Общее ребро',rust,15)+
      text(170,208,'Диагональ тела равна 15',blue,15));
  }
  const k=8, A=[24,153],B=[24+k*8,153],C=[B[0],153-6*k],D=[24,C[1]];
  const P=[125,153],Q=[125+24*k,153],R=[125,153-10*k];
  return frame('Слева дно коробки и его диагональ d. Справа прямоугольный треугольник с катетами d и h и гипотенузой 26.',
    path([A,B,C,D,A],ink,2,'','#e2f2ed')+line(A,C,rust,2.8)+
    right(B,A,D,6)+right(A,B,C,6)+right(B,C,D,6)+right(A,D,C,6)+
    path([R,P,Q,R])+line(P,R,rust,2.8)+right(R,P,Q,9)+
    text(13,134,6)+text(56,174,8)+text(48,123,'d',rust)+text(111,116,'d',rust)+text(222,174,'h')+
    text(224,103,26)+text(56,205,'Дно',blue,15)+text(220,205,'Половина сечения',blue,15));
}

function section(again){
  // For the second problem one possible pyramid is square and regular.
  // Its base side a satisfies a²(a²+4h²) = S_lateral².
  const [h,z,t]=again?[15,9,Math.sqrt(Math.hypot(450,350)-450)/2]:[16,4,12];
  const k=151/h,x=170,y=181,at=(u,v)=>[x+k*u,y-k*v],v=t*(h-z)/h;
  const L=at(-t,0),R=at(t,0),S=at(0,h),O=at(0,0),P=at(-v,z),Q=at(v,z),T=at(0,z);
  return frame('Вертикальное сечение. Горизонтальная линия разреза пересекает высоту SO под прямым углом. Выделена нижняя часть.',
    path([L,P,Q,R,L],ink,2,'','#d1ede6')+path([L,S,R])+line(P,Q,rust,3)+aux(S,O)+
    right(S,T,Q,8)+right(S,O,R,8)+dot(S,'S',0,-10)+dot(O,'O',0,18)+
    text(L[0]-29,109,h)+path([[L[0]-6,30],[L[0]-11,30],[L[0]-11,y],[L[0]-6,y]],blue,1.4)+
    path([[R[0]+6,T[1]],[R[0]+12,T[1]],[R[0]+12,y],[R[0]+6,y]],blue,1.4)+
    text(R[0]+27,(T[1]+y)/2+5,z,rust)+(again?'':path([[L[0],202],[L[0],208],[R[0],208],[R[0],202]],blue,1.4)+text(170,226,'24 см',ink,15)));
}

function frustum(again){
  // An example with right triangular bases. Orthographic projection sends
  // the two unit screen axes to (.8,-.6,0) and (-.288,-.384,-sqrt(1-.48²)).
  const [a,b,h,H]=again?[28,21,12,21]:[20,15,9,15],k=200/a,t=1-h/H;
  const proj=([x,y,z])=>[143+k*(.8*x-.6*y),191-k*(.288*x+.384*y+Math.sqrt(1-.48**2)*z)];
  const A=[0,0,0],B=[a,0,0],C=[0,b,0],D=[0,0,h],E=[a*t,0,h],F=[0,b*t,h];
  const edge=(points,c=ink,w=2,fill='none')=>path(points.map(proj),c,w,'',fill);
  const m=1.2*10/k;
  return frame('Один из возможных видов усечённой пирамиды. Основания подобны. Высота перпендикулярна обеим плоскостям.',
    edge([D,E,F,D],teal,2.3,'#d1ede6')+aux(proj(B),proj(C))+
    edge([B,A,C,F])+edge([B,E])+edge([D,A],rust,3)+
    right(B,A,C,m,proj)+right(B,A,D,m,proj)+right(E,D,A,m,proj)+right(E,D,F,m,proj)+
    text(165,69,'P = '+(again?36:24),teal)+text(166,163,h,rust)+
    text(170,221,again?'P = 84 м  ·  S = 294 м²':'P = 60 см  ·  S = 150 см²'));
}

const drawings={plane:triangle,polygons:trapezoid,'outer-tangent':belt,solid:box,section,'volume-from-perimeters':frustum};
function illustrate(c,again=false){
  if(!Object.hasOwn(drawings,c.id))return '';
  const caption={
    section:again?'Один из возможных вертикальных разрезов':'Сечение через середины противоположных сторон',
    'volume-from-perimeters':'Один из возможных видов. Форма основания для расчёта не важна.',
    solid:again?'У граней одно общее ребро':'Один масштаб для обоих чертежей'
  }[c.id]||'';
  const label=again?'Новая задача':'Задача для проверки';
  return `<figure class="case-figure">${drawings[c.id](again)}<figcaption>${caption?caption+'<br>':''}<button class="week-zoom text-button" type="button" aria-haspopup="dialog" aria-label="Увеличить чертёж · ${label}" hidden>Увеличить чертёж</button></figcaption></figure>`;
}
module.exports={illustrate,drawings};
