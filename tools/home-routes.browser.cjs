'use strict';
// node tools/home-routes.browser.cjs — serve only local files, including the new course.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'..');
const origin='https://mathexam.space';

async function run(browser,width) {
  const ctx=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  // Force the parser to yield after the menu, before the mission HTML exists.
  // A single-chunk local response can otherwise hide a first-load race.
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url());
    if (u.origin!==origin) return route.abort();
    if(u.pathname==='/pause-after-menu.js') {
      return route.fulfill({contentType:'application/javascript',body:
        'document.body.dataset.earlyHeader=String(!!document.querySelector(".mx-menu-toggle")&&!document.querySelector("#mission"))'});
    }
    if(u.pathname==='/') {
      const source=fs.readFileSync(path.join(root,'index.html'),'utf8');
      const anchor='<!-- school-home:hero-start -->';
      return route.fulfill({contentType:'text/html; charset=utf-8',body:source.replace(anchor,
        '<script src="/pause-after-menu.js"></script>'+anchor)});
    }
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      errors.push(u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  try {
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(7000);
    const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
    const click=selector=>p.locator(selector).click();
    const question=()=>p.locator('#task').innerText();
    await p.goto(origin+'/');
    await p.locator('#mx-school-query').waitFor();
    assert.equal(await p.locator('body').getAttribute('data-early-header'),'true');
    if(width<=760){
      await click('.mx-mission-button');
      assert.equal(await p.locator('#mission li:visible').count(),4);
      await click('.mx-mission-button');
      assert.equal(await p.locator('#mission li:visible').count(),0);
    } else assert.equal(await p.locator('#mission li:visible').count(),4);
    const mainMenu=p.locator('.site-header .site-nav.atlas-menu');
    assert.equal(await mainMenu.locator('.atlas-section > a').count(),5);
    for(const href of ['/trainers/','/courses/','#ekzameny','/pedagogam/','/lessons/','https://mathexam-board-ladynata.msk1.amvera.tech/learning/#route']){
      assert.equal(await mainMenu.locator('a[href="'+href+'"]').count(),1,'Preserve '+href);
    }
    const laboratory='#home-title[href="#laboratoriya"]';
    assert.deepEqual(await p.locator('#vybor .mx-doors > a:visible').evaluateAll(items=>items.map(a=>a.getAttribute('href'))),
      ['/catalog/?view=school','/catalog/?view=exam','/pedagogam/']);
    await click(laboratory);
    await p.locator('#laboratoriya').waitFor();
    assert.equal(await p.locator('.choices .picker-card:visible').count(),6);
    const html=fs.readFileSync(path.join(root,'courses/index.html'),'utf8');
    const grades=await p.locator('.find-class a').evaluateAll(a=>a.map(x=>x.hash.slice(1)));
    assert.deepEqual(grades,['class-5','class-6','class-7','class-8','class-9','class-10-11']);
    for(const grade of grades) assert(html.includes('id="'+grade+'"'));
    await fits();
    assert(await p.locator('footer a[href="/topics/metod-arzhenikova/"]').isVisible());
    assert(await p.locator('.fast-courses a[href="/oge/variants/2027/"]').isVisible());
    await click('.choices [href="#ekzameny"]');
    await p.locator('.exam-pick a[href="/oge/"]').waitFor();
    assert(await p.locator('#ekzameny a[href="/oge/variants/2027/"]').isVisible());
    assert.equal(await p.locator('#oge-models').count(),1);
    assert.match(await p.locator('#exam-title').innerText(),/ВПР/);
    assert.deepEqual(await p.locator('.exam-pick a').evaluateAll(a=>a.map(x=>x.pathname)),
      ['/vpr/','/mcko/','/oge/','/ege-baza/','/ege-profil/']);
    await click('#ekzameny .picker-back');
    const planner=p.locator('#vybor a[href="#learning-journey"]');
    assert.equal(await p.locator('#sj-details').isVisible(),false);
    assert.equal(await planner.getAttribute('aria-expanded'),'false');
    assert.equal(await p.locator('.fast-courses .course-row').count(),2);
    assert.equal(await p.locator('#vybor .mx-web-course').count(),0);
    assert.equal(await p.locator('#other-courses a[href="/pedagogam/deepseek/"]').isVisible(),true);
    assert.match(await p.locator('.site-header a[href="/lessons/"]').innerText(),/^Занятия с автором$/);
    await planner.press('Enter');
    await p.locator('#sj-details').waitFor();
    assert.equal(await planner.getAttribute('aria-expanded'),'true');
    assert.equal(await p.locator('#sj-topic option').count(),22);
    assert.equal(await p.locator('#sj-goal option').count(),7);
    await click('.check-choice');
    assert.equal(await p.locator('#sj-probe fieldset:visible').count(),2);
    await click('.check-choice');
    await p.locator('#sj-topic').selectOption('fractions');
    await p.locator('#sj-resources a[href="/route/fractions/"]').waitFor();
    await p.locator('#sj-probe input[name="sj-q0"]').first().check();
    await click('.plan-back');
    await p.locator('#sj-details').waitFor({state:'hidden'});
    assert.match(await planner.innerText(),/дробями/);
    await planner.click();
    await p.locator('#sj-details').waitFor();
    assert.equal(await p.locator('#sj-probe input[name="sj-q0"]').first().isChecked(),true);
    await fits();
    await click(laboratory);
    for (const scene of ['balance','pythagoras','section3d']) {
      await click('.discover-grid a[href*="'+scene+'"]');
      await p.locator('#mx-discover #'+scene+':visible').waitFor();
      await fits();
      await p.goBack();
    }
    await click('.choices [href="#drobi"]');
    await click('#drobi .route-invite');
    const inlineNavigator=async()=>{
      const launcher=p.locator('header [data-school-navigator] .launcher');
      await launcher.waitFor();
      assert.equal(await p.locator('#maxexam-public-assistant').count(),1);
      assert.equal(await launcher.evaluate(el=>getComputedStyle(el).position),'static');
      assert(await launcher.evaluate(el=>el.getBoundingClientRect().bottom <= document.querySelector('main').getBoundingClientRect().top));
      await launcher.click();
      const ask=p.locator('#maxexam-public-assistant textarea');
      await ask.waitFor();
      await ask.press('Escape');
      assert(!await ask.isVisible());
      await fits();
    };
    await inlineNavigator();
    const solve=async(...values)=>{
      const fields=p.locator('#work input');
      assert.equal(await fields.count(),values.length);
      for(const [i,x] of values.entries())await fields.nth(i).fill(String(x));
      await click('#check');
      await fits();
    };
    await solve(2,10);
    await click('#guide');
    await solve(24);
    assert.match(await p.locator('#notice').innerText(),/меньш/);
    await click('#times');
    await solve(6);
    assert.match(await p.locator('#notice').innerText(),/прибавь/);
    await solve(8);
    await p.reload();
    await solve(12);
    await solve(12);
    await solve();
    await solve(12);
    await solve(3,2);
    assert.match(await question(),/Вернись/);
    await solve(5,12);
    await click('#next');
    assert.match(await question(),/самостоятельно/);
    await solve(7,18);
    assert.match(await question(),/решён самостоятельно/);
    await click('footer [href="/privacy/"]');
    await p.locator('#practice').waitFor();
    await inlineNavigator();
    await fits();
    for(const [path,menu] of [['oge-course','.site-header .site-nav'],['oge-basics','nav.oge-wayfinding']]){
      for(const edition of ['', '?edition=79']){
        const page=origin+'/trainers/'+path+'/';
        await p.goto(page+edition);
        const overview=p.locator(menu).getByRole('link',{name:'Обзор ОГЭ',exact:true});
        await overview.waitFor();
        assert.equal(await overview.getAttribute('href'),'/oge/'+edition);
        await fits();
        await overview.press('Enter');
        await p.waitForURL(origin+'/oge/'+edition);
        assert.equal(await p.locator('h1').first().innerText(),'ОГЭ по математике');
      }
      await p.goto(origin+'/trainers/'+path+'/?board=1');
      assert.equal(await p.locator(menu).getByText('Обзор ОГЭ',{exact:true}).count(),0);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS home, courses, exams, gallery, support and transfer, privacy',width);
  } finally {await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch();
  try {for(const width of [320,390,768,1280]) await run(browser,width);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
