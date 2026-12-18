const {chromium}=require('playwright'),assert=require('assert/strict');
const {openLocal}=require('./trainer-quality/screen.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined});try{
for(const width of [320,360,390,768,1280]){
 const {page,issues}=await openLocal(browser,require('node:path').resolve(__dirname,'..'),'credit-payment-table-trainer.html');
 await page.setViewportSize({width,height:800});
 const result=await page.evaluate(()=>{
   const $=s=>document.querySelector(s), check=(ok,msg)=>{if(!ok)throw Error(msg+' '+state.currentType+' '+state.currentVariant)};
   const fits=()=>check(document.documentElement.scrollWidth<=innerWidth+1,'spill '+document.documentElement.scrollWidth+' '+Array.from(document.querySelectorAll('*')).filter(x=>!x.closest('.table-wrap')&&x.getBoundingClientRect().right>innerWidth+1).map(x=>x.nodeName+'.'+x.className).join(' '));
   let steps=0,count=0,inputs=0;
   fits();
   for(const [type,arr] of Object.entries(TASKS)){
    changeType(type);
    for(let i=0;i<arr.length;i++){
     if(i)nextVariant(1);
     const task=currentTask();
     check(task===arr[i],'task mismatch');fits();
     switchMode('teacher');fits();
     check(!ensureProgressForCurrent().solved&&$('.conclusion.show')&&$('.equation-display.filled'),'teacher solution');
     switchMode('training');fits();
     check(!$('.conclusion.show'),'student solution leak');
     const qs=getStepsForTask(type,task);
     for (const [j,q] of qs.entries()){
      const click=s=>{check($(s),s+' not found');$(s).click()};
      click('.hint-btn');
      check($('.feedback.hint.show'),'hint');fits();
      if(q.kind==='choose'){
       const selected=q.options.findIndex(o=>o.correct);check(q.options.filter(o=>o.correct).length===1,'choices');
       click('.options[data-step="'+j+'"] .option[data-opt="'+selected+'"]');
      }else if(q.kind==='yesno')click('.yesno-btn[data-step="'+j+'"][data-val="'+q.correctAnswer+'"]');
      else{
       inputs++;
       const set=x=>{let f=$('.numeric-input[data-step="'+j+'"]');f.value=x;f.dispatchEvent(new Event('input'))};
       for (const bad of [String(q.correctValue)+'abc',String(q.correctValue+.001),task.key==='2_v3'?'69300':'-4']){
          set(bad);click('.check-btn');check(!ensureProgressForCurrent().completedSteps.includes(j),'false positive');
       }
       set(task.key==='2_v3'?'69 719,05':String(q.correctValue).replace('.',','));
      }
      click('.check-btn');click('.check-btn');check(ensureProgressForCurrent().completedSteps.length===j+1,'step '+j);steps++;
      renderAll();fits();
     }
     count++;check(ensureProgressForCurrent().solved&&$('.conclusion.show')&&$('.equation-display.filled'),'missing end');
    }
   }
   check(state.stats.solved===14,'solved '+state.stats.solved);
   return {steps,count,inputs,sw:document.documentElement.scrollWidth};
 });
 await page.reload();assert.equal(await page.locator('.conclusion.show').count(),1);assert.deepEqual([...issues],[]);
 console.log(width,result); await page.context().close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
