'use strict';
// Run with Node and Playwright. No student data or live rooms.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base=path.join(__dirname,'..','ege-profil','visual-steps');
const pageURL=name=>pathToFileURL(path.join(base,name+'.html')).href;

function exercise({n,p,v,clean}){
 const $=s=>document.querySelector(s), btn=s=>$('[data-do="'+s+'"]');
 const check=(x,m)=>{if(!x)throw Error([n,p,v,innerWidth,m,$('#work').innerText.slice(0,180)].join(' '))};
 const fits=()=>check(document.documentElement.scrollWidth<=innerWidth+1,'overflow');
 const press=x=>{const b=btn(x);check(b&&!b.disabled,'button '+x);b.click();fits()};
 const enter=(s,x)=>{const a=$(s);a.value=x;a.dispatchEvent(new Event('input',{bubbles:true}))};
 const response=x=>{enter('#answer',x);$('#step').requestSubmit();fits()};
 const t=JSON.parse($('#bank').textContent).find(r=>r.n===n&&r.pair===p&&r.v===v);
 check(t.q.length>20&&t.steps.length===3&&t.choices.length===3,'invalid content');
 check($('#problem').innerText.includes(t.title),'wrong task');
 check($('#pair').value===String(p),'pair');
 check($('.links a').hash==='#fipi/2027/'+n,'mapping');
 if(n===14&&p===3)check($('figcaption')?.textContent.includes('Проекция'),'angle projection');
 if([14,17].includes(n))check($('figure svg')&&$('figure svg').getBoundingClientRect().height>40,'diagram');
 fits();
 if(v){
  check(!$('.opt')&&!$('#answer'),'B must start without choices');
  press('start');check($('.error')&&!$('.opt'),'empty draft');
  enter('#draft','Я обозначу переменную. <img src=x onerror=alert(1)>');
  press('start');check(!$('#work img'),'plain text only');
 }
 if(!clean){
  press('choice1');check($('.wrong')&&$('.error'),'method feedback');
  press('choice2');check(document.querySelectorAll('.wrong').length===2,'two wrong starts');
  press('hint');check($('.hint'),'first hint');
 }
 press('choice0');
 for(const [i,q] of t.steps.entries()){
  check($('#answer')&&$('.ask'),'numeric field');
  if(!clean){
   for(const invalid of ['','  ','−','1/0','1e3','1,2,3','2 4','NaN','0x10']){
    response(invalid);check($('.error')&&!$('#error'),'invalid '+invalid);
   }
   press('hint');check($('.hint'),'hint '+i);
   response('9999999999');check($('#error'),'reject '+i);
   if(n<=15)check(Object.keys(q.mistakes||{}).length,'missing numeric feedback '+i);
   for(const [mistake,feedback] of Object.entries(q.mistakes||{})){
    response(mistake);check($('#error'),'specific feedback '+i);
    if(n<=15)check($('#error p').textContent===feedback,'wrong feedback '+i);
   }
  }
  const val=String(q.a).replace('.',',').replace('-','−');
  response(i===1&&Number.isInteger(q.a)?String(q.a*2)+'/2':val);
  check(!$('#error'),'correct '+val);
 }
 check($('.tag')&&btn('compare')&&!$('.proof'),'no premature proof');
 if(!v){press('compare');check(!$('.proof'),'empty justification');$('#paper').click()}
 press('compare');check($('.criterion')||$('.hint'),'self-check');
 check($('.proof')&&!$('#work img'),'solution');
 if($('#slider')){
  const a=$('#slider');
  for(let k=+a.min;k<=+a.max;k++){
   enter('#slider',String(k));check($('#outcome').textContent.length>4,'model');
   check(!/NaN|undefined/.test($('#plot').innerHTML+$('#outcome').textContent),'model domain');
   if(n===18){
    const z=$('#outcome').textContent;
    const bottom=v?6:3,l=v?14:7,h=v?22:11;
    check(k===bottom?z.includes('бесконечно'):z.includes('— '+(k<bottom||k>h?0:k<=l?2:1)+'.'),'parameter graph');
   }
   fits();
  }
 }
 press('checked');
 check($('#work .tag').innerText===(clean?'С первой попытки':'С подсказкой'),'classification');
 return t.steps.length;
}
async function main(){
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 try{
 for(const width of [320,390,768,1280]){
  const context=await browser.newContext({offline:true,viewport:{width,height:820}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
  for(let n=13;n<=19;n++)for(let v=0;v<=1;v++){
   await page.goto(pageURL('first')+'#'+n+'/'+v);
   await page.waitForFunction(k=>document.querySelector('#method-link')?.hash==='#'+k,[n,1,v].join('/'));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  const clean=width===390||width===768;
  let total=0;
  for(let n=13;n<=19;n++)for(let p=1;p<=3;p++)for(let v=0;v<=1;v++){
   await page.goto(pageURL('method')+'#'+[n,p,v].join('/'));
   await page.waitForFunction(x=>document.title.startsWith(x),'№'+n+' · '+p+(v?'Б':'А'));
   if(n===13&&p===1&&v===0){
    const home=page.locator('[data-mathexam-home-link]');
    const box=await home.boundingBox();
    assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.height>=44,'home target');
    assert.equal(await home.getAttribute('href'),'https://mathexam.space/');
    await home.click({trial:true});
   }
   total+=await page.evaluate(exercise,{n,p,v,clean});
  }
  assert.equal(total,126);
  await page.reload();
  assert.equal(await page.innerText('#score'),'42 из 42');
  await page.click('#reportBtn');
  assert.match(await page.innerText('#report'),clean?/без подсказок — 21 из 21/:/без подсказок — 0 из 21/);
  assert.equal(await page.locator('.stat').count(),42);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('[data-do=download]')]);
  const report=require('node:fs').readFileSync(await download.path(),'utf8');
  assert.ok(!report.includes('img src')&&!report.includes('Я обозначу'));
  assert.equal(report.split('https://mathexam.space/ege-profil/visual-steps/method.html#').length,43);
  assert.deepEqual(errors,[]);
  console.log('EGE_OPENING_OK',width,total,'steps',clean?'first try':'hints and errors');
  await context.close();
 }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
