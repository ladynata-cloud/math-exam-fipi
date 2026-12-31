"""The eight-page companion to the six teacher presets."""

import io

from common import AUTHOR, PUBLIC, row_link
from conversations import cases
from press import (
    GREEN,
    INK,
    MUTED,
    NOTE,
    RUST,
    WIDTH,
    H,
    M,
    Paragraph,
    R,
    W,
    block,
    code,
    fit,
    label,
    link,
    rule,
    writing,
)
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas

TITLE = "Один вопрос, три книги"
FILE = "discussions.pdf"


def band(c, page):
    label(c, M, 37, "MathExam", 14, "Bold", GREEN)
    label(c, R, 36, TITLE, 11, "Serif", MUTED, "right")
    rule(c, M, 48, R, 48, GREEN, 1.1)
    rule(c, M, 787, R, 787)
    label(c, M, 805, AUTHOR, 10, "Body", MUTED)
    label(c, R - 40, 805, "К содержанию", 9.5, "Bold", GREEN, "right")
    link(c, "start", R - 155, 792, 125, 19)
    label(c, R, 805, str(page).zfill(2), 10, "Bold", GREEN, "right")


def cover(c, items):
    c.bookmarkPage("start")
    c.addOutlineEntry(TITLE, "start")
    block(c, 0, 0, W, 9, GREEN)
    label(c, M, 56, "MathExam", 18, "Bold", GREEN)
    label(c, R, 55, AUTHOR, 14, "Serif", INK, "right")
    rule(c, M, 76, R, 76)
    label(
        c, M, 110, "ПРОВЕРКА НА ПОНИМАНИЕ     /     ПОСОБИЕ УЧИТЕЛЯ", 10.5, "Bold", RUST
    )
    label(c, M, 166, "Один вопрос,", 40, "Title", INK)
    label(c, M, 214, "три книги", 40, "Title", GREEN)
    code(c, PUBLIC, R - 100, 119, 100)
    label(c, R - 50, 233, "Все задания", 9.4, "Bold", MUTED, "center")
    Paragraph(
        "Шесть разговоров о математике по задачам ОГЭ, базового и профильного ЕГЭ. Выберите тему, которую уже изучал класс. Предложите ученику объяснить один шаг. Затем проверьте, заметит ли он тот же вопрос в другой задаче.",
        WIDTH,
        12.1,
    ).draw(c, M, 260, limit=340)
    rule(c, M, 355, R, 355, GREEN, 1)
    for i, title, keys, question, lessons, discussion in items:
        top = 355 + (i - 1) * 50
        label(c, M, top + 29, f"{i:02}", 13, "Bold", RUST)
        label(
            c,
            M + 38,
            top + 30,
            title,
            fit(title, WIDTH - 90, "Serif", 16.2, 12.2),
            "Serif",
            INK,
        )
        label(c, R - 4, top + 30, str(i + 1), 12, "Bold", GREEN, "right")
        rule(c, M, top + 50, R, top + 50)
        link(c, "route" + str(i), M, top, WIDTH, 50)
    label(c, M, 687, "Как записать наблюдение", 13, "Bold", GREEN)
    label(c, R - 4, 687, "8", 12, "Bold", GREEN, "right")
    link(c, "record", M, 661, WIDTH, 40)
    block(c, M, 711, WIDTH, 78, NOTE)
    Paragraph(
        "Реплики учеников придуманы для обсуждения. Выберите номер и дайте решить первые две задачи. На следующих страницах обсуждаем второе условие. Рисунок с ответом оставьте для разбора. Для класса откройте «На урок».",
        WIDTH - 28,
        10.8,
    ).draw(c, M + 14, 726, limit=782)
    c.showPage()


