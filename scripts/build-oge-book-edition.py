#!/usr/bin/env python3
"""Build a new fixed OGE book edition without altering published namespaces.

The normal verification gate reads only frozen bytes. --check additionally
reproduces this candidate from its source inputs and is used before freezing.
New source revisions require a new edition after the old one reaches main.
"""
import argparse
from dataclasses import dataclass
import hashlib
import html
import importlib.util
from html.parser import HTMLParser
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = "https://mathexam.space"
DATA = ROOT / "scripts/oge-book-edition"
# Keep the historical inverse independent of neighbouring video-model fixtures.
# A clean --check checkout has only the files named in generatorInputs.
LITRES_MODULE = ROOT / "tools/oge_litres_edits.py"
_litres_spec = importlib.util.spec_from_file_location("oge_litres_edits", LITRES_MODULE)
litres = importlib.util.module_from_spec(_litres_spec)
_litres_spec.loader.exec_module(litres)
SEO_MODULE = ROOT / "tools/oge_seo_preservation.py"
_seo_spec = importlib.util.spec_from_file_location("oge_seo_preservation", SEO_MODULE)
seo = importlib.util.module_from_spec(_seo_spec)
_seo_spec.loader.exec_module(seo)

LEGACY_BASE = "139b944a70f2e8ba4d340d152d08807fad03e5da"
PUBLISHED_V1 = "4a90592077934d9a6d8a617b4afa50938798efb2"


@dataclass(frozen=True)
class Edition:
    version: str = "v1"
    source_base: str = LEGACY_BASE

    def __post_init__(self):
        if not re.fullmatch(r"v[1-9]\d*", self.version):
            raise ValueError("Version must be v followed by a positive integer")
        if not re.fullmatch(r"[0-9a-f]{40}", self.source_base):
            raise ValueError("Source base must be a full lowercase commit SHA")

    @property
    def prefix(self):
        return "book/oge/2026-10-31/" + self.version + "/"

    @property
    def alias(self):
        return "b/oge26-" + self.version[1:] + "/"

    @property
    def name(self):
        return "oge-2026-10-31-" + self.version

TEXT = {".html", ".js", ".css", ".json", ".svg"}
REMOVED = {
    "assets/lesson-funnel.js", "assets/download-panel.css",
    "assets/download-adaptation.css", "assets/download-adaptation.js",
    # The live-site navigator is optional public navigation, not a fixed-book dependency.
    "assets/assistant/navigator-data.js",
    "assets/assistant/navigator-widget.js",
    "assets/assistant/widget.css",
    "assets/oge-fractions-return.js",
    "trainers/oge-basics/fraction-strips.js",
    # Only on the live site. Restore the paired HTML before dependency collection.
    "trainers/oge-basics/decimal-practice.js",
    "assets/oge-reader-page.js", "assets/oge-reader-page.css",
    # Live prerequisite detours may leave the fixed inventory. They are public
    # navigation, like the navigator above; the original in-trainer help stays.
    "trainers/oge-basics/skill-support.js",
    "trainers/oge-basics/skill-support.css",
    "ege-baza/return-to-course.js", "learning/practice-entry.js",
    "trainers/oge-basics/percentages/percent-part-entry.js",
    "trainers/learning-bridge.js", "trainers/oge-learning.js",
    "trainers/task19-board-session.js", "trainers/oge-geometry-board-mode.js",
    "trainers/oge-geometry-board.js",
    # Native board adapters are integrations, never fixed-book dependencies.
    "trainers/oge-course-shared-mode.js",
    "trainers/oge-foundation-board.js",
    "trainers/oge-native-10-14-board.js",
    "trainers/oge-20-22-board.js",
    "trainers/oge-part2-geometry-board.js",
    "trainers/oge-1-5-trainers/percent-board.js",
    "trainers/oge-1-5-trainers/practical-board.js",
    "trainers/oge-1-5-trainers/practical-diagnostic-board.js",
}
NODE_ONLY = {"trainers/p2_core.js", "trainers/p3_families.js"}
PUBLIC_SKILL_SUPPORT_LOADER = '''  if(!window.MathExamBookEdition&&new URLSearchParams(location.search).get('learning')!=='1'&&!window.MathExamSkillSupport&&!document.querySelector('script[data-skill-support-loader],script[src*="skill-support.js"]')){
    const script=document.createElement('script');script.src='/trainers/oge-basics/skill-support.js?v=20261110';script.dataset.skillSupportLoader='';document.head.append(script);
  }
'''
STATIC_REF = re.compile(r'''["']([^"'\s<>`]+\.(?:js|css|json|png|jpg|jpeg|webp|gif|svg|woff2?)(?:[?#][^"'\s<>`]*)?)["']''')
ATTR = re.compile(r'''\b(href|src|poster|action)\s*=\s*(["'])(.*?)\2''', re.I | re.S)
SCRIPT = re.compile(r"<script\b[^>]*>.*?</script\s*>", re.I | re.S)
LINK = re.compile(r"<link\b[^>]*>", re.I)
ROOT_REF = re.compile(r'''(["'`])((?:https://mathexam\.space)?/(?:trainers|assets|oge|ege-baza|learning|courses|school|topics|foundations|downloads|lessons)(?:/[^"'`\s<>]*)?)(?=\1)''')


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encoded(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode()


def file_path(path):
    return path.lstrip("/") + ("index.html" if path.endswith("/") else "")


def resolve(source, reference):
    return urlsplit(urljoin(PUBLIC + "/" + source, html.unescape(reference)))


def local_path(source, reference):
    target = resolve(source, reference)
    if target.netloc != "mathexam.space" or target.scheme != "https":
        return None
    return file_path(target.path)


# The school-journey pilot belongs to the live site, not the fixed-edition
# entry. Restore exactly the reviewed predecessor; fail on partial or
# unexpected live-pilot markup instead of silently stripping other lessons.
PUBLIC_SCHOOL_HOME_INCLUDES = "<link rel=\"stylesheet\" href=\"/assets/school-journey-home.css\">\n<script defer src=\"/learning/division-course-map.js?v=multiplication-complete-20261019\"></script>\n<script defer src=\"/learning/preparation-map.js?v=multiplication-complete-20261019\"></script>\n<script defer src=\"/learning/school-journey.js?v=20261124-pilot3\"></script>\n<script defer src=\"/assets/school-journey-home.js?v=20261125-pilot4\"></script>\n"
PUBLIC_SCHOOL_HOME_SECTION = "<section class=\"section sj\" id=\"learning-journey\" aria-labelledby=\"sj-heading\"><div class=\"container\">\n  <p class=\"kicker\">Бесплатно · Без обязательной регистрации</p>\n  <h2 id=\"sj-heading\">Мой маршрут по математике</h2>\n  <p>Выберите цель и текущую тему. Можно начинать с любой точки, возвращаться к основам и продолжать работу в знакомом курсе.</p>\n  <p class=\"sj-note\">Первая версия общей карты. Короткие пробы помогают выбрать занятие; они не заменяют полную диагностику. Старшие темы пока соединены ссылками на действующие курсы.</p>\n  <div id=\"sj-fallback\" role=\"navigation\" aria-label=\"Быстрые переходы к учебным курсам\"><p><strong>Быстрые переходы:</strong> <a href=\"/foundations/\">Основы</a> · <a href=\"/equations/linear-pilot/\">Уравнения</a> · <a href=\"/geometry-course/\">Геометрия</a> · <a href=\"/courses/\">Курсы по классам</a> · <a href=\"/oge/\">ОГЭ</a> · <a href=\"/ege-baza/\">ЕГЭ база</a> · <a href=\"/ege-profil/\">ЕГЭ профиль</a></p></div>\n  <div id=\"sj-details\" hidden>\n    <div class=\"sj-controls\">\n      <label>Моя цель<select id=\"sj-goal\"></select></label>\n      <label>Тема, с которой хочу начать<select id=\"sj-topic\"></select></label>\n    </div>\n    <div class=\"sj-columns\">\n      <div class=\"sj-card\">\n        <h3 id=\"sj-title\"></h3><p>Открыть действующие учебные материалы:</p><ul id=\"sj-resources\"></ul>\n        <div id=\"sj-before-wrap\"><p>Если здесь трудно, можно проверить:</p><ul id=\"sj-before\"></ul></div>\n        <p id=\"sj-probe-note\"></p><form id=\"sj-probe\" novalidate></form>\n        <div id=\"sj-result\" role=\"status\" aria-live=\"polite\" hidden></div>\n      </div>\n      <div class=\"sj-card\">\n        <h3>Рекомендуемая последовательность</h3><p>Это не обязательные ступени. Можно выбрать любую тему и сразу перейти к экзамену или учебнику.</p>\n        <details><summary>Показать карту тем для моей цели</summary><ol id=\"sj-map\"></ol></details>\n        <p id=\"sj-target\"></p><p id=\"sj-storage\" class=\"sj-note\"></p>\n        <p><a href=\"/trainers/oge-basics/multiplication-division/arzhenikov-map.html#journey\">Открыть пространственную карту Арженикова</a></p>\n      </div>\n    </div>\n  </div>\n</div></section>\n"
PUBLIC_SCHOOL_HOME_CTA = "<a class=\"btn\" href=\"#learning-journey\">Найти свой учебный маршрут</a><a class=\"btn secondary\" href=\"/trainers/\">Выбрать тренажёр</a>"
BOOK_HOME_CTA = "<a class=\"btn\" href=\"/trainers/\">Выбрать тренажёр</a>"
# Exact public hero preceding the school journey (85a99711:index.html).
BOOK_HOME_HERO = '''<section class="hero" aria-labelledby="math-heading"><div class="container">
  <div class="hero-inner">
    <p class="kicker">5–11 классы · Бесплатно · В своём темпе</p>
    <h1 id="math-heading">Тренажёры по математике</h1>
    <p class="lead">От деления столбиком до ОГЭ и ЕГЭ.<br>Выберите тему, разберите пример и попробуйте сами.</p>
    <div class="actions"><a class="btn" href="/trainers/">Выбрать тренажёр</a><a class="btn secondary" href="/foundations/">Начать с основ</a></div>
  </div>
</div></section>
'''
PILOT_WORKSHOP_LINK = '    <p><a href="/school-discovery/">Попробовать мастерскую дробей</a></p>\n'
WORKSHOP_BOUNDARIES = (
    "<!-- school-home:assets-start -->", "<!-- school-home:assets-end -->",
    "<!-- school-home:hero-start -->", "<!-- school-home:hero-end -->",
)
PUBLIC_SCHOOL_HOME_ASSETS = {
    "assets/book-continue.js",
    "assets/home-topic-picker.css",
    "assets/home-topic-picker.js",
    "assets/school-discovery-carousel.css",
    "assets/school-discovery-carousel.js",
    "assets/school-discovery-model.css",
    "assets/school-discovery.js",
    "assets/school-entrance.css",
    "assets/school-journey-home.css",
    "assets/school-journey-home.js",
    "learning/division-course-map.js",
    "learning/preparation-map.js",
    "learning/school-journey.js",
}


def restore_book_home_hero(text):
    if "school-home:" in text:
        lines = re.findall(r"^.*school-home:.*\n?", text, re.M)
        if lines != [line + "\n" for line in WORKSHOP_BOUNDARIES]:
            raise ValueError("Public school workshop has malformed fixed-book boundaries")
        assets_start, assets_end, hero_start, hero_end = lines
        before_assets, rest = text.split(assets_start)
        assets, rest = rest.split(assets_end)
        between, rest = rest.split(hero_start)
        hero, after_hero = rest.split(hero_end)
        if (not assets or any("assets/school-discovery" not in line for line in assets.splitlines())
                or '<main id="main-content">' not in between or hero.count("<section") != 1
                or not hero.startswith('<section class="hero"') or not hero.endswith('</section>\n')):
            raise ValueError("Public school workshop boundaries encompass unexpected content")
        text = before_assets + between + BOOK_HOME_HERO + after_hero
    else:
        # The opt-in pilot used this one extra link inside the old hero.
        text = text.replace(PILOT_WORKSHOP_LINK, "", 1)
    if "school-discovery" in text or "school-home:" in text:
        raise ValueError("Public school workshop has additional references; review before packaging")
    return text


PUBLIC_PICKER_LEGACY_ASSETS = ('<link rel="stylesheet" href="/assets/home-topic-picker.css?v=20261201">\n'
                               '<script defer src="/assets/home-topic-picker.js?v=20261204"></script>\n')
PUBLIC_PICKER_ASSETS = ('<link rel="stylesheet" href="/assets/home-topic-picker.css?v=20261204">\n'
                        '<script defer src="/assets/home-topic-picker.js?v=20261204"></script>\n')
PUBLIC_PICKER_MENU = '<a href="/trainers/" data-home-view>Все тренажёры</a>'
PUBLIC_PICKER_VIEWER = '''<section id="home-viewer" class="home-viewer" aria-labelledby="home-view-title" hidden>
  <header class="home-view-bar">
    <div class="container">
      <h2 id="home-view-title" class="home-view-sr" tabindex="-1"></h2>
      <nav aria-label="Возврат к тренажёрам">
        <a href="#vybor">К выбору тренажёра</a>
        <a id="home-view-back" href="#vybor" hidden>Назад к теме</a>
      </nav>
      <a id="home-view-link" target="_blank" rel="noopener">Открыть в новой вкладке</a>
    </div>
  </header>
  <div id="home-view-stage"></div>
</section>
'''
PUBLIC_PICKER_START = '<div class="container home-picker" id="home-picker">\n'
PUBLIC_PICKER_END = '<nav aria-label="Семье и учителю"><a href="/lessons/">Семьям</a><a href="/pedagogam/">Педагогам</a></nav>\n  </div>\n</div>\n'
PUBLIC_PICKER_LEGACY_SHA = '122bfe2feb138feb9540212bdf2c1ce20ca5783ecc69d3e14f657a99c69fbab4'
PUBLIC_PICKER_SHA = '83b7bdcdf3281381bb93b4308e8a9484bf06fd9789d3f27fac60ed1908ad1e31'
PUBLIC_PERCENT_PICKER_SHA = 'd2a6fcdb286c03adafa37f11a5364f60ada53c3888e585a81954a5af6ea6a2d6'
PUBLIC_GEOMETRY_PICKER_SHA = '1cb32b6555567a62b59d3d00c102d83583eb5f9678eacc1350a91cab2f12f3ca'
PUBLIC_GEOMETRY_ROW = '        <li><a class="picker-card" href="/geometry-memory/"><span><span class="card-title">Геометрия по памяти</span><span class="card-note">Вспомни теорему, посмотри построение и реши задачу · 7–11 классы</span></span></a></li>\n'
PUBLIC_PERCENT_ROW = '        <li><a href="/trainers/prosto-procenty-6.html" style="display:block;padding:.9rem 1rem;border:1px solid var(--picker-line);border-radius:1rem;background:#fff;color:var(--picker-ink);text-decoration:none"><span class="lesson-title">Просто проценты с нуля · 6 класс</span><span class="lesson-note">Выбери 1% шоколадки, половину и четверть. 20 заданий с подсказками.</span></a></li>\n'
BOOK_HOME_SHA = '761f71864835bbfc13f72bb6c56513043690f2cd0adea4ed9169deafc514689c'
# Exact public-only deltas reviewed against 85a99711:index.html.
# Normalize the future-build source to the same old book home. No existing
# frozen edition, alias, manifest or historical verifier is changed.
PUBLIC_HOME_DELTA_20261210 = (
    ("  .math-home > .mathexam-mission { padding:16px 0 18px; }\n  .math-home.home-view-open > .mathexam-mission { display:none; }\n  .mathexam-mission #mission-title { margin:0; font-size:clamp(1.25rem, 2.1vw, 1.6rem); }\n  .mathexam-mission .mission-principles { list-style:none; margin:.75rem 0 0; padding:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.55rem 1.5rem; }\n  .mathexam-mission .mission-principles li { border-inline-start:3px solid #b87942; padding:.2rem 0 .2rem .75rem; font-family:\"PT Serif\", Georgia, serif; font-size:clamp(1rem, 1.8vw, 1.3rem); font-weight:700; line-height:1.35; overflow-wrap:break-word; min-width:0; }\n",
     ""),
    ("    .mathexam-mission .mission-principles { gap:.5rem .65rem; }\n    .mathexam-mission .mission-principles li { padding-inline-start:.5rem; }\n  }\n\n  @media (max-width:520px) {\n",
     ""),
    ("<script defer src=\"/assets/study-events.js\"></script>\n<script defer src=\"/assets/showcase-events.js\"></script>\n",
     ""),
    ("<section class=\"section mathexam-mission\" id=\"mission\" aria-labelledby=\"mission-title\">\n  <div class=\"container\">\n    <h2 id=\"mission-title\">Миссия MathExam</h2>\n    <ul class=\"mission-principles\">\n      <li>Знания — достояние каждого.</li>\n      <li>Свобода творчества — право учителя.</li>\n      <li>Технологии служат человеку.</li>\n      <li>Ни один ребёнок не должен считать себя безнадёжным.</li>\n    </ul>\n  </div>\n</section>\n\n",
     ""),
    ("      <a href=\"/pedagogam/\">Учителям</a>\n",
     ""),
    ("  <p class=\"home-catalog-link\"><a href=\"/books/oge-links.html\">Читателям «Курса молодого ОГЭшника»: открыть тренажёры и наглядные модели →</a></p>\n",
     ""),
    ("  <div class=\"actions\"><a class=\"btn\" href=\"/lessons/\">Форматы и стоимость занятий</a><a class=\"btn secondary\" href=\"/lessons/#examples\">Попробовать задания</a><a class=\"btn secondary\" href=\"/lessons/#contact\">Обсудить занятия</a></div>\n",
     "  <div class=\"actions\"><a class=\"btn\" href=\"/lessons/\">Занятия для 5–11 классов</a><a class=\"btn secondary\" href=\"/lessons/#examples\">Попробовать задания</a><a class=\"btn secondary\" href=\"/lessons/#contact\">Обсудить занятия</a></div>\n"),
)


# Exact public additions since #1131. These must occur together, in the
# reviewed positions. The new picker must restore the #1129 geometry picker
# before the existing chain of picker digests and the final BOOK_HOME_SHA.
PUBLIC_PRACTICE_LINK = '      <a href="/praktika/">Практикум</a>\n'
PUBLIC_HOME_DELTA_20261218 = (
    ('      <a href="/novinki/">Новинки</a>\n      <a href="/trainers/" data-home-view>Все тренажёры</a>\n',
     '      <a href="/trainers/" data-home-view>Все тренажёры</a>\n'),
    ('          <div id="jan-ege-2027" hidden style="margin-top:12px"><a style="color:#125743;font:600 16px/1.45 system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px" href="/lessons/january-2027/">Профильный ЕГЭ · январские интенсивы · 4 400 ₽ за курс →</a></div>\n          <script>if (Date.now() < Date.parse(\'2027-01-04T15:00:00+07:00\')) document.getElementById(\'jan-ege-2027\').hidden = false;</script>\n        </div>\n',
     '        </div>\n'),
    ('    <nav aria-label="Семье и учителю"><a href="/lessons/">Семьям</a><a href="/pedagogam/">Педагогам</a><a href="/partners/">Партнёрам</a></nav>\n',
     '    <nav aria-label="Семье и учителю"><a href="/lessons/">Семьям</a><a href="/pedagogam/">Педагогам</a></nav>\n'),
    ('          <a href="/kollegam/">Коллегам — как пользоваться тренажёрами на уроках и дома</a>.\n        </p>\n        <p class="byline">\n          Новые тренажёры и разборы — в группе\n',
     '          Новые тренажёры и разборы — в группе\n'),
    ('        <li><a href="/partners/">Партнёрам — рекомендовать занятия</a></li>\n        <li><a href="/">Главная</a></li>\n',
     '        <li><a href="/">Главная</a></li>\n'),
)


# The public bookmark must never run inside a fixed edition. Only the exact
# home from 832ca08c may lose this line, restoring the complete #1160 input.
PUBLIC_BOOK_CONTINUE = '<script defer src="/assets/book-continue.js"></script>\n'
PUBLIC_BOOK_CONTINUE_HOME_SHA = "97cd22861498fa05f0fbc202e95334f8663318b2902d351b42e84b0134443c98"
PUBLIC_PRACTICE_HOME_SHA = "ad4eda53008dde7709a493a8885a710e0517c1f294f834fa4e6a6ccad1cfaed0"


# Public startup only. Restore the complete prior homepage before stripping
# the bookmark. The complete input and output checks follow the workshop
# boundary diagnostics, so malformed workshop content keeps its own error.
PUBLIC_SPEED_HOME_SHA = "2fb30abcddad55791c02fa2d06a0679acb069790cb6c375865f6028a4c5a4b3c"
PUBLIC_SPEED_START = '<!-- Use the existing local font stacks. Fetch search resources with the first wave. -->'
PUBLIC_SPEED_BLOCK_SHA = "968213b3ec4fedd6c3d8d07151943a12e6a7d1cf2f2b5e356b471bfd85be3ddd"
PUBLIC_PREVIOUS_FONTS = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    '<link href="https://fonts.googleapis.com/css2?family=PT+Serif:wght@400;700&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet">\n'
)
PUBLIC_SPEED_HOME_DELTA = (
    ('  .math-home .site-footer h2 {margin:0 0 8px;font:bold .95rem/1.55 "PT Sans",system-ui,"Segoe UI",sans-serif;color:var(--ink)}\n'
     '  /* Reserve the search row while the local catalogue is loading. */\n'
     '  .math-home .mx-find-pending {min-height:84px;display:grid;align-content:center}\n',
     ""),
    ('<script defer src="/assets/lesson-funnel.js?v=20261227home"></script>\n',
     '<script defer src="/assets/lesson-funnel.js?v=20261026"></script>\n'),
    ('          <!-- The expiry check runs after the static links. -->\n',
     "          <script>if (Date.now() < Date.parse('2027-01-04T15:00:00+07:00')) document.getElementById('jan-ege-2027').hidden = false;</script>\n"),
    ('      <h2>MathExam</h2>\n',
     '      <h4>MathExam</h4>\n'),
    ('      <h2>Разделы</h2>\n',
     '      <h4>Разделы</h4>\n'),
    ('      <h2>Запись на занятия</h2>\n',
     '      <h4>Запись на занятия</h4>\n'),
    ('</section>\n'
     "<script>if (Date.now() < Date.parse('2027-01-04T15:00:00+07:00')) document.getElementById('jan-ege-2027').hidden = false;</script>\n",
     '</section>\n'),
)


