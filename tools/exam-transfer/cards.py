"""Companion edition for handing out one A5 card at a time."""

import io
import re

from common import AUTHOR, COURSES, TITLE, row_id
from package import archive
from press import DH, DW, GREEN, INK, MUTED, H, Paragraph, block, label, rule, writing
from reportlab.lib.pagesizes import A5
from reportlab.pdfgen.canvas import Canvas

FILE = "MathExam-195-A5.zip"
STUDENT = ("start", "change", "later")
STAGES = ("Сначала", "Сравнение", "Повтор")
a5, b5 = A5
left = 29
right = a5 - left
w = right - left
names = {"oge": "ОГЭ", "base": "ЕГЭ-база", "profile": "ЕГЭ-профиль"}
forms = ("Сначала реши сам", "Меняем условие", "Самостоятельная работа")


def condition(raw, size):
    # The A5 column is narrow. Keep short expressions with their operands.
    connected = re.sub(r" (?=[=+<>−·≤≥≠±] )", "\u00a0", raw)
    try:
        return Paragraph(connected, w, size)
    except ValueError:
        # If the entire equality exceeds the line, allow a break at an operator.
        return Paragraph(raw, w, size)


def card(course, row, step, fig):
    k = row_id(course, row)
    n = row["n"]
    accent = course.color
    drawing = fig.get(k + "-q") if step != 3 else None
    name = course.name + " № " + str(n)
    stage = forms[step - 1]
    out = io.BytesIO()
    c = Canvas(out, pagesize=A5, invariant=1, pageCompression=1, lang="ru-RU")
    c.setAuthor(AUTHOR)
    c.setTitle(name + " · " + stage)
    c.setSubject(TITLE + " · MathExam")
    # Reuse the top-origin drawing helpers from the A4 edition on A5.
    c.translate(0, b5 - H)
    block(c, 0, 0, a5, 5, accent)
    label(c, left, 31, "MathExam", 12.5, "Bold", GREEN)
    label(c, right, 31, name, 10.8, "Bold", accent, "right")
    rule(c, left, 42, right, 42, accent, 1)
    label(c, left, 70, stage, 18.2, "Title", accent)
    label(c, right, 69, "0" + str(step) + " / 03", 10.5, "Bold", accent, "right")
    label(c, left, 92, "Имя", 9.4, "Body", MUTED)
    rule(c, left + 26, 93, left + 201, 93)
    label(c, left + 220, 92, "Дата", 9.4, "Body", MUTED)
    rule(c, left + 250, 93, right, 93)
    for sz in (15.4, 15, 14.5, 14, 13.5, 13):
        y = 113
        if step == 2:
            first = condition(row["start"], sz - 2)
            y += first.height + 12
        if drawing:
            art_w = 285 if step == 2 else 315
            art_h = art_w * DH / DW
        else:
            art_h = 0
        second = condition(row[STUDENT[step - 1]], sz)
        if y + second.height + art_h + (48 if step == 2 else 10) < 462:
            break
    if step == 2:
        y = first.draw(c, left, 113, color=INK)
        if drawing:
            label(c, left, y + 17, "К исходному условию", 9.5, "Bold", MUTED)
            y += 24
            drawing.draw_pdf(c, (a5 - art_w) / 2, H - y, art_w)
            y += art_h
        y += 14
        rule(c, left, y, right, y, accent, 1)
        label(c, left, y + 20, "Новое условие", 11, "Bold", accent)
        y += 28
    else:
        y = 113
    y = second.draw(c, left, y, limit=467)
    if drawing and step == 1:
        drawing.draw_pdf(c, (a5 - art_w) / 2, H - y - 10, art_w)
        y += 10 + art_h
    work = (
        "Первый шаг. Продолжи в тетради" if 536 - (y + 26) < 4 * 19.8 else "Ход решения"
    )
    label(c, left, y + 22, work, 10.1, "Bold", accent)
    writing(c, left, y + 26, w, 536, 2)
    rule(c, left, 552, right, 552)
    label(c, left, 570, AUTHOR, 9.6, "Body", MUTED)
    label(c, right, 570, "mathexam.space", 9.6, "Bold", GREEN, "right")
    c.showPage()
    c.save()
    return out.getvalue()


def filename(course, n, step):
    name = names[course.key]
    return f"{name}/{step} {STAGES[step - 1]}/{name}-{n:02}-шаг-{step}.pdf"


def build_cards(data, figures):
    files = {}
    for course in COURSES:
        for row in data[course.key]:
            for step in (1, 2, 3):
                item = filename(course, row["n"], step)
                files[item] = card(course, row, step, figures)
    assert len(files) == 195 and len(set(files.values())) == 195
    files["Как выдать карточки.txt"] = (
        """Проверка на понимание · 195 карточек А5
Наталья Алябьева · MathExam

Откройте папку экзамена. Найдите номер задания и выдайте один PDF.
Можно переслать его в чат или напечатать. На листе А4 помещаются две карточки А5.

1. Сначала. Дайте время решить задачу, не показывая следующую карточку.
   Спросите, с чего ученик начал, и выслушайте объяснение.
2. Сравнение. Пришлите второй файл этого номера. Для сравнения вверху
   сохранено первое условие. Рисунок, если он есть, относится к нему.
   Обсудите, что меняется и какую часть первого решения можно сохранить.
3. Повтор. Через 3–5 дней выдайте только третью карточку.
   Предложите решить задачу без подсказки и объяснить проверку.

Для ОГЭ № 1–5 важен порядок. Сначала закончите № 1.
На планах № 2–5 уже подписаны все пункты. Выдайте № 4 после № 2 и 3,
так как в № 4 названы обе длины дорог.

Пример. Для № 18 ОГЭ начните с файла ОГЭ-18-шаг-1.pdf.
Затем пригодится ОГЭ-18-шаг-2.pdf. Через несколько дней дайте ОГЭ-18-шаг-3.pdf.
Если для решения мало места, возьмите тетрадь или черновик.

В этом архиве нет решений. Каждый PDF открывается независимо.
"""
    ).encode("utf-8-sig")
    return archive(files)
