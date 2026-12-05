/* Standalone regression suite. Run: node --test tests/individual-trainer-constructor.test.cjs */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../trainers/lesson-practice/constructor.html'),'utf8');
const core=source.match(/<script id="trainer-core">([\s\S]*?)<\/script>/)[1];
const api=new Function(core+'\nreturn {gcd,lcm,quotient,validTask,parseList,encode,decode,makeHomework,stages,validConfig,decEq};')();
const fixtures=[
['НОК 16 12',[['2 2 2 2','2 2 3'],[48]]],
['НОК 1 1',[['1','1'],[1]]],
['7/24 ~ 5/18',[[72],[3,4],[21,20]]],
['1/3 ? 2/6',[[6],[2,1],[2,2],['=']]],
['5/12 + 7/18',[[36],[3,2],[15,14],[29,36],[29,36]]],
['1/4 - 3/4',[[4],[1,1],[1,3],[-2,4],[-1,2]]],
['0/3 + 0/4',[[12],[4,3],[0,0],[0,12],[0,1]]],
['2,4 * 0,5',[[120],[2],['1,20']]],
['3,6 : 0,12',[[2],['360',12],['30']]],
['0,48 : 0,6',[[1],['4,8',6],['0,8']]],
['0,001 * 0,001',[[1],[6],['0,000001']]]];
test('seven types, known exact answers at every step and invalid answers rejected',()=>{
 for(const [line,expected] of fixtures){
  const [t]=api.parseList(line), steps=api.stages(t);
  assert.deepEqual(steps.map(s=>s.expected),expected,line);
  for(const step of steps){assert(step.checks.every((fn,i)=>fn(String(step.expected[i]))),line);assert(step.checks.every(fn=>!fn('invalid')),line);}
 }
});
test('LCM equals independent multiples search for 10,000 pairs',()=>{
 for(let a=1;a<=100;a++)for(let b=1;b<=100;b++){
  let ref=a;while(ref%b)ref+=a;
  assert.equal(api.lcm(a,b),ref);
 }
});
test('link roundtrip and limits',()=>{
 const tasks=fixtures.map(([s])=>api.parseList(s)[0]),hw=api.makeHomework(tasks),cfg={v:1,tasks,hw};
 assert.deepEqual(api.decode(api.encode(cfg)),cfg);
 assert(hw.every(api.validTask));
 assert.throws(()=>api.decode('#v1.%'));
 assert.throws(()=>api.encode({v:1,tasks:Array(25).fill(tasks[0]),hw:[]}));
 assert.throws(()=>api.decode('#v1.'+encodeURIComponent(JSON.stringify({v:1,tasks:[['lcm',0,1]],hw:[]}))));
});
test('invalid input rejected and decimal trailing zeros accepted',()=>{
 for(const s of ['НОК 0 3','1/0 + 3/4','1 : 3','1000,1 * 2','1,0001 * 2','0 : 3','<script>','НОК 1000 1'])assert.throws(()=>api.parseList(s),s);
 assert(api.decEq('1,200',12,1));assert(!api.decEq('0,12',12,1));
});
test('scripts parse and no external runtime calls',()=>{
 for(const s of source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new Function(s[1]);
 assert(!/<script[^>]+src=|\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage/.test(source));
});
