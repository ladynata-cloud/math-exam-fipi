"""Print the facing teacher editions and their separate answer-free A4 sheets."""

import io
from functools import lru_cache
from pathlib import Path

from common import (
    AUTHOR,
    PUBLIC,
    SITE,
    TITLE,
    board_link,
    row_id,
    row_link,
    teacher_page,
)
from diagram import GREEN, INK, RUST, WHITE
from diagram import H as DH
from diagram import W as DW
from ink import layout, measure
from reportlab.graphics.barcode import qrencoder
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

W, H = A4
M = 40
R = W - M
WIDTH = W - 2 * M
RULE = "#afc3bd"
MUTED = "#40615e"
NOTE = "#f2f7f4"
PAPER = "#fcfcf7"
ROOT = Path("/usr/share/fonts/truetype/dejavu")
for name, f in [
    ("Body", "Sans"),
    ("Bold", "Sans-Bold"),
    ("Serif", "Serif"),
    ("Title", "Serif-Bold"),
]:
    pdfmetrics.registerFont(TTFont(name, str(ROOT / f"DejaVu{f}.ttf")))


def fit(s, width, font, size, minimum=9):
    size = min(size, width / measure(s, font, 1))
    if size < minimum:
        raise ValueError((s, size, minimum))
    return size


def block(c, x, y, w, h, color):
    c.setFillColor(HexColor(color))
    c.rect(x, H - y - h, w, h, fill=1, stroke=0)


def rule(c, x, y, x2, y2, color=RULE, width=0.65):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(width)
    c.line(x, H - y, x2, H - y2)


def label(c, x, y, s, size=10, face="Body", color=INK, align="left"):
    s = str(s)
    w = measure(s, face, size)
    x -= {"left": 0, "center": 0.5, "right": 1}[align] * w
    if x < 20 or x + w > W - 20 or y > H - 14:
        raise ValueError((c.getPageNumber(), s, x, w, y))
    c.setFillColor(HexColor(color))
    c.setFont(face, size)
    c.drawString(x, H - y, s)


class Paragraph:
    def __init__(self, s, width, size=11, face="Body", leading=0.28):
        self.size, self.face = size, face
        self.rows = layout(s, width, face, size)
        self.leading = leading * size
        self.height = (
            sum(row.height + row.depth + self.leading for row in self.rows)
            - self.leading
        )
        self.source = s
        assert "".join(self.source.split()) == "".join(
            "".join(row.plain.split()) for row in self.rows
        )

    def draw(self, c, x, top, color=INK, limit=H - 20):
        if top + self.height > limit + 0.02:
            raise ValueError((c.getPageNumber(), self.source, top + self.height, limit))
        c.setFillColor(HexColor(color))
        c.setStrokeColor(HexColor(color))
        y = top
        for row in self.rows:
            if x + row.width > R + 2:
                raise ValueError((self.source, row.width, x))
            row.draw(c, x, H - y - row.height, self.face, self.size)
            y += row.height + row.depth + self.leading
        return top + self.height


def link(c, target, x, y, w, h):
    rect = (x, H - y - h, x + w, H - y)
    if target.startswith("https://"):
        c.linkURL(target, rect, thickness=0)
    else:
        c.linkRect("", target, rect, thickness=0)


@lru_cache(maxsize=150)
def matrix(url):
    qr = qrencoder.QRCode(5, qrencoder.QRErrorCorrectLevel.M)
    qr.addData(url)
    qr.make()
    return qr.modules


def code(c, url, x, y, size):
    # The four blank modules on all sides form the quiet zone.
    cells = matrix(url)
    module = size / (len(cells) + 8)
    block(c, x, y, size, size, WHITE)
    c.setFillColor(HexColor("#051d23"))
    path = c.beginPath()
    for j, row in enumerate(cells, 4):
        for i, dark in enumerate(row, 4):
            if dark:
                path.rect(
                    x + module * i,
                    H - y - module * (j + 1),
                    module + 0.03,
                    module + 0.03,
                )
    c.drawPath(path, stroke=0, fill=1, fillMode=1)
    link(c, url, x, y, size, size)


