'use strict';
// Draw the worked examples in an affine view. All angle marks are constructed
// in the plane of the two rays, before projection. Lengths are in model units.
const ink='#193849', sea='#006956', red='#a23d22', mist='#d7eee8', sand='#f8e4ba', paper='#fffcf4';
const plus=(p,q,k=1)=>p.map((x,i)=>x+k*q[i]);
const norm=p=>Math.hypot(...p);
const unit=p=>p.map(x=>x/norm(p));
const pair=p=>p.map(n=>+n.toFixed(2)).join(' ');
function view(alt,points,project=([x,y])=>[x,y]) {
  const pos=p=>typeof p==='string'?points[p]:p;
  const xy=p=>project(pos(p));
  let content='';
  function line(vertices,stroke=ink,fill='none',dash=false,width=2){
    content+=`<path d="M${vertices.map(p=>pair(xy(p))).join('L')}${fill==='none'?'':'Z'}" fill="${fill}" stroke="${stroke}" stroke-linejoin="round" stroke-width="${width}"${dash?' stroke-dasharray="6 4"':''}/>`;
  }
  function text(p,dx,dy,s=String(p),color=ink,size=16){
    let [x,y]=xy(p);
    content+=`<text x="${+(x+dx).toFixed(2)}" y="${+(y+dy).toFixed(2)}" fill="${color}" font-size="${size}">${s}</text>`;
  }
  function labels(offsets){
    for(const [name,[dx,dy,s]] of Object.entries(offsets)){
      const [x,y]=xy(name);
      content+=`<circle cx="${+x.toFixed(2)}" cy="${+y.toFixed(2)}" r="2.45" fill="${ink}"/>`;
      text(name,dx,dy,s);
    }
  }
  function rightAngles(triples,size){
    for(const [a,b,c] of triples){
      const o=pos(b),u=unit(plus(pos(a),o,-1)),v=unit(plus(pos(c),o,-1));
      if(!(Math.abs(u.reduce((s,x,i)=>s+x*v[i],0))<1e-8)) throw Error('Not perpendicular: '+a+b+c);
      const p=plus(o,u,size),q=plus(o,v,size);
      line([p,plus(p,v,size),q],ink,'none',false,1.7);
    }
  }
  function circle(p,r,fill='none'){
    const [x,y]=xy(p);
    content+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="2"/>`;
  }
  function svg(){
    return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}" viewBox="0 0 360 230"><rect width="360" height="230" rx="8" fill="${paper}"/><g text-anchor="middle" font-family="DejaVu Sans,sans-serif">${content}</g></svg>`;
  }
  return {line,text,labels,rightAngles,circle,svg};
}
const figures={};
{
  const d=view('Точки A, B и C лежат на плоскости. Вершина S соединена с каждой из них. Ребро AC за гранями SAB и SBC показано штрихами.',
    {A:[68,152],B:[197,191],C:[285,125],S:[153,32]});
  d.line([[13,213],[59,109],[343,109],[297,213]],sea,mist);
  d.line(['A','B','S'],ink,sand);
  d.line(['B','C','S','B']);
  d.line(['A','C'],sea,'none',true);
  d.labels({A:[-13,1],B:[0,17],C:[14,3],S:[0,-10]});
  d.text([63,190],0,0,'α',sea);
  figures.plane=d.svg();
}
{
  const d=view('Три параллельных отрезка от прямой AB до плоскости α. M и M₁ делят соответствующие отрезки пополам.',
    {A:[66,106],M:[153,64],B:[240,22],a:[82,162],m:[181,162],b:[280,162]});
  d.line([[15,201],[93,127],[345,127],[267,201]],sea,mist);
  d.line(['A','a','b','B','A']); d.line(['M','m'],red,'none',false,3);
  d.labels({A:[-10,-9],M:[-7,-11],B:[14,1],a:[-5,21,'A₁'],m:[0,21,'M₁'],b:[-3,21,'B₁']});
  d.text([56,141],0,0,'4'); d.text([277,91],0,0,'10'); d.text([182,119],0,0,'?',red,19);
  d.text([48,193],0,0,'α',sea);
  figures.parallel=d.svg();
}
{
  // SA : SC = SB : SD = 3 : 5, with SC = 10 and CD = 15.
  const d=view('Две плоскости пересекают лучи из S. На первом луче точки A и C, на втором B и D. Отрезки AB и CD параллельны.',
    {S:[168,28],A:[112.2,118],B:[247.2,118],C:[75,178],D:[300,178]});
  d.line([[9,208],[44,160],[350,160],[315,208]],sea,mist);
  d.line([[56,135],[94,89],[320,89],[282,135]],sea,sand);
  d.line(['C','S','D']); d.line(['A','B'],sea,'none',false,3); d.line(['C','D'],red,'none',false,3);
  d.labels({S:[0,-9],A:[-14,4],B:[15,4],C:[-14,4],D:[13,4]});
  for(const [x,y,s] of [[121,70,'6'],[78,153,'4'],[178,111,'9'],[175,173,'?'],[282,123,'α'],[270,198,'β']]) d.text([x,y],0,0,s,s==='?'?red:ink);
  figures.trace=d.svg();
}
{
  const d=view('Перпендикуляр SH и проекция HA образуют катеты. Наклонная SA лежит напротив прямого угла при H.',
    {H:[66,159],S:[66,59],A:[306,159]});
  d.line([[14,199],[39,130],[353,130],[328,199]],sea,mist);
  d.line(['S','H','A']); d.line(['S','A'],red,'none',false,3);
  d.rightAngles([['S','H','A']],13);
  d.labels({S:[0,-10],H:[-4,21],A:[14,4]});
  d.text([50,114],0,0,'5'); d.text([185,180],0,0,'12'); d.text([192,100],0,0,'?',red,19);
  d.text([269,185],0,0,'α',sea);
  figures.normal=d.svg();
}
{
  const d=view('SH перпендикулярен плоскости, HK перпендикулярен прямой ℓ в ней. SK и ℓ тоже образуют прямой угол.',
    {H:[0,0,0],S:[0,0,6],K:[8,0,0],L:[8,4,0],T:[8,-4,0]},
    ([x,y,z])=>[78+20*x+13*y,152-10*y-20*z]);
  d.line([[.45,-5,0],[14.5,-5,0],[10,5,0],[-3,5,0]],sea,mist);
  d.line(['T','L'],sea); d.line(['S','H','K']); d.line(['S','K'],red,'none',false,3);
  d.rightAngles([['S','H','K'],['H','K','T'],['S','K','L']],.82);
  d.labels({H:[-5,21],S:[0,-10],K:[14,16]});
  d.text('L',16,9,'ℓ',sea,19); d.text('H',-15,-55,'6'); d.text('H',69,20,'8'); d.text('K',-65,-66,'?',red,19);
  d.text('H',-25,40,'α',sea);
  figures.incline=d.svg();
}
{
  const d=view('Общий перпендикуляр CD между прямыми AC и BD. Отрезок AD делит фигуру на прямоугольные треугольники ACD и ADB.',
    {C:[0,0,0],D:[24,0,0],A:[0,6,0],B:[24,0,8],T:[24,0,-2]},
    ([x,y,z])=>[45+10*x+8*y,171-17*y-17*z]);
  d.line(['A','C','D'],sea,mist); d.line(['A','D','B'],ink,sand);
  d.line(['C','D'],red,'none',false,3);
  d.line(['D','T']); d.rightAngles([['A','C','D'],['T','D','C']],1.05);
  d.rightAngles([['B','D','A']],1.35);
  d.labels({A:[-8,-10],C:[-7,20],D:[14,8],B:[4,-10]});
  d.text('C',4,-58,'6'); d.text('D',16,-43,'8'); d.text('A',96,-25,'26'); d.text('D',-104,20,'?',red,19);
  figures.skew=d.svg();
}
{
  const d=view('Переход от A к B по трём координатам. Сначала 3 и 4 в плоскости уровня A до H, затем 12 вверх. BH перпендикулярен AH.',
    {A:[-1,2,1],P:[2,2,1],H:[2,6,1],B:[2,6,13]},
    ([x,y,z])=>[96+24*(x+1)+20*(y-2),137+18*(x+1)-13.5*(y-2)-9*(z-1)]);
  d.line(['A','P','H'],sea,mist);
  d.line(['A','H','B']); d.line(['A','B'],red,'none',false,3);
  d.rightAngles([['A','P','H']],.65); d.rightAngles([['A','H','B']],1);
  d.labels({A:[-13,5],H:[15,7],B:[15,6]});
  d.text('A',30,48,'3'); d.text('H',-30,48,'4'); d.text('B',18,67,'12'); d.text('A',73,-9,'5');
  figures.distance=d.svg();
}
{
  const h=2*Math.sqrt(3);
  const d=view('Панель ABCD и её проекция ABC₁D₁ имеют общее ребро AB. Отрезок DD₁ перпендикулярен проекции. Угол DAD₁ равен 60 градусам.',
    {A:[0,0,0],B:[6,0,0],C:[6,2,h],D:[0,2,h],c:[6,2,0],d:[0,2,0],e:[-.9,0,0]},
    ([x,y,z])=>[37+30*x+50*y,191-18*y-34*z]);
  d.line(['A','B','c','d'],sea,mist);
  d.line(['A','B','C','D'],ink,sand);
  d.line(['D','d','c','C'],sea,'none',true);
  d.line(['A','d'],sea,'none',true);
  d.line(['e','A']);
  d.rightAngles([['D','d','A'],['C','c','B'],['A','B','C'],['D','A','e']],.37);
  d.rightAngles([['d','A','B']],.55);
  d.labels({A:[-10,20],B:[1,20],D:[-10,-9],C:[5,-9],c:[10,17,'C₁'],d:[-17,-14,'D₁']});
  d.text('A',84,21,'6 м'); d.text('A',29,-79,'4 м'); d.text('A',49,-32,'60°',red);
  figures.projection=d.svg();
}
{
  // Both vectors have length 3 when t = −2. Look straight at their plane.
  const d=view('Перпендикулярные векторы a и b одинаковой длины из общей точки O при найденном t. Вид в плоскости векторов.',
    {O:[146,171],A:[281,108],B:[83,36]});
  d.line(['A','O','B']);
  d.line([[272,119],'A',[266,107]],sea); d.line([[82,51],'B',[95,46]],sea);
  d.rightAngles([['A','O','B']],15); d.labels({O:[-5,21]});
  d.text('A',10,-11,'a',sea,20); d.text('B',-15,4,'b',sea,20);
  d.text([231,53],0,0,'a · b = 0',red,19);
  figures.dot=d.svg();
}
{
  const d=view('Развёртка боковой поверхности прямой призмы. Высота полосы 10, четыре прямоугольника имеют ширину 8, 6, 8 и 6.',
    {A:[45,67],B:[325,67],C:[325,167],D:[45,167]});
  d.line(['A','B','C','D'],ink,mist);
  for(const x of [125,265]) d.line([[x,67],[x+60,67],[x+60,167],[x,167]],ink,sand);
  d.rightAngles([['D','A','B'],['A','B','C'],['B','C','D'],['A','D','C']],10);
  for(const x of [125,185,265]) d.line([[x+10,67],[x+10,77],[x,77]],ink,'none',false,1.7);
  for(const [x,w] of [[85,8],[155,6],[225,8],[295,6]])d.text([x,54],0,0,String(w));
  d.text([23,121],0,0,'10'); d.text([185,200],0,0,'8 + 6 + 8 + 6',sea,18);
  figures.prism=d.svg();
}
{
  const d=view('Диагональное сечение ACC₁A₁ прямоугольного параллелепипеда. Угол ABC прямой, CC₁ перпендикулярно AC.',
    {A:[0,0,0],B:[5,0,0],C:[5,12,0],D:[0,12,0],a:[0,0,8],b:[5,0,8],c:[5,12,8],d:[0,12,8]},
    ([x,y,z])=>[48+24*x+12*y,195-6.5*y-11.4*z]);
  d.line(['A','C','c','a'],sea,mist);
  d.line(['A','D','C'],ink,'none',true); d.line(['D','d'],ink,'none',true);
  d.line(['a','b','c','d','a','A','B','C','c']); d.line(['B','b']);
  d.line(['A','C'],red,'none',false,3);
  d.rightAngles([['A','B','C']],1.2);
  d.rightAngles([['A','C','c'],['C','A','a'],['a','c','C'],['A','a','c']],.86);
  d.labels({A:[-12,7],B:[0,21],C:[14,5],D:[12,-10],a:[-13,2,'A₁'],b:[-21,-9,'B₁'],c:[8,-10,'C₁'],d:[-6,-10,'D₁']});
  d.text('A',59,21,'5'); d.text('B',79,-15,'12'); d.text('C',17,-47,'8');
  figures.section=d.svg();
}
function pyramid(r,h,volume){
  const d=view(volume?'Правильная пирамида. Сторона квадрата 6 см. Высота SO равна 9 см и перпендикулярна OA.':
    'В основании квадрат с диагональю AC. Перпендикуляр SO попадает в её середину, треугольник SOA прямоугольный.',
    {O:[0,0,0],A:[-r,0,0],B:[0,-r,0],C:[r,0,0],D:[0,r,0],S:[0,0,h]},
    ([x,y,z])=>[180+128*x/r-43*y/r,162-42*y/r-132*z/h]);
  d.line(['A','B','C','S'],ink,mist); d.line(['S','B']);
  d.line(['A','D','C'],ink,'none',true); d.line(['S','D'],ink,'none',true);
  d.line(['A','C'],sea,'none',true); d.line(['S','O'],red,'none',true,2.5);
  d.rightAngles([['A','O','S']],volume ? .6 : .8);
  if(volume)d.rightAngles([['A','B','C']],.75);
  d.labels({A:[-14,6],B:[0,20],C:[14,6],D:[-11,-9],O:[-13,19],S:[0,-10]});
  d.text('O',-94,-92,'SO = '+h,red);
  if(volume)d.text('A',52,36,'6'); else d.text('O',-78,54,'AC = 16',sea);
  return d.svg();
}
figures.pyramid=pyramid(8,6,false);
figures.volume=pyramid(3*Math.sqrt(2),9,true);
{
  const d=view('Осевое сечение цилиндра — прямоугольник ABCD с диагональю AC. O делит диаметр AB пополам.',
    {A:[78,190],B:[282,190],C:[282,37],D:[78,37],O:[180,190]});
  d.line(['A','B','C','D'],ink,mist); d.line(['A','C'],sea,'none',false,2.5);
  d.line(['B','O'],red,'none',false,3);
  d.rightAngles([['A','B','C'],['B','C','D'],['C','D','A'],['D','A','B']],11);
  d.labels({A:[-13,6],B:[14,6],C:[13,4],D:[-13,4],O:[0,20]});
  d.text('C',17,80,'9'); d.text('A',86,-85,'15'); d.text('O',52,21,'?',red,19);
  figures.cylinder=d.svg();
}
{
  const d=view('Осевое сечение конуса с высотой SO. Диаметр AB равен 16 см, SO равно 15 см. Ищем образующую SB.',
    {S:[180,28],A:[92,193],B:[268,193],O:[180,193]});
  d.line(['S','A','B'],ink,mist); d.line(['S','O'],sea); d.line(['S','B'],red,'none',false,3);
  d.rightAngles([['S','O','B']],12);
  d.labels({A:[-13,5],O:[0,21],B:[13,5],S:[0,-10]});
  d.text('O',-17,-68,'15'); d.text('A',43,21,'8'); d.text('B',-43,21,'8'); d.text('S',61,83,'?',red,20);
  figures.cone=d.svg();
}
{
  const d=view('Разрез шара через центр O и ось сечения OH. Хорда AB изображает диаметр сечения, OH перпендикулярен HB.',
    {A:[100,55],B:[260,55],O:[180,115],H:[180,55]});
  d.circle('O',100,mist); d.line(['A','B'],sea); d.line(['B','O','H'],ink,sand);
  d.line(['H','B'],red,'none',false,3); d.rightAngles([['O','H','B']],12);
  d.labels({A:[-14,0],B:[15,0],H:[0,-10],O:[0,21]});
  d.text('O',-13,-25,'6'); d.text('B',-22,43,'10'); d.text('H',40,-7,'?',red,18);
  figures.sphere=d.svg();
}
{
  const d=view('Осевое сечение двух конусов с общей осью SO. MN параллельно AB. Полная высота SO равна 12 см, высота SH равна 8 см.',
    {A:[54,196],B:[306,196],S:[180,28],O:[180,196],M:[96,140],N:[264,140],H:[180,140]});
  d.line(['A','B','S'],ink,mist); d.line(['S','M','N'],ink,sand);
  d.line(['S','O'],sea); d.line(['M','N'],red,'none',false,3);
  d.rightAngles([['S','H','N'],['S','O','B']],12);
  d.labels({A:[-12,5],B:[14,5],S:[0,-10],M:[-16,3],N:[15,2],O:[0,21],H:[-14,18]});
  d.text('S',-15,74,'8'); d.text('O',61,-16,'SO = 12',sea);
  figures.similar=d.svg();
}
{
  // Both parts of the net are shown at the same scale.
  const w=4*Math.PI*16;
  const d=view('Стенка стакана разворачивается в прямоугольник высотой 7 см. Дно — один круг радиуса 2 см. Крышки нет.',
    {A:[43,64],B:[43+w,64],C:[43+w,176],D:[43,176],O:[298,120],R:[330,120]});
  d.line(['A','B','C','D'],ink,mist); d.circle('O',32,sand); d.line(['O','R'],red);
  d.rightAngles([['D','A','B'],['A','B','C'],['B','C','D'],['A','D','C']],11);
  d.labels({O:[-10,6]}); d.text('O',16,-6,'2',red); d.text('A',-15,61,'7');
  d.text('A',w/2,-11,'4π'); d.text('A',w/2,62,'Стенка',sea,18); d.text('O',0,58,'Дно',sea,17);
  figures.surface=d.svg();
}
module.exports=figures;
