'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../ege-profil/part-two/numbers-proof-data.js');
const proofBank=globalThis.Profile19ProofCases;

test('Independent checks of key steps and changed conditions 1–19',()=>{
 const cases=proofBank.slice(0,19);
const check=(n,fix,change)=>{
 const item=cases.find(t=>t.n===n);
 assert.equal(item.fix[1],fix,'исходный довод №'+n);
 assert.equal(item.change[1],change,'другая задача №'+n);
};
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>i+a);
const gcd=(a,b)=>b?gcd(b,a%b):a;
const S=n=>[...String(n)].reduce((s,v)=>s+Number(v),0);
const tau=n=>range(1,n).filter(d=>n%d===0).length;
const gcdPairs=[];
for(let a=1;a<=420;a++)
 for(let b=a+1;b<=420;b++)
  if(gcd(a,b)===6&&a*b===6*420)gcdPairs.push(a+b);
check(1,gcd(144,180),Math.min(...gcdPairs));
const cube=x=>Math.round(Math.cbrt(x))**3===x;
check(2,range(2,8).find(e=>cube(24*3**(2*e))),range(1,500).find(n=>Number.isInteger(Math.sqrt(72*n))&&cube(6*n)));
check(3,2**2*3*5*7-2**3*3**2*5,range(1,300).find(n=>tau(n)===18));
const tickets=range(1,2026).filter(n=>n%8===5&&n%12===9);
check(4,tickets.find(n=>n%7===2),tickets.filter(n=>n%7===4&&n%5).length);
let p2=1,p3=1,periodTest=0,zeros=0;
for(let n=1;n<=2026;n++){
 p2=p2*2%77;p3=p3*3%77;
 if(p2===p3)zeros++;
 if(n===30)periodTest=(p2+p3)%77;
}
check(5,periodTest,zeros);
check(6,gcd(5*17+34,3*17+12),range(1,84).filter(n=>gcd(5*n+39,3*n+15)===1).length);
let fact=1n;
const Z=[0];
for(let i=1;i<=150;i++){
 fact*=BigInt(i);
 Z.push(String(fact).match(/0*$/)[0].length);
}
check(7,Z[125]-Z[124],range(1,Z[150]).filter(n=>!Z.includes(n)).length);
const reverse=n=>Number([...String(n)].reverse().join(''));
const reflected=(sum,diff)=>range(100,999).filter(n=>n%10&&S(n)===sum&&n-reverse(n)===diff);
const decade=n=>Math.floor(n/10)%10;
const refl=reflected(14,396);
check(8,decade(refl.find(n=>n%10===2))-decade(refl.find(n=>n%10===3)),reflected(15,297).length);
check(9,S(199)-S(199+18),range(1000,9990).filter(n=>n+S(n)===n+9+S(n+9)).length);
let nPairs=0;
for(let a=10;a<=99;a++)for(let b=a+1;b<=99;b++)if((100*a+b)%9===0&&(100*b+a)%9===0)nPairs++;
check(10,1522%7,nPairs);
const cutDigit=n=>Number(String(n)[0]+String(n).slice(2));
const four=range(1000,9999);
check(11,four.filter(n=>n%100===50&&n===9*cutDigit(n)).length,four.filter(n=>n===11*cutDigit(n)).length);
const sums=four.map(S);
let minH=99,minPair=Infinity;
for(let a=1000;a<2000;a++){
 for(let b=a;b<2000;b++){
  const total=sums[a-1000]+sums[b-1000];
  if(total===42&&S(a+b)===24)minH=Math.min(minH,Math.floor(a/100)%10+Math.floor(b/100)%10);
  if(a!==b&&total===46&&S(a+b)===28)minPair=Math.min(minPair,a+b);
 }
}
assert.ok(minPair<3000); // A four-digit summand outside this search already forces a sum ≥ 3000.
check(12,minH,minPair);
const six=[];
function arrange(digits,value){
 if(!digits.length){six.push(value);return}
 for(const d of digits)if(value||d)arrange(digits.filter(k=>k!==d),value*10+d);
}
arrange([0,1,2,3,4,8],0);
check(13,six.filter(n=>n%396===0&&n%100===12).length,six.filter(n=>n%198===0&&Math.floor(n/100000)===2).length);
let top=-1,ways=0;
function windows(len,x,y,s){
 if(len===7){if(s>top){top=s;ways=0}if(s===top)ways++;return}
 for(let a=1;a<=9;a++)if(len<2||x+y+a<=14)windows(len+1,y,a,s+a);
}
windows(0,0,0,0);
check(14,range(1,9).filter(y=>6-y>=1&&3+9+y<=15).length,ways);
let pack=Infinity;
for(let a=1;7*a<391;a++)for(let b=1;11*b<391;b++)if(7*a+11*b===391)pack=Math.min(pack,Math.abs(a-b));
check(15,Math.abs(31-15)-Math.abs(31-11-(15+7)),pack);
function gaps(u,v){
 const can=new Set([0]);
 const missing=[];
 let streak=0;
 for(let n=1;n<=u*v;n++){
  if(can.has(n-u)||can.has(n-v)){can.add(n);streak++}
  else{missing.push(n);streak=0}
  if(streak===u)return missing;
 }
 throw Error('нет полосы достижимых сумм');
}
check(16,gaps(8,13).filter(n=>n%8===3).length,gaps(5,8).length);
const frame=d=>{
 const result=[];
 for(let x=2;x<=d;x++)for(let y=1;y<x;y++)if(x*x-y*y===d)result.push(x-y);
 return result;
};
check(17,Math.max(...frame(360)),frame(144).length);
const counts=Array(13).fill(0);
let restrict=0;
for(let x=1;x<=25;x++)for(let y=1;y<=25;y++){
 if(x*y===10*x+8*y-92&&y<10)restrict++;
 const m=5*x+4*y-x*y;
 if(m>20&&m<=32)counts[m-20]++;
}
assert.equal(Math.max(...counts),3+4);
check(18,restrict,20+counts.indexOf(Math.max(...counts)));
const waysToSplit=n=>range(n+1,2*n-1).filter(x=>n*x%(x-n)===0).length;
check(19,waysToSplit(6),range(1,40).find(n=>waysToSplit(n)===13));

});

