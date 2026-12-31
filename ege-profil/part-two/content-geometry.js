(function(root){
  'use strict';
  // Author-written core methods, numbered by the FIPI 2027 draft. These are
  // learning families, not a claim to enumerate every possible exam problem.
  const lessons=[];
  const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
  function f(a,b=1){const g=gcd(a,b);return b/g===1?String(a/g):(a/g)+'/'+(b/g);}
  function radical(n,d=1){let a=1;for(let k=2;k*k<=n;k++)while(n%(k*k)===0){a*=k;n/=k*k;}const g=gcd(a,d);a/=g;d/=g;return n===1?f(a,d):(a===1?'':a+'*')+'sqrt('+n+')'+(d===1?'':'/'+d);}
  const step=(prompt,answer,hint,explanation,answerFormat='number')=>({prompt,answers:[answer],hint,explanation,answerFormat});
  const field=(label,answer,answerFormat='number')=>({label,answers:[answer],answerFormat});
  const oldStereo=[{title:'Атанасян 10–11: теория и вращаемые модели',href:'/ege-profil/atanasyan-10-11/index.html'},{title:'Стереометрия первой части',href:'/ege-profil/start/#calm/3'},{title:'Прежняя подборка стереометрии (№14, 2026)',href:'/ege-profil/trainers/stereo-t14.html'}];
  const oldPlane=[{title:'Геометрия: восстановить основу',href:'/ege-profil/start/#calm/1'},{title:'Прежняя подборка с доказательствами (№17, 2026)',href:'/ege-profil/trainers/planimetry-t17.html'}];
  function add(id,exam,title,goal,theory,tasks){lessons.push({id,exam,title,goal,theory,prerequisites:exam===15?oldStereo:oldPlane,tasks});}
  function xml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));}
  // Only marked facts come from the task or the current proof step. Never
  // infer a right angle from a particular choice of coordinates.
  function planeMarks(points,tr,{right=[],equal=[],bisector=[]}){
    const pos=name=>tr(points[name]);
    const vector=(p,q,len)=>{
      const x=q[0]-p[0],y=q[1]-p[1],k=len/Math.hypot(x,y);
      return [x*k,y*k];
    };
    const plus=([x,y],[a,b])=>[x+a,y+b];
    const xy=p=>p.map(v=>v.toFixed(2)).join(',');
    const marks=[];
    for(const angle of right){
      const [a,o,b]=angle.split('').map(pos);
      const u=vector(o,a,11),v=vector(o,b,11),p=plus(o,u);
      marks.push('<polyline data-right-angle="'+angle+'" points="'+[p,plus(p,v),plus(o,v)].map(xy).join(' ')+'" fill="none" stroke="#9d431f" stroke-width="2"/>');
    }
    for(const side of equal){
      const [p,q]=side.split('').map(pos),[x,y]=vector(p,q,6);
      const m=[(p[0]+q[0])/2,(p[1]+q[1])/2];
      marks.push('<path data-equal-part="'+side+'" d="M'+xy(plus(m,[-y,x]))+' L'+xy(plus(m,[y,-x]))+'" stroke="#17695c" stroke-width="2.5"/>');
    }
    for(const angle of bisector){
      const [a,o,b]=angle.split('').map(pos),u=vector(o,a,22),v=vector(o,b,22);
      const sweep=u[0]*v[1]>u[1]*v[0]?1:0;
      marks.push('<path data-equal-angle="'+angle+'" d="M'+xy(plus(o,u))+' A22,22 0 0,'+sweep+' '+xy(plus(o,v))+'" fill="none" stroke="#17695c" stroke-width="2.5"/>');
    }
    return marks.join('');
  }
  function diagram(title,points,edges,accent=[],circles=[],notes=[],detail={}){
    // Coordinates are computed from each task's exact geometry. A 3-D diagram
    // is an affine projection, not a second independent set of dimensions.
    const values=Object.values(points);let minX=Math.min(...values.map(p=>p[0])),maxX=Math.max(...values.map(p=>p[0])),minY=Math.min(...values.map(p=>p[1])),maxY=Math.max(...values.map(p=>p[1]));
    for(const c of circles){minX=Math.min(minX,c[0]-c[2]);maxX=Math.max(maxX,c[0]+c[2]);minY=Math.min(minY,c[1]-c[2]);maxY=Math.max(maxY,c[1]+c[2]);}
    const scale=Math.min(290/(maxX-minX||1),185/(maxY-minY||1));
    const tr=p=>[35+(p[0]-minX)*scale,225-(p[1]-minY)*scale];
    const line=(pair,color)=>{const a=tr(points[pair[0]]),b=tr(points[pair[1]]),active=detail.labels&&color==='#bc4e22';return '<line'+(active?' data-proof-segment="'+xml(pair[0]+pair[1])+'"':'')+' x1="'+a[0].toFixed(2)+'" y1="'+a[1].toFixed(2)+'" x2="'+b[0].toFixed(2)+'" y2="'+b[1].toFixed(2)+'" stroke="'+color+'" stroke-width="'+(active?4:2)+'"'+(pair[2]?' stroke-dasharray="6 5"':'')+'/>';};
    const marks=detail.plane?planeMarks(points,tr,detail.plane):'';
    const corners=(detail.corners||[]).map(({angle,points,hidden})=>'<polyline'+(hidden?' stroke-dasharray="3 2"':'')+' data-right-angle="'+xml(angle)+'" points="'+points.map(p=>tr(p).map(x=>x.toFixed(2)).join(',')).join(' ')+'" fill="none" stroke="#9d431f" stroke-width="2"/>').join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+(detail.viewBox||'0 0 360 '+(265+notes.length*20))+'" role="img" aria-label="'+xml(title)+'"><title>'+xml(title)+'</title><rect width="360" height="100%" fill="#fff"/>'+circles.map(c=>{const p=tr(c);return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+c[2]*scale+'" fill="none" stroke="#17695c" stroke-width="2"/>';}).join('')+edges.map(e=>line(e,'#38566b')).join('')+accent.map(e=>line(e,'#bc4e22')).join('')+corners+marks+Object.entries(points).map(([label,p])=>{const q=tr(p);const [dx,dy]=detail.labels?.[label]||[5,-7];return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="2.5" fill="#163e47"/><text x="'+(q[0]+dx)+'" y="'+(q[1]+dy)+'" font-size="'+(detail.labels?22:15)+'" fill="#163e47">'+xml(label)+'</text>';}).join('')+notes.map((n,i)=>'<text x="16" y="'+((detail.plane?271:260)+i*20)+'" font-size="'+(detail.plane?17:13)+'" fill="#38566b">'+xml(n)+'</text>').join('')+'</svg>';
  }
  const project=p=>[p[0]+.38*p[1],p[2]+.25*p[1]];
  const view=points=>Object.fromEntries(Object.entries(points).map(([k,p])=>[k,project(p)]));
  const tetraEdges=[['A','B'],['B','C'],['C','A',true],['S','A'],['S','B'],['S','C']];
  function tetra(u,v,h,extra={},accent=[],notes=[]){return diagram('Тетраэдр SABC; SA перпендикулярна основанию ABC',view({A:[0,0,0],B:[u,0,0],C:[0,v,0],S:[0,0,h],...extra}),tetraEdges,accent,[],['Проекция; пунктир — скрытое ребро.',...notes]);}
  function box(u,v,h,accent=[],notes=[]){const p={A:[0,0,0],B:[u,0,0],C:[u,v,0],D:[0,v,0],'A₁':[0,0,h],'B₁':[u,0,h],'C₁':[u,v,h],'D₁':[0,v,h]};return diagram('Прямоугольный параллелепипед ABCDA₁B₁C₁D₁',view(p),[['A','B'],['B','C'],['C','D',true],['D','A',true],['A₁','B₁'],['B₁','C₁'],['C₁','D₁'],['D₁','A₁'],['A','A₁'],['B','B₁'],['C','C₁'],['D','D₁',true]],accent,[],['Проекция; пунктир — скрытые рёбра.',...notes]);}
  const pretty=s=>String(s).replace(/sqrt\((\d+)\)/g,'√($1)').replace(/\*√/g,'√');
  // Keep the prompts aligned with final fields, including conditions that ask for two quantities.
  const finalByKind={
    projection:['В треугольнике SAK гипотенуза — SK. Чтобы найти длину SK, извлеките корень из суммы квадратов катетов SA и AK.'],
    'line-plane':['В треугольнике ACC₁ найдите отношение катета напротив угла C₁AC к гипотенузе.'],
    dihedral:['В треугольнике SOM выберите катет напротив угла SMO и разделите его длину на длину прилежащего катета.'],
    distance:['Запишите уравнение плоскости с нулём справа. Разделите модуль свободного члена на длину нормали.'],
    section:['Найдите площадь ABC и умножьте её на квадрат отношения SM к SA.','Из объёма SABC вычтите объём малой пирамиды у вершины S. У подобных пирамид объёмы относятся как кубы высот.'],
    'coordinate-angle':['Перенесите направление BC₁ к точке A. Разделите модуль скалярного произведения векторов AB₁ и AD₁ на произведение их длин.'],
    similarity:['В подобных треугольниках ADE и ABC выразите DE через BC и отношение AD к AB.','Для площади ADE умножьте площадь ABC на квадрат коэффициента подобия.'],
    tangents:['Укажите гипотенузу в треугольнике OTP. Найдите длину катета PT по теореме Пифагора.','Обозначьте пересечение OP и TU буквой H. Выразите высоту TH через площадь OTP. Как связаны TH и вся хорда TU?'],
    cyclic:['Опустите из C перпендикуляр на AB. Для диагонали AC нужны высота трапеции и сумма AH и CD.'],
    bisector:['Разделите сторону BC в отношении AB к AC. Какая часть приходится на BD?','Вычтите произведение BD и DC из произведения AB и AC. Как из квадрата длины получить длину AD?'],
    cevians:['У треугольников ABG и BGD общая высота из B к прямой AD. Выразите отношение AG к GD через их площади.','Пусть S(ABG) = S(CBG) = x. Выразите площадь BGD через x и составьте уравнение для площади ABD.'],
    altitude:['Проекция катета AB на BC — отрезок BH. Найдите AB по формуле квадрата катета из пункта а).','Возьмите за основание BC. Для вычисления площади нужна высота AH из пункта а).']
  };
  const make=(id,i,prompt,diagram,steps,final,solution,proof,meta)=>({id:id+'-'+(i+1),prompt,diagram,finalHints:finalByKind[meta.kind].slice(),steps:steps.map(s=>({...s,prompt:pretty(s.prompt),hint:pretty(s.hint),explanation:pretty(s.explanation)})),final,solution:solution.map(pretty),proof,meta});

  add('p2-15-projection',15,'Перпендикуляр и его проекция','Доказать перпендикулярность с помощью проекции, затем выбрать прямоугольный треугольник.',[
    'Если SA ⟂ (ABC), то проекцией SK на основание является AK. При AK ⟂ BC теорема о трёх перпендикулярах даёт SK ⟂ BC.',
    'В прямоугольном треугольнике ABC высота к гипотенузе равна AB·AC/BC. После этого используем SK²=SA²+AK².',
    'Сначала назовите проекцию. Одного впечатления от пространственного рисунка для доказательства недостаточно.'
  ],[[3,4,3],[5,12,4],[8,15,6],[6,8,7],[9,12,8],[7,24,5]].map(([u,v,h],i)=>{
    const c=Math.hypot(u,v),k=[u*v*v/(u*u+v*v),v*u*u/(u*u+v*v),0],ak=f(u*v,c),answer=radical(h*h*c*c+u*u*v*v,c);
    return make('p2-15-projection',i,`В тетраэдре SABC угол BAC прямой, SA ⟂ (ABC). Даны AB=${u}, AC=${v}, SA=${h}. Точка K — основание перпендикуляра из A на BC. а) Докажите, что SK ⟂ BC. б) Найдите SK.`,tetra(u,v,h,{K:k},[['A','K'],['S','K']],['AB='+u+'; AC='+v+'; SA='+h]),[
      step('Найдите BC.',c,`Прямой угол при A. Найдите длину гипотенузы по катетам ${u} и ${v}.`,`BC²=${u*u}+${v*v}=${c*c}, поэтому BC=${c}.`),
      step('Найдите AK. Ответ можно ввести дробью.',ak,'Выразите удвоенную площадь ABC через катеты, затем через BC и высоту AK. Приравняйте выражения.',`AB·AC/2=BC·AK/2, поэтому AK=${ak}.`),
      step('Найдите SK².',f(h*h*c*c+u*u*v*v,c*c),'SA перпендикулярна AK. Для квадрата SK сложите квадраты катетов треугольника SAK.',`SK²=SA²+AK²=${f(h*h*c*c+u*u*v*v,c*c)}.`)
    ],[field('Длина SK (sqrt означает квадратный корень)',answer)],[`SA ⟂ (ABC), значит проекция наклонной SK — AK. По условию AK ⟂ BC. По теореме о трёх перпендикулярах SK ⟂ BC.`,`BC=${c}; AK=AB·AC/BC=${ak}.`,`SA ⟂ AK, поэтому SK=√(SA²+AK²)=${answer}.`],{prompt:'Запишите доказательство пункта а), затем объясните выбор треугольников в пункте б).',criteria:['Названа проекция SK — отрезок AK.','Указаны AK ⟂ BC и применённая теорема.','Обоснованы оба применения теоремы Пифагора и формула высоты.']},{kind:'projection',u,v,h,k});
  }));

  add('p2-15-line-plane',15,'Угол прямой с плоскостью','Найти проекцию пространственной диагонали и вычислить синус угла.',[
    'Угол наклонной с плоскостью — острый угол между наклонной и её ортогональной проекцией.',
    'В прямоугольном параллелепипеде проекция AC₁ на основание ABCD — AC: C₁C перпендикулярна основанию.',
    'Для угла C₁AC имеем sin α=CC₁/AC₁. Длина проекции не равна длине одной стороны основания.'
  ],[[3,4,12],[4,12,6],[2,3,6],[1,2,2],[4,4,7],[2,6,9]].map(([u,v,h],i)=>{
    const d=Math.sqrt(u*u+v*v+h*h),answer=f(h,d);
    return make('p2-15-line-plane',i,`В прямоугольном параллелепипеде ABCDA₁B₁C₁D₁ даны AB=${u}, AD=${v}, AA₁=${h}. а) Докажите, что угол между AC₁ и (ABCD) равен ∠C₁AC. б) Найдите синус этого угла.`,box(u,v,h,[['A','C'],['A','C₁']],[`AB=${u}; AD=${v}; AA₁=${h}`]),[
      step('Чему равно AC²?',u*u+v*v,`Сложите квадраты сторон основания ${u} и ${v}. Здесь нужен именно квадрат диагонали.`,`AC²=AB²+AD²=${u*u+v*v}.`),
      step('Найдите AC₁.',d,'К найденному AC² прибавьте квадрат высоты CC₁. Как получить длину AC₁ из её квадрата?',`AC₁²=AC²+CC₁²=${d*d}, поэтому AC₁=${d}.`),
      step('Какова длина катета, противолежащего углу C₁AC?',h,'Найдите сторону треугольника ACC₁ напротив вершины A. Какое данное ребро ей равно?',`Противолежащий катет CC₁=${h}.`)
    ],[field('Синус угла AC₁ с основанием',answer)],[`CC₁ ⟂ BC и CC₁ ⟂ CD по свойству прямоугольных граней. Прямые BC и CD пересекаются, значит, CC₁ ⟂ (ABCD). Точка A лежит в основании. Поэтому проекция AC₁ — AC, и искомый угол равен ∠C₁AC.`,`AC²=${u*u+v*v}; AC₁=√(${u*u+v*v}+${h*h})=${d}.`,`sin α=CC₁/AC₁=${answer}.`],{prompt:'Обоснуйте, почему выбран именно угол C₁AC, и запишите вычисление.',criteria:['Установлен перпендикуляр CC₁ к основанию.','Названа ортогональная проекция AC.','Синус вычислен в прямоугольном треугольнике ACC₁.']},{kind:'line-plane',u,v,h});
  }));

  const dihedralViews=new Map();
  add('p2-15-dihedral',15,'Линейный угол двугранного угла','Построить два перпендикуляра к ребру, затем вычислить тангенс.',[
    'Для двугранного угла при ребре AB выбираем по одному перпендикуляру к AB в каждой грани. Угол между ними — линейный угол.',
    'В правильной четырёхугольной пирамиде SABCD имеем SA = SB и OA = OB, где O — центр основания. Если M — середина AB, то SM ⟂ AB и OM ⟂ AB.',
    'В прямоугольном треугольнике SOM: OM=a/2, tan ∠SMO=SO/OM. Боковое ребро SA не заменяет апофему SM.'
  ],[[8,3],[6,4],[10,6],[12,5],[14,9],[16,6]].map(([a,h],i)=>{
    const p={A:[-a/2,-a/2,0],B:[a/2,-a/2,0],C:[a/2,a/2,0],D:[-a/2,a/2,0],O:[0,0,0],M:[0,-a/2,0],S:[0,0,h]};
    const edges=[['A','B'],['B','C'],['C','D',true],['D','A',true],['S','A'],['S','B'],['S','C'],['S','D',true]];
    const so=['S','O',true],sm=['S','M'],om=['O','M'];
    const dimensions=[`AB=${a}; SO=${h}. Проекция.`];
    const proofLabels={A:[-18,-6],B:[6,-6],C:[5,-8],D:[-16,2],M:[-7,24],O:[5,-5],S:[5,-9]};
    function corner(vertex,one,two){
      const v=p[vertex],along=name=>{
        const d=p[name].map((x,k)=>x-v[k]),scale=.09*a/Math.hypot(...d);
        return d.map(x=>x*scale);
      };
      const u=along(one),w=along(two);
      return {angle:one+vertex+two,points:[u,u.map((x,k)=>x+w[k]),w].map(d=>project(v.map((x,k)=>x+d[k])))};
    }
    const side=corner('M','S','B'),base=corner('M','A','O'),height=corner('O','S','M');
    const figure=(caption,mark,corners=[])=>({caption,diagram:diagram(caption,view(p),edges.filter(e=>!mark.includes(e)),mark.map(e=>e===om?['O','M',true]:e),[],dimensions,{labels:proofLabels,corners:corners.map(c=>({...c,hidden:c!==side})),viewBox:'4 4 352 270'})});
    const task=make('p2-15-dihedral',i,`В правильной четырёхугольной пирамиде SABCD сторона основания равна ${a}, высота SO=${h}. M — середина AB. а) Докажите, что ∠SMO — линейный угол двугранного угла между (SAB) и (ABCD) внутри пирамиды. б) Найдите его тангенс.`,diagram('Правильная пирамида, O — центр, M — середина AB',view(p),edges,[so,sm,om],[],dimensions),[
      step('Найдите OM.',a/2,'Соедините M с серединой противоположной стороны квадрата. Какую часть полученного отрезка составляет OM?',`OM=${a}/2=${a/2}.`),
      step('Чему равен угол SOM в градусах?',90,'SO — высота пирамиды, OM лежит в основании. Какой угол образует высота с прямой OM?','SO ⟂ OM, поэтому ∠SOM=90°.'),
      step('Вычислите SO/OM.',f(2*h,a),'Разделите длину высоты пирамиды на найденное расстояние от центра квадрата до середины AB.',`SO/OM=${f(2*h,a)}.`)
    ],[field('Тангенс линейного угла',f(2*h,a))],[`В равнобедренном треугольнике SAB медиана SM является высотой: SM ⟂ AB. В квадрате OM ⟂ AB. Поэтому ∠SMO — искомый линейный угол.`,`SO ⟂ (ABCD), значит ∠SOM=90°. OM=${a/2}.`,`tan ∠SMO=SO/OM=${f(2*h,a)}.`],{prompt:'Докажите перпендикулярность обеих сторон линейного угла ребру AB.',criteria:['Обосновано SM ⟂ AB через равнобедренный треугольник.','Обосновано OM ⟂ AB в квадрате.','Тангенс найден в треугольнике SOM, а не по боковому ребру.']},{kind:'dihedral',a,h});
    const presentation={diagram:figure('Правильная пирамида SABCD. Высота SO, M — середина AB.',[so]).diagram,
      solution:[`Общее ребро граней — AB. В равнобедренном треугольнике SAB медиана SM является высотой, поэтому SM ⟂ AB. В квадрате O лежит на серединном перпендикуляре к AB, значит OM ⟂ AB. Оба перпендикуляра проведены из M, каждый в своей грани. Следовательно, ∠SMO — линейный угол.`,...task.solution.slice(1)]};
    presentation.construction=[
      {figure:figure('Две грани SAB и ABCD.',[so]),prompt:'По какому ребру пересекаются эти грани?',choices:['AB','SA'],answer:0,hint:'Обе вершины ребра должны принадлежать обеим граням.'},
      {figure:figure('AB — общее ребро.',[edges[0],so]),prompt:'Какой отрезок из M будет перпендикуляром к AB в грани SAB?',choices:['MO','MS'],answer:1,hint:'Ищи медиану равнобедренного треугольника SAB.'},
      {figure:figure('SA = SB, M — середина AB. Медиана SM служит высотой: SM ⟂ AB.',[edges[0],so,sm],[side]),prompt:'Какой луч из M перпендикулярен AB в основании?',choices:['MO','MC'],answer:0,hint:'Центр квадрата равноудалён от A и B.'}
    ];
    presentation.angleQuestionFigure=figure('Рассмотрим треугольник SOM. Где высота SO встречает плоскость основания?',[so,sm,om]);
    presentation.solutionFigures=[
      figure('SM ⟂ AB в грани SAB. OA = OB, поэтому OM ⟂ AB в основании. Угол SMO — линейный угол двугранного угла.',[edges[0],sm,om],[side,base]),
      figure('SO — высота пирамиды. Поскольку OM лежит в основании, SO ⟂ OM.',[so,sm,om],[height]),
      figure('Для угла SMO катет SO противолежащий, OM — прилежащий.',[so,sm,om],[height])
    ];
    dihedralViews.set(task.id,presentation);
    return task;
  }));
  root.ProfileDihedralView=id=>dihedralViews.get(id);
  // Project the actual solid, including the two inside strokes of each square.
  // The published task/answer records retain their IDs, keys and solved prefixes.
  // Each lesson keeps the published numerical fields and storage keys. The
  // three geometric decisions use the separate constructionStep counter.
  function proofFlow(task,view,figures){
    const {kind,u,v,h,m,n}=task.meta;
    const variant=Number(task.id.split('-').pop())-1,second=variant>=3;
    const questions=[];
    // Rotate complete (choice, feedback) pairs, so a change of position cannot
    // accidentally leave the explanation attached to a different answer.
    function ask(prompt,correct,why,bad,other){
      const offset=(variant+2*questions.length+(kind.length%3))%3;
      const all=[[correct,''],bad,other],items=all.slice(offset).concat(all.slice(0,offset));
      questions.push({prompt,figure:figures[questions.length],choices:items.map(x=>x[0]),
        answer:(3-offset)%3,errors:items.map(x=>x[1]),why,hint:bad[1]});
    }
    let title,plan;
    if(kind==='projection'){
      title='От наклонной к её проекции';
      plan='Проследите, куда проектируются S и K. Назовите прямую основания, перпендикулярную проекции, и примените теорему.';
      if(!second){
        ask('Опустим из S перпендикуляр к основанию ABC. Где окажется его конец?',
          'В точке A','SA ⟂ (ABC), поэтому S проектируется в A.',
          ['В точке K','K получили, опустив перпендикуляр из A на прямую BC. Теперь нужен перпендикуляр из S ко всей плоскости.'],
          ['В точке C','Ребро SC соединяет S с основанием, но перпендикулярность дана для другого ребра.']);
        ask('Какой отрезок является ортогональной проекцией SK на (ABC)?',
          'AK','Точка K лежит на BC и остаётся на месте. Значит, проекция SK на (ABC) равна AK.',
          ['SA','SA задаёт направление проектирования. Оба конца проекции должны лежать в основании.'],
          ['BK','K остаётся на месте. Проверьте, где перпендикуляр из S встречает основание.']);
        ask('Из условия имеем AK ⟂ BC. Как получить SK ⟂ BC?',
          'Применить теорему о трёх перпендикулярах','Прямая BC лежит в основании и перпендикулярна проекции AK. По теореме о трёх перпендикулярах BC ⟂ SK.',
          ['Применить теорему Пифагора к SKB','Прямой угол при K ещё предстоит доказать. Нельзя начать с формулы, которая его предполагает.'],
          ['Сослаться только на SA ⟂ BC','Из S можно провести много наклонных. Нужно использовать свойство проекции именно SK.']);
      }else{
        ask('Докажем тот же факт через плоскость SAK. Каким двум пересекающимся прямым этой плоскости перпендикулярна BC?',
          'AK и SA','BC ⟂ AK по построению и BC ⟂ SA, поскольку SA ⟂ (ABC).',
          ['AK и SK','Перпендикулярность SK к BC пока является целью доказательства.'],
          ['AB и AC','Угол BAC прямой, но BC служит гипотенузой. Она не образует прямых углов с обоими катетами.']);
        ask('Какой вывод следует из двух перпендикулярностей?',
          'BC ⟂ (SAK)','Прямые SA и AK пересекаются в A. По признаку перпендикулярности прямой и плоскости BC ⟂ (SAK).',
          ['BC ∥ (SAK)','Прямая BC проходит через K, а K лежит в (SAK). Параллельность исключена.'],
          ['BC лежит в (SAK)','В одной плоскости две разные пересекающиеся прямые не могут быть перпендикулярны одной и той же прямой.']);
        ask('Как завершить доказательство для отрезка SK?',
          'SK лежит в (SAK) и пересекает BC в K','SK лежит в плоскости SAK. Поэтому BC ⟂ SK.',
          ['SK параллелен SA','Прямые SK и SA имеют общую точку S и разные концы в основании.'],
          ['SK равен AK','SAK — прямоугольный треугольник. Гипотенуза SK длиннее катета AK.']);
        plan='Рассмотрите плоскость SAK. Какие две пересекающиеся прямые позволяют доказать, что BC перпендикулярна всей плоскости?';
      }
    }
    if(kind==='line-plane'){
      title='Какой угол измеряем';
      plan='Найдите проекции концов диагонали AC₁. Укажите общую точку диагонали и её проекции, затем назовите угол.';
      ask(second?'Чем обосновать, что CC₁ перпендикулярна всему основанию?':'По какому направлению нужно проектировать C₁ на (ABCD)?',
        second?'CC₁ ⟂ BC и CC₁ ⟂ CD':'Вдоль CC₁','Боковые грани — прямоугольники. CC₁ ⟂ BC и CC₁ ⟂ CD, а BC и CD пересекаются. Значит, CC₁ ⟂ (ABCD).',
        second?['Достаточно CC₁ ⟂ BC','Перпендикулярности к одной прямой мало. Возьмите ещё одно ребро основания через C.']:['Вдоль C₁B','C₁B — диагональ боковой грани. Она наклонена к стороне BC.'],
        second?['CC₁ и AC₁ имеют общую точку','Пересечение двух отрезков ничего не говорит об угле с плоскостью.']:['Вдоль C₁D₁','Этот отрезок лежит в верхнем основании. По такому направлению до нижнего основания не дойти.']);
      ask('Что получится при проектировании всего отрезка AC₁ на основание?',
        'Диагональ AC','A уже лежит в основании, а C₁ проектируется в C. Поэтому проекция AC₁ — отрезок AC.',
        ['Ребро AB','У точки B над ней находится B₁. Проверьте второй конец исходного отрезка.'],
        ['Отрезок CC₁','CC₁ указывает направление проектирования. Его верхний конец лежит вне основания.']);
      ask(second?'В решении ученик выбрал ∠AC₁C. Как исправить его выбор?':'Какой угол образуют наклонная и её проекция?',
        '∠C₁AC','Угол прямой с плоскостью равен острому углу между прямой и её проекцией. Лучи AC₁ и AC выходят из A, поэтому нужен ∠C₁AC.',
        ['∠AC₁C','Это угол с перпендикуляром к основанию. Он дополняет угол с плоскостью до 90°.'],
        ['∠ACC₁','Этот угол равен 90°. В его сторонах нет наклонной AC₁.']);
    }
    if(kind==='distance'){
      title='Почему уравнение задаёт эту грань';
      plan='Объясните выбор трёх осей, запишите координаты вершин грани и проверьте её уравнение. Почему трёх подстановок достаточно?';
      const N=u*v*h;
      ask('Положим A в начало координат. Почему можно направить прямоугольные оси по AB, AC, AS?',
        'Рёбра попарно перпендикулярны','По условию AB, AC и AS попарно перпендикулярны. Направим по ним оси x, y, z в указанном порядке.',
        ['Любые три ребра из одной вершины образуют прямые углы','Три ребра тетраэдра могут образовывать косые углы. Укажите свойство, данное именно в этой задаче.'],
        ['Достаточно того, что AB ⟂ AC','Это даёт прямой угол лишь в основании. Проверьте также положение третьей оси относительно первых двух.']);
      const target=second?'C':'S';
      ask('Какие координаты у точки '+target+' в выбранной системе?',
        second?'(0, '+v+', 0)':'(0, 0, '+h+')',
        'Вершины на осях имеют координаты B('+u+', 0, 0), C(0, '+v+', 0), S(0, 0, '+h+').',
        [second?'('+v+', 0, 0)':'('+h+', 0, 0)','Первая координата отложена вдоль AB. Проверьте, на какой оси лежит '+target+'.'],
        ['('+u+', '+v+', '+h+')','Точка лежит на оси. Две координаты должны равняться нулю.']);
      ask('В каждой из трёх точек получили '+N+'. Почему теперь плоскость определена однозначно?',
        'B, C и S не лежат на одной прямой',
        'Подстановка даёт '+(v*h)+'·'+u+' = '+(u*h)+'·'+v+' = '+(u*v)+'·'+h+' = '+N+'. Через три неколлинеарные точки B, C, S проходит единственная плоскость. Это (BCS).',
        ['Достаточно проверить только B и C','Через прямую BC проходит бесконечно много плоскостей. Нужна ещё точка вне BC.'],
        ['Любые три различные точки задают плоскость однозначно','Три точки могут лежать на одной прямой. Объясните, почему это исключено для вершин грани.']);
    }
    if(kind==='section'){
      title='Две прямые для доказательства';
      plan='Проверьте, от какой вершины заданы отношения. В двух гранях найдите пары параллельных прямых и примените признак параллельности плоскостей.';
      ask('В треугольнике SAB известно SM/SA = SN/SB = '+m+'/'+n+'. Что отсюда следует?',
        'MN ∥ AB','На сторонах угла ASB от S отложены одинаковые доли. По двум пропорциональным сторонам и углу между ними треугольники SMN и SAB подобны. Соответствующие углы равны, значит MN ∥ AB.',
        ['MN ∥ SA','M — общая точка MN и SA. Вторая точка N лежит на другом ребре.'],
        ['MN = AB','Длина MN составляет только '+m+'/'+n+' длины AB. Равенство долей устанавливает подобие, а не равенство треугольников.']);
      ask(second?'Как получить ещё одну пару параллельных прямых, используя грань SBC?':'Какая вторая пара параллельных прямых лежит в грани SAC?',
        second?'NP ∥ BC':'MP ∥ AC',second?'В грани SBC равенство SN/SB = SP/SC даёт NP ∥ BC.':'В грани SAC равенство SM/SA = SP/SC даёт MP ∥ AC.',
        [second?'NP ∥ SC':'MP ∥ SC','P принадлежит SC. Значит, выбранные прямые пересекаются.'],
        [second?'MP ∥ BC':'NP ∥ AC',second?'M лежит на SA и не принадлежит грани SBC. В этой грани нужны N и P.':'N лежит на SB и не принадлежит грани SAC. Какие две точки лежат на SA и SC?']);
      ask('Почему можно заключить, что (MNP) ∥ (ABC)?',
        'Две пересекающиеся прямые одной плоскости соответственно параллельны двум пересекающимся прямым другой',
        (second?'MN и NP пересекаются в N, AB и BC — в B.':'MN и MP пересекаются в M, AB и AC — в A.')+' Точка M вне (ABC), поэтому плоскости различны. По признаку параллельности плоскостей (MNP) ∥ (ABC).',
        ['Достаточно одной пары MN ∥ AB','Поверните мысленно одну плоскость вокруг MN. Одна пара сохранит параллельность, но плоскости могут пересечься.'],
        ['Треугольники MNP и ABC имеют разные площади','В одной плоскости тоже можно построить треугольники разной площади. Сравните направления двух пар сторон.']);
    }
    if(kind==='coordinate-angle'){
      title='Как доказать скрещивание';
      plan='Проверьте, пересекаются ли прямые и параллельны ли они. Перенесите направление BC₁ к A и обоснуйте выбор острого угла.';
      if(!second){
        ask('В какой точке прямая BC₁ пересекает плоскость грани ABB₁A₁?',
          'В точке B','Точка B лежит в (ABB₁), а C₁ не лежит. Поэтому BC₁ пересекает эту плоскость только в B.',
          ['В точке B₁','B₁ лежит в грани, но не на диагонали BC₁. Уточните, из какой вершины проведена диагональ.'],
          ['В точке C₁','C₁ принадлежит противоположной грани DCC₁D₁.']);
        ask('Что это даёт для AB₁ и BC₁?',
          'AB₁ лежит в этой плоскости и не проходит через B, поэтому прямые скрещиваются',
          'AB₁ лежит в (ABB₁) и не проходит через B. По признаку скрещивающихся прямых AB₁ и BC₁ скрещиваются.',
          ['Они пересекаются в B','Отрезок AB₁ — диагональ прямоугольника. Вершина B не лежит на ней.'],
          ['Они параллельны, так как лежат в разных гранях','Если бы BC₁ была параллельна AB₁, она целиком лежала бы в плоскости через AB₁ и B.']);
      }else{
        ask('Введём оси из A вдоль AB, AD, AA₁. Параллельны ли направления ('+u+', 0, '+h+') и (0, '+v+', '+h+')?',
          'Нет, координаты непропорциональны','У направлений AB₁ и BC₁ разные нулевые координаты. Векторы неколлинеарны, прямые не параллельны.',
          ['Да, последние координаты равны','Для параллельности должны быть пропорциональны все компоненты векторов.'],
          ['Нет, поскольку их скалярное произведение равно нулю','Последние координаты положительны, а два остальных попарных произведения равны нулю. Проверьте сумму.']);
        ask('У точек AB₁ координата y = 0. Какая точка прямой BC₁ может лежать на AB₁ по одному этому условию?',
          'Только B, но B не лежит на AB₁','На BC₁ только у B координата y равна нулю. Точка B не лежит на AB₁, поэтому прямые не пересекаются. Вместе с непараллельностью это доказывает скрещивание.',
          ['Только C₁','У C₁ координата y равна '+v+'.'],
          ['Любая точка BC₁','На BC₁ координата y изменяется от 0 в B до '+v+' в C₁.']);
      }
      ask('Как перенести направление BC₁ в точку A и выбрать верный угол?',
        'BC₁ ∥ AD₁. Скалярное произведение векторов AB₁ и AD₁ положительно, поэтому ∠B₁AD₁ острый',
        'При переносе на вектор BA точка B переходит в A, а C₁ — в D₁. Поэтому BC₁ ∥ AD₁. Скалярное произведение векторов AB₁ и AD₁ равно AA₁² > 0. Значит, ∠B₁AD₁ острый и равен углу между прямыми.',
        ['BC₁ ∥ AC₁, поэтому нужен ∠B₁AC₁','Прямые BC₁ и AC₁ пересекаются в C₁. Выберите диагональ грани, противоположной BCC₁B₁.'],
        ['Можно взять любой из двух смежных углов при A','Два смежных угла могут иметь разные косинусы. Надо убедиться, что выбран именно острый угол.']);
    }
    if(kind==='dihedral'){
      title='Построим линейный угол';
      plan='Укажите общее ребро. Из одной точки этого ребра проведите по перпендикуляру в каждой грани и обоснуйте оба построения.';
      // Preserve the order and meaning of the existing three decisions.
      const why=[
        'Грани SAB и ABCD имеют две общие вершины A и B. Эти грани пересекаются по AB.',
        'SA = SB и M — середина AB. В равнобедренном треугольнике SAB медиана SM служит высотой, поэтому SM ⟂ AB.',
        'OA = OB, поэтому медиана OM в треугольнике OAB тоже является высотой. Лучи MS и MO в разных гранях перпендикулярны AB в одной точке M. Значит, ∠SMO — линейный угол.'
      ];
      const mistakes=['Вершина S лежит вне основания. Для общего ребра нужны две общие вершины граней.','MO лежит в основании. Сейчас нужен отрезок в боковой грани, соединяющий M с вершиной равнобедренного треугольника.','MC наклонён к AB. Используйте OA = OB и свойство медианы в треугольнике OAB.'];
      view.construction.forEach((q,i)=>questions.push({...q,why:why[i],errors:q.choices.map((_,j)=>j===q.answer?'':mistakes[i])}));
    }
    const proof={...task.proof,criteria:task.proof.criteria.slice()};
    if(kind==='projection'&&second){
      proof.prompt='Обоснуйте перпендикулярность SK и BC выбранным способом. Затем объясните, как получить AK и SK.';
      proof.criteria[0]='Названы две пересекающиеся прямые в (SAK), перпендикулярные BC, либо указана проекция SK на основание.';
      proof.criteria[1]='Доказано SK ⟂ BC по признаку перпендикулярности прямой и плоскости или по теореме о трёх перпендикулярах.';
    }
    return {...view,proof,construction:questions,constructionTitle:title,proofPlan:plan};
  }

  function spatialView(task){
    const {kind,u,v,h,k,m,n}=task.meta;
    if(kind==='dihedral')return proofFlow(task,{...dihedralViews.get(task.id),
      steps:task.steps.map((s,i)=>i!==2?s:{...s,
        prompt:'Чему равен тангенс угла SMO?',
        hint:'В треугольнике SOM найди катет напротив угла при M. На какой катет нужно разделить его длину?',
        explanation:'Для угла при M катет SO противолежащий, а OM прилежащий. Поэтому tg ∠SMO = '+s.explanation})});
    if(!['projection','section','distance','line-plane','coordinate-angle'].includes(kind))return null;
    const prism=kind==='line-plane'||kind==='coordinate-angle';
    const P={A:[0,0,0],B:[u,0,0],C:[prism?u:0,v,0]};
    const paths=[],focus=[],corners=[];
    const camera=prism?project:([x,y,z])=>[x-.5*y,z+.30*x+.35*y];
    const coordinates=()=>Object.fromEntries(Object.entries(P).map(([name,p])=>[name,camera(p)]));
    const labels=prism?{A:[-17,18],B:[4,20],C:[6,6],D:[-20,1],'A₁':[-26,-7],'B₁':[3,20],'C₁':[5,-5],'D₁':[-20,-6]}:
      {A:[-6,23],B:[6,4],C:[-23,4],S:[-6,-10],M:[5,7],N:[6,-3],P:[-20,-3],K:[3,21]};
    function square(a,o,b,hidden=false){
      const dir=id=>P[id].map((x,i)=>x-P[o][i]);
      const d=dir(a),e=dir(b),size=Math.min(.22*Math.min(Math.hypot(...d),Math.hypot(...e)),.067*Math.max(u,v,h));
      const step=L=>L.map(x=>x*size/Math.hypot(...L)),r=step(d),s=step(e);
      corners.push({angle:a+o+b,hidden,points:[r,r.map((x,i)=>x+s[i]),s].map(w=>camera(P[o].map((x,i)=>x+w[i])))});
    }
    if(prism){
      P.D=[0,v,0];
      for(const a of 'ABCD')P[a+'₁']=[P[a][0],P[a][1],h];
      paths.push(['A','B'],['B','C'],['C','D',true],['D','A',true],['A₁','B₁'],['B₁','C₁'],['C₁','D₁'],['D₁','A₁'],['A','A₁'],['B','B₁'],['C','C₁'],['D','D₁',true]);
      if(kind==='line-plane'){
        focus.push(['A','C',true],['A','C₁',true]);
        square('A','C','C₁',true);square('B','A','D',true);
      }else{
        focus.push(['A','B₁'],['B','C₁'],['A','D₁',true]);
        square('A','B','B₁');square('B','C','C₁');
      }
    }else{
      P.S=[0,0,h];
      // The only edge shared by the two rear faces ABC and BCS is BC.
      paths.push(['A','B'],['B','C',true],['C','A'],['S','A'],['S','B'],['S','C']);
      square('B','A','C',true);square('S','A','B');
      if(kind==='distance')square('S','A','C');
      if(kind==='projection'){
        P.K=k;focus.push(['A','K',true],['S','K',true]);
        square('A','K','B',true);
      }else if(kind==='section'){
        const t=m/n;P.M=[0,0,h*(1-t)];P.N=[u*t,0,h*(1-t)];P.P=[0,v*t,h*(1-t)];
        focus.push(['M','N'],['M','P'],['N','P',true]);
      }
    }
    const title=prism?'Прямоугольный параллелепипед. AB = '+u+', AD = '+v+', AA₁ = '+h:
      'Тетраэдр с тремя перпендикулярными рёбрами при A. AB = '+u+', AC = '+v+', AS = '+h;
    const draw=()=>diagram(title,coordinates(),paths,focus,[],[],{labels,corners,viewBox:'0 0 360 260'});
    const result={diagram:draw()};
    const givens=corners.filter(c=>c.angle!=='ACC₁');
    if(kind==='projection'){
      // Mark the requested perpendicular only after its justification.
      // The calculation now needs the angle between SA and AK.
      corners.splice(corners.findIndex(c=>c.angle==='SAB'),1);
      square('S','A','K',true);
      square('S','K','C',true);
      result.solutionFigures=[{diagram:draw(),caption:'AK — проекция SK. Из AK ⟂ BC следует SK ⟂ BC по теореме о трёх перпендикулярах.'}];
    }
    if(kind==='distance'){
      result.steps=task.steps.map((s,i)=>i===0?{...s,
        hint:'Выбери оси вдоль AB, AC и AS. Подставь B = ('+u+', 0, 0). Какой член уравнения не обращается в ноль?',
        explanation:'В точке B получаем '+v*h+' · '+u+'. В C и S остаются соответственно '+u*h+' · '+v+' и '+u*v+' · '+h+'. Все три произведения равны '+u*v*h+'. Три неколлинеарные точки определяют плоскость.'}:s);
    }
    // Highlight the needed part of the figure without signalling a right
    // angle that has yet to be proved. The coordinates never change.
    const picture=(caption,segments,shown=corners)=>({caption,diagram:diagram(
      title,coordinates(),paths,segments,[],[],{labels,corners:shown,viewBox:'0 0 360 260'})});
    const before={
      projection:[
        ['S над плоскостью ABC. K лежит на BC.',[['S','A'],['S','K',true]]],
        ['Рассмотрите концы отрезка SK.',[['S','A'],['S','K',true],['A','K',true]]],
        ['Угол AKB прямой по построению.',[['A','K',true],['S','K',true],['B','C',true]]]],
      'line-plane':[
        ['Вершина C₁ находится над основанием.',[['B','C'],['C','D',true],['C','C₁']]],
        ['Сравните диагонали AC и AC₁.',[['A','C',true],['A','C₁',true],['C','C₁']]],
        ['Укажите вершину угла в треугольнике ACC₁.',[['A','C',true],['A','C₁',true],['C','C₁']]]],
      distance:[
        ['Рёбра выходят из общей вершины A.',[['A','B'],['A','C'],['A','S']]],
        ['Оси x, y, z направлены из A к B, C и S соответственно.',[['A','B'],['A','C'],['A','S']]],
        ['Сверьте уравнение с каждой вершиной грани BCS.',[['B','C',true],['C','S'],['S','B']]]],
      section:[
        ['Сравните отрезки в грани SAB.',[['M','N'],['A','B']]],
        Number(task.id.split('-').pop())>=4?['Перейдите в грань SBC.',[['N','P',true],['B','C',true]]]:['Перейдите в грань SAC.',[['M','P'],['A','C']]],
        ['Сопоставьте стороны сечения и основания.',focus]],
      'coordinate-angle':[
        ['Сравните положение диагоналей двух граней.',[['A','B₁'],['B','C₁']]],
        ['Найдите на чертеже точки B и B₁.',[['A','B₁'],['B','C₁'],['B','B₁']]],
        ['Сравните направления на противоположных гранях.',focus]]
    };
    const figures=before[kind].map(([label,segments],i)=>picture(label,segments,
      kind==='line-plane'&&i>0?corners:givens));
    // Draw the two new perpendiculars only after the learner establishes them.
    const proofFigure=result.solutionFigures?.[0];
    const after={
      projection:[
        ['Сначала найдите гипотенузу BC в треугольнике ABC.',[['A','B'],['A','C'],['B','C',true]]],
        ['Треугольник ABC можно поставить на основание BC.',[['B','C',true],['A','K',true]]],
        ['Теперь используйте прямоугольный треугольник SAK.',[['S','A'],['A','K',true],['S','K',true]]]],
      'line-plane':[
        ['Нужна диагональ прямоугольника ABCD.',[['A','B'],['A','D',true],['A','C',true]]],
        ['AC₁ — гипотенуза в треугольнике ACC₁.',[['A','C',true],['C','C₁'],['A','C₁',true]]],
        ['Угол наклона находится при A.',[['A','C',true],['C','C₁'],['A','C₁',true]]]],
      distance:[
        ['Посмотрите, на какой оси лежит точка B.',[['A','B']]],
        ['Нормаль перпендикулярна грани BCS.',[['B','C',true],['C','S'],['S','B']]],
        ['Нужно найти расстояние от начала координат до этой грани.',[['B','C',true],['C','S'],['S','B']]]],
      section:[
        ['В основании — прямоугольный треугольник.',[['A','B'],['B','C',true],['A','C']]],
        ['SA — высота всего тетраэдра.',[['S','A'],['A','B'],['A','C']]],
        ['У малого и большого тетраэдров общая вершина S.',[['S','M'],['M','N'],['M','P'],['N','P',true]]]],
      'coordinate-angle':[
        ['Оба направляющих вектора отложены от A.',[['A','B₁'],['A','D₁',true]]],
        ['Выделите прямоугольник ABB₁A₁.',[['A','B'],['B','B₁'],['A','B₁']]],
        ['Теперь рассмотрите грань ADD₁A₁.',[['A','D',true],['D','D₁',true],['A','D₁',true]]]]
    };
    const calculation=after[kind].map(([label,segments])=>picture(label,segments));
    result.solutionFigures=[proofFigure||figures[2],calculation[1],calculation[2]];
    result.calculationFigures=calculation;
    result.angleQuestionFigure=calculation[1];
    return proofFlow(task,result,figures);
  }
  root.ProfileSpatialView=spatialView;


  add('p2-15-distance',15,'Расстояние от точки до плоскости','Составить уравнение плоскости по трём точкам и найти расстояние.',[
    'Выбирайте координатные оси по трём попарно перпендикулярным рёбрам. Плоскость через точки (u,0,0), (0,v,0), (0,0,h) имеет уравнение x/u+y/v+z/h=1.',
    'Расстояние от (x₀,y₀,z₀) до Ax+By+Cz+D=0 равно |Ax₀+By₀+Cz₀+D|/√(A²+B²+C²).',
    'Умножение всех коэффициентов на одно ненулевое число не меняет расстояние. Уравнение нужно проверить на всех трёх точках.'
  ],[[3,4,6],[4,6,12],[6,8,3],[2,3,6],[5,10,10],[6,9,18]].map(([u,v,h],i)=>{
    const A=v*h,B=u*h,C=u*v,N=u*v*h,Q=A*A+B*B+C*C,answer=N+'/sqrt('+Q+')';
    return make('p2-15-distance',i,`Рёбра AB, AC и AS тетраэдра SABC попарно перпендикулярны; AB=${u}, AC=${v}, AS=${h}. а) Введите координаты и докажите, что плоскость BCS имеет уравнение ${A}x+${B}y+${C}z=${N}. б) Найдите расстояние от A до (BCS).`,tetra(u,v,h,{},[['B','C'],['C','S'],['S','B']],[`AB=${u}; AC=${v}; AS=${h}`]),[
      step('Для точки B=(AB,0,0) чему равна левая часть уравнения плоскости?',N,`Подставьте координаты B = (${u}, 0, 0) в левую часть. Какое слагаемое останется?`,`${A}·${u}=${N}.`),
      step('Найдите квадрат длины нормали к плоскости. Возьмите её координатами коэффициенты при x, y, z.',Q,`Сложите квадраты коэффициентов при x, y и z. Это ${A}, ${B} и ${C}.`,`|n|²=${A}²+${B}²+${C}²=${Q}.`),
      step('Чему равен модуль свободного члена уравнения Ax+By+Cz−N=0?',N,'Перенесите число из правой части в левую. Найдите модуль слагаемого без x, y и z.',`Модуль значения левой части в A равен ${N}.`)
    ],[field('Расстояние от A до плоскости (можно N/sqrt(Q))',answer)],[`Направим оси x, y, z вдоль попарно перпендикулярных рёбер AB, AC, AS. Тогда A=(0,0,0), B=(${u},0,0), C=(0,${v},0), S=(0,0,${h}). В точках B, C, S левая часть равна соответственно ${A}·${u}, ${B}·${v} и ${C}·${h}. Все три значения равны ${N}. Эти вершины не лежат на одной прямой, значит, уравнение задаёт именно (BCS).`,`Нормаль n=(${A};${B};${C}), её длина √${Q}.`,`d(A,(BCS))=|0−${N}|/√${Q}=${answer}.`],{prompt:'Обоснуйте систему координат, проверьте уравнение по трём точкам и примените формулу расстояния.',criteria:['Оси ортогональны благодаря условию о рёбрах.','Подставлены B, C, S; отмечена их неколлинеарность.','В знаменателе стоит длина нормали, в числителе модуль.']},{kind:'distance',u,v,h});
  }));

  add('p2-15-section-volume',15,'Параллельное сечение и объём','Обосновать параллельность сечения, различить квадраты и кубы коэффициента подобия.',[
    'Если точки M,N,P делят SA,SB,SC в одинаковом отношении от вершины S, то MN∥AB и MP∥AC. Следовательно, (MNP)∥(ABC).',
    'При коэффициенте подобия t площади меняются в t² раз, объёмы — в t³ раз. Объём оставшейся части равен V·(1−t³).',
    'Доля SM/SA задаёт масштаб малой пирамиды с вершиной S. Не путайте его с AM/AS.'
  ],[[6,8,9,1,2],[9,12,8,2,3],[8,12,12,3,4],[12,15,9,1,3],[10,12,15,3,5],[15,18,10,2,5]].map(([u,v,h,m,n],i)=>{
    const t=m/n,S=u*v/2,V=u*v*h/6,area=f(u*v*m*m,2*n*n),volume=f(u*v*h*(n*n*n-m*m*m),6*n*n*n),extra={M:[0,0,h*(1-t)],N:[u*t,0,h*(1-t)],P:[0,v*t,h*(1-t)]};
    return make('p2-15-section-volume',i,`В тетраэдре SABC угол BAC прямой, SA ⟂ (ABC), AB=${u}, AC=${v}, SA=${h}. Точки M,N,P лежат соответственно на SA,SB,SC, причём SM/SA=SN/SB=SP/SC=${m}/${n}. а) Докажите, что (MNP) ∥ (ABC). б) Найдите площадь MNP и объём части между плоскостями MNP и ABC.`,tetra(u,v,h,extra,[['M','N'],['N','P'],['P','M']],[`От вершины S: t=${m}/${n}; высота SA=${h}`]),[
      step('Найдите площадь основания ABC.',S,'В основании прямой угол при A. Найдите половину произведения катетов AB и AC.',`S(ABC)=AB·AC/2=${S}.`),
      step('Найдите объём всей пирамиды SABC.',V,'Высота всей пирамиды равна SA. Умножьте площадь ABC на высоту и разделите на три.',`V=${S}·${h}/3=${V}.`),
      step('Чему равно отношение объёма SMNP к объёму SABC?',f(m*m*m,n*n*n),'Возведите в куб отношение SM к SA. Оба отрезка отсчитываются от вершины S.',`V(SMNP)/V(SABC)=(${m}/${n})³=${f(m*m*m,n*n*n)}.`)
    ],[field('Площадь сечения MNP',area),field('Объём оставшейся части',volume)],[`В треугольнике SAB из SM/SA = SN/SB следует MN ∥ AB. Аналогично из SM/SA = SP/SC получаем MP ∥ AC. Точка M вне (ABC). Две пересекающиеся в M прямые сечения соответственно параллельны двум пересекающимся в A прямым основания. По признаку параллельности плоскостей (MNP) ∥ (ABC).`,`Малый тетраэдр подобен большому с коэффициентом ${m}/${n}. S(MNP)=${S}·(${m}/${n})²=${area}.`,`V(SABC)=${V}, V(SMNP)=${V}·(${m}/${n})³; разность объёмов равна ${volume}.`],{prompt:'Докажите параллельность сечения и объясните, почему используются разные степени t.',criteria:['Применена обратная теорема Фалеса в двух гранях.','Указан признак параллельности двух плоскостей.','Площадь умножается на t², объём — на t³; найден объём именно оставшейся части.']},{kind:'section',u,v,h,m,n});
  }));

  add('p2-15-coordinate-angle',15,'Угол между скрещивающимися прямыми','Перенести направление в одну точку и применить скалярное произведение.',[
    'Угол между скрещивающимися прямыми измеряют, перенося их направления в одну точку. Из смежных углов выбирают меньший, при перпендикулярности берут 90°. Совпадения начальных точек векторов не требуется.',
    'Для направляющих векторов p и q угол от 0° до 90° задаётся формулой cos α=|p·q|/(|p|·|q|).',
    'В прямоугольном параллелепипеде BC₁∥AD₁. Поэтому угол между AB₁ и BC₁ можно вычислять как угол B₁AD₁.'
  ],[[3,4,2],[4,6,3],[5,12,4],[6,8,5],[2,7,3],[8,9,6]].map(([u,v,h],i)=>{
    const Q=(u*u+h*h)*(v*v+h*h),ans=h*h+'/sqrt('+Q+')';
    return make('p2-15-coordinate-angle',i,`В прямоугольном параллелепипеде ABCDA₁B₁C₁D₁ даны AB=${u}, AD=${v}, AA₁=${h}. а) Докажите, что AB₁ и BC₁ скрещиваются, и объясните, почему их угол равен ∠B₁AD₁. б) Найдите косинус этого угла.`,box(u,v,h,[['A','B₁'],['B','C₁'],['A','D₁']],[`AB=${u}; AD=${v}; AA₁=${h}`]),[
      step('Найдите скалярное произведение (AB;0;AA₁) и (0;AD;AA₁).',h*h,'Перемножьте соответствующие координаты. Какая пара даёт ненулевой вклад в сумму?',`p·q=${u}·0+0·${v}+${h}·${h}=${h*h}.`),
      step('Чему равен квадрат длины вектора AB₁?',u*u+h*h,'На грани ABB₁A₁ найдите квадрат диагонали AB₁ по длинам AB и AA₁.',`|AB₁|²=${u*u+h*h}.`),
      step('Чему равен квадрат длины вектора AD₁?',v*v+h*h,'Перейдите к грани ADD₁A₁. Сложите квадраты рёбер AD и AA₁.',`|AD₁|²=${v*v+h*h}.`)
    ],[field('Косинус угла (можно числитель/sqrt(знаменатель))',ans)],[`Положим A=(0,0,0), B=(${u},0,0), D=(0,${v},0), A₁=(0,0,${h}). Направления AB₁=(${u},0,${h}) и BC₁=(0,${v},${h}) не параллельны.`,`Если t(${u},0,${h})=(${u},s·${v},s·${h}), то из y следует s=0, из x — t=1, а из z получилось бы ${h}=0. Прямые не пересекаются, следовательно, скрещиваются.`,`Перенос на вектор BA совмещает BC₁ с AD₁. Скалярное произведение векторов AB₁ и AD₁ равно ${h}² > 0, поэтому ∠B₁AD₁ острый и равен искомому углу. cos α=${h*h}/√((${u*u+h*h})(${v*v+h*h}))=${ans}.`],{prompt:'Подтвердите скрещивание прямых и обоснуйте перенос направления, затем выполните вычисление.',criteria:['Показано, что прямые не параллельны и не пересекаются.','Указана параллельность BC₁ и AD₁.','Применена формула скалярного произведения с длинами обоих векторов.']},{kind:'coordinate-angle',u,v,h});
  }));

  add('p2-18-similarity',18,'Подобие и параллельная прямая','Выбрать соответствующие стороны и перейти от длин к площади.',[
    'Сначала определите, какие углы равны и почему. Запишите вершины треугольников в соответствующем порядке.',
    'Если DE ∥ BC, то ΔADE ∼ ΔABC и AD/AB = AE/AC = DE/BC. Для площадей этот коэффициент возводят в квадрат.',
    'Проверьте направление перехода. При переходе от ABC к ADE и основание, и высота становятся меньше.'
  ],[[3,5,6],[4,6,9],[5,7,8],[2,7,12],[7,5,10],[6,9,14]].map(([m,n,h],i)=>{
    const b=m+n,t=m/b,de=f(m*h,b),area=f(m*m*h,2*b),points={A:[0,0],B:[b,0],C:[b,h],D:[m,0],E:[m,t*h]};
    const draw=proved=>diagram('Треугольник ABC, D на AB, E на AC, DE параллельна BC. Прямой угол при B'+(proved?' и при D':''),
      points,[['A','B'],['B','C'],['C','A']],[['D','E']],[],[`AD=${m}; DB=${n}; BC=${h}`],
      {labels:{A:[-22,12],B:[6,15],C:[5,-6],D:[-8,23],E:[-19,-10]},plane:{right:proved?['ABC','ADE']:['ABC']}});
    const task=make('p2-18-similarity',i,`В прямоугольном треугольнике ABC угол B прямой. D лежит на AB, AD=${m}, DB=${n}. Прямая через D, параллельная BC, пересекает AC в E. BC=${h}. а) Докажите подобие ADE и ABC. б) Найдите DE и площадь ADE.`,draw(false),[
      step('Найдите AB.',b,'Как пройти от A до B через D? Сложите длины двух частей стороны.',`AB=AD+DB=${b}.`),
      step('Найдите коэффициент подобия ADE к ABC.',f(m,b),'Назовите сторону ABC, которая соответствует AD. Поставьте в числитель длину стороны малого треугольника.',`A ↔ A, D ↔ B, E ↔ C. Поэтому k=AD/AB=${f(m,b)}.`),
      step('Найдите площадь ABC.',b*h/2,'Катеты AB и BC задают прямоугольник. Какую часть его площади занимает ABC?',`S(ABC)=AB·BC/2=${b*h/2}.`)
    ],[field('Длина DE',de),field('Площадь ADE',area)],[
      '∠DAE=∠BAC, так как лучи AD и AB совпадают, как и лучи AE и AC. ∠ADE=∠ABC=90° как соответственные углы при DE ∥ BC. По двум углам ΔADE ∼ ΔABC.',
      `В порядке A ↔ A, D ↔ B, E ↔ C получаем DE/BC=AD/AB. Здесь AB=AD+DB=${b}, поэтому DE=${h}·(${m}/${b})=${de}.`,
      `Основание и высота уменьшились в одном отношении. S(ADE)=S(ABC)·(${m}/${b})²=${area}. Проверка по катетам даёт ту же площадь AD·DE/2.`
    ],{prompt:'Какие отметки можно поставить по условию? Добавьте на чертёж вывод из пункта а) и запишите его обоснование. Проверьте расчёт площади вторым способом.',criteria:[
      'На чертеже видны обе фигуры и точка, делящая сторону на части.',
      'Для каждой пары равных углов указана причина. Порядок вершин согласуется с пропорцией.',
      'Объяснено, как получена площадь. Её величина согласуется с размерами малого треугольника.'
    ]},{kind:'similarity',m,n,h});
    task.solutionFigures=[{diagram:draw(true),caption:'Теперь отмечен угол ADE. Если сдвинуть E по AC, сохранив D, останется ли ∠ADE прямым?'}];
    return task;
  }));

  add('p2-18-tangents',18,'Касательные, радиус и общая хорда','Выделить прямоугольный треугольник и обосновать перпендикулярность хорды касаний.',[
    'Радиус в точку касания перпендикулярен касательной. Поэтому PT²=OP²−R².',
    'Отрезки касательных из одной точки равны. Чтобы установить положение серединного перпендикуляра, достаточно найти две разные точки этой прямой.',
    'Площадь прямоугольного треугольника можно выразить через два катета или через гипотенузу и проведённую к ней высоту.'
  ],[[3,5],[5,13],[8,17],[7,25],[9,15],[12,20]].map(([r,d],i)=>{
    const t=Math.sqrt(d*d-r*r),x=r*r/d,y=r*t/d,tu=f(2*r*t,d),pts={O:[0,0],P:[d,0],T:[x,y],U:[x,-y],H:[x,0]};
    const draw=right=>diagram('Окружность с двумя касательными из P. H — пересечение OP и TU'+(right.length?'. Прямые углы '+right.join(', '):''),
      pts,[['P','T'],['P','U'],['O','T'],['O','U']],[['O','P'],['T','U']],[[0,0,r]],[`R=${r}; OP=${d}`],
      {labels:{O:[-23,7],P:[7,7],T:[5,-7],U:[4,23],H:[6,23]},plane:{right}});
    const task=make('p2-18-tangents',i,`Из внешней точки P к окружности с центром O проведены касательные PT и PU. Радиус равен ${r}, OP=${d}. а) Докажите, что OP ⟂ TU и делит TU пополам. б) Найдите PT и TU.`,draw([]),[
      step('Чему равен угол OTP в градусах?',90,'Радиус OT проведён в точку касания. Какой угол образует с ним касательная PT?','Радиус в точку касания перпендикулярен касательной, поэтому ∠OTP прямой.'),
      step('Найдите PT².',d*d-r*r,'В треугольнике OTP гипотенуза OP. Вычтите из её квадрата квадрат радиуса OT.',`PT²=OP²−OT²=${d*d-r*r}.`),
      step('Точка H — пересечение OP и TU. Найдите высоту TH к гипотенузе OP.',f(r*t,d),'После пункта а) объясните, почему TH — высота. Приравняйте два выражения удвоенной площади OTP через катеты и через гипотенузу.',`OT·PT=OP·TH, откуда TH=OT·PT/OP=${f(r*t,d)}.`)
    ],[field('Длина касательной PT',t),field('Длина хорды TU',tu)],[
      'OT=OU как радиусы, PT=PU как отрезки касательных из одной точки. Значит, и O, и P равноудалены от T и U. Каждая из этих точек лежит на серединном перпендикуляре к TU. Так как O≠P, прямая OP и есть этот перпендикуляр.',
      `Радиус OT, проведённый в точку касания, перпендикулярен касательной PT. В прямоугольном треугольнике OTP гипотенуза OP, поэтому PT=√(${d}²−${r}²)=${t}.`,
      `По пункту а) TH — высота треугольника OTP. Из равенства площадей OT·PT/2=OP·TH/2 следует TH=${f(r*t,d)}. Поскольку H — середина TU, получаем TU=2TH=${tu}.`
    ],{prompt:'Какое свойство хорды ещё предстоит доказать? Запишите доводы для обоих утверждений пункта а). Объясните переход от касательной к длине хорды.',criteria:[
      'Обозначены точки касания и пересечение двух прямых. Отмечены только обоснованные равенства.',
      'Доказаны и перпендикулярность, и деление хорды пополам.',
      'При вычислении каждой длины указано, из какого треугольника и какого свойства она получена.'
    ]},{kind:'tangents',r,d});
    task.solutionFigures=[
      {diagram:draw(['THP']),caption:'Одного равенства OT=OU недостаточно. Оно определяет положение O. Что позволяет провести серединный перпендикуляр именно через P?'},
      {diagram:draw(['THP','OTP']),caption:'Углы при H и T прямые по разным причинам. Для какого из них нужна теорема о касательной?'}
    ];
    return task;
  }));

  add('p2-18-cyclic',18,'Вписанный четырёхугольник и высота','Доказать существование окружности и вычислить диагональ трапеции.',[
    'Четырёхугольник можно вписать в окружность, если сумма противоположных углов равна 180°.',
    'В равнобедренной трапеции углы при основании равны. Из параллельности оснований следует, что сумма углов при боковой стороне равна 180°.',
    'Если опустить две высоты на большее основание, между ними получится прямоугольник.'
  ],[[14,6,3],[18,8,12],[16,10,4],[20,6,24],[22,12,12],[18,10,3]].map(([a,b,h],i)=>{
    const p=(a-b)/2,l=Math.hypot(p,h),q=(a+b)/2,answer=radical(q*q+h*h),pts={A:[0,0],B:[a,0],C:[p+b,h],D:[p,h],H:[p,0]};
    const draw=built=>diagram('Равнобедренная трапеция ABCD с диагональю AC. '+(built?'Высоты DH и CK перпендикулярны AB':'Высота DH перпендикулярна AB'),
      built?{...pts,K:[q,0]}:pts,[['A','B'],['B','C'],['C','D'],['D','A']],built?[['D','H'],['A','C'],['C','K',true]]:[['D','H'],['A','C']],[],[`AB=${a}; CD=${b}; AD=BC=${l}`],
      {labels:{A:[-22,9],B:[6,12],D:[-15,-8],C:[1,-8],H:[-8,23],K:[-7,23]},plane:{right:built?['DHA','CKA']:['DHA']}});
    const task=make('p2-18-cyclic',i,`Равнобедренная трапеция ABCD имеет основания AB=${a}, CD=${b} (AB ∥ CD) и боковые стороны AD=BC=${l}. H — основание высоты из D на AB. а) Докажите, что около трапеции можно описать окружность. б) Найдите диагональ AC.`,draw(false),[
      step('Найдите AH.',p,'Опустите высоту и из C. Вычтите CD из AB. Как распределить разность между крайними отрезками?',`AH=(AB−CD)/2=${p}.`),
      step('Найдите высоту DH.',h,'В треугольнике ADH вычтите квадрат AH из квадрата гипотенузы AD. Как найти DH по его квадрату?',`DH²=AD²−AH²=${h*h}, поэтому DH=${h}.`),
      step('Найдите длину проекции AC на AB.',q,'Опустите высоту из C на AB. Какую длину нужно прибавить к AH, чтобы дойти от A до основания этой высоты?',`AH+CD=${p}+${b}=${q}.`)
    ],[field('Диагональ AC',answer)],[
      'В равнобедренной трапеции ∠A=∠B. Так как AB ∥ CD, односторонние углы B и C в сумме дают 180°. Тогда ∠A+∠C=180°. По признаку вписанного четырёхугольника около ABCD можно описать окружность.',
      `Опустим перпендикуляр CK на AB. В прямоугольнике DHKC стороны HK и CD равны. Прямоугольные треугольники ADH и BCK равны по гипотенузе и катету, поэтому AH=KB=(AB−CD)/2=${p}. Высота CK=DH=√(${l}²−${p}²)=${h}.`,
      `Проекция диагонали на AB равна AK=AH+HK=${q}. По теореме Пифагора в треугольнике ACK получаем AC=√(${q}²+${h}²)=${answer}.`
    ],{prompt:'Какая пара углов позволит доказать существование окружности? Обозначьте на рисунке проекцию диагонали и объясните, как нашли её длину.',criteria:[
      'На рисунке различимы высота и проекция диагонали.',
      'Для выбранной пары углов обосновано равенство, необходимое для применения признака вписанного четырёхугольника.',
      'Длина каждого катета вычислена с объяснением. Диагональ длиннее каждого из них.'
    ]},{kind:'cyclic',a,b,h,l});
    task.solutionFigures=[null,{diagram:draw(true),caption:'Проверьте, где кончается проекция AC. Отрезок AH служит проекцией другой стороны. Какой именно?'}];
    return task;
  }));

  add('p2-18-bisector',18,'Биссектриса: отношение и длина','Доказать отношение частей стороны через площади, затем найти биссектрису.',[
    'Вычислите отношение площадей ABD и ACD сначала через общую высоту к BC, затем через две стороны и синус угла между ними.',
    'Если BC=a, CA=b, AB=c, то BD=ac/(b+c), DC=ab/(b+c).',
    'Теорема Стюарта для отрезка AD даёт b²·BD+c²·DC=a(AD²+BD·DC). Её можно получить из двух равенств по теореме косинусов для смежных углов при D.'
  ],[[15,14,13],[6,5,5],[10,8,6],[9,8,7],[13,13,10],[11,10,9]].map(([a,b,c],i)=>{
    const ax=(c*c-b*b+a*a)/(2*a),ay=Math.sqrt(c*c-ax*ax),bd=f(a*c,b+c),dc=f(a*b,b+c),num=b*c*((b+c)*(b+c)-a*a),ad=radical(num,b+c),pts={B:[0,0],C:[a,0],A:[ax,ay],D:[a*c/(b+c),0]};
    const drawing=diagram('Биссектриса AD в треугольнике ABC. Углы BAD и DAC равны',pts,[['A','B'],['B','C'],['C','A']],[['A','D']],[],[`BC=${a}; CA=${b}; AB=${c}`],
      {labels:{A:[-8,-8],B:[-21,10],C:[6,10],D:[-8,23]},plane:{bisector:['BAD','DAC']}});
    return make('p2-18-bisector',i,`В треугольнике ABC даны BC=${a}, CA=${b}, AB=${c}. AD — внутренняя биссектриса, D лежит на BC. а) Докажите BD/DC=AB/AC через площади. б) Найдите BD и AD.`,drawing,[
      step('Чему равно отношение BD/DC?',f(c,b),'В отношении площадей ABD и ACD сократите общую сторону AD и синусы равных углов при A. Какие длины остались?',`BD/DC=AB/AC=${f(c,b)}.`),
      step('Найдите DC.',dc,`На весь BC приходится ${c} + ${b} равных долей. На DC приходится ${b} долей. Найдите длину одной доли.`,`DC=BC·AC/(AB+AC)=${dc}.`),
      step('Найдите AD².',f(num,(b+c)*(b+c)),'Вычтите найденную длину DC из BC, чтобы получить BD. Подставьте длины в AD² = AB · AC − BD · DC.',`AD²=${b*c}−(${bd})·(${dc})=${f(num,(b+c)*(b+c))}.`)
    ],[field('Длина BD',bd),field('Длина биссектрисы AD',ad)],[
      'У треугольников ABD и ACD общая высота к BC. Поэтому S(ABD)/S(ACD)=BD/DC. Выражая те же площади через две стороны и синус угла между ними, получаем (AB·AD·sin∠BAD)/(AC·AD·sin∠DAC)=AB/AC, так как ∠BAD=∠DAC. Отсюда BD/DC=AB/AC.',
      `Из BD+DC=BC и найденного отношения следует BD=BC·AB/(AB+AC)=${bd}, DC=BC·AC/(AB+AC)=${dc}.`,
      'По теореме Стюарта AC²·BD+AB²·DC=BC·(AD²+BD·DC). Это равенство можно проверить по теореме косинусов. Умножьте выражение для AC² на BD, для AB² на DC и сложите. Косинусы смежных углов ADC и ADB противоположны, поэтому слагаемые с ними сократятся.',
      `Из пункта а) AC·BD=AB·DC. Тогда AC²·BD=AC·AB·DC и AB²·DC=AB·AC·BD. Слева получается AB·AC·BC. Делим на BC и находим AD²=AB·AC−BD·DC=${f(num,(b+c)*(b+c))}. Длина положительна, поэтому AD=${ad}.`
    ],{prompt:'Отметьте на чертеже то, что даёт биссектриса. Докажите пункт а) через площади и обоснуйте способ вычисления длины AD.',criteria:[
      'Одинаковые отметки на чертеже подтверждаются условием или доказательством.',
      'Каждое выражение для отношения площадей обосновано. Нет ссылки на само доказываемое равенство.',
      'Проверены сумма частей BC и переход от их длин к положительной длине AD.'
    ]},{kind:'bisector',a,b,c});
  }));

  add('p2-18-cevians',18,'Пересечение чевиан и отношения площадей','Найти отношение отрезков без измерения рисунка.',[
    'При общей высоте площади треугольников относятся как основания. Для этого основания должны лежать на одной прямой.',
    'Отрезок BE делит треугольник ABC на равновеликие треугольники, если E — середина AC. Проверьте, что изменится, если вместо B взять G на BE.',
    'Чтобы сравнить AG и GD, удобно найти площади треугольников с этими основаниями и общей вершиной B.'
  ],[[2,3,12,10],[3,2,15,8],[1,4,20,9],[4,3,14,12],[3,5,16,15],[5,2,21,10]].map(([m,n,b,h],i)=>{
    const t=(m+n)/(2*m+n),S=b*h/2,x=f(b*h*m,2*(2*m+n)),ratio=f(m+n,m);
    // Use an oblique triangle. The proof never assumes that AB is a height.
    const ax=-b/5,dx=b*m/(m+n),pts={A:[ax,h],B:[0,0],C:[b,0],D:[dx,0],E:[(ax+b)/2,h/2],G:[ax+t*(dx-ax),h*(1-t)]};
    const draw=built=>diagram('AD и BE пересекаются в G, E — середина AC'+(built?'. Проведён отрезок CG':''),pts,
      built?[['A','B'],['B','C'],['C','A'],['C','G',true]]:[['A','B'],['B','C'],['C','A']],[['A','D'],['B','E']],[],[`S(ABC)=${S}; BD:DC=${m}:${n}`],
      {labels:{A:[-14,-8],B:[-15,22],C:[6,10],D:[-8,23],E:[4,-8],G:m>n?[-9,34]:3*m<n?[-5,-18]:[-31,6]},plane:{equal:['AE','EC']}});
    const task=make('p2-18-cevians',i,`В треугольнике ABC площадь равна ${S}. E — середина AC. Точка D лежит на BC, BD:DC=${m}:${n}. Отрезки AD и BE пересекаются в G. а) Докажите S(ABG)=S(CBG). б) Найдите отношение AG/GD и площадь ABG.`,draw(false),[
      step('Найдите S(ABD)/S(ABC).',f(m,m+n),'У ABD и ABC общая высота из A. Сравните BD со всей стороной BC.',`S(ABD)/S(ABC)=BD/BC=${f(m,m+n)}.`),
      step('Если S(CBG)=x, чему равно S(BGD)/x?',f(m,m+n),'У треугольников BGD и CBG общая высота из G к BC. Сравните основания BD и BC.',`S(BGD)/S(CBG)=BD/BC=${f(m,m+n)}.`),
      step('Чему равно S(ABG)/S(ABC)?',f(m,2*m+n),'Обозначьте S(ABG) = S(CBG) = x. Запишите равенство x + S(BGD) = S(ABD), используя обе найденные доли.',`x+x·${f(m,m+n)}=S(ABC)·${f(m,m+n)}, поэтому x/S(ABC)=${f(m,2*m+n)}.`)
    ],[field('Отношение AG/GD',ratio),field('Площадь ABG',x)],[
      'Проведём CG. Так как AE=EC, треугольники ABE и CBE с общей высотой из B имеют равные площади. По той же причине S(AGE)=S(CGE), теперь высота проведена из G. Вычтем из каждой большой площади соответствующую малую. Останется S(ABG)=S(CBG).',
      `Пусть обе площади равны x. Сравним основания BD и BC. При общей высоте из G получаем S(BGD)=x·${f(m,m+n)}, а при общей высоте из A получаем S(ABD)=${S}·${f(m,m+n)}. Тогда x(1+${f(m,m+n)})=${S}·${f(m,m+n)}, откуда x=${x}.`,
      `У треугольников ABG и BGD общая высота из B к прямой AD. Поэтому AG/GD=S(ABG)/S(BGD)=${ratio}. Проверьте направление отношения. Площадь BGD меньше площади CBG, следовательно, AG длиннее GD.`
    ],{prompt:'Какие треугольники сравниваете на каждом шаге? Отметьте их основания. Почему вывод о площадях сохранится при изменении формы ABC?',criteria:[
      'Указано, какой отрезок делится пополам по условию.',
      'Равенство площадей доказано без догадок о положении G. Для каждого сравнения названо общее основание или общая высота.',
      'Выведены и отношение отрезков, и площадь. Проверено, какой отрезок длиннее.'
    ]},{kind:'cevians',m,n,b,h});
    task.solutionFigures=[{diagram:draw(true),caption:'Ученик решил, что G — середина BE, поскольку BE — медиана. Почему это не следует из условия? Найдите на рисунке отрезок, середина которого задана.'}];
    return task;
  }));

  add('p2-18-altitude',18,'Вспомогательная высота и геометрическое среднее','Доказать метрические соотношения в прямоугольном треугольнике.',[
    'Высота AH к гипотенузе BC делит прямоугольный треугольник ABC на два треугольника, подобных исходному и друг другу.',
    'Прежде чем записать отношения длин, расположите вершины так, чтобы прямые углы стояли на одном месте. Затем сопоставьте острые углы.',
    'Площадь можно считать как BC·AH/2. Проверьте, какой отрезок гипотенузы является проекцией нужного катета.'
  ],[[4,9],[9,16],[3,12],[8,18],[5,20],[12,27]].map(([p,q],i)=>{
    const h=Math.sqrt(p*q),bc=p+q,ab=radical(p*bc),area=bc*h/2,pts={B:[0,0],C:[bc,0],H:[p,0],A:[p,h]};
    const drawing=diagram('Прямоугольный треугольник ABC с прямым углом A. Высота AH перпендикулярна гипотенузе BC',pts,[['A','B'],['B','C'],['C','A']],[['A','H']],[],[`BH=${p}; HC=${q}; ∠A=90°`],
      {labels:{A:[-8,-8],B:[-21,10],C:[6,10],H:[-8,23]},plane:{right:['BAC','AHC']}});
    return make('p2-18-altitude',i,`В прямоугольном треугольнике ABC (∠A=90°) проведена высота AH к гипотенузе BC. BH=${p}, HC=${q}. а) Докажите AH²=BH·HC и AB²=BH·BC. б) Найдите AB и площадь ABC.`,drawing,[
      step('Найдите BC.',bc,'Точка H лежит на гипотенузе между B и C. Сложите длины BH и HC.',`BC=BH+HC=${bc}.`),
      step('Найдите AH.',h,'По пункту а) квадрат высоты равен произведению BH и HC. Извлеките положительный корень.',`AH=√(${p}·${q})=${h}.`),
      step('Найдите AB².',p*bc,'Найдите проекцию катета AB на гипотенузу BC. Умножьте длину проекции на длину всей гипотенузы.',`AB²=BH·BC=${p*bc}.`)
    ],[field('Длина катета AB',ab),field('Площадь ABC',area)],[
      '∠AHB=∠CHA=90°. В треугольнике ABH угол ABH дополняет ∠BAH до 90°. В прямом угле BAC ту же роль играет ∠CAH. Значит, ∠ABH=∠CAH, и по двум углам ΔABH ∼ ΔCAH. Отсюда BH/AH=AH/HC, то есть AH²=BH·HC.',
      'Теперь сравним малый треугольник с исходным. ∠AHB=∠CAB=90°, угол B общий. Значит, ΔABH ∼ ΔCBA. Получаем BH/AB=AB/BC, откуда AB²=BH·BC.',
      `BC=BH+HC=${bc}. Из пункта а) AH=√(${p}·${q})=${h}, AB=√(${p}·${bc})=${ab}. Высота AH проведена к BC, поэтому S(ABC)=BC·AH/2=${area}.`
    ],{prompt:'Покажите на чертеже прямые углы. Для каждой формулы запишите порядок вершин двух треугольников и обоснуйте соответствие острых углов.',criteria:[
      'Прямые углы отмечены по условию и построению высоты.',
      'В обеих парах треугольников названо и объяснено равенство острых углов.',
      'Порядок сторон в пропорциях согласован с порядком вершин. Для вычисления площади выбрано основание к найденной высоте.'
    ]},{kind:'altitude',p,q});
  }));
  root.ProfilePartTwoLessons=(root.ProfilePartTwoLessons||[]).concat(lessons);
  if(typeof module!=='undefined'&&module.exports)module.exports=lessons;
})(typeof globalThis!=='undefined'?globalThis:this);
