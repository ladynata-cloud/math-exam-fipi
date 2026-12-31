'use strict';
// A geometry step must show only the justified construction, even in the enlarged view.
const assert = require('node:assert/strict');
const {getLesson} = require('../../assets/profile-workshops/catalog.js');
const {engine,openBrowser,newPage} = require('./local-browser.cjs');
const sizes = (process.env.WORKSHOP_WIDTHS || '320,360,768,1280').split(',').map(Number);

async function exercise(browser,width) {
  const {q,enter,fits,page,finish,capture} = await newPage(browser,width,{height:740,noStorage:true});
  const dialog = q('.pw-reference-box');
  const open = q('.pw-reference');
  const zoom = dialog.locator('button').last();
  const frame = dialog.locator('.pw-enlarge');

  async function checkReference(closeKey,shot) {
    const problem = await q('.pw-source > p').allTextContents();
    const drawing = await q('.pw-pad svg').evaluateAll(items => items.map(svg => svg.getAttribute('aria-label')));
    const progress = await q('.pw-steps button.pw-done').count();
    const status = await q('.pw-assisted').allTextContents();
    await open.press('Enter');
    await dialog.waitFor();
    assert.deepEqual(await dialog.locator('p').allTextContents(),problem);
    assert.deepEqual(await frame.locator('svg').evaluateAll(items => items.map(svg => svg.getAttribute('aria-label'))),drawing);
    assert.equal(await q('.pw-reference-box button:focus').count(),1);
    assert.ok(await dialog.evaluate(e => {
      const r = e.getBoundingClientRect();
      return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && e.scrollWidth<=e.clientWidth+1;
    }));
    assert.ok(await q('.pw-body').evaluate(body => {
      const ids = [...body.querySelectorAll('[id]')].map(e => e.id);
      return ids.length === new Set(ids).size && [...body.querySelectorAll('svg [clip-path]')]
        .every(node => node.ownerSVGElement.querySelector(node.getAttribute('clip-path').slice(4,-1)));
    }));
    if (shot) await capture('reference-'+shot,dialog);
    if (drawing.length) {
      assert.ok(await frame.evaluate(el => el.scrollWidth<=el.clientWidth+1));
      await zoom.press('Space');
      assert.ok(await frame.evaluate(el => el.scrollWidth>el.clientWidth*1.5 && el.scrollLeft>0));
      await frame.focus();
      await frame.press('ArrowRight');
      await zoom.click();
      assert.ok(await frame.evaluate(el => el.scrollWidth<=el.clientWidth+1));
    }
    if (closeKey) await page.keyboard.press('Escape');
    else await dialog.getByRole('button',{name:'Закрыть'}).click();
    await dialog.waitFor({state:'detached'});
    assert.equal(await open.evaluate(e => e === document.activeElement),true);
    assert.equal(await q('.pw-steps button.pw-done').count(),progress);
    assert.deepEqual(await q('.pw-assisted').allTextContents(),status);
    await fits();
  }

  for(const [n,method] of [[17,''],[14,'dihedral'],[18,'domain'],[19,'digits']]) {
    await enter('ege='+n+'&proof=steps&method='+method,'.pw-steps');
    const {lesson} = await getLesson(n,method);
    await checkReference(true);
    const mark = q('.pw-source [data-right-angle=BHM]');
    if (n===17) {
      assert.equal(await mark.count(),0);
      for (let index = 0; index < 5; index++) {
        await q('.pw-steps button').nth(index).press('Enter');
        await q('.pw-choices button').nth(lesson.guided.steps[index].correct).press('Enter');
      }
      assert.equal(await mark.count(),1);
      await checkReference(false,'altitude');
      await q('.pw-steps button').first().press('Enter');
      await q('.pw-choices button').nth((lesson.guided.steps[0].correct+1)%3).press('Enter');
      assert.equal(await mark.count(),0);
    }
    await q('.pw-model summary').click();
    await checkReference(false);
    await q('.pw-stages a').nth(2).press('Enter');
    await q('textarea').fill('Первую часть докажу в тетради.');
    await checkReference(true);
    assert.equal(await q('textarea').inputValue(),'Первую часть докажу в тетради.');
    if(n===18) {
      assert.equal(await q('.pw-pad svg').count(),0);
      await q('.pw-model summary').click();
      await q('.pw-answer-picture svg').waitFor();
      await checkReference(false,'graph');
      await q('.pw-model summary').press('Enter');
      await q('.pw-answer-picture svg').waitFor({state:'detached'});
      await checkReference(true);
    }
  }
  await enter('ege=14&proof=topics','.pw-directory');
  await q('.pw-card-index a').last().press('Enter');
  await q('textarea').fill('Нужно проверить угол.');
  await checkReference(true);
  await q('.pw-model summary').click();
  await q('.pw-pad svg [data-right-angle]').first().waitFor();
  await checkReference(false,'dihedral');
  await open.press('Enter');
  await dialog.waitFor();
  await page.goBack();
  await q('.pw-directory').waitFor();
  assert.equal(await page.locator('dialog[open]').count(),0);
  await page.goForward();
  await q('textarea').waitFor();
  assert.equal(await q('textarea').inputValue(),'Нужно проверить угол.');
  assert.equal(await dialog.count(),0);
  await finish();
}

(async()=>{
  const browser = await openBrowser();
  try {
    for (const width of sizes) {
      await exercise(browser,width);
      console.log(engine,width,'reference, keyboard, focus, construction and draft passed');
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
