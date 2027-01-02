"""The UI receipt cannot excuse altered mathematics, geometry or resource bytes."""
import copy
import hashlib
import importlib.util
import json
import subprocess
import unittest
from unittest.mock import patch
from oge_worked_steps_book_context import ROOT, PINS, OLD_HELP, NEW_HELP, PAN, CIRCLE_OVERVIEW, matches_worked_steps_ui
from oge_video_models_book_context import without_download_controls, restore_quadrilateral_angles, QUADRILATERAL_ANGLES

spec = importlib.util.spec_from_file_location('book_math', ROOT / 'tools/oge-book-exam-math.py')
math = importlib.util.module_from_spec(spec)
spec.loader.exec_module(math)
FIXTURES = json.loads((ROOT / 'tools/fixtures/oge-book-exam-math.json').read_text())['fixtures']


def case(ident, width):
    pin = PINS['pages'][ident]
    fixture = FIXTURES[ident].get('sourceVariant', FIXTURES[ident])
    original = fixture['visibleText']
    text = original.replace('Хочешь подсказку?', 'Разобрать по шагам')
    if ident == '58':
        text = text.replace(PAN, CIRCLE_OVERVIEW if width == 1280 else CIRCLE_OVERVIEW + PAN, 1)
    elif ident in ('59', '60') and width == 1280:
        text = text.replace(PAN, '', 1)
    hashes = {route: hashlib.sha256((ROOT / route[1:]).read_bytes()).hexdigest()
              for route in [pin['route'], *PINS['assets']]}
    record = dict(id=ident, width=width, prefix='', route=pin['route'], finalPath=pin['route'],
                  resources={p: dict(status=200, sha256=h) for p, h in hashes.items()},
                  initialVisibleText=text, visibleSvgLabels=[])
    return record, text, original, fixture


