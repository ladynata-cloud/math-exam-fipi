'use strict';
// Serve only this checkout. No accounts, service workers or network requests.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const origin='https://school.example',guide=origin+'/stereo-course/guide/';

async function fixture(browser,width,errors,settings={}){
  const page=await browser.newPage({viewport:{width,height:800},serviceWorkers:'block',...settings});
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>errors.push(page.url()+' '+error.message));
  await page.route('**/*',async route=>{
    const target=new URL(route.request().url());
    if(target.origin!==origin)return route.abort();
    const file=path.resolve(root,'.'+decodeURIComponent(target.pathname)+(target.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){
      if(['document','script','stylesheet'].includes(route.request().resourceType()))errors.push('Missing '+target.pathname);
      return route.fulfill({status:404,body:'missing'});
    }
    return route.fulfill({path:file});
  });
  return page;
}

// Run inside the page so the real hash router, event listeners, renderer and
// persistence participate in every step. Select options by text, never by order.
function traverse(){
  const q=selector=>document.querySelector(selector);
  const check=(ok,message)=>{
    if(!ok)throw Error(innerWidth+' '+location.hash+' '+message);
  };
  const click=action=>{
    const control=q('[data-do="'+action+'"]');
    check(control?.getClientRects().length,'missing visible action '+action);
    control.click();
  };
  function answer(value){
    if(typeof value==='number'){
      const field=q('#value');
      check(field,'missing numeric input');
      field.value=String(value).replace('.',',');
      field.dispatchEvent(new Event('input',{bubbles:true}));
      field.form.requestSubmit();
    }else{
      const choice=[...document.querySelectorAll('.choices button')].find(b=>b.querySelector('span').textContent===value);
      check(choice,'missing choice '+value);
      choice.click();
    }
  }
  const fits=()=>{
    for(const element of [document.documentElement,q('#question-box'),q('.drawer[open]')]){
      if(element)check(element.scrollWidth<=element.clientWidth+1,'overflow '+(element.id||element.tagName));
    }
  };
  const hidden=()=>check(!q('#result,.reason,.rule'),'answer visible too early');
  let tasks=0,mistakes=0,diagrams=0;
  for(const topic of Object.keys(window.StereoPaths.names)){
    const unit=window.StereoUnits[topic];
    check(unit.items.length===4,'expected four tasks in '+topic);
    for(const [i,item] of unit.items.entries()){
      const hash='#'+topic+'/'+i;
      history.replaceState(null,'',hash);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      const tab=()=>q('#steps [aria-current="step"]');
      const view=key=>{
        check(q('#figure .am-focus').textContent===item.scene.views[key].label,'wrong diagram '+key);
        const svg=q('#figure .am-svg');
        check(svg?.getBoundingClientRect().width>0&&!/NaN|Infinity/.test(svg.innerHTML),'invalid geometry');
      };
      check(tab()?.hash===hash&&q('#question').textContent===item.ask,'wrong task');
      check(q('#view-switch').hidden&&!q('#help,[data-do=solution]'),'help already open');
      view('neutral');hidden();fits();
      for(const [value,feedback] of item.errors){
        answer(value);
        const diagnosis=q('#question-box .notice.warm');
        check(diagnosis?.textContent===feedback,'wrong explanation for '+value);
        check(document.activeElement===diagnosis,'error has no focus');
        hidden();fits();mistakes++;
      }
      click('hint');
      check(q('#help p')?.textContent===item.hint,'hint is not for this task');
      check(q('#view-switch').getAttribute('aria-pressed')==='true','unmarked diagram change');
      view('help');hidden();fits();
      click('view');view('neutral');
      click('view');view('help');diagrams++;
      if(i%2)answer(item.answer);
      else click('solution');
      const evidence=i%2?'С помощью':'Разбор открыт';
      check(tab().title===evidence&&q('#result:focus'),'wrong first result');
      check(!!q('#result.ok')===!!(i%2),'revealing is not a correct answer');
      const detail=[...document.querySelectorAll('.reason li')];
      check(detail.length===item.steps.length&&detail.every((el,j)=>el.textContent===item.steps[j]),'wrong solution');
      check(q('.rule')?.textContent===unit.key,'missing explanation of the method');
      fits();click('again');
      check(q('#question:focus')&&!q('#help,.reason,#result,.rule'),'retry leaked help');
      view('neutral');
      answer(item.answer);
      check(q('#result.ok .kicker')?.textContent.includes('Повторная попытка'),'retry was not recognised');
      check(tab().title===evidence&&!tab().querySelector('.done'),'retry changed the first result');
      fits();tasks++;
    }
  }
  q('#actions [data-do=results]').click();
  check(q('.summary strong').textContent==='0','unearned independent credit');
  check(document.querySelectorAll('.log a').length===tasks,'missing history');
  fits();
  return {tasks,mistakes,diagrams};
}

