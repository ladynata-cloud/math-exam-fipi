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
YEAR = 2027
TRAINER_DESCRIPTION = 'Бесплатный интерактивный тренажёр без регистрации.'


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


def page(path, heading, section, topic, content, *, seo_title, description):
    if not 140 <= len(description) <= 160:
        raise ValueError(f'{path}: description has {len(description)} characters, expected 140–160')
    title = escape(seo_title + ' | MathExam')
    desc = escape(description)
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
  <script defer data-mathexam-bridge="v1" src="/assets/mathexam-bridge.js"></script>
  <script defer src="/assets/assistant/navigator-data.js?v=20261105-site1"></script>
  <script defer src="/assets/assistant/navigator-widget.js?v=20261105-site1"></script>
</head>
<body data-mx-entry data-section="{escape(section)}"{label}>
<main id="main" class="mx-start" data-exam-start="{escape(path)}">
  <h1>{escape(heading)}</h1>
{content}
</main>
</body>
</html>
'''


def math(text):
    # Use proper radical bars rather than a bare square-root character.
    return re.sub(r'√(\d+)', r'<math><msqrt><mn>\1</mn></msqrt></math>', escape(text))


def profile_questions(root):
    items = json.loads((root / 'tools/profile_questions.json').read_text('utf-8'))
    if [r['n'] for r in items] != list(range(1, 20)):
        raise ValueError('Expected exactly 19 numbered profile questions')
    return items


def extra_profile_card(item):
    def link(title, route):
        if not re.fullmatch(r'(start|part-two)/index\.html#[a-zA-Z0-9_/-]+', route):
            raise ValueError('Unknown profile destination')
        return f'<a href="/ege-profil/{escape(route)}">{escape(title)}</a>'
    follow = '\n      ' + link(*item['more']) if item.get('more') else ''
    return f"""
    <details data-profile-question="{item['n']}">
      <summary>Ещё один вопрос для самопроверки</summary>
      <p>{math(item['q'])}</p>
      <details><summary>Сверить рассуждение</summary>
        <p>{math(item['why'])}</p>
        <p><strong>Вопрос к решению.</strong> {math(item['ask'])}</p>
      </details>{follow}
    </details>""".rstrip(), '\n    ' + link(item['next'], item['to'])


def learning_path(section, number):
    if section == 'ege-profil' and number in (1, 17):
        return """
  <aside class="mx-path" aria-label="От рисунка к доказательству">
    <b>№ 1 → № 17 · От рисунка к доказательству</b>
    <p>Перенеси вершину угла, испытай довод о трапеции и найди угол на новом чертеже без окружности.</p>
    <a href="/ege-profil/angle-to-proof.html">Начать с рисунка →</a>
  </aside>"""
    if section == 'ege-profil' and number == 19:
        return """
  <details class="mx-path" id="schools">
    <summary>№ 19 · Две школы и один переход</summary>
    <p>Могут ли вырасти сразу два средних балла? Попробуй на своих числах. Выбери шаг или начни с первого.</p>
    <ol>
      <li><a href="/ege-profil/part-two/index.html?route=schools#work19/first">Как начать рассуждение</a></li>
      <li><a href="/ege-profil/part-two/index.html?route=schools#work19/H1/learn/0">Прочитать задачу о двух школах</a></li>
      <li><a href="/ege-profil/part-two/index.html?route=schools#work19/explore/H1">Сравнить возможный балл с наибольшим</a></li>
      <li><a href="/ege-profil/part-two/index.html?route=schools#work19/more/H12">Проверить свой пример</a></li>
      <li><a href="/ege-profil/part-two/index.html?route=schools#work19/proof/51">Найти пробел в доводе</a></li>
      <li><a href="/ege-profil/part-two/index.html?practice=N26">Решить новую задачу без подсказки</a></li>
    </ol>
    <p>В последней задаче введи наименьшее число. Отдельно запиши все возможные случаи и докажи, что других нет. Покажи рассуждение учителю.</p>
  </details>"""
    if section == 'oge' and number == 15:
        return """
  <aside class="mx-path">
    <b>№ 15 → № 24 · От вычисления к доказательству</b>
    <p>Какие данные чертежа ты использовал? Проговори, какая теорема разрешает каждый переход.</p>
    <a href="/trainers/oge-task24-proofs.html">Попробовать доказательство →</a>
  </aside>"""
    return ''


def render(root):
    extra = profile_questions(root)
    registry = json.loads((root / 'catalog/catalog.json').read_text('utf-8'))
    topics = json.loads((root / 'tools/exam_start_topics.json').read_text('utf-8'))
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
            if section == 'oge' and number == 15:
                model_link += '\n    <a href="/trainers/oge-task15-triangles.html?route=bisector">От угла к доказательству · №15 → №24</a>'
            heading = f'{name} № {number}. {title}'
            subject = f'Задание {number} {name} {YEAR} по математике'
            note = ''
            if section == 'oge' and number <= 5:
                note = 'В № 1–5 порядок вопросов зависит от сюжета. Здесь разберём один из возможных шагов.'
            elif (section == 'oge' and number >= 20) or (section == 'ege-profil' and number >= 13):
                note = 'Это разминка к задаче с развёрнутым ответом. Запиши решение и обоснуй каждый переход.'
            lead = f'  <p class="mx-note">{note}</p>\n' if note else ''
            card, related = extra_profile_card(extra[number-1]) if section == 'ege-profil' else ('', '')
            content = f'''{lead}  <section class="mx-pair">
    <h2>Попробуй решить</h2>
    <p>{math(task)}</p>
    <details><summary>Первый шаг</summary><p>{math(hint)}</p></details>
    <details><summary>Сверить решение</summary><p>{math(solution)}</p></details>
  </section>
  <section class="mx-pair">
    <h2>Теперь самостоятельно</h2>
    <p>{math(follow)}</p>
    <details><summary>Проверить себя</summary><p>{math(check)}</p></details>{card}
  </section>{learning_path(section, number)}
  <nav class="mx-start-nav" aria-label="Заниматься дальше">
    <a class="mx-primary" href="{main_link}">Тренироваться по № {number}</a>{model_link}{related}
    <a href="/catalog/?view=exam&amp;exam={code}&amp;task={number}">Материалы по № {number}</a>
  </nav>
  <nav class="mx-start-nav" aria-label="Другие задания">
    <a href="/zadaniya/#{section}">Все номера · {name}</a>
    <a href="/{section}/">Курс · {name}</a>
    <a href="/zadaniya/">Другой экзамен</a>
  </nav>'''
            yield route, page(
                route, heading, name, f'№{number} · {title}', content,
                seo_title=f'{subject}: {title} — разбор и тренажёр',
                description=f'{subject}. {topics[route]} {TRAINER_DESCRIPTION}',
            )
        hub.append('    </ol>\n  </section>')
    hub.append('  <p><a href="/catalog/?view=exam">Найти материалы по формату и теме</a></p>')
    yield '/zadaniya/', page(
        '/zadaniya/', 'Задания ОГЭ и ЕГЭ по математике по номерам',
        'Задания по номерам', '', '\n'.join(hub),
        seo_title=f'Задания ОГЭ и ЕГЭ {YEAR} по математике по номерам — разборы и тренажёры',
        description=(f'Все 65 заданий ОГЭ и ЕГЭ {YEAR} по математике с разборами по номерам. '
                     f'Базовый и профильный уровни ЕГЭ. {TRAINER_DESCRIPTION}'),
    )


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    cli.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    opts = cli.parse_args()
    from seo_metadata import enrich_pages
    pages = enrich_pages(dict(render(opts.root)))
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
