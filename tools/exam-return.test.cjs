// Independent numeric checks for the new content. Human review of reasoning remains separate.
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(process.argv[2]||'.');
const q=require('./profile_questions.json'), near=(a,b)=>assert(Math.abs(a-b)<1e-9);
assert.deepEqual(q.map(v=>v.n),Array.from({length:19},(_,i)=>i+1));
for(const item of q) for(const field of ['title','q','ask','why','next','to']) assert(item[field].trim());
for (const n of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19]){
 const ans=q[n-1].why
 switch(n){
 case 1:assert.deepEqual([104/2,256/2,(256-104)/2],[52,128,76]);assert(ans.includes('76°'));break;
 case 2:assert.deepEqual([3+5-(-1+5),-1-2],[4,-3]);break;
 case 3:near(Math.hypot(3,4,12),13);break;
 case 4:assert.deepEqual(Array.from({length:10},(_,i)=>i+1).filter(x=>(x%2===0)!==(x%3===0)),[2,3,4,8,9,10]);break;
 case 5:near(1-.2**2,.96);near(.8+.2,1);break;
 case 6:for(const v of [4,-4])near(Math.log2(v*v),4);break;
 case 7:for(let x=-9;x<=9;x++)assert.equal(Math.sqrt((x-3)**2)===x-3,x>=3);break;
 case 8:near(5*2-13,-3);break;
 case 9:near((Math.SQRT2*10)**2/10,20);break;
 case 10:near(48/5,9.6);break;
 case 11:near(3*-4,-12);break;
 case 12:for(let j=0;j<200;j++)assert((j/100-3)**2>1);break;
 case 13:for(const x of [Math.PI/6,5*Math.PI/6])near(Math.sin(x),.5);break;
 case 14:near(Math.acos(2/Math.sqrt(6)),Math.asin(1/Math.sqrt(3)));break;
 case 15:assert(Number.isNaN((2-2)/(2-2)));break;
 case 16:near((100-30)*1.1,77);near(100*1.1-30,80);break;
 case 17:assert.equal(45+135,180);assert.notEqual(90+135,180);near(Math.hypot(10,3),Math.sqrt(109));break;
 case 18:for(const a of [-3,0,3])for(const x of [0,2*a])near((x-a)**2,a*a);break;
 case 19:assert(90>(90+70)/2&&(40+50+70)/3>(40+50)/2);break;
 }
}
const d=path.join(root,'ege-profil/part-two');
for(const f of ['numbers-explore-gh','numbers-workshop-data','numbers-extensions','numbers-transfer'])require(path.join(d,f+'.js'));
assert.equal(Profile19Examples[50].id,'H1');assert.equal(Profile19Extensions[18].id,'H1');
assert.equal(Profile19Examples.length+Profile19Extensions.length,114);
assert(MathTransfer19.find(t=>t.id==='N26').from.includes('H1'));
const ex=Profile19Experiments.H1;
let all=[];
for(let n=2;n<=86;n++)for(let m=2;m<=23;m++){
 const v=85*n-86*(n-1);
 if(54*(m+1)-52*m===v&&(85*n+52*m)%(n+m)===0)all.push([n,m,v]);
}
assert.deepEqual(all,[[12,10,74],[16,8,70]]);
assert.equal(ex.answer,Math.max(...all.map(t=>t[2])));
assert.match(ex.error(70,{m:8}),/балл возможен/);
assert.match(ex.error(70,{m:10}),/строке таблицы/);
assert.match(ex.error(70),/размеры школ/);
assert.match(ex.error(76,{m:11}),/1422/);
assert(!ex.error(76,{m:10}).includes('74'));
for(let m=2;m<=15;m++)assert(!ex.error(70,{m}).includes('74'));
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const mean=v=>v.reduce((s,x)=>s+x,0)/v.length;
for(const [left,t,right] of [[[...range(55,61),...range(63,69)],80,[81,82,84,87,90]],[[59,60,64,65],68,[...range(75,93),100]]]){
 const all=left.concat(t,right);assert.equal(new Set(all).size,all.length);
 near(mean(left),62);near(mean(right.concat(t)),84);near(mean(left.concat(t)),63.2);near(mean(right),84.8);
}
const validator=require(path.join(d,'equation-answers.js'));
for (const [s,ok] of [['x=π/6+2πk; x=5π/6+2πk',true],['x=(-1)^kπ/6+πk',true],['x=π/6+2πk',false],['x=π/6+2πk; x=5π/6+2πk; x=13π',false]]){
 const r=validator.compare(validator.parse(s,'periodic-pi'),{general:[['1/6','2'],['5/6','2']]});assert(r.recognized);assert.equal(r.correct,ok);
}
console.log('OK • 19 контрольных примеров, H1, N26, №13');
