"""Extract four numbered grade-nine chapters from the reviewed six-course source tree."""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'learning/atanasyan-grade9/data'
CHAPTERS = {10: 'X', 11: 'XI', 12: 'XII', 13: 'XIII'}


def read(path):
    return json.loads(path.read_text())


def theory_references(value):
    result = set()
    if isinstance(value, list):
        for member in value:
            result.update(theory_references(member))
    elif isinstance(value, dict):
        result.update(value.get('theoryIds', []))
        if value.get('theoryId'):
            result.add(value['theoryId'])
        for member in value.values():
            result.update(theory_references(member))
    return result


def emit(source_dir, check):
    textbook = source_dir / 'geometry-course/textbook'
    original = read(textbook / 'data/course.json')
    names = re.findall(r"\['/geometry-course/textbook/data/([^']+)'",
                       (textbook / 'assets/additional-lessons.js').read_text())
    supplemental = []
    for name in names:
        supplemental.extend(read(textbook / 'data' / name)['lessons'])
    captions = read(Path(__file__).with_name('grade9-figure-descriptions.json'))
    source_caption = 'UV — единичный отрезок. Проследи движение от основания каждой стрелки к её острию.'
    source_description = 'Начало вектора находится у основания отрезка, конец — у острия стрелки.'
    revised = set()
    for lesson in supplemental:
        number = lesson['source'].get('exercise')
        if number not in captions or lesson['id'] != f'atanasyan-7-9-main-{number}-part-1':
            continue
        figure = lesson['visualization']
        expected_caption = captions[number][0] if number in ('983', '984') else source_caption
        if figure['caption'] != expected_caption or figure['model']['description'] != source_description:
            raise ValueError(f'Unexpected source description in {lesson["id"]}')
        figure['caption'], figure['model']['description'] = captions[number]
        revised.add(number)
    if revised != set(captions):
        raise ValueError('Missing source card for a reviewed figure description')
    theories = {lesson['id']: lesson for lesson in original['lessons'] + supplemental
                if lesson['kind'] == 'theory'}
    for number, roman in CHAPTERS.items():
        selected = [lesson for lesson in supplemental if lesson['source']['chapter'] == roman]
        included = {lesson['id'] for lesson in selected}
        references = theory_references(selected) - included
        supporting = []
        while references:
            key = min(references)
            references.remove(key)
            lesson = theories[key]
            included.add(key)
            supporting.append(lesson)
            references.update(theory_references(lesson) - included)
        source_inventory = original['sourceInventory']
        chapters = {lesson['source']['chapter'] for lesson in selected + supporting}
        numerals = ('', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX',
                    'X', 'XI', 'XII', 'XIII', 'XIV', 'XV')
        inventory = {key: [row for row in source_inventory[key] if numerals[row['chapter']] in chapters]
                     for key in ('chapters', 'paragraphs')}
        bank = {'book': original['catalog']['book'], 'sourceInventory': inventory,
                'lessons': selected, 'supportingTheory': supporting}
        target = OUTPUT / f'chapter-{number}.json'
        content = json.dumps(bank, ensure_ascii=False, separators=(',', ':')) + '\n'
        if check:
            if target.read_text() != content:
                raise ValueError(f'{target} differs from the source')
        else:
            OUTPUT.mkdir(parents=True, exist_ok=True)
            target.write_text(content)
        print(number, len(selected), 'cards;', len(supporting), 'supporting theory cards')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source_tree', type=Path, help='math-exam-fipi at 1bb818cc5c415265d8d3695624fe882563376e90')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    emit(args.source_tree, args.check)
