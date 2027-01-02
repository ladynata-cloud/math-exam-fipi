#!/usr/bin/env python3
"""Render ten edited teacher topic guides from existing packs; never write PDFs."""
from pathlib import Path
import argparse
import html
import importlib.util
import json
import re

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://mathexam.space'
OUT = ROOT / 'pedagogam/raboty'
esc = html.escape
_catalog_module = None


def catalog_builder():
    global _catalog_module
    if _catalog_module is None:
        spec = importlib.util.spec_from_file_location('pdf_catalog', ROOT / 'tools/build-pedagogam-textbook-pdfs.py')
        _catalog_module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(_catalog_module)
    return _catalog_module


def load_content():
    return sum((json.loads((ROOT / ('tools/teacher-topic-content-' + part + '.json')).read_text())
                for part in ('lower', 'upper')), [])


def bullets(items):
    return '<ul>' + ''.join('<li>' + esc(x) + '</li>' for x in items) + '</ul>'


def preview_text(value):
    """Typeset the numeric and radian fractions used in the examples."""
    def fraction(m):
        coefficient, pi, denominator = m.groups()
        top = (f'<mn>{coefficient}</mn>' if coefficient else '') + ('<mi>π</mi>' if pi else '')
        return (f'<math displaystyle="true"><mfrac><mrow>{top}</mrow>'
                f'<mn>{denominator}</mn></mfrac></math>')
    return re.sub(r'(?<!\w)(?=[0-9π])([0-9]*)(π?)/([0-9]+)', fraction, esc(value))