def header(c, course, right):
    label(c, M, 37, "MathExam", 14, "Bold", GREEN)
    label(c, M + 106, 36, course.name, 10.4, "Bold", course.color)
    label(c, R, 36, right.upper(), 9.4, "Bold", MUTED, "right")
    rule(c, M, 49, R, 49, course.color, 1)


def footer(c, course, pupil=False):
    rule(c, M, 787, R, 787)
    label(c, M, 805, AUTHOR + "   /   " + TITLE, 9.3, "Body", MUTED)
    if not pupil and c.getPageNumber() != 3:
        label(c, R - 38, 805, "К содержанию", 9, "Bold", course.color, "right")
        link(c, "contents", R - 126, 792, 100, 20)
    label(c, R, 805, f"{c.getPageNumber():02}", 10, "Bold", course.color, "right")
    c.showPage()


def writing(c, x, top, width, limit, minimum=2):
    count = int((limit - top) / 19.8)
    if count < minimum:
        raise ValueError(
            ("Too little working space", c.getPageNumber(), count, top, limit)
        )
    for i in range(count):
        y = limit - i * 19.8
        rule(c, x, y, x + width, y, "#a9beb9", 0.55)


def name(c, y):
    label(c, M, y, "Имя", 9.5, "Body", MUTED)
    rule(c, M + 30, y + 1, M + 300, y + 1)
    label(c, M + 323, y, "Дата", 9.5, "Body", MUTED)
    rule(c, M + 355, y + 1, R, y + 1)


def student(c, course, d, figures):
    n = d["n"]
    kind = "Лист ученика"
    c.bookmarkPage("student" + str(n))
    c.addOutlineEntry(f"№ {n}  ·  " + kind, "student" + str(n))
    header(c, course, kind + "    /    № " + str(n))
    label(c, M, 84, f"Задание № {n}", 22, "Title", course.color)
    label(
        c, R, 82, "Покажи ход решения словами или рисунком.", 10, "Body", MUTED, "right"
    )
    name(c, 112)
    image = figures.get(row_id(course, d) + "-q")
    for index, (field, title, y, end) in enumerate(
        (
            ("start", "Сначала реши сам", 144, 322),
            ("change", "Меняем условие", 352, 522),
            ("later", "Самостоятельная задача", 610, 765),
        ),
        1,
    ):
        label(c, M, y, f"{index:02}", 12.5, "Bold", course.color)
        label(c, M + 32, y, title, 13, "Bold", INK)
        if index == 3:
            label(
                c, R, y, f"{course.name}   /   № {n}", 10, "Bold", course.color, "right"
            )
        for size in (12, 11.75, 11.5, 11.25, 11):
            p = Paragraph(d[field], WIDTH, size)
            bottom = y + 12 + p.height
            if bottom <= end - (98 if image and index == 1 else 61):
                break
        bottom = p.draw(c, M, y + 12)
        if image and index == 1:
            width = min(252, (end - bottom - 3) * DW / DH)
            assert width >= 202, (course.key, n, width)
            image.draw_pdf(c, M, H - bottom - 3, width)
            writing(c, M + width + 12, bottom, WIDTH - width - 12, end, 3)
        else:
            writing(c, M, bottom, WIDTH, end, 3)
    c.saveState()
    c.setDash(4, 3)
    rule(c, M, 550, M + 121, 550, MUTED)
    rule(c, R - 121, 550, R, 550, MUTED)
    c.restoreState()
    label(
        c,
        W / 2,
        553,
        "Отрезать и выдать отдельно через 3–5 дней",
        9.3,
        "Body",
        MUTED,
        "center",
    )
    name(c, 581)
    footer(c, course, pupil=True)


