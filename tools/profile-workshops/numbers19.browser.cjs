'use strict';
const assert = require('node:assert/strict');
const {engine,openBrowser,newPage} = require('./local-browser.cjs');

async function run(browser,width) {
  const {page,q,enter,capture,fits,finish} = await newPage(browser,width,{noStorage:width===320});
  const pad = q('.pw-pad');
  const output = q('output');
  const stage = async method => {
    await enter('ege=19&proof=try&method='+method,'[data-stage=try]');
    await fits();
    await capture('19-'+method);
  };
  await stage('remainders');
  for (const start of [1,25,1]) {
    await q('[data-begin="'+start+'"]').press('Space');
    for(const r of [2,3,4,6]) {
      await q('[data-remainder="'+r+'"]').press('Enter');
      const cells = await q('.pr-calendar span').evaluateAll(items=>items.map(s=>
        [Number(s.textContent),s.classList.contains('pr-dot'),s.classList.contains('pr-dash')]));
      const expected = Array.from({length:24},(_,i)=>[start+i,(start+i)%6===2,(start+i)%8===r]);
      assert.deepEqual(cells,expected);
      const both = expected.filter(([,a,b])=>a&&b);
      assert.match(await output.innerText(),both.length ? new RegExp('у числа '+both[0][0]+'\\.') : /нет обеих меток/);
      await fits();
      if(start===25 && r===3) await capture('19-incompatible',pad);
    }
  }
  await stage('digits');
  const digits = q('input[type=range]');
  assert.match(await output.innerText(),/682.*286.*396/);
  await digits.nth(1).press('Home');
  assert.match(await output.innerText(),/602.*206.*396/);
  await digits.nth(2).press('Home');
  assert.match(await output.innerText(),/600.*R = 6\..*594.*ноль/i);
  await fits();
  await capture('19-zero',pad);
  await digits.first().press('Home');
  await digits.last().press('End');
  assert.match(await output.innerText(),/109.*901.*−792/);
  await q('[data-initial]').press('Enter');
  assert.match(await output.innerText(),/682.*286.*396/);

  await stage('boxes');
  const pack = q('[data-packs]');
  for(let y=0;y<=9;y++) {
    if(y) await q('[data-plus]').click();
    const x = Math.floor((90-10*y)/6);
    assert.equal(await pack.inputValue(),String(y));
    assert.equal(await q('.pr-big .pr-full').count(),y);
    assert.equal(await q('.pr-small .pr-full').count(),x);
    assert.equal(await q('.pr-full i').count(),x*6+y*10);
    assert.equal((await output.innerText()).includes('Все 90'),x*6+y*10===90);
    await fits();
    if (y===3) await capture('19-exchange',pad);
  }
  assert.ok(await q('[data-plus]').isDisabled());
  await q('[data-minus]').press('Enter');
  assert.equal(await pack.inputValue(),'8');
  await q('[data-zero]').press('Enter');
  assert.ok(await q('[data-minus]').isDisabled());
  await pack.press('ArrowRight');
  assert.match(await output.innerText(),/ещё 2 из 90/);

  await stage('invariant');
  const records=q('[data-record]');
  const choose=async (i,j)=>{
    await records.nth(i).press('Enter');
    assert.equal(await q('[data-record][aria-pressed=true]').count(),1);
    await records.nth(j).press('Space');
    assert.equal(await q('[data-record][aria-pressed=true]').count(),0);
  };
  await choose(0,0);
  assert.equal(await records.count(),5);
  await choose(0,1);
  await choose(0,1);
  assert.deepEqual(await records.allTextContents(),['5','1','1']);
  await choose(1,2);
  assert.deepEqual(await records.allTextContents(),['5','0']);
  await choose(0,1);
  assert.equal(await records.count(),1);
  assert.match(await output.innerText(),/Итог — 5/);
  assert.equal(await q('.pr-game li').count(),4);
  assert.ok(await records.first().isDisabled());
  await fits();
  await capture('19-final-five',pad);
  await q('[data-undo]').press('Enter');
  await q('[data-undo]').press('Space');
  assert.deepEqual(await records.allTextContents(),['5','1','1']);
  await choose(0,1);
  await choose(0,1);
  assert.match(await output.innerText(),/Итог — 3/);
  await q('[data-start]').click();
  await choose(0,1);
  await choose(0,2);
  await choose(0,1);
  await choose(0,1);
  assert.match(await output.innerText(),/Итог — 1/);
  await q('[data-start]').press('Space');
  assert.equal(await q('.pr-game li').count(),0);
  assert.deepEqual(await records.allTextContents(),['1','2','3','4','5']);
  assert.ok(await q('[data-undo]').isDisabled());
  assert.equal(new URL(page.url()).searchParams.get('method'),'invariant');
  await finish();
  console.log(engine,width,'№19 experiments passed');
}

(async()=>{
  const browser=await openBrowser();
  try {for (const width of [320,360,768,1280]) await run(browser,width);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
