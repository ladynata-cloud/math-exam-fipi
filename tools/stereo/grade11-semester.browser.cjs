'use strict';
const assert = require('node:assert/strict');
const course = require('../../stereo-course/data/course.json');

module.exports = async function checkSemester(browser, base, width) {
  const context = await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce'});
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.getByRole('link',{name:'11 класс · первое полугодие'}).click();
    await page.getByRole('heading',{name:'Стереометрия, 11 класс'}).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('grade'),'11');
    assert.deepEqual(await page.locator('.semester-topics [data-unit]').evaluateAll(nodes => nodes.map(n=>n.dataset.unit)),
      [6,7,4,5].flatMap(chapter=>course.units.filter(unit=>unit.chapter===chapter).map(unit=>unit.id)));
    const fill = page.locator('#semester-coefficient');
    const check = page.getByRole('button',{name:'Проверить',exact:true});
    for (const [answer, expected] of [['10',/квадрат/],['4',/площадь основания/i],['20,0',/Верно/]]) {
      await fill.fill(answer);
      await check.click();
      assert.match(await page.locator('#semester-feedback').innerText(),expected);
    }
    assert.equal(await page.locator('.semester-cylinder-model path[stroke-dasharray]').count(),1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    for (const u of course.units.filter(unit=>[6,7,4,5].includes(unit.chapter))) {
      await page.locator('.semester-topics [data-unit="'+u.id+'"]').click();
      await page.locator('[data-investigation-model] svg').first().waitFor();
      await page.locator('[data-stage="4"]').first().click();
      await page.locator('#answer').waitFor();
      if (u.id === 'cylinder') {
        await page.locator('#answer').fill('черновик');
        await page.reload();
        assert.equal(await page.locator('#answer').inputValue(),'черновик');
      }
      await page.locator('[data-action="home"]').first().click();
      await page.getByRole('heading',{name:'Стереометрия, 11 класс'}).waitFor();
    }
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
};
