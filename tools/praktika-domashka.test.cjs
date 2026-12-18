'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'../praktika/domashka',f),'utf8');
function boot(hash='',sessionStorage){
  const fields=new Map();
  const field=id=>{
    if(!fields.has(id))fields.set(id,{value:'',add(){},focus(){},select(){}});
    return fields.get(id);
  };
  const page={sessionStorage,document:{getElementById:field},Option:function(){},location:{protocol:'https:',href:'https://mathexam.space/praktika/domashka/'+hash,hash},window:{confirm:()=>true,addEventListener(name,fn){this[name]=fn}}};
  vm.runInNewContext(read('sets.js')+'\n'+read('home.js')+'\nthis.sets=HW_SETS;',page);
  return {field,page};
}
test('all individual packs, links, hint and print versions',()=>{
  const {page}=boot();
  assert.equal(Object.keys(page.sets).length,27);
  for(const [key,set] of Object.entries(page.sets)){
    assert.equal(set.tasks.length,12);
    const {field:f}=boot('#'+key);
    assert.equal((f('paper').innerHTML.match(/<article>/g)||[]).length,12);
    set.tasks.forEach((task,i)=>{
      assert.equal(f('task').innerHTML,page.render(task));
      assert.ok(!/undefined|NaN|<script/i.test(f('task').innerHTML));
      assert.equal(f('help').hidden,true);
      f('hint').onclick();
      assert.ok(task.h && f('help').innerHTML===task.h);
      assert.equal(f('key').hidden,true);
      if(task.kind!=='manual'){
        assert.equal(page.grade(task,'999998877665'),false);
        f('entry').value=task.a;
        f('form').onsubmit({preventDefault(){}});
        assert.equal(f('feedback').className,'ok',key+' '+i);
      }
      f('next').onclick();
    });
    assert.equal(f('results').hidden,false);
  }
});
test('selected worksheet, exact numeric answers and assignment fragments',()=>{
  const {field:f,page:p}=boot('#base-18:12');
  assert.equal((f('paper').innerHTML.match(/<article>/g)||[]).length,1);
  assert.equal(p.grade(p.sets['base-18'].tasks[11],'3142'),true);
  assert.equal(p.grade(p.sets['base-18'].tasks[11],'2431'),false);
  assert(p.eq('1 1/2','1,5')&&!p.eq('1 1/2','11/2'));
  assert(!p.eq('1 2','12')&&!p.eq('1/0','1/0'));
  assert(p.grade({a:'(−2;3/2]',kind:'interval'},'(-2;1,5]'));
  assert(!p.grade({a:'(−2;3/2]',kind:'interval'},'[-2;1,5]'));
  assert(p.grade({a:'−1;3/2',kind:'set'},'1.5;-1'));
  for(const invalid of ['#base-18:','#__proto__','#base-18:0','#base-18:1,1','#lcm:1:5'])assert.equal(p.readHash(invalid),null);
});
test('custom constructor valid assignments, corrupt links and fractional/decimal schemes',()=>{
 const source=read('constructor.html');
 const parts=[...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
 const p={};
 vm.runInNewContext(parts[1][1]+'\n'+parts[2][1].split('window.addEventListener(\'hashchange\'')[0]+'\nthis.examples=preset',p);
 for(const input of Object.values(p.examples)){
   const tasks=p.parseList(input);
   const cfg={v:1,tasks,hw:p.makeHomework(tasks)};
   assert.equal(JSON.stringify(p.decode(p.encode(cfg))),JSON.stringify(cfg));
   for(const t of tasks.concat(cfg.hw))assert.ok(p.stages(t).length);
 }
 assert.throws(()=>p.decode('#v1.'+encodeURIComponent('{"v":1,"tasks":[["lcm",1,"<script>"]],"hw":[]}')));
 assert.throws(()=>p.parseList('1/0 + 1/2'));
});
function storage(){
  const map=new Map();
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
test('drafts, feedback and results resume by ordered assignment and reset separately',()=>{
  const db=storage(),hash='#base-18:12,1',load=()=>boot(hash,db).field;
  let f=load();
  f('entry').value='3142';f('form').onsubmit({preventDefault(){}});
  f('next').onclick();f('hint').onclick();
  f('entry').value='341';f('entry').oninput();
  for(const other of ['#base-18:1,12','#base-18:1','#lcm:12,1']){
    assert.equal(boot(other,db).field('entry').value,'');
  }
  f=load();
  assert.equal(f('entry').value,'341');assert.equal(f('help').hidden,false);
  f('back').onclick();
  assert.equal(f('entry').value,'3142');assert.equal(f('feedback').className,'ok');
  f('next').onclick();f('next').onclick();
  const retry=boot(hash,db);
  assert.equal(retry.field('results').hidden,false);
  assert.match(retry.field('stat').textContent,/1 из 2/);
  const other=boot('#base-18:1',db).field;
  other('entry').value='3412';other('entry').oninput();
  retry.field('retry').onclick();retry.page.window.hashchange();
  assert.equal(retry.field('entry').value,'');
  assert.equal(load()('results').hidden,false);
  f=load();f('reset').onclick();
  assert.equal(load()('entry').value,'');
  assert.equal(load()('results').hidden,true);
});
test('retry all starts from scratch, denied storage and corrupt drafts do not block work',()=>{
  const db=storage(),hash='#lcm:1';
  for(const store of [db,{getItem(){throw Error()},setItem(){throw Error()}},{getItem:()=>'bad'}]){
    let f=boot(hash,store).field;
    if(store!==db)assert.match(f('storage').textContent,/недоступно/);
    f('entry').value='20';f('form').onsubmit({preventDefault(){}});
    f('next').onclick();assert.match(f('stat').textContent,/1 из 1/);
    f('retry').onclick();assert.equal(f('entry').value,'');
    assert.equal(boot(hash,store).field('entry').value,'');
  }
});
