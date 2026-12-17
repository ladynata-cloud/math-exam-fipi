'use strict';
// Start a static server at the repo root, then run this file with
// OGE24_BASE=http://127.0.0.1:8080 and optional CHROMIUM_EXECUTABLE_PATH.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=new URL(process.env.OGE24_BASE||'http://127.0.0.1:8080').origin;
const url=origin+'/trainers/oge-task24-proofs.html';
const captures=process.env.OGE24_SHOTS;
const cases={
  14:{labels:'ABIJ',squares:[0,0,0,0,1],steps:['IA = IB','JA = JB','равноудалены','единственная прямая'],
    hints:['IA и IB','JA и JB','удалённые от A и B','проходит через I и J'],traps:['Сравни расстояния','из данных о радиусах']},
  15:{labels:'MNPQT',squares:[0,2,2,2,2],steps:['PM ⊥ MN','вертикальные','PT / TQ','Диаметры'],
    hints:['касательной MN','углы PTM и QTN','PM соответствует QN','радиусов к диаметрам'],traps:['В каких точках MN касается окружностей','Каким признаком']},
  18:{labels:'ABCDEFO',squares:[0,0,0,0,4],steps:['центр O','BE = CF','делятся пополам','прямоугольник'],
    hints:['BE и CF через центр O','диаметры одной окружности','Обведи BCEF','два факта о диагоналях BCEF'],traps:['лучи BA и BF','свойство BE и CF']},
  19:{labels:'ABCDEFO',squares:[0,0,0,1,1],steps:['AD — диаметр','Вершина B','Вписанный угол','ABD прямоугольный'],
    hints:['хорда, проходящая через центр O','окружность через A и D','лучи BA и BD','вид треугольника ABD'],traps:['лучи BD и BC','точку проходит AD']},
  20:{labels:'ABCDEF',squares:[0,0,0,0,1],steps:['AB = BC','∠BCA','∠BCD','∠ACD'],
    hints:['треугольник ABC','вычти угол B','между сторонами CB и CD','части BCA'],traps:['вычесть угол BCA','сумму углов треугольника ABC']}
};
const reasons={
  perpbis:['равенство расстояний','до двух точек A и B','свойство IA и IB','лежат I и J'],
  tang:['линии встречаются в M','касается окружности в точке M','общих точек у MN','образуют угол PMT'],
  aa:['два угла при T','две пары пропорциональных','три отношения сторон','увеличить треугольник'],
  rectdiag:['оба свойства диагоналей BE и CF','перпендикулярности диагоналей мало','условие о длинах','четырёх сторон'],
  diam:['вершина угла ABD','Общее правило верно','сходятся лучи BA и BD','у прямой BA'],
  isoc_ang:['равенство сторон треугольника ABC','продолжения сторон','Почему его можно разделить','углов BAC и BCA'],
  hexang:['Угол BCD расположен','среди лучей CB и CD','вершина угла BCD','равных углов']
};
const button=(type,index)=>'#view .pool button[onclick="pickCard({type:\''+type+'\',i:'+index+'})"]';
// These cards are already justified by the givens, even when chosen first.
// For t14 and t19 the first two facts may swap, for t20 the third is independent.
const independent={14:1,19:1,20:2};
const clean=t=>t.replace(/[\s/]/g,'');
const text=async e=>clean(await e.innerText());
async function checkFigure(svg,n,step,where){
  const view=await svg.evaluate(el=>{
    const labels=Array.from(el.querySelectorAll('text')),box=el.getBoundingClientRect();
    return {
      labels:labels.map(x=>x.textContent).sort().join(''),
      clipped:labels.filter(x=>{
        const b=x.getBoundingClientRect();
        return b.left<box.left-1||b.top<box.top-1||b.bottom>box.bottom+1||b.right>box.right+1;
      }).map(x=>x.textContent),
      marks:el.querySelectorAll('polyline').length,
      arcs:el.querySelectorAll('path').length,
      overflow:document.documentElement.scrollWidth-innerWidth,
      scene:el.innerHTML
    };
  });
  const label='t'+n+' step '+step+' '+where;
  assert.equal(view.labels,cases[n].labels,label);
  assert.equal(view.marks,cases[n].squares[step],label);
  assert.equal(view.arcs,n===20&&step>0&&step<4?1:n===15&&step===2?2:0,label);
  assert.deepEqual(view.clipped,[],label);
  assert(view.overflow<=1,label);
  return view.scene;
}
async function checkStep(page,n,step,width){
  const drawing=page.locator('#view .figbox svg');
  const scene=await checkFigure(drawing,n,step-1,'before error');
  assert.equal(await page.evaluate(()=>ST.placed),step-1);
  if(captures&&width===320&&step===1)await drawing.screenshot({path:captures+'/t'+n+'-0.png'});
  const toggle=page.locator('#courseHintToggle');
  if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
  const panel=page.locator('#courseHintPanel');
  const prompt=panel.locator('p').first();
  const question=await text(prompt);
  assert(question.includes(clean(cases[n].hints[step-1])),'question t'+n+' step '+step+' '+question);
  assert.doesNotMatch(question,/90°|120°|30°|⟂|⊥|ACD=/);
  assert.equal(await page.locator('.hintglow').count(),0);
  if(step<4){
    const early=independent[n]===step?step+1:step;
    await page.locator(button('s',early)).click();
    assert.equal(await page.evaluate(()=>ST.err),1);
    assert.equal(await page.evaluate(()=>ST.placed),step-1);
    assert((await text(page.locator('.diag.show'))).includes(question));
    assert.equal(await checkFigure(drawing,n,step-1,'early card'),scene);
  }
  for(const [index,phrase] of cases[n].traps.entries()){
    if(index===0)await toggle.click();
    const wrong=page.locator(button('x',index));
    await wrong.click();
    if(index===0)await toggle.click();
    const message=wrong.locator('.dmsg');
    const diagnosis=await text(message);
    assert(diagnosis.includes(clean(phrase)),'t'+n+' wrong card '+index+' '+diagnosis);
    assert.doesNotMatch(diagnosis,/90°|120°|30°|⊥/);
    assert(await message.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16));
    assert(clean(await page.locator('#live').textContent()).endsWith(diagnosis.slice(1)));
    assert.equal(await text(prompt),question);
    assert.equal(await checkFigure(drawing,n,step-1,'after error'),scene);
  }
  // The native explicit highlight is a separate action from placing a card.
  assert.equal(await page.locator('.hintglow').count(),0);
  assert.equal(await page.evaluate(()=>ST.hints),0);
  assert.equal(await text(panel.locator('[onclick="useHint()"]')),clean('Подсветить верную карточку'));
  await panel.locator('[onclick="useHint()"]').click();
  assert.equal(await page.evaluate(()=>ST.hints),1);
  const eligible=page.locator(button('s',step-1));
  assert.equal(await page.locator('.pool .hintglow').count(),1);
  assert(await eligible.evaluate(el=>el.classList.contains('hintglow')));
  assert((await text(eligible)).includes(clean(cases[n].steps[step-1])));
  assert.equal(await checkFigure(drawing,n,step-1,'after highlight'),scene);
  assert.equal(await page.evaluate(()=>ST.placed),step-1);
  await eligible.click();
  const after=await checkFigure(drawing,n,step,'accepted');
  assert.notEqual(after,scene);
  if(captures&&width===320)await drawing.screenshot({path:captures+'/t'+n+'-'+step+'.png'});
  const reasons=page.locator('.chain .ocp-step-reason');
  const last=reasons.nth(step-1);
  await last.locator(':scope > summary').click();
  assert.equal(await checkFigure(last.locator('svg'),n,step,'reason'),after);
  assert.equal(await page.evaluate(()=>ST.placed),step);
  assert.equal(await page.locator('.ocp-writing textarea').inputValue(),'Черновик t'+n);
  // Reopen past arguments after the entire proof. The current step must never
  // retroactively put a square in an earlier drawing.
  if(step===4){
    assert.equal(await page.evaluate(()=>ST.results.at(-1).self),true);
    for(let i=0;i<3;i++){
      const reason=reasons.nth(i);
      await reason.locator(':scope > summary').click();
      await checkFigure(reason.locator('svg'),n,i+1,'revisited');
    }
    await page.locator('button[onclick="trainThis()"]').click();
    await checkFigure(drawing,n,0,'training');
    await page.locator(button('s',0)).click();
    await checkFigure(drawing,n,1,'training accepted');
    await page.locator('button[onclick="restartTask()"]').click();
    await checkFigure(drawing,n,0,'restarted');
  }
}
async function checkIndependent(page,n){
  const first=independent[n];
  if(first===undefined)return;
  await page.evaluate(n=>startStudy('t'+n),n);
  await page.locator(button('s',first)).click();
  assert.deepEqual(await page.evaluate(()=>[ST.order,ST.err]),[[first],0]);
  const drawing=await checkFigure(page.locator('#view .figbox svg'),n,first+1,'independent card');
  const reason=page.locator('.chain .ocp-step-reason');
  await reason.locator(':scope > summary').click();
  assert.equal(await checkFigure(reason.locator('svg'),n,first+1,'independent reason'),drawing);
  for(const i of [0,1,2,3].filter(i=>i!==first))await page.locator(button('s',i)).click();
  assert.deepEqual(await page.evaluate(()=>[ST.placed,ST.err,ST.solvedNow]),[4,0,true]);
}
async function checkJustification(page,n){
  await page.evaluate(n=>{startStudy('t'+n);ST.mode='justify';renderTask();},n);
  const drawing=page.locator('#view .figbox svg');
  for(let i=0;i<4;i++){
    await page.locator(button('s',i)).click();
    if(await page.locator('.justpool').count()){
      const [key,wrong,right]=await page.evaluate(()=>{
        const key=curTask().steps[ST.awaitJust].jc;
        return [key,JUSTBANK[key].no.map(t=>ST.justPool.findIndex(row=>row.txt===t)),ST.justPool.findIndex(row=>row.ok)];
      });
      await checkFigure(drawing,n,i,'awaiting reason');
      const toggle=page.locator('#courseHintToggle');
      if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
      const question=page.locator('#courseHintPanel p').first();
      assert((await text(question)).includes(clean(reasons[key][0])));
      assert.equal(wrong.length,3);
      for(const [index,choice] of wrong.entries()){
        const chip=page.locator('.justpool .jchip').nth(choice);
        await chip.click();
        const diagnosis=await text(chip.locator('.jx'));
        assert(diagnosis.includes(clean(reasons[key][index+1])),key+' '+index+' '+diagnosis);
        assert.equal(clean(await page.locator('#live').textContent()),diagnosis);
        assert((await text(question)).includes(clean(reasons[key][0])));
        assert.equal(await page.locator('.hintglow').count(),0);
        await checkFigure(drawing,n,i,'wrong reason');
      }
      await page.locator('#courseHintPanel button[onclick="useHint()"]').click();
      assert(await page.locator('.justpool .jchip').nth(right).evaluate(el=>el.classList.contains('hintglow')));
      await checkFigure(drawing,n,i,'highlighted reason');
      await page.locator('.justpool .jchip').nth(right).click();
    }
    await checkFigure(drawing,n,i+1,'reason accepted');
  }
}
async function checkExam(page,n){
  await page.evaluate(n=>{startStudy('t'+n);ST.mode='exam';renderTask();},n);
  for(let i=0;i<2;i++){
    const wrong=page.locator(button('x',i));
    await wrong.click();
    assert.equal(await text(wrong.locator('.dmsg')),clean('✗ Эта карточка не подходит.'));
    assert.equal(await page.locator('#courseHintPanel,#courseHintToggle,.hintglow').count(),0);
    await checkFigure(page.locator('#view .figbox svg'),n,0,'exam');
    assert.equal(await page.evaluate(()=>ST.hints),0);
  }
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try{
    for(const width of [320,390,1280]){
      const page=await browser.newPage({viewport:{width,height:880},reducedMotion:'reduce'}),errors=[];
      try{
        page.setDefaultTimeout(12000);
        page.on('pageerror',error=>errors.push(error.message));
        await page.route('**/*',r=>new URL(r.request().url()).origin===origin&&r.request().method()==='GET'?r.continue():r.abort());
        await page.goto(url);
        for(const n of Object.keys(cases).map(Number)){
          for(let step=1;step<=4;step++){
            await page.evaluate(({n,step})=>{
              startStudy('t'+n);
              for(let i=0;i<step-1;i++)pickCard({type:'s',i});
            },{n,step});
            const writing=page.locator('.ocp-writing');
            await writing.locator(':scope > summary').click();
            await writing.locator('textarea').fill('Черновик t'+n);
            await writing.locator(':scope > summary').click();
            await checkStep(page,n,step,width);
          }
          await checkIndependent(page,n);
          await checkJustification(page,n);
          await checkExam(page,n);
          console.log('PASS task 24',width,'t'+n);
        }
        assert.deepEqual(errors,[]);
      }finally{await page.close();}
    }
    console.log('OGE24_PROOF_ANGLES_BROWSER_OK');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
