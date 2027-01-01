#!/usr/bin/env python3
"""Verify the 145 school-edition pairs after building pedagogam/raboty/bank.json.

Run from the repository root with python3 tools/check_school_edition.py.
The standard PDF and exercise checks run separately. These checks cover source
alignment, changed items, the two tiers of roots, and repeated SR/KR blocks.
They cannot establish empirical classroom timing or the quality of a proof.
"""
from collections import Counter
from copy import deepcopy
from importlib import import_module
import json
from pathlib import Path
import re

import school_edition
import teacher_roots_check

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / 'pedagogam' / 'raboty' / 'bank.json'
# Work numbers refer to the ID-based topic map in school_edition, not file order.
PRIORITY = frozenset('''
    6k 15k 21s 21k 25k 34s 34k 35k 41s 41k 59k 87s 87k 90s 90k
    93k 98k 99s 102s 102k 109k 120k 129s 129k 143k
'''.split())


def signature(question):
    return re.sub(r'[0-9]+', '#', question)


def repeats(packs):
    """Count topics with the same four templates across all eight variants,
    and separately count SR/KR pairs matching inside a single variant."""
    topics = pairs = 0
    for pack in packs:
        blocks = [tuple(signature(t['q']) for t in v[k][:4])
                  for v in pack['variants'] for k in ('sr', 'kr')]
        topics += len(set(blocks)) == 1
        pairs += sum(a == b for a, b in zip(blocks[::2], blocks[1::2]))
    return topics, pairs


def check_scores(pack):
    is_roots = pack['id'] == 'alg-roots'
    if is_roots:
        teacher_roots_check.check(pack['variants'])
    for variant in pack['variants']:
        sr = [t['points'] for t in variant['sr']]
        kr = [t['points'] for t in variant['kr']]
        if is_roots:
            assert sr == [2]*4 and kr == [2]*4 + [3, 3]
            assert sum(kr[:5]) == 11 and kr[5] == 3
            extra = variant['kr'][5]
            assert extra['q'].startswith('Дополнительно, вне отметки. ')
            assert extra['rubric'].startswith('Вне отметки. ')
        elif pack['id'] == 'arith-decimals':
            assert sr == [1,1,1,1,2,2,2] and kr == [2]*5
        else:
            assert sr == [1, 1, 2, 2] and kr == [2]*5, pack['id']


def check_variant_regressions(packs):
    """A correct printed result alone does not establish equal difficulty."""
    from school_edition import equivalence

    for variant in packs[137]['variants']:
        t = variant['kr'][4]
        direction = 'Увеличилась' if 'радиус увеличили' in t['q'] else 'Уменьшилась'
        factor = int(re.search(r'в (\d+) раз', t['q'])[1])
        assert t['a'].endswith(f'{direction} в {factor**2} раз.'), t

    for topic, kind, pos, mutation in (
        (4, 'sr', 1, dict(q='Вычислите: 2,3 + 0,42.', a='2,72')),  # no carry
        (4, 'sr', 2, dict(q='Вычислите: 8,0 − 1,25.', a='6,75')),
        (4, 'sr', 4, dict(q='Вычислите: 0,62 · 0,3.', a='0,186')),
        (4, 'sr', 5, dict(q='Вычислите: 1,2 : 3.', a='0,4')),  # no appended zero
        (4, 'kr', 1, dict(q='Вычислите 16,23 + 5,3 + 0,08.', a='21,61')),
        (30, 'sr', 3, dict(q='Решите 4(x + 5) = 5x − 14.', a='x = 34')),
        (41, 'sr', 1, dict(q='Вычислите −28 : 1 · (−3).', a='84')),
        (15, 'sr', 2, dict(a=packs[15]['variants'][1]['sr'][1]['a'])),
    ):
        pack = deepcopy(packs[topic])
        pack['variants'][0][kind][pos-1].update(mutation)
        try:
            equivalence.check([pack])
        except ValueError:
            continue
        raise AssertionError(('Undetected difficulty regression', pack['id'], kind, pos))


