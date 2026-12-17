'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { openLocal } = require('./trainer-quality/screen.cjs');

async function scenario(browser, width, source='trainers/negative-numbers-line.html') {
  const {page:p,issues} = await openLocal(browser,path.resolve(__dirname,'..'),source+'?seed=transfer');
  p.setDefaultTimeout(4000);
  await p.setViewportSize({width,height:800});
  const state = () => p.evaluate(() => window.getBoardTrainerState());
  const pt = n => p.locator('#svg g.pt').nth(n + 10);
  const answer = p.locator('#ans');
  const tally = () => p.evaluate(() => JSON.parse(localStorage.getItem('mathExamCourseProgress.v1'))?.topics.negativeNumbersAlternative || {});
  for (const [i,[a,op,b,expected]] of [[-3,'+',5,2],[2,'+',-5,-3],[-4,'-',-4,0],[-1,'-',6,-7],[5,'-',-5,10],[-8,'+',-2,-10]].entries()) {
    await p.locator('#next').click();
    await p.evaluate(([a,op,b,res]) => {
      const snap = getBoardTrainerState();
      applyBoardTrainerState({...snap,task:{a,op,b,res,label:a+' '+op+' ('+b+')'}});
    },[a,op,b,expected]);
    await p.locator('#hint').click();
    assert.match((await state()).hintText,/первое число/);
    await p.locator('#hint').click();
    assert.match((await state()).hintText,/От нуля/);
    if (i===0) {
      await pt(0).focus();
      for(let j=0;j<3;j++) await p.keyboard.press('ArrowLeft');
      await p.keyboard.press('Enter');
    } else await pt(a).click();
    assert.equal((await state()).phase,'end');
    assert.match((await state()).instructionText,/влево или вправо/);
    await p.locator('#hint').click();
    await p.locator('#hint').click();
    const hint = (await state()).hintText;
    assert(hint.includes(expected > a ? 'вправо':'влево'));
    assert(!hint.includes('Конечная точка'));
    await pt(a).click();
    assert.match((await state()).instructionText,/первый шаг/);
    await pt(a+Math.sign(expected-a)).click();
    assert.match((await state()).instructionText,/Направление верное/);
    await pt(expected).click();
    assert.equal((await state()).phase,'answer');
    assert.equal((await state()).hintVisible,false);
    await answer.press('Enter');
    assert.match((await state()).feedbackText,/целое/);
    for(const v of [a, expected ? -expected : 1, 33]) {
      await answer.fill(String(v)); await answer.press('Enter');
      const s = await state();
      assert.equal(s.phase,'answer');
      assert.equal(s.answerDisabled,false);
      assert.equal(s.visual.end,expected);
      assert(!s.feedbackText.includes('Правильный'));
      assert.equal((await tally()).total || 0,i);
    }
    await answer.fill(String(expected)); await p.locator('#check').click();
    assert.equal((await state()).phase,'done');
    const solo = p.locator('.line-transfer');
    assert.equal(await solo.locator('button').count(),1);
    const parts=(await solo.locator('span').innerText()).replaceAll('−','-').match(/^(-?\d+) ([+-]) \(?(-?\d+)\)? =$/);
    assert(parts);
    const result=Number(parts[1])+(parts[2]==='+'?1:-1)*Number(parts[3]);
    assert.notEqual(Number(parts[1]),a);
    const field = solo.locator('input');
    await field.fill('abc'); await field.press('Enter');
    assert(await field.isEditable());
    await field.fill(i===1?'31':String(result).replace('-','−')); await field.press('Enter');
    assert.match(await solo.innerText(),i===1 ? /Проверь ход/ : /Верно/);
    await solo.dispatchEvent('submit');
    assert.equal((await tally()).transferRight,i ? i : 1);
    assert.equal((await tally()).transferTotal,i+1);
    assert(await p.evaluate(() => document.documentElement.scrollWidth<=innerWidth + 1));
  }
  await p.reload();
  assert.equal((await tally()).transferRight,5);
  assert.equal((await tally()).total,6);
  assert.deepEqual([...issues],[]);
  await p.context().close();
  console.log('NEGATIVE_LINE_TRANSFER_OK',width);
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});
 try {for(const width of [320,390,1280])await scenario(b,width);await scenario(b,320,'downloads/trainers/negative-numbers-line/negative-numbers-line.html');}
 finally {await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
