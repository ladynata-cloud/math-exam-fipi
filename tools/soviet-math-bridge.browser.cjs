'use strict';
// Separate contexts for each viewport. No real student profile or storage is used.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const engines=require('playwright');
const root=path.resolve(process.env.BOOKS_ROOT||path.join(__dirname,'..'));
const cards=require(path.join(root,'soviet-math/courses/bridge.json'));
const books=['larichev','larichev-ii','skanavi'];
const origin=new URL(process.env.BOOKS_ORIGIN||'https://math.test').origin;
const base=origin+'/soviet-math/courses/',home=base+'bridge/';
const engine=process.env.BOOKS_ENGINE||'chromium';
const prefix='mathExam.sovietBooks.v1.';
// Independent calculation, including equivalent fractions and signs.
const answers=[
  ['49','3','22'],['16','2 10/27','36'],['4','6','34'],['−5','6','12'],
  ['8','248','12'],['38','0,75','10/6'],['44','252','512'],['83','63','469'],
  ['160','28.8','540'],['−5','−1','−2'],['5','4,5','5'],['16','120','210']
];
const wrong=[
  ['7','−3','16'],['64','27/64','6'],['14','3','32'],['0','9','11'],
  ['7','217','6'],['76','9/16','3/5'],['15','504','128'],['38','3','369'],
  ['140','27','360'],['5','5','2'],['6','−9/2','7'],['21','240','420']
];
async function follow(p,a,url){
  assert.equal(await a.evaluate(el=>el.href),url);
  await Promise.all([p.waitForURL(url),a.click()]);
}
async function submit(box,value){
  await box.locator('input').fill(value);
  await box.locator('input').press('Enter');
}
async function fits(p){
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
}
async function solve(browser,width){
  const context=await browser.newContext({viewport:{width,height:800}});
  const errors=[];
  context.on('page',page=>page.on('pageerror',e=>errors.push(page.url()+' '+e.message)));
  context.setDefaultTimeout(7500);
  try{
    if(!process.env.BOOKS_ORIGIN)await context.route('**/*',route=>{
      const u=new URL(route.request().url());
      const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
      return u.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)?
        route.fulfill({path:file}):route.abort();
    });
    let p=await context.newPage();
    await p.goto(base);
    await follow(p,p.locator('#bridge a.button'),home);
    await fits(p);
    assert.equal(await p.locator('.toc-link').count(),12);
    await p.evaluate(prefix=>{
      localStorage.setItem(prefix+'last',JSON.stringify('larichev'));
      localStorage.setItem(prefix+'larichev.letters-0',JSON.stringify({draft:'141',error:true}));
    },prefix);
    for(const [i,c] of cards.entries()){
      await follow(p,p.locator('.toc-link[href="#'+c.id+'"]'),home+'#'+c.id);
      const lesson=p.locator('article#'+c.id);
      await lesson.waitFor({state:'visible'});
      await fits(p);
      const svg=lesson.locator('svg');
      assert(await svg.evaluate(el=>{
        const {x,y,width,height}=el.getBBox(),v=el.viewBox.baseVal;
        return x>=0 && y>=0 && x+width<=v.width && y+height<=v.height;
      }),c.id+' drawing bounds');
      await lesson.locator('.week-zoom').click();
      assert.equal(await p.locator('dialog[open] svg').getAttribute('aria-label'),await svg.getAttribute('aria-label'));
      await p.locator('dialog[open] button').click();
      for(const [j,t] of c.tasks.entries()){
        const box=lesson.locator('.task').nth(j);
        const input=box.locator('input');
        const text=box.locator('.feedback');
        assert.equal(await box.locator('.bridge-ref a').evaluate(el=>el.href),base+books[j]+'/#'+c.lessons[j]);
        await submit(box,wrong[i][j]);
        assert.equal(await text.textContent(),t.feedback,c.id+' '+j);
        await box.locator('.hint summary').click();
        assert.equal(await box.locator('.hint p').innerText(),t.hint);
        await box.locator('.answer summary').click();
        assert.equal(await box.locator('.answer p').innerText(),t.solution);
        await fits(p);
        await submit(box,answers[i][j]);
        assert.match(await box.getAttribute('class'),/needs-repeat/);
        assert(await input.evaluate(el=>el.readOnly));
        await box.locator('.redo').click();
        assert.equal(await input.inputValue(),'');
        assert(await box.locator('.answer').isHidden());
        await submit(box,answers[i][j]);
        assert.match(await text.textContent(),/Повторено самостоятельно/);
        assert.doesNotMatch(await box.getAttribute('class'),/needs-repeat|independent/);
      }
      assert.match(await lesson.locator('.score').textContent(),/3 из 3.*0/);
      await follow(p,lesson.locator('.crumbs a'),home+'#program');
    }
    await p.close();
    p=await context.newPage();
    await p.goto(home);
    assert.equal(await p.locator('.complete').count(),12);
    assert.match(await p.locator('#progress').textContent(),/12 из 12.*0 из 36/);
    assert.equal(await p.locator('.solved:not(.needs-repeat)').count(),36);
    assert.deepEqual(await p.evaluate(prefix=>['last','larichev.letters-0'].map(k=>JSON.parse(localStorage.getItem(prefix+k))),prefix),
      ['larichev',{draft:'141',error:true}]);
    for(const [q,hash] of [['№ 6.256','replace'],['часть II № 510, с. 71','digits'],['№ 424 с. 72','square'],
                          ['часть I № 510',''],['№ 551 с. 91',''],['№ 551 с. 93','replace'],['часть II № 9.275',''],
                          ['Сканави № 424',''],['Ларичев № 424','square'],['Ларичев № 4.003',''],
                          ['часть I § 29 № 551','replace'],['Сканави № 4.003','sum']]){
      await p.locator('#search').fill(q);
      assert.deepEqual(await p.locator('.toc-link:visible').evaluateAll(as=>as.map(a=>a.hash)),hash?['#'+hash]:[],q);
    }
    assert.deepEqual(errors,[]);
    console.log('BRIDGE_BROWSER_OK',engine,width,'36 tasks, feedback, hints, solutions, repeats, 12 diagrams, reopened and searched');
  }finally{await context.close();}
}
(async()=>{
  assert(['chromium','firefox','webkit'].includes(engine));
  const browser=await engines[engine].launch({executablePath:engine==='chromium'?
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined:engines[engine].executablePath()});
  try{await Promise.all([360,1280].map(width=>solve(browser,width)));}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