test('Independent checks of key steps and changed conditions 20–38',()=>{
 const cases=proofBank.slice(19,38);
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const sum=v=>v.reduce((a,b)=>a+b,0), product=v=>v.reduce((a,b)=>a*b,1);
const probe=(n,f,c)=>{
 const t=cases[n-20];assert.equal(t.n,n);
 assert.equal(t.fix[1],f,'fix '+n);assert.equal(t.change[1],c,'change '+n);
};
const gcd=(a,b)=>b?gcd(b,a%b):a;
probe(20,range(1,2026).filter(n=>gcd(3*n+2,5*n+8)%14===0).length,
 range(1,104).filter(n=>gcd(3*n+1,5*n+5)===1).length);
const dist=n=>Math.min(...range(1,11).map(k=>Math.abs(n-k*k)));
probe(21,sum(range(36,49).map(dist)),sum(range(1,84).map(dist)));
function choose(k,start,end,step,cb,acc=[]){
 if(!k){cb(acc);return;}
 for(let j=start;j<=end-(k-1)*step;j++)choose(k-1,j+step,end,step,cb,[...acc,j]);
}
let high=0,best=79;
choose(6,1,24,4,v=>{high=Math.max(high,sum(v));});
choose(5,1,22,3,v=>{if(sum(v)===78)best=Math.min(best,v[4]);});
probe(22,89-high,best);
let second=22,longest=0;
choose(2,1,20,1,([a,b])=>{if(a+b>21)second=Math.min(second,b);});
// L plus two disjoint pairs > 3L, hence L <= 21.
choose(6,1,21,1,v=>{if(sum(v)===65&&v[0]+v[1]>v[5])longest=Math.max(longest,v[5]);});
probe(23,second,longest);
let cards=0;
for(let r=1;r<=70;r++)for(let s=1;s<=70;s++){
 const blue=range(-19,r).filter(x=>x%4===0),red=range(-15,2*s).filter(x=>x%2===0);
 if(blue.length>=s&&red.length>=r&&blue.at(-1)===r&&red.at(-1)===2*s)cards=Math.max(cards,s+r);
}
probe(24,range(-39,28).filter(x=>x%4===0).length,cards);
let count=0;
for(let n=3;n<=15;n++){
 const low=(n-1)*13-(n-2)*14,top=n*15-(n-1)*13;
 const row=range(1,n-1).map(i=>2*i-1);
 if(low===row[0]&&top>row.at(-1)&&top%2&&sum(row)===13*(n-1)&&sum(row.slice(1))===14*(n-2))count=n;
}
probe(25,12*20-10*19,count);
const cards12=range(1,12);
const groups=[[12,11,3],[10,9,6,1],[2,4,5,7,8]];
assert.deepEqual(groups.flat().sort((a,b)=>a-b),cards12);
assert.equal(new Set(groups.map(sum)).size,1);
assert.equal(new Set(groups.map(g=>g.length)).size,groups.length);
probe(26,sum(range(1,24))/5-24-23,Math.max(...range(1,12).filter(n=>sum(range(1,n))<=12&&sum(cards12)%n===0)));
function largestProduct(n){
 let r=n;
 for(let x=2;x<=n-2;x++)r=Math.max(r,x*largestProduct(n-x));
 return r;
}
probe(27,product([2,5,7,6])-product([7,7,6]),largestProduct(16));
function validSets(m,forced){
 const out=[];
 for(let mask=0;mask<2**m;mask++){
  const v=range(1,m).map(i=>(mask>>(i-1))&1?i:2*m+1-i);
  if(forced.every(n=>v.includes(n))&&v.every(n=>!v.some(x=>n!==x&&n+x===2*m)))out.push(v);
 }
 return out;
}
const originalSets=validSets(12,[7]);assert.ok(originalSets.length);
probe(28,range(8,12).filter(x=>originalSets.every(v=>v.includes(x))).length,validSets(8,[7,12]).length);
const smaller=new Set();
for(let m=1;m<127;m++){
 let x=0,y=0;
 range(1,7).forEach(i=>{if(m>>(i-1)&1)x+=i-4;else y+=i-4;});
 smaller.add(Math.min(x+4,y+4));
}
probe(29,Math.min(1+2+4+8-3*3,3+5+6+7+9-3*4),smaller.size);
function lights(n,m){
 const state=Array(n).fill(0);
 for(let i=0;i<n;i++)if(m>>i&1){state[i]^=1;state[(i+1)%n]^=1;}
 return range(1,n).filter(i=>state[i-1]);
}
probe(30,sum(lights(14,(1<<13)+15)),Math.min(...range(0,4095).filter(m=>lights(12,m).join()==='1,4,7,9').map(m=>m.toString(2).replaceAll('0','').length)));
const sets=(x,d,stay)=>{
 let v=[x];
 while(d--)v=[...new Set(v.flatMap(a=>stay?[a,a+1,a*2]:[a+1,a*2]))];
 return v.length;
};
probe(31,sets(1,3,false),sets(2,4,true));
function moves(v){
 const out=[];
 for(let x=0;x<3;x++)for(let y=0;y<3;y++)if(v[x]-v[y]>=2){const r=v.slice();r[x]--;r[y]++;out.push(r);}
 return out;
}
function longestGame(v){return Math.max(0,...moves(v).map(z=>1+longestGame(z)));}
probe(32,moves([0,10,20]).filter(v=>Math.max(...v)-Math.min(...v)===19).length,longestGame([0,6,12]));
const win=range(0,40).map(()=>[]);
for(let a=0;a<=40;a++)for(let b=0;b<=40;b++)win[a][b]=[1,2,3].some(x=>(a>=x&&!win[a-x][b])||(b>=x&&!win[a][b-x]));
probe(33,range(1,4).find(x=>(21-x)%5===12%5),range(1,20).filter(a=>!win[a][40-a]).length);
function circles(n){
 return range(0,(1<<n)-1).filter(m=>!(m&(m<<1))&&!(m&1&&m>>(n-1)));
}
probe(34,circles(8).filter(m=>(m&17)===17).length,circles(9).filter(m=>m.toString(2).replaceAll('0','').length===3).length);
const label=(k,m)=>product(range(2,k+1).filter(x=>m>>(x-2)&1));
probe(35,range(1,127).filter(m=>label(7,m)===12).length,Math.min(...range(1,30).map(m=>label(5,m)+label(5,31-m)-2)));
const pairs=n=>n*(n-1)/2;
let opt=Array(21).fill(Infinity);opt[0]=0;
for(let r=0;r<6;r++){
 const cap=range(1,35).filter(x=>x%6===r).length;
 opt=opt.map((_,n)=>Math.min(...range(0,Math.min(n,cap)).map(t=>opt[n-t]+pairs(t))));
}
probe(36,pairs(4)+pairs(3),opt[20]);
const wins=Array(12).fill(0);
for(let a=0;a<12;a++)for(let b=a+1;b<12;b++)wins[b<7&&b-a>3?b:a]++;
const maxTeams=wins.filter(x=>x===8).length;
assert.ok(range(maxTeams+1,12).every(k=>pairs(k)+k*(12-k)<8*k));
probe(37,pairs(9)-pairs(5),maxTeams);
function gapScore(total,n,limit,score,combine){
 if(!n)return total?null:0;
 const values=[];
 for(let k=1;k<=limit;k++){
  if(total-k<n-1||total-k>(n-1)*limit)continue;
  values.push(score(k)+gapScore(total-k,n-1,limit,score,combine));
 }
 return combine(...values);
}
probe(38,gapScore(22,10,6,k=>+(k>1),Math.min),gapScore(17,8,5,k=>Math.max(k-2,0),Math.max));

});

