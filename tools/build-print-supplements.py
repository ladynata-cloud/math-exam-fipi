"""Generate independent student and teacher PDFs from the MathExam teacher banks.

From the repository root, with Python Playwright, Chromium and DejaVu fonts:

    python tools/build-print-supplements.py --chromium /usr/bin/chromium --output /tmp/print-supplements

Add --control to generate the four control-work sets and a separate student PDF.
The archives are built in the chosen output directory. The site catalog and
its existing PDF and ZIP manifests are never rewritten by this command.
"""

import argparse

import html

import importlib.util

import re

import zipfile

from pathlib import Path

from playwright.sync_api import sync_playwright

TOPICS = ['alg-exponentials', 'alg-exponential-inequalities', 'alg-logarithms', 'alg-log-inequalities']

SUPERS = str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹', '0123456789')

EXTRA = ['alg-roots', 'prob-frequency', 'alg-geometric-progression', 'alg-rational-powers', 'alg-trig-identities']

MATH = re.compile('(?:log|sin|cos|[Abqxα√·₀₁₂₃₄₅₆₇₈₉0-9⁰¹²³⁴⁵⁶⁷⁸⁹≤≥=><()^_+−/\\-])(?:(?:log|sin|cos|[Abqxα√·₀₁₂₃₄₅₆₇₈₉0-9⁰¹²³⁴⁵⁶⁷⁸⁹≤≥=><()^_+−/\\- ])*(?:log|sin|cos|[Abqxα√·₀₁₂₃₄₅₆₇₈₉0-9⁰¹²³⁴⁵⁶⁷⁸⁹≤≥=><()^_+−/\\-]))?')

def wrap(tag, *values):
    return '<' + tag + '>' + ''.join(values) + '</' + tag + '>'

class Formula:

    def __init__(self, s):
        s = re.sub('[⁰¹²³⁴⁵⁶⁷⁸⁹]+', lambda m: '^(' + m[0].translate(SUPERS) + ')', s)
        s = re.sub('[₀₁₂₃₄₅₆₇₈₉]+', lambda m: '_(' + m[0].translate(str.maketrans('₀₁₂₃₄₅₆₇₈₉', '0123456789')) + ')', s)
        self.tokens = re.findall('log|sin|cos|\\d+|[^\\s]', s)
        self.i = 0

    def peek(self):
        return self.tokens[self.i] if self.i < len(self.tokens) else None

    def take(self):
        t = self.tokens[self.i]
        self.i += 1
        return t

    def atom(self, group=True):
        t = self.take()
        if t == '(':
            n = self.row()
            assert self.take() == ')'
            return wrap('mrow', '<mo>(</mo>', n, '<mo>)</mo>') if group else n
        if t.isdigit():
            return wrap('mn', t)
        if t in ['A', 'b', 'q', 'x', 'α']:
            return wrap('mi', t)
        if t == '√':
            return wrap('msqrt', self.atom(False))
        if t in ['log', 'sin', 'cos']:
            return '<mi mathvariant="normal">' + t + '</mi>'
        return wrap('mo', html.escape('−' if t == '-' else t))

    def term(self):
        trig = self.peek() in ('sin', 'cos')
        left = self.atom()
        while self.peek() in ['^', '_', '/']:
            op = self.take()
            right = self.atom(op == '/')
            left = wrap({'^': 'msup', '_': 'msub', '/': 'mfrac'}[op], left, right)
        return wrap('mrow', '<mspace width="0.12em"/>', left, '<mspace width="0.13em"/>') if trig else left

    def row(self):
        items = []
        while self.peek() not in [None, ')']:
            items.append(self.term())
        return wrap('mrow', *items)

def prose(s):
    chunks = []
    last = 0
    for m in MATH.finditer(s):
        chunks.append(html.escape(s[last:m.start()]))
        original = m[0]
        last = m.end()
        if original == '-':
            chunks.append('-')
            continue
        chunks.append('<math xmlns="http://www.w3.org/1998/Math/MathML">' + Formula(original).row() + '</math>')
    return ''.join(chunks) + html.escape(s[last:])

STYLE="""
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{font:12pt/1.45 'DejaVu Sans',sans-serif;color:#20352d;margin:0}
.sheet{width:210mm;height:297mm;page-break-after:always;padding:17mm 18mm 12mm;display:flex;flex-direction:column}
.sheet:last-child{page-break-after:auto}
header,.details,footer,.row{display:flex;justify-content:space-between;align-items:baseline}
header{font-size:10pt;color:#456150}.brand{font-weight:700;font-size:15pt;color:#23563c}
h1{font-size:23pt;line-height:1.12;margin:7mm 0 2mm;letter-spacing:-.5pt} h2{font-size:15pt;margin:0}
.details{padding-bottom:3mm;border-bottom:1pt solid #688c74}.details span,.note{font-size:11pt}
.name{margin:4mm 0 0}.note{margin:3mm 0 2mm}.tasks{flex:1;display:flex;flex-direction:column}.task{flex:1;display:flex;flex-direction:column;justify-content:space-evenly}.q{font-size:14pt;line-height:1.4}.idx{color:#285842;font-weight:bold;margin-right:.8em}
.rule{width:100%;height:.2mm;background:#d3d9d4}
math{font-family:'DejaVu Math TeX Gyre',math;font-size:1.11em;white-space:nowrap}
.row{gap:6mm}.pts{white-space:nowrap;font-size:10pt;color:#43604b}
.sol{font-size:11.4pt;margin:1.6mm 0 3.3mm}
.teacher .tasks{justify-content:space-evenly;flex:1}.teacher .task{display:block;flex:none}
.criteria{font-size:9.3pt;border-top:1px solid #bcccbf;padding-top:2mm}.criteria b{font-size:11pt}
footer{margin-top:4mm;padding-top:1.8mm;border-top:1px solid #95ac9c;font-size:9pt}a{color:inherit;text-decoration:none}
"""

