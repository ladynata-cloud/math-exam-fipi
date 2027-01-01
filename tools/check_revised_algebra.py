#!/usr/bin/env python3
"""Recompute domain restrictions, solution sets, models and graphs.

Read only the displayed questions, answers and domain lines from the published
bank. No use of factory parameters, check metadata or precomputed answer keys.
The complementary 16 packs are checked in teacher-next-independent-check.py.
"""
from pathlib import Path
import json
import re
import runpy
from collections import Counter
import sympy as S

HERE = Path(__file__).resolve().parent
BANK = HERE.parent / 'pedagogam/raboty/bank.json'
notation = runpy.run_path(str(HERE / 'teacher-next-independent-check.py'))
x, y = notation['x'], notation['y']
eq = notation['eq']
solution_set = notation['solution_set']
roots_answer = notation['roots_answer']
R = S.S.Reals
TOPICS = {
    'domains', 'rational', 'fraction-operations', 'log-equations',
    'inequalities', 'inequality-systems', 'quadratic-inequalities',
    'systems', 'nonlinear-systems', 'line', 'quadratic-function',
    'derivative-applications', 'trig-equations', 'arithmetic-progression',
    'geometric-progression', 'antiderivatives', 'derivatives',
}


def expression(source):
    """Convert a school formula from one of the reviewed templates."""
    source = source.replace('⁴', '^4').replace('√(', 'sqrt(')
    source = re.sub(r'(sin|cos) x', r'\1(x)', source)
    return notation['expression'](source)


def numbers(source):
    return [int(z) for z in re.findall(r'-?\d+', source.replace('−', '-'))]


def relations(formula):
    if formula == 'Решений нет.':
        return S.EmptySet
    if formula.startswith('Все действительные'):
        return R - S.FiniteSet(*numbers(formula))
    return solution_set(formula.split('. ')[0])


def system(equations):
    formulas = []
    for clause in re.split(r'[;,] ', equations):
        left, right = clause.split(' = ')
        formulas.append(expression(left) - expression(right))
    return S.solve(formulas, (x, y), dict=True)


def parameter(ans, letter):
    value = re.fullmatch(fr'{letter} = ([−0-9]+)\.', ans)[1]
    return expression(value)


def check_systems(topic, i, q, ans):
    values = numbers(ans)
    if topic == 'systems' and (' общие точки?' in q or 'бесконечно много' in q):
        first, second = q.split('y = ', 1)[1].split(' и ')
        lhs, rhs = re.split(' общие| имеет', second)[0].split(' = ')
        reduced = S.expand(expression(lhs).subs(y, expression(first)))
        assert x not in reduced.free_symbols
        if rhs == 'b':
            eq(reduced, parameter(ans, 'b'))
        else:
            if 'Где вторая прямая пересекает Oy' in q:
                ans, intercept = ans.split('. (')
                ans += '.'
                x0,y0 = numbers(intercept)
                assert x0 == 0 and expression(lhs).subs({x:x0, y:y0}) == expression(rhs)
            assert ans == ('Да, прямые совпадают.' if reduced == expression(rhs)
                           else 'Нет, прямые параллельны.')
        return
    if topic == 'nonlinear-systems' and q.startswith('При каком a система'):
        radius2, u, v = values
        assert 'x² + y² = a' in q and numbers(q) == [v]
        assert S.solveset(x*x + v*v - radius2, x, R) == S.FiniteSet(u)
        return
    if topic == 'systems' and i == 1:
        first, second = q.split('прямые ')[1].split(' общую')[0].split(' и ')
        assert not system(first + ', ' + second) and ans == 'Общих точек нет.'
    elif topic == 'systems' and i in (3, 4):
        p, r = numbers(q)
        a, b = values
        if i == 3:
            assert (2*a+b, 3*b-a) == (p, r)
        else:
            assert a > 0 and b > 0 and (2*a+3*b, 3*a+2*b) == (p, r)
    elif topic == 'nonlinear-systems' and i == 4:
        a, b = values
        assert a > 0 and b > 0 and numbers(q) == [2*(a+b), a*b]
    else:
        formulas = re.sub(r'^Решите систему:? ', '', q).rstrip('.')
        roots = {(d[x], d[y]) for d in system(formulas)}
        assert len(values) == 2*len(roots)
        assert roots == set(zip(values[::2], values[1::2]))


