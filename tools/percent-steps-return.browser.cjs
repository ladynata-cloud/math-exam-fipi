'use strict';
// Exercise both standalone files through their public controls. No pupil data.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),origin='https://local.invalid';
const paths=['/trainers/prosto-procenty-6.html','/trainers/prosto-procenty-6-part2.html'];
const src=paths.map(f=>fs.readFileSync(root+f,'utf8'));
const sameEngine=s=>s.slice(s.indexOf('// The same engine'),s.indexOf('function save(){'));
assert(sameEngine(src[0]).length>5000);
assert.equal(sameEngine(src[0]),sameEngine(src[1]));
const more=src.map(s=>JSON.parse('['+s.split('const moreTasks=[')[1].split('\n];')[0]+']'));
const first=Function("const eq=()=>'',frac=()=>'';"+src[0].slice(src[0].indexOf('const tasks=['),src[0].indexOf('function percentCourse'))+"return tasks")();
const second=JSON.parse('['+src[1].split('const tasks=[')[1].split('];')[0]+']');
const bank=[first.map(x=>[x,...(x.second?[x.second]:[])]),second.map(x=>x.steps)];
const expected=[1,3,100/10,20+4,2,10/2,5*10,4/4,3*25,100-37,12/2,20/4,1,1,16*3/4,200/100,500/100,5*3,60/10,300/100,3*2];
assert.deepEqual(bank[0].flat().map(x=>x.a),expected);
assert.equal(first[4].options[expected[4]],'100%');
assert.equal(first[12].options[expected[12]],12/2>8/2?'Из второй':'Из первой');
assert.equal(first[13].options[expected[13]],100/4+'%');
const close=(x,y)=>assert(Math.abs(x-y)<1e-8,[x,y].join(' ≠ '));
for(const [i,t] of second.entries()){
 const {p,total,part,kind}=t.model;
 close(total*p/100,part);
 if(t.steps.length>1)close(t.steps[0].a,kind==='change'?part:total/100);
 close(t.steps.at(-1).a,kind==='change'?total+([21,24].includes(i)?1:-1)*part:kind==='whole'?total:kind==='rate'?100*part/total:part);
}
const oracle=[
 [200/100,7,80/10,30+2,9*10,14/2,5/20*100,36/4,2/4*100,100-46,18/2,28/4,20/2-14/2,100/8,24*.75,900/100,1200/100,600*.04,170/10,450/100,400*.02],
 [600/100,450/100,68/100,310/10,92/4,900/100,900*.06,150/100,150*.12,420/100,420*.15,180*.35,200*.18,
  80/100,24/80*100,48/100,18/48*100,21/60*100,36/80*100,9/40*100,35/5,35/.05,24/20,24/.2,18/.25,54/.12,54/.75,
  1800*.2,1800*.8,750*.1,750*1.1,120*.35,300*.15,300*.85,1500*.08,1500*1.08,470*(1-0),36*1,39/50*100,56/.4,960*.15,960*.85]
];
assert.equal(new Set(more.flat().map(x=>x[0])).size,63);
for(const [i,list] of more.entries()){
 assert.equal(list.length,oracle[i].length);assert.equal(bank[i].flat().length,list.length);
 for(const [j,[q,a,h,s]]of list.entries()){
  close(a,oracle[i][j]);assert.notEqual(a,bank[i].flat()[j].a);
  assert(q&&h&&s&&h!==s);
 }
}
console.log('PERCENT_KEYS_OK',first.length,second.length,63);
async function handle(route){
 const u=new URL(route.request().url()),file=path.resolve(root,'.'+u.pathname);
 if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
 return route.fulfill({path:file});
}
async function run(b,i,width,offline=false){
 const c=await b.newContext({viewport:{width,height:820}});
 if(offline)await c.setOffline(true);else await c.route('**/*',handle);
 const url=offline?require('node:url').pathToFileURL(root+paths[i]).href:origin+paths[i]+'?from=oge';
 const errors=[];
 const page=async()=>{
  const p=await c.newPage();p.setDefaultNavigationTimeout(120000);p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));await p.goto(url);return p;
 };
 const p=await page(),stale=await page(),press=sel=>p.press(sel,'Enter');
 const submit=async(sel,v)=>{await p.fill(sel,String(v).replace('.',','));await press(sel)};
 const fit=async at=>{
  const r=await p.evaluate(()=>{
   const w=document.documentElement.clientWidth;
   return [document.documentElement.scrollWidth-w,...[...document.querySelectorAll('#lesson button,#lesson input')].filter(el=>{
    const rect=el.getBoundingClientRect();return rect.width&&(rect.left< -1||rect.right>w+1);
   }).map(el=>el.id||el.textContent)];
  });
  assert.deepEqual(r,[0],at+' '+JSON.stringify(r));
 };
 const snapshot=()=>p.evaluate(()=>[document.getElementById('number')?.value,[...document.querySelectorAll('[data-k][aria-pressed=true],[data-choice][aria-pressed=true]')].map(e=>e.dataset.k||e.dataset.choice),...['feedback','tip','practice','score'].map(id=>document.getElementById(id).innerText)]);
 let n=0;
 for(const [ix,group]of bank[i].entries())for(const [j,t] of group.entries()){
  const at=[i,width,ix,j].join('/');
  assert.equal(await p.textContent('#step'),'Задание '+(ix+1),at);
  assert.equal(await p.locator('#steps,#stepSolution,#newTask').count(),0,at);
  await fit(at);
  if(i)assert.match(await p.getAttribute('.model-bar','aria-label'),/Целое/);
  const mark=t.mode==='mark',choice=!!t.options;
  if(mark){
   await p.press('[data-k="0"]','Space');await p.keyboard.press('ArrowRight');await p.keyboard.press('Space');await press('#check');
  }else if(choice){
   await press('[data-choice="0"]');await press('#check');
  }else{
   if(i===0&&ix===1){await submit('#number','3.000000000000000001');assert(!await p.isVisible('#next'))}
   await submit('#number',Object.keys(t.errors||{})[0]||9999);
  }
  assert(await p.isVisible('#feedback'),at);assert(!await p.isVisible('#next'),at);
  assert.equal(await p.locator('#stepSolution').count(),0);
  await press('#hint');const before=await snapshot();
  await p.reload();assert.deepEqual(await snapshot(),before,at);
  await press('#method');assert((await p.textContent('#methodText')).length>15);
  await press('#steps');assert((await p.textContent('#stepSolution')).length>5);
  await fit(at);await press('#newTask');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'fresh');
  assert.equal(await p.textContent('#fresh'),more[i][n][0]);
  assert.equal(await p.locator('#freshReveal,#freshSolution').count(),0);
  await submit('#freshNumber',t.a);
  assert.equal(await p.textContent('#freshStatus'),more[i][n][2]);
  await press('#freshReveal');await p.fill('#freshNumber','13,');await fit(at);
  await p.reload();assert.equal(await p.inputValue('#freshNumber'),'13,');
  assert.equal(await p.textContent('#freshSolution'),more[i][n][3]);
  assert((await p.textContent('#stepSolution')).length>5);
  await submit('#freshNumber',more[i][n][1]);
  assert.match(await p.textContent('#freshStatus'),/С помощью/);
  assert.equal(await p.textContent('#score'),ix+' из '+bank[i].length);
  await press('#freshRepeat');await submit('#freshNumber',more[i][n][1]);
  assert.match(await p.textContent('#freshStatus'),/Знакомый повтор/);
  await press('#backToTask');
  if(mark){
   for(let k=0;k<Math.max(t.a,2);k++)if((k<2)!==(k<t.a))await p.press('[data-k="'+k+'"]','Space');
   await press('#check');
  }else if(choice){await press('[data-choice="'+t.a+'"]');await press('#check')}
  else await submit('#number',t.a);
  assert(await p.isVisible('#next'),at);
  assert.match(await p.textContent('.attemptState'),/С помощью/,at);
  if(n===0){
   await stale.press('#list','Enter');await stale.press('[data-index="3"]','Enter');
   assert.match(await stale.textContent('#saveNote'),/другой вкладке/);
   await stale.reload();assert.equal(await stale.textContent('#score'),'1 из '+bank[i].length);
   await stale.close();
  }
  await fit(at);await press('#next');n++;
 }
 assert(await p.isVisible('#result'));
 await p.reload();assert(await p.isVisible('#result'));
 await press('#review');await press('[data-index="1"]');
 assert.match(await p.textContent('.attemptState'),/Знакомое/);
 assert.deepEqual(errors,[]);
 console.log('PERCENT_RETURN_OK',i,width,offline,n);await c.close();
}
async function prior(b,i){
 const c=await b.newContext({viewport:{width:320,height:760}});
 await c.route('**/*',handle);
 const p=await c.newPage();p.setDefaultNavigationTimeout(120000);p.setDefaultTimeout(5000);
 const press=sel=>p.press(sel,'Enter'),jump=async ix=>{await press('#list');await press('[data-index="'+ix+'"]')};
 const key=i?'mx-prosto-procenty-6-class-v2-part2':'mx-prosto-procenty-6-class-v1';
 await p.goto(origin+paths[i]+'?from=oge');
 await p.evaluate(key=>localStorage.setItem(key,JSON.stringify({ix:1,si:0,second:false,passed:[0,3],finished:false})),key);
 await p.reload();
 assert.equal(await p.textContent('#score'),'2 из '+bank[i].length);
 await p.fill('#number','1');await press('#number');await press('#hint');await press('#hint');await press('#hint');
 assert(!await p.isVisible('#tip'));
 await p.fill('#number','2,');await jump(4);await jump(1);
 assert.equal(await p.inputValue('#number'),'2,');
 assert.equal(await p.isVisible('#feedback'),false);
 assert.match(await p.textContent('.attemptState'),/С помощью/);
 await p.fill('#number',String(bank[i][1][0].a));await press('#number');
 assert.match(await p.textContent('.attemptState'),/С помощью/);
 await press('#newTask');await p.fill('#freshNumber','6,');await p.reload();
 assert.equal(await p.inputValue('#freshNumber'),'6,');
 await press('#backToTask');await jump(3);
 assert.match(await p.textContent('.attemptState'),/Знакомое/);
 assert.equal(await p.textContent('#score'),'3 из '+bank[i].length);
 assert.match(await p.getAttribute('#courseBack','href'),/oge/);
 await c.close();
 console.log('PERCENT_OLD_OK',i);
}
async function edge(b,i){
 const c=await b.newContext({viewport:{width:320,height:760}});
 await c.route('**/*',handle);
 await c.addInitScript(()=>{Storage.prototype.setItem=()=>{throw Error('blocked')}});
 const p=await c.newPage();p.setDefaultNavigationTimeout(120000);p.setDefaultTimeout(5000);
 await p.goto(origin+paths[i]);await p.press('#list','Enter');await p.press('[data-index="1"]','Enter');
 await p.fill('#number','1');await p.press('#number','Enter');await p.press('#newTask','Enter');
 await p.fill('#freshNumber',String(more[i][1][1]));await p.press('#freshNumber','Enter');
 assert.match(await p.textContent('#freshStatus'),/Самостоятельно/);
 await p.fill('#number',String(bank[i][1][0].a));await p.press('#number','Enter');
 assert.match(await p.textContent('.attemptState'),/После исправления/);
 assert(await p.isVisible('#saveNote'));
 await c.close();
}
(async()=>{const b=await chromium.launch();
 try{for(let i=0;i<2;i++){await edge(b,i);await prior(b,i);for(const w of [320,1280])await run(b,i,w);await run(b,i,320,true)}}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
