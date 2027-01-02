'use strict';
// Run from the repository root with Playwright. Only local, public pages are loaded.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {openLocal}=require('./trainer-quality/screen.cjs');

async function journey(browser,width,height) {
  const {page,issues}=await openLocal(browser,process.cwd(),'');
  try {
    const q=s=>page.locator(s);
    page.setDefaultTimeout(5500);
    await page.setViewportSize({width,height});
    const fits=async()=>{
      await page.evaluate(()=>document.fonts.ready);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+page.url());
    };
    const visible='[role=tabpanel]:visible';
    const task=q(visible+' article');
    await task.locator('.at-main').waitFor();
    await fits();
    assert.equal(await q('.mx-doors a:visible').count(),3);
    assert.equal(await q('#atlas-entrance [role=tab]:visible').count(),3);
    const rect=await task.locator('.at-main').boundingBox();
    assert.ok(rect.y+rect.height<=height,'first answer '+width+'x'+height+' ends '+(rect.y+rect.height));
    for (const answer of ['7/12','5/12']) {
      await task.locator('input').fill(answer);
      await task.locator('input').press('Enter');
      await task.locator('.at-next').waitFor();
      if(answer==='7/12') await task.locator('.at-transfer').click();
    }
    await q('#atlas-entrance [role=tab][aria-selected=true]').press('ArrowRight');
    await task.locator('.mx-predict').waitFor();
    for(const delta of [3,-3]){
      const range=task.locator('input[type=range]');
      assert(await range.isDisabled());
      await task.getByRole('button',{name:delta>0?'Вниз':'−1',exact:true}).click();
      if(delta>0){
        assert.match(await task.locator('.at-note').innerText(),/Следи за точкой/);
        await q('#atlas-tab-5-6').click();
        await q('#atlas-tab-oge-graph').click();
        assert.equal(await task.getByRole('button',{name:'Вниз'}).getAttribute('aria-pressed'),'true');
        assert.equal(await range.inputValue(),'-2');
      }else{
        assert.match(await task.locator('h2').innerText(),/Каким станет b/);
        assert.doesNotMatch(await task.locator('.at-note').innerText(),/[−-]1/);
      }
      assert(await range.isEnabled());
      for(let i=0;i<Math.abs(delta);i++)await range.press(delta>0?'ArrowRight':'ArrowLeft');
      assert.match(await task.locator('.at-note').innerText(),delta>0?/пунктиром.*вверх на 3/:/верно.*вниз на 3/);
      await fits();
      if(delta>0)await task.locator('.at-toggle').click();
    }
    await task.locator('.at-toggle').click();
    await task.getByRole('button',{name:'Вверх'}).click();
    const slider=task.locator('input[type=range]');
    for(let i=0;i<3;i++)await slider.press('ArrowRight');
    await task.locator('.at-toggle').click();
    await task.getByRole('button',{name:'−3',exact:true}).click();
    for(let i=0;i<3;i++)await slider.press('ArrowLeft');
    assert.match(await task.locator('.at-note').innerText(),/Сдвиг отсчитываем от 2/);
    await q('#atlas-entrance [role=tab][aria-selected=true]').press('ArrowRight');
    await q('#atlas-part-10-11 .ap-picker').waitFor();
    await fits();
    await q('#home-title').click();
    await q('#mxq-riddle').waitFor();
    await q('.mx-lab-heading a').click();
    await q('.mx-doors a[href="/catalog/?view=exam"]').click();
    await q('#catalog-results li').first().waitFor();
    await q('[name=exam]').selectOption('OGE');
    await q('[name=task]').selectOption('11');
    assert.match(await q('#catalog-results li').first().innerText(),/ОГЭ № 11/);
    await fits();
    await page.reload();
    await q('#catalog-results li').first().waitFor();
    assert.equal(await q('[name=task]').inputValue(),'11');
    await page.goto('https://lesson.test/#oge-graph');
    await task.locator('.mx-predict').waitFor();
    await q('.mx-front-more a[href$="#primer-komplekta"]').click();
    await q('#primer-komplekta [data-kit-project]').waitFor();
    await fits();
    assert.equal(issues.size,0,[...issues].join(', '));
    console.log('PASS '+width+': answer, transfer, both slopes, profile, lab, filtered exam and teacher kit');
  } finally {await page.context().close();}
}

(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
  try {
    for(const [width,height] of [[320,640],[390,844],[1280,768]]) await journey(b,width,height);
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
