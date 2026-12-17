'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const path=require('node:path'),fs=require('node:fs');
const dir=path.join(__dirname,'../ege-profil/part-two');
const source=fs.readFileSync(path.join(dir,'numbers-proof.js'),'utf8');
const literal=source.match(/const papers=(\[[\s\S]*?\n\]);/)[1];
const bank=JSON.parse(literal.replaceAll("'",'"'));
const range=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i);

test('Written sheets 1–24 · independent numerical checks of the teacher keys',()=>{
 assert.equal(bank.length,24);
 assert.equal(new Set(bank.map(q=>q[0])).size,24);
 for(const row of bank){
  assert.equal(row.length,4);
  assert(row[2].length>90&&row[3].length>50);
 }
 const check=(id,value)=>assert.equal(String(value),bank[id-1][1],'№'+id);
 const gcd=(x,y)=>y?gcd(y,x%y):x;
 for(const [g,l,id] of [[7,1176,1],[9,1260,2]]){
  const pairs=[];
  for(let x=1;x<=l;x++){
   const y=g*l/x;
   if(Number.isInteger(y)&&x<y&&gcd(x,y)===g)pairs.push(id===1?x+y:y-x);
  }
  check(id,Math.min(...pairs));
 }
 const digits=range(100,999).filter(x=>!String(x).includes('0')&&new Set(String(x)).size===3);
 const solutions=(sum,diff)=>digits.filter(x=>x-Number([...String(x)].reverse().join(''))===diff&&
   [...String(x)].reduce((u,v)=>u+Number(v),0)===sum);
 check(3,solutions(13,396).join(', '));check(4,solutions(17,297).length);
 const pack=(n,a,b)=>range(0,Math.floor(n/b)).map(y=>[(n-b*y)/a,y]).filter(([x])=>Number.isInteger(x));
 check(5,Math.min(...pack(173,7,11).map(([x,y])=>x+y)));
 check(6,pack(245,8,13).map(([x,y])=>'('+x+', '+y+')').join(', '));
 const excluded=(n,k)=>range(1,n).filter(x=>x<k-x&&k-x<=n).length;
 check(7,41-excluded(41,42));check(8,excluded(38,37));
 const can=(u,v,x,y)=>range(0,x+y-u-v).some(i=>{const j=x+y-u-v-i;return u+2*i-j===x&&v+2*j-i===y});
 const pair=(one,two)=>(one?'Да':'Нет')+(two?', да':', нет');
 check(9,pair(can(2,5,14,8),can(2,5,13,9)));
 check(10,pair(can(4,6,13,10),can(4,6,12,11)));
 const masks=range(0,127).filter(x=>!(x&(x*2)));
 let dp=new Map([[0,0]]);
 for(let i=1;i<=6;i++){
  dp=new Map(masks.map(x=>[x,x.toString(2).split('1').length-1+Math.max(...[...dp].filter(([y])=>!(x&y)).map(([,v])=>v))]));
  if(i>=5)check(i+6,i===5?Math.max(...dp.values()):42-Math.max(...dp.values()));
 }
 for(const [id,sum] of [[13,101],[14,108]]){
  let best=id===13?0:Infinity;
  function walk(k,left,lo,first){
   if(k===1){if(left>=lo&&left%2===lo%2)best=id===13?Math.max(best,first):Math.min(best,left);return}
   for(let i=lo;i*k<left;i+=2)walk(k-1,left-i,i+2,first||i);
  }
  walk(5,sum,id===13?1:2,0);check(id,best);
 }
 check(15,range(1,270).filter(x=>(270-x)/9===(144+x)/9).join());
 check(16,range(1,225).filter(x=>(225-x)/8===(90+x)/7).join()+' г');
 for(const [id,p] of [[17,72],[18,120]])check(id,digits.find(x=>[...String(x)].reduce((u,v)=>u*Number(v),1)===p));
 for(const [id,n,sum,first,last] of [[19,14,12,3,5],[20,17,17,6,7]]){
  const results=[];
  for(let second=1;second<sum-first;second++){
   const seq=[first,second];
   while(seq.length<n)seq.push(sum-seq.at(-1)-seq.at(-2));
   if(seq.at(-1)===last)results.push(seq.filter((_,i)=>id===19||i%2===0).reduce((a,b)=>a+b,0));
  }
  check(id,results.join());
 }
 for(const [id,n,b,m,s] of [[21,25,4,1,61],[22,30,5,2,82]]){
  const rows=[];
  for(let i=0;i<=n;i++)for(let j=0;i+j<=n;j++)if(b*i-m*j===s)rows.push([i,j,n-i-j]);
  const yn=cond=>cond?'Да':'Нет';
  check(id,'а) '+yn(rows.some(([x,y])=>id===21?x===16:y===5))+'. б) '+yn(rows.some(([,,z])=>z===(id===21?0:1)))+
    '. в) '+rows.map(r=>r[id===21?2:0]).sort((a,b)=>a-b).join(' и '));
 }
 for(const [id,k] of [[23,36],[24,48]])check(id,range(2,k+1).filter(n=>(id===23||n%2===0)&&range(1,k).filter(x=>x*x-n*x+k===0).length===2).join(', '));
});

