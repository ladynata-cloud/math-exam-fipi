const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const lessons=path.resolve(__dirname,'../assets/learning');
const pages={scale:'oge',rhombus:'oge',fraction:'base',denominator:'profile',param:'profile',witness:'profile'};
const positions={scale:0,rhombus:1,fraction:0,denominator:0,param:1,witness:2};
const wrong={
  scale:[[10,3],[3,10],[9,10]],
  rhombus:[[2,2],[3,18],[3,14]],
  fraction:[[3,2],[8,3],[1,1]],
  denominator:[[7,6],[-2],[0]],
  param:[[4],[1,2,4,2,0],[9]],
  witness:[[1,6,1],[12,0,2],[2,4,2]]
};
const good={
  scale:[[3,10],[6,20],[10,9]],
  rhombus:[[2,10],[4,25],[2,13]],
  fraction:[[5,2],[14,3],[3,2]],
  denominator:[[5,2],[1],[-1]],
  param:[[3],[2,3,4,2,0],[5]],
  witness:[[2,3,2],[6,0,3],[1,3,1]]
};
const get=(p,s)=>p.locator('.mxs-app '+s);
const action=(p,act)=>get(p,'[data-act="'+act+'"]').click();
async function answer(p,values){
 const boxes=get(p,'[data-key]:not([data-key=aux])');
 for(let i=0;i<await boxes.count();i++){
   const el=boxes.nth(i);
   if((await el.getAttribute('data-key'))==='fix')await el.selectOption(String(values[2]));
   else await el.fill(String(values[i]));
 }
 await action(p,'check');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.TEST_CHROMIUM_PATH||process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const errors=[];
 try{
 for(const width of [320,1280]){
  const p=await browser.newPage({viewport:{width,height:width===320?790:890}});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(2600);
  await p.route('**/*',async r=>{
   const url=new URL(r.request().url());
   if(url.hostname!=='test.local')return r.abort();
   if(url.pathname.startsWith('/assets/learning/'))return r.fulfill({path:path.join(lessons,path.basename(url.pathname))});
   const pageName={oge:'oge',base:'ege-baza',profile:'ege-profil'}[url.pathname.slice(1)];
   if(!pageName)return r.abort();
   // Isolate the course's actual launcher markup and dependencies. Other course scripts are not loaded.
   const html=fs.readFileSync(path.resolve(lessons,'../../',pageName,'index.html'),'utf8');
   await r.fulfill({contentType:'text/html',body:html.replace(/<script\b[\s\S]*?<\/script>/gi,t=>t.includes('src="/assets/learning/')?t:'')});
  });
  async function ensure(id,j,stage){
    const dims=await p.locator('.mxs-app').evaluate(n=>[n.clientWidth,n.scrollWidth,document.querySelector('dialog[open]').clientWidth,document.querySelector('dialog[open]').scrollWidth]);
    assert(dims[0]>=255&&dims[0]+1>=dims[1]&&dims[2]+1>=dims[3],[id,j,stage,...dims].join(' '));
  }
  for(const id of Object.keys(pages)){
    await p.goto('https://test.local/'+pages[id]);
    await p.locator('.mx-help-open').click();
    await p.locator('.mx-topic').nth(positions[id]).click();
    const state=()=>p.evaluate(id=>MathExamScene.status(id),id);
    const record=()=>p.evaluate(id=>JSON.parse(localStorage.getItem('mx-stuck-v1-'+id)),id);
    for(let j=0;j<3;j++){
      assert.equal((await state()).stage,j);
      await ensure(id,j,'fresh');
      await action(p,'check');
      assert(await get(p,'.mxs-bad').isVisible());
      assert(!(await record()).rows[j].hadHelp);
      if(!j){
        if(id==='param')assert.equal(await get(p,'[data-slider]').count(),0);
        await action(p,'help');
        await ensure(id,j,'hint');
        if(id==='fraction'){
          await action(p,'inverse');await get(p,'[data-key=aux]').fill('5');await action(p,'try');
          assert.equal((await record()).rows[j].sample,'no');
          await get(p,'[data-key=aux]').fill('6');await action(p,'try');
          assert.equal((await record()).rows[j].sample,'yes');
          await action(p,'read');await get(p,'[data-key=aux]').fill('3');await action(p,'try');
          assert.equal((await record()).rows[j].sample,'yes');
        }
        await action(p,'return');
      }
      if(width===320||j===0){
        await answer(p,wrong[id][j]);
        assert(await get(p,'.mxs-bad').isVisible(),[id,j].join(' '));
        assert(!(await record()).rows[j].done);
        await ensure(id,j,'bad');
        if(id==='param'&&!j){
          assert.equal(await get(p,'.mxs-plot circle').count(),3);
          const slider=get(p,'[data-slider]');
          for(let v=-1;v<=6;v++){
            await slider.fill(String(v));
            assert.equal(await get(p,'.mxs-plot circle').count(),[0,2,4,4,4,3,2,2][v+1]);
          }
        }
      }
      if(id==='rhombus'&&!j)await get(p,'[data-slider]').fill('3');
      if(!j){
        await p.keyboard.press('Escape');await p.reload();
        await p.locator('.mx-help-resume').click();
        assert.equal(await get(p,'[data-key=x]').inputValue(),String(wrong[id][j][0]));
        assert((await record()).rows[0].hadHelp);
      }
      if(id==='denominator'&&j===2){
        await get(p,'[data-key=x]').fill('1');await action(p,'sign');
        assert.equal(await get(p,'[data-key=x]').inputValue(),'-1');
        await action(p,'check');
      }else await answer(p,good[id][j]);
      if(!(await get(p,'.mxs-good').isVisible()))throw Error([id,j,(await get(p,'[data-answer]').innerText())].join(' '));
      await ensure(id,j,'done');
      if(j===1){
        assert.equal(!!(await record()).rows[1].hadHelp,width===320);
        await action(p,'later');
        const due=(await state()).repeatAt;
        assert(due>Date.now()+36*60*60*1000);
        await p.reload();await p.locator('.mx-help-resume').click();assert.equal((await state()).repeatAt,due);
        if(width===1280){
          await p.clock.setFixedTime(new Date(due+2000));
          assert((await state()).due);
        }else assert(!(await state()).due);
        await action(p,'step0');await action(p,'current');
      }
      if(j<2)await action(p,'next');
    }
    assert((await state()).complete);
    assert.equal((await record()).early,width===320);
    await p.reload();await p.locator('.mx-help-resume').click();assert((await state()).complete);
    const first=await record();
    await action(p,'practice');
    await answer(p,good[id][2]);
    assert.equal((await record()).rows[2].practice.done,true);
    await action(p,'record');
    assert.deepEqual(await record(),first);
    console.log('ok',width,id);
  }
  await p.evaluate(()=>localStorage.setItem('mx-stuck-v1-rhombus',JSON.stringify({started:true,stage:0,repeatAt:0,rows:[{k:'<script>invalid</script>'}]})));
  await p.reload(); assert(!(await p.evaluate(()=>MathExamScene.status('rhombus').started)));
  await p.close();
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
