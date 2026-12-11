'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core'), {createHash}=require('node:crypto');
const url=pathToFileURL(process.argv[2]).href;
const html=fs.readFileSync(process.argv[2]);
const sha256=createHash('sha256').update(html).digest('hex');
const cards=JSON.parse(html.toString().match(/id="bank">([^<]+)<\/script>/)[1]);
assert.equal(cards.length,75);
assert.equal(new Set(cards.flatMap(c=>c.problems.map(q=>q.question))).size,225);
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME75});
  console.log({pid:process.pid,sha256,chromium:browser.version()});
  try {
    for(const width of [320,390,768,1280]){
      const ctx=await browser.newContext({viewport:{width,height:760},locale:'ru-RU',serviceWorkers:'block'});
      const requests=[],errors=[];
      await ctx.route('**/*',r=>{
        if(r.request().url()===url)return r.continue();
        requests.push(r.request().url());
        return r.abort();
      });
      const page=await ctx.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(5000);
      await page.goto(url);
      const get=id=>page.locator('#'+id);
      const click=async id=>get(id).click();
      const select=async key=>{await click('choose');await page.locator('[data-key="'+key+'"]').click();};
      const answer=async value=>{await get('answer').fill(value);await get('answer').press('Enter');};
      await click('choose');
      await get('edition').selectOption('79');
      await get('find').fill('79');
      assert.deepEqual(await page.locator('#choices button').evaluateAll(ns=>ns.map(n=>n.dataset.key)),['52']);
      await get('edition').selectOption('75');
      assert.equal(await page.locator('#choices button').count(),0);
      await get('find').fill('№3');
      assert.equal(await page.locator('#choices button').count(),10);
      await get('find').fill('проценты');
      assert(await page.locator('#choices button').count()>=4);
      await click('choose');
      await select('24');
      await answer('1e+3');
      assert((await get('feedback').textContent()).includes('одно число'));
      await answer('1,75000000000000000001');
      assert.equal(await get('tip').textContent(),cards.find(c=>c.key==='24').hint);
      await page.reload();
      assert((await get('feedback').textContent()).includes('не получилось'));
      await answer('01.7500');
      assert((await get('feedback').textContent()).includes('тренировки'));
      await click('next');
      await click('help');
      await page.reload();
      await answer('1,625');
      assert((await get('feedback').textContent()).includes('тренировки'));
      await click('next');
      await answer('1,8');
      assert((await get('summary').textContent()).includes('1 из 3'));
      await page.reload();
      assert((await get('overall').textContent()).includes('1 из 225'));
      await click('again');
      await select('61');
      await get('answer').fill('7');
      await click('negative');
      await get('answer').press('Enter');
      assert((await get('feedback').textContent()).includes('первой попытки'));
      await click('next');
      await click('help');
      await click('explain');
      assert((await get('proof').textContent()).includes('-9'));
      await click('next');
      await answer('−12');
      assert((await get('summary').textContent()).includes('2 из 3'));
      await click('again');
      const report=await page.evaluate(()=>{
        const all=JSON.parse(document.getElementById('bank').textContent);
        const el=id=>document.getElementById(id);
        const check=(condition,msg)=>{if(!condition)throw new Error(msg);};
        let solved=0,overflow=0,below=[];
        for(const c of all){
          el('choose').click();
          document.querySelector('[data-key="'+c.key+'"]').click();
          check(el('title').textContent===c.title,c.key+' title');
          check(el('course').href==='https://mathexam.space'+c.current,c.key+' link');
          for(let i=0;i<3;i++){
            const item=c.problems[i];
            const read=id=>[...el(id).childNodes].map(n=>n.nodeType===3?n.textContent:[...n.children].map(x=>x.textContent).join('/')).join('');
            check(read('problem')===item.question,c.key+' statement');
            check(!el('proof').textContent && !el('tip').textContent,c.key+' leaked answer');
            window.scrollTo(0,0);
            if(document.documentElement.scrollWidth>innerWidth+1)overflow++;
            if(el('form').getBoundingClientRect().bottom>innerHeight)below.push(c.key+'-'+i);
            el('answer').value=item.answer;
            el('form').requestSubmit();
            check(el('feedback').textContent.includes('первой попытки'),c.key+' credit');
            check(read('proof')===item.proof,c.key+' proof');
            if(document.documentElement.scrollWidth>innerWidth+1)overflow++;
            if(i<2)el('next').click();
            solved++;
          }
        }
        return {solved,overflow,below,overall:el('overall').textContent};
      });
      console.log(JSON.stringify({width,...report}));
      assert.equal(report.overflow,0);
      assert.equal(report.solved,225);
      assert(report.overall.includes('225 из 225'));
      await page.reload();
      assert.equal(await get('overall').textContent(),report.overall);
      const wrong=await page.evaluate(()=>{
        const el=id=>document.getElementById(id);
        const all=JSON.parse(el('bank').textContent);
        let count=0;
        for(const c of all){
          el('choose').click();
          document.querySelector('[data-key="'+c.key+'"]').click();
          el('again').click();
          for(let i=0;i<3;i++){
            const item=c.problems[i];
            if(el('tip').textContent || el('proof').textContent)
              throw new Error('stale guidance '+c.key+' '+i);
            el('answer').value=item.wrong;
            el('form').requestSubmit();
            if(el('tip').textContent!==c.cue || el('proof').textContent || el('form').hidden)
              throw new Error('wrong cue '+c.key+' '+i);
            el('answer').value=item.answer;
            el('form').requestSubmit();
            if(!el('feedback').textContent.includes('тренировки'))throw new Error('guided '+c.key);
            if(i<2)el('next').click();
            count++;
          }
        }
        return count;
      });
      assert.equal(wrong,225);
      console.log('targeted',width,wrong);
      assert.equal(await get('overall').textContent(),'Самостоятельно 0 из 225');
      assert.deepEqual(requests,[]);
      assert.deepEqual(errors,[]);
      await ctx.close();
    }
    const offline=await browser.newPage();
    await offline.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled');}}));
    await offline.goto(url);
    assert(await offline.locator('#storage').isVisible());
    await offline.locator('#answer').fill('6');
    await offline.locator('#answer').press('Enter');
    assert(await offline.locator('#next').isVisible());
    console.log('PASS');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
