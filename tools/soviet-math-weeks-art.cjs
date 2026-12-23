'use strict';
// Drawings for the six-week plans. Positive y goes down in the SVG.
const ink='#193e46',sea='#126b60',rust='#a34025',muted='#526874',light='#e1eeea',sand='#fce7cc',grid='#b3cbc7';
const p=n=>+n.toFixed(3);
const frame=(alt,body)=>`<svg role="img" aria-label="${alt}" viewBox="0 0 360 242" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const path=(d,c=ink,w=2,dash='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}"${dash?' stroke-dashoffset="4" stroke-dasharray="'+dash+'"':''}/>`;
const line=(x,y,a,b,c,w,dash)=>path(`M${p(x)} ${p(y)}L${p(a)} ${p(b)}`,c,w,dash);
const circle=(x,y,r,c=sea,w=2,fill='none')=>`<circle cx="${p(x)}" cy="${p(y)}" r="${p(r)}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
const txt=(x,y,s,color=ink,size=16,bold=500)=>`<text x="${p(x)}" y="${p(y)}" text-anchor="middle" fill="${color}" font-family="DejaVu Sans,sans-serif" font-size="${size}" font-weight="${bold}">${s}</text>`;
const dot=(x,y,s,dx,dy,c=ink)=>circle(x,y,3,c,1,c)+txt(x+dx,y+dy,s,c,16);
const box=(x,y,w,h,fill=light,stroke=sea,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
const series=(n,render)=>Array.from({length:n},(_,i)=>render(i)).join('');
const square=(x,y,a,b,n=9)=>{
  const X=[x+n*a[0],x+n*(a[0]+b[0]),x+n*b[0]];
  const Y=[y+n*a[1],y+n*(a[1]+b[1]),y+n*b[1]];
  return path('M'+X.map((u,i)=>p(u)+' '+p(Y[i])).join('L'),ink,1.5);
};
const left=[-1,0],right=[1,0],up=[0,-1],down=[0,1];

function syrup(i){
  function blocks(y,tag,n,k,w,label){
    return txt(23,y+23,tag,ink,18,700)+txt(175,y-11,label,muted)+
      series(n,j=>box(46+j*w,y,w,34,j<k?sand:light,j<k?rust:sea));
  }
  if(i===0){
    const jar=(x,tag,full,tare)=>box(x,49,114,135,'#fffefa',sea,15)+
      box(x+9,82,96,92,sand,rust,8)+box(x+8,43,98,13,light,sea,4)+
      txt(x+57,111,tag,rust,20,700)+txt(x+57,147,full)+txt(x+57,210,tare,muted);
    return frame('Масса полных банок вместе 1440 г. Внизу указана масса каждой пустой банки.',
      txt(180,24,'Вместе 1 кг 440 г',ink,18,700)+jar(36,'А','780 г','тара 60 г')+jar(210,'Б','? г','тара 180 г'));
  }
  if(i===1)return frame('Полоски пропорциональны массам сиропов. В первой выделена одна доля из пяти, во второй три доли из восьми.',
    blocks(50,'А',5,1,57.6,'720 г')+blocks(144,'Б',8,3,24,'480 г')+
    box(75,207,18,15,sand,rust)+txt(128,221,'сахар')+box(198,207,18,15)+txt(250,221,'вода'));
  if(i===2)return frame('Из двенадцати равных частей каждого сиропа в кувшин берут по пять. Масса одной части в банках различна.',
    blocks(50,'А',12,5,24,'720 г  ·  20 %')+blocks(144,'Б',12,5,16,'480 г  ·  37,5 %')+
    box(73,207,18,15,sand,rust)+txt(196,221,'отлитая часть сиропа'));
  if(i===3){
    const strip=(y,n,m)=>box(30,y,n*.6,44,sand,rust)+box(30+n*.6,y,m*.6,44)+
      txt(30+n*.3,y+28,'А  '+n+' г',rust)+txt(30+n*.6+m*.3,y+28,'Б  '+m+' г',sea);
    return frame('В первом кувшине массы сиропов одинаковы. Во втором масса А больше, чем масса Б.',
      txt(180,28,'Первый кувшин',ink,17,700)+strip(45,240,240)+
      txt(180,141,'Второй кувшин',ink,17,700)+strip(158,300,200));
  }
  if(i===4)return frame('Начни с семи упаковок сиропа А. При замене одной упаковки меняется масса сахара.',
    txt(180,29,'7 упаковок по 80 г',ink,18,700)+series(7,n=>box(17+47*n,54,42,59,sand,rust,4)+txt(38+47*n,90,'А',rust,18,700))+
    path('M179 119V158m-6 -8l6 8 6 -8',ink)+box(158,166,42,59,light,sea,4)+txt(179,202,'Б',sea,18,700)+
    txt(76,201,'А   20 %',rust)+txt(280,201,'Б   37,5 %',sea));
  const x=v=>32+16*(v-20);
  return frame('Массовая доля сахара в смеси лежит между долями сахара в исходных сиропах. Сравни расстояния до отметки 27 процентов.',
    txt(180,32,'Доля сахара по массе',ink,18,700)+line(32,117,x(27),117,rust,5)+line(x(27),117,312,117,sea,5)+
    [20,27,37.5].map((v,n)=>line(x(v),108,x(v),126)+txt(x(v),96,['А','Смесь','Б'][n],ink,17,700)+txt(x(v),152,String(v).replace('.',',')+' %')).join('')+
    txt(180,209,'В каждой упаковке 80 г',muted));
}

function functions(i){
  if(i<3){
    const X=x=>36+14*x,Y=y=>213-14*y;
    const plot=(lo,hi,f,c,dash='')=>path('M'+series(81,k=>{
      const x=lo+(hi-lo)*k/80;
      return (k?'L':'')+p(X(x))+' '+p(Y(f(x)));
    }),c,2.4,dash);
    const lines=i===0?[13]:i===1?[13,15]:[11,12,13];
    const colors=[rust,'#514680',ink];
    const lo=i===0?3:36/13,hi=i===0?12:14;
    const drawing=series(14,k=>line(X(k+1),Y(0),X(k+1),Y(13),grid,.8))+
      series(13,k=>line(X(0),Y(k+1),X(14),Y(k+1),grid,.8))+
      path('M36 17V213H243m-7 -4l7 4 -7 4M32 24l4 -7 4 7',ink,1.6)+
      txt(250,220,'u')+txt(21,24,'v')+txt(24,234,'0',muted,17)+
      [3,6,9,12].map(k=>txt(X(k),234,k,muted,17)+txt(20,Y(k)+6,k,muted,17)).join('')+
      plot(lo,6,x=>36/x,sea)+plot(6,hi,x=>36/x,sea)+
      lines.map((s,k)=>plot(i===0?3:Math.max(s-13,0),i===0?12:Math.min(s,14),x=>s-x,colors[k],k===1?'6 4':'')).join('')+
      txt(301,42,'v = 36/u',sea,15,700)+
      txt(301,80,'v = S − u',ink,15)+lines.map((s,k)=>line(263,106+k*33,283,106+k*33,colors[k],2.5,k===1?'5 3':'')+
        txt(316,111+k*33,'S = '+s,colors[k],16)).join('');
    return frame('Часть положительной ветви гиперболы и '+(i===0?'прямая':'прямые')+' для S = '+lines.join(', ')+'. Одна клетка соответствует единице по обеим осям.',drawing);
  }
  if(i===3){
    const cell=67;
    return frame('Таблица для трёх значений n. Сравни по строкам произведение и сумму чисел.',
      series(4,r=>series(5,c=>box(12+c*cell,34+r*44,cell,44,r===0?light:r===2?'#fbf2df':'#fffefa',grid)+
        txt(12+(c+.5)*cell,62+r*44,r===0?['n','u','v','uv','u + v'][c]:c===0?r:'·',r&&c?muted:sea,17,600))));
  }
  if(i===4)return frame('Две замены приводят к одному квадратному уравнению. После решения проверь каждую замену отдельно.',
    box(19,24,139,49,light,sea,8)+box(202,24,139,49,sand,rust,8)+txt(88,55,'t = x²',sea,19,700)+txt(271,55,'t = 6ˣ',rust,19,700)+
    path('M88 73V94L169 126M158 127L169 126L162 117M271 73V94L191 126M202 127L191 126L198 117')+
    box(48,135,264,47,'#fffefa',ink,6)+txt(180,165,'t² − 37t + 36 = 0',ink,18,700)+txt(180,220,'Какие x дают эти значения t?',muted));
  return frame('Два корня на одинаковом расстоянии от точки, где слагаемые равны. Обозначь эту точку буквой c.',
    txt(180,36,'Сравни слагаемые',ink,18,700)+path('M16 130H342l-8 -5m8 5l-8 5')+
    line(53,110,180,110,sea,2)+line(180,110,307,110,rust,2)+
    [53,180,307].map((x,k)=>line(x,104,x,137,ink,1.5)+txt(x,165,['5/2','c','?'][k],ink,17,700)).join('')+
    txt(117,93,'d',sea,18)+txt(244,93,'d',rust,18)+txt(180,213,'Одинаковые отклонения',muted));
}

function geometry(i){
  const root=Math.sqrt(3);
  if(i===0){
    const l=165-45*root,r=165+45*root,ex=165+90*Math.cos(1.13),ey=117-90*Math.sin(1.13);
    return frame('На окружности отмечены C, D и E. Из центра O к хорде CD проведён перпендикуляр OM.',
      circle(165,117,90)+line(l,162,r,162)+line(r,162,ex,ey,muted,1.8)+
      line(165,117,165,162,rust)+line(165,117,r,162,rust,2,'5 4')+square(165,162,up,right)+
      dot(165,117,'O',-10,-9)+dot(165,162,'M',0,22)+dot(l,162,'C',-17,8)+dot(r,162,'D',15,9)+dot(ex,ey,'E',12,-9));
  }
  if(i===1){
    const qx=124+84*.96,qy=112-84*.28;
    return frame('Две горизонтальные прямые и окружность. Два отрезка касательных из T перпендикулярны радиусам OA и OQ.',
      circle(124,112,84)+path('M18 154H264',sea,2,'6 4')+path('M18 196H264M124 196V112',ink)+
      txt(304,159,'y = 3',sea)+txt(304,201,'y = 0')+
      line(124,112,qx,qy)+line(qx,qy,236,196,rust,2.5)+line(124,112,236,196,muted,1.6,'5 4')+
      square(124,154,up,right)+square(124,196,up,right)+square(qx,qy,[-.96,.28],[.28,.96])+
      dot(124,112,'O',-13,-6)+dot(124,196,'A',0,23)+dot(qx,qy,'Q',14,-4)+dot(236,196,'T',2,23));
  }
  const x=142,y=116,r=90,s=30,u=x+60*root,v=y+60,b=y+r;
  const ax=x+45*root,ay=y-45,bx=u+15*root,by=v-15;
  let d=circle(x,y,r,sea)+circle(u,v,s,sea)+line(x,y,u,v,ink,1.8,'5 4')+
    line(x,y,x,b)+line(u,v,u,b)+line(x,b,u,b,rust,3)+
    square(x,b,up,right)+square(u,b,up,left,7);
  if(i<4){
    d+=line(x,v,u,v,muted,1.8,'5 4')+square(x,v,up,right)+square(u,v,left,down,7)+
      dot(x,v,'H',-15,6);
    if(i===3)d+=path(`M${x} ${y+22}a22 22 0 0 0 ${p(11*root)} -11`,rust,2.6)+
      path(`M${p(u-9*root)} ${v-9}a18 18 0 0 0 ${p(9*root)} 27`,rust,2.6);
  }else{
    // B to B' spans 120 degrees on the smaller disc. A' to A spans
    // 240 degrees on the larger one. Both arcs lie outside the gap.
    d+=path(`M${x} ${b}H${p(u)}A30 30 0 0 0 ${p(bx)} ${by}L${p(ax)} ${ay}A90 90 0 1 0 ${x} ${b}`,rust,3.8)+
      line(x,y,ax,ay)+line(u,v,bx,by)+square(ax,ay,[-root/2,.5],[.5,root/2])+
      square(bx,by,[-root/2,.5],[-.5,-root/2],7)+dot(ax,ay,'A′',11,-8)+dot(bx,by,'B′',17,-3)+
      dot(x+45*root,y+45,'K',-26,1);
    if(i===5)d+=txt(102,143,'3r',sea,18,700)+txt(231,194,'r',sea,16,700);
  }
  d+=dot(x,y,'O',-11,-9)+dot(u,v,'P',4,-10)+dot(x,b,'A',0,22)+dot(u,b,'B',1,22);
  return frame(i<4?'Общая внешняя касательная AB. Отрезок HP получен переносом AB на вектор BP. Радиусы OA и PB перпендикулярны AB.':
    'На внешнем контуре ленты два прямых участка AB и A′B′ и две дуги. Точка соприкосновения дисков K не лежит на ленте.',d);
}

// Quantities on the first four diagrams count lamps or measure lengths.
// Signal pairs show order. Only the last drawing is a timeline, explicitly marked as schematic.
function bulbs(x,n){
  const r=44,a=36,len=2*a+Math.PI*r;
  const lamps=series(n,k=>{
    const t=len*k/(n-1),angle=(t-a)/r;
    const [dx,y]=t<a?[-r,123-t]:t>len-a?[r,123-len+t]:[-r*Math.cos(angle),87-r*Math.sin(angle)];
    return circle(x+dx,y,2.45,rust,1.1,sand);
  });
  return path(`M${x-r} 123V87a${r} ${r} 0 0 1 ${2*r} 0V123`,sea,2)+lamps+txt(x,101,n,ink,24,700);
}
function stageLights(i){
  if(i===0)return frame('На первой арке 7 ламп, на последней 34. Один переход по шкале добавляет три лампы. Часть отметок пропущена.',
    txt(69,24,'Первая',ink,17,700)+txt(291,24,'Последняя',ink,17,700)+
    bulbs(69,7)+bulbs(291,34)+txt(180,94,'…',muted,27)+
    path('M26 183H125M235 183H334',ink,1.8)+path('M125 183H235',muted,1.4,'5 6')+
    path('M38 175V191M113 175V191M247 175V191M322 175V191')+
    path('M38 166Q74 130 113 166m-9 -2l9 2 -3 -9M247 166Q284 130 322 166m-9 -2l9 2 -3 -9',sea,1.7)+
    txt(75,141,'+3',sea,16,700)+txt(284,141,'+3',sea,16,700)+
    txt(38,214,'7',ink,18,700)+txt(113,214,'?',sea,18,700)+txt(247,214,'?',sea,18,700)+txt(322,214,'34',ink,18,700)+txt(180,214,'ламп',muted));
  if(i===1)return frame('Лампы на первой арке сопоставлены с лампами на десятой, на второй с девятой. Найди сумму в каждом столбце и сравни общий расход с запасом в двух коробках.',
    txt(180,23,'Сравни суммы в столбцах',ink,17,700)+
    series(5,k=>{
      const x=52+64*k;
      return txt(x,51,'№ '+(k+1),muted,15)+box(x-25,59,50,33,light,sea,5)+
        txt(x,82,[7,10,'?','?','?'][k],sea,18,700)+txt(x,110,'+',muted,18)+
        box(x-25,118,50,33,sand,rust,5)+txt(x,141,[34,31,'?','?','?'][k],rust,18,700)+
        txt(x,172,'№ '+(10-k),muted,15);
    })+path('M24 186H336',grid,1)+txt(60,217,'Запас',ink,16,700)+
    box(103,198,100,28,'#fffefa',ink,4)+box(222,198,100,28,'#fffefa',ink,4)+
    txt(153,218,'96 ламп')+txt(272,218,'96 ламп'));
  if(i===2)return frame('На шкале отмечены номера одиннадцати арок. Первая и последняя, вторая и предпоследняя объединены в пары. Из общего числа ламп 214 горят.',
    txt(180,24,'Номера арок',ink,17,700)+
    path('M25 97V67Q25 49 43 49H317Q335 49 335 67V97',sea)+
    path('M56 97V87Q56 74 69 74H291Q304 74 304 87V97',rust)+
    series(11,k=>{
      const x=25+31*k,key=Math.min(k,10-k);
      return circle(x,113,13,key===0?sea:key===1?rust:muted,1.4,key===0?light:key===1?sand:'#fffefa')+
        txt(x,118.3,k+1,ink,15,700);
    })+txt(180,157,'Все лампы',ink,16,700)+
    box(25,173,135,43,light,sea,5)+txt(92.5,200,'214 горят',sea,16,700)+
    txt(180,201,'+',ink,19,700)+box(200,173,135,43,sand,rust,5)+txt(267.5,200,'? погасло',rust,16,700));
  if(i===3){
    // 10 SVG units per decimetre. Each successive cut grows by exactly 3 dm.
    const strip=(k,y)=>{
      const w=120+30*k;
      return txt(34,y+21,'№ '+(k+1),muted,15)+box(67,y,w,31)+
        (k?box(67+w-30,y,30,31,sand,rust):'')+
        txt(67+w+43,y+21,['1,2 м','1,5 м','? м'][k],ink,17,700);
    };
    return frame('Первые три отрезка ленты в одном масштабе. Прибавка в 0,3 метра отмечена отдельным прямоугольником. Нужно сравнить суммарную длину с запасом 17,9 метра.',
      txt(180,24,'Запас ленты 17,9 м',ink,18,700)+
      strip(0,46)+strip(1,94)+strip(2,142)+
      box(62,201,30,17,sand,rust)+txt(205,216,'прибавка 0,3 м',rust,16,700));
  }
  if(i===4)return frame('Запись длится 29 секунд. Сначала идёт трёхсекундная заставка, затем восемь сигналов. Сложи длительности сигналов попарно. Объедини сигналы 1 и 8, 2 и 7, 3 и 6, 4 и 5.',
    txt(180,23,'Вся запись 29 с',ink,18,700)+
    box(16,43,124,36,sand,rust,6)+txt(78,66,'Заставка 3 с',rust,16,700)+txt(160,68,'+',ink,20)+
    box(180,43,164,36,light,sea,6)+txt(262,66,'8 сигналов',sea,16,700)+
    txt(180,109,'Пары номеров сигналов',muted)+
    series(4,k=>{
      const x=55+83*k;
      return box(x-37,126,74,54,'#fffefa',sea,8)+txt(x-17,159,k+1,sea,17,700)+txt(x,159,'и',muted,16)+txt(x+17,159,8-k,ink,17,700);
    })+txt(180,220,'Первый сигнал длится 1,5 с',ink,16));
  if(i===5)return frame('Первая вспышка в момент ноль зажигает несколько арок сразу. После каждого следующего промежутка зажигается ещё одна арка. Общая длительность 31,5 секунды.',
    txt(180,25,'Когда зажигаются арки?',ink,17,700)+
    box(17,49,110,35,sand,rust,5)+txt(72,72,'? сразу',rust,16,700)+
    txt(163,72,'+1',sea,17,700)+txt(311,72,'+1',sea,17,700)+
    path('M72 86V112M163 86V112M311 86V112',muted,1.5)+
    path('M31 119H204M276 119H345m-8 -5l8 5 -8 5',ink,2)+path('M204 119H276',muted,1.6,'4 7')+
    circle(72,119,5,rust,2,sand)+circle(163,119,5,sea,2,light)+circle(311,119,5,sea,2,light)+
    txt(72,149,'0 с',rust,16,700)+txt(163,149,'1,5 с',sea,16,700)+txt(311,149,'31,5 с',sea,16,700)+
    txt(180,185,'В конце горят все 22 арки',ink,17,700)+txt(180,218,'Схема без масштаба',muted,15));
  throw new RangeError('Unknown series week');
}

function shift(i){
  const arrow=(x,a,y,c=ink,w=2)=>{
    const end=a-7*Math.sign(a-x);
    return line(x,y,a,y,c,w)+line(a,y,end,y-5,c,w)+line(a,y,end,y+5,c,w);
  };
  const rail=(y,start,n,X,label)=>arrow(16,326,y)+txt(343,y+5,label,ink,18,700)+
    series(n,k=>line(X(start+k),y-4,X(start+k),y+4,ink,1.6));
  if(i===0){
    const X=u=>31+28*u;
    const vector=(u,y,c)=>line(X(u),y,X(u),157,grid,1.5,'4 4')+
      arrow(X(u),X(1),y,c,3)+circle(X(u),y,3,c,1,c)+txt((X(u)+X(1))/2,y-12,'x − '+u,c,18,700);
    return frame('Шкала x. Из меток 9 и 3 к датчику в точке 1 направлены две стрелки. Сравни их длины и направления.',
      line(X(1),49,X(1),157,grid,1.5,'4 4')+vector(9,49,sea)+vector(3,110,rust)+
      rail(157,0,11,X,'x')+txt(X(0),183,0)+
      [1,3,9].map((u,k)=>{
        const c=[ink,rust,sea][k];
        return circle(X(u),157,4,c,1,c)+txt(X(u),183,u,c,18,700);
      }).join('')+txt(180,222,'Где начало отсчёта для t?',ink,17));
  }
  if(i===1){
    const bracket=(a,b,x,c)=>path('M269 '+a+'H'+x+'V'+b+'H269',c,2.3)+
      circle(269,a,3,c,1,c)+circle(269,b,3,c,1,c);
    return frame('Таблица с колонками x, t и S. Сопоставь строки 4 и 8, затем 5 и 7. Строка для x = 6 в середине.',
      box(36,10,222,34,light,sea)+box(36,112,222,34,sand,rust)+
      series(7,j=>line(36,10+34*j,258,10+34*j,ink,1.4))+
      series(4,j=>line(36+74*j,10,36+74*j,214,ink,1.4))+
      ['x','t','S'].map((s,j)=>txt(73+74*j,33,s,ink,18,700)).join('')+
      series(5,j=>txt(73,67+j*34,4+j,ink,18,600)+
        [147,221].map(x=>line(x-14,69+j*34,x+14,69+j*34,muted,1.3,'3 4')).join(''))+
      bracket(61,197,317,sea)+bracket(95,163,292,rust));
  }
  if(i===2){
    const X=x=>45+22*x,Y=s=>190-2.4*s;
    // Exact quadratic Béziers for S = 2(x − 6)² + 18, split at the vertex.
    const point=(x,s)=>p(X(x))+' '+p(Y(s));
    return frame('График суммы квадратов S и горизонтальная прямая S = 50. По горизонтали отложена координата x. Сравни высоту графика с уровнем 50.',
      [20,40,60].map(s=>line(X(0),Y(s),X(12),Y(s),grid,1)+txt(24,Y(s)+5,s,muted)).join('')+
      [3,6,9,12].map(x=>line(X(x),Y(0),X(x),Y(70),grid,1)+txt(X(x),211,x)).join('')+
      arrow(40,328,Y(0))+path('M45 194V14M40 21L45 14L50 21')+txt(24,21,'S',ink,17,700)+txt(344,195,'x',ink,17,700)+txt(30,208,0)+
      line(X(0),Y(50),X(12),Y(50),rust,2.5,'7 4')+txt(24,Y(50)+5,50,rust,16,700)+
      path('M'+point(1,68)+'Q'+point(3.5,18)+' '+point(6,18)+'Q'+point(8.5,18)+' '+point(11,68),sea,3.3)+
      txt(180,234,'Где кривая не выше прямой?'));
  }
  if(i===3){
    const X=x=>174+43*(x-6);
    return frame('Для двух положений 4 и 8 на шкале x отмечены смещения −2 и 2 на шкале t. Сравни сумму и разность кубов при отражении.',
      line(X(6),34,X(6),132,muted,1.5,'5 5')+rail(41,3,7,X,'x')+
      rail(120,-3,7,t=>X(t+6),'t')+
      [4,6,8].map((x,j)=>{
        const c=[sea,ink,rust][j];
        return (j===1?'':line(X(x),41,X(x),120,c,1.6,'3 4'))+
          txt(X(x),26,x,c,18,700)+circle(X(x),41,4,c,1,c)+circle(X(x),120,4,c,1,c)+
          txt(X(x),147,['−2','0','2'][j],c,18,700);
      }).join('')+
      arrow(X(6)-6,X(4)+6,81,sea)+arrow(X(6)+6,X(8)-6,81,rust)+
      txt(180,188,'A = (t + 3)³ + (t − 3)³',ink,18)+txt(180,220,'B = (t + 3)³ − (t − 3)³',ink,18));
  }
  if(i===4){
    return frame('Квадрат со стороной a + b. На каждой стороне отмечены части a и b. Два квадрата занимают площади a² и b². Найди площади оставшихся прямоугольников.',
      txt(100,23,'a = (x − 3)²',ink,17)+txt(260,23,'b = (x − 9)²',ink,17)+
      box(110,63,98,98,light,sea)+box(208,161,62,62,light,sea)+
      box(110,161,98,62,sand,rust)+box(208,63,62,98,sand,rust)+
      txt(159,53,'a',ink,18,700)+txt(239,53,'b',ink,18,700)+
      txt(92,118,'a',ink,18,700)+txt(92,198,'b',ink,18,700)+
      txt(159,119,'a²',sea,20,700)+txt(239,199,'b²',sea,20,700)+
      txt(159,199,'?',rust,20,700)+txt(239,119,'?',rust,20,700));
  }
  if(i===5){
    const X=x=>174+27*(x-2);
    return frame('Новые метки −1 и 5 на оси x. Найди середину. Перейди от координаты x к смещению t, затем к z = t². После решения выполни обе обратные замены.',
      rail(67,-3,11,X,'x')+
      [-1,5].map(x=>circle(X(x),67,4,sea,1,sea)+txt(X(x),93,String(x).replace('-','−'),sea,18,700)).join('')+
      line(X(2),19,X(2),76,muted,1.5,'4 4')+txt(X(2),93,'?',rust,18,700)+
      arrow(X(2)-6,X(-1),34,sea)+arrow(X(2)+6,X(5),34,sea)+
      ['x','t','z = t²'].map((s,k)=>box(19+120*k,124,82,54,light,sea,7)+txt(60+120*k,158,s,ink,19,700)).join('')+
      series(2,k=>arrow(107+120*k,133+120*k,141,sea)+arrow(133+120*k,107+120*k,163,rust))+
      txt(180,215,'Как вернуться от z к x?',ink,17));
  }
}

// A true-scale vertical cut through the midpoints of opposite sides of the
// square base. All horizontal cuts are computed from the distance to S.
function sections(i) {
  let body='';
  const label=(...args)=>{body+=txt(...args);};
  function draw(points,stroke=ink,w=2,fill='none',close=false) {
    const d='M'+points.map(([x,y])=>p(x)+' '+p(y)).join('L')+(close?'Z':'');
    body+='<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+w+'" fill="'+fill+'"/>';
  }
  const seg=(x,y,u,v,c,w)=>draw([[x,y],[u,v]],c,w);
  // Two legs of each right-angle mark are already present in the construction.
  function right(x,y,horizontal,vertical,n=10) {
    const a=x+horizontal*n,b=y+vertical*n;
    draw([[a,y],[a,b],[x,b]],ink,1.8);
  }
  const alt=[
    'Слева вертикальный разрез через вершину S и середины N и M противоположных сторон основания. Планка SM наклонна. Справа вид основания сверху, O — середина NM.',
    'В разрезе полка пересекает высоту SO в точке T. ST втрое длиннее TO. Справа выделен весь квадратный контур полки.',
    'Лист показан сверху. Из его середины вырезан квадрат полки. Полосы у краёв — обрезки. На разрезе слева ищем высоту от основания до полки.',
    'Полка делит высоту SO на две равные части. Выделенный нижний отсек расширяется к основанию. Требуется его объём.',
    'Полки находятся в четырёх и восьми сантиметрах над основанием. На вертикальном разрезе выделен промежуток между полками.',
    'Разрез большой витрины и одна из четырёх деталей обшивки. Объём верхней пирамиды равен 384 кубическим сантиметрам. Высота детали лежит на наклонной грани.'
  ];
  if(!alt[i])throw new RangeError('Unknown sections week');
  function plan(x,y,w,c,fill,mark=9) {
    draw([[x,y],[x+w,y],[x+w,y+w],[x,y+w]],c,2.2,fill,true);
    for(const sx of [0,1])for(const sy of [0,1])right(x+sx*w,y+sy*w,1-2*sx,1-2*sy,mark);
  }
  const A=i===5?30:24,H=i===5?20:16;
  const C=[107,107,107,143,178,101][i],B=[172,172,172,186,186,177][i],s=[7,7,7,9,9,5.6][i];
  const Y=z=>B-s*z;
  const point=(z,sign)=>[C+sign*s*A*(H-z)/(2*H),Y(z)];
  const l=z=>point(z,-1),r=z=>point(z,1);
  function band(lo,hi,color) {
    draw([l(lo),r(lo),r(hi),l(hi)],'none',0,color,true);
  }
  function base() {
    draw([l(0),[C,Y(H)],r(0)],ink,2.4,'none',true);
    seg(C,Y(H),C,B,ink,1.9);
    right(C,B,1,-1);
    label(C,Y(H)-8,'S',ink,16,700);
    label(C,B+21,'O',ink,16,700);
  }
  function shelf(z) {
    draw([l(z),r(z)],sea,3);
    right(C,Y(z),1,-1);
  }
  function width() {
    const a=l(0)[0],b=r(0)[0],v=B+34;
    for(const x of [a,b])seg(x,v-5,x,v+5,muted,1.5);
    seg(a,v,C-31,v,muted,1.5);
    seg(C+31,v,b,v,muted,1.5);
    label(C,v+6,A+' см',muted);
  }
  if(i<=2){
    label(C,23,'Разрез',muted,16,700);
    label(281,23,['Основание','Полка','Лист'][i],muted,16,700);
    base();
    label(50,70,'SO=16 см',ink,15);
    if(i===0){
      draw([[C,Y(H)],r(0)],rust,3.5);
      label(C+60,114,'?',rust,21,700);
      label(l(0)[0],B+21,'N');
      label(r(0)[0],B+21,'M',rust,16,700);
      plan(233,68,96,sea,light);
      seg(233,116,329,116,ink,2);
      right(233,116,1,-1,9);right(329,116,-1,-1,9);
      seg(257,111,257,121,rust,2);seg(305,111,305,121,rust,2);
      label(218,122,'N');label(344,122,'M',rust,16,700);
      label(281,139,'O');
      body+='<circle cx="281" cy="116" r="3" fill="'+ink+'"/>';
      label(281,195,'24 см',muted);
    }else if(i===1){
      shelf(4);
      label(C-12,Y(4)-6,'T',ink,16,700);
      plan(245,80,72,rust,light);
      label(281,122,'P = ?',rust,18,700);
      label(281,199,'ST = 3 · TO',sea,16,700);
      width();
    }else{
      shelf(6);
      label(C-12,Y(6)-6,'T',ink,16,700);
      label(C-19,B-13,'?',rust,21,700);
      plan(233,68,96,ink,sand,8);
      for(let k=0;k<6;k++) {
        const a=250+11*k,b=85+11*k;
        seg(a,83,a+11,72,rust,1.1);seg(a,160,a+11,149,rust,1.1);
        seg(237,b+11,248,b,rust,1.1);seg(314,b+11,325,b,rust,1.1);
      }
      plan(251,86,60,sea,'white',8);
      label(281,122,'Полка',sea,15,700);
      label(281,194,'Обрезки',rust,16,700);
      label(281,216,'351 см²',rust);
      width();
    }
    return frame(alt[i],body);
  }
  if(i===3){
    band(0,8,light);
    for(const sign of [-1,1])for(let d=18;d<97;d+=12) {
      const u=Math.min(60,d-14);
      seg(C+sign*d,B-6,C+sign*(d-u),B-6-u,'#78a49a',1.1);
    }
    base();shelf(8);
    for(const z of [4,12])seg(C-6,Y(z)+2,C+6,Y(z)-2,rust,2.6);
    label(63,55,'SO = 16 см');
    label(C-12,Y(8)-6,'T',ink,16,700);
    draw([[C+51,Y(4)],[256,Y(4)]],rust,1.6);
    label(299,141,'V = ?',rust,19,700);
    label(291,69,'Нижний',sea,16,700);
    label(291,89,'отсек',sea,16,700);
    width();
    return frame(alt[i],body);
  }
  if(i===4){
    band(4,8,sand);base();shelf(4);shelf(8);
    label(269,51,'SO = 16 см');
    draw([[C+35,Y(6)],[279,Y(6)]],rust,1.6);
    label(310,Y(6)+6,'V = ?',rust,17,700);
    for(const [x,z] of [[19,8],[58,4]]){
      const y=Y(z);
      seg(x,y,x,B,muted,1.65);
      seg(x-5,B,x+5,B,muted,1.65);
      seg(x-5,y,l(z)[0]-6,y,muted,1.5);
      label(x+14,y-8,z+' см',muted);
    }
    width();
    return frame(alt[i],body);
  }
  // The front panel is drawn to its own scale. Its perpendicular span is
  // measured along an apothem, not along the vertical axis of the solid.
  const k=2/5,cut=H*(1-k);
  band(cut,H,light);base();shelf(cut);
  for(const side of [l,r])draw([side(0),side(cut)],rust,3.7);
  label(C,23,'Разрез',muted,16,700);
  label(48,70,'SO=20 см',ink,15);
  label(r(0)[0],B+21,'M');
  width();
  draw([[C+5,Y(15)],[165,Y(15)],[179,82]],sea,1.6);
  label(190,72,'384 см³',sea,16,700);
  const x=276,b=166,scale=4.6,half=A*scale/2;
  const top=b-(1-k)*scale*Math.hypot(A/2,H);
  draw([[x-half,b],[x+half,b],[x+half*k,top],[x-half*k,top]],rust,2.5,sand,true);
  seg(x,top,x,b,ink,1.8);
  right(x,top,1,1);right(x,b,1,-1);
  label(x,23,'Одна грань',muted,16,700);
  label(x,b+27,'30 см');
  return frame(alt[i],body);
}

module.exports={arithmetic:syrup,algebra:functions,geometry,series:stageLights,shift,sections};
