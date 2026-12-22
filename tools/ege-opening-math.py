"""Проверка числовых шагов №13–19. Запуск: python3 tools/ege-opening-math.py.

Модели ниже заданы по условиям, независимо от ответов, подсказок и JS.
Таблицы долгов берутся непосредственно из рисунков. При замене задач
обновляйте и соответствующие исходные данные в моделях.
"""
import argparse
import json
import re
from decimal import Decimal
from fractions import Fraction as F
from itertools import combinations, product
from math import isqrt
from pathlib import Path
from xml.etree import ElementTree


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def sqrt(q):
    """Только точный арифметический квадратный корень."""
    q = F(q)
    r = F(isqrt(q.numerator), isqrt(q.denominator))
    require(r * r == q, f'Корень из {q} не рационален')
    return r


def quadratic(a, b, c):
    d = sqrt(b * b - 4 * a * c)
    return sorted({(-b - d) / (2 * a), (-b + d) / (2 * a)})


def equations():
    # Равенство синусов: x = 2πm или 3x = (2m+1)π. Сетка π/3.
    ks = [k for k in range(-1, 8) if k % 6 == 0 or k % 2 == 1]
    zeros = sum(k % 3 == 0 for k in ks)
    yield 1, 0, (zeros, len(ks) - zeros, sum(ks))
    # cos(2x) = cos(π/2−x). Обе серии в единицах π/6.
    ks = [k for k in range(-3, 14) if (3*k-3) % 12 == 0 or (k+3) % 12 == 0]
    yield 1, 1, (max(quadratic(2, 1, -1)), sum(k % 12 == 9 for k in ks), len(ks))

    for v, (a, b, c, base, hi) in enumerate([(1, -7, -8, 2, 3), (3, -10, 3, 3, 0)]):
        roots = quadratic(a, b, c)
        possible = [t for t in roots if t > 0]
        xs = [k for k in range(-2, hi+1) if F(base)**k in possible]
        require(len(xs) == 1 and set(possible) <= {F(base)**k for k in range(-2, 4)},
                'Отбор показателей должен охватить все положительные корни')
        yield 2, v, (b*b - 4*a*c if v else min(roots), len(possible), xs[0])

    p = 2**2
    roots = quadratic(1, -(1+4), 1*4-p)
    (x,) = [x for x in roots if x > max(1, 4)]
    yield 3, 0, (max(1, 4), p, x)
    roots = quadratic(-1, 2-4, 2*4-2**3)
    yield 3, 1, (2-(-4), min(roots), sum(-4 < x < 2 for x in roots))


