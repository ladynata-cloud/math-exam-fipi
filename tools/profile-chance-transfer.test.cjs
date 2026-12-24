'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../ege-profil/rehearsal/chance-transfer.js');
const {matches} = require('../ege-profil/rehearsal/practice.js');
const source = require('../ege-profil/start/probability-data.js');

function numeric(text) {
  return text.match(/\d+(,\d+)?/g).map(s=>Number(s.replace(',','.')));
}
function count(q) {
  const [a,b,c,d] = numeric(q.prompt);
  if (q.prompt.includes('переплёте')) return [[a+b,a/(a+b)],b/(a+b)];
  if (q.prompt.includes('делится')) {
    const pool = Array.from({length:b-a+1},(_,i)=>a+i);
    const valid = pool.filter(n=>n%c===0);
    assert.equal(valid.at(-1),b);
    return [[valid.length,valid.length/pool.length],(valid.length-1)/pool.length];
  }
  assert.match(q.prompt,/заднюю часть/);
  const rows = [...Array(a).fill(b), ...Array(c).fill(d)];
  const seats = rows.flatMap((size,j)=>Array(size).fill(j>=a));
  const rear = seats.filter(Boolean).length;
  return [[rear,seats.length,rear/seats.length],c/(a+c)];
}
function exact(q) {
  const [n,p] = numeric(q.prompt);
  const k = {одного:1, два:2, три:3}[/ровно (одного|два|три) /.exec(q.prompt)[1]];
  assert.match(q.prompt,/независим/i);
  // Enumerate all equally likely sequences of n digits. One decimal digit
  // represents the random outcome of one independent trial.
  const space = 10**n;
  const patterns = new Map();
  for (let t=0;t<space;t++) {
    const seq = Array.from(String(t).padStart(n,'0'),v=>Number(v)<p*10?'У':'Н').join('');
    if (seq.split('У').length-1===k) patterns.set(seq,(patterns.get(seq)||0)+1);
  }
  const elected = q.steps[1][0].match(/[УН]{3,}/)[0];
  const probability = patterns.get(elected)/space;
  assert.deepEqual(new Set(q.solution.match(/[УН]{3,}/g)),new Set(patterns.keys()));
  const good = [...patterns.values()].reduce((s,x)=>s+x,0);
  return [[(10-p*10)/10,probability,patterns.size,good/space],probability];
}
function given(q) {
  const [all,b,c,d] = numeric(q.prompt);
  if (q.prompt.includes('школьник')) return [[b,c/b],c/all];
  if (q.prompt.includes('научная')) return [[all-b,c/(all-b)],c/all];
  assert.match(q.prompt,/билет.*он куплен онлайн/);
  assert.ok(c<=b && d<=all-b);
  const tickets = [
    ...Array.from({length:b},(_,i)=>({morning:true,online:i<c})),
    ...Array.from({length:all-b},(_,i)=>({morning:false,online:i<d}))
  ];
  const online = tickets.filter(t=>t.online);
  return [[online.length,online.filter(t=>t.morning).length/online.length],c/b];
}
function draw(q) {
  const [size,marked] = numeric(q.prompt);
  assert.match(q.prompt,/наугад/);
  assert.ok(size>marked && marked>1);
  // Restrict ordered pairs of distinct objects to the known first outcome.
  const pairs = [];
  for (let first=0;first<size;first++)
    for (let second=0;second<size;second++)
      if (first!==second) pairs.push({first,second});
  const possible = pairs.filter(t=>t.first<marked);
  const favourable = possible.filter(t=>t.second<marked);
  const remaining = possible.filter(t=>t.first===0).length;
  const targets = favourable.filter(t=>t.first===0).length;
  const steps = [remaining,targets,favourable.length/possible.length];
  if (q.prompt.includes('карточек')) {
    assert.match(q.prompt,/карточку со звездой уже отложили/);
    return [steps,marked/remaining];
  }
  if (q.prompt.includes('марка')) {
    assert.match(q.prompt,/наклеили в альбом.*оказалась птица/);
    return [steps,favourable.length/pairs.length];
  }
  assert.match(q.prompt,/выбрали заявку по физике и убрали/);
  return [steps,targets/size];
}
function total(q) {
  const probabilities = numeric(q.prompt);
  assert.equal(probabilities.length,3);
  const [p,a,b] = probabilities.map(n=>Math.round(100*n));
  assert.deepEqual([p,a,b].map(n=>n/100),probabilities);
  assert.ok(p>0 && p<100 && p!==50 && a!==b);
  // A pair of equiprobable draws picks a branch, then the outcome within it.
  // Simulate equally frequent branches separately to check the false mean.
  let other=0, left=0, right=0, balanced=0;
  for (let i=0;i<100;i++) for (let j=0;j<100;j++) {
    if (i>=p) other++;
    if (i<p && j<a) left++;
    if (i>=p && j<b) right++;
    if (j<(i<50?a:b)) balanced++;
  }
  const steps = [other,left,right,left+right].map(n=>n/10000);
  assert.ok(steps.at(-1)>Math.min(a,b)/100 && steps.at(-1)<Math.max(a,b)/100);
  assert.deepEqual(numeric(q.solution),[
    p/100,1,p/100,steps[0],p/100,a/100,steps[1],steps[0],b/100,steps[2],...steps.slice(1)
  ]);
  if (q.prompt.includes('Фильтр')) return [steps,left/10000];
  if (q.prompt.includes('дождя')) return [steps,balanced/10000];
  assert.match(q.prompt,/поездом.*самолётом/);
  return [steps,right/10000];
}
const groups = {
  pCount:['prob-count', count],
  pExact:['prob-exact', exact],
  pGiven:['prob-conditional', given],
  pDraw:['prob-conditional', draw],
  pTotal:['prob-conditional', total]
};

for (const [key,[lesson,model]] of Object.entries(groups)) {
  test(`№4–5 · ${key} · исходы, переходы и типичные ошибки`,()=>{
    const initial = source.find(l=>l.id===lesson).tasks;
    const rows = [0,1,2].map(n=>bank[key](n));
    assert.equal(new Set(rows.map(t=>t.prompt)).size,3);
    assert.equal(new Set(rows.map(t=>t.answer)).size,3);
    for (const q of rows) {
      const [expect,wrong] = model(q);
      assert.ok(!initial.some(t=>Math.abs(t.answer-q.answer)<1e-10));
      assert.deepEqual(q.steps.map(s=>s[2]),expect);
      assert.equal(q.mistake[0],wrong);
      assert.equal(q.answer,expect.at(-1));
      assert.ok(q.answer>0 && q.answer<1 && wrong>0 && wrong<1);
      assert.ok(wrong!==q.answer);
      assert.ok(matches(String(q.answer).replace('.',','),q.answer));
      assert.ok(!matches(String(q.answer+1e-6),q.answer));
      assert.equal(q.methods.length,3);
      assert.equal(new Set(q.methods.map(([label])=>label)).size,3);
      const texts = [q.title,q.prompt,q.solution,q.mistake[1],...q.methods.flat()];
      for (const [step,hint,answer,why] of q.steps) {
        assert.ok(matches(String(answer),answer));
        texts.push(step,hint,why);
      }
      for (const s of texts) {
        assert.ok(s.trim());
        assert.doesNotMatch(s,/undefined|NaN|Infinity|\d[.,]\d{8,}/);
      }
    }
  });
}
