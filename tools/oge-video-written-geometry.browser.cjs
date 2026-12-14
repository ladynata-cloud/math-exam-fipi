'use strict';
// Run with a local HTTP server in the repository root, e.g.
// OGE_WRITTEN_BASE=http://127.0.0.1:8080 node tools/oge-video-written-geometry.browser.cjs
// Synthetic attempts, no accounts, no state changes outside this fresh context.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const cases=require('../trainers/oge-video-geometry.js').writtenCases;
const origin=new URL(process.env.OGE_WRITTEN_BASE||'http://127.0.0.1:8080').origin;
const paths={23:'oge-task23-geometry-calculations.html',24:'oge-task24-proofs.html',25:'oge-task25-geometry.html'};
const native={23:'.train-host .q-text',24:'#view .givens',25:'#panel-train .cond'};
const written='#oge-geometry-steps';
const action=name=>'[data-ovm-action="written-'+name+'"]';
const shots=process.env.OGE_WRITTEN_SCREEN_DIR;
const localOnly=p=>p.route('**/*',r=>new URL(r.request().url()).origin===origin&&r.request().method()==='GET'?r.continue():r.abort());
// Each row has a correct response, one likely error, its meaning, and what
// to do in the current drawing. A final check must not contain the last two.
const probes={
  23:[
    ['AH','AD','сторона ромба','отрезков длиной 5 и 8'],
    ['13','3','разность частей','Собери DC'],
    ['ДА','DH','примыкает к прямому углу','квадратик у H'],
    ['144','105','HC лежит за пределами','13² = AH² + 5²'],
    ['12','144','квадрат высоты','даёт 144'],
    ['156','78','площади треугольника','всю сторону DC'],
    ['255','15','15 — высота','DH = 8 и HC = 9'],
    ['6','9']
  ],
  24:[
    ['BD','AC','другую пару','обоих треугольников'],
    ['∠АДВ','CDA','делит этот угол','к D'],
    ['DB','AD','AD длиннее BD','6 и 9'],
    ['DA','BD','Диагональ общая','угла BDA'],
    ['4/6','3/2','поменяй','Сократи дробь'],
    ['ADB','BDA','порядку CBD','в середине'],
    ['ABD','BDA','соответствие B и A','диагонали длиной 12'],
    ['12','144']
  ],
  25:[
    ['AD','AE','нет отметок','на BC середину'],
    ['△BDA','ABC','перпендикулярна AC','лучи угла ABC'],
    ['6','12','весь отрезок AD','AD = 12'],
    ['2','1','AB = BC','вместо BD'],
    ['2','1/2','числителем стал EC','предыдущем шаге'],
    ['36','72','Высота к BE','именно из A'],
    ['108','72','EC вдвое больше','площадь 36'],
    ['9','4,5','Перед делением','половина 108'],
    ['117','45','разность квадратов','AP = 6 и BP = 9'],
    ['405','135','Коэффициент 3','AP = 6 и PE = 3'],
    ['192','64','площадь △ABE','AD = 16'],
    ['468','405']
  ]
};
const storage=p=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.startsWith('mathExam.oge.videoModels.v1.written.'))));
const pick=(p,a)=>p.locator(action(a)).click();
const text=async locator=>(await locator.innerText()).replace(/\s+/g,' ').trim();
// Stacked fractions are rendered using separate numerator and denominator spans.
const plain=s=>s.replace(/\s|\//g,'');
const focus={
  23:['DH HC','DC','AH DH','AD DH','AH','DC AH','DH HC'],
  24:['BC AD','BD','BD DA','BD','CB BD DA','BD','BD'],
  25:['BD DC','BA BC','AD','BD DC','BE','BE','AE EC','AD','AP BP','AP PE','AD']
};
async function verifyGuide(scene,expected){
  const result=await scene.evaluate(svg=>{
    const names=[...svg.querySelectorAll('text[data-vertex]')].map(el=>el.dataset);
    return [...svg.querySelectorAll('.ovm-guide line')].map(line=>[1,2].map(k=>{
      const vertex=names.find(el=>el.px===line.getAttribute('x'+k)&&el.py===line.getAttribute('y'+k));
      return vertex?.vertex||'?';
    }).join('')).join(' ');
  });
  assert.equal(result,expected);
}
async function drawing(p,n,frame,variant=0){
  const info=await p.locator(written+' .ovm-walk-grid svg').evaluate(svg=>{
    const labels=Array.from(svg.querySelectorAll('text')).map(t=>[t.textContent,t.getBoundingClientRect()]);
    const box=svg.getBoundingClientRect();
    return {
      overflow:document.documentElement.scrollWidth-innerWidth,
      clipped:labels.filter(([,b])=>b.left<box.left-1||b.right>box.right+1||b.top<box.top-1||b.bottom>box.bottom+1),
      clippedControls:[...svg.closest('section').querySelectorAll('button,input,a')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length,
      labels:labels.map(([s])=>s).sort(),
      lines:svg.querySelectorAll('polyline').length,
      squares:[...svg.querySelectorAll('polyline')].filter(el=>el.points.numberOfItems===3).length,
      arcs:svg.querySelectorAll('path').length,
      polygons:svg.querySelectorAll('polygon').length
    };
  });
  assert(info.overflow<=1);assert.deepEqual(info.clipped,[]);assert(!info.clippedControls);
  const labels=[...({23:'ABCDH',24:'ABCD',25:'ABCDE'})[n]];
  if(n===23){
    if(variant!==2)labels.push(...(variant?['8','9']:['5','8']));
    if(frame>=1||variant===2)labels.push(['13','17','15'][variant]);
    if(frame>=4)labels.push(['12','15','12'][variant]);
    assert.equal(info.polygons,1+Number(frame>=2)+Number(frame>=5));
  }
  if(n===24){
    labels.push(...[['4','9'],['9','16'],['8','18']][variant]);
    if(frame>=0)labels.push(variant===2&&frame===0?'?':['6','12','12'][variant]);
    assert.equal(info.arcs,frame>=1?2:0);assert.equal(info.polygons,frame===5?3:1);
  }
  if(n===25){
    if(frame>=0)labels.push('P');
    assert.equal(info.arcs,2,'two halves of angle ABC');
    assert(info.lines>=5,'bisector and equal marks on BD, DC');
  }
  assert.deepEqual(info.labels,labels.sort());
  assert.equal(info.squares,n===24||frame<0?0:1);
}
async function startedTask(p,n,url){
  // Use a real native first step. 23 retains the chosen method, 24 the
  // placed proof card, and 25 the value typed into its current calculation.
  if(n===23){
    await p.locator('#courseHintPanel [data-guided-start]').click();
    await p.locator('.step-recog .choice-btn').first().click();
    await p.locator('.step-recog .fb').waitFor({state:'visible'});
  }else if(n===24){
    await p.locator('#courseHintPanel [onclick="hintPlace()"]').click();
    await p.locator('.chain .ctext').first().waitFor({state:'visible'});
  }else{
    await p.locator('#courseHintPanel [data-board-action="tr-hint"]').click();
    for(let i=0;i<10&&!await p.locator('#gAsk').count();i++)await p.locator('#courseHintPanel [data-act=g-next]').click();
    await p.locator('#gAsk').fill('7,25');
  }
  await p.locator(action('from-hint')).waitFor({state:'visible'});
  const capture=async()=>({
    problem:await text(p.locator(native[n])),
    step:await text(p.locator(({23:'.ladder',24:'.chain',25:'.gsteps'})[n]).first()),
    answer:n===25?await p.locator('#gAsk').inputValue():'',
    draft:await p.locator('.ocp-writing textarea').inputValue(),
    progress:await storage(p)
  });
  const before=await capture();
  assert(before.problem&&before.step&&before.draft);
  if(n===25)assert.equal(before.answer,'7,25');
  for(const route of ['button','hash']){
    if(route==='button')await pick(p,'from-hint');
    else await p.goto(url+written);
    await drawing(p,n,-1);
    await p.locator(written+' input').fill(probes[n][0][1]);
    await pick(p,'check');await pick(p,'hint');await pick(p,'return');
    assert.deepEqual(await capture(),before,'preserve the native first step, task and progress for '+route);
    assert.equal(p.url(),url,'preserve native parameters after closing a deep link');
    assert(await p.locator(native[n]).evaluate(el=>el===document.activeElement));
  }
}
async function withoutStorage(browser,n){
  const page=await browser.newPage({viewport:{width:320,height:780}});
  try{
    await localOnly(page);
    await page.addInitScript(()=>{
      const save=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key.startsWith('mathExam.oge.videoModels.v1.written.'))throw new DOMException('test quota','QuotaExceededError');
        return save.call(this,key,value);
      };
    });
    await page.goto(origin+'/trainers/'+paths[n]);
    const before=await storage(page);
    await page.locator('[data-ovm-open]').click();
    await pick(page,'open');await pick(page,'hint');await pick(page,'reveal');
    const panel=page.locator(written);
    assert((await text(panel)).includes('Браузер не сохраняет шаги'));
    assert((await text(panel.locator('.ovm-result'))).includes('Ответ из разбора'));
    await pick(page,'retry');
    const type=letter=>panel.getByRole('button',{name:letter,exact:true}).press('Enter');
    const [a,b]=probes[n][0][0];
    await type(b);await panel.getByRole('button',{name:'Стереть последнюю букву'}).press('Enter');
    await type(b);await pick(page,'close');await pick(page,'open');
    assert.equal(await panel.locator('input').inputValue(),b,'do not discard a partially entered retry');
    await type(a);await pick(page,'check');
    assert((await text(panel.locator('.ovm-result'))).includes('при повторе после разбора'));
    await pick(page,'close');await pick(page,'open');
    assert((await text(panel.locator('.ovm-phase'))).includes('Шаг 2'));
    await pick(page,'back');
    assert((await text(panel.locator('.ovm-phase'))).includes('Шаг 1'));
    assert.deepEqual(await storage(page),before);
  }finally{await page.close();}
}
async function runCase(browser,n,width){
  const errors=[],context=await browser.newContext({viewport:{width,height:880},reducedMotion:'reduce'});
  try{
    const p=await context.newPage();
    p.setDefaultTimeout(15000);
    p.on('pageerror',e=>errors.push(e.message));
    await localOnly(p);
    const url=origin+'/trainers/'+paths[n]+(width===390?'?from=book':''), panel=p.locator(written),input=panel.locator('input');
    await p.goto(url);
    assert.equal(await text(p.locator('#oge-video-models')),'Разобраться на модели');
    assert.equal(await panel.locator('svg').count(),0);
    const condition=await text(p.locator(native[n]));
    await p.locator('.ocp-writing > summary').click();
    await p.locator('.ocp-writing textarea').fill('Подготовлена запись к задаче '+n);
    await p.locator('#courseHintToggle').click();
    const before=await storage(p);
    await pick(p,'from-hint');
    await drawing(p,n,-1);
    await pick(p,'return');
    assert.equal(await text(p.locator(native[n])),condition);
    assert.equal(await p.locator('.ocp-writing textarea').inputValue(),'Подготовлена запись к задаче '+n);
    assert.deepEqual(await storage(p),before);
    if(width===390)await startedTask(p,n,url);
    await p.goto(url+written);
    await panel.waitFor({state:'visible'});
    assert(await panel.evaluate(el=>Math.abs(el.getBoundingClientRect().top)<48),'fragment must land on the worked example');
    const list=probes[n], steps=list.length-2;
    for(const [i,[correct,wrong,why,help]] of list.entries()){
      const variant=i>=steps?i-steps+1:0, control=variant===2;
      const feedback=panel.locator('.ovm-feedback');
      const prefix=n+' / '+width+' / '+i;
      const snapshot=await storage(p);
      const item=i<steps?cases[n].steps[i]:cases[n].practice[i-steps];
      const scene=panel.locator('.ovm-walk-grid svg');
      await drawing(p,n,variant?0:i-1,variant);
      await verifyGuide(scene,'');
      if(i===0) {
        await input.fill('<img>');await pick(p,'check');
        assert.equal(await panel.locator('img').count(),0);
      }
      if(width===320&&!control){
        for(const [trial,message] of Object.entries(item.traps)){
          if(trial===wrong.replace(',','.'))continue;
          await input.fill(trial);await pick(p,'check');
          assert.equal(plain(await text(feedback)),plain(message),prefix+' '+trial);
          await pick(p,'hint');
          assert.equal(plain(await text(feedback)),plain(item.hint),prefix);
          assert.equal(await input.inputValue(),trial);
          await verifyGuide(scene,focus[n][i]);
          await drawing(p,n,variant?0:i-1,variant);
        }
      }
      await input.fill(wrong);await pick(p,'check');
      assert.equal(await input.inputValue(),wrong,prefix);
      if(control){
        assert.equal(await panel.locator(action('hint')+','+action('reveal')).count(),0);
        assert.equal(await text(feedback),'Ответ пока не совпадает. Ещё раз проверь свою запись.');
        await verifyGuide(scene,'');
      }else{
        const feedbackText=await text(feedback);
        assert(feedbackText.toLowerCase().includes(why.toLowerCase()),prefix+' '+feedbackText);
        assert.equal(plain(feedbackText),plain(item.traps[wrong.replace(',','.')]),prefix);
        await pick(p,'hint');
        const hint=await text(feedback);
        assert(hint.includes(help),prefix+' '+hint);
        assert.equal(plain(hint),plain(item.hint),prefix);
        assert.equal(await input.inputValue(),wrong);
        await verifyGuide(scene,focus[n][i]);
        assert(await feedback.evaluate(el=>el.getBoundingClientRect().bottom<innerHeight-70),prefix+' hint must clear floating help');
        if(shots&&width===320)await panel.screenshot({path:shots+'/'+n+'-'+i+'-hint.png'});
      }
      await drawing(p,n,variant?0:i-1,variant);
      if(i===0){
        await input.fill('');
        const chars=await scene.locator('[data-vertex]').evaluateAll(a=>a.map(x=>x.dataset.vertex));
        for(const symbol of correct)await scene.locator('.ovm-point').nth(chars.indexOf(symbol)).click();
        assert.equal(await input.inputValue(),correct);
        assert.equal(await scene.locator('.picked').count(),2);
      }else await input.fill(correct);
      await input.press('Enter');
      await panel.locator('.ovm-result').waitFor();
      await drawing(p,n,variant?steps-1:i,variant);
      await verifyGuide(scene,'');
      assert.deepEqual(await storage(p),snapshot,'native progress must remain untouched');
      if(i===0){
        await p.reload();await panel.waitFor({state:'visible'});
        assert((await text(panel.locator('.ovm-phase'))).includes('Шаг 2'));
        continue;
      }
      if(i===steps-1){
        await pick(p,'alt');
        assert((await text(panel.locator('.ovm-worked'))).includes(cases[n].alternative.slice(0,24)));
        if(n===25)assert.equal(await panel.locator('.ovm-worked svg text[data-vertex=Q]').count(),1);
      }
      if(control)assert.equal(plain(await text(feedback)),plain('Вернёмся к предыдущей попытке. '+item.traps[wrong]));
      if(!control)await pick(p,'next');
    }
    for(const [trial,diagnosis] of Object.entries(cases[n].practice[1].traps)){
      await pick(p,'retry');assert.equal(await input.inputValue(),'');
      await input.fill(trial);await pick(p,'check');
      assert.equal(await text(panel.locator('.ovm-feedback')),'Ответ пока не совпадает. Ещё раз проверь свою запись.');
      await pick(p,'skip');
      assert((await text(panel.locator('.ovm-result'))).includes('из разбора'));
      assert.equal(plain(await text(panel.locator('.ovm-feedback'))),plain(diagnosis));
    }
    // The student's last answer supersedes the earlier diagnosed mistake,
    // both on a normal submission and when opening the solution directly.
    for(const checked of [true,false]){
      await pick(p,'retry');await input.fill(list.at(-1)[1]);await pick(p,'check');
      await input.fill('777');if(checked)await pick(p,'check');
      await pick(p,'skip');
      assert.equal(await panel.locator('.ovm-feedback').count(),0,'stale diagnosis');
    }
    await pick(p,'retry');await input.fill(list.at(-1)[1]);await pick(p,'check');
    await input.fill('777');await pick(p,'check');await input.fill(list.at(-1)[0]);await pick(p,'check');
    assert.equal(await panel.locator('.ovm-feedback').count(),0,'old diagnosis on correction');
    await pick(p,'retry');await input.fill(list.at(-1)[0]);await pick(p,'check');
    assert((await text(panel.locator('.ovm-result'))).includes('при повторе после разбора'));
    assert.equal(await panel.locator('.ovm-feedback').count(),0);
    await panel.locator('.ovm-follow').click();
    if(n===25)await p.locator('#area-workshop').waitFor();
    else await p.locator(written+' h2').filter({hasText:'№'+(n+1)}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS',n,width,steps,'worked steps, practice, unaided check, next destination');
  }finally{await context.close();}
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.OGE_VIDEO_CHROMIUM});
  try{
    for(const width of [320,390,1280])for(const n of [23,24,25])await runCase(browser,n,width);
    for(const n of [23,24,25])await withoutStorage(browser,n);
    for(const n of [23,24,25])for(const query of ['board=1','mirror=1','mode=exam','managed=1']){
      const page=await browser.newPage();
      try{
        await localOnly(page);
        await page.goto(origin+'/trainers/'+paths[n]+'?'+query+written);
        assert.equal(await page.locator(written).count(),0);
        assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('videoModels.v1.written.')).length),0);
      }finally{await page.close();}
    }
    console.log('OGE_WRITTEN_GEOMETRY_BROWSER_OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
