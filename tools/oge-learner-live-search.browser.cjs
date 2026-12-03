'use strict';
// Exercise the actual public articles and their progressive enhancement in Chromium.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.gif':'image/gif','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  let f=path.resolve(root,'.'+decodeURIComponent(u.pathname));
  if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');
  fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res);
 }catch{res.writeHead(404).end();}
});
const slugs=['delenie-ugolkom','obyknovennye-drobi','procenty','lineynye-uravneniya','oge-geometriya'];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  for(const width of [360,1280]){
   const ctx=await browser.newContext({viewport:{width,height:850}});
   await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
   const p=await ctx.newPage();
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   const card=p.locator('.me-live');
   const action=id=>card.locator('[data-action="'+id+'"]');
   const answer=()=>card.locator('.me-live-answer').innerText();
   const fill=(sel,v)=>card.locator(sel).fill(String(v));
   // Exercise a physical Enter press as well as the original button path.
   const submit = (field, buttonId) => width === 360
    ? card.locator(field).press('Enter')
    : action(buttonId).click();
   async function advanceAfterFeedback() {
    assert(await action('next').evaluate(button => button === document.activeElement));
    if (width === 360) await action('next').press('Enter');
    else await action('next').click();
    assert.match(await card.innerText(), /Пример 2/);
   }
   for(const slug of slugs){
    errors.length=0;
    await p.goto(base+'/topics/'+slug+'/',{waitUntil:'domcontentloaded'});
    await card.locator('.me-live-work').waitFor({state:'visible'});
    assert.equal(await card.count(),1,slug);
    const dims=await card.evaluate(el=>({w:el.clientWidth,scroll:el.scrollWidth}));
    assert(dims.scroll<=dims.w+2,slug+' has no horizontal overflow at '+width);
    if(slug==='obyknovennye-drobi'){
     await action('den-12').click();assert.match(await answer(),/не самое маленькое/);
     await action('den-6').click();await fill('[data-first]',3);await fill('[data-second]',2);
     await submit('[data-second]','convert');await fill('[data-sum]',6);await action('sum').click();assert.match(await answer(),/Сложи 3 и 2/);
     await fill('[data-sum]',5);await submit('[data-sum]','sum');assert.match(await answer(),/Верно/);
     await advanceAfterFeedback();
    }
    if(slug==='delenie-ugolkom'){
     await fill('[data-answer]',3);await action('check').click();assert.match(await answer(),/Пока нет/);
     for(const x of [2,24,3,36,3,36,0]){await fill('[data-answer]',x);await submit('[data-answer]','check');}
     assert.match(await answer(),/23 × 12 = 276/);await advanceAfterFeedback();
    }
    if(slug==='procenty'){
     await card.locator('input[type=range]').evaluate(el=>{el.value='25';el.dispatchEvent(new Event('input',{bubbles:true}));});
     assert.equal(await card.locator('.discount').count(),25);
     await action('target').click();await fill('[data-answer]',500);await action('price').click();assert.match(await answer(),/скидку, а не новую цену/);
     await fill('[data-answer]',1500);await submit('[data-answer]','price');assert.match(await answer(),/платим 1500/);
     await advanceAfterFeedback();
    }
    if(slug==='lineynye-uravneniya'){
     await action('wrong').click();assert.match(await answer(),/только слева/);
     await action('next').click();await action('wrong').click();assert.match(await answer(),/не оставляет один x/);
     await action('next').click();assert.match(await answer(),/x = 3/);
     await action('new').click();assert.match(await card.innerText(),/Пример 2/);
    }
    if(slug==='oge-geometriya'){
     await card.locator('input[type=range]').evaluate(el=>{el.value='75';el.dispatchEvent(new Event('input',{bubbles:true}));});
     await action('wrong').click();assert.match(await answer(),/двух разных формах/);
     await action('guess').click();await action('assemble').click();
     assert.equal(await card.locator('[data-expr]').innerText(),'48° + 75° + 57° = 180°');
     assert.equal(await card.locator('[data-wedges] path').count(),4);
     assert(await card.locator('[data-wedges]').isVisible(),'assembled angle must be visible, not merely present in the DOM');
     await action('predict').click();
     const guess=card.locator('[data-answer]'), slider=card.locator('input[type=range]');
     assert.equal(await slider.inputValue(),'55','use a fresh shape after exploring B=75');
     assert.equal(await card.locator('[data-c]').textContent(),'C: ?');
     assert.equal(await card.locator('[data-expr]').textContent(),'');
     assert(!await card.locator('[data-wedges]').isVisible());
     assert(await guess.evaluate(e=>e===document.activeElement));
     assert(await guess.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16&&e.getBoundingClientRect().width>=44));
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     await guess.fill('103');await guess.press('Enter');assert.match(await answer(),/сумма двух/);
     await guess.fill('125');await guess.press('Enter');assert.match(await answer(),/только один/);
     await guess.fill('7 7');await guess.press('Enter');assert.match(await answer(),/Введи число/);
     assert.equal(await card.locator('[data-c]').textContent(),'C: ?');
     await guess.fill('77,0');await guess.press('Enter');
     assert.equal(await card.locator('[data-c]').textContent(),'C: 77°');
     assert.equal(await card.locator('[data-expr]').textContent(),'48° + 55° + 77° = 180°');
     assert(await action('predict').evaluate(e=>e===document.activeElement));
     await action('predict').press('Enter');assert.equal(await slider.inputValue(),'82');
     for(const b of [30,64,75,85]){
      await slider.evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}));},String(b));
      assert.equal(await guess.inputValue(),'');
      assert.equal(await card.locator('[data-c]').textContent(),'C: ?');
      assert(!await card.locator('[data-wedges]').isVisible());
      // Recover the angle from actual SVG vertex vectors independently of the lesson's answer key.
      const measured=await card.locator('[data-tr]').evaluate(poly=>{
       const [a,b,c]=Array.from(poly.points), ax=a.x-c.x,ay=a.y-c.y,bx=b.x-c.x,by=b.y-c.y;
       return Math.acos((ax*bx+ay*by)/(Math.hypot(ax,ay)*Math.hypot(bx,by)))*180/Math.PI;
      });
      assert(Math.abs(measured-(180-48-b))<0.001);
      await guess.fill(String(Math.round(measured)));await guess.press('Enter');
      assert.match(await answer(),/Верно/);
     }
     await action('reset').click();
     assert.equal(await card.locator('[data-c]').textContent(),'C: 65°');
     assert(!await guess.isVisible());assert.equal(await slider.inputValue(),'67');
    }
    assert.deepEqual(errors,[],slug+' runtime errors');
   }
   await ctx.close();
  }
  const books=[
   {path:'/courses/vilenkin-6-part-1/textbook.html',lesson:'fraction',hash:'#unit/8',heading:/кратное/i},
   {path:'/school/nikolsky10/',lesson:'log',hash:'#lesson/p39',heading:/логарифм/i},
   {path:'/geometry-course/textbook/',lesson:'geometry',target:'/geometry-course/trainers/ch4-p1-t1-angle-sum-lab.html'}
  ];
  for(const width of [360,768,1280]){
   const ctx=await browser.newContext({viewport:{width,height:850}});
   await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
   const p=await ctx.newPage();
   for(const book of books){
    await p.goto(base+book.path);
    const demo=p.locator('[data-live-lesson="'+book.lesson+'"]');
    await demo.waitFor({state:'visible'});
    if(book.lesson==='fraction'){
     await demo.locator('[data-action="den-6"]').click();
     assert.match(await demo.innerText(),/НОК = 6/);
    }else if(book.lesson==='log'){
     const slider=demo.locator('input[type="range"]');
     await slider.focus();await slider.press('Home');
     for(let i=0;i<5;i++)await slider.press('ArrowRight');
     assert.match(await demo.locator('[data-log]').innerText(),/8 = 3/);
    }else{
     await demo.locator('summary').click();
     await demo.locator('[data-action="guess"]').click();
     await demo.locator('[data-action="assemble"]').click();
     assert.match(await demo.locator('[data-expr]').innerText(),/180°/);
    }
    await demo.locator('.me-live-primary').click();
    if(book.hash){
     await p.waitForURL(url=>url.hash===book.hash);
     await demo.waitFor({state:'hidden'});
     assert.match(await p.locator('body').innerText(),book.heading);
    }else{
     await p.waitForURL(url=>url.pathname===book.target);
     assert.match(await p.title(),/угл/i);
    }
    await p.goto(base+book.path+'?embed=1');
    assert.equal(await demo.isVisible(),false,'embedded textbook keeps its own workspace');
   }
   await ctx.close();
  }
  const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:360,height:800}});
  const p=await nojs.newPage();
  for(const slug of slugs){await p.goto(base+'/topics/'+slug+'/');assert(await p.locator('.me-live-fallback').isVisible());assert(await p.locator('.me-live-primary').isVisible());}
  await nojs.close();
  console.log('LIVE_SEARCH_ENTRY_BROWSER_OK: five public entrances, two widths, wrong answers and successful routes, no-JS fallbacks; three textbook routes and embed isolation at three widths');
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
