'use strict';
// Run with node tools/profile-space-exam-hints.browser.cjs. Only local course files and synthetic answers.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const entry=pathToFileURL(path.resolve(__dirname,'../ege-profil/space-methods/index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||process.env.LOCAL_CHROMIUM});
 try{
  for(const width of [320,1220]){
   const pg=await browser.newPage({viewport:{width,height:850}});
   const errors=[];
   pg.on('pageerror',e=>errors.push(e.message));
   await pg.goto(entry);
   // A single orange arrow is given. Its translated copy appears only when
   // the pupil has correctly chosen the end vertex, with no course credit.
   const point=k=>pg.locator('[data-me-point="'+k+'"]');
   const drawing=pg.locator('#model svg');
   assert((await drawing.boundingBox()).y+(await drawing.boundingBox()).height<600);
   assert.equal(await pg.locator('#preview').textContent(),'');
   const arrowCount=()=>drawing.locator('polygon[fill="#bd4e26"]').count();
   assert.equal(await arrowCount(),1);
   for(const [k,hint] of [['D',/начало/],['B',/диагональ/],['A',/соседние/],['C₁',/вверх/]]){
    await point(k).click();
    assert.match(await pg.locator('#preview').textContent(),hint);
    assert.equal(await arrowCount(),1);
   }
   await point('C').press('Enter');
   assert.match(await pg.locator('#preview').textContent(),/Верно.*DC/);
   assert.equal(await arrowCount(),2);
   assert.equal(await pg.evaluate(()=>localStorage.getItem('me.space14.v1.v1')),null);
   if(width===320){
    assert(await pg.locator('header a[href="#skills"]').isVisible());
    assert(await pg.locator('header a[href*="/books/ege/profile.html#n14"]').isVisible());
    await pg.locator('#courseMenu').click();
    await pg.locator('nav a[href="#vectors"]').click();
    await pg.locator('.item[href="#v1"]').click();
    await pg.locator('[data-act=jump-task]').click();
    assert(await pg.locator('#activity:focus').count());
    await pg.locator('[data-act=jump-model]').click();
    assert(await pg.locator('.paper:focus').count());
   }
   const stats=await pg.evaluate(async()=>{
    const $=q=>document.querySelector(q);
    const need=(result,label)=>{if(!result)throw Error(location.hash+' '+label);};
    const text=t=>t.replace(/\[\[|\]\]/g,'');
    const totals={hints:0,checks:0,assisted:0};
    const submit=value=>{
     $('#step input').value=value;
     $('#step input').dispatchEvent(new Event('input',{bubbles:true}));
     $('#step [type=submit]').click();
    };
    for(const x of MEBank){
     await new Promise(resolve=>{window.addEventListener('hashchange',resolve,{once:true});location.hash=x.id+'/solo';});
     const saved=()=>JSON.parse(localStorage.getItem('me.space14.v1.'+x.id)).modes.solo;
     const points=()=>[...document.querySelectorAll('#model .me-point-pad')].map(t=>t.parentElement.textContent).sort().join(',');
     need(!points()&&!$('.method')&&!$('#fb').textContent,'spoiler in opening');
     // No entry in the list of known wrong answers. The fallback should still address part б).
     submit('0.123456789');
     need($('#fb').textContent.includes(text(x.soloHints.check))&&!saved().help,'calculation feedback');
     totals.checks++;
     for(const [part,act] of [['proof','proof-hint'],['calculation','hint']]){
      const cue=x.soloHints[part];
      const trigger=$('[data-act="'+act+'"]');
      trigger.click();
      need($('#fb strong').textContent===trigger.textContent,'label');
      need($('#fb').textContent.includes(text(cue.text))&&!$('.method'),'wrong cue');
      need(points()===[...cue.focus].sort().join(','),'point labels');
      need(saved().help&&!saved().done&&!saved().credit,'hint cannot earn credit');
      need(document.documentElement.scrollWidth<=innerWidth,'overflow');
      if(innerWidth===320){
       const rect=$('#modelCue').getBoundingClientRect();
       need(rect.top>=0&&rect.bottom<=innerHeight&&rect.height>0,'model caption');
       $('[data-act=back-to-answer]').click();
       need(document.activeElement===$('#step input'),'return to input');
      }
      need($('#step input').value==='0.123456789','draft changed');
      totals.hints++;
     }
     // A repeated click must not expose the solution or replace the draft.
     $('[data-act=hint]').click();
     need(!$('.method')&&!saved().solution,'unrequested solution');
     submit(String(x.final.a));
     need($('.good')&&saved().assisted&&!saved().credit&&!points()&&$('#modelCue').hidden,'assisted result');
     totals.assisted++;
    }
    return totals;
   });
   assert.deepEqual(stats,{hints:62,checks:31,assisted:31});
   assert.deepEqual(errors,[]);
   console.log(width,stats);
   await pg.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
