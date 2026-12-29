'use strict';
// Serve only this checkout. No accounts, service workers or network requests.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const origin='https://school.example',guide=origin+'/stereo-course/guide/';

async function fixture(browser,width,errors){
  const page=await browser.newPage({viewport:{width,height:800},serviceWorkers:'block'});
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>errors.push(page.url()+' '+error.message));
  await page.route('**/*',async route=>{
    const target=new URL(route.request().url());
    if(target.origin!==origin)return route.abort();
    const file=path.resolve(root,'.'+decodeURIComponent(target.pathname)+(target.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){
      if(['document','script','stylesheet'].includes(route.request().resourceType()))errors.push('Missing '+target.pathname);
      return route.fulfill({status:404,body:'missing'});
    }
    return route.fulfill({path:file});
  });
  return page;
}

async function journey(browser,width){
  const errors=[],page=await fixture(browser,width,errors);
  const cone='/stereo-course/merzlyak-11-advanced/#9.23';
  const sections='/stereo-course/sections/#starter-13';
  const angles='/ege-profil/part-two/#task/p2-15-line-plane-1/guided';
  const note='Сверю высоту и образующую';
  const active='#steps [aria-current="step"]';
  const open=mode=>page.click('#actions [data-do="'+mode+'"]');
  const section=id=>page.click('.drawer [data-section="'+id+'"]');
  const source=url=>'.book-list a[href="'+url+'"]';
  const jump=page.locator('#sg-link nav a');
  async function fits(){
    const w=await page.evaluate(()=>document.documentElement.scrollWidth);
    assert(w<=width+1,page.url()+' overflows '+width+' at '+w);
  }
  async function task(topic,i){
    await open('topics');
    await page.fill('#topic-query',topic==='cone'?'конус':topic==='sections'?'сечен':'угол');
    await page.click('#topic-list [href="#'+topic+'/0"]');
    if(i)await page.click('#steps [href="#'+topic+'/'+i+'"]');
    await page.locator(active+'[href="#'+topic+'/'+i+'"]').waitFor();
  }
  async function visit(url,hash){
    await page.click(source(url));await page.waitForURL(origin+url);
    await jump.waitFor();
    assert.equal(await jump.getAttribute('href'),'/stereo-course/guide/'+hash);
    await fits();
  }
  async function back(hash){
    await jump.click();await page.waitForURL(guide+hash);
    await page.locator(active+'[href="'+hash+'"]').waitFor();
    await fits();
  }
  try{
    await page.goto(origin+'/courses/#space');
    await page.click('#space h2 a[href="/stereo-course/guide/"]');
    await page.waitForURL(guide);
    await task('cone',2);
    await page.fill('#value','80');await page.press('#value','Enter');
    await page.locator('#question-box .notice.warm').waitFor();
    await page.click('.scratch summary');await page.fill('#notes',note);
    await open('materials');await section('books');
    const privateBook=page.locator('.book-list a[href*="/shestakov-"]');
    assert.match(await privateBook.getAttribute('rel'),/\bnofollow\b/);
    assert.equal(await privateBook.getAttribute('target'),'_blank');
    const pin=page.locator(source(cone)+' + button');
    await pin.click();assert.match(await pin.innerText(),/Мой учебник/);
    await visit(cone,'#cone/2');
    assert.match(await page.innerText('main'),/9\.23/);
    await back('#cone/2');
    assert.equal(await page.inputValue('#notes'),note);
    await page.locator('#more a[href="'+cone+'"]').waitFor();
    assert.equal(await page.inputValue('#value'),'80');
    await page.fill('#value','100');await page.press('#value','Enter');
    await page.locator('#result.ok').waitFor();
    assert.equal(await page.getAttribute(active,'title'),'С помощью');
    await open('materials');assert.match(await pin.innerText(),/Мой учебник/);
    await page.keyboard.press('Escape');

    await task('sections',0);
    await open('materials');await section('study');
    await visit(sections,'#sections/0');
    assert.match(await page.innerText('#lesson-title'),/Собираем первое сечение/);
    await page.locator('#sg-return a').click();
    await page.waitForURL(guide+'#sections/0');
    await page.locator(active+'[href="#sections/0"]').waitFor();await fits();

    await task('angles',2);
    await open('materials');await section('exam');
    await visit(angles,'#angles/2');
    assert.match(await page.innerText('main'),/№\s*14/);
    assert.equal(await page.innerText('main h1'),'Угол прямой с плоскостью');
    // The guided №14 route now asks for a proof before it exposes the calculation.
    const mode=page.locator('main .modes [aria-current="page"]');
    assert.equal(await mode.getAttribute('href'),new URL(angles,origin).hash);
    assert.equal(await mode.getAttribute('aria-label'),'С опорой по шагам');
    await page.getByRole('heading',{name:'Какой угол измеряем',exact:true}).waitFor();
    for(const [index,name] of ['Вдоль CC₁','Диагональ AC','∠C₁AC'].entries()){
      const proof=page.locator('main [data-construction="'+index+'"]');
      await proof.waitFor();
      assert.equal(await page.locator('#step-answer').count(),0);
      assert(await page.locator('#final-form').isHidden());
      await proof.getByRole('button',{name,exact:true}).click();
    }
    await page.getByRole('heading',{name:'Пункт а) · доводы собраны',exact:true}).waitFor();
    await page.getByRole('heading',{name:'Пункт б) · вычисления',exact:true}).waitFor();
    await page.locator('#step-answer').waitFor();
    const toggle=page.locator('#sg-link nav button'),pick=page.locator('#sg-link select');
    await toggle.click();assert.equal(await pick.inputValue(),'angles');
    await pick.selectOption('cone');
    await page.locator('#sg-link .links a[href="/stereo-course/guide/#cone"]').waitFor();
    assert.equal(await page.locator('#sg-link a[href*="/shestakov-"]').count(),0);
    await fits();await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    await back('#angles/2');

    await page.goto(origin+'/ege-profil/start/',{waitUntil:'networkidle'});
    assert(await page.evaluate(()=>!!window.StereoPaths));
    assert.equal(await page.locator('#sg-link').count(),0);
    await page.goto(origin+'/stereo-course/merzlyak-11-advanced/?embed=1#9.23',{waitUntil:'networkidle'});
    assert.equal(await page.locator('#sg-link,#sg-paths').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Stereometry round trips OK at '+width+'px');
  }catch(error){
    console.error(width,page.url(),errors);throw error;
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch();
  try{for(const width of [320,1280])await journey(browser,width);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
