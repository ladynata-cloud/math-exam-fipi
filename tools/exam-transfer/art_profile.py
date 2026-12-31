"""Чертежи и схемы к 19 главам профильного ЕГЭ. Координаты в системе Drawing."""

from math import atan2, degrees, sqrt

from diagram import BLUE, GREEN, INK, LIGHT, MINT, PEACH, RUST, WHITE, Drawing


def _axes(d, origin, left, right, bottom, top):
    x, y = origin
    d.arrow(left, y, right, y, INK, 2.3)
    d.arrow(x, bottom, x, top, INK, 2.3)


def _curve(d, x0, x1, screen, func, color=GREEN, width=4):
    xs = [x0 + (x1 - x0) * i / 150 for i in range(151)]
    d.path([screen(x, func(x)) for x in xs], color, width)


def _triangle(question=False):
    d = Drawing(
        "У треугольника ABC основание BC равно 12 см, стороны AB и AC равны 10 и 14 см."
        if question
        else "Медиана AD делит основание на две равные части. Площади равны. "
        "В разности периметров остаётся только разность двух боковых сторон."
    )
    # Проекция AB на BC равна 2 см, высота равна √96 см.
    x = 192 if question else 56
    a, b, c = (x + 36, 208 - 18 * sqrt(96)), (x, 208), (x + 216, 208)
    if not question:
        m = (x + 108, 208)
        d.poly([a, b, m], None, fill=MINT)
        d.poly([a, m, c], None, fill=PEACH)
        d.path([a, m], GREEN, 4)
        for dx in (54, 162):
            d.line(x + dx - 3, 201, x + dx + 3, 215)
        d.text(m[0], 234, "D", 23, GREEN, True)
        d.text(436, 55, "Равные площади", 24, GREEN, True)
        d.text(436, 91, "BD = DC = 6", 23)
        d.line(319, 119, 554, 119, LIGHT, 2)
        d.text(436, 161, "Периметры", 24, RUST, True)
        d.text(436, 199, "14 − 10 = 4 см", 24)
    else:
        d.text(x + 108, 235, "12", 25, GREEN, True)
    d.poly([a, b, c], INK)
    d.text(a[0] - 19, 35, "A", 23)
    d.text(b[0] - 19, 217, "B", 23)
    d.text(c[0] + 19, 217, "C", 23)
    d.text(x - 10, 123, "10", 24, GREEN, True)
    d.text(x + 147, 107, "14", 24, GREEN, True)
    return d


def _turn(question=False):
    d = Drawing(
        "Маршрут из точки A через точку B к точке C. Сторона клетки равна единице."
        if question
        else "Для внутреннего угла обе стрелки выходят из B. Угол между BA и BC тупой."
    )
    d.grid(84, 49, 12, 4, 36)
    a, b, c = (156, 49), (264, 193), (444, 193)
    d.arrow(*b, *c, GREEN, 5, 17)
    if question:
        d.arrow(*a, *b, RUST, 5, 17)
    else:
        d.arrow(*b, *a, RUST, 5, 17)
        d.arc(*b, 43, 0, degrees(atan2(4, -3)), BLUE, 4)
        d.text(398, 97, "cos ∠ABC", 25, BLUE, True)
        d.text(398, 133, "−15/25 = −3/5", 24, BLUE)
    d.text(154, 32, "A(−2; 3)", 23)
    d.text(264, 228, "B(1; −1)", 23)
    d.text(446, 228, "C(6; −1)", 23)
    return d


