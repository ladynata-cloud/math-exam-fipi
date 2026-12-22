'use strict';
// Run with the locked Playwright from video-worker. Set BOOKS_ORIGIN to
// verify deployed pages in a disposable browser profile instead of local files.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {data,editions} = require('./soviet-math-books.cjs');
const {rational,same} = require('../soviet-math/courses/practice.js');
const sources = require('../soviet-math/sources.js');
const root = path.resolve(__dirname,'..');
const origin = process.env.BOOKS_ORIGIN || 'https://math.test';
const base = origin+'/soviet-math/courses/';
const key = 'mathExam.sovietBooks.v1.';
const errors=[];
for(const bad of ['',' ','1/0','4/00','1/','7e1','2 + 3','1,2.3','1 3/2','1.','9'.repeat(49)]) assert.equal(rational(bad),null);
for(const [a,b] of [['−1 2/4','-1.5'],['+3/4','0,75'],['.5','1 / 2'],['0','-0']])assert(same(rational(a),rational(b)));
assert(!same(rational('1/3'),rational('0.3333333333333333')));
const ids = Object.keys(editions);
const questions = new Set(), chapters = new Set(), numbers=new Set();
for (const id of ids) {
  const list=data[id];
  assert.equal(list.length,18);
  assert.equal(new Set(list.map(l=>l.id)).size,18);
  assert.equal(data.checks[id].length,3);
  for (const l of list) {
    assert.match(l.source,/с\. \d/);
    if(id==='arithmetic')assert(sources.forTopic(l.drill));
    if(id==='geometry')assert.match(l.diagram,/role="img".*aria-label="/);
    if(id==='skanavi'){
      assert(l.bookTask.length>60);
      const [,chapter,num] = l.source.match(/^Глава (\d+).*№ (\d+\.\d+)/);
      assert.equal(chapter,num.split('.')[0]);
      chapters.add(chapter);numbers.add(num);
    }
  }
  for(const t of [...list.flatMap(l=>l.tasks),...data.checks[id].flat()]){
    assert(!questions.has(t.q),t.q);
    questions.add(t.q);
    const a=rational(t.a), w=rational(t.wrong);
    assert(a && w && !same(a,w),t.q);
    for(const text of [t.solution,t.feedback,t.hint])assert(text.length>=12 && !/undefined|NaN|\[object/.test(text),text);
  }
}
assert.equal(chapters.size,16);assert.equal(numbers.size,18);assert.equal(questions.size,252);
async function open(browser,width,js=true) {
  const p=await browser.newPage({viewport:{width,height:840},javaScriptEnabled:js});
  p.on('pageerror',e=>errors.push(e.message));
  if (!process.env.BOOKS_ORIGIN) await p.route('**/*',r=>{
    const u=new URL(r.request().url());
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    return u.origin===origin && file.startsWith(root+path.sep) && fs.existsSync(file)?r.fulfill({path:file}):r.abort();
  });
  p.setDefaultTimeout(12000);
  return p;
}
async function visit(p,url) {
  const r=await p.goto(url);
  if(r)assert.equal(r.status(),200,url);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),url);
  if(url.startsWith(base) && !p.url().includes('#')){
    const home=p.locator('[data-mathexam-home-link]');
    const rect=await home.boundingBox();
    assert(rect && rect.x>=0 && rect.height>=44 && rect.x+rect.width<=p.viewportSize().width+1,url);
    await home.click({trial:true});
  }
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
  try {
    const p=await open(browser,320);
    await visit(p,origin+'/courses/');
    await p.locator('a[href="/soviet-math/courses/"]').first().press('Enter');
    await p.waitForURL(base);
    assert.equal(await p.locator('.volume').count(),4);
    await p.evaluate(()=>localStorage.setItem('mathExam.sovietMath.v1','preserve'));
    for(const id of ids){
      await visit(p,base);
      await p.locator('[data-book='+id+']').click();
      await p.waitForURL(base+id+'/');
      const count=await p.evaluate(async id=>{
        const must=(ok,m)=>{if(!ok)throw Error(id+' '+m);};
        const all=(q,el=document)=>Array.from(el.querySelectorAll(q));
        const visible=e=>!!e.getClientRects().length;
        const ids=all('[id]').map(e=>e.id);
        must(ids.length===new Set(ids).size,'duplicate id');
        for(const a of all('a[href^="#"]'))must(document.getElementById(a.hash.slice(1)),a.hash);
        must(all('.lesson').length===21 && all('.reason').length===3,'chapter count');
        let count=0;
        for(const link of all('.toc-link')){
          const routed=new Promise(resolve=>addEventListener('hashchange',resolve,{once:true}));
          link.click();await routed;
          const lesson=document.querySelector(location.hash);
          must(visible(lesson),'lesson hidden');
          for(const box of all('.task',lesson)){
            const el=s=>box.querySelector(s);
            const input=el('input'), feedback=el('.feedback');
            const enter=v=>{input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));el('form').requestSubmit();};
            must(visible(input)&&!visible(el('.answer')),box.dataset.key);
            enter('7/0');
            must(/Знаменатель/.test(feedback.innerText)&&!visible(el('.answer')),'invalid entry');
            enter(box.dataset.wrong);
            must(feedback.innerText===el('.specific').textContent,box.dataset.key+' mistake');
            el('.hint summary').click();
            must(visible(el('.hint p')) && el('.hint p').innerText.length>=12,'hint');
            el('.answer summary').click();
            must(visible(el('.answer p')) && el('.answer p').innerText.length>=12,'solution');
            must(document.documentElement.scrollWidth<=innerWidth+1,'overflow '+location.hash);
            enter(box.dataset.answer.replace('.',','));
            must(box.classList.contains('solved')&&!box.classList.contains('independent'),'help miscount');
            count++;
          }
        }
        return count;
      },id);
      assert.equal(count,63);
      await p.reload();
      assert.equal(await p.locator('.solved').count(),63);
      assert.equal(await p.evaluate(()=>localStorage.getItem('mathExam.sovietMath.v1')),'preserve');
      await p.locator('.lesson:visible .crumbs a').click();
      await p.locator('#program').waitFor();
      assert.match(await p.locator('#progress').innerText(),/18 из 18.*3 из 3.*0 из 63/);
      await p.fill('#search','абракадабра');
      assert.equal(await p.locator('.toc-link:visible').count(),0);
      await p.fill('#search',id==='skanavi'?'№ 6.005':id==='geometry'?'13':data[id][0].title);
      assert(await p.locator('.toc-link:visible').count()>0);
      if(id==='skanavi')assert.equal(await p.locator('.toc-link:visible').getAttribute('href'),'#equations');
      await visit(p,base);
      assert.equal(await p.locator('#resume').getAttribute('href'),id+'/#check-3');
      console.log(id,count);
    }
    await p.close();
    const desk=await open(browser,1260);
    await visit(desk,base);
    await desk.evaluate(k=>localStorage.setItem(k,JSON.stringify({done:true,draft:'123'})),key+'arithmetic.digits-0');
    await visit(desk,base+'arithmetic/#digits');
    const input=desk.locator('#a-digits-0');
    await input.fill('72');
    await desk.reload();
    assert.equal(await input.inputValue(),'72');
    await input.fill('720');await input.press('Enter');
    await desk.locator('.independent').waitFor();
    await desk.locator('.skip').press('Enter');
    assert(desk.url().endsWith('#digits'));
    await desk.emulateMedia({media:'print'});
    assert.equal(await desk.locator('.task:visible').count(),3);
    assert.equal(await desk.locator('form:visible').count(),0);
    await desk.close();
    const denied=await open(browser,390);
    await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled');}}));
    await visit(denied,base+'geometry/#pythagoras');
    await denied.locator('#storage').waitFor();
    await denied.fill('#a-pythagoras-0','13');
    await denied.locator('#a-pythagoras-0').press('Enter');
    await denied.locator('.independent').waitFor();
    await denied.close();
    const paper=await open(browser,375,false);
    for(const id of ids){
      await visit(paper,base+id+'/');
      assert.equal(await paper.locator('.lesson:visible').count(),21);
      await paper.locator('.answer summary').first().click();
      await paper.locator('.answer p').first().waitFor();
    }
    await paper.close();
    assert.deepEqual(errors,[]);
    console.log('SOVIET_BOOK_COURSES_OK: 72 lessons, 12 reviews, 252 exercises, 18 book numbers');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
