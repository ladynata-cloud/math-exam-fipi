'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const journey=require('../learning/school-journey.js');
const detourKey='mathExam.schoolJourney.detour.v1';
async function checkDetours(browser,origin,width){
  const context=await browser.newContext({viewport:{width,height:820},reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const plan=origin+'/#learning-journey';
    const goal=page.locator('#sj-goal'),topic=page.locator('#sj-topic');
    const primary=page.locator('#sj-resources > li:first-child > a'),back=page.locator('#sj-target button');
    const record=()=>page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),detourKey);
    await page.goto(plan);
    const cases=journey.goals.flatMap(g=>g.path.flatMap(from=>journey.find(from).before
      .filter(id=>!g.path.includes(id)).map(id=>[g.id,from,id])));
    assert.equal(cases.length,6);
    for(const [area,from,id] of cases){
      await goal.selectOption(area);
      await topic.selectOption(from);
      const lesson=await primary.getAttribute('href');
      await page.locator('#sj-before').getByRole('button',{name:journey.find(id).title,exact:true}).click();
      const label='Вернуться к теме «'+journey.find(from).title+'»';
      assert.equal(await back.innerText(),label);
      assert.deepEqual(await record(),{goal:area,node:id,from});
      const practice=await primary.getAttribute('href');
      await primary.click();
      await page.waitForURL(origin+practice);
      await page.locator('#mx-school-return').getByRole('link',{name:/К плану занятий/}).click();
      await page.waitForURL(plan);
      assert.equal(await back.innerText(),label);
      await page.reload();
      assert.equal(await back.innerText(),label);
      assert.equal(await topic.inputValue(),id);
      assert.equal(await primary.getAttribute('href'),practice);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await back.press('Enter');
      assert.equal(await goal.inputValue(),area);
      assert.equal(await topic.inputValue(),from);
      assert.equal(await primary.getAttribute('href'),lesson);
      assert.equal(await record(),null);
    }
    // Review another prerequisite without losing the last in-plan lesson.
    await goal.selectOption('algebra');
    await topic.selectOption('fractions');
    await topic.selectOption('divisibility');
    await page.reload();
    await topic.selectOption('multiply');
    assert.deepEqual(await record(),{goal:'algebra',node:'multiply',from:'fractions'});
    const second=await context.newPage();
    await second.goto(plan);
    assert.equal(await second.locator('#sj-topic').inputValue(),'multiply');
    assert.match(await second.locator('#sj-target button').innerText(),/К началу плана/);
    await second.close();
    await goal.selectOption('geometry');
    assert.equal(await record(),null);
    await topic.selectOption('ratio');
    for(const bad of ['{','{"goal":"algebra","node":"ratio","from":"fractions"}',
        '{"goal":"geometry","node":"place","from":"proof"}','{"goal":"geometry","node":"ratio","from":"fractions"}']){
      await page.evaluate(([k,v])=>sessionStorage.setItem(k,v),[detourKey,bad]);
      await page.reload();
      assert.match(await back.innerText(),/К началу плана/);
    }
    await page.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('blocked','SecurityError')}}));
    await page.reload();
    assert.match(await back.innerText(),/К началу плана/);
    await topic.selectOption('proof');
    await topic.selectOption('ratio');
    await back.click();
    assert.equal(await topic.inputValue(),'proof');
    assert.deepEqual(errors,[]);
    console.log('SCHOOL_PLAN_DETOURS_PASS',width,cases.length);
  }finally{await context.close();}
}
(async()=>{
  const server=http.createServer((req,res)=>{
    try{
      const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\//,'');
      let file=path.resolve(root,name);if(!file.startsWith(root+path.sep)&&file!==root)throw Error('path');
      if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
      const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'};
      res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
    }catch(_){res.statusCode=404;res.end('not found');}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
  try{
    browser=await chromium.launch({headless:true});const origin='http://127.0.0.1:'+server.address().port;
    for(const width of [320,1280])await checkDetours(browser,origin,width);
    for(const width of [320,390,1280]){
      const context=await browser.newContext({viewport:{width,height:900}});
      await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
      const page=await context.newPage();await page.goto(origin+'/');await page.locator('#vybor a[href="#learning-journey"]').click();await page.locator('#sj-details').waitFor({state:'visible'});
      assert.equal(await page.locator('#vybor .mx-doors > a:visible').count(),3);
      const lab = page.locator('#home-title[href="#laboratoriya"]');
      // Protect the legacy showcase contract as well as progressive enhancement.
      const direct=['/foundations/','/equations/linear-pilot/','/geometry-course/','/courses/','/oge/','/ege-baza/','/ege-profil/'];
      assert(await page.locator('#sj-fallback').isVisible(),'static course links remain visible after enhancement');
      for(const href of direct)assert(await page.locator('#sj-fallback a[href="'+href+'"]').isVisible(),href);
      // The first copy can belong to a collapsed menu or a specific topic.
      // Verify that exact link in its own view, in addition to the always
      // visible quick links above. Use only the controls a pupil can use.
      const menu=page.locator('.mx-menu-toggle[aria-controls="mx-sections"]');
      for(const href of ['/trainers/',...direct]){
        const first=page.locator('a[href="'+href+'"]').first();
        const topic=href==='/equations/linear-pilot/';
        const compactMenu=href!=='/trainers/' && await menu.isVisible() && await first.evaluate(a=>!!a.closest('#mx-sections'));
        if(topic) {
          await lab.click();
          await page.locator('.picker-card[href="#uravneniya"]').click();
        }
        if(compactMenu)await menu.click();
        const panel=await first.evaluate(a=>a.closest('.atlas-panel')?.id);
        if(panel)await page.locator('[aria-controls="'+panel+'"]').click();
        assert(await first.isVisible(),'first course link '+href);
        if(panel)await first.press('Escape');
        if(compactMenu)await menu.click();
        if(topic)await page.locator('#uravneniya .picker-back').click();
      }
      await lab.click();
      await page.locator('.picker-card[href="#geometriya"]').click();
      await page.locator('#geometriya a[href="/geometry-memory/"]').click();
      await page.waitForURL(origin+'/geometry-memory/');
      await page.locator('[data-do="reveal"]').click();
      assert(await page.locator('p.answer').isVisible(),'recall and reveal from the home picker');
      await page.goBack();
      await page.locator('#geometriya .picker-back').click();
      await page.locator('#home-title').waitFor({state:'visible'});
      for(const href of direct)assert(await page.locator('#sj-fallback a[href="'+href+'"]').isVisible(),'quick links after recall '+href);
      await page.locator('#vybor a[href="#learning-journey"]').click();
      await page.locator('#sj-details').waitFor({state:'visible'});
      await page.evaluate(()=>localStorage.setItem('unrelated-existing-trainer','keep'));
      await page.locator('#sj-goal').selectOption('algebra');
      assert.equal(await page.locator('#sj-topic').inputValue(),'linear');
      await page.locator('#sj-probe button[type=submit]').click();
      assert.match(await page.locator('#sj-result').innerText(),/Выберите ответ/);
      await page.locator('input[name=sj-q0][value="2"]').check();
      await page.locator('input[name=sj-q1][value="0"]').check();
      await page.locator('#sj-probe button[type=submit]').click();
      assert.match(await page.locator('#sj-result').innerText(),/Обе пробы верны/);
      assert.match(await page.locator('#sj-result').innerText(),/ещё не подтверждение/);
      assert.match(await page.locator('#sj-result').innerText(),/не является новой самостоятельной проверкой/);
      assert(await page.locator('#sj-probe button[type=submit]').isDisabled());
      assert(await page.locator('input[name=sj-q0][value="2"]').isDisabled());
      const revealed=await page.locator('#sj-result').innerText();
      await page.locator('#sj-probe').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
      assert.equal(await page.locator('#sj-result').innerText(),revealed);
      await page.locator('#sj-result button').click();
      assert.equal(await page.locator('#sj-topic').inputValue(),'modeling');
      // A completed explanation must not masquerade as a fresh probe after a topic visit.
      await page.locator('#sj-topic').selectOption('linear');
      assert.match(await page.locator('#sj-probe-note').innerText(),/уже видели разбор/);
      assert.equal(await page.locator('#sj-probe button[type=submit]').innerText(),'Проверить повторение');
      await page.locator('input[name=sj-q0][value="2"]').check();
      await page.locator('input[name=sj-q1][value="0"]').check();
      await page.locator('#sj-probe button[type=submit]').click();
      assert.match(await page.locator('#sj-result').innerText(),/Повторение после разбора/);
      assert.match(await page.locator('#sj-result').innerText(),/не новая самостоятельная проверка/);
      assert(await page.locator('#sj-probe button[type=submit]').isDisabled());
      await page.locator('#sj-topic').selectOption('fractions');
      assert.equal(await page.locator('#sj-probe button[type=submit]').innerText(),'Проверить две задачи');
      await page.locator('#sj-probe button[type=submit]').click();
      assert.match(await page.locator('#sj-result').innerText(),/Выберите ответ/);
      await page.locator('#sj-topic').selectOption('linear');
      await page.locator('#sj-topic').selectOption('fractions');
      assert.equal(await page.locator('#sj-probe button[type=submit]').innerText(),'Проверить две задачи');
      await page.locator('input[name=sj-q0][value="?"]').check();
      await page.locator('input[name=sj-q1][value="?"]').check();
      await page.locator('#sj-probe button[type=submit]').click();
      assert.match(await page.locator('#sj-result').innerText(),/Ответы пока не даны/);
      assert.match(await page.locator('#sj-result').innerText(),/Без ответов нельзя определить/);
      assert.equal(await page.locator('#sj-result li').filter({hasText:'Ответ не дан.'}).count(),2);
      await page.locator('#sj-result button').first().click();
      assert.equal(await page.locator('#sj-topic').inputValue(),'fraction-meaning');
      assert(await page.locator('#sj-resources a[href*="arzhenikov-map"]').count());
      await page.reload();await page.locator('#sj-details').waitFor({state:'visible'});
      assert.equal(await page.locator('#sj-topic').inputValue(),'fraction-meaning');
      assert.equal(await page.evaluate(()=>localStorage.getItem('unrelated-existing-trainer')),'keep');
      assert(await page.locator('#sj-result').isHidden());
      await page.locator('#sj-topic').selectOption('linear');
      await page.locator('input[name=sj-q0][value="2"]').check();
      await page.locator('input[name=sj-q1][value="?"]').check();
      await page.locator('#sj-probe button[type=submit]').click();
      assert.match(await page.locator('#sj-result').innerText(),/Одна проба верна, другая без ответа/i);
      await page.locator('#sj-topic').selectOption('fractions');
      await page.locator('#sj-topic').selectOption('linear');
      await page.locator('input[name=sj-q0][value="0"]').check();
      await page.locator('input[name=sj-q1][value="?"]').check();
      await page.locator('#sj-probe button[type=submit]').click();
      assert.match(await page.locator('#sj-result').innerText(),/Одна проба не совпала, другая без ответа/i);
      assert.equal(await page.locator('#sj-result li').filter({hasText:'Ответ не совпал.'}).count(),1);
      assert.equal(await page.locator('#sj-result li').filter({hasText:'Ответ не дан.'}).count(),1);
      const overflow=await page.locator('#learning-journey').evaluate(e=>e.scrollWidth>e.clientWidth+2);
      assert(!overflow,'route overflow at '+width);
      async function checkLesson(goal, content) {
        if (goal === 'base') {
          assert.equal(await page.title(), 'Площадь прямоугольника и квадрата — формулы и пример · 8 класс · MathExam');
          const lab=page.locator('[data-topic="area-basics"]');
          await lab.getByRole('heading',{name:'Больше места. Больше бумаги?',exact:true}).waitFor({state:'visible'});
          await lab.locator('.research-figure svg').waitFor({state:'visible'});
          const prediction=lab.getByRole('combobox',{name:'Мой прогноз',exact:true});
          await prediction.waitFor({state:'visible'});
          // The compact atlas opens directly on the experiment. The chapter
          // heading is available through the pupil's lesson menu.
          if(width<=640){
            const menu=page.getByRole('button',{name:'Меню урока',exact:true});
            assert.equal(await menu.getAttribute('aria-expanded'),'false');
            assert(await content.isHidden());
            await menu.click();
            assert.equal(await menu.getAttribute('aria-expanded'),'true');
            await content.waitFor({state:'visible'});
            await menu.click();
            assert.equal(await menu.getAttribute('aria-expanded'),'false');
            assert(await content.isHidden());
            assert(await prediction.isVisible());
            return;
          }
        }
        await content.waitFor({state:'visible'});
      }
      for(const [goal,href,content] of [
        ['school','/geometry-course/textbook/#atanasyan-7-9-main-1-part-1',page.locator('h1').filter({hasText:/К задаче №1/})],
        ['base','/geometry-course/atlas/area-basics.html',page.locator('h1').filter({hasText:'Площадь прямоугольника и квадрата 8 класс · Глава VII'})],
        ['profile','/ege-profil/trainers/planimetry-yashchenko-t1.html?skills=1',page.locator('dialog[data-profile-skill-dialog][open]').getByText('Раздели сторону в заданном отношении',{exact:true})]
      ]){
        await page.locator('#sj-goal').selectOption(goal);
        await page.locator('#sj-topic').selectOption('geometry');
        const recommendation=page.locator('#sj-resources > li > a');
        assert.equal(await recommendation.count(),1);
        assert.equal(await recommendation.getAttribute('href'),href);
        const extra=page.locator('#sj-resources details').filter({has:page.locator('a[href="/school-discovery/grid-area.html"]')});
        await extra.locator('summary').click();
        assert(await extra.locator('a[href="/school-discovery/grid-area.html"]').isVisible());
        await extra.locator('summary').click();
        await recommendation.click();
        await page.waitForURL(origin+href);
        await checkLesson(goal, content);
        const returnToPlan=page.locator('#mx-school-return').getByRole('link',{name:/К плану занятий/});
        await returnToPlan.click();
        await page.waitForURL(origin+'/#learning-journey');
        await page.locator('#sj-details').waitFor({state:'visible'});
        assert.equal(await page.locator('#sj-goal').inputValue(),goal);
        assert.equal(await page.locator('#sj-topic').inputValue(),'geometry');
        const atlas=origin+'/school-discovery/atlas/#area/'+goal+'/skill/geometry';
        await page.goto(atlas);
        const launch=page.locator('.launch');
        assert.equal(await launch.getAttribute('href'),href);
        await launch.click();
        await page.waitForURL(origin+href);
        await checkLesson(goal, content);
        await page.goBack();
        await page.waitForURL(atlas);
        await launch.waitFor({state:'visible'});
        await page.goto(origin+'/#learning-journey');
      }
      const directProfile=await context.newPage();
      await directProfile.goto(origin+'/ege-profil/trainers/planimetry-yashchenko-t1.html?skills=1');
      await directProfile.locator('dialog[data-profile-skill-dialog][open]').waitFor({state:'visible'});
      assert.equal(await directProfile.locator('#mx-school-return').count(),0);
      await directProfile.close();
      await context.close();
    }
    const staticContext=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});
    await staticContext.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    const staticPage=await staticContext.newPage();await staticPage.goto(origin+'/');
    assert(await staticPage.locator('#sj-details').isHidden());
    for(const href of ['/foundations/','/equations/linear-pilot/','/geometry-course/','/courses/','/oge/','/ege-baza/','/ege-profil/']){
      assert(await staticPage.locator('#sj-fallback a[href="'+href+'"]').isVisible(),'no-JS shortcut '+href);
    }
    await staticContext.close();
    const context=await browser.newContext();
    await context.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}}));
    const page=await context.newPage();await page.goto(origin+'/');await page.locator('#vybor a[href="#learning-journey"]').click();await page.locator('#sj-details').waitFor({state:'visible'});
    assert.match(await page.locator('#sj-storage').innerText(),/не разрешил/);
    await page.locator('#sj-topic').selectOption('linear');assert(await page.locator('#sj-probe').isVisible());
    await context.close();
    // Actual same-origin two-tab storage, failure limited to the selection key.
    const pair=await browser.newContext();
    try{
      await pair.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
      const key='mathExam.schoolJourney.selection.v1';
      const first=await pair.newPage();
      await first.goto(origin+'/#learning-journey');await first.locator('#sj-details').waitFor({state:'visible'});
      const seed=JSON.stringify({goal:'algebra',node:'linear'});
      await first.evaluate(({key,seed})=>{localStorage.setItem(key,seed);localStorage.setItem('sj-synthetic-legacy','keep');},{key,seed});
      const second=await pair.newPage();
      await second.addInitScript(key=>{
        const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
        const probe=window.__sjStorageProbe={readDenied:true,writeDenied:false,writes:0};
        Storage.prototype.getItem=function(k){if(this===window.localStorage&&k===key&&probe.readDenied)throw new DOMException('test read denied','SecurityError');return get.call(this,k);};
        Storage.prototype.setItem=function(k,v){if(this===window.localStorage&&k===key){probe.writes++;if(probe.writeDenied)throw new DOMException('test quota','QuotaExceededError');}return set.call(this,k,v);};
      },key);
      await second.goto(origin+'/#learning-journey');await second.locator('#sj-details').waitFor({state:'visible'});
      assert.equal(await second.evaluate(()=>window.__sjStorageProbe.writes),0,'opening must never overwrite an unread choice');
      assert.equal(await first.evaluate(key=>localStorage.getItem(key),key),seed);
      assert.match(await second.locator('#sj-storage').innerText(),/не разрешил прочитать/);
      await second.evaluate(()=>{window.__sjStorageProbe.readDenied=false;window.__sjStorageProbe.writeDenied=true;});
      await second.locator('#sj-topic').selectOption('fractions');
      assert.equal(await first.evaluate(key=>localStorage.getItem(key),key),seed);
      assert.match(await second.locator('#sj-storage').innerText(),/не разрешил/);
      await second.evaluate(()=>{window.__sjStorageProbe.writeDenied=false;});
      await second.locator('#sj-topic').selectOption('ratio');
      assert.match(await second.locator('#sj-storage').innerText(),/Запоминается только/);
      assert.deepEqual(await first.evaluate(key=>JSON.parse(localStorage.getItem(key)),key),{goal:'foundations',node:'ratio'});
      assert.equal(await first.evaluate(()=>localStorage.getItem('sj-synthetic-legacy')),'keep');
      await first.reload();await first.locator('#sj-details').waitFor({state:'visible'});
      assert.equal(await first.locator('#sj-topic').inputValue(),'ratio');
    }finally{await pair.close();}
    console.log('SCHOOL_JOURNEY_BROWSER_PASS');
  }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