def _pyramid():
    d = Drawing(
        "Сечение параллельно основанию. От вершины до сечения осталось две трети "
        "каждого бокового ребра и восемь двадцать седьмых объёма."
    )
    s, a, b, c = (164, 22), (37, 188), (176, 223), (303, 181)
    # Любая точка сечения на ребре лежит на двух третях пути от вершины.
    cuts = [tuple((u + 2 * v) / 3 for u, v in zip(s, p)) for p in (a, b, c)]
    e, f, g = cuts
    d.poly([s, e, f, g], None, fill=MINT)
    d.poly([e, f, g], None, fill=PEACH)
    d.path([a, c], BLUE, 2.3, dash=True)
    d.path([e, g], RUST, 2.5, dash=True)
    d.poly([s, a, b, c], INK)
    d.path([s, b])
    d.path([e, f, g], RUST, 4)
    d.text(65, 75, "2 доли", 22, GREEN, True)
    d.text(37, 157, "1", 22, GREEN, True)
    d.text(454, 60, "Доля ребра", 24, GREEN, True)
    d.text(454, 98, "2/(2 + 1) = 2/3")
    d.line(334, 124, 573, 124, LIGHT, 2)
    d.text(454, 163, "Объём", 24, GREEN, True)
    d.text(454, 201, "216 · (2/3)³ = 64 см³", 23)
    return d


def _cards():
    d = Drawing(
        "Восемь разных карточек. Подходят пять с числами 1, 2, 3, 4 и 6. "
        "Карточек с семёркой две."
    )
    d.text(300, 38, "Какие числа делят 24?", 25, INK, True)
    for i, value in enumerate((1, 2, 3, 4, 5, 6, 7, 7)):
        x = 62 + i * 68
        divides = 24 % value == 0
        d.box(
            x - 28,
            62,
            56,
            79,
            GREEN if divides else INK,
            2.5,
            MINT if divides else WHITE,
        )
        d.text(x, 112, value, 30, GREEN if divides else INK, True)
        if divides:
            d.path([(x - 9, 160), (x - 2, 167), (x + 10, 153)], GREEN, 4)
    d.path([(444, 153), (444, 165), (564, 165), (564, 153)], RUST)
    d.text(504, 203, "2 карточки", 22, RUST)
    d.text(201, 211, "5 из 8", 28, GREEN, True)
    return d


def _defects():
    d = Drawing(
        "Из 1000 втулок станок А изготовил 600, станок Б изготовил 400. "
        "Забраковано 12 втулок от А и 20 от Б. Среди 32 забракованных выделяем 12."
    )
    for x, s in [(66, "Всего"), (233, "Станок"), (410, "Брак")]:
        d.text(x, 36, s, 22, INK, True)
    d.text(65, 136, "1000", 26, INK, True)
    for y, label, percent, quantity, col in [
        (77, "А   600", "2 %", 12, GREEN),
        (177, "Б   400", "5 %", 20, BLUE),
    ]:
        d.arrow(112, 126, 165, y, col)
        d.box(176, y - 24, 109, 48, col, 2.3, MINT if col == GREEN else WHITE)
        d.text(231, y + 8, label, 23, col, True)
        d.text(333, y - 10, percent, 21, col)
        d.arrow(297, y, 373, y, col)
        d.text(410, y + 8, quantity, 26, col, True)
        d.line(442, y, 462, y, INK, 2.5)
    d.line(462, 77, 462, 177, INK, 2.5)
    d.arrow(462, 127, 501, 127, INK, 2.5)
    d.text(542, 136, "32", 27, INK, True)
    d.text(300, 229, "Доля станка А среди брака равна 12/32", 23, GREEN, True)
    return d


def _domains():
    d = Drawing(
        "В сумме логарифмов нужны два положительных множителя, подходит только 3. "
        "Под единым логарифмом положительное произведение получается и при минус двух."
    )
    d.text(300, 32, "Какие корни допустимы?", 24, INK, True)
    for y, first, second in [
        (77, "Сумма", "логарифмов"),
        (174, "Логарифм", "произведения"),
    ]:
        d.text(104, y - 8, first, 22, INK, True)
        d.text(104, y + 21, second, 22, INK, True)
        d.arrow(212, y, 575, y, INK, 2.4)
        d.arrow(459, y, 575, y, GREEN, 5, 13)
        d.dot(459, y, GREEN, 6, True)
        d.dot(507, y, GREEN, 7)
        for x, label in [(267, "−2"), (315, "−1"), (459, "2"), (507, "3")]:
            d.text(x, y + 36, label, 22)
    d.line(315, 67, 315, 87, INK, 2.5)
    d.line(260, 70, 274, 84, RUST, 4)
    d.line(260, 84, 274, 70, RUST, 4)
    d.arrow(315, 174, 212, 174, GREEN, 5, 13)
    d.dot(315, 174, GREEN, 6, True)
    d.dot(267, 174, GREEN, 7)
    return d