async function keyboardJourney(browser,errors){
  const page=await fixture(browser,360,errors);
  const bookKey='mathExam.merzlyak.11-advanced.v1.try/4/0';
  const enter=selector=>page.locator(selector).press('Enter');
  const choose=label=>page.getByRole('button',{name:label,exact:true}).press('Enter');
  const active=hash=>page.locator('#steps [aria-current="step"][href="#'+hash+'"]').waitFor();
  const submit=async text=>{await page.fill('#value',text);await enter('#value');};
  const day=new Date('2027-01-04T08:00:00Z');
  await page.clock.setFixedTime(day);
  await page.goto(guide+'#sections/0');await active('sections/0');
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({result:'first'})),bookKey);
  await page.keyboard.press('Tab');await page.keyboard.press('Enter');
  assert.equal(page.url(),guide+'#sections/0');
  assert(await page.locator('#question:focus').count());
  await choose('MN');
  assert.match(await page.innerText('#question-box .warm:focus'),/ABC/);
  await enter('.scratch summary');await page.fill('#notes','<b>Проверить грань ABC</b>');
  await enter('[data-do=basis]');await active('reading/0');
  await choose('Скрытое ребро');
  assert.equal(await page.locator('#steps [aria-current]').getAttribute('title'),'С первой попытки');
  await enter('.resume');await active('sections/0');
  assert.equal(await page.inputValue('#notes'),'<b>Проверить грань ABC</b>');
  await enter('[data-do=focus-figure]');
  const svg=page.locator('#figure .am-svg');
  assert.equal(await svg.getAttribute('tabindex'),'0');
  assert(await page.locator('#figure .am-svg:focus').count());
  const edge=()=>svg.locator('.am-edge').first().getAttribute('d');
  const original=await edge();
  await page.keyboard.press('ArrowRight');assert.notEqual(await edge(),original);
  await page.keyboard.press('Home');assert.equal(await edge(),original);
  await choose('MP');
  assert.equal(await page.locator('#steps [aria-current]').getAttribute('title'),'С помощью');
  await enter('#actions [data-do=topics]');
  await enter('[data-route=short]');
  await page.fill('#topic-query','чтение');
  await enter('#topic-list a[href^="#reading/"]');await active('reading/1');
  await enter('#steps a[href="#reading/2"]');await active('reading/2');
  await submit('1/0');
  assert.match(await page.innerText('#question-box .warm'),/на ноль/);
  assert.equal(await page.locator('[data-do=solution]').count(),0);
  await submit('18/2');await page.locator('#result.ok').waitFor();
  assert(await page.locator('.later').isVisible());
  await page.reload();await active('reading/2');
  assert.equal(await page.locator('.context .due').count(),0);
  await page.clock.setFixedTime(new Date(day.getTime()+25*3600000));
  await page.reload();await active('reading/2');
  await enter('.context .due');
  assert.equal(await page.innerText('.summary strong'),'2');
  await enter('dialog a.due[href="#reading/3"]');await active('reading/3');
  await submit('3');await submit('4');
  assert.equal(await page.locator('#steps [aria-current]').getAttribute('title'),'После исправления');
  await enter('#actions [data-do=results]');
  assert.equal(await page.innerText('.summary strong'),'2');
  assert.match(await page.innerText('dialog'),/Повтор через сутки/);
  await page.keyboard.press('Escape');await page.locator('dialog').waitFor({state:'hidden'});
  await enter('#steps a[href="#reading/2"]');await active('reading/2');
  await enter('[data-do=again]');await submit('9');
  await enter('#actions [data-do=results]');
  assert.equal(await page.innerText('.summary strong'),'2');
  assert.equal(await page.locator('.log .positive').count(),2);
  assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),bookKey),{result:'first'});
  await page.close();
}

async function withoutStorage(browser,errors){
  const page=await fixture(browser,320,errors);
  await page.addInitScript(()=>{
    for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{
      get(){throw new DOMException('Disabled for this test','SecurityError');}
    });
  });
  await page.goto(guide+'#reading/2');await page.locator('#blocked').waitFor();
  await page.locator('.scratch summary').click();
  await page.fill('#notes','Два основания');
  await page.fill('#value','6');await page.locator('#check button').click();
  assert(await page.locator('#question-box .warm:focus').count());
  await page.locator('#steps a[href="#reading/0"]').click();await page.locator('.choices').waitFor();
  await page.locator('#steps a[href="#reading/2"]').click();
  await page.locator('#value').waitFor();
  assert.equal(await page.inputValue('#notes'),'Два основания');
  assert.equal(await page.inputValue('#value'),'6');
  await page.fill('#value','9');await page.press('#value','Enter');
  assert.equal(await page.locator('#steps [aria-current]').getAttribute('title'),'После исправления');
  await page.reload();await page.locator('#blocked').waitFor();
  assert.equal(await page.inputValue('#notes'),'');
  assert.equal(await page.inputValue('#value'),'');
  await page.close();
}

(async()=>{
  const errors=[],browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try{
    const reader=await fixture(browser,320,errors,{javaScriptEnabled:false});
    await reader.goto(guide);
    assert.equal(await reader.locator('.static section details').count(),15);
    await reader.locator('.static nav a[href="#sections"]').click();
    await reader.locator('#sections summary').click();
    assert(await reader.locator('#sections details p').first().isVisible());
    await reader.close();
    await keyboardJourney(browser,errors);
    await withoutStorage(browser,errors);
    for(const width of [320,1280]){
      const page=await fixture(browser,width,errors);
      await page.goto(guide);await page.locator('#question').waitFor();
      const result=await page.evaluate(traverse);
      assert.deepEqual(result,{tasks:60,mistakes:120,diagrams:60});
      console.log(width,result);
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('STEREO_GUIDE_PRACTICE_BROWSER_OK');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
