"""Smoke test the original and proposed routes. This does not score learning."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import asyncio
import json
import os
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
REPORT = ROOT / 'docs/reports/ege-books-1028'
PUBLIC = 'https://mathexam.space/'


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


async def main():
    registry = json.loads((REPORT/'routes.json').read_text())
    assert len(registry) == len({r['id'] for r in registry}) == 74
    urls = sorted({r[k] for r in registry for k in ('source', 'candidate')})
    assert len(urls) == 97 and all(u.startswith(PUBLIC) for u in urls)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT)))
    local = f'http://127.0.0.1:{server.server_port}/'
    Thread(target=server.serve_forever,daemon=True).start()
    throttle = asyncio.Semaphore(4)
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))

        async def route_guard(route):
            if route.request.url.startswith(local):
                await route.continue_()
            else:
                await route.abort()

        async def verify(url):
            async with throttle:
                errors = []
                page = await browser.new_page(viewport={'width':360, 'height':780},
                                              locale='ru-RU',service_workers='block')
                try:
                    await page.route('**/*', route_guard)
                    page.on('pageerror',lambda err: errors.append(str(err)))
                    resp = await page.goto(url.replace(PUBLIC,local),wait_until='load')
                    assert resp.ok, url
                    await page.locator('h1:visible,main:visible').first.wait_for(timeout=8000)
                    body = await page.locator('body').inner_text()
                    assert len(body.strip()) > 60 and not errors,(url,errors)
                    assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), url
                    if url.endswith('lesson=percent'):
                        assert 'Процент от нужного целого' in body
                    if url.endswith('lesson/p14-circle-selection'):
                        assert 'Тригонометрическое уравнение и отбор корней' in body
                    if 'variant.html?m=' in url:
                        assert '№' + url.split('m=')[-1] in body, url
                finally:
                    await page.close()

        try:
            await asyncio.gather(*map(verify,urls))
            print('OK',len(urls),'URLs on local build, 360x780, Chromium',browser.version)
        finally:
            await browser.close()
            server.shutdown()
            server.server_close()


if __name__ == '__main__':
    asyncio.run(main())
