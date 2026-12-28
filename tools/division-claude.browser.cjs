'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const KEY='mathExamDivisionClaude.v1';
const fixture={version:1,stats:{total:0,right:0,supported:0,reviewed:0,streak:0,best:0,history:[]},attempt:{problem:{dividend:'4032',divisor:4,quotient:'1008'},mode:'training',level:'zero',phase:'findFirst',subPhase:'pick',stepIdx:0,trySelLen:0,done:false,attempts:0,assisted:false,counted:false}};
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://fixture').pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  try{res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}
  catch(e){res.writeHead(404);res.end();}
});
async function notebookVisible(page,expected){
  const result=await page.evaluate(()=>{
    const wrap=document.querySelector('.ugolok-wrap'),r=wrap.getBoundingClientRect();
    const left=r.left+wrap.clientLeft,right=left+wrap.clientWidth;
    const quotient=[...document.querySelectorAll('#ugolok .qdig')];
    const cells=[...document.querySelectorAll('#ugolok .qdig,#ugolok .qnow,#ugolok .rem')];
    return {quotient:quotient.map(x=>x.textContent).join(''),fits:cells.every(x=>{const b=x.getBoundingClientRect();return b.left>=left-1 && b.right<=right+1;}),notes:[...document.querySelectorAll('#ugolok .division-note')].every(x=>x.scrollWidth<=x.clientWidth+1),font:parseFloat(getComputedStyle(document.querySelector('#ugolok')).fontSize)};
  });
  assert.equal(result.quotient,expected);
  assert(result.fits,'every quotient and remainder digit must be visible inside the notebook viewport');
  assert(result.notes,'remainder notes wrap without clipping');
  assert(result.font>=18,'written digits stay legible');
}
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [320,390,1280]){
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      const errors=[];const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(({KEY,fixture})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(fixture));},{KEY,fixture});
      await page.goto('http://127.0.0.1:'+server.address().port+'/trainers/long-division-claude.html');
      assert.equal(await page.title(),'Деление уголком — выбор цифры частного | MathExam');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no document overflow');
      await page.getByRole('button',{name:'Выбрать 4',exact:true}).press('Enter');
      await page.locator('#countBtns button').filter({hasText:/^4$/}).click();
      await page.reload();
      assert.equal(await page.evaluate(()=>phase+'/'+subPhase),'divide/pick');
      {
        const keys=await page.locator('#picker button').evaluateAll(buttons=>buttons.map(button=>{
          const {width,height,left,right}=button.getBoundingClientRect();
          return {digit:button.textContent,width,height,left,right};
        }));
        assert.equal(keys.length,10);
        for(const key of keys){
          assert(key.width>=44&&key.height>=44,`${width}px: digit ${key.digit} is only ${key.width} × ${key.height}`);
          assert(key.left>=0&&key.right<=width,`${width}px: digit ${key.digit} must fit on screen`);
        }
      }
      for(let index=0;index<4;index++){
        const digit='1008'[index];
        assert.equal(await page.locator('.zero-suggest').count(),0,'training hides the zero answer');
        await page.locator('#picker button').filter({hasText:new RegExp('^'+digit+'$')}).click();
        if(index===0){
          const aligned=await page.evaluate(()=>{
            const rows=document.querySelectorAll('#ugolok .urow');
            const dividend=rows[1].querySelector('.cell').getBoundingClientRect();
            const product=[...document.querySelector('#ugolok .cell.minus').parentElement.querySelectorAll('.cell')].find(x=>!x.classList.contains('minus')&&!x.classList.contains('gap')).getBoundingClientRect();
            return Math.abs(dividend.x-product.x)<1;
          });
          assert(aligned,'product and dividend use the same written column');
          await page.reload();assert.equal(await page.evaluate(()=>subPhase),'remcheck');
        }
        await page.locator('#remCheckBtns button').first().click();
        if(index<3)await page.locator('#bringBtn').click();
      }
      assert.equal(await page.locator('#total').innerText(),'1');
      assert.equal(await page.locator('#right').innerText(),'1');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'finished document fits');
      await notebookVisible(page,'1008');
      if(process.env.DIVISION_SCREENSHOTS){fs.mkdirSync(process.env.DIVISION_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.DIVISION_SCREENSHOTS,'claude-division-'+width+'.png'),fullPage:true});}
      if(width===320){
        for(const [dividend,divisor,quotient] of [['89991',9,'9999'],['899991',9,'99999']]){
          await page.evaluate(({KEY,fixture,dividend,divisor,quotient})=>{
            const saved=JSON.parse(JSON.stringify(fixture));
            Object.assign(saved.attempt,{problem:{dividend,divisor,quotient},phase:'done',stepIdx:quotient.length,done:true,counted:true});
            localStorage.setItem(KEY,JSON.stringify(saved));
          },{KEY,fixture,dividend,divisor,quotient});
          await page.reload();await notebookVisible(page,quotient);
          if(process.env.DIVISION_SCREENSHOTS)await page.screenshot({path:path.join(process.env.DIVISION_SCREENSHOTS,'claude-division-320-'+dividend+'.png'),fullPage:true});
        }
      }
      assert.deepEqual(errors,[]);
      await context.close();
    }
    // The training fixture omits the caption shown beside the keypad in learning mode.
    const learner=await browser.newPage({viewport:{width:601,height:900},reducedMotion:'reduce'});
    await learner.goto('http://127.0.0.1:'+server.address().port+'/trainers/long-division-claude.html');
    await learner.getByRole('button',{name:'Выбрать 18',exact:true}).press('Enter');
    await learner.locator('#countBtns button').filter({hasText:/^1$/}).press('Enter');
    assert(await learner.locator('#multiplesCaption').isVisible());
    for(const width of [601,640,900,901,940,1280]){
      await learner.setViewportSize({width,height:900});
      const smallest=await learner.locator('#picker button').evaluateAll(keys=>
        keys.length===10 ? Math.min(...keys.map(key=>key.getBoundingClientRect().width)) : 0);
      assert(smallest>=44, width+'px: narrow key '+smallest);
      assert(await learner.locator('.picker-area').evaluate(area=>
        area.scrollWidth<=area.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1
      ),`${width}px: the table and keypad fit side by side`);
    }
    await learner.close();
    console.log('DIVISION_CLAUDE_BROWSER_OK: 320/390/601/640/900/901/940/1280, touch targets, keyboard, zero, retained steps, column alignment, visible full quotient and remainder (4–6 digit dividends)');
  }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
