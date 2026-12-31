"""Free-standing Word worksheets. No solutions, macros or linked resources."""

import io
import zipfile
from datetime import datetime

import fitz
from common import AUTHOR, TITLE, row_id
from diagram import INK, H, W
from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_ROW_HEIGHT_RULE
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor
from ink import Quotient, display, glue, spans
from package import archive
from press import MUTED, RULE
from reportlab.pdfgen.canvas import Canvas

COLUMN = 176
COLOR = "#12463c"


def elem(parent, name, **attrs):
    item = OxmlElement(name)
    for key, val in attrs.items():
        item.set(qn("w:" + key), str(val))
    parent.append(item)
    return item


def rgb(col):
    return RGBColor.from_string(col.lstrip("#").upper())


def run(p, s, size, color=INK, bold=False):
    r = p.add_run(s)
    r.bold = bold
    r.font.size = Pt(size)
    r.font.color.rgb = rgb(color)
    return r


def formula(p, q):
    # Native Office Math, so a teacher can edit either line of the fraction.
    node = elem(p._p, "m:oMath")
    part = elem(node, "m:f")
    for tag, s in (("m:num", q.top), ("m:den", q.bottom)):
        v = elem(part, tag)
        r = elem(v, "m:r")
        props = elem(r, "w:rPr")
        elem(props, "w:rFonts", ascii="Cambria Math", hAnsi="Cambria Math")
        elem(props, "w:sz", val=25)
        elem(r, "m:t").text = display(s)


def condition(p, s):
    p.paragraph_format.space_before = Pt(5)
    for val in spans(s):
        if isinstance(val, Quotient):
            formula(p, val)
        else:
            run(p, glue(val), 12.5)


def border(p, color=RULE, dashed=False):
    style = elem(p._p.get_or_add_pPr(), "w:pBdr")
    elem(
        style,
        "w:bottom",
        val="dashed" if dashed else "single",
        sz=5,
        space=3,
        color=color[1:],
    )


def guide_lines(cell, n):
    for i in range(n):
        p = cell.add_paragraph()
        p.paragraph_format.line_spacing = Pt(19.6)
        border(p)
        elem(
            p._p.pPr.find(qn("w:pBdr")),
            "w:between",
            val="single",
            sz=5,
            space=3,
            color=RULE[1:],
        )
        run(p, " ", 9)


def pic(drawing):
    # Render the same vector source as in the two PDFs. No network fetch.
    buf = io.BytesIO()
    c = Canvas(buf, pagesize=(W, H), invariant=1)
    drawing.draw_pdf(c, 0, H, W)
    c.showPage()
    c.save()
    with fitz.open(stream=buf.getvalue(), filetype="pdf") as doc:
        pix = doc[0].get_pixmap(matrix=fitz.Matrix(2, 2))
        return io.BytesIO(pix.tobytes("png"))


def tabs(p):
    p.paragraph_format.tab_stops.add_tab_stop(Mm(COLUMN - 0.8), WD_TAB_ALIGNMENT.RIGHT)


def name(p):
    tabs(p)
    run(
        p,
        "Имя ___________________________________\tДата ___________________",
        10.5,
        MUTED,
    )


def page(doc, c, d, figures):
    accent = c.color
    n = d["n"]
    header = doc.add_heading(level=1)
    header.paragraph_format.page_break_before = n > 1
    tabs(header)
    run(header, c.name + "   /   № " + str(n), 17, accent, True)
    run(header, "\tПокажи ход решения словами или рисунком.", 10.5, MUTED)
    border(header, accent)
    sign = doc.add_paragraph()
    sign.paragraph_format.space_before = Pt(10)
    sign.paragraph_format.space_after = Pt(12)
    name(sign)
    t = doc.add_table(rows=3, cols=1)
    t.autofit = False
    t.columns[0].width = Mm(COLUMN)
    pad = elem(t._tbl.tblPr, "w:tblCellMar")
    for side in ("top", "left", "bottom", "right"):
        elem(pad, "w:" + side, w="0", type="dxa")
    art = figures.get(row_id(c, d) + "-q")
    fields = ["start", "change", "later"]
    titles = ["Сначала реши сам", "Меняем условие", "Самостоятельная задача"]
    for i, row in enumerate(t.rows):
        cell = row.cells[0]
        cell.width = Mm(COLUMN)
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
        row.height = Mm([81, 73, 63][i])
        row.height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST
        p = cell.paragraphs[0]
        if i == 2:
            border(p, MUTED, True)
            run(p, "Отрезать и выдать отдельно через 3–5 дней", 9.5, MUTED)
            sign = cell.add_paragraph()
            sign.paragraph_format.space_before = Pt(10)
            sign.paragraph_format.space_after = Pt(9)
            name(sign)
            p = cell.add_paragraph()
            tabs(p)
        run(p, "0" + str(i + 1) + "    ", 12.5, accent, True)
        run(p, titles[i], 13, INK, True)
        if i == 2:
            run(p, "\t" + c.name + "   /   № " + str(n), 10.5, accent, True)
        condition(cell.add_paragraph(), d[fields[i]])
        if i == 0 and art:
            p = cell.add_paragraph()
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.line_spacing = 1
            image = p.add_run().add_picture(pic(art), width=Mm(85))
            image._inline.docPr.set("descr", art.desc)
            guide_lines(cell, 1)
        else:
            count = [6, 5, 4][i]
            if i < 2 and any(isinstance(v, Quotient) for v in spans(d[fields[i]])):
                count -= 1
            guide_lines(cell, count)
    after = doc.add_paragraph()
    after.paragraph_format.line_spacing = Pt(2)
    run(after, " ", 1)


def build_docx(c, rows, figures):
    doc = Document()
    info = doc.core_properties
    info.title = TITLE + " · " + c.name
    info.subject = "Рабочие листы ученика"
    info.author = AUTHOR
    info.comments = ""
    info.language = "ru-RU"
    info.created = info.modified = datetime(2026, 12, 31)
    info.last_modified_by = AUTHOR
    sec = doc.sections[0]
    sec.page_height = Mm(297)
    sec.page_width = Mm(210)
    sec.left_margin = sec.right_margin = Mm(17)
    sec.top_margin = Mm(14)
    sec.bottom_margin = Mm(17)
    sec.footer_distance = Mm(9)
    for style in ("Normal", "Heading 1"):
        st = doc.styles[style]
        st.font.name = "Arial"
        st.font.size = Pt(12.5)
        st.font.color.rgb = rgb(INK)
        props = st._element.get_or_add_rPr()
        elem(props, "w:lang", val="ru-RU")
        f = st.paragraph_format
        f.line_spacing = 1.12
        f.space_before = f.space_after = Pt(0)
        f.widow_control = False
        f.keep_with_next = False
    foot = sec.footer.paragraphs[0]
    foot.style = "Normal"
    tabs(foot)
    run(foot, AUTHOR + "   /   " + TITLE + "\tMathExam", 9.5, MUTED)
    for row in rows:
        page(doc, c, row, figures)
    content = io.BytesIO()
    doc.save(content)
    with zipfile.ZipFile(content) as z:
        return archive({name: z.read(name) for name in z.namelist()})
