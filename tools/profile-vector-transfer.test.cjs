'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/vector-transfer.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');

const diff = ([a,b],[x,y])=>[a-x,b-y];
const add = ([a,b],[x,y])=>[a+x,b+y];
const mul = ([x,y],k)=>[k*x,k*y];
const dot = ([x,y],[a,b])=>x*a+y*b;
const length=v=>Math.hypot(...v);
const close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
const readFigures = (svg,re)=>Array.from(svg.matchAll(re), m=>m[1].split(' ').map(p=>p.split(',').map(Number)));

function arrows(svg) {
  assert.match(svg,/^<svg .*role="img" aria-label="[^"]+" viewBox="0 0 312 190".*<\/svg>$/);
  assert.doesNotMatch(svg,/\b(?:script|href|foreignObject|on\w+)=?/i);
  const pts=Array.from(svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g),m=>m.slice(1).map(Number));
  const heads=readFigures(svg,/<polygon points="([^"]+)"/g);
  const lines=readFigures(svg,/<polyline points="([^"]+)"[^>]+stroke-width="3"/g);
  const corners=readFigures(svg,/<g data-right-angle="true"><polyline points="([^"]+)"/g);
  const labels = Array.from(svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]+)<\/text>/g));
  assert.equal(pts.length,heads.length);
  assert.equal(pts.length,lines.length);
  assert(pts.length>0);
  for(const [,x,y,text] of labels){
    const dx=text.length*6.5;
    assert(x>=dx && +x+dx<312 && y>=16 && +y+5<190, text+' clipped');
  }
  for(const [x,y] of [...pts,...heads.flat(),...corners.flat()]) assert(x>=0&&x<=312&&y>=0&&y<=190);
  for(const [j,[tip,l,r]] of heads.entries()){
    const [tail,stop]=lines[j];
    assert.deepEqual(tail,pts[j]);
    close(length(diff(stop,mul(add(l,r),.5))),0,.002);
    const delta=diff(tip,stop), direction=diff(tip,tail);
    close(dot(delta,direction)/length(delta)/length(direction),1,.00001);
    close(length(delta),11,.002);
    close(dot(delta,diff(l,r)),0,.05);
    assert(length(direction)>20);
  }
  const vectors=pts.map((p,j)=>{
    const [x,y]=diff(heads[j][0],p);
    return [x,-y]; // Mathematical y increases upwards.
  });
  const cosine=([a,b]=vectors)=>dot(a,b)/(length(a)*length(b));
  const check=(...vs)=>{
    assert.equal(vs.length,vectors.length);
    const scale=length(vectors[0])/length(vs[0]);
    for(const [j,v] of vs.entries())close(length(diff(mul(v,scale),vectors[j])),0,.02);
  };
  function rightAngle(n) {
    assert.equal(corners.length,n);
    for(const [a,b,c] of corners){
      const o=diff(add(a,c),b);
      close(length(diff(b,a)),11,.003);
      close(length(diff(b,c)),11,.003);
      close(dot(diff(b,a),diff(b,c)),0,.05);
      const [tail]=pts, [tip]=heads[0];
      if(pts.length===2){
        close(length(diff(o,tail)),0,.003);
        for(const [p,j] of [[a,0],[c,1]]) {
          const ray=diff(heads[j][0],tail);
          close(length(diff(diff(p,tail),mul(ray,11/length(ray)))),0,.005);
        }
      } else {
        close(o[0],tip[0],.003); close(o[1],tail[1],.003);
        close(a[1],o[1],.003); close(c[0],o[0],.003);
      }
    }
  }
  return {check,cosine,vectors,rightAngle,labels:labels.map(m=>m[3])};
}

