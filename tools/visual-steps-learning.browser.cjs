'use strict';
// Exercise both existing EGE readers via their actual forms in an isolated browser.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const here = path.join(__dirname, '../ege-profil/visual-steps');
const origin = 'https://mathexam.test/ege-profil/visual-steps/';
const args = {};
if(process.env.CHROMIUM_PATH) args.executablePath=process.env.CHROMIUM_PATH;

async function open(page){
  await page.route('**/*',async route=>{
    const url=route.request().url(), name=new URL(url).pathname.split('/').pop();
    if(!url.startsWith(origin)||!/^[-a-z0-9]+\.(?:js|css|html)$/.test(name))return route.abort();
    return route.fulfill({path:path.join(here,name)});
  });
}

function exercise({number:n,v,book}){
  const $=s=>document.querySelector(s);
  const verify=(ok,msg)=>{if(!ok)throw Error(location.hash+' '+msg+' '+$('#work').innerText)};
  const fits=()=>verify(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
  const click=s=>{verify($(s),s);$(s).click()};
  const type=s=>{const el=$('#entry');el.value=s;el.dispatchEvent(new Event('input',{bubbles:true}))};
  const submit=s=>{if($('#entry'))type(s);else if(s){
    const opt=[...document.querySelectorAll('[data-choice]')].find(b=>b.dataset.choice===s);
    verify(opt,'choice '+s);opt.click();
  }click('#check')};
  const feedback=()=>$('#feedback').textContent;
  const plain=s=>{const p=document.createElement('div');p.innerHTML=s;return p.textContent};
  const setPaper=()=>{if(!$('#paper').checked)click('#paper')};
  const results={guided:0,solo:0,methods:0};
  fits();
  const task=book?firstPractice.topics[n][v]:lessons[n](v);
  if(book||v%3===2){
    if(book){
      click('[data-mode="whole"]');
      submit(task.last.key);
      verify(feedback().includes('тетради'),'written attempt required');setPaper();
    }
    verify(!$('#ctrl').getBoundingClientRect().height,'model must not coach during test');
    verify(!$('.visual').getBoundingClientRect().height||[14,17].includes(n),'no solution probe');
    verify(!$('[data-act="tip"],[data-action="hint"]'),'no hints during test');
    submit(n===15||n===18?'(90;998)':'998');
    verify(feedback().includes('пока не совпал'),'no analysis in independent mode');
    submit(book?task.last.key:task.final.a);
    verify($('#notes ol'),'worked solution only after success');
    results.solo++;
    fits();
    if(!book){
      click('#retry');click('#retryDialog [value="yes"]');
      return new Promise((resolve,reject)=>{
        $('#retryDialog').addEventListener('close',()=>{
          try{
            click('[data-act="guided"]');
            resolve(guided());
          }catch(error){reject(error)}
        },{once:true});
      });
    }
  }
  return guided();

  function guided(){
    const routes=book?task.paths.map(p=>p.steps):[[task.method,...task.steps]];
    for(const [i,steps] of routes.entries()){
      if(book){
        click('[data-mode="steps"]');
        if(i)click('[data-mode="'+i+'"]');
      }
      for(const [j,q] of steps.entries()){
        verify($('#question').textContent===plain(q.q),'different question '+q.q);
        fits();
        const method=!book&&j===0;
        if(method)results.methods++;else results.guided++;
        if(q.written)setPaper();
        else{
          submit('');
          verify(feedback().length>0,'blank');
          let wrong=Object.keys((book?q.errors:q.mistakes)||{})[0]||'997';
          if(q.setVariable)wrong='(90;998)';
          if(book&&n===16&&!v&&j===1)wrong='400;800;1200';
          if(book&&n===15&&j===2)wrong=v?'+--+':'++++';
          if(book&&n===19&&v&&q===task.last)wrong='3;8;5;6;7;4;9;2;10;1;11';
          if(!book&&n===15&&q.probe)wrong='---+';
          if(!book&&q.choices)wrong=q.choices.find(a=>a!==q.a);
          submit(wrong);
          verify($('#feedback .bad')&&!/undefined|NaN/.test(feedback()),'wrong accepted '+wrong);
          if(method)verify(feedback().includes(plain(q.mistakes[wrong])),'method feedback');
          if(book&&n===16&&!v&&j===1)verify(feedback().includes('кредита'),'order matters');
          if(book&&n===19&&v&&q===task.last)verify(feedback().includes('последнего'),'closing pair');
          if(book&&n===15&&j===2)verify(+$('#x').value===0&&feedback().includes('знак'),'sign probe');
          if(!book&&q.probe)verify(+$('#x').value===q.probe(wrong),'probe moved');
        }
        const ask=book?'[data-action="hint"]':'[data-act="tip"]';
        if($(ask))click(ask);
        verify(feedback().includes(plain(q.hint)),'missing contextual help '+q.hint);
        fits();
        if(q.written)click('#check');else submit(book?q.key:[q.a].flat()[0]);
        verify($('.fb[role="status"]'),'correct answer rejected');
        fits();
        click(book?'[data-action="next"]':'[data-act="next"]');
      }
      verify($('#notes ol'),'solution missing');
      if(!book)verify($('#notes').innerText.includes('выбор способа'),'repeat guidance');
      fits();
    }
    return results;
  }
}
async function regressions(page){
  await page.evaluate(()=>localStorage.clear());
  await page.goto(origin+'index.html#13/0');
  await page.reload();
  const enter=async s=>{await page.fill('#entry',s);await page.click('#check')};
  await page.click('[data-choice^="Найти все точки"]');
  await page.click('#check');await page.click('[data-act="next"]');
  await enter('0,50000000000000001');
  assert.ok(await page.locator('#feedback .bad').count());
  await enter('1/0');assert.match(await page.innerText('#feedback'),/знаменател/);
  await enter('2 / 4');await page.click('[data-act="next"]');
  await page.fill('#entry','1;5');
  await page.reload();
  assert.equal(await page.inputValue('#entry'),'1;5');
  for(const bad of ['1;5π/6','1;5*','π/6;500000000000000001π/600000000000000000']){
    await enter(bad);assert.ok(await page.locator('#feedback .bad').count(),bad);
  }
  await enter('5 * pi / 6; π/6');
  assert.ok(await page.locator('[data-act="next"]').count());
  // Legacy saved position must load the same step, even before the new method was attempted.
  await page.evaluate(()=>{
    localStorage.setItem('mx.visualSteps.2027.1.15/0',JSON.stringify({pos:2,draft:'3',text:'Тест',marks:[true,false]}));
  });
  await page.goto(origin+'index.html#15/0');
  await page.waitForSelector('#entry');
  assert.match(await page.innerText('#question'),/больший корень/);
  assert.equal(await page.inputValue('#entry'),'3');
  await page.goto(origin+'first.html#16/0');
  await enter('1 / 0');
  assert.match(await page.innerText('#feedback'),/знаменател/);
  await enter('400');
  await page.click('[data-action="next"]');
  await enter('1200;400;800');
  assert.match(await page.innerText('#feedback'),/2-й год/);
  assert.equal(await page.inputValue('#x'),'2');
  await page.reload();assert.equal(await page.inputValue('#entry'),'1200;400;800');
  await enter('1200;800;400');
  assert.ok(await page.locator('[data-action="next"]').count());
}
(async()=>{
 const browser=await chromium.launch(args);
 try{
   for(const width of [320,1280]){
     const page=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
     const errors=[];
     page.on('pageerror',e=>errors.push(String(e)));
     await open(page);
     const totals={guided:0,solo:0,methods:0};
     for(const book of [true,false]){
       for(const number of (book?[13,14,15,16,17,18,19]:[13,14,15,16,18,19]))for(let v=0;v<(book?2:6);v++){
         await page.goto(origin+(book?'first':'index')+'.html#'+number+'/'+v);
         await page.waitForFunction(key=>document.querySelector('#share')?.hash===key,'#'+number+'/'+v);
         const r=await page.evaluate(exercise,{number,v,book});
         for(const k of Object.keys(totals))totals[k]+=r[k];
       }
     }
     assert.deepEqual(totals,{guided:347,solo:26,methods:36});
     await regressions(page);
     assert.deepEqual(errors,[]);
     console.log('EGE visual practice',width,totals);
     await page.close();
   }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
