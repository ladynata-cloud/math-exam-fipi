'use strict';
// Serve the repository on 127.0.0.1:8765. Run node tools/pedagogam-preview.browser.cjs.
// ARTIFACT_DIR enables screenshots. CHROMIUM_PATH selects a local Chromium if needed.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const packs = require('../pedagogam/materialy/materials.json');
const origin = 'http://127.0.0.1:8765';
const topics = {
  'diagnostika-vychisleniy':'delenie',
  'obyknovennye-drobi':'drobi',
  'procenty':'procenty',
  'lineynye-uravneniya':'uravneniya',
  'ravenstvo-treugolnikov':'treugolniki'
};
const out = process.env.ARTIFACT_DIR;
if (out) fs.mkdirSync(out,{recursive:true});

async function check() {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
  try {
    const context = await browser.newContext({reducedMotion:'reduce'});
    await context.grantPermissions(['clipboard-write','clipboard-read'],{origin});
    const tab = await context.newPage();
    tab.setDefaultTimeout(7000);
    const errors = [];
    tab.on('pageerror',error => errors.push(error.message));
    await context.route('**/*',r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
    const at = selector => tab.locator(selector);
    await tab.goto(origin+'/pedagogam/#materialy');
    await at('[data-mode="sheet"]').click();
    let count = 0;
    for (const width of [320,1280]) {
      await tab.setViewportSize({width, height:840});
      for (const pack of packs) {
        await at('[data-topic="'+topics[pack.slug]+'"]').click();
        for (const [index,variant] of pack.variants.entries()) {
          await at('[data-version="'+index+'"]').click();
          const file = '/pedagogam/previews/' + pack.slug + '/' + 'abvg'[index];
          const url = 'https://mathexam.space' + file + '.pdf';
          await tab.waitForFunction(src => {
            const img = document.querySelector('.sp-thumb img');
            return img?.src.endsWith(src) && img.naturalWidth > 0;
          },file+'-1.webp');
          const href = await at('.sp-open').getAttribute('href');
          assert.equal(href,file+'.pdf');
          const response = await tab.request.get(origin+href);
          assert.ok(response.ok());
          assert.deepEqual(await response.body(),fs.readFileSync(path.join(root,href)));
          const letter = await at('#md-letter').inputValue();
          assert.ok(letter.includes('/'+pack.slug+'/zadaniya.pdf#page='));
          const mail = decodeURIComponent(await at('.sp-typo').getAttribute('href'));
          assert.ok(mail.startsWith('mailto:nata4os@bk.ru?subject='));
          assert.ok(mail.includes(pack.title) && mail.includes('вариант '+variant.name) && mail.includes(url));
          await at('.sp-copy').click();
          await tab.waitForFunction(() => document.querySelector('.sp-card [role=status]').innerText.includes('скопирована'));
          assert.equal(await tab.evaluate(() => navigator.clipboard.readText()),url);
          assert.equal(await at('#md-letter').inputValue(),letter);
          assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
          const screenshot = out && index === 1 && variant.diagram;
          if (screenshot) await at('.sp-card').screenshot({path:path.join(out,'preview-card-'+width+'.png')});
          await at('.sp-thumb').click();
          assert.equal(await at('.sp-pages img').count(),variant.diagram ? 2 : 1);
          await tab.waitForFunction(() => Array.from(document.querySelectorAll('.sp-pages img')).every(t => t.naturalWidth > 0));
          if (screenshot) await tab.screenshot({path:path.join(out,'preview-dialog-'+width+'.png')});
          await at('.sp-zoom').click();
          assert.ok(await at('.sp-pages').evaluate(el => el.scrollWidth > el.clientWidth));
          await tab.keyboard.press('Escape');
          await at('dialog.sp-view').waitFor({state:'detached'});
          assert.ok(await at('.sp-thumb').evaluate(n => document.activeElement === n));
          await at('.sp-qr').click();
          assert.equal(await at('.sp-code a').innerText(),url);
          assert.ok(await tab.evaluate(url => {
            const svg = QR.svg(QR.encode(url),{border:4});
            const expected = new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('path');
            return document.querySelector('.sp-code svg path').getAttribute('d') === expected.getAttribute('d');
          },url));
          if (screenshot) await tab.screenshot({path:path.join(out,'preview-qr-'+width+'.png')});
          await at('.sp-close').click();
          await at('dialog.sp-view').waitFor({state:'detached'});
          count++;
        }
      }
    }
    await tab.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:null}));
    await at('.sp-copy').click();
    assert.ok(await at('.sp-link').isVisible());
    assert.equal(await at('.sp-link').inputValue(),'https://mathexam.space/pedagogam/previews/ravenstvo-treugolnikov/b.pdf');
    assert.deepEqual(errors,[]);
    console.log('PASS',count,'selections, PDF, QR payload, copy and fallback, keyboard, typo link');
  } finally {
    await browser.close();
  }
}
check().catch(error => {console.error(error); process.exitCode=1;});