test('Independent checks of key steps and changed conditions 39–57',()=>{
 const cases=proofBank.slice(38,57);
const verify = (n,fix,change)=>{
  const row = cases[n-39];
  assert.equal(row.n,n);
  assert.equal(row.fix[1],fix,'№'+n+' исходный шаг');
  assert.equal(row.change[1],change,'№'+n+' перенос');
};
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const sum=xs=>xs.reduce((s,v)=>s+v,0);
const digitSum=n=>sum([...String(n)].map(Number));
const pairs=xs=>xs.flatMap((u,i)=>xs.slice(i+1).map(v=>[u,v]));
const gcd=(u,v)=>v?gcd(v,u%v):u;
const originalCols=range(0,7).map(j=>[j%2,2+(j>>1)%2,4+(j>>2)]);
const newCols=pairs(range(1,4));
for(const row of range(1,4))assert.equal(newCols.filter(pair=>pair.includes(row)).length,3);
verify(39,sum(originalCols.filter(c=>c.includes(0)).map(c=>c.length-1)),Math.max(...newCols.map(([x,y])=>newCols.filter(p=>p.includes(x)&&p.includes(y)).length)));
let representations=0;
for(let first=1;first<84;first++)for(let v=first+1,s=first;s<84;v++)if((s+=v)===84)representations++;
verify(40,range(1,30).find(a=>sum(range(a,a+7))===180),representations);
const roomy=(xs,gap)=>xs.every((x,i)=>!i||x-xs[i-1]>=gap);
const lastOptions=pairs(range(2,8)).map(([x,y])=>[5,2+3*x,2+3*y]).filter(t=>roomy(t,9));
let seats=0;
for(let mask=0;mask<2048;mask++){
 const xs=range(0,10).filter(k=>mask>>k&1);
 if(xs.length===4&&roomy(xs,3))seats++;
}
verify(41,Math.min(...lastOptions.map(t=>t[2])),seats);
let best=Infinity;
for(let all=0;all<=14;all++)for(let ab=0;ab<=14;ab++)for(let ac=0;ac<=14;ac++)for(let bc=0;bc<=14;bc++){
 const single=[18-all-ab-ac,16-all-ab-bc,14-all-ac-bc];
 if(Math.min(...single)<0||sum(single)<16||sum(single)+all+ab+ac+bc!==30)continue;
 best=Math.min(best,all+Math.max(ab,ac,bc));
}
verify(42,range(0,28).find(y=>(28-y)+2*y+3*7===22+20+18),best);
const gaps=range(1,90).filter(d=>(1+1+1+d)%3===0&&(1+1+1+1+d)%4===0);
const bases=range(1,80).filter(x=>2*x%12===0&&2*x>=4*gaps[0]);
verify(43,5*gaps[0],Math.min(...bases.map(x=>sum(range(0,3).map(i=>x+12*i))+3*x)));
const pack=new Int16Array(106*106).fill(-1);pack[0]=0;
for(let d=3;d<=105;d++){
 if(d%3&&d%5)continue;
 for(let r=105;r>=0;r--)for(let b=105;b>=0;b--){
  const k=r*106+b;if(pack[k]<0)continue;
  if(d%3===0&&r+d<=105)pack[k+106*d]=Math.max(pack[k+106*d],pack[k]+1);
  if(d%5===0&&b+d<=105)pack[k+d]=Math.max(pack[k+d],pack[k]+1);
 }
}
verify(44,sum(range(1,50).filter(x=>x%5===0).slice(0,9)),pack[pack.length-1]);
let least=Infinity,most=0;
for(let a=1;a<18;a++)for(let b=a+1;b<18;b++)for(let c=b+1;c<18;c++)for(let d=c+1;d<25;d++){
 if(a*b>=100&&d*(d+1)<=300)least=Math.min(least,d);
 if(a*b>=50&&c*d<=180)most=Math.max(most,a+b+c+d);
}
verify(45,least,most);
const primes=range(2,20).filter(x=>range(2,x-1).every(k=>x%k!==0));
const fits7=range(8,150).filter(x=>x%7===0&&[4,9,25,121].every(a=>gcd(x,a)===1));
verify(46,Math.max(...fits7),primes[5]**2);
const gp=(a,b,c)=>a*b*c>0&&a*c===b*b&&a!==c;
const digits=x=>[...String(x)].map(Number);
const suffixes=range(100,999).filter(x=>new Set(digits(248000+x)).size===6&&gp(...digits(x)));
const fours=range(1000,9999).filter(x=>{const [a,b,c,d]=digits(x);return a<b&&gp(a,b,c)&&gp(b,c,d)});
verify(47,suffixes.length,fours.length);
const suitable=k=>range(1,100).filter(m=>range(1,m+3).filter(x=>x*x-(m+4)*x+3*m+k===0).length===2);
verify(48,suitable(19).length,Math.min(...suitable(39)));
const denom=range(1,100).find(q=>range(1,q).some(p=>5*p>2*q&&(p+q)**2<2*q*q));
verify(49,29*(17*41-12*58)+12*(29*58-41*41),denom);
const totals=range(0,5).map(k=>18*4**k);
let count=0;
for(let x=1;3*x<=100;x++)for(let y=x;x+2*y<=100;y++)for(let z=y;z+y+x<=100;z++)if(totals.includes(x*x+y*y+z*z))count++;
verify(50,(27-4**2)%4,count);
let largest=0;
for(let n=2;n<=36;n++)for(let m=2;m<=20;m++){
 const score=70*n-72*(n-1);
 if(score>=0&&score<=100&&40*m+score===43*(m+1))largest=Math.max(largest,n+m);
}
verify(51,range(0,100).find(v=>52*8+v===54*9),largest);
const firstSizes=range(1,60).filter(x=>x%3===0&&range(1,60-x).some(y=>y%5===0&&2*(x/3+4*y/5)>x+y));
verify(52,range(1,70).find(y=>y%4===0&&2*(28+3*y/4)>70+y),Math.max(...firstSizes));
const bins=new Map();
function containers(h,m,l){
 if(h+m+l===0)return 0;
 const key=[h,m,l].join(',');if(bins.has(key))return bins.get(key);
 let min=Infinity;
 for(let i=0;i<=Math.min(h,1);i++)for(let j=0;j<=Math.min(m,2);j++)for(let k=0;k<=Math.min(l,3);k++){
  if(i+j+k===0||6*i+4*j+3*k>10)continue;
  min=Math.min(min,1+containers(h-i,m-j,l-k));
 }
 bins.set(key,min);return min;
}
verify(53,Math.max(...range(0,22).filter(m=>containers(0,m,22-m)<=8)),containers(4,4,13));
const original=[32,33,34,35,36,37,43,50,60,90];
assert.equal(sum(original),450);
const reduced=n=>n%10?n:n/10;
assert.equal(sum(original.map(reduced)),270);
const small=[10,20,30,40,61,79];assert.equal(sum(small),240);assert.equal(sum(small.map(reduced)),150);
let removed=0;
for(let mask=0;mask<512;mask++){
 const xs=range(1,9).filter(i=>mask>>(i-1)&1).map(v=>v*10);
 if(sum(xs)-sum(xs.map(reduced))===240-150)removed=Math.max(removed,xs.length);
}
verify(54,sum(original.filter(x=>x%10)),removed);
const minimum=range(1000,9999).reduce((a,b)=>a*digitSum(b)<b*digitSum(a)?a:b);
verify(55,Math.min(...range(100,999).map(n=>n-10*digitSum(n))),minimum);
let perms=0;
for(let n=10000;n<=99999;n++)if(digits(n).sort().join('')==='36689')perms++;
verify(56,perms,range(100,999).filter(x=>digits(x).reduce((p,v)=>p*v,1)===144).length);
const avg=n=>sum([n-1,n,n+1].map(digitSum))/3;
for(let d=1;d<=8;d++)assert.equal(avg(10*d+9)-d,cases[18].fix[1]);
verify(57,avg(59)-5,range(11,98).filter(n=>n===5*avg(n)).length);

});

