'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const ctx=vm.createContext({window:{}});
for(const file of ['kim/matching','contrast-7/graph']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../ege-baza/'+file+'.js'),'utf8'),ctx);
}
const {EgeMatch:M,EgeContrast:G}=ctx.window;
test('The Hermite segments preserve monotonicity and all marked values are exact nodes',()=>{
  for(const v of [0,1])for(const name of ['signs','zeros','maxima','signs4','slopes4','zeros4']){
    const nodes=G.graph(name,v);
    assert.equal(G.marked(nodes).length,name.endsWith('4')?4:6);
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-1],b=nodes[i],m=(b.y-a.y)/(b.x-a.x);
      assert(a.x<b.x&&m!==0);
      for(const k of [a.k,b.k]) assert(k/m>=0&&k/m<=3,name+': '+i);
      for(let t=0;t<=1;t+=.01){
        const derivative=a.k*(1-t)**2+2*(3*m-a.k-b.k)*(1-t)*t+b.k*t*t;
        assert(derivative/m>=-1e-12,name+' wave '+i);
      }
    }
    for(const n of G.marked(nodes))if(n.k===0){
      const i=nodes.indexOf(n);
      assert((n.y-nodes[i-1].y)*(n.y-nodes[i+1].y)>0);
    }
    const svg=G.draw(nodes);
    assert.equal(svg.match(/r="14"/g).length,G.marked(nodes).length);
  }
});
test('Five pairs discriminate height, slope, roots, extremes and opposite signs',()=>{
  for(const v of [0,1]){
    const p=G.pair(0,v),[a,b]=p.answers;
    assert.equal(a.length,3);
    assert.equal(b.length,3);
    assert([1,2].includes([...a].filter(c=>b.includes(c)).length));
    assert.match(G.diagnose(p,[a,a]),/высоту/);
    assert.match(G.diagnose(p,[a,[...a].filter(c=>b.includes(c)).join('')]),/ниже/);
    assert.match(G.diagnose(p,[a,G.pair(1,v).answers[1]]),/направление/);
    const z=G.pair(2,v);
    assert(G.marked(z.nodes).some(p=>p.y*p.k!==0));
    assert.match(G.diagnose(z,z.answers.slice().reverse()),/касательную/);
    const top=G.pair(4,v),[high,steep]=top.answers;
    assert.equal(high.length,1);
    assert.equal(steep.length,1);
    assert.equal(top.nodes.find(p=>p.tag===high).k,0);
    assert(top.nodes.find(p=>p.tag===steep).y<0);
    assert(top.nodes.some(p=>p.tag&&p.y>0&&p.k>0));
    for(let n=0;n<5;n++){
      const t=G.pair(n,v);
      assert(t.answers.every(a=>a.length>0));
      assert.equal(G.diagnose(t,t.answers),null);
      const audit=G.audit(n);
      assert.equal(audit.choices.length,4);
      assert.equal(audit.choices.filter(c=>c.id===audit.correct).length,1);
    }
  }
});
test('Matching uses four distinct keys, a shuffled twin, first mismatch only and a new code on retry',()=>{
  for(const v of [0,1])for(const task of [M.units(v),M.logs(v),G.matrix(0,v),G.matrix(1,v),G.matrix(2,v)]){
    assert.equal(new Set(Object.values(task.options)).size,5);
    assert.equal(task.anchor.choices.length,3);
    assert.equal(task.anchor.choices.filter(c=>c.id===task.anchor.correct).length,1);
    const positions=new Set();
    for(const exam of [false,true]){
      let prev;
      for(let i=0;i<150;i++){
        const t=M.prepare(task,exam,prev);
        assert.notEqual(t.code,prev);
        prev=t.code;
        assert.equal(t.order.includes('twin'),!exam);
        assert.equal(new Set(t.code).size,4);
        assert.equal(M.grade(t,t.code),null);
        if(!exam){
          positions.add(t.order.indexOf('twin'));
          const code=[...t.code],trap=t.rows.findIndex(r=>r.key===t.trap);
          code[trap]=String(t.order.indexOf('twin')+1);
          assert(M.grade(t,code.join('')).endsWith(t.twinHint));
        }
        const wrong=t.code[1]+t.code[0]+t.code.slice(2);
        const message=M.grade(t,wrong);
        assert.match(message,/Верно 2 из 4. А\./);
        assert(!message.includes(t.code));
      }
    }
    assert.equal(positions.size,5);
  }
  assert.equal(M.logs(0).options.reverse,'(0; 2)');
  assert.equal(M.logs(1).options.reverse,'(0; 4)');
});
