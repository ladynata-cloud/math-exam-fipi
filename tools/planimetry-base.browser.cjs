'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');

module.exports=async (browser,origin,out)=>{
  const ratio='practice-right-ratio';
  for(const width of [320,1280]){
    const page=await browser.newPage({viewport:{width,height:880},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(9000);
    const submit=async (name,value)=>{
      const field=page.locator('#'+name);
      await field.fill(String(value));
      await field.press('Enter');
    };
    const checkDrawing=async locator=>{
      await locator.waitFor({state:'visible'});
      assert.equal(await locator.count(),1);
      assert(await locator.evaluate(svg=>{
        const box=svg.getBoundingClientRect();
        const labels=[...svg.querySelectorAll('text')].map(l=>l.getBoundingClientRect());
        return document.documentElement.scrollWidth<=innerWidth+1&&box.width>120&&
          labels.every((r,i)=>r.left>=box.left-1&&r.top>=box.top-1&&r.bottom<=box.bottom+1&&r.right<=box.right+1&&
            labels.slice(0,i).every(q=>q.right<=r.left||r.right<=q.left||q.bottom<=r.top||r.bottom<=q.top));
      }),'labels, diagram and controls fit at '+width);
    };
    try{
      const ids=['grid','practical','quadrilateral',ratio];
      if(width===320)ids.reverse();
      for(const id of ids){
        await page.goto(origin+'/ege-baza/path/index.html#lesson='+id);
        const opening=page.locator('.task-first-problem>.task-support svg[data-plan="'+id+'"]');
        await checkDrawing(opening);
        assert.equal(await opening.locator('[data-highlight]').count(),0);
        const t=await page.evaluate(id=>PathData.task(id,PathCourse.state().lessons[id].seed),id);
        const {a,b,c,ask}=t.params||t.model;
        const wrong={
          grid:[a*b,/всего прямоугольника/,t.answer,/площадь треугольника/,/квадрата/,/прямоугольника/],
          practical:[a*b,/см²/,1000,/сантиметрах/,/Только одну/,/Обе длины/],
          quadrilateral:[(a+b)/2,/средней линии/,a+b,/сумма оснований/,/Высоту/,/Среднюю линию/],
          [ratio]:[`${ask?a:b}/${c}`,ask?/синуса/:/косинуса/,a,/катет/,ask?/^AC$/:/^BC$/,ask?/^BC$/:/^AC$/]
        }[id];
        await submit('answer',wrong[0]);
        assert.doesNotMatch(await page.locator('#feedback').innerText(),wrong[1],id);
        assert.match(await page.locator('#feedback').innerText(),/Можно исправить ответ самостоятельно/,id);
        assert.equal(await page.evaluate(id=>PathCourse.state().lessons[id].help,id),false,id);
        await page.locator('#baseRequest').click();
        assert.equal(await page.evaluate(id=>PathCourse.state().lessons[id].help,id),true,id);
        assert.match(await page.locator('#feedback').innerText(),wrong[1],id);
        await page.locator('#answer').fill('7/');
        if(!await page.locator('#taskHelp').evaluate(el=>el.open))await page.locator('#taskHelp>summary').click();
        await page.locator('#taskModel>summary').click();
        await page.locator('#model #build').press('Enter');
        const choices=page.locator('#model #choices');
        await choices.getByRole('button',{name:wrong[4]}).click();
        const retry=await page.locator('#modelread').innerText();
        assert(retry.length>15);
        await choices.getByRole('button',{name:wrong[5]}).click();
        assert.notEqual(await page.locator('#modelread').innerText(),retry);
        await checkDrawing(page.locator('#model svg[data-plan="'+id+'"]'));
        assert.equal(await page.evaluate(id=>PathCourse.state().lessons[id].step,id),0);
        await page.locator('#taskModel>summary').click();
        if(!await page.locator('#taskSteps').evaluate(el=>el.open))await page.locator('#taskSteps>summary').click();
        await submit('stepAnswer',wrong[2]);
        assert.match(await page.locator('#stepFeedback').innerText(),wrong[3]);
        for(const [step,item] of t.steps.entries()){
          const drawing=page.locator(`#taskStepsBody svg[data-plan="${id}"][data-step="${step}"]`);
          await checkDrawing(drawing);
          if(id===ratio){
            assert.equal(await drawing.locator(`[data-highlight="${ask?'BC':'AC'}"]`).count(),step===2?1:0);
            if(step===1){
              await submit('stepAnswer',ask?a:b);
              assert.match(await page.locator('#stepFeedback').innerText(),wrong[1]);
            }
          }
          await page.locator('#stepWhy>summary').first().click();
          assert((await page.locator('#stepWhy>p').innerText()).trim().length>10);
          if(step===0&&typeof out==='string'&&out){
            await drawing.screenshot({path:path.join(out,`plane-base-${id}-${width}.png`)});
          }
          await submit('stepAnswer',item.a);
        }
        await page.locator('#returnToAnswer').click();
        assert.equal(await page.locator('#answer').inputValue(),'7/');
        await checkDrawing(opening);
        await submit('answer',t.answer);
        const metrics=await page.evaluate(id=>{
          const l=PathCourse.state().lessons[id];
          return [l.guided,l.independent,l.done];
        },id);
        assert.deepEqual(metrics,[1,0,true]);
        if(id!==ratio)continue;
        await page.locator('#new').click();
        const next=await page.evaluate(id=>{
          const row=PathCourse.state().lessons[id];
          if(row.ratioVersion!==2||row.help)throw Error('Expected fresh personal variant');
          return PathData.rightRatioPractice(row.seed);
        },id);
        assert.notEqual(next.answer,t.answer);
        await page.locator('#answer').fill('14/');
        await page.reload();
        assert.equal(await page.locator('#answer').inputValue(),'14/');
        await checkDrawing(opening);
        const p=next.params;
        assert((await opening.getAttribute('aria-label')).includes('AC = '+p.a+', BC = '+p.b));
        assert.equal(await opening.locator('[data-highlight]').count(),0);
        await submit('answer',`${p.ask?p.b:p.a}/${p.c}`);
        assert.equal(await page.evaluate(id=>PathCourse.state().lessons[id].independent,id),1);
      }
      assert.deepEqual(errors,[]);
    }finally{await page.close();}
  }
  console.log('PLANIMETRY_BASE_BROWSER_OK 320/1280, errors, model, help, drafts and transfer');
};
