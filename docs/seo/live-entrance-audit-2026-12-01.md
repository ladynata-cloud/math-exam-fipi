# SEO: живые поисковые входы — 01.12.2026

## Данные и границы проверки
- Яндекс Вебмастер, сводка: 281 страница в поиске, 6 исключённых; история 273 (13.11) → 281 (22.11). Список in_search вернул 284 записей, 281 различных URL (точное сравнение строк, включая параметры); не равен статистике показов. Перечень ниже — инвентаризация, не доказательство прохождения всех тренажёров.
- Google Search Console, 01–27.11: 143 показа, 3 клика, 20 URL, CTR 2,10% по отчёту page; 36 строк page+query (54 показа, 2 клика), часть запросов не раскрыта. Позиция влияет на CTR; выборка мала.
- Основные страницы Google: Атанасян 67/0 (41,48), GeoGebra 19/1 (19,58), Виленкин 12/0 (38,58), главная 10/1 (3,1), сумма углов 6/0 (18,67), Никольский 6/0 (39,83). Формат — показы/клики (средняя позиция).
- Фактические запросы: «атанасян геометрия», «геометрия 7 класс атанасян учебник онлайн», «виленкин 6 класс», «математика 6 класс виленкин учебник онлайн», «geogebra classic», «гдз по алгебре 10 класс никольский». Не обещать копию учебника или полный ГДЗ.
- Пилот: 5 страниц topics + 3 входа по учебникам, 6 типов живых мини-уроков, 7 путей возврата (использована существующая oge-wayfinding, скрывающаяся в iframe/board=1), контекстный переход от GeoGebra и обновлённый сниппет доказательства 180°.

## Стандарт входа
Запрос → точный title/description → первый экран с конкретной математикой → осмысленное действие → адресная подсказка → следующий пример/тренажёр той же темы → возврат к теме/главной → добровольное предложение занятий. Сохранять canonical, URL, доступность без регистрации и исходные объяснения; не обещать непроверенные возможности. Не ставить «Живые уроки» вместо ключевого запроса. В поиске возможны автоматически переписанные сниппеты.

## Слоганы MathExam

«Задача в руках» подходит к примерам, где ученик сам выполняет шаги решения. «Смотри, что меняется» подходит к чертежам и моделям, где виден результат действия. Используем их выборочно в заголовках примеров. В поисковых заголовках пилота первыми остаются тема или учебник, класс и конкретное действие или модель.

В редакционной проверке Claude Fable 5.2 предпочла конкретные формулировки во всех четырёх парах (Атанасян, Виленкин, сложение дробей, линейные уравнения). Эта оценка подсказала, где разместить слоганы. Предпочтения учеников проверяются отдельно на живой пробе.

## Дальнейшая работа
1. Проверить в браузере (360, 768, 1280 px) все восемь входов, правильные и ошибочные ответы, клавиатуру, дробные черты, изменения SVG, URL назначения и возврат. Проверить учебные deep links и режим доски, отсутствие регрессий.
2. Следующая волна — страницы учебников, где уже появляются показы (Петерсон 6, Атанасян, Погорелов), стереометрия и ЕГЭ; затем атлас и отдельные тренажёры. Отдельно проверить страницы с высокой средней позицией и малым числом показов; не оптимизировать CTR по единичному показу.
3. Проверить технические URL, дубликаты index.html и параметров, выгружаемые материалы. Не ставить noindex автоматически, не блокировать robots до переоценки назначения; для частных материалов — реальная защита доступа.
4. После выкладки и проверки записать дату, сравнить одинаковые периоды 28 дней с разбивкой запрос–страница–позиция–устройство, не только CTR; для поведения — агрегированные события «начал модель», «завершил первый шаг», «перешёл в тренажёр», «вернулся к теме», без имён, ответов и query-параметров. Не обещать эффект до измерения.

## Задание независимому рецензенту Claude (Fable 5.2, иначе 5.1/Opus)
Проверить изменения этой ветки и публичные входы. Отдельно сыграть три роли: школьник с пробелами, родитель из поиска, учитель. Для каждой из 8 страниц: (1) по реальному/предполагаемому запросу — честность и привлекательность сниппета; (2) первый экран в 360/1280 px; (3) конкретное действие, которое чему-то учит, не декоративная анимация; (4) ошибки, математическая точность, доступность; (5) следующий шаг и возврат; (6) работа без JS и в режиме доски; (7) дать конкретный патч, тест и приоритет P0/P1/P2. Критиковать, не хвалить по умолчанию. Отдельно предложить 5–10 сильных альтернатив заголовков под реальные намерения. Не менять canonical, не делать массовые редиректы или noindex, не публиковать без проверки. Сравнить с текущими конкурентами. Не включать секреты и данные учеников. Это задание для будущего фактического запуска; независимая рецензия ещё не получена.