def check_domain(i, q, ans):
    if q.startswith('Для какого a'):
        formula, requested = q.split('y = ')[1].rstrip('?').split(' служит промежуток ')
        f = expression(formula.replace('a', str(parameter(ans, 'a'))))
        assert S.calculus.util.continuous_domain(f, x, R) == solution_set(requested)
        return
    formula = q.split('y = ')[1].split('.')[0].split(' найдите')[0]
    domain = S.calculus.util.continuous_domain(expression(formula), x, R)
    if i == 4:
        assert list(S.Intersection(domain, S.Integers)) == numbers(ans)
    else:
        assert domain == relations(ans), (domain, ans)
        if i == 1:
            assert (numbers(q)[-1] in domain) == ans.endswith('Да.')


def check_rational(topic, i, q, ans):
    if topic == 'fraction-operations' and q.startswith('Какой многочлен A'):
        left, right = q.split('выполнялось ')[1].rstrip('?').split(' = ')
        poly = expression(ans.split('A = ')[1])
        assert poly.is_polynomial(x) and 'x ≠ 0' in q
        eq(expression(left.replace('A', '(' + str(poly) + ')')), expression(right))
        return
    if topic == 'rational' and q.startswith('Найдите число b'):
        left, right = q.split('если ')[1].split(' при любом')[0].split(' = ')
        assert S.solveset(expression(left.split('/')[1]), x, R) == S.FiniteSet(numbers(q)[-1])
        eq(expression(left.replace('b', str(parameter(ans, 'b')))), expression(right))
        return
    if topic == 'rational' and q.startswith('Ученик заменил'):
        formula = q.split('заменил ')[1].split(' на ')[0]
        f = expression(formula)
        pole, result = numbers(ans)
        assert S.solveset(expression(formula.split('/')[1]), x, R) == S.FiniteSet(pole)
        assert numbers(q)[-1] != pole
        eq(f, expression(ans.split(' при x ≠ ')[0]))
        eq(f.subs(x, numbers(q)[-1]), result)
        return
    # Record forbidden values BEFORE cancelling factors, including zeros
    # of a divisor. The first rational problem has two independent variables.
    if topic == 'rational':
        pattern = [r'дробь (.*?)\.', r'дробь (.*?)\.', r'дробь (.*?) и',
                   r'Упростите: (.*?)\.', r'дробь (.*?) и'][i]
        formula = re.search(pattern, q)[1]
    else:
        pattern = [r'дроби (.*?),', r'Вычтите: (.*?),', r'дробей (.*?)\.',
                   r'ОДЗ: (.*?)\.', r'выражение (.*?)\.'][i]
        formula = re.search(pattern, q)[1].replace(' и ', ' + ').replace(' : ', ' / ')
    if ' / ' in formula:
        dividend, divisor = formula.split(' / ')
        value = expression(dividend) / expression(divisor)
    else:
        value = expression(formula)
    eq(value, expression(ans.split(',')[0]))
    if topic == 'rational' and i == 0:
        assert S.factor(expression(formula.split('/')[1])) != 0
        denominator = expression(formula.split('/')[1])
        for symbol in (x, y):
            assert S.solve(denominator, symbol) == [0]
            assert f'{symbol} ≠ 0' in ans
        return
    poles = S.EmptySet
    for denominator in re.findall(r'/(\([^()]+\)|x)', formula):
        poles |= S.solveset(expression(denominator), x, R)
    if ' / ' in formula:
        poles |= S.solveset(expression(formula.split(' / ')[1]), x, R)
    given = q if topic == 'fraction-operations' and i == 1 else ans
    excluded = set()
    for n in re.findall(r'x ≠ ([−±]?\d+)', given):
        if n.startswith('±'):
            excluded.update((int(n[1:]), -int(n[1:])))
        else:
            excluded.add(int(n.replace('−', '-')))
    assert poles == S.FiniteSet(*excluded), (poles, excluded)
    if topic == 'rational' and i == 4:
        point = numbers(q)[-1]
        assert point not in poles
        eq(expression(formula).subs(x, point), numbers(ans)[-1])


