"""Cross-check the actual files that will be shipped, not just the input data."""

import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import PurePosixPath
from urllib.parse import urlsplit
from zipfile import ZipFile

import cards
import fitz
import guide
from bookmap import pages
from build import DOWNLOAD, illustrations
from common import (
    AUTHOR,
    COURSES,
    FIELDS,
    OUT,
    PUBLIC,
    ROOT,
    SITE,
    board_link,
    row_id,
    row_link,
    teacher_page,
)
from conversations import cases
from ink import Quotient, display, spans
from lxml import etree, html
from reportlab.pdfbase.pdfmetrics import getFont

from topics import ROUTES, TAGS

BOOKS = {
    # The page index is valid for these exact editions. Review it after a revision.
    "oge": (
        "8528fe1093b613a88d34226b944c4688ce5df128e60e65ffaf649819e7df0daa",
        59,
        162,
    ),
    "base": (
        "ec782f71b88748b01f66731ca54c5636d61956f9742d6d0bb81ed2fa95d770a1",
        245,
        347,
    ),
    "profile": (
        "6ea61df9fdc2aa94593373e37907862531202c09732b7110e1327e207aa803cf",
        277,
        354,
    ),
}
EXPECTED = {"oge": 25, "base": 21, "profile": 19}
TEACHER = ("first", "second", "third", "ask", "next", "trap", "aim")
STUDENT = ("start", "change", "later")


def flat(s):
    return "".join(s.split())


def dom(raw):
    page = html.fromstring(raw.decode("utf-8"))
    ids = page.xpath("//@id")
    assert len(ids) == len(set(ids))
    assert page.get("lang") == "ru" and len(page.xpath("//h1")) == 1
    assert page.xpath('//meta[@name="author"]/@content') == [AUTHOR]
    for image in page.xpath("//img"):
        assert image.get("alt", "").strip()
    return page


def hrefs(node):
    return node.xpath(".//a/@href")


def has(node, s):
    return flat(s) in flat(node.text_content())


def check_site(files, offline, data, figures):
    hosts = {n: dom(v) for n, v in files.items() if n.endswith(".html")}
    catalogue = hosts["index.html"]
    assert len(catalogue.xpath("//*[@data-key]")) == 65
    boards = [hosts[n] for n in ("class.html", "repeat.html", "keys.html")]
    for name, pg in hosts.items():
        assert not pg.xpath("//script[not(@src)]")
        for res in pg.xpath('//link[@rel="stylesheet"]/@href|//img/@src|//script/@src'):
            if res.startswith("/") and not offline:
                assert (ROOT / res[1:].split("?", 1)[0]).is_file()
            else:
                assert res in files, (name, res)
        if pg in boards or offline:
            assert pg.xpath(
                '//meta[@name="robots" and starts-with(@content,"noindex")]'
            )
        else:
            canonical = PUBLIC + ("" if name == "index.html" else name)
            assert pg.xpath('//link[@rel="canonical"]/@href') == [canonical]
            assert pg.xpath('//a[@data-mathexam-home-link and @href="/"]')
            assert "navigator-widget.js" in files[name].decode()
            assert "<loc>" + canonical + "</loc>" in (ROOT / "sitemap.xml").read_text()
        for url in hrefs(pg):
            path = urlsplit(url)
            if path.scheme:
                assert path.scheme == "https" and path.hostname in (
                    "mathexam.space",
                    "fipi.ru",
                ), url
            elif path.path.startswith("/"):
                assert not offline
                p = ROOT / path.path[1:]
                assert p.is_file() or (p / "index.html").is_file(), url
            else:
                target = path.path or name
                assert target in files, (name, url)
                if target in hosts and path.fragment:
                    for anchor in path.fragment.split(","):
                        assert (
                            hosts[target].get_element_by_id(anchor, None) is not None
                        ), (name, url, anchor)
    raw_boards = [flat(files[n].decode()) for n in ("class.html", "repeat.html")]
    assert guide.FILE in hrefs(catalogue)
    assert (PUBLIC + cards.FILE if offline else cards.FILE) in hrefs(catalogue)
    for i in range(2, 8):
        name = guide.FILE + "#page=" + str(i)
        assert hrefs(catalogue).count(name) == 2
        assert name in hrefs(boards[2])
    for pg in boards[:2]:
        assert set(hrefs(pg)) <= ({"/"} if not offline else set())
        assert all(path.endswith("-q.svg") for path in pg.xpath("//img/@src"))
        assert not pg.xpath('//input[not(@readonly) and @type!="checkbox"]')
    for title, keys, aim, ask in ROUTES:
        assert has(catalogue, title) and has(catalogue, aim) and has(catalogue, ask)
        assert "?pick=" + keys + "#sheet" in hrefs(catalogue)
        assert len(set(keys.split(","))) == 3
        assert has(boards[2], ask)
    for c in COURSES:
        reader = hosts[c.key + ".html"]
        assert len(reader.xpath("//article")) == c.count
        assert len(TAGS[c.key]) == c.count
        for d in data[c.key]:
            n = d["n"]
            key = row_id(c, d)
            box = catalogue.xpath("//*[@data-key=$key]", key=key)[0]
            assert set(map(int, box.get("data-pages").split())) == pages(c)[n]
            assert hrefs(box) == [row_link(c, d)] and has(box, d["title"])
            article = reader.get_element_by_id("n" + str(n))
            intro, later, answers = [p.get_element_by_id(key) for p in boards]
            assert all(has(article, d[f]) for f in FIELDS[2:]), key
            assert all(has(answers, d[f]) for f in TEACHER), key
            assert (
                has(intro, d["start"])
                and has(intro, d["change"])
                and not has(intro, d["later"])
            ), key
            assert has(later, d["later"]) and not any(
                has(later, d[f]) for f in STUDENT[:2]
            ), key
            for panel in (intro, later):
                assert not any(has(panel, d[f]) for f in TEACHER), key
            for raw in raw_boards:
                # No hidden key or teacher text in the student resource.
                assert all(flat(d[f]) not in raw for f in TEACHER)
            art = "images/" + key + "-q.svg"
            assert intro.xpath(".//img/@src") == (
                [art] if key + "-q" in figures else []
            )
            assert "images/" + key + ".svg" in article.xpath(".//img/@src")
            links = hrefs(article)
            ext = SITE if offline else ""
            assert ext + c.pdf + "#page=" + str(d["page"]) in links
            assert ext + c.path(n) in links
            assert c.key + "-teacher.pdf#page=" + str(teacher_page(n)) in links
            assert c.key + "-pupils.pdf#page=" + str(n) in links
            assert all(board_link(c, d, field) in links for field in STUDENT)
    assert set(hosts) == {
        "index.html",
        "class.html",
        "repeat.html",
        "keys.html",
        "base.html",
        "oge.html",
        "profile.html",
    }