# The live navigation and family links are outside the fixed edition. The
# zero-based, half-open line ranges are valid only for this exact input.
# Restore the full startup page first, then use the existing historical chain.
PUBLIC_LAYOUT_HOME_SHA = "ff776afd77de718d11880a9dfa5a05fa0e3425bbfefdcf9c570e3e5ecaa4841b"
PUBLIC_LAYOUT_HOME_DELTA = (
    (44, 45, "  const searchURL = '/assets/assistant/school-discovery.js?v=20261227home';\n"),
    (47, 48, "  style.href = '/assets/assistant/school-navigation.css?v=20261219';\n"),
    (101, 105, (
        "    if (front) front.textContent = 'Разберись на примере. Затем реши похожую задачу без подсказки.';\n"
        "    const access = node('nav','mx-school-roles');\n"
        "    access.setAttribute('aria-label','Как будете заниматься');\n"
        '    for (const [url,label] of [\n'
        "      ['/courses/','По учебнику'],['/topics/','По теме'],['/#ekzameny','ОГЭ и ЕГЭ'],['/pedagogam/','Учителю'],\n"
        "      ['/pedagogam/deepseek/','Создать тренажёр']\n"
        '    ]) {\n'
        "      const a = node('a','',label);\n"
        "      if (url === '/pedagogam/deepseek/') {\n"
        "        a.className='mx-web-course';\n"
        "        a.replaceChildren(node('span','','Веб-кодинг'),node('span','',label));\n"
        '      }\n'
        '      a.href = url;\n'
        '      access.append(a);\n'
        '    }\n'
        '    const account = menu?.querySelector(\'a[href$="/learning/#route"]\');\n'
        '    if(account) {\n'
        '      const shortcut = account.cloneNode(true);\n'
        "      shortcut.className='mx-account';\n"
        "      access.querySelector('.mx-web-course')?.before(shortcut);\n"
        '    }\n'
        "    one('#vybor .picker-introduction')?.before(access);\n"
        '\n'
    )),
    (109, 111, (
        "      const teacher = firstPanel?.querySelector('.picker-teacher');\n"
        '      if (placement.matches && teacher) teacher.before(choices);\n'
    )),
    (115, 137, (
        "    const fold = one('#mission .mission-principles');\n"
        "    const heading = one('#mission-title');\n"
        '    if (fold && heading && window.matchMedia) {\n'
        '      const compact = placement;\n'
        "      const control = button('mx-mission-button',heading.textContent);\n"
        "      const name = node('span','mx-mission-name',heading.textContent);\n"
        "      fold.id ||= 'mx-principles';\n"
        "      control.setAttribute('aria-controls',fold.id);\n"
        "      control.setAttribute('aria-expanded','false');\n"
        '      function refresh() {\n'
        '        control.hidden = !compact.matches;\n'
        '        name.hidden = compact.matches;\n'
        "        fold.hidden = compact.matches && control.getAttribute('aria-expanded') !== 'true';\n"
        '      }\n'
        '      heading.replaceChildren(name,control);\n'
        "      control.addEventListener('click',() => {\n"
        "        control.setAttribute('aria-expanded',String(control.getAttribute('aria-expanded') !== 'true'));\n"
    )),
    (138, 140, (
        '      });\n'
        "      compact.addEventListener?.('change',refresh);\n"
        '      refresh();\n'
        '    }\n'
    )),
    (162, 163, '<script defer src="/assets/school-journey-home.js?v=20261125-pilot4"></script>\n'),
    (172, 172, (
        '  .math-home > .mathexam-mission { padding:16px 0 18px; }\n'
        '  .math-home.home-view-open > .mathexam-mission { display:none; }\n'
        '  .mathexam-mission #mission-title { margin:0; font-size:clamp(1.25rem, 2.1vw, 1.6rem); }\n'
        '  .mathexam-mission .mission-principles { list-style:none; margin:.75rem 0 0; padding:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.55rem 1.5rem; }\n'
        '  .mathexam-mission .mission-principles li { border-inline-start:3px solid #b87942; padding:.2rem 0 .2rem .75rem; font-family:"PT Serif", Georgia, serif; font-size:clamp(1rem, 1.8vw, 1.3rem); font-weight:700; line-height:1.35; overflow-wrap:break-word; min-width:0; }\n'
        '  @media (max-width:520px) {\n'
        '    .mathexam-mission .mission-principles { gap:.5rem .65rem; }\n'
        '    .mathexam-mission .mission-principles li { padding-inline-start:.5rem; }\n'
        '  }\n'
        '\n'
    )),
    (183, 183, '<link rel="stylesheet" href="/assets/lesson-contacts.css?v=20261025">\n'),
    (194, 195, ''),
    (199, 199, (
        '<section class="section mathexam-mission" id="mission" aria-labelledby="mission-title">\n'
        '  <div class="container">\n'
        '    <h2 id="mission-title">Миссия MathExam</h2>\n'
        '    <ul class="mission-principles">\n'
        '      <li>Знания — достояние каждого.</li>\n'
        '      <li>Свобода творчества — право учителя.</li>\n'
        '      <li>Технологии служат человеку.</li>\n'
        '      <li>Ни один ребёнок не должен считать себя безнадёжным.</li>\n'
        '    </ul>\n'
        '  </div>\n'
        '</section>\n'
        '\n'
    )),
    (202, 203, '    <a class="logo" href="/">\n'),
    (207, 207, (
        '      <a href="/" aria-current="page">Главная</a>\n'
        '      <a href="/novinki/">Новинки</a>\n'
        '      <a href="/praktika/">Практикум</a>\n'
    )),
    (208, 210, (
        '      <a href="/oge/">ОГЭ</a>\n'
        '      <a href="/ege-baza/">ЕГЭ база</a>\n'
        '      <a href="/ege-profil/">ЕГЭ профиль</a>\n'
        '      <a href="/courses/">Учебные курсы</a>\n'
    )),
    (212, 213, '      <a href="/lessons/">Занятия с преподавателем</a>\n'),
    (224, 234, (
        '          <p class="picker-intro">На занятии мы разбираем трудный шаг вместе. Потом ученик решает похожую задачу сам.</p>\n'
        '          <div class="picker-teacher">\n'
        '            <a class="picker-author" href="/lessons/"><img src="/lessons/natalya-alyabeva.webp" alt="" width="44" height="44"><span><strong>Наталья Алябьева</strong><small>Репетитор, автор MathExam</small></span></a>\n'
        '            <div class="picker-first-actions"><a class="picker-contact" href="/lessons/#contact">Обсудить занятия</a><a class="picker-try" href="#sample-action">Попробовать задачу</a></div>\n'
        '          </div>\n'
        '          <div id="jan-ege-2027" hidden style="margin-top:12px"><a style="color:#125743;font:600 16px/1.45 system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px" href="/lessons/january-2027/">Профильный ЕГЭ · январские интенсивы · 4 400 ₽ за курс →</a></div>\n'
        '          <!-- The expiry check runs after the static links. -->\n'
    )),
    (245, 246, '          <a class="picker-next-demo" href="/lessons/demos/">Попробовать другие темы →</a>\n'),
    (251, 252, '          <span><span class="card-title">Не понимаю дроби</span><span class="card-note">Доли, общий знаменатель, запятая</span></span>\n'),
    (255, 256, '          <span><span class="card-title">Путаюсь в счёте</span><span class="card-note">Таблица, столбик, уголок</span></span>\n'),
    (259, 260, '          <span><span class="card-title">Не умею решать уравнения</span><span class="card-note">Найти x, раскрыть скобки</span></span>\n'),
    (263, 264, '          <span><span class="card-title">Путаюсь в процентах</span><span class="card-note">Проценты, отношения, пропорции</span></span>\n'),
    (267, 268, '          <span><span class="card-title">Трудно с геометрией</span><span class="card-note">Углы, треугольники, окружность</span></span>\n'),
    (271, 272, '          <span><span class="card-title">Трудно с ОГЭ или ЕГЭ</span><span class="card-note">Дроби, схемы, диаграммы, векторы</span></span>\n'),
    (276, 280, (
        '        <a href="/lessons/diagnostika/">Не знаю, с чего начать — пройти короткую диагностику</a>\n'
        '        <a class="examples-link" href="#school-discovery">Посмотреть интерактивные примеры</a>\n'
        '        <a href="/widgets/#daily">Решить задачу дня</a>\n'
    )),
    (285, 286, '      <h2 id="fraction-title" class="picker-title" tabindex="-1">Не понимаю дроби</h2>\n'),
    (290, 292, ''),
    (298, 299, ''),
    (303, 304, '      <h2 id="count-title" class="picker-title" tabindex="-1">Путаюсь в счёте</h2>\n'),
    (314, 315, ''),
    (319, 320, '      <h2 id="equation-title" class="picker-title" tabindex="-1">Не умею решать уравнения</h2>\n'),
    (329, 330, ''),
    (334, 335, '      <h2 id="percent-title" class="picker-title" tabindex="-1">Путаюсь в процентах</h2>\n'),
    (346, 347, ''),
    (351, 352, '      <h2 id="geometry-title" class="picker-title" tabindex="-1">Трудно с геометрией</h2>\n'),
    (363, 364, ''),
    (368, 373, (
        '      <h2 id="exam-title" class="picker-title" tabindex="-1">Трудно с ОГЭ или ЕГЭ</h2>\n'
        '      <p class="picker-intro">Выбери знакомый тип задания.</p>\n'
    )),
    (380, 381, ''),
    (382, 382, (
        '</div>\n'
        '<div class="container home-picker-resources">\n'
        '  <div class="home-workshop-nav">\n'
        '    <div class="actions"><a class="btn" href="#learning-journey">Найти свой учебный маршрут</a><a class="btn secondary" href="#vybor">Выбрать тренажёр</a><a class="btn secondary" href="/foundations/">Начать с основ</a></div>\n'
        '    <a href="/school-discovery/">Открыть мастерскую отдельно</a>\n'
        '    <a href="/school-discovery/atlas/">Карта навыков</a>\n'
        '  </div>\n'
        '  <div class="home-school-links">\n'
        '    <nav aria-label="Занятия по классу">\n'
        '      <a href="/foundations/"><strong>5–6 классы</strong> Числа и дроби</a>\n'
        '      <a href="/courses/"><strong>7–9 классы</strong> Школьный курс</a>\n'
        '      <span><strong>10–11 классы</strong> ЕГЭ · <a href="/ege-baza/">База</a> · <a href="/ege-profil/">Профиль</a></span>\n'
        '    </nav>\n'
        '    <nav aria-label="Семье и учителю"><a href="/lessons/">Семьям</a><a href="/pedagogam/">Педагогам</a><a href="/partners/">Партнёрам</a></nav>\n'
        '  </div>\n'
    )),
    (432, 432, '  <p class="kicker">Бесплатно · Без обязательной регистрации</p>\n'),
    (433, 434, (
        '  <p>Выберите цель и текущую тему. Можно начинать с любой точки, возвращаться к основам и продолжать работу в знакомом курсе.</p>\n'
        '  <p class="sj-note">Первая версия общей карты. Короткие пробы помогают выбрать занятие; они не заменяют полную диагностику. Старшие темы пока соединены ссылками на действующие курсы.</p>\n'
        '  <div id="sj-fallback" role="navigation" aria-label="Быстрые переходы к учебным курсам"><p><strong>Быстрые переходы:</strong> <a href="/foundations/">Основы</a> · <a href="/equations/linear-pilot/">Уравнения</a> · <a href="/geometry-course/">Геометрия</a> · <a href="/courses/">Курсы по классам</a> · <a href="/oge/">ОГЭ</a> · <a href="/ege-baza/">ЕГЭ база</a> · <a href="/ege-profil/">ЕГЭ профиль</a></p></div>\n'
    )),
    (441, 447, (
        '        <h3 id="sj-title"></h3><p>Открыть действующие учебные материалы:</p><ul id="sj-resources"></ul>\n'
        '        <div id="sj-before-wrap"><p>Если здесь трудно, можно проверить:</p><ul id="sj-before"></ul></div>\n'
        '        <p id="sj-probe-note"></p><form id="sj-probe" novalidate></form>\n'
        '        <div id="sj-result" role="status" aria-live="polite" hidden></div>\n'
    )),
    (448, 453, (
        '      <div class="sj-card">\n'
        '        <h3>Рекомендуемая последовательность</h3><p>Это не обязательные ступени. Можно выбрать любую тему и сразу перейти к экзамену или учебнику.</p>\n'
        '        <details><summary>Показать карту тем для моей цели</summary><ol id="sj-map"></ol></details>\n'
        '        <p id="sj-target"></p><p id="sj-storage" class="sj-note"></p>\n'
        '        <p><a href="/trainers/oge-basics/multiplication-division/arzhenikov-map.html#journey">Открыть пространственную карту Арженикова</a></p>\n'
    )),
    (456, 471, (
        '</div></section>\n'
        '<section class="section home-directions" aria-labelledby="where-to-start"><div class="container">\n'
        '  <h2 id="where-to-start">Что будем изучать?</h2>\n'
        '  <div class="entry-grid">\n'
        '    <article class="entry"><span class="kicker">Начать с простого</span><h3><a href="/foundations/">Математические основы</a></h3><p>Счёт, дроби, проценты и уравнения. Можно вернуться к трудному шагу.</p><a class="go" href="/foundations/">Подтянуть основы</a><a class="route-more" href="/trainers/long-division-stepwise.html">Деление столбиком (уголком)</a></article>\n'
        '    <article class="entry"><span class="kicker">Школьная программа</span><h3><a href="/courses/">Курсы по учебникам</a></h3><p>Выберите класс и учебник: Виленкин, Петерсон, Макарычев, Атанасян и другие.</p><a class="go" href="/courses/">Найти свой учебник</a></article>\n'
        '    <article class="entry"><span class="kicker">5–8 и 10 классы</span><h3><a href="/vpr/">Подготовка к ВПР</a></h3><p>Семь маршрутов по математике: объяснения, проверка каждого шага, самостоятельная практика и работа на общей доске.</p><a class="go" href="/vpr/">Выбрать класс и уровень</a></article>\n'
        '    <article class="entry" id="oge-models"><span class="kicker">9 класс</span><h3><a href="/oge/">ОГЭ по математике</a></h3><p>Шины, квартиры, графики и геометрия. Наглядные модели, задания 1–25 и пробники.</p><a class="go" href="/oge/">Перейти к ОГЭ</a><a class="route-more" href="/trainers/oge-course/">Все темы ОГЭ</a><a class="route-more" href="/oge/#oge-models">Рассмотреть модели ОГЭ</a><a class="route-more" href="/oge/variants/2027/">Пробники с ответами · PDF</a></article>\n'
        '    <article class="entry"><span class="kicker">11 класс</span><h3><a href="/ege-baza/">ЕГЭ · базовый уровень</a></h3><p>Повторение нужных навыков, задания по номерам и справочные листы.</p><a class="go" href="/ege-baza/">Открыть базовый ЕГЭ</a></article>\n'
        '    <article class="entry"><span class="kicker">10–11 классы</span><h3><a href="/ege-profil/">ЕГЭ · профильный уровень</a></h3><p>Алгебра, геометрия и задачи с развёрнутым решением.</p><a class="go" href="/ege-profil/">Открыть профильный ЕГЭ</a></article>\n'
        '    <article class="entry"><span class="kicker">7–11 классы</span><h3><a href="/geometry-course/">Геометрия</a></h3><p>Чертежи, построения и доказательства. От первых признаков равенства до стереометрии.</p><a class="go" href="/geometry-course/">Геометрия 7–9 классов</a><a class="route-more" href="/geometry-course/textbook/">Задачи по номерам учебника Атанасяна</a><a class="route-more" href="/stereo-course/textbook/">Геометрия 10–11 классов</a></article>\n'
        '  </div>\n'
        '  <p class="home-catalog-link"><a href="/books/">Книги для подготовки к ОГЭ и ЕГЭ по математике · PDF</a></p>\n'
        '  <p class="home-catalog-link"><a href="/books/oge-links.html">Читателям «Курса молодого ОГЭшника»: открыть тренажёры и наглядные модели →</a></p>\n'
        '  <p class="home-catalog-link"><a href="/trainers/">Все тренажёры — поиск по теме →</a></p>\n'
        '</div></section>\n'
        '<section class="section lesson-entry" aria-labelledby="other-lessons-title"><div class="container">\n'
        '  <p class="kicker">5–11 классы · ОГЭ · ЕГЭ базовый и профильный</p>\n'
        '  <h2 id="other-lessons-title">Если нужна помощь преподавателя</h2>\n'
        '  <p>Индивидуальные онлайн-занятия с Натальей Михайловной: от школьных тем до экзаменационных задач.</p>\n'
        '  <div class="actions"><a class="btn" href="/lessons/">Форматы и стоимость занятий</a><a class="btn secondary" href="/lessons/#examples">Попробовать задания</a><a class="btn secondary" href="/lessons/#contact">Обсудить занятия</a></div>\n'
    )),
    (473, 499, (
        '<!-- seo-topic-links:start -->\n'
        '<section class="section" aria-labelledby="topic-explanations">\n'
        '  <div class="container">\n'
        '    <h2 id="topic-explanations">Разобраться в одной теме</h2>\n'
        '    <p>Нажмите на название темы, чтобы посмотреть разбор, или сразу откройте тренировку.</p>\n'
        '    <div class="entry-grid">\n'
        '      <article class="entry"><h3><a href="/topics/metod-arzhenikova/">Метод Арженикова: считать и понимать</a></h3><p>Житейские задачи, действия с предметами и 24 исследования. Бесплатно онлайн и без интернета.</p><a class="go" href="/trainers/oge-basics/multiplication-division/arzhenikov-map.html">Открыть математический город →</a></article>\n'
        '      <article class="entry"><h3><a href="/topics/delenie-ugolkom/">Деление столбиком (уголком)</a></h3><p>От выбора первой цифры частного до деления десятичных дробей.</p><a class="go" href="/trainers/long-division-stepwise.html">Решать деление по шагам →</a></article>\n'
        '      <article class="entry"><h3><a href="/topics/obyknovennye-drobi/">Обыкновенные дроби</a></h3><p>Общий знаменатель, четыре действия и сокращение ответа.</p><a class="go" href="/trainers/oge-task6-fractions.html">Решать дроби из №6 ОГЭ →</a></article>\n'
        '      <article class="entry"><h3><a href="/topics/procenty/">Задачи на проценты</a></h3><p>Часть, целое и процент — три типа задач через пропорции.</p><a class="go" href="/trainers/oge-basics/percentages/percent-of-number-and-whole.html">Решать задачи на проценты →</a></article>\n'
        '      <article class="entry"><h3><a href="/topics/lineynye-uravneniya/">Линейные уравнения</a></h3><p>Скобки, подобные слагаемые, перенос и проверка корня.</p><a class="go" href="/trainers/oge-task9-equations.html">Решать уравнения из №9 ОГЭ →</a></article>\n'
        '      <article class="entry"><h3><a href="/topics/oge-geometriya/">Геометрия ОГЭ</a></h3><p>Связываем условие, чертёж и нужное свойство фигуры.</p><a class="go" href="/trainers/oge-task15-triangles.html">Решать задачи на треугольники →</a></article>\n'
        '    </div>\n'
        '    <p><a href="/topics/">Все разборы по темам →</a> · <a href="/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html">Диагностика практических задач ОГЭ</a></p>\n'
        '  </div>\n'
        '</section>\n'
        '<!-- seo-topic-links:end -->\n'
        '\n'
        '<section class="section">\n'
        '  <div class="container">\n'
        '    <h2>Как заниматься</h2>\n'
        '    <div class="cols-3">\n'
        '      <div><h3>1. Разберите пример</h3><p>Прочитайте условие. Проследите, откуда берётся каждый шаг решения.</p></div>\n'
        '      <div><h3>2. Попробуйте сами</h3><p>Решите похожее задание. Если застряли, воспользуйтесь доступной подсказкой или повторите основу.</p></div>\n'
        '      <div><h3>3. Проверьте понимание</h3><p>Решите новое задание без подсказок. При ошибке найдите трудный шаг и потренируйтесь ещё.</p></div>\n'
        '    </div>\n'
        '    <p class="byline">На занятиях с преподавателем начинайте с выданной ссылки.\n'
        '      Для самостоятельной работы выбирайте одну тему за раз.</p>\n'
    )),
    (502, 512, (
        '<div class="container">\n'
        '<!-- lesson-contacts:start -->\n'
        '<section class="me-contacts" aria-label="Занятия и новые материалы">\n'
        '  <div class="me-contact-grid">\n'
        '    <div class="me-contact-card"><p class="me-contact-label">Индивидуальные онлайн-занятия</p>\n'
        '      <h2>Нужна помощь с математикой?</h2>\n'
        '      <p>Разберём трудные шаги, вернёмся к нужным основам и потренируемся на похожих задачах. Занятия ведёт Наталья Михайловна, автор MathExam.</p>\n'
        '      <div class="me-contact-actions"><a class="me-contact-button" href="https://t.me/ladynata3000" target="_blank" rel="noopener noreferrer">Написать в Telegram</a><a class="me-contact-button me-contact-secondary" href="https://vk.ru/ladynata3000" target="_blank" rel="noopener noreferrer">Написать во ВКонтакте</a></div>\n'
        '      <p class="me-contact-note"><a href="/lessons/">Как проходят занятия →</a> · Можно написать класс и тему, с которой нужна помощь.</p>\n'
        '    </div>\n'
        '    <div class="me-contact-card me-contact-channel"><p class="me-contact-label">Материалы для самостоятельной работы</p>\n'
        '      <h2>Хотите другие задачи и новые темы?</h2>\n'
        '      <p>Подписывайтесь на разборы и тренажёры там, где вам удобно.</p>\n'
        '      <div class="me-contact-actions"><a class="me-contact-button me-contact-secondary" href="https://t.me/mathexamspace" target="_blank" rel="noopener noreferrer">Канал в Telegram</a><a class="me-contact-button me-contact-secondary" href="https://max.ru/join/KKMgzGoEUezcYD_sJGMdvP1hcy90-3sTiZvkRk1_I3c" target="_blank" rel="noopener noreferrer">Канал в MAX</a></div><p class="me-contact-note">Также <a href="https://vk.com/mathexamspace" target="_blank" rel="noopener noreferrer">группа ВКонтакте</a> и <a href="https://dzen.ru/mathexamspace" target="_blank" rel="noopener noreferrer">Дзен</a>.</p>\n'
    )),
    (515, 518, (
        '<!-- lesson-contacts:end -->\n'
        '</div>\n'
        '<!-- ==================== ОБ АВТОРЕ ==================== -->\n'
        '<section class="section">\n'
    )),
    (519, 526, (
        '    <div class="author">\n'
        '      <div class="author-mark" aria-hidden="true">НМ</div>\n'
        '      <div>\n'
        '        <h2>От автора</h2>\n'
        '        <p>\n'
        '          Меня зовут Наталья Михайловна. Много лет я работала учителем математики\n'
        '          в школе, сейчас занимаюсь с учениками как репетитор и делаю интерактивные\n'
        '          тренажёры — по тем темам, где детям нужнее всего спокойная,\n'
        '          многократная отработка.\n'
        '        </p>\n'
        '        <p>\n'
        '          Тренажёры не заменяют учителя. Объяснить, увлечь, заметить, где ребёнок\n'
        '          «поплыл», — это работа живого человека. Тренажёр берёт на себя рутину:\n'
        '          терпеливо проверяет, подсказывает и даёт столько попыток, сколько нужно,\n'
        '          чтобы навык закрепился.\n'
        '        </p>\n'
        '        <p class="byline">\n'
        '          <a href="/kollegam/">Коллегам — как пользоваться тренажёрами на уроках и дома</a>.\n'
        '        </p>\n'
        '        <p class="byline">\n'
        '          Новые тренажёры и разборы — в группе\n'
        '          <a href="https://vk.com/mathexamspace" rel="noopener">ВКонтакте</a> и на канале в\n'
        '          <a href="https://dzen.ru/mathexamspace" rel="noopener">Дзене</a>.\n'
        '        </p>\n'
        '      </div>\n'
        '    </div>\n'
    )),
    (529, 529, (
        '</main>\n'
        '\n'
        '<!-- ==================== ФУТЕР (единый для всего сайта) ==================== -->\n'
    )),
    (530, 531, '  <div class="container">\n'),
    (532, 548, (
        '      <h2>MathExam</h2>\n'
        '      <p>Интерактивные тренажёры по математике.<br>\n'
        '      Помогают учителю и ученику — не заменяют их.</p>\n'
    )),
    (550, 556, (
        '      <h2>Разделы</h2>\n'
        '      <ul>\n'
        '        <li><a href="/pedagogam/">Педагогам — материалы для урока</a></li>\n'
        '        <li><a href="/partners/">Партнёрам — рекомендовать занятия</a></li>\n'
        '        <li><a href="/">Главная</a></li>\n'
        '        <li><a href="/trainers/">Каталог тренажёров</a></li>\n'
        '        <li><a href="/courses/">Курсы по учебникам</a></li>\n'
        '        <li><a href="/oge/">ОГЭ по математике</a></li>\n'
        '        <li><a href="/ege-baza/">ЕГЭ база</a></li>\n'
        '        <li><a href="/ege-profil/">ЕГЭ профиль</a></li>\n'
        '        <li><a href="/foundations/">Математические основы — отдельный курс</a></li>\n'
        '        <li><a href="/trainers/oge-basics/">ПредОГЭ — быстрый выбор навыка</a></li>\n'
        '        <li><a href="https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route">Мой кабинет</a></li>\n'
        '      </ul>\n'
        '    </div>\n'
        '    <div>\n'
        '      <h2>Запись на занятия</h2>\n'
        '      <ul>\n'
        '        <li><a href="https://t.me/ladynata3000">Написать в Telegram</a></li>\n'
        '        <li><a href="https://vk.ru/ladynata3000">Написать во ВКонтакте</a></li>\n'
        '        <li><a href="https://t.me/mathexamspace">Канал в Telegram</a></li>\n'
        '        <li><a href="https://max.ru/join/KKMgzGoEUezcYD_sJGMdvP1hcy90-3sTiZvkRk1_I3c">Канал в MAX</a></li>\n'
        '        <li><a href="https://vk.com/mathexamspace" rel="noopener">Группа ВКонтакте</a></li>\n'
        '        <li><a href="https://dzen.ru/mathexamspace" rel="noopener">Дзен</a></li>\n'
        '        <li><a href="mailto:nata4os@bk.ru">Написать письмо</a></li>\n'
        '      </ul>\n'
    )),
    (558, 563, (
        '  <div class="footer-bottom">\n'
        '    <p id="other-courses"><a class="lab-link" href="/laboratory/">Лаборатория репетитора</a></p>\n'
        '    MathExam · mathexam.space · Наталья Михайловна\n'
    )),
    (565, 565, '\n'),
)


