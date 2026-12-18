'use strict';
// Solve from the problem data. No seeded RNG replay, saved keys or UI dependencies.
const assert = require('node:assert/strict');
globalThis.PetersonMath = require('./math.js');
for (const file of ['core','search','logic','proof','solo-reasoning']) require('./series/'+file+'.js');
const {generate, solo, diagnose} = globalThis.P5Lab;
const numbers = text => (text.match(/\d+/g) || []).map(Number);
const range = (a,b) => Array.from({length:b-a+1},(_,i)=>a+i);
const unique = a => [...new Set(a)].sort((x,y)=>x-y);
const twoDigits = range(10,99);
const digits = n => [...String(n)].map(Number);
const coverage = new Set();
let sets=0, trials=0, orders=0;

function checkSet(step, values) {
  const expected=unique(values);
  assert(expected.length>0);
  assert.deepEqual(step.answer.slice().sort((a,b)=>a-b),expected);
  assert.equal(diagnose(step,expected.reverse().join(', ')),'');
  sets++;
}
function checkWitness(step, values, upper) {
  assert(values.length>0);
  for (let i=0;i<=upper;i++) {
    assert.equal(!diagnose(step,String(i)),values.includes(i),'candidate '+i);
    trials++;
  }
  assert(diagnose(step,values[0]+'abc'));
  assert(diagnose(step,'-1'));
}
function permutations(arr) {
  if (!arr.length) return [[]];
  return arr.flatMap((first,i)=>permutations(arr.filter((_,j)=>j!==i)).map(tail=>[first,...tail]));
}
const perms = {4:permutations(range(0,3)),5:permutations(range(0,4))};
function checkOrder(step, starts, allowed) {
  // Identify the fragments independently of both the displayed order and the key.
  const lines=starts.map(prefix=>step.choices.find(text=>text.startsWith(prefix)));
  assert(lines.every(Boolean) && new Set(lines).size===step.choices.length);
  for (const permutation of perms[lines.length]) {
    const value=permutation.map(i=>lines[i]);
    assert.equal(!diagnose(step,value),allowed.includes(permutation.join('')),permutation.join(''));
    orders++;
  }
}

function guided(seed) {
  for (const level of [1,2]) {
    const {prompt,steps,board}=generate('p06',level,seed);
    if (board?.kind==='digits') {
      const pool=numbers(prompt), repeats=prompt.includes('можно повторять');
      assert.deepEqual(board.digits,pool);
      coverage.add('digits-'+level+'-'+repeats);
      const all=twoDigits.filter(n=>{
        const [a,b]=digits(n);
        return pool.includes(a) && pool.includes(b) && (repeats || a!==b);
      });
      const [fixed]=numbers(steps[1].question);
      checkSet(steps[0],all.map(n=>digits(n)[0]));
      checkSet(steps[1],all.filter(n=>digits(n)[0]===fixed));
      checkSet(steps[2],all);
    } else {
      coverage.add('digit-sum');
      const [sum]=numbers(prompt);
      checkSet(steps[1],twoDigits.filter(n=>digits(n).reduce((a,b)=>a+b)===sum));
    }
  }
  {
    const {prompt,steps}=generate('p06',4,seed);
    if (prompt.includes('произведения')) {
      coverage.add('digit-product');
      const [target]=numbers(prompt);
      checkSet(steps[2],twoDigits.filter(n=>n-digits(n).reduce((a,b)=>a*b)===target));
    } else {
      coverage.add('lock');
      const [x,y,z,first,second]=numbers(prompt);
      const pool=twoDigits.filter(n=>digits(n).every(d=>[x,y,z].includes(d)) && n%11!==0);
      const truth=n=>{
        const [a,b]=digits(n);
        return [a===first,b===second,prompt.includes('больше')?a>b:a<b].filter(Boolean).length;
      };
      checkSet(steps[0],pool);
      assert.equal(+steps[1].answer,truth(numbers(steps[1].question)[0]));
      checkSet(steps[2],pool.filter(n=>truth(n)===(prompt.includes('ровно одна')?1:2)));
    }
  }
  {
    const {prompt,steps,board}=generate('p07',4,seed);
    const boxes=numbers(prompt).slice(0,3), count=numbers(prompt).at(-1);
    assert.deepEqual(board,{kind:'truth',boxes});
    const notes=[...prompt.matchAll(/«Ключ (не )?в ящике № (\d+)»/g)];
    assert.equal(notes.length,3);
    const row=box=>notes.map(([,negated,n])=>(box===Number(n))!==Boolean(negated));
    const winners=boxes.filter(box=>row(box).filter(Boolean).length===count);
    assert.deepEqual(winners,[+steps[2].answer]);
    for (const pair of steps[0].choices) {
      const [i,j]=numbers(pair).map(n=>n-1);
      assert.equal(!diagnose(steps[0],pair),boxes.every(box=>row(box)[i]!==row(box)[j]));
    }
    const [last]=numbers(steps[1].question);
    assert.equal(steps[1].answer,row(winners[0])[last-1]?'Она правдива':'Она ложна');
  }
  {
    const {prompt,steps}=generate('p10',4,seed);
    if (prompt.includes('фиш')) {
      coverage.add('moves');
      const [start,replacement,target]=numbers(prompt);
      let reachable=start;
      while (reachable<target) reachable=reachable-1+replacement;
      assert(reachable>target);
      assert.equal(+steps[0].answer,replacement-1);
      assert.equal(+steps[1].answer,(target-start)%(replacement-1));
      checkOrder(steps[2],['Пусть','Поэтому','Но требуемая','Следовательно'],['0123']);
    } else {
      coverage.add('consecutive');
      const [length,d]=numbers(prompt);
      for (let start=1;start<=d;start++)
        assert.equal(range(start,start+length-1).filter(n=>n%d===0).length,1);
      assert.equal(+steps[0].answer,range(1,d).find(k=>(k+1)%d===0));
      checkOrder(steps[2],['Допустим','Тогда','Но даже','Значит'],['0123']);
    }
  }
  {
    const {prompt,steps,board}=generate('p11',4,seed);
    if (board?.kind==='square') {
      coverage.add('square');
      const line=numbers(prompt).at(-1);
      // Four lines through the centre cover the grid plus three extra centres.
      assert.equal(+steps[0].answer,3*line);
      assert.equal(+steps[1].answer,4);
      assert.equal(3*Number(steps[3].answer),4*line-3*line);
    }
  }
  {
    const {prompt,steps}=generate('p15',3,seed);
    if (steps.at(-1).kind==='order') {
      coverage.add('stacks');
      const [a,b]=numbers(prompt);
      assert.deepEqual(range(1,a).filter(n=>a%n===0 && b%n===0),[1]);
      checkOrder(steps.at(-1),['Размер пачки','Но он','Поэтому','У единицы'],['0123','1023']);
    }
  }
}

