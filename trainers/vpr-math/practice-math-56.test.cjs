'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const groups = require('./practice-data.js');
const {lessons} = require('./content/full_data.json');

// Recompute the short retries from their own text. Numbers written in words
// (e.g. "четыре дня") are constants in the corresponding expressions below.
// Keep all fractions and scaled decimals exact, including mixed answers.
function gcd(a, b) {
  return b ? gcd(b, a % b) : Math.abs(a);
}
function ratio(n, d) {
  assert.ok(Number.isSafeInteger(n) && Number.isSafeInteger(d) && d > 0);
  const g = gcd(n, d);
  return g === d ? n / d : (n / g) + '/' + (d / g);
}
function scaled(value, places) {
  const [whole, fraction=''] = String(value).split('.');
  assert.ok(fraction.length <= places);
  return Number(whole + fraction.padEnd(places, '0'));
}
function exact(v) {
  if (Array.isArray(v)) return v.map(exact);
  if (typeof v === 'number') {
    const places = (String(v).split('.')[1] || '').length;
    return ratio(scaled(v, places), 10 ** places);
  }
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(v);
  assert.ok(m, 'Invalid fraction ' + v);
  const [, whole='0', n, d] = m;
  return ratio(Number(whole) * Number(d) + Number(n), Number(d));
}
const tenths = n => scaled(n, 1);
const cents = n => scaled(n, 2);
const minutes = (h, m) => 60*h + m;
const divmod = (n, d) => [Math.floor(n/d), n % d];
const range = (start, end) => Array.from({length: end-start+1}, (_,i) => start+i);
const sum = values => values.reduce((a,b) => a+b, 0);
function only(values) {
  assert.equal(values.length, 1, 'Expected one possible solution');
  return values[0];
}
function maxGroups(...sizes) {
  return Math.max(...range(1,Math.min(...sizes)).filter(n => sizes.every(s => s % n === 0)));
}
function quotientByDigits(n, d) {
  assert.equal(sum(String(n).split('').map(Number)) % d, 0);
  return only(range(1,n).filter(x => d*x === n));
}
function tripDuration(h1,m1,h2,m2,h3,m3,h4,m4,deadlineH,deadlineM) {
  const routes = [[minutes(h1,m1),minutes(h2,m2)], [minutes(h3,m3),minutes(h4,m4)]];
  const durations = routes.map(([start,end]) => end-start);
  assert.notEqual(durations[0],durations[1], 'Selection of the bus must matter');
  const [start,end] = only(routes.filter(([,arrival]) => arrival < minutes(deadlineH,deadlineM)));
  return end-start;
}