# Undo the public entrance and the #1375 cache tag in order. As for the
# layout below, line ranges apply only to a byte-for-byte reviewed input.
PUBLIC_ATLAS_HOME_SHA = "346c835db00ef3607fd80c8de1ae7c879b7420ebfc6b9eef349de16c4a9140ba"
PUBLIC_RETURN_HOME_SHA = "3284f3495816acf5d20ceadc4e9667cfe27203583dbfe8f2016b09bc5ee324ea"
PUBLIC_ATLAS_HOME_DELTA = (
    (159, 161, ""),
    (164, 165, '<script defer src="/assets/school-journey-home.js?v=20261230return"></script>\n'),
    (197, 200, ""),
    (225, 226, ""),
    (287, 291, ""),
    (366, 368, ""),
    (389, 390, ""),
    (593, 594, "<script>if (Date.now() < Date.parse('2027-01-04T15:00:00+07:00')) "
               "document.getElementById('jan-ege-2027').hidden = false;</script>\n"),
)


# #1390 changed one public paragraph. Only the exact live homepage can
# take this path, and the previous whole page must be recovered byte for byte.
PUBLIC_RATES_HOME_SHA = "f463a016447c9eabac481aec017665ef00d74957a83db234f259a0e3d68667f3"
PUBLIC_RATES_LINE = '      <p>Цены для новых учеников за 55\xa0минут<br>Индивидуально — <b>2\xa0500\xa0₽</b>.<br>Мини-группа до\xa04\xa0человек — <b>1\xa0000\xa0₽</b> с\xa0ученика.<br>Прежние договорённости сохраняются.</p>\n'
PREVIOUS_RATES_LINE = '      <p><b>1\xa0600\xa0₽</b> за 55 минут индивидуально · <b>800\xa0₽</b> за занятие с ученика в группе до четырёх человек.</p>\n'


