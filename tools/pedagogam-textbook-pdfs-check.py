#!/usr/bin/env python3
"""Check the published bank, exact mathematical claims and printable artifacts.

The numerical/symbolic claims are recomputed by SymPy, independently of each
authoring module. Semantic interpretation, proofs and variant difficulty need
the separate reading review; this program never labels those machine-verified.
"""
from pathlib import Path
from collections import Counter
import ast
import hashlib
import importlib.util
import json
import re
import sys
import zipfile
import fitz
import sympy as s

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'pedagogam/raboty'
symbols = {v: s.Symbol(v, real=True) for v in ('x', 'y', 'n', 'C', 'a', 'b', 't')}
allowed = {**symbols, 'pi': s.pi, 'E': s.E, 'oo': s.oo,
           **{n: getattr(s, n) for n in ('sqrt','sin','cos','tan','acos','log','exp','diff','integrate',
              'Rational','Abs','factorial','binomial','gcd','lcm','floor','ceiling')}}


def expr(value):
    value = str(value)
    tree = ast.parse(value, mode='eval')
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute) and node.attr != 'subs':
            raise ValueError('Forbidden method: ' + value)
        if isinstance(node, (ast.Subscript, ast.Lambda, ast.ListComp, ast.DictComp)):
            raise ValueError('Forbidden expression: ' + value)
        if isinstance(node, ast.Name) and node.id not in allowed:
            raise ValueError('Unknown name ' + node.id + ': ' + value)
        if isinstance(node, ast.Constant) and not isinstance(node.value, (int, float)):
            raise ValueError('Non-numeric literal: ' + value)
    return s.sympify(value, locals=allowed, rational=True)


def equal(left, right):
    return s.simplify(left - right) == 0


def check_fraction_layout(page, tasks, teacher):
    """Check the visible glyphs and bars separately from PDF ActualText."""
    expected = [fraction for task in tasks
                for key in (('a', 'solution') if teacher else ('q',))
                for fraction in re.findall(r'\d+/\d+', task[key])]
    digits = []
    for span in page.get_texttrace():
        text = ''.join(chr(char[0]) for char in span['chars'])
        if text.isdigit():
            left, top, right, bottom = span['bbox']
            digits.append((text, (left + right) / 2, (top + bottom) / 2))
    visible = []
    for drawing in page.get_drawings():
        for item in drawing['items']:
            if item[0] != 'l':
                continue
            start, end = item[1:3]
            if abs(start.y - end.y) > .1 or not 5 < end.x - start.x < 35:
                continue
            center = (start.x + end.x) / 2
            above = [text for text, x, y in digits if abs(x - center) < 1 and 1 < start.y - y < 12]
            below = [text for text, x, y in digits if abs(x - center) < 1 and 1 < y - start.y < 12]
            assert len(above) == len(below) == 1, ('Misaligned fraction', start, end)
            visible.append(f'{above[0]}/{below[0]}')
    assert visible == expected, ('Visible fractions differ from bank', page.number+1, visible, expected)


