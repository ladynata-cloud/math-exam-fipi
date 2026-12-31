"""Draw the road map, mathematical arguments and original figures for the OGE booklet."""

from math import cos, radians, sin, sqrt

from diagram import BLUE, GREEN, INK, LIGHT, MINT, PALE, PEACH, RUST, WHITE, Drawing


def _label(d, x, y, s, color=INK):
    d.text(x, y, s, 22, color, True)


def _paper(d, x, y, w, h, fill=PALE):
    d.box(x, y, w, h, None, 0, fill)


def _map(named):
    if named:
        description = (
            "Шоссе идёт от музея вправо мимо почты и поворачивает вверх к школе. "
            "Из музея и от почты к школе идут прямые грунтовки. Сторона клетки соответствует 1,5 км."
        )
    else:
        description = (
            "На квадратной сетке слева направо стоят пункты 3, 2 и 4, над пунктом 4 расположен пункт 1. "
            "Сплошная линия обозначает шоссе, штриховая обозначает грунтовку."
        )
    d = Drawing(description)
    # One cell measures 15 drawing units and represents 1.5 km on the ground.
    museum, post, bend, school = (44, 206), (209, 206), (284, 206), (284, 26)
    d.grid(44, 26, 16, 12, 15)
    d.path([museum, post, bend, school], GREEN, 5)
    for start in (museum, post):
        d.line(*start, *school, RUST, 3.5, True)
    d.right(post, bend, school, 14)
    for p in (museum, post, bend, school):
        d.dot(*p, INK, 4)
    if named:
        for x, y, s in (
            (49, 234, "Музей"),
            (203, 234, "Почта"),
            (296, 234, "Поворот"),
            (237, 22, "Школа"),
        ):
            d.text(x, y, s, 19, INK, True)
    else:
        for x, y, s in (
            (44, 235, "3"),
            (209, 235, "2"),
            (284, 235, "4"),
            (306, 34, "1"),
        ):
            _label(d, x, y, s)
    d.text(355, 48, "План поездки", 25, GREEN, True, "start")
    d.line(356, 91, 429, 91, GREEN, 5)
    d.text(449, 98, "шоссе", 22, align="start")
    d.line(356, 136, 429, 136, RUST, 3.5, True)
    d.text(449, 143, "грунтовка", 22, align="start")
    d.line(355, 166, 575, 166, LIGHT, 2)
    d.text(355, 197, "Сторона клетки", 22, align="start")
    d.text(355, 230, "1,5 км", 25, INK, True, "start")
    return d


def _turn():
    d = Drawing(
        "Машина едет от школы вниз по плану и поворачивает к почте. "
        "Если смотреть по ходу движения, поворот будет направо."
    )
    d.line(291, 22, 291, 226, LIGHT, 2)
    _label(d, 145, 37, "На плане")
    _label(d, 446, 37, "По ходу машины")
    # Same turn seen from the map and from the driver's seat.
    for school, bend, post, marks in [
        ((219, 70), (219, 201), (61, 201), ((247, 78), (247, 209), (35, 209))),
        ((373, 201), (373, 70), (531, 70), ((344, 209), (344, 78), (558, 78))),
    ]:
        d.arrow(*school, *bend, GREEN, 4, 14)
        d.arrow(*bend, *post, RUST, 4, 14)
        d.right(school, bend, post, 18)
        d.dot(*school, GREEN)
        for place, n in zip(marks, (1, 4, 2)):
            _label(d, *place, n)
    d.text(138, 173, "к почте", 21, RUST)
    d.text(479, 114, "направо", 21, RUST)
    return d


def _distance():
    d = Drawing(
        "Маршрут по шоссе в клетках. Участки длиной 11, 11, 5 и 12 последовательно пройдены "
        "от почты в музей, обратно к почте, к повороту и в школу."
    )
    d.text(300, 35, "Путь по шоссе в клетках", 24, GREEN, True)
    x = 27
    for n, fill in ((11, MINT), (11, MINT), (5, PEACH), (12, PALE)):
        w = n * 14
        d.box(x, 90, w, 50, INK, 2, fill)
        _label(d, x + w / 2, 123, n)
        x += w
    for x, name, anchor in [
        (27, "Почта", "start"),
        (181, "Музей", "middle"),
        (335, "Почта", "middle"),
        (573, "Школа", "end"),
    ]:
        d.text(x, 74, name, 20, align=anchor)
        d.line(x, 80, x, 90, INK, 2)
    d.line(405, 140, 405, 151, INK, 2)
    d.text(405, 174, "Поворот", 20)
    d.path([(27, 151), (27, 161), (335, 161), (335, 151)], GREEN, 2)
    d.text(181, 188, "Туда и обратно", 20, GREEN)
    d.text(300, 229, "39 · 1,5 = 58,5 км", 25, INK, True)
    return d


