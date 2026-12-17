'use strict';

const topicNames = ['Прогрессии', 'Корни', 'Углы'];
const root = value => '<span class="rad">√<span>' + value + '</span></span>';
const ru = value => String(value).replace('.', ',');

function quantity(prompt, answer, unit, hint, trail, mistakes = {}) {
  return {prompt, answer, unit, hint, trail, mistakes};
}

function progression(first, decrease, days, title, story, mode) {
  const guided = mode === 'guided';
  const last = first - (days - 1) * decrease;
  const total = (first + last) * days / 2;
  const steps = [];
  if (guided) {
    steps.push(quantity('Сколько раз количество уменьшится от первого дня до последнего?', days - 1, 'раз',
      'Проведи пальцем от первого дня до второго. Это один переход. Теперь посчитай переходы до последнего дня.',
      'Переходов между днями: ' + (days - 1) + '.', {[days]: 'Первый день уже дан. Считай промежутки между днями.'}));
  }
  if (mode !== 'independent') {
    steps.push(quantity('Сколько получится в ' + days + '-й день?', last, '',
      'Вычти из первого количества число переходов, умноженное на ' + decrease + '.',
      'В последний день: ' + last + '.', {[first - days * decrease]: 'Проверь число уменьшений: первое происходит только на второй день.'}));
  }
  if (guided) {
    steps.push(quantity('Сложи количества за первый и последний дни.', first + last, '',
      'На ленте крайние числа — ' + first + ' и ' + last + '. У следующей пары получится та же сумма.',
      'В паре крайних дней: ' + (first + last) + '.'));
  }
  steps.push(quantity('Сколько получилось всего за ' + days + ' дней?', total, '',
    'Найди количество в последний день. Среднее за день — полусумма первого и последнего количеств. Умножь её на число дней.',
    'Всего: ' + total + '.', {[last]: 'Это количество за последний день. Теперь сложи количества за все дни.',
      [(first + last) * days]: 'Каждый день учтён дважды. Возьми половину получившегося числа.'}));
  return {topic: 0, title, story, steps, first, decrease, days, last,
    solution: 'Последний день: ' + first + ' − ' + decrease + ' · ' + (days - 1) + ' = ' + last +
      '. Всего: (' + first + ' + ' + last + ') · ' + days + ' : 2 = ' + total + '.'};
}

const squareNumbers = [36, 1, 49, 64, 0.81, 121];
const squareHints = [
  '5² = 25, а 7² = 49. Проверь целое число между 5 и 7.',
  'Какое положительное число при умножении на себя не изменяется?',
  '6² = 36. Проверь следующее целое число.',
  '7² = 49, а 9² = 81. Проверь число между 7 и 9.',
  'Девять десятых в квадрате дают восемьдесят одну сотую.',
  '10² = 100, а 12² = 144. Проверь целое число между 10 и 12.'
];
const squares = {
  topic: 1, title: 'Точные корни', story: 'Назови неотрицательное число, квадрат которого стоит под корнем.',
  squareNumbers,
  steps: squareNumbers.map((n, i) => quantity('Чему равен квадратный корень?', Math.sqrt(n), '',
    squareHints[i],
    '√' + ru(n) + ' = ' + ru(Math.sqrt(n)) + '.', {[-Math.sqrt(n)]: 'Арифметический квадратный корень всегда неотрицателен.',
      ...(i === 4 ? {9: '9² = 81. Здесь под корнем число меньше единицы.'} : {})})),
  solution: squareNumbers.map(n => '√' + ru(n) + ' = ' + ru(Math.sqrt(n))).join(' ··· ')
};

