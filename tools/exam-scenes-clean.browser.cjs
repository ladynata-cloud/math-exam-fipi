// Isolated stress test. The browser has no localStorage at all and no network.
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=path.resolve(__dirname,'../assets/learning/stuck-scenes.js');
const expected={
  scale:[[3,10],[6,20],[10,9]],
  rhombus:[[2,17],[8,73],[2,13]],
  fraction:[[25,10],[28,6],[6,4]],
  denominator:[[15,6],[1],['−1']],
  param:[[3],[2,3,4,2,0],[5]],
  witness:[[9,8,2],[18,3],[99,33,1]]
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.TEST_CHROMIUM_PATH||process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const errors=[];
 try{
   const page=await browser.newPage({viewport:{width:300,height:650},isMobile:true,hasTouch:true});
   page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<meta name=viewport content="width=device-width,initial-scale=1"><div id="scene"></div>');
   await page.addScriptTag({path:source});
   const checks=await page.evaluate(answers=>{
     const host=document.getElementById('scene');
     const press=act=>host.querySelector('[data-act="'+act+'"]').click();
     const set=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
     const ensure=()=>{if(host.scrollWidth>host.clientWidth+1)throw Error('overflow '+host.innerText)};
     let checks=0;
     for(const [id,stages] of Object.entries(answers)){
       MathExamScene.mount(host,id);
       for(let j=0;j<3;j++){
         if(id==='rhombus'&&!j)set(host.querySelector('[data-slider=k]'),4);
         const a=stages[j];
         ensure();
         host.querySelectorAll('[data-key]').forEach((el,i)=>set(el,a[i]));
         MathExamScene.mount(host,id);
         press('check');
         if(!host.querySelector('.mxs-good')?.innerText.includes('С первой попытки'))throw Error(id+' '+j+' '+host.innerText);
         if(!host.innerText.includes('Хранение в браузере недоступно'))throw Error('storage warning');
         ensure();
         if(j<2)press('next');
         checks++;
       }
       if(!MathExamScene.status(id).complete)throw Error('incomplete '+id);
     }
     return checks;
   },expected);
   assert.equal(checks,18);assert.deepEqual(errors,[]);
   console.log('ok',checks,'clean tasks at 300px with touch, alternative answers, localStorage denied, remount');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
