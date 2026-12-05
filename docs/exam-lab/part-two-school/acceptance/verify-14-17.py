"""Run with Python 3, SymPy and the exported course cases JSON (also accepts gzip).
The reconstruction uses numbers in the question plus the family of geometry.
"""
import argparse
import gzip
import json
import re
from collections import Counter
from pathlib import Path

from sympy import Rational, simplify, sqrt, sympify


def derive(lesson, prompt):
    prompt = prompt.replace("_(1)", "₁")
    def value(pattern):
        match = re.search(pattern, prompt)
        if not match:
            raise ValueError(f"Missing {pattern!r} in {prompt}")
        return Rational(match.group(1))

    def lengths(*labels):
        return tuple(value(re.escape(label) + r"=([0-9]+)") for label in labels)

    if lesson == "projection":
        u, v, h = lengths("AB", "AC", "SA")
        hypotenuse = sqrt(u**2 + v**2)
        altitude = u * v / hypotenuse
        inclined_squared = altitude**2 + h**2
        return [hypotenuse, altitude, inclined_squared], [sqrt(inclined_squared)]
    if lesson == "line-plane":
        u, v, h = lengths("AB", "AD", "AA₁")
        base_squared = u**2 + v**2
        diagonal = sqrt(base_squared + h**2)
        return [base_squared, diagonal, h], [h / diagonal]
    if lesson == "dihedral":
        side = value(r"основания равна (\d+)")
        height, = lengths("SO")
        tangent = 2 * height / side
        return [side / 2, 90, tangent], [tangent]
    if lesson == "distance":
        u, v, h = lengths("AB", "AC", "AS")
        # The intercept equation has normal (1/u,1/v,1/h).
        normal_squared = 1/u**2 + 1/v**2 + 1/h**2
        scale = u*v*h
        return [scale, scale**2 * normal_squared, scale], [1 / sqrt(normal_squared)]
    if lesson == "section-volume":
        u, v, h = lengths("AB", "AC", "SA")
        ratio = value(r"SP/SC=(\d+/\d+)")
        base = u*v/2
        volume = base*h/3
        return [base, volume, ratio**3], [base*ratio**2, volume*(1-ratio**3)]
    if lesson == "coordinate-angle":
        u, v, h = lengths("AB", "AD", "AA₁")
        dot = h**2
        lengths_squared = [u**2 + h**2, v**2 + h**2]
        return [dot, *lengths_squared], [dot / sqrt(lengths_squared[0] * lengths_squared[1])]
    if lesson == "similarity":
        m, n, h = lengths("AD", "DB", "BC")
        total = m+n
        ratio = m/total
        return [total, ratio, total*h/2], [ratio*h, m*ratio*h/2]
    if lesson == "tangents":
        radius = value(r"Радиус равен (\d+)")
        outside, = lengths("OP")
        tangent_squared = outside**2 - radius**2
        # Orthogonal projection of OT on OP is R²/OP.
        half_chord = sqrt(radius**2 - (radius**2 / outside)**2)
        return [90, tangent_squared, half_chord], [sqrt(tangent_squared), 2*half_chord]
    if lesson == "cyclic":
        a, b, side = lengths("AB", "CD", "BC")
        offset = (a-b)/2
        height = sqrt(side**2-offset**2)
        diagonal_projection = offset + b
        return [offset, height, diagonal_projection], [sqrt(height**2 + diagonal_projection**2)]
    if lesson == "bisector":
        a, b, c = lengths("BC", "CA", "AB")
        bd = a*c/(b+c)
        dc = a-bd
        square = b*c-bd*dc
        return [c/b, dc, square], [bd, sqrt(square)]
    if lesson == "cevians":
        total_area = value(r"площадь равна (\d+)")
        m, n = map(Rational, re.search(r"BD:DC=(\d+):(\d+)", prompt).groups())
        base_ratio = m/(m+n)
        # Intersect median BE and cevian AD in affine barycentric coordinates.
        fraction_ag_ad = 1/(1+base_ratio)
        area_fraction = fraction_ag_ad*base_ratio
        return [base_ratio, base_ratio, area_fraction], [
            fraction_ag_ad/(1-fraction_ag_ad), total_area*area_fraction]
    if lesson == "altitude":
        p, q = lengths("BH", "HC")
        hypotenuse = p+q
        altitude = sqrt(p*q)
        leg_squared = p*hypotenuse
        return [hypotenuse, altitude, leg_squared], [sqrt(leg_squared), hypotenuse*altitude/2]
    raise ValueError(f"Unrecognised family {lesson!r}")


def numeric(text):
    tokens = re.findall(r"sqrt|\d+|[+*/().\-]", str(text))
    if "".join(tokens) != str(text).replace(" ", ""):
        raise ValueError(f"Unexpected mathematical notation {text!r}")
    return sympify(str(text), locals={"sqrt": sqrt})


def check(cases):
    totals = Counter()
    for case in cases:
        if case["officialNumber"] not in (14, 17):
            continue
        lesson = case["lessonId"].split("-", 2)[2]
        steps, answers = derive(lesson, case["prompt"])
        for field, values in (("steps", steps), ("answers", answers)):
            entries = case[field]
            if len(values) != len(entries):
                raise ValueError(f"{case['id']} {field} has {len(entries)} entries, expected {len(values)}")
            for i, (value, entry) in enumerate(zip(values, entries)):
                aliases = entry["answers"]
                if not aliases or any(simplify(numeric(alias)-value) != 0 for alias in aliases):
                    raise ValueError(f"{case['id']} {field}[{i}] expected {value}, found {aliases}")
            totals[field] += len(values)
        totals["cases"] += 1
    if totals != {"cases": 72, "steps": 216, "answers": 108}:
        raise ValueError(f"Incomplete bank: {dict(totals)}")
    return dict(totals)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cases", type=Path)
    args = parser.parse_args()
    opener = gzip.open if args.cases.suffix == ".gz" else open
    with opener(args.cases, "rt", encoding="utf-8") as source:
        print(json.dumps(check(json.load(source)["cases"]), ensure_ascii=False))
