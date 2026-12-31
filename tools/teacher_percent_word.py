"""Build editable percentage worksheets directly from the online lesson source."""
from importlib import import_module

from docx.shared import Pt, RGBColor

# Use the same typography, metadata and deterministic ZIP writer as the three
# other supplemental assignments. The original script has a hyphenated name.
word = import_module('build-pedagogam-docx')


def render_percent_word(source, teacher):
    if source['slug'] != 'procenty' or [v['name'] for v in source['variants']] != list('АБВГ'):
        raise ValueError('Four percentage variants А, Б, В, Г required')
    title = source['title']
    role = 'Ответы и решения для учителя' if teacher else source['kind']
    doc = word.document(f'{title} · {role}')
    doc.core_properties.subject = role
    for style in ['Title', 'Heading 1', 'Heading 2']:
        doc.styles[style].font.bold = True
    doc.sections[0].footer.paragraphs[0].text = 'MathExam   mathexam.space/pedagogam/materialy/procenty/'
    for index, variant in enumerate(source['variants']):
        if len(variant['tasks']) != 6:
            raise ValueError('Expected five core tasks and one extension')
        heading = word.paragraph(doc, title, style='Title', keep=True)
        heading.paragraph_format.page_break_before = bool(index)
        word.paragraph(doc, role, style='Subtitle', keep=True)
        word.paragraph(doc, 'Вариант ' + variant['name'], style='Heading 1', keep=True)
        word.paragraph(doc, source['grade']+'    '+source['minutes'], keep=True)
        if not teacher:
            word.paragraph(doc, 'Имя ______________________________  Класс ______  Дата __________')
            word.paragraph(doc, source['instruction'])
        for number, (question, solution) in enumerate(variant['tasks'], 1):
            p = doc.add_paragraph()
            p.paragraph_format.keep_together = True
            p.paragraph_format.space_after = Pt(12 if teacher else 3)
            p.add_run(f'{number}. ').bold = True
            p.add_run(solution if teacher else question)
            if not teacher:
                p.paragraph_format.keep_with_next = True
                word.writing_lines(doc, 4 if number == 6 else 3)
        score = ('Задания 1–5 по 2 балла. Задание 6 оцените отдельно, до 2 баллов.' if teacher else
                 'Задания 1–5  _____ / 10 баллов      Задание 6  _____ / 2 балла')
        note = word.paragraph(doc, score, before=3)
        note.runs[0].font.size = Pt(10)
        note.runs[0].font.bold = True
        note.runs[0].font.color.rgb = RGBColor.from_string('205B43')
    if teacher:
        word.paragraph(doc, 'Рекомендации учителю', style='Heading 1', keep=True).paragraph_format.page_break_before = True
        for caption, key in [('Как провести работу', 'teacher'), ('Как проверить', 'rubric'),
                             ('Что повторить', 'route')]:
            word.paragraph(doc, caption, style='Heading 2', before=10, keep=True)
            word.paragraph(doc, source[key])
    return word.normalized_docx(doc)