// Recover the operands from the actual Russian prompt, never from a hidden copy
// of the configuration. Validate geometry, every accepted step and the trap.
const checks={
  vShift({a,b,k,p,fig}){
    const reverse = p.endsWith('BA.');
    const [from,to] = reverse?[b,a]:[a,b];
    fig.check(diff(to,from));
    assert.deepEqual(fig.labels,reverse?['B','A']:['A','B']);
    return [[to[k],to[k]-from[k]],from[k]-to[k]];
  },
  vEnd({a,b,k,fig}){
    fig.check(b);
    return [[b[k],a[k]+b[k]],a[k]-b[k]];
  },
  vStart({a,b,k,fig}){
    fig.check(b);
    return [[b[k],a[k]-b[k]],a[k]+b[k]];
  },
  vMove({a,b,c,k,fig}){
    const offset=diff(b,a);
    fig.check(offset,offset);
    return [[offset[k],b[k]+(c[k]-a[k])],c[k]-offset[k]];
  },
  vLength({a,fig}){
    fig.check(a);
    fig.rightAngle(a.includes(0)?0:1);
    return [[dot(a,a),length(a)],dot(a,a)];
  },
  vDistance({a,b,fig}){
    const shift=diff(b,a), sq=dot(a,a)+dot(b,b)-2*dot(a,b);
    fig.check(shift);
    fig.rightAngle(1);
    return [[...shift,sq,length(shift)],sq];
  },
  vMissing({p,nums:[y,l],fig}){
    const n=(l-y)*(l+y), x=Math.sqrt(n)*(p.includes('x > 0')?1:-1);
    close(length([x,y]),l);
    fig.check([x,y]);
    fig.rightAngle(1);
    return [[n,x],-x];
  },
  vStretch({nums:[n,k],fig}){
    const [a,b]=fig.vectors;
    close(fig.cosine(),-1,.0001);
    close(length(b)/length(a),Math.abs(k),.001);
    return [[Math.abs(k),length([n*k,0])],n*k];
  },
  vSum({a,b,k,fig}){
    fig.check(a,b);
    return [[a[k],b[k],add(a,b)[k]],a[k]-b[k]];
  },
  vDiff({a,b,k,fig}){
    fig.check(a,b);
    return [[a[k],b[k],diff(a,b)[k]],a[k]+b[k]];
  },
  vEquation({a,b:c,k,fig}){
    fig.check(a,c);
    const b=diff(c,a);
    assert.deepEqual(add(a,b),c);
    return [[a[k],c[k],b[k]],-b[k]];
  },
  vScale({a,k,nums:[,,m],fig}){
    fig.check(a,mul(a,m));
    return [[a[k],m*a[k]],-m*a[k]];
  },
  vLinear({a,b,k,p,nums:[,,,,m,n],fig}){
    assert.match(p,/\d+a − \d+b\./);
    fig.check(a,b);
    return [[m*a[k],n*b[k],diff(mul(a,m),mul(b,n))[k]],add(mul(a,m),mul(b,n))[k]];
  },
  vNormDiff({a,b,fig}){
    const sq=dot(a,a)+dot(b,b)-2*dot(a,b);
    fig.check(a,b);
    return [[...diff(a,b),Math.sqrt(sq)],sq];
  },
  vPerp({a,nums:[u,v,m],fig}){
    // b is a multiple of the quarter-turn of a.
    const b=mul([-v,u],m/u);
    close(dot(a,b),0);
    fig.check(a,b); fig.rightAngle(1);
    return [[v*m,u*b[0],b[0]],-b[0]];
  },
  vDot({a,b,fig}){
    fig.check(a,b);
    const x=a[0]*b[0],y=a[1]*b[1];
    close(fig.cosine()*length(a)*length(b),dot(a,b),.003);
    return [[x,y,dot(a,b)],x-y];
  },
  vSelf({a,fig}){
    fig.check(a);
    return [[a[0]**2,a[1]**2,length(a)**2],length(a)];
  },
  vAngle({nums:[a,b,angle],fig}){
    const c=Math.cos(angle*Math.PI/180);
    close(fig.cosine(),c,.00005);
    close(length(fig.vectors[0])/length(fig.vectors[1]),a/b,.00005);
    return [[a*b,c,a*b*c],a*b];
  },
  vCos({nums:[a,b,d],fig}){
    const c=d/(a*b);
    assert(Math.abs(c)<1);
    close(fig.cosine(),c,.00005);
    close(length(fig.vectors[0])/length(fig.vectors[1]),a/b,.00005);
    return [[a*b,c],-c];
  }
};
assert.deepEqual(Object.keys(bank).sort(),Object.keys(checks).sort());
for(const [key,verify] of Object.entries(checks)){
  test('№2 · '+key+' · условия, рисунки и разбор ошибок',()=>{
    const tasks=[0,1,2].map(bank[key]);
    for(const f of ['prompt','answer','figure']) assert.equal(new Set(tasks.map(q=>q[f])).size,3);
    for(const q of tasks){
      assert.doesNotMatch(JSON.stringify(q),/NaN|undefined|Infinity/);
      const fig=arrows(q.figure);
      if(!['vLength','vDistance','vMissing','vPerp'].includes(key))fig.rightAngle(0);
      const p=q.prompt;
      const coords=Array.from(p.replaceAll('−','-').matchAll(/\((-?\d+); (-?\d+)\)/g),r=>r.slice(1).map(Number));
      const [a,b,c]=coords;
      const nums=p.replaceAll('−','-').match(/-?\d+/g).map(Number);
      const k=/(первую|абсциссу)/.test(p)?0:/(вторую|ординату)/.test(p)?1:null;
      const [steps,trap]=verify({a,b,c,nums,k,p,fig});
      assert.equal(q.methods.length,3);
      assert.equal(new Set(q.methods.map(m=>m[0])).size,3);
      assert(q.methods.every(([s,d])=>s.length>7&&d.length>15));
      assert.equal(steps.length,q.steps.length);
      for(const [j,[prompt,hint,x,worked]] of q.steps.entries()){
        close(x,steps[j]);
        assert(prompt.length>5&&hint.length>15&&worked.length>4);
        assert(matches(String(x).replace('.',','),x));
        if(j<steps.length-1)assert.notEqual(x,q.answer);
      }
      close(q.answer,steps.at(-1)); close(q.mistake[0],trap);
      assert(q.mistake[1].length>15&&q.solution.length>20);
      assert(matches(String(q.answer),q.answer));
      assert(!matches(String(q.mistake[0]),q.answer));
    }
  });
}
