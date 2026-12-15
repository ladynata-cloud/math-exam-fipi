'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');

// Use each trainer's own prototype builder. The regular hint, answer, drawing,
// return control and shared state APIs remain mounted throughout each check.
const cases={
 15:[['external','adjacent','Внутренний',0]],
 16:[['Spr','triangleIncircle','периметра',4],['cyclTrap','cyclicTrap','противоположные',0],['chordDist','chord','катет',0],['twoTan','tangentAngle','касательным',2]],
 17:[['trapRect','rightTrap','прямых угла',2],['rhombHeightSegments','rhombSegments','косинус',1],['trapArea','area','полусуммы',2],['trapDiagAO','trapRatio','вертикальные',0]],
 18:[['circRatio','gridCircles','радиусов',0],['areaFig','gridCells','разрез',8],['tanA','gridTangent','перпендикуляр',1]]
};
function selectPrototype([n,key]){
 window.__planimetryKey=key;
 try{
  if(n===16)window.eval('trTask=build(window.__planimetryKey,SUBS[window.__planimetryKey].proto,{kind:"gen"});trDone=false;trAtt=2;renderTrain();');
  if(n===17)window.eval('CUR=build(window.__planimetryKey,S17[window.__planimetryKey].proto,{gen:true});renderTrain(false);');
  if(n===18)window.eval('TR.task=build(window.__planimetryKey,SUBS[window.__planimetryKey].proto,{});TR.done=false;TR.shown=false;drawTrain();');
 }finally{delete window.__planimetryKey;}
}
async function panAndInspect(host,label){
 const figure=host.locator('.ocg-figure-scroll');
 const overflow=await figure.evaluate(e=>e.scrollWidth>e.clientWidth+2);
 if(overflow){
  const right=host.locator('[data-geometry-pan="right"]');
  const left=host.locator('[data-geometry-pan="left"]');
  await right.click();
  assert.ok(await figure.evaluate(e=>e.scrollLeft>0),label+' pan right');
  await left.click();
  assert.ok(await figure.evaluate(e=>e.scrollLeft<=1),label+' pan left');
 }
 const faults=await host.locator('svg').evaluate(svg=>{
  const view=svg.viewBox.baseVal,scale=svg.getBoundingClientRect().width/view.width;
  return Array.from(svg.querySelectorAll('text')).filter(t=>{
   const box=t.getBBox();
   return parseFloat(getComputedStyle(t).fontSize)*scale<18||box.x<-1||box.y<-1||
    box.x+box.width>view.width+1||box.y+box.height>view.height+1;
  }).map(t=>t.textContent);
 });
 assert.deepEqual(faults,[],label+' clipped or undersized labels');
}
module.exports=async function checkOge(browser,origin,out){
 for(const width of [390,1366])for(const n of [15,16,17,18]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
   const route=n===15?'/oge/geometry/task-15-external-angle.html':'/trainers/oge-task'+n+'-'+({16:'circle',17:'quadrilaterals',18:'grid'})[n]+'.html';
   await page.goto(origin+route,{waitUntil:'domcontentloaded'});
   await page.locator('html[data-oge-geometry="ready"]').waitFor();
   for(const [key,kind,hint,marks] of cases[n]){
    const label='OGE '+n+' / '+key+' / '+width;
    if(n!==15)await page.evaluate(selectPrototype,[n,key]);
    const field=page.locator(n===15?'#ocg15-answer':n===18?'#ansIn':'#ans');
    const value=n===15?'142':'12,3';
    await field.fill(value);
    if(n===15){
     await field.press('Enter');
     assert.match(await page.locator('.ocg-feedback').innerText(),/внутренний угол/);
     await page.locator('#hintPanel > summary').click();
    }else{
     await page.locator('#courseHintToggle').click();
     assert.ok((await page.locator('.ocg-first-move').innerText()).includes(hint),label+' first move');
    }
    const lab=page.locator('[data-geometry-model]');
    assert.equal(await lab.getAttribute('data-geometry-model'),kind,label);
    await lab.locator(':scope > summary').click();
    const range=lab.locator(key==='trapArea'?'[data-geometry-control="shift"]':'input[type="range"]').first();
    const initial=n===15?null:await page.evaluate(()=>window.OgeGeometryDiscovery.captureState());
    await range.press(['trapArea','chordDist'].includes(key)?'Home':'End');
    const reading=await lab.locator('.ocg-reading').innerText();
    assert.ok(reading.length>20,label+' model explanation');
    if(n===15)assert.ok(reading.includes(hint),label);
    assert.doesNotMatch(reading,/NaN|Infinity|undefined/,label);
    assert.equal(await lab.locator('polyline.ocg-right').count(),marks,label+' right angles');
    if(key==='external')assert.match(reading,/20°/);
    if(key==='chordDist')assert.match(reading,/диаметром/);
    if(key==='trapRect')assert.doesNotMatch(reading,/Противоположные углы равны/);
    if(key==='trapArea')assert.equal(await lab.locator('line.ocg-dashed').count(),2,label+' extended base');
    if(key==='circRatio')assert.equal(await lab.locator('circle.ocg-circle').count(),2,label);
    await panAndInspect(lab,label);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,label+' page overflow');
    if(key===cases[n][0][0]||key==='trapArea'||key==='cyclTrap'){
     await lab.screenshot({path:path.join(out,'oge-'+n+'-'+key+'-'+width+'.png')});
    }
    if(initial){
     assert.equal(await page.evaluate(state=>window.OgeGeometryDiscovery.applyState(state),initial),true,label);
     assert.deepEqual(await page.evaluate(()=>window.OgeGeometryDiscovery.captureState()),initial,label+' restore');
    }
    await page.getByRole('button',{name:'Вернуться к моему ответу',exact:true}).click();
    assert.equal(await field.inputValue(),value,label+' preserved input');
    assert.ok(await field.evaluate(e=>e===document.activeElement),label+' answer focus');
    if(n===15){
     await field.fill('38');await field.press('Enter');
     assert.match(await page.locator('.ocg-feedback').innerText(),/Верно/);
    }
   }
   if(n===17){
    // Fresh task: changing the format is not a new attempt or a hint.
    await page.evaluate(selectPrototype,[17,'rhombHeightSegments']);
    const field=page.locator('#ans'),check=page.locator('#chk');
    const progress=()=>page.evaluate(()=>localStorage.getItem('mathExamCourseProgress.v1'));
    const before=await progress();
    for(const raw of ['−1717','1,717','1/717','17 17']){
     await field.fill(raw);
     if(raw.startsWith('−'))await field.press('Enter');else await check.click();
     assert.match(await page.locator('#fb').innerText(),/без пробелов/);
     assert.equal(await field.inputValue(),raw);
     assert.equal(await check.isEnabled(),true);
     assert.equal(await progress(),before);
    }
    await field.fill('1717');await field.press('Enter');
    assert.match(await page.locator('#fb').innerText(),/Верно/);
    assert.equal(await check.isDisabled(),true);
   }
   assert.deepEqual(errors,[],route);
  }finally{await page.close();}
 }
};
