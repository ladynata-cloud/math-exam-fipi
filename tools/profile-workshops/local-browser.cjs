'use strict';
// Local fixtures for interactive workshop tests. Never send exercise data to a live origin.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const playwright = require('playwright');
const engine = process.env.WORKSHOP_BROWSER || 'chromium';
const repo = path.resolve(__dirname, '../..');
const origin = 'https://mathexam.space';
const out = process.env.ARTIFACT_DIR;
if (out) fs.mkdirSync(out,{recursive:true});

async function openBrowser() {
  assert.ok(['chromium','firefox','webkit'].includes(engine));
  const executablePath = process.env[engine.toUpperCase()+'_PATH'];
  return playwright[engine].launch({executablePath});
}

async function newPage(browser,width,options={}) {
  const page = await browser.newPage({viewport:{width,height:options.height || 930},locale:'ru-RU',
    reducedMotion:'reduce', hasTouch:options.mobile || width<760,
    ...(options.mobile && engine!=='firefox' ? {isMobile:true} : {}), serviceWorkers:'block'});
  page.setDefaultTimeout(12000);
  const errors = [], requests = [];
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*',async route => {
    const req = route.request(), u = new URL(req.url());
    requests.push([req.method(),req.url(),req.postData()]);
    if (u.origin !== origin) return route.abort();
    if (options.intercept && await options.intercept(route,u)) return;
    const pathname = decodeURIComponent(u.pathname);
    const file = path.resolve(repo, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (req.method() !== 'GET' || !file.startsWith(repo+path.sep) ||
        !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
      errors.push(req.method()+' '+u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  if (options.noStorage) await page.addInitScript(() => {
    for (const storage of ['localStorage','sessionStorage']) {
      Object.defineProperty(window,storage,{get(){throw new Error('Storage disabled');}});
    }
  });
  const panel = page.locator('#atlas-part-10-11 .pw');
  const q = selector => panel.locator(selector);
  const capture = async (name,elm=panel) => {
    if (!out) return;
    await page.evaluate(()=>window.scrollTo(0,0));
    await elm.screenshot({path:path.join(out,name+'-'+width+'.png'),animations:'disabled'});
  };
  const fits = async () => assert.deepEqual(await panel.evaluate(el => [
    ...(document.documentElement.scrollWidth > innerWidth+1 ? ['page at '+innerWidth] : []),
    ...[...el.querySelectorAll('button,p,h2,h3,h4,a,label,summary,li,output')].filter(x =>
      x.clientWidth && x.scrollWidth > x.clientWidth+2).map(x => x.textContent.trim().slice(0,64))
  ]), [],'Overflow at '+page.url()+', width '+width);
  async function enter(query,selector) {
    const response = await page.goto(origin+'/?'+query+'#10-11');
    assert.equal(response.status(),200);
    await (selector ? q(selector) : panel).waitFor();
    await page.evaluate(()=>document.fonts.ready.then(()=>{}));
  }
  async function finish() {
    await page.close();
    assert.deepEqual(errors, []);
  }
  return {page,panel,q,enter,capture,fits,errors,requests,finish};
}

module.exports = {repo,origin,engine,out,openBrowser,newPage};