def _square():
    d = Drawing(
        "В квадрате разности два слагаемых равны минус синус альфа на косинус альфа. "
        "Вместе они дают минус синус двойного угла."
    )
    for x, name in [(234, "sin α"), (448, "−cos α")]:
        d.text(x, 36, name, 24, INK, True)
    for y, name in [(85, "sin α"), (145, "−cos α")]:
        d.text(69, y + 8, name, 23, INK, True)
    for col, row, name in [
        (0, 0, "sin² α"),
        (1, 0, "−sin α cos α"),
        (0, 1, "−sin α cos α"),
        (1, 1, "cos² α"),
    ]:
        x, y = 234 + 214 * col, 85 + 60 * row
        crossed = col != row
        d.box(x - 107, y - 30, 214, 60, INK, 2, PEACH if crossed else WHITE)
        d.text(x, y + 8, name, 23, RUST if crossed else INK, crossed)
    d.text(300, 220, "−2 sin α cos α = −sin(2α)", 26, RUST, True)
    return d


def _tangent(question=False):
    d = Drawing(
        "Прямая через точки P(−1; 4) и Q(2; −2). Точка касания P."
        if question
        else "На графике производной точка P даёт значение f′(−1) = 4. "
        "Наклон касательной равен минус двум."
    )

    # Масштаб одинаков по обеим осям, чтобы угол наклона не искажался.
    def screen(x, y):
        return 291 + 24 * x, 151 - 24 * y

    p, q = screen(-1, 4), screen(2, -2)
    _axes(d, screen(0, 0), 94, 512, 226, 15)
    d.text(528, 158, "x", 23)
    d.text(313, 34, "y", 23)
    if question:
        d.text(274, 177, "0", 19)
    d.path([screen(-1.7, 5.4), screen(2.65, -3.3)], GREEN, 4)
    d.dot(*p, RUST, 6)
    d.dot(*q, GREEN, 6)
    if question:
        d.text(198, 54, "P(−1; 4)", 23, RUST, True)
        d.text(416, 210, "Q(2; −2)", 23, GREEN, True)
    else:
        d.line(p[0], p[1], p[0], 151, RUST, 2.3, True)
        d.line(p[0], p[1], 291, p[1], RUST, 3)
        d.text(262, 180, "−1", 21, RUST, True)
        d.text(311, 62, "4", 23, RUST, True)
        d.text(241, 52, "P", 22, RUST, True)
        d.text(136, 100, "f′(−1) = 4", 26, RUST, True)
        d.text(442, 109, "Наклон −2", 23, GREEN, True)
        d.text(365, 212, "Q", 22, GREEN, True)
    return d


def _height():
    d = Drawing(
        "График высоты пересекает уровень 15 метров при t = 1 и t = 3. "
        "Время от первого до второго пересечения равно двум секундам."
    )

    def screen(t, h):
        return 72 + 111 * t, 194 - 8 * h

    _axes(d, screen(0, 0), 52, 557, 203, 16)
    d.text(39, 31, "h, м", 21)
    d.text(562, 222, "t, с", 21)
    d.line(72, 74, 524, 74, RUST, 2.5, True)
    d.text(45, 82, "15", 22, RUST, True)
    _curve(d, 0, 4, screen, lambda t: 20 * t - 5 * t * t)
    d.line(183, 194, 405, 194, RUST, 6)
    for t in (0, 1, 3, 4):
        x, y = screen(t, 15)
        d.text(x, 227, t, 22)
        if t in (1, 3):
            d.line(x, y, x, 194, RUST, 2.5, True)
            d.dot(x, y, RUST, 5)
            d.dot(x, 194, RUST, 4)
    d.text(294, 143, "3 − 1 = 2 с", 25, RUST, True)
    return d