# The public lesson changes the cache keys only. Restore all three references
# together before applying the independently pinned rates and layout deltas.
PUBLIC_FIRST_LESSON_SHA = "2bf362eeabe558e1a32273f554826694039c9642a28e5e35658abde17398e05d"
PUBLIC_FIRST_LESSON_VERSION = "20261231lesson"
PUBLIC_PROOF_HOME_SHA = "f16b2a4ef52b1b00d2c9e6a99404d19f23f407d99dc302b3e8b21f12d152587c"
PUBLIC_AUTHOR_HOME_SHA = "b1778b4a9d36e0d6d34641d2e8cc0baf41838eaca0c2bf8e9c6acdb4f5b82221"
PUBLIC_AUTHOR_LINKS = (
    '      <a href="/pedagogam/konstruktor/">Конструктор тренажёров без кода</a>\n'
    '      <a href="/pedagogam/konstruktor/#site">Собрать сайт для класса</a>\n'
)
PUBLIC_PAIRS_HOME_SHA = "2a6791f852f7715f11a532ba19796d357c7795d51736bc09a66f2ba1b51eba84"
PUBLIC_RIBBON_HOME_SHA = "e7e7ccb841e94032451d6117418fb0f18046f47f08e2c8ba9d7f94e53b1d5a2b"
PUBLIC_DISCOVERY_HOME_SHA = "863d1116f2aecbec352563052a2b60a7a62aa6fe8d484bdd0be66360856a52b7"
PUBLIC_TEACHER_HOME_SHA = "91ef840e668dd2fc205c51651e087c7688d5e05f33e87aadca315e2cbb22e8e3"

PUBLIC_MCKO_HOME_SHA = "9e51707c54c4b0f1c8122436b0579232c2ecb9fcdaf558df6c1cd5ecb8ff4933"
PUBLIC_SEARCH_HOME_SHA = "287e0cb435963db57ae3064507e1c1a446550d752734b4ecf231f648847eb50c"


