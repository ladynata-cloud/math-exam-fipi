// PLAYWRIGHT_BROWSERS_PATH=... node tools/merzlyak-10-base/independent-practice.browser.cjs
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const address='https://geometry.test/stereo-course/merzlyak-10-base/';

// A known intermediate result, the correct result and a distinguishing word
// for the feedback on that intermediate result. Independent of the checker.
const cases={
 'ex-02-011':['4','3','плоскость'],
 'ex-02-019':['16','32','треугольника'],
 'ex-02-020':['20','5','увеличении'],
 'ex-03-032':['4:6','4:9','длин'],
 'ex-06-012-1':['64,8','20','умножении'],
 'ex-06-012-2':['18','6','расстояние'],
 'ex-06-033':['9','6','часть'],
 'ex-06-034':['2/3','3/2','OM'],
 'ex-07-013':['21','9','проекции'],
 'ex-07-039':['120','60','смежный'],
 'ex-07-040':['135','45','смежный'],
 'ex-16-002':['12','10','граней'],
 'ex-16-009':['144','12','квадрат'],
 'ex-16-010':['72','18','проекцию'],
 'ex-16-012':['30','60','граней'],
 'ex-16-013':['42','6','периметр'],
 'ex-16-016':['10','20','высота'],
 'ex-16-017':['40','160','одной'],
 'ex-16-018':['15','8','гипотенуза'],
 'ex-16-022':['81','9','квадрат'],
 'ex-16-023':['36','48','произведение'],
 'ex-16-024':['50','1250','гипотенуза'],
 'ex-16-028':['30','60','проекция'],
 'ex-16-029':['1','45','тангенс'],
 'ex-16-030':['8','7','вычитании'],
 'ex-16-031':['4','6','сторона'],
 'ex-16-037':['207','360','граней'],
 'ex-16-038':['26','15','третья'],
 'ex-16-040':['40','20','множителя'],
 'ex-17-004':['25','100','диагональ'],
 'ex-17-007':['49','7','квадрат'],
 'ex-17-016':['441','21','квадрат'],
 'ex-17-017':['5','17','корень'],
 'ex-17-020':['8','4','отрезка'],
 'ex-17-026':['6','2','боковое'],
 'ex-17-027':['32','64','треугольников'],
 'ex-17-028':['135','2','угол']
};
async function run(){
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({locale:'ru-RU',viewport:{width:320,height:860}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://geometry.test')return route.abort();
   const pathname=url.pathname+(url.pathname.endsWith('/')?'index.html':'');
   const file=path.resolve(root,'.'+pathname);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  await page.goto(address);
  await page.waitForSelector('[data-example]');
  assert.equal(await page.locator('.course-heading p').innerText(),'736 номеров · 989 карточек');
  const firstTask=page.locator('[data-example]');
  for(const state of ['initial','hover']){
   if(state==='hover')await firstTask.hover();
   const contrast=await firstTask.evaluate(button=>{
    const luminance=rgb=>rgb.match(/[0-9.]+/g).slice(0,3)
     .map(v=>Number(v)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
     .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const bg=luminance(getComputedStyle(button).backgroundColor);
    return Math.min(...[button,...button.querySelectorAll('span')].map(node=>{
     const ink=luminance(getComputedStyle(node).color);
     return (Math.max(ink,bg)+.05)/(Math.min(ink,bg)+.05);
    }));
   });
   assert(contrast>=4.5,'First problem button, '+state+': '+contrast);
  }
  await page.click('[data-example]');
  assert.equal(new URL(page.url()).hash,'#merz-ex-20-025');
  assert.doesNotMatch(await page.locator('main').innerText(),/пятиугольник|EPFMQ/i);
  const drawing=page.locator('[data-main-model] svg');
  for(const view of ['trace','trace','section']){
   await page.click('[data-step-hint]');
   assert.equal(await drawing.getAttribute('data-view'),view);
  }
  await page.goto(address);
  await page.click('[data-route-point="1"] [data-catalog-shortcut]');
  assert.equal(await page.locator('#catalog-search').inputValue(),'§ 1');
  assert.equal(await page.locator('[data-lesson]').count()>0,true);
  const counts=await page.evaluate(async matrix=>{
   const bundle=GeometryStepViews.prepare(await (await fetch('data/course.json')).json());
   const $=selector=>document.querySelector(selector);
   const verify=(ok,message)=>{if(!ok)throw Error(location.hash+' '+message);};
   function submit(value){
    $('#final-answer').value=value;
    $('#final-answer').dispatchEvent(new Event('input',{bubbles:true}));
    $('[data-final-form]').requestSubmit();
   }
   const counts={exact:0,manual:0};
   for(const lesson of bundle.lessons){
    const id=lesson.id;
    const saved=()=>JSON.parse(localStorage.getItem('mathExamTextbook.v1:'+bundle.catalog.book.id+':'+id+':r'+lesson.revision));
    if(lesson.answer.mode==='exact'){
     counts.exact++;
     verify(textbookApp.open(id),'cannot open task');
     const [wrong,right,word]=matrix[id];
     submit(wrong);
     verify(saved().firstAnswer===wrong&&!saved().assisted&&!saved().checked,'wrong answer credited or exposed help');
     verify(!$('[data-answer-hint]').hidden,'no diagnostic available');
     $('[data-answer-hint]').click();
     const diagnostic=$('[data-final-feedback]').textContent;
     verify(diagnostic.includes(word),diagnostic);
     verify(!$('[data-step]')&&!$('[data-main-help]').open,'solution revealed');
     submit(right);
     verify(saved().outcome==='assisted'&&saved().firstAnswer===wrong,'lost assistance or invalid correct answer');
    }else if(lesson.answer.prompt.includes('Ожидаемый вывод:')){
     counts.manual++;
     verify(textbookApp.open(id),'cannot open task');
     verify(!$('.textbook-goal')&&!$('label[for=final-answer]').textContent.includes('Ожидаемый вывод:'),'premature conclusion');
     verify($('[data-compare-conclusion]').hidden,'comparison before attempt');
     const previous=!!saved()?.assisted;
     submit('Проверю вывод по построению.');
     verify(saved().manualSaved&&!saved().checked&&saved().assisted===previous,'manual answer automatically credited');
     $('[data-compare-conclusion]').click();
     verify(!$('#reviewed-conclusion').hidden&&$('#reviewed-conclusion').textContent&&saved().assisted&&!saved().checked,'no comparison or false credit');
    }
   }
   return counts;
  },cases);
  assert.deepEqual(counts,{exact:Object.keys(cases).length,manual:160});
  assert.deepEqual(errors,[]);
  console.log('Merzlyak practice passed',counts);
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
