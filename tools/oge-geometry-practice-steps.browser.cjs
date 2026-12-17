// Exercise the production pages and their real generators without contacting
// any service. The expected answers are derived independently of the cards.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://mathexam.space';
const route = n => origin + '/trainers/oge-task' + n + '-' +
  ({15:'triangles', 16:'circle', 17:'quadrilaterals', 18:'grid'})[n] + '.html';
const minor = [100, 100/2, (360-100)/2, 2*34];
const area = [4+8, (4+8)/2, 6*3, (3+8)*4/2];
const mid = [4+8, (4+8)/2, (3+8)/2];
const rhomb = [2*4, 8*6, 8*6/2, 10*4/2];
const dist = [4, 3, 4**2+3**2, Math.hypot(8,6)];
const diag = [25,25+85,110,180-35-80];
const cases = {
  16:{
    insCen:minor, diamsPair:[180-116,64/2,180-2*29], mnDiam:[180/2,90-40,50,90-54],
    chordDist:[90,5**2-3**2,2*Math.sqrt(25-9),2*Math.sqrt(169-25)],
    chordsX:[3*8,24/4,3*12/4],
    tanExt:[3+2,90,Math.sqrt(25-9),Math.sqrt((5+8)**2-5**2)]
  },
  17:{
    rhombHeightSegments:[14/2,14-7,'99'], rhombAreaDiag:rhomb,
    trapArea:area, trapMid:mid, trapMidSeg:[12,6,8/2,3/2],
    trapDiagFindC:diag, trapDiagBS:diag, rectDiagAngle:[30,180-60,60,180-110],
    parTriCBE:[6,4,6*4,24/2,12/2,40/4],
    parTrapDAEC:[6,4,6*4,24/2,12/2,40*3/4]
  },
  18:{
    areaRhomb:rhomb, areaTrap:area, midTrap:mid, dist, midBC:[4/2,2/2,4**2+3**2,Math.hypot(8,6)],
    tanA:[4,3,3/4,6/4], areaTri:[6,4,6*4,24/2,5*3/2], areaPar:[6,4,6*4,5*3],
    leg:[4,3,Math.max(6,8)], rhombDiag:[2*4,2*2,Math.max(2*2,2*3)],
    midTri:[8,8/2,9/2], segCmp:[2,6,6/2,6/4],
    areaFig:[7*5,2*2,1*3,5+5+6+6+6,3+6+6+5+5],
    circRatio:[1**2+1**2,2**2+2**2,8/2,5/2],
    segAB:[6-2,9*(6-2)/6,8*(6-3)/6]
  }
};

