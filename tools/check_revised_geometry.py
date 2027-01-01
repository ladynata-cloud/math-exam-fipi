"""Independent arithmetic and coordinate checks for the printed geometry bank.

Use the public question and answer strings, not the generator parameters,
stored symbolic checks or solution text. A numerical check of a consequence
does not validate a pupil's argument for a proof or construction.
"""
import json
import re
from pathlib import Path

from sympy import Integer, Matrix, acos, cos, pi, simplify, sin, sqrt


BANK = Path(__file__).resolve().parents[1] / "pedagogam/raboty/bank.json"


def data(text):
    # Do not read subscripts on vertex labels or superscripts in units.
    return [Integer(x) for x in re.findall(r"-?[0-9]+", text.replace("−", "-"))]


def value(text):
    """Read one exact school number, without executing text from a worksheet."""
    text = re.sub(r"√([0-9]+)", r"√(\1)", text)
    m = re.fullmatch(r"(-?[0-9]+)?(π)?(?:·?√\(([0-9]+)\))?(?:/([0-9]+))?", text.replace("−", "-"))
    assert m and any(m.groups()[:3]), text
    factor, circular, root, divisor = m.groups()
    return Integer(factor or 1) * (pi if circular else 1) * sqrt(Integer(root or 1)) / Integer(divisor or 1)


def coordinates(*values):
    return "(" + "; ".join(str(i).replace("-", "−") for i in values) + ")."


def opposite(a, b, angle):
    return sqrt(a*a + b*b - 2*a*b*cos(angle*pi/180))


def vector_angle(*values):
    a, b = Matrix(values[:3]), Matrix(values[3:])
    return 180*acos(a.dot(b)/(a.norm()*b.norm()))/pi


def cube_edges(question, answer):
    """Check all parallel edges of the cube even if its labels are rotated."""
    cube = cube_vertices()
    u, v = re.search(r"([ABCD])([ABCD])\.$", question).groups()
    edges = {frozenset((p, q)) for p in cube for q in cube
             if cube[p] - cube[q] == cube[u] - cube[v]}
    edges.remove(frozenset((u, v)))
    given = re.findall(r"([ABCD]₁?)([ABCD]₁?)", answer)
    assert len(given) == 3 and {frozenset(e) for e in given} == edges, (question, answer)


def cube_vertices():
    return {name + suffix: Matrix((x, y, z))
            for name, x, y in (("A", 0, 0), ("B", 1, 0), ("C", 1, 1), ("D", 0, 1))
            for z, suffix in enumerate(("", "₁"))}


