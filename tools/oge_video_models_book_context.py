"""Verify one source-bound, closed optional summary without changing math pins."""
import hashlib
import json
import pathlib
import re

from oge_seo_preservation import restore_seo_description
from oge_litres_edits import LITRES, restore_litres_edits

ROOT = pathlib.Path(__file__).resolve().parent.parent
PINS = json.loads((ROOT / 'tools/fixtures/oge-video-models-native-bytes.json').read_text())
UPDATES = json.loads((ROOT / 'tools/fixtures/oge-worked-steps-native-bytes.json').read_text())
HEIGHT_LESSON = json.loads((ROOT / 'tools/fixtures/oge22-height-lesson.json').read_text())
GRAPH_INTERSECTIONS = json.loads((ROOT / 'tools/fixtures/oge22-intersections-display.json').read_text())
QUADRILATERAL_ANGLES = json.loads((ROOT / 'tools/fixtures/oge17-right-angles-display.json').read_text())
PROOF_ANGLES = json.loads((ROOT / 'tools/fixtures/oge24-proof-angles-display.json').read_text())
INDEPENDENT = json.loads((ROOT / 'tools/fixtures/oge-independent-lessons.json').read_text())
EXAM_RECOVERY = json.loads((ROOT / 'tools/fixtures/oge25-exam-recovery.json').read_text())
SCHOOL_PAGES = json.loads((ROOT / 'scripts/oge-book-edition/online-school.json').read_bytes())['pages']
LABEL = 'Разобраться на модели'
SUMMARY_HTML = '<summary data-ovm-open="">' + LABEL + '</summary>'
ASSETS = ['/trainers/oge-video-models.css', '/trainers/oge-video-graphs.js',
          '/trainers/oge-video-geometry.js', '/trainers/oge-video-models.js']
DOWNLOAD_HEAD = (b'<link rel="stylesheet" href="/assets/download-panel.css">\n'
                 b'<link rel="stylesheet" href="/assets/download-adaptation.css">\n'
                 b'<script defer src="/assets/download-adaptation.js"></script>\n')
DOWNLOAD_PAGES = {row['sourceHtml'][1:]: row['slug'] for row in
                  json.loads((ROOT / 'downloads/trainers-manifest.json').read_text())['trainers']
                  if row.get('adaptation')}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def restore_book_school(file, raw):
    """Check the complete live page, each byte range and the preceding page."""
    raw = restore_seo_description(file, raw)
    page = SCHOOL_PAGES.get(file)
    if not page or sha(raw) != page['after'] or not page['changes']:
        return raw
    result, limit = raw, len(raw)
    for change in page['changes']:
        start, length = change['offset'], change['length']
        if type(start) is not int or type(length) is not int:
            return raw
        end = start + length
        if not 0 <= start <= end <= limit or sha(result[start:end]) != change['sha256']:
            return raw
        result = result[:start] + change['original'].encode() + result[end:]
        limit = start
    return result if sha(result) == page['before'] else raw


def restore_independent_lesson(file, raw):
    """Reverse a complete reviewed page, checking both page and script hashes."""
    rule = INDEPENDENT.get(file) or EXAM_RECOVERY.get(file)
    if not rule or sha(raw) != rule['afterSha256']:
        return raw

    def reverse(data, changes):
        for fragment in changes:
            after = fragment['after'].encode()
            if not after or data.count(after) != 1:
                return None
            data = data.replace(after, fragment['before'].encode(), 1)
        return data

    scripts = re.findall(rb'<script>([\s\S]*?)</script>', raw)
    if len(scripts) != len(rule['scripts']):
        return raw
    result = raw
    for script, pin in zip(scripts, rule['scripts']):
        if sha(script) != pin['afterSha256']:
            return raw
        original = reverse(script, pin['fragments'])
        if original is None or sha(original) != pin['beforeSha256']:
            return raw
        result = result.replace(b'<script>' + script + b'</script>',
                                b'<script>' + original + b'</script>', 1)
    result = reverse(result, rule['html'])
    return result if result is not None and sha(result) == rule['beforeSha256'] else raw


def restore_graph_intersections(file, raw):
    """Invert all three exact display fragments; original engine pins stay sealed."""
    return restore_display_fragments(file, raw, GRAPH_INTERSECTIONS)


