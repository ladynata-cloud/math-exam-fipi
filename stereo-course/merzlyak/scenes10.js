/* Мерзляк, углублённый курс 10 класса. Геометрия каждого шага
   строится из одной конфигурации. Номер вида равен номеру шага. */
(function (root) {
  'use strict';

  const {sqrt, sin, cos} = Math;
  const mix = (a, b, t = .5) => a.map((x, i) => x + t * (b[i] - x));
  const names = s => s.match(/_?[A-ZΑ-Ωα-ω][0-9]*/g) || [];
  const groups = s => s ? s.split(' ').map(names) : [];
  const rect = 'DAB ABC BCD CDA';
  const edgeList = faces => {
    const edges = new Map();
    for (const f of faces) f.forEach((a, i) => {
      const b = f[(i + 1) % f.length];
      edges.set([a, b].sort().join('-'), [a, b]);
    });
    return [...edges.values()];
  };

  // The last two arguments specify newly established perpendiculars and
  // labelled points that are not endpoints of the highlighted strokes.
  function view(label, lines = '', area = '', angles = '', focus = '') {
    return {label, segments: groups(lines), polygon: names(area),
      rightAngles: groups(angles), points: names(focus)};
  }

  function figure(title, points, faces, lines, labels, angles, stages, yaw = -.62, note = '') {
    // Orient the entire figure about its vertical axis for the initial camera.
    const a = yaw + .62;
    const oriented = Object.fromEntries(Object.entries(points).map(([k, [x,y,z]]) =>
      [k, [x*cos(a) - y*sin(a), x*sin(a) + y*cos(a), z]]));
    const facets = groups(faces);
    const views = Object.fromEntries(stages.map((v, i) => [i ? String(i) : 'neutral', v]));
    return {title, points: oriented, faces: facets, edges: [...edgeList(facets), ...groups(lines)],
      labelNames: names(labels), rightAngles: groups(angles), views, note};
  }

  const tetra = 'ABC DAB DBC DCA';
  const prism = 'ABCD A1B1C1D1 ABB1A1 BCC1B1 CDD1C1 DAA1D1';
  const corners = 'ABCDA1B1C1D1';
  function squares(a, b, h) {
    const pts = {};
    for (const [i, s, z] of [['', a/2, 0], ['1', b/2, h]]) {
      pts['A'+i] = [-s,s,z]; pts['B'+i] = [s,s,z];
      pts['C'+i] = [s,-s,z]; pts['D'+i] = [-s,-s,z];
    }
    return pts;
  }

  const builders = {
    '3.22'() {
      const p = {A: [-3,1,0], B: [3,1,0], C: [0,-3.3,0], D: [.5,.35,5]};
      // X is on AD beyond A. Intersect XM with BD, then XN with AC.
      const m = .42, n = .3, t = .48;
      p.M = mix(p.A,p.B,m);
      p.X = mix(p.A,p.D,-t);
      p.K = mix(p.B,p.D,(1-m)*t/(m+t));
      p.N = mix(p.C,p.D,n);
      p.P = mix(p.A,p.C,(1-n)*t/(t+n));
      return figure('Сечение тетраэдра через три точки', p, tetra, '', 'ABCDMKN', '', [
        view('M, K и N отмечены на рёбрах AB, BD и CD.', '', '', '', 'MKN'),
        view('Два отрезка сечения в гранях ABD и BCD.', 'MK KN'),
        view('Продолжения MK и DA встречаются в X за пределами грани.', 'MK KN MX AX'),
        view('Прямая XN пересекает ребро AC в точке P.', 'MK KN MX AX XP PN'),
        view('Контур MKNP замкнут. Каждые две соседние вершины лежат в одной грани.', 'NP PM', 'MKNP')
      ], -1.07, 'Точки M, K и N для этой модели выбраны внутри рёбер. При изменении их положения построение может отличаться.');
    },

    '10.9'() {
      const p = {A:[0,4,0], B:[4,0,0], C:[0,-4,0], D:[-4,0,0], O:[0,0,0], M:[0,0,2]};
      return figure('Расстояние от точки над центром квадрата до вершины', p, 'ABCD', 'OM OA MD', 'ABCDOM', rect + ' MOA', [
        view('Дана сторона квадрата 4√2 см. OM = 2 см, OM перпендикулярен плоскости квадрата.', 'OM'),
        view('Диагональ BD проходит через центр квадрата O.', 'BD', 'BCD'),
        view('OD — половина диагонали. Угол MOD прямой.', 'OD OM', '', 'MOD'),
        view('В треугольнике MOD отрезок MD лежит напротив прямого угла.', 'MD', 'MOD', 'MOD')
      ], -.46);
    },

    '13.33'() {
      const p = {...squares(2,2,2), O:[0,0,0], O1:[0,0,2]};
      return figure('Угол между прямой C₁D и плоскостью ACC₁', p, prism, 'AC DC1', corners, rect, [
        view('Прямая C₁D и диагональная плоскость ACC₁.', 'DC1', 'ACC1A1'),
        view('Диагонали основания встречаются в O под прямым углом.', 'AC BD', '', 'DOC'),
        view('DO перпендикулярен двум пересекающимся прямым AC и OO₁ в выделенной плоскости.', 'DO OO1', 'ACC1A1', 'DOC DOO1'),
        view('C₁O — проекция C₁D. Прямой угол треугольника находится в O.', 'C1O DC1', 'DC1O', 'DOC DOC1'),
        view('Лучи C₁D и C₁O образуют искомый угол. Против него лежит DO.', 'C1D C1O', 'DC1O', 'DOC DOC1')
      ], -2.16);
    },

    '14.17'() {
      const r = 1/sqrt(3);
      const p = {A:[-.5,r/2,0], B:[.5,r/2,0], C:[0,-r,0], D:[0,0,sqrt(2/3)]};
      p.M = mix(p.C,p.D);
      return figure('Угол между гранями правильного тетраэдра', p, tetra, '', 'ABCDM', '', [
        view('У граней ACD и BCD общее ребро CD. Точка M — его середина.', 'CD', '', '', 'M'),
        view('Обе медианы к ребру CD перпендикулярны ему.', 'AM BM', '', 'AMC BMD'),
        view('В прямоугольном треугольнике AMC гипотенуза AC равна ребру тетраэдра.', 'AM BM', 'AMC', 'AMC BMD'),
        view('В треугольнике AMB напротив угла при M лежит ребро AB.', 'AB', 'AMB', 'AMC BMD'),
        view('Острый угол между лучами MA и MB задаёт угол между гранями.', 'MA MB', 'AMB', 'AMC BMD')
      ], 1.17);
    },

    '19.5'() {
      const p = {...squares(8,8,9), M:[4,4,4*sqrt(2)]};
      return figure('Наклонное сечение правильной четырёхугольной призмы', p, prism, 'AC', corners+'M', rect + ' MBA', [
        view('Диагональ AC и точка M на ребре BB₁ задают секущую плоскость. Угол её наклона равен 45°.', 'AC', '', '', 'M'),
        view('Отрезки AM и MC проходят по соседним боковым граням.', 'AM MC', 'AMC'),
        view('M проектируется в B, а точки A и C остаются на месте. Выделена проекция ABC.', 'AM MC MB', 'ABC', 'MBC'),
        view('Сравни площадь треугольника AMC с площадью его проекции ABC.', 'AB BC BM', 'AMC', 'MBC')
      ], -.89, 'Высота призмы выбрана для наглядности. Высоту точки M задают сторона квадрата и угол наклона сечения.');
    },

    '21.11'() {
      const r = 3*sqrt(3);
      const p = {A:[-4.5,r/2,0], B:[4.5,r/2,0], C:[0,-r,0], S:[0,0,sqrt(117)], O:[0,0,0]};
      p.K = mix(p.A,p.B);
      p.M = mix(p.A,p.C,1/3); p.N = mix(p.B,p.C,1/3);
      p.P = mix(p.A,p.S,1/3); p.Q = mix(p.B,p.S,1/3);
      return figure('Сечение правильной треугольной пирамиды через основание высоты', p, 'ABC SAB SBC SCA', 'SO OC', 'ABCSO', 'SOC', [
        view('Через O нужно провести плоскость, параллельную рёбрам AB и SC.', 'AB SC'),
        view('Через O параллельно AB проходит отрезок MN в основании.', 'AB MN', '', 'SOM'),
        view('MP и NQ параллельны SC. Отрезок PQ замыкает сечение.', 'MP NQ PQ', 'MNQP', 'SOM'),
        view('Сравни треугольники CMN и CAB по медиане CK.', 'CK AB MN', 'CMN', 'SOM CKA COM'),
        view('Отрезок MP параллелен SC. В грани SAC видны подобные треугольники AMP и ACS.', 'SC MP NQ MN PQ', 'AMP', 'SOM'),
        view('Противоположные стороны параллелограмма MNQP попарно равны.', 'MN MP', 'MNQP', 'SOM')
      ], -2.82);
    },

    '4.26'() {
      const p = {A:[-3,1,0], B:[3,1,0], C:[1,-3,0], D:[-.5,.5,5]};
      p.M = mix(p.C,p.D);
      p.G = mix(p.M,p.A,1/3);
      p.H = mix(p.M,p.B,1/3);
      return figure('Расстояние между центрами тяжести двух граней', p, tetra, '', 'ABCD', '', [
        view('Известна длина ребра AB. Найди на модели грани ADC и BDC.', 'AB'),
        view('Медианы AM и BM проведены к общему ребру. На них отмечены центры тяжести G и H.', 'AM BM', '', '', 'GH'),
        view('Сравни доли отрезков MG и MH на сторонах треугольника MAB.', 'MG MH', 'MAB'),
        view('В подобном треугольнике MGH стороне AB соответствует отрезок GH.', 'AB GH AM BM', 'MGH')
      ], .73);
    },

    '5.13'() {
      const p = {A:[-9,0,0],B:[2,0,12],C:[9,0,0],
        _E:[-6,-3,7],_F:[7,-3,7],_G:[7,3,7],_H:[-6,3,7],α:[-5,2,7]};
      p.A1 = mix(p.B,p.A,5/12);
      p.C1 = mix(p.B,p.C,5/12);
      return figure('Плоскость, параллельная стороне треугольника', p, 'ABC _E_F_G_H', '', 'ABCA1C1α', '', [
        view('Плоскость α пересекает стороны AB и BC в точках A₁ и C₁.', '', '', '', 'A1C1'),
        view('Отрезок A₁C₁ лежит в обеих плоскостях и параллелен AC.', 'A1C1 AC'),
        view('Отсчитай от B пять частей из двенадцати на стороне BA.', 'BA1 BA', 'BA1C1'),
        view('Сравни соответствующие стороны A₁C₁ и AC двух подобных треугольников.', 'AC A1C1', 'BA1C1')
      ], .4);
    },

    '6.4'() {
      const p = {A:[-3,1,0],B:[3,1,0],C:[.5,-4,0],D:[-1,0,6]};
      p.E = mix(p.D,p.A,.57); p.F = mix(p.D,p.B,.57); p.K = mix(p.D,p.C,.57);
      return figure('Параллельные плоскости в тетраэдре', p, tetra, '', 'ABCDEFK', '', [
        view('Точки E, F и K делят соответствующие рёбра в одной пропорции от D.', '', '', '', 'EFK'),
        view('Первая пара параллельных отрезков лежит в грани DAB.', 'EF AB', 'DAB'),
        view('Вторая пара параллельных отрезков лежит в грани DAC.', 'EK AC EF', 'DAC'),
        view('Сопоставь пересекающиеся прямые EF и EK с прямыми AB и AC.', 'AB AC', 'EFK')
      ], 3.08, 'В модели выбрано одно общее отношение. Доказательство подходит для любого отношения от 0 до 1 без концов.');
    },

    '7.6'() {
      const p = {A:[-1,0,0], B:[-1,0,1], C:[1,0,0], T:[-1,1,0], α:[1.27,.77,0],
        _E:[-1.6,1,0], _F:[1.6,1,0], _G:[1.6,-1,0], _H:[-1.6,-1,0]};
      return figure('Как меняется длина при параллельном проектировании', p, '_E_F_G_H', '', 'α', '', [
        view('Плоскость α служит плоскостью проекции. Направление ещё можно выбрать.'),
        view('AB перпендикулярен плоскости. Для отметки прямого угла проведён луч AT в ней.', 'AB AT', '', 'BAT'),
        view('Направление проектирования задаёт BC. На плоскости от A до C две единицы.', 'AB BC AC', '', 'BAC'),
        view('Отрезок AB и его образ AC имеют общий конец A.', 'AB AC', 'ABC', 'BAC')
      ], -.43);
    },

    '8.2'() {
      // The affine image is deliberately oblique. The original right angle
      // must not be marked as a right angle on its affine image.
      const p = {A1:[-3,-1.5,0], B1:[.6,2,0], C1:[3,-1.5,0]};
      p.M1 = mix(p.A1,p.B1); p.N1 = mix(p.A1,p.C1);
      const s = figure('Построение на параллельной проекции', p, 'A1B1C1', '', 'A1B1C1', '', [
        view('Дано изображение треугольника. Гипотенузе исходного треугольника соответствует A₁B₁.'),
        view('Сторона B₁C₁ задаёт направление, параллельное образу искомого отрезка.', 'B1C1'),
        view('У отрезков A₁B₁ и A₁C₁ нужно найти середины.', 'A1B1 A1C1'),
        view('Прямая M₁N₁ параллельна B₁C₁. Прямой угол исходной фигуры при проектировании может измениться.', 'M1N1 B1C1')
      ], -.62, 'На изображении сохраняются середины сторон и параллельность. Углы могут меняться.');
      s.planar = true;
      return s;
    },

    '9.13'() {
      const p = squares(2,2,2*sqrt(3));
      p.O = mix(p.B,p.C1);
      return figure('Угол между диагоналями противоположных граней', p, prism, 'AD1 B1C', corners, rect + ' B1BC BCC1', [
        view('На противоположных гранях выделены AD₁ и B₁C.', 'AD1 B1C'),
        view('После переноса AD₁ в параллельную грань получаем BC₁.', 'AD1 BC1 B1C'),
        view('Диагонали прямоугольника делятся пополам в O.', 'BC1 B1C', 'BCC1B1', 'CC1B1 C1B1B', 'O'),
        view('Отрезки OB и OC образуют меньший угол между диагоналями.', 'BC1 B1C', 'BOC')
      ], 2.48);
    },

    '12.15'() {
      const p = {A:[8,0,0], B:[0,6,0], C:[-8,0,0], D:[0,-6,0],
        M:[0,0,2], H:[0,0,0], T:[2.88,3.84,0]};
      p.E = mix(p.A,p.B); p.F = mix(p.B,p.C);
      p.K = mix(p.C,p.D); p.L = mix(p.D,p.A);
      return figure('Расстояние от точки до плоскости ромба', p, 'ABCD', 'MT', 'ABCDMT', 'MTA', [
        view('Для примера отмечено расстояние до прямой AB. Точка T — основание перпендикуляра MT.'),
        view('H — проекция M. Отрезок HT лежит в плоскости ромба и перпендикулярен AB.', 'HT MH', 'MHT', 'HTA MHT'),
        view('Соедини середины противоположных сторон. Две средние линии пересекутся в H.', 'EK FL MH', '', '', 'H'),
        view('Диагонали делятся пополам под прямым углом. HA и HB — катеты.', 'AC BD', 'AHB', 'AHB'),
        view('Из центра H опущен перпендикуляр HT на сторону AB. Это половина высоты ромба.', 'HT', 'AHB', 'HTA AHB'),
        view('В треугольнике MHT гипотенуза MT равна 5,2 см. Для расчёта нужен катет MH.', 'MH', 'MHT', 'HTA MHT')
      ], 1.77);
    },

    '15.17'() {
      const p = {A:[0,3,0], B:[0,0,3*sqrt(3)], H:[0,0,0], L:[-3,0,0], K:[3,0,0],
        α:[2.6,3.3,0], β:[2.5,0,5.6], E:[-3,4,0], _F:[3,4,0], G:[-3,0,6], _J:[3,0,6]};
      return figure('Наклон отрезка к двум перпендикулярным плоскостям', p, 'LK_FE LK_JG', 'AB', 'ABαβLKEG', 'ELG', [
        view('Отрезок AB соединяет точки двух перпендикулярных плоскостей. LK лежит на общей прямой l. Прямой угол ELG показывает взаимное положение плоскостей.', 'AB'),
        view('В этой конфигурации перпендикуляры к l имеют общее основание H. Один направлен по нормали к α, другой — по нормали к β.', 'AH BH', '', 'AHK BHL AHB'),
        view('Для наклона к α сравни AB с его проекцией AH. Против угла при A лежит BH.', 'AB AH', 'AHB', 'AHK BHL AHB'),
        view('Для наклона к β сравни AB с проекцией BH. Против угла при B лежит AH.', 'AB BH', 'AHB', 'AHK BHL AHB')
      ], .76);
    },

    '16.10'() {
      // The diagonals of this rhombus are 12 and 6. Tilt it by 30° about AB.
      const a = sqrt(45), x = 27/a, y = 36/a;
      const p = {A:[0,0,0],B:[a,0,0], D:[x,y*sqrt(3)/2,y/2], C:[a+x,y*sqrt(3)/2,y/2],
        H:[x,0,0], D1:[x,y*sqrt(3)/2,0], C1:[a+x,y*sqrt(3)/2,0],
        _E:[-1,-1,0], _F:[12,-1,0], _G:[12,6,0], _J:[-1,6,0], α:[.2,5,0]};
      p.O = mix(p.A,p.C);
      return figure('Площадь ортогональной проекции ромба', p, 'ABCD _E_F_G_J', '', 'ABCDα', '', [
        view('Плоскость α проходит через сторону AB. Угол наклона плоскости ромба равен 30°.'),
        view('Диагонали ромба взаимно перпендикулярны.', 'AC BD', '', 'AOB', 'O'),
        view('Высота DH проектируется в D₁H. Угол между этими отрезками при H равен 30°.', 'HD HD1 DD1', 'HDD1', 'DHA D1HA DD1H'),
        view('В проекции сторона AB сохраняется. Высота стала равна HD₁.', 'HD HD1 DD1 CC1', 'ABC1D1', 'DHA D1HA DD1H CC1B')
      ], -2.10);
    },

    '17.1'() {
      const p = {O:[0,0,0], A:[3,0,0],B:[0,3,0],C:[0,0,3],
        _D:[3,3,0],_E:[3,0,3],_F:[0,3,3]};
      return figure('Три линейных угла трёхгранного угла', p, 'OA_DB OA_EC OB_FC', '', 'OABC', 'AOB AOC BOC', [
        view('Три заданных плоских угла при вершине O прямые.'),
        view('Лучи OA и OB перпендикулярны ребру OC в одной точке O.', 'OA OB OC'),
        view('Для ребра OC линейный угол образуют лучи OA и OB.', 'OA OB', 'AOB'),
        view('При ребре OA сравни OB и OC. При ребре OB сравни OA и OC.', 'OB OC OA')
      ], .86);
    },

    '18.10'() {
      const p = {A:[0,0,0], B:[0,0,3], C:[0,0,6], D:[0,0,2],
        K:[2,0,0], L:[2,0,3], α:[-1.8,-.8,0], β:[-1.8,-.8,3],
        P:[-2,0,2], Q:[2,0,2], M:[-2,0,6], N:[2,0,6]};
      for (const [i,z] of [[1,0],[2,3]]) {
        p['_E'+i] = [-2.4,-1.1,z]; p['_F'+i] = [2.4,-1.1,z];
        p['_G'+i] = [2.4,1.1,z]; p['_H'+i] = [-2.4,1.1,z];
      }
      const planes = '_E1_F1_G1_H1 _E2_F2_G2_H2';
      return figure('Расстояния до двух параллельных плоскостей', p, planes, '', 'αβ', '', [
        view('В пространстве заданы две различные параллельные плоскости α и β.'),
        view('Общий перпендикуляр пересекает α в A, а β в B. Длина AB равна h.', 'AK BL AB', '', 'BAK ABL'),
        view('Отсчитывай высоту от A в направлении B. Расстояние до каждой плоскости — модуль разности высот.', 'AK BL AB', '', 'BAK ABL'),
        view('Точка D на оси имеет высоту 2h/3, точка C — высоту 2h. Сравни расстояния от каждой до A и B.', 'AK BL AC', '', 'BAK ABL', 'BD'),
        view('Прямые PQ и MN лежат в двух искомых плоскостях на высотах D и C. Вдоль каждой прямой оба расстояния постоянны.', 'AK BL AC PQ MN', '', 'BAK ABL ADP ACM', 'BD')
      ], -.3);
    },

    '20.19'() {
      // An affine image of the unit cube cut by x+y+z = 3/2.
      const p = squares(2,2,2);
      for (const v of Object.values(p)) {v[0] += .34*v[2] + .15*v[1]; v[1] += .18*v[2];}
      for (const [k,a,b] of [['P','A','B'],['Q','B','C'],['R','C','C1'],['S','C1','D1'],['T','D1','A1'],['U','A','A1']]) {
        p[k] = mix(p[a],p[b]);
      }
      return figure('Стороны сечения параллелепипеда', p, prism, '', 'ABCD', '', [
        view('Исследуй сечение с числом сторон больше трёх.', '', 'PQRSTU'),
        view('Любая грань сама является параллелограммом. Сравним сечение с нижней гранью.', 'PQ QR RS ST TU UP', 'ABCD'),
        view('Отрезок PQ лежит в нижней грани. Следующий отрезок QR уже принадлежит боковой грани.', 'PQ QR', 'PQRSTU'),
        view('Грани с отрезками PQ и ST противоположны.', 'PQ ST', 'PQRSTU'),
        view('Две параллельные плоскости пересекают секущую плоскость по параллельным прямым PQ и ST.', 'PQ ST', 'PQRSTU')
      ], .75, 'В этом примере сечение имеет шесть сторон. В доказательстве важно только то, что сторон хотя бы четыре.');
    },

    '22.4'() {
      const h = 1.5*sqrt(3);
      const p = {...squares(9,6,h), M:[0,4.5,0], N:[0,3,h], H:[0,3,0], O:[0,0,0]};
      return figure('Апофема правильной усечённой пирамиды', p, prism, '', corners, rect + ' D1A1B1 A1B1C1 B1C1D1 C1D1A1', [
        view('Стороны квадратов равны 9 и 6 см. Двугранный угол при ребре большего основания равен 60°.'),
        view('M и N — середины параллельных рёбер. Отрезок NH перпендикулярен основанию.', 'NH MH', '', 'NHM'),
        view('От центра O большого квадрата луч проходит сначала через H, затем через M.', 'OM NH', '', 'NHM OMA', 'H'),
        view('В треугольнике NMH отрезок MN — апофема боковой грани. Угол NMH равен 60°.', 'MN MH', 'NMH', 'NHM HMA NMA'),
        view('Высота выделенной трапеции равна MN. Таких трапеций четыре.', 'MN', 'ABB1A1', 'NMA MNA1')
      ], -.46);
    },

    '1.25'() {
      // The two configurations share only the supporting plane. No plane
      // boundary or preferred triple appears in the statement.
      const p = {A:[-2.75,0,-1.2], B:[-.7,0,1.8], C:[2.55,0,-.88],
        X:[.3,0,.32], Y:[-2,0,.72], Z:[1.65,0,1.4],
        K:[-2.8,0,-.84], L:[-1.55,0,-.465], M:[0,0,0], N:[1.24,0,.372], P:[2.7,0,.81],
        _E:[-3.3,0,-2], _F:[3.3,0,-2], _G:[3.3,0,2.2], _J:[-3.3,0,2.2], α:[2.88,0,1.95]};
      const plane = '_E_F_G_J';
      return figure('Плоскость через заданные точки', p, '', '', '', '', [
        view('Для примера выбраны шесть точек. По условию любые четыре из них лежат в одной плоскости.', '', '', '', 'ABCXYZ'),
        view('Первый случай. Точки K, L, M, N и P лежат на прямой KP. Плоскость через KP можно выбрать по-разному.', 'KP', plane, '', 'LMNα'),
        view('Второй случай. На исходном рисунке выделены три точки вне одной прямой. Они задают плоскость α.', 'AB BC CA', plane, '', 'α'),
        view('Добавь к A, B и C точку X. У этой четвёрки плоскость уже определена тройкой ABC.', 'AB BC CA', plane, '', 'Xα'),
        view('Каждую из точек X, Y и Z можно поставить четвёртой к той же тройке A, B, C.', 'AB BC CA', plane, '', 'XYZα')
      ], -.38);
    },

    '2.4'() {
      // Keep the circle fixed. Only the chosen second endpoint of the
      // chord and the plane through it change in the diameter example.
      const p = {O:[0,0,0], A:[-2,0,0], B:[1,0,sqrt(3)], B2:[2,0,0],
        _E:[-2.65,0,-2.4], _F:[2.65,0,-2.4], _G:[2.65,0,2.4], _J:[-2.65,0,2.4],
        _K:[-2.65,-1.25,.46875], _L:[2.65,-1.25,.46875], _M:[2.65,1.25,-.46875], _N:[-2.65,1.25,-.46875],
        α:[-2.3,0,2], β:[-2.3,-.97,.97*3/8]};
      const count = 96;
      for (let j = 0; j < count; j++) {
        const t = 2*Math.PI*j/count;
        p['_P'+j] = [2*cos(t),0,2*sin(t)];
      }
      const s = figure('Хорда и плоскость через центр окружности', p, '', '', 'AO', '', [
        view('Один из возможных выборов хорды AB. Плоскость α должна содержать A, B и центр O.', 'AB'),
        view('В этом случае точки A, B и O образуют треугольник. Окружность лежит в его плоскости α.', 'AB OA OB', '_E_F_G_J', '', 'α'),
        view('Другой случай. Теперь AB — диаметр. Плоскость α повёрнута вокруг прямой AB.', 'AB2', '_K_L_M_N', '', 'β'),
        view('Общая прямая двух плоскостей проходит через O. На самой окружности ей принадлежат только концы диаметра A и B.', 'AO OB2', '_K_L_M_N', '', 'β')
      ], -.55);
      for (let j = 0; j < count; j++) s.edges.push(['_P'+j, '_P'+((j+1)%count)]);
      s.labels = {B2:'B', β:'α'};
      return s;
    },

    '11.15'() {
      // In the initial cyclic configuration the angles at the centre are
      // unequal. The square is a different choice on the same circle.
      const r = sqrt(2);
      const p = {M:[0,0,3], H:[0,0,0], A:[-r,r,0], B:[r,r,0], C:[r,-r,0], D:[-r,-r,0],
        C1:[sqrt(3),-1,0], D1:[-.6,-sqrt(3.64),0],
        _E:[-2.42,2.42,0], _F:[2.42,2.42,0], _G:[2.42,-2.42,0], _J:[-2.42,-2.42,0]};
      const s = figure('Четыре равные наклонные из одной точки', p, '_E_F_G_J', 'MA MB', 'MAB', '', [
        view('Показан один выбор четырёх равных наклонных. Какими могут быть расстояния между их основаниями?', 'MA MB MC1 MD1'),
        view('У наклонных общий катет MH. Их проекции HA, HB, HC и HD имеют одинаковую длину.', 'MC1 MD1 MH HA HB HC1 HD1', '', 'MHA MHB MHC1 MHD1'),
        view('Теперь выбраны другие точки C и D. Для ромба на этой окружности все четыре угла должны быть прямыми.', 'MC MD', 'ABCD', rect, 'H'),
        view('Проверка построения. В квадрате равны радиусы от центра H до вершин. Точка M поднята над H.', 'MC MD MH HA HB HC HD', 'ABCD', rect + ' MHA MHB')
      ], 1.15);
      s.labels = {C1:'C', D1:'D'};
      return s;
    },

    '23.10'() {
      // Before step 3 only the five lengths of the two hinged faces are
      // imposed. At equality the second face must unfold into the first.
      const p = {A:[-2.5,0,0], C:[2.5,0,0], O:[0,0,0],
        B:[-.7,2.4,0], D1:[.7,-1.44,1.92], D:[.7,-2.4,0]};
      const s = figure('Две грани с общим ребром AC', p, 'ABC', '', 'ABC', '', [
        view('Соединены две треугольные грани. Здесь учтены пять длин. Можно ли повернуть грань ADC вокруг AC так, чтобы получить и BD = 5 см?', 'AD1 CD1'),
        view('В обеих гранях выполнено равенство Пифагора. Отрезок AC служит общей гипотенузой.', 'AD1 CD1 AC', '', 'ABC AD1C'),
        view('O — середина AC. При повороте грани вокруг AC длины обеих медиан OB и OD сохраняются.', 'AD1 CD1 BO OD1', '', 'ABC AD1C'),
        view('Теперь выполнено условие BD = 5 см. Для равенства BD = BO + OD точки B, O и D выстроились в этом порядке.', 'AD CD BO OD', '', 'ABC ADC'),
        view('В единственно возможном положении отрезки AC и BD пересекаются. Получились четыре точки в одной плоскости.', 'AC BD', 'ABCD', 'ABC ADC', 'O')
      ], -.39);
      s.labels = {D1:'D'};
      return s;
    }
  };

  function scene(source) {
    return Object.prototype.hasOwnProperty.call(builders, source) ? builders[source]() : null;
  }
  if (root) root.Merz10Scenes = scene;
  if (typeof module !== 'undefined') module.exports = scene;
})(typeof window === 'undefined' ? null : window);