def render(c, p, all_content):
    builder = catalog_builder()
    numbering = builder.read_numbering()
    base = '/pedagogam/raboty/' + p['id'] + '/'
    compact = '/pedagogam/compact/' + p['id'] + '/'
    title = c['heading'] + ' | MathExam'
    short_heading = c['heading'].split(':')[0]
    if str(c['grade']) not in short_heading:
        short_heading += ', ' + str(c['grade']) + ' класс'
    display_heading = esc(short_heading).replace('тригонометрические', 'тригоно&shy;метрические')
    schema = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'LearningResource', '@id': ORIGIN + base + '#material',
         'name': c['heading'], 'description': c['description'], 'url': ORIGIN + base,
         'inLanguage': 'ru', 'isAccessibleForFree': True, 'educationalLevel': str(c['grade']) + ' класс',
         'learningResourceType': ['Самостоятельная работа', 'Контрольная работа'],
         'author': {'@type': 'Organization', 'name': 'MathExam', 'url': ORIGIN + '/'},
         'hasPart': [{'@type': 'DigitalDocument', 'name': label, 'url': ORIGIN + path,
                      'encodingFormat': 'application/pdf'} for path, label in (
             (base + 'samostoyatelnaya.pdf', 'Самостоятельная с местом для решения'),
             (compact + 'samostoyatelnaya.pdf', 'Самостоятельная для работы в тетради'),
             (base + 'samostoyatelnaya-otvety.pdf', 'Самостоятельная: ответы, решения, критерии'),
             (base + 'kontrolnaya.pdf', 'Контрольная с местом для решения'),
             (compact + 'kontrolnaya.pdf', 'Контрольная для работы в тетради'),
             (base + 'kontrolnaya-otvety.pdf', 'Контрольная: ответы, решения, критерии'))]},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i, 'name': label, 'item': ORIGIN + url}
            for i, (label, url) in enumerate([
                ('Педагогам', '/pedagogam/'), ('Самостоятельные и контрольные', '/pedagogam/raboty/'),
                (c['heading'], base)], 1)]}]}
    roots = p['id'] == 'alg-roots'
    if roots:
        import teacher_roots
    lead = esc(c.get('lead', 'В каждой работе четыре варианта. Задания в обоих форматах одинаковые. Ответы и решения можно скачать отдельно.'))
    timing = '' if roots else 'около '
    grading = esc(c.get('grading', 'За первые два задания самостоятельной даётся по 1 баллу, за следующие два — по 2. Максимум за работу — 6 баллов. В контрольной пять заданий по 2 балла, всего 10. Критерии оценивания приведены в файлах с решениями. Время можно изменить с учётом подготовки класса.'))
    extra_css = '<link rel="stylesheet" href="roots.css">\n' if roots else ''
    examples_link = '<a href="#examples">Посмотреть варианты</a>' if roots else ''
    cards = []
    for kind, name, file in [('sr', 'Самостоятельная работа', 'samostoyatelnaya'), ('kr', 'Контрольная работа', 'kontrolnaya')]:
        tasks = p['variants'][0][kind]
        heading, label = builder.work_heading(numbering, p['id'] + ':' + kind, c['grade'])
        note = 'Компактный лист разрежьте пополам. Ученики записывают решения в тетради.'
        sample = ''
        if roots:
            item = p['variants'][0][kind][0 if kind == 'sr' else 1]
            example = item['q'].split('а) ')[1].split('$\\qquad$')[0]
            prompt = 'Вычислите' if kind == 'sr' else 'Упростите'
            sample = f'<div class="sample"><span>{prompt}</span>{teacher_roots.preview(example.strip())}</div>'
        summary = (f"{len(tasks)} {'задания' if len(tasks) == 4 else 'заданий'} · "
                   f"{sum(t['points'] for t in tasks)} баллов · {timing}{p[kind + '_minutes']} минут")
        if roots and kind == 'kr':
            summary = '6 заданий · 11 баллов и 3 отдельно · 40–45 или 50–55 минут'
        cards.append(f'''<section class="download-card work" aria-labelledby="{kind}" data-work-id="{p['id']}:{kind}">
<p class="eyebrow">{summary}</p>
<h2 id="{kind}" class="work-heading">{heading}</h2><p class="work-number-label">{label}</p>{sample}
<div class="print-pair">
<button type="button" data-numbered-source="{base}{file}.pdf" data-numbered-role="student" disabled>С местом для решения <span>PDF · 1 вариант на листе</span></button>
<button type="button" data-compact-source="{compact}{file}.pdf" data-numbered-role="compact" disabled>Компактно <span>PDF · 2 варианта на листе</span></button>
</div>
<button type="button" class="answer-link numbering-answer" data-numbered-source="{base}{file}-otvety.pdf" data-numbered-role="teacher" disabled>Ответы, решения и критерии PDF</button>
<p class="small">{note}</p><details><summary>Когда выбрать эту работу</summary><p>{esc(c[kind + '_use'])}</p></details></section>''')
    preview_section = ''
    if not roots:
        previews = ''.join(f'<li><p>{preview_text(t["q"])}</p><details><summary>Посмотреть решение</summary><p>{preview_text(t["solution"])}</p><p><strong>Ответ:</strong> {preview_text(t["a"])}</p></details></li>' for t in p['variants'][0]['sr'][:2])
        preview_section = f'<section class="section"><h2>Посмотрите задания перед скачиванием</h2><p>Первые два задания самостоятельной, вариант 1. Полная работа с местом для решения — в PDF.</p><ol class="examples">{previews}</ol></section>'
    full_preview = teacher_roots.examples(p) + '\n' if roots else ''
    trainers = ''.join(f'<li><a href="{esc(t["url"], quote=True)}">{esc(t["label"])}</a><p>{esc(t["reason"])}</p></li>' for t in c['trainers'])
    mistakes = ''.join(f'<li><strong>{esc(m["error"])}</strong><p>{esc(m["remedy"])}</p></li>' for m in c['mistakes'])
    books = [b for b in p['books'] if c['grade'] in p.get('book_grades', {}).get(b, [c['grade']])]
    practice = c.get('student_practice')
    student_entry = (f'<a href="{esc(practice["url"], quote=True)}">{esc(practice["label"])}</a>'
                     if practice else '')
    jump_label = 'Работы и тренировка' if practice else 'На этой странице'
    related = c.get('related_material')
    related_html = (f'<aside class="note"><h3>Ещё один формат по этой теме</h3><p><a href="{esc(related["url"], quote=True)}">{esc(related["label"])}</a>. {esc(related["reason"])}</p></aside>' if related else '')
    near = sorted((x for x in all_content if x['id'] != c['id']), key=lambda x: abs(x['grade'] - c['grade']))[:3]
    near_html = ''.join(f'<li><a href="/pedagogam/raboty/{x["id"]}/">{esc(x["heading"])}</a></li>' for x in near)
    return f'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(c['description'], quote=True)}">
