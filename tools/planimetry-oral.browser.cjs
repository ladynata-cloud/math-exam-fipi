'use strict';

// Run from a checkout with Playwright and Chromium available.
// The route serves the checked-in files. No production state is touched.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const url = origin + '/ege-profil/planimetry-oral/';

async function verify() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}});
    const failures = [];
    let requests = 0, failAudio = false;
    page.on('pageerror', error => failures.push(error.message));
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      const file = path.resolve(root, '.' + u.pathname, u.pathname.endsWith('/') ? 'index.html' : '');
      if (u.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file)) {
        failures.push(u.pathname);
        return route.abort();
      }
      if (u.pathname.includes('/sound/')) {
        requests++;
        if (failAudio) return route.abort();
      }
      return route.fulfill({path: file});
    });
    await page.goto(url);
    assert.equal(requests, 0);
    assert.equal(await page.locator('#mathexam-home-navigation a').getAttribute('target'), '_self');
    await page.evaluate(() => { lesson('A7-1'); revealTheory(false); });
    failAudio = true;
    await page.locator('#play').click();
    await page.waitForFunction(() => document.querySelector('#audioMsg').textContent.includes('не загрузилась'));
    failAudio = false;
    await page.locator('#play').click();
    await page.waitForFunction(() => audio && audio.currentTime > 0);
    await page.locator('#play').click();
    assert.equal(await page.evaluate(() => audio.paused), true);
    await page.evaluate(() => { lesson('G-1'); revealTheory(false); play('G-1'); home(); });
    assert.equal(await page.evaluate(() => !audio && !loadingSound), true);

    const coverage = await page.evaluate(async () => {
      const ctx = new AudioContext();
      let media = 0, frames = 0, steps = 0;
      for (const file of new Set(Object.values(soundFiles))) {
        const pack = await (await fetch('sound/' + file + '.json')).json();
        for (const [id, data] of Object.entries(pack)) {
          if (soundFiles[id] !== file) throw Error(id);
          const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
          const sample = await ctx.decodeAudioData(bytes.buffer);
          if (sample.duration < 1) throw Error('Silent or short clip ' + id);
          media++;
        }
      }
      await ctx.close();
      for (const [id, c] of Object.entries(all)) {
        lesson(id); revealTheory(false);
        if (!soundFiles[id]) throw Error('Missing audio ' + id);
        for (let k = 0; k < countFrames(c); k++) {
          manual(k);
          const svg = document.querySelector('#figure svg');
          if (!svg || /NaN|undefined/.test(svg.outerHTML)) throw Error('Drawing ' + id);
          frames++;
        }
      }
      for (const c of transfers) {
        trOpen(c.sourceId);
        if (c.answer) {
          $('trNumber').value = c.sourceId === 'M7-11' ? '28' : '-929991';
          trCheckInput();
          if (tw.ok || !tw.firstWrong) throw Error('Uncaught error ' + c.sourceId);
          $('trNumber').value = String(c.answer);
          trCheckInput();
          if (!tw.ok) throw Error('Rejected answer ' + c.sourceId);
        } else trHint();
        if ($('trHint').textContent !== c.hint) throw Error('Context ' + c.sourceId);
        for (let k = 0; k < c.steps.length; k++) {
          trAdvance();
          if (trProof(c) && tw.step === trPart(c)) trAssess(true);
          steps++;
        }
        if (!tw.result) trFinish(true);
        if (!trDone(c) || !trRetry(c)) throw Error('Lost follow-up ' + c.sourceId);
      }
      return [Object.keys(all).length, frames, media, transfers.length, steps];
    });
    assert.deepEqual(coverage, [288, 864, 321, 89, 387]);
    await page.reload();
    assert.equal(await page.evaluate(() => transfers.filter(trRetry).length), 89);
    assert.deepEqual(failures, []);
    console.log('PLANIMETRY_ORAL_OK', coverage);
  } finally {
    await browser.close();
  }
}
verify().catch(e => {console.error(e);process.exitCode=1;});
