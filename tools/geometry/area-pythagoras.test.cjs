'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {controls} = require('../../geometry-course/assets/investigations.js');
const {model, drawing, proofFigure, classify, rods} = require('../../geometry-course/assets/area-pythagoras.js');

const distance = ([x,y],[u,v]) => Math.hypot(u-x,v-y);
const dot = ([x,y],[u,v],[p,q]) => (u-x)*(p-x)+(v-y)*(q-y);
const area = points => Math.abs(points.reduce((sum,[x,y],j)=>{
  const [u,v]=points[(j+1)%points.length];
  return sum+x*v-y*u;
},0))/2;
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-8, x+' ≠ '+y);

function square(pts,side){
  assert.equal(pts.length,4);
  for(const [j,p] of pts.entries()){
    near(distance(p,pts[(j+1)%4]),side);
    near(dot(p,pts[(j+3)%4],pts[(j+1)%4]),0);
  }
  near(area(pts),side*side);
}

test('All slider settings preserve side lengths, areas, the sign of the discrepancy and the angle',()=>{
  const cases=controls.pythagoras.reduce((rows,{key,min,max,step})=>rows.flatMap(row=>
    Array.from({length:1+(max-min)/step},(_,j)=>({...row,[key]:min+j*step}))),[{}]);
  assert.equal(cases.length,729);
  for(const v of cases){
    const m=model(v), [A,B,C]=m.triangle, [top,bottom]=m.strips;
    near(distance(B,C),v.a);
    near(distance(A,C),v.b);
    near(distance(A,B),Math.hypot(v.a,v.b)+v.delta);
    square(m.ca,v.b);
    square(m.bc,v.a);
    square(m.base,m.c);
    near(area(m.base),m.area);
    near(area(top),area(m.ca));
    near(area(bottom),area(m.bc));
    near(area(top)+area(bottom),m.sum);
    // The strips begin on AB and meet edge to edge, in the same frame.
    for(const strip of m.strips){
      for(const [j,p] of strip.entries()){
        near(dot(p,strip[(j+1)%4],strip[(j+3)%4]),0);
      }
      near(distance(strip[0],strip[1]),m.c);
    }
    near(distance(A,top[0])+distance(B,top[1]),0);
    near(distance(top[3],bottom[0])+distance(top[2],bottom[1]),0);
    const gap=bottom[3][1]-m.base[3][1];
    near(gap*m.c,m.area-m.sum);
    if(v.delta===0){
      near(gap,0);
      near(m.angle,90);
    }else{
      assert.equal(Math.sign(gap),Math.sign(v.delta));
      assert.equal(Math.sign(m.angle-90),Math.sign(v.delta));
    }
    const before=drawing(m,0,false,'test');
    const after=drawing(m,1,true,'test');
    assert.doesNotMatch(before+after,/NaN|Infinity|undefined/);
    assert.doesNotMatch(before,/data-right-angle="ACB"/);
    assert.equal(after.includes('data-right-angle="ACB"'),v.delta===0);
    assert.equal((after.match(/data-strip=/g)||[]).length,2);
  }
});

test('The four congruent pieces leave a square. Inner right angles appear after the first reason',()=>{
  for(let stage=0;stage<=4;stage++){
    const markup=proofFigure(stage);
    const polygons=Array.from(markup.matchAll(/<polygon points="([^"]+)"/g),match=>
      match[1].split(' ').map(pair=>pair.split(',').map(Number)));
    const [frame,...rest]=polygons;
    const center=rest.at(-1), pieces=rest.filter(p=>p.length===3);
    assert.equal(pieces.length,4);
    const side=distance(...frame), [p,q,r]=pieces[0];
    const a=distance(p,q), b=distance(p,r), c=distance(q,r);
    square(frame,a+b);
    square(center,c);
    for(const [i,[o,u,v]] of pieces.entries()){
      near(distance(o,frame[i]),0);
      near(distance(u,center[i])+distance(v,center[(i+3)%4]),0);
      near(distance(o,u),a);
      near(distance(o,v),b);
      near(dot(o,u,v),0);
    }
    near(side*side,area(center)+pieces.reduce((s,t)=>s+area(t),0));
    assert.equal((markup.match(/data-right-angle="corner-/g)||[]).length,4);
    assert.equal((markup.match(/data-right-angle="inner-/g)||[]).length,stage?4:0);
  }
});

test('The converse checks existence first and works in any order, including equal and degenerate cases',()=>{
  // Independently check whether the area reaches half the product of the
  // two shorter sides. Heron’s identity uses exact integer arithmetic here.
  for(let a=1;a<=25;a++)for(let b=1;b<=25;b++)for(let c=1;c<=25;c++){
    const sixteenS2=(a+b+c)*(a+b-c)*(a-b+c)*(-a+b+c);
    const xy=a*b*c/Math.max(a,b,c);
    const kind=sixteenS2<=0?'none':sixteenS2===4*xy*xy?'right':'other';
    assert.equal(classify([a,b,c]).kind,kind,[a,b,c].join(','));
  }
  assert.equal(classify([' 999 ','999','999']).kind,'other');
  for(const invalid of ['','0','-1','1/2','1e1','1.5','2,5','1000','abc']){
    assert.equal(classify([invalid,'3','4']),null);
  }
});

test('The three rods retain their proportions and colours through assembly, including extreme lengths',()=>{
  const cases=[
    [3,4,5],[13,5,12],[12,13,5],[3,4,6],[1,1,1],[1,1,999],
    [1,998,999],[1,999,999],[924,925,43],[997,499,499],[999,999,999]
  ];
  for(const values of cases){
    const {kind}=classify(values);
    let order;
    for(const assembled of [false,true]){
      const {svg}=rods(values,assembled);
      assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
      assert.equal(svg.includes('<polygon'),assembled&&kind!=='none');
      assert.equal(svg.includes('data-right-angle="triple"'),assembled&&kind==='right');
      const lengths=new Map();
      for(const [,start,end,color] of svg.matchAll(/<path data-rod="" d="M([^L]+)L([^"]+)" stroke="([^"]+)"/g)){
        const [p,q]=[start,end].map(pair=>pair.split(',').map(Number));
        for(const [x,y] of [p,q])assert.ok(x>0&&x<320&&y>0&&y<208);
        lengths.set(color,distance(p,q));
      }
      assert.equal(lengths.size,3);
      if(!assembled)order=[...lengths.keys()];
      const scale=lengths.get(order[0])/values[0];
      assert.ok(scale>0);
      for(const [i,n] of values.entries())near(lengths.get(order[i]),scale*n);
    }
  }
  assert.match(rods([924,925,43],true).svg,/Угол крупнее/);
  assert.doesNotMatch(rods(['<script>',1,2],true).svg,/script|data-rod|polygon/);
});
