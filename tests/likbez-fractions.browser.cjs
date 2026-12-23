'use strict';
// node tests/likbez-fractions.browser.cjs. Exercise the live lessons offline.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const vm=require('node:vm');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='https://mathexam.space';
const prefix='/trainers/oge-basics/';

// Check every combination of tenths and hundredths, plus input limits.
// The two problems must need the same exchanges, including through zero.
function verifyDecimals(){
  const file=fs.readFileSync(path.join(root,'.'+prefix,'decimal-practice.js'),'utf8');
  const source=file.slice(file.indexOf('  const labels='),file.indexOf('  function grid('));
  const {decimalTask,similarDecimal,columnStep,exchanges,misplaced}=vm.runInNewContext(
    source+';({decimalTask,similarDecimal,columnStep,exchanges,misplaced})',
    {fmtDec:n=>String(n/100).replace('.',',')});
  const amount=([a,b,c])=>a*100+b*10+c;
  const signature=({a,b,skill,story})=>{
    const places=n=>n%10?2:n%100?1:0;
    const needs=k=>skill==='add'?a%k+b%k>=k:a%k<b%k;
    return [skill,story,places(a),places(b),needs(10),needs(100),
      skill==='sub'&&needs(10)&&a%100<10];
  };
  const first=decimalTask(240,135,'add');
  assert.equal(misplaced(first,339),240);
  assert.equal(misplaced(first,411),undefined);
  assert.equal(misplaced(decimalTask(582,130,'sub'),479),130);
  assert.equal(misplaced(decimalTask(520,137,'sub'),365),520);
  let cases=0,moves=0;
  function check(a,b,op){
    const t=decimalTask(a,b,op,cases%2===0&&a!==b);
    const other=similarDecimal(t);
    assert.deepEqual(signature(other),signature(t),JSON.stringify(t));
    assert.equal(other.total,op==='add'?other.a+other.b:other.a-other.b);
    assert.notEqual(other.total,t.total);
    assert(other.a>0&&other.b>0&&other.a<=3000&&other.b<=3000&&other.total>=0);
    for(const col of [2,1,0]){
      const step=columnStep(t,col);
      const series=exchanges(t,col,step);
      if(op==='add'){
        const incoming=col===2?0:col===1?+(a%10+b%10>=10):+(a%100+b%100>=100);
        assert.equal(series.length,incoming);
        if(incoming){
          const [{before,after,unknown}]=series;
          assert.equal(unknown,col+1);
          assert.equal(after[col],'+1');
          assert.equal(after[unknown]+10,before[unknown]);
        }
      }else{
        const fromWhole=a%10<b%10&&a%100<10;
        const number=col===2?+(a%10<b%10)+Number(fromWhole):
          col===1?+(a%100<b%100&&!fromWhole):0;
        assert.equal(series.length,number);
        for(const [i,move] of series.entries()){
          const {before,after,unknown}=move;
          assert.equal(amount(before),a);
          assert.equal(amount(after),a);
          assert.notEqual(before[unknown],after[unknown]);
          assert(after.every(n=>n>=0));
          if(i)assert.deepEqual(series[i-1].after,before);
          if(i+1===series.length)assert.deepEqual(after,step.upper);
        }
      }
      moves+=series.length;
    }
    cases++;
  }
  for(const op of ['add','sub']){
    for(let a=500;a<=599;a++)for(let b=200;b<=299;b++)check(a,b,op);
    for(const a of [1,10,100,240,485,600,750,2901,2999,3000])
      for(const b of [1,10,100,135,245,276,286,2999,3000])if(op==='add'||a>=b)check(a,b,op);
  }
  console.log(`${cases} decimal pairs · ${moves} exchanges verified`);
}

