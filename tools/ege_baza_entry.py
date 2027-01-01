"""Static base exam entrance. Both the router and no-script readers use this catalogue."""
from html import escape
import json

NAMES = {
    'functions': 'Логарифмы и тригонометрическая окружность',
    'equations-linear': 'Линейные уравнения · перенос слагаемых',
    'motion': 'Три участка пути · разбор',
    'practice-average-three': 'Три участка пути · практика',
    'practice-average-speed': 'Как найти среднюю скорость?',
    'mixtures': 'Растворы и сохранение вещества · разбор',
    'practice-mixture-water': 'Добавить воду до нужной концентрации · практика',
}
GROUPS = {
    15: [('Доли и проценты', 'percent fraction-percent percent-part percent-whole percent-rate'),
         ('Отношения и пропорции', 'ratio-parts direct-proportion inverse-proportion'),
         ('Изменение цены', 'percent-change percent-reverse percent-chain')],
    17: [('Линейные уравнения', 'equations equations-linear equations-signs equations-fractions equations-brackets'),
         ('Другие уравнения', 'quadratic rational-equation radical-equation exponential-equation log-equation')],
    20: [('Средняя скорость', 'average-speed motion average-three'),
         ('Движение', 'meeting river ring-meeting'), ('Работа', 'work'), ('Растворы', 'mixtures mixture-water')],
}
EXAMPLES = {
    'round': 'Когда округлить вверх, а когда вниз?',
    'probability': 'Какие исходы считать подходящими?',
    'percent': 'Плюс 10% и минус 10%. Вернётся ли прежняя цена?',
}
EXTRA = {
    2: [('Величины · найди четыре пары', 'kim/?task=2')],
    7: [('График и касательная', 'contrast-7/'), ('Графики · найди четыре пары', 'contrast-7/?mode=match')],
    15: [('Две задачи с одними числами', 'proportions/'), ('Проценты и пропорции', 'percent/index.html'),
         ('Составить пропорцию по условию', '/trainers/percent-proportion-word-problems-6.html'),
         ('Землекопы', 'work-rate/index.html')],
    18: [('Промежутки · найди четыре пары', 'kim/?task=18'), ('Неравенства и промежутки', 'inequality-match/')],
    19: [('Число и его перевёртыш', '/exam-lab/base21.html')],
    20: [('Скорость по часам', '/books/ege/base-20.html'), ('Землекопы: работа без уравнений', 'work-rate/index.html'),
         ('Кто сколько сделает?', 'proportions/?pair=3')],
    21: [('Задачи на рассуждение', 'reasoning/index.html')],
}
TITLE = 'ЕГЭ база 2027 · Курс подготовки по заданиям №1–21'


def course_entry(items, titles, topics, discovery):
    base = 'https://mathexam.space/ege-baza/'
    sections, entries = [], []
    for pos, title in enumerate(titles, 1):
        rows = {r['id']: r['title'] for r in items if r['pos'] == pos}
        groups = GROUPS.get(pos, [('', ' '.join(rows))])
        content, emitted = [], []
        for heading, ids in groups:
            if heading:
                content.append(f'<h4>{heading}</h4>')
            content.append('<ul>')
            for key in ids.split():
                key = key if key in rows else 'practice-' + key
                label = NAMES.get(key, rows[key])
                emitted.append(key)
                content.append(f'<li><a href="/ege-baza/path/index.html#lesson={key}">{escape(label)}</a></li>')
            content.append('</ul>')
        assert sorted(emitted) == sorted(rows) and rows, pos
        sections.append(f'<section id="task-{pos}"><h3>Задание №{pos}. {escape(title)}</h3>'
                        + '<div data-topic-list>' + ''.join(content) + '</div></section>')
        entries.append(dict(position=pos, name=title, url=f'{base}#task-{pos}', **{'@type': 'ListItem'}))
    assert len(items) == len({r['id'] for r in items}) == 113 and len(titles) == 21
    schema = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'Course', 'name': TITLE, 'url': base, 'inLanguage': 'ru',
         'description': 'Задачи, опыты и диагностика по 21 номеру базового ЕГЭ по математике.',
         'provider': {'@type': 'Organization', 'name': 'MathExam', 'url': 'https://mathexam.space/'}},
        {'@type': 'ItemList', 'numberOfItems': 21, 'itemListElement': entries},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'MathExam', 'item': 'https://mathexam.space/'},
            {'@type': 'ListItem', 'position': 2, 'name': TITLE, 'item': base}]}]}
    assert len(discovery) == 15
    schema['@graph'].extend({
        '@type': 'LearningResource', 'name': data['title'], 'description': data['idea'],
        'url': f'{base}discovery/{n}/', 'inLanguage': 'ru', 'learningResourceType': 'Интерактивная задача'
    } for n, data in discovery.items())
    examples = ''.join(f'<a href="{t["url"]}">{EXAMPLES[t["lesson"]]}</a>' for t in topics)
    next_steps = []
    for n in range(1, 22):
        links = []
        if str(n) in discovery:
            links.append(('Опыт №' + str(n) + ' · проверь догадку', f'discovery/{n}/'))
        links.extend(EXTRA.get(n, []))
        if links:
            next_steps.append(f'<div data-more-pos="{n}">' + ''.join(
                f'<a href="{escape(href)}">{label}</a>' for label, href in links) + '</div>')
    return f'''<div class="ce-catalog">
<div class="exam-copy">
<p class="exam-level">Математика · Базовый уровень</p>
<h1>ЕГЭ база 2027<span>Курс подготовки по заданиям №1–21</span></h1>
<p class="exam-lead">От покупок и графиков до геометрии и задач на смекалку. Попробуй сам, а если застрянешь, разбери трудный шаг.</p>
<nav class="exam-actions" aria-label="Начало подготовки">
<a href="diagnostics/" data-diagnose>Пройти диагностику</a>
<a href="#catalogue">Карта заданий №1–21</a>
<a href="reference/exam.html" data-kim>Справочный лист ЕГЭ</a>
</nav>
<div class="grade-guide"><b>Ориентиры из 21 балла</b><span>«3» от 7</span><span>«4» от 12</span><span>«5» от 17</span></div>
</div>
<nav class="quick-ideas" aria-label="Сравни два примера"><h2>Сравни два примера</h2>{examples}</nav>
<h2 id="catalogue">Все задания №1–21</h2>
<div class="ce-links base-sections">
{chr(10).join(sections)}
</div>
<nav class="more-practice" aria-label="Опыты и практика"><h2>Опыты и практика</h2>{''.join(next_steps)}</nav>
<noscript>Все темы и примеры перечислены выше. Для интерактивных заданий и сохранения результатов включи JavaScript.</noscript>
</div>''', '<script type="application/ld+json">' + json.dumps(schema, ensure_ascii=False) + '</script>'
