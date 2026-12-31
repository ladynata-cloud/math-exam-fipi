"""Figures for the basic maths exam. Each numbered drawing explains the change.

Drawings for the first task are separate, with no answer or construction shown.
"""

from math import acos, cos, pi, sin, sqrt

from diagram import BLUE, GREEN, INK, LIGHT, MINT, PEACH, RUST, WHITE, Drawing


def rolls():
    d = Drawing(
        "Два рулона дают по четыре целые ленты. В каждом остаётся по 2 м. "
        "Девятую ленту отрезают от третьего рулона."
    )
    for i, y in enumerate((42, 108, 174)):
        d.text(18, y + 30, f"Рулон {i + 1}", 22, INK, True, "start")
        for k in range(4 if i < 2 else 1):
            x = 130 + k * 100
            d.box(x, y, 100, 45, GREEN, 2.5, MINT)
            d.text(x + 50, y + 30, "4 м", 22, INK, True)
        if i < 2:
            d.box(530, y, 50, 45, RUST, 2.5, PEACH)
            d.text(555, y + 30, "2 м", 19, INK, True)
    d.text(355, 29, "18 м", 22, GREEN, True)
    d.line(130, 22, 309, 22, GREEN, 2)
    d.line(401, 22, 580, 22, GREEN, 2)
    d.box(230, 174, 350, 45, GREEN, 2, WHITE)
    d.text(404, 204, "осталось 14 м", 22)
    return d


def stopwatch():
    d = Drawing(
        "Четверть оборота секундной стрелки занимает 15 секунд. "
        "Одна целая и четверть минуты дают 75 секунд."
    )
    cx, cy, r = 130, 124, 85
    d.circle(cx, cy, r, INK, 3, WHITE)
    d.poly(
        [(cx, cy)]
        + [(cx + r * sin(i * pi / 90), cy - r * cos(i * pi / 90)) for i in range(46)],
        None,
        0,
        MINT,
    )
    d.arc(cx, cy, r, 0, 90, GREEN, 5)
    for k in range(60):
        u, v = sin(k * pi / 30), -cos(k * pi / 30)
        a = r - (13 if k % 5 == 0 else 6)
        d.line(
            cx + a * u,
            cy + a * v,
            cx + r * u,
            cy + r * v,
            INK,
            3 if k % 5 == 0 else 1.5,
        )
    d.line(cx, cy, cx, cy - r, INK, 3)
    d.arrow(cx, cy, cx + r - 12, cy, GREEN, 4)
    d.right((cx, cy - r), (cx, cy), (cx + r, cy), 13)
    d.dot(cx, cy, INK, 3)
    for x, y, label in (
        (130, 28, "0"),
        (240, 132, "15"),
        (130, 236, "30"),
        (26, 132, "45"),
    ):
        d.text(x, y, label, 20, INK, True)
    d.text(426, 55, "1 мин = 60 с", 26, INK, True)
    d.text(426, 110, "0,25 мин = 1/4 мин", 23)
    d.text(426, 148, "60 с / 4 = 15 с", 24, GREEN, True)
    d.line(286, 171, 565, 171, GREEN, 2)
    d.text(426, 210, "1 мин 15 с = 75 с", 25, RUST, True)
    return d


def timetable():
    d = Drawing(
        "Расписание до вокзала. Автобусы А, Б и В отправляются в 7:10, "
        "7:18 и 7:26 и прибывают в 7:46, 8:00 и 8:12 соответственно."
    )
    data = (
        ("Рейс", "Отправление", "Прибытие"),
        ("А", "7:10", "7:46"),
        ("Б", "7:18", "8:00"),
        ("В", "7:26", "8:12"),
    )
    d.box(26, 20, 548, 208, GREEN, 2.5, WHITE)
    d.box(26, 20, 548, 52, GREEN, 2.5, MINT)
    for y in (124, 176):
        d.line(26, y, 574, y, LIGHT, 2)
    for x in (132, 372):
        d.line(x, 20, x, 228, GREEN, 1.6)
    for i, row in enumerate(data):
        for j, (x, label) in enumerate(zip((79, 252, 473), row)):
            d.text(x, 54 + 52 * i, label, 23 if i == 0 else 26, INK, not i or not j)
    return d


