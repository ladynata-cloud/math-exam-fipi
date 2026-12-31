// The same variant and diagnosis rules are used for the test, its saved report and class links.
(function (root) {
'use strict';
const nodes = [
  {
    id: 'mult_table',
    priorityGroup: 1,
    title: 'Таблица умножения и деления',
    note: 'Устный счёт',
    type: 'single',
    defaultTrap: 'heavy-nodes',
    trainerPath: '/trainers/tablica-umnozheniya-trainer.html',
    clones: [
      {
        plain: '54 : 6',
        answer: '9',
        distractors: {
          '8': { diag: 'Проверь умножением. 6 · 8 = 48 (или пары 54 и 56).', trap: 'heavy-nodes' },
          '7': { diag: 'Проверь умножением. 6 · 7 = 42, а для 54 нужен множитель 9.', trap: 'heavy-nodes' }
        }
      },
      {
        plain: '56 : 7',
        answer: '8',
        distractors: {
          '9': { diag: 'Проверь умножением. 7 · 9 = 63 (или путаница чисел 54 и 56).', trap: 'heavy-nodes' },
          '7': { diag: 'Проверь умножением. 7 · 7 = 49, тогда как 56 = 7 · 8.', trap: 'heavy-nodes' },
          '6': { diag: 'Проверь умножением. 7 · 6 = 42.', trap: 'heavy-nodes' }
        }
      },
      {
        plain: '48 : 8',
        answer: '6',
        distractors: {
          '7': { diag: 'Смешение соседних узлов таблицы: 8 · 7 = 56, а 48 = 8 · 6.', trap: 'heavy-nodes' },
          '8': { diag: 'Смешение с квадратом числа 8 · 8 = 64.', trap: 'heavy-nodes' },
          '9': { diag: 'Путаница пар с шестёркой и восьмёркой (6 · 9 = 54, а 48 : 8 = 6).', trap: 'heavy-nodes' }
        }
      },
      {
        plain: '63 : 7',
        answer: '9',
        distractors: {
          '8': { diag: 'Проверь умножением. 7 · 8 = 56, а 63 = 7 · 9.', trap: 'heavy-nodes' },
          '7': { diag: 'Смешение с квадратом 7 · 7 = 49.', trap: 'heavy-nodes' }
        }
      }
    ]
  },
  {
    id: 'neg_shift',
    priorityGroup: 1,
    title: 'Отрицательные числа: два минуса без умножения',
    note: 'Знак и модуль',
    type: 'single',
    defaultTrap: 'minus-minus',
    trainerPath: '/trainers/otricatelnye-chisla-trainer.html',
    clones: [
      {
        plain: '−7 − 4',
        answer: '-11',
        distractors: {
          '11': { diag: 'Похоже, сработало правило умножения «минус на минус даёт плюс»: здесь нет умножения, от −7 двигаемся ещё на 4 шага влево.', trap: 'minus-minus' },
          '-3': { diag: 'Модули вычли (7 − 4) вместо сложения двух однонаправленных сдвигов влево.', trap: 'same-sign' },
          '3': { diag: 'Модули вычли вместо сложения и потеряли знак минус.', trap: 'minus-minus' }
        }
      },
      {
        plain: '−6 − 5',
        answer: '-11',
        distractors: {
          '11': { diag: 'При вычитании положительного числа двигайся влево. От −6 пройди ещё 5 единиц.', trap: 'minus-minus' },
          '-1': { diag: 'Модули вычли (6 − 5) вместо сложения двух отрицательных сдвигов.', trap: 'same-sign' },
          '1': { diag: 'Вычитание модулей с потерей отрицательного знака.', trap: 'minus-minus' }
        }
      },
      {
        plain: '−8 − 3',
        answer: '-11',
        distractors: {
          '11': { diag: 'Похоже на перенос правила умножения знаков на вычитание.', trap: 'minus-minus' },
          '-5': { diag: 'Модули вычли (8 − 3) вместо сложения двух шагов влево.', trap: 'same-sign' },
          '5': { diag: 'Модули вычли и поставили плюс вместо сложения двух сдвигов влево.', trap: 'minus-minus' }
        }
      }
    ]
  },
  {
    id: 'neg_brackets',
    priorityGroup: 1,
    title: 'Вычитание отрицательного числа −(−)',
    note: 'Раскрытие скобок со знаками',
    type: 'single',
    defaultTrap: 'brackets',
    trainerPath: '/trainers/otricatelnye-chisla-trainer.html',
    clones: [
      {
        plain: '4 − (−9)',
        answer: '13',
        distractors: {
          '-5': { diag: 'Похоже, потерялся второй минус: пример посчитан как 4 − 9 вместо 4 + 9.', trap: 'brackets' },
          '5': { diag: 'Выполнено вычитание модулей 9 − 4, тогда как сочетание −(−9) разворачивает шаг вправо (+9).', trap: 'brackets' },
          '-13': { diag: 'Модули сложены верно (13), но перед положительной суммой оказался лишний минус.', trap: 'brackets' }
        }
      },
      {
        plain: '5 − (−8)',
        answer: '13',
        distractors: {
          '-3': { diag: 'Похоже, пропущен минус внутри скобок: вычислено 5 − 8 вместо 5 + 8.', trap: 'brackets' },
          '3': { diag: 'Из 8 вычли 5, хотя вычитание отрицательного числа переходит в сложение: 5 + 8.', trap: 'brackets' },
          '-13': { diag: 'Модуль 13 найден верно, но знак результата противоположный.', trap: 'brackets' }
        }
      },
      {
        plain: '3 − (−7)',
        answer: '10',
        distractors: {
          '-4': { diag: 'Второй минус пропущен: посчитано как 3 − 7 вместо 3 + 7.', trap: 'brackets' },
          '4': { diag: 'Модули вычли (7 − 3), хотя −(−7) даёт шаг вправо +7.', trap: 'brackets' },
          '-10': { diag: 'Модуль 10 верный, но поставлен лишний минус.', trap: 'brackets' }
        }
      }
    ]
  },
  {
    id: 'col_mult',
    priorityGroup: 1,
    title: 'Умножение столбиком с нулём в множителе',
    note: 'Удобно записать столбиком на черновике',
    type: 'single',
    defaultTrap: 'zero-multiplier',
    trainerPath: '/trainers/umnozhenie-stolbikom-trainer.html',
    clones: [
      {
        plain: '132 · 203',
        answer: '26796',
        distractors: {
          '3036': { diag: 'Похоже, вторую строку сдвинули на одну клетку. В числе 203 двойка обозначает сотни. Сложи 396 и 26 400.', trap: 'zero-multiplier' },
          '660': { diag: 'Неполные произведения 396 и 264 сложены без разрядного сдвига влево.', trap: 'row-shift' },
          '28116': { diag: 'При умножении на 0 десятков записали само число 132 вместо нулевого разряда.', trap: 'zero-multiplier' }
        }
      },
      {
        plain: '123 · 204',
        answer: '25092',
        distractors: {
          '2952': { diag: 'Вторую строку (246) сдвинули на 1 разряд вместо 2, не учтя ноль десятков в множителе 204 (492 + 2460).', trap: 'zero-multiplier' },
          '738': { diag: 'Строки 492 и 246 сложены без сдвига влево.', trap: 'row-shift' },
          '24092': { diag: 'Сдвиг верный, но потерялась единица переноса в тысячах при сложении 492 + 24600.', trap: 'zero-multiplier' },
          '26322': { diag: 'При умножении на ноль десятков записали 123 вместо пропуска разряда.', trap: 'zero-multiplier' }
        }
      },
      {
        plain: '142 · 202',
        answer: '28684',
        distractors: {
          '3124': { diag: 'Из-за нуля в десятках числа 202 вторую строку сдвинули на 1 клетку вместо 2 (284 + 2840).', trap: 'zero-multiplier' },
          '568': { diag: 'Неполные произведения 284 и 284 сложили без разрядного сдвига.', trap: 'row-shift' },
          '30104': { diag: 'При умножении на 0 десятков вписали 142 вместо нулевого произведения.', trap: 'zero-multiplier' }
        }
      }
    ]
  },
  {
    id: 'long_div_zero',
    priorityGroup: 1,
    title: 'Деление уголком: ноль в середине частного',
    note: 'Можно делить уголком на черновике',
    type: 'single',
    defaultTrap: 'zero-mid',
    trainerPath: '/trainers/delenie-ugolkom-trainer.html',
    clones: [
      {
        plain: '2418 : 6',
        answer: '403',
        distractors: {
          '43': { diag: 'Похоже, при сносе единицы (1 меньше 6) сразу снесли восьмёрку и пропустили 0 в середине частного.', trap: 'zero-mid' },
          '430': { diag: 'Число цифр оценили, но ноль оказался на конце (430) вместо середины частного (403).', trap: 'zero-mid' },
          '4003': { diag: 'В середине частного записан лишний ноль.', trap: 'zero-mid' }
        }
      },
      {
        plain: '1812 : 6',
        answer: '302',
        distractors: {
          '32': { diag: 'Похоже, снесли две цифры подряд (1 и 2) после 18 − 18 = 0 без записи нуля в разряд десятков частного.', trap: 'zero-mid' },
          '320': { diag: 'Ноль поставлен в конец ответа вместо середины частного (302).', trap: 'zero-mid' },
          '3002': { diag: 'В частном оказался лишний ноль.', trap: 'zero-mid' }
        }
      },
      {
        plain: '2814 : 7',
        answer: '402',
        distractors: {
          '42': { diag: 'При двойном сносе цифр 1 и 4 потерялся ноль в разряде десятков частного.', trap: 'zero-mid' },
          '420': { diag: 'Ноль вынесен в конец частного вместо середины (402).', trap: 'zero-mid' },
          '4002': { diag: 'В середине частного поставлен лишний ноль.', trap: 'zero-mid' }
        }
      }
    ]
  },
  {
    id: 'div_dec_tail',
    priorityGroup: 2,
    title: 'Деление целых чисел с переходом в десятичную дробь',
    note: 'Запиши ответ десятичной дробью',
    type: 'single',
    defaultTrap: 'decimal-tail',
    trainerPath: '/trainers/delenie-ugolkom-trainer.html',
    clones: [
      {
        plain: '15 : 4',
        answer: '3,75',
        distractors: {
          '3,3': { diag: 'Остаток 3 записан прямо после запятой — вместо этого к остатку приписывают 0 и делят 30 на 4.', trap: 'decimal-tail' },
          '375': { diag: 'Цифры найдены верно, но пропущена запятая после окончания целой части делимого.', trap: 'decimal-tail' },
          '3,7': { diag: 'Деление остановлено на первом знаке после запятой (остался остаток 2, нужно дописать ещё 0 и разделить 20 на 4).', trap: 'decimal-tail' },
          '3': { diag: 'Указана только целая часть без доведения остатка до десятичной дроби.', trap: 'decimal-tail' },
          '3,25': { diag: 'Перепутаны десятичные доли 1/4 = 0,25 и 3/4 = 0,75.', trap: 'decimal-tail' }
        }
      },
      {
        plain: '14 : 8',
        answer: '1,75',
        distractors: {
          '1,6': { diag: 'Остаток 6 записан сразу после запятой вместо продолжения деления 60 : 8.', trap: 'decimal-tail' },
          '175': { diag: 'Потеряна запятая после целой части при дописывании нулей к остатку.', trap: 'decimal-tail' },
          '1,7': { diag: 'Деление остановлено до нулевого остатка (после 60 − 56 = 4 нужно снести ещё один 0).', trap: 'decimal-tail' },
          '1': { diag: 'Записана только неполная целая часть без дробного хвоста.', trap: 'decimal-tail' }
        }
      },
      {
        plain: '18 : 8',
        answer: '2,25',
        distractors: {
          '2,2': { diag: 'Остаток 2 записан после запятой либо деление остановлено перед последним шагом 40 : 8 = 5.', trap: 'decimal-tail' },
          '225': { diag: 'Пропущена запятая после целой части частного.', trap: 'decimal-tail' },
          '2': { diag: 'Записана только целая часть без перевода остатка в десятичную дробь.', trap: 'decimal-tail' }
        }
      }
    ]
  },
  {
    id: 'dec_shift',
    priorityGroup: 2,
    title: 'Деление на десятичную дробь (перенос запятой)',
    note: 'Раздели на десятичную дробь',
    type: 'single',
    defaultTrap: 'decimal-shift',
    trainerPath: '/trainers/delenie-ugolkom-trainer.html',
    clones: [
      {
        plain: '1,2 : 0,04',
        answer: '30',
        distractors: {
          '3': { diag: 'Похоже, в делителе 0,04 запятую сдвинули на 2 знака (до 4), а в делимом 1,2 — только на 1 знак (12 вместо 120).', trap: 'decimal-shift' },
          '0,3': { diag: 'Запятая сдвинута в обратную сторону: при умножении обеих частей на 100 получается 120 : 4 = 30.', trap: 'decimal-shift' },
          '0,03': { diag: 'Запятая перенесена влево вместо синхронного домножения делимого и делителя на 100.', trap: 'decimal-shift' },
          '300': { diag: 'При переносе запятой на 2 знака вправо к 1,2 приписали два нуля вместо одного (1200 : 4).', trap: 'decimal-shift' },
          '0,048': { diag: 'Похоже, вместо деления выполнено умножение 1,2 · 0,04.', trap: 'decimal-shift' }
        }
      },
      {
        plain: '1,5 : 0,05',
        answer: '30',
        distractors: {
          '3': { diag: 'Несинхронный сдвиг запятой: в 0,05 перенесли на 2 знака, а в 1,5 — только на 1 (15 : 5 вместо 150 : 5).', trap: 'decimal-shift' },
          '0,3': { diag: 'Сдвиг запятой в обратную сторону (после домножения на 100 выходит 150 : 5 = 30).', trap: 'decimal-shift' },
          '0,03': { diag: 'Запятая смещена влево вместо домножения обеих частей на 100.', trap: 'decimal-shift' },
          '300': { diag: 'Лишний ноль при переносе запятой на два знака в числе 1,5.', trap: 'decimal-shift' },
          '0,075': { diag: 'Выполнено умножение вместо деления.', trap: 'decimal-shift' }
        }
      },
      {
        plain: '1,8 : 0,06',
        answer: '30',
        distractors: {
          '3': { diag: 'В делителе запятую перенесли на 2 знака, а в делимом только на 1 (18 : 6 вместо 180 : 6).', trap: 'decimal-shift' },
          '0,3': { diag: 'Сдвиг запятой не в ту сторону (при переносе на 2 знака вправо получается 180 : 6 = 30).', trap: 'decimal-shift' },
          '0,03': { diag: 'Потерян порядок числа при переносе запятой.', trap: 'decimal-shift' },
          '300': { diag: 'К делимому приписан лишний ноль при сдвиге запятой (1800 : 6).', trap: 'decimal-shift' },
          '0,108': { diag: 'Числа перемножены вместо деления.', trap: 'decimal-shift' }
        }
      }
    ]
  },
  {
    id: 'frac_lcm',
    priorityGroup: 2,
    title: 'Обыкновенные дроби с разными знаменателями',
    note: 'Введи числитель и знаменатель',
    type: 'fraction',
    defaultTrap: 'lcm-denom',
    trainerPath: '/trainers/obyknovennye-drobi-trainer.html',
    clones: [
      {
        plain: '1/4 + 1/6',
        num: 5,
        den: 12,
        answer: '5/12',
        distractors: {
          '2/10': { diag: 'Числители сложили с числителями, а знаменатели со знаменателями напрямую без общего знаменателя.', trap: 'lcm-denom' },
          '1/5': { diag: 'Сложили отдельно верх и низ (2/10 = 1/5) без приведения к общему знаменателю 12.', trap: 'lcm-denom' },
          '2/12': { diag: 'Общий знаменатель 12 выбран верно, но числители не домножены на дополнительные множители 3 и 2.', trap: 'lcm-denom' },
          '1/6': { diag: 'Забыты дополнительные множители в числителе при знаменателе 12 (получилось 2/12 = 1/6).', trap: 'lcm-denom' },
          '2/24': { diag: 'Знаменатели перемножили (24), но числители оставили без дополнительных множителей.', trap: 'lcm-denom' },
          '5/24': { diag: 'Числитель 3 + 2 = 5 рассчитан для знаменателя 12. Проверь, на сколько ты умножил каждую дробь.', trap: 'lcm-denom' }
        }
      },
      {
        plain: '1/6 + 1/9',
        num: 5,
        den: 18,
        answer: '5/18',
        distractors: {
          '2/15': { diag: 'Числители и знаменатели сложены напрямую (1 + 1 и 6 + 9) вместо приведения к НОК 18.', trap: 'lcm-denom' },
          '2/18': { diag: 'НОК 18 найден верно, но числители не умножены на дополнительные множители 3 и 2.', trap: 'lcm-denom' },
          '1/9': { diag: 'Забыты дополнительные множители к числителям при знаменателе 18 (2/18 = 1/9).', trap: 'lcm-denom' },
          '2/54': { diag: 'Знаменатели перемножили (54), но числители не домножили.', trap: 'lcm-denom' },
          '5/54': { diag: 'Числитель 5 посчитан под НОК 18, а вниз записано произведение 6 · 9 = 54.', trap: 'lcm-denom' }
        }
      },
      {
        plain: '3/4 − 1/6',
        num: 7,
        den: 12,
        answer: '7/12',
        distractors: {
          '-1/1': { diag: 'Вычли отдельно числители и отдельно знаменатели вместо приведения к общему знаменателю 12.', trap: 'lcm-denom' },
          '-2/2': { diag: 'Попытка вычесть знаменатель из знаменателя напрямую без поиска НОК.', trap: 'lcm-denom' },
          '2/2': { diag: 'Числители и знаменатели вычли по отдельности без общего знаменателя.', trap: 'lcm-denom' },
          '1/1': { diag: 'Вычитание числителей и знаменателей напрямую без приведения к НОК 12.', trap: 'lcm-denom' },
          '2/12': { diag: 'НОК 12 найден верно, но числители вычли без дополнительных множителей (3 − 1 вместо 9 − 2).', trap: 'lcm-denom' },
          '1/6': { diag: 'Забыты дополнительные множители к числителям (вышло 2/12 = 1/6 вместо 7/12).', trap: 'lcm-denom' },
          '11/12': { diag: 'Дополнительные множители верные, но дроби сложили (9 + 2) вместо вычитания (9 − 2).', trap: 'lcm-denom' },
          '7/24': { diag: 'Числитель 9 − 2 = 7 посчитан под НОК 12, а в знаменатель записано 4 · 6 = 24.', trap: 'lcm-denom' }
        }
      }
    ]
  }
];
/* Детерминированный ГПСЧ по seed для синхронизации варианта в классе */
function mulberry32(a) {
  return function () {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function variant(seed) {
  const rng = mulberry32(seed);
  return nodes.map(node => {
    const index = seed === 42 ? 0 : Math.floor(rng() * node.clones.length);
    return {...node, ...node.clones[index]};
  });
}

function nextStep(q) {
  const [a,b] = q.plain.split(/ [·:−+] /);
  switch (q.id) {
    case 'mult_table': return 'Проверь себя. Умножь свой ответ на ' + b + ' и сравни с ' + a + '.';
    case 'neg_shift': return 'Отметь ' + a + ' и отсчитай ещё ' + b + (b === '5' ? ' единиц' : ' единицы') + ' влево.';
    case 'neg_brackets': return 'Замени вычитание отрицательного числа прибавлением ' + b.slice(2,-1) + '.';
    case 'col_mult': return 'Разложи ' + b + ' на сотни и единицы. Умножь ' + a + ' на каждую часть и сложи.';
    case 'long_div_zero': return 'Раздели первые две цифры числа ' + a + ' на ' + b + '. Когда снесёшь следующую цифру, сравни её с делителем.';
    case 'div_dec_tail': return 'Найди остаток от деления ' + a + ' на ' + b + '. Припиши справа ноль и продолжи деление.';
    case 'dec_shift': return 'Умножь и ' + a + ', и ' + b + ' на 100. Теперь делитель целый.';
    case 'frac_lcm': return 'Приведи обе дроби к знаменателю ' + q.den + '. Домножь каждый числитель на тот же множитель, что и его знаменатель.';
  }
}

function evaluate(seed, responses) {
  const items = variant(seed).map((q,i) => {
    const {value, slow} = responses[i];
    const fraction = q.type === 'fraction';
    const [n,d] = value.split('/').map(Number);
    const number = Number(value.replace(',', '.'));
    const equal = fraction ? d > 0 && n * q.den === d * q.num : number === Number(q.answer.replace(',', '.'));
    const normalized = fraction ? n + '/' + d : String(number).replace('.', ',');
    const commonError = q.distractors[normalized];
    let status = 'checked', diagnosis = 'Верно.';
    if (!equal) {
      status = 'gap';
      diagnosis = commonError?.diag || nextStep(q);
      if (!commonError && !fraction && number === -Number(q.answer.replace(',', '.'))) {
        diagnosis = 'Модуль найден верно. Проверь знак. ' + nextStep(q);
      }
    } else if (fraction && d !== q.den) {
      status = 'practicing';
      diagnosis = 'Значение верное. Сократи числитель и знаменатель на ' + d / q.den + '.';
    } else if (q.id === 'mult_table' && slow) {
      status = 'practicing';
      diagnosis = 'Ответ верный. Если пришлось долго вспоминать, попробуй связать этот пример с умножением.';
    }
    const trap = commonError?.trap || q.defaultTrap;
    return {
      ...q, status, diagnosis, student:value, trap,
      route:q.trainerPath + '?trap=' + trap + '&count=5' + (q.id === 'mult_table' || q.id.startsWith('neg_') ? '&mode=blind' : '')
    };
  });
  const gaps = items.filter(it => it.status === 'gap');
  const priorities = [];
  for (const group of [1,2]) {
    const item = gaps.find(it => it.priorityGroup === group);
    if (item) priorities.push(item);
  }
  for (const item of [...gaps, ...items.filter(it => it.status === 'practicing')]) {
    if (priorities.length < 2 && !priorities.includes(item)) priorities.push(item);
  }
  return {seed, items, priorities, score:items.length - gaps.length, total:items.length};
}
root.ArithmeticCheck = {variant, evaluate};
})(typeof window === 'undefined' ? module.exports : window);