// One authentic wrong response at each stage, what it means and a check
// that the hint points at this step. The last item has feedback only after
// an attempt. No solution or hint is available on the first independent try.
const base = [
  [7,'вертикальных линий','от A вправо до B'],
  [5,'горизонтальных линий','перпендикуляру от C'],
  [12,'половины параллелограмма','AB длиной 6']
];
const triangle = [...base,[24,'вся площадь','Раздели 24']];
const portion = [...triangle,[12,'треугольника ABC','площадь ABC пополам']];
const trapezoid = [[6,'полусумма','BC и AD'],[12,'сумма оснований','сумму 12']];
const cells = [[5,'вертикальных линий','до вертикали через B'],[4,'по горизонтали','от H вверх']];
const errorsAtStep = {
  insCen:[[50,'вершине на окружности','углом 100°'],[100,'мера дуги AB','100° пополам'],[50,'вершине C','360°'],[17,'половина вписанного угла']],
  diamsPair:[[58,'половина ∠AOD','116°'],[64,'центральный угол AOB','64° пополам'],[58,'угол AOB']],
  mnDiam:[[180,'полуокружности AB','180°'],[140,'сумма углов','40°'],[40,'угол NBA','дугу NB'],[54,'данный угол NBA']],
  chordDist:[[180,'развёрнутый угол','лучом MA'],[34,'сумма 5²','из 5²'],[4,'половина хорды','Удвой'],[12,'половина хорды']],
  chordsX:[[11,'сумма длин','длиной 3'],[24,'произведение AP','Раздели 24'],[36,'произведение AP']],
  tanExt:[[1,'разность расстояний','AC и CB'],[180,'противоположные лучи','BT — касательная'],[16,'квадрат длины','3² из 5²'],[13,'гипотенуза AB']],
  trapDiagFindC:[[155,'смежный','секущей AC'],[60,'разность углов','25° и данные 85°'],[70,'основании AD','углом BCD'],[115,'сумма двух']],
  rectDiagAngle:[[60,'дополнение к 30°','основании AB'],[60,'сумма углов','по 30°'],[120,'тупой','120° из 180°'],[110,'тупой']],
  rhombHeightSegments:[[14,'гипотенузы AB','14 на cos 60°'],[14,'вся сторона AD','длину AH'],[9,'одного отрезка']],
  rhombAreaDiag:[[4,'первая половина','длину AO'],[24,'половина прямоугольника','8 и 6'],[48,'вместе с угловыми','Раздели 48'],[40,'площадь всего прямоугольника']],
  trapArea:[...trapezoid,[9,'половина площади','длиной 6 на высоту 3'],[44,'произведение суммы']],
  trapMid:[...trapezoid,[11,'сумма оснований']],
  trapMidSeg:[...trapezoid,[6,'вся MN','половину AD'],[4,'половина большего']],
  parTriCBE:[...portion,[20,'площадь треугольника ABC']],
  parTrapDAEC:[...portion,[10,'отсечённого треугольника']],
  midBC:[[4,'весь сдвиг','сдвиг от B до C'],[2,'весь сдвиг вниз','две клетки'],[7,'ломаной MHA','MH и HA'],[100,'квадрат расстояния']],
  dist:[...cells,[7,'ломаной AHB','квадраты 4 и 3'],[100,'квадрат длины AB']],
  tanA:[...cells,['4/3','обратное отношение','катета HB'],['2/3','отношение AH к HB']],
  areaTri:[...triangle,[15,'удвоенного треугольника']],
  areaPar:[...base,['7,5','площадь треугольника']],
  leg:[[5,'гипотенузы AB','прямого угла C'],[4,'горизонтального AC','C вверх к B'],[10,'гипотенуза AB']],
  rhombDiag:[[4,'половина AC','от левой вершины A'],[2,'половина BD','до нижней D'],[4,'горизонтальная диагональ']],
  midTri:[[9,'вертикальных линий','от A до C'],[8,'длина основания AC','половину параллельного'],[4,'только целые клетки']],
  segCmp:[[8,'вся сторона AC','до точки M'],[8,'вся AC','от M до C'],[4,'разность длин','по 2 клетки'],[2,'разность длин']],
  areaFig:[[24,'периметр','7 клеток'],[2,'длина стороны','стороной 2'],[7,'суммарная площадь','столбце'],[31,'верхний вырез','из 35 клеток'],[22,'периметр']],
  circRatio:[[1,'одного катета','катетов длиной 1'],[4,'одного катета','центра большого круга'],[2,'отношение радиусов','8 на 2'],[5,'квадрат большего радиуса']],
  segAB:[[2,'нижняя часть','полной высоты 6'],[3,'нижней полосы','отношение 4 к 6'],[3,'высота треугольника']]
};
const aliases = {trapDiagBS:'trapDiagFindC',areaRhomb:'rhombAreaDiag',areaTrap:'trapArea',midTrap:'trapMid'};
function expectedFigure(key,i,solo) {
  // Point names are checked separately from the varying numerical labels.
  const mid = 'ABCD'+(i?'MN':'');
  switch(key) {
    case 'insCen': return [i===2?'OABCD':'OABC',solo?'34°':'100°',0];
    case 'diamsPair': return ['OABCD',solo?'29°':'116°',0];
    case 'mnDiam': return [i<2?'ABN':'ABNM',['','40°','50°','54°'][i],Number(i===1)];
    case 'chordDist': return ['ABMO',solo?'5 13':i?'3 5':'3',Number(i>=1)];
    case 'chordsX': return ['ABCDP',solo?'3 12 4':i?'3 8 4':'3 8',0];
    case 'tanExt': return ['ACBT',solo?'5 8':'3 2',Number(i>=2)];
    case 'trapDiagFindC': return ['ABCD',solo?'35° 80°':i?'25° 85°':'25°',0];
    case 'rectDiagAngle': return ['ABCDO',solo?'55°':i?'30° 30°':'30°',4];
    case 'rhombHeightSegments': return ['ABCDH',solo?'18 60°':i?'14 60° 7':'14 60°',2];
    case 'rhombAreaDiag': return ['ABCDO',solo?'5 2':'4 3',i&&!solo?5:1];
    case 'trapArea': return [mid,solo?'3 8 4':i===2?'4 8 3':'4 8',i>=2?2:0];
    case 'trapMid': return [mid,solo?'3 8':'4 8',0];
    case 'trapMidSeg': return [mid+(i>=2?'P':''),solo?'3 8':'4 8',0];
    case 'midBC': return [i===2?'ABCMH':'ABC','',Number(i>0&&!solo)];
    case 'dist':
    case 'tanA': return [i?'ABH':'AB',i===1?'4':i===2?'4 3':'',Number(i>0)];
    case 'areaPar':
    case 'parTriCBE':
    case 'parTrapDAEC':
    case 'areaTri': return [key==='areaTri'&&(i<2||solo)?'ABC':i>=4?'ABCDE':'ABCD',
      i===1?'6':i>1&&i<=3&&!solo?'6 4':'',!i||solo?0:key==='areaTri'&&i===1?1:2];
    case 'leg': return ['ABC',i===1?'4':'',1];
    case 'rhombDiag': return ['ABCD','',Number(i===1)];
    case 'midTri': return [i===1?'ABCMN':'ABC','',0];
    case 'segCmp': return ['ABCM','',0];
    case 'areaFig': return ['','',solo?6:10];
    case 'circRatio': return ['rR','',Number(i<2)];
    case 'segAB': return ['PABCD',solo?'':'2',solo?0:2];
    default: throw Error('Missing visual check for '+key);
  }
}

