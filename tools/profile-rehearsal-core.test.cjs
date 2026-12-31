'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const bank = require('../ege-profil/rehearsal/core.js');

// Read the actual numbers the learner sees. Compute the steps and the
// diagnosed wrong answer from those numbers, independently of the generator.
function values(prompt) {
  const normal = prompt.replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c));
  return normal.match(/\d+(?:,\d+)?/g).map(s => Number(s.replace(',', '.')));
}

const checks = {
  '4'([n,red,blue]) {
    const white = n - (red + blue);
    return [[white,1-(red+blue)/n], 1-white/n];
  },
  '5'([p,q]) {
    let first=0, second=0, both=0;
    for (let a=0;a<10;a++) for (let b=0;b<10;b++) {
      const hitA = a < p*10, hitB = b < q*10;
      if (hitA && hitB) both++;
      else if (hitA) first++;
      else if (hitB) second++;
    }
    return [[first/100,second/100,(first+second)/100], both/100];
  },
  '6'([base,offset,power]) {
    const x = Array.from({length:100}, (_,i)=>i+offset+1)
      .find(x => Math.abs(Math.log(x-offset)/Math.log(base) - power) < 1e-10);
    return [[x-offset,x], x-offset];
  },
  '7'([a,b,c]) {
    const answer = Math.sqrt(a*c) - Math.sqrt(b*c);
    return [[Math.sqrt(a/c),answer/c,answer], answer/c];
  },
  '8'([at,x,y,u,v,arg]) {
    assert.equal(at,x);
    assert.equal(arg,x);
    return [[v-y,(y-v)/(x-u)], y];
  },
  '9'([intensity,light]) {
    const r = Array.from({length:100},(_,i)=>i+1).find(r=>intensity/(r*r)===light);
    return [[r*r,r], r*r];
  },
  '10'([total,a,b]) {
    const time = a*b/(a+b);
    return [[total/a,total/time,time], a+b];
  },
  '11'([a,y,b,z,x]) {
    const slope = (y-z)/(a-b);
    const intercept = (b*y-a*z)/(b-a);
    assert.notEqual(intercept,0);
    const value = slope*x+intercept;
    return [[slope,value-y,value], value-intercept];
  },
  '12'([h,c,a,b]) {
    assert.ok(a < h && h < b);
    const points = Array.from({length:b-a+1},(_,i)=>a+i);
    const calc = x => x*x-2*h*x+h*h+c;
    assert.notEqual(calc(a),calc(b));
    const max = Math.max(...points.map(calc));
    return [[h,points.find(x=>calc(x)===max),max], Math.min(...points.map(calc))];
  },
  '16'([principal,n,percent,shares]) {
    assert.equal(shares,n);
    const part = principal/shares;
    let balance=principal, paid=0, bases=0;
    for (let year=1;year<=n;year++) {
      bases += balance;
      const interest = balance*percent/100;
      paid += part+interest;
      balance -= part;
    }
    assert.equal(balance,0);
    return [[part,bases,paid-principal,paid], n*(part+principal*percent/100)];
  },
  random([cost,first,p,second]) {
    const net = (first-cost)*p + (second-cost)*(1-p);
    return [[1-p,net+cost,net], net+cost];
  },
  opt([length]) {
    // The vertex is integral for the given lengths, so a finite scan suffices.
    assert.equal(length%4,0);
    const areas = Array.from({length:length/2},(_,x)=>x*(length-x-x));
    const area = Math.max(...areas), width = areas.indexOf(area);
    return [[width,area/width,area], (length/4)**2];
  },
  period([room,initial,delta,time]) {
    assert.equal(time%delta,0);
    let temp=initial, periods=0;
    for (let t=0;t<time;t+=delta) {
      temp = (room+temp)/2;
      periods++;
    }
    return [[periods,temp-room,temp], temp-room];
  },
  integral([k,c,linear,a,b]) {
    assert.equal(k,2);
    assert.equal(linear,c);
    // Independent geometric check using heights of the trapezoid.
    const f = x=>k*x+c;
    const area = (x,y)=>(y-x)*(f(x)+f(y))/2;
    return [[area(0,a),area(0,b),area(a,b)], area(0,b)];
  },
  deposit([initial,r,extra]) {
    const year = balance=>balance + balance*r/100;
    const first = year(initial), next = first+extra;
    return [[first,next,year(next)], year(first)+extra];
  }
};

function near(actual,expected) {
  assert.ok(Number.isFinite(actual));
  assert.ok(Math.abs(actual-expected)<1e-9,`${actual} ≠ ${expected}`);
}

function text(value) {
  assert.equal(typeof value,'string');
  assert.ok(value.trim());
  assert.doesNotMatch(value,/undefined|NaN|Infinity|<\/?[a-z]+>/i);
}

test('Полный набор тем первой части, экономики и дополнительных уроков',()=>{
  assert.deepEqual(Object.keys(bank).sort(),Object.keys(checks).sort());
});

for (const [id,check] of Object.entries(checks)) {
  test(`Тема ${id} — проверка трёх самостоятельных вариантов`,()=>{
    const rows = [0,1,2].map(i=>bank[id](i));
    assert.equal(new Set(rows.map(t=>t.prompt)).size,3);
    assert.equal(new Set(rows.map(t=>t.answer)).size,3);
    for (const t of rows) {
      [t.title,t.prompt,t.solution].forEach(text);
      assert.equal(typeof t.unit,'string');
      assert.equal(t.methods.length,3);
      assert.equal(new Set(t.methods.map(pair=>pair[0])).size,3);
      for (const method of t.methods) {
        assert.equal(method.length,2);
        method.forEach(text);
      }
      const [steps,wrong] = check(values(t.prompt));
      assert.equal(t.steps.length,steps.length);
      assert.ok(steps.length>=2);
      t.steps.forEach(([question,hint,value,feedback],index)=>{
        [question,hint,feedback].forEach(text);
        near(value,steps[index]);
      });
      assert.equal(t.steps.at(-1)[2],t.answer);
      near(t.mistake[0],wrong);
      assert.notEqual(t.answer,t.mistake[0]);
      text(t.mistake[1]);
    }
  });
}
