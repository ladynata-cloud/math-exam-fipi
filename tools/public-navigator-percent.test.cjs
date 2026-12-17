'use strict';
// Run the exact inline lessons, with isolated form controls and persistent reloads.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,'../learning/grade6-percent-proportions',file),'utf8');

function mount(html,storage={}){
 const nodes={},get=id=>nodes[id]||null;
 function element(id){
   let markup='',children=[];
   const classes=new Set();
   const node={id,value:'',classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),toggle(){},contains:c=>classes.has(c)},focus(){},style:{},
     set innerHTML(v){
       markup=v;
       for(const child of children)delete nodes[child.id];
       children=[];
       for(const m of v.matchAll(/<(button|input|select|div) ([^>]+)>/g)){
         const attr=k=>m[2].match(new RegExp(k+'="([^"]*)"'))?.[1];
         const id=attr('id'),pick=attr('data-pick'),i=attr('data-i');
         if(!(id||i||pick))continue;
         const el=element(id||'pick'+pick);el.kind=m[1];el.dataset={i,pick};
         el.value=el.kind==='select'?v.match(/<option selected>([^<]+)</)?.[1]||'':attr('value')||'';
         if(id||pick)nodes[el.id]=el;
         children.push(el);
       }
     },
     get innerHTML(){return markup},
     querySelector(){return null},
     querySelectorAll(sel){return children.filter(c=>sel==='[data-pick]'?c.dataset.pick!==undefined:sel.split(',').includes(c.kind))}
   };
   return node;
 }
 for(const id of ['panel','count','nav','progress','question','reset','restart','storageNote'])nodes[id]=element(id);
 const localStorage={getItem(k){return storage[k]||null},setItem(k,v){storage[k]=v}};
 const src=html.split('<script>')[1].split('</script>')[0];
 const state=new Function('document','window','localStorage',src+';return {bank,terms,unit,st,openTask,key,getState:()=>states} ')({getElementById:get},{innerWidth:1024},storage?localStorage:null);
 function fill(vals){for(const [id,v] of Object.entries(vals)){const e=get(id);e.value=String(v);e.oninput()}}
 function click(...ids){for(const id of ids)get(id).onclick()}
 return {...state,get,click,fill,panel:()=>get('panel').innerHTML,reload:()=>mount(html,storage)};
}
function run(solo,guide){
 let checks=0;
 function ok(cond,label){if(!cond)throw Error(label);checks++}
 const answer={r0:100,r1:45,r2:'х',r3:54,u:'кг',ans:120};
 let a=mount(solo);
 for(const id of ['r1','r3']){
  const z=mount(solo);
  z.fill({...answer,[id]:0});z.click('check');
  ok(!z.st().done&&z.st().first[0].ok===false&&z.get('feedback').textContent.includes('Знаменатель')&&z.get(id).classList.contains('miss'),'zero '+id)
 }
 for(const ans of ['',' ','x','1e2','12..3','119.9999999999999999999999','120.00000000000000001']){
  a.fill({...answer,ans});a.click('check');
  ok(!a.st().mistake&&!a.get('show')&&!a.st().first[0]&&a.get('ans').classList.contains('miss'),'invalid '+ans)
 }
 a.fill({...answer,ans:119});a.click('check');
 ok(a.get('feedback').textContent.includes('45 · 119'),'explain');
 a.fill({ans:121});a=a.reload();
 ok(a.st().first[0].values.ans===119&&a.get('ans').value==='121','draft');
 a.click('show','retry');a=a.reload();a.fill(answer);a.click('check');a=a.reload();
 ok(a.st().first[0].values.ans===119&&a.st().revealed&&a.st().mistake&&a.st().done&&a.panel().includes('119 кг'),'retake');
 function permutations(v){return v.length?v.flatMap((x,i)=>permutations(v.filter((_,j)=>i!==j)).map(w=>[x,...w])):[[]]}
 for(const [i,t] of a.bank.entries()){
  const vals=a.terms(t),ans=t[t.kind],u=a.unit(t);
  ok(t.w*t.p===100*t.b,'solo key');
  for(const [r0,r1,r2,r3] of permutations(vals)){
   const b=mount(solo);b.openTask(i);b.fill({r0,r1,r2,r3,ans,u});b.click('check');
   const [x,y,z,w]=[r0,r1,r2,r3].map(x=>x==='x'?ans:x);
   ok(b.st().done===(x*w===y*z),'ratio '+i)
  }
  if(!i)continue;
  a.openTask(i);
  const [r0,r1,r2,r3]=vals;
  a.fill({r0,r1,r2,r3,ans:String(ans).replace('.',','),u});a.click('check');ok(a.st().done,'next '+i)
 }
 a.click('next');
 ok(a.reload().panel().includes('С открытым разбором</span><b>1</b>'),'summary');
 ok(a.reload().panel().includes('С первой попытки без подсказки</span><b>8</b>'),'eight independent');
 a.click('reset','yes');ok(!a.reload().st().revealed&&!a.st().first[0],'reset');
 for(const page of [guide,solo]){
  let m=mount(page,null);
  if(page===guide)m.click('pick0');else m.fill(answer);
  m.click('hint');
  ok(m.st().help&&m.get('storageNote').textContent.includes('вкладке'),'isolated');
  let rows=mount(page).getState().map(({first,...old})=>old);
  rows[0].done=true;rows[0].help=true;
  const old=mount(page,{[m.key]:JSON.stringify({idx:0,states:rows})});
  ok(old.st().done&&old.st().help&&old.st().first===null,'legacy')
 }
 {
  const ref=mount(guide),rows=ref.getState().map(({first,...old})=>old);
  rows[0].stage=1;
  let partial=mount(guide,{[ref.key]:JSON.stringify({idx:0,states:rows})});
  partial.fill({t1:115,t2:240,t3:'x'});partial.click('check');
  partial.fill({coef:100,f1:240,f2:115});partial.click('check');
  partial=partial.reload();partial.fill({ans:276});partial.click('check');
  const {first,beganEarlier}=partial.st();
  ok(beganEarlier&&!first[1]&&first[2]?.ok&&first[3]?.ok,'legacy resumes new steps');
  ok(!partial.panel().includes('Верно с первой попытки'),'partial evidence');
 }
 let g=mount(guide);
 for(const [i,t] of g.bank.entries()){
  g.openTask(i);
  ok(t.w*t.p===100*t.b,'guide key');
  g.click('pick'+(t.correct+1)%3,'pick'+t.correct,'check');
  ok(!g.st().first[1]&&!g.st().first[0].ok,'guide blank');
  const [_,t1,t2,t3]=g.terms(t);
  g.fill({t1,t2,t3});g.click('check');
  const [coef,f1,f2]=t.kind==='w'?[t.p,100,t.b]:t.kind==='b'?[100,t.w,t.p]:[t.w,100,t.b];
  g.fill({coef,f1,f2});g.click('check');
  g.fill({ans:t[t.kind]-1});g.click('check','hint');g.fill({ans:t[t.kind]});g.click('check');
  g=g.reload();
  ok(g.st().done&&g.st().help&&!g.st().first[3].help&&g.st().first[3].values.ans===t[t.kind]-1,'guide '+i)
 }
 g.click('next');ok(g.panel().includes('С подсказкой</span><b>6</b>'),'guide summary');
 return checks;
}

module.exports = () => {
 const count=run(read('practice.html'),read('index.html'));
 console.log('PERCENT_PROPORTIONS_UNIT_OK', count);
};
if (require.main===module) module.exports();
