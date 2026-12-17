'use strict';
// Exercise each branch in the actual learner interface. No credit for clicking through a guide.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const file=path.join(__dirname,'../books/oge-practice/index.html');
const origin='https://mathexam.space/books/oge-practice/';
const expected={
  roots:[7,6,10],'40':[12,17,15],'13':[110,117,126],d06:[7,-5,14],d07:[8,6,11],
  '56':[5,7,8],'02':[83,112,93],d02:[63,77,106],'61':[-7,-9,-12],
  '62':[3,4,2],'63':[4,6,10],'64':[12,15,24],d03:[7,11,16],d01:[8,12,24]
};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
 try{
  for(const width of [320,390,768,1280]){
   const p=await b.newPage({viewport:{width,height:780},serviceWorkers:'block'});
   p.setDefaultTimeout(5000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>r.request().url().startsWith(origin)?r.fulfill({path:file,contentType:'text/html; charset=utf-8'}):r.abort());
   await p.goto(origin+'?edition=75&p=31&open=1');
   assert.match(await p.locator('#choose').innerText(),/стр. 31/);
   await p.locator('#choose').click();
   assert.equal(await p.locator('#find').inputValue(),'31');
   assert.equal(await p.locator('#choices button').count(),1);
   await p.locator('#choices button').click();
   await p.locator('#walk').click();
   await p.locator('#walkPanel .walkChoices button').first().focus();
   await p.keyboard.press('Enter');
   await p.reload();
   await p.locator('#answer').fill('7');await p.locator('#answer').press('Enter');
   assert.match(await p.locator('#feedback').innerText(),/после тренировки/);
   const report=await p.evaluate(expected=>{
    let problems=0,steps=0,errors=0;
    for(const [key,answers] of Object.entries(expected)){
     openCard(key,data.get(key).pages[0],true);
     record=blank();save();draw();
     for(let i=0;i<3;i++){
      const check=(a,m)=>{if(!a)throw Error(key+'/'+i+': '+m);};
      check(!done()&&record.i===i&&!record.help&&!$('walk').hidden,'starter');
      check(Number(item().answer.replace('−','-').replace(',','.'))===answers[i],'expected number');
      $('walk').click();check(record.help&&!$('walkPanel').hidden&&!done(),'guided state');
      const rows=stepsFor(key,i);check(rows.length>=2,'no steps');
      for(const [j,row] of rows.entries()){
       const panel=$('walkPanel'),next=panel.querySelector('.primary'),info=panel.querySelector('[role=status]');
       const buttons=Array.from(panel.querySelectorAll('.walkChoices button'));
       check(next.hidden&&buttons.length===3&&new Set(row.options).size===3,'premature reveal or duplicate');
       check(panel.querySelector('h2').textContent===row.q,'question');
       check(panel.querySelector('.walkGiven').textContent===item().question,'original task missing');
       check(document.documentElement.scrollWidth<=innerWidth+1,'overflow');
       for(const [k,button] of buttons.entries()){
        if(k===row.answer)continue;
        button.click();
        check(next.hidden&&!done()&&info.textContent.startsWith(row.hints[k])&&row.hints[k].length>10,'hint');
        check(document.documentElement.scrollWidth<=innerWidth+1,'hint overflow');
        errors++;
       }
       buttons[row.answer].click();check(!next.hidden&&info.textContent.includes(row.why),'why');
       check(!done()&&record.grades.length===i&&!$('proof').textContent,'early grade');
       next.click();steps++;
      }
      check($('walkPanel').hidden&&document.activeElement===$('answer'),'final input');
      $('answer').value=String(answers[i]);$('form').requestSubmit();
      check(done()&&record.grades[i]==='guided'&&solo(record)===0,'assisted grade');
      problems++;if(i<2)$('next').click();
     }
    }
    return {problems,steps,errors};
   },expected);
   assert.deepEqual(report,{problems:42,steps:102,errors:204});
   await p.goto(origin+'?t=d01&review=1&p=65');assert(await p.locator('#recall').isVisible());assert(!(await p.locator('#walk').isVisible()));
   assert.deepEqual(errors,[]);console.log('BOOK_STEPS_OK',width,report);await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
