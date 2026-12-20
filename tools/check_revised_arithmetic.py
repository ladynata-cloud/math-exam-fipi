#!/usr/bin/env python3
"""Check displayed arithmetic answers, including both rebuilt sixth-grade topics.

The checks for explicit expressions, growth, prime factors and selected story
problems read the printed data, independently from the authoring parameters.
For other numeric tasks we also compare the rendered answer to the exact key.
"""
from collections import Counter
from fractions import Fraction
from functools import lru_cache
from math import isqrt, prod
from pathlib import Path
import re
import runpy

import sympy as sp


def printed_number(answer):
    """Read decimal, integer, fraction or mixed number, ignoring trailing units."""
    match = re.match(r'(-?\d+)(?:,(\d+)| (\d+)/(\d+)|/(\d+))?(?=\s|°|$)',
                     answer.replace('−', '-'))
    assert match, answer
    integer, decimal, numerator, denominator, divisor = match.groups()
    if decimal:
        return Fraction(integer + '.' + decimal)
    if numerator:
        return int(integer) + Fraction(int(numerator), int(denominator))
    return Fraction(int(integer), int(divisor or 1))


@lru_cache(maxsize=4096)
def compute(text):
    """Parse each printed fraction as a single operand, especially after ÷."""
    text = text.replace('-', '−')
    assert re.fullmatch(r'[0-9 +−·:/(),²³]+', text), text
    text = re.sub(r'(\d+) +(\d+)/(\d+)', r'(\1+\2/\3)', text)
    text = re.sub(r'([0-9]+/[0-9]+)', r'(\1)', text)
    return sp.sympify(text.replace(',', '.').replace('−', '-').replace('·', '*')
                      .replace(':', '/').replace('²', '**2').replace('³', '**3'),
                      rational=True)


def integers(text):
    return list(map(int, re.findall('[0-9]+', text)))


def check_solution(solution):
    """Recalculate all complete numerical equalities, including chained steps.

    Skip pieces of symbolic equations such as the suffix of "5x − 3 = 7".
    Exact decimal arithmetic also tests the calculations made with π ≈ 3.14.
    """
    plain = solution.replace('°', '')
    count = 0
    for match in re.finditer(r'[ 0-9+\-−·:/(),²³=]+', plain):
        claim = match.group().strip(' ,.:')
        if '=' not in claim or claim.startswith('=') or claim.endswith('='):
            continue
        if match.start() and plain[match.start()-1].isascii() and plain[match.start()-1].isalpha():
            continue
        values = [compute(side.strip()) for side in claim.split('=')]
        assert len(set(values)) == 1, (solution, claim, values)
        count += len(values)-1
    return count


