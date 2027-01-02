"""Independent review of the recorded seeded book cases, never the trainer key.

Visible prompts/tables/SVG geometry are the evidence. Production task objects,
generators, checker functions and hidden answer parameters are never evaluated.
Only explicitly reviewed prompt+geometry fixtures may receive a PASS.
"""
import argparse, datetime, hashlib, json, math, pathlib, re, subprocess, sys
import xml.etree.ElementTree as ET
from fractions import Fraction
from oge_seo_preservation import WEB_HEADS, before_metadata, PAGES as SEO_PAGES, restore_seo_description
from oge_litres_edits import LITRES, restore_litres_edits
from oge_video_models_book_context import restore_book_school, verified_context, verified_navigation
from oge_worked_steps_book_context import matches_worked_steps_ui

ROOT = pathlib.Path(__file__).resolve().parent.parent
IDS = {'03','04','06','08','09','10','12','54','55','57','58','59','60','63','65','66','67','68','71'}
BOOK_BANNER = 'Книжная редакция · 31.10.2026 · v1. Результаты хранятся отдельно в этом браузере. Состав редакции'
VARIANT_PREFIXES = {
    'source': '',
    'frozen': '/book/oge/2026-10-31/v1',
    'frozen-v2': '/book/oge/2026-10-31/v2',
}
BOOK_BANNERS = {
    VARIANT_PREFIXES['frozen']: BOOK_BANNER,
    VARIANT_PREFIXES['frozen-v2']: BOOK_BANNER.replace(' · v1.', ' · v2.'),
}

# The six source routes gained a reviewed row of links and closed GIF examples
# in #560. This is the exact leading text recorded at 320, 390 and 1280 px.
TRAINER_ENTRY_PREFIXES = {
    ('54', '/trainers/oge-task11-graphs-trainer.html'):
        'К примеру на странице занятий Все задания ОГЭ Коэффициенты линейной функции Точки линейной функции',
    ('58', '/trainers/oge-task16-circle.html'):
        'Разбор геометрии ОГЭ Задания по геометрии ОГЭ Разобрать с репетитором Вписанный угол Радиус и касательная',
    ('59', '/trainers/oge-task17-quadrilaterals.html'):
        'Разбор геометрии ОГЭ Задания по геометрии ОГЭ Разобрать с репетитором Площадь трапеции Средняя линия трапеции',
    ('60', '/trainers/oge-task18-grid.html'):
        'Разбор геометрии ОГЭ Задания по геометрии ОГЭ Разобрать с репетитором Площадь треугольника на клетках Длина отрезка по клеткам',
    ('67', '/trainers/oge-task6-fractions.html'):
        'Разбор дробей Общий знаменатель Общий знаменатель Умножение дробей',
    ('71', '/trainers/task19-trainer.html'):
        'Разбор геометрии ОГЭ Задания по геометрии ОГЭ Разобрать с репетитором Третий угол треугольника Контрпример к утверждению',
}


# The standalone source widget inserts one collection link before the reviewed
# trainer links. Retain the exact page, widget, route, and original prefix.
# #1346 and #1347: course overview and plan return. Exact collection links,
# prefixes and destination questions rechecked on 320, 390 and 1280 px.
# School navigation enhancement follows the unchanged home-return module.
# #1380 added links on /, /trainers/oge-basics/ and the powers trainer.
# #1391 defers dialogue content until first use. Rechecked the three
# collection links and first tasks at 320, 390 and 1280 px.
# #1401 also mounts the widget in the constructor header. The three OGE
# routes still use their original placement. Accept only the served version.
# #1437 and #1432 changed classroom and geometry navigation. Rechecked
# collection captions, trainer links and exercises 58, 59, 67 at all three widths.
COLLECTION_WIDGET_SHA = '29c4977d20e4b23c36d4424e1182194bcfafb85387314af139b2db74e2634a18'
COLLECTION_ENTRIES = {
    ('58', '/trainers/oge-task16-circle.html'):
        ('Сборник ОГЭ-2026 · 4 типа задач на окружность →',
         '520d630309c31d4469b273256505c0100c730db47c90c5aa2f3348ad62542578'),
    ('59', '/trainers/oge-task17-quadrilaterals.html'):
        ('Сборник ОГЭ-2026 · Ромб и трапеция →',
         'fd4172be848c98ecec4c69dd4831da53b9b21f2728745c29855958f74bdb5fba'),
    ('67', '/trainers/oge-task6-fractions.html'):
        # #1319 changes assessment. The original task payload is independently
        # restored before checking its historical visual-review hash.
        ('Сборник ОГЭ-2026 · Дробь в знаменателе →',
         '235cc0c48459ac8b829700320d95a856ea3b92d858dbd38c157a08a427d64197'),
}

# #1450 changes feedback and the opt-in notation mode, not the first
# reviewed exercise. Bind the served bytes AND reverse the exact inline
# delta to the previously reviewed complete page. No fixture is repinned.
TASK6_FILE = 'trainers/oge-task6-fractions.html'
TASK6_COLLECTION_LIVE_SHA = WEB_HEADS[TASK6_FILE][0]
TASK6_BEFORE_SEO = '6278b13a4a89fc3e84693ee8a52e5926d37ff1650d58788fc0af44be229819ec'


def restore_task6_collection_page(raw):
    if digest(raw) != TASK6_COLLECTION_LIVE_SHA:
        raise ValueError('Unreviewed task 6 collection page')
    raw = before_metadata(TASK6_FILE, raw)
    if digest(raw) != TASK6_BEFORE_SEO:
        raise ValueError('Unexpected pre-SEO task 6 page')
    script = r"""
const fs = require('node:fs'), assert = require('node:assert/strict');
const {restoreTask6V2Shell,restoreTask6V2Engine,restoreTask6Neutral,restoreTask6Lesson,restoreTask6AnswerFormat} = require(process.argv[1]);
const html = restoreTask6V2Shell(fs.readFileSync(0, 'utf8'));
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(blocks.length, 1);
const block = blocks[0], start = block.index + '<script>'.length;
const beforeV2 = html.slice(0,start) + restoreTask6V2Engine(block[1]) + html.slice(start+block[1].length);
assert.equal(require('node:crypto').createHash('sha256').update(beforeV2).digest('hex'),
  'ef510e67b6d5fbc5aa1e0c5f8117912bd319d2ab15daf6719533db8a883b3dfd');
const beforeRetry = html.slice(0,start) + restoreTask6Neutral(block[1]) + html.slice(start+block[1].length);
assert.equal(require('node:crypto').createHash('sha256').update(beforeRetry).digest('hex'),
  'ead3b8648bee28723247d1a68336086c739ac5a1dc999c033a2390c79aab96b8');
const beforeLesson = html.slice(0, start) + restoreTask6Lesson(block[1]) + html.slice(start + block[1].length);
assert.equal(require('node:crypto').createHash('sha256').update(beforeLesson).digest('hex'),
  '31abad82c5ffd05d8e19630fb001aa631335682e74223eabc31a617db2cfbceb');
const prior = restoreTask6AnswerFormat(block[1]);
process.stdout.write(html.slice(0, start) + prior + html.slice(start + block[1].length));
"""
    try:
        result = subprocess.run(
            ['node', '-e', script, str(ROOT / 'tools/task6-assessment-preservation.cjs')],
            input=raw, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            check=True, timeout=15).stdout
    except (OSError, subprocess.SubprocessError) as exc:
        raise ValueError('Task 6 exact inverse failed') from exc
    reviewed = COLLECTION_ENTRIES['67', '/trainers/oge-task6-fractions.html'][1]
    if digest(result) != reviewed:
        raise ValueError('Task 6 predecessor differs from reviewed page')
    return result


# Only the source practice screen now states the credit rule before submission.
# The pinned first question, next control, geometry and all six answers stay exact.
PERCENT_ROUTE = '/trainers/oge-1-5-trainers/percent-table-trainer.html'
PERCENT_REVIEWED_SHA = '0cd5ef7d913047069ad84c4e45ad8720626214099186d39e29ac39c192fd0ef4'
PERCENT_WITHOUT_NAV_SHA = '3718a3b616283b4cbd0dc534c384524ae221c688c958e7ca2d4a13ae26eb073e'
PERCENT_OLD = 'Проверить Верно с первой попытки и без подсказок. Хочешь подсказку?'
PERCENT_NEW = 'Проверить Для самостоятельного зачёта реши с первой попытки без подсказок. Хочешь подсказку?'


def percent_entry_receipt(record):
    """Require both the current browser response and its exact reviewed predecessor."""
    if (record.get('route') != PERCENT_ROUTE or record.get('finalPath') != PERCENT_ROUTE or
            record.get('width') not in (320, 390, 1280)):
        return False
    file = PERCENT_ROUTE[1:]
    raw = (ROOT / file).read_bytes()
    live = digest(raw)
    prior = restore_seo_description(file, raw)
    page = record.get('resources', {}).get(PERCENT_ROUTE, {})
    navigation = record.get('publicWayfinding') or {}
    return (isinstance(page, dict) and page.get('status') == 200 and
            page.get('sha256') == navigation.get('servedHtmlSha256') == live and
            record.get('sha256') == record.get('finalHtmlSha256') == live and
            navigation.get('originalHtmlSha256') == PERCENT_WITHOUT_NAV_SHA and
            live == WEB_HEADS[file][0] and live != PERCENT_REVIEWED_SHA and
            digest(before_metadata(file, raw)) == SEO_PAGES[file]['after'] and
            digest(prior) == LITRES[file]['afterSha256'] and
            digest(restore_litres_edits(file, prior)) == PERCENT_REVIEWED_SHA)


