"""Exact regression checks for the four pairs of MathExam square-root papers.

Read the printed TeX expressions directly. Only the small subset used in the
worksheets is supported. No eval, symbolic parsing of code, or floating point.
"""
import re

import sympy as s
from sympy.calculus.util import continuous_domain

x, n = s.symbols('x n', real=True)


def math_fields(text):
    assert text.count('$') % 2 == 0, text
    return [f.strip() for f in re.findall(r'\$(.*?)\$', text, re.S)
            if f.strip() not in (r'\qquad', r'\quad')]


def expr(tex):
    """Integers, exact decimals, arithmetic, radicals, fractions and moduli."""
    raw = tex.replace('{,}', '.').replace(r'\cdot', '*').replace(r'\dfrac', r'\frac')
    raw = re.sub(r'\\(?:left|right|,|;|!)|\s', '', raw)
    tokens = [''] + re.findall(r'\d+(?:\.\d+)?|\\[a-z]+|.', raw)[::-1]

    def atom():
        token = tokens.pop()
        if token in ('(', '{', '|'):
            value = addition()
            assert tokens.pop() == {'(': ')', '{': '}', '|': '|'}[token], tex
            return s.Abs(value) if token == '|' else value
        if token == r'\sqrt':
            return s.sqrt(atom())
        if token == r'\frac':
            return atom() / atom()
        if token in ('x', 'n'):
            return x if token == 'x' else n
        assert re.fullmatch(r'\d+(?:\.\d+)?', token), tex
        return s.Rational(token)

    def product():
        result = s.S.One
        while True:
            value = atom()
            if tokens[-1] == '^':
                tokens.pop()
                value **= atom()
            result *= value
            if tokens[-1] == '*':
                tokens.pop()
            elif tokens[-1] not in ('x', 'n', '(', r'\sqrt', r'\frac'):
                return result

    def addition():
        value = s.S.Zero
        while True:
            sign = -1 if tokens[-1] == '-' else 1
            if tokens[-1] in ('+', '-'):
                tokens.pop()
            value += sign * product()
            if tokens[-1] not in ('+', '-'):
                return value

    result = addition()
    assert tokens == [''], tex
    return result


def chain(tex):
    parts = re.split(r'([=<>])', tex)
    values = [expr(f) for f in parts[::2]]
    for a, op, b in zip(values, parts[1::2], values[1:]):
        assert s.sign(s.simplify(a - b)) == {'=': 0, '<': -1, '>': 1}[op], tex
    return values[0], values[-1]


def roots(eq):
    result = s.EmptySet
    for sign in ('+', '-') if r'\pm' in eq else ('+',):
        a, b = map(expr, eq.replace(r'\pm', sign).split('='))
        found = s.solveset(a - b, x, s.Reals)
        assert found.is_FiniteSet, eq
        result |= found
    return result