test('Written sheets keep drafts and past versions separate from assisted work and only print teacher keys on request',{
 skip:!(process.env.CI||process.env.TEST_CHROMIUM_PATH)
},async t=>{
 const browser=await require('playwright').chromium.launch({executablePath:process.env.TEST_CHROMIUM_PATH||undefined});
 t.after(()=>browser.close());
 const tab=await browser.newPage({viewport:{width:320,height:650}});
 const errors=[];tab.on('pageerror',error=>errors.push(error.message));
 const index=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const assets=Array.from(index.matchAll(/(?:src|href)="((?:numbers-[\w-]+|style)\.(?:css|js))\?/g),m=>m[1]);
 const doc='<!doctype html><html lang="ru"><meta charset="utf-8"><main id="main"></main>'+assets.map(name=>{
  const body=fs.readFileSync(path.join(dir,name),'utf8');
  return name.endsWith('css')?'<style>'+body+'</style>':'<script>'+body+'</script>';
 }).join('')+'</html>';
 await tab.route('http://localhost:3027/',route=>route.fulfill({body:doc,contentType:'text/html; charset=utf-8'}));
 await tab.goto('http://localhost:3027/');
 const open=id=>tab.evaluate(n=>Profile19Workshop.render(document.querySelector('main'),['proof','write',n]),id);
 const field=tab.locator('[data-write-text]');
 const act=k=>tab.locator('[data-pf="'+k+'"]').click();
 const getState=()=>tab.evaluate(()=>JSON.parse(localStorage.getItem('mathExam.nineteen.notebook.v1.written.v1.1')));
 const fits=async()=>assert(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await open();assert.equal(await tab.locator('.pf-papers a').count(),24);await fits();
 await open('1');await fits();
 assert.equal(await tab.locator('[data-pf="rubric"], .pf-choice, [data-pf="hint"]').count(),0);
 const sample='Вычисляю <img src=x> и &.\nПроверяю сумму.';
 await field.fill(sample);await tab.reload();await open('1');assert.equal(await field.inputValue(),sample);
 await tab.evaluate(()=>{window.print=()=>{window.paper=document.querySelector('.print-only').textContent}});
 const submit=()=>tab.locator('.pf-writing form button').click();
 await submit();await fits();
 const stored=await getState();assert.equal(stored.attempts[0].text,sample);assert.equal(stored.draft,'');
 assert.equal(await tab.locator('img').count(),0);
 await act('paper');const copy=()=>tab.evaluate(()=>window.paper);
 assert((await copy()).includes(sample));assert(!(await copy()).includes(bank[0][2]));
 await tab.locator('.pf-notes summary').click();await act('rubric');assert((await copy()).includes(bank[0][2]));
 assert(!(await tab.locator('.print-only').textContent()).includes(bank[0][2]));
 await act('again');await field.fill('Исправленное решение');await submit();
 assert.equal((await getState()).attempts.length,2);
 await tab.locator('[data-write-select]').selectOption('0');
 await act('paper');assert((await copy()).includes(sample));assert(!(await copy()).includes('Исправленное'));
 await act('again');
 await tab.evaluate(()=>{
  const key='mathExam.nineteen.notebook.v1.written.v1.1',record=JSON.parse(localStorage.getItem(key));
  record.draft='Черновик второй вкладки';record.editing=true;localStorage.setItem(key,JSON.stringify(record));
 });
 await field.fill('Не потерять');assert(await tab.locator('[data-write-warning]').isVisible());
 assert.equal((await getState()).draft,'Черновик второй вкладки');await act('refresh');assert.equal(await field.inputValue(),'Черновик второй вкладки');
 await open('2');assert.equal(await field.inputValue(),'');
 assert.equal(await tab.evaluate(()=>localStorage.getItem('mathExam.nineteen.notebook.v1.proof.v1.1')),null);
 await open('__proto__');assert.equal(await tab.locator('.pf-papers a').count(),24);
 assert.deepEqual(errors,[]);
});