def without_trainer_entry(record, text):
    route = record.get('route')
    if record.get('prefix') or record.get('finalPath') != route:
        return text
    labels = TRAINER_ENTRY_PREFIXES.get((record.get('id'), route))
    source = record.get('resources', {}).get('/assets/assistant/navigator-widget.js', {})
    if not labels or not isinstance(source, dict) or not re.fullmatch(r'[a-f0-9]{64}', str(source.get('sha256', ''))):
        return text
    collection = COLLECTION_ENTRIES.get((record['id'], route))
    if collection and source['sha256'] == COLLECTION_WIDGET_SHA:
        label, reviewed_sha = collection
        # Bind to the served HTML and independently recover the exact
        # collection page that was reviewed before the public teaching edits.
        file = route[1:]
        raw = (ROOT / file).read_bytes()
        if record['id'] == '58':
            html_sha = WEB_HEADS[file][0]
            historical = restore_book_school(file, raw)
        elif record['id'] == '59':
            html_sha = WEB_HEADS[file][0]
            if digest(before_metadata(file, raw)) != SEO_PAGES[file]['after']:
                raise ValueError('Unknown pre-SEO quadrilateral page')
            prior = restore_seo_description(file, raw)
            if digest(prior) != LITRES[file]['afterSha256']:
                raise ValueError('Unreviewed quadrilateral lesson')
            historical = restore_litres_edits(file, prior)
        elif record['id'] == '67':
            html_sha = TASK6_COLLECTION_LIVE_SHA
            historical = restore_task6_collection_page(raw)
        else:
            html_sha = reviewed_sha
            historical = restore_litres_edits(file, raw)
        page = record['resources'].get(route, {})
        prefix = label + ' ' + labels + ' '
        # The live #6 workspace places this exact reading group below the
        # exercise. Preserve the raw capture. Reverse only the reviewed UI,
        # before checking every byte of the old prompt and its independent key.
        if record['id'] == '67' and '/assets/lesson-workspace.js' in record.get('resources', {}):
            for asset, expected in (
                ('assets/lesson-workspace.js', 'bb6f58c0cc089dd0e96689e14f89add69e814ad4b05e8ec653b68edab04e6644'),
                ('assets/lesson-workspace.css', 'a30fc0c7827dc4d213f9857c1b5352c0e6fd0def06dd8811ad74c42edc1b4c30'),
            ):
                served = record['resources'].get('/' + asset, {})
                if (served.get('status') != 200 or served.get('sha256') != expected or
                        digest((ROOT / asset).read_bytes()) != expected):
                    raise ValueError('Unreviewed fraction workspace')
            intro = 'Перейти к заданию ' + ('ОГЭ №6 ' if record['width'] == 1280 else '') + 'Вычисления Учителю '
            tail = ' ' + label + ' ' + labels
            if not text.startswith(intro) or not text.endswith(tail) or text.count('Учителю') != 1:
                raise ValueError('Unexpected task 6 heading or related reading')
            text = prefix + 'Перейти к заданию ОГЭ №6 Вычисления ' + text[len(intro):-len(tail)]
        if (record.get('width') not in (320, 390, 1280) or
                not isinstance(page, dict) or page.get('status') != 200 or
                page.get('sha256') != html_sha or source.get('status') != 200 or
                (record.get('publicWayfinding') or {}).get('servedHtmlSha256') != html_sha or
                digest(raw) != html_sha or
                digest(historical) != reviewed_sha or
                digest((ROOT / 'assets/assistant/navigator-widget.js').read_bytes()) != COLLECTION_WIDGET_SHA or
                not text.startswith(prefix) or text.count(label) != 1):
            raise ValueError('Unexpected standalone OGE collection entry')
        return text[len(prefix):]
    return text.removeprefix(labels + ' ')


def digest(data):
    return hashlib.sha256(data if isinstance(data, bytes) else data.encode()).hexdigest()

def stable(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))

def plain(text):
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', text)).strip()

def number(value):
    if isinstance(value, dict) and set(value) == {'n','d'}:
        return int(value['n']) / int(value['d'])
    return float(value)

def unbox(value):
    if isinstance(value, dict) and set(value) == {'answer'}:
        return value['answer']
    if isinstance(value, dict) and set(value) == {'n','d'}:
        return number(value)
    if isinstance(value, list) and len(value) == 1:
        return unbox(value[0])
    return value

def equal(a,b):
    a,b=unbox(a),unbox(b)
    if isinstance(a,bool) or isinstance(b,bool):return a is b
    if isinstance(a,dict) and isinstance(b,dict):return a.keys()==b.keys() and all(equal(a[k],b[k])for k in a)
    if isinstance(a,list) and isinstance(b,list):return len(a)==len(b) and all(equal(x,y)for x,y in zip(a,b))
    try:return abs(float(a)-float(b)) <= 1e-8
    except (TypeError,ValueError):return a==b

def geom(svgs):
    # Only visible coordinates and visible labels, never data-* semantic IDs.
    attrs={'x','y','x1','x2','y1','y2','cx','cy','r','width','height','d','points','viewBox'}
    rows=[]
    for s in svgs:
        if not s.get('svg'):continue
        node=ET.fromstring(s['svg'])
        rows.append([(n.tag.rsplit('}',1)[-1],{k:v for k,v in n.attrib.items() if k in attrs},n.text or '')for n in node.iter()])
    return digest(stable(rows))

def elems(record,kind,svg=0):
    root=ET.fromstring(record['visibleSvgLabels'][svg]['svg'])
    return [n for n in root.iter() if n.tag.rsplit('}',1)[-1]==kind]

def graph_mapping(record):
    order=[];details=[]
    for i,s in enumerate(record['visibleSvgLabels']):
        lines=elems(record,'polyline',i)
        pts=[[tuple(map(float,p.split(',')))for p in n.attrib['points'].split()]for n in lines]
        if len(pts)==2:
            kind='reciprocal'
        elif len(pts)==1 and max(abs(x+y-300)for x,y in pts[0])<.2:
            kind='linear'
        elif len(pts)==1 and min(abs(x-150)+abs(y-150)for x,y in pts[0])<.2 and all(y<=150.1 for x,y in pts[0]):
            kind='parabola'
        else:raise ValueError('Unreviewed graph shape')
        order.append(kind);details.append({'graph':i+1,'shape':kind,'visiblePolylineCount':len(pts),'points':sum(map(len,pts))})
    assert sorted(order)==['linear','parabola','reciprocal']
    return [order.index(k)+1 for k in ['linear','parabola','reciprocal']],details

def graph_atoms(expected):
    return sorted([('point',number(x['v'])) if x['type']=='point' else ('interval',number(x['lo']),number(x['hi']),x['loCl'],x['hiCl']) for x in expected])