def _diagonal():
    d = Drawing(
        "От почты до школы катеты равны 5 и 12 клеткам, а прямая дорога занимает 13 клеток."
    )
    a, b, c, s = (44, 206), (209, 206), (284, 206), (284, 26)
    d.poly([b, c, s], None, 0, MINT)
    d.grid(44, 26, 16, 12, 15)
    d.line(*a, *b, BLUE, 3, True)
    d.path([b, c, s], GREEN, 4)
    d.line(*b, *s, RUST, 4)
    d.right(b, c, s, 14)
    for p in (a, b, c, s):
        d.dot(*p, INK, 4)
    for x, y, s in [
        (49, 234, "Музей"),
        (203, 234, "Почта"),
        (296, 234, "Поворот"),
        (237, 22, "Школа"),
    ]:
        d.text(x, y, s, 19, INK, True)
    for x, y, s, col in [
        (120, 192, "11", BLUE),
        (245, 192, "5", GREEN),
        (309, 124, "12", GREEN),
        (211, 120, "13", RUST),
    ]:
        _label(d, x, y, s, col)
    d.text(462, 54, "В клетках", 23, GREEN, True)
    d.text(462, 96, "16 − 11 = 5", 23)
    d.text(462, 137, "√(5² + 12²) = 13", 23)
    d.line(359, 158, 565, 158, LIGHT, 2)
    _label(d, 462, 197, "13 · 1,5 = 19,5 км", RUST)
    return d


def _drive():
    d = Drawing(
        "После дождя путь по шоссе длится 42 минуты, по грунтовке 50. "
        "Разница в длинах полос соответствует восьми минутам."
    )
    d.text(300, 35, "Время в пути после дождя", 24, INK, True)
    x, scale = 170, 8
    for y, title, t, color, fill in [
        (62, "Шоссе", 42, GREEN, MINT),
        (132, "Грунтовка", 50, RUST, PEACH),
    ]:
        d.text(145, y + 30, title, 22, color, True, "end")
        d.box(x, y, t * scale, 44, color, 2.5, fill)
        _label(d, x + t * scale / 2, y + 30, f"{t} мин")
    d.line(x + 42 * scale, 106, x + 42 * scale, 191, INK, 2, True)
    d.path([(506, 188), (506, 198), (570, 198), (570, 188)], INK, 2)
    _label(d, 536, 229, "8 мин")
    return d


def _cards():
    d = Drawing(
        "При заказе 13 карт экономия на печати составляет 117 рублей. "
        "При 14 картах она равна 126 рублям и покрывает доставку за 120 рублей."
    )
    d.text(300, 33, "Экономия на печати и доставка", 23, INK, True)
    d.arrow(33, 135, 574, 135, INK, 2.5)

    # Equal horizontal steps stand for equal amounts of money.
    def x(v):
        return 274 + 32 * (v - 120)

    for i in range(113, 129):
        d.line(x(i), 129, x(i), 141, INK, 2)
    d.line(x(120), 62, x(120), 158, INK, 2.5, True)
    d.text(x(120), 184, "120 ₽", 22, INK, True)
    d.text(x(120), 213, "доставка", 20)
    for n, color, delta in [(13, RUST, "Не хватает 3 ₽"), (14, GREEN, "Выгода 6 ₽")]:
        cx = x(9 * n)
        d.dot(cx, 135, color, 6)
        _label(d, cx, 82, f"{n} карт", color)
        d.text(cx, 112, f"{n * 9} ₽", 22, color)
        d.text(cx + (-65 if n == 13 else 0), 184, delta, 20, color, True)
    return d


def _multiples():
    d = Drawing(
        "Положительные кратные 14 и 8 на одной шкале. "
        "Первые две пары совпадающих отметок стоят у чисел 56 и 112."
    )
    d.text(300, 33, "Положительные кратные", 24, INK, True)
    x = lambda v: 90 + 4.12 * v
    _paper(d, x(56) - 18, 51, 36, 178, MINT)
    for value in (56, 112):
        d.line(x(value), 92, x(value), 177, INK, 2, True)
    for n, y, color in [(14, 93, GREEN), (8, 174, BLUE)]:
        _label(d, 49, y + 8, str(n) + " · n", color)
        d.line(100, y, 570, y, color, 2.5)
        for value in range(n, 113, n):
            match = value % 56 == 0
            d.dot(x(value), y, INK if match else color, 5 if match else 3.5)
            if n == 14 or match or value % 16 == 0:
                d.text(
                    x(value),
                    77 if n == 14 else 209,
                    value,
                    20 if match else 18,
                    INK,
                    match,
                )
    return d