def check_log(q, ans, sol):
    if ' = log_' in q:
        (base, left), (other, right) = re.findall(r'log_(\d+)\((.*?)\)', q)
        assert base == other and int(base) > 1
        left, right = expression(left), expression(right)
        domain = S.Intersection(*(S.solve_univariate_inequality(f > 0, x, relational=False)
                                  for f in (left, right)))
        shown, root = ans.split('ОДЗ ')[1].split('. Корень ')
        assert solution_set(shown) == domain
        assert S.solveset(left-right, x, domain) == roots_answer(root)
        return
    base, argument, value = re.search(r'log_(\d+)\((.*?)\) = ([−\d]+)', q).groups()
    argument = expression(argument)
    domain = S.solve_univariate_inequality(argument > 0, x, relational=False)
    target = S.Integer(base)**expression(value)
    expected = S.solveset(argument-target, x, domain)
    if '±' in ans:
        magnitude = numbers(ans)[0]
        shown = S.FiniteSet(-magnitude, magnitude)
    else:
        shown = roots_answer(ans.split(',')[0])
    assert expected == shown
    shown_domain = re.search(r'ОДЗ: ([^.,]+)', sol + ' ' + ans)[1]
    assert domain == relations(shown_domain)


def check_inequalities(topic, i, q, ans):
    if topic == 'inequalities' and q.startswith('При каком числе a'):
        lhs, target = q.split('неравенства ')[1].rstrip('?').split(' задаётся условием ')
        assert solution_set(lhs.replace('a', str(parameter(ans, 'a')))) == solution_set(target)
        return
    if topic == 'quadratic-inequalities' and q.startswith('При каком b'):
        b, root = numbers(ans)
        lhs = q.split('неравенство ')[1].split(' имеет')[0]
        assert solution_set(lhs.replace('b', str(b))) == S.FiniteSet(root)
        return
    q = q.removesuffix(' Покажите решение на числовой прямой.')
    if topic == 'inequality-systems':
        if q.startswith('При каком a'):
            a, root = numbers(ans)
            first, second = q.split('система ')[1].split(' имеет')[0].replace('a', str(a)).split(', ')
            assert (solution_set(first) & solution_set(second)) == S.FiniteSet(root)
            return
        if 'Изобразите оба луча' in q:
            left, right = map(solution_set, q.split('систему ')[1].split('.')[0].split(', '))
            if ans.startswith('Лучи '):
                rays, conclusion = ans[5:].split('. ')
                assert list(map(solution_set, rays.split(' и '))) == [left, right]
                assert conclusion == 'Решений нет.' and (left & right) == S.EmptySet
            else:
                assert ans.startswith('Единственное решение ')
                assert (left & right) == roots_answer(ans.removeprefix('Единственное решение '))
            return
        if ans.startswith('Количество решений'):
            count, ans = ans.split('. ')
            assert numbers(count) == [len(numbers(ans))]
        formulas = re.split(r'[: ]система |: ', q)[-1].split('?')[0]
        first, second = re.split(r'; |, ', formulas)
        expected = solution_set(first) & solution_set(second)
        if i >= 3:
            assert list(S.Intersection(expected, S.Integers)) == numbers(ans)
            return
    else:
        formula = re.split(r'неравенств[оа] ', q)[1]
        if 'Укажите абсциссу вершины' in formula:
            formula = formula.split('. ')[0]
            quadratic = expression(re.split(r' [<>≤≥] ',formula)[0])
            ans, axis = ans.split('. x = ')
            ans += '.'
            assert S.degree(quadratic,x) == 2
            assert S.diff(quadratic,x).subs(x,expression(axis)) == 0
        expected = solution_set(formula)
        if i == 4:
            if topic == 'inequalities':
                assert S.Intersection(expected, S.Integers).sup == expression(ans)
            else:
                assert list(S.Intersection(expected, S.Integers)) == numbers(ans)
            return
    assert expected == relations(ans), (expected, ans)


