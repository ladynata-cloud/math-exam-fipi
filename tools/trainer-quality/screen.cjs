'use strict';
// Isolated initial rendering only. No live web requests or shared browser profile.
const { chromium } = require('playwright');
const path = require('node:path');
const { readFile, realpath } = require('node:fs/promises');
const mime = {
  '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.mjs': 'text/javascript'
};
const origin = 'https://lesson.test';

async function openLocal(browser, root, url) {
  const ctx = await browser.newContext({serviceWorkers:'block', locale:'ru-RU', viewport:{width:360,height:800}});
  const issues = new Set();
  await ctx.routeWebSocket('**/*', socket => socket.close());
  await ctx.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin !== origin || route.request().method() !== 'GET') return route.abort();
    try {
      const file = decodeURIComponent(u.pathname.slice(1)) + (u.pathname.endsWith('/') ? 'index.html' : '');
      const full = path.resolve(root, file);
      const type = mime[path.extname(file)];
      if (!type || !full.startsWith(root + path.sep) || !(await realpath(full)).startsWith(root + path.sep)) return route.abort();
      const body = await readFile(full);
      await route.fulfill({contentType: type+'; charset=utf-8', body});
    } catch {
      if (['script','stylesheet','document'].includes(route.request().resourceType())) issues.add('ресурс');
      await route.fulfill({status:404, body:''}).catch(()=>{});
    }
  });
  const page = await ctx.newPage();
  page.on('pageerror', () => issues.add('ошибка JS'));
  page.on('dialog', d => d.dismiss().catch(()=>{}));
  try { await page.goto(origin + '/' + url, {waitUntil:'domcontentloaded',timeout:10000}); }
  catch (e) { await ctx.close(); throw e; }
  return { page, issues };
}

async function scan(root, rows) {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  try {
    let next = 0;
    const work = async () => {
      while (next < rows.length) {
        const item = rows[next++];
        if (item.skip) continue;
        let page;
        try {
          const local = await openLocal(browser,root,item.url);
          page = local.page;
          for (const width of [360,1280]) {
            await page.setViewportSize({width,height:800});
            await page.waitForTimeout(110);
            const s = await page.evaluate(() => ({
              spill: document.documentElement.scrollWidth - innerWidth,
              short: document.body.innerText.trim().length < 15
            }));
            if (s.spill > 2) local.issues.add('+' + s.spill + ' px при ' + width);
            if (s.short) local.issues.add('мало текста');
          }
          item.screen = [...local.issues].sort();
        } catch {
          item.screen = ['повторить замер'];
        } finally {
          if (page) await page.context().close();
        }
      }
    };
    await Promise.all([work(), work()]);
  } finally { await browser.close(); }
}
module.exports={scan, openLocal};
