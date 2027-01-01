'use strict';
// Standalone browser check. Intercept every request, including registry reads.
// No listening service, credentials, production board or real classroom needed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const catalog=require('../trainers/board-picker-data.json').entries;
const atlas=require('../geometry-course/data/course.json').units;
const equations=require('../equations/data.js').lessons;
const registry=require('../board-server/trainer-registry').loadTrainerRegistry({env:{}}).publicPayload;
const origin='http://127.0.0.1:3113';
const board=origin+'/trainers/trainer-board.html';
const shots=process.env.BOARD_FILTER_SHOTS;

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],
  executablePath:process.env.BROWSER_EXECUTABLE_PATH||process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block'});
  const problems=[];
  let catalogError;
  page.on('pageerror',e=>problems.push(e.message));
  await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url());
   if(!['GET','HEAD'].includes(req.method())){problems.push(req.method()+' '+url.pathname);return route.abort();}
   if(url.pathname==='/api/trainer-registry')return route.fulfill({json:registry});
   if(url.origin!==origin)return route.abort();
   if(catalogError&&url.pathname==='/trainers/board-picker-data.json')return route.fulfill(catalogError);
   const file=path.resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  const loc=id=>page.locator('#'+id);
  const select=(id,value)=>loc('picker'+id).selectOption(String(value));
  const titles=()=>page.locator('.picker-item strong').allTextContents();
  const count=async()=>Number((await loc('pickerCount').textContent()).match(/\d+/)?.[0]||0);
  const open=()=>loc('chooseTrainer').click();
  const reset=()=>loc('pickerReset').click();
  const search=value=>loc('pickerSearch').fill(value);
  const reflow=async(name,width)=>{
   await page.setViewportSize({width,height:width<720?800:900});
   assert.ok(await loc('trainerPicker').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&
    el.getBoundingClientRect().width<=innerWidth+1&&
    el.querySelector('#pickerResults').scrollWidth<=el.querySelector('#pickerResults').clientWidth+1),name+' overflow at '+width);
   if(shots){
    fs.mkdirSync(shots,{recursive:true});
    await page.screenshot({path:path.join(shots,name+'-'+width+'.png')});
   }
  };
  await page.goto(board);
  await page.waitForFunction(()=>document.querySelector('#pickerGroup').options.length>30);
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,follow');
  await open();
  const all=await page.evaluate(rows=>new Set(rows.map(r=>window.BoardPicker.canonical(r.href))).size,catalog);
  assert.equal(await count(),all);
  const originalFrame=await loc('trainerFrame').getAttribute('src');
  assert.equal(await page.locator('#pickerSearch:focus').count(),1);
  await reflow('all',360);
  await select('Subject','geometry');
  await select('Grade',7);
  const seventh=await count();
  assert.ok(seventh>70);
  assert.deepEqual(await page.locator('#pickerBook option').allTextContents(),['Все учебники','Атанасян','Мерзляк','Погорелов']);
  await select('Group','Геометрия / 7 класс');
  const aliases=catalog.filter(row=>['Геометрия 7','Геометрия / 7 класс','7 класс · геометрия'].includes(row.group));
  const expected=await page.evaluate(rows=>[...new Map(rows.map(row=>[window.BoardPicker.canonical(row.href),row.title])).values()],aliases);
  assert.ok(expected.length>70);
  assert.equal(await count(),expected.length);
  assert.equal((await titles()).length,60);
  await loc('pickerMore').click();
  assert.deepEqual(await titles(),expected,'both geometry groups without repeated public URLs/wrappers');
  await search('Найди равные треугольники');
  assert.equal(await count(),2);
  assert.match((await titles())[0],/Первый признак/);
  assert.match((await titles())[1],/Второй признак/);
  await search('Смежные и вертикальные углы');
  assert.equal(await count(),2);
  assert.equal(await loc('pickerMore').isVisible(),false);
  assert.equal(await loc('pickerResults').evaluate(el=>el.scrollTop),0);
  assert.equal(await loc('trainerFrame').getAttribute('src'),originalFrame);
  await reflow('geometry',1366);
  await reflow('geometry',360);
  await page.locator('.picker-item').first().click();
  const chosen='geometry7-practice.html?activity=ch1-p6-t1-adjacent-vertical';
  await page.waitForFunction(needle=>document.querySelector('#trainerFrame').getAttribute('src').includes(needle),chosen);
  await open();
  await loc('pickerRecent').click();
  await select('Grade',7);
  await select('Subject','geometry');
  assert.equal(await count(),1);
  assert.match((await titles())[0],/Смежные и вертикальные углы/);
  await page.locator('.picker-item').click();
  assert.ok((await loc('trainerFrame').getAttribute('src')).includes(chosen));
  await open();
  await select('Group','recent');
  await loc('pickerRecent').click();
  assert.equal(await count(),all);

  // Textbook, grade and subject can be selected in any order.
  await select('Book','atanasyan');
  await select('Subject','geometry');
  await search('сечения по Атанасяну');
  assert.deepEqual(await titles(),catalog.filter(row=>/сечения по Атанасяну/i.test(row.title)).map(row=>row.title));
  await search('');
  await select('Group','Геометрия · Атанасян 7–9');
  for(const grade of [7,8,9]){
   await select('Grade',grade);
   const paths=atlas.filter(unit=>unit.grade===grade).map(unit=>'/geometry-course/atlas/'+unit.id+'.html');
   assert.deepEqual(await titles(),catalog.filter(row=>paths.includes(row.href)).map(row=>row.title));
  }
  await select('Grade',7);
  await select('Book','merzlyak');
  assert.equal(await loc('pickerGroup').inputValue(),'');
  assert.ok((await titles()).every(title=>title.includes('Мерзляк')));
  await select('Grade',8);
  await select('Subject','algebra');
  assert.equal(await loc('pickerBook').inputValue(),'merzlyak');
  assert.deepEqual(await titles(),['Мерзляк · алгебра 8 · пять самопроверок']);
  await select('Grade',6);
  assert.equal(await loc('pickerBook').inputValue(),'');
  await select('Subject','math');
  await select('Book','peterson');
  assert.equal(await count(),3);
  await select('Grade',5);
  assert.equal(await count(),1);
  await select('Grade',7);
  await select('Subject','algebra');
  await select('Group','Уравнения 2–9');
  for(let grade=2;grade<=9;grade++){
   await select('Grade',grade);
   const keys=equations.filter(e=>e.level.includes(String(grade))).map(e=>'/equations/#'+e.id);
   assert.deepEqual(await titles(),catalog.filter(row=>keys.includes(row.href)).map(row=>row.title));
  }
  await search('здесь точно нет такого урока');
  assert.equal(await count(),0);
  assert.equal(await loc('pickerMore').isVisible(),false);
  await reset();
  assert.equal(await count(),all);
  await page.locator('[data-course-picker="Виленкин · 6 класс"]').click();
  assert.equal(await count(),catalog.filter(row=>row.group==='Виленкин · 6 класс').length);
  await loc('pickerMore').click();
  assert.equal((await titles()).length,120);
  await reset();
  await select('Grade',9);
  await select('Subject','algebra');
  await select('Book','makarychev');
  await search('Сдвиги');
  assert.equal(await count(),1);
  const before=await titles();
  // Long trial labels do not change active filters or the current board.
  await page.locator('[data-picker-text]').evaluateAll(elements=>{
   for(const el of elements)el.textContent='Очень длинная пробная подпись для выбора по учебной программе';
  });
  await reflow('long',360);
  assert.deepEqual(await titles(),before);
  assert.equal(await loc('pickerBook').inputValue(),'makarychev');
  assert.ok((await loc('trainerFrame').getAttribute('src')).includes(chosen));
  await page.keyboard.press('Escape');
  assert.equal(await loc('trainerPicker').isVisible(),false);

  let quickList;
  for(const response of [{status:503},{json:{entries:[{}]}}]){
   catalogError=response;
   await page.goto(board);
   await open();
   await loc('pickerNotice').waitFor({state:'visible'});
   assert.match(await loc('pickerNotice').innerText(),/Полный каталог недоступен/);
   assert.ok(await count()>0);
   if(quickList)assert.deepEqual(await titles(),quickList);
   else quickList=await titles();
   await select('Subject','geometry');
   assert.ok(await count()>0);
   assert.equal(await loc('pickerNotice').isVisible(),true);
  }
  await page.goto(board+'?role=student');
  assert.equal(await loc('chooseTrainer').isVisible(),false);
  assert.deepEqual(problems,[]);
  console.log('BOARD_PICKER_FILTERS_OK',JSON.stringify({all,seventh,geometry:expected.length,aliases:aliases.length,atlas:atlas.length,equations:equations.length}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
