'use strict';
// Run from the repository root with Playwright available on NODE_PATH.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.cwd(),C=require(path.join(root,'trainers/college-logarithms/core.js'));
const url='https://mathexam.space/trainers/college-logarithms/index.html';
const pairs=[
 ['x − 3','> 3','(11; +∞)','[11; +∞)'],
 ['x + 3','≤ 2','(-3; 1]','(-3; 1)'],
 ['x − 1','> 3','(1; 9/8)','(1; 9/8]'],
 ['x + 2','≤ -2','[2; +∞)','(2; +∞)'],
 ['x − 2','≥ 1','[5; +∞)','(5; +∞)'],
 ['x − 2','< 2','(19/9; +∞)','[19/9; +∞)']
];
async function run(b,width){
 const context=await b.newContext({viewport:{width,height:820}});
 const p=await context.newPage(),errors=[];
 p.setDefaultTimeout(8000);
 const el=s=>p.locator(s),press=s=>el(s).press('Enter'),read=s=>el(s).innerText();
 const snap=()=>p.evaluate(()=>window.LogCourseApp.snapshot().state);
 const ready=()=>p.waitForFunction(()=>window.LogCourseApp!==undefined);
 const reload=async()=>{await p.reload();await ready();};
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
  [...document.querySelectorAll('#interval-repeat *,#interval-methods *,#hint-text,#feedback,#hint')].filter(e=>e.getClientRects().length)
  .every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+1;})),width+' overflow');
 p.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async r=>{
  const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
  if(u.origin!==new URL(url).origin||!file.startsWith(root+path.sep))return r.abort();
  return r.fulfill({path:file});
 });
 try{
  await p.goto(url+'?task=inequalities-1');await ready();
  for(const [j,[arg,sign,answer,wrong]] of pairs.entries()){
   const t=C.task('inequalities-'+(j+1));
   await p.selectOption('#task',t.id);
   assert.equal(await el('#interval-repeat,#interval-methods').count(),0);
   assert.equal((await snap()).hint,0);
   const {a,h,c}=t.audit,cut=h+a**c;
   const bad=['Недопустимо','['+h+'; +∞)',a>1?'Меняется':'Сохраняется',h?C.E.formatNumber(a**c):'3','['+h+'; +∞)'];
   for(const [i,s] of t.steps.entries()){
    const send=async v=>{
     if(s.kind==='choice')await el('#answer').selectOption(v);else await el('#answer').fill(v);
     await press('#check');
    };
    await send(bad[i]);
    assert.equal((await snap()).feedback,'wrong');
    const tip=await read('#feedback');
    assert.match(tip,[/Основание/,/нул/,/единицей/,h?/аргумента/:/Подставь/,/недопустимые/][i]);
    assert(!tip.includes(t.audit.solution));
    for(let k=0;k<2;k++){
     await press('#interval-methods button:nth-child('+(k+1)+')');
     assert((await read('#interval-methods p')).length>25);
     await fit();
    }
    const last=await read('#interval-methods p');
    if(i===2){await reload();assert.equal(await read('#feedback'),tip);assert.equal(await read('#interval-methods p'),last);}
    await press('#hint');
    assert(!(await read('#hint-text')).includes(tip));
    await press('#hint');
    assert.match(await read('#hint'),/с ответом/);
    await fit();
    assert(!(await read('#hint-text')).includes(t.audit.solution));
    await press('#hint');
    if(i===4){
     await reload();assert((await read('#hint-text')).includes(t.audit.solution));
     assert(C.E.near(C.E.parseNumber(t.steps[3].answer),cut));
    }
    await send(s.answer);
    assert.equal((await snap()).stage,i+1);
   }
   assert.match(await read('#completion'),/с помощью/);
   const task=await read('#interval-repeat .formula');
   assert(task.includes(arg)&&task.includes(sign),task);
   assert(!C.E.sameSet(answer,t.audit.solution));
   const score=await read('#progress'),input='#interval-value',status='#interval-repeat [role=status]';
   assert.equal(await el('#interval-show').isVisible(),false);
   await el(input).fill('(');await reload();assert.equal(await el(input).inputValue(),'(');
   assert.equal(await read(status),'');
   await el(input).fill(wrong);await press(input);
   assert.match(await read(status),/скобку/);await reload();assert.match(await read(status),/скобку/);
   await fit();
   if(j%2===0){
    await press('#interval-show');await reload();
    assert((await read('#interval-repeat .hint-box')).includes(answer));
    await fit();
   }
   await el(input).fill(answer);await press(input);await reload();
   assert.match(await read(status),j%2===0?/после разбора/:/исправлена/);
   assert.equal(await read('#progress'),score);
   await press('#test');assert.equal(await el('#interval-repeat,#interval-methods').count(),0);
   assert.equal((await snap()).stage,0);await press('#learn');
   assert.equal(await el(input).inputValue(),answer);
  }
  await p.selectOption('#chapter','equations');
  assert.equal(await el('#interval-repeat,#interval-methods').count(),0);
  assert.deepEqual(errors,[]);
  console.log('INTERVALS_OK',width,'30 steps, 6 changed intervals');
 }finally{await context.close();}
}
(async()=>{const b=await chromium.launch();try{for(const width of [320,1280])await run(b,width);}finally{await b.close();}})();
