'use strict';
// node --test ege-profil/space-methods/tests/extra.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../math.js');
require('../scene.js');
require('../extra14.js');

const {MEMath,MEExtra14:tasks,MEScene}=globalThis;
const sub=(x,y)=>x.map((v,i)=>v-y[i]);
const norm=x=>Math.hypot(...x);
const dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const normal=(a,b,c)=>cross(sub(b,a),sub(c,a));
const dist=(a,b)=>norm(sub(a,b));
const area=(a,b,c)=>norm(normal(a,b,c))/2;
const vol=(a,b,c,d)=>Math.abs(dot(normal(a,b,c),sub(d,a)))/6;
const cos=(x,y)=>Math.abs(dot(x,y))/(norm(x)*norm(y));
const planeDist=(p,a,b,c)=>Math.abs(dot(normal(a,b,c),sub(p,a)))/norm(normal(a,b,c));
const near=(x,y,label='')=>assert.ok(Math.abs(x-y)<1e-8,label+' '+x+' ≠ '+y);
function checkValues(t,expected){
  const values=t.steps.filter(s=>!s.options&&!s.type).map(s=>MEMath.read(s.a));
  assert.equal(values.length,expected.length,t.id);
  values.forEach((value,i)=>near(value,expected[i],t.id+' #'+i));
  near(MEMath.read(t.final.a),expected.at(-1),t.id+' final');
}
test('Eight complete problems. Separate prompts, valid choices, usable diagnostics',()=>{
  assert.equal(tasks.length,8);
  assert.equal(tasks.flatMap(t=>t.steps).length,52);
  tasks.forEach((t,i)=>{
    assert.equal(t.id,'x'+String(i+1).padStart(2,'0'));
    assert.match(t.source.name,/Авторская задача MathExam/);
    assert.match(t.problem,/\nа\) .+\nб\) .+/u);
    assert.equal(t.proof.length,3);
    assert.ok(t.methods.length>=2);
    for(const m of t.methods)assert.match(m.text,/^а\) .+\nб\) .+/u);
    for(const part of ['proof','calculation']){
      assert.ok(t.soloHints[part].text.length>15);
      for(const v of t.soloHints[part].focus)assert.ok(t.scene.points[v]&&!t.scene.hidden?.includes(v),t.id+' '+v);
    }
    assert.ok(t.soloHints.check&&t.goal&&t.theory&&t.rule&&t.final.q);
    for(const s of t.steps){
      assert.ok(s.q&&s.hint&&s.why,t.id);
      if(s.options){
        assert.ok(s.options.includes(s.a));
        assert.equal(new Set(s.options).size,s.options.length);
        for(const v of s.options.filter(v=>v!==s.a))assert.ok(s.errors[v]?.length>12);
      }else if(!s.type){
        assert.ok(Number.isFinite(MEMath.read(s.a)));
        assert.ok(Object.keys(s.errors).length);
        for(const val of Object.keys(s.errors)){
          assert.ok(Number.isFinite(MEMath.read(val)));
          assert.ok(!MEMath.eq(val,s.a),t.id+' '+val);
        }
      }
    }
  });
});
test('Every marked right angle has two visible rays and is perpendicular in space',()=>{
  let count=0;
  for(const t of tasks){
    const {points:p,faces}=t.scene;
    for(const v of Object.values(p))assert.ok(v.length===3&&v.every(Number.isFinite));
    const edges=faces.flatMap(f=>f.map((u,i)=>[u,f[(i+1)%f.length]]));
    const visible=new Set(Object.keys(p).filter(v=>!t.scene.hidden?.includes(v)));
    for(const s of [{mark:t.scene},...t.steps]){
      if(s.type==='points'){
        for(const v of s.a)assert.ok(visible.has(v),t.id+' unavailable '+v);
        assert.equal(s.a.length,new Set(s.a).size);
      }
      const m=s.mark||{};
      edges.push(...(m.segments||[]),...(m.arrows||[]));
      for(const v of [...edges.flat(),...(m.shade||[])]){
        assert.ok(p[v],t.id+' unknown '+v);
        visible.add(v);
      }
      for(const [a,b,c] of m.angles||[]){
        count++;
        near(cos(sub(p[a],p[b]),sub(p[c],p[b])),0,t.id+' '+a+b+c);
        // A ray may be part of a longer edge or a collinear continuation.
        for(const end of [a,c]){
          assert.ok(edges.some(([u,v])=>{
            const on=key=>Math.abs(dist(p[u],p[key])+dist(p[key],p[v])-dist(p[u],p[v]))<1e-8;
            return on(b)&&[u,v].some(w=>dot(sub(p[w],p[b]),sub(p[end],p[b]))>1e-8&&
              norm(cross(sub(p[w],p[b]),sub(p[end],p[b])))<1e-8);
          }),t.id+' missing ray '+b+end);
        }
      }
    }
  }
  assert.ok(count>=36);
});
test('Real scene renderer. Hidden points, all construction stages, rotation and return to initial view',()=>{
  for(const t of tasks){
    const g={},svg={firstElementChild:g,addEventListener(){},removeEventListener(){},remove(){}};
    const plot=MEScene.mount({firstElementChild:svg,clientWidth:320},t.scene);
    const initial=g.innerHTML,marks={};
    for(const k of t.scene.hidden||[])assert.ok(!initial.includes('>'+k+'</text>'));
    for(const s of t.steps){
      if(s.type==='points')for(const v of s.a)assert.ok(g.innerHTML.includes('>'+v+'</text>'),t.id+' '+v);
      for(const [k,a] of Object.entries(s.mark||{}))marks[k]=k==='shade'?a:[...(marks[k]||[]),...a];
      plot.update({mark:marks});
      assert.doesNotMatch(g.innerHTML,/NaN|undefined|Infinity/);
    }
    for(const yaw of [-75,41,131]){
      assert.ok(plot.setState({yaw,pitch:32,zoom:1}));
      assert.doesNotMatch(g.innerHTML,/NaN|undefined|Infinity/);
      assert.match(g.innerHTML,/stroke="#bd4e26"/);
    }
    plot.update({mark:{},view:'reset'});
    assert.equal(g.innerHTML,initial,t.id);
    plot.destroy();
  }
});
for(const [i,s,k] of [[0,9,2/3],[1,12,1/2]])test('Tetrahedron '+(i+1)+'. Volume ratio, true projection and angle',()=>{
  const t=tasks[i],{A,B,C,D,M,K,T,L,H}=t.scene.points;
  for(const [u,v] of [[A,B],[A,C],[A,D],[B,C],[B,D],[C,D]])near(dist(u,v),s);
  near(dist(M,A),s*k);near(dist(K,A),s*k);
  near(dist(T,B),s/2);near(dist(T,D),s/2);
  near(dist(L,A)/dist(T,A),k);
  const fraction=vol(C,A,M,K)/vol(C,A,B,D);
  const ratio=(1-fraction)/fraction;
  near(ratio,i===0?5/4:3);
  const projection=H||L;
  near(planeDist(A,C,M,K),dist(A,projection));
  near(planeDist(projection,C,M,K),0);
  const angle=Math.sqrt(1-cos(sub(A,C),normal(C,M,K))**2);
  near(angle,dist(C,projection)/s);
  if(i===1){
    assert.ok(dist(C,H)>dist(C,L));
    assert.ok(dot(sub(A,L),sub(C,L))<0);
    assert.ok(!MEMath.eq('sqrt(11)/4',t.final.a));
  }
  checkValues(t,[fraction,ratio,i===0?dist(A,L)**2:dist(C,L)**2,angle]);
});
test('Skew lines. Scalar triple product and common perpendicular agree',()=>{
  const t=tasks[2],{A,B,'B₁':B1,'C₁':C1,M,N}=t.scene.points;
  const u=sub(B1,A),v=sub(C1,B),n=cross(u,v);
  const d=Math.abs(dot(sub(B,A),n))/norm(n);
  near(cos(u,v),Math.sqrt(10)/5);
  near(dist(A,M)+dist(M,B1),norm(u));
  near(dist(B,N)+dist(N,C1),norm(v));
  near(d,dist(M,N));
  checkValues(t,[dot(u,v)/18,norm(n)/18,d]);
});
test('Parallel planes. Check both feet and the distance independently',()=>{
  const t=tasks[3],{A,B,C,D,'A₁':A1,'B₁':B1,'D₁':D1,H,K}=t.scene.points;
  near(cos(normal(B,D,A1),normal(B1,D1,C)),1);
  near(planeDist(H,B,D,A1),0);
  near(planeDist(K,B1,D1,C),0);
  near(dist(H,K),planeDist(C,B,D,A1));
  checkValues(t,[dist(H,B),dist(A,H),dist(H,K)]);
});
test('Surface after cutting. Triangulate each of the five faces',()=>{
  const t=tasks[4],{A,B,C,D,'C₁':C1,'D₁':D1}=t.scene.points;
  near(planeDist(C1,A,B,D1),0);
  function quad(a,b,c,d){return area(a,b,c)+area(a,c,d);}
  const side=quad(A,B,C,D)+quad(A,B,C1,D1)+quad(C,D,D1,C1);
  checkValues(t,[dist(A,D1),side,side+area(A,D,D1)+area(B,C,C1)]);
});
test('Pyramid. Compute the plane angle from vertices alone',()=>{
  const t=tasks[5],{A,B,C,S,O,M,N,H,K}=t.scene.points;
  near(dist(O,H),planeDist(O,S,A,B));near(dist(O,K),planeDist(O,S,B,C));
  near(dist(S,H)+dist(H,M),dist(S,M));near(dist(S,K)+dist(K,N),dist(S,N));
  const angle=cos(normal(S,A,B),normal(S,B,C));
  near(angle,cos(sub(H,O),sub(K,O)));
  checkValues(t,[dist(O,H),dist(S,H)/dist(S,M),dist(H,K),angle]);
});
test('Prism. Shortest path by unfolding and actual 3D angle',()=>{
  const t=tasks[6],{A,B,C,'C₁':C1,'B₁':B1,M}=t.scene.points;
  near(dist(A,M)+dist(M,C1),Math.hypot(dist(A,B)+dist(B,C),dist(B,B1)));
  near(dist(B,M)/dist(M,B1),5/7);
  checkValues(t,[dist(B,M),dist(A,M),cos(sub(A,M),sub(C1,M))]);
});
test('Cone. Distance via the volume of SOAB and area of SAB',()=>{
  const t=tasks[7],{S,O,A,B,M,H}=t.scene.points;
  near(dist(O,A),5);near(dist(O,B),5);near(dist(A,B),8);near(dist(S,O),12);
  near(cos(normal(S,O,M),normal(S,A,B)),0);
  const d=3*vol(S,O,A,B)/area(S,A,B);
  near(d,dist(O,H));near(dist(S,H)+dist(H,M),dist(S,M));
  checkValues(t,[dist(O,M),dist(S,M),d]);
});
