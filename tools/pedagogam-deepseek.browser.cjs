// Chromium acceptance of the actual DeepSeek course, served from the PR checkout.
// This never opens DeepSeek or sends a prompt to any external service.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

async function verifyDeepSeekCourse(browser,artifactDir){
  const origin='http://127.0.0.1:8765';
  const route='/pedagogam/deepseek/';
  const lessons=['a1','a2','a3','a4','b1','b2','b3','b4','c1','c2'];
  const out=path.join(artifactDir,'deepseek');
  fs.mkdirSync(out,{recursive:true});
  const context=await browser.newContext({acceptDownloads:true});
  context.setDefaultTimeout(30000);
  const errors=[],external=[],visited=[];
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.origin===origin){await r.continue();return;}
    if(page.url().startsWith(origin+route))external.push(u.origin);
    await r.abort();
  });
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
  let assertions=0;
  function check(value,message){assert.ok(value,message);assertions++;}
  try{
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:900});
      // Both course routes live on the teaching resources shelf.
      await page.goto(origin+'/pedagogam/',{waitUntil:'domcontentloaded'});
      await page.locator('#library-creator > summary').click();
      check(await page.locator('#school-title').isVisible(),'Workshop heading '+width);
      for(const fragment of ['start-a','start-b']){
        const entry=page.locator('#teacher-workshop a[href="'+route+'#'+fragment+'"]');
        check(await entry.count()===1,'Unique workshop route '+fragment);
        await entry.scrollIntoViewIfNeeded();
        const box=await entry.boundingBox();
        check(box&&box.width>0&&box.height>=44&&box.x>=-1&&box.x+box.width<=width+1,'Usable workshop route '+fragment+' '+width);
        await entry.click();
        await page.waitForURL(origin+route+'#'+fragment);
        check(await page.locator('#'+fragment).isVisible(),'Correct route target '+fragment);
        await page.goto(origin+'/pedagogam/',{waitUntil:'domcontentloaded'});
        await page.locator('#library-creator > summary').click();
      }
      const response=await page.goto(origin+route,{waitUntil:'load'});
      check(response&&response.ok(),'Course HTTP status');
      await page.evaluate(()=>localStorage.removeItem('mathexam-deepseek-workshop-v1'));
      await page.reload({waitUntil:'load'});
      check(await page.locator('details.lesson').count()===10,'Ten lessons');
      check(await page.locator('#lesson-0').count()===1,'Introductory lesson');
      check(await page.locator('#progress').evaluate(e=>e.value)===0,'Fresh progress');
      check(await page.locator('textarea[id^="p-"]').count()===10,'Ten editable prompts');
      await page.screenshot({path:path.join(out,'intro-'+width+'.png')});
      for(const id of lessons){
        const lesson=page.locator('#'+id);
        // An actual outline click, not a DOM-forced open.
        await page.locator('nav.lesson-nav a[href="#'+id+'"]').click();
        await page.waitForURL(origin+route+'#'+id);
        await page.waitForFunction(x=>document.getElementById(x).open,id);
        check(await lesson.locator('textarea').isVisible(),'Prompt exposed '+id);
        check(await lesson.locator('[data-done]').isVisible(),'Progress checkbox '+id);
      }
      const overflow=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,elements:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left< -1||e.scrollWidth>e.clientWidth+8&&e.clientWidth>0)}).slice(0,25).map(e=>({tag:e.tagName,id:e.id,cls:String(e.className).slice(0,70),right:Math.round(e.getBoundingClientRect().right),width:e.clientWidth,scroll:e.scrollWidth,text:e.textContent.trim().slice(0,50)}))}));
      if(overflow.document>width+1)await page.screenshot({path:path.join(out,'overflow-'+width+'.png'),fullPage:true});
      check(overflow.document<=width+1,'Expanded layout at '+width+' '+JSON.stringify(overflow));
      await page.locator('#a1 textarea').fill('Учебный пример: x + 2 = 5');
      await page.locator('#a1 [data-copy]').click();
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Запрос скопирован'));
      check(await page.evaluate(()=>navigator.clipboard.readText())==='Учебный пример: x + 2 = 5','Actual clipboard contents');
      await page.locator('#a1 [data-done]').check();
      await page.locator('#b2 [data-done]').check();
      check(await page.locator('#progress').evaluate(e=>e.value)===2,'Progress increments');
      await page.goto(origin+route+'#b2',{waitUntil:'load'});
      await page.reload({waitUntil:'load'});
      await page.waitForFunction(()=>document.getElementById('b2').open);
      check(await page.locator('#b2 [data-done]').isChecked(),'Progress persists');
      check(await page.locator('#progress').evaluate(e=>e.value)===2,'Progress restored');
      await page.locator('#b2 [data-done]').uncheck();
      check(await page.locator('#progress').evaluate(e=>e.value)===1,'Progress decrements');
      await page.screenshot({path:path.join(out,'lesson-'+width+'.png')});
      visited.push(width);
    }
    const localLinks=await page.locator('a[href^="/"]').evaluateAll(nodes=>Array.from(new Set(nodes.map(a=>a.getAttribute('href')))));
    for(const href of localLinks){
      const response=await page.request.get(origin+href);
      check(response.ok(),'Local course link '+href);
    }
    const downloads=await page.locator('a[download]').evaluateAll(nodes=>Array.from(new Set(nodes.map(a=>a.getAttribute('href')))));
    check(downloads.length>=7,'Course downloads present');
    for(const href of downloads){
      const response=await page.request.get(origin+href);
      check(response.ok(),'Download status '+href);
      check((await response.body()).equals(fs.readFileSync(path.join(process.cwd(),href.slice(1)))),'Download bytes '+href);
    }
    await page.goto(origin+route+'#a1');
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#a1 a[download][href$=".html"]').click()]);
    check((await download.failure())===null,'Real download');
    check(fs.readFileSync(await download.path()).equals(fs.readFileSync('downloads/trainers/simple-equations-stepwise/simple-equations-stepwise.html')),'Browser download bytes');
    const [prompts]=await Promise.all([page.waitForEvent('download'),page.locator('a[href="/pedagogam/deepseek/prompts.txt"]').first().click()]);
    check((await prompts.failure())===null,'Prompt collection download');
    check(fs.readFileSync(await prompts.path()).equals(fs.readFileSync('pedagogam/deepseek/prompts.txt')),'Prompt collection bytes');
    check(await page.locator('a[data-mathexam-home-link][href="/"]').count()===1,'Standard home link');
    check(external.length===0,'No external requests during course: '+external.join(', '));
    check(errors.length===0,'No page errors during course: '+errors.join(', '));
    // Follow the real entry links from all three published teacher pages.
    for(const entry of ['/pedagogam/','/pedagogam/50-trenazherov/','/pedagogam/kak-skachat-i-adaptirovat-trenazher/']){
      const response=await page.goto(origin+entry,{waitUntil:'domcontentloaded'});
      check(response&&response.ok(),'Entry page '+entry);
      if(entry==='/pedagogam/')await page.locator('#library-creator > summary').click();
      // Check the course entry in the page, independently of the collapsed site menu.
      const link=page.locator('main a[href="'+route+'"]').first();
      check(await link.isVisible(),'Visible course entry '+entry);
      await link.click();
      await page.waitForURL(origin+route);
      check(await page.locator('#lesson-0').isVisible(),'Entry opens real course '+entry);
    }
  }finally{await context.close();}
  // Verify the manual selection fallback without calling external chat.
  const fallback=await browser.newContext();
  try{
    await fallback.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('test denied');}},configurable:true});
      document.execCommand=()=>false;
    });
    await fallback.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const p=await fallback.newPage();
    await p.goto(origin+route+'#a1');
    await p.locator('#a1 [data-copy]').click();
    await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Текст выделен'));
    check(await p.locator('#a1 textarea').evaluate(e=>e.selectionStart===0&&e.selectionEnd===e.value.length),'Manual copy fallback selects whole prompt');
  }finally{await fallback.close();}
  await verifyAuthorPaths(browser,origin,out);
  const result={result:'PASS',assertions,widths:visited,externalChat:'not invoked'};
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');
  console.log('DEEPSEEK_COURSE_BROWSER '+JSON.stringify(result));
  return result;
}
module.exports={verifyDeepSeekCourse};