async function localPage(browser,width) {
  const page = await browser.newPage({viewport:{width,height:830}});
  page.setDefaultTimeout(30000);
  await page.route('**/*',r=>{
    const url = new URL(r.request().url());
    const file = path.resolve(root, '.' + url.pathname);
    if (url.origin===origin && file.startsWith(root+path.sep) &&
        fs.existsSync(file) && fs.statSync(file).isFile()) return r.fulfill({path:file});
    return r.abort();
  });
  return page;
}
function selectTask([n,key]) {
  if (n===16) {trTask=buildGen(key); trDone=false; trAtt=2; renderTrain();}
  if (n===17) {CUR=build(key,S17[key].proto,{gen:true}); renderTrain(false);}
  if (n===18) {TR.task=genTask(key); TR.done=false; TR.shown=false; drawTrain();}
}
const saved = () => localStorage.getItem('mathExamCourseProgress.v1');
async function exercise(page,n,key,answers,width) {
  const note = [n,key,width].join(' ');
  await page.evaluate(selectTask,[n,key]);
  const card = page.locator('[data-ocr-practice]');
  const input = page.locator(n===18?'#ansIn':'#ans');
  assert.equal(await card.count(),1,note);
  assert(!(await card.isVisible()),note);
  assert.equal(await card.locator('input').count(),0,'No unopened answer field');
  if (key==='rhombHeightSegments') {
    assert.match(await input.getAttribute('aria-label'),/3 и 8 введи 38.*6 и 6 введи 66/);
    assert(await page.evaluate(()=>isRight(CUR,'1717')&&!isRight(CUR,'17')&&!isRight(CUR,'34')));
  }
  await input.fill('123,45');
  const before = await page.evaluate(saved);
  await page.locator('#courseHintToggle').click();
  await card.locator('summary').click();
  const field = card.locator('input');
  await field.waitFor();
  const submit = async value=>{
    await field.fill(String(value));
    await field.press('Enter');
  };
  const status = card.getByRole('status');
  await submit('3/0');
  assert.match(await status.innerText(),/Введи только число/);
  const category = aliases[key] || key;
  const tip = card.getByRole('button',{name:'Подсказка к шагу'});
  const images = new Set();
  for (const [step,value] of answers.entries()) {
    const solo = step===answers.length-1;
    const [wrong,feedback,hint] = errorsAtStep[category][step];
    const at = note+' step '+step;
    if (solo) {
      await card.getByRole('button',{name:'Проверить себя без подсказки'}).click();
      assert(!(await tip.isVisible()),note);
      assert.equal(await card.locator('[aria-live=polite]').textContent(),'');
      assert.equal(await status.innerText(),'');
    }
    if (!solo || width===320) {
      await submit(wrong);
      const actual = await status.innerText();
      assert(actual.includes(feedback),at+' wrong '+wrong+' → '+actual);
      if (solo) assert.match(await card.innerText(),/Ещё одна попытка/);
      else {
        await tip.click();
        const guidance = await status.innerText();
        assert(guidance.includes(hint),at+' hint '+guidance);
        assert.equal(await field.inputValue(),String(wrong),at+' preserves attempt');
      }
    }
    const snapshot = await card.evaluate(box=>{
      const svg=box.querySelector('svg');
      const texts=[...svg.querySelectorAll('text')],bounds=texts.map(t=>t.getBBox());
      const badBounds=bounds.some(b=>b.x < -1 || b.x+b.width>301 || b.y < -1 || b.y+b.height>205);
      const collision=bounds.some((a,k)=>bounds.slice(k+1).some(b=>
        Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>2 &&
        Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>3));
      const badSquare=[...svg.querySelectorAll('[data-right-angle]')].some(mark=>{
        const span=mark.getTotalLength();
        const a=mark.getPointAtLength(0),b=mark.getPointAtLength(span/2),c=mark.getPointAtLength(span);
        return span<12 || Math.abs((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))>0.1;
      });
      return {labels:texts.map(t=>t.textContent),image:svg.outerHTML, alt:svg.getAttribute('aria-label'), badBounds,collision,badSquare,
        overflow:document.documentElement.scrollWidth>innerWidth+1 ||
          box.scrollWidth>box.clientWidth+1, right:svg.querySelectorAll('[data-right-angle]').length};
    });
    assert(!snapshot.overflow && !snapshot.badBounds,note+' step '+step+' layout');
    assert(!snapshot.collision,at+' label collision');
    assert(!snapshot.badSquare,at+' malformed right angle');
    assert(snapshot.alt.length>12,note);
    assert.doesNotMatch(snapshot.image,/NaN|undefined|Infinity/);
    const [points,labels,rights] = expectedFigure(category,step,solo);
    const wanted=[...points, ...labels.split(' ').filter(Boolean)].sort();
    assert.deepEqual(snapshot.labels.sort(),wanted,at+' labels');
    assert.equal(snapshot.right,rights,at+' right angles');
    images.add(snapshot.image);
    const raw = key==='tanA' && step===2 ? '3/4' : String(value).replace('.',',');
    await submit(raw);
  }
  assert(images.size>=3,note+' staged drawing');
  assert.match(await card.innerText(),width===320?/Получилось после разбора/:/решён с первой попытки/);
  assert.equal(await page.evaluate(saved),before,note+' independent of native grading');
  await card.getByRole('button',{name:'Вернуться к задаче'}).click();
  assert.equal(await input.inputValue(),'123,45',note);
  assert(await input.evaluate(e=>e===document.activeElement),note);
  assert(!(await page.locator('#courseHintPanel').isVisible()),note);
  assert(await page.evaluate(()=>window.OgeGeometryHelpUsed===true),note+' help remains recorded');
  if(key==='rhombHeightSegments'){
    await input.fill('1717');
    await page.locator('#chk').click();
    assert.match(await page.locator('#fb').innerText(),/с подсказкой/);
  }
}
async function exerciseTrig(page,width) {
  let count=0;
  const panel = page.locator('[data-triangle-model]');
  const svg = page.locator('#main .diagram svg');
  const answer = page.locator('#ans');
  const button = name=>panel.getByRole('button',{name,exact:true});
  const highlight = svg.locator('[data-model-side]');
  const side = name=>svg.locator('[data-of="'+name[0]+'-'+name[1]+'"]');
  const field = panel.getByRole('textbox');
  const submit = async value=>{
    await field.fill(String(value));
    await field.press('Enter');
  };
  await page.goto(route(15));
  if (width===390) await require('./oge-task15-model.browser.cjs')(page);
  for (const fn of ['sin','cos','tg']) for (const g of ['BC,AB','AC,AB','BC,AC']) {
    const [p,r,q,k] = width===320 ? [3,4,5,2] : fn==='tg'
      ? (width===390 ? [12,5,13,3] : [9,40,41,1]) : [24,7,25,1];
    const top = fn==='cos'?'AC':'BC', bottom = fn==='tg'?'AC':'AB';
    const lengths = {AB:k*q,AC:k*r,BC:k*p};
    const missing = [top,bottom].find(s=>!g.includes(s));
    const at = [width,fn,g,missing||'given'].join(' ');
    await page.evaluate(p=>window.__oge15.trainWith('rtTrig',p), {fn,g,p,r,q,k});
    const original = await svg.innerHTML();
    await answer.fill('1,25');
    await panel.locator('summary').click();
    await button('AB').click();
    assert.match(await panel.innerText(), /гипотенуза.+Выбери катет/);
    assert.equal(await highlight.getAttribute('data-model-side'),'AB');
    await button(top).click();
    assert((await panel.innerText()).includes(fn+' A = '+top+' / '+bottom),at);
    assert.equal(await svg.locator('path[stroke-width="2.2"]').count(),1,at+' right angle');
    for (const name of g.split(',')) assert.equal(await side(name).textContent(),String(lengths[name]),at);
    if (missing) {
      const tip = button('Подсказка к шагу');
      const result = panel.locator('form [role=status]');
      const plus = missing==='AB';
      const a = plus ? lengths.AC : lengths.AB;
      const b = missing==='BC' ? lengths.AC : lengths.BC;
      const square = a*a+(plus?1:-1)*b*b;
      const size = Math.sqrt(square);
      assert.equal(await side(missing).textContent(),'?',at);
      assert.equal(await highlight.getAttribute('data-model-side'),missing,at);
      await submit(plus?Math.abs(a*a-b*b):a*a+b*b);
      assert.match(await result.innerText(),plus?/разность квадратов/:/сумма квадратов/,at);
      await tip.click();
      assert((await result.innerText()).includes(a+'² '+(plus?'+':'−')+' '+b+'²'),at);
      await submit(size);
      assert.match(await result.innerText(),/возведи её в квадрат/,at);
      await submit(square);
      assert.equal(await side(missing).textContent(),'?',at+' length still hidden');
      await submit(square);
      assert((await result.innerText()).includes('Это '+missing+'²'),at);
      await tip.click();
      assert((await result.innerText()).includes('положительный квадратный корень'),at);
      assert((await result.innerText()).includes(String(square)),at);
      await submit(size);
      assert.equal(await side(missing).textContent(),String(size),at);
      assert((await result.innerText()).includes(top+' на длину '+bottom),at);
    } else assert.equal(await field.count(),0,at+' no irrelevant third side');
    assert(await panel.evaluate(e=>[e,document.querySelector('#main .diagram'),document.querySelector('#main .task')].every(node=>{
      const rect=node.getBoundingClientRect();
      return node.scrollWidth<=node.clientWidth+1 && rect.left>=-1 && rect.right<=innerWidth+1;
    })),at+' mobile');
    await button('Ввести ответ в задаче').click();
    assert.equal(await answer.inputValue(),'1,25',at);
    assert(await answer.evaluate(e=>document.activeElement===e),at);
    assert(await page.evaluate(()=>window.__oge15.debug().tr.hinted),at);
    await panel.locator('summary').click();
    await highlight.waitFor({state:'detached'});
    assert.equal(await svg.innerHTML(),original,at);
    count++;
  }
  await page.locator('[data-tab="quiz"]').click();
  assert.equal(await panel.count(),0,'no triangle model in assessment');
  await page.goto(route(15)+'?board=1');
  await page.evaluate(()=>window.__oge15.trainWith('rtTrig',window.__oge15.SUBS.rtTrig.proto));
  assert.equal(await panel.count(),0,'no triangle model on board');
  return count;
}

