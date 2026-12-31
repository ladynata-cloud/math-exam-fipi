'use strict';
// node ege-profil/space-methods/tests/route.browser.cjs
// All drafts and drawings are synthetic and isolated. No external traffic.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../../..');
const base='https://lesson.test/ege-profil/space-methods/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.LOCAL_CHROMIUM||process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
 for(const width of [320,1220]){
  const errors=[],pg=await browser.newPage({viewport:{width,height:860}});
  pg.setDefaultTimeout(6000);
  pg.on('pageerror',e=>errors.push(String(e)));
  await pg.route('**/*',r=>{
   const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
   if(url.origin!=='https://lesson.test'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
   return r.fulfill({path:file});
  });
  await pg.goto(base+'#route');
  await pg.locator('#r14-select').waitFor({state:'attached'});
  const data=await pg.evaluate(async()=>{
   const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
   const ok=(b,w)=>{if(!b)throw Error(location.hash+' '+w+' '+($('#fb')?.textContent||''));};
   const click=s=>{ok($(s),s);$(s).click();};
   const fill=(el,s)=>{el.value=s;el.dispatchEvent(new Event('input',{bubbles:true}));};
   const fit=()=>ok(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
   const go=async h=>{if(location.hash!=='#'+h)await new Promise(r=>{window.addEventListener('hashchange',r,{once:true});location.hash=h;});fit();};
   const store=k=>JSON.parse(localStorage.getItem('me.space14.v1.'+k));
   const jobs=[4,5,4,90,12,'3/5',70,'3/7',4];
   for(const [i,v] of jobs.entries()){
    await go('route/'+(i+1));click('[data-ans="2"]');ok($('#r14-fb').textContent,'diagnosis');
    click('[data-ans="1"]');click('#r14-second [type=button]');
    fill($('#r14-second input'),'99');click('#r14-second [type=submit]');ok(!store('routeChecks')[i].done,'false credit');
    fill($('#r14-second input'),v);click('#r14-second [type=submit]');ok(store('routeChecks')[i].done,'stage incomplete');fit();
   }
   await go('route/10');await go('route/11');await go('route/12');
   for(const name of ['x02','b2602']){
    await go('exam/'+name);ok(!$('#model')&&!$('.method'),'blind');const answer=name==='x02'?'3√11/11':'64√3/3';
    const submit=()=>click('#full14 [type=submit]');
    fill($('[name=number14]'),answer);submit();ok(!store('paper.'+name).correct,'number alone');
    fill($('[name=partA]'),'Первый довод <b>текст</b>');submit();ok(!store('paper.'+name).correct,'no second argument');
    fill($('[name=partB]'),'Второй довод и формула');submit();ok($('#sign14'),'proof rubric');
    click('#sign14');ok(!store('paper.'+name).finished,'empty checks');
    all('[data-criterion]').forEach(e=>e.click());click('#sign14');ok(store('paper.'+name).finished,'sign-off');
    await go('repeat/'+name);ok(!$('#full14'),'early repeat blocked');
   }
   await go('route');ok($('progress').value===11,'11 stages');
   const now=Date.now();Date.now=()=>now+3*86400000+1;
   await go('progress');ok($('a[href="#repeat/x02"]'),'due');
   await go('repeat/x02');ok($('[name=partA]').value===''&&!$('#model'),'clean paper');
   fill($('[name=partA]'),'Проверяю площади');fill($('[name=partB]'),'Проверяю нормаль');fill($('[name=number14]'),'3/√11');
   click('#full14 [type=submit]');all('[data-criterion]').forEach(e=>e.click());click('#sign14');
   await go('route');ok($('progress').value===12,'12 stages');
   await go('repeat/b2602');await go('exam/b2602');await go('repeat/b2602');
   ok($('#attempt14').textContent.includes('опорой'),'prior paper opened during repeat');
   await go('predict/b2601');fill($('#prediction14 input'),8);click('#prediction14 button');
   ok($('#observe14.notice'),'wrong scaling');fill($('#prediction14 input'),2);click('#prediction14 button');
   ok($('#observe14.good'),'scaling');click('#before14');await go('exam/b2601');ok(store('paper.b2601').known,'seen model');
   const rows=[...MEBank,...MEExtra14];
   for(const x of rows){
    if(['x02','b2602'].includes(x.id))continue;
    await go('exam/'+x.id);
    for(const k of ['proof','calculation']){click('[data-aid='+k+']');ok($('#clue14').textContent.length>12,'help');}
    click('[data-aid=model]');ok($('#demo14 svg'),'optional model');click('[data-act=reset]');fit();
    fill($('[name=partA]'),'а) Первый довод');fill($('[name=partB]'),'б) Второй довод');fill($('[name=number14]'),-100);
    click('#full14 [type=submit]');ok(!store('paper.'+x.id).correct,'wrong answer');click('#full14 [type=submit]');
    fill($('[name=number14]'),x.final.a);click('#full14 [type=submit]');ok($('#sign14'),'review');
    all('[data-criterion]').forEach(e=>e.click());click('#sign14');fit();
    ok(store('paper.'+x.id).help.length>=3&&store('paper.'+x.id).finished,'helped paper');
   }
   let count=0,steps=0;
   async function through(id,path,questions){
    await go(id+path);ok(!$('main .crumb').textContent.includes(' 0 из '),'incorrect numbering');
    for(const [i,q] of questions.entries()){
     ok($('#question'),'missing prompt');
     const submit=()=>click('#step [type=submit]');
     const setPoints=names=>{click('[data-act=erase]');for(const name of names)all('.letters button').find(b=>b.textContent===name).click();};
     if(q.type==='points'){
      const names=all('.letters button').map(b=>b.textContent),bad=names.find(a=>!q.a.includes(a)&&!q.also?.flat().includes(a));
      if(bad)setPoints([bad,...q.a.slice(1)]);
     }else if(q.options)click('.opt[data-index="1"]');
     else all('#step input').forEach(el=>fill(el,'-987'));
     submit();ok(!$('#fb.ok'),'incorrect accepted');
     click('[data-act=hint]');ok($('#fb').textContent.length>10,'hint');fit();
     if(q.type==='points')setPoints(q.a);
     else if(q.options)click('.opt[data-index="'+q.options.indexOf(q.a)+'"]');
     else all('#step input').forEach((el,j)=>fill(el,[q.a].flat()[j]));
     submit();ok($('#fb.ok'),'correct rejected at step '+i);
     click('#submit [data-act=next]');fit();steps++;
    }
    ok($('.good'),'end');count++;
   }
   for(const x of MEExtra14)await through(x.id,'',x.steps);
   for(const [id,paths] of Object.entries(MEPaths14))for(const [i,p] of Object.entries(paths)){
    const primary=JSON.stringify(store(id)?.modes?.learn);
    await through(id,'/path'+i,p.steps);
    ok(store(id).paths[i].done&&primary===JSON.stringify(store(id).modes?.learn),'branch independence');
   }
   for(const pair of [['M','F'],['F','M'],['M','P'],['P','M']]){
    localStorage.setItem('me.space14.v1.b2601',JSON.stringify({modes:{learn:{step:2}}}));
    await go('practice');await go('b2601');
    for(const name of pair)all('.letters button').find(b=>b.textContent===name).click();
    click('#step [type=submit]');ok($('#fb.ok'),'angle '+pair);click('#submit [data-act=next]');
    fill($('#step input'),'18');click('#step [type=submit]');const initial=$('#fb').textContent;
    click('#step [type=submit]');ok($('#fb').textContent!==initial,'same advice');
   }
   localStorage.setItem('me.space14.v1.c8',JSON.stringify({modes:{transfer:{done:14600,credit:true,draft:['12/13']}}}));
   await go('c8/transfer');ok(!$('#step input').value,'old answer visible');
   fill($('#step input'),'8/17');click('#step [type=submit]');ok($('.good')&&store('c8').oldBase14.credit,'lost archive');
   await go('exam/x02');ok($('[name=partA]').value.includes('<b>')&&!$('#print14 b'),'draft integrity');
   return {count,steps,papers:rows.length};
  });
  await pg.emulateMedia({media:'print'});
  assert.match(await pg.locator('#print14').innerText(),/Первый довод.*[\s\S]*Второй довод/);
  assert(await pg.locator('#print14').isVisible());
  await pg.emulateMedia({media:'screen'});
  const [file]=await Promise.all([pg.waitForEvent('download'),pg.locator('#compare14 [data-act=export]').click()]);
  const report=fs.readFileSync(await file.path(),'utf8');
  assert(report.includes('Первый довод')&&report.includes('Второй довод')&&report.includes('Отсроченная работа'));
  await pg.reload();assert.equal(await pg.locator('[name=number14]').inputValue(),'3√11/11');
  assert.deepEqual(errors,[]);await pg.close();console.log(width,data);
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
