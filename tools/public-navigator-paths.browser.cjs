'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function schoolPaths(browser,origin,out) {
  const failures=[];
  const teacher='/pedagogam/', course=teacher+'deepseek/';
  const intro='/trainers/prosto-procenty-6.html';
  for(const [width,height] of [[320,700],[390,844],[768,940],[1280,890]]) {
    const config = {viewport:{width,height},reducedMotion:'reduce',hasTouch:width<600,isMobile:width<600};
    const context=await browser.newContext(config);
    if (width===390) await context.addInitScript(()=>{
      Object.defineProperty(window,'navigation',{value:undefined, configurable:true});
    });
    const requests=[];
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin===origin) return route.continue();
      requests.push(url.origin);
      return route.abort();
    });
    const tab=await context.newPage(), errors=[];
    tab.setDefaultTimeout(9000);
    tab.on('pageerror',error=>errors.push(String(error)));
    const one = selector => tab.locator(selector);
    const visible = selector => one(selector).waitFor({state:'visible'});
    const back = one('#mx-school-return nav > a');
    async function openLab(page) {
      await page.locator('#home-title[href="#laboratoriya"]').click();
      await page.locator('#laboratoriya .mx-school-roles').waitFor();
      assert.equal(await page.locator('#vybor .mx-doors > a:visible').count(),0);
      assert.equal(await page.locator('#vybor .mx-school-roles a[href="/courses/"]:visible').count(),1);
    }
    async function check(tag) {
      await tab.evaluate(()=>document.fonts.ready);
      const metrics=await tab.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth}));
      console.log('School route',tag,width,metrics);
      await tab.screenshot({path:path.join(out,'path-'+tag+'-'+width+'.png'),animations:'disabled'});

      assert.ok(metrics.scroll<=width+1 && metrics.viewport<=width+1,tag+' '+width+' overflow');
      assert.deepEqual(errors,[],tag);
    }
    async function journey(name,run) {
      try {await run();}
      catch (err) {
        console.error('BROKEN_PATH',name,width,tab.url(),err);
        failures.push(name+' at '+width+' '+err.message.slice(0,220));
        await tab.screenshot({path:path.join(out,'failed-'+name+'-'+width+'.png'),animations:'disabled'}).catch(()=>{});
      }
    }
    try {
      await journey('topic',async()=>{
      await tab.goto(origin+'/');
      await visible('#mx-school-query');
      assert.equal(await one('#vybor .mx-doors > a:visible').count(),3);
      assert.equal(await one('.mx-school-roles:visible').count(),0);
      await check('entrance');
      const entry=one('header .site-nav a[href="/pedagogam/"]');
      assert.equal(await entry.innerText(),'Учителям');
      assert.equal(await entry.evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return rect.left>=0 && rect.right<=innerWidth+1 && rect.top>=0 && rect.bottom<=innerHeight+1 && rect.width>0 && rect.height>0;
      }),true,'Teacher hub on the first screen');
      // No web coding link in the pupil choices. The separate teacher tab offers it.
      assert.equal(await one('#vybor a[href="/pedagogam/deepseek/"]:visible').count(),0);
      assert.equal(await one('#vybor a[href="/pedagogam/deepseek/"]').count(),1);
      assert.equal(await one('#atlas-part-teacher[hidden] a[href="/pedagogam/deepseek/"]').count(),1);
      const workshop=one('#other-courses a[href="/pedagogam/deepseek/"]');
      assert.equal(await workshop.isVisible(),true);
      assert.match(await workshop.innerText(),/Создать тренажёр.*веб-кодинг/i);
      await workshop.scrollIntoViewIfNeeded();
      await workshop.click({trial:true});
      assert.equal(await workshop.evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return rect.left>=0 && rect.right<=innerWidth+1 && rect.top>=0 && rect.bottom<=innerHeight+1 && rect.width>0;
      }),true,'Direct workshop link fits the teacher section');
      await tab.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await openLab(tab);
      assert.equal(await one('.picker-card:visible').count(),6);
      if(width<=760){
        await one('.mx-mission-button').click();
        assert.equal(await one('#mission li:visible').count(),4);
        await one('.mx-mission-button').click();
      }
      await one('.picker-card[href="#procenty"]').click();
      await visible('#procenty .mx-recommend');
      await check('topic');
      await one('#procenty .mx-recommend a').first().click();
      await tab.waitForURL(origin+intro);
      assert.equal(await back.getAttribute('href'),'/#procenty');
      await check('return');
      const navigatorButton=one('#mx-school-return #maxexam-public-assistant .launcher');
      await navigatorButton.waitFor({state:'visible'});
      assert.equal(await navigatorButton.evaluate(btn=>getComputedStyle(btn).position),'static');
      const edge=one('.choc [data-k="99"]');
      await edge.click();
      assert.equal(await edge.getAttribute('aria-pressed'),'true');
      await navigatorButton.click();
      await visible('#maxexam-public-panel');
      await tab.keyboard.press('Escape');
      await one('#maxexam-public-panel').waitFor({state:'hidden'});
      assert.equal(await edge.getAttribute('aria-pressed'),'true');
      await back.click();
      await tab.waitForURL(origin+'/#procenty');
      await one('#procenty .picker-back').click();
      await tab.waitForURL(origin+'/#vybor');
      });
      await journey('catalogue',async()=>{
      await tab.goto(origin+'/courses/');
      await one('header .logo').click();
      await openLab(tab);
      await one('header.site-header a[data-home-view][href="/trainers/"]').click();
      await tab.waitForURL(origin+'/#otkryt-1');
      const shelf=tab.frameLocator('#home-view-stage iframe[data-mx-shelf="catalog"]');
      const field=shelf.locator('#search');
      await field.fill('проценты 6 класс');
      const first=shelf.locator('.mx-picks a').first();
      await first.waitFor();
      assert.equal(await first.getAttribute('href'),intro);
      await check('shelf');
      await first.click();
      await visible('#home-view-back');
      await tab.frameLocator('#home-view-stage iframe:visible').locator('body').waitFor();
      assert.equal(await one('#home-view-link').getAttribute('href'),origin+intro);
      await check('exercise');
      const rect=await one('#home-view-stage iframe:visible').boundingBox();
      assert.ok(rect.y+rect.height<=height+1,'panel should fit the window');
      assert.equal(await one('#mx-school-return').isVisible(),false);
      await one('#home-view-back').click();
      await field.waitFor();
      assert.equal(await field.inputValue(),'проценты 6 класс');
      assert.equal(await first.evaluate(a=>document.activeElement===a),true);
      assert.equal(await one('#home-view-stage iframe').count(),1);
      assert.equal(await one('#home-view-link').getAttribute('href'),origin+'/trainers/');
      assert.ok(!decodeURIComponent(tab.url()).includes('процент'));
      if(width===1280 || width===390) {
        await first.click();
        await visible('#home-view-back');
        await tab.goBack();
        await field.waitFor();
        assert.equal(await field.inputValue(),'проценты 6 класс');
        await tab.goForward();
        await visible('#home-view-back');
        await one('#home-view-back').click();
        await field.waitFor();
      }
      await field.fill('ВПР 7 класс базовый уровень');
      const vpr=shelf.locator('.mx-picks a[href="/trainers/vpr-math/index.html?route=g7"]');
      await vpr.click();
      await visible('#home-view-back');
      assert.equal(await one('#home-view-link').getAttribute('href'),origin+'/trainers/vpr-math/index.html?route=g7');
      await one('#home-view-back').click();
      await field.waitFor();
      assert.equal(await field.inputValue(),'ВПР 7 класс базовый уровень');
      const strips=shelf.locator('#catalog a[href*="?start=strips"]').first();
      assert.equal(await strips.getAttribute('target'),'_blank');
      assert.equal(await strips.getAttribute('rel'),'noopener noreferrer');
      await one('#home-viewer nav a').first().click();
      });
      await journey('grade',async()=>{
      await tab.goto(origin+'/');
      await openLab(tab);
      await one('.mx-school-roles a[href="/courses/"]').click();
      await visible('#mx-school-return');
      await one('.mx-grade button').filter({hasText:/^7$/}).click();
      await one('#mx-grade-resources a[href="/grade7/"]').click();
      await tab.waitForURL(origin+'/grade7/');
      assert.equal(await back.getAttribute('href'),'/courses/#class-7');
      if (width===390) await tab.goBack();
      else await back.click();
      await tab.waitForURL(origin+'/courses/');
      await visible('.mx-grade button[aria-pressed="true"]');
      assert.equal(await one('.mx-grade button[aria-pressed="true"]').innerText(),'7');
      });
      await journey('bookmark',async()=>{
      const key='mathExam.publicLesson.v1';
      const pin=one('[data-pin="percent-intro"]');
      await tab.goto(origin+'/courses/#class-6');
      await visible('#mx-grade-resources [data-pin="percent-intro"]');
      assert.equal(await one('.mx-pinned').isVisible(),false);
      await pin.click();
      assert.equal(await pin.getAttribute('aria-pressed'),'true');
      assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),'percent-intro');
      await one('.mx-grade button[aria-controls="mx-grade-resources"]').filter({hasText:/^7$/}).click();
      assert.equal(await tab.evaluate(()=>location.hash),'#class-7');
      assert.equal(await one('.mx-pinned a').getAttribute('href'),intro);
      const home=await context.newPage();
      try {
        await home.goto(origin+'/');
        await openLab(home);
        const link=home.locator('.mx-pinned a');
        await link.waitFor();
        assert.equal(await link.getAttribute('href'),intro);
        await link.click();
        await home.waitForURL(origin+intro);
        await home.goto(origin+'/');
        await openLab(home);
        await home.locator('.mx-pinned .mx-unpin').click();
        await one('.mx-pinned').waitFor({state:'hidden'});
        assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),null);
        await home.evaluate(k=>localStorage.setItem(k,'https://example.invalid/'),key);
        await home.reload();
        await home.locator('.mx-school-roles').waitFor();
        assert.equal(await home.locator('.mx-pinned a').count(),0);
        await home.evaluate(k=>localStorage.removeItem(k),key);
      } finally {await home.close()}
      await tab.goto(origin+'/courses/#class-5');
      await one('[data-pin="foundations"]').click();
      assert.equal(await one('.mx-pinned a').getAttribute('href'),'/foundations/#course-5-6');
      await one('.mx-unpin').click();
      assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),null);
      if(width===390){
        const isolated=await browser.newContext(config);
        try {
          await isolated.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('storage denied')}}));
          await isolated.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
          const locked=await isolated.newPage();
          await locked.goto(origin+'/courses/#class-6');
          await locked.locator('[data-pin="percent-intro"]').click({timeout:7000});
          assert.match(await locked.locator('.mx-pin-feedback').innerText(),/хранение/);
          assert.equal(await locked.locator('.mx-pinned a').count(),0);
          assert.equal(await locked.locator('#mx-grade-resources a[href="'+intro+'"]').isVisible(),true);
        } finally {await isolated.close()}
      }
      if(width===1280){
        // Every visible course must have exactly one control. Verify its
        // current destination without recording any answer or search.
        const targets=new Map();
        for(const [grade,count] of [['5',6],['6',6],['7',14],['8',8],['9',8],['10–11',9]]){
          await tab.goto(origin+'/courses/#class-'+grade.replace('–','-'));
          await one('.mx-grade [aria-controls="mx-grade-resources"][aria-pressed="true"]').filter({hasText:new RegExp('^'+grade+'$')}).waitFor();
          const rows=one('#mx-grade-resources .mx-grade-row');
          assert.equal(await rows.count(),count);
          if(grade==='7') for(const part of [1,2,3]){
            const book=rows.filter({has:tab.locator('[data-pin="edition-p7-'+part+'"]')});
            assert.equal(await book.locator('a').getAttribute('href'),'/school/index.html#book/source-10'+part);
            assert.match(await book.innerText(),/Упражнения по темам класса/);
          }
          const courseId=grade==='10–11'?'edition-n11':'edition-mz'+grade;
          const coursePath=grade==='10–11'?'/school/nikolsky11/':'/school/merzlyak/#g'+grade;
          const newRow=rows.filter({has:tab.locator('[data-pin="'+courseId+'"]')});
          assert.equal(await newRow.count(),1,'one textbook pin per new course');
          assert.equal(await newRow.locator('a').getAttribute('href'),coursePath);
          for(const row of await rows.all()){
            const mark=row.locator('[data-pin]'),id=await mark.getAttribute('data-pin');
            const url=await row.locator('a').getAttribute('href');
            assert.ok(id && /^\/(?!\/)/.test(url));
            if(targets.has(id)) {assert.equal(targets.get(id),url);continue}
            targets.set(id,url);
            await mark.click();
            assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),id);
            assert.equal(await one('.mx-pinned a').getAttribute('href'),id==='foundations'?'/foundations/#course-5-6':url);
            assert.equal(await mark.getAttribute('aria-pressed'),'true');
          }
        }
        await one('.mx-unpin').click();
        assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),null);
      }
      await check('pinned');
      });
      await journey('grade-query',async()=>{
      const sets=[
        ['6','/trainers/vpr-math/index.html?route=g6'],
        ['9','/school/index.html?course=makarychev9#course/makarychev9']
      ];
      for(const [grade,url] of sets) {
        await tab.goto(origin+'/courses/');
        await visible('.mx-grade');
        await one('.mx-grade [aria-controls="mx-grade-resources"]').filter({hasText:new RegExp('^'+grade+'$')}).click();
        await one('#mx-grade-resources a[href="'+url+'"]').click();
        await visible('#mx-school-return');
        assert.equal(await back.getAttribute('href'),'/courses/#class-'+grade);
        await back.click();
        await tab.waitForURL(origin+'/courses/'+(width===390?'#class-'+grade:''));
        await visible('.mx-grade button[aria-pressed="true"]');
        assert.equal(await one('.mx-grade [aria-controls="mx-grade-resources"][aria-pressed="true"]').innerText(),grade);
      }
      });
      await journey('class-memory',async()=>{
      if(width===390 || width===1280){
        await tab.goto(origin+'/courses/#class-6');
        await one('#mx-grade-resources a[href="/trainers/vpr-math/index.html?route=g6"]').click();
        await visible('#mx-school-return');
        await tab.goBack();
        const active=one('.mx-grade [aria-controls="mx-grade-resources"][aria-pressed="true"]');
        await active.filter({hasText:/^6$/}).waitFor();
        const seven=one('.mx-grade [aria-controls="mx-grade-resources"]').filter({hasText:/^7$/});
        await seven.click();
        await tab.reload();
        await active.filter({hasText:/^7$/}).waitFor();
        assert.equal(await tab.evaluate(()=>location.hash),'#class-7');
        await seven.click();
        await tab.reload();
        await visible('.mx-grade');
        assert.equal(await tab.evaluate(()=>location.hash),'');
        assert.equal(await active.count(),0);
      }
      });
      await journey('teaching',async()=>{
      await tab.goto(origin+teacher);
      await visible('#mx-school-query');
      await one('#library-tools > summary').click();
      assert.equal(await one('.work-map a:visible').count(),4);
      await check('teacher');
      await one('.work-map a[href="#lesson-board"]').click();
      assert.equal(await one('#shared-board a[href="/trainers/group-board.html"]').count(),1);
      assert.equal(await one('#shared-board a[href="/trainers/trainer-board.html"]').count(),1);
      await one('#mx-school-query').fill('хочу создать свой тренажёр');
      await one('#mx-school-query').press('Enter');
      const found=one('#mx-school-answer a').first();
      assert.equal(await found.getAttribute('href'),course+'#a1');
      await found.click();
      await tab.waitForURL(origin+course+'#a1');
      await visible('#a1 textarea');
      await back.click();
      await tab.waitForURL(origin+teacher+'#lesson-board');
      await one('.work-map a[href="#teacher-workshop"]').click();
      await one('.work-try a').click();
      await tab.waitForURL(origin+course+'#hint-lab');
      });
      await journey('author',async()=>{
      await tab.goto(origin+course+'#hint-lab');
      await visible('#hint-lab');
      await check('webcoding');
      const question=one('#hint-text'),preview=one('#hint-preview');
      const input=one('#hint-value');
      assert.equal(await input.inputValue(),'12,4');
      await input.press('Enter');
      assert.match(await one('#hint-result').innerText(),/сотых/);
      await question.fill('Посмотри на ответ 12,5');
      assert.equal(await one('#hint-save').isDisabled(),true);
      await question.fill('');
      assert.equal(await one('#hint-save').isDisabled(),true);
      const own='С какой цифры увеличиваем десятые? Сравни сотые с 5. <em>Проверь</em>';
      await question.fill(own);
      assert.equal(await preview.textContent(),own);
      assert.equal(await preview.locator('em').count(),0);
      await input.fill('12,5'); await input.press('Enter');
      await one('#hint-next').click();
      assert.equal(await one('#hint-number').textContent(),'12,44');
      await check('editing');
      const [download]=await Promise.all([tab.waitForEvent('download'),one('#hint-save').click()]);
      assert.equal(download.suggestedFilename(),'okruglenie-mathexam.html');
      const html=fs.readFileSync(await download.path(),'utf8');
      assert.ok(!/<script[^>]*src=|<link |<iframe/i.test(html));
      const isolated=await browser.newContext({...config,offline:true});
      try {
        const file=await isolated.newPage();
        file.setDefaultTimeout(5000);
        file.on('pageerror',error=>errors.push(String(error)));
        file.on('request',req=>errors.push('Offline page requested '+req.resourceType()));
        await file.setContent(html);
        const answer=file.locator('#hint-value'),note=file.locator('#hint-result'),help=file.locator('#hint-preview');
        assert.equal(await answer.inputValue(),'');
        assert.equal(await help.isVisible(),false);
        for(const [given,wrong,correct] of [['12,46','12,4','12.5'],['12,44','12,5','12,4'],['12,45','12,4','12,50'],['9,95','9,10','10,0']]) {
          assert.equal(await file.locator('#hint-number').innerText(),given);
          await answer.press('Enter');
          assert.match(await note.innerText(),/Запиши/);
          await answer.fill(wrong);await answer.press('Enter');
          assert.doesNotMatch(await note.innerText(),/Верно/);
          await file.locator('#hint-show').click();
          assert.equal(await help.textContent(),own);
          assert.equal(await help.locator('em').count(),0);
          await answer.fill(correct);await answer.press('Enter');
          assert.match(await note.innerText(),/Верно/);
          await file.locator('#hint-next').click();
          assert.equal(await help.isVisible(),false);
        }
      } finally {await isolated.close();}
      });
      await tab.goto(origin+'/#otkryt-21');
      await visible('#home-view-link');
      assert.equal(await one('#home-view-link').getAttribute('href'),origin+'/trainers/oge-task6-fractions.html');
      assert.deepEqual(errors,[]);
      if (!failures.length) console.log('SCHOOL_RETURN_AND_WORKSHOP_OK',width);
      if(failures.length) break;
    } finally {await context.close();}
  }
  assert.deepEqual(failures,[]);
};