def main():
    packs = json.loads((OUT/'bank.json').read_text())
    specification = importlib.util.spec_from_file_location('teacher_pdf_builder', ROOT/'tools/build-pedagogam-textbook-pdfs.py')
    builder = importlib.util.module_from_spec(specification)
    specification.loader.exec_module(builder)
    assert packs == builder.load_packs(), 'Bank is stale: rebuild from modules and textbook coverage'
    assert (OUT/'index.html').read_text() == builder.page_html(packs), 'Catalog is stale: rebuild HTML'
    by_id = {p['id']: p for p in packs}
    normalize = lambda value: re.sub(r'\s+', '', value)
    manifest = json.loads((OUT/'manifest.json').read_text())
    assert len({p['id'] for p in packs}) == len(packs)
    assert {p['id'] for p in packs} == {p['id'] for p in manifest}
    expected_paths = set()
    for item in manifest:
        expected = {item['id']+'/'+name for name in ('samostoyatelnaya.pdf','samostoyatelnaya-otvety.pdf','kontrolnaya.pdf','kontrolnaya-otvety.pdf')}
        assert {f['path'] for f in item['files']} == expected
        expected_paths.update(expected)
    assert {str(p.relative_to(OUT)) for p in OUT.rglob('*.pdf')} == expected_paths, 'Orphan or missing PDF'
    counts = Counter()
    manual = []
    seen_questions = set()
    for pack in packs:
        assert re.fullmatch(r'[a-z0-9-]+', pack['id'])
        assert pack['books'] and pack['source_refs'] and pack['scope_note']
        for ref in pack['source_refs']:
            assert (ROOT/ref['path']).is_file(), (pack['id'], ref)
        assert [v['name'] for v in pack['variants']] == ['1','2','3','4']
        if 'book_grades' in pack:
            assert set(pack['book_grades']) == set(pack['books']), pack['id']
            assert all(gs and all(g in range(5,12) for g in gs) for gs in pack['book_grades'].values()), pack['id']
        for kind in ('sr','kr'):
            signatures = [tuple(t['q'] for t in v[kind]) for v in pack['variants']]
            assert len(set(signatures)) == 4, ('Duplicate complete variant',pack['id'],kind)
        if pack['id'] == 'alg-roots':
            # Multi-part tasks, exact arithmetic, solution sets and proofs.
            # The dedicated checker reads the actual typeset formula strings.
            from teacher_roots_check import check
            check(pack['variants'])
            for variant in pack['variants']:
                for kind, points in [('sr', [2]*4), ('kr', [2]*4 + [3, 3])]:
                    assert [t['points'] for t in variant[kind]] == points
                    for task in variant[kind]:
                        assert all(task[key].strip() for key in ('q', 'solution', 'a', 'rubric'))
                        seen_questions.add(task['q'])
                        counts['root_tasks'] += 1
            counts['packs'] += 1
            continue
        for variant in pack['variants']:
            scheme = [1,1,1,1,2,2,2] if pack['id'] == 'arith-decimals' else [1,1,2,2]
            assert len(variant['sr']) == len(scheme) and len(variant['kr']) == 5
            assert [t['points'] for t in variant['sr']] == scheme
            assert [t['points'] for t in variant['kr']] == [2,2,2,2,2]
            for kind in ('sr','kr'):
                for i, task in enumerate(variant[kind], 1):
                    identity = (pack['id'], variant['name'], kind, i)
                    assert all(isinstance(task[k],str) and task[k].strip() for k in ('q','a','solution')), identity
                    assert not re.search(r'\{(?:answer|root|[a-z])\}', task['q']+task['a']+task['solution']), identity
                    check = task['check']
                    ckind = check['kind']
                    try:
                        if ckind == 'expression':
                            assert equal(expr(check['expr']),expr(check['expected'])), (check, identity)
                        elif ckind == 'identity':
                            assert equal(expr(check['lhs']),expr(check['rhs'])), (check, identity)
                        elif ckind == 'equation':
                            left,right = expr(check['lhs']),expr(check['rhs'])
                            roots = [expr(r) for r in check['roots']]
                            assert all(equal(left.subs(symbols['x'],r),right.subs(symbols['x'],r)) for r in roots), (check,identity)
                            actual = s.solveset(left-right,symbols['x'],domain=s.S.Reals)
                            assert actual == s.FiniteSet(*roots), (actual,check,identity)
                        elif ckind == 'manual':
                            assert check['reason'].strip(), identity
                            manual.append({'pack':pack['id'],'variant':variant['name'],'work':kind,'task':i,
                                           'question':task['q'],'answer':task['a'],'solution':task['solution']})
                        else:
                            raise ValueError('Unknown check kind: ' + ckind)
                    except Exception as error:
                        raise ValueError(f'{identity}: {error}') from error
                    counts[ckind] += 1
                    seen_questions.add(task['q'])
        counts['packs'] += 1
    for item in manifest:
        for artifact in item['files']:
            path=OUT/artifact['path']
            assert hashlib.sha256(path.read_bytes()).hexdigest()==artifact['sha256'],path
            document=fitz.open(path)
            assert len(document)==4, (path,len(document))
            for n,page in enumerate(document,1):
                assert abs(page.rect.width-595.276)<.1
                text=page.get_text()
                assert f'Вариант {n}' in text, (path,n)
                assert 'MathExam' in text, (path, n)
                assert '\ufffd' not in text and '\x00' not in text, (path,n)
                pack = by_id[item['id']]
                kind = 'sr' if path.name.startswith('samostoyatelnaya') else 'kr'
                teacher = 'otvety' in path.name
                if pack['id'] == 'arith-fraction-add-subtract':
                    check_fraction_layout(page, pack['variants'][n-1][kind], teacher)
                grade = pack.get('print_grade', pack['grade'])
                assert normalize(grade) in normalize(text), (path,n,'stale grade')
                if pack['id'] == 'alg-roots':
                    # The roots checker verifies the exact 8 or 11+3 point
                    # policy, including time, optional task and grading scale.
                    from teacher_roots_check import check_page
                    check_page(page, pack['variants'][n-1][kind], teacher, n)
                else:
                    caption = 'Всего' if teacher else 'Максимум'
                    total = sum(t['points'] for t in pack['variants'][n-1][kind])
                    assert re.search(rf'{caption}:?\s*{total}\s*баллов', text), (path,n,'score')
                    for task_index, task in enumerate(pack['variants'][n-1][kind], 1):
                        for key in (('a','solution') if teacher else ('q',)):
                            expected_text = f'{task_index}. {task[key]}' if key in ('q','a') else task[key]
                            assert normalize(expected_text) in normalize(text), (path,n,key,'PDF content differs from bank')
                for block in page.get_text('dict')['blocks']:
                    for line in block.get('lines',[]):
                        for span in line['spans']:
                            x0,y0,x1,y1=span['bbox']
                            assert 20<=x0<=x1<=page.rect.width-20 and 15<=y0<y1<=page.rect.height-10, (path,n,span)
                if 'otvety' not in path.name:
                    assert 'Ответы, решения' not in text and 'Критерии' not in text, (path,n)
            counts['pdfs']+=1
            counts['pages']+=len(document)
        with zipfile.ZipFile(OUT/item['id']/'komplekt.zip') as z:
            assert len(z.namelist())==4 and z.testzip() is None
            for f in item['files']:
                assert z.read(f['path'])==(OUT/f['path']).read_bytes()
    with zipfile.ZipFile(OUT/'mathexam-raboty-pdf.zip') as z:
        assert len(z.namelist())==4*len(packs) and set(z.namelist())==expected_paths and z.testzip() is None
        for item in manifest:
            for f in item['files']:
                assert z.read(f['path'])==(OUT/f['path']).read_bytes()
    from teacher_print_check import check_pairs
    check_pairs(packs)
    from check_teacher_steps import check as check_steps
    check_steps()
    prompts = [t['q'] for pack in packs for variant in pack['variants']
               for role in ('sr', 'kr') for t in variant[role]]
    for extra in json.loads((OUT/'word-packs.json').read_text())['packs']:
        prompts.extend(t['prompt'].replace('[[','').replace(']]','')
                       for v in extra['variants'] for t in v['tasks'])
    percent, = [p for p in json.loads((OUT.parent/'materialy/materials.json').read_text())
                if p['slug']=='procenty']
    prompts.extend(q for v in percent['variants'] for q, _ in v['tasks'])
    duplicates = [q for q,n in Counter(' '.join(q.split()) for q in prompts).items() if n>1]
    assert not duplicates, ('Repeated assignment', duplicates[:3])
    print(f'ALL_WORKS_OK {len(prompts)} distinct prompts including supplements')
    print('TEACHER_TEXTBOOK_PDFS_OK ' + json.dumps(dict(counts),ensure_ascii=False))
    print(f'Unique question texts: {len(seen_questions)}. Reading review required for {len(manual)} claims.')


if __name__=='__main__':
    main()
