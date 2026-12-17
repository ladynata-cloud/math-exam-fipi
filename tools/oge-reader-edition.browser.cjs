'use strict';
// Follow the selected numbering from the course, through real book lessons, and back.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const index = '/books/oge-links.html';
const registry = require('../docs/reports/oge-published-20261118-links.json').rows;
const internal = registry.filter(r => r.kind !== 'external');
assert.equal(internal.length, 75);

async function check(browser, width) {
  const page = await browser.newPage({viewport: {width,height:748}, serviceWorkers:'block', reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.context().route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = path.resolve(root,'.'+url.pathname,url.pathname.endsWith('/')?'index.html':'');
    if (!file.startsWith(root+path.sep) || !fs.existsSync(file)) {
      if (['document','script','stylesheet'].includes(route.request().resourceType())) errors.push(url.pathname);
      return route.fulfill({status:404});
    }
    return route.fulfill({path:file});
  });
  const visit = url => page.goto(origin+url);
  const href = async (selector, expected) => assert.equal(await page.locator(selector).evaluate(a=>a.href),origin+expected,selector);
  const within = async selector => assert(await page.locator(selector).evaluate(e=>{
    const box=e.getBoundingClientRect();
    return box.width>0 && box.left>=-1 && box.right<=innerWidth+1;
  }),selector+' at '+width);
  const follow = async (selector,destination) => {
    await href(selector,destination);
    await page.locator(selector).click();
    await page.waitForURL(origin+destination);
  };
  await visit(index+'?edition=79&token=ignore#find-topic');
  for (const edition of ['79','75','79']) {
    await page.selectOption('#book-edition',edition);
    const urls = await page.locator('article[data-lesson] a.go').evaluateAll(links=>links.map(a=>a.href).sort());
    assert.deepEqual(urls,internal.map(r=>{
      const u=new URL(r.recommended);
      if(edition==='79')u.searchParams.set('edition','79');
      return u.href;
    }).sort());
    assert.equal(await page.locator('.routes article:not([data-lesson]) a.go').evaluate(a=>a.href),
      registry.find(r=>r.kind==='external').printed);
    assert.equal(await page.locator('article a.old[href*="edition"]').count(),0);
    for (const [id,p] of [['d03',63],['d01',65]]) {
      const n=p+(edition==='79'?1:0);
      await href('article[data-lesson="'+id+'"] a.short','/books/oge-practice/?edition='+edition+'&t='+id+'&p='+n);
    }
  }
  for (const [n,url] of [[31,'oge-task7-number-line'],[13,'oge-basics/negative-number-line'],[11,'oge-basics/negative-number-line']]) {
    await page.fill('#book-query',String(n));
    await href('article[data-lesson="40"] a.go','/trainers/'+url+'.html?edition=79');
  }
  for (const [id,slug,n] of [['06','land-plots',23],['12','tariffs',26]]) {
    const base='/trainers/oge-1-5-trainers/practice-1-5-'+slug+'.html';
    await visit(base+'?edition=79');
    await page.waitForURL(origin+base+'?v=1&edition=79');
    await page.getByRole('button',{name:'Новый вариант',exact:true}).click();
    await page.waitForURL(origin+base+'?v=2&edition=79');
    await page.reload();
    await page.waitForURL(origin+base+'?v=2&edition=79');
    await href('[data-oge-reader-path] a.lesson','/books/oge-practice/?edition=79&t='+id+'&p='+n);
    await visit(base+'?v=3');
    await page.waitForURL(origin+base+'?v=3');
    await href('[data-oge-reader-path] a.lesson','/books/oge-practice/?edition=75&t='+id+'&p='+n);
  }
  for (const hub of ['/oge/', '/trainers/oge-course/']) {
    await visit(hub+'?edition=79#all-topics');
    if (hub==='/trainers/oge-course/') await page.locator('#book-readers > summary').click();
    const selector=page.locator('.oge-reader select[name="edition"], #oge-reader-edition');
    assert.equal(await selector.inputValue(),'79');
    for (const edition of ['79','75','79']) {
      await selector.selectOption(edition);
      const links=await page.locator('#all-topics a[data-oge-topic]').evaluateAll(links=>links.map(a=>new URL(a.href).search));
      assert.equal(links.length,25);
      if(hub==='/oge/'){
        await page.locator('#planimetry').waitFor({state:'attached'});
        const suffix=edition==='79'?'?edition=79':'';
        await href('#all-topics .section-intro > a','/trainers/oge-course/'+suffix);
        const lessons=await page.locator('#planimetry a[href^="/trainers/"]').evaluateAll(links=>links.filter(a=>!a.hash).map(a=>a.search));
        assert.equal(lessons.length,8);
        assert(lessons.every(q=>q===suffix));
      }
      assert(links.every(q=>q===(edition==='79'?'?edition=79':'')),hub+' '+edition);
      const basicsLinks=await page.locator('a[href^="/oge/skills/?topic=base"]').evaluateAll(list=>list.map(a=>a.search));
      assert(basicsLinks.length && basicsLinks.every(q=>q===('?topic=base'+(edition==='79'?'&edition=79':''))));
    }
    if (hub==='/oge/') {
      await follow('#all-topics a[data-oge-topic="25"]','/trainers/oge-task25-geometry.html?edition=79');
      await href('[data-oge-reader-path] a.lesson','/books/oge-practice/?edition=79&t=d01&p=66');
      await href('[data-oge-reader-path] a.full','/oge/?edition=79#all-topics');
    } else {
      await href('.reader-index',index+'?edition=79#find-topic');
      await follow('#all-topics a[data-oge-topic="1"]','/trainers/oge-1-5-trainers/practice-1-5-map.html?edition=79');
      await href('[data-oge-reader-path] a[href*="diagnostic"]','/trainers/oge-1-5-trainers/practice-1-5-entry-diagnostic-2026.html?edition=79');
    }
  }
  // Follow native links after leaving the course, including an exercise
  // mode switch. Only the selected numbering can come from the source.
  const basics='/trainers/oge-basics/';
  await visit(basics+'percentages/?edition=79&token=ignore');
  assert.equal(await page.locator('#map a.item[href*="edition=79"]').count(),6);
  await follow('#map a.item:first-child',basics+'percentages/percent-meaning.html?edition=79');
  await href('[data-oge-reader-path] a.lesson','/books/oge-practice/?edition=79&t=46&p=12');
  await visit(basics+'percentages/?edition=75');
  await href('#map a.item:first-child',basics+'percentages/percent-meaning.html');
  const division=basics+'multiplication-division/';
  const estimate=division+'quotient-estimate.html';
  await visit(estimate+'?edition=79');
  await follow('#estimate-hundreds',estimate+'?round=hundreds&edition=79');
  await href('[data-oge-book-entry] a[href*="t=d05&p=13"]','/books/oge-practice/?edition=79&t=d05&p=13');
  await href('.rounding-preparation a[href*="place=2"]','/trainers/rounding-stepwise.html?place=2&from=division&edition=79');
  await follow('#estimate-tens',estimate+'?edition=79');
  await visit(division+'division-path.html?edition=79');
  await href('#skill-quotient-estimate a',estimate+'?edition=79');
  await visit('/trainers/oge-task25-geometry.html?edition=79');
  await page.locator('[data-oge-reader-path] button').click();
  await follow('[data-oge-reader-path] a[href*="/oge/skills/"]','/oge/skills/?topic=n25&edition=79');
  await page.reload();
  await href('[data-skill-link="course"]','/trainers/oge-course/?edition=79');
  await follow('[data-skill-link="trainer"]','/trainers/oge-task25-geometry.html?edition=79');
  await href('[data-oge-reader-path] a.lesson','/books/oge-practice/?edition=79&t=d01&p=66');
  const cases = [
    ['d01',65,66,'/geometry-course/atlas/chords-tangent.html','/trainers/oge-task25-geometry.html',['8','12','24']],
    ['d03',63,64,'/geometry-course/trainers/ch2-p1-t3-proof-sas.html','/trainers/oge-task24-proofs.html',['7','11','16']],
    ['d02',51,51,'/geometry-course/atlas/inscribed.html','/trainers/oge-task16-circle.html',['63','77','106']]
  ];
  for (const [id,printed,pdf,direct,full,answers] of cases) {
    await visit(direct);
    const select=page.locator('.bk-course select');
    await within('.bk-return a');
    await within('.bk-course select');
    assert.equal(await select.inputValue(),'75');
    await href('.bk-return a',index+'?edition=75&p='+printed+'#find-topic');
    await page.locator('#oge-book-step summary').click();
    if (id==='d01') await page.locator('.bk-controls input').fill('13');
    for (const value of ['79','75','79']) {
      await select.selectOption(value);
      const n=value==='79'?pdf:printed;
      await href('.bk-return a',index+'?edition='+value+'&p='+n+'#find-topic');
      await href('.bk-links a:nth-child(2)', full+(value==='79'?'?edition=79':''));
      assert((await page.locator('#oge-book-step summary b').innerText()).endsWith('с. '+n));
      if (id==='d01') assert.equal(await page.locator('.bk-controls input').inputValue(),'13');
    }
    if (id==='d01') {
      await page.locator('.bk-controls input').press('Enter');
      assert.equal(await page.locator('.bk-feedback').getAttribute('data-state'),'right');
    }
    await follow('.bk-links a:first-child','/books/oge-practice/?edition=79&t='+id+'&p='+pdf);
    await href('#course',direct+'?edition=79');
    const target=full+'?edition=79'+(id==='d03'?'#sas':'');
    await href('#deep',target);
    await href('#back',index+'?edition=79&p='+pdf+'#find-topic');
    for(const [i,answer] of answers.entries()){
      await page.fill('#answer',answer);
      await page.press('#answer','Enter');
      if(i<2) await page.click('#next');
    }
    await href('#course',target);
    const [lesson] = await Promise.all([page.waitForEvent('popup'), page.click('#course')]);
    await lesson.waitForURL(origin+target);
    assert.equal(await lesson.locator('[data-oge-reader-path] a.lesson').getAttribute('href'),'/books/oge-practice/?edition=79&t='+id+'&p='+pdf);
    assert.equal(await lesson.locator('[data-oge-reader-path] a[href*="oge-links.html"]').getAttribute('href'),index+'?edition=79&p='+pdf+'#find-topic');
    assert.equal(await lesson.locator('nav.oge-wayfinding a').first().getAttribute('href'),'/trainers/oge-course/?edition=79');
    await lesson.close();
  }
  for (const query of ['edition=75','edition=79&board=1','edition=79&embed=1','edition=79&edition=75']) {
    await visit('/oge/skills/?topic=n25&'+query);
    await href('[data-skill-link="course"]','/trainers/oge-course/');
    await href('[data-skill-link="trainer"]','/trainers/oge-task25-geometry.html');
  }
  await visit('/trainers/oge-task24-proofs.html?edition=79&board=1');
  assert.equal(await page.locator('[data-oge-reader-path]').count(),0);
  await visit('/trainers/oge-course/?edition=79&room=ignore');
  await href('#all-topics a[data-oge-topic="25"]','/trainers/oge-task25-geometry.html');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('READER_EDITION_OK',width);
}
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
  try { for(const width of [320,390,1280]) await check(browser,width); }
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
