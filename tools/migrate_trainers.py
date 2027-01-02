#!/usr/bin/env python3
"""Build the public trainer shell manifest. Never rewrite a mathematical source.

Run from the project root: python3 tools/migrate_trainers.py --dry-run
Use --apply to update the marked manifest in assets/trainer-frame.js, then
--check in CI. A source snapshot is unnecessary: HTML, inline scripts, board
adapters, book and download editions remain byte-for-byte untouched. The
existing navigator on each supported standalone page loads the public shell.
"""
from argparse import ArgumentParser
from pathlib import Path
import json
import re
import sys

# Use a single grade only when it is known. Mixed curricula return to the
# catalogue. Don't infer an OGE parent from a boilerplate link in the source.
EXPLICIT = {
    5: 'vilenkin5-35 summa-raznost-759',
    6: ('negative-numbers-line negative-numbers negative-numbers-alternative '
        'who-is-stronger desyatichnye-drobi-level-1 procenty-cherez-1 '
        'central-symmetry-6 symmetry-6 prosto-procenty-6-part2'),
    7: 'angles-7 linear-function-lab jsxgraph-midpoint',
    8: 'pythagoras-lab grade8-roots-pythagoras',
    'ОГЭ': 'task19-trainer task14-progressions-trainer drobi-oge-trainer',
    'ЕГЭ профиль': ('ege-profile-task3-stereometry-catalog ege-profile-vectors-trainer '
                    'ege-t1-planimetry-generator ege-t2-vectors-trainer '
                    'inequalities-workshop-ege18 credit-differential-payment-trainer '
                    'finance-nonstandard-trainer'),
}


def build(root):
    html = (root / 'index.html').read_text(encoding='utf-8')
    cards = re.findall(r'<(?:article|li) [^>]*data-(?:card|lesson)\b[^>]*>.*?</(?:article|li)>', html, re.S)
    parents = {}
    for card in cards:
        grade = re.search(r'data-grades="([5-9]|1[01])"', card)
        link = re.search(r'href="(?:[.]/|/trainers/)([\w-]+)\.html"', card)
        if grade and link:
            parents[link[1]] = int(grade[1])
    for group, files in EXPLICIT.items():
        for name in files.split():
            parents[name] = group
    buckets = {}
    for page in sorted(root.glob('*.html')):
        if page.is_symlink() or page.name == 'index.html':
            continue
        html = page.read_text(encoding='utf-8')
        if '/assets/assistant/navigator-widget.js' not in html or re.search(r'http-equiv=["\x27]?refresh', html, re.I):
            continue
        if not re.search(r'<title>[^<>]+</title>', html, re.I):
            raise ValueError(f'Check title in {page}')
        key = page.stem
        group = parents.get(key, 'Тренажёры')
        if re.match(r'oge(?:-task|13-|-[0-9]|-written)', key):
            group = 'ОГЭ'
        if 'informatics' in key:
            group = 'Тренажёры'
        buckets.setdefault(str(group), []).append(key)
    if 'negative-numbers-line' not in buckets.get('6', []):
        raise ValueError('No public grade 6 number line in the given directory')
    return {label: ' '.join(buckets[label]) for label in sorted(buckets)}


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('trainers'))
    mode = parser.add_mutually_exclusive_group()
    for action in ('apply', 'dry-run', 'check'):
        mode.add_argument('--' + action, action='store_true')
    args = parser.parse_args()
    out = args.root.resolve().parent / 'assets' / 'trainer-frame.js'
    groups = build(args.root)
    before = out.read_text(encoding='utf-8')
    start, end = '/* trainer-parents:start */', '/* trainer-parents:end */'
    if out.is_symlink() or before.count(start) != 1 or before.count(end) != 1:
        raise ValueError('Check trainer-frame.js manifest boundaries')
    a, tail = before.split(start)
    _, b = tail.split(end)
    after = a + start + '\n' + json.dumps(groups, ensure_ascii=False, indent=2) + '\n' + end + b
    print('Public standalone routes:', sum(len(v.split()) for v in groups.values()))
    for parent, stems in groups.items():
        print(f'{parent}: {len(stems.split())}')
    if before == after:
        print('Manifest is up to date.')
    elif args.apply:
        tmp = out.with_suffix('.js.tmp')
        with tmp.open('x', encoding='utf-8') as stream:
            stream.write(after)
        tmp.replace(out)
        print('Updated', out.name)
    else:
        print('Manifest would change. No files written.')
        if args.check:
            sys.exit(1)


if __name__ == '__main__':
    main()