def departure():
    d = Drawing(
        "При запасе не менее десяти минут время 8:00 допустимо. "
        "Если запас строго больше десяти минут, точка 8:00 исключается."
    )
    for x, name, label in (
        (104, "А", "7:46"),
        (342, "Б", "8:00"),
        (512, "Поезд", "8:10"),
    ):
        d.text(x, 32, name, 21, INK, True)
        d.text(x, 60, label, 22)
        d.line(x, 70, x, 105, BLUE, 1.8, True)
        d.line(x, 146, x, 193, BLUE, 1.8, True)
    for i, y in enumerate((94, 193)):
        d.arrow(37, y, 565, y, INK, 2.6)
        d.line(37, y, 342, y, GREEN, 6)
        d.dot(104, y, GREEN, 7)
        d.dot(342, y, RUST if i else GREEN, 9, bool(i))
        d.line(512, y - 10, 512, y + 10, INK, 3)
        d.text(181, y + 37, ("Запас ≥ 10 мин", "Запас > 10 мин")[i], 23, INK, True)
        d.text(
            458,
            y + 37,
            ("Б подходит", "Б не подходит")[i],
            22,
            RUST if i else GREEN,
            True,
        )
    return d


def fall():
    d = Drawing(
        "Первые 45 метров камень прошёл за три секунды. "
        "Следующие 80 метров он прошёл за четвёртую и пятую секунды падения."
    )
    for x, name, t in ((50, "0 м", "0 с"), (230, "45 м", "3 с"), (550, "125 м", "5 с")):
        d.text(x, 95, name, 23, INK, True)
        d.line(x, 108, x, 145, INK, 3)
        d.text(x, 174, t, 23, INK, True)
    d.line(50, 126, 230, 126, BLUE, 5)
    d.line(230, 126, 550, 126, GREEN, 7)
    for x in (230, 550):
        d.line(x, 42, x, 64, GREEN, 2)
        d.line(x, 186, x, 211, GREEN, 2)
    d.line(230, 42, 550, 42, GREEN, 2)
    d.box(346, 18, 88, 44, None, 0, MINT)
    d.text(390, 49, "80 м", 25, INK, True)
    d.line(230, 211, 550, 211, GREEN, 2)
    d.box(284, 189, 212, 44, None, 0, MINT)
    d.text(390, 219, "5 с − 3 с = 2 с", 23, INK, True)
    d.text(50, 47, "Путь", 22, BLUE, True)
    d.text(70, 218, "На часах", 21, BLUE, True)
    return d


def parity():
    d = Drawing(
        "В строках числа первого списка, в столбцах второго. "
        "Нечётные суммы выделены. В нечётных строках их четыре, в чётных шесть."
    )
    for x in range(1, 6):
        d.text(36 + 51 * x, 39, x, 22, GREEN, True)
    for y in range(1, 5):
        d.text(36, 37 + 43 * y, y, 22, GREEN, True)
        for x in range(1, 6):
            cx, cy = 36 + 51 * x, 29 + 43 * y
            odd = (x + y) % 2 == 1
            d.box(cx - 25.5, cy - 21.5, 51, 43, GREEN, 1.5, MINT if odd else WHITE)
            d.text(cx, cy + 8, x + y, 23, INK, odd)
    d.text(36, 39, "+", 25, INK, True)
    d.text(455, 39, "Нечётные суммы", 23, GREEN, True)
    d.text(455, 84, "Нечётное + чётное", 21)
    d.text(455, 117, "2 · 2 = 4", 24, INK, True)
    d.text(455, 157, "Чётное + нечётное", 21)
    d.text(455, 189, "2 · 3 = 6", 24, INK, True)
    d.text(455, 228, "10 из 20", 24, RUST, True)
    return d


def discount():
    d = Drawing(
        "Цены за 18, 19 и 20 мячей. Из-за скидки у поставщика А "
        "заказ 20 мячей стоит на 170 рублей меньше, чем 18 мячей у Б."
    )
    d.box(404, 14, 158, 159, GREEN, 2, MINT)
    d.text(27, 47, "Мячей", 22, INK, True, "start")
    d.text(27, 104, "А, руб.", 22, INK, True, "start")
    d.text(27, 156, "Б, руб.", 22, INK, True, "start")
    for i, n in enumerate((18, 19, 20)):
        x = 181 + 151 * i
        d.text(x, 48, n, 24, INK, True)
        d.text(
            x,
            105,
            n * (410 if n == 20 else 480),
            26,
            GREEN if n == 20 else INK,
            n == 20,
        )
        d.text(x, 157, n * 465, 26, INK, n == 18)
    d.line(27, 66, 561, 66, GREEN, 2)
    d.line(27, 121, 561, 121, GREEN, 1.5)
    d.text(300, 221, "Экономия   8370 − 8200 = 170 руб.", 24, RUST, True)
    return d