def scan_code(page, url):
    import zxingcpp
    from PIL import Image

    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), colorspace=fitz.csRGB, alpha=False)
    seen = [
        code.text
        for code in zxingcpp.read_barcodes(
            Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        )
    ]
    assert seen == [url], (page.number + 1, url, seen)


def check_pdf(c, rows, scan):
    teacher = fitz.open(OUT / (c.key + "-teacher.pdf"))
    pupils = fitz.open(OUT / (c.key + "-pupils.pdf"))
    assert (len(teacher), len(pupils)) == (teacher_page(c.count) + 1, c.count)
    assert teacher.pagelayout == "TwoPageRight"
    for doc in (teacher, pupils):
        assert doc.metadata["author"] == AUTHOR
        assert [entry[2] for entry in doc.get_toc()] == list(range(1, len(doc) + 1))
        for p in doc:
            assert abs(p.rect.width - 595) < 1 and abs(p.rect.height - 842) < 1
            assert "�" not in p.get_text() and "\x00" not in p.get_text()
            for xx, yy, x2, y2, *_ in p.get_text("words"):
                assert min(xx, yy, p.rect.width - x2, p.rect.height - y2) >= 14, (
                    c.key,
                    p.number,
                    xx,
                    yy,
                    x2,
                    y2,
                )
            for a in p.get_links():
                if "uri" in a:
                    assert a["uri"].startswith(SITE + "/")
                else:
                    assert a["kind"] in (fitz.LINK_GOTO, fitz.LINK_NAMED)
                    number = int(a["page"]) + (1 if a["kind"] == fitz.LINK_GOTO else 0)
                    assert 1 <= number <= len(doc)
    if scan:
        scan_code(teacher[1], PUBLIC + c.key + ".html")
    toc = teacher[2].get_links()
    assert len(toc) == c.count * 4 + 2
    for i, d in enumerate(rows):
        key = row_id(c, d)
        n = d["n"]
        pi = teacher_page(n) - 1
        book = SITE + c.pdf + "#page=" + str(d["page"])
        assert toc[4 * i + 3]["uri"] == book
        for offset, target in enumerate((pi + 1, pi, pi + 1)):
            entry = toc[4 * i + offset]
            actual = int(entry["page"]) + (1 if entry["kind"] == fitz.LINK_GOTO else 0)
            assert actual == target, (key, target, entry)
        assert pupils.get_toc()[i][1] == f"№ {n}  ·  Лист ученика"
        for page in pupils[i], teacher[pi - 1]:
            txt = flat(page.get_text())
            assert not page.get_links()
            assert all(flat(d[s]) in txt for s in STUDENT), key
            assert not any(flat(d[s]) in txt for s in TEACHER), key
            cut = page.search_for("Отрезать и выдать")
            assert len(cut) == 1 and cut[0].y0 < 550 < cut[0].y1
        solution = teacher[pi]
        extracted = flat(solution.get_text())
        for field in (*TEACHER, "title"):
            assert flat(d[field]) in extracted, (key, field)
        links = {a["uri"] for a in solution.get_links() if "uri" in a}
        assert links == {
            PUBLIC + row_link(c, d),
            PUBLIC + board_link(c, d, "start"),
            PUBLIC + board_link(c, d, "later"),
            book,
            SITE + c.path(n),
        }, key
        if scan:
            scan_code(solution, PUBLIC + row_link(c, d))
    pupils.close()
    teacher.close()