def teaching_plan(d):
    for size in (11.4, 11.2, 11, 10.8, 10.6, 10.4, 10.2, 10):
        p = {s: Paragraph(d[s], WIDTH - 30, size) for s in ("first", "second", "third")}
        p["ask"] = Paragraph(d["ask"], WIDTH - 28, size, "Bold")
        p["next"] = Paragraph(d["next"], WIDTH - 28, size - 0.25)
        p["trap"] = Paragraph(d["trap"], WIDTH - 322, size - 0.35)
        p["aim"] = Paragraph(d["aim"], WIDTH - 96, size - 0.5)
        heights = (
            p["aim"].height + 8,
            *(p[k].height + 25 for k in ("first", "second")),
            max(307 * DH / DW, p["trap"].height + 26),
            37 + p["ask"].height + p["next"].height,
            p["third"].height + 25,
        )
        gap = (732 - 111 - sum(heights)) / 5
        if gap >= 10.5:
            return p, heights, gap
    raise ValueError(("Teacher key too long", d["title"], gap))


def teacher(c, course, d, figures):
    n = d["n"]
    c.bookmarkPage("answer" + str(n))
    c.addOutlineEntry(f"№ {n}  ·  " + d["title"], "answer" + str(n))
    header(c, course, "разбор учителя    /    № " + str(n))
    page_url = PUBLIC + row_link(course, d)
    code(c, page_url, R - 72, 56, 72)
    label(c, R - 36, 139, "Тема на сайте", 8.25, "Bold", MUTED, "center")
    title = d["title"]
    label(
        c,
        M,
        81,
        title,
        fit(title, WIDTH - 88, "Title", 21.7, 15),
        "Title",
        course.color,
    )
    label(c, M, 104, "ЧТО НАБЛЮДАТЬ", 9.4, "Bold", MUTED)
    pars, heights, gap = teaching_plan(d)
    y = 111
    pars["aim"].draw(c, M, y, INK)
    y += heights[0] + gap

    def solution(y, key, num, heading):
        rule(c, M, y - 5, R, y - 5)
        label(c, M, y + 12, num, 11, "Bold", course.color)
        label(c, M + 30, y + 12, heading, 12, "Bold", course.color)
        pars[key].draw(c, M + 30, y + 22)

    solution(y, "first", "01", "Первое решение")
    y += heights[1] + gap
    solution(y, "second", "02", "Что меняется")
    y += heights[2] + gap
    art = figures[row_id(course, d)]
    block(c, M, y, 307, heights[3], NOTE)
    art.draw_pdf(c, M, H - y - (heights[3] - 307 * DH / DW) / 2, 307)
    label(c, M + 322, y + 13, "ВОЗМОЖНАЯ ОШИБКА", 9.4, "Bold", RUST)
    pars["trap"].draw(c, M + 322, y + 23, INK, limit=y + heights[3])
    y += heights[3] + gap
    block(c, M, y, WIDTH, heights[4], course.tint)
    y2 = pars["ask"].draw(c, M + 14, y + 11, course.color)
    pars["next"].draw(c, M + 14, y2 + 10, INK, limit=y + heights[4])
    y += heights[4] + gap
    solution(y, "third", "03", "Проверка через несколько дней")
    assert y + heights[5] < 733
    rule(c, M, 742, R, 742)
    actions = [
        (M, "Задания на экран", PUBLIC + board_link(course, d, "start")),
        (M + 156, "Повтор", PUBLIC + board_link(course, d, "later")),
        (
            M + 247,
            f"Книга, с. {d['page']}",
            SITE + course.pdf + "#page=" + str(d["page"]),
        ),
        (M + 370, "К материалам курса", SITE + course.path(n)),
    ]
    for x, s, target in actions:
        label(c, x, 768, s + " ↗", 9.9, "Bold", course.color)
        link(c, target, x, 750, measure(s + " ↗", "Bold", 9.9) + 2, 27)
    footer(c, course)