def restore_quadrilateral_angles(file, raw):
    return restore_display_fragments(file, raw, QUADRILATERAL_ANGLES)


def restore_display_fragments(file, raw, rule):
    if file != rule['file']:
        return raw
    fragments = rule['fragments']
    if not all(raw.count(fragment['after'].encode()) == 1 for fragment in fragments):
        return raw
    for fragment in fragments:
        raw = raw.replace(fragment['after'].encode(), fragment['before'].encode(), 1)
    return raw


def without_download_controls(file, raw):
    # Only the historical comparison uses the inverse. The receipt and
    # resource checks in both callers keep the actual bytes that were served.
    raw = restore_seo_description(file, raw)
    if file == 'trainers/oge-task16-circle.html':
        raw = restore_book_school(file, raw)
    raw = restore_independent_lesson(file, restore_litres_edits(file, raw))
    slug = DOWNLOAD_PAGES.get(file)
    if not slug or b'data-trainer-download' not in raw:
        return raw
    marker = slug.encode()
    start = b'<!-- download-panel:start:' + marker + b' -->\n'
    end = b'<!-- download-panel:end:' + marker + b' -->\n'
    panels = re.findall(re.escape(start) + rb'[\s\S]*?' + re.escape(end), raw)
    if (len(panels) != 1 or raw.count(DOWNLOAD_HEAD) != 1 or
            DOWNLOAD_HEAD + b'</head>' not in raw or panels[0] + b'</body>' not in raw):
        raise ValueError('Unexpected download controls')
    return raw.replace(DOWNLOAD_HEAD, b'', 1).replace(panels[0], b'', 1)


def verified_navigation(record):
    """Accept exactly the stock bar or the visible, source-bound desktop masthead."""
    nav = record.get('publicWayfinding') or {}
    if record.get('prefix'):
        return False
    if nav.get('kind') == 'oge-return-v1':
        label = '← Все темы ОГЭ Главная'
    elif nav.get('kind') == 'oge-shell-v1' and record.get('width') == 1280:
        for file, expected in (
            ('assets/shell.js', '14096b6024298a681a26f7427a75cabcf7c2509ffeeefd476006f17d5dbe67f0'),
            ('assets/trainer-frame.js', '3d502eb227a8fa727253407005123a9292ff7f9b71fbf9a361918c45f4443594'),
        ):
            resource = record.get('resources', {}).get('/' + file, {})
            if resource.get('status') != 200 or resource.get('sha256') != expected or sha((ROOT / file).read_bytes()) != expected:
                return False
        # Only the dialog capability check and explicit allowlist changed.
        # Reconstruct the reviewed desktop header and retain its original pin.
        shell = (ROOT / 'assets/shell.js').read_bytes()
        original = b'  const paths=["/trainers/oge-task6-fractions.html","/trainers/oge-task15-triangles.html","/trainers/oge-task24-proofs.html"'
        guard = b'!window.HTMLDialogElement?.prototype?.showModal || '
        if shell.count(original) != 1 or shell.count(guard) != 1:
            return False
        start = shell.index(original) + len(original)
        end = shell.index(b'];', start)
        prior = (shell[:start] + shell[end:]).replace(guard, b'', 1)
        if sha(prior) != '0f6edc5314507cab5edcfb6b034383f6a179ba7b3652bab23dbff2471f4afefa':
            return False
        title = re.sub(r'\s*[|·—]\s*MathExam(\.space)?\s*$', '', record.get('title', ''), flags=re.I)
        title = re.sub(r'^MathExam\s*[|·—]\s*', '', title, flags=re.I).strip()
        if not title:
            return False
        label = 'Главная ОГЭ ' + ' '.join(title.replace('−', '-').split()) + ' Разделы'
    else:
        return False
    return (nav.get('visibleText') == label and
            record.get('unfilteredInitialVisibleText') == label + ' ' + record.get('initialVisibleText', ''))