# Each entry names the work, the 1-based task number and the displayed
# answer unit. "text" denotes an independently derived verbal/tuple answer.
CHECKS = {
    "otrezki": [
        ("sr", 2, " см", lambda a, b: 2*(a+b)),
        ("kr", 1, " см", lambda a, b, c: a+b-c),
        ("kr", 2, " см", lambda a, b: abs(a/2-b)),
        ("kr", 4, "text", lambda a, b: f"{abs(a-b)} см или {a+b} см."),
    ],
    "ugly": [
        ("sr", 4, "°", lambda a: abs(a/2-a/3)),
        ("kr", 3, "°", lambda a: min(360-a, a-180)),
        ("kr", 4, "°", lambda a: 2*a-180),
    ],
    "ugly-treugolnika": [
        ("sr", 2, "°", lambda a: a-90),
        ("sr", 4, "°", lambda a, b: (a+b)/2),
        ("kr", 1, "°", lambda a, b: a+b-180),
        ("kr", 3, "°", lambda d: 45+d/2),
        ("kr", 4, "°", lambda a, b: a/2+b),
    ],
    "ravenstvo-treugolnikov": [
        ("sr", 3, " см", lambda a, d, c: 2*a+d+c),
        ("kr", 1, " см", lambda d, total: (d+total)/2),
        ("kr", 3, " см", lambda p, a, b: p-a-b),
    ],
    "parallelnye-pryamye": [
        ("sr", 3, "°", lambda d: 90+d/2),
        ("sr", 4, "text", lambda a, b: "Да." if a+b == 180 else "Нет."),
        ("kr", 3, "°", lambda a: 720-2*a),
        ("kr", 4, "text", lambda a, b: "Да." if a+b == 90 else "Нет."),
    ],
    "simmetriya-postroeniya": [
        ("sr", 1, "text", lambda x, y: coordinates(x, -y)),
        ("sr", 2, "text", lambda x, y, axis: coordinates(2*axis-x, y)),
        ("kr", 1, "text", lambda x, y: coordinates(-x, -y)),
        ("kr", 4, "text", lambda angle: f"Четыре угла по {angle/4}°."),
    ],
    "chetyrehugolniki": [
        ("sr", 3, " см", lambda ac, bd, ab: (ac+bd)/2+ab),
        ("sr", 4, " см", lambda m, a: 2*m-a),
        ("kr", 1, " см", lambda p, t: t-p/2),
        ("kr", 4, " см", lambda a, b: 4*a+2*b),
    ],
    "ploshchadi": [
        ("sr", 3, " см", lambda area, h: 2*area/h),
        ("kr", 1, " см²", lambda p, d: (p/4-d/2)*(p/4+d/2)),
        ("kr", 3, " см²", lambda a, removed: a*a/2-removed),
        ("kr", 5, "text", lambda a, b: f"{a/b}."),
    ],
    "pifagor": [
        ("sr", 1, " м", lambda a, b: sqrt(a*a+b*b)),
        ("sr", 4, " см", lambda a: sqrt(2)*a),
        ("kr", 1, " дм", lambda a, b: sqrt(a*a+b*b)),
        ("kr", 4, " см", lambda a, b, c: a+b+c+sqrt(c*c-(b-a)**2)),
    ],
    "podobie": [
        ("sr", 1, " см", lambda a, b, c: b*c/a),
        ("sr", 3, " см", lambda s, t, p: p*sqrt(t/s)),
        ("kr", 2, " см²", lambda area, k: k*k*area),
        ("kr", 5, " см.", lambda a, b, c: c*a/(a+b)),
    ],
    "vpisannye-ugly": [
        ("sr", 1, "°", lambda a: 90-a/2),
        ("sr", 4, "°", lambda a: 90-a),
        ("kr", 2, "°", lambda a: 180-a/2),
        ("kr", 5, "°.", lambda a: a),
    ],
    "kasatelnaya": [
        ("sr", 3, "°", lambda a: 90-a),
        ("sr", 4, " см", lambda p, b: (p-b)/2),
        ("kr", 3, " см", lambda r, d: sqrt(d*d-r*r)),
        ("kr", 4, "°", lambda a: 90-a/2),
    ],
    "koordinaty": [
        ("sr", 3, "", lambda a,b,c,d: sqrt((a-c)**2+(b-d)**2)),
        ("kr", 1, "", lambda a,b,c,d: sqrt((a-c)**2+(b-d)**2)/2),
        ("kr", 2, "text", lambda a,b,c,d: coordinates((a+c)/2,(b+d)/2)),
    ],
    "vektory": [
        ("sr", 4, "", lambda x,y: sqrt(x*x+y*y)),
        ("kr", 1, "text", lambda a,b,c,d: coordinates(a-c,b-d)),
        ("kr", 4, "", lambda k,a,b,c,d: sqrt((k*a-c)**2+(k*b-d)**2)),
    ],
    "trigonometria": [
        ("sr", 3, "", lambda a,c: sqrt(c*c-a*a)/a),
        ("kr", 2, " см²", lambda c,a,b: c*c*a*sqrt(b*b-a*a)/(2*b*b)),
        ("kr", 3, " дм", lambda shadow,a,b: shadow*a/b),
        ("kr", 5, "text", lambda a,b,c,d: "Да." if (a/b)**2+(c/d)**2 == 1 else "Нет."),
    ],
    "krug": [
        ("sr", 4, " см²", lambda d,a: pi*(d/2)**2*a/360),
        ("kr", 3, " см²", lambda a,b: pi*abs(a*a-b*b)),
        ("kr", 4, " см²", lambda angle,arc: pi*arc**2*90/angle),
    ],
    "prostranstvo-parallelnost": [
        ("sr", 1, "cube", cube_edges),
        ("kr", 3, " см", lambda b: b/2),
    ],
    "prostranstvo-perpendikulyarnost": [
        ("sr", 3, " см", lambda a,b: sqrt(a*a+b*b)),
        ("kr", 1, " см", lambda a: a/2),
        ("kr", 4, " см", lambda a,b,p: sqrt(b*b-a*a+p*p)),
    ],
    "prizma": [
        ("sr", 1, " см", lambda h,area: area/h),
        ("sr", 2, " см²", lambda area,h: 4*h*sqrt(area)),
        ("kr", 4, " см²", lambda a,b,h: a*b+h*(a+b+sqrt(a*a+b*b))),
        ("kr", 5, "text", lambda a,h: f"Прямоугольник площадью {a*h} см²."),
    ],
    "piramida": [
        ("sr", 1, " см", lambda area,a: 2*area/a),
        ("sr", 2, " см²", lambda p,h: p*h/2),
        ("kr", 2, " см²", lambda a,e: a*a+a*sqrt(4*e*e-a*a)),
        ("kr", 4, " см²", lambda l,h: 4*(l*l-h*h)),
    ],
    "cilindr": [
        ("sr", 1, " см²", lambda d,h: pi*d*h),
        ("sr", 2, " см²", lambda c: pi*c*c/4),
        ("kr", 2, " см²", lambda area: 3*pi*area/2),
        ("kr", 4, " см²", lambda r,d: 2*pi*r*sqrt(d*d-4*r*r)),
    ],
    "konus": [
        ("sr", 2, " см²", lambda d: pi*d*d/4),
        ("kr", 4, " см²", lambda area,h: pi*area/h*sqrt(h*h+(area/h)**2)),
        ("kr", 5, ".", lambda factor: 1/(factor+1)),
    ],
    "sfera": [
        ("sr", 3, " см²", lambda d: pi*d*d/4),
        ("kr", 3, " см²", lambda area,d: 4*pi*(area+d*d)),
        ("kr", 4, " см²", lambda d,a: pi*(d*d-a*a)),
    ],
    "obemy-prizma-cilindr": [
        ("sr", 2, " см³", lambda area: area*sqrt(area)),
        ("kr", 3, " см³", lambda c: pi*c**3/2),
        ("kr", 5, "text", lambda a: f"({a**3} − {a**3/4}π) см³."),
    ],
    "obemy-piramida-konus-shar": [
        ("sr", 3, " см³", lambda area: 4*pi*area*sqrt(area)/3),
        ("kr", 2, " см³", lambda l,d: pi*d*d*sqrt(4*l*l-d*d)/24),
        ("kr", 5, " см³.", lambda r: 2*pi*r**3/3),
    ],
    "mediany-bissektrisy-vysoty": [
        ("sr", 3, "°", lambda a,b: abs(a-b)/2),
        ("kr", 3, "°", lambda a: 90+a),
        ("kr", 4, " см", lambda triangle,whole: triangle-whole/2),
        ("kr", 5, "°.", lambda a: 2*a),
    ],
    "ravnobedrennyy-treugolnik": [
        ("sr", 1, " см", lambda b,d: b*3+2*d),
        ("kr", 1, " см", lambda a,b: 2*(a+b)),
        ("kr", 2, " см", lambda p: p/5),
        ("kr", 4, " см", lambda h,p: 2*(p-h)),
    ],
    "neravenstvo-treugolnika": [
        ("sr", 1, "text", lambda *s: "Да." if 2*max(s)<sum(s) else "Нет."),
        ("kr", 3, " см", lambda a,b: 2*max(a,b)+1),
        ("kr", 4, "", lambda a,b: 2*min(a,b)-1),
    ],
    "pryamougolnye-treugolniki": [
        ("sr", 2, " см", lambda angle,b: b/cos(angle*pi/180)),
        ("kr", 1, " см", lambda angle,d: d/(1-sin(angle*pi/180))),
        ("kr", 2, " см", lambda angle,total: total/(1+cos(angle*pi/180))),
        ("kr", 4, " см.", lambda length: length/2),
    ],
    "mnogougolniki": [
        ("sr", 2, "", lambda d: d+3),
        ("kr", 1, "", lambda angle: angle/180+2),
        ("kr", 5, "", lambda angle: 360/(180-angle)),
    ],
    "teoremy-sinusov-kosinusov": [
        ("sr", 1, " см", lambda a,angle: a/(2*sin(angle*pi/180))),
        ("sr", 3, " см", opposite),
        ("kr", 4, " см", lambda a,angle: opposite(a,a,angle)),
    ],
    "dvizheniya-ploskosti": [
        ("sr", 2, "text", lambda u,v,x,y: "B"+coordinates(x-u,y-v)),
        ("kr", 1, "text", lambda ox,oy,angle,x,y: "A"+coordinates(y,-x)),
        ("kr", 2, "text", lambda x,y,u,v: coordinates(x+u,y+v)),
    ],
    "vektory-prostranstvo": [
        ("sr", 1, "text", lambda x,y,z,u,v,w: "B"+coordinates(x+u,y+v,z+w)),
        ("kr", 2, "text", lambda x,y,z,u,v,w: coordinates(x-u,y-v,z-w)),
        ("kr", 4, "", lambda x,y,z: sqrt(x*x+y*y+z*z)),
    ],
    "koordinaty-prostranstvo": [
        ("sr", 1, "", lambda x,y,z: abs(x)),
        ("kr", 2, "text", lambda x,y,z,u,v,w: "B"+coordinates(2*x-u,2*y-v,2*z-w)),
        ("kr", 3, "", lambda x,y,z,d: y+sqrt(d*d-x*x-z*z)),
    ],
    "skalyarnoe-proizvedenie-prostranstvo": [
        ("sr", 2, "text", lambda x,y,z,u,v,w: "Да." if x*u+y*v+z*w == 0 else "Нет."),
        ("sr", 4, "°", vector_angle),
        ("kr", 3, "°", vector_angle),
        ("kr", 4, "°", vector_angle),
    ],
}


