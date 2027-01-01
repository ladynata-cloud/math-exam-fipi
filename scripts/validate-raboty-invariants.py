#!/usr/bin/env python3
"""Run from any directory after the PDF, DOCX, compact and lesson builds.

Dependencies are pinned in pedagogam-materials.yml. No files are generated.
The existing PDF and Word tests additionally check every worked solution,
formula layout and re-rendered XML body. See tools/raboty_invariants.py for
the preflight that also runs before writing any worksheet during a build.
"""
import html
from importlib import import_module
import json
from pathlib import Path
import re
import subprocess
import sys
from zipfile import ZipFile

import fitz

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from raboty_invariants import require, validate
from teacher_print_check import check_pairs
from teacher_editable import documents, filename, metadata_key, verify, FILES

BASE = ROOT / 'pedagogam'
WORKS = BASE / 'raboty'
COMPACT = BASE / 'compact'
KITS = BASE / 'materialy'


def check_zip(base, name, files, extras=()):
    with ZipFile(base/name) as archive:
        actual = archive.namelist()
        expected = set(files) | set(extras)
        require(len(actual)==len(expected) and set(actual)==expected,name,'неверный состав архива')
        require(archive.testzip() is None,name,'ошибка CRC')
        for path in files:
            web = (base/path).read_bytes()
            if path.endswith('/index.html') and base==KITS:
                # The offline kit intentionally omits the two site scripts.
                snippet = import_module('build-pedagogam-materials').SNIPPET
                require(web.count(snippet)==1,name,path)
                web = web.replace(snippet,b'',1)
            require(archive.read(path)==web,name,path)


def check_works(bank, words):
    builder = import_module('build-pedagogam-textbook-pdfs')
    require(builder.load_packs()==bank,'bank.json','пересоберите банк из генераторов')
    require(builder.page_html(bank)==(WORKS/'index.html').read_text(),'index.html','каталог устарел')
    all_pdfs = set()
    for p in bank:
        files = {p['id']+'/'+name for pair in builder.FILES.values() for name in pair}
        check_zip(WORKS,p['id']+'/komplekt.zip',files)
        all_pdfs.update(files)
    check_zip(WORKS,'mathexam-raboty-pdf.zip',all_pdfs)
    # Includes all 294 student PDFs in both layouts. Compares the task
    # texts on every half sheet as well as the three archive inventories.
    check_pairs(bank)
    files = {p[key] for p in words for key in ('studentFile','teacherFile')}
    check_zip(WORKS,'mathexam-raboty-word.zip',files | {'rabota-nad-oshibkami.docx'})
    for teacher, archive in enumerate(FILES):
        with ZipFile(COMPACT/archive) as bundle:
            names = set()
            for pack,kind,label in documents():
                name = filename(pack,label)
                names.add(name)
                mark = metadata_key(pack,kind,bool(teacher)).encode()
                require(bundle.getinfo(name).comment==mark,archive,'устарел '+name)
                verify(bundle.read(name),pack,kind,bool(teacher))
            require(len(bundle.namelist())==len(names)==294,archive,'неполный набор Word')


def normalized(text):
    return re.sub(r'\s+','',text.replace('−','-'))


def check_lessons(kits):
    files = set()
    for p in kits:
        slug = p['slug']
        path = KITS/slug
        student = path/'zadaniya.pdf'
        teacher = path/'otvety.pdf'
        compact = COMPACT/'procenty/samostoyatelnaya.pdf' if slug=='procenty' else path/'compact.pdf'
        files.update(slug+'/'+f for f in ('zadaniya.pdf','otvety.pdf','index.html'))
        if slug!='procenty':
            files.add(slug+'/compact.pdf')
        page = (path/'index.html').read_text()
        visible = normalized(html.unescape(re.sub('<[^>]*>','',page)))
        with fitz.open(student) as full, fitz.open(teacher) as keys, fitz.open(compact) as cut:
            per_page = 1 if slug=='ravenstvo-treugolnikov' else 2
            require(len(full)==4 and len(keys)==5 and len(cut)*per_page==4,slug,'число страниц')
            for index,v in enumerate(p['variants']):
                a4 = normalized(full[index].get_text())
                answer = normalized(keys[index].get_text())
                small = normalized(cut[index//per_page].get_text())
                for q,a in v['tasks']:
                    q,a = normalized(q),normalized(a)
                    require(q in visible and a in visible,slug,'HTML отличается от банка')
                    require(q in a4 and q in small and a in answer,slug,'PDF отличается от банка')
                    require(a not in a4 and a not in small,slug,'ответ на листе ученика')
    check_zip(KITS,'mathexam-5-komplektov.zip',files,{'README.txt'})


def main():
    if not __debug__:
        raise RuntimeError('Не отключайте проверки ключом -O')
    bank = json.loads((WORKS/'bank.json').read_text())
    words = json.loads((WORKS/'word-packs.json').read_text())['packs']
    kits = json.loads((KITS/'materials.json').read_text())
    count,samples = validate(bank,words,kits)
    check_lessons(kits)
    check_works(bank,words)
    series = ROOT/'tools/teacher-series'
    subprocess.run(['node',str(series/'validate-raboty-invariants.mjs')],check=True)
    subprocess.run([sys.executable,'-B',str(series/'build.py'),'--check'],check=True)
    print('Тема | Работа | № | В1 | В2 | В3 | В4')
    for row in samples:
        print(' | '.join(map(str,row)))
    print(f'RABOTY_INVARIANTS_OK topics={len(bank)} supplements={len(words)} kits={len(kits)} '
          f'positions={count} tasks={count*4} errors=0')


if __name__=='__main__':
    main()
