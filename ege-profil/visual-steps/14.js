lessons[14] = function(v) {
  // w is half the base edge, h is the altitude. The solid and its section share the same lengths.
  const distance=v>=3;
  const [w,h]=[[4,7],[6,7],[28,41],[3,4],[8,15],[20,21]][v];
  const side=2*w, edge=Math.sqrt(h*h+2*w*w), sm2=w*w+h*h, sm=Math.sqrt(sm2);
  const numerator=distance?w*h:h, denominator=distance?sm:w;
  const val=numerator+'/'+denominator;
  const equal=typeof module==='object' && module.exports ? require('./common.js').equalStepNumbers : equalStepNumbers;
  const exact=s=>equal(s,val);
  const task='В правильной четырёхугольной пирамиде SABCD точка O — центр основания ABCD, M — середина AB. '+
    'AB = '+side+', '+(distance?'SO = '+h+'. <b>а)</b> Докажите, что проекция O на плоскость SAB лежит на SM. <b>б)</b> Найдите расстояние от O до плоскости SAB.':
    'SA = '+edge+'. <b>а)</b> Докажите, что ∠SMO — линейный угол двугранного угла при ребре AB. <b>б)</b> Найдите тангенс этого угла.');
  const median='Треугольники OAB и SAB равнобедренные, поскольку OA = OB и SA = SB. Медианы OM и SM в них являются высотами, поэтому OM ⟂ AB и SM ⟂ AB.';
  const half={q:'Чему равна длина OM?',a:String(w),
    hint:'Проведи мысленно отрезок через O от M до середины противоположной стороны квадрата. Сравни его длину со стороной квадрата.',
    why:'Центр квадрата делит пополам отрезок, соединяющий середины противоположных сторон. Поэтому OM = '+frac('AB','2')+' = '+w+'.',
    mistakes:{[side]:'Это вся сторона квадрата. От центра до стороны вдвое ближе.'}};
  const last={
    q:(distance?'Найди OH, выразив площадь через основание SM и высоту OH.':'Чему равен тангенс ∠SMO?')+' Дробь запиши через /.',
    a:val,check:exact,numeric:true,
    hint:distance?'Удвоенная площадь одного треугольника равна и SO · OM, и SM · OH.':'У угла при M противолежащий катет — SO. Подели его на прилежащий катет OM.',
    why:distance?'С другой стороны, 2S<sub>△SOM</sub> = SM · OH. Значит, расстояние от O до плоскости SAB равно OH = '+frac(String(numerator),String(sm))+'.':
      'В прямоугольном треугольнике SOM для угла при M противолежащий катет равен SO, прилежащий — OM. Получаем tg ∠SMO = '+frac('SO','OM')+' = '+frac(String(h),String(w))+'.',
    mistakes:{[denominator+'/'+numerator]:distance?'Из равенства SM · OH = SO · OM вырази именно OH.':'Ты получил котангенс. Поменяй местами катеты в отношении.'}
  };
  const steps=distance?[
    {q:'Какие две пересекающиеся в M прямые перпендикулярны AB и задают плоскость SOM?',
     a:'OM и SM',choices:['OM и SM','SA и SB','OA и OB','SO и SM'],
     hint:'M делит AB пополам. Рассмотри медианы к AB в двух равнобедренных треугольниках.',
     why:median+' Прямые OM и SM пересекаются. По признаку перпендикулярности прямой и плоскости AB ⟂ (SOM).'},
    {q:'Обозначим предполагаемую проекцию буквой H. Если H лежит на SM, какой угол между OH и SM нужно сделать прямым?',
     a:'∠OHM',choices:['∠OHM','∠HOM','∠HMO'],
     hint:'Вершина угла лежит на обеих прямых. Её буква должна стоять в середине.',
     why:'SO — высота пирамиды, поэтому SO ⟂ OM. В прямоугольном треугольнике SOM проведём из O высоту OH к гипотенузе SM. Точка H лежит между S и M.'},
    {q:'Грань SAB содержит прямую AB, перпендикулярную плоскости SOM. Плоскости SAB и SOM перпендикулярны. По какой прямой они пересекаются?',
     a:'SM',choices:['SM','AB','OM','SO'],
     hint:'Найди две точки, принадлежащие обеим плоскостям.',
     why:'Плоскость SAB содержит прямую AB, перпендикулярную плоскости SOM. Значит, (SAB) ⟂ (SOM). Они пересекаются по SM. Прямая OH в плоскости SOM перпендикулярна линии пересечения SM, значит, OH ⟂ (SAB). Таким образом, H — проекция O на плоскость SAB.'},
    half,
    {q:'Найди длину SM.',a:String(sm),
     hint:'Выбери прямоугольный треугольник SOM. Оба его катета теперь известны.',
     why:'По теореме Пифагора SM² = SO² + OM² = '+h+'² + '+w+'² = '+sm2+', поэтому SM = '+sm+'.',
     mistakes:{[sm2]:'Это квадрат длины SM. Извлеки квадратный корень.'}},
    {q:'Вычисли удвоенную площадь треугольника SOM по двум катетам.',a:String(w*h),
     hint:'Площадь прямоугольного треугольника равна половине произведения катетов.',
     why:'Поскольку SO ⟂ OM, получаем 2S<sub>△SOM</sub> = SO · OM = '+h+' · '+w+' = '+(w*h)+'.',
     mistakes:{[w*h/2]:'Ты нашёл площадь. Удвой её, чтобы сравнить произведения длин.'}},
    last
  ]:[
    {q:'Какая пара равных сторон в треугольнике OAB позволяет доказать, что OM ⟂ AB?',
     a:'OA = OB',choices:['OA = OB','OA = AB','OB = AB'],
     hint:'O — центр квадрата. Сравни расстояния от него до вершин квадрата.',
     why:'OA = OB как половины равных диагоналей квадрата. Медиана OM равнобедренного треугольника OAB является его высотой, поэтому OM ⟂ AB.'},
    {q:'Почему медиана SM в треугольнике SAB тоже является высотой?',
     a:'SA = SB',choices:['SA = SB','SM = AM','SA = AB'],
     hint:'Вспомни свойство боковых рёбер правильной пирамиды.',
     why:'Все боковые рёбра правильной пирамиды равны, в частности SA = SB. Медиана SM равнобедренного треугольника SAB является высотой, поэтому SM ⟂ AB.'},
    {q:'Какие лучи образуют искомый линейный угол?',
     a:'MS и MO',choices:['MS и MO','SM и SO','OM и OS','MA и MS'],
     hint:'Один луч лежит в основании, другой — в боковой грани. Оба должны выходить из M перпендикулярно AB.',
     why:'Лучи MS и MO лежат соответственно в грани SAB и в основании, выходят из одной точки M ребра AB и перпендикулярны ребру. По определению ∠SMO — линейный угол данного двугранного угла.'},
    half,
    {q:'Найди квадрат длины SM в треугольнике SAM.',a:String(sm2),
     hint:'Угол SMA прямой. Из квадрата гипотенузы SA вычти квадрат катета AM.',
     why:'Поскольку AM = '+frac('AB','2')+' = '+w+' и SM ⟂ AM, по теореме Пифагора SM² = SA² − AM² = '+edge+'² − '+w+'² = '+sm2+'.',
     mistakes:{[edge*edge+w*w]:'Гипотенуза здесь SA. Чтобы найти квадрат катета, вычти квадрат второго катета.'}},
    {q:'Найди высоту SO пирамиды.',a:String(h),
     hint:'В треугольнике SOM гипотенуза — SM. Уже известны SM² и OM.',
     why:'SO — высота правильной пирамиды, значит, SO ⟂ OM. Получаем SO² = SM² − OM² = '+sm2+' − '+w+'² = '+(h*h)+'. Отсюда SO = '+h+'.',
     mistakes:{[h*h]:'Получился квадрат высоты. Извлеки корень.'}},
    last
  ];

  function draw(k,x){
    const angle=x*Math.PI/180, tilt=23*Math.PI/180, z=h/w;
    const c=Math.cos(angle),s=Math.sin(angle),u=Math.cos(tilt),t=Math.sin(tilt);
    const ink='#15354a',blue='#415cbb',teal='#087869',orange='#cd542f',muted='#688697';
    const triangle=k>=(distance?1:2), foot=distance&&k>=2, proof=k>=3;
    const A=[-1,-1,0],B=[1,-1,0],C=[1,1,0],D=[-1,1,0],S=[0,0,z],O=[0,0,0],M=[0,-1,0];
    const mix=(a,b,r)=>a.map((v,i)=>v+(b[i]-v)*r);
    const H=mix(M,S,1/(1+z*z));
    const width=triangle?264:400, cx=triangle?153:230;
    const scale=Math.min(width/(2*(c+s)),245/(z*u+t*(c+s)));
    const cy=150+(z*u-t*(c+s))*scale/2;
    const project=([a,b,d])=>[cx+(a*c+b*s)*scale,cy+(a*s*t-b*c*t-d*u)*scale];
    const pt=a=>a.map(v=>v.toFixed(2)).join(',');
    let svg='<svg viewBox="0 0 460 310" role="img" aria-label="Пирамида SABCD, центр основания O, середина ребра AB — M'+(foot?', высота OH треугольника SOM':'')+'">';
    const poly=(points,col,opacity)=>{svg+='<polygon points="'+points.map(pt).join(' ')+'" fill="'+col+'" opacity="'+opacity+'"/>';};
    const path=(points,col=ink,weight=2,dash='')=>{svg+='<polyline fill="none" stroke="'+col+'" stroke-width="'+weight+'" stroke-linejoin="round" stroke-linecap="round" '+(dash?'stroke-dasharray="'+dash+'" ':'')+'points="'+points.map(pt).join(' ')+'"/>';};
    const line=(points,...rest)=>path(points.map(project),...rest);
    const label=(p,name,dx=0,dy=0,col=ink,size=18)=>{
      svg+='<text x="'+(p[0]+dx).toFixed(1)+'" y="'+(p[1]+dy).toFixed(1)+'" fill="'+col+'" text-anchor="middle" font-size="'+size+'" font-weight="bold" stroke="white" stroke-width="3.2" paint-order="stroke">'+name+'</text>';
    };
    const dot=(p,col=ink)=>{svg+='<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="3.2" fill="'+col+'"/>';};
    // Construct a true square in the plane of the angle, then project all three corners.
    const right=(p,q,r,len,col,hidden=false,projector=project)=>{
      const at=a=>mix(q,a,len/Math.hypot(...a.map((v,i)=>v-q[i])));
      const a=at(p), b=at(r), d=a.map((v,i)=>v+b[i]-q[i]);
      path([a,d,b].map(projector),col,1.8,hidden?'3 2':'');
    };
    poly([A,B,C,D].map(project),blue,.06);
    poly([S,A,B].map(project),proof&&distance?orange:teal,proof&&distance ? .12 : .05);
    poly([S,B,C].map(project),blue,.09);
    line([A,D,C],muted,1.65,'5 5');
    line([D,S],muted,1.65,'5 5');
    line([S,A,B,C,S],ink,2.2);
    line([S,B],ink,2.2);
    right(A,B,C,.145,muted);
    right(B,C,D,.145,muted,true);
    right(C,D,A,.145,muted,true);
    right(D,A,B,.145,muted,true);
    if(triangle) poly([S,O,M].map(project),teal,.14);
    line([S,O],blue,2.2,'6 5');
    if(k>=1){
      line([M,O],teal,2.6,'5 4');
      right(O,M,B,.20,teal,true);
      right(S,O,M,.15,blue,true);
    }
    if(triangle){
      line([M,S],teal,3);
      right(S,M,A,.17,teal);
    }
    const markAngle=(projection,r)=>{
      const arc=Array.from({length:19},(_,i)=>{const a=Math.atan(z)*i/18;return projection([0,-1+r*Math.cos(a),r*Math.sin(a)]);});
      path(arc,orange,3);
    };
    if(proof&&!distance)markAngle(project,.34);
    if(foot){
      line([O,H],orange,3,'6 4');
      right(O,H,M,.13,orange,true);
      dot(project(H),orange);label(project(H),'H',-14,3,orange);
    }
    dot(project(M),teal);dot(project(O),blue);
    label(project(S),'S',0,-9);
    label(project(A),'A',-10,8);
    label(project(B),'B',4,21);
    label(project(C),'C',11,4);
    label(project(D),'D',s<c?-12:12,-9,muted);
    label(project(M),'M',-6,22,teal);
    label(project(O),'O',15,9,blue);
    if(triangle){
      const size=Math.min(96,150/z), y=137+size*z/2;
      const section=([a,b,d])=>[382+size*(b+.5),y-size*d];
      svg+='<rect x="310" y="12" width="147" height="285" rx="14" fill="#f3f8fa"/>';
      label([383,37],'△ SOM',0,0,ink,17);
      poly([S,O,M].map(section),teal,.1);
      path([M,S].map(section),teal,2.8);
      path([M,O].map(section),teal,2.6);
      path([S,O].map(section),blue,2.6);
      right(S,O,M,.13,blue,false,section);
      if(proof&&!distance)markAngle(section,.29);
      if(foot){
        path([O,H].map(section),orange,2.8);
        right(O,H,M,.12,orange,false,section);
        dot(section(H),orange);label(section(H),'H',-13,-3,orange);
      }
      label(section(S),'S',0,-7);
      label(section(M),'M',-7,19);
      label(section(O),'O',6,19);
      if(k>=4)label(section(O),String(w),-size/2,20,teal,17);
      if(distance||k>=6)label(section(O),String(h),14,5-size*z/2,blue,17);
      const note=distance?(k>=6?'2S = '+w*h:k>=5?'SM = '+sm:foot?'OH ⟂ SM':'AB ⟂ (SOM)'):
        (k>=5?'SM² = '+sm2:proof?'∠SMO':'SM ⟂ AB');
      label([383,273],note,0,0,ink,16);
    }
    const caption=distance?
      ['Поверни пирамиду. Найди боковую грань SAB и точку M.','Плоскость SOM перпендикулярна ребру AB.','Из O провели высоту OH к гипотенузе SM.','Оранжевый отрезок OH перпендикулярен грани SAB.']:
      ['Поверни пирамиду. Найди ребро AB и его середину M.','В основании провели OM перпендикулярно AB.','Провели высоту SM грани SAB.','Дуга у M отмечает линейный угол.'];
    return svg+'</svg><p class="caption">'+caption[Math.min(3,k)]+(triangle?' Справа тот же треугольник без искажения.':'')+'</p>';
  }
  return {method:{
     q:distance?'Какой отрезок измеряет расстояние от точки O до грани SAB?':'Что нужно проверить, прежде чем вычислять тангенс угла при ребре AB?',
     a:distance?'Перпендикуляр из O к плоскости SAB':'Оба луча угла при M лежат в своих гранях и перпендикулярны AB',
     hint:distance?'Сравни наклонную и перпендикуляр из одной точки к плоскости. Что короче?':'Найди общую точку граней M. Как должны идти от неё лучи относительно ребра?',
     mistakes:distance?{
       'Любой отрезок из O к точке грани':'Длины наклонных различны. Какой из отрезков до плоскости самый короткий?',
       'Высота SO':'SO перпендикулярна основанию ABCD. До какой именно плоскости здесь измеряют расстояние?'
     }:{
       'Достаточно, что вершина угла лежит на AB':'Попробуй выбрать другие лучи из M в тех же гранях. Какое условие на их направление сохранит угол?',
       'Достаточно равенства боковых рёбер':'Равенство рёбер поможет доказать свойство медианы SM. Под каким углом она пересекает AB?'
     },
     why:distance?'Ищем перпендикуляр к плоскости SAB. Для его построения рассмотрим сечение через S, O и M.':'Линейный угол задают два перпендикуляра к ребру из одной его точки, по одному в каждой грани.'
   }, title:distance?'Расстояние до грани':'Двугранный угол пирамиды',task,steps,
    answer:(distance?'Расстояние OH = ':'tg ∠SMO = ')+frac(String(numerator),String(denominator))+'.',
    final:{...last,q:'Запиши доказательство пункта а) в тетради. Введи '+(distance?'расстояние от O до плоскости SAB':'тангенс угла при AB')+' дробью через /.'},
    control:{name:'Поворот пирамиды',min:27,max:64,step:1,start:58,format:x=>x+'°'},draw};
};
