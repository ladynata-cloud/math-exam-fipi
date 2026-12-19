'use strict';
// Local sources only. Replay wrong intermediate results, equivalent forms,
// the return to a lesson and independent checks of the new problems.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),origin='https://mathexam.space';
async function run(browser,width){
  const page=await browser.newPage({viewport:{width,height:820}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    const f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    return u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)?route.fulfill({path:f}):route.abort();
  });
  const go=async url=>{
    await page.goto(origin+url);
    assert.deepEqual(errors,[]);
  };
  const submit=async (v,sel='#answer')=>{
    const input=page.locator(sel);
    await input.fill(String(v));
    await input.press('Enter');
    assert.deepEqual(errors,[]);
  };
  const check=async re=>assert.match(await page.locator('body').innerText(),re);
  const next=()=>page.locator('[data-cmd=next]').first().click();
  const workshop=(g,k)=>go('/school/index.html?course=vilenkin'+g+'#lesson/v'+g+'f-'+k);
  await workshop(5,'fraction-same-add');
  await submit('16');await check(/сложил знаменатели/);
  const den=page.locator('[data-v5-param=ad]');
  assert.equal(await page.locator('[data-v5-param=bd]').count(),0);
  await den.fill('10');await den.dispatchEvent('change');
  await check(/3\s+10\s*\+\s*2\s+10/);
  await page.reload();await check(/3\s+10\s*\+\s*2\s+10/);
  await submit('8');await next();await submit('12');await next();await submit('3/2');
  await workshop(6,'ratio-split');
  assert.equal(await page.locator('#v6-one').inputValue(),'1');
  await submit('5');await check(/в одной доле/);
  await submit('4');await check(/долей на одной полоске/);
  await submit('6');await next();await submit('6');await check(/число долей/);
  await submit('5');await next();await submit('10');await check(/второй ученик/);
  await submit('20');await check(/Сопоставь результат|Верно/);
  await workshop(6,'subtract-negative');
  await check(/Отдельный пример/);
  assert.doesNotMatch(await page.locator('.v6-lab').innerText(),/5 \+ \(−4\)/);
  await submit('1');await check(/итог всего примера/);
  await submit('5');await next();await submit('-4-5');await check(/сумм/);
  await submit('(−4) + (+5)');await next();await submit('-1');await check(/модуль больше/);await submit('1');await check(/Сопоставь результат|Верно/);
  await go('/school/makarychev8/#lesson/p01');
  await submit('2','#final-answer');await check(/Числитель 3 − 1 найден верно/);
  await submit('3/4','#final-answer');await check(/вычесть из 3/);
  await submit('0,5','#final-answer');await check(/Верно|верно|Правильно|решена/);
  for(const [id,answer] of [['g6/p21','240'],['g5/p29','6'],['g6/p10','7/24'],['g7/p23','−6'],
      ['g8/p18','26'],['g8/p20','9'],['g9/p7','5'],['u4.1','2/5']]){
    const senior=id.startsWith('u');
    await go('/school/'+(senior?'nikolsky11':'merzlyak')+'/#'+id);
    await page.locator('#answer').waitFor();
    if(id==='g9/p7'){
      const slider=page.locator('#lab input');
      await slider.fill('2');await check(/Деление не определено/);
      await slider.fill('5');await check(/Выход функции равен 8/);
    }
    const before=await page.evaluate(id=>{
      const g=id[0]==='u'?11:+id[1],t=(window.MathExamNikolsky||window.MathExamMerzlyak)[g].topics
        .find(x=>g===11?x.code===id.slice(1):x.n===+id.split('p')[1]);
      return t.steps.map(s=>s[1]);
    },id);
    for(const [i,x] of before.entries()){
      if(id==='g6/p21'&&i===1){
        await submit('0,25');await check(/Доля найдена/);
        await submit('1/4');await check(/Снова получилось/);
      }
      if(id==='g6/p21'&&i===2){await submit('5');await check(/На столько человек/);}
      await submit(x);await page.locator('#next').click();
    }
    const saved=()=>page.evaluate(()=>JSON.stringify(localStorage));
    const first=await saved();
    await page.locator('#follow-up summary').click();
    const reviewFeedback=page.locator('#follow-up [role=status]');
    await submit('1/0','#review-number');
    assert.match(await reviewFeedback.innerText(),/ненулевым знаменателем/);
    await submit('-123','#review-number');
    assert.doesNotMatch(await reviewFeedback.innerText(),/ненулевым знаменателем|Сверь первый ход|ответ верный/);
    assert.ok((await reviewFeedback.innerText()).length>8);
    const [intermediate,equal,firstCue,another,secondCue,checkCue]={
      'g5/p29':['30','60/2',/в одном метре/,'6,4',/на остаток/,/32 отметки/],
      'g6/p10':['17/24','34/48',/до целого/,'5/8',/оба раза/,/Сложи свой ответ/],
      'g6/p21':['1200','2400/2',/прежняя цена/,'192',/новой цены/,/Прибавь свой ответ/],
      'g7/p23':['−9','-18/2',/между данными/,'-1,5',/единичный шаг/,/два шага/],
      'g8/p18':['25','50/2',/нижняя граница/,'16',/наибольшая/,/кружок/],
      'g8/p20':['3','6/2',/коэффициент c/,'36',/квадрат коэффициента/,/Раскрой скобки/],
      'g9/p7':['2','4/2',/за один шаг/,'6',/знаменатель/,/второго шага/],
      'u4.1':['6','12/2',/мгновенная скорость/,'6,8',/средняя скорость/,/предел/]
    }[id];
    for(const [x,cue] of [[intermediate,firstCue],[equal,checkCue],[another,secondCue]]){
      await submit(x,'#review-number');
      assert.match(await reviewFeedback.innerText(),cue,id);
      assert.equal(await saved(),first);
    }
    await submit(answer,'#review-number');
    await check(/После исправления ответ верный/);
    assert.equal(await saved(),first);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,id);
    await page.reload();await page.locator('#repeat').waitFor();
    assert.equal(await page.locator('#follow-up').getAttribute('open'),null);
  }
  await go('/ege-baza/percent/');
  await page.locator('#guess').click();
  for(const [value,match] of [['12,5',/В условии это проценты/],['1/8',/Доля найдена/],['0,125',/одинаковых групп/],['10',/Верно/]]){
    await submit(value,'#number');
    assert.match(await page.locator('#feedback').innerText(),match);
  }
  // Follow every guided decision with an error first. The explanation is
  // reserved for a correct response or an explicit request.
  const totals=await page.evaluate(()=>{
    const $=s=>document.querySelector(s),click=s=>$(s).click();
    const send=(task,value)=>{
      if(task.options)click('[data-choice="'+value+'"]');
      else{
        const input=$('#number');
        input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
      }
      click('#submit');
    };
    const tryBeforeSolution=task=>{
      send(task,task.options?(task.a+1)%task.options.length:'-836');
      const text=$('#feedback').textContent;
      if(!task.tryHint||!text.includes(task.tryHint)||text.includes(task.why))throw Error(task.q+' / '+text);
      send(task,task.a);
    };
    click('[data-route=lessons]');
    let steps=0;
    for(const [i,l] of PercentData.lessons.entries()){
      const menu=$('#lessonSelect');menu.value=i;menu.dispatchEvent(new Event('change'));
      click('#resetLesson');
      for(const task of l.steps){tryBeforeSolution(task);steps++;}
      click('#transfer');tryBeforeSolution(l.transfer);
      if(!$('#feedback').textContent.startsWith('Верно'))throw Error(l.id);
      click('#back');
    }
    click('[data-route=clinic]');
    const positions=new Set();
    for(const task of PercentData.clinic){
      const ids=[...document.querySelectorAll('[data-choice]')].map(e=>Number(e.dataset.choice));
      positions.add(ids.indexOf(task.a));tryBeforeSolution(task);
      if(!$('#feedback').textContent.startsWith('Верно'))throw Error(task.q);
      click('#back');
    }
    return [steps,positions.size];
  });
  assert.deepEqual(totals,[require('../ege-baza/percent/data.js').lessons.reduce((n,t)=>n+t.steps.length,0),3]);
  await go('/ege-baza/work-rate/');
  const guess=async (choice,re)=>{
    await page.locator('[data-predict='+choice+']').click();
    assert.match(await page.locator('#prediction').innerText(),re);
  };
  await guess('second',/больше времени/);
  await guess('second',/1\/6.+1\/12/);
  await guess('equal',/6 ч и 12 ч/);
  await guess('first',/Верно/);
  await page.locator('#firstTime').fill('12');
  await page.locator('#firstTime').blur();
  await guess('first',/Оба тратят/);
  await guess('equal',/одинаковую часть/);
  // Distinct starts, the same full set of grade skills, and accurate
  // destinations at every printed point of the 2013 index.
  let previousIds;
  for(const [part,firstSkill] of [['101','m7f-common-factor'],['102','sec-powers'],['103','sec-line']]){
    await go('/school/index.html#book/source-'+part);
    const start=page.locator('[data-part-start]');
    await start.waitFor();
    assert.match(await start.innerText(),/Соответствие номерам учебника пока не проверено/);
    const first=start.locator('[data-cmd=learn]').first();
    assert.equal(await first.getAttribute('data-value'),firstSkill);
    const ids=await page.locator('#main .skill-row [data-cmd=learn]').evaluateAll(items=>items.map(e=>e.dataset.value).sort());
    assert.equal(new Set(ids).size,38);
    if(previousIds)assert.deepEqual(ids,previousIds);
    previousIds=ids;
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,part);
    await first.click();await page.locator('#answer').waitFor();
    assert.equal(new URL(page.url()).hash,'#lesson/'+firstSkill);
    await page.goBack();await start.waitFor();
  }
  await go('/school/index.html#book/source-78');
  await page.locator('[data-practice-origin]').first().waitFor();
  const sources=await page.locator('[data-practice-origin]').allTextContents();
  assert.equal(sources.length,43);
  assert.equal(sources.filter(x=>x.includes('Макарычев')).length,39);
  assert.match(sources[30],/Тюрин.*пункт 19/);
  assert.match(sources[39],/Тюрин.*пункт 5/);
  assert.match(sources[40],/Виленкин.*диаграмм/);
  assert.match(sources[42],/Тюрин.*пункт 15/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS method review',width);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try{for(const width of [320,1280])await run(browser,width);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
