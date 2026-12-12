'use strict';
// Regression tests only. Network is blocked. Browser time is virtual, not pupil evidence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const source=process.env.RECALL_HTML||path.join(__dirname,'../books/oge-practice/index.html');
const html=fs.readFileSync(source,'utf8'),origin='https://mathexam.space/books/oge-practice/';
const bank=JSON.parse(html.match(/id="recallBank">([\s\S]*?)<\/script>/)[1]);
const day=86400000,t0=Date.UTC(2026,11,13,9,0),problems=new Set();
assert.equal(Object.keys(bank).length,76);
for(const [id,pair] of Object.entries(bank)){
  assert.equal(pair.length,2,id);
  for(const q of pair){
    for(const field of ['question','answer','wrong','proof','hint','cue'])assert(q[field].trim(),id+' '+field);
    const value=n=>Number(n.replace('−','-').replace(',','.'));
    for(const n of [q.answer,q.wrong])assert.match(n,/^[−-]?\d+([,.]\d+)?$/);
    assert.notEqual(value(q.answer),value(q.wrong),id);
    assert(!problems.has(q.question),'Duplicate: '+q.question);problems.add(q.question);
    if(['61','62','63','64','d03','d01'].includes(id))assert(q.paper);
  }
}
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROME75,headless:true});
 const errors=[];
 try{
  for(const width of (process.env.RECALL_WIDTHS||'320,390,768,1280').split(',').map(Number)){
    const ctx=await b.newContext({viewport:{width,height:780},timezoneId:'Asia/Novosibirsk',locale:'ru-RU',serviceWorkers:'block'});
    await ctx.route('**/*',r=>{
      if(r.request().url().startsWith(origin))return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
      errors.push(r.request().url());return r.abort();
    });
    let virtual=t0;
    await ctx.addInitScript(now=>{window.virtual=now;Date.now=()=>window.virtual;},t0);
    ctx.on('page',pg=>{pg.setDefaultTimeout(4500);pg.on('pageerror',e=>errors.push(String(e)));});
    const p=await ctx.newPage();
    const jump=async (t,query='')=>{virtual=t;await p.goto(origin+query);await p.evaluate(n=>{virtual=n;routeFromAddress();},t);};
    await jump(t0);
    const report=await p.evaluate(({t0,day})=>{
      const check=(v,m)=>{if(!v)throw Error(m+' at '+active+' '+location.search);};
      const items=JSON.parse($('recallBank').textContent);
      const old=new Set(all.flatMap(c=>c.problems.map(q=>q.question)));
      let fresh=0,helped=0,drawer=0,maxY=0;
      const submit=s=>{$('recallInput').value=s;$('recallForm').requestSubmit();};
      const fit=()=>check(document.documentElement.scrollWidth<=innerWidth+1,'overflow');
      for(const c of all){
        const k=c.key;
        for(const mode of ['solo','guided']){
          localStorage.clear();virtual=t0;
          openCard(k,c.pages[0]);record=blank();save();draw();
          for(const q of c.problems){
            $('answer').value=q.answer;$('form').requestSubmit();
            if(record.i!==2)$('next').click();
          }
          const snapshot=JSON.stringify(record);
          check(recall.state(k).due===t0+2*day,'wrong due');
          virtual=t0+2*day-1;check(!recall.state(k).ready,'too soon');
          for(const i of [1,2]){
            virtual=t0+(i===1?2:7)*day;
            const q=items[k][i-1];
            check(!old.has(q.question),'reused question');
            openCard(k,c.pages[0]);check(recall.busy()&&$('task').hidden&&$('picker').hidden,'previous proof exposed');
            check($('recallInput').value===''&&!$('recallProof').textContent&&!$('recallTip').textContent,'prior answer');
            check($('recallStep').textContent.includes('После перерыва'),'missing due label');
            maxY=Math.max(maxY,Math.ceil($('recallForm').getBoundingClientRect().bottom+scrollY));fit();
            submit('');check(!recall.state(k).results[i-1],'empty graded');
            if(mode==='guided'){
              submit(q.wrong);check(!$('recallProof').textContent&&$('recallTip').textContent,'missing cue');
              $('recallHelp').click();check($('recallTip').textContent&&!$('recallReveal').hidden,'no hint');
              helped++;
            }else fresh++;
            submit(q.answer.replace(',','.'));
            check($('recallForm').hidden&&$('recallProof').textContent,'missing solution');
            check(recall.state(k).results[i-1]?.grade===mode,'misgraded');
            check($('recallPaper').hidden===!written[k],'wrong written task');
            check(!$('recall').querySelector('svg')||!/NaN|Infinity/.test($('recallFigure').innerHTML),'invalid figure');
            fit();
            if(mode==='solo'&&i===1){
              $('recallRetry').click();submit(q.wrong);$('recallReveal').click();
              check(recall.state(k).results[0].grade===mode,'overwrote first result');
            }
            $('recallOrigin').click();
            check(!recall.busy()&&snapshot===JSON.stringify(record),'lost original');
            if(i===1){check(recall.state(k).due===t0+7*day,'wrong second date');check(!recall.state(k).ready,'both tasks on one day');}
          }
          if(mode==='solo'){
            $('again').click();check(!recall.state(k).i&&record.repeat,'reset evidence');
            $('choose').click();$('find').value='';search();check(!!$('reviewHome').querySelector('details'),'no schedule');drawer++;
          }
        }
      }
      localStorage.clear();return {fresh,helped,drawer,maxY};
    },{t0,day});
    assert.equal(report.fresh,152);assert.equal(report.helped,152);assert.equal(report.drawer,76);
    console.log(width,report);
    // A single exercise may appear on several pages. The schedule keeps the reader's page.
    await jump(t0,'?t=01&p=4');
    await p.evaluate(()=>{record={...blank(),i:2,grades:['solo','solo','solo']};save();draw();});
    await jump(t0+2*day,'');
    await p.locator('#reviewHome > button').click();
    assert.match(await p.locator('#recallPage').textContent(),/Стр. 4 /);
    await p.locator('#recallList').click();
    assert.equal(await p.locator('#find').inputValue(),'4');
    await p.evaluate(()=>localStorage.clear());
    await jump(t0,'?t=40&p=31');
    await p.evaluate(()=>{record={...blank(),i:2,grades:['guided','solo','seen']};save();draw();});
    await jump(t0+2*day,'?t=40&p=31');
    await p.locator('#recallForm').waitFor();
    assert.match(await p.locator('#recallQuestion').textContent(),/√|кор[еян]/i);
    const q=bank.roots[0],peer=await ctx.newPage();
    await peer.goto(origin+'?t=40&p=31&edition=79&review=1');
    await peer.locator('#recallHelp').click();
    await p.waitForFunction(()=>!!document.getElementById('recallTip').textContent);
    await p.fill('#recallInput',q.answer);await p.press('#recallInput','Enter');
    await peer.locator('#recallProof').waitFor({state:'hidden'});
    await peer.waitForFunction(()=>document.getElementById('recallForm').hidden);
    assert.equal(await peer.evaluate(()=>recall.state('roots').results[0].grade),'guided');
    await peer.close();
    await p.reload();assert.equal(await p.locator('#recallProof').textContent(),'');
    await p.locator('#recallNext').click();assert(await p.locator('#recallProof').textContent());
    await p.locator('#recallList').click();assert.equal(await p.locator('#find').inputValue(),'31');
    await jump(t0+10*day,'?t=40&p=11');assert.equal(await p.evaluate(()=>recall.state('40').start),undefined);
    await jump(t0+12*day,'?t=42&p=12');
    await p.evaluate(()=>{recall.plan('42');recall.open('42',1);});
    await p.fill('#recallInput',bank['42'][0].answer);await p.press('#recallInput','Enter');
    assert.equal(await p.evaluate(()=>recall.state('42').results[0].grade),'warmup');
    await p.goBack();assert(await p.locator('#task').isVisible());
    await p.goForward();assert(await p.locator('#recall').isVisible());
    await p.evaluate(()=>{localStorage.clear();recall.plan('42');virtual+=9*86400000;recall.open('42',1);});
    await p.locator('#recallHelp').click();await p.locator('#recallReveal').click();
    assert.equal(await p.evaluate(()=>recall.state('42').due),virtual+11*day);
    assert.equal(await p.evaluate(()=>recall.state('42').results[0].grade),'seen');
    await ctx.close();
  }
  const offline=await b.newPage({viewport:{width:320,height:680}});
  await offline.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
  await offline.goto(require('node:url').pathToFileURL(source).href+'?t=42&p=12&review=2');
  await offline.fill('#recallInput',bank['42'][1].answer);await offline.press('#recallInput','Enter');
  assert(await offline.locator('#recallProof').isVisible());
  assert(await offline.locator('#storage').isVisible());
  assert.deepEqual(errors,[]);console.log('RECALL_OK');
 }finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
