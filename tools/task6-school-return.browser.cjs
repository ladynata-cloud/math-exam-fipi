// node tools/task6-school-return.browser.cjs [path to merged tree]. All responses are local, each case starts fresh.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const origin='http://localhost', exercise=origin+'/trainers/oge-task6-fractions.html';
const link='a[href$="/oge-task6-fractions.html"]';
async function run(browser,width,entry,keyboard){
 const ctx=await browser.newContext({viewport:{width,height:800},serviceWorkers:'block'});
 try{
  await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    await r.fulfill({path:file});
  });
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(4500);page.on('pageerror',err=>errors.push(String(err)));
  const key=k=>page.keyboard.press(k),text=s=>page.locator(s).textContent();
  async function tabTo(s,reverse=false){
    await page.waitForSelector(s);
    for(let n=0;n<65;n++){
      if(await page.evaluate(sel=>document.activeElement.matches(sel),s))return;
      await key(reverse?'Shift+Tab':'Tab');
    }
    throw Error('Tab did not reach '+s+' on '+page.url());
  }
  async function activate(s,reverse=false){
    if(!keyboard)return page.click(s);
    await tabTo(s,reverse);await key('Enter');
  }
  async function input(s,value,send=false){
    if(keyboard){await tabTo(s);await key('Control+a');await page.keyboard.type(value)}
    else await page.fill(s,value);
    if(send)await key('Enter');
  }
  async function fits(){
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+page.url());
  }
  if(entry==='direct')await page.goto(exercise);
  if(entry==='search'){
    await page.goto(origin+'/');await input('#mx-school-query','ОГЭ 6 дроби',true);
    await activate('#mx-school-answer '+link);
  }
  if(entry==='card'){
    await page.goto(origin+'/#ekzameny');await activate('#ekzameny '+link);
  }
  await page.waitForURL(exercise);await page.waitForLoadState('load');await fits();
  const identity=await text('#taskInfo');assert.match(identity,/Задача 1 .*097E41/);
  await input('#ans','-31/');
  await activate('#hintToggle',true);await input('#stepAnswer','50',true);
  const completed=await text('#hintSteps'),prompt=await text('#stepPrompt');
  assert.match(completed,/знаменатель/);assert.match(prompt,/числитель первой/);
  await input('#stepAnswer','10/');await activate('#stepHelpToggle');await fits();
  const trip=async(kind,back)=>{
    await activate('#settings > summary');
    await activate('#settings aside a[href*="fraction-'+kind+'.html"]');
    await page.waitForURL(origin+'/trainers/oge-basics/fraction-'+kind+'.html?oge6Task=0');
    await page.waitForSelector('[data-oge6-return]');await fits();
    if(kind==='common-denominator'){
      await activate('#fg-help');assert.equal(await page.getAttribute('#fg-help','aria-expanded'),'true');
    }
    if(back)await page.goBack();else await activate('[data-oge6-return]',true);
    await page.waitForSelector('#stepLab:visible');await fits();
    assert.equal(await text('#taskInfo'),identity);assert.equal(await text('#stepPrompt'),prompt);
    assert.equal(await text('#hintSteps'),completed);assert.equal(await page.inputValue('#ans'),'-31/');
    assert.equal(await page.inputValue('#stepAnswer'),back?'10/1':'10/');
    assert.match(await text('#counter'),/самостоятельно 0 · с помощью 0/);
  };
  await trip('common-denominator',false);
  await input('#stepAnswer','10/1');await trip('meaning',true);
  await input('#stepAnswer','10',true);await input('#stepAnswer','-31',true);
  assert.match(await text('#stepPrompt'),/Все действия выполнены/);
  await input('#ans','-31/50',true);
  assert.match(await text('#mark'),/Решено с помощью/);
  assert.match(await text('#counter'),/самостоятельно 0 · с помощью 1/);
  await page.reload();assert.match(await text('#taskState'),/с помощью/);
  await input('#ans','-0,62',true);assert.match(await text('#counter'),/самостоятельно 0 · с помощью 1/);
  await key('Enter');assert.match(await text('#taskInfo'),/Задача 2 .*711640/);
  await input('#ans','1,8',true);assert.match(await text('#counter'),/самостоятельно 1 · с помощью 1/);
  assert.equal(ctx.pages().length,1);assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   for(const width of [320,360,1280])for(const entry of ['direct','search','card'])for(const keyboard of [true,false]){
     const label=[width,entry,keyboard?'keyboard':'pointer'].join(' ');
     try{await run(browser,width,entry,keyboard);console.log('PASS '+label)}
     catch(err){console.error('FAIL '+label,err);process.exitCode=1;if(process.env.FAIL_FAST)return}
   }
   if(!process.exitCode)console.log('OGE6_COMBO_OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