test('Independent checks of key steps and changed conditions 58–76',()=>{
 const cases=proofBank.slice(57,76);
const check=(n,x,y)=>{
 const c=cases[n-58];
 assert.equal(c.n,n);
 assert.equal(c.fix[1],x,'Проверка шага №'+n);
 assert.equal(c.change[1],y,'Новое условие №'+n);
};
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const sum=v=>v.reduce((a,b)=>a+b,0);
const digits=n=>sum(Array.from(String(n),Number));
const count=(v,p)=>v.filter(p).length;
const pairs=v=>v.flatMap((x,i)=>v.slice(i+1).map(y=>[x,y]));
const distances=v=>pairs(v).map(([a,b])=>b-a);
const subsets=(a,f)=>{
 const go=(i,v)=>{
  if(i===a.length){f(v);return;}
  go(i+1,v);go(i+1,[...v,a[i]]);
 };
 go(0,[]);
};
const enumerate=(domains,visit)=>{
 const go=v=>{if(v.length===domains.length)visit(v);else for(const x of domains[v.length])go([...v,x]);};
 go([]);
};
const repeated=(a,n)=>Array(n).fill(a);
// 58. Прямой подсчёт десятичных записей
check(58,count(range(1000,9999),x=>digits(x)===28),count(range(100,999),x=>{
 let s=0;while(x>=10){x=digits(x);s++}return x===1&&s===3;
}));
// 59. Все пути без выхода за нижнюю границу
const paths=(n,a)=>{
 const rows=[];
 const go=v=>{
  const last=v.at(-1);
  if(v.length===n){if(last===a)rows.push(v);return;}
  if(last>1)go([...v,last-1]);go([...v,last+1]);
 };
 go([a]);return rows;
};
check(59,Math.max(...paths(11,1).filter(v=>v[5]===4).map(sum)),new Set(paths(7,2).map(sum)).size);
// 60. Восстановление исходного ряда и перебор четвёрок
const circle=[5];
for(const avg of [4.5,6.5,7.5,7,5.5])circle.push(2*avg-circle.at(-1));
let rows=0;
enumerate(repeated(range(1,13),4),v=>{
 if(new Set(v).size===4&&[4,6,7].every((x,i)=>v[i]+v[i+1]===2*x))rows++;
});
check(60,sum(circle.filter((_,i)=>i%2===0)),rows);
// 61. У каждой задачи сравниваем реальные дни решения
const common=n=>{
 const first=[],last=[];
 for(let d=1;first.length<n;d++){
  first.push(...Array(2*d).fill(d));last.push(...Array(2*d+1).fill(d));
 }
 return count(range(0,n-1),i=>first[i]===last[n-1-i]);
};
check(61,common(288),count(range(100,150),n=>common(n)===4));
// 62. Все варианты разбиения строки на блоки
let best=-Infinity,pluses=-1;
const blocks=(n,rem,total,p)=>{
 if(!rem){if(n===8)best=Math.max(best,total);if(n===10&&total===108)pluses=Math.max(pluses,p);return;}
 for(let i=1;i<=Math.min(n===8?2:3,rem);i++){
  const v=Number('1'.repeat(i));
  blocks(n,rem-i,total+v,p+Number(rem!==n));
  if(n===10&&rem!==n)blocks(n,rem-i,total-v,p);
 }
};
blocks(8,8,0,0);blocks(10,10,0,0);check(62,best,pluses);
// 63. Точное округление через целую часть
const display=(k,n)=>Math.floor((200*k+n)/(2*n));
const k48=range(0,48).filter(k=>display(k,48)===63);
assert.equal(k48.length,1);
check(63,display(k48[0],51),count(range(0,400),k=>display(k,400)===63&&display(k,405)===62));
// 64. Возможные составы и число прошедших
const wins=(n,b)=>sum(range(1,n-1).map(a=>a%4===0?count(b,t=>t%3===0&&(n-t)%10===0&&2*t/3+9*(n-t)/10>3*a/4+n-a):0));
check(64,wins(120,[60]),wins(90,range(1,89)));
// 65. Все упорядоченные наборы с повторениями
const scores=(n,cap,evalSet)=>{
 let record=0;
 const go=v=>{
  if(v.length===n){record=Math.max(record,evalSet(v));return;}
  for(let x=v.at(-1)||1;x<=cap;x++)go([...v,x]);
 };
 go([]);return record;
};
check(65,scores(7,10,v=>new Set(v).size===7?sum(v):0),scores(6,9,v=>sum(v.slice(1,-1))===27?new Set(v).size:0));
// 66. Перебор распределений меньших оценок и построение в изменённой задаче
const twos=new Set();
for(let a=0;a<=13;a++)for(let b=0;b<=13-a;b++)if(2*a+3*b+4*(13-a-b)+35===72+80-90)twos.add(a);
assert.equal(twos.size,1);
const grades=[[5,5],[5,5],[5,5],[2,2],[2,2],[2,5],[2,5],[2,5],[5,2],[5,4]];
assert.deepEqual([sum(grades.map(z=>z[0])),sum(grades.map(z=>z[1])),sum(grades.map(z=>Math.max(...z)))],[35,40,44]);
const perfect=count(grades,([a,b])=>a===5&&b===5);
assert.ok(5*(perfect+1)+2*(9-perfect)>35+40-44);
check(66,[...twos][0],perfect);
// 67. Парные тренировки
const matches=v=>sum(v.map(x=>pairs(range(1,x)).length));
let minMatches=Infinity;
enumerate([range(7,15),...repeated(range(1,9),3)],v=>{if(sum(v)===18)minMatches=Math.min(minMatches,matches(v));});
check(67,matches([6,6,5,3,3])-matches([5,5,5,4,4]),minMatches);
// 68. Поиск по всем подмножествам
const stones=[3,7,9,13,17,19,21,23];let triples=0,product=0;
subsets(stones,v=>{
 if(v.length===3&&sum(v)===57)triples++;
 if(v.length===2)product=Math.max(product,sum(v)*(sum(stones)-sum(v)));
});
check(68,triples,product);
// 69. Расход плиток
const area=v=>sum(v.map(x=>x*x));let mostTiles=0;
enumerate(repeated(range(2,8),4),v=>{if(sum(v)===21)mostTiles=Math.max(mostTiles,area(v));});
check(69,area([3,12])-area([5,10]),mostTiles);
// 70. Все перестановки без неподвижных точек
let prize=0;
enumerate(repeated(range(1,6),6),v=>{if(new Set(v).size===6&&v.every((x,i)=>x!==i+1))prize=Math.max(prize,sum(v.map((x,i)=>x*(i+1))));});
check(70,area([2,1,4,3,6,7,5].map((x,i)=>x-1-i)),prize);
// 71. Полная стоимость планов
const cost=v=>sum(v.map((x,i)=>x*x*(i+1)));
const prices=[[17,8,5],[16,9,5],[16,8,6]].map(cost);
let cheapest=Infinity;
enumerate(repeated(range(1,20),3),v=>{if(sum(v)===22)cheapest=Math.min(cheapest,cost(v));});
check(71,count(prices,x=>x===Math.min(...prices)),cheapest);
// 72. Соседство с замыканием круга
const around=v=>sum(v.map((x,i)=>x*v[(i+1)%v.length]));let bestCycle=0;
enumerate(repeated(range(1,18),4),v=>{if(sum(v)===21)bestCycle=Math.max(bestCycle,around(v));});
check(72,around([11,16,1,1,1])-around([11,1,16,1,1]),bestCycle);
// 73. Фотосъёмка
const covers=(plans,days)=>plans.every(([a,b])=>days.some(d=>a<=d&&d<=b));
const bloom=[[1,4],[2,5],[4,6],[5,7],[6,11],[7,10],[8,12],[10,13],[11,14],[13,16],[15,19],[17,20],[19,21]];
let least=Infinity;
subsets(range(1,13),days=>{if(days.length<least&&covers([[1,3],[3,6],[4,5],[5,9],[7,10],[10,12],[11,13]],days))least=days.length;});
check(73,count(range(1,21),d=>covers(bloom,[4,7,12,16,d])),least);
// 74. Запрещённые делители
const odd=x=>x%2?x:odd(x/2);
let antichain=0;
subsets(range(1,15),v=>{if(v.length>antichain&&v.includes(3)&&pairs(v).every(([a,b])=>b%a))antichain=v.length;});
check(74,count(range(1,22),x=>odd(x)===odd(12)),antichain);
// 75. Независимая проверка сумм, включая равные слагаемые
const allowed=v=>v.every(a=>v.every(b=>!v.includes(a+b)));
const free=new Set();let biggest=0;
const grow=(v,stop,visit)=>{
 if(!allowed(v))return;
 visit(v);
 for(let x=(v.at(-1)||0)+1;x<=stop;x++)grow([...v,x],stop,visit);
};
grow([],19,v=>{if(v.length===9)free.add(count(range(1,19),x=>!v.includes(x)&&!v.includes(v[0]+x)));});
assert.equal(free.size,1);
grow([],16,v=>{if(v.includes(16))biggest=Math.max(biggest,v.length);});
check(75,[...free][0],biggest);
// 76. Уникальность измерений, поиск линейки с семью метками
const missing=range(1,11).filter(x=>!distances([0,1,4,9,11]).includes(x));
assert.equal(missing.length,1);
const ruler=v=>{
 if(new Set(distances(v)).size!==v.length*(v.length-1)/2)return false;
 if(v.length===6)return new Set(distances([...v,21])).size===21;
 for(let x=v.at(-1)+1;x<=20;x++)if(ruler([...v,x]))return true;
 return false;
};
check(76,missing[0],ruler([0])?'да':'нет');

});

