'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../praktika/',f),'utf8');
const tick=()=>new Promise(r=>setImmediate(r));
const host='https://mathexam.space/praktika/';
function start(store=new Map(),embedded=false,denied=false){
 const els={},copies=[],listeners={},cache=new Map();
 const el=id=>els[id]??={dataset:{},open:false,innerHTML:'',value:'',addEventListener(type,fn){this[type]=fn},focus(){},scrollIntoView(){},querySelector(){return el('dummy')},querySelectorAll(){return box.checks||[]}};
 const location=new URL(embedded?'https://mathexam.space/trainers/praktika.html':host);
 const history={pushState(_a,_b,s){location.href=new URL(s,location.href).href},replaceState(_a,_b,s){this.pushState(_a,_b,s)}};
 const box=vm.createContext({URL,URLSearchParams,location,history,
   localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>{if(denied)throw Error('disabled');store.set(k,v)}},
   navigator:{clipboard:{writeText:t=>copies.push(t)}},scrollTo(){},setTimeout(){},clearTimeout(){},
   document:{querySelector:s=>el(s.slice(1)),getElementById:el,body:{classList:{toggle(){}}}},
   fetch:async u=>{assert.match(u,/^\/praktika\/data\/p\d+-[a-f0-9]+\.json$/);if(!cache.has(u))cache.set(u,JSON.parse(read(u.slice(10))));return{ok:true,json:async()=>cache.get(u)}},
   addEventListener(k,fn){listeners[k]=fn},console});
 box.window=box;box.parent=embedded?{postMessage(){}}:box;
 for(const file of ['board.js','catalog.js','app.js'])vm.runInContext(read(file),box);
 const go=async u=>{history.pushState(null,'',u);listeners.popstate();await tick()};
 const click=async act=>{el('main').click({target:{closest:s=>s==='[data-act]'?{dataset:{act}}:null}});await tick()};
 const submit=value=>{el('quickvalue').value=String(value);el('quickform').onsubmit({preventDefault(){}})};
 const data=k=>JSON.parse(store.get('mathexam.praktika.v1.'+k)||'null');
 return {box,el,copies,go,click,submit,store,data,listeners,html:()=>el('main').innerHTML,get:()=>box.PraktikaBoard.getState(),cache};
}
const transfer=html=>html.match(/<a href="([^"]+)" class="btn primary transfer"/)?.[1]?.replaceAll('&amp;','&');
const ready=(html,action)=>html.includes('data-act="'+action+'"');
const allSkills=box=>box.practiceCatalog.flatMap(r=>r.skills);

