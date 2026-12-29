#!/usr/bin/env python3
"""Make the class, follow-up, teacher and editable sheets for /kollegam/.

Run from a checkout with reportlab==4.4.9, python-docx==1.2.0 and Debian's
fonts-dejavu-core. --check compares all bytes including the contents of the
archives. LibreOffice render checks are separate from this offline builder.
"""
import argparse
from datetime import datetime, timezone
from io import BytesIO
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'kollegam'
SOURCE = ROOT / 'tools' / 'kollegam'
DOMAIN = 'https://mathexam.space'
STAMP = (2026, 12, 19, 0, 0, 0)
FONT_DIR = Path('/usr/share/fonts/truetype/dejavu')
REG, BOLD = 'DejaVuSans', 'DejaVuSans-Bold'
INK, GREEN, RUST, MUTED, RULE = ('163B39', '086353', 'A74727', '455D5B', 'AEC4C0')
W, H = A4
LEFT, RIGHT = 44, W - 44
WIDTH = RIGHT - LEFT
STAGES = ['Работа в классе', 'Повторение через несколько дней']
INSTRUCTIONS = [
    'Покажи ход решения в каждом задании. Последняя задача по желанию.',
    'Реши три задачи самостоятельно. Запиши вычисления и объясни свой ответ.',
]


def archive(parts):
    """Fix timestamps and file permissions in both DOCX and the complete ZIP."""
    output = BytesIO()
    with ZipFile(output, 'w') as bundle:
        for name, data in parts.items():
            entry = ZipInfo(name, STAMP)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, data, compress_type=ZIP_DEFLATED)
    return output.getvalue()


def student_title(data, repeat):
    # The second set revisits the same skills in a different context.
    return 'Задания для повторения' if repeat else data['title']


def student_content(data, repeat):
    # No answer fields, links to keys or examples of incorrect work.
    items = [t['later' if repeat else 'problem'] for t in data['tasks']]
    if not repeat:
        items.append(data['bonus'])
    # A short equation should not start with one isolated operand at line end.
    return [re.sub(r'(?<=[0-9a-zπ²)□]) (?=[+=−<>≤≥] )', '\xa0', item) for item in items]


def join_words(text):
    """Keep short Russian prepositions, units and operators with their operands."""
    text = re.sub(r'\b(в|к|с|у|по|от|до|за|на|из|и|а|не|но|для|без|во|со|о|что|при|из-за) ',
                  r'\1' + '\xa0', text, flags=re.I)
    text = re.sub(r'(?<=\d) (?=·|×|: |sin |cos )|(?<=sin) (?=x)|(?<=cos) (?=x)', '\xa0', text)
    text = re.sub(r'(?<=\d) (?=₽|%|мм\b|см\b|м\b|км\b|г\b|кг\b|руб|\d{3}\b)', '\xa0', text)
    return re.sub(r'(?<=[·=×−+<>≤≥±:]) (?=[0-9πx(−√])', '\xa0', text)


def lines(text, size, width, font):
    face = pdfmetrics.getFont(font).face
    missing = {c for c in text if ord(c) not in face.charToGlyph}
    if missing:
        raise ValueError(f'Unsupported glyphs: {missing}')
    parts = []
    line = ''
    for token in join_words(text).split(' '):
        candidate = f'{line} {token}' if line else token
        if pdfmetrics.stringWidth(candidate, font, size) > width:
            if not line or pdfmetrics.stringWidth(token, font, size) > width:
                raise ValueError(f'Overlong token in {text}')
            parts.append(line)
            line = token
        else:
            line = candidate
    return parts + [line]


def draw(c, x, y, text, size, font=REG, color=INK, right=False):
    extent = pdfmetrics.stringWidth(text, font, size)
    if right:
        x -= extent
    if x < LEFT - .1 or x + extent > RIGHT + .1 or y < 25 or y + size > H - 22:
        raise ValueError(f'Text outside margins at {x},{y}: {text}')
    c.setFillColor(HexColor('#' + color))
    c.setFont(font, size)
    c.drawString(x, y, text)
    return extent


def rule(c, x, y, end=RIGHT):
    c.setStrokeColor(HexColor('#' + RULE))
    c.setLineWidth(.65)
    c.line(x, y, end, y)


def start_page(c, data, tag, title, teacher=False):
    draw(c, LEFT, H - 44, 'MathExam', 13, BOLD, GREEN)
    draw(c, LEFT + 92, H - 44, f"{data['grade']} класс", 11, BOLD)
    draw(c, RIGHT, H - 44, tag.upper(), 9.5, BOLD, RUST, right=True)
    rule(c, LEFT, H - 56)
    size = min(21, WIDTH / pdfmetrics.stringWidth(title, BOLD, 1))
    if size < 16:
        raise ValueError(f'Long sheet title: {title}')
    draw(c, LEFT, H - 91, title, size, BOLD)
    rule(c, LEFT, 46)
    if teacher:
        url = f"mathexam.space/kollegam/urok/{data['grade']}/"
        draw(c, LEFT, 29, 'Материалы и тренажёры', 9.5, BOLD, MUTED)
        draw(c, RIGHT, 29, url, 9.5, REG, GREEN, right=True)
        c.linkURL('https://' + url, (LEFT, 24, RIGHT, 42))
    else:
        draw(c, LEFT, 29, 'mathexam.space', 9.5, BOLD, GREEN)
        draw(c, RIGHT, 29, 'Наталья Алябьева  ·  MathExam', 9.5, REG, MUTED, right=True)