def _mirror():
    d = Drawing(
        "Увеличенные отрезки одной числовой прямой. Справа от нуля корень из 61 правее 7,8. "
        "Слева от нуля минус корень из 61 левее числа −7,8."
    )
    offset = (sqrt(61) - 7.8) * 12000
    for y in (76, 165):
        d.arrow(27, y, 574, y, INK, 2.5)
        for x in (60, 180, 300, 420, 540):
            d.line(x, y - 6, x, y + 6, INK, 2)
    for y, s, offset_x in ((76, "", offset), (165, "−", -offset)):
        d.dot(300, y, BLUE)
        d.dot(300 + offset_x, y, RUST)
        ty = 49 if y == 76 else 207
        _label(d, 300, ty, s + "7,8", BLUE)
        _label(d, 300 + offset_x, ty, s + "√61", RUST)
    for x, top, bottom in ((60, "7,78", "−7,82"), (540, "7,82", "−7,78")):
        d.text(x, 49, top, 19)
        d.text(x, 207, bottom, 19)
    d.text(300, 128, "Отражение относительно нуля", 21)
    return d


def _square_sum():
    d = Drawing(
        "Таблица произведений слагаемых в квадрате суммы. "
        "Обе выделенные клетки дают по 4√17."
    )
    left, top, w, h = 138, 63, 193, 66
    factors = ["√17", "4"]
    for i, s in enumerate(factors):
        d.text(left + w * (i + 0.5), top - 16, s, 25, INK, True)
        d.text(left - 56, top + h * (i + 0.5) + 9, s, 25, INK, True)
    d.text(left - 56, top - 16, "×", 27, GREEN)
    for i, row in enumerate([("17", "4√17"), ("4√17", "16")]):
        for j, s in enumerate(row):
            d.box(left + w * j, top + h * i, w, h, INK, 2, MINT if i != j else WHITE)
            d.text(
                left + w * (j + 0.5),
                top + h * (i + 0.5) + 9,
                s,
                27,
                GREEN if i != j else INK,
                i != j,
            )
    d.text(331, 231, "4√17 + 4√17 = 8√17", 24, GREEN, True)
    return d


def _equation():
    d = Drawing(
        "Обе части уравнения отложены от одного и того же числа 3x. "
        "Отступы на 12 и на 9 единиц влево всегда дают точки на расстоянии 3."
    )
    x = 502
    d.line(x, 42, x, 195, INK, 2, True)
    _label(d, x, 32, "3x")
    for y, n, col in [(77, 12, GREEN), (171, 9, RUST)]:
        to = x - 34 * n
        d.arrow(x, y, to, y, col, 4, 14)
        d.text((x + to) / 2, y - 14, f"−{n}", 23, col, True)
        d.dot(x, y, INK, 4)
        d.dot(to, y, col, 4)
        _label(d, to, 48 if n == 12 else 215, f"3x − {n}", col)
    d.line(94, 85, 94, 134, GREEN, 2, True)
    d.line(196, 113, 196, 162, RUST, 2, True)
    d.path([(94, 115), (94, 123), (196, 123), (196, 115)], INK, 2)
    _label(d, 145, 114, "3")
    return d


def _score():
    d = Drawing(
        "Строка задаёт число слева, столбец задаёт число справа. "
        "Сумма 10 стоит в трёх клетках. Пара из двух пятёрок занимает одну клетку."
    )
    labels = (2, 5, 8, 11)
    left, top, w, h = 71, 55, 60, 42
    for i, n in enumerate(labels):
        _label(d, left + w * (i + 0.5), 41, n, GREEN)
        _label(d, 39, top + h * (i + 0.5) + 8, n, BLUE)
        for j, m in enumerate(labels):
            match = n + m == 10
            d.box(left + w * j, top + h * i, w, h, LIGHT, 1.4, MINT if match else WHITE)
            d.text(left + w * (j + 0.5), top + h * (i + 0.5) + 7, n + m, 21, INK, match)
    d.box(left + w, top + h, w, h, RUST, 3)
    d.text(454, 46, "Сумма очков", 24, INK, True)
    d.text(454, 85, "Строка — левое окно", 21, BLUE)
    d.text(454, 117, "Столбец — правое окно", 20, GREEN)
    d.line(348, 141, 560, 141, LIGHT, 2)
    d.text(454, 177, "5 + 5 = 10", 24, RUST, True)
    d.text(454, 208, "один исход", 21)
    return d


