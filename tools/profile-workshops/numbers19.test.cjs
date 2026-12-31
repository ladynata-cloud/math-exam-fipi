'use strict';
// Compute the solutions from the problem statements, independently of the UI.
const test = require('node:test');
const assert = require('node:assert/strict');
function lesson(name,expected) {
  const data = require('../../assets/profile-workshops/19-' + name + '.js').lesson;
  const items = [data.experiment, ...data.guided.steps];
  assert.deepEqual(items.map(q => q.correct),expected);
  return {chosen:items.map(q => q.options[q.correct]),
    a:Number(data.independent.answer), b:Number(data.transfer.answer)};
}
function sequence(end, start=1) {return Array.from({length:end+1-start},(_,i)=>i+start);}

test('№19. Two remainders, incompatible classes, removal of multiples, bounds on N',()=>{
  const {chosen,a,b} = lesson('remainders',[1,0,1,2,2,0,1]);
  const hits = (end,p,r,q,s)=>sequence(end).filter(n=>n%p===r && n%q===s);
  assert.deepEqual([2,3,4,6].map(s=>hits(48,6,2,8,s)),[[2,26],[],[20,44],[14,38]]);
  assert.equal(chosen[0],'При остатке 3');
  const numbers = hits(200,6,2,8,4);
  assert.deepEqual(numbers,[20,44,68,92,116,140,164,188]);
  assert.equal(Number(chosen[5]),numbers.length);
  assert.deepEqual(numbers.filter(n=>n%5===0),[20,140]);
  assert.deepEqual(hits(500,8,5,12,7),[]);
  const tickets = hits(500,8,5,12,9);
  assert.equal(tickets.length,20);
  assert.deepEqual(tickets.filter(n=>n%7===0),[21,189,357]);
  assert.equal(a,tickets.filter(n=>n%7!==0).length);
  let total = 0;
  const cutoffs = [];
  for(let n=1;total<=3450;n++) {
    if(n%9===4 && n%15===10) total+=n;
    assert.notEqual(total,2025);
    if(total===3450) cutoffs.push(n);
  }
  assert.deepEqual(cutoffs,sequence(579,535));
  assert.equal(b,cutoffs.filter(n=>n%7===0).at(-1));
});

test('№19. Reverse the digit string. Forbid leading zeroes only at the two ends',()=>{
  const {chosen,a,b} = lesson('digits',[1,1,0,2,0,2,1]);
  const reversed = n=>Number(String(n).split('').reverse().join(''));
  const sum = n=>Array.from(String(n),Number).reduce((s,d)=>s+d,0);
  const allowed = n=>new Set(String(n)).size===String(n).length && n%10!==0;
  for(const n of sequence(999,100)) assert.equal(n-reversed(n),99*(Math.floor(n/100)-n%10));
  const three = sequence(999,100).filter(allowed);
  const fixed = three.filter(n=>n-reversed(n)===396);
  assert.equal(chosen[2],'99(a − c)');
  assert.equal(fixed.some(n=>n%10===6),false);
  assert.deepEqual(fixed.filter(n=>sum(n)===16),[682,763,925]);
  const four = sequence(9999,1000).filter(n=>allowed(n) && n-reversed(n)===1908);
  assert.ok(four.length);
  for (const n of four) {
    const [p,q,r,s]=Array.from(String(n),Number);
    assert.equal(p-s,2);
    assert.equal(r-q,1);
  }
  const list = four.filter(n=>sum(n)===17);
  assert.deepEqual(list,[3671,4562,7235,8126,9017]);
  assert.equal(a,list.at(-1));
  const add = three.filter(n=>n>reversed(n) && n+reversed(n)===1211);
  assert.deepEqual(add,[754,853,952]);
  assert.equal(b,Math.max(...add.map(n=>n*reversed(n))));
  assert.equal(b,754*457);
});