def verified_context(record):
    """Return original text/geometry, or None for any excess allowance."""
    context = record.get('videoModelContext')
    if context is None:
        return record['initialVisibleText'], record.get('visibleSvgLabels', [])
    try:
        expected_keys = {'kind', 'route', 'bookId', 'task', 'sourceBase', 'sourceSha256',
                         'nativeSha256', 'closed', 'summaryHtml', 'label', 'offsetCodePoints',
                         'beforeText', 'afterText', 'assets', 'closedSvg'}
        if set(context) != expected_keys or record['prefix'] != '': return None
        if not verified_navigation(record): return None
        route = context['route']
        if not isinstance(route, str) or not route.startswith('/'): return None
        file = route[1:]
        pin = PINS['pages'].get(file)
        if not pin or not pin['bookId']: return None
        pin = dict(pin, sourceCommit=PINS['baseCommit']) | UPDATES['pages'].get(file, {})
        if record['route'] != route or record['finalPath'] != route: return None
        if record['id'] != pin['bookId'] or context['bookId'] != pin['bookId']: return None
        if context['task'] != pin['task'] or context['sourceBase'] != pin['sourceCommit']: return None
        if context['kind'] != 'oge-video-models-closed-v1' or context['closed'] is not True: return None
        if context['label'] != LABEL or context['summaryHtml'] != SUMMARY_HTML: return None
        raw = (ROOT / file).read_bytes()
        teaching = without_download_controls(file, restore_book_school(file, raw))
        block = ('<!-- OGE video-model investigations: standalone practice -->\n'
                 '<link rel="stylesheet" href="oge-video-models.css">\n'
                 '<script defer src="oge-video-graphs.js"></script>\n'
                 '<script defer src="oge-video-geometry.js"></script>\n'
                 f'<script defer src="oge-video-models.js" data-oge-video-task="{pin["task"]}"></script>\n').encode()
        if teaching.count(block) != 1 or block + b'</head>' not in teaching: return None
        native = teaching.replace(block, b'', 1)
        graph_scale = PINS['graphScale']
        if file == graph_scale['file'] and native.count(graph_scale['after'].encode()) == 1:
            native = native.replace(graph_scale['after'].encode(), graph_scale['before'].encode(), 1)
            native = restore_graph_intersections(file, native)
            native = restore_display_fragments(file, native, HEIGHT_LESSON)
        native = restore_quadrilateral_angles(file, native)
        native = restore_display_fragments(file, native, PROOF_ANGLES)
        if sha(native) != pin['sha256'] or context['nativeSha256'] != pin['sha256']: return None
        if sha(raw) != context['sourceSha256']: return None
        if record['resources'][route]['sha256'] != context['sourceSha256']: return None
        if set(context['assets']) != set(ASSETS): return None
        for asset in ASSETS:
            expected = sha((ROOT / asset[1:]).read_bytes())
            if context['assets'][asset] != expected or record['resources'][asset]['sha256'] != expected: return None
            if record['resources'][asset]['status'] != 200: return None
        text = record['initialVisibleText']
        before, after, offset = context['beforeText'], context['afterText'], context['offsetCodePoints']
        if not isinstance(before, str) or not isinstance(after, str) or type(offset) is not int: return None
        if offset != len(before) or before + LABEL + after != text or text.count(LABEL) != 1: return None
        if (before and not before.endswith(' ')) or (after and not after.startswith(' ')): return None
        preview = PINS['closedPreview']
        raw_svgs, hidden = record.get('visibleSvgLabels', []), context['closedSvg']
        if not isinstance(raw_svgs, list) or not isinstance(hidden, list): return None
        if len(hidden) != (1 if pin['task'] in preview['tasks'] else 0): return None
        excluded = set()
        for item in hidden:
            index = item['index']
            if type(index) is not int or index < 0 or index >= len(raw_svgs): return None
            expected = dict(index=index, selector=preview['selector'], lesson=preview['lesson'],
                            stage=preview['stage'], closed=True, hidden=True, svgSha256=preview['svgSha256'])
            if item != expected or sha(raw_svgs[index]['svg'].encode()) != preview['svgSha256']: return None
            excluded.add(index)
        native_svgs = [svg for index, svg in enumerate(raw_svgs) if index not in excluded]
        # Remove only the adjoining separator introduced by this one element;
        # every other native character, including whitespace, remains sealed.
        if before and after: text = before[:-1] + after
        elif before: text = before[:-1]
        elif after: text = after[1:]
        else: text = ''
        return text, native_svgs
    except (KeyError, IndexError, TypeError, ValueError, OSError):
        return None


def without_closed_video_summary(record):
    result = verified_context(record)
    return result[0] if result is not None else None


def without_closed_video_geometry(record):
    result = verified_context(record)
    return result[1] if result is not None else None
