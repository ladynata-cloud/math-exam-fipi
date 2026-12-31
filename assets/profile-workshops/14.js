// Orthogonal projection onto a chosen face of a rectangular box.
export const lesson = {
  title: 'Одна диагональ, разные углы',
  goal: 'Научимся строить проекцию отрезка, доказывать выбор угла и находить по этому углу длину ребра.',
  experiment: {
    intro: 'В прямоугольном параллелепипеде проведена оранжевая диагональ AC₁. Предскажи, с какой гранью она образует больший угол. Переключай грани и сравни треугольники в масштабе.',
    ask: 'С какой плоскостью диагональ AC₁ образует больший угол?',
    options: ['С боковой гранью ADD₁A₁', 'С основанием ABCD', 'Углы равны'],
    correct: 1,
    feedback: [
      'На боковой грани проекция длиннее. Разверни треугольник и посмотри, насколько близко к проекции проходит диагональ.',
      'Гипотенуза AC₁ одна и та же. Напротив угла с основанием лежит катет длины 12, а с боковой гранью — длины 4. Первый угол больше.',
      'Наклон зависит от выбора плоскости. Сравни расстояния от C₁ до двух граней при одной и той же длине AC₁.'
    ],
    hint: 'Включи «Треугольник в масштабе» и переключи грань. Следи за углом при A между диагональю и её проекцией.'
  },
  guided: {
    critique: [
      '«Ребро CC₁ перпендикулярно BC, а BC лежит в основании. Значит, CC₁ перпендикулярно основанию».',
      'Справедлив ли такой вывод для любой прямой вместо CC₁? Найди на том же чертеже контрпример и дополни доказательство.',
      'Прямая CD тоже перпендикулярна BC, хотя целиком лежит в основании. Поэтому одной прямой недостаточно. Укажи ещё CC₁ ⟂ CD и объясни, что BC и CD пересекаются в C. Теперь можно применить признак.'
    ],
    recall: [
      'Что такое проекция и как увидеть угол?',
      'Представь, что из каждой точки отрезка опускают перпендикуляр на стол. Следы концов соединяют прямой линией. Это ортогональная проекция отрезка. Точка, уже лежащая на столе, остаётся на месте.',
      'Положи карандаш на стол и подними один его конец. Чем выше этот конец, тем короче проекция. Угол между карандашом и проекцией показывает его наклон к столу.',
      'В образовавшемся прямоугольном треугольнике карандаш — гипотенуза. Длина гипотенузы в квадрате равна сумме квадратов катетов. Синус угла наклона равен отношению высоты поднятого конца к длине карандаша.'
    ],
    problem: [
      'В прямоугольном параллелепипеде ABCDA₁B₁C₁D₁ даны AB = 4, BC = 3, CC₁ = 12.',
      'а) Докажи, что угол между AC₁ и основанием ABCD равен ∠C₁AC.',
      'б) Найди синус этого угла.'
    ],
    steps: [
      {
        ask: 'Какие две прямые в основании позволяют доказать, что CC₁ перпендикулярно всей плоскости ABCD?',
        options: ['Достаточно одной BC', 'BC и AD', 'BC и CD'],
        correct: 2,
        feedback: [
          'Даже лежащая в основании прямая CD перпендикулярна BC. Одного прямого угла недостаточно.',
          'У BC и AD одно направление. Найди в основании второе направление через C.',
          'Боковые грани — прямоугольники. Поэтому CC₁ ⟂ BC и CC₁ ⟂ CD. Эти две прямые пересекаются в C. По признаку перпендикулярности прямой и плоскости CC₁ ⟂ (ABCD).'
        ],
        hint: 'Вспомни признак. Прямая должна быть перпендикулярна двум пересекающимся прямым плоскости. Какие рёбра основания встречаются в C?'
      },
      {
        ask: 'Ортогональная проекция точки — основание перпендикуляра, опущенного из неё на плоскость. Какой отрезок получится, если спроектировать оба конца AC₁ на основание и соединить их?',
        options: ['AC', 'CC₁', 'AB'],
        correct: 0,
        feedback: [
          'A уже в основании и остаётся на месте. Из C₁ перпендикуляр приходит в C. Проекция отрезка AC₁ — отрезок AC.',
          'По CC₁ мы опускаем точку C₁. У самой проекции оба конца должны лежать в основании.',
          'В точку B вдоль бокового ребра попадает B₁. Проверь верхний конец диагонали AC₁.'
        ],
        hint: 'Отметь неподвижный конец диагонали. От второго конца пройди по ребру, перпендикулярному основанию.'
      },
      {
        ask: 'Угол наклонной прямой с плоскостью — острый угол между прямой и её проекцией. Какие лучи его образуют?',
        options: ['C₁A и C₁C', 'AC₁ и AC', 'CA и CC₁'],
        correct: 1,
        feedback: [
          'Это угол с перпендикуляром. В прямоугольном треугольнике он дополняет искомый угол до 90°.',
          'Общая точка диагонали и её проекции — A. Лучи AC₁ и AC образуют ∠C₁AC. Так завершается доказательство пункта а).',
          'Перпендикуляр CC₁ образует с AC прямой угол. Найди пару лучей, в которую входит сама наклонная.'
        ],
        hint: 'Найди общую точку отрезка и его проекции. Оба луча начинаются в ней.'
      },
      {
        ask: 'Для пункта б) нужна длина диагонали AC₁. Сначала найди длину её проекции AC в основании.',
        options: ['7', '25', '5'],
        correct: 2,
        feedback: [
          '7 — длина пути из A в C через B по двум рёбрам. Сравни этот путь с диагональю.',
          'Это AC². Чтобы найти длину, извлеки квадратный корень.',
          'В прямоугольном треугольнике ABC по теореме Пифагора AC² = 4² + 3² = 25. Значит, AC = 5.'
        ],
        hint: 'В основании возьми треугольник ABC. Какая сторона лежит напротив прямого угла B?'
      },
      {
        ask: 'Какова теперь длина гипотенузы AC₁ в треугольнике ACC₁?',
        options: ['13', '17', '√119'],
        correct: 0,
        feedback: [
          'CC₁ перпендикулярно всему основанию, поэтому CC₁ ⟂ AC. Из AC₁² = 5² + 12² = 169 получаем AC₁ = 13.',
          'Ты сложил длины двух катетов. По теореме Пифагора складывают квадраты их длин.',
          'При вычитании 12² − 5² получился бы квадрат катета. Проверь, какая сторона здесь самая длинная.'
        ],
        hint: 'Отрезок CC₁ перпендикулярен прямой AC в основании. Запиши теорему Пифагора для угла при C.'
      },
      {
        ask: 'Синус острого угла — отношение противолежащего катета к гипотенузе. Чему равен sin ∠C₁AC?',
        options: ['5/13', '12/13', '12/5'],
        correct: 1,
        feedback: [
          'AC прилежит к углу при A. Отношение AC к AC₁ даёт косинус.',
          'Напротив угла при A лежит CC₁. Делим его длину на длину гипотенузы AC₁ и получаем 12/13.',
          '12/5 — тангенс. Для синуса в знаменателе нужна гипотенуза. Синус острого угла меньше единицы.'
        ],
        hint: 'Закрой пальцем вершину A. Какой катет не касается этой вершины?'
      }
    ],
    solution: [
      'а) Боковые грани BCC₁B₁ и CDD₁C₁ — прямоугольники. Поэтому CC₁ ⟂ BC и CC₁ ⟂ CD. Прямые BC и CD пересекаются в C и лежат в основании. По признаку перпендикулярности прямой и плоскости CC₁ ⟂ (ABCD).',
      'Точка C₁ проектируется в C, а A лежит в основании. Следовательно, ортогональная проекция AC₁ на основание — AC. По определению искомый угол равен ∠C₁AC.',
      'б) В прямоугольном треугольнике ABC по теореме Пифагора AC² = 4² + 3² = 25. Так как CC₁ ⟂ AC, получаем AC₁² = AC² + CC₁² = 25 + 144 = 169. Тогда AC₁ = 13.',
      'В прямоугольном треугольнике ACC₁ имеем sin ∠C₁AC = CC₁ / AC₁ = 12/13.'
    ]
  },
  independent: {
    problem: [
      'В прямоугольном параллелепипеде ABCDA₁B₁C₁D₁ даны AB = 4, BC = 3, CC₁ = 12. Теперь рассматриваем грань ABB₁A₁.',
      'а) Построй ортогональную проекцию AC₁ на плоскость этой грани. Докажи, что построение верно.',
      'б) Найди синус угла между AC₁ и плоскостью ABB₁A₁.'
    ],
    label: 'Синус угла с гранью ABB₁A₁',
    answer: '3/13',
    mistakes: {
      '12/13': 'Таков синус угла с нижним основанием. Проверь, приводит ли ребро CC₁ из точки C₁ на грань ABB₁A₁.',
      '4/13': 'Расстояние 4 отделяет C₁ от грани ADD₁A₁. Проследи, какое ребро из C₁ идёт к грани ABB₁A₁.',
      '3/12': 'В знаменателе длина бокового ребра. Найди в своём прямоугольном треугольнике гипотенузу.',
      '3': 'Это длина перпендикуляра. Какая ещё длина нужна для синуса?',
      '13': 'Это длина диагонали тела. Синус острого угла меньше единицы.'
    },
    hints: [
      'A уже лежит на нужной грани. Из C₁ пройди по ребру до этой грани. Где закончится путь?',
      'В точке B₁ найди два пересекающихся ребра грани ABB₁A₁. Объясни, почему каждое перпендикулярно B₁C₁.',
      'Проведи AB₁. В треугольнике AB₁C₁ вырази синус угла при A. Гипотенузу можно найти за два применения теоремы Пифагора.'
    ],
    solution: [
      'а) Верхняя и боковая грани — прямоугольники, поэтому B₁C₁ ⟂ B₁A₁ и B₁C₁ ⟂ B₁B. Прямые B₁A₁ и B₁B пересекаются в B₁ и лежат в плоскости ABB₁A₁. Значит, B₁C₁ перпендикулярно этой плоскости.',
      'Точка C₁ проектируется в B₁, а A остаётся на месте. Соединим A и B₁. Отрезок AB₁ — искомая проекция, поэтому угол диагонали с гранью равен ∠C₁AB₁.',
      'б) В прямоугольнике ABB₁A₁ получаем AB₁² = AB² + BB₁² = 4² + 12² = 160. Так как B₁C₁ ⟂ AB₁ и B₁C₁ = BC = 3, по теореме Пифагора AC₁² = 160 + 9 = 169.',
      'В треугольнике AB₁C₁ имеем sin ∠C₁AB₁ = B₁C₁ / AC₁ = 3/13.'
    ],
    checklist: [
      'Обосновал ли я перпендикулярность B₁C₁ грани ABB₁A₁ с помощью двух пересекающихся прямых?',
      'Показал ли я, куда проектируются оба конца AC₁ и где находится вершина искомого угла?',
      'Объяснил ли я, почему треугольник AB₁C₁ прямоугольный и как получена длина AC₁?',
      'Взял ли я для синуса катет, лежащий напротив угла при A, и гипотенузу?'
    ]
  },
  transfer: {
    problem: [
      'В прямоугольном параллелепипеде ABCDA₁B₁C₁D₁ даны AB = 9 и BC = 12. Синус угла между AC₁ и плоскостью ABCD равен 4/5.',
      'а) Докажи, что длина AC составляет 3/5 длины AC₁.',
      'б) Найди высоту CC₁.'
    ],
    label: 'Длина ребра CC₁',
    answer: '20',
    mistakes: {
      '12': 'Если умножить AC на 4/5, получится 12. Проверь, какая сторона в определении синуса стоит в знаменателе.',
      '25': 'Ты нашёл длину диагонали тела. Вернись к отношению, которое задаёт синус.',
      '15': 'Это длина диагонали основания. Используй результат пункта а), чтобы сначала найти AC₁.',
      '400': 'Это квадрат высоты. Чему равна сама длина?'
    },
    hints: [
      'Опусти из C₁ перпендикуляр на основание. Укажи угол с данным синусом в полученном прямоугольном треугольнике.',
      'Вырази AC / AC₁ через косинус. Используй равенство sin² α + cos² α = 1 и объясни выбор знака.',
      'Найди длину AC в основании. По доказанному отношению восстанови AC₁, затем используй данный синус.'
    ],
    solution: [
      'а) Ребро CC₁ перпендикулярно пересекающимся прямым BC и CD прямоугольных граней, поэтому CC₁ ⟂ (ABCD). Проекция C₁ — точка C, а A лежит в основании. Следовательно, угол между AC₁ и основанием равен α = ∠C₁AC.',
      'В треугольнике ACC₁ угол C прямой. Тогда AC / AC₁ = cos α. Угол α острый, поэтому cos α положителен. Из cos² α = 1 − (4/5)² = 9/25 получаем AC / AC₁ = 3/5.',
      'б) По теореме Пифагора AC = √(9² + 12²) = 15. Тогда AC₁ = 15 · 5/3 = 25. Из sin α = CC₁ / AC₁ следует CC₁ = 25 · 4/5 = 20.'
    ],
    checklist: [
      'Доказал ли я, что AC — проекция AC₁ на основание и данный угол находится при A?',
      'Обосновал ли я отношение AC / AC₁ = 3/5, включая выбор положительного значения?',
      'Показал ли я вычисление AC и переход от проекции к длине диагонали тела?',
      'Нашёл ли я именно высоту и проверил ли отношение CC₁ / AC₁?'
    ]
  },
  links: [
    {label: 'Ещё один угол с основанием', href: '/ege-profil/part-two/#task/p2-15-line-plane-2/independent'},
    {label: 'Как доказать перпендикулярность наклонной', href: '/ege-profil/part-two/#task/p2-15-projection-1/guided'}
  ]
};

