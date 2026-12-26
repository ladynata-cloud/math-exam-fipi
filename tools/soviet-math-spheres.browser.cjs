'use strict';
// Local checkout by default. BOOKS_ORIGIN runs against Pages and SPHERES_OFFLINE
// points at an extracted archive. All input is confined to fresh browser contexts.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const engines=require('playwright');
const {BOOKS_ORIGIN,BOOKS_ROOT,BOOKS_ENGINE='chromium',SPHERES_OFFLINE:offline}=process.env;
const root=path.resolve(BOOKS_ROOT||path.join(__dirname,'..'));
const cards=require(path.join(root,'soviet-math/courses/spheres.json'));
const origin=new URL(BOOKS_ORIGIN||'https://math.test').origin;
const catalog=offline?pathToFileURL(path.resolve(offline,'index.html')).href:origin+'/soviet-math/courses/';
const course=id=>new URL(id+(offline?'.html':'/'),catalog).href;
const start=course('spheres'),prefix='mathExam.sovietBooks.v1.';
// Reference and independent answer fixtures. Exercise decimal commas and fractions.
const cases=[
  ["equal-chords",19,35,251,[15,"9,6",7],[9,16,32],"sphere","trapezoid-radius"],
  ["tangent-triangle",19,38,251,[4,17,36],[3,23,12],"sphere","outer-tangent"],
  ["heron",19,39,251,[5,"3/2",150],[7,2,300],"sphere","trig-geometry"],
  ["tangent-rhombus",19,40,251,["60/13",5,100],["120/13",12,25],"sphere","polygons"],
  ["twin-sections",19,42,251,[6,13,14],[36,169,7],"sphere","section"],
  ["four-points",19,43,251,[-4,21,4],[4,84,2],"distance","solid"],
  ["two-centres",19,44,251,[1,-12,16],[2,12,8],"distance","trapezoid-radius"],
  ["cube-sphere",19,47,252,[12,150,216],[48,25,36],"prism","solid"],
  ["tetra-sphere",19,48,252,[12,54,600],[8,48,400],"pyramid","pyramid-areas"],
  ["prism-height",19,50,252,[8,13,72],[4,17,12],"prism","solid"],
  ["in-pyramid",19,51,252,[3,"10/3",48],[6,5,36],"pyramid","pyramid-areas"],
  ["around-pyramid",19,52,252,[7,6,16],["7/2",10,4],"pyramid","trig-geometry"]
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
  if(shelf)await p.selectOption('#pick-book','spheres');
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
  await check('Герон',['heron']);
  await check('уравнение сферы',['four-points','two-centres']);
  await check('Хорда и касание',cases.slice(0,4).map(row=>row[0]));
  await check('№ 4',[]);
  await check('№ 42',['twin-sections']);
  await check('№ 48 (2)',[]);
  await check('§ 19 № 47, с. 251',[]);
  await check('§ 18 № 52, с. 252',[]);
  await check('с. 251',cases.slice(0,7).map(row=>row[0]));
  await check('§ 19',cases.map(row=>row[0]));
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
  if(key==='equal-chords-0'){
    await submit('1/');
    assert.match(await result.innerText(),/2\/5 или 0,4/);
    assert(await box.locator('.answer').isHidden());
  }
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
    await go(p,p.locator('#spheres a.button'),start);
    assert(await p.evaluate(fits),'contents overflow');
    await search(p,false);
    // Compare each link with the actual chapters in both companion pages.
    const targets=new Set();
    for(const book of ['skanavi','rotation','pogorelov-space']){
      await p.goto(course(book));
      for(const id of await p.locator('article.lesson').evaluateAll(as=>as.map(a=>a.id))){
        targets.add(course(book)+'#'+id);
      }
    }
    const suffix=offline?'spheres.html#':'spheres/#';
    for(const [id,,,,,,prep] of cases){
      const a=p.locator('article#'+prep+' a[href$="'+suffix+id+'"]');
      assert.equal(await a.evaluate(el=>el.href),start+'#'+id);
    }
    await go(p,p.locator('.print-links a[href$="'+suffix.slice(0,-1)+'"]'),start);
    const old=['last','pogorelov-space.prism-0','cuts.slab-0','bridge.replace-0','volumes.tank-0','pogorelov-space.dot-1','coordinates.axis-point-1','angles.slope-length-0','rotation.hex-prism-0'].map(s=>prefix+s);
    const values=['pogorelov-space',{draft:'23',error:true},{draft:'11'},{draft:'42'},{draft:'5'},{draft:'2',error:true},{draft:'4',done:true},{draft:'9',done:true},{draft:'3/4',done:true}];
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
      const rotation=await panel.locator('.cut-prep').nth(1).evaluate(a=>a.href);
      assert(rotation.startsWith(course('rotation')+'#') && targets.has(rotation),id+' missing first part');
      assert(card.tasks.every(t=>![t.a,t.wrong].includes('2/5')));
      for(const tail of ['','-solutions']){
        const file='MathExam-Spheres'+tail+'.pdf#page='+(i+1);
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
    console.log('SPHERES_BROWSER_OK',BOOKS_ENGINE,width,offline?'offline':origin,'12 sources, 36 diagrams, 36 tasks, feedback, hints, solutions, repeats, links, keyboard and reopen');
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
