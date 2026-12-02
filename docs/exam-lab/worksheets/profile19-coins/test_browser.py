from pathlib import Path
import os
from playwright.sync_api import sync_playwright
p = Path(__file__).parent.resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote'])
    for width in (320, 390, 1280):
        ctx = browser.new_context(viewport={'width': width, 'height': 890}, offline=True)
        page = ctx.new_page()
        errors = []
        network = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: network.append(r.url) if r.url.startswith('http') else None)
        page.goto((p / 'index.html').as_uri())
        page.locator('#possible').click()
        for v in ['2–3', '3–4', '4–5']:
            page.get_by_role('button', name=v, exact=True).click()
        assert 'построили цель' in page.locator('#matched').inner_text()
        page.locator('#undo').click()
        assert page.locator('#matched').inner_text() == ''
        page.get_by_role('button', name='4–5', exact=True).click()
        page.locator('#proof').fill('Средние перевернулись дважды.')
        page.locator('#check').click()
        assert 'Построение проверено' in page.locator('#feedback').inner_text()
        page.reload()
        assert 'дважды' in page.locator('#proof').input_value() and 'построили цель' in page.locator('#matched').inner_text()
        page.locator('#next').click()
        page.locator('#possible').click()
        page.locator('#check').click()
        assert 'ещё раз' in page.locator('#feedback').inner_text()
        page.locator('#impossible').click()
        page.locator('#check').click()
        assert 'свойство' in page.locator('#feedback').inner_text()
        page.locator('#hint').click()
        page.locator('#hint').click()
        assert page.locator('#hint').is_disabled()
        assert 'Первый прогноз: можно.' in page.locator('#record').inner_text()
        page.locator('#next').click()
        page.locator('#impossible').click()
        page.locator('#check').click()
        assert 'Прогноз верен' in page.locator('#feedback').inner_text()
        page.locator('#next').click()
        page.locator('#possible').click()
        for v in ['1–3', '2–4', '3–5', '4–6', '6–8']:
            page.get_by_role('button', name=v, exact=True).click()
        assert 'построили цель' in page.locator('#matched').inner_text()
        assert not page.evaluate('document.documentElement.scrollWidth>innerWidth') and (not errors) and (not network)
        page.locator('#scene').select_option('0')
        assert 'дважды' in page.locator('#proof').input_value()
        page.locator('#reset').click()
        assert 'пока нет' in page.locator('#history').inner_text()
        print(width, 'all 4 tasks and feedback, help, undo, draft, offline validated')
        ctx.close()
    browser.close()
