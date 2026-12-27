'use strict';
// Local checkout by default. BOOKS_ORIGIN runs against Pages and ROTATION_OFFLINE
// points at an extracted archive. All input is confined to fresh browser contexts.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const engines=require('playwright');
const {BOOKS_ORIGIN,BOOKS_ROOT,BOOKS_ENGINE='chromium',ROTATION_OFFLINE:offline}=process.env;
const root=path.resolve(BOOKS_ROOT||path.join(__dirname,'..'));
const cards=require(path.join(root,'soviet-math/courses/rotation.json'));
const origin=new URL(BOOKS_ORIGIN||'https://math.test').origin;
const catalog=offline?pathToFileURL(path.resolve(offline,'index.html')).href:origin+'/soviet-math/courses/';
const course=id=>new URL(id+(offline?'.html':'/'),catalog).href;
const start=course('rotation'),prefix='mathExam.sovietBooks.v1.';
// Reference and independent answer fixtures. Exercise decimal commas and fractions.
const cases=[
  ["axial-diagonal",19,1,249,[10,5,4],[14,1,8],"cylinder","solid"],
  ["square-cut",19,4,249,[12,24,64],[3,12,16],"cylinder","polygons"],
  ["hex-prism",19,7,249,["0,75",7,"12/13"],["4/3",14,"5/13"],"cylinder","solid"],
  ["right-cone",19,11,249,[36,18,"24,5"],[72,9,49],"cone","trig-geometry"],
  ["half-area",19,16,250,["9/25",6,18],["3/5",18,"81/2"],"cone","volume-from-perimeters"],
  ["frustum-side",19,21,250,[13,15,10],[17,8,6],"cone","outer-tangent"],
  ["middle-disk",19,25,250,[25,100,81],[29,82,99],"cone","volume-from-perimeters"],
  ["half-radius",19,29,250,[8,12,15],[4,5,"11,25"],"sphere","polygons"],
  ["latitude",19,32,251,[9,60,32],[18,30,16],"sphere","trig-geometry"],
  ["three-points",19,34,251,["7,5",8,12],[15,2,20],"sphere","trapezoid-radius"],
  ["shell",19,37,251,[84,15,144],[36,21,160],"sphere","outer-tangent"],
  ["two-spheres",19,46,252,[12,5,30],[5,7,15],"sphere","polygons"]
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
  if(shelf)await p.selectOption('#pick-book','rotation');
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
  await check('экватор',['latitude']);
  await check('усечённый конус',['frustum-side','middle-disk']);
  await check('От цилиндра к конусу',cases.slice(0,4).map(row=>row[0]));
  await check('№ 1',['axial-diagonal']);
  await check('№ 25',['middle-disk']);
  await check('№ 25 (2)',[]);
  await check('§ 19 № 25, с. 249',[]);
  await check('§ 18 № 46, с. 252',[]);
  await check('с. 251',['latitude','three-points','shell']);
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
  if(key==='axial-diagonal-0'){
    // Reach the first field by keyboard from the diagram, including file://.
    await p.locator('#axial-diagonal .week-zoom:visible').focus();
    await p.keyboard.press('Tab');
    assert(await input.evaluate(focus));
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    assert(await input.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.top>=0 && r.bottom<=innerHeight;
    }),key+' input partially outside viewport');
  }
  assert.equal(await box.locator('[id^="q-"]').textContent(),t.q,key);
  assert(await box.locator('.answer').isHidden(),key);
  if(key==='hex-prism-0'){
    // Neither the prompt nor a rejected draft should supply the tangent.
    assert.match(await p.locator('#format-hex-prism').textContent(),/2\/5 или 0,4/);
    await submit('1/');
    assert.match(await result.textContent(),/2\/5 или 0,4/);
    assert(await box.locator('.answer').isHidden(),key);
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
    await go(p,p.locator('#rotation a.button'),start);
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
    const suffix=offline?'rotation.html#':'rotation/#';
    for(const [id,,,,,,prep] of cases){
      const a=p.locator('article#'+prep+' a[href$="'+suffix+id+'"]');
      assert.equal(await a.evaluate(el=>el.href),start+'#'+id);
    }
    await go(p,p.locator('.print-links a[href$="'+suffix.slice(0,-1)+'"]'),start);
    const old=['last','pogorelov-space.prism-0','cuts.slab-0','bridge.replace-0','volumes.tank-0','pogorelov-space.dot-1','coordinates.axis-point-1','angles.slope-length-0'].map(s=>prefix+s);
    const values=['pogorelov-space',{draft:'23',error:true},{draft:'11'},{draft:'42'},{draft:'5'},{draft:'2',error:true},{draft:'4',done:true},{draft:'9',done:true}];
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
        const file='MathExam-Rotation'+tail+'.pdf#page='+(i+1);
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
    console.log('ROTATION_BROWSER_OK',BOOKS_ENGINE,width,offline?'offline':origin,'12 sources, 36 diagrams, 36 tasks, feedback, hints, solutions, repeats, links, keyboard and reopen');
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