def check_graphs(topic, i, q, ans, sol):
    if topic == 'line' and q.startswith('Задайте формулой'):
        f = expression(q.split('y = ')[1].split(' и ')[0])
        g = expression(ans.split('y = ')[1])
        a, b = numbers(q)[-2:]
        eq(f.diff(x), g.diff(x))
        assert g.subs(x, 0) != f.subs(x, 0)
        eq(g.subs(x, a), b)
        return
    if topic == 'line' and q.startswith('Постройте график y = '):
        f = expression(q.split('y = ')[1].split('.')[0])
        a, b, c, d = numbers(sol.split(' пересекает')[0])
        assert a != c and f.subs(x, a) == b and f.subs(x, c) == d
        assert S.solve_univariate_inequality(f <= 0, x, relational=False) == solution_set(ans)
        return
    if topic == 'quadratic-function':
        if q.startswith('Параболу y = x² сдвинули'):
            a, b = numbers(q)
            f, vertex = ans.split('y = ')[1].split('. Вершина ')
            assert 'вправо' in q and 'вверх' in q and numbers(vertex) == [a, b]
            eq(expression(f), (x-a)**2 + b)
            return
        if i == 1 and q.startswith('Найдите нули'):
            i, ans = 2, ans.replace(' и x = ', '; ')
        elif i == 2 and q.startswith('Найдите вершину'):
            i = 1
    if topic == 'line':
        if i == 0:
            f = expression(q.split('y = ')[1].split(',')[0])
            eq(f.subs(x, numbers(q)[-1]), expression(ans))
        elif i == 1:
            f = expression(q.split('y = ')[1].split(' найдите')[0])
            assert S.solveset(f-numbers(q)[-1], x, R) == roots_answer(ans)
        elif i == 2:
            f = expression(q.split('y = ')[1].split('.')[0])
            a, b, c, d = numbers(ans.split('Ответ:')[0])
            assert a != c and f.subs(x, a) == b and f.subs(x, c) == d
            assert S.solve_univariate_inequality(f <= 0, x, relational=False) == solution_set(ans.split('Ответ: ')[1])
        else:
            f, g = [expression(term.split(' и ')[0].split(',')[0]) for term in q.split('y = ')[1:]]
            a, b = numbers(ans)
            assert S.solveset(f-g, x, R) == S.FiniteSet(a) and f.subs(x, a) == b
        return
    f = expression(q.split('y = ')[1].split('.')[0])
    if i == 0:
        eq(f.subs(x, numbers(q)[-1]), expression(ans))
    elif i == 2:
        assert S.solveset(f, x, R) == roots_answer(ans)
    else:
        a, b = numbers(ans)[:2]
        assert f.diff(x).subs(x, a) == 0 and f.subs(x, a) == b
        if i == 1:
            assert S.solveset(f, x, R) == S.EmptySet and 'Пересечений нет' in ans
        elif i == 3:
            assert f.diff(x, 2) < 0
        else:
            assert S.solveset(f, x, R) == S.FiniteSet(*numbers(ans)[2:4])
            assert S.solve_univariate_inequality(f < 0, x, relational=False) == solution_set(ans.split('Ответ: ')[1])


