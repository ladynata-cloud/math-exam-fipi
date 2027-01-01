// Условие строится из тех же параметров, по которым валидатор независимо проверяет ключ.
const templates = [
  {
    id: "arith-decimals",
    slug: "arith-decimals",
    title: "Действия с десятичными дробями",
    kindLabel: "Самостоятельная работа",
    grade: "5 класс",
    umk: ["Виленкин", "Мерзляк", "Петерсон"],
    durationMin: 15,
    diaryPrompt: "Покажите в тетради на примере, почему при умножении десятичных дробей сразу после запятой иногда появляется ноль.",
    slots: [
      {
        num: 1, points: 1, kind: "dec_add", answerType: "decimal",
        invariants: ["diffDecimalLengths", "carryInTenths"],
        teacherTrap: "Если ученик сложил десятые с сотыми, предложите записать числа запятая под запятой.",
        variants: [
          {a: "3,7", b: "0,48", answer: "4,18"},
          {a: "4,6", b: "0,57", answer: "5,17"},
          {a: "2,8", b: "0,64", answer: "3,44"},
          {a: "5,9", b: "0,36", answer: "6,26"},
        ],
      },
      {
        num: 2, points: 1, kind: "dec_sub", answerType: "decimal",
        invariants: ["diffDecimalLengths", "borrowFromInteger"],
        teacherTrap: "В уменьшаемом нет сотых. Допишите ноль справа и проследите, как одна единица переходит в десятые.",
        variants: [
          {a: "5,2", b: "1,47", answer: "3,73"},
          {a: "7,3", b: "2,84", answer: "4,46"},
          {a: "6,1", b: "3,52", answer: "2,58"},
          {a: "8,4", b: "2,79", answer: "5,61"},
        ],
      },
      {
        num: 3, points: 1, kind: "dec_mul_int", answerType: "decimal",
        invariants: ["carryInUnits", "nonUnitMultiplier"],
        teacherTrap: "При умножении десятых на целое число выделите полные единицы. Сколько десятых останется?",
        variants: [
          {a: "2,7", n: 3, answer: "8,1"},
          {a: "1,8", n: 4, answer: "7,2"},
          {a: "2,4", n: 4, answer: "9,6"},
          {a: "1,6", n: 3, answer: "4,8"},
        ],
      },
      {
        num: 4, points: 1, kind: "dec_mul_leading_zero", answerType: "decimal",
        invariants: ["leadingZeroAfterComma", "noTrailingZeroCollapse", "carryInUnits"],
        teacherTrap: "В произведении три знака после запятой. Попросите показать разряд десятых и объяснить появление нуля.",
        variants: [
          {a: "0,14", b: "0,3", answer: "0,042"},
          {a: "0,13", b: "0,6", answer: "0,078"},
          {a: "0,16", b: "0,4", answer: "0,064"},
          {a: "0,17", b: "0,3", answer: "0,051"},
        ],
      },
      {
        num: 5, points: 2, kind: "dec_div_int_append_zero", answerType: "decimal",
        invariants: ["quotientLessThanOne", "requiresZeroAppend"],
        teacherTrap: "Делимое меньше делителя. В частном сначала пишут 0, затем запятую. Припишите ноль к остатку и продолжите деление.",
        variants: [
          {a: "1,5", n: 6, answer: "0,25"},
          {a: "1,8", n: 5, answer: "0,36"},
          {a: "3,4", n: 5, answer: "0,68"},
          {a: "3,6", n: 8, answer: "0,45"},
        ],
      },
      {
        num: 6, points: 2, kind: "dec_div_shift_append", answerType: "integer",
        invariants: ["shiftAppendsZero", "nonTableDigits"],
        teacherTrap: "Перенесите запятую в обоих числах на два знака вправо. К делимому придётся приписать ноль.",
        variants: [
          {a: "1,8", b: "0,04", answer: "45"},
          {a: "2,8", b: "0,08", answer: "35"},
          {a: "3,9", b: "0,06", answer: "65"},
          {a: "4,4", b: "0,08", answer: "55"},
        ],
      },
      {
        num: 7, points: 2, kind: "dec_error_align", answerType: "decimal",
        invariants: ["fakeMatchesMisalignedSum", "answerNotInPrompt"],
        teacherTrap: "Ученик выровнял последние цифры и сложил десятые с сотыми. Выровняйте запятые и допишите ноль к первому числу.",
        variants: [
          {a: "2,4", b: "1,36", fake: "1,60", answer: "3,76"},
          {a: "3,5", b: "1,24", fake: "1,59", answer: "4,74"},
          {a: "4,2", b: "1,38", fake: "1,80", answer: "5,58"},
          {a: "5,3", b: "1,29", fake: "1,82", answer: "6,59"},
        ],
      },
    ],
  },
  {
    id: "calc-diagnostics",
    slug: "diagnostika-vychisleniy",
    title: "Диагностика вычислений",
    kindLabel: "Входная диагностика",
    grade: "5–7 классы",
    umk: ["Все УМК"],
    durationMin: 20,
    diaryPrompt: "Проверьте деление умножением. Как изменится ответ, если пропустить ноль в середине частного?",
    slots: [
      {
        num: 1, points: 1, kind: "nat_order_trap", answerType: "integer",
        invariants: ["roundSumTrap"],
        teacherTrap: "Круглая сумма отвлекает от порядка действий. Сначала нужно выполнить умножение.",
        variants: [
          {a: 24, b: 16, c: 5, answer: "104"},
          {a: 32, b: 18, c: 5, answer: "122"},
          {a: 46, b: 14, c: 5, answer: "116"},
          {a: 38, b: 12, c: 6, answer: "110"},
        ],
      },
      {
        num: 2, points: 1, kind: "nat_sub_across_zeros", answerType: "integer",
        invariants: ["doubleZeroMiddleAndUnitBorrow"],
        teacherTrap: "При вычитании через два нуля попросите показать, как изменились разряды сотен и десятков.",
        variants: [
          {a: 4002, b: 1356, answer: "2646"},
          {a: 5004, b: 1638, answer: "3366"},
          {a: 6003, b: 2475, answer: "3528"},
          {a: 7005, b: 2849, answer: "4156"},
        ],
      },
      {
        num: 3, points: 1, kind: "nat_div_mid_zero", answerType: "integer",
        invariants: ["zeroInMiddleOfQuotient"],
        teacherTrap: "Если в частном две цифры, проверьте разряд десятков. Умножение полученного ответа на делитель выявит пропуск нуля.",
        variants: [
          {a: 2418, b: 6, answer: "403"},
          {a: 3528, b: 7, answer: "504"},
          {a: 4832, b: 8, answer: "604"},
          {a: 2745, b: 9, answer: "305"},
        ],
      },
      {
        num: 4, points: 1, kind: "nat_div_ceil_word", answerType: "integer",
        invariants: ["remainderUnderHalfCapacity", "answerNotInPrompt"],
        teacherTrap: "Даже для небольшого остатка нужен ещё один микроавтобус. Сколько школьников иначе останется без места?",
        variants: [
          {total: 75, cap: 18, answer: "5"},
          {total: 99, cap: 16, answer: "7"},
          {total: 109, cap: 15, answer: "8"},
          {total: 148, cap: 18, answer: "9"},
        ],
      },
      {
        num: 5, points: 1, kind: "int_minus_mixed", answerType: "mixed_fraction",
        invariants: ["properIrreduciblePart"],
        teacherTrap: "Одну целую единицу представьте дробью со знаменателем вычитаемого. Уменьшилась ли целая часть на единицу?",
        variants: [
          {whole: 6, mWhole: 2, num: 3, den: 7, answer: "3 4/7"},
          {whole: 8, mWhole: 3, num: 5, den: 9, answer: "4 4/9"},
          {whole: 7, mWhole: 4, num: 3, den: 8, answer: "2 5/8"},
          {whole: 9, mWhole: 3, num: 2, den: 5, answer: "5 3/5"},
        ],
      },
      {
        num: 6, points: 1, kind: "dec_add", answerType: "decimal",
        invariants: ["diffDecimalLengths", "carryInTenths"],
        teacherTrap: "Если ученик сложил десятые с сотыми, попросите выровнять запятые.",
        variants: [
          {a: "3,8", b: "0,45", answer: "4,25"},
          {a: "5,7", b: "0,63", answer: "6,33"},
          {a: "4,9", b: "0,38", answer: "5,28"},
          {a: "2,6", b: "0,79", answer: "3,39"},
        ],
      },
      {
        num: 7, points: 1, kind: "dec_mul_leading_zero", answerType: "decimal",
        invariants: ["leadingZeroAfterComma", "noTrailingZeroCollapse", "carryInUnits"],
        teacherTrap: "В произведении три знака после запятой. Обсудите, почему в разряде десятых нужен ноль.",
        variants: [
          {a: "0,3", b: "0,18", answer: "0,054"},
          {a: "0,4", b: "0,16", answer: "0,064"},
          {a: "0,6", b: "0,13", answer: "0,078"},
          {a: "0,7", b: "0,12", answer: "0,084"},
        ],
      },
      {
        num: 8, points: 1, kind: "dec_div_shift_append", answerType: "integer",
        invariants: ["shiftAppendsZero", "nonTableDigits"],
        teacherTrap: "Обе запятые сдвигаются на два знака. Проверьте, не потерялся ли ноль в делимом.",
        variants: [
          {a: "2,7", b: "0,06", answer: "45"},
          {a: "3,3", b: "0,06", answer: "55"},
          {a: "2,6", b: "0,04", answer: "65"},
          {a: "1,4", b: "0,04", answer: "35"},
        ],
      },
    ],
  },
  {
    id: "fractions-meaning",
    slug: "obyknovennye-drobi",
    title: "Дроби без путаницы",
    kindLabel: "Рабочий лист",
    grade: "5–6 классы",
    umk: ["Виленкин", "Мерзляк", "Петерсон"],
    durationMin: 25,
    diaryPrompt: "Почему сумма двух дробей, каждая из которых больше половины, не может быть правильной дробью? Объясните в тетради.",
    slots: [
      {
        num: 1, points: 1, kind: "frac_ray_cells", answerType: "integer",
        invariants: ["nonUnitProperFraction", "answerNotInPrompt"],
        teacherTrap: "Сначала найдите длину одной доли. Для этого число клеток делят на знаменатель.",
        variants: [
          {unitCells: 18, num: 7, den: 9, answer: "14"},
          {unitCells: 24, num: 5, den: 8, answer: "15"},
          {unitCells: 28, num: 3, den: 7, answer: "12"},
          {unitCells: 30, num: 5, den: 6, answer: "25"},
        ],
      },
      {
        num: 2, points: 2, kind: "frac_order_three", answerType: "ordered_list",
        invariants: ["notAlreadySortedOrReversed", "digitOrderDeceptive"],
        teacherTrap: "Проверьте общий знаменатель и новые числители. Сортировка по исходным знаменателям здесь даёт неверный ответ.",
        variants: [
          {items: [[3, 4], [5, 6], [7, 12]], answer: "7/12; 3/4; 5/6"},
          {items: [[4, 5], [7, 10], [11, 15]], answer: "7/10; 11/15; 4/5"},
          {items: [[3, 4], [5, 8], [11, 16]], answer: "5/8; 11/16; 3/4"},
          {items: [[5, 6], [2, 3], [7, 9]], answer: "2/3; 7/9; 5/6"},
        ],
      },
      {
        num: 3, points: 2, kind: "frac_add_noncoprime", answerType: "mixed_fraction",
        invariants: ["nonCoprimeDenoms", "crossesOne"],
        teacherTrap: "Сумма больше единицы. Зачтите любой общий знаменатель при верном вычислении и выделении целой части.",
        variants: [
          {n1: 5, d1: 6, n2: 3, d2: 4, answer: "1 7/12"},
          {n1: 7, d1: 8, n2: 5, d2: 6, answer: "1 17/24"},
          {n1: 5, d1: 9, n2: 5, d2: 6, answer: "1 7/18"},
          {n1: 7, d1: 10, n2: 3, d2: 4, answer: "1 9/20"},
        ],
      },
      {
        num: 4, points: 2, kind: "mixed_sub_borrow", answerType: "mixed_fraction",
        invariants: ["nonCoprimeDenoms", "mandatoryBorrow"],
        teacherTrap: "Дробная часть уменьшаемого меньше дробной части вычитаемого. Попросите разложить одну целую единицу на доли.",
        variants: [
          {w1: 4, n1: 1, d1: 6, w2: 1, n2: 3, d2: 4, answer: "2 5/12"},
          {w1: 5, n1: 1, d1: 6, w2: 1, n2: 3, d2: 8, answer: "3 19/24"},
          {w1: 5, n1: 2, d1: 9, w2: 1, n2: 5, d2: 6, answer: "3 7/18"},
          {w1: 6, n1: 3, d1: 10, w2: 1, n2: 3, d2: 4, answer: "4 11/20"},
        ],
      },
      {
        num: 5, points: 2, kind: "frac_whole_from_rem", answerType: "integer",
        invariants: ["asymmetricParts", "wrongDivByPrintedFracIsInteger", "answerNotInPrompt"],
        teacherTrap: "Сначала найдите оставшуюся долю пути. Разделив остаток на уже пройденную долю, тоже можно получить целое число.",
        variants: [
          {num: 2, den: 5, remVal: 18, answer: "30"},
          {num: 3, den: 7, remVal: 24, answer: "42"},
          {num: 3, den: 8, remVal: 30, answer: "48"},
          {num: 4, den: 9, remVal: 20, answer: "36"},
        ],
      },
      {
        num: 6, points: 2, kind: "frac_mediant_error", answerType: "mixed_fraction",
        invariants: ["bothSummandsOverHalf"],
        teacherTrap: "Каждое слагаемое больше половины. Сумма больше единицы, а в ошибочном ответе получилась правильная дробь.",
        variants: [
          {n1: 2, d1: 3, n2: 3, d2: 5, answer: "1 4/15"},
          {n1: 3, d1: 4, n2: 2, d2: 3, answer: "1 5/12"},
          {n1: 3, d1: 5, n2: 3, d2: 4, answer: "1 7/20"},
          {n1: 4, d1: 7, n2: 2, d2: 3, answer: "1 5/21"},
        ],
      },
    ],
  },
  {
    id: "percents-whole",
    slug: "procenty",
    title: "Проценты и целое",
    kindLabel: "Самостоятельная работа",
    grade: "6–7 классы",
    umk: ["Виленкин", "Мерзляк", "Макарычев"],
    durationMin: 25,
    diaryPrompt: "Почему повышение цены на 20 % и снижение новой цены на 20 % не возвращают прежнюю цену? Покажите на примере.",
    slots: [
      {
        num: 1, points: 1, kind: "pct_part_of_whole", answerType: "integer",
        invariants: ["nonTrivialPercent", "answerNotInPrompt"],
        teacherTrap: "Проверьте, какое число принято за 100 %. Один процент равен сотой доле этого числа.",
        variants: [
          {pct: 15, base: 240, answer: "36"},
          {pct: 18, base: 250, answer: "45"},
          {pct: 24, base: 350, answer: "84"},
          {pct: 35, base: 180, answer: "63"},
        ],
      },
      {
        num: 2, points: 2, kind: "pct_restore_before_discount", answerType: "integer",
        invariants: ["wrongAddPctIsInteger", "answerNotInPrompt"],
        teacherTrap: "После скидки остаётся меньше 100 % прежней цены. Разделите новую цену на оставшуюся долю.",
        variants: [
          {discountPct: 20, newPrice: 3600, answer: "4500"},
          {discountPct: 15, newPrice: 3400, answer: "4000"},
          {discountPct: 25, newPrice: 3900, answer: "5200"},
          {discountPct: 30, newPrice: 4200, answer: "6000"},
        ],
      },
      {
        num: 3, points: 2, kind: "pct_growth_rate", answerType: "integer",
        invariants: ["increasingPrice", "answerNotInPrompt"],
        teacherTrap: "Прибавку нужно разделить на прежнюю стоимость билета. Затем выразите долю в процентах.",
        variants: [
          {oldPrice: 400, newPrice: 500, answer: "25"},
          {oldPrice: 800, newPrice: 920, answer: "15"},
          {oldPrice: 250, newPrice: 325, answer: "30"},
          {oldPrice: 600, newPrice: 810, answer: "35"},
        ],
      },
      {
        num: 4, points: 2, kind: "pct_two_step_sym", answerType: "integer",
        invariants: ["strictDropBelowInitial", "answerNotInPrompt"],
        teacherTrap: "Второй раз проценты считают от повышенной цены. Поэтому рублёвая скидка больше исходной прибавки.",
        variants: [
          {price: 2000, pct: 10, answer: "1980"},
          {price: 3000, pct: 20, answer: "2880"},
          {price: 4000, pct: 15, answer: "3910"},
          {price: 2400, pct: 25, answer: "2250"},
        ],
      },
      {
        num: 5, points: 2, kind: "pct_two_step_compound", answerType: "integer",
        invariants: ["differsFromNaiveSum", "answerNotInPrompt"],
        teacherTrap: "Перемножьте коэффициенты роста. Чтобы найти прирост, вычтите единицу из полученного множителя.",
        variants: [
          {p1: 20, p2: 10, answer: "32"},
          {p1: 20, p2: 25, answer: "50"},
          {p1: 30, p2: 20, answer: "56"},
          {p1: 40, p2: 15, answer: "61"},
        ],
      },
    ],
  },
  {
    id: "linear-equations",
    slug: "lineynye-uravneniya",
    title: "Линейные уравнения по шагам",
    kindLabel: "Карточки и работа над ошибками",
    grade: "6–7 классы",
    umk: ["Макарычев", "Мерзляк", "Виленкин"],
    durationMin: 25,
    diaryPrompt: "Проверьте корень подстановкой в исходное уравнение. Какие значения получились слева и справа?",
    slots: [
      {
        num: 1, points: 1, kind: "eq_subtrahend_neg", answerType: "integer",
        invariants: ["negativeRootNonUnitCoeff"],
        teacherTrap: "Проверьте знак при x после вычитания свободного члена из обеих частей. Корень отрицательный.",
        variants: [
          {a: 7, k: 3, b: 19, answer: "−4"},
          {a: 5, k: 4, b: 25, answer: "−5"},
          {a: 9, k: 2, b: 23, answer: "−7"},
          {a: 8, k: 5, b: 23, answer: "−3"},
        ],
      },
      {
        num: 2, points: 2, kind: "eq_minus_parens", answerType: "integer",
        invariants: ["nonUnitCoeff", "signErrorGivesIntegerRoot"],
        teacherTrap: "После раскрытия скобок постоянное слагаемое положительно. Ошибка знака тоже даёт целый корень. Проверьте подстановкой.",
        variants: [
          {p: 7, k: 2, m: 2, n: 3, r: 15, answer: "3"},
          {p: 8, k: 3, m: 2, n: 4, r: 20, answer: "4"},
          {p: 9, k: 2, m: 3, n: 6, r: 18, answer: "2"},
          {p: 10, k: 3, m: 2, n: 4, r: 32, answer: "5"},
        ],
      },
      {
        num: 3, points: 2, kind: "eq_both_sides_dec", answerType: "decimal",
        invariants: ["nonUnitCoeff", "nonIntegerFiniteDecimal"],
        teacherTrap: "Корень может быть нецелым. При подстановке удобно умножить обе части равенства на 10.",
        variants: [
          {a: 6, b: 3, c: 2, d: 7, answer: "2,5"},
          {a: 8, b: 5, c: 3, d: 2, answer: "1,4"},
          {a: 7, b: 4, c: 2, d: 9, answer: "2,6"},
          {a: 9, b: 6, c: 5, d: 8, answer: "3,5"},
        ],
      },
      {
        num: 4, points: 2, kind: "eq_parens_neg_transfer", answerType: "integer",
        invariants: ["negativeLeftCoeff"],
        teacherTrap: "При переносе слагаемых с x влево получается отрицательный коэффициент. Проверьте оба знака перед делением.",
        variants: [
          {a: 2, b: 4, c: 5, d: 2, answer: "6"},
          {a: 3, b: 3, c: 5, d: 1, answer: "7"},
          {a: 2, b: 7, c: 6, d: 1, answer: "5"},
          {a: 3, b: 5, c: 6, d: 2, answer: "9"},
        ],
      },
      {
        num: 5, points: 2, kind: "eq_fractions_rhs", answerType: "integer",
        invariants: ["forgotScaleRhsIsInteger", "forgotSignFlipIsInteger"],
        teacherTrap: "Умножьте обе части на 6. Перед второй скобкой получится −3. В правой части число тоже умножается на 6.",
        variants: [
          {a: -1, b: 3, k: 2, answer: "2"},
          {a: -3, b: 1, k: 2, answer: "6"},
          {a: 1, b: 3, k: 4, answer: "7"},
          {a: -5, b: 3, k: 2, answer: "4"},
        ],
      },
      {
        num: 6, points: 2, kind: "eq_word_transfer", answerType: "integer",
        invariants: ["oneSideForgotAddGivesInteger", "answerNotInPrompt"],
        teacherTrap: "Пусть x кг было во втором ящике. Если переложили m кг, то 4x − m = x + m. Количество меняется в обоих ящиках.",
        variants: [
          {ratio: 4, moved: 12, answer: "8"},
          {ratio: 4, moved: 15, answer: "10"},
          {ratio: 4, moved: 18, answer: "12"},
          {ratio: 4, moved: 21, answer: "14"},
        ],
      },
    ],
  },
  {
    id: "triangles-congruence",
    slug: "ravenstvo-treugolnikov",
    title: "Учимся доказывать равенство треугольников",
    kindLabel: "Геометрический практикум",
    grade: "7 класс",
    umk: ["Атанасян", "Мерзляк", "Погорелов"],
    durationMin: 30,
    diaryPrompt: "Постройте чертёж к задаче. Какие три пары равных элементов вы использовали в доказательстве?",
    slots: [
      {
        num: 1, points: 2, kind: "tg_vertex_map", answerType: "integer",
        invariants: ["allThreeAnglesDistinct", "permutationChangesAnswer", "answerNotInPrompt"],
        teacherTrap: "Сопоставьте вершины по порядку записи треугольников. Найдите неизвестный угол по сумме углов треугольника.",
        variants: [
          {tri1: "ABC", tri2: "MKN", given: {A: 42, B: 63}, askMinuend: "N", askSubtrahend: "M", answer: "33"},
          {tri1: "ABC", tri2: "KPF", given: {A: 38, C: 76}, askMinuend: "P", askSubtrahend: "K", answer: "28"},
          {tri1: "ABC", tri2: "DFE", given: {B: 46, C: 79}, askMinuend: "E", askSubtrahend: "D", answer: "24"},
          {tri1: "ABC", tri2: "RTS", given: {A: 44, B: 58}, askMinuend: "S", askSubtrahend: "T", answer: "20"},
        ],
      },
      {
        num: 2, points: 1, kind: "tg_sas_angle", answerType: "symbolic",
        invariants: ["angleStrictlyBetweenSides"],
        teacherTrap: "Нужен угол между данными сторонами. Найдите их общую вершину в каждом треугольнике.",
        variants: [
          {pair1: ["AB", "DE"], pair2: ["BC", "EF"], answer: "∠B = ∠E"},
          {pair1: ["AB", "KM"], pair2: ["AC", "KN"], answer: "∠A = ∠K"},
          {pair1: ["BC", "QR"], pair2: ["AC", "PR"], answer: "∠C = ∠R"},
          {pair1: ["MN", "ST"], pair2: ["NP", "TK"], answer: "∠N = ∠T"},
        ],
      },
      {
        num: 3, points: 2, kind: "tg_asa_perimeter", answerType: "integer",
        invariants: ["validTriangleInequality", "distinctTriangleSides", "answerNotInPrompt"],
        teacherTrap: "OA = OB, углы при O вертикальные, углы при A и B равны. По второму признаку треугольники равны. Поэтому OC = OD = P − AB/2 − BD.",
        variants: [
          {P: 24, AB: 14, BD: 8, answer: "9"},
          {P: 27, AB: 16, BD: 9, answer: "10"},
          {P: 30, AB: 18, BD: 10, answer: "11"},
          {P: 21, AB: 12, BD: 8, answer: "7"},
        ],
      },
      {
        num: 4, points: 2, kind: "tg_sss_kite", answerType: "integer",
        invariants: ["allThreeAnglesDistinct", "answerNotInPrompt"],
        teacherTrap: "Сторона AC общая, две другие пары сторон равны по условию. По третьему признаку треугольники равны. Тогда ∠ADC = ∠ABC = 180° − ∠BAC − ∠BCA.",
        variants: [
          {alpha: 35, gamma: 50, answer: "95"},
          {alpha: 40, gamma: 55, answer: "85"},
          {alpha: 28, gamma: 47, answer: "105"},
          {alpha: 32, gamma: 38, answer: "110"},
        ],
      },
    ],
  },
];

