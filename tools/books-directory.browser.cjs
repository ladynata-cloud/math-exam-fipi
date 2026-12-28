'use strict';
// From repository root with Playwright, without external calls or real accounts.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),origin='https://school.example';
async function load(page){
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(root+path.sep))return route.abort();
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    if(!fs.existsSync(file))return route.fulfill({status:404,body:'missing'});
    return route.fulfill({path:file});
  });
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  try{
    const nojs=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:700}});
    await load(nojs);await nojs.goto(origin+'/courses/');
    assert(await nojs.locator('.chapter-index a').first().isVisible());
    const hrefs=await nojs.locator('#library .course-group a').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
    for(const href of hrefs.filter(href=>href.startsWith('/'))){
      const url=new URL(href,origin);
      assert(fs.existsSync(path.join(root,url.pathname,url.pathname.endsWith('/')?'index.html':'')),href);
    }
    for(const target of ['/school/nelin/','/trainers/muravin7/','/school/index.html#book/source-78','/school/index.html#book/source-113','/trainers/merzlyak9-2014/','/school/m9-exercises/','/courses/vilenkin-5/','/courses/vilenkin-6/','/school/peterson6/textbook/','/geometry-course/ichenskaya-7-works/'])assert(hrefs.includes(target),target);
    await nojs.close();
    for(const g of [5,6]){
      const saved=await browser.newPage();await load(saved);
      await saved.addInitScript(g=>localStorage.setItem('mathExam.publicLesson.v1','catalog-courses-vilenkin-'+g),g);
      await saved.goto(origin+'/courses/');
      await saved.locator('.mx-pinned a[href="/courses/vilenkin-'+g+'/"]').first().waitFor();
      assert.equal(await saved.evaluate(()=>localStorage.getItem('mathExam.publicLesson.v1')),'catalog-courses-vilenkin-'+g);
      await saved.close();
    }
    const errors=[];
    for(const width of [320,390,768,1280]){
      const page=await browser.newPage({viewport:{width,height:800}});
      await load(page);page.setDefaultTimeout(30000);
      page.on('pageerror',err=>errors.push(err.message));
      const check=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width+' '+page.url());
      await page.goto(origin+'/courses/');
      const grade=page.locator('.mx-choice[aria-controls=mx-grade-resources]');
      await grade.first().waitFor();await check();
      for(const g of ['5','6','7','8','9','10–11']){
        const choice=grade.filter({hasText:new RegExp('^'+g+'$')});await choice.click();
        if(g==='5'||g==='6')assert(await page.locator('#mx-grade-resources a[href="/courses/vilenkin-'+g+'/"]').isVisible());
        const found=await page.locator('.course-group:visible').evaluateAll(els=>els.map(el=>el.dataset.grades));
        assert(found.length>=3&&found.every(s=>s.split(' ').includes(g)),g);
        await check();
      }
      await page.locator('.mx-show-all').click();
      // The source catalogue now includes the Soviet textbook collection too.
      assert.deepEqual(await page.locator('.course-group:visible').evaluateAll(groups=>groups.map(g=>g.id)),[
        'class-5','class-6','class-7','class-8','class-9','plane','class-10-11',
        'probability','space','soviet-books','arithmetic','skills','exams'
      ]);
      await grade.filter({hasText:/^8$/}).click();
      await page.locator('#class-8 a[href$="source-78"]').first().click();
      await page.locator('#section-term').fill('43');
      assert(await page.locator('.skill-row:visible').count()>=1);
      await check();
      const back=page.locator('#mx-school-return a');await back.waitFor();
      assert.equal(await back.getAttribute('href'),'/courses/#class-8');await back.click();
      await page.locator('.mx-choice[aria-pressed=true]').waitFor();
      assert.equal(await page.locator('.mx-choice[aria-pressed=true]').textContent(),'8');
      await page.locator('.book-tools a[href$="#books"]').click();
      const field=page.locator('#book-search');await field.waitFor();await check();
      assert(await page.locator('body > .layout + nav.oge-wayfinding').isVisible());
      const toggle=page.locator('.workshop-sections');
      if(width<681){
        assert(await toggle.isVisible());
        await toggle.press('Enter');
        const here=page.locator('#workshop-menu [aria-current=location]');
        assert.equal(await here.textContent(),'По учебнику');
        assert(await here.isVisible());
        await check();await here.press('Escape');
        assert(await toggle.evaluate(b=>b===document.activeElement));
        assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      }else assert(await page.locator('#workshop-menu').isVisible());
      await field.fill('Петерсон 6');
      assert.equal(await page.locator('#book-list article a').first().getAttribute('href'),'peterson6/');
      for(const [query,href] of [['Макарычев 8 2024','makarychev8/'],['Атанасян 7 класс','../geometry-course/index.html'],['Погорелов','../geometry-pogorelov/'],['Иченская','../geometry-course/ichenskaya-7-works/']]){
        await field.fill(query);
        assert.equal(await page.locator('#other-courses a').count(),1);
        assert.equal(await page.locator('#other-courses a').getAttribute('href'),href);
        assert(await page.locator('#book-empty').isHidden());
      }
      await field.fill('Рубин 8 класс');
      const card=page.locator('#book-list article');assert.equal(await card.count(),1);
      assert.equal(await card.getAttribute('data-edition'),'source-74');
      await field.fill('Тюрин');await page.locator('#book-grade').selectOption('8');
      assert.equal(await card.count(),1);assert.equal(await card.getAttribute('data-edition'),'source-113');
      await card.locator('a[href^="#book/"]').click();
      await page.locator('#section-term').fill('пересечении');
      const first=page.locator('[data-value="source-113/1"]');
      assert(await first.isVisible());await first.click();await page.locator('[data-book-return]').click();
      await first.waitFor();
      assert.equal(await page.locator('#section-term').inputValue(),'пересечении');
      assert(await first.evaluate(b=>b===document.activeElement));
      await page.locator('main a[href="#books"]').first().click();await field.waitFor();
      assert.equal(await field.inputValue(),'Тюрин');
      assert.equal(await page.locator('#book-grade').inputValue(),'8');
      await page.locator('[data-reset-books]').click();await page.locator('#book-kind').selectOption('print');
      assert(await card.count()>0);assert.equal(await card.count(),await card.locator('[href^="#print/"]').count());
      await page.locator('[data-reset-books]').click();await field.fill('Алимов 11');
      assert.equal(await page.locator('[data-edition="source-18"]').count(),1);
      await field.fill('неттакогословавкниге');assert(await page.locator('#book-empty').isVisible());
      await check();await page.close();
    }
    assert.deepEqual(errors,[]);console.log('BOOK_DIRECTORY_OK',hrefs.length,'links, no JS, grades, editions, print, return and focus');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
