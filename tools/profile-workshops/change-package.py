"""Check the approved distribution, the public copies and the teacher links."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[2]
folder = root / 'downloads/profile-change'
files = {
    'MathExam.html': 'Что-изменится.html',
    'worksheets.pdf': 'Ученику/Листы.pdf',
    'guide.pdf': 'Быстрый-старт.pdf',
    'lesson.pdf': 'Преподавателю/Урок.pdf',
    'solutions.pdf': 'Преподавателю/Учителю.pdf',
}
links = set(files) | {'teacher-kit.zip'}
for n in (19, 18, 14, 17):
    files[f'worksheets-{n}.pdf'] = f'Ученику/Листы-{n}.pdf'
extra = {'Сначала-прочтите.md'} | {
    f'Преподавателю/{name}.pdf'
    for name in ('Два-довода', 'Границы', 'Полнота', 'Проекции', 'Площади')
}
kit = folder / 'teacher-kit.zip'
assert sha256(kit.read_bytes()).hexdigest() == '7e64eb508da1786876801f280b26fa6271d09b5ba76a9dba696fd23064a17d25'
with ZipFile(kit) as archive:
    assert archive.testzip() is None
    assert len(archive.namelist()) == 15
    assert set(archive.namelist()) == set(files.values()) | extra
    for name, member in files.items():
        assert archive.read(member) == (folder / name).read_bytes(), name
teacher = (root / 'pedagogam/index.html').read_text(encoding='utf8')
section = teacher.split('<details id="change-experiments">')[1].split('</details>')[0]
for name in links:
    assert f'href="/downloads/profile-change/{name}"' in section, name
print('PASS teacher kit, 15 members, 9 exact copies, 6 teacher links')