## Инвентаризация входов Яндекса по группам
### Прочее: проверить соответствие запроса и первого действия (64)
- https://mathexam.space/geometry-course/ — Геометрия 7–9 классов по Атанасяну: интерактивный курс | MathExam
- https://mathexam.space/trainers/ — Каталог тренажёров по математике — от 5 класса до ЕГЭ | MathExam
- https://mathexam.space/geometry-course/first-steps/ — Атанасян: от начала геометрии до построений · MathExam
- https://mathexam.space/ — Тренажёры по математике онлайн: 5–11 классы, ОГЭ и ЕГЭ | MathExam
- https://mathexam.space/trainers/formuly-sokrashchennogo-umnozheniya-trainer.html — Тренажёр: формулы сокращённого умножения
- https://mathexam.space/geometry-course/legacy7.html — Геометрия 7 класс — интерактивный курс с тренажёрами | MathExam
- https://mathexam.space/trainers/task19-trainer.html — ОГЭ №19: геометрические утверждения — тренажёр | MathExam
- https://mathexam.space/trainers/long-division-stepwise.html — Деление столбиком (уголком) — пошаговый тренажёр | MathExam
- https://mathexam.space/trainers/oge13-inequalities-series.html — ОГЭ №13: неравенства — тренажёр с подсказками | MathExam
- https://mathexam.space/equations/linear-pilot/ — Линейные уравнения · MathExam
- https://mathexam.space/geometry-course/ichenskaya-7-works/ — Иченская: самостоятельные и контрольные · 7 класс · MathExam
- https://mathexam.space/laboratory/ — Лаборатория репетитора · MathExam
- https://mathexam.space/foundations/ — Базовая математика — понятный маршрут | MathExam
- https://mathexam.space/topics/ — Разборы по математике: основы и подготовка к ОГЭ | MathExam
- https://mathexam.space/lessons/ — Математика 5–11 классов, ОГЭ и ЕГЭ: тренажёры и занятия | MathExam
- https://mathexam.space/rounding.html — Округление чисел — практика ответов | MathExam
- https://mathexam.space/stereo-course/ — Атанасян 10–11 · Пространственная мастерская
- https://mathexam.space/trainers/dvi/math-18-20-video-studio.html — Математика · Видеостудия задач 18–20 — Mathexam.space
- https://mathexam.space/equations/ — Уравнения: от первых шагов до ОГЭ · MathExam
- https://mathexam.space/geometry-course/teacher-atlas.html — Работы учеников · MathExam
- https://mathexam.space/trainers/teatr-formul-daily.html — Театр формул — квадрат суммы и разности, ежедневная отработка | MathExam
- https://mathexam.space/trainers/arifmetika.html — Арифметика 1–5 класс — тренажёр
- https://mathexam.space/trainers/algebra-7/control-work.html — Контрольная: алгебра, 7 класс — Mathexam.space
- https://mathexam.space/trainers/linear-inequalities-stepwise.html — Линейные неравенства
- https://mathexam.space/trainers/rounding-stepwise.html — Округление чисел — тренажёр
- https://mathexam.space/trainers/trenazher-mcko-linejka-progress.html — Линейка МЦКО — ежедневные задания по математике, 6 класс | MathExam
- https://mathexam.space/trainers/simple-equations-stepwise.html — Простые уравнения — пошаговый тренажёр
- https://mathexam.space/trainers/decimal-cash-trainer.html — Касса разрядов
- https://mathexam.space/trainers/negative-numbers-line.html — Отрицательные числа — числовая прямая
- https://mathexam.space/trainers/formuly-sokrashchennogo-umnozheniya.html — Линейка тренажёров: формулы сокращённого умножения
- https://mathexam.space/trainers/quadratic-inequalities-visual.html — Квадратные неравенства: парабола и промежутки
- https://mathexam.space/trainers/attestaciya-1-kurs.html — Аттестация по математике, 1 курс: тренажёр по заданиям 3, 11–15, 17–20 — Mathexam.space
- https://mathexam.space/trainers/trainers/long-multiplication.html — Умножение столбиком — ОГЭ тренажёр
- https://mathexam.space/trainers/bisector-trainer-v2.html — Биссектриса угла — тренажёр
- https://mathexam.space/trainers/multiplication-table/ — (нет заголовка)
- https://mathexam.space/trainers/logic-trainer/ — Тренажёр логики
- https://mathexam.space/trainers/trainers/long-division.html — Деление уголком (тетрадный формат) — тренажёр
- https://mathexam.space/trainers/pitosha-python-trainer.html — Питоша — тренажёр по Python
- https://mathexam.space/trainers/multiplication-table/times-9.html — (нет заголовка)
- https://mathexam.space/trainers/linear-systems-trainer.html — Системы линейных уравнений
- https://mathexam.space/azbuka-postroeniy-reviewed/ — Азбука построений — циркуль и линейка, интерактивные тренажёры | MathExam
- https://mathexam.space/trainers/negative-numbers.html — Отрицательные числа: числовая прямая и сравнение | MathExam
- https://mathexam.space/trainers/desyatichnye-drobi-level-1.html — Десятичные дроби - уровень 1
- https://mathexam.space/trainers/dvi/math-18-20.html — Математика · Тренажёр задач 18–20 — Mathexam.space
- https://mathexam.space/trainers/turing-trainer-modular-v3.html — Задачи на машину Тьюринга
- https://mathexam.space/credit-payment-table-trainer.html — Тренажёр: Кредиты и вклады — Mathexam.space
- https://mathexam.space/trainers/credit-differential-payment-trainer.html — Дифференцированные платежи — табличный тренажёр | Mathexam.space
- https://mathexam.space/trainers/like-terms-trainer.html — Приведение подобных слагаемых
- https://mathexam.space/okruglenie-trener.html — Округление чисел — тренажёр
- https://mathexam.space/trainers/like-terms-factory.html — Фабрика подобных слагаемых
- https://mathexam.space/trainers/finance-nonstandard-trainer.html — Финансовая математика: нестандартные схемы — Mathexam.space
- https://mathexam.space/trainers/turing-trainer-upgrade.html — Задачи на машину Тьюринга
- https://mathexam.space/trainers/inequalities-number-line.html — Элементарные неравенства на числовой прямой
- https://mathexam.space/trainers/turing-trainer-polish.html — Задачи на машину Тьюринга
- https://mathexam.space/trainers/equations-builder.html — Собери решение уравнения — Mathexam.space
- https://mathexam.space/trainers/geometry_statements_trainer_improved.html — ОГЭ №19: верные и неверные утверждения
- https://mathexam.space/trainers/quadratic-inequalities-lab.html — Квадратные неравенства — парабола и интервалы
- https://mathexam.space/trainers/who-is-stronger.html — Кто сильнее по модулю?
- https://mathexam.space/trainers/like-terms-lab.html — Лаборатория подобных слагаемых
- https://mathexam.space/trainers/linear-inequalities-basic.html — Линейные неравенства: переносы и знак
- https://mathexam.space/trainers/recursion_ladder_paths.html — Рекурсивная лестница и дерево путей
- https://mathexam.space/rounding-fresh-v8.html — Тренажёр округления — v8
- https://mathexam.space/trainers/inequalities-number-line-reader.html — Неравенства: читаем числовую прямую
- https://mathexam.space/trainers/task14-progressions-trainer.html — ОГЭ №14 — прогрессии (пошаговый тренажёр)

