/* Guidance for the existing practice steps. No changes to the authored
   examples, recordings, saved attempts or the exact answer checker. */
(function(root, create) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = create(require('./course.js'));
  else root.SovietPracticeSupport = create(root.SovietMath);
})(typeof window === 'undefined' ? globalThis : window, function(C) {
  'use strict';

  // Called after the exact checker has rejected the entry. Distinguish an
  // incomplete entry from a mathematical attempt, including an unmet request
  // to reduce a fraction or to use a particular denominator.
  function entryIssue(step, value) {
    const s = String(value).trim();
    if (!s) return 'Введи ответ на этот шаг.';
    if (step.raw) {
      if (step.raw.kind === 'comma') {
        return /^\d+[,.]$/.test(s) ? '' : 'Запиши найденную целую часть и сразу после неё запятую. Цифры после запятой пока не нужны.';
      }
      if (step.raw.kind === 'digit') return /^\d$/.test(s) ? '' : 'Здесь нужно записать одну цифру частного.';
      if (step.raw.kind === 'shift-factor') return /^\d+$/.test(s) ? '' : 'Напиши множитель целым числом.';
      return /^\d{1,8}(?:[,.]\d{1,4})?$/.test(s) ? '' : 'Впиши число без знаков действий, до четырёх цифр после запятой.';
    }
    if (Number.isFinite(C.number(s))) return '';
    if (/^\d+\s+\d+\s*\/\s*\d+$/.test(s) || /\/\s*[+−-]?0+(?:[,.]0+)?$/.test(s)) return '';
    if (step.checkKind === 'mixed-number') return 'Оставь пробел между целой частью и дробью. Дробную черту обозначь знаком «/».';
    if (step.checkKind || String(step.answer).includes('/')) return 'Запиши числитель и знаменатель через знак «/». Укажи оба числа.';
    return 'Введи только число, без слов и знаков единиц измерения. Десятичную часть отдели запятой.';
  }

  function percentage(plan, i) {
    const {whole, part, percent, unknown} = plan.visual;
    const [factor, product, goal] = {
      part: [100, whole + ' × ' + percent, 'число книг со сказками'],
      whole: [percent, part + ' × 100', 'число всех книг'],
      percent: [whole, part + ' × 100', 'число процентов']
    }[unknown];
    if (!i) return 'Сначала вычисли только ' + product + '. Пока оставь ' + factor + ' × x слева без изменений.';
    return 'Слева ' + factor + ' × x. Раздели полученное произведение ' + plan.steps[0].answer +
      ' на ' + factor + ', чтобы найти ' + goal + '.';
  }

  // Cues use only givens, the current question and accepted earlier steps.
  function cue(plan, i) {
    const s = plan.steps[i], v = plan.visual, id = plan.topicId;
    if (s.raw) {
      const d = plan.division.normalizedDivisor, cycle = plan.division.cycles[s.raw.cycle];
      switch (s.raw.kind) {
        case 'digit': return 'Найди наибольшую цифру, при умножении которой на ' + d + ' получится число не больше ' + cycle.partial + '.';
        case 'subtract': return 'Вычти из ' + cycle.partial + ' записанное внизу произведение ' + cycle.product + '. Остаток должен быть меньше ' + d + '.';
        case 'partial': return 'Припиши справа от оставшегося числа сносимую цифру. Прочитай новое число целиком.';
        case 'comma': return 'Деление целой части закончено. Отметь запятой переход к десятым в частном.';
        case 'shift-factor': return 'Сколько цифр после запятой у делителя ' + plan.division.task.divisor + '? Столько же нулей нужно в конце множителя.';
        case 'verify': return 'Умножь частное на ' + plan.division.task.divisor + (plan.division.remainder ? ' и прибавь остаток.' : '.') + ' Сравни с делимым.';
      }
    }
    if (v?.kind === 'percent') return percentage(plan, i);
    if (v?.kind === 'fraction-quantity') {
      if (v.unknown === 'part') return i === 0 ?
        'Знаменатель показывает, на сколько равных частей разделено целое. Найди величину одной части, разделив ' + v.whole + ' на ' + v.d + '.' :
        'Одна доля равна ' + plan.steps[0].answer + '. Сколько таких долей нужно взять? Посмотри на числитель ' + v.n + '.';
      return i === 0 ?
        'Сколько долей известно? Посмотри на числитель. Чтобы найти одну долю, раздели ' + v.part + ' на ' + v.n + '.' :
        'Одна доля равна ' + plan.steps[0].answer + '. Сколько таких долей в целом? Посмотри на знаменатель ' + v.d + '.';
    }
    if (v?.kind === 'column' && v.op !== '-') {
      const place = 10 ** i, a = Math.floor(v.a / place) % 10;
      const b = v.op === '+' ? Math.floor(v.b / place) % 10 : v.b;
      const carry = i ? Math.floor(Number(plan.steps[i-1].answer) / 10) : 0;
      return 'Вычисли ' + a + ' ' + v.op + ' ' + b + (carry ? ' и прибавь перенос ' + carry : '') + '. Введи весь результат этого действия.';
    }
    if (v?.common) {
      if (i !== plan.steps.length - 1) {
        const f = [v.a, v.b].filter(f => f.d !== v.common)[i];
        return 'Во сколько раз ' + v.common + ' больше ' + f.d + '? Умножь число долей ' + f.n + ' на этот множитель.';
      }
      if (v.op === 'divide') return 'Раздели число одинаковых долей в первом отрезке на число таких долей во втором.';
      const verb = v.op === 'add' ? 'Сложи числители' : 'Вычти второй числитель из первого';
      return verb + ' после приведения к знаменателю ' + v.common + '. Размер долей остаётся тем же.';
    }
    switch (id) {
      case 'multiply-by-ten-hundred': return 'Сосчитай нули в числе ' + v.factor + '. На столько же разрядов цифры сдвинутся влево. Справа допиши нули.';
      case 'divide-by-ten-hundred': return 'Сосчитай нули в числе ' + v.factor + '. Столько нулей справа можно убрать у делимого ' + v.value + '.';
      case 'motion-distance': return i ?
        'Раздели найденный путь ' + v.distance + ' км на время ' + v.time + ' ч. Сравни скорость с условием.' :
        'За час турист проходит ' + v.speed + ' км. Умножь это расстояние на число часов в пути.';
      case 'motion-speed': return i ?
        'Умножь найденную скорость на время поездки. Сравни путь с условием.' :
        'Поезд за каждый час проходит одинаковое расстояние. Раздели ' + v.distance + ' км на число часов в пути.';
      case 'groups':
      case 'times-table': return 'Число групп — ' + v.count + '. В каждой по ' + v.each + '. Запиши сумму одинаковых слагаемых.';
      case 'decimal-subtract': return i ? 'В сотых после запятой два знака. Отдели две цифры справа, при необходимости допиши нули слева.' :
        'Работай в сотых. Запиши числа друг под другом и начни вычитать с единиц.';
      case 'fraction-meaning': return [
        'Сосчитай все равные части полоски, включая незакрашенные.',
        'Теперь сосчитай только закрашенные части.',
        'Внизу запиши число всех равных частей, сверху — число закрашенных.'
      ][i];
      case 'fraction-reduce': return i ? 'Сколько групп закрашено? Запиши это число над найденным числом всех групп.' :
        'Раздели число мелких долей ' + v.a.d + ' на число долей в одной группе ' + v.grouping + '.';
      case 'fraction-equivalent': return i ? 'Умножь числитель и знаменатель на найденный множитель ' + plan.steps[0].answer + '.' :
        'Сравни прежний знаменатель ' + v.a.d + ' и новый ' + v.target + '. Во сколько раз долей стало больше?';
      case 'fraction-to-mixed': return i ? 'Найди остаток при делении. Запиши его над прежним знаменателем рядом с целой частью и проверь сокращение.' :
        'Сколько полных групп по ' + v.a.d + ' долей можно собрать из ' + v.a.n + '?';
      case 'mixed-to-fraction': return i ? 'Добавь оставшиеся доли к уже посчитанным. Размер доли сохраняется.' :
        'В каждой целой единице столько долей, сколько показывает знаменатель. Перемножь число целых и знаменатель.';
      case 'mixed-subtract-borrow': return [
        'Одна целая равна ' + v.a.d + '/' + v.a.d + '. Прибавь к числителю ' + v.a.n + ' ещё ' + v.a.d + '.',
        'Из найденного числа долей вычти ' + v.b.n + '. Запиши дробь с прежним знаменателем.',
        'После размена осталось целых единиц на одну меньше. Вычти из оставшихся целых ' + v.b.whole + ' и припиши найденную дробь.'
      ][i];
      case 'mixed-add-same-den': return [
        'Сложи только целые части. Дробные пока отложи.',
        'Сложи числители, сохраняя размер долей.',
        'Проверь, можно ли собрать из найденных долей ещё одно целое. Прибавь его к целым, если получилось, и проверь сокращение.'
      ][i];
      case 'fraction-multiply': if (!i) return 'Сосчитай ряды и столбцы. Перемножь эти числа, чтобы узнать число всех клеток.'; break;
      case 'decimal-place-value': return [
        'Посмотри на первый знак после запятой.',
        'Посмотри на второй знак после запятой. Нули тоже занимают свои места.',
        'В одной целой тысяча тысячных. Вырази каждую часть в тысячных и сложи.'
      ][i];
      case 'decimal-compare': return 'Поставь запятые друг под другом, допиши справа нули и сравни цифры слева направо.';
      case 'decimal-add': return i ? 'К сумме целых частей добавь найденные сотые. Каждая сотня сотых образует ещё одну целую.' :
        'Дополни обе дробные части нулями до двух знаков. Сложи только числа сотых.';
      case 'decimal-multiply': return i ?
        'Сосчитай все знаки после запятых в обоих множителях. Отдели столько цифр справа в найденном произведении.' :
        'Умножь целые числа ' + v.aInteger + ' и ' + v.bInteger + '. Запятую поставишь на следующем шаге.';
      case 'decimal-multiply-ten': return 'Сосчитай нули в множителе. Перенеси запятую вправо на столько же мест.';
      case 'decimal-divide-ten': return 'Сосчитай нули в делителе. Перенеси запятую влево на столько же мест.';
      case 'measure-time':
        if (i) return 'К минутам из полных часов прибавь оставшиеся минуты.';
        if (v.major === 1) return 'На циферблате 12 промежутков по 5 минут. Сосчитай минуты за полный оборот минутной стрелки.';
        return 'В одном часе 60 минут. Умножь число часов на 60.';
      case 'measure-length':
        if (i) return 'К сантиметрам из полных метров прибавь оставшиеся сантиметры.';
        if (v.major === 1) return 'В метре 10 дециметров, в каждом по 10 сантиметров. Перемножь эти числа.';
        return 'В одном метре 100 см. Умножь число метров на 100.';
    }
    return s.helper.join(' ');
  }

  function mistake(plan, i, value) {
    const s = plan.steps[i], v = plan.visual, id = plan.topicId;
    const same = answer => C.check(value, {answer});
    const fallback = cue(plan, i);
    if (/\/\s*[+−-]?0+(?:[,.]0+)?$/.test(value.trim())) return 'На ноль делить нельзя. Проверь, на сколько равных частей разбито целое.';
    if (s.checkKind === 'mixed-number') {
      if (/^\d+\s+\d+\s*\/\s*\d+$/.test(value.trim()) && !Number.isFinite(C.number(value))) return 'Дробная часть должна быть меньше единицы. Выдели из неё полные целые и прибавь их к целой части.';
      if (same(s.answer)) return 'Значение верное. Нужна смешанная запись с несократимой дробью. Отдели целые от дроби пробелом.';
    }
    if (s.checkKind === 'fraction-denominator' && same(s.answer)) return 'Значение верное. Запиши эту же часть со знаменателем ' + s.denominator + '.';
    if (s.checkKind === 'reduced-fraction' && same(s.answer)) return /^\d+\s*\/\s*\d+$/.test(value.trim()) ?
      'Значение верное. Найди общий делитель числителя и знаменателя больше единицы и сократи дробь.' :
      'Значение верное. Запиши результат несократимой обыкновенной дробью или целым числом.';
    if (s.raw?.kind === 'digit') {
      const d = plan.division.normalizedDivisor, partial = plan.division.cycles[s.raw.cycle].partial;
      const trial = Number(value) * d;
      return trial > partial ? 'Получилось бы ' + trial + ', а это больше ' + partial + '. Попробуй меньшую цифру.' :
        'После вычитания останется ' + (partial - trial) + '. Здесь помещается ещё хотя бы одна группа по ' + d + '. Попробуй большую цифру.';
    }
    if (s.raw?.kind === 'subtract' && Number(value.replace(',', '.')) >= +plan.division.normalizedDivisor)
      return 'Такой остаток ещё можно делить. ' + fallback;
    if (v?.kind === 'percent') {
      if (!i && same(plan.answer)) return 'Это ответ на весь вопрос. Сейчас требуется только произведение справа, до деления.';
      if (i && same(plan.steps[0].answer)) return 'Это произведение с прошлого шага. ' + fallback;
      if (i && id === 'percent-ratio' && same(v.part + '/' + v.whole)) return 'Получилась доля всех книг. Чтобы выразить её в процентах, умножь на 100.';
      if (i && id === 'percent-whole' && same((v.part * v.percent) + '/100'))
        return 'Так получилось бы, если взять ' + v.percent + '% от ' + v.part + '. Но ' + v.part + ' — уже часть. Найди количество книг, которое соответствует 100%.';
      if (i && id === 'percent-part' && same(v.whole + '/100'))
        return 'Столько приходится на один процент. В условии нужно взять ' + v.percent + '% от всех книг.';
      if (i && id === 'percent-whole' && same(v.part)) return 'Столько книг со сказками. Всех книг должно быть больше. ' + fallback;
    }
    if (id === 'number-from-fraction' && i && same(v.part * v.n + '/' + v.d))
      return 'Такую часть можно получить от ' + v.part + '. Здесь требуется восстановить целое, оно больше известной части. ' + fallback;
    if (v?.kind === 'fraction-quantity' && i && same(plan.steps[0].answer)) return 'Это только одна доля. ' + fallback;
    if (v?.kind === 'column' && v.op !== '-') {
      const total = Number(s.answer);
      if (total >= 10 && same(total % 10)) return 'Это цифра, которую надо оставить в столбике. Введи весь результат до переноса.';
      const carry = i ? Math.floor(Number(plan.steps[i-1].answer) / 10) : 0;
      if (carry && same(total - carry)) return 'Это результат без переноса. Прибавь ещё ' + carry + ' из предыдущего разряда.';
    }
    if (id === 'column-subtract' && i === 0 && v.a % 10 < v.b % 10 && same(v.b % 10 - v.a % 10))
      return 'Так получится, если поменять единицы местами. Вернись к верхнему числу и разменяй один десяток на десять единиц.';
    if (v?.kind === 'groups' && same(v.count + v.each)) return 'Это сумма числа групп и размера группы. Возьми по ' + v.each + ' в каждой группе и сосчитай всё вместе.';
    if (id === 'fraction-meaning' && i === 2 && same(v.a.d + '/' + v.a.n)) return 'Дробь перевёрнута. ' + fallback;
    if (id === 'measure-time' && same(v.major * 100 + (i ? v.minor : 0))) {
      if (!i && v.major === 1) return fallback;
      return 'В часе 60 минут, а при таком ответе выходит 100. ' + fallback;
    }
    if (id === 'decimal-multiply' && i && same(plan.steps[0].answer)) return 'Получилось произведение без запятой. ' + fallback;
    if (i === 0 && plan.steps.length > 1 && same(plan.answer)) return 'Этот ответ подходит ко всему примеру. Сейчас нужно найти промежуточный результат. ' + fallback;
    return fallback;
  }

  // One oral question per lesson. The follow-up exercise is deliberately
  // outside this result, in an existing Arzhenikov lesson on the same idea.
  const discussions = {
    bonds: ['a-ten', 'Как проверить, что после добавления коробка будет полной?'],
    compare: ['a-compare', 'Как по парам карандашей узнать, на сколько одно число больше другого?'],
    'add-ten': ['a-join', 'Если поменять местами две группы кубиков, изменится ли сумма?'],
    'subtract-ten': ['a-take', 'Как проверить вычитание, если вернуть взятые карандаши?'],
    'add-twenty': ['a-add-twenty', 'На какие две части ты разбил второе слагаемое? Почему именно так?'],
    'subtract-twenty': ['a-sub-twenty', 'Как узнать, сколько осталось убрать после остановки на десяти?'],
    'place-value': ['a-hundred', 'Что изменится в записи числа, если добавить один пучок из десяти палочек?'],
    stories: ['a-reserve', 'Что обозначает результат первого действия и зачем он нужен дальше?'],
    groups: ['a-groups', 'Как на рисунке показать, что обозначает каждый множитель?'],
    sharing: ['a-share', 'Как по числу учеников и тетрадей у каждого восстановить общее число тетрадей?'],
    'times-table': ['a-groups', 'Если повернуть рисунок на четверть оборота, что произойдёт с произведением?'],
    'column-add': ['a-add-hundred', 'Как узнать, когда придётся перенести единицу в соседний столбец?'],
    'column-subtract': ['a-sub-hundred', 'Откуда берутся десять дополнительных единиц при размене десятка?'],
    'column-multiply': ['a-groups', 'Какое слагаемое пришлось бы повторить, если заменить умножение сложением?'],
    order: ['c-mixed-actions', 'Как изменится первое действие, если добавить или убрать скобки?'],
    'divide-simple': ['w-one-digit', 'Как проверить частное умножением?'],
    'divide-zero': ['w-zero', 'Как изменится значение других цифр частного, если пропустить ноль?'],
    'divide-remainder': ['w-remainder', 'Почему остаток всегда меньше делителя?'],
    'divide-two': ['w-two-digit', 'Как доказать, что следующая цифра была бы слишком большой?'],
    'divide-decimal-natural': ['w-decimal-dividend', 'В какой момент нужно поставить запятую в частном?'],
    'divide-decimal': ['w-decimal-divisor', 'Почему при переносе запятой в делителе она сдвигается и в делимом?'],
    'fraction-meaning': ['f-meaning', 'Почему все части полоски должны быть одинаковыми?'],
    'fraction-reduce': ['f-reduce', 'Когда мы объединили доли, что осталось прежним на полоске?'],
    'fraction-add': ['f-add', 'Почему перед сложением понадобились доли одного размера?'],
    'fraction-multiply': ['f-multiply', 'Где на рисунке видны доли, закрашенные дважды?'],
    'fraction-divide': ['f-divide', 'Какая из двух дробей задаёт длину мерки?'],
    'decimal-add': ['d-add', 'Как по записи понять, какие цифры складывать друг с другом?'],
    'percent-part': ['c-percent', 'Что в задаче составляет 100% и как проверить, что найденная часть меньше целого?'],
    'percent-whole': ['f-whole-from-part', 'Почему найденное количество книг больше числа книг со сказками?'],
    'percent-ratio': ['c-percent', 'Что обозначает отношение числа книг со сказками к числу всех книг? Как выразить его в процентах?'],
    'number-neighbors': ['a-count', 'Сколько шагов нужно сделать от предыдущего числа до следующего за данным?'],
    'zero-actions': ['a-groups', 'Чем отличается прибавление нуля от умножения на ноль?'],
    'compare-three-digit': ['a-thousand', 'Какой разряд первым позволил определить большее число?'],
    'add-round-tens': ['a-round-tens', 'Почему вместо отдельных единиц удобно складывать пучки?'],
    'subtract-round-tens': ['a-round-tens', 'Сколько пучков убрали и сколько в них единиц?'],
    'add-two-digit-mental': ['a-add-hundred', 'Как проверить, что каждая часть второго слагаемого прибавлена один раз?'],
    'subtract-two-digit-mental': ['a-sub-hundred', 'Можно ли сначала вычесть единицы, а потом десятки?'],
    'multiply-by-ten-hundred': ['d-times-ten', 'В каком разряде окажется прежняя цифра единиц?'],
    'divide-by-ten-hundred': ['d-divide-ten', 'Каким умножением можно проверить ответ?'],
    'unknown-addend': ['b-missing-sum', 'Какое равенство получится, если подставить найденное слагаемое?'],
    'fraction-compare-same-den': ['f-compare', 'Как число закрашенных долей помогает сравнить две дроби?'],
    'fraction-compare-same-num': ['f-compare', 'Почему при одном и том же числителе больший знаменатель даёт меньшую дробь?'],
    'fraction-equivalent': ['f-equivalent', 'Что произошло с каждой долей после изменения знаменателя?'],
    'fraction-to-mixed': ['c-mixed', 'Как по остатку от деления записать дробную часть?'],
    'mixed-to-fraction': ['c-mixed', 'Сколько равных долей содержит каждое целое?'],
    'fraction-subtract': ['f-subtract', 'Как проверить полученную разность сложением дробей?'],
    'mixed-add-same-den': ['f-mixed', 'Как понять, получится ли из суммы дробных частей ещё одно целое?'],
    'mixed-subtract-borrow': ['f-mixed', 'На какие доли мы разменяли одну целую и как это отразилось в записи?'],
    'fraction-of-number': ['f-part-of', 'Что в условии говорит о том, сколько равных долей нужно взять?'],
    'number-from-fraction': ['f-whole-from-part', 'Сколько долей известно и сколько их в целом?'],
    'decimal-place-value': ['d-place', 'Какое место занимает каждая цифра после запятой?'],
    'decimal-compare': ['d-compare', 'Почему можно дописать ноль справа в дробной части числа?'],
    'decimal-subtract': ['d-subtract', 'Какую общую единицу ты выбрал для вычитания?'],
    'decimal-multiply': ['d-multiply', 'Как можно заранее оценить результат и проверить место запятой?'],
    'decimal-multiply-ten': ['d-times-ten', 'Почему цифры после умножения оказались в более крупных разрядах?'],
    'decimal-divide-ten': ['d-divide-ten', 'Как количество нулей в делителе связано с перемещением запятой?'],
    'measure-length': ['a-length', 'Как разложить ответ в сантиметрах обратно на метры и сантиметры?'],
    'measure-time': ['c-units', 'Почему для перевода часов в минуты нужен иной множитель, чем для метров и сантиметров?'],
    'motion-distance': ['d-applications', 'Как изменится путь, если время удвоить, а скорость оставить прежней?'],
    'motion-speed': ['d-applications', 'Почему при одной и той же скорости за одинаковое время проходят одинаковый путь?']
  };
  return {entryIssue, cue, mistake, discussions};
});