def tank_graph(question=False):
    if question:
        d = Drawing(
            "Исходный график объёма воды. В начале 12 литров, через 2 минуты "
            "24 литра, через 6 минут 40 литров. Точки соединены отрезками."
        )
    else:
        d = Drawing(
            "Средняя точка графика передвинута с отметки 2 минуты на отметку 4 минуты. "
            "На втором участке 16 литров теперь набираются за две минуты."
        )
    scale = 69 if question else 44
    tx = lambda t: 66 + scale * t
    vy = lambda v: 200 - 3.9 * v
    for val, last in ((12, 0), (24, 2 if question else 4), (40, 6)):
        if last:
            d.line(66, vy(val), tx(last), vy(val), BLUE, 1.6, True)
        d.text(49, vy(val) + 7, val, 21, INK, False, "end")
    for t, height in ((2, 24), (4, 24), (6, 40)):
        if t != 4 or not question:
            d.line(tx(t), 200, tx(t), vy(height), BLUE, 1.6, True)
        d.text(tx(t), 228, t, 21)
    d.arrow(66, 200, tx(6) + 34, 200, INK, 2.5)
    d.arrow(66, 200, 66, 14, INK, 2.5)
    d.text(49, 225, "0", 20)
    d.text(88, 29, "л", 21, INK, True)
    d.text(tx(6) + 47, 209, "мин", 21, INK, True, "start")
    t_mid = 2 if question else 4
    start, end, old = (tx(0), vy(12)), (tx(6), vy(40)), (tx(2), vy(24))
    middle = (tx(t_mid), vy(24))
    if not question:
        d.path([start, old, end], BLUE, 3, dash=True)
        d.dot(*old, BLUE, 5, True)
        d.line(385, 35, 429, 35, BLUE, 3, True)
        d.text(445, 42, "Было", 21, BLUE, True, "start")
        d.line(385, 79, 429, 79, GREEN, 4)
        d.text(445, 86, "Стало", 21, GREEN, True, "start")
        d.text(480, 133, "12 л за 4 мин", 21, INK, True)
        d.text(480, 169, "16 л за 2 мин", 21, INK, True)
    d.path([start, middle, end], GREEN, 4)
    for p in (start, middle, end):
        d.dot(*p, GREEN, 5.5)
    return d


def photos():
    d = Drawing(
        "Пример с десятью общими снимками. Только вода на восьми снимках, "
        "только птицы на семи, ещё на пяти нет ни воды, ни птиц."
    )
    d.box(15, 49, 295, 179, INK, 2.3, WHITE)
    d.text(94, 35, "Вода", 22, GREEN, True)
    d.text(225, 35, "Птицы", 22, BLUE, True)
    cy, r = 137, 78
    angle = acos(46 / r)
    lens = []
    for cx, offset in ((119, 0), (211, pi)):
        for i in range(41):
            a = offset - angle + 2 * angle * i / 40
            lens.append((cx + r * cos(a), cy + r * sin(a)))
    d.poly(lens, None, 0, MINT)
    d.circle(119, cy, r, GREEN, 3)
    d.circle(211, cy, r, BLUE, 3)
    for x, value in ((85, 8), (165, 10), (248, 7)):
        d.text(x, cy + 9, value, 25, INK, True)
    d.text(39, 214, "5", 24, RUST, True)
    d.text(452, 48, "Контрпример", 24, INK, True)
    d.text(452, 96, "8 + 10 = 18", 24, GREEN, True)
    d.text(452, 136, "10 + 7 = 17", 24, BLUE, True)
    d.line(344, 158, 561, 158, GREEN, 2)
    d.text(452, 194, "8 + 10 + 7 + 5 = 30", 22, INK, True)
    return d