function extraction(n, factor, rest, guided) {
  const square = factor * factor;
  const steps = [];
  if (guided) {
    steps.push(quantity('Какой самый большой полный квадрат делит ' + n + ' без остатка?', square, '',
      'Проверь делимость на 4, 9, 16, 25, 36 и более крупные квадраты.',
      'Квадратный множитель: ' + square + '.', {1: 'Единица подходит, но поищи квадрат побольше.'}));
    steps.push(quantity('Какой второй множитель в произведении ' + square + ' · □ = ' + n + '?', rest, '',
      'Раздели ' + n + ' на ' + square + '.', n + ' = ' + square + ' · ' + rest + '.'));
  }
  steps.push({kind: 'radical', prompt: 'Вынеси множитель. Заполни оба окошка.', answer: [factor, rest],
    hint: 'Представь ' + n + ' как ' + square + ' · ' + rest + '. Корень из полного квадрата можно вычислить.',
    trail: '√' + n + ' = ' + factor + '√' + rest + '.'});
  return {topic: 1, title: guided ? 'Вынеси множитель по шагам' : 'Упрости корень', n, square, rest, steps,
    story: 'Оставь под корнем число без квадратных делителей больше единицы.',
    solution: '√' + n + ' = √(' + square + ' · ' + rest + ') = ' + factor + '√' + rest + '.'};
}

function circle(baseAngle, reverse, build, title) {
  const central = 180 - 2 * baseAngle;
  const known = reverse ? central : baseAngle;
  const story = 'O — центр окружности, A и B лежат на ней. ' +
    (reverse ? '∠AOB = ' + central + '°. Найди ∠OBA.' : '∠OAB = ' + baseAngle + '°. Найди ∠AOB.');
  const steps = [];
  if (build) {
    steps.push({kind: 'segment', prompt: 'Какой отрезок нужно провести, чтобы получился треугольник AOB?',
      answer: 'OB', hint: 'Соедини центр окружности с точкой B.', trail: 'OA = OB — радиусы одной окружности.'});
    steps.push(quantity('Чему равен угол OBA при вершине B?', baseAngle, '°',
      'Стороны OA и OB равны. Сравни противолежащие им углы при A и B.', '∠OBA = ' + baseAngle + '°.'));
  }
  steps.push(quantity(reverse ? 'Чему равен угол OBA?' : 'Чему равен центральный угол AOB?', reverse ? baseAngle : central, '°',
    reverse ? 'Вычти центральный угол из 180°. Остаток раздели поровну между углами при A и B.' :
      'Из 180° вычти оба равных угла при основании AB.',
    (reverse ? '∠OBA = ' + baseAngle : '∠AOB = ' + central) + '°.',
    reverse ? {[2 * baseAngle]: 'Это сумма двух углов при основании. Раздели её пополам.'} :
      {[2 * known]: 'Это сумма углов при A и B. Найди оставшуюся часть от 180°.', [180 - known]: 'Учти также равный угол при B.'}));
  return {topic: 2, title, story, steps, baseAngle, central, reverse, build,
    solution: 'OA = OB, поэтому ∠OAB = ∠OBA. ' + (reverse
      ? '∠OBA = (180° − ' + central + '°) : 2 = ' + baseAngle + '°.'
      : '∠AOB = 180° − ' + baseAngle + '° − ' + baseAngle + '° = ' + central + '°.')};
}

const tasks = [
  progression(42, 3, 10, 'Десять дней в лесу',
    'В первый день дровосек распилил 42 бревна. Каждый следующий день он пилил на 3 бревна меньше. Сколько брёвен он распилил за 10 дней?', 'guided'),
  progression(32, 2, 8, 'Ящики в мастерской',
    'В первый день мастер собрал 32 ящика. Каждый следующий день он собирал на 2 ящика меньше. Сколько ящиков он собрал за 8 дней?', 'last-and-total'),
  progression(50, 4, 9, 'Девять рядов',
    'В первом ряду 50 кресел, а в каждом следующем на 4 кресла меньше. Кресла устанавливали по одному ряду в день. Сколько кресел установили за 9 дней?', 'independent'),
  squares,
  extraction(112, 4, 7, true), extraction(200, 10, 2, false), extraction(147, 7, 3, false),
  extraction(288, 12, 2, false), extraction(500, 10, 5, false),
  circle(36, false, true, 'Проведи второй радиус'),
  circle(24, false, false, 'От хорды к центру'),
  circle(38, true, false, 'От центра к хорде')
];
