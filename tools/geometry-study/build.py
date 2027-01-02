"""Generate the year plans, including useful source links without JavaScript."""
import argparse
import json
import re
from fractions import Fraction
from hashlib import sha256
from html import escape as esc
from pathlib import Path
from string import Template

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
GRADES = (7, 8, 9)
FIRST_END = {'merzlyak': {7: 12, 8: 14, 9: 11}, 'pogorelov': {7: 28, 8: 70, 9: 122}}


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def semester(book, unit, refs):
    if unit['track'] == 'advanced':
        # Keep supplementary texts with the chapters they accompany.
        return 1 if refs[0]['chapter'] <= {7: 2, 8: 3, 9: 3}[unit['grade']] else 2
    return 1 if unit['points'][0] <= FIRST_END[book][unit['grade']] else 2


def source(book, ref):
    line = 'Углублённый' if ref['track'] == 'advanced' else 'Базовый'
    if book == 'pogorelov':
        label = '§ ' + str(ref['chapter']) + ' · п. ' + str(ref['point'])
    elif ref.get('kind'):
        kind = 'статья после' if ref['kind'] == 'article' else 'практика к'
        label = f"{line} · {kind} § {ref['paragraph']}"
    else:
        label = f"{line} · п. {ref['point']}"
    return (f'<li data-line="{ref["track"]}" data-point="{ref.get("paragraph", ref["point"])}" '
            f'data-section="{ref["chapter"]}" data-page="{ref["page"]}">'
            f'<b>{label} · с. {ref["page"]}</b> {esc(ref["title"])}</li>')


def task(uid, index, item):
    question, answer, hint, reason = item
    assert all(isinstance(s, str) and s.strip() for s in (question, hint, reason)), uid
    key = f'{uid}-{index}'
    if isinstance(answer, list):
        assert len(answer) == len(set(answer)) == 3 and all(answer), uid
        options = sorted(answer, key=lambda text: sha256((key + text).encode()).digest())
        expected = str(options.index(answer[0]))
        controls = ''.join(f'<label class="option"><input type="radio" name="answer" value="{j}"> '
                           f'<span>{esc(text)}</span></label>' for j, text in enumerate(options))
    else:
        assert isinstance(answer, str) and re.fullmatch(r'[-−]?\d+(?:[.,]\d+|/\d+)?', answer), (key, answer)
        expected = str(Fraction(answer.replace('−', '-').replace(',', '.')))
        controls = ('<label class="number">Ответ без единиц измерения '
                    '<input type="text" maxlength="48" name="answer" autocomplete="off" '
                    'spellcheck="false" placeholder="Число или дробь"></label>')
    return (f'<section class="problem" data-check="{index}" data-key="{key}">'
            f'<h4 id="{key}-q"><span>Задание {index}</span> {esc(question)}</h4>'
            f'<form hidden data-expected="{expected}" aria-labelledby="{key}-q">'
            f'<fieldset aria-labelledby="{key}-q">{controls}</fieldset>'
            '<button class="primary">Проверить</button><p class="feedback" role="status"></p></form>'
            f'<details class="hint"><summary>Подсказка</summary><p>{esc(hint)}</p></details>'
            f'<details class="reason"><summary>Разбор решения</summary><p>{esc(reason)}</p></details></section>')


def cover_solution(uid):
    if uid == 'merzlyak-base-8-7':
        diagram = 'triangles'
        question = 'На рисунке AD = DB, AE = EC и BC = 18. Какова длина DE?'
        solution = 'D и E — середины двух сторон. Средняя линия DE равна половине BC, поэтому DE = 18 / 2 = 9.'
    elif uid == 'pogorelov-base-9-108':
        diagram = 'chords'
        question = 'Хорды AB и CD пересекаются в P. Если AP = 8, PB = 2, CP = 4, чему равно PD?'
        solution = 'По свойству пересекающихся хорд AP · PB = CP · PD. Получаем 8 · 2 = 4 · PD, откуда PD = 4.'
    else:
        return ''
    svg = (HERE/(diagram+'.html')).read_text().split('<figcaption>')[0]
    return (f'<div class="cover-task">{svg}</figure><p>{question}</p>'
            f'<details><summary>Сверить решение</summary><p>{solution}</p></details></div>')


def topic(book, unit, refs, work, following):
    uid = unit['id']
    example, a, b = work
    assert example.strip() and a[0] != b[0] and refs, uid
    points = [r['point'] for r in refs if r['track'] == unit['track'] and isinstance(r['point'], int)]
    point = ('Пункт ' + str(points[0]) if len(points) == 1 else
             f'Пункты {points[0]}–{points[-1]}' if points else 'Дополнение')
    if unit['track'] == 'advanced':
        point += ' · углубление'
    atlas = f'../atlas/{uid}.html?study=1'
    assert (ROOT/f'geometry-{book}/atlas/{uid}.html').exists()
    sources = ''.join(source(book, ref) for ref in refs)
    return (f'<details class="topic" id="{uid}" data-track="{unit["track"]}">'
            f'<summary><span><small>{point}</small>{esc(unit["title"])}</span>'
            '<span class="score" hidden></span></summary><div class="content">'
            f'<ul class="sources">{sources}</ul>{cover_solution(uid)}'
            f'<p class="idea">{esc(unit["idea"])}</p>'
            f'<a class="open-lesson" href="{atlas}">Открыть урок с чертежом →</a>'
            f'<div class="example"><h4>Пример с решением</h4><p>{esc(example)}</p></div>'
            f'{task(uid, 1, a)}{task(uid, 2, b)}'
            '<nav class="move" aria-label="Переходы по темам"><a href="#contents">К темам ↑</a>'
            + (f'<a href="#{following}">Следующая тема →</a>' if following else '') + '</nav></div></details>')


