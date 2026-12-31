"""Make one lossless pair of first student pages per topic (PyMuPDF and Pillow)."""
from pathlib import Path
import argparse

import fitz
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1] / "pedagogam"
OUTPUT = ROOT / "previews" / "sheets"


def first_page(source):
    with fitz.open(source) as document:
        first = document[0]
        if document.page_count != 4 or "Вариант 1" not in first.get_text():
            raise ValueError(f"Check the student layout of {source}")
        page = first.get_pixmap(dpi=120, colorspace=fitz.csGRAY)
        return Image.frombytes("L", (page.width, page.height), page.samples)


def render(directory, check):
    left = first_page(directory / "samostoyatelnaya.pdf")
    right = first_page(directory / "kontrolnaya.pdf")
    if left.size != right.size:
        raise ValueError(f"Different sheet sizes in {directory}")
    pair = Image.new("L", (left.width * 2, left.height))
    pair.paste(left)
    pair.paste(right, (left.width, 0))
    target = OUTPUT / (directory.name + ".webp")
    if check:
        with Image.open(target) as saved:
            if pair.size != saved.size or ImageChops.difference(pair, saved.convert("L")).getbbox():
                raise ValueError(f"Update {target.name}")
    else:
        pair.save(target, lossless=True, method=4)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not args.check:
        OUTPUT.mkdir(parents=True, exist_ok=True)
    directories = {p.parent for kind in ("samostoyatelnaya", "kontrolnaya")
                   for p in (ROOT / "raboty").glob(f"*/{kind}.pdf")}
    for directory in sorted(directories):
        render(directory, args.check)
    print(f"{len(directories)} topics, {2 * len(directories)} student sheets")