export function taskPrompt(kind, v) {
  const { a, b, c, d, n, k, num, den, n1, n2, d1, d2 } = v;
  switch (kind) {
    case "dec_add": return `Вычислите: ${a} + ${b}.`;
    case "dec_sub":
    case "nat_sub_across_zeros": return `Вычислите: ${a} − ${b}.`;
    case "dec_mul_int": return `Вычислите: ${a} · ${n}.`;
    case "dec_mul_leading_zero": return `Вычислите: ${a} · ${b}.`;
    case "dec_div_int_append_zero": return `Вычислите: ${a} : ${n}.`;
    case "dec_div_shift_append":
    case "nat_div_mid_zero": return `Вычислите: ${a} : ${b}.`;
    case "dec_error_align": return `При сложении столбиком получили ${a} + ${b} = ${v.fake}. Объясните ошибку и найдите верную сумму.`;
    case "nat_order_trap": return `Вычислите: ${a} + ${b} · ${c}.`;
    case "nat_div_ceil_word": return `В поездку едут ${v.total} школьников. Один микроавтобус вмещает ${v.cap} пассажиров. Сколько микроавтобусов нужно как минимум?`;
    case "int_minus_mixed": return `Вычислите: ${v.whole} − ${v.mWhole} ${num}/${den}.`;
    case "frac_ray_cells": return `Единичный отрезок на луче занимает ${v.unitCells} клеток. На сколько клеток от нуля отстоит точка A(${num}/${den})?`;
    case "frac_order_three": return `Приведите к наименьшему общему знаменателю и расположите по возрастанию: ${v.items.map(pair => pair.join("/")).join(", ")}.`;
    case "frac_add_noncoprime": return `Вычислите и выделите целую часть: ${n1}/${d1} + ${n2}/${d2}.`;
    case "mixed_sub_borrow": return `Вычислите: ${v.w1} ${n1}/${d1} − ${v.w2} ${n2}/${d2}.`;
    case "frac_whole_from_rem": return `Турист прошёл ${num}/${den} маршрута. Осталось пройти ${v.remVal} км. Сколько километров во всём маршруте?`;
    case "frac_mediant_error": return `Ученик записал ${n1}/${d1} + ${n2}/${d2} = ${n1+n2}/${d1+d2}. Сравните каждое слагаемое с 1/2 и объясните ошибку. Найдите верную сумму.`;
    case "pct_part_of_whole": return `Найдите ${v.pct} % от числа ${v.base}.`;
    case "pct_restore_before_discount": return `После скидки ${v.discountPct} % куртка стоит ${v.newPrice} руб. Сколько рублей она стоила до скидки?`;
    case "pct_growth_rate": return `Цена билета выросла с ${v.oldPrice} до ${v.newPrice} руб. На сколько процентов подорожал билет?`;
    case "pct_two_step_sym": return `Товар стоил ${v.price} руб. Цену повысили на ${v.pct} %, затем новую цену снизили на ${v.pct} %. Сколько рублей стоит товар теперь?`;
    case "pct_two_step_compound": return `Цену повысили на ${v.p1} %, затем новую цену повысили ещё на ${v.p2} %. На сколько процентов выросла первоначальная цена?`;
    case "eq_subtrahend_neg": return `Решите и проверьте подстановкой: ${a} − ${k}x = ${b}.`;
    case "eq_minus_parens": return `Решите уравнение: ${v.p}x − ${k}(${v.m}x − ${n}) = ${v.r}.`;
    case "eq_both_sides_dec": return `Решите уравнение ${a}x − ${b} = ${c}x + ${d}. Запишите корень десятичной дробью.`;
    case "eq_parens_neg_transfer": return `Решите уравнение: ${a}(x + ${b}) = ${c}(x − ${d}).`;
    case "eq_fractions_rhs": return `Решите уравнение: (5x ${a < 0 ? "−" : "+"} ${Math.abs(a)})/6 − (x − ${b})/2 = ${k}.`;
    case "eq_word_transfer": return `В первом ящике в ${v.ratio} раза больше яблок, чем во втором. Из первого во второй переложили ${v.moved} кг, и яблок стало поровну. Сколько килограммов было во втором ящике? Решите уравнением.`;
    case "tg_vertex_map": {
      const angles = Object.entries(v.given).map(([letter, value]) => `∠${letter} = ${value}°`);
      return `Δ${v.tri1} = Δ${v.tri2}, ${angles.join(", ")}. Найдите разность ∠${v.askMinuend} − ∠${v.askSubtrahend} в градусах.`;
    }
    case "tg_sas_angle": {
      const names = [0, 1].map(i => [...new Set(v.pair1[i] + v.pair2[i])].join(""));
      return `В треугольниках ${names.join(" и ")} даны ${v.pair1.join(" = ")} и ${v.pair2.join(" = ")}. Равенство каких углов нужно добавить для применения первого признака?`;
    }
    case "tg_asa_perimeter": return `Отрезки AB и CD пересекаются в точке O, середине AB. Известно, что ∠OAC = ∠OBD. Докажите равенство ΔOAC и ΔOBD. Найдите OC, если периметр ΔOBD равен ${v.P} см, AB = ${v.AB} см, BD = ${v.BD} см.`;
    case "tg_sss_kite": return `В четырёхугольнике ABCD даны AB = AD и BC = DC. Докажите равенство ΔABC и ΔADC. Найдите ∠ADC, если ∠BAC = ${v.alpha}°, ∠BCA = ${v.gamma}°.`;
    default: throw new Error(`Неизвестный вид задания: ${kind}`);
  }
}

export const WORKSHEETS_5_7 = templates.map(ws => ({
  ...ws,
  slots: ws.slots.map(slot => ({
    ...slot,
    variants: slot.variants.map(v => ({ ...v, prompt: taskPrompt(slot.kind, v) }))
  }))
}));