def check_task(kind, num, advanced, task):
    q = math_fields(task['q'])
    solution = task['solution']
    steps = math_fields(solution)
    key = task.get('a')
    short = math_fields(key) if key else []
    if (kind, num) in [('sr', 1), ('sr', 3), ('kr', 1), ('kr', 2)]:
        assert len(q) == 2
        work = [f for f in steps if '=' in f]
        assert len(work) == 2
        if key:
            assert len(short) == 2
            for original, answer in zip(q, short):
                chain(original + '=' + answer)
        for original, calculation in zip(q, work):
            chain(original + '=' + calculation)
        for f in steps:
            if '=' not in f:
                chain(f)
    elif (kind, num) in [('sr', 2), ('kr', 3)]:
        assert len(q) == 2
        a, b = solution.split('б)')
        for i, (original, part) in enumerate(zip(q, [a, b])):
            expected = roots(original)
            equations = [f for f in math_fields(part) if 'x' in f and '=' in f]
            assert equations
            if key:
                replies = math_fields(key.split(',')[i])
                assert replies or 'нет корней' in key.split(',')[i]
                assert s.Union(*(roots(f if '=' in f else 'x='+f) for f in replies)) == expected
            if not expected:
                assert 'корней нет' in part.lower()
            else:
                assert s.Union(*(roots(f) for f in equations if f.startswith('x='))) == expected
            for f in equations:
                assert roots(f).is_subset(expected), f
    elif kind == 'sr' and advanced:
        boundary = int(re.fullmatch(r'x\s*\\ge\s*(\d+)', q[1])[1])
        assert roots(q[0]) == roots(steps[-2]) == s.FiniteSet(boundary)
        if key:
            assert short == [steps[-2]]
        chain(steps[-1])
    elif kind == 'sr':
        wrong, rhs = q[0].split('<')
        a, b = map(expr, wrong.split('='))
        assert a != b and b < expr(rhs)
        assert q[1] == wrong.split('=')[0] + '<' + rhs
        assert bool(a < expr(rhs)) == ('сравнения верен' in solution)
        if key:
            assert key == ('Сравнение верно' if a < expr(rhs) else 'Сравнение неверно')
        for f in steps:
            chain(f)
    elif num == 4:
        assert len(q) == 4
        comparisons = [f for f in steps if '<' in f or '>' in f]
        assert len(comparisons) == 2
        for i, proof in enumerate(comparisons):
            left, right = map(expr, q[2*i:2*i+2])
            start, end = chain(proof)
            if key:
                assert short[i] == ('<' if left < right else '>')
            if advanced and i == 0:
                assert left > 0 and right > 0
                left, right = left**2, right**2
            assert s.simplify(start-left) == s.simplify(end-right) == 0
    elif num == 5:
        f = expr(next(item for item in q if 'frac' in item))
        domain = continuous_domain(f, x, s.Reals)
        t = s.Symbol('t', positive=True)
        if not advanced:
            lo, hi = map(int, q[1].split('<x<'))
            assert lo < hi and s.Interval.open(lo, hi).is_subset(domain)
            # This substitution covers the complete open interval.
            value = f.subs(x, (lo+hi*t)/(1+t))
            answer = chain(steps[-1])[1]
            assert s.simplify(value-answer) == 0
            if key:
                assert s.simplify(answer-expr(short[0])) == 0
        else:
            bound = int(re.fullmatch(r'x\s*\\ne\s*(\d+)', steps[1])[1])
            assert domain == s.Interval(0, s.oo) - s.FiniteSet(bound)
            assert [re.sub(r'\s', '', steps[i]) for i in (0, 3, 5)] == [
                r'x\ge0', rf'0\lex<{bound}', f'x>{bound}']
            if key:
                assert short == [steps[i] for i in (4, 3, 6, 5)]
            for side, answer in zip((-1, 1), steps[4::2]):
                difference = s.factor(f) - expr(answer)
                assert s.simplify(difference.subs(x, bound + side*t)) == 0
    elif num == 6 and not advanced:
        # n*k^2 = m^2. Every admissible k^2 is a square divisor of m^2.
        m = expr(q[-1]) * s.sqrt(n)
        assert m.is_Integer and m > 0
        squares = {d for d in s.divisors(m**2) if s.sqrt(d).is_Integer}
        assert squares == set(map(int, re.findall(r'\d+', steps[-3].split(r'\in')[1])))
        ns = list(map(int, re.findall(r'\d+', steps[-1])))
        assert sorted(ns) == sorted(m**2 // d for d in squares)
        if key:
            assert short == [steps[-1]]
    elif num == 6:
        # Every solution produces one factor pair of a^2-b^2. Conversely,
        # each ordered pair of like parity, lo < hi, gives b=(hi-lo)/2 > 0.
        gap = expr(q[2])**2 - expr(q[1])**2
        assert gap.is_Integer and gap > 0
        pairs = {(d, gap//d) for d in s.divisors(gap)
                 if d*d < gap and (gap//d-d) % 2 == 0}
        assert pairs == {(int(a), int(b)) for a, b in re.findall(r'\((\d+),\s*(\d+)\)', solution)}
        answers = [int(f[2:]) for f in steps if f.startswith('n=')]
        assert sorted(answers) == sorted(((b-a)//2)**2 for a, b in pairs)
        if key:
            assert sorted(map(int, short[0].split(','))) == sorted(answers)
    else:
        raise AssertionError((kind, num))


def check(variants):
    assert [str(v['name']) for v in variants] == ['1', '2', '3', '4']
    for variant in variants:
        for kind, size in [('sr', 4), ('kr', 6)]:
            assert len(variant[kind]) == size
            for number, task in enumerate(variant[kind], 1):
                try:
                    check_task(kind, number, int(variant['name']) > 2, task)
                except Exception as exc:
                    raise AssertionError((variant['name'], kind, number, task['q'])) from exc


def check_marks(text, tasks, teacher, number):
    """Validate the actual grading, time and difficulty on a single variant."""
    assert number in (1, 2, 3, 4)
    points = [t['points'] for t in tasks]
    short = len(points) == 4
    assert points == ([2]*4 if short else [2, 2, 2, 2, 3, 3]), (number, points)
    level = 'Стандартный' if number <= 2 else 'Повышенный'
    assert level + ' уровень' in text, (number, level)
    duration = '15–20' if short else '40–45' if number <= 2 else '50–55'
    assert re.findall(r'\d+–\d+ минут', text) == [duration + ' минут'], (number, duration)
    assert 'Максимум' not in text and 'Всего' not in text
    expected = '8 баллов' if short else '11 баллов и 3 отдельно'
    assert [s.strip() for s in text.splitlines() if 'баллов' in s] == [expected], (number, expected)
    assert [int(n) for n in re.findall(r'(?m)^([0-9]+) балла(?:\.|$)', text)] == points, number
    if not short:
        assert sum(points[:-1]) == 11 and points[-1] == 3
        assert tasks[-1]['q'].startswith('Дополнительно, вне отметки.')
        assert tasks[-1]['rubric'].startswith('Вне отметки.')
        if teacher:
            assert '№1–5определяютотметку.№6оценитеотдельно.' in ''.join(text.split())
            assert text.count('3 балла. Вне отметки.') == 1
        else:
            assert text.count('Дополнительно, вне отметки.') == 1
    if teacher:
        scale = ('7–8 / «5» 6 / «4» 4–5 / «3» 0–3 / «2»' if short else
                 '10–11 / «5» 8–9 / «4» 6–7 / «3» 0–5 / «2»')
        assert ' '.join(text.split()).endswith(f'Отметки {scale} {expected}'), number
    else:
        assert 'Отметки' not in text and '«5»' not in text


def check_page(page, tasks, teacher, number):
    """Read every visible glyph and count the vector radical and fraction bars."""
    import unicodedata
    text = page.get_text()
    check_marks(text, tasks, teacher, number)
    def compact(s):
        return ''.join(unicodedata.normalize('NFKC', s).split())
    written = compact(text)
    source = 'solution' if teacher else 'q'
    tex = ''.join(t[source] for t in tasks)
    assert text.count('√') == tex.count(r'\sqrt')
    # Short horizontal rules inside the exercises only, excluding the form
    # fields at the top, the full-width separators, and the bottom marks.
    # On advanced papers the first radical bar starts at y = 174.6 bp,
    # immediately below the date rule at 167.5 bp.
    bars = [d['rect'] for d in page.get_drawings() if d['rect'].height < .01
            and 170 < d['rect'].y0 < 786 and 2 < d['rect'].width < 250]
    assert len(bars) == tex.count(r'\sqrt') + tex.count(r'\frac'), (number, len(bars))
    symbols = {'sqrt':'√', 'frac':'', 'cdot':'⋅', 'pm':'±', 'ne':'≠',
               'le':'≤', 'ge':'≥', 'in':'∈', 'qquad':'', '{':'{', '}':'}'}
    def glyphs(field):
        field = field.replace(r'\{', 'LEFT').replace(r'\}', 'RIGHT')
        field = re.sub(r'[{}^]', '', field).replace('-', '−')
        field = field.replace('LEFT', '{').replace('RIGHT', '}')
        return field
    for i, task in enumerate(tasks, 1):
        raw = task[source] + (f" {task['points']} балла. " + task['rubric'] if teacher else '')
        fields = raw.split('$')
        for j in range(1, len(fields), 2):
            # Translate operators before removing braces, so e.g. \sqrt{x} is unambiguous.
            part = re.sub(r'\\([a-z]+)', lambda m: symbols[m[1]], fields[j])
            fields[j] = glyphs(part)
        expected = compact(str(i) + '.' + ''.join(fields))
        assert expected in written, (number, i, expected, written)
