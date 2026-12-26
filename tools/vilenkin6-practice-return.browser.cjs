'use strict';
// Run from repo root with Playwright available. Browser requests use local files only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),folder='courses/vilenkin-6-part-1';
const dir=path.join(root,folder),M=require(path.join(dir,'textbook-math.js'));
const tasks=[...'ABCD'].flatMap(c=>require(path.join(dir,'textbook-data/units-'+c+'.json'))).flatMap(u=>
  u.tasks.filter(t=>t.role==='practice').map(t=>({...t,uid:u.id})));
const code=fs.readFileSync(path.join(dir,'textbook-course.js'),'utf8');
const data=JSON.parse(code.split('const secondPractice = ')[1].split(';\n  function practicePicture')[0]);
const gcd=(x,y)=>y?gcd(y,x%y):x,lcm=(x,y)=>x*y/gcd(x,y);
const div=n=>Array.from({length:n},(_,i)=>i+1).filter(d=>!(n%d));
const union=(x,y)=>[...new Set(div(x).concat(div(y)))].sort((a,b)=>a-b).join(';');
const common=(x,y)=>div(x).filter(d=>!(y%d)).join(';');
function pair(a,b,c,d){const m=lcm(b,d);return [a*m/b+'/'+m,c*m/d+'/'+m].join(';');}
const sales=[90,30,120,120];
const expected=[
  15/35,4+5/9,6.2-3.8,(4/9)/(2/27),(123+132+125+130)/400,(3+5+5+4+5)/5,2*6.4-8,(24+18)/3,
  700/20,12/.04,36/240*100,320*.65,sales.indexOf(Math.min(...sales))+1,sales.indexOf(360/4)+1,
  sales[3]===sales[0]+sales[1]?'Да':'Нет',sales[0]>sales[3]?'Да':'Нет','Прямоугольный','Равносторонний',
  180-38-71,[(180-74)/2,(180-74)/2,74].join(';'),[2,4,6,8].map(n=>n*11).join(';'),[4,8,12,16,20].filter(n=>n>12).join(';'),
  common(12,18),union(6,10),180,150,550,1001,gcd(48,60),gcd(26,104),[36,54,42].reduce(gcd),gcd(35,49),
  lcm(48,72),lcm(28,42),[8,12,48].reduce(lcm),[8,10,12].reduce(lcm),lcm(18,24),[7,14,42].reduce(lcm),
  pair(7,18,5,12),pair(3,8,7,20),pair(4,21,5,14),pair(5,24,13,36),
  3/4-2/5,7/12+3/8,7/8-6/12,Math.max(7/18,5/12),3+5/6+2+3/4,4+2/5+3/15,5-3/8,8+5/6-3-3/4,
  (1+5/6)*3/4,(1+5/7)*(2+1/3),.45*5/6,5.5*2.25,.45*80,1.75*120,84*5/7,40*(1-.35),
  (19/20-3/4)*20,(3+2/9)*(4+1/3)+(3+2/9)*(4+2/3),3/11+5/11,2/3+1/12-5/12,
  (5/6)/(25/36),.7/14,(3/8)/(2+1/4),.84/.2,1.2/.4,3.75/(1-2/5),24*.3/(2/5),276/1.15,
  8/(4/7),7/12/3,2.4/(1+1/3),2.7/1.2+1.5/3.6,'5/8;3/8','8/25;32',.7/.3,9/12>14/20?'Лена':'Ира',
  36*6===27*8?'Да':'Нет',18*7.5/30,12.6*3.5/4.2,15.6*.5/6,'Обратная','Прямая',12.8/8*6,54/150*100,
  54e6/36,375e5/5e6,[8*3/2,8*3/6].join(';'),2.5*4*3,'AB',[2*4-3,2].join(';'),[8-2,6-1].join(';'),'Нет',
  2*2.1*22/7,37.68/3.14,[31.4/3.14,3.14*25].join(';').replace('.',','),'Окружность'
];
assert.equal(tasks.length,98);assert.equal(expected.length,98);assert.equal(Object.keys(data).length,98);
assert.equal(new Set(tasks.map(t=>t.uid)).size,24);
assert.equal(new Set(Object.values(data).map(d=>d[1])).size,98);
for(const [i,t] of tasks.entries()){
  const [cue,q,answers,solution,type]=data[t.id];
  assert.ok(cue.length>38&&solution.length>20&&q!==t.prompt,t.id);
  for(const key of answers){
    assert.ok(M.check(key,answers,type).ok,t.id);
    assert.ok(!M.check(key,t.answer,t.answerType).ok,t.id+' reused original answer');
  }
  for(const a of [t.answer].flat()){
    if(t.answerType!=='self-check')assert.ok(M.check(a,t.answer,t.answerType).ok,t.id);
    assert.ok(!M.check(a,answers,type).ok,t.id+' accepts previous answer');
  }
  if(typeof expected[i]==='string')assert.equal(answers[0],expected[i],t.id);
  else{
    const r=type==='prime-factors'?M.primeProduct(answers[0]):M.parse(answers[0]);
    assert.ok(Math.abs(Number(r.n)/Number(r.d)-expected[i])<1e-8,t.id);
  }
}
console.log('V6_KEYS_OK',tasks.length);
const wrong=type=>({'prime-factors':'2 · 2','fixed-denominator-pair':'1/13;2/13','ordered-pair':'101;999','reduced-fraction':'999/71','improper-fraction':'999/71',mixed:'99 1/2',decimal:'999,5',fraction:'999/71'}[type]||'999');
const base='https://practice.invalid/'+folder+'/textbook.html';
const key='mathexam-vilenkin6-textbook-2024-v1';
async function handle(route){
  const u=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
  if(u.origin!=='https://practice.invalid'||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
  return route.fulfill({path:file});
}
async function run(browser,width,blocked=false){
  const p=await browser.newPage({viewport:{width,height:820}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(7500);p.setDefaultNavigationTimeout(120000);
  if(blocked)await p.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{get(){throw Error('disabled');}}));
  await p.route('**/*',handle);
  const el=s=>p.locator(s),press=s=>el(s).press('Enter');
  const current=t=>p.waitForFunction(([k,id])=>window.VilenkinTextbook?.ready&&document.querySelector('.work')&&JSON.parse(localStorage.getItem(k)||'{}').last?.includes(encodeURIComponent(id)),[key,t.id]);
  const saved=()=>p.evaluate(k=>localStorage.getItem(k),key);
  const size=async id=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflow '+width);
  let images=0,svg=0,wrongCount=0;
  for(const [i,t] of tasks.entries()){
    await p.goto(base+'#unit/'+t.uid+'/task/'+encodeURIComponent(t.id));await current(t);
    const [cue,q,answers,solution,type,verify,method,picture]=data[t.id];
    assert.equal(await el('#trial-toggle').count(),0,t.id+' before attempt');
    if(t.visual?.type==='image'){assert.ok(await el('.task-image').evaluate(async e=>{await e.decode();return e.naturalWidth&&e.alt.length>18;}));images++;}
    if(t.answerType!=='self-check'){
      if(t.options?.length)await el('[data-option]').evaluateAll((buttons,answer)=>buttons.find(b=>!answer.includes(b.dataset.option)).click(),[t.answer].flat());
      else await el('#answer').fill(wrong(t.answerType));
    }
    await press('#answer-form [type=submit]');
    const note=await el('.work .feedback').innerText();
    assert.doesNotMatch(note,/Сверь числа с условием/,t.id);
    assert.ok(note.length>15,t.id);wrongCount++;
    await size(t.id);
    if(i%12===0||i===41||i===91){
      await p.reload();await current(t);
      assert.equal(await el('.work .feedback').innerText(),note);
    }
    const original=await saved();
    await press('#trial-toggle');
    assert.ok(await el('#trial-input').evaluate(e=>e===document.activeElement));
    assert.equal(await el('#trial-details').innerText(),'');
    assert.ok(await el('#trial-method').isHidden()&&await el('#trial-solution').isHidden());
    if(picture){assert.ok((await el('#trial-box svg').getAttribute('aria-label')).length>15);svg++;}
    await press('#trial-input');
    assert.ok(await el('#trial-solution').isHidden());
    if(t.answerType!=='self-check'){
      await el('#trial-input').fill(String([t.answer].flat()[0]));await press('#trial-input');
      assert.match(await el('#trial-feedback').innerText(),/ответ к исходному условию/,t.id);
      assert.equal(await el('#trial-details').innerText(),'');
    }
    await el('#trial-input').fill(wrong(type));await press('#trial-input');
    assert.equal(await el('#trial-feedback').innerText(),cue,t.id);
    await size(t.id);
    if(blocked){assert.match(await el('#trial-storage').innerText(),/только/);break;}
    if(i===0||i===41||i===91){
      await p.reload();await current(t);
      assert.equal(await el('#trial-input').inputValue(),wrong(type));
      assert.equal(await el('#trial-feedback').innerText(),cue);
    }
    await press('#trial-method');await press('#trial-check');
    assert.ok(await el('#trial-hint').isVisible()&&await el('#trial-plan').isVisible());
    assert.equal(await el('#trial-details').innerText(),'');
    assert.equal(await el('#trial-hint').innerHTML(),M.fmt(method));
    assert.ok(verify.length>24&&verify!==cue,t.id);
    assert.equal(await el('#trial-plan').innerHTML(),M.fmt(verify));
    if(i!==1){
      await press('#trial-solution');assert.match(await el('#trial-details').innerText(),/Разбор/);
    }
    await size(t.id);
    if(i%12===0){
      await el('#trial-input').fill('13/');
      await p.reload();await current(t);
      assert.equal(await el('#trial-input').inputValue(),'13/');
      assert.ok(await el('#trial-details').isVisible());
      assert.equal(await el('#trial-feedback').innerText(),'');
    }
    await el('#trial-input').fill(answers[0]);await press('#trial-input');
    assert.match(await el('#trial-feedback').innerText(),i===1?/Верно с подсказкой/:/Верно после разбора/);
    await press('#trial-back');assert.ok(await el('#trial-box').isHidden());
    assert.equal(await saved(),original,t.id+' changed course progress');
    await press('#trial-toggle');assert.match(await el('#trial-note').innerText(),/Знакомая/);
    if(i===1){
      await press('#trial-solution');
      assert.match(await el('#trial-feedback').innerText(),/Верно с подсказкой/);
      await press('#trial-input');
      assert.match(await el('#trial-feedback').innerText(),/Верно после разбора/);
    }
    if(i===0){
      await el('#answer').fill(t.answer);await press('#answer-form [type=submit]');
      assert.equal(JSON.parse(await saved()).tasks[t.id].status,'independent');
    }
  }
  if(!blocked){
    const t=tasks[2];
    await p.goto(base+'#unit/'+t.uid+'/task/'+encodeURIComponent(t.id));await current(t);
    await el('#answer').fill(t.answer);await press('#answer-form [type=submit]');
    assert.equal(JSON.parse(await saved()).tasks[t.id].status,'independent');
    // Fresh context: no assistance sought on the check itself.
    const extra=await browser.newPage({viewport:{width,height:820}});
    await extra.route('**/*',handle);
    await extra.goto(base+'#unit/'+t.uid+'/task/'+encodeURIComponent(t.id),{timeout:120000});
    await extra.locator('#answer').fill(t.answer);await extra.locator('#answer-form [type=submit]').press('Enter');
    await extra.locator('#trial-toggle').press('Enter');
    await extra.locator('#trial-input').fill(data[t.id][2][0]);await extra.locator('#trial-input').press('Enter');
    assert.match(await extra.locator('#trial-feedback').innerText(),/без подсказки/);
    await extra.locator('#trial-solution').press('Enter');await extra.reload();
    assert.match(await extra.locator('#trial-feedback').innerText(),/без подсказки/);
    await extra.locator('#trial-input').press('Enter');
    assert.match(await extra.locator('#trial-feedback').innerText(),/после разбора/);
    await extra.close();
  }
  assert.deepEqual(errors,[]);
  if(!blocked)assert.deepEqual([wrongCount,images,svg],[98,14,10]);
  console.log('V6_RETURN_OK',width,{wrongCount,images,svg,blocked});await p.close();
}
(async()=>{const b=await chromium.launch();try{await run(b,320);await run(b,1280);await run(b,320,true);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