# The public front and the division link are excluded from fixed editions.
# Restore only complete reviewed byte sequences. Keep the old search, layout
# and fixed book checks independent of the current public navigation.
PUBLIC_DIVISION_HOME_SHA = "2ff7f15def719c6f0e3fa5e7b67050366985e789ded338c5d946f66513f68ad7"
PUBLIC_FRONT_HOME_SHA = "cdcc64e3dc2f31e361287b4da215321f7de68da841a14e6a2fe5e8dc3cec63af"
PUBLIC_DIVISION_LINK = '<a href="/school/index.html?course=vilenkin5#lesson/v5f-division-column">Куда пропал ноль в частном? 404 : 2 · Виленкин, 5 класс</a>'
PUBLIC_FRONT_DELTA = (
    (141, 142, '    front?.after(pending);\n'),
    (160, 161, '<script defer blocking="render" src="/assets/atlas-entrance.js?v=20270101mcko"></script>\n'),
    (199, 201, ''),
    (202, 203, ''),
    (204, 205, '<body class="math-home">\n'),
    (229, 244, ''),
    (245, 252, ''),
    (255, 256, '          <h2 id="home-title" tabindex="-1">Что сейчас трудно?</h2>\n'),
    (308, 311, '        <a href="#learning-journey">Подобрать занятие</a>\n'),
    (314, 315, ''),
    (576, 579, ''),
)


def _undo_home_front(text):
    if sha(text.encode()) == PUBLIC_DIVISION_HOME_SHA:
        text = text.replace(PUBLIC_DIVISION_LINK, "", 1)
        if sha(text.encode()) != PUBLIC_FRONT_HOME_SHA:
            raise ValueError("Public school journey changed; division did not restore front")
    if sha(text.encode()) != PUBLIC_FRONT_HOME_SHA:
        return text
    lines = text.splitlines(keepends=True)
    for start, end, prior in reversed(PUBLIC_FRONT_DELTA):
        lines[start:end] = [prior]
    previous = "".join(lines)
    if sha(previous.encode()) != PUBLIC_SEARCH_HOME_SHA:
        raise ValueError("Public school journey changed; front did not restore search")
    return previous


def _undo_home_search(text):
    text = _undo_home_front(text)
    # The visible page heading, picker label and stylesheet form one revision.
    if sha(text.encode()) != PUBLIC_SEARCH_HOME_SHA:
        return text
    previous = text.replace("atlas-entrance.css?v=20270101search", "atlas-entrance.css?v=20270101teacher", 1)
    previous = previous.replace(
        'aria-labelledby="home-heading">\n      <h1 id="home-heading">Тренажёры по математике</h1>',
        'aria-labelledby="home-title">', 1)
    previous = previous.replace(
        '<p class="picker-kicker">5–11 классы · Бесплатно</p>\n'
        '          <h2 id="home-title" tabindex="-1">Что сейчас трудно?</h2>',
        '<p class="picker-kicker">Тренажёры по математике · 5–11 классы · Бесплатно</p>\n'
        '          <h1 id="home-title" tabindex="-1">Что сейчас трудно?</h1>', 1)
    if sha(previous.encode()) != PUBLIC_MCKO_HOME_SHA:
        raise ValueError("Public school journey changed; search did not restore the reviewed home")
    return previous


def _undo_home_mcko(text):
    # #1420 adds one public catalogue card and its two matching asset versions.
    if sha(text.encode()) != PUBLIC_MCKO_HOME_SHA:
        return text
    previous = text.replace("atlas-entrance.js?v=20270101mcko", "atlas-entrance.js?v=20270101teacher", 1)
    previous = previous.replace("school-journey-home.js?v=20270101mcko", "school-journey-home.js?v=20261230grid", 1)
    previous = previous.replace("Выбрать ВПР, МЦКО, ОГЭ или ЕГЭ", "Выбрать ВПР, ОГЭ или ЕГЭ", 1)
    previous = previous.replace('      <article><h3><a class="go" href="/mcko/">Подготовка к МЦКО</a></h3></article>\n', "", 1)
    if sha(previous.encode()) != PUBLIC_TEACHER_HOME_SHA:
        raise ValueError("Public school journey changed; MCKO did not restore the reviewed home")
    return previous


def _undo_home_teacher(text):
    # Only the matching pair of cache keys belongs to this public release.
    if sha(text.encode()) != PUBLIC_TEACHER_HOME_SHA:
        return text
    previous = text.replace("/assets/atlas-entrance.js?v=20270101teacher",
                            "/assets/atlas-entrance.js?v=20261231ribbon", 1)
    previous = previous.replace("/assets/atlas-entrance.css?v=20270101teacher",
                                "/assets/atlas-entrance.css?v=20261231pairs", 1)
    if sha(previous.encode()) != PUBLIC_DISCOVERY_HOME_SHA:
        raise ValueError("Public school journey changed; teacher did not restore #1413 home")
    return previous


def _undo_home_discovery(text):
    # #1413 introduced two workshop links per scene and three new asset keys.
    if sha(text.encode()) != PUBLIC_DISCOVERY_HOME_SHA:
        return text
    previous = text
    for asset, current, old in (
        ("home-topic-picker.js", "20270101resume", "20261204"),
        ("school-discovery-carousel.css", "20270101resume", "20261204-questions"),
        ("school-discovery-carousel.js", "20261231focus", "20261204-questions"),
    ):
        previous = previous.replace(f"/assets/{asset}?v={current}", f"/assets/{asset}?v={old}", 1)
    for topic, title in (
        ("percent", "цена со скидкой"), ("pythagoras", "теорема Пифагора"),
        ("graph", "линейная функция"), ("probability", "случайный опыт"),
        ("derivative", "производная"), ("section", "сечения куба"),
    ):
        url = f"/trainers/discovery-workshop.html?topic={topic}&amp;"
        links = (f'<div class="mx-paths"><a class="mx-explore" id="mx-explore-{topic}" '
                 f'href="{url}from=gallery">Начать с опыта</a><a class="mx-practice" '
                 f'id="mx-practice-{topic}" href="{url}start=practice">Решать по шагам →</a></div>')
        previous = previous.replace(
            links, f'<a class="mx-practice" href="{url}start=practice">Продолжить: {title} →</a>', 1)
    if sha(previous.encode()) != PUBLIC_RIBBON_HOME_SHA:
        raise ValueError("Public school journey changed; discovery did not restore ribbon home")
    return previous


def _undo_home_ribbon(text):
    # Only the public JS cache key changed since #1405. Authenticate both pages.
    if sha(text.encode()) != PUBLIC_RIBBON_HOME_SHA:
        return text
    previous = text.replace("/assets/atlas-entrance.js?v=20261231ribbon",
                            "/assets/atlas-entrance.js?v=20261231author", 1)
    if sha(previous.encode()) != PUBLIC_PAIRS_HOME_SHA:
        raise ValueError("Public school journey changed; ribbon did not restore #1405 home")
    return previous


def _undo_home_pairs(text):
    # #1405 changed the stylesheet key while retaining both #1401 teacher links.
    if sha(text.encode()) != PUBLIC_PAIRS_HOME_SHA:
        return text
    previous = text.replace("/assets/atlas-entrance.css?v=20261231pairs",
                            "/assets/atlas-entrance.css?v=20261231proof", 1)
    if sha(previous.encode()) != PUBLIC_AUTHOR_HOME_SHA:
        raise ValueError("Public school journey changed; pairs did not restore #1401 home")
    return previous


def _undo_home_author(text):
    # #1401 added both teacher links and changed the JS key in the same page.
    if sha(text.encode()) != PUBLIC_AUTHOR_HOME_SHA:
        return text
    previous = text.replace("/assets/atlas-entrance.js?v=20261231author",
                            "/assets/atlas-entrance.js?v=20261231lesson", 1)
    previous = previous.replace(PUBLIC_AUTHOR_LINKS, "", 1)
    if sha(previous.encode()) != PUBLIC_PROOF_HOME_SHA:
        raise ValueError("Public school journey changed; author did not restore #1399 home")
    return previous


def _undo_home_proof(text):
    # #1399 only changed the public stylesheet version relative to #1397.
    if sha(text.encode()) != PUBLIC_PROOF_HOME_SHA:
        return text
    previous = text.replace("/assets/atlas-entrance.css?v=20261231proof",
                            "/assets/atlas-entrance.css?v=20261231lesson", 1)
    if sha(previous.encode()) != PUBLIC_FIRST_LESSON_SHA:
        raise ValueError("Public school journey changed; proof did not restore #1397 home")
    return previous


def _undo_home_lesson(text):
    text = _undo_home_search(text)
    text = _undo_home_mcko(text)
    text = _undo_home_teacher(text)
    text = _undo_home_discovery(text)
    text = _undo_home_ribbon(text)
    text = _undo_home_pairs(text)
    text = _undo_home_author(text)
    text = _undo_home_proof(text)
    if sha(text.encode()) != PUBLIC_FIRST_LESSON_SHA:
        return text
    for asset, version in (
        ("atlas-entrance.js", "20261230"),
        ("atlas-entrance.css", "20261230"),
        ("assistant/school-discovery.js", "20261227routes"),
    ):
        reference = f"/assets/{asset}?v="
        text = text.replace(reference + PUBLIC_FIRST_LESSON_VERSION, reference + version, 1)
    if sha(text.encode()) != PUBLIC_RATES_HOME_SHA:
        raise ValueError("Public school journey changed; lesson did not restore rates home")
    return text


def _undo_home_rates(text):
    if sha(text.encode()) != PUBLIC_RATES_HOME_SHA:
        return text
    previous = text.replace(PUBLIC_RATES_LINE, PREVIOUS_RATES_LINE, 1)
    if sha(previous.encode()) != PUBLIC_ATLAS_HOME_SHA:
        raise ValueError("Public school journey changed; rates did not restore atlas home")
    return previous


def _undo_home_entrance(text):
    text = _undo_home_lesson(text)
    text = _undo_home_rates(text)
    if sha(text.encode()) == PUBLIC_ATLAS_HOME_SHA:
        lines = text.splitlines(keepends=True)
        for start, end, prior in reversed(PUBLIC_ATLAS_HOME_DELTA):
            lines[start:end] = [prior]
        text = "".join(lines)
        if sha(text.encode()) != PUBLIC_RETURN_HOME_SHA:
            raise ValueError("Public school journey changed; entrance did not restore #1375 home")
    if sha(text.encode()) == PUBLIC_RETURN_HOME_SHA:
        text = text.replace("school-journey-home.js?v=20261230return",
                            "school-journey-home.js?v=20261227route", 1)
        if sha(text.encode()) != PUBLIC_LAYOUT_HOME_SHA:
            raise ValueError("Public school journey changed; #1375 did not restore layout home")
    return text


def _undo_home_layout(text):
    text = _undo_home_entrance(text)
    if 'href="/assets/school-entrance.css' not in text:
        return text
    if sha(text.encode()) != PUBLIC_LAYOUT_HOME_SHA:
        # Preserve the workshop diagnostics on a rejected page. Exclude only
        # the public search and picker references outside the two boundaries.
        if 'class="math-home mx-front"' in text:
            text = text.replace('<a href="#school-discovery">Все 10 открытий</a>', '', 1)
            text = text.replace('<a data-at-open="7-9" href="/school-discovery/grid-area.html">Площадь по плану</a>', '', 1)
        for reference in (
            "'/assets/assistant/school-discovery.js?v=20261227routes'",
            "'/assets/assistant/school-discovery.js?v=20261231lesson'",
            '"#school-discovery"',
            '"/?discovery=balance#school-discovery"',
            '"/?discovery=pythagoras#school-discovery"',
            '"/?discovery=section3d#school-discovery"',
            '"/school-discovery/"',
            '"/school-discovery/atlas/"',
            '"/school-discovery/grid-area.html#week"',
            '"/school-discovery/grid-area.html"',
            '"/school-discovery/grid-area.html"',
        ):
            text = text.replace(reference, "", 1)
        restore_book_home_hero(text)
        raise ValueError("Public school journey changed; unreviewed homepage layout")
    lines = text.splitlines(keepends=True)
    for start, end, prior in reversed(PUBLIC_LAYOUT_HOME_DELTA):
        lines[start:end] = [prior]
    previous = "".join(lines)
    if sha(previous.encode()) != PUBLIC_SPEED_HOME_SHA:
        raise ValueError("Public school journey changed; layout did not restore startup home")
    return previous


def _undo_home_startup(text):
    if PUBLIC_SPEED_START not in text:
        return text
    # Match the entire inline loader by digest without maintaining another copy.
    start = text.index(PUBLIC_SPEED_START)
    end = text.find("</script>\n", start)
    block = text[start:end + len("</script>\n")]
    if end == -1 or text.count(PUBLIC_SPEED_START) != 1 or sha(block.encode()) != PUBLIC_SPEED_BLOCK_SHA:
        raise ValueError("Public school journey changed; unreviewed startup script")
    text = text.replace(block, PUBLIC_PREVIOUS_FONTS, 1)
    for current, previous in PUBLIC_SPEED_HOME_DELTA:
        if text.count(current) != 1:
            raise ValueError("Public school journey changed; missing or duplicate startup block")
        text = text.replace(current, previous, 1)
    return text


def restore_geometry_home(text):
    text = _undo_home_layout(text)
    if sha(text.encode()) == PUBLIC_SPEED_HOME_SHA:
        text = _undo_home_startup(text)
    error = "Public school journey changed; review the public home additions"
    if "book-continue" in text:
        if text.count(PUBLIC_BOOK_CONTINUE) != 1:
            raise ValueError(error)
        text = text.replace(PUBLIC_BOOK_CONTINUE, "", 1)
    if PUBLIC_PRACTICE_LINK in text:
        navigation = '      <a href="/novinki/">Новинки</a>\n      <a href="/praktika/">Практикум</a>\n'
        if text.count(navigation) != 1:
            raise ValueError(error)
        text = text.replace(navigation, '      <a href="/novinki/">Новинки</a>\n', 1)
    for live, previous in PUBLIC_HOME_DELTA_20261218:
        if text.count(live) != 1:
            raise ValueError(error)
        text = text.replace(live, previous, 1)
    return text