def check(source, generated, published):
    """Compare every field of the output with both independent build paths."""
    assert len(source) == len(generated) == len(published) == 145
    expected = deepcopy(source)
    school_edition.apply(expected)
    # A missing application in load_packs() must fail even when both the
    # published JSON and the default build happen to be equally stale.
    for a, b, c in zip(expected, generated, published):
        assert a == b, ('Unexpected builder output', a['id'])
        assert a == c, ('Rebuild pedagogam/raboty/bank.json', a['id'])
    assert repeats(source) == (95, 392), ('Changed source baseline', repeats(source))
    assert repeats(published) == (0, 0), ('Repeated first four questions', repeats(published))

    old = school_edition.ordered(source)
    new = school_edition.ordered(published)
    grades = {i: f'{grade} класс' for grade, ids in school_edition.PRINT_GRADES.items()
              for i in ids}
    assert len(grades) == 25
    counts, questions, changed = Counter(), set(), set()
    for i, (before, pack) in enumerate(zip(old, new)):
        key = pack['id']
        for field in ('id', 'grade', 'subject', 'book_grades', 'books', 'source_refs'):
            assert pack[field] == before[field], (key, field)
        assert 'catalog_grade' not in pack and pack.get('print_grade') == grades.get(i), key
        assert pack['guide'].strip() and len(pack['guide']) <= 160, key
        assert [v['name'] for v in pack['variants']] == ['1', '2', '3', '4'], key
        check_scores(pack)
        for variant, base in zip(pack['variants'], before['variants']):
            if key == 'arith-pie-diagrams':
                assert variant['sr'][0].get('pie')
                assert variant['sr'][3].get('template_circle') and variant['kr'][4].get('template_circle')
            for kind in ('sr', 'kr'):
                decimal = key == 'arith-decimals' and kind == 'sr'
                original = base[kind]
                assert len(variant[kind]) == (7 if decimal else len(original)), key
                for n, item in enumerate(variant[kind], 1):
                    prev = original[n-1] if n <= len(original) else {}
                    identity = (key, variant['name'], kind, n)
                    counts['tasks'] += 1
                    if not decimal:  # The 7-task scale is verified in check_scores.
                        assert item['points'] == prev['points'], identity
                    assert item['q'] not in questions, ('Duplicate prompt', identity)
                    questions.add(item['q'])
                    for field in ('q', 'a', 'solution'):
                        assert isinstance(item[field], str) and item[field].strip(), (identity, field)
                        counts[field] += item[field] != prev.get(field)
                    if item['q'] != prev.get('q'):
                        changed.add(f'{i}{kind[0]}')
                        # Never leave a numerical self-check referring to the old task.
                        assert item['check'] == {'kind': 'manual', 'reason': item['solution']}, identity
    assert len(questions) == counts['tasks'] == 5236
    assert PRIORITY <= changed, ('Missing priority corrections', PRIORITY - changed)
    school_edition.verify(published)
    check_variant_regressions(new)
    return dict(topics=len(new), tasks=counts['tasks'], distinct_answer_sets=counts['tasks']//4,
                changed_work=len(changed),
                changed_questions=counts['q'], changed_answers=counts['a'],
                changed_solutions=counts['solution'], priority=len(PRIORITY),
                repeated_before=95, repeated_after=0, subject_checks=len(school_edition.SUBJECTS))


def check_supplements():
    """The three extra editable worksheets live outside the textbook bank."""
    from school_edition import equivalence
    source = json.loads((BANK.parent / 'word-packs.json').read_text(encoding='utf-8'))
    supplements = []
    for pack in source['packs']:
        variants = []
        for v in pack['variants']:
            tasks = [dict(q=t['prompt'], a=t['answer'].replace('[[','').replace(']]',''),
                          points=t['points'], solution=' '.join(t['solution'])) for t in v['tasks']]
            assert len(tasks) == 4
            variants.append(dict(sr=tasks))
        supplements.append(dict(id=pack['id'], variants=variants))
    assert len(supplements) == 3
    equivalence.check(supplements, kinds=('sr',))
    return sum(len(v['sr']) for p in supplements for v in p['variants'])


def main():
    if not __debug__:
        raise RuntimeError('Run without -O: mathematical checks use assertions.')
    builder = import_module('build-pedagogam-textbook-pdfs')
    source = builder.load_packs(school=False)
    generated = builder.load_packs(school=True)
    published = json.loads(BANK.read_text(encoding='utf-8'))
    result = check(source, generated, published)
    result["supplemental_tasks"] = check_supplements()
    print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    main()
