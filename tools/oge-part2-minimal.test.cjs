'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {JSDOM,VirtualConsole}=require('jsdom');
const files={20:'oge-task20-equations.html',21:'oge-task21-word-problems.html',22:'oge-task22-functions-graphs.html'};
const html=n=>fs.readFileSync(path.join(__dirname,'../trainers',files[n]),'utf8');
function seeded(seed){let s=seed>>>0;return()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296;};}
async function boot(n,{saved,blocked}={}){
 const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));vc.on('error',e=>errors.push(String(e)));
 const dom=new JSDOM(html(n),{url:'https://example.test/trainers/'+files[n],runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.Math.random=seeded(901+n);w.__TESTHOOK__=true;if(saved)w.localStorage.setItem('oge21_prog',JSON.stringify(saved));if(blocked)Object.defineProperty(w,'localStorage',{get(){throw new Error('storage unavailable');}});}});
 await new Promise(resolve=>dom.window.addEventListener('load',resolve,{once:true}));
 return {w:dom.window,d:dom.window.document,errors,close:()=>dom.window.close()};
}
function byText(root,txt){const b=[...root.querySelectorAll('button')].find(b=>b.textContent.trim()===txt);assert(b,'Missing button '+txt);return b;}
function visible(el){for(let n=el;n&&n.nodeType===1;n=n.parentElement){if(n.hidden||n.classList.contains('hidden')||n.style.display==='none')return false;if(n.tagName==='DETAILS'&&!n.open&&el!==n.querySelector('summary'))return false;}return true;}
function snapshot(el){return el.innerHTML;}
function fill22(ans,p){
   if(p.atoms){for(const a of p.atoms){byText(ans,a.type==='point'?'+ отдельное значение':'+ промежуток').click();const row=[...ans.querySelectorAll('.ab-row')].at(-1);if(a.type==='point')row.querySelector('.v-dec').value=a.v.toString();else{row.querySelectorAll('.v-dec')[0].value=a.lo.toString();row.querySelectorAll('.v-dec')[1].value=a.hi.toString();row.querySelectorAll('select')[0].value=a.loCl?'[':'(';row.querySelectorAll('select')[1].value=a.hiCl?']':')';}}}
   else p.vals.forEach((value,i)=>{if(i)byText(ans,'+ значение').click();ans.querySelectorAll('.v-dec')[i].value=value.toString();});
}
for(const n of [20,21,22])test('task '+n+': starts with a problem; help and navigation remain optional',async()=>{
 const t=await boot(n);try{
  assert.deepEqual(t.errors,[]);const settings=t.d.getElementById('courseSettings');assert(settings&&!settings.open);
  const hints=[...t.d.querySelectorAll('button')].filter(b=>b.textContent==='Хочешь подсказку?'&&visible(b));assert.equal(hints.length,1);
  const b=hints[0],panel=t.d.getElementById(b.getAttribute('aria-controls'));assert(panel.hidden);assert.equal(b.getAttribute('aria-expanded'),'false');
  assert.match(t.d.querySelector('.minimal-proof-note').textContent,/развёрнутое решение/i);
  const firstInput=[...t.d.querySelectorAll('input')].find(visible);if(firstInput)firstInput.value='123';
  const main=n===20?t.d.querySelector('#body .prompt'):n===21?t.d.querySelector('#content .problem'):t.d.querySelector('.panel:not(.hidden) .mode-host[data-mode="marathon"] .statement');
  const before=snapshot(main);b.click();assert(!panel.hidden);assert.equal(b.getAttribute('aria-expanded'),'true');assert.equal(snapshot(main),before);if(firstInput)assert.equal(firstInput.value,'123');
  b.click();assert(panel.hidden);b.click();assert(!panel.hidden);assert.equal(snapshot(main),before);assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task20: every one of 13 types opens the current problem stepper and keeps it on hide/reopen',async()=>{
 const t=await boot(20);try{
  const api=t.w.__T20;assert.equal(api.ORDER.length,13);
  for(const key of api.ORDER){
   const seed=100+api.ORDER.indexOf(key);t.w.Math.random=seeded(seed);const engine=api.MODULES[key].engine(),data=engine.gen(),expected=engine.render(data).stepper(data).problemHTML;t.w.Math.random=seeded(seed);api.STATE.module=key;api.STATE.mode='drill';api.render();
   const main=t.d.querySelector('#body .prompt'),before=snapshot(main),btn=byText(t.d,'Хочешь подсказку?');
   btn.click();const panel=t.d.getElementById('task20Help');assert(panel.querySelector('.sstep'),key+' has first step');
   const text=panel.querySelector('.mathline').innerHTML;const normalized=t.d.createElement('div');normalized.innerHTML=expected;assert.equal(text,normalized.innerHTML,key+' help matches the same exercise');assert.equal(snapshot(main),before);
   const first=panel.querySelector('.sstep');btn.click();btn.click();assert.equal(panel.querySelector('.sstep'),first,key+' preserves state');
   byText(t.d,'Другая задача →').click();assert(t.d.getElementById('task20Help').hidden);assert.equal(t.d.querySelectorAll('#task20Help .sstep').length,0);
  }
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task20: main answer survives help and correct checking advances only once',async()=>{
 const t=await boot(20);try{
  const api=t.w.__T20,seed=44;t.w.Math.random=seeded(seed);const p=api.MODULES.A.engine().gen();t.w.Math.random=seeded(seed);api.STATE.module='A';api.STATE.mode='drill';api.render();
  const input=t.d.querySelector('#body .qbox > div:not(.minimal-hint) .numin');assert(input);input.value=String(p.ans);
  byText(t.d,'Хочешь подсказку?').click();assert.equal(input.value,String(p.ans));
  const check=[...t.d.querySelectorAll('#body .qbox > .btns button')][0];check.click();assert(check.disabled);assert.equal(t.d.querySelector('.stat.solved b').textContent,'1');check.click();assert.equal(t.d.querySelector('.stat.solved b').textContent,'1');
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task21: all 11 types keep exact current data in optional help and leave saved counts intact',async()=>{
 const t=await boot(21,{saved:{t1:4,unrelated:3}});try{
  const before=t.w.localStorage.getItem('oge21_prog');assert.equal(t.w.__T.MODULES.length,11);
  for(let i=0;i<11;i++){
   t.d.querySelector('.chip[data-idx="'+i+'"]').click();const main=t.d.querySelector('#content .problem'),beforeHTML=snapshot(main),hint=byText(t.d,'Хочешь подсказку?');
   const input=t.d.querySelector('#content .card > div:not(.minimal-hint) .af input');input.value='123';hint.click();
   assert.equal(snapshot(main),beforeHTML);assert.equal(input.value,'123');assert(t.d.querySelector('#task21Help .stepcard'),String(i));assert(t.d.querySelector('#task21Help svg'),i+' visualization');
   const step=t.d.querySelector('#task21Help .stepcard');hint.click();hint.click();assert.equal(t.d.querySelector('#task21Help .stepcard'),step);assert.equal(t.w.localStorage.getItem('oge21_prog'),before);
   byText(t.d,'Другая задача →').click();assert(t.d.getElementById('task21Help').hidden);
  }
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task21: the Learn road model follows the worked example, including the next one',async()=>{
 const t=await boot(21);
 try{
  t.d.querySelector('[data-mode="learn"]').click();
  const content=t.d.querySelector('#content');
  function checkExample(){
   const statement=content.querySelector('[data-slot="stmt"]');
   const [stop,distance,speedA,speedB]=[...statement.querySelectorAll('b')].map(el=>parseInt(el.textContent,10));
   const model=content.querySelector('.vizcard');
   assert(model.querySelector('.vizsub').textContent.includes('стоит '+stop+' мин;'),'the stop in the model matches the statement');
   assert([...model.querySelectorAll('svg text')].some(label=>label.textContent===distance+' км'),'the model uses the same road length');
   const slider=model.querySelector('input[type=range]');
   const hours=Number(slider.max);
   assert.equal(60*distance+speedA*stop,60*(speedA+speedB)*hours,'meeting time includes the first rider’s stop');
   slider.value=slider.max;
   slider.dispatchEvent(new t.w.Event('input'));
   const fromB=hours*speedB;
   assert.equal(model.querySelector('.vcap').textContent,'Встретились: '+fromB+' км от B ('+(distance-fromB)+' км от A).');
   return statement.textContent;
  }
  const first=checkExample();
  const demo=content.querySelector('[data-slot="stmt"]').parentElement;
  byText(demo,'Показать').click();
  const next=byText(demo,'Ещё пример этой темы →');
  assert(visible(next));
  next.click();
  assert.notEqual(checkExample(),first);
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task21: either meeting method works, including a first-rider stop and both answer cities',async()=>{
 const t=await boot(21);
 try{
  const m=t.w.__T.MODULES[0],generate=m.gen.bind(m);
  // Run transitions synchronously, as the native shared-room view does.
  t.w.OgeCourseSharedMode=true;
  const help=t.d.getElementById('content');
  const active=()=>help.querySelector('.stepcard.active');
  const option=text=>[...active().querySelectorAll('.opt')].find(o=>o.textContent.startsWith(text));
  function number(value){
   const card=active();card.querySelector('input').value=String(value);byText(card,'Проверить').click();
   assert(card.querySelector('.af.ok'));
  }
  for(const askSecond of [false,true]){
   // 156 km, first rider 20 km/h with a 48 min stop, second 23 km/h.
   const values=[12.5/13,11.5/24,0.35,0.625,askSecond?0.25:0.75];
   t.w.Math.random=()=>values.shift()??0.5;
   const p=generate();
   assert.equal(p.D,156);assert.equal(p.tau,48);assert.equal(p.viz.T,4);
   m.gen=()=>p;
   t.d.querySelector('.chip[data-idx="0"]').click();
   byText(t.d,'Хочешь подсказку?').click();
   option('Через время').click();
   assert.match(active().textContent,/в движении/);
   option('t +').click();assert.match(active().querySelector('.whyline').textContent,/Остановка/);
   option('t −').click();
   assert.equal(active().querySelector('table tr:nth-child(1) td')?.textContent,'20');
   option('20t').click();assert.match(active().querySelector('.whyline').textContent,/Первый/);
   option('20·(t −').click();
   number(4);
   assert.match(active().textContent,askSecond?/второго/:/первого/);
   const card=active();card.querySelector('input').value='4';byText(card,'Проверить').click();
   assert(card.querySelector('.af.bad'));assert.match(card.textContent,/скорость/);
   number(askSecond?92:64);
   assert(!active());assert(help.querySelector('.stepdone-msg'));
   assert.equal(t.w.__T.progTotal(),0);
   t.d.querySelector('[data-mode="steps"]').click();
   option('Через расстояние').click();
   assert.match(active().textContent,/перевести 48 мин/);
   const fraction=[...active().querySelectorAll('.opt')].find(o=>
    o.querySelector('.frn').textContent==='48' && o.querySelector('.frd').textContent==='60');
   fraction.click();
   assert(active().querySelector('table .tslot'));
  }
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task21: 11 synthetic learners solve every type, and answers revealed never earn independent credit',async()=>{
 const t=await boot(21);try{
  for(let i=0;i<11;i++){
   const module=t.w.__T.MODULES[i],seed=108+i;t.w.Math.random=seeded(seed);const p=module.gen();t.w.Math.random=seeded(seed);t.d.querySelector('.chip[data-idx="'+i+'"]').click();
   const fields=[...t.d.querySelectorAll('#content .card > div:not(.minimal-hint) .af')],parts=module.finalParts(p);assert.equal(fields.length,parts.length);
   for(let j=0;j<fields.length;j++){const part=parts[j],answer=part.ans instanceof t.w.__T.Rn?part.ans:t.w.__T.Rn.from(part.ans);fields[j].querySelector('input').value=String(answer.toNumber());byText(fields[j],'Проверить').click();assert(fields[j].classList.contains('ok'),module.key+' part '+j);}
   assert.equal(t.w.__T.PROG[module.key],1);fields.forEach(f=>byText(f,'Проверить').click());assert.equal(t.w.__T.PROG[module.key],1);
   byText(t.d,'Другая задача →').click();byText(t.d,'Хочешь подсказку?').click();const details=t.d.querySelector('#task21Help details');details.open=true;
   [...details.querySelectorAll('button')].filter(b=>b.textContent==='Показать').forEach(b=>b.click());assert.equal(t.w.__T.PROG[module.key],1);
  }
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task21: storage remains optional and print/theory/step modes still work',async()=>{
 const t=await boot(21,{blocked:true});try{
  for(const mode of ['learn','steps','drill']){t.d.querySelector('.mode[data-mode="'+mode+'"]').click();assert(t.d.getElementById('content').textContent.length>50);}
  t.d.getElementById('printBtn').click();assert(t.d.getElementById('printModal').classList.contains('open'));assert.equal(t.d.querySelectorAll('#pSheet .plist > li').length,10);t.d.getElementById('pClose').click();assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task22: three labs respond to sliders and optional steps retain the same generated problem',async()=>{
 const t=await boot(22);try{
  for(const nav of t.d.querySelectorAll('.mod-btn')){
   nav.click();const panel=t.d.querySelector('.panel:not(.hidden)'),host=panel.querySelector('.mode-host[data-mode="marathon"]'),problem=host.__problem;
   const hint=byText(host,'Хочешь подсказку?');hint.click();const help=t.d.getElementById(hint.getAttribute('aria-controls')),slider=help.querySelector('input[type=range]'),svg=help.querySelector('svg'),before=svg.innerHTML;
   slider.value=slider.max;slider.dispatchEvent(new t.w.Event('input'));assert.notEqual(svg.innerHTML,before);assert.equal(host.__problem,problem);
   byText(help,'Разобрать по шагам').click();const step=help.querySelector('.step-card');assert(step);assert.equal(step.parentElement.parentElement.__problem,problem);hint.click();hint.click();assert.equal(help.querySelector('.step-card'),step);
   byText(help,'Показать шаг').click();const retry=help.querySelector('.btn-retry');assert(!retry.classList.contains('hidden'));retry.click();assert(help.hidden);assert.notEqual(host.__problem,problem);assert.equal(help.querySelectorAll('.step-card').length,0);
  }
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task22: answer builder still grades the full generated set and keeps shown answers distinct',async()=>{
 const t=await boot(22);try{
  for(const nav of t.d.querySelectorAll('.mod-btn')){
   nav.click();const panel=t.d.querySelector('.panel:not(.hidden)'),host=panel.querySelector('.mode-host[data-mode="marathon"]'),p=host.__problem,ans=host.querySelector('.ans-host');
   fill22(ans,p);
   byText(host,'Проверить').click();assert.match(host.querySelector(':scope > .fb').textContent,/Верно/);assert.equal(host.querySelector('.score b').textContent,'1');byText(host,'Проверить').click();assert.equal(host.querySelector('.score b').textContent,'1','Repeated checking is idempotent');
   byText(host,'Другая задача →').click();byText(host,'Хочешь подсказку?').click();const help=host.querySelector('.minimal-help');help.querySelector('details').open=true;byText(help,'Показать ответ').click();assert.match(host.querySelector(':scope > .fb').textContent,/Ответ/);assert.equal(host.querySelector('.score b').textContent,'1');
  }
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

// Fingerprints below protect the original exact-arithmetic engines and problem banks.
// The redesign may change composition and presentation, never their generated mathematics.
const protectedRegions=[
 [20,'<script id="core-math">','</script>','ec76558e23da655f3af017d0b03e60765cd606345e4e424cc675c0aa57f4fa05'],
 // The captured 21 region also contains runAnim. Its only approved change is
 // the room-only synchronous final frame; the normalization assertion below
 // independently preserves every byte of the original generators and math.
 [21,'const MODULES=[];','/*__MODULES_INSERT__*/','71e19ecc87418e361f1d05d445b63a292952250aae9717f790135d855a04ffea'],
 [22,'function bgcd(a,b)','function numStr(x)','c4f37002378f6104bec3d9ffeec0f71cdbdd585f3a2fdc51b1705ed0b7faeaac'],
 [22,'// ---------- set equality (for grading) ----------','function piecewiseHtml(pieces)','ba67ae39d38f1c05d37bc2071e74da76e5793ea0163e72bcd18e6608324f7651']
];
test('exact math engines and complete generator bank are byte-identical to the published base',()=>{
 for(const [n,start,end,expected] of protectedRegions){const source=html(n),a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert(a>=0&&b>a);const actual=crypto.createHash('sha256').update(source.slice(a,b)).digest('hex');assert.equal(actual,expected,'task '+n+' '+start);if(n===21){const original=source.slice(a,b).replace('if(window.OgeCourseSharedMode||reduceMotion())','if(reduceMotion())');assert.equal(crypto.createHash('sha256').update(original).digest('hex'),'5043b1bad2e441999f829b3cb2d57e39e830a966a7a7228a1cef2da5d82d8143','21: original bank and exact math stay unchanged');}}
});


test('task20: revealing a step cannot be laundered into an independent main answer',async()=>{
 const t=await boot(20);try{
  const api=t.w.__T20,seed=50;t.w.Math.random=seeded(seed);const p=api.MODULES.A.engine().gen();t.w.Math.random=seeded(seed);api.STATE.module='A';api.STATE.mode='drill';api.render();
  byText(t.d,'Хочешь подсказку?').click();const help=t.d.getElementById('task20Help');let turns=0;
  while(help.querySelector('.sstep.active')){const active=help.querySelector('.sstep.active'),show=[...active.querySelectorAll('button')].find(b=>b.textContent==='Показать шаг'||b.textContent.startsWith('Понятно'));assert(show);show.click();assert(++turns<20);}
  assert(help.querySelector('.stepfinal'));t.d.querySelector('#body .qbox > div:not(.minimal-hint) .numin').value=String(p.ans);t.d.querySelector('#body .qbox > .btns button').click();
  assert.equal(t.d.querySelector('.stat.solved b').textContent,'0');assert.match(t.d.querySelector('#body .qbox > .fb').textContent,/зачёт не начисляется/);assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});

test('task22: revealed helper steps stay marked through hide/reopen and final answer checking',async()=>{
 const t=await boot(22);try{
  for(const nav of t.d.querySelectorAll('.mod-btn')){
   nav.click();const host=t.d.querySelector('.panel:not(.hidden) .mode-host[data-mode="marathon"]'),p=host.__problem;
   const hint=byText(host,'Хочешь подсказку?');hint.click();const help=host.querySelector('.minimal-help');byText(help,'Разобрать по шагам').click();let turns=0;
   while(help.querySelector('.step-card.active')){byText(help.querySelector('.step-card.active'),'Показать шаг').click();await new Promise(r=>setTimeout(r,140));assert(++turns<20);}
   assert(help.querySelector('.all-done'));hint.click();hint.click();fill22(host.querySelector('.ans-host'),p);host.querySelector(':scope > .btn-row > .btn-check').click();
   assert.equal(host.querySelector('.score b').textContent,'0');assert.match(host.querySelector(':scope > .fb').textContent,/ответ был показан/);
  }
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});


test('task22: full answer reveal is explicitly labelled when the learner later checks the correct main answer',async()=>{
 const t=await boot(22);try{
  for(const nav of t.d.querySelectorAll('.mod-btn')){
   nav.click();const host=t.d.querySelector('.panel:not(.hidden) .mode-host[data-mode="marathon"]'),problem=host.__problem;
   byText(host,'Хочешь подсказку?').click();const help=host.querySelector('.minimal-help');help.querySelector('details').open=true;
   byText(help,'Показать ответ').click();assert.match(host.querySelector(':scope > .fb').textContent,/Ответ:/);
   assert.equal(help.querySelectorAll('.step-card').length,0,'This path uses the full answer, not helper steps');
   fill22(host.querySelector('.ans-host'),problem);host.querySelector(':scope > .btn-row > .btn-check').click();
   assert.equal(host.querySelector(':scope > .fb').textContent,'Верно (ответ был показан).',nav.dataset.mod+' explicitly discloses prior answer reveal');
   assert.equal(host.querySelector('.score b').textContent,'0',nav.dataset.mod+' receives no independent credit');
  }
  assert.deepEqual(t.errors,[]);
 }finally{t.close();}
});
