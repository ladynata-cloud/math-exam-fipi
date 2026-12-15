'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const site = path.join(__dirname, '..');
const base = 'https://mathexam.space';
const locations = [['oge',2], ['ege-baza',2], ['ege-profil',3]];
(async()=>{
  const b = await chromium.launch({executablePath:process.env.TEST_CHROMIUM_PATH,headless:true});
  try {
    for (const width of [320,390,1280]) {
      for (const [folder,size] of locations){
        const page=await b.newPage({viewport:{width,height:850}});
        page.setDefaultTimeout(4500);
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
        await page.route('**/*',async r=>{
          const url=new URL(r.request().url());
          if(url.origin!==base)return r.abort();
          const name=path.resolve(site,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
          if(name.startsWith(site+path.sep)&&fs.existsSync(name)&&fs.statSync(name).isFile())return r.fulfill({path:name});
          return r.fulfill({status:404,body:''});
        });
        await page.goto(base+'/'+folder+'/');
        const menu=page.locator('.mx-help-open'), dialog=page.locator('dialog.mx-lesson');
        await menu.click();
        assert.equal(await dialog.locator('.mx-topic').count(),size);
        for(let i=0;i<size;i++){
          await dialog.locator('.mx-topic').nth(i).click();
          await dialog.locator('.mxs-app').waitFor();
          assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),folder+' overflow '+width+' '+i);
          assert.equal(await dialog.locator('.mx-scene-footer a').count(),1);
          if(!i && folder==='oge'){
            await dialog.locator('[data-key=x]').fill('3');
            await dialog.locator('[data-key=y]').fill('2');
            await dialog.locator('[data-act=check]').click();
            await dialog.locator('[data-act=help]').click();
            await dialog.locator('[data-act=return]').click();
            assert.equal(await dialog.locator('[data-key=x]').inputValue(),'3');
            await page.keyboard.press('Escape'); await page.reload();
            await page.locator('.mx-help-resume').click();
            assert.equal(await dialog.locator('[data-key=y]').inputValue(),'2');
            await dialog.locator('[data-key=y]').fill('10');
            await dialog.locator('[data-act=check]').click();
            await dialog.locator('[data-act=next]').click();
            assert.equal(await page.evaluate(()=>MathExamScene.status('scale').stage),1);
          }
          await dialog.locator('.mx-lesson-back').click();
        }
        await dialog.locator('.mx-lesson-close').click();
        assert.equal(await dialog.isVisible(),false);
        assert.deepEqual(errors,[]);
        console.log('OK',width,folder);
        await page.close();
      }
    }
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