def contour(question=False):
    if question:
        d = Drawing(
            "Исходные точки на сетке с шагом 2 метра. От начала координат "
            "вправо и вверх отсчитывают число клеток."
        )
    else:
        d = Drawing(
            "Точка D перемещена внутрь треугольника ABC. Из его площади "
            "вычитаем треугольник ADC высотой в одну клетку."
        )
    x0, y0, side = 52, 217, 25
    d.grid(x0, y0 - 8 * side, 10, 8, side)
    d.arrow(x0, y0, 319, y0, INK, 2.2, 9)
    d.arrow(x0, y0, x0, 12, INK, 2.2, 9)
    d.text(36, 232, 0, 18)
    for k in (1, 4, 6, 9):
        d.text(x0 + side * k, 237, k, 18)
    for k in (1, 4, 5, 7):
        d.text(34, y0 - side * k + 6, k, 18)
    points = [
        (x0 + side * x, y0 - side * y)
        for x, y in ((1, 4), (4, 7), (9, 4), (6, 1 if question else 5))
    ]
    a, b, c, p = points
    if question:
        d.text(454, 54, "Исходные точки", 22, INK, True)
        for i, s in enumerate(("A (1; 4)", "B (4; 7)", "C (9; 4)", "D (6; 1)")):
            d.text(454, 89 + 31 * i, s, 22)
        d.text(454, 228, "Шаг сетки 2 м", 22, GREEN, True)
    else:
        d.poly((a, b, c, p), None, 0, MINT)
        d.poly((a, p, c), None, 0, WHITE)
        # Keep the cutout distinct on a monochrome photocopy. Leave the
        # feet of the two altitudes clear for the right-angle squares.
        for x in (114, 127, 158, 171, 184, 216, 229, 242, 255):
            h = min(x - a[0] - 15, c[0] - x - 9) / 4 - 1
            d.line(x, a[1] - 3, x + h, a[1] - 3 - h, RUST, 1.6)
        d.line(*a, *c, RUST, 2.3, True)
        for vertex, ray in ((b, a), (p, c)):
            foot = vertex[0], a[1]
            d.line(*vertex, *foot, BLUE, 2.2, True)
            d.right(vertex, foot, ray, 9, BLUE)
        d.poly((a, b, c, p), GREEN, 3.3)
        for i, (label, number, color) in enumerate(
            (("Весь ABC", 12, MINT), ("Вырез ADC", 4, WHITE))
        ):
            y = 57 + i * 56
            d.box(340, y - 21, 24, 24, INK, 2, color)
            if i:
                for u, v in ((0, 12), (0, 24), (12, 24)):
                    d.line(340 + u, y - 21 + v, 340 + v, y - 21 + u, RUST, 1.6)
            d.text(378, y, label, 22, INK, False, "start")
            d.text(560, y, number, 24, INK, True)
        d.line(340, 135, 577, 135, GREEN, 2)
        d.text(459, 169, "12 − 4 = 8 клеток", 22, INK, True)
        d.text(459, 213, "8 · 4 = 32 м²", 25, GREEN, True)
    offsets = ((-12, -8), (-15, -8), (13, -8), (14, 5) if question else (-17, -2))
    for name, (x, y), (dx, dy) in zip("ABCD", points, offsets):
        d.dot(x, y, INK, 3.5)
        d.text(x + dx, y + dy, name, 19, INK, True)
    return d


def cable(question=False):
    if question:
        d = Drawing(
            "В исходной задаче A на высоте 4 метра, B на второй вертикали. "
            "По горизонтали между ними 24 метра. Трос имеет длину 25 метров."
        )
        left, right, floor, scale = 125, 437, 194, 13
        y = floor - 4 * scale
        d.text(230, 37, "Длина троса AB равна 25 м", 22, INK, True)
        d.line(left - 52, floor, right + 48, floor, INK, 3)
        d.line(left, floor, left, y, GREEN, 3.5)
        d.line(right, floor, right, 19, GREEN, 2.5, True)
        d.right((left, y), (left, floor), (right, floor), 13)
        d.right((right, 60), (right, floor), (left, floor), 13)
        d.dot(left, y, GREEN, 5)
        d.text(left, y - 15, "A", 23, GREEN, True)
        d.text(left - 40, y + 39, "4 м", 22)
        d.text(right + 73, 92, "Точка B", 22, GREEN, True)
        d.text(right + 73, 132, "? м", 22)
        d.text(281, 229, "24 м", 23, INK, True)
        return d
    d = Drawing(
        "От горизонтали через A откладываем 7 метров вверх и вниз. "
        "Оба положения точки B, на высотах 16 метров и 2 метра, находятся над землёй."
    )
    scale, floor = 11, 220
    left, right = 50, 50 + 24 * scale
    a = left, floor - 9 * scale
    h = right, a[1]
    high, low = (right, floor - 16 * scale), (right, floor - 2 * scale)
    d.line(21, floor, right + 66, floor, INK, 3)
    d.line(*a, left, floor, INK, 2.5)
    d.line(*high, right, floor, INK, 2.5)
    d.line(*a, *h, BLUE, 2.4, True)
    d.path([high, a, low], GREEN, 3.4)
    d.right(h, a, (left, floor), 10)
    d.right(high, h, a, 12)
    d.right(a, (left, floor), (right, floor), 10)
    d.right(low, (right, floor), (left, floor), 10)
    d.dot(*a, INK, 4)
    d.text(28, a[1] + 6, "A", 21, INK, True)
    d.text(88, 188, "9 м", 21)
    d.text(153, 67, "25 м", 21)
    d.text(216, 111, "24 м", 21, BLUE, True)
    for i, (x, y) in enumerate((high, low)):
        d.dot(x, y, GREEN, 4)
        d.text(x + 25, y + 6, ("B₁", "B₂")[i], 21, GREEN, True)
        d.text(x + 40, (y + h[1]) / 2 + 7, "7 м", 21)
        d.text(480, y + 7, ("9 + 7 = 16 м", "9 − 7 = 2 м")[i], 24, INK, True)
    return d


