// A model is a rehearsal. Only the course can record an attempt at a problem.
(function (root) {
  'use strict';

  const models = {
    5: { lesson: 'g5-volume', min: 3, max: 6, start: 3, step: 3, draw: cubes,
      values: edge => ({ edge, layer: edge ** 2, volume: edge ** 3 }) },
    6: { lesson: 'g6-percent', min: 0, max: 50, start: 0, step: 5, draw: prices,
      values(percent) {
        const initial = 400, discount = initial * percent / 100, sale = initial - discount;
        const increase = sale * percent / 100;
        return { percent, initial, discount, sale, increase, final: sale + increase };
      } },
    7: { lesson: 'g7-data', min: 14, max: 29, start: 14, step: 1, draw: bars,
      values(last) {
        const series = [6, 8, 10, 12, last];
        return { series, last, mean: series.reduce((a, b) => a + b) / series.length, median: series[2] };
      } },
    8: { lesson: 'g8-pythagoras', min: 2, max: 5, start: 3, step: 1, draw: rearrangement,
      values: a => ({ a, b: 7 - a, area: a ** 2 + (7 - a) ** 2 }) },
    10: { lesson: 'g10-trig-values', min: 0, max: 360, start: 45, step: 45, draw: sine,
      values: angle => ({ angle, radians: angle * Math.PI / 180 }) }
  };

  // Keep the question open before the first change. The drawing and the
  // explanation share the same numbers, irrespective of the text order.
  const ru = {
    experiment: 'Опыт', restart: 'Сначала', solo: 'Решить задачу самому', repeat: 'Повторить задачу',
    5: {
      title: 'Куб из маленьких кубиков',
      question: 'Удвой ребро правого куба с 3 до 6. Во сколько раз вырастет объём?',
      slider: 'Ребро куба',
      value: ({ edge }) => String(edge),
      describe: ({ edge, volume }) => `Слева 27 кубиков. Справа ребро ${edge}, всего ${volume}.`,
      explain: ({ edge, layer, volume }) => edge === 6
        ? '216 кубиков вместо 27! В каждом слое вчетверо больше кубиков, а слоёв вдвое больше.'
        : `В слое ${edge} × ${edge} = ${layer}. Умножь на число слоёв, получится ${volume}. Сравни с кубом слева.`
    },
    6: {
      title: 'Вернётся ли цена к 400 ₽?',
      question: 'Сначала скидка, затем наценка на тот же процент. Попробуй 25%.',
      slider: 'Скидка и наценка',
      value: ({ percent }) => `${percent}%`,
      money: ({ amount }) => `${amount} ₽`,
      describe: ({ initial, sale, final }) => `Сначала ${initial} ₽, после скидки ${sale} ₽, после наценки ${final} ₽.`,
      explain: ({ discount, increase, sale, percent }) => percent === 0
        ? 'При нулевой скидке цена не меняется. Теперь выбери процент побольше.'
        : `Цена упала на ${discount} ₽, выросла на ${increase} ₽. Почему? Второй раз берём ${percent}% уже от ${sale} ₽.`
    },
    7: {
      title: 'Какой показатель сдвинется?',
      question: 'Подними самый высокий столбик. Что произойдёт со средним и медианой?',
      slider: 'Пятое число',
      value: ({ last }) => String(last),
      mean: ({ mean }) => `Среднее ${mean.toLocaleString('ru-RU')}`,
      median: ({ median }) => `Медиана ${median}`,
      describe: ({ series, mean, median }) => `Числа по порядку — ${series.join(', ')}. Среднее ${mean.toLocaleString('ru-RU')}, медиана ${median}.`,
      explain: ({ last }) => last === 14
        ? 'Обе отметки снова совпали. Попробуй увеличить последнее число ровно на 5.'
        : 'В середине ряда по-прежнему 10. Измени последнее число на 5. На сколько сдвинется среднее?'
    },
    8: {
      title: 'Изменится ли свободная площадь?',
      together: 'Сложить как слева', apart: 'Переложить треугольники',
      same: 'Теперь обе раскладки совпадают. Измени катеты и снова переложи треугольники справа.',
      question: 'Переложи четыре одинаковых треугольника. Сравни светлые участки. Что будет при других катетах?',
      slider: 'Длины катетов',
      value: ({ a, b }) => `a = ${a}, b = ${b}`,
      describe: ({ a, b, folded }) => folded ? 'В обеих раскладках свободен квадрат на гипотенузе.' : `В двух квадратах со стороной 7 лежат прямоугольные треугольники с катетами ${a} и ${b}. Слева свободен квадрат на гипотенузе, справа два квадрата на катетах.`,
      explain: ({ a, b, area }) => `Треугольники переложили. Свободная площадь та же! Значит, c² = ${a}² + ${b}² = ${area}. Почему в центре слева квадрат?`
    },
    10: {
      title: 'Два угла на одной высоте',
      question: 'Угол 45° отмечен кольцом. Найди другой угол с тем же синусом. Следи за высотой точки.',
      slider: 'Угол поворота',
      value: ({ angle }) => `${angle}°`,
      describe: ({ angle }) => `Точка на единичной окружности при угле ${angle}° и точка на графике синуса находятся на одной высоте.`,
      explain: ({ angle }) => {
        if (angle === 135) return 'Точки зеркальны относительно оси y. Одна высота, два угла! sin 135° = sin 45° = √2/2.';
        if (angle === 45) return 'Сохрани высоту и перейди на другую сторону от оси y.';
        if (angle === 90) return 'Вершина волны. Здесь синус равен 1. Где график снова опустится до отметки 45°?';
        return angle % 180 === 0
          ? 'Точка на оси x. Синус равен нулю. Ищи вторую точку выше этой оси.'
          : 'Точка ниже оси x, синус отрицателен. В какой ещё четверти точка будет выше оси x?';
      }
    }
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const label = (x, y, text, cls = '') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle">${esc(text)}</text>`;
  const line = (d, cls = '') => `<path d="${d}" class="${cls}" fill="none"/>`;
  const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

  function cubes({ edge, volume }) {
    // Project all three visible faces with the same three unit vectors.
    function cube(x, n) {
      const grid = list(n, i => line(`M${i} 0V${n}M0 ${i}H${n}`, n === 6 && i === 3 ? 'vd-split' : 'vd-grid'));
      const face = (matrix, cls, mark = '') => `<g class="vd-face" transform="matrix(${matrix})">
        <rect width="${n}" height="${n}" class="${cls}"/>${grid}${mark}</g>`;
      return `<g transform="translate(${x} 145)">
        ${face('-11 -5.5 0 -11 0 0', 'vd-green', line('M.62 0V.62H0', 'vd-corner'))}
        ${face('11 -5.5 0 -11 0 0', 'vd-deep')}
        ${face('11 -5.5 -11 -5.5 0 ' + (-11 * n), 'vd-lime')}
      </g>`;
    }
    const outline = line('M147 46 213 13 279 46V112L213 145 147 112ZM147 46 213 79 279 46M213 79V145', 'vd-guide');
    return (edge < 6 ? outline : '') + cube(55, 3) + cube(213, edge) +
      line('M102 108h22m-6 -6 6 6-6 6', 'vd-axis') +
      label(55, 167, '3 × 3 × 3 = 27') + label(213, 167, `${edge} × ${edge} × ${edge} = ${volume}`);
  }

  function prices({ percent, initial, sale, final }, words) {
    const width = amount => 211 * amount / initial;
    const bar = (amount, y, title, cls) => `<g transform="translate(70 ${y})">
      ${label(-35, 23, title)}<rect width="211" height="36" class="vd-rail"/>
      <rect width="${width(amount)}" height="36" class="${cls}"/>
      ${label(width(amount) / 2, 23, words.money({ amount }), 'vd-white')}</g>`;
    return bar(initial, 14, '100%', 'vd-deep') +
      bar(sale, 70, '−' + percent + '%', 'vd-green') +
      bar(final, 126, '+' + percent + '%', 'vd-green') +
      `<rect x="${70 + width(sale)}" y="126" width="${width(final - sale)}" height="36" class="vd-gold"/>` +
      line(`M281 8V169M${70 + width(sale)} 106V126`, 'vd-guide');
  }

  function bars(values, words) {
    const { series, mean, median } = values;
    const y = value => 125 - 3.8 * value;
    return series.map((n, i) => `<g transform="translate(${18 + i * 58} 0)">
      <rect y="${y(n)}" width="40" height="${125 - y(n)}" rx="3" class="${i === 4 ? 'vd-green' : 'vd-deep'}"/>
      ${label(20, 141, n)}</g>`).join('') +
      line(`M9 ${y(median)}H299`, 'vd-median') +
      line(`M9 ${y(mean)}H299`, 'vd-mean') +
      line('M9 161H35', 'vd-mean') + label(96, 166, words.mean(values)) +
      line('M170 161H196', 'vd-median') + label(250, 166, words.median(values));
  }

  function rearrangement({ a, b, folded }) {
    const A = a * 19, B = b * 19, L = A + B;
    const triangle = (x, y, rotation, cls) => `<g transform="translate(${x} ${y}) rotate(${rotation})">
      <path d="M0 0H${A}L0 ${B}Z" class="${cls}"/>${line('M7 0V7H0', 'vd-corner')}</g>`;
    const outer = `<rect width="${L}" height="${L}" class="vd-lime"/>`;
    const angle = Math.atan2(A, B) * 180 / Math.PI;
    const whole = `${outer}
      ${triangle(0, 0, 0, 'vd-deep')}${triangle(L, 0, 90, 'vd-green')}
      ${triangle(L, L, 180, 'vd-green')}${triangle(0, L, 270, 'vd-deep')}
      <g transform="translate(${A} 0) rotate(${angle})">${line('M7 0V7H0', 'vd-axis')}</g>
      ${label(L / 2, L / 2 + 5, 'c²', 'vd-large')}${label(A / 2, -6, 'a')}${label(A + B / 2, -6, 'b')}
    `;
    const split = `${outer}
      ${triangle(0, 0, 0, 'vd-deep')}${triangle(L, B, 90, 'vd-green')}
      ${triangle(A, B, 180, 'vd-green')}${triangle(A, L, 270, 'vd-deep')}
      ${label(A / 2, B + A / 2 + 5, 'a²', 'vd-large')}${label(A + B / 2, B / 2 + 5, 'b²', 'vd-large')}
      ${label(A / 2, -6, 'a')}${label(A + B / 2, -6, 'b')}
    `;
    return `<g transform="translate(8 23)">${whole}</g>
      ${line('M147 90h14m-6 -6 6 6-6 6', 'vd-axis')}
      <g transform="translate(167 23)">${folded ? whole : split}</g>`;
  }

  function sine({ radians, angle }) {
    const left = 66, base = 84, radius = 50;
    const y = theta => base - radius * Math.sin(theta);
    const x = theta => left + radius * Math.cos(theta);
    const waveX = degrees => 147 + 144 * degrees / 360;
    const ref = Math.PI / 4;
    const trace = list(73, i => `${i ? 'L' : 'M'}${waveX(i * 5)} ${y(i * Math.PI / 36)}`);
    const ring = cx => `<circle cx="${cx}" cy="${y(ref)}" r="8" class="vd-ring"/>`;
    const dot = cx => `<circle cx="${cx}" cy="${y(radians)}" r="5" class="vd-dot"/>`;
    return line('M4 84H128l-5 -3m5 3-5 3M66 144V23l-3 5m3-5 3 5M147 24V144M147 84H303', 'vd-axis') +
      label(66, 16, 'y') + label(128, 76, 'x') + label(147, 161, '0°') +
      label(219, 161, '180°') + label(287, 161, '360°') + label(220, 16, 'sin α') +
      '<circle cx="66" cy="84" r="50" class="vd-orbit"/>' +
      line(trace, 'vd-trace') + line(`M66 84L101 ${y(ref)}H291`, 'vd-guide') +
      line(`M66 84L${x(radians)} ${y(radians)}H${waveX(angle)}V84`, 'vd-radius') +
      ring(x(ref)) + ring(waveX(45)) + dot(x(radians)) + dot(waveX(angle));
  }

  function figure(model, values, words) {
    return `<svg viewBox="0 0 308 176" role="img" aria-label="${esc(words.describe(values))}" focusable="false">
      ${model.draw(values, words)}</svg>`;
  }

  function followUp(model, route, store) {
    const topic = root.VPR_DATA?.lessons.find(l => l.id === model.lesson);
    if (!topic || !topic.routes.includes(route)) return '';
    const current = store?.learning.resume[route]?.task;
    const alternatives = { tasks: topic.tasks.filter(t => t.id !== current) };
    const fresh = level => store && root.VPRLearningProgress?.freshTask(store, alternatives, null, level);
    const task = fresh('exam') || fresh();
    const target = task || alternatives.tasks.find(t => t.level === 'exam');
    if (!target) return '';
    const href = new URLSearchParams({ view: 'lesson', route, lesson: topic.id, task: target.id, mode: 'solo' });
    return `<a data-discover-solo href="#${esc(href)}">${esc(task || !store ? ru.solo : ru.repeat)} <span aria-hidden="true">→</span></a>`;
  }

  function render(grade, route = 'g' + grade, store) {
    if (!Object.hasOwn(models, grade) || root.VPRBoardMode) return '';
    const model = models[grade];
    const words = ru[grade], values = model.values(model.start);
    const switchLayout = model.draw === rearrangement
      ? `<button type="button" data-discover-fold>${esc(words.together)}</button>` : '';
    return `<section class="vpr-discover" data-discover="${grade}" aria-label="${esc(ru.experiment)}">
      <div class="vd-stage"><div class="vd-figure">${figure(model, values, words)}</div>${switchLayout}</div>
      <div class="vd-panel">
        <div class="vd-top"><span>${esc(ru.experiment)}</span>
          <button type="button" data-discover-reset><span aria-hidden="true">↺</span> ${esc(ru.restart)}</button>
        </div>
        <h2>${esc(words.title)}</h2>
        <p>${esc(words.question)}</p>
        <label><span>${esc(words.slider)}</span> <b>${esc(words.value(values))}</b>
          <input type="range" data-discover-range min="${model.min}" max="${model.max}"
            step="${model.step}" value="${model.start}" aria-label="${esc(words.slider)}" aria-valuetext="${esc(words.value(values))}">
        </label>
        <p class="vd-insight" role="status"></p>
        ${followUp(model, route, store)}
      </div>
    </section>`;
  }

  function update(section, reset, swap = false) {
    const grade = section.dataset.discover, model = models[grade], words = ru[grade];
    const range = section.querySelector('[data-discover-range]');
    if (reset) range.value = model.start;
    const values = model.values(range.valueAsNumber);
    const button = section.querySelector('[data-discover-fold]');
    if (button) {
      values.folded = !reset && (button.hasAttribute('data-folded') !== swap);
      button.toggleAttribute('data-folded', values.folded);
      button.textContent = values.folded ? words.apart : words.together;
    }
    section.querySelector('.vd-figure').innerHTML = figure(model, values, words);
    section.querySelector('label b').textContent = words.value(values);
    range.setAttribute('aria-valuetext', words.value(values));
    section.querySelector('.vd-insight').textContent = reset ? '' : values.folded ? words.same : words.explain(values);
    if (reset) range.focus({ preventScroll: true });
  }

  root.document.addEventListener('input', e => {
    if (e.target.matches('[data-discover-range]')) update(e.target.closest('.vpr-discover'), false);
  });
  root.document.addEventListener('click', e => {
    const button = e.target.closest('[data-discover-reset], [data-discover-fold]');
    if (button) update(button.closest('.vpr-discover'), button.hasAttribute('data-discover-reset'), button.hasAttribute('data-discover-fold'));
  });
  root.VPRDiscover = { render, lesson: grade => models[grade]?.lesson };
})(window);
