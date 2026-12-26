'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/applied-transfer.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');
const lessons = require('../ege-profil/start/applied-data.js');
const kinds = {
  aHeat:'heat', aPower:'power', aPressure:'pressure', aBrake:'braking',
  aDecay:'decay', aVoltage:'voltage-limit', aMotion:'motion', aJoint:'joint-work',
  aProduction:'production', aMissing:'missing-worker', aMix:'mixture',
  aDilute:'dilution', aCompare:'two-mixtures'
};
const source = lessons.filter(l => ['applied-formula','applied-formula-limit','applied-motion',
  'applied-work','applied-mixture'].includes(l.id)).flatMap(l => l.tasks);

function near(x,y) {
  assert.ok(Number.isFinite(x) && Number.isFinite(y) && Math.abs(x-y) < 1e-10, `${x} ≠ ${y}`);
}
function integerAnswers(test, limit=500) {
  return Array.from({length:limit}, (_,i)=>i+1).filter(test);
}
function unique(test, limit) {
  const values = integerAnswers(test,limit);
  assert.equal(values.length,1, JSON.stringify(values));
  return values[0];
}
function fraction(x) {
  for (let d=1;d<=1000;d++) {
    const n = Math.round(x*d);
    if (n/d===x) return n+'/'+d;
  }
  assert.fail('Unexpected answer format: '+x);
}

// Rebuild the models from the printed questions only. For the quadratic
// problems enumerate positive physical solutions before testing any keys.
const check = {
  aHeat([mass,from,to,c,one,k]) {
    assert.equal(one,1); assert.equal(k,1000);
    const energy = (mass/1000*c*to) - (mass/1000*c*from);
    return [[mass/1000,to-from,energy,energy/k],energy,'кДж'];
  },
  aPower([voltage,r]) {
    const current = voltage/r;
    return [[voltage**2,current*voltage],current,'Вт'];
  },
  aPressure([h,p0,rho,g,one,k]) {
    assert.equal(one,1); assert.equal(k,1000);
    const extra = rho/k*g*h;
    return [[k*extra,k*extra+p0,extra+p0/k],extra,'кПа'];
  },
  aBrake(numbers, prompt) {
    const [v,a,speed] = numbers, k = numbers.length===4?1:numbers[3];
    assert.match(prompt,/до остановки/);
    assert.equal(speed,v); assert.equal(2*k,a);
    const solutions = integerAnswers(t=>speed*t-k*t*t===numbers.at(-1));
    assert.equal(solutions.length,2);
    const [early,late] = solutions;
    const stop = unique(t=>v-a*t===0);
    assert.ok(early<stop && late>stop);
    assert.ok(v-a*early>0 && v-a*late<0);
    return [[stop,(late-early)**2,late-early,early],late,'с'];
  },
  aDecay([period,k,start,end],prompt) {
    assert.equal(k,period);
    assert.match(prompt,/log₂\(A\/B\)/);
    const count = unique(n=>start/2**n===end,20);
    const unit = /вдвое за \d+ (с|мин|ч)\./.exec(prompt)[1];
    return [[start/end,count,count*period],start*period/end,unit];
  },
  aVoltage([max,r,zero]) {
    assert.equal(zero,0);
    const v = unique(x=>x*x/r<=max && (x+1)**2/r>max);
    assert.equal(v*v/r,max);
    return [[v*v,v],v*v,'В'];
  },
  aMotion([s,d,minutes],prompt) {
    const slow = unique(x=>60*s*d===minutes*x*(x+d));
    const fast = slow+d;
    near(60*(s/slow-s/fast),minutes);
    const faster = prompt.includes('большую скорость');
    assert.notEqual(faster,prompt.includes('меньшую скорость'));
    return [[minutes/60,slow*fast,slow+fast,faster?fast:slow],faster?slow:fast,'км/ч'];
  },
  aJoint([a,b],prompt) {
    const t = unique(x=>x*b+x*a===a*b);
    return [[1/a,1/t,t],a+b,prompt.includes('минут')?'мин':'ч'];
  },
  aProduction([amount,d,gap],prompt) {
    const slow = unique(x=>Math.abs(amount/x-amount/(x+d)-gap)<1e-10);
    const fast = slow+d;
    return [[slow*fast,slow+fast,slow],fast,prompt.includes('минуту')?'шт./мин':'шт./ч'];
  },
  aMissing([t,a],prompt) {
    const b = unique(x=>a*x===t*x+2*t*a)/2;
    near(t/a+t/b,1);
    return [[1/t,1/b,b],a-t,prompt.includes('минут')?'мин':'ч'];
  },
  aMix([a,b,m,p],prompt) {
    const low = unique(x=>a*x+b*(m-x)===m*p,m-1);
    const diff = (b-a)/100;
    return [[diff*low,diff,low],m-low,prompt.includes('килограммов')?'кг':'г'];
  },
  aDilute([m,a,b],prompt) {
    const added = unique(x=>a*m===b*(m+x));
    return [[b*(m+added)/100,m+added,added],m+added,prompt.includes('килограммов')?'кг':'г'];
  },
  aCompare([a,b,m,p,m2,rich,q,target],prompt) {
    assert.equal(m,m2);
    assert.equal(target,a);
    // Find both masses directly by checking the two printed experiments.
    const pairs = [];
    for (let x=1;x<=150;x++) for (let y=1;y<=150;y++) {
      const solute = a*x+b*y, all = x+y+m;
      if (solute===p*all && solute+rich*m===q*all) pairs.push([x,y]);
    }
    assert.equal(pairs.length,1);
    const [[x,y]] = pairs, total = x+y+m;
    return [[(q-p)*total/100,total,x+y,(a*x+b*y)/100,x],x+y,prompt.includes('килограммов')?'кг':'г'];
  }
};

