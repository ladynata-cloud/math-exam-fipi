'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bank=require('../ege-profil/rehearsal/triangle-transfer.js');
const {matches}=require('../ege-profil/rehearsal/practice.js');
const keys=['gHyp','gLeg','gPerimeter','gCos','gTan','gSin'];
const close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v);
const point=s=>s.split(',').map(Number);
const pts=s=>s.split(' ').map(point);
const mid=([x,y],[u,v])=>[(x+u)/2,(y+v)/2];
function finiteFraction(value){
  for(let n=1;n<100;n++){
    const m=Math.round(n*value);
    if(Math.abs(m/n-value)<1e-10)return [m,n];
  }
  throw Error('Unexpected nonrational '+value);
}
function ratio(raw) {
  const [a,b=1]=raw.replace(',','.').split('/').map(Number);
  return a/b;
}
function onRay(p,a,x){
  assert(dist(p,a)>dist(p,x));
  close(dist(p,x)+dist(x,a),dist(p,a),.003);
}

// Reconstruct the triangle in centimetres from the displayed data.
// Compare the drawn lengths, each prompt, and the worked numerical steps.
function solve(key,q){
  const [,names,right,side,u,measure,raw,target]=
    /^В треугольнике ([A-Z]{3}) угол ([A-Z]) прямой\. ([A-Z]{2}) = (\d+) см, (.+?) = ([\d,/]+)(?: см)?\. Найди (.+)\.$/.exec(q.prompt);
  const [A,B,C]=names;
  assert.equal(C,right);
  assert.equal(side,key==='gSin'?A+B:A+C);
  const second={gHyp:B+C,gLeg:A+B,gPerimeter:A+B,gCos:'cos '+A,gTan:'tg '+A,gSin:'sin '+A};
  assert.equal(measure,second[key]);
  const whole=['gHyp','gCos'].includes(key);
  const perimeter=key==='gPerimeter';
  assert.equal(target,whole?A+B:perimeter?'периметр треугольника':B+C);
  const known=Number(u), v=ratio(raw), trig=/^g(Cos|Tan|Sin)$/.test(key);
  let a,b,c,steps,wrong;
  if(trig){
    const theta=({gSin:Math.asin,gCos:Math.acos,gTan:Math.atan})[key](v);
    c=key==='gSin'?known:known/Math.cos(theta);
    a=c*Math.cos(theta);
    b=c*Math.sin(theta);
    const [numerator,denominator]=finiteFraction(v);
    const step=known/(whole?numerator:denominator);
    steps=[step,whole?c:b];
    wrong=whole?known*v:known/v;
  }else if(key==='gHyp'){
    a=known; b=v; c=Math.hypot(a,b);
    steps=[c*c,c]; wrong=c*c;
  }else{
    a=known; c=v; b=Math.sqrt((c-a)*(c+a));
    steps=perimeter?[b*b,b,a+b+c]:[b*b,b]; wrong=perimeter?b:b*b;
  }
  assert.equal(q.steps.length,steps.length);
  q.steps.forEach(([prompt,hint,x,explanation],j)=>{
    assert(prompt.length>8&&hint.length>18&&explanation.length>5);
    close(x,steps[j]);
    assert(matches(String(x),x));
  });
  assert.equal(q.steps.at(-1)[2],q.answer);
  close(q.mistake[0],wrong);
  const [m,n]=finiteFraction(wrong);
  assert(matches(m+'/'+n,q.mistake[0]));
  assert(!matches(m+'/'+n,q.answer));
  return {a,b,c,names,whole,perimeter,trig};
}
function verifyDrawing(svg,{a,b,c,names,whole,perimeter,trig}){
  assert.match(svg,/^<svg .*role="img" aria-label="[^"]+" viewBox="0 0 312 190".*<\/svg>$/);
  const [p,q,r]=pts(svg.match(/<polygon points="([^"]+)"/)[1]);
  const given=[a,b,c], segments=[[p,r],[q,r],[p,q]];
  const length=segments.map(([x,y])=>dist(x,y)), scale=length[2]/c;
  assert(length.every(n=>n>40));
  for(let j=0;j<3;j++)close(given[j]*scale,length[j],.004);
  close((length[0]**2+length[1]**2)/length[2]**2,1,.00005);
  const sides=Array.from(svg.matchAll(/<polyline points="([^"]+)"[^>]+stroke-width="([\d.]+)"/g));
  assert.equal(sides.length,4);
  for(const [j,row] of sides.slice(0,3).entries()){
    assert.deepEqual(pts(row[1]),segments[j]);
    assert.equal(+row[2],perimeter||j===(whole?2:1)?3.2:2);
  }
  const corner=svg.match(/<g data-right-angle="true"><polyline points="([^"]+)"/)[1];
  const [x,y,z]=pts(corner);
  onRay(r,p,x); onRay(r,q,z);
  for(const [a,b] of [[r,x],[x,y],[y,z],[z,r]])close(dist(a,b),11,.003);
  close(dist(r,y),11*Math.SQRT2,.003);
  assert.equal(svg.includes('<path d='),trig);
  if(trig){
    const [,left,r1,r2,sweep,right]=svg.match(/<path d="M([^ ]+) A([\d.]+) ([\d.]+) 0 0 ([01]) ([^"]+)"/);
    onRay(p,r,point(left)); onRay(p,q,point(right));
    close(dist(p,point(left)),+r1,.003); close(dist(p,point(right)),+r2,.003);
    assert.equal(+sweep,Number((r[0]-p[0])*(q[1]-p[1])>(q[0]-p[0])*(r[1]-p[1])));
  }
  const labels=Array.from(svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]+)<\/text>/g));
  const vertices=[p,q,r];
  const unknown=whole?2:1;
  let found=0;
  for(const [,sx,sy,t] of labels){
    const center=[+sx,+sy-5];
    assert(+sx>=13&&+sx<299&&+sy>=17&&+sy<184);
    if(names.includes(t))close(dist(vertices[names.indexOf(t)],center),18,.003);
    else {
      const j=t==='?'?unknown:given.findIndex(n=>Math.abs(n-Number(t))<1e-6);
      if(t==='?')found++;
      assert.notEqual(j,-1);
      close(dist(mid(...segments[j]),center),17,.003);
    }
  }
  assert.equal(found,perimeter?0:1);
  assert.equal(labels.length,perimeter||trig?5:6);
}
test('№1 · разные ответы и чертежи для всех шести действий',()=>{
  assert.deepEqual(Object.keys(bank).sort(),keys.slice().sort());
  const tasks=keys.flatMap(k=>[0,1,2].map(bank[k]));
  for(const f of ['answer','figure','prompt'])assert.equal(new Set(tasks.map(q=>q[f])).size,18);
  const familiar=require('../ege-profil/start/geometry-data.js').find(l=>l.id==='geo-right').tasks;
  for(const q of tasks)assert(!familiar.some(t=>t.answer===q.answer));
});
for(const k of keys)test('№1 · '+k+' · условие, шаги, типичная ошибка и геометрия',()=>{
  for(const q of [0,1,2].map(bank[k])){
    assert.doesNotMatch(JSON.stringify(q),/NaN|undefined|Infinity/);
    assert.equal(q.methods.length,3);
    assert.equal(new Set(q.methods.map(([text])=>text)).size,3);
    assert(q.methods.every(([text,why])=>text.length>6&&why.length>12));
    verifyDrawing(q.figure,solve(k,q));
  }
});
