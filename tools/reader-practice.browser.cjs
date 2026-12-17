'use strict';
// Exercise the self-contained file, including the 86 distinct PDF topic/page pairs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..'),file='/books/oge-practice/';
const origin='https://mathexam.space';
const html=fs.readFileSync(path.join(root,file,'index.html'),'utf8');
const entries=JSON.parse(fs.readFileSync(path.join(root,'docs/reports/oge-published-20261118-links.json'))).rows.filter(r=>r.kind!=='external');
const bank=JSON.parse(html.match(/id="bank">([^<]+)<\/script>/)[1]);
assert.equal(new Set(bank.flatMap(c=>c.problems.map(q=>q.question))).size,225);
// The second proof pairs B with F, while the third uses the perimeter.
// Pin both explanations independently of the chapter-wide cue about DF.
const [,second,third]=bank.find(c=>c.key==='d03').problems;
assert.deepEqual([second.wrong,second.answer],['8','11']);
assert.equal(second.cue,'Стороне AB соответствует DF. Какая сторона лежит напротив угла F?');
assert.equal(second.proof,'Углы B и F лежат между равными сторонами. По первому признаку △ABC = △DFE. Вершине A соответствует D, а C — E. Значит, DE = AC = 11.');
assert.deepEqual([third.wrong,third.answer],[String(9+12),String(37-9-12)]);
assert.equal(third.cue,'Это сумма известных сторон AB и BC. Сколько остаётся на третью сторону?');
assert.equal(third.proof,'△ABC = △DEF по двум сторонам и углу между ними. Сторона DF соответствует AC. Поэтому DF = AC = 37 − 9 − 12 = 16.');
const cases=[];
let direct=0;
for(const r of entries){
  const k=r.id||'d'+String(++direct).padStart(2,'0');
  const c=bank.find(c=>c.key===k);
  assert.equal(origin+c.current,r.recommended);
  assert.deepEqual(c.pages,r.pages.filter(n=>k!=='40'||n!==31));
  for(const p of r.pages)cases.push({k,p,r});
}
assert.equal(cases.length,86);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
  try{
    for(const width of [320,390,768,1280]){
      const ctx=await browser.newContext({viewport:{width,height:760},serviceWorkers:'block'});
      const errors=[];
      await ctx.route('**/*',route=>{
        if(new URL(route.request().url()).pathname===file)return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
        errors.push(route.request().url());return route.abort();
      });
      const page=await ctx.newPage();
      page.setDefaultTimeout(4000);
      page.on('pageerror',e=>errors.push(e.message));
      const el=id=>page.locator('#'+id),goto=qs=>page.goto(origin+file+qs);
      if(width===390)for(const {k,p,r} of cases){
        await goto('?t='+k+'&p='+p);
        assert.equal(await el('page').innerText(),'Стр. '+p+' · 75 стр.');
        assert.equal(await el('course').getAttribute('href'),k==='40'&&p===31?origin+'/trainers/oge-task7-number-line.html':r.recommended);
        if(r.id)assert.equal(await el('original').getAttribute('href'),r.expectedFrozen);
        assert(await el('form').isVisible());
      }
      await goto('?t=40&p=31');
      await el('answer').fill('8');await el('answer').press('Enter');
      assert.match(await el('tip').innerText(),/левее/);
      assert.equal(await el('drawing').locator('svg').count(),1);
      await page.reload();assert.match(await el('tip').innerText(),/левее/);
      await el('answer').fill('7');await el('answer').press('Enter');
      assert.match(await el('feedback').innerText(),/тренировки/);
      await el('next').click();assert.equal(await el('tip').textContent(),'');
      await goto('?t=40&p=11');assert.match(await el('problem').innerText(),/расстояние/);
      await goto('?t=40&p=31');assert.match(await el('problem').innerText(),/√38/);
      await goto('?t=d01&p=66&edition=79');assert.match(await el('page').innerText(),/66/);
      await el('choose').click();await el('find').fill('10');assert.equal(await page.locator('#choices button').count(),21);
      await el('refine').selectOption('comma');assert.equal(await page.locator('#choices button').count(),4);
      await el('find').fill('√56');assert.equal(await page.locator('#choices button').count(),1);
      await el('find').fill('42');assert.equal(await page.locator('#choices button').getAttribute('data-key'),'56');
      await goto('?t=24&p=10');
      await el('answer').press('Enter');assert.match(await el('feedback').innerText(),/одно число/);
      await el('answer').fill('1,75000000000000000001');await el('answer').press('Enter');
      assert.equal(await el('proof').innerText(),'');
      await el('answer').fill('1.750');await el('answer').press('Enter');
      assert.match(await el('feedback').innerText(),/тренировки/);
      await el('next').click();await el('help').click();await page.reload();await el('explain').click();
      assert.match(await el('feedback').innerText(),/Разбор/);
      await el('next').click();assert.equal(await el('tip').textContent(),'');
      const report=await page.evaluate(()=>{
        const check=(v,m)=>{if(!v)throw Error(m+' '+active+' '+record.i);};
        let count=0,targeted=0,transfers=0;
        for(const c of all){
          openCard(c.key,c.pages[0]);
          for(const [which,wrong] of [false,true].entries()){
            record=blank();save();draw();
            for(const q of c.problems){
              check(!$('form').hidden&&!$('proof').textContent&&!$('tip').textContent,'leak');
              check(document.documentElement.scrollWidth<=innerWidth+1,'overflow');
              check($('form').getBoundingClientRect().bottom+scrollY<=innerHeight+1,'form below');
              if(wrong){
                $('answer').value=q.wrong;$('form').requestSubmit();
                check($('tip').textContent===(q.cue||c.cue)&&!$('proof').textContent,'cue');targeted++;
              }
              $('answer').value=q.answer;$('form').requestSubmit();
              check(done()&&record.grades.at(-1)===(wrong?'guided':'solo'),'credit');
              if(c.key==='d03')check($('proof').textContent===q.proof,'proof');
              check(document.documentElement.scrollWidth<=innerWidth+1,'proof overflow');
              if(!wrong)count++;
              if(record.i!==2)$('next').click();
            }
            if(prompts[c.key]&&!wrong){
              const j=prompts[c.key][2];
              $('options').children[j===0?1:0].click();check(!$('reason').textContent.startsWith('Верно.'),'misgraded');
              $('options').children[j].click();check($('reason').textContent.startsWith('Верно.'),'not accepted');transfers++;
            }
            check(solo(record)===(wrong?0:3),'sum');
            $('again').click();check(solo(record)===0&&record.i===0,'restart');
          }
        }
        return {count,targeted,transfers};
      });
      assert.deepEqual(report,{count:228,targeted:228,transfers:8});
      assert.deepEqual(errors,[]);await ctx.close();console.log(width,report);
    }
    const p=await browser.newPage();
    await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
    await p.goto(require('node:url').pathToFileURL(path.join(root,file,'index.html')).href+'?t=42&p=12');
    assert(await p.locator('#storage').isVisible());
    await p.fill('#answer','60');await p.press('#answer','Enter');assert(await p.locator('#next').isVisible());
    console.log('BOOK_PRACTICE_OK · 86 PDF pairs, no storage, no network');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
