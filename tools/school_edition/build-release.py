"""Rebuild the four print variants per work, keys and editable teacher materials."""
from importlib import import_module
from pathlib import Path
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))


def percentages():
    # Only update the specific supplement belonging to this release.
    m = import_module('build-pedagogam-materials')
    p, = [pack for pack in m.PACKS if pack['slug'] == 'procenty']
    folder = m.OUT / 'procenty'
    m.pdf_students(p, folder / 'zadaniya.pdf')
    m.pdf_teacher(p, folder / 'otvety.pdf')
    page = m.pack_html(p)
    (folder / 'index.html').write_text(page.replace('</head>', m.SNIPPET.decode() + '</head>', 1))
    bundle = m.OUT / 'mathexam-5-komplektov.zip'
    with zipfile.ZipFile(bundle) as z:
        entries = [(item, z.read(item)) for item in z.infolist()]
    with zipfile.ZipFile(bundle, 'w') as z:
        for entry, payload in entries:
            if entry.filename.startswith('procenty/'):
                payload = page.encode() if entry.filename.endswith('.html') else (m.OUT / entry.filename).read_bytes()
            z.writestr(entry, payload)


def main():
    percentages()
    for script in ('build-pedagogam-docx.py', 'build-pedagogam-textbook-pdfs.py',
                   'teacher-work-numbering.py', 'build-pedagogam-topic-pages.py', 'teacher_editable.py', 'check_school_edition.py'):
        subprocess.run([sys.executable, 'tools/' + script], cwd=ROOT, check=True)


if __name__ == '__main__':
    main()
