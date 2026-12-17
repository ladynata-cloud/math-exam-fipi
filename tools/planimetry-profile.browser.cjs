'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async (browser,origin,out)=>{
  fs.mkdirSync(out,{recursive:true});
  const files=[],errors=[];
  const first=origin+'/ege-profil/start/index.html#practice/';
  const second=origin+'/ege-profil/part-two/index.html#task/';
  // A new learner sees the fourth condition first in independent practice.
  // These values are worked from the problem givens, not read from the key.
  const short=[
    ['angles','angles-ratio','20','80',/одна доля/],
    ['right','right-cosine','9,6','15',/знаменатель/],
    ['similarity','similarity-area','30','75',/основание.*высота/],
    ['area','area-common-height','16','40',/площадь ABD/],
    ['quadrilaterals','quad-midline','26','18',/сумма оснований/],
    ['circle','circle-tangent','576','24',/квадрат длины/]
  ];
  const written=[
    ['similarity','Треугольник ABC, D на AB',['ABC'],[['ABC','ADE']]],
    ['tangents','Окружность с двумя касательными',[],[['THP'],['THP','OTP']]],
    ['cyclic','Равнобедренная трапеция ABCD',['DHA'],[null,['DHA','CKA']]],
    ['bisector','Биссектриса AD',[],[null,null,null,null]],
    ['cevians','AD и BE пересекаются',[],[[]]],
    ['altitude','Прямоугольный треугольник ABC',['BAC','AHC'],[null]]
  ];
  for(const width of [360,1280]){
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
    try{
      const page=await context.newPage();
      page.setDefaultTimeout(12000);
      page.on('pageerror',error=>errors.push(error.message));
      const find=s=>page.locator(s);
      async function shot(label,locator){
        const name='profile-'+label+'-'+width+'.png';
        await locator.screenshot({path:path.join(out,name),animations:'disabled'});
        files.push(name);
      }
      async function fit(locator,label){
        const box=await locator.boundingBox();
        assert.ok(box&&box.width>100&&box.x>=-1&&box.x+box.width<=width+1,label+' diagram at '+width);
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(overflow<=1,label+' overflows by '+overflow+' at '+width);
      }
      async function answer(value,ok){
        await find('#answer').fill(value);
        await find('#submit-answer').click();
        const result=find(ok?'#feedback.good':'#feedback.bad');
        await result.waitFor();
        return result.innerText();
      }
      for(const [lesson,task,wrong,right,pattern] of short){
        await page.goto(first+'geo-'+lesson+'/independent');
        const svg=find('#task-model [data-task-id="geo-'+task+'"] svg').first();
        await svg.waitFor();
        await fit(svg,task);
        assert.equal(await find('#hint-box').isVisible(),false);
        const feedback=await answer(wrong,false);
        assert.match(feedback,pattern,task);
        assert.ok(!feedback.includes(right),task+' disclosed the answer');
        assert.equal(await find('#hint-box').isVisible(),false);
        if(lesson==='similarity'){
          await shot('1-area-feedback',find('.current-question'));
          await find('#hint').click();
          const hint=find('#hint-box .short-hint');
          const cue=await hint.innerText();
          assert.match(cue,/коэффициент увеличения длин/i);
          assert.doesNotMatch(cue,/\b75\b|6[,.]25/);
          assert.match(await find('#hint-credit').innerText(),/с помощью/);
          await shot('1-area-drawing',find('.condition-panel'));
          await find('#back-to-answer').click();
          assert.equal(await find('#answer').inputValue(),wrong);
        }
        await answer(right,true);
      }
      await page.goto(first+'geo-similarity/guided');
      await find('#task-model [data-task-id="geo-similarity-side"] svg').first().waitFor();
      assert.match(await answer('2/5',false),/меньшей длины к большей/);
      await answer('5/2',true);
      await find('#next').click();
      await find('#current-step').filter({hasText:'Шаг 2'}).waitFor();
      assert.match(await answer('17',false),/множитель/);
      await answer('20',true);

      const angles=svg=>svg.locator('[data-right-angle]').evaluateAll(items=>items.map(n=>n.getAttribute('data-right-angle')));
      const record=id=>page.evaluate(key=>window.ProfilePartTwoApp.store.read(key),id);
      for(const [kind,accessible,initial,stages] of written){
        // These stable internal keys predate the visible 2027 numbering.
        const id='p2-18-'+kind+'-4';
        await page.goto(second+id+'/independent');
        const figure=find('.condition .diagram svg[aria-label^="'+accessible+'"]');
        await figure.waitFor();
        await fit(figure,id);
        assert.deepEqual(await angles(figure),initial,id);
        assert.equal(await find('.solution-list').count(),0);
        assert.equal(await find('#field-help').count(),0);
        assert.equal((await record(id)).helped,false);
        assert.equal(await find('.proof-criteria input:disabled').count(),3);
        if(kind==='similarity'||kind==='altitude'||kind==='tangents')await shot('17-'+kind+'-given',find('.condition'));
        if(kind==='similarity'){
          await find('#request-help').click();
          await find('#field-help-0').waitFor();
          assert.match(await find('#field-help-0 p').innerText(),/DE через BC/);
          assert.equal(await find('#field-help-1').isVisible(),false);
          await find('#field-help [data-cue="1"]').click();
          assert.match(await find('#field-help-1 p').innerText(),/квадрат коэффициента/);
          assert.doesNotMatch(await find('#field-help-1 p').innerText(),/8\/3/);
          assert.equal(await find('#field-help-0').isVisible(),false);
          assert.deepEqual(await angles(figure),initial);
          assert.equal((await record(id)).helped,true);
        }
        if(kind==='bisector')assert.equal(await figure.locator('[data-equal-angle]').count(),2);
        if(kind==='cevians')assert.equal(await figure.locator('[data-equal-part]').count(),2);
        if(kind==='altitude'){
          // BH=8, HC=18 gives AH=12 and BC=26.
          await find('#final-0').fill('4*sqrt(13)');
          await find('#final-1').fill('156');
          await find('#final-form button[type="submit"]').click();
          await find('#completion').waitFor();
          assert.ok((await record(id)).independent);
          assert.match(await find('.proof-status').innerText(),/Обоснование требует проверки/);
          const draft='Углы ABH и CAH дополняют один и тот же угол BAH до прямого.';
          await find('#proof-draft').fill(draft);
          await page.waitForFunction(key=>window.ProfilePartTwoApp.store.read(key).drafts.proof.length>0&&document.querySelectorAll('.proof-criteria input:enabled').length===3,id);
          assert.equal(await find('.proof-criteria input:disabled').count(),0);
          await page.reload();
          await figure.waitFor();
          assert.equal(await find('#proof-draft').inputValue(),draft);
        }
        for(const [j,expected] of stages.entries()){
          await find(j?'#solution-next':'#show-solution').click();
          const step=find('.solution-list > li').nth(j);
          await step.waitFor();
          assert.equal(await find('.solution-list > li').count(),j+1,id+' disclosure');
          assert.deepEqual(await angles(figure),initial,id+' original drawing changed');
          if(expected===null){
            assert.equal(await step.locator('svg').count(),0,id);
          }else{
            const added=step.locator('figure.solution-figure svg');
            assert.deepEqual(await angles(added),expected,id+' proof step '+(j+1));
            await fit(added,id+' proof step '+(j+1));
            await shot('17-'+kind+'-step-'+(j+1),step);
          }
          if(kind==='altitude')assert.match(await step.innerText(),/∠ABH\s*=\s*∠CAH/);
          if(kind==='bisector'&&j===3)assert.match(await step.innerText(),/Длина положительна/);
        }
        if(kind!=='altitude')assert.ok((await record(id)).helped,id+' opened solution');
      }
    }finally{await context.close();}
  }
  assert.deepEqual(errors,[]);
  return {widths:[360,1280],screenshots:files};
};
