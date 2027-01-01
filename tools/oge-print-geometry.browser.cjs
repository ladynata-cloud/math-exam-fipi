'use strict';
// Exercise the printed URLs against the real HTML, navigator, diagrams and continuation.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const origin='https://mathexam.space';
const {rows}=require('../docs/reports/oge-published-20261118-links.json');
const cases=[
  [16,51,'d02',[1,0,'42,0'],'42°','oge-task16-circle'],
  [24,63,'d03',[0,1,1,0,2],'AB = CB','oge-task24-proofs'],
  [25,65,'d01',['13',1,0,'5','12'],'= 12','oge-task25-geometry']
];
// Exercise the original d03 proof and its shuffled quiz, outside the book panel.
async function checkProofQuestion(page,width){
  const pick=name=>page.locator('#pool').getByRole('button',{name}).click();
  async function checkStep(id){
    const step=page.locator('#'+id);
    assert(await step.isVisible(),id);
    if(width>820)return;
    const box=await step.boundingBox();
    assert(box.y>=-1&&box.y+box.height<=page.viewportSize().height+1,id+' outside viewport at '+width);
    if(id!=='msg')assert.equal(await page.evaluate(()=>document.activeElement.id),id);
  }
  for(const name of [/^Так как ∠A/,/^AC = A₁C₁, поэтому/,/^AB = A₁B₁, поэтому/,/^Точки B и C/,/^Треугольники полностью/])await pick(name);
  await page.locator('#nextBtn').click();
  await checkStep('poolTtl');
  assert.match(await page.locator('#poolTtl').textContent(),/угол МЕЖДУ сторонами/);
  await pick(/^Без разницы/);
  assert(await page.locator('#fin').isHidden());
  assert.match(await page.locator('#msg[role="status"]').textContent(),/существуют разные треугольники/);
  await checkStep('msg');
  await pick(/^Если равный угол/);
  await checkStep('finLbl');
  assert.match(await page.locator('#finLbl').textContent(),/Ошибок по пути: 1\./);
}
async function check(browser,width){
  const page=await browser.newPage({viewport:{width,height:740},serviceWorkers:'block'});
  const errors=[],missing=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin)return route.abort();
    const file=path.join(root,u.pathname,u.pathname.endsWith('/')?'index.html':'');
    if(!fs.existsSync(file)){missing.push(u.pathname);return route.fulfill({status:404});}
    return route.fulfill({path:file});
  });
  async function picture(name) {
    if(process.env.OGE_PRINT_SHOTS)await page.screenshot({path:path.join(process.env.OGE_PRINT_SHOTS,name+'-'+width+'.png')});
  }
  const noOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url()+' '+width);
  for (const [number,p,key,answers,final,full] of cases){
    const url=rows.find(r=>r.kind==='direct'&&r.qrPages.includes(p)).printed;
    const panel=page.locator('#oge-book-step');
    await page.goto(url);
    await panel.waitFor();
    assert.equal(page.url(),url);
    assert.match(await panel.locator('summary').innerText(),new RegExp('№'+number+'.*'+p));
    // The printed QR and the regular lesson share a URL. The book follows
    // the lesson on all three routes and remains usable with a keyboard.
    const exam=page.locator(number===24?'.app > .main ~ .exam-links':'.layout ~ .exam-links');
    const heading=exam.getByRole('heading',{level:2,name:'Где это встретится на экзамене',exact:true});
    await heading.waitFor();
    assert.equal(await exam.locator(':scope > #oge-book-step + .bk-course').count(),1);
    assert.equal(await panel.evaluate(el=>el.open),false);
    const work=await page.locator(number===24?'#pool':'#lesson').boundingBox();
    assert((await heading.boundingBox()).y>=work.y+work.height-1,'Exam block must follow the lesson');
    await noOverflow();
    await picture('lesson-'+number);
    await heading.evaluate(el=>el.scrollIntoView({block:'start'}));
    const summary=await panel.locator('summary').boundingBox();
    assert(summary.y>=-1&&summary.y+summary.height<=page.viewportSize().height+1);
    assert(summary.x>=-1&&summary.x+summary.width<=width+1);
    await noOverflow();
    await picture('initial-'+number);
    await panel.locator('summary').press('Enter');
    for (const [index,value] of answers.entries()){
      assert.equal(await panel.locator('.bk-count').innerText(),'Шаг '+(index+1)+' из '+answers.length);
      const input=panel.locator('input'),feedback=panel.locator('.bk-feedback');
      await panel.locator('.bk-small').click();
      assert.equal(await feedback.getAttribute('data-state'),'hint');
      if(typeof value==='number'){
        const options=panel.locator('form button');
        await options.nth(value===0?1:0).click();
        assert.equal(await feedback.getAttribute('data-state'),'wrong');
        await options.nth(value).press('Enter');
      }else{
        const submit=async answer=>{await input.fill(answer);await input.press('Enter');};
        await submit(value+'abc');
        assert.match(await feedback.innerText(),/одно число/);
        await submit(value==='12'?'144':value==='13'?'5':'0');
        assert.equal(await feedback.getAttribute('data-state'),'wrong');
        if(value==='12')assert.match(await feedback.innerText(),/квадрат/);
        await submit(value);
      }
      assert.equal(await feedback.getAttribute('data-state'),'right');
      assert(await panel.locator('form').isHidden());
      await noOverflow();
      if(index===0 || index===answers.length-1)await picture('step-'+number+'-'+index);
      if(index<answers.length-1)await panel.locator('.bk-row .bk-go').press('Enter');
    }
    assert((await panel.locator('.bk-feedback').innerText()).includes(final));
    if(number===25)assert.equal(await panel.locator('svg .angle').count(),2);
    if(number===24||number===25){
      const panel2=panel.locator('.bk-transfer');
      assert(await panel2.isVisible());
      assert(await panel2.locator('ol').isHidden());
      const draft=panel2.locator('textarea'), note=number===24?'AD = AE':'Сумма равна 26';
      await draft.fill(note);
      await panel2.getByRole('button',{name:'С чего начать?'}).click();
      assert(await panel2.locator('ol').isHidden());
      await panel2.getByRole('button',{name:'Сравнить с образцом'}).click();
      assert.match(await panel2.locator('ol').innerText(),number===24?/BE = CD/:/156/);
      assert.equal(await draft.inputValue(),note);
      await page.reload();
      await panel.waitFor();
      await panel.locator('summary').press('Enter');
      assert(await panel2.isVisible(), 'Recorded draft must open without replaying the worked example');
      assert.equal(await draft.inputValue(),note);
      assert(await panel2.locator('ol').isHidden());
      await draft.fill('');
      await page.reload();
      await panel.waitFor();
      await panel.locator('summary').press('Enter');
      assert(await panel2.isHidden());
      assert.equal(await draft.inputValue(),'');
      // Replay to check that clearing the text leaves the regular lesson path intact.
      for (const [step,value] of answers.entries()){
        if(typeof value==='number')await panel.locator('form button').nth(value).click();
        else{
          await panel.locator('input').fill(value);
          await panel.locator('input').press('Enter');
        }
        if(step<answers.length-1)await panel.locator('.bk-row .bk-go').press('Enter');
      }
      await noOverflow();
    }
    const links=panel.locator('a');
    assert.equal(await links.nth(1).getAttribute('href'),'/trainers/'+full+'.html');
    assert.match(await links.nth(2).getAttribute('href'),new RegExp('p='+p+'#find-topic$'));
    await panel.locator('.bk-row .bk-go').click();
    assert.match(await panel.locator('.bk-count').innerText(),/Шаг 1 /);
    await links.first().click();
    await page.waitForURL(url=>url.pathname==='/books/oge-practice/');
    assert.equal(new URL(page.url()).search,'?edition=75&t='+key+'&p='+p);
    await page.locator('#back').click();
    await page.waitForURL(url=>url.pathname==='/books/oge-links.html');
    assert.equal(await page.locator('#book-query').inputValue(),String(p));
    if(number===24){
      await page.goto(url+'?edition=79');
      await panel.waitFor();
      await checkProofQuestion(page,width);
    }
    await page.goto(url+'?board=1');
    assert.equal(await panel.count(),0);
  }
  await page.goto(origin+'/oge/');
  const field=page.locator('#oge-reader-page');
  await noOverflow();
  const fieldBox=await field.boundingBox();
  assert(fieldBox.y<550,'Book page lookup at '+width+'px: '+JSON.stringify(fieldBox));
  await picture('home');
  for(const bad of ['76','5e0','0','05','5,0']){
    await field.fill(bad);await field.press('Enter');
    assert.equal(new URL(page.url()).pathname,'/oge/');
  }
  await field.fill('11');await field.press('Enter');
  await page.waitForURL(u=>u.pathname==='/books/oge-links.html');
  assert.equal(await page.locator('#book-query').inputValue(),'11');
  assert(await page.locator('.routes article:visible').count()>1);
  await page.goto(origin+'/oge/');
  await field.fill('31');await field.press('Enter');
  await page.waitForURL(u=>u.pathname==='/books/oge-practice/');
  assert.match(await page.locator('#problem').innerText(),/√56/);
  await page.goBack();
  await page.waitForURL(u=>u.pathname==='/oge/');
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing.filter(p=>/oge-book-geometry|navigator-|\.html$/.test(p)),[]);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME75||undefined});
  try {
    for(const w of [320,390,1280])await check(browser,w);
    console.log('OGE_PRINTED_GEOMETRY_OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
