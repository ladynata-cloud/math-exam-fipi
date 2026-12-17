'use strict';
// From the repository root with Playwright installed, run
// node tools/books-geometry.browser.cjs. Only local files and synthetic answers.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

const origin='https://courses.test';
const books=[
  ['/geometry-course/','triangle-sas','triangle-signs','triangle-signs'],
  ['/geometry-merzlyak/?grade=7','merzlyak-base-7-8','merzlyak-base-7-11','merzlyak-base-7-8'],
  ['/geometry-pogorelov/','pogorelov-base-7-20','pogorelov-base-7-27','pogorelov-base-7-20']
];
const cases=[
  ['#ravenstvo','14',/сумма AO/,'24/2',/12 см/,'C',1],
  ['#ravenstvo-sam','64°',/удвоить/,'75,0°',/75°/,'C',2],
  ['#ravenstvo-pary','10',/меньшая/,'28:2',/14 см/,'B',0]
];
const out=process.env.ARTIFACT_DIR;
async function local(route) {
  const url=new URL(route.request().url());
  if (url.origin!==origin) return route.abort();
  const file=path.resolve('.','.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(process.cwd()+path.sep) || !fs.existsSync(file)) return route.abort();
  return route.fulfill({path:file});
}

async function diagram(svg,n) {
  // Compare visible geometry with the givens and independently derive the answer.
  const points=await svg.evaluate(node=>Object.fromEntries([...node.querySelectorAll('text')].map(t=>{
    const c=t.previousElementSibling;
    return [t.textContent,[+c.getAttribute('cx'),+c.getAttribute('cy')]];
  })));
  const d=([a,b])=>Math.hypot(points[a][0]-points[b][0],points[a][1]-points[b][1]);
  const angle=([a,b,c])=>Math.acos((d(a+b)**2+d(c+b)**2-d(a+c)**2)/(2*d(a+b)*d(c+b)))*180/Math.PI;
  const close=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' differs from '+y);
  const tick=async(segment,count)=>assert.equal(await svg.locator('[data-tick="'+segment+'"]').count(),count);
  if (n===0) {
    close(d('AO'),d('OC')); close(d('BO'),d('OD'));
    close(d('AO')+d('OC'),d('AC')); close(d('BO')+d('OD'),d('BD'));
    close(d('AO')/12,8); close(d('BO')/12,6); close(d('CD')/12,26-8-6);
    close(d('AB'),d('CD'));
    await tick('AO',1); await tick('OC',1); await tick('BO',2); await tick('OD',2);
  } else if (n===1) {
    close(d('AB'),d('CD')); close(d('BC'),d('DA'));
    close(angle('BAC'),43); close(angle('BCA'),32); close(angle('BCD'),43+32);
    await tick('AB',1); await tick('CD',1); await tick('BC',2); await tick('DA',2);
  } else {
    close(d('AB'),d('PQ')); close(d('PQ')/10,12);
    close(angle('BAC'),angle('PQR')); close(angle('ABC'),angle('QPR'));
    close((d('BC')-d('AC'))/10,4); close((d('PR')+d('QR')+d('PQ'))/10,36);
    close(d('PR')/10,(36-12+4)/2);
    await tick('AB',1); await tick('PQ',1);
  }
  assert.equal(await svg.locator('path[stroke-width="2.5"]').count(),n===2?6:0);
  assert.equal(await svg.locator('[data-pair]').count(),0);
}

