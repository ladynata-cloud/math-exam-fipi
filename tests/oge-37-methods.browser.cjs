'use strict';
// node tests/oge-37-methods.browser.cjs
// Optional CHROMIUM_PATH points to an installed Chromium executable.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const route = '/oge/novye-zadaniya/';
const allowed = new Set([
  route, route+'index.html', '/assets/assistant/navigator-data.js',
  '/assets/assistant/navigator-widget.js','/assets/assistant/widget.css'
]);
const server = http.createServer((req,res)=>{
  const pathname = new URL(req.url,'http://localhost').pathname;
  if(!allowed.has(pathname)){res.writeHead(404);res.end();return;}
  const file = path.join(root,pathname===route?route+'index.html':pathname);
  const ext=path.extname(file);
  res.setHeader('Content-Type', ({'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8'})[ext]);
  fs.createReadStream(file).on('error',()=>{res.statusCode=404;res.end();}).pipe(res);
});

// Runs in a clean page. Read the lesson data as an oracle, drive only rendered controls.
// The independent answer key and ten entry links are checked by oge-37-types.cjs.
function checkLessons(){
  const el=id=>document.getElementById(id);
  const clean=s=>s.replace(/\s+/g,' ').trim();
  const text=node=>clean(node.textContent);
  const asText=html=>{
    const template=document.createElement('template');
    template.innerHTML=html;
    return text(template.content);
  };
  const counts={tasks:0,choices:0,empty:0,errors:0,hints:0,calculations:0,solutions:0};
  let label='';
  const verify=(ok,what)=>{
    if(!ok)throw Error(innerWidth+' px · '+current.key+' · '+label+' · '+what);
  };
  function fits(where){
    const width=document.documentElement.scrollWidth;
    verify(width<=innerWidth+1,where+' overflows the viewport ('+width+' px)');
  }
  function click(node){
    verify(node && !node.disabled && node.getClientRects().length,'inactive control '+node?.id);
    node.click();
  }
  const select=value=>click(el('answer').querySelector('button[data-v="'+value+'"]'));
  const submit=()=>click(el('check'));
  function checkHint(s){
    verify(el('hintbox').hidden,'hint revealed before request');
    click(el('hint'));
    verify(!el('hintbox').hidden && asText(s.h) && text(el('hintbox')).includes(asText(s.h)),'wrong hint');
    verify(!state.ok && !progress.has(current.key),'hint credited');
    fits('hint');
    counts.hints++;
  }
  function enterAnswer(s){
    if(s.c)select(s.a);
    else if(s.euler || s.line){
      s.a.forEach((bit,i)=>{if(bit)select(i);});
    }else{
      const inputs=el('answer').querySelectorAll('input'),values=[].concat(s.a);
      verify(inputs.length===values.length,'wrong input count');
      inputs.forEach((input,i)=>{
        input.value=String(values[i]).replace('.',',');
        input.dispatchEvent(new Event('input',{bubbles:true}));
      });
    }
  }
  for(const item of all){
    loadTask(item);
    label='start';
    verify(current.key===item.key && !state.solo && !progress.has(item.key),'expected a fresh lesson');
    const reasons=[];
    for(let phase=0;phase<2;phase++){
      label=phase===0?'recognition':'plan';
      const s=step;
      verify(state.phase===phase && !state.ok && s.a===0 && s.c?.length===3,'expected three options');
      verify(text(el('prompt')).includes(asText(s.q)) && asText(s.q),'question missing');
      verify(new Set(s.c.map(asText)).size===3,'duplicate options');
      for(let n=0;n<3;n++){
        const button=el('answer').querySelector('button[data-v="'+n+'"]');
        verify(button && text(button)===asText(s.c[n]) && button.getAttribute('aria-pressed')==='false','incorrect choice '+n);
      }
      const wrong=[s.wrong?.[1],s.wrong?.[2]];
      verify(wrong.every(message=>message && asText(message)) && asText(wrong[0])!==asText(wrong[1]),'missing distinct feedback');
      fits('options');
      submit();
      verify(!state.ok && state.phase===phase && !progress.has(item.key) && text(el('result')),'empty answer accepted or ignored');
      counts.empty++;
      for(const n of [1,2]){
        select(n); submit();
        const response=el('result').cloneNode(true);
        if(response.firstElementChild?.matches('b') && text(response.firstElementChild)==='Попробуйте ещё раз'){
          response.firstElementChild.remove();
        }
        verify(!state.ok && state.phase===phase && !progress.has(item.key),'wrong choice credited');
        verify(text(response)===asText(s.wrong[n]),'wrong explanation for '+n+': '+text(response));
        fits('feedback '+n);
        counts.errors++;
      }
      checkHint(s);
      select(s.a);submit();
      verify(state.ok && !progress.has(item.key),'a method choice must not solve the task');
      const why=asText(s.why);
      verify(why && text(el('result')).includes(why),'missing explanation of correct choice');
      if(item.g.id==='6'&&phase===1)verify(why.includes('Сложи числители, знаменатель оставь прежним'),'ambiguous fraction rule');
      reasons.push(why);
      fits('reason');
      counts.choices++;
      submit();
    }
    for(const [k,s] of item.t.steps.entries()){
      label='calculation '+(k+1);
      verify(!state.ok && step.q===s.q && !progress.has(item.key),'calculation skipped or credited early');
      checkHint(s);
      if(item.g.id==='6'&&k===item.t.steps.length-1){
        const sum=el('hintbox').querySelector('.frac');
        verify(sum&&sum.children[0].textContent===String(item.t.steps[k-1].a)&&
          sum.children[1].textContent===String(item.t.steps[k-2].a),'hint must reuse the preceding sum');
      }
      enterAnswer(s); submit();
      verify(state.ok && text(el('result')).includes(asText(s.why)),'valid answer rejected or reasoning missing');
      fits('calculation result');
      counts.calculations++;
      if(k+1<item.t.steps.length)submit();
    }
    label='solution';
    verify(progress.get(item.key)===1,'guided work needs mark 1');
    click(el('explain'));
    const solution=el('solution');
    verify(!solution.hidden && reasons.every(why=>text(solution).includes(why)),'solution omits recognition or plan');
    verify(item.t.steps.every(s=>text(solution).includes(asText(s.why))),'solution omits a calculation');
    verify(progress.get(item.key)===1,'solution changed mark');
    fits('solution');
    counts.solutions++;
    counts.tasks++;
  }
  verify(progress.size===247 && [...progress.values()].every(mark=>mark===1),'unexpected final marks');
  return counts;
}