def vessel(question=False):
    if question:
        d = Drawing(
            "В баке с вертикальными стенками между уровнем воды и краем "
            "4 сантиметра. Площадь дна 800 квадратных сантиметров."
        )
    else:
        d = Drawing(
            "В незаполненной части бака помещается 3,2 литра. "
            "Из вытесненных 4,4 литра ещё 1,2 литра уйдут через край."
        )
    a, b, top, level, bottom = 54, 293, 39, 101, 203
    d.box(a, level, b - a, bottom - level, None, 0, MINT)
    if not question:
        d.box(a, top, b - a, level - top, None, 0, PEACH)
        d.text((a + b) / 2, 79, "3,2 л", 24, INK, True)
    d.line(a, level, b, level, BLUE, 2.5, not question)
    d.path([(a, top), (a, bottom), (b, bottom), (b, top)], INK, 3.5)
    d.right((a, top), (a, bottom), (b, bottom), 12)
    d.right((a, bottom), (b, bottom), (b, top), 12)
    d.text((a + b) / 2, 162, "Вода", 24, GREEN, True)
    d.text((a + b) / 2, 235, "Дно 800 см²", 22, INK, True)
    d.path([(b + 8, top), (321, top), (321, level), (b + 8, level)], RUST, 2.6)
    d.text(359, 78, "4 см", 21, RUST, True)
    if question:
        d.arrow(415, 137, 255, level, BLUE, 2.5)
        d.text(473, 160, "Начальный", 23, INK, True)
        d.text(473, 194, "уровень", 23, INK, True)
    else:
        d.path([(a, top), (b, top), (b + 30, 20), (452, 20)], RUST, 2.7)
        d.arrow(452, 20, 452, 58, RUST, 2.7)
        d.text(463, 90, "1,2 л", 26, RUST, True)
        d.text(466, 122, "через край", 22)
        d.text(447, 175, "4,4 − 3,2 = 1,2", 24, INK, True)
    return d


