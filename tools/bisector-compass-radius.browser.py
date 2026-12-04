"""Check compass openings at tangency, normal ruler use, and both offline copies."""
import argparse
import os
import shutil
import tempfile
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

SLUG = 'bisector-trainer-v2'
ROOT = Path(__file__).resolve().parents[1]


def draw_in_browser(browser, url, touch):
    page = browser.new_page(viewport={'width': 390 if touch else 1100, 'height': 850},
                            has_touch=touch)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script('Math.random = () => 8.5 / 67;')  # 60°.
    page.goto(url)
    canvas = page.locator('#cv')
    message = page.locator('#msg')

    def point(expression):
        x, y = page.evaluate('() => { const p = ' + expression + '; return [p.x, p.y] }')
        canvas.scroll_into_view_if_needed()
        box = canvas.bounding_box()
        screen = (box['x'] + x * box['width'] / 640, box['y'] + y * box['height'] / 420)
        if touch:
            page.touchscreen.tap(*screen)
        else:
            page.mouse.click(*screen)

    for name in ['tangent', 'cross', 'vertex']:
        page.get_by_role('button', name='Сначала').click()
        point('O')
        point('({x: O.x + 100, y: O.y})')
        assert page.evaluate('S.step') == 2

        # Exact boundary on a constructed 60° angle with radius 100.
        cases = page.evaluate('''() => {
            const backup = [S.A, S.B];
            S.A = {x: 155 + Math.sqrt(7500), y: 160};
            S.B = {x: S.A.x, y: 260};
            try {
                return [49, 50, 50.0001, 55, 100].map(r => {
                    const m = compassMeeting(r);
                    if (!m) return null;
                    return [m.tangent, dist(m.point, S.A), dist(m.point, S.B), m.point.x - O.x];
                });
            } finally { [S.A, S.B] = backup; }
        }''')
        assert cases[0] is None
        for radius, result in zip([50, 50.0001, 55, 100], cases[1:]):
            tangent, da, db, forward = result
            assert tangent == (radius == 50)
            assert abs(da - radius) < 1e-8 and abs(db - radius) < 1e-8 and forward > 0

        point('S.A')
        point('({x:S.A.x + dist(S.A,S.B)/2 - 5, y:S.A.y})')
        assert 'меньше половины AB' in message.inner_text() and page.evaluate('S.step') == 2
        if name == 'tangent':
            page.locator('#halfAB').click()
            assert 'половине AB' in message.inner_text()
        elif name == 'cross':
            point('({x:S.A.x + dist(S.A,S.B)/2 + 5, y:S.A.y})')
        else:
            point('O')  # Set the equal radii to AO and BO with the actual instruments.
        assert page.evaluate('S.step') == 3
        point('S.B')
        if name == 'vertex':
            point('O')
        else:
            point('({x:S.B.x + S.r2, y:S.B.y})')
        assert page.evaluate('S.step') == 4
        assert ('касаются в одной точке' if name == 'tangent' else 'в двух точках') in message.inner_text()
        assert page.evaluate('dist(O, S.C) > 20')
        point('O')
        point('S.C')
        assert page.locator('#success').is_visible() and page.locator('#proof').is_visible()
        assert 'по трём сторонам' in page.locator('#proof').inner_text()
        page.locator('#undoBtn').click()
        assert page.locator('#proof').is_hidden() and page.evaluate('S.step') == 4
    assert not errors, errors
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-url', help='Test the published source or a local HTTP server.')
    args = parser.parse_args()
    folder = ROOT / 'downloads' / 'trainers' / SLUG
    html_name = SLUG + '.html'
    with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),
                                     args=['--no-sandbox'])
        urls = [args.source_url or (ROOT / 'trainers' / html_name).as_uri(),
                (folder / html_name).as_uri()]
        with ZipFile(folder / (SLUG + '-package.zip')) as archive:
            assert archive.testzip() is None
            archived = archive.read(html_name)
            assert archived == (folder / html_name).read_bytes()
            extracted = Path(temp) / html_name
            extracted.write_bytes(archived)
            urls.append(extracted.as_uri())
        for url in urls:
            for touch in [False, True]:
                draw_in_browser(browser, url, touch)
        browser.close()
    print('PASS: 3 editions × 2 devices × 3 constructions, including exact tangency')


if __name__ == '__main__':
    main()
