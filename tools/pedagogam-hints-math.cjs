'use strict';
// node tools/pedagogam-hints-math.cjs <directory of the seven HTML exports>
// Test the exported functions themselves. No browser or network is required.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
if(process.argv.length!==3||!process.argv[2]||process.argv[2].startsWith('-'))
 throw new Error('Usage: node tools/pedagogam-hints-math.cjs <directory of exported HTML lessons>');
const dir=path.resolve(process.argv[2]);
const slugs=['Drobi','Procenty','Skobki','Koren','Progressiya','Logarifmy','Korni'];
const fmt=v=>String(v).replace('-','−').replace('.',',');
const all=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i);
const norm=s=>s.replace(/\s+/gu,' ').trim();
const file=p=>fs.readFileSync(p,'utf8');
const stats={tasks:0,checked:0,valid:0,right:0,wrong:0,invalid:0,sets8:0,sets11:0,triples:0};
// Targeted checks supplement the exhaustive answer validation below.
// Each row uses a wrong answer and a short distinctive part of its feedback.
const firstCases={
 5:[[[47,3],/Разница верна/],[[50,0.03],/0,03/]],
 6:[[[80,100],/20 % от 80/],[[80,16],/прибавка/]],
 7:[[[5,5],/одинаковыми/],[[5,9],/порядок полей/]],
 8:[[[-6],/отрицательный/],[[36],/под корнем/]],
 9:[[[10,42],/прибавлений/],[[9,27],/стало больше/]],
 10:[[[4,10],/десяти/],[[3,16],/втором поле/]],
 11:[[[7],/делении/],[[0],/множитель/],[[-7,0,7],/−7/]]
};
const secondCases={
 5:[[[2.71],/тысячных/],[[2.706],/расстояния/]],
 6:[[[30,25.2],/20 %/],[[30,6],/ушло/]],
 7:[[[5,12,12],/скобки равны/],[[-2,5,19],/местами/]],
 8:[[[0,1,2],/ноль/],[[1,2,3],/левую границу/],[[0,2,3],/между/],
    [[0,1,2,3,4],/3 − 4/],[[0,1,2,3,5],/3 − 5/]],
 9:[[[4,43],/знак/],[[-4,47],/шагов/]],
 10:[[[1,-3],/x − 1/],[[2,3],/положительны/]],
 11:[[[2,5,8,10],/левый/],[[0,2,5,8],/правый/],[[0,2,8,10],/середине/],
     [[2,8],/sin x = 0/],[[0,5,10],/двойного угла/],[[0,2,5,8,9,10],/11π\/6/]]
};
function checkHints(c,api){
 const g=c.g;
 for(const [nums,part] of firstCases[g]){
  assert.equal(api.correct(c.first,nums),false);
  assert.match(api.firstQuestion(g,nums,1),part);
 }
 for(const [nums,part] of secondCases[g]){
  assert.equal(api.correct(c.second,nums),false);
  assert.match(api.reviewSecond(g,nums),part);
 }
 assert.match(api.followUp(g),/\?$/);
 assert.notEqual(api.followUp(g),c.question);
}