def parallelogram(question=False):
    if question:
        d = Drawing(
            "Первый параллелограмм. Сторона AB равна 16 см, AD равна 10 см. "
            "Высота из D к AB равна 8 см."
        )
        a, b, c, p = (109, 196), (405, 196), (516, 48), (220, 48)
        h = p[0], a[1]
        d.poly((a, b, c, p), GREEN, 3, MINT)
        d.line(*p, *h, BLUE, 2.8)
        d.right(p, h, b, 15, BLUE)
        d.text(257, 231, "16 см", 24, INK, True)
        d.text(103, 121, "10 см", 23, INK, True)
        d.text(272, 130, "8 см", 24, BLUE, True)
    else:
        d = Drawing(
            "Во втором параллелограмме основание AD длиной 10 см лежит "
            "горизонтально. Высота 8 см попадает на продолжение AD. Высота к AB равна 5 см."
        )
        # Use AD as the horizontal base. The orthogonal projection of AB is
        # longer than AD, so the altitude from B meets its extension.
        scale = 14
        a, p = (36, 188), (36 + scale * 10, 188)
        b = a[0] + scale * sqrt(16**2 - 8**2), a[1] - scale * 8
        c = b[0] + scale * 10, b[1]
        h = b[0], a[1]
        t = ((p[0] - a[0]) * (b[0] - a[0])) / (16 * scale) ** 2
        k = a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])
        d.poly((a, b, c, p), GREEN, 3, MINT)
        d.line(*p, *h, RUST, 2, True)
        d.line(*b, *h, RUST, 3)
        d.right(b, h, p, 12, RUST)
        d.line(*p, *k, BLUE, 3)
        d.right(p, k, b, 12, BLUE)
        d.text(106, 219, "10", 22, INK, True)
        d.text(104, 118, "16", 22, INK, True)
        d.text(249, 115, "8", 21, RUST, True)
        d.text(124, 168, "5", 21, BLUE, True)
        d.text(493, 45, "Площадь, см²", 21, INK, True)
        d.text(484, 97, "10 · 8 = 80", 25, RUST, True)
        d.text(484, 158, "Высота к AB, см", 21, INK, True)
        d.text(484, 195, "80 / 16 = 5", 25, BLUE, True)
    offsets = (
        ((-18, 14), (14, 19), (18, 1), (-12, -11))
        if question
        else ((-12, 19), (-5, -12), (16, -7), (-1, 27))
    )
    for s, (x, y), (dx, dy) in zip("ABCD", (a, b, c, p), offsets):
        d.text(x + dx, y + dy, s, 21, INK, True)
    return d


def pyramid(question=False):
    if question:
        d = Drawing(
            "Куб с ребром 12 см. Треугольник ABC на нижней грани. "
            "Вершина S пирамиды находится в центре верхней грани."
        )
    else:
        d = Drawing(
            "Вершина S теперь в центре передней грани куба. "
            "Высота SH оканчивается в середине ребра AB. Она равна 6 см."
        )
    # The three edge vectors from A project to (170, 0), (85, -80)
    # and (0, -114). The right-angle markers use that same projection.
    a, b, c, p = (44, 210), (214, 210), (299, 130), (129, 130)
    aa, bb, cc, pp = [(x, y - 114) for x, y in (a, b, c, p)]
    s = (171.5, 56) if question else (129, 153)
    d.poly((a, b, c), None, 0, MINT)
    for v in (a, c, pp):
        d.line(*v, *p, BLUE, 1.8, True)
    d.poly((aa, bb, cc, pp), INK, 2.4)
    d.path([aa, a, b, c, cc], INK, 2.5)
    d.line(*bb, *b, INK, 2.5)
    d.poly((a, b, c), GREEN, 3)
    for v in (a, b, c):
        d.line(*v, *s, RUST, 2.6)
    # B's two projected rays correspond to equal true lengths along BA and BC.
    d.right(a, b, c, (25, 25 * sqrt(85**2 + 80**2) / 170), GREEN, projection=True)
    for name, pt, dx, dy in (
        ("A", a, -15, 19),
        ("B", b, 7, 24),
        ("C", c, 16, 6),
        ("D", p, 16, -7),
    ):
        d.text(pt[0] + dx, pt[1] + dy, name, 19, INK, True)
    d.dot(*s, RUST, 4)
    if question:
        d.text(s[0] - 21, s[1] + 2, "S", 20, RUST, True)
    else:
        d.text(s[0] + 15, s[1] - 7, "S", 18, RUST, True)
    d.text(460, 53, "S в центре", 22, RUST, True)
    d.text(460, 85, "верхней грани" if question else "передней грани", 22, RUST, True)
    if question:
        d.text(460, 148, "Ребро куба 12 см", 22, INK, True)
        d.text(460, 198, "Основание ABC", 22, GREEN, True)
    else:
        h = 129, 210
        d.line(*s, *h, BLUE, 3)
        d.right(s, h, b, (11, 11 * 170 / 114), BLUE, projection=True)
        d.text(h[0], 234, "H", 19, BLUE, True)
        d.text(460, 148, "H — середина AB", 21, INK, True)
        d.text(460, 198, "SH = 12/2 = 6 см", 23, BLUE, True)
    return d