class WorkedStepContext(unittest.TestCase):
    def test_pins_bind_only_the_three_committed_pages_and_two_figure_assets(self):
        self.assertEqual(set(PINS['pages']), {'58', '59', '60'})
        self.assertEqual(set(PINS['assets']), {'/trainers/oge-course-geometry.css', '/trainers/oge-course-geometry.js'})
        pins = {**{v['route']: v['sha256'] for v in PINS['pages'].values()}, **PINS['assets']}
        update = PINS['geometryModelUpdate']
        self.assertEqual(update['route'], '/trainers/oge-course-geometry.js')
        revision = update['sourceCommit']
        paths = [route[1:] for route in pins]
        changed = subprocess.check_output(['git', 'diff', '--name-only', revision + '^', revision, '--', *paths], cwd=ROOT)
        self.assertEqual(changed.decode().splitlines(), [update['route'][1:]])
        for route, expected in pins.items():
            committed = subprocess.check_output(['git', 'show', PINS['sourceCommit'] + ':' + route[1:]], cwd=ROOT)
            self.assertEqual(hashlib.sha256(committed).hexdigest(), expected)
            if route == update['route']:
                before = subprocess.check_output(['git', 'show', revision + '^:' + route[1:]], cwd=ROOT)
                self.assertEqual(before, committed)
                self.assertEqual(expected, update['previousSha256'])
                committed = subprocess.check_output(['git', 'show', revision + ':' + route[1:]], cwd=ROOT)
                self.assertNotEqual(committed, before)
                self.assertEqual(hashlib.sha256(committed).hexdigest(), update['sha256'])
            raw = (ROOT / route[1:]).read_bytes()
            restored = without_download_controls(route[1:], raw)
            self.assertEqual(restore_quadrilateral_angles(route[1:], restored), committed)
            if route[1:] == QUADRILATERAL_ANGLES['file']:
                for frag in QUADRILATERAL_ANGLES['fragments']:
                    changed = restored.replace(frag['after'].encode(), frag['before'].encode(), 1)
                    self.assertNotEqual(changed, restored)
                    self.assertEqual(restore_quadrilateral_angles(route[1:], changed), changed)
                    self.assertNotEqual(changed, committed)

    def test_model_pin_rejects_stale_and_locally_modified_assets_even_if_served_verbatim(self):
        record, text, original, _ = case('58', 320)
        update = PINS['geometryModelUpdate']
        route = update['route']
        self.assertTrue(matches_worked_steps_ui(record, text, [original]))
        old = subprocess.check_output(['git', 'show', PINS['sourceCommit'] + ':' + route[1:]], cwd=ROOT)
        stale = copy.deepcopy(record)
        stale['resources'][route]['sha256'] = hashlib.sha256(old).hexdigest()
        self.assertFalse(matches_worked_steps_ui(stale, text, [original]))
        for asset in PINS['assets']:
            file = ROOT / asset[1:]
            read = type(file).read_bytes
            for changed in [file.read_bytes() + b'\n', old]:
                altered = copy.deepcopy(record)
                altered['resources'][asset]['sha256'] = hashlib.sha256(changed).hexdigest()
                with patch.object(type(file), 'read_bytes', lambda p: changed if p == file else read(p)):
                    self.assertFalse(matches_worked_steps_ui(altered, text, [original]))
        for key, altered in [('previousSha256', '0' * 64), ('route', '/trainers/oge-course-geometry.css')]:
            with patch.dict(update, {key: altered}):
                self.assertFalse(matches_worked_steps_ui(record, text, [original]))

    def test_receipt_requires_served_bytes_and_original_exercise(self):
        record, text, original, _ = case('59', 320)
        route = record['route']
        file = ROOT / route[1:]
        raw = file.read_bytes()
        stale = copy.deepcopy(record)
        stale['resources'][route]['sha256'] = PINS['pages']['59']['sha256']
        self.assertNotEqual(stale['resources'][route]['sha256'], record['resources'][route]['sha256'])
        self.assertFalse(matches_worked_steps_ui(stale, text, [original]))
        for changed in (raw.replace(b'<title>', b'<title>Extra ', 1),
                        raw.replace(b'<section class="download-panel"', b'<section class="download-panel" extra', 1)
                           .replace(b'data-trainer-download=', b'data-trainer-export=', 1)):
            self.assertNotEqual(changed, raw)
            wrong = copy.deepcopy(record)
            wrong['resources'][route]['sha256'] = hashlib.sha256(changed).hexdigest()
            read = type(file).read_bytes
            with patch.object(type(file), 'read_bytes', lambda p: changed if p == file else read(p)):
                self.assertFalse(matches_worked_steps_ui(wrong, text, [original]))

    def test_nine_exact_ui_deltas_and_no_other_text_changes(self):
        for ident in ('58', '59', '60'):
            for width in (320, 390, 1280):
                with self.subTest(ident=ident, width=width):
                    r, text, original, _ = case(ident, width)
                    self.assertTrue(matches_worked_steps_ui(r, text, [original]))
                    for changed in (text + ' ', text + NEW_HELP, text.replace(NEW_HELP, 'Другой текст'),
                                    text.replace('Найдите', 'Не найдите'), text.replace('Ответ', 'Другой ответ')):
                        if changed != text:
                            self.assertFalse(matches_worked_steps_ui(r, changed, [original]))
                    if PAN in text:
                        self.assertFalse(matches_worked_steps_ui(r, text.replace(PAN, ''), [original]))
                    else:
                        self.assertFalse(matches_worked_steps_ui(r, PAN + text, [original]))

    def test_changed_route_width_resources_and_fixed_editions_are_rejected(self):
        r, text, original, _ = case('59', 1280)
        for field, value in [('id', '58'), ('width', 1000), ('route', '/other'), ('finalPath', '/other'), ('prefix', '/book/oge/2026-10-31/v1')]:
            self.assertFalse(matches_worked_steps_ui(dict(r, **{field: value}), text, [original]), field)
        for route in r['resources']:
            for key, value in [('status', 404), ('sha256', '0' * 64)]:
                changed = copy.deepcopy(r); changed['resources'][route][key] = value
                self.assertFalse(matches_worked_steps_ui(changed, text, [original]))
            changed = copy.deepcopy(r); del changed['resources'][route]
            self.assertFalse(matches_worked_steps_ui(changed, text, [original]))

    def test_math_context_still_requires_exact_prompt_answer_and_geometry(self):
        r, text, original, fixture = case('58', 320)
        oracle = fixture['oracles'][0]
        # Isolate the new text allowance; geometry/oracle comparisons must remain mandatory.
        with patch.object(math, 'verified_context', return_value=(text, [])), patch.object(math, 'geom', return_value=fixture['geometrySha256']):
            self.assertTrue(math.exact_reviewed_context(r, oracle, FIXTURES))
            self.assertFalse(math.exact_reviewed_context(r, dict(oracle, expected=[26]), FIXTURES))
            self.assertFalse(math.exact_reviewed_context(r, dict(oracle, prompt=oracle['prompt'] + ' changed'), FIXTURES))
        with patch.object(math, 'verified_context', return_value=(text, [])), patch.object(math, 'geom', return_value='0' * 64):
            self.assertFalse(math.exact_reviewed_context(r, oracle, FIXTURES))

    def test_proof_figure_captions_keep_reviewed_condition_and_steps_exact(self):
        route = '/trainers/oge-task24-proofs.html'
        fixture = FIXTURES['65']
        old = fixture['oracles'][0]['prompt'].split(' A B C D E ', 1)[0]
        old_heading = 'КАРТОЧКИ — ВЫБИРАЙ ПО ПОРЯДКУ'
        new_heading = 'КАКИЕ УТВЕРЖДЕНИЯ УЖЕ МОЖНО ОБОСНОВАТЬ?'
        phone = 'Увеличить подписи Чертёж целиком.'
        desktop = 'Показать целиком Крупный чертёж: прокручивай его стрелками после выбора рисунка.'
        assets = ['/trainers/oge-course-proof.css', '/trainers/oge-course-proof.js']
        resources = {asset: dict(status=200, sha256=hashlib.sha256((ROOT / asset[1:]).read_bytes()).hexdigest())
                     for asset in assets}
        for width, caption in [(320, phone), (390, phone), (1280, desktop)]:
            record = dict(id='65', prefix='', route=route, finalPath=route, width=width, resources=resources,
                          videoModelContext=dict(sourceBase='18b44244753ac806d449a2040ad4b8c8af9acaf3'))
            old_screen = fixture['visibleText'].replace(old, caption, 1)
            text = old_screen.replace(old_heading, new_heading, 1)
            oracle = fixture['oracles'][0]
            old_prompt = oracle['prompt'].replace(old, caption, 1)
            updated = dict(oracle, prompt=old_prompt.replace(old_heading, new_heading, 1))
            self.assertEqual(text.count(new_heading), 1)
            self.assertEqual(updated['prompt'].count(new_heading), 1)
            with (patch.object(math, 'verified_context', return_value=(text, [])),
                  patch.object(math, 'geom', return_value=fixture['geometrySha256'])):
                self.assertTrue(math.exact_reviewed_context(record, updated, FIXTURES))
                for later in fixture['oracles'][1:]:
                    self.assertTrue(math.exact_reviewed_context(record, later, FIXTURES))
                self.assertFalse(math.exact_reviewed_context(record, oracle, FIXTURES))
                self.assertFalse(math.exact_reviewed_context(record, dict(oracle, prompt=old_prompt), FIXTURES))
                self.assertFalse(math.exact_reviewed_context(record, dict(updated, prompt=updated['prompt']+' changed'), FIXTURES))
                self.assertFalse(math.exact_reviewed_context(record, dict(updated, expected=[]), FIXTURES))
                for field, value in [('width', 360), ('route', '/other'), ('finalPath', '/other'),
                                     ('prefix', '/book/oge/2026-10-31/v1'), ('videoModelContext', {})]:
                    self.assertFalse(math.exact_reviewed_context(dict(record, **{field: value}), updated, FIXTURES))
                for asset in assets:
                    changed = copy.deepcopy(record)
                    changed['resources'][asset]['sha256'] = '0' * 64
                    self.assertFalse(math.exact_reviewed_context(changed, updated, FIXTURES))
                script = ROOT / 'trainers/oge-course-proof.js'
                raw = script.read_bytes()
                read = type(script).read_bytes
                for altered in (raw.replace(b'proofStep??position', b'proofStep??0', 1), raw + b'\n'):
                    self.assertNotEqual(altered, raw)
                    changed = copy.deepcopy(record)
                    changed['resources'][assets[1]]['sha256'] = hashlib.sha256(altered).hexdigest()
                    with patch.object(type(script), 'read_bytes', lambda p: altered if p == script else read(p)):
                        self.assertFalse(math.exact_reviewed_context(changed, updated, FIXTURES))
            for altered in (text+' changed', old_screen, text.replace(new_heading, new_heading*2),
                            text.replace('половине площади', 'трети площади', 1)):
                self.assertNotEqual(text, altered)
                with (patch.object(math, 'verified_context', return_value=(altered, [])),
                      patch.object(math, 'geom', return_value=fixture['geometrySha256'])):
                    self.assertFalse(math.exact_reviewed_context(record, updated, FIXTURES))
            with (patch.object(math, 'verified_context', return_value=(text, [])),
                  patch.object(math, 'geom', return_value='0' * 64)):
                self.assertFalse(math.exact_reviewed_context(record, updated, FIXTURES))