def _solution():
    d = Drawing(
        "Масса всего раствора после долива прежняя. "
        "За каждую замену масса соли уменьшается до четырёх пятых. "
        "Сначала было 10 килограммов соли, затем 8 и в конце 6,4."
    )
    d.text(300, 34, "Сколько соли в 40 кг раствора", 24, INK, True)
    for i, (label, weight, mass) in enumerate(
        [
            ("Вначале", 10, "10 кг"),
            ("1-я замена", 8, "8 кг"),
            ("2-я замена", 6.4, "6,4 кг"),
        ]
    ):
        y = 59 + 62 * i
        d.text(151, y + 26, label, 22, INK, False, "end")
        d.box(170, y, 310, 37, LIGHT, 2, WHITE)
        d.box(170, y, 31 * weight, 37, GREEN, 2.5, MINT)
        d.text(534, y + 26, mass, 23, GREEN, True)
    return d


def _parabola(question=False):
    d = Drawing(
        "График параболы с отмеченной точкой (4; 3)."
        if question
        else "У прямой и параболы две общие точки, (1; −3) и (4; 3). "
        "При x = 3 на параболе y = −3, а на прямой y = 1."
    )

    def screen(x, y):
        return 144 + 78 * x, 107 - 18 * y

    _axes(d, screen(0, 0), 53, 559, 225, 15)
    d.text(169, 30, "y", 21)
    d.text(574, 113, "x", 21)
    d.text(129, 131, "0", 18)
    _curve(d, -0.22, 4.22, screen, lambda x: 2 * (x - 2) ** 2 - 5)
    if question:
        for t in (1, 2, 3, 4):
            d.line(144 + 78 * t, 102, 144 + 78 * t, 112, width=2)
        d.text(300, 136, "2", 20)
        d.dot(*screen(4, 3), GREEN, 6)
        d.text(511, 59, "(4; 3)", 23, GREEN, True)
    else:
        d.path([screen(-0.6, -6.2), screen(4.85, 4.7)], RUST, 3.5)
        d.dot(*screen(1, -3), RUST, 6)
        d.dot(*screen(4, 3), RUST, 6)
        d.text(214, 221, "(1; −3)", 23, RUST, True)
        d.text(515, 75, "(4; 3)", 23, RUST, True)
        d.path([screen(3, -3), screen(3, 1)], BLUE, 2, dash=True)
        d.dot(*screen(3, -3), GREEN, 4)
        d.text(446, 174, "(3; −3)", 21, GREEN)
    return d


def _maxima():
    d = Drawing(
        "На отрезке от −2 до 5 горизонталь y = 21 касается графика при x = −1 "
        "и встречает его снова при x = 5. Это две точки наибольшего значения."
    )

    def screen(x, y):
        return 184 + 68 * x, 148 - 5 * y

    _axes(d, screen(0, 0), 23, 575, 233, 15)
    d.text(158, 26, "y", 19)
    d.text(575, 176, "x", 21)
    d.text(167, 172, "0", 19)
    d.line(40, 43, 543, 43, RUST, 2.5, True)
    _curve(d, -2, 5, screen, lambda x: x**3 - 3 * x**2 - 9 * x + 16)
    for t, y in [(-2, 14), (-1, 21), (3, -11), (5, 21)]:
        px, py = screen(t, y)
        col = RUST if y == 21 else GREEN
        d.line(px, py, px, 148, col, 2, True)
        d.dot(px, py, col, 5)
        d.text(px, 132 if t == 3 else 177, str(t).replace("-", "−"), 22, col, True)
    d.text(358, 31, "f(−1) = f(5) = 21", 24, RUST, True)
    return d