def build(packs, teacher, kind='sr'):
    label = 'Контрольная работа' if kind == 'kr' else 'Самостоятельная работа' 
    out = ['<!doctype html><html lang="ru"><meta charset="utf-8"><title>MathExam · Самостоятельные работы</title><style>' + STYLE + '</style><body>']
    pages = 0
    for p in packs:
        for v in p['variants']:
            pages += 1
            out.append('<section class="sheet' + (' teacher' if teacher else '') + '"><header><span class="brand">MathExam</span><span>' + (('Ключ к контрольной' if kind == 'kr' else 'Ключ для учителя') if teacher else label) + '</span></header><h1>' + html.escape(p['title']) + '</h1><div class="details"><h2>Вариант ' + v['name'] + '</h2><span>' + p['grade'] + ' · ' + str(p[kind + '_minutes']) + ' минут</span></div>')
            if not teacher:
                out.append('<p class="name">Имя _____________________________ &nbsp; Дата _____________</p><p class="note">Запишите ход решения и ответ.</p>')
            else:
                out.append('<p class="note">Ответы, решения и критерии оценивания</p>')
            out.append('<div class="tasks">')
            for i, t in enumerate(v[kind], 1):
                idx = '<span class="idx">' + str(i) + '.</span>'
                out.append('<div class="task">')
                if teacher:
                    out.append('<div class="row"><div class="q">' + idx + prose(t['a']) + '</div><span class="pts">' + str(t['points']) + ' б.</span></div><p class="sol">' + prose(t['solution']) + '</p>')
                else:
                    out.append('<div class="q">' + idx + prose(t['q']) + '</div>' + '<div class="rule"></div>' * 3)
                out.append('</div>')
            out.append('</div>')
            if teacher:
                out.append('<div class="criteria"><b>Всего ' + str(sum((t['points'] for t in v[kind]))) + ' баллов.</b><br>Задание на 1 балл: 1 за верное выполнение. Задание на 2 балла: 2 за верное решение; 1 за верный способ с одной вычислительной ошибкой или за содержательный незавершённый шаг доказательства; 0 при неверном способе. Равноценные верные способы принимаются. Одну ошибку, перенесённую в следующие действия, повторно не штрафуют. Баллы не задают обязательную школьную отметку.</div>')
            out.append('<footer><a href="https://mathexam.space/pedagogam/raboty/">mathexam.space/pedagogam/raboty/</a><span>' + str(pages) + '</span></footer></section>')
    return ''.join(out) + '</body></html>'
def load_bank(path):
    spec = importlib.util.spec_from_file_location(path.stem, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.build()

def export(browser, packs, archive_path, kind='sr'):
    with zipfile.ZipFile(archive_path, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for filename, teacher in [('01_Ucheniku.pdf', False), ('02_Uchitelyu.pdf', True)]:
            page = browser.new_page()
            try:
                page.set_content(build(packs, teacher, kind))
                page.emulate_media(media='print')
                if page.locator('.sheet').count() != 4 * len(packs):
                    raise ValueError('Expected four printed variants per topic')
                expected = len(packs) * 4 * (5 if kind == 'kr' else 4)
                if page.locator('.task').count() != expected:
                    raise ValueError('Wrong number of tasks for this assessment')
                if not teacher and page.locator('mfrac').count() < 4:
                    raise ValueError('Missing fraction layout')
                fits = page.locator('.sheet').evaluate_all(
                    '(pages) => pages.every(p => p.scrollHeight <= p.clientHeight + 1 && p.scrollWidth <= p.clientWidth + 1)'
                )
                if not fits:
                    raise ValueError('Content overflows a printed page')
                pdf = page.pdf(prefer_css_page_size=True, print_background=True, tagged=True)
                archive.writestr(filename, pdf)
                if kind == 'kr' and not teacher:
                    (archive_path.parent / 'MathExam_KR_Stepeni_Logarifmy_Ucheniku.pdf').write_bytes(pdf)
            finally:
                page.close()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--bank-dir', type=Path, default=Path(__file__).resolve().parent / 'teacher-banks')
    parser.add_argument('--control', action='store_true', help='Generate the separate 40-minute control works')
    args = parser.parse_args()
    args.output.mkdir(exist_ok=True, parents=True)
    banks = load_bank(args.bank_dir / 'algebra.py') + load_bank(args.bank_dir / 'probability.py')
    by_id = {pack['id']: pack for pack in banks}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, args=['--disable-dev-shm-usage'])
        try:
            if args.control:
                filename = 'MathExam_KR_Stepeni_Logarifmy_10.zip'
                export(browser, [by_id[key] for key in TOPICS], args.output / filename, kind='kr')
            else:
                for topics, filename in [(TOPICS, 'MathExam_Stepeni_i_logarifmy_10.zip'), (EXTRA, 'MathExam_5_rabot_8_11.zip')]:
                    export(browser, [by_id[key] for key in topics], args.output / filename)
        finally:
            browser.close()

if __name__ == '__main__':
    main()
