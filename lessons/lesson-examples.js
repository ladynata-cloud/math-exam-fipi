'use strict';

(() => {
  const slider = document.getElementById('lesson-shift');
  const triangle = document.getElementById('lesson-triangle');
  const vertex = document.getElementById('lesson-vertex');
  const angles = document.getElementById('lesson-right-angles');
  const areaResult = document.getElementById('lesson-area-result');

  function drawTriangle() {
    const shift = slider.valueAsNumber;
    // 30 SVG units per length unit, AB = 6 and height = 4.
    const x = 180 + shift * 30;
    triangle.setAttribute('points', '90,152 ' + x + ',32 270,152');
    vertex.setAttribute('transform', 'translate(' + x + ' 0)');
    angles.setAttribute('transform', 'scale(' + (shift > 0 ? -1 : 1) + ' 1)');
    const position = shift === 0 ? 'Над серединой AB' :
      (shift > 0 ? 'Вправо на ' : 'Влево на ') + Math.abs(shift).toLocaleString('ru');
    slider.setAttribute('aria-valuetext', position);
    const foot = Math.abs(shift) > 3 ? 'на продолжении AB' :
      Math.abs(shift) === 3 ? 'в точке ' + (shift < 0 ? 'A' : 'B') : 'внутри AB';
    areaResult.textContent = 'Основание высоты ' + foot + '. Высота 4, площадь 12.';
  }

  slider.addEventListener('input', drawTriangle);
  slider.value = '0';
  slider.setAttribute('aria-valuetext', 'Над серединой AB');
  document.getElementById('lesson-slide').hidden = false;

  const rows = document.querySelectorAll('#lesson-sign .power-row');
  const feedback = document.getElementById('lesson-sign-result');
  const answers = [(-4) ** 2, -(4 ** 2)];
  const hints = [
    'В первой строке минус попал в скобки. Запишите всё число в скобках дважды и перемножьте. Какой знак получится?',
    'Во второй строке вы возвели в квадрат и минус. Закройте его пальцем, вычислите квадрат и верните знак.'
  ];
  rows.forEach((row, index) => {
    const buttons = row.querySelectorAll('button');
    buttons.forEach(choice => {
      choice.hidden = false;
      choice.addEventListener('click', () => {
        buttons.forEach(button => button.setAttribute('aria-pressed', button === choice));
        const other = rows[1 - index].querySelector('[aria-pressed="true"]');
        if (Number(choice.value) !== answers[index]) feedback.textContent = hints[index];
        else if (!other) feedback.textContent = index === 0 ?
          'Верно. Во второй строке посмотрите, к чему относится степень.' :
          'Верно. В первой строке посмотрите, что находится в скобках.';
        else if (Number(other.value) !== answers[1 - index]) feedback.textContent = hints[1 - index];
        else feedback.textContent = 'Оба ответа верны. Почему в первой строке два отрицательных множителя, а во второй только один минус?';
      });
    });
  });
})();
