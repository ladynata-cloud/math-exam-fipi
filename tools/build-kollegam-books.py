#!/usr/bin/env python3
"""Build a bookmarked teacher PDF per grade with one case per A4 page.

Use reportlab==4.4.9 and Debian fonts-dejavu-core. One QR per page links
only to the short exercise. Switch --check verifies the committed bytes.
"""
import argparse
from io import BytesIO
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from kollegam_library import read_cases, count_label, SECTIONS

OUT = Path(__file__).resolve().parents[1] / 'kollegam' / 'oshibki'
SITE = 'https://mathexam.space/kollegam/'
FONT = Path('/usr/share/fonts/truetype/dejavu')
REG, BOLD, TITLE = 'DejaVuSans', 'DejaVuSans-Bold', 'DejaVuSerif-Bold'
W, H = A4
L, R = 40, W - 40
INK, TEAL, CLAY, SOFT, RULE = '173936', '00614F', '933B1B', '47605E', 'B5CEC5'
LIGHT, WARM = 'E9F4EE', 'FCF1E6'
for face in (REG, BOLD, TITLE):
    pdfmetrics.registerFont(TTFont(face, FONT / (face + '.ttf')))


def measure(s, font, size):
    return pdfmetrics.stringWidth(s, font, size)


def put(c, x, y, s, font=REG, size=11, color=INK, right=False):
    if any(ord(ch) not in pdfmetrics.getFont(font).face.charToGlyph for ch in s):
        raise ValueError(f'Unsupported glyph in {s}')
    w = measure(s, font, size)
    x -= w if right else 0
    if x < L - .1 or x + w > R + .1 or y < 22 or y + size > H - 19:
        raise ValueError(f'Outside margins: {x} {y} {s}')
    c.setFont(font, size)
    c.setFillColor(HexColor('#' + color))
    c.drawString(x, y, s)


def wrap(text, width, font, size):
    text = re.sub(r'\b(в|к|с|у|на|от|до|за|по|и|а|из|о|без|при|не|ли|из-за) ', r'\1' + '\xa0', text, flags=re.I)
    text = re.sub(r'(?<=\d) (?=см|мм|дм|км|м\b|г\b|кг|руб|%|₽)', '\xa0', text)
    text = re.sub(r'(?<=[=+−<>≤≥·]) (?=\S)', '\xa0', text)
    lines = []
    line = ''
    for token in text.split(' '):
        candidate = line + ' ' + token if line else token
        if measure(candidate, font, size) > width:
            if not line or measure(token, font, size) > width:
                raise ValueError(f'Long token in {text}')
            lines.append(line)
            line = token
        else:
            line = candidate
    return lines + [line]


def box(c, x, y, w, h, color):
    c.setFillColor(HexColor('#' + color))
    c.rect(x, y, w, h, fill=1, stroke=0)


def frame(c, n, page, right):
    put(c, L, H - 40, 'MathExam', BOLD, 14, TEAL)
    put(c, L + 106, H - 40, f'{n} класс   /   Для учителя', BOLD, 10)
    put(c, R, H - 40, right, BOLD, 10, CLAY, True)
    box(c, L, H - 53, R - L, 1, RULE)
    box(c, L, 44, R - L, 1, RULE)
    put(c, L, 26, 'Наталья Алябьева   ·   mathexam.space', REG, 9.5, SOFT)
    if page > 1:
        put(c, R - 48, 26, 'К оглавлению', BOLD, 9.5, TEAL, True)
        c.linkRect('', 'index', (R - 145, 22, R - 46, 39), thickness=0)
    put(c, R, 26, str(page), BOLD, 10, INK, True)


def chapters(items):
    result = {}
    for area in SECTIONS:
        for t in items:
            if t['section'] == area:
                result.setdefault(area, {}).setdefault(t['topic'], []).append(t)
    return result


def contents(c, grade, groups, count):
    c.bookmarkPage('index')
    c.addOutlineEntry('Оглавление', 'index')
    frame(c, grade, 1, count_label(count))
    put(c, L, H - 96, 'Библиотека ученических ошибок', TITLE, 23)
    put(c, L, H - 125, 'Начните с записи. Попросите ученика объяснить ход решения.', REG, 12)
    put(c, L, H - 144, 'Проверьте свою догадку вопросом и предложите короткое упражнение.', REG, 12)
    put(c, L, H - 163, 'Через несколько дней вернитесь к тому же шагу на новой задаче.', REG, 12)
    box(c, L, H - 218, R - L, 36, LIGHT)
    put(c, L + 10, H - 205, 'Нажмите на тему, чтобы открыть первый разбор по ней.', BOLD, 11, TEAL)
    # Choose the break between subjects so neither column overruns the page.
    width = (R - L - 24) / 2
    pages = []
    start = 2
    for area, topics in groups.items():
        chapter = []
        for name, entries in topics.items():
            lines = wrap(name, width - 32, REG, 10.2)
            chapter.append((lines, str(start), str(entries[0]['id'])))
            start += len(entries)
        title = wrap(SECTIONS[area], width, BOLD, 10.5)
        height = 14 * len(title) + sum(13 * len(a[0]) + 6 for a in chapter) + 17
        pages.append((height, title, chapter))
    def height(rows):
        return sum(row[0] for row in rows)
    pivot = min(range(len(pages) + 1), key=lambda k: max(height(pages[:k]), height(pages[k:])))
    for column, rows in enumerate((pages[:pivot], pages[pivot:])):
        x, y = L + column * (width + 24), H - 238
        spacing = min(1.0, 481 / max(1, height(rows)))
        if spacing < .83:
            raise ValueError(f'{grade}: too many topics for the index')
        for _, heading, chapter in rows:
            for line in heading:
                put(c, x, y, line, BOLD, 10.5, TEAL)
                y -= 14 * spacing
            y -= 4 * spacing
            for lines, number, dest in chapter:
                top = y + 11
                put(c, x + width, y, number, BOLD, 10, CLAY, True)
                for line in lines:
                    put(c, x, y, line, REG, 10.2)
                    y -= 13 * spacing
                c.linkRect('', 'id' + dest, (x, y + 8, x + width, top), thickness=0)
                y -= 6 * spacing
            y -= 11 * spacing
        if y < 116:
            raise ValueError(f'{grade}: index overflow')
    put(c, L, 99, 'Страницы с решениями оставьте у себя.', BOLD, 11.5, CLAY)
    put(c, L, 80, 'QR-код открывает упражнение без подсказок. Для перехода нужен интернет.', REG, 10.8)
    put(c, L, 60, 'Собрать лист в библиотеке MathExam →', BOLD, 10.5, TEAL)
    c.linkURL(SITE + f'oshibki/#grade={grade}', (L, 55, L + 280, 72))
    c.showPage()