def student_page(c, data, repeat):
    start_page(c, data, STAGES[repeat], student_title(data, repeat))
    draw(c, LEFT, H - 115, INSTRUCTIONS[repeat], 11.4, REG, MUTED)
    draw(c, LEFT, H - 148, 'Имя', 11, BOLD)
    rule(c, LEFT + 38, H - 150, RIGHT - 173)
    draw(c, RIGHT - 150, H - 148, 'Дата', 11, BOLD)
    rule(c, RIGHT - 109, H - 150)
    items = student_content(data, repeat)
    rows = [lines(s, 13, WIDTH - 34, REG) for s in items]
    # Match the rule spacing across all questions, leaving the full width for work.
    height = (H - 168 - 59) / len(rows)
    for i, group in enumerate(rows):
        y = H - 192 - height * i
        draw(c, LEFT, y, str(i + 1) if i < 3 else '★', 15, BOLD, GREEN if i < 3 else RUST)
        for part in group:
            draw(c, LEFT + 34, y, part, 13)
            y -= 18.5
        end = H - 168 - height * (i + 1) + 10
        space = y + 14 - end
        count = int(space / 19)
        if count < 3:
            raise ValueError(f"Too little writing space: {items[i]}")
        for n in range(count):
            rule(c, LEFT, end + n * space / count)
    c.showPage()


def teacher_page(c, data, errors):
    """Two-sided teacher guide. Keep each problem's notes together."""
    tag = 'Учителю  /  2 из 2' if errors else 'Учителю  /  1 из 2'
    start_page(c, data, tag, 'Как обсудить ошибки' if errors else data['title'], teacher=True)
    if errors:
        intro = 'Попросите объяснить ход решения. Выберите вопрос по записи ученика.'
    else:
        intro = data['ready']
    lead = lines(intro, 11, WIDTH, REG)
    y = H - 114
    for part in lead:
        draw(c, LEFT, y, part, 11, REG, MUTED)
        y -= 15

    blocks = []
    for i, t in enumerate(data['tasks'], 1):
        if errors:
            notes = [('Запись', t['wrong']), ('Версия', t['why']),
                     ('Спросите', t['ask']), ('Предложите', t['practice']),
                     ('Проверка', t['check'])]
            link = (t['label'], DOMAIN + t['url'])
        else:
            notes = [('В классе', t['solution']), ('Повторение', t['key'])]
            link = None
        blocks.append((f"{i}   {t['skill']}", notes, link))
    if not errors:
        blocks.append(('Если осталось время', [('Задача', data['bonus']),
                                                ('Решение', data['bonusKey'])], None))
        blocks.append(('После первой работы', [('', data['opening'])], None))

    # Measured before drawing so both sides fit on one A4 sheet.
    for size in (11.5, 11, 10.5, 10):
        leading = size * 1.29
        layout = []
        total = 0
        for title, notes, link in blocks:
            rows = []
            for label, body in notes:
                indent = 8.5 * size if label else 0
                rows.append((label, indent, lines(body, size, WIDTH - indent, REG)))
            total += 23 + sum(len(parts) * leading + 4 for _, _, parts in rows)
            total += 18 if link else 0
            layout.append((title, rows, link))
        gap = (y - 51 - total) / len(blocks)
        if gap >= 7:
            break
    else:
        raise ValueError(f"Teacher page too long for grade {data['grade']}")
    y -= gap / 2
    for title, rows, link in layout:
        draw(c, LEFT, y - 10, title, 13, BOLD, GREEN)
        y -= 31
        for label, indent, parts in rows:
            if label:
                label_width = draw(c, LEFT, y, label, size, BOLD,
                                   RUST if label == 'Запись' else INK)
                if label_width > indent - 4:
                    raise ValueError(f'Teacher label too long: {label}')
            for part in parts:
                draw(c, LEFT + indent, y, part, size)
                y -= leading
            y -= 4
        if link:
            caption, url = link
            end = LEFT + draw(c, LEFT, y - 1, caption, size, BOLD, GREEN)
            rule(c, LEFT, y - 4, end)
            c.linkURL(url, (LEFT, y - 4, end, y + size))
            y -= 18
        y -= gap - 8
    if y + gap < 45:
        raise ValueError('Teacher notes overlap footer')
    c.showPage()


def make_pdf(data, stage):
    buf = BytesIO()
    c = Canvas(buf, pagesize=A4, invariant=1, pageCompression=1, lang='ru-RU')
    c.setAuthor('Наталья Алябьева · MathExam')
    c.setCreator('MathExam')
    tag = STAGES[stage] if stage < 2 else 'Ключ и разбор ошибок'
    c.setTitle(f"{data['grade']} класс · {data['title']} · {tag}")
    if stage == 2:
        teacher_page(c, data, False)
        teacher_page(c, data, True)
    else:
        student_page(c, data, stage)
    c.save()
    return buf.getvalue()


