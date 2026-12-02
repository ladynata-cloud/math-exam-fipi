(function () {
  'use strict';
  const catalog = window.WorkshopCurriculum;
  // Page numbers are printed pages in the separate 2022 textbooks.
  // Titles describe the skill practised; some paragraphs contain other skills.
  const fifth = [
    [5, 'v5f-place-neighbors', 'Предыдущее и следующее натуральные числа'],
    [8, 'v5f-place-build', 'Состав числа по разрядам'],
    [16, 'v5f-segment-length', 'Длина отрезка между двумя отметками'],
    [27, 'v5f-line-ray', 'Прямая, луч и отрезок'],
    [34, 'v5f-scale-step', 'Цена деления шкалы'],
    [40, 'v5f-natural-compare', 'Первый различающийся разряд'],
    [49, 'v5f-add-smart', 'Удобные пары слагаемых'],
    [55, 'v5f-natural-subtract', 'Вычитание с переходом через разряд'],
    [63, 'v5f-expression-value', 'Подстановка числа вместо буквы'],
    [69, 'v5f-equation-story', 'Уравнение по условию задачи'],
    [73, 'v5f-angle-parts', 'Вершина и стороны угла'],
    [77, 'v5f-angle-measure', 'Измерение угла транспортиром'],
    [85, 'v5f-broken-length', 'Периметр как длина замкнутой ломаной'],
    [89, 'v6f-triangle-sides', 'Классификация треугольников по сторонам'],
    [95, 'v5f-formula-perimeter', 'Размеры и периметр прямоугольника'],
    [106, 'v5f-natural-multiply', 'Переход от равных групп к произведению'],
    [114, 'v6f-distribute-add', 'Распределительное свойство умножения'],
    [119, 'v5f-division-share', 'Деление на равные части'],
    [131, 'v5f-remainder-pack', 'Смысл частного и остатка'],
    [135, 'v5f-power-read', 'Степень как произведение равных множителей'],
    [138, 'v5f-area-grid', 'Площадь на квадратной сетке'],
    [145, 'v5f-solid-elements', 'Длины рёбер прямоугольного параллелепипеда'],
    [153, 'v5f-volume-layers', 'Объём через число кубиков в слое'],
    [160, 'core-product-rule', 'Число вариантов для последовательных выборов'],
  ];
  const sixth = [
    [5, 'v5f-divisors-all', 'Поиск пар натуральных делителей'],
    [10, 'v6f-divisibility', 'Проверка делимости по последней цифре', 3],
    [15, 'v5f-divisibility-digit', 'Признаки делимости по сумме цифр'],
    [21, 'v6f-prime-test', 'Распознавание простых и составных чисел'],
    [28, 'v6f-gcd-packs', 'НОД в задаче об одинаковых наборах'],
    [35, 'v6f-lcm-events', 'НОК в задаче о встрече сигналов'],
    [43, 'v6f-fraction-equivalent', 'Как изменить запись и сохранить величину дроби'],
    [48, 'v5f-fraction-reduce', 'Сокращение числителя и знаменателя'],
    [52, 'v6f-fraction-compare', 'Сравнение дробей с разными знаменателями'],
    [58, 'v6f-fraction-add', 'Общий знаменатель при сложении'],
    [67, 'v6f-fraction-multiply', 'Произведение двух дробей'],
    [76, 'v6f-fraction-part', 'Поиск части целого'],
    [83, 'v6f-reciprocal', 'Пара чисел с произведением один'],
    [86, 'v6f-fraction-divide', 'Замена деления умножением'],
    [94, 'v6f-whole-from-fraction', 'Восстановление целого по части'],
    [100, 'decimal', 'Как записать обыкновенную дробь в виде десятичной'],
    [103, null, 'Выделение кратчайшего периода', 0, 'makarychev7/#lesson/p01/4'],
    [107, 'v5f-round-decimal', 'Округление десятичной записи до нужного разряда'],
    [114, 'v6f-ratio-reduce', 'Сокращение отношения двух величин'],
    [120, 'v6f-proportion-missing', 'Поиск неизвестного члена пропорции'],
    [127, 'v6f-percent-ratio', 'Сколько процентов одно число составляет от другого'],
    [134, 'v6f-proportion-choice', 'Выбор прямой или обратной зависимости'],
    [141, 'v6f-ratio-split', 'Распределение общего количества в заданном отношении'],
  ];
  function edition(grade, rows, source, companion, id) {
    return {
      id, grade, workshopRoute: String(grade),
      title: 'Мерзляк, Полонский, Якир · Математика · ' + grade + ' класс',
      edition: 'Просвещение, 2022 · ' + (grade === 5 ? '9-е' : '8-е') + ' стереотипное издание',
      verifiedSource: 'https://my-uchebnik.ru/book/mathematics/5/mathematics-' + source + '.htm',
      sourceLabel: 'Сверить с учебником', companion,
      status: 'Практика к §§ 1–' + rows.length,
      note: 'Найди свой параграф. Кнопка открывает авторскую задачу MathExam по указанному навыку. Внутри можно разобрать решение по шагам.',
      remaining: 'Номера страниц относятся к изданию 2022 года. Каждая ссылка ведёт к практике одного из навыков параграфа.',
      mapping: rows.map(([page, skill, focus, seed = 0, externalPath], index) => ({
        section: index + 1, page, skill, focus, externalPath, seed,
      })),
    };
  }
  const fifthBook = catalog.books.find(book => book.id === 'merzlyak');
  const sixthId = 'merzlyak6-2022';
  Object.assign(fifthBook, edition(5, fifth, '00000097', {id:sixthId, grade:6}, fifthBook.id));
  const sixthBook=edition(6, sixth, '00000107', {id:fifthBook.id, grade:5}, sixthId);
  const proportions=sixthBook.mapping.find(row=>row.section===22);
  proportions.practicePath='/trainers/vilenkin6-proportion/index.html?task=third-pair-a';
  proportions.practiceLabel='Проверить третью пару';
  proportions.boardPath=proportions.practicePath;
  catalog.books.push(sixthBook);
})();
