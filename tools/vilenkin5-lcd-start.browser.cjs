// Run with node tools/vilenkin5-lcd-start.browser.cjs. No accounts or external services.
'use strict';
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://mathexam.space';
const route=origin+'/school/index.html?course=vilenkin5#lesson/v5f-fraction-lcd';
async function check(browser,width){
 const ctx=await browser.newContext({viewport:{width,height:820},serviceWorkers:'block'});
 try{
  ctx.setDefaultTimeout(9000);
  await ctx.route('**/*',r=>{
   const u=new URL(r.request().url()), file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
   if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
   return r.fulfill({path:file});
  });
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.goto(origin+'/');
  const field=p.locator('#mx-school-query');
  await field.fill('Виленкин 5 § 35');
  await field.press('Enter');
  const item=p.locator('#mx-school-answer a[href*="v5-unit/35"]');
  await item.waitFor({state:'visible'});
  assert.match(await item.innerText(),/Общий знаменатель/);
  await p.goto(await item.evaluate(a=>a.href));
  await p.waitForSelector('#main h1');
  const nav=p.locator('nav.oge-wayfinding');
  assert.equal(await nav.isVisible(),false);
  await p.goto(route);
  const box=p.locator('.v5-lcd-observation'),message=box.locator('[role=status]');
  await box.waitFor();
  assert.equal(await nav.isVisible(),false);
  assert.match(await box.innerText(),/10 на 2 без остатка/);
  assert.equal(await message.innerText(),'');
  await box.getByText('Нет',{exact:true}).click();
  assert.match(await message.innerText(),/Проверь/);
  await box.getByText('Да',{exact:true}).press('Enter');
  assert.match(await message.innerText(),/Верно/);
  assert.equal(await p.inputValue('#answer'),'');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.fill('#answer','2');
  await p.reload();await p.waitForSelector('#answer');
  assert.equal(await p.inputValue('#answer'),'2');
  await p.press('#answer','Enter');
  await p.waitForSelector('[data-cmd="next"]');
  assert.equal(await box.count(),0);
  await p.click('[data-cmd="next"]');
  assert.equal(await box.count(),0);
  await p.click('[data-cmd="mode"][data-value="check"]');
  assert.equal(await box.count(),0);
  await p.goto(origin+'/school/index.html#home');
  await nav.waitFor({state:'visible'});
  const exam=await ctx.newPage();
  await exam.goto(route,{referer:origin+'/oge/'});
  await exam.waitForSelector('#answer');
  assert.equal(await exam.locator('nav.oge-wayfinding').isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log('Vilenkin 5: search, comparison, draft, check, return from OGE',width);
 }finally{await ctx.close();}
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{for(const width of [360,1280])await check(browser,width);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