def docx_sheet(doc, data, repeat):
    header = doc.add_paragraph()
    header.paragraph_format.page_break_before = bool(repeat)
    header.paragraph_format.space_after = Pt(11)
    tag = header.add_run(f"MathExam     /     {data['grade']} класс     /     {STAGES[repeat]}")
    tag.bold, tag.font.size = True, Pt(11)
    title = doc.add_paragraph(student_title(data, repeat), 'Title')
    title.paragraph_format.space_after = Pt(6)
    doc.add_paragraph(INSTRUCTIONS[repeat]).runs[0].font.size = Pt(11)
    name = doc.add_paragraph('Имя ____________________________________         Дата ______________')
    name.paragraph_format.space_before = Pt(9)
    name.runs[0].font.size = Pt(11)
    for i, body in enumerate(student_content(data, repeat)):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(13)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.left_indent = Pt(27)
        p.paragraph_format.first_line_indent = Pt(-27)
        p.paragraph_format.tab_stops.add_tab_stop(Pt(27))
        number = p.add_run(f'{i + 1}\t' if i < 3 else '★\t')
        number.bold = True
        number.font.color.rgb = RGBColor.from_string(GREEN if i < 3 else RUST)
        p.add_run(join_words(body))
        for _ in range(7 if repeat else 4):
            answer = doc.add_paragraph()
            answer.paragraph_format.line_spacing = Pt(20)
            answer.paragraph_format.space_after = Pt(0)
            borders = OxmlElement('w:pBdr')
            for pos in ('bottom', 'between'):
                edge = OxmlElement(f'w:{pos}')
                edge.set(qn('w:val'), 'single')
                edge.set(qn('w:color'), RULE)
                edge.set(qn('w:sz'), '5')
                edge.set(qn('w:space'), '0')
                borders.append(edge)
            answer._p.get_or_add_pPr().append(borders)


def make_docx(data):
    doc = Document()
    section = doc.sections[0]
    section.page_width, section.page_height = Mm(210), Mm(297)
    section.left_margin = section.right_margin = Mm(16)
    section.top_margin = section.bottom_margin = Mm(16)
    section.footer_distance = Mm(9)
    for name, size in [('Normal', 12.5), ('Title', 19)]:
        style = doc.styles[name]
        for tag in ('w:pBdr', 'w:rFonts', 'w:color'):
            for element in style._element.xpath('.//' + tag):
                element.getparent().remove(element)
        style.font.name = 'DejaVu Sans'
        style.font.size = Pt(size)
        style.font.bold = name == 'Title'
        style.font.color.rgb = RGBColor(0, 0, 0)
        style.paragraph_format.space_after = Pt(5)
        style.paragraph_format.line_spacing = 1.12
        lang = OxmlElement('w:lang')
        lang.set(qn('w:val'), 'ru-RU')
        style._element.get_or_add_rPr().append(lang)
    footer = section.footer.paragraphs[0]
    tag = footer.add_run('mathexam.space      /      Наталья Алябьева   ·   MathExam')
    tag.font.name, tag.font.size = 'DejaVu Sans', Pt(9)
    tag.font.color.rgb = RGBColor.from_string(MUTED)
    props = doc.core_properties
    props.author = props.last_modified_by = 'MathExam'
    props.title = f"{data['grade']} класс. {data['title']}"
    props.subject = 'Листы ученика для занятия и повторения'
    props.created = props.modified = datetime(*STAMP, tzinfo=timezone.utc)
    props.comments = ''
    for repeat in (0, 1):
        docx_sheet(doc, data, repeat)
    stream = BytesIO()
    doc.save(stream)
    with ZipFile(stream) as z:
        return archive({name: z.read(name) for name in sorted(z.namelist())})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail if outputs differ, without writing')
    args = parser.parse_args()
    for name in (REG, BOLD):
        pdfmetrics.registerFont(TTFont(name, str(FONT_DIR / (name + '.ttf'))))
    files = {}
    for grade in range(5, 12):
        data = json.loads((SOURCE / f'{grade}.json').read_text(encoding='utf-8'))
        if grade != data['grade'] or len(data['tasks']) != 3:
            raise ValueError(f'Wrong grade or task count in {grade}.json')
        folder = OUT / 'urok' / str(grade)
        for stage, name in enumerate(('klass.pdf', 'povtor.pdf', 'uchitel.pdf')):
            files[folder / name] = make_pdf(data, stage)
        files[folder / 'listy.docx'] = make_docx(data)
    files[OUT / 'uroki.zip'] = archive({
        f'{path.parent.name}-klass/{path.name}': content for path, content in files.items()
    })
    for path, content in files.items():
        if args.check:
            if not path.is_file() or path.read_bytes() != content:
                raise SystemExit(f'Stale or missing file: {path.relative_to(ROOT)}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
    print(f'{"Verified" if args.check else "Built"} {len(files)} lesson artifacts.')


if __name__ == '__main__':
    main()