# A fresh assessment now excludes the immediately rehearsed trapezoid.
# Bind the replacement to the single reviewed source case. The signature
# covers the exact prompt, four statements, reasons and all figure highlights.
def reviewed_parallelogram(record, item):
    if (record['id'] != '65' or record['prefix'] != '' or record['width'] != 1280 or
            record.get('randomSeed') != 3193760306 or
            item['prompt'] != 'Дано. Внутри параллелограмма ABCD выбрана точка E. Доказать. Сумма площадей треугольников BEC и AED равна половине площади параллелограмма.'):
        return False
    exact = json.dumps(item, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    return hashlib.sha256(exact).hexdigest() == 'd3081c87102f89a66fe0e4f5e9f213d346b172121081b1bb9cc0c32a1c2ec9d8'


def matches_proof_figure_ui(record, text, fixture_texts, item, fixture_oracles):
    """Replay only the drawing controls and card heading of the live proof."""
    route = '/trainers/oge-task24-proofs.html'
    if (record['id'] != '65' or record['prefix'] or record.get('route') != route or
            record.get('finalPath') != route or (record.get('videoModelContext') or {}).get('sourceBase') !=
            '18b44244753ac806d449a2040ad4b8c8af9acaf3'):
        return False
    old = 'Показать целиком Крупный чертёж: двигай его в стороны и вверх-вниз. С клавиатуры — стрелками после выбора рисунка.'
    captions = {
        320: 'Увеличить подписи Чертёж целиком.',
        390: 'Увеличить подписи Чертёж целиком.',
        1280: 'Показать целиком Крупный чертёж: прокручивай его стрелками после выбора рисунка.',
    }
    caption = captions.get(record.get('width'))
    if not caption:
        return False
    assets = {
        '/trainers/oge-course-proof.css': 'b98618bba320cdad70fb9f2e31cdf64bc4e7763e745abef33343717058708f66',
        '/trainers/oge-course-proof.js': '6f11e5d93a0124005729387e1ca8f93c3d5a0100224017c9ded2d22be4ba3b2d',
    }
    for path, expected in assets.items():
        loaded = record.get('resources', {}).get(path, {})
        payload = (ROOT / path[1:]).read_bytes()
        if loaded.get('status') != 200 or loaded.get('sha256') != digest(payload):
            return False
        if path == '/trainers/oge-course-proof.js':
            # Only the index used for a reordered step changed. Reconstruct
            # the reviewed callback before checking the original asset pin.
            indexed = (b" qa('.chain .citem',main).forEach((node,position)=>{\n"
                       b"  const i=Number(node.dataset.proofStep??position);\n")
            if payload.count(indexed) != 1:
                return False
            payload = payload.replace(indexed, b" qa('.chain .citem',main).forEach((node,i)=>{\n", 1)
        if digest(payload) != expected:
            return False
    # Both controls belong to the first screen. Later prompts contain only
    # the condition, so their exact reviewed text is carried over unchanged.
    old_heading = 'КАРТОЧКИ — ВЫБИРАЙ ПО ПОРЯДКУ'
    new_heading = 'КАКИЕ УТВЕРЖДЕНИЯ УЖЕ МОЖНО ОБОСНОВАТЬ?'
    def current_prompt(original):
        return original.replace(old, caption, 1).replace(old_heading, new_heading, 1)

    return (any(original.count(old) == original.count(old_heading) == 1 and text == current_prompt(original)
                for original in fixture_texts) and
            (any(item == dict(oracle, prompt=current_prompt(oracle['prompt']))
                 for oracle in fixture_oracles) or reviewed_parallelogram(record, item)))


# The four source-only controls in PR 1353 insert one label immediately before
# the first SVG text on narrow screens. These are UI pins, not new math fixtures.
FIGURE_PAGES = {
    '08': ('paper-sheets', 'А0 — весь прямоугольник А1 А2 А3 А4 А5 А6 А6 Увеличить рисунок',
           'b8eba50aca39768310eb2043d13acb0971d62f760490a66c5b3abd3fe3ecd54e',
           '980b2092b7d09195fcdfb99619f5b35833912a18c10065ed8b900f7bd5ac1b27'),
    '09': ('roads-grid', '4 1 3 2 Увеличить рисунок',
           '42f46f4f88161ee26ff09bc9112b3d39cf837163151eb7d767db850fccee7200',
           '3248a9c8f60155ca72776efb7f0249056609439094c45f5c722a19ab88c0d21f'),
    '10': ('roads-schema', 'река пруд конюшня Антоновка (дано) 1 2 3 4 5 6 7 Увеличить рисунок',
           'eadd82216a383704b9de4bb5056453b76705fc6a1218ec54402e8b091f62a39a',
           '3845bfe9edb7548419d26114b6b92dc390dfbe282ca1c304df9922581454a83e'),
    '12': ('tariffs', '0 0 50 0,5 100 1 150 1,5 200 2 250 2,5 300 3 350 3,5 400 4',
           '76110ec62fa383a33ed7718c18708411e65570c28ec20cd6cec5475ce0fdcb6c',
           'e3887f196da7ac8fb60efd524e7f3b13bf623bffe93ee922c98d4cb7e59eca9d'),
}
# Source-page receipts after the public study notes. FIGURE_PAGES retains
# the complete reviewed predecessor (and the version without the return bar).
FIGURE_BEFORE_SEO = {
    '08': 'd3651bf5d873ed17e8ec858edd9b9d07d6ec12b44317159205a75d721be3b4ac',
    '09': 'c79b5d4dd8b13467cabfcde5e70f0abec0d1579f9be5626fe92c9a83051476f9',
    '10': '033a433087779ac997b46de43a64a881706631de05fe4a248004a7bfe6bf9d5a',
    '12': 'adc9840db56184707a306baa9e7aa2c2d0b742b9f8ae8da3febe24f36bdb14fc',
}
FIGURE_LIVE = {
    ident: WEB_HEADS[f'trainers/oge-1-5-trainers/practice-1-5-{page[0]}.html'][0]
    for ident, page in FIGURE_PAGES.items()
}
FIGURE_ASSETS = {
    'practical-variant.css': 'ac7f159e385a17aea03717779fbe9ae1d69f06ed1073b6cf801c6ba3cf21b41e',
    'practical-variant.js': '532934c5fcc60511f07a451c62f40f1ea5437958a34b14b98f76d47667e8fa2f',
}


def matches_figure_overview(record, text, original):
    """Rebuild the precise new caption from the reviewed screen, never strip user text."""
    pin = FIGURE_PAGES.get(record.get('id'))
    if not pin or record.get('prefix') != '' or record.get('width') not in (320, 390):
        return False
    slug, anchor, reviewed_sha, original_sha = pin
    html_sha = FIGURE_LIVE[record['id']]
    folder = '/trainers/oge-1-5-trainers/'
    name = f'practice-1-5-{slug}.html'
    if record.get('route') != folder + name or record.get('finalPath') != folder + name:
        return False
    relative = folder[1:] + name
    raw = (ROOT / relative).read_bytes()
    if (digest(raw) != html_sha or
            digest(before_metadata(relative, raw)) != FIGURE_BEFORE_SEO[record['id']] or
            digest(restore_book_school(relative, raw)) != reviewed_sha):
        return False
    navigation = record.get('publicWayfinding') or {}
    if navigation.get('originalHtmlSha256') != original_sha:
        return False
    if not (record.get('sha256') == record.get('finalHtmlSha256') ==
            navigation.get('servedHtmlSha256') == html_sha):
        return False
    for file, expected in {name: html_sha, **FIGURE_ASSETS}.items():
        resource = record.get('resources', {}).get(folder + file, {})
        if resource.get('status') != 200 or resource.get('sha256') != expected:
            return False
        if digest((ROOT / folder[1:] / file).read_bytes()) != expected:
            return False
    label = 'Показать рисунок целиком '
    return (original.count(anchor) == 1 and label not in original and
            text == record.get('initialVisibleText') == original.replace(anchor, label + anchor, 1))


# Reviewed, non-mathematical return controls in the public learner view.
# Bind the complete label to its one position on that exact page. Keep the
# original screen, prompt, geometry, answer and independent calculation pins.
TO_PROOF = 'Перейти к доказательству №24 '
PENDING_NOTE = 'Ответ проверяется отдельно. Обоснование требует сверки с учителем. '
RETURN_UI = {
    '03': ('oge-1-5-trainers/percent-table-trainer', 'Следующая задача →', 'Повторить · Проценты'),
    '54': ('oge-task11-graphs-trainer', 'Выбрать тему · мои результаты', 'Повторить · Задание №11 по шагам'),
    '55': ('oge-task12-formulas-trainer', 'Следующее задание Об этом задании', 'Повторить · Величины и единицы'),
    '57': ('oge-task14-progressions', 'Другая задача Об этом задании', 'Повторить · Задание №14 по шагам'),
    '58': ('oge-task16-circle', 'Проверить', TO_PROOF+'Повторить · Задание №16 по шагам'),
    '59': ('oge-task17-quadrilaterals', 'Проверить', TO_PROOF+'Повторить · Задание №17 по шагам'),
    '60': ('oge-task18-grid', 'Проверить Другая задача →', 'Повторить · Единицы площади'),
    '63': ('oge-task22-functions-graphs', 'Мои результаты · подтипы', PENDING_NOTE+'Повторить · Графики функций'),
    '65': ('oge-task24-proofs', 'На ОГЭ нужно записать полное решение с обоснованием.', PENDING_NOTE+'Повторить · Задание №24 по шагам'),
    '66': ('oge-task25-geometry', 'Записать ход решения', PENDING_NOTE+'Повторить · Подобие треугольников'),
    '68': ('oge-task7-number-line', 'Следующая → Об этом задании', 'Повторить · Числа на прямой'),
    '71': ('task19-trainer', 'Другое утверждение →', 'Повторить · Задание №19 по шагам'),
}
ROW_ASSETS = {
    '/assets/oge-row-return.js': 'f552bd67c38aeb2d11944c0c23e45d522ca23d2c2bb847a5a730d875a8cbf6ad',
    '/assets/mathexam-bridge.js': '4ece870110040f808487f85b7882919bbb838dea1b91d5da3ba08f7659953e5a',
}


def without_return_controls(record, text):
    entry = RETURN_UI.get(record['id'])
    if not entry or record['prefix']:
        return text
    resources = record.get('resources', {})
    if '/assets/oge-row-return.js' not in resources:
        return text
    name, anchor, label = entry
    path = '/trainers/' + name + '.html'
    if record['width'] not in (320, 390, 1280) or record['route'] != path or record['finalPath'] != path:
        return None
    for url, expected in ROW_ASSETS.items():
        receipt = resources.get(url, {})
        if (receipt.get('status') != 200 or receipt.get('sha256') != expected or
                digest((ROOT / url[1:]).read_bytes()) != expected):
            return None
    target = anchor + ' ' + label + ' '
    if text.count(target) != 1 or text.count(label) != 1:
        return None
    return text.replace(target, anchor + ' ', 1)


def return_controls_selftest():
    resources = {url: {'status': 200, 'sha256': pin} for url, pin in ROW_ASSETS.items()}
    for ident, (name, anchor, label) in RETURN_UI.items():
        path = '/trainers/' + name + '.html'
        record = dict(id=ident, prefix='', width=360, route=path, finalPath=path, resources=resources)
        original = 'Вычислите 7 + 11. ' + anchor + ' Ещё одна задача'
        text = original.replace(anchor, anchor + ' ' + label)
        # The book recorder has exactly three approved capture widths.
        assert without_return_controls(record, text) is None
        for width in (320, 390, 1280):
            record['width'] = width
            assert without_return_controls(record, text) == original
            assert without_return_controls(record, text.replace('7 + 11', '7 + 10')) != original
            assert without_return_controls(record, text.replace(label, label + ' ' + label)) is None
            assert without_return_controls(record, text.replace(anchor, 'другая кнопка')) is None
            assert without_return_controls(dict(record, finalPath='/'), text) is None
            assert without_return_controls(dict(record, prefix=VARIANT_PREFIXES['frozen']), text) == text
            for url in ROW_ASSETS:
                stale = {**resources, url: {'status': 200, 'sha256': '0' * 64}}
                assert without_return_controls(dict(record, resources=stale), text) is None


def exact_reviewed_context(record, oracle, fixtures):
    """Replay is limited to the manually reviewed condition and visible geometry.

    Known presentation changes use exact source-route text and leave all
    remaining context, oracle prompts and geometry under the original checks.
    """
    fixture = fixtures.get(record['id'])
    if fixture is None:return False
    if not record['prefix']:
        fixture = fixture.get('sourceVariant', fixture)
    navigation = record.get('publicWayfinding')
    fixture_texts = [fixture['visibleText'], *fixture.get('alternativeVisibleTexts', [])]
    if record['id'] == '03' and record['prefix'] == '':
        if not percent_entry_receipt(record) or fixture['visibleText'].count(PERCENT_OLD) != 1:
            return False
        fixture_texts = [fixture['visibleText'].replace(PERCENT_OLD, PERCENT_NEW, 1)]
    if navigation:
        # The recorder retains raw visible text and exact payload hashes; only
        # the separately checked two-link return bar is outside the exercise.
        if not verified_navigation(record):return False
        loaded = record.get('resources',{}).get(record.get('finalPath',''),{})
        if navigation.get('servedHtmlSha256') != loaded.get('sha256'):return False
        if not re.fullmatch(r'[a-f0-9]{64}',navigation.get('originalHtmlSha256','')):return False
        if 'removedLegacyReturn' in navigation:
            # This one source page replaced its redundant old course link.
            # The recorder reconstructs its exact historical HTML; every case
            # is bound to the unchanged, previously reviewed payload receipt.
            route = '/trainers/oge-task6-fractions.html'
            if record['id']!='67' or record.get('finalPath')!=route or record.get('route')!=route:return False
            if navigation['removedLegacyReturn']!='← К курсу ОГЭ':return False
            approved = fixture.get('firstVisualReviewPayloads',{}).get(route,{})
            if not approved.get('sha256') or navigation['originalHtmlSha256']!=approved['sha256']:return False
            old = 'Перейти к заданию ← К курсу ОГЭ '
            if not all(value.startswith(old) and value.count(old)==1 for value in fixture_texts):return False
            fixture_texts = ['Перейти к заданию '+value[len(old):] for value in fixture_texts]
    context = verified_context(record)
    if context is None:return False
    text, native_geometry = context
    text = without_trainer_entry(record, text)
    text = without_return_controls(record, text)
    if text is None:return False
    if record['prefix']:
        banner = BOOK_BANNERS.get(record['prefix'])
        if banner is None:return False
        if text.startswith(banner+' '):text = text[len(banner)+1:]
        elif text.endswith(' '+banner):text = text[:-len(banner)-1]
        else:return False
    item={'prompt':oracle['prompt'], 'expected':oracle['expected']}
    # The complete mathematical prompt is immutable, including its last character.
    if not record['prefix'] and record['id'] in FIGURE_PAGES and record['width'] in (320, 390):
        return (geom(native_geometry) == fixture['geometrySha256'] and item in fixture['oracles']
                and matches_figure_overview(record, text, fixture['visibleText']))
    if record['id']=='67':
        item['promptHtml']=oracle.get('promptHtml')
        if not oracle.get('promptHtml'):
            # The first case was also reviewed visually. Bind that observation
            # to the exact loaded public payload, not merely flattened text.
            route=record['prefix']+record['route']
            approved=fixture.get('firstVisualReviewPayloads',{}).get(route,{})
            actual=record.get('resources',{}).get(route,{})
            actual_hash = navigation['originalHtmlSha256'] if navigation else actual.get('sha256')
            if not approved.get('sha256') or actual_hash!=approved['sha256']:return False
    return (geom(native_geometry) == fixture['geometrySha256'] and
            ((item in fixture['oracles'] and
              (text in fixture_texts or matches_worked_steps_ui(record, text, fixture_texts))) or
             matches_proof_figure_ui(record, text, fixture_texts, item, fixture['oracles'])))

def wayfinding_context_selftest(fixtures):
    """The one removed link cannot excuse changes to questions or payloads."""
    import copy
    fixture = fixtures['67'].get('sourceVariant',fixtures['67'])
    route = '/trainers/oge-task6-fractions.html'
    original_hash = fixture['firstVisualReviewPayloads'][route]['sha256']
    text = fixture['visibleText'].replace('Перейти к заданию ← К курсу ОГЭ ','Перейти к заданию ',1)
    label = '← Все темы ОГЭ Главная'
    record = {'id':'67','prefix':'','route':route,'finalPath':route,
              'initialVisibleText':text,'unfilteredInitialVisibleText':label+' '+text,
              'visibleSvgLabels':[], 'resources':{route:{'sha256':'a'*64}},
              'publicWayfinding':{'kind':'oge-return-v1','visibleText':label,
                'servedHtmlSha256':'a'*64,'originalHtmlSha256':original_hash,
                'removedLegacyReturn':'← К курсу ОГЭ'}}
    oracle = fixture['oracles'][0]
    assert exact_reviewed_context(record,oracle,fixtures)
    probes = [
        ('id','66'),('route','/other.html'),('finalPath','/other.html'),
        ('prefix',VARIANT_PREFIXES['frozen']),('initialVisibleText',text+' changed condition'),
        ('unfilteredInitialVisibleText',label+' '+text+' changed raw text')]
    for key,value in probes:
        changed=copy.deepcopy(record);changed[key]=value
        assert not exact_reviewed_context(changed,oracle,fixtures),key
    for key,value in [('removedLegacyReturn','different link'),('originalHtmlSha256','b'*64),
                      ('servedHtmlSha256','b'*64),('kind','other'),('visibleText','different bar')]:
        changed=copy.deepcopy(record);changed['publicWayfinding'][key]=value
        assert not exact_reviewed_context(changed,oracle,fixtures),key
    changed=copy.deepcopy(record);del changed['publicWayfinding']['removedLegacyReturn']
    assert not exact_reviewed_context(changed,oracle,fixtures)
    changed_oracle=copy.deepcopy(oracle);changed_oracle['expected']=['0']
    assert not exact_reviewed_context(record,changed_oracle,fixtures)
    with_examples = copy.deepcopy(record)
    with_examples['resources']['/assets/assistant/navigator-widget.js'] = {'sha256':'c'*64}
    prefix = TRAINER_ENTRY_PREFIXES[('67', route)] + ' '
    with_examples['initialVisibleText'] = prefix + text
    with_examples['unfilteredInitialVisibleText'] = label + ' ' + prefix + text
    assert exact_reviewed_context(with_examples, oracle, fixtures)
    for addition in ('Другая ссылка ', '9 вместо 1 '):
        changed = copy.deepcopy(with_examples)
        changed['initialVisibleText'] = prefix + addition + text
        changed['unfilteredInitialVisibleText'] = label + ' ' + changed['initialVisibleText']
        assert not exact_reviewed_context(changed, oracle, fixtures)

def collection_context_selftest():
    import copy
    def accepted(record, text):
        try:
            return without_trainer_entry(record, text) == prompt
        except ValueError:
            return False
    widget = '/assets/assistant/navigator-widget.js'
    for (ident, route), (caption, reviewed_sha) in COLLECTION_ENTRIES.items():
        page_sha = digest((ROOT / route[1:]).read_bytes())
        if ident == '67':
            assert page_sha == TASK6_COLLECTION_LIVE_SHA != reviewed_sha
            assert digest(restore_task6_collection_page((ROOT / route[1:]).read_bytes())) == reviewed_sha
            try:
                restore_task6_collection_page((ROOT / route[1:]).read_bytes() + b'\n')
            except ValueError:
                pass
            else:
                raise AssertionError('Unreviewed task 6 bytes must be rejected')
        elif ident in ('58', '59'):
            assert page_sha != reviewed_sha
        else:
            assert page_sha == reviewed_sha
        record = {'id': ident, 'route': route, 'finalPath': route, 'width': 320, 'prefix': '',
                  'resources': {route: {'status': 200, 'sha256': page_sha},
                                widget: {'status': 200, 'sha256': COLLECTION_WIDGET_SHA}},
                  'publicWayfinding': {'servedHtmlSha256': page_sha}}
        labels = TRAINER_ENTRY_PREFIXES[ident, route]
        prompt = 'Вычислите 1 + 2.'
        visible = caption + ' ' + labels + ' ' + prompt
        assert accepted(record, visible), route
        # A genuine pre-SEO receipt must not authenticate a live capture.
        stale_head = copy.deepcopy(record)
        stale_sha = digest(before_metadata(route[1:], (ROOT / route[1:]).read_bytes()))
        assert stale_sha != page_sha
        stale_head['resources'][route]['sha256'] = stale_sha
        stale_head['publicWayfinding']['servedHtmlSha256'] = stale_sha
        assert not accepted(stale_head, visible), route
        if ident in ('58', '59', '67'):
            # A valid old hash is not a receipt for today's served page.
            stale = copy.deepcopy(record)
            stale['publicWayfinding']['servedHtmlSha256'] = reviewed_sha
            assert not accepted(stale, visible)
            stale['resources'][route]['sha256'] = reviewed_sha
            assert not accepted(stale, visible)
        stale_widget = copy.deepcopy(record)
        stale_widget['resources'][widget]['sha256'] = 'e348b2a87222f27ccf4ce6ed4d969ae4922991bb159ce7c2530ba69951db3666'
        assert not accepted(stale_widget, visible), 'Reject the old collection widget'
        stale_widget['resources'][widget]['sha256'] = '6243cf114c85b9e191562937acfcd6075b3159ad03eb9cb53ff2935453e16a5c'
        assert not accepted(stale_widget, visible), 'Reject the widget before the geometry navigation update'
        stale_widget['resources'][widget]['sha256'] = '58b65075d5ebd2fb7c9a923b4bfbe8853acffb5ac909af4f6965368fb76e83d4'
        assert not accepted(stale_widget, visible), 'Reject the widget before the classroom update'
        stale_widget['resources'][widget]['sha256'] = '835299938d884e41abd340e6be62727a49f540f9efe05e600ff4526f3311cd26'
        assert not accepted(stale_widget, visible), 'Reject the widget before the teacher constructor'
        stale_widget['resources'][widget]['sha256'] = 'a938d552f5d30b92b58cfae19a7ad3a1dc81492b19af6c7077f0e3c64bc2665d'
        assert not accepted(stale_widget, visible), 'Do not normalize a previously served widget'
        stale_widget['resources'][widget]['sha256'] = '167f4e7335334de4cb9d09e4e3f08a6635f4153872a04bc474ca422f5061018f'
        assert not accepted(stale_widget, visible), 'Reject the pre-likbez widget on all three routes'
        stale_widget['resources'][widget]['sha256'] = '7f202c09c1bd4ce3f45efb8f3ce68f2ea448ba978014991583d0c17bb46043eb'
        assert not accepted(stale_widget, visible), 'Reject the widget with preloaded dialogue content'
        stale_widget['resources'][widget]['sha256'] = 'e8a2c45bd083f27ea71f5858dfc4f70a98fbc593a90199854e7ad46e7c5b1a34'
        assert not accepted(stale_widget, visible), 'Reject the widget before the site navigation update'
        if ident == '67':
            stale = copy.deepcopy(record)
            old_page = '92c28b210123e6151fab96b6845ac8605e23ccee677d585a2a60e3acecb7e4cf'
            stale['resources'][route]['sha256'] = old_page
            stale['publicWayfinding']['servedHtmlSha256'] = old_page
            assert not accepted(stale, visible)
        for text in (visible.replace('2026', '2025'), caption + ' ' + visible,
                     visible.replace(caption + ' ', ''), visible.replace(labels, ''), visible.replace(prompt, '9 ' + prompt)):
            assert not accepted(record, text)
        for key, value in [('prefix', '/book/oge/2026-10-31/v2'), ('id', '00'),
                           ('route', '/'), ('width', 800), ('finalPath', '/')]:
            assert not accepted(dict(record, **{key: value}), visible)
        for url in (widget, route):
            for key, value in [('status', 404), ('sha256', 'b' * 64)]:
                changed = copy.deepcopy(record)
                changed['resources'][url][key] = value
                assert not accepted(changed, visible)


def percent_entry_selftest(fixtures):
    import copy
    route = PERCENT_ROUTE
    sha = digest((ROOT / route[1:]).read_bytes())
    fixture = fixtures['03']
    oracle = fixture['oracles'][0]
    bar = '← Все темы ОГЭ Главная'
    original = fixture['visibleText']
    current = original.replace(PERCENT_OLD, PERCENT_NEW, 1)
    record = {'id': '03', 'route': route, 'finalPath': route, 'prefix': '', 'width': 320,
              'initialVisibleText': current, 'unfilteredInitialVisibleText': bar + ' ' + current,
              'sha256': sha, 'finalHtmlSha256': sha, 'visibleSvgLabels': [],
              'resources': {route: {'status': 200, 'sha256': sha}},
              'publicWayfinding': {'kind': 'oge-return-v1', 'visibleText': bar,
                                    'servedHtmlSha256': sha, 'originalHtmlSha256': PERCENT_WITHOUT_NAV_SHA}}
    for width in (320, 390, 1280):
        assert exact_reviewed_context(dict(record, width=width), oracle, fixtures)
    for text in (original, current.replace('30%', '31%', 1),
                 current.replace(PERCENT_NEW, ''), current + ' ' + PERCENT_NEW):
        assert text != current
        changed = dict(record, initialVisibleText=text, unfilteredInitialVisibleText=bar + ' ' + text)
        assert not exact_reviewed_context(changed, oracle, fixtures)
    for key, value in [('width', 800), ('route', '/'), ('finalPath', '/'), ('prefix', VARIANT_PREFIXES['frozen']),
                       ('finalHtmlSha256', PERCENT_REVIEWED_SHA), ('sha256', PERCENT_REVIEWED_SHA),
                       ('visibleSvgLabels', [{'svg': '<svg><text>31%</text></svg>'}])]:
        assert not exact_reviewed_context(dict(record, **{key: value}), oracle, fixtures)
    for key, value in [('expected', 61), ('prompt', oracle['prompt'] + ' changed')]:
        assert not exact_reviewed_context(record, dict(oracle, **{key: value}), fixtures)
    stale = copy.deepcopy(record)
    stale['resources'][route]['status'] = 404
    assert not exact_reviewed_context(stale, oracle, fixtures)
    stale = copy.deepcopy(record)
    stale['sha256'] = stale['finalHtmlSha256'] = PERCENT_REVIEWED_SHA
    stale['resources'][route]['sha256'] = stale['publicWayfinding']['servedHtmlSha256'] = PERCENT_REVIEWED_SHA
    assert not exact_reviewed_context(stale, oracle, fixtures)


def rendered_fraction(html):
    """Evaluate only the recorded, rendered expression HTML with exact rationals.

    Closed syntax: numeric spans, ordinary/nested/mixed fractions, parentheses,
    arithmetic signs and integer powers. No production functions or bank keys.
    The second return value is a fully parenthesized calculation for the report.
    """
    def numeric(text):
        text=text.strip().replace('−','-').replace(',','.')
        if not re.fullmatch(r'-?\d+(?:\.\d+)?',text):raise ValueError('Unsupported numeric literal')
        return (Fraction(text),text)

    def expression(tokens):
        cursor=0
        def expr(minimum=0):
            nonlocal cursor
            if cursor>=len(tokens):raise ValueError('Missing operand')
            token=tokens[cursor];cursor+=1
            if isinstance(token,tuple):left=token
            elif token in ('+','-'):
                arg=expr(25)
                left=(arg[0] if token=='+' else -arg[0], token+'('+arg[1]+')')
            elif token=='(':
                left=expr()
                if cursor>=len(tokens) or tokens[cursor]!=')':raise ValueError('Missing closing parenthesis')
                cursor+=1
            else:raise ValueError('Invalid prefix')
            while cursor<len(tokens):
                op=tokens[cursor]
                if not isinstance(op,str):break
                precedence={'+':10,'-':10,'*':20,'/':20,'^':30}.get(op)
                if precedence is None or precedence<minimum:break
                cursor+=1;right=expr(precedence if op=='^' else precedence+1)
                a,b=left[0],right[0]
                if op=='+':value=a+b
                elif op=='-':value=a-b
                elif op=='*':value=a*b
                elif op=='/':value=a/b
                else:
                    if b.denominator!=1 or abs(b.numerator)>100:raise ValueError('Unsupported exponent')
                    value=a**b.numerator
                left=(value,'('+left[1]+op+right[1]+')')
            return left
        result=expr()
        if cursor!=len(tokens):raise ValueError('Unconsumed expression tokens')
        return result

    def tokens(node):
        if node.tag not in ('root','span','sup','div'):raise ValueError('Unsupported rendered HTML element')
        classes=set(node.attrib.get('class','').split())
        if any(k!='class' for k in node.attrib):raise ValueError('Unexpected rendered HTML attribute')
        children=list(node)
        def child_tokens():
            out=[]
            if node.text and node.text.strip():out.append(numeric(node.text))
            for child in children:
                out.extend(tokens(child))
                if child.tail and child.tail.strip():out.append(numeric(child.tail))
            return out
        if node.tag=='root' or classes in ({'fn'},{'fd'},{'expr'}):return child_tokens()
        if node.tag=='sup':return ['^',*child_tokens()]
        if 'f' in classes and classes<= {'f','big'}:
            if len(children)!=2 or [c.attrib.get('class') for c in children]!=['fn','fd']:
                raise ValueError('Malformed displayed fraction')
            a=expression(tokens(children[0]));b=expression(tokens(children[1]))
            return [(a[0]/b[0],'('+a[1]+')/('+b[1]+')')]
        if classes=={'mx'}:
            if len(children)!=2:raise ValueError('Malformed mixed fraction')
            a=expression(tokens(children[0]));b=expression(tokens(children[1]))
            if a[0].denominator!=1 or a[0]<0 or not 0<b[0]<1:raise ValueError('Unsupported mixed fraction')
            return [(a[0]+b[0],'('+a[1]+'+'+b[1]+')')]
        if children:raise ValueError('Unexpected children in scalar/operator')
        text=node.text or ''
        if classes=={'mn'}:return [numeric(text)]
        if classes in ({'mo'},{'br'}):
            op=text.strip().replace('−','-').replace('·','*').replace(':','/')
            if op not in ('+','-','*','/','(',')'):raise ValueError('Unsupported operator')
            return [op]
        raise ValueError('Unsupported rendered expression class')

    root=ET.fromstring('<root>'+html+'</root>')
    return expression(tokens(root))

def fraction_evaluator_selftest():
    def n(x):return '<span class="mn">'+str(x)+'</span>'
    def o(x):return '<span class="mo">'+x+'</span>'
    def f(a,b):return '<span class="f"><span class="fn">'+a+'</span><span class="fd">'+b+'</span></span>'
    examples=[
      (n('0,1')+o('+')+n('0,2'),Fraction(3,10)),
      (f(n(1),f(n(1),n(30))+o('+')+f(n(1),n(42))),Fraction(35,2)),
      (n(2)+o('+')+n(3)+o('·')+n(4),Fraction(14)),
      (o('(')+n(2)+o('+')+n(3)+o(')')+o('·')+n(4),Fraction(20)),
      (n(8)+o(':')+n(2)+o(':')+n(2),Fraction(2)),
      (o('−')+n(2)+'<sup>'+n(2)+'</sup>',Fraction(-4)),
      (n(10)+'<sup>'+n('-2')+'</sup>',Fraction(1,100)),
      ('<span class="mx">'+n(2)+f(n(3),n(4))+'</span>',Fraction(11,4))]
    for html,expected in examples:
        if rendered_fraction(html)[0]!=expected:raise AssertionError('Independent fraction evaluator self-test failed')
    for html in ['<span class="unknown">2</span>',n(1)+n(2),f(n(1),n(0))]:
        try:rendered_fraction(html)
        except (ValueError,ZeroDivisionError):pass
        else:raise AssertionError('Unsupported expression must fail closed')

PRACTICAL = {
 '04': [
 ('2346','По видимому плану: вход в нижний Г-образный коридор №2; справа в конце коридора кладовая №3; справа от наибольшей гостиной №6 спальня №4. Порядок таблицы: 2,3,4,6.'),
 (math.ceil(12*13/14),'Шаг сетки 24 SVG units = 0,4 м. Гостиная: 288/24 × 312/24 = 12×13=156 клеток; доска 0,2×0,8=0,16 м² равна одной клетке. ceil(156/14)=12 упаковок.'),
 ((19*5+5*6)*.4**2,'Коридор состоит из прямоугольников 456×120 и 120×144 SVG units при клетке24: 19×5+5×6=125 клеток. 125×0,4²=20 м².'),
 ((10*3-4*5)/(4*5)*100,'Лоджия кухни 240×72/24²=30 клеток; кладовая96×120/24²=20. (30−20)/20×100=50%.'),
 (min(28000+1700,27000+1800),'Только А и К имеют вертикальную загрузку и высоту≤85см. Их полные цены29700 и28800; Е иЖ высотой89см не подходят. Минимум28800 ₽.')],
 '06': [
 ('3274','На видимом плане узкая теплица внутри верхнего левого огорода имеет№3, огород№2, верхний правый сарай№7, нижняя левая квадратная баня№4.'),
 (2*4*2**2,'Гараж справа внизу:56×112 SVG units при шаге28 = 2×4 клеток. Клетка2м×2м, площадь8×4=32 м².'),
 (math.ceil(2*5*4/3.5),'Отдельная схема площадки2×5 клеток по4 м²:40м². ceil(40/3,5)=12 упаковок.'),
 ((3*3-1*4)/(1*4)*100,'Баня84×84/28²=9 клеток; теплица28×112/28²=4 клетки. (9−4)/4×100=125%.'),
 (min(math.ceil(232*.6/5)*2400+400,math.ceil(232*.4/4)*2300+600),'Магазин1: ceil(232×0,6/5)=28 банок, 28×2400+400=67600. Магазин2: ceil(232×0,4/4)=24,24×2300+600=55800. Минимум55800 ₽.')],
 '08': [
 ('2431','В видимой таблице А0=1189×841 соответствует№2, А2=594×420 —№4, А3=420×297 —№3, А6=148×105 —№1. Получается2431.'),
 (2**(2-1),'Каждый следующий формат вдвое меньше по площади. Из А1 получается2^(2−1)=2 листаА2.'),
 (1000000/2**2,'Условие явно требует идеальную модельА0=1м². А2=1/4м²=250000мм²; произведение округлённых линейных размеров не используется.'),
 (round(297/420,1),'Вопрос просит меньшую сторонуА3 разделить на большую:297/420=0,707142…; до десятых0,7.'),
 (100*160/2**2,'А2=1/4м². Масса100 листов при160г/м²:100×160/4=4000г.')],
 '09': [
 ({'v0':4,'v1':2,'v2':1},'По видимым связям маршрутов: стартЛягушкино№4, промежуточнаяКуровка№1, поворотМарусино№3, конечноеВятское№2.'),
 (15+8,'Шаг сетки32SVGunits=1км; горизонтальный участок(547−67)/32=15км, вертикальный(323−67)/32=8км. Шоссе23км.'),
 (math.hypot(15,8),'Прямая соединяет концы перпендикулярных катетов15км и8км. sqrt(15²+8²)=17км.'),
 ((15+8)/25*60,'По шоссе23км при25км/ч:23/25×60=55,2мин.'),
 (min(3*26+2*360+3*16,3*28+2*350+3*15,3*35+2*330+3*22,3*25+2*400+3*17),'Наборы по видимой таблице стоят846,829,831,926 ₽. Минимум829 ₽ вВятском.')],
 '10': [
 ('4625','Рисунок и перечень просёлочных связей определяют: Ванютино№4 (прямой угол), Горюново№6, Егорка№2, Жилино№5. ОтАнтоновки№1 порядок на верхнем шоссе:Егорка№2,Доломино№3,Ванютино№4.'),
 (12-4,'По рисунку Егорка лежит междуАнтоновкой иДоломино; расстоянияА–Д12км иД–Е4км. А–Е=12−4=8км.'),
 (math.hypot(12,9),'Егорка–Ванютино12км иВанютино–Жилино9км образуют прямой угол. Е–Ж=sqrt(12²+9²)=15км.'),
 (25/30*60+6/50*60,'А–В=8+12=20км,В–Г=15км; А–Г=sqrt(20²+15²)=25км (просёлок). В–Б=9+12=21км,Г–Б=21−15=6км (шоссе). Время25/30×60+6/50×60=57,2мин.'),
 (6.8*(41-18)/17,'ЧерезВанютино всё шоссе20+21=41км. ЧерезДоломино–Горюново: шоссе12+6=18км, просёлокsqrt((20−12)²+15²)=17км. Равенство бензина6,8×41=6,8×18+x×17 даётx=9,2л/100км.')],
 '12': [
 ('10435','Из пунктирной линии и правой шкалы:3,25ГБ —месяц10,3,5 —4,0,75 —3,1,25 —5; строка10435.'),
 (350,'В декабре синяя линия200мин, пунктир2ГБ; оба внутри300мин/3ГБ. Счёт350 ₽ при отсутствии доплатыSMS; эта предпосылка должна быть явно дана.'),
 (4,'Оба лимита соблюдены вмесяцах2(225мин;0,5ГБ),3(150;0,75),6(300;2,75),12(200;2). Всего4.'),
 ((350-175)/175*100,'Прирост абонплаты(350−175)/175×100=100%.'),
 (440,'По видимым графикам месячные стандартные счета без доплатыSMS:530,350,350,440,650,350,530,575,425,440,500,350; сумма5490 ₽. Все месяцы≤400мин и≤4ГБ: новый440×12=5280 ₽, экономия210 ₽. Выбирается440 ₽.')]
}

def reviewed(record, oracle, index):
    ident=record['id'];p=plain(oracle['prompt']);q=oracle.get('question',index+1)
    if ident=='08' and not record['prefix']:
        # Exact source-only context is checked above. Frozen editions retain
        # their original independently reviewed questions and answers below.
        cases=[
          ('2143','По видимой таблице А0=1189×841 — №2, А2=594×420 — №1, А5=210×148 — №4, А6=148×105 — №3. Порядок А0,А2,А5,А6 даёт2143.'),
          (2**(3-1),'Два последовательных деления пополам: изА1 получается2²=4 листаА3.'),
          (10000/2**3,'Идеальная площадьА0=1м²=10000см². А3 имеет1/8 этой площади:1250см².'),
          (round(297/420,1),'Меньшая сторонаА3=297мм, большая420мм. 297/420=0,707142…; до десятых0,7.'),
          (300*120/2/1000,'А1=1/2м². Масса300 листов при120г/м²:300×120/2=18000г=18кг.')]
        value,calculation=cases[q-1]
        return value,calculation,'PASS',None
    if ident=='03':
        percent_cases={
          'Найдите 30% от числа 200.':(200*30/100,'30%=30/100; 200×30/100=60.'),
          'Товар стоил 800 руб и подорожал на 25%. Сколько он стал стоить?':(800*(1+25/100),'Новая цена составляет125% прежней:800×1,25=1000 ₽.'),
          'Найдите 75% от числа 400.':(400*75/100,'75%=3/4;400×3/4=300.'),
          'Всего потрачено 1 000 руб. канцелярия 150 руб спорт 250 руб продукты 600 руб Какой процент всех расходов приходится на «канцелярия»?':(150/1000*100,'Сумма категорий150+250+600=1000. Доля канцелярии150/1000=0,15=15%.'),
          'Цена изменилась с 120 руб до 180 руб. На сколько процентов она выросла?':((180-120)/120*100,'База сравнения — прежняя цена120 ₽. Прирост60 ₽;60/120×100=50%.'),
          'После снижения на 10% цена стала 720 руб. Какой была цена до изменения?':(720/(1-10/100),'720 ₽ составляет90% исходной цены:720/0,9=800 ₽.')}
        if p in percent_cases:
            value,calculation=percent_cases[p]
            return value,calculation,'PASS',None
    if ident in PRACTICAL:
        result,why=PRACTICAL[ident][q-1]
        if ident=='12' and q in (2,5) and not re.search(r'SMS.{0,90}(не превышал|не превыша|не было)|доплат.{0,30}SMS.{0,30}не было',record['initialVisibleText'],re.I):
            return result,why,'PENDING','Missing visible premise that monthly SMS usage remains within package.'
        return result,why,'PASS',None
    if ident=='54':
        result,details=graph_mapping(record)
        return result,'Независимое распознавание фактически отрисованных кривых: '+stable(details)+'. y=x — прямая через начало с положительным наклоном; y=x² — одна парабола с вершиной вначале; y=1/x — две отдельные ветви вI иIII четвертях.','PASS',None
    if ident=='55' and '15 коробок' in p and 'по 12 кг' in p:
        return 15*12,'Искомая масса M=m·n=12кг×15=180кг; цена90руб/кг не входит вформулу массы.','PASS',None
    if ident=='55' and not record['prefix'] and 'F = 1,8 · C + 32' in p and 'C = -90 °C' in p:
        # OGE12_SOURCE_AUDIT changed the public seeded example; the exact source
        # fixture is separate from the unchanged v1/v2 apple-box condition.
        return float(Fraction(9,5)*(-90)+32),'По видимому условию C=−90 °C. F=(9/5)×(−90)+32=−162+32=−130 °F. Знак минус сохраняется; это температура по другой шкале, не модуль температуры.','PASS',None
    if ident=='57' and '10 минут' in p and '3 минуты' in p and '5-й день' in p:
        return 10+(5-1)*3,'Арифметическая последовательность: первый день10мин, до5-го дня4 прибавления по3мин. a5=10+4×3=22мин.','PASS',None
    if ident=='58' and 'BP = 15, CP = 6, DP = 10' in p:
        return 15*10/6,'Для пересекающихся хорд AP·CP=BP·DP. AP=15×10/6=25.','PASS',None
    if ident=='59' and 'основанием AD равен 30°' in p and 'стороной CD — 80°' in p:
        return 180-(180-30-80),'В△ACD углыCAD=30°,ACD=80°, значитCDA=70°. В равнобедренной трапеции уголA=углуD=70°, аB дополнительный кA:180−70=110°.','PASS',None
    if ident=='60' and 'трапеция' in p and 'средней линии' in p:
        points=[tuple(map(float,s.split(',')))for s in elems(record,'polygon')[0].attrib['points'].split()]
        assert points==[(49,139),(79,49),(139,49),(169,139)],points
        return ((139-79)/30+(169-49)/30)/2,'Шаг видимой сетки30SVGunits=1. Основания по вершинам(79,49)–(139,49) и(49,139)–(169,139):2 и4 клетки. Средняя линия(2+4)/2=3.','PASS',None
    if ident=='63' and 'x² - 6x + 5 x ≤ 5 3 2 x + 3 x > 5' in p:
        result=[('point',-4.0),('interval',0.0,10.5,False,True)]
        why='Парабола y=(x−3)²−4 наx≤5: ниже−4 пересечений0, при−4 одно, на(−4;0] два, приm>0 одно (правый корень выходит за5). Линейная ветвьy=3x/2+3 наx>5 даёт одно пересечение только приm>21/2; при21/2 точкаx=5 исключена. Итого ровно одно: m=−4 или0<m≤21/2. Проверены все открытые диапазоны и критические границы−4,0,21/2.'
        return result,why,'PASS',None
    if ident == '65' and reviewed_parallelogram(record, {'prompt':oracle['prompt'], 'expected':oracle['expected']}):
        assert index == 3 and oracle.get('assessmentQuestion') == 3
        why = ('Независимое доказательство. Пусть BC = AD = a. Опустим из E перпендикуляры '
               'к прямым BC и AD. Поскольку E внутри параллелограмма, основания перпендикуляров '
               'лежат по разные стороны от E. Сумма расстояний h₁ + h₂ равна высоте h. '
               'Поэтому S(BEC) + S(AED) = a(h₁ + h₂)/2 = ah/2 = S(ABCD)/2.')
        return 'proof-chain-valid',why,'PASS',None
    if ident=='65' and 'На средней линии трапеции ABCD' in p:
        why='Пусть основанияb=BC,a=AD, высотаh. Средняя линия лежит на расстоянииh/2 от каждого основания: это следует, например, из линейности координаты высоты вдоль боковых сторон и определения их середин. Поэтому для любойE на ней S(BEC)=b·h/4 иS(AED)=a·h/4. Сумма(a+b)h/4 равна половине S(ABCD)=(a+b)h/2. Все четыре предъявленных шага последовательно устанавливают именно эти факты; обе лишние карточки ошибочно заменяютh/2 наh.'
        assert len(oracle['expected'])==4
        return 'proof-chain-valid',why,'PASS',None
    if ident=='65' and 'Внутренняя общая касательная касается их в точках M и N' in p:
        why='Независимое доказательство. Радиусы PM и QN перпендикулярны общей касательной MN. Она пересекает отрезок PQ в T; прямоугольные треугольники PMT и QNT имеют равные вертикальные углы при T, поэтому подобны по двум углам. Соответствие P↔Q,M↔N,T↔T даёт PM/QN=PT/TQ=a/b. Удвоение обоих радиусов не меняет отношения. Все четыре предъявленных шага проверены в этом порядке. Здесь подтверждена основная цепочка; исправление отдельно найденного объяснения ловушки t15 проверяется своим UI regression.'
        assert len(oracle['expected'])==4
        return 'proof-chain-valid',why,'PASS',None
    if ident=='65' and 'Биссектрисы углов C и D параллелограмма ABCD' in p:
        why='Независимое доказательство. Биссектриса DL даёт ∠ADL=∠LDC. Из AB∥DC и L∈AB получаем ∠LDC=∠DLA как накрест лежащие. Поэтому в△ADL равны углы при D и L, откуда AL=AD. Для второй стороны биссектриса CL даёт ∠BCL=∠LCD, а параллельность даёт ∠LCD=∠CLB; следовательно BL=BC. Поскольку AD=BC, получаем AL=BL и L середина AB. Все пять основных шагов логически верны. Здесь подтверждена основная цепочка; исправление отдельно найденной пары накрест лежащих углов в объяснении ловушки t3 проверяется своим UI regression.'
        assert len(oracle['expected'])==5
        return 'proof-chain-valid',why,'PASS',None
    if ident=='65' and 'Окружности с центрами I и J пересекаются в точках A и B' in p:
        why='Независимое доказательство. IA=IB и JA=JB как радиусы соответствующих окружностей. Геометрическое место точек, равноудалённых от A и B, — серединный перпендикуляр к AB; значит I и J лежат на нём. Для двух различных пересекающихся окружностей центры различны: при одинаковом центре разные радиусы не пересекаются, а одинаковые дают совпавшие окружности, а не две точки пересечения. Поэтому единственная прямая IJ совпадает с серединным перпендикуляром и IJ⊥AB. Условие о стороне от AB не мешает доказательству. Все четыре основные карточки верны.'
        assert len(oracle['expected'])==4
        return 'proof-chain-valid',why,'PASS',None
    if ident=='65' and 'ABCDEF — правильный шестиугольник с центром O' in p:
        why='Независимое доказательство. В правильном шестиугольнике соседние радиусы описанной окружности образуют центральный угол60°. Вершины A и D разделены тремя сторонами, поэтому ∠AOD=180° и AD — диаметр. Вершина B лежит на этой же окружности. По теореме о вписанном угле ∠ABD опирается на полуокружность AD и равен180°/2=90°. Поэтому△ABD прямоугольный. Все четыре основные карточки верны; обе ловушки правильно различают угол ABC=120°, длину диагонали и необходимый признак диаметра.'
        assert len(oracle['expected'])==4
        return 'proof-chain-valid',why,'PASS',None
    if ident=='66' and 'биссектриса BE и медиана AD перпендикулярны' in p:
        m=float(re.search(r'длину, равную (\d+)',p)[1])
        why='Независимое координатное доказательство. Пусть B=(0,0), BE лежит наосиx, A=(u·cosθ,u·sinθ),C=(v·cosθ,−v·sinθ),u=AB,v=BC. Из AD⊥BE иD=C/2 получаемu=v/2. Затем AD=2u·sinθ=m. Теорема биссектрисы даётAE:EC=u:v=1:2, поэтомуE=(2A+C)/3 иBE=4u·cosθ/3=m. Отсюдаu²=(m/2)²+(3m/4)²=13m²/16; AB=m√13/4,BC=m√13/2. Разность координатC−A=(3m/4,−3m/2), значитAC=3m√5/4. Дляm='+str(m)+'.'
        return [m*math.sqrt(13)/4,m*math.sqrt(13)/2,3*m*math.sqrt(5)/4],why,'PASS',None
    if ident=='67':
        if not oracle.get('promptHtml'):
            if p=='1 5 - 41 50':
                value=Fraction(1,5)-Fraction(41,50)
                return str(value.numerator)+'/'+str(value.denominator),'Первая задача отдельно просмотрена на сохранённом initial screenshot: 1/5 − 41/50 = 10/50 − 41/50 = −31/50. Для следующих задач используются полные отрисованные HTML-выражения.','PASS',None
            return None,'Nested fractions cannot be reconstructed unambiguously from flattened text.','PENDING','Missing recorded rendered expression HTML.'
        value,expression=rendered_fraction(oracle['promptHtml'])
        result=str(value.numerator)+'/'+str(value.denominator)
        return result,'Независимый разбор фактически отрисованного HTML выражения, без TASKS.n/d или native checker: '+expression+' = '+result+'. Все операции выполнены над точными рациональными числами с учётом вложенных дробей, скобок и приоритета действий.','PASS',None
    if ident=='68':
        ts={n.text:float(n.attrib['x'])for n in elems(record,'text')if n.text in ['0','1','a']}
        a=(ts['a']-ts['0'])/(ts['1']-ts['0']);assert abs(a+4.5)<1e-8
        return 3,'Координата точки из видимых позиций меток: (154,3294118−455,0352941)/(521,8588235−455,0352941)=−4,5. Тогдаa+4=−0,5>0 ложно;a+5=0,5<0 ложно;2−a=6,5>0 истинно;3−a=7,5<0 ложно. Ответ3.','PASS',None
    if ident=='71' and p=='В любом ромбе диагонали равны.':
        return False,'Контрпример: вершины(2,0),(0,1),(−2,0),(0,−1) образуют ромб со сторонами√5, но диагонали4 и2 не равны.','PASS',None
    if ident=='71' and p=='Если при пересечении двух прямых секущей накрест лежащие углы равны, то прямые параллельны.':
        return True,'Это обратный признак параллельности по накрест лежащим углам. Проведённая через точку второй прямой параллель первой образует тот же накрест лежащий угол; единственность луча с данным углом даёт совпадение со второй прямой.','PASS',None
    return None,'Новый точный вопрос ещё не прошёл независимое математическое рассмотрение.','PENDING','Unreviewed exact prompt.'

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=pathlib.Path,default=ROOT)
    parser.add_argument('--reports-root',default='artifacts/book-audit-exam')
    parser.add_argument('--fixture',default='tools/fixtures/oge-book-exam-math.json')
    parser.add_argument('--output',default='artifacts/book-audit-exam/independent-math-review.json')
    parser.add_argument('--summary-output',default='artifacts/book-audit-exam/independent-math-summary.json')
    parser.add_argument('--variants',nargs='+',choices=list(VARIANT_PREFIXES),default=['source','frozen'])
    parser.add_argument('--widths',nargs='+',type=int,default=[320,390,1280])
    parser.add_argument('--allow-pending',action='store_true',help='Exploratory local use only; CI must omit this flag.')
    args=parser.parse_args();root=args.root.resolve()
    if len(args.variants)!=len(set(args.variants)):raise ValueError('Duplicate report variant')
    def path(name):
        result=(root/name).resolve()
        result.relative_to(root)  # Reports and recorded paths must be portable within the repo.
        return result
    fixture_path=path(args.fixture);fixture_bytes=fixture_path.read_bytes()
    fixtures=json.loads(fixture_bytes)['fixtures']
    fraction_evaluator_selftest()
    wayfinding_context_selftest(fixtures)
    collection_context_selftest()
    percent_entry_selftest(fixtures)
    return_controls_selftest()
    records=[];inputs=[];coverage=[];unreviewed=[]
    for variant in args.variants:
        aggregate=path(args.reports_root)/variant/'results.json'
        data=json.loads(aggregate.read_text())
        if data.get('schemaVersion')!=2:raise ValueError('Expected exam report schemaVersion 2')
        if data.get('prefix')!=VARIANT_PREFIXES[variant]:raise ValueError('Report variant/prefix mismatch')
        inputs.append({'reportFile':str(aggregate.relative_to(root)),'reportSha256':digest(aggregate.read_bytes()),
                       'testScriptSha256':data['testScriptSha256'],'generatedAt':data.get('generatedAt')})
        found=set()
        for r in data['reports']:
            if r.get('prefix')!=VARIANT_PREFIXES[variant]:raise ValueError('Individual report variant/prefix mismatch')
            if r['width'] not in args.widths:continue
            for i,o in enumerate(r.get('oracles',[])):
                if r['id'] not in IDS and 'source-derived' in o.get('method',''):
                    unreviewed.append({'id':r['id'],'width':r['width'],'prefix':r['prefix'],'oracle':i,'prompt':o['prompt']})
            if r['id'] not in IDS:continue
            if (r['id'],r['width']) in found:raise ValueError('Duplicate report ID/width')
            found.add((r['id'],r['width']))
            source=aggregate.parent/(r['id']+'-'+str(r['width'])+'.json')
            raw=source.read_bytes()
            if json.loads(raw)!=r:raise ValueError('Aggregate/individual evidence mismatch')
            evidence={'reportFile':str(source.relative_to(root)),'reportSha256':digest(raw),
                      'approvedFixtureSha256':digest(fixture_bytes),'testScriptSha256':r['testScriptSha256'],
                      'randomSeed':r.get('randomSeed'),'visibleGeometrySha256':geom(r.get('visibleSvgLabels',[])),
                      'visibleTextSha256':digest(r['initialVisibleText'])}
            for i,o in enumerate(r['oracles']):
                try:
                    if exact_reviewed_context(r,o,fixtures):
                        result,calc,verdict,reason=reviewed(r,o,i)
                    else:
                        result,calc,verdict,reason=None,'Exact prompt, visible condition or rendered geometry differs from independently reviewed fixture.','PENDING','New condition requires independent review; no answer-key fallback.'
                    if verdict=='PASS':
                        match=(graph_atoms(o['expected'])==sorted(result)) if r['id']=='63' else True if result=='proof-chain-valid' else equal(o['expected'],result)
                        if not match:verdict='FAIL';reason='Independent result differs from submitted/checker answer.'
                except (ValueError,AssertionError,ZeroDivisionError,ET.ParseError) as exc:
                    result,calc,verdict,reason=None,'Independent evaluation could not establish this exact case.','PENDING',str(exc)
                item={'id':r['id'],'width':r['width'],'prefix':r['prefix'],'prompt':o['prompt'],'expected':o['expected'],
                      'method':'independent calculation',
                      'calculation':calc,'independentResult':result,'verdict':verdict,'reason':reason,'evidence':evidence}
                if o.get('promptHtml'):item['renderedExpressionSha256']=digest(o['promptHtml'])
                records.append(item)
        missing=sorted({(ident,width) for ident in IDS for width in args.widths}-found)
        coverage.append({'variant':variant,'reportsReviewed':len(found),'missingReports':[{'id':ident,'width':width}for ident,width in missing]})
    totals={v:sum(x['verdict']==v for x in records)for v in ['PASS','PENDING','FAIL']}
    summary={'schemaVersion':1,'generatedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
      'scope':'Only the exact recorded prompt/expected/width/prefix/report combinations listed here. Does not approve all modes, generators, future questions, or automatically assess student written proofs.',
      'methodDefinition':'Independent mathematical calculation or proof from visible conditions, tables and rendered SVG/HTML. Production generator/checker answers are read only after calculation for comparison, never as mathematical inputs.',
      'reviewScriptFile':str(pathlib.Path(__file__).resolve().relative_to(root)),
      'reviewScriptSha256':digest(pathlib.Path(__file__).read_bytes()),'fixtureFile':str(fixture_path.relative_to(root)),
      'fixtureSha256':digest(fixture_bytes),'inputs':inputs,'coverage':coverage,'reviewedIds':sorted(IDS),
      'widths':args.widths,'totals':totals,'records':records,'unreviewedSourceDerivedOracles':unreviewed,
      'fractionEvaluatorSelfTest':'PASS: exact decimals, nested/mixed fractions, signs, precedence, integer powers and fail-closed malformed expressions.'}
    output=path(args.output);output.parent.mkdir(parents=True,exist_ok=True)
    # One complete record per line keeps the detailed evidence below 1 MB while
    # preserving every prompt, answer, calculation and exact report binding.
    header=json.dumps({k:v for k,v in summary.items() if k!='records'},ensure_ascii=False,indent=2)
    detail=header[:-2]+',\n  "records": [\n'+',\n'.join('    '+json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in records)+'\n  ]\n}\n'
    output.write_text(detail)
    thin={k:v for k,v in summary.items() if k not in ['records','unreviewedSourceDerivedOracles']}
    thin.update({'detailedReviewFile':str(output.relative_to(root)),'detailedReviewSha256':digest(output.read_bytes()),
      'pending':[{'id':x['id'],'width':x['width'],'prefix':x['prefix'],'reason':x['reason']}for x in records if x['verdict']!='PASS'],
      'unreviewedSourceDerivedOracles':unreviewed,
      'reproduce':'python tools/oge-book-exam-math.py --variants '+' '.join(args.variants)+' (after the selected browser suites have produced individual and aggregate reports)'})
    thin_output=path(args.summary_output);thin_output.parent.mkdir(parents=True,exist_ok=True)
    thin_output.write_text(json.dumps(thin,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'totals':totals,'missingReports':sum(len(c['missingReports'])for c in coverage),
                      'unreviewedSourceDerivedOracles':len(unreviewed),'detailedReview':str(output.relative_to(root))}))
    # Keep failed/pending cases visible in CI logs as well as the full artifact.
    # The fail-closed verdict and required report coverage remain unchanged.
    for record in records:
        if record['verdict'] != 'PASS':
            print(json.dumps({'independentMathCase':record},ensure_ascii=False))
    if not args.allow_pending and (totals['PENDING'] or totals['FAIL'] or unreviewed or any(c['missingReports']for c in coverage)):
        return 1
    return 0

if __name__=='__main__':sys.exit(main())
