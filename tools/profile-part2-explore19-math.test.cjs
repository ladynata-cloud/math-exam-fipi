'use strict';
// Enumerate the small cases independently of each interactive model.
const {test}=require('node:test');
test('№19 · AB calculations',()=>{
 const assert=require('node:assert/strict');
 require('../ege-profil/part-two/numbers-explore-ab.js');
 const labs=globalThis.Profile19Experiments;
 const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
 const count=(a,b,f)=>range(a,b).filter(f).length;
 const gcd=(x,y)=>y?gcd(y,x%y):x;
 const sum=x=>[...String(x)].reduce((a,c)=>a+Number(c),0);
 const check=(k,result)=>assert.equal(result,labs[k].answer,k);
 const perm=a=>a.length?a.flatMap(x=>perm(a.filter(y=>y!==x)).map(p=>[x,...p])):[[]];
 const h={tiles:JSON.stringify,table:(a,b)=>JSON.stringify(b),bars:JSON.stringify,btn:(k,t)=>String(t),row:s=>s,note:s=>s,frac:(x,y)=>x+'÷'+y};
 const V=(id,s)=>labs[id].view(s,h);
 check('A1',count(1,13,u=>180%u===0&&gcd(u,180/u)===1));
 for(let mask=0;mask<32;mask++){
  const side=range(0,4).map(i=>mask>>i&1);
  const u=[2,2,3,3,5].reduce((p,f,i)=>side[i]?p:p*f,1);
  assert.ok(V('A1',{side}).includes('НОД = '+gcd(u,180/u)+' '));
 }
 const powers=range(0,15).filter(k=>{
  const n=9*2**k;return Number.isInteger(Math.sqrt(72*n))&&Math.round(Math.cbrt(12*n))**3===12*n;
 });
 assert.ok(powers.length>2);
 for(let i=1;i<powers.length;i++)check('A2',powers[i]-powers[i-1]);
 for(let k=0;k<=15;k++){const view=V('A2',{k});assert.equal(view.includes('· квадрат')&&view.includes('· куб'),powers.includes(k));}
 check('A3',range(1,200).find(n=>count(1,n,x=>n%x===0)===12&&count(2,n,x=>n%x===0&&count(1,x,y=>x%y===0)===2)===2));
 const ticketState={i:0};
 for(let n=5;n<=120;n+=8)labs.A4.act(ticketState,'r'+n%12);
 assert.equal(ticketState.i,15);
 check('A4',count(1,120,n=>n%8===5&&n%12===9));
 check('A5',range(1,30).find(n=>(2**n+3**n)%77===0));
 for(let n=1;n<=30;n++)for(const m of [7,11])assert.ok(V('A5',{n}).includes(JSON.stringify([m,2**n%m,3**n%m,(2**n+3**n)%m])));
 check('A6',Math.max(...range(1,2026).map(n=>gcd(5*n+34,3*n+12))));
 let fact=1n;const zs=new Set();
 for(let n=1;n<=125;n++){
  fact*=BigInt(n);zs.add(String(fact).match(/0*$/)[0].length);
 }
 check('A7',count(1,31,v=>!zs.has(v)));
 check('B1',new Set(perm([7,4,3]).map(a=>Number(a.join(''))-Number(a.reverse().join(''))).filter(v=>v>0)).size);
 check('B2',count(780,799,n=>n+sum(n)===n+9+sum(n+9)));
 for(let n=780;n<=799;n++)assert.equal(V('B2',{n}).includes('совпали'),n+sum(n)===n+9+sum(n+9));
 const blocks=[14,21,28,35,42,49];
 check('B3',blocks.flatMap(a=>blocks.filter(b=>a<b&&(100*a+b)%21===0&&(100*b+a)%21===0)).length);
 check('B4',count(1000,1999,n=>n===9*(100+n%100)));
 const carries=new Set();
 for(const a of [1299,9219,9921,9912])for(const b of [1299,9219,9921,9912]){
  const c=(V('B5',{a,b}).match(/\+1/g)||[]).length;
  assert.equal(sum(a+b)+9*c,42);
  if(sum(a+b)===24)carries.add(c);
 }
 assert.deepEqual([...carries],[labs.B5.answer]);
 check('B6',perm([0,1,2,3,4,8]).filter(a=>a[0]&&a[4]===1&&a[5]===2&&Number(a.join(''))%99===0).length);
 check('B7',range(1,5).reduce((t,x)=>t+count(1,5,y=>{
  const a=[9,x,6-x,9,y,6-y,9];
  return y!==x&&range(0,4).every(i=>a[i]+a[i+1]+a[i+2]<=15);
 }),0));
});
test('№19 · CD calculations',()=>{
 {
  const assert=require('node:assert/strict');
  require('../ege-profil/part-two/numbers-explore-cd.js');
  const l=globalThis.Profile19Experiments;
  const range=(first,last)=>Array.from({length:last-first+1},(_,i)=>i+first);
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const gcd=(a,b)=>b?gcd(b,a%b):a;
  const check=(id,expected)=>assert.equal(l[id].answer,expected,id);
  // C1–C7: independently enumerate all small instances.
  const ys=range(1,34).filter(y=>range(1,54).some(x=>7*x+11*y===382));
  const p=structuredClone(l.C1.init);
  for(p.y=1;p.y<=34;p.y++)l.C1.act(p,'mark');
  assert.deepEqual(p.found,ys);
  check('C1',ys.length);
  // Any five consecutive reachable sums suffice to fill all larger sums.
  const can=x=>range(0,Math.floor(x/8)).some(y=>(x-8*y)%5===0);
  assert.ok(range(28,32).every(can));
  check('C2',range(1,32).filter(x=>!can(x)).length);
  check('C3',range(2,31).filter(x=>range(1,x-1).some(y=>x*x-y*y===60)).length);
  check('C4',range(1,12).find(D=>range(1,15).flatMap(x=>range(1,16).filter(y=>(x-3)*(y-4)===-D)).length===5));
  const den=range(13,24).filter(x=>range(x+1,156).some(y=>12*(x+y)===x*y));
  const frac=structuredClone(l.C5.init);
  for(frac.x=13;frac.x<=24;frac.x++)l.C5.act(frac,'save');
  assert.deepEqual(frac.ok,den.map(x=>x-12));
  check('C5',den.length);
  check('C6',range(1,28).filter(n=>gcd(3*n+2,5*n+8)===1).length);
  check('C7',sum(range(1,25).map(n=>Math.min(...range(1,5).map(x=>Math.abs(x*x-n))))));
  // D1. Full bound, rejected moves, witness and all possible smaller caps.
  const st=structuredClone(l.D1.init);
  assert.equal(sum(st.piles),84);
  l.D1.act(st,'up');assert.equal(sum(st.piles),90);
  assert.match(l.D1.act(st,'take1'),/разница будет всего 3/);
  assert.equal(sum(st.piles),90);
  l.D1.act(st,'take0');assert.equal(sum(st.piles),89);
  assert.ok(st.piles.every((x,i,a)=>i===0?x>0:x-a[i-1]>=4));
  check('D1',Math.max(...st.piles));
  const possible=(k,cap,left)=>k===0?left===0:cap>0&&range(1,cap).some(x=>possible(k-1,x-4,left-x));
  assert.equal(possible(6,24,89),false);
  let best=Infinity;
  const sticks=(a=[])=>{
   if(a.length===5){
    const all=a.every((x,i)=>a.every((y,j)=>a.every((z,k)=>i===j||i===k||j===k||x+y>z)));
    if(all)best=Math.min(best,sum(a));
   }else for(let x=(a.at(-1)||0)+1;sum(a)+x<=30;x++)sticks(a.concat(x));
  };
  sticks();check('D2',best);
  const cards=[];
  for(let s=1;s<=32;s++)for(let r=1;r<=32;r++){
   const b=range(-11,r).filter(i=>i%4===0),red=range(-7,2*s).filter(i=>i%2===0);
   if(b.length>=s&&b.at(-1)===r&&red.length>=r)cards.push(r+s);
  }
  check('D3',Math.max(...cards));
  const board=range(1,9).map(x=>2*x).concat(30);
  check('D4',board.length);
  for(const m of [12,10,11]){
   assert.equal(sum(board),m*board.length);
   if(m===12)board.pop();else board.shift();
  }
  assert.ok(range(11,30).every(n=>10*(n-1)-11*(n-2)<2));
  const env=[[11,14,15],[5,10,12,13],[1,2,3,4,6,7,8,9]];
  check('D5',env.length);
  assert.equal(new Set(env.map(a=>a.length)).size,3);
  assert.ok(env.every(a=>sum(a)===40));
  assert.deepEqual(env.flat().sort((a,b)=>a-b),range(1,15));
  for(const n of range(4,15)){
   const min=range(1,15).find(k=>sum(range(16-k,15))>=120/n);
   assert.ok(sum(range(min,min+n-1))>15);
  }
  const prod=n=>Math.max(n,...range(2,Math.max(2,n-2)).filter(i=>i<=n-2).map(i=>i*prod(n-i)));
  check('D6',prod(14));
  const factors=structuredClone(l.D6.init);
  for(const key of ['split0','split1','split3','split5','swap','swap']){
   l.D6.act(factors,key);assert.equal(sum(factors.parts),14);
  }
  assert.equal(factors.parts.reduce((p,x)=>p*x,1),l.D6.answer);
  let sets=0;
  for(let mask=0;mask<4096;mask++){
   const a=range(1,12).filter(i=>mask&(1<<(i-1)));
   if(a.length===6&&a.every(x=>a.every(y=>x===y||![12,13].includes(x+y))))sets++;
  }
  check('D7',sets);
 }
});
test('№19 · EF calculations',()=>{
 const assert=require('node:assert/strict');
 require('../ege-profil/part-two/numbers-explore-ef.js');
 const L=globalThis.Profile19Experiments;
 const seq=n=>Array.from({length:n},(_,i)=>i);
 const sum=a=>a.reduce((x,y)=>x+y,0);
 const answer=(id,x)=>assert.equal(L[id].answer,x,id);
 const stub={row:a=>a,tiles:a=>a.join(' '),table:(a,b)=>JSON.stringify([a,b]),note:a=>a,bars:a=>a.join(' '),btn:(k,n)=>'<button data-act="'+k+'">'+n+'</button>'};
 function check(id,s){
  const l=L[id],html=l.view(s,stub),hint=l.hint(s),feedback=l.error(id==='E5'?'да':l.answer-1,s);
  assert(html.length>25&&hint.length>15&&feedback.length>15&&!/undefined|NaN|Infinity/.test([html,hint,feedback].join(' ')),id+JSON.stringify(s));
 }
 function act(id,s,k){L[id].act(s,String(k));return s;}
 for(const id of ['E1','E7']){
  const stop=id==='E1'?2:1;
  function visit(s){
   check(id,s);
   if(s.a.length===stop){answer(id,sum(s.a));return;}
   for(let i=0;i<s.a.length;i++)for(let j=i+1;j<s.a.length;j++){
    const t=structuredClone(s);
    act(id,t,i);check(id,t);act(id,t,j);visit(t);
   }
  }
  visit(L[id].init);
 }
 let best=Infinity;
 for(let b=0;b<256;b++){
  const s=structuredClone(L.E2.init),lit=Array(8).fill(false);
  for(let i=0;i<8;i++)if((1<<i)&b){
   act('E2',s,i);lit[i]=!lit[i];lit[(i+1)%8]=!lit[(i+1)%8];
  }
  check('E2',s);
  if(lit.map(Number).join('')==='10100110')best=Math.min(best,s.moves);
 }
 answer('E2',best);
 let values=new Set([1]),press=0;
 while(!values.has(23)){
  values=new Set([...values].flatMap(x=>[2*x,x+1]));press++;
 }
 answer('E3',press);
 const back=structuredClone(L.E3.init);
 while(back.path.at(-1)>1){check('E3',back);act('E3',back,back.path.at(-1)%2?'minus':'half');}
 assert.equal(back.path.length,1+press);
 function walk(s){
  check('E4',s);let m=0;
  for(const k of [0,1,2]){
   const t=act('E4',structuredClone(s),k);
   if(t.gaps.length===s.gaps.length)continue;
   assert(t.gaps.at(-1)<s.gaps.at(-1));assert.equal(sum(t.a),12);m=Math.max(m,1+walk(t));
  }
  return m;
 }
 answer('E4',walk(L.E4.init));
 function play(s){
  check('E5',s);
  for(let i=0;i<2;i++)for(let j=1;j<=Math.min(4,s.a[i]);j++){
   const t=act('E5',structuredClone(s),i+'-'+j);
   assert(sum(t.before)>0&&t.a.every(x=>x>=0)&&t.reply[1]>=1&&t.reply[1]<=4);
   assert.equal(t.a[0]%5,t.a[1]%5);play(t);
  }
 }
 play(L.E5.init);answer('E5','нет');
 const bits=structuredClone(L.E6.init);
 for(const b of seq(16)){for(const i of seq(4))if((1<<i)&b)act('E6',bits,i);check('E6',bits);for(const i of seq(4))if(bits.bits[i]==='1')act('E6',bits,i);}
 assert.equal(bits.seen.length,8);
 answer('E6',seq(32).filter(n=>!(n&(n<<1))).length);
 let maxAllowed=0;
 for(let set=0;set<65536;set++){
  const v=[0,0,0,0];
  for(let i=0;i<16;i++)if(set&(1<<i))v[(i+1)%4]++;
  if(Math.max(...v)<=2)maxAllowed=Math.max(maxAllowed,sum(v));
 }
 answer('F1',maxAllowed+1);
 const cards=structuredClone(L.F1.init);
 for(let i=1;i<=16;i++){
  check('F1',act('F1',cards,i));
 }
 for(let i=1;i<=16;i++)act('F1',cards,i);
 assert.equal(cards.cards.length,0);
 let count=0;
 for(let b=0;b<1024;b++){
  const s=structuredClone(L.F2.init),w=Array(5).fill(0);
  let k=0;
  for(let i=0;i<5;i++)for(let j=i+1;j<5;j++,k++){
   if((1<<k)&b)act('F2',s,k+'-'+i);
   w[s.flips[k]?j:i]++;
  }
  check('F2',s);
  if(new Set(w).size===1){count++;answer('F2',w[0]);}
 }
 assert(count>0);
 let maxBlue=0;
 for(let i=1;i<=4;i++)for(let j=1;j<=4;j++)for(let k=1;k<=4;k++){
  const l=10-i-j-k;if(l<1||l>4)continue;
  const a=[i,j,k,l],ring=a.map(n=>'R'+'B'.repeat(n)).join('');
  maxBlue=Math.max(maxBlue,[...ring.matchAll(/(?=BBB)/g)].length);
  for(const z of seq(4))for(const w of seq(4)){
   const s={gaps:a.slice(),pick:-1};
   act('F3',s,z);act('F3',s,w);check('F3',s);
   assert.equal(sum(s.gaps),10);assert(s.gaps.every(n=>n>0&&n<5));
  }
 }
 answer('F3',maxBlue);
 const cols=structuredClone(L.F4.init);
 for(const k of seq(6))check('F4',act('F4',cols,k));
 assert.equal(cols.cols.length,6);
 answer('F4',Math.ceil(cols.cols.length/new Set(cols.cols).size));
 let series=0;
 for(let a=1;a<=30;a++)for(let n=2;n<=30;n++){
  if(a<=15&&n<=8)check('F5',{a,n});
  if(sum(seq(n).map(i=>a+i))===30)series++;
 }
 answer('F5',series);
 let triples=0;
 for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)for(let k=j+1;k<8;k++){
  const s={at:[]};
  for(const v of [i,j,k])check('F6',act('F6',s,v));
  if(j-i>=3&&k-j>=3){triples++;assert.equal(s.at.length,3);}else assert(s.at.length<3);
 }
 answer('F6',triples);
 let result=Infinity;
 for(let x=0;x<=5;x++)for(let a=0;a<=6;a++)for(let b=0;b<=5;b++)for(let c=0;c<=5;c++){
  const singles=[7-x-a-b,6-x-a-c,5-x-b-c];
  if(Math.min(...singles)<0||sum(singles)+x+a+b+c!==12)continue;
  const s={x,pairs:[a,b,c],pick:-1};check('F7',s);
  if(sum(singles)>=8)result=Math.min(result,x+Math.max(a,b,c));
 }
 answer('F7',result);
 const clubs=structuredClone(L.F7.init);act('F7',clubs,'plus');act('F7',clubs,0);act('F7',clubs,1);
 assert.deepEqual(clubs.pairs,[1,1,0]);
 console.log('E1–F7 · 14 проверок пройдено');
});
test('№19 · GH calculations',()=>{
 const assert=require('node:assert/strict');
 require('../ege-profil/part-two/numbers-explore-gh.js');
 const labs=global.Profile19Experiments;
 const eq=(key,answer)=>assert.equal(labs[key].answer,answer,key);
 const range=(to,from=1)=>Array.from({length:to-from+1},(_,i)=>i+from);
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const sum=a=>a.reduce((x,y)=>x+y,0);
 const action=(id,list)=>{const s=structuredClone(labs[id].init);for(const key of list)labs[id].act(s,key);return s;};
 eq('G1',range(24).find(y=>[3,4].every(n=>y%n===0)));
 for(const n of [3,4])for(let mask=1;mask<64;mask++){
  const a=[5,17,29,41,53,65].filter((_,i)=>mask&(1<<i));
  if(a.length===n)assert.equal(sum(a)%n,0);
 }
 const g2=action('G2',['plus','plus','plus','red6','plus','plus']);
 assert.equal(sum(g2.red),90);assert.equal(sum(g2.blue),90);
 assert.equal(new Set([...g2.red,...g2.blue]).size,12);
 assert(g2.red.every(n=>n%3===0)&&g2.blue.every(n=>n%5===0));
 assert(sum(range(g2.blue.length+1).map(n=>n*5))>90);
 eq('G2',g2.blue.length);
 let max=0;
 for(let e=5;e<=75;e++)for(let d=4;d<e&&d*e<=300;d++)for(let c=3;c<d;c++)
  for(let b=2;b<c;b++)for(let a=1;a<b;a++)if(a*b>=100)max=Math.max(max,a+b+c+d+e);
 eq('G3',max);
 const composites=range(50,4).filter(n=>range(n-1,2).some(d=>n%d===0));
 let min=Infinity;
 for(const a of composites)for(const b of composites)if(a<b&&gcd(a,b)===1)
  for(const c of composites)if(b<c&&gcd(a*b,c)===1)
   for(const d of composites)if(c<d&&gcd(a*b*c,d)===1)min=Math.min(min,a+b+c+d);
 eq('G4',min);
 let count=0;
 for(let x=1;x<10;x++)for(let y=x+1;y<10;y++)for(let z=y+1;z<10;z++)if(y*y===x*z)count++;
 eq('G5',count);
 const ms=new Set();
 for(let u=1;u<=24;u++)for(let v=u+1;v<=24;v++){
  const m=u+v-4;if(m>0&&u*v===3*m+19)ms.add(m);
 }
 assert.deepEqual([...ms],[19,12]);eq('G6',ms.size);
 eq('G7',range(20).find(q=>range(q).some(p=>5*p>2*q&&7*p<3*q)));
 const sums=[];
 for(let x=1;x<=41;x++)for(let y=x;y<=41;y++)for(let z=y;z<=41;z++)
  if(x*x+y*y+z*z===27*4**3)sums.push(x+y+z);
 assert.deepEqual(sums,[56,72]);eq('G8',Math.min(...sums));
 assert.equal(action('G8',['odd2','half']).n,3);
 assert.equal(action('G8',['half','half','half']).n,0);
 const scores=[];
 for(let n=2;n<=86;n++)for(let m=2;m<=50;m++)for(let x=0;x<=100;x++)
  if(85*n-x===86*(n-1)&&52*m+x===54*(m+1)&&(85*n+52*m)%(n+m)===0)scores.push(x);
 eq('H1',Math.max(...scores));
 let best=0;
 for(let a=1;a<100;a++)for(let b=1;b+a<=100;b++)if(2*a%5===0&&3*b%4===0&&2*(2*a/5+3*b/4)>a+b)best=Math.max(best,a);
 eq('H2',best);
 const capacities=[0,6].map(w=>Math.max(...range(3,0).filter(n=>n*3+w<=10)));
 assert.deepEqual(action('H3',['add4','add3']).load,[6,4]);
 eq('H3',10*(capacities[1]+1)+7*capacities[0]<42?'нет':'да');
 const original=[20,30,40,50,60,46,48,49,53,54];
 assert.equal(new Set(original).size,10);assert.equal(sum(original),450);
 assert.equal(sum(original.map(n=>n%10?n:n/10)),270);
 let changed=0;
 for(let mask=0;mask<512;mask++){
  const a=range(9).filter(d=>mask&(1<<(d-1)));
  if(sum(a)*9===180)changed=Math.max(changed,a.length);
 }
 assert.equal(changed,original.filter(n=>n%10===0).length);eq('H4',changed);
 console.log('Verified 12 G/H experiments.');
});
test('№19 · IJK calculations',()=>{
 const assert=require('node:assert/strict');
 require('../ege-profil/part-two/numbers-explore-ijk.js');
 const labs=globalThis.Profile19Experiments;
 const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
 const sum=a=>a.reduce((s,d)=>s+d,0);
 const ds=n=>sum([...String(n)].map(Number));
 const check=(key,actual)=>assert.equal(actual,labs[key].answer,key);
 const h={tiles:JSON.stringify,table:(a,b)=>JSON.stringify(b),bars:JSON.stringify,btn:(k,t)=>String(t),row:s=>s,note:s=>s,frac:(x,y)=>x+'÷'+y};
 const V=(key,s)=>labs[key].view(s,h);
 const init=k=>JSON.parse(JSON.stringify(labs[k].init));

 const i1=range(200,299).filter(x=>range(200,299).every(y=>x*ds(y)<=y*ds(x)));
 assert.deepEqual(i1,[labs.I1.answer]);
 const i2=range(100,999).filter(x=>[...String(x)].reduce((v,d)=>v*Number(d),1)===36);
 check('I2',i2.length);
 const combo=init('I2');
 for(const a of range(1,9))for(const b of range(1,9)){
  combo.a=a;combo.b=b;labs.I2.act(combo,'keep');labs.I2.act(combo,'keep');
 }
 assert.deepEqual(combo.found,i2.filter(x=>String(x)===[...String(x)].sort().join('')));
 check('I3',range(10,97).filter(a=>3*(a+1)===4*(ds(a)+ds(a+1)+ds(a+2))).length);
 check('I4',range(100,999).filter(n=>ds(n)>=10&&ds(ds(n))===8).length);
 const pathSums=new Set();
 function path(a){
  if(a.length===9){if(a.at(-1)===1)pathSums.add(sum(a));return}
  const u=a.at(-1);path([...a,u+1]);if(u>1)path([...a,u-1]);
 }
 path([1]);check('J1',pathSums.size);
 const walk=init('J1');
 while(Math.max(...walk.a)>2){
  const i=walk.a.indexOf(Math.max(...walk.a)),prior=sum(walk.a);
  labs.J1.act(walk,'p'+i);
  assert.equal(sum(walk.a),prior-2);
 }
 assert.deepEqual(new Set(walk.seen),pathSums);
 const rings=range(1,8).map(t=>[8,11,12,10,8].reduce((a,w)=>[...a,w-a.at(-1)],[t]));
 check('J2',rings.filter(a=>Math.min(...a)>0&&new Set(a).size===6).length);
 let valid=0;
 for(const n of range(15,27)){
  const both=range(1,n).filter(x=>x>6&&x<=12&&n+1-x>8&&n+1-x<=15).length;
  assert.ok(V('J3',{n}).includes('Общих за день · '+both));
  if(both===3)valid++;
 }
 check('J3',valid);
 let maxPlus=-1;
 function blocks(left,value,plus){
  if(!left){if(value===100)maxPlus=Math.max(maxPlus,plus);return}
  for(let k=1;k<=Math.min(left,3);k++){
   const term=[0,1,11,111][k];
   blocks(left-k,value+term,plus+Number(left!==9));
   if(left<9)blocks(left-k,value-term,plus);
  }
 }
 blocks(9,0,0);check('J4',maxPlus);
 const formula=init('J4');
 for(const key of ['3','1','1','-2','-1','-1'])labs.J4.act(formula,key);
 assert.ok(V('J4',formula).includes('Значение · 100'));
 check('K1',range(0,200).filter(k=>Math.round(k/2)===63&&Math.round(100*k/204)===62).length);
 let pairs=0;
 for(let a=1;a<90;a++)for(let b=1;b<90;b++){
  const passed=[3*a/4,90-a,2*b/3,(90-b)*9/10];
  if(passed.every(Number.isInteger)&&passed[0]+passed[1]<passed[2]+passed[3])pairs++;
 }
 check('K2',pairs);
 let different=0;
 function judges(a){
  if(a.length===5){
   if(sum(a)===37&&sum(a.slice(1,-1))===25)different=Math.max(different,new Set(a).size);
   return;
  }
  for(let v=a.at(-1)||1;v<=10;v++)judges([...a,v]);
 }
 judges([]);check('K3',different);
 const vectors=[];
 function scores(a){
  if(a.length===5){vectors.push(a);return}
  for(let v=2;v<=5;v++)scores([...a,v]);
 }
 scores([]);
 const first=vectors.filter(a=>sum(a)===17),second=vectors.filter(b=>sum(b)===18);
 let improvements=6;
 for(const a of first)for(const b of second){
  if(sum(a.map((x,i)=>Math.max(x,b[i])))===21)
   improvements=Math.min(improvements,a.filter((x,i)=>b[i]>x).length);
 }
 check('K4',improvements);
 const swaps=init('K4');
 labs.K4.act(swaps,'p0');labs.K4.act(swaps,'p2');
 assert.deepEqual(swaps.b,[5,5,2,3,3]);
});
