'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'), site=process.env.ATLAS_BASE_URL;
if (!site) throw Error('Set ATLAS_BASE_URL to the local site root.');
const config={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'school-discovery/atlas/practice/links.js'),'utf8'),config);
const available=new Map(Object.values(config.window.MathExamHomePractice).flat().map(card=>[card.href,card.title]));
function number(value) {
  const [n,d=1]=String(value).replace(',','.').split('/').map(Number);
  return n/d;
}
async function checkModel(page,slug,q) {
  const box=page.locator('.instrument'), status=box.locator('[aria-live]');
  if(slug==='clock-hour-bridge') {
    const from=Number(q.check.subtrahend), to=Number(q.check.minuend);
    await box.getByRole('button',{name:'Вправо'}).click();
    const fraction=Number.parseFloat(await box.locator('.dot').evaluate(d=>d.style.left));
    assert.ok(Math.abs(fraction-100*((Math.floor(from/60)+1)*60-from)/(to-from))<.01);
    await box.getByRole('button',{name:'Вправо'}).click();
    assert.equal(await box.locator('.dot').evaluate(d=>d.style.left),'100%');
  } else if(slug==='against-the-current') {
    const base=number(q.check.left), correct=number(q.choices[q.correct]);
    let here=(await status.innerText()).match(/Точка (.*?) ·/)[1];
    assert.equal(number(here),base);
    const step=box.getByRole('button',{name:base>correct?'Влево':'Вправо'});
    for(let n=0;number(here)!==correct && n<35;n++) {
      await step.click();
      here=(await status.innerText()).match(/Точка (.*?) ·/)[1];
    }
    assert.equal(number(here),correct);
  } else if(slug==='grid-triangle-halves') {
    for(let i=0;i<Number(q.check.height);i++) await box.getByRole('button',{name:'Добавить ряд'}).click();
    assert.equal(await box.locator('.grid.halved .tile').count(),2*number(q.choices[q.correct]));
  } else if(slug==='crew-work-share') {
    const cells=await box.locator('.bar').first().locator('i').count();
    const left=cells*number(q.check.left),right=cells*number(q.check.right);
    assert.ok(Number.isInteger(left) && Number.isInteger(right));
    for(let i=0;i<left+right;i++) await box.getByRole('button',{name:'Добавить долю'}).click();
    assert.equal(await box.locator('.filled').count()/cells,number(q.choices[q.correct]));
  }
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    for(const width of [320,1280]) {
      const ctx=await browser.newContext({viewport:{width,height:800}});
      const page=await ctx.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      await ctx.route('**/*',r=>r.request().url().startsWith(site)?r.continue():r.abort());
      for(const [href,title] of available){
        const data=JSON.parse(fs.readFileSync(path.join(root,href,'lesson.json'),'utf8'));
        await page.goto(site+'school-discovery/atlas/practice/');
        await page.getByRole('link',{name:title,exact:true}).click();
        assert.equal(new URL(page.url()).pathname,href);
        if(data.slug==='missing-factor-rows'){
          await page.getByRole('heading',{name:'Сколько рядов получится?'}).waitFor();
          assert.equal(await page.locator('#shelfSvg .chip').count(),24);
          const put=page.locator('#addRowBtn');
          await put.focus(); await page.keyboard.press('Enter');
          assert.equal(await page.locator('#rowsContainer .chip').count(),6);
          assert.equal(await page.locator('#shelfSvg .chip').count(),18);
          await page.getByRole('link',{name:'Ещё три задачи о рядах'}).click();
        }
        assert.equal(await page.getByRole('link',{name:'К домашним занятиям'}).getAttribute('href'),'/school-discovery/atlas/practice/');
        const modelSweep=width===1280 && ['clock-hour-bridge','against-the-current','grid-triangle-halves','crew-work-share'].includes(data.slug);
        for(const [i,q] of data.cases.entries()){
          if(i) {
            assert.equal(await page.locator('#work .formula, #work svg, #work .bar, #work .grid').count(),0);
            assert.equal(await page.locator('#message').innerText(),'');
            assert.equal(await page.getByRole('button',{name:'Открыть модель'}).isVisible(),true);
          }
          if(modelSweep){
            if(i) await page.getByRole('button',{name:'Открыть модель'}).click();
            await checkModel(page,data.slug,q);
          }
          if(i===1){
            const fix=q.hints[0];
            await page.getByRole('button',{name:q.choices[fix.wrong],exact:true}).click();
            await page.getByRole('button',{name:'Первая подсказка'}).click();
            assert.equal(await page.locator('#message').innerText(),fix.notice);
            await page.getByRole('button',{name:'Вторая подсказка'}).click();
            assert.equal(await page.locator('#message').innerText(),fix.action);
          }
          if(data.slug==='crew-work-share' && width===320){
            const [n,d]=q.choices[q.correct].split('/').map(Number);
            await page.locator('input[name=fraction]').fill(2*n+'/'+(2*d));
            await page.getByRole('button',{name:'Проверить дробь'}).click();
          } else await page.getByRole('button',{name:q.choices[q.correct],exact:true}).click();
          await page.getByRole('button',{name:i===data.cases.length-1?'Посмотреть результат':'Следующая задача'}).click();
        }
        const history=await page.locator('#work li').allTextContents();
        assert.equal(history.length,data.cases.length);
        assert.ok(history[0].endsWith('с разбором') && history[1].endsWith('с помощью'));
        assert.ok(history.slice(2).every(item=>item.endsWith(modelSweep?'с помощью':'с первой попытки')));
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      }
      await page.goto(site+'school-discovery/atlas/practice/');
      await page.getByRole('link',{name:'Математическая мастерская',exact:true}).click();
      assert.ok(page.url().endsWith('/school-discovery/labs/skill-practice/'));
      await page.getByRole('combobox',{name:'Выбери тему'}).waitFor();
      assert.equal(await page.locator('#family option').count(),6);
      assert.deepEqual(errors,[]);
      await ctx.close();
    }
    console.log('SCHOOL_DAY_BANK_OK',available.size,'labs at both 320/1280; wrong branches, both hints, fresh transfers, results and return links');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