def check_progressions(topic, i, q, ans):
    data = numbers(q)
    if topic == 'geometric-progression' and q.startswith('Могут ли числа'):
        a, b, c = data
        ratio = S.Rational(b, a)
        if 'Каким должен быть третий член' in q:
            ans, third = ans.split('. Третий член ')
            ans += '.'
            assert numbers(third) == [b*ratio]
        if c == b*ratio:
            assert ans.startswith('Да, q = ') and numbers(ans) == [ratio]
        else:
            assert ans == 'Нет.'
        return
    if topic == 'arithmetic-progression':
        if i == 0:
            first, d = data
            expected = first+4*d
        elif i == 1:
            a, b = data
            expected = S.Rational(b-a, 4)
        elif i == 2:
            # The coefficient of d cancels in the sum around a₃.
            expected = sum(data[0] + k*x for k in range(-2, 3))
        elif i == 3:
            first, fourth, term = data
            expected = 1 + S.Rational(3*(term-first), fourth-first)
            if 'Является ли' in q:
                if 'Найдите также a₆' in q:
                    ans, sixth = ans.split('. a₆ = ')
                    ans += '.'
                    assert numbers(sixth) == [first + 5*S.Rational(fourth-first,3)]
                assert ans == (f'Да, n = {expected}.' if expected.is_integer and expected > 0 else 'Нет.')
                return
        else:
            first, d = data
            expected = sum(first + k*d for k in range(12))
    elif i == 0:
        first, p, d = data
        expected = first*S.Rational(p, d)**3
    elif i == 1:
        a, b = data
        expected = S.real_root(S.Rational(b, a), 3)
    elif i == 2:
        a, b = data
        expected = sum(a*S.Rational(b, a)**k for k in range(5))
    elif i == 3:
        first, ratio, term = data
        n = int(expression(ans))
        assert n > 0 and ratio > 1 and first*ratio**(n-1) == term
        return
    else:
        a, b = data
        ratio = S.sqrt(S.Rational(b, a))
        assert numbers(ans) == [a/ratio, sum(a*ratio**k for k in range(-1, 3))]
        return
    eq(expected, expression(ans))


def check_trig(q, ans):
    if 'cos(2x) = 1' in q or 'Запишите общее решение' in q:
        lo, hi = map(expression, re.search(r'\[(.*?); (.*?)\)', q).groups())
        if 'cos(2x) = 1' in q:
            assert ans.startswith('Два корня, ')
            listed = ans.split(', ')[1]
            first = S.Integer(0)
        else:
            rhs = q.split('tg x = ')[1].split('.')[0]
            target = expression(re.sub(r'√(\d+)', r'sqrt(\1)', rhs))
            start, listed = ans.split('x = ')[1].split(' + πk, k — целое. На полуинтервале ')
            first = expression(start)
            eq(S.tan(first), target)
        left, right = [S.ceiling((z-first)/S.pi) for z in (lo, hi)]
        shown = [expression(z) for z in listed.rstrip('.').split(' и ')]
        assert len(shown) == 2 and shown == [first+k*S.pi for k in range(left, right)]
        return
    trig, value, lower, upper = re.search(r'(sin|cos|tg) x = (.*?) на полуинтервале \[(.*?); (.*?)\)', q).groups()
    f = {'sin': S.sin, 'cos': S.cos, 'tg': S.tan}[trig]
    interval = S.Interval.Ropen(expression(lower), expression(upper))
    roots = S.solveset(f(x)-expression(value), x, domain=interval)
    shown = [expression(t.removeprefix('x = ')) for t in ans.split(' или ')]
    assert len(shown) == len(set(shown)) and roots == S.FiniteSet(*shown), (roots, shown)


