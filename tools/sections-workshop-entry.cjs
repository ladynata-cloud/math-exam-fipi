'use strict';

const assert = require('node:assert/strict');

async function checkSectionWorkshop(page, origin, path, canonical) {
  const href = path + '?topic=section';
  const title = page.locator('#title');
  for (const delayed of [false, true]) {
    await page.goto(origin + '/topics/sechenie-kuba/');
    let beforeScript;
    if (delayed) {
      // Hold the real deferred script until the initial HTML can be read.
      // Fall back to the existing same-origin route, without mocking the model.
      await page.route(url => url.pathname === '/trainers/discovery-workshop.js', async route => {
        try {
          beforeScript = await title.innerText();
        } finally {
          await route.fallback();
        }
      }, { times: 1 });
    }

    await Promise.all([
      page.waitForURL(origin + href, { waitUntil: 'commit' }),
      page.locator('a[href="' + href + '"]').click(),
    ]);
    // The static heading and #discovery both exist before the app starts.
    await page.getByRole('heading', { name: 'Сечения куба', exact: true }).waitFor();
    assert.equal(await title.innerText(), 'Сечения куба');
    assert.equal(await page.locator('#discovery').isVisible(), true);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), canonical);
    assert.equal(await page.locator('#advanced').getAttribute('href'), '/stereo-course/sections/');

    const model = page.locator('#visual svg[aria-label="Сечения куба"]');
    await model.waitFor();
    assert.equal(await model.locator('circle').count(), 3);
    await page.locator('#controls input[type="range"]').fill('1.5');
    assert.equal(await model.locator('circle').count(), 6);
    assert.equal(await page.locator('#to-practice').isEnabled(), true);
    if (delayed) {
      assert.notEqual(beforeScript, undefined, 'the delayed script request must be exercised');
      console.log('SECTIONS_WORKSHOP_ENTRY_OK: before script "%s", ready "Сечения куба", 3 → 6 vertices.', beforeScript);
    }
  }
}

module.exports = { checkSectionWorkshop };
