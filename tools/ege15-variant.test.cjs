'use strict';
// node tools/ege15-variant.test.cjs [--browser]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base = path.resolve(__dirname, '..');
const exam = path.join(base, 'ege-profil/exam');
const html = fs.readFileSync(path.join(exam, 'variant.html'), 'utf8');
const bank = fs.readFileSync(path.join(exam, 'bank.js'), 'utf8');
const { modules, bankSeed } = require('../ege-profil/exam/bank.js');
const line = modules.find(m => m.id === 15);
assert.equal(modules.length,19);
assert(!bank.includes('границы ОДЗ не включаются никогда'));
assert.ok(html.includes('href="../school-15/"'));
new vm.Script(html.split('<script>').pop().split('</script>')[0]);
const families = line.pools[2];
assert.equal(new Set(families).size,9);

// Do not use any of the generator's interval choices. Evaluate the original
// inequality at sample points, both sides of each boundary and the boundary.
const eps = 1e-9;
const close = (x,y) => Math.abs(x-y) < eps;
function valid(task,x) {
  const {a,b,c,d,p,h,k,m,positive,equal} = task.data;
  switch (task.family) {
    case 'fraction': {
      if (close(x,b)) return false;
      const y = (x-a)/(x-b) * (positive ? 1 : -1);
      return equal ? y >= -eps : y > eps;
    }
    case 'hole':
      return !close(x,h) && (x-h)*(x-a)*(x-b)/(x-h) <= eps;
    case 'decreasing':
      return (1/p)**(2*x) - (p**c+p**d)*(1/p)**x + p**(c+d) <= eps;
    case 'fixedLog': {
      const t = (x-a)/(x-b);
      return !close(x,b) && t>0 && Math.log(t)/Math.log(1/p) >= -1-eps;
    }
    case 'variableBase':
      return x>a && x<b && !close(x,a+1) && Math.log(b-x)/Math.log(x-a) >= 1-eps;
    case 'nested': {
      const log = (u,v) => Math.log(v)/Math.log(u);
      return x>h && log(a,x-h)>0 &&
        a**log(a,log(a,x-h)) + log(a*a,x-h)**2 <= k+eps;
    }
    case 'splitPowers': {
      const t = a**x;
      return !close(t,1) && !close(t,b*b) &&
        b+1 - (b-1)/(t-1) + b*b*(b-1)/(t-b*b) >= -eps;
    }
    case 'mixed':
      return !close(x,0) && ((p*p)**x - (1+p**k)*p**x + p**k)/(Math.log((d*d)**x)/Math.log(d)) <= eps;
    case 'radical':
      return x>=a && m*Math.sqrt(x-a) <= x-a+eps;
    default: throw Error(task.family);
  }
}
function endpoint(str) {
  const [a,b] = str.trim().replaceAll('−','-').replace(',','.').replace('∞','Infinity').split('/');
  assert(!Number.isNaN(Number(a)) && (!b || Number(b)>0));
  return Number(a)/Number(b || 1);
}
function solution(s,edges) {
  assert.match(s,/^Ответ: .+\.$/);
  const parts = s.slice(7,-1).split(' ∪ ').map(t => {
    if (t[0]==='{') {
      const z=endpoint(t.slice(1,-1));
      edges.push(z);
      return x=>close(x,z);
    }
    const [l,r] = t.slice(1,-1).split(';').map(endpoint);
    assert(l<r);
    edges.push(l,r);
    return x=>(x>l+eps || t[0]==='[' && close(x,l)) && (x<r-eps || t.endsWith(']') && close(x,r));
  });
  return x=>parts.some(check=>check(x));
}
let comparisons = 0, distinct = 0;
for (const family of families) {
  const seen = new Set();
  for (let seed=0;seed<1500;seed++) {
    const task = line.make(family,seed);
    assert.equal(task.family,family);
    if (seen.has(task.text)) continue;
    seen.add(task.text);
    assert.equal(new Set(task.hints).size,3);
    assert.ok(task.hints.every(h=>h.length>=30 && !h.includes('Ответ:')));
    assert.ok(task.model.length>=3 && task.check.length>=30);
    assert.doesNotMatch(JSON.stringify(task),/undefined|NaN|Infinity|− -/);
    const {a,b,h,c,d,m,k} = task.data;
    const edges = [0,a,b,h,k,-c,-d,a+1,(a+b)/2,a+m*m,h+1,
      Math.log(b)/Math.log(a),Math.log(b*b)/Math.log(a)];
    const accepts=solution(task.answerLine,edges);
    const sample=new Set(Array.from({length:105},(_,i)=>(i-36)/4));
    for (const e of edges.filter(Number.isFinite)) {
      for (const dx of [-0.025,0,0.025]) sample.add(e+dx);
    }
    for (const x of sample) {
      assert.equal(accepts(x),valid(task,x),`${family} / x=${x}, ${task.text}, ${task.answerLine}`);
      comparisons++;
    }
  }
  assert(seen.size>=8,family);
  distinct+=seen.size;
}
bankSeed(17);
const sample = Array.from({length:30},()=>line.make());
bankSeed(17);
assert.deepEqual(Array.from({length:30},()=>line.make()),sample);

