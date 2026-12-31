"""Build two A4 booklets with Python 3, ReportLab and the DejaVu font family."""
import json
import re
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


HERE = Path(__file__).resolve().parent
DEST = HERE.parents[1] / "books" / "ponimanie"
FONTS = Path("/usr/share/fonts/truetype/dejavu")
for name, file in (("Body", "Sans"), ("Bold", "Sans-Bold"),
                   ("Head", "Serif-Bold"), ("Serif", "Serif")):
    pdfmetrics.registerFont(TTFont(name, str(FONTS / f"DejaVu{file}.ttf")))

W, H = A4
M = 43
R = W - M
WIDTH = R - M
INK = "#163837"
TEAL = "#075752"
MUTED = "#41645F"
RUST = "#A44526"
PALE = "#E6F2EF"
CREAM = "#FBF0E9"
RULE = "#A4BEB9"
AUTHOR = "Наталья Алябьева"
TITLE = "Проверка на понимание"
SITE = "https://mathexam.space/books/ponimanie/"
measure = pdfmetrics.stringWidth


def text(x, y, value, size=11, font="Body", color=INK, align="left"):
    value = str(value)
    width = measure(value, font, size)
    start = x - width * {"left": 0, "right": 1, "center": 0.5}[align]
    if start < 20 or start + width > W - 20 or y > H - 15:
        raise ValueError(f"Text outside page: {value!r}")
    c.setFillColor(HexColor(color))
    c.setFont(font, size)
    c.drawString(start, H - y, value)


def fit(value, cap, maximum, font="Head", minimum=18):
    size = min(maximum, cap / measure(value, font, 1))
    if size < minimum:
        raise ValueError(f"Title too long: {value}")
    return size


def line(x, y, x2, y2, color=RULE, stroke=.65):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(stroke)
    c.line(x, H - y, x2, H - y2)


def block(x, y, width, height, color=PALE):
    c.setFillColor(HexColor(color))
    c.rect(x, H - y - height, width, height, stroke=0, fill=1)


def lines(value, width, size, font="Body"):
    # Keep the short equations, intervals, percentages and units on one line.
    value = re.sub(r" (?=[+−/=·<>≤≥] |%|[лм]\b)|(?<=[+−/=·<>≤≥;]) ", "\u00a0", value)
    value = re.sub(r"(?<!\S)(sin|cos|[ИиАаВвСсУуОоКкЯя]|из|от|со|по|на|за|до|не|во|для|при) ",
                   r"\1" + "\u00a0", value)
    words = value.split(" ")
    result = []
    current = ""
    for word in words:
        candidate = (current + " " + word).strip()
        if measure(candidate, font, size) > width:
            result.append(current)
            current = word
        else:
            current = candidate
    result.append(current)
    if any(measure(s, font, size) > width for s in result):
        raise ValueError("Unbreakable phrase in " + value)
    # Guard against orphan words on the last line.
    for index in reversed(range(1, len(result))):
        while measure(result[index], font, size) < width * .35:
            left, _, last = result[index-1].rpartition(" ")
            right = last + " " + result[index]
            if (not left or measure(right, font, size) > width or
                    measure(left, font, size) < width * .45):
                break
            result[index-1:index+1] = left, right
    return result


def paragraph(x, first_y, value, width, size=11.3, leading=16,
              font="Body", color=INK, bottom=None):
    rows = lines(value, width, size, font)
    end = first_y + leading * (len(rows) - 1)
    if bottom is not None and end > bottom:
        raise ValueError(f"Page {c.getPageNumber()}: {end} > {bottom} for {value}")
    for i, row in enumerate(rows):
        text(x, first_y + i * leading, row, size, font, color)
    return end


def link(key, x, y, right, bottom):
    rect = (x, H - bottom, right, H - y)
    if key.startswith("https://"):
        c.linkURL(key, rect, relative=0, thickness=0)
    else:
        c.linkRect("", key, rect, relative=0, thickness=0)


def header(section, key=None, bookmark=None):
    if key:
        c.bookmarkPage(key)
        c.addOutlineEntry(bookmark, key)
    text(M, 40, "MathExam", 14, "Bold", TEAL)
    text(R, 39, section.upper(), 9.4, "Bold", MUTED, "right")
    line(M, 53, R, 53, TEAL, 1.05)


