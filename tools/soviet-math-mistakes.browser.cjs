'use strict';
// Use the locked Playwright from video-worker. Set BOOKS_ORIGIN to test a deployed build.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engines=require('playwright');
const root=path.resolve(process.env.BOOKS_ROOT||path.join(__dirname,'..'));
const {data}=require(path.join(root,'tools/soviet-math-books.cjs'));
const groups=require(path.join(root,'soviet-math/courses/mistakes.json'));
const cards=['arithmetic','algebra','geometry'].flatMap(subject=>groups[subject]);
const engine=process.env.BOOKS_ENGINE||'chromium';
assert(['chromium','firefox','webkit'].includes(engine));
const origin=new URL(process.env.BOOKS_ORIGIN||'https://math.test').origin;
const base=origin+'/soviet-math/courses/',home=base+'mistakes/';
const prefix='mathExam.sovietBooks.v1.';
const errors=[];
// Independent scores. Exercise equivalent notation as well as the canonical input.
const answers=[
  ['3','9/2','4'],['1','44','6'],['4','11','10'],['2','258','642'],['3','210','336'],['1','4','6'],
  ['3','2','3'],['3','1','−10'],['1','4 1/3','1'],['2','9','7'],['4','15','24'],['3','5','9'],
  ['2','4','14'],['3','1 600','90'],['1','24','12'],['4','1152','140'],['3','420','294'],['3','702','1896']
];
async function follow(p,link,url){
  assert.equal(await link.evaluate(a=>a.href),url);
  await Promise.all([p.waitForURL(url),link.click()]);
}
async function submit(box,value){
  const field=box.locator('input');
  await field.fill(value);
  await field.press('Enter');
}
// Tab can leave the input or its button on the last visible line. Check
// actual feedback coordinates, not just visibility in the document.
async function submitAtEdge(box,value,button=false){
  const input=box.locator('input');
  await input.fill(value);
  const control=button?box.locator('form button'):input;
  await control.focus();
  await control.evaluate(el=>el.scrollIntoView({block:'end'}));
  await control.press('Enter');
  const state=await box.evaluate(async el=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const message=el.querySelector('.feedback'),field=el.querySelector('input');
    const visible=node=>{
      const r=node.getBoundingClientRect();
      return r.height>0 && r.top>=-1 && r.bottom<=innerHeight+1;
    };
    return [visible(message),visible(document.activeElement),
      document.activeElement===field,document.activeElement===message];
  });
  assert.deepEqual(state,[true,true,!button,button],await box.getAttribute('data-key'));
}
async function checkLayout(block){
  const issues=await block.evaluate(el=>{
    const bad=[];
    if(document.documentElement.scrollWidth>innerWidth+1)bad.push('page overflow');
    for(const item of el.querySelectorAll('h1,h2,h3,p,li,a,summary,button,input,.task,svg')){
      const r=item.getBoundingClientRect();
      if(!r.width)continue;
      if(r.left < -1 || r.right>innerWidth+1 || (item.matches('.task,p,li') && item.scrollWidth>item.clientWidth+1))
        bad.push(item.outerHTML.slice(0,110));
    }
    for(const svg of el.querySelectorAll('figure svg')){
      const v=svg.viewBox.baseVal;
      if(!svg.getAttribute('aria-label')||svg.getBoundingClientRect().width<180)bad.push('drawing');
      for(const t of svg.querySelectorAll('text')){
        const b=t.getBBox();
        if(b.x<v.x || b.y<v.y || b.x+b.width>v.x+v.width || b.y+b.height>v.y+v.height)bad.push(t.textContent);
      }
    }
    return bad;
  });
  assert.deepEqual(issues,[],await block.getAttribute('id'));
}
async function zoom(p,article,title){
  const figures=article.locator('.case-figure'),dialog=p.locator('.week-picture');
  assert.equal(await figures.count(),2);
  for(const i of [0,1]){
    const fig=figures.nth(i),button=fig.locator('.week-zoom');
    await button.press('Enter');
    await dialog.locator('svg').waitFor();
    assert.equal(await dialog.locator('#picture-title').innerText(),title+(i?' · Новая задача':''));
    assert(await fig.locator('svg').evaluate(svg=>{
      const modal=document.querySelector('dialog[open]'),copy=modal.querySelector('svg');
      const region=copy.parentElement;
      return svg.isEqualNode(copy) && copy.getBoundingClientRect().width>svg.getBoundingClientRect().width &&
        region.scrollWidth>region.clientWidth && modal.scrollWidth<=modal.clientWidth+1 &&
        document.documentElement.scrollWidth<=innerWidth+1;
    }),title);
    if(i)await p.keyboard.press('Escape');
    else await dialog.locator('button').click();
    await dialog.locator('svg').waitFor({state:'detached'});
    assert(await button.evaluate(b=>b===document.activeElement));
  }
}
async function solve(p){
  // Leave real drafts in a textbook and a plan, then check their storage after the workshop.
  const legacy=()=>p.evaluate(k=>Object.entries(localStorage).filter(([name])=>
    name.startsWith(k)&&!name.startsWith(k+'mistakes.')).sort(),prefix);
  await p.goto(base+'skanavi/#operations');
  await p.locator('#operations .task input').first().fill('73');
  await p.goto(base+'arithmetic/#fraction-division');
  await p.locator('#fraction-division form').first().waitFor();
  await p.goto(base+'#week-arithmetic-1');
  await p.locator('#week-arithmetic-1 input').fill('17');
  const before=await legacy();
  await follow(p,p.locator('#mistakes a[href="mistakes/"]'),home);
  assert.equal(await p.locator('.toc-link').count(),18);
  assert.equal(await p.locator('.lesson').count(),18);
  assert.equal(await p.locator('.task').count(),54);
  assert.equal(await p.locator('figure svg').count(),12);
  await checkLayout(p.locator('#program'));
  // Moving between lessons changes the continuation link even without a new answer.
  const other=await p.context().newPage();
  try{
    await other.goto(home+'#plane');
    await other.locator('#plane form').first().waitFor();
    await p.waitForFunction(()=>document.getElementById('start').hash==='#plane');
    await other.goto(home+'#operations');
    await other.locator('#operations form').first().waitFor();
    await p.waitForFunction(()=>document.getElementById('start').hash==='#operations');
  }finally{await other.close();}
  await p.locator('#search').fill('№ 10.192');
  assert.equal(await p.locator('.toc-link:visible').count(),1);
  await p.locator('#clear-search').click();
  for(const [i,c] of cards.entries()){
    const next=i?p.locator('#'+cards[i-1].id+' .pager .button'):p.locator('#start');
    await follow(p,next,home+'#'+c.id);
    const article=p.locator('#'+c.id);
    await article.locator('form').first().waitFor();
    assert.equal(await article.locator('.concept p').nth(1).innerText(),c.problem);
    assert.deepEqual(await article.locator('.example li').allTextContents(),c.lines);
    assert.equal(await article.locator('.related p').last().innerText(),c.bridge);
    assert.deepEqual(await p.evaluate(k=>['last','mistakes.last'].map(s=>JSON.parse(localStorage.getItem(k+s))),prefix),
      ['arithmetic',c.id]);
    if(groups.geometry.includes(c))await zoom(p,article,c.title);
    for(const [j,t] of c.tasks.entries()){
      const box=article.locator('.task').nth(j),feedback=box.locator('.feedback');
      assert.equal(await box.getAttribute('data-key'),c.id+'-'+j);
      assert.equal(await box.locator('p[id^="q-"]').innerText(),t.q);
      assert(!await box.locator('.answer').isVisible());
      if(i===0 && j===0){
        // The first 48 characters alone equal 3. Never mark a truncated edit correct.
        const input=box.locator('input'),long='3,'+'0'.repeat(46)+'1';
        await input.fill('2');
        await submit(box,long);
        assert.equal(await input.inputValue(),long);
        assert.match(await feedback.innerText(),/больше 48 знаков/);
        assert(!await input.evaluate(f=>f.readOnly));
        await p.reload();
        assert.equal(await input.inputValue(),'2');
        assert(!await box.locator('.answer').isVisible());
      }
      await submitAtEdge(box,t.wrong);
      if(!j && i%6===0){
        await p.reload();
        assert.equal(await box.locator('input').inputValue(),t.wrong);
      }
      assert.equal(await feedback.innerText(),t.feedback,c.id+' step '+j);
      for(const [type,text] of [['hint',t.hint],['answer',t.solution]]){
        await box.locator('.'+type+' summary').click();
        const body=box.locator('.'+type+' p');
        assert(await body.isVisible());
        assert.equal(await body.innerText(),text);
      }
      await checkLayout(article);
      await submitAtEdge(box,answers[i][j],true);
      assert(await box.locator('input').evaluate(f=>f.readOnly));
      assert.equal(await article.locator('.task.solved.needs-repeat').count(),j+1);
    }
  }
  await p.reload();
  assert.deepEqual(await legacy(),before);
  assert.equal(await p.locator('.task.solved.needs-repeat').count(),54);
  await follow(p,p.locator('.lesson:visible .pager .button'),home+'#program');
  await p.locator('#again').waitFor();
  assert.equal(await p.locator('progress').evaluate(el=>el.value),18);
  await p.locator('#filter-kind').selectOption('repeat');
  assert.equal(await p.locator('.toc-link:visible').count(),18);
  await p.locator('#again').click();
  await p.locator('#operations .task.revising input').waitFor();
  // A helped retry should stay in the queue after reloading.
  const retry=p.locator('#operations .task').first();
  await retry.locator('.hint summary').click();
  await submit(retry,answers[0][0]);
  await p.reload();
  assert.equal(await retry.locator('.feedback').innerText(),'Верно. Задача осталась в повторении.');
}
async function revisit(p){
  await p.setViewportSize({width:1280,height:850});
  for(const [i,c] of cards.entries()){
    const current=home+'#'+c.id,article=p.locator('#'+c.id);
    if(i)await p.goto(current);
    await article.locator('.redo').first().waitFor();
    for(const [j,t] of c.tasks.entries()){
      const box=article.locator('.task').nth(j);
      await box.locator('.redo').click();
      assert.equal(await box.locator('input').inputValue(),'');
      assert(!await box.locator('.answer').isVisible());
      // Include decimal answers with regular, narrow and non-breaking group separators.
      const grouped={'1600':'1\u202f600,00','1152':'1 152.0','1896':'1\u00a0896,00'};
      await submit(box,grouped[t.a]||t.a);
      assert.equal(await box.locator('.feedback').innerText(),'Повторено самостоятельно.');
    }
    await checkLayout(article);
    assert.equal(await article.locator('.task.needs-repeat').count(),0);
    for(const name of [c.before,'skanavi/'+c.id]){
      const [book,id]=name.split('/'),lesson=data[book].find(l=>l.id===id);
      const link=article.locator('.related a[href="../'+book+'/#'+id+'"]');
      assert((await link.locator('..').innerText()).includes(lesson.source));
      await follow(p,link,base+book+'/#'+id);
      const target=p.locator('.lesson#'+id);
      await target.waitFor();
      assert.equal(await target.locator('#heading-'+id).innerText(),lesson.title);
      if(book==='skanavi'){
        if(!i)assert.equal(await target.locator('.task input').first().inputValue(),'73');
        await follow(p,target.locator('.resources a[href="../mistakes/#'+c.id+'"]'),current);
      }else await p.goBack();
      await article.waitFor();
      assert.equal(p.url(),current);
      assert.equal(await article.locator('.task.solved:not(.needs-repeat)').count(),3);
    }
  }
  await p.goto(home);
  await p.reload();
  assert.equal(await p.locator('.task.solved:not(.needs-repeat)').count(),54);
  assert.equal(await p.locator('.task.independent').count(),0);
  assert(!await p.locator('#revisit').isVisible());
  assert.equal(await p.locator('.toc-link.complete').count(),18);
  assert.deepEqual(await p.evaluate(k=>['last','mistakes.last','skanavi.last'].map(s=>JSON.parse(localStorage.getItem(k+s))),prefix),
    ['skanavi',cards.at(-1).id,cards.at(-1).id]);
}
(async()=>{
  const browser=await engines[engine].launch(engine==='chromium'?
    {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined}:{executablePath:engines[engine].executablePath()});
  try{
    const context=await browser.newContext({viewport:{width:320,height:820}});
    context.setDefaultTimeout(12000);
    if(!process.env.BOOKS_ORIGIN)await context.route('**/*',route=>{
      const u=new URL(route.request().url());
      const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
      return u.origin===origin && file.startsWith(root+path.sep) && fs.existsSync(file)?
        route.fulfill({path:file}):route.abort();
    });
    const p=await context.newPage();
    p.on('pageerror',e=>errors.push(p.url()+' '+e.message));
    await solve(p);
    await revisit(p);
    assert.deepEqual(errors,[]);
    console.log('SOVIET_MISTAKES_OK',engine,process.env.BOOKS_ORIGIN||'local',
      '18 cases, 54 mistakes, hints, solutions and retries, 12 enlarged diagrams, 36 lesson round trips');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
