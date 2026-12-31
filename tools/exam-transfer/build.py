"""Publish the free three-book edition. Run from any directory."""

import argparse
from importlib import import_module

import cards
import guide
import web
from common import AUTHOR, COURSES, OUT, PUBLIC, ROOT, TITLE, row_id
from editable import build_docx
from package import archive
from press import build_pdf

STATIC = ("exam.css", "catalog.js", "board.js", "reader.js", "keys.js")
DOWNLOAD = "MathExam-exam.zip"
README = f"""{TITLE} · ОГЭ и ЕГЭ по математике
{AUTHOR} · MathExam

1. Распакуйте архив целиком и откройте index.html в браузере.
2. Выберите одну тему или отметьте несколько номеров, чтобы собрать лист.
3. Ссылки «На урок» и «На повтор» открывают разные страницы без решений.
   При печати урока на листе будут оба условия, при повторе только третье.
   В режиме показа нажмите «QR-код», чтобы открыть задания на телефоне.
   Для перехода по коду на телефоне нужен интернет.
   «Ключи к моему листу» открывают решения в порядке выбранных номеров.
   Ссылка, которую можно скопировать и отправить ученику, ведёт на сайт.
4. Рабочие листы ученика — файлы с окончанием -pupils.pdf или -pupils.docx.
   Для печати без изменений возьмите PDF. Номер страницы совпадает с номером
   задания. Печатайте с одной стороны. По пунктиру можно отрезать третью задачу.
   В Word текст и дроби можно менять. После правок проверьте разрывы страниц.
5. Пособия с ключами — файлы с окончанием -teacher.pdf. При двусторонней
   печати выберите переворот по длинному краю. Разворот начинается с чётной
   страницы. Для просмотра на экране откройте содержание на странице 3.
6. discussions.pdf — шесть разговоров с примерами вопросов для трёх экзаменов.
   Названия в содержании и ссылки под каждым разговором можно нажать.
   Не пересылайте весь архив ученикам, в нём есть решения.
7. Для отправки по одной задаче отдельно доступны 195 PDF A5 без ключей.
   Их можно скачать с сайта, когда есть интернет.
   {PUBLIC}{cards.FILE}

oge — ОГЭ, 25 номеров
base — базовый ЕГЭ, 21 номер
profile — профильный ЕГЭ, 19 номеров

Каталог, разборы, рисунки и показ работают без интернета.
QR-коды и ссылки на основные книги, курсы и сайт ФИПИ требуют подключения.
Веб-версия комплекта — {PUBLIC}
"""


def illustrations(data):
    figures = {}
    for c in COURSES:
        parts = import_module("art_" + c.key).figures()
        need = {row_id(c, d) for d in data[c.key]}
        assert need <= set(parts) <= (need | {key + "-q" for key in need})
        for key, d in parts.items():
            assert key not in figures and d.desc.strip() and d.shapes
            figures[key] = d
    return figures


def pages(data, figures, offline):
    items = {
        "index.html": web.index(data, offline),
        "keys.html": web.keys(data, figures, offline),
        "class.html": web.board(data, figures, offline),
        "repeat.html": web.board(data, figures, offline, True),
    }
    for c in COURSES:
        items[c.key + ".html"] = web.reader(c, data[c.key], figures, offline)
    return {
        name: ("\n".join(line.rstrip() for line in value.splitlines()) + "\n").encode(
            "utf-8"
        )
        for name, value in items.items()
    }


def files():
    data = {c.key: c.data() for c in COURSES}
    figures = illustrations(data)
    shared = {
        "images/" + key + ".svg": d.svg().encode("utf-8") for key, d in figures.items()
    }
    for c in COURSES:
        rows = data[c.key]
        shared[c.key + "-pupils.pdf"] = build_pdf(c, rows, figures, pupils=True)
        shared[c.key + "-teacher.pdf"] = build_pdf(c, rows, figures)
        shared[c.key + "-pupils.docx"] = build_docx(c, rows, figures)
    shared[guide.FILE] = guide.build_guide(data, figures)
    kit = {
        **shared,
        **pages(data, figures, True),
        "README.txt": README.encode("utf-8-sig"),
    }
    kit["qr.js"] = (ROOT / "ege-profil/qr.js").read_bytes()
    kit.update({name: (OUT / name).read_bytes() for name in STATIC})
    return {
        **shared,
        **pages(data, figures, False),
        DOWNLOAD: archive(kit),
        cards.FILE: cards.build_cards(data, figures),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check", action="store_true", help="fail if a generated file differs"
    )
    opts = parser.parse_args()
    expected = files()
    diff = []
    for name, raw in expected.items():
        p = OUT / name
        if not p.exists() or p.read_bytes() != raw:
            diff.append(name)
            if not opts.check:
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(raw)
    if opts.check and diff:
        raise SystemExit("Run build.py to refresh: " + ", ".join(diff))
    extra = (
        {p.relative_to(OUT).as_posix() for p in OUT.rglob("*") if p.is_file()}
        - set(STATIC)
        - set(expected)
    )
    if extra:
        raise SystemExit(
            "Unexpected files, please inspect: " + ", ".join(sorted(extra))
        )
    print(
        f"{len(expected)} generated files, {len(STATIC)} static, {len(diff)} updated. "
        f"Offline kit {len(expected[DOWNLOAD]):,} bytes."
    )


if __name__ == "__main__":
    main()