def _angles():
    d = Drawing(
        "На отрезке от π/2 до 5π/2 три корня от косинуса и два от синуса. "
        "Включённые концы отрезка отличаются на один оборот."
    )
    # Один шаг шкалы соответствует π/6, включая оба конца отрезка.
    d.path([(60, 69), (60, 51), (540, 51), (540, 69)], RUST, 2.5)
    d.text(300, 36, "Один оборот · 2π", 23, RUST, True)
    d.arrow(23, 124, 578, 124, INK, 2.5)
    d.line(60, 124, 540, 124, INK, 4)
    for i in range(13):
        d.line(60 + 40 * i, 116, 60 + 40 * i, 132, INK, 2)
    for x, value in [(60, "π/2"), (300, "3π/2"), (540, "5π/2")]:
        d.dot(x, 124, RUST, 7)
        d.text(x, 102, value, 23, RUST, True)
    for x, value in [(140, "5π/6"), (460, "13π/6")]:
        d.poly([(x - 10, 124), (x, 114), (x + 10, 124), (x, 134)], GREEN, 2, GREEN)
        d.text(x, 168, value, 23, GREEN, True)
    d.dot(100, 212, RUST, 7)
    d.text(123, 220, "cos x = 0", 22, INK, False, "start")
    d.poly([(309, 212), (319, 202), (329, 212), (319, 222)], GREEN, 2, GREEN)
    d.text(342, 220, "sin x = 1/2", 22, INK, False, "start")
    return d


def _box_solid():
    d = Drawing(
        "Прямоугольный параллелепипед ABCDA₁B₁C₁D₁. "
        "Выделено сечение через AC и боковое ребро CC₁. В основании проведена BD."
    )
    # Схематическая параллельная проекция. Размеры меняются на втором шаге.
    a, b, c, e = (174, 207), (329, 207), (411, 135), (256, 135)
    u, v, w, z = [(x, y - 101) for x, y in (a, b, c, e)]
    d.poly([a, c, w, u], GREEN, 2.5, MINT)
    d.path([a, e, c], INK, 2.2, dash=True)
    d.path([e, z], INK, 2.2, dash=True)
    d.path([e, b], RUST, 3, dash=True)
    d.poly([a, b, c, w, z, u])
    d.path([u, v, w])
    d.path([b, v])
    d.path([a, c], GREEN, 3)
    d.path([u, w], GREEN, 3)
    # Ортогональность ребра основанию и прямой угол основания.
    d.right(a, u, v, (13, 19), projection=True)
    d.right(u, v, w, (20, 14), projection=True)
    for pos, name in [
        ((155, 220), "A"),
        ((329, 235), "B"),
        ((431, 145), "C"),
        ((236, 130), "D"),
        ((144, 110), "A₁"),
        ((305, 128), "B₁"),
        ((438, 40), "C₁"),
        ((228, 35), "D₁"),
    ]:
        d.text(*pos, name, 23, INK, True)
    return d


def _plane_distance():
    d = Drawing(
        "Вид на основание сверху. Перпендикуляр BH идёт из B к диагонали AC. "
        "При сторонах 8 и 6 длина AC равна 10, а BH равно 4,8."
    )
    a, b, c, e = (52, 202), (276, 202), (276, 34), (52, 34)
    h = (52 + 224 * 0.64, 202 - 168 * 0.64)
    d.poly([a, b, c], None, fill=MINT)
    d.poly([a, b, c, e], INK)
    for p, o, q in [(e, a, b), (a, b, c), (b, c, e), (c, e, a)]:
        d.right(p, o, q, 14)
    d.path([a, c], GREEN, 4)
    d.path([b, h], RUST, 4)
    d.right(c, h, b, 14, RUST)
    for pos, name in [
        ((32, 214), "A"),
        ((295, 222), "B"),
        ((295, 36), "C"),
        ((32, 36), "D"),
    ]:
        d.text(*pos, name, 23)
    d.text(h[0] - 11, h[1] - 13, "H", 22, RUST, True)
    d.text(164, 231, "8", 22)
    d.text(298, 126, "6", 22)
    d.text(451, 54, "Вид сверху", 24, GREEN, True)
    d.text(451, 107, "AC = 10", 25)
    d.text(451, 150, "BH ⊥ AC", 25)
    d.text(451, 201, "BH = 48/10 = 4,8", 24, RUST, True)
    return d