def strip_public_topic_picker(text):
    text = _undo_home_layout(text)
    markers = ('home-picker', 'home-topic-picker', 'home-viewer', 'data-home-view')
    if not any(marker in text for marker in markers):
        return text, False
    error = "Public school journey changed; review the topic picker before packaging"
    variants = [(PUBLIC_PICKER_ASSETS, PUBLIC_PICKER_SHA, True),
                (PUBLIC_PICKER_LEGACY_ASSETS, PUBLIC_PICKER_LEGACY_SHA, False)]
    matched = [(assets, sha, current) for assets, sha, current in variants if text.count(assets) == 1]
    if len(matched) != 1:
        raise ValueError(error)
    assets, picker_sha, current = matched[0]
    latest = current and ('href="/novinki/"' in text or 'id="jan-ege-2027"' in text)
    if latest:
        text = restore_geometry_home(text)
    for marker in (PUBLIC_PICKER_START, PUBLIC_PICKER_END, PUBLIC_PICKER_MENU, PUBLIC_PICKER_VIEWER):
        if text.count(marker) != 1:
            raise ValueError(error)
    start = text.index(PUBLIC_PICKER_START)
    end = text.index(PUBLIC_PICKER_END) + len(PUBLIC_PICKER_END)
    # The reviewed block may be stripped only in its original order and exact bytes.
    picker = text[start:end]
    if latest and sha(picker.encode()) != PUBLIC_GEOMETRY_PICKER_SHA:
        raise ValueError(error)
    # The public-only geometry link in #1129 must reduce to the exact preceding picker.
    if current and sha(picker.encode()) == PUBLIC_GEOMETRY_PICKER_SHA:
        if picker.count(PUBLIC_GEOMETRY_ROW) != 1:
            raise ValueError(error)
        picker = picker.replace(PUBLIC_GEOMETRY_ROW, "", 1)
        if sha(picker.encode()) != PUBLIC_PERCENT_PICKER_SHA:
            raise ValueError(error)
    if current and sha(picker.encode()) == PUBLIC_PERCENT_PICKER_SHA:
        if picker.count(PUBLIC_PERCENT_ROW) != 1:
            raise ValueError(error)
        picker = picker.replace(PUBLIC_PERCENT_ROW, "", 1)
    if sha(picker.encode()) != picker_sha:
        raise ValueError(error)
    restored = (text[:start] + text[end:]).replace(assets, '', 1)
    restored = restored.replace(PUBLIC_PICKER_VIEWER, '', 1)
    restored = restored.replace(PUBLIC_PICKER_MENU, PUBLIC_PICKER_MENU.replace(' data-home-view', ''), 1)
    if current:
        for live, historical in PUBLIC_HOME_DELTA_20261210:
            if restored.count(live) != 1:
                raise ValueError(error)
            restored = restored.replace(live, historical, 1)
    if any(marker in restored for marker in ("mathexam-mission", "study-events.js", "showcase-events.js",
                                             'href="/books/oge-links.html"', 'href="/pedagogam/">Учителям',
                                             "Форматы и стоимость занятий")):
        raise ValueError(error)
    if any(marker in restored for marker in markers):
        raise ValueError(error)
    return restored, True


# Check the complete reviewed inputs too, after the more specific boundary
# checks have reported any malformed workshop or picker.
PUBLIC_DECEMBER_HOMES = {
    "acc513aa6bf17a5345901c7501fbec0cc717868137ddb6e2d6b252215e12c7dd",  # 57e11bae
    PUBLIC_PRACTICE_HOME_SHA,  # #1160
    PUBLIC_BOOK_CONTINUE_HOME_SHA,
}


def strip_public_school_home(text):
    text = _undo_home_layout(text)
    raw = _undo_home_startup(text)
    current_picker = PUBLIC_PICKER_ASSETS in raw
    restored = remove_school_journey(raw)
    if raw != text and (sha(text.encode()) != PUBLIC_SPEED_HOME_SHA or
                        sha(raw.encode()) != PUBLIC_BOOK_CONTINUE_HOME_SHA):
        raise ValueError("Public school journey changed; unreviewed homepage startup")
    text = restored
    if "book-continue" in raw and (
            sha(raw.encode()) != PUBLIC_BOOK_CONTINUE_HOME_SHA or
            sha(raw.replace(PUBLIC_BOOK_CONTINUE, "", 1).encode()) != PUBLIC_PRACTICE_HOME_SHA):
        raise ValueError("Public school journey changed; unreviewed bookmark or previous home")
    if (current_picker and ('href="/novinki/"' in raw or 'id="jan-ege-2027"' in raw)
            and sha(raw.encode()) not in PUBLIC_DECEMBER_HOMES):
        raise ValueError("Public school journey changed; unreviewed December home")
    if current_picker and sha(text.encode()) != BOOK_HOME_SHA:
        raise ValueError("Public school journey changed; restored historical home differs")
    return text


def remove_school_journey(text):
    text, removed_picker = strip_public_topic_picker(text)
    markers = ('id="learning-journey"', 'href="#learning-journey"',
               "assets/school-journey-home.", "learning/school-journey.js",
               "learning/preparation-map.js", "learning/division-course-map.js")
    if not any(marker in text for marker in markers):
        return restore_book_home_hero(text)
    required = (PUBLIC_SCHOOL_HOME_INCLUDES, PUBLIC_SCHOOL_HOME_SECTION)
    if not removed_picker:
        required += (PUBLIC_SCHOOL_HOME_CTA,)
    for block in required:
        if text.count(block) != 1:
            raise ValueError("Public school journey changed; review the fixed-book boundary")
    text = text.replace(PUBLIC_SCHOOL_HOME_INCLUDES, "", 1)
    text = text.replace(PUBLIC_SCHOOL_HOME_SECTION, "", 1)
    if not removed_picker:
        text = text.replace(PUBLIC_SCHOOL_HOME_CTA, BOOK_HOME_CTA, 1)
    if any(marker in text for marker in markers):
        raise ValueError("Public school journey has additional references; review before packaging")
    return restore_book_home_hero(text)


# The graph lesson's live contact action must not be imported into a fixed
# book build. Retain the exact versions before and after the optional percent entry.
PRE_PERCENT_GRAPH_WAYFINDING = "/* The board/cabinet owns navigation inside its embedded trainer. */\n(function () {\n  'use strict';\n  const nav = document.querySelector('nav.oge-wayfinding');\n  if (!nav) return;\n  if (window.self !== window.top || new URLSearchParams(location.search).get('board') === '1') {\n    nav.hidden = true;\n    return;\n  }\n\n  // This route is opened only by the graph example on the teacher's page.\n  if (location.pathname !== '/trainers/oge-task11-graphs-trainer.html' ||\n      location.search !== '?from=lessons' || location.protocol === 'file:') return;\n  const check = document.getElementById('m4-check');\n  const explanation = document.getElementById('m4-show');\n  const success = document.getElementById('m4-good');\n  const next = document.getElementById('m4-next');\n  if (!check || !explanation || !success || !next) return;\n  function showAfterAttempt() {\n    // The exercise reveals its explanation on an accepted wrong attempt and\n    // its success panel on a correct one. Empty or repeated choices do neither.\n    if (explanation.hidden && !success.classList.contains('show')) return;\n    const link = document.createElement('a');\n    link.className = 'btn btn-ghost';\n    link.href = '/lessons/#contact-graphs';\n    link.rel = 'noreferrer';\n    link.textContent = 'Обсудить графики ОГЭ с Натальей Михайловной';\n    next.after(link);\n    // The local-copy button serializes the live document in its click handler.\n    document.getElementById('dl-html').addEventListener('click', () => {\n      link.remove();\n      window.setTimeout(() => next.after(link), 0);\n    }, {capture: true});\n    check.removeEventListener('click', showAfterAttempt);\n  }\n  check.addEventListener('click', showAfterAttempt);\n})();\n"
PUBLIC_PERCENT_ENTRY = r'''  // Keep the six assessed items and their progress intact. The optional primer
  // is outside #map, which the module replaces when marks change.
  const path = (location.pathname || '').replace(/index\.html$/, '');
  const percentStart = {
    '/trainers/oge-basics/': ['#percentages .percent-card .actions', 'oge-basics'],
    '/trainers/oge-basics/percentages/': ['header.card', 'oge-percent'],
    '/trainers/oge-basics/percentages/percent-meaning.html': ['#view-home', 'oge-meaning']
  }[path];
  if (percentStart && /^https?:$/.test(location.protocol) && !window.MathExamBookEdition) {
    const params = new URLSearchParams(location.search);
    const parent = document.querySelector(percentStart[0]);
    if (parent && !['board','learning','embed','embedded','groupLesson','room','exam','teacher'].some(k => params.has(k))
        && !params.getAll('mode').includes('exam') && !parent.querySelector('[data-percent-intro]')) {
      const intro = document.createElement('a');
      intro.dataset.percentIntro = percentStart[1];
      intro.href = '/trainers/prosto-procenty-6.html?from=' + percentStart[1];
      intro.className = 'btn ' + (percentStart[1] === 'oge-basics' ? 'secondary' : 'ghost');
      intro.textContent = 'Просто проценты с нуля';
      if (percentStart[1] === 'oge-basics') parent.prepend(intro);
      else {
        const lead = document.createElement('p');
        lead.append('Трудно представить 1%? ', intro);
        if (percentStart[1] === 'oge-percent') parent.append(lead);
        else parent.prepend(lead);
      }
    }
  }

'''
GRAPH_INSERT_AT = "  // This route is opened only by the graph example on the teacher's page."
PERCENT_GRAPH_WAYFINDING = PRE_PERCENT_GRAPH_WAYFINDING.replace(
    GRAPH_INSERT_AT, PUBLIC_PERCENT_ENTRY + GRAPH_INSERT_AT, 1)
# Pin the public opt-in loader separately. The fixed edition never imports it.
PUBLIC_LESSON_ENTRY = """
// Optional practice is entered only by a dedicated link on the public map.
// Keep the normal trainer usable when modules or styles cannot be loaded.
(function () {
  'use strict';
  const hit = /^[?]lesson=([1-9]|1[0-9]|2[0-5])$/.exec(location.search);
  if (!hit || !/^https?:$/.test(location.protocol) || location.hash ||
      window.self !== window.top || window.MathExamBookEdition) return;
  import('/oge/lesson-practice.js').then(m => m.start(Number(hit[1]))).catch(() => {});
})();
"""
PRE_SCHOOL_GRAPH_WAYFINDING = PERCENT_GRAPH_WAYFINDING + PUBLIC_LESSON_ENTRY

# Online-only teaching changes. Pin the reversal data as well as the exact
# inputs and outputs, independently of the live files being packaged.
ONLINE_SCHOOL_SHA256 = "884edf1a7d4430ca1871f7883aec7e4d6488a2d5ce181ebef9ef517ec5c57629"
ONLINE_SCHOOL_FILE = DATA / "online-school.json"
online_data = ONLINE_SCHOOL_FILE.read_bytes()
if sha(online_data) != ONLINE_SCHOOL_SHA256:
    raise ValueError("Public school reversal data changed; review before packaging")
ONLINE_SCHOOL = json.loads(online_data)


def reviewed_wayfinding_suffix(raw):
    """Only the reviewed, append-only extension belongs to the public loader."""
    record = ONLINE_SCHOOL["wayfinding"]
    prefix = PRE_SCHOOL_GRAPH_WAYFINDING.encode()
    suffix = raw[len(prefix):]
    if (sha(prefix) != record["before"] or not raw.startswith(prefix) or not suffix
            or sha(suffix) != record["suffix_sha256"] or sha(raw) != record["after"]):
        raise ValueError("Public graph wayfinding changed; review before packaging")
    return suffix.decode()


PUBLIC_LESSON_ENTRY += reviewed_wayfinding_suffix((ROOT / "assets/oge-wayfinding.js").read_bytes())
PUBLIC_GRAPH_WAYFINDING = PERCENT_GRAPH_WAYFINDING + PUBLIC_LESSON_ENTRY
BOOK_GRAPH_WAYFINDING = "/* The board/cabinet owns navigation inside its embedded trainer. */\n(function(){\n  'use strict';\n  const nav=document.querySelector('nav.oge-wayfinding');\n  if(nav&&(window.self!==window.top||new URLSearchParams(location.search).get('board')==='1'))nav.hidden=true;\n})();\n"


# The public reader and decimal controls need scripts that are deliberately
# absent in a book. Restore their matching HTML and CSS from 5ccb4f47 too.
READER_INCLUDES = '''  <link rel="stylesheet" href="/assets/oge-reader-page.css">
  <script defer src="/assets/oge-reader-page.js"></script>
'''
BOOK_READER_STYLE = '''<style>
    .oge-reader-page { color:#143c3b; background:#e9f4f1; padding:12px; border-radius:14px; margin:14px 0 0; max-width:32rem }
    .oge-reader-page label { display:block; font-size:16px; font-weight:700; line-height:1.35 }
    .oge-reader-page div { display:flex; flex-wrap:wrap; gap:8px; margin-top:9px }
    .oge-reader-page input, .oge-reader-page button { box-sizing:border-box; font:inherit; font-size:17px; min-height:46px; border-radius:10px; padding:7px 10px; line-height:1.2; margin:0 }
    .oge-reader-page input[type="number"] { flex:1 1 4rem; width:4rem; min-width:0; border:1px solid #61827f; background:white; color:#122f34 }
    .oge-reader-page button { flex:2 1 7rem; color:white; background:#10594d; border:1px solid #10594d; font-weight:700; cursor:pointer }
    .oge-reader-page :focus-visible { outline:3px solid #ad580b; outline-offset:2px }
</style>
'''
BOOK_READER_FIELDS = '''            <label for="oge-reader-p">Страница в Литрес · от 1 до 75</label>
            <div>
              <input type="hidden" name="edition" value="75">
              <input type="hidden" name="open" value="1">
              <input type="number" id="oge-reader-p" name="p" min="1" max="75" step="1" inputmode="numeric" placeholder="№" required>
              <button type="submit">К задачам</button>
            </div>
          </form>
'''
DECIMAL_INCLUDE = '<script src="decimal-practice.js?v=20261214"></script>\n'