def problem_links(folder, units):
    book = read(folder/'textbook/source-map.json')
    assert book['completeExerciseCoverage'] is False
    tasks = book['exercises']
    assert len(tasks) == len({t['id'] for t in tasks}) == 134
    assert len({(t['paragraph'], t['number']) for t in tasks}) == 92
    grades = {u['chapter']: u['grade'] for u in units}
    rows = []
    for t in tasks:
        par, num, part = t['paragraph'], t['number'], t['part']
        part_label = ' (' + part + ')' if part else ''
        rows.append(f'<a data-par="{par}" data-grade="{grades[par]}" data-num="{num}" data-part="{part}" '
                    f'data-page="{t["printedPage"]}" href="../textbook/index.html#task/{t["id"]}">'
                    f'§ {par} № {num}{part_label} <small>с. {t["printedPage"]}</small></a>')
    return ('<details id="problems"><summary>Подборка задач из 15 параграфов</summary>'
            '<p>Открой условие в своём учебнике. Для 92 номеров здесь есть 134 тренажёра с учётом подпунктов.</p>'
            '<div class="numbers">' + ''.join(rows) + '</div></details>')


def generate(book):
    mer = book == 'merzlyak'
    folder = ROOT/('geometry-' + book)
    data = read(folder/'data/course.json')
    assert len(data['sources']) == (149 if mer else 136)
    units = data['units']
    by_id = {u['id']: [] for u in units}
    for ref in data['sources']:
        by_id[ref['unit']].append(ref)
    cases = {}
    for grade in GRADES:
        part = read(HERE/f'{book}{grade}.json')
        assert set(part) == {u['id'] for u in units if u['grade'] == grade}
        cases.update(part)
    assert len(cases) == len(by_id) == (84 if mer else 88)
    assert len({w[0] for w in cases.values()}) == len(cases)
    assert len({q[0] for w in cases.values() for q in w[1:]}) == 2*len(cases)
    groups = {}
    for grade in GRADES:
        for term in (1, 2):
            group = [u for u in units if u['grade'] == grade and semester(book, u, by_id[u['id']]) == term]
            groups[grade, term] = group
    order = [unit['id'] for group in groups.values() for unit in group]
    sections = []
    for (grade, term), group in groups.items():
        chunks = []
        for u in group:
            uid = u['id']
            nxt = order.index(uid) + 1
            chunks.append(topic(book, u, by_id[uid], cases[uid], order[nxt] if nxt < len(order) else ''))
        name = 'Первое' if term == 1 else 'Второе'
        sections.append(f'<section class="term" data-grade="{grade}" data-term="{term}">'
                        f'<h3>{grade} класс <span>{name} полугодие</span></h3>' + '\n'.join(chunks) + '</section>')
    line = ('<select id="line" aria-label="Учебник"><option value="all">Оба уровня</option>'
            '<option value="base">Базовый</option><option value="advanced">Углублённый</option></select>')
    title = 'Геометрия по ' + ('Мерзляку' if mer else 'Погорелову')
    desc = ('Найди пункт базового или углублённого учебника Мерзляка. Пройди 84 темы геометрии '
            '7–9 классов с примерами, чертежами и 168 заданиями для самопроверки.' if mer else
            'Геометрия для 7–9 классов по Погорелову. Найди пункт или задачу по параграфу, '
            'разбери пример и проверь себя в 88 темах двух полугодий.')
    html = Template((HERE/'page.html').read_text()).substitute(
        title=title + ' для 7–9 классов — практика по полугодиям | MathExam',
        canonical=f'https://mathexam.space/geometry-{book}/study/', description=desc,
        name=data['name'], book=book, count=2*len(cases), first=order[0],
        navigator=read(ROOT/'assets/assistant/page-rollout.json')['snippet'].strip(),
        lead=('Выбери тему из своего учебника. Разбери пример, а потом реши две задачи самостоятельно.' if mer
              else 'Найди тему по пункту или задачу по параграфу. В каждой теме есть пример и две проверки.'),
        diagram=(HERE/('triangles.html' if mer else 'chords.html')).read_text(),
        scope=('84 темы · Базовый и углублённый учебники' if mer else '88 тем · Пункты 1–136 · Издание 2022 года'),
        label=('Тема, пункт или страница' if mer else 'Тема, пункт, страница или номер задачи'),
        placeholder=('Например, медиана, п. 14 или с. 82' if mer else 'Например, п. 71 или § 1 № 7'),
        line=line if mer else '', problems='' if mer else problem_links(folder, units),
        sections='\n'.join(sections), edition=esc(data['edition']),
        note=('Поиск ведёт к пунктам учебников и дополнительным материалам. Номера упражнений здесь не используются.'
              if mer else 'Номера задач относятся к конкретному параграфу. В подборку входит часть упражнений.'),
        more='' if mer else '<a href="../semester/index.html">Контрольные точки первого полугодия</a>')
    import sys
    sys.path.insert(0, str(ROOT / 'tools'))
    from seo_metadata import enrich_pages
    route = f'/geometry-{book}/study/'
    return folder/'study/index.html', enrich_pages({route: html})[route]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for author in ('merzlyak', 'pogorelov'):
        target, result = generate(author)
        if args.check:
            assert target.read_text() == result, target
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(result)
        print(author, result.count('class="topic"'), result.count('class="problem"'))