def check_calculus(topic, i, q, ans):
    if topic == 'derivatives' and q.startswith('В какой точке'):
        f = expression(q.split('f(x) = ')[1].split(' равна')[0])
        assert S.solveset(f.diff(x), x, R) == roots_answer(ans)
        return
    if topic == 'antiderivatives' and q.startswith('При каком a'):
        primitive = q.split('F(x) = ')[1].split(' является')[0]
        f = expression(q.split('f(x) = ')[1].split(' на всей')[0])
        eq(expression(primitive.replace('a', str(parameter(ans, 'a')))).diff(x), f)
        return
    if topic == 'derivative-applications' and 'f′(x) = ' in q:
        derivative = expression(q.split('f′(x) = ')[1].split('.')[0])
        inc, dec = ans.split('Возрастает на ')[1].split(', убывает на ')
        assert solution_set(inc) == S.solve_univariate_inequality(derivative >= 0, x, relational=False)
        assert solution_set(dec) == S.solve_univariate_inequality(derivative <= 0, x, relational=False)
        return
    if topic == 'derivatives':
        f = expression(q.split('f(x) = ')[1].split(' найдите')[0])
        derivative = f.diff(x)
        if i == 3:
            eq(derivative.subs(x,-1)-derivative.subs(x,1), expression(ans))
        else:
            eq(derivative, expression(ans.split(' = ')[1]))
    elif topic == 'antiderivatives':
        if i == 4:
            f = expression(q.split('y = ')[1].split(' и осью')[0])
            a, b = sorted(S.solve(f, x))
            assert f.subs(x, (a+b)/2) > 0
            eq(S.integrate(f, (x, a, b)), expression(ans.split(' кв.')[0]))
            return
        f = expression(q.split('f(x) = ')[1].split(' проходит')[0])
        if i == 3:
            a, b = numbers(q.split(' функции')[0])
            eq(S.integrate(f, (x, a, b)), expression(ans))
        else:
            primitive = expression(ans.split(' = ')[1].split(' + C')[0])
            eq(primitive.diff(x), f)
            if i == 2:
                a, b = numbers(q.split('через ')[1])
                eq(primitive.subs(x, a), b)
            else:
                assert ans.endswith(' + C.')
    elif i == 2:
        f = expression(q.split('y = ')[1].split(' при')[0])
        point = numbers(q)[-1]
        tangent = expression(ans.split(' = ')[1])
        assert S.degree(tangent, x) <= 1
        eq(f.subs(x, point), tangent.subs(x, point))
        eq(f.diff(x).subs(x, point), tangent.diff(x))
    else:
        if i == 4:
            f = expression(q.split('s(t) = ')[1].split(' дана')[0].replace('t', 'x')).diff(x)
        else:
            f = expression(q.split('f(x) = ')[1].split(' на отрезке')[0])
        if i == 0:
            a, b = numbers(ans)
            assert a == b and f.diff(x).subs(x,a) == 0 and f.diff(x,2) > 0
            assert ans.startswith('Убывает на (−∞;') and 'возрастает на [' in ans
        elif i == 1:
            a, b = numbers(ans)
            assert S.solveset(f.diff(x), x, R) == S.FiniteSet(a, b)
            assert f.diff(x,2).subs(x,a) < 0 < f.diff(x,2).subs(x,b)
        else:
            a, b = numbers(q.split('[')[1])
            candidates = S.solveset(f.diff(x), x, S.Interval(a, b)) | S.FiniteSet(a, b)
            point, value = numbers(ans) if i == 4 else reversed(numbers(ans))
            assert point in candidates and f.subs(x,point) == value
            assert value == min(f.subs(x,p) for p in candidates)


def check(topic, i, q, ans, sol):
    if topic == 'domains':
        check_domain(i, q, ans)
    elif topic in ('rational', 'fraction-operations'):
        check_rational(topic, i, q, ans)
    elif topic == 'log-equations':
        check_log(q, ans, sol)
    elif topic in ('inequalities', 'inequality-systems', 'quadratic-inequalities'):
        check_inequalities(topic, i, q, ans)
    elif topic in ('systems', 'nonlinear-systems'):
        check_systems(topic, i, q, ans)
    elif topic in ('line', 'quadratic-function'):
        check_graphs(topic, i, q, ans, sol)
    elif topic in ('arithmetic-progression', 'geometric-progression'):
        check_progressions(topic, i, q, ans)
    elif topic == 'trig-equations':
        check_trig(q, ans)
    elif topic in ('derivatives', 'derivative-applications', 'antiderivatives'):
        check_calculus(topic, i, q, ans)
    else:
        raise AssertionError(topic)


def main(packs):
    counts = Counter()
    for pack in packs:
        topic = pack['id'].removeprefix('alg-')
        if topic not in TOPICS:
            continue
        for variant in pack['variants']:
            for kind in ('sr', 'kr'):
                for i, task in enumerate(variant[kind]):
                    try:
                        check(topic, i, task['q'], task['a'], task['solution'])
                    except Exception as error:
                        raise AssertionError((topic, variant['name'], kind, i+1, task['q'], task['a'])) from error
                    counts[topic] += 1
    assert counts == Counter({t: 36 for t in TOPICS}), counts
    print(f'REVISED_ALGEBRA_OK: {sum(counts.values())} displayed tasks, {len(counts)} topics.')


if __name__ == '__main__':
    from importlib import import_module

    builder = import_module('build-pedagogam-textbook-pdfs')
    main(builder.load_packs(school=False))
    published = json.loads(BANK.read_text(encoding='utf-8'))
    assert published == builder.load_packs(), 'Published school bank differs from builder'
    main(published)