async function verifyAuthorPaths(browser,origin,out){
  const route='/pedagogam/deepseek/', key='mathexam-deepseek-workshop-v1';
  for(const width of [320,390,768,1280]){
    const context=await browser.newContext({viewport:{width,height:856},acceptDownloads:true,reducedMotion:'reduce'});
    await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
    const errors=[],outbound=[];
    await context.route('**/*',req=>{
      const url=new URL(req.request().url());
      if(url.origin===origin)return req.continue();
      outbound.push(url.origin);return req.abort();
    });
    const page=await context.newPage();
    page.on('pageerror',err=>errors.push(String(err)));
    const one=sel=>page.locator(sel);
    const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'[]'),key);
    const check=async id=>{
      await page.waitForURL(origin+route+'#'+id);
      await one('#'+id+'[open] summary').waitFor();
      await one('#'+id+' [data-done]').check();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'overflow '+id+' '+width);
      await one('#'+id+' .next-step').click();
    };
    const compare=async id=>{
      const href=await one('#'+id+' a[download][href$=".html"]').getAttribute('href');
      const [download]=await Promise.all([
        page.waitForEvent('download'),
        one('#'+id+' button[data-source-text]').click()
      ]);
      assert.equal(download.suggestedFilename(),path.basename(href,'.html')+'.txt');
      assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync(path.join(process.cwd(),href.slice(1))));
    };
    try {
      page.setDefaultTimeout(7000);
      await page.goto(origin+route+'#start-b');
      await one('#b1[open] summary').waitFor();
      assert.deepEqual(await state(),[]);
      await compare('b1');
      await one('#path-b').click();
      await check('b1');
      await page.reload();
      assert.equal(await one('#path-b').getAttribute('href'),'#b2');
      assert.deepEqual(await state(),['b1']);
      await compare('b2');
      const prompt=await one('#p-b2').inputValue();
      assert.ok(prompt.includes('9,95')&&prompt.includes('12,44'));
      assert.ok(fs.readFileSync('pedagogam/deepseek/prompts.txt','utf8').includes(prompt));
      for(const id of ['b3','b4']) {
        const edit=await one('#p-'+id).inputValue();
        assert.match(edit,/округлен/);
        assert.ok(edit.includes('9,95')&&edit.includes('9,94'));
        assert.ok(fs.readFileSync('pedagogam/deepseek/prompts.txt','utf8').includes(edit));
      }
      for(const id of ['b2','b3','b4','c1'])await check(id);
      await page.waitForURL(origin+route+'#c2');
      assert.equal(await one('#from-b').isVisible(),true);
      assert.equal(await one('#from-a').isVisible(),false);
      await one('#c2 [data-copy="student-message"]').click();
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Инструкция скопирована'));
      assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await one('#student-message').textContent());
      await one('#c2 [data-done]').check();
      assert.match(await one('#c2 [data-path-note]').textContent(),/Путь Б пройден/);
      assert.match(await one('#count-b').textContent(),/6 из 6/);
      assert.match(await one('#count-a').textContent(),/2 из 6/);
      assert.deepEqual(await state(),['b1','b2','b3','b4','c1','c2']);
      await one('#c2 a[href="#choose-path"]').click();
      await page.screenshot({path:path.join(out,'author-path-'+width+'.png')});
      await one('#path-a').click();
      await one('#a1[open] summary').waitFor();
      await compare('a1');
      for(const id of ['a1','a2','a3','a4'])await check(id);
      await page.waitForURL(origin+route+'#c1');
      await page.waitForFunction(()=>!document.querySelector('#from-a').hidden);
      assert.match(await one('#c1 [data-path-note]').textContent(),/Путь А пройден/);
      assert.equal(await one('#progress').evaluate(el=>el.value),10);
      await page.reload();
      assert.equal(await one('#progress').evaluate(el=>el.value),10);
      await one('#c1 [data-done]').uncheck();
      assert.match(await one('#count-b').textContent(),/5 из 6/);
      assert.match(await one('#count-a').textContent(),/5 из 6/);
      assert.equal(await one('#path-a').getAttribute('href'),'#c1');
      assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
      console.log('TEACHER_PATHS_OK',width);
    }finally{await context.close()}
  }
  const isolated=await browser.newContext();
  try {
    await isolated.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}}));
    await isolated.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const p=await isolated.newPage();
    await p.goto(origin+route+'#b2');
    await p.locator('#b2 [data-done]').check();
    assert.match(await p.locator('#progress-note').textContent(),/вкладке/);
    assert.match(await p.locator('#count-b').textContent(),/1 из 6/);
  } finally {await isolated.close()}
}
