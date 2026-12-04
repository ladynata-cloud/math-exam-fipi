"""Refresh the small worksheet index packaged with the school book catalogue."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOKS = ROOT / 'school/textbooks.js'
START = '// BEGIN generated print links (tools/build-school-print-practice.py)'
END = '// END generated print links'
FORMATS = ('samostoyatelnaya.pdf', 'kontrolnaya.pdf')


def read(path):
    return json.loads((ROOT / path).read_text())


def build(source):
    # Titles alone cannot distinguish editions. Require the original PDF identity.
    catalog = json.loads(source.split('const sources=', 1)[1].split(';', 1)[0])
    editions = {item['number']: item for item in catalog}
    coverage = read('tools/teacher-textbook-coverage.json')
    manifest = {item['id']: item for item in read('pedagogam/raboty/manifest.json')}
    notes = []
    packs = {}
    links = {}
    for row in coverage['books']:
        number = row['source_number']
        ref = editions[number]
        if (row['status'] != 'verified_selected_topics' or ref['sha256'] != row['source_sha256']
                or ref['title'] != row['title'] or not row['checked_pdf_pages']):
            raise ValueError(f'Unverified edition {number}')
        topics = []
        if len(row['pack_ids']) != len(set(row['pack_ids'])):
            raise ValueError(f'Duplicate pack for {number}')
        for pack in row['pack_ids']:
            if not re.fullmatch('[a-z0-9-]+', pack):
                raise ValueError(f'Invalid bank ID {pack}')
            grades = row['pack_grades'][pack]
            valid_title = coverage['existing_title_aliases'].get(row['title'], row['title'])
            if not grades or not set(grades) <= set(row['grades']) or valid_title not in manifest[pack]['books']:
                raise ValueError(f'Unverified grades or title for {number}/{pack}')
            if pack not in packs:
                hashes = {f['path']: f['sha256'] for f in manifest[pack]['files']}
                for filename in FORMATS:
                    path = pack + '/' + filename
                    data = (ROOT / 'pedagogam/raboty' / path).read_bytes()
                    if not data.startswith(b'%PDF-') or hashlib.sha256(data).hexdigest() != hashes[path]:
                        raise ValueError(f'Unverified student PDF {path}')
                packs[pack] = manifest[pack]['title']
            topic = [pack, grades]
            note = row.get('pack_prerequisite_notes', {}).get(pack)
            if note:
                if note not in notes:
                    notes.append(note)
                topic.append(notes.index(note))
            topics.append(topic)
        if number in links:
            raise ValueError(f'Duplicate edition {number}')
        links[number] = [row['source_sha256'], topics]
    compact = lambda obj: json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    pairs = lambda obj: ',\n'.join('      '+compact(str(k))+':'+compact(v) for k,v in sorted(obj.items()))
    return '\n'.join([START, '(function (C) {', "  'use strict';", '  C.printPractice = {',
                      '    packTitles: {', pairs(packs), '    },', '    notes: [',
                      ',\n'.join('      '+compact(note) for note in notes), '    ],',
                      '    bySource: {', pairs(links), '    }', '  };', '})(window.WorkshopCurriculum);', END]) + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    old = BOOKS.read_text()
    source, marker, tail = old.partition(START)
    if marker and tail.partition(END)[2].strip():
        raise ValueError('Unexpected content after generated print links')
    new = source.rstrip() + '\n\n' + build(source)
    if args.check:
        if new != old:
            raise SystemExit('Run python3 tools/build-school-print-practice.py')
        print('Edition identities, book-specific grades, prerequisites and both learner PDFs verified.')
    else:
        BOOKS.write_text(new)


if __name__ == '__main__':
    main()