test('160 specific textbook returns and 320 single-step checks, including zero and negatives',async()=>{
 const {box,el,go,click,submit,html,store,data,get}=start();
 await tick();const skills=allSkills(box);
 assert.equal(skills.length,160);
 assert.equal(Object.keys(box.practiceBooks).length,160);
 assert.equal(Object.keys(box.practiceSteps).length,160);
 const exercises=new Set(),urls=new Set(),responses=new Set();
 let sketches=0;
 const clean=p=>p.replace(/\/index\.html$/,'/');
 const paths=new Set(Array.from(read('../sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g),m=>clean(new URL(m[1]).pathname)));
 for(const s of skills){
   const [author,title,url,question]=box.practiceBooks[s.id];
   assert.ok(author.length&&title.length&&question.trim().endsWith('?'),s.id);
   assert.match(url,/^\/(?:school|geometry-merzlyak|geometry-pogorelov|trainers|stereo-course)\//);
   assert.equal(new URL(url,host).origin,new URL(host).origin);
   urls.add(url);
   const pathname=new URL(url,host).pathname;
   if(pathname==='/school/index.html'){
     assert.ok(fs.existsSync(path.resolve(__dirname,'../school/index.html')));
     assert.match(url,/^\/school\/index\.html\?course=vilenkin[56]#lesson\/v[56]/);
   }else assert.ok(paths.has(clean(pathname)),url);
   const pair=box.practiceSteps[s.id];assert.equal(pair.length,2);
   assert.notEqual(pair[0][1],pair[1][1]);
   await go('?task='+s.keys[0]);
   assert.ok(!ready(html(),'ok'));await click('short');
   assert.ok(html().includes(author)&&html().includes('rel="noopener noreferrer"'));
   assert.ok(html().includes(url.replaceAll('&','&amp;'))&&html().includes(question.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')));
   assert.ok(!ready(html(),'compare'));assert.equal(get().solution,false);
   const escaped=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
   for(const [i,[task,n,hint,why]] of pair.entries()){
     if(i)await click('other');
     assert.ok(!exercises.has(task));exercises.add(task);
     assert.ok(Number.isInteger(n)&&Math.abs(n)<10000);
     assert.ok(html().includes(escaped(task))&&!html().includes(escaped(why)),s.id);
     for(const invalid of ['','-','1e2',n+' '+n,'<svg onload=alert(1)>']){
       submit(invalid);assert.match(html(),/Нужно целое/);assert.ok(!html().includes('<svg onload='));
     }
     const [mistake,feedback]=box.practiceMistakes[s.id][i];
     assert.ok(Number.isInteger(mistake)&&mistake!==n);
     assert.ok(!responses.has(feedback));responses.add(feedback);
     submit(mistake);assert.ok(html().includes(escaped(feedback)),s.id);
     assert.ok(html().includes(escaped(hint)));
     if(html().includes('class="scheme"')){
       sketches++;assert.match(html(),/role="img" aria-label="[^"]+"/);
       assert.ok(!/NaN|Infinity|undefined/.test(html()));
       if(['04','17','27','28','33','37','39'].includes(s.id.slice(-2)))assert.match(html(),/class="right"/);
     }
     submit(n+1);assert.ok(html().includes(escaped(hint)),s.id);
     assert.ok(!html().includes(escaped(why)));
     submit(String(n).replace('-','−'));
     assert.match(html(),/Верно!/);assert.ok(html().includes(escaped(why)));
     assert.ok(!ready(html(),'ok'));await click('ok');
     assert.equal(data('results')?.[s.keys[0]],undefined);
     assert.deepEqual(Object.keys(get()).sort(),['from','hint','key','solution','step']);
   }
   await click('other');await click('clue');await click('explain');
   assert.match(html(),/Разбор шага/);await click('closeStep');
   assert.ok(!ready(html(),'compare')&&!ready(html(),'ok'));
   store.clear();
 }
 assert.equal(exercises.size,320);assert.equal(responses.size,320);
 assert.equal(sketches,24);assert.equal(urls.size,142);
});


test('all 1600 hints and 269 mini-lesson exits select other numbers inside the skill on a fresh page',async()=>{
 let count=0,minis=0;
 const numbers=t=>new Set((t.replace(/<[^>]+>/g,' ').replace(/^[ \t]*\d{1,2}[.)][ \t]+/gm,'')
    .replace(/(\d)[ \u00a0\u202f](?=\d{3}(?!\d))/g,'$1').match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>Number(x.replace(',','.'))));
 for(let pos=0;pos<12;pos++){
   const {box,go,click,html,cache}=start();await tick();
   for(const s of allSkills(box)){
     const k=s.keys[pos];if(!k)continue;
     await go('?task='+k);
     const data=cache.get('/praktika/data/'+s.file),record=data[k];
     if(record.parts){minis++;await click('part-3')}
     else{count++;await click('hint')}
     const url=transfer(html());assert.ok(url,k);
     const p=new URL(url,host).searchParams,id=p.get('task');
     assert.ok(s.keys.slice(0,10).includes(id)&&id!==k);
     if(!record.parts)assert.equal(p.get('from'),k);
     const old=record.parts?.[3]||record,a=numbers(old.answer),b=numbers(old.problem);
     assert.ok([...numbers(data[id].problem)].some(n=>n!==0&&n!==1&&!a.has(n)&&!b.has(n)),k);
     assert.ok([...numbers(data[id].answer)].some(n=>n!==0&&n!==1&&!a.has(n)),k);
     assert.ok(!ready(html(),'ok'));
   }
 }
 assert.equal(count,1600);assert.equal(minis,269);
});

test('a prior declaration is needed, no self-credit after reveal, teacher advice, reload or mini-lesson',async()=>{
 const x=start();await tick();const s=allSkills(x.box)[0],[a,b,c,d,e,f,g,h,i,j,l]=s.keys;
 for(const [k,action] of [[a,'hint'],[b,'solution'],[c,'step'],[d,'short'],[e,'teacher'],[f,'lesson'],[g,'retry']]){
   await x.go('?task='+k);assert.ok(ready(x.html(),'compare'));
   if(action==='teacher'){x.el('teacher').open=true;x.el('teacher').ontoggle();x.el('teacher').open=false;x.el('teacher').ontoggle()}
   else if(action==='lesson'){await x.go('?task='+l+'&from='+k);await x.click('part-3');await x.click('solution');await x.click('ok');assert.ok(!ready(x.html(),'ok'));await x.go('?task='+k)}
   else if(action==='retry'){await x.click('compare');await x.click('retry')}
   else{await x.click(action);if(['hint','solution'].includes(action))await x.click(action)}
   assert.ok(!ready(x.html(),'compare'),action);
   const y=start(x.store);await tick();await y.go('?task='+k);
   await y.click('compare');await y.click('solution');await y.click('ok');
   assert.notEqual(y.data('results')?.[k],'ok');assert.ok(!ready(y.html(),'ok'));
 }
 await x.go('?task='+h);await x.click('ok');assert.notEqual(x.data('results')?.[h],'ok');
 await x.click('compare');assert.ok(ready(x.html(),'ok'));await x.click('ok');
 assert.equal(x.data('results')[h],'ok');await x.click('hint');assert.equal(x.data('results')[h],'ok');
 await x.go('?task='+i);await x.click('compare');await x.click('hint');await x.click('ok');
 assert.notEqual(x.data('results')[i],'ok');
 await x.go('?task='+j);await x.click('hint');
 assert.ok(!transfer(x.html()));assert.match(x.html(),/других данных/);
});

test('worksheet and original draft survive a detour, keyboard form returns to one step, no private text in URL',async()=>{
 const x=start();await tick();const s=allSkills(x.box)[1],[a,b]=s.keys, set=[a,b].join(',');
 await x.go('?task='+a+'&set='+set);
 x.el('draft').oninput({target:{value:'моя запись'}});await x.click('short');
 x.el('quickvalue').value='8';await x.click('sign');assert.equal(x.el('quickvalue').value,'-8');
 await x.click('closeStep');const dest=transfer(x.html());assert.ok(dest);
 await x.go(dest);assert.match(x.html(),/Вернуться к исходной/);
 const task=x.get().key;
 await x.go('?task='+s.keys[10]+'&from='+task+'&origin='+a+'&set='+set+'&name=private');
 await x.click('copy');assert.ok(!/private|моя/.test(decodeURI(x.copies[0])));
 const y=start(x.store);await tick();
 assert.ok(y.html().includes(x.copies[0].slice(host.length).replaceAll('&','&amp;')));
 await y.go(x.copies[0]);assert.ok(y.html().includes('?task='+task+'&amp;from='+a+'&amp;set='+set));
 await y.go(dest);assert.ok(y.html().includes('?task='+a+'&amp;set='+set));
 await y.go('?task='+a+'&set='+set);assert.equal(y.el('draft').value,'моя запись');
 assert.match(y.html(),/Моя работа/);assert.ok(!ready(y.html(),'compare'));
});

test('book filter and search, storage blocked, personal features absent from embedded flow',async()=>{
 const x=start();await tick();
 const books=Object.values(x.box.practiceBooks);
 for(const name of new Set(books.map(b=>b[0]))){
   x.el('book').value=name;x.el('book').onchange();
   assert.ok(x.el('grid').innerHTML.includes(name));assert.equal(Number(x.el('found').textContent.match(/\d+/)[0]),books.filter(b=>b[0]===name).length);
 }
 await x.click('reset');x.el('find').value='ВИЛЕНКИН';x.el('find').oninput();assert.match(x.el('grid').innerHTML,/Виленкин/);
 const a=allSkills(x.box)[0].keys[0];
 const y=start(new Map(),false,true);await tick();await y.go('?task='+a);await y.click('hint');
 await y.go('?task='+a);assert.ok(!ready(y.html(),'compare'));assert.match(y.el('storage').textContent,/недоступно/);
 const z=start(new Map(),true);await tick();await z.go('?task='+a);await z.click('hint');await z.click('solution');
 assert.ok(!ready(z.html(),'ok')&&!ready(z.html(),'compare')&&!ready(z.html(),'short'));assert.equal(z.store.size,0);
});

test('two tabs preserve separate results, a confirmed self-check cannot turn into a permanent retry',async()=>{
 const x=start(), y=start(x.store);await tick();
 const [a,b,c]=allSkills(x.box)[0].keys;
 await x.go('?task='+a);await y.go('?task='+b);
 await x.click('compare');await x.click('ok');await x.click('retry');
 await y.click('compare');await y.click('ok');
 assert.deepEqual(y.data('results'),{[a]:'ok',[b]:'ok'});
 await x.go('?task='+c);await x.click('solution');await x.click('retry');
 assert.equal(x.data('results')[c],'retry');
 await x.click('forgetRetry');assert.deepEqual(x.data('results'),{[a]:'ok',[b]:'ok'});
 await x.go('?task='+c);assert.ok(!ready(x.html(),'compare'));
 await y.go('?task='+a);await y.click('solution');await y.click('retry');
 assert.equal(y.data('results')[a],'ok');
});

test('same data cannot be presented as transfer even when several candidates are exhausted',async()=>{
 const x=start();await tick();
 const s=allSkills(x.box).find(s=>s.id==='applied-35');
 for(const i of [4,5,6,3]){await x.go('?task='+s.keys[i]);await x.click('solution')}
 assert.ok(!transfer(x.html()));assert.match(x.html(),/других данных/);
});

test('quota failure uses session storage and retains assistance on reload',async()=>{
 const temp=new Map(),sessionStorage={getItem:k=>temp.get(k),setItem:(k,v)=>temp.set(k,v),removeItem:k=>temp.delete(k)};
 const x=start(new Map(),false,true);x.box.sessionStorage=sessionStorage;await tick();
 const key=allSkills(x.box)[0].keys[0];
 await x.go('?task='+key);await x.click('hint');await x.click('solution');await x.click('retry');
 assert.match(x.el('notice').textContent,/временно/);
 const y=start(new Map(),false,true);y.box.sessionStorage=sessionStorage;await tick();
 await y.go('?task='+key);assert.ok(!ready(y.html(),'compare'));
});
