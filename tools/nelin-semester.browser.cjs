'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createServer} = require('node:http');
const {chromium} = require('playwright');
const arithmetic = require('../school/peterson6/math.js');
const root = path.resolve(__dirname,'..');
const answers = {
  10: [['1','3'],['-3','-1'],['2','3'],['4','4'],['-5','5'],['7','3'],['0','9'],['13','256'],['1','3'],['5','0'],['1/2','-5/4'],['-3/5','-4/3'],['1/5','-3/5'],['3','2/5'],['16/25','-12/13'],['7/25','-120/169'],
       ['15','7'],['120','-30'],['90','4'],['1/2','4'],['16/25','-12/13'],['0','1'],['3','3'],['30','120'],['-5','7'],['1','3'],['3','1/8'],['1','4'],['3','14'],['3','11'],['1/5','8'],['-3','3'],['5','2'],['6','-3'],['7','4'],['3','3'],['1','4']],
  11: [['5','0'],['6','6'],['6','10'],['3','30'],['1','-2'],['3','2'],['0','5/2'],['0','2'],['1','5/4'],['12','14'],['1','1'],['1','4'],['4/5','3/5'],['7','-2'],['9','10'],['5','8'],
       ['30','21'],['3/8','2/7'],['81','6'],['-4','14'],['-3','-4']]
};
const pages = {10:[6,13,44,67,77,85,96,109,112,129,147,152,158,165,184,189,220,226,237,248,260,263,275,285,302,317,322,341,349,356,368,378,397,407,414,434,443],11:[6,18,29,45,54,62,112,136,143,147,158,177,184,195,206,225,233,256,327,347,368]};
const media = {'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server = createServer((req,res)=>{
  const url = new URL(req.url,'http://localhost');
  const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) {res.writeHead(404).end();return;}
  res.writeHead(200,{'content-type':media[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
async function verifyTwoTabs(browser,origin) {
  const context=await browser.newContext({viewport:{width:390,height:844}});
  try {
    const [a,b]=await Promise.all([context.newPage(),context.newPage()]);
    const open=grade=>Promise.all([a,b].map(async page=>{
      await page.goto(origin+'/school/nelin/?grade='+grade+'#unit-1-check');
      await page.locator('#unit-1-transfer').waitFor();
    }));
    const attempt=(grade,which)=>'mathexam.nelin.v1.'+grade+'.unit-1-'+which+'.attempt';
    const read=key=>b.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const field=(page,which)=>page.locator('#unit-1-'+which);
    const reveal=async grade=>{
      await a.locator('#unit-1-check .hint summary').click();
      await a.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.helped===true,attempt(grade,'transfer'));
    };
    await open(10);
    // A helps before B starts typing. The input event must retain this evidence.
    const key=attempt(10,'transfer');
    await reveal(10);
    await field(b,'transfer').fill('5');
    assert.equal((await read(key)).helped,true);
    await field(b,'transfer').press('Enter');
    assert.match(await b.locator('#unit-1-check .feedback').innerText(),/^Верно после помощи\./);
    assert.deepEqual(await read(key),{helped:true,last:{value:'5',mode:'assisted'},draft:null});
    // A submits an error before B types the correction.
    await field(a,0).fill('999');await field(a,0).press('Enter');
    await field(b,0).fill('1');
    assert.equal((await read(attempt(10,0))).last.value,'999');
    await field(b,0).press('Enter');
    assert.equal((await read(attempt(10,0))).last.mode,'corrected');
    // A succeeds after B has typed. B cannot claim a second first attempt.
    await field(b,1).fill('3');
    await field(a,1).fill('3');await field(a,1).press('Enter');
    assert.equal((await read(attempt(10,1))).last.mode,'independent');
    await field(b,1).press('Enter');
    assert.equal((await read(attempt(10,1))).last.mode,'repeat');
    // A opens help after B types. Preserve B's draft and check again at submit.
    await open(11);
    await field(b,'transfer').fill('4');
    await reveal(11);
    assert.equal((await read(attempt(11,'transfer'))).draft,'4');
    await field(b,'transfer').press('Enter');
    assert.equal((await read(attempt(11,'transfer'))).last.mode,'assisted');
    await b.reload();
    assert.match(await b.locator('#unit-1-check .feedback').innerText(),/^Верно после помощи\./);
    console.log('NELIN_TWO_TABS_OK 390 help before typing, correction, repeat, help before submission, draft and reload');
  } finally {await context.close();}
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
    await verifyTwoTabs(browser,origin);
    for (const width of [360,1280]) {
      const context=await browser.newContext({viewport:{width,height:850}});
      const page=await context.newPage();
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      for (const grade of [10,11]) {
        const source=grade===10?34:13;
        const lessons=require('../school/nelin/grade-'+grade+'.json');
        assert.deepEqual(lessons.map(x=>x.page),pages[grade]);
        const count=grade===10 ? 37 : 21;
        assert.deepEqual(lessons.map(x=>x.section),Array.from({length:count},(_,i)=>i+1));
        await page.goto(origin+'/school/#books');
        await page.locator('#book-search').fill('Нелин');
        await page.locator('a[href="/school/nelin/?grade='+grade+'"]').click();
        await page.locator('#unit-1').waitFor();
        assert.equal(new URL(page.url()).searchParams.get('grade'),String(grade));
        assert.equal(await page.locator('#edition').getAttribute('href'),'../#book/source-'+source);
        assert.equal(await page.locator('#topics > details').count(),count);
        assert.equal(await page.locator('#topics .sections a').count(),5);
        await page.locator('a[href="#part-17"]').click();
        assert.equal(await page.evaluate(()=>document.activeElement.id),'part-17');
        for (let i=0;i<count;i++) {
          const unit=page.locator('#unit-'+(i+1));
          await unit.locator(':scope > summary').click();
          for (let j=0;j<2;j++) {
            const q=lessons[i].questions[j], expected=answers[grade][i][j];assert(arithmetic.equal(q.answer,expected));
            const form=unit.locator('form').nth(j), input=form.locator('input'), submit=form.locator('button');
            await form.locator('summary').click();assert(await form.locator('.hint p').isVisible());
            await input.fill('99999');await submit.click();assert.equal(await input.getAttribute('aria-invalid'),'true');
            if(i>=16){
              assert(!arithmetic.equal(q.mistake.value,expected));
              await input.fill(q.mistake.value);await submit.click();
              assert.equal(await input.getAttribute('aria-invalid'),'true');
              assert((await form.locator('.feedback').textContent()).includes(q.mistake.hint.split(/\d+\/\d+/)[0]));
            }
            await input.fill(expected.replace('-','−'));await submit.click();assert.equal(await input.getAttribute('aria-invalid'),'false');
          }
          assert.equal(await unit.locator(':scope > summary small').innerText(),'Решено 2 из 3');
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        }
        const transferAnswers=grade===10 ? [[3,'4'],[4,'8']] : [[2,'8'],[11,'0']];
        for (const [section, answer] of transferAnswers) {
          const form=page.locator('#unit-'+section+' form').last();
          await form.locator('input').fill(answer);
          await form.locator('button').click();
          assert.match(await form.locator('.feedback').innerText(), /первой попытки/);
          await form.locator('input').fill('999');
          await form.locator('button').click();
          await page.goto(origin+'/school/nelin/?grade='+grade+'#unit-'+section);
          assert.equal(await form.locator('input').inputValue(),'999');
          assert.equal(await form.locator('input').getAttribute('aria-invalid'),'true');
          await form.locator('input').fill(answer);await form.locator('button').click();
          assert.match(await form.locator('.feedback').innerText(), /^Верно после исправления\./);
          await page.reload();
          assert.match(await form.locator('.feedback').innerText(), /^Верно после исправления\./);
          await form.locator('.hint summary').click();
          await form.locator('.hint p').waitFor();
          await form.locator('.hint summary').click();
          await form.locator('input').fill('999');
          await form.locator('button').click();
          await page.reload();
          await form.locator('input').fill(answer);
          await form.locator('button').click();
          assert.match(await form.locator('.feedback').innerText(), /^Верно после помощи\./);
          const next=transferAnswers[1][0];
          if(section!==next) await page.goto(origin+'/school/nelin/?grade='+grade+'#unit-'+next);
        }
        // The first task has not been solved in transfer mode. Making a
        // mistake on new data must not silently count as opening the hint.
        await page.goto(origin+'/school/nelin/?grade='+grade+'#unit-1-check');
        const panel=page.locator('#unit-1-check'), field=panel.locator('input');
        const wrong=grade===10?'4':'3', right=grade===10?'5':'4';
        await field.fill(wrong);await field.press('Enter');
        await page.reload();
        assert.equal(await field.inputValue(),wrong);
        await field.fill(right);await field.press('Enter');
        assert.match(await panel.locator('.feedback').innerText(),/^Верно после исправления\./);
        // Existing records used one flag for both opening help and an error.
        const oldKey='mathexam.nelin.v1.'+grade+'.unit-1-transfer.attempt';
        const raw=JSON.stringify({helped:true,last:{value:wrong},draft:null});
        await page.evaluate(([key,record])=>localStorage.setItem(key,record),[oldKey,raw]);
        await page.reload();
        assert.equal(await field.inputValue(),wrong);
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),oldKey),raw);
        assert.match(await page.locator('#unit-1 > summary small').innerText(),/Решено 3 из 3/);
        await field.fill(right);await field.press('Enter');
        assert.match(await panel.locator('.feedback').innerText(),/^Верно после помощи\./);
        await page.goto(origin+'/school/nelin/?grade='+grade+'#unit-16');
        const saved=page.locator('#unit-16-1');await saved.waitFor();
        assert(await page.locator('#unit-16').evaluate(n=>n.open));
        assert(arithmetic.equal(await saved.inputValue(),answers[grade][15][1]));
        await page.getByRole('link',{name:'К изданию'}).click();
        await page.getByRole('link',{name:'Открыть курс',exact:true}).waitFor();
      }
      assert.deepEqual(errors,[]);await context.close();
      console.log('NELIN_SEMESTER_OK',width,'two edition entries, 58 lessons, 116 correct answers, 116 wrong answers, 52 diagnoses, hints, saved progress and return');
    }
  } finally {await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
