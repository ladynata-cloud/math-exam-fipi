'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/analysis-transfer.js');
const numbers = s => s.replaceAll('−','-').replace(/([+-]) /g,'$1').match(/-?\d+(?:,\d+)?/g).map(n=>Number(n.replace(',','.')));
function close(actual, expected) {
  assert.ok(Math.abs(actual-expected)<1e-6, actual+' differs from '+expected);
}
function verify(q, values) {
  assert.deepEqual(q.steps.map(s=>s[2]),values,q.prompt);
  assert.equal(q.answer,values.at(-1));
  assert.notEqual(q.mistake[0],q.answer);
  for(const [prompt,hint,,explanation] of q.steps) {
    for(const text of [prompt,hint,explanation]) assert.ok(text && !/undefined|NaN|Infinity/.test(text));
  }
}
function graph(q, f, marks, tangent, centerX=0) {
  const origin=156-25*centerX;
  const circles = [...q.figure.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)];
  assert.deepEqual(circles.map(([,x,y])=>[(Number(x)-origin)/25,(119-Number(y))/17]),marks);
  for (const [x,y] of marks) {
    assert.ok(Math.abs(x-centerX)<=5 && Math.abs(y)<=5);
    close((tangent || f)(x),y);
  }
  const lines=[...q.figure.matchAll(/<path d="([^"]+)" fill="none" stroke="#(006966|a1390d)" stroke-width="2[.]/g)];
  assert.equal(lines.length,tangent?2:1);
  for(const [,d,color] of lines) {
    const samples=[...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)];
    assert.ok(samples.length>20);
    for(const [,x,y] of samples) {
      const value = (color==='006966'?f:tangent)((Number(x)-origin)/25);
      assert.ok(Math.abs((119-Number(y))/17-value)<0.00031);
    }
  }
}

