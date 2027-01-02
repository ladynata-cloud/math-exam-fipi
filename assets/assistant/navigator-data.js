(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MathExamPublicAssistantData = api;
})(typeof window === 'object' ? window : null, function () {
  'use strict';

  // Reviewed public destinations, not a conversation store or a model prompt.
  // Keep URLs literal: neither a query nor the current path may create a link.
  var rows = [
    // Public lessons only. The two self-contained /learning/ HTML pages do
    // not sign a pupil in or read assignments. Their URLs are literal.
    ['percent-intro', 'Просто проценты с нуля · 20 заданий', '/trainers/prosto-procenty-6.html', 'Основы', ['проценты', 'процент от числа', 'шоколадка', 'конфеты'], {grades:[6]}],
    ['percent-guided', 'Проценты через пропорцию · 6 задач по шагам', '/learning/grade6-percent-proportions/index.html', 'Основы', ['проценты', 'по шагам', 'таблица', 'пропорция'], {grades:[6]}],
    ['percent-words', 'Составить пропорцию по условию · 16 задач', '/trainers/percent-proportion-word-problems-6.html', 'Основы', ['проценты', 'текстовые задачи', 'крайние и средние члены'], {grades:[6]}],
    ['percent-solo', 'Проверить себя · 9 задач на проценты', '/learning/grade6-percent-proportions/practice.html', 'Основы', ['проценты', 'самостоятельно', 'пропорция'], {grades:[6]}],
    ['percent-route', 'От долей к пропорциям · 6 класс', '/trainers/proportions-percent-route-6.html', 'Основы', ['проценты', 'отношения', 'пропорции', 'распределение'], {grades:[6]}],
    ['percent-compare', 'Часть, целое или процент · 5–6 классы', '/trainers/percent-part-whole-trainer.html', 'Основы', ['процент', 'выбрать правило', 'часть и целое'], {grades:[5,6]}],
    ['percent-part', 'Найти процент от числа', '/trainers/oge-basics/percentages/percent-of-number-and-whole.html?start=part', 'Основы', ['процент от числа', 'найти часть']],
    ['percent-pick', 'Определить, что спрашивают в задаче', '/trainers/oge-basics/percentages/percent-choose-question.html', 'Основы', ['проценты', 'запутался в условии']],
    ['percent-change', 'Увеличение и уменьшение на процент', '/trainers/oge-basics/percentages/percent-change.html', 'Основы', ['скидки', 'наценка', 'цена', 'изменение на процент']],
    ['percent-discount', 'Скидка и новая цена · закрасить клетки', '/topics/procenty/', 'Основы', ['скидка', 'новая цена', 'квадрат из ста клеток']],
    ['percent-oge', 'ОГЭ · проценты в таблицах', '/trainers/oge-1-5-trainers/percent-table-trainer.html', 'ОГЭ', ['проценты', 'таблица', 'практические задачи']],
    ['percent-vilenkin', 'Виленкин · 8 задач на проценты', '/trainers/vilenkin6-percent/', 'Учебники', ['виленкин', 'проценты', 'доска'], {grades:[6]}],
    ['ratios-vilenkin', 'Виленкин · отношения и пропорции', '/trainers/vilenkin6-proportion/', 'Учебники', ['виленкин', 'отношения', 'масштаб'], {grades:[6]}],
    ['percent-peterson', 'Петерсон · задачи на проценты', '/school/peterson6/topics/zadachi-na-procenty/', 'Учебники', ['петерсон', 'проценты', 'полоска'], {grades:[6]}],
    ['proportion-step', 'Пропорция по шагам', '/trainers/oge-basics/percentages/proportion.html', 'Основы', ['пропорция', 'прямая зависимость']],
    ['arzhenikov-map', 'Город маленьких дел · карта занятий', '/trainers/oge-basics/multiplication-division/arzhenikov-map.html', 'Арифметика', ['аржеников', 'город маленьких дел', 'карта']],
    ['arzhenikov', 'Метод Арженикова · 82 урока', '/topics/metod-arzhenikova/', 'Арифметика', ['аржеников', 'арифметика с нуля']],
    ['fraction-studio', 'Мастерская дробей · половина и треть', '/foundations/fraction-studio.html', 'Основы', ['доли', 'лента', 'сложение дробей']],
    ['negative-steps', 'Сложение и вычитание отрицательных чисел', '/trainers/oge-basics/negative-add-subtract.html', 'Основы', ['отрицательные числа', 'минус']],
    ['motion', 'Скорость, время и расстояние', '/trainers/motion-grade6/', 'Основы', ['задачи на движение', 'скорость', 'путь', 'время'], {grades:[6]}],
    ['motion-river', 'Движение по реке · скорость течения', '/trainers/motion-grade6/river-lab.html', 'Основы', ['скорость', 'лодка', 'против течения'], {grades:[6]}],
    ['like-terms', 'Фабрика подобных слагаемых', '/trainers/like-terms-factory.html', 'Алгебра', ['приведение подобных слагаемых', 'коэффициент']],
    ['like-terms-train', 'Приводить подобные слагаемые', '/trainers/like-terms-trainer.html', 'Алгебра', ['подобные слагаемые', 'упростить выражение']],
    ['linear-lab', 'Линейные уравнения · опыты с весами', '/equations/linear-pilot/', 'Алгебра', ['линейные уравнения', 'весы']],
    ['discriminant', 'Дискриминант и корни квадратного уравнения', '/school/makarychev8/topics/diskriminant-korni/', 'Алгебра', ['макарычев', 'квадратное уравнение', 'дискриминант'], {grades:[8]}],
    ["atlas-parallelogram","Параллелограмм и его свойства","/geometry-course/atlas/parallelogram.html","Геометрия",[]],
    ["atlas-area-parallelogram","Площадь параллелограмма","/geometry-course/atlas/area-parallelogram.html","Геометрия",[]],
    ["atlas-trapezoid","Трапеция, основания и средняя линия","/geometry-course/atlas/trapezoid.html","Геометрия",[]],
    ["atlas-area-trapezoid","Площадь трапеции","/geometry-course/atlas/area-trapezoid.html","Геометрия",[]],
    ["equation-brackets","Скобки и подобные слагаемые","/equations/#brackets","Алгебра",[]],
    ["equation-both","Неизвестное в обеих частях уравнения","/equations/#both","Алгебра",[]],
    ["equation-fractions","Уравнения с дробными коэффициентами","/equations/#fractions","Алгебра",[]],
    ["equation-identity","Сколько корней у линейного уравнения","/equations/#identity","Алгебра",[]],
    ["equation-rational","Дробные уравнения и запретные значения","/equations/#rational","Алгебра",[]],
    ["equation-quadratic","Квадратные уравнения","/equations/#quadratic","Алгебра",[]],
    ["first-point","Точка на прямой и на отрезке · занятие без входа","/grade7/geometry-rebuild/#lesson-grade7-r-point-membership","Геометрия",[]],
    ["atlas-area-triangle","Площадь треугольника","/geometry-course/atlas/area-triangle.html","Геометрия",[]],
    ["atlas-right-triangle","Прямоугольный треугольник","/geometry-course/atlas/right-triangle.html","Геометрия",[]],
    ["vieta","Теорема Виета · Макарычев, 8 класс","/school/makarychev8/#lesson/p23","Алгебра",[]],
    ['fraction-domain', 'Сокращение алгебраических дробей и ОДЗ', '/school/makarychev8/topics/sokrashchenie-drobei-odz/', 'Алгебра', ['одз', 'область допустимых значений', 'алгебраические дроби'], {grades:[8]}],
    ['linear-inequality', 'Линейные неравенства по шагам', '/trainers/linear-inequalities-stepwise.html', 'Алгебра', ['линейные неравенства', 'знак неравенства']],
    ['quadratic-inequality', 'Квадратные неравенства · парабола и промежутки', '/trainers/quadratic-inequalities-visual.html', 'Алгебра', ['квадратные неравенства', 'парабола']],
    ['square-roots', 'Квадратные корни с нуля · 8 класс', '/trainers/grade8-square-roots.html', 'Алгебра', ['квадратный корень', 'извлечение корня'], {grades:[8]}],
    ['squares', 'Таблица квадратов и пифагоровы тройки', '/trainers/grade8-roots-pythagoras.html', 'Алгебра', ['таблица квадратов', 'свойства корней', 'пифагоровы тройки'], {grades:[8]}],
    ['muravin', 'Муравин · алгебра 7 класса', '/trainers/muravin7/', 'Учебники', ['муравин', 'многочлены', 'вероятность'], {grades:[7]}],
    ['nelin', 'Нелин и Лазарев · алгебра 10–11 классов', '/school/nelin/', 'Учебники', ['нелин', 'лазарев'], {grades:[10,11]}],
    ['statistics', 'Вероятность и статистика · Тюрин', '/trainers/tyurin-statistics/', 'Учебники', ['тюрин', 'статистика', 'таблицы', 'диаграммы', 'регрессия']],
    ['random-variable', 'Случайная величина и её распределение', '/trainers/tyurin-statistics/discrete-lab.html', 'Вероятность', ['случайная величина', 'исходы', 'распределение']],
    ['geometry-memory', 'Геометрия по памяти · 7–11 классы', '/geometry-memory/', 'Геометрия', ['геометрия по памяти', 'повторить теоремы', 'теория планиметрии', 'теория стереометрии', 'карточки по геометрии']],
    ['geometry-first', 'Первые задачи по геометрии · Атанасян', '/geometry-course/first-steps/', 'Геометрия', ['атанасян', 'начало геометрии', 'построения']],
    ['triangle-sum', 'Сумма углов треугольника', '/geometry-course/trainers/ch4-p1-t1-angle-sum-lab.html', 'Геометрия', ['сумма углов треугольника']],
    ['triangle-isosceles', 'Равнобедренный треугольник', '/geometry-course/trainers/ch2-p2-t2-isosceles-intro.html', 'Геометрия', ['равнобедренный треугольник', 'боковые стороны']],
    ['transversal', 'Восемь углов при секущей', '/geometry-course/trainers/ch3-p1-t2-eight-angles.html', 'Геометрия', ['накрест лежащие', 'односторонние', 'соответственные углы']],
    ['sections', 'Сечения с нуля · куб, призма и пирамида', '/stereo-course/sections/', 'Геометрия', ['сечения', 'стереометрия', 'построение']],
    ['cube-section', 'Почему сечение куба бывает шестиугольником', '/topics/sechenie-kuba/', 'Геометрия', ['куб', 'сечение куба', 'шестиугольник']],
    ['college-vectors', 'Колледж · векторы в пространстве', '/trainers/college-vectors/', 'Колледж', ['колледж', 'векторы', 'скалярное произведение', 'смешанное произведение']],
    ['college-stereo', 'Колледж · стереометрия', '/trainers/college-stereometry/', 'Колледж', ['колледж', 'стереометрия', 'многогранники']],
    ['college-logs', 'Логарифмы с нуля · 60 задач', '/trainers/college-logarithms/', 'Колледж', ['колледж', 'логарифмы', 'определение', 'свойства']],
    ['logs', 'Логарифмы и степени по шагам', '/trainers/log-powers/', 'Алгебра', ['логарифмы', 'степени', 'егэ база']],
    ['logs-base-18', 'Базовый ЕГЭ № 18 · неравенства со степенями и логарифмами', '/ege-baza/inequality-match/powers-logs.html', 'ЕГЭ', ['логарифмы', 'неравенства', 'степени']],
    ['space-14', 'Стереометрия · векторы и метод координат', '/ege-profil/space-methods/', 'ЕГЭ', ['профиль', 'стереометрия', 'пространство', 'егэ 14']],
    ['numbers-19', 'Профильный ЕГЭ № 19 · числа и их свойства', '/ege-profil/trainers/numbers-t19.html', 'ЕГЭ', ['делимость', 'числа и их свойства', 'егэ 19']],
    ['parameters-18', 'Профильный ЕГЭ № 18 · параметр на графике', '/ege-profil/trainers/parameters-t18.html', 'ЕГЭ', ['параметр', 'профильный егэ 18']],
    ['graph-lab', 'Линейная функция · изменить график', '/trainers/discovery-workshop.html?topic=graph&start=practice', 'Алгебра', ['график прямой', 'коэффициент наклона', 'линейная функция']],
    ['derivative-lab', 'Производная · от секущей к касательной', '/trainers/discovery-workshop.html?topic=derivative&start=practice', 'Алгебра', ['производная', 'касательная', 'наклон']],
    ['probability-lab', 'Опыты с вероятностью', '/trainers/discovery-workshop.html?topic=probability&start=practice', 'Вероятность', ['вероятность', 'опыт', 'частота']],
    ['merzlyak8-algebra', 'Мерзляк · алгебра 8 класса, 2022', '/trainers/merzlyak8-2022/', 'Учебники', ['мерзляк', 'алгебра', 'парабола', 'гипербола'], {grades:[8]}],
    ['merzlyak9-algebra', 'Мерзляк · алгебра 9 класса, 2014', '/trainers/merzlyak9-2014/', 'Учебники', ['мерзляк', 'алгебра', 'неравенства'], {grades:[9]}],
    ['makarychev9-2017', 'Макарычев · алгебра 9 класса, 2017', '/trainers/makarychev9-2017/', 'Учебники', ['макарычев', 'алгебра', 'графики', 'практикумы'], {grades:[9]}],
    ['percent-oge-course', 'ОГЭ · проценты и пропорции', '/oge/#oge-percent', 'ОГЭ', ['огэ', 'проценты', 'процент от числа']],
    ['percent-base-15', 'Базовый ЕГЭ № 15 · проценты', '/ege-baza/#task?pos=15', 'ЕГЭ', ['егэ база', 'проценты', 'процент от числа']],
    ["vpr", "ВПР по математике: выбрать класс и уровень", "/vpr/", "ВПР", ["впр", "подготовка", "проверочная работа"], {"grades": [5, 6, 7, 8, 10], "exam": "ВПР"}],
    ["mcko-catalog", "МЦКО по математике · 4–11 классы", "/mcko/", "МЦКО", ["мцко", "мкцо", "моко", "демоверсии", "базовый", "углублённый", "вероятность и статистика"], {"grades": [4, 5, 6, 7, 8, 9, 10, 11]}],
    ["vpr-g5", "ВПР: 5 класс", "/trainers/vpr-math/index.html?route=g5", "ВПР", ["впр", "5 класс", "по шагам"], {"grades": [5], "exam": "ВПР"}],
    ["vpr-g6", "ВПР: 6 класс", "/trainers/vpr-math/index.html?route=g6", "ВПР", ["впр", "6 класс", "по шагам"], {"grades": [6], "exam": "ВПР"}],
    ["vpr-g7", "ВПР: 7 класс, базовый уровень", "/trainers/vpr-math/index.html?route=g7", "ВПР", ["впр", "7 класс", "базовый"], {"grades": [7], "exam": "ВПР", "examLevel": "базовый"}],
    ["vpr-g7u", "ВПР: 7 класс, углублённый уровень", "/trainers/vpr-math/index.html?route=g7u", "ВПР", ["впр", "7 класс", "углублённый"], {"grades": [7], "exam": "ВПР", "examLevel": "углублённый"}],
    ["vpr-g8", "ВПР: 8 класс, базовый уровень", "/trainers/vpr-math/index.html?route=g8", "ВПР", ["впр", "8 класс", "базовый"], {"grades": [8], "exam": "ВПР", "examLevel": "базовый"}],
    ["vpr-g8u", "ВПР: 8 класс, углублённый уровень", "/trainers/vpr-math/index.html?route=g8u", "ВПР", ["впр", "8 класс", "углублённый"], {"grades": [8], "exam": "ВПР", "examLevel": "углублённый"}],
    ["vpr-g10", "ВПР: 10 класс", "/trainers/vpr-math/index.html?route=g10", "ВПР", ["впр", "10 класс", "по шагам"], {"grades": [10], "exam": "ВПР"}],
    ["ege-base-reference", "Справочные материалы базового ЕГЭ", "/ege-baza/reference/exam.html", "ЕГЭ", ["справочник", "справочные листы", "формулы", "булавки", "закрепить лист", "вспомнить формулу"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-map", "Базовый ЕГЭ: карта курса", "/ege-baza/#map", "ЕГЭ", ["карта курса", "маршрут", "план подготовки", "все темы"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-foundation", "Базовый ЕГЭ: вспомнить основу", "/ege-baza/#foundation", "ЕГЭ", ["основы", "повторение", "пробелы", "с нуля"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-progress", "Базовый ЕГЭ: мой прогресс", "/ege-baza/#progress", "ЕГЭ", ["прогресс", "результаты", "достижения", "что пройдено"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-labs", "Базовый ЕГЭ: геометрия и лаборатории", "/ege-baza/labs/index.html", "ЕГЭ", ["геометрия", "лаборатории", "наглядные модели", "планиметрия", "стереометрия"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-percent", "Базовый ЕГЭ: проценты и пропорции", "/ege-baza/percent/index.html", "ЕГЭ", ["проценты", "пропорции", "часть и целое", "скидка"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-work-rate", "Базовый ЕГЭ: задачи на совместную работу", "/ege-baza/work-rate/index.html", "ЕГЭ", ["землекопы", "совместная работа", "производительность", "без уравнений"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-reasoning", "Базовый ЕГЭ: задания 19–21", "/ege-baza/reasoning/index.html", "ЕГЭ", ["логические задачи", "рассуждения", "19 20 21"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-diagnostic", "Базовый ЕГЭ: диагностика 1–21", "/ege-baza/path/index.html#diagnostic", "ЕГЭ", ["диагностика", "проверить уровень", "с чего начать", "проверка знаний"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-path", "Базовый ЕГЭ: тренажёры по позициям 1–21", "/ege-baza/path/index.html#map", "ЕГЭ", ["задания по номерам", "экзаменационные задания", "1–21"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-base-teacher", "Базовый ЕГЭ: преподавателю", "/ege-baza/#teacher", "ЕГЭ", ["учитель", "преподаватель", "режим учителя"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "базовый"}],
    ["ege-profile-start", "Профильный ЕГЭ: учебный маршрут", "/ege-profil/start/index.html", "ЕГЭ", ["маршрут", "с нуля", "начать подготовку", "курс"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-inequalities-2027", "Профильный ЕГЭ 2027: неравенства второй части", "/ege-profil/part-two/#fipi/2027/15", "ЕГЭ", ["неравенства", "вторая часть", "номер 15"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный", "task": 15, "taskYear": 2027}],
    ["ege-profile-planimetry-start", "Профильный ЕГЭ: планиметрия по шагам", "/ege-profil/start/#fipi/2027/1", "ЕГЭ", ["планиметрия", "первое задание", "углы", "площади"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный", "task": 1, "taskYear": 2027}],
    ["ege-profile-vectors-start", "Профильный ЕГЭ: векторы по шагам", "/ege-profil/start/#fipi/2027/2", "ЕГЭ", ["векторы", "второе задание", "скалярное произведение"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный", "task": 2, "taskYear": 2027}],
    ["ege-profile-stereo-start", "Профильный ЕГЭ: стереометрия по шагам", "/ege-profil/start/#fipi/2027/3", "ЕГЭ", ["стереометрия", "третье задание", "пространственные фигуры"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный", "task": 3, "taskYear": 2027}],
    ["ege-profile-trigonometry-course", "Профильный ЕГЭ: единый курс тригонометрии", "/ege-profil/trigonometry/index.html", "ЕГЭ", ["тригонометрия", "мордкович", "единичная окружность", "синус", "косинус", "тангенс"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-log-inequalities", "Профильный ЕГЭ: логарифмические неравенства", "/trainers/ege-profile/log-inequalities/index.html", "ЕГЭ", ["логарифмические неравенства", "одз", "логарифмы", "метод интервалов"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-derivative", "Профильный ЕГЭ: производная по графику", "/ege-profil/trainers/derivative-t8.html", "ЕГЭ", ["производная", "касательная", "монотонность", "график производной"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-finance", "Профильный ЕГЭ: финансовая математика", "/ege-profil/start/#fipi/2027/16", "ЕГЭ", ["кредит", "вклад", "платежи", "финансовая математика", "экономическая задача", "номер 16"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный", "task": 16, "taskYear": 2027}],
    ["ege-profile-parameters", "Профильный ЕГЭ: параметры с нуля", "/ege-profil/trainers/parameters-18/index.html", "ЕГЭ", ["параметры", "задача с параметром", "число решений"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-intervals", "Профильный ЕГЭ: метод интервалов", "/ege-profil/trainers/interval-method.html", "ЕГЭ", ["метод интервалов", "знаки", "рациональные неравенства"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-rationalization", "Метод рационализации · 68 задач ЕГЭ № 15", "/ege-profil/trainers/racionalizaciya-68.html", "ЕГЭ", ["рационализация", "метод рационализации", "показательные неравенства", "логарифмы", "модули", "одз"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный", "task": 15, "taskYear": 2027}],
    ["ege-profile-inequalities", "Профильный ЕГЭ: курс неравенств", "/ege-profil/trainers/inequalities.html", "ЕГЭ", ["неравенства", "рационализация", "показательные", "логарифмические"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-trigonometry", "Профильный ЕГЭ: тригонометрический практикум", "/ege-profil/trainers/trigonometry.html", "ЕГЭ", ["тригонометрические уравнения", "отбор корней", "радианы", "таблица значений"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-probability", "Профильный ЕГЭ: вероятность", "/ege-profil/trainers/probability-t45.html", "ЕГЭ", ["вероятность", "монета", "кубик", "дерево событий", "бернулли"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-applied", "Профильный ЕГЭ: формулы и текстовые задачи", "/ege-profil/trainers/applied-t910.html", "ЕГЭ", ["текстовые задачи", "формулы", "движение", "работа", "смеси"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-functions", "Профильный ЕГЭ: графики и наибольшее значение", "/ege-profil/trainers/functions-t1112.html", "ЕГЭ", ["функции", "графики", "максимум", "минимум", "экстремум"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-full-exam", "Профильный ЕГЭ: пробный экзамен в формате 2026", "/ege-profil/exam/full-exam.html", "ЕГЭ", ["пробник 2026", "полный вариант 2026", "экзамен с таймером 2026"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный", "formatYear": 2026}],
    ["ege-profile-full-exam-2027", "Профильный ЕГЭ: пробник 2027", "/ege-profil/exam/full-exam.html?edition=2027", "ЕГЭ", ["пробник", "полный вариант", "экзамен с таймером"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный", "formatYear": 2027}],
    ["ege-profile-review", "Профильный ЕГЭ: работа над ошибками", "/ege-profil/review.html", "ЕГЭ", ["работа над ошибками", "журнал ошибок", "повторение"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["ege-profile-expert", "Профильный ЕГЭ: проверь как эксперт", "/ege-profil/trainers/expert.html", "ЕГЭ", ["критерии", "проверка решений", "эксперт", "развёрнутый ответ"], {"grades": [10, 11], "exam": "ЕГЭ", "examLevel": "профильный"}],
    ["oge-tires", "ОГЭ 1–5: Шины: маркировка и размеры колеса", "/trainers/oge-1-5-trainers/practice-1-5-tires.html", "ОГЭ", ["шины", "колёса", "покрышки", "резина", "маркировка", "195/65 r15"], {"grades": [9], "exam": "ОГЭ", "tasks": [1, 2, 3, 4, 5]}],
    ["oge-apartments", "ОГЭ 1–5: Квартиры: план и площади помещений", "/trainers/oge-1-5-trainers/practice-1-5-apartments.html", "ОГЭ", ["квартиры", "план квартиры", "комнаты", "площадь комнаты", "паркет"], {"grades": [9], "exam": "ОГЭ", "tasks": [1, 2, 3, 4, 5]}],
    ["oge-stoves", "ОГЭ 1–5: Печки: объём и выбор печи", "/trainers/oge-1-5-trainers/practice-1-5-stoves.html", "ОГЭ", ["печи", "печки", "баня", "сауна", "объём", "арка"], {"grades": [9], "exam": "ОГЭ", "tasks": [1, 2, 3, 4, 5]}],
    ["oge-land-plots", "ОГЭ 1–5: Участки: план дачи и постройки", "/trainers/oge-1-5-trainers/practice-1-5-land-plots.html", "ОГЭ", ["участок", "дача", "план участка", "постройки", "дорожки", "плитка"], {"grades": [9], "exam": "ОГЭ", "tasks": [1, 2, 3, 4, 5]}],
    ["oge-tariffs", "ОГЭ 1–5: Тарифы: минуты, гигабайты и стоимость", "/trainers/oge-1-5-trainers/practice-1-5-tariffs.html", "ОГЭ", ["тарифы", "сотовая связь", "телефон", "минуты", "гигабайты", "абонентская плата"], {"grades": [9], "exam": "ОГЭ", "tasks": [1, 2, 3, 4, 5]}],
    ["oge-paper-sheets", "ОГЭ 1–5: Листы бумаги: форматы A0–A6", "/trainers/oge-1-5-trainers/practice-1-5-paper-sheets.html", "ОГЭ", ["бумага", "листы", "форматы", "a4", "а4", "масса пачки"], {"grades": [9], "exam": "ОГЭ", "tasks": [1, 2, 3, 4, 5]}],
    ["oge-roads-grid", "ОГЭ 1–5: Дороги по клеткам: расстояния и время", "/trainers/oge-1-5-trainers/practice-1-5-roads-grid.html", "ОГЭ", ["дороги", "карта на клетках", "маршруты", "шоссе", "тропинка", "расстояние"], {"grades": [9], "exam": "ОГЭ", "tasks": [1, 2, 3, 4, 5]}],
    ["oge-roads-schema", "ОГЭ 1–5: Дороги без клеток: схема деревень", "/trainers/oge-1-5-trainers/practice-1-5-roads-schema.html", "ОГЭ", ["дороги без клеток", "деревни", "схема дорог", "маршрут", "пифагор"], {"grades": [9], "exam": "ОГЭ", "tasks": [1, 2, 3, 4, 5]}],
    ["geometry-grade7", "Геометрия 7 класса: курсы и тренажёры", "/geometry-course/grade7/", "Геометрия", ["геометрия 7 класс", "начало геометрии", "атанасян 7"], {"grades": [7], "textbook": "Атанасян"}],
    ["geometry-rebuild", "Геометрия с первых понятий", "/grade7/geometry-rebuild/", "Геометрия", ["с нуля", "первые понятия", "начало геометрии", "7 класс"], {"grades": [7]}],
    ["geometry-angles", "Смежные и вертикальные углы", "/geometry-course/trainers/ch1-p6-t1-adjacent-vertical.html", "Геометрия", ["смежные углы", "вертикальные углы", "лаборатория углов"], {"grades": [7], "textbook": "Атанасян"}],
    ["geometry-parallel", "Признаки параллельности прямых", "/geometry-course/trainers/ch3-p1-t3-sign-lab.html", "Геометрия", ["параллельные прямые", "признаки параллельности", "секущая"], {"grades": [7], "textbook": "Атанасян"}],
    ["geometry-cevians", "Медиана, биссектриса и высота", "/geometry-course/trainers/ch2-p2-t0-three-cevians.html", "Геометрия", ["медиана", "биссектриса", "высота", "три линии"], {"grades": [7], "textbook": "Атанасян"}],
    ["geometry-sas-proof", "Доказательство первого признака равенства треугольников", "/geometry-course/trainers/ch2-p1-t3-proof-sas.html", "Геометрия", ["две стороны и угол между ними", "первый признак", "доказательство равенства", "sas"], {"grades": [7], "textbook": "Атанасян"}],
    ['exam-discovery-school', 'Школа решения сложных задач', '/exam-lab/', 'Навигация', ['первый ход', 'школа решения сложных задач', 'лаборатория математических открытий']],
    ['trainers', 'Каталог тренажёров', '/trainers/', 'Навигация', ['все тренажеры', 'каталог', 'поиск']],
    ['edition-n11','Никольский · 11 класс · 2022','/school/nikolsky11/','Учебники',[],{grades:[11]}],
    ['edition-mz','Мерзляк · математика и алгебра 5–9','/school/merzlyak/','Учебники',[]],
    ['edition-mz5','Мерзляк · 5 класс · 2022','/school/merzlyak/#g5','Учебники',[],{grades:[5]}],
    ['edition-mz6','Мерзляк · 6 класс · 2022','/school/merzlyak/#g6','Учебники',[],{grades:[6]}],
    ['edition-mz7','Мерзляк · 7 класс · 2022','/school/merzlyak/#g7','Учебники',[],{grades:[7]}],
    ['edition-mz8','Мерзляк · 8 класс · 2022','/school/merzlyak/#g8','Учебники',[],{grades:[8]}],
    ['edition-mz9','Мерзляк · 9 класс · 2022','/school/merzlyak/#g9','Учебники',[],{grades:[9]}],
    ['edition-list','Учебники по авторам и годам издания','/school/index.html#books','Учебники',[]],
    ['edition-p7-1','Петерсон 7 · 2011 · ч. 1 · Упражнения по темам класса','/school/index.html#book/source-101','Учебники',[],{grades:[7]}],
    ['edition-p7-2','Петерсон 7 · 2011 · ч. 2 · Упражнения по темам класса','/school/index.html#book/source-102','Учебники',[],{grades:[7]}],
    ['edition-p7-3','Петерсон 7 · 2011 · ч. 3 · Упражнения по темам класса','/school/index.html#book/source-103','Учебники',[],{grades:[7]}],
    ['edition-m8-2013','Макарычев 8 · оглавление 2013 года','/school/index.html#book/source-78','Учебники',[]],
    ['edition-merz8','Мерзляк 8 · 24 параграфа алгебры','/school/index.html#book/source-64','Учебники',[]],
    ['edition-t7','Тюрин · оглавление для 7–9 классов','/school/index.html#book/source-113','Учебники',[]],
    ['edition-t10','Тюрин · оглавление для 10–11 классов','/school/index.html#book/source-114','Учебники',[]],
    ['edition-v5-year','Виленкин 5 · обе части','/courses/vilenkin-5/','Учебники',[]],
    ['edition-v6-year','Виленкин 6 · обе части','/courses/vilenkin-6/','Учебники',[]],
    ['edition-v5-pack','Виленкин 5 · 53 яблока','/courses/vilenkin-5/#packing','Учебники',[]],
    ['edition-v6-price','Виленкин 6 · два изменения цены','/courses/vilenkin-6/#percent','Учебники',[]],
    ['courses', 'Курсы по учебникам и темам', '/courses/', 'Навигация', ['учебники', 'курсы']],
    ['topics', 'Разборы тем', '/topics/', 'Навигация', ['объяснение', 'правило', 'темы']],
    ["desk-procenty","К уроку · Скидка и новая цена","/pedagogam/#materialy-procenty","Материалы",[]],
    ["desk-drobi","К уроку · Сложение дробей","/pedagogam/#materialy-drobi","Материалы",[]],
    ["desk-delenie","К уроку · Ноль в частном","/pedagogam/#materialy-delenie","Материалы",[]],
    ["desk-uravneniya","К уроку · Неизвестное в обеих частях","/pedagogam/#materialy-uravneniya","Материалы",[]],
    ["desk-treugolniki","К уроку · Угол между сторонами","/pedagogam/#materialy-treugolniki","Материалы",[]],
    ["desk-code","Веб-кодинг · сделать свой тренажёр","/pedagogam/#materialy-webcoding","Материалы",[]],
    ["teacher-materials","Материалы к уроку по темам","/pedagogam/#materialy","Материалы",[]],
    ["teacher-works","Самостоятельные и контрольные по учебникам","/pedagogam/raboty/#search","Материалы",[]],
    ["teacher-percents","Четыре варианта работы по процентам","/pedagogam/raboty/#arith-percent","Материалы",[]],
    ["teacher-prices","Простой и сложный процентный рост","/pedagogam/raboty/#arith-percent-growth","Материалы",[]],
    ["teacher-workshop","Школа создания интерактивных тренажёров","/pedagogam/#teacher-workshop","Материалы",[]],
    ["teacher-invite","Как провести занятие в группе","/trainers/group-board.html","Материалы",[]],
    ["webcoding","Как создать тренажёр с DeepSeek","/pedagogam/deepseek/","Материалы",[]],
    ["web-builder","Конструктор тренажёров без кода","/pedagogam/konstruktor/","Материалы",[]],
    ["web-site","Собрать сайт для класса","/pedagogam/konstruktor/#site","Материалы",[]],
    ["web-first","Первый тренажёр · открыть урок 1","/pedagogam/deepseek/#a1","Материалы",[]],
    ["web-adapt","Изменить образец · открыть урок 5","/pedagogam/deepseek/#b1","Материалы",[]],
    ["web-save","Сохранить и открыть HTML","/pedagogam/deepseek/#a3","Материалы",[]],
    ["web-source","Передать нейросети файл или код","/pedagogam/deepseek/#b2","Материалы",[]],
    ["web-share","Как передать тренажёр ученику","/pedagogam/deepseek/#c2","Материалы",[]],
    ["web-check","Проверить тренажёр перед уроком","/pedagogam/deepseek/#c1","Материалы",[]],
    ["web-example","Мастерская подсказок · попробовать","/pedagogam/deepseek/#hint-lab","Материалы",[]],
    ["web-prompt","Составить запрос для нейросети","/pedagogam/kak-skachat-i-adaptirovat-trenazher/#prompt-constructor","Материалы",[]],
    ["web-samples","50 примеров с запросами для адаптации","/pedagogam/50-trenazherov/","Материалы",[]],
    ["web-download","Как скачать и изменить тренажёр","/pedagogam/kak-skachat-i-adaptirovat-trenazher/","Материалы",[]],
    ["web-method","Педагогический веб-кодинг · методика","/articles/pedagogicheskiy-webcoding/","Материалы",[]],
    ['check-understanding', 'Проверка на понимание · 5–11 классы', '/books/ponimanie/', 'Материалы', []],
    ['check-exams', 'Проверка на понимание · ОГЭ и ЕГЭ', '/books/ponimanie/exam/', 'Материалы', []],
    ['teachers', 'Педагогам: материалы для уроков', '/pedagogam/', 'Материалы', ['учителю', 'рабочие листы']],
    ['sheet-fractions', 'Рабочий лист «Дроби без путаницы»', '/pedagogam/materialy/obyknovennye-drobi/', 'Материалы', ['5–6 классы']],
    ['sheet-percent', 'Самостоятельная «Проценты и целое»', '/pedagogam/materialy/procenty/', 'Материалы', ['6–9 классы']],
    ['sheet-linear', 'Карточки «Линейные уравнения по шагам»', '/pedagogam/materialy/lineynye-uravneniya/', 'Материалы', ['6–7 классы']],
    ['sheet-triangles', 'Практикум «Учимся доказывать равенство треугольников»', '/pedagogam/materialy/ravenstvo-treugolnikov/', 'Материалы', ['7 класс']],
    ['sheet-diagnostics', 'Работа «Диагностика вычислений»', '/pedagogam/materialy/diagnostika-vychisleniy/', 'Материалы', ['5–7 классы']],
    ['foundations', 'Начать с основ', '/foundations/', 'Основы', ['основа', 'пробелы', 'проще']],
    ['school', 'Школьная мастерская', '/school/', 'Учебники', ['класс', 'школа', 'виленкин']],
    ['lessons', 'Занятия с преподавателем', '/lessons/', 'Занятия', ['занятия', 'формат']],
    ['contact', 'Обсудить занятия', '/lessons/#contact', 'Занятия', ['репетитор', 'контакты']],
    ['cabinet', 'Открыть мой кабинет', 'https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route', 'Кабинет', ['кабинет', 'вход']],
    ['ege-base', 'ЕГЭ: базовый уровень', '/ege-baza/', 'ЕГЭ', ['егэ база', 'базовый экзамен']],
    ['equations', 'Уравнения: от первых шагов до ОГЭ', '/equations/', 'Алгебра', ['уравнения', 'неизвестное']],
    ['basics', 'Базовые действия', '/trainers/oge-basics/', 'Основы', ['арифметика', 'вычисления', 'знаки', 'дроби']],
    ['arithmetic-route', 'Мой маршрут по арифметике', '/trainers/oge-basics/arithmetic-route.html', 'Основы', ['арифметика', 'считать', 'с самого начала']],
    ['arithmetic-count', 'Сложение и вычитание: от начала к столбику', '/trainers/oge-basics/arithmetic-route.html?skill=count', 'Основы', ['сложение', 'вычитание', 'столбик']],
    ['arithmetic-multiply', 'Умножение: рисунок, таблица и столбик', '/trainers/oge-basics/arithmetic-route.html?skill=multiply', 'Основы', ['умножение', 'таблица', 'столбик']],
    ['arithmetic-division', 'Деление столбиком (уголком): выбрать следующий шаг', '/trainers/oge-basics/arithmetic-route.html?skill=division', 'Письменные алгоритмы', ['деление', 'уголком', 'остаток']],
    ['arithmetic-decimals', 'Действия с десятичными дробями: маршрут', '/trainers/oge-basics/arithmetic-route.html?skill=decimals', 'Дроби', ['десятичные', 'действия', 'вычисления']],
    ['nod', 'НОД: общий делитель по шагам', '/trainers/grade6-nod.html', 'Основы', ['нод', 'наибольший общий делитель', 'разложение на множители']],
    ['nok', 'НОК: общее кратное по шагам', '/trainers/grade6-nok.html', 'Основы', ['нок', 'наименьшее общее кратное', 'разложение на множители']],
    ['soviet-math', 'Арифметика по советским учебникам', '/soviet-math/', 'Основы', ['советские учебники', 'начальная школа', 'арифметика']],
    ['grade7', '7 класс: алгебра, геометрия и основы', '/grade7/', 'Учебники', ['седьмой класс', 'алгебра', 'геометрия']],
    ['atanasyan', 'Атанасян: геометрия 7–9 классов', '/geometry-course/', 'Геометрия', ['атанасян', 'планиметрия']],
    ['space-guide', 'Стереометрия по темам · 10–11 классы', '/stereo-course/guide/', 'Геометрия', ['стереометрия с нуля', 'стереометрия по темам', 'как читать чертёж в пространстве']],
    ['sg-reading', 'Чтение чертежа · рёбра, грани и скрещивающиеся прямые', '/stereo-course/guide/#reading', 'Геометрия', ['чтение чертежа', 'скрещивающиеся прямые']],
    ['sg-angles', 'Углы в пространстве · задача с чертежом', '/stereo-course/guide/#angles', 'Геометрия', ['углы в пространстве']],
    ['sg-distances', 'Расстояния в пространстве · задача с чертежом', '/stereo-course/guide/#distances', 'Геометрия', ['расстояния в пространстве']],
    ['sg-parallel', 'Параллельность прямых и плоскостей · задача с чертежом', '/stereo-course/guide/#parallel', 'Геометрия', ['параллельность прямых и плоскостей']],
    ['sg-perpendicular', 'Перпендикулярность в пространстве · задача с чертежом', '/stereo-course/guide/#perpendicular', 'Геометрия', ['перпендикулярность в пространстве']],
    ['sg-volume', 'Объёмы тел · задача с чертежом', '/stereo-course/guide/#volume', 'Геометрия', ['объёмы тел']],
    ['sg-area', 'Площадь поверхности · задача с чертежом', '/stereo-course/guide/#area', 'Геометрия', ['площадь поверхности']],
    ['sg-cylinder', 'Цилиндр · задача с чертежом', '/stereo-course/guide/#cylinder', 'Геометрия', ['цилиндр']],
    ['sg-cone', 'Конус · задача с чертежом', '/stereo-course/guide/#cone', 'Геометрия', ['конус']],
    ['sg-sphere', 'Сфера и шар · задача с чертежом', '/stereo-course/guide/#sphere', 'Геометрия', ['сфера и шар']],
    ['sg-prism', 'Призма · задача с чертежом', '/stereo-course/guide/#prism', 'Геометрия', ['призма']],
    ['sg-pyramid', 'Пирамида · задача с чертежом', '/stereo-course/guide/#pyramid', 'Геометрия', ['пирамида']],
    ['sg-vectors', 'Векторы в пространстве · задача с чертежом', '/stereo-course/guide/#vectors', 'Геометрия', ['векторы в пространстве']],
    ['sg-coordinates', 'Координаты в пространстве · задача с чертежом', '/stereo-course/guide/#coordinates', 'Геометрия', ['координаты в пространстве']],
    ['sg-sections', 'Самопроверка по сечениям · задача с чертежом', '/stereo-course/guide/#sections', 'Геометрия', ['самопроверка по сечениям']],
    ['stereo', 'Атанасян: геометрия 10–11 классов', '/stereo-course/', 'Геометрия', ['атанасян', 'стереометрия', 'пространство']],
    ['merzlyak', 'Мерзляк: геометрия 7–9 классов', '/geometry-merzlyak/', 'Геометрия', ['мерзляк']],
    ['merzlyak-study', 'Мерзляк · практика по геометрии 7–9 классов', '/geometry-merzlyak/study/', 'Геометрия', ['мерзляк практика по полугодиям', 'мерзляк задания по пунктам']],
    ['merzlyak10', 'Мерзляк: геометрия 10 класса, базовый уровень', '/stereo-course/merzlyak-10-base/', 'Геометрия', ['мерзляк 10', 'стереометрия', 'базовый уровень']],
    ['merzlyak-10-advanced', 'Мерзляк · геометрия 10 класса, углублённый уровень', '/stereo-course/merzlyak-10-advanced/', 'Геометрия', ['мерзляк 10 углублённый', 'геометрия 10 класс углублённый']],
    ['merzlyak-11-base', 'Мерзляк · геометрия 11 класса, базовый уровень', '/stereo-course/merzlyak-11-base/', 'Геометрия', ['мерзляк 11 базовый', 'геометрия 11 класс базовый']],
    ['merzlyak-11-advanced', 'Мерзляк · геометрия 11 класса, углублённый уровень', '/stereo-course/merzlyak-11-advanced/', 'Геометрия', ['мерзляк 11 углублённый', 'геометрия 11 класс углублённый']],
    ['pogorelov-upper', 'Погорелов 10–11 · геометрия по параграфам', '/stereo-course/pogorelov-10-11/', 'Учебники', ['погорелов 10', 'погорелов 11', 'стереометрия погорелов']],
    ['pogorelov', 'Погорелов: геометрия 7–9 классов', '/geometry-pogorelov/', 'Геометрия', ['погорелов']],
    ['pogorelov-study', 'Погорелов · практика по геометрии 7–9 классов', '/geometry-pogorelov/study/', 'Геометрия', ['погорелов практика по полугодиям', 'погорелов задания по пунктам']],
    ['board', 'Тренажёр и цифровая доска', '/trainers/trainer-board.html', 'Инструменты', ['доска', 'инструменты урока']],
    ['mcko-pdf', 'МЦКО: варианты для печати (PDF)', '/trainers/mcko-linejka-4-variants.pdf', 'Ежедневные задания', ['мцко', 'печатный лист']],
    ['mcko', 'Линейка тренажёров МЦКО', '/trainers/trenazher-mcko-linejka-progress.html', 'Ежедневные задания', ['мцко', '6 класс']],
    ['daily-formulas', 'Театр формул: ежедневные задания', '/trainers/teatr-formul-daily.html', 'Ежедневные задания', ['театр формул', 'ежедневные задания']],
    ['algebra7-check', 'Контрольная работа: 7 класс', '/trainers/algebra-7/control-work.html', 'Алгебра', ['контрольная', 'алгебра 7']],
    ['formulas', 'Формулы сокращённого умножения', '/trainers/formuly-sokrashchennogo-umnozheniya.html', 'Алгебра', ['формулы', 'квадрат суммы', 'разность квадратов']],
    ['formulas-short', 'Формулы сокращённого умножения: короткая тренировка', '/trainers/formuly-sokrashchennogo-umnozheniya-trainer.html', 'Алгебра', ['формулы', 'короткий тренажер']],
    ['negative', 'Отрицательные числа на прямой', '/trainers/negative-numbers-line.html', 'Основы', ['отрицательные', 'числовая прямая']],
    ['rounding-stepwise', 'Округление чисел по шагам', '/trainers/rounding-stepwise.html', 'Основы', ['округление']],
    ['decimal-place', 'Касса разрядов: десятичные дроби', '/trainers/decimal-cash-trainer.html', 'Основы', ['разряды', 'десятые', 'сотые']],
    ['simple-equations', 'Простые уравнения', '/trainers/simple-equations-stepwise.html', 'Алгебра', ['простые уравнения', 'обратное действие']],
    ['linear-systems', 'Системы линейных уравнений', '/trainers/linear-systems-trainer.html', 'Алгебра', ['системы', 'подстановка', 'сложение']],
    ['likbez', 'Счёт без калькулятора', '/likbez/', 'Основы', ['математический ликбез', 'тренировка счёта', 'повторить арифметику']],
    ['likbez-oge', 'Техника счёта ОГЭ по заданиям 1–25', '/likbez/oge.html', 'ОГЭ', ['пит-стоп огэ', 'техника счёта огэ', 'ошибки в заданиях огэ']],
    ['likbez-check', 'Рентген счёта', '/likbez/rentgen-scheta.html', 'Основы', ['проверить счёт', 'диагностика вычислений', 'ошибки в вычислениях']],
    ['division-stepwise', 'Деление столбиком (уголком) по шагам', '/trainers/long-division-stepwise.html', 'Письменные алгоритмы', ['деление уголком']],
    ['division-two-digit', 'Деление на двузначное число', '/trainers/long-division-stepwise.html#twoDigit', 'Письменные алгоритмы', ['делить на двузначный делитель']],
    ['division-remainder', 'Деление с остатком по шагам', '/trainers/long-division-stepwise.html#remainder', 'Письменные алгоритмы', ['делить с остатком']],
    ['division-quotient-digit', 'Подобрать одну цифру частного по шагам', '/trainers/long-division-stepwise.html#quotientDigit', 'Письменные алгоритмы', ['цифра частного в тренажёре']],
    ['division-digit', 'Подобрать цифру частного', '/trainers/oge-basics/multiplication-division/course-digit-choice.html', 'Письменные алгоритмы', ['выбрать цифру частного при делении']],
    ['multiplication-notebook', 'Умножение столбиком', '/trainers/trainers/long-multiplication.html', 'Письменные алгоритмы', ['умножение столбиком']],
    // The compatibility URLs now redirect to these published lessons. Use the
    // direct routes and retain the existing compatibility pages unchanged.
    ['multiplication-mixed', 'Таблица умножения: вперемешку', '/trainers/oge-basics/multiplication-division/multiplication-mixed.html', 'Таблица умножения', ['таблица умножения', 'вперемешку']],
    ['multiplication-table', 'Умножение и деление: от таблицы к алгоритмам', '/trainers/oge-basics/multiplication-division/', 'Таблица умножения', ['таблица умножения']],
    ['pythagoras-table', 'Таблица Пифагора', '/trainers/oge-basics/multiplication-division/multiplication-pythagoras-table.html', 'Таблица умножения', ['пифагор', 'таблица']],
    ['times-nine', 'Таблица умножения: приёмы, включая ×9', '/trainers/oge-basics/multiplication-division/multiplication-tricks.html', 'Таблица умножения', ['умножение на девять', 'умножение на 9', 'приемы']],
    ['oge', 'Курс подготовки к ОГЭ', '/trainers/oge-course/', 'ОГЭ', ['огэ', 'экзамен 9 класс']],
    ['oge-papers', 'Варианты ОГЭ-2027 по математике для печати', '/oge/variants/2027/', 'Материалы', ['pdf', 'пробники']],
    ['percentages', 'Проценты и пропорции', '/trainers/oge-basics/percentages/', 'Основы', ['проценты', 'пропорции']],
    ['oge-practical', 'ОГЭ 1–5: практические задачи', '/trainers/oge-1-5-trainers/', 'ОГЭ', ['шины', 'печи', 'дороги', 'квартиры', 'тарифы', 'планы']],
    ['oge-practical-diagnostic', 'ОГЭ 1–5: входная диагностика', '/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html', 'ОГЭ', ['диагностика', 'практические задачи']],
    ['oge-plan-reading', 'ОГЭ 1–5: как читать план и условие', '/trainers/oge-1-5-trainers/practice-1-5-plan-reading.html', 'ОГЭ', ['план', 'масштаб', 'условие']],
    ['oge-routes-check', 'ОГЭ 1–5: проверочная по маршрутам', '/trainers/oge-1-5-trainers/practice-1-5-routes-checkpoint-2026.html', 'ОГЭ', ['проверочная', 'маршруты']],
    ['oge-informatics', 'ОГЭ по информатике: задания 1–10', '/trainers/oge-informatics-1-10-tutor.html', 'Информатика', ['огэ информатика']],
    ['oge-19', 'ОГЭ 19: геометрические утверждения', '/trainers/task19-trainer.html', 'ОГЭ', ['утверждения', 'контрпример']],
    ['oge-14', 'ОГЭ 14: прогрессии', '/trainers/oge-task14-progressions.html', 'ОГЭ', ['арифметическая прогрессия', 'геометрическая прогрессия']],
    ['college-functions', 'Графики функций: курс для колледжа', '/trainers/college-functions/', 'Колледж', ['спо', 'колледж', 'графики функций']],
    ['dvi', 'ДВИ: задачи 18–20', '/trainers/dvi/math-18-20.html', 'ДВИ', ['дви', 'вступительные испытания']],
    ['dvi-video', 'ДВИ: видеостудия задач 18–20', '/trainers/dvi/math-18-20-video-studio.html', 'Инструменты', ['дви', 'видео', 'видеостудия']],
    ['college-check', 'Аттестация по математике: 1 курс', '/trainers/attestaciya-1-kurs.html', 'Колледж', ['спо', 'аттестация', 'первый курс']],
    ['ege-base-first', 'ЕГЭ база: числа, деньги и проценты', '/trainers/ege-baza/course/', 'ЕГЭ', ['егэ база', 'числа', 'деньги']],
    ['ege-base-trainers', 'Базовый ЕГЭ: тренажёры по заданиям', '/trainers/ege-baza/', 'ЕГЭ', ['егэ база', 'вариант']],
    ['ege-profile', 'Курс профильного ЕГЭ', '/ege-profil/', 'ЕГЭ', ['егэ профиль', 'профильный']],
    ['ege-planimetry', 'ЕГЭ профиль: планиметрия', '/trainers/ege-t1-planimetry-generator.html', 'ЕГЭ', ['егэ задание 1', 'планиметрия']],
    ['ege-vectors', 'ЕГЭ профиль: векторы', '/trainers/ege-profile-vectors-trainer.html', 'ЕГЭ', ['егэ задание 2', 'векторы']],
    ['ege-vectors-pdf', 'Векторы: домашняя работа (PDF)', '/trainers/ege-profile-vectors-homework.pdf', 'ЕГЭ', ['векторы', 'домашняя работа', 'печатный лист']],
    ['ege-stereo', 'ЕГЭ профиль: стереометрия', '/ege-profil/trainers/stereo/', 'ЕГЭ', ['егэ задание 3', 'стереометрия', '3d']],
    ['informatics-graphs', 'ЕГЭ по информатике: графы', '/trainers/ege-informatics-task1-graphs-trainer.html', 'Информатика', ['егэ информатика', 'графы']],
    ['informatics-logic', 'ЕГЭ по информатике: алгебра логики', '/trainers/logic-trainer/', 'Информатика', ['егэ информатика', 'логика', 'задание 15']],
    ['logic-operations', 'Операции и законы логики', '/trainers/ege-informatics-task15-logic-operations.html', 'Информатика', ['логические операции', 'законы логики']],
    ['turing', 'Машина Тьюринга', '/trainers/turing-trainer-polish.html', 'Информатика', ['тьюринг', 'машина тьюринга']],
    ['python', 'Питоша: тренажёр по Python', '/trainers/pitosha-python-trainer.html', 'Python', ['python', 'питоша', 'питон', 'программирование']],
    ['python-pdf', 'Питоша Python: работа на уроке (PDF)', '/trainers/pitosha-python-classwork.pdf', 'Python', ['python', 'питоша', 'печатный лист']],
    ['constructions', 'Азбука построений', '/azbuka-postroeniy-reviewed/', 'Геометрия', ['построения', 'циркуль', 'линейка']],
    ['bisector', 'Построение биссектрисы', '/trainers/bisector-trainer-v2.html', 'Геометрия', ['биссектриса', 'построение']],
    ['peterson5', 'Петерсон: 5 класс', '/school/peterson5/', 'Учебники', ['петерсон 5', 'петерсен']],
    ['peterson6', 'Дорофеев, Петерсон: 6 класс, части 1–3', '/school/peterson6/', 'Учебники', ['петерсон 6', 'дорофеев', 'петерсен']],
    ['peterson-skills', 'Петерсон 6: вычислительные навыки', '/school/peterson6/#skills', 'Учебники', ['вычисления', 'петерсон', 'дроби']],
    ['peterson-fractions', 'Петерсон 6: обыкновенные и десятичные дроби', '/school/peterson6/#lesson/p08', 'Учебники', ['совместные действия', 'смешанные дроби']],
    ['peterson-progress', 'Петерсон 6: мои результаты', '/school/peterson6/#progress', 'Результаты', ['результаты']],
    ['decimal-add', 'Сложение десятичных дробей', '/school/peterson6/#practice/decimal-add/1', 'Дроби', ['складывать десятичные']],
    ['decimal-subtract', 'Вычитание десятичных дробей', '/school/peterson6/#practice/decimal-subtract/1', 'Дроби', ['вычитать десятичные']],
    ['decimal-multiply', 'Умножение десятичных дробей', '/school/peterson6/#practice/decimal-multiply/1', 'Дроби', ['умножать десятичные']],
    ['decimal-divide', 'Деление десятичных дробей', '/school/peterson6/#practice/decimal-divide/1', 'Дроби', ['делить десятичные']],
    ['decimal-to-fraction', 'Из десятичной дроби в обыкновенную', '/school/peterson6/#practice/decimal-to-fraction/1', 'Дроби', ['перевод дробей']],
    ['fraction-to-decimal', 'Из обыкновенной дроби в десятичную', '/school/peterson6/#practice/fraction-to-decimal/1', 'Дроби', ['перевод дробей']],
    ['vilenkin6', 'Виленкин: 6 класс, часть 1', '/courses/vilenkin-6-part-1/', 'Учебники', ['виленкин', '6 класс']],
    ['vilenkin6-textbook', 'Виленкин 6: выбранные задания учебника по шагам', '/courses/vilenkin-6-part-1/textbook.html', 'Учебники', ['виленкин 6', 'учебник', 'разборы']],
    ['prime-factors', 'Простые множители и таблица простых чисел', '/courses/vilenkin-6-part-1/textbook.html#unit/6', 'Основы', ['простые числа', 'разложение на простые множители', 'таблица простых чисел']],
    ['vilenkin5', 'Виленкин: 5 класс', '/school/index.html?course=vilenkin5#course/vilenkin5', 'Учебники', ['виленкин 5', 'пятый класс']],
    ['vilenkin5-part1', 'Виленкин: 5 класс, часть 1', '/courses/vilenkin-5-part-1/', 'Учебники', ['виленкин 5', 'первая часть']],
    ['vilenkin6-topics', 'Виленкин 6 · 185 тематических занятий, 6 проверочных работ и 3 проекта', '/school/index.html?course=vilenkin6#course/vilenkin6', 'Учебники', ['виленкин 6', 'темы', 'обзор']],
    ['makarychev7', 'Макарычев: алгебра 7 класса', '/school/makarychev7/', 'Учебники', ['макарычев 7', 'алгебра']],
    ['makarychev8', 'Макарычев: алгебра 8 класса', '/school/makarychev8/', 'Учебники', ['макарычев 8', 'алгебра']],
    ['makarychev9', 'Макарычев: алгебра 9 класса', '/school/index.html?course=makarychev9#course/makarychev9', 'Учебники', ['макарычев 9', 'алгебра']],
    ['alimov', 'Алимов: алгебра 10–11 классов', '/school/alimov10-11/', 'Учебники', ['алимов 10', 'алимов 11', 'алгебра']],
    ['nikolsky', 'Никольский: алгебра 10 класса', '/school/nikolsky10/', 'Учебники', ['никольский 10', 'алгебра']],
    ['division-lab', 'Деление столбиком (уголком): самостоятельные шаги', '/trainers/oge-basics/multiplication-division/division-lab.html', 'Письменные алгоритмы', ['деление уголком', 'цифра частного']],
    ['base-percent', 'Проценты, пропорции, части и целое', '/ege-baza/percent/', 'Основы', ['процент от числа', 'целое по части']],
    ['work-rate', 'Совместная работа', '/ege-baza/work-rate/', 'Текстовые задачи', ['землекопы', 'производительность', 'совместная работа']],
    ['ordinary-topic', 'Обыкновенные дроби: разбор темы', '/topics/obyknovennye-drobi/', 'Дроби', ['обыкновенные', 'обычные дроби']],
    ['fraction-meaning', 'Смысл дроби и сокращение', '/trainers/oge-basics/fraction-meaning.html', 'Дроби', ['числитель', 'знаменатель', 'сокращение']],
    ['fraction-common', 'Общий знаменатель', '/trainers/oge-basics/fraction-common-denominator.html', 'Дроби', ['общий знаменатель', 'сложение дробей']],
    ['decimal-basics', 'Десятичные дроби: сложение и вычитание', '/trainers/oge-basics/decimal-add-subtract.html', 'Дроби', ['десятичные', 'запятая']],
    ['rounding', 'Округление: разряд и соседняя цифра', '/trainers/oge-basics/rounding.html', 'Основы', ['округление десятичных']],
    ['decimal-divisor', 'Деление на десятичную дробь', '/trainers/oge-basics/multiplication-division/decimal-divisor-shift.html', 'Дроби', ['десятичный делитель', 'перенос запятой']],
    ['negative-basics', 'Отрицательные числа: начало', '/trainers/oge-basics/negative-number-line.html', 'Основы', ['отрицательные', 'сравнение чисел']],
    ['order', 'Порядок действий', '/trainers/oge-basics/order-of-operations.html', 'Основы', ['скобки', 'порядок действий']],
    ['units', 'Единицы длины и времени', '/trainers/oge-basics/units-length-time.html', 'Основы', ['единицы', 'сантиметры', 'метры', 'минуты']],
    ['units-area', 'Единицы площади', '/trainers/oge-basics/units-area.html', 'Основы', ['квадратные единицы', 'площадь']],
    ['oge-geometry-topic', 'Геометрия ОГЭ: разбор тем', '/topics/oge-geometriya/', 'ОГЭ', ['геометрия огэ']],
    ['oge-geometry', 'ОГЭ: геометрические тренажёры', '/trainers/oge-course/#geometry', 'ОГЭ', ['геометрия огэ']],
    ['oge-6', 'ОГЭ 6: обыкновенные и десятичные дроби', '/trainers/oge-task6-fractions.html', 'ОГЭ', ['вычисления', 'дроби']],
    ['oge-7', 'ОГЭ 7: координатная прямая', '/trainers/oge-task7-number-line.html', 'ОГЭ', ['сравнение чисел', 'координатная прямая']],
    ['oge-8', 'ОГЭ 8: степени и корни', '/trainers/oge-task8-powers-roots.html', 'ОГЭ', ['степени', 'корни']],
    ['oge-9', 'ОГЭ 9: уравнения', '/trainers/oge-task9-equations.html', 'ОГЭ', ['уравнения']],
    ['oge-10', 'ОГЭ 10: вероятность', '/trainers/oge-task10-probability.html', 'ОГЭ', ['вероятность']],
    ['oge-11', 'ОГЭ 11: графики функций', '/trainers/oge-task11-graphs-trainer.html', 'ОГЭ', ['графики функций']],
    ['oge-12', 'ОГЭ 12: расчёты по формулам', '/trainers/oge-task12-formulas-trainer.html', 'ОГЭ', ['расчеты по формулам']],
    ['oge-13', 'ОГЭ 13: неравенства', '/trainers/oge13-inequalities-series.html', 'ОГЭ', ['неравенства']],
    ['oge-15', 'ОГЭ 15: треугольники', '/trainers/oge-task15-triangles.html', 'ОГЭ', ['треугольники', 'биссектрисы']],
    ['oge-16', 'ОГЭ 16: окружность', '/trainers/oge-task16-circle.html', 'ОГЭ', ['окружность', 'касательная', 'хорда']],
    ['oge-17', 'ОГЭ 17: четырёхугольники', '/trainers/oge-task17-quadrilaterals.html', 'ОГЭ', ['четырехугольники', 'ромб', 'трапеция']],
    ['oge-18', 'ОГЭ 18: фигуры на клетчатой бумаге', '/trainers/oge-task18-grid.html', 'ОГЭ', ['клетки', 'клетчатая бумага']],
    ['oge-20', 'ОГЭ 20: алгебра второй части', '/trainers/oge-task20-equations.html', 'ОГЭ', ['алгебра', 'вторая часть']],
    ['oge-21', 'ОГЭ 21: текстовые задачи', '/trainers/oge-task21-word-problems.html', 'ОГЭ', ['движение', 'работа', 'смеси']],
    ['oge-22', 'ОГЭ 22: графики и параметры', '/trainers/oge-task22-functions-graphs.html', 'ОГЭ', ['графики', 'параметры']],
    ['oge-23', 'ОГЭ 23: геометрические вычисления', '/trainers/oge-task23-geometry-calculations.html', 'ОГЭ', ['геометрия', 'вычисления']],
    ['oge-24', 'ОГЭ 24: доказательства', '/trainers/oge-task24-proofs.html', 'ОГЭ', ['доказательства']],
    ['oge-25', 'ОГЭ 25: сложная геометрия', '/trainers/oge-task25-geometry.html', 'ОГЭ', ['геометрия', 'вторая часть']],
    ['congruence', 'Признаки равенства и соответствие вершин', '/geometry-course/atlas/triangle-signs.html', 'Геометрия', ['признаки равенства треугольников', 'атанасян']],
    ['congruence-first', 'Выбор первого или второго признака', '/geometry-course/trainers/ch2-p3-t3-which-sign.html', 'Геометрия', ['первый признак', 'второй признак']],
    ['congruence-all', 'Выбор из трёх признаков равенства', '/geometry-course/trainers/ch2-p4-t3-which-sign.html', 'Геометрия', ['третий признак', 'равенство треугольников']],
    ['atanasyan-textbook', 'Атанасян 7–9: занятия по учебнику', '/geometry-course/textbook/', 'Учебники', ['атанасян', 'учебник']],
    ['ichenskaya', 'Иченская: самостоятельные и контрольные работы 7 класса', '/geometry-course/ichenskaya-7-works/', 'Учебники', ['иченская', 'геометрия 7', 'самостоятельные', 'контрольные']],
    ['stereo-textbook', 'Атанасян 10–11: занятия по учебнику', '/stereo-course/textbook/', 'Учебники', ['атанасян 10', 'атанасян 11', 'учебник', 'стереометрия']],
    ['atana-plane-651', 'Атанасян · 8 класс, №651', '/geometry-course/textbook/#atanasyan-7-9-main-651-part-1', 'Геометрия', ['атанасян №651']],
    ['atana-plane-659', 'Атанасян · 8 класс, №659', '/geometry-course/textbook/#atanasyan-7-9-main-659-part-1', 'Геометрия', ['атанасян №659']],
    ['atana-plane-659-2', 'Атанасян · 8 класс, №659 б', '/geometry-course/textbook/#atanasyan-7-9-main-659-part-2', 'Геометрия', ['атанасян №659 б']],
    ['atana-plane-659-3', 'Атанасян · 8 класс, №659 в', '/geometry-course/textbook/#atanasyan-7-9-main-659-part-3', 'Геометрия', ['атанасян №659 в']],
    ['atana-plane-846', 'Атанасян · 8 класс, №846', '/geometry-course/textbook/#atanasyan-7-9-main-846-part-1', 'Геометрия', ['атанасян №846']],
    ['atana-plane-847', 'Атанасян · 8 класс, №847', '/geometry-course/textbook/#atanasyan-7-9-main-847-part-1', 'Геометрия', ['атанасян №847']],
    ['atana-plane-862', 'Атанасян · 8 класс, №862', '/geometry-course/textbook/#atanasyan-7-9-main-862-part-1', 'Геометрия', ['атанасян №862']],
    ['atana-plane-864', 'Атанасян · 8 класс, №864', '/geometry-course/textbook/#atanasyan-7-9-main-864-part-1', 'Геометрия', ['атанасян №864']],
    ['plane-school', 'Планиметрия по учебникам · 7–9 классы', '/geometry-course/#planimetry', 'Геометрия', ['планиметрия']],
    ['plane-proof', 'Подобие и площади · доказательство в трапеции', '/geometry-course/#podobie', 'Геометрия', ['как доказать подобие', 'отношение площадей']],
    ['plane-circle', 'Вписанные углы и подобие · пересечение хорд', '/geometry-course/#podobie-krug', 'Геометрия', ['хорды', 'пересечение хорд']],
    ['plane-merzlyak', 'Мерзляк · первый признак подобия', '/geometry-merzlyak/atlas/merzlyak-base-8-13.html', 'Геометрия', ['мерзляк подобие']],
    ['plane-pogorelov', 'Погорелов · подобие треугольников', '/geometry-pogorelov/atlas/pogorelov-base-9-103.html', 'Геометрия', ['погорелов подобие']],
    ['plane-oge', 'Планиметрия ОГЭ · №15–19 и 23–25', '/topics/oge-geometriya/#planimetry', 'ОГЭ', ['планиметрия огэ']],
    ['plane-profile-proof', 'Профильный ЕГЭ 2027 · №17 с доказательством', '/ege-profil/part-two/index.html#fipi/2027/17', 'ЕГЭ', ['планиметрия вторая часть']],
    ['plane-grid', 'Базовый ЕГЭ · №9 на клетчатой бумаге', '/ege-baza/path/index.html#lesson=grid', 'ЕГЭ', ['площадь по клеткам']],
    ['plane-practical', 'Базовый ЕГЭ · №10 план и масштаб', '/ege-baza/path/index.html#lesson=practical', 'ЕГЭ', ['масштаб']],
    ['plane-triangle', 'Базовый ЕГЭ · №12 треугольники', '/ege-baza/path/index.html#lesson=triangle', 'ЕГЭ', ['планиметрия база']],
    ['plane-ratio', 'Базовый ЕГЭ · №12 синус и косинус угла', '/ege-baza/path/index.html#lesson=practice-right-ratio', 'ЕГЭ', ['катет и гипотенуза']],
    ['plane-quad', 'Базовый ЕГЭ · №12 четырёхугольники', '/ege-baza/path/index.html#lesson=quadrilateral', 'ЕГЭ', ['трапеция']],
    ['similarity', 'Признаки подобия треугольников', '/geometry-course/atlas/similarity-signs.html', 'Геометрия', ['подобие треугольников']],
    ['pythagoras', 'Теорема Пифагора', '/geometry-course/atlas/pythagoras.html', 'Геометрия', ['теорема пифагора', 'катет', 'гипотенуза']],
    // BEGIN public lesson index
    ["catalog-geometry-course-trainers-ch1-p3-t2-fold-imprint","Перегибание и отпечаток · лаборатория приёма","/geometry-course/trainers/ch1-p3-t2-fold-imprint.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch1-p6-t2-angle-problems","Задачи на смежные и вертикальные углы · генератор","/geometry-course/trainers/ch1-p6-t2-angle-problems.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch1-p6-t3-two-perpendiculars","Два перпендикуляра к одной прямой · перегибание и доказательство от противного","/geometry-course/trainers/ch1-p6-t3-two-perpendiculars.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-constr-angle-bisector","Биссектриса угла — циркуль и линейка","/geometry-course/trainers/ch2-constr-angle-bisector.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-constr-copy-angle","Угол, равный данному — циркуль и линейка","/geometry-course/trainers/ch2-constr-copy-angle.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-constr-perp-bisector","Серединный перпендикуляр — циркуль и линейка","/geometry-course/trainers/ch2-constr-perp-bisector.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-constr-perpendicular-point","Перпендикуляр к прямой через точку — циркуль и линейка","/geometry-course/trainers/ch2-constr-perpendicular-point.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p1-t1-overlay-equality","Что значит — равные фигуры? · Наложение","/geometry-course/trainers/ch2-p1-t1-overlay-equality.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p1-t2-overlay-sas","Наложи треугольник · путь к первому признаку","/geometry-course/trainers/ch2-p1-t2-overlay-sas.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p1-t4-find-equal","Первый признак равенства треугольников: задачи по чертежу","/geometry-course/trainers/ch2-p1-t4-find-equal.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p1-t5-quiz","Зачёт по параграфу · первый признак равенства треугольников","/geometry-course/trainers/ch2-p1-t5-quiz.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p2-t1-perp-fold","Перпендикуляр складыванием · из точки к прямой","/geometry-course/trainers/ch2-p2-t1-perp-fold.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p2-t3-proof-base-angles","Почему равны углы при основании равнобедренного треугольника","/geometry-course/trainers/ch2-p2-t3-proof-base-angles.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p2-t4-three-in-one","Биссектриса, медиана и высота равнобедренного треугольника","/geometry-course/trainers/ch2-p2-t4-three-in-one.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p2-t5-find-equal-iso","Равнобедренный в задачах · найди равные","/geometry-course/trainers/ch2-p2-t5-find-equal-iso.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p2-t6-quiz","Мини-зачёт · медианы, биссектрисы, высоты","/geometry-course/trainers/ch2-p2-t6-quiz.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p3-t0-adjacent-opposite","Прилежащие и противолежащие · опорный словарь","/geometry-course/trainers/ch2-p3-t0-adjacent-opposite.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p3-t1-overlay-asa","Наложи по стороне и двум углам · второй признак","/geometry-course/trainers/ch2-p3-t1-overlay-asa.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p3-t2-proof-asa","Почему точка C не может быть другой · второй признак","/geometry-course/trainers/ch2-p3-t2-proof-asa.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p3-t4-find-equal-asa","Второй признак равенства треугольников: задачи по чертежу","/geometry-course/trainers/ch2-p3-t4-find-equal-asa.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p3-t5-quiz","Второй признак равенства треугольников · самопроверка","/geometry-course/trainers/ch2-p3-t5-quiz.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p4-t0-rigidity","Почему хватает трёх сторон · жёсткость треугольника","/geometry-course/trainers/ch2-p4-t0-rigidity.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p4-t1-overlay-sss","Наложи по трём сторонам · третий признак","/geometry-course/trainers/ch2-p4-t1-overlay-sss.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p4-t2-proof-sss","Доказательство третьего признака · конструктор","/geometry-course/trainers/ch2-p4-t2-proof-sss.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p4-t4-find-equal-sss","Найди равные по трём сторонам · задачи по чертежу","/geometry-course/trainers/ch2-p4-t4-find-equal-sss.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch2-p4-t5-quiz","Третий признак равенства треугольников · самопроверка","/geometry-course/trainers/ch2-p4-t5-quiz.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p1-t1-crossing-parallel","Пересекающиеся и параллельные прямые","/geometry-course/trainers/ch3-p1-t1-crossing-parallel.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p1-t4-proof-sign","Признак параллельности прямых · доказательство","/geometry-course/trainers/ch3-p1-t4-proof-sign.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p1-t5-two-more-signs","Ещё два признака параллельности прямых","/geometry-course/trainers/ch3-p1-t5-two-more-signs.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p1-t6-practical","Параллельные прямые · угольник и линейка","/geometry-course/trainers/ch3-p1-t6-practical.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p1-t7-find-equal","Докажи параллельность прямых по углам","/geometry-course/trainers/ch3-p1-t7-find-equal.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p2-t1-parallel-axiom","Через точку — одна параллель","/geometry-course/trainers/ch3-p2-t1-parallel-axiom.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p2-t4-property-alt-angles","Свойство 1: накрест лежащие углы","/geometry-course/trainers/ch3-p2-t4-property-alt-angles.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p2-t5-properties-2-3","Свойства 2 и 3: соответственные и односторонние","/geometry-course/trainers/ch3-p2-t5-properties-2-3.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch3-p2-t6-direct-converse","Прямая и обратная теорема","/geometry-course/trainers/ch3-p2-t6-direct-converse.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p1-t2-proof-angle-sum","Почему сумма углов треугольника равна 180°","/geometry-course/trainers/ch4-p1-t2-proof-angle-sum.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p1-t3-exterior-angle","Внешний угол треугольника","/geometry-course/trainers/ch4-p1-t3-exterior-angle.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p1-t4-triangle-types","Виды треугольников","/geometry-course/trainers/ch4-p1-t4-triangle-types.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p1-t5-find-angles","Найти углы треугольника","/geometry-course/trainers/ch4-p1-t5-find-angles.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p1-t6-quiz","Сумма углов треугольника · самопроверка","/geometry-course/trainers/ch4-p1-t6-quiz.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p2-t1-side-angle-lab","Сторона ↔ угол","/geometry-course/trainers/ch4-p2-t1-side-angle-lab.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p2-t2-proof-side-angle","Против большей стороны — больший угол","/geometry-course/trainers/ch4-p2-t2-proof-side-angle.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p2-t3-converse-iso","Против большего угла — большая сторона","/geometry-course/trainers/ch4-p2-t3-converse-iso.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p2-t4-hypotenuse-leg","Гипотенуза больше катета","/geometry-course/trainers/ch4-p2-t4-hypotenuse-leg.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p2-t5-triangle-inequality","Неравенство треугольника","/geometry-course/trainers/ch4-p2-t5-triangle-inequality.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p2-t6-prove-inequality","Неравенство треугольника — доказательство","/geometry-course/trainers/ch4-p2-t6-prove-inequality.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p2-t7-triangle-generator","Неравенство треугольника — генератор","/geometry-course/trainers/ch4-p2-t7-triangle-generator.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p2-t8-quiz","Стороны и углы треугольника · самопроверка","/geometry-course/trainers/ch4-p2-t8-quiz.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t1-two-acute-angles","Два острых угла прямоугольного треугольника","/geometry-course/trainers/ch4-p3-t1-two-acute-angles.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t2-leg-against-30","Катет против угла в 30°","/geometry-course/trainers/ch4-p3-t2-leg-against-30.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t3-half-means-30","Половина гипотенузы — значит 30°","/geometry-course/trainers/ch4-p3-t3-half-means-30.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t4-median-to-hypotenuse","Медиана к гипотенузе","/geometry-course/trainers/ch4-p3-t4-median-to-hypotenuse.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t5-median-converse","Как узнать прямоугольный треугольник по медиане","/geometry-course/trainers/ch4-p3-t5-median-converse.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t6-which-sign","Признаки равенства прямоугольных треугольников","/geometry-course/trainers/ch4-p3-t6-which-sign.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t7-hyp-leg-congruence","Признак по гипотенузе и катету (HL)","/geometry-course/trainers/ch4-p3-t7-hyp-leg-congruence.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t8-generator","Расчёты в прямоугольном треугольнике — генератор §3","/geometry-course/trainers/ch4-p3-t8-generator.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p3-t9-quiz","Зачёт по §3 — прямоугольный треугольник","/geometry-course/trainers/ch4-p3-t9-quiz.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p4-t1-distance-point-line","Расстояние от точки до прямой","/geometry-course/trainers/ch4-p4-t1-distance-point-line.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p4-t2-distance-parallels","Расстояние между параллельными","/geometry-course/trainers/ch4-p4-t2-distance-parallels.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p4-t3-construct-sss","Построение треугольника по трём сторонам","/geometry-course/trainers/ch4-p4-t3-construct-sss.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-geometry-course-trainers-ch4-p4-t4-construct-two-sides-angle","Треугольник по двум сторонам и углу","/geometry-course/trainers/ch4-p4-t4-construct-two-sides-angle.html","Геометрия",["геометрия","Атанасян"]],
    ["catalog-grade7-mcko","МЦКО по математике · 7 класс — три тренировочных варианта","/grade7/mcko.html","Практика",[]],
    ["catalog-school-atanasyan9","Геометрия 9 класс по Атанасяну — задачи № 926–1431","/school/atanasyan9/","Учебники",[]],
    ["catalog-school-m9-exercises","Макарычев 9 · Задачи по номерам","/school/m9-exercises/","Учебники",[]],
    ["catalog-school-makarychev-deep","Макарычев · Углублённая алгебра 7–9 классов","/school/makarychev-deep/","Учебники",[]],
    ["catalog-school-makarychev7-topics-umnozhenie-dvuchlenov","Умножение двучленов. Куда пропал член с x?","/school/makarychev7/topics/umnozhenie-dvuchlenov/","Учебники",[]],
    ["catalog-school-makarychev8-topics-koren-iz-kvadrata","Корень из квадрата: почему нужен модуль — Макарычев, 8 класс","/school/makarychev8/topics/koren-iz-kvadrata/","Учебники",[]],
    ["catalog-school-peterson5-topics-delimost-na-3-i-9","Признаки делимости на 3 и 9 с примерами, 5 класс","/school/peterson5/topics/delimost-na-3-i-9/","Учебники",[]],
    ["catalog-school-peterson5-topics-nod","Как найти НОД двух чисел, 5 класс — примеры и задачи","/school/peterson5/topics/nod/","Учебники",[]],
    ["catalog-school-peterson5-topics-nok","Как найти НОК двух чисел, 5 класс — примеры и задачи","/school/peterson5/topics/nok/","Учебники",[]],
    ["catalog-school-peterson5-topics-slozhenie-i-vychitanie-drobey","Сложение и вычитание дробей с разными знаменателями","/school/peterson5/topics/slozhenie-i-vychitanie-drobey/","Учебники",[]],
    ["catalog-school-peterson5-topics-smeshannye-chisla","Сложение и вычитание смешанных чисел, 5 класс","/school/peterson5/topics/smeshannye-chisla/","Учебники",[]],
    ["catalog-school-peterson5-topics-sravnenie-drobey","Сравнение дробей с разными знаменателями, 5 класс","/school/peterson5/topics/sravnenie-drobey/","Учебники",[]],
    ["catalog-school-peterson6-textbook","Петерсон, 6 класс, часть 1 — задачи и решения по шагам","/school/peterson6/textbook/","Учебники",[]],
    ["catalog-school-peterson6-topics-droby-i-desyatichnye","Обыкновенные и десятичные дроби — Петерсон, 6 класс","/school/peterson6/topics/droby-i-desyatichnye/","Учебники",[]],
    ["catalog-school-peterson6-topics-dvizhenie-po-reke","Задачи на движение по реке — Петерсон, 6 класс","/school/peterson6/topics/dvizhenie-po-reke/","Учебники",[]],
    ["catalog-stereo-course-literacy","Стереометрическая грамота и сечения · Атанасян 10–11","/stereo-course/literacy/","Практика",[]],
    ["catalog-topics-delenie-ugolkom","Деление столбиком с нулём в частном — 824 ÷ 4 по шагам","/topics/delenie-ugolkom/","Разбор",[]],
    ["catalog-topics-lineynye-uravneniya","Линейные уравнения и минус перед скобками · 7 класс","/topics/lineynye-uravneniya/","Разбор",[]],
    ["catalog-trainers-angles-7","Углы и секущие — тренажёр по геометрии для 7 класса","/trainers/angles-7.html","Практика",[]],
    ["catalog-trainers-area-acf","Площадь треугольника ACF в пространстве — тренажёр","/trainers/area-acf.html","Практика",[]],
    ["catalog-trainers-arifmetika","Арифметика 1–5 класс — тренажёр","/trainers/arifmetika.html","Практика",[]],
    ["catalog-trainers-braking-bounces-step","Торможение и отскоки — тренажёр по прогрессиям","/trainers/braking-bounces-step.html","Практика",[]],
    ["catalog-trainers-central-symmetry-6","Центральная симметрия по клеткам — тренажёр по геометрии для 6 класса","/trainers/central-symmetry-6.html","Практика",[]],
    ["catalog-trainers-credit-differential-payment-trainer","Дифференцированные платежи — табличный тренажёр","/trainers/credit-differential-payment-trainer.html","Практика",[]],
    ["catalog-trainers-credit-payment-table-trainer","Кредиты и платежи — тренажёр по финансовой математике","/trainers/credit-payment-table-trainer.html","Практика",[]],
    ["catalog-trainers-delenie-ugolkom-trainer","Деление уголком — пошаговый тренажёр с нулями и запятыми","/trainers/delenie-ugolkom-trainer.html","Практика",[]],
    ["catalog-trainers-desyatichnye-drobi-level-1","Действия с десятичными дробями: 12 заданий","/trainers/desyatichnye-drobi-level-1.html","Практика",[]],
    ["catalog-trainers-drobi-oge-trainer","Обыкновенные дроби в задании 6 ОГЭ по математике — тренажёр","/trainers/drobi-oge-trainer.html","Практика",[]],
    ["catalog-trainers-ege-baza-data-course","ЕГЭ база по математике — практикум по графикам, данным и логике","/trainers/ege-baza/data-course/","Практика",[]],
    ["catalog-trainers-ege-informatics-19-21-fipi","Задания 19–21 ЕГЭ по информатике — тренажёр по играм ФИПИ","/trainers/ege-informatics-19-21-fipi.html","Практика",[]],
    ["catalog-trainers-ege-informatics-19-21-yandex","Задания 19–21 ЕГЭ по информатике — тренажёр по играм Яндекса","/trainers/ege-informatics-19-21-yandex.html","Практика",[]],
    ["catalog-trainers-ege-informatics-task15-logic-operations-mini","Задание 15 ЕГЭ по информатике — мини-тренажёр по логике","/trainers/ege-informatics-task15-logic-operations-mini.html","Практика",[]],
    ["catalog-trainers-ege-methods","ЕГЭ · метод оценки и примера","/trainers/ege-methods.html","Практика",[]],
    ["catalog-trainers-ege-profile-task1-planimetry-fipi-catalog","Задание 1 ЕГЭ профиль по математике — каталог задач ФИПИ по планиметрии","/trainers/ege-profile-task1-planimetry-fipi-catalog.html","Практика",[]],
    ["catalog-trainers-ege-profile-task3-stereometry-catalog","Задание 3 ЕГЭ профиль по математике — каталог задач по стереометрии","/trainers/ege-profile-task3-stereometry-catalog.html","Практика",[]],
    ["catalog-trainers-ege-profile-inequalities","Неравенства второй части ЕГЭ профиль по математике — курс с тренажёрами","/trainers/ege-profile/inequalities/","Практика",[]],
    ["catalog-trainers-ege-profile-inequalities-lesson","Неравенства и ОДЗ в ЕГЭ профиль по математике — пошаговый тренажёр","/trainers/ege-profile/inequalities/lesson.html","Практика",[]],
    ["catalog-trainers-ege-profile-log-inequalities-lesson","Неравенство с одним логарифмом — тренажёр по математике для ЕГЭ профиль","/trainers/ege-profile/log-inequalities/lesson.html","Практика",[]],
    ["catalog-trainers-ege-profile-log-inequalities-nested","Неравенство с двумя логарифмами — тренажёр по математике для ЕГЭ профиль","/trainers/ege-profile/log-inequalities/nested.html","Практика",[]],
    ["catalog-trainers-ege-profile-yashchenko-lines-1-2","Задания 1 и 2 ЕГЭ профиль по математике — тренажёр по 36 вариантам Ященко","/trainers/ege-profile/yashchenko-lines-1-2.html","Практика",[]],
    ["catalog-trainers-equations-builder","Собери решение уравнения — тренажёр по алгебре","/trainers/equations-builder.html","Практика",[]],
    ["catalog-trainers-finance-nonstandard-trainer","Кредиты и вклады — тренажёр по финансовой математике для ЕГЭ","/trainers/finance-nonstandard-trainer.html","Практика",[]],
    ["catalog-trainers-fractions-to-equations","От дробей до уравнений — тренажёр по математике","/trainers/fractions-to-equations.html","Практика",[]],
    ["catalog-trainers-geometry-7-control-work","Углы и треугольники · контрольная по геометрии 7 класса","/trainers/geometry-7/control-work.html","Практика",[]],
    ["catalog-trainers-geometry-area-repair","Площади фигур — работа над ошибками","/trainers/geometry-area-repair.html","Практика",[]],
    ["catalog-trainers-grade6-proportion-foundations-lesson","Пропорции с нуля — урок математики для 6 класса","/trainers/grade6-proportion-foundations-lesson.html","Практика",[]],
    ["catalog-trainers-inequalities-number-line-reader","Неравенства: читаем числовую прямую","/trainers/inequalities-number-line-reader.html","Практика",[]],
    ["catalog-trainers-inequalities-number-line","Элементарные неравенства на числовой прямой","/trainers/inequalities-number-line.html","Практика",[]],
    ["catalog-trainers-inequalities-workshop-ege18","Неравенства · пошаговая мастерская","/trainers/inequalities-workshop-ege18.html","Практика",[]],
    ["catalog-trainers-jsxgraph-midpoint","Середина отрезка — интерактивный тренажёр по геометрии","/trainers/jsxgraph-midpoint.html","Практика",[]],
    ["catalog-trainers-like-terms-lab","Лаборатория подобных слагаемых — практикум по алгебре","/trainers/like-terms-lab.html","Практика",[]],
    ["catalog-trainers-linear-function-lab","Линейная функция y = kx + b — тренажёр по алгебре","/trainers/linear-function-lab.html","Практика",[]],
    ["catalog-trainers-linear-inequalities-basic","Линейные неравенства: переносы и знак","/trainers/linear-inequalities-basic.html","Практика",[]],
    ["catalog-trainers-logarithm-radar-basic","Логарифмический радар — тренажёр по логарифмам","/trainers/logarithm-radar-basic.html","Практика",[]],
    ["catalog-trainers-long-division-claude","Деление уголком · дополнительная тренировка","/trainers/long-division-claude.html","Практика",[]],
    ["catalog-trainers-motion-782","Два мотоциклиста после встречи — разбор задачи №782 по математике, 5 класс","/trainers/motion-782/","Практика",[]],
    ["catalog-trainers-multiplication-table-elevator-sprint","Таблица умножения — тренажёр на скорость «Лифт»","/trainers/multiplication-table/elevator-sprint.html","Практика",[]],
    ["catalog-trainers-negative-numbers-alternative","Отрицательные числа — тренажёр с маркером на числовой прямой","/trainers/negative-numbers-alternative.html","Практика",[]],
    ["catalog-trainers-negative-numbers","Отрицательные числа — тренажёр","/trainers/negative-numbers.html","Практика",[]],
    ["catalog-trainers-obyknovennye-drobi-trainer","Обыкновенные дроби — пошаговый тренажёр","/trainers/obyknovennye-drobi-trainer.html","Практика",[]],
    ["catalog-trainers-oge-1-5-trainers-practice-1-5-map","Задания 1–5 ОГЭ 2027 по математике: планы, маршруты и расчёты — тренажёры","/trainers/oge-1-5-trainers/practice-1-5-map.html","Практика",[]],
    ["catalog-trainers-oge-2027-analogue-1","Авторский аналог демоверсии ОГЭ-2027 по математике. Вариант 1","/trainers/oge-2027-analogue-1.html","Практика",[]],
    ["catalog-trainers-oge-6-8-workshop","Вычислительная мастерская № 6–8","/trainers/oge-6-8-workshop.html","Практика",[]],
    ["catalog-trainers-oge-basics-multiplication-division","Умножение и деление: одна семья действий — тренажёр по арифметике","/trainers/oge-basics/multiplication-division.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-arithmetic-foundations","Сложение и вычитание по шагам — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/arithmetic-foundations.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-column-multiplication-one-digit","Умножение столбиком на одну цифру — по разрядам — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/column-multiplication-one-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-column-multiplication-two-digit","Умножение столбиком на двузначное число — два произведения — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/column-multiplication-two-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-append-zeros","Продолжаем после запятой · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-append-zeros.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-bring-digit","Переносим следующую цифру · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-bring-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-four-by-one","Четыре цифры умножаем на одну · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-four-by-one.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-mixed","Разные столбики вперемешку · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-mixed.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-one-digit","Умножаем столбиком на одну цифру · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-one-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-three-by-one","Три цифры умножаем на одну · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-three-by-one.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-three-by-three","Три цифры умножаем на три · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-three-by-three.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-three-by-two","Умножение в столбик на двузначное число. Пример 324 × 27 — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-three-by-two.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-two-by-three","Две цифры умножаем на три · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-two-by-three.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-two-digit","Умножаем столбиком на число из двух цифр · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-two-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-column-zeros","Нули внутри и в конце чисел · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-column-zeros.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-decimal-divisor","Убираем запятую справа · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-decimal-divisor.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-decimal-natural","Запятая в ответе · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-decimal-natural.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-estimate","Округляем и прикидываем · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-estimate.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-first-part","С каких цифр начать · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-first-part.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-independent-check","Делим самостоятельно · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-independent-check.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-mixed-guided","Три вида деления по шагам · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-mixed-guided.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-multiply-bridge","Умножение помогает делить · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-multiply-bridge.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-multiply-two-digit","Умножаем на число из двух цифр · Умножение — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-multiply-two-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-remainder","Что осталось после деления · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-remainder.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-simple-check","Проверяем себя: простое деление · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-simple-check.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-subtract","Вычитаем по порядку · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-subtract.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-whole-simple","Собираем всё деление · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-whole-simple.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-whole-two-digit","Делим на число из двух цифр · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-whole-two-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-course-zeros","Не пропускаем ноль · Деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/course-zeros.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-decimal-division-natural","Десятичная дробь ÷ натуральное число — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/decimal-division-natural.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-division-append-zeros","Деление не нацело: дописываем нули — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/division-append-zeros.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-division-checkpoint","Деление столбиком — 8 примеров для самопроверки","/trainers/oge-basics/multiplication-division/division-checkpoint.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-division-course","Четыре линейки арифметики — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/division-course.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-division-path","Деление столбиком (уголком) с нуля — тренажёры","/trainers/oge-basics/multiplication-division/division-path.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-division-with-remainder","Деление с остатком: частное, остаток и проверка — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/division-with-remainder.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-long-division-mixed-checkpoint","Смешанная проверка: деление уголком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/long-division-mixed-checkpoint.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-long-division-one-digit","Деление уголком на одну цифру — пошагово — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/long-division-one-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-long-division-quotient-digit","Цифра частного и линейка кратных — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/long-division-quotient-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-long-division-two-digit","Деление уголком на двузначный делитель — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/long-division-two-digit.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-long-division-with-remainder","Деление уголком с остатком — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/long-division-with-remainder.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-long-division-zero-in-quotient","Нули в частном — не теряем разряд — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/long-division-zero-in-quotient.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-multiplication-ladder","Таблица умножения лесенкой. Шаг вперёд и назад — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/multiplication-ladder.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-multiplication-meaning","Умножение: смысл, группы и прямоугольные ряды — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/multiplication-meaning.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-quotient-estimate","Деление: округляем и прикидываем — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/quotient-estimate.html","Основы",[]],
    ["catalog-trainers-oge-basics-multiplication-division-tabular-division","Табличное деление: умножение наоборот — тренажёр по арифметике","/trainers/oge-basics/multiplication-division/tabular-division.html","Основы",[]],
    ["catalog-trainers-oge-basics-percentages-percent-final-checkpoint","Итоговая проверка по процентам · Математический ликбез","/trainers/oge-basics/percentages/percent-final-checkpoint.html","Основы",[]],
    ["catalog-trainers-oge-basics-percentages-percent-meaning","100%, 1% и доля · Математический ликбез","/trainers/oge-basics/percentages/percent-meaning.html","Основы",[]],
    ["catalog-trainers-oge-written-practice","Геометрические доказательства · Письменная мастерская","/trainers/oge-written-practice.html","Практика",[]],
    ["catalog-trainers-otricatelnye-chisla-trainer","Минусы, скобки и степени — пошаговый тренажёр","/trainers/otricatelnye-chisla-trainer.html","Практика",[]],
    ["catalog-trainers-peterson6-workshop","Тренажёры по первой части Петерсон, 6 класс, часть 1","/trainers/peterson6-workshop/","Практика",[]],
    ["catalog-trainers-practice-1-5-tires","Шины: разбор маркировки 195/60 R16 и параметров колеса","/trainers/practice-1-5-tires.html","Практика",[]],
    ["catalog-trainers-practice-topics","Практика по темам — счёт, уравнения, геометрия, ОГЭ и ЕГЭ","/trainers/practice-topics/","Практика",[]],
    ["catalog-trainers-procenty-cherez-1","Проценты через 1 % — 15 задач по шагам для 6 класса","/trainers/procenty-cherez-1.html","Практика",[]],
    ["catalog-trainers-pythagoras-lab","Теорема Пифагора · Один квадрат или два? · 8 класс","/trainers/pythagoras-lab.html","Практика",[]],
    ["catalog-trainers-python-for-nested-if-trainer","Цикл for и вложенный if в Python — тренажёр по информатике","/trainers/python-for-nested-if-trainer.html","Практика",[]],
    ["catalog-trainers-quadratic-inequalities-lab","Квадратные неравенства — парабола и интервалы","/trainers/quadratic-inequalities-lab.html","Практика",[]],
    ["catalog-trainers-recursion-ladder-paths","Рекурсия и дерево путей — тренажёр по информатике","/trainers/recursion_ladder_paths.html","Информатика",[]],
    ["catalog-trainers-school-workshop-check","Итоговая работа по математике · 5–11 классы","/trainers/school-workshop-check/","Практика",[]],
    ["catalog-trainers-sections-79-85","Сечения параллелепипеда · Атанасян № 79–85","/trainers/sections-79-85.html","Практика",[]],
    ["catalog-trainers-skobki-7","Раскрываем скобки — тренажёр по алгебре для 7 класса","/trainers/skobki-7.html","Практика",[]],
    ["catalog-trainers-summa-raznost-759","Сумма и разность двух чисел · Задача № 759 и тренажёр","/trainers/summa-raznost-759.html","Практика",[]],
    ["catalog-trainers-symmetry-6","Осевая и центральная симметрия — тренажёр для 6 класса","/trainers/symmetry-6.html","Практика",[]],
    ["catalog-trainers-tablica-umnozheniya-trainer","Умножение и деление — пошаговый тренажёр","/trainers/tablica-umnozheniya-trainer.html","Практика",[]],
    ["catalog-trainers-trainers-long-division-notebook-css","Деление уголком — тренажёр в тетрадной записи","/trainers/trainers/long-division-notebook-css.html","Практика",[]],
    ["catalog-trainers-trainers-task14-progressions-trainer","Задание 14 ОГЭ по математике — тренажёр по двум видам прогрессий","/trainers/trainers/task14-progressions-trainer.html","Практика",[]],
    ["catalog-trainers-trig-sum-to-product-trainer-updated","Преобразование суммы в произведение — тренажёр по тригонометрии","/trainers/trig-sum-to-product-trainer-updated.html","Практика",[]],
    ["catalog-trainers-turing-trainer-modular-v3","Машина Тьюринга · модули","/trainers/turing-trainer-modular-v3.html","Информатика",[]],
    ["catalog-trainers-turing-trainer-universal","Машина Тьюринга · универсальный тренажёр","/trainers/turing-trainer-universal.html","Информатика",[]],
    ["catalog-trainers-turing-trainer-upgrade","Машина Тьюринга · дополнительные задачи","/trainers/turing-trainer-upgrade.html","Информатика",[]],
    ["catalog-trainers-tyurin-statistics-sum-dependence-lab","Ожидание и дисперсия суммы","/trainers/tyurin-statistics/sum-dependence-lab.html","Практика",[]],
    ["catalog-trainers-umnozhenie-stolbikom-trainer","Умножение столбиком — тренажёр с переносом и сдвигом строк","/trainers/umnozhenie-stolbikom-trainer.html","Практика",[]],
    ["catalog-trainers-vilenkin5-35","Приведение дробей к общему знаменателю · Виленкин, 5 класс, п. 35","/trainers/vilenkin5-35.html","Практика",[]],
    ["catalog-trainers-who-is-stronger","Сравнить модули чисел","/trainers/who-is-stronger.html","Практика",[]],
    // END public lesson index
  ];
  // Only published, reviewed paragraphs enter the public catalogue. Keep
  // page starts and destinations in lockstep with the separate grade files
  // (tools/topic-practice.browser.cjs checks every link and page).
  var paragraphIndex = {
    11:[
      [3,"/school/nikolsky11/#u1.1","1.1"],
      [5,"/school/nikolsky11/#u1.2","1.2"],
      [8,"/school/nikolsky11/#u1.3","1.3"],
      [14,"/school/nikolsky11/#u1.4","1.4"],
      [18,"/school/nikolsky11/#u1.5","1.5"],
      [21,"/school/nikolsky11/#u1.6","1.6"],
      [34,"/school/nikolsky11/#u1.7","1.7*"],
      [39,"/school/nikolsky11/#u1.8","1.8*"],
      [45,"/school/nikolsky11/#u2.1","2.1"],
      [49,"/school/nikolsky11/#u2.2","2.2"],
      [56,"/school/nikolsky11/#u2.3","2.3"],
      [60,"/school/nikolsky11/#u2.4","2.4"],
      [65,"/school/nikolsky11/#u2.5","2.5"],
      [67,"/school/nikolsky11/#u2.6","2.6*"],
      [72,"/school/nikolsky11/#u3.1","3.1"],
      [75,"/school/nikolsky11/#u3.2","3.2*"],
      [80,"/school/nikolsky11/#u3.3","3.3*"],
      [85,"/school/nikolsky11/#u3.4","3.4*"],
      [89,"/school/nikolsky11/#u4.1","4.1"],
      [96,"/school/nikolsky11/#u4.2","4.2"],
      [99,"/school/nikolsky11/#u4.3","4.3*"],
      [101,"/school/nikolsky11/#u4.4","4.4"],
      [103,"/school/nikolsky11/#u4.5","4.5"],
      [108,"/school/nikolsky11/#u4.6","4.6"],
      [111,"/school/nikolsky11/#u4.7","4.7*"],
      [114,"/school/nikolsky11/#u5.1","5.1"],
      [121,"/school/nikolsky11/#u5.2","5.2"],
      [125,"/school/nikolsky11/#u5.3","5.3"],
      [127,"/school/nikolsky11/#u5.4","5.4*"],
      [129,"/school/nikolsky11/#u5.5","5.5"],
      [134,"/school/nikolsky11/#u5.6","5.6"],
      [137,"/school/nikolsky11/#u5.7","5.7*"],
      [141,"/school/nikolsky11/#u5.8","5.8*"],
      [145,"/school/nikolsky11/#u5.9","5.9"],
      [149,"/school/nikolsky11/#u5.10","5.10*"],
      [156,"/school/nikolsky11/#u5.11","5.11"],
      [162,"/school/nikolsky11/#u5.12","5.12*"],
      [167,"/school/nikolsky11/#u6.1","6.1"],
      [173,"/school/nikolsky11/#u6.2","6.2*"],
      [175,"/school/nikolsky11/#u6.3","6.3"],
      [178,"/school/nikolsky11/#u6.4","6.4"],
      [181,"/school/nikolsky11/#u6.5","6.5*"],
      [185,"/school/nikolsky11/#u6.6","6.6"],
      [191,"/school/nikolsky11/#u6.7","6.7"],
      [196,"/school/nikolsky11/#u6.8","6.8*"],
      [202,"/school/nikolsky11/#u6.9","6.9*"],
      [206,"/school/nikolsky11/#u6.10","6.10*"],
      [214,"/school/nikolsky11/#u7.1","7.1"],
      [219,"/school/nikolsky11/#u7.2","7.2"],
      [225,"/school/nikolsky11/#u8.1","8.1"],
      [229,"/school/nikolsky11/#u8.2","8.2"],
      [231,"/school/nikolsky11/#u8.3","8.3"],
      [233,"/school/nikolsky11/#u8.4","8.4"],
      [237,"/school/nikolsky11/#u8.5","8.5"],
      [240,"/school/nikolsky11/#u9.1","9.1"],
      [243,"/school/nikolsky11/#u9.2","9.2"],
      [247,"/school/nikolsky11/#u9.3","9.3"],
      [253,"/school/nikolsky11/#u9.4","9.4*"],
      [256,"/school/nikolsky11/#u9.5","9.5"],
      [260,"/school/nikolsky11/#u9.6","9.6"],
      [263,"/school/nikolsky11/#u9.7","9.7*"],
      [266,"/school/nikolsky11/#u10.1","10.1"],
      [268,"/school/nikolsky11/#u10.2","10.2"],
      [270,"/school/nikolsky11/#u10.3","10.3*"],
      [273,"/school/nikolsky11/#u10.4","10.4*"],
      [277,"/school/nikolsky11/#u10.5","10.5*"],
      [281,"/school/nikolsky11/#u10.6","10.6*"],
      [283,"/school/nikolsky11/#u11.1","11.1"],
      [285,"/school/nikolsky11/#u11.2","11.2"],
      [288,"/school/nikolsky11/#u11.3","11.3*"],
      [290,"/school/nikolsky11/#u11.4","11.4*"],
      [294,"/school/nikolsky11/#u11.5","11.5*"],
      [298,"/school/nikolsky11/#u11.6","11.6*"],
      [301,"/school/nikolsky11/#u11.7","11.7*"],
      [303,"/school/nikolsky11/#u12.1","12.1"],
      [307,"/school/nikolsky11/#u12.2","12.2"],
      [311,"/school/nikolsky11/#u12.3","12.3"],
      [314,"/school/nikolsky11/#u13.1","13.1*"],
      [317,"/school/nikolsky11/#u13.2","13.2*"],
      [319,"/school/nikolsky11/#u13.3","13.3*"],
      [325,"/school/nikolsky11/#u13.4","13.4*"],
      [328,"/school/nikolsky11/#u13.5","13.5*"],
      [331,"/school/nikolsky11/#u14.1","14.1"],
      [337,"/school/nikolsky11/#u14.2","14.2"],
      [344,"/school/nikolsky11/#u14.3","14.3"],
      [348,"/school/nikolsky11/#u14.4","14.4*"],
      [355,"/school/nikolsky11/#u15.1","15.1*"],
      [360,"/school/nikolsky11/#u15.2","15.2*"],
      [363,"/school/nikolsky11/#u15.3","15.3*"],
      [367,"/school/nikolsky11/#u15.4","15.4*"],
      [379,"/school/nikolsky11/#u16.1","16.1*"],
      [384,"/school/nikolsky11/#u16.2","16.2*"],
      [386,"/school/nikolsky11/#u16.3","16.3*"],
      [390,"/school/nikolsky11/#u17.1","17.1*"],
      [396,"/school/nikolsky11/#u17.2","17.2*"],
      [401,"/school/nikolsky11/#u18.1","18.1*"],
      [405,"/school/nikolsky11/#u18.2","18.2*"]
    ],
    5:[
      [5,"/school/merzlyak/#g5/p1"],
      [8,"/school/merzlyak/#g5/p2"],
      [16,"/school/merzlyak/#g5/p3"],
      [27,"/school/merzlyak/#g5/p4"],
      [34,"/school/merzlyak/#g5/p5"],
      [40,"/school/merzlyak/#g5/p6"],
      [49,"/school/merzlyak/#g5/p7"],
      [55,"/school/merzlyak/#g5/p8"],
      [63,"/school/merzlyak/#g5/p9"],
      [69,"/school/merzlyak/#g5/p10"],
      [73,"/school/merzlyak/#g5/p11"],
      [77,"/school/merzlyak/#g5/p12"],
      [85,"/school/merzlyak/#g5/p13"],
      [89,"/school/merzlyak/#g5/p14"],
      [95,"/school/merzlyak/#g5/p15"],
      [106,"/school/merzlyak/#g5/p16"],
      [114,"/school/merzlyak/#g5/p17"],
      [119,"/school/merzlyak/#g5/p18"],
      [131,"/school/merzlyak/#g5/p19"],
      [135,"/school/merzlyak/#g5/p20"],
      [138,"/school/merzlyak/#g5/p21"],
      [145,"/school/merzlyak/#g5/p22"],
      [153,"/school/merzlyak/#g5/p23"],
      [160,"/school/merzlyak/#g5/p24"],
      [170,"/school/merzlyak/#g5/p25"],
      [180,"/school/merzlyak/#g5/p26"],
      [187,"/school/merzlyak/#g5/p27"],
      [191,"/school/merzlyak/#g5/p28"],
      [194,"/school/merzlyak/#g5/p29"],
      [205,"/school/merzlyak/#g5/p30"],
      [211,"/school/merzlyak/#g5/p31"],
      [215,"/school/merzlyak/#g5/p32"],
      [220,"/school/merzlyak/#g5/p33"],
      [229,"/school/merzlyak/#g5/p34"],
      [237,"/school/merzlyak/#g5/p35"],
      [247,"/school/merzlyak/#g5/p36"],
      [252,"/school/merzlyak/#g5/p37"],
      [259,"/school/merzlyak/#g5/p38"]
    ],
    6:[
      [5,"/school/merzlyak/#g6/p1"],
      [10,"/school/merzlyak/#g6/p2"],
      [15,"/school/merzlyak/#g6/p3"],
      [21,"/school/merzlyak/#g6/p4"],
      [28,"/school/merzlyak/#g6/p5"],
      [35,"/school/merzlyak/#g6/p6"],
      [43,"/school/merzlyak/#g6/p7"],
      [48,"/school/merzlyak/#g6/p8"],
      [52,"/school/merzlyak/#g6/p9"],
      [58,"/school/merzlyak/#g6/p10"],
      [67,"/school/merzlyak/#g6/p11"],
      [76,"/school/merzlyak/#g6/p12"],
      [83,"/school/merzlyak/#g6/p13"],
      [86,"/school/merzlyak/#g6/p14"],
      [94,"/school/merzlyak/#g6/p15"],
      [100,"/school/merzlyak/#g6/p16"],
      [103,"/school/merzlyak/#g6/p17"],
      [107,"/school/merzlyak/#g6/p18"],
      [114,"/school/merzlyak/#g6/p19"],
      [120,"/school/merzlyak/#g6/p20"],
      [127,"/school/merzlyak/#g6/p21"],
      [134,"/school/merzlyak/#g6/p22"],
      [141,"/school/merzlyak/#g6/p23"],
      [144,"/school/merzlyak/#g6/p24"],
      [151,"/school/merzlyak/#g6/p25"],
      [158,"/school/merzlyak/#g6/p26"],
      [164,"/school/merzlyak/#g6/p27"],
      [174,"/school/merzlyak/#g6/p28"],
      [182,"/school/merzlyak/#g6/p29"],
      [186,"/school/merzlyak/#g6/p30"],
      [190,"/school/merzlyak/#g6/p31"],
      [197,"/school/merzlyak/#g6/p32"],
      [201,"/school/merzlyak/#g6/p33"],
      [206,"/school/merzlyak/#g6/p34"],
      [212,"/school/merzlyak/#g6/p35"],
      [215,"/school/merzlyak/#g6/p36"],
      [220,"/school/merzlyak/#g6/p37"],
      [228,"/school/merzlyak/#g6/p38"],
      [232,"/school/merzlyak/#g6/p39"],
      [238,"/school/merzlyak/#g6/p40"],
      [243,"/school/merzlyak/#g6/p41"],
      [248,"/school/merzlyak/#g6/p42"],
      [253,"/school/merzlyak/#g6/p43"],
      [259,"/school/merzlyak/#g6/p44"],
      [269,"/school/merzlyak/#g6/p45"],
      [274,"/school/merzlyak/#g6/p46"],
      [282,"/school/merzlyak/#g6/p47"]
    ],
    7:[
      [5,"/school/merzlyak/#g7/p1"],
      [13,"/school/merzlyak/#g7/p2"],
      [19,"/school/merzlyak/#g7/p3"],
      [31,"/school/merzlyak/#g7/p4"],
      [36,"/school/merzlyak/#g7/p5"],
      [44,"/school/merzlyak/#g7/p6"],
      [52,"/school/merzlyak/#g7/p7"],
      [58,"/school/merzlyak/#g7/p8"],
      [62,"/school/merzlyak/#g7/p9"],
      [70,"/school/merzlyak/#g7/p10"],
      [75,"/school/merzlyak/#g7/p11"],
      [81,"/school/merzlyak/#g7/p12"],
      [88,"/school/merzlyak/#g7/p13"],
      [93,"/school/merzlyak/#g7/p14"],
      [98,"/school/merzlyak/#g7/p15"],
      [103,"/school/merzlyak/#g7/p16"],
      [110,"/school/merzlyak/#g7/p17"],
      [118,"/school/merzlyak/#g7/p18"],
      [123,"/school/merzlyak/#g7/p19"],
      [137,"/school/merzlyak/#g7/p20"],
      [149,"/school/merzlyak/#g7/p21"],
      [155,"/school/merzlyak/#g7/p22"],
      [165,"/school/merzlyak/#g7/p23"],
      [180,"/school/merzlyak/#g7/p24"],
      [188,"/school/merzlyak/#g7/p25"],
      [197,"/school/merzlyak/#g7/p26"],
      [205,"/school/merzlyak/#g7/p27"],
      [209,"/school/merzlyak/#g7/p28"],
      [216,"/school/merzlyak/#g7/p29"]
    ],
    8:[
      [5,"/school/merzlyak/#g8/p1"],
      [10,"/school/merzlyak/#g8/p2"],
      [19,"/school/merzlyak/#g8/p3"],
      [24,"/school/merzlyak/#g8/p4"],
      [35,"/school/merzlyak/#g8/p5"],
      [41,"/school/merzlyak/#g8/p6"],
      [51,"/school/merzlyak/#g8/p7"],
      [59,"/school/merzlyak/#g8/p8"],
      [67,"/school/merzlyak/#g8/p9"],
      [75,"/school/merzlyak/#g8/p10"],
      [89,"/school/merzlyak/#g8/p11"],
      [94,"/school/merzlyak/#g8/p12"],
      [105,"/school/merzlyak/#g8/p13"],
      [109,"/school/merzlyak/#g8/p14"],
      [116,"/school/merzlyak/#g8/p15"],
      [126,"/school/merzlyak/#g8/p16"],
      [133,"/school/merzlyak/#g8/p17"],
      [144,"/school/merzlyak/#g8/p18"],
      [157,"/school/merzlyak/#g8/p19"],
      [164,"/school/merzlyak/#g8/p20"],
      [172,"/school/merzlyak/#g8/p21"],
      [182,"/school/merzlyak/#g8/p22"],
      [188,"/school/merzlyak/#g8/p23"],
      [197,"/school/merzlyak/#g8/p24"]
    ],
    9:[
      [5,"/school/merzlyak/#g9/p1"],
      [11,"/school/merzlyak/#g9/p2"],
      [16,"/school/merzlyak/#g9/p3"],
      [27,"/school/merzlyak/#g9/p4"],
      [30,"/school/merzlyak/#g9/p5"],
      [40,"/school/merzlyak/#g9/p6"],
      [55,"/school/merzlyak/#g9/p7"],
      [63,"/school/merzlyak/#g9/p8"],
      [72,"/school/merzlyak/#g9/p9"],
      [81,"/school/merzlyak/#g9/p10"],
      [94,"/school/merzlyak/#g9/p11"],
      [113,"/school/merzlyak/#g9/p12"],
      [122,"/school/merzlyak/#g9/p13"],
      [138,"/school/merzlyak/#g9/p14"],
      [148,"/school/merzlyak/#g9/p15"],
      [152,"/school/merzlyak/#g9/p16"],
      [157,"/school/merzlyak/#g9/p17"],
      [162,"/school/merzlyak/#g9/p18"],
      [171,"/school/merzlyak/#g9/p19"],
      [183,"/school/merzlyak/#g9/p20"],
      [208,"/school/merzlyak/#g9/p21"],
      [216,"/school/merzlyak/#g9/p22"],
      [223,"/school/merzlyak/#g9/p23"],
      [229,"/school/merzlyak/#g9/p24"],
      [237,"/school/merzlyak/#g9/p25"],
      [242,"/school/merzlyak/#g9/p26"]
    ],
  };
  Object.keys(paragraphIndex).forEach(function(g) {
    paragraphIndex[g].forEach(function(pair,i) {
      if(g==='11'){
        rows.push(['edition-n11p'+(i+1),'Никольский 11 · '+pair[2]+' · с. '+pair[0],pair[1],'Учебники',[],{grades:[11]}]);
        return;
      }
      rows.push(['edition-mz'+g+'p'+(i+1),'Мерзляк '+g+' · § '+(i+1)+' · с. '+pair[0],pair[1],'Учебники',[],{grades:[Number(g)]}]);
    });
  });
  // Printed start pages of the two Tyurin volumes, in lesson order.
  var statsPages={
    113:[6, 10, 13, 17, 18, 20, 27, 33, 39, 44, 48, 54, 56, 57, 60, 61, 63, 67, 71, 75, 76, 79, 84, 86, 89, 90, 94, 95, 98, 103, 106, 113, 118, 123, 127, 130, 133, 135, 146, 148, 151, 154, 157, 160, 163, 165, 170, 173, 176, 179, 182, 186, 189, 193, 195, 197, 198, 201, 203, 205, 208, 209, 211, 215, 216, 220, 223],
    114:[6, 14, 24, 28, 37, 50, 71, 77, 84, 97, 102, 111, 119, 124, 131, 133, 141, 143, 148, 152, 154, 156, 157, 160, 163, 166, 183, 192, 197]
  };
  [113,114].forEach(function(book){
    statsPages[book].forEach(function(page,i){
      var id=book+'-'+(i+1);
      rows.push(['stats-'+id, 'Тюрин '+(book===113?'7–9':'10–11')+' · п. '+(i+1)+' · с. '+page,
        '/trainers/tyurin-statistics/index.html#lesson/'+id,'Учебники',[],{grades:book===113?[7,8,9]:[10,11]}]);
    });
  });
  var catalogue = Object.freeze(rows.map(function (r) {
    return Object.freeze(Object.assign({}, r[5] || {}, { id: r[0], title: r[1], url: r[2], category: r[3], tags: Object.freeze(r[4].slice()) }));
  }));
  var byId = Object.create(null);
  catalogue.forEach(function (entry) { byId[entry.id] = entry; });

  function normalize(value) {
    // NFKC turns the Russian number sign into "No"; preserve its meaning first.
    return value.replace(/№/g, ' номер ').normalize('NFKC').toLowerCase().replace(/ё/g, 'е')
      .replace(/(^|[^0-9])([5-9]|1[01])\s*кл\.?(?=$|[^а-яa-z])/g, '$1$2 класс')
      .replace(/(^|[^а-яa-z])([ое])ге(?=$|[^а-яa-z])/g, '$1$2гэ')
      .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  // Work on normalized Russian text (№ is already 'номер'). Keep exercise
  // numbers and edition years separate from a labelled part of a book.
  function textbookPart(text) {
    // «2-я часть № 1» and «№ 1 часть 2» have the same part.
    var before = /(?:^|[^а-яa-z0-9])([12](?:-?я)?|ii?|перв[а-я]*|втор[а-я]*)\s*(?:част[ьи]|ч\.?)(?=$|[^а-яa-z0-9])/.exec(text);
    if (before && /(?:номер|задани[ея]|упражнени[ея]|упр\.?)\s*$/.test(text.slice(0,before.index))) before=null;
    var part = before || /(?:^|[^а-яa-z0-9])(?:част[ьи]|ч\.?)\s*(?:номер\s*)?([12]|ii?|перв[а-я]*|втор[а-я]*)(?=$|[^а-яa-z0-9])/.exec(text);
    if (!part) return null;
    return /^(?:2|ii|втор)/.test(part[1]) ? 2 : 1;
  }
  function pathContext(pathname) {
    if (typeof pathname !== 'string' || pathname.length > 500 || !/^\/[a-z0-9_./-]*$/i.test(pathname)) return '';
    if (/^\/school\/peterson6(?:\/|$)/.test(pathname)) return 'peterson6';
    if (/^\/school\/peterson5(?:\/|$)/.test(pathname)) return 'peterson5';
    if (/^\/geometry-course(?:\/|$)/.test(pathname)) return 'atanasyan';
    if (/^\/stereo-course(?:\/|$)/.test(pathname)) return 'stereo';
    if (/^\/ege-profil(?:\/|$)/.test(pathname)) return 'ege-profile';
    if (/^\/(?:trainers\/)?ege-baza(?:\/|$)/.test(pathname)) return 'ege-base';
    if (/^\/oge\//.test(pathname) || /^\/trainers\/oge-(?:course|task\d|1-5)/.test(pathname) || pathname === '/trainers/task19-trainer.html' || /^\/topics\/oge-geometriya\//.test(pathname)) return 'oge';
    if (/^\/trainers\/oge-basics(?:\/|$)/.test(pathname) || /^\/foundations(?:\/|$)/.test(pathname)) return 'basics';
    return '';
  }
  function links(ids) {
    return ids.slice(0, 3).map(function (id) { return { title: byId[id].title, url: byId[id].url }; });
  }
  function choice(label, text) { return { label: label, text: text || label }; }
  function result(kind, text, ids, state, actions) {
    var value = { text: text, links: links(ids || []), kind: kind,
      difficultyCount: state ? state.difficultyCount : 0,
      referralShown: state ? state.referralShown : false };
    if (actions && actions.length) value.actions = actions.slice(0, 3);
    return value;
  }
  function teacherPage(pathname) {
    return typeof pathname==='string' && /^\/pedagogam\/(?:(?:deepseek|konstruktor)\/)?(?:index\.html)?$/.test(pathname);
  }
  function teacherActions() {
    return [choice('Выдать работу','Дать работу классу'),choice('Урок на доске','Доска для урока'),choice('Веб-кодинг','Попробовать веб-кодинг')];
  }
  function welcome(pathname) {
    if(teacherPage(pathname)) return result('welcome', 'Как подготовить следующий урок? Выберите задание без ответов, покажите пример на доске или создайте свой тренажёр с подсказкой.', ['teacher-materials','desk-code','web-builder'], null, teacherActions());
    var context = pathContext(pathname);
    if (context === 'peterson6') return result('welcome', 'Помогу найти тему или отдельную тренировку в курсе Петерсона 6 класса. Что хотите потренировать?', ['peterson6', 'peterson-skills'], null,
      [choice('Десятичные дроби'), choice('Действия с разными дробями', 'Петерсон 6: совместные действия с дробями'), choice('Где мои результаты?')]);
    if (context === 'atanasyan') return result('welcome', 'Помогу выбрать материал по геометрии: тему, тренажёр или занятия по учебнику. Напишите, что сейчас разбираете.', ['atanasyan', 'atanasyan-textbook'], null,
      [choice('Равенство треугольников'), choice('Построения'), choice('Геометрия ОГЭ')]);
    if (context === 'oge') return result('welcome', 'Помогу найти тренажёр ОГЭ по номеру или теме. Можно также вернуться к основам вычислений.', ['oge', 'basics'], null,
      [choice('Геометрия ОГЭ'), choice('ОГЭ: задание 6'), choice('ОГЭ: задание 19')]);
    if (context === 'ege-base' || context === 'ege-profile') return result('welcome', 'Помогу выбрать раздел подготовки к ЕГЭ или повторить нужную основу. Напишите тему и уровень экзамена.', [context, 'foundations'], null,
      [choice('ЕГЭ база'), choice('ЕГЭ профиль'), choice('Потренировать вычисления')]);
    return result('welcome', 'Напишите тему или опишите, где застряли. Класс можно добавить, если он важен.', ['trainers', 'courses'], null,
      [choice('Проценты'), choice('Дроби'), choice('Геометрия')]);
  }
  function looksPrivate(text) {
    if (/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text)) return true;
    var phone = text.match(/\+?\d[\d\s().-]{8,}\d/g) || [];
    if (phone.some(function (part) { return part.replace(/\D/g, '').length >= 10; })) return true;
    // PINs are commonly sent without a colon, e.g. “пин 1234”. Only
    // treat digits as sensitive when an explicit credential label precedes
    // them; an ordinary exercise number or numerical answer remains usable.
    return /(?:^|[^a-zа-я])(?:пин(?:[- ]?код)?|pin(?:[- ]?code)?|пароль|password|код(?: входа)?)\s*(?:[-–—]\s*|\s)(?:(?:это|равен)\s+)?\d{4,8}(?!\d)/i.test(text)
      || /(?:пин(?:[- ]?код)?|pin(?:[- ]?code)?|пароль|password|код(?: входа)?|api[-_ ]?key|ключ api|access[-_ ]?token|токен)\s*[:=]\s*\S+/i.test(text)
      || /(?:^|\s)(?:sk[-_]|Bearer\s+)[a-z0-9_-]{12,}/i.test(text)
      || /https?:\/\/\S*(?:\/learning\/|[?#]\S*(?:token|secret|invite|code|key)=)/i.test(text)
      || /(?:меня зовут|мой адрес|моя почта|моя фамилия|я живу|дата рождения|мой телефон)/.test(text);
  }
  function stateFrom(input) {
    return { difficultyCount: Number.isSafeInteger(input.difficultyCount) ? Math.max(0, Math.min(2, input.difficultyCount)) : 0,
      referralShown: input.referralShown === true };
  }
  function hasExam(text, exam) { return new RegExp('(?:^|[^а-яa-z])' + exam + '(?:$|[^а-яa-z])').test(text); }
  function taskNumbers(text) {
    var numbers = [], match;
    var pattern = /(?:задани[еяию]|упражнени[еяю]|задач[аиуые]|номер|№|(?:огэ|егэ)(?:\s+(?:база|базовый|профиль|профильный))?)\s*[-:]?\s*(\d{1,3})(?!\d)/g;
    function add(value) {
      var number = Number(value);
      if (numbers.indexOf(number) === -1) numbers.push(number);
    }
    while ((match = pattern.exec(text))) {
      // In “задачи 6 класса” the number describes the grade. Explicit
      // “номер/№” remains an exercise marker, including before a class label.
      if (/^(?:задач|упражнени|задани)/.test(match[0]) && /^\s*(?:%|процент|(?:[-–]?\s*(?:й|я|м|го|ом|ого)\s*)?класс)/.test(text.slice(pattern.lastIndex))) continue;
      add(match[1]);
      // A list or range can omit the repeated task marker: "№6, 13 и 19".
      // Only consume adjacent list items, never numbers from the task itself.
      var rest = text.slice(pattern.lastIndex), item;
      while ((item = /^\s*(?:[,;–—-]|или\s+|и\s+)\s*(?:(?:задани[еяию]|упражнени[еяю]|номер|№)\s*)?(\d{1,3})(?!\d)/.exec(rest))) {
        add(item[1]);
        rest = rest.slice(item[0].length);
      }
    }
    var ordinal = /(?:^|[^а-я])(перв|втор|трет|четверт|пят|шест|седьм|восьм|девят|десят|одиннадцат|двенадцат|тринадцат|четырнадцат|пятнадцат|шестнадцат|семнадцат|восемнадцат|девятнадцат|двадцат)(?:ое|ый|ой|ий|ье|ого|ому|ом)\s+(?:задани|упражнени|номер)/.exec(text);
    if (ordinal) add(['перв','втор','трет','четверт','пят','шест','седьм','восьм','девят','десят','одиннадцат','двенадцат','тринадцат','четырнадцат','пятнадцат','шестнадцат','семнадцат','восемнадцат','девятнадцат','двадцат'].indexOf(ordinal[1]) + 1);
    return numbers;
  }
  // Classes are recognised independently of their spelling and grammatical case.
  // Numeric task markers and numbers inside a mathematical example are excluded.
  var gradeNames = ['пят','шест','седьм','восьм','девят','десят','одиннадцат'];
  function classNumber(text) {
    var match = /(?:^|[^\d])(\d{1,2})\s*(?:[-–]?\s*(?:й|я|м|го|ом|ого)\s*)?класс/.exec(text)
      || /класс(?:а|е|у|ом)?\s*[:,-]?\s*(\d{1,2})(?!\d)/.exec(text)
      || /(?:мерзляка?|никольск(?:ий|ого))\s*[,·:-]?\s*(?:алгебр[а-я]*|математик[а-я]*|геометри[а-я]*)\s*[,·:-]?\s*(1[01]|[5-9])(?!\d|[.]\d)/.exec(text)
      || /(?:муравина?|тюрина?|нелина?|лазарева?|мордкович[ау]?|рубин[ау]?|петерс[ое]на?|дорофеева?|виленкина?|атанасяна?|мерзляка?|макарычева?|алимова?|никольск(?:ий|ого)|иченск(?:ая|ой))\s*[,·:-]?\s*(\d{1,2})(?!\d)/.exec(text);
    if (match) return Number(match[1]);
    var word = /(?:^|[^а-я])(одиннадцат|десят|девят|восьм|седьм|шест|пят)(?:ый|ой|ом|ого|ому|ым|ая|ую|ые|ых)\s+класс/.exec(text);
    if (!word) word = /(?:перешел|перешла|пойду|пошел|пошла|учусь|учится|перевели|поступил[а-я]*)\s+в\s+(одиннадцат|десят|девят|восьм|седьм|шест|пят)(?:ый|ой|ом|ого|ому|ым)(?=$|[^а-я])/.exec(text);
    if (word) return gradeNames.indexOf(word[1]) + 5;
    var pupil = /(?:^|[^а-я])(пяти|шести|семи|восьми|девяти|десяти|одиннадцати)класс/.exec(text);
    return pupil ? ['пяти','шести','семи','восьми','девяти','десяти','одиннадцати'].indexOf(pupil[1]) + 5 : null;
  }
  function assignedWork(text) {
    var lookup = /(?:^|\s)(?:что|како[ей]|каки[ех]|какую|где|покаж[иь]|назови|найти|открыть|посмотреть)(?:\s|$)/.exec(text);
    if (!lookup) return false;
    // Only the retrieval request itself can indicate private assignments; the
    // preceding context may merely say «нам задали» before asking for practice.
    var request = text.slice(lookup.index);
    return /(?:мне|нам)\s+(?:было\s+)?(?:на\s+\S+\s+)?(?:зада(?:но|ны|ли|л[аи]?)|назнач(?:ен[а-я]*|ил[аи]?))|(?:зада(?:ли|л[аи]?)|назначил[аи]?)\s+(?:лично\s+)?(?:мне|нам)(?:\s|$)/.test(request) ||
      /(?:мои|мое|свои|личные|посмотреть|увидеть|открыть|найти)\s+назначени[а-я]*|назначенн[а-я]*\s+(?:упражнен|задани|работ)/.test(request) ||
      /(?:моя|мою|мое|мои)\s+(?:домашн[а-я]*\s+(?:работ|задан)|упражнен[а-я]*\s+от\s+(?:учител|преподавател))/.test(request);
  }
  function accessIntent(text) {
    // "без входа" describes a public exercise, not a request for an account.
    if (!/мо[еия]|назначени|задали|личн/.test(text)) text = text.replace(/(?:^|\s)без\s+(?:входа(?:\s+в\s+кабинет)?|кабинета)(?=$|[^а-я])/g, ' ');
    // Match the noun's case forms, without confusing "входная диагностика"
    // with an account problem. These intents never count as learning failure.
    return assignedWork(text) || /кабинет|парол|логин|личн.{0,8}ссыл|авторизац|авторизова|войти|(?:^|[^a-zа-я])pin(?:$|[^a-zа-я])|(?:^|[^а-я])пин(?:[- ]?код)?(?:$|[^а-я])/.test(text)
      || /(?:^|[^а-я])вход(?:а|е|у|ом)?(?:$|[^а-я])/.test(text);
  }
  function explicitDifficulty(text) {
    if (accessIntent(text)) return false;
    if (/(?:не могу|не получается|не понимаю|не знаю).{0,35}(?:войти|зайти|открыть|найти|скачать|сохранить|загрузить|вход)/.test(text)) return false;
    if (/(?:сайт|ссылка|кнопка|страница|тренажер).{0,20}не работа/.test(text)) return false;
    return /(?:не понимаю|не понял|не поняла|не получается|не могу решить|не могу разобраться|ничего не понятно|ничего не понимаю|совсем запутал|снова ошибка|опять ошибка|слишком сложно|мне трудно|мне сложно|застрял|застряла|все еще трудно)/.test(text)
      || /^(?:сложно|трудно|непонятно)[.!?]*$/.test(text);
  }
  function bookingIntent(text) {
    var booking = /(?:^|[^а-я])(?:запис(?:ать(?:ся)?|ывать(?:ся)?|ывай(?:те)?)|запиши(?:те)?)(?=$|[^а-я])/.exec(text);
    if (!booking) return '';
    var destination = text.slice(booking.index + booking[0].length);
    if (!/^(?:\s+(?:меня|нас|сына|дочь|дочку|ребенка|детей|себя|его|ее|моего|мою|нашего|нашу)){0,3}\s+(?:на\s+(?:(?:индивидуальн|группов|пробн|онлайн)[а-я]*\s+)*(?:заняти[ея]|уроки?)|в\s+(?:мини[ -]?)?группу|к\s+(?:вам|наталь[а-я]*|репетитор[а-я]*|преподавател[а-я]*))(?=$|[^а-я])/.test(destination)) return '';
    return /(?:^|[^а-я])не(?:\s+(?:хочу|хотим|надо|нужно|буду|будем))?\s*$/.test(text.slice(0, booking.index)) ? 'declined' : 'requested';
  }
  function tutorDeclined(text) {
    if (/не (?:хочу|хотим|буду|будем) (?:по)?заниматься в группе/.test(text)) return true;
    if (/не (?:хочу|хотим|буду|будем) (?:по)?заниматься с (?:преподавател|учител|репетитор|вами|наталь)/.test(text)) return true;
    // «Без регистрации» near «для учителя» isn't a refusal of lessons.
    return /(?:^|[^а-я])(?:без|не хотим|не хочу|не нужен|не нужна|не надо|не предлагай(?:те)?|не нужны)\s+(?:(?:нам|мне|помощи?|услуг|личн[а-я]*|платн[а-я]*|индивидуальн[а-я]*|группов[а-я]*)\s+){0,2}(?:репетитор|преподавател|учител|заняти[йяе]|урок)/.test(text)
      || /(?:репетитор[а-я]*|преподавател[а-я]*|учител[а-я]*|заняти[а-я]*)(?:\s+(?:мне|нам|пока|больше|совсем)){0,2}\s+не\s+(?:нуж|надо|хочу|хотим|интересу|требу|предлаг)/.test(text);
  }
  function tutorRequested(text) {
    // «Мой репетитор дал задание» and «Я репетитор» do not request a sale.
    return /(?:хочу|хотим|можно|как)\s+(?:по)?заниматься в группе/.test(text)
      || /(?:хочу|хотим|можно|как)\s+(?:по)?заниматься с (?:преподавател|учител|репетитор|вами|наталь)/.test(text)
      || /мини[ -]?групп/.test(text) && /занимат|позанимат|заняти|урок|записа|узнать|покаж|наталь|стоим|цен/.test(text)
      || /(?:заняти[а-я]*|урок[а-я]*)\s+в\s+групп/.test(text) && /у вас|хочу|хотим|есть|можно|ищу|ищем|нуж/.test(text)
      || /(?:хочу|хотим|ищу|ищем|нуж[а-я]*|есть ли)\s+(?:на\s+)?(?:индивидуальн[а-я]*|пробн[а-я]*)\s+(?:заняти|урок)/.test(text)
      || /^(?:есть|можно)\s+(?:ли\s+)?пробн[а-я]*\s+урок/.test(text)
      || /группов[а-я]*\s+(?:урок|заняти)/.test(text)
      || /(?:хочу|хотим|можно|как)\s+(?:купить|приобрести|оплатить)\s+(?:урок|заняти)/.test(text)
      || /^(?:репетитор|репетитор по математике)[.!?]*$/.test(text)
      || /(?:ищу|ищем|нуж[а-я]*|посоветуй[а-я]*|порекомендуй[а-я]*|найти|найд[иу]|записа[а-я]* к|связаться с|поговорить с|написать|контакты|обратиться к)\s+(?:(?:мне|нам|нового|хорошего|личного)\s+)?репетитор/.test(text)
      || /(?:можно|хочу|хотим|как)\s+(?:у вас\s+)?(?:записаться|заниматься|позаниматься)\s+(?:у вас|к вам|с вами|к наталь|с наталь)/.test(text)
      || /(?:сколько стоит|сколько стоят|цена|стоимость)\s+(?:(?:одно|один|индивидуальн[а-я]*|группов[а-я]*|пробн[а-я]*)\s+)*(?:урок|занят|мини[ -]?групп)/.test(text)
      || /(?:связаться с вами|вам написать)\s+(?:насчет|по поводу|чтобы обсудить|обсудить)\s+(?:урок|заняти)/.test(text)
      || !(wantsPercent(text) && !/репетитор|преподавател|учител|наталь|платн|контакт|индивидуальн|групп/.test(text)) && /(?:нужен|нужна|ищу|связаться|написать|контакты|поговорить|обсудить|занятия с).{0,30}(?:преподавател|учител|наталь|заняти)/.test(text)
      || /(?:обсудить занятия|записаться на (?:занятия|урок)|стоимость (?:занятий|уроков)|сколько стоят (?:занятия|уроки)|цена (?:занятий|уроков)|контакты преподавателя)/.test(text)
      || /^(?:контакты|занятия с преподавателем|помощь преподавателя|наталья михайловна)[.!?]*$/.test(text);
  }
  function finish(value, text, state) {
    if (/(?:реши(?:те)?|вычисли(?:те)?|проверь(?:те)?|докажи(?:те)?|дай ответ|ответ на задачу|посмотри.{0,12}чертеж)/.test(text)
        && value.kind !== 'difficulty') {
      value.text = 'В этом окне доступна навигация по материалам. Для разбора шагов откройте подходящий тренажёр. ' + value.text;
    }
    if (explicitDifficulty(text)) {
      state.difficultyCount = Math.min(2, state.difficultyCount + 1);
      if (state.difficultyCount >= 2 && !state.referralShown) {
        value.text += ' Можно вернуться к более простому примеру и потренировать один шаг. Если хочется разобрать тему вместе с преподавателем, можно обсудить занятия с Натальей Михайловной.';
        value.links = value.links.slice(0, 2).concat(links(['contact']));
        value.actions = [choice('Попробовать проще', 'Базовые действия')];
        state.referralShown = true;
      }
    }
    value.difficultyCount = state.difficultyCount;
    value.referralShown = state.referralShown;
    return value;
  }
  function primeFactors(state) {
    return result('number-theory', 'В занятии Виленкина для 6 класса о разложении на простые множители откройте справку «Таблица простых чисел и признаки делимости». После неё можно перейти к НОД или НОК.', ['prime-factors', 'nod', 'nok'], state);
  }
  function decimals(text, state) {
    var ids = ['arithmetic-decimals', 'decimal-basics', 'peterson-skills'];
    if (/округл/.test(text)) ids = ['rounding', 'decimal-place'];
    else if (/разряд|десят[ыа]|сот[ыа]|тысячн|касса/.test(text)) ids = ['decimal-place', 'decimal-basics'];
    else if (/(?:перев|преврат|запис).*(?:обыкнов|десятич)/.test(text) && /обыкнов|обычн/.test(text)) {
      ids = text.indexOf('обыкнов') >= 0 && text.indexOf('обыкнов') < text.indexOf('десятич')
        ? ['fraction-to-decimal', 'decimal-to-fraction'] : ['decimal-to-fraction', 'fraction-to-decimal'];
    } else if (/делени|делить|делим|делишь|делител/.test(text)) ids = /на\s+десятичн|десятичн.{0,12}делител/.test(text)
      ? ['decimal-divisor', 'division-stepwise', 'arithmetic-decimals'] : ['decimal-divide', 'decimal-divisor', 'arithmetic-decimals'];
    else if (/умнож|произвед/.test(text)) ids = ['decimal-multiply', 'peterson-skills'];
    else if (/вычит|вычесть|отним/.test(text)) ids = ['decimal-subtract', 'decimal-basics'];
    else if (/сложени|складыв|прибав/.test(text)) ids = ['decimal-add', 'decimal-basics'];
    else if (/сравн|больше|меньше/.test(text)) ids = ['decimal-place', 'negative-basics'];
    return result('decimals', 'Для десятичных дробей можно выбрать один навык и начать с простых чисел. В вычислительной мастерской доступны отдельные действия и переход между записями дроби.', ids, state,
      [choice('Сложение', 'Сложение десятичных дробей'), choice('Умножение', 'Умножение десятичных дробей'), choice('Деление', 'Деление десятичных дробей')]);
  }

  var stopWords = /^(?:найти|найди|помоги|пожалуйста|где|как|хочу|нужно|нужен|нужна|нужны|мне|для|про|или|это|здесь|сайт|тренажер|тренажеры|потренировать|потренироваться|учить|учиться|тема|тему|темы|задание|задания|класс|курс|курсы|реши|решить|объясни|понимаю|понял|получается|непонятно|сложно)$/;
  function words(value) { return normalize(value).match(/[а-яa-z0-9]+/g) || []; }
  var searchable = catalogue.filter(function (entry) {
    // Material packs have explicit subject/edition/audience checks below.
    return !entry.id.startsWith('edition-') && entry.category !== 'Занятия' && entry.category !== 'Кабинет' && entry.category !== 'Результаты' && entry.category !== 'Материалы';
  }).map(function (entry) {
    return { entry: entry, title: normalize(entry.title), titleTerms: words(entry.title), words: words(entry.title + ' ' + entry.tags.join(' ')) };
  });
  function search(text, category) {
    var wordsToSkip = /^(?:огэ|егэ|впр|математик[аеуи]|скажи|покажи|покажите|подскажите|найдите|подскажи|дайте|давай|тренажер[а-я]*|бесплатн[а-я]*|интерактивн[а-я]*|напишите|задани[а-я]*|потренир[а-я]*|класс[а-я]*|онлайн|самы[йех]|последни[а-я]*|свеж[а-я]*|новы[а-я]*|актуальн[а-я]*|можно|сейчас|любые|поиск|сайте|есть|все|пройти|хотел|хотела|нам|него|мне|прошу|ищу|пожалуйста|практику|разобрать)$/;
    var terms = Array.from(new Set(words(text).filter(function (word) {
      return word.length >= 3 && !stopWords.test(word) && !wordsToSkip.test(word) && !/^\d+$/.test(word);
    })));
    if (!terms.length) return [];
    var grade = classNumber(text);
    return searchable.map(function (item, index) {
      var entry = item.entry;
      if (category && entry.category !== category) return null;
      if (entry.category === 'Колледж' && !/колледж|аттестаци|(?:^|\s)спо(?:$|\s)/.test(text)) return null;
      if (grade && entry.grades && !entry.grades.includes(grade)) return null;
      // Topic-specific words and exact title matches beat shared operations.
      // Keep stems long enough to distinguish e.g. производная / производство.
      var score = 0, hits = 0;
      terms.forEach(function (term) {
        var stem = term.replace(/(?:иями|ого|ему|ыми|ами|ями|ом|ам|ах|ая|ые|ий|ый|ой|их|ых|ов|ев|ие|ии|ую|ия|ию|ей|а|ы|и|е|у|я|ю|ь)$/,'');
        var exactTitle = item.titleTerms.includes(term);
        var exact = item.words.includes(term);
        var root = stem.length >= 4 && item.words.some(function (word) { return word.startsWith(stem); });
        if (exact || root) {
          hits++;
          score += exactTitle ? 12 : exact ? 8 : item.titleTerms.some(function (word) { return word.startsWith(stem); }) ? 6 : 4;
        }
      });
      if (item.title === text) score += 100;
      else if (hits < Math.max(Math.min(2, terms.length), Math.ceil(terms.length * .6))) return null;
      if (grade && entry.grades) score += 4;
      if (!category && !/огэ|егэ|впр/.test(text) && (entry.exam || /^(?:ВПР|ОГЭ|ЕГЭ)$/.test(entry.category))) score -= 4;
      return score > 0 ? { id: entry.id, score: score, index: index } : null;
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score || a.index - b.index; })
      .slice(0, 3).map(function (item) { return item.id; });
  }

  // Entry points can be more recent than the old subject hub. Order by the
  // pupil's next action first. The default sequence is deliberately reviewed,
  // not sorted by the modification time of a stylesheet or a generated file.
  function curated(kind, message, ids, state, actions) {
    var response = result(kind, message, ids, state, actions);
    response.curated = true;
    return response;
  }

  function rejectsPercent(text) {
    return /(?:^|[^а-я])(?:без процент|не (?:хочу |нужны? |нужно |надо |про |на )?(?:эти )?процент)|процент[а-я]* (?:мне )?не (?:нуж|хочу|надо)/.test(text);
  }
  function wantsPercent(text) {
    if (rejectsPercent(text)) return false;
    return /процент|проц(?:нт|ет)|прцент|порцент|процэнт|ghjwtyns|(^|[^а-яa-z])проц[.]?(?:$|\s)|%|скидк|наценк|часть и целое|целое по (?:его )?части/.test(text);
  }

  function percentDestination(text, state, grade) {
    function step(ids, message, actions) {
      return curated('percentages', message, ids, state, actions);
    }
    var intro = choice('С нуля', 'Просто проценты с нуля');
    var solo = choice('Самостоятельная', 'Проверить себя по процентам онлайн');
    var price = choice('Скидки и цены', 'Проценты и скидки');
    var types = choice('Часть и целое', 'Часть и целое в процентах');
    var words = choice('Составить пропорцию', 'Составить пропорцию по задаче на проценты');
    var sections = choice('Все разделы', 'Все разделы по процентам');
    if (!wantsPercent(text) || /мерзляк|макарычев|никольск|тюрин|муравин|алимов|атанасян|иченск|погорелов/.test(text)) return null;
    if (/петерс[ое]н|дорофеев|виленкин/.test(text) && grade && grade !== 6) return null;
    if (/вероятност/.test(text)) return null;
    if (/раствор|смес[ьи]|концентрац/.test(text)) return curated('topic', 'Начните с массы вещества в каждом растворе. Задачи на смеси есть в двух экзаменационных практикумах.', ['oge-21','ege-profile-applied'], state);
    if (/ставк|кредит|вклад|сложны[ех] процент|банковск/.test(text)) {
      return curated('topic', 'В задачах о вкладах и кредитах сначала определите, к какой сумме относится ставка за один период.', ['ege-profile-finance', 'percent-change'], state);
    }
    if (/петерс[ое]н|дорофеев|виленкин/.test(text) && (!grade || grade === 6)) {
      return step([/виленкин/.test(text) ? 'percent-vilenkin' : 'percent-peterson', 'percent-guided'], 'Начните с задач по своему учебнику. Для отработки пропорции есть отдельное занятие.', [intro, solo]);
    }
    if (/все раздел|полный курс|старый (?:раздел|каталог)|маршрут по процент/.test(text)) {
      return step(['percentages', 'percent-route', 'percent-solo'], 'В первом разделе собраны темы от смысла процента до итоговой проверки. Отдельно можно пройти пропорции или решить девять задач.', [intro, price]);
    }
    if (/скидк|цен[аеыу]|подешев|рубл.{0,15}дешев/.test(text) && !/изменени|изменил|увелич|вырос|подорож|наценк|повыс|на сколько процент/.test(text)) {
      return step(['percent-discount', 'percent-change', 'percent-guided'], 'Закрасьте скидку на квадрате из 100 клеток. Какой процент цены остался? При повторной скидке обратите внимание на то, что теперь считается за 100%.', [intro, types, solo]);
    }
    if (/наценк|подорож|увелич|уменьш|повыс|пониз|изменени|изменил|сниз|вырос|рост на|упал|на сколько процент/.test(text)) {
      return step(['percent-change', 'percent-discount'], 'Назовите исходную величину. Величину изменения сравнивайте именно с ней.', [types, solo]);
    }
    if (/самостоятельн|провери(?:ть|м) себя|без подсказ|без помощ|посложн|сложнее|сложны[ех] задач|задач[аи] сложны|проверочн|контрольн|потренироваться самому|9 задач/.test(text)
        || (rejectsPrint(text) && /работ[ауые]|задани/.test(text))) {
      return step(['percent-solo', 'percent-words', 'percent-guided'], 'Попробуйте девять задач без подсказки. Если трудно записать пропорцию, вернитесь к разбору по шагам.', [types, price, intro]);
    }
    if (/состав|запис|собра|крайни|средни[ех]|16 задач|текстов/.test(text) && /пропорц|уравнен|текстов|16 задач/.test(text)) {
      return step(['percent-words', 'percent-guided', 'percent-solo'], 'Впишите в пропорцию известные величины и неизвестное. Затем составьте уравнение и проверьте ответ.', [intro, price]);
    }
    if (/пропорц|по шаг|пошаг|по таблиц|с подсказ|с разбор|6 задач/.test(text)) {
      return step(['percent-guided', 'percent-route', 'percent-words'], 'Начните с таблицы. Решите, какая величина соответствует 100%, затем заполните пропорцию.', [solo, types, intro]);
    }
    if (/не (?:знаю|понимаю).{0,12}(?:что искать|что найти|что спрашив)|выбрать действ|что (?:ищем|спрашив)|тип[аы]? задач/.test(text)) {
      return step(['percent-pick', 'percent-compare', 'percent-guided'], 'Сначала определите, что известно. Какой величины не хватает — части, целого или процента?', [intro, solo]);
    }
    if (/целое по|найти целое|числ[оа] по|по (?:его |ее )?проценту|от какого числа|все число|исходн.{0,8}числ|найти 100\s*%/.test(text)) {
      return step(['percent-compare', 'percent-guided'], 'В первом тренажёре выберите «Найти целое». Известна часть. Сколько процентов приходится на неё?', [words, solo]);
    }
    if (/сколько (?:процент|%)|какой процент|процентн[а-я]* отношен|какую (?:долю|часть).{0,24}процент/.test(text)) {
      return step(['percent-compare', 'percent-guided'], 'В первом тренажёре откройте «Найти проценты». Решите, с каким целым сравнивается часть.', [words, solo]);
    }
    if (/(?:процент[а-я]*|%)\s*от(?=\s|\d|$)|найти часть/.test(text)) {
      return step(['percent-part', 'percent-intro', 'percent-guided'], 'Какое число принято за 100%? Начните с поиска одного процента, затем найдите нужную часть.', [types, price, solo]);
    }
    if (/част[ьи]|целое|пут[а-я]* в задач/.test(text) || grade === 5) {
      return step(['percent-compare', 'percent-pick', 'percent-intro'], 'Выберите, что требуется найти. Можно сравнить три типа вопросов на одном экране.', [words, solo, price]);
    }
    if (/с нуля|просто процент|1\s*%|шоколад|конфет|что такое|для начинающ|попроще|20 задан/.test(text)) {
      return step(['percent-intro', 'percent-compare'], 'Сначала выделите одну дольку шоколадки из ста. Затем соберите 10%, четверть и половину целой плитки.', [words, solo, sections]);
    }
    if (grade >= 7 && grade <= 11) {
      return step(['percent-change', 'catalog-trainers-oge-basics-percentages-percent-final-checkpoint', 'percent-words'],
        'Потренируйтесь находить цену после изменения на несколько процентов. Затем проверьте себя. Для повторения пропорций есть задачи за 6 класс.', [intro, price, solo]);
    }
    return step(['percent-intro', 'percent-guided', 'percent-words'], 'Начните с долек шоколадки. Если уже знаете, что такое 1%, переходите к таблице или составляйте пропорции по условию.', [solo, price, types]);
  }

  // A short follow-up is expanded only for the immediately preceding topic.
  // No message, arbitrary URL or text inferred from pupil input is stored.
  function percentFollowup(text) {
    var answer = text.replace(/^(?:а |и |теперь |мне |хочу |есть |можно |у вас |научиться |пожалуйста )+/, '').replace(/,? пожалуйста$/, '');
    if (/^(?:(?:что |куда )?дальше|задачи|задания|потренироваться|9 задач)$/.test(answer)) return 'Проверить себя по процентам онлайн';
    if (/^(?:с нуля|попроще|полегче|проще|легче|по шагам|с помощью|с подсказками|со скидками|про скидки|без подсказок|посложнее|сложнее|самостоятельн(?:о|ая|ую)(?: работ[ау])?|проверить себя|скидки и цены|часть и целое|найти часть|найти целое|найти проценты|составить пропорцию|через пропорцию|про пропорции|контрольная работа|все разделы|другие|еще|на печать|для печати|учителю|для учителя|я учитель)$/.test(answer)) {
      if (/^(?:легче|проще|полегче)$/.test(answer)) return 'Просто проценты с нуля';
      if (/^(?:еще|другие)$/.test(answer)) return 'все разделы по процентам';
      if (/^(?:на печать|для печати|учителю|для учителя|я учитель)$/.test(answer)) return 'рабочий лист по процентам для печати';
      return answer + ' про проценты онлайн';
    }
    if (/^(?:(?:для |в )?(?:5|6|7|8|9|10|11|шестой|шестом|шестого)(?:[ -]?(?:го|ом|й|м))? класс[ае]?|(?:по )?(?:виленкин[ау]?|петерс[ое]н[ау]?)|(?:для |на )?(?:огэ|егэ база|егэ профиль))$/.test(answer)) return 'проценты ' + answer;
    return '';
  }

  // A named topic should not lead to a random exam just because the
  // course contains the same words or the visitor came from an exam page.
  function studyDestination(text, state, grade) {
    function topic(ids, message) { return curated('topic', message, ids, state); }
    if (/информатик|русск.{0,6}язык|литератур|пунктуац|физик|хими|биологи|географи|иностранн/.test(text)) return null;
    var percent = percentDestination(text, state, grade);
    if (percent) return percent;
    if (/пропорц|крайни.{0,14}средни.{0,10}член/.test(text) && !/виленкин|обратн|график|петерс[ое]н/.test(text)) {
      return /состав|крайни|запис|услови/.test(text)
        ? topic(['percent-words', 'proportion-step'], 'Составьте пропорцию по условию. Проверьте, что величины в обеих дробях записаны в одном порядке.')
        : topic(['proportion-step', 'percent-route', 'percent-words'], 'Разберите равенство двух отношений. Если пропорция уже знакома, потренируйтесь составлять её по тексту задачи.');
    }
    if (/виленкин/.test(text) && (!grade || grade === 6) && /пропорц|отношени|масштаб/.test(text))
      return topic(['ratios-vilenkin'], 'Выберите задачу на отношение, прямую или обратную зависимость. В тренажёре есть режим общей доски.');
    if (/арженик|город маленьких дел/.test(text))
      return topic(/город|игр|карт/.test(text) ? ['arzhenikov-map', 'arzhenikov'] : ['arzhenikov', 'arzhenikov-map'], 'Откройте урок по нужному действию или выберите историю на карте города.');
    if (/макарычев/.test(text) && grade === 9 && /2017|практикум/.test(text)) return topic(['makarychev9-2017', 'makarychev9'], 'Откройте практикумы по пяти главам учебника или перейдите к общему курсу.');
    if (/муравин/.test(text) && (!grade || grade === 7)) return topic(['muravin'], 'Выберите один из 32 пунктов. В конце курса есть повторение.');
    if (/нелин|лазарев/.test(text) && (!grade || grade === 10 || grade === 11)) return topic(['nelin'], 'В 10 классе доступно 37 параграфов, в 11 классе — 21. Выберите класс и раздел.');
    if (/тьюринг|машин[а-я]* тюринг/.test(text)) return topic(['turing'], 'Выберите ленту и проверьте, как команда меняет клетку и положение головки.');
    if (/тюрин|статистик|гистограмм/.test(text)) return topic(['statistics','random-variable'], 'Начните с таблиц и диаграмм или исследуйте распределение случайной величины.');
    if (/колледж|(?:^|[^а-я])спо(?:$|[^а-я])/.test(text)) {
      if (/аттестац|экзамен|билет/.test(text)) return topic(['college-check'], 'Сверьте номера своей аттестационной работы с заданиями в тренажёре первого курса.');
      if (/вектор|скалярн|смешанн.{0,12}произвед/.test(text)) return topic(['college-vectors'], 'В практикуме можно выбрать координаты, длину вектора или произведения векторов.');
      if (/стереометр|сечени|многогран|цилиндр|пирамид|конус|призм/.test(text)) return topic(['college-stereo', 'sections'], 'Выберите тело в курсе стереометрии. Для построения сечений есть отдельные занятия.');
      if (/логарифм/.test(text)) return topic(['college-logs'], 'Начните с определения логарифма или перейдите к свойствам и уравнениям.');
      if (/функци|график/.test(text)) return topic(['college-functions'], 'Выберите вид функции и постройте график по шагам.');
      return curated('topic', 'Какую тему в колледже нужно повторить?', ['college-functions','college-vectors','college-stereo'], state,
        [choice('Логарифмы','Логарифмы в колледже'),choice('Аттестация','Аттестация в колледже')]);
    }
    if (!/мерзляк|атанасян|погорелов|егэ|огэ|впр|колледж|сечени|печат|пробник|вероятност|красн.{0,8}шар|ящик|урн[еыа]|мешк|билет|наугад|арифмет|цилиндрическ.{0,10}координат/.test(text) && (!grade || grade >= 10)) {
      var spatial = /стереометр|пространств|гран[ьи]|гранн|скрещива|плоскост|пирамид|призм|цилиндр|конус|тетраэдр|параллелепипед|куб(?:а|е|ом)?(?:$|\s)|сфер[аыеу]|шар(?:а|е|ом)?(?:$|\s)/.test(text);
      if (spatial) {
        var sectionId = /расстояни/.test(text) ? 'distances' :
          /двугран|угол между|углы между|угол наклона|угл[аыя] в пространстве/.test(text) ? 'angles' :
          /перпендикуляр/.test(text) ? 'perpendicular' :
          /параллельн/.test(text) ? 'parallel' :
          /координат/.test(text) ? 'coordinates' : /вектор/.test(text) ? 'vectors' :
          /объем/.test(text) ? 'volume' : /площад.{0,25}поверхност/.test(text) ? 'area' :
          /цилиндр/.test(text) ? 'cylinder' : /конус/.test(text) ? 'cone' :
          /сфер|шар/.test(text) ? 'sphere' : /пирамид/.test(text) ? 'pyramid' : /призм|параллелепипед/.test(text) ? 'prism' :
          /скрещива|чтени[ея] чертеж/.test(text) ? 'reading' : '';
        if (sectionId) return topic(['sg-' + sectionId,'space-guide'], 'Откройте задачу с чертежом. В той же теме можно выбрать пример из учебника и проверить себя.');
        if (/стереометр/.test(text)) return topic(['space-guide','stereo','sections'], 'Начните с чертежа или выберите тему. К каждой теме подобраны разборы по учебникам.');
      }
    }
    if (/кредит|дифференцированн.{0,7}платеж/.test(text))
      return topic(['catalog-trainers-credit-differential-payment-trainer','ege-profile-finance'], 'Начните с таблицы платежей. Какая часть долга остаётся после каждого платежа?');
    if (/^(?:хочу\s+)?(?:(?:начать|заниматься|учиться|математик[ау])\s+)?с нуля$/.test(text))
      return topic(['foundations','catalog-trainers-arifmetika','soviet-math'], 'Выберите первое трудное действие. В основах можно пойти от разрядов числа к счёту, дробям и процентам.');
    if (/^(?:школьная программа|темы по классу|все учебники|курсы по классам)$/.test(text))
      return topic(['courses','school','grade7'], 'Выберите класс, затем автора учебника или подходящую тему.');
    if (/^(?:бесплатные материалы|материалы сайта|все материалы)$/.test(text))
      return topic(['trainers','courses','teachers'], 'Можно открыть упражнение, найти свой учебник или взять лист для занятия.');
    if (/виета|виетта/.test(text)) return topic(['vieta','equation-quadratic'], 'Сравните сумму и произведение корней с коэффициентами приведённого квадратного уравнения.');
    if (/признак/.test(text) && /равенств/.test(text) && /треугол/.test(text)) {
      if (/перв|(?:^|\s)1(?:$|\D)/.test(text)) return topic(['catalog-geometry-course-trainers-ch2-p1-t2-overlay-sas','geometry-sas-proof'], 'Отметьте две стороны и угол между ними. Попробуйте совместить треугольники.');
      if (/втор|(?:^|\s)2(?:$|\D)/.test(text)) return topic(['catalog-geometry-course-trainers-ch2-p3-t1-overlay-asa','catalog-geometry-course-trainers-ch2-p3-t2-proof-asa'], 'Совместите равные стороны. Сравните углы при их концах.');
      if (/трет|(?:^|\s)3(?:$|\D)/.test(text)) return topic(['catalog-geometry-course-trainers-ch2-p4-t1-overlay-sss','catalog-geometry-course-trainers-ch2-p4-t2-proof-sss'], 'Найдите три пары равных сторон. Какие вершины должны совпасть?');
    }
    if (/треугол/.test(text) && /площад/.test(text) && !/равнобедр|подоб/.test(text))
      return topic(['atlas-area-triangle','atlas-area-parallelogram'], 'Выберите основание. До какой прямой нужно провести высоту из противоположной вершины?');
    if (/прямоугольн.{0,10}треугол/.test(text) && !/пифагор|подоб|синус|косинус|тангенс/.test(text))
      return topic(['atlas-right-triangle','pythagoras'], 'Найдите прямой угол и сторону, которая лежит напротив него.');
    if (/параллелограмм|трапеци/.test(text) && !/площадь поверхности|призм|пирамид/.test(text)) {
      var shape = /трапеци/.test(text) ? 'trapezoid' : 'parallelogram';
      var figure = 'atlas-' + shape, area = 'atlas-area-' + shape;
      return topic(/площад/.test(text) ? [area,figure] : [figure,area], shape === 'trapezoid'
        ? 'Найдите на чертеже параллельные стороны. Как измерить расстояние между ними?'
        : 'Выберите сторону за основание. Как провести к ней высоту?');
    }
    if (/кор(?:ень|ня|ню|нем|ни) из квадрат[аов]|√\s*\(?\s*[a-zа-я]\s*(?:²|\^2)/.test(text) && !/уравнен|неравен/.test(text))
      return topic(['catalog-school-makarychev8-topics-koren-iz-kvadrata','square-roots'], 'Проверьте на отрицательном числе, что получится после возведения в квадрат и извлечения корня.');
    if (/дискриминант/.test(text)) return topic(['discriminant', 'equations'], 'Определите коэффициенты квадратного уравнения. Как знак дискриминанта связан с числом корней?');
    if (/уравнен/.test(text) && !/систем|тригонометр|логарифм|показательн|иррациональн/.test(text)) {
      if (/квадратн/.test(text)) return topic(grade === 8 && /тренаж/.test(text) ? ['equations','equation-quadratic','discriminant'] : ['equation-quadratic','discriminant'], 'Запишите уравнение с нулём в правой части. Какие у него коэффициенты?');
      if (/дробно[ -]?рациональн|дробн.{0,4}уравнен|рациональн|одз|знаменател.{0,12}неизвестн|переменн.{0,10}знаменател/.test(text))
        return topic(['equation-rational','fraction-domain'], 'Перед умножением на общий знаменатель найдите значения, при которых он равен нулю.');
      if (/дроб/.test(text)) return topic(['equation-fractions','equation-rational'], 'Если в знаменателях только числа, начните с дробных коэффициентов. Если там есть переменная, сначала проверьте запретные значения.');
      if (/скоб/.test(text)) return topic(['equation-brackets','like-terms'], 'Рассмотрите знак перед скобками. На какие слагаемые он влияет?');
      if (/обеих част|двух сторон|обе стороны|по обе/.test(text)) return topic(['equation-both','linear-lab'], 'Выберите слагаемое с неизвестным. Как убрать его из одной части и сохранить равенство?');
      if (/сколько корн|нет корн|бесконечн.{0,12}корн/.test(text)) return topic(['equation-identity','equation-both'], 'Приведите подобные слагаемые. Осталось ли неизвестное в уравнении?');
    }
    if (/дроб/.test(text) && (/рациональн|алгебраическ/.test(text) || grade >= 8 && /сокращ/.test(text) && !/обыкновенн|десятич/.test(text)))
      return topic(['fraction-domain'], 'Сначала проверьте, когда знаменатель равен нулю. Какие общие множители можно сократить?');
    if (/одз|област.{0,12}допустим|сокра/.test(text) && /алгебраическ.{0,10}дроб|дроб.{0,24}одз|одз.{0,20}дроб|рациональн.{0,10}дроб/.test(text))
      return topic(['fraction-domain'], 'До сокращения дроби отметьте, когда исходный знаменатель равен нулю.');
    if (/виленкин|петерс[ое]н|дорофеев|мерзляк|макарычев|иченск|погорелов|алимов|никольск/.test(text)) return null;
    if (/^река$|течени[юяе]|движен.{0,20}(?:рек|лодк)|скорост.{0,18}лодк/.test(text)) return topic(['motion-river', 'motion'], 'Сравните движение по течению и против него. Почему скорость течения учитывается дважды?');
    if (/задач.{0,12}движен|движени[еяю]|скорост/.test(text) && !/график|вектор|вероятност|по прямой/.test(text)) return topic(['motion', 'motion-river'], 'Заполните таблицу скорости, времени и расстояния. Для движения по реке есть отдельная задача.');
    if (/отрицательн|минус/.test(text) && /слож|выч|прибав|отня|плюс/.test(text) && !/степен|уравн|неравн|корн|корен|дроб/.test(text)) return topic(['negative-steps', 'negative'], 'Покажите первое число на прямой, затем выберите направление движения.');
    if (/^(?:отрицательные числа|отрицательными числами|отрицательное число)$/.test(text)) return topic(['negative','negative-steps'], 'Начните с числовой прямой, затем потренируйтесь складывать и вычитать.');
    if (/километр|сантиметр|миллиметр|единиц.{0,10}(?:длин|времен)|метры? в (?:см|мм|км)|(?:км|см|мм) в м(?:ет|$)/.test(text) && !/квадрат|площад|кубич|[23]/.test(text))
      return topic(['units'], 'Выберите величину и проверьте, как меняется число при переходе к другой единице измерения.');
    if (/подобны.{0,3} слагаем|приве[сд].{0,10}подобн|приводи.{0,10}подобн/.test(text)) return topic(['like-terms','like-terms-train'], 'Соберите слагаемые с одинаковой буквенной частью, затем сравните коэффициенты.');
    if (/формул.{0,10}сокращенн.{0,10}умнож|разност.{0,6}квадрат|квадрат (?:суммы|разности)/.test(text)) return topic(['formulas','formulas-short'], 'Выберите формулу и проверьте её на примерах в обе стороны.');
    if (/(?:умнож|перемнож|произведен)[а-я]* (?:два |двух )?двучлен|раскрыть две скобки|куда пропал член с [xх]/.test(text))
      return topic(['catalog-school-makarychev7-topics-umnozhenie-dvuchlenov'], 'Проверьте равенство подстановкой. Сравните четыре произведения и найдите два слагаемых с x.');
    if (/систем.{0,14}уравнен/.test(text) && !/квадрат|логарифм|тригоно|нелинейн/.test(text)) return topic(['linear-systems'], 'Начните с системы линейных уравнений. В конце проверьте пару чисел в обоих уравнениях.');
    if (/линейн.{0,6}уравнен|вес[аы].{0,16}уравнен|уравнен.{0,18}вес[аы]/.test(text) && !/нелинейн/.test(text)) return topic(['linear-lab', 'simple-equations'], 'На модели весов попробуйте изменить обе части равенства одинаково, затем запишите решение.');
    if (/квадратн.{0,12}неравен/.test(text)) return topic(['quadratic-inequality'], 'Посмотрите, где парабола проходит выше или ниже оси абсцисс.');
    if (/линейн.{0,12}неравен|знак неравенства/.test(text)) return topic(['linear-inequality'], 'Потренируйтесь решать линейные неравенства. Когда знак меняется на противоположный?');
    if (/^(?:куда исчезнет квадрат|один квадрат или два)(?: |$)/.test(text))
      return topic(['catalog-trainers-pythagoras-lab','pythagoras'], 'Передвиньте четыре треугольника. Что произойдёт со свободной площадью?');
    if (/теорем[а-я]* пифагор/.test(text) && !/умнож|таблиц.{0,12}пифагор/.test(text))
      return topic(['pythagoras','catalog-trainers-pythagoras-lab','squares'], 'Повторите теорему, проверьте её на четырёх треугольниках и найдите длины сторон.');
    if (/таблиц.{0,12}квадрат|пифагоров.{0,12}тро|свойств.{0,15}корн|пифагор/.test(text) && !/таблиц.{0,12}пифагор|умнож/.test(text))
      return topic(/теорем/.test(text) ? ['pythagoras','squares'] : ['squares','pythagoras'], 'Можно повторить теорему Пифагора или проверить длины сторон с помощью таблицы квадратов.');
    if (/(?:квадратн|арифметическ|извле[чк]|вычисля).{0,12}кор(?:н|ен)|кор(?:н|ен).{0,12}квадратн|√/.test(text) && !/уравнен|неравен/.test(text)) return topic(['square-roots','squares'], 'Начните со смысла квадратного корня. Если нужно быстро узнавать квадраты, откройте таблицу.');
    if (/мастерск.{0,12}дроб|лент.{0,12}дроб|половин.{0,8}треть|дроб.{0,16}лент/.test(text)) return topic(['fraction-studio','ordinary-topic'], 'На полоске сравните части целого. Затем попробуйте сложить половину и треть.');
    if (/секущ|накрест лежащ|соответственн.{0,8}угл/.test(text) && !/касательн|производн|график/.test(text)) return topic(['transversal','geometry-parallel'], 'Укажите секущую, затем найдите нужную пару углов.');
    if (/сумм.{0,16}угл|угл[ыа].{0,12}треугол/.test(text) && /треугол/.test(text)) return topic(['triangle-sum'], 'Измените треугольник. Посмотрите, что происходит с суммой его углов.');
    if (/равнобедренн/.test(text)) return topic(['triangle-isosceles', 'geometry-cevians'], 'Укажите основание, боковые стороны и углы при основании.');
    if (/(?:^|[^а-я])уг(?:л[ыаое]|ол)|вертикальн.{0,6}уг|смежн.{0,6}уг/.test(text) && !/уголком|треугол|между|синус|косинус|тангенс|постро|единичн|биссектрис|наклон|поворот/.test(text) && (!grade || grade === 7))
      return topic(['geometry-angles','transversal','triangle-sum'], 'Выберите углы на чертеже. Начните со смежных и вертикальных или перейдите к углам при секущей.');
    if (/сечени/.test(text) && /провери[ть]|самопровер|тест по/.test(text) && !/пересечени|отсечени/.test(text)) return topic(['sg-sections','sections'], 'Выберите первый отрезок сечения и проверьте себя на новом чертеже.');
    if (/сечени[яейю]|секущ.{0,8}плоскост/.test(text) && !/пересечени|отсечени/.test(text)) return topic(/куб/.test(text) ? ['cube-section','sections'] : ['sections','cube-section'], 'Начните с двух точек в одной грани. Можно ли провести между этими точками отрезок сечения?');
    if (/стереометр|геометр.{0,15}(?:10|11)(?:$|[^0-9])/.test(text) || /геометр/.test(text) && grade >= 10 && grade <= 11)
      return topic(['stereo','space-guide','stereo-textbook'], 'Выберите мастерскую, задачу по теме или номер из учебника.');
    if (/геометр/.test(text) && /с чего начать|с нуля|первые шаги|с самого начала/.test(text))
      return topic(['geometry-first','first-point','geometry-grade7'], 'Начните с точек, отрезков и прямых. Для первого упражнения вход в кабинет не требуется.');
    if (grade === 7 && /геометр/.test(text) && !/подоби/.test(text))
      return topic(['geometry-grade7','geometry-first','first-point'], 'Откройте карту 7 класса или первое упражнение с точками и прямыми.');
    if (/^геометрия\s+[789]$/.test(text))
      return topic(text.endsWith('7') ? ['geometry-grade7','geometry-first'] : ['atanasyan', 'merzlyak','pogorelov'], 'Выберите курс геометрии по учебнику или напишите тему, например «сумма углов треугольника».');
    if (/производн|касательн.{0,12}график/.test(text)) return topic(['derivative-lab', 'ege-profile-derivative'], 'Подвигайте точку на графике. Сравните наклоны секущей и касательной.');
    if (/логарифм/.test(text)) return /неравен/.test(text)
      ? topic(['logs-base-18', 'ege-profile-log-inequalities'], 'Сравните основание логарифма с единицей. Как это повлияет на знак неравенства?')
      : topic(['logs'], 'Начните со степени. В какую степень нужно возвести основание, чтобы получить заданное число?');
    if (/парабол|квадратичн.{0,10}функци/.test(text))
      return topic(['quadratic-inequality','merzlyak8-algebra'], 'Посмотрите, где парабола пересекает ось абсцисс. Для работы по учебнику есть практикум 8 класса.');
    if (/график|линейн.{0,12}функци/.test(text) && !/экзамен|параметр|квадрат|парабол|тригоно|обратн|синус/.test(text))
      return topic(['graph-lab'], 'Измените коэффициенты прямой по одному. Какой из них отвечает за наклон графика?');
    if (/случайн.{0,12}величин|распределени.{0,15}вероятност/.test(text)) return topic(['random-variable','statistics'], 'Начните с исходов опыта. Что происходит с распределением, если изменить состав жетонов?');
    if (/вероятност/.test(text)) return topic(['probability-lab','statistics'], 'Проведите несколько опытов. Сравните частоту события с его вероятностью.');
    if (/^(?:привет|здравствуйте|добрый день|помогите|помоги|начать|старт|с чего начать учебу)$/.test(text))
      return curated('topic', 'С какой темы начнём? Можно написать, например, «скидка на 20%» или «углы 7 класс».', ['foundations','courses'], state, [choice('Проценты'), choice('Дроби'), choice('Геометрия')]);
    if (/разряд.{0,10}(?:числ|чисел|цифр)|разрядн.{0,12}касс/.test(text)) return topic(['decimal-place','decimal-basics'], 'Посмотрите, что означает каждая цифра в записи числа.');
    if (/^(?:математика (?:для )?)?[1-4]\s*класс[ае]?$/.test(text))
      return topic(['arithmetic-count','arzhenikov-map','multiplication-table'], 'Попробуйте одно действие. Можно взять простой пример, историю с предметами или таблицу умножения.');
    if (/^(?:(?:школьный )?курс (?:по )?)?(?:математике|алгебре|алгебра|алгебру|математика)(?:\s+(?:(?:в|для|за) )?(?:[5-9]|1[01])(?:\s*класс[ае]?)?)?$/.test(text) || /^\d{1,2}\s*класс\s+(?:алгебра|математика)$/.test(text)) {
      var level = grade || Number((text.match(/\d+/) || [])[0]);
      var byGrade = {
        5:['vilenkin5','peterson5','foundations'],6:['vilenkin6-textbook','peterson6','motion'],
        7:['grade7','makarychev7','muravin'],8:['makarychev8','merzlyak8-algebra','square-roots'],
        9:['makarychev9','merzlyak9-algebra','makarychev9-2017'],10:['nelin','alimov','nikolsky'],11:['nelin','alimov','edition-n11']
      };
      return topic(byGrade[level] || ['courses','equations','foundations'], level ? 'Откройте свой учебник или укажите тему для отдельной тренировки.' : 'Выберите класс или напишите, какую тему нужно повторить.');
    }
    if (/целы[емх] числ|целыми числами/.test(text)) return topic(['negative','negative-steps'], 'На числовой прямой сравните целые числа, затем попробуйте сложение и вычитание.');
    if (/^(?:основы|начальная школа|база по математике|математические основы)$/.test(text)) return topic(['foundations','arzhenikov-map','arithmetic-count'], 'Выберите знакомое действие. Можно начать со счёта или пройти историю с предметами.');
    if (/не понимаю математик|подтянуть математик/.test(text)) return topic(['foundations','arithmetic-route'], 'Выберите одно действие, которое вызывает трудности. Если пока не ясно, с чего начать, откройте маршрут по арифметике.');
    return null;
  }


  // Recognize descriptions of an activity, without inventing a grade or exam.
  // A specific skill has exactly one next step, independent of the page opened.
  function pupilSkill(text, oge, ege, number, state) {
    function one(kind, id, message) { return result(kind, message, [id], state); }
    if (/информатик|русск.{0,6}язык|литератур|пунктуац|физик|хими|биологи|географи|иностранн/.test(text)) return null;
    if (number !== null) {
      if (!oge && !ege && !/учебник|упражнен/.test(text)) {
        var suffix = ': задание ' + number;
        return result('clarify', 'В каком экзамене ищете это задание?', ['oge', 'ege-base', 'ege-profile'], state,
          [choice('ОГЭ', 'ОГЭ' + suffix), choice('ЕГЭ база', 'ЕГЭ база' + suffix), choice('ЕГЭ профиль', 'ЕГЭ профиль' + suffix)]);
      }
      return null;
    }
    if (/округл/.test(text)) return one('rounding', 'rounding-stepwise', 'Потренируйтесь округлять число до нужного разряда.');
    if (/таблиц/.test(text) && /вразнобой|вперемешк|смешанн/.test(text) && !/квадрат|куб|синус|косинус|логарифм/.test(text))
      return one('multiplication', 'multiplication-mixed', 'Потренируйте таблицу умножения вперемешку.');
    if (/квадратн.{0,18}(?:метр|сантиметр|миллиметр|километр)|(?:мм|см|дм|км|м)²|единиц.{0,12}площад/.test(text))
      return one('units', 'units-area', 'Сравните единицы площади на наглядной модели: квадрат со стороной в одну единицу.');
    if (/(?:числ[ео]|запис[ьи]).{0,18}\d+[,.]\d+/.test(text) && /означа|мест[ое]|разряд|позици/.test(text))
      return one('decimals', 'decimal-place', 'В кассе разрядов можно увидеть, что означает каждая цифра десятичной дроби.');
    if (/минус|отрицательн/.test(text) && /меньше|больше|сравн/.test(text) && !/неравен|корен|корн|степен/.test(text))
      return one('negative', 'negative', 'На числовой прямой сравните числа: левее находится меньшее число.');
    if (/циркул|линейк/.test(text) && /постро|практик|тренир|начал|черт/.test(text))
      return one('constructions', /биссектрис/.test(text) ? 'bisector' : 'constructions', 'Откройте построения циркулем и линейкой и начните с первого шага.');
    if (/треугол/.test(text) && /две сторон|двум сторон/.test(text) && /угол между/.test(text) && !/подоби/.test(text))
      return one('congruence', 'congruence-first', 'Две стороны и угол между ними задают первый признак равенства треугольников. Потренируйтесь находить эти элементы на чертеже.');
    if (!oge && !ege && /скобк/.test(text) && /что.{0,16}(?:считать|после)|порядок|сначала|потом|действи/.test(text) && !/уравнен|неравен/.test(text)) return one('arithmetic', 'order', 'Потренируйтесь выбирать, какое действие выполнять первым.');
    if (!oge && !ege && /дол[ьи]/.test(text) && /одинаков|разн|слож/.test(text)) return one('fractions', 'fraction-common', 'Начните с общего знаменателя, чтобы складывать доли одинакового размера.');
    if (!oge && !ege && /\d+[,.]\d+/.test(text) && /(?:в виде|перепис|запис|преврат|перев).{0,20}обыкновенн/.test(text)) return one('fractions', 'decimal-to-fraction', 'Потренируйтесь переводить десятичную дробь в обыкновенную.');
    if (!oge && !ege && /получ|перев|преврат|запис/.test(text) && /(?:из|как из).{0,24}(?:трех|двух|одной|обыкновенн|\d+\/\d+)/.test(text) && /(?:число|дробь) с запят|десятич/.test(text)) return one('fractions', 'fraction-to-decimal', 'Потренируйтесь переводить обыкновенную дробь в десятичную.');
    var fractionWords = /(?:одна|две|три|четыре|пять|шесть|семь|восемь|девять)\s+(?:втор|трет|четверт|пят|шест|седьм|восьм|девят|десят)/.test(text);
    if (!oge && !ege && (fractionWords || /дроб/.test(text)) && /плюс|слож|складыв|общ.{0,12}знаменател|разн.{0,25}(?:снизу|внизу)|(?:снизу|внизу).{0,25}разн/.test(text))
      return one('fractions', 'fraction-common', 'Начните с общего знаменателя: как складывать доли разного размера.');
    if (!oge && !ege && (fractionWords || /одинаков.{0,14}дол|дол[ьеик].{0,24}(?:част|съел)|какую часть|закрашенн.{0,15}част/.test(text)))
      return one('fractions', 'fraction-meaning', 'Посмотрите на рисунке, как часть целого записывается дробью.');
    if (!oge && !ege && /(?:перев|преврат|запис).{0,45}(?:форм.{0,12}дроб|одн.{0,12}дроб.{0,12}друг)|из одн.{0,20}дроб.{0,20}друг/.test(text) && !/обыкнов|десятич/.test(text))
      return result('clarify', 'Из какой записи в какую нужно перейти?', ['decimal-to-fraction','fraction-to-decimal'], state, [choice('Из десятичной в обыкновенную', 'Из десятичной дроби в обыкновенную'),choice('Из обыкновенной в десятичную', 'Из обыкновенной дроби в десятичную')]);
    if (!oge && !ege && /(?:семь|восемь|девять|шесть|пять|четыре|три|два|\d+)\s+(?:раз[а]?|умножить на|[×*])\s+(?:семь|восемь|девять|шесть|пять|четыре|три|два|\d+)/.test(text) && /таблиц|запомн|тренир|повтор/.test(text))
      return one('multiplication', 'multiplication-table', 'Повторите таблицу умножения на рисунке и потренируйтесь находить произведение.');
    if (oge && /покрыш|шин[аыуе]|колес/.test(text))
      return one('oge-practical', 'oge-practical', 'Задачи о шинах и маркировке входят в практические задания ОГЭ 1–5.');
    if (oge && /фраз|утвержден|высказыван|сужден/.test(text) && /верн|истин|лож|правильн/.test(text) && /фигур|геометр|угол|треугол|окруж/.test(text))
      return one('oge-task', 'oge-19', 'Потренируйтесь выбирать верные геометрические утверждения в задании 19.');
    var decimal = /запят|десятич/.test(text);
    var divide = /(?:^|[^а-я])(?:по|раз)?дел(?:ю|им|ишь|ить|ен|ител|ится|ят|и(?:м|шь|те)?(?:\s|$))/.test(text);
    var multiply = /(?:^|[^а-я])(?:пере|у|по)?множ(?:у|ить|ени|а)/.test(text);
    var skillOnly = !/многочлен|вектор|степен|корн|корен|выражени|матриц|отрезок|отрезк|на части/.test(text);
    if (decimal && !ege && skillOnly) {
      var namesDivisor = /(?:в|из|у) (?:делител[ея]|числ[аео],? на котор[а-я]+ дел(?:ю|им|ишь|ят|ить))/.test(text);
      if (divide && (namesDivisor || /на\s+(?:число|дроб[ьия])\s+с\s+запят|перен[ое]с|передви[нг]|сдви[нг]|уезжа|на\s*-?\d+[,.]\d+/.test(text)))
        return one('decimals', 'decimal-divisor', 'Здесь можно потренироваться переносить запятую при делении на десятичную дробь.');
      if (multiply) return one('decimals', 'decimal-multiply', 'Потренируйтесь ставить запятую при умножении десятичных дробей.');
      if (/запят/.test(text) && /куда|где|как\s+(?:по)?став|место|стави|постав|пута/.test(text) && !/округл|слож|склад|вычит|отним|разряд|дел|множ/.test(text))
        return result('clarify', 'В каком действии нужно поставить запятую?', ['arithmetic-decimals'], state, [
          choice('При сложении', 'Сложение десятичных дробей'), choice('При умножении', 'Умножение десятичных дробей'),
          choice('При делении', 'Деление десятичных дробей')]);
    }
    if (!decimal && skillOnly && !/дроб|дол[яиюе]|делител|нацело|кратн/.test(text)) {
      if ((divide || /частн|уголком/.test(text)) && /цифр/.test(text) && /подб|подоб|выбр|выбир|какую|какая/.test(text))
        return one('division', 'division-digit', 'Здесь можно потренироваться подбирать одну цифру частного.');
      if (divide && /столбик|уголком/.test(text))
        return one('division', 'division-stepwise', 'Открой тренажёр и попробуй первый шаг деления столбиком (уголком).');
      if (multiply && /столбик|одно.{0,15}под другим/.test(text) && /длинн|значн|два числ|тетрад/.test(text))
        return one('multiplication', 'multiplication-notebook', 'Здесь можно потренироваться умножать в столбик.');
    }
    if (!oge && !ege && !decimal) {
      if (/(?:общ|разн|одинаков).{0,14}знаменател/.test(text) ||
          /дроб/.test(text) && /(?:снизу|внизу|под черт).{0,23}(?:разн|одинаков)|разн.{0,18}(?:снизу|внизу|под черт)/.test(text))
        return one('fractions', 'fraction-common', 'Здесь можно привести дроби к общему знаменателю.');
      if (/дроб/.test(text) && /под\s+(?:дробной\s+)?черт|над\s+(?:дробной\s+)?черт|число (?:сверху|снизу)/.test(text))
        return one('fractions', 'fraction-meaning', 'Начните с рисунка: что показывают числа над и под чертой дроби.');
    }
    if (oge && !ege) {
      var image = /график|картин|лини[ияю]|прям[а-я]*|парабол|рисун/.test(text);
      if (/втор.{0,8}част/.test(text) && /доказ/.test(text) && /геометр|утвержден|треугол|окруж/.test(text)) return one('oge-task', 'oge-24', 'В задании 24 можно учиться оформлять геометрическое доказательство.');
      if (/подстав/.test(text) && /формул/.test(text)) return one('oge-task', 'oge-12', 'В задании 12 потренируйтесь подставлять данные в формулу.');
      if (/оси|прямой|прямая/.test(text) && /точк/.test(text) && /числ|между/.test(text) && !/график|функци|неравен/.test(text)) return one('oge-task', 'oge-7', 'В задании 7 можно потренироваться находить числа на координатной прямой.');
      if (image && /(?:формул|функци|уравнен|выражени)/.test(text) && (/подходит|указать|како[йяе]|какой|какая|сопостав|соотнес|подобр|подбир|соответств|соедин|сопост/.test(text) || /рисунк|картин/.test(text) && !/постро|изобраз|параметр/.test(text)))
        return one('oge-task', 'oge-11', 'Потренируйся подбирать формулу к графику в задании 11.');
      if (/график/.test(text) && /параметр|при каких|сколько.{0,12}(?:точек|пересечен)|прям.{0,20}пересеч|изобразить.{0,12}функци/.test(text))
        return one('oge-task', 'oge-22', 'Построение графика и пересечения с прямой разбираются в задании 22.');
      if (/(?:утвержден|высказыван|сужден)/.test(text) && /верн|истинн|ложн|неправильн/.test(text))
        return one('oge-task', 'oge-19', 'Выбери верное геометрическое утверждение в задании 19.');
      if (/клеточ|клетчат/.test(text) && /площад|фигур|периметр/.test(text))
        return one('oge-task', 'oge-18', 'В задании 18 можно потренироваться с фигурами на клетчатой бумаге.');
      if (/прямой|прямая|числов.{0,10}оси/.test(text) && /отмечен.{0,20}точк|точк.{0,20}отмечен|букв|между.{0,18}числ/.test(text) && !/неравен|штрихов|график/.test(text))
        return one('oge-task', 'oge-7', 'В задании 7 отмечают числа на координатной прямой.');
    }
    if (!ege && /(?:математик|счет).{0,25}с нуля|с чего (?:мне )?начать(?:[?!.]*$|\s+(?:учиться|заниматься|математику|готовиться))|(?:не знаю|подскажите|подскажи|не понимаю|помоги).{0,25}с чего (?:мне )?начать/.test(text)
        && !/дроб|делен|множ|геометр|учебник|график|(?:^|[^а-я])тем[уае]|уравнен|неравен/.test(text))
      return oge ? one('oge', 'oge', 'Открой карту подготовки и выбери один знакомый тип задания.')
        : one('foundations', 'foundations', 'Открой математические основы и выбери первое действие, которое хочется повторить.');
    return null;
  }

  function rejectsPrint(text) {
    if (/(?:^|[^а-я])(?:без печати|без принтера|не для печати|не на бумаге|вместо (?:рабочего )?листа|лист(?:ок|очек|ы)? (?:(?:мне|нам) )?не (?:надо|нуж|хочу)|не (?:хочу |нужен |надо )?(?:рабочий )?лист(?:[^а-я]|$)|без рабочего листа)/.test(text)) return true;
    return /(?:^|[^а-я])(?:не\s+(?:(?:нужен|нужна|нужны|нужно|надо|хочу|требуется)\s+)?|без\s+)(?:pdf|пдф)(?:$|[^а-яa-z])/.test(text)
      || /(?:pdf|пдф)\s+(?:(?:мне|нам)\s+)?не\s+(?:надо|нуж|хочу)/.test(text)
      || /(?:^|[^а-я])(?:не\s+(?:хочу|нуж[а-я]*|надо)|без)\s+(?:печатн[а-я]*\s+)?(?:лист|материал|распечат|печатать)/.test(text)
      || /(?:печатн[а-я]*\s+(?:лист|материал)[а-я]*|распечатывать|печатать)\s+(?:(?:мне|нам)\s+)?не\s+(?:надо|нуж|хочу)/.test(text);
  }
  // A learner preparing for class and a teacher preparing a class use
  // almost the same words. Explicit material requests take precedence.
  function preparingToStudy(text) {
    if (planningLesson(text) && /без печати|без распечат|без принтера|онлайн|потренир/.test(text) &&
        /процент|дроб|уравнен|треугол/.test(text) && !/рабоч.{0,6}лист|пдф|pdf/.test(text)) return true;
    if (/распечат|печатн|карточк|рабоч.{0,6}лист|пдф|pdf|я (?:учител|педагог|преподавател)|материал/.test(text)) return false;
    return /(?:готовлюсь|готовимся|готовиться|подготовлюсь|подготовиться|подготовка|повторить|разобраться|я ученик|я ученица|я учусь).{0,24}к (?:завтрашнему |следующему )?(?:уроку|занятию)/.test(text);
  }
  function planningLesson(text) {
    return /(?:подготовить|готовлю|готовим|подготовлю|составить|разработать|план|конспект|материал[ыа]?) (?:открыт[а-я]* |свой |мой |для |к )?(?:урок|заняти)/.test(text);
  }
  function asksForWorksheet(text) {
    // «Сколько процентов листа закрашено?» is a maths problem.
    // Only a format, a worksheet title or a request for a handout
    // identifies the sheet, never the object in the question alone.
    if (/(?:для|на) печат|на бумаге|рабоч[а-я]* лист|раздаточн[а-я]* лист/.test(text)) return true;
    if (/закрас|закраш|согну|площад|вырез|отрез|от листа|часть листа|процент[а-я]* листа/.test(text)) return false;
    return /(?:^|[^а-я])(?:дайте|дай|нужен|нужны|хочу|подбери|скачать|получить|распечатать) (?:мне )?лист(?:ок|очек|ы)?(?:[^а-я]|$)/.test(text)
      || /(?:^|[^а-я])лист(?:ок|очек|ы)? (?:по|на) (?:тему )?процент/.test(text);
  }
  // A topic and the word "teacher" do not by themselves turn a request
  // for an interactive lesson into a request for printed work.
  function interactivePercent(text) {
    if (!wantsPercent(text) || !/тренажер|интерактив/.test(text)) return false;
    if (rejectsPrint(text)) return true;
    if (asksForWorksheet(text)) return false;
    return !/(?:вместо|без|не(?: нужен| хочу| надо)?) (?:интерактивн[а-я]* )?тренажер|тренажер[а-я]* (?:мне )?не (?:нуж|надо)|печат|принтер|на бумаге|пдф|pdf|раздат|карточк|контрольн|проверочн|самостоятельн.{0,6}работ|комплект/.test(text);
  }

  function requestedMaterial(text, context) {
    if (interactivePercent(text)) return '';
    if (preparingToStudy(text)) return '';
    // A rejected format is not a request for that format, in either word order.
    if (rejectsPrint(text)) return '';
    if (text === normalize('Самостоятельная «Проценты и целое»')) return 'sheet-percent';
    if (wantsPercent(text) && !/огэ|егэ|впр|мцко/.test(text) && asksForWorksheet(text) &&
        (!classNumber(text) || classNumber(text) >= 6 && classNumber(text) <= 9)) return 'sheet-percent';
    if (wantsPercent(text) && !/рабоч[а-я]*\s+лист|напечат|распечат|печатн|на бумаге|скачать|пдф|pdf|раздат|учител|педагог|репетитор/.test(text)
        && /онлайн|тренажер|интерактив|самостоятельн|без подсказ/.test(text)) return '';
    if (wantsPercent(text) && !/огэ|егэ|впр/.test(text) && /распечат|пдф|pdf/.test(text)
        && (!classNumber(text) || classNumber(text) >= 6 && classNumber(text) <= 9)) return 'sheet-percent';
    // A print request on an OGE page may omit the exam. A named exam,
    // subject, individual task or edition must take priority over page context.
    var namedOGE = hasExam(text, 'огэ');
    var ninth = /(?:^|[^0-9])9\s*[-–]?\s*(?:й|м|го)?\s*класс|девят[а-я]*\s+класс|девятикласс/.test(text);
    var oge = namedOGE || context === 'oge';
    var otherExam = hasExam(text, 'егэ') || /(?:впр|мцко|гвэ|не\s+огэ)/.test(text);
    var otherSubject = /информатик|русск|литератур|физик|хими|биологи|географи|истори|обществознани|иностранн|английск/.test(text);
    var years = text.match(/\b(?:19|20)\d{2}\b/g) || [];
    var mock = /пробник|пробн[а-я]*\s+(?:экзамен|работ)|экзамен[а-я]*\s+целиком/.test(text);
    var print = /(?:рас)?печат|принтер|скачать|на бумаге|раздат[а-я]*|разда(?:ть|м)|pdf|пдф/.test(text);
    if (print && /вектор/.test(text) && !otherSubject && !namedOGE) return 'ege-vectors-pdf';
    var papers = /вариант/.test(text) || mock || ((namedOGE || hasExam(text, 'егэ')) && /целиком|полност[а-я]+/.test(text) && print);
    var declinesPapers = /(?:без|вместо|не\s+хочу|не\s+нуж[а-я]*)\s+(?:печатн[а-я]*\s+)?(?:вариант|пробник|печат|распечатыва)|(?:вариант[а-я]*|пробник[а-я]*)\s+не\s+нуж/.test(text);
    var individualTask = /задани[еяию]\s*(?:номер\s*)?\d|(?:огэ|егэ)\s+номер\s+\d/.test(text);
    if ((oge || (ninth && mock)) && papers && !/картин|рисунк|график|формул|функци|покрыш|колес|шины|знаменател/.test(text) && !otherExam && !otherSubject && !declinesPapers
        && !individualTask && years.every(function (year) { return year === '2027'; })) return 'oge-papers';

    if (!namedOGE && !otherExam && !otherSubject && !individualTask && !declinesPapers && !years.length
        && !ninth && !classNumber(text) && !context && (mock || (papers && print))
        && !/контрольн|самостоятельн|урок|лист/.test(text)) return 'which-exam-papers';

    // A resource can be useful to a teacher, parent or pupil. Match the desired
    // format and the actual topic, not the visitor's role on its own.
    var namedPack = /рабоч[а-я]*\s+лист|раздатк|раздаточн|самостоятельн(?:ая|ую|ые|ых)(?:$|[^а-я])|практикум/.test(text);
    var worksheets = /материал|комплект|лист|карточк|задани|пятиминут|диагностик|проверочн|контрольн|самостоятельн/.test(text) || namedPack;
    var forLesson = planningLesson(text) || /(?:веду|преподаю)\s+математик|для\s+преподавател|для\s+педагог|к\s+заняти[а-я]*\s+кружк|для\s+класса|семиклассник|коллеги|проведени[ея]\s+урок|(?:для|к|на)\s+(?:(?:завтрашн|следующ|открыт)[а-я]*\s+)?урок|для\s+(?:учител|педагог|ученик|школьник|всего класса)|(?:^|[^а-я])я\s+(?:учител|педагог|репетитор)/.test(text);
    if (!otherSubject && !namedOGE && !otherExam && /(?:раздел|каталог|материал)/.test(text) && /(?:учител|преподавател|педагог)/.test(text) && !/дроб|процент|уравнен|треугол|вычисл/.test(text)) return 'teachers';
    var declinesWorksheets = /(?:^|[^а-я])(?:без|не\s+хочу|не\s+нуж[а-я]*)\s+(?:материал|рабоч[а-я]*\s+лист|комплект|карточк)/.test(text);
    var diagnostic = /диагностик|определить|проверить|выявить/.test(text) && /счет|счит|вычисл|арифметик/.test(text);
    if (!otherSubject && !individualTask && !declinesWorksheets && !namedOGE && !otherExam
        && (/^(?:раздел\s+)?педагогам[.!?]*$/.test(text) || namedPack || diagnostic || (worksheets && (forLesson || print)) || (forLesson && /треугол|процент|уравнен|дроб/.test(text)) || (print && forLesson))) {
      var grade = classNumber(text);
      var gradeWord = /(?:пятикласс|пятым?\s+класс)/.test(text) ? 5 : /шестикласс|шест[ауо][а-я]*\s+класс/.test(text) ? 6 : /семикласс|седьм[а-я]+\s+класс/.test(text) ? 7 : /восьмикласс|восьм[а-я]+\s+класс/.test(text) ? 8 : ninth ? 9 : null;
      if (grade === null) grade = /одиннадцат[а-я]*\s*класс/.test(text) ? 11 : /десят[а-я]*\s*класс/.test(text) ? 10 : gradeWord;
      function fits(min, max) { return grade === null || (grade >= min && grade <= max); }
      if (diagnostic && fits(5, 7)) return 'sheet-diagnostics';
      if (/процент|скидк|целого по части|нахождени[ея]\s+целого/.test(text) && fits(6, 9)) return 'sheet-percent';
      if (/дроб|числител|знаменател/.test(text) && !/десятич|рациональн|алгебраич|умнож|делени|смешанн/.test(text) && fits(5, 6)) return 'sheet-fractions';
      if (/линейн[а-я]*\s+уравн|уравнен[а-я]*\s+со\s+скобками|неизвестн.{0,24}(?:слева|справа)|\d*\s*[xх]\s*[+−-]\s*\d+\s*=/.test(text) && !/квадратн|систем|нелинейн/.test(text) && fits(6, 7)) return 'sheet-linear';
      if (/равенств[а-я]*\s+(?:двух\s+)?треугольник|равн[а-я]+\s+треугольник|треугольник/.test(text) && !/подоби/.test(text) && fits(7, 7)) return 'sheet-triangles';
      return 'teachers';
    }
    return '';
  }

  // A trailing class number may follow the edition or the co-author.
  // Never infer a grade from an exercise number or an edition year.
  function upperGeometryGrade(text) {
    if (!/геометри|углубл|базов|поляков|якир|полонск/.test(text) ||
        /номер|упр[.а]|задани|задач|§|№|страниц|стр\.|алгебр|10\s*[-–]\s*11/.test(text)) return null;
    var match=text.match(/(?:^|\s)(10|11)(?=\s|$)/);
    return match ? Number(match[1]) : null;
  }
  function statsPoint(text,state) {
    if(!/тюрин(?!г)/.test(text)||/впр|кабинет|информатик|учител/.test(text))return null;
    var grade=classNumber(text),year=/(?:^|\D)((?:19|20)\d{2})(?!\d)/.exec(text);
    var book=grade>=7&&grade<=9?113:grade===10||grade===11?114:0;
    var requested=/(?:§|пункт[а-я]*|параграф[а-я]*|(?:^|\s)п\.)\s*(?:номер\s*)?(\d+)(?!\d)/.exec(text);
    var printed=/(?:^|[^а-я])(?:стр(?:аниц[а-я]*)?\.?|с\.)\s*(\d+)(?!\d)/.exec(text);
    if(year){
      var byYear=year[1]==='2011'?113:year[1]==='2014'?114:0;
      if(!byYear||book&&byYear!==book)return result('textbook','Сверьте год и класс. Доступны издания 2011 и 2014 годов.',['edition-t7','edition-t10'],state);
      book=byYear;
    }
    if(!book){
      if(!printed&&!requested)return null;
      return result('clarify','В каком пособии искать? Нумерация у двух книг разная.',['edition-t7','edition-t10'],state);
    }
    var lower=book===113,contents=lower?'edition-t7':'edition-t10';
    var list=statsPages[book],point=0;
    if(requested)point=Number(requested[1]);
    else if(printed){
      if(Number(printed[1])<=(lower?226:199))point=list.filter(function(p){return p<=Number(printed[1]);}).length;
    }else if(/упражн|задач[аиу]?\s*(?:номер\s*)?\d|номер\s*\d/.test(text))return null;
    else if(lower){
      if(/кругов[а-я]* диаграм/.test(text))point=8;
      else if(/столб[а-я]* диаграм/.test(text))point=7;
      else if(/медиан/.test(text))point=11;
      else if(/рассеиван/.test(text))point=9;
      else if(/треугольник[а-я]* паскал/.test(text))point=67;
      else if(/сочетан/.test(text))point=42;
      else if(/перестанов/.test(text))point=40;
    }else{
      if(/корреляц/.test(text))point=29;
      else if(/регресси/.test(text))point=28;
      else if(/нормальн[а-я]* распределен/.test(text))point=26;
      else if(/биномиальн/.test(text))point=18;
      else if(/сочетан/.test(text))point=16;
      else if(/перестанов/.test(text))point=15;
    }
    if(point>0&&point<=list.length){
      return result('textbook','Пункт '+point+' начинается на с. '+list[point-1]+'. Откройте модель и проверьте себя на других данных.',['stats-'+book+'-'+point,contents],state);
    }
    if(requested||printed)return result('textbook','Совпадения в этом пособии нет. Сверьте пункт и печатную страницу.',[contents],state);
    return year?result('textbook','Выберите пункт по номеру или странице.',[contents],state):null;
  }

  function schoolEdition(text,state) {
    if (!/мерзляк|никольск/.test(text) || /планиметр|стереометр|подоби|погорелов|атанасян|учител|информатик/.test(text)) return null;
    var g=classNumber(text);
    if (g===null && /мерзляк/.test(text) && upperGeometryGrade(text)) return null;
    var otherYear=/(?:^|\D)(?:19\d\d|20(?!22)\d\d)(?!\d)/.test(text);
    var exercise=/(?:задач[а-я]*|упр(?:ажн[а-я]*)?\.?|задани[а-я]*|номер)\s*(?:номер\s*)?\d/.test(text);
    if (/геометр/.test(text) && !/геометрическ[а-я]* прогресси|интеграл[а-я]* в геометр/.test(text))return null;
    function point(ids,message){return result('textbook',message,ids,state);}
    if (/никольск/.test(text)) {
      if(otherYear)return point(['edition-list'],'Вы указали другое издание. Сверьте автора и год, прежде чем искать номер пункта.');
      if (g===11) {
        if(exercise&&!/пункт|параграф|§/.test(text))return point(['edition-n11'],'Это номер упражнения. Практикум составлен по темам. Найдите пункт в оглавлении или укажите его страницу.');
        var code=/(?:^|[^0-9.])(\d{1,2}\.\d{1,2})(?!\d|\.\d)/.exec(text);
        var pg=/(?:стр(?:аниц[а-я]*)?\.?|с\.)\s*(\d+)(?!\d)/.exec(text);
        var group=/(?:§|параграф[а-я]*)\s*(\d+)(?!\d)/.exec(text);
        var sel=paragraphIndex[11],at=-1;
        if(code)at=sel.findIndex(function(r){return r[2].replace('*','')===code[1];});
        else if(group)at=sel.findIndex(function(r){return r[2].split('.')[0]===group[1];});
        else if(pg && +pg[1]<410)at=sel.filter(function(r){return r[0]<=Number(pg[1]);}).length-1;
        else if(!pg && /криволинейн[а-я]* трапец|площад[а-я]* под график/.test(text))at=sel.findIndex(function(r){return r[2]==='6.3';});
        else if(!pg && /формул[а-я]* ньютон/.test(text))at=sel.findIndex(function(r){return r[2]==='6.6';});
        else if(!pg && /первообразн/.test(text))at=sel.findIndex(function(r){return r[2]==='6.1';});
        else if(!pg && /производн/.test(text) && !/применен|экстрем|исследован|сложн|обратн|правил|втор/.test(text))at=sel.findIndex(function(r){return r[2]==='4.1';});
        if (at>=0) return point(['edition-n11p'+(at+1),'edition-n11'],'Пункт '+sel[at][2]+' начинается на с. '+sel[at][0]+'. Откройте занятие или всё оглавление.');
      }
      if (g===11) return point(['edition-n11'],'Откройте тему по номеру пункта или странице. Для базового уровня можно скрыть пункты со звёздочкой.');
      if (g===null) return point(['nikolsky','edition-n11'],'Выберите класс и найдите тему по оглавлению 2022 года.');
      return null;
    }
    if ((!g || g>=7) && !/алгебр/.test(text) && /треугольник|окружност|площад|пифагор|ромб|четырехугольник|трапец|параллелограмм|параллельн[а-я]* прям|биссектрис|вектор|(?:^| )уг(?:ол|л(?:а|у|ом|е|ы|ов|ам|ами|ах))(?: |$)/.test(text))return null;
    if (/поляков|углубленн/.test(text) && (!g || g<=9))return point(['edition-list'],'Сверьте авторов и уровень в указателе изданий.');
    if (g===null) {
      if(otherYear)return point(['edition-list'],'Укажите класс и сверьте год издания в указателе учебников.');
      if (/алгебр/.test(text))return point(['edition-mz7','edition-mz8','edition-mz9'],'Выберите класс, затем параграф алгебры по изданию 2022 года.');
      if (/процент/.test(text))return point(['edition-mz5p37','edition-mz6p21','edition-mz9p15'],'Выберите задачу по классу. В 5 классе находят часть числа, в 6 сравнивают числа, в 9 исследуют изменение цены.');
      return point(['edition-mz','merzlyak','merzlyak10'],'Выберите математику 5–6 классов, алгебру 7–9 или отдельный курс геометрии.');
    }
    if(g===11 || !paragraphIndex[g])return null;
    if (/2014/.test(text) && g===9) return point(['merzlyak9-algebra','edition-mz9'],'Для издания 2014 года есть отдельные практикумы. Для нового издания выберите курс 2022 года.');
    if (otherYear)return point(['edition-list'],'Сверьте год и уровень издания в указателе учебников.');
    var id='edition-mz'+g, coords=paragraphIndex[g];
    var requested=/(?:§|параграф[а-я]*)\s*(?:номер\s*)?(\d+)(?!\d)/.exec(text);
    var page=/(?:^|[^\p{L}])(?:стр(?:аниц[а-я]*)?\.?|с\.)\s*(\d+)(?!\d)/u.exec(text);
    var n=requested?Number(requested[1]):0;
    if (!requested && page && +page[1]<={5:264,6:290,7:226,8:202,9:251}[g]) n=coords.filter(function(pair){return pair[0]<=Number(page[1]);}).length;
    if (!requested && !page) {
      if(/процент|скидк/.test(text)) n=({5:/все число|целое|число по|исходн/.test(text)?38:37,6:21,9:15})[g];
      else if(g===5 && /треугольник/.test(text))n=14;
      else if(g===5 && /площад[а-я]* прямоугольник/.test(text))n=21;
      else if(g===5 && /средн[а-я]* арифмет/.test(text))n=36;
      else if(g===6 && /длин[а-я]* окружност|площад[а-я]* круга/.test(text))n=25;
      else if(g===6 && /окружност/.test(text))n=24;
      else if(g===6 && /пропорци[яиюей]/.test(text))n=20;
      else if(g===6 && /наименьш[а-я]* общ[а-я]* кратн|(?:^| )нок(?: |$)/.test(text))n=6;
      else if(g===6 && /наибольш[а-я]* общ[а-я]* делит|(?:^| )нод(?: |$)/.test(text))n=5;
      else if(g===7 && /многочлен/.test(text)&&!/умнож|вычит|слож|разлож|скобк/.test(text))n=8;
      else if(g===7 && /линейн[а-я]* функц/.test(text))n=23;
      else if(g===8 && /виет/.test(text))n=21;
      else if(g===8 && /квадратн[а-я]* кор/.test(text))n=12;
      else if(g===9 && /геометрическ[а-я]* прогресси/.test(text))n=/бесконеч/.test(text)?26:/сумм/.test(text)?25:24;
      else if(g===9 && /квадратн[а-я]* неравен/.test(text))n=12;
      else if(g===9 && /арифметическ[а-я]* прогресси/.test(text))n=/сумм/.test(text)?23:22;
    }
    if(n>0 && n<=coords.length) return point([id+'p'+n,id].concat(g===8?['edition-merz8']:[]),
      (page&&!requested?'Ближайшее начало темы — ':'Откройте ')+'§ '+n+' на с. '+coords[n-1][0]+'. Решите задачу по шагам и попробуйте новую самостоятельно.');
    if (requested||page) return point([id,'edition-list'],'Точного совпадения с изданием 2022 года нет. Сверьте параграф и страницу в оглавлении.');
    if (g===8 && /практикум|самопроверк/.test(text))return point(['merzlyak8-algebra',id],'Отдельные проверки относятся к §§ 7 и 9–12. По всем 24 параграфам есть задания по шагам.');
    if (g===8 && /оглавлен|указател|24 параграфа алгебры/.test(text))return point(['edition-merz8',id],'В указателе есть страницы учебника, занятия по шагам и дополнительные тренажёры.');
    var choices=[id];
    if(g===8||g===9)choices.push('merzlyak'+g+'-algebra');
    if(g>=7&&!/алгебр/.test(text))choices.push('merzlyak');
    return point(choices,'Для '+g+' класса есть практика по всем параграфам издания 2022 года. Выберите тему или введите страницу в оглавлении.');
  }

  function directDestination(text, context, state, studyGoal) {
    function one(id, message) { return byId[id] ? result('topic', message, [id], state) : null; }
    var oge = hasExam(text, 'огэ'), ege = hasExam(text, 'егэ');
    if (/школ[ауые] (?:решения )?сложных (?:математических )?задач|лаборатори[яюи] математических открытий/.test(text)) {
      return one('exam-discovery-school', 'Выберите задачу на карте. Сначала попробуйте своё построение или запишите первый ход.');
    }
    if (!oge && !ege) {
      var edition=statsPoint(text,state)||schoolEdition(text,state);
      if (edition)return edition;
    }
    if (oge && ege) return null;
    if (!oge && /вектор/.test(text) && !/баз/.test(text) && rejectsPrint(text))
      return one('ege-vectors', 'Откройте интерактивный тренажёр по векторам.');
    var numbers = taskNumbers(text), number = numbers.length === 1 ? numbers[0] : null;
    var examLevel = ege ? /профил/.test(text) && !/баз/.test(text) ? 'ege-profile' : /баз/.test(text) && !/профил/.test(text) ? 'ege-base' : ''
      : /^ege-(?:base|profile)$/.test(studyGoal || '') ? studyGoal : /^ege-(?:base|profile)$/.test(context) ? context : '';
    // A named exam keeps the course return path. A fresh topic without
    // an exam is handled below, even on an exam landing page.
    if (!oge && !ege && !numbers.length && studyDestination(text, state, classNumber(text))) return null;
    if (!/информатик/.test(text) && numbers.length <= 1) {
      if (!oge && !/2026|стереометр|пробник|полный вариант|критери|справоч|прогресс|результат|лаборатор|достижени|тренажер по стерео|атанасян|погорелов|мерзляк/.test(text)) {
        var planeLevel = examLevel || (ege && !/профил|баз/.test(text) ? context : '');
        if (planeLevel==='ege-profile' && number===1 && /планиметр|подоби|треугол|площад|геометр/.test(text))
          return curated('topic','Начните с условия №1. Если после ответа трудно обосновать ход, разберите задачу с двумя треугольниками.', ['ege-profile-planimetry-start','plane-proof'],state);
        if (planeLevel==='ege-profile' &&
            (number===17 || (number===null && /планиметр|подоби|подобн.+треугол/.test(text) && /доказ|втор[а-я]* част/.test(text))))
          return curated('topic','В №17 профильного ЕГЭ сначала обоснуйте геометрический факт, затем переходите к расчёту. Для разминки есть задача на подобие.', ['plane-profile-proof','plane-proof'],state);
        if (planeLevel==='ege-profile' && number===null && /планиметр/.test(text))
          return curated('topic','Выберите короткую задачу №1 или развёрнутое решение №17. В обоих случаях начните с данных чертежа.', ['ege-profile-planimetry-start','plane-profile-proof','plane-proof'],state);
        var angleRatio = /синус|косинус|катет.*гипотенуз|гипотенуз.*катет/.test(text);
        var shapeQuery = /планиметр|по клетк|клетчат|трапец|масштаб|треугол|параллелограмм|четырехугол/.test(text);
        var ratioQuery = angleRatio && (/угл|катет|гипотенуз/.test(text) || /^(?:(?:егэ|базовый|база) )*(?:ко)?синус$/.test(text));
        if (planeLevel==='ege-base' && ([9,10,12].includes(number) || number===null && (shapeQuery || ratioQuery))) {
          var baseTopics = number===9 ? ['plane-grid'] : number===10 ? ['plane-practical']
            : angleRatio ? ['plane-ratio','plane-triangle']
            : number===12 ? (/трапец|четырехугол|параллелограмм/.test(text) ? ['plane-quad','plane-triangle'] : ['plane-triangle','plane-quad'])
            : /масштаб/.test(text) ? ['plane-practical','plane-grid']
            : /трапец|четырехугол|параллелограмм/.test(text) ? ['plane-quad','plane-triangle']
            : /треугол/.test(text) && !/клет/.test(text) ? ['plane-triangle','plane-quad']
            : ['plane-grid','plane-practical','plane-triangle'];
          return curated('topic','В базовом ЕГЭ на плоскости встречаются задачи по клеткам, на масштаб и на свойства фигур. Откройте нужное условие.',baseTopics,state);
        }
      }
      if (oge && (number === null || number === 4 || number === 21) && (wantsPercent(text) || /пропорц/.test(text))) {
        return curated('topic', 'В разделе ОГЭ можно повторить смысл 1% и вернуться к заданию. Для таблиц и задач на смеси есть отдельные тренажёры.',
          number === 21 || /смес|раствор/.test(text) ? ['oge-21','percent-oge-course','percent-guided'] : ['percent-oge-course','percent-oge','percent-intro'], state);
      }
      if (ege && examLevel === 'ege-base') {
        if (number === 15 || (number === null && (wantsPercent(text) || /пропорц/.test(text))))
          return curated('topic', 'Откройте задание 15 базового ЕГЭ. Если нужно повторить смысл процента, в задании есть переход к разминке.', ['percent-base-15','ege-base-percent','percent-intro'], state);
        if (number === 16 || number === null && /логарифм|степен/.test(text) && !/неравен/.test(text))
          return curated('topic', 'Для задания 16 выберите правило для степени или логарифма и проверьте его на примере.', ['logs','ege-base-path'], state);
        if ((number === 18 || number === null) && /степен|логарифм|показательн/.test(text))
          return curated('topic', 'Потренируйтесь выбирать знак в показательных и логарифмических неравенствах задания 18.', ['logs-base-18','logs'], state);
      }
      if (ege && examLevel === 'ege-profile') {
        if (number === 14 || number === null && /стереометр/.test(text))
          return curated('topic', 'В задании 14 выберите метод решения. Для работы с чертежом можно отдельно потренировать построение сечения.', ['space-14','sections','ege-profile-stereo-start'], state);
        if (number === 18) return curated('topic', 'Откройте тему параметров или начните с модели на графике.', ['ege-profile-parameters','parameters-18'], state);
        if (number === 19) return curated('topic', 'Откройте практикум по свойствам чисел. Попробуйте построить собственный пример.', ['numbers-19'], state);
        if (number === null && wantsPercent(text))
          return curated('topic', 'Для смесей выберите текстовые задачи. Вклады и кредиты разбираются в финансовой математике.',
            /ставк|кредит|вклад|финанс/.test(text) ? ['ege-profile-finance','ege-profile-applied','percent-guided'] : ['ege-profile-applied','ege-profile-finance','percent-guided'], state);
      }
      if (ege && !examLevel && number === null && wantsPercent(text))
        return curated('clarify', 'Нужны проценты для базового или профильного ЕГЭ?', ['percent-base-15','ege-profile-applied','ege-profile-finance'], state,
          [choice('ЕГЭ база','ЕГЭ база проценты'),choice('ЕГЭ профиль','ЕГЭ профиль проценты')]);
    }
    if ((oge || !ege && context === 'oge') && number === null) {
      var practical = /покрыш|шин[аыуе]|колес|маркировк/.test(text) ? 'oge-tires'
        : /квартир|план.{0,12}комнат/.test(text) ? 'oge-apartments'
        : /печ(?:ь|и|к)|бан[яию]|саун/.test(text) ? 'oge-stoves'
        : /участ[окк]|план.{0,12}дач/.test(text) ? 'oge-land-plots'
        : /тариф|гигабайт|абонент/.test(text) ? 'oge-tariffs'
        : /формат.{0,12}(?:а[0-6]|a[0-6])|лист.{0,12}бумаг/.test(text) ? 'oge-paper-sheets'
        : /дорог|деревн|шоссе|тропин/.test(text) ? /без клет|схем|деревн/.test(text) ? 'oge-roads-schema' : /клет/.test(text) ? 'oge-roads-grid' : '' : '';
      if (practical && byId[practical]) return one(practical, 'Откройте практическую задачу ОГЭ 1–5 по этой теме.');
    }
    if (examLevel === 'ege-base' && !oge) {
      if (/справоч|булавк|справочн.{0,12}лист|закреп.{0,12}лист|вспомн.{0,12}формул/.test(text)) return one('ege-base-reference', 'В справочных листах найдите нужное правило или формулу и закрепите лист булавкой.');
      if (/прогресс|результат|что пройден|продвига|достижен/.test(text)) return one('ege-base-progress', 'Откройте свой прогресс в курсе базового ЕГЭ. Навигатор не читает ваши результаты.');
      if (/геометр|лаборатор|модел|чертеж|планиметр|стереометр/.test(text)) return one('ege-base-labs', 'В геометрических лабораториях базового ЕГЭ можно рассмотреть модель и потренировать нужный шаг.');
      if (/диагностик|провер.{0,12}(?:уровень|знани)|с чего.{0,12}начать/.test(text)) return one('ege-base-diagnostic', 'Начните с диагностики базового ЕГЭ, чтобы выбрать нужные темы.');
      if (/с нуля|основ|пробел|повтор.{0,12}(?:счет|вычисл)/.test(text)) return one('ege-base-foundation', 'Повторите нужную основу и затем вернитесь к заданиям базового ЕГЭ.');
      if (/процент|пропорц|скидк/.test(text)) return one('ege-base-percent', 'Здесь собраны проценты, пропорции и задачи на часть и целое для базового ЕГЭ.');
      if (/совместн.{0,12}работ|землекоп|производительност/.test(text)) return one('ege-base-work-rate', 'Откройте задачи на совместную работу и производительность.');
      if (number !== null) return one(number >= 19 && number <= 21 ? 'ege-base-reasoning' : 'ege-base-path', 'Выберите нужный номер в маршруте базового ЕГЭ.');
      if (/карта|маршрут|план подгот|все тем/.test(text)) return one('ege-base-map', 'В карте базового ЕГЭ выберите одну тему и начните с первого шага.');
    }
    if (examLevel === 'ege-profile' && !oge) {
      if (number === 15 && !/кредит|финанс|геометр/.test(text)) return one('ege-profile-inequalities-2027', 'По ФИПИ 2027 задание 15 — неравенства второй части.');
      if (number === 16 && !/неравен|геометр/.test(text)) return one('ege-profile-finance', 'По ФИПИ 2027 задание 16 — финансовая задача. Здесь доступны основы, модели и учебные задачи.');
      if (/пробник|пробн[а-яё]*\s+экзамен|полный вариант|экзамен.{0,12}целиком/.test(text) && byId['ege-profile-full-exam']) {
        if (/2026/.test(text)) return one('ege-profile-full-exam', 'Этот пробный экзамен использует формат 2026.');
        return one('ege-profile-full-exam-2027', 'Пробник ЕГЭ-2027: 19 заданий, таймер и проверка по первичным баллам.');
      }
      var topic = /работ.{0,10}над ошиб|журнал.{0,10}ошиб|разобрат.{0,12}ошиб/.test(text) ? 'ege-profile-review'
        : /критери|эксперт|провер.{0,12}(?:развернут|решени)/.test(text) ? 'ege-profile-expert'
        : /производн|касательн.{0,12}график|монотонност/.test(text) ? 'ege-profile-derivative'
        : /кредит|вклад|финанс|платеж|экономическ/.test(text) ? 'ege-profile-finance'
        : /параметр/.test(text) ? 'ege-profile-parameters'
        : /логарифм/.test(text) && /неравен/.test(text) ? 'ege-profile-log-inequalities'
        : /метод.{0,8}интервал/.test(text) ? 'ege-profile-intervals'
        : /неравен/.test(text) ? 'ege-profile-inequalities'
        : /тригоном|синус|косинус|тангенс|единичн.{0,12}окружност/.test(text) ? /уравнен|отбор.{0,8}корн/.test(text) ? 'ege-profile-trigonometry' : 'ege-profile-trigonometry-course'
        : /вероятност|монет|кубик|бернулли/.test(text) ? 'ege-profile-probability'
        : /вектор/.test(text) ? 'ege-profile-vectors-start'
        : /стереометр/.test(text) ? 'ege-profile-stereo-start'
        : /планиметр/.test(text) ? 'ege-profile-planimetry-start'
        : /максимум|минимум|экстремум|наибольш.{0,10}значени|график/.test(text) ? 'ege-profile-functions'
        : /текстов.{0,8}задач|движени|смес|работа/.test(text) ? 'ege-profile-applied'
        : /карта|маршрут|начать|с нуля/.test(text) ? 'ege-profile-start' : '';
      if (topic && byId[topic]) return one(topic, 'Откройте нужную тему профильного ЕГЭ и начните с первого шага.');
    }
    return null;
  }

  function vprRequested(text) {
    var positive = text.replace(/(?:^|[^а-я])(?:(?:не\s+(?:(?:к|для)\s+)?|без\s+|не\s+(?:хочу|хотим|нужен|нужна|нужно|нужны|готовлюсь|готовимся)\s+(?:готовиться\s+)?(?:(?:к|для)\s+)?)впр|впр\s+(?:мне\s+)?(?:пока\s+)?не\s+(?:нуж[а-я]*|интересу[а-я]*|сдаю))/g, ' ');
    return /(?:^|[^а-я])впр(?:$|[^а-я])|всероссийск[а-я]*\s+проверочн[а-я]*\s+работ/.test(positive);
  }
  function vprGrade(text) {
    var grade = classNumber(text);
    var shorthand = /(?:^|[^а-я])впр\s*(?:по математике\s*)?[:,·-]?\s*(5|6|7|8|10)(?!\d)/.exec(text);
    return grade === null && shorthand ? Number(shorthand[1]) : grade;
  }
  function vprDestination(text, state) {
    var grade = vprGrade(text);
    var single = {5:'vpr-g5',6:'vpr-g6',10:'vpr-g10'};
    if (Object.hasOwn(single, grade)) return result('vpr', 'Откройте курс подготовки к ВПР: короткая теория, примеры, проверка шагов и самостоятельная практика. Прогресс сохраняется в этом браузере.', [single[grade], 'vpr'], state);
    if (grade === 7 || grade === 8) {
      var options = grade === 7 ? ['vpr-g7','vpr-g7u'] : ['vpr-g8','vpr-g8u'];
      var withoutAdvanced = /(?:^|[^а-я])(?:не|без)\s+углубл[а-я]*/.test(text);
      var withoutBasic = /(?:^|[^а-я])(?:не|без)\s+(?:базов|обычн|стандартн)[а-я]*/.test(text);
      var positiveLevel = text.replace(/(?:^|[^а-я])(?:не|без)\s+(?:углубл|базов|обычн|стандартн)[а-я]*(?:\s+уров[а-я]*)?/g, ' ');
      var advanced = /углуб/.test(positiveLevel) || (withoutBasic && !withoutAdvanced);
      var basic = /базов|обычн|стандартн/.test(positiveLevel) || (withoutAdvanced && !withoutBasic);
      if (advanced && !basic && !withoutAdvanced) return result('vpr', 'Откройте углублённый маршрут: общие темы и дополнительные задачи на преобразования и рассуждение. Прогресс сохраняется в этом браузере.', [options[1], 'vpr'], state);
      if (basic && !advanced && !withoutBasic) return result('vpr', 'Откройте базовый маршрут: объяснения, пошаговая практика и самостоятельная проверка. Прогресс сохраняется в этом браузере.', [options[0], 'vpr'], state);
      return result('clarify', 'Для ' + grade + ' класса есть базовый и углублённый маршруты ВПР. Выберите уровень, который изучаете в школе.', options, state,
        [choice('Базовый уровень', 'ВПР ' + grade + ' класс базовый уровень'),choice('Углублённый уровень', 'ВПР ' + grade + ' класс углублённый уровень')]);
    }
    return result('vpr', grade === null ? 'В подготовке к ВПР доступны семь маршрутов для 5–8 и 10 классов. Откройте каталог и выберите класс и уровень.' : 'В этом каталоге есть курсы ВПР для 5–8 и 10 классов. Отдельного маршрута для ' + grade + ' класса здесь пока нет.', ['vpr'], state);
  }
  // A teacher preparing an activity and a family booking one may use the
  // same nouns. Only public, reviewed pages are eligible as destinations.
  function teacherDestination(text, state, context, booking, pathname) {
    text = text.replace(/[!?.,…]+/g, ' ').trim().replace(/\s+/g,' ');
    function show(message, ids, actions) { return curated('teacher-materials', message, ids, state, actions); }
    // The two public editions have the same title. A schoolbook exercise
    // number on its own must retain the textbook lookup.
    if (!booking && /^(?:где |открыть |найти |покажи |пособие )?[«"]?проверк[ау] на понимание[»"]?(?: [·—-]?\s*(?:5[–-]11 класс(?:ы|ов)?|по номерам|к экзаменам|(?:огэ|егэ)(?: и егэ)?))?$/.test(text)) {
      if (/5[–-]11/.test(text))
        return show('Выберите класс, чтобы открыть три задачи и вопросы учителя.', ['check-understanding']);
      if (/огэ|егэ|экзамен|номерам/.test(text))
        return show('Выберите номер из книги или соберите свой лист. Для урока и повтора есть отдельные ссылки.', ['check-exams']);
      return show('Семь тем по классам или подборка по номерам трёх экзаменационных книг.', ['check-understanding','check-exams']);
    }
    if (!booking && /^(?:собрать (?:свой )?лист (?:по номерам |для )?(?:огэ|егэ)(?: и егэ)?|65 (?:тем|номеров)(?: огэ и егэ)?)$/.test(text))
      return show('Откройте каталог и отметьте нужные номера. Ключи учителя соберутся в том же порядке.', ['check-exams']);
    // The name printed on a workshop link must work when pasted back
    // into the search field, even if the heading mentions a lesson number.
    if (teacherPage(pathname) && pathname.indexOf('/deepseek/')>=0 && /^(?:с чего (?:мне )?начать|как начать работу)$/.test(text))
      return show('Для первого проекта выберите свой пример или готовый образец. Если хотите попробовать один шаг, измените подсказку.', ['web-first','web-adapt','desk-code']);
    var resource = catalogue.find(function(row) {
      return /^(?:web|desk)-/.test(row.id) && normalize(row.title).replace(/[!?.,…]+/g,' ').trim().replace(/\s+/g,' ')===text;
    });
    if (resource) return show('Откройте выбранный материал мастерской.',[resource.id]);
    // A teacher can open a ready-to-use example without giving a
    // learner the teacher's notes or the answers to the worksheet.
    if (!/егэ|огэ|мцко|впр|контрольн|пдф|pdf|по учебник|распечат/.test(text)) {
      var studio = /(?:попробова|нача|освои).{0,18}(?:веб|вайб)[ -]?код|сво[яюей].{0,16}подсказк.{0,20}тренаж|поменять подсказку/.test(text);
      var teaching = /пятиминутк|мини[ -]?урок|показать (?:задание |пример )?(?:на доске|классу)|выдать (?:ученику |детям |классу )?(?:вариант|лист|задани)|дать работу классу|как (?:объяснить|помочь) (?:ученику|классу)|(?:ученик|ученица|дети).{0,20}(?:пута|перепута|пропуска|ошиб|складыва)/.test(text) &&
        !/(?:^|[^а-я])я[ —–:-]*(?:ученик|учениц|школьн|учусь|из [1-9]|в [1-9])|путаю(?: |$)|ошибаюсь|путаем|мне задал|передать файл|домашн|отчет|личн|ученику тренажер/.test(text);
      var otherSkill = /десятичн|подоби|с остатком|нацело|двузначн|делител|многозначн|смежн|кредит|вклад|сложн.{0,7}процент|процентн.{0,6}рост|систем|квадратн|тригонометр|рациональн|неравенств|буквенн|неизвестн.{0,10}знаменател/.test(text)
        || /дроб/.test(text) && /умнож|делени|делить|раздели|вычит|минус|сокра|уравнен|сравн|десятичн/.test(text);
      if ((studio || teaching) && !otherSkill) {
        var desk = /скидк|процент/.test(text) ? 'procenty' : /обыкновенн.{0,7}дроб|дроб[ияеь]|знаменател/.test(text) && !/десятичн/.test(text) ? 'drobi' :
          /делени|делить|частно[мег]|ноль в ответе/.test(text) ? 'delenie' :
          /уравнени/.test(text) && !/квадратн|систем|дробн|тригонометр/.test(text) ? 'uravneniya' :
          /равенств.{0,20}треугол|угол между сторонами|перв.{0,7}признак равенств/.test(text) ? 'treugolniki' : '';
        if (desk) return show('Здесь можно показать две задачи, обсудить типичную ошибку или выдать вариант без ответов.', ['desk-'+desk,'teacher-materials','desk-code']);
        if (studio) return show('Начните с двух готовых задач. Напишите свою подсказку и посмотрите, как она появится у ученика.', ['desk-code','web-first','web-adapt']);
        if (/^(?:пятиминутка|дать работу классу|выдать задание ученику|показать пример классу)$/.test(text))
          return show('Выберите тему и задачу урока.', ['teacher-materials','teacher-works']);
      }
    }
    var transfer = /нейросет/.test(text) && /файл|код|txt/.test(text) &&
      /отправ|прикреп|загруз|прилож|переда|текстов.{0,5}копи/.test(text);
    if (/^(?:я |мне |нам |хочу |я хочу )*(?:научиться )?(?:делать|создавать|создать) (?:свои |собственные )?(?:интерактивные )?(?:задания|упражнения)(?: для учеников| для урока)?$/.test(text))
      return show('Превратите одну задачу в тренажёр. В мастерской можно изменить подсказку и скачать пример, а в курсе собрать свой проект.', ['desk-code','web-first','web-adapt']);
    if (/готов[а-я]* тренажер[а-я]* для (?:учител|педагог|преподавател)/.test(text))
      return show('Здесь можно выбрать образец, проверить его и адаптировать под класс.', ['web-samples','teacher-materials','desk-code']);
    if ((teacherPage(pathname) || /учител|педагог|преподавател|репетитор/.test(text)) &&
        /(?:зачем|для чего).{0,18}сайт|^что (?:вы |сайт )?(?:можете |может )?предложить (?:учител|педагог|преподавател)|(?:как|что).{0,12}сайт.{0,15}(?:помо|предлага|даст|может дать)|^(?:с чего (?:мне )?начать|как начать работу)$|^(?:я )?(?:учитель|преподаватель|педагог|репетитор)(?: математики| по математике)? с чего (?:мне )?начать$|чем.{0,28}(?:помо|полез)|что (?:у вас|здесь|тут|на сайте|есть на сайте).{0,16}(?:для меня|для учител|педагог|преподавател)|^помощь (?:учителю|педагогу|преподавателю)$|^что здесь можно сделать/.test(text) &&
        !/нужен|ищу|я учени|заняти[ея] с|репетитор[ау] |веб|кодинг|дроб|процент|уравнени|задач|учебник|егэ|огэ/.test(text))
      return show('Выберите тему. Можно дать классу лист без ответов, разобрать конкретную ошибку или изменить подсказку и скачать собственный тренажёр.',teacherPage(pathname)?['teacher-materials','desk-code','webcoding']:['teachers','teacher-materials','desk-code'],teacherActions());
    var trainingFile = /файл.{0,18}тренаж|тренаж.{0,18}файл/.test(text) &&
      !/ответ|результат|домашн|решени|отчет|скрин|ссылк|парол|прогресс|учетн/.test(text);
    var author = /(?:веб|вэб|вайб)[ -]?код|web[ -]?cod|vibe[ -]?cod|deep[ -]?seek|дип[ -]?си[кг]|промп?т|запрос.{0,12}(?:нейросет|ии)|нейросет.{0,20}тренаж|html|хтмл/.test(text);
    var build = /созда|научиться делать|разработа|сконструир|запрограммир/.test(text) && /тренаж|интерактив|сво[ейю].{0,10}задани/.test(text)
      || /(?:сделать|собрать|написать) (?:свой |собственный |первый |с нуля )?(?:интерактивный |учебный )?тренажер/.test(text) && !/не (?:может|могу|получа)|задани.{0,12}в тренаж/.test(text);
    var change = /шаблон (?:для )?(?:своего )?тренажер/.test(text) || /адаптир|адаптац|передел|доработ|редактир/.test(text) && /образец|тренаж|html|хтмл|готов.{0,8}задани/.test(text)
      || /измен(?:ить|ять|ю|им|и) (?:этот |свой |готовый |скачанный )?(?:тренажер|образец|шаблон|задани)|изменить.{0,18}в тренажере/.test(text)
      || /скачать/.test(text) && /html|хтмл|образец|шаблон/.test(text);
    var conduct = /провести|я провожу|проведу|я веду |создат|созда[ейм]|для (?:моих )?ученик|организ|открыть|подготов/.test(text);
    var group = /групп.{0,15}(?:урок|занят|доск)|(?:урок|занят|доск).{0,12}групп/.test(text);
    var teacher = /учител|педагог|преподава|репетитор/.test(text) &&
      !/(?:не |мой |наш |у нас |нам )(?:учител|педагог|преподава|репетитор)|(?:учител|педагог|преподава|репетитор).{0,14}(?:зада[лн]|дал|сказал|просит|назначи|объяснил)|я ученик|я учусь/.test(text);
    var choose = [choice('С нуля','Создать свой тренажёр'), choice('По образцу','Переделать готовый тренажёр'), choice('Проверить работу','Как проверить тренажёр перед уроком')];
    if (/записа|стоимост|цен[ау] (?:урока|занятия)|расписан|ищу (?:учител|педагог|репетитор)|нужен (?:мне )?(?:учител|педагог|репетитор)|заниматься с /.test(text)) return null;
    var classSite = /github pages|google sites|гугл сайт|(?:сайт|библиотек[ау]) (?:(?:для )?класса|(?:с |из |для )?тренажер)|сайт в zip/.test(text) ||
      /(?:создать|сделать|собрать) (?:свой |бесплатный |учебный )*(?:мини[ -]?)?сайт(?: |$)/.test(text);
    var publish = /опубликова|размести|выложи/.test(text) && /тренаж|html|хтмл|сайт|свои задани/.test(text) ||
      /ссылк[ау] на (?:мой|свой) тренажер|загрузи.{0,20}тренажер на (?:свой )?сайт/.test(text);
    if (classSite || publish)
      return show('Соберите меню для класса и опубликуйте файлы на GitHub Pages. В Google Sites можно добавить кнопки со ссылками на задания.', ['web-site','web-builder']);
    var builder = /^(?:(?:где |бесплатный )?конструктор|как пользоваться конструктором|свой тренажер|html[ -]тренажер)$/.test(text) ||
      /конструктор/.test(text) && /тренаж|задани|упражнени|html|хтмл|учител/.test(text);
    if (builder || /без (?:кода|программирования|ии|нейросет)/.test(text) && (build || change || /тренажер/.test(text)) ||
        /(?:сделать|собрать|создать) (?:свой )?html[ -]тренажер/.test(text))
      return show('Введите свои задания и ответы. Проверьте тренажёр в роли ученика и скачайте HTML для класса.', ['web-builder','web-site']);
    if (/отправ|переда|пересла|поделить|выслать|разосла|(?:^| )дать /.test(text) &&
        /ученик|учениц|ученикам|ребенку|детям|классу/.test(text) && (/тренаж|html|хтмл/.test(text) || /файл/.test(text) && /ученику|ученикам|ученице|ребенку|детям|классу/.test(text)) &&
        !/результат|выполненн|домашн|отчет|решени|скрин|ссылк|парол|доск|комнат/.test(text) &&
        (author || !/(?:тренажер|задания?) (?:по|для [1-9])|процент|дроб|уравнен|делени|таблиц|геометр|алгебр|впр|огэ|егэ/.test(text)))
      return show('В уроке 10 есть инструкция для ученика. Если хотите дать ссылку на тренажёр, опубликуйте его и проверьте на телефоне.', ['web-share','web-site','web-check']);
    if ((author || transfer) && /прикреп|загруз|прилож|переда|прочита|отправ|[.]?txt|текстов.{0,5}(?:копи|файл)/.test(text) &&
        /файл|код|образец|тренаж|html|хтмл|txt/.test(text) && !/скачать html|учител|ученик|учениц|данны|результат|домашн|журнал|отчет|скрин|парол/.test(text))
      return show('К новой переписке приложите образец без личных данных. Если HTML не принимается, скачайте тот же код в TXT. Сначала уточните, что именно помощник прочитал.', ['web-source','web-adapt']);
    if ((author || trainingFile) && /сохран|откры|запуст|расширени|в браузере|не работа/.test(text) &&
        /html|хтмл|файл|тренаж|код/.test(text) && !/прогресс|ответ|решени|задан|отчет|закладк/.test(text))
      return show('В уроке 3 показано, как сохранить код с расширением .html и проверить файл без интернета.', ['web-save','web-check']);
    if (/шаблоны (?:для )?(?:своих |готовых )?тренажер/.test(text))
      return show('Выберите готовый пример и откройте урок по его адаптации. Для быстрой пробы можно изменить только одну подсказку.', ['web-samples','web-adapt','desk-code']);
    if ((teacherPage(pathname) || teacher) && /^(?:я |учитель |хочу |как |мне |научиться )*(?:писать код|программировать)(?: для (?:урока|школы|тренажеров))?$/.test(text))
      return show('В курсе веб-кодинга вы создадите HTML-тренажёр с помощью нейросети. Можно начать с двух готовых задач и собственной подсказки.', ['webcoding','desk-code','web-first']);
    if (/^(?:(?:я )?(?:учитель|преподаватель|педагог|репетитор)(?: математики| по математике)? )?(?:я |хочу |как |мне |самому |научиться |научите |меня )*(?:делать|сделать) (?:свои |классные |учебные |собственные |интересные |интерактивные )*тренажеры(?: для (?:учеников|урока|детей|класса))?$/.test(text))
      build=true;
    if (author || build || change || /50 тренажер|образцы тренажер/.test(text) || /провер.{0,12}тренажер перед|мастерск.{0,6}подсказ/.test(text)) {
      if (/методик|стать[яиюе]|почитать|что такое/.test(text))
        return show('Прочитайте, как выбрать одно затруднение ученика и превратить его в упражнение. Затем попробуйте изменить подсказку.', ['web-method','web-example','webcoding']);
      if (/провер.{0,12}тренажер перед/.test(text))
        return show('Сначала попробуйте неверный, пустой и верный ответы. Сравните подсказку с условием именно этого задания.', ['web-check','web-example']);
      if (/мастерск.{0,6}подсказ/.test(text))
        return show('Попробуйте подсказку на типичной ошибке при округлении.', ['web-example','web-first']);
      if (/промп?т|запрос.{0,12}(?:нейросет|ии)/.test(text))
        return show('Опишите, что в примере нужно изменить и что сохранить. Данные учеников в запрос не включайте.', ['web-prompt','web-samples','webcoding']);
      if (/50|подборк|библиотек|образцы/.test(text)) return show('У примеров есть описание и запрос для адаптации. Способ получения файла указан отдельно.', ['web-samples','web-adapt']);
      if (change || /по образцу|из готов/.test(text))
        return show('Начните с готового образца. Для изменения нужен скачанный файл HTML или его текст. Прикрепите его к запросу без данных учеников.', ['web-adapt','web-download','web-samples']);
      if (build || /с нуля/.test(text)) return show('Выберите один навык и типичную ошибку. В первом уроке вы составите задание для ИИ. В конструкторе можно сразу ввести свои примеры и скачать HTML.', ['web-first','web-builder','web-site']);
      return show('Можно создать тренажёр с нуля или изменить готовый. Сначала попробуйте подсказку глазами ученика прямо на сайте.', ['webcoding','web-example','web-method'], choose);
    }
    if (teacher && /егэ/.test(text) && /баз/.test(text) && !/профил|вектор|вариант/.test(text))
      return show('В курсе базового ЕГЭ есть раздел для преподавателей.', ['ege-base-teacher','teachers']);
    if (/^(?:хочу |как )?создать урок$/.test(text) || teacher && /(?:провес|веду|провож|созда).{0,15}урок/.test(text) && !group)
      return show('Для занятия с учеником откройте доску с тренажёром. Для нескольких участников есть отдельная доска.', ['board','teacher-invite','teacher-materials']);
    if (group && (conduct || /я (?:педагог|учител|преподавател)|для учителя/.test(text)))
      return show('Откройте доску для группы. Подготовьте задание до приглашения учеников.', ['teacher-invite','board']);
    if (/^группов(?:ой урок|ые занятия|ое занятие)$/.test(text))
      return show('Вы хотите провести урок или узнать о занятиях в группе?', ['teacher-invite','contact'], [choice('Провести урок','Хочу провести групповой урок'),choice('Заниматься в группе','Хочу записаться на групповые занятия')]);
    if (booking === 'requested' && !conduct) return null;
    if (/доск/.test(text) && /учител|урок|занят|цифров|интерактив|ученик/.test(text))
      return show('Выберите доску для работы с тренажёром или для группового занятия.', ['board','teacher-invite','teacher-materials']);
    if (/методик|методическ[а-я]* (?:стать|материал)/.test(text) && !/огэ|егэ|впр/.test(text))
      return show('Как спроектировать одно задание, увидеть затруднение и дать следующий шаг.', ['web-method','teacher-materials','web-example']);
    if (preparingToStudy(text)) return null;
    var papers = /контрольн|проверочн|самостоятельн.{0,6}работ|комплект|вариант.{0,6}работ/.test(text);
    if (/егэ|огэ|впр|мцко/.test(text) || rejectsPrint(text) || /онлайн|без подсказ|потренир|решать самому/.test(text)) return null;
    if (papers && /я учени|помоги|готовлюсь|подготовит[ьс]|подготовк.{0,3}к |завтра|будет контрольн/.test(text)) return null;
    if (!papers && planningLesson(text) && !/тренажер|онлайн|без печати/.test(text)) {
      var sheet = requestedMaterial(text, context);
      if (sheet && sheet.indexOf('sheet-')===0) return show('Для этой темы есть материалы к уроку. Просмотрите задания и ответы, затем выберите подходящий вариант для класса.', [sheet,'teacher-materials','teachers']);
    }
    if (interactivePercent(text)) return null;
    if (wantsPercent(text) && (teacher || papers || /карточк|к уроку|к занятию/.test(text))) {
      var grade = classNumber(text);
      if (grade && (grade<6 || grade>9)) return null;
      if (grade && grade > 6) return show('Для 6–9 классов есть самостоятельная работа с ответами.', ['sheet-percent','teacher-works']);
      if (papers && /прост.{0,15}сложн|рост/.test(text)) return show('Задачи на процентный рост собраны в комплекте для 6 класса.', ['teacher-prices','teacher-percents']);
      return show('Для короткой проверки есть рабочий лист. Для работы в классе можно выбрать вариант по учебнику.', papers ? ['teacher-percents','sheet-percent','teacher-works'] : ['sheet-percent','teacher-percents','teacher-works']);
    }
    if (teacher && /контрольн|проверочн|самостоятельн.{0,6}работ/.test(text) && !/дроб|процент|уравнен|треугол/.test(text))
      return show('Выберите класс, учебник и тему проверочной работы.', ['teacher-works','teacher-materials']);
    if (/^(?:самостоятельные|проверочные|контрольные)(?: и контрольные)?(?: работы)?(?: по (?:математике|учебникам))?$/.test(text))
      return show('Выберите класс и учебник. Откройте задание и проверьте вариант до печати.', ['teacher-works','teacher-materials']);
    if (/^(?:(?:я|для) )?(?:учител[ьяю]|учителям|педагог(?:у|а|ам)?|преподавател[ьяю]|репетитор[уа]?)(?: математики)?(?: что у вас есть| что есть| с чего начать)?$|^что есть для (?:учителя|учителей|педагогов)$|^как подготовить урок|^подготовить урок|^мастерская учителя/.test(text))
      return show('В мастерской можно подготовить урок, открыть доску или научиться создавать тренажёры.', ['teachers','teacher-materials','desk-code'],teacherActions());
    return null;
  }

  function respond(input) {
    input = input && typeof input === 'object' ? input : {};
    var state = stateFrom(input);
    if (typeof input.text !== 'string' || !input.text.trim()) {
      var greeting = welcome(input.pathname);
      greeting.difficultyCount = state.difficultyCount;
      greeting.referralShown = state.referralShown;
      return greeting;
    }
    if (input.text.length > 1000) return result('too-long', 'Напишите короче: достаточно темы, класса, автора учебника или номера задания. В это поле помещается до 1000 символов.', ['trainers'], state);
    var text = normalize(input.text);
    if (looksPrivate(text)) return result('privacy', 'Для выбора страницы достаточно темы или класса. Не вводите личные ссылки, пароли, телефоны и другие личные данные. Если нужен вход в кабинет, откройте его отдельно.', ['cabinet', 'trainers'], state);
    var context = pathContext(input.pathname);
    var material = requestedMaterial(text, context);
    var booking = bookingIntent(text);
    var declinesTutor = booking === 'declined' || tutorDeclined(text);
    if (declinesTutor) {
      // An explicit decline consumes the optional offer for this page session.
      state.referralShown = true;
      // A refusal alongside a specific learning request should still open that
      // route. Keep the ordinary fallback for a bare refusal.
      text = text.replace(/(?:нам |мне )?(?:не нужен|не нужна|не нужны|не хочу|не хотим|без)\s+(?:репетитор[а-я]*|преподавател[а-я]*|платн[а-я]*\s+заняти[а-я]*)/g, ' ').trim();
    }
    if (/(?:родител|мам[аыеу]|пап[аыеу]|мо(?:его|ей)\s+(?:ребенк|сына|дочер))/.test(text) && /успех|результат|прогресс|успеваемост|следить|наблюдат|посмотр|продвига/.test(text) && !/петерс[ое]н|дорофеев/.test(text) && context !== 'peterson6' && context !== 'atanasyan') {
      return result('parent-progress', 'О результатах ученика и доступе для родителя можно узнать у преподавателя. Если у вас уже есть данные для входа, откройте кабинет отдельно. Не вводите здесь PIN или личную ссылку.', ['cabinet', 'contact'], state);
    }
    var namedLearningTopic = /дроб|делен|делить|уголком|умнож|процент|уравнен|неравен|график|треугол|окружност|вектор|вероятност|геометр|таблиц|учебник|задани|задач|номер/.test(text) || hasExam(text, 'огэ') || hasExam(text, 'егэ') || vprRequested(text);
    var workshop = !accessIntent(text) && !vprRequested(text) && teacherDestination(text, state, context, booking, input.pathname);
    if (workshop) return workshop;
    if (!accessIntent(text) && !namedLearningTopic && !tutorRequested(text) && /(?:бесплатн|бесплатно|платн|стоимост|сколько стоит|без регистрац)/.test(text) && /(?:сайт|тренаж|самостоятельн|занимат|заняти|учит|урок|доступ)/.test(text) && !/(?:мини[ -]?групп|с преподавател|у наталь|индивидуальн|репетитор)/.test(text)) {
      return result('pricing', 'На сайте есть бесплатные тренажёры для самостоятельной работы. Условия и стоимость занятий с преподавателем указаны отдельно на странице занятий.', ['trainers', 'lessons'], state);
    }
    if (accessIntent(text)) {
      if (assignedWork(text) || (/кабинет/.test(text) && /задани|упражнен|назначен/.test(text))) {
        return result('cabinet', 'Я не вижу личных заданий ученика. Откройте свой кабинет по ссылке преподавателя. Для подбора похожего тренажёра достаточно назвать тему. Пароль и код входа оставьте в кабинете.', ['cabinet'], state);
      }
      return result('cabinet', 'Кабинет открывается отдельно. Используйте личную ссылку или данные входа, выданные преподавателем. Если ссылка не работает или код потерян, попросите преподавателя помочь со входом. В навигатор код или пароль вводить не нужно.', ['cabinet'], state);
    }
    if (vprRequested(text)) return vprDestination(text, state);
    // A complete lesson title is more precise than a broad subject or
    // a page hint. Exclude material bundles and all private destinations.
    if (!booking && text.length >= 8) {
      var titleHits = searchable.filter(function (item) {
        return (!material || item.entry.id.startsWith('catalog-')) && item.title === text && item.entry.id !== 'percentages' && (item.entry.id.startsWith('catalog-') || item.title.length >= 20);
      });
      if (titleHits.length === 1) {
        var found = titleHits[0].entry;
        return curated(found.id.startsWith('percent-') ? 'percentages' : 'topic', 'Нашёл занятие с таким названием.', [found.id], state);
      }
    }
    var direct = !material ? directDestination(text, context, state, input.studyGoal) : null;
    if (direct) return direct;
    if (/(?:^|[^а-я])прогресс(?:$|[^а-я])|продвига[а-я]*|успеваемост|достижени|мои результаты|сохран(?:ить|ение|ено|ил|ятся)|результаты.{0,20}(?:пропал|где|посмотр)|где.{0,20}результат/.test(text)) {
      if (context === 'peterson6' || /петерс[ое]н|дорофеев/.test(text)) return result('progress', 'В отдельном курсе Петерсона 6 класса работа сохраняется в текущем браузере; раздел «Мои результаты» позволяет посмотреть результаты и скачать их. Для занятий через кабинет откройте кабинет отдельно. Навигатор не читает ваши результаты.', ['peterson-progress', 'cabinet'], state);
      if (context === 'atanasyan') return result('progress', 'В отдельном курсе геометрии результаты сохраняются в текущем браузере; в курсе предусмотрен экспорт. Для занятий через кабинет откройте кабинет отдельно. Навигатор не читает ваши результаты.', ['atanasyan', 'cabinet'], state);
      return result('progress', 'Где вы занимались: в кабинете или на отдельной странице тренажёра? Сохранение устроено по-разному. Откройте кабинет под своей учётной записью либо раздел результатов самого тренажёра. В некоторых курсах работа сохраняется только в текущем браузере. Навигатор не читает ваши результаты.', ['cabinet', 'trainers'], state);
    }
    if (material === 'ege-vectors-pdf') return result('teacher-materials', 'Задачи по векторам для печати доступны отдельным PDF. Откройте файл, чтобы скачать или распечатать его.', [material], state);
    if (material === 'oge-papers') return result('oge-papers', 'Откройте авторские варианты ОГЭ по математике. Для каждого варианта задания, ответы и решения можно скачать отдельно в PDF.', [material], state);
    if (material === 'which-exam-papers') return result('clarify', 'Для какого экзамена нужен пробник? Варианты ОГЭ можно распечатать. Для ЕГЭ выберите базовый или профильный курс.', ['oge-papers', 'ege-base', 'ege-profile'], state,
      [choice('ОГЭ: варианты для печати', 'Печатные варианты ОГЭ'), choice('ЕГЭ база', 'ЕГЭ база'), choice('ЕГЭ профиль', 'ЕГЭ профиль')]);
    if (material.indexOf('sheet-') === 0) return result('teacher-materials', byId[material].title + ' (' + byId[material].tags[0] + '). В комплекте есть задания для печати и отдельные ответы для проверки.', [material, 'teachers'], state);
    if (material === 'teachers') return result('teacher-materials', 'Выберите тему для урока. На странице комплекта есть задания для учеников и отдельные ответы для проверки.', [material], state);
    if (/как.{0,16}проход|формат|почитать|посмотреть/.test(text) && /заняти[а-я]* с преподавател|заняти[а-я]* с наталь|ваш[а-я]* урок/.test(text) && booking !== 'requested') return result('lessons', 'На странице занятий можно посмотреть формат и условия работы с преподавателем.', ['lessons'], state);
    if (!declinesTutor && (booking === 'requested' || tutorRequested(text))) {
      state.referralShown = true;
      return result('tutor', 'Занятия ведёт Наталья Михайловна, автор MathExam. На странице занятий можно посмотреть формат и выбрать, как связаться. Сообщение нужно отправить самостоятельно в выбранном сервисе.', ['contact'], state);
    }
    if (/(?:не открывается|не загружается|не работает|ошибка сайта|сломал|сломана)/.test(text)) {
      return result('navigation-help', 'Попробуйте открыть нужный раздел через каталог. Если не работает именно вход в кабинет, обратитесь к преподавателю за помощью со входом. Личные ссылки и коды сюда вводить не нужно.', ['trainers', 'cabinet'], state);
    }
    if (/как ты работаешь|что ты умеешь|чем ты можешь помочь|(?:^|[^а-я])ты(?=$|[^а-я]).{0,15}(?:учишься|запоминаешь|искусственный|(?:^|[^а-я])ии(?=$|[^а-я])|модель|бот)|сохраняешь.{0,15}(?:переписку|сообщения)|автоматическ.{0,10}обуч|нейросет|языков.{0,8}модел|chatgpt|openai|qwen/.test(text)) {
      return result('about', 'Я навигатор: подбираю ссылки по теме и разделу сайта с помощью подготовленных правил. Внешняя ИИ-модель здесь не подключена; условие, рисунок и ваш ответ я не вижу и не проверяю. Обычный поиск работает в браузере. Если доступен серверный режим, его можно включить отдельно. История видна на этой странице до её закрытия. Для разбора шагов откройте подходящий тренажёр.', ['trainers', 'topics'], state);
    }
    var oge = hasExam(text, 'огэ');
    var ege = hasExam(text, 'егэ');
    var numbers = taskNumbers(text);
    // With no numbered exercise, an explicit exclusion ("не для ОГЭ")
    // must not by itself establish the pupil's goal. Keep the established
    // clarification for multiple exam names attached to numbered exercises.
    if (!numbers.length) {
      var positiveExams = text.replace(/(?:^|[^а-я])(?:не\s+(?:для\s+)?|без\s+)(?:огэ|егэ)(?=$|[^а-я])/g, ' ');
      oge = hasExam(positiveExams, 'огэ'); ege = hasExam(positiveExams, 'егэ');
    }
    var number = numbers.length === 1 ? numbers[0] : null;
    // This published range is one verified practical-course entrance.
    var practicalRange = oge && !ege && numbers.length === 2 && numbers[0] === 1 && numbers[1] === 5
      && /(?:огэ|задани[еяию]|задач[аиуые]|номер|№)\s*[-:]?\s*1\s*[-–—]\s*5(?!\d)/.test(text);
    if (practicalRange) number = 1;
    var grade = classNumber(text);
    var primeRequest = /прост.{0,12}(?:чис(?:л|ел)|множител)|разлож.{0,20}прост.{0,12}множител/.test(text) && !((oge || ege) && number !== null);
    function done(value) { return finish(value, text, state); }
    if ((oge || ege) && numbers.length > 1 && !practicalRange) {
      // Do not assign the first of several explicitly named tasks to every exam.
      var numberPrompt = 'В запросе несколько разных номеров заданий. Напишите один номер вместе с экзаменом и, для ЕГЭ по математике, уровнем. Можно также открыть карту курса.';
      if (/информатик/.test(text)) return done(result('clarify', numberPrompt, ['oge-informatics', 'informatics-graphs', 'informatics-logic'], state,
        [choice('ОГЭ по информатике'), choice('ЕГЭ по информатике')]));
      return done(result('clarify', numberPrompt, ['oge', 'ege-base', 'ege-profile'], state,
        [choice('ОГЭ'), choice('ЕГЭ база'), choice('ЕГЭ профиль')]));
    }
    if (oge && ege) {
      var examSuffix = number === null ? '' : ': задание ' + number;
      if (/информатик/.test(text)) return done(result('clarify', 'В запросе названы ОГЭ и ЕГЭ по информатике. Уточните экзамен: одинаковый номер относится к разным заданиям.', ['oge-informatics', 'informatics-graphs', 'informatics-logic'], state,
        [choice('ОГЭ по информатике', 'ОГЭ по информатике' + examSuffix), choice('ЕГЭ по информатике', 'ЕГЭ по информатике' + examSuffix)]));
      return done(result('clarify', 'В запросе названы ОГЭ и ЕГЭ. Уточните экзамен и уровень: одинаковый номер относится к разным заданиям.', ['oge', 'ege-base', 'ege-profile'], state,
        [choice('ОГЭ', 'ОГЭ' + examSuffix), choice('ЕГЭ база', 'ЕГЭ база' + examSuffix), choice('ЕГЭ профиль', 'ЕГЭ профиль' + examSuffix)]));
    }
    if (/информатик/.test(text)) {
      if (oge) return done(result('informatics', 'Для ОГЭ по информатике есть отдельный тренажёр первой части.', ['oge-informatics'], state));
      if (ege || /графы|логик|тьюринг/.test(text)) return done(result('informatics', 'Выберите тему информатики: графы, алгебру логики или машину Тьюринга.', /тьюринг/.test(text) ? ['turing'] : number === 15 || /логик/.test(text) ? ['informatics-logic', 'logic-operations'] : number === 1 || /граф/.test(text) ? ['informatics-graphs'] : ['informatics-graphs', 'informatics-logic', 'turing'], state));
      return done(result('clarify', 'Нужна подготовка к ОГЭ или ЕГЭ по информатике?', ['oge-informatics', 'informatics-graphs', 'informatics-logic'], state,
        [choice('ОГЭ по информатике'), choice('ЕГЭ по информатике')]));
    }
    // Prefer a named school edition to exam task numbers. These are
    // reviewed links only, never interpolated user input or arbitrary hashes.
    if (!oge && !ege && !/впр|стереометр|геометр|планиметр|треугол|окружност|подоби|погорелов|атанасян/.test(text)) {
      if (/макарычев/.test(text) && /2013/.test(text) && (grade===null||grade===8))
        return done(result('textbook','Откройте оглавление издания 2013 года и найдите нужный пункт или страницу.', ['edition-m8-2013','makarychev8'], state));
      if (/тюрин(?!г)/.test(text)&&grade>=7&&grade<=11)
        return done(result('textbook','Выберите пункт по номеру или печатной странице своего пособия.', [grade>=10?'edition-t10':'edition-t7','statistics'], state));
      if (/муравин/.test(text)&&numbers.length&&(grade===null||grade===7))
        return done(result('textbook','В курсе Муравина выберите один из 32 пунктов. Упражнения сгруппированы по темам.', ['muravin','edition-list'], state));
      if (/указатель изданий|учебники по авторам|мордкович|рубин[ау]?(?:$|[^а-я])|колмогоров|колягин/.test(text)&&!/алимов/.test(text))
        return done(result('textbook','Найдите автора и год издания. В указателе можно выбрать упражнения по теме класса и работы для печати.', ['edition-list','courses'], state));
      if (/виленкин/.test(text) && (grade===5||grade===6) &&
          (textbookPart(text)===2 || /(?:обе(?:их)?|обоих|дв[еу])\s+част|за весь год|годов[а-я]+ курс/.test(text)))
        return done(result('textbook','В оглавлении годового курса выберите тему из нужной части учебника.',grade===5?['edition-v5-year','vilenkin5']:['edition-v6-year','vilenkin6-topics'],state));
      if (/виленкин/.test(text) && (grade===5||grade===null) && /53\s*яблок/.test(text))
        return done(result('textbook','Откройте задачу на деление с остатком и проверьте, что означает остаток.', ['edition-v5-pack','vilenkin5'], state));
      if (/виленкин/.test(text) && (grade===6||grade===null) && /два изменени|дважды|последоват[а-я]* изменени/.test(text) && /процент|цен/.test(text))
        return done(result('textbook','Отметьте, от какой цены считать процент после первого изменения.', ['edition-v6-price','percent-vilenkin'], state));
    }
    var bookNumber = number;
    if (!numbers.length && /атанасян/.test(text)) {
      var atlasExercise = text.match(/(?:^|[^\d])(651|659|846|847|862|864)(?!\d)/g);
      if (atlasExercise?.length===1) bookNumber=Number(atlasExercise[0].replace(/\D/g,''));
    }
    if (!oge && !ege && /атанасян/.test(text) && (grade===null || grade===8) && !/стереометр/.test(text) &&
        bookNumber!==null && [651,659,846,847,862,864].includes(bookNumber)) {
      var part = bookNumber===659 && text.match(/659[\s.,:–-]*(?:(?:пункт|часть|п\.)\s*)?\(?([бв])(?=\s*(?:[).,?!]|$)|\s+(?:част|атанасян|пожалуйста))/);
      var suffix = part ? (part[1]==='б'?'-2':'-3') : '';
      return done(result('textbook','Откройте задание по Атанасяну для 8 класса. Если в нём несколько частей, их можно сменить прямо в задаче.',
        ['atana-plane-'+bookNumber+suffix,'atanasyan-textbook'],state));
    }
    // A class selects the volume. Digits inside §103 or №110 do not select grades 10–11.
    var upperPogorelov = /погорелов/.test(text) && (grade===10 || grade===11 || /стереометр/.test(text) ||
      (grade===null && /погорелов[а-я]*\s*[,·:-]?\s*(?:10|11)(?!\d)|(?:^|[^\d])10\s*[-–—]\s*11(?!\d)/.test(text)));
    if (!upperPogorelov && /погорелов/.test(text) && !ege && !oge && (grade===null || grade===9) &&
        /(?:§|пункт[ае]?|параграф[ае]?|п\.)\s*103(?!\d)/.test(text))
      return done(result('textbook','В пункте 103 Погорелова разбирается доказательство подобия.',['plane-pogorelov','pogorelov'],state));
    // Keep the exam, edition and specific number ahead of broad shape words.
    var similar = /подоби[еяюим]|подобн[а-я]*.{0,18}треугол|треугол.{0,18}подобн/.test(text) && !/подобн[а-я]* (?:задач|пример|задани|слагаем)/.test(text);
    var plane = /планиметр/.test(text);
    var areaProof = similar && /площад|доказ|трапец|отношен/.test(text);
    if (!/2026|стереометр|алгебр|(?:(?:пробн|полн)[а-я]* (?:экзамен|вариант))|пробник|критери|кабинет|видеоурок/.test(text)) {
      if (number===null && oge && (plane || similar))
        return done(result('oge-geometry','В первой части выберите фигуру, во второй — вычисление, доказательство или сложную задачу. Для подобия есть отдельная практика.',areaProof?['plane-proof','oge-24','plane-oge']:['plane-oge','oge-24','plane-proof'],state));
      if (!upperPogorelov && !ege && !oge && number===null && (grade===null || [7,8,9].includes(grade))) {
        if (similar && /мерзляк|погорелов/.test(text)) {
          var pog = /погорелов/.test(text);
          return done(result('textbook',pog?'У Погорелова доказательство подобия изучается в 9 классе.':'У Мерзляка первый признак подобия разбирается в 8 классе.',
            [pog?'plane-pogorelov':'plane-merzlyak',pog?'pogorelov':'merzlyak'],state));
        }
        if (areaProof || similar && /хорд/.test(text))
          return done(result('geometry','Запишите пары равных углов и объясните их равенство. Затем проверьте, как связаны отношения длин и площадей.',[/хорд|окруж/.test(text)?'plane-circle':'plane-proof','similarity','plane-school'],state));
        if (plane && !/мерзляк|погорелов|атанасян/.test(text))
          return done(result('geometry','Выберите учебник и нужный шаг. Для самостоятельной практики есть три задачи на разных чертежах.',['plane-school','merzlyak','pogorelov'],state));
      }
    }
    if (!oge && !ege && !numbers.length) {
      var study = studyDestination(text, state, grade);
      if (study) return done(study);
    }
    if (/иченск/.test(text)) return done(result('textbook', grade === null || grade === 7
      ? 'В подборке Иченской для 7 класса есть самостоятельные и контрольные работы. Выберите работу и вариант в самом курсе.'
      : 'Подготовленная подборка Иченской относится к 7 классу. Для другого класса выберите доступный материал в каталоге.',
      grade === null || grade === 7 ? ['ichenskaya', 'atanasyan-textbook'] : ['school', 'courses'], state));
    if (/петерс[ое]н|дорофеев/.test(text)) {
      if (grade === 7 && /петерс[ое]н/.test(text)) {
        if (/(?:19|20(?!11))\d{2}/.test(text))
          return done(result('textbook','В указателе три части издания 2011 года. Сверьте год своей книги.',['edition-list'],state));
        var part = /(?:част[ьи]|ч\.)\s*(?:3|iii|треть)/.test(text)?3:textbookPart(text);
        return done(result('textbook','Выберите часть. Сопоставление с номерами упражнений пока не подтверждено.',
          part?['edition-p7-'+part]:['edition-p7-1','edition-p7-2','edition-p7-3'],state));
      }
      if (grade === 5 || grade === null && context === 'peterson5') {
        // A named topic is not an exercise number. Never guess a printed problem or an edition.
        var topic5 = [
          [/(?:^|[^а-я])нок(?:$|[^а-я])|наименьш[а-я]* общ[а-я]* кратн/, 'nok'],
          [/(?:^|[^а-я])нод(?:$|[^а-я])|наибольш[а-я]* общ[а-я]* делител/, 'nod'],
          [/делимост[а-я]*.{0,24}(?:3|9|три|девять)/, 'delimost-na-3-i-9'],
          [/смешанн[а-я]* (?:числ|дроб)/, 'smeshannye-chisla'],
          [/сравн[а-я]* дроб/, 'sravnenie-drobey'],
          [/общ[а-я]* знаменател|(?:сложен|вычитан)[а-я]* дроб/, 'slozhenie-i-vychitanie-drobey']
        ].filter(function(row){return row[0].test(text);});
        if (!numbers.length && topic5.length === 1)
          return done(result('textbook','Тема курса Дорофеева и Петерсон · 5 класс. Откройте урок с объяснением и самостоятельной практикой. Для печатного номера сверяйте издание.', ['catalog-school-peterson5-topics-'+topic5[0][1], 'peterson5'], state));
        if (!numbers.length && topic5.length > 1)
          return done(result('clarify','Названы несколько тем. Выберите нужную, чтобы открыть урок курса Дорофеева и Петерсон.', topic5.slice(0,3).map(function(row){return 'catalog-school-peterson5-topics-'+row[1];}), state));
        return done(result('textbook', 'В курсе Дорофеева и Петерсон для 5 класса выберите тему. Точный номер упражнения и год издания сверяйте с вашей книгой; совпадение номера не гарантируется.', ['peterson5'], state));
      }
      if (grade !== null && grade !== 6) return done(result('textbook', 'Для этого запроса лучше начать с каталога школьных курсов и выбрать класс и учебник.', ['school', 'courses'], state));
      if (grade !== 6 && context !== 'peterson6') return done(result('clarify', 'По Петерсону нужен 5 или 6 класс?', ['peterson5', 'peterson6'], state,
        [choice('Петерсон 5 класс'), choice('Петерсон 6 класс')]));
      if (/десятич|запят/.test(text)) return done(decimals(text, state));
      return done(result('textbook', 'В курсе Дорофеева и Петерсона для 6 класса доступны 58 тем всех трёх частей и отдельные вычислительные тренировки. Для совместных действий с обыкновенными и десятичными дробями есть отдельная тема. Номер упражнения можно искать внутри курса. Разборы подготовлены для выбранных номеров.', ['peterson6', 'peterson-skills', 'peterson-fractions'], state));
    }
    if (upperPogorelov) return done(result('textbook', 'Выберите параграф и номер из учебника Погорелова для 10–11 классов.', ['pogorelov-upper'], state));
    if (/погорелов/.test(text)) return done(result('textbook', 'Откройте курс Погорелова и выберите тему или раздел по учебнику.', ['pogorelov'], state));
    if (/мерзляк/.test(text)) {
      if (grade === null) grade=upperGeometryGrade(text);
      if (/алгебр/.test(text) || grade !== null && ![7, 8, 9, 10, 11].includes(grade)) return done(result('textbook', 'Выберите класс и предмет в каталоге учебников.', ['school', 'courses'], state));
      if (grade === 10 || grade === 11) {
        var basicMerz = grade === 10 ? 'merzlyak10' : 'merzlyak-11-base';
        var deepMerz = 'merzlyak-' + grade + '-advanced';
        if (/углубл|поляков/.test(text)) return done(result('textbook', 'В углублённом курсе выберите параграф или введите номер упражнения с точкой.', [deepMerz], state));
        if (/базов|полонск|якир/.test(text)) return done(result('textbook', 'Откройте базовый курс геометрии и найдите упражнение по номеру.', [basicMerz], state));
        return done(result('clarify', 'Какой уровень геометрии за ' + grade + ' класс нужен?', [basicMerz, deepMerz], state,
          [choice('Мерзляк ' + grade + ' класс базовый'), choice('Мерзляк ' + grade + ' класс углублённый')]));
      }
      if (grade !== null) return done(result('textbook', 'Для Мерзляка 7–9 классов откройте курс геометрии и выберите нужную тему.', ['merzlyak'], state));
      if (/стереометр|поляков/.test(text)) {
        var deep = /углубл|поляков/.test(text);
        var edition = deep ? 'углублённый' : 'базовый';
        var grades = deep ? ['merzlyak-10-advanced','merzlyak-11-advanced'] : ['merzlyak10','merzlyak-11-base'];
        var explicit = deep || /полонск|базов|якир/.test(text);
        return done(result('clarify', 'За какой класс нужна стереометрия по Мерзляку?', explicit ? grades : ['space-guide'].concat(grades), state,
          [10,11].map(function(g){ return choice('Мерзляк ' + g + ' класс' + (explicit ? ' ' + edition : '')); })));
      }
      return done(result('clarify', 'Какой класс геометрии по Мерзляку нужен?', ['merzlyak', 'merzlyak10', 'merzlyak-11-base'], state,
        [choice('Мерзляк 7–9'), choice('Мерзляк 10 класс'), choice('Мерзляк 11 класс')]));
    }
    if (/виленкин/.test(text)) {
      if (grade === 5) return done(result('textbook', 'Выберите тему курса Виленкина для 5 класса или откройте первую часть учебника.', textbookPart(text)===1 ? ['vilenkin5-part1', 'vilenkin5'] : ['vilenkin5', 'vilenkin5-part1'], state));
      if (grade === 6 && primeRequest) return done(primeFactors(state));
      if (grade === 6) return done(result('textbook', 'Первая ссылка ведёт к выбранным заданиям по номерам из части 1. Вторая открывает годовой курс по обеим частям издания 2024 года. В нём 185 тематических занятий, 6 проверочных работ и 3 проекта.', ['vilenkin6-textbook', 'vilenkin6-topics'], state));
      if (grade !== null) return done(result('textbook', 'Для этого класса начните с каталога школьных курсов и проверьте автора и издание.', ['school', 'courses'], state));
      var primeSuffix = primeRequest ? ': таблица простых чисел' : '';
      return done(result('clarify', 'По Виленкину нужен 5 или 6 класс?', ['vilenkin5', 'vilenkin6-textbook'], state,
        [choice('Виленкин 5 класс', 'Виленкин 5 класс' + primeSuffix), choice('Виленкин 6 класс', 'Виленкин 6 класс' + primeSuffix)]));
    }
    if (/макарычев/.test(text)) {
      if ([7, 8, 9].includes(grade)) return done(result('textbook', 'Откройте курс Макарычева для выбранного класса. Темы и подготовленные разборы можно найти внутри курса; решения всех номеров не обещаются.', ['makarychev' + grade], state));
      if (grade !== null) return done(result('textbook', 'Для этого класса выберите учебник в школьном каталоге.', ['school', 'courses'], state));
      return done(result('clarify', 'По Макарычеву нужен 7, 8 или 9 класс?', ['makarychev7', 'makarychev8', 'makarychev9'], state,
        [choice('Макарычев 7 класс'), choice('Макарычев 8 класс'), choice('Макарычев 9 класс')]));
    }
    if (/алимов/.test(text)) return done(result('textbook', grade === null || grade === 10 || grade === 11
      ? 'Для Алимова доступен курс алгебры 10–11 классов с темами и выбранными разборами.'
      : 'Для этого класса выберите учебник в каталоге. Подходящий отдельный курс Алимова здесь не заявлен.',
      grade === null || grade === 10 || grade === 11 ? ['alimov'] : ['school', 'courses'], state));
    if (/никольск/.test(text)) return done(result('textbook', grade === null || grade === 10
      ? 'Для Никольского доступен курс алгебры 10 класса с темами и выбранными разборами.'
      : 'Для этого класса выберите учебник в каталоге. Подходящий отдельный курс Никольского здесь не заявлен.',
      grade === null || grade === 10 ? ['nikolsky'] : ['school', 'courses'], state));
    if (oge && number !== null) {
      if (number >= 1 && number <= 25) return done(result('oge-task', 'Откройте тренажёр нужной линии ОГЭ. Если вычисления мешают двигаться дальше, можно отдельно повторить основу.', [number <= 5 ? 'oge-practical' : 'oge-' + number, 'basics'], state));
      return done(result('clarify', 'В этом курсе ОГЭ задания собраны по номерам 1–25. Выберите номер в карте курса или напишите тему.', ['oge'], state));
    }
    if (/атанасян/.test(text) && (grade === 10 || grade === 11 || /10\s*[-–]\s*11|стереометр/.test(text))) return done(result('textbook', 'Для Атанасяна 10–11 классов доступны занятия по учебнику и карта тем стереометрии. Полный разбор всех номеров учебника пока не заявлен.', ['stereo-textbook', 'stereo'], state));
    if (/(?:равенств|равны|признак).{0,35}треугол|треугол.{0,35}(?:равенств|равны)/.test(text) && !/подоби/.test(text)) {
      return done(result('congruence', 'Начните с признаков равенства и соответствия вершин, затем потренируйтесь выбирать признак по данным условия. В курсе есть выбор из всех трёх признаков.', ['congruence', 'congruence-first', 'congruence-all'], state));
    }
    if (/атанасян/.test(text)) return done(grade !== null && grade >= 7 && grade <= 9
      ? result('textbook', 'Откройте геометрию Атанасяна для 7–9 классов и выберите нужную тему или упражнение.', ['atanasyan','atanasyan-textbook'], state)
      : result('clarify', 'По Атанасяну нужны 7–9 классы или 10–11 классы?', ['atanasyan','stereo'], state, [choice('Атанасян 7–9'),choice('Атанасян 10–11')]));
    if (primeRequest) {
      if (grade !== null && grade !== 6) return done(result('textbook', 'Проверенная таблица простых чисел находится в курсе Виленкина 6 класса. Для запрошенного класса выберите автора и доступный материал в школьном каталоге.', ['school', 'courses'], state));
      return done(primeFactors(state));
    }
    // Explicit mathematical examples take precedence over generic class matches.
    // Do not claim that the navigator solves or checks the user's equation.
    if (!oge && !ege && /квадратн[а-я]*\s+уравнен/.test(text)) {
      return done(result('equations', 'Откройте раздел уравнений и выберите тему квадратных уравнений.', ['equations', 'discriminant'], state));
    }
    if (!oge && !ege && !/неравен|систем|квадратн|логарифм|тригоном/.test(text) &&
        (/уравнен/.test(text) || /[xх][^=]{0,25}=|=[^=]{0,25}[xх]/.test(text))) {
      return done(result('equations', 'Для разбора уравнений откройте маршрут по теме. Здесь можно найти материал для похожего примера.', ['equations', 'simple-equations'], state));
    }
    if (!oge && !ege && /дроб/.test(text) && !/десятич|запят/.test(text) && /делен|делить|делим|разделить|поделить/.test(text)) {
      return done(result('fractions', 'Откройте разбор обыкновенных дробей: в разделе «Деление» показан пример и правило.', ['ordinary-topic'], state));
    }
    var pupil = pupilSkill(text, oge, ege, number, state);
    if (pupil) return pupil;
    if (oge && !ege && /вероятност/.test(text) && number === null) return done(result('oge-task', 'В задании 10 ОГЭ можно потренировать задачи на вероятность.', ['oge-10'], state));
    if (oge && /график/.test(text) && number === null) return done(result('clarify', 'Нужно подобрать формулу к готовому графику или построить график и исследовать пересечения?', ['oge-11','oge-22'], state, [choice('Подобрать формулу', 'ОГЭ 11'),choice('Построить график', 'ОГЭ 22')]));
    if (oge && /геометр|треугол|окруж|четырехугол|клетк|клетчат|утвержден/.test(text)) {
      var geometryIds = /треугол/.test(text) ? ['oge-15', 'oge-geometry'] : /окруж/.test(text) ? ['oge-16', 'oge-geometry'] : /четырехугол/.test(text) ? ['oge-17', 'oge-geometry'] : /клетк|клетчат/.test(text) ? ['oge-18', 'oge-geometry'] : /утвержден/.test(text) ? ['oge-19', 'oge-geometry'] : ['oge-geometry-topic', 'oge-geometry', 'oge-15'];
      return done(result('oge-geometry', 'Геометрия ОГЭ собрана по темам: треугольники, окружность, четырёхугольники, клетчатая бумага и утверждения. В карте курса есть и геометрические задания второй части.', geometryIds, state));
    }
    if (oge && /дроб|вычислен/.test(text)) return done(result('oge-task', 'Дроби и вычисления для ОГЭ можно потренировать в задании 6. Для повторения смысла дроби начните с основ.', ['oge-6', 'fraction-meaning', 'decimal-basics'], state));
    var asksNod = /(?:^|[^а-яa-z])нод(?:$|[^а-яa-z])|наибольш.{0,12}общ.{0,12}делител/.test(text);
    var asksNok = /(?:^|[^а-яa-z])нок(?:$|[^а-яa-z])|наименьш.{0,12}общ.{0,12}кратн/.test(text);
    if (asksNod || asksNok) return done(result('number-theory', 'Для НОД и НОК есть отдельные пошаговые тренажёры. Можно повторить разложение на простые множители и открыть справку в курсе Виленкина.', asksNod && asksNok ? ['nod', 'nok', 'vilenkin6-textbook'] : [asksNod ? 'nod' : 'nok', 'vilenkin6-textbook'], state));
    if (/десятич|запят/.test(text)) return done(decimals(text, state));
    if (/обыкновенн|обычн.{0,10}дроб|знаменател|числител|сокращ.{0,10}дроб|неправильн.{0,10}дроб/.test(text)) return done(result('fractions', 'Для обыкновенных дробей удобно начать со смысла и сокращения, затем перейти к общему знаменателю и действиям.', ['ordinary-topic', 'fraction-meaning', 'fraction-common'], state));
    if (/дроб/.test(text)) return done(result('clarify', 'Какие дроби хотите потренировать: обыкновенные или десятичные? Можно начать с объяснения или перейти к упражнениям.', ['ordinary-topic', 'decimal-basics'], state,
      [choice('Обыкновенные дроби'), choice('Десятичные дроби')]));
    if (/признак[а-я]* подоби|подоби.{0,20}треугол|треугол.{0,20}подоби/.test(text)) return done(result('geometry', 'Для подобия треугольников есть отдельная тема с признаками подобия.', ['similarity', 'atanasyan'], state));
    if (/прогресси/.test(text) && !ege) return done(result('progressions', 'Арифметические и геометрические прогрессии можно потренировать в отдельном тренажёре задания 14 ОГЭ.', ['oge-14', 'oge'], state));
    if (grade !== null && grade >= 7 && grade <= 9 && /геометр|треугол|планиметр/.test(text) && !oge && !ege) return done(result('geometry', 'Для вашего класса начните с курса геометрии 7–9 классов. Тему и упражнения можно выбрать внутри курса.', ['atanasyan','atanasyan-textbook'], state));
    if (/геометр|треугол|планиметр/.test(text) && !ege && !/стереометр/.test(text)) return done(result('clarify', 'С чего начнём? Можно разобрать первый чертёж, выбрать тему 7–9 класса или перейти к стереометрии.', ['geometry-first', 'atanasyan', 'stereo'], state,
      [choice('Геометрия ОГЭ'), choice('Атанасян 7–9'), choice('Атанасян 10–11')]));
    if (ege) {
      // An explicit requested level takes priority over the page the visitor
      // happens to be on. Use pathname context only when neither is named.
      var wantsProfile = /профил/.test(text), wantsBase = /баз/.test(text);
      var level = wantsProfile && !wantsBase ? 'ege-profile' : wantsBase && !wantsProfile ? 'ege-base'
        : !wantsProfile && !wantsBase ? context : '';
      if (level === 'ege-profile') return done(result('ege', 'В профильном ЕГЭ можно выбрать номер задания в карте курса. Для планиметрии, векторов и стереометрии есть отдельные входы.', number === 1 ? ['ege-planimetry', 'ege-profile'] : number === 2 ? ['ege-vectors', 'ege-profile'] : number === 3 ? ['ege-stereo', 'ege-profile'] : ['ege-profile', 'ege-planimetry', 'ege-stereo'], state));
      if (level === 'ege-base') return done(result('ege', 'Откройте маршрут базового ЕГЭ и выберите нужную тему или номер. Для процентов и совместной работы есть отдельные занятия.', ['ege-base', 'base-percent', 'work-rate'], state));
      // Preserve only a reviewed topic label, never the pupil's raw message.
      var shape = /доказ|втор[а-я]* част/.test(text) ? ' доказательство'
        : /синус|косинус|катет.*гипотенуз|гипотенуз.*катет/.test(text) ? ' синус и косинус'
        : /масштаб/.test(text) ? ' масштаб'
        : /клетк|клетчат/.test(text) ? ' по клеткам'
        : /трапец|четырехугол|параллелограмм/.test(text) ? ' четырёхугольник'
        : /треугол/.test(text) ? ' треугольник' : '';
      var planeClarification = plane || number===null && (/масштаб|катет.*гипотенуз|гипотенуз.*катет|(?:ко)?синус.{0,15}угл/.test(text)
        || /^(?:егэ (?:ко)?синус|(?:ко)?синус егэ)$/.test(text));
      var levelSuffix = (planeClarification ? ' планиметрия'+shape : '') + (number === null ? '' : ': задание ' + number);
      return done(result('clarify', 'Нужен базовый или профильный ЕГЭ по математике?', ['ege-base', 'ege-profile'], state,
        [choice('ЕГЭ база', 'ЕГЭ база' + levelSuffix), choice('ЕГЭ профиль', 'ЕГЭ профиль' + levelSuffix)]));
    }
    if (oge) {
      if (/^(?:хочу\s+)?(?:готовиться\s+к\s+)?огэ$/.test(text)) return done(result('oge', 'В курсе ОГЭ выберите номер задания или тему. К основам можно вернуться отдельным коротким маршрутом.', ['oge', 'basics'], state));
      var ogeHits = search(text, 'ОГЭ');
      return done(result('oge', 'В курсе ОГЭ выберите номер задания или тему. К основам можно вернуться отдельным коротким маршрутом.', ogeHits.length ? ogeHits : ['oge', 'basics', 'oge-geometry'], state));
    }
    if (/мцко|мкцо/.test(text) && grade === 7) {
      return done(result('school', 'Для 7 класса выберите базовый или углублённый уровень и часть работы.', ['mcko-catalog','catalog-grade7-mcko'], state));
    }
    if (grade === 7 && /раздел|тем[ыуае]|собран|параллел|класс/.test(text)) return done(result('school', 'На странице 7 класса собраны алгебра, геометрия и повторение основ.', ['grade7'], state));
    if (/учебник|курсы по|школьн.{0,12}курс/.test(text)) return done(result('textbooks', 'В каталоге можно выбрать автора, класс и предмет. Курсы содержат объяснения тем и выбранные разборы; полные решения всех номеров не обещаются.', ['courses', 'school', 'atanasyan'], state,
      [choice('Петерсон 6 класс'), choice('Виленкин 6 класс'), choice('Атанасян 7–9')]));
    if (/все тренажер|каталог|поиск по сайту|какие есть тренажер/.test(text)) return done(result('catalogue', 'В каталоге тренажёров есть поиск по названию и теме, а также разделы по предметам. Курсы по учебникам собраны отдельно.', ['trainers', 'courses', 'school'], state));
    if (/^(?:разборы тем|найти объяснение|объяснение темы|хочу понять правило)[.!?]*$/.test(text)) return done(result('topics', 'В разделе тем выберите нужное объяснение, затем перейдите к упражнениям. Если тема ещё не ясна, начните с основ.', ['topics', 'foundations'], state));
    if (/базовые действия|потренировать вычисления|начать с основ|более прост|попробовать проще/.test(text)) return done(result('foundations', 'Выберите один навык: вычисления, смысл дроби или порядок действий. После короткой тренировки можно вернуться к основной теме.', ['foundations', 'basics', 'order'], state));
    // Explicit advanced objects must reach topic search, not primary arithmetic.
    var advancedObject = /(?:^|[^а-яa-z])(многочлен|вектор|степен|корен|корн|выражен|матриц|квадрат|куб)/.exec(text);
    var advancedArithmetic = advancedObject !== null;
    if (/умнож.{0,15}на\s*(?:9(?:$|\D)|девять)|таблиц.{0,15}на\s*9(?:$|\D)/.test(text) && !advancedArithmetic) return done(result('multiplication', 'В занятии о приёмах таблицы умножения есть отдельный шаг про умножение на 9. Можно также потренироваться читать произведение в таблице Пифагора.', ['times-nine', 'pythagoras-table'], state));
    if (/таблиц.{0,15}умнож/.test(text) && /вперемешк|смешанн/.test(text) && !advancedArithmetic) return done(result('multiplication', 'В этом тренажёре можно повторить таблицу умножения вперемешку и найти неизвестный множитель.', ['multiplication-mixed', 'pythagoras-table'], state));
    if (/таблиц.{0,15}умнож/.test(text) && !advancedArithmetic) return done(result('multiplication', 'Выберите удобный вход: таблицу Пифагора, приёмы запоминания или общий маршрут умножения и деления.', ['pythagoras-table', 'times-nine', 'multiplication-table'], state));
    if (/делени|делить|поделить|делим|уголком/.test(text) && !advancedArithmetic) return done(result('division', 'Начните с пошагового тренажёра деления столбиком (уголком).', ['division-stepwise'], state));
    if (/арифметик|научиться считать|считать с нуля|с самого начала/.test(text) && !advancedArithmetic) return done(result('arithmetic', 'В маршруте по арифметике выберите одно действие: сложение и вычитание, умножение, деление или десятичные дроби. Начать можно с маленьких чисел.', ['arithmetic-route', 'basics'], state,
      [choice('Сложение и вычитание'), choice('Умножение'), choice('Деление столбиком (уголком)')]));
    if (/сложени|складыв|прибав|вычит|вычесть|отним/.test(text) && !advancedArithmetic && !/уравнен|вероятност/.test(text)) return done(result('arithmetic', 'Для сложения и вычитания выберите нужную ступень: от маленьких чисел до вычислений столбиком.', ['arithmetic-count', 'arithmetic-route'], state));
    if (/умнож|произвед/.test(text) && !advancedArithmetic && !/формул|вероятност/.test(text)) return done(result('multiplication', 'В маршруте умножения можно начать с равных групп, повторить таблицу и перейти к столбику.', ['arithmetic-multiply', 'multiplication-notebook', 'multiplication-mixed'], state));
    if (rejectsPercent(text)) return result('clarify', 'Какую другую тему подобрать?', ['foundations','trainers'], state, [choice('Дроби'),choice('Уравнения')]);
    var hits = search(text);
    if (advancedArithmetic) {
      // A shared operation or multiplier alone is not a matching object.
      var objectPattern = new RegExp('(?:^|[^а-яa-z])' + (/^кор/.test(advancedObject[1]) ? 'кор(?:ен|н)' : advancedObject[1]));
      hits = hits.filter(function (id) { return objectPattern.test(normalize(byId[id].title + ' ' + byId[id].tags.join(' '))); });
    }
    if (hits.length) return done(curated('search', hits.length === 1 ? 'Попробуйте это занятие. Для другого уровня укажите класс или название учебника.' : 'Выберите занятие. Чтобы сузить поиск, укажите класс или название учебника.', hits, state));
    if (explicitDifficulty(text)) {
      var helpIds = context === 'peterson6' ? ['peterson-skills', 'peterson6'] : context === 'atanasyan' ? ['atanasyan', 'atanasyan-textbook'] : ['foundations', 'topics'];
      return done(result('difficulty', 'Давайте начнём с одного небольшого шага. Что труднее: понять правило, выполнить вычисление или выбрать способ решения?', helpIds, state,
        [choice('Найти объяснение', 'Разборы тем'), choice('Потренировать вычисления'), choice('Выбрать тему', 'Все тренажёры')]));
    }
    if (/(?:реши|вычисли|проверь|докажи|чертеж|\d\s*[+\-×÷*/=:]\s*\d)/.test(text)) return result('navigation-only', 'В этом окне можно подобрать учебные материалы. Напишите тему, класс или номер задания, чтобы перейти к подходящему тренажёру.', ['topics', 'trainers'], state);
    return done(result('unknown', 'По этой формулировке точную страницу пока не нашёл. Напишите тему, класс, экзамен или автора учебника. Можно также открыть каталог.', ['trainers', 'courses'], state));
  }

  // A follow-up is limited to the previous prepared choices and an explicitly
  // chosen study goal. Never carry an old exam into a new, named maths skill.
  var goalLabels = {'oge':'ОГЭ','ege':'ЕГЭ','ege-base':'ЕГЭ база','ege-profile':'ЕГЭ профиль'};
  function shortReply(text) {
    return normalize(text).replace(/[.,!?…]+$/g, '').trim();
  }
  function gradeReply(text) {
    var contextual = classNumber(text);
    // The first reply can be a whole topic, e.g. “проценты 6 класс”.
    // Treat it as a grade alone only when no other content words remain.
    if (contextual !== null && /^(?:класс[ае]?\s*[:,-]?\s*\d{1,2}|(?:я |он |она |мой сын |моя дочь |ребенок )?(?:перешел |перешла |пошел |пошла |пойду |учусь |учится )?(?:в )?[а-я]+класс[а-я]*)$/.test(text)) return contextual;
    var s = shortReply(text).replace(/^(?:а\s+)?(?:(?:я|он|она|мой сын|моя дочь|сын|дочь|ребенок|у меня)\s+)?(?:(?:учусь|учится|ученик|ученица|перешел|перешла|пошел|пошла|перевели|пойду|поступил|поступила)\s+)?(?:в\s+|для\s+)?/, '');
    var numeric = /^([5-9]|1[01])(?:[ -]?(?:го|ом|й|м))?(?:\s+класс(?:а|е)?)?$/.exec(s);
    if (numeric) return Number(numeric[1]);
    var word = /^(пят|шест|седьм|восьм|девят|десят|одиннадцат)(?:ый|ой|ом|ого|ому|ым)(?:\s+класс(?:а|е)?)?$/.exec(s);
    return word ? gradeNames.indexOf(word[1]) + 5 : null;
  }
  // Topic keys and URLs are fixed here. Only the selected key survives a turn.
  var divisionTopics = {
    general: {id:'division-stepwise', help:'Откройте простой пример. Посмотрите на первую цифру делимого: она уже достаточно велика, чтобы из неё вычесть делитель?', prompt:'С чего начнём: с деления на двузначное число, с остатка или с подбора цифры частного?'},
    twoDigit: {id:'division-two-digit', help:'Посмотрите на делитель. Теперь читайте делимое слева: возьмите первую цифру и сравните с делителем. Если мало, присоедините следующую цифру справа.', prompt:'В тренажёре откроется деление на двузначное число. Начните с первой группы цифр делимого, в которой помещается делитель.'},
    remainder: {id:'division-remainder', help:'Когда цифры делимого закончились, посмотрите на результат последнего вычитания. Можно ли вычесть из него делитель ещё раз?', prompt:'В тренажёре откроется пример с остатком. После последнего вычитания сравните остаток с делителем.'},
    quotientDigit: {id:'division-quotient-digit', help:'Выберите пробную цифру и умножьте на неё делитель. Если произведение больше числа перед вами, попробуйте цифру меньше.', prompt:'Попробуйте подобрать одну цифру частного. В тренажёре сравните произведение делителя и пробной цифры с числом перед вами.'}
  };
  var divisionChoices = [choice('На двузначное', 'Делить на двузначное число'), choice('С остатком', 'Деление с остатком'), choice('Подобрать цифру', 'Подобрать цифру в тренажёре деления')];
  function divisionDetail(text) {
    if (/(?:на (?:двух?значн|2[- ]?значн|две цифры)|(?:двух?значн|2[- ]?значн)[а-я-]* делител)/.test(text)) return 'twoDigit';
    if (/с остатком/.test(text)) return 'remainder';
    return '';
  }
  function asksNextDivisionStep(text) {
    return /^(?:объясни(?:те)? проще|я не понял[а]?|(?:вот )?(?:здесь|тут) я и запутал(?:ся|ась)|как начать|(?:а |и )?(?:(?:что|куда) )?дальше|где потренироваться)$/.test(text);
  }
  function divisionFollowup(text, topic) {
    if (!Object.hasOwn(divisionTopics, topic)) return '';
    var answer = shortReply(text).replace(/^(?:да[,.]?\s+)?(?:(?:именно|тогда|лучше|а)\s+)?/, '');
    if (/^(?:(?:делить|деление)\s+)?на (?:двух?значн[а-я]*|2[- ]?значн[а-я]*|две цифры)(?: (?:число|делитель))?$/.test(answer)) return 'twoDigit';
    if (/^(?:(?:делить|деление) )?с остатком$/.test(answer)) return 'remainder';
    if (/^(?:подобрать цифру(?: частного| в тренажере деления)?|какую цифру (?:брать|пробовать)|подбор цифры)$/.test(answer)) return 'quotientDigit';
    if (asksNextDivisionStep(answer)) return topic;
    return '';
  }
  function choiceForReply(text, choices) {
    var s = shortReply(text), g = gradeReply(s);
    // Only an exam selection may reuse a prepared choice. Named subjects,
    // topics and task numbers must reach the normal responder unchanged.
    var examAnswer = s.replace(/^(?:(?:мне|нам) )?(?:нужен|нужна|нужно|хочу|хотим|выбираю|выберу) /, '').replace(/,? пожалуйста$/, '');
    var levelAnswer = examAnswer.replace(/ (?:уровень|уровня)$/, '')
      .replace(/^(базов(?:ый|ая|ого)|профильн(?:ый|ая|ого)) егэ$/, 'егэ $1');
    var matches = choices.filter(function (a) {
      var label = shortReply(a.label);
      if (s === label) return true;
      if (/^(?:огэ|егэ)$/.test(examAnswer) && (label === examAnswer || label === examAnswer + ' по информатике')) return true;
      if (label === 'егэ база' && /^егэ (?:база|базов(?:ый|ая|ого))$/.test(levelAnswer)) return true;
      if (label === 'егэ профиль' && /^егэ (?:профиль|профильн(?:ый|ая|ого))$/.test(levelAnswer)) return true;
      if (/^(?:виленкин|петерсон|макарычев|атанасян|мерзляк)$/.test(s)) return label.startsWith(s + ' ');
      if (/^(?:база|базов(?:ый|ая|ого))$/.test(s)) return label === 'егэ база';
      if (/^(?:профиль|профильн(?:ый|ая|ого))$/.test(s)) return label === 'егэ профиль';
      return g !== null && new RegExp('(?:^|\\s)' + g + '\\s*класс(?:$|\\s)').test(label);
    });
    return matches.length === 1 ? matches[0].text : text;
  }
  function vprLevelAnswer(text) {
    var answer = text.replace(/[.,!?…;]+/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/(?:^| )(?:класс тот же|тот же класс|класс прежний|класс без изменений)(?= |$)/g, ' ').trim();
    var uncertainty = /^(?:(?:я|мы) )?(?:пока )?не (?:знаю|знаем|уверен[аы]?)(?: |$)/;
    var unsure = uncertainty.test(answer);
    if (unsure) answer = answer.replace(uncertainty, '');
    if ((!answer && unsure) || /^(?:оба(?: уровня)?|какая разница)$/.test(answer)) return '';
    answer = answer.replace(/^(?:(?:мне|нам) (?:нужен|нужна|нужно|нужны)|(?:я |мы )?(?:хочу|хотим)) /, '');
    var words = answer.split(/\s+/);
    var level = /^(?:углубленн[а-я]*|базов[а-я]*|база|обычн[а-я]*|стандартн[а-я]*)$/;
    // Treat only a reply about the offered levels as a continuation. A new
    // subject, class or exam must still go through the usual navigator.
    var filler = /^(?:у|нас|меня|в|школе|мы|я|учусь|учимся|занимаюсь|занимаемся|по|на|да|нет|не|без|а|или|и|тогда|лучше|выберу|выбираю|только|пожалуйста|программ[а-я]*|уров[а-я]*|курс[а-я]*)$/;
    if (!words.some(word => level.test(word)) || !words.every(word => level.test(word) || filler.test(word))) return null;
    if (unsure || words.includes('или')) return '';
    return words.map(word => word === 'база' ? 'базовый' : word).join(' ').replace(/не по /g, 'не ');
  }
  function turn(input) {
    if (!input || typeof input.text !== 'string' || !input.text.trim() || input.text.length > 1000 || looksPrivate(normalize(input.text))) return respond(input);
    var previous = input.dialog || {};
    var goal = ['school','oge','ege','ege-base','ege-profile'].includes(previous.goal) ? previous.goal : '';
    var offered = Array.isArray(previous.choices) ? previous.choices.slice(0,3).filter(function (a) {
      return a && typeof a.text === 'string' && a.text.length <= 400 && typeof a.label === 'string' && a.label.length <= 100;
    }) : [];
    var original = shortReply(input.text);
    var changedGoal = /(?:^|\s)(?:раньше|до этого|сначала)\s.+?[,;]\s*(?:но\s+|а\s+)?(?:сейчас|теперь)\s+(.+)$/.exec(original);
    if (changedGoal) original = changedGoal[1];
    if (previous.vprLevelGrade === 7 || previous.vprLevelGrade === 8) {
      var levelAnswer = vprLevelAnswer(original);
      if (levelAnswer !== null) original = 'впр ' + previous.vprLevelGrade + ' класс ' + levelAnswer;
    }
    // An explicit current VPR request selects a course after an OGE/EGE task.
    // Leave access and privacy decisions in the normal response path.
    if (vprRequested(normalize(original))) {
      var vprResponse = respond(Object.assign({}, input, {text:original,studyGoal:'school'}));
      var requestedGrade = vprGrade(original);
      vprResponse.dialog = {goal:'school',grade:requestedGrade,choices:vprResponse.kind === 'clarify' ? (vprResponse.actions || []).slice(0,3) : []};
      if (vprResponse.kind === 'clarify' && [7, 8].includes(requestedGrade)) vprResponse.dialog.vprLevelGrade = requestedGrade;
      return vprResponse;
    }
    if (previous.percentTopic === true) original = percentFollowup(original) || original;
    // A bare number after an explicit exam goal is a task, not a new grade.
    // Naming a class still changes the goal to school in the normal path below.
    if (Object.hasOwn(goalLabels,goal) && /^\d{1,2}$/.test(original)) original = 'задание ' + original;
    if (/^ege(?:-base|-profile)?$/.test(goal) && /^(?:а\s+)?(?:(?:теперь|сейчас|нужна|нужен|хочу)\s+)?(?:база|базов(?:ый|ая|ого)|профиль|профильн(?:ый|ая|ого))$/.test(original)) original = 'ЕГЭ ' + original;
    var text = choiceForReply(original, offered), t = shortReply(text);
    var statedGrade = classNumber(original), bareGrade = gradeReply(original);
    if (statedGrade === null && bareGrade !== null) statedGrade = bareGrade;
    var rememberedGrade = Number.isInteger(previous.grade) ? previous.grade : null;
    var grade = statedGrade === null ? rememberedGrade : statedGrade;
    if (grade < 5 || grade > 11) grade = null;
    var explicitExam = t.replace(/(?:не (?:к |для )?|без )(?:огэ|егэ)|(?:огэ|егэ)\s+(?:мне\s+)?(?:пока\s+)?не\s+(?:нуж[а-я]*|интересу[а-я]*|сдаю)/g, '');
    var o = hasExam(explicitExam, 'огэ'), e = hasExam(explicitExam, 'егэ');
    var namedBook = /муравин|тюрин(?!г)|нелин|лазарев|мордкович|рубин|колмогоров|колягин|петерс[ое]н|дорофеев|виленкин|макарычев|атанасян|мерзляк|алимов|никольск|иченск|погорелов/.test(t);
    var schoolScope = statedGrade !== null || namedBook || /для школы|по школьной программе|не (?:к |для )?(?:огэ|егэ)|без (?:огэ|егэ)/.test(original);
    if (schoolScope && !(o || e)) goal = 'school';
    if (o || e) goal = o && e ? '' : o ? 'oge' : /профил/.test(t) ? 'ege-profile' : /баз/.test(t) ? 'ege-base' : 'ege';
    var clean = schoolScope && !(o || e) ? explicitExam : text;
    if (grade && goal === 'school' && namedBook && classNumber(clean) === null) clean += ' ' + grade + ' класс';
    var path = input.pathname;
    if (goal === 'school' && /^(?:oge|ege-base|ege-profile)$/.test(pathContext(path))) path = '/';
    var requestedNumbers = taskNumbers(t);
    var n = requestedNumbers.length === 1 && !namedBook && !(o || e) ? requestedNumbers[0] : null;
    if (n !== null && Object.hasOwn(goalLabels,goal)) clean = goalLabels[goal] + ': задание ' + n;
    var papersFollowup = /^(?:а\s+)?(?:(?:где(?:\s+можно)?|можно|хочу|как)\s+)?(?:(?:есть|найти|скачать|распечатать|взять|посмотреть|открыть)\s+)?(?:печатные\s+)?(?:варианты|пробники)(?:\s+(?:на печать|с ответами|с решениями|для печати))?$/.test(t);
    if (papersFollowup && Object.hasOwn(goalLabels,goal)) clean = goalLabels[goal] + ' ' + t;
    var state = stateFrom(input), response;
    if (previous.goal && goal && previous.goal !== goal) state.difficultyCount = 0;
    if (bareGrade !== null && !namedBook && !/раздел|собран|параллел|найти|покажи|тем[ыуае]|делени|дроб|геометр|умнож/.test(t) && !(o || e)) {
      response = grade === 6 ? result('clarify', 'Что сейчас проходите в шестом классе? Напишите тему или выберите свой учебник.', ['vilenkin6','peterson6'], state, [choice('Виленкин 6 класс'),choice('Петерсон 6 класс')]) :
        result('school', 'Какую тему сейчас проходите? Можно написать её своими словами или назвать автора учебника.', ['courses'], state);
    } else if (n !== null && goal === 'school' && !searchable.some(item => item.entry.id.startsWith('catalog-') && item.title === t)) {
      response = result('clarify', 'Из какого учебника упражнение №' + n + (grade ? ' для ' + grade + ' класса? Напишите автора.' : '? Напишите автора и класс.'), ['courses'], state);
    } else if (papersFollowup && goal === 'school') {
      response = result('clarify', 'На какую школьную тему нужна работа? Например, есть листы по дробям, процентам и уравнениям.', ['teachers'], state);
    } else {
      response = respond(Object.assign({},input,state,{text:clean,pathname:path,studyGoal:goal}));
    }
    // A fresh named topic, access request or different exam takes precedence.
    var division = divisionFollowup(t, previous.divisionTopic);
    if (!division && response.kind === 'division' && response.links[0]?.url === byId['division-stepwise'].url) {
      division = divisionDetail(t) || 'general';
    }
    if (division) {
      var selected = divisionTopics[division];
      var guidance = asksNextDivisionStep(t) ? selected.help : selected.prompt;
      if (division !== 'general' || asksNextDivisionStep(t)) guidance += ' В открытом примере можно нажать «Помочь с этим шагом».';
      response = result('division', guidance, [selected.id], state, division === 'general' ? divisionChoices : []);
    }
    if (response.kind === 'textbook' && !o && !e) goal = 'school';
    response.dialog = {goal:goal,grade:grade,choices:response.kind === 'clarify' ? (response.actions || []).slice(0,3) : []};
    if (division) response.dialog.divisionTopic = division;
    if (response.kind === 'percentages') response.dialog.percentTopic = true;
    return response;
  }
  // A branded book route and seven VPR tracks are the only query-based
  // destinations of the grade picker. Never accept an extra parameter.
  function publicGradeRoute(pathname, search) {
    if (typeof pathname !== 'string' || typeof search !== 'string' || !search) return false;
    return ['vilenkin5','vilenkin6-topics','makarychev9','vpr-g5','vpr-g6','vpr-g7','vpr-g7u','vpr-g8','vpr-g8u','vpr-g10'].some(function(id) {
      return byId[id] && byId[id].url.split('#')[0] === pathname + search;
    });
  }
  return Object.freeze({ catalogue: catalogue, welcome: welcome, respond: turn, publicGradeRoute: publicGradeRoute });
});

