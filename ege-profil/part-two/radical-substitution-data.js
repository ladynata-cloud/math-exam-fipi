(function (root) {
  'use strict';
  root.ProfileRadicalSubstitutionData = {
    title: 'Проверь подстановкой',
    introduction: 'Подставь кандидат в исходное уравнение. Вычисли обе части и проверь, равны ли они.',
    tasks: [
      {
        id: 'first-substitution',
        mode: 'guided',
        equation: '√(x + 2) = x',
        instruction: 'Если подкоренное отрицательно слева, напиши «не определена».',
        radicand: ['1', '2'],
        right: ['1', '0'],
        candidates: ['-1', '2'],
        domainProbe: '-3',
        hint: 'Квадратный корень бывает только неотрицательным. Проверь подкоренное выражение, а справа сохрани знак x.',
        keepFeedback: 'Решение, если обе части вычислены верно и равны друг другу.',
        rejectFeedback: 'Обе части вычислены правильно, но они не равны — не решение.',
      },
      {
        id: 'shifted-right-transfer',
        mode: 'transfer',
        equation: '√(x + 5) = x − 1',
        instruction: 'Теперь проверь оба кандидата в новом уравнении.',
        radicand: ['1', '5'],
        right: ['1', '-1'],
        candidates: ['-1', '4'],
        hint: 'Справа нужно подставить x в выражение x − 1, а не просто переписать x.',
        keepFeedback: 'Решение, если обе части вычислены верно и равны друг другу.',
        rejectFeedback: 'Обе части вычислены правильно, но они не равны — не решение.',
      },
    ],
  };
})(globalThis);
