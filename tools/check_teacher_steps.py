"""Check intermediate numeric equalities, separately from final answer keys.

Restrict this to self-contained calculations. An equality such as x + 4 = 7
must not be interpreted as the claim +4 = 7. Comparisons, formulas with
variables, degree notation, mixed numbers and TeX are outside this parser.
"""
import ast
from fractions import Fraction
from operator import add, mul, sub, truediv
from pathlib import Path
import json
import re

BASE = Path(__file__).resolve().parents[1] / 'pedagogam'
OPERATORS = {ast.Add: add, ast.Sub: sub, ast.Mult: mul, ast.Div: truediv}
RUN = re.compile(r'[\d,.()²³·×+−: =/^%-]+')
SYMBOL = re.compile(r'[A-Za-z_′°π√₀-₉]')


def number(text):
    value = text.strip(' ,.')
    if not value or re.search(r'\d +\d', value):
        return None
    value = value.translate(str.maketrans({'−':'-', '·':'*', '×':'*', ':':'/', ',':'.',
                                         '²':'**2', '³':'**3', '^':'**'}))
    # A printed simple fraction is one operand, including after division.
    value = re.sub(r'(?<![.\d])(\d+)/(\d+)(?![.\d])', r'(\1/\2)', value)
    value = re.sub(r'(\d+(?:\.\d+)?)%', r'(\1/100)', value)
    value = re.sub(r'(?<=\d|\))\(', '*(', value)

    def read(node):
        if isinstance(node, ast.Constant) and type(node.value) in (int,float):
            return Fraction(ast.get_source_segment(value, node))
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -read(node.operand)
        if isinstance(node, ast.BinOp):
            a, b = read(node.left), read(node.right)
            if isinstance(node.op, ast.Pow) and b.denominator == 1 and 0 <= b <= 12:
                return a**int(b)
            if type(node.op) in OPERATORS:
                return OPERATORS[type(node.op)](a,b)
        raise ValueError('not a numeric expression')

    try:
        return read(ast.parse(value, mode='eval').body)
    except (SyntaxError, ValueError):
        return None


def steps(text):
    # A full stop separates complete calculations. In particular,
    # “на 10. −72 : 4” must not be interpreted as a subtraction from 10.
    text = re.sub(r'(?<=\d)\.(?=\s+[-−]?\d)', ';', text)

    def contradiction(match):
        # A purported impossibility is a mathematical claim too. Check the
        # negation of the displayed equality, even if its sides are changed.
        lhs, rhs = map(int, match.groups())
        assert lhs != rhs, ('True equality labelled impossible', match[0])
        return ';'

    text = re.sub(r'Равенство (\d+) = (\d+) неверно при любом x\.', contradiction, text)
    for match in RUN.finditer(text):
        if '=' not in match[0]:
            continue
        parts = match[0].split('=')
        if SYMBOL.search(text[match.start()-1:match.start()]):
            parts[0] = ''
        if SYMBOL.search(text[match.end():match.end()+1]):
            parts[-1] = ''
        values = list(map(number, parts))
        for a, b in zip(values, values[1:]):
            if a is not None and b is not None:
                yield a,b


def solutions():
    for p in json.loads((BASE/'raboty/bank.json').read_text()):
        if p['id'] == 'alg-roots':  # teacher_roots_check parses the full TeX
            continue
        for v in p['variants']:
            for kind in ('sr','kr'):
                for i,t in enumerate(v[kind],1):
                    yield (p['id'],v['name'],kind,i), t['solution']
    for p in json.loads((BASE/'raboty/word-packs.json').read_text())['packs']:
        for v in p['variants']:
            for t in v['tasks']:
                for step in t['solution']:
                    yield t['id'], step.replace('[[','').replace(']]','')
    for p in json.loads((BASE/'materialy/materials.json').read_text()):
        if p['slug']=='procenty':
            for v in p['variants']:
                for i,(_,answer) in enumerate(v['tasks'],1):
                    yield (p['slug'],v['name'],i), answer


def check():
    assert list(steps('Для x − 13 = 6 вычислим 13 + 6 = 19.')) == [(19,19)]
    assert list(steps('Не хватает 17 − 13 = 6 см.')) == [(4,6)]
    assert list(steps('Умножим на 10. −72 : 4 = −18.')) == [(-18,-18)]
    assert list(steps('3 + 2 = 5. −72 : 4 = −13.')) == [(5,5),(-18,-13)]
    assert list(steps('Равенство 8 = 9 неверно при любом x. 3 + 2 = 5.')) == [(5,5)]
    try:
        list(steps('Равенство 8 = 8 неверно при любом x.'))
    except AssertionError:
        pass
    else:
        raise AssertionError('The contradiction check accepted a true equality')
    count = 0
    for source, solution in solutions():
        for lhs, rhs in steps(solution):
            assert lhs == rhs, (source, solution, lhs, rhs)
            count += 1
    assert count > 1000
    print('TEACHER_NUMERIC_STEPS_OK', count)


if __name__=='__main__':
    check()
