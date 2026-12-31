'use strict';
// The graphs depict the independent examples, not facsimiles of the book.
const ink='#19383f',teal='#096252',terra='#a13921',blue='#215283',grid='#b7cdcb',pale='#def0e9',sand='#fce7d3';
const text=(x,y,s,color=ink,size=16)=>
  `<text x="${x}" y="${y}" fill="${color}" font-family="DejaVu Sans,sans-serif" font-size="${size}" text-anchor="middle">${s}</text>`;
const path=(d,c=ink,w=2,dash='')=>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const rect=(x,y,w,h,fill,stroke=ink,weight=1)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${stroke}" stroke-width="${weight}" fill="${fill}"/>`;
const circle=(x,y,r=4,c=terra,line='#fff',weight=1)=>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${line}" stroke-width="${weight}"/>`;
const art={};
function add(key,alt,content){
  art[key]=`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}" viewBox="0 0 360 200">${content}</svg>`;
}
function legend(list){
  return list.map(([s,c,z],i)=>text(281,106+(i-(list.length-1)/2)*33,s,c,z)).join('');
}
function axes(x0,y0,dx,dy,xlabel='x',ylabel='y'){
  const X=x=>x0+x*dx,Y=y=>y0-y*dy;
  const dot=(x,y,c)=>circle(X(x),Y(y),4.5,c);
  const segment=(x,y,u,v,c=teal,w=2.6,dash='')=>path(`M${X(x)} ${Y(y)}L${X(u)} ${Y(v)}`,c,w,dash);
  // A quadratic Bézier with its control point at the intersection of the end tangents.
  const parabola=(h,k,a,d,c=teal,w=2.7)=>path(
    `M${X(h-d)} ${Y(k+a*d*d)}Q${X(h)} ${Y(k-a*d*d)} ${X(h+d)} ${Y(k+a*d*d)}`,c,w);
  let frame='';
  for(let i=x0%dx;i<=188;i+=dx)if(i>=24)frame+=path(`M${i} 24V180`,grid,.8);
  for(let i=y0%dy;i<=180;i+=dy)if(i>=24)frame+=path(`M24 ${i}H188`,grid,.8);
  frame+=path(`M10 ${y0}H201l-6-4m6 4l-6 4M${x0} 189V9l-4 6m4-6l4 6`,ink,1.5)+
    text(199,y0+19,xlabel,ink,14)+text(x0-17,16,ylabel,ink,14);
  return {frame,dot,segment,parabola};
}
add('identities','Из квадрата со стороной 32 см вырезан центральный квадрат со стороной 30 см.',
  rect(20,20,160,160,teal)+rect(25,25,150,150,'#ffffff')+text(100,105,'30 см',ink,18)+
  path('M17 186H183M20 183V189M180 183V189',ink,1.5)+path('M177 66H224',terra,1.6)+
  text(269,71,'1 см',terra)+text(268,117,'Вся сторона')+text(268,145,'32 см',teal,20));
{
  const {frame,segment,dot}=axes(72,90,30,20);
  add('line','Прямая через (0; −3) и (2; 1) пересекает горизонтальную ось при x = 1,5.',
    frame+segment(-.75,-4.5,3.2,3.4)+dot(0,-3,blue)+dot(2,1,blue)+dot(1.5,0)+
    legend([['y = 2x − 3',teal,18],['A (0; −3)',blue],['B (2; 1)',blue],['(1,5; 0)',terra]]));
}
add('root','Квадрат площадью 144 см² составлен из четырёх рядов по четыре плитки со стороной 3 см.',
  Array.from({length:16},(_,i)=>rect(22+40*(i%4),20+40*Math.floor(i/4),40,40,i<4?sand:pale)).join('')+
  text(42,45,'3',terra)+legend([['Сторона'],['12 см',teal,20],['12 : 3 = 4',terra,18],['плитки в ряду',ink,15]]));
add('radical','Из семи равных частей отрезали сначала две, затем три. Остались две части длиной √2 метра каждая.',
  text(180,24,'√98 м = 7 · √2 м',ink,18)+
  Array.from({length:7},(_,i)=>rect(26+44*i,64,44,58,i<2?sand:i<5?'#ddeaf7':pale)).join('')+
  text(70,55,'√8',terra,18)+text(180,55,'√18',blue,18)+text(290,55,'2√2',teal,18)+
  text(114,152,'Отрезали')+text(290,152,'Остаток',teal)+path('M26 128V133H246V128M251 128V133H334V128',ink,1));