def footer():
    n = c.getPageNumber()
    line(M, 784, R, 784)
    text(M, 804, AUTHOR + "   ·   " + TITLE, 9.1, "Body", MUTED)
    if n > 1:
        text(R-43, 804, "К оглавлению", 9, "Bold", TEAL, "right")
        link("cover", R-136, 788, R-35, 814)
    text(R, 804, f"{n:02}", 10, "Bold", RUST, "right")
    c.showPage()


def cover(topics):
    header("Математика    /    5–11 классы", "cover", TITLE)
    # The same length is split differently, echoing the lesson on fractions.
    for i, (parts, count) in enumerate(((2, 1), (4, 2), (8, 4))):
        for k in range(parts):
            block(R-144+k*144/parts, 96+i*26, 144/parts-2, 20,
                  (TEAL if i != 1 else RUST) if k < count else PALE)
    text(M, 126, "Проверка", 42, "Head", TEAL)
    text(M, 177, "на понимание", 38, "Head", TEAL)
    text(M, 219, AUTHOR, 15, "Bold", RUST)
    text(M, 260, "Как проверить, умеет ли ученик объяснить свой выбор", 15.6, "Serif")
    text(M, 283, "и применить знакомый способ в новой задаче", 15.6, "Serif")
    text(M, 326, "ПОСОБИЕ ДЛЯ УЧИТЕЛЯ", 9.5, "Bold", MUTED)
    line(M, 353, R, 353, TEAL, 1.1)
    text(M, 380, "Содержание", 18, "Head", TEAL)
    text(R, 379, "СТРАНИЦА", 8.8, "Bold", MUTED, "right")
    rows = [("Методика", "Как провести проверку", "method")]
    rows += [(f"{t['grade']} класс", t["title"], f"g{t['grade']}") for t in topics]
    rows.append(("Для записи", "Лист наблюдений и обратная связь", "record"))
    for i, (group, title, anchor) in enumerate(rows):
        y = 414 + 40*i
        text(M, y, group, 10.2, "Bold", RUST if i in (0, 8) else MUTED)
        text(M+100, y, title, 12.25, "Body", TEAL)
        text(R, y, str(i+2), 12, "Bold", TEAL, "right")
        line(M, y+12, R, y+12)
        link(anchor, M, y-22, R, y+12)
    footer()


def method():
    header("Методика    /    5–11 классы", "method", "Как провести проверку")
    text(M, 99, "Как провести проверку", 26, "Head", TEAL)
    paragraph(M, 129, "Верный ответ можно получить и по образцу. О понимании говорит то, что "
              "ученик объясняет, как изменение условия влияет на решение, а через несколько "
              "дней сам выбирает и обосновывает способ в другой задаче.",
              WIDTH, 12, 17, bottom=169)
    block(M, 183, WIDTH, 60)
    paragraph(M+14, 208, "До урока отрежьте нижнюю часть листа по пунктиру. "
              "Отложите её на 3–5 дней. Закройте вторую задачу листом бумаги.", WIDTH-28, 10.7, 14, bottom=239)
    steps = [
        ("Попросите показать ход мысли",
         "Дайте время на самостоятельную попытку. Вопрос «Как ты это понял?» "
         "поможет начать разговор. Запишите первую фразу ученика до того, как "
         "он услышит вашу подсказку."),
        ("Измените условие",
         "Откройте вторую задачу. Спросите, что изменилось и можно ли "
         "рассуждать как в первый раз. Если трудно, задайте один вопрос. "
         "Отметьте, что изменилось. Схему с ответом оставьте для сверки."),
        ("Вернитесь к теме через несколько дней",
         "Дайте отрезанную задачу. Если её уже видели, отметьте это как повторение. "
         "Примите любой обоснованный способ. Уточните, что ученик смог "
         "объяснить до вашей помощи.")
    ]
    for i, (title, copy) in enumerate(steps):
        y = 279+i*88
        text(M, y, f"0{i+1}", 16, "Bold", RUST)
        text(M+39, y, title, 13.5, "Bold", TEAL)
        paragraph(M+39, y+21, copy, WIDTH-39, 11.1, 15, bottom=y+53)
    line(M, 526, R, 526)
    text(M, 555, "Пример разговора", 17.5, "Head", TEAL)
    paragraph(M, 579, "В классе 24 ученика. За каждый стол садятся двое. Сколько столов понадобится?", WIDTH, 11.25, 16)
    for i, (who, phrase) in enumerate([
        ("Ученик", "Двенадцать. Я разделил на два."),
        ("Учитель", "А если придёт ещё один ученик, хватит двенадцати столов?"),
        ("Ученик", "Нет. Все места заняты. Для одного нужен ещё стол, всего 13.")
    ]):
        y = 618+i*24
        text(M, y, who, 10.2, "Bold", RUST)
        text(M+78, y, phrase, 11.1)
    block(M, 687, WIDTH, 78, CREAM)
    paragraph(M+14, 710, "Теперь видно, что ученик связал остаток со свободными местами. "
              "Если он только назвал 13, попросите показать, где сидит двадцать пятый. "
              "Рисунок тоже подходит для объяснения.", WIDTH-28, 11.2, 16, bottom=751)
    footer()


