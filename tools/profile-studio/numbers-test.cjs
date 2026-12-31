'use strict';
// node numbers-test.cjs [directory containing numbers.js, numbers.css]
// MATH_ONLY=1 runs without Playwright. NX_STYLE_DIR can refer to the site's stylesheet folder.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = path.resolve(process.argv[2] || path.join(__dirname,'../../ege-profil/masterskaya'));
const src = fs.readFileSync(path.join(base,'numbers.js'),'utf8');
const css = fs.readFileSync(path.join(base,'numbers.css'),'utf8');
const read = x => fs.readFileSync(x,'utf8');
const expectedRoots = [6,-6].flatMap(level => {
  const D = 100-4*(15-level);
  return [(10-Math.sqrt(D))/2,(10+Math.sqrt(D))/2];
}).sort((a,b)=>a-b);
const at = (a,mode) => expectedRoots.filter(x=>[x<a,x<=a,x>a,x>=a][mode]);
function numberChecks({differenceStudy,movingBoundary}) {
  assert.deepEqual(expectedRoots,[1,3,7,9]);
  for(const x of expectedRoots) assert.equal(Math.abs(x*x-10*x+15),6);
  let intervals=0, configurations=0, subsets=0;
  const values = new Set([...Array.from({length:79},(_,i)=>(i+1)/8),...expectedRoots.flatMap(x=>[x-.00001,x+.00001])]);
  for (const a of values) for (const mode of [0,1,2,3]) {
    const result=movingBoundary(a,mode);
    const expected=at(a,mode);
    assert.deepEqual(result.inside,expected);
    const parts = result.answer.match(/^([[(])(\d+); (\d+)([)\]])$/);
    assert.ok(parts);
    const included=(parts[1]==='[' ? a>=+parts[2] : a>+parts[2]) &&
      (parts[4]===']' ? a<=+parts[3] : a<+parts[3]);
    assert.equal(included,expected.length===3);
    intervals++;
  }

  // Direct enumeration without using any row decomposition.
  const examples=new Map();
  for(let n=6;n<=20;n++) for(let d=1;d<n;d++) {
    const result=differenceStudy(n,d);
    let max=-1, intersection=0, ways=0;
    const limit=1<<n;
    for(let mask=0;mask<limit;mask++) {
      if (mask & (mask>>>d)) continue;
      let size=0;
      for (let v=mask;v;v&=v-1) size++;
      if(size>max) {max=size;intersection=mask;ways=1;}
      else if(size===max) {intersection&=mask;ways++;}
    }
    examples.set(n+'/'+d,ways);
    const all=Array.from({length:n},(_,i)=>i+1);
    assert.deepEqual(result.rows.flat().sort((a,b)=>a-b),all);
    for(const row of result.rows) for(let i=1;i<row.length;i++) assert.equal(row[i]-row[i-1],d);
    const forced=all.filter(x=>intersection & (1<<(x-1)));
    assert.equal(result.max,max);
    assert.deepEqual(result.mandatory,forced);
    assert.equal(ways===1,forced.length===max);
    for (const xs of [result.first,result.second]) {
      assert.equal(xs.length,max);
      assert.equal(new Set(xs).size,max);
      assert.ok(xs.every(x=>all.includes(x) && !xs.includes(x+d)));
    }
    assert.deepEqual(result.first.filter(x=>result.second.includes(x)),forced);
    configurations++;
    subsets+=limit;
  }
  // Each of these settings can exhaust the possible answers before or at
  // the three-example comparison limit. None should demand another example.
  assert.deepEqual(['9/3','6/5','7/2'].map(key=>examples.get(key)),[1,2,3]);
  assert.deepEqual(differenceStudy(20,6).mandatory,[3,4,5,6,15,16,17,18]);
  assert.deepEqual(differenceStudy(14,4).mandatory,[3,4,11,12]);
  assert.throws(()=>differenceStudy(14,0),RangeError);
  console.log('PASS arithmetic:',intervals,'intervals,',configurations,'(N,d) settings,',subsets,'subsets');
}
function style() {
  const dir=process.env.NX_STYLE_DIR || base;
  const studio=path.join(dir,'studio.css');
  if(!fs.existsSync(studio)) return 'body{background:#fcfaf4;color:#172e40;font:500 16px system-ui}button,input,select{font:inherit}';
  return read(studio).replace(/url\((fonts\/[\w-]+\.woff2)\)/g,(_,s)=>
    'url(data:font/woff2;base64,' + fs.readFileSync(path.join(dir,s)).toString('base64') + ')');
}
async function fixture(browser,width,n) {
  const page=await browser.newPage({viewport:{width,height:1180},reducedMotion:'reduce',hasTouch:true});
  const errors=[];
  page.setDefaultTimeout(4000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{errors.push(route.request().url()); return route.abort();});
  await page.setContent('<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+style()+css+'body{margin:0;padding:20px}main{max-width:900px;margin:auto}</style><main></main></html>');
  await page.addScriptTag({type:'module',content:src+'\nmountNumbers(document.querySelector("main"),'+n+');'});
  await page.locator('.nx-panel').waitFor({state:'visible'});
  await page.evaluate(()=>document.fonts.ready);
  const select=s=>page.locator(s);
  const get=s=>select('[data-nx="'+s+'"]');
  const shot=async name=>{
    if(process.env.NX_SHOTS) await page.screenshot({path:path.join(process.env.NX_SHOTS,'nx-'+n+'-'+width+'-'+name+'.png'),fullPage:true});
  };
  return {page,errors,get,select,shot};
}
async function inspect(page) {
  const problems=await page.evaluate(()=>{
    const issues=[];
    const root=document.querySelector('.nx-panel');
    const container=root.getBoundingClientRect();
    if(document.documentElement.scrollWidth>innerWidth)issues.push('overflow');
    if(/undefined|NaN|Infinity/.test(root.innerText))issues.push('invalid text');
    for(const x of root.querySelectorAll('input,button,select,summary,.nx-tick span,.nx-root')) {
      const {left,right,height,width}=x.getBoundingClientRect();
      if(!width) continue;
      if(left<container.left-1||right>container.right+1) issues.push('outside panel '+x.outerHTML.slice(0,120));
      if(x.matches('button,select,input,summary')&&height<43.99) issues.push('short '+x.outerHTML.slice(0,120));
      if(x.matches('button')&&width<43.99)issues.push('narrow '+x.outerHTML.slice(0,120));
    }
    const rects=[...root.querySelectorAll('.nx-tick span')].map(x=>x.getBoundingClientRect()).filter(b=>b.width);
    for(let i=1;i<rects.length;i++) if(rects[i-1].right>=rects[i].left) issues.push('overlapping axis labels '+i);
    return issues;
  });
  assert.deepEqual(problems,[]);
}

async function equationChecks(browser,width) {
  const {page,errors,get,select,shot}=await fixture(browser,width,18);
  await page.evaluate(()=>{
    window.forecasts=[];
    document.addEventListener('studio-forecast',e=>{
      if (e.target!==document.querySelector('main')) throw Error('Wrong forecast source');
      window.forecasts.push(e.detail);
    });
  });
  const forecasts=()=>page.evaluate(()=>window.forecasts.splice(0));
  const input=select('input[name=roots]');
  const slider=select('input[type=range]');
  const press=async value=>{await input.fill(value);await input.press('Enter');};
  await inspect(page);
  await shot('initial');
  assert.ok(await get('explore').isHidden());
  for(const [value,re] of [['',/сначала/],['1,3;7,9',/Запятую/],['9,7; 1 3',/Запятую/],['1 3 7 7',/дважды/],['1 3 7',/ещё/],['1 2 7 9',/модуль равен 1/],['1 3 7 <svg>',/только числа/]]) {
    await press(value);
    assert.match(await get('notice').textContent(),re);
    assert.ok(await get('explore').isHidden());
  }
  await press('9, 7, 1, 3');
  assert.ok(await get('working').isVisible());
  assert.equal(await get('working').evaluate(el=>el.open),false);
  assert.match(await get('current').textContent(),/2 корня \(1, 3\)/);
  assert.ok(await get('back').isHidden());
  await inspect(page);
  await shot('experiment');
  const currentBefore=await get('current').textContent();
  await select('[data-guess="0"]').click();
  assert.equal(await get('forecast').textContent(),'Твой прогноз — 0 корней. Почему ты так думаешь?');
  assert.equal(await get('reaction').textContent(),'');
  assert.equal(await get('current').textContent(),currentBefore);
  await select('[data-guess="3"]').press('Space');
  assert.equal(await get('forecast').textContent(),'Твой прогноз — 3 корня. Почему ты так думаешь?');
  assert.equal(await get('reaction').textContent(),'');
  assert.equal(await get('current').textContent(),currentBefore);
  assert.equal(await select('[data-guess][aria-pressed=true]').count(),1);
  assert.deepEqual(await forecasts(),[]);
  await get('swap').click();
  assert.match(await get('current').textContent(),/3 корня \(1, 3, 7\)/);
  assert.match(await get('before').textContent(),/2 корня/);
  assert.match(await get('reaction').textContent(),/Прогноз — 3 корня\. Верно\. Корень 7 теперь входит/);
  assert.equal(await get('forecast').textContent(),'');
  assert.equal(await select('[data-guess][aria-pressed=true]').count(),0);
  assert.ok(await get('swap').isHidden());
  await get('back').click();
  assert.match(await get('current').textContent(),/2 корня/);
  assert.equal(await get('reaction').textContent(),'');
  await select('[data-guess="0"]').tap();
  await get('swap').press('Enter');
  assert.match(await get('reaction').textContent(),/Прогноз — 0 корней\. На прямой — 3 корня\. Корень 7 теперь входит/);
  assert.equal(await get('reaction').getAttribute('class'),'nx-alert');
  await get('back').click();
  await slider.press('ArrowRight');
  assert.equal(await slider.inputValue(),'7.5');
  assert.match(await get('before').textContent(),/\[0; 7\)/);
  await select('[data-guess="3"]').click();
  assert.equal(await get('reaction').textContent(),'');
  await get('swap').click();
  assert.match(await get('reaction').textContent(),/нет корня/);
  await slider.press('ArrowRight');
  assert.equal(await get('reaction').textContent(),'');
  await select('[data-guess="3"]').click();
  await select('[data-mode="3"]').click();
  assert.equal(await get('forecast').textContent(),'');
  assert.ok(await get('swap').isHidden());
  assert.deepEqual(await forecasts(),[
    {interval:'[0; 7]',guess:3,actual:3},
    {interval:'[0; 7]',guess:0,actual:3},
    {interval:'[0; 7,5]',guess:3,actual:3}
  ]);
  // Exercise both directions of the bracket change, including 0 and 4 roots.
  if(width===320) {
    const trials=await page.evaluate(()=>{
      const x=s=>document.querySelector(s);
      const text=name=>x('[data-nx="'+name+'"]').textContent;
      const slider=x('input[type=range]'), rows=[];
      for(let mode=0;mode<4;mode++)for(let i=1;i<=19;i++){
        x('[data-mode="'+mode+'"]').click();
        slider.value=String(i/2);
        slider.dispatchEvent(new Event('input',{bubbles:true}));
        slider.dispatchEvent(new Event('change',{bubbles:true}));
        x('[data-guess="'+(i%5)+'"]').click();
        const pending=text('reaction');
        x('[data-nx=swap]').click();
        rows.push({a:i/2,mode,pending,result:text('reaction'),next:text('condition'),
          inside:Array.from(document.querySelectorAll('.nx-root.nx-yes'),el=>+el.dataset.x)});
      }
      return rows;
    });
    assert.equal(trials.length,76);
    assert.deepEqual(await forecasts(),trials.map(({a,mode})=>{
      const end=String(a).replace('.',',');
      return {
        interval:['[0; '+end+']','[0; '+end+')','['+end+'; 10]','('+end+'; 10]'][mode],
        guess:(2*a)%5,actual:at(a,mode^1).length
      };
    }));
    for(const {a,mode,pending,result,next,inside} of trials){
      const expected=at(a,mode^1);
      assert.equal(pending,'');
      assert.deepEqual(inside,expected);
      assert.equal(next,'Корень входит, если '+['x < a','x ≤ a','x > a','x ≥ a'][mode^1]);
      assert.equal(result.includes('Верно.'),expected.length===(2*a)%5);
      assert.ok(result.includes(!expectedRoots.includes(a)?'нет корня':expected.includes(a)?'теперь входит':'теперь не входит'));
    }
  }
  for(const mode of [0,1,2,3]) {
    await select('[data-mode="'+mode+'"]').click();
    for(const a of [.5,1,3,7,9,9.5]) {
      await slider.evaluate((el,val)=>{el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},a);
      const active=await select('.nx-root.nx-yes').evaluateAll(els=>els.map(x=>+x.dataset.x));
      assert.deepEqual(active,at(a,mode));
      assert.equal(await select('.nx-root.nx-on-edge').count(),Number(expectedRoots.includes(a)));
      assert.ok((await get('current').textContent()).includes(String(active.length)+' кор'));
    }
    await get('proof').locator('summary').click();
    assert.ok((await get('argument').textContent()).includes(['(7; 9]','[7; 9)','[1; 3)','(1; 3]'][mode]));
  }
  await inspect(page);
  await shot('proof');
  const r=await slider.boundingBox();
  await page.mouse.move(r.x+r.width-14,r.y+22);
  await page.mouse.down();
  await page.mouse.move(r.x+r.width/2,r.y+22,{steps:8});
  await page.mouse.up();
  assert.equal(await slider.inputValue(),'5');
  assert.match(await get('before').textContent(),/9,5/);
  await select('[data-guess="4"]').click();
  await get('reset').click();
  assert.equal(await input.inputValue(),'');
  assert.ok(await get('explore').isHidden());
  await get('solve').click();
  assert.equal(await get('working').evaluate(el=>el.open),true);
  assert.ok(await get('swap').isHidden());
  assert.deepEqual(await forecasts(),[]);
  await select('[data-guess="1"]').click();
  await get('swap').click();
  assert.deepEqual(await forecasts(),[{interval:'[0; 7]',guess:1,actual:3}]);
  await inspect(page);
  assert.deepEqual(errors,[]);
  console.log('PASS №18',width,'px · roots, challenge, endpoints, drag, compare, reset');
  await page.close();
}
async function cardChecks(browser,width) {
  const {page,errors,get,select,shot}=await fixture(browser,width,19);
  const card=x=>select('[data-card="'+x+'"]');
  const set=async xs=>{
    await get('clear').click();
    for(const x of xs) await card(x).press('Space');
  };
  const open=key=>get(key).locator('summary').click();
  const chosen=()=>select('[data-card][aria-pressed=true]').evaluateAll(xs=>xs.map(x=>Number(x.dataset.card)).sort((a,b)=>a-b));
  await inspect(page);
  await shot('initial');
  assert.equal(await select('[data-card]').count(),14);
  assert.ok(await get('reason').isHidden());
  assert.ok(await get('estimate').isHidden());
  assert.equal(await get('trap-proof').locator('summary').textContent(),'Сверить довод');
  await card(1).tap();
  await get('keep').click();
  assert.match(await get('result').textContent(),/больше/);
  await card(5).click();
  await card(9).press('Enter');
  assert.equal(await select('.nx-clash').count(),3);
  assert.match(await get('conflicts').textContent(),/\(1, 5\), \(5, 9\)/);
  await get('keep').click();
  assert.match(await get('result').textContent(),/Есть запрещённые/);
  await shot('conflict');
  await card(5).click();
  assert.equal(await select('.nx-clash').count(),0);
  await get('group').click();
  assert.equal(await select('.nx-row').count(),4);
  assert.deepEqual(await chosen(),[1,9]);
  await get('group').click();
  await set([1,2,3,4,9,10,11,12]);
  await get('keep').click();
  await get('keep').click();
  assert.match(await get('result').textContent(),/уже есть/);
  await card(9).click();await card(13).click();
  await get('keep').click();
  await card(1).click();await card(5).click();
  await get('keep').click();
  assert.equal(await select('.nx-example').count(),3);
  assert.match(await get('common').textContent(),/2, 3, 4, 10, 11, 12/);
  await inspect(page);
  await shot('examples');
  await get('d').selectOption('1');
  assert.deepEqual(await chosen(),[]);
  assert.ok(await get('memory').isHidden());
  await get('d').selectOption('4');
  assert.equal(await select('.nx-example').count(),3);
  await select('[data-load="0"]').click();
  assert.deepEqual(await chosen(),[1,2,3,4,9,10,11,12]);
  await select('[data-remove="1"]').click();
  assert.equal(await select('.nx-example').count(),2);
  await open('must');
  await select('.nx-must').first().waitFor({state:'visible'});
  assert.equal(await select('.nx-must').count(),4);
  assert.match(await get('reason').textContent(),/3, 4, 11, 12/);
  await get('another').click();
  assert.deepEqual(await chosen(),[3,4,5,6,11,12,13,14]);
  await open('limit');
  await get('sample').click();
  assert.deepEqual(await chosen(),[1,2,3,4,9,10,11,12]);
  await inspect(page);
  await shot('solution');
  await get('n').selectOption('20');
  for(const [d,max,must] of [[1,10,0],[6,12,8],[10,10,0],[19,19,18]]) {
    await get('d').selectOption(String(d));
    assert.ok(await get('reason').isHidden());
    await open('limit');
    await get('sample').click();
    assert.equal((await chosen()).length,max);
    await open('must');
    await page.waitForFunction(x=>document.querySelectorAll('.nx-must').length===x,must);
    assert.equal(await select('.nx-row').count(),d);
    await inspect(page);
  }
  await get('n').selectOption('9');
  assert.equal(await get('d').inputValue(),'8');
  await get('d').selectOption('1');
  await open('must');
  assert.ok(await get('another').isHidden());
  // The same neutral question should work for one, two or three possible maxima.
  for(const [n,d,answers] of [
    [9,3,[[1,2,3,7,8,9]]],
    [6,5,[[1,2,3,4,5],[2,3,4,5,6]]],
    [7,2,[[1,2,5,6],[1,2,6,7],[2,3,6,7]]]
  ]){
    await get('n').selectOption(String(n));
    await get('d').selectOption(String(d));
    for(const [i,xs] of answers.entries()){
      await set(xs);
      await get('keep').click();
      await get('keep').click();
      assert.equal(await select('.nx-example').count(),i+1);
      assert.equal(await get('result').textContent(),'Такой набор уже есть в сравнении. Все ли наборы наибольшего размера найдены? Как это доказать?');
      assert.doesNotMatch(await get('common').textContent(),/единственн|найдёшь другой/);
    }
    await inspect(page);
  }
  await get('n').selectOption('6');
  await get('d').selectOption('1');
  for(const xs of [[1,2,4],[1,2,3,4,5,6]]){
    await set(xs);
    await get('keep').click();
    assert.match(await get('result').textContent(),/Можно ли собрать допустимый набор такого же размера/);
    assert.equal(await select('.nx-example').count(),0);
  }
  for(const xs of [[1,3,5],[2,4,6]]){await set(xs);await get('keep').click();}
  assert.match(await get('common').textContent(),/Общих чисел нет/);
  await get('reset').click();
  assert.equal(await get('n').inputValue(),'14');
  assert.ok(await get('memory').isHidden());
  await inspect(page);
  assert.deepEqual(errors,[]);
  console.log('PASS №19',width,'px · conflicts, groups, snapshots, mandatory, limits, reset');
  await page.close();
}
(async()=>{
  const api=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
  numberChecks(api);
  if(process.env.MATH_ONLY==='1') return;
  const {chromium}=require('playwright');
  const executablePath=process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
  const browser=await chromium.launch({headless:true,executablePath});
  try {
    for(const width of [320,390,768,960]) await Promise.all([equationChecks(browser,width),cardChecks(browser,width)]);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
