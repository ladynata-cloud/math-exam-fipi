'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../ege-profil/part-two/numbers-papers.js');
const bank=globalThis.Profile19Papers;
const range=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i);
const sum=list=>list.reduce((a,b)=>a+b,0);
const check=(id,a,b,c)=>{
 const [first,second]=[30,32,36,38].includes(id)?[b,a]:[a,b];
 assert.deepEqual(bank[id].answers,[first?'Да':'Нет',second?'Да':'Нет',c],'paper '+id);
};
test('Full papers · stable IDs, four one-point criteria, three complete solutions',()=>{
 assert.deepEqual(Object.keys(bank).map(Number),range(25,42));
 for(const item of Object.values(bank)){
  assert.equal(bank[item.id+(item.id%2?1:-1)].topic,item.topic);
  assert.equal(item.questions.length,3);
  assert.equal(item.solutions.length,3);
  assert.equal(item.criteria.length,4);
  assert(item.criteria.every(c=>c.length>30));
  assert(item.solutions.every(c=>c.length>35));
 }
});
test('25–26 · enumerate every purse and every subset for a payment',()=>{
 for(const [id,stock,k] of [[25,[1,1,1,3,3,3,7,7,7],5],[26,[1,1,2,2,2,6,6,11],6]]){
  let a=false,b=false,best=0;
  for(let mask=1;mask<2**stock.length;mask++){
   const purse=stock.filter((_,i)=>mask>>i&1);
   if(purse.length!==k)continue;
   const sums=new Set();
   for(let sub=1;sub<2**k;sub++){
    const used=purse.filter((_,i)=>sub>>i&1),v=sum(used);
    a||=id===25?used.length===5&&v===17:used.length===4&&v===22;
    sums.add(v);
   }
   let reach=0;while(sums.has(reach+1))reach++;
   const count=v=>purse.filter(x=>x===v).length;
   b||=id===25?count(1)===1&&reach>=8:count(1)===2&&count(6)===2&&count(11)===1&&reach>=4;
   best=Math.max(best,reach);
  }
  check(id,a,b,best);
 }
});
test('27–28 · construct actual permutations without the linear formula',()=>{
 for(const id of [27,28]){
  let a=false,b=false;const c=[];
  for(const n of range(100,999)){
   const digits=[...String(n)];
   if(digits.includes('0')||new Set(digits).size!==3||sum(digits.map(Number))!==(id===27?15:19))continue;
   const [x,y,z]=digits,s=n+Number(z+y+x)+Number(id===27?y+z+x:z+x+y);
   a||=s===(id===27?1629:1929);
   b||=id===27?s===1665:s===2739;
   if(s>=(id===27?1719:2559))c.push(n);
  }
  check(id,a,b,c.join(', '));
 }
});
test('29–30 · recursively choose legal card sets',()=>{
 for(const [id,n,low] of [[29,20,20],[30,24,25]]){
  let a=false,b=false,c=0;
  const walk=(set,start)=>{
   if(set.length===n/2){
    const has=(x,y)=>set.includes(x)&&set.includes(y);
    a||=id===29?set.at(-1)===10:has(4,16);
    b||=id===29?has(3,14):has(20,7);
    if(id===29?has(17,9):sum(set)>=150)c++;
    return;
   }
   for(let i=start;i<=n-n/2+set.length+1;i++){
    if(set.some(x=>x+i===low||x+i===low+1))continue;
    walk([...set,i],i+1);
   }
  };
  walk([],1);check(id,a,b,c);
 }
});
test('31–32 · compute all awards through the end of the given range',()=>{
 for(const [id,x,y,last] of [[31,5,7,1000],[32,6,10,500]]){
  const marks=new Set();
  for(let n=1;n<=last*x;n++)marks.add(Math.floor(n/x)+Math.floor(n/y));
  const missing=range(1,last).filter(x=>!marks.has(x));
  check(id,marks.has(id===31?9:14),marks.has(id===31?11:23),id===31?missing.length:sum(missing));
 }
});
test('33–34 · search initial group sizes and scores between 0 and 100',()=>{
 for(const [id,b,u,v] of [[33,55,81,57],[34,60,82,61]]){
  let a=false,no=false;const scores=new Set();
  for(let n=2;n<=101;n++)for(let m=2;m<=101;m++)for(let x=0;x<=100;x++){
   if(80*n-x!==(n-1)*u||b*m+x!==(m+1)*v)continue;
   a||=id===33?m===4:n===3;no||=id===33?n===7:m===5;
   if((80*n+b*m)%(n+m)===0)scores.add(x);
  }
  check(id,a,no,id===33?Math.max(...scores):[...scores].sort((a,b)=>a-b).join(', '));
 }
});
test('35–36 · breadth-first enumeration of legal states, including returns',()=>{
 for(const [id,initial,goalA,goalB] of [[35,[12,6,3],'10,7,4','8,7,6'],[36,[16,12,8,4],'14,10,10,6','12,11,9,8']]){
  let states=new Set([initial.join()]),a=false,b=false;const c=[];
  for(let t=1;t<=30;t++){
   const next=new Set();
   for(const state of states){
    const v=state.split(',').map(Number);
    for(let i=0;i<v.length;i++){
     const w=v.map((x,j)=>x+(i===j?v.length-1:-1));
     if(Math.min(...w)>=0)next.add(w.join());
    }
   }
   states=next;a||=states.has(goalA);b||=states.has(goalB);
   if(states.has(initial.map(()=>sum(initial)/initial.length).join()))c.push(t);
  }
  check(id,a,b,id===35?c[0]:c.join(', '));
 }
});
test('37–38 · direct remainder checks on 1…2026',()=>{
 const first=range(1,2026).filter(n=>n%6===2&&n%9===5);
 check(37,first.some(n=>n>30&&n<40),first.some(n=>n%3===0),first.filter(n=>n%5&&n%7).length);
 const next=range(1,2026).filter(n=>n%8===3&&n%12===7);
 check(38,next.some(n=>n>80&&n<100),next.some(n=>next.some(m=>(n+m)%4===0)),sum(next.filter(n=>!(n%5)&&n%7)));
});
// Add a team to every realisable score vector. Opponents with equal scores
// can be interchanged, so enumerate how many in each equal group win.
function tournaments(initial,n){
 let states=[initial];
 for(let k=initial.length;k<n;k++){
  const results=new Map();
  for(const v of states){
   const visit=(index,score,out)=>{
    if(index===k){
     const key=[...out,score].sort((x,y)=>x-y);results.set(key.join(),key);return;
    }
    let end=index+1;while(v[end]===v[index])end++;
    for(let i=index;i<=end;i++){
     const w=out.concat(Array(i-index).fill(v[index]),Array(end-i).fill(v[index]+1));
     visit(end,score+i-index,w);
    }
   };
   visit(0,0,[]);
  }
  states=[...results.values()];
 }
 return states;
}
test('39–40 · attainable win distributions with and without a mandatory triangle',()=>{
 const ten=tournaments([0],10),cycle=tournaments([1,1,1],10),eleven=tournaments([0],11);
 check(39,ten.some(v=>v.filter(x=>x===4).length===9),cycle.some(v=>new Set(v).size===10),Math.max(...ten.map(v=>v.filter(x=>x>=7).length)));
 check(40,eleven.some(v=>new Set(v).size===1),eleven.some(v=>v.filter(x=>x>=6).length>=9),Math.min(...eleven.map(v=>v.filter(x=>x<=6).length)));
});
test('41–42 · compose all legal digit edits by dynamic programming, no assumed ratio',()=>{
 function solve(id,limit,maxN){
  // Each number can be skipped or used exactly once, with either allowed edit.
  const dp=range(0,limit).map(()=>new Map());
  dp[0].set(0,[0,0]);
  for(let n=10;n<=maxN;n++){
   const a=Math.floor(n/10),b=n%10;
   const opts=[id===41?[a+1,b-4]:[a+2,b-6],[a-1,b+2]];
   for(let j=limit;j>=1;j--)for(const [x,y] of opts){
    if(x<1||x>9||y<0||y>9)continue;
    for(const [delta,[lo,hi]] of dp[j-1]){
     const key=delta+10*x+y-n;
     const [u,v]=dp[j].get(key)||[Infinity,-Infinity];
     dp[j].set(key,[Math.min(u,lo+n),Math.max(v,hi+n)]);
    }
   }
  }
  return dp.slice(1).map(r=>r.get(0));
 }
 // A length above fourteen costs at least fifteen times ten, which
 // already exceeds the minimum achieved in the searched range.
 const a=solve(41,14,99),b=solve(42,18,99);
 check(41,!!a[13],!!a[9],Math.min(...a.filter(Boolean).map(v=>v[0])));
 check(42,!!b[11],solve(42,18,39).some(Boolean),Math.max(...b.filter(Boolean).map(v=>v[1])));
});