def visual(grade):
    """A small teaching cue accompanying the observation criterion."""
    x, y = R - 89, 144
    if grade == 6:
        for j, (parts, covered) in enumerate(((7, 2), (14, 4))):
            for k in range(parts):
                block(x-56+k*112/parts, y-13+j*16, 112/parts-1, 12,
                      TEAL if k < covered else "#C1DBD6")
        label = "2/7 = 4/14"
    elif grade == 10:
        for j, count in enumerate((4, 3)):
            for i in range(count):
                px = x+14*i-21-(42 if j == 0 else -42)
                c.setStrokeColor(HexColor(TEAL))
                c.setFillColor(HexColor("#FFFFFF" if i < count-2 else TEAL))
                c.setLineWidth(1)
                c.circle(px, H-y, 5.25, stroke=1, fill=1)
        text(x-3, y+4, "→", 15, "Bold", RUST, "center")
        label = "Первый белый отложили"
    elif grade == 11:
        line(x-60, y, x+60, y, INK, 1)
        for pos, expr in ((-52, "π/3"), (17, "5π/3"), (52, "7π/3")):
            c.setFillColor(HexColor(TEAL if pos == 17 else RUST))
            c.circle(x+pos, H-y, 3.5, stroke=0, fill=1)
            text(x+pos, y-10, expr, 9.4, "Bold", INK, "center")
        label = "Три разных числа"
    else:
        formula, label = {
            5: ("26 = 6 · 4 + 2", "Двое без места"),
            7: ("−(x + 3) = −x − 3", "Вычитаем оба слагаемых"),
            8: ("√(a²) = |a|", "Расстояние до нуля"),
            9: ("200 → 160 → 192", "20 % от разных объёмов"),
        }[grade]
        text(x, y+7, formula, fit(formula, 148, 17, "Bold", 12), "Bold", TEAL, "center")
    text(x, y+33, label, 9, "Body", INK, "center")