const solve = {
  'g5-natural': {
    1: (a,b,c) => a+b-c,
    2: (a,b) => a*b,
    3: (factor,total) => total/factor,
    4: (n,cost,paid) => paid-n*cost,
    5: (rows,seats,used) => rows*seats-used,
    6: divmod
  },
  'g5-order': {
    1: (a,b,c) => (a+b)/c,
    2: (a,b,c) => a-b*c,
    3: (a,b,c,d) => a-(b+c)/d,
    4: (a,b,c,d) => (a/b+c)*d,
    5: (a,b,c,d,e) => a/(b+c)+d*e,
    6: (a,b,c,d) => a-b*(c+d)
  },
  'g5-fractions': {
    2: (a,b,c,d) => ratio(a*d+b*c,b*d),
    3: (a,b,c,d) => ratio(a*d-b*c,b*d),
    4: (a,b,c,d) => ratio(Math.max(a*d,b*c),b*d),
    6: (w,a,b,c,d) => ratio((w*b+a)*d-b*c,b*d)
  },
  'g5-decimals': {
    2: (a,b) => ratio(cents(a)-cents(b),100),
    3: (a,b) => ratio(Math.max(cents(a),cents(b)),100),
    4: a => ratio(Math.floor((scaled(a,3)+50)/100),10),
    6: (a,b) => ratio(2*cents(a)-cents(b),100)
  },
  'g5-parts': {
    3: distance => distance*5/3,
    4: (n,d,read) => read*(d-n)/n,
    5: (all,a,b,c,d) => all*(b-a)*(d-c)/(b*d),
    6: (part,a,b) => part*5*(b-a)/(4*b)
  },
  'g5-units': {
    3: (h,m,dh,dm) => divmod(minutes(h+dh,m+dm),60),
    4: (m,cm,last) => m*100-cm-cents(last),
    5: (dm,cm) => dm*10*cm,
    6: (l,n,ml) => 1000*l-n*ml
  },
  'g5-word': {
    1: (packs,n,used) => packs*n-used,
    2: (n,diff) => 2*n+diff,
    3: (t,v,d) => t*v+d,
    4: (total,diff) => only(range(1,total).filter(n => n+n+diff === total)),
    5: (seats,n) => Math.ceil(n/seats),
    6: (total,read,days) => (total-4*read)/days
  },
  'g5-ray': {
    3: (a,b) => ratio(Math.abs(tenths(a)-tenths(b)),10),
    5: (a,right,left) => a+right-left,
    6: (a,b) => ratio(tenths(a)+tenths(b),20)
  },
  'g5-geometry': {
    1: (a,b) => [2*a+2*b,a*b],
    2: p => p*p/16,
    3: (p,l) => [p/2-l,l*p/2-l*l],
    4: (a,b,c,d) => a*b-c*d,
    5: (a,b,gap) => 2*a+2*b-gap,
    6: (tile,a,b) => {
      assert.equal(a*100%tile + b*100%tile,0);
      return 10000*a*b/(tile*tile);
    }
  },
  'g5-volume': {
    2: a => a**3,
    3: (volume,l,w) => volume/(l*w),
    4: (large,small) => large**3-small**3,
    6: (l,w,h,k) => l*w*h-l*w*k
  },
  'g5-data': {
    1: (mon,tue,wed) => mon+wed,
    2: (a,b) => a-b,
    3: (a,b,n,m) => a*n+b*m,
    4: tripDuration,
    5: (...kms) => sum(kms)/kms.length,
    6: (adult,child,money) => money-2*adult-3*child
  },
  'g5-logic': {
    1: quotientByDigits,
    2: (a,b,c,d) => only(range(a+1,b-1).filter(x => x%c===0 && x%d===0)),
    3: (...digits) => new Set(digits.flatMap(a => digits.filter(b => b!==a && a!==0).map(b => 10*a+b))).size,
    4: (a,b,total) => only(range(1,Math.floor(total/a)).flatMap(i =>
      range(1,Math.floor(total/b)).filter(j => a*i+b*j===total).map(j => [i,j]))),
    5: steps => range(1,steps).reverse()[8-1],
    6: (animals,legs) => only(range(0,animals).filter(r => 4*r+2*(animals-r)===legs))
  },
  'g6-integers': {
    1: (a,b) => a+b,
    2: (a,b) => a*b,
    3: (a,b) => a-b,
    4: (a,b,c) => a*b+c,
    5: (a,b,c) => Math.abs(a)-Math.abs(b-c),
    6: (k,a,b) => k*a+Math.abs(b)
  },
  'g6-fractions': {
    1: (a,b,c,d) => ratio(a*d+b*c,b*d),
    2: (a,b,c,d) => ratio(a*c,b*d),
    3: (a,b,c,d) => ratio(a*d,b*c),
    4: (w,a,b,c,d) => ratio((w*b+a)*d-b*c,b*d),
    5: (a,b,c,d,e,f) => ratio((a*d-b*c)*f,b*d*e),
    6: (all,a,b,c,d) => all*(b*d-a*d-b*c)/(b*d)
  },
  'g6-decimals': {
    1: (a,b) => ratio(tenths(a)*tenths(b),100),
    2: (a,b) => ratio(cents(a),cents(b)),
    3: (a,b,c) => ratio((tenths(a)-tenths(b))*cents(c),1000),
    4: (a,b,c,d) => {
      const den = tenths(b)+tenths(c);
      return ratio(100*tenths(a)+den*cents(d),den*100);
    },
    5: a => ratio(Math.floor((scaled(a,3)+5)/10),100),
    6: (a,p,b,q,paid) => ratio(10*paid-tenths(a)*p-tenths(b)*q,10)
  },
  'g6-ratio': {
    1: (red,blue,all) => all*blue/(red+blue),
    3: (map,real,cm) => ratio(tenths(cm)*real,map*1000000),
    5: (t,n) => 4*t/n,
    6: (a,b,diff) => (a+b)*diff/(b-a)
  },
  'g6-percent': {
    3: (p,part) => 100*part/p,
    4: (price,p) => price*(100-p)/100,
    5: (price,p,q) => price*(100+p)*(100-q)/10000,
    6: (n,p,q) => n*(100-p)*(100-q)/10000
  },
  'g6-equations': {
    1: (a,b) => b-a,
    2: (a,b) => b/a,
    3: (a,b,c) => (c+b)/a,
    4: (a,b,c) => c/a+b,
    5: (a,b,c,d) => (d-b)/(a-c),
    6: (pen,all) => (all-pen)/4
  },
  'g6-coordinates': {
    1: (a,b) => Math.max(a,b),
    4: (left,up,unit) => [-left*unit,up*unit],
    5: (a,b) => ratio(Math.abs(tenths(a)-tenths(b)),10),
    6: (x,y,right,down) => [x+right,y-down]
  },
  'g6-geometry': {
    1: () => 2+2, // opposite side midpoints and opposite vertices
    2: (x,y) => [-x,y],
    3: (x,y) => [-x,-y],
    4: (m,cm) => [2*cents(m)+2*cm,cents(m)*cm],
    5: (a,b,c,d) => a*b-c*d,
    6: (m,w,h) => cents(m)*w*h/1000
  },
  'g6-motion': {
    1: (h,m,v) => minutes(h,m)*v/60,
    2: (s,v) => s/v,
    3: (s,a,b) => s/(a+b),
    4: (v,t,w) => only(range(0,100).filter(x => (x+t)*v===x*w)),
    5: (v,c,s) => 2*s*v/(v*v-c*c),
    6: (a,b,total) => total/(a+b)
  },
  'g6-data': {
    1: (a,b,c) => b+c,
    4: (...scores) => {
      const minimum = scores.pop();
      return scores.filter(x => x<minimum).length;
    },
    5: (a,b,c,d,total,limit) => {
      const scores = [a,b,c,d];
      return [sum(scores)===total, scores.every(x => x>limit)].filter(Boolean).length;
    },
    6: (mean,a,b,c) => 4*mean-a-b-c
  },
  'g6-divisibility': {
    1: quotientByDigits,
    2: maxGroups,
    4: (apples,pears) => {
      const count = maxGroups(apples,pears);
      return [count,(apples+pears)/count];
    },
    6: (...candies) => sum(candies)/maxGroups(...candies)
  },
  'g6-logic': {
    1: n => n*(n-1),
    2: (before,after) => before+1+after,
    3: (n,a,b,total) => only(range(0,n).filter(k => b*k+a*(n-k)===total)),
    4: (lo,hi,d,r,m) => only(range(lo,hi).filter(x => x%d===0 && x%m===r)),
    5: (total,a,b) => a+b-total,
    6: (total,small) => only(range(1,Math.floor(small/2)).filter(pen => {
      const block = (small-2*pen)/2;
      return block>0 && 4*block+2*pen===total;
    }))
  }
};

