'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const html=fs.readFileSync(path.join(__dirname,'../ege-profil/trainers/parameters-18/graphic.html'),'utf8');
function fixture(){
 const dom=new JSDOM(html,{url:'https://mathexam.space/',runScripts:'outside-only'});
 const w=dom.window, scripts=w.document.querySelectorAll('script:not([src])');
 w.eval(scripts[0].textContent);
 let seed=20261214;
 w.Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 return {w,p:w.P18,start:()=>w.eval(scripts[1].textContent),get:id=>w.document.getElementById(id)};
}
test('Все уровни ломаной, включая концы, экстремумы и полочки',()=>{
 const {w,p}=fixture();
 try{
  assert.equal(p.countA([1,0,1],0),1);
  assert.equal(p.countA([0,1,0],0),2);
  assert.equal(p.countA([-1,0,1],0),1);
  assert.equal(p.countA([1,0,0,1,-1],0),Infinity);
  assert.equal(p.countA([1,2,3],0),0);
  for(let k=0;k<500;k++){
   const plan=p.schedule();
   assert.deepEqual([...plan].sort(),['cross','cross','cross','end','flat','vertex','vertex','zero']);
   for(const kind of plan){
    const {vals,a,n}=p.drill(kind);
    assert.ok(vals.length===13&&vals.every(y=>Number.isInteger(y)&&Math.abs(y)<=3));
    assert.ok(Math.abs(a)<=3.5);
    // Пересекаем с каждым замкнутым звеном и объединяем абсциссы.
    const xs=new Set();
    let flat=false;
    for(let i=1;i<vals.length;i++){
     const x=vals[i-1],y=vals[i];
     if(x===y){if(x===a)flat=true;continue;}
     const t=(a-x)/(y-x);
     if(t>=0&&t<=1)xs.add(i-1+t);
    }
    assert.equal(n,flat?Infinity:xs.size);
    if(kind==='vertex')assert.ok(Number.isFinite(n)&&vals.some((v,i)=>v===a&&(vals[i-1]-a)*(vals[i+1]-a)>0));
    if(kind==='end')assert.ok(Number.isFinite(n)&&(a===vals[0]||a===vals[12]));
    if(kind==='flat')assert.equal(n,Infinity);
    if(kind==='zero')assert.equal(n,0);
    if(kind==='cross')assert.ok(n>0&&!Number.isInteger(a));
   }
  }
 }finally{w.close();}
});
test('Зачёт принимает 0 и ∞, пропускает ошибки формата и оставляет разбор ошибки',()=>{
 const {w,p,get,start}=fixture();
 try{
  let current,advance,seen=new Set();
  const draw=p.drill;
  p.drill=kind=>(current=draw(kind));
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.setTimeout=fn=>{advance=fn;return 1;};
  start();get('zStart').click();
  for(let i=0;i<8;i++){
   seen.add(current.kind);
   for(const raw of ['','1 2','3.5','-1']){
    get('dAnswer').value=raw;get('dCheck').click();
    assert.equal(get('zDots').querySelectorAll('.ok,.bad').length,i);
   }
   if(current.kind==='flat')get('dInfinity').click();
   else get('dAnswer').value=String(current.kind==='end'?99:current.n);
   get('dCheck').click();
   assert.equal(get('dInfinity').disabled,true);
   if(i<7)advance();
  }
  assert.equal(seen.size,5);
  assert.equal(get('zScore').textContent,'7 / 8');
  assert.match(get('zVerdict').textContent,/Зачёт сдан/);
  assert.match(get('zErrors').textContent,/Концы/);
  get('zStart').click();assert.equal(get('zErrors').textContent,'');
 }finally{w.close();}
});