async function check(browser,book,width) {
  const context=await browser.newContext({viewport:{width,height:820},reducedMotion:'reduce'});
  await context.route('**/*',local);
  context.setDefaultTimeout(6500);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const [url,...lessons]=book;
  const panel=page.locator('#planimetry');
  const find=sel=>panel.locator(sel);
  const click=sel=>find(sel).click();
  const answer=async value=>{
    await find('.answer input').fill(value);
    await find('.answer input').press('Enter');
    return find('.message').innerText();
  };
  const fits=async()=>assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),url+' overflow at '+width);
  const snap=async(name,sel)=>{
    if (out) await find(sel).screenshot({path:path.join(out,'triangles-'+width+'-'+name+'.png'),animations:'disabled'});
  };
  try {
    await page.goto(origin+url+'#planimetry');
    await find('.map h2').waitFor();
    await fits();
    await snap('start','.map');
    await find('.start a').first().press('Enter');
    for (const [i,[hash,wrong,feedback,correct,result,key,fault]] of cases.entries()) {
      await find('#question-'+(3+i)).waitFor();
      assert.equal(new URL(page.url()).hash,hash);
      assert.equal(await find('textarea').inputValue(),'');
      await diagram(find('.practice svg'),i);
      await find('textarea').fill('Запись ученика '+i);
      await snap('clean-'+i,'.practice');
      assert.match(await answer('5/0'),/ненулевым/);
      assert.equal(await find('[data-review]').isVisible(),false);
      if (i===1) {
        assert.match(await answer('180°'),/меньше 180°/);
        assert.match(await answer('43'),/части угла BCD/);
      }
      assert.match(await answer(wrong),feedback);
      for(let j=1;j<=3;j++) {
        await click('[data-aid]');
        assert.match(await find('.hint').innerText(),new RegExp('Шаг '+j+' из 3'));
        assert.doesNotMatch(await find('.hint').innerText(),result);
        assert.equal(await find('svg path[stroke-width="2.5"]').count(),i===2?6:j===1?0:2);
      }
      for(const b of await find('[data-choice]').all()) {
        const right=(await b.getAttribute('data-choice'))===key;
        await b.press('Enter');
        assert.equal(await find('svg [data-pair]').count(),right?2:0);
        assert.match(await find('.pair [role=status]').innerText(),right?/Верно/:/Проверь/);
      }
      await click('[data-choice="'+key+'"]');
      await fits();
      await snap('hint-'+i,'.practice');
      await click('[data-aid]');
      assert.match(await find('.hint').innerText(),/Шаг 1/);
      await click('[data-clear]');
      await diagram(find('.practice svg'),i);
      assert.equal(await find('.hint').isVisible(),false);
      assert.equal(await find('.answer input').inputValue(),wrong);
      assert.match(await answer(correct),/после помощи/);
      await click('[data-critique]');
      for (let line=0;line<3;line++) {
        await find('.critique button').nth(line).click();
        assert.equal((await find('.critique p').innerText()).startsWith('Да,'),line===fault);
      }
      await click('[data-review]');
      for (const box of await find('.review input').all()) await box.check();
      assert.match(await find('.review [role=status]').innerText(),/самопроверки/);
      await click('[data-sample]');
      assert.match(await find('.sample').innerText(),result);
      await fits();
      const review=new URL(url,origin).pathname+'atlas/'+lessons[i]+'.html';
      assert.equal(await find('[data-next] a').last().getAttribute('href'),review);
      if (i<2) await click('[data-next] a[href="'+cases[i+1][0]+'"]');
      else assert.equal(await find('[data-next] a').count(),1);
    }
    await click('.switch a[href="#planimetry"]');
    await click('.map .begin a:first-child');
    await find('#question-0').waitFor();
    assert.equal(await find('textarea').inputValue(),'');
    assert.match(await answer('18'),/с первой попытки/);
    await click('.switch a[href="#planimetry"]');
    await click('.start a:first-child');
    await find('#question-3').waitFor();
    assert.equal(await find('textarea').inputValue(),'Запись ученика 0');
    assert.equal(await find('.review input:checked').count(),3);
    if(width===1280) {
      await click('.for-teacher summary');
      const file=page.waitForEvent('download');
      await click('.paper-equal a');
      const download=await file;
      assert.equal(download.suggestedFilename(),'mathexam-triangles-7.html');
      const sheet=fs.readFileSync(await download.path(),'utf8');
      assert.doesNotMatch(sheet,/Запись ученика|<script|<input|<button|<textarea|<iframe|75°|14 см|подсказк|https?:/i);
      const print=await context.newPage();
      await print.setContent(sheet);
      assert.equal(await print.locator('section').count(),3);
      for(let i=0;i<3;i++) await diagram(print.locator('svg').nth(i),i);
      const pdf=await print.pdf({preferCSSPageSize:true,...(out?{path:path.join(out,'triangles-A4.pdf')}:{})});
      assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,'A4 sheet');
      await print.close();
    }
    // Deep links from the book, then a first independent answer with no help.
    for(const [index,slug] of lessons.entries()){
      await page.goto(origin+new URL(url,origin).pathname+'atlas/'+slug+'.html');
      await page.locator('#planimetry .mini a[href$="'+cases[index][0]+'"]').click();
      await find('#question-'+(3+index)).waitFor();
      assert.match(await answer(cases[index][3]),/с первой попытки/);
      await find('.answer input').fill('');
      assert.equal(await find('[data-next]').isVisible(),false);
      await answer(cases[index][3]);
      await find('[data-next] a').last().click();
      const back=page.locator('#mx-school-return a');
      await back.waitFor();
      assert.equal(new URL(await back.evaluate(a=>a.href)).hash,cases[index][0]);
      await back.click();
      await find('#question-'+(3+index)).waitFor();
    }
    assert.deepEqual(errors,[]);
  } finally {await context.close();}
}

(async()=>{
  const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
  const browser=await chromium.launch(executablePath?{executablePath}:{});
  try {
    if(out) fs.mkdirSync(out,{recursive:true});
    for(const [i,width] of [320,390,768,1280].entries()) await check(browser,books[i%3],width);
    console.log('BOOKS_GEOMETRY_OK • 3 books, 3 congruence proofs, 4 viewports and 1 printed A4 page');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
