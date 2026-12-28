// The generated standalone page must return to the real public plan, if known.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root=path.resolve(__dirname,'..'), origin='https://mathexam.space';
const plan=origin+'/#learning-journey', skills=origin+'/oge/skills/?topic=';
async function run(browser,width) {
  const c=await browser.newContext({viewport:{width,height:790},serviceWorkers:'block',reducedMotion:'reduce'});
  try {
    await c.route('**/*',route=>{
      const u=new URL(route.request().url());
      const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
      if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
      return route.fulfill({path:file});
    });
    const p=await c.newPage(), errors=[];
    p.setDefaultTimeout(4000);
    p.on('pageerror',e=>errors.push(e.message));
    const entry=p.locator('#sj-resources a').first(), goal=p.locator('#sj-goal'), topic=p.locator('#sj-topic');
    const link=p.locator('[data-plan-return]');
    const absent=async()=>assert.equal(await link.count(),0,'Unexpected return on '+p.url());
    await p.goto(skills+'n6');await absent();
    await p.goto(plan);
    await goal.selectOption('oge');
    for(const [id,no] of [['fractions','n6'],['linear','n9']]){
      await topic.selectOption(id);
      await entry.click();
      await p.waitForURL(skills+no);
      if (no==='n9') await p.reload();
      assert.equal(await link.count(),1);
      assert.equal(await link.getAttribute('href'),'/#learning-journey');
      assert.equal(await link.innerText(),'← К плану занятий');
      assert.equal(await p.locator('[data-skill-navigation] a[data-skill-link]').count(),3);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await link.press('Enter');
      await p.waitForURL(plan);
      await topic.waitFor();
      assert.equal(await goal.inputValue(),'oge');
      assert.equal(await topic.inputValue(),id);
    }
    // A cleaned URL after a non-plan launch is not permission to show a link.
    for(const [from,to] of [[plan,'n9&edition=79'],[plan,'n6&board=1'],[plan,'n9&extra=1'],
      [plan,'n6#other'],[plan,'n7'],[origin+'/#vybor','n6']]){
      await p.goto(from);
      await p.evaluate(url=>location.assign(url),skills+to);
      await p.locator('[data-skill-navigation]').waitFor();
      await absent();
      await p.reload();await absent();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS plan return, OGE 6 and 9',width);
  } finally {await c.close();}
}
(async()=>{
  const b=await chromium.launch({headless:true});
  try {for(const width of [320,1280])await run(b,width);}
  finally {await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