### Атлас: конкретный термин + исследование (63)
- https://mathexam.space/geometry-course/atlas/similarity-method.html — Одна задача на нескольких языках · MathExam
- https://mathexam.space/geometry-course/atlas/midline.html — Средняя линия и метод параллельной · MathExam
- https://mathexam.space/geometry-course/atlas/cyclic-quad.html — Когда у четырёхугольника есть окружность · MathExam
- https://mathexam.space/geometry-course/atlas/vectors.html — Вектор: переносим направление и длину · MathExam
- https://mathexam.space/geometry-course/atlas/segments.html — Прямая: что задают две точки · MathExam
- https://mathexam.space/geometry-course/atlas/angles.html — Читаем угол и выбираем его вершину · MathExam
- https://mathexam.space/geometry-course/atlas/triangle-sas.html — Какие данные удерживают треугольник · MathExam
- https://mathexam.space/geometry-course/atlas/heron.html — Три стороны дают площадь · MathExam
- https://mathexam.space/geometry-course/atlas/circle-position.html — Две окружности: когда они встретятся · MathExam
- https://mathexam.space/geometry-course/atlas/movement.html — Что мы раньше называли наложением · MathExam
- https://mathexam.space/geometry-course/atlas/dot-product.html — Скалярное произведение видит угол · MathExam
- https://mathexam.space/geometry-course/atlas/axis.html — Отразить фигуру и сохранить расстояния · MathExam
- https://mathexam.space/geometry-course/atlas/parallels.html — Параллельность: свойство и признак · MathExam
- https://mathexam.space/geometry-course/atlas/triangle-angles.html — Сумма углов, большая сторона, существование · MathExam
- https://mathexam.space/geometry-course/atlas/similarity-signs.html — Как доказать подобие · MathExam
- https://mathexam.space/geometry-course/atlas/polygons.html — Многоугольник: внутренняя область и диагонали · MathExam
- https://mathexam.space/geometry-course/atlas/central.html — Центральная симметрия и середина · MathExam
- https://mathexam.space/geometry-course/atlas/perpendicular.html — Смежные, вертикальные, прямые · MathExam
- https://mathexam.space/geometry-course/atlas/equality.html — Совместить, сравнить, объяснить · MathExam
- https://mathexam.space/geometry-course/atlas/rectangle.html — Прямоугольник и равные диагонали · MathExam
- https://mathexam.space/geometry-course/atlas/length.html — Части отрезка и единая мера · MathExam
- https://mathexam.space/geometry-course/atlas/sine-rule.html — Теорема синусов и описанная окружность · MathExam
- https://mathexam.space/geometry-course/atlas/measure-angle.html — Измеряем и складываем углы · MathExam
- https://mathexam.space/geometry-course/atlas/trapezoid.html — Трапеция: основания и средняя линия · MathExam
- https://mathexam.space/geometry-course/atlas/chords-tangent.html — Радиус, хорда и касательная · MathExam
- https://mathexam.space/geometry-course/atlas/line-circle-equations.html — Уравнение как условие принадлежности · MathExam
- https://mathexam.space/geometry-course/atlas/area-basics.html — Площадь: единичный квадрат и разрезание · MathExam
- https://mathexam.space/geometry-course/atlas/circle-metric.html — Дуга, радиан и сектор · MathExam
- https://mathexam.space/geometry-course/atlas/solve-triangle.html — Выбираем метод для целого треугольника · MathExam
- https://mathexam.space/geometry-course/atlas/cevians.html — Три линии из вершины: не путать роли · MathExam
- https://mathexam.space/geometry-course/atlas/vector-basis.html — Два направления как система отсчёта · MathExam
- https://mathexam.space/geometry-course/atlas/angle-locus.html — Почему биссектриса — место равноудалённых точек · MathExam
- https://mathexam.space/geometry-course/atlas/perp-locus.html — Серединный перпендикуляр: две стороны утверждения · MathExam
- https://mathexam.space/geometry-course/atlas/vector-add.html — Маршрут векторов и его итог · MathExam
- https://mathexam.space/geometry-course/atlas/symmetry-method.html — Симметрия как способ найти короткий путь · MathExam
- https://mathexam.space/geometry-course/atlas/similarity.html — Подобие: длины и площади меняются по-разному · MathExam
- https://mathexam.space/geometry-course/atlas/coordinates.html — Координаты помогают доказать геометрию · MathExam
- https://mathexam.space/geometry-course/atlas/cosine-rule.html — Пифагор с поправкой на угол · MathExam
- https://mathexam.space/geometry-course/atlas/area-triangle.html — Половина параллелограмма · MathExam
- https://mathexam.space/geometry-course/atlas/polygon-similarity.html — От треугольников к подобным фигурам · MathExam
- https://mathexam.space/geometry-course/atlas/translation-rotation.html — Перенос и поворот: один закон для всех точек · MathExam
- https://mathexam.space/geometry-course/atlas/triangle-circles.html — Где искать центры двух окружностей · MathExam
- https://mathexam.space/geometry-course/atlas/triangle-signs.html — Признаки равенства и соответствие вершин · MathExam
- https://mathexam.space/geometry-course/atlas/regular-polygons.html — Правильный многоугольник из равных секторов · MathExam
- https://mathexam.space/geometry-course/atlas/centers.html — Четыре центра: каждому своя роль · MathExam
- https://mathexam.space/geometry-course/atlas/distance.html — Кратчайшее расстояние и три элемента · MathExam
- https://mathexam.space/geometry-course/atlas/homothety.html — Гомотетия: центр и коэффициент · MathExam
- https://mathexam.space/geometry-course/atlas/parallelogram.html — Параллелограмм: что дано и что следует · MathExam
- https://mathexam.space/geometry-course/atlas/vector-scale.html — Число меняет длину и направление вектора · MathExam
- https://mathexam.space/geometry-course/atlas/projections.html — Высота к гипотенузе и три подобных треугольника · MathExam
- https://mathexam.space/geometry-course/atlas/chord-angles.html — Углы и произведения отрезков · MathExam
- https://mathexam.space/geometry-course/atlas/trig-right.html — Синус и косинус: сначала выбери угол · MathExam
- https://mathexam.space/geometry-course/atlas/pythagoras.html — Пифагор и обратная проверка · MathExam
- https://mathexam.space/geometry-course/atlas/rhombus.html — Ромб, квадрат и иерархия фигур · MathExam
- https://mathexam.space/geometry-course/atlas/area-trapezoid.html — Собираем площадь трапеции · MathExam
- https://mathexam.space/geometry-course/atlas/similarity-measure.html — Дотянуться до недоступной высоты · MathExam
- https://mathexam.space/geometry-course/atlas/area-sine.html — Площадь через две стороны и угол · MathExam
- https://mathexam.space/geometry-course/atlas/trig-circle.html — Тригонометрия выходит за пределы острого угла · MathExam
- https://mathexam.space/geometry-course/atlas/inscribed.html — Вписанный угол видит дугу · MathExam
- https://mathexam.space/geometry-course/atlas/parallel-angles.html — Углы при секущей и направление лучей · MathExam
- https://mathexam.space/geometry-course/atlas/compass.html — Циркуль и линейка: создаём точные связи · MathExam
- https://mathexam.space/geometry-course/atlas/right-triangle.html — Прямоугольный треугольник: особые связи · MathExam
- https://mathexam.space/geometry-course/atlas/area-parallelogram.html — Почему работает основание на высоту · MathExam