test('Independent checks of key steps and changed conditions 77–95',()=>{
 const cases=proofBank.slice(76,95);
const verify=(n,fix,change)=>{
 const task=cases.find(t=>t.n===n);
 assert.equal(task.fix[1],fix,'fix '+n);
 assert.equal(task.change[1],change,'change '+n);
};
const range=(n,s=1)=>Array.from({length:n},(_,i)=>s+i);
const sum=v=>v.reduce((a,b)=>a+b,0);
function subsets(items,predicate){
 const out=[];
 for(let mask=0;mask<2**items.length;mask++){
  const chosen=items.filter((x,i)=>(mask>>i)&1);
  if(predicate(chosen))out.push(chosen);
 }
 return out;
}
const lengths=v=>v.map(x=>x.length);
const validFlags=v=>!v.some(x=>v.some(y=>x<y&&v.includes(2*y-x)));
verify(77,range(4,5).filter(i=>validFlags([1,3,4,i])).length,
 Math.max(...lengths(subsets(range(9),v=>[1,2,4].every(x=>v.includes(x))&&validFlags(v)))));
const weights=v=>new Set(subsets(v,()=>true).map(sum));
const vals=weights([1,2,4,9,16]);
verify(78,[...weights([1,1,2,6,8,11,15])].filter(x=>x>0&&x<6).length,range(33).find(x=>!vals.has(x)));
function seats(w,h){
 const near=(x,y)=>Math.abs(x%w-y%w)<=1&&Math.abs(Math.floor(x/w)-Math.floor(y/w))<=1;
 const valid=v=>!v.some(x=>v.some(y=>x!==y&&near(x,y)));
 return Math.max(...lengths(subsets(range(w*h,0),valid)));
}
verify(79,seats(2,5),seats(5,3));
const covered=(edge,stations)=>stations.includes(edge%10)||stations.includes(Math.floor(edge/10));
verify(80,[15,16,17,27,37,47,48].filter(x=>covered(x,[1,7])).length,
 Math.min(...lengths(subsets(range(8),v=>[15,16,48].every(x=>covered(x,v))))));
function tiles(free,w){
 if(!free.length)return 0;
 const [x,...rest]=free;
 let best=tiles(rest,w);
 for(const y of rest)if(y===x+w||y===x+1&&x%w!==w-1)best=Math.max(best,1+tiles(rest.filter(t=>t!==y),w));
 return best;
}
const used=[2,3,4,5,9,10,12,13,14,15,16,17,18,19,20,25,21,22,23,24];
verify(81,range(25).filter(x=>x%2===1&&!used.includes(x)).length,tiles(range(14),4));
function cycles(wins){
 const n=wins.length,edges=[];
 for(let x=0;x<n;x++)for(let y=x+1;y<n;y++)edges.push([x,y]);
 for(let mask=0;mask<2**edges.length;mask++){
  const counts=Array(n).fill(0);
  const m=Array.from({length:n},()=>Array(n).fill(false));
  edges.forEach(([a,b],i)=>{if(mask>>i&1)[a,b]=[b,a];counts[a]++;m[a][b]=true});
  if(counts.some((x,i)=>x!==wins[i]))continue;
  let c=0;
  for(let x=0;x<n;x++)for(let y=x+1;y<n;y++)for(let z=y+1;z<n;z++)
   if(m[x][y]===m[y][z]&&m[y][z]===m[z][x])c++;
  return c;
 }
 throw Error('no tournament');
}
verify(82,cycles([4,3,3,2,2,1]),cycles([2,2,2,2,2]));
// For a triangle-free graph, the sum of endpoint degrees of any edge is ≤ n.
// Adding this over all edges gives sum of squared degrees ≤ n times the edge count.
const graphLimit=n=>range(1+n*(n-1)/2,0).filter(edges=>{
 const lower=Math.floor(2*edges/n),higher=2*edges%n;
 return (n-higher)*lower**2+higher*(lower+1)**2<=n*edges;
}).pop();
verify(83,range(4).flatMap(a=>[6,7].map(b=>[a,b])).length,graphLimit(8));
const fuel=[[5,6,9,10],[4,5,7,7],[3,6,7,8],[4,7,9,9]];
function assign(rows,cols){
 if(!cols.length)return 0;
 return Math.min(...cols.map(j=>rows[0][j]+assign(rows.slice(1),cols.filter(x=>x!==j))));
}
verify(84,Math.min(...fuel.filter((v,i)=>i!==1).map(row=>row[2]-row[0])),assign([[3,4,5],[2,5,7],[4,6,8]],[0,1,2]));
function path(start,target,step){
 const queue=[[start,0]],seen=new Set([String(start)]);
 for(const [state,cost] of queue){
  if(String(state)===String(target))return cost;
  for(const next of step(state))if(!seen.has(String(next))){
   queue.push([next,cost+1]);seen.add(String(next));
  }
 }
 throw Error('no path');
}
const swap=v=>range(v.length-1).map(i=>{const w=v.slice();[w[i-1],w[i]]=[w[i],w[i-1]];return w;});
verify(85,path([4,2,1,5,3],range(5),swap),path([3,5,2,4,1],range(5),swap));
const transfers=v=>v.flatMap((n,i)=>n?[i-1,i+1].filter(j=>j>=0&&j<v.length).map(j=>{const w=v.slice();w[i]--;w[j]++;return w}):[]);
verify(86,3*3-sum([6,1,0]),path([0,6,1,1],[2,2,2,2],transfers));
const nextSums=v=>v.flatMap(a=>v.filter(b=>a<=b&&a+b>v[v.length-1]).map(b=>a+b));
let chains=[[1]],turns=0;
while(!chains.some(xs=>xs.includes(14))){
 chains=chains.flatMap(xs=>nextSums(xs).filter(n=>n<=14).map(n=>xs.concat(n)));
 turns++;
}
verify(87,Math.max(...nextSums([1,2,4,8]).filter(x=>x%2)),turns);
function bestPairs(v,score){
 if(!v.length)return 0;
 return Math.max(...v.slice(1).map(y=>score(v[0],y)+bestPairs(v.slice(1).filter(a=>a!==y),score)));
}
verify(88,9-bestPairs(range(8,2),(a,b)=>a-b),1+bestPairs([2,3,4,5,7,8],Math.min));
function cost(a,b){
 if(!a&&!b)return 0;
 return Math.min(a?1+cost(a-1,b):Infinity,b?1+cost(a,b-1):Infinity,(a%2||b%2)?Infinity:cost(a/2,b/2));
}
const sums=(k,d,x)=>k?Math.max(d?sums(k-1,d-1,x*2):-1,k>d?sums(k-1,d,x+1):-1):x;
verify(89,sums(7,2,0),cost(11,5));
function join(v){
 if(v.length===1)return 0;
 return Math.min(...v.flatMap((x,i)=>v.slice(i+1).map(y=>{
  const w=v.slice();w.splice(i,1);w.splice(w.indexOf(y),1);return x+y+join(w.concat(x+y));
 })));
}
const lengthsAfter=[2,3,5,7,9].map((_,i,v)=>sum(v.slice(0,i+1)));
verify(90,sum(lengthsAfter.slice(1)),join([2,4,5,8]));
const points=(n,a,b)=>Math.floor(n/a)+Math.floor(n/b);
verify(91,points(180,4,7)-points(179,4,7),range(25).find(n=>points(n,3,5)>=7));
const gcd=(a,b)=>b?gcd(b,a%b):a;
const allGcd=(a,b,c)=>[gcd(a,b),gcd(b,c),gcd(c,a)].join();
assert.equal(allGcd(42,30,280),'6,10,14');
assert.equal((42+30+280)%8,0);
let minSum=Infinity;
for(let a=1;a<64;a++)for(let b=1;b+a<64;b++)for(let c=1;a+b+c<64;c++)
 if(allGcd(a,b,c)==='4,6,10')minSum=Math.min(minSum,a+b+c);
verify(92,range(140).find(y=>!((42+y+70)%8)&&allGcd(42,y,70)==='6,10,14'),minSum);
const product=n=>n*(n-1)*(n+1);
verify(93,range(20).filter(k=>!(product(25)%2**k)).length,range(100,2).find(n=>!(product(n)%200)));
verify(94,range(60).find(q=>7*17>3*q&&7*q>16*17),range(40).find(q=>q%2&&range(q).some(p=>p%2&&3*p>q&&5*p<2*q)));
verify(95,Math.max(...range(4).filter(y=>21**2*(4**2+y**2)<=10000)),
 Math.max(...range(10).flatMap(x=>range(10).map(y=>x*x+y*y)).filter(x=>x<=100&&x%3===0)));

});

