"""Build or check the student ZIPs for lessons 6 and 7 from the published lesson sources."""

import argparse
import io
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[2]
TOOLS = Path(__file__).resolve().parent
LESSON = ROOT / "trainers/college-stereometry/pyramids"
VIEWER = ROOT / "stereo-course/assets"
PACKAGE_NAME = "college-stereometry-lesson-6-package.zip"
DOWNLOAD_PATH = f"/downloads/trainers/college-stereometry-lesson-6/{PACKAGE_NAME}"
PACKAGE = ROOT / DOWNLOAD_PATH.lstrip("/")
SECTIONS = ROOT / "trainers/college-stereometry/polyhedra-sections"
SECTIONS_SLUG = "college-stereometry-lesson-7"
SECTIONS_DIR = ROOT / "downloads/trainers" / SECTIONS_SLUG
SECTIONS_PDF = SECTIONS_DIR / f"{SECTIONS_SLUG}-homework.pdf"
SECTIONS_ZIP = SECTIONS_DIR / f"{SECTIONS_SLUG}-package.zip"


def lesson_source(directory):
    # The website navigator belongs to the site only. Require its exact current
    # snippet so a change cannot silently leave network requests in the ZIP.
    html = (directory / "index.html").read_text(encoding="utf-8")
    snippet = json.loads((ROOT / "assets/assistant/page-rollout.json").read_text(encoding="utf-8"))["snippet"]
    if html.count(snippet) != 1:
        raise ValueError(f"Review navigator in {directory.name}")
    return html.replace(snippet, "")


def local_html(html, replacements):
    for old, new, count in replacements:
        if html.count(old) != count:
            raise ValueError(f"Review offline HTML conversion for {old!r}")
        html = html.replace(old, new)
    for target in re.findall(r'\b(?:href|src)="([^"]+)"', html):
        if target.startswith(("/", "..")) or ":" in target:
            raise ValueError(f"Expected a local resource, found {target!r}")
    return html.encode("utf-8")


def offline_index():
    html = lesson_source(LESSON)
    replacements = (
        ('  <link rel="canonical" href="https://mathexam.space/trainers/college-stereometry/pyramids/">\n', "", 1),
        ("../../../stereo-course/assets/", "", 2),
        (' href="/" target="_self" data-mathexam-home-link aria-label="На главную MathExam"',
         ' href="#research" aria-label="К исследованию"', 1),
        ('aria-label="Навигация по курсу"', 'aria-label="Офлайн-комплект"', 1),
        ('        <a href="../lessons/#lesson-5">← Урок 5</a>\n', "", 1),
        ('        <a href="../">Все уроки</a>', '        <a href="guide.html">Как изменить задание</a>', 1),
        (f'        <a class="primary" href="{DOWNLOAD_PATH}" download>Скачать тренажёр (ZIP)</a>\n', "", 1),
        ('<a href="../../../">На главную</a><a href="../../">Все тренажёры</a>',
         '<a href="#research">К исследованию</a><a href="guide.html">Инструкция</a>', 1),
    )
    return local_html(html, replacements)


def build():
    files = {"index.html": offline_index(), "LICENSE": (ROOT / "LICENSE").read_bytes()}
    for folder, names in (
        (LESSON, ("content.js", "lesson.css", "lesson.js")),
        (VIEWER, ("task-scenes.css", "task-scene-viewer.js")),
        (TOOLS, ("guide.html", "edit-homework.gif")),
    ):
        for name in names:
            files[name] = (folder / name).read_bytes()
    return pack(files, (2026, 11, 16))


def build_sections():
    html = lesson_source(SECTIONS)
    download = f"https://mathexam.space/downloads/trainers/{SECTIONS_SLUG}/"
    replacements = (
        ('<link rel="canonical" href="https://mathexam.space/trainers/college-stereometry/polyhedra-sections/">\n', "", 1),
        ('<a class="brand" href="https://mathexam.space/" target="_self" data-mathexam-home-link>'
         '<span class="mark">M</span>MathExam</a>',
         '<span class="brand"><span class="mark">M</span>MathExam</span>', 1),
        ('<nav class="top-links" aria-label="Основная навигация">'
         '<a href="https://mathexam.space/trainers/college-stereometry/" target="_blank" rel="noopener">Все уроки</a>'
         '<a href="https://mathexam.space/trainers/college-stereometry/pyramids/" target="_blank" rel="noopener">Повторить пирамиды</a>'
         '<a href="https://mathexam.space/" target="_self" data-mathexam-home-link>На главную</a></nav>',
         '<span>Урок 7 · Офлайн</span>', 1),
        (f'<a class="btn" href="{download}{SECTIONS_ZIP.name}" download>Скачать урок без интернета · ZIP</a>', "", 1),
        (download + SECTIONS_PDF.name, "./Homework.pdf", 3),
    )
    instructions = """СТЕРЕОМЕТРИЯ ДЛЯ КОЛЛЕДЖА · УРОК 7
Правильные многогранники и сечения

1. Распакуй архив целиком в папку.
2. Открой Trainer.html в браузере. Интернет для работы не нужен.
3. Начни с раздела «Исследование», затем переходи к задачам.
4. Задания для домашней работы находятся в Homework.pdf.
   Реши задачи 1–8. После совместного разбора выполни задания 9–11.
   Задачу 12 можно решить по желанию.

Ответы сохраняются в этом браузере. Кнопка «Скачать мои результаты»
сохраняет файл JSON. Его можно передать преподавателю или открыть
на другом компьютере кнопкой «Загрузить результаты».
Чертежи и доказательства проверяй по предложенному плану самостоятельно
или вместе с преподавателем. Программа не оценивает рисунок в тетради.

Онлайн-версия урока
https://mathexam.space/trainers/college-stereometry/polyhedra-sections/
Все занятия
https://mathexam.space/trainers/college-stereometry/
"""
    return pack({"Trainer.html": local_html(html, replacements), "Homework.pdf": SECTIONS_PDF.read_bytes(),
                 "README.txt": instructions.encode("utf-8")}, (2026, 11, 22))


def pack(files, date):
    buffer = io.BytesIO()
    with ZipFile(buffer, "w") as archive:
        for name, data in files.items():
            info = ZipInfo(name, (*date, 0, 0, 0))
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    return buffer.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check the tracked ZIPs against their sources")
    parser.add_argument("--lesson", choices=("6", "7"), help="Only process one lesson")
    args = parser.parse_args()
    for number, path, builder in (("6", PACKAGE, build), ("7", SECTIONS_ZIP, build_sections)):
        if args.lesson and number != args.lesson:
            continue
        bundle = builder()
        if args.check:
            if not path.is_file() or path.read_bytes() != bundle:
                parser.exit(1, f"Lesson {number} ZIP must be rebuilt with this script.\n")
            print(f"Lesson {number} ZIP matches its sources.")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(bundle)
            print(path.relative_to(ROOT))