test('№8 и №11 · наклон прямой, точки и касание на рисунке',()=>{
  for (let i=0;i<3;i++) {
    for (const key of ['anLine','anSlope']) {
      const q=bank[key](i);
      const [x,y,u,v]=numbers(q.prompt.split('A(')[1]);
      const k=(v-y)/(u-x), line=t=>y+k*(t-x);
      if (key==='anLine') {
        verify(q,[u-x,v-y,k,line(3)]);
        assert.equal(new Set(q.steps.map(s=>s[2])).size,4,'distinguish Δx, Δy, slope and requested ordinate');
        assert(q.solution.includes('/('+u+' − (−1))'));
        assert(q.solution.includes(v.toString().replace('-','−').replace('.',',')+' + '+(3-u)+' · '));
        graph(q,line,[[x,y],[u,v]]);
      } else {
        const f=t=>line(t)+0.65*t*t;
        verify(q,[u-x,v-y,k]);
        close((f(0.001)-f(-0.001))/0.002,k);
        graph(q,f,[[x,y],[u,v]],line);
      }
    }
  }
});
test('№8 · производные, знаки и допустимость точки',()=>{
  for(let i=0;i<3;i++) {
    for(const [key,n] of [['anQuadratic',2],['anCubic',3]]) {
      const q=bank[key](i);
      const [a,b,c,x]=numbers(q.prompt.replace('− x','− 1x').replace('+ x','+ 1x'));
      verify(q,[a*n,a*n*x**(n-1)+b]);
      const f=t=>a*t**n+b*t+c;
      close((f(x+1e-5)-f(x-1e-5))/2e-5,q.answer);
    }
    for(const [key,f,intermediate] of [
      ['anExp', Math.exp,()=>1], ['anLog',Math.log,x=>1/x],
      ['anRoot',Math.sqrt,x=>2*Math.sqrt(x)], ['anReciprocal',x=>1/x,x=>x*x]
    ]) {
      const q=bank[key](i), parsed=numbers(q.prompt);
      const a=parsed[0],x=parsed.at(-1);
      assert.ok(Number.isFinite(f(x)));
      close(q.answer,a*(f(x+1e-5)-f(x-1e-5))/2e-5);
      verify(q,[intermediate(x),q.answer]);
    }
  }
});
test('№8 · геометрическая площадь и приращение первообразной',()=>{
  for(let i=0;i<3;i++){
    for(const key of ['anArea','anSplit']) {
      const q=bank[key](i), parsed=numbers(q.prompt);
      const [a,b]=parsed.slice(-2), c=parsed.length===3?parsed[0]:0;
      const f=x=>x+c;
      let area=0;
      for(let x=a;x<b;x++) area+=Math.abs(f(x+0.5));
      if(key==='anArea') {
        const total=f(a)+f(b);
        const mean = i===0;
        assert.match(q.steps[0][0],mean ? /среднее арифметическое/ : /сумму длин/);
        verify(q,[mean ? total/2 : total,area]);
        assert.notEqual(q.steps[0][2],area);
      } else verify(q,[-c||0,f(a)**2/2,area]);
      graph(q,f,[[a,f(a)],[b,f(b)]]);
      assert.equal(q.figure.match(/<polygon/g).length,key==='anArea'?1:2);
      assert.equal(q.figure.match(/stroke-width="1.5" fill="none"/g).length,2);
    }
    const q=bank.anPrimitive(i), [m,c,a,initial,b]=numbers(q.prompt);
    const delta=(m*(a+b)/2+c)*(b-a);
    verify(q,[delta,initial+delta]);
  }
});
test('№11 · восстановление функций из напечатанных данных и проверка кривых',()=>{
  for(let i=0;i<3;i++){
    const {feedback}=require('../ege-profil/rehearsal/practice.js');
    for (const original of [true,false]) {
      const q=bank.anParabola(i,original);
      const [shift,v,x,y,t]=numbers(q.prompt);
      const dx=x+shift, u=t+shift;
      const a=(y-v)/dx**2, f=z=>a*(z+shift)**2+v;
      verify(q,[a,f(t)]);
      graph(q,f,[[-shift,v],[x,y]]);
      assert.equal(q.answer,[6,-5,5][i]);
      assert.equal(a,[2,-2,1][i]);
      if(original){assert.equal(dx,1);continue;}
      assert.notEqual(Math.abs(dx),1);
      assert.notEqual(Math.abs(dx),Math.abs(u));
      assert.notEqual(y,q.answer);
      for(const guess of [(y-v)/dx*u**2+v,(y-v)/dx*u+v,a*u+v]){
        assert.notEqual(guess,q.answer);
        for(const step of [-1,1]) {
          const cue=feedback(q,String(guess),step);
          assert.ok(cue.help);
          assert.match(cue.message,/разность абсцисс на саму себя/);
        }
      }
      assert.equal(feedback(q,String(f(t))),null);
    }
    for(const [key,original] of [['anBaseExp',false],['anBaseLog',false],['anBaseLog',true]]) {
      const task=bank[key](i,original);
      const [u,w,target]=numbers(task.prompt.split('A(')[1]);
      const [offset]=numbers(task.prompt);
      const log=key==='anBaseLog';
      const base=log?u**(1/(w-offset)):(w-offset)**(1/u);
      const curve=z=>(log?Math.log(z)/Math.log(base):base**z)+offset;
      assert.ok(base>0 && base!==1 && (!log || (target>0 && base>1)));
      close(curve(target),task.answer);
      verify(task,[base,task.answer]);
      const inverse=log && i===0 && !original;
      graph(task,curve,[[u,w]],null,inverse?4:0);
      if(log && i===0) {
        assert.deepEqual([u,w,target,base,task.answer],inverse?[0.5,0,8,2,4]:[4,3,8,2,4]);
        if(inverse) {
          assert.match(task.steps[0][1],/обратное число/);
          assert.match(task.solution,/0 − 1 = −1/);
          assert.notEqual(u,task.answer);
          // The grid, axis and curve use the same origin. x = 8 is in view.
          assert.match(task.figure,/<line x1="56" x2="56" y1="204" y2="23"/);
          assert.match(task.figure,/M56 18l/);
          assert.match(task.figure,/<text x="256" y="224" [^>]+>8<\/text>/);
          assert.match(task.figure,/L256 51L/);
        }
      } else if(log && i===1) {
        assert.deepEqual([u,w,target,base,task.answer],original?[2.25,1,1.5,1.5,0]:[2.25,-1,3.375,1.5,0]);
        if(!original) {
          assert.notEqual(target/base+offset,task.answer);
          assert.equal(task.mistake[0],3);
          assert.equal(task.recovery.trap[0],-3);
          assert.match(task.solution,/−1 − [(]−3[)] = 2/);
          assert.match(task.solution,/2,25 · 1,5 = 3,375/);
        }
      } else if(log) assert.deepEqual(task,bank[key](i));
    }
  }
});
