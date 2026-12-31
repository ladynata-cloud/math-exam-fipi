'use strict';
// Run from the repository root with Playwright and Chromium.
// CHROMIUM_PATH may point to a system Chromium instead of the bundled one.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const origin='http://127.0.0.1:3111';
const url=origin+'/trainers/symmetry-6.html';
const errors=[];
const storage='mathexam-symmetry-6-v1';
async function open(browser,width,deny=false,context=null){
 const ctx=context||await browser.newContext({viewport:{width,height:width<385?640:850},reducedMotion:'reduce'});
 const page=await ctx.newPage();
 page.setDefaultTimeout(12000);
 page.on('pageerror',err=>errors.push(err.message));
 // Static files only. No live requests, personal data or shared storage.
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),path=u.pathname.slice(1);
  if(u.origin!==origin||!['trainers/symmetry-6.html','favicon.ico','assets/book-continue.js'].includes(path)&&!path.startsWith('assets/assistant/'))return route.abort();
  if(!fs.existsSync(path))return route.fulfill({status:404});
  return route.fulfill({path});
 });
 await page.addInitScript(deny=>{
  if(deny)Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled')}});
  window.events=[];
  window.addEventListener('symmetry-progress',e=>window.events.push(e.detail));
  window.print=()=>{};
 },deny);
 return page;
}
async function tap(page,point,field='#field'){
 const grid=page.locator(field);
 await grid.scrollIntoViewIfNeeded();
 const [x,y]=await grid.evaluate((el,[i,j])=>{
  const p=new DOMPoint(30+40*i,30+40*j).matrixTransform(el.getScreenCTM());
  return [p.x,p.y];
 },point);
 await page.mouse.click(x,y);
}
const read=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storage);
async function submit(page,point){
 await tap(page,point);
 await page.click('#check');
}
async function verifyFlow(browser,width){
 const page=await open(browser,width);
 await page.goto(url+'?book=test#task-2');
 assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://mathexam.space/trainers/symmetry-6.html');
 assert.equal(await page.locator('meta[name=robots][content*=noindex]').count(),0);
 assert.equal(await page.locator('#info h2').innerText(),'Треугольник и ось');
 assert.equal(await page.locator('#field .source').evaluate(el=>getComputedStyle(el).animationName),'none');
 assert(await page.isDisabled('#check'));
 await submit(page,[3,6]);
 assert.match(await page.innerText('#step'),/вертикали/);
 await page.click('#step .hint');
 assert.match(await page.innerText('#step'),/1 клетку вниз/);
 await tap(page,[2,6]);
 await page.reload();
 assert.deepEqual((await read(page)).drafts[1].pick,[2,6]);
 assert.equal(await page.locator('#field circle[r="13"]').count(),1);
 await page.click('#check');
 await page.click('#advance');
 await submit(page,[5,9]);
 await page.click('#advance');
 await submit(page,[10,6]);
 assert.match(await page.innerText('#step'),/сгиба/);
 await submit(page,[10,5]);
 assert.match(await page.textContent('#field'),/C = C′/);
 assert.equal((await read(page)).ns[1],3);
 await page.getByText('Повторить',{exact:true}).click();
 assert.equal((await read(page)).repeats[1].help,1);
 await page.getByText('Короткий урок',{exact:true}).click();
 await page.locator('#modal .item').nth(1).click();
 assert.equal(page.url(),url+'?book=test#task-5');
 assert.equal(await page.locator('#info h2').innerText(),'Точка и центр O');
 await page.locator('.options button').first().click();
 await page.reload();
 assert.equal(await page.locator('[aria-pressed=true]').count(),1);
 await page.click('#check');
 assert.equal((await read(page)).ns[4],1);
 await page.click('#advance');
 await submit(page,[5,5]);
 assert.match(await page.innerText('#step'),/отметил центр/);
 await submit(page,[8,7]);
 await page.click('#advance');
 await submit(page,[6,5]);
 assert.match(await page.innerText('#step'),/центр/);
 await submit(page,[5,5]);
 assert.match(await page.textContent('#field'),/O = O′/);
 await page.click('#advance');
 assert.equal(await page.locator('#info h2').innerText(),'Треугольник и центр O');
 for(const [j,point] of [[11,7],[8,8],[7,4]].entries()){
  if(j)await page.click('#advance');
  await submit(page,point);
 }
 assert.equal((await read(page)).ns[5],3);
 await page.locator('[aria-label="Следующее задание"]').press('Enter');
 assert.equal(page.url(),url+'?book=test#task-7');
 await page.locator('[aria-label="Предыдущее задание"]').press('Enter');
 assert.equal(page.url(),url+'?book=test#task-6');
 await page.goto(url+'?book=test#task-9');
 await submit(page,[10,1]);
 assert.match(await page.innerText('#step'),/На одной ли горизонтали лежат A и A′\?/);
 await page.click('#independent');
 assert(await page.isDisabled('#submitDrawing'));
 // For the first source polyline the axis passes through column x=6.
 const A=[8,2],B=[10,4],C=[7,6],D=[10,8];
 for(const pt of [A,C])await tap(page,pt,'#sketch');
 await page.reload();
 assert(await page.isVisible('#sketch'));
 assert.deepEqual((await read(page)).drawings.v.points,[A,C]);
 for(const pt of [B,D])await tap(page,pt,'#sketch');
 await page.click('#submitDrawing');
 assert.match(await page.innerText('#sketchNote'),/Есть ли звено AC/);
 assert.equal((await read(page)).records,undefined);
 await page.click('#practice .hint');
 assert.match(await page.innerText('#sketchNote'),/перпендикуляр из B/);
 await page.click('#practice .hint');
 assert.equal(await page.locator('#sketch text').count(),9);
 for(let i=0;i<3;i++)await page.click('#undoPoint');
 for(const pt of [B,C,D])await tap(page,pt,'#sketch');
 await page.click('#submitDrawing');
 assert.match(await page.innerText('#sketchNote'),/После разбора/);
 await page.click('#nextDrawing');
 // Enter the second polyline in reverse, entirely with the keyboard.
 let x=6,y=5;
 for(const [i,j] of [[10,9],[8,6],[10,3],[7,1]]){
  while(x!==i){await page.keyboard.press(i>x?'ArrowRight':'ArrowLeft');x+=Math.sign(i-x)}
  while(y!==j){await page.keyboard.press(j>y?'ArrowDown':'ArrowUp');y+=Math.sign(j-y)}
  await page.keyboard.press('Enter');
 }
 await page.click('#submitDrawing');
 assert.match(await page.innerText('#sketchNote'),/Самостоятельно/);
 await page.clock.setFixedTime(new Date(Date.now()+49*3600000));
 await page.click('#nextDrawing');
 assert.match(await page.innerText('#practice'),/отпечаток/);
 for(const pt of [[7,2],[10,5],[8,6],[10,8]])await tap(page,pt,'#sketch');
 await page.click('#submitDrawing');
 const records=(await read(page)).records;
 assert(!records['v-0'].clean&&records['v-0'].corrected&&records['v-0'].help===2);
 assert(records['v-1'].clean&&!records['v-1'].delayed);
 assert(records['v-2'].clean&&records['v-2'].delayed&&records['v-2'].transfer);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
  document.querySelector('#practice').scrollWidth<=document.querySelector('#practice').clientWidth));
 await page.keyboard.press('Escape');
 await page.getByText('Мой результат',{exact:true}).click();
 const report=await page.innerText('#modal');
 for(const label of ['Показан ответ','После исправления','Самостоятельно','Подтвердил через время','Применил в новой ситуации'])assert(report.includes(label),label);
 await page.keyboard.press('Escape');
 await page.click('#independent');
 await page.goto(url+'?book=test#task-6');
 assert.equal(await page.isVisible('#practice'),false);
 assert.equal(await page.locator('#info h2').innerText(),'Треугольник и центр O');
 assert(await page.evaluate(()=>window.events.every(e=>Object.keys(e).join()==='task')&&window.events.at(-1).task===6));
 await page.emulateMedia({media:'print'});
 for(const key of [false,true]){
  await page.evaluate(key=>worksheet(key),key);
  assert(!await page.isVisible('main'));
  assert.equal(await page.locator('#paper .sketch').count(),2);
  assert.equal(await page.locator('#paper text').filter({hasText:'′'}).count(),key?8:0);
  const pdf=await page.pdf({preferCSSPageSize:true});
  assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,1);
 }
 await page.close();
 console.log('Verified width',width);
}
async function verifySegment(browser,width){
 const page=await open(browser,width);
 await page.goto(url+'?book=test#task-2');
 await page.getByText('Короткий урок',{exact:true}).click();
 await page.locator('#modal .item').filter({hasText:'Исправь ошибку'}).click();
 assert.equal(page.url(),url+'?book=test#task-33');
 // K is one row above A′, already at the correct distance from the axis.
 assert.equal(await page.locator('#field circle[cx="430"][cy="70"]').count(),1);
 const marks='#field line[stroke="#192947"]';
 assert.equal(await page.locator(marks).count(),0);
 await page.locator('.options button').nth(1).click();
 await page.click('#check');
 assert.match(await page.innerText('#step'),/прямой угол/);
 await page.locator('.options button').first().click();
 await page.click('#check');
 await page.click('#advance');
 await submit(page,[10,1]);
 assert.match(await page.innerText('#step'),/Расстояние до оси верное.*горизонтали/);
 await page.locator('#field').press('ArrowDown');
 await page.keyboard.press('Enter');
 assert.match(await page.innerText('#step'),/на одну строку выше/);
 assert.equal(await page.locator(marks).count(),2);
 assert.equal((await read(page)).ns[32],2);
 await page.getByText('Отразить отрезок',{exact:true}).click();
 assert.match(await page.innerText('#practice'),/отрезок A′B′.*горизонтальной/);
 const square='#practice .sketch line[stroke="#192947"]';
 assert.equal(await page.locator(square).count(),0);
 await tap(page,[2,8],'#sketch');
 assert(await page.isDisabled('#submitDrawing'));
 await tap(page,[9,6],'#sketch');
 await page.click('#submitDrawing');
 assert.match(await page.innerText('#sketchNote'),/B′.*сгибе/);
 await page.click('#undoPoint');
 await page.click('#practice .hint');
 assert.match(await page.innerText('#sketchNote'),/линии сгиба/);
 assert.equal(await page.locator(square).count(),0);
 await page.reload();
 assert.deepEqual((await read(page)).drawings.segment.points,[[2,8]]);
 assert.match(await page.innerText('#penLabel'),/1 из 2/);
 for(const key of ['ArrowRight','ArrowRight','ArrowRight','Enter','Enter'])await page.keyboard.press(key);
 assert.match(await page.textContent('#practice .sketch'),/B = B′/);
 assert.equal(await page.locator(square).count(),2);
 assert.equal(await page.locator(square+'[x1="110"][y1="214"][x2="126"][y2="214"]').count(),1);
 assert.equal(await page.locator(square+'[x1="126"][y1="214"][x2="126"][y2="230"]').count(),1);
 await page.click('#nextDrawing');
 // Starting at the fixed endpoint must work too.
 for(const point of [[9,5],[4,2]])await tap(page,point,'#sketch');
 await page.click('#submitDrawing');
 const {ns,records}=await read(page);
 assert.equal(ns[32],2);
 assert(!records['segment-0'].clean&&records['segment-0'].corrected&&records['segment-0'].help===1);
 assert(records['segment-1'].clean);
 assert(await page.evaluate(()=>document.querySelector('#practice').scrollWidth<=document.querySelector('#practice').clientWidth));
 await page.close();
 console.log('Verified error correction and independent segment at width',width);
}
async function verifyTabs(browser){
 const a=await open(browser,390),b=await open(browser,390,false,a.context());
 await a.goto(url+'#task-2');
 await b.goto(url+'#task-5');
 await submit(a,[2,6]);
 await a.click('#advance');
 await tap(a,[5,9]);
 await a.click('#independent');
 await tap(a,[3,7],'#sketch');
 await a.click('#practice .hint');
 await b.locator('.options button').first().click();
 const saved=await read(b);
 assert.equal(saved.ns[1],1);
 assert.deepEqual(saved.drafts[1].pick,[5,9]);
 assert.deepEqual(saved.drawings.h.points,[[3,7]]);
 assert.equal(saved.drawings.h.help,1);
 await b.goto(url+'?book=test#task-2');
 assert.equal(await b.locator('#practice').isVisible(),false);
 await b.goto(url+'?book=test&resume=1#task-2');
 assert(await b.locator('#practice').isVisible());
 assert.match(await b.innerText('#penLabel'),/1 из 4/);
 await b.click('#practice .hint');
 await a.waitForFunction(()=>work.help===2);
 for(const pt of [[5,9],[7,6],[9,9]])await tap(a,pt,'#sketch');
 await a.click('#submitDrawing');
 assert.equal((await read(a)).records['h-0'].clean,false);
 await a.context().close();
 console.log('Verified concurrent tabs and explicit links');
}
async function verifyVariants(browser){
 const page=await open(browser,390);
 await page.goto(url+'#task-1');
 const seen=new Set();
 for(const [task,type] of [[1,'v'],[2,'h'],[5,'o'],[33,'h']]){
  await page.goto(url+'#task-'+task);
  await page.click('#independent');
  for(let n=0;n<8;n++){
   const src=await page.locator('#sketch circle[fill="#3959cd"]').evaluateAll(dots=>dots.map(dot=>[(dot.cx.baseVal.value-30)/40,(dot.cy.baseVal.value-30)/40]));
   assert.equal(src.length,task===33?2:4);
   if(task===33)assert(src[0][1]!==5&&src[1][1]===5);
   // Derive the target by extending each position through the perpendicular
   // foot or center. Only read the rendered source vertices.
   const target=src.map(([x,y])=>[type==='h'?x:12-x,type==='v'?y:10-y]);
   seen.add(JSON.stringify([src,target]));
   const count=await page.evaluate(target=>{
    const permutations=ps=>ps.length?ps.flatMap((p,j)=>permutations(ps.filter((_,k)=>k!==j)).map(rest=>[p,...rest])):[[]];
    let accepted=0;
    for(const order of permutations(target)){
     work.points=order;
     if(!drawingError())accepted++;
    }
    work.points=[];checkDrawing();
    if(work.done)throw Error('Empty construction accepted');
    drawingHint();drawingHint();
    target.forEach(drawPoint);checkDrawing();
    if(!work.done||!work.help)throw Error('Missing completed construction');
    return accepted;
   },target);
   assert.equal(count,2,'Only the two traversals of a path are valid');
   await page.click('#nextDrawing');
  }
  await page.keyboard.press('Escape');
 }
 assert.equal(seen.size,32);
 const denied=await open(browser,320,true);
 await denied.goto(url+'#task-6');
 assert.match(await denied.innerText('#storage'),/до закрытия/);
 await submit(denied,[11,7]);
 await denied.click('#advance');
 await denied.click('#independent');
 await tap(denied,[8,8],'#sketch');
 assert.match(await denied.innerText('#penLabel'),/1 из 4/);
 assert.equal(await denied.evaluate(()=>window.events.length),0);
 await denied.close();
 const saved=await read(page);
 // A same-origin frame can see storage, but the trainer must not use it.
 await page.evaluate(url=>{
  const frame=document.createElement('iframe');
  frame.src=url+'#task-5';document.body.append(frame);
 },url);
 const iframe=page.frameLocator('iframe').last();
 assert.match(await iframe.locator('#storage').innerText(),/отключены/);
 assert.equal(await iframe.locator('#progress span').textContent(),'0 / 48');
 await iframe.locator('.options button').first().click();
 await iframe.locator('#check').click();
 assert.deepEqual(await read(page),saved);
 await page.goto(url+'?room=test#task-2');
 assert.match(await page.innerText('#storage'),/отключены/);
 assert.equal(await page.evaluate(()=>window.events.length),0);
 await submit(page,[2,6]);
 assert.deepEqual(await read(page),saved);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const width of [320,1280])await verifySegment(browser,width);
  await verifyTabs(browser);
  for(const width of [320,390,768,1280])await verifyFlow(browser,width);
  await verifyVariants(browser);
  assert.deepEqual(errors,[]);
  console.log('SYMMETRY_6_BROWSER_OK · 4 widths · 32 drawings · 592 paths · keyboard · print · storage');
 }finally{await browser.close()}
})().catch(err=>{console.error(err,errors);process.exitCode=1});