test('№19. Count actual packings and check minima with and without mandatory sizes',()=>{
  const {chosen,a,b}=lesson('boxes',[2,0,1,2,2,0,1]);
  function pay(n,p,q) {
    return sequence(Math.floor(n/q),0).filter(y=>(n-y*q)%p===0).map(y=>[(n-y*q)/p,y]);
  }
  assert.deepEqual(pay(90,6,10),[[15,0],[10,3],[5,6],[0,9]]);
  const pairs=pay(210,6,10).filter(([x,y])=>x*y>0);
  assert.equal(chosen[4],'От 1 до 6');
  assert.deepEqual(pairs,[[30,3],[25,6],[20,9],[15,12],[10,15],[5,18]]);
  assert.ok(pairs.every(([x,y])=>x+y!==28));
  assert.equal(Math.max(...pairs.filter(([x,y])=>y>x).map(([x,y])=>x+y)),25);
  assert.deepEqual(pay(616,14,22).map(([x,y])=>x+y),[44,40,36,32,28]);
  const packs = sequence(Math.floor(616/35)).flatMap(z=>pay(616-35*z,14,22)
    .filter(([x,y])=>x*y>0).map(([x,y])=>[x,y,z]));
  assert.equal(packs.length,12);
  assert.deepEqual(packs.filter(([x,y,z])=>x+y+z===a),[[3,7,12]]);
  assert.equal(a,Math.min(...packs.map(([x,y,z])=>x+y+z)));
  assert.deepEqual(pay(150,9,15),[[15,1],[10,4],[5,7],[0,10]]);
  assert.deepEqual(pay(156,9,15),[[14,2],[9,5],[4,8]]);
  // Adding 45 preserves the old solutions and adds one (depending on the residue of y mod 3).
  // A full period above the last hit suffices.
  const ways = sequence(300,0).map(n=>pay(n,9,15).length);
  for(let n=0;n<=255;n+=3) assert.equal(ways[n+45],ways[n]+1);
  assert.equal(b,ways.lastIndexOf(4));
  assert.deepEqual(pay(b,9,15),[[19,2],[14,5],[9,8],[4,11]]);
  assert.ok(sequence(246,202).every(n=>n%3!==0 || ways[n]>=5));
});

// Exhaust every reachable multiset, including equal records, on the smaller boards.
function finals(n,extra=0) {
  const seen=new Set(), outcomes=new Set();
  function visit(board) {
    const key=board.join(',');
    if(seen.has(key)) return;
    seen.add(key);
    if (board.length===1) outcomes.add(board[0]);
    for(let i=0;i<board.length;i++) for(let j=i+1;j<board.length;j++) {
      const next=board.filter((_,p)=>p!==i && p!==j);
      next.push(board[j]-board[i]+extra);
      visit(next.sort((x,y)=>x-y));
    }
  }
  visit(sequence(n));
  return [...outcomes].sort((x,y)=>x-y);
}

test('№19. Every order of moves on the small boards and all constructive endpoints on the large board',()=>{
  const {chosen,a,b}=lesson('invariant',[1,0,2,1,1,0,2]);
  assert.equal(chosen[5],'6');
  assert.deepEqual(finals(5),[1,3,5]);
  assert.deepEqual(finals(7),[0,2,4,6]);
  const d=(x,y)=>Math.abs(x-y);
  const outcomes = new Set();
  const all=sequence(2026);
  const initial=all.reduce((sum,x)=>sum+x,0);
  for(const keep of all.slice(0,-1)){
    const pool=all.slice(0,-1).filter(x=>x!==keep);
    let value=0;
    for(let j=0;j<pool.length;j+=2) value=d(value,d(pool[j+1],pool[j]));
    const final=d(d(value,keep),2026);
    assert.equal(final%2,initial%2);
    if(keep%2===1) assert.equal(final,2026-keep);
    outcomes.add(final);
  }
  assert.deepEqual([...outcomes].sort((x,y)=>x-y),all.filter(x=>x%2===initial%2));
  assert.equal(outcomes.size,a);
  const shift=(x,y)=>d(x,y)+1;
  let hits=0;
  for (let n=2;n<=1000;n++){
    const start=sequence(n);
    const finalParity=(start.reduce((x,y)=>x+y,0)+n-1)%2;
    if(n<=10) assert.equal(finals(n,1).includes(n),n%2===finalParity);
    if(n%2!==finalParity) continue;
    const last=start.pop();
    const rest=[];
    if(start.length%4) rest.push(start.shift());
    assert.equal(start.length%4,0);
    for(let j=0;j<start.length;j+=4) rest.push(shift(shift(start[j],start[j+1]),shift(start[j+2],start[j+3])));
    assert.equal(shift(last,rest.reduce(shift)),n);
    hits++;
  }
  assert.equal(hits,b);
});