const ink = '#142e42', green = '#06665c', orange = '#b85219';
function svg(label, drawing) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 240" role="img" aria-label="${label}"
      fill="none" stroke-linecap="round" stroke-linejoin="round" text-anchor="middle"
      font-family="system-ui, sans-serif" font-size="17">${drawing}</svg>`;
}
const label = (x, y, value) => `<text x="${x}" y="${y}" fill="${ink}">${value}</text>`;
const line = (d, color = ink, width = 2, dash = '') =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const square = (name, d) => `<path data-right-angle="${name}" d="${d}" stroke="${ink}" stroke-width="1.75"/>`;
const fill = d => `<path d="${d}Z" fill="${green}" fill-opacity=".12"/>`;

// Project the two inner edges of each right-angle mark with the same map as the box.
function box(face, showProjection, reverse = false) {
  const [a, b, h] = reverse ? [9, 12, 20] : [4, 3, 12];
  const points = {A:[0,0,0], B:[a,0,0], C:[a,b,0], D:[0,b,0]};
  for (const [k, [x, y]] of Object.entries(points)) points[k + '₁'] = [x, y, h];
  // A shallower view keeps the projection on the front face apart from AC₁.
  const front = face === 'front';
  const project = ([x, y, z]) => front
    ? [68 + 90*x/a + 72*y/b, 210 - 28*y/b - 154*z/h]
    : [68 + 104*x/a + 54*y/b, 210 - 48*y/b - 144*z/h];
  const path = (...names) => 'M' + names.map(k => project(points[k])).join('L');
  function corner(first, vertex, last, size) {
    const p = points[vertex];
    function edge(key) {
      const v = points[key].map((x, i) => x - p[i]);
      return v.map(t => size*t/Math.hypot(...v));
    }
    const u = edge(first), v = edge(last);
    const at = (...offsets) => project(p.map((x, i) => offsets.reduce((sum, d) => sum + d[i], x)));
    return square(first + vertex + last, `M${at(u)}L${at(u,v)}L${at(v)}`);
  }

  const plane = {base:['A','B','C','D'], side:['A','D','D₁','A₁'], front:['A','B','B₁','A₁']}[face];
  const foot = front ? 'B₁' : face === 'side' ? 'D₁' : 'C';
  const description = (reverse ? 'AB = 9, BC = 12. ' : 'AB = 4, BC = 3, CC₁ = 12. ') +
    'Диагональ AC₁ и грань ' + plane.join('') + '.' +
    (showProjection ? ' Проекция диагонали — A' + foot + '.' : '');
  const s = reverse ? 1.8 : 0.72;
  return svg(description,
    fill(path(...plane)) +
    line(path('A','D','C') + path('D','D₁'), ink, 1.6, '4 5') +
    line(path('A','B','C','C₁','D₁','A₁','A') + path('A₁','B₁','C₁') + path('B','B₁'), green) +
    corner('A','B','C', s) + corner('A','A₁','B₁', s) +
    (showProjection ?
      line(path('A', foot), green, 3.5, '8 4') + line(path(foot, 'C₁'), ink, 3) +
      corner('A', foot, 'C₁', reverse ? 2 : 1) : '') +
    line(path('A','C₁'), orange, 3.5, '9 4') +
    label(52, 220, 'A') + label(front ? 161 : 182, 232, 'B') + label(244, front ? 189 : 169, 'C') +
    label(front ? 126 : 139, front ? 175 : 156, 'D') + label(47, front ? 62 : 72, 'A₁') +
    label(front ? 171 : 155, front ? 40 : 57, 'B₁') + label(247, front ? 34 : 25, 'C₁') +
    label(front ? 134 : 102, front ? 20 : 24, 'D₁') + label(118, 232, a) +
    label(214, front ? 215 : 208, b) + label(246, 102, reverse ? '?' : h));
}

export function diagram(stage, showProjection = false) {
  if (stage === 'guided') return box('base', showProjection);
  if (stage === 'independent') return box('front', showProjection);
  if (stage === 'transfer') return box('base', showProjection, true);
  return '';
}

// Show the construction only after it has been justified or the worked solution is open.
export function bindDiagram(screen, key) {
  const pad = screen.querySelector('.pw-pad');
  const model = screen.querySelector('.pw-model');
  function update() {
    const established = key === 'guided' && screen.querySelectorAll('.pw-steps .pw-done:nth-child(-n+2)').length === 2;
    pad.innerHTML = diagram(key, model.open || established);
  }
  model.addEventListener('toggle', update);
  if (key === 'guided') screen.querySelector('.pw-current').addEventListener('click', update);
}

// Hold A, the horizontal ray and the scale fixed when the chosen plane changes.
function triangle(face) {
  const base = face === 'base', foot = base ? 'C' : 'D₁';
  const length = Math.hypot(4, 3, 12), rise = base ? 12 : 4;
  const run = Math.sqrt(length**2 - rise**2);
  const x = 56 + 13*run, y = 205 - 13*rise;
  return svg(`Прямоугольный треугольник A${foot}C₁. Угол наклона при A. Перпендикуляр ${foot}C₁ длины ${rise}.`,
    fill(`M56 205H${x}V${y}`) +
    line(`M56 205H${x}`, green, 3.5) + line(`M${x} 205V${y}`, ink, 3) +
    line(`M56 205L${x} ${y}`, orange, 3.5) +
    square('A'+foot+'C₁', `M${x-12} 205v-12h12`) +
    line(`M92 205A36 36 0 0 0 ${56 + 36*run/length} ${205 - 36*rise/length}`, orange, 2.5) +
    label(40, 211, 'A') + label(x, 229, foot) + label(x, y-10, 'C₁') +
    label(x+20, (205+y)/2+6, rise));
}

export function mountExperiment(root) {
  root.innerHTML = `<div data-box></div>
    <div class="pw-controls" role="group" aria-label="Выбери плоскость проекции">
      <button type="button" data-face="base">Основание ABCD</button>
      <button type="button" data-face="side">Грань ADD₁A₁</button>
    </div>
    <div class="pw-controls"><button type="button" data-flat>Треугольник в масштабе</button></div>
    <output aria-live="polite"></output>`;
  const view = root.querySelector('[data-box]'), status = root.querySelector('output');
  const buttons = root.querySelectorAll('[data-face]'), toggle = root.querySelector('[data-flat]');
  let face = 'base', flat = false;
  function draw() {
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.face === face)));
    toggle.setAttribute('aria-pressed', String(flat));
    view.innerHTML = flat ? triangle(face) : box(face, true);
    status.textContent = (face === 'base'
      ? 'C₁ попадает в C. Проекция — AC. Длина перпендикуляра CC₁ равна 12.'
      : 'C₁ попадает в D₁. Проекция — AD₁. Длина перпендикуляра D₁C₁ равна 4.') +
      (flat ? ' Дуга при A отмечает угол наклона.' : ' Положение A не меняется.');
  }
  buttons.forEach(b => b.addEventListener('click', () => { face = b.dataset.face; draw(); }));
  toggle.addEventListener('click', () => { flat = !flat; draw(); });
  draw();
}
