'use strict';
// A separate context for each run. Exercise the full path, including a clean
// repeat after help, and keep the original planimetry results in that profile.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const engines=require('playwright');
const root=path.resolve(__dirname,'..');
const chapter=require('../soviet-math/courses/pogorelov-space.json');
const engine=process.env.BOOKS_ENGINE||'chromium';
const offline=process.env.SPACE_OFFLINE;
const origin=process.env.BOOKS_ORIGIN||'https://math.test';
const catalog=offline?pathToFileURL(path.resolve(offline,'index.html')).href:origin+'/soviet-math/courses/';
const course=id=>new URL(id+(offline?'.html':'/'),catalog).href;
const start=course('pogorelov-space');
const prefix='mathExam.sovietBooks.v1.';
const lessons=chapter.flatMap((part,i)=>[...part.lessons,{id:'check-'+(i+1),tasks:part.checks}]);
// Independent answer table in the order of the printed sheets.
const answers=[
  [2,6,4],[11,17,5],[10,9,35],[8,24,20],[15,8,13],[40,17,481],[11,7,26],
  [8,13,9],[15,40,60],[-8,-4,5],[144,7,10],[60,12,120],[15,121,128],[3,104,360],
  [48,20,5],[24,20,81],[12,24,13],[330,9,512],[108,18,380],[48,2500,90],[17,152,57]
];
async function run(browser,width){
  const ctx=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  ctx.setDefaultTimeout(7500);
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  if(offline)await ctx.setOffline(true);
  else if(!process.env.BOOKS_ORIGIN)await ctx.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)?r.fulfill({path:f}):r.abort();
  });
  const old=prefix+'pogorelov.order-0';
  try{
    let p=await ctx.newPage();
    await p.goto(catalog);
    await p.locator('[data-book="pogorelov"]').press('Enter');
    await p.waitForURL(course('pogorelov'));
    await p.locator('.print-links a[href*="pogorelov-space"]').press('Enter');
    await p.waitForURL(start);
    await p.evaluate(k=>localStorage.setItem(k,'{"draft":"23","error":true}'),old);
    assert.equal(await p.locator('.toc-link').count(),21);
    await p.locator('#start').press('Enter');
    for(const [i,l] of lessons.entries()){
      await p.waitForURL(start+'#'+l.id);
      const panel=p.locator('article#'+l.id);
      await panel.waitFor();
      assert(await panel.locator('h2').first().evaluate(h=>h===document.activeElement),l.id+' heading');
      if(l.source){
        assert.equal(await panel.locator('.source').innerText(),l.source);
        const zoom=panel.locator('.week-zoom');
        await zoom.press('Enter');
        const svg=p.locator('dialog[open] svg');
        await svg.waitFor();
        assert.equal(await svg.getAttribute('aria-label'),await panel.locator('figure svg').getAttribute('aria-label'));
        assert(await svg.evaluate(el=>[...el.querySelectorAll('text')].every(t=>{
          const {x,y,width,height}=t.getBBox(),v=el.viewBox.baseVal;
          return x>=0 && y>=0 && x+width<=v.width && y+height<=v.height;
        })),l.id+' drawing bounds');
        await p.keyboard.press('Escape');
        await svg.waitFor({state:'detached'});
        assert(await zoom.evaluate(el=>el===document.activeElement),l.id+' lost keyboard focus');
      }
      for(const [j,t] of l.tasks.entries()){
        const box=panel.locator('.task').nth(j);
        const input=box.locator('input');
        const submit=async v=>{await input.fill(v);await input.press('Enter');};
        const correct=answers[i][j];
        assert.equal(String(correct),t.a,l.id);
        await submit(t.wrong);
        assert.equal(await box.locator('.feedback').textContent(),t.feedback);
        for(const [selector,expected] of [['hint',t.hint],['answer',t.solution]]){
          const details=box.locator('.'+selector);
          await details.locator('summary').press('Enter');
          assert.equal(await details.locator('p:visible').textContent(),expected);
        }
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),l.id+' horizontal overflow');
        await submit((2*correct)+'/2');
        assert.match(await box.getAttribute('class'),/needs-repeat/);
        await box.locator('button.redo').press('Enter');
        assert.equal(await input.inputValue(),'');
        assert(await box.locator('.answer').isHidden());
        await submit(String(correct).replace('-','−'));
        assert.match(await box.locator('.feedback').innerText(),/Повторено самостоятельно/);
        assert.doesNotMatch(await box.getAttribute('class'),/needs-repeat|independent/);
      }
      if(i+1<lessons.length)await panel.locator('.pager .button').press('Enter');
    }
    await p.close();
    p=await ctx.newPage();
    await p.goto(start);
    assert.equal(await p.locator('.solved:not(.needs-repeat)').count(),63);
    assert.equal(await p.locator('.complete').count(),21);
    assert.match(await p.locator('#progress').innerText(),/18 из 18.*3 из 3.*0 из 63/);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),old),'{"draft":"23","error":true}');
    assert.deepEqual(errors,[]);
    console.log('POGORELOV_SPACE_BROWSER_OK',engine,width,offline?'offline':origin,'63 mistakes, hints, solutions, repeats, 18 drawings, keyboard and reopen');
  }finally{await ctx.close();}
}
(async()=>{
  assert(['chromium','firefox','webkit'].includes(engine));
  const browser=await engines[engine].launch({executablePath:engine==='chromium'?
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined:engines[engine].executablePath()});
  try{for(const width of [360,1280])await run(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
