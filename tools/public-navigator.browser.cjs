'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const { restorePublicNavigator } = require('./public-navigator-preservation.cjs');
const allPages = require('../assets/assistant/pages.json');
const shardCount=Number(process.env.NAV_SHARD_COUNT||1),shardIndex=Number(process.env.NAV_SHARD_INDEX||0);
assert(Number.isInteger(shardCount)&&shardCount>0&&Number.isInteger(shardIndex)&&shardIndex>=0&&shardIndex<shardCount,'valid browser shard');
const pages=allPages.filter((_,index)=>index%shardCount===shardIndex);
const catalogue = require('../assets/assistant/navigator-data.js').catalogue;
let origin = process.env.NAV_ORIGIN || 'http://127.0.0.1:8765';
let localServer;
const out = process.env.ARTIFACT_DIR || '/tmp/public-navigator-qa';
fs.mkdirSync(out, { recursive: true });
for (const item of catalogue) {
  if (!item.url.startsWith('/')) continue;
  const pathname = new URL(item.url, origin).pathname;
  assert.ok(fs.existsSync(path.join(process.cwd(), pathname, pathname.endsWith('/') ? 'index.html' : '')), item.url);
}
(async () => {
  if(process.env.NAV_LOCAL_SERVER==='1'){
    const root=process.cwd(),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
    localServer=http.createServer((request,response)=>{try{
      let file=path.resolve(root,'.'+decodeURIComponent(new URL(request.url,'http://local').pathname));
      if(file!==root&&!file.startsWith(root+path.sep))return response.writeHead(403).end();
      if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
      response.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');response.end(fs.readFileSync(file));
    }catch{response.writeHead(404).end();}});
    await new Promise(resolve=>localServer.listen(0,'127.0.0.1',resolve));
    origin='http://127.0.0.1:'+localServer.address().port;
  }
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}) });
  const results = [];
  const failures = [];
  const focusRegressions = [];
  async function originalPageErrors(filename,viewport){
    const context=await browser.newContext({viewport});
    const original=restorePublicNavigator(filename,fs.readFileSync(path.join(process.cwd(),filename)));
    const route='/' + filename.replace(/index\.html$/, '');
    await context.route('**/*',request=>{
      const url=new URL(request.request().url());
      if(url.origin!==origin)return request.abort();
      if(request.request().resourceType()==='document'&&url.pathname===route)
        return request.fulfill({status:200,contentType:'text/html;charset=utf-8',body:original});
      return request.continue();
    });
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    try{await page.goto(origin+route,{waitUntil:'load'});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));return errors.sort();}
    finally{await context.close();}
  }
  async function assertLauncherLayout(page,filename,viewport){
    const host=page.locator('#maxexam-public-assistant'),launcher=host.locator('.launcher');
    const bookGeometry=['geometry-course/atlas/chords-tangent.html','geometry-course/atlas/inscribed.html','geometry-course/trainers/ch2-p1-t3-proof-sas.html'].includes(filename);
    if(bookGeometry && viewport.width<=600) await page.locator('#maxexam-public-assistant[data-oge-inline="geometry"] .launcher').waitFor();
    const inPartOne=filename==='courses/vilenkin-5-part-1/index.html';
    const inArzhenikovGuide=filename==='topics/metod-arzhenikova/index.html';
    const inTeacherWorkshop=filename==='pedagogam/index.html';
    if (inTeacherWorkshop) await page.locator('header.md-head #maxexam-public-assistant .launcher').waitFor({state:'visible'});
    // The three area lessons put the navigator in their header, beside
    // progress. Use the existing, stricter course-header checks at every size.
    const inAreaLesson=['area-basics','area-parallelogram','area-triangle','area-trapezoid','pythagoras','heron']
      .some(id=>filename==='geometry-course/atlas/'+id+'.html');
    // The survey lessons use the course header too. A short window opens
    // at the figure. Check that entry screen before going up to the header.
    const inSimilarityLesson=['similarity','similarity-signs','midline','centers','projections','similarity-measure','trig-right']
      .some(id=>filename==='geometry-course/atlas/'+id+'.html');
    if(inSimilarityLesson){
      await page.locator('header.topbar > #maxexam-public-assistant .launcher').waitFor({state:'visible'});
      const entry=await page.evaluate(()=>{
        const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
        const diagram=bounds('[data-experience] .research-figure');
        const prediction=bounds('[data-experience] .research-predict button');
        const header=bounds('header.topbar');
        return {diagram:diagram.top>=-1&&diagram.bottom<=innerHeight+1,
          prediction:prediction.top>=0&&prediction.bottom<=innerHeight+1&&prediction.height>=44,
          headerAbove:header.top+scrollY>=-1&&header.bottom<=diagram.top,
          fits:document.documentElement.scrollWidth<=innerWidth+1};
      });
      assert.deepEqual(entry,{diagram:true,prediction:true,headerAbove:true,fits:true},filename+' opens at a usable diagram and prediction');
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    }
    const flow=inSimilarityLesson||inAreaLesson||inTeacherWorkshop||inPartOne||inArzhenikovGuide||filename==='school/peterson5/index.html'||(filename==='school/index.html'&&await page.locator('body.v5-quality-active').count()===1);
    const box=await launcher.boundingBox();
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height);
    const book=await host.getAttribute('data-oge-inline');
    if(viewport.width<=600 && (bookGeometry || await page.locator('[data-oge-reader-path]').count() ||
        ['trainers/oge-task9-equations.html','trainers/oge-basics/multiplication-division/quotient-estimate.html'].includes(filename))){
      assert.equal(book,bookGeometry?'geometry':'bar',filename+' joins the mobile book row');
    }
    if(book!==null){
      assert.ok(viewport.width<=600);
      assert.equal(book,bookGeometry?'geometry':'bar');
      assert.ok(box.width>=44&&box.width<=48&&box.height>=44&&box.height<=48);
      assert.equal(await launcher.evaluate(e=>getComputedStyle(e).position),bookGeometry?'static':'absolute');
      await host.evaluate(el=>{
        const row=el.dataset.ogeInline==='bar'?el.nextElementSibling:el.parentElement;
        const b=el.shadowRoot.querySelector('.launcher').getBoundingClientRect();
        const r=row.getBoundingClientRect();
        if(el.dataset.ogeInline==='bar'){
          if(!row.matches('nav.oge-wayfinding')||r.height>58||!document.querySelector('[data-oge-reader-path],[data-oge-book-entry]:not([hidden])'))throw Error('Expected a single OGE navigation row');
        }else{
          const exam=document.querySelector('.exam-links');
          const exercise=document.querySelector('#lesson, .app > .head + *');
          if(!exam?.querySelector('#oge-book-step+.bk-course .bk-return select') ||
             !exercise || !(exercise.compareDocumentPosition(exam)&Node.DOCUMENT_POSITION_FOLLOWING))
            throw Error('Expected the printed geometry controls after the exercise');
          if(!row.matches('.atlas-strip, .app > .head > div:last-child'))
            throw Error('Expected the navigator in the lesson header');
        }
        if(b.left<r.left-1||b.right>r.right+1||b.top<r.top-1||b.bottom>r.bottom+1) throw Error('Launcher outside the book row');
        if(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)!==el) throw Error('Book launcher cannot be tapped');
        for(const control of document.querySelectorAll('input,button,select,textarea,a[href],summary')){
          if(!control.checkVisibility()||control.closest('details:not([open]) > :not(summary)')) continue;
          const c=control.getBoundingClientRect();
          if(c.width&&c.height&&b.left<c.right&&b.right>c.left&&b.top<c.bottom&&b.bottom>c.top)throw Error('Launcher covers '+(control.id||control.tagName));
        }
        if(document.documentElement.scrollWidth>innerWidth+1)throw Error('Horizontal overflow on a book lesson');
      });
      return box;
    }
    if(filename==='index.html' && viewport.width<=760){
      // On the small home screen the fixed control covered puzzle answers.
      // Require a full touch target in the brand row, clear of links and inputs.
      assert.equal(await launcher.evaluate(e=>getComputedStyle(e).position),'static');
      assert.ok(box.width>=44 && box.width<=56 && box.height>=44 && box.height<=56);
      assert.ok(await host.evaluate(el=>{
        const header=el.closest('header.site-header');
        const brand=header?.querySelector('.logo');
        const puzzle=document.getElementById('mxq-riddle');
        if(!brand || !puzzle) return false;
        const b=el.shadowRoot.querySelector('.launcher').getBoundingClientRect();
        const logo=brand.getBoundingClientRect();
        const midY=b.top+b.height/2;
        if(midY<logo.top || midY>logo.bottom || b.bottom>puzzle.getBoundingClientRect().top) return false;
        if(document.elementFromPoint(b.left+b.width/2,midY)!==el) return false;
        return [...header.querySelectorAll('a,button')].every(item=>{
          const r=item.getBoundingClientRect();
          return !r.width || !r.height || r.left>=b.right || r.right<=b.left || r.bottom<=b.top || r.top>=b.bottom;
        });
      }),'Home navigator has its own touch target beside the brand and above the puzzle');
      return box;
    }
    if(!flow){
      assert.ok(box.x>viewport.width/2&&box.y>viewport.height/2);
      assert.equal(await launcher.evaluate(e=>getComputedStyle(e).position),'fixed');
      if(viewport.width<=600)assert.ok(box.width<=56,'Mobile launcher must leave answer columns reachable');
      return box;
    }
    if(inTeacherWorkshop){
      assert.equal(await host.evaluate(element=>element.parentElement?.matches('main.workshop-school .hero header.md-head')),true,'The teacher navigator belongs to the workshop header');
      for (const group of ['tools','creator']) {
        const shelf = page.locator('#library-' + group);
        if (!(await shelf.evaluate(el => el.open))) await shelf.locator(':scope > summary').click();
      }
      await page.locator('.md-feature a[href="#materialy-webcoding"]').waitFor({state:'visible'});
      await page.locator('#md-hint').waitFor({state:'visible'});
    } else assert.equal(await host.evaluate((element,guide)=>guide
      ?element.parentElement?.matches('header.site-header nav.site-nav')
      :!!element.closest('header.topbar,header.top'),inArzhenikovGuide),true,'Scoped navigator belongs to its header');
    assert.equal(await launcher.evaluate(element=>getComputedStyle(element).position),'static','Scoped course launcher occupies layout space');
    const label=await host.locator('.launcher-label').evaluate(element=>({
      text:element.querySelector('strong').textContent,width:element.getBoundingClientRect().width,
      clip:getComputedStyle(element).clipPath,font:parseFloat(getComputedStyle(element.querySelector('strong')).fontSize)
    }));
    assert.equal(label.text,'Навигатор');assert.equal(label.clip,'none');
    assert.ok(label.width>60&&label.font>=15&&box.width>=100&&box.height>=44,'Scoped launcher keeps a readable label and accessible target');
    if(inAreaLesson){
      assert.equal(await host.evaluate(el=>{
        const r=el.shadowRoot.querySelector('.launcher').getBoundingClientRect();
        return el.parentElement.matches('header.topbar nav.toplinks') &&
          document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el;
      }),true,'The area navigator has its own accessible target in the lesson header');
    }
    if(inSimilarityLesson){
      assert.equal(await host.evaluate(el=>{
        const r=el.shadowRoot.querySelector('.launcher').getBoundingClientRect();
        const row=el.parentElement.getBoundingClientRect();
        return el.parentElement.matches('header.topbar')&&r.top>=row.top&&r.bottom<=row.bottom&&
          document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el;
      }),true,'The survey navigator is directly tappable in the header, outside the collapsible menu');
    }
    const targets=page.locator(inSimilarityLesson
      ?'.brand,.toplinks a,.sm-menu,#export-progress,.sm-share,.sm-beacon,.sm-points a,.stage-nav button,.research-figure,.research-predict select,.research-predict button,.sm-bottom a,#answer,#answer-form button'
      :inAreaLesson
      ?'.toplinks a,.as-menu summary,#export-progress,.as-share,.as-topics a,.stage-nav button,.research-figure,.research-predict select,.research-predict button,.as-play,.as-sliders input,#observation,#answer,#answer-form button,.atx-input,.atx-check,.as-next'
      :inTeacherWorkshop
      ?'.md-head .work-label,.workshop-school h1,.work-search input,.md-feature a,.work-map a,.md-code-link,.md-topics button,.md-example,.md-question,#md-hint,.md-press button'
      :inArzhenikovGuide
      ?'main h1,main h2,main .topic-byline,main .topic-actions a,main .practice-panel,#practice .topic-card a,#discoveries a,#offline a'
      :'#workshop-question,[data-w-form] [data-w-value],[data-w-form] button[type="submit"],#task-panel .question,#answer,#answer-form button[type="submit"],#answerForm button[type="submit"]');
    for(const target of await targets.all()){
      if(!await target.isVisible())continue;
      await target.scrollIntoViewIfNeeded();
      const overlaps=await target.evaluate(element=>{
        const button=document.getElementById('maxexam-public-assistant').shadowRoot.querySelector('.launcher').getBoundingClientRect(),box=element.getBoundingClientRect();
        return button.left<box.right&&button.right>box.left&&button.top<box.bottom&&button.bottom>box.top;
      });
      assert.equal(overlaps,false,inArzhenikovGuide?'Guide navigator does not overlap text or an activity link':'Scoped navigator does not overlap the current question or answer');
    }
    if(inArzhenikovGuide||inTeacherWorkshop)await page.evaluate(()=>{
      window.scrollTo({top:0,behavior:'instant'});
      return new Promise(resolve=>requestAnimationFrame(resolve));
    });
    else await page.evaluate(()=>window.scrollTo(0,0));
    return box;
  }
  try {
    if (process.env.NAV_LOCAL_SERVER==='1') {
      await require('./public-navigator-planimetry.browser.cjs')(browser,origin,out,pages);
    }
    if (pages.includes('index.html')) await require('./public-navigator-school.browser.cjs')(browser,origin,out);
    for (const viewport of [{width:1280,height:900}, {width:320,height:640}, {width:844,height:390}]) {
      const context = await browser.newContext({ viewport });
      // Do not send synthetic QA text or page visits to production analytics.
      await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      for (const filename of pages) {
        const route = '/' + filename.replace(/index\.html$/, '');
        errors.length=0;
        try {
        await page.goto(origin + route, { waitUntil: 'load' });
        // This page schedules a delayed startup focus for its answer field;
        // finish that initialization before typing into the navigator.
        if (filename === 'rounding.html') await page.waitForFunction(() =>
          document.activeElement === document.getElementById('userAnswer'), null, { timeout: 10000 });
        const host = page.locator('#maxexam-public-assistant');
        const launcher = host.locator('.launcher');
        const panel = host.locator('.panel');
        await launcher.waitFor({ state: 'visible' });
        assert.equal(await host.count(), 1);
        assert.match(await launcher.innerText(), /Навигатор/);
        assert.equal(await panel.isVisible(), false);
        if (filename === 'index.html') {
          assert.equal(await page.locator('#vybor .mx-doors > a:visible').count(), 3);
          assert.equal(await host.getAttribute('data-nosnippet'), '');
          assert.equal(await host.locator('.launcher-label').getAttribute('data-nosnippet'), '');
          assert.equal(await panel.getAttribute('data-nosnippet'), '');
          assert.equal(await panel.textContent(), '');
          assert.equal(await host.locator('textarea').count(), 0);
        }
        if (filename === 'index.html' && viewport.width<=760) {
          await page.locator('#home-title[href="#laboratoriya"]').click();
          await page.locator('#mxq-riddle').waitFor({state:'visible'});
          await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        }
        const box = await assertLauncherLayout(page,filename,viewport);
        assert.equal(await launcher.getAttribute('aria-label'), filename === 'index.html'
          ? 'Навигатор. Найти тему или учебник' : 'Открыть навигатор по MathExam');
        if (filename === 'index.html') await page.screenshot({ path: path.join(out, `home-${viewport.width}.png`) });
        await launcher.click();
        await panel.waitFor({state:'visible'});
        const panelBox = await panel.boundingBox();
        assert.ok(panelBox.x >= 0 && panelBox.y >= 0 && panelBox.x + panelBox.width <= viewport.width && panelBox.y + panelBox.height <= viewport.height);
        const input = host.locator('textarea');
        if (filename === 'index.html') {
          // Each preceding journey ends with the same graph query after Clear.
          // Verify cross-page recall first, then test two new messages in isolation.
          if (filename !== pages[0]) {
            assert.equal(await panel.locator('.visitor').count(), 1);
            assert.equal(await panel.locator('.visitor .speaker').innerText(), 'Тема поиска');
            assert.match(await panel.locator('.log').innerText(), /график/i);
            assert.doesNotMatch(await panel.locator('.log').innerText(), /Где найти графики ОГЭ|1234/);
            await host.locator('.clear').click();
          }
          assert.equal(await panel.locator('.visitor').count(), 0);
        }
        await input.fill('Я в 6 классе, надо делить уголком');
        await input.press('Enter');
        assert.equal(await host.locator('.navigator').last().locator('a').first().getAttribute('href'), '/trainers/long-division-stepwise.html');
        await input.fill('мой PIN — 1234');
        await host.locator('.send').click();
        assert.ok(!(await host.locator('.log').innerText()).includes('1234'));
        await input.press('Escape');
        assert.equal(await panel.isVisible(), false);
        await launcher.click();
        if (filename === 'index.html') {
          assert.equal(await panel.getAttribute('aria-labelledby'), 'maxexam-public-title');
          assert.equal(await panel.locator('#maxexam-public-title').count(), 1);
          assert.equal(await panel.locator('.visitor').count(), 2);
          assert.equal(await input.evaluate(el => el.getRootNode().activeElement === el), true);
        }
        await host.locator('.clear').click();
        assert.equal(await host.locator('.visitor').count(), 0);
        await input.fill('Где найти графики ОГЭ?');
        await host.locator('.send').click();
        if (filename === 'index.html') await page.screenshot({ path: path.join(out, `chat-${viewport.width}.png`) });
        await host.locator('.icon-button').click();
        assert.equal(await panel.isVisible(), false);
        await page.reload({waitUntil:'load'});
        await launcher.waitFor({state:'visible'});
        assert.equal(await panel.isVisible(), false);
        // The shared school shell keeps its usual floating navigator outside
        // Vilenkin 5. Exercise the actual course route when that course's
        // quality runtime is present, including restoration on the way back.
        let courseFlow=null;
        if(filename==='school/index.html'&&await page.evaluate(()=>typeof window.Vilenkin5Quality==='object')){
          const originalHost=await host.elementHandle();
          const headerStyle=await page.locator('header.top').getAttribute('style');
          await page.evaluate(()=>{location.hash='#lesson/v5f-division-column';});
          await page.waitForFunction(()=>document.body.classList.contains('v5-quality-active')&&document.getElementById('maxexam-public-assistant')?.closest('header.top'));
          const activeBox=await assertLauncherLayout(page,filename,viewport);
          await launcher.click();await panel.waitFor({state:'visible'});
          await input.press('Escape');assert.equal(await panel.isVisible(),false);
          assert.equal(await originalHost.evaluate(element=>element===document.getElementById('maxexam-public-assistant')),true,'Course navigation retains the same widget instance');
          await page.evaluate(()=>{location.hash='#home';});
          await page.waitForFunction(()=>!document.body.classList.contains('v5-quality-active')&&document.getElementById('maxexam-public-assistant')?.parentNode===document.body);
          await assertLauncherLayout(page,filename,viewport);
          assert.equal(await page.locator('header.top').getAttribute('style'),headerStyle,'Leaving Vilenkin restores the header style');
          assert.equal(await host.locator('[data-course-navigator-flow]').count(),0,'Leaving Vilenkin removes only its scoped shadow style');
          assert.equal(await originalHost.evaluate(element=>element===document.getElementById('maxexam-public-assistant')),true,'Restoration retains the same widget instance');
          await originalHost.dispose();
          courseFlow={route:'#lesson/v5f-division-column',launcher:activeBox,restored:true};
        }
        if(filename==='courses/vilenkin-5-part-1/index.html'){
          await page.goto(origin+route+'#lesson/8/steps/0');
          await page.locator('#answer').waitFor();
          await assertLauncherLayout(page,filename,viewport);
        }
        let preExistingErrors=[];
        if(errors.length){
          preExistingErrors=await originalPageErrors(filename,viewport);
          // A reload repeats the original page's existing load errors. Compare
          // multiplicities, not a broad allowlist of exception names/messages.
          assert.deepEqual(errors.slice().sort(),[...preExistingErrors,...preExistingErrors].sort(),filename+' must introduce no new page errors');
        }
        results.push({route,viewport,launcher:box,passed:true,preExistingErrors,...(courseFlow?{courseFlow}:{})});
        if(results.length%50===0)console.log('NAVIGATOR_PROGRESS',JSON.stringify({shardIndex,passed:results.length,expected:pages.length*3,failures:failures.length}));
        } catch(error){failures.push({route,viewport,error:error.message,pageErrors:errors.slice()});console.error('NAVIGATOR_ROUTE_FAIL',route,viewport.width,error.message);}
      }
      await context.close();
    }
    // Exercise the actual delayed rounding callback at a deterministic point.
    // A dedicated context keeps this clock out of the ordinary page journeys.
    if (pages.includes('rounding.html')) {
      const viewport = { width: 844, height: 390 };
      const context = await browser.newContext({ viewport });
      await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage(), pageErrors = [];
      page.setDefaultTimeout(10000);
      page.on('pageerror', error => pageErrors.push(error.message));
      try {
        const initialTime = Date.UTC(2026, 10, 6);
        await page.clock.install({ time: initialTime });
        await page.clock.pauseAt(initialTime + 60000);
        await page.goto(origin + '/rounding.html', { waitUntil: 'load' });
        const answer = page.locator('#userAnswer');
        await page.clock.runFor(100);
        assert.equal(await answer.evaluate(node => document.activeElement === node), true, 'initial rounding autofocus');
        await answer.fill(await page.evaluate(() => buildAITaskPayload('focus-regression', true).correctAnswer));
        await answer.press('Enter');
        await page.locator('#feedback .feedback-correct').waitFor();
        await page.locator('#nextBtn').click();
        await page.clock.runFor(100);
        assert.equal(await answer.evaluate(node => document.activeElement === node), true, 'Next restores answer focus after hiding its button');
        assert.equal(await answer.isEnabled(), true);
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('roundingTrainer2025')).totalAttempts), 1);

        // The category starts a fresh real 100 ms callback. Opening/filling the
        // navigator is a newer focus choice that callback must respect.
        await page.locator('[data-category="decimals"]').click();
        const host = page.locator('#maxexam-public-assistant');
        await host.locator('.launcher').click();
        const input = host.locator('textarea');
        await input.fill('Я в 6 классе, надо делить уголком');
        await page.clock.runFor(100);
        assert.equal(await input.evaluate(node => node.getRootNode().activeElement === node && document.activeElement === node.getRootNode().host), true, 'rounding timer preserves navigator focus before native Enter');
        await input.press('Enter');
        assert.equal(await host.locator('.navigator').last().locator('a').first().getAttribute('href'), '/trainers/long-division-stepwise.html');
        assert.equal(await host.locator('.visitor').count(), 1);
        assert.equal(await answer.inputValue(), '', 'navigator text never enters the rounding answer');
        assert.equal(await page.locator('#feedback').textContent(), '');
        assert.deepEqual(pageErrors, []);
        focusRegressions.push({ route: '/rounding.html', viewport, scenarios: ['hidden-next-button', 'navigator-native-enter'], passed: true });
        console.log('ROUNDING_FOCUS_NATIVE_OK');
      } catch (error) {
        const failure = { route: '/rounding.html', viewport, scenario: 'delayed-autofocus', error: error.message, pageErrors: pageErrors.slice() };
        focusRegressions.push({ ...failure, passed: false }); failures.push(failure);
        console.error('ROUNDING_FOCUS_NATIVE_FAIL', error.message);
      } finally { await context.close(); }
    }
    if (pages.includes('index.html')) {
      const context = await browser.newContext();
      try {
        await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
        await require('./public-navigator-dialogue.browser.cjs')(await context.newPage(), origin);
      } finally { await context.close(); }
    }
    // The existing navigator must stay absent when a public trainer is hosted
    // inside the board/cabinet or another course iframe.
    const frameContext=await browser.newContext();
    await frameContext.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const framePage=await frameContext.newPage();
    await framePage.goto(origin+'/');
    for(const filename of ['trainers/oge-task6-fractions.html','geometry-course/textbook/index.html','trainers/college-logarithms/index.html']){
      await framePage.evaluate(src=>{document.querySelectorAll('iframe[data-navigator-test]').forEach(node=>node.remove());const frame=document.createElement('iframe');frame.dataset.navigatorTest='true';frame.src=src;document.body.append(frame);},origin+'/'+filename);
      const frame=framePage.frameLocator('iframe[data-navigator-test]');
      await frame.locator('body').waitFor();
      const loadedFrame=await(await framePage.locator('iframe[data-navigator-test]').elementHandle()).contentFrame();
      await loadedFrame.waitForLoadState('load');
      assert.equal(await frame.locator('#maxexam-public-assistant').count(),0,'No competing navigator in iframe: '+filename);
    }
    await frameContext.close();
    fs.writeFileSync(path.join(out,'results.json'), JSON.stringify({result:failures.length?'PUBLIC_NAVIGATOR_FAILED':'PUBLIC_NAVIGATOR_VISIBLE_OK',shardIndex,shardCount,inventoryPages:allPages.length,shardPages:pages.length,browserVersion:browser.version(),catalogue:catalogue.length,results,focusRegressions,failures},null,2));
    assert.equal(results.length,pages.length*3,'Every page/viewport journey must pass; see recorded failures');
    assert.deepEqual(failures,[]);
    console.log('PUBLIC_NAVIGATOR_VISIBLE_OK', results.length, 'page/viewport journeys;', catalogue.length, 'catalogue entries');
  } finally { await browser.close(); if(localServer)localServer.close(); }
})().catch(e => { console.error(e); if(localServer)localServer.close(); process.exitCode = 1; });
