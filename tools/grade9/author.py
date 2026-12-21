"""Small authoring helpers for the last part of Atanasyan, 2023.

A point is always in Cartesian coordinates. Apply one similarity to the entire
scene so that angles, ratios, circular arcs and parallelism survive rendering.
"""
from math import atan2, cos, dist, isclose, pi, sin, tau, ceil, isfinite
from pathlib import Path
import json

BASE = Path(__file__).resolve().parents[2]
ADVANCED = json.loads((BASE / 'geometry-course/textbook/source-inventory.json').read_text())['advanced'][-1]


def scene(points, edges, caption, *, extra='', circles='', extra_circles='', right='',
          extra_right='', dashed='', labels=None, hidden='', poly='', show='',
          extra_show='', arcs='', extra_arcs='', grid=None):
    """Only givens in neutral. Reveal construction edges with the first step."""
    points = dict(points)
    original = list(points)
    assert all(len(k) == 1 and len(v) == 2 and all(map(isfinite, v)) for k, v in points.items())
    assert all(k in points for k in (labels or {}))
    net = []
    if grid:
        x0, y0, x1, y1 = grid
        assert x0 < x1 and y0 < y1
        for a,b in ([((x,y0),(x,y1)) for x in range(x0,x1+1)] +
                    [((x0,y),(x1,y)) for y in range(y0,y1+1)]):
            i = len(net)
            u, v = f'_start{i}', f'_end{i}'
            points[u], points[v] = a,b
            net.append([u, v])
    extent = list(points.values())
    for o, x in (circles + ' ' + extra_circles).split():
        r = dist(points[o], points[x])
        assert r > 0
        cx, cy = points[o]
        extent.extend([(cx - r, cy - r), (cx + r, cy + r)])

    def arc_lines(spec):
        result = []
        for o, a, b in spec.split():
            x, y = points[o]
            r = dist(points[o], points[a])
            assert r > 0 and isclose(r, dist(points[o], points[b]), rel_tol=1e-4), (o, a, b, caption)
            def arg(letter):
                u, v = points[letter]
                return atan2(v-y, u-x)
            start, sweep = arg(a), (arg(b) - arg(a)) % tau
            n = max(8, ceil(40*sweep/pi))
            prev = a
            for i in range(1, n):
                key = '_arc' + str(len(points))
                t = start + i*sweep/n
                points[key] = (x + r*cos(t), y + r*sin(t))
                extent.append(points[key])
                result.append([prev, key])
                prev = key
            result.append([prev, b])
        return result

    base_arcs, built_arcs = arc_lines(arcs), arc_lines(extra_arcs)
    xs, ys = zip(*extent)
    scale = min(78 / max(max(xs) - min(xs), 1e-9), 49 / max(max(ys) - min(ys), 1e-9))
    mx, my = (max(xs) + min(xs))/2, (max(ys) + min(ys))/2
    coords = {k: [round(50 + (x-mx)*scale, 7), round(35 + (y-my)*scale, 7), 0]
              for k, (x, y) in points.items()}

    def square(spec):
        a, v, b = spec
        dx, dy = [p-q for p, q in zip(points[a], points[v])]
        ex, ey = [p-q for p, q in zip(points[b], points[v])]
        shorter = min(dist(points[a], points[v]), dist(points[b], points[v]))
        assert shorter > 0 and abs(dx*ex+dy*ey) < .00015*dist(points[a], points[v])*dist(points[b], points[v]), (spec, caption)
        return dict(a=a, vertex=v, b=b, size=round(min(shorter*scale*.28, 2.8), 3))

    def view(solution):
        joined = lambda given, added: (given + (' ' + added if solution else '')).split()
        lines = [list(pair) for pair in joined(edges, extra)] + base_arcs
        if solution:
            lines += built_arcs
        dotted = [list(p) for p in dashed.split()] if solution else []
        rings = joined(circles, extra_circles)
        marks = joined(right, extra_right)
        isolated = set((show + (extra_show if solution else '')).replace(' ', ''))
        used = isolated.union(*lines, *dotted, *rings, *marks)
        if solution:
            used.update(poly)
        assert used <= points.keys(), (used - points.keys(), caption)
        names = [name for name in original if name in used and name not in hidden]
        assert all(len(p)==2 and dist(points[p[0]], points[p[1]]) > 1e-8 for p in lines+dotted), caption
        drawing = dict(label='Решение' if solution else 'Условие', points=names, segments=lines)
        if dotted:
            drawing['dashSegments'] = dotted
        if rings:
            drawing['circles'] = [dict(center=o, through=a) for o, a in rings]
        if marks:
            drawing['rightAngles'] = list(map(square, marks))
        if poly and solution:
            drawing['polygons'] = [list(poly)]
        return drawing

    model = dict(planar=True, edges=[], points=coords, labels=labels or {},
                 views={'neutral': view(False), 'step-1': view(True)}, description=caption)
    if net:
        model['grid'] = [[coords[a][:2], coords[b][:2]] for a, b in net]
    return dict(type='scene3d', caption=caption, model=model)


