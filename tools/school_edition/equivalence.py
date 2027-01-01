"""Cross-variant checks for the printed school edition, before PDF or DOCX export."""
from fractions import Fraction
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[2]
DECIMAL_POINTS = [1, 1, 1, 1, 2, 2, 2]


def decimal_solution(kind, v):
    a, result = v['a'], v['answer']
    x = int(a.replace(',', ''))
    if kind == 'dec_add':
        return f"Совместим запятые. {a}0 + {v['b']} = {result}."
    if kind == 'dec_sub':
        return f"Дополним число до сотых. {a}0 − {v['b']} = {result}."
    if kind == 'dec_mul_int':
        n = v['n']
        return f'Умножим без запятой. {x} · {n} = {x*n}. Отделим один знак справа.'
    if kind == 'dec_mul_leading_zero':
        y = int(v['b'].replace(',', ''))
        return f'{x} · {y} = {x*y}. Отделим три знака справа, дописав ноль слева.'
    if kind == 'dec_div_int_append_zero':
        n = v['n']
        return f'Перейдём к сотым. {10*x} : {n} = {10*x//n}. Запишем результат в сотых.'
    if kind == 'dec_div_shift_append':
        y = int(v['b'].replace(',', ''))
        return f'Умножим оба числа на 100. Получим {10*x} : {y} = {result}.'
    if kind == 'dec_error_align':
        return f"Десятые сложили с сотыми. Совместим запятые. {a}0 + {v['b']} = {result}."
    raise ValueError(kind)


def decimal_sheet(pack):
    # The classroom cards, PDFs and editable documents must have exactly the
    # same questions. Reject stale/malformed data before assembling a pack.
    sheet = json.loads(subprocess.check_output(
        ['node', 'scripts/validate-raboty-invariants.mjs', '--json', 'arith-decimals'],
        cwd=ROOT, encoding='utf-8'))
    pack['sr_minutes'] = sheet['durationMin']
    for j,variant in enumerate(pack['variants']):
        tasks = []
        for slot in sheet['slots']:
            v = slot['variants'][j]
            tasks.append(dict(q=v['prompt'], a=v['answer'], points=slot['points'],
                              solution=decimal_solution(slot['kind'], v)))
        variant['sr'] = tasks


def key(text):
    text = ' '.join(text.strip().rstrip('.').lower().replace('−','-').split())
    if re.fullmatch(r'-?\d+(?:[.,/]\d+)?',text):
        return Fraction(text.replace(',','.'))
    return text


# Count operations and required reasoning, independently of the values and
# the order of the four variants. Do not treat a unary minus as subtraction.
BARRIERS = re.compile(
    r'[·:÷%°²³⁴⁵√=]|sin|cos|ctg|tg|log|ln|докажите|проверьте|обоснуйте|'
    r'постройте|сравните|периметр|площадь|объём|угол|вероятност|кратн|'
    r'остаток|решите|значение|вычислите|округлите|диаметр|радиус')
TRIVIAL = re.compile(
    r'(?:[·×÷:]\s*|(?:умножьте|разделите)\s+\d+\s+на\s+)[01](?![\d,/.]\d|[\dа-яa-z])'
    r'|(?<![\d,./])\b[01]\s*[·×]', re.IGNORECASE)
LINEAR_TERM = re.compile(r'([+-]?)(\d+(?:,\d+)?)?·?(?:x|\(x[+-]\d+\))(?:[/:](\d+))?')


def linear_coefficient(question):
    """Read a(x ± b), ax, (x ± b)/c or x : c from displayed linear equations."""
    if '=' not in question or 'x' not in question:
        return None

    def side(text):
        terms = LINEAR_TERM.findall(text.replace(' ', '').replace('−', '-'))
        return sum((-1 if sign == '-' else 1) * Fraction((a or '1').replace(',', '.'))
                   / int(d or '1') for sign, a, d in terms)

    left, right = question.split('=', 1)
    value = abs(side(left) - side(right))
    return 'zero' if value == 0 else 'unit' if value == 1 else 'nontrivial'


def profile(name, q):
    if name == 'alg-trig-equations':
        # ±1 and ±√3 are both standard exact values of the tangent.
        q = q.replace('√3', '3')
    out = BARRIERS.findall(q.lower())
    if name in ('arith-equations6', 'alg-linear', 'arith-expressions-equations'):
        out.append(linear_coefficient(q))
    if name.startswith('arith-'):
        out.append(bool(re.search(r'\d,\d', q)))
    return tuple(out)


