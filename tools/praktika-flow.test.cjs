'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../praktika/',f),'utf8');
const tick=()=>new Promise(r=>setImmediate(r));
const host='https://mathexam.space/praktika/';
function start(){
 const store=new Map(),els={},copies=[],listeners={},cache=new Map();
 const el=id=>els[id]??={dataset:{},open:false,innerHTML:'',value:'',addEventListener(type,fn){this[type]=fn},focus(){},scrollIntoView(){},querySelector(){return el('dummy')},querySelectorAll(){return box.checks||[]}};
 const location=new URL(host);
 const history={pushState(_a,_b,s){location.href=new URL(s,location.href).href},replaceState(_a,_b,s){this.pushState(_a,_b,s)}};
 const box=vm.createContext({URL,URLSearchParams,location,history,
   localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
   navigator:{clipboard:{writeText:t=>copies.push(t)}},scrollTo(){},setTimeout(){},clearTimeout(){},
   document:{querySelector:s=>el(s.slice(1)),getElementById:el,body:{classList:{toggle(){}}}},
   fetch:async u=>{assert.match(u,/^\/praktika\/data\/p\d+-[a-f0-9]+\.json$/);if(!cache.has(u))cache.set(u,JSON.parse(read(u.slice(10))));return{ok:true,json:async()=>cache.get(u)}},
   addEventListener(k,fn){listeners[k]=fn},console});
 box.window=box;box.parent=box;
 for(const file of ['board.js','catalog.js','app.js'])vm.runInContext(read(file),box);
 const go=async u=>{history.pushState(null,'',u);listeners.popstate();await tick()};
 const click=async act=>{el('main').click({target:{closest:s=>s==='[data-act]'?{dataset:{act}}:null}});await tick()};
 return {box,el,copies,go,click,html:()=>el('main').innerHTML,get:()=>box.PraktikaBoard.getState(),cache};
}
test('160 skills, 1600 tasks, 269 lessons and 1076 parts open with their own hints and keys',async()=>{
 const {go,get,html,box,click,cache}=start();await tick();assert.match(html(),/Практикум/);
 let skills=0,cards=0,lessons=0,parts=0;
 for(const [i,r] of box.practiceCatalog.entries()){
  await go('?route='+(i+1));assert.ok(html().includes(r.title));
  for(const s of r.skills){
   await go('?skill='+s.id);assert.match(html(),/Собрать домашнюю работу/);skills++;
   for(const k of s.keys){
    await go('?task='+k);assert.equal(get().key,k);assert.equal(get().solution,false);
    const item=cache.get('/praktika/data/'+s.file)[k];
    if(item.parts)lessons++;else cards++;
    for(const [n,x] of (item.parts||[item]).entries()){
     if(item.parts){parts++;await click('part-'+n)}
     assert.ok(html().includes(x.problem)&&x.problem.trim(),k);
     assert.ok(!html().includes('id="answer"'));
     await click('hint');assert.ok(html().includes(x.hint)&&x.hint.trim());
     assert.ok(!html().includes('id="answer"'));
     if(!item.parts){await click('step');assert.ok(html().includes(x.steps[0]))}
     await click('solution');assert.ok(html().includes(x.answer)&&html().includes(x.check));
     assert.ok(!html().includes('undefined')&&!html().includes('on_ready'),k);
    }
   }
  }
 }
 assert.deepEqual([skills,cards,lessons,parts,cache.size],[160,1600,269,1076,32]);
});
test('draft, retry, lesson, transfer, return and share preserve only public task identifiers',async()=>{
 const {box,el,get,click,html,go,copies}=start();await tick();
 const s=box.practiceCatalog[0].skills[0], [a,b]=s.keys,l=s.keys[10];
 await go('?task='+a);el('draft').oninput({target:{value:'только мой ответ'}});
 await click('solution');await click('retry');await go('?task='+l+'&from='+a);
 await click('part-3');assert.ok(html().includes('?task='+b+'&amp;from='+a));
 await go('?task='+b+'&from='+a);assert.ok(html().includes('Вернуться к исходной задаче'));
 await go('?task='+a);assert.equal(el('draft').value,'только мой ответ');assert.equal(get().solution,false);
 await go('?skill='+s.id);box.checks=[{value:a},{value:b}];await click('assign');
 assert.equal(copies[0],host+'?task='+a+'&set='+a+','+b);
 assert.equal(get().key,a);assert.match(html(),/Моя работа/);
 await go('?task='+b+'&set='+a+','+b+'&name=private');await click('copy');assert.ok(!copies[1].includes('private'));
 await go('?task=%3Cimg%20onerror%3Dalert%281%29%3E');assert.equal(get().key,'');assert.ok(!html().includes('onerror'));
 await go('?');assert.ok(html().includes('Повторить · 1'));
});

test('Every skill links to an existing topic, with optional model and homework destinations', async () => {
 const {box,go,html}=start();await tick();
 const paths=new Set(Array.from(read('../sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g),m=>new URL(m[1]).pathname));
 const models=new Set(Array.from(read('laboratoriya/index.html').matchAll(/href="#([\w-]+)"/g),m=>m[1]));
 const sets=vm.runInNewContext(read('domashka/sets.js')+';Object.keys(HW_SETS)');
 for(const route of box.practiceCatalog) {
   for(const entry of [route,...route.skills]) {
     assert.ok(paths.has(entry.site),entry.site);
     if(entry.lab)assert.ok(models.has(entry.lab),entry.lab);
     if(entry.hw)assert.ok(sets.includes(entry.hw),entry.hw);
     if(!entry.keys)continue;
     await go('?skill='+entry.id);
     assert.ok(html().includes('href="'+entry.site+'"'),entry.id);
     await go('?task='+entry.keys[0]);
     assert.ok(html().includes('href="'+entry.site+'"'),entry.id);
     if(entry.lab)assert.ok(html().includes('/praktika/laboratoriya/#'+entry.lab+'"'),entry.id);
     if(entry.hw)assert.ok(html().includes('/praktika/domashka/#'+entry.hw+'"'),entry.id);
   }
 }
});
