'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const groups = require('./practice-data.js');
const {lessons} = require('./content/full_data.json');

// Use the numbers in the visible prompt, including the signs on coefficients.
// In x² − 6x the minus is a binary operation, handled by the solver.
function given(prompt) {
  const text = prompt.replaceAll('−', '-');
  return (text.match(/-?\d+(?:,\d+)?/g) || []).map(x => Number(x.replace(',', '.')));
}
function gcd(a,b) {
  return b ? gcd(b,a%b) : Math.abs(a);
}
function ratio(n,d) {
  assert.ok(Number.isSafeInteger(n) && Number.isSafeInteger(d) && d !== 0);
  if (d<0) return ratio(-n,-d);
  const g = gcd(n,d);
  return g===d ? n/d : (n/g)+'/'+(d/g);
}
function exact(value) {
  if (Array.isArray(value)) return value.map(exact);
  if (typeof value==='number') {
    const [whole,fraction=''] = String(value).split('.');
    return ratio(Number(whole+fraction),10**fraction.length);
  }
  assert.match(value,/^-?\d+\/\d+$/);
  return ratio(...value.split('/').map(Number));
}
function sqrt(n) {
  const root=Math.sqrt(n);
  assert.ok(Number.isSafeInteger(root) && root*root===n,'Expected a perfect square');
  return root;
}
function rootSum([a,k,b]) {
  return sqrt(a)+k*sqrt(b);
}
function bracket([square]) {
  const lo=Math.floor(Math.sqrt(square));
  assert.ok(lo**2<square && (lo+1)**2>square);
  return [lo,lo+1];
}
function addFractions([a,b,x]) {
  return ratio(a+b,x);
}
function cancelProduct([square,a,k,b]) {
  // Verify a polynomial identity by matching coefficients. Exclude both poles.
  assert.equal(square,a*b);
  assert.equal(a,b);
  assert.ok(a>0);
  return k;
}
function leastInteger([a,b,c],prompt) {
  assert.ok((a>0 && prompt.includes('>')) || (a<0 && prompt.includes('≤')));
  const solves=x=>prompt.includes('>') ? a*x+b>c : a*x+b<=c;
  const lower=Math.floor((c-b)/a);
  const first=solves(lower)?lower:lower+1;
  assert.ok(solves(first) && !solves(first-1));
  return first;
}
function goodParts([n,bad]) {
  assert.ok(n>bad && bad>=0);
  return ratio(n-bad,n);
}
function oddVertices(_,prompt) {
  const edges=prompt.match(/[A-Z]{2}/g);
  assert.ok(edges.length>0);
  const degrees=new Map();
  for (const edge of edges) {
    for (const vertex of edge) degrees.set(vertex,(degrees.get(vertex)||0)+1);
  }
  return [...degrees.values()].filter(n=>n%2===1).length;
}
function cancelEquation([square,pole,rhs]) {
  assert.equal(square,pole**2);
  const x=rhs-pole;
  // x = pole is always a root of the cross-multiplied equation, never of the original.
  if (x===pole) return 0;
  assert.equal((x*x-square)/(x-pole),rhs);
  return 1;
}
function betterBag([red1,total1,red2,total2]) {
  assert.ok(red1<=total1 && red2<=total2 && total1>0 && total2>0);
  const difference=red1*total2-red2*total1;
  assert.notEqual(difference,0);
  return difference>0?1:2;
}
function adjacent(product,gap) {
  const matches=[];
  for (let x=gap;x*x<=product;x+=gap) {
    if (x*(x+gap)===product) matches.push(x+gap);
  }
  assert.equal(matches.length,1);
  return matches[0];
}
function side([base,h]) {
  return sqrt((base/2)**2+h*h);
}
function rightTriangle(lengths) {
  const [a,b,c]=lengths.slice().sort((x,y)=>x-y);
  assert.ok(a>0 && a+b>c);
  return a*a+b*b===c*c;
}
const solve = {
  'g8-roots': {1:rootSum,2:rootSum,5:bracket,6:bracket},
  'g8-fractions': {3:addFractions,4:addFractions,5:cancelProduct,6:cancelProduct},
  'g8-quadratics': {
    5: ([b,c,rhs]) => {
      assert.equal(rhs,0);
      assert.equal(b*b,4*c);
      const x=-b/2;
      assert.equal(x*x+b*x+c,0);
      return x;
    },
    6: ([b,c,rhs]) => {
      assert.equal(rhs,0);
      const vertex=c-(b/2)**2;
      return vertex<0?2:vertex===0?1:0;
    }
  },
  'g8-inequalities': {1:leastInteger,2:leastInteger,3:leastInteger,4:leastInteger},
  'g8-percent': {
    5: ([before,after])=>ratio(100*(after-before),before),
    6: ([before,after])=>ratio(100*(before-after),before)
  },
  'g8-probability': {1:goodParts,2:goodParts},
  'g8-networks': {3:oddVertices,4:oddVertices},
  'g8u-transform': {
    1: ([a,b,c])=>sqrt(a/c)+sqrt(b/c),
    2: ([a,b,c])=>sqrt(a/c)-sqrt(b/c),
    3: ([num,a,b,c,d])=>{
      assert.deepEqual([a,b],[c,d]);
      return ratio(num,a-b);
    },
    4: ([num,a,b,c,d])=>{
      assert.deepEqual([a,b],[c,d]);
      return ratio(num,a-b*b);
    },
    5: ([num,a,num2,b,square])=>{
      assert.equal(num,num2);
      assert.equal(a,b);
      assert.equal(a*b,square);
      // (x² − a²) cancels both denominators for x distinct from ±a.
      return num*(a+b);
    },
    6: ([a,b,c,d,x])=>ratio((x+a)*(x+d)-(x-c)*(x-b),(x-b)*(x+d))
  },
  'g8u-rational-equations': {
    1: cancelEquation,2:cancelEquation,
    5: ([k,rhs])=>{
      assert.notEqual(rhs,0);
      return -k;
    },
    6: ([x,b])=>ratio(b,x-1)
  },
  'g8u-probability-cases': {1:betterBag,2:betterBag},
  'g8u-geometry-chain': {1:side,2:data=>data[0]+2*side(data)},
  'g8-quadratic-word': {3:([p])=>adjacent(p,1),4:([p])=>adjacent(p,2)},
  'g8-geometry-statements': {
    // Perpendicular diagonals and perpendicular radius/tangent give right angles.
    1: (_,prompt)=>{
      assert.match(prompt,/ромба ABCD.*AOB/);
      return 90;
    },
    2: ([a])=>[180-a,a],
    3: ([a,b,area])=>ratio(area*b*b,a*a),
    4: lengths=>{
      assert.equal(lengths.length,6);
      const tests=[rightTriangle(lengths.slice(0,3)),rightTriangle(lengths.slice(3))];
      assert.equal(tests.filter(Boolean).length,1);
      return tests.indexOf(true)+1;
    },
    5: ([length],prompt)=>{
      assert.match(prompt,/касательные KA и KB.*KAO.*KB/);
      return [90,length];
    },
    6: ([inscribed])=>2*inscribed
  }
};

