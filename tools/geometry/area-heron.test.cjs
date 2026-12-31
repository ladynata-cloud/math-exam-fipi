'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {model,picture,proofFigure}=require('../../geometry-course/assets/area-heron.js');
const G=require('../../geometry-course/assets/investigations.js');

function close(actual,expected){
  assert.ok(Math.abs(actual-expected)<1e-8, `${actual} ≠ ${expected}`);
}

test('Heron · original controls and the two hundredths next to each boundary',()=>{
  let triangles=0, flat=0, impossible=0;
  const [A,B,C]=G.controls.heron;
  for(let a=A.min;a<=A.max;a+=A.step){
    for(let b=B.min;b<=B.max;b+=B.step){
      const samples=new Set();
      for(let c=C.min;c<=C.max;c+=C.step)samples.add(c);
      for(const edge of [Math.abs(a-b),a+b]){
        for(const c of [edge-.01,edge+.01])if(c>=C.min&&c<=C.max)samples.add(c);
      }
      for(const c of samples){
        const m=model({a,b,c});
        const [u,v,w]=[a,b,c].sort((x,y)=>x-y);
        const drawing=picture(m);
        assert.doesNotMatch(drawing,/NaN|Infinity|undefined/);
        if(u+v<=w){
          if(u+v===w){assert.equal(m.kind,'flat');flat++;}
          else{assert.equal(m.kind,'impossible');impossible++;}
          assert.equal(m.area,undefined);
          assert.doesNotMatch(drawing,/<polygon|data-right-angle/);
          continue;
        }
        triangles++;
        assert.equal(m.kind,'triangle');
        assert.ok(m.h>0&&m.factors.every(n=>n>0));
        close(Math.hypot(m.x,m.h),b);
        close(Math.hypot(c-m.x,m.h),a);
        close(m.area,m.check);
        close(m.area,c*m.h/2);
        // Verify the visible drawing too. Its scale must be isotropic.
        const points=drawing.match(/<polygon points="([^"]+)"/)[1].split(' ').map(p=>p.split(',').map(Number));
        const [P,Q,R]=points;
        const k=(R[0]-P[0])/c;
        close(Math.hypot(P[0]-Q[0],P[1]-Q[1])/k,b);
        close(Math.hypot(R[0]-Q[0],R[1]-Q[1])/k,a);
        close((P[1]-Q[1])/k,m.h);
        assert.match(drawing,/data-right-angle="H"/);
        assert.equal(drawing.includes('data-right-angle="C"'),a*a+b*b===c*c);
        for(const [x,y] of points)assert.ok(x>=50&&x<=390&&y>=40&&y<=201);
      }
    }
  }
  assert.ok(triangles>0&&flat>0&&impossible>0);
});

test('Heron · observations survive cleanup, the last hundredth still has area',()=>{
  const record=G.clean('heron',{opened:true,prediction:'a',changed:true,
    firstValues:{a:5,b:6,c:7},values:{a:5,b:6,c:10.99},observation:'Уменьшилась высота.'});
  assert.equal(record.observation,'Уменьшилась высота.');
  assert.equal(record.values.c,10.99);
  assert.deepEqual(model(record.firstValues).factors,[9,4,3,2]);
  const m=model(record.values);
  close(m.p-m.c,.005);
  close(m.area,1.2830540711035);
  assert.equal(model({...record.values,c:11}).kind,'flat');
  assert.equal(model({...record.values,c:11.01}).kind,'impossible');
});

test('Heron · proof and exterior altitude, right angles at A, B and C',()=>{
  const m=model({a:15,b:13,c:14});
  assert.deepEqual([m.x,m.h,m.p,m.area,m.check],[5,12,21,84,84]);
  assert.match(proofFigure(0),/>x<\/text>/);
  assert.doesNotMatch(proofFigure(0),/>12<\/text>/);
  assert.match(proofFigure(2),/>12<\/text>/);
  for(const [a,b,c] of [[6,3,4],[3,6,4]]){
    const tri=model({a,b,c});
    assert.ok(tri.x<0||tri.x>c);
    assert.match(picture(tri),/продолжении AB/);
  }
  for(const [a,b,c,marker] of [[5,3,4,'A=H'],[3,5,4,'B=H'],[3,4,5,'data-right-angle="C"']]){
    assert.ok(picture(model({a,b,c})).includes(marker));
  }
});
