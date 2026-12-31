'use strict';
// Run with Node and Playwright. Test the shared loader and real grading code
// on local copies only. Do not submit requests to the public site.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

async function run() {
  const browser = await chromium.launch();
  try {
    const root = path.resolve(__dirname, '..');
    const origin = 'http://127.0.0.1:8765';
    const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route('**/*', r => {
      const url = new URL(r.request().url());
      const local = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
      if (url.origin !== origin || !local.startsWith(root + path.sep) || !fs.existsSync(local)) return r.abort();
      return r.fulfill({ path:local });
    });
    const go = route => page.goto(origin + route);
    const offer = page.locator('#atlas-family');
    const noOffer = async () => assert.equal(await offer.count(), 0);
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    await go('/lessons/diagnostika/#parents');
    assert.ok(await page.locator('#parents').isVisible());
    await page.locator('#parents a[href="#goals"]').click();
    await page.locator('.tracks a[href="?track=oge"]').click();
    for (const value of [1, 0, 2, 0]) {
      await page.locator('input[name="choice"][value="' + value + '"]').check();
      await page.locator('#submit').click();
    }
    await page.locator('#family-title').waitFor();
    assert.equal(await page.locator('#review > details').count(), 4);
    assert.ok(await page.locator('#parents').isHidden());
    await fits();

    // Replay representative native practice problems. Only the final correct
    // check may offer a next step. Each engine has its own DOM and grader.
    const algebra = ['20-equations','21-word-problems','22-functions-graphs','23-geometry-calculations','24-proofs'];
    for (const slug of algebra) {
      const task = Number(slug.slice(0, 2));
      await go('/trainers/oge-task' + slug + '.html');
      await noOffer();
      console.log('Checking OGE',task);
      await page.evaluate(n => {
        const q = (s, base = document) => base.querySelector(s);
        const enter = (el, value) => {
          el.value = String(value);
          el.dispatchEvent(new Event('input', {bubbles:true}));
        };
        if (n === 20) {
          const prompt = q('#body .qbox .prompt');
          const tail = el => Number(el.textContent.trim().match(/(\d+)$/)[1]);
          const answer = tail(q('.fnum',prompt)) * (1 - tail(prompt)) + tail(q('b',prompt));
          enter(q('#body .qbox input.numin'), answer);
          q('#body .qbox > .btns > button.primary').click();
        } else if (n === 21) {
          const problem = q('#content .card .problem');
          const [minutes, distance, first, second] = [...problem.querySelectorAll('b')].map(el=>parseFloat(el.textContent));
          const hours = (distance + first * minutes / 60) / (first + second);
          enter(q('#content .card .af input'), q('.q',problem).textContent.includes('второй') ? second*hours : distance-second*hours);
          q('#content .card .af button.primary').click();
        } else if (n === 22) {
          q('.mod-btn[data-mod="m3"]').click();
          const card = q('.panel:not(.hidden) .mode-host[data-mode="marathon"]');
          const values = card.__problem.vals, answers = q('.ans-host',card);
          for (let i = 1; i < values.length; i++) q('.ab-add',answers).click();
          [...answers.querySelectorAll('.vinput')].forEach((row, i) => {
            q('.v-tog',row).click();
            enter(q('.v-num',row), values[i].n);
            enter(q('.v-den',row), values[i].d);
          });
          q(':scope > .btn-row > .btn-check',card).click();
        } else if (n === 23) {
          const exercise = ARCHIVE.find(x => Number.isInteger(x.exp));
          const area = q('.train-host');
          buildTask(area, exercise, 'train', () => {});
          enter(q('.ans-inp', area),exercise.exp);
          q('[data-board-action="answer"]',area).click();
        } else if (n === 24) {
          const count = curTask().steps.length;
          for (let i=0; i<count; i++) {
            const index = nextProofStep(curTask());
            q('#view button[onclick="pickCard({type:\'s\',i:' + index + '})"]').click();
          }
        }
      }, task);
      await offer.waitFor({timeout:8000});
      await fits();
    }

    const geometry = '/trainers/oge-task25-geometry.html';
    await go(geometry);
    await noOffer();
    await page.locator('#courseHintToggle').click();
    await page.locator('#courseHintPanel details:has([data-act="tr-give"]) summary').first().click();
    await page.locator('[data-act="tr-give"]').click();
    await page.locator('#trFb.warn').waitFor();
    await noOffer();
    await page.locator('[data-act="tr-next"]').click();
    const check = page.locator('[data-act="tr-check"]');
    await page.locator('#panel-train input[data-ai]').first().fill('999999');
    await check.click();
    await noOffer();
    // The random exercise and its exact answer belong to this local test page.
    await page.evaluate(() => {
      for (const field of document.querySelectorAll('#panel-train input[data-ai]')) {
        field.value = String(trS.b.ans[Number(field.dataset.ai)].v);
        field.dispatchEvent(new Event('input', { bubbles:true }));
      }
    });
    await check.click();
    await page.locator('#trFb.ok').waitFor();
    await offer.waitFor();
    assert.equal(await offer.locator('a[href="/lessons/"]').count(), 1);
    assert.equal(await offer.locator('a[href="/lessons/diagnostika/"]').count(), 1);
    assert.equal(await offer.locator('a[href="/lessons/january-2027/"]').count(), 0);
    await fits();
    await page.locator('[data-act="tr-next"]').click();
    await noOffer();
    await go(geometry + '?board=1');
    assert.equal(await page.locator('script[src="/assets/atlas-family.js"]').count(), 0);

    // Date and timezone are independent of when the acceptance suite runs.
    await page.clock.setFixedTime(new Date('2027-01-04T14:59:59+07:00'));
    const profile = '/ege-profil/part-two/#task/h12-monthly-balance-4/independent';
    await go(profile);
    await noOffer();
    await page.locator('#final-0').fill('9');
    await page.locator('#final-form button[type=submit]').click();
    await page.locator('#feedback.error').waitFor();
    await noOffer();
    await page.locator('#final-0').fill('12');
    await page.locator('#final-form button[type=submit]').click();
    await page.locator('#completion').waitFor();
    await offer.waitFor();
    await fits();
    assert.equal(await offer.locator('a[href="/lessons/january-2027/"]').count(), 1);
    await page.clock.setFixedTime(new Date('2027-01-04T15:00:00+07:00'));
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
    assert.equal(await offer.locator('a[href="/lessons/january-2027/"]').count(), 0);
    await offer.locator('button').click();
    await noOffer();
    await page.reload();
    await page.locator('#completion').waitFor();
    await noOffer();
    assert.deepEqual(errors, []);
    console.log('ATLAS_FAMILY_OK: parent entry, 4-task report, OGE 20–25, shared exclusion, profile correction, expiry, dismissal and return');
  } finally { await browser.close(); }
}
run().catch(error => {console.error(error);process.exitCode=1;});
