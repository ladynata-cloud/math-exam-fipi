"""Build the private acceptance archive. No pupil data or frozen editions."""
import argparse
import json
from pathlib import Path
import sys
import subprocess
import tempfile
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED

root=Path(__file__).resolve().parents[1]
launcher=r"""@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
  python tools\review-v3.py
) else (
  py -3 tools\review-v3.py
)
if errorlevel 1 pause
"""
readme="""Утренняя приёмка MathExam · rebuild/v3

Распакуйте папку целиком. Для Windows с Python 3 запустите START.cmd.
Для macOS и Linux в этой папке выполните python3 tools/review-v3.py.
Сервер откроет /docs/review-v3.html на 127.0.0.1. Если вкладка не открылась,
скопируйте локальный адрес из окна запуска. Для остановки нажмите Ctrl+C.
Для нового чистого примера перезапустите стенд. Данные сайта не затрагиваются.

Начните с шести карточек. После каждого примера вернитесь к стенду и
отметьте проверку. Лист docs/print-v3.pdf можно распечатать в масштабе 100%.
QR ведёт на открытую страницу сайта, для перехода по нему понадобится сеть.
Папка downloads/trainers содержит отдельные автономные файлы и пакеты.
Это выборочная приёмка. Для перехода за пределы указанных примеров нужен сайт.
"""


def pack(target):
    groups=json.loads((root/'scripts/bridge-registry.json').read_text())['offline']
    sources={'docs/review-v3.html','tools/review-v3.py','trainers/oge-task6-fractions.html',
             'oge/6-drobnye-vychisleniya/index.html','index.html','books/ege-profile-cover.webp',
             'ege-profil/azbuka-metodov/catalog.js','ege-profil/rehearsal/entry.js','learning/qr.js',
             'learning/geometry-object-labels.js','learning/practice-entry.js','learning/site-return.js',
             'stereo-course/guide/paths.js','stereo-course/guide/bridge.js'}
    for name in groups+['oge-1-5-trainers']:
        sources.add(f'downloads/trainers/{name}/{name}-package.zip')
        if name in groups:
            sources.add(f'downloads/trainers/{name}/{name}.html')
    folders=('assets/','trainers/oge-1-5-trainers/','trainers/oge-basics/','ege-baza/',
             'ege-profil/part-two/','ege-profil/start/','ege-profil/shared/','books/ege/',
             'geometry-course/atlas/','geometry-course/assets/')
    for name in subprocess.check_output(['git','ls-files'],cwd=root,text=True).splitlines():
        f=Path(name)
        if f.suffix not in {'.html','.css','.js','.json','.svg','.jpg','.webp','.png','.woff2','.ico','.mjs'}:
            continue
        if name.startswith(folders) or f.parent.as_posix() in ['trainers','ege-profil'] and f.suffix in ['.css','.js']:
            sources.add(name)
    with tempfile.TemporaryDirectory() as tmp:
        sample=Path(tmp)/'print-v3.pdf'
        subprocess.run([sys.executable, str(root/'tools/verify-wave3-guards.py'),'--sample',str(sample)],check=True)
        with ZipFile(target,'w') as z:
            def add(name,data):
                item=ZipInfo('MathExam-v3/'+name,(2027,1,1,0,0,0))
                item.compress_type=ZIP_DEFLATED
                item.external_attr=0o100644<<16
                z.writestr(item,data)
            add('START.cmd',launcher.replace('\n','\r\n').encode())
            add('ПРОЧТИТЕ.txt',readme.encode('utf-8-sig'))
            add('docs/print-v3.pdf',sample.read_bytes())
            for name in sorted(sources):
                add(name,(root/name).read_bytes())
    with ZipFile(target) as z:
        assert z.testzip() is None
    print(target,len(sources),'source files')


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('zip',type=Path)
    pack(args.parse_args().zip)
