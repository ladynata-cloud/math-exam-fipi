'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const nav=require('../assets/assistant/navigator-data.js');
const origin='https://mathexam.space';
const url='/trainers/tyurin-statistics/index.html';
const first=text=>nav.respond({text,pathname:'/'}).links[0]?.url;
async function journey(browser,width){
  const page=await browser.newPage({viewport:{width,height:820}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    const f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(u.origin!==origin||!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.abort();
    return r.fulfill({path:f});
  });
  await page.addInitScript(()=>{Math.random=()=>0;});
  await page.goto(origin+url);
  const home=page.locator('.top [data-mathexam-home-link]');
  for(const link of [home,page.locator('#back')]){
    const box=await link.boundingBox();
    assert(box&&box.height>=44&&box.width>=44&&box.x>=0&&box.x+box.width<=width+1,'header link touch target');
    await link.click({trial:true});
  }
  const list=await page.evaluate(()=>[...window.TyurinStats.lessons.values()].map(({book,point,page,id})=>({book,point,page,id})));
  assert.equal(list.length,96);
  for(const book of [113,114]){
    const chosen=list.filter(l=>l.book===book);
    assert.equal(chosen.length,book===113?67:29);
    const text='Тюрин '+(book===113?'8':'11')+' класс ';
    for(const [index,t] of chosen.entries()){
      assert.equal(t.point,index+1);
      assert(t.page>(chosen[index-1]?.page||0));
      for(const query of ['пункт '+t.point,'с. '+t.page]){
        assert.equal(first(text+query),url+'#lesson/'+t.id,text+query);
      }
    }
  }
  assert.equal(first('Тюрин 8 круговая диаграмма'),url+'#lesson/113-8');
  assert.equal(first('Тюрин 11 регрессия'),url+'#lesson/114-28');
  for(const q of ['Тюрин 8 класс задача 10','Тюрин 8 класс 2014 пункт 10','Тюрин пункт 10','Тюрин 11 класс с. 225','Тьюринг'])
    assert(!first(q)?.includes('#lesson/11'),q);
  await page.locator('#finder summary').click();
  await page.locator('#find').fill('с. 34');
  await page.locator('#matches a[href="#lesson/113-8"]').click();
  await page.locator('#work svg[aria-label^="Распределение"]').waitFor();
  await page.locator('#volume-114').click();
  await page.waitForFunction(()=>document.getElementById('lesson').value==='114-1');
  await page.locator('#volume-113').click();
  await page.waitForFunction(()=>document.getElementById('lesson').value==='113-8');
  const diagnosed=await page.evaluate(()=>{
    const $=s=>document.querySelector(s),stats=window.TyurinStats;
    const ok=(condition,label)=>{if(!condition)throw Error($('#lesson').value+' '+label);};
    const fits=()=>document.documentElement.scrollWidth<=innerWidth+1;
    const submit=n=>{
      const input=$('#answer');
      input.value=stats.f(n);
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.form.requestSubmit();
    };
    let probes=0;
    for(const t of stats.lessons.values()){
      $('#lesson').value=t.id;
      $('#lesson').dispatchEvent(new Event('change'));
      ok(location.hash==='#lesson/'+t.id&&$('#title').textContent===t.title&&fits(),'route');
      const count=t.book===113?67:29;
      ok($('#prev-point').hidden===(t.point===1)&&$('#next-point').hidden===(t.point===count),'neighbors');
      ok($('#contents').hash==='#book/source-'+t.book,'return');
      ok($('#source').hash==='#page='+(t.page+(t.book===113?1:0)),'printed page');
      for(const s of [String(t.point),'стр. '+t.page]){
        $('#find').value=s;$('#find').dispatchEvent(new Event('input'));
        ok(document.querySelectorAll('#matches a').length===1&&$('#matches a').hash===location.hash,'finder '+s);
      }
      for(let i=0;i<7;i++){
        $('#model').value=i;
        $('#model').dispatchEvent(new Event('input',{bubbles:true}));
        ok(!/NaN|undefined|Infinity/.test($('#worked-data').textContent)&&fits(),'model '+i);
        if(t.id==='113-7'||t.id==='113-8')ok($('#worked-data svg'),'diagram');
      }
      const q=t.make(['113-67','114-23'].includes(t.id)?8:2).questions[2];
      $('#start-now').click();
      ok($('#work').textContent.includes(q.prompt)&&fits(),'practice');
      if(q.mistakes){
        const [[wrong,reply]]=q.mistakes;
        submit(wrong);ok($('#feedback').textContent.includes(reply)&&fits(),'diagnosis');
        $('[data-action=hint]').click();ok($('#work ol li').textContent===q.error&&fits(),'hint');
        probes++;
      }
      submit(q.answer);ok($('[data-action=next]')&&fits(),'answer');
    }
    return probes;
  });
  assert.equal(diagnosed,63);
  await page.goto(origin+url+'#lesson/113-7');
  await page.locator('#work [data-action=next]').waitFor();
  await page.reload();
  await page.locator('#work [data-action=next]').waitFor();
  assert.equal(await page.locator('#lesson').inputValue(),'113-7');
  await page.locator('#back').click();
  await page.locator('#section-term').waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement.hash),'#lesson/113-7');
  await page.locator('a[href$="#lesson/113-7"]').first().click();
  await page.locator('#work [data-action=next]').waitFor();
  await home.click();
  await page.waitForURL(origin+'/');
  assert.equal(page.context().pages().length,1);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('TYURIN_GUIDE_OK',width,'96 lessons, 192 direct queries, 672 examples, 63 diagnoses and resume');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true});
 try{for(const w of [320,1200])await journey(browser,w);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
