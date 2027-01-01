"""Split pupil PDFs into individual variants and render lossless A4 previews.
Run with Python 3, PyMuPDF and Pillow. --check verifies all files without writing.
"""
import argparse
from io import BytesIO
import json
from pathlib import Path

import fitz
from PIL import Image

HERE = Path(__file__).resolve().parents[1] / 'pedagogam'
PACKS = HERE / 'materialy'
OUT = HERE / 'previews'
LETTERS = dict(zip('АБВГ', 'abvg'))


def normalized(text):
    return ''.join(text.split())


def build(check):
    expected = set()
    packs = json.loads((PACKS / 'materials.json').read_text(encoding='utf-8'))
    variants = pages = 0
    for pack in packs:
        slug = pack['slug']
        dest = OUT / slug
        if not check:
            dest.mkdir(exist_ok=True, parents=True)
        with fitz.open(PACKS / slug / 'zadaniya.pdf') as source:
            cursor = 0
            for variant in pack['variants']:
                name = variant['name']
                key = LETTERS[name]
                count = 1
                # Insert only these pages. Copying the original document and hiding
                # other pages would leave the other variants in the shared file.
                target = dest / (key + '.pdf')
                expected.add(target)
                if not check:
                    with fitz.open() as single:
                        single.insert_pdf(source, from_page=cursor, to_page=cursor+count-1,
                                          links=False, annots=False, widgets=False)
                        single.set_metadata({'title': pack['title'] + ' · Вариант ' + name,
                                             'author': 'MathExam'})
                        target.write_bytes(single.tobytes(garbage=4, deflate=True, no_new_id=True))
                with fitz.open(target) as pdf:
                    assert len(pdf) == count and not pdf.embfile_count(), target
                    content = ''
                    for offset, page in enumerate(pdf):
                        orig = source[cursor + offset]
                        assert abs(page.rect.width-595) < 1 and abs(page.rect.height-842) < 1
                        assert not page.get_links() and page.get_text() == orig.get_text(), target
                        body = normalized(page.get_text())
                        assert 'Вариант'+name in body and 'Ответы' not in body, target
                        content += body
                        image = dest / f'{key}-{offset+1}.webp'
                        expected.add(image)
                        pix = orig.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                        rgb = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
                        if not check:
                            rgb.save(image, 'WEBP', lossless=True, method=5)
                        with Image.open(BytesIO(image.read_bytes())) as actual:
                            assert actual.format == 'WEBP' and actual.size == rgb.size
                            assert actual.convert('RGB').tobytes() == rgb.tobytes(), image
                        pages += 1
                    for number, (question, answer) in enumerate(variant['tasks'], 1):
                        assert normalized(f'{number}. {question}') in content, (target, number)
                        assert normalized(answer) not in content, (target, number)
                cursor += count
                variants += 1
            assert cursor == len(source), slug
    found = {p for p in OUT.glob('*/*') if p.parent.name != 'sheets' and p.suffix in ('.pdf', '.webp')}
    # Preserve previously shared image URLs for the former second geometry sheets.
    for letter in ('a', 'b'):
        image = OUT / 'ravenstvo-treugolnikov' / f'{letter}-2.webp'
        expected.add(image)
        source = image.with_name(f'{letter}-1.webp').read_bytes()
        if not check:
            image.write_bytes(source)
        assert image.read_bytes() == source
    assert expected == found, expected ^ found
    print(f'{len(packs)} packs, {variants} pupil PDFs, {pages} verified A4 previews.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    build(parser.parse_args().check)
