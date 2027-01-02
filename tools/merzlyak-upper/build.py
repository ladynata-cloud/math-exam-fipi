"""Build static, accessible chapter directories. Interactive data stays in each edition."""
from pathlib import Path
import argparse,json,hashlib
from html import escape
ROOT=Path(__file__).resolve().parents[2]
SITE=ROOT/'stereo-course'
books={'10-base':('10','Базовый','2022'),'10-advanced':('10','Углублённый','2019'),
       '11-base':('11','Базовый','2019'),'11-advanced':('11','Углублённый','2020')}
def asset(name):
    return name+'?v='+hashlib.sha256((SITE/'merzlyak'/name).read_bytes()).hexdigest()[:10]
def render(slug,data):
    grade,level,year=books[slug]
    label=f'{grade} класс · {level.lower()} уровень'
    url='/stereo-course/merzlyak-'+slug+'/'
    scenes={'11-base':'scenes11b.js','11-advanced':'scenes11a.js','10-advanced':'scenes10.js'}[slug]
    chapter=''
    items=[]
    for topic in data['lessons']:
        n=topic['n']
        if topic['chapter']!=chapter:
            chapter=topic['chapter']
            items.append(f'<h2>{escape(chapter)}</h2>')
        title=escape(topic['title'])
        if n<100:title=f'§ {n}. '+title
        items.append(f'<details><summary>{title} · с. {topic["page"]}</summary><p>{escape(topic["idea"])}</p><p>{escape(topic["formula"])}</p><p>{escape(topic["problem"])}</p><ol>'+''.join(f'<li>{escape(line)}</li>' for line in topic['steps'])+'</ol></details>')
    options=''.join(f'<a href="/stereo-course/merzlyak-{k}/"'+(' aria-current="page"' if k==slug else '')+f'>{g} класс · {l.lower()} · {y}</a>' for k,(g,l,y) in books.items())
    title=f'Мерзляк · геометрия {grade} класса, {level.lower()} уровень | MathExam'
    description=f'Геометрия по Мерзляку, {label}, {year} год. Найди номер по учебнику, исследуй чертёж, разбери пример по шагам и реши две задачи самостоятельно.'
    scripts=json.loads((ROOT/'assets/assistant/page-rollout.json').read_text())['snippet']
    raw= (SITE/f'merzlyak-{slug}/book.json').read_bytes()
    return f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="theme-color" content="#f7f6f1">
<link rel="canonical" href="https://mathexam.space{url}">
<link rel="stylesheet" href="../assets/task-scenes.css">
<link rel="stylesheet" href="../merzlyak/{asset('course.css')}">{scripts}
</head>
<body class="mz" data-edition="{slug}" data-source="book.json?v={hashlib.sha256(raw).hexdigest()[:10]}">
<a href="#lesson" class="skip">К заданию</a>
<header class="topline"><div class="page mast">
  <a class="brand" href="/"><span aria-hidden="true">∑</span>MathExam</a>
  <a class="all" href="/courses/#space">Все курсы</a>
  <details class="editions"><summary>Мерзляк · {grade} класс <b>{level.lower()}</b></summary><nav aria-label="Выбери издание">{options}</nav></details>
</div></header>
<main class="page" id="lesson">
  <div class="nojs">
    <h1>Геометрия · {label}</h1>
    <p>{escape(data["authors"])} · {year}</p>
    <p id="loading" role="status">Здесь можно читать темы и разборы. Для опытов и проверки ответов нужен JavaScript.</p>
    {chr(10).join(items)}
  </div>
</main>
<footer class="page"><p>{escape(data["authors"])}. Геометрия · {label}. Вентана-Граф, {year}.</p>
<p>Подсказки и разборы MathExam. Для работы с остальными номерами открой свой учебник.</p>
<nav><a href="/stereo-course/sections/">Сечения с нуля</a><a href="/stereo-course/literacy/">Чтение чертежа</a><a href="/ege-profil/start/#fipi/2027/3">ЕГЭ № 3</a><a href="/ege-profil/part-two/#fipi/2027/14">ЕГЭ № 14</a></nav></footer>
<script src="../assets/math-text.js"></script>
<script src="../assets/task-scene-viewer.js"></script>
<script src="../merzlyak/{asset(scenes)}"></script>
<script src="../merzlyak/{asset('labs.js')}"></script>
<script src="../merzlyak/{asset('course.js')}"></script>
</body></html>
'''
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    import sys
    sys.path.insert(0, str(ROOT/'tools'))
    from seo_metadata import enrich_pages
    for slug in list(books)[1:]:
        base=SITE/f'merzlyak-{slug}'
        data=json.loads((base/'book.json').read_text())
        assert data['slug']==slug
        url = f'/stereo-course/merzlyak-{slug}/'
        code=enrich_pages({url: render(slug,data)})[url]
        target=base/'index.html'
        if args.check:
            assert target.read_text()==code,slug+' directory needs a rebuild'
        else:target.write_text(code)
        print(slug,len(data['lessons']),'topics')