def _log_ranges():
    d = Drawing(
        "Дробь положительна левее −3 и правее 1. Не больше половины она от −3 "
        "до 5, исключая −3. Пересечение условий даёт промежуток (1; 5]."
    )
    marks = [(242, "−3"), (378, "1"), (514, "5")]
    for x, label in marks:
        d.text(x, 32, label, 22, INK, True)
        d.line(x, 46, x, 225, LIGHT, 2.5, True)
    for y, label in [(66, "Дробь > 0"), (137, "Дробь ≤ 1/2"), (207, "Пересечение")]:
        d.text(18, y + 8, label, 22, INK, True, "start")
        d.arrow(207, y, 576, y, INK, 2.3)
    d.arrow(242, 66, 207, 66, BLUE, 5, 13)
    d.arrow(378, 66, 576, 66, BLUE, 5, 13)
    d.dot(242, 66, BLUE, 7, True)
    d.dot(378, 66, BLUE, 7, True)
    d.line(242, 137, 514, 137, RUST, 5)
    d.dot(242, 137, RUST, 7, True)
    d.dot(514, 137, RUST, 7)
    d.line(378, 207, 514, 207, GREEN, 6)
    d.dot(378, 207, GREEN, 7, True)
    d.dot(514, 207, GREEN, 7)
    return d


def _loan(question=False):
    d = Drawing(
        "Кредит 993 тысячи рублей. Три года подряд перед каждым ежегодным платежом "
        "банк начисляет 10 процентов на оставшуюся сумму."
        if question
        else "В каждом платеже 399,3 тысячи рублей. На проценты идут 99,3, затем 69,3 и 36,3. "
        "На уменьшение долга идут 300, затем 330 и 363 тысячи рублей."
    )
    if question:
        d.text(300, 42, "Срок кредита · 3 года", 26, INK, True)
        d.arrow(48, 135, 555, 135, INK, 3)
        for i, x in enumerate((67, 222, 377, 532)):
            d.dot(x, 135, GREEN, 6)
            if i == 0:
                d.text(x, 181, "993", 24, GREEN, True)
                d.text(x, 209, "тыс. руб.", 21, GREEN)
            else:
                d.text(x - 77.5, 109, "+10 %", 23, RUST, True)
                d.text(x, 181, f"Платёж {i}", 21, GREEN, True)
        return d

    def striped(x, y, w, h):
        d.box(x, y, w, h, RUST, 2, PEACH)
        for start in range(9, int(w + h) - 2, 10):
            d.line(
                x + max(0, start - h),
                y + min(start, h),
                x + min(w, start),
                y + max(start - w, 0),
                RUST,
                1.5,
            )

    d.text(300, 34, "Каждый платёж · 399,3 тыс. руб.", 24, INK, True)
    for i, (principal, interest) in enumerate(
        ((300, "99,3"), (330, "69,3"), (363, "36,3"))
    ):
        y = 52 + 47 * i
        x = 105 + principal
        d.text(19, y + 25, f"{i + 1}-й", 22, INK, False, "start")
        d.box(105, y, principal, 35, GREEN, 2, MINT)
        striped(x, y, 399.3 - principal, 35)
        d.text(105 + principal / 2, y + 25, principal, 22, INK, True)
        d.text(548, y + 25, interest, 22, RUST, True)
    d.box(76, 207, 24, 21, GREEN, 2, MINT)
    d.text(112, 226, "Основной долг", 22, INK, False, "start")
    striped(362, 207, 24, 21)
    d.text(398, 226, "Проценты", 22, INK, False, "start")
    return d


