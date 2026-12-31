'use strict';
// Run from the repository root with the locked Playwright from video-worker.
// BOOKS_ORIGIN verifies the same paths in a fresh profile on the deployed site.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engines=require('playwright');
const root=process.cwd();
const {plans,data,editions}=require(path.join(root,'tools/soviet-math-books.cjs'));
const {rational,same}=require(path.join(root,'soviet-math/courses/practice.js'));
const engine=process.env.BOOKS_ENGINE||'chromium';
assert(['chromium','firefox','webkit'].includes(engine));
const origin=new URL(process.env.BOOKS_ORIGIN||'https://math.test').origin;
const base=origin+'/soviet-math/courses/';
const prefix='mathExam.sovietBooks.v1.';
const errors=[];
// Independent results, including equivalent decimal, mixed and ordinary fractions.
const checks={
  arithmetic:{answers:['240','36','135','27','5','800'],mistakes:['120','108','324','115/4','2','640'],end:'13.041'},
  algebra:{answers:['5','12','3','8','6','4,5'],mistakes:['13','9','4','16','4','3 1/2'],end:'7.186'},
  geometry:{answers:['6','28','48','120','9 1/3','110'],mistakes:['36','16','64','60','8','108'],end:'10.192'},
  series:{answers:['10','13','8','7','1/2','13'],mistakes:['9','205','28','8','3.5','9'],end:'4.003'},
  shift:{answers:['-5','3','8','248','512','-12'],mistakes:['5','5','4','124','256','-16'],end:'6.256'},
  sections:{answers:['20','72','6','2688','912','1400'],mistakes:['28','24','10','1536','576','1386'],end:'11.023'}
};
const weekId=(plan,i)=>'week-'+plan.id+'-'+(i+1);
const paired=new Set(),problems=new Set(),books=new Set();
assert.deepEqual(plans.map(p=>p.id),Object.keys(checks));
for(const plan of plans){
  assert.equal(plan.weeks.length,6);
  for(const [i,w] of plan.weeks.entries()){
    const test=checks[plan.id];
    assert(same(rational(w.a),rational(test.answers[i])),w.title);
    assert(same(rational(w.wrong),rational(test.mistakes[i])),w.title);
    assert(!same(rational(w.a),rational(w.wrong)));
    assert.equal(w.steps.length,3);
    for(const text of [w.bridge,w.problem,w.hint,w.feedback,...w.steps,w.why]){
      assert(text.length>16&&!/undefined|NaN|\[object/.test(text),w.title);
    }
    problems.add(w.problem);
    assert.equal(w.pair.length,2);
    assert.equal(new Set(w.pair.map(k=>k.split('/')[0])).size,2);
    for(const name of w.pair){
      const [book,key]=name.split('/');
      const lesson=data[book].find(l=>l.id===key);
      assert.match(lesson.source,/с\. \d/);
      if(i===5 && book==='skanavi')assert(lesson.source.includes('№ '+test.end));
      books.add(book);
      paired.add(name);
    }
    if(i===5)assert(w.pair[1].startsWith('skanavi/'));
  }
  if(plan.id==='geometry')assert.deepEqual([problems.size,paired.size,books.size],[18,36,10]);
}
assert.deepEqual([problems.size,paired.size,books.size],[36,72,10]);
async function profile(browser,width,javaScriptEnabled=true){
  const c=await browser.newContext({viewport:{width,height:820},javaScriptEnabled});
  c.setDefaultTimeout(12000);
  c.on('page',p=>p.on('pageerror',error=>errors.push(p.url()+' '+error.message)));
  if(!process.env.BOOKS_ORIGIN)await c.route('**/*',r=>{
    const u=new URL(r.request().url());
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    return u.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)?
      r.fulfill({path:file}):r.abort();
  });
  return c;
}
async function visit(p,url){
  const response=await p.goto(url);
  if(response)assert(response.ok(),url);
  assert.equal(p.url(),url);
}
async function navigate(p,link,url){
  await Promise.all([p.waitForURL(url),link.click()]);
  assert.equal(p.url(),url);
}
async function answer(box,value){
  await box.locator('input').fill(value);
  await box.locator('input').press('Enter');
}
async function inspectLayout(block){
  const issues=await block.evaluate(el=>{
    const problems=[];
    const svg=el.querySelector('figure svg[role="img"][aria-label]');
    if(!svg||!svg.getAttribute('aria-label')||svg.getBoundingClientRect().width<195)return ['drawing'];
    const v=svg.viewBox.baseVal;
    for(const label of svg.querySelectorAll('text')){
      const b=label.getBBox();
      if(b.x<v.x||b.x+b.width>v.x+v.width||b.y<v.y||b.y+b.height>v.y+v.height)
        problems.push(label.textContent);
    }
    if(document.documentElement.scrollWidth>innerWidth+1)problems.push('overflow');
    for(const item of el.querySelectorAll('p,li,a,input,button')){
      const r=item.getBoundingClientRect();
      if(r.width&&(r.left<-1||r.right>innerWidth+1))problems.push(item.outerHTML.slice(0,100));
    }
    return problems;
  });
  assert.deepEqual(issues,[],await block.getAttribute('id'));
}
// Preserve the expression when a power is rendered with a superscript.
async function readText(node){
  return node.evaluate(el=>{
    const copy=el.cloneNode(true);
    for(const sup of copy.querySelectorAll('sup'))sup.replaceWith('^('+sup.textContent+')');
    return copy.textContent.trim();
  });
}
async function review(browser){
  const c=await profile(browser,320),p=await c.newPage();
  await visit(p,base);
  await navigate(p,p.locator('.shelf-tools a[href="#weeks"]'),base+'#weeks');
  const other=await c.newPage();
  await visit(other,base+'#week-arithmetic-1');
  for(const [j,plan] of plans.entries()){
    if(j===3){
      await navigate(p,p.locator('#weeks a[href="#weeks-2"]'),base+'#weeks-2');
      await visit(other,base+'#week-series-1');
    }
    const group=p.locator('#plan-'+plan.id);
    assert.equal(await group.locator('.week').count(),6);
    await group.locator(':scope > summary').press('Enter');
    await p.waitForURL(base+'#plan-'+plan.id);
    // Opening by hand should leave a link that can be shared or refreshed.
    const manual=group.locator('#'+weekId(plan,5)+' > summary');
    await manual.click();
    await p.waitForURL(base+'#'+weekId(plan,5));
    await p.reload();
    await group.locator('#'+weekId(plan,5)+' input').waitFor();
    await manual.click();
    await p.waitForURL(base+'#plan-'+plan.id);
    const pdf=await group.locator('a[href*=".pdf"]').getAttribute('href');
    const file=j<3?'MathExam-6-nedel.pdf':'MathExam-6-nedel-2.pdf';
    assert.equal(pdf,'/downloads/soviet-math/'+file+'#page='+(3+13*(j%3)));
    if(j<3)assert.equal(await group.locator('.week').last().locator('a[href^="#plan-"]').last().getAttribute('href'),'#plan-'+plans[j+3].id);
    for(const [i,w] of plan.weeks.entries()){
      const id=weekId(plan,i),week=group.locator('#'+id),box=week.locator('.task');
      const to=i?group.locator('#'+weekId(plan,i-1)+' nav a[href="#'+id+'"]'):group.locator('.plan-next');
      await navigate(p,to,base+'#'+id);
      await box.locator('input').waitFor();
      const diagram=p.locator('.week-picture');
      await week.locator('.week-zoom').click();
      await diagram.locator('svg').waitFor();
      assert.equal(await diagram.locator('svg').getAttribute('aria-label'),await week.locator('svg').getAttribute('aria-label'));
      assert(await diagram.locator('div').evaluate(node=>node.scrollWidth>node.clientWidth));
      if(i%2)await p.keyboard.press('Escape');
      else await diagram.locator('button').click();
      await diagram.waitFor({state:'hidden'});
      assert.equal(await readText(week.locator('.week-bridge')),w.bridge);
      assert.equal(await readText(box.locator('p[id^="q-"]')),w.problem);
      assert.equal(await week.locator('sup').count(),
        [w.bridge,w.problem,w.hint,w.feedback,...w.steps,w.why].join('').split('^(').length-1);
      assert.equal(await box.getAttribute('data-key'),id+'-0');
      assert(await box.locator('input').evaluate(input=>input.labels.length===1&&
        input.getAttribute('aria-describedby').split(' ').every(k=>document.getElementById(k))));
      assert(!await box.locator('.answer').isVisible());
      await box.locator('.hint summary').click();
      await week.locator('.week-state').filter({hasText:'Задача начата'}).waitFor();
      assert.equal(await readText(box.locator('.hint p')),w.hint);
      assert(await box.locator('.hint p').isVisible());
      await answer(box,'1/0');
      assert.match(await box.locator('.feedback').innerText(),/Знаменатель/);
      assert(!await box.locator('.answer').isVisible());
      assert(await week.locator('.format').isVisible());
      assert(!await week.locator('.week-warning').isVisible());
      await answer(box,'-1024');
      assert((await readText(box.locator('.feedback'))).endsWith(w.hint),w.title);
      assert.equal(await box.locator('.feedback sup').count(),w.hint.split('^(').length-1);
      await answer(box,checks[plan.id].mistakes[i]);
      assert.equal(await readText(box.locator('.feedback')),w.feedback);
      assert.equal(await box.locator('.feedback sup').count(),w.feedback.split('^(').length-1);
      assert(!await box.locator('.answer ol').isVisible());
      await box.locator('.answer summary').click();
      for(const [k,step] of w.steps.entries()){
        const row=box.locator('.answer li').nth(k);
        assert(await row.isVisible());
        assert.equal(await readText(row),step);
      }
      assert.equal(await readText(box.locator('.answer p')),w.why);
      await inspectLayout(week);
      await answer(box,checks[plan.id].answers[i]);
      assert(await box.locator('input').evaluate(f=>f.readOnly));
      assert.match(await week.locator('.week-state').innerText(),/Повтори/);
      assert.equal(await group.locator('.plan-count').innerText(),'Уроки 0/12 · Задачи '+(i+1)+'/6');
      if(!i&&j%3===0){
        const copy=other.locator('#'+id+' .task.needs-repeat');
        await copy.waitFor();
        await p.reload();
        await box.locator('.redo').waitFor();
        assert.equal(await box.locator('input').inputValue(),w.a);
        await copy.locator('.redo').click();
        await answer(copy,w.a);
        await week.locator('.week-state').filter({hasText:'Задача решена'}).waitFor();
      }
      await box.locator('.redo').click();
      assert.equal(await box.locator('input').inputValue(),'');
      assert(!await box.locator('.answer').isVisible());
      await answer(box,w.a);
      assert.match(await week.locator('.week-state').innerText(),/Задача решена/);
      assert.equal(await group.locator('.plan-next').getAttribute('href'),'#'+weekId(plan,0));
    }
  }
  assert.equal(await p.evaluate(k=>Object.keys(localStorage).filter(s=>s.startsWith(k)).length,prefix),36);
  await c.close();
}
async function study(browser){
  const c=await profile(browser,1280),p=await c.newPage();
  const saved=()=>p.evaluate(k=>Object.entries(localStorage).filter(([s])=>
    s.startsWith(k)&&!s.startsWith(k+'weeks.')).sort(),prefix);
  for(const plan of plans){
    const group=p.locator('#plan-'+plan.id);
    for(const [i,w] of plan.weeks.entries()){
      await p.setViewportSize({width:[1280,768,390,900,550,320][i],height:820});
      const id=weekId(plan,i),week=group.locator('#'+id),box=week.locator('.task');
      if(!i)await visit(p,base+'#'+id);
      else await navigate(p,group.locator('.plan-next'),base+'#'+id);
      await box.locator('input').waitFor();
      await box.locator('input').fill(w.a);
      assert.match(await week.locator('.week-state').innerText(),/Задача начата/);
      await inspectLayout(week);
      for(const [j,name] of w.pair.entries()){
        const [book,key]=name.split('/');
        const lesson=data[book].find(l=>l.id===key);
        const link=week.locator('[data-reading]').nth(j);
        assert.equal(await link.getAttribute('data-reading'),book+'.'+key);
        assert((await link.locator('small').innerText()).includes(editions[book].year));
        assert.equal(await link.locator('b').innerText(),lesson.title);
        assert.equal(await link.locator('span').innerText(),lesson.source);
        assert(!await link.locator('strong').isVisible());
        await navigate(p,link,base+book+'/#'+key);
        const article=p.locator('.lesson#'+key);
        assert.equal(await article.locator('#heading-'+key).innerText(),lesson.title);
        for(const [k,q] of lesson.tasks.entries())await answer(article.locator('.task').nth(k),q.a);
        assert.equal(await article.locator('.task.solved').count(),3);
        await navigate(p,article.locator('.resources a[href="../#'+id+'"]'),base+'#'+id);
        await box.locator('input').waitFor();
        if(!i || i===5){
          await week.locator(':scope > summary:focus').waitFor();
          await p.keyboard.press('Tab');
          assert(await week.locator('[data-reading]').first().evaluate(el=>el===document.activeElement));
        }
        assert.equal(await box.locator('input').inputValue(),w.a);
        assert(await link.locator('strong').isVisible());
        assert.equal(await group.locator('.plan-count').innerText(),'Уроки '+(2*i+j+1)+'/12 · Задачи '+i+'/6');
        assert.equal(await group.locator('.plan-next').getAttribute('href'),'#'+id);
      }
      const before=await saved();
      await answer(box,w.a);
      assert.equal(await group.locator('.plan-count').innerText(),'Уроки '+(2*i+2)+'/12 · Задачи '+(i+1)+'/6');
      assert.deepEqual(await saved(),before);
      if(!i){
        await box.locator('.redo').click();
        await box.locator('.hint summary').click();
        await answer(box,w.a);
        await p.reload();
        await box.locator('.redo').waitFor();
        assert.equal(await box.locator('.feedback').innerText(),'Верно. Задача осталась в повторении.');
        assert.equal(await group.locator('.plan-next').getAttribute('href'),'#'+id);
        await box.locator('.redo').click();
        await answer(box,w.a);
        assert.match(await box.locator('.feedback').innerText(),/Повторено самостоятельно/);
        assert.deepEqual(await saved(),before);
      }
      if(i<5)assert.equal(await group.locator('.plan-next').getAttribute('href'),'#'+weekId(plan,i+1));
      else assert.match(await group.locator('.plan-next').innerText(),/План пройден/);
    }
  }
  await p.reload();
  assert.equal(await p.locator('.week .task.independent').count(),36);
  assert.equal(await p.locator('.week-pair strong:not([hidden])').count(),72);
  await c.close();
}
// Emulate the system palette, not just the site's preferred color scheme.
// Only the illustrations should use their own palette inside the high-contrast UI.
async function accessibleWeeks(browser){
  const c=await profile(browser,901),p=await c.newPage();
  await visit(p,base+'#week-sections-4');
  const week=p.locator('#week-sections-4'),zoom=week.locator('.week-zoom');
  const diagram=p.locator('.week-picture');
  for(const colorScheme of ['dark','light']){
    await p.emulateMedia({forcedColors:'active',colorScheme});
    assert(await p.evaluate(()=>matchMedia('(forced-colors: active)').matches));
    await zoom.press('Enter');
    await diagram.locator('svg').waitFor();
    const opaque=await p.locator('#weeks svg').evaluateAll(images=>images.filter(image=>{
      const css=getComputedStyle(image);
      return css.forcedColorAdjust==='none' && css.backgroundColor==='rgb(255, 255, 255)' &&
        (css.filter.includes('invert(1)')===matchMedia('(prefers-color-scheme: dark)').matches);
    }).length);
    assert.equal(opaque,37,'Independent background for all 36 figures and the enlarged copy');
    assert.equal(await diagram.locator('button').evaluate(el=>getComputedStyle(el).forcedColorAdjust),'auto');
    await p.keyboard.press('Escape');
    await diagram.waitFor({state:'hidden'});
    assert(await zoom.evaluate(btn=>btn===document.activeElement));
  }
  await p.emulateMedia({forcedColors:'none',colorScheme:'light'});
  assert.equal(await week.locator('svg').evaluate(el=>getComputedStyle(el).filter),'none');
  await p.addStyleTag({content:`
    html{font-size:32px!important}body{font-size:34px!important}
    *{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}
    p{margin-bottom:2em!important}`});
  for(const width of [901,960,1280]){
    await p.setViewportSize({width,height:820});
    assert(await p.locator('.plan-title').evaluateAll(titles=>titles.every(title=>
      title.clientWidth>=title.parentElement.clientWidth*.4)), 'Plan headings have room at '+width);
    await inspectLayout(week);
  }
  await c.close();
}
// A background tab may still have a focused input with an older value.
// Asking for help must not submit that value as a new draft.
async function sharedDrafts(browser){
  const c=await profile(browser,390);
  const first=await c.newPage(),second=await c.newPage();
  const id='#week-shift-6',key=prefix+'weeks.week-shift-6-0';
  const a=first.locator(id+' .task'),b=second.locator(id+' .task');
  await visit(first,base+id);
  await visit(second,base+id);
  await first.bringToFront();
  await a.locator('input').fill('17');
  await second.waitForFunction(s=>document.querySelector(s).value==='17',id+' input');
  await first.evaluate(key=>{
    window.received=false;
    addEventListener('storage',e=>{
      if(e.key===key && e.newValue && JSON.parse(e.newValue).checked)window.received=true;
    });
  },key);
  await second.bringToFront();
  await answer(b,'-16');
  await first.waitForFunction(()=>window.received);
  await first.bringToFront();
  assert.equal(await a.locator('input').inputValue(),'17','keep the active edit');
  await a.locator('.hint summary').click();
  await first.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).help,key);
  assert.equal(await a.locator('input').inputValue(),'-16');
  assert(await a.locator('.hint p').isVisible());
  await first.reload();
  await a.locator('form').waitFor();
  assert.equal(await a.locator('input').inputValue(),'-16');
  assert.equal(await readText(a.locator('.feedback')),plans.find(p=>p.id==='shift').weeks[5].feedback);
  await answer(a,'-12');
  await b.locator('.redo').waitFor();
  assert.equal(await b.locator('input').inputValue(),'-12');
  assert(await b.evaluate(el=>el.classList.contains('needs-repeat')));
  await b.locator('.redo').click();
  await answer(b,'-12');
  await first.locator(id+' .task.solved:not(.needs-repeat)').waitFor();
  const record=await first.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  assert(record.done && record.help && record.error && record.reviewed);
  assert.equal(await first.locator(id+' .independent').count(),0);
  // Deliver an in-flight edit after the answer was checked in the other
  // tab. A real removal, in contrast, must propagate without a write back.
  await second.evaluate(key=>localStorage.setItem(key,JSON.stringify({draft:'179',checked:false})),key);
  await second.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.done,key);
  assert.deepEqual(await second.evaluate(key=>JSON.parse(localStorage.getItem(key)),key),record);
  await second.evaluate(key=>localStorage.removeItem(key),key);
  await first.locator(id+' .task:not(.solved)').waitFor();
  assert.equal(await a.locator('input').inputValue(),'');
  assert.equal(await first.evaluate(key=>localStorage.getItem(key),key),null);
  await c.close();
}
async function fallback(browser){
  const c=await profile(browser,320,false),p=await c.newPage();
  await visit(p,base+'#weeks');
  for(const plan of plans){
    const group=p.locator('#plan-'+plan.id);
    await group.locator(':scope > summary').click();
    for(const [i,w] of plan.weeks.entries()){
      const week=group.locator('#'+weekId(plan,i));
      await week.locator(':scope > summary').click();
      assert(!await week.locator('form').isVisible());
      assert(!await week.locator('.format').isVisible());
      assert(await week.locator('noscript p').isVisible());
      await week.locator('.hint summary').click();
      await week.locator('.answer summary').click();
      assert.equal(await readText(week.locator('.hint p')),w.hint);
      assert(await week.locator('.answer ol').isVisible());
      await inspectLayout(week);
    }
  }
  await c.close();
  const blocked=await profile(browser,390);
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
  const q=await blocked.newPage();
  await visit(q,base+'#week-algebra-6');
  const box=q.locator('#week-algebra-6 .task');
  await answer(box,'9/2');
  assert(await q.locator('#storage').isVisible());
  assert(await q.locator('#week-algebra-6 .week-warning').isVisible());
  assert(await q.locator('#week-algebra-6 .task.solved').isVisible());
  await visit(q,base+'#week-series-5');
  await answer(q.locator('#week-series-5 .task'),'1/2');
  assert(await q.locator('#week-series-5 .week-warning').isVisible());
  assert(await q.locator('#week-series-5 .task.solved').isVisible());
  const series=q.locator('#week-series-5');
  await series.locator('.redo').click();
  const warning=series.locator('form .week-warning');
  assert(await warning.isVisible());
  const described=await series.locator('input').getAttribute('aria-describedby');
  assert(described.split(' ').includes(await warning.getAttribute('id')));
  assert.match(await series.locator('.feedback').innerText(),/только на этой странице/);
  await blocked.close();
}
(async()=>{
  const browser=await engines[engine].launch(engine==='chromium'?
    {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined}:{executablePath:engines[engine].executablePath()});
  try{
    await sharedDrafts(browser);
    if(engine==='chromium')await accessibleWeeks(browser);
    await review(browser);
    await study(browser);
    await fallback(browser);
    assert.deepEqual(errors,[]);
    console.log('SOVIET_WEEKS_OK',engine,process.env.BOOKS_ORIGIN||'local','36 questions, 72 lesson round trips');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
