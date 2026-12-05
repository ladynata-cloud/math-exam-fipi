"""Public, synthetic input profile and trusted gates for EGE problem 13."""
import ast
import html
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

TOPICS = {"sin-zero": ("sin x = 0", 0), "cos-zero": ("cos x = 0", 1)}
CONTRACT = (
    'Build a short Russian exercise on selecting ALL roots on a closed interval. '
    'Coordinates are integers in units of π/2. Family: x/(π/2) = offset + 2*k. '
    'Respond as one JSON object with title, hint, explanation (plain Russian text), '
    'roots (ascending array of integer coordinates), and predicate (a Python expression '
    'testing membership of the family point at index k in [lo,hi]). Allowed: names '
    'k,offset,lo,hi, integer 2, addition, multiplication, <=, >=, chained comparisons and and. '
    'It must work for all intervals and both offsets. No HTML, code fences or personal data.'
)
ROLES = {
    "plan": "Decompose the exercise and give separate assignments to pedagogy, QA and developer.",
    "method": "Develop the Russian scaffold: first move, hints, boundary misconception and explanation.",
    "qa": 'Independently design boundary cases. Return JSON {"cases":[[offset,lo,hi,k,expected_boolean], ...]} with 4 to 12 distinct cases including both truth values. Use offsets 0 or 1 and integers between -18 and 18.',
    "code": CONTRACT,
    "fix": "Correct the candidate from the feedback. " + CONTRACT,
    "review": 'Review code, answers and pedagogical quality. Return JSON {"pass":true or false,"reason":"brief specific reason"}.',
}
DEPS = {"plan": (), "method": ("plan",), "qa": ("plan",),
        "code": ("plan", "method", "qa"), "review": ("code", "method", "qa")}


def brief(topic, lo, hi):
    return f"ЕГЭ профиль №13. {TOPICS[topic][0]}; отрезок [{lo}π/2, {hi}π/2]. " + " Формат координат — целое число в единицах π/2. Для программиста действует контракт: " + CONTRACT


def integers(value, minimum, maximum):
    return type(value) is int and minimum <= value <= maximum


def expression(source):
    """Compile the restricted expression to a trusted callable without eval/exec."""
    if not isinstance(source, str) or len(source) > 240:
        raise ValueError("predicate length")
    try:
        tree = ast.parse(source, mode="eval").body
    except SyntaxError:
        raise ValueError("predicate syntax") from None

    def compile_node(node):
        if isinstance(node, ast.Name) and node.id in ("lo", "hi", "k", "offset"):
            return lambda env: env[node.id]
        if isinstance(node, ast.Constant) and integers(node.value, -2, 2):
            return lambda env: node.value
        if isinstance(node, ast.BinOp) and isinstance(node.op, (ast.Add, ast.Mult)):
            left, right = compile_node(node.left), compile_node(node.right)
            if isinstance(node.op, ast.Add):
                return lambda env: left(env) + right(env)
            return lambda env: left(env) * right(env)
        if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.And):
            parts = [compile_node(x) for x in node.values]
            return lambda env: all(part(env) for part in parts)
        if isinstance(node, ast.Compare) and all(isinstance(op, (ast.LtE, ast.GtE)) for op in node.ops):
            terms = [compile_node(x) for x in (node.left, *node.comparators)]
            def compare(env):
                values = [term(env) for term in terms]
                return all(a <= b if isinstance(op, ast.LtE) else a >= b
                           for a, op, b in zip(values, node.ops, values[1:]))
            return compare
        raise ValueError("predicate uses unsupported syntax")

    return compile_node(tree)


def oracle(offset, lo, hi):
    return [point for point in range(lo, hi + 1) if point % 2 == offset]


def validate_cases(raw):
    cases = raw["cases"]
    if not isinstance(cases, list) or not 4 <= len(cases) <= 12:
        raise ValueError("need 4..12 QA cases")
    for row in cases:
        if not isinstance(row, list) or len(row) != 5:
            raise ValueError("QA case shape")
        offset, lo, hi, k, expected = row
        if not (integers(offset, 0, 1) and all(integers(x, -18, 18) for x in (lo, hi, k))
                and lo <= hi and type(expected) is bool
                and expected == (offset + 2*k in oracle(offset, lo, hi))):
            raise ValueError("QA case contradicts exact reference")
    if len(set(map(tuple, cases))) != len(cases) or len({x[-1] for x in cases}) != 2:
        raise ValueError("QA cases must be distinct and cover both outcomes")
    return cases


