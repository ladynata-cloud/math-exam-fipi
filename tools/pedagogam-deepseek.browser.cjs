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
      // The workshop prioritizes both learning routes above the ready-material catalog.
      await page.goto(origin+'/pedagogam/',{waitUntil:'domcontentloaded'});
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
        await page.locator('a[href="#'+id+'"]').first().click();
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
      const link=page.locator('a[href="'+route+'"]').first();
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
  const result={result:'PASS',assertions,widths:visited,externalChat:'not invoked'};
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n');
  console.log('DEEPSEEK_COURSE_BROWSER '+JSON.stringify(result));
  return result;
}
module.exports={verifyDeepSeekCourse};
