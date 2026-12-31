'use strict';

(() => {
  const examples = document.querySelector('.lesson-experiments');
  const slider = document.getElementById('lesson-shift');
  const triangle = document.getElementById('lesson-triangle');
  const vertex = document.getElementById('lesson-vertex');
  const angles = document.getElementById('lesson-right-angles');
  const areaResult = document.getElementById('lesson-area-result');
  const feedback = document.getElementById('lesson-sign-result');

  // Keep the prediction open until M moves. Compare both expressions together:
  // the learner should discover whether the minus belongs to the base.
  const ru = {
    'shift.center': 'Над серединой AB',
    'shift.right': 'Вправо на {distance}',
    'shift.left': 'Влево на {distance}',
    'foot.outside': 'Основание высоты на продолжении AB. Высота {height}, площадь {area}.',
    'foot.end': 'Основание высоты в точке {point}. Высота {height}, площадь {area}.',
    'foot.inside': 'Основание высоты внутри AB. Высота {height}, площадь {area}.',
    'error.brackets': 'В первой строке минус попал в скобки. Запишите всё число в скобках дважды и перемножьте. Какой знак получится?',
    'error.minus': 'Во второй строке вы возвели в квадрат и минус. Закройте его пальцем, вычислите квадрат и верните знак.',
    'try.minus': 'Верно. Во второй строке посмотрите, к чему относится степень.',
    'try.brackets': 'Верно. В первой строке посмотрите, что находится в скобках.',
    'sign.done': 'Оба ответа верны. Почему в первой строке два отрицательных множителя, а во второй только один минус?'
  };
  const labels = examples.querySelectorAll('[data-phrase]');
  const field = el => el.matches('svg') ? 'ariaLabel' : 'textContent';
  for (const el of labels) ru[el.dataset.phrase] = el[field(el)];
  let messages = ru;
  let numbers = new Intl.NumberFormat('ru');
  function phrase(key, params = {}) {
    return messages[key].replace(/\{(\w+)\}/g, (_, name) =>
      typeof params[name] === 'number' ? numbers.format(params[name]) : params[name]);
  }

  let moved = false;
  function drawTriangle() {
    const shift = slider.valueAsNumber;
    // 30 SVG units per length unit, AB = 6 and height = 4.
    const x = 180 + shift * 30;
    triangle.setAttribute('points', '90,152 ' + x + ',32 270,152');
    vertex.setAttribute('transform', 'translate(' + x + ' 0)');
    angles.setAttribute('transform', 'scale(' + (shift > 0 ? -1 : 1) + ' 1)');
    const key = shift === 0 ? 'shift.center' : shift > 0 ? 'shift.right' : 'shift.left';
    slider.setAttribute('aria-valuetext', phrase(key, {distance:Math.abs(shift)}));
    const foot = Math.abs(shift) > 3 ? 'foot.outside' : Math.abs(shift) === 3 ? 'foot.end' : 'foot.inside';
    areaResult.dataset.code = moved ? foot : 'area.predict';
    areaResult.textContent = phrase(areaResult.dataset.code, {
      point:messages[shift < 0 ? 'area.left' : 'area.right'], height:4, area:6 * 4 / 2
    });
  }
  slider.addEventListener('input', () => { moved = true; drawTriangle(); });
  slider.value = '0';
  drawTriangle();
  document.getElementById('lesson-slide').hidden = false;

  const rows = {brackets:document.getElementById('power-brackets').parentElement,
    minus:document.getElementById('power-minus').parentElement};
  const answers = {brackets:(-4) ** 2, minus:-(4 ** 2)};
  const selected = {};
  function check(id) {
    const other = id === 'brackets' ? 'minus' : 'brackets';
    if (selected[id] !== answers[id]) return 'error.' + id;
    if (!(other in selected)) return 'try.' + other;
    return selected[other] === answers[other] ? 'sign.done' : 'error.' + other;
  }
  for (const [id,row] of Object.entries(rows)) {
    const buttons = row.querySelectorAll('button');
    buttons.forEach(choice => {
      choice.hidden = false;
      choice.addEventListener('click', () => {
        buttons.forEach(button => button.setAttribute('aria-pressed', button === choice));
        selected[id] = Number(choice.value);
        feedback.dataset.code = check(id);
        feedback.textContent = phrase(feedback.dataset.code);
      });
    });
  }

  // Repaint wording in place, including an existing error and open solutions.
  examples.addEventListener('lesson-language', ({detail}) => {
    messages = {...ru, ...detail?.messages};
    numbers = new Intl.NumberFormat(detail?.locale || 'ru');
    for (const el of labels) el[field(el)] = phrase(el.dataset.phrase);
    drawTriangle();
    if (feedback.dataset.code) feedback.textContent = phrase(feedback.dataset.code);
  });
})();
