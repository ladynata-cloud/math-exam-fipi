"""Vector numerator and denominator with a linear copyable text layer.

Readers differ on ActualText around several text runs at different y positions.
Keep one extractable spelling of each quotient, on the surrounding baseline.
"""

from functools import lru_cache

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from reportlab.pdfbase.pdfmetrics import getFont, stringWidth


class Pen(BasePen):
    def __init__(self, glyphs, path):
        super().__init__(glyphs)
        self.path = path

    def _moveTo(self, p):
        self.path.moveTo(*p)

    def _lineTo(self, p):
        self.path.lineTo(*p)

    def _curveToOne(self, p, q, r):
        self.path.curveTo(*p, *q, *r)

    def _closePath(self):
        self.path.close()


@lru_cache(maxsize=8)
def glyph_data(name):
    tt = TTFont(getFont(name).face.filename)
    return tt.getGlyphSet(), tt.getBestCmap(), tt["head"].unitsPerEm


def outline(c, x, y, s, font, size):
    glyphs, cmap, units = glyph_data(font)
    c.saveState()
    c.translate(x - stringWidth(s, font, size) / 2, y)
    c.scale(size / units, size / units)
    for ch in s:
        glyph = glyphs[cmap[ord(ch)]]
        if not ch.isspace():
            path = c.beginPath()
            glyph.draw(Pen(glyphs, path))
            c.drawPath(path, stroke=0, fill=1, fillMode=1)
        c.translate(glyph.width, 0)
    c.restoreState()


def linear(c, x, y, s, font, size, width):
    c.saveState()
    text = c.beginText(x, y)
    text.setTextRenderMode(3)
    text.setFont(font, size)
    text.setHorizScale(100 * width / stringWidth(s, font, size))
    text.textOut(s)
    c.drawText(text)
    c.restoreState()
