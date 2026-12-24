'use strict';
// Drawings only use the numbers in the worked examples, never the exercises.
const ink='#1c3440', green='#006452', red='#9b422c';
const path=(d,c=ink,w=1.6,dash='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const dot=(x,y,r=4,c=green,fill=c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="2"/>`;
const txt=(x,y,s,c=ink,size=16)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}">${s}</text>`;
const row=(xs,y,labels,c,size)=>xs.map((x,j)=>txt(x,y,labels[j],c,size)).join('');
const axis=y=>path(`M15 ${y}H302m-8 -4l8 4 -8 4`);
const card=(description,art)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" role="img" aria-label="${description}" font-family="system-ui,sans-serif" font-weight="550" text-anchor="middle" fill="none" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
const columns=[56,160,264], pairs=[52,124,196,268], places=[68,160,252];
const diagrams={
  square:card('График модуля разности z и 3. Вершина в точке (3, 0), при z = 1 высота равна 2.',
    axis(138)+path('M42 145V12m-4 8l4 -8 4 8')+path('M42 30L150 138 258 30',green,3)+
    path('M42 66H78V138',red,1.7,'4 4')+dot(78,66,4,red)+dot(150,138)+
    txt(24,22,'y')+txt(24,71,'2',red)+row([42,78,150,258,300],159,['0','1','3','6','z'])+
    path('M258 134v8')+txt(152,36,'y = |z − 3|',green,17)),
  exponent:card('Корень из 25 равен 5. Каждая следующая степень получается умножением на 5.',
    row(columns,27,['√x','x','x^(3/2)'])+row(columns,60,['t','t²','t³'],green,19)+
    row(columns,111,[5,25,125],ink,19)+path('M76 104H136l-6 -4m6 4l-6 4M184 104H236l-6 -4m6 4l-6 4',green,2)+
    row([106,210],94,['× 5','× 5'],green,15)+path('M28 130H292')+txt(160,160,'125 + 25 = 150',red,18)),
  replace:card('Числа −5 и 1 на расстоянии трёх единиц от точки −2. Там новая переменная t равна нулю.',
    txt(160,23,'t = u + 2')+axis(93)+path('M40 58H256M40 52V64M148 52V64M256 52V64',green,2)+
    row([94,202],49,[3,3],green)+[40,148,256].map(x=>path(`M${x} 65V90`,ink,1,'4 4')+dot(x,93,4,x===148?red:green)).join('')+
    row([40,148,256,299],117,['−5','−2','1','u'])+txt(148,151,'t = 0',red,18)),
  excluded:card('Все значения u левее 4 и сама точка 4 подходят, кроме выколотой точки 1.',
    axis(86)+path('M260 86H15l8 -5m-8 5l8 5',green,4)+path('M100 80V92')+
    dot(140,86,6,red,'#fff')+dot(260,86,5)+row([100,140,260,300],112,[0,1,4,'u'])+
    txt(140,30,'Знаменатель равен 0',red)+path('M140 40V73',red,1.5,'3 4')+
    path('M260 121V136H224',green)+txt(208,159,'Дробь равна 0',green)),
  sum:card('Под числами 5, 7, 9 и 11 те же числа в обратном порядке. В каждом столбце сумма равна 16.',
    row(pairs,34,[5,7,9,11])+row(pairs,68,[11,9,7,5],red)+
    pairs.map(x=>path(`M${x-22} 80h44`)).join('')+row(pairs,108,[16,16,16,16],green,18)+
    txt(160,152,'Два ряда дают 4 · 16 = 64')),
  ratio:card('Произведение крайних членов 1 и 25 заменяем квадратом 5. Во всех трёх слагаемых появился общий множитель 5.',
    txt(160,30,'1 · 5 + 1 · 25 + 5 · 25')+path('M129 38H180',red,2)+
    txt(160,65,'1 · 25 = 5²',red)+txt(160,105,'1 · 5 + 5² + 5 · 25')+
    path('M64 120H256')+txt(160,153,'5 · (1 + 5 + 25)',green,19)),
  count:card('Для главного снимка А есть четыре набора. Один снимок А, пары АБ и АВ и тройка АБВ.',
    txt(160,28,'Главная фотография А',green)+[43,121,199,277].map(x=>path(`M160 40L${x} 83`,green)).join('')+
    dot(160,40,3)+row([43,121,199,277],108,['А','АБ','АВ','АБВ'],ink,18)+
    txt(160,151,'3 выбора главной · 4 набора = 12',red,15)),
  digits:card('Из 582 вычитаем 285. Разности по разрядам равны 300, 0 и −3.',
    row(places,25,['Сотни','Десятки','Единицы'],green,15)+row(places,55,[5,8,2],ink,18)+
    txt(19,85,'−')+row(places,85,[2,8,5],ink,18)+path('M30 95H290')+
    row(places,121,[300,0,'−3'],red)+txt(160,160,'300 + 0 − 3 = 297',green)),
  solution:card('После добавления 60 г воды масса смеси выросла со 100 до 160 г. Оба тёмных отрезка означают 8 г сахара.',
    [160,256].map((w,j)=>`<rect x="32" y="${38+j*70}" width="${w}" height="24" stroke="${ink}" fill="#f3e7d2"/><rect x="32" y="${38+j*70}" width="12.8" height="24" fill="${green}"/>`).join('')+
    txt(112,27,'100 г смеси · 8 %')+txt(160,97,'160 г смеси · 5 %')+
    path('M192 38V132',red,1.5,'4 4')+txt(240,125,'+ 60 г',red,14)+txt(160,162,'Сахара по-прежнему 8 г',green)),
  inverse:card('Для x = 0 и x = 3 слагаемые 1 и 8 меняются местами. У обеих пар сумма 9 и произведение 8.',
    row(columns,30,['x','2ˣ','2^(3 − x)'],green)+path('M20 43H300M104 10V125')+
    row(columns,73,[0,1,8])+row(columns,111,[3,8,1])+path('M177 71L247 104M177 104L247 71',red,1.5)+
    txt(160,155,'1 + 8 = 9      ·      1 × 8 = 8',green)),
  roots:card('На оси отмечены разные корни −5 и −3. Оба находятся слева от нуля.',
    txt(160,32,'x² + 8x + 15 = (x + 5)(x + 3)')+axis(88)+
    Array.from({length:8},(_,j)=>path(`M${36+34*j} 83v10`)+txt(36+34*j,116,String(j-6).replace('-','−'),ink,14)).join('')+
    dot(70,88,5,green)+dot(138,88,5,green)+txt(299,73,'x')+txt(160,156,'Два разных корня левее нуля',green)),
  // A(40,40), C(40,140), B(280,140), scale 20. The contact is 3/13 of AB.
  triangle:card('Катеты AC и BC равны 5 и 12. Окружность радиуса 2 касается гипотенузы в точке T. AT равно 3, TB равно 10.',
    path('M40 40L40 140H280Z',ink,2.1)+path('M40 131H49V140')+dot(80,100,40,green,'none')+
    dot(1240/13,820/13,3.8,red)+txt(29,34,'A')+txt(294,146,'B')+txt(28,157,'C')+txt(105,50,'T',red)+
    txt(71,40,'3',red)+txt(194,90,'10',red)+txt(22,95,'5')+txt(160,163,'12'))
};
module.exports=diagrams;
