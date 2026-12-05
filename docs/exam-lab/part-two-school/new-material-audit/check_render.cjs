'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const { strip, unicode } = require('./math-text.cjs');

async function main() {
  const repo = path.resolve(process.argv[2]);
  const corpus = JSON.parse(await fs.readFile(path.join(__dirname, 'corpus.json'), 'utf8'));
  const cases = new Map(corpus.items.filter(c => c.kind === 'entry').map(c => [c.id, c]));
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox']});
  try {
    const context = await browser.newContext({viewport: {width: 320, height: 840}});
    const page = await context.newPage();
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.hostname !== 'localhost') return route.abort();
      const file = path.resolve(repo, '.' + url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(repo + path.sep)) return route.abort();
      try {
        const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.json':'application/json'};
        await route.fulfill({body: await fs.readFile(file), contentType: types[path.extname(file)] || 'application/octet-stream'});
      } catch {
        await route.fulfill({status: 404, body: ''});
      }
    });
    await page.goto('http://localhost/ege-profil/part-two/#map');
    const number = page.locator('#start-number'), skill = page.locator('#start-skill');
    const open = page.getByRole('button', {name:'Проверить себя одним вопросом'});
    const host = page.locator('#start-result');
    let figures = 0, afterHelp = 0;
    for (let n=13; n<=19; n++) {
      await number.selectOption(String(n));
      const ids = await skill.locator('option').evaluateAll(nodes => nodes.map(el => el.value));
      for (const id of ids) {
        const card = cases.get('entry-' + id);
        assert(card, 'Extra live topic ' + id);
        assert.equal(card.number,n);
        await skill.selectOption(id);
        await open.click();
        assert.equal(strip(await host.locator('.condition').innerHTML()), card.public.condition, id);
        assert.equal(strip(await host.locator('form label span').innerHTML()), card.public.question, id);
        assert.equal(await host.locator('[data-probe-help] svg').count(), 0, id);
        const figure = host.locator('.probe-figure');
        if (await figure.count()) {
          await figure.locator('summary').click();
          const svg = figure.locator('svg');
          assert(await svg.isVisible());
          const raw = await svg.evaluate(el => ({
            name: el.getAttribute('aria-label') || el.querySelector('title')?.textContent || '',
            labels: Array.from(el.querySelectorAll('title,desc,text'), t=>t.textContent.trim())
          }));
          const words = [...new Set([raw.name, ...raw.labels].map(unicode).filter(Boolean))];
          assert.equal(words.join('. '), card.public.figureDescription, id);
          figures++;
        } else {
          assert(!Object.hasOwn(card.public,'figureDescription'),id);
        }
        if (['param-modules','param-hole'].includes(id)) {
          assert.equal(await host.locator('svg').count(),0);
          await host.getByRole('button', {name:'Открыть подсказку'}).click();
          assert(await host.locator('[data-probe-help] svg').isVisible());
          afterHelp++;
        }
        cases.delete(card.id);
      }
    }
    assert.equal(cases.size,0);
    assert.equal(afterHelp,2);
    console.log(JSON.stringify({actualEntries:39, width:320, preHelpFigures:figures, hintOnlyFiguresExcluded:afterHelp}));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode=1; });