def solids():
    om = F(16, 2)
    h = sqrt(18**2 - 2*om**2)
    yield 1, 0, (om, h, h/om)
    om = F(6, 2)
    h = 4*om
    yield 1, 1, (om, h, sqrt(h*h + (8//2)**2 + om**2))
    k = F(3, 3+2)
    top = 750*k**3
    yield 2, 0, (k, top, 750-top)
    k = 1 - F(75, 100)
    yield 2, 1, (k, 1/k**3, 378/(1-k**3))
    for v, (bc, ad, np, k) in enumerate([(10, 10, 8, F(1, 2)), (15, 9, 7, F(1, 3))]):
        mn, mp = bc*k, ad*(1-k)
        cosine = (mn**2 + mp**2 - np**2) / (2*mn*mp)
        require(abs(cosine) < 1, 'Вырожденный треугольник MNP')
        yield 3, v, (mn, mp if v else cosine, abs(cosine))


def inequalities():
    valid = [x for x in range(-5, 7) if x != 5 and F((x-2)**2*(x+3), x-5) >= 0]
    isolated, = [x for x in valid if -5 < x < 6 and {x-1, x+1}.isdisjoint(valid)]
    yield 1, 0, (5, isolated, len(valid))
    excluded = {2, 4}
    valid = [x for x in range(-3, 6) if x not in excluded
             and F((x+1)*(x-4)**2, (x-2)*(x-4)) <= 0]
    zero, = {-1, 4} - excluded
    yield 1, 1, (len(excluded), zero, sum(valid))
    # При целочисленном основании 0 < b < 1 невозможно.
    for v, (b, c) in enumerate([(-3, 3), (-6, 9)]):
        lo, hi = quadratic(1, b-1, c+v)  # x² + bx + c = x − v
        valid = [x for x in range(int(lo), int(hi)+1) if x-v > 1 and 0 < x*x+b*x+c <= x-v]
        vertex = F(-b, 2)
        yield 2, v, (vertex if v else c-vertex**2, hi, sum(valid))
    left = -6
    hi = max(quadratic(1, -1, -6))
    yield 3, 0, (left, hi, hi-left)
    lo = max(-4//2, 2)
    start = min(x for x in quadratic(1, -6, 0) if x >= lo)
    yield 3, 1, (lo, start, sum(x for x in range(lo, 11) if 2*x+4 <= (x-2)**2))


def credit(cards):
    for v in (0, 1):
        card = cards[16, 1, v]
        rate = F(int(re.search(r'(\d+)\s*%', card['q'])[1]), 100)
        table = ElementTree.fromstring(card['svg'])
        values = [int(t.text) for t in table.iter() if t.tag.split('}')[-1] == 'text'
                  and t.text and t.text.isdigit()]
        require(len(values) == 8, 'В таблице нужны 2 строки по 4 остатка')
        a, b = values[:4], values[4:]
        require(a[0] == b[0] and a[-1] == b[-1] == 0, 'Разные кредиты или остатки')
        def payments(row):
            return [x*(1+rate)-y for x, y in zip(row, row[1:])]
        pa, pb = payments(a), payments(b)
        yield 1, v, (pa[1], pb[1], sum(pa)-sum(pb))

    for v, (debt, years, given) in enumerate([(1200, 5, 12), (800, 4, 1020)]):
        principal = F(debt, years)
        opening = sum(debt - j*principal for j in range(years))
        if v:
            yield 2, v, (given-debt, opening, 100*(given-debt)/opening)
        else:
            yield 2, v, (principal, opening, debt + opening*given/100)

    for v, (debt, percent, extra) in enumerate([(420, 10, 0), (500, 20, 50)]):
        factor = 1 + F(percent, 100)
        before = debt*factor
        # Два платежа x+extra и x в пересчёте на начало срока.
        x = (debt-extra/factor)/(1/factor+1/factor**2)
        require((before-x-extra)*factor == x, 'Не закрыт кредит')
        yield 3, v, (before, before-extra if v else 1+factor, x)


def plane():
    p = 6*8
    ce = sqrt(F(p, 3))
    yield 1, 0, (p, ce, 6*ce/(8*3*ce))
    p = 9*8
    ce, ed = quadratic(1, -18, p)
    yield 1, 1, (p, ed, 9*ed/(8*ce))
    for v, (ab, ac, bc) in enumerate([(13, 15, 14), (25, 29, (25-9)+(29-9))]):
        s = F(ab+ac+bc, 2)
        r = sqrt((s-ab)*(s-ac)*(s-bc)/s)
        ad, ce = s-bc, s-ab
        yield 2, v, (bc if v else ad, r, (ce if v else ad)*r/2)
    # Для треугольников при основаниях X и Y боковые части равны √(XY).
    x, y = 81, 16
    yield 3, 0, (sqrt(F(x, y)), sqrt(x*y), x + y + 2*sqrt(x*y))
    x, side = 50, 30
    y = F(side**2, x)
    yield 3, 1, (F(side, x), y, x+y+2*side)


def parameters():
    for v, (lo, hi, factor) in enumerate([(-3, 6, 1), (-5, 4, 2)]):
        def height(x):
            return factor*(abs(x-2)+abs(x+1))
        level = height(0)
        # Выше горизонтального участка каждая ветвь даёт не более одного корня.
        ends = height(lo), height(hi)
        answers = [a for a in ends if a > level and sum(e >= a for e in ends) == 1+v]
        yield 1, v, (level, height(lo), max(answers))

    # t = x − 1. Условия D > 0, сумма и произведение положительны.
    def linear_zero(f):
        return F(-f(0), f(1)-f(0))

    def shifted_product(a):
        return a*a - 4*a + 3

    def quarter_d(a):
        return (a-1)**2 - shifted_product(a)

    roots = quadratic(1, -4, 3)
    first = next(a for a in range(2, 20) if quarter_d(a) > 0 and shifted_product(a) > 0)
    yield 2, 0, (linear_zero(quarter_d), max(roots), first)

    def second_d(a):
        return (a-4)**2 - (a*a-9)

    def second_sum(a):
        return 2*(a-4)

    ok = [a for a in range(-5, 6) if second_d(a) > 0 and second_sum(a) < 0 and a*a-9 > 0]
    yield 2, 1, (linear_zero(second_d), linear_zero(second_sum), len(ok))

    # Все исключительные параметры получаем при совпадении двух из трёх
    # линейных выражений: постоянный корень, переменный корень и запрет.
    for v, (const, slope, offset) in enumerate([(2, 1, -1), (4, 2, 0)]):
        double = F(const-offset, slope)
        exceptions = {double, F(const)}
        if slope != 1:
            exceptions.add(F(-offset, slope-1))
        good = {a for a in exceptions if len({const, slope*a+offset} - {a}) == 1}
        yield 3, v, (double, F(-offset, slope-1) if v else const, len(good) if v else sum(good))


def integers():
    for v, n in enumerate((20, 23)):
        forbidden = [(i, j) for i, j in combinations(range(1, n+1), 2) if i+j == n+1]
        free = set(range(1, n+1))
        for i, j in forbidden:
            free.remove(i)
            free.remove(j)
        witness = free | {i for i, _ in forbidden}
        require(all(i+j != n+1 for i, j in combinations(witness, 2)), 'Пример содержит запрещённую пару')
        yield 1, v, (len(forbidden), len(free), len(witness))
    for v, (n, delta) in enumerate([(10, 1), (12, -2)]):
        row = list(range(1, n+1))
        initial = sum(row)
        turns = 0
        while len(row) > 1:
            row.insert(0, row.pop()+row.pop()+delta)
            turns += 1
        yield 2, v, (initial, turns, row[0])
    for v, (k, total, step, bound) in enumerate([(6, 61, 1, 12), (5, 86, 2, 20)]):
        def groups(cap):
            return combinations(range(step, cap+1, step), k)
        cap_sum = max(map(sum, groups(bound)))
        # От среднего вверх до первого M, при котором имеется реальный набор.
        for cap in range((total+k-1)//k, total+1):
            if any(sum(g) == total for g in groups(cap)):
                break
        else:
            raise ValueError('Подходящий набор не найден')
        yield 3, v, (k*bound-cap_sum, cap_sum, cap)


def load(path):
    if path is None:
        path = Path(__file__).resolve().parents[1] / 'ege-profil' / 'visual-steps' / 'method.html'
    blocks = re.findall(r'<script type="application/json" id="bank">(.*?)</script>',
                        path.read_text(encoding='utf-8'), re.S)
    require(len(blocks) == 1, 'В HTML ожидается один блок bank')
    return json.loads(blocks[0], parse_float=Decimal)


def check(bank):
    cards = {(c['n'], c['pair'], c['v']): c for c in bank}
    keys = set(product(range(13, 20), range(1, 4), range(2)))
    require(len(bank) == len(cards) and set(cards) == keys, 'Нужны ровно 42 разные карточки №13–19')
    models = (equations(), solids(), inequalities(), credit(cards), plane(), parameters(), integers())
    for n, model in enumerate(models, 13):
        for pair, v, answers in model:
            key = n, pair, v
            keys.remove(key)
            steps = cards[key]['steps']
            require(len(steps) == len(answers) == 3, f'{key} ожидаются три шага')
            for i, (step, reference) in enumerate(zip(steps, answers), 1):
                label = f'№{n}, пара {pair}, вариант {v}, шаг {i}'
                a = step['a']
                require(type(a) in (int, Decimal, float) and F(str(a)) == reference,
                        f'{label}: в банке {a}, по расчёту {reference}')
                for wrong in step.get('mistakes', {}):
                    require(F(wrong.replace("−", "-").replace(",", ".")) != reference,
                            f'{label}: верный ответ помечен ошибкой')
    require(not keys, f'Без проверки остались {keys}')
    print('PASS: 42 карточки, 126 числовых ответов. Письменные доказательства проверяются отдельно.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', nargs='?', type=Path)
    check(load(parser.parse_args().html))
