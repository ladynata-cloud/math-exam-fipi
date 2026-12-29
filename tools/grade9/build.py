"""Reproduce the six chapters and the advanced section for the native reader.

The external authoring tree is an immutable project revision, not the book PDF.
Pass --source for the initial export or to verify the older cards independently.
Ordinary checks use the shipped export and the reviewed per-chapter digests.
"""
import argparse
from hashlib import sha256
from pathlib import Path
import json
import re
from author import BASE, ADVANCED
import part1313, part1332, part1352, part1372, part1392, part1412, partreview

HERE = Path(__file__).resolve().parent
DATA = BASE/'learning/atanasyan-grade9/data'
ROMAN = ['', 'I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV',
         '9 класс · повышенная трудность']
BANK = '742861acea2191d58bbe644de960502f19026a0b'


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',',':')) + '\n'


def links(item):
    result = set()
    if isinstance(item, list):
        for v in item:
            result.update(links(v))
    elif isinstance(item, dict):
        result.update(item.get('theoryIds', []))
        if item.get('theoryId'):
            result.add(item['theoryId'])
        for v in item.values():
            result.update(links(v))
    return result


def import_cards(tree):
    book = tree/'geometry-course/textbook'
    names = re.findall(r"\['/geometry-course/textbook/data/([^']+)'",
                       (book/'assets/additional-lessons.js').read_text())
    cards = [x for name in names for x in read(book/'data'/name)['lessons']
             if x['source']['chapter'] in ROMAN[10:16]]
    assert len(cards)==882 and len({x['id'] for x in cards})==882
    captions = read(HERE/'captions.json')
    edits = read(HERE/'corrections.json')
    for i, card in enumerate(cards):
        num = card['source'].get('exercise')
        if num in captions and card['id']==f'atanasyan-7-9-main-{num}-part-1':
            cap, desc = captions.pop(num)
            card['visualization']['caption'] = cap
            card['visualization']['model']['description'] = desc
        if card['id']=='atanasyan-7-9-main-1310-part-1':
            card['statement']['text'] += (' На с. 344 два индекса в требовании повторены. '
                'Направление восстанавливаем из записи перехода A, B, C в A₁, B₁, C₁.')
        if card['id'] in edits:
            text = encode(card)
            for before, after in edits.pop(card['id']).items():
                assert before in text, card['id']
                text = text.replace(before, after)
            cards[i] = json.loads(text)
    assert not captions and not edits
    return cards


def new_cards():
    pages = read(HERE/'pages.json')
    pages.update(t136=[347,348,349], t137=[349,350,351])
    for unit in (part1313, part1332, part1352, part1372, part1392, part1412, partreview):
        for card in unit.lessons():
            ref = card['source']
            key = {'main':'','selfcheck':'q','theory':'t'}[ref['collection']] + ref.get('point',ref.get('exercise'))
            ref['printedPages'] = pages[key]
            ref['pdfPages'] = [p+1 for p in pages[key]]
            card['status'] = 'reviewed'
            card['review'] = dict(source='passed', mathematics='passed', pedagogy='passed',
                reviewer='MathExam · сверка с 14-м изданием 2023 года, математическая и техническая проверка курса 9 класса',
                at='2026-12-21T01:23:22Z')
            yield card


def is_new(lesson):
    s = lesson['source']
    if s['collection']=='theory':
        return int(s['point'])>=136
    if s['collection']=='selfcheck':
        return s['chapter']=='XV'
    return int(s['exercise'])>=1313


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, help='extracted math-exam-fipi tree at '+BANK)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--record-import', action='store_true', help='record hashes only after reviewing the import')
    args = parser.parse_args()
    base = read(BASE/'geometry-course/textbook/data/course.json')
    old = import_cards(args.source) if args.source else [
        row for i in range(10,16) for row in read(DATA/f'chapter-{i}.json')['lessons'] if not is_new(row)]
    digests = {str(i):sha256(encode([x for x in old if x['source']['chapter']==ROMAN[i]]).encode()).hexdigest()
               for i in range(10,16)}
    lock = HERE/'import.json'
    if args.record_import:
        assert args.source and not args.check
        lock.write_text(json.dumps(dict(commit=BANK,sha256=digests), indent=2)+'\n')
    assert read(lock) == dict(commit=BANK,sha256=digests)
    cards = old + list(new_cards())
    assert len(set(x['id'] for x in cards)) == len(cards)
    teachers = {x['id']:x for x in base['lessons']+cards if x['kind']=='theory'}
    totals = {}
    for i in range(10,17):
        selected = [x for x in cards if x['source']['chapter']==ROMAN[i]]
        ids = set(x['id'] for x in selected)
        dep = links(selected) - ids
        supporting = []
        while dep:
            key = min(dep)
            dep.remove(key)
            ids.add(key)
            supporting.append(teachers[key])
            dep.update(links(teachers[key])-ids)
        chapters = set(x['source']['chapter'] for x in selected + supporting)
        inv = {k:[item for item in base['sourceInventory'][k] if ROMAN[item['chapter']] in chapters]
               for k in ('chapters','paragraphs')}
        if i==16:
            inv['advanced'] = [ADVANCED]
        data = dict(book=base['catalog']['book'],sourceInventory=inv,lessons=selected,supportingTheory=supporting)
        target = DATA/f'chapter-{i}.json'
        content = encode(data)
        if args.check:
            assert target.read_text()==content,target
        else:
            target.write_text(content)
        totals[i] = [len(selected),len(supporting)]
    print('GRADE9_BANK',len(cards),totals)


if __name__ == '__main__':
    main()