def teaching(t):
    grade = t["grade"]
    anchor = f"g{grade}"
    header(f"{grade} класс    /    Разбор для учителя", anchor, f"{grade} класс. {t['title']}")
    text(M, 94, t["title"], fit(t["title"], WIDTH, 25), "Head", TEAL)
    block(M, 112, WIDTH, 81)
    text(M+14, 131, "ЧТО НАБЛЮДАТЬ", 9, "Bold", TEAL)
    paragraph(M+14, 149, t["focus"], WIDTH-207, 10.65, 14, bottom=183)
    line(R-177, 125, R-177, 180, RULE)
    visual(grade)
    plan = [
        ("Первая задача", "start", "first"),
        ("Меняем условие", "change", "second"),
        ("Через несколько дней", "later", "third"),
    ]
    gutter = 40
    # Fit both statements and explanations to one page without splitting a task.
    for size in (11.7, 11.5, 11.2, 11, 10.8, 10.5, 10.2):
        h = size*1.325
        heights = []
        for _, question, solution in plan:
            rows = (len(lines(t[question], WIDTH-gutter, size)) +
                    len(lines(t[solution], WIDTH-gutter-12, size-.3)))
            heights.append(h*rows+33)
        if sum(heights) <= 442:
            break
    else:
        raise ValueError(f"Too much content in grade {grade}")
    gap = (442-sum(heights))/3
    top = 216
    for i, (label, question, solution) in enumerate(plan):
        text(M, top+10, f"0{i+1}", 15, "Bold", RUST)
        text(M+gutter, top+10, label, 12.5, "Bold", TEAL)
        last = paragraph(M+gutter, top+30, t[question], WIDTH-gutter, size, h)
        begin = last+h+5
        last = paragraph(M+gutter+12, begin, t[solution], WIDTH-gutter-12,
                         size-.3, h, color=MUTED, bottom=659)
        line(M+gutter+1, begin-9, M+gutter+1, last+2, TEAL, 1.7)
        top += heights[i]+gap
        if i < 2:
            line(M, (top+last)/2-4, R, (top+last)/2-4)
    block(M, 668, WIDTH, 82, CREAM)
    text(M+14, 687, "ЕСЛИ УЧЕНИК ЗАТРУДНЯЕТСЯ", 9.2, "Bold", RUST)
    paragraph(M+14, 706, t["error"], WIDTH-28, 10.75, 14.5, bottom=741)
    text(M, 772, "Материал в интернете", 9.3, "Bold", TEAL)
    url = SITE + "#" + anchor
    text(R, 772, url[8:] + "  ↗", 10, "Body", TEAL, "right")
    link(url, M, 752, R, 781)
    footer()


def record():
    header("Рабочая страница    /    Для учителя", "record", "Лист наблюдений")
    text(M, 98, "Лист наблюдений", 26, "Head", TEAL)
    paragraph(M, 128, "Сохраните короткую цитату или рисунок ученика. Через несколько дней "
              "сравните, что он объяснил сам, а для чего понадобился вопрос.", WIDTH, 11.8, 17)
    for x, width, label in ((M, 250, "Тема"), (M+268, 92, "Класс"), (M+378, 131, "Дата")):
        text(x, 184, label, 10.5, "Bold", MUTED)
        line(x+43, 185, x+width, 185)
    block(M, 206, WIDTH, 44, TEAL)
    columns = [M, M+83, M+235, M+352, R]
    for i, (a, b) in enumerate([("Ученик", "или код"), ("Первый довод", "до подсказки"), ("Вопрос", "и поправка"), ("Что объяснил сам", "через 3–5 дней")]):
        for row, label in enumerate((a, b)):
            text(columns[i]+8, 224+row*14, label, 9.65, "Bold", "#FFFFFF")
    for x in columns:
        line(x, 250, x, 250+6*50)
    for row in range(7):
        line(M, 250+row*50, R, 250+row*50)
    text(M, 585, "Что сказать ученику", 17, "Head", TEAL)
    paragraph(M, 610, "Отметьте удачный шаг и задайте один вопрос. "
              "«Ты верно нашёл, сколько воды осталось в баке. "
              "Какой объём ты теперь примешь за 100 %?»", WIDTH, 11, 16, bottom=652)
    for y, label in ((685, "Получилось"), (722, "Следующий шаг"), (759, "Дата повторения")):
        text(M, y, label, 10.25, "Bold", RUST)
        line(M+124, y+1, R, y+1)
    footer()


def name_line(y):
    text(M, y, "Имя", 10.5, "Body", MUTED)
    line(M+33, y+1, R-172, y+1)
    text(R-146, y, "Дата", 10.5, "Body", MUTED)
    line(R-110, y+1, R, y+1)


