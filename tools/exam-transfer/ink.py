"""Display the explicit textbook-style quotients in the edited source.

The source uses no implicit operator precedence around a sum in a numerator
or denominator: such a term is always enclosed by its own pair of brackets.
Keep the source spelling intact for search, speech and PDF text selection.
"""

import re
from dataclasses import dataclass
from functools import lru_cache
from html import escape

from reportlab.pdfbase.pdfmetrics import stringWidth

_BRACKETS = r"\((?:[^()\n]|\([^()\n]*\))*\)"
_TERM = (
    rf"(?:(?:log[₂₃])?{_BRACKETS}[²³]?|(?:[0-9]+(?:,[0-9]+)?[°a-zπ]*|[a-zA-Zπ]+)[²³]?)"
)
_QUOTIENT = re.compile(rf"({_TERM})/({_TERM})")


def display(s):
    if re.fullmatch(_BRACKETS, s):
        return s[1:-1]
    return s


@dataclass(frozen=True)
class Quotient:
    top: str
    bottom: str

    @property
    def plain(self):
        return self.top + "/" + self.bottom

    def html(self):
        def part(s):
            rendered = escape(display(s))
            if display(s) == s:
                return rendered
            return '<span class="sr">(</span>' + rendered + '<span class="sr">)</span>'

        return (
            f'<span role="math" aria-label="{escape(self.plain)}" class="quot">'
            f'<span>{part(self.top)}</span><span class="sr">/</span>'
            f"<span>{part(self.bottom)}</span></span>"
        )

    def width(self, font, size):
        return (
            max(measure(display(v), font, size * 0.82) for v in (self.top, self.bottom))
            + size * 0.46
        )

    def draw(self, canvas, x, y, font, size):
        w = self.width(font, size)
        from lettering import linear, outline

        linear(canvas, x, y, self.plain, font, size, w)
        outline(
            canvas, x + w / 2, y + 0.47 * size, display(self.top), font, size * 0.82
        )
        outline(
            canvas, x + w / 2, y - 0.57 * size, display(self.bottom), font, size * 0.82
        )
        canvas.setLineWidth(max(0.52, size * 0.052))
        canvas.line(
            x + 0.09 * size, y + 0.25 * size, x + w - 0.09 * size, y + 0.25 * size
        )
        canvas.setFont(font, size)
        return x + w


def spans(s):
    at = 0
    for m in _QUOTIENT.finditer(s):
        if m.start() > at:
            yield s[at : m.start()]
        yield Quotient(*m.groups())
        at = m.end()
    if at < len(s):
        yield s[at:]


def glue(s):
    # Avoid wrapping inside a short radical or one pair of coordinates.
    s = re.sub(
        r"√\([^()]{1,19}\)|\(−?\d+(?:,\d+)?; −?\d+(?:,\d+)?\)",
        lambda m: m.group(0).replace(" ", "\u00a0"),
        s,
    )
    s = re.sub(
        r"(?<=\d) (?=(?:%|°|₽|руб\.|см²?|м[²³]?|км|кг|л|мин|ч|с|см/с|км/ч)(?:\W|$))",
        "\u00a0",
        s,
    )
    s = re.sub(
        r"(?<!\S)([висуокВИСУОК]|из|на|по|до|от|при|за|во|cos|sin|tg|№) ",
        r"\1" + "\u00a0",
        s,
    )
    s = re.sub(r"(?<!\S)([=<>+−·±≤≥≠∪⊥∥]) ", r"\1" + "\u00a0", s)
    return s


def html(s):
    return "".join(
        escape(glue(piece)) if isinstance(piece, str) else piece.html()
        for piece in spans(s)
    )


@lru_cache(maxsize=8192)
def measure(s, font, size):
    return stringWidth(s, font, size)


def word_stream(s):
    # Never split a fraction across lines.
    word = []
    for item in spans(s):
        if isinstance(item, Quotient):
            word.append(item)
        else:
            for j, part in enumerate(glue(item).split(" ")):
                if j and word:
                    yield word
                    word = []
                if part:
                    word.append(part)
    if word:
        yield word


@dataclass
class Line:
    pieces: list
    width: float
    depth: float
    height: float

    @property
    def plain(self):
        return "".join(p.plain if isinstance(p, Quotient) else p for p in self.pieces)

    def draw(self, c, x, y, font, size):
        c.setFont(font, size)
        for p in self.pieces:
            if isinstance(p, Quotient):
                x = p.draw(c, x, y, font, size)
            else:
                c.drawString(x, y, p)
                x += measure(p, font, size)


def layout(s, width, font, size):
    space = measure(" ", font, size)
    rows = [[]]
    used = 0
    for word in word_stream(s):
        extent = sum(
            piece.width(font, size)
            if isinstance(piece, Quotient)
            else measure(piece, font, size)
            for piece in word
        )
        if extent > width + 0.1:
            raise ValueError(f"Word too long: {word!r} in {s}")
        if rows[-1] and used + extent + space > width:
            rows.append([])
            used = 0
        if rows[-1]:
            used += space
        rows[-1].append((word, extent))
        used += extent
    # Try to keep two words on the last line.
    if (
        len(rows) > 1
        and len(rows[-1]) == 1
        and len(rows[-2]) > 2
        and rows[-2][-1][1] + space + rows[-1][0][1] <= width
    ):
        rows[-1].insert(0, rows[-2].pop())
    result = []
    for row in rows:
        parts = []
        for j, (word, extent) in enumerate(row):
            for piece in ([" "] if j else []) + word:
                if parts and isinstance(piece, str) and isinstance(parts[-1], str):
                    parts[-1] += piece
                else:
                    parts.append(piece)
        w = sum(extent for _, extent in row) + space * (len(row) - 1)
        stacked = any(isinstance(p, Quotient) for p in parts)
        result.append(
            Line(
                parts,
                w,
                size * (0.75 if stacked else 0.24),
                size * (1.2 if stacked else 0.86),
            )
        )
    return result
