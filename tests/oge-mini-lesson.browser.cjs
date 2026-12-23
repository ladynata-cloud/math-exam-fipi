'use strict';
// Synthetic learner paths from both maps, including delayed help and a fresh try.
// Run at the repository root with Playwright. LIVE=1 uses the public origin.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const base='https://mathexam.space';
const answers=[
  null,[12,24,14,27],[96,360,112,486],[38,75,40,84],[5,7,4,10],[6048,16200,8064,17496],
  ['5/8','2/4','7/16','0,45'],['−2,6','-4.4','-1.8','−3,2'],[6,12,35,30],[7,-2,5,-4],
  ['7/10','0,30','3/5','0.4'],[2,-1,-2,1],[6,4,9,3],[1,-4,3,-2],[27,24,29,40],
  [6,5,9,8],[52,38,61,45],[32,60,96,84],[12,14,20,15],null,
  [7,4,8,9],[12,15,10,16],[3,2,6,4],[20,52,40,68],null,[6,12,15,18]
];
const readModule=async()=>import('data:text/javascript;base64,'+fs.readFileSync('oge/lesson-data.js').toString('base64'));
const widths=[320,390,1280];
(async()=>{
  const {lesson}=await readModule();
  for(let n=1;n<=25;n++) {
    const unique=new Set();
    for(let i=0;i<4;i++) {
      const t=lesson(n,i);
      assert.equal(t.steps.length,3);
      unique.add(t.question+t.draw(0));
      for(const s of [...t.steps,t.solo]) {
        assert.ok(s.why&&s.hint&&s.q && s.a!==undefined);
        if(s.choices) {
          assert.equal(s.a,s.choices[0][0]);
          assert.equal(new Set(s.choices.map(x=>x[0])).size,3);
          assert.ok(s.choices.every(x=>x[0]&&x[1]));
        } else {
          assert.ok(Number.isFinite(s.a));
          assert.ok(!Object.hasOwn(s.errors,String(s.a)),n+' error key duplicates right answer');
        }
      }
      for(let j=0;j<4;j++) assert.doesNotMatch(t.draw(j),/NaN|undefined|Infinity/);
    }
    assert.equal(unique.size,4,'repeated problem '+n);
  }
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:320,height:670}});
    page.setDefaultTimeout(5500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    if(!process.env.LIVE) await page.route('**/*',r=>{
      const url=new URL(r.request().url());
      const p=url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':'');
      return url.origin===base && fs.existsSync(p) && fs.statSync(p).isFile()?r.fulfill({path:p}):r.abort();
    });
    let links;
    for(const route of ['/oge/','/trainers/oge-course/']) {
      await page.goto(base+route+'#all-topics');
      const grid=page.locator('.oge-all-topics-grid a[data-oge-topic]');
      const urls=()=>grid.evaluateAll(as=>as.map(a=>a.href));
      const initial=await urls();
      assert.equal(initial.length,25);
      await page.getByRole('button',{name:'Мини-урок',exact:true}).press('Enter');
      const selected=await urls();
      assert.deepEqual(selected,initial.map((x,i)=>x+'?lesson='+(i+1)));
      if(links) assert.deepEqual(links,selected);
      links=selected;
    }
    const modal=page.locator('[data-oge-mini] dialog');
    const part=sel=>modal.locator(sel);
    const submit=async(s,value=s.a)=>{
      if(s.choices) {
        const index=await part('.option').evaluateAll((bs,a)=>bs.findIndex(b=>b.innerHTML===a),value);
        assert.notEqual(index,-1,'option '+value);
        await part('.option').nth(index).press('Enter');
      } else {
        await part('input').fill(String(value));
        await part('input').press('Enter');
      }
    };
    async function fit() {
      assert.ok(await part('.sheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().right<=innerWidth),page.url());
    }
    const next=()=>part('.tools .go').press('Enter');
    for(let n=1;n<=25;n++) {
      await page.setViewportSize({width:widths[(n-1)%3],height:680});
      await page.goto(links[n-1]);
      await modal.waitFor();
      await fit();
      const guided=lesson(n,0);
      const start=await part('.model').innerHTML();
      for(let j=0;j<3;j++) {
        const s=guided.steps[j];
        assert.equal(await part('.sheet').getAttribute('data-phase'),'learn');
        if(!j) {
          await submit(s,s.choices[1][0]);
          await part('.incorrect').waitFor();
          await part('.tools button').first().press('Enter');
          assert.equal(await part('.hint').textContent(),s.hint);
        }
        await submit(s);
        await part('.success').waitFor();
        await fit();
        if(n===24) assert.equal(await part('.square').count(),Number(j===2));
        await next();
      }
      assert.notEqual((await part('.condition').innerText())+(await part('.model').innerHTML()),guided.question+start);
      for(const i of [1,2,3,0]) {
        const t=lesson(n,i);
        assert.equal(await part('.sheet').getAttribute('data-phase'),'solo');
        assert.equal(await part('.past,.hint,.success').count(),0);
        if(n===6&&i===1) {
          for(const invalid of ['','1/0','0.500000000000000001','1+1','1e2']) {
            await submit(t.solo,invalid);
            await part('.incorrect').waitFor();
          }
        }
        await submit(t.solo,answers[n]?.[i]??t.solo.a);
        await part('.success').waitFor();
        assert.match(await part('.success').innerText(),n===6&&i===1?/после исправления/:/самостоятельно/);
        await fit();
        if(n<5) assert.equal(await part('a.plain').first().getAttribute('href'),new URL(links[n]).pathname+'?lesson='+(n+1));
        if(i!==0) await next();
      }
      await part('.exit').press('Escape');
      await modal.waitFor({state:'detached'});
      assert.equal(page.url(),links[n-1].split('?')[0]);
      console.log('OK',n);
    }
    await page.goto(links[13]);
    await part('.tools button').last().press('Enter');
    await submit(lesson(14,0).solo,30);
    assert.match(await part('.incorrect').innerText(),/лишняя прибавка/);
    await part('.tools button').first().press('Enter');
    assert.equal(await part('.sheet').getAttribute('data-phase'),'learn');
    for(let j=0;j<3;j++) {
      await part('.tools button').first().press('Enter');
      await part('.tools button').first().press('Enter');
      assert.equal(await part('.success').count(),0);
      await next();
    }
    await submit(lesson(14,1).solo,24);
    await part('.success').waitFor();
    await part('.tools .plain').first().click();
    await modal.waitFor({state:'detached'});
    for(const suffix of ['&board=1','&embed=1','&mode=exam','&teacher=1','&lesson=14','#x','1']) {
      await page.goto(links[13]+suffix);
      assert.equal(await page.locator('[data-oge-mini]').count(),0);
    }
    await page.goto(links[13].replace('lesson=14','lesson=13'));
    await page.waitForTimeout(120);
    assert.equal(await page.locator('[data-oge-mini]').count(),0);
    if(!process.env.LIVE) {
      await page.route('**/lesson-practice.css',r=>r.abort());
      await page.goto(links[8]);
      await page.waitForTimeout(250);
      assert.equal(await page.locator('[data-oge-mini]').count(),0);
      assert.ok(await page.locator('nav.oge-wayfinding').isVisible());
    }
    assert.deepEqual(errors,[]);
    console.log('OGE_MINI_LESSON_OK · 25 guided · 100 independent');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
