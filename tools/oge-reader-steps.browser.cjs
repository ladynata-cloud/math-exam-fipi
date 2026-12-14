'use strict';
// Test the real self-contained file with synthetic answers in fresh isolated contexts.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const file = path.resolve(__dirname,'../books/oge-practice/index.html');
const origin='https://mathexam.space/books/oge-practice/';
async function fresh(browser,width,errors){
  const p=await browser.newPage({viewport:{width,height:740},serviceWorkers:'block'});
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(origin)?r.fulfill({path:file}):r.abort());
  await p.goto(origin+'?edition=75&t=67&p=29');
  return p;
}
async function allSteps(browser,width,errors){
  const p=await fresh(browser,width,errors);
  const result=await p.evaluate(()=>{
    let tasks=0,numbers=0,choices=0,mistakes=0,pictures=0;
    const check=(ok,message)=>{if(!ok)throw Error([innerWidth,active,record.i,guide?.pos,message].join(' / '));};
    const fits=()=>check(document.documentElement.scrollWidth<=innerWidth+1,'overflow');
    const $id=id=>document.getElementById(id);
    const panel=$id('walkPanel');
    for(const c of all){
      openCard(c.key,c.pages[0],true);
      for(let i=0;i<3;i++){
        tasks++;check(!done()&&record.i===i&&!$id('walk').hidden,'start');
        check(!record.help&&record.walkPos===undefined,'old position');
        $id('walk').click();check(!panel.hidden&&guide.steps.length>=2,'several steps');
        const total=guide.steps.length;
        for(let j=0;j<total;j++){
          check(guide.pos===j&&record.grades.length===i,'step changed the result');
          const s=guide.steps[j],fb=panel.querySelector('.walkFeedback');
          const next=panel.querySelector(':scope > button.primary');
          check(next.hidden&&panel.querySelector('h2').textContent,'step pending');
          fits();
          if(s.svg){
            pictures++;
            const svg=panel.querySelector('svg');
            check(svg&&svg.getBoundingClientRect().width>0,'no figure');
            for(const t of svg.querySelectorAll('text')){
              const b=t.getBoundingClientRect(),o=svg.getBoundingClientRect();
              check(b.left>=o.left-2&&b.right<=o.right+2&&b.top>=o.top-2&&b.bottom<=o.bottom+2,
                'clipped SVG '+t.textContent);
            }
          }
          if(s.numeric){
            numbers++;
            const field=$id('walkNumber'),f=field.form;
            check(field.labels.length===1&&field.inputMode==='decimal','numeric field');
            const submit=v=>{field.value=v;f.requestSubmit();};
            submit('5 9');check(next.hidden&&fb.textContent.includes('одно число'),'reject malformed number');
            const wrong=Object.entries(s.wrong);check(wrong.length>0,'missing diagnosis');
            for(const [v,m] of wrong){
              submit(v.replace('.',','));
              check(decimal(v)!==decimal(String(s.answer))&&next.hidden&&fb.textContent.includes(m.replace(/(\d+)\/(\d+)/g,'$1$2').slice(0,7)),'wrong number '+v+' '+fb.textContent);
              mistakes++;fits();
            }
            submit(String(s.answer).replace('.',',').replace('-','−'));
            check(field.readOnly,'accepted entry');
          }else{
            choices++;
            const buttons=Array.from(panel.querySelectorAll('.walkChoices button'));
            check(new Set(s.options).size===3&&buttons.length===3,'distinct choices');
            for(let k=0;k<3;k++)if(k!==s.answer){
              buttons[k].click();
              check(next.hidden&&s.hints[k]&&fb.textContent.length>10,'wrong choice');mistakes++;fits();
            }
            buttons[s.answer].click();
          }
          check(!next.hidden&&fb.textContent.startsWith('Верно.')&&fb.textContent.length>12,'explanation');
          fits();next.click();
          if(j+1<total)check(read(active).walkPos===j+1,'saved next step');
        }
        check(panel.hidden&&!done()&&document.activeElement===$id('answer'),'return to original field');
        $id('answer').value=item().answer;
        $id('form').requestSubmit();
        check(done()&&record.grades[i]==='guided'&&read(active).walkPos===undefined,'assisted score');
        fits();
        if(i<2)$id('next').click();
        else{
          check(!$id('course').hidden&&$id('course').href.includes('mathexam.space/'),'no continuation');
          if(c.key!=='d01')check(!$id('follow').hidden&&data.has(nextSkills[c.key])&&nextSkills[c.key]!==c.key,'unknown topic');
        }
      }
    }
    return {tasks,numbers,choices,mistakes,pictures};
  });
  assert.equal(result.tasks,228);
  assert(result.numbers>=370&&result.choices>=190&&result.mistakes>=1000);
  await p.close();return result;
}
async function flow(browser,width,errors){
  const p=await fresh(browser,width,errors);
  await p.locator('#walk').press('Enter');
  await p.locator('#walkNumber').fill('3');
  await p.locator('#walkNumber').press('Enter');
  assert.match(await p.locator('.walkFeedback').innerText(),/Попробуй/);
  await p.locator('#walkNumber').fill('8,0');
  await p.locator('#walkNumber').press('Enter');
  await p.getByRole('button',{name:'Следующий шаг →',exact:true}).press('Enter');
  await p.reload();
  assert.match(await p.locator('#walk').innerText(),/шага 2/);
  await p.locator('#walk').press('Enter');
  assert.match(await p.locator('.walkMeta').innerText(),/Шаг 2/);
  await p.locator('#walkNumber').fill('3');
  await p.locator('#walkNumber').press('Enter');
  await p.getByRole('button',{name:'Записать свой ответ'}).press('Enter');
  await p.locator('#answer').fill('9');
  await p.locator('#answer').press('Enter');
  await p.locator('#next').press('Enter');
  await p.locator('#answer').fill('15');
  await p.locator('#answer').press('Enter');
  assert.deepEqual(await p.evaluate(()=>read('67').grades),['guided','solo']);
  await p.reload();assert.deepEqual(await p.evaluate(()=>read('67').grades),['guided','solo']);
  await p.goto(origin+'?edition=75&t=52');
  await p.locator('#answer').fill('42');
  await p.locator('#answer').press('Enter');
  assert(await p.locator('#feedback').isVisible());
  await p.locator('#walk').click();
  assert(await p.locator('#feedback').isHidden());
  await p.locator('#answer').fill('2 5');
  await p.locator('#answer').press('Enter');
  assert(await p.locator('#feedback').isVisible());
  assert.match(await p.locator('#feedback').innerText(),/одно число/);
  assert(await p.locator('#walkPanel').isHidden());
  await p.locator('#walk').click();
  assert(await p.locator('#walkPanel').isVisible());
  await p.goto(origin+'?edition=75&t=40&p=31');
  assert.equal(await p.evaluate(()=>active),'roots');
  await p.goto(origin+'?edition=75&t=40&p=11');
  assert.equal(await p.evaluate(()=>active),'40');
  await p.evaluate(()=>{localStorage.setItem(storage+'67',JSON.stringify({i:1,help:true,matched:false,fail:0,grades:['solo'],walkPos:9999}));});
  await p.goto(origin+'?edition=75&t=67&p=29');
  await p.locator('#walk').click();
  assert.match(await p.locator('.walkMeta').innerText(),/Шаг 1/);
  assert.deepEqual(await p.evaluate(()=>read('67').grades),['solo']);
  // If both topics appear on the printed page, keep its exact return.
  // When the following topic is elsewhere, use only its own printed pages.
  for(const edition of [75,79]){
    for(const [id,page,target,expected] of [['14',9,'41',9],['47',12,'44',12],['d10',11,'d05',11],['04',25,'06',23],['01',4,'17',null]]){
      await p.evaluate(key=>{
        localStorage.setItem(storage+key,JSON.stringify({i:2,help:false,matched:false,fail:0,grades:['solo','solo','solo']}));
      },id);
      await p.goto(origin+'?edition='+edition+'&t='+id+'&p='+page);
      await p.locator('#follow').click();
      const url=new URL(p.url()),back=new URL(await p.locator('#back').getAttribute('href'));
      for(const u of [url,back]){
        assert.equal(u.searchParams.get('edition'),String(edition));
        assert.equal(u.searchParams.get('p'),expected===null?null:String(expected),id+' → '+target);
      }
      assert.equal(url.searchParams.get('t'),target);
    }
  }
  await p.close();
}
(async()=>{
  const browser=await chromium.launch(),errors=[];
  try{
    for(const width of [320,390,1280]){
      await flow(browser,width,errors);
      console.log(width,await allSteps(browser,width,errors));
    }
    assert.deepEqual(errors,[]);
    console.log('OGE_READER_STEPS_OK');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