(async()=>{
  const browser=await chromium.launch({headless:true});
  let count=0,steps=0,trigVariants=0;
  try{
    for(const width of [320,390,1280]){
      const page=await localPage(browser,width),errors=[];
      page.on('pageerror',e=>errors.push(page.url()+' '+e.message));
      trigVariants+=await exerciseTrig(page,width);
      for(const n of [16,17,18]){
        await page.goto(route(n));
        if (n===18) assert.deepEqual(await page.evaluate(()=>Object.keys(SUBS).sort()),Object.keys(cases[18]).sort());
        for(const [key,answers] of Object.entries(cases[n])){
          await exercise(page,n,key,answers,width);
          count++;
          steps+=answers.length;
        }
        await page.evaluate(n=>{
          if (n===16) switchTab('quiz');
          if (n===17) setTab('quiz');
          if (n===18) setMode('quiz');
        },n);
        assert.equal(await page.locator('[data-ocr-practice]').count(),0,'quiz');
        await page.goto(route(n)+'?board=1');
        await page.evaluate(selectTask,[n,Object.keys(cases[n])[0]]);
        assert.equal(await page.locator('[data-ocr-practice]').count(),0,'board');
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('OGE_GEOMETRY_PRACTICE_STEPS_OK', {count,steps,trigVariants});
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
