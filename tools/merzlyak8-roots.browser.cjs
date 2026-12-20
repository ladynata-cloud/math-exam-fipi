'use strict';
// Browser oracle uses only displayed problems. No imported answer keys.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const url='https://mathexam.space/school/merzlyak/#g8/p20';
const key='mathexam.merzlyak.2022.v1.8.20';
const errors=[];
async function create(browser,width,offline=false,javaScriptEnabled=true) {
  const context=await browser.newContext({javaScriptEnabled,viewport:{width,height:820},reducedMotion:'reduce'});
  const page=await context.newPage();
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().route('**/*',route=>{
    const u=new URL(route.request().url());
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(u.origin!==new URL(url).origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  if(offline)await page.addInitScript(()=>{
    Storage.prototype.setItem=Storage.prototype.getItem=()=>{throw new DOMException('Denied','SecurityError');};
  });
  await page.goto(url);
  return page;
}

async function journey(browser,width) {
  const p=await create(browser,width);
  const el=id=>p.locator('#'+id);
  const press=async(id,v)=>{await el(id).fill(v);await el(id).press('Enter');};
  const draftPointer=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.merzlyak.2022.v1.draft.last.8')));
  const get=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key+'.roots');
  assert.match(await p.title(),/§ 20/);
  assert.equal(await p.locator('[rel=canonical]').getAttribute('href'),'https://mathexam.space/school/merzlyak/');
  for (const v of ['25','1/2','0']){await press('answer',v);await el('next').click();}
  await el('extra-start').press('Enter');
  assert.equal(await draftPointer(),20);
  await el('roots-input').selectOption({index:2});
  await p.locator('.roots-form .primary').click();
  assert.match(await el('roots-feedback').innerText(),/скобки/);
  await el('roots-hint').click();
  await el('roots-input').selectOption({index:1});
  await p.locator('.roots-form .primary').press('Enter');
  await el('roots-next').press('Enter');
  await press('roots-input','−121');
  assert.match(await el('roots-feedback').innerText(),/знак/);
  await press('roots-input','121');
  await el('roots-next').press('Enter');
  for(const [text,reason] of [['1/0','Знаменатель'],['0,5','Один корень'],['1/2;0,5','дважды'],
      ['-5;0.5000000000000000000000001','второе'],['-5;0.5x','Проверь запись']]) {
    await press('roots-input',text);assert((await el('roots-feedback').innerText()).includes(reason),text+' '+await el('roots-feedback').innerText());
    assert.equal(await el('roots-next').count(),0);
  }
  await el('roots-input').fill('x₁ = 2/4; x₂ = −5');
  await p.reload();
  assert.equal(await el('roots-input').inputValue(),'x₁ = 2/4; x₂ = −5');
  const current=await get();
  await p.goto(url.replace('p20','p21'));
  await p.locator('#answer').waitFor();
  assert.match(await p.title(),/§ 21/);
  assert.equal(await draftPointer(),20);
  assert.deepEqual(await get(),current);
  await p.locator('.neighbors a[href="#g8"]').click();
  await el('p20').click();
  assert.equal(await el('roots-input').inputValue(),'x₁ = 2/4; x₂ = −5');
  await el('roots-input').press('Enter');
  await el('roots-next').click();
  assert.match(await el('work').innerText(),/Новое условие/);
  assert((await get()).results[0].hints);
  assert((await get()).results[0].mistakes);
  assert.equal((await get()).results.length,1);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await p.emulateMedia({media:'print'});
  assert.equal(await p.locator('#worksheet section').count(),4);
  assert(await el('worksheet').isVisible());
  assert(!(await el('worksheet').innerText()).includes('Получаются'));
  await p.emulateMedia({media:'screen'});
  await p.evaluate(()=>{window.print=()=>window.printed=document.querySelector('#worksheet').textContent;});
  await el('roots-key').click();
  assert.match(await p.evaluate(()=>window.printed),/Ключ для учителя.*121/);
  assert((await get()).keySeen);
  await el('roots-back').click();
  assert.equal(await p.locator('#worksheet section').count(),3);
  assert.equal(await el('roots-key').count(),0);
  await el('repeat').click();
  assert.match(await el('question').innerText(),/2x² − 11x − 6/);
  await p.reload();
  for(const v of ['169','−0,5','1']){
    await press('answer',v);await el('next').click();
  }
  assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).first,key),'clean');
  await p.locator('.neighbors a[href="#g8/p21"]').click();
  await p.locator('#answer').waitFor();
  assert.equal(await el('extra-start').count(),0);
  await p.goBack();await el('extra-start').click();
  assert((await get()).retry);
  // Opening a shared address that already has local work must not reclaim
  // a newer draft from another paragraph until the learner interacts.
  await p.evaluate(()=>localStorage.setItem('mathexam.merzlyak.2022.v1.draft.last.8','21'));
  await p.reload();
  await el('roots-input').waitFor();
  assert.equal(await draftPointer(),21);
  await el('roots-hint').click();
  assert.equal(await draftPointer(),20);
  await p.context().close();
}