# One misconception on the cover, followed through to a diagnostic question.
OPENING = {
    "oge": (
        6,
        "«Но 112 делится на оба числа!»",
        "Как выяснить, отличает ли ученик общее кратное от наименьшего?",
        "«Я проверил 112. Делится на 8 и на 14. Зачем ещё что-то делать?»",
        "Попросите найти первое совпадение в двух рядах кратных. Если ученик просто назвал 56, вернитесь к числам, которые он проверил до него.",
    ),
    "base": (
        15,
        "«Разница ведь та же!»",
        "Как проверить, заметил ли ученик, что за сто процентов теперь принято другое число?",
        "«Из кружка ушло столько же человек, сколько пришло. Проценты тоже одинаковые».",
        "Нарисуйте стрелки 120 → 150 и 150 → 120. Попросите отметить 100 % у начала каждой. Какую часть от 150 составляют ушедшие 30 человек?",
    ),
    "profile": (
        13,
        "«На окружности точка одна!»",
        "Как узнать, различает ли ученик точку на окружности и число на прямой?",
        "«Оба конца отрезка попали в одну точку. Зачем записывать оба числа?»",
        "Попросите отметить оба конца на прямой. Если ученик восстановил пропущенный корень, проверьте, что он может назвать целое значение параметра для каждого конца.",
    ),
}


def cover(c, course, figures, rows):
    accent = course.color
    c.bookmarkPage("cover")
    c.addOutlineEntry(TITLE, "cover")
    c._doc.Catalog.setPageLayout("TwoPageRight")
    block(c, 0, 0, W, 9, accent)
    label(c, M, 61, "MathExam", 18, "Bold", GREEN)
    label(c, R, 60, AUTHOR, 14, "Serif", INK, "right")
    rule(c, M, 81, R, 81)
    label(c, M, 121, course.name, 22, "Bold", accent)
    label(
        c,
        R,
        120,
        "ПОСОБИЕ УЧИТЕЛЯ    /    " + course.subtitle.upper(),
        10,
        "Bold",
        MUTED,
        "right",
    )
    label(c, M, 189, "Проверка", 47, "Title", INK)
    label(c, M, 245, "на понимание", 47, "Title", INK)
    label(c, M, 284, "К книге «" + course.book + "»", 14, "Body", MUTED)
    n, quote, question, *_ = OPENING[course.key]
    block(c, M, 320, WIDTH, 310, course.tint)
    label(c, M + 22, 352, f"РАЗГОВОР У ДОСКИ     /     № {n}", 10, "Bold", accent)
    label(c, M + 22, 395, quote, fit(quote, WIDTH - 44, "Title", 21, 16), "Title", INK)
    block(c, M + 22, 416, WIDTH - 44, 193, WHITE)
    figures[row_id(course, rows[n - 1])].draw_pdf(c, (W - 440) / 2, H - 422, 440)
    link(c, "answer" + str(n), M, 320, WIDTH, 310)
    Paragraph(question, WIDTH, 14.5, "Serif").draw(c, M, 654, INK, limit=722)
    rule(c, M, 735, R, 735, accent, 1.1)
    label(
        c,
        M,
        769,
        f"{course.count} номеров    /    {course.count * 3} задач    /    3 шага",
        12,
        "Bold",
        accent,
    )
    label(c, R, 769, "Открыть содержание →", 11, "Bold", accent, "right")
    link(c, "contents", R - 172, 745, 175, 38)
    label(c, M, 801, "mathexam.space", 10, "Body", MUTED)
    link(c, PUBLIC, M, 785, 100, 24)
    label(c, R, 801, "Экзамены 2027", 10, "Body", MUTED, "right")
    c.showPage()


