"""Print four variants on four full or two cut-apart A4 sheets using XeLaTeX."""
from pathlib import Path
import os
import re
import subprocess
import tempfile

TEMPLATE = Path(__file__).with_name("teacher-roots.tex")


def parts(text):
    # Only a small subset of TeX math is used in the reviewed source.
    fields = text.split('$')
    if len(fields) % 2 != 1:
        raise ValueError(text)
    for i, field in enumerate(fields):
        if i % 2:
            rest = re.sub(r'\\(?:sqrt|frac|cdot|pm|ne|le|ge|in|qquad)(?![A-Za-z])|\\[{}]', '', field)
            if re.search(r'[^a-zA-Z0-9{}=(),+^<>|\- ]', rest):
                raise ValueError(field)
        elif re.search(r'[\\{}#$^%&_~]', field):
            raise ValueError(field)
        yield bool(i % 2), field


def typeset(text, display=False):
    math = r'$\displaystyle ' if display else '$'
    return ''.join(math + s + '$' if formula else s for formula, s in parts(text))


def prompt(text):
    lines = []
    for line in text.splitlines():
        pair = line.split(r' $\qquad$ ')
        if len(pair) == 2:
            lines.append(r'\pair{%s}{%s}' % tuple(typeset(t, True) for t in pair))
        else:
            lines.append(typeset(line, True))
    return r'\par '.join(lines)


def page(variant, kind, teacher, *, compact=False):
    n = int(variant['name'])
    level = 'Стандартный уровень' if n < 3 else 'Повышенный уровень'
    short = kind == 'sr'
    title = 'Самостоятельная работа' if short else 'Контрольная работа'
    time = '15–20 минут' if short else ('40–45 минут' if n < 3 else '50–55 минут')
    instructions = ('Решения и критерии оценивания' if teacher else
                    'Покажите ход решения. Работайте без калькулятора.')
    tasks = variant[kind]
    total = '8 баллов' if short else '11 баллов и 3 отдельно'
    if not short and teacher:
        instructions = '№ 1–5 определяют отметку. № 6 оцените отдельно.'
    if compact:
        rows = [r'\vbox to \halfheight{\compacthead{%s}{%s}{%s}{%s}{%s}' %
                (title, n, level, time, total)]
    else:
        rows = [r'\vbox to \textheight{\topmatter{%s}{%s}{%s}{%s}{%s}' %
                (title, n, level, instructions, time)]
    if teacher:
        rows.append(r'\face{13}{18}' if short else r'\face{12}{16}')
    elif compact:
        rows.append(r'\face{13}{16}' if short else r'\face{12}{15}')
    else:
        rows.append(r'\identityline\face{13.5}{18}' if short else r'\identityline\face{12.5}{16}')
    for i, task in enumerate(tasks, 1):
        if i > 1 and teacher:
            rows.append(r'\vfill\barline{hair}{.35}')
        rows.append(r'\vfill')
        if teacher:
            solution = typeset(task['solution'], True).replace('\n', r'\par\vskip 2bp ')
            rows.append(r'\solution{%s}{%s}{%s}{%s}' %
                        (i, task['points'], solution, typeset(task['rubric'])))
        else:
            question = prompt(task['q'])
            # Short instructions in the first three test items fit next to
            # both expressions. Save the vertical space for the pupil's work.
            if not short and i <= 3:
                instruction, parts_line = task['q'].splitlines()
                a, b = parts_line.split(r' $\qquad$ ')
                question = r'\inlinerow{%s}{%s}{%s}' % (typeset(instruction), typeset(a, True), typeset(b, True))
            rows.append(r'\question{%s}{%s}{%s}' % (i, task['points'], question))
            if not compact:
                lines = (4, 4, 4, 5) if short else (2, 3, 3, 3, 4, 4)
                rows.append(r'\writeline' * lines[i-1])
    rows.append(r'\vfill')
    if teacher:
        scale = '7–8 / «5»     6 / «4»     4–5 / «3»     0–3 / «2»' if short else '10–11 / «5»     8–9 / «4»     6–7 / «3»     0–5 / «2»'
        rows.append(r'\bottommatter{Отметки\quad %s}{%s}' %
                    (scale.replace('     ', r'\qquad '), total))
    elif not compact:
        rows.append(r'\bottommatter{%s}{Баллы\enspace\rule{44bp}{.4bp}\quad Отметка\enspace\rule{34bp}{.4bp}}' % total)
    rows.append('}')
    return '\n'.join(rows)


