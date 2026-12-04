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
async function checkParallelogramProof(page){
  const answer=name=>page.getByRole('button',{name,exact:true}).click();
  const points=()=>page.locator('#figure polygon').evaluate(p=>Array.from(p.points,({x,y})=>[x,y]));
  const subtract=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  const cross=(u,v)=>u[0]*v[1]-u[1]*v[0];
  const length=v=>Math.hypot(...v);
  const sides=p=>p.map((a,i)=>subtract(p[(i+1)%4],a));
  const parallel=(u,v)=>Math.abs(cross(u,v))<.01;
  const equal=(u,v)=>Math.abs(length(u)-length(v))<.01;
  const checkConvex=edges=>{
    const turns=edges.map((a,i)=>Math.sign(cross(a,edges[(i+1)%4])));
    assert.notEqual(turns[0],0);assert.ok(turns.every(t=>t===turns[0]));
  };
  const pair='Две противоположные стороны и параллельны, и равны.';
  let side=sides(await points());checkConvex(side);assert.ok(parallel(side[0],side[2])&&equal(side[0],side[2]));
  await answer('Подсказка');await answer('Недостаточно');assert.equal(await page.locator('#next').isVisible(),false);
  await answer('Достаточно');await answer(pair);await answer('Следующий чертёж');
  await answer('Недостаточно');
  const slider=page.getByRole('slider');await slider.focus();
  for(let tilt=0;tilt<=24;tilt+=6){
    if(tilt)await slider.press('ArrowRight');
    side=sides(await points());checkConvex(side);
    assert.ok(equal(side[0],side[2]));assert.equal(parallel(side[0],side[2]),tilt===0);
  }
  await page.reload();assert.equal(await slider.inputValue(),'24');
  await answer('Одного равенства противоположных сторон недостаточно.');
  assert.equal(await slider.isDisabled(),true);await answer('Следующий чертёж');
  const [a,b,c,d]=await points();
  assert.deepEqual(a.map((v,i)=>v+c[i]),b.map((v,i)=>v+d[i]));
  await answer('Достаточно');await answer('Обе диагонали точкой пересечения делятся пополам.');await answer('Следующий чертёж');
  side=sides(await points());checkConvex(side);assert.ok(parallel(side[1],side[3])&&equal(side[1],side[3]));
  assert.equal(await page.locator('#hint').isVisible(),false);
  await answer('Достаточно');await page.getByRole('textbox').fill('AD и BC равны и параллельны.');
  await answer(pair);await answer('Завершить');await page.reload();
  assert.match(await page.locator('#prompt').innerText(),/3 из 4/);
  assert.match(await page.locator('#actions').innerText(),/AD и BC равны/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(await page.getByRole('link',{name:/п. 49/}).getAttribute('href'),'../../../geometry-course/textbook/#atanasyan-7-9-theory-49-part-1');
  await answer('Решить ещё раз');assert.match(await page.locator('#case').innerText(),/1 из 4/);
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
        await page.goto(site+'school-discovery/atlas/practice/');
        await page.getByRole('link',{name:title,exact:true}).click();
        assert.equal(new URL(page.url()).pathname,href);
        if(href==='/school-discovery/labs/parallelogram-signs/'){
          await checkParallelogramProof(page);
          continue;
        }
        const data=JSON.parse(fs.readFileSync(path.join(root,href,'lesson.json'),'utf8'));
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
          if(data.slug==='equally-likely-pairs' && i===0){
            // In the guided example the existing lesson requires the marked outcomes first.
            const {left,right,op,sum}=q.visual_data;
            const cells=page.locator('.instrument .grid button');
            for(const [r,a] of left.entries())for(const [k,b] of right.entries()){
              if(op==='='?a+b===sum:a+b>sum)await cells.nth(r*right.length+k).click();
            }
            await page.getByRole('button',{name:'Проверить пары'}).click();
            assert.match(await page.locator('#message').innerText(),/ни одна не пропущена/);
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