def _parabolas():
    d = Drawing(
        "У обеих парабол вершина (0; −3). При x = 2 первая проходит через точку (2; 5), "
        "вторая через (2; −1). Обе точки выше вершины."
    )
    ox, oy, u = 160, 151, 22
    point = lambda x, y: (ox + u * x, oy - u * y)
    d.arrow(34, oy, 293, oy, INK, 2.3)
    d.arrow(ox, 234, ox, 13, INK, 2.3)
    d.text(300, oy - 8, "x", 21)
    d.text(176, 28, "y", 21)
    for a, limit, color in ((2, 2.11, BLUE), (0.5, 4.22, GREEN)):
        d.path(
            [
                point(i * limit / 80, a * (i * limit / 80) ** 2 - 3)
                for i in range(-80, 81)
            ],
            color,
            3.8,
            dash=color == BLUE,
        )
    d.line(*point(2, -1), *point(2, 5), RUST, 2.5, True)
    for y, col in ((5, BLUE), (-1, GREEN)):
        d.line(*point(0, y), *point(2, y), col, 2, True)
    for x, y, col in ((0, -3, INK), (2, 5, BLUE), (2, -1, GREEN)):
        d.dot(*point(x, y), col, 4)
    d.text(224, 48, "5", 21, BLUE, True)
    d.text(231, 186, "−1", 21, GREEN, True)
    d.text(116, 232, "−3", 19, INK)
    d.text(454, 50, "При x = 2", 23, INK, True)
    for y, s, col in ((96, "y = 2x² − 3", BLUE), (145, "y = 0,5x² − 3", GREEN)):
        d.line(334, y - 8, 379, y - 8, col, 4, dash=col == BLUE)
        d.text(392, y, s, 22, col, True, "start")
    d.text(454, 207, "Вершина (0; −3)", 23)
    return d