// All transfers start through the same control as the learner. Use a new
// context per run so "unseen" really means an untouched, different example.
async function checkTransfers(){
  const el=id=>document.getElementById(id);
  const assert=(ok,reason)=>{if(!ok)throw Error(current.key+' '+reason);};
  const press=id=>el(id).click();
  const next=async id=>{
    const change=new Promise(resolve=>window.addEventListener('hashchange',resolve,{once:true}));
    press(id);await change;
  };
  function answer(bad=false){
    if(step.line){
      const bits=step.a.slice();
      if(bad)bits[bits.indexOf(0)]=1;
      bits.forEach((v,i)=>{if(v!==state.values[i])el('answer').querySelector('[data-v="'+i+'"]').click();});
    }else{
      const values=[].concat(step.a);
      el('answer').querySelectorAll('input').forEach((input,i)=>{
        input.value=String(values[i]+(bad?1:0));input.dispatchEvent(new Event('input',{bubbles:true}));
      });
    }
    press('check');
  }
  function pick(index){
    assert(el('explain').hidden&&el('hint').hidden&&el('previous').hidden,'transfer exposed help');
    el('answer').querySelector('[data-v="'+index+'"]').click();
    press('check');
    assert(!el('result').textContent&&!progress.has(current.key),'premature verdict');
  }
  let checked=0;
  for(const g of groups){
    const source=all.find(x=>x.g===g);
    for(const scenario of ['pass','cue','plan','calc']){
      loadTask(source);
      await next('transfer');
      const target=current;
      assert(target.g===g&&target!==source&&state.trial&&!state.repeat,'wrong transfer target');
      assert(target.t.q!==source.t.q||target.t.art!==source.t.art,'duplicate transfer');
      assert(state.phase===1,'plan must come first');
      press('check');
      assert(state.phase===1&&!state.ok,'empty plan accepted');
      pick(scenario==='plan'?2:0);
      assert(state.phase===0,'missing justification');
      pick(scenario==='cue'?1:0);
      assert(state.solo&&state.trial,'missing final answer');
      press('check');
      assert(state.trial&&!state.ok&&!progress.has(target.key),'empty answer accepted or leaked');
      answer(scenario==='calc');
      if(scenario==='pass'){
        assert(state.ok&&state.diagnosis==='passed'&&progress.get(target.key)===2,'clean transfer lost');
      }else{
        assert(!state.ok&&state.assisted&&!progress.has(target.key)&&state.diagnosis===scenario,'incorrect credit or diagnosis');
        if(scenario==='calc'){
          answer();
          assert(state.ok&&progress.get(target.key)===1&&state.diagnosis==='calc','retry counted as clean');
        }else{
          assert(state.phase===(scenario==='plan'?1:0)&&!state.trial&&el('result').textContent.includes('Твой выбор'),'missing corrective lesson');
          loadTask(target);
          assert(state.correction&&state.assisted&&el('result').textContent.includes('Твой выбор'),'lost correction');
          press('alone');answer();
          assert(progress.get(target.key)===1&&state.diagnosis===scenario,'mode change erased error');
        }
      }
      assert(document.documentElement.scrollWidth<=innerWidth+1,'transfer overflow');
      checked++;
    }
  }
  const lastGroup=current.g;
  await next('mix');
  assert(current.g!==lastGroup&&state.trial,'mixed practice did not switch type');
  pick(0);
  return {checked,key:current.key};
}