### Экзамен/основы: навык + конкретная практика (60)
- https://mathexam.space/trainers/oge-basics/ — ПредОГЭ: арифметика, дроби и проценты по шагам | MathExam
- https://mathexam.space/trainers/oge-course/ — Курс подготовки к ОГЭ по математике: тренажёры 1-25 | MathExam
- https://mathexam.space/trainers/oge-task9-equations.html — ОГЭ, задание 9: уравнения по шагам — тренажёр | MathExam
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-plan-reading.html — Как читать план и условие · ОГЭ 1–5
- https://mathexam.space/trainers/oge-task20-equations.html — Задание 20 ОГЭ — тренажёр
- https://mathexam.space/trainers/oge-task21-word-problems.html — ОГЭ · Задание 21 · Текстовые задачи — тренажёр
- https://mathexam.space/trainers/oge-task25-geometry.html — ОГЭ · Задание 25 — геометрия повышенной сложности
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-roads-schema.html — Тренажёр ОГЭ · Задания 1–5 «Дороги» (Антоновка → Богданово)
- https://mathexam.space/trainers/oge-task15-triangles.html — ОГЭ · Задание 15 — треугольники
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-land-plots.html — Участок · тренажёр 1–5 · ОГЭ
- https://mathexam.space/trainers/oge-basics/order-of-operations.html — Порядок действий без путаницы · MathExam
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-paper-sheets.html — Форматы бумаги А0–А6 · задания 1–5 · ОГЭ
- https://mathexam.space/trainers/oge-task17-quadrilaterals.html — ОГЭ №17 — Четырёхугольники · тренажёр
- https://mathexam.space/trainers/oge-basics/rounding.html — Округление: четыре шага и упаковки · MathExam
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html — Входная диагностика ОГЭ-2027 · задания 1–5
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-tires.html — ОГЭ: задачи 1–5 про шины — тренажёр | MathExam
- https://mathexam.space/trainers/oge-task10-probability.html — ОГЭ. Задание 10: вероятность — тренажёр
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-stoves.html — Печки · тренажёр 1–5
- https://mathexam.space/trainers/oge-basics/units-area.html — Квадратные единицы без ловушек · MathExam
- https://mathexam.space/trainers/oge-task12-formulas-trainer.html — ОГЭ, задание 12 — расчёты по формулам. Тренажёр
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-map.html — ОГЭ, задания 1–5: практические задачи и диагностика | MathExam
- https://mathexam.space/oge/ — ОГЭ по математике — наглядный курс и тренажёры | MathExam
- https://mathexam.space/trainers/oge-task11-graphs-trainer.html — ОГЭ №11 — графики функций с наглядной подсказкой · MathExam
- https://mathexam.space/trainers/oge-2027-analogue-1.html — Авторский аналог демоверсии ОГЭ-2027 по математике. Вариант 1
- https://mathexam.space/trainers/oge-task6-fractions.html — ОГЭ, задание 6: действия с дробями — тренажёр | MathExam
- https://mathexam.space/vpr/ — Подготовка к ВПР по математике · 5–8 и 10 классы — MathExam
- https://mathexam.space/oge/variants/2027/ — 104 пробника ОГЭ-2027 по математике с ответами и решениями | MathExam
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-routes-checkpoint-2026.html — Проверочная работа: планы и маршруты · ОГЭ-2027
- https://mathexam.space/trainers/college-functions/ — Графики функций: пошаговый тренажёр для колледжа | MathExam
- https://mathexam.space/trainers/oge-basics/multiplication-division/long-division-from-simple-to-decimals.html — Деление уголком — спокойно, по шагам · MathExam
- https://mathexam.space/trainers/ege-baza/course/ — Числа, деньги и проценты · Базовый ЕГЭ · MathExam
- https://mathexam.space/ege-profil/ — Профильный ЕГЭ · математика — курс-навигатор
- https://mathexam.space/ege-profil/trainers/stereo/ — Стереометрия · Задание 3 ЕГЭ — линейка тренажёров
- https://mathexam.space/trainers/oge-basics/multiplication-division.html — Умножение и деление: одна семья действий · MathExam
- https://mathexam.space/trainers/oge-basics/fraction-common-denominator.html — Дроби: общий знаменатель и сложение · MathExam
- https://mathexam.space/trainers/ege-profile-vectors-trainer.html — Тренажёр · ЕГЭ профиль, задание 2 — векторы
- https://mathexam.space/trainers/ege-baza/ — Базовый ЕГЭ по математике · тренажёр по 21 заданию
- https://mathexam.space/oge/geometry/task-15-external-angle.html — ОГЭ. Задание 15 — Внешний угол треугольника | Math Exam FIPI
- https://mathexam.space/trainers/oge-basics/percentages/ — Проценты и пропорции · Математический ликбез
- https://mathexam.space/trainers/ege-profile-stereometry-3d/ — Стереометрия · Задание 3 ЕГЭ — линейка тренажёров
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-tariffs.html?v=1 — Тарифы · тренажёр 1–5 · ОГЭ
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-roads-grid.html — Дороги по клеткам · тренажёр 1–5 (ОГЭ 2026)
- https://mathexam.space/trainers/ege-t1-planimetry-generator.html — ЕГЭ · Задание 1 · Планиметрия — генератор
- https://mathexam.space/trainers/oge-task16-circle.html — ОГЭ · Задание 16 — окружность
- https://mathexam.space/trainers/oge-task23-geometry-calculations.html — ОГЭ · Задание 23 — Геометрические задачи на вычисление
- https://mathexam.space/trainers/ege-profile/yashchenko-lines-1-2.html — Задания 1 и 2 · 36 вариантов Ященко — Mathexam.space
- https://mathexam.space/trainers/oge-basics/multiplication-division/index.html — Умножение и деление: линия тренажёров · MathExam
- https://mathexam.space/trainers/oge-task8-powers-roots.html — Задание 8 ОГЭ — степени и корни
- https://mathexam.space/trainers/oge-task18-grid.html — ОГЭ №18 — Фигуры на клетчатой бумаге
- https://mathexam.space/trainers/oge-task24-proofs.html — ОГЭ · Задание 24 — задачи на доказательство
- https://mathexam.space/trainers/drobi-oge-trainer.html — Дроби · тренажёр ОГЭ · задание 6
- https://mathexam.space/trainers/oge-task7-number-line.html — Задание 7 ОГЭ. Координатная прямая — тренажёр
- https://mathexam.space/trainers/oge-task22-functions-graphs.html — ОГЭ · Задание 22 — Графики функций
- https://mathexam.space/trainers/oge-task14-progressions.html — ОГЭ №14. Прогрессии: формулы и здравый смысл
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-tariffs.html — Тарифы · тренажёр 1–5 · ОГЭ
- https://mathexam.space/trainers/ege-informatics-task15-logic-operations.html — Логические операции и законы — интерактивный тренажёр
- https://mathexam.space/trainers/oge-1-5-trainers/percent-table-trainer.html — Проценты · тренажёр · ОГЭ 1–5
- https://mathexam.space/trainers/ege-informatics-task1-graphs-trainer.html — Тренажёр · ЕГЭ Информатика · Задание 1 (графы)
- https://mathexam.space/trainers/oge-informatics-1-10-tutor.html — Тренажёр ОГЭ по информатике: задания 1–10
- https://mathexam.space/trainers/oge-1-5-trainers/practice-1-5-apartments.html — Квартира · план · задания 1–5 ОГЭ · тренажёр

