'use strict';
// Offline DOM regression for the modern page. State is only read, never mutated by the test.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=fs.realpathSync(process.argv[2]||path.resolve(__dirname,'..'));
const origin='https://mathexam.invalid';
const route='/trainers/oge-basics/multiplication-division/division-append-zeros.html';
const types={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',
  json:'application/json',svg:'image/svg+xml',png:'image/png',webp:'image/webp',woff2:'font/woff2'};
const state=page=>page.evaluate(()=>window.__trainerDebug.state());
async function attempt(page,value,click=false){
  const input=page.locator('#answerArea input');
  await input.fill(value);
  if(click)await page.locator('#answerArea button').click();
  else await input.press('Enter');
}
async function checkLongError(page,phase,digits){
  const value='1'.repeat(digits);
  await attempt(page,value);
  assert.equal((await state(page)).phase,phase);
  const feedback=page.locator('#feedback');
  assert((await feedback.innerText()).includes(value),'feedback must keep the whole number');
  const [pageWidth,viewport,content,box]=await feedback.evaluate(el=>[
    document.documentElement.scrollWidth,innerWidth,el.scrollWidth,el.clientWidth
  ]);
  assert(pageWidth<=viewport,phase+' with '+digits+' digits widened the page to '+pageWidth+' at '+viewport);
  assert(box>0&&content<=box,phase+' feedback must wrap inside its visible box');
}
async function checkHints(page,phase,first,second){
  await page.locator('.bh-toggle').click();
  const text=()=>page.locator('#hintStack').innerText();
  // Opening the panel already requests the first hint.
  assert((await text()).includes(first),phase+' first hint: '+await text());
  await page.locator('#hint2').click();
  assert((await text()).includes(second),phase+' second hint: '+await text());
  assert.doesNotMatch(await text(),/Правильная граница|прямым вычислением|Ответ:/);
  assert.equal(await page.locator('#multiples .reveal').count(),0);
  assert.equal((await state(page)).phase,phase);
  await page.locator('.bh-close').click();
}
async function complete(page,wrong){
  const first=await state(page);
  const {steps,expected,d}=first.task;
  assert.equal(first.phase,'digit');
  assert.equal(first.task.mode,'appendZeros');
  assert.equal(steps.at(-1).rem,0);
  for(let i=0;i<steps.length;i++){
    const s=steps[i];
    if(i>0)await page.locator('#bringBtn').click();
    if(i===first.task.commaBefore)await page.locator('#commaBtn').click();
    assert.equal((await state(page)).phase,'digit');
    assert.equal(Math.floor(s.partial/d),s.qd);
    assert.equal(s.partial-s.qd*d,s.rem);
    if(wrong && i===0){
      const bad=s.qd===0?1:s.qd-1;
      await page.locator('#multiples button').nth(bad).click();
      const feedback=await page.locator('#feedback').innerText();
      assert(feedback.includes(String(bad))&&feedback.includes(String(d)));
      assert.match(feedback,/цифру поменьше|ещё одну группу/);
      await checkHints(page,'digit',String(s.partial),'остаток меньше');
    }
    await page.locator('#multiples button').nth(s.qd).click();
    const display=await page.locator('#quotientDisplay').textContent();
    assert(expected.startsWith(display),'misplaced comma: '+display+' / '+expected);
    assert.equal(s.prod,d*s.qd);
    if(wrong && i===0){
      for(const digits of [75,500])await checkLongError(page,'product',digits);
      await attempt(page,String(s.prod+1));
      assert.equal((await state(page)).phase,'product');
      assert.equal((await state(page)).clean,false);
      assert((await page.locator('#feedback').innerText()).includes(String(s.prod+1)));
      await checkHints(page,'product',s.qd+' · '+d,s.qd===0?'не изменилось':s.qd===1?'одну группу':(s.qd-1)+' · '+d);
    }
    await attempt(page,String(s.prod));
    assert.equal((await state(page)).phase,'remainder');
    if(i===steps.length-1){
      if(wrong){
        await checkLongError(page,'remainder',500);
        const before=await state(page);
        await attempt(page,'−1');
        assert.equal((await state(page)).phase,'remainder');
        assert.equal((await state(page)).attempts,before.attempts+1);
        assert.match(await page.locator('#feedback').innerText(),/отрицательным/);
        await attempt(page,'1');
        assert((await page.locator('#feedback').innerText()).includes(s.prod+' + 1'));
        await checkHints(page,'remainder',s.partial+' − '+s.prod,'убрали всё');
      }
      for(const invalid of ['', '   ', '()', '0,', '0e1', '0x0', '0 0','0..0','0,00.0']){
        const old=await state(page);
        await attempt(page,invalid,invalid==='');
        const now=await state(page);
        assert.equal(now.phase,old.phase,'invalid input advanced the lesson: '+JSON.stringify(invalid));
        for(const field of ['stepIndex','attempts','clean','independent','supported','help'])
          assert.equal(now[field],old[field],field+' changed for '+JSON.stringify(invalid));
        assert.match(await page.locator('#feedback').textContent(),/число/i);
      }
    }
    await attempt(page,i===steps.length-1?(wrong?'0,0':'0'):String(s.rem));
  }
  const end=await state(page);
  assert.equal(end.phase,'done');
  assert.equal(await page.locator('#quotientDisplay').textContent(),expected);
  assert.equal(end.independent-first.independent,wrong?0:1);
  assert.equal(end.supported-first.supported,wrong?1:0);
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME75});
  console.log('pid',process.pid,'Chromium',browser.version());
  try{
    for(const width of [320,390,1280]){
      const ctx=await browser.newContext({viewport:{width,height:760},serviceWorkers:'block'});
      await ctx.route('**/*',request=>{
        const url=new URL(request.request().url());
        if(url.origin!==origin)return request.abort();
        const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
        if(!fs.existsSync(file)||!fs.realpathSync(file).startsWith(root+'/')||!fs.statSync(file).isFile())
          return request.fulfill({status:404,body:'missing'});
        return request.fulfill({body:fs.readFileSync(file),contentType:types[path.extname(file).slice(1)]||'application/octet-stream'});
      });
      const page=await ctx.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(5500);
      await page.goto(origin+route);
      await page.locator('#multiples button').first().waitFor({state:'visible'});
      await complete(page,false);
      await page.locator('#nextBtn').click();
      await complete(page,true);
      await page.locator('#nextBtn').click();
      await page.locator('.bh-toggle').click();
      await page.locator('#solution').click();
      const opened=await state(page);
      assert.equal(opened.phase,'done');
      assert.equal(opened.reviewed,1);
      assert.equal(opened.independent,1);
      assert.equal(opened.supported,1);
      assert.equal(await page.locator('#multiples button:enabled').count(),0);
      assert((await page.locator('#hintStack').innerText()).includes(opened.task.expected));
      await page.reload();
      await page.locator('#multiples button').first().waitFor({state:'visible'});
      const recovered=await state(page);
      assert.equal(recovered.independent,1);
      assert.equal(recovered.supported,1);
      assert.equal(recovered.reviewed,1);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const result=await page.evaluate(()=>{
        const t={mode:'appendZeros',expected:'1,75'};
        return ['1,75','1.75','01,750','1,75000000001','1.75e0','()','', '1 7 5','1,7'].map(x=>window.__trainerDebug.finalMatches(x,t));
      });
      assert.deepEqual(result,[true,true,true,false,false,false,false,false,false]);
      assert.deepEqual(errors,[]);
      await ctx.close();
      console.log('OK',width);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