let sharedEngine;
function open(g){
 const html=file(path.join(dir,'MathExam_'+slugs[g-5]+'_'+g+'.html')).replace(/\r\n/g,'\n');
 const match=html.match(/^const c=(\{[^\n]+\});/m);
 assert.ok(match,'No lesson data for '+g);
 const c=JSON.parse(match[1]);
 assert.equal(c.g,g);

 const functions=['describe','read','correct','firstQuestion','reviewSecond','followUp'].map(fn=>{
  const start=html.indexOf('function '+fn+'(');
  assert.ok(start!==-1,'Missing '+fn+' in '+g);
  const end=html.indexOf('\n}',start);
  assert.ok(end>start);
  return html.slice(start,end+2);
 }).join('\n');
 if(sharedEngine===undefined) sharedEngine=functions;
 assert.ok(functions===sharedEngine,'Inconsistent engine in export '+g);
 let controls;
 const context={fields:()=>controls};
 vm.runInNewContext(functions,context,{timeout:1000,contextCodeGeneration:{strings:false,wasm:false}});
 checkHints(c,context);
 function attempt(q,raw,expected,nums,pat){
  const note=g+' '+(q===c.first?'I':'II')+' '+JSON.stringify(raw);
  controls=q.kind==='set'?q.options.map((_,i)=>({value:String(i),checked:raw.includes(i)})):raw.map(v=>({value:String(v)}));
  assert.equal(controls.length,q.kind==='set'?q.options.length:q.fields.length,note);
  const result=context.read(q);
  stats.checked++;
  if(expected==='error'){
   assert.ok(!result.nums&&result.error&&result.error.trim().length>0,note+' expected syntax error');
   if(pat)assert.match(result.error,pat,note);
   stats.invalid++;
   return;
  }
  assert.ok(!result.error,note+' '+result.error);
  const actual=Array.from(result.nums,v=>v===0?0:v);
  assert.ok(actual.every(Number.isFinite),note);
  assert.deepEqual(actual,nums,note);
  stats.valid++;
  const good=context.correct(q,result.nums);
  assert.equal(good,expected,note);
  if(good)stats.right++;
  else{
   stats.wrong++;
   const hints=q===c.first?[context.firstQuestion(g,actual,1),context.firstQuestion(g,actual,2)]:[context.reviewSecond(g,actual)];
   for(const s of hints){
    assert.ok(typeof s==='string'&&s.trim().length>0,note);
    assert.doesNotMatch(s,/undefined|NaN|Infinity/,note);
   }
   if(q===c.first)assert.notEqual(hints[0],hints[1],note+' repeated prompt');
  }
  const description=context.describe(q,result.nums);
  const expectedDescription=q.kind==='set'?raw.map(i=>q.options[i]).join(', '):q.kind==='roots'?nums.map(fmt).join('; '):nums.map((v,i)=>q.fields[i]+' — '+fmt(v)).join(' · ');
  assert.equal(description,expectedDescription,note);
 }
 return {c,attempt};
}
// Compute the keys from the story data and the equations, never from exported solutions.
function independent(g,part,q){
 const p=norm(q.prompt);
 assert.ok(p.length>=10);
 const check=(...tokens)=>tokens.forEach(token=>assert.ok(p.includes(token),g+' '+part+' missing '+token));
 if(part===1)switch(g){
  case 5:{
   check('0,47 м','0,5 м','в сантиметрах');
   const cm=[0.47,0.5].map(v=>100*v);
   return [Math.max(...cm),Math.abs(cm[1]-cm[0])];
  }
  case 6:{
   check('100 ₽','на 20 %','новую цену');
   const first=100-100/5;
   return [first,first+first/5];
  }
  case 7:{
   check('x = 2');
   assert.deepEqual(q.fields,['9 − (x − 2)','9 − x − 2']);
   const x=2;return [9-(x-2),9-x-2];
  }
  case 8:check('√((−6)²)');return [Math.sqrt((-6)**2)];
  case 9:{
   check('12 кресел','на 3 больше','до десятого');
   const rows=[12];while(rows.length<10)rows.push(rows.at(-1)+3);
   return [rows.length-1,rows.at(-1)];
  }
  case 10:{
   check('log₂ 2 + log₂ 8');
   const power=Math.log2(2)+Math.log2(8);
   return [power,Math.pow(2,power)];
  }
  case 11:check('x² = 7x');return [0,7].filter(x=>x**2===7*x);
 }
 switch(g){
  case 5:{
   check('2,7 и 2,71','посередине');
   return [(2700+2710)/(2*1000)];
  }
  case 6:{
   check('24 участника','25 %','20 %','с весной');
   const spring=24+24/4;
   return [spring,spring-spring/5];
  }
  case 7:
   check('12 − (x − 5)','12 − (5 − x)','от −20 до 20');
   assert.deepEqual(q.fields,['Твоё x','12 − (x − 5)','12 − (5 − x)']);
   return [];
  case 8:{
   check('от 0 до 5','√((x − 3)²) = 3 − x');
   const values=all(0,5);
   assert.deepEqual(q.options,values.map(String));
   return values.filter(x=>Math.sqrt((x-3)**2)===3-x);
  }
  case 9:{
   check('четвёртый член равен 31','седьмой равен 19');
   const d=(19-31)/(7-4);
   let a1=31;
   for(let k=4;k>1;k--)a1-=d;
   assert.equal(a1+6*d,19);
   return [d,a1];
  }
  case 10:{
   check('log₂(x − 1) + log₂(x + 1) = 3','наибольший корень');
   // Positive arguments and (x-1)(x+1)=2^3 determine all candidates.
   const t=Math.sqrt(2**3+1);
   const roots=[-t,t].filter(x=>x-1>0&&x+1>0&&Math.log2(x-1)+Math.log2(x+1)===3);
   return [roots.length,Math.max(...roots)];
  }
  case 11:{
   check('sin(2x) = sin x','[0, 2π]');
   assert.deepEqual(q.options,['0','π/6','π/3','π/2','2π/3','π','4π/3','3π/2','5π/3','11π/6','2π']);
   // In multiples of π/6, 2x=x mod 2π or 2x=π-x mod 2π.
   const units=[0,1,2,3,4,6,8,9,10,11,12];
   const good=k=>k%12===0||(3*k-6)%12===0;
   for(const k of all(0,12)){
    const x=k*Math.PI/6;
    assert.equal(good(k),Math.abs(Math.sin(2*x)-Math.sin(x))<1e-12);
    if(good(k))assert.ok(units.includes(k));
   }
   return units.flatMap((k,i)=>good(k)?[i]:[]);
  }
 }
}
function validVariants(a,q,ns){
 a(q,ns,true,ns);
 a(q,ns.map(v=>' '+fmt(v)+' '),true,ns);
 a(q,ns.map(v=>(v<0?'–':'+')+'00'+Math.abs(v)+(Number.isInteger(v)?',0000':'000')),true,ns);
 for(let i=0;i<ns.length;i++){
  const alter=v=>ns.map((n,j)=>j===i?v:n);
  for(const bad of ['', '   ','\t','abc','1.2.3','+','−','0/1','23 ₽','6 см','2e0','NaN','Infinity','±1','0,0001','9999999999','-9999999999','2,7050000000000000001']){
   a(q,alter(bad),'error');
  }
  if(q.kind==='counter'&&i===0)continue;
  for(const w of [-999999999,-0.5,0,0.001,999999999,ns[i]+1,ns[i]-1,ns[i]+0.001]){
   const v=Number(w.toFixed(3));
   if(v!==ns[i])a(q,alter(fmt(v)),false,alter(v));
  }
  a(q,alter('−,5'),false,alter(-0.5));
  a(q,alter('+.5'),false,alter(0.5));
 }
}
for(let g=5;g<=11;g++){
 const {c,attempt:a}=open(g);
 const atStart=stats.checked;
 for(const [i,q] of [c.first,c.second].entries()){
  const part=i+1;
  stats.tasks++;
  const kind=part===1?(g===11?'roots':'numbers'):(g===7?'counter':g===8||g===11?'set':'numbers');
  assert.equal(q.kind,kind);
  const oracle=independent(g,part,q);
  assert.deepEqual(q.solutions,oracle,g+' task '+part+' incorrect answer key');
  if(kind==='set'){
   for(let mask=0;mask<2**q.options.length;mask++){
    const sel=q.options.flatMap((_,i)=>mask&(1<<i)?[i]:[]);
    const exact=sel.length===oracle.length&&sel.every(n=>oracle.includes(n));
    a(q,sel,sel.length?exact:'error',sel);
    stats['sets'+g]++;
   }
  }else if(kind==='counter'){
   validVariants(a,q,[-2,12-(-2-5),12-(5-(-2))]);
   for(const bad of [-21,21,-20.1,1.5,19.999])a(q,[bad,12,12],'error',null,/целое/);
   let correctX=0;
   // Every x, both expression ranges, and a one-unit margin beyond their union.
   for(const x of all(-20,20)){
    const left=12-(x-5),right=12-(5-x);
    for(let l=-14;l<=38;l++)for(let r=-14;r<=38;r++){
     const ok=left!==right&&left===l&&right===r;
     if(ok)correctX++;
     const values=[x,l,r];
     a(q,values,ok,values);stats.triples++;
    }
   }
   assert.equal(correctX,40);
  }else if(kind==='roots'){
   for(const v of ['0;7','7; 0',' 7 \n 0 ','0 7','7, 0','+7.0;−0','0,00; 7,000','7;0;0','7; 7; 0','0\r\n7'])a(q,[v],true,oracle);
   for(const bad of ['','  ','0,7','7,0','7 / 0','0/7','7.0.0','0;',';7','x=7','7;NaN','7;;0','7; ;0','7, ;0','0, ;7','0;7.000000000000001'])a(q,[bad],'error');
   const values=[-7,-1,-0.5,0,0.7,1,6,7,7.001,8,14];
   for(const l of values)for(const r of values){
    const ns=Array.from(new Set([l,r])).sort((a,b)=>a-b);
    const ok=ns.length===2&&ns.every(x=>x*x===7*x);
    a(q,[fmt(l)+'; '+fmt(r)],ok,ns);
   }
   for(const v of values)a(q,[fmt(v).replace(',','.')],false,[v]);
   a(q,['0;7;-7'],false,[-7,0,7]);
  }else{
   validVariants(a,q,oracle);
   if(g===5&&part===2){
    for(let k=2600;k<=2800;k++){
     const x=k/1000;a(q,[fmt(x)],k-2700===2710-k,[x]);
    }
   }
   if(oracle.length===2){
    const pool=new Set([-100,-4,-3,-1,0,0.03,1,2,3,4,5,6,8,9,10,12,16,19,20,24,25.2,30,31,39,43,47,50,80,96,100,...oracle]);
    for(const x of pool)for(const y of pool)a(q,[fmt(x),fmt(y)],x===oracle[0]&&y===oracle[1],[x,y]);
   }
  }
 }
 console.log('GRADE',g,'checks',stats.checked-atStart);
}
assert.equal(stats.valid,stats.right+stats.wrong);
assert.equal(stats.checked,stats.valid+stats.invalid);
assert.deepEqual([stats.tasks,stats.triples,stats.sets8,stats.sets11],[14,115169,64,2048]);
console.log('MATH_EXPORTED_PASS',JSON.stringify(stats));