def verify(topic, index, question, answer, solution):
    """Return True only for an independent calculation from the visible text."""
    if re.fullmatch(r'Вычислите [0-9 +−·:/(),²³]+\.', question):
        expected = compute(question[len('Вычислите '):-1])
    elif topic == 'complex-fractions' and index == 5:
        a, b, c, d, e, f, g, h = integers(question)
        expected = (Fraction(a,b) + Fraction(c,d)) / (Fraction(e,f) - Fraction(g,h))
    elif topic == 'percent-growth':
        first, second = integers(question)
        if index == 2:
            expected = Fraction(second*100, 100+first)
        else:
            increase = Fraction(first*second, 100)
            current = first + increase
            compound = current + current*second/100
            expected = {1: increase, 3: first + 3*increase, 4: compound-current,
                        5: compound-first-2*increase}[index]
    elif topic == 'prime-factorization':
        data, reply = integers(question), integers(answer)
        if index == 1:
            assert reply == [n for n in data if sp.isprime(n)]
        elif index == 2:
            assert reply[0] == data[0] == prod(reply[1:])
            assert all(map(sp.isprime, reply[1:]))
        elif index == 3:
            assert data[0] == prod(data[1:]) * reply[0] and sp.isprime(reply[0])
        elif index == 4:
            factors = sorted(sp.factorint(data[0]))
            assert reply == factors + [len(factors)]
        else:
            n, multiplier, root = data[0], *reply
            assert n*multiplier == root**2
            assert all(isqrt(n*m)**2 != n*m for m in range(1, multiplier))
        return True
    elif topic == 'fraction-add-subtract' and index == 5:
        a, b, c, d = integers(question)
        expected = 1 - 2*Fraction(a,b) + Fraction(c,d)
    elif topic == 'decimals' and index == 5:
        first, price, second, other, paid = re.findall(r'\d+(?:,\d+)?', question)
        expected = int(paid) - compute(first)*int(price) - compute(second)*int(other)
    elif topic == 'pie-diagrams' and index == 5:
        students = integers(question)
        assert sum(students) > 0
        assert [Fraction(n*360,sum(students)) for n in students] == integers(answer)
        return True
    elif topic == 'triangle-types':
        values = integers(question)
        if index in (1, 2):
            if index == 2:
                perimeter, a, b = values
                values = [a, b, perimeter-a-b]
                assert integers(answer) == [values[2]]
            assert sum(values) > 2*max(values)
            kind = {2: 'Равнобедренный', 3: 'Разносторонний'}[len(set(values))]
            assert kind in answer
        elif index == 3:
            angle = values[0]
            assert (('Остроугольный' if angle<90 else 'Тупоугольный' if angle>90
                     else 'Прямоугольный') in answer)
        elif index == 4:
            assert sum(values[:2]) + integers(answer)[0] == 180
        else:
            side, perimeter = values
            base = perimeter - 2*side
            increase = 3*side - perimeter
            assert 0 < base < side and increase == integers(answer)[0]
            assert integers(solution) == [
                perimeter, 2, side, base, side, base, increase
            ], (question, solution)
        return True
    elif topic == 'motion':
        nums = integers(question)
        if index == 1:
            expected = prod(nums)
        elif index == 2:
            distance, elapsed, stop = nums
            expected = Fraction(distance, elapsed-stop)
        elif index == 3:
            a, v, stop, b, w = nums
            expected = 60*(Fraction(a,v)+Fraction(b,w)) + stop
        elif index == 4:
            distance, v, w, elapsed = nums
            expected = abs(distance-(v+w)*elapsed)
        else:
            slow, delay, fast = nums
            expected = Fraction(slow*delay*fast, fast-slow)
    else:
        return False
    assert printed_number(answer) == expected, (question, answer, expected)
    return True


def main():
    source = Path(__file__).resolve().parent / 'teacher-banks/arithmetic.py'
    packs = runpy.run_path(str(source))['build']()
    questions = set()
    checked = Counter()
    for pack in packs:
        topic = pack['id'].removeprefix('arith-')
        for variant in pack['variants']:
            for kind in ('sr', 'kr'):
                for i, task in enumerate(variant[kind], 1):
                    q, answer = task['q'], task['a']
                    assert q not in questions, q
                    questions.add(q)
                    checked['equalities'] += check_solution(task['solution'])
                    derived = verify(topic, i, q, answer, task['solution'])
                    assert derived or topic not in (
                        'percent-growth', 'complex-fractions', 'fraction-add-subtract',
                        'prime-factorization', 'motion', 'triangle-types', 'decimals'
                    ), (topic, q)
                    if derived:
                        checked['independent'] += 1
                    claim = task['check']
                    if claim['kind'] == 'expression' and 'x' not in claim['expr']:
                        assert printed_number(answer) == Fraction(claim['expected']), (q, answer, claim)
                        checked['numeric'] += 1
    assert len(packs) == 45 and len(questions) == 1620
    assert checked['equalities'] >= 1200, checked
    print(f"{len(questions)} distinct questions. {checked['numeric']} numeric keys checked. "
          f"{checked['independent']} recomputed from printed text. "
          f"{checked['equalities']} numerical equalities in worked solutions verified.")


if __name__ == '__main__':
    main()