### Геометрия: название теоремы + действие (69)
- https://mathexam.space/geometry-course/trainers/ch2-p2-t3-proof-base-angles.html — Углы при основании равны · доказательство
- https://mathexam.space/geometry-course/trainers/ch2-p4-t3-which-sign.html — Какой признак? · различение трёх признаков
- https://mathexam.space/geometry-course/trainers/ch2-constr-perp-bisector.html — Серединный перпендикуляр — циркуль и линейка
- https://mathexam.space/geometry-course/trainers/ch2-p3-t2-proof-asa.html — Почему точка C не может быть другой · второй признак
- https://mathexam.space/geometry-course/trainers/ch4-p2-t3-converse-iso.html — Против большего угла — большая сторона
- https://mathexam.space/geometry-course/trainers/ch4-p4-t3-construct-sss.html — Построение треугольника по трём сторонам
- https://mathexam.space/geometry-course/trainers/ch2-p3-t1-overlay-asa.html — Наложи по стороне и двум углам · второй признак
- https://mathexam.space/geometry-course/trainers/ch2-p3-t0-adjacent-opposite.html — Прилежащие и противолежащие · опорный словарь
- https://mathexam.space/geometry-course/trainers/ch4-p2-t5-triangle-inequality.html — Неравенство треугольника
- https://mathexam.space/geometry-course/trainers/ch4-p1-t5-find-angles.html — Найди углы
- https://mathexam.space/geometry-course/trainers/ch2-p1-t1-overlay-equality.html — Что значит — равные фигуры? · Наложение
- https://mathexam.space/geometry-course/trainers/ch2-p3-t3-which-sign.html — Первый или второй? · различение признаков
- https://mathexam.space/geometry-course/trainers/ch4-p2-t6-prove-inequality.html — Неравенство треугольника — доказательство
- https://mathexam.space/geometry-course/trainers/ch2-p2-t2-isosceles-intro.html — Равнобедренный треугольник · устройство фигуры
- https://mathexam.space/geometry-course/trainers/ch2-p1-t3-proof-sas.html — Почему хватает трёх элементов · доказательство первого признака
- https://mathexam.space/geometry-course/trainers/ch2-p2-t0-three-cevians.html — Медиана, биссектриса, высота · три разные линии
- https://mathexam.space/geometry-course/trainers/ch3-p1-t3-sign-lab.html — Когда прямые параллельны
- https://mathexam.space/geometry-course/trainers/ch2-constr-angle-bisector.html — Биссектриса угла — циркуль и линейка
- https://mathexam.space/geometry-course/trainers/ch3-p2-t6-direct-converse.html — Прямая и обратная теорема
- https://mathexam.space/geometry-course/trainers/ch4-p4-t1-distance-point-line.html — Расстояние от точки до прямой
- https://mathexam.space/geometry-course/trainers/ch4-p2-t4-hypotenuse-leg.html — Гипотенуза больше катета
- https://mathexam.space/geometry-course/trainers/ch2-p4-t5-quiz.html — Мини-зачёт · третий признак
- https://mathexam.space/geometry-course/trainers/ch4-p2-t7-triangle-generator.html — Неравенство треугольника — генератор
- https://mathexam.space/geometry-course/trainers/ch1-p6-t2-angle-problems.html — Задачи на смежные и вертикальные углы · генератор
- https://mathexam.space/geometry-course/trainers/ch4-p4-t2-distance-parallels.html — Расстояние между параллельными
- https://mathexam.space/geometry-course/trainers/ch4-p3-t4-median-to-hypotenuse.html — Медиана к гипотенузе
- https://mathexam.space/geometry-course/trainers/ch4-p1-t6-quiz.html — Зачёт §1
- https://mathexam.space/geometry-course/trainers/ch2-p2-t4-three-in-one.html — Биссектриса = медиана = высота · равнобедренный
- https://mathexam.space/geometry-course/trainers/ch4-p2-t8-quiz.html — Зачёт §2
- https://mathexam.space/geometry-course/trainers/ch4-p1-t1-angle-sum-lab.html — Сумма углов треугольника
- https://mathexam.space/geometry-course/trainers/ch4-p3-t6-which-sign.html — Признаки равенства прямоугольных треугольников
- https://mathexam.space/geometry-course/trainers/ch2-p1-t2-overlay-sas.html — Наложи треугольник · путь к первому признаку
- https://mathexam.space/geometry-course/trainers/ch2-p2-t6-quiz.html — Мини-зачёт · медианы, биссектрисы, высоты
- https://mathexam.space/geometry-course/trainers/ch4-p3-t2-leg-against-30.html — Катет против угла в 30°
- https://mathexam.space/geometry-course/trainers/ch4-p1-t3-exterior-angle.html — Внешний угол треугольника
- https://mathexam.space/geometry-course/trainers/ch2-constr-perpendicular-point.html — Перпендикуляр к прямой через точку — циркуль и линейка
- https://mathexam.space/geometry-course/trainers/ch4-p2-t2-proof-side-angle.html — Против большей стороны — больший угол
- https://mathexam.space/geometry-course/trainers/ch2-p3-t5-quiz.html — Мини-зачёт · второй признак
- https://mathexam.space/geometry-course/trainers/ch4-p3-t7-hyp-leg-congruence.html — Признак по гипотенузе и катету (HL)
- https://mathexam.space/geometry-course/trainers/ch4-p3-t8-generator.html — Расчёты в прямоугольном треугольнике — генератор §3
- https://mathexam.space/geometry-course/trainers/ch2-p1-t4-find-equal.html — Первый признак равенства треугольников: задачи по чертежу · MathExam
- https://mathexam.space/geometry-course/trainers/ch1-p6-t1-adjacent-vertical.html — Смежные и вертикальные углы · лаборатория и доказательство
- https://mathexam.space/geometry-course/trainers/ch2-p1-t5-quiz.html — Зачёт по параграфу · первый признак равенства треугольников
- https://mathexam.space/geometry-course/trainers/ch3-p2-t1-parallel-axiom.html — Через точку — одна параллель
- https://mathexam.space/geometry-course/trainers/ch3-p1-t1-crossing-parallel.html — Пересекающиеся и параллельные прямые
- https://mathexam.space/geometry-course/trainers/ch3-p1-t7-find-equal.html — Докажи, что a ∥ b
- https://mathexam.space/geometry-course/trainers/ch1-p6-t3-two-perpendiculars.html — Два перпендикуляра к одной прямой · перегибание и доказательство от противного
- https://mathexam.space/geometry-course/trainers/ch2-p4-t1-overlay-sss.html — Наложи по трём сторонам · третий признак
- https://mathexam.space/geometry-course/trainers/ch4-p3-t9-quiz.html — Зачёт по §3 — прямоугольный треугольник
- https://mathexam.space/geometry-course/trainers/ch4-p3-t1-two-acute-angles.html — Два острых угла прямоугольного треугольника
- https://mathexam.space/geometry-course/trainers/ch4-p4-t4-construct-two-sides-angle.html — Треугольник по двум сторонам и углу
- https://mathexam.space/geometry-course/trainers/ch4-p3-t5-median-converse.html — Медиана-половина — значит прямоугольный
- https://mathexam.space/geometry-course/trainers/ch2-p2-t1-perp-fold.html — Перпендикуляр складыванием · из точки к прямой
- https://mathexam.space/geometry-course/trainers/ch3-p1-t2-eight-angles.html — Восемь углов при секущей
- https://mathexam.space/geometry-course/trainers/ch1-p3-t2-fold-imprint.html — Перегибание и отпечаток · лаборатория приёма
- https://mathexam.space/geometry-course/trainers/ch3-p1-t4-proof-sign.html — Почему признак работает
- https://mathexam.space/geometry-course/trainers/ch2-constr-copy-angle.html — Угол, равный данному — циркуль и линейка
- https://mathexam.space/geometry-course/trainers/ch2-p3-t4-find-equal-asa.html — Найди равные треугольники · задачи по чертежу
- https://mathexam.space/geometry-course/trainers/ch3-p1-t5-two-more-signs.html — Ещё два признака
- https://mathexam.space/geometry-course/trainers/ch2-p4-t2-proof-sss.html — Доказательство третьего признака · конструктор
- https://mathexam.space/geometry-course/trainers/ch3-p2-t5-properties-2-3.html — Свойства 2 и 3: соответственные и односторонние
- https://mathexam.space/geometry-course/trainers/ch3-p1-t6-practical.html — Угольник и линейка
- https://mathexam.space/geometry-course/trainers/ch2-p2-t5-find-equal-iso.html — Равнобедренный в задачах · найди равные
- https://mathexam.space/geometry-course/trainers/ch2-p4-t0-rigidity.html — Почему хватает трёх сторон · жёсткость треугольника
- https://mathexam.space/geometry-course/trainers/ch4-p3-t3-half-means-30.html — Половина гипотенузы — значит 30°
- https://mathexam.space/geometry-course/trainers/ch4-p2-t1-side-angle-lab.html — Сторона ↔ угол
- https://mathexam.space/geometry-course/trainers/ch3-p2-t4-property-alt-angles.html — Свойство 1: накрест лежащие углы
- https://mathexam.space/geometry-course/trainers/ch4-p1-t4-triangle-types.html — Виды треугольников
- https://mathexam.space/geometry-course/trainers/ch2-p4-t4-find-equal-sss.html — Найди равные по трём сторонам · задачи по чертежу

