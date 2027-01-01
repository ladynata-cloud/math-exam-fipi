"""Validate, package and install four-variant lesson kits; never alter legacy editions."""
import argparse
import json
from pathlib import Path
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import fitz

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "pedagogam/materialy"
ARCHIVE = OUT / "4-varianta.zip"
README = """MathExam · 5 комплектов для 5–7 классов

В каждой папке четыре варианта одной работы.
compact.pdf — четыре карточки на одном листе А4. Разрежьте лист по пунктиру.
zadaniya.pdf — два варианта на листе с местом для записи решения.
Для доказательств по геометрии каждому варианту отведён целый лист.
otvety.pdf — ключи и рекомендации учителю. Не раздавайте этот файл ученикам.
list.html — просмотр и печать карточек. Открывается в браузере без интернета.

Для печати без интернета распакуйте архив целиком.
Подборка материалов https://mathexam.space/pedagogam/
""".encode()


def clean(s):
    return "".join(s.split())


def verify_pdf(ws, filename, data):
    """Read each card separately to also catch misplaced and clipped tasks."""
    with fitz.open(stream=data, filetype="pdf") as document:
        for page in document:
            assert abs(page.rect.width - 595) < 2 and abs(page.rect.height - 842) < 2
        if filename == "otvety.pdf":
            assert len(document) == 1
            key = clean(document[0].get_text())
            assert clean(ws["title"]) in key and "Листучителя" in key
            for slot in ws["slots"]:
                row = "".join(f'В{i}·{clean(v["answer"])}' for i, v in enumerate(slot["variants"], 1))
                assert clean(f'№ {slot["num"]} · {slot["points"]} б.') + row + clean(slot["teacherTrap"]) in key, (filename, row)
            assert clean(ws["diaryPrompt"]) in key
            return

        per_page = 4 if filename == "compact.pdf" else (1 if ws["id"] == "triangles-congruence" else 2)
        assert len(document) == 4 // per_page, (ws["slug"], filename)
        columns = 2 if per_page == 4 else 1
        rows = per_page // columns
        for i in range(4):
            page = document[i // per_page]
            width = page.rect.width / columns
            height = page.rect.height / rows
            x = i % columns * width
            y = (i % per_page // columns) * height
            text = clean(page.get_text(clip=fitz.Rect(x, y, x + width, y + height)))
            assert f"Вариант{i + 1}" in text and clean(ws["title"]) in text
            assert "Листучителя" not in text and "Ответы" not in text
            for slot in ws["slots"]:
                prompt = clean(slot["variants"][i]["prompt"])
                assert prompt in text, (ws["id"], filename, i + 1, prompt)
                assert clean(slot["teacherTrap"]) not in text


def verify_kits(stage=None):
    source = ROOT / "pedagogam/raboty/render-print-html.mjs"
    kits = json.loads(subprocess.check_output(["node", source]))
    legacy = json.loads((OUT / "materials.json").read_text())
    assert len(kits) == 5 and {w["slug"] for w in kits} == {p["slug"] for p in legacy}
    files = {}
    for ws in kits:
        slug = ws["slug"]
        directory = stage / slug if stage else OUT / slug / "4-varianta"
        student = (directory / "list.html").read_bytes()
        assert student == ws["html"].encode(), f"Update {slug}/list.html"
        files[f"{slug}/list.html"] = student
        for name in ("compact.pdf", "zadaniya.pdf", "otvety.pdf"):
            assert f'href="{name}"' in ws["html"]
            data = (directory / name).read_bytes()
            if stage:
                with fitz.open(stream=data, filetype="pdf") as doc:
                    # Don't publish local browser metadata or a fresh timestamp on each build.
                    doc.set_metadata({})
                    doc.set_metadata({"title": ws["title"], "author": "MathExam"})
                    data = doc.tobytes(no_new_id=True, garbage=4, deflate=True)
            verify_pdf(ws, name, data)
            files[f"{slug}/{name}"] = data
    if stage:
        for key, data in files.items():
            slug, name = key.split("/")
            dest = OUT / slug / "4-varianta"
            dest.mkdir(exist_ok=True)
            (dest / name).write_bytes(data)
        with ZipFile(ARCHIVE, "w") as archive:
            for key, data in {**files, "README.txt": README}.items():
                archive.writestr(ZipInfo(key), data, compress_type=ZIP_DEFLATED)
    with ZipFile(ARCHIVE) as archive:
        assert len(archive.namelist()) == 21 and archive.testzip() is None
        for key, data in {**files, "README.txt": README}.items():
            assert archive.read(key) == data, key
    print("FOUR_VARIANTS_OK: 5 kits, 15 A4 PDFs, 5 offline HTML pages and exact ZIP contents.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--publish-files", type=Path)
    verify_kits(parser.parse_args().publish_files)