// Map the seven original multiple-choice answers to what the new questions ask
// (e.g. number of counterexamples or true statements, not an option index).
const choiceResults = {
  'g5-fractions-4': ['3/4 > 5/8', '3/4'],
  'g5-decimals-3': ['5,08 < 5,8', 5.8],
  'g5-units-3': ['16:25', [16,25]],
  'g5-data-4': ['8:20 — 45 минут', 45],
  'g6-coordinates-1': ['−7 < −2', -2],
  'g6-data-4': ['Неверно', [12,18,9,21].filter(x => x<10).length],
  'g6-data-5': ['Только 1', 1]
};
function previous(task) {
  const {answer,options} = task.steps.at(-1);
  if (answer.kind==='choice') {
    const [label, equivalent] = choiceResults[task.id];
    assert.equal(options[answer.value],label);
    return exact(equivalent);
  }
  if (answer.kind==='tuple') return exact(answer.values);
  assert.equal(answer.kind,'number');
  // The display preserves fractions that do not terminate in base ten.
  if (answer.display?.includes('/')) return exact(answer.display);
  return exact(answer.value);
}
function given(prompt) {
  const text = prompt.replace(/(\d) (?=\d{3}(?!\d))/g,'$1').replaceAll('−','-');
  return (text.match(/-?\d+(?:,\d+)?/g) || []).map(x => Number(x.replace(',','.')));
}

const sources = lessons.filter(l => /^g[56]-/.test(l.id));
test('Grade 5 and 6 retries each have a corresponding calculation', () => {
  const keys = sources.map(l => l.id).sort();
  assert.deepEqual(Object.keys(solve).sort(),keys);
  assert.deepEqual(Object.keys(groups).filter(id => /^g[56]-/.test(id)).sort(),keys);
  assert.equal(Object.values(solve).reduce((n,obj) => n+Object.keys(obj).length,0),121);
});

for (const lesson of sources) {
  const id = lesson.id;
  test(id + ' — new prompts, exact outcomes, different from originals', () => {
    const singles = groups[id].filter(([ids]) => ids.length===1);
    assert.deepEqual(singles.map(row => row[0]).sort(),Object.keys(solve[id]).sort());
    for (const [num,,,prompt,answer,explanation] of singles) {
      const task = lesson.tasks.find(t => t.id===id+'-'+num);
      assert.ok(task && prompt && explanation,id+'-'+num);
      assert.notEqual(prompt,task.prompt);
      const expected = solve[id][num](...given(prompt));
      assert.deepEqual(exact(answer),expected,task.id+' '+prompt);
      assert.notDeepEqual(exact(answer),previous(task),task.id+' repeats its original answer');
      if (Array.isArray(answer)) assert.match(prompt,/через точку с запятой/i);
    }
  });
}
