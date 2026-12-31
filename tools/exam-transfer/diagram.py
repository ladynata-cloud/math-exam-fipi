"""Small geometry primitives. SVG and the printable key use the same drawing.
All values are in a 600 x 248 plane. Positive y is down. Text y is its baseline.
"""

from html import escape
from math import atan2, cos, hypot, pi, sin

from reportlab.lib.colors import HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth

INK = "#123337"
GREEN = "#006456"
RUST = "#a33c1e"
BLUE = "#34468b"
MINT = "#b6e5d9"
PEACH = "#ffd1ab"
PALE = "#eef6f3"
LIGHT = "#d1dfdc"
WHITE = "#ffffff"
W, H = 600, 248


def unit(p, q):
    x, y = q[0] - p[0], q[1] - p[1]
    length = hypot(x, y)
    return x / length, y / length


def num(x):
    return f"{x:.2f}".rstrip("0").rstrip(".")


class Drawing:
    def __init__(self, description):
        self.desc = description
        self.shapes = []
        self.markers = []

    def line(self, x1, y1, x2, y2, color=INK, width=3, dash=False):
        self.path([(x1, y1), (x2, y2)], color, width, dash=dash)

    def path(self, points, color=INK, width=3, fill=None, dash=False, close=False):
        assert len(points) > 1
        self.shapes.append(("path", list(points), color, width, fill, dash, close))

    def poly(self, points, color=INK, width=3, fill=None):
        self.path(points, color, width, fill, close=True)

    def box(self, x, y, w, h, color=INK, width=2, fill=None):
        self.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], color, width, fill)

    def circle(self, x, y, r, color=INK, width=3, fill=None):
        self.shapes.append(("circle", (x, y, r), color, width, fill, False, True))

    def dot(self, x, y, color=GREEN, r=5, opened=False):
        self.circle(x, y, r, color, 3, WHITE if opened else color)

    def arc(self, x, y, r, deg1, deg2, color=RUST, width=4):
        # Positive angles are anticlockwise in the mathematical plane.
        n = max(12, int(abs(deg2 - deg1) / 2))
        angles = [(deg1 + (deg2 - deg1) * i / n) * pi / 180 for i in range(n + 1)]
        self.path([(x + r * cos(a), y - r * sin(a)) for a in angles], color, width)

    def text(self, x, y, s, size=23, color=INK, bold=False, align="middle"):
        assert align in ("middle", "start", "end")
        self.shapes.append(("text", (x, y, str(s), size, color, bold, align)))

    def arrow(self, x1, y1, x2, y2, color=GREEN, width=3, tip=11, dash=False):
        self.line(x1, y1, x2, y2, color, width, dash)
        angle = atan2(y2 - y1, x2 - x1)

        def wing(a):
            return x2 - tip * cos(a), y2 - tip * sin(a)

        self.path([wing(angle - 0.48), (x2, y2), wing(angle + 0.48)], color, width)

    def right(self, a, vertex, b, side=11, color=INK, projection=False):
        u, v = unit(vertex, a), unit(vertex, b)
        if not projection:
            assert abs(u[0] * v[0] + u[1] * v[1]) < 0.005, (a, vertex, b)
        else:
            # For a projection 'side' can be a pair with different foreshortening.
            assert isinstance(side, tuple)
        w, h = side if isinstance(side, tuple) else (side, side)
        x, y = vertex
        p = x + w * u[0], y + w * u[1]
        q = x + h * v[0], y + h * v[1]
        self.path([p, (p[0] + q[0] - x, p[1] + q[1] - y), q], color, 2.3)
        self.markers.append((a, vertex, b, projection))

    def grid(self, x, y, columns, rows, step, color=LIGHT):
        for i in range(columns + 1):
            self.line(x + i * step, y, x + i * step, y + rows * step, color, 1.2)
        for j in range(rows + 1):
            self.line(x, y + j * step, x + columns * step, y + j * step, color, 1.2)

    def svg(self):
        out = [
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="desc">',
            f'  <desc id="desc">{escape(self.desc)}</desc>',
            '  <g stroke-linecap="round" stroke-linejoin="round">',
        ]
        for kind, data, *style in self.shapes:
            if kind == "text":
                x, y, s, size, color, bold, align = data
                out.append(
                    f'    <text x="{num(x)}" y="{num(y)}" text-anchor="{align}" font-family="DejaVu Sans, Arial, sans-serif" font-size="{size}" font-weight="{700 if bold else 400}" fill="{color}">{escape(s)}</text>'
                )
                continue
            color, width, fill, dash, close = style
            attrs = f'stroke="{color or "none"}" stroke-width="{width}" fill="{fill or "none"}"'
            if dash:
                attrs += ' stroke-dasharray="7 6"'
            if kind == "circle":
                x, y, r = data
                out.append(
                    f'    <circle cx="{num(x)}" cy="{num(y)}" r="{num(r)}" {attrs}/>'
                )
            else:
                points = " ".join(f"{num(x)},{num(y)}" for x, y in data)
                out.append(
                    f'    <{"polygon" if close else "polyline"} points="{points}" {attrs}/>'
                )
        return "\n".join(out + ["  </g>", "</svg>", ""])

    def draw_pdf(self, c, x, top, w):
        """Place at PDF coordinates (x, top), extending downwards."""
        c.saveState()
        c.translate(x, top)
        c.scale(w / W, w / W)
        c.setLineCap(1)
        c.setLineJoin(1)
        for kind, data, *style in self.shapes:
            if kind == "text":
                tx, ty, s, size, color, bold, align = data
                face = "Bold" if bold else "Body"
                length = stringWidth(s, face, size)
                left = tx - {"start": 0, "middle": 0.5, "end": 1}[align] * length
                assert -1 <= left and left + length <= W + 1, (
                    self.desc,
                    s,
                    left,
                    length,
                )
                c.setFont(face, size)
                c.setFillColor(HexColor(color))
                c.drawString(left, -ty, s)
                continue
            color, width, fill, dash, close = style
            c.setLineWidth(width)
            c.setStrokeColor(HexColor(color or WHITE))
            c.setFillColor(HexColor(fill or WHITE))
            c.setDash([7, 6] if dash else [])
            if kind == "circle":
                tx, ty, r = data
                c.circle(tx, -ty, r, stroke=int(bool(color)), fill=int(bool(fill)))
            else:
                path = c.beginPath()
                path.moveTo(data[0][0], -data[0][1])
                for px, py in data[1:]:
                    path.lineTo(px, -py)
                if close:
                    path.close()
                c.drawPath(path, stroke=int(bool(color)), fill=int(bool(fill)))
        c.restoreState()