add('word','В каждом из 12 рядов 15 мест. Три последних столбца показывают, на сколько мест в ряду больше, чем рядов.',
  Array.from({length:180},(_,i)=>rect(9+12*(i%15),28+12*Math.floor(i/15),9,9,i%15<12?pale:sand,ink,.65)).join('')+
  legend([['12 рядов'],['12 + 3 = 15',terra,18],['мест в ряду'],['12 · 15 = 180',teal,17]]));
add('irrational','Для равенства корня и x + 1 необходимо x ≥ −1. Кандидат −3 не подходит, число 2 подходит.',
  text(182,29,'√(x + 7) = x + 1',ink,19)+text(180,65,'Нужно x + 1 ≥ 0',teal)+
  path('M20 111H342l-7-4m7 4l-7 4',ink,1.6)+path('M150 103H334',teal,4)+
  path('M70 105V117M150 105V117M190 105V117M270 105V117',ink,1.6)+
  circle(150,103,4,teal)+circle(270,103,5,teal)+path('M65 98L75 108M75 98L65 108',terra,3)+
  text(70,137,'−3',terra)+text(150,137,'−1')+text(190,137,'0')+text(270,137,'2',teal)+
  text(70,173,'Исключаем',terra)+text(270,173,'Проверяем',teal));
{
  const {frame,dot,parabola}=axes(106,45,33,11);
  add('parabola','Вершина (0; 0) выше остальных точек. При x = ±1 значение −3, при x = ±2 значение −12.',
    frame+parabola(0,0,-3,2)+[-2,-1,0,1,2].map(x=>dot(x,-3*x*x)).join('')+
    legend([['y = −3x²',teal,19],['(0; 0)',terra],['(±1; −3)'],['(±2; −12)']]));
}
{
  const {frame,dot,parabola,segment}=axes(105,119,30,16);
  add('shift','При сдвиге y = x² на три единицы вниз вершина переходит в (0; −3). Нули равны ±√3.',
    frame+parabola(0,0,1,2.4,blue,1.8)+parabola(0,-3,1,2.65)+
    segment(0,0,0,-3,terra,2,'4 3')+dot(0,-3)+dot(-Math.sqrt(3),0)+dot(Math.sqrt(3),0)+
    legend([['y = x²',blue,18],['↓ на 3',terra],['y = x² − 3',teal,18],['x = ±√3',terra]]));
}
{
  const {frame,dot,parabola,segment}=axes(53,139,27,19);
  add('vertex','У параболы ось симметрии x = 2. Между корнями 1 и 3 находится абсцисса вершины (2; −1).',
    frame+segment(2,-2,2,6,blue,1.4,'4 4')+parabola(2,-1,1,2.6)+dot(1,0)+dot(3,0)+dot(2,-1)+
    legend([['y = (x − 2)² − 1',teal,16],['x = 2',blue],['(2; −1)',terra,18],['(1; 0)  (3; 0)',terra]]));
}
{
  const {frame,dot,segment}=axes(104,102,15,15);
  add('curve','Вертикальная прямая x = 3 пересекает окружность радиуса 5 в двух точках (3; 4) и (3; −4).',
    frame+circle(104,102,75,'none',teal,2.5)+segment(3,-5.3,3,5.3,blue)+segment(0,0,3,4,ink,1.5,'4 3')+
    dot(3,4)+dot(3,-4)+legend([['x² + y² = 25',teal,17],['x = 3',blue,18],['(3; 4)',terra],['(3; −4)',terra]]));
}
{
  const {frame,dot,segment,parabola}=axes(103,154,30,22);
  add('pair','Прямая и парабола имеют две общие точки (−1; 1) и (2; 4).',
    frame+parabola(0,0,1,2.4)+segment(-2.6,-.6,2.8,4.8,blue)+dot(-1,1)+dot(2,4)+
    legend([['y = x²',teal,18],['y = x + 2',blue,18],['(−1; 1)',terra],['(2; 4)',terra]]));
}
add('rectangle','Три ряда по восемь квадратных метров. Периметр клумбы равен 22 м.',
  Array.from({length:24},(_,i)=>rect(51+33*(i%8),52+33*Math.floor(i/8),33,33,pale,teal)).join('')+
  text(183,37,'8 м',teal,18)+text(27,107,'3 м',teal)+text(183,181,'2 · (8 + 3) = 22 м',ink,18));
