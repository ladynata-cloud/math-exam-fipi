"""Check every link object, local destination and QR on the original PDF renders.
Run from any directory with PyMuPDF, Pillow and zxing-cpp installed.
"""
from collections import Counter
from pathlib import Path
from hashlib import sha256
import json
from urllib.parse import urlsplit

import fitz
from PIL import Image
import zxingcpp

ROOT = Path(__file__).resolve().parents[2]
REPORT = ROOT / 'docs/reports/ege-books-1028'
HASHES = {'baza':'7be2eab739c26b8799fdd991328a5a7432bf258224ad053fea3563a646184331',
          'profil':'0c29f9bde96067fb96a90fb6e17e3ef9b4f1d6c05d9bdedd3fe59887060eb6e0'}


def scan(name, book):
    data = (ROOT / 'books' / f'kurs-molodogo-egeshnika-{name}.pdf').read_bytes()
    assert sha256(data).hexdigest() == HASHES[name], 'Updated source, recheck the whole registry'
    items = []
    with fitz.open(stream=data, filetype='pdf') as doc:
        assert len(doc) == (86 if name == 'baza' else 107)
        for page in doc:
            index = page.number + 1
            for link in page.get_links():
                if 'uri' in link:
                    url = link['uri']
                    dest = urlsplit(url)
                    assert dest.scheme == 'https' and dest.hostname
                    if dest.hostname == 'mathexam.space':
                        f = ROOT / dest.path.lstrip('/')
                        assert (f/'index.html' if f.is_dir() else f).is_file(), url
                    items.append((book, index, 'Гиперссылка', url))
                else:
                    assert link['kind'] == fitz.LINK_GOTO and 0 <= link['page'] < len(doc), link
                    items.append((book, index, 'Внутри', str(link['page'] + 1)))
            pix = page.get_pixmap(dpi=180, colorspace=fitz.csGRAY)
            image = Image.frombytes('L', (pix.width, pix.height), pix.samples)
            for symbol in zxingcpp.read_barcodes(image, formats=zxingcpp.BarcodeFormat.QRCode):
                items.append((book, index, 'QR', symbol.text))
    return items


if __name__ == '__main__':
    actual = scan('baza','База') + scan('profil','Профиль')
    expected = json.loads((REPORT/'annotations.json').read_text(encoding='utf-8'))
    assert Counter(actual) == Counter(map(tuple, expected)), 'inspect changed links, page targets or QR'
    print('PDF and QR', Counter(row[2] for row in actual))
