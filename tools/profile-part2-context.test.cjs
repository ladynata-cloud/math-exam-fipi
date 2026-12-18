'use strict';
// Browser regression for the existing course. Synthetic learners and local files only.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const course='/ege-profil/space-methods/';
const task='/ege-profil/start/index.html#practice/geo-angles/independent';
const store='mathexam.profileStart2027.v1';
const local=process.env.CHROMIUM_EXECUTABLE_PATH||process.env.LOCAL_CHROMIUM;
const serve=()=>http.createServer((req,res)=>{
 try{
  let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!file.startsWith(root+path.sep))throw Error();
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
  res.end(fs.readFileSync(file));
 }catch{res.writeHead(404).end();}
});
const probes=[[25,12,4],[6,-189],[18,2],[2,20],['1/3','2/9'],[27,0],[27,18]];
const geometry=require('../ege-profil/start/geometry-data.js');
const angles=geometry.find(l=>l.id==='geo-angles').tasks;

test('Triangle hints, personal skill map, seven first moves, drawing replay and book return',async t=>{
 const srv=serve();await new Promise(done=>srv.listen(0,'127.0.0.1',done));
 t.after(()=>srv.close());
 const origin='http://127.0.0.1:'+srv.address().port;
 const browser=await chromium.launch({executablePath:local,args:['--no-sandbox']});
 t.after(()=>browser.close());
 const errors=[];
 for(const width of [320,1220]){
  const pg=await browser.newPage({viewport:{width,height:880}});
  pg.setDefaultTimeout(5500);
  pg.on('pageerror',e=>errors.push(e.message));
  const at=s=>pg.locator(s);
  const fits=async()=>assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),pg.url());
  const shot=async name=>{if(process.env.PATH_SHOTS)await pg.screenshot({path:path.join(process.env.PATH_SHOTS,name+width+'.png'),fullPage:true});};
  const setup=async (id,url=task)=>{
   await pg.evaluate(([key,id])=>{
    localStorage.setItem(key,JSON.stringify({version:1,records:{},seen:{[id]:1},sessions:{'geo-angles:independent':{
     taskId:id,step:0,wrong:false,assisted:false,familiar:false,done:false,draft:'',answers:[],started:'2026-12-10T00:00:00.000Z',registered:false
    }}}));
   },[store,id]);
   await pg.goto(origin+url);await pg.reload();
   await at('#answer-form').waitFor();await at('#hint').click();
  };
  await pg.goto(origin+task);
  const checks=[/48° и 67°/,/равные углы/,/смежный.*124°/,/дол.*180°/,/64° и 46°/,/DE и BC/];
  const wrong=[['115',/сумма углов A и B/],['142',/двух равных углов/],['124',/Внешний угол/],
   ['20',/одна доля/],['32',/угол DAC/],['58',/угол B, равный углу ADE/]];
  for(const [i,x] of angles.entries()){
   await setup(x.id);
   const ask=await at('#hint-box [data-method-question]').innerText();
   assert.match(ask,checks[i]);assert.doesNotMatch(ask,/Какие лучи образуют известный угол/);
   assert.equal(await at('#ratio-work').count(),i===3?1:0);
   await at('#answer').fill(wrong[i][0]);await at('#submit-answer').click();
   assert.match(await at('#feedback').innerText(),wrong[i][1]);
   assert.equal(await at('#next').isVisible(),false);
   assert.doesNotMatch(await at('#difficulty-help').innerText(),/Корни|Синус/);
   await fits();
  }
  for(const url of [task,'/downloads/trainers/ege-profil-start/ege-profil-start.html#practice/geo-angles/independent']){
   await setup('geo-angles-ratio',url);
   const text=await at('#hint-box').innerText();
   assert(!/(^|\s)80°/.test(text));
   assert.equal(await at('[data-ratio-guide] i').count(),9);
   await at('#answer').fill('20');await at('#submit-answer').click();
   assert.match(await at('#feedback').innerText(),/одна доля/);
   assert.doesNotMatch(await at('#difficulty-help').innerText(),/Корни|Синус/);
   await at('#hint').click();await at('#angle-current-help').click();
   assert(await at('#hint-box').isVisible());
   for(const [value,expected] of [['3',/число углов/],['9',/180° на 9/],['60',/девятью/],['20',/4 · 20°/]]){
    await at('#ratio-number').fill(value);await at('#ratio-number').press('Enter');
    await at('[data-ratio-note]').filter({hasText:expected}).waitFor();await fits();
   }
   assert.equal(await at('#answer').inputValue(),'20');
   assert.equal(await at('#next').isVisible(),false);
   if(url===task){
    const result=await pg.evaluate(key=>JSON.parse(localStorage.getItem(key)).sessions['geo-angles:independent'],store);
    assert(result.assisted&&!result.done);assert.deepEqual(result.answers,[]);
    await shot('angles');
   }
   await at('#answer').fill('80');await at('#submit-answer').click();
   assert(await at('#next').isVisible());
  }
  await pg.goto(origin+'/ege-profil/part-two/index.html#fipi/2027/14');
  await at('a[href="'+course+'#skills"]').first().click();
  await at('.cp-layout').waitFor();
  const ids=[];
  const routes=await at('.cp-index a').evaluateAll(links=>links.map(a=>a.hash));
  assert.equal(routes.length,7);
  for(const hash of routes){
   await pg.goto(origin+course+hash);
   await at('.cp-index [aria-current][href="'+hash+'"]').waitFor({state:'attached'});
   ids.push(...await at('.cp-open').evaluateAll(links=>links.map(a=>a.hash.split('/')[0].slice(1))));
   await fits();
   if(hash==='#skills/line-plane')await shot('map');
  }
  assert.equal(ids.length,60);
  assert.deepEqual(ids.sort(),await pg.evaluate(()=>[...MEVectorLessons,...MECoordinateLessons,...MEChallenges,...MEBank].map(x=>x.id).sort()));
  for(const [row,answers] of probes.entries()){
   const id='m'+(row+1);
   await pg.goto(origin+course+'#'+id);
   await at('#cp-choice details[open]').waitFor();
   const choices=await pg.evaluate(id=>MESpaceChoices[id].options,id);
   assert.equal(choices.length,answers.length+1);
   for(const [i,o] of choices.entries()){
    await at('[data-choice="'+i+'"]').click();
    assert.equal(await at('#model .me-point-pad[fill-opacity="1"]').count(),o.focus.length);
    if(o.repair){
     assert.equal(await at('.cp-revisit').getAttribute('href'),'#'+o.repair+'/learn/'+id);
     assert.equal(await at('.cp-probe').count(),0);
     if(id==='m6'){
      await at('.cp-revisit').click();await at('.cp-back').click();
      await at('#cp-choice summary').click();
     }
    }else{
     await at('.cp-probe input').fill('987');await at('.cp-probe button').click();
     assert((await at('.cp-probe p').innerText()).length>10);
     await at('.cp-probe input').fill(String(answers[o.method]));await at('.cp-probe button').click();
     assert.match(await at('.cp-probe p').innerText(),/Верно/);
     if(id==='m6'&&o.method===0)await shot('method');
    }
    await fits();
   }
   const r=await pg.evaluate(id=>JSON.parse(localStorage.getItem('me.space14.v1.'+id)).modes.learn,id);
   assert(!r.done&&!r.credit&&!r.step);assert.equal(r.firstChoice,0);
  }
  await pg.goto(origin+course+'#m6');
  await at('#cp-choice summary').click();
  await at('[data-choice="0"]').click();
  await pg.evaluate(()=>{const key='me.space14.v1.m6';const v=JSON.parse(localStorage.getItem(key));delete v.modes.learn.probePassed;localStorage.setItem(key,JSON.stringify(v));});
  await pg.reload();await at('#cp-choice summary').click();
  assert.equal(await at('.cp-probe input').inputValue(),'27');
  assert(await at('.cp-probe input').isEditable());
  await pg.goto(origin+course+'#v1');
  await at('.opt[data-index="0"]').click();await pg.reload();
  assert.equal(await at('.opt[data-index="0"]').getAttribute('aria-pressed'),'true');
  await at('#submit button.primary').click();await at('[data-act=next]').click();
  await at('.letters button').getByText('D',{exact:true}).click();await pg.reload();
  assert.equal(await at('#picked').innerText(),'D');
  await at('.letters button').getByText('C',{exact:true}).click();await at('#submit button.primary').click();
  await at('[data-act=next]').click();await at('#step input').fill('+3');
  await at('[data-act=review]').click();await at('[data-path=prev]').click();await at('[data-path=prev]').click();
  assert.match(await at('.cp-replay strong').innerText(),/Условие/);
  await at('[data-path=next]').click();await at('[data-path=live]').click();await pg.reload();
  assert.equal(await at('#step input').inputValue(),'+3');
  assert.match(await at('#question').innerText(),/ордината точки D/);
  await at('a[href="/books/ege/profile.html#n14"]').click();await at('#n14').waitFor();
  await pg.goto(origin+'/ege-profil/part-two/index.html#lesson/p2-15-projection');
  await at('a[href="'+course+'#v8"]').first().click();await at('#question').waitFor();
  assert.match(decodeURIComponent(await at('#boardLink').getAttribute('href')),/space-methods.html#v8$/);
  await pg.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw Error('blocked');}});});
  await pg.goto(origin+course+'?private=1#v1');await at('.opt[data-index="0"]').click();
  await at('#submit button.primary').click();await at('#warning').waitFor();
  await at('a[href="#skills"]').first().click();await at('.cp-resume a').click();
  await at('#picked').waitFor();
  await pg.close();
 }
 assert.deepEqual(errors,[]);
});