function checkCredit(){
  const click=id=>document.getElementById(id).click();
  const verify=(ok,why)=>{if(!ok)throw Error(current.key+' '+why);};
  const answer=value=>{
    const input=document.querySelector('#answer input');
    input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));click('check');
  };
  const choose=value=>{document.querySelector('#answer [data-v="'+value+'"]').click();click('check');};
  loadTask(byKey.get('6/1'));click('alone');
  for(const value of ['17.5000000005','17.500000000000000000001','175000000000000000001/10000000000000000000','17,5/0','17.5/1/1','']){
    answer(value);
    verify(!state.ok&&!progress.has('6/1'),'credited '+value);
  }
  answer('35/2');
  verify(state.ok&&progress.get('6/1')===1,'equivalent fraction or retry incorrect');
  for(const value of ['.5','0,50','1,5/3','−1/−2','+0,5','1 / 2']){
    verify(getFeedback({a:0.5},[value])[0]===true,'valid equivalent rejected '+value);
  }
  loadTask(byKey.get('6/3'));begin(false,false,true);render();
  choose(1);click('restart');choose(0);choose(0);answer('6');
  verify(state.ok&&state.diagnosis!=='passed'&&progress.get('6/3')===1,'restart erased submission');
  for(const [a,b] of [['6/2','6/5'],['10.7/8','10.7/30'],['20.8/3','20.8/5']]){
    const source=byKey.get(a),duplicate=byKey.get(b);
    verify(source.t.q===duplicate.t.q&&source.t.art===duplicate.t.art,'fixture mismatch');
    loadTask(source);begin(false,false,true);render();
    loadTask(duplicate);click('explain');loadTask(source);
    choose(0);choose(0);
    document.querySelectorAll('#answer input').forEach((input,i)=>{
      input.value=String([].concat(step.a)[i]);
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    click('check');
    verify(state.ok&&state.diagnosis!=='passed'&&progress.get(a)===1,'duplicate exposed solution');
  }
  loadTask(byKey.get('6/4'));begin(false,false,true);render();
  choose(0);choose(0);answer('3.6');click('explain');loadTask(current);
  verify(state.ok&&!state.assisted&&state.diagnosis==='passed'&&progress.get('6/4')===2,'post-solve help rewrote history');
  // Saved prior to method selection. A partially entered old step must survive.
  const legacy={solo:false,k:0,ok:false,hint:false,shown:false,assisted:false,values:['13,'],order:[]};
  put('work.6/6',legacy);loadTask(byKey.get('6/6'));
  verify(state.phase===undefined&&document.querySelector('#answer input').value==='13,','legacy draft lost');
  click('guide');verify(state.phase===0,'no path from legacy draft into method training');
  return true;
}

// Submit actual fractions, not precomputed decimal approximations. These inputs
// model typical errors. Only the final, corrected entry should earn a mark.
function checkFractionFeedback(){
  const el=id=>document.getElementById(id);
  const press=id=>el(id).click();
  let attempts=0,problems=0;
  function check(value,why){if(!value)throw Error(current.key+' '+why);}
  function enter(raw){
    const input=el('answer').querySelector('input');
    input.value=raw;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    press('check');
  }
  function exercise(key,errors,correct){
    loadTask(byKey.get(key));
    press('alone');
    for(const [raw,phrase] of errors){
      enter(raw);
      const message=el('result').textContent;
      check(!state.ok&&!progress.has(key),'false credit for '+raw);
      check(message.includes(phrase),raw+' → '+message);
      if(phrase!=='Доля найдена верно')check(!message.includes('Доля найдена верно'),'approximation praised');
      check(document.documentElement.scrollWidth<=innerWidth+1,'wide feedback');
      attempts++;
    }
    press('hint');
    if(current.g.id==='6'){
      check(el('hintbox').textContent.includes('Сначала сложи дроби'),'solo hint skipped the sum');
      check(!el('hintbox').querySelector('.frac'),'solo hint leaked intermediate sum');
    }
    enter(correct);
    check(state.ok&&progress.get(key)===1,'invalid retry mark');
    problems++;
  }
  const sums=['36','15','16','15/2','30/2','209/4'];
  const inverses=['72','30','32','15','30','121'];
  const answers=['17,5','36/5','6','3,6','7,2','28'];
  sums.forEach((v,i)=>{
    const errors=[[v,'сложить отдельно числители'],[inverses[i],'обратить каждое']];
    if(i===5)errors.push(['60,5','После сокращения']);
    exercise('6/'+(i+1),errors,answers[i]);
  });
  exercise('10.1/3',[['50/15','не превышает 1'],['10/3','не превышает 1'],['35/50','не произойдёт']],'3/10');
  exercise('10.2/1',[['26/14','число чёрных'],['13/7','число чёрных'],['7/20','чёрный маркер']],'13/20');
  exercise('10.3/2',[['16/26','первого выбора'],['8/13','первого выбора'],['16/25','Зелёных тоже'],
    ['15/26','Уменьшите и общее'],['24/65','только второго выбора']],'15/25');
  exercise('10.4/1',[['13/25','орлам'],['1/25','одной решке']],'12/25');
  for(const n of [2,6,7]){
    const up=n!==7;
    const errors=[[up?'6/36':'3/36','Доля найдена верно'],[up?'1/6':'1/12','Доля найдена верно'],
      [up?'0,166666667':'0,083333333','Осталось округлить'],[up?'0,170000001':'0,080000001','Разделите число']];
    if(up)errors.push(['0,16','увеличьте число сотых']);
    exercise('10.5/'+n,errors,up?'0,17':'0,08');
  }
  return {problems,attempts};
}

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    for(const width of [320,1280]){
      const ctx=await browser.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
      try{
        const page=await ctx.newPage(),errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url());});
        await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
        assert.equal((await page.goto(origin+route)).status(),200);
        await page.locator('#check').waitFor();
        const result=await page.evaluate(checkLessons);
        assert.deepEqual(result,{tasks:247,choices:494,empty:494,errors:988,hints:1251,calculations:757,solutions:247});
        await page.reload();
        assert.equal(await page.evaluate(()=>[...progress.values()].filter(mark=>mark===1).length),247);
        await page.evaluate(()=>localStorage.clear());
        await page.reload();
        const transfer=await page.evaluate(checkTransfers);
        assert.equal(transfer.checked,148);
        await page.reload();
        assert.deepEqual(await page.evaluate(()=>[current.key,state.phase,state.picks]),[transfer.key,0,[null,0]]);
        await page.evaluate(()=>localStorage.clear());
        await page.reload();
        assert.equal(await page.evaluate(checkCredit),true);
        await page.evaluate(()=>localStorage.clear());
        await page.reload();
        const fractions=await page.evaluate(checkFractionFeedback);
        assert.deepEqual(fractions,{problems:13,attempts:40});
        console.log('OGE_FRACTION_FEEDBACK_OK',width,fractions);
        assert.deepEqual(errors,[]);
        console.log('OGE_37_CREDIT_OK',width);
        console.log('OGE_37_TRANSFER_OK',width,transfer.checked);
        console.log('OGE_37_METHODS_BROWSER_OK',width,JSON.stringify(result));
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