// These keys were produced before the changes by the shared 19-line bank.
const old = {location:{pathname:'/ege-profil/exam/full-exam.html'}};
vm.runInNewContext(bank+'\nthis.sequence = n => { bankSeed(n); return modules.map(m=>m.make().answerLine).slice(14); };',old);
for(const [seed,expected] of [
  [0,['(−∞; -3] ∪ (1; +∞)','372 000 рублей','20','a = −3','5; 6; 11; 18']],
  [1234,['(−∞; -2] ∪ (3; +∞)','372 000 рублей','20','p = 2','3; 4; 6; 10']],
  [98765,['(−∞; -3] ∪ (3; +∞)','725 000 рублей','6','p = 1,5','2; 8']]
]) {
  const restored = Array.from(old.sequence(seed),s=>s.slice(7,-1).replaceAll('\u00a0',' '));
  assert.deepEqual(restored,expected);
}
console.log('EGE15_VARIANT_MATH_OK',{families:families.length,distinct,comparisons,legacySeeds:3});


// Optional browser gate, as for the other profile-part2 tests. Static local
// resources only. No account data or network requests to the deployed site.
async function walkthrough() {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try {
    const page=await browser.newPage({viewport:{width:320,height:760},acceptDownloads:true});
    const origin='https://exam.test';
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const u=new URL(route.request().url()), filename=path.resolve(base,'.'+u.pathname);
      if(u.origin!==origin || !filename.startsWith(base+path.sep) || !fs.existsSync(filename)) return route.abort();
      return route.fulfill({path:filename});
    });
    const url=origin+'/ege-profil/exam/variant.html?m=15';
    const $=s=>page.locator(s);
    const click=s=>$(s).click();
    const text=async s=>$(s).innerText();
    const stats=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('profile-ege-course-v1')));
    page.setDefaultTimeout(4000);
    await page.goto(url);
    await page.evaluate(()=>{
      sessionStorage.setItem('profile-ege-variant15-draft-v1','{"family":"bad"}');
      localStorage.setItem('profile-ege-course-v1',JSON.stringify({currentId:15,progress:{
        15:{attempts:3,correct:3,points:6},7:{attempts:2,correct:1,points:1}
      }}));
    });
    await page.reload();
    assert.match(await text('#topic-score'),/прежние 3/);
    const lineLabel=()=>$('.module').nth(14).innerText();
    assert.doesNotMatch(await lineLabel(),/освоено/);
    assert.equal(await $('#school15').getAttribute('href'),'../school-15/');
    assert(await $('#theory').isHidden());
    await click('#show-model');
    assert.equal(await $('[data-grade]').count(),0);
    assert.match(await text('#feedback'),/без записи/);
    assert.equal((await stats()).progress[15].attempts,3);
    await click('#next');
    const original=await text('#task-text');
    const draft='Учебная запись <тест>\nПроверяю границы и ограничения';
    await $('#written-solution').fill(draft);
    await click('#hint');
    await $('[data-guide="1"]').press('Enter');
    const hint=await text('#cue15');
    await page.reload();
    assert.equal(await text('#task-text'),original);
    assert.equal(await $('#written-solution').inputValue(),draft);
    assert.equal(await text('#cue15'),hint);
    assert.match(await text('#record15'),/С опорой/);
    await click('#show-model');
    await page.reload();
    assert.equal(await $('[data-grade]').count(),3);
    assert(await $('#written-solution').evaluate(el=>el.readOnly));
    assert.match(await text('#feedback'),/вычислительная ошибка/);
    await click('[data-grade="2"]');
    assert.equal((await stats()).progress[15].aided15,1);
    assert.equal((await stats()).progress[15].correct,3);
    assert.equal((await stats()).progress[7].attempts,2);
    const [download]=await Promise.all([page.waitForEvent('download'),click('#export15')]);
    const file=fs.readFileSync(await download.path(),'utf8');
    assert(file.includes(draft) && file.includes('С опорой') && file.includes('Самооценка 2'));
    assert(!file.includes('Эталонное решение'));
    await download.delete();

    for(let i=0;i<3;i++){
      await click('#next');
      assert(await $('#help15').isHidden() && !await $('#written-solution').inputValue());
      assert.equal(await $('[data-grade]').count(),0);
      await $('#written-solution').fill('Новая запись ученика');
      await click('#show-model');
      await click('[data-grade="2"]');
    }
    assert.doesNotMatch(await lineLabel(),/освоено/);
    assert.equal((await stats()).progress[15].self15,3);
    assert.equal((await stats()).progress[15].correct,3);
    await page.reload();
    const seen=new Set(), widths=[320,768,1280];
    for(let i=0;i<families.length;i++) {
      if(i) await click('#next');
      const family=await page.evaluate(()=>currentTask.family);
      const notation=await $('#task-text').getAttribute('aria-label');
      if(family==='nested') assert.match(notation,/\^\(log_\(\d\)\(log_\(\d\)/);
      if(family==='splitPowers') assert.equal((notation.match(/\)\/\(/g)||[]).length,2);
      assert(!seen.has(family));
      seen.add(family);
      await click('#hint');
      const hints=new Set();
      for(const j of [0,1,2]) {
        await click(`[data-guide="${j}"]`);
        hints.add(await text('#cue15'));
      }
      assert.equal(hints.size,3);
      await $('#written-solution').fill('Обоснование');
      await click('#show-model');
      for(const width of widths) {
        await page.setViewportSize({width,height:800});
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert(overflow<=1,`${family} overflow at ${width}: ${overflow}`);
      }
    }
    assert.deepEqual([...seen].sort(),[...families].sort());

    // Switching away must release all №15-only input flags and buttons.
    await $('.module').nth(12).click();
    assert(await $('#school15').isHidden() && await $('#export15').isHidden());
    assert(!await $('#written-solution').evaluate(el=>el.readOnly));
    await click('#show-model');
    assert.equal(await $('[data-grade]').count(),3);
    await $('.module').nth(0).click();
    await $('#short-answer').fill('123456789');
    await click('#check-short');
    assert.match(await text('#feedback'),/вторая попытка/);
    await $('#short-answer').fill(await page.evaluate(()=>String(currentTask.answer)));
    await click('#check-short');
    assert.equal((await stats()).progress[1].correct,1);

    // Check that an early "next" cannot erase the controls in a full variant.
    await click('[data-mode="variant"]');
    for(let id=1;id<=14;id++) {
      if(id<13) {
        await $('#short-answer').fill(await page.evaluate(()=>String(currentTask.answer)));
        await click('#check-short');
      } else {
        await click('#show-model');
        await click('[data-grade="0"]');
      }
      await click('#next');
    }
    assert.equal(await page.evaluate(()=>currentId),15);
    await $('#written-solution').fill('Обоснование без подсказки');
    await click('#show-model');
    await click('#next');
    assert.equal(await $('[data-grade]').count(),3);
    await click('[data-grade="1"]');
    await click('#next');
    assert.equal(await page.evaluate(()=>currentId),16);
    assert.deepEqual(errors,[]);
    console.log('EGE15_VARIANT_BROWSER_OK',{families:seen.size,widths,errors});
  } finally { await browser.close(); }
}
if (process.argv.includes('--browser')) walkthrough().catch(error=>{console.error(error);process.exitCode=1;});
