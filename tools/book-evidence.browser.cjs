'use strict';
// Run with a local static server. Test contexts contain no personal data.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {audit} = require('./book-evidence.cjs');
const base = process.env.BOOK_AUDIT_URL || 'http://127.0.0.1:3112';
const report = audit();
function mark(t, key, width) {
  (t.tested[key] ||= []).push(width);
}
async function journey(browser, width) {
  const page = await browser.newPage({viewport:{width,height:860},reducedMotion:'reduce'});
  page.setDefaultTimeout(30000);
  await page.route('**/*',r => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  const open = path => page.goto(base+path,{waitUntil:'domcontentloaded'});
  const ids = async () => page.locator('#book-list [data-edition]').evaluateAll(els => els.map(el => el.dataset.edition));
  await open('/school/index.html#books');
  await page.waitForSelector('#book-search');
  assert.deepEqual((await ids()).sort(), Array.from(report.cards,c => c.id).sort());
  assert.equal(await page.locator('#other-courses a').count(), report.separate.length);
  await page.locator('#book-search').fill('Петерсон 7');
  assert.deepEqual((await ids()).sort(), ['source-101','source-102','source-103']);
  for (const path of ['/','/courses/']) {
    await open(path);
    const q = page.locator('#mx-school-query');
    await q.fill('Мерзляк 8 § 20');
    await q.press('Enter');
    const first = page.locator('#mx-school-answer a').first();
    await first.waitFor();
    assert.equal(await first.getAttribute('href'), '/school/merzlyak/#g8/p20');
    await first.click();
    await page.locator('.topic-title').waitFor();
    assert.match(await page.locator('.topic-title').innerText(),/§ 20/);
    assert.match(await page.locator('.crumbs').innerText(),/164/);
    await page.goBack();
    assert.equal(new URL(page.url()).pathname,path);
    if (path === '/') {
      const t = report.books['source-64'].points[19];
      mark(t,'search',width);
      mark(t,'back',width);
    }
  }
  await open('/trainers/');
  await page.locator('#search').fill('Мерзляк 8');
  await page.locator('a[href="/school/merzlyak/#g8"]:visible').first().waitFor();
  await open('/school/makarychev8/#number/1076');
  const alternatives = page.locator('#number-result a').filter({hasText:'Авторская альтернатива'});
  await alternatives.first().waitFor();
  assert.equal(await alternatives.count(),2);
  assert.match(await page.locator('#number-result').innerText(), /Исходное упражнение остаётся в книге/);
  const links = await alternatives.evaluateAll(els => els.map(e => e.hash));
  assert.deepEqual(links,['#lesson/p42/43','#lesson/p42/44']);
  for (const hash of links) {
    await open('/school/makarychev8/'+hash);
    await page.waitForFunction(h => location.hash === h &&
      document.querySelector('#problem .source-note')?.textContent.includes('Авторская альтернатива'), hash);
    assert.match(await page.locator('#problem .source-note').innerText(),
      /^Авторская альтернатива к (?:месту )?№ 1076, с\. 238 · своё условие и данные$/);
  }
  await open('/school/index.html?course=vilenkin6#v6-unit/22');
  assert.match(await page.locator('#main h1').innerText(),/симметри/i);
  assert.match(await page.locator('#main').innerText(),/142/);
  mark(report.books.vilenkin6.points[21],'opened',width);

  // The URL must win over the other section selected within this session.
  for (const id of ['merzlyak5-2022','merzlyak6-2022','merzlyak7-2022','source-64','merzlyak9-2022','nikolsky11-2022']) {
    const b = report.books[id];
    const sample = b.points.filter(t => width === 1280 || t.id === 44 || t.id === '4.1' || t.id === 20);
    await open(sample[0].url);
    for (const t of sample) {
      await page.evaluate(hash => {location.hash=hash;}, new URL(t.url,base).hash);
      await page.waitForFunction(title => document.querySelector('.topic-title')?.textContent.includes(title),t.title);
      const lesson = await page.evaluate(() => ({
        page: document.querySelector('.crumbs').textContent, question: document.querySelector('#question')?.innerText,
        worksheet:document.querySelector('#worksheet h1')?.textContent
      }));
      assert(lesson.page.includes('с. '+t.page), t.url);
      assert(lesson.question && lesson.worksheet?.includes(t.title), t.url);
      mark(t,'opened',width);
    }
    await page.emulateMedia({media:'print'});
    assert(await page.locator('#worksheet').isVisible());
    mark(sample.at(-1),'print',width);
    await page.emulateMedia({media:'screen'});
  }
  assert.deepEqual(errors,[]);
  console.error('BOOK_ROUTES_OK',width);
  await page.close();
}
(async()=>{
  const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {});
  try {
    for (const width of [320,390,768,1280]) await journey(browser,width);
    if (process.argv.includes('--json')) console.log(JSON.stringify(report,null,2));
  } finally { await browser.close(); }
})().catch(err => {console.error(err);process.exitCode=1;});