def page(c, entry, figures):
    i, title, keys, question, lessons, d = entry
    dest = "route" + str(i)
    c.bookmarkPage(dest)
    c.addOutlineEntry(title, dest)
    band(c, i + 1)
    label(c, M, 74, "РАЗГОВОР    /    " + str(i).zfill(2), 9.5, "Bold", RUST)
    label(c, M, 104, title, fit(title, WIDTH, "Title", 21, 15), "Title", GREEN)
    y = Paragraph(question, WIDTH, 13, "Bold").draw(c, M, 119, limit=157)
    # Read the pupil's objection before looking at the diagram.
    block(c, M, 165, WIDTH, 125, NOTE)
    art = figures[d.image]
    art.draw_pdf(c, M + 7, H - 172, 267)
    voice = Paragraph(d.voice, WIDTH - 303, 13.3, "Serif")
    voice.draw(c, M + 289, 165 + (125 - voice.height) / 2, INK, limit=285)
    y = Paragraph(d.opening, WIDTH, 11.4).draw(c, M, 305, limit=368)
    cur = y + 14
    for size in (11.5, 11.3, 11.1, 10.9, 10.7, 10.5, 10.3):
        parts = [Paragraph(s, WIDTH - 116, size) for s in d.cases]
        listen = Paragraph(d.listen, WIDTH - 28, size - 0.25)
        repeat = Paragraph(d.repeat, WIDTH - 28, size - 0.25)
        floor = 736 - 30 - listen.height - repeat.height
        gap = (floor - cur - sum(p.height for p in parts)) / 3
        if gap >= 16:
            break
    assert gap >= 16, (i, gap)
    for (course, row), p in zip(lessons, parts):
        rule(c, M, cur, R, cur)
        top = cur + gap * 0.42
        label(c, M, top + 10, course.name, 10.6, "Bold", course.color)
        label(c, M, top + 27, "№ " + str(row["n"]) + "  ↗", 10.5, "Bold", course.color)
        link(c, PUBLIC + row_link(course, row), M, cur, 106, p.height + gap)
        cur = p.draw(c, M + 116, top) + gap * 0.58
    assert abs(cur - floor) < 0.1
    block(c, M, floor, WIDTH, 744 - floor, NOTE)
    label(c, M + 14, floor + 15, "ЧТО УСЛЫШАТЬ В ОТВЕТЕ", 9.3, "Bold", GREEN)
    y = listen.draw(c, M + 14, floor + 22)
    repeat.draw(c, M + 14, y + 7, RUST, limit=739)
    for x, w, name, path in [
        (M, 150, "Состав листа", "?pick=" + keys + "#sheet"),
        (M + 154, 108, "На урок", "class.html#" + keys),
        (M + 265, 110, "На повтор", "repeat.html#" + keys),
        (M + 380, 130, "Ключи учителя", "keys.html#" + keys),
    ]:
        label(c, x, 769, name + " ↗", 10.2, "Bold", GREEN)
        link(c, PUBLIC + path, x, 749, w, 28)
    c.showPage()


def record(c):
    c.bookmarkPage("record")
    c.addOutlineEntry("Как записать наблюдение", "record")
    band(c, 8)
    label(c, M, 93, "После разговора", 23, "Title", GREEN)
    Paragraph(
        "Выберите по одному вопросу на сегодня и на повтор. Если до старшего задания класс ещё не дошёл, возьмите третью задачу из уже знакомого номера.",
        WIDTH,
        12,
    ).draw(c, M, 115, limit=175)
    block(c, M, 184, WIDTH, 147, NOTE)
    label(c, M + 14, 205, "ПРИМЕР ЗАПИСИ    /    ДОЛИ", 10, "Bold", GREEN)
    y = Paragraph(
        "Сначала ученик сказал «Вернули 30, значит, и процент тот же». После вопроса «Сколько человек было до уменьшения?» сам подписал 100 % у 150 и получил 20 %.",
        WIDTH - 28,
        11.6,
    ).draw(c, M + 14, 222, limit=280)
    Paragraph(
        "Через несколько дней дам задачу про запас. Послушаю, как ученик выбирает целое без вопроса о числе 150.",
        WIDTH - 28,
        11.5,
    ).draw(c, M + 14, y + 12, limit=326)
    for i, s in enumerate(
        (
            "Тема, номер и дата",
            "Что ученик сказал до подсказки",
            "Какой вопрос помог и что ученик сделал сам",
            "Задача на повтор, дата и объяснение без помощи",
        )
    ):
        y = 369 + i * 103
        label(c, M, y, f"{i + 1:02}", 11, "Bold", RUST)
        label(c, M + 32, y, s, 12, "Bold", INK)
        writing(c, M, y + 4, WIDTH, y + 78, 3)
    c.showPage()


def build_guide(data, figures):
    output = io.BytesIO()
    c = Canvas(output, pagesize=A4, invariant=1, pageCompression=1, lang="ru-RU")
    c.setTitle(TITLE + " · Шесть разговоров о математике")
    c.setAuthor(AUTHOR)
    c.setSubject("Разговоры о задачах по трём книгам MathExam")
    entries = list(cases(data))
    cover(c, entries)
    for item in entries:
        page(c, item, figures)
    record(c)
    c.save()
    return output.getvalue()
