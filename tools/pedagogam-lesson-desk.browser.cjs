'use strict';
// Exercises in the teacher's own tab and the standalone pupil file.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

module.exports=async function verifyDesk(browser,out,packs) {
  const origin='http://127.0.0.1:8765', base=origin+'/pedagogam/';
  const topics=[
    ['procenty',2,'120','480','90','270','скидк'],
    ['drobi',1,'2/7','14/20','2/9','0,5','меньше'],
    ['delenie',0,'14','104','15','105','84'],
    ['uravneniya',3,'1','5','28','7','−1'],
    ['treugolniki',4,'K','L','C','A','KL']
  ];
  const offline=await browser.newContext({offline:true,viewport:{width:320,height:760}});
  const local=await offline.newPage();
  local.setDefaultTimeout(5000);
  const localErrors=[];
  local.on('pageerror',x=>localErrors.push(x.message));
  const pupil=(page,id)=>page.locator('[data-pupil="'+id+'"]');
  async function input(page,value) {
    if (/^[A-Z]$/.test(value)) {
      await pupil(page,'group').getByRole('button',{name:value,exact:true}).click();
    } else await pupil(page,'value').fill(value);
    await pupil(page,'check').click();
  }
  async function fits(page) {
    const metrics=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
    assert.ok(metrics[1]<=metrics[0]+1,'no overflow '+metrics);
  }
  try {
    for(const width of [320,390,768,1280]) {
      const context=await browser.newContext({viewport:{width,height:820},acceptDownloads:true,reducedMotion:'reduce'});
      const errors=[];
      await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
      await context.route('**/*',q=>new URL(q.request().url()).origin===origin?q.continue():q.abort());
      const tab=await context.newPage();
      tab.on('pageerror',x=>errors.push(x.message));
      tab.setDefaultTimeout(7000);
      const at=s=>tab.locator(s);
      const desk=k=>at('[data-md="'+k+'"]');
      const view=async tag=>{
        await tab.evaluate(()=>document.fonts.ready);
        await fits(tab);
        await tab.screenshot({path:path.join(out,tag+'-'+width+'.png'),animations:'disabled'});

      };
      try {
        await tab.goto(base);
        await at('#library-tools > summary').click();
        await at('#library-creator > summary').click();
        await at('.md-feature a').first().waitFor();
        assert.equal(await at('.work-map a').count(),4);
        await view('atelier');
        const launcher=at('.md-head .launcher');
        assert.equal(await launcher.evaluate(el=>getComputedStyle(el).position),'static');
        await launcher.click();
        await at('#maxexam-public-assistant .panel a[href="/pedagogam/#materialy-webcoding"]').first().waitFor();
        await tab.keyboard.press('Escape');
        assert.equal(await launcher.getAttribute('aria-expanded'),'false');
        await at('.md-feature a[href="#materialy-webcoding"]').click();
        await tab.waitForURL(base+'#materialy-webcoding');
        assert.ok(await at('.md-studio').evaluate(el=>el.getBoundingClientRect().top<innerHeight));
        await view('myhint');
        await desk('choose').selectOption('treugolniki');
        assert.ok((await desk('question').innerText()).includes('KLM'));
        await at('#md-hint').fill('Вопрос об угле');
        await desk('choose').selectOption('procenty');
        assert.ok((await at('#md-hint').inputValue()).includes('600'));
        await desk('choose').selectOption('treugolniki');
        assert.equal(await at('#md-hint').inputValue(),'Вопрос об угле');
        await desk('choose').selectOption('procenty');
        await at('.work-map a[href="#materialy"]').click();
        await tab.waitForURL(base+'#materialy');
        await tab.reload();
        await at('.md-code-link').waitFor();
        await tab.waitForFunction(()=>{
          const link=document.querySelector('.md-code-link').getBoundingClientRect();
          const header=document.querySelector('header.site-header').getBoundingClientRect();
          return link.top>=header.bottom-1 && link.bottom<=innerHeight;
        });
        await view('desk');
        assert.equal(await at('#materialy article').count(),5);
        assert.equal(await at('.md-studio a[href$="#start-a"]').count(),1);
        assert.equal(await at('.md-studio a[href$="#start-b"]').count(),1);
        for (const [key,n,wrong,right,again,last,reason] of topics) {
          const pack=packs[n], selected=at('[data-topic="'+key+'"]');
          await selected.click();
          assert.equal(await selected.getAttribute('aria-pressed'),'true');
          assert.equal(await desk('set').getAttribute('href'),'/pedagogam/materialy/'+pack.slug+'/');
          await at('[data-mode="error"]').click();
          assert.ok((await desk('context').textContent()).includes(pack.grade));
          assert.ok((await desk('slip').innerText()).length>20);
          for(const detail of await at('[data-panel="error"] details summary').all()){
            await detail.click();await fits(tab);await detail.click();
          }
          const target=await desk('related').getAttribute('href');
          assert.ok((await tab.request.get(origin+target)).ok(),target);
          await at('[data-mode="sheet"]').click();
          assert.equal(await at('[data-version]').count(),pack.variants.length);
          assert.equal(await at('[data-version][aria-pressed=true]').count(),1);
          if(width<=390)assert.ok(await at('[data-version]').evaluateAll(buttons=>
            buttons.every(b=>b.getBoundingClientRect().width>=100)),'readable variant labels');
          for(const [opt,variant] of pack.variants.entries()) {
            await at('[data-version="'+opt+'"]').click();
            const pageNo=opt*(n===4?2:1)+1;
            const pdf='/pedagogam/materialy/'+pack.slug+'/zadaniya.pdf#page='+pageNo;
            assert.equal(await desk('pdf').getAttribute('href'),pdf);
            await desk('copy').click();
            await tab.waitForFunction(()=>document.querySelector('[data-md="note"]').textContent.includes('скопировано'));
            const value=await tab.evaluate(()=>navigator.clipboard.readText());
            assert.equal(value,await at('#md-letter').inputValue());
            assert.ok(value.includes('Вариант '+variant.name)&&value.endsWith('https://mathexam.space'+pdf));
            assert.ok(!/otvety|#answers|\.zip|index\.html/.test(value));
            if(n===4)assert.ok(value.includes(opt?'3–4':'1–2'));
            else assert.ok(value.includes('страница '+pageNo+'.'));
            assert.equal(await desk('answers').isVisible(),false);
            await fits(tab);
          }
          if (key==='procenty') {
            await at('#materialy').evaluate(e=>e.scrollIntoView());
            await view('deskletter');
          }
          const literal='Вопрос по теме '+key+' <b>без разметки</b> </script><script>window.injected=1</script>';
          await at('#md-hint').fill(literal);
          await desk('try').click();
          await at('dialog.md-display[open]').waitFor();
          assert.equal(await pupil(tab,'clue').innerText(),literal);
          assert.equal(await pupil(tab,'clue').locator('b,script').count(),0);
          await tab.keyboard.press('Escape');
          await at('dialog.md-display').waitFor({state:'detached'});
          assert.equal(await desk('try').evaluate(e=>document.activeElement===e),true);
          if (width===320) {
            const [download]=await Promise.all([tab.waitForEvent('download'),desk('download').click()]);
            assert.equal(download.suggestedFilename(),'mathexam-'+key+'.html');
            const file=path.join(out,download.suggestedFilename());
            await download.saveAs(file);
            const html=fs.readFileSync(file,'utf8');
            await at('.md-edit summary').click();
            const [source]=await Promise.all([tab.waitForEvent('download'),desk('source').click()]);
            assert.equal(source.suggestedFilename(),'mathexam-'+key+'.txt');
            assert.deepEqual(fs.readFileSync(await source.path()),fs.readFileSync(file));
            await desk('promptCopy').click();
            await tab.waitForFunction(()=>document.querySelector('[data-md="promptNote"]').textContent.includes('скопирован'));
            const prompt=await tab.evaluate(()=>navigator.clipboard.readText());
            assert.equal(prompt,await at('#md-prompt').inputValue());
            assert.ok(prompt.includes('Измени только вторую.')&&prompt.includes(await selected.innerText()));
            assert.ok(!prompt.includes(literal));
            await at('.md-edit summary').click();
            assert.ok(!/otvety|#answers|md-letter|<iframe|https?:\/\/mathexam/.test(html));
            await local.goto(pathToFileURL(file).href);
            await fits(local);
            assert.equal(await local.evaluate(()=>!!window.injected),false);
            await pupil(local,'check').click();
            assert.match(await pupil(local,'message').innerText(),/Сначала/);
            await pupil(local,'help').click();
            assert.equal(await pupil(local,'clue').innerText(),literal);
            if(key==='drobi'||key==='procenty') {
              assert.ok(await pupil(local,'model').isHidden());
              await pupil(local,'help').click();
              assert.ok(await pupil(local,'model').isVisible());
              await pupil(local,'help').click();
              assert.ok(await pupil(local,'model').isHidden());
            }
            await input(local,wrong);
            assert.ok((await pupil(local,'message').innerText()).includes(reason));
            await input(local,right);
            await pupil(local,'next').click();
            assert.equal(await pupil(local,'clue').isVisible(),false);
            await input(local,again);
            assert.ok(await pupil(local,'next').isHidden());
            await input(local,last);
            assert.match(await pupil(local,'summary').innerText(),/подсказки и исправления.+после исправления по отзыву/);
            await pupil(local,'next').click();
            await input(local,right);
            await pupil(local,'next').click();
            await input(local,last);
            const repeat=await pupil(local,'summary').innerText();
            assert.match(repeat,/Повтор тех же заданий.+сразу при повторе.+сразу при повторе/);
            assert.doesNotMatch(repeat,/с первой попытки/);
            await fits(local);
          }
          await desk('reset').click();
          await at('[data-mode="class"]').click();
          await desk('board').click();
          const screen=at('dialog.md-display[open]');
          await screen.waitFor();
          assert.equal(await screen.locator('a,[data-md="answers"]').count(),0);
          assert.equal(await pupil(tab,'clue').isVisible(),false);
          if(key==='procenty')await view('projection');
          await pupil(tab,'help').click();
          assert.equal(await pupil(tab,'clue').innerText(),await at('#md-hint').inputValue());
          await pupil(tab,'help').click();
          assert.ok((await pupil(tab,'clue').innerText()).length>(await at('#md-hint').inputValue()).length);
          await input(tab,right);
          await pupil(tab,'next').click();
          await input(tab,last);
          assert.match(await pupil(tab,'summary').innerText(),/Второе — с первой попытки без подсказки/);
          await screen.locator('.md-back').click();
          await screen.waitFor({state:'detached'});
          await fits(tab);
        }
        await at('#md-hint').fill('   ');
        await desk('try').click();
        assert.equal(await at('dialog.md-display').count(),0);
        assert.match(await desk('result').innerText(),/Напишите/);
        await at('[data-topic="procenty"]').click();
        assert.ok((await at('#md-hint').inputValue()).includes('600'));
        await tab.goto(base+'#materialy-drobi');
        await at('[data-topic="drobi"][aria-pressed=true]').waitFor();
        await at('[data-mode="error"]').click();
        await desk('related').click();
        await at('#mx-school-return a').waitFor();
        assert.equal(await at('#mx-school-return a').getAttribute('href'),'/pedagogam/#materialy-drobi');
        await at('#mx-school-return a').click();
        await at('[data-topic="drobi"][aria-pressed=true]').waitFor();
        await desk('choose').selectOption('treugolniki');
        await tab.waitForURL(base+'#materialy-webcoding-treugolniki');
        assert.equal(await at('.md-code-link').getAttribute('href'),'#materialy-webcoding-treugolniki');
        await tab.reload();
        await at('[data-topic="treugolniki"][aria-pressed=true]').waitFor();
        assert.equal(await desk('choose').inputValue(),'treugolniki');
        await desk('related').click();
        await at('#mx-school-return a').waitFor();
        assert.equal(await at('#mx-school-return a').getAttribute('href'),'/pedagogam/#materialy-webcoding-treugolniki');
        await at('#mx-school-return a').click();
        await at('[data-topic="treugolniki"][aria-pressed=true]').waitFor();
        assert.deepEqual(errors,[]);
        console.log('TEACHER_DESK_OK',width);
      } finally {await context.close()}
    }
    assert.deepEqual(localErrors,[]);
  } finally {await offline.close()}
};
