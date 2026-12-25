'use strict';
const assert = require('node:assert/strict');
const {lessons} = require('./data.js');
const {judge} = require('./core.js');
// Each pair is tried in a clean browser context, including shared 7/8 lessons.
const routes = [
  ['g5', 'g5-parts', 1, 2, '4'], ['g6', 'g6-ratio', 2, 4, '288'],
  ['g7', 'g7-percent', 1, 2, '15'], ['g7u', 'g7-percent', 5, 6, '300'],
  ['g8', 'g8-percent', 1, 2, '300'], ['g8u', 'g8-percent', 3, 4, '15'],
  ['g10', 'g10-percent', 5, 6, '100']
];
// Worked steps and fresh answer, independently of the bank's grading keys.
const answers = {
  g5: [['7','21'],'18'], g6: [['18','126'],'750'],
  g7: [['0,15','48'],'90'], g7u: [['1500','1200'],'1980'],
  g8: [['1200','1320'],'2160'], g8u: [['30','300','10'],'12'],
  g10: [['1100','990','-1'],'-10']
};
async function tabTo(page, control, reverse=false) {
  await control.waitFor({state:'visible'});
  for (let n=0; n<70; n++) {
    if (await control.evaluate(el=>document.activeElement===el)) return;
    await page.keyboard.press(reverse?'Shift+Tab':'Tab');
  }
  assert.fail('Not keyboard reachable: '+control);
}
module.exports = async function quantityRoutes(browser, origin, shot) {
  for (const [route,lesson,n,m,wrong] of routes) {
    const [steps,result]=answers[route], {tasks}=lessons.find(l=>l.id===lesson);
    const src=tasks[n-1], dst=tasks[m-1], source=src.id, fresh=dst.id;
    assert.equal(steps.length,src.steps.length);
    steps.forEach((v,i)=>assert.ok(judge(src.steps[i].answer,v).correct,source));
    assert.ok(judge(dst.steps.at(-1).answer,result).correct,fresh);
    assert.ok(!judge(dst.steps.at(-1).answer,steps.at(-1)).correct,fresh+' needs different data');
    const context=await browser.newContext({viewport:{width:320,height:740},locale:'ru-RU',reducedMotion:'reduce'});
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(8000);
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.vpr2027.offline.v1')));
    const input=page.locator('.step.current [data-answer=task]');
    const go=async (selector,reverse=false)=>{ await tabTo(page,page.locator(selector),reverse); await page.keyboard.press('Enter'); };
    const type=async (value,reverse=false)=>{
      await tabTo(page,input,reverse);
      await page.keyboard.press('Control+a');
      await page.keyboard.type(value);
      assert.equal(await input.inputValue(),value);
    };
    const layout=async label=>assert.ok(await page.evaluate(()=>innerWidth===320 &&
      document.documentElement.scrollWidth<=document.documentElement.clientWidth),route+' overflow '+label);
    const view=async (id,mode)=>{
      await page.locator('.task-tab.active[data-task="'+id+'"]').waitFor({state:'visible'});
      await page.locator('.segmented .selected[data-mode="'+mode+'"]').waitFor({state:'visible'});
      const hash=new URLSearchParams(new URL(page.url()).hash.slice(1));
      assert.deepEqual(['route','lesson','task','mode'].map(k=>hash.get(k)),[route,lesson,id,mode]);
      await layout(id);
    };
    try {
      await page.goto(origin+'/trainers/vpr-math/index.html?'+new URLSearchParams({route,lesson,task:source,mode:'learn'}));
      await view(source,'learn');
      const original=await page.locator('.task-prompt').innerText();
      const hint='.step.current [data-action=hint]';
      for (let i=0;i<2;i++) {
        await type(wrong);
        await page.keyboard.press('Enter');
        assert.equal(await page.locator(hint).count(),i);
        assert.equal(await page.locator('.hint-text,.step.done').count(),0);
      }
      await go(hint);
      assert.ok((await page.locator('.step.current .hint-text').innerText()).trim());
      await layout('hint');
      for (const [i,v] of steps.entries()) {
        await type(v,i===0);
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('.step.done').count(),i+1,source);
      }
      assert.equal((await saved()).achievements['learn:'+source].assisted,true);
      assert.equal((await saved()).learning.verified[source],undefined);
      await go('.complete [data-purpose=fresh][data-task="'+fresh+'"]');
      await view(fresh,'solo');
      assert.notEqual(await page.locator('.task-prompt').innerText(),original);
      assert.equal(await page.locator('.hint-area,.hint-text,.quantity-guide,.step.done,.theory').count(),0);
      assert.equal(await input.inputValue(),'');
      await type(result);
      await page.reload();
      await view(fresh,'solo');
      assert.equal(await input.inputValue(),result);
      assert.equal((await saved()).learning.verified[fresh],undefined);
      await tabTo(page,input);
      await page.keyboard.press('Enter');
      assert.match(await page.locator('.complete h3').innerText(),/решена самостоятельно/);
      const verified=(await saved()).learning.verified[fresh];
      assert.ok(verified);
      await go('[data-purpose=return][data-task="'+source+'"]');
      await view(source,'learn');
      assert.match(await page.locator('.complete').innerText(),/разобраны с помощью/);
      await go('.segmented [data-mode=solo]',true);
      await view(source,'solo');
      await type(steps.at(-1));
      await page.keyboard.press('Enter');
      assert.match(await page.locator('.complete').innerText(),/Это повтор/);
      const final=(await saved()).learning.verified;
      assert.equal(final[source],undefined);
      assert.equal(final[fresh],verified);
      assert.deepEqual(errors,[]);
    } catch (e) { await shot(page,'failure-quantities-'+route); throw e; }
    finally { await context.close(); }
  }
  console.log('VPR_QUANTITY_ROUTES_OK',routes.length);
};
