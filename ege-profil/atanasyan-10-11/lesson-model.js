(function () {
  'use strict';
  const lesson = window.MathExamGuidedLesson;
  const viewer = window.AtanasyanModel.mount(document.getElementById('model'), lesson.model);
  let lastView;

  // All choice IDs belong to the existing guided lesson, also used on the board.
  // For each distractor give a check on the pupil's own construction.
  const tangent = (numerator, denominator) => ({
    one: 'Единица получилась бы при равных катетах. Сравните длины ' + numerator + ' и ' + denominator + '.',
    sqrt3: 'Такое отношение больше единицы. Проверьте, действительно ли ' + numerator + ' больше ' + denominator + '.',
    'sqrt3-third': lesson.params.angle === 60
      ? 'Получилось обратное отношение. Поставьте в числитель катет ' + numerator + ', лежащий напротив угла.'
      : 'Этот тангенс меньше единицы. Сравните катеты ' + numerator + ' и ' + denominator + '.'
  });
  const mistakes = {
    tangent: tangent('CC₁', 'AC'),
    'tangent-value': tangent('SO', 'OM'),
    triangle: {
      abc: 'M и N лежат выше плоскости ABC. Найдите грань с вершиной S и обоими рёбрами SA и SB.',
      sbc: 'На грани SBC есть N, но нет M. Проверьте, где проходит ребро SA.'
    },
    midline: {
      'parallel-full': 'Направление верно. Сравните SM и SA, затем перенесите это отношение на MN и AB.',
      perpendicular: 'Длина верна. Проверьте по теореме о средней линии, могут ли MN и AB пересечься.'
    },
    'second-midline': {
      sc: 'P лежит на SC, поэтому MP пересекает SC. Найдите третью сторону треугольника SAC.',
      ab: 'С AB уже сравнили MN. Для MP нужна сторона той грани, где лежат M и P.'
    },
    'third-midline': {
      sc: 'NP пересекает SC в точке P. Поищите сторону треугольника SBC, у которой нет общей точки с NP.',
      double: 'Параллельность верна. Сравните SN и SB и проверьте, какая из двух длин больше.'
    },
    intersection: {
      n: 'N лежит на MN. Проверьте, принадлежит ли она ещё и MP.',
      p: 'P лежит на MP. Проверьте, принадлежит ли она ещё и MN.'
    },
    planes: {
      'one-pair': 'У соседних граней куба тоже есть параллельные рёбра. Назовите ещё одну пару прямых с другим направлением.',
      'midpoints-only': 'Грань SAB пересекает сечение по MN. Для сравнения именно с ABC укажите две пары параллельных прямых.'
    },
    'bc-perpendicular': {
      parallel: 'Рёбра уже пересекаются в C. Определите угол между ними по виду грани BCC₁B₁.',
      equal: 'У прямоугольника соседние стороны могут быть разной длины. Какой угол у них общий?'
    },
    'cd-perpendicular': {
      dc1: 'DC₁ выходит из плоскости основания. Ищите нижнее ребро грани DCC₁D₁.',
      cc1: 'CC₁ — само боковое ребро. Найдите в основании прямую, которая проходит через C и D.'
    },
    'plane-perpendicular': {
      parallel: 'У CC₁ и основания есть общая точка C. Вспомните, что доказано для двух прямых через неё.',
      lies: 'C₁ — верхняя вершина. Прямая не лежит в основании. Используйте прямые углы при C.'
    },
    'point-projection': {
      a: 'AC₁ — пространственная диагональ. Опустите из C₁ именно перпендикуляр к основанию.',
      d: 'C₁D — диагональ боковой грани. Посмотрите, какое её ребро идёт из C₁ перпендикулярно основанию.'
    },
    'segment-projection': {
      cc1: 'По CC₁ проектируют верхнюю вершину. Искомая проекция лежит в основании и начинается в A.',
      ac1: 'AC₁ — сама наклонная. Замените её верхний конец точкой в плоскости ABCD.'
    },
    angle: {
      acc1: 'При C расположен прямой угол. Найдите вершину, где наклонная встречается со своей проекцией.',
      ac1c: 'При C₁ получился угол с перпендикуляром. В задаче нужен угол с проекцией в основании.'
    },
    'side-equality': {
      'sa-ab': 'AB — сторона основания. Сравните между собой боковые рёбра грани SAB.',
      'sm-ab': 'SM проходит внутри грани. Выберите два её ребра, выходящих из S.'
    },
    'side-altitude': {
      parallel: 'У SM и AB есть общая точка M. Что можно сказать об угле при M?',
      sa: 'Медиана SM проведена к AB. Проверьте, где находится основание соответствующей высоты.'
    },
    'base-equality': {
      'oa-ab': 'OA — половина диагонали, AB — сторона. Сравните две половины равных диагоналей.',
      'om-oa': 'M — середина стороны квадрата. Найдите две точки, которые обе являются его вершинами.'
    },
    'base-altitude': {
      'om-oa': 'У OM и OA общая точка O. Нужен угол при M, где медиана встречается с основанием треугольника.',
      'oa-ab': 'OA идёт вдоль диагонали квадрата. Используйте медиану, проведённую из O.'
    },
    'linear-angle': {
      sao: 'Вершина A лежит на ребре, но AO образует с AB угол 45°. Найдите точку пересечения двух медиан на AB.',
      mso: 'Вершина S не принадлежит ребру AB. Где встречаются оба перпендикуляра к нему?',
      bmp: 'Точка M не лежит на BC. Ищите на BC общую точку следов обеих плоскостей в разрезе.',
      mpb: 'При P прямой угол между MP и основанием. Линейный угол нужно построить в точке ребра BC.'
    },
    'normal-section': {
      lies: 'Если бы AB лежала в плоскости SOM, то в ней через M проходили бы две разные прямые, перпендикулярные AB. Возможно ли это?',
      parallel: 'У AB и плоскости SOM есть общая точка M. Как AB расположена относительно SM и OM?'
    },
    'tangent-ratio': {
      'so-sm': 'SM — гипотенуза. Такое отношение даёт синус. Для тангенса выберите два катета.',
      'om-so': (lesson.params.angle === 45 ? 'Здесь катеты равны и оба отношения дают одно число. ' : 'Получилось обратное отношение. ') +
        'Для формулы тангенса угла при M начните с катета напротив M.'
    },
    c1: {
      base: 'Это координаты C. Сместитесь по вертикали к верхней грани куба.',
      top: 'Это координаты A₁. Сравните положение C₁ и C по первым двум осям.'
    },
    'diagonal-vector': {
      flat: 'При нулевой третьей координате вектор идёт вдоль основания. Проверьте вертикальное смещение от A до C₁.',
      vertical: 'Такое направление есть у AA₁. При переходе к C₁ меняются и первые две координаты.'
    },
    'bd-vector': {
      sum: 'Это координаты C. На пути из B в D первая координата уменьшается. Проверьте её знак.',
      edge: 'Получились координаты D. Для вектора BD нужно ещё вычесть координаты B.'
    },
    'plane-proof': {
      parallel: 'Направление, параллельное плоскости, не может быть перпендикулярно двум её пересекающимся прямым. Назовите эти прямые.',
      inside: 'Ни A, ни C₁ не лежат в плоскости BDA₁. Используйте оба нулевых скалярных произведения.'
    },
    'foot-reason': {
      median: 'Медиана лежит в самой плоскости BDA₁. Объясните, почему C₁H идёт по нормали к ней.',
      edge: 'Внутри ребра меняется только одна координата. Проверьте, какой диагонали принадлежат точки с тремя равными координатами.'
    },
    'diagonal-length': {
      sqrt2: 'Такова длина диагонали грани. Для пространственной диагонали учтите ещё и высоту куба.',
      triple: 'Три ребра дают длину ломаной. Сложите квадраты трёх смещений и извлеките корень.'
    },
    'remaining-part': {
      third: 'Это доля AH. Отсчитайте оставшуюся часть от C₁.',
      half: 'При таком ответе H была бы серединой AC₁. Сравните её первую координату с половиной ребра.'
    },
    'plane-distance-answer': {
      full: 'Это длина всей диагонали. Вспомните, какую её долю составляет C₁H.',
      short: 'Это длина AH. Нам нужно расстояние до плоскости с другой стороны, от C₁.'
    },
    'middle-line': {
      height: 'Высота выходит из вершины. Проверьте, где находятся оба конца MK.',
      median: 'У медианы один конец в вершине, другой в середине стороны. Сравните с положением M и K.'
    },
    'base-parallel': {
      perpendicular: 'Проверьте сумму углов DAB и ABC при секущей AB. Какой признак она даёт?',
      same: 'B не принадлежит диагонали AD. Проверьте сумму внутренних односторонних углов при секущей AB.'
    },
    'parallel-proof': {
      perpendicular: 'Сравните направление каждой из этих прямых с AD. Откуда мог бы взяться прямой угол?',
      cross: 'MK лежит выше основания и имеет направление AD. Проверьте положение BC относительно AD.'
    },
    'base-perpendicular': {
      parallel: 'BP встречает BC в B. Сравните направление BC с AO, к которой проведена высота BP.',
      same: 'P лежит на AO, а AO параллельна BC. Определите угол BP с AO.'
    },
    'bp-length': {
      double: 'Это длина BF. Отметьте на BF точку P и используйте симметрию относительно AO.',
      half: 'Получилась длина AP. Найдите другой катет прямоугольного треугольника ABP.'
    },
    'abf-area': {
      twice: 'Это произведение BF и AP. Какую часть прямоугольника с такими сторонами занимает треугольник?',
      whole: 'Получилась площадь шестиугольника. Для треугольника ABF возьмите основание BF и высоту AP.'
    },
    'volume-formula': {
      prism: 'Так находят объём призмы. Вспомните отношение объёмов пирамиды и призмы при одинаковых основании и высоте.',
      'wrong-height': 'SO выходит из вершины большой пирамиды. Высота MABF начинается в M.'
    },
    'volume-answer': {
      double: 'Получился удвоенный объём. Проверьте, использовали ли вы высоту MP и площадь именно треугольника ABF.',
      triple: 'Такой объём у призмы с тем же основанием и высотой. Проверьте множитель в формуле для пирамиды.'
    },
    'base-shape': {
      triangle: 'Треугольник ABC — только часть основания. Учтите и вершину D.',
      arbitrary: 'Из условия известно больше. Вспомните, какие углы у граней прямоугольного параллелепипеда.'
    },
    'vertical-proof': {
      'one-line': 'В самом основании BC перпендикулярна CD. Подумайте, почему одного такого угла мало.',
      'parallel-lines': 'У CB и CD общая вершина C. Используйте её для обоснования признака.'
    },
    'no-intersection': {
      picture: 'При повороте рисунка проекции могут пересечься. Назовите единственную точку CC₁ в плоскости ABCD.',
      'same-plane': 'Точка C₁ лежит вне плоскости ABCD. Проверьте положение точки C относительно AB.'
    },
    'skew-proof': {
      parallel: 'AB параллельна DC. Сравните CC₁ с DC в боковой грани.',
      intersecting: 'Общая точка могла бы быть только в основании. Проверьте, лежит ли C на AB.'
    },
    endpoints: {
      ad: 'A лежит на AB, но D не принадлежит CC₁. Какое ребро основания подходит к CC₁?',
      cd: 'C лежит на CC₁, но D не принадлежит AB. Найдите на AB конец отрезка с другим концом в C.'
    },
    'common-perpendicular': {
      diagonal: 'BC — ребро. Объясните, что показывают два прямых угла при его концах.',
      bisector: 'Биссектриса делит один угол пополам. Здесь BC образует по прямому углу с двумя прямыми.'
    }
  };

  function numericMistake(step, value) {
    const id = step.fields[0].id, p = lesson.params;
    if (!/^[−-]?\d+(?:[.,]\d+)?$/.test(value)) {
      return 'Запишите одно число без единиц измерения. Для десятичной дроби подойдёт запятая или точка.';
    }
    const x = Number(value.replace('−', '-').replace(',', '.'));
    switch (id) {
      case 'side-ratio':
        if (x === 2) return 'Получилось AB/MN. Поставьте длину меньшего отрезка в числитель.';
        if (x === .25) return 'Вы взяли отношение площадей. Сравните только длины MN и AB.';
        break;
      case 'area-ratio':
        if (x === .5) return 'Это отношение длин. Во столько же раз меняется и высота. Учтите оба множителя в формуле площади.';
        if (x === 4) return 'Это отношение площади ABC к площади MNP. Поменяйте местами числитель и знаменатель.';
        break;
      case 'base-area':
        if (x === p.ab * p.ac) return 'Получилась площадь прямоугольника со сторонами AB и AC. Какую его часть занимает треугольник ABC?';
        if (x === p.sectionArea) return 'Это площадь сечения. Сейчас нужны полные длины катетов AB и AC.';
        break;
      case 'section-area':
        if (x === p.baseArea) return 'Это площадь ABC. Примените найденное отношение площадей.';
        if (x === p.baseArea / 2) return 'Уменьшили площадь как длину. Во сколько раз уменьшились оба катета по отдельности?';
        break;
      case 'diagonal-square':
        if (x === p.baseDiagonal) return 'Длина AC найдена верно. Сейчас нужен её квадрат.';
        if (x === p.ab + p.ad) return 'Сложены сами рёбра. Сначала возведите каждое в квадрат.';
        break;
      case 'diagonal':
        if (x === p.baseDiagonal ** 2) return 'Это квадрат AC. Найдите положительный корень из него.';
        if (x === p.ab || x === p.ad) return 'Это сторона основания. Используйте найденный квадрат его диагонали.';
        break;
      case 'angle-degrees':
      case 'dihedral-degrees':
        if (x === 90) return 'Прямой угол уже известен. Найдите острый угол по его тангенсу.';
        if (x === 30 && p.angle === 60) return 'Тангенс 30° равен √3/3. У вас √3. Какой острый угол имеет тангенс больше единицы?';
        if (x === 1) return 'В ответе нужны градусы. Найдите острый угол с полученным тангенсом.';
        break;
      case 'center-side':
        if (x === p.side) return 'Это сторона квадрата. OM — средняя линия треугольника ABD. Как она связана с AD?';
        break;
      case 'dot-bd':
      case 'dot-ba1':
        if (x === 2 * p.a) return 'Проверьте знак первой координаты. Из координат конца вектора нужно вычесть координаты B.';
        break;
      case 'h-coordinate':
        if (x === p.a / 2) return 'Вы взяли середину отрезка. Для центра тяжести треугольника учтите все три вершины.';
        if (x === p.a) return 'Это длина ребра. Найдите среднее арифметическое первых координат трёх вершин B, D и A₁.';
        break;
      case 'height-divisor':
        if (x === .5) return 'Такова доля MP от SO. Требуется обратное отношение SO/MP.';
        break;
      case 'm-height':
        if (x === p.heightS) return 'Это высота большой пирамиды SO. Нужна высота из точки M — середины SA.';
        break;
      case 'first-right-angle':
      case 'second-right-angle':
        if (x === 180) return 'Таков развёрнутый угол. Здесь встречаются соседние стороны прямоугольной грани.';
        break;
      case 'distance-square':
        if (x === p.distance) return 'Вы уже нашли длину BC. Для этого шага возведите её в квадрат.';
        if (x === p.diagonal ** 2 + p.a ** 2) return 'Гипотенуза AC уже дана. Выразите квадрат катета из равенства AC² = AB² + BC².';
        break;
      case 'skew-distance-answer':
        if (x === p.distance ** 2) return 'Получен квадрат BC. Извлеките корень, чтобы перейти к длине.';
        if (x === p.h) return 'Это длина бокового ребра AA₁. Расстояние измеряется вдоль общего перпендикуляра BC.';
        break;
    }
    return 'Проверьте вычисление. ' + step.hint;
  }

  function explainAttempt(step, answers) {
    const field = step.fields[0], value = answers?.[field.id]?.trim();
    if (!value) return field.kind === 'choice' ? 'Сначала выберите одно утверждение.' : 'Сначала введите число.';
    if (field.kind === 'number') return numericMistake(step, value);
    return mistakes[field.id]?.[value] || step.hint;
  }

  // Canonical decimal values preserve the shared checker and saved answer format.
  // Convert only the exact ratios in these exercises, without rounding.
  const degreeFields = new Set(['angle-degrees', 'dihedral-degrees', 'first-right-angle', 'second-right-angle']);
  document.getElementById('form').addEventListener('submit', () => {
    const input = document.querySelector('#fields input[type=text]:enabled');
    if (!input) return;
    const id = input.dataset.field;
    let value = input.value.trim();
    if (degreeFields.has(id)) value = value.replace(/^(\d+(?:[.,]\d+)?)\s*°$/, '$1');
    if (id === 'side-ratio' || id === 'area-ratio') {
      value = value.replace(/^([.,]\d+)$/, '0$1');
      const pair = value.match(/^(\d{1,9})\s*\/\s*(\d{1,9})$/);
      if (pair && Number(pair[2]) && 4 * pair[1] % pair[2] === 0) {
        value = String(Number(pair[1]) / Number(pair[2])).replace('.', ',');
      }
    }
    if (value !== input.value) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }, true);

  const keepConstruction = new Set(['cd-perpendicular', 'side-altitude', 'base-altitude', 'normal-section',
    'foot-reason', 'base-perpendicular', 'first-right-angle', 'second-right-angle']);
  // Let the common engine persist its usual schema. A pupil returning from
  // the board, a refresh or another tab sees the same local explanation.
  function update() {
    const state = window.__atanasyanLesson.getState();
    const index = Math.min(state.step, lesson.steps.length - 1);
    const step = lesson.steps[index];
    if (state.step === index && state.feedback.kind === 'wrong' && !state.solved.includes(index)) {
      const text = explainAttempt(step, state.answers[index]);
      const feedback = document.getElementById('feedback');
      if (feedback.textContent !== text) feedback.textContent = text;
    }
    // A textual hint may call out a face. Leave the right angle unmarked
    // until the pupil has justified the perpendicular or the foot.
    const reveal = state.solved.includes(index) || (state.helps.includes(index) && !keepConstruction.has(step.fields[0].id));
    const view = (!reveal && step.promptView) || step.modelView || 'neutral';
    if (view !== lastView) {
      viewer.setView(view);
      lastView = view;
    }
  }

  const observer = new MutationObserver(update);
  observer.observe(document.getElementById('step-count'), { childList: true });
  observer.observe(document.getElementById('hint-text'), { attributes: true, attributeFilter: ['hidden'] });
  update();
  window.addEventListener('pagehide', event => {
    if (!event.persisted) {
      observer.disconnect();
      viewer.destroy();
    }
  });
})();