def render(pack, kind, teacher):
    return _compile([page(v, kind, teacher) for v in pack['variants']], 4)


def render_compact(pack, kind):
    halves = [page(v, kind, False, compact=True) for v in pack['variants']]
    return _compile([r'\cutpage{%s}{%s}' % (halves[i], halves[i+1]) for i in (0, 2)], 2)


def _compile(pages, expected):
    source = TEMPLATE.read_text().replace('%PAGES%', '\n\\newpage\n'.join(pages))
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        (folder / 'roots.tex').write_text(source)
        proc = subprocess.run(['xelatex', '-no-shell-escape', '-halt-on-error',
                               '-interaction=nonstopmode', 'roots.tex'], cwd=folder,
                              env={**os.environ, 'SOURCE_DATE_EPOCH': '1797638400',
                                   'FORCE_SOURCE_DATE': '1', 'TZ': 'UTC'},
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        log = proc.stdout.decode(errors='replace')
        if proc.returncode or 'Overfull' in log or 'Missing character:' in log or f'({expected} pages)' not in log:
            raise ValueError(log[-2200:])
        return (folder / 'roots.pdf').read_bytes()


def formula(tex):
    """Native MathML subset for the worksheet preview. Reject unhandled commands."""
    from html import escape
    tokens = re.findall(r'\\[a-z]+|\d+(?:\{,\}\d+)?|[^\s]', tex)[::-1]
    operators = {r'\cdot': '⋅', r'\pm': '±', r'\le': '≤', r'\ge': '≥', r'\ne': '≠', '-': '−'}

    def atom():
        token = tokens.pop()
        if token == '{':
            return '<mrow>' + row() + '</mrow>'
        if token == r'\sqrt':
            return '<msqrt>' + atom() + '</msqrt>'
        if token == r'\frac':
            return '<mfrac>' + atom() + atom() + '</mfrac>'
        if token[0].isdigit():
            return '<mn>' + token.replace('{,}', ',') + '</mn>'
        if token.isalpha():
            return '<mi>' + token + '</mi>'
        if token in operators or token in ('+', '=', '<', '>', '(', ')', '|', ','):
            return '<mo>' + escape(operators.get(token, token)) + '</mo>'
        raise ValueError(token)

    def row():
        values = []
        while tokens:
            if tokens[-1] == '}':
                tokens.pop()
                break
            child = atom()
            if tokens and tokens[-1] == '^':
                tokens.pop()
                child = '<msup>' + child + atom() + '</msup>'
            values.append(child)
        return ''.join(values)

    return '<math displaystyle="true">' + row() + '</math>'


def preview(text):
    from html import escape
    result = []
    for line in text.splitlines():
        for part in line.split(r' $\qquad$ '):
            value = ''.join(formula(s) if math else escape(s) for math, s in parts(part))
            result.append('<div>' + value + '</div>')
    return ''.join(result)


def examples(pack):
    blocks = []
    for kind, title in (('kr', 'Контрольная'), ('sr', 'Самостоятельная')):
        blocks.append(f'<h3>{title} работа</h3>')
        for i, variant in enumerate(pack['variants'], 1):
            level = 'стандартный' if i < 3 else 'повышенный'
            content = ''.join('<li>' + preview(t['q']) + '</li>' for t in variant[kind])
            blocks.append(f'<details><summary>Вариант {i} · {level} уровень</summary>'
                          f'<ol>{content}</ol></details>')
    return ('<section class="section roots-examples" id="examples">'
            '<h2>Все варианты перед печатью</h2>'
            '<p>Варианты 1 и 2 соответствуют стандартному уровню, 3 и 4 — повышенному. Решения и критерии вынесены в отдельные файлы.</p>'
            + ''.join(blocks) + '</section>')