// Original choice indices are shuffled. Compare the mathematical result,
// e.g. the index of the more favourable bag, never the button position.
const choices={
  'g8-roots-5':['5 < √30 < 6',[5,6]],
  'g8-roots-6':['8 < √70 < 9',[8,9]],
  'g8-inequalities-1':['x > 4',5],
  'g8-inequalities-2':['x > -2',-1],
  'g8-inequalities-3':['x ≥ 3',3],
  'g8-inequalities-4':['x ≥ -2',-2],
  'g8u-transform-4':['√6 − 1',1],
  'g8u-probability-cases-1':['Во втором мешке',2],
  'g8u-probability-cases-2':['В первом мешке',1]
};
function previous(task) {
  if (task.id==='g8u-geometry-chain-1') return task.steps[1].answer.value;
  if (/^g8-networks-[34]$/.test(task.id)) return task.steps[0].answer.value;
  const {answer,options}=task.steps.at(-1);
  if (answer.kind==='choice') {
    const [label,value]=choices[task.id];
    assert.equal(options[answer.value],label);
    return value;
  }
  // The six statement sets have a new numerical application of the theorem.
  if (answer.kind==='set') {
    assert.match(task.id,/^g8-geometry-statements-/);
    return answer.values;
  }
  assert.equal(answer.kind,'number');
  return exact(answer.value);
}

const sources=lessons.filter(l=>/^g8u?-/.test(l.id));
test('Grade 8 short retries each have a corresponding calculation',()=>{
  assert.deepEqual(Object.keys(groups).filter(id=>/^g8u?-/.test(id)).sort(),sources.map(l=>l.id).sort());
  const singles=sources.filter(l=>groups[l.id].some(([ns])=>ns.length===1));
  assert.deepEqual(Object.keys(solve).sort(),singles.map(l=>l.id).sort());
  assert.equal(Object.values(solve).reduce((n,obj)=>n+Object.keys(obj).length,0),42);
});
for (const lesson of sources) {
  const id=lesson.id;
  if (!solve[id]) continue;
  test(id+' — recompute every short retry from its prompt',()=>{
    const singles=groups[id].filter(([ns])=>ns.length===1);
    assert.deepEqual(singles.map(row=>row[0]).sort(),Object.keys(solve[id]).sort());
    for (const [num,,,prompt,answer,explanation] of singles) {
      const task=lesson.tasks.find(t=>t.id===id+'-'+num);
      assert.ok(task && prompt && explanation,id+'-'+num);
      assert.notEqual(prompt,task.prompt);
      const expected=solve[id][num](given(prompt),prompt);
      assert.deepEqual(exact(answer),expected,task.id+' '+prompt);
      assert.notDeepEqual(exact(answer),previous(task),task.id+' repeats the original answer');
      if (Array.isArray(answer)) assert.match(prompt,/через точку с запятой/i);
    }
  });
}
