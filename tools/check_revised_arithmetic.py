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
import json
from math import gcd, lcm
from itertools import product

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
    def divisor_claim(m):
        nonlocal count
        fn = gcd if m[1]=='НОД' else lcm
        assert fn(int(m[2]), int(m[3])) == int(m[4]), solution
        count += 1
        return '✓'
    plain = re.sub(r'(НОД|НОК)\((\d+), (\d+)\) = (\d+)', divisor_claim, plain)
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
    if topic == 'decimals' and question.startswith('При сложении столбиком'):
        left, right, wrong = map(compute, re.findall(r'\d+,\d+',question))
        assert wrong == left/10 + right != left + right
        expected = left + right
    elif topic == 'decimals' and question.startswith('Вычислите: '):
        expected = compute(question[len('Вычислите: '):-1])
    elif re.fullmatch(r'Вычислите [0-9 +−·:/(),²³]+\.', question):
        expected = compute(question[len('Вычислите '):-1])
    elif topic == 'common-denominator' and index == 5:
        values = list(map(Fraction,re.findall(r'\d+/\d+',question)))
        assert len(values)==3 and answer.count('<')==2
        assert list(map(Fraction,re.findall(r'\d+/\d+',answer)))==sorted(values)
        d=lcm(*(v.denominator for v in values))
        assert integers(solution)==[d]+[int(d*v) for v in values]
        return True
    elif topic == 'fraction-multiply-divide' and question.startswith('Дробь '):
        dividend,quotient = map(Fraction,re.findall(r'\d+/\d+',question))
        expected = dividend/quotient
    elif topic == 'mixed-fractions' and question.startswith('Какое из чисел'):
        parse=lambda t: list(map(compute,re.findall(r'\d+[,/]\d+',t)))
        a,b = parse(question)
        assert parse(answer)==[max(a,b),abs(a-b)] and 'больше на' in answer
        return True
    elif topic == 'signed-add-subtract' and 'каждый пропуск' in question:
        a,b,c,target = map(compute,re.findall(r'−?\d+',question))
        signs = {'+':1,'−':-1}
        assert [re.findall('[+−]',answer)]==[list(k) for k in product(signs,repeat=2)
            if a+signs[k[0]]*b+signs[k[1]]*c==target]
        return True
    elif topic == 'signed-multiply-divide' and question.startswith('Делимое равно'):
        dividend,quotient = map(compute,re.findall(r'−?\d+(?:,\d+)?',question))
        expected = dividend/quotient
    elif topic == 'complex-fractions' and question.startswith('В выражении '):
        body, divisor = question.removeprefix('В выражении ').split(' деление заменили умножением на ')
        expected = compute(body)
        den = compute(divisor.rstrip('.').split('.')[0])
        assert den != 0 and den != 1 and den == compute(body.split(' : ')[1])
        assert compute(re.search(r'то есть (\d+/\d+)', solution)[1])*den == 1
    elif topic == 'complex-fractions' and index == 5:
        a, b, c, d, e, f, g, h = integers(question)
        expected = (Fraction(a,b) + Fraction(c,d)) / (Fraction(e,f) - Fraction(g,h))
    elif topic == 'percent-growth':
        first, second = integers(question)
        if question.startswith('За три года'):
            expected = Fraction(100*(second-first), 3*first)
            assert answer.endswith(' %')
        elif index == 2:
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
        elif index == 3 and 'все натуральные делители' in question:
            assert reply == sp.divisors(data[0])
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
    elif topic == 'fraction-add-subtract' and question.startswith('К некоторой дроби'):
        addend, total = map(Fraction, re.findall(r'\d+/\d+', question))
        expected = total - addend
    elif topic == 'fraction-add-subtract' and index == 5:
        a, b, c, d = integers(question)
        expected = 1 - 2*Fraction(a,b) + Fraction(c,d)
    elif topic == 'decimals' and question.startswith('За ленту '):
        price, bag, total = map(compute, re.findall(r'\d+,\d+',question))
        expected = (total-bag)/price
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
        elif index == 4 and 'больше первого' in question:
            u, diff, total = values
            assert total == 180
            angles = [u, u+diff, total-2*u-diff]
            assert min(angles)>0 and integers(answer)==[angles[2]]
            largest=max(angles)
            name = 'тупоугольный' if largest>90 else 'прямоугольный' if largest==90 else 'остроугольный'
            assert answer.endswith(name+'.')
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
        if index == 1 and 'обратном пути' in question:
            t, v, r = nums
            assert integers(answer) == [2*t*v, Fraction(t*v,r)]
            return True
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


def main(published):
    packs = [p for p in published if p["id"].startswith("arith-")]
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
    decimal = next(p for p in packs if p['id'] == 'arith-decimals')
    assert len(packs) == 45 and len(questions) == (1632 if len(decimal['variants'][0]['sr']) == 7 else 1620)
    assert checked['equalities'] >= 1200 and checked['independent'] >= 416, checked
    print(f"{len(questions)} distinct questions. {checked['numeric']} numeric keys checked. "
          f"{checked['independent']} recomputed from printed text. "
          f"{checked['equalities']} numerical equalities in worked solutions verified.")


if __name__ == '__main__':
    from importlib import import_module

    builder = import_module('build-pedagogam-textbook-pdfs')
    main(builder.load_packs(school=False))
    source = Path(__file__).resolve().parents[1] / 'pedagogam/raboty/bank.json'
    published = json.loads(source.read_text(encoding='utf-8'))
    assert published == builder.load_packs(), 'Published school bank differs from builder'
    from school_edition.required_steps import verified_main_questions
    main(verified_main_questions(published))