function independent(seed) {
  {
    const {prompt,steps:[s]}=solo('p05',seed);
    const [a,b,c]=numbers(prompt);
    if (prompt.includes('Витя')) {
      coverage.add('trial');
      assert.deepEqual(range(1,b).filter(n=>n*(n+a)===b),[+s.answer]);
    } else {
      coverage.add('rows');
      // Sum the arithmetic progression by pairing its outer rows.
      assert.deepEqual(range(1,a).filter(n=>n*(2*b+(n-1)*c)===2*a),[+s.answer]);
    }
  }
  {
    const {prompt,steps:[s]}=solo('p06',seed);
    const [a,b,c,max]=numbers(prompt), values=[];
    if (prompt.includes('гирьки')) {
      coverage.add('weights');
      for (let mask=1;mask<8;mask++) {
        const sum=[a,b,c].filter((_,i)=>mask&(1<<i)).reduce((x,y)=>x+y);
        if (sum<=max) values.push(sum);
      }
    } else if (prompt.includes('клумбы')) {
      coverage.add('garden');
      for (let x=b;x<=a;x++) for (let y=b;y<=a;y++) if (2*(x+y)===a) values.push(x*y);
    } else {
      coverage.add('buttons');
      for (let mask=1;mask<7;mask++) {
        let n=a;
        for (let i=0;i<3;i++) n=(mask&(1<<i))?n*c:n+b;
        values.push(n);
      }
    }
    checkSet(s,values);
  }
  {
    const {prompt,steps:[s]}=solo('p07',seed);
    if (prompt.includes('зрител')) {
      const data=numbers(prompt),count=prompt.includes('ровно один')?1:3;
      coverage.add('reports-'+count);
      assert.deepEqual(data.slice(0,4).filter(n=>data.slice(4).filter(k=>n===k).length===count),[+s.answer]);
    } else {
      // A request or question has no truth value. Keep it distinct from false.
      const target=s.question.includes('не являются')?null:s.question.includes('истинными');
      coverage.add('cards-'+target);
      const cards=prompt.split(/\(\d\) /).slice(1);
      assert.equal(cards.length,6);
      const truth=cards.map(text=>{
        if (/Сколько|Умножь/.test(text)) return null;
        const [a,b,c]=numbers(text);
        if (text.includes('=')) return a*b===c;
        if (text.includes('больше')) return a>b;
        return a%b===0;
      });
      checkSet(s,truth.flatMap((value,i)=>value===target?[i+1]:[]));
    }
  }
  {
    const {prompt,steps:[s]}=solo('p08',seed);
    const [limit,...list]=numbers(prompt);
    if (prompt.includes('цифр')) {
      coverage.add('witness');
      const values=twoDigits.filter(n=>digits(n).reduce((a,b)=>a+b)===limit &&
        !(prompt.includes('больше')?n>list[0]:n<list[0]));
      assert(values.length>1);
      checkWitness(s,values,100);
    } else {
      const bad=list.flatMap((v,i)=>v<limit?[i+1]:[]);
      coverage.add('exceptions-'+bad.length);
      checkWitness(s,bad.length?bad:[0],list.length+1);
    }
  }
  {
    const {prompt,steps:[s]}=solo('p09',seed);
    if (prompt.includes('пачк')) {
      coverage.add('purchase');
      const [total,large,small]=numbers(prompt), values=[];
      for (let x=1;x<=total;x++) for (let y=1;y<=total;y++) if (large*x+small*y===total) values.push(x);
      assert(values.length>=2);
      checkWitness(s,values,total);
    } else {
      const [books,bins]=numbers(prompt);
      coverage.add('shelves');
      const arrange=Array(bins).fill(0);
      for (let i=0;i<books;i++) arrange[i%bins]++;
      assert.equal(Math.max(...arrange),+s.answer);
      assert((s.answer-1)*bins<books);
    }
  }
  {
    const {prompt,steps:[s]}=solo('p10',seed);
    if (s.kind==='order') {
      coverage.add('append');
      const [digit,subtract,factor,divisor]=numbers(prompt);
      for (const n of [1,7,10,92,100,1234]) {
        const result=Number(String(n)+digit)-subtract-factor*n;
        assert.equal(result,divisor*n);
      }
      checkOrder(s,['Пусть','После','Уберём','Из этого','В найденном'],['01234']);
    } else {
      const [d,a,b]=numbers(prompt), candidates=range(1,4*d);
      const holds=candidates.filter(x=>x%d===a).every(x=>
        candidates.filter(y=>y%d===b).every(y=>(x+y)%d===0));
      coverage.add('remainders-'+holds);
      assert.equal(s.answer.startsWith('Верно.'),holds);
      if (!holds) {
        const [x,y]=numbers(s.answer);
        assert(x%d===a && y%d===b && (x+y)%d!==0);
      }
    }
  }
  {
    const {prompt,steps:[s]}=solo('p11',seed);
    if (s.kind==='number') {
      coverage.add('frames');
      const [count,k,b]=numbers(prompt);
      // A unit increase in the width changes the total by the coefficient of x.
      const length=w=>count*(2*w+2*(k*w+b));
      assert.equal(+s.answer,length(2)-length(1));
    } else {
      coverage.add('pencils');
      const [count,added,left,total]=numbers(prompt);
      const after=(total-left)/count, before=after-added;
      const x=s.answer.includes('до добавления')?before:after;
      assert(s.answer.includes('в одной коробке'));
      assert.equal(count*(prompt.includes('(x')?x+added:x)+left,total);
    }
  }
  {
    const {prompt,steps:[s]}=solo('p23',seed);
    if (s.kind==='set') {
      coverage.add('admission');
      const [min,max,lo,hi,cut]=numbers(prompt);
      checkSet(s,range(min,max).filter(n=>(lo<=n && n<=hi)!==(n>cut)));
    } else {
      const [size,needed]=numbers(prompt), strict=prompt.includes('x > k');
      coverage.add('boundary-'+strict);
      const xs=range(1,needed+1);
      assert.deepEqual(xs.filter(k=>xs.every(x=>(x*size>=needed)===(strict?x>k:x>=k))),[+s.answer]);
    }
  }
  {
    const {prompt,steps:[s]}=solo('p24',seed);
    if (s.kind==='set') {
      coverage.add('codes');
      checkSet(s,numbers(prompt).filter(n=>{
        const [a,b,c]=digits(n);
        return a+c===b;
      }));
    } else {
      const defs=prompt.match(/А — (.*)\. Б — (.*)\.$/).slice(1);
      if (prompt.includes('буквой Б')) defs.reverse();
      const pairs=defs.map(text=>{
        const [sum,diff,cut]=numbers(text);
        return range(1,Math.floor((sum-1)/2)).filter(x=>text.includes('меньшее число равно')?
          x===diff:(!diff || sum-2*x===diff) && (!cut || x>cut));
      });
      const [proper,other]=pairs;
      const lost=proper.some(x=>!other.includes(x)), extra=other.some(x=>!proper.includes(x));
      const outcome=lost?(extra?'И допускает':'Исключает'):(extra?'Допускает':'Задаёт');
      assert(s.answer.startsWith(outcome));
      coverage.add('definitions-'+outcome);
    }
  }
}

for (const seed of [...range(1,100),2147483647]) {
  try {guided(seed);independent(seed);}
  catch (e) {e.message='seed '+seed+' — '+e.message;throw e;}
}
for (const kind of ['digits-1-true','digits-1-false','digits-2-true','digits-2-false','digit-sum',
  'digit-product','lock','moves','consecutive','square','stacks','weights','garden','buttons',
  'reports-1','reports-3','cards-null','cards-true','cards-false','witness','exceptions-0',
  'exceptions-1','exceptions-2','purchase','append',
  'remainders-true','remainders-false','trial','rows','shelves','frames','pencils','admission',
  'boundary-true','boundary-false','codes','definitions-И допускает','definitions-Исключает',
  'definitions-Допускает','definitions-Задаёт']) assert(coverage.has(kind),'missing '+kind);
console.log('PETERSON5_REASONING_OK',{sets,trials,orders,covered:coverage.size});