<link rel="canonical" href="{ORIGIN}{base}"><meta property="og:title" content="{esc(c['heading'], quote=True)}">
<meta property="og:description" content="{esc(c['description'], quote=True)}"><meta property="og:url" content="{ORIGIN}{base}">
<meta property="og:type" content="website"><meta property="og:site_name" content="MathExam"><meta property="og:locale" content="ru_RU">
<link rel="stylesheet" href="/assets/pedagogam-topic-pages.css">
<link rel="stylesheet" href="/pedagogam/raboty/numbering.css">
{extra_css}<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False).replace('<', chr(92) + 'u003c')}</script>
</head><body><a class="skip-link" href="#main">К материалам</a>
<header><a class="brand" href="/">∑ MathExam</a><nav aria-label="Основные разделы"><a href="/pedagogam/">Педагогам</a><a href="/trainers/">Тренажёры</a><a href="/courses/">Курсы</a></nav></header>
<main id="main" class="topic-content" data-numbering-grade="{c['grade']}">
<nav class="breadcrumbs" aria-label="Путь к странице"><a href="/pedagogam/">Педагогам</a><span aria-hidden="true"> / </span><a data-numbering-return href="/pedagogam/raboty/">К выбранной подборке</a></nav>
<section class="intro"><p class="eyebrow" data-numbered-grade-label>{c['grade']} класс · {esc(p['subject'])} · Бесплатно, без регистрации</p>
<h1 data-numbered-title>{display_heading}</h1><p class="lead">{lead}</p>
<nav class="jump-links" aria-label="{jump_label}">{student_entry}{examples_link}<a href="#sr">Самостоятельная</a><a href="#kr">Контрольная</a><a href="#practice">Тренажёры</a></nav></section>
<div class="download-grid">{''.join(cards)}</div>
<p class="archive"><button type="button" class="numbering-answer" data-numbered-source="{base}komplekt.zip" data-numbered-pack="{p['id']}" disabled>Скачать комплект ZIP</button> · Самостоятельная и контрольная с местом для решения и два файла с ответами.</p>
<p class="small" id="numbering-topic-note">Номера общей подборки {c['grade']} класса.</p><p class="small"><a data-numbering-return href="/pedagogam/raboty/?grade={c['grade']}#{p['id']}">Выбрать свой учебник и его нумерацию</a>.</p>
<noscript><style>[data-numbered-role],.archive,#numbering-download-status{{display:none}}</style><p>Для скачивания с номером включите JavaScript. <a href="/pedagogam/raboty/#{p['id']}">Скачать оба формата без номера в каталоге</a>.</p></noscript>
{full_preview}<section class="section"><h2>Что проверяет работа</h2><p>{esc(c['intro'])}</p>{bullets(c['skills'])}
<h3>Что нужно знать перед проверкой</h3>{bullets(c['prerequisites'])}</section>
<section class="section"><h2>Место в школьной программе</h2><p>{esc(c['curriculum'])}</p>
<details><summary>Учебники и границы соответствия</summary>{bullets(books)}
<p><a data-numbering-return href="/pedagogam/raboty/?grade={c['grade']}#{p['id']}">Выберите учебник в каталоге</a>, чтобы увидеть подтверждённые темы и разделы именно этого издания.</p>
<p>Темы сверены по указанным учебникам. Это авторские работы MathExam, а не копии упражнений издательства. Порядок изучения и объём темы у разных авторов различаются; комплект проверяет навыки, перечисленные выше.</p></details></section>
{preview_section}
<section class="section"><h2>Как провести и проверить</h2><ol>{''.join('<li>' + esc(x) + '</li>' for x in c['lesson_plan'])}</ol>
<p>{grading}</p></section>
<section class="section"><h2>Типичные ошибки и работа над ними</h2><ul class="mistakes">{mistakes}</ul></section>
<section class="section" id="practice"><h2>Подготовка и разбор ошибок в тренажёрах</h2><ul class="trainer-links">{trainers}</ul></section>
{related_html}<section class="section"><h2>Другие работы для уроков</h2><ul>{near_html}</ul><p><a data-numbering-return href="/pedagogam/raboty/#{p['id']}">К этому комплекту в выбранной подборке</a> · <a href="/pedagogam/raboty/">Все классы и темы</a></p></section>
</main><footer><p>MathExam · Материалы можно распечатывать для занятий. <a href="/pedagogam/raboty/istochniki.html">Источники и границы подборки</a>.</p></footer>
<div id="numbering-download-status" role="status" aria-live="polite" aria-busy="true">Готовлю скачивание с номерами. Если кнопки остаются недоступны, обновите страницу.</div>
{builder.numbering_markup({p['id']})}
<script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script><script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script>
</body></html>
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    content = load_content()
    assert len(content) == len({c['id'] for c in content}) == 10
    packs = json.loads((OUT / 'bank.json').read_text())
    by_id = {p['id']: p for p in packs}
    outputs = {OUT / c['id'] / 'index.html': render(c, by_id[c['id']], content) for c in content}
    module = catalog_builder()
    outputs[OUT / 'index.html'] = module.page_html(packs)
    from seo_metadata import enrich_pages
    routes = {'/' + path.relative_to(ROOT).as_posix().removesuffix('index.html'): path for path in outputs}
    for route, value in enrich_pages({url: outputs[file] for url, file in routes.items()}).items():
        path = routes[route]
        if args.check:
            assert path.read_text() == value, f'Stale HTML: {path.relative_to(ROOT)}'
        else:
            path.write_text(value)
    print(('Checked' if args.check else 'Wrote') + ' ten topic pages and catalog; no PDFs or ZIPs written.')


if __name__ == '__main__':
    main()