def parentheses():
    d = Drawing(
        "Со скобками от 1,4 берём три четверти, без скобок все четыре. "
        "Вычитаем одно и то же. Разница равна четверти от 1,4."
    )
    d.text(264, 38, "Доля от 1,4", 21, GREEN, True)
    d.text(484, 38, "Вычитаем", 21, INK, True)
    for i, name in enumerate(("Со скобками", "Без скобок")):
        y = 57 + i * 65
        d.text(17, y + 29, name, 21, INK, False, "start")
        for k in range(4):
            fill = MINT if k < 3 else PEACH if i else WHITE
            d.box(172 + k * 46, y, 46, 44, GREEN, 2.4, fill)
        if i:
            for u in range(-30, 31, 10):
                d.line(
                    313 + max(0, u),
                    y + 41 + min(0, u),
                    351 + min(0, u),
                    y + 3 + max(0, u),
                    RUST,
                    1.7,
                )
        d.text(484, y + 30, "5/6 · 3/4", 25, INK, True)
    d.line(30, 189, 570, 189, LIGHT, 2)
    d.text(300, 226, "Разница равна 1/4 · 1,4 = 0,35", 24, RUST, True)
    return d


def participants():
    d = Drawing(
        "Отрезки разбиты на группы по 30 человек. В первом случае разницу "
        "сравнивают с четырьмя группами, во втором с пятью."
    )
    for i, value in enumerate((120, 150)):
        y = 52 + 115 * i
        x = 28
        width = (i + 4) * 70
        d.text(x, y - 15, f"100 %  —  {value} человек", 22, INK, True, "start")
        for k in range(4 + i):
            d.box(x + k * 70, y, 70, 50, GREEN, 2.2, MINT)
            d.text(x + 35 + k * 70, y + 33, "30", 23, INK)
        d.path(
            [(x, y + 57), (x, y + 64), (x + width, y + 64), (x + width, y + 57)],
            GREEN,
            2.4,
        )
        d.text(476, y + 7, f"30/{value}", 23)
        d.text(476, y + 46, ("1/4 = 25 %", "1/5 = 20 %")[i], 26, RUST, True)
    return d


def sine():
    d = Drawing(
        "У двух точек единичной окружности абсцисса −7/25. Верхняя точка "
        "лежит во второй четверти, нижняя в третьей. У них противоположные синусы."
    )
    cx, cy, r = 149, 124, 93
    x = cx - r * 7 / 25
    up, down = cy - r * 24 / 25, cy + r * 24 / 25
    d.circle(cx, cy, r, GREEN, 2.8, WHITE)
    d.arrow(22, cy, 273, cy, INK, 2.4)
    d.arrow(cx, 232, cx, 12, INK, 2.4)
    d.text(276, cy + 25, "x", 20)
    d.text(cx + 22, 23, "y", 20)
    d.line(x, 16, x, 232, BLUE, 2.5, True)
    d.right((x, down), (x, cy), (cx, cy), 10, INK)
    for i, (y, color) in enumerate(((up, GREEN), (down, RUST))):
        d.line(cx, cy, x, y, color, 3)
        d.dot(x, y, color, 5)
        d.text(76, y + 4, ("II", "III")[i], 21, color, True)
        d.text(425, y + 8, ("sin α = 24/25", "sin α = −24/25")[i], 24, color, True)
    d.text(424, 101, "Один косинус", 22, INK, True)
    d.text(424, 139, "cos α = −7/25", 24, BLUE, True)
    d.text(424, 171, "Два знака синуса", 21)
    return d


def division():
    d = Drawing(
        "У двух нулей числителя разные знаменатели. При −4 получается "
        "недопустимое деление нуля на ноль. При 7 получаем ноль, делённый на 11."
    )
    d.text(300, 35, "(x − 7)(x + 4) = 0", 25, INK, True)
    d.line(300, 59, 300, 231, LIGHT, 2)
    for i, (x, val, den, note) in enumerate(
        ((154, "−4", "0", "Делить нельзя"), (446, "7", "11", "Корень подходит"))
    ):
        color = RUST if not i else GREEN
        d.text(x, 84, f"x = {val}", 24, color, True)
        d.text(x, 126, "0", 25)
        d.line(x - 42, 138, x + 42, 138, color, 3)
        d.text(x, 170, den, 25, color, True)
        d.text(x, 219, note, 23, color, True)
    return d