# These public pages have exact-input grading. Accept the whole reviewed source
# before or after the fix, and keep the old bytes for both fixed editions.
NUMBER_INPUT = json.loads((DATA / "number-input.json").read_text())


# Public short practice has its own runtime. Remove only each exact reviewed
# addition before dependency discovery. Keep surrounding teaching code intact.
# Each record names a distinctive marker, start, character count and digest.
PUBLIC_PRACTICE = {
    'trainers/oge-course/index.html': (
        'quick-practice.', '<link rel="stylesheet" href="/oge/quick-practice.css?v=20261223">',
        130, 'b87079ca05d6be15a947526ec49674eab226aa442c54a062bef45428408f301d'),
    'trainers/oge-basics/basics-standalone.css': (
        '.bs-work', '\n/* The public practice surface, independent of the cabinet and checkpoints. */',
        6182, 'b7ae2331c0ecdea2deab5b04e94dd49530ba32a09fc776d5a17917b6da3fa605'),
    'trainers/oge-basics/basics-standalone.js': (
        'practice-steps.js', '\n    // Only the live, single-pupil practice view. A slow or missing enhancement',
        2186, 'fd42c16e27b8cffbe1a5d0c9e5d791a286de196fec3d0fe63a158fb966ea03ac'),
    'trainers/oge-basics/navigation-minimal.css': (
        '.bs-public-hub', '\n/* Short training routes on the live hub. */',
        1359, '2f41e38ea326de4096769c3d45d774f882ec08fded068eb8c648bc450a5752d2'),
    'trainers/oge-basics/navigation-minimal.js': (
        'bs-public-hub', '    // On the public hub, keep all legacy destinations but offer a short,',
        1868, '98d9d197d09577d511908efdcbd7799f1d202ea93ea22d419c2ff32e56885685'),
}


def strip_live_practice(source, text):
    text = seo.before_metadata(source, text.encode()).decode()
    if source not in PUBLIC_PRACTICE:
        return text
    marker, start, length, digest = PUBLIC_PRACTICE[source]
    if marker not in text and start not in text:
        return text
    pos = text.find(start)
    if pos < 0 or text.count(start) != 1 or sha(text[pos:pos + length].encode()) != digest:
        raise ValueError(f"Public practice fragment changed in {source}")
    original = text[:pos] + text[pos + length:]
    if marker in original:
        raise ValueError(f"Public practice duplicated in {source}")
    return original


def restore_online_school(source, text):
    """Undo only the reviewed online edits before older input restorations."""
    if source in seo.PAGES or source in seo.WEB_HEADS:
        text = seo.restore_seo_description(source, text.encode()).decode()
    page = ONLINE_SCHOOL["pages"].get(source)
    if page is None:
        return text
    raw = text.encode()
    digest = sha(raw)
    # Historical comparisons also exercise the exact page before the
    # Litres corrections and the earlier decimal-input change.
    if (digest == litres.LITRES.get(source, {}).get("beforeSha256")
            or digest == NUMBER_INPUT.get(source, {}).get("before")):
        return text
    # The dependency audit also reconstructs the exact page before the
    # standalone video models. It must not accept an arbitrary missing tag.
    variants = [page]
    if "without_video" in page:
        variants.append(page["without_video"])
    for record in variants:
        if digest == record["before"]:
            return text
        if digest != record["after"]:
            continue
        # Byte offsets descend, so each splice preserves all earlier offsets.
        boundary = len(raw)
        for change in record["changes"]:
            start = change["offset"]
            end = start + change["length"]
            if not 0 <= start <= end <= boundary or sha(raw[start:end]) != change["sha256"]:
                raise ValueError(f"Public school fragment changed in {source}")
            raw = raw[:start] + change["original"].encode() + raw[end:]
            boundary = start
        if sha(raw) != record["before"]:
            raise ValueError(f"Public school fragment did not restore {source}")
        return raw.decode()
    label = "Public number input" if source in NUMBER_INPUT else "Public school page"
    raise ValueError(f"{label} changed in {source}")


def restore_public_controls(source, text):
    text = restore_online_school(source, text)
    # Full-page hashes and byte offsets precede the earlier number-input
    # revision and HTML cleanup (navigator, board and download scripts).
    # Preserve the actual served bytes in sourceFiles throughout.
    if source in litres.LITRES:
        text = litres.restore_litres_edits(source, text.encode("utf-8")).decode("utf-8")
    if source == "trainers/oge-course/index.html":
        text = strip_live_practice(source, text)
    if source in NUMBER_INPUT:
        record = NUMBER_INPUT[source]
        if sha(text.encode()) == record["before"]:
            return text
        if sha(text.encode()) != record["after"]:
            raise ValueError(f"Public number input changed in {source}")
        for delta in record["changes"]:
            if text.count(delta["current"]) != 1:
                raise ValueError(f"Public number input fragment changed in {source}")
            text = text.replace(delta["current"], delta["original"], 1)
        if sha(text.encode()) != record["before"]:
            raise ValueError(f"Public number input did not restore {source}")
        return text
    if source == "trainers/oge-course/index.html" and (
            "oge-reader-page." in text or "oge-reader-edition" in text):
        if (text.count(READER_INCLUDES) != 1 or text.count("oge-reader-page.") != 2
                or text.count('      <label for="oge-reader-edition">') != 1):
            raise ValueError("Public reader includes changed")
        start = text.index('      <label for="oge-reader-edition">')
        end = text.find("</form>\n", start)
        fields = text[start:end + len("</form>\n")]
        if end < 0 or sha(fields.encode()) != '383df7bd421dc553afb817e51a91086a314565730c951a900314aac050cbc512':
            raise ValueError("Public reader fields changed")
        return text.replace(READER_INCLUDES, BOOK_READER_STYLE, 1).replace(fields, BOOK_READER_FIELDS, 1)
    if source == "trainers/oge-basics/decimal-add-subtract.html" and (
            "decimal-practice.js" in text or ".dc-table" in text or "#decimalSteps" in text):
        start = text.find(".dc-table{border-collapse:")
        end = "#lessonQuestion > .feedback{display:none!important}\n"
        if (text.count(DECIMAL_INCLUDE) != 1 or text.count("decimal-practice.js") != 1
                or start < 0 or text.count(end) != 1):
            raise ValueError("Public decimal controls changed")
        style = text[start:text.index(end) + len(end)]
        if sha(style.encode()) != '252bcd06856a25b664ea9efc233a644c293b7afadf79b774d85d5f183c436f00':
            raise ValueError("Public decimal style changed")
        return text.replace(style, "", 1).replace(DECIMAL_INCLUDE, "", 1)
    return text


def sanitize(source, text, edition):
    text = restore_public_controls(source, text)
    if source == "assets/oge-wayfinding.js":
        if text not in (PRE_PERCENT_GRAPH_WAYFINDING, PERCENT_GRAPH_WAYFINDING,
                        PRE_SCHOOL_GRAPH_WAYFINDING, PUBLIC_GRAPH_WAYFINDING, BOOK_GRAPH_WAYFINDING):
            raise ValueError("Public graph wayfinding changed; review before packaging")
        text = BOOK_GRAPH_WAYFINDING
    if source == "index.html":
        text = strip_public_school_home(text)
    # External font services are decoration, not a learning dependency. Existing
    # system font fallbacks remain in each stylesheet.
    def script(match):
        tag = match.group()
        attrs = dict((m[0].lower(), m[2]) for m in ATTR.findall(tag.split(">", 1)[0]))
        if "src" in attrs and local_path(source, attrs["src"]) in REMOVED:
            return ""
        if "src" in attrs and local_path(source, attrs["src"]) == "trainers/board-bridge.js" and source != "trainers/oge-1-5-trainers/practice-1-5-roads-grid.html":
            return ""
        return tag
    text = SCRIPT.sub(script, text)
    def link(match):
        tag = match.group()
        attrs = dict((m[0].lower(), m[2]) for m in ATTR.findall(tag))
        href = attrs.get("href", "")
        if "fonts.googleapis.com" in href or "fonts.gstatic.com" in href:
            return ""
        if local_path(source, href) in REMOVED:
            return ""
        return tag
    text = LINK.sub(link, text)
    text = re.sub(r"<!-- download-panel:start:[\s\S]*?<!-- download-panel:end:[\s\S]*?-->", "", text)
    if source == "trainers/oge-basics/navigation-minimal.js" and "skill-support" in text:
        # Remove only the reviewed optional live-site loader. A changed loader
        # is a new runtime boundary and must fail until explicitly reviewed.
        if text.count(PUBLIC_SKILL_SUPPORT_LOADER) != 1:
            raise ValueError("Public skill-support loader changed; review before packaging")
        text = text.replace(PUBLIC_SKILL_SUPPORT_LOADER, "", 1)
    if source == "trainers/oge-basics/learning-loader.js":
        # The reviewed guided practice is a live-site feature, not a fixed book dependency.
        # Restore the exact previous standalone loader; reject changed variants.
        public_fraction_guided = " }catch(_){}\n // Scoped enhancement: leave all other routes, book editions and the saved bank unchanged.\n if(location.pathname==='/trainers/oge-basics/fraction-common-denominator.html'&&window.self===window.top&&!window.MathExamBookEdition&&new URLSearchParams(location.search).get('board')!=='1'){\n  try{await script('fraction-guided.js?v=20261130-guided');}catch(_){}\n }\n })();"
        if "fraction-guided.js" in text:
            if text.count(public_fraction_guided) != 1:
                raise ValueError("Public fraction guided loader changed; review before packaging")
            text = text.replace(public_fraction_guided, " }catch(_){} })();", 1)
        marker = "document.documentElement.classList.add('learning-remediation-mode');"
        if marker not in text:
            raise ValueError("Standalone loader boundary changed; review before packaging")
        text = text.split(marker, 1)[0] + "})();\n"
        text, count = re.subn(r"const managed=new URLSearchParams\(location.search\).get\('learning'\)==='1';", "const managed=false; // Fixed book copies use independent local practice.", text)
        if count != 1:
            raise ValueError("Managed-loader declaration changed")
    if source == "trainers/board-bridge.js":
        guard = "if (!global.parent || global.parent === global) {"
        if text.count(guard) != 1:
            raise ValueError("Bridge standalone boundary changed")
        text = text.replace(guard, "if (true) { // Fixed book practice retains validation but never joins a board.")
    if source == "trainers/task19-textbook-reference.js":
        # Keep the existing narrow image allowlist, rooted at the copied assets.
        old = r"^\/trainers\/task19-"
        if text.count(old) != 1:
            raise ValueError("Textbook excerpt allowlist changed")
        text = text.replace(old, "^\\/" + edition.prefix.replace("/", "\\/") + r"trainers\/task19-")
    if source == "trainers/oge-task13-inequalities.html":
        redirects = (
            "window.location.replace('/trainers/oge13-inequalities-series.html');",
            "window.location.replace('/trainers/oge13-inequalities-series.html'+window.location.search+window.location.hash);",
        )
        matches = [redirect for redirect in redirects if text.count(redirect) == 1]
        if len(matches) != 1 or sum(text.count(redirect) for redirect in redirects) != 1:
            raise ValueError("Task-13 redirect changed; review its effective destination")
        text = text.replace(matches[0], "const destination=new URL('/trainers/oge13-inequalities-series.html',location.origin);destination.search=location.search;destination.hash=location.hash;location.replace(destination.href);")
    if source == "trainers/oge-1-5-trainers/practice-1-5-roads-grid.html":
        old = "const IS_STANDALONE=window.parent===window;"
        if text.count(old) != 1:
            raise ValueError("Roads-grid standalone storage boundary changed")
        text = text.replace(old, "const IS_STANDALONE=true; // Fixed book results stay local, also in an embedded reader.")
    return text


class Resources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = []
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {"script", "img", "iframe", "source", "audio", "video", "embed"} and attrs.get("src"):
            self.references.append(attrs["src"])
        if tag == "link" and attrs.get("rel", "").lower() in {"stylesheet", "icon", "preload", "modulepreload"} and attrs.get("href"):
            self.references.append(attrs["href"])
        if tag == "link" and attrs.get("rel", "").lower() == "canonical":
            self.canonical = attrs.get("href")