def check_guide(data, scan):
    with fitz.open(OUT / guide.FILE) as doc:
        assert len(doc) == 8 and doc.metadata["author"] == AUTHOR
        assert doc.metadata["title"].startswith(guide.TITLE)
        assert [entry[2] for entry in doc.get_toc()] == list(range(1, 9))
        for p in doc:
            assert abs(p.rect.width - 595) < 1 and abs(p.rect.height - 842) < 1
            assert "�" not in p.get_text() and "\x00" not in p.get_text()
            for xx, yy, x2, y2, *_ in p.get_text("words"):
                assert min(xx, yy, p.rect.width - x2, p.rect.height - y2) >= 14, (
                    p.number,
                    xx,
                    yy,
                )
            for a in p.get_links():
                assert p.rect.contains(a["from"])
                if "uri" not in a:
                    assert a["kind"] in (fitz.LINK_GOTO, fitz.LINK_NAMED)
                    delta = int(a["kind"] == fitz.LINK_GOTO)
                    assert int(a["page"]) + delta in (
                        range(2, 9) if not p.number else (1,)
                    )
        front = doc[0].get_links()
        assert len(front) == 8 and front[0]["uri"] == PUBLIC
        assert [
            int(a["page"]) + (a["kind"] == fitz.LINK_GOTO) for a in front[1:]
        ] == list(range(2, 9))
        if scan:
            scan_code(doc[0], PUBLIC)
        for i, title, keys, question, lessons, d in cases(data):
            p = doc[i]
            text = flat(p.get_text())
            for field in (
                title,
                question,
                d.voice,
                d.opening,
                *d.cases,
                d.listen,
                d.repeat,
            ):
                assert flat(field) in text, (i, field)
            href = {a["uri"] for a in p.get_links() if "uri" in a}
            paths = [
                "?pick=" + keys + "#sheet",
                "class.html#" + keys,
                "repeat.html#" + keys,
                "keys.html#" + keys,
            ]
            assert href == {PUBLIC + row_link(c, row) for c, row in lessons} | {
                PUBLIC + s for s in paths
            }
            assert len(p.get_links()) == 8


def check_docx(c, rows, figures):
    with ZipFile(OUT / (c.key + "-pupils.docx")) as z:
        assert not z.testzip()
        assert not any(n.endswith(".bin") for n in z.namelist())
        assert not any(
            b'TargetMode="External"' in z.read(n)
            for n in z.namelist()
            if n.endswith(".rels")
        )
        root = etree.fromstring(z.read("word/document.xml"))
        ns = root.nsmap
        tables = root.xpath("//w:body/w:tbl", namespaces=ns)
        assert len(tables) == c.count
        for t, d in zip(tables, rows):
            key = row_id(c, d)
            assert len(t.xpath(".//w:drawing", namespaces=ns)) == int(
                key + "-q" in figures
            )
            assert len(t.xpath("w:tr", namespaces=ns)) == 3
            assert not any(flat(d[f]) in flat("".join(t.itertext())) for f in TEACHER)
            for row, field in zip(t.xpath("w:tr", namespaces=ns), STUDENT):
                eq = [part for part in spans(d[field]) if isinstance(part, Quotient)]
                fr = row.xpath(".//m:f", namespaces=ns)
                assert len(fr) == len(eq)
                for node, q in zip(fr, eq):
                    assert node.xpath(".//m:t/text()", namespaces=ns) == [
                        display(q.top),
                        display(q.bottom),
                    ]
                actual = flat("".join(row.itertext()))
                expected = "".join(
                    part
                    if isinstance(part, str)
                    else display(part.top) + display(part.bottom)
                    for part in spans(d[field])
                )
                assert flat(expected) in actual, (key, field)