def method(c, course, rows):
    c.bookmarkPage("method")
    c.addOutlineEntry("Как провести проверку", "method")
    header(c, course, "Как работать с пособием")
    label(c, M, 91, "Что меняется в решении", 24, "Title", course.color)
    Paragraph(
        "Выберите один номер. Каждая тройка проверяет один приём из книги. Задания авторские. По результату этой работы нельзя предсказать балл на экзамене.",
        WIDTH,
        11.8,
    ).draw(c, M, 108, limit=161)
    steps = [
        (
            "01",
            "Дайте время на первый ход",
            "Прикройте второе условие. Дайте минуту тишины. Попросите назвать первый шаг и объяснить его. Запишите дословно одну фразу ученика.",
        ),
        (
            "02",
            "Откройте второе условие",
            "Спросите, что изменилось и что можно сохранить из первого решения. До объяснения ученика не показывайте ключ и рисунок из разбора.",
        ),
        (
            "03",
            "Вернитесь к вопросу через 3–5 дней",
            "Выдайте нижнюю часть листа отдельно, без образца. Отметьте, какое условие ученик заметил сам и как проверил ответ. Для записи есть таблица в конце пособия.",
        ),
    ]
    for i, (number, title, s) in enumerate(steps):
        y = 178 + i * 86
        rule(c, M, y, R, y)
        label(c, M, y + 21, number, 12.5, "Bold", course.color)
        label(c, M + 32, y + 21, title, 13, "Bold", INK)
        Paragraph(s, WIDTH - 32, 11.2).draw(c, M + 32, y + 31, limit=y + 83)
    n, _, _, say, result = OPENING[course.key]
    block(c, M, 441, WIDTH, 181, course.tint)
    label(c, M + 16, 464, f"ПРИМЕР РАЗГОВОРА    /    № {n}", 9.5, "Bold", course.color)
    link(c, "answer" + str(n), M, 441, WIDTH, 181)
    y = Paragraph(say, WIDTH - 32, 12, "Serif").draw(c, M + 16, 476, limit=516)
    y = Paragraph(rows[n - 1]["ask"], WIDTH - 32, 11.4, "Bold").draw(
        c, M + 16, y + 12, course.color
    )
    Paragraph(result, WIDTH - 32, 11).draw(c, M + 16, y + 13, limit=614)
    label(c, M, 656, "У доски и на бумаге", 14, "Bold", course.color)
    url = PUBLIC + course.key + ".html"
    code(c, url, R - 90, 655, 90)
    Paragraph(
        "QR-код в разборе открывает страницу учителя с решениями. Для класса выберите «Задания на экран». Отдельная ссылка «Повтор» показывает только третью задачу.",
        WIDTH - 110,
        11,
    ).draw(c, M, 670, limit=727)
    Paragraph(
        "Для раздачи распечатайте ученический PDF с одной стороны. В нём номер страницы совпадает с номером задания.",
        WIDTH - 110,
        11,
    ).draw(c, M, 733, limit=777)
    label(c, R - 45, 759, "Все разборы", 9.5, "Bold", course.color, "center")
    footer(c, course)


