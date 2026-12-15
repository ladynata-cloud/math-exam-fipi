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
    const back = one('#mx-school-return a');
    async function check(tag) {
      await tab.evaluate(()=>document.fonts.ready);
      const metrics=await tab.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth}));
      console.log('School route',tag,width,metrics);
      await tab.screenshot({path:path.join(out,'path-'+tag+'-'+width+'.png'),animations:'disabled'});
    // Visual review of this synthetic run, outside of the live website.
    if ((width===1280 && ['entrance','topic','shelf','exercise','teacher','webcoding'].includes(tag)) ||
        width===320 && ['entrance','topic','return','exercise','teacher','webcoding'].includes(tag)) {
      const jpeg=await tab.screenshot({type:'jpeg',quality:57,animations:'disabled'});
      const resized=await tab.evaluate(async (encoded)=>{
        const pic=new Image();
        pic.src='data:image/jpeg;base64,'+encoded;
        await pic.decode();
        const c=document.createElement('canvas');
        c.width=Math.min(790,pic.naturalWidth);
        c.height=Math.floor(pic.naturalHeight*c.width/pic.naturalWidth);
        c.getContext('2d').drawImage(pic,0,0,c.width,c.height);
        return c.toDataURL('image/jpeg',0.6).split(',')[1];
      },jpeg.toString('base64'));
      for (let i=0;i<resized.length;i+=3200) console.log('MXQA-'+tag+'-'+width+' '+resized.slice(i,i+3200));
    }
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
      await visible('.mx-school-roles');
      await check('entrance');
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
      assert.equal(await back.getAttribute('href'),'/'+'#procenty');
      await check('return');
      await back.click();
      await tab.waitForURL(origin+'/#procenty');
      await one('#procenty .picker-back').click();
      await tab.waitForURL(origin+'/#vybor');
      });
      await journey('catalogue',async()=>{
      await tab.goto(origin+'/courses/');
      await one('header .logo').click();
      await visible('.mx-school-roles');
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
      if(width===1280) {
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
      await visible('.mx-school-roles');
      await one('.mx-school-roles a[href="/courses/"]').click();
      await visible('#mx-school-return');
      await one('.mx-grade button').filter({hasText:/^7$/}).click();
      await one('#mx-grade-resources a[href="/grade7/"]').click();
      await tab.waitForURL(origin+'/grade7/');
      assert.equal(await back.getAttribute('href'),'/courses/');
      await back.click();
      await tab.waitForURL(origin+'/courses/');
      await visible('.mx-grade button[aria-pressed="true"]');
      assert.equal(await one('.mx-grade button[aria-pressed="true"]').innerText(),'7');
      });
      await journey('teaching',async()=>{
      await tab.goto(origin+teacher);
      await visible('#mx-school-query');
      assert.equal(await one('.work-map a:visible').count(),4);
      await check('teacher');
      await one('.work-map a[href="#lesson-board"]').click();
      assert.equal(await one('#lesson-board a[href="/trainers/group-board.html"]').count(),1);
      assert.equal(await one('#lesson-board a[href="/trainers/trainer-board.html"]').count(),1);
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