def decimal_check(kind, pos, t, path):
    """Read the printed worksheet, independently of the JS card parameters."""
    values = re.findall(r'\d+(?:,\d+)?', t['q'])
    numbers = [Fraction(v.replace(',', '.')) for v in values]
    if re.search(r'\d+[.,]0+\b', t['q']) or any(x in (0, 1) for x in numbers):
        raise ValueError(f'{path} — фиктивные дробные разряды или простой операнд')
    a, b = numbers[:2]
    if kind == 'sr':
        # Number of decimal places, including the first incorrectly aligned sum.
        places = [(1,2), (1,2), (1,0), (2,1), (1,0), (1,2), (1,2,2)]
        if tuple(len(s.partition(',')[2]) for s in values) != places[pos-1]:
            raise ValueError(f'{path} — изменено число десятичных знаков')
        result = (a+b, a-b, a*b, a*b, a/b, a/b, a+b)[pos-1]
        if pos == 1:
            valid = a%1 + b%1 > 1
        elif pos == 2:
            valid = a%1 < b%1 and (b*10)%1 != 0
        elif pos == 3:
            valid = result%1 and (a%1)*b > 1
        elif pos == 4:
            valid = 0 < result < Fraction(1,10) and (100*result)%1 != 0
        elif pos == 5:
            valid = 0 < result < 1 and (10*result)%1 and not (100*result)%1
        elif pos == 6:
            valid = b < Fraction(1,10) and result.denominator == 1 and (a*10)%int(b*100)
        else:
            valid = a/10 + b == numbers[2] != result
    elif pos == 1:
        c = numbers[2]
        result = a+b+c
        valid = a%1 + b%1 >= 1 and (10*a)%1 + (10*c)%1 >= 1
    elif pos == 2:
        total = numbers[2]
        result = (total-b)/a
        valid = total%1 < b%1 and (total*10)%1 < (b*10)%1 and result%1
    elif pos == 3:
        result = (a+b)*numbers[2]
        valid = a%1 + b%1 >= 1 and result%1
    elif pos == 4:
        c,d = numbers[2:]
        result = a/b + c*d
        valid = (a/b)%1 and (c*d)%1 and (a/b)%1 + (c*d)%1 >= 1
    elif pos == 5:
        c,d,paid = numbers[2:]
        result = paid - a*b - c*d
        valid = (a*b).denominator == (c*d).denominator == 1 and result > 0
    else:
        raise ValueError(path)
    if not valid or key(t['a'].split()[0]) != result:
        raise ValueError(f'{path} — неверный ответ или изменён вычислительный барьер')


def check(packs, kinds=('sr','kr')):
    for pack in packs:
        name = pack['id']
        if len(pack['variants']) != 4:
            raise ValueError(f'{name} — требуется четыре варианта')
        for kind in kinds:
            works = [v[kind] for v in pack['variants']]
            if not all(works):
                raise ValueError(f'{name} {kind} — пустой вариант')
            for pos, column in enumerate(zip(*works, strict=True), 1):
                path = f'{name} {kind} №{pos}'
                for field in ('q','a'):
                    if len({key(t[field]) for t in column}) != 4:
                        raise ValueError(f'{path} — совпадают условия или ответы ({field})')
                if len({t['points'] for t in column}) != 1:
                    raise ValueError(f'{path} — разные баллы')
                # The existing two-tier roots worksheet explicitly groups
                # variants 1–2 and 3–4. Its keys must still all be distinct.
                groups = (column[:2], column[2:]) if name == 'alg-roots' else (column,)
                for group in groups:
                    if len({profile(name,t['q']) for t in group}) != 1:
                        raise ValueError(f'{path} — различаются операции или типы заданий')
                for t in column:
                    if not all(t[field].strip() for field in ('q','a','solution')):
                        raise ValueError(f'{path} — неполное задание')
                    if TRIVIAL.search(t['q']):
                        raise ValueError(f'{path} — умножение или деление на 0 или 1')
                    if name == 'arith-decimals':
                        decimal_check(kind, pos, t, path)
            if name == 'arith-decimals' and kind == 'sr':
                if any([t['points'] for t in tasks]!=DECIMAL_POINTS for tasks in works):
                    raise ValueError('Неверная разбалловка самостоятельной по десятичным дробям')