add('progression','В пяти рядах 8, 11, 14, 17 и 20 мест. От ряда к ряду прибавляется по три места.',
  [8,11,14,17,20].map((n,j)=>text(25,38+j*34,n,ink,16)+
    Array.from({length:n},(_,i)=>rect(52+15*i,24+j*34,11,16,j&&i>=n-3?sand:pale,i>=n-3&&j?terra:teal)).join('')).join(''));
add('infinite','Весь метр разделён на половину, четверть, восьмую и две шестнадцатые доли. Белой осталась последняя из них.',
  text(180,39,'1 м',ink,19)+path('M20 62V52M20 57H340M340 62V52',ink,1.4)+
  rect(20,73,160,54,pale)+rect(180,73,80,54,sand)+rect(260,73,40,54,pale)+rect(300,73,20,54,sand)+
  rect(320,73,20,54,'#ffffff')+text(100,106,'1/2')+text(220,106,'1/4')+text(280,106,'1/8')+
  path('M310 128V146H192M330 128V166H292',terra,1.4)+text(172,151,'1/16',terra,15)+text(242,171,'Ещё 1/16',terra,15));
add('interest','После первого года к 4000 рублям прибавилось 200, после второго ещё 210. Каждый раз сумма умножается на 1,05.',
  [4000,4200,4410].map((n,i)=>rect(15+i*116,70,100,54,i?pale:'#ffffff',teal,1.6)+text(65+116*i,104,n,ink,20)+
    text(65+116*i,154,['Вклад','Год 1','Год 2'][i],ink,15)).join('')+
  [65,181].map((x,i)=>path(`M${x} 65V47h116V65l-4-6m4 6l4-6`,terra,1.5)+text(x+58,36,'+ '+(200+10*i)+' ₽',terra,16)).join(''));
add('counting','Каждая неупорядоченная пара отмечена над диагональю один раз. В первой строке три пары, затем две и одна.',
  [...'АБВГ'].map((a,i)=>text(65+39*i,26,a)+text(25,58+39*i,a)+[...'АБВГ'].map((b,j)=>
    rect(46+39*j,34+39*i,38,38,j>i?pale:'#ffffff',grid)+text(65+39*j,58+39*i,j>i?a+b:'·',j>i?teal:ink,15)).join('')).join('')+
  legend([['3 + 2 + 1',teal,18],['6 пар',ink,20],['АБ и БА'],['одна пара']]));
{
  const {frame,dot,segment}=axes(55,127,37,37,'Re','Im');
  add('complex','Сложение (1 + 2i) и (2 − i). Четвёртая вершина параллелограмма имеет координаты (3; 1).',
    frame+segment(0,0,1,2)+segment(0,0,2,-1,blue)+segment(1,2,3,1,blue,2,'4 3')+
    segment(2,-1,3,1,teal,2,'4 3')+segment(0,0,3,1,terra)+dot(1,2,teal)+dot(2,-1,blue)+dot(3,1)+
    legend([['A (1; 2)',teal],['B (2; −1)',blue],['C (3; 1)',terra],['3 + i',terra,20]]));
}
add('signs','Многочлен положителен вне отрезка от −2 до 3. На его концах он равен нулю, внутри отрицателен.',
  text(180,32,'(x + 2)(x − 3) ≤ 0',ink,18)+path('M16 106H344l-7-4m7 4l-7 4',ink,1.6)+
  path('M100 106H260',teal,5)+circle(100,106,5,teal)+circle(260,106,5,teal)+
  text(100,134,'−2')+text(260,134,'3')+text(57,85,'+',terra,21)+text(180,85,'−',teal,21)+
  text(300,85,'+',terra,21)+text(180,176,'−2 ≤ x ≤ 3',teal,20));
module.exports=art;
