'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const intro = '/trainers/prosto-procenty-6.html';
const steps = '/learning/grade6-percent-proportions/index.html';
const apply = '/trainers/percent-proportion-word-problems-6.html';
const alone = '/learning/grade6-percent-proportions/practice.html';

module.exports = async function schoolRoutes(browser, origin, out) {
 for (const [width,height] of [[320,700],[390,844],[768,940],[1280,890]]) {
  const errors=[];
  const context=await browser.newContext({
    viewport:{width,height}, reducedMotion:'reduce', hasTouch:width<600, isMobile:width<600
  });
  await context.route('**/*', route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
  const tab=await context.newPage();
  tab.on('pageerror',error=>errors.push(String(error)));
  tab.setDefaultTimeout(7500);
  async function check(tag) {
    const metrics=await tab.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth}));
    console.log('School search',tag,width,metrics);
    await tab.screenshot({path:path.join(out,'school-'+tag+'-'+width+'.png'),animations:'disabled'});

    assert.ok(metrics.scroll<=width+1 && metrics.viewport<=width+1,tag+' '+width+' overflow');
    assert.deepEqual(errors,[],tag);
  }
  async function hrefs(locator) {return locator.evaluateAll(items=>items.map(x=>x.getAttribute('href')));}
  try {
    await tab.goto(origin+'/');
    const field=tab.locator('#mx-school-query');
    await field.waitFor();
    assert.deepEqual(await hrefs(tab.locator('#vybor .mx-doors > a:visible')),
      ['/catalog/?view=school','/catalog/?view=exam','/pedagogam/']);
    await check('home');
    async function checkMenu(){
      if (width>760) return;
      const menu=tab.locator('.mx-menu-toggle');
      await menu.click();
      const nav=tab.locator('header .site-nav');
      assert.equal(await nav.isVisible(),true);
      assert.ok(await nav.locator('a').count()>=4);
      await nav.locator('a').first().press('Escape');
      assert.equal(await nav.locator('a[href="/"]').isVisible(),false);
      if (await tab.locator('body[data-mx-school="home"]').count()) {
        assert.equal(await nav.locator('a[href="/pedagogam/"]').isVisible(),true);
        assert.equal(await nav.locator('a[href="/trainers/"]').isVisible(),true);
      }
      assert.equal(await menu.evaluate(e=>document.activeElement===e),true);
    }
    await checkMenu();
    await field.fill('проценты 6 класс');
    await field.press('Enter');
    const match=tab.locator('#mx-school-answer');
    assert.deepEqual(await hrefs(match.locator('a')),[intro,steps,apply]);
    await check('search');
    await match.locator('.mx-choice').first().click();
    assert.equal((await hrefs(match.locator('a')))[0],alone);
    await match.press('Escape');
    assert.equal(await field.inputValue(),'');
    assert.equal(await match.isVisible(),false);
    await field.fill('как войти в кабинет');
    await field.press('Enter');
    const cabinet=match.locator('a');
    assert.deepEqual(await hrefs(cabinet),['https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route']);
    assert.equal(await cabinet.getAttribute('target'),'_blank');
    assert.equal(await cabinet.getAttribute('rel'),'noopener noreferrer');
    await field.fill('мой PIN 1234');
    await field.press('Enter');
    assert.equal(await field.inputValue(),'');
    assert.equal(await match.isVisible(),false);
    await tab.locator('#home-title[href="#laboratoriya"]').click();
    await tab.locator('#sample-action').click();
    const sixths=tab.locator('.mx-sixths');
    await sixths.locator('button').nth(1).click();
    assert.match(await sixths.locator('[role=status]').innerText(),/короче/);
    await sixths.locator('button').nth(3).click();
    assert.match(await sixths.locator('[role=status]').innerText(),/середину/);
    await sixths.locator('button').nth(2).click();
    assert.equal(await sixths.locator('.mx-filled').count(),3);
    assert.match(await sixths.locator('[role=status]').innerText(),/совпали/);
    assert.ok((await sixths.locator('a').getAttribute('href')).endsWith('fraction-studio.html#ribbon-play'));
    await check('sixths');
    await tab.goto(origin+'/#procenty');
    await tab.locator('#procenty .mx-recommend').waitFor();
    const paths=await hrefs(tab.locator('#procenty a'));
    for (const url of [intro,steps,apply,alone]) assert.equal(paths.filter(p=>p===url).length,1,url);
    assert.equal(await tab.locator('#procenty [data-open-page]').count(),1);
    await tab.goto(origin+'/trainers/');
    await checkMenu();
    const search=tab.locator('#search');
    await search.fill('проценты 6 класс');
    await tab.locator('.mx-picks:visible').waitFor();
    assert.deepEqual(await hrefs(tab.locator('.mx-picks a')),[intro,steps,apply]);
    assert.ok(await tab.locator('#catalog [data-lesson]:visible').count()>0);
    await check('catalog');
    if (width<=600) {
      const picks=await tab.locator('.mx-picks').boundingBox();
      const launcher=await tab.locator('#maxexam-public-assistant .launcher').boundingBox();
      assert.ok(picks.y+picks.height<=launcher.y,'keep results above the launcher');
    }
    await tab.locator('#chips .chip').nth(1).click();
    await tab.waitForTimeout(200);
    assert.equal(await tab.locator('.mx-picks').isVisible(),false);
    await search.press('Escape');
    assert.equal(await search.inputValue(),'');
    const cards=tab.locator('#catalog [data-card]');
    assert.equal(await cards.count(),68);
    assert.equal(await tab.locator('#college').isVisible(),false);
    const schoolCards=await tab.locator('#catalog [data-card]:visible h3').allTextContents();
    assert.equal(schoolCards.length,64);
    assert.ok(schoolCards.includes('МЦКО по математике · 4–11 классы'));
    assert.equal(schoolCards.some(title=>/колледж/i.test(title)),false);
    await tab.locator('#chips .chip[data-filter="Дополнительно"]').click();
    const extraCards=await tab.locator('#catalog [data-card]:visible h3').allTextContents();
    assert.equal(extraCards.length,4);
    assert.deepEqual([...schoolCards,...extraCards].sort(),(await cards.locator('h3').allTextContents()).sort());
    await search.press('Escape');
    assert.equal(await tab.locator('#college').isVisible(),false);
    await tab.goto(origin+'/trainers/#college');
    await tab.locator('#college:visible').waitFor();
    assert.equal(await tab.locator('#catalog [data-card]:visible').count(),4);
    await tab.goto(origin+'/trainers/');
    await tab.locator('#college').waitFor({state:'hidden'});
    await search.fill('графики');
    assert.equal(await tab.locator('#college:visible').count(),0);
    await search.fill('ыыыыыыы');
    await tab.locator('#empty:visible').waitFor();
    await tab.locator('#catalog-reset').click();
    assert.equal(await search.inputValue(),'');
    await tab.goto(origin+'/courses/');
    await checkMenu();
    await tab.locator('.mx-grade button').filter({hasText:/^8$/}).click();
    assert.ok((await hrefs(tab.locator('#mx-grade-resources a'))).includes('/school/makarychev8/'));
    await tab.locator('.mx-grade button').filter({hasText:/^9$/}).click();
    assert.ok((await hrefs(tab.locator('#mx-grade-resources a'))).includes('/trainers/oge-course/'));
    await tab.locator('.mx-grade button').filter({hasText:/10/}).click();
    assert.ok((await hrefs(tab.locator('#mx-grade-resources a'))).includes('/school/alimov10-11/'));
    await check('courses');
    await tab.goto(origin+'/foundations/');
    await field.fill('делить уголком'); await field.press('Enter');
    assert.ok((await hrefs(match.locator('a')))[0].includes('long-division'));
    await check('basics');
    for(const [page,query,first] of [
      ['pedagogam','Рабочий лист по процентам','/pedagogam/materialy/procenty/'],
      ['vpr','ВПР 7 класс базовый уровень','/trainers/vpr-math/index.html?route=g7'],
      ['topics','Площадь трапеции','/geometry-course/atlas/area-trapezoid.html']
    ]){
      await tab.goto(origin+'/'+page+'/');
      await field.fill(query);
      await field.press('Enter');
      assert.equal((await hrefs(match.locator('a')))[0],first,page);
      await check(page);
    }
    if (width===320 || width===1280) {
      for (const [id,title] of [['both','Неизвестное'],['brackets','Скобки'],['fractions','Дробные'],['rational','запретные'],['identity','корень'],['quadratic','Квадратное']]) {
        await tab.goto(origin+'/equations/#'+id);
        await tab.locator('#app h1').filter({hasText:title}).waitFor();
      }
      await tab.goto(origin+'/grade7/geometry-rebuild/#lesson-grade7-r-point-membership');
      await tab.locator('#lesson-grade7-r-point-membership a[href*="practice=1"]').waitFor();
    }
    await tab.goto(origin+'/topics/procenty/');
    await tab.locator('.practice-panel .mx-recommend').waitFor();
    assert.ok((await hrefs(tab.locator('.practice-panel .mx-recommend a'))).includes(steps));
    await check('percent');
    if (width===320 || width===1280) {
      for (const path of [intro,steps,apply,alone,'/trainers/proportions-percent-route-6.html']) {
        const response=await tab.goto(origin+path);
        assert.equal(response.status(),200,path);
        assert.ok((await tab.locator('body').innerText()).trim().length>100,path);
        if (!path.startsWith('/trainers/')) {
          assert.equal(await tab.locator('#maxexam-public-assistant').count(),0);
          continue;
        }
        const widget=tab.locator('#maxexam-public-assistant');
        await widget.locator('.launcher').click();
        await widget.locator('textarea').fill('проценты');
        await widget.locator('textarea').press('Enter');
        assert.deepEqual(await hrefs(widget.locator('.navigator').last().locator('a')),[intro,steps,apply]);
        if (path===intro) await check('dialog');
        await widget.locator('textarea').press('Escape');
      }
    }
    assert.deepEqual(errors,[]);
    console.log('SCHOOL_ENTRANCES_OK',width);
  } finally { await context.close(); }
 }
 await require('./public-navigator-paths.browser.cjs')(browser,origin,out);
 await require('./public-navigator-percent.browser.cjs')(browser,origin,out);
};
