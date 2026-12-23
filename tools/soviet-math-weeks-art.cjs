'use strict';
// Drawings for the three six-week plans. Positive y goes down in the SVG.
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

module.exports={arithmetic:syrup,algebra:functions,geometry};
