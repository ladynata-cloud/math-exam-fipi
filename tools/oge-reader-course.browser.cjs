'use strict';
// Exercise the real direct destinations, with no localStorage from previous visits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const {rows} = require('../docs/reports/oge-published-20261118-links.json');
const origin = 'https://mathexam.space';
const direct = rows.filter(r => r.kind === 'direct');
const title = 'Весь курс ОГЭ — 25 заданий';
assert.equal(direct.length, 10);
async function run(){
  const browser = await chromium.launch();
  try {
    for (const width of [320,390,1280]){
      const page = await browser.newPage({viewport:{width,height:715},serviceWorkers:'block'});
      const errors = [];
      page.on('pageerror',e => errors.push(e.message));
      page.setDefaultTimeout(6000);
      await page.route('**/*',route => {
        const url = new URL(route.request().url());
        if(url.origin !== origin) return route.abort();
        const file = path.join(root,url.pathname,url.pathname.endsWith('/')?'index.html':'');
        if(!fs.existsSync(file)){
          if(['document','script','stylesheet'].includes(route.request().resourceType()))errors.push(url.pathname);
          return route.fulfill({status:404});
        }
        return route.fulfill({path:file});
      });
      for(const url of [...direct.map(r=>r.printed),origin+'/books/oge-links.html',origin+'/books/oge-practice/?edition=75&t=d07&p=34']){
        await page.goto(url);
        const link = page.getByRole('link',{name:title,exact:true});
        await link.waitFor();
        const box = await link.boundingBox();
        assert(box && box.height >= 44 && box.x >= 0 && box.x+box.width <= width+1 && box.y+box.height <= 715,'first screen '+url+' '+width);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),url);
        if(url.includes('/trainers/') && !url.includes('/geometry-course/')){
          const help = page.locator('[data-oge-book-entry] summary');
          await help.press('Enter');
          assert(await page.locator('[data-oge-book-entry] p').first().isVisible());
          await help.press('Enter');
        }
        if(url.includes('rounding-stepwise')){
          assert(await page.evaluate(()=>document.querySelector('main').compareDocumentPosition(document.querySelector('.reader-routes')) & Node.DOCUMENT_POSITION_FOLLOWING));
          assert.equal(await page.locator('.reader-routes a.reader-map').count(),2);
        }
        await link.press('Enter');
        await page.waitForURL(origin+'/oge/#all-topics');
        await page.locator('#all-topics').waitFor();
        assert.equal(await page.locator('#all-topics [data-oge-topic]').count(),25);
      }
      for (const section of ['/books/ege/','/ege-baza/','/ege-profil/']){
        await page.goto(origin+'/trainers/rounding-stepwise.html?place=1',{referer:origin+section});
        assert.equal(await page.locator('[data-oge-book-entry]').count(),0);
        assert(await page.evaluate(()=>document.querySelector('.reader-routes').compareDocumentPosition(document.querySelector('main')) & Node.DOCUMENT_POSITION_FOLLOWING));
      }
      await page.goto(origin+'/oge/');
      await page.getByRole('link',{name:'Начать с основ вычислений'}).click();
      await page.waitForURL(origin+'/oge/skills/?topic=base');
      await page.locator('[data-action="check"]').first().waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('OGE_READER_COURSE_OK',width);
    }
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