test('Independent checks of key steps and changed conditions 96–114',()=>{
 const cases=proofBank.slice(95,114);
const check=(n,fix,change)=>{
 const o=cases[n-96];
 assert.equal(o.n,n);assert.equal(o.fix[1],fix,'fix '+n);assert.equal(o.change[1],change,'change '+n);
};
const range=k=>Array.from({length:k},(_,i)=>i);
const sum=v=>v.reduce((a,b)=>a+b,0);
const digits=n=>Array.from(String(n),Number);
const ds=n=>sum(digits(n));
const gcd=(a,b)=>b?gcd(b,a%b):a;
let best=0;
for(const mask of range(1<<9)){
 const den=range(9).filter(i=>mask>>i&1).map(i=>i+2);
 if(sum(den.map(d=>2520/d))===2520)best=Math.max(best,den.length);
}
check(96,(27720/5+27720/10)%5,best);
let prefix=0,least=Infinity,increase=0;
for(let n=10000;n<100000;++n){
 const d=digits(n);
 if(n%2===0&&d.every((x,i)=>!i||x>d[i-1])){
  if(n>=12000&&n<13000)prefix=Math.max(prefix,ds(n));
  if(sum(d)===28)least=Math.min(least,n);
 }
 increase=Math.max(increase,ds(n-46)-ds(n));
}
check(97,prefix,least);
check(98,(ds(23140-46)-ds(23140)+ds(46))/9,increase);
const shift=n=>Number(String(n).slice(-1)+String(n).slice(0,-1));
let first=10;
while(first<=142857&&shift(first)!==first*5)++first;
assert.equal(shift(first),first*5);
check(99,Math.floor(230769/10),digits(first).length);
const free=(len,starts)=>range(2**len).map(i=>i.toString(2).padStart(len,'0').replaceAll('1','2').replaceAll('0','1')).filter(x=>!starts.some(s=>x.startsWith(s))).length;
const starts=['11','121','122','2111'];
check(100,free(4,['11','121','122','211','212']),starts.length+free(5,starts));
const pairs=v=>v.map((x,i)=>10*x+v[(i+1)%v.length]);
const bracelet=[1,3,1,4,2,3,4,3,2,4];
assert.equal(new Set(pairs(bracelet)).size,bracelet.length);
assert(!pairs(bracelet).some(x=>x===12||x%11===0));
const maxLoop=(letters,forbidden)=>{
 let longest=0; const seen=new Set();
 function dfs(first,last){
  if(last===first)longest=Math.max(longest,seen.size);
  for(const c of letters){
   const v=10*last+c;
   if(last===c||forbidden.includes(v)||seen.has(v))continue;
   seen.add(v);dfs(first,c);seen.delete(v);
  }
 }
 for(const first of letters)dfs(first,first);
 return longest;
};
check(101,maxLoop([2,3,4],[]),maxLoop([1,2,3,4],[12]));
const bitDistance=(a,b)=>sum(digits((a^b).toString(2)));
function maxCode(rows,from){
 let longest=rows.length;
 for(let x=from;x<16;++x)if(rows.every(v=>bitDistance(v,x)>=3))longest=Math.max(longest,maxCode([...rows,x],x+1));
 return longest;
}
const col=[1,0,1,0,0];
check(102,sum(col.map((v,i)=>col.slice(i+1).filter(x=>x!==v).length)),maxCode([],0));
const products=[];
for(let a=2;a<30;a++)for(let b=a+1;b<=30;b++)products.push([a,b]);
check(103,products.filter(([a,b])=>a*b===12&&a%6&&b%6).length,range(9).find(k=>products.every(([a,b])=>a*b%2**k||a%8===0||b%8===0)));
const extra=(s,m,l)=>{
 let least=s;
 for(let i=0;i*l<=s;i++)for(let j=0;j*m<=s-i*l;j++)least=Math.min(least,i+j+s-i*l-j*m);
 return Math.floor(s/l)+Math.floor((s%l)/m)+(s%l)%m-least;
};
check(104,extra(18,5,8),range(30).find(n=>extra(n,7,11)>0));
let guaranteed=60;
for(let a=1;a<12;++a)for(let b=1;b<20;++b)if(gcd(a,12)===1&&gcd(b,20)===1)guaranteed=gcd(guaranteed,5*a+3*b);
check(105,(3/4+5/8)*8,guaranteed);
const reflect=v=>v.map(x=>2*sum(v)/v.length-x);
check(106,reflect([2,5,8]).filter(x=>[2,5,8].includes(x)).length,sum(reflect([3,9,12]).map(x=>(x+2)**2)));
const quad=(n,m)=>n*n+n+m;
check(107,quad(87,41)/43,Math.max(...range(101).filter(n=>quad(n,17)%19===0)));
check(108,Number(2n**341n%341n),Number(2n**90n%91n));
const weights=[1,3,9,27,81];
const placing=t=>range(3**5).map(k=>weights.map((w,i)=>(Math.floor(k/3**i)%3-1)*w)).filter(v=>sum(v)===t);
assert.equal(placing(50).length,1);assert.equal(placing(65).length,1);
check(109,sum(placing(65)[0].slice(1))/3,placing(50)[0].filter(x=>x<0).length);
function meetings(start,n){
 const met=new Set();
 for(let i=0;i<n;++i){
  const v=start.map(x=>(x-1+i)%n+1);
  for(const a of v)for(const b of v)if(a<b)met.add(10*a+b);
 }
 return met;
}
let missed=36;
for(let b=2;b<9;b++)for(let c=b+1;c<=9;c++)missed=Math.min(missed,36-meetings([1,b,c],9).size);
check(110,[...meetings([1,2,3],7)].filter(p=>digits(p).includes(2)).length,missed);
const square=[8,1,6,3,5,7,4,9,2],oddSquare=square.map(x=>2*x+1);
for(const v of [square,oddSquare])for(const line of ['012','345','678','036','147','258','048','246'])assert.equal(sum([...line].map(i=>v[+i])),sum(v)/3);
check(111,square[0]+square[8],oddSquare[8]);
const chain=(a,b)=>{
 const path=[[a,b]];
 while(a!==b){if(a>b)a-=b;else b-=a;path.push([a,b]);}
 assert.deepEqual([a,b],[1,1]);return path;
};
check(112,chain(47,29)[2][1],chain(37,16).length-1);
function box(start,until){
 const results=[];
 function scan(v,h){
  if(new Set(v).size===1)results.push(h);
  if(h.length>=until)return;
  for(let r=0;r<3;r++){
   const p=v.map((a,i)=>a+(i===r?2:-1));
   if(Math.min(...p)>=0)scan(p,[...h,r]);
  }
 }
 scan(start,[]);return results;
}
const counts=new Set(box([13,7,1],6).filter(h=>h.length===6).map(h=>h.filter(i=>i===1).length));
assert.equal(counts.size,1);
check(113,[...counts][0],Math.min(...box([9,6,0],4).map(h=>h.length)));
const team=[1,4,6,7,10,11,13,16];
const cubes=v=>sum(v.map(x=>(x+8)**3));
check(114,cubes([2,3,5,8])-cubes([1,4,6,7]),sum(team.map(x=>(x+1)**4-x**4)));


});