### Пилот: изменён в этой ветке (7)
- https://mathexam.space/geometry-course/trainers/ch4-p1-t2-proof-angle-sum.html — Почему сумма углов равна 180°
- https://mathexam.space/geometry-course/textbook/ — Курс к учебнику Атанасяна · Геометрия 7–9
- https://mathexam.space/topics/delenie-ugolkom/ — Деление столбиком (уголком): объяснение и тренажёр | MathExam
- https://mathexam.space/topics/lineynye-uravneniya/ — Линейные уравнения по шагам: тренажёр ОГЭ №9 | MathExam
- https://mathexam.space/topics/procenty/ — Задачи на проценты через пропорции: 3 типа | MathExam
- https://mathexam.space/topics/obyknovennye-drobi/ — Обыкновенные дроби: действия и тренажёры ОГЭ №6 | MathExam
- https://mathexam.space/topics/oge-geometriya/ — Геометрия ОГЭ: задания 15–19 и разборы | MathExam 

### Учебник: класс + тема/номер + авторский пример (4)
- https://mathexam.space/stereo-course/textbook/ — Курс к учебнику Атанасяна · геометрия 10–11
- https://mathexam.space/courses/ — Курсы математики: школьные темы и экзамены | MathExam
- https://mathexam.space/geometry-merzlyak/ — Геометрия 7–9 классов по Мерзляку: тренажёры | MathExam
- https://mathexam.space/geometry-pogorelov/ — Геометрия 7–9 классов по Погорелову: тренажёры | MathExam