def _energy():
    d = Drawing(
        "Квадрат со стороной 8 состоит из четырёх квадратов со стороной 4. "
        "Так при удвоении скорости в четыре раза растёт её квадрат."
    )
    for x, side in ((74, 4), (346, 8)):
        step, bottom = 19, 185
        y = bottom - side * step
        for i in range(side // 4):
            for j in range(side // 4):
                tx, ty = x + i * 4 * step, y + j * 4 * step
                _paper(d, tx, ty, 4 * step, 4 * step, MINT if i == j else PALE)
                d.grid(tx, ty, 4, 4, step, WHITE)
                d.box(tx, ty, 4 * step, 4 * step, GREEN, 2.5)
        d.text(x - 24, bottom - side * step / 2 + 8, side, 23, GREEN, True)
        d.text(x + side * step / 2, 226, f"{side}² = {side**2}", 25, INK, True)
    d.arrow(178, 140, 275, 140, RUST, 3.5, 14)
    _label(d, 225, 118, "v × 2", RUST)
    return d


def _rays():
    d = Drawing(
        "На первом луче все числа меньше 3, точка 3 выколота. "
        "Второй луч идёт вправо от закрашенной точки 3. Пересечения нет."
    )
    d.line(354, 30, 354, 189, INK, 2, True)
    for y, s, color, tipx, opened in [
        (58, "x < 3", RUST, 152, True),
        (146, "x ≥ 3", GREEN, 562, False),
    ]:
        d.text(65, y + 9, s, 25, color, True)
        d.line(149, y, 565, y, LIGHT, 2)
        d.arrow(354, y, tipx, y, color, 5, 15)
        d.dot(354, y, color, 8, opened)
        _label(d, 327, y + 35, "3")
    d.text(300, 227, "Общих точек нет", 25, INK, True)
    return d


def _flags():
    d = Drawing(
        "Над первыми тринадцатью флажками стоят номера от 1 до 13, снизу от 0 до 12. "
        "После смены нумерации флажок № 12 оказался на одну позицию дальше."
    )
    xs = [114 + i * 35 for i in range(13)]
    d.text(48, 48, "Было", 21, INK, True)
    d.text(48, 177, "Стало", 21, INK, True)
    d.line(92, 132, 550, 132, INK, 2)
    d.text(569, 134, "…", 26)
    for i, x in enumerate(xs):
        d.line(x, 126, x, 70, INK, 2.5)
        color = RUST if i == 12 else GREEN if i == 11 else BLUE
        d.poly([(x, 70), (x + 22, 79), (x, 88)], color, 1.5, color)
        d.line(x, 122, x, 140, INK, 2)
        for y, n in ((48, i + 1), (177, i)):
            if n == 12:
                d.circle(x, y - 8, 17, color, 2.5, WHITE)
            d.text(x, y, n, 19, color if n == 12 else INK, n == 12)
    d.text(114, 220, "7 м", 21, INK, True)
    d.text(563, 220, "55 м", 21, RUST, True, "end")
    d.path([(xs[1], 187), (xs[1], 198), (xs[2], 198), (xs[2], 187)], GREEN, 2)
    d.text((xs[1] + xs[2]) / 2, 225, "4 м", 20, GREEN)
    return d


def _angles(initial=False):
    description = (
        "Начальное положение. На прямой точки идут от B через C к D. "
        "Угол BAC равен 44°, угол ACD равен 116°."
        if initial
        else "Луч CD совпал с лучом CB. Угол ACD в 116° стал внутренним, поэтому угол ABC равен 20°."
    )
    d = Drawing(description)
    beta, gamma = (72, 64) if initial else (20, 116)
    # Place the rays by their actual directions. D switches to the other extension.
    bx, cx, dx = (73, 212, 337) if initial else (129, 437, 42)
    b, c, e = (bx, 201), (cx, 201), (dx, 201)
    ab = (cx - bx) * sin(radians(gamma)) / sin(radians(44))
    a = bx + ab * cos(radians(beta)), 201 - ab * sin(radians(beta))
    d.poly([a, b, c], INK, 3, PALE)
    d.line(*(c if initial else b), *e, INK, 3)
    d.arc(*a, 33 if initial else 51, 180 + beta, 360 - gamma, GREEN, 3)
    d.arc(*c, 38, 0 if initial else 64, 116 if initial else 180, RUST, 3.5)
    for p, s in [(b, "B"), (c, "C"), (e, "D")]:
        d.dot(*p, INK, 3)
        _label(d, p[0], 231, s)
    _label(d, a[0] + (-25 if initial else 22), a[1] + 6, "A")
    if initial:
        d.text(129, 113, "44°", 21, GREEN, True)
        d.text(257, 143, "116°", 21, RUST, True)
        _label(d, 463, 89, "Вначале")
        d.text(463, 136, "B → C → D", 24)
    else:
        d.arc(*b, 59, 0, 20, BLUE, 3)
        d.text(232, 191, "20°", 20, BLUE, True)
        d.text(434, 136, "44°", 21, GREEN, True)
        d.text(375, 157, "116°", 21, RUST, True)
        _label(d, 151, 56, "D → B → C")
    return d


def _arc(initial=False):
    description = (
        "Начальное положение точки C на большей дуге AB. Меньшая дуга AB равна 112°."
        if initial
        else "После переноса C на малую дугу угол ACB опирается на большую дугу в 248°."
    )
    d = Drawing(description)
    x, y, r = 159, 124, 99

    def point(angle):
        return x + r * cos(radians(angle)), y - r * sin(radians(angle))

    a, b, c = point(56), point(-56), point(158 if initial else 0)
    d.circle(x, y, r, INK, 2.5, WHITE)
    d.path([a, c, b], GREEN, 3)
    d.arc(x, y, r, *([-56, 56] if initial else [56, 304]), RUST, 5)
    for p in (a, b, c):
        d.dot(*p, INK, 4)
    for p, s in [
        ((234, 35), "A"),
        ((234, 228), "B"),
        ((c[0] + (-23 if initial else 23), c[1] + 8), "C"),
    ]:
        _label(d, *p, s)
    if initial:
        d.text(303, 132, "112°", 22, RUST, True)
        _label(d, 463, 84, "Вначале")
        d.text(463, 128, "C на большей", 21)
        d.text(463, 157, "дуге AB", 21)
    else:
        d.arc(*c, 25, 118, 242, GREEN, 3)
        _label(d, 185, 132, "124°", GREEN)
        _label(d, 442, 68, "Дуга без C", RUST)
        d.text(442, 122, "360° − 112° = 248°", 23)
        d.text(442, 178, "∠ACB = 248°/2", 23, GREEN, True)
    return d


def _trapezoids():
    d = Drawing(
        "Слева сторона длиной 5 перпендикулярна основаниям. Справа та же сторона наклонена, "
        "высота равна 4. При равных основаниях получаются площади 65 и 52."
    )
    d.line(300, 22, 300, 226, LIGHT, 2)
    for x, shift, h, area in [(34, 0, 5, 65), (334, 3, 4, 52)]:
        step = 13
        a, b = (x, 160), (x + shift * step, 160 - h * step)
        c, e = (b[0] + 9 * step, b[1]), (x + 17 * step, 160)
        foot = (b[0], 160)
        d.poly([a, b, c, e], INK, 3, PALE)
        d.line(*a, *b, RUST, 4)
        if shift:
            d.line(*b, *foot, GREEN, 3, True)
            d.right(c, b, foot, 10)
            d.text(foot[0] + 15, 147, h, 20, GREEN, True)
        else:
            d.right(c, b, a, 10)
        d.right(b, foot, e, 10)
        d.text((a[0] + b[0]) / 2 - 15, (a[1] + b[1]) / 2 + 5, "5", 21, RUST, True)
        d.text((b[0] + c[0]) / 2, b[1] - 11, "9", 21)
        d.text((a[0] + e[0]) / 2, 185, "17", 21)
        for p, s, dx, dy in [
            (a, "A", -7, 25),
            (b, "B", -7, -11),
            (c, "C", 7, -11),
            (e, "D", 6, 25),
        ]:
            d.text(p[0] + dx, p[1] + dy, s, 20, INK, True)
        _label(d, x + 110, 41, "Высота " + str(h))
        d.text(x + 110, 226, f"S = {area}", 24, GREEN, True)
    return d


def _grid_triangle(initial=False):
    description = (
        "Начальный треугольник на единичной сетке. Вершины A(2; 1), B(2; 6), C(8; 4)."
        if initial
        else "Вершина C сохраняет первую координату 8. Обе горизонтальные высоты имеют длину 6. "
        "Во втором случае высота заканчивается за B."
    )
    d = Drawing(description)
    for i, x in enumerate([64] if initial else [64, 361]):
        cy = 8 if i else 4
        y = 211
        step = 21
        a, b, c = (x, y), (x, y - 5 * step), (x + 6 * step, y - (cy - 1) * step)
        foot = (x, c[1])
        d.poly([a, b, c], None, 0, MINT)
        d.grid(x - 2 * step, y - 9 * step, 10, 10, step)
        d.poly([a, b, c], INK, 3)
        if not initial:
            if i:
                d.line(*b, *foot, INK, 2.4, True)
            d.line(*foot, *c, RUST, 3, True)
            d.right(c, foot, a if i else b, 10)
            d.text(
                x + (3 if i else 2.6) * step,
                c[1] + (-10 if i else 24),
                "6",
                21,
                RUST,
                True,
            )
        for p, s, dx, dy in [(a, "A", -17, 11), (b, "B", -17, 5), (c, "C", 19, 8)]:
            d.dot(*p, INK, 3)
            _label(d, p[0] + dx, p[1] + dy, s)
    if initial:
        _label(d, 408, 60, "Вначале")
        for index, s in enumerate(["A (2; 1)", "B (2; 6)", "C (8; 4)"]):
            d.text(408, 109 + index * 44, s, 24)
    else:
        d.line(273, 24, 273, 224, LIGHT, 2)
    return d


def _triangle_limit():
    d = Drawing(
        "Отрезки 5 см и 8 см только в распрямлённом положении соединяют концы отрезка длиной 13 см. "
        "Все три точки оказываются на одной прямой."
    )
    d.text(300, 40, "Три точки на одной прямой", 25, INK, True)
    a, b, c = (40, 120), (240, 120), (560, 120)
    for left, right, length, col in [(a, b, 5, GREEN), (b, c, 8, BLUE)]:
        d.line(*left, *right, col, 7)
        d.text((left[0] + right[0]) / 2, 96, f"{length} см", 25, col, True)
    for p in (a, b, c):
        d.dot(*p, INK, 6)
    d.path([(40, 146), (40, 171), (560, 171), (560, 146)], RUST, 3)
    d.text(300, 213, "13 см", 25, RUST, True)
    return d


def _factors():
    d = Drawing(
        "Нулевое произведение даёт два случая. Из первого множителя получаем 4, из второго 1. "
        "При делении на первый множитель теряется корень 4."
    )
    for x, expr, root, col, fill in [
        (156, "x − 4", "4", RUST, PEACH),
        (444, "x − 1", "1", GREEN, MINT),
    ]:
        _paper(d, x - 109, 105, 218, 113, fill)
        d.arrow((x + 300) / 2, 65, x, 97, col, 3.2, 13)
        d.text(x, 148, expr + " = 0", 25, INK)
        d.text(x, 196, "x = " + root, 27, INK, True)
    d.text(300, 47, "(x − 4)(x − 1) = 0", 30, INK, True)
    d.text(300, 169, "или", 22)
    return d


def _pumps():
    d = Drawing(
        "Каждая полоска изображает весь бак. К трём заполненным долям за час прибавилось три, "
        "из них две ушли. После часа работы заполнено четыре доли из двенадцати."
    )
    d.text(300, 35, "Бак разделён на 12 равных долей", 23, INK, True)
    for y, label in [(59, "Вначале"), (140, "Через час")]:
        d.text(138, y + 32, label, 21, INK, True, "end")
        for j in range(12):
            x = 158 + j * 35
            fill = MINT if j < 3 else WHITE if y == 59 or j > 5 else PEACH
            d.box(x, y, 35, 48, INK, 1.7, fill)
            if y == 140 and j in (4, 5):
                d.line(x + 7, y + 39, x + 28, y + 9, RUST, 3.2)
                d.line(x + 7, y + 9, x + 28, y + 39, RUST, 3.2)
    d.text(300, 229, "3 + 3 − 2 = 4 доли воды", 24, GREEN, True)
    return d


def _hole():
    d = Drawing(
        "На уровне y = 9 у параболы две точки с абсциссами −1 и 5. "
        "Точка (5; 9) выколота. Вершина (2; 0) входит в график."
    )
    point = lambda x, y: (87 + 31 * x, 198 - 17 * y)
    d.arrow(21, 198, 293, 198, INK, 2.3)
    d.arrow(87, 225, 87, 15, INK, 2.3)
    d.text(292, 225, "x", 21)
    d.text(103, 28, "y", 21)
    d.line(23, 45, 292, 45, BLUE, 2.5, True)
    d.path([point(2 + i / 50, (i / 50) ** 2) for i in range(-160, 161)], GREEN, 3.8)
    for x, y in [(-1, 9), (5, 9)]:
        d.line(*point(x, 0), *point(x, y), INK, 1.9, True)
        d.dot(*point(x, y), RUST, 6, opened=x == 5)
    d.dot(*point(2, 0), GREEN, 4)
    for x in (-1, 2, 5):
        d.text(point(x, 0)[0], 226, x if x > 0 else "−1", 20, INK, True)
    _label(d, 451, 51, "Уровень y = 9", BLUE)
    for y, s, opened in [
        (108, "(−1; 9) остаётся", False),
        (159, "(5; 9) выколота", True),
    ]:
        d.dot(343, y - 7, RUST, 6, opened)
        d.text(364, y, s, 22, align="start")
    d.line(334, 182, 572, 182, LIGHT, 2)
    d.text(450, 219, "Вершина (2; 0)", 21, GREEN)
    return d


def _altitude(initial=False):
    description = (
        "В исходной задаче H между A и B, высота CH равна 12, стороны AC и BC равны 13 и 15."
        if initial
        else "Основание H высоты лежит за A. Отрезок AB длиной 4 дополняет HA до HB."
    )
    d = Drawing(description)
    step = 14
    x = 239 if initial else 76
    c, h, b = (x, 31), (x, 199), (x + 9 * step, 199)
    a = (x + (-5 if initial else 5) * step, 199)
    d.poly([a, b, c], GREEN, 3.5, PALE)
    if not initial:
        d.line(*h, *a, INK, 2.5, True)
    d.line(*c, *h, RUST, 2.8, True)
    d.right(c, h, b, 14)
    for p, s in [(a, "A"), (b, "B"), (h, "H")]:
        _label(d, p[0], 229, s)
    _label(d, x + (-26 if initial else -21), 39, "C")
    _label(d, x - 24, 155, "12", RUST)
    if initial:
        d.text(172, 116, "13", 23, GREEN, True)
        d.text(335, 112, "15", 23, GREEN, True)
        _label(d, 475, 99, "Вначале")
        d.text(475, 141, "A → H → B", 22)
    else:
        d.text(111, 186, "5", 21, INK, True)
        d.text(169, 186, "4", 21, GREEN, True)
        _label(d, 411, 63, "H → A → B")
        d.text(343, 113, "HA = 5", 23)
        d.text(479, 113, "HB = 9", 23)
        d.line(273, 142, 549, 142, LIGHT, 2)
        d.text(411, 188, "AB = 9 − 5 = 4", 25, GREEN, True)
    return d


def _proof():
    d = Drawing(
        "В контрпримере диагонали перпендикулярны. Отрезки OA и OC равны 4. "
        "Длины OB и OD равны 3 и 5, поэтому квадраты AB и CD различны."
    )
    a, b, c, e, o = (55, 105), (143, 39), (231, 105), (143, 215), (143, 105)
    d.poly([a, b, o], None, 0, MINT)
    d.poly([o, c, e], None, 0, PEACH)
    d.poly([a, b, c, e], INK, 3)
    d.line(*a, *c, BLUE, 2.6)
    d.line(*b, *e, BLUE, 2.6)
    d.right(a, o, b, 12)
    for x, y, s in [
        (30, 113, "A"),
        (143, 29, "B"),
        (254, 113, "C"),
        (143, 239, "D"),
        (125, 131, "O"),
    ]:
        _label(d, x, y, s)
    for x, y, s in [(98, 126, "4"), (180, 95, "4"), (126, 78, "3"), (162, 164, "5")]:
        d.text(x, y, s, 20, BLUE, True)
    d.text(429, 49, "Контрпример", 24, INK, True)
    d.text(429, 102, "AB² = 4² + 3² = 25", 23, GREEN)
    d.text(429, 149, "CD² = 4² + 5² = 41", 23, RUST)
    d.line(302, 173, 556, 173, LIGHT, 2)
    d.text(429, 215, "AB ≠ CD", 26, INK, True)
    return d


def _tangent(initial=False):
    description = (
        "В исходной задаче центры O и P находятся по одну сторону от общей касательной AB. "
        "Радиусы OA и PB перпендикулярны касательной."
        if initial
        else "Теперь P по другую сторону касательной AB. Параллельная ей прямая PK пересекает "
        "продолжение OA за A. Катет OK складывается из длин двух радиусов."
    )
    d = Drawing(description)
    scale = 8 if initial else 6.8
    w = 24 if initial else 20
    baseline = 205 if initial else 166
    x = 116 if initial else 105
    a, b = (x, baseline), (x + w * scale, baseline)
    o, p = (x, baseline - 11 * scale), (b[0], baseline + (-4 if initial else 4) * scale)
    k = (x, p[1])
    d.circle(*o, 11 * scale, GREEN, 2.8, PALE)
    d.circle(*p, 4 * scale, GREEN, 2.8, PALE)
    d.line(17, baseline, b[0] + 63, baseline, INK, 3)
    d.line(*o, *a, BLUE, 3)
    d.line(*p, *b, BLUE, 3)
    d.line(*o, *p, INK, 3)
    d.right(o, a, b, 11)
    d.right(a, b, p, 11)
    if not initial:
        east = (p[0] + 17, p[1])
        d.path([a, k, p, east], RUST, 2.6, dash=True)
        d.right(east, p, b, 9)
        d.right(o, k, p, 10)
        _label(d, x - 22, k[1] + 11, "K", RUST)
    for pt in (o, p):
        d.dot(*pt, INK, 3.5)
    _label(d, o[0] - 19, o[1] - 7, "O")
    _label(d, p[0] + (49 if initial else 45), p[1] + 8, "P")
    _label(d, a[0] - (0 if initial else 22), a[1] + (28 if initial else -9), "A")
    _label(d, b[0] + (0 if initial else 8), b[1] + (28 if initial else -12), "B")
    if initial:
        _label(d, 470, 61, "Вначале")
        for i, s in enumerate(("OA = 11", "PB = 4", "OP = 25")):
            d.text(470, 110 + i * 42, s, 24)
    else:
        _label(d, 442, 48, "A между O и K")
        d.text(442, 97, "OK = 11 + 4 = 15", 23, RUST, True)
        d.text(442, 147, "PK² = OP² − OK²", 23)
        d.text(442, 199, "AB = PK = 20", 24, GREEN, True)
    return d


def figures():
    """Keys without -q are for the teacher only. Student drawings show the initial data."""
    teachers = (
        _turn,
        _distance,
        _diagonal,
        _drive,
        _cards,
        _multiples,
        _mirror,
        _square_sum,
        _equation,
        _score,
        _parabolas,
        _energy,
        _rays,
        _flags,
        _angles,
        _arc,
        _trapezoids,
        _grid_triangle,
        _triangle_limit,
        _factors,
        _pumps,
        _hole,
        _altitude,
        _proof,
        _tangent,
    )
    items = {f"oge-{i}": make() for i, make in enumerate(teachers, start=1)}
    items["oge-1-q"] = _map(False)
    named = _map(True)
    for i in range(2, 6):
        items[f"oge-{i}-q"] = named
    for i, make in (
        (15, _angles),
        (16, _arc),
        (18, _grid_triangle),
        (23, _altitude),
        (25, _tangent),
    ):
        items[f"oge-{i}-q"] = make(initial=True)
    return items
