'use strict';
// Local checkout by default. BOOKS_ORIGIN runs against Pages and ANGLES_OFFLINE
// points at an extracted archive. All input is confined to fresh browser contexts.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const engines=require('playwright');
const {BOOKS_ORIGIN,BOOKS_ROOT,BOOKS_ENGINE='chromium',ANGLES_OFFLINE:offline}=process.env;
const root=path.resolve(BOOKS_ROOT||path.join(__dirname,'..'));
const cards=require(path.join(root,'soviet-math/courses/angles.json'));
const origin=new URL(BOOKS_ORIGIN||'https://math.test').origin;
const catalog=offline?pathToFileURL(path.resolve(offline,'index.html')).href:origin+'/soviet-math/courses/';
const course=id=>new URL(id+(offline?'.html':'/'),catalog).href;
const start=course('angles'),prefix='mathExam.sovietBooks.v1.';
// Reference and independent answer fixtures. Exercise minus signs, decimal commas and fractions.
const cases=[
  ["slope-length",17,"20 (1)",216,[9,"7,5",10],[36,"27/10",40],"normal","trig-geometry"],
  ["slope-shadow",17,"21 (2)",216,["15/2","12/13",25],[30,"5/13",4],"projection","solid"],
  ["crossing",17,22,216,["1/2","0,60","15/2"],["3/14","6/5","25/2"],"incline","outer-tangent"],
  ["triangle-tilt",17,29,216,[5,"2/5","1/2"],[20,"1/2","2/3"],"incline","solid"],
  ["perpendicular-slopes",17,27,216,[72,15,25],[36,21,"75/2"],"incline","solid"],
  ["equal-slopes",17,28,216,[6,11,90],["3/2","11/2",60],"incline","trig-geometry"],
  ["shadow-angle",17,30,216,[75,147,"1/4"],[100,49,"−1/2"],"projection","double-angle"],
  ["plane-edge",17,24,216,[9,8,10],[36,4,8],"skew","pyramid-areas"],
  ["plane-ratio",17,26,216,["3/5",12,10],["4/5",8,26],"skew","pyramid-areas"],
  ["common-base",17,"25 (1)",216,[15,"7/25",4],[17,"-7/25",16],"incline","polygons"],
  ["dihedral",18,2,234,[24,10,"−5/12"],[18,6,"5/12"],"normal","solid"],
  ["face-area",18,52,237,["3/5",40,8],["5/3",60,10],"pyramid","pyramid-areas"]
];
function serve(route){
  const u=new URL(route.request().url()),f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)?route.fulfill({path:f}):route.abort();
}
const focus=el=>el===document.activeElement;
const fits=()=>document.documentElement.scrollWidth<=innerWidth+1;
async function go(p,link,dest){
  assert.equal(await link.evaluate(a=>a.href),dest);
  await Promise.all([p.waitForURL(dest),link.press('Enter')]);
}
async function search(p,shelf){
  const input=p.locator(shelf?'#find-all':'#search');
  const results=p.locator(shelf?'.hit:visible':'.toc-link:visible');
  if(shelf)await p.selectOption('#pick-book','angles');
  async function check(q,ids){
    await input.fill(q);
    if(shelf && ids.length>6){
      assert.deepEqual(await results.evaluateAll(as=>as.map(a=>a.href)),ids.slice(0,6).map(id=>start+'#'+id),q);
      await p.locator('#all-hits').press('Enter');
      assert(await results.nth(6).evaluate(focus));
    }
    assert.deepEqual(await results.evaluateAll(as=>as.map(a=>a.href)),ids.map(id=>start+'#'+id),q);
  }
  for(const [id,section,n,page] of cases){
    await check('Погорелов · Геометрия · 1982 · § '+section+' · № '+n+', с. '+page,[id]);
  }
  await check('апофема',['face-area']);
  await check('двугранный угол',['dihedral','face-area']);
  await check('Наклонная и её проекция',['slope-length','slope-shadow','crossing','triangle-tilt']);
  await check('№ 2',['dihedral']);
  await check('№ 25',['common-base']);
  await check('№ 25 (2)',[]);
  await check('§ 17 № 25 (1), с. 217',[]);
  await check('§ 17 № 52, с. 237',[]);
  await check('с. 234',['dihedral']);
  await check('с. 216',cases.slice(0,10).map(row=>row[0]));
  if(!shelf){
    await p.locator('#clear-search').press('Enter');
    assert(await input.evaluate(focus));
    assert.equal(await results.count(),12);
  }
}
async function drawings(p,panel,card){
  const buttons=panel.locator('.cut-controls button'),views=panel.locator('.cut-view');
  assert.equal(await buttons.count(),3);
  assert.equal(await views.count(),3);
  const versions=new Set();
  for(const i of [0,1,2,0]){
    const b=buttons.nth(i),v=views.nth(i),where=card.id+' step '+(i+1);
    if(versions.size)await b.press(i===1?'Space':'Enter');
    assert.equal(await b.getAttribute('aria-controls'),await v.getAttribute('id'),where);
    assert.equal(await b.getAttribute('aria-pressed'),'true',where);
    assert.equal(await panel.locator('.cut-controls [aria-pressed=true]').count(),1,where);
    assert.equal(await panel.locator('.cut-view:visible').count(),1,where);
    assert.equal(await v.locator('p:visible').textContent(),card.steps[i],where);
    assert(await p.evaluate(fits),where+' overflow');
    if(versions.size===3)break;
    const svg=v.locator('figure svg'),zoom=v.locator('.week-zoom');
    assert((await svg.getAttribute('aria-label'))?.trim(),where);
    const markup=await svg.innerHTML();
    versions.add(markup);
    await zoom.press('Enter');
    const big=p.locator('dialog[open] svg');
    assert.equal(await big.innerHTML(),markup,where);
    assert(await big.evaluate(el=>{
      const v=el.viewBox.baseVal;
      return v.width>0&&v.height>0&&[...el.querySelectorAll('text')].every(t=>{
        const {x,y,width,height}=t.getBBox();
        return x>=v.x&&y>=v.y&&x+width<=v.x+v.width&&y+height<=v.y+v.height;
      });
    }),where+' label outside drawing');
    // Keep the keyboard user at the opener even after scrolling under the modal.
    if(i===2)await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
    if(i===1)await p.locator('dialog[open] button').press('Enter');
    else await p.keyboard.press('Escape');
    await p.locator('dialog.week-picture svg').waitFor({state:'detached'});
    assert(await zoom.evaluate(focus),where+' focus lost');
    assert(await zoom.evaluate(b=>{
      const r=b.getBoundingClientRect();
      return r.top>=-1&&r.bottom<=innerHeight+1;
    }),where+' opener off screen');
  }
  assert.equal(versions.size,3,card.id+' repeated step');
}
async function exercise(p,box,t,answer,error,key){
  const input=box.locator('input'),result=box.locator('.feedback');
  async function submit(v){await input.fill(String(v));await input.press('Enter');}
  assert.equal(await box.getAttribute('data-key'),key);
  assert.equal(await box.locator('[id^="q-"]').textContent(),t.q,key);
  assert(await box.locator('.answer').isHidden(),key);
  await submit(error);
  assert.equal(await result.textContent(),t.feedback,key);
  assert.doesNotMatch(await box.getAttribute('class'),/solved/,key);
  for(const [selector,expected] of [['hint',t.hint],['answer',t.solution]]){
    const detail=box.locator('.'+selector);
    await detail.locator('summary').press('Enter');
    assert.equal(await detail.locator('p:visible').textContent(),expected,key+' '+selector);
  }
  assert(await p.evaluate(fits),key+' overflow');
  await submit(answer);
  assert.match(await box.getAttribute('class'),/needs-repeat/,key);
  assert(await input.evaluate(el=>el.readOnly),key);
  await box.locator('.redo').press('Enter');
  assert(await input.evaluate(focus),key);
  assert.equal(await input.inputValue(),'');
  assert(await box.locator('.answer').isHidden(),key);
  const [a,b=1]=t.a.split('/').map(Number);
  await submit((2*a)+'/'+(2*b));
  assert.match(await result.innerText(),/Повторено самостоятельно/,key);
  assert.doesNotMatch(await box.getAttribute('class'),/needs-repeat|independent/,key);
}
async function run(browser,width){
  const ctx=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  ctx.setDefaultTimeout(10000);
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  try{
    if(offline){
      await ctx.setOffline(true);
      ctx.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
    }else if(!BOOKS_ORIGIN)await ctx.route('**/*',serve);
    let p=await ctx.newPage();
    await p.goto(catalog);
    await search(p,true);
    await go(p,p.locator('#angles a.button'),start);
    assert(await p.evaluate(fits),'contents overflow');
    await search(p,false);
    // Compare each link with the actual chapters in both companion pages.
    const targets=new Set();
    for(const book of ['skanavi','pogorelov-space']){
      await p.goto(course(book));
      for(const id of await p.locator('article.lesson').evaluateAll(as=>as.map(a=>a.id))){
        targets.add(course(book)+'#'+id);
      }
    }
    const suffix=offline?'angles.html#':'angles/#';
    for(const [id,,,,,,prep] of cases){
      const a=p.locator('article#'+prep+' a[href$="'+suffix+id+'"]');
      assert.equal(await a.evaluate(el=>el.href),start+'#'+id);
    }
    await go(p,p.locator('.print-links a[href$="'+suffix.slice(0,-1)+'"]'),start);
    const old=['last','pogorelov-space.prism-0','cuts.slab-0','bridge.replace-0','volumes.tank-0','pogorelov-space.dot-1','coordinates.axis-point-1'].map(s=>prefix+s);
    const values=['pogorelov-space',{draft:'23',error:true},{draft:'11'},{draft:'42'},{draft:'5'},{draft:'2',error:true},{draft:'4',done:true}];
    await p.evaluate(([keys,values])=>keys.forEach((k,i)=>localStorage.setItem(k,JSON.stringify(values[i]))),[old,values]);
    await p.locator('#start').press('Enter');
    for(const [i,[id,section,n,page,answers,wrong,prep,later]] of cases.entries()){
      const card=cards[i];
      assert.equal(card.id,id);
      assert.equal(card.source,'§ '+section+' · № '+n+', с. '+page);
      await p.waitForURL(start+'#'+id);
      const panel=p.locator('article#'+id);
      await panel.waitFor();
      assert(await panel.locator('h2').first().evaluate(focus),id+' keyboard heading');
      assert((await panel.innerText()).includes(card.source),id+' printed reference');
      const links=await panel.locator('a').evaluateAll(as=>as.map(a=>a.href));
      for(const [book,lesson] of [['pogorelov-space',prep],['skanavi',later]]){
        const url=course(book)+'#'+lesson;
        assert(links.includes(url)&&targets.has(url),id+' missing '+url);
      }
      for(const tail of ['','-solutions']){
        const file='MathExam-Angles'+tail+'.pdf#page='+(i+1);
        assert(links.includes(new URL((offline?'':'/downloads/soviet-math/')+file,catalog).href),id+' '+file);
      }
      await drawings(p,panel,card);
      assert.equal(await panel.locator('.task').count(),3);
      for(const [j,t] of card.tasks.entries()){
        await exercise(p,panel.locator('.task').nth(j),t,answers[j],wrong[j],id+'-'+j);
      }
      assert.match(await panel.locator('.score').textContent(),/3 из 3.*0/);
      if(i+1<cases.length)await panel.locator('.pager .button').press('Enter');
    }
    await p.close();
    p=await ctx.newPage();
    await p.goto(start);
    assert.equal(await p.locator('.toc-link.complete').count(),12);
    assert.equal(await p.locator('.task.solved:not(.needs-repeat)').count(),36);
    assert.match(await p.locator('#progress').innerText(),/12 из 12.*0 из 36/);
    assert.deepEqual(await p.evaluate(keys=>keys.map(k=>JSON.parse(localStorage.getItem(k))),old),values);
    await p.locator('#filter-kind').selectOption('repeat');
    assert.equal(await p.locator('.toc-link:visible').count(),0);
    assert.deepEqual(errors,[]);
    console.log('ANGLES_BROWSER_OK',BOOKS_ENGINE,width,offline?'offline':origin,'12 sources, 36 diagrams, 36 tasks, feedback, hints, solutions, repeats, links, keyboard and reopen');
  }finally{await ctx.close();}
}
(async()=>{
  assert.equal(cards.length,cases.length);
  assert(['chromium','firefox','webkit'].includes(BOOKS_ENGINE));
  const browser=await engines[BOOKS_ENGINE].launch({executablePath:BOOKS_ENGINE==='chromium'?
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined:engines[BOOKS_ENGINE].executablePath()});
  try{for(const width of [320,1280])await run(browser,width);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
