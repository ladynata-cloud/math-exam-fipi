const fs=require('fs'),assert=require('node:assert'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../trainers/sections-79-85.html'),'utf8');
assert.doesNotMatch(source,/\b(fetch|WebSocket|XMLHttpRequest|sendBeacon)\s*\(/);
assert(source.includes('<title>Сечения параллелепипеда · Атанасян № 79–85 | MathExam</title>'));
assert.doesNotMatch(source,/<input id="studentName"[^>]+value=/i);
assert.doesNotMatch(source,/тетрад|\.pdf|window\.print|печатать/i);
assert.match(source,/href="\/" target="_self" data-mathexam-home-link/);
const page=source.split('<script>')[1].split('</script>')[0];
let ls={},click,obj={},events={},shares=[],copied=[],txtFile;
const nav={share:async v=>{shares.push(v)},clipboard:{writeText:async t=>{copied.push(t)}}};
const list=()=>({s:new Set(),contains(k){return this.s.has(k)},add(k){this.s.add(k)},remove(k){this.s.delete(k)}});
const doc={getElementById(id){
 const el=obj[id]??={id,style:{},value:'',children:[],appendChild(v){this.children.push(v)},replaceChildren(){this.children=[]},focus(){},select(){this.selected=true},remove(){},click(){},classList:{s:new Set(),contains(x){return this.s.has(x)},toggle(x){if(this.s.has(x)){this.s.delete(x);return false}this.s.add(x);return true}},scrollIntoView(){},setPointerCapture(){},showModal(){this.open=true},close(){this.open=false;this.onclose?.()}};return el
},body:{style:{},appendChild(){},classList:list()},createElement(tag){return this.getElementById("create"+tag+Object.keys(obj).length)},addEventListener(e,fn){if(e=='click')click=fn}};
const sandbox={document:doc,navigator:nav,URL:{createObjectURL(blob){txtFile=blob;return 'blob:test'},revokeObjectURL(){}},Blob,setTimeout:fn=>fn(),window:{location:{search:'',href:''},scrollTo(){},addEventListener(k,f){events[k]=f}},innerWidth:405,localStorage:{getItem:k=>ls[k],setItem:(k,v)=>ls[k]=v},console,assert,fs,trigger:dataset=>click({target:{closest:()=>({dataset})}})};
const ctx=vm.createContext(sandbox);
const run=code=>vm.runInContext(code,ctx);
run(page);
run(String.raw`
assert.equal(tasks.length,28);
assert.equal(makeReport('','test','all').entries.length,0);
by('report').onclick();assert(by('reportBtns').hidden);by('close').onclick();
assert.equal(window.location.href,'');

let stepsN=0,picks=0,loops=0,reasons=0;

for(let i=0;i<tasks.length;i++){
 trigger({go:String(i)});const t=tasks[i];
 assert.equal(db.at,i);
 const diagrams=[model(t,0,{paper:true,board:true}),model(t,t.steps.length,{paper:true,board:true})];
 const group=[];
 for(let j=0;j<t.steps.length;j++){
  stepsN++;assert.equal(idx,j);assert(current===t);assert(!attempt.pass);
  const x=t.steps[j];const a=activePoints();
  trigger({do:'hint'});assert(attempt.help);
  let p=by('panel').innerHTML;
  if(x.loop){
   loops++;
   const cycle=names(x.loop);
   assert(cycle.length===4&&cycle.every(n=>a.includes(n)));
   assert(!by('stage').innerHTML.includes('opacity="0.16"'));
   for(let z=0;z<4;z++){
    const shifted=cycle.slice(z).concat(cycle.slice(0,z));
    assert(validWalk(shifted,cycle)&&validWalk(shifted.reverse(),cycle));
   }
   for(const n of [cycle[0],cycle[2],cycle[1],cycle[3]])trigger({point:n});
   trigger({do:'check'});assert(!attempt.pass&&sel.length===1&&message.includes('диагональ'));
   trigger({do:'undo'});assert(sel.length===0);
   for(const n of [cycle[1],cycle[0],cycle[3],cycle[2]])trigger({point:n});
   assert(by('stage').innerHTML.includes('#185ee4'));
   trigger({do:'check'});assert.equal(attempt.route,cycle[1]+cycle[0]+cycle[3]+cycle[2]);
  }else if(x.pick){
   picks++;assert(t.steps[j+1].reason);
   const pair=names(x.pick);assert(pair.every(n=>a.includes(n)),t.id+x.pick);
   const other=a.filter(n=>!pair.includes(n)).slice(0,2);
   for(const n of other)trigger({point:n});
   trigger({do:'check'});assert(!attempt.pass);assert(message.includes(step.h));trigger({do:'clear'});
   for(const n of pair.reverse()){
     by('stage').onpointerdown({button:0,clientX:1,clientY:2,pointerId:0,target:{closest:()=>({dataset:{pt:n}})}});by('stage').onpointerup({pointerId:0});
   }
   trigger({do:'check'})
  }else{if(x.reason)reasons++;
   assert.equal(new Set(x.a).size,3);
   for(const wrong of [1,2]){
    trigger({answer:String(wrong)});assert(!attempt.pass);
    assert(message.includes(step.h)&&message.includes(x.wrong[wrong-1]));
   }
   trigger({answer:'0'})}
  assert(attempt.pass,t.id+' '+j);assert(by('pp').innerHTML.includes(x.why));assert.equal(attempt.errors,x.a?2:1);
  assert(!/NaN|undefined|Infinity/.test(by('stage').innerHTML));
  for(let f=0;f<=5;f++){
   let svg=model(t,j+1,{f:String(f)});assert(!/NaN|undefined|Infinity/.test(svg))
  }
  group.push(model(t,j+1,{paper:true,board:true}));
  if(j<t.steps.length-1)trigger({do:'next'})
 }
 assert(fin(t));assert(by('pp').innerHTML.includes(t.answer));assert.equal(group.length,t.steps.length)
}
console.log('Verified',tasks.length,stepsN,picks,reasons,loops);
assert.equal(stepsN,226);assert.equal(picks,54);assert.equal(reasons,54);assert.equal(loops,25);
const report=makeReport('  Тест  ','время','all');assert.equal(report.entries.length,28);
assert(report.full.includes('Неверных попыток 373.'));assert(report.full.includes('подсказкой по запросу 226'));
assert(report.full.includes('Разбор · готово 12/12'));assert(report.full.includes('Практикум · готово 16/16'));
assert(report.long);assert.equal(makeReport('','время','practice').entries.length,16);
assert.equal(makeReport('','время','lesson').entries.length,12);
assert.equal(makeReport('','время','task').entries.length,1);
assert(!JSON.stringify(db).includes('Тест'));
by('guide').onclick();by('close').onclick();by('stats').onclick();by('close').onclick();
goto(0,0,true);trigger({do:'retry'});trigger({do:'again'});assert(!fin(tasks[0]));trigger({do:'hint'});trigger({do:'show'});assert(log.s[0].show);trigger({do:'next'});assert.equal(idx,1);
`);
assert.equal(shares.length,0);
assert.equal(copied.length,0);
const c2={...sandbox};vm.runInNewContext(page+'\nassert.equal(idx,1);assert.equal(log.s[0].show,true);assert.equal(tasks.filter(fin).length,27)',c2);console.log('Local state tests passed')

;(async()=>{
run("by('report').onclick()");
const el=doc.getElementById.bind(doc),btn=k=>el(k).onclick();
el('studentName').value='Ученик <b>тест</b>';el('studentName').oninput();
assert(!el('reportBtns').hidden);
const full=el('reportBody').value;
assert(full.includes('Ученик <b>тест</b>'));assert(full.includes('показ решения на шагах 1'));
assert(!Object.values(ls).join('').includes('Ученик'));
await btn('sendChat');assert.equal(shares[0].text,full);
nav.share=async()=>{throw {name:'AbortError'}};await btn('sendChat');assert.match(el('delivery').textContent,/отменена/);
delete nav.share;await btn('sendChat');assert(el('reportBody').selected);
await btn('copyReport');assert.equal(copied[0],full);
nav.clipboard={};await btn('copyReport');assert.match(el('delivery').textContent,/выделенный/);
btn('reportTxt');assert.equal(await txtFile.text(),full);
btn('mailBtn');assert(!sandbox.window.location.href);assert(el('reportBody').value.length<full.length);
btn('mailBtn');let href=sandbox.window.location.href;assert(href.length<=1850);
assert.equal(new URL(href).pathname,'nata4os@bk.ru');assert.notEqual(href.indexOf('mailto:'),-1);
assert.equal(new URL(href).searchParams.get('body').replace(/\r/g,''),el('reportBody').value);
el('scope').value='task';el('scope').onchange();
assert(el('toggleLetter').hidden);btn('mailBtn');
assert.equal(new URL(sandbox.window.location.href).searchParams.get('body').replace(/\r/g,''),el('reportBody').value);
assert(!el('reportBody').value.includes('П16'));
const next={...sandbox,window:{...sandbox.window,location:{search:'?mode=practice'}}};
vm.runInNewContext(page+'\nassert(mode()===1)',next);
const clean={...next,localStorage:{getItem(){return null},setItem(){}}};
vm.runInNewContext(page+'\nassert.equal(current.id,"П1");assert.equal(idx,0);assert.equal(step.pick,"BC")',clean);
console.log('SECTIONS_79_85_REPORT_OK');
})().catch(err=>{console.error(err);process.exitCode=1});
