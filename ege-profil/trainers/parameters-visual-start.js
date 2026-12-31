(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const scenes = [
    {
      name: 'Прямая', range: [-1, 4], start: 2, answer: 1,
      box: [-1, 5, -1, 4],
      question: 'При каких a уравнение |x² − 4x + 3| = a имеет ровно три различных корня?',
      prompt: 'Двигай горизонтальную прямую. Следи за тем, где две точки превращаются в одну.',
      hint: 'Мысленно проведи ось симметрии через середину между изломами. Где может лежать точка без пары?',
      errors: {
        0: 'На оси Ox два излома. Что будет с внутренними ветвями, если поднять прямую?',
        '-1': 'Ты нашёл высоту вершины до отражения. Куда её переносит модуль?',
        3: 'На этой высоте видны только внешние ветви. Опусти прямую до касания внутренней дуги.'
      },
      proof: ['Положим t = x − 2. Уравнение |t² − 1| = a симметрично относительно t = 0.',
        'Ненулевые корни образуют пары. Для трёх корней нужен t = 0, значит a = 1.',
        'При a = 1 получаем t² = 0 или t² = 2. Три корня x = 2, 2 − √2, 2 + √2.'],
      draw(g, a) {
        // Quadratic Bézier segments reproduce the parabola exactly, including both cusps.
        g.path('M -1 8 Q 0 2 1 0 Q 2 2 3 0 Q 4 2 5 8');
        g.path('M -2 ' + a + ' H 6', true);
        if (a < 0) return [];
        const xs = [1 + a];
        if (a > 0 && a <= 1) xs.push(1 - a);
        return xs.flatMap(v => v === 0 ? [[2, a]] : [[2 - Math.sqrt(v), a], [2 + Math.sqrt(v), a]]);
      }
    }, {
      name: 'Окружность', range: [.1, 7], start: 3, answer: 4,
      box: [-8, 8, -7, 7],
      question: 'При каком a > 0 система x² + y² = a², 3x + 4y = 20 имеет единственное решение?',
      prompt: 'Меняй радиус окружности. Сколько общих точек у неё с прямой до и после касания?',
      hint: 'Опусти перпендикуляр из центра на прямую. Сравни его длину с радиусом.',
      errors: {16: 'В правой части стоит a². В ответе нужен радиус. Каким действием его получить?',
        5: 'До точки (0; 5) действительно пять единиц. Перпендикулярен ли этот радиус прямой?'},
      proof: ['Единственная общая точка означает касание. Радиус равен расстоянию от центра до прямой.',
        'От (0; 0) до 3x + 4y − 20 = 0 расстояние равно |−20| / √(3² + 4²) = 4.',
        'При 0 < a < 4 пересечений нет, при a > 4 их два. Подходит только a = 4.'],
      draw(g, a) {
        g.path('M -12 14 L 12 -4');
        g.circle(a);
        if (a < 4) return [];
        const d = Math.sqrt(a * a - 16);
        return (d ? [d, -d] : [0]).map(t => [2.4 + .8 * t, 3.2 - .6 * t]);
      }
    }, {
      name: 'Наклон', range: [-.5, 3], start: 1, answer: 2,
      box: [-3, 6, -1, 7],
      question: 'Найди наибольшее a, при котором прямая y = a(x + 2) пересекает отрезок A(1; 6)B(4; 3).',
      prompt: 'Поверни прямую вокруг P(−2; 0). Какой из концов отрезка она покинет последним при увеличении a?',
      hint: 'Для обеих крайних точек вычисли отношение подъёма к горизонтальному смещению от P.',
      errors: {6: 'Отсчитай горизонтальный шаг до A от x = −2. Что должно стоять в знаменателе наклона?',
        '0.5': 'Прямая проходит через B. Останется ли пересечение, если немного увеличить наклон?'},
      proof: ['Для каждой точки отрезка y = 7 − x и 1 ≤ x ≤ 4.',
        'Наклон a = (7 − x)/(x + 2) = 9/(x + 2) − 1 убывает на этом отрезке.',
        'При x = 4 получаем 0,5, при x = 1 получаем 2. Максимум a = 2 достигается в A.'],
      draw(g, a) {
        g.path('M -5 ' + (-3 * a) + ' L 8 ' + (10 * a), true);
        g.path('M 1 6 L 4 3');
        g.label(1, 6, 'A'); g.label(4, 3, 'B'); g.label(-2, 0, 'P');
        if (a < .5 || a > 2) return [];
        const x = 9 / (a + 1) - 2;
        return [[x, 7 - x]];
      }
    }
  ];

  function plot(scene, a) {
    const [l, r, b, t] = scene.box;
    const k = Math.min(352 / (r - l), 248 / (t - b));
    const ox = 200 - k * (l + r) / 2, oy = 146 + k * (t + b) / 2;
    const X = x => ox + k * x, Y = y => oy - k * y;
    let grid = '', shapes = '', labels = '';
    const tick = (x, y, value) => '<text x="' + x + '" y="' + y + '" font-size="15" text-anchor="middle" fill="#2a443c">' + value + '</text>';
    for (let i = l; i <= r; i++) {
      grid += 'M ' + X(i) + ' ' + Y(b) + ' V ' + Y(t);
      if (k > 20 || i % 2 === 0) labels += tick(X(i) - (i ? 0 : 9), oy + 17, i);
    }
    for (let j = b; j <= t; j++) {
      grid += 'M ' + X(l) + ' ' + Y(j) + ' H ' + X(r);
      if (j && (k > 20 || j % 2 === 0)) labels += tick(ox - 13, Y(j) + 5, j);
    }
    const graph = {
      path(d, moving) { shapes += '<path d="' + d + '" stroke="' + (moving ? '#ba4c0c' : '#185487') + '" stroke-width="3" vector-effect="non-scaling-stroke"/>'; },
      circle(radius) { shapes += '<circle r="' + radius + '" stroke="#ba4c0c" stroke-width="3" vector-effect="non-scaling-stroke"/>'; },
      label(x, y, name) { labels += tick(X(x) + 12, Y(y) - 8, name); }
    };
    const points = a === undefined ? [] : scene.draw(graph, a);
    const svg = '<path d="' + grid + '" stroke="#cedbd5"/><path d="M 10 ' + oy + ' H390 l-7 -4 m7 4 l-7 4 M ' + ox + ' 283 V7 l-4 7 m4 -7 l4 7" stroke="#667971" fill="none"/>' +
      tick(386, oy - 10, 'x') + tick(ox + 13, 14, 'y') +
      '<g transform="translate(' + ox + ' ' + oy + ') scale(' + k + ' ' + (-k) + ')" fill="none">' + shapes + '</g>' +
      labels + points.map(([x,y]) => '<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="5" stroke="white" stroke-width="1.5" fill="#005b37"/>').join('');
    return {svg, count: points.length};
  }

  const query = new URLSearchParams(location.search);
  const slider = $('slider'), answer = $('answer');
  let current;
  function draw() {
    const a = Number(slider.value);
    const graph = plot(scenes[current], a);
    $('a').value = String(a).replace('.', ',');
    $('plot').innerHTML = graph.svg;
    $('count').textContent = 'Общих точек — ' + graph.count;
  }
  function open(i) {
    current = i;
    const scene = scenes[i];
    [...$('choices').children].forEach((btn, n) => btn.setAttribute('aria-pressed', String(n === i)));
    $('question').textContent = scene.question;
    $('prompt').textContent = scene.prompt;
    $('support').open = false;
    $('support').querySelector('p').textContent = scene.hint;
    [slider.min, slider.max] = scene.range;
    slider.value = scene.start;
    answer.value = '';
    $('proof').hidden = true;
    $('result').textContent = '';
    draw();
  }
  scenes.forEach((scene, i) => {
    const btn = document.createElement('button');
    btn.textContent = (i + 1) + '. ' + scene.name;
    btn.onclick = () => {
      query.set('scene', i + 1);
      history.replaceState(null, '', '?' + query);
      open(i);
    };
    $('choices').append(btn);
    $('paper').insertAdjacentHTML('beforeend', '<section><svg viewBox="0 0 400 292">' + plot(scene).svg +
      '</svg><div><p>' + (i + 1) + '. ' + scene.question + '</p>' + '<div class="write"></div>'.repeat(4) + '</div></section>');
  });
  slider.oninput = draw;
  answer.oninput = () => { $('result').textContent = ''; $('proof').hidden = true; };
  document.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const scene = scenes[current];
    const raw = answer.value.trim().replace('−','-').replace(',','.');
    const value = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ? Number(raw) : NaN;
    const ok = value === scene.answer;
    $('proof').hidden = !ok;
    $('result').className = 'feedback ' + (ok ? 'success' : 'error');
    if (!ok) {
      $('result').textContent = !Number.isFinite(value) ? 'Введи число, например 1,5.' :
        scene.errors[value] || (current === 1 && value <= 0 ? 'Радиус должен быть положительным. Проверь знак.' : scene.hint);
      return;
    }
    slider.value = value;
    draw();
    $('result').textContent = 'Верно. Запиши, почему других ответов нет.';
    $('proof').querySelector('ol').innerHTML = scene.proof.map(line => '<li>' + line + '</li>').join('');
    const last = current === scenes.length - 1;
    $('next').href = last ? '../part-two/index.html#fipi/2027/18' : '?scene=' + (current + 2);
    $('next').textContent = last ? 'Решить №18 целиком' : 'Следующий график →';
  };
  open(/^[123]$/.test(query.get('scene')) ? Number(query.get('scene')) - 1 : 0);
})();