def contents(c, course, rows):
    c.bookmarkPage("contents")
    c.addOutlineEntry("Содержание", "contents")
    header(c, course, "Навигация по пособию")
    label(c, M, 90, "Содержание", 24, "Title", course.color)
    label(
        c,
        M,
        113,
        "Выберите тему, лист или ключ. Последний столбец открывает исходную книгу на сайте.",
        10.2,
        "Body",
        MUTED,
    )
    if course.key == "oge":
        label(
            c,
            M,
            131,
            "Листы № 1–5 выдавайте по очереди. На следующих картах уже подписаны пункты.",
            10.2,
            "Bold",
            RUST,
        )
    for x, s in [
        (M, "№"),
        (M + 33, "Тема"),
        (R - 128, "Лист"),
        (R - 70, "Ключ"),
        (R - 13, "Книга"),
    ]:
        label(
            c, x, 154, s, 9.7, "Bold", course.color, "left" if x < M + 40 else "center"
        )
    step = min(27, 566 / len(rows))
    for i, d in enumerate(rows):
        n = d["n"]
        y = 164 + step * i
        rule(c, M, y, R, y)
        if i % 2 == 0:
            block(c, M, y + 0.5, WIDTH, step - 1, NOTE)
        b = y + step * 0.5 + 3.65
        label(c, M + 3, b, n, 10, "Bold", course.color)
        label(
            c,
            M + 33,
            b,
            d["title"],
            fit(d["title"], WIDTH - 198, "Body", 11, 9.2),
            "Body",
            INK,
        )
        link(c, "answer" + str(n), M, y, WIDTH - 166, step)
        page = teacher_page(n)
        for x, num, target in [
            (R - 128, page - 1, "student" + str(n)),
            (R - 70, page, "answer" + str(n)),
            (R - 13, d["page"], SITE + course.pdf + "#page=" + str(d["page"])),
        ]:
            label(c, x, b, num, 10.3, "Bold", course.color, "center")
            link(c, target, x - 20, y, 40, step)
    rule(c, M, 164 + step * len(rows), R, 164 + step * len(rows))
    label(c, M, 761, "Как провести проверку   ·   2", 10.8, "Bold", course.color)
    link(c, "method", M, 741, 215, 28)
    label(
        c,
        R,
        761,
        "Лист наблюдений   ·   " + str(teacher_page(course.count) + 1),
        10.8,
        "Bold",
        course.color,
        "right",
    )
    link(c, "records", R - 220, 741, 220, 28)
    footer(c, course)


def records(c, course):
    c.bookmarkPage("records")
    c.addOutlineEntry("Лист наблюдений", "records")
    header(c, course, "После занятия")
    label(c, M, 91, "Лист наблюдений", 24, "Title", course.color)
    name(c, 128)
    Paragraph(
        "Одна строка на один номер. Сохраните ключевую фразу ученика, даже если ответ верен. Отдельно запишите, что ему удалось без помощи через несколько дней.",
        WIDTH,
        11.6,
    ).draw(c, M, 151, limit=210)
    cols = [M, M + 68, M + 220, M + 365, R]
    block(c, M, 220, WIDTH, 48, course.tint)
    for i, (a, b) in enumerate(
        (
            ("Дата", "и №"),
            ("Чем объяснил", "первый шаг"),
            ("Как отреагировал", "на изменение"),
            ("Повтор · дата", "и что сделал сам"),
        )
    ):
        label(c, cols[i] + 8, 240, a, 10.6, "Bold", course.color)
        label(c, cols[i] + 8, 255, b, 10.6, "Bold", course.color)
    for x in cols:
        rule(c, x, 220, x, 653)
    for y in (220, *range(268, 654, 55)):
        rule(c, M, y, R, y)
    label(c, M, 686, "Что предложить на следующем занятии", 13, "Bold", course.color)
    Paragraph(
        "Если потребовалась подсказка, дайте новую задачу на тот же выбор. Если ученик справился сам, попросите придумать условие, при котором прежний способ перестанет работать.",
        WIDTH,
        11.1,
    ).draw(c, M, 699, limit=752)
    rule(c, M, 768, R, 768)
    footer(c, course)


def build_pdf(course, rows, figures, pupils=False):
    buf = io.BytesIO()
    c = Canvas(buf, pagesize=A4, invariant=1, pageCompression=1, lang="ru-RU")
    c.setTitle(
        f"{TITLE} · {course.name} · "
        + ("Листы ученика" if pupils else "Пособие учителя")
    )
    c.setAuthor(AUTHOR)
    c.setSubject(f"{course.count} листов. Приложение к книге «{course.book}». MathExam")
    if not pupils:
        cover(c, course, figures, rows)
        method(c, course, rows)
        contents(c, course, rows)
    for d in rows:
        student(c, course, d, figures)
        if not pupils:
            assert c.getPageNumber() == teacher_page(d["n"])
            teacher(c, course, d, figures)
    if not pupils:
        records(c, course)
    c.save()
    return buf.getvalue()
