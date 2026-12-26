'use strict';
// Run with BOOKS_ORIGIN for the deployed site or CUTS_OFFLINE for unzipped HTML.
// The default serves the local checkout to a fresh browser without a server.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const engines=require('playwright');
const root=path.resolve(process.env.BOOKS_ROOT||path.join(__dirname,'..'));
const cards=require(path.join(root,'soviet-math/courses/cuts.json'));
const offline=process.env.CUTS_OFFLINE;
const origin=new URL(process.env.BOOKS_ORIGIN||'https://math.test').origin;
const engine=process.env.BOOKS_ENGINE||'chromium';
const catalog=offline?pathToFileURL(path.resolve(offline,'index.html')).href:origin+'/soviet-math/courses/';
const course=id=>new URL(id+(offline?'.html':'/'),catalog).href;
const start=course('cuts'),prefix='mathExam.sovietBooks.v1.';
// Worked independently in printed order. Each line contains a source,
// three answers and three characteristic errors. Try a decimal for 48/5.
const expected=[
  ['slab',16,18,198,[21,35,12],[9,25,9]],
  ['edge',16,55,201,[25,30,36],[31,18,15]],
  ['vertices',16,46,201,[12,24,288],[4,20,96]],
  ['sides',16,47,201,[17,5,10],[23,4,5]],
  ['prism-altitude',18,5,234,[54,40,672],[126,96,1344]],
  ['prism-distance',18,14,235,['9,6',24,9],[20,30,16]],
  ['cut-level',18,37,236,[49,9,6],[98,18,15]],
  ['cut-frustum',18,64,238,[91,45,180],[182,15,195]],
  ['cylinder-chord',19,5,249,[16,12,26],[8,9,10]],
  ['cone-chord',19,18,250,[12,16,20],[6,8,10]],
  ['frustum',19,24,250,[13,112,15],[17,140,9]],
  ['sphere-angle',19,30,250,[9,98,20],[18,196,10]]
];
function serve(r){
  const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)?r.fulfill({path:f}):r.abort();
}
const focused=el=>el===document.activeElement;
async function go(p,link,dest){
  assert.equal(await link.evaluate(el=>el.href),dest);
  await Promise.all([p.waitForURL(dest),link.press('Enter')]);
}
async function fit(p,where){
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),where+' horizontal overflow');
}
async function find(p){
  const field=p.locator('#search');
  async function check(q,ids){
    await field.fill(q);
    assert.deepEqual(await p.locator('.toc-link:visible').evaluateAll(as=>as.map(a=>a.hash.slice(1))),ids,q);
  }
  for(const [id,section,n,page] of expected){
    await check('Погорелов · Геометрия · 1982 · § '+section+' · № '+n+', с. '+page,[id]);
    await check('§ '+section+' № '+n+', с. '+page,[id]);
  }
  await check('198218',[]);
  await check('№ 5',['prism-altitude','cylinder-chord']);
  await check('№ 18',['slab','cone-chord']);
  await check('§ 19 № 18, с. 198',[]);
  await check('§ 16 № 18, с. 250',[]);
  await check('с. 250',['cone-chord','frustum','sphere-angle']);
  await p.locator('#clear-search').press('Enter');
  assert(await field.evaluate(focused));
  assert.equal(await p.locator('.toc-link:visible').count(),12);
}
async function drawing(p,panel,card){
  const buttons=panel.locator('.cut-controls button'),views=panel.locator('.cut-view');
  assert.equal(await buttons.count(),3);
  assert.equal(await views.count(),3);
  const versions=new Set();
  for(const i of [0,1,2,0]){
    const button=buttons.nth(i),view=views.nth(i);
    const where=card.id+' step '+(i+1);
    if(versions.size)await button.press(i===1?'Space':'Enter');
    const pressed=await buttons.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-pressed')));
    assert.deepEqual(pressed,[0,1,2].map(n=>String(n===i)),where);
    await view.waitFor();
    assert.equal(await panel.locator('.cut-view:visible').count(),1,where);
    assert((await view.innerText()).includes(card.steps[i]),where+' step description');
    const svg=view.locator('figure svg');
    assert(await svg.isVisible(),where);
    const label=await svg.getAttribute('aria-label');
    assert(label?.trim(),where+' no description');
    await fit(p,where);
    if(versions.size===3)break;
    versions.add(await svg.innerHTML());
    const zoom=view.locator('button.week-zoom');
    await zoom.press('Enter');
    const big=p.locator('dialog[open] svg');
    await big.waitFor();
    assert.equal(await big.getAttribute('aria-label'),label,where);
    assert.equal(await big.innerHTML(),await svg.innerHTML(),where+' wrong diagram enlarged');
    assert(await big.evaluate(el=>{
      const v=el.viewBox.baseVal;
      return v.width>0&&v.height>0&&[...el.querySelectorAll('text')].every(t=>{
        const {x,y,width,height}=t.getBBox();
        return x>=v.x&&y>=v.y&&x+width<=v.x+v.width&&y+height<=v.y+v.height;
      });
    }),where+' label outside drawing');
    // Reflow or End can move the document behind a modal. Simulate the
    // result without relying on engine-specific keyboard scrolling.
    if(i===1||i===2){
      await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
      assert(await zoom.evaluate(el=>el.getBoundingClientRect().bottom<0),where+' setup: opener still visible');
    }
    if(i===1)await p.locator('dialog[open] button').press('Enter');
    else await p.keyboard.press('Escape');
    await big.waitFor({state:'hidden'});
    // The close event runs after the dialog has stopped being visible.
    await p.locator('dialog.week-picture svg').waitFor({state:'detached'});
    assert(await zoom.evaluate(focused),where+' lost focus');
    assert(await zoom.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.top>=-1 && r.bottom<=innerHeight+1;
    }),where+' focus off screen after closing');
    assert.equal(await button.getAttribute('aria-pressed'),'true',where+' changed step');
  }
  assert.equal(versions.size,3,card.id+' repeated drawing');
}
async function exercise(p,box,t,answer,error,where){
  const input=box.locator('input'),result=box.locator('.feedback');
  async function submit(v){await input.fill(String(v));await input.press('Enter');}
  await submit(error);
  assert.equal(await result.textContent(),t.feedback,where+' feedback');
  assert.doesNotMatch(await box.getAttribute('class'),/solved/,where);
  for(const [selector,text] of [['hint',t.hint],['answer',t.solution]]){
    const details=box.locator('.'+selector);
    await details.locator('summary').press('Enter');
    assert.equal(await details.locator('p:visible').textContent(),text,where+' '+selector);
  }
  await fit(p,where);
  await submit(answer);
  assert.match(await box.getAttribute('class'),/needs-repeat/,where);
  assert(await input.evaluate(el=>el.readOnly),where);
  await box.locator('.redo').press('Enter');
  assert.equal(await input.inputValue(),'');
  assert(await box.locator('.answer').isHidden());
  assert(await input.evaluate(focused),where+' repeat input');
  await submit(answer==='9,6'?'48/5':(answer*2)+'/2');
  assert.match(await result.innerText(),/Повторено самостоятельно/,where);
  assert.doesNotMatch(await box.getAttribute('class'),/needs-repeat|independent/,where);
}
async function run(browser,width){
  const ctx=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  ctx.setDefaultTimeout(8500);
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  try{
    if(offline){
      await ctx.setOffline(true);
      ctx.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
    }else if(!process.env.BOOKS_ORIGIN)await ctx.route('**/*',serve);
    let p=await ctx.newPage();
    await p.goto(catalog);
    const suffix=offline?'cuts.html':'cuts/';
    await go(p,p.locator('#cuts a[href$="'+suffix+'"]').first(),start);
    await fit(p,'contents');
    await find(p);
    await p.goto(course('pogorelov-space'));
    await go(p,p.locator('.print-links a[href$="'+suffix+'"]').first(),start);
    const prior=['pogorelov-space',{draft:'23',error:true},{draft:'11',error:true}];
    const keys=['last','pogorelov-space.plane-0','bridge.replace-0'].map(k=>prefix+k);
    await p.evaluate(([keys,prior])=>keys.forEach((k,i)=>localStorage.setItem(k,JSON.stringify(prior[i]))),[keys,prior]);
    await p.locator('#start').press('Enter');
    for(const [i,[id,section,n,page,answers,wrong]] of expected.entries()){
      const card=cards[i];
      assert.equal(card.id,id);
      assert.equal(card.source,'§ '+section+' · № '+n+', с. '+page);
      await p.waitForURL(start+'#'+id);
      const panel=p.locator('article#'+id);
      await panel.waitFor();
      assert(await panel.locator('h2').first().evaluate(focused),id+' keyboard heading');
      assert((await panel.innerText()).includes(card.source),id+' book reference');
      assert((await panel.locator('a').evaluateAll(as=>as.map(a=>a.href))).includes(course('pogorelov-space')+'#'+card.prep),id+' prerequisite');
      await drawing(p,panel,card);
      assert.equal(await panel.locator('.task').count(),3);
      for(const [j,t] of card.tasks.entries()){
        await exercise(p,panel.locator('.task').nth(j),t,answers[j],wrong[j],id+' '+(j+1));
      }
      assert.match(await panel.locator('.score').textContent(),/3 из 3.*0/);
      if(i+1<expected.length)await panel.locator('.pager .button').press('Enter');
    }
    await p.close();
    p=await ctx.newPage();
    await p.goto(start);
    assert.equal(await p.locator('.toc-link.complete').count(),12);
    assert.equal(await p.locator('.task.solved:not(.needs-repeat)').count(),36);
    assert.match(await p.locator('#progress').innerText(),/12 из 12.*0 из 36/);
    assert.deepEqual(await p.evaluate(keys=>keys.map(k=>JSON.parse(localStorage.getItem(k))),keys),prior);
    await p.locator('#filter-kind').selectOption('repeat');
    assert.equal(await p.locator('.toc-link:visible').count(),0);
    assert.deepEqual(errors,[]);
    console.log('CUTS_BROWSER_OK',engine,width,offline?'offline':origin,'12 sources, 36 diagrams, 36 tasks, feedback, hints, solutions, repeats, keyboard and reopen');
  }finally{await ctx.close();}
}
(async()=>{
  assert.equal(cards.length,expected.length);
  assert(['chromium','firefox','webkit'].includes(engine));
  const browser=await engines[engine].launch({executablePath:engine==='chromium'?
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined:engines[engine].executablePath()});
  try{for(const width of [360,1280])await run(browser,width);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