def _similarity():
    d = Drawing(
        "После перемещения E отношения AD к AB и AE к AC равны одной трети. "
        "Треугольники ADE и ABC подобны, отрезки DE и BC параллельны."
    )
    # Берём допустимый угол при A в 60 градусов. Длина единицы на рисунке 16.
    a, b, c = (44, 200), (332, 200), (140, 200 - 96 * sqrt(3))
    p, q = (140, 200), (76, 200 - 32 * sqrt(3))
    d.poly([a, p, q], None, fill=MINT)
    d.poly([a, b, c])
    d.path([p, q], GREEN, 4)
    d.path([c, b], GREEN, 4)
    d.text(25, 214, "A")
    d.text(354, 214, "B")
    d.text(118, 34, "C")
    d.text(140, 231, "D", 22, GREEN, True)
    d.text(54, 138, "E", 22, GREEN, True)
    d.text(92, 227, "6", 22)
    d.text(36, 168, "4", 22)
    d.text(453, 59, "AD/AB = 6/18", 23)
    d.text(453, 106, "AE/AC = 4/12", 23)
    d.line(336, 134, 572, 134, LIGHT, 2)
    d.text(453, 175, "DE/BC = 1/3", 24, GREEN, True)
    return d


def _parameter():
    d = Drawing(
        "При t = |x| график y = t² − 6t + 5 встречает прямую y = 5 в точках "
        "с абсциссами 0 и 6. Первой соответствует один корень, второй два."
    )

    def screen(t, y):
        return 88 + 69 * t, 117 - 14 * y

    _axes(d, screen(0, 0), 57, 560, 185, 16)
    d.text(66, 27, "y", 21)
    d.text(574, 124, "t", 21)
    d.line(64, 47, 550, 47, RUST, 3)
    d.text(294, 34, "a = 5", 25, RUST, True)
    _curve(d, 0, 6.22, screen, lambda t: t * t - 6 * t + 5)
    d.dot(*screen(0, 5), RUST, 6)
    d.dot(*screen(6, 5), RUST, 6)
    d.line(502, 47, 502, 117, RUST, 2.5, True)
    d.text(68, 138, "0", 21)
    d.text(502, 146, "6", 22)
    d.text(142, 221, "t = 0  →  x = 0", 23, BLUE, True)
    d.text(446, 221, "t = 6  →  x = ±6", 23, BLUE, True)
    return d


def _residues():
    d = Drawing(
        "Остатки 1 и 7, 2 и 6, 3 и 5 образуют несовместимые пары. "
        "Из каждой пары можно взять один класс целиком. Из классов 0 и 4 только по одному числу."
    )
    d.text(176, 35, "Один из двух классов", 22, INK, True)
    d.text(473, 35, "Особые остатки", 22, INK, True)
    d.line(345, 20, 345, 180, LIGHT, 2)
    for i in range(1, 4):
        x = 78 + (i - 1) * 98
        d.line(x, 80, x, 147, RUST, 3)
        d.circle(x, 80, 23, GREEN, 2.5, MINT)
        d.circle(x, 147, 23, INK, 2.5, WHITE)
        d.text(x, 88, i, 23, GREEN, True)
        d.text(x, 155, 8 - i, 23)
    for x, value in [(420, 0), (521, 4)]:
        d.circle(x, 80, 23, RUST, 2.5, PEACH)
        d.text(x, 88, value, 23, RUST, True)
    d.text(471, 147, "по одному", 22, RUST)
    d.text(300, 218, "4 + 4 + 4 + 1 + 1 = 14", 26, GREEN, True)
    return d


def figures():
    numbered = (
        _triangle,
        _turn,
        _pyramid,
        _cards,
        _defects,
        _domains,
        _square,
        _tangent,
        _height,
        _solution,
        _parabola,
        _maxima,
        _angles,
        _plane_distance,
        _log_ranges,
        _loan,
        _similarity,
        _parameter,
        _residues,
    )
    result = {f"profile-{n}": make() for n, make in enumerate(numbered, 1)}
    for n in (1, 2, 8, 11, 16):
        result[f"profile-{n}-q"] = numbered[n - 1](question=True)
    result["profile-14-q"] = _box_solid()
    return result
