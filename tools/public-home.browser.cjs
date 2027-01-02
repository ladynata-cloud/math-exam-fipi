'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const { checkCoverage, hasDirectHome } = require('./public-home-coverage.cjs');
const root = process.cwd(), out = process.env.ARTIFACT_DIR || '/tmp/public-home-qa';
fs.mkdirSync(out, { recursive: true });
const report = checkCoverage(), nativeLinks = new Set();
assert.deepEqual(report.failures, []);
const sample = new Set([
  'lessons/index.html', 'courses/index.html', 'school/index.html', 'oge/index.html',
  'ege-baza/index.html', 'ege-profil/index.html', 'vpr/index.html',
  'ege-profil/trainers/planimetry-t1.html', 'ege-profil/trainers/stereo/trainer.html',
  'trainers/desyatichnye-drobi-level-1.html', 'trainers/inequalities-number-line.html',
  'trainers/oge-task8-powers-roots.html', 'geometry-course/index.html',
  'stereo-course/index.html', 'trainers/index.html'
]);
for (const name of report.covered) {
  const html = fs.readFileSync(name, 'utf8');
  if (hasDirectHome(name, html)) nativeLinks.add(name);
  if (nativeLinks.has(name) || html.includes('/assets/assistant/home-link.js')) sample.add(name);
}
const results = [], failures = [];
const server = http.createServer((req, res) => {
  try {
    let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://local').pathname));
    if (!file.startsWith(root + path.sep) && file !== root) return res.writeHead(403).end();
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    res.setHeader('Content-Type', ({ '.html': 'text/html;charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  } catch { res.writeHead(404).end(); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}) });
  try {
    for (const width of [320, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.continue();
        if (url.href === 'https://mathexam.space/' && route.request().isNavigationRequest()) {
          return route.fulfill({contentType:'text/html', body:fs.readFileSync(path.join(root, 'index.html'))});
        }
        return route.abort();
      });
      const page = await context.newPage();
      const popups = [];
      context.on('page', tab => popups.push(tab.url()));
      page.setDefaultTimeout(8000);
      // Teacher entry in the actual homepage navigation, on both tested widths.
      await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
      const teacherEntry = page.locator('nav.site-nav a[href="/pedagogam/"]');
      assert.equal(await teacherEntry.count(), 1, 'exactly one teacher menu entry');
      assert.equal((await teacherEntry.innerText()).trim(), 'Учителям');
      await teacherEntry.scrollIntoViewIfNeeded();
      const teacherBox = await teacherEntry.boundingBox();
      assert(teacherBox && teacherBox.x >= 0 && teacherBox.x + teacherBox.width <= width + 1 && teacherBox.width > 0 && teacherBox.height > 0, 'teacher entry fits viewport ' + width);
      await teacherEntry.click({trial:true});
      await teacherEntry.click();
      await page.waitForURL(origin + '/pedagogam/');
      assert(await page.locator('h1').isVisible(), 'teacher hub heading visible');
      assert(await page.locator('#lesson-catalog').isVisible(), 'teacher catalog on the first screen');
      await page.locator('#library-tools > summary').click();
      assert(await page.locator('#materialy').isVisible(), 'teacher materials catalog visible');
      console.log('TEACHER_MENU_BROWSER_PASS', width);
      for (const file of sample) {
        if (!report.covered.includes(file)) continue;
        try {
          // On trainer pages the deferred navigator loads the shared header,
          // moving the same-tab marker from its original link before window.load.
          const mode = nativeLinks.has(file) && file.startsWith('trainers/') ? 'load' : 'domcontentloaded';
          await page.goto(origin + '/' + file, { waitUntil: mode });
          // First-time trig lessons open their existing onboarding dialog.
          // Follow its normal dismiss action before testing background navigation;
          // keep the same real home click and do not bypass the modal with force.
          const onboarding = page.locator('#onboarding-overlay');
          let onboardingDismissed = false;
          if (await onboarding.isVisible()) {
            await onboarding.getByRole('button', { name: 'Закрыть и работать как обычно', exact: true }).click();
            await onboarding.waitFor({ state: 'hidden' });
            assert.equal(await onboarding.isVisible(), false, file + ' onboarding closes through its visible action');
            onboardingDismissed = true;
          }
          const link = nativeLinks.has(file) ? page.locator('[data-mathexam-home-link]') : page.locator('#mathexam-home-navigation').locator('a');
          const destination = file.startsWith('learning/') ? 'https://mathexam.space/' : '/';
          await link.waitFor({ state: 'visible' });
          await link.scrollIntoViewIfNeeded();
          const box = await link.boundingBox();
          assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.height >= 44, file + ' reachable home link');
          assert.equal(await link.getAttribute('href'), destination);
          assert.equal(await link.getAttribute('target'), '_self');
          await link.click({ trial: true });
          if (['lessons/index.html', 'trainers/ege-t1-planimetry-trainer.html', 'trainers/geometry7-practice.html', 'school/peterson6/index.html'].includes(file)) await page.screenshot({ path: path.join(out, file.replace(/\W/g, '_') + '-' + width + '.png') });
          await link.click();
          await page.waitForURL(new URL(destination, origin).href);
          assert.deepEqual(popups, [], file + ' home return must not open another tab');
          assert.equal(context.pages().length, 1, file + ' stays in the original tab');
          results.push({ file, width, box, homeClick: true, onboardingDismissed });
        } catch (error) { failures.push({ file, width, error: error.message }); }
      }
      // A real parent/child document must keep the trainer area free of the bar.
      await page.goto(origin + '/lessons/index.html');
      await page.evaluate(() => { const f = document.createElement('iframe'); f.src = '/trainers/vilenkin6-percent/index.html'; f.id = 'embed-check'; document.body.append(f); });
      const frame = page.frameLocator('#embed-check');
      await frame.locator('body').waitFor();
      assert.equal(await frame.locator('#mathexam-home-navigation').count(), 0);
      await context.close();
    }
  } finally {
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ results, failures }, null, 2));
    await browser.close(); await new Promise(resolve => server.close(resolve));
  }
  assert.deepEqual(failures, []);
  console.log('HOME_NAVIGATION_BROWSER_PASS', results.length);
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
