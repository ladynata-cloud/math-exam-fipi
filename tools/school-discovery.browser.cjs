'use strict';
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFile, stat} = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let file = path.resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json'};
    res.setHeader('Content-Type',(types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
});

async function run(browser, origin, width, javaScriptEnabled) {
  const context = await browser.newContext({viewport:{width,height:900},hasTouch:true,javaScriptEnabled});
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(origin + '/');
    await page.locator('a[href="/school-discovery/"]').click();
    await page.waitForURL(origin + '/school-discovery/');
    const model = page.locator('#school-discovery'), source = model.locator('#strip2'), target = model.locator('#strip1');
    const result = model.locator('#equals'), toggle = model.locator('#toggle-strips');
    if (!javaScriptEnabled) {
      assert(await source.isDisabled());
      assert(await toggle.isHidden());
      const summary = model.locator('details summary').first();
      await summary.click();
      assert.match(await summary.locator('..').innerText(), /четверти|2\s*\/\s*4/i);
      return;
    }
    assert(await source.isEnabled());
    const difference = async () => (await source.boundingBox()).y - (await target.boundingBox()).y;
    await source.scrollIntoViewIfNeeded();
    const initial = await difference();
    assert(initial > 20, 'bands start separate');
    assert(Math.abs((await source.boundingBox()).width - (await target.boundingBox()).width) < 1);
    await source.focus();
    await source.press('ArrowUp');
    assert(Math.abs(await difference() - 0.75 * initial) < 1);
    await source.press('ArrowDown');
    assert(Math.abs(await difference() - initial) < 1);
    for (let step = 0; step < 4; step++) await source.press('ArrowUp');
    assert(Math.abs(await difference()) < 1);
    assert.match(await result.innerText(), /Вы совместили/);
    await toggle.click();
    await source.tap();
    assert(Math.abs(await difference()) < 1);
    await toggle.click();
    assert.equal(await toggle.innerText(), 'Наложить полоски');
    await toggle.click();
    assert(Math.abs(await difference()) < 1);
    assert((await result.innerText()).trim());
    assert.equal(await toggle.innerText(), 'Развести полоски');
    await toggle.click();
    assert.equal(await result.innerText(), '');
    assert(Math.abs(await difference() - initial) < 1);
    await source.scrollIntoViewIfNeeded();
    let start = await source.boundingBox(), finish = await target.boundingBox();
    const x = start.x + start.width/2;
    await page.mouse.move(x, start.y + 5); await page.mouse.down();
    await page.mouse.move(x, (start.y + finish.y)/2 + 5, {steps:4}); await page.mouse.up();
    assert.equal(await result.innerText(), '', 'incomplete drag is not a successful click');
    await toggle.click(); // Complete the partial comparison.
    await toggle.click(); // Return to two separate bands.
    await source.scrollIntoViewIfNeeded();
    start = await source.boundingBox(); finish = await target.boundingBox();
    const session = await context.newCDPSession(page);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start.y+5}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:finish.y+5}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.match(await result.innerText(), /Вы совместили/);
    assert(Math.abs(await difference()) < 1);
    assert.equal(new URL(page.url()).pathname, '/school-discovery/', 'alignment does not navigate away');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  } finally { await context.close(); }
}

(async () => {
  await new Promise((resolve, reject) => { server.once('error',reject); server.listen(0,'127.0.0.1',resolve); });
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH, headless:true});
    const origin = 'http://127.0.0.1:' + server.address().port;
    for (const width of [320,1280]) for (const enabled of [true,false]) await run(browser,origin,width,enabled);
    console.log('SCHOOL_DISCOVERY_BROWSER_OK: root entry, keyboard, touch drag, partial drag, two-way movement, and no-JS explanation at 320/1280');
  } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode=1; });