def card(number, title, question, hint, steps, result, fig, *, part=1, letter=None, exact=None):
    """IDs and source namespaces are shared with the 7th and 8th grade reader."""
    token = str(number)
    selfcheck = token.startswith('q')
    theory = token.startswith('t')
    n = int(token[1:] if selfcheck or theory else token)
    group = 'selfcheck' if selfcheck else 'theory' if theory else 'main'
    assert (selfcheck and 1 <= n <= 21) or (theory and 136 <= n <= 137) or (group=='main' and 1313<=n<=1431)
    source = dict(bookId='atanasyan-2023-7-9', collection=group, chapter='XV')
    source['point' if theory else 'exercise'] = str(n)
    if n >= 1368:
        related = next(g['chapter'] for g in ADVANCED['chapterGroups'] if g['numberRange'][0]<=n<=g['numberRange'][1])
        source.update(chapter='9 класс · повышенная трудность', advancedGrade=9, relatedChapters=[related])
    if letter:
        source['subpart'] = letter
    key = f'selfcheck-chapter-15-{n}' if selfcheck else f'{group}-{n}'
    identifier = f'atanasyan-7-9-{key}-part-{part}'
    assert len(steps) >= 2 and all((title, question, hint, result)), identifier
    path = []
    for i, step in enumerate(steps, 1):
        prompt, reason, *more = step
        explanation = reason
        if more:
            reason, = more
        elif '. ' in reason:
            explanation, reason = reason.split('. ', 1)
            explanation += '.'
        assert prompt and reason
        path.append(dict(id=f'step-{i}', title=f'Шаг {i}', prompt=prompt,
                         explanation=explanation, view='step-1',
                         justifications=[dict(kind='reason', text=reason)]))
    # The reader offers justifications separately. The last one is a short
    # conclusion, also useful for checking a handwritten proof.
    if path[-1]['explanation'] == path[-1]['justifications'][0]['text']:
        path[-1]['justifications'][0]['text'] = result
    elif result not in path[-1]['explanation']:
        path[-1]['explanation'] += ' ' + result
    item = dict(schemaVersion=1, id=identifier, revision=1, kind='theory' if theory else 'exercise',
                title=title, source=source,
                statement=dict(text=question, goal='Сначала попробуй объяснить свой первый шаг.'),
                visualization=fig, steps=path,
                help=[dict(id='first-hint', question='С чего начать?', text=hint),
                      dict(id='compare-result', question='Сверить вывод', text=result)])
    if not theory:
        item['answer'] = (dict(mode='exact', prompt='Введи число без единиц измерения.',
                               accepted=list(map(str, exact))) if exact
                          else dict(mode='manual', prompt='Запиши ответ и обоснование. Сравни их с разбором.'))
    return item
