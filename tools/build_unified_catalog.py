"""Build /catalog/catalog.json from the public section indexes.

Run python3 tools/build_unified_catalog.py [--check] from the checkout.
Requires lxml. Never executes the scripts or follows external links.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit, unquote, urlencode
import subprocess

from lxml import html


def clean(s):
    return ' '.join(s.split())


def read_json(script, name):
    start = re.search(r'\b' + name + r'\s*=\s*', script).end()
    return json.JSONDecoder().raw_decode(script[start:])[0]


def grades(text):
    result = set()
    for a, b in re.findall(r'(\d+)(?:[–-](\d+))?', text):
        result.update(range(int(a), int(b or a) + 1))
    return sorted(result.intersection(range(5, 12)))


authors = ('Виленкин Петерсон Мерзляк Макарычев Муравин Атанасян Погорелов '
           'Иченская Алимов Никольский Нелин Тюрин Ларичев Никитин Колмогоров '
           'Березанская Принцев Киселёв Сканави Дорофеев Колягин Мордкович Козлов Шестаков Рубин').split()


def author(title):
    return next((name for name in authors if re.search(r'\b' + name + r'\b', title)), None)


def build(root):
    rows = {}

    def page(folder):
        return html.fromstring((root / folder / 'index.html').read_text('utf-8'))

    def add(section, title, path, levels, kind, exam=None, number=None, book=None, hints=''):
        url = urljoin('/' + section + '/', path)
        if not url.startswith('/') or url.startswith('//') or '\\' in url:
            raise ValueError(path)
        title = clean(title)
        if not title:
            raise ValueError(url)
        # One entry per destination, keyed independently of wording and order.
        if url in rows:
            item = rows[url]
            if not item['textbook']:
                item['textbook'] = book
            if not item['exam']:
                item['exam'], item['examTaskNumber'] = exam, number
            if not item['grades']:
                item['grades'] = levels
            return
        item = dict(id=sha256(url.encode()).hexdigest()[:14], title=title,
                    url=url, grades=levels, exam=exam, examTaskNumber=number,
                    textbook=book, format=kind, section=section)
        if hints:
            item['keywords'] = clean(hints)
        rows[url] = item

    # A few useful starts before the full course lists.
    add('foundations', 'От разрядов к пропорциям', '#course-5-6', [5, 6], 'lesson',
        hints='основы счёт дроби')
    add('oge', 'Курс ОГЭ по заданиям', '/oge/', [9], 'lesson', 'OGE')
    add('ege-baza', 'Курс ЕГЭ по заданиям', '/ege-baza/', [10, 11], 'lesson', 'EGE_BASE')
    add('ege-profil', 'Курс ЕГЭ по заданиям', '/ege-profil/', [10, 11], 'lesson', 'EGE_PROF')
    add('vpr', 'ВПР по классам', '/vpr/', [5, 6, 7, 8, 10], 'lesson', 'VPR')
    add('mcko', 'МЦКО по классам', '/mcko/', list(range(5, 12)), 'lesson', 'MCKO')
    add('ege-baza', 'Входная диагностика', 'diagnostics/', [10, 11], 'trainer', 'EGE_BASE')
    add('foundations', 'Рентген счёта · 8 примеров', '/likbez/rentgen-scheta.html?autostart=1&from=%2Ffoundations%2F',
        [5, 6, 7, 8, 9], 'trainer', hints='диагностика вычисления')

    topic_grades = {
        '/topics/procenty/': [5, 6, 7], '/topics/lineynye-uravneniya/': [6, 7],
        '/topics/oge-geometriya/#outside-angle': [7, 8, 9],
        '/geometry-course/textbook/': [7, 8, 9],
        '/exam-lab/methods/examples.html': [7, 8, 9, 10, 11],
        '/trainers/college-stereometry/lessons/': [10, 11],
        '/topics/sechenie-kuba/': [10, 11],
    }
    for a in page('topics').xpath('//article[@class="topic-card"]//h2/a'):
        url = a.get('href')
        oge = url.startswith('/topics/oge-geometriya/')
        add('topics', a.text_content(), url, topic_grades.get(url, [5, 6]), 'lesson',
            'OGE' if oge else None, 15 if oge else None, author(a.text_content()))
    for a in page('foundations').xpath('//main//li/a[starts-with(@href,"/")]'):
        url = a.get('href')
        add('foundations', a.text_content(), url, [5, 6],
            'lesson' if '/school/' in url else 'trainer', book='Виленкин' if 'vilenkin' in url else None)

    for group in page('courses').xpath('//section[@data-grades]'):
        for card in group.xpath('.//article'):
            title = card.find('h2').text_content()
            url = card.xpath('.//a/@href')[0]
            levels = grades(card.get('data-grades', group.get('data-grades')))
            note = card.findtext('p', '')
            if group.get('id') == 'soviet-books':
                levels = grades(note.split(' ')[0])
            if not levels:
                continue
            if 'nikolsky10' in url or 'merzlyak-10' in url:
                levels = [10]
            elif 'nikolsky11' in url or 'merzlyak-11' in url:
                levels = [11]
            if url == '/trainers/oge-course/':
                levels = [9]
            if 'makarychev-deep' in url:
                title += ' · углублённый'
            elif 'makarychev9-2017' in url or 'merzlyak9-2014' in url:
                title += ' · ' + url[-5:-1]
            if group.get('id') == 'plane' and 'Иченская' not in title:
                title += ' · планиметрия'
            if group.get('id') == 'space' and 'Мерзляк' in title:
                title += ' · стереометрия'
            if url.startswith('/ege-baza/') and url != '/ege-baza/':
                continue  # Linked by the exam or trainer index below.
            add('courses', title, url, levels, 'lesson', 'OGE' if url == '/trainers/oge-course/' else None,
                book=author(title), hints=note)

    for a in page('oge').xpath('//a[starts-with(@data-oge-skill-topic,"n")]'):
        num = int(a.get('data-oge-skill-topic')[1:])
        add('oge', a.text_content().split('·')[-1], a.get('href'), [9], 'trainer', 'OGE', num)
    for line in page('ege-profil').xpath('//li[@class="line"]'):
        num = int(line.findtext('span'))
        link = line.xpath('.//a/@href')[0]
        title = line.xpath('.//div[@class="line-name"]')[0].text_content()
        add('ege-profil', title, link, [10, 11], 'trainer', 'EGE_PROF', num)
    base = page('ege-baza')
    for task in base.xpath('//section[starts-with(@id,"task-")]'):
        num = int(task.get('id')[5:])
        title = task.findtext('h3').partition('.')[2].strip()
        extras = base.xpath(f'//*[@data-more-pos="{num}"]//a[@href]')
        for a in task.xpath('.//a[@href]') + extras:
            href = a.get('href')
            if 'discovery/' in href:
                add('ege-baza', title, href, [10, 11], 'model', 'EGE_BASE', num)
            elif '#lesson=' in href:
                add('ege-baza', a.text_content(), href, [10, 11], 'trainer', 'EGE_BASE', num, hints=title)
    for a in page('vpr').xpath('//main//a[@href]'):
        match = re.fullmatch(r'.*\?route=g(\d+)(u?)(&view=quick)?', a.get('href'))
        if match:
            label = 'Диагностика' if match[3] else 'ВПР по шагам'
            if match[1] in ('7', '8'):
                label += ' · ' + ('углублённый уровень' if match[2] else 'базовый уровень')
            add('vpr', label, a.get('href'), [int(match[1])], 'trainer', 'VPR')
    vpr = (root / 'trainers/vpr-math/exam-data.js').read_text('utf-8')
    for route, slots in read_json(vpr, 'VPRExamData')['routes'].items():
        # Some slots share a task. Give the narrowest choice first pick.
        choices = {}
        for slot in sorted(slots, key=lambda s: len(s['examples'])):
            for lesson, task in slot['examples']:
                params = {'route': route, 'lesson': lesson}
                if task:
                    params.update(task=task, mode='learn')
                url = '/trainers/vpr-math/index.html?' + urlencode(params)
                if url not in choices.values():
                    choices[slot['number']] = url
                    break
        for slot in slots:
            label = slot['title']
            if route.startswith(('g7', 'g8')):
                label += ' · ' + ('углублённый' if route.endswith('u') else 'базовый')
            add('vpr', label, choices[slot['number']], [int(route[1:].rstrip('u'))], 'trainer', 'VPR', slot['number'])
    for a in page('mcko').xpath('//a[@data-plan and @data-title]'):
        grade = int(re.match(r'\d+', a.get('data-plan'))[0])
        if 5 <= grade <= 11:
            add('mcko', a.get('data-title'), a.get('href'), [grade], 'trainer', 'MCKO')

    for group in page('praktika/laboratoriya').xpath('//section[@data-group]'):
        for a in group.xpath('.//a[@class="card"]'):
            url = a.get('href')
            title = a.findtext('strong')
            exam = {'#base-18': 'EGE_BASE', '#ege-profile': 'EGE_PROF'}.get(url)
            if group.get('data-group') == '4':
                exam = 'OGE'
            levels = [9] if exam == 'OGE' else [10, 11] if group.get('data-group') == '5' else [5, 6]
            number = re.search(r'№\s*(\d+)', title)
            book = {'#petersen': 'Петерсон', '#vilenkin': 'Виленкин'}.get(url)
            kind = 'teacher_pack' if url.endswith('-cards') else 'trainer' if url.endswith('-practice') else 'model'
            add('praktika', re.sub(r'^(?:База )?№\s*\d+\. ', '', title),
                'laboratoriya/' + url, levels, kind, exam, int(number[1]) if number else None,
                book, group.findtext('h2'))

    teacher = (root / 'pedagogam/lesson-desk.js').read_text('utf-8')
    for lesson in read_json(teacher, 'topics'):
        levels = grades(lesson['grade'])
        add('pedagogam', lesson['activity'], '#materialy-' + lesson['key'], levels,
            'teacher_pack', hints=lesson['name'] + ' проектор QR печать')
        add('pedagogam', lesson['title'], 'materialy/' + lesson['slug'] + '/', levels,
            'teacher_pack', hints=lesson['name'] + ' PDF печать')

    for pack in page('pedagogam/raboty').xpath('//article[@class="pack"]'):
        url = '/pedagogam/raboty/#' + pack.get('id')
        levels = json.loads(pack.get('data-grades'))
        by_author = {}
        for book, book_levels in json.loads(pack.get('data-book-grades')).items():
            name = author(book)
            if name:
                by_author[name] = sorted(set(by_author.get(name, []) + book_levels))
        # Only offer a combination of textbook and grade when assigned to it.
        sole = next(iter(by_author)) if len(by_author) == 1 else None
        add('pedagogam', pack.findtext('h2'), url, levels, 'teacher_pack',
            book=sole, hints=pack.get('data-subject') + ' контрольная самостоятельная')
        if by_author:
            rows[url]['bookGrades'] = by_author

    for group in page('trainers').xpath('//section[@data-section]'):
        label = group.get('data-section')
        for card in group.xpath('.//*[@data-card or @data-lesson]'):
            title = card.xpath('.//h3|.//strong')[0].text_content()
            url = card.xpath('.//a/@href')[0]
            levels = grades(card.get('data-grades', ''))
            kind = 'trainer'
            if url.startswith('/pedagogam/') or url.endswith('.pdf'):
                kind = 'teacher_pack'
            elif label == 'По учебникам' or url.startswith('/topics/'):
                kind = 'lesson'
            exam = {'ОГЭ': 'OGE', 'ЕГЭ база': 'EGE_BASE', 'ЕГЭ профиль': 'EGE_PROF'}.get(label)
            if url == '/trainers/oge-basics/':
                exam = None
            if label == 'ВПР и МЦКО':
                exam = 'VPR' if 'ВПР' in title else 'MCKO'
            number = re.search(r'(?:№|Задание)\s*(\d+)', title) if exam else None
            if re.fullmatch(r'ОГЭ №\s*\d+', title) and card.xpath('.//small/text()'):
                title += ' · ' + card.xpath('.//small/text()')[0]
            add('trainers', title, url, levels, kind, exam, int(number[1]) if number else None,
                author(title), card.get('data-terms', ''))

    script = (root / 'praktika/catalog.js').read_text('utf-8')
    books = read_json(script, 'practiceBooks')
    for group in read_json(script, 'practiceCatalog'):
        for skill in group['skills']:
            name, unit = books.get(skill['id'], ['', ''])[:2]
            levels = grades('–'.join(map(str, skill['grade'])))
            add('praktika', skill['title'], '?skill=' + skill['id'], levels, 'lesson',
                book=author(name), hints=' '.join([group['title'], name, unit]))

    result = list(rows.values())
    for exam, count in [('OGE', 25), ('EGE_BASE', 21), ('EGE_PROF', 19)]:
        actual = {r['examTaskNumber'] for r in result if r['exam'] == exam and r['examTaskNumber']}
        if actual != set(range(1, count + 1)):
            raise ValueError(f'Incomplete task list for {exam}: {actual}')
    if len({r['id'] for r in result}) != len(result):
        raise ValueError('Duplicate material ID')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail if generated data has changed')
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    result = build(args.root)
    output = args.root / 'catalog/catalog.json'
    data = '[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in result) + '\n]\n'
    if args.check:
        if output.read_text('utf-8') != data:
            raise SystemExit('Rebuild catalog/catalog.json with tools/build_unified_catalog.py')
        for row in result:
            path = unquote(urlsplit(row['url']).path)
            if not (args.root / path.lstrip('/') / ('index.html' if path.endswith('/') else '')).is_file():
                if path.endswith('.pdf') and (args.root / '.git').exists():
                    # Sparse checkouts may omit the downloadable binaries.
                    found = subprocess.check_output(['git', 'ls-files', '--', path.lstrip('/')], cwd=args.root)
                    if found.strip():
                        continue
                raise SystemExit(f"Missing destination: {row['url']}")
    else:
        output.write_text(data, 'utf-8')
    print(len(result), Counter(x['section'] for x in result), Counter(x['format'] for x in result))


if __name__ == '__main__':
    main()