BLOCKS = [
    ('problem', 'Исходная задача', None),
    ('wrong', 'Запись ученика', WARM),
    ('why', 'Возможная причина', None),
    ('ask', 'Что спросить у ученика', LIGHT),
    ('solution', 'Как решить', None),
    ('practice', 'Короткое упражнение', None),
    ('check', 'Проверка', None),
    ('later', 'Через несколько дней', None),
    ('key', 'Проверка', None),
]


def card(c, grade, number, t):
    key = f"{grade}-{t['id']}"
    frame(c, grade, number, f"Разбор № {t['id']}")
    put(c, L, H - 76, t['topic'], BOLD, 11, TEAL)
    title = wrap(t['skill'], R - L, BOLD, 18)
    y = H - 103
    for line in title:
        put(c, L, y, line, BOLD, 18)
        y -= 23
    for size in (12, 11.5, 11, 10.5, 10):
        blocks = []
        for field, caption, fill in BLOCKS:
            face = BOLD if field == 'ask' else REG
            lines = wrap(t[field], R - L - 24, face, size)
            h = 20 + len(lines) * size * 1.31
            blocks.append((field, caption, fill, face, lines, h))
        room = y - 141 - sum(b[-1] for b in blocks)
        if room >= 16:
            break
    else:
        raise ValueError(f'Overflow on {key}')
    gap = min(13, room / 8)
    for field, caption, fill, face, lines, h in blocks:
        color = CLAY if field == 'wrong' else TEAL
        if fill:
            box(c, L, y - h, R - L, h, fill)
            box(c, L, y - h, 3, h, color)
        put(c, L + 12, y - 13, caption, BOLD, 9.6, color)
        dy = 13
        for line in lines:
            dy += size * 1.31
            put(c, L + 12, y - dy, line, face, size)
        y -= h + gap
    # Short exercise only, even when the code is photographed separately.
    url = SITE + 'list.html#set=' + key
    qr = Drawing(68, 68)
    qr.add(QrCodeWidget(url, barWidth=68, barHeight=68, barLevel='M'))
    renderPDF.draw(qr, c, R - 68, 54)
    c.linkURL(url, (R - 68, 54, R, 122))
    box(c, L, 130, R - L, 1, RULE)
    put(c, L, 103, 'Ученику   /   Открыть короткое упражнение →', BOLD, 10.4, TEAL)
    put(c, L, 86, 'По ссылке и QR-коду откроется только условие.', REG, 10.3, SOFT)
    c.linkURL(url, (L, 96, L + 310, 116))
    put(c, L, 63, 'Учителю   /   Открыть разбор и собрать лист →', BOLD, 10.4, TEAL)
    c.linkURL(SITE + 'oshibki/#case-' + key, (L, 58, L + 310, 76))
    c.showPage()


def book(grade):
    stream = BytesIO()
    c = Canvas(stream, pagesize=A4, invariant=1, pageCompression=1)
    c.setTitle(f'Математика, {grade} класс. Библиотека ученических ошибок | MathExam')
    c.setAuthor('Наталья Алябьева · MathExam')
    items = read_cases(grade)
    groups = chapters(items)
    contents(c, grade, groups, len(items))
    number = 1
    for area, topics in groups.items():
        first = True
        for entries in topics.values():
            for t in entries:
                number += 1
                tag = 'id' + str(t['id'])
                c.bookmarkPage(tag)
                if first:
                    c.bookmarkPage(area)
                    c.addOutlineEntry(SECTIONS[area], area, level=0, closed=True)
                    first = False
                c.addOutlineEntry(t['skill'], tag, level=1)
                card(c, grade, number, t)
    c.save()
    return stream.getvalue()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    files = {f'oshibki-{n}.pdf': book(n) for n in range(5, 12)}
    buffer = BytesIO()
    with ZipFile(buffer, 'w') as archive:
        for name, data in files.items():
            entry = ZipInfo(name, (2026, 12, 19, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    files['oshibki-5-11.zip'] = buffer.getvalue()
    for name, data in files.items():
        path = OUT / name
        if args.check:
            if not path.exists() or path.read_bytes() != data:
                raise SystemExit(f'Regenerate {path.name}')
        else:
            path.write_bytes(data)
        print(name, len(data))