def collect(rows, edition):
    # A real redirect is part of the entry contract, not a mere outgoing link.
    seeds = {file_path(urlsplit(row["sourceUrl"]).path) for row in rows}
    seeds.add("trainers/oge13-inequalities-series.html")
    # FIPI pages are chosen by a numeric expression at runtime; include their
    # published local source PDF and every referenced crop as a bounded closure.
    for folder in ["trainers/task19-reference", "trainers/task19-textbook", "trainers/oge-course-reference"]:
        for path in (ROOT / folder).iterdir():
            if path.suffix in {".png", ".jpg", ".svg", ".pdf"}:
                seeds.add(path.relative_to(ROOT).as_posix())
    queue, files, dependencies = list(sorted(seeds)), {}, {}
    while queue:
        source = queue.pop()
        if source in files or source in REMOVED:
            continue
        path = ROOT / source
        if not path.is_file():
            raise ValueError("Missing source dependency: " + source)
        raw = path.read_bytes()
        # Only collect the fixed edition of the standalone practice assets.
        # Keep ordinary HTML and the shared navigation sanitizer independent.
        text = raw.decode() if path.suffix in TEXT else None
        if text is not None:
            if path.suffix in (".css", ".js"):
                text = strip_live_practice(source, text)
            text = sanitize(source, text, edition)
        refs = set(STATIC_REF.findall(text or ""))
        resources = Resources()
        if path.suffix == ".html":
            resources.feed(text)
            refs.update(resources.references)
        refs.update(re.findall(r"url\(\s*['\"]?([^'\")\s]+)", text or ""))
        found = []
        for ref in sorted(refs):
            if ref.startswith(("data:", "#", "blob:")) or "${" in ref:
                continue
            target = resolve(source, ref)
            candidate = local_path(source, ref)
            if candidate in REMOVED:
                raise ValueError(f"Removed integration is still referenced: {source}: {ref}")
            if candidate in NODE_ONLY:
                continue  # Existing typeof module !== 'undefined' test-only branch.
            if candidate is None:
                if ref in resources.references or re.search(r"url\(\s*['\"]?" + re.escape(ref), text or ""):
                    raise ValueError(f"Unpinned remote runtime/resource: {source}: {ref}")
                continue  # An explicitly outbound instructional hyperlink.
            if not (ROOT / candidate).is_file():
                raise ValueError(f"Unresolved dependency: {source}: {ref}")
            queue.append(candidate)
            found.append(candidate)
        files[source] = {"raw": raw, "text": text, "canonical": resources.canonical}
        dependencies[source] = sorted(set(found))
    return files, dependencies


def rewrite(source, text, paths, edition):
    canonical = re.search(r'<link\b(?=[^>]*\brel=["\']canonical["\'])[^>]*>', text, re.I)
    canonical_attrs = dict((name.lower(), value) for name, _, value in ATTR.findall(canonical[0])) if canonical else {}
    original_canonical = canonical_attrs.get("href", PUBLIC + "/" + source.removesuffix("index.html"))
    def target(reference, resource=False):
        if reference.startswith(("#", "data:", "blob:", "javascript:", "mailto:", "tel:")) or "${" in reference or re.search(r"['\"]\s*\+|\+\s*['\"]", reference):
            return reference
        url = resolve(source, reference)
        if url.netloc != "mathexam.space" or url.scheme != "https":
            return reference
        file = file_path(url.path)
        suffix = ("?" + url.query if url.query else "") + ("#" + url.fragment if url.fragment else "")
        if file in paths:
            return "/" + edition.prefix + url.path.lstrip("/") + suffix
        if resource:
            raise ValueError(f"Resource outside closure: {source}: {reference}")
        return PUBLIC + url.path + suffix

    # HTML attributes also occur in string templates and keep the same document
    # resolution. Dynamic hrefs are handled by the narrow startup adapter.
    if source.endswith(".html"):
        def attr(match):
            name, quote, value = match.groups()
            return name + "=" + quote + target(value, name.lower() in {"src", "poster"}) + quote
        text = re.sub(r"<[A-Za-z][^<>]*>", lambda tag: ATTR.sub(attr, tag[0]), text)
        # Existing noindex is preserved; adding noindex avoids duplicate search
        # entries while all established public canonicals remain untouched.
        text = re.sub(r"<meta\b[^>]*\bname=[\"']robots[\"'][^>]*>", "", text, flags=re.I)
        head = ('\n<meta name="robots" content="noindex,follow">\n'
                '<meta name="referrer" content="strict-origin-when-cross-origin">\n'
                '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: blob:; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; font-src \'self\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">\n'
                '<link rel="stylesheet" href="/' + edition.prefix + 'edition-assets/edition.css">\n'
                '<script src="/' + edition.prefix + 'edition-assets/bootstrap.js"></script>\n')
        if not re.search(r"<head\b[^>]*>", text, re.I):
            raise ValueError("Expected HTML head: " + source)
        text = re.sub(r"<head\b[^>]*>", lambda m: m[0] + head, text, count=1, flags=re.I)
        # Keep charset detection before any long source text.
        text = re.sub(r"(<head\b[^>]*>)", r'\1<meta charset="utf-8">', text, count=1, flags=re.I)

    # target() already resolved HTML links against exact files. A directory
    # with children but no index is not a book page. Keep the old recipe for
    # v1/v2 and the prefix logic for e.g. computed image paths in scripts.
    resolved_links = set()
    if source.endswith(".html") and edition.version not in {"v1", "v2"}:
        resolved_links = {
            attr.start(2)
            for tag in re.finditer(r"<(?:a|area)\b[^<>]*>", text, re.I)
            for attr in ATTR.finditer(text, tag.start(), tag.end())
            if attr[1].lower() == "href"
        }

    def absolute(match):
        quote, ref = match.groups()
        if match.start() in resolved_links or ref.startswith("/" + edition.prefix):
            return match[0]
        url = urlsplit(ref if ref.startswith("http") else PUBLIC + ref)
        pathname = url.path
        # Prefix literals used for computed image filenames need the same
        # transformation as full references. Other navigation remains public.
        included = file_path(pathname) in paths or any(("/" + p).startswith(pathname) for p in paths)
        result = ((PUBLIC if ref.startswith("https:") else "") + "/" + edition.prefix + pathname.lstrip("/")) if included else PUBLIC + pathname
        result += ("?" + url.query if url.query else "") + ("#" + url.fragment if url.fragment else "")
        return quote + result
    text = ROOT_REF.sub(absolute, text)
    if source.endswith(".html"):
        text = re.sub(r'<link\b(?=[^>]*\brel=["\']canonical["\'])[^>]*>', lambda tag: ATTR.sub(lambda a: a[1] + "=" + a[2] + (original_canonical if a[1].lower() == "href" else a[3]) + a[2], tag[0]), text, flags=re.I)
    # Generic home links inside inline templates return to this edition.
    text = re.sub(r'''(href\s*=\s*["'])/(#[^"']*)?(["'])''', lambda m: m[1] + "/" + edition.prefix + (m[2] or "") + m[3], text)
    # Removed optional tags leave indented blank lines. The only remaining
    # source trailing spaces are after JS statements, outside string literals.
    # Normalize these mechanical copies so the full added-file diff is clean.
    return re.sub(r"[ \t]+(?=\r?$)", "", text, flags=re.M)


def alias_page(row, edition):
    destination = urlsplit(row["frozenUrl"]).path
    dest_json = json.dumps(destination)
    return (f'<!doctype html><html lang="ru"><head><meta charset="utf-8">'
            f'<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<meta name="robots" content="noindex,follow"><title>Книжный тренажёр {row["id"]} · MathExam</title>'
            f'<link rel="canonical" href="{row["frozenUrl"]}">'
            f'<script>const target=new URL({dest_json},location.origin);target.search=location.search;target.hash=location.hash;location.replace(target.href);</script>'
            f'<noscript><meta http-equiv="refresh" content="0;url={destination}"></noscript>'
            f'</head><body><p><a href="{destination}">Открыть книжный тренажёр {row["id"]}</a></p>'
            f'<p>Редакция 31.10.2026 · {edition.version}. Для упражнений нужен JavaScript.</p></body></html>\n').encode()


def edition_rows(edition):
    rows = json.loads((DATA / "urls.json").read_text())
    if (len(rows) != 71 or len({r["sourceUrl"] for r in rows}) != 71
            or [r["id"] for r in rows] != [f"{n:02}" for n in range(1, 72)]):
        raise ValueError("Expected the exact 71-source book inventory")
    result = []
    for row in rows:
        source = urlsplit(row["sourceUrl"])
        if source.scheme + "://" + source.netloc != PUBLIC or source.query or source.fragment:
            raise ValueError("Unexpected source URL in book inventory")
        result.append({**row, "bookUrl": PUBLIC + "/" + edition.alias + row["id"] + "/",
                       "frozenUrl": PUBLIC + "/" + edition.prefix + source.path.lstrip("/")})
    return result


def build(edition=Edition()):
    rows = edition_rows(edition)
    files, dependencies = collect(rows, edition)
    paths = set(files)
    output = {}
    for source, info in files.items():
        output[edition.prefix + source] = rewrite(source, info["text"], paths, edition).encode() if info["text"] is not None else info["raw"]
    config = {"edition": edition.name, "version": edition.version, "path": "/" + edition.prefix, "aliasPath": "/" + edition.alias,
              "publicOrigin": PUBLIC, "paths": ["/" + p for p in sorted(paths)] + ["/manifest.json", "/url-map.json"]}
    output[edition.prefix + "edition-assets/bootstrap.js"] = (DATA / "bootstrap.js").read_text().replace("__BOOK_CONFIG__", json.dumps(config, ensure_ascii=False, separators=(",", ":"))).encode()
    output[edition.prefix + "edition-assets/edition.css"] = (DATA / "edition.css").read_bytes()
    output[edition.prefix + "url-map.json"] = encoded(rows)
    for row in rows:
        output[edition.alias + row["id"] + "/index.html"] = alias_page(row, edition)
    manifest = {
        "schema": 1, "edition": edition.name, "preparedAs": "candidate in accepted fixed-edition architecture; separate merge and deployment approval required",
        "sourceBase": edition.source_base, "publicOrigin": PUBLIC, "prefix": edition.prefix, "aliasPrefix": edition.alias,
        "entries": rows, "storageNamespace": "mathExamBook:" + edition.name + ":",
        "removedOptionalIntegrations": sorted(REMOVED), "externalFonts": "system fallbacks; no remote font requests",
        "retainedLocalBoundary": "Roads-grid requires the original state validator; its copied board register is always inert, including inside an iframe.",
        "redirectContract": "Short aliases and the task-13 legacy redirect preserve the complete query and fragment; the original public redirect is unchanged.",
        "sourceFiles": [{"path": p, "sha256": sha(info["raw"]), "dependencies": dependencies[p], **({"canonical": info["canonical"]} if info["canonical"] else {})} for p, info in sorted(files.items())],
        "generatorInputs": [{"path": p.relative_to(ROOT).as_posix(), "sha256": sha(p.read_bytes())}
                            for p in [Path(__file__), DATA / "urls.json", DATA / "number-input.json",
                                      ONLINE_SCHOOL_FILE, DATA / "bootstrap.js", DATA / "edition.css", LITRES_MODULE, litres.FIXTURE,
                                      SEO_MODULE, seo.FIXTURE, seo.WEB_CHANGES, seo.ROLLOUT]],
        "files": [{"path": p, "bytes": len(data), "sha256": sha(data)} for p, data in sorted(output.items())],
        "verificationLimit": "Hashes and closure do not establish learner completion; see the separate per-page audit registry."
    }
    output[edition.prefix + "manifest.json"] = encoded(manifest)
    return output, manifest


def ensure_writable(edition, base, root=ROOT):
    """A stale tracking ref must never allow rewriting published v1 bytes."""
    if not base or not re.fullmatch(r"[0-9a-f]{40}", base):
        raise ValueError("Writing requires an explicit full --base commit SHA")
    # This publication anchor is part of the supported edition history. A base
    # preceding it cannot authorize writes, even when origin/main is stale.
    ancestry = subprocess.run(["git", "merge-base", "--is-ancestor", PUBLISHED_V1, base],
                              cwd=root, capture_output=True)
    if ancestry.returncode != 0:
        raise ValueError("Write base must include the published-v1 anchor " + PUBLISHED_V1)
    for ref in [base, "origin/main"]:
        frozen = subprocess.run(["git", "ls-tree", "-r", "--name-only", ref, "--",
                                 edition.prefix, edition.alias], cwd=root,
                                capture_output=True, text=True, check=True)
        if frozen.stdout.strip():
            raise ValueError("Edition exists on " + ref + "; create a new version instead of rewriting it")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", default="v1", help="New version, e.g. v2; published versions cannot be rewritten")
    parser.add_argument("--base", help="Explicit approved base SHA; required for writing")
    parser.add_argument("--check", action="store_true", help="Compare deterministic generated bytes without writing")
    args = parser.parse_args()
    try:
        edition = Edition(args.version, args.base or (LEGACY_BASE if args.version == "v1" else PUBLISHED_V1))
        if not args.check:
            ensure_writable(edition, args.base)
        output, manifest = build(edition)
        actual = {p.relative_to(ROOT).as_posix() for folder in [edition.prefix, edition.alias]
                  for p in (ROOT / folder).rglob("*") if p.is_file()}
        extra = actual - set(output)
        if extra:
            raise ValueError("Unexpected files in edition; review explicitly: " + repr(sorted(extra)))
        if args.check:
            mismatch = [p for p, value in output.items() if not (ROOT / p).is_file() or (ROOT / p).read_bytes() != value]
            if mismatch:
                raise ValueError("Candidate differs from current sources: " + repr(mismatch))
        else:
            for name, data in output.items():
                path = ROOT / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
    except (ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error)) from error
    print(json.dumps({"edition": edition.name, "entries": len(manifest["entries"]),
                      "sources": len(manifest["sourceFiles"]), "files": len(output),
                      "bytes": sum(map(len, output.values())), "mode": "checked" if args.check else "built"}))


if __name__ == "__main__":
    main()