def order():
    d = Drawing(
        "Для примера m равно половине. Слева направо на прямой отмечены "
        "четверть, половина, единица и двойка."
    )
    d.text(300, 38, "Пример при m = 1/2", 24, INK, True)
    d.arrow(25, 123, 578, 123, INK, 2.8)
    for k in range(9):
        x = 43 + 61 * k
        d.line(x, 114, x, 132, INK, 2.2)
    d.text(43, 161, "0", 21)
    for i, (name, value) in enumerate(
        (("m²", "1/4"), ("m", "1/2"), ("1", "1"), ("1/m", "2"))
    ):
        x = 43 + 61 * (2**i)
        color = (GREEN, BLUE, INK, RUST)[i]
        d.dot(x, 123, color, 5)
        d.text(x, 99, name, 22, color, True)
        d.text(x, 161, value, 22)
    d.text(300, 221, "m² < m < 1 < 1/m", 26, GREEN, True)
    return d


def erased_digit():
    d = Drawing(
        "После удаления первой единицы число заканчивается на 18. "
        "После удаления второй единицы последние две цифры образуют 68, кратное четырём."
    )
    for row, removed in enumerate((2, 4)):
        y = 27 + 113 * row
        for i, digit in enumerate("751618"):
            left = 21 + 52 * i
            tail = i in (4, 5) if row == 0 else i in (3, 5)
            d.box(left, y, 48, 59, INK, 1.7, PEACH if i == removed else WHITE)
            d.text(left + 24, y + 40, digit, 29, INK, True)
            if tail:
                d.line(left + 8, y + 50, left + 40, y + 50, GREEN, 3)
            if i == removed:
                d.line(left + 4, y + 55, left + 44, y + 4, RUST, 4)
        d.arrow(347, y + 30, 383, y + 30, INK, 2.5)
        d.text(480, y + 24, ("75618", "75168")[row], 27, INK, True)
        d.text(
            480,
            y + 63,
            ("18 = 4 · 4 + 2", "68 = 4 · 17")[row],
            23,
            RUST if not row else GREEN,
            True,
        )
    return d


def printing():
    d = Drawing(
        "Первая машина печатает по 1500 листов четыре часа подряд. "
        "Вторая начинает позже и печатает по 1000 листов только три часа."
    )
    for i in range(5):
        x = 151 + 101 * i
        d.text(x, 38, f"{i} ч", 21, INK, True)
        d.line(x, 47, x, 172, INK, 1.7, True)
    for i, label in enumerate(("Первая", "Вторая")):
        y = 59 + i * 62
        d.text(22, y + 32, label, 22, INK, True, "start")
        for k in range(i, 4):
            x = 151 + 101 * k
            d.box(x, y, 101, 49, GREEN if not i else BLUE, 2, MINT if not i else WHITE)
            d.text(x + 50.5, y + 33, ("1500", "1000")[i], 22)
    d.text(300, 224, "4 · 1500 + 3 · 1000 = 9000 листов", 24, GREEN, True)
    return d


def tokens():
    d = Drawing(
        "Один обмен прибавляет два жетона. После 20 обменов есть 44 жетона, "
        "после 21 обмена уже 46. Цель 45 лежит между этими значениями."
    )
    d.text(300, 39, "За ход   −1 + 3 = +2", 25, INK, True)
    d.arrow(26, 128, 575, 128, INK, 2.5)
    for i in range(7):
        x = 72 + 76 * i
        d.line(x, 119, x, 137, INK, 2.4)
        if i % 2 == 0:
            d.dot(x, 128, GREEN, 5)
        elif i == 3:
            d.dot(x, 128, RUST, 8, True)
        d.text(x, 163, i + 42, 22, RUST if i == 3 else INK, i % 2 == 0 or i == 3)
    for i in range(3):
        points = [
            (72 + 152 * (i + k / 32), 128 - 54 * sin(pi * k / 32)) for k in range(33)
        ]
        d.path(points[:-3], GREEN, 3)
        d.arrow(*points[-4], *points[-2], GREEN, 3, 11)
    d.text(224, 218, "20 ходов", 22, INK, True)
    d.text(376, 218, "21 ход", 22, INK, True)
    return d


def figures():
    teachers = (
        rolls,
        stopwatch,
        departure,
        fall,
        parity,
        discount,
        tank_graph,
        photos,
        contour,
        cable,
        vessel,
        parallelogram,
        pyramid,
        parentheses,
        participants,
        sine,
        division,
        order,
        erased_digit,
        printing,
        tokens,
    )
    result = {f"base-{n}": figure() for n, figure in enumerate(teachers, 1)}
    result["base-3-q"] = timetable()
    for n in (7, 9, 10, 11, 12, 13):
        result[f"base-{n}-q"] = teachers[n - 1](question=True)
    return result
