'use strict';
// Run on the release candidate with the course.js extension hook.
// No content keys imported. All answers are calculated from the displayed data.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const url='https://mathexam.space/school/nikolsky11/';
const key='mathexam.nikolsky11.2022.v1.11.4.1.speed';
const errors=[];
async function create(browser,width,offline=false) {
  const context=await browser.newContext({viewport:{width,height:820},reducedMotion:'reduce'});
  const page=await context.newPage();
  page.setDefaultTimeout(22000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.context().route('**/*',route=>{
    const u=new URL(route.request().url());
    const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(u.origin!==new URL(url).origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  if(offline)await page.addInitScript(()=>{
    for(const k of ['localStorage','sessionStorage'])Object.defineProperty(window,k,{get(){throw new DOMException('Denied','SecurityError');}});
  });
  await page.goto(url+'#u4.1');
  return page;
}

async function journey(browser,width) {
  const page=await create(browser,width);
  const el=sel=>page.locator(sel);
  const submit=async(selector,value)=>{await el(selector).fill(value);await el(selector).press('Enter');};
  const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout '+width);
  assert.match(await el('main h1').innerText(),/4\.1.*Производная/);
  assert.equal(await el('[rel=canonical]').getAttribute('href'),url);
  assert.equal(await el('[name=robots][content*=noindex]').count(),0);
  const slider=el('#lab input');
  await slider.press('Home');
  for(const [i,h] of [-1,-.5,-.25,-.125,.125,.25,.5,1].entries()){
    if(i)await slider.press('ArrowRight');
    const text=await el('#lab output').innerText();
    // A centred difference is exact on quadratics. The secant slope equals
    // the derivative at the midpoint. Check independently of the readout.
    const expected=2*(2+h/2);
    assert(text.endsWith(String(expected).replace('.',',')+' м/с'),text);
    const line=await el('#lab .secant').evaluate(node=>['x1','y1','x2','y2'].map(k=>Number(node.getAttribute(k))));
    const [x,y,u,v]=line;
    assert(Math.abs((y-v)*6.5/(u-x)-expected)<1e-8);
    assert.equal(+await el('#lab .marker').getAttribute('cx'),35+65*(2+h));
    assert.equal(+await el('#lab .marker').getAttribute('cy'),188-10*(2+h)**2);
    assert((await slider.getAttribute('aria-valuetext')).includes('м/с'));
  }
  await el('.speed-lab summary').press('Enter');
  assert.match(await el('.speed-lab details').innerText(),/4 м\/с.*не определена/);
  await fits();
  for(const ans of ['14/2','0,5','−5']) {
    await submit('#answer',ans);
    await el('#next').press('Enter');
  }
  await el('#repeat').press('Enter');
  assert.match(await el('#question').innerText(),/t² \+ 4t/);
  await submit('#answer','4');
  assert.match(await el('#feedback').innerText(),/изменение квадрата/);
  await el('#hint').press('Enter');
  assert.match(await el('#tip').innerText(),/коэффициент/);
  for(const ans of ['8','1/4','−6']) {
    await submit('#answer',ans);
    await el('#next').press('Enter');
  }
  await el('#extra-start').press('Enter');
  const select=i=>el('.speed-choices input').nth(i).press('Space');
  await select(0);
  await submit('#speed-value','11');
  assert.match(await el('#speed-note').innerText(),/весь промежуток/);
  await select(1);
  await submit('#speed-value','11,00000000000000000001');
  assert.equal(await el('#speed-new').count(),0);
  await submit('#speed-value','12');
  assert.match(await el('#speed-note').innerText(),/среднюю скорость/);
  await el('#speed-help').press('Enter');
  assert.match(await el('#speed-note').innerText(),/s\(2 \+ h\) − 14/);
  await el('#speed-value').fill('22/2');
  await fits();
  await page.reload();
  assert.equal(await el('#speed-value').inputValue(),'22/2');
  assert.equal(await el('input:checked').getAttribute('value'),'1');
  await el('.neighbors a[href="#contents"]').press('Enter');
  await el('#find').waitFor();
  assert.equal(await el('#start').getAttribute('href'),'#u4.1');
  await el('#start').press('Enter');
  assert.equal(await el('#speed-value').inputValue(),'22/2');
  await el('#speed-value').press('Enter');
  assert.match(await el('#work').innerText(),/С помощью, после ошибки/);
  await el('#speed-new').press('Enter');
  assert.match(await el('#work').innerText(),/3t² \+ 2t/);
  assert.equal(await el('#speed-value').inputValue(),'');
  await select(0);
  await submit('#speed-value','8 3/4');
  assert.match(await el('#work').innerText(),/Самостоятельно/);
  await el('#speed-new').press('Enter');
  await page.emulateMedia({media:'print'});
  assert(await el('#worksheet').isVisible());
  assert(!await el('main').isVisible());
  assert(!/Ключ|касательной|секущей/.test(await el('#worksheet').innerText()));
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>{window.print=()=>window.printed=document.querySelector('#worksheet').textContent;});
  await page.getByText('Печать ключа к задаче').press('Enter');
  assert.match(await page.evaluate(()=>window.printed),/Ключ.*17,5 м\/с/);
  await select(0);
  await submit('#speed-value','17,5');
  assert.match(await el('#work').innerText(),/После показа ключа/);
  await el('#speed-back').press('Enter');
  assert.equal(await el('#worksheet section').count(),3);
  assert(await el('#lab input').isVisible());
  await el('.neighbors a[href="#u4.2"]').press('Enter');
  await el('main h1').filter({hasText:'4.2'}).waitFor();
  assert.equal(await el('#extra-start').count(),0);
  await page.goBack();
  await el('#extra-start').waitFor();
  await fits();
  await page.context().close();
  console.log('SPEED_WIDTH_OK',width);
}

async function sweep(browser) {
  const page=await create(browser,768);
  await page.evaluate(()=>{
    const $=s=>document.querySelector(s);
    function check(ok,label){if(!ok)throw Error(label+' '+$('#work').innerText);}
    function submit(selector,value) {
      const field=$(selector);
      field.value=String(value);
      field.dispatchEvent(new Event('input'));
      field.form.requestSubmit();
    }
    function lesson(values) {
      for(const value of values) {
        submit('#answer',value);
        check($('#next'),'step');
        $('#next').click();
      }
    }
    lesson([7,.5,-5]);
    const rounds=new Set();
    for(let i=0;i<6;i++) {
      $('#repeat').click();
      check(document.querySelectorAll("#speed-jump").length===1,"one graph link");
      const questions=Array.from(document.querySelectorAll('#worksheet section p'),p=>p.textContent.replaceAll(',','.'));
      const [,b,t]=questions[0].match(/t² \+ (\d+)t.*моменты (\d+) и/).map(Number);
      const [,finish]=questions[1].match(/до ([\d.]+) с/).map(Number);
      const [,c,d]=questions[2].match(/равно (\d+)h² − (\d+)h/).map(Number);
      const s=x=>x*(x+b);
      const speed=(s(t+1)-s(t-1))/2;
      const temperature=x=>c*x*x-d*x;
      lesson([speed,(s(finish)-s(t))/(finish-t)-speed,(temperature(.5)-temperature(-.5))]);
      rounds.add(questions.join(' '));
    }
    check(rounds.size===6,'repeat data');
    $('#extra-start').click();
    const seen=new Set();
    for(let i=0;i<9;i++) {
      const text=$('#work').innerText.replaceAll(',','.');
      const [,a,b,t,x,u,y]=text.match(/(\d+)t² \+ (\d+)t.*A \(([\d.]+); ([\d.]+)\) и B \(([\d.]+); ([\d.]+)\)/).map(Number);
      const path=z=>z*(a*z+b);
      check(path(t)===x&&path(u)===y,'point coordinates');
      const instant=text.includes('спидометр');
      const speed=instant?(path(t+.5)-path(t-.5)):(path(u)-path(t))/(u-t);
      seen.add([a,b,t,u].join('/'));
      const solve=value=>submit('#speed-value',value);
      $('.speed-choices input[value="'+Number(instant)+'"]').click();
      if(i<8) {
        solve('1/0');
        check($('#speed-note').textContent.includes('ненулевым'),'invalid denominator');
        solve(x);
        check($('#speed-note').textContent.includes('метрах'),'wrong units');
        $('#speed-help').click();
        check($('#speed-note').textContent.includes(instant?'h → 0':'секунд'),'hint');
      }
      solve((speed*8)+'/8');
      check($('#speed-new'),'solution');
      if(i<8)$('#speed-new').click();
      else check($('#work .speed-result').textContent.startsWith('Повтор.'),'repeat status');
    }
    check(seen.size===8,'unique exercises');
  });
  await page.context().close();
}

async function boundaries(browser) {
  const p=await create(browser,390);
  const get=()=>p.evaluate(key=>localStorage.getItem(key),key);
  await p.locator('#extra-start').click();
  await p.locator('#speed-value').fill('private test');
  const saved=await get();
  const other=await p.context().newPage();
  await other.goto(url+'#u4.1');
  await other.evaluate(()=>{window.print=()=>window.printed=true;});
  await p.locator('#speed-value').fill('latest');
  await other.getByText('Печать ключа к задаче').click();
  assert.equal(await other.evaluate(()=>window.printed),undefined);
  await other.getByText('Открыть последнее сохранение').click();
  await other.locator('#speed-value').waitFor();
  await p.locator('#speed-value').fill('newest');
  await other.locator('#speed-help').click();
  assert.match(await other.locator('#work').innerText(),/другой вкладке/);
  const latest=await get();
  assert.notEqual(latest,saved);
  await other.goto(url+'?room=demo#u4.1');
  await other.locator('#extra-start').click();
  assert.equal(await other.locator('#speed-value').inputValue(),'');
  await other.locator('#speed-value').fill('room');
  await p.evaluate(url=>{
    const frame=document.createElement('iframe');
    frame.src=url+'#u4.1';
    document.body.append(frame);
  },url);
  const frame=p.frameLocator('iframe').last();
  await frame.locator('#extra-start').click();
  assert.equal(await frame.locator('#speed-value').inputValue(),'');
  await frame.locator('#speed-value').fill('frame');
  assert.equal(await get(),latest);
  for(const data of [{active:true,index:0,log:['Самостоятельно']},{active:true,index:0,solved:true,log:[]}]){
    await p.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[key,data]);
    await p.reload();
    assert(!/undefined|NaN/.test(await p.locator('#work').innerText()));
  }
  await p.context().close();
  const offline=await create(browser,320,true);
  await offline.locator('#extra-start').click();
  await offline.locator('#speed-value').fill('11');
  await offline.locator('#speed-back').click();
  await offline.locator('#extra-start').click();
  assert.equal(await offline.locator('#speed-value').inputValue(),'11');
  await offline.context().close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']});
  try {
    for(const width of [320,390,768,1280])await journey(browser,width);
    await sweep(browser);
    await boundaries(browser);
    assert.deepEqual(errors,[]);
    console.log('NIKOLSKY_SPEED_OK');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