// Recompute each answer from the visible two fractions. No trainer plan,
// stored answers or magic numerator/denominator indices are consulted.
function allFractions(){
  const host=document.querySelector('#fraction-guided');
  const q=s=>host.querySelector(s),el=id=>q('#fg-'+id);
  const check=()=>el('check').click();
  const assert=(v,msg)=>{if(!v)throw Error(msg+' · '+host.innerText)};
  const put=(id,x)=>{
    el(id).value=String(x);
    el(id).dispatchEvent(new Event('input'));
  };
  const prompt=()=>{
    const numbers=[...host.querySelectorAll('.fg-expression .fg-frac')].map(
      f=>[+f.firstElementChild.textContent,+f.lastElementChild.textContent]);
    const [[a,b],[c,d]]=numbers,op=q('.fg-expression>span:nth-child(2)').textContent.trim();
    assert(a>0&&b>a&&c>0&&d>c&&['+','−','□'].includes(op),'invalid expression');
    let L=Math.max(b,d);
    while(L%b||L%d)L++;
    const u=a*L/b,v=c*L/d,n=op==='+'?u+v:u-v;
    let g=Math.min(Math.abs(n),L)||1;
    while(n%g||L%g)g--;
    return {a,b,c,d,L,u,v,n,g,op,sign:a*d===c*b?'=':a*d>c*b?'>':'<'};
  };
  const fit=()=>assert(document.documentElement.scrollWidth<=innerWidth+1,'horizontal scroll');
  const mark=()=>q('.fg-count').textContent.match(/решено (\d+)/)[1];
  const sign=s=>q('[data-sign="'+s+'"]').click();
  function guide(p){
    const {a,b,c,d,L,u,v,n,g,op}=p;
    el('short').click();
    put('fast',L*2);check();
    assert(el('feedback').textContent.includes('общий знаменатель'),'valid larger common multiple rejected as invalid');
    put('fast',L);check();
    put('m',L/b);put('k',L/d);check();
    const bars=[...host.querySelectorAll('.fg-bar')];
    assert(bars.length===2&&el('split'),'missing model');
    const lengths=()=>bars.map(b=>b.firstElementChild.getBoundingClientRect().width);
    const before=lengths();
    el('split').click();fit();
    assert(el('units').textContent.includes('1/'+L),'wrong unit');
    const [x,y]=lengths();
    assert(x===before[0]&&y===before[1],'length changed during repartition');
    const ratio=L>36?d/b:u/v;
    assert(Math.abs(x-y*ratio)<3,'different scale');
    for(const [i,bar] of bars.entries()){
      const k=Number(getComputedStyle(bar).getPropertyValue('--fg-fine'));
      assert(k===(L>36?L/(i?d:b):L),'partition count');
    }
    put('u',a);put('v',c);check();
    assert(el('feedback').textContent.includes('долей'),'unchanged numerators');
    put('u',u);put('v',v);check();
    if(op==='□'){sign(p.sign);return}
    assert(n>0,'nonpositive subtraction');
    put('n',n);check();
    if(g>1){put('rn',n/g);put('rd',L/g);check()}
  }
  let total=0;
  for(let i=0;i<12;i++){
    el('select').value=String(i);el('select').dispatchEvent(new Event('change'));
    const main=prompt();
    guide(main);
    const results=new Set([main.op==='□'?main.sign:main.n]);
    for(let k=1;k<=2;k++){
      assert(el('try')&&+mark()===i+1,'missing independent exercise');
      el('try').click();
      const {b,d,op,n,L,g,sign:answer}=prompt();
      assert(!el('help')&&!el('hint')&&!el('strips')&&!el('fast'),'unexpected help');
      assert(b===main.b&&d===main.d&&op===main.op,'not the same method');
      assert(!results.has(op==='□'?answer:n),'repeated answer');
      results.add(op==='□'?answer:n);
      fit();
      if(op==='□'){
        sign(answer==='<'?'=':'<');
        assert(el('feedback').innerText,'comparison correction');
        sign(answer);
      }else{
        assert(n>0,'nonpositive result');
        if(main.g>1)assert(g>1,'lost simplification practice');
        put('top',n);put('bottom',0);check();
        assert(el('feedback').textContent.includes('нулём'),'zero denominator');
        put('bottom',L*2);put('top',n*2);check();
        assert(el('feedback').textContent.includes('Значение верно'),'equivalent fraction');
        put('top',n/g);put('bottom',L/g);check();
      }
      assert(q('h2').innerText.includes('решён')&&+mark()===i+1,'wrong trial score');
      fit();
      total++;
    }
    assert(!el('try'),'no third duplicate');
  }
  check();
  return total;
}

