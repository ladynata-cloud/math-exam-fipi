/* Геометрия, 11 класс, углублённый уровень. Один чертёж на номер.
   Координаты заданы в единицах условия. У каждого шага свой набор
   построений, чтобы при возврате к условию пропадали и поздние отметки. */
(function (root) {
  'use strict';

  const pi = Math.PI, s3 = Math.sqrt(3);
  const xyz = (x, y, z = 0) => [x, y, z];
  const origin = () => xyz(0, 0);
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const scale = (a, k) => a.map(v => v * k);
  const mix = (a, b, t = .5) => add(scale(a, 1 - t), scale(b, t));
  const vertices = text => text.match(/[A-Z][0-9]*/g) || [];
  const groups = text => text ? text.split(' ').map(vertices) : [];
  const loop = names => names.map((n, i) => [n, names[(i + 1) % names.length]]);

  function step(label, segments = '', polygon = '', rightAngles = '', points = '') {
    return { label, segments: groups(segments), polygon: vertices(polygon),
      rightAngles: groups(rightAngles), points: vertices(points) };
  }
  function figure(title, points, edges, names, stages, options = {}) {
    const views = {};
    stages.forEach((view, i) => { views[i || 'neutral'] = view; });
    return { title, points, edges: groups(edges), labelNames: vertices(names),
      views, faces: [], labels: {}, ...options };
  }
  function caption(g, anchor, label, from = 0, until = Infinity) {
    const key = '_d' + Object.keys(g.labels).length;
    g.points[key] = anchor;
    g.labels[key] = label;
    for (const [id, view] of Object.entries(g.views)) {
      const stage = id === 'neutral' ? 0 : Number(id);
      if (stage >= from && stage <= until) view.points.push(key);
    }
  }
  // A circle given by its centre and two orthogonal radius vectors.
  function ring(g, tag, center, u, v, count = 72) {
    const ids = Array.from({ length: count }, (_, i) => {
      const t = i * 2 * pi / count, name = '_' + tag + i;
      g.points[name] = add(center, add(scale(u, Math.cos(t)), scale(v, Math.sin(t))));
      return name;
    });
    g.edges.push(...loop(ids));
    return ids;
  }
  function circle(g, tag, center, r) {
    return ring(g, tag, center, xyz(r, 0), xyz(0, r));
  }
  // The lateral facets give the viewer exact depth and a moving silhouette.
  function cone(g, radius) {
    const ids = circle(g, 'base', g.points.O, radius);
    g.faces.push(ids, ...loop(ids).map(pair => ['S', ...pair]));
    g.edges.push(...ids.map(id => ['S', id]));
    g.smooth = true;
    return g;
  }

  // Both similar-pyramid problems leave the base unspecified. This example
  // has a non-square rectangular base of exactly the two required areas.
  function pyramids(volume) {
    const [width, depth, h, small] = volume ? [13.5, 12, 27, 12] : [10, 7.5, 25, 10];
    const a = width / 2, b = depth / 2;
    const p = { S: xyz(0, 0, h), H: origin(), M: xyz(0, 0, h - small),
      A: xyz(-a, -b), B: xyz(a, -b), C: xyz(a, b), D: xyz(-a, b) };
    for (const n of 'ABCD') p[n + '1'] = mix(p.S, p[n], small / h);
    const stages = volume ? [
      step('Основание площадью 162 см² и сечение площадью 32 см² параллельны. Высота SH равна 27 см.', 'HA', '', 'SHA'),
      step('Для объёма всей пирамиды нужны площадь ABCD и высота SH.', 'SH HA', 'ABCD', 'SHA'),
      step('У малой пирамиды основание A₁B₁C₁D₁. Отношение SM к SH равно коэффициенту подобия.', 'SM MA1', 'A1B1C1D1', 'SMA1'),
      step('У вершины S отсекается пирамида высотой 12 см.', 'SA1 SB1 SC1 SD1 SM MA1', 'A1B1C1D1', 'SMA1'),
      step('Остаётся часть между выделенным основанием и параллельным ему сечением.', 'AA1 BB1 CC1 DD1 MH HA', 'ABCD', 'MHA')
    ] : [
      step('Высота SH равна 25 см. Площадь основания 75 см², сечения 12 см². Точка M лежит на пересечении высоты и сечения.', 'SH MA1', 'A1B1C1D1', 'SMA1', 'M'),
      step('При гомотетии с центром S точка H переходит в M, а A переходит в A₁.', 'SH HA MA1 SA', '', 'SHA SMA1'),
      step('Площадь выделенного сечения составляет 12/75 площади основания. Сравни линейные размеры.', 'SM MA1 HA', 'A1B1C1D1', 'SMA1 SHA'),
      step('SM — часть высоты SH, отсчитанная от вершины S. Она составляет 2/5 отрезка SH.', 'SM MA1', 'A1B1C1D1', 'SMA1')
    ];
    const g = figure('Сечение пирамиды, параллельное основанию', p,
      'AB BC CD DA SA SB SC SD A1B1 B1C1 C1D1 D1A1 SH', 'SHM', stages,
      { faces: groups('ABCD SAB SBC SCD SDA'),
        note: 'Для примера взято прямоугольное основание. Отношение площадей определяется отношением высот при любой форме основания.' });
    return g;
  }

  function sector() {
    const g = figure('Высота, радиус и образующая конуса',
      { S: xyz(0, 0, 4), O: origin(), A: xyz(3, 0) },
      'SO SA', 'SOA', [
        step('Высота SO равна 4 см. Образующая SA при развёртывании становится радиусом сектора длиной 5 см.'),
        step('В половине осевого сечения SOA проведён радиус OA, перпендикулярный высоте SO.', 'OA SA SO', 'SOA', 'SOA'),
        step('Радиус OA равен 3 см. Длина окружности основания равна длине дуги развёртки.', 'OA SO', '', 'SOA'),
        step('Сравни длину окружности основания радиуса OA с длиной полной окружности радиуса SA.', 'OA SA', 'SOA', 'SOA')
      ]);
    caption(g, xyz(-.55, 0, 2), '4', 0, 1);
    caption(g, xyz(1.8, 0, 2.15), '5', 0, 1);
    caption(g, xyz(1.5, 0, -.25), '3', 1);
    return cone(g, 3);
  }

  function circumscribedCone() {
    const r = 4 * s3;
    const g = figure('Конус и вписанная в него правильная пирамида',
      { S: xyz(0, 0, 4), A: xyz(r, 0), B: xyz(-r / 2, 6), C: xyz(-r / 2, -6),
        O: origin(), M: xyz(-r / 2, 0), D: xyz(-r, 0) },
      'AB BC CA SA SB SC', 'SABC', [
        step('Основание ABC равностороннее, BC = 12 см. Боковые рёбра длиной 8 см лежат на поверхности конуса.'),
        step('O делит медиану AM в отношении 2 к 1 от A. Радиус основания — отрезок AO.', 'AM AO', 'ABC', 'AMB'),
        step('Образующая SA, высота SO и радиус AO образуют прямоугольный треугольник.', 'SO OA SA', 'SOA', 'SOA'),
        step('Диаметр AD проходит через O. Треугольник SAD является осевым сечением конуса.', 'SO AD', 'SAD', 'SOA')
      ]);
    return cone(g, r);
  }

  function circumSphere() {
    const r = 3 * s3;
    const p = { S: xyz(0, 0, 9), O: xyz(0, 0, 3), H: origin(),
      A: xyz(r, 0), B: xyz(-r / 2, 4.5), C: xyz(-r / 2, -4.5) };
    const g = figure('Сечение описанной сферы и пирамида',
      p, 'SA SB SC AB BC CA SH', 'SHOABC', [
        step('Центр сферы O делит высоту SH на два отрезка. Какой из них длиннее?'),
        step('Вершины S и A лежат на сфере. Расстояния от O до этих вершин равны.', 'OS OA'),
        step('В треугольнике OHA катет OH короче гипотенузы OA. Сравни OH и OS.', 'OA OH HA', 'OHA', 'OHA'),
        step('Катет HA равен радиусу окружности, описанной около треугольника ABC.', 'OA OH HA', 'OHA', 'OHA'),
        step('Три равных радиуса HA, HB и HC соединяют центр основания с вершинами.', 'HA HB HC', 'ABC', 'SHA')
      ], { faces: groups('ABC SAB SBC SCA'),
        note: 'На сфере показаны большое сечение через S и A и окружность основания.' });
    ring(g, 'meridian', p.O, xyz(6, 0), xyz(0, 0, 6));
    circle(g, 'base', p.H, r);
    return g;
  }

  function inSphere() {
    const p = { S: xyz(0, 0, 3), H: origin(), M: xyz(s3, 0), A: xyz(s3, -3), B: xyz(s3, 3),
      C: xyz(-2 * s3, 0), O: xyz(0, 0, 1), T: xyz(s3 / 2, 0, 1.5) };
    const g = figure('Сечение пирамиды через высоту и середину стороны',
      p, 'AB BC CA SA SB SC', 'SABC', [
        step('Грань SAB имеет основание 6 см и боковые рёбра длиной √21 см.'),
        step('Медиана CM основания проходит через H. HM — расстояние до стороны AB.', 'CM HM', 'ABC', 'HMA'),
        step('SM — высота грани SAB. Сравни отрезки HM и SM в прямоугольном треугольнике SHM.', 'SM HM SH', 'SHM', 'HMA SMA SHM'),
        step('Точка T — точка касания в грани SAB. Радиусы OT и OH перпендикулярны SM и HM. Отрезок MO делит угол при M пополам.', 'OM OT OH HM SM', 'SHM', 'HMA SMA OHM OTM'),
        step('В треугольнике MHO угол при M равен 30°. Его противолежащий катет OH — искомый радиус.', 'OM HM OH', 'MHO', 'HMA OHM')
      ], { faces: groups('ABC SAB SBC SCA'), note: 'Окружность внутри пирамиды показывает сечение шара плоскостью симметрии пирамиды.' });
    ring(g, 'section', p.O, xyz(1, 0), xyz(0, 0, 1));
    // Turn the section towards the initial camera without changing lengths.
    for (const [id, [x, y, z]] of Object.entries(p)) p[id] = xyz((x - s3 * y) / 2, (s3 * x + y) / 2, z);
    return g;
  }

  function tangentFrustum() {
    const p = { A: xyz(18, 0), B: xyz(8, 24), C: xyz(-8, 24), D: xyz(-18, 0),
      H: origin(), K: xyz(0, 24), O: xyz(0, 12), T: xyz(144 / 13, 216 / 13),
      N: xyz(0, 216 / 13), P: xyz(8, 0), Q: xyz(144 / 13, 0) };
    const g = figure('Осевое сечение усечённого конуса и шара', p,
      'AB BC CD DA', 'ABCDHK', [
        step('Окружность касается четырёх сторон трапеции. Радиусы оснований конуса равны 18 и 8 см.'),
        step('Соедини середины H и K оснований. Отметь центр O шара и точку T касания образующей AB.', 'HK OT', '', 'KHA HKB OTB'),
        step('Из A проведены равные касательные AH и AT. Из B равны BK и BT.', 'AH AT BK BT OT HK', '', 'KHA HKB OTB'),
        step('Опусти на AD перпендикуляры BP и TQ. Для треугольников ABP и ATQ сравни AQ/AP и AT/AB.', 'BP TQ AT', 'ATQ', 'BPA TQA'),
        step('N лежит на оси конуса. Радиус окружности касания TN перпендикулярен оси HK.', 'TN HK OT', '', 'KHA HKB OTB TNK')
      ], { planar: true, note: 'Каждой точке касания наклонной стороны при вращении соответствует окружность.' });
    circle(g, 'inner', p.O, 12);
    caption(g, xyz(-9, -2), '18');
    caption(g, xyz(-4, 25), '8');
    return g;
  }

  function rectangle() {
    return figure('Прямоугольник и точка в пространстве',
      { A: origin(), B: xyz(6, 0), C: xyz(6, 4), D: xyz(0, 4), X: xyz(2, 3, 4) },
      'AB BC CD DA', 'ABCDX', [
        step('Точку X можно выбрать и вне плоскости прямоугольника.'),
        step('Начало отсчёта A. Стороны AB и AD направлены вдоль осей x и y.', 'AB AD', 'ABCD'),
        step('Первая пара расстояний измеряется до противоположных вершин A и C.', 'XA XC'),
        step('Вторая пара даёт те же слагаемые в другом порядке.', 'XB XD')
      ], { faces: groups('ABCD'), rightAngles: groups('DAB ABC BCD CDA') });
  }

  function translation() {
    return figure('Параллельный перенос двух точек',
      { A: xyz(-2, -1, 3), A1: xyz(-4, 1, -5), B: xyz(7, -5, 4), B1: xyz(5, -3, -4) },
      '', 'AA1B', [
        step('Стрелка указывает перенос из A в A₁. Где окажется B?'),
        step('От каждой координаты конца A₁ вычитаем координату начала A.', 'AA1'),
        step('Отрезок BB₁ параллелен AA₁ и равен ему. Переход из B в B₁ имеет то же направление.', 'BB1 AB A1B1'),
        step('При обратном переносе из B₁ в B все координаты вектора меняют знак.', 'B1B')
      ], { arrows: groups('AA1') });
  }

  function minimum() {
    // P = a + b. The end of c moves on a line parallel to the y axis.
    return figure('Расстояние между концами векторов',
      { O: origin(), A: xyz(2, -1, 4), P: xyz(2, -4, 10),
        C: xyz(1, 2, 5), H: xyz(1, -4, 5), U: xyz(1, -7, 5), V: xyz(1, 5, 5) },
      'UV OC', 'OACP', [
        step('Отложим векторы a и b последовательно. Конец C вектора c перемещается по прямой, здесь для примера взято y = 2.'),
        step('Вектор OP — сумма a и b. Изменяя y, меняем длину отрезка CP.', 'OP CP'),
        step('H — проекция P на прямую концов вектора c. Квадрат CP складывается из постоянного PH² и переменного CH².', 'PH CH CP', 'PHC', 'PHC'),
        step('Кратчайшее расстояние до прямой равно PH. При минимуме конец вектора c переместится из C в H.', 'PH OH', '', 'PHC')
      ], { arrows: groups('OA AP') });
  }

  function perpendicularVectors() {
    const a = xyz(2, -1, 4), b = xyz(5, 1, 0), c = xyz(6, 1, 3), d = xyz(0, 4, 0);
    return figure('Перпендикулярность направлений AB и CD',
      { A: a, B: b, C: c, D: d, E: add(c, add(b, scale(a, -1))), O: origin(), Y: xyz(0, 7) },
      'OY', 'OYABC', [
        step('Точка D лежит на оси y. Угол между направлениями AB и CD равен 90°.'),
        step('Для точки D на оси y две координаты нулевые. Положение D на чертеже предстоит обосновать вычислением.', 'CD'),
        step('Перенесём вектор AB в точку C. Угол ECD — угол между заданными направлениями.', 'CE CD', '', 'ECD'),
        step('В положении D(0, 4, 0) произведение векторов CE и CD равно нулю.', 'CE CD OD', '', 'ECD')
      ], { arrows: groups('AB'), labels: { Y: 'y' } });
  }

  function plane() {
    const A = xyz(4, 3, -6), u = xyz(3, -4, 0), v = scale(xyz(24, 18, 25), .12);
    const p = { A, O: origin(), X: add(A, scale(v, .8)), B: add(A, u) };
    [['P', 1, 1], ['Q', 1, -1], ['R', -1, -1], ['T', -1, 1]].forEach(([n, i, j]) => {
      p[n] = add(A, add(scale(u, i), scale(v, j)));
    });
    return figure('Плоскость, заданная основанием перпендикуляра',
      p, 'PQ QR RT TP OA AB', 'OAB', [
        step('OA перпендикулярен плоскости. Отрезок из A вдоль плоскости задаёт луч для отметки прямого угла.', '', '', 'OAB'),
        step('Вектор OA задаёт нормаль к плоскости.', 'OA', '', 'OAB'),
        step('Для любой точки X этой плоскости вектор AX перпендикулярен OA.', 'AX OA', '', 'OAX'),
        step('Проверяем само основание перпендикуляра A подстановкой в уравнение.', 'OA', '', 'OAB')
      ], { faces: groups('PQRT') });
  }

  function ribbon() {
    const w = 3 * pi;
    const g = figure('Три оборота ленты на развёртке цилиндра',
      { A: origin(), B: xyz(w, 0), C: xyz(w, 5), D: xyz(0, 5),
        E: xyz(pi, 0), F: xyz(pi, 5), K: xyz(2 * pi, 0), L: xyz(2 * pi, 5) },
      'AB BC CD DA EF KL', 'ABCDEFKL', [
        step('Каждая полоса соответствует одному обороту ленты. Высота развёртки равна 5 м.'),
        step('Ширина одной полосы — длина окружности диаметра 1 м. Три полосы дают AB = 3π м.', 'AB'),
        step('При равномерном подъёме участок ленты от A до C становится прямым отрезком.', 'AC BC'),
        step('Длина ленты равна гипотенузе AC треугольника ABC.', 'AC', 'ABC')
      ], { planar: true, rightAngles: groups('DAB ABC BCD CDA AEF EFD EKL KLF'),
        note: 'Горизонтальное расстояние на развёртке измеряется вдоль окружности колонны.' });
    caption(g, xyz(w + .3, 2.5), '5 м');
    caption(g, xyz(w / 2, -.3), '3π м', 1);
    return g;
  }

  function prismBase() {
    const p = { A: xyz(-9, 0), B: xyz(-4, 12), C: xyz(4, 12), D: xyz(9, 0),
      O: xyz(0, 6), H: xyz(4, 0), K: origin(), M: xyz(0, 12) };
    const g = figure('Круг в основании призмы', p, 'AB BC CD DA', 'ABCD', [
      step('Трапеция ABCD — основание призмы. В неё вписано основание цилиндра.'),
      step('Две равные боковые стороны AB и CD вместе дают такую же длину, как два основания.', 'AB CD'),
      step('В треугольнике CHD известны CD и HD. Высота CH соединяет параллельные основания.', 'CH HD', 'CHD', 'CHD BCH'),
      step('Диаметр KM проходит через O и равен высоте трапеции.', 'KM CH', '', 'CHD BCH OKA OMB', 'O'),
      step('OK — радиус цилиндра. Высота цилиндра равна высоте призмы, 10 см.', 'OK', '', 'OKA')
    ], { planar: true, note: 'Чертёж в плоскости основания. Высота призмы перпендикулярна этой плоскости.' });
    circle(g, 'disk', p.O, 6);
    caption(g, xyz(0, -1), '18', 0, 2);
    caption(g, xyz(0, 13), '8', 0, 2);
    return g;
  }

  function trapezoid() {
    const p = { A: origin(), B: xyz(0, 2), C: xyz(5, 2), D: xyz(7, 0), H: xyz(5, 0) };
    const g = figure('Трапеция, вращаемая вокруг AB', p, 'AB BC CD DA', 'ABCD', [
      step('Ось вращения совпадает с AB. Угол ADC равен 45°, CD = 2√2 см.'),
      step('Перпендикуляр CH отсекает равнобедренный прямоугольный треугольник CHD.', 'CH DH', 'CHD', 'CHD BCH'),
      step('Радиусы оснований — отрезки AD и BC. Длина BC равна длине AH.', 'BC AD CH', '', 'CHD BCH'),
      step('При вращении CD описывает боковую поверхность усечённого конуса.', 'CD BC AD')
    ], { planar: true, rightAngles: groups('BAD ABC'),
      note: 'Показана половина осевого сечения тела вращения.' });
    caption(g, xyz(3.5, -.3), '7');
    caption(g, xyz(6.3, 1.5), '2√2');
    caption(g, xyz(5.9, .4), '45°', 0, 1);
    return g;
  }

  function coordinateSphere() {
    // Local axes: signed coordinate y and distance in direction (-1,0,2).
    const d = Math.sqrt(5);
    const p = { H: xyz(3, 0), A: xyz(3, d), B: xyz(-1, 0), C: xyz(7, 0),
      Y: xyz(9, 0), U: xyz(-3, 0) };
    const g = figure('Сечение сферы плоскостью через A и ось y', p,
      'UY AB AC', 'ABCY', [
        step('Ось y пересекает окружность с центром A в точках B и C.'),
        step('Основание перпендикуляра AH к оси y имеет ту же ординату, что и A.', 'AH', '', 'AHC'),
        step('Радиусы AB и AC равны. Катет AH общий для двух прямоугольных треугольников.', 'AB AC AH', 'AHB', 'AHC'),
        step('Точки B и C на оси y равноудалены от H.', 'BH HC AH', '', 'AHC')
      ], { planar: true, labels: { Y: 'y' }, note: 'По горизонтали отложена ордината. По вертикали — расстояние вдоль перпендикуляра к оси в этой плоскости.' });
    circle(g, 'sphere', p.A, Math.sqrt(21));
    caption(g, xyz(-1, -.7), '−1');
    caption(g, xyz(3, -.7), '3', 1);
    return g;
  }

  function orthogonalSections() {
    const y = Math.sqrt(28);
    const p = { A: xyz(-6, 0), B: xyz(6, 0), M: origin(), O: xyz(0, y, 8),
      P: xyz(0, y), Q: xyz(0, 0, 8) };
    const g = figure('Два перпендикулярных сечения одного шара', p, 'AB', 'AB', [
      step('Окружности сечений пересекаются в A и B. Длина общей хорды 12 см.', 'MP MQ', '', 'PMB QMB PMQ'),
      step('Примем середину M хорды за начало координат. Центры сечений P и Q лежат на осях y и z.', 'MP MQ', '', 'PMB QMB PMQ'),
      step('В плоскости xy отрезок PB равен 8 см. Из треугольника PMB находим квадрат длины MP.', 'PB PM MB OP', 'PMB', 'PMB OPM'),
      step('OQ равно MP. Радиус QB второго сечения перпендикулярен OQ. Гипотенуза OB даёт радиус шара.', 'OQ QB OB MP MQ', 'OQB', 'OQB QMB PMB PMQ OQM')
    ], { note: 'Показаны границы обоих сечений. Поверхность самого шара убрана, чтобы видеть общую хорду.' });
    ring(g, 'xy', p.P, xyz(8, 0), xyz(0, 8));
    ring(g, 'xz', p.Q, xyz(10, 0), xyz(0, 0, 10));
    return g;
  }

  function cylinderInSphere() {
    const p = { A: xyz(-4, -3), B: xyz(-4, 3), C: xyz(4, 3), D: xyz(4, -3), O: origin() };
    const g = figure('Осевое сечение цилиндра внутри сферы', p,
      'AB BC CD DA AC', 'ABCD', [
        step('По условию угол BAC между диагональю AC и высотой AB равен α.'),
        step('Центр O лежит на диагонали AC. Её длина равна 2R.', 'AC', '', '', 'O'),
        step('В прямоугольном треугольнике ABC катет AB равен высоте, а BC — диаметру основания.', 'AB BC', 'ABC'),
        step('Для боковой площади умножаем высоту AB на длину окружности с диаметром BC.', 'AB BC AC')
      ], { planar: true, rightAngles: groups('DAB ABC BCD CDA'),
        note: 'Показан один из возможных углов α. При изменении пропорций прямоугольника диагональ остаётся диаметром.' });
    circle(g, 'sphere', p.O, 5);
    caption(g, xyz(-3.5, -1.7), 'α');
    caption(g, xyz(2, 1.5), 'R', 1);
    return g;
  }

  function obliquePrism() {
    const p = { A: origin(), B: xyz(6, 2 * s3), C: xyz(-2.5 * s3, 2.5), H: xyz(0, -10 * s3) };
    const shift = add(p.H, xyz(0, 0, 10));
    for (const n of 'ABC') p[n + '1'] = add(p[n], shift);
    return figure('Наклонная призма с треугольным основанием', p,
      'AB BC CA A1B1 B1C1 C1A1 AA1 BB1 CC1', 'ABCA1B1C1', [
        step('AB = 4√3 см, AC = 5 см. Угол BAC равен 120°. Ребро AA₁ имеет длину 20 см.'),
        step('Площадь основания ABC определяется двумя сторонами и углом между ними.', 'AB AC', 'ABC'),
        step('H лежит в плоскости основания за пределами ABC. Между ребром A₁A и высотой A₁H угол 60°.', 'AA1 A1H AH', 'AA1H', 'A1HA'),
        step('Для объёма нужна высота A₁H, перпендикулярная плоскости ABC.', 'A1H AH', 'ABC', 'A1HA')
      ], { faces: groups('ABC A1B1C1 ABB1A1 BCC1B1 CAA1C1') });
  }

  function rotatingTriangle() {
    const g = figure('Конус от вращения треугольника вокруг катета',
      { O: origin(), A: xyz(12, 0), S: xyz(0, 0, 5) }, 'SA SO OA', 'SOA', [
        step('Треугольник SOA вращается вокруг SO. Гипотенуза SA равна 13 см, катет SO равен 5 см.'),
        step('Катет OA при вращении описывает круг основания. Его длина — радиус конуса.', 'OA SA', 'SOA'),
        step('Высота конуса — неподвижный катет SO.', 'SO'),
        step('Квадрат радиуса OA входит в площадь основания. Высота SO входит в объём в первой степени.', 'SO OA', 'SOA')
      ], { rightAngles: groups('SOA') });
    return cone(g, 12);
  }

  function parallelSections() {
    const p = { O: origin(), A: xyz(3, 5), B: xyz(-3, 5), C: xyz(-5, -3),
      D: xyz(5, -3), M: xyz(0, 5), N: xyz(0, -3) };
    const g = figure('Сечение шара плоскостью через общую нормаль', p,
      'AB CD', 'ABCDO', [
        step('В этой плоскости видны диаметры AB и CD двух кругов. Центр шара O лежит между ними.'),
        step('M и N — центры кругов. MN = 8 см. Радиусы MA и ND равны 3 и 5 см.', 'MN MA ND', '', 'OMA OND'),
        step('В треугольниках OMA и OND гипотенузы OA и OD равны. Приравняй их квадраты.', 'OA OD MN MA ND', 'OMA', 'OMA OND'),
        step('По катетам OM и MA вычисляется квадрат радиуса OA, нужный для площади сферы.', 'OM MA OA', 'OMA', 'OMA')
      ], { planar: true, note: 'Плоскость рисунка проходит через центр шара перпендикулярно обеим заданным плоскостям.' });
    circle(g, 'sphere', p.O, Math.sqrt(34));
    caption(g, xyz(1.5, 5.3), '3', 1);
    caption(g, xyz(2.5, -3.3), '5', 1);
    return g;
  }

  function chords() {
    // One admissible configuration. CA = 4, CM = 16. A, B, K and M are
    // equidistant from (-7, -1/sqrt(15)), and AB = 4, BC = 2, KC = 8.
    const h = Math.sqrt(15);
    const p = { A: xyz(1, h), B: xyz(2, 0), C: origin(), K: xyz(-2, -2 * h), M: xyz(-16, 0) };
    const g = figure('Две пересекающиеся хорды и подобие треугольников',
      p, 'AK BM AB MK', 'ABCKM', [
        step('Хорды пересекаются в C. На чертеже показано одно возможное расположение точек.'),
        step('Сравни углы BAC и KMC. Их стороны проходят через концы одной дуги BK.', 'AB AC MK MC'),
        step('При пересечении хорд получаются равные вертикальные углы ACB и MCK.', 'AC BC MC KC', 'ACB'),
        step('В подобных треугольниках напротив равных углов при A и M лежат BC и KC.', 'BC KC', 'MCK'),
        step('Второй парой соответствующих сторон служат AB и MK.', 'AB MK')
      ], { planar: true, note: 'Для сравнения длин используй подобие. Форма треугольников условиями однозначно не задаётся.' });
    circle(g, 'outer', xyz(-7, -1 / h), Math.hypot(9, 1 / h));
    caption(g, xyz(2, 2), '4');
    caption(g, xyz(1, -.4), '2');
    caption(g, xyz(-.9, -4), '8');
    return g;
  }

  const scenes = {
    '1.42': rectangle, '2.24': translation, '3.32': minimum, '4.26': () => pyramids(false),
    '5.29': perpendicularVectors, '6.3': plane, '7.35': ribbon, '8.12': prismBase,
    '9.23': sector, '10.7': trapezoid, '11.1': circumscribedCone, '12.11': coordinateSphere,
    '13.36': orthogonalSections, '14.13': circumSphere, '15.11': inSphere, '16.6': cylinderInSphere,
    '17.17': tangentFrustum, '18.11': obliquePrism, '19.26': () => pyramids(true),
    '20.7': rotatingTriangle, '21.9': parallelSections, '22.120': chords
  };
  function scene(source) {
    return Object.prototype.hasOwnProperty.call(scenes, source) ? scenes[source]() : null;
  }
  root.Merz11AdvancedScenes = scene;
  if (typeof module !== 'undefined') module.exports = scene;
})(typeof window !== 'undefined' ? window : globalThis);
