'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');

// Fixed expectations, independent from the values and answer order in the lesson.
const guided = [
  [0,115,240,'x',100,240,115,276], [1,'x',60,18,60,100,18,30],
  [2,35,'x',42,35,100,42,120], [1,'12,5',480,'x',100,480,'12,5',60],
  [0,'x',70,84,70,100,84,120], [2,90,'x',630,90,100,630,700]
];
const solo = [
  [100,45,'х',54,120,'кг'], [100,'12,5',800,'x',100,'м'],
  [21,84,'x',100,25,'%'], [250,'x',100,108,270,'дет.'],
  [110,198,100,'x',180,'кг'], [100,'x',120,150,125,'%'],
  [72,100,27,'x','37,5','%'], [100,16,'x','2,4',15,'кг'],
  [100,'62.5',24,'x',15,'л']
];

module.exports = async function testPercentLessons(browser,origin,out) {
 require('./public-navigator-percent.test.cjs')();
 const root=origin+'/learning/grade6-percent-proportions/';
 for(const [width,height] of [[320,720],[390,844],[768,1024],[1280,880]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',isMobile:width<600,hasTouch:width<600});
  const errors=[];
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const tab=await context.newPage();
  tab.on('pageerror',e=>errors.push(String(e)));
  tab.setDefaultTimeout(6500);
  const one=sel=>tab.locator(sel);
  const click=sel=>one(sel).click();
  const fill=async entries=>{for(const [id,x] of Object.entries(entries))await one('#'+id).fill(String(x))};
  const ratio=async ([r0,r1,r2,r3,ans,u])=>{await fill({r0,r1,r2,r3,ans});await one('#u').selectOption({label:u})};
  const view=async tag=>{
    assert.equal(await tab.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true,tag+' overflow at '+width);
    assert.equal(await tab.evaluate(()=>[...document.querySelectorAll('#panel input,#panel select,button[data-pick]')].every(el=>{
       const box=el.getBoundingClientRect();
       return box.width>=42&&box.height>=40&&box.left>=0&&box.right<=innerWidth+1;
    })),true,tag+' control bounds at '+width);
    if (['condition','table0','answer0','solo','feedback','summary'].includes(tag)) {
      await tab.screenshot({path:path.join(out,'percent-'+tag+'-'+width+'.png'),animations:'disabled'});
    }
  };
  try {
    await tab.goto(root+'index.html');
    assert.equal(await one('#returnToTopic').getAttribute('href'),'/#procenty');
    assert.equal(await one('.lesson-links a[href="homework.pdf"]').count(),1);
    await view('condition');
    for(const [i,row] of guided.entries()){
      const [pick,t1,t2,t3,coef,f1,f2,ans]=row;
      assert.equal(await one('#nav [aria-current]').getAttribute('data-i'),String(i));
      if(!i){
        await click('[data-pick="1"]');
        assert.match(await one('#feedback').innerText(),/Фактический выпуск/);
      }
      await click('[data-pick="'+pick+'"]');
      await view('table'+i);
      if(i===0){
        await click('#check');
        assert.equal(await tab.evaluate(()=>st().first[1]),undefined);
        await click('#hint');
        assert.match(await one('#feedback').innerText(),/100%/);
      }
      await fill({t1,t2,t3});await click('#check');
      await view('cross'+i);
      await fill({coef,f1,f2});await click('#check');
      if(i===4){
        await fill({ans:20});await click('#check');
        assert.match(await one('#feedback').innerText(),/перевыполнения/);
      }
      await fill({ans});await click('#check');
      await view('answer'+i);
      assert.match(await one('#panel h2').innerText(),new RegExp('Ответ: '+ans));
      if(i===0) {
        await click('details.changes summary');
        assert.match(await one('details.changes').innerText(),/Фактический выпуск/);
        await view('changes');
      }
      await click('#next');
    }
    const totals=async()=>one('#panel li b').allTextContents();
    assert.deepEqual(await totals(),['4','1','1','0']);
    await view('summary');
    await click('#panel a.next-lesson');
    await tab.waitForURL(root+'practice.html');
    assert.equal(await one('#nav button').count(),9);
    await view('solo');
    await click('#check');
    assert.equal(await one('#show').count(),0);
    await ratio([100,45,'х',54,119,'кг']);
    await one('#ans').press('Enter');
    assert.equal(await tab.evaluate(()=>document.activeElement.id),'ans');
    assert.match(await one('#feedback').innerText(),/45 · 119/);
    await view('feedback');
    await fill({ans:121});await tab.reload();
    assert.equal(await one('#ans').inputValue(),'121');
    await click('#show');await click('#retry');await tab.reload();
    assert.equal(await one('#ans').inputValue(),'');
    for(const [i,row] of solo.entries()){
      await ratio(row);
      if(i===5){
        await fill({ans:'25'});await click('#check');
        assert.match(await one('#feedback').innerText(),/перевыполнения/);
        await fill({ans:'125'});
      }
      await click('#check');
      if(!i) {
        await tab.reload();
        assert.match(await one('#panel').innerText(),/119 кг/);
        assert.match(await one('#panel').innerText(),/Решено после разбора/);
      }
      assert.ok((await one('#panel h2').innerText()).includes('Ответ: '+row[4]+' '+row[5]),'solo '+i);
      await view('done'+i);
      await click('#next');
    }
    await tab.reload();
    assert.deepEqual(await totals(),['7','1','0','1']);
    assert.equal(await one('#panel .next-lesson').getAttribute('href'),'homework.pdf');
    await click('[data-i="0"]');
    await click('#reset');await click('#no');
    assert.match(await one('#panel').innerText(),/119 кг/);
    await click('#reset');await click('#yes');
    await tab.reload();
    assert.equal(await one('#nav .done').count(),0);
    await click('a[href="index.html"]');
    assert.deepEqual(await totals(),['4','1','1','0']);
    await click('#returnToTopic');await tab.waitForURL(origin+'/#procenty');
    await one('#procenty .mx-recommend').first().waitFor();
    assert.deepEqual(errors,[]);
    console.log('SCHOOL_PERCENT_LESSONS_OK',width);
  } catch(e){
    const state=await tab.evaluate(()=>[location.pathname,document.querySelector('#panel')?.innerText.slice(0,380),document.documentElement.scrollWidth,innerWidth]);
    console.log('BROKEN_PERCENT',width,JSON.stringify(state),String(e).slice(0,390));
    await tab.screenshot({path:path.join(out,'percent-error-'+width+'.png')}).catch(()=>{});
    throw e;
  } finally {await context.close()}
 }
};
