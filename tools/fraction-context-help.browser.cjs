'use strict';
// node tools/fraction-context-help.browser.cjs [chromium|webkit|firefox]. All requests stay here.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium,webkit,firefox} = require('playwright');
const root = path.resolve(__dirname,'..');
const origin = 'https://mathexam.space';
const training = '/route/fractions/';

async function check(browser,width,height){
  const touch = width < 768;
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,
    serviceWorkers:'block',reducedMotion:'reduce'});
  const errors = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin)return route.abort();
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      errors.push(u.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  const el=selector=>page.locator(selector);
  const press=selector=>touch?el(selector).tap():el(selector).press('Enter');
  async function opening(selector,count){
    const tools=el('#atlas-tools');
    await tools.locator('button').waitFor();
    assert(await tools.evaluate(t=>t.getBoundingClientRect().top>=document.querySelector('main').getBoundingClientRect().bottom));
    assert.equal(await tools.locator('a:visible').count(),6);
    const controls=el(selector);
    assert.equal(await controls.count(),count);
    for(const control of await controls.all()){
      const box=await control.boundingBox();
      assert(box&&box.y>=0&&box.height>=44&&box.y+box.height<=height+1,'Opening controls at '+width);
      assert(await control.evaluate(c=>{
        const r=c.getBoundingClientRect();
        return c.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }));
    }
  }
  const fields=el('#work input'), note=el('#notice');
  async function submit(x,y){
    await fields.first().fill(String(x));
    await fields.last().fill(String(y));
    if(touch)await press('#check');else await fields.last().press('Enter');
  }
  async function typeAnswer(){
    await fields.first().fill('');
    await fields.first().pressSequentially('5/12');
    assert.deepEqual(await fields.evaluateAll(xs=>xs.map(x=>x.value)),['5','12']);
    assert(await fields.last().evaluate(x=>x===document.activeElement));
    await page.keyboard.press('Enter');
    assert(await el('#next').isVisible());
  }
  try{
    await page.goto(origin+training);
    await opening('#work input,#check,#guide',4);
    assert(await el('main a[href="/route/fractions/change/"]').isVisible());
    await press('.lesson-link');
    await opening('#join,#direct',2);
    await press('#direct');
    await el('#u').pressSequentially('5/12');
    await page.keyboard.press('Enter');
    assert.deepEqual(await el('#form input').evaluateAll(xs=>xs.map(x=>x.value)),['5','12']);
    assert(await el('#next').isVisible());
    await press('#quick');
    await opening('#work input,#check,#guide',4);
    const seen=new Set();
    // Submit the same misconception on each real exercise, then correct it.
    for(let i=0;i<12;i++){
      const terms=await el('#work .math .frac[role=img] span').evaluateAll(xs=>xs.map(x=>Number(x.textContent)));
      assert.equal(terms.length,4);
      seen.add(terms.join('/'));
      const [a,b,c,d]=terms, x=a+c, y=b+d;
      await submit(x,y);
      if(!i){
        assert.deepEqual(terms,[1,4,1,6]);
        assert.equal(await note.locator('a').getAttribute('href'),training+'lesson/');
      }else{
        const [u,v,s,t]=a*d>c*b?[a,b,c,d]:[c,d,a,b];
        const compare=note.locator('.comparison');
        assert.equal(await note.locator('a').count(),0);
        assert.match(await note.innerText(),/меньше/);
        const fractions=note.locator('p .frac[role=img]');
        assert.deepEqual(await fractions.locator('span').evaluateAll(xs=>xs.map(x=>Number(x.textContent))),[x,y,u,v,s,t]);
        assert(await fractions.evaluateAll(xs=>xs.every(f=>{
          const [top,bottom]=f.children;
          return top.getBoundingClientRect().bottom<=bottom.getBoundingClientRect().top+1 &&
            parseFloat(getComputedStyle(bottom).borderTopWidth)>0;
        })));
        const model=await compare.locator('.ribbon').evaluateAll(rows=>rows.map(row=>
          [row.querySelectorAll('.filled').length,row.children.length]));
        assert.deepEqual(model,[[u,v],[x,y]]);
        assert(x*v<u*y);
        if(i===1){
          const message=await note.innerText();
          // The browser may restore the top of the page after navigation.
          await page.evaluate(()=>window.scrollTo(0,0));
          await page.reload();
          await el('#atlas-tools').waitFor();
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
          assert.equal(await note.innerText(),message);
          assert.equal(await fields.last().inputValue(),String(y));
          assert(await note.evaluate(n=>n===document.activeElement),'Restored note should have focus');
          const box=await compare.boundingBox();
          assert(box&&box.y>=0&&box.y+box.height<=height,'Restored comparison at '+width+': '+JSON.stringify(box));
        }
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(!i)await typeAnswer();
      else {
        const top=a*d+c*b,bottom=b*d;
        await submit(top,bottom);
        let factor=1;
        for(let k=2;k<=top;k++)if(top%k===0 && bottom%k===0)factor=k;
        if(factor>1){
          assert.equal(await el('#next').count(),0);
          assert.match(await el('#task').innerText(),/Сократи дробь/);
          await submit(top/factor,bottom/factor);
        }
      }
      assert.equal(await note.locator('.comparison').count(),0);
      await press('#next');
    }
    assert.equal(seen.size,12);
    // Back at 1/4 + 1/6: the two conversion fields are separate numerators.
    await press('#guide');
    await fields.first().fill('12');
    await press('#check');
    await fields.first().pressSequentially('3/2');
    assert.deepEqual(await fields.evaluateAll(xs=>xs.map(x=>x.value)),['3/2','']);
    await submit(3,2);
    await typeAnswer();
    assert.deepEqual(errors,[]);
    console.log('PASS fraction comparisons',browser.browserType().name(),width,height);
  }finally{await page.close();}
}

(async()=>{
  const engine=process.argv[2]||'chromium';
  assert(['chromium','webkit','firefox'].includes(engine),'Unknown browser '+engine);
  const executablePath=process.env.BROWSER_EXECUTABLE_PATH || (engine==='chromium'?process.env.CHROMIUM_PATH:undefined);
  const browser=await ({chromium,webkit,firefox})[engine].launch({executablePath});
  try{
    for(const size of [[320,640],[390,844],[768,850],[1280,800]])await check(browser,...size);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
