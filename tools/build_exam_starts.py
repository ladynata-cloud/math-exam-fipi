"""Render the static exam index and 65 starter pairs from reviewed text and the unified catalogue.
Run after tools/build_unified_catalog.py. Use --check to detect an outdated page.
"""
import argparse
from collections import defaultdict
from html import escape
from pathlib import Path
import json
import re


GROUPS = {
    'oge': ('ОГЭ', 'OGE', 25),
    'ege-baza': ('ЕГЭ база', 'EGE_BASE', 21),
    'ege-profil': ('ЕГЭ профиль', 'EGE_PROF', 19),
}
DOMAIN = 'https://mathexam.space'


def starts(root):
    groups = defaultdict(list)
    for line in (root / 'tools/exam_starts.txt').read_text('utf-8').splitlines():
        if not line or line.startswith('#'):
            continue
        if line.startswith('['):
            section = line.strip('[]')
            continue
        slug, title, task, hint, solution, follow, check = line.split('|')
        if not re.fullmatch('[a-z0-9-]+', slug) or not all((title, task, hint, solution, follow, check)):
            raise ValueError(line)
        groups[section].append((slug, title, task, hint, solution, follow, check))
    if {k: len(v) for k, v in groups.items()} != {k: v[2] for k, v in GROUPS.items()}:
        raise ValueError('Unexpected task count')
    return groups


def page(path, heading, intro, section, topic, content):
    title = escape(heading + ' | MathExam')
    desc = escape(intro)
    url = DOMAIN + path
    label = f' data-topic="{escape(topic)}"' if topic else ''
    return f'''<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <link rel="canonical" href="{url}">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:url" content="{url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="MathExam">
  <meta property="og:locale" content="ru_RU">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="{title}">
  <meta name="twitter:description" content="{desc}">
  <link rel="stylesheet" href="/assets/design-tokens.css">
  <link rel="stylesheet" href="/zadaniya/starts.css">
  <script defer src="/assets/shell.js"></script>
  <script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script>
  <script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script>
</head>
<body data-mx-entry data-section="{escape(section)}"{label}>
<main id="main" class="mx-start">
  <h1>{escape(heading)}</h1>
{content}
</main>
</body>
</html>
'''


def math(text):
    # Use proper radical bars rather than a bare square-root character.
    return re.sub(r'√(\d+)', r'<math><msqrt><mn>\1</mn></msqrt></math>', escape(text))


def render(root):
    registry = json.loads((root / 'catalog/catalog.json').read_text('utf-8'))
    groups = starts(root)
    hub = ['''  <p>Выбери номер. Сначала реши одну задачу, затем проверь свой ход на другой. Из каждой пары можно сразу перейти к тренировке.</p>
  <nav class="mx-start-nav" aria-label="Экзамен">
    <a href="#oge">ОГЭ · 1–25</a>
    <a href="#ege-baza">ЕГЭ база · 1–21</a>
    <a href="#ege-profil">ЕГЭ профиль · 1–19</a>
  </nav>''']
    for section, (name, code, total) in GROUPS.items():
        hub.append(f'  <section id="{section}"><h2>{name}</h2>\n    <ol class="mx-numbers">')
        for number, entry in enumerate(groups[section], 1):
            slug, title, task, hint, solution, follow, check = entry
            route = f'/{section}/{number}-{slug}/'
            hub.append(f'      <li><a href="{route}"><b>№ {number}</b>{escape(title)}</a></li>')
            records = [r for r in registry if r['exam'] == code and r['examTaskNumber'] == number]
            trainer = next(r for r in records if r['section'] == section and r['format'] == 'trainer')
            model = next((r for r in records if r['format'] == 'model'), None)
            main_link = escape(trainer['url'])
            model_link = f'\n    <a href="{escape(model["url"])}">Наглядная модель</a>' if model else ''
            heading = f'{name} № {number}. {title}'
            intro = f'{heading}. {hint} Две задачи с разбором и переход в тренажёр MathExam.'
            note = ''
            if section == 'oge' and number <= 5:
                note = 'В № 1–5 порядок вопросов зависит от сюжета. Здесь разберём один из возможных шагов.'
            elif (section == 'oge' and number >= 20) or (section == 'ege-profil' and number >= 13):
                note = 'Это разминка к задаче с развёрнутым ответом. Запиши решение и обоснуй каждый переход.'
            lead = f'  <p class="mx-note">{note}</p>\n' if note else ''
            content = f'''{lead}  <section class="mx-pair">
    <h2>Попробуй решить</h2>
    <p>{math(task)}</p>
    <details><summary>Первый шаг</summary><p>{math(hint)}</p></details>
    <details><summary>Сверить решение</summary><p>{math(solution)}</p></details>
  </section>
  <section class="mx-pair">
    <h2>Теперь самостоятельно</h2>
    <p>{math(follow)}</p>
    <details><summary>Проверить себя</summary><p>{math(check)}</p></details>
  </section>
  <nav class="mx-start-nav" aria-label="Заниматься дальше">
    <a class="mx-primary" href="{main_link}">Тренироваться по № {number}</a>{model_link}
    <a href="/catalog/?view=exam&amp;exam={code}&amp;task={number}">Материалы по № {number}</a>
  </nav>
  <nav class="mx-start-nav" aria-label="Другие задания">
    <a href="/zadaniya/#{section}">Все номера · {name}</a>
    <a href="/{section}/">Курс · {name}</a>
    <a href="/zadaniya/">Другой экзамен</a>
  </nav>'''
            yield route, page(route, heading, intro, name, f'№{number} · {title}', content)
        hub.append('    </ol>\n  </section>')
    hub.append('  <p><a href="/catalog/?view=exam">Найти материалы по формату и теме</a></p>')
    yield '/zadaniya/', page('/zadaniya/', 'Задания ОГЭ и ЕГЭ по математике по номерам',
        'Выберите одно из 65 заданий ОГЭ, ЕГЭ базового или профильного уровня. Для каждого номера есть пример с подсказкой, самостоятельная задача и переход в тренажёр.',
        'Задания по номерам', '', '\n'.join(hub))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    cli.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    opts = cli.parse_args()
    pages = dict(render(opts.root))
    for route, document in pages.items():
        target = opts.root / route.lstrip('/') / 'index.html'
        if opts.check:
            if not target.is_file() or target.read_text('utf-8') != document:
                raise SystemExit('Rebuild with tools/build_exam_starts.py for ' + route)
        else:
            if target.exists() and 'class="mx-start"' not in target.read_text('utf-8'):
                raise SystemExit('Existing page at ' + route)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(document, 'utf-8')
    print(len(pages), 'static exam entrances')


if __name__ == '__main__':
    main()
