'use strict';
const path=require('node:path');
const {chromium}=require('playwright');
const {openLocal}=require('./trainer-quality/screen.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
 try{
 for(const width of [320,360,1280,768]){
 for(const id of ['credit-payment-table','credit-differential-payment']){
 const {page:p,issues}=await openLocal(b,path.resolve(__dirname,".."),'trainers/'+id+'-trainer.html');
 p.setDefaultTimeout(2500);p.on('pageerror',e=>console.error(id,e.message));
 await p.setViewportSize({width,height:850});
 const result=await p.evaluate(id=>{
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  let k='start',tested=0;
  const ok=(v,txt)=>{if(!v)throw Error([id,k,txt].join('/'));};
  const spill=()=>{tested++;const x=document.documentElement.scrollWidth-innerWidth;
   if(x>1)throw Error([k,innerWidth,x,all('body *').filter(el=>el.getBoundingClientRect().right>innerWidth+1&&!el.closest('.table-wrap,.tableWrap')).map(e=>[e.tagName,e.className,e.id]).slice(0,8)].join('/')+' '+$('#taskTitle')?.innerText)};
  spill();
  if(id==='credit-payment-table'){
   const expected={
    equal2:[null,3600000*(1.2+1)/1.2**2],equal3:[9930000*(1.1**3)/(1.1**2+1.1+1),null],
    diffYear:[(15-10)*2/(10*.1)-1,4+4*.1*(8+1)/2],diffMonth:[Math.ceil(700000/93000),Math.ceil(1e6/180000)],
    unequal:[[100000,52500,67500],[200000,130000,150000]].map(([S,a,b])=>100*((a+Math.sqrt(a*a+4*S*b))/(2*S)-1)),
    minTerm:[Math.ceil(5/(1.4-.75)),100*(.819/.7-1)]};
   for(const key of Object.keys(expected)){
    $('#type').value=key;$('#type').dispatchEvent(new Event('change'));
    for(let i=0;i<2;i++){
      k=key+' '+i;
      ok(variant===i&&kind===key,'item');spill();
      $('#teacher').click();spill();
      ok(!$('#inp')&&$('#ans').innerText,'revealed');
      $('#learn').click();ok($('.step.active'),'learn');
      $('.step.active .opt[onclick^=okStep]').click();
      $('#reset').click();ok(step===0,'reset');
      for(let j=0;j<5;j++){
       $('.step.active .opt[onclick^=bad]').click();ok($('.step.active .err'),'bad message');spill();
       $('.step.active >button').click();ok($('.step.active .hint'),'hint');spill();
       $('.step.active .opt[onclick^=okStep]').click();ok(step===j+1,'next');spill();
      }
      const ans=expected[key][i];
      if(ans!==null){
        ok(Math.abs(task().num-ans)<1e-6,'numeric');
        const field=$('#inp');field.value='12abc';$('.inputLine').requestSubmit();ok($('.step.active .hint'),'format');
        field.value=String(task().num+.001);$('.inputLine').requestSubmit();ok($('.step.active .err')&&$('#inp').value===field.value,'wrong');spill();
        field.value=String(+ans.toFixed(6)).replace('.',',');$('.inputLine').requestSubmit();
      }
      const solved=state.solved;
      ok($('#ans').innerText&&!$('#inp')&&!$('.step.active'),'finished');
      checkNum();ok(solved===state.solved,'repeat credit');spill();$('#next').click();
    }
   }
   return {tasks:state.solved,attempts:state.tries,tested};
  }else{
   const expected=[[300000,90000,390000],[160000,160000,320000],[450000,330000,120000],[1500000,500000],[9],[1.5,1500000]];
   const answers=[390000,320000,120000,1500000,9,1500000];
   for(let i=0;i<6;i++){
    k='problem '+(i+1);
    all('.task-pill')[i].click();spill();
    $('[data-mode=teacher]').click();spill();
    const n=Object.values(State.perTask).filter(t=>t.done).length;
    $('#btnCheck').click();ok(n===Object.values(State.perTask).filter(t=>t.done).length,'teacher credit');
    $('[data-mode=practice]').click();spill();$('[data-mode=learn]').click();spill();
    $('#btnHint').click();ok($('#messageArea').innerText.includes('на 100'),'hint before q');
    $('#btnSolution').click();ok($('#finalAnswerInput').readOnly,'worked example');
    $('#btnSolution').click();ok(!currentProg().qOk&&!$('#finalAnswerInput'),'return to unsolved');spill();
    const coeff=currentTask().q.value;
    const choice=right=>all('.q-choice').find(e=>(Number(e.innerText.split('=')[1].trim().replace(',','.'))===coeff)===right);
    choice(false).click();spill();choice(true).click();spill();
    const inputs=all('#workArea input');ok(inputs.length===expected[i].length,'steps');
    for(let j=0;j<inputs.length;j++){
     const field=inputs[j];
     const submit=s=>{field.value=String(s).replace('.',',');field.dispatchEvent(new Event('input'));field.dispatchEvent(new Event('change'));};
     submit(expected[i][j]+.001);ok(field.classList.contains('bad'),'wrong '+j);spill();
     $('#btnHint').click();ok($('#messageArea').innerText.includes('Подсказка'),'step hint');spill();
     submit(expected[i][j]);ok(field.classList.contains('ok'),'check '+j);spill();
    }
    const field=$('#finalAnswerInput');ok(field,'final field');field.value=answers[i]+.01;$('#btnCheck').click();ok(!currentProg().done,'wrong final');spill();
    field.value=answers[i].toLocaleString('ru-RU');$('#btnCheck').click();ok(currentProg().done,'done');spill();
   }
   return {tasks:TASKS.filter(t=>State.perTask[t.id]?.done).length,tested};
  }
 },id);
 assert.equal(result.tasks,id==='credit-payment-table'?12:6);
 await p.reload();
 if(id==='credit-payment-table'){
  assert.equal(await p.locator('#solved').innerText(),'12');
  await p.locator('#type').selectOption('equal3');
  for(let i=0;i<5;i++)await p.locator('.step.active .opt[onclick^=okStep]').click();
  await p.locator('#inp').fill('3 993 000');
  await p.locator('#inp').press('Enter');
  assert.equal(await p.locator('#solved').innerText(),'13');
 }else{
  assert.equal(await p.locator('.task-pill.done').count(),6);
  p.removeAllListeners('dialog'); // This isolated page only. Accept the reset of its last result.
  p.once('dialog',d=>d.accept());
  await p.locator('#btnReset').click();
  await p.getByText('q = 1,25',{exact:true}).click();
  const input=p.locator('#workArea input').first();
  await input.fill('1,5');await input.press('Enter');
  assert(await input.evaluate(el=>el.classList.contains('ok')));
  await p.reload();assert.equal(await input.inputValue(),'1,5');
 }
 assert.deepEqual([...issues],[]);
 console.log('CREDIT_OK',width,id,result);await p.context().close();
 }} } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