def check_display(slug, kind, index, unit, calculate, q, a):
    """Check all previously covered positions, including new question types."""
    # Recalculate quantitative evidence before checking the classification.
    evidence = None
    if "смежный с первым целым углом" in q:
        evidence = f"{180 - data(q)[0]*(2 if 'Половины' in q else 1)}°."
    elif "отношение указанных синуса и косинуса" in q:
        sn,sd,cn,cd = data(q)
        evidence = f"{sn*cd/(cn*sd)}."
    elif "Вычислите диаметр сферы" in q:
        evidence = f"{data(q)[0]*2} см."
    elif "сумму двух меньших длин" in q:
        evidence = f"{sum(sorted(data(q))[:2])} см."
    elif "найдите ∠E" in q:
        evidence = f"∠E = {90-data(q)[-1]}°."
    elif "квадрат длины u" in q:
        evidence = f"|u|² = {sum(x*x for x in data(q)[:3])}."
    elif "Укажите скалярное произведение" in q:
        u,v = data(q)[:3],data(q)[3:]
        evidence = f"u · v = {Matrix(u).dot(Matrix(v))}."
    if evidence is not None:
        assert a.endswith(". " + evidence.replace("-", "−")), (q,a,evidence)
        a = a.split(". ")[0] + ("." if unit == "text" or slug in ("sfera","pryamougolnye-treugolniki") else "")
    if slug == "pryamougolnye-treugolniki" and q.startswith("В треугольниках ABC и DEF"):
        assert "углы C и F прямые" in q and "угол A равен углу D" in q
        assert int(re.search(r"AB = DE = (\d+) см", q)[1]) > 0
        assert a == "По гипотенузе и острому углу."
        return
    if slug == "simmetriya-postroeniya" and "биссектрису" in q and q.startswith("С помощью транспортира"):
        angle, = data(q)
        assert 0 < angle < 180 and "биссектрису" in q
        assert a == f"Два угла по {angle/2}°."
        return
    if slug == "chetyrehugolniki" and kind == "sr" and q.startswith("Периметр ромба"):
        p, diagonal = data(q)
        assert 0 < diagonal < p/2
        expected = p/2 + diagonal
    elif slug == "chetyrehugolniki" and q.startswith("Периметр равнобедренной трапеции"):
        p, side, base = data(q)
        expected = p - 2*side - base
        assert 0 < expected-base < 2*side
    elif slug == "podobie" and q.startswith("Площади подобных треугольников равны"):
        small, large, side = data(q)
        assert 0 < small < large
        expected, unit = side*sqrt(small/large), " см"
    elif slug == "dvizheniya-ploskosti" and q.startswith("На клетчатой бумаге"):
        vertices = data(q)
        dx, dy = vertices[-2:]
        points = [label + "₁" + coordinates(u+dx, v+dy).rstrip(".")
                  for label, u, v in zip("ABC", vertices[:-2:2], vertices[1:-2:2])]
        assert len(vertices) == 8 and a == ", ".join(points) + "."
        return
    elif slug == "sfera" and q.startswith("Радиус сферы"):
        radius, d = data(q)
        assert radius > 0 and d >= 0
        assert a == ("Одна." if radius == d else "Бесконечно много." if radius > d else "Нет общих точек.")
        return
    elif slug == "skalyarnoe-proizvedenie-prostranstvo" and q.startswith("В кубе"):
        cube = cube_vertices()
        pairs = re.findall(r"([ABCD]₁?)([ABCD]₁?)", q.split("векторами ")[1])
        u, v = (cube[end]-cube[start] for start, end in pairs)
        expected = vector_angle(*u, *v)
        if 'Найдите и скалярное произведение' in q:
            a, product = a.split('. ')
            edge, = data(q)
            assert data(product) == [edge**2 * u.dot(v)] and product.endswith(' см².')
    elif slug == "vektory-prostranstvo" and q.startswith("Диагональ грани"):
        coords = data(q)
        shift = Matrix(coords[3:]) - Matrix(coords[:3])
        assert a == f"AC = {coordinates(*shift)[:-1]}, длина {shift.norm()}."
        return
    elif unit == "cube":
        calculate(q, a)
        return
    else:
        if slug == "obemy-piramida-konus-shar" and (kind, index) == ("kr", 5) and "Он касается" in q:
            unit = " см³"
        expected = calculate(*data(q))
    if unit == "text":
        assert a == expected, (q, a, expected)
    else:
        assert a.endswith(unit), (q, a, unit)
        actual = value(a.removesuffix(unit))
        assert simplify(actual-expected) == 0, (q, a, expected)


def check(packs):
    topics = {pack["id"][4:]: pack for pack in packs if pack["id"].startswith("geo-")}
    assert CHECKS.keys() <= topics.keys(), CHECKS.keys() - topics.keys()
    seen = set()
    count = 0
    for slug, tests in CHECKS.items():
        assert {kind for kind, *_ in tests} == {"sr", "kr"}
        variants = topics[slug]["variants"]
        assert len(variants) == 4
        for variant in variants:
            for task in variant["sr"] + variant["kr"]:
                assert task["q"] not in seen, (slug, task["q"])
                seen.add(task["q"])
            for kind, index, unit, calculate in tests:
                item = variant[kind][index-1]
                q, a = item["q"], item["a"]
                check_display(slug, kind, index, unit, calculate, q, a)
                count += 1
    print(f"GEOMETRY_TEXT_OK topics={len(CHECKS)} distinct={len(seen)} checked={count}")


if __name__ == "__main__":
    from importlib import import_module

    builder = import_module("build-pedagogam-textbook-pdfs")
    check(builder.load_packs(school=False))
    published = json.loads(BANK.read_text(encoding="utf-8"))
    assert published == builder.load_packs(), "Published school bank differs from builder"
    check(published)