async function lesson(browser,width){
  const touch=width<500;
  const page=await browser.newPage({viewport:{width,height:820},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6500);
  await page.route('**/*',r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
    if(url.origin===origin&&file.startsWith(root+path.sep)&&fs.statSync(file,{throwIfNoEntry:false})?.isFile())return r.fulfill({path:file});
    return r.abort();
  });
  const $=s=>page.locator(s);
  const open=async slug=>{await page.goto(origin+prefix+slug+'.html');await $('.bs-title').waitFor()};
  const click=async s=>touch?$(s).tap():$(s).click();
  const enter=async(s,x)=>{await $(s).fill(String(x));await $(s).press('Enter')};
  const active=async s=>assert(await $(s).evaluate(e=>document.activeElement===e),'focus '+s);
  const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+width);
  const feedback=async(s,re)=>assert.match(await $(s).innerText(),re);

  await open('fraction-common-denominator');
  await $('#fg-div').waitFor();
  await enter('#fg-div',2);
  await $('#fg-quot').fill('8');
  await click('#fg-short');
  await active('#fg-fast');
  await enter('#fg-fast','16.0');await feedback('#fg-feedback',/целое/);
  await enter('#fg-fast',8);await feedback('#fg-feedback',/16/);
  await click('#fg-long');
  assert.equal(await $('#fg-quot').inputValue(),'8');
  await click('#fg-short');
  assert.equal(await $('#fg-fast').inputValue(),'8');
  await enter('#fg-fast',16);
  await enter('#fg-m',1);await active('#fg-k');await enter('#fg-k',2);
  await $('#fg-v').fill('3');
  await click('#fg-split');await fit();
  assert.equal(await $('#fg-v').inputValue(),'3');
  await click('#fg-split');
  await enter('#fg-u',7);await feedback('#fg-feedback',/долей/);
  await enter('#fg-v',6);
  await enter('#fg-n',10);await feedback('#fg-feedback',/разного размера/);
  await enter('#fg-n',13);
  await click('#fg-try');
  await active('#fg-top');
  await enter('#fg-top',6);await active('#fg-bottom');await enter('#fg-bottom',24);
  await feedback('#fg-feedback',/размер доли/);
  const expression=await $('.fg-expression').innerText();
  await click('#fg-repair');
  assert.equal(await $('.fg-expression').innerText(),expression);
  await click('#fg-short');await enter('#fg-fast',16);
  await enter('#fg-m',1);await enter('#fg-k',2);
  await enter('#fg-u',5);await enter('#fg-v',2);await enter('#fg-n',7);
  await feedback('.fg-count',/решено 1$/);
  await click('#fg-try');await enter('#fg-top',9);await enter('#fg-bottom',16);
  await feedback('.fg-mark',/первой попытки/);
  assert.equal(await page.evaluate(allFractions),24);
  await $('#checkPrompt').waitFor();
  assert.equal(await $('#fraction-guided:visible').count(),0);

  await open('decimal-add-subtract');
  const input='#practiceAnswer input',extra='#dcExtraValue';
  const compare=async where=>{
    const area=await $(where+' .dc-square>span').evaluateAll(rects=>rects.map(r=>{
      const at=r.getBoundingClientRect();
      return at.width*at.height;
    }));
    assert.equal(area.length,2);
    assert(Math.abs(area[0]/area[1]-10)<0.03,'padding moved tenths to hundredths');
    await fit();
  };
  const snapshot=()=>page.evaluate(()=>[localStorage.getItem(window.__trainerDebug.SPEC.storageKey),localStorage.getItem('mathExamCourseProgress.v1')]);
  const tryAnswer=async(bad,re,good,first=false)=>{
    const before=await snapshot();
    await click('#dcTry');await active(extra);
    assert.equal(await $('#dcExtra [role=status]').innerText(),'');
    assert.equal(await $(extra).inputValue(),'');
    await fit();
    if(bad){await enter(extra,bad);await feedback('#dcExtra [role=status]',re)}
    if(bad==='5,21')await compare('#dcExtra');
    await enter(extra,good);
    await feedback('#dcExtra [role=status]',first?/первой попытки/:/исправлена/);
    assert.deepEqual(await snapshot(),before,'extra practice changed stored scores or draft');
    await fit();
    await click('#nextTask');
    assert.equal(await $('#dcExtra :visible').count(),0);
  };
  const exchange=async(wrong,correct,re)=>{
    const before=await snapshot();
    await click('#dcTrade summary');
    await $('#dcTradeValue').waitFor();
    await active('#dcTradeValue');
    assert.equal(await $('#dcValue').isVisible(),false);
    await enter('#dcTradeValue',wrong);await feedback('#dcTrade [aria-live]',re);
    await fit();
    for(const x of correct)await enter('#dcTradeValue',x);
    await active('#dcValue');
    await feedback('#decimalSteps [role=status]',/верный/);
    assert.deepEqual(await snapshot(),before,'exchange advanced a column by itself');
  };
  await enter(input,'3.39');
  await compare('#practiceFeedback');
  await click('#showSteps');
  await $('#decimalSteps button').getByText('2,04',{exact:true}).click();
  await compare('#decimalSteps');
  await enter(input,'3,75');
  await tryAnswer('5,21',/десятые/,'5.840');
  await enter(input,'4.52');
  await tryAnswer('1/0',/нулём/,'131/25',true);
  await click('#showSteps');
  for(let i=0;i<2;i++)await $('#decimalSteps button').getByText('Сотые под десятыми',{exact:true}).click();
  assert.equal(await $('#decimalSteps table').count(),1);
  assert.equal(await $('#decimalSteps tr:last-child .dc-current').innerText(),'?');
  await $('#decimalSteps button').getByText('Сотые под сотыми',{exact:true}).click();
  await enter('#dcValue',11);
  await exchange('abc',[1],/целое/);
  await enter('#dcValue',16);
  await exchange(16,[6],/10/);
  await enter('#dcValue',7);
  await enter(input,'7,61');
  await tryAnswer('6,72',/перенесли/,'6,82');
  await click('#showSteps');
  await $('#decimalSteps button').getByText('5,20',{exact:true}).click();
  await exchange(0,[10],/полоск/);
  await enter('#dcValue',3);
  await exchange(1,[11],/10/);
  await enter(input,'3,83');
  await tryAnswer('5,28',/порядок/,'4,72');
  await enter(input,'4,45');await feedback('#practiceFeedback',/порядок/);
  await click('#showSteps');
  await $('#decimalSteps button').getByText('Сотые под сотыми',{exact:true}).click();
  await $('#dcValue').fill('5');
  await click('#showSteps');
  assert.equal(await $(input).inputValue(),'4,45');
  await click('#showSteps');await active('#dcValue');
  assert.equal(await $('#dcValue').inputValue(),'5');
  await exchange(1,[10,9],/полоск/);
  await $('#dcValue').press('Enter');
  await page.reload();await $('#dcValue').waitFor();
  assert.equal(await $(input).inputValue(),'4,45');
  await feedback('#decimalSteps label',/9 − 4/);
  await enter('#dcValue',5);await enter('#dcValue',3);
  await enter(input,'3.55');
  await tryAnswer('4,33000001',/не округляя/,'4,33');
  await enter(input,'4,64');await tryAnswer('9,15',/знак/,'3,65');
  await enter(input,'4,15');await tryAnswer('',null,'6,25',true);
  await click('#decimalCheck');await $('#checkPrompt').waitFor();
  assert.equal(await $('#dcExtra:visible,#dcTrade:visible').count(),0);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width+'px · 12 examples, 24 independent fractions, 7 decimal pairs, touch/keyboard, exchanges, drafts and checkpoint OK');
}

(async()=>{
  verifyDecimals();
  const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||process.env.CHROMIUM_EXECUTABLE});
  try{for(const width of [320,390,1280])await lesson(browser,width)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
