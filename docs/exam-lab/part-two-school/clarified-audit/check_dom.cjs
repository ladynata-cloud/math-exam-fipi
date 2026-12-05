'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const {strip}=require('../new-material-audit/math-text.cjs');

(async()=>{
  const root=path.resolve(process.argv[2]);
  const corpus=JSON.parse(await fs.readFile(path.join(__dirname,'corpus.json'),'utf8'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:320,height:800}});
    await page.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.hostname!=='localhost')return route.abort();
      const f=path.resolve(root,'.'+decodeURIComponent(u.pathname),u.pathname.endsWith('/')?'index.html':'');
      if(!f.startsWith(root+path.sep))return route.abort();
      try{await route.fulfill({body:await fs.readFile(f),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'})[path.extname(f)]||'application/octet-stream'});}
      catch{await route.fulfill({status:404,body:''});}
    });
    const site='http://localhost/ege-profil/part-two/';
    for(const item of corpus.items){
      if(item.kind==='entry'){
        await page.goto(site+'#map');
        await page.locator('#start-number').selectOption('15');
        await page.locator('#start-skill').selectOption('p16-variable-base');
        await page.getByRole('button',{name:'Проверить себя одним вопросом'}).click();
        const host=page.locator('#start-result');
        assert.equal(strip(await host.locator('.condition').innerHTML()),item.public.condition);
        assert.equal(strip(await host.locator('form label span').innerHTML()),item.public.question);
        assert(!(await host.locator('[data-probe-help]').isVisible()));
      }else{
        await page.goto(site+'#transfer-check/'+item.id.replace('clarified-',''));
        assert.equal(await page.locator('main .panel').first().locator('p').first().textContent(),item.public.condition);
        assert.equal(await page.locator('#transfer-change-title').count(),0);
        await page.locator('#transfer-base').fill('Проверочная ученическая запись для открытия изменённого условия.');
        await page.locator('[data-transfer-action="change"]').click();
        assert.equal(await page.locator('#transfer-change-title + p').textContent(),item.public.change);
        assert.equal(await page.locator('#transfer-review-title').count(),0);
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),item.id);
    }
    console.log(corpus.items.length+' accepted visible controls match, width 320px, no reference shown');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
