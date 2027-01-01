// Run with Playwright Chromium available (or set CHROMIUM_PATH), and PyMuPDF.
// node tools/build-pedagogam-four.cjs
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, writeFileSync, mkdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

(async () => {
  const { WORKSHEETS_5_7 } = await import('../pedagogam/raboty/templates-5-7.mjs');
  const { renderWorksheetHtml } = await import('../pedagogam/raboty/render-print-html.mjs');
  const { validateAllWorksheets } = await import('../scripts/validate-raboty-invariants.mjs');
  const audit = validateAllWorksheets();
  if (!audit.ok) throw new Error(audit.errors.join('\n'));

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const stage = mkdtempSync(path.join(tmpdir(), 'pedagogam-four-'));
  try {
    const page = await browser.newPage();
    for (const ws of WORKSHEETS_5_7) {
      if (ws.id === 'arith-decimals') continue; // published by the textbook generator
      const dir = path.join(stage, ws.slug);
      mkdirSync(dir);
      for (const [mode, filename] of Object.entries({ compact: 'compact.pdf', work: 'zadaniya.pdf', keys: 'otvety.pdf' })) {
        const html = renderWorksheetHtml(ws.id, mode);
        await page.setContent(html);
        if (mode === 'compact') {
          writeFileSync(path.join(dir, 'list.html'), html);
          for (const width of [320, 390, 1280]) {
            await page.setViewportSize({ width, height: 700 });
            if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
              throw new Error(`${ws.id} overflows at ${width}px`);
            }
          }
        }
        await page.pdf({ path: path.join(dir, filename), preferCSSPageSize: true });
      }
    }
    execFileSync('python3', [path.join(__dirname, 'teacher_four.py'), '--publish-files', stage], { stdio: 'inherit' });
  } finally {
    await browser.close();
    rmSync(stage, { recursive: true, force: true });
  }
})();
