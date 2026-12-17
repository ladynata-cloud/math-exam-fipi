/* Мерзляк, 11 класс, базовый уровень. У каждого упражнения своя
   конфигурация. Исходный вид и все шаги используют одни координаты. */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, PI} = Math;
  const add = (a,b) => a.map((x,i) => x + b[i]);
  const scale = (a,k) => a.map(x => x*k);
  const mix = (a,b,t=.5) => add(scale(a,1-t),scale(b,t));
  const names = path => Array.isArray(path) ? path : path.match(/_?[a-zA-Z][0-9]*/g) || [];
  const paths = text => Array.isArray(text) ? text : text ? text.split(' ').map(names) : [];
  const loop = line => line.map((a,i) => [a,line[(i+1) % line.length]]);
  const polar = (r,t,z=0) => [r*cos(t),r*sin(t),z];

  function view(label, lines='', area='', angles='', focus='') {
    return {label, segments:paths(lines), polygon:names(area),
      rightAngles:paths(angles), points:names(focus)};
  }
  function figure(title, points, draws, stages) {
    // Rotate the entire coordinate frame, including auxiliary points and
    // sphere centres. This fixes the initial line of sight without shearing
    // lengths or changing any angle while the user turns the figure.
    const turn = draws.turn || 0;
    const orient = ([x,y,z]) => [x*cos(turn)-y*sin(turn),x*sin(turn)+y*cos(turn),z];
    const spheres=(draws.spheres || []).map(s=>({...s,center:orient(s.center)}));
    if (turn) points=Object.fromEntries(Object.entries(points).map(([k,p])=>[k,orient(p)]));
    const faces = paths(draws.faces || '');
    const edges = new Map();
    for (const line of [...faces.flatMap(loop), ...paths(draws.edges || '')])
      edges.set([...line].sort().join('/'),line);
    const views = Object.fromEntries(stages.map((v,i) => [i || 'neutral',v]));
    return {title, points, views, faces, edges:[...edges.values()], labels:draws.labels || {},
      labelNames:names(draws.base || ''), rightAngles:paths(draws.right || ''),
      planar:!!draws.planar, arrows:paths(draws.arrows || ''), smooth:!!draws.smooth, note:draws.note || '',
      spheres};
  }
  function ring(points,id,r,center,axis=2,count=48) {
    return Array.from({length:count},(_,i) => {
      const key = '_'+id+i, [x,y] = polar(r,2*PI*i/count);
      points[key] = add(center,axis===2 ? [x,y,0] : axis===1 ? [x,0,y] : [0,x,y]);
      return key;
    });
  }
  // A ring vertex lies on the real circumference. Smooth sides carry
  // silhouette edges only, as selected by the shared orthographic viewer.
  function revolution(points, r, h, top, sections=[]) {
    const base=ring(points,'b',r,[0,0,0],2,32);
    const lid=top ? ring(points,'t',top,[0,0,h],2,32) : null;
    // Put exact chord endpoints in both meshes rather than rounding
    // their directions to the nearest standard angular sample.
    sections.forEach(([a,b])=>{
      const [x,y] = points[a];
      const i=Math.round((Math.atan2(y,x)+2*PI)*base.length/(2*PI))%base.length;
      base[i]=a;
      lid[i]=b;
    });
    const walls=loop(base).map(([a,b],i) => lid ?
      [a,b,lid[(i+1)%lid.length],lid[i]] : [a,b,'S']);
    return {smooth:true,faces:[base,...walls,...(lid ? [lid] : [])]};
  }
  // An inscribed right triangle. O lies halfway along its hypotenuse.
  function baseTriangle() {
    return {A:[-5,0,0], B:[5,0,0], C:[-1.4,4.8,0], O:[0,0,0]};
  }
  const prism = 'ABC A1B1C1 ABB1A1 ACC1A1 BCC1B1';
  const box = 'ABCD A1B1C1D1 ABB1A1 BCC1B1 CDD1C1 DAA1D1';
  const rect = 'DAB ABC BCD CDA';
  function lift(points,base,h) {
    for (const key of names(base)) points[key+'1'] = add(points[key],[0,0,h]);
  }
  function sphereGuides(points,center,r) {
    const edges=[2,1].flatMap(axis=>loop(ring(points,'g'+axis+'r',r,center,axis)));
    return {edges,spheres:[{center,radius:r,surfaceEdges:edges}],
      note:'Две большие окружности показывают поверхность сферы. Поверни рисунок, чтобы увидеть их с разных сторон.'};
  }

  const scenes = {
    '13.11'() {
      const r=2*sqrt(3);
      const p={O:[0,0,0],H:[0,-2,0],A:[r,-2,0],B:[-r,-2,0],
        _L:[-4.8,-2,0],_R:[4.8,-2,0],_d:[-.52,-1.6,0],_d1:[r-.91,-1.24,0],_d2:[r/2,-3.52,0]};
      const circle=ring(p,'c',4,p.O,2,96);
      const arc=Array.from({length:9},(_,i)=>{
        const key='_m'+i;
        p[key]=add(p.A,polar(.83,PI-PI*i/48));
        return key;
      });
      const rays=[...paths('OA OH HA'),...loop(arc).slice(0,-1)];
      return figure('Сфера и секущая плоскость. Разрез через центр сферы и радиус сечения',p,{
        planar:true, edges:[...loop(circle),...paths('_L_R OA OH')],base:'O_d',
        labels:{_d:'2',_d1:'30°',_d2:'2√3'},
        note:'В разрезе через центр сферы и данный радиус видна окружность. Секущая плоскость изображена прямой. Длины указаны в сантиметрах.'
      },[
        view('От центра сферы до плоскости 2 см. Наклонный отрезок — радиус сферы.','','','OHA'),
        view('H — центр кругового сечения. Отрезок HA лежит в секущей плоскости.','OH HA','','OHA'),
        view('Наклон OA измеряет угол при A. Напротив этого угла лежит OH.',rays,'OHA','OHA','_d1'),
        view('Из двух катетов отметь HA. Он прилежит к углу 30°.',rays,'OHA','OHA','_d1_d2'),
        view('При вращении HA вокруг OH точка A опишет искомую окружность. AB — её диаметр.','AB OH OA HA','','OHA','_d2')
      ]);
    },
    '7.9'() {
      const p={O:[0,0,0],K:[0,0,5],M:[12,0,0],B:[-12,0,0],
        _d:[-1.9,0,2.05],_d1:[-6,0,0],_d2:[6,0,0]};
      return figure('От верхнего центра цилиндра до точки нижней окружности',p,{
        ...revolution(p,12,5,12),edges:'KO BM',base:'_d',
        labels:{_d:'5',_d1:'24',_d2:'12'}
      },[
        view('У цилиндра высота 5 см. Диаметр нижнего основания равен 24 см.','BM','','KOM','_d1'),
        view('K и O — центры оснований, M лежит на нижней окружности.','KO KM OM','','KOM'),
        view('Ось KO перпендикулярна радиусу OM. Искомый отрезок KM — гипотенуза.','KO OM','KOM','KOM'),
        view('Сравни KM с катетами KO и OM длиной 5 и 12 см.','KM','KOM','KOM','_d2')
      ]);
    },
    '9.1'() {
      const r=sqrt(20), p={O:[0,0,0],S:[0,0,4],A:[r,0,0],_d:[-1.08,0,1.5],_d1:[r/2,0,2]};
      return figure('Высота, образующая и радиус основания конуса',p,{
        ...revolution(p,r,4,0),edges:'SO SA',base:'_d_d1',labels:{_d:'4',_d1:'6'}
      },[
        view('Высота конуса равна 4 см, а образующая — 6 см.'),
        view('Радиус OA соединяет основание высоты с концом образующей.','SO OA SA','','SOA'),
        view('В треугольнике SOA отрезок SA лежит против прямого угла.','SA SO','SOA','SOA'),
        view('Искомый радиус — катет OA прямоугольного треугольника.','OA','SOA','SOA')
      ]);
    },
    '10.5'() {
      const p={A:[-8,0,0],B:[8,0,0],C:[3,0,12],D:[-3,0,12],
        O:[0,0,0],K:[0,0,12],H:[3,0,0],_d:[5.5,0,6],_d1:[-4,0,0],
        _d2:[-1.5,0,12],_d3:[5.5,0,0],_d4:[3,0,6]};
      return figure('Осевое сечение усечённого конуса',p,{
        ...revolution(p,8,12,3),edges:'OK AO DK BC',base:'_d',
        labels:{_d:'13',_d1:'8',_d2:'3',_d3:'5',_d4:'12'},right:'AOK DKO'
      },[
        view('Верхний и нижний радиусы относятся к разным основаниям. Через их центры проходит ось.','AO DK BC','','','_d1_d2'),
        view('AB и DC — диаметры. Боковые стороны трапеции равны образующим.','AD BC','ABCD'),
        view('Из C опусти перпендикуляр CH на AB. Проекция BC — отрезок HB.','CH HB','ABCD','CHB','_d3'),
        view('По образующей BC и её проекции HB найди высоту CH.','CH','BCH','CHB','_d3_d4'),
        view('Отрезок CH соединяет основания трапеции под прямым углом. Умножь её на полусумму диаметров.','CH','ABCD','CHB','_d4')
      ]);
    },
    '14.6'() {
      const p={...baseTriangle(),K:[0,0,12],_d:[-3.2,2.4,0],
        _d1:[1.8,2.4,0],_d2:[2.5,0,6],_d3:[0,0,6]};
      lift(p,'ABCO',24);
      return figure('Шар, описанный около прямой треугольной призмы',p,{
        ...sphereGuides(p,p.K,13),turn:.48,faces:prism,base:'ABC_d_d1',
        labels:{_d:'6',_d1:'8',_d2:'13',_d3:'h/2'},right:'ACB'
      },[
        view('Все шесть вершин призмы лежат на сфере. В основании отмечен прямой угол.'),
        view('O — середина гипотенузы AB. Сравни её расстояния до вершин основания.','AO OB OC','ABC'),
        view('Центр шара K лежит на середине отрезка между центрами оснований.','OO1 OB','','KOB','K_d3'),
        view('Радиус KB — гипотенуза. KO равен половине высоты, а OB — радиусу окружности, описанной около основания.','KB','KOB','KOB','_d2_d3'),
        view('Сравни удвоенный отрезок KO с любым боковым ребром, например BB₁.','OO1 KO BB1 OB','','KOB','_d3')
      ]);
    },
    '16.16'() {
      const p={A:[-6,0,0],B:[6,0,0],S:[0,8,0],O:[0,0,0],K:[0,3,0],
        T:[2.4,4.8,0],_d:[4.25,3.86,0],_d1:[-3,0,0],_d2:[-1.1,4.4,0]};
      const circle=ring(p,'c',3,p.K,2,80);
      return figure('Осевое сечение конуса с вписанным шаром',p,{
        planar:true,edges:[...loop(circle),...paths('SA AB BS AO')],base:'SABO_d_d1',
        labels:{_d:'10',_d1:'6',_d2:'8'},
        note:'Плоскость проходит через ось конуса и центр шара. В ней видна окружность, касающаяся трёх сторон треугольника.'
      },[
        view('Образующая SB равна 10 см. Отрезок AO — радиус основания.'),
        view('SO делит основание на два радиуса. В треугольнике SOB известны гипотенуза SB и катет OB.','SO OB','SOB','SOB'),
        view('Для площади используй AB и SO. Для полупериметра нужны AB и обе образующие.','SO','SAB','SOB','_d2'),
        view('Радиусы KO и KT проведены к точкам касания. Они служат высотами треугольников с общей вершиной K.','KO KT KA KB KS','SAB','KOB KTB')
      ]);
    },
    '1.13'() {
      const p={A:[3,-2,6],C:[-1,2,-4],M:[1,0,1],
        X:[-1,-2,6],Y:[-1,2,6]};
      // Choose a second diagonal, perpendicular to AC and of the same length.
      p.B=add(p.M,[sqrt(16.5),sqrt(16.5),0]);
      p.D=add(p.M,[-sqrt(16.5),-sqrt(16.5),0]);
      return figure('Квадрат с заданной диагональю AC',p,{
        faces:'ABCD',edges:'AC',base:'ABCD',right:rect,
        note:'Показано одно из положений квадрата. Его можно поворачивать вокруг AC без изменения площади.'
      },[
        view('Покажи диагональ, для которой известны координаты обоих концов.'),
        view('Путь A → X → Y → C идёт вдоль трёх координатных осей.','AX XY YC','','AXY XYC'),
        view('Сравни прямой отрезок AC с тремя взаимно перпендикулярными перемещениями.','AX XY YC AC','','AXY XYC'),
        view('В треугольнике ABC равны катеты AB и BC.','AB BC','ABC')
      ]);
    },
    '2.19'() {
      const p={A:[-8,4,-4],B:[5,-6,1],X:[5,4,-4],Y:[5,-6,-4],
        _d:[-1.5,4,-4],_d1:[5,-1,-4],_d2:[5,-6,-1.5]};
      return figure('Перенос точки A в B',p,{
        arrows:'AB',base:'AB',labels:{_d:'+13',_d1:'−10',_d2:'+5'},
        note:'Ломаная показывает последовательные изменения вдоль Ox, Oy и Oz.'
      },[
        view('Стрелка идёт от исходной точки к её образу.'),
        view('В X меняется только первая координата точки A.','AX','','','_d'),
        view('Вдоль Oy идём от X к Y, затем вдоль Oz от Y к B.','AX XY YB','','AXY XYB','_d_d1_d2'),
        view('Одна стрелка AB заменяет три последовательных перемещения.','AX XY YB','','AXY XYB')
      ]);
    },
    '3.5'() {
      const p={O:[0,0,0],A:[3,-6,4],B:[1,-2,-1],
        X:[1,0,0],Y:[1,-2,0]};
      return figure('Сумма двух векторов',p,{
        turn:1.23,arrows:'OA AB',base:'OAB',
        note:'Первая стрелка OA задаёт a, вторая AB задаёт b. Конец первой служит началом второй.'
      },[
        view('Проследи перемещение из O в A и затем из A в B.'),
        view('Направление суммы идёт от O сразу к B.','OB'),
        view('От O до B сдвиг равен 1 по Ox, −2 по Oy и −1 по Oz.','OX XY YB OB','','OXY XYB'),
        view('Модуль суммы — длина отрезка OB.','OB')
      ]);
    },
    '4.10'() {
      const p={O:[0,0,0],A:[-3,9,5],B:[9,-27,-15],
        M:[3,-9,-5],N:[6,-18,-10]};
      return figure('Гомотетия с центром O',p,{
        turn:-.7,edges:'AB',base:'AOB',
        note:'A, O и B лежат на одной прямой. Сравнивай расстояния и направления от центра O.'
      },[
        view('Точка O разделяет исходную точку и её образ.'),
        view('Сопоставь лучи OA и OB.','OA OB'),
        view('Разделим OB на отрезки, равные OA.','OA OM MN NB'),
        view('Проверь, что один и тот же множитель переводит каждую координату A в соответствующую координату B.','OB')
      ]);
    },
    '5.14'() {
      const p={O:[0,0,0],A:[1,-1,1],B:[1,2,1],P:[1,-1,0],Q:[1,2,0]};
      return figure('Два перпендикулярных вектора',p,{
        arrows:'OA OB',base:'OAB',right:'AOB',
        note:'Показано положение векторов OA и OB, при котором выполнено условие о прямом угле.'
      },[
        view('У векторов общее начало O. Какие координаты зависят от x?'),
        view('AP и BQ — одинаковые сдвиги на единицу по оси Oz.','AP BQ OP OQ','','APO BQO'),
        view('Для отмеченного прямого угла скалярное произведение равно нулю.','','OAB'),
        view('Проверь найденную первую координату у обеих стрелок.','','OAB'),
        view('При x = 1 получились OA = (1, −1, 1) и OB = (1, 2, 1).','','OAB')
      ]);
    },
    '6.6'() {
      const A=[3,-1,2],B=[2,0,-3],C=[4,-1,-5];
      const H=mix(B,C,-7/9), u=[1,0,1], v=[1,4,-1];
      const corner=(i,j)=>add(add(H,scale(u,i)),scale(v,j));
      const p={A,B,C,H,X:corner(1,.6),_P:corner(-1.6,-.8),_Q:corner(4,-.8),
        _R:corner(4,.95),_T:corner(-1.6,.95)};
      return figure('Плоскость через A с нормалью вдоль BC',p,{
        turn:.44,faces:'_P_Q_R_T',edges:'HC HA',base:'AHBC',right:'AHB',
        note:'Конечный фрагмент плоскости содержит A и точку H пересечения с прямой BC.'
      },[
        view('Продолжение BC встречает плоскость в точке H.'),
        view('От B к C координаты меняются на 2, −1 и −2.','BC'),
        view('Если X лежит в плоскости, AX лежит в этой же плоскости.','AX BC'),
        view('Направление AX перпендикулярно направлению BC.','AX BC','AHX'),
        view('Вместо произвольной точки X подставь известную точку A.','HA BC')
      ]);
    },
    '8.5'() {
      // Successive arcs are 78°, 36°, 36°, 210°.
      const p={O:[0,0,0],O1:[0,0,4]};
      [-75,3,39,75].forEach((a,i)=>p['ABCD'[i]]=polar(4,a*PI/180+1.99));
      lift(p,'ABCD',4);
      const lower=loop(ring(p,'b',4,p.O)),upper=loop(ring(p,'t',4,p.O1));
      return figure('Можно ли поместить призму в цилиндр?',p,{
        faces:box,base:'ABCD',labels:{A:'A 36°',B:'B 123°',C:'C 144°',D:'D 57°'},
        note:'Форма основания выбрана по четырём заданным углам. Длины сторон не заданы.'
      },[
        view('Сначала исследуй нижнее основание.'),
        view('Все внутренние углы четырёхугольника меньше 180°.','','ABCD'),
        view('Сравни углы при A и C. На одной окружности лежат все четыре вершины.',lower,'ABCD','','O'),
        view('Вторая окружность получена переносом первой вдоль боковых рёбер.',[...lower,...upper,['O','O1'],['O','A']],'','AOO1')
      ]);
    },
    '11.4'() {
      const p={...baseTriangle(),S:[0,0,12],_d:[-3.2,2.4,0],
        _d1:[1.8,2.4,0],_d2:[0,0,6]};
      const base=loop(ring(p,'b',5,p.O));
      return figure('Конус, описанный около треугольной пирамиды',p,{
        faces:'ABC ABS BCS CAS',edges:'SO',base:'SABCO_d_d1_d2',
        right:'ACB SOA',labels:{_d:'6',_d1:'8',_d2:'12'}
      },[
        view('Высота SO опущена в середину гипотенузы AB.'),
        view('Гипотенуза AB соединяет концы катетов длиной 6 см и 8 см.','AB','ABC'),
        view('Из O до всех трёх вершин основания по 5 см.',[...base,...paths('OA OB OC')]),
        view('Боковое ребро SB лежит на поверхности конуса и служит его образующей.','SB','SOB'),
        view('Для площади боковой поверхности конуса нужны радиус OB и образующая SB.',[...base,...paths('OB SB')])
      ]);
    },
    '12.16'() {
      const p={C:[-3,6,5],D:[1,-4,-5],O:[-1,1,0],X:[1,1,0],Y:[1,-4,0]};
      const guides=sphereGuides(p,p.O,sqrt(54));
      return figure('Сфера с известными концами диаметра',p,{
        ...guides,turn:1.1,edges:[...guides.edges,['C','D']],base:'CD'
      },[
        view('Диаметр соединяет точки C и D.'),
        view('Центр O делит диаметр CD пополам.','CO OD'),
        view('Ломаная OXYD показывает изменения трёх координат от O до D.','OD OX XY YD','','OXY XYD'),
        view('Любая точка этой сферы удалена от O на длину радиуса OD.','OD')
      ]);
    },
    '15.6'() {
      const a=9+3*sqrt(3),b=9-3*sqrt(3);
      const p={A:[0,0,0],B:[a,0,0],C:[b,6,0],D:[0,6,0],
        O:[3,3,0],H:[b,0,0],M:[3,0,0],N:[3,6,0],K:[0,3,0],
        T:[4.5,3+1.5*sqrt(3),0],_d:[9,3,0],_d1:[a-3,.94,0],_d2:[0,3,0]};
      const ringEdges=loop(ring(p,'b',3,p.O,2,72));
      const arc=Array.from({length:13},(_,i)=>{
        const key='_m'+i;
        p[key]=add(p.B,polar(2,PI-PI*i/72));
        return key;
      });
      return figure('Проекция вписанного шара на основание призмы',p,{
        planar:true,edges:[...ringEdges,...loop(names('ABCD')),...loop(arc).slice(0,-1)],
        right:'DAB CDA',base:'ABCD_d_d1',labels:{_d:'12',_d1:'30°',_d2:'6'},
        note:'Вид вдоль боковых рёбер. Окружность в основании — контур проекции шара. Длины указаны в сантиметрах.'
      },[
        view('Найди боковую сторону BC длиной 12 см. Как из C провести высоту трапеции?'),
        view('Из C опустим CH на AB. Отрезки CH и AD равны.','CH AD','BCH','CHB'),
        view('Диаметр MN равен расстоянию между основаниями трапеции.','MN AD','','OMH OND','O_d2'),
        view('Из одной вершины к окружности проведены две равные касательные. Сравни, например, BM и BT.','OM ON OK OT BM BT','','OMH OND OKA OTB'),
        view('Сложи четыре стороны трапеции. Это периметр основания прямой призмы.','AB BC CD DA','','','_d2')
      ]);
    },
    '17.23'() {
      const p={A:[0,0,0],B:[7,0,0],C:[7,4,0],D:[0,4,0],
        _d:[3.5,0,0],_d1:[0,2,0],_d2:[0,0,2.5]};
      lift(p,'ABCD',5);
      return figure('Три грани с общей вершиной A',p,{
        turn:-1.8,faces:box,base:'ABDA1',right:'BAD BAA1 DAA1',labels:{_d:'a',_d1:'b',_d2:'c'},
        note:'Пропорции параллелепипеда выбраны для наглядности. Рассуждение подходит для любых положительных длин рёбер.'
      },[
        view('У точки A встречаются основание и две соседние боковые грани.'),
        view('Обозначим AB, AD и AA₁ через a, b и c. В основании перемножаются a и b.','AB AD AA1','ABCD','','_d_d1_d2'),
        view('Ребро AA₁ входит в две площади боковых граней. Сосчитай, где встречаются AB и AD.','AB AD AA1','ADD1A1','','_d_d1_d2'),
        view('Объём равен произведению длин трёх выделенных рёбер.','AB AD AA1','','','_d_d1_d2')
      ]);
    },
    '18.11'() {
      const p={O:[0,0,0],K:[0,0,6],_d:[0,-6,0],_d1:[8,0,0],_d2:[2,0,6],_d3:[0,0,3]};
      for (const [id,w,h,z] of [['',8,6,0],['1',2,1.5,6],['2',4,3,4]]) {
        p['A'+id]=[-w,-h,z]; p['B'+id]=[w,-h,z];
        p['C'+id]=[w,h,z]; p['D'+id]=[-w,h,z];
      }
      return figure('Усечённая пирамида с прямоугольными основаниями',p,{
        turn:-2.06,faces:box,base:'_d_d1_d2_d3',edges:'OK OA',right:'KOA DAB D1A1B1',
        labels:{_d:'16',_d1:'12',_d2:'3',_d3:'6'},
        note:'Показана возможная форма усечённой пирамиды с заданными основаниями и высотой. Все длины в сантиметрах.'
      },[
        view('Сравни меньшие стороны прямоугольников в двух основаниях.'),
        view('Сторона BC соответствует B₁C₁, а AB соответствует A₁B₁.','BC B1C1 AB A1B1'),
        view('Размеры оснований составляют 16 × 12 см и 4 × 3 см.','A1B1 B1C1 C1D1 D1A1','ABCD'),
        view('У промежуточного сечения 8 × 6 см площадь равна 48 см². Его стороны вдвое меньше сторон нижнего основания.','','A2B2C2D2'),
        view('В формуле объёма обе площади и их среднее геометрическое умножают на треть высоты.','OK','A1B1C1D1')
      ]);
    },
    '19.50'() {
      // A central section compares radii only. Volumes use the cubes of radii.
      const p={A:[-10,5,0],B:[-1,5,0],C:[10,5,0],K:[0,-6.5,0]};
      const circles=[];
      for (const [i,key] of [...'ABCK'].entries()) {
        const r=i+3;
        p['_X'+i]=add(p[key],[r,0,0]);
        p['_d'+i]=add(p[key],[r/2,0,0]);
        circles.push(ring(p,key.toLowerCase(),r,p[key],2,64));
      }
      return figure('Радиусы металлических шаров до и после переплавки',p,{
        planar:true,edges:[...circles.slice(0,3).flatMap(loop),...paths('A_X0 B_X1 C_X2')],
        base:'_d0_d1_d2',labels:{_d0:'3',_d1:'4',_d2:'5',_d3:'6'},
        note:'Показаны разрезы через центры. Металл заполняет весь шар. Длины указаны в сантиметрах.'
      },[
        view('На рисунке видны три радиуса. Какие величины сохраняются при переплавке?'),
        view('Складываем объёмы трёх исходных шаров.','A_X0 B_X1 C_X2'),
        view('Наибольший из трёх шаров даёт в сумму куб радиуса 5 см.','C_X2'),
        view('Снизу показан центральный разрез получившегося шара. Его радиус больше каждого из трёх прежних.','K_X3',circles[3],'','_d3')
      ]);
    },
    '20.16'() {
      const p={A:[-1,-1.5,-3],B:[1,-1.5,-3],C:[1,1.5,-3],D:[-1,1.5,-3],
        O:[0,0,0],_d:[0,-1.5,-3],_d1:[1,0,-3],_d2:[-1,-1.5,0]};
      lift(p,'ABCD',6);
      return figure('Сфера через восемь вершин параллелепипеда',p,{
        ...sphereGuides(p,p.O,3.5),turn:.28,faces:box,base:'_d_d1_d2',right:'ABC BAA1',
        labels:{_d:'2',_d1:'3',_d2:'6'}
      },[
        view('Сравни основание со сторонами 2 и 3 см и боковое ребро длиной 6 см.'),
        view('Диагональ AC лежит в нижнем основании.','AC','ABC'),
        view('В треугольнике ACC₁ к квадрату AC добавим квадрат CC₁.','AC1','ACC1','ACC1'),
        view('Середина каждой пространственной диагонали совпадает с O, центром сферы.','AC1 A1C BD1 B1D','','','O'),
        view('Для площади сферы достаточно найти диаметр AC₁.','AO OC1')
      ]);
    },
    '21.33'() {
      const h=8*sqrt(3);
      const p={A:[-4,3,0],B:[4,3,0],H:[0,3,0],O:[0,0,0],
        _d:[0,3,h/2],_d1:[0,1.5,0],_d2:[-2,3,0]};
      lift(p,'ABHO',h);
      const arc=Array.from({length:13},(_,i)=>{
        const key='_m'+i, a=PI*i/36;
        p[key]=add(p.A,[2*cos(a),0,2*sin(a)]);
        return key;
      });
      const angle=[...paths('AB AB1'),...loop(arc).slice(0,-1)];
      return figure('Цилиндр и сечение, параллельное оси',p,{
        ...revolution(p,5,h,5,[['A','A1'],['B','B1']]),edges:'AA1 BB1 AB A1B1 AB1 OO1',right:'ABB1',
        labels:{_d:'16',_d1:'3',_d2:'4'}
      },[
        view('Плоскость сечения параллельна оси цилиндра. Длина диагонали 16 см.','','ABB1A1','','_d'),
        view('Диагональ AB₁ и её проекция AB образуют угол 60°. Сторона AB — хорда.',angle,'ABB1','','_d'),
        view('OH перпендикулярен хорде AB и прямой HH₁. Это расстояние от оси до сечения.','OH HH1 AB','ABB1A1','OHA OHH1','_d1'),
        view('H делит хорду AB пополам. Длина AH вдвое меньше длины AB.','AH OH','','OHA','_d1_d2'),
        view('Теперь радиус OA — гипотенуза в треугольнике OHA.','OA','OHA','OHA','_d1_d2')
      ]);
    },
    '22.1'() {
      const p={A:[0,0,0],B:[28,0,0],C:[0,21,0],_d:[-3.3,10.5,0],_d1:[14,0,0],_d2:[14,10.5,0]};
      return figure('Периметр через разность и сумму двух сторон',p,{
        planar:true,edges:'AB BC CA',base:'ABC_d_d1_d2',right:'BAC',
        labels:{_d:'21',_d1:'b',_d2:'c'},note:'Стороны измерены в сантиметрах. По условию c − b = 7.'
      },[
        view('Установи, какая сторона лежит против прямого угла.'),
        view('Гипотенуза BC и катет AB входят в разность квадратов.','BC AB'),
        view('Найди общую длину выделенных сторон, используя их разность.','AB BC'),
        view('К сумме b + c добавь оставшийся катет AC.','AC','ABC')
      ]);
    }
  };
  function scene(source) {
    return Object.prototype.hasOwnProperty.call(scenes,source) ? scenes[source]() : null;
  }
  root.Merz11BaseScenes=scene;
  if (typeof module!=='undefined') module.exports=scene;
})(typeof window!=='undefined' ? window : globalThis);
