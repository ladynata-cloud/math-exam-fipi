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
        else:
            assert sr == [1, 1, 2, 2] and kr == [2]*5, pack['id']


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
                assert len(variant[kind]) == len(base[kind]), key
                for n, (item, prev) in enumerate(zip(variant[kind], base[kind]), 1):
                    identity = (key, variant['name'], kind, n)
                    counts['tasks'] += 1
                    assert item['points'] == prev['points'], identity
                    assert item['q'] not in questions, ('Duplicate prompt', identity)
                    questions.add(item['q'])
                    for field in ('q', 'a', 'solution'):
                        assert isinstance(item[field], str) and item[field].strip(), (identity, field)
                        counts[field] += item[field] != prev[field]
                    if item['q'] != prev['q']:
                        changed.add(f'{i}{kind[0]}')
                        # Never leave a numerical self-check referring to the old task.
                        assert item['check'] == {'kind': 'manual', 'reason': item['solution']}, identity
    assert len(questions) == counts['tasks'] == 5224
    assert PRIORITY <= changed, ('Missing priority corrections', PRIORITY - changed)
    school_edition.verify(published)
    return dict(topics=len(new), tasks=counts['tasks'], changed_work=len(changed),
                changed_questions=counts['q'], changed_answers=counts['a'],
                changed_solutions=counts['solution'], priority=len(PRIORITY),
                repeated_before=95, repeated_after=0, subject_checks=len(school_edition.SUBJECTS))


def main():
    if not __debug__:
        raise RuntimeError('Run without -O: mathematical checks use assertions.')
    builder = import_module('build-pedagogam-textbook-pdfs')
    source = builder.load_packs(school=False)
    generated = builder.load_packs(school=True)
    published = json.loads(BANK.read_text(encoding='utf-8'))
    print(json.dumps(check(source, generated, published), ensure_ascii=False))


if __name__ == '__main__':
    main()
