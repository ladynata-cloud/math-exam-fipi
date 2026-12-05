'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const routes=[...require('./seeds.json'),...require('./algebra.json')];
// Each polynomial is obtained by the substitution, squaring or denominator
// clearing named in the published intermediate question. Solve it without a search window.
const intermediate = {
 a1:[1,-5,4],a2:[1,-2,-3],a3:[1,3,2],l1:[1,-4,-5],l2:[1,0,-9],l3:[0,2,-4],
 s1:[1,-2,-3],s2:[1,-1,-6],s3:[1,-4,-5],r1:[1,-2,1],r2:[1,-5,6],r3:[1,-5,4]
};
function polynomialRoots([a,b,c]){
 if(!a)return [-c/b];
 const d=b*b-4*a*c;
 if(d<0)return [];
 return [...new Set([(-b-Math.sqrt(d))/(2*a),(-b+Math.sqrt(d))/(2*a)])].sort((x,y)=>x-y);
}
function expected(t){
  return Array.from({length:t.hi-t.lo+1},(_,i)=>i+t.lo)
    .filter(n => !(n===t.lo && t.ends[0]==='(') && !(n===t.hi && t.ends[1]===')') && t.res.includes((n%24+24)%24));
}
function check(route, cards){
  assert.equal(cards.length,route.tasks.length);
  for(const [index,t] of route.tasks.entries()){
    const item=cards[index];
    assert.equal(item.id,t.id);
    // Evaluate the reviewed source equation, independent of the model's answer.
    if(route.kind==='algebra'){
      const numeric=new Function('x','return '+t.expr);
      const candidates=polynomialRoots(intermediate[t.id]);
      assert.deepEqual(t.res,candidates,t.id+' independent polynomial');
      const base=({a1:2,a2:3,a3:2})[t.id];
      const mapped=base ? candidates.filter(n=>n>0).map(n=>Math.log(n)/Math.log(base)) : candidates;
      const solutions=mapped.filter(x=>Math.abs(numeric(x))<1e-8);
      assert.deepEqual(t.roots,solutions,t.id+' equation');
      assert.deepEqual(item.residues,t.res,t.id+' intermediate');
      assert.deepEqual(item.roots,t.roots,t.id+' final');
    }else{
    const evalEq=new Function('x','s','c','eps','return '+t.expr);
    const sampled=[];
    for(let n=0;n<24;n++){
      const x=n*Math.PI/12;
      if(Math.abs(evalEq(x,Math.sin(x),Math.cos(x),1e-8))<1e-7) sampled.push(n);
    }
    assert.deepEqual(t.res,sampled,t.id+' oracle');
    assert.deepEqual(item.residues,t.res,t.id+' general solution');
    assert.deepEqual(item.roots,expected(t),t.id+' interval');
    }
    for(const [key,min,max] of [['moves',3,3],['why',3,3],['steps',3,5]]){
      const arr=item[key]; assert.ok(Array.isArray(arr)&&arr.length>=min&&arr.length<=max,t.id+key);
      assert.ok(arr.every(s=>typeof s==='string' && /[А-Яа-яЁё]/.test(s) && s.length>=4),t.id+key);
    }
    assert.equal(new Set(item.moves).size,3);
    assert.ok(Number.isInteger(item.correct)&&item.correct>=0&&item.correct<3);
    assert.ok(typeof item.hint==='string' && /[А-Яа-яЁё]/.test(item.hint));
  }
}
module.exports={routes,expected,check};
if(require.main===module){
  const dir=process.argv[2]||'/work/candidate';
  for(const name of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
    const route=routes.find(r=>name===r.slug+'.json');assert.ok(route);
    check(route,JSON.parse(fs.readFileSync(path.join(dir,name))));
  }
}