def validate_card(payload, course, row, step):
    k = row_id(course, row)
    a5, b5 = cards.A5
    with fitz.open(stream=payload, filetype="pdf") as doc:
        assert len(doc) == 1 and doc.metadata["author"] == AUTHOR
        page = doc[0]
        assert abs(page.rect.height - b5) < 1 and abs(page.rect.width - a5) < 1
        assert (
            not page.get_links() and not doc.embfile_count() and not list(page.annots())
        )
        text = flat(page.get_text())
        assert all(
            (flat(row[s]) in text)
            == (s in (("start",), ("start", "change"), ("later",))[step - 1])
            for s in STUDENT
        ), (k, step)
        assert all(flat(row[s]) not in text for s in TEACHER), (k, step)
        assert "�" not in text and "\x00" not in text
        for x, y, x2, y2, *_ in page.get_text("words"):
            assert min(x, y, a5 - x2, b5 - y2) > 18, (k, x, y, x2, y2)


def check_cards(files, data):
    with ZipFile(BytesIO(files[cards.FILE])) as z:
        assert len(z.namelist()) == 196 and not z.testzip()
        assert "Как выдать карточки.txt" in z.namelist()
        assert all(
            not PurePosixPath(n).is_absolute() and ".." not in PurePosixPath(n).parts
            for n in z.namelist()
        )
        for course in COURSES:
            for row in data[course.key]:
                for step in (1, 2, 3):
                    data_pdf = z.read(cards.filename(course, row["n"], step))
                    validate_card(data_pdf, course, row, step)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--qr",
        action="store_true",
        help="also render and decode every printed QR with zxing-cpp",
    )
    opts = parser.parse_args()
    assert {c.key: c.count for c in COURSES} == EXPECTED
    data = {c.key: c.data() for c in COURSES}
    figures = illustrations(data)
    files = {
        p.relative_to(OUT).as_posix(): p.read_bytes()
        for p in OUT.rglob("*")
        if p.is_file()
    }
    assert len(figures) == 88 and len({f.svg() for f in figures.values()}) == 85
    assert (
        len({d[f] for values in data.values() for d in values for f in STUDENT}) == 195
    )
    for key, drawing in figures.items():
        svg = etree.fromstring(files["images/" + key + ".svg"])
        assert svg[0].text == drawing.desc and len(svg[1]) == len(drawing.shapes)
        for kind, item, *style in drawing.shapes:
            if kind == "text":
                assert all(
                    ord(ch) in getFont("Bold" if item[-2] else "Body").face.charWidths
                    for ch in item[2]
                )
                assert item[3] >= 17
        assert all(a != center and b != center for a, center, b, _ in drawing.markers)
    assert sum(len(fig.markers) for fig in figures.values()) >= 50
    for c in COURSES:
        digest, covered, pairs = BOOKS[c.key]
        source = ROOT / c.pdf[1:]
        assert sha256(source.read_bytes()).hexdigest() == digest, (
            "Review new edition " + c.key
        )
        with fitz.open(source) as source_pdf:
            assert len(source_pdf) == c.length
        indices = pages(c)
        assert (len(set.union(*indices.values())), sum(map(len, indices.values()))) == (
            covered,
            pairs,
        )
        assert all(1 <= min(v) <= max(v) <= c.length for v in indices.values())
        for row in data[c.key]:
            assert row["page"] in indices[row["n"]] and row["ask"].count("?") == 1
        if c.key != "oge":
            ids = html.parse(str(ROOT / "books" / "ege" / (c.key + ".html"))).xpath(
                "//@id"
            )
            assert all("n" + str(i) in ids for i in indices)
        check_pdf(c, data[c.key], opts.qr)
        check_docx(c, data[c.key], figures)
        print(c.key, "OK", c.count * 3, "questions,", pairs, "book references")
    check_guide(data, opts.qr)
    check_cards(files, data)
    check_site(files, False, data, figures)
    with ZipFile(BytesIO(files[DOWNLOAD])) as z:
        assert not z.testzip()
        assert all(
            not PurePosixPath(n).is_absolute() and ".." not in PurePosixPath(n).parts
            for n in z.namelist()
        )
        kit = {n: z.read(n) for n in z.namelist()}
        assert set(kit) == (set(files) - {DOWNLOAD, cards.FILE}) | {
            "qr.js",
            "README.txt",
        }
        assert all(
            blob == kit[n]
            for n, blob in files.items()
            if not n.endswith((".html", ".zip"))
        )
        assert kit["qr.js"] == (ROOT / "ege-profil/qr.js").read_bytes()
        check_site(kit, True, data, figures)
    for f in ("books", "books/ponimanie", "pedagogam", "kollegam"):
        assert 'href="/books/ponimanie/exam/"' in (ROOT / f / "index.html").read_text()
    print(
        "EXAM_TRANSFER_OK: 195 tasks, 215 A4 PDF pages, 195 separate A5 cards, 65 editable sheets, 88 figures, "
        "630 source pages, web + offline" + (", 69 printed QR codes" if opts.qr else "")
    )


if __name__ == "__main__":
    main()