test('№9 и 10 — все 13 действий в пяти основных уроках',()=>{
  assert.equal(source.length,30);
  assert.deepEqual(new Set(source.map(t=>t.meta.kind)),new Set(Object.values(kinds)));
  assert.deepEqual(Object.keys(bank).sort(),Object.keys(kinds).sort());
});
for (const [id,kind] of Object.entries(kinds)) {
  test(`№9 и 10 · ${kind} · три варианта без совпадения итогов`,()=>{
    const tasks = [0,1,2].map(n=>bank[id](n));
    assert.equal(new Set(tasks.map(q=>q.prompt)).size,3);
    assert.equal(new Set(tasks.map(q=>q.answer)).size,3);
    for (const q of tasks) {
      const numbers = q.prompt.match(/\d+(,\d+)?/g).map(s=>Number(s.replace(',','.')));
      const [steps,wrong,unit] = check[id](numbers,q.prompt);
      assert.equal(q.unit,unit);
      near(q.answer,steps.at(-1));
      near(q.mistake[0],wrong);
      assert.ok(!matches(fraction(q.mistake[0]),q.answer));
      assert.ok(!source.some(t=>t.meta.kind===kind && Math.abs(q.answer-t.answer)<1e-10));
      assert.equal(q.steps.at(-1)[2],q.answer);
      assert.equal(q.steps.length,steps.length);
      assert.ok(q.steps.slice(0,-1).every(s=>s[2]!==q.answer));
      assert.equal(q.methods.length,3);
      assert.equal(new Set(q.methods.map(m=>m[0])).size,3);
      const texts = [q.title,q.prompt,q.solution,q.mistake[1],...q.methods.flat()];
      q.steps.forEach(([question,hint,value,feedback],index)=>{
        near(steps[index],value);
        assert.ok(matches(fraction(value),value));
        texts.push(question,hint,feedback);
      });
      texts.forEach(t=>{
        assert.ok(typeof t==='string' && t.trim().length>5);
        assert.doesNotMatch(t,/undefined|NaN|Infinity|<\/?[a-z]+>|\d[.,]\d{8,}/i);
      });
    }
  });
}

test('№9–10 · one number can arise from different mistakes', () => {
  const {feedback} = require('../ege-profil/rehearsal/practice.js');
  for (const [i, distance] of [39, 84, 154].entries()) {
    const brake = bank.aBrake(i);
    assert(brake.title.includes(distance + ' м'));
    assert.doesNotMatch(brake.title, /время до остановки/i);
    assert.match(feedback(bank.aHeat(i), String(bank.aHeat(i).mistake[0])).message, /килограммах.*килоджоулей/);
  }
  for (const i of [0, 1]) {
    // (U/R)² and 2U/R both give 4.
    const msg = feedback(bank.aPower(i), '4').message;
    assert.match(msg, /напряжение само на себя.*сопротивление/);
    assert.doesNotMatch(msg, /квадрат отношения/);
  }
  // 12/2 hours and the faster traveller's 6 km/h have the same number.
  assert.match(feedback(bank.aMotion(1), '6').message, /часах.*скорость первого/);
  // 12 − 8 = 8 / 2. A numeric submission alone cannot distinguish the two.
  const msg = feedback(bank.aMissing(2), '4').message;
  assert.doesNotMatch(msg, /ты вычел/i);
  assert.match(msg, /доли работы.*производительности/);
});