class PracticalFigureContext(unittest.TestCase):
    def check_screen(self, ident, width):
        slug, anchor, reviewed_sha, original_sha = math.FIGURE_PAGES[ident]
        page_sha = math.FIGURE_LIVE[ident]
        folder = '/trainers/oge-1-5-trainers/'
        route = folder + f'practice-1-5-{slug}.html'
        raw = (ROOT / route[1:]).read_bytes()
        self.assertEqual(math.digest(raw), page_sha)
        prior = math.before_metadata(route[1:], raw)
        self.assertNotEqual(prior, raw)
        self.assertEqual(math.digest(prior), math.FIGURE_BEFORE_SEO[ident])
        self.assertEqual(math.digest(math.restore_book_school(route[1:], raw)), reviewed_sha)
        fixture = FIXTURES[ident].get('sourceVariant', FIXTURES[ident])
        original = fixture['visibleText']
        label = 'Показать рисунок целиком '
        text = original.replace(anchor, label + anchor, 1)
        self.assertEqual(text.count(label), 1)
        paths = [route] + [folder + name for name in math.FIGURE_ASSETS]
        resources = {p: dict(status=200, sha256=math.digest((ROOT / p[1:]).read_bytes())) for p in paths}
        nav = dict(kind='oge-return-v1', visibleText='← Все темы ОГЭ Главная',
                   servedHtmlSha256=page_sha, originalHtmlSha256=original_sha)
        record = dict(id=ident, width=width, prefix='', route=route, finalPath=route,
                      sha256=page_sha, finalHtmlSha256=page_sha, resources=resources,
                      initialVisibleText=text, publicWayfinding=nav,
                      unfilteredInitialVisibleText=nav['visibleText'] + ' ' + text)
        oracle = fixture['oracles'][0]
        # Isolate text/resource checks here. CI independently hashes the actual
        # SVG nodes for every recorded case and compares the original geometry.
        with patch.object(math, 'geom', return_value=fixture['geometrySha256']):
            self.assertTrue(math.exact_reviewed_context(record, oracle, FIXTURES))
            with patch.object(math, 'restore_book_school', return_value=raw + b' modified'):
                self.assertFalse(math.exact_reviewed_context(record, oracle, FIXTURES))
            stale = copy.deepcopy(record)
            stale['sha256'] = stale['finalHtmlSha256'] = reviewed_sha
            stale['resources'][route]['sha256'] = stale['publicWayfinding']['servedHtmlSha256'] = reviewed_sha
            self.assertFalse(math.exact_reviewed_context(stale, oracle, FIXTURES))
            for bad in (original, text + ' 1', text.replace(label, label * 2),
                        text.replace(label, '') + ' ' + label.strip(), text.replace(anchor, '0')):
                changed = dict(record, initialVisibleText=bad,
                               unfilteredInitialVisibleText=nav['visibleText'] + ' ' + bad)
                self.assertFalse(math.exact_reviewed_context(changed, oracle, FIXTURES))
            for key, value in [('width', 1280), ('prefix', '/book/oge/2026-10-31/v1'),
                               ('route', route + '?other'), ('finalPath', '/'), ('sha256', '0' * 64),
                               ('finalHtmlSha256', '0' * 64), ('publicWayfinding', None)]:
                self.assertFalse(math.exact_reviewed_context(dict(record, **{key: value}), oracle, FIXTURES))
            for key in ('servedHtmlSha256', 'originalHtmlSha256'):
                changed = dict(record, publicWayfinding=dict(nav, **{key: '0' * 64}))
                self.assertFalse(math.exact_reviewed_context(changed, oracle, FIXTURES))
            for key, value in [('prompt', oracle['prompt'] + '?'), ('expected', 'changed')]:
                self.assertFalse(math.exact_reviewed_context(record, dict(oracle, **{key: value}), FIXTURES))
            for path in paths:
                for key, value in [('status', 404), ('sha256', '0' * 64)]:
                    changed = copy.deepcopy(record)
                    changed['resources'][path][key] = value
                    self.assertFalse(math.exact_reviewed_context(changed, oracle, FIXTURES))
        self.assertFalse(math.exact_reviewed_context(record, oracle, FIXTURES), 'missing SVG')

    def test_one_precise_overview_control_only_on_reviewed_mobile_pages(self):
        self.assertEqual(set(math.FIGURE_PAGES), {'08', '09', '10', '12'})
        self.assertEqual(set(math.FIGURE_ASSETS), {'practical-variant.css', 'practical-variant.js'})
        for ident in math.FIGURE_PAGES:
            for width in (320, 390):
                with self.subTest(ident=ident, width=width):
                    self.check_screen(ident, width)


if __name__ == '__main__':
    unittest.main()