### Статья/педагог: точный заголовок + пример материала (5)
- https://mathexam.space/pedagogam/ — Педагогам — готовые материалы и тренажёры по математике | MathExam
- https://mathexam.space/pedagogam/kak-skachat-i-adaptirovat-trenazher/ — Как скачать и адаптировать интерактивный тренажёр | Mathexam.space
- https://mathexam.space/articles/stroynost-kursa-geometrii/ — Стройность школьной планиметрии: Атанасян, Погорелов, Мерзляк | MathExam
- https://mathexam.space/articles/pedagogicheskiy-webcoding/ — Педагогический веб-кодинг: зачем учителю интерактивные тренажёры | Mathexam.space
- https://mathexam.space/articles/ — Статьи для педагогов | MathExam

### Проверить намерение: служебная/скачиваемая страница (9)
- https://mathexam.space/trainers/ege-profile-vectors-homework.pdf — Домашняя работа по векторам
- https://mathexam.space/trainers/mcko-linejka-4-variants.pdf — (anonymous)
- https://mathexam.space/trainers/trainer-board.html — Тренажёр + цифровая доска | MathExam
- https://mathexam.space/trainers/pitosha-python-classwork.pdf — Питоша Python: работа на уроке
- https://mathexam.space/downloads/trainers/geometry-course/geometry-course.html — Геометрия 7 класс — интерактивный курс с тренажёрами | MathExam
- https://mathexam.space/downloads/trainers/geometry-course/geometry-course-deepseek-prompt.md — (нет заголовка)
- https://mathexam.space/geometry-course/teacher.html — Геометрия 7 класс — панель учителя
- https://mathexam.space/downloads/trainers/mcko-linejka/mcko-linejka-deepseek-prompt.md — (нет заголовка)
- https://mathexam.space/downloads/trainers/mcko-linejka/mcko-linejka.html — Линейка МЦКО — ежедневные задания по математике, 6 класс | MathExam

## Итерация 2: обещание должно выполняться
- CI первоначального PR выявил нарушения сохранности источников, слишком высокий первый экран и точный allowlist скриптов SEO. Семь тренажёров и проверенный учебниковый runtime Атанасяна восстановлены до исходных blob SHA; действующая навигация остаётся. Для Атанасяна используется отдельная компактная добровольная модель только на корне, заголовок источника оставлен без изменений до повторной проверки.
- Дроби: видимые границы при неверном разрезе, НОК, приведение обеих дробей, сложение, три примера. Деление: семь шагов с обновляющейся записью уголком, три примера. Проценты: 100 клеток, самостоятельная цена после скидки, разбор типичной ошибки. Уравнения: выбор операции и объяснение неверного действия. Геометрия: гипотеза, изменение чертежа, сборка углов, переход к доказательству.
- Точные старые заголовки/метаданные защищённого источника не переписывать без новой методической рецензии. SEO-check расширен только на один конкретный отложенный JS в пяти статьях, остальные проверки не ослаблены. Нужен новый CI и проверка реальных взаимодействий; Claude не вызван.
