'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');

const window={};
runInNewContext(readFileSync(resolve(__dirname,'../../geometry-course/assets/sim-applications.js'),'utf8'),{window});
const lessons=window.SimApplications;
const eps=1e-7;
const near=(a,b)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`);
const delta=(p,q)=>[p[0]-q[0],p[1]-q[1]];
const dist=(p,q)=>Math.hypot(...delta(p,q));
const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
const dot=([x,y],[u,v])=>x*u+y*v;
const cross=([x,y],[u,v])=>x*v-y*u;
const perpendicular=(a,b,c,d)=>near(dot(delta(a,b),delta(c,d)),0);
const collinear=(a,b,c)=>near(cross(delta(a,b),delta(c,b)),0);
const degrees=(a,b,c)=>180/Math.PI*Math.acos(dot(delta(a,b),delta(c,b))/dist(a,b)/dist(b,c));
const attrs=tag=>Object.fromEntries(Array.from(tag.matchAll(/([a-z-]+)="([^"]*)"/g),m=>m.slice(1)));
const states=m=>m.controls.reduce((s,c)=>s.flatMap(v=>c.values.map((_,i)=>({...v,[c.key]:i}))),[{}]);

// Read the actual displayed geometry. Neither the coordinates nor the test
// results come from a second, hidden "answer" model in the lesson.
function diagram(id,state){
  const {svg,readout,note}=lessons[id].render(Object.freeze(state));
  const P={},marks={},lines=[],rings=[];
  for(const [tag] of svg.matchAll(/<circle [^>]+>/g)){
    const a=attrs(tag),p=[+a.cx,+a.cy];
    if(a['data-point'])P[a['data-point']]=p;
    else if(+a.r>15)rings.push([p,+a.r]);
  }
  for(const [tag] of svg.matchAll(/<path [^>]+>/g)){
    const a=attrs(tag),name=a['data-right-angle'];
    if(!/^M[-0-9.,e+]+(?:L[-0-9.,e+]+)+Z?$/.test(a.d))continue;
    const pts=a.d.slice(1).replace(/Z$/,'').split('L').map(p=>p.split(',').map(Number));
    if(name){
      assert.equal(pts.length,3);
      const [u,m,v]=pts;
      const o=delta(u,delta(m,v)); // fourth corner at the vertex
      near(dist(u,m),dist(m,v));
      assert.ok(dist(u,m)>=8);
      perpendicular(u,m,v,m);
      assert.equal(marks[name],undefined);
      marks[name]={o,u,v};
    }else{
      if(a.d.endsWith('Z'))pts.push(pts[0]);
      pts.slice(1).forEach((q,i)=>lines.push([pts[i],q]));
    }
  }
  function line(a,b){
    const match=lines.find(([p,q])=>dist(a,p)+dist(b,q)<eps||dist(a,q)+dist(b,p)<eps);
    assert.ok(match,`Missing segment ${a} to ${b} on p. ${id}`);
  }
  function square(name,o,a,b){
    const mark=marks[name];
    assert.ok(mark,'Missing square at '+name);
    near(dist(mark.o,o),0);
    for(const [p,q] of [[mark.u,a],[mark.v,b]]){
      collinear(p,o,q);
      assert.ok(dot(delta(p,o),delta(q,o))>0);
      assert.ok(dist(p,o)<=dist(q,o)+eps);
    }
  }
  return {P,marks,lines,rings,line,square,svg,readout:readout.replace(/\s/g,' '),note};
}

test('§ 3 · all five experiments are deterministic and fit the chapter contract',()=>{
  let count=0;
  for(const m of Object.values(lessons)){
    for(const key of ['title','prompt','action','discovery','retry','compare','reason','write'])assert.ok(m[key].trim());
    assert.ok(m.choices[m.correct]);
    const variants=states(m);
    for(const key of ['start','after'])assert.ok(variants.some(v=>m.controls.every(c=>v[c.key]===m[key][c.key])));
    const before=m.render(m.start).svg;
    assert.notEqual(before,m.render(m.after).svg);
    for(const v of variants){
      const {svg,readout,note}=m.render(Object.freeze(v));
      assert.match(svg,/^<svg [^>]*role="img"[^>]*aria-label="[^"]+"/);
      assert.doesNotMatch(svg+readout+note,/undefined|NaN|Infinity|<script|<foreignObject/);
      assert.ok(readout&&readout.length<=65&&note&&note.length<=140);
      assert.ok([...svg.matchAll(/font-size="([^"]+)"/g)].every(m=>Number(m[1])>=21));
      count++;
    }
    assert.equal(m.render(m.start).svg,before);
  }
  assert.equal(count,108);
});

test('69 · opposite endpoints travel the same fraction and midpoints alone give half the base',()=>{
  for(const state of states(lessons[69])){
    const {P:{A,B,C,M,N},line,marks,readout,svg}=diagram(69,state);
    const unit=dist(A,B)/12,t=[1/4,1/3,1/2,2/3,3/4][state.fraction];
    line(M,N);line(A,B);
    collinear(C,A,M);collinear(C,B,N);
    near(cross(delta(A,B),delta(M,N)),0);
    near(dist(C,M)/dist(C,A),t);
    near(dist(C,N)/dist(C,B),t);
    near(dist(M,N)/unit,12*t);
    near((C[0]-mid(A,B)[0])/unit,state.apex-4);
    assert.equal(readout.endsWith('MN = '+12*t+' см'),true);
    assert.equal(svg.includes('stroke-dasharray='),t!==.5);
    assert.equal(Object.keys(marks).length,0);
  }
});

test('70 · H, G, I and O are constructed, not just plotted, for each of four triangles',()=>{
  const equilateral=[];
  for(const state of states(lessons[70])){
    const {tool,shape}=state;
    const {P,marks,rings,lines,line,square,svg}=diagram(70,state);
    const {A,B,C,D,G,I,O}=P,vertices=[A,B,C],H=P.H||C;
    const size=degrees(A,C,B);
    if(shape===1)near(size,90);
    else assert.equal(size>90,shape===2);
    if(shape===1)square('ACB',C,A,B);
    else assert.ok(!marks.ACB);
    if(shape===3){
      near(dist(A,B),dist(A,C));near(dist(A,B),dist(B,C));
      equilateral.push([H,G,I,O][tool]);
    }
    if(tool===0){
      assert.equal(Object.keys(marks).length,shape===1?2:3);
      if(shape===1)assert.match(svg,/C = H/);
      else assert.equal(H[1]<C[1],shape===2);
    }
    if(tool===1){
      near(dist(mid(A,B),D),0);
      near(dist(C,G),2*dist(G,D));
    }
    if(tool>=2){
      assert.equal(rings.length,1);
      near(dist(rings[0][0],tool===2?I:O),0);
      if(tool===3){
        assert.equal(O[1]>A[1]+eps,shape===2);
        if(shape===1)near(dist(O,mid(A,B)),0);
      }
    }
    for(let i=0;i<3;i++){
      const p=vertices[i],q=vertices[(i+1)%3],r=vertices[(i+2)%3],tag='ABC'[i];
      if(tool===0){
        if(shape===1&&i!==2){line(p,C);continue;}
        const key='alt-'+tag,F=marks[key].o;
        collinear(F,q,r);collinear(H,p,F);
        perpendicular(p,F,q,r);line(p,F);
        square(key,F,p,i===0?(shape===3?C:B):A);
        if(shape===2){
          line(i===2?C:F,H);
          if(i!==2)assert.ok(lines.some(([u,v])=>dist(u,C)<eps&&dist(u,F)+dist(F,v)<=dist(u,v)+eps));
        }
      }else if(tool===1){
        const M=mid(q,r);
        line(p,M);collinear(G,p,M);
        near(dist(p,G),2*dist(G,M));
        if(shape===3)square('median-'+tag,M,p,i===0?C:q);
      }else if(tool===2){
        const key='touch-'+tag,F=marks[key].o;
        collinear(q,F,r);perpendicular(I,F,q,r);
        square(key,F,I,shape===3&&i===0?C:q);
        near(dist(I,F),rings[0][1]);
        near(degrees(q,p,I),degrees(I,p,r));
        assert.ok(lines.some(([u,v])=>dist(u,p)<eps&&dist(u,I)+dist(I,v)<=dist(u,v)+eps&&
          Math.abs(cross(delta(v,q),delta(v,r)))<eps));
        if(shape!==3)line(I,F);
      }else{
        near(dist(p,O),rings[0][1]);
        const M=mid(q,r),key='bisect-'+tag;
        near(dist(marks[key].o,M),0);
        const l=lines.find(([u,v])=>dist(u,M)+dist(M,v)<=dist(u,v)+eps&&
          dist(u,O)+dist(O,v)<=dist(u,v)+eps&&Math.abs(dot(delta(u,v),delta(q,r)))<eps);
        assert.ok(l);
        assert.ok(l.some(e=>dist(e,marks[key].u)+dist(marks[key].u,M)<=dist(e,M)+eps));
        collinear(q,r,marks[key].v);
      }
    }
  }
  for(const p of equilateral)near(dist(p,equilateral[0]),0);
});

test('71 · all three metric relations, both right angles and the two mirrored positions',()=>{
  for(const v of states(lessons[71])){
    const {P:{A,B,C,H},line,square,readout}=diagram(71,v);
    const u=dist(A,B)/10,p=v.split+1,q=10-p;
    line(A,B);line(C,H);line(A,C);line(B,C);
    perpendicular(A,C,B,C);perpendicular(C,H,A,B);
    square('ACB',C,A,B);square('CH',H,C,p>q?A:B);
    near(dist(A,H)/u,p);near(dist(H,B)/u,q);
    near((dist(C,H)/u)**2,p*q);
    near((dist(A,C)/u)**2,10*p);
    near((dist(B,C)/u)**2,10*q);
    const n=[p*q,10*p,10*q][v.segment];
    assert.ok(readout.includes('= '+n+' см²'));
    const other=diagram(71,{...v,split:8-v.split}).P;
    near(dist(C,H),dist(other.C,other.H));near(dist(A,C),dist(other.B,other.C));
  }
});

test('72 · CD bisects 75° exactly, even when the wrong line changes the two base angles',()=>{
  const E=diagram(72,lessons[72].start).P.E;
  for(const v of states(lessons[72])){
    const {P,line,marks,square,svg}=diagram(72,v);
    const {A,B,C,D}=P,u=dist(C,E)/6;
    near(dist(P.E||D,E),0);
    near(dist(C,D)/u,v.length+3);collinear(C,D,E);
    near(dist(A,D)+dist(D,B),dist(A,B));
    line(A,B);line(C,D);
    near(degrees(A,C,D),37.5);near(degrees(D,C,B),37.5);
    near(degrees(C,A,B),45+7.5*v.tilt);
    near(degrees(C,B,A),60-7.5*v.tilt);
    assert.equal(svg.includes('D = E'),v.length===3);
    if(v.tilt){square('CDB',D,C,B);perpendicular(C,D,A,B);}
    else assert.equal(Object.keys(marks).length,0);
  }
  for(const key of ['A','B','D']){
    const a=diagram(72,lessons[72].start).P,b=diagram(72,lessons[72].after).P;
    near(dist(b.C,b[key]),2*dist(a.C,a[key]));
  }
});

test('73 · measured rays are parallel only for simultaneous observations',()=>{
  for(const v of states(lessons[73])){
    const {P:{A,B,C,D,E,F},line,square,note}=diagram(73,v);
    const u=dist(D,E)/2;
    for(const [p,q] of [[A,B],[B,C],[C,A],[D,E],[E,F],[F,D]])line(p,q);
    square('ABC',B,A,C);square('DEF',E,D,F);
    for(const p of [C,E])collinear(B,p,F);
    assert.ok(C[0]<E[0]);
    near(dist(A,B)/u,8);near(dist(B,C)/u,v.shadow*2+4);
    const estimate=2*dist(B,C)/dist(E,F);
    if(v.earlier){
      assert.match(note,/Оценка неверна/);
      assert.ok(Math.abs(cross(delta(A,C),delta(D,F)))>eps);
      near(dist(E,F)/u,4);
      assert.ok(estimate<8);
    }else{
      near(cross(delta(A,C),delta(D,F)),0);
      near(estimate,8);
    }
  }
});
