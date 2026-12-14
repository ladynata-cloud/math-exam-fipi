'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const {JSDOM}=require('jsdom');
const examples=require('../trainers/oge-video-geometry.js').writtenCases;
const answers=n=>[...examples[n].steps,...examples[n].practice].map(item=>item.answer);
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' must equal '+b);
const vector=(a,b)=>[b[0]-a[0],b[1]-a[1]];
const length=(a,b)=>Math.hypot(...vector(a,b));
const dot=([x,y],[u,v])=>x*u+y*v;
const area=(a,b,c)=>Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;
const midpoint=(a,b,m)=>{near(a[0]+b[0],2*m[0]);near(a[1]+b[1],2*m[1]);};
function scene(n,variant,frame,extra=false){
  const raw=examples[n].diagram(frame,variant,extra);
  assert(!/NaN|undefined|Infinity|<script|onload=|foreignObject/.test(raw));
  const svg=JSDOM.fragment(raw).querySelector('svg[role=img]');
  const vertices={};
  for(const e of svg.querySelectorAll('[data-vertex]')){
    const {vertex,px,py}=e.dataset;
    assert.equal(e.textContent,vertex);
    vertices[vertex]=[+px,+py];
  }
  for(const e of svg.querySelectorAll('text')){
    const x=+e.getAttribute('x'),y=+e.getAttribute('y');
    assert(x>=9&&x<=291&&y>=18&&y<=215,'clipped '+e.textContent);
  }
  const squares=[...svg.querySelectorAll('polyline')].filter(line=>line.getAttribute('points').split(' ').length===3);
  for(const line of squares){
    const [a,b,c]=line.getAttribute('points').split(' ').map(pair=>pair.split(',').map(Number));
    near(length(a,b),10);near(length(b,c),10);near(dot(vector(a,b),vector(b,c)),0);
  }
  const count=n===24||frame<0 ? 0 : extra?2:1;
  assert.equal(squares.length,count,'show the square only with the perpendicular');
  // The little square has to be drawn on the two rays in use, not merely
  // be square-shaped. The last problem moves it from ABP to APE.
  const corners=n===23?['AHD']:n===25?[...(extra?['AQC']:[]),frame>=9?'APE':'APB']:[];
  for(const [i,line] of squares.entries()){
    const points=line.getAttribute('points').split(' ').map(x=>x.split(',').map(Number));
    const [a,o,b]=[...corners[i]].map(k=>vertices[k]);
    for(const [ray,p] of [[a,points[0]],[b,points[2]]]){
      assert(Math.abs(length(o,p)-10)<.01);
      assert(Math.abs(length(o,ray)-length(p,ray)-10)<.01);
    }
  }
  return {svg,...vertices};
}

test('23: each height and area follows from the two pieces or the given area',()=>{
  const rows=[[5,8,13,12],[8,9,17,15],[9,6,15,12]];
  rows.forEach(([dh,hc,side,h],v)=>{
    const {A,B,C,D,H}=scene(23,v,0);
    const k=length(D,C)/side;
    for(const [a,b] of [[A,B],[B,C],[C,D],[D,A]])near(length(a,b),side*k);
    near(length(D,H),dh*k);near(length(H,C),hc*k);
    near(length(A,H),h*k);near(dot(vector(H,A),vector(H,D)),0);
  });
  const h2=(5+8)**2-5**2;
  assert.deepEqual(answers(23),['AH',13,'AD',h2,Math.sqrt(h2),13*Math.sqrt(h2),
    17*Math.sqrt(17**2-8**2),15-Math.sqrt(15**2-(180/15)**2)]);
});

test('24: diagonal gives two similar triangles with the correct vertex correspondence',()=>{
  [[4,9,6],[9,16,12],[8,18,12]].forEach(([bc,ad,bd],v)=>{
    const {A,B,C,D}=scene(24,v,0);
    near(B[1],C[1]);near(A[1],D[1]);
    const k=length(A,D)/ad;
    near(length(B,C),bc*k);near(length(B,D),bd*k);
    // DBC ~ ADB, independently verify the third side, too.
    near(length(D,B)/length(A,D),bc/bd);
    near(length(B,C)/length(D,B),bc/bd);
    near(length(D,C)/length(A,B),bc/bd);
  });
  const match=s=>[...s].map(k=>({C:'B',B:'D',D:'A'})[k]).join('');
  assert.deepEqual(answers(24),['BD','BDA','BD','AD','2/3',match('DBC'),match('DCB'),Math.sqrt(8*18)]);
});

test('25: coordinate and area checks for both equal and unequal median / bisector lengths',()=>{
  [[12,12],[16,16],[12,16]].forEach(([ad,be],v)=>{
    const {A,B,C,D,E,P,Q}=scene(25,v,9,true),k=length(A,D)/ad;
    near(length(B,E),be*k);midpoint(B,C,D);midpoint(A,D,P);
    near(dot(vector(A,D),vector(B,E)),0);
    near(length(A,B)/length(B,C),length(A,E)/length(E,C));
    near(area(A,E,C),0);near(area(B,P,E),0);near(area(A,D,Q),0);
    near(dot(vector(A,D),vector(C,Q)),0);near(length(C,Q),length(B,P));
    near(area(A,B,C),3*area(A,B,E));
    near(length(A,C)**2/k**2,9*((ad/2)**2+(be/4)**2));
  });
  const bp=12*3/4,pe=12-bp;
  assert.deepEqual(answers(25),['AD','ABD',6,2,2,12*6/2,3*12*6/2,bp,
    6**2+bp**2,9*(6**2+pe**2),3*16*8/2,9*(6**2+4**2)]);
});

test('all 22 steps change the diagram, leave the control free of help and support a targeted correction',()=>{
  for(const [number,lesson] of Object.entries(examples)){
    let previous;
    for(let frame=-1;frame<lesson.steps.length;frame++){
      const {svg}=scene(+number,0,frame);
      assert.notEqual(svg.outerHTML,previous,number+' frame '+frame);
      previous=svg.outerHTML;
    }
    for(const item of [...lesson.steps,...lesson.practice]){
      assert(Object.keys(item.traps).length);
      if(item===lesson.practice[1]){
        assert.equal(item.hint,undefined);
        assert.equal(item.focus,undefined);
      }else{
        assert(item.hint&&item.hint.length>20);
        if(item.build)assert(!item.focus.split(' ').some(pair=>[...pair].sort().join('')===[...item.answer].sort().join('')));
      }
    }
  }
});