def worksheet(t):
    grade = t["grade"]
    c.bookmarkPage(f"p{grade}")
    c.addOutlineEntry(f"{grade} класс", f"p{grade}")
    header(f"{grade} класс    /    Лист ученика")
    text(M+106, 39, AUTHOR, 10, "Body", MUTED)
    text(M, 90, TITLE, 23, "Head", TEAL)
    name_line(122)
    text(M, 147, "Покажи ход решения. Можно написать объяснение или сделать рисунок.", 10.6)
    for y, limit, label, number, key in (
        (178, 329, "Первая задача", "01", "start"),
        (357, 527, "Меняем условие", "02", "change"),
        (625, 788, "Через несколько дней", "03", "later"),
    ):
        text(M, y, number, 13.3, "Bold", RUST)
        text(M+32, y, label, 13.3, "Bold", TEAL)
        last = paragraph(M, y+23, t[key], WIDTH, 12, 17, bottom=y+80)
        n = int((limit-last)/23)
        if n < 3:
            raise ValueError(f"Insufficient writing space in grade {grade}")
        for i in range(n):
            ypos = limit - i*23
            line(M, ypos, R, ypos, "#A7BDB8", .55)
    # Small shears are vector shapes, so no symbol font is required.
    c.setDash([4, 3])
    line(M+20, 552, R, 552, MUTED, .8)
    c.setDash([])
    for direction in (-1, 1):
        c.circle(M+3, H-552+direction*3.8, 2.5, stroke=1, fill=0)
        line(M+5, 552-direction*2, M+16, 552+direction*3, MUTED, .95)
    block(M+137, 543, 235, 18, "#FFFFFF")
    text(W/2, 555, "Отрезать и выдать отдельно через 3–5 дней", 9.1, "Body", MUTED, "center")
    name_line(590)
    text(M+230, 625, "Покажи ход решения.", 10.5, "Body", MUTED)
    text(R, 625, f"{grade} класс", 11, "Bold", MUTED, "right")
    text(M, 811, f"MathExam    /    {AUTHOR}    /    {TITLE}", 9, "Body", MUTED)
    text(R, 811, f"{grade} класс", 9.3, "Bold", TEAL, "right")
    c.showPage()


def document(name, subtitle):
    canvas = Canvas(str(DEST / name) if isinstance(name, str) else name, pagesize=A4, invariant=1,
                    pageCompression=1, lang="ru-RU")
    canvas.setTitle(f"{TITLE}. {subtitle} · MathExam")
    canvas.setAuthor(AUTHOR)
    canvas.setSubject("Математика, 5–11 классы")
    canvas.setCreator("MathExam")
    return canvas


def separate_cards(topics):
    """One independent attachment per step, with no access to later questions."""
    global c
    with ZipFile(DEST / "cards.zip", "w") as archive:
        for t in topics:
            grade = t["grade"]
            for number, key in enumerate(("start", "change", "later"), 1):
                buf = BytesIO()
                c = document(buf, f"{grade} класс · Задание {number}")
                header(f"{grade} класс    /    Задание {number}")
                text(M, 98, "Покажи ход решения", 24, "Head", TEAL)
                name_line(137)
                if key == "change":
                    text(M, 181, "Первое условие", 11, "Bold", RUST)
                    paragraph(M, 207, t["start"], WIDTH, 12, 18, color=MUTED, bottom=291)
                    line(M, 307, R, 307)
                    text(M, 342, "Что изменилось?", 12, "Bold", TEAL)
                last = paragraph(M, 376 if key == "change" else 202, t[key],
                                 WIDTH, 14, 21, bottom=503)
                for y in range(754, int(last)+18, -26):
                    line(M, y, R, y, RULE, .55)
                text(M, 808, AUTHOR + "   ·   " + TITLE, 9, "Body", MUTED)
                c.showPage()
                c.save()
                info = ZipInfo(f"MathExam-{grade:02}-{number}.pdf")
                archive.writestr(info, buf.getvalue(), compress_type=ZIP_DEFLATED)


def main():
    global c
    topics = json.loads((HERE / "topics.json").read_text(encoding="utf-8"))
    if [t["grade"] for t in topics] != list(range(5, 12)):
        raise ValueError("Expected one topic per grade, from 5 through 11")
    DEST.mkdir(parents=True, exist_ok=True)
    c = document("teacher.pdf", "Пособие для учителя")
    cover(topics)
    method()
    for t in topics:
        teaching(t)
    record()
    c.save()
    c = document("pupils.pdf", "Листы ученика")
    for t in topics:
        worksheet(t)
    c.save()
    separate_cards(topics)


if __name__ == "__main__":
    main()