// Reconstruct the coefficients of every displayed method by evaluating its
// two sides for x = −1, 0, 1. Distinct test points identify a quadratic.
function sweep() {
  const $=s=>document.querySelector(s);
  function ok(value,reason){if(!value)throw Error(reason+' — '+$('#work').innerText.slice(0,250));}
  const submit=v=>{
    const field=$('#roots-input');
    field.value=v;field.dispatchEvent(new Event('input'));
    field.form.requestSubmit();
  };
  function evaluate(str,x) {
    const s=str.replaceAll('−','-').replaceAll(' ','');
    const poly=s.match(/^(\d*)x²([+-])(\d*)x([+-]\d+)=0$/);
    if(poly)return +(poly[1]||1)*x*x+Number(poly[2]+(poly[3]||'1'))*x+Number(poly[4]);
    const square=s.match(/^\(x([+-]\d+)\)²=(-?\d+)$/);
    if(square)return (x+Number(square[1]))**2-Number(square[2]);
    const prod=s.match(/^\(2x([+-]\d+)\)\(x([+-]\d+)\)=0$/);
    if(prod)return (2*x+Number(prod[1]))*(x+Number(prod[2]));
    const other=s.match(/^x²=(\d+)$/);
    if(other)return x*x-Number(other[1]);
    throw Error('unreadable expression '+str);
  }
  const bank=new Set(), signs=new Set();
  for(let round=0;round<10;round++) {
    ok($('#worksheet').textContent.includes('Вариант '+(round+1)),'print number');
    for(let i=0;i<8;i++) {
      const problem=$('.roots-equation')?.textContent;
      const story=$('#work').innerText.match(/(?:Площадь прямоугольника|Всего мест в зале —) (\d+).*?на (\d+)/);
      const value=story?x=>x*(x+Number(story[2]))-Number(story[1]):x=>evaluate(problem,x);
      const coefficients=[-1,0,1].map(value);
      const a=(coefficients[0]+coefficients[2])/2-coefficients[1];
      const b=(coefficients[2]-coefficients[0])/2;
      const c=value(0),d=b*b-4*a*c;
      {
        const choices=[...$('#roots-input').options].slice(1);
        const methods=choices.filter(t=>[-1,0,1].every(x=>evaluate(t.value,x)===value(x)));
        ok(methods.length===1,'method');
        if(i%2===0)$('#roots-hint').click();
        submit(methods[0].value);
      }
      bank.add([a,b,c].join());signs.add(Math.sign(d));
      ok($('#roots-next'),'first answer');$('#roots-next').click();
      if(i%2===0)$('#roots-hint').click();
      submit(d);ok($('#roots-next'),'D');$('#roots-next').click();
      const roots=[];
      for(let x=-60;x<=60;x+=0.5)if(value(x)===0)roots.push(x);
      ok(roots.length===Math.sign(d)+1,'root count');
      if(i%2===0) {
        $('#roots-hint').click();
        $('#roots-show').click();
        ok($('#roots-feedback').textContent.length>12,'solution');
        submit(roots.length===1?'нет':'0');
        ok(!$('#roots-next'),'wrong number of roots');
      }
      submit(roots.length?roots.reverse().map(x=>2*x+'/2').join('; '):'∅');
      ok($('#roots-next'),'root set');$('#roots-next').click();
      if(story) {
        if(i%2===0) {
          $('#roots-hint').click();
          submit(Math.min(...roots));ok(!$('#roots-next'),'negative length');
        }
        submit(Math.max(...roots));
        ok($('#roots-next'),'application');$('#roots-next').click();
      }
      ok(document.documentElement.scrollWidth<=innerWidth,'overflow');
    }
    const report=$('#work').innerText;
    ok(report.includes('С разбором')&&report.includes('Самостоятельно')&&
       report.includes('Применил в новой ситуации'),'progress');
    if(round<9)$('#roots-again').click();
  }
  return [bank.size,signs.size];
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  try {
    for(const width of [320,1280]) {
      const plain=await create(browser,width,false,false);
      const cards=plain.locator('.book-pair article');
      assert.equal(await cards.count(),2);
      assert.equal(await plain.locator('.book-pair a:visible').count(),0);
      for(const summary of await cards.locator('summary').all())await summary.press('Enter');
      assert.match(await cards.first().innerText(),/на клетку вниз/);
      assert.match(await cards.last().innerText(),/x = 2 или x = 4/);
      assert(await plain.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await plain.context().close();
    }
    for(const width of [320,390,768,1280])await journey(browser,width);
    const p=await create(browser,320);
    for(const v of ['25','1/2','0']){
      await p.locator('#answer').fill(v);
      await p.locator('#answer').press('Enter');
      await p.locator('#next').press('Enter');
    }
    await p.locator('#extra-start').click();
    assert.deepEqual(await p.evaluate(sweep),[80,3]);
    await p.reload();await p.locator('#roots-again').waitFor();
    const marker=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mathexam.bookmark.v1')));
    assert.equal(await marker(),null);
    assert.match(await p.locator('#roots-again').innerText(),/Повторить вариант 1/);
    const press=async(id,value)=>{const box=p.locator('#'+id);await box.fill(value);await box.press('Enter');};
    const feedback=p.locator('#parameter-feedback');
    // The tenth set is x² − 26x + c = 0. Shift by one variant for the
    // original x² − 8x + c = 0, and check both possible number swaps.
    await press('parameter-c','168');
    assert.match(await feedback.textContent(),/корней два/);
    await press('parameter-c','170');
    assert.match(await feedback.textContent(),/корней нет/);
    await p.locator('#parameter-hint').press('Enter');
    assert.match(await feedback.textContent(),/−26/);
    await press('parameter-c','169');
    await p.locator('#parameter-x').fill('13/');
    assert.deepEqual(await marker(),{type:'topic',ref:'#g8/p20'});
    await p.reload();
    assert.equal(await p.locator('#parameter-x').inputValue(),'13/');
    await p.locator('#parameter-hint').click();
    assert.match(await feedback.textContent(),/Свободный член найден/);
    await press('parameter-x','26/2');
    assert.equal(await marker(),null);
    await p.locator('#parameter-another').press('Enter');
    assert.match(await p.locator('#roots-transfer').innerText(),/x² − 8x \+ c/);
    await p.locator('#parameter-c').fill('4');
    await press('parameter-x','16');
    assert.match(await feedback.textContent(),/местами/);
    await press('parameter-c','16');
    assert.match(await feedback.textContent(),/−b/);
    await press('parameter-x','4');
    assert.match(await p.locator('#roots-transfer').innerText(),/c = 16, а x = 8 \/ 2 = 4/);
    assert.equal(await marker(),null);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.locator('.neighbors a[href="#g8"]').click();
    await p.locator('#start').waitFor();
    assert.notEqual(await p.locator('#start').getAttribute('href'),'#g8/p20');

    await p.context().close();
    const old=await create(browser,390);
    await old.evaluate(k=>localStorage.setItem(k,JSON.stringify({round:2,solved:1,first:'help',done:true})),key);
    await old.reload();
    assert.match(await old.locator('#question').innerText(),/2x² − 7x \+ 3/);
    await old.context().close();
    const original=await create(browser,390);
    await original.locator('#extra-start').click();
    const newer=await original.context().newPage();
    await newer.goto(url);
    await newer.locator('#roots-input').selectOption({index:2});
    const latest=await newer.evaluate(k=>localStorage.getItem(k+'.roots'),key);
    await original.locator('#roots-hint').click();
    assert.match(await original.locator('#work').innerText(),/другой вкладке/);
    assert.equal(await original.evaluate(k=>localStorage.getItem(k+'.roots'),key),latest);
    await original.context().close();
    const limited=await create(browser,320,true);
    await limited.locator('#extra-start').click();
    await limited.locator('#roots-hint').click();
    assert.match(await limited.locator('#storage-note').innerText(),/отключено/);
    await limited.locator('.neighbors a[href="#g8"]').click();
    assert.equal(await limited.locator('#start').getAttribute('href'),'#g8/p20');
    await limited.locator('#start').click();
    await limited.locator('#roots-input').waitFor();
    await limited.context().close();
    assert.deepEqual(errors,[]);
    console.log('MERZLYAK8_ROOTS_OK · 80 equations · 320/390/768/1280 · equivalent forms, feedback, retry, print, offline');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