def candidate(data, qa, topic, lo, hi):
    for field in ("title", "hint", "explanation"):
        value = data[field]
        if not isinstance(value, str) or not 3 <= len(value) <= 4000:
            raise ValueError("invalid " + field)
    roots = data["roots"]
    if (not isinstance(roots, list) or any(type(x) is not int for x in roots)
            or roots != oracle(TOPICS[topic][1], lo, hi)):
        raise ValueError("roots differ from exact reference")
    predicate = expression(data["predicate"])
    def check(offset, lo, hi, k, expected):
        value = predicate(dict(offset=offset, lo=lo, hi=hi, k=k))
        if value is not expected:
            raise ValueError(f"predicate failed offset={offset} lo={lo} hi={hi} k={k}")
    for row in validate_cases(qa):
        check(*row)
    for offset in range(2):
        for left in range(-18, 19):
            for right in range(left, 19):
                for k in range(-11, 12):
                    check(offset, left, right, k, offset + 2*k in range(left, right + 1))
    # Render only fixed fields. All model text is inert HTML text.
    title, hint, explanation = (html.escape(data[f]) for f in ("title", "hint", "explanation"))
    check_roots = [TOPICS[topic][1]+2*k for k in range(-11, 12)
                   if predicate(dict(offset=TOPICS[topic][1], lo=lo, hi=hi, k=k))]
    return f'''<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>{title}</title>
<style>body{{max-width:42rem;margin:3rem auto;padding:1rem;font:1.2rem/1.6 system-ui}}input,button{{font:inherit}}</style>
<main><h1>{title}</h1><p>Решите {TOPICS[topic][0]} на отрезке [{lo}π/2, {hi}π/2].</p>
<label>Введите коэффициенты при π/2 через пробел по возрастанию. Если корней нет, введите ∅.
<input id="answer"></label> <button id="check">Проверить</button>
<p aria-live="polite" id="result"></p><details><summary>Подсказка</summary><p>{hint}</p></details>
<details><summary>Разбор</summary><p>{explanation}</p></details></main>
<script>const expected={json.dumps(check_roots)};
document.querySelector('#check').onclick=()=>{{
 const text=document.querySelector('#answer').value.trim();
 const parts=text==='∅'?[]:text.split(/\\s+/);
 const ok=parts.length===expected.length && parts.every((x,i)=>/^[+-]?\\d+$/.test(x) && Number(x)===expected[i]);
 document.querySelector('#result').textContent=ok?'Верно':'Проверьте границы и порядок корней';
}};</script></html>'''


def browser_check(page, roots):
    # Only the trusted template runs JS. A fresh profile never sees credentials.
    chromium = next((str(path) for path in sorted(
        Path.home().glob(".cache/ms-playwright/chromium-*/chrome-linux*/chrome"), reverse=True)), None)
    if not chromium:
        chromium = shutil.which("chromium") or shutil.which("google-chrome")
    if not chromium:
        raise RuntimeError("Chromium missing; see README")
    answer = " ".join(map(str, roots)) or "∅"
    test = f"""<script>
    const field=document.querySelector('#answer'), btn=document.querySelector('#check');
    function tryAnswer(input){{field.value=input;btn.click();return document.querySelector('#result').textContent}}
    if(tryAnswer('999')==='Проверьте границы и порядок корней' && tryAnswer({json.dumps(answer)})==='Верно'){{
      document.querySelector('summary').click();
      if(document.querySelector('details').open)document.body.dataset.gate='passed';
    }}</script>"""
    with tempfile.TemporaryDirectory() as tmp:
        target = Path(tmp, "gate.html")
        target.write_text(page.replace("</html>", test+"</html>"))
        proc = subprocess.run([chromium, "--headless", "--no-sandbox", "--disable-gpu",
                               "--disable-background-networking", "--no-first-run",
                               "--user-data-dir="+tmp+"/profile", "--dump-dom", target.as_uri()],
                              capture_output=True, timeout=45,
                              env={"HOME": tmp, "PATH": os.defpath, "LANG": "C.UTF-8"})
        if proc.returncode or b'<body data-gate="passed">' not in proc.stdout:
            raise RuntimeError("Chromium interaction gate failed")
