'use strict';
// Run the learner journey against the checked-out release files, including edition-specific storage.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),origin='https://school.example';
const url=slug=>origin+'/stereo-course/merzlyak-'+slug+'/';
const editions=['10-advanced','11-base','11-advanced'];
async function fixture(page,errors){
  page.on('pageerror',e=>errors.push(String(e)));
  page.setDefaultTimeout(10000);
  await page.route('**/*',async route=>{
    const target=new URL(route.request().url());
    if(target.origin!==origin)return route.abort();
    const file=path.resolve(root,'.'+decodeURIComponent(target.pathname)+(target.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:'missing'});
    return route.fulfill({path:file});
  });
}
async function exerciseReturn(browser,errors,width){
  const p=await browser.newPage({viewport:{width,height:760}});
  await fixture(p,errors);
  try{
    const edition=url('11-advanced');
    const load=async(hash,selector)=>{
      await p.goto(edition+'#'+hash);await p.locator(selector).waitFor();
    };
    const go=async(selector,destination)=>{
      await p.locator(selector).click();
      await p.waitForURL(edition+'#'+destination);
      await p.locator('.tabs a[aria-current][href="#'+(destination==='4.1'?'list/4':destination)+'"]').waitFor();
    };
    await load('4.1','.sheet #note');
    await p.keyboard.press('Tab');await p.keyboard.press('Enter');
    assert.equal(p.url(),edition+'#4.1');
    assert(await p.locator('.paper:focus').count());
    await p.fill('#note','Мой ход к 4.1');
    assert.equal(await p.locator('.aside .formula').isVisible(),false);
    await p.locator('.aside .pad summary').click();
    assert(await p.locator('.aside .formula').isVisible());
    await p.locator('[data-do=hint]').click();
    await go('.sheet a[href="#try/4/0"]','try/4/0');
    await go('.sheet a[href="#4.1"]','4.1');
    assert.equal(await p.inputValue('#note'),'Мой ход к 4.1');
    assert(await p.locator('.sheet .notice').isVisible());
    await go('.aside a[href="#4.36"]','4.36');
    await p.fill('#note','Положение M и K');
    assert.match(await p.innerText('.sheet a[href="#try/4/0"]'),/по теме/i);
    await go('.tabs a[href="#try/4/0"]','try/4/0');
    assert.match(await p.innerText('.sheet .eyebrow'),/по теме/i);
    await p.fill('#number','81');await p.press('#number','Enter');
    assert.equal(await p.innerText('.sheet .tag'),'Самостоятельно');
    await go('.sheet a[href="#4.36"]','4.36');
    assert.equal(await p.inputValue('#note'),'Положение M и K');
    assert.equal(await p.locator('.steps,.answer,.aside .formula:visible').count(),0);
    await go('.sheet a[href="#try/4/1"]','try/4/1');
    await p.fill('#number','-2');
    await p.goto(edition);await p.locator('.resume').click();
    await p.waitForURL(edition+'#try/4/1');
    await p.reload();
    assert.equal(await p.inputValue('#number'),'-2');
    assert.match(await p.innerText('.count'),/· 1 из/);
    assert.equal(await p.locator('.tabs a[href="#4.36"]').innerText(),'Разбор');
    assert(await p.locator('.aside a[href="#4.1"]').isVisible());
    await go('.sheet a[href="#4.36"]','4.36');
    await go('.sheet a[href="#4.1"]','4.1');
    assert.equal(await p.inputValue('#note'),'Мой ход к 4.1');
    await load('999.999','.nojs [data-do=find]');
    await p.locator('.skip').press('Enter');
    assert(await p.locator('.nojs [data-do=find]:focus').count());
    assert.equal(p.url(),edition+'#999.999');
    await load('lesson','.scene');await p.reload();await p.locator('.scene').waitFor();
    assert.equal(await p.locator('.nojs').count(),0);
  }finally{await p.close();}
}
async function traverse(){
  const data=await (await fetch(document.body.dataset.source)).json();
  const q=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
  const check=(ok,msg)=>{if(!ok)throw Error(data.slug+' '+location.hash+' '+msg);};
  const visit=s=>{
    history.replaceState(null,'','#'+s);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    check(q('.paper')&&q('.tabs [aria-current]'),'missing activity');
  };
  const click=key=>{
    const b=q('[data-do="'+key+'"]');check(b,'button '+key);b.click();
  };
  const fits=()=>check(document.documentElement.scrollWidth<=innerWidth+1,'overflow '+document.documentElement.scrollWidth);
  const submit=n=>{q('#number').value=String(n).replace('.',',');q('#answer-form').requestSubmit();};
  let tasks=0,diagrams=0,independent=0,tries=0,count=0;
  for(const [i,t] of data.lessons.entries()){
    visit('lab/'+t.n);
    check(q('#slider').disabled&&!q('#reading'),'experiment starts with a forecast');
    click('predict'+i%2);
    const slider=q('#slider');
    check(!slider.disabled&&!q('#reading'),'no premature answer');
    const target=window.MerzlyakLabs.labs[t.model].target;
    check(q('#aim')&&!q('#conclusion .notice'),'specific experiment instruction');
    for(const value of [+slider.min===target?slider.max:slider.min,target,slider.max]){
      slider.value=value;slider.dispatchEvent(new Event('input'));
      check(q('#reading strong')?.textContent.length&&!/NaN|Infinity|undefined/.test(q('.scene').innerHTML),'finite diagram');
      fits();
      if(+value===target)check(!q('#aim')&&q('#conclusion .notice'),'forecast feedback at the observation');
    }
    if(t.source){
      visit('list/'+t.n);
      const rec=data.index[t.n],size=rec.last-(rec.gaps?.length||0);
      check(all('.numbers a').length===size,'missing exercises');
      count+=size;fits();
      const href=q('.numbers a:not(.worked)')?.hash;
      if(href){
        visit(href.slice(1));click('hint');check(q('.sheet .notice')?.textContent.length>10,'missing hint');
      }
    }
    for(let j=0;j<2;j++){
      visit('try/'+t.n+'/'+j);
      const [,good,,bad]=t.transfer[j],num=typeof good==='number';
      const answer=right=>num?submit(right?good:bad):click(right?'pick0':'pick1');
      const act=tries++%4;
      if(act===0){
        if(num){submit('1/0');check(q('#number')&&q('.notice.warm'),'invalid number');}
        answer(true);independent++;
        check(q('.sheet .tag')?.textContent==='Самостоятельно','first try');
        click('again');answer(true);
        check(q('.sheet .tag')?.textContent==='Повторное решение','repeat');
      }else if(act===1){
        click('hint');answer(true);check(q('.sheet .tag')?.textContent==='С помощью','hint');
      }else{
        answer(false);check(document.activeElement.matches('.sheet .notice.warm')&&!q('.sheet .tag'),'focus on diagnosis');fits();
        if(act===2){answer(true);check(q('.sheet .tag')?.textContent==='После исправления','retry');}
        else{click('reveal');click('again');answer(true);check(q('.sheet .tag')?.textContent==='Повторное решение','shown solution');}
      }
      check(q('.count').textContent.includes('· '+independent+' из '),'score '+q('.count').textContent);
      fits();
    }
  }
  for(const task of [...data.lessons,...data.extra]){
    visit(task.source||'topic/'+task.n);tasks++;
    check(!q('.steps,.answer'),'solution leaked');
    const diagram=!!q('#diagram');
    if(diagram)diagrams++;
    click('pick1');check(document.activeElement.matches('.sheet .notice.warm')&&!q('.steps'),'wrong first move');
    click('hint');check(all('.sheet .notice').length===2,'second level of help');fits();
    click('pick0');
    for(let k=1;k<=task.steps.length;k++){
      click('step');check(all('.steps li').length===k,'step '+k);
      check(!!q('.answer')===(k===task.steps.length),'conclusion timing');
      if(diagram)check(q('#diagram svg')&&q('[data-view="'+k+'"][aria-pressed=true]'),'step view');
    }
    if(diagram){
      q('[data-view="0"]').click();click('see-step');check(q('[data-view="'+task.steps.length+'"][aria-pressed=true]'),'latest view');
      click('read-step');check(document.activeElement.matches('.steps li:last-child'),'return from diagram');
    }
    fits();
  }
  return {edition:data.slug,width:innerWidth,tasks,diagrams,count,tries,independent};
}
(async()=>{
  const errors=[],browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try{
    const reader=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:720}});
    await fixture(reader,errors);
    await reader.goto(origin+'/courses/#space');
    const books=reader.locator('#space h2 a[href^="/stereo-course/merzlyak-"]');
    assert.equal(await books.count(),4);
    for(const slug of editions){
      const start=reader.locator('#space .button[href="/stereo-course/merzlyak-'+slug+'/"]');
      assert.equal(await start.count(),1);
      assert(await start.isVisible());
      await reader.goto(url(slug));
      assert.equal(await reader.locator('.nojs details').count(),require('../../stereo-course/merzlyak-'+slug+'/book.json').lessons.length);
      await reader.locator('.nojs summary').first().click();
      assert(await reader.locator('.nojs li').first().isVisible());
      await reader.goto(origin+'/courses/#space');
    }
    await reader.close();
    const pupil=await browser.newPage({viewport:{width:360,height:740}});
    await fixture(pupil,errors);
    for(const slug of editions){
      await pupil.goto(url(slug));
      await pupil.locator('[data-do=predict1]').click();
      await pupil.locator('#slider').press('ArrowRight');
      await pupil.locator('#reading strong').waitFor();
      if(await pupil.locator('.scene[tabindex]').count()){
        const drawing=()=>pupil.locator('.geo').innerHTML();
        const before=await drawing();await pupil.locator('.scene').press('ArrowRight');assert.notEqual(await drawing(),before);
        await pupil.locator('[data-do=reset]').click();assert.equal(await drawing(),before);
      }
      await pupil.locator('.finder').click();
      if(slug==='11-base'){
        await pupil.fill('#lookup','22.95');assert.match(await pupil.innerText('#find-list'),/175/);
      }
      await pupil.fill('#lookup','№ 1.10');
      assert.equal(await pupil.locator('#find-list a').count(),1);
      await pupil.press('#lookup','Enter');await pupil.waitForURL(url(slug)+'#1.10');
      assert.equal(await pupil.inputValue('#note'),'');
      await pupil.fill('#note','<b>'+slug+'</b>');
      await pupil.reload();assert.equal(await pupil.inputValue('#note'),'<b>'+slug+'</b>');
      await pupil.goto(url(slug));await pupil.locator('.resume').click();
      await pupil.waitForURL(url(slug)+'#1.10');
      assert.equal(await pupil.inputValue('#note'),'<b>'+slug+'</b>');
      await pupil.locator('.editions summary').click();
      assert.equal(await pupil.locator('.editions nav a').count(),4);
      await pupil.keyboard.press('Escape');
      assert.equal(await pupil.locator('.editions nav').isVisible(),false);
    }
    await pupil.close();
    const blocked=await browser.newPage();await fixture(blocked,errors);
    await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('no storage');}}));
    await blocked.goto(url('10-advanced')+'#3.22');
    await blocked.fill('#note','грань ABD');await blocked.locator('#no-save').waitFor();
    await blocked.locator('[data-do=pick0]').click();
    assert.equal(await blocked.inputValue('#note'),'грань ABD');
    await blocked.close();
    for(const width of [320,1280]){
      await exerciseReturn(browser,errors,width);
      for(const slug of editions){
        const p=await browser.newPage({viewport:{width,height:800}});
        await fixture(p,errors);
        await p.goto(url(slug));await p.locator('.scene').waitFor();
        const result=await p.evaluate(traverse);console.log(JSON.stringify(result));
        assert.equal(result.tries,require('../../stereo-course/merzlyak-'+slug+'/book.json').lessons.length*2);
        await p.close();
      }
    }
    assert.deepEqual(errors,[]);
    console.log('MERZLYAK_UPPER_BROWSER_OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
