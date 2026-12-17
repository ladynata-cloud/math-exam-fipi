const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const item = name=>path.resolve(__dirname,'../..',name);
const get = (dir,url)=>item(dir+new URL(url).pathname);
const stub = 'http://localhost/books/ege/base.html';
const checks = [[17,'angles17',['240','270','210'],['120','540','330']],[18,'match18',['2413','3142','4231'],['1234','1234','1234']]];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined, args:['--no-sandbox']});
 try{
 for (const [width,blocked] of [[320,true],[390,false],[1024,false]]){
  const context=await browser.newContext({viewport:{width,height:800}});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(2500);
  if(blocked)await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get:()=>{throw new Error('test')}}));
  await page.route('**/*',route=>{
   const url=route.request().url();
   if(!url.startsWith('http://localhost/books/ege/')) return route.abort();
   const file=[process.argv[2]||'.'].map(dir=>get(dir,url)).find(name=>fs.existsSync(name));
   return file?route.fulfill({path:file}):route.abort();
  });
  const dir=path.dirname(__filename);
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout '+width);
  for(const [n,target,answers,miss] of checks){
   for(const bank of ['a','b']){
    await page.goto(stub+'#practice-'+bank+'-'+n);
    const field=page.locator('#work-value');
    await field.fill('12');
    const before=blocked?'':await page.evaluate(()=>JSON.stringify(localStorage));
    await page.locator('#work .lab-link').click();
    const area=page.locator('#'+target);
    await area.waitFor({state:'visible'});
    await page.locator('#work').waitFor({state:'hidden'});
    assert.ok(page.url().endsWith('#'+target));
    await fit();
    if(bank==='a'){
     for(const [j,want] of answers.entries()){
      await area.getByRole('button',{name:'Задача '+(j+1)}).click();
      const f=area.locator('input[inputmode=numeric]:visible');
      const note=area.locator('[role=status]:visible').first();
      const submit=area.getByRole('button',{name:'Проверить ответ'});
      const reveal=area.getByRole('button',{name:'Открыть разбор'});
      const solution=area.locator('.comparison:visible');
      assert.equal(await solution.count(),0);
      assert.equal(await reveal.count(),0);
      for(const invalid of ['',n===17?'240abc':'1122',n===17?'2.4e2':'43210']){
       await f.fill(invalid); await submit.click();
       assert.equal(await reveal.count(),0);
       assert.equal(await solution.count(),0);
      }
      await f.fill(miss[j]); await f.press('Enter');
      await reveal.waitFor({state:'visible'});
      assert.doesNotMatch(await note.textContent(),/^Верно/);
      if(n===17){
       await area.locator('summary:visible').click();
       const slider=area.locator('input[type=range]:visible');
       await slider.press('Home');
       if(j>0)assert.match(await area.locator('.circle-note:visible').textContent(),/вне промежутка/);
       await slider.press('ArrowRight');
       assert.match(await area.locator('.circle-note:visible').textContent(),/15°/);
       await fit();
       await area.locator('summary:visible').click();
      }
      await reveal.click();
      assert.equal(await solution.count(),1);
      await f.fill(want); await f.press('Enter');
      if(n===17){
       assert.match(await note.textContent(),/^Число верно/);
       const choose=v=>area.getByRole('button',{name:v+'°',exact:true}).click();
       const [x,y,bad]=[[120,240,60],[90,180,0],[210,330,150]][j];
       await choose(x); await submit.click();
       assert.match(await note.textContent(),/не хватает/);
       await choose(y); await choose(bad);await submit.click();
       assert.match(await note.textContent(),/Проверьте угол/);
       await choose(bad); await submit.click();
      }
      assert.match(await note.textContent(),/^Верно/);
      assert.equal(await solution.count(),1);
      await fit();
     }
    }
    await area.locator('a[href="#try'+n+'"]').click();
    await field.waitFor({state:'visible'});
    assert.equal(await field.inputValue(),'12');
    assert.match(await page.locator('#work .kicker').textContent(),new RegExp('№'+n+' · '+(bank==='a'?'А':'Б')));
    assert.equal(await area.isVisible(),false);
    if(!blocked)assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before);
    await page.locator('#work .lab-link').click();
    await area.locator('a[href="#n'+n+'"]').click();
    await page.locator('#n'+n+' [data-try]').click();
    assert.equal(await field.inputValue(),'12');
   }
   await page.goto(stub+'#'+target);
   await page.reload();
   await page.locator('#'+target+' input[inputmode=numeric]:visible').waitFor();
   await fit();
   await page.locator('#'+target+' a[href="#n'+n+'"]').click();
  }
  assert.deepEqual(errors,[]);
  console.log('passed',width,blocked?'storage disabled':'storage enabled');
  await context.close();
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
