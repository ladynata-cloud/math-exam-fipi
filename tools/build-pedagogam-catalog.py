"""Publish a compact index from the existing numbering registry and split the class handouts."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile
import fitz

root = Path(__file__).resolve().parents[1]
hub = root / 'pedagogam'
source = root / 'books/ponimanie'
check = '--check' in sys.argv


def publish(name, data):
    output = hub / name
    if check:
        assert output.read_bytes() == data, f'Rebuild {name}'
    else:
        output.parent.mkdir(exist_ok=True)
        output.write_bytes(data)


registry = json.loads((hub / 'raboty/numbering.json').read_text())
authors = ['Виленкин', 'Петерсон', 'Мерзляк', 'Макарычев', 'Атанасян', 'Погорелов']
books = {b['id']: b['title'] for b in registry['books']}
topics = []
for work in registry['works'].values():
    if work['kind'] != 'sr' or work['format'] != 'pdf':
        continue
    name = work['bankId']
    by_author = {}
    for author in authors:
        grades = {g for book, values in work['bookGrades'].items() if author in books[book] for g in values}
        if grades:
            by_author[author] = sorted(grades)
    for kind in ['samostoyatelnaya', 'kontrolnaya']:
        for path in [f'compact/{name}/{kind}.pdf', f'raboty/{name}/{kind}.pdf', f'raboty/{name}/{kind}-otvety.pdf']:
            assert (hub / path).is_file(), path
    topics.append(dict(bank=name, title=work['title'], grades=work['grades'], byAuthor=by_author, subject=work['subject']))
assert len(topics) == len(json.loads((hub / 'raboty/manifest.json').read_text()))
topics.sort(key=lambda topic: (min(topic['grades']), topic['title']))
publish('catalog-print.json', (json.dumps(topics, ensure_ascii=False, indent=2) + '\n').encode())

with ZipFile(source / 'cards.zip') as cards, fitz.open(source / 'teacher.pdf') as notes:
    for grade in range(5, 12):
        publish(f'ponimanie/{grade}-student.pdf', cards.read(f'MathExam-{grade:02}-1.pdf'))
        index = grade - 3
        assert f'{grade} КЛАСС' in ' '.join(notes[index].get_text().split())
        path = f'ponimanie/{grade}-teacher.pdf'
        if not check:
            with fitz.open() as page:
                page.insert_pdf(notes, from_page=index, to_page=index)
                publish(path, page.tobytes(garbage=4, deflate=True, no_new_id=True))
        with fitz.open(hub / path) as page:
            assert len(page) == 1 and page[0].get_text() == notes[index].get_text(), path
            assert page[0].get_pixmap().samples == notes[index].get_pixmap().samples, path
print(f'{len(topics)} topics, 7 pupil / teacher pairs')
