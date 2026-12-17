/* Standalone regression suite. Run: node --test tests/individual-trainer-constructor.test.cjs */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../trainers/lesson-practice/constructor.html'),'utf8');
const core=source.match(/<script id="trainer-core">([\s\S]*?)<\/script>/)[1];
const api=new Function(core+'\nreturn {gcd,lcm,quotient,validTask,parseList,encode,decode,makeHomework,stages,validConfig,decEq,feedbackFor};')();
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
test('old v1 link remains readable; unknown keys, versions and oversized fragments are rejected',()=>{
 const old='#v1.%7B%22v%22%3A1%2C%22tasks%22%3A%5B%5B%22lcm%22%2C12%2C18%5D%5D%2C%22hw%22%3A%5B%5D%7D';
 const cfg={v:1,tasks:[['lcm',12,18]],hw:[]};
 assert.deepEqual(api.decode(old),cfg);
 assert.equal(api.encode(cfg),old);
 assert.throws(()=>api.decode(old.replace('#v1.','#v2.')));
 assert.throws(()=>api.decode('#v1.'+encodeURIComponent(JSON.stringify({...cfg,extra:1}))));
 assert.throws(()=>api.decode(old+' '.repeat(12000)));
 const tasks=Array(24).fill(['mul',999999,3,999999,3]);
 const full={v:1,tasks,hw:tasks};
 assert.deepEqual(api.decode(api.encode(full)),full);
 assert.throws(()=>api.encode({...full,hw:tasks.concat([tasks[0]])}));
});
test('edge cases keep exact decimal places, factor conventions and sign',()=>{
 const steps=line=>api.stages(api.parseList(line)[0]);
 assert.match(steps('НОК 1 1')[0].hint,/нет простых множителей/);
 assert.doesNotMatch(steps('НОК 12 18')[0].work,/2 2 3/);
 assert.match(steps('500 * 500')[2].q,/итоговое произведение/);
 assert.match(steps('1,2 * 3')[2].hint,/1 знак\./);
 assert.deepEqual(steps('3,6 : 0,10').map(s=>s.expected),[[2],['360',10],['36']]);
 assert.match(steps('3,6 : 0,10')[0].hint,/нули в конце/);
 const [accept]=steps('1 : 2')[2].checks;
 for(const answer of [',5','.5','0,500']) assert(accept(answer));
 for(const answer of ['.','00,','.,5','0.500000001']) assert(!accept(answer));
 assert.deepEqual(steps(',5 * .5')[2].expected,['0,25']);
 assert.deepEqual(steps('999,999 * 999,999')[2].expected,['999998,000001']);
 assert.deepEqual(steps('999/997 + 999/991')[4].expected,[1986012,988027]);
 assert.deepEqual(steps('0/15 - 1/3')[4].expected,[-1,3]);
});
test('feedback distinguishes typical errors on all seven exercise types',()=>{
 function feedback(line,j,...v){
   const [t]=api.parseList(line), step=api.stages(t)[j];
   const bad=step.checks.map((fn,k)=>!fn(v[k]));
   assert(bad.some(Boolean),line);
   return api.feedbackFor(t,j,step,v,bad);
 }
 assert.match(feedback('НОК 12 18',0,'3 4','2 3 3'),/4 составной/);
 assert.match(feedback('НОК 12 18',1,'24'),/не делится на 18/);
 assert.match(feedback('НОК 12 18',1,'72'),/не наименьшее/);
 assert.match(feedback('1/4 ~ 1/6',0,'24'),/не наименьший/);
 assert.match(feedback('1/4 ~ 1/6',2,'3','3'),/Знаменатель 6/);
 assert.match(feedback('1/3 ? 2/6',3,'<'),/между 2 и 2/);
 assert.match(feedback('1/4 + 1/4',3,'1','2'),/Значение верно/);
 assert.match(feedback('1/4 + 1/4',3,'3','4'),/обратным действием/);
 assert.match(feedback('1/4 + 1/4',4,'2','4'),/Сократи дробь ещё раз/);
 assert.match(feedback('1/4 - 3/4',3,'2','4'),/знак разности/);
 assert.match(feedback('2,4 * 0,5',2,'12'),/влево/);
 assert.match(feedback('2,4 * 0,5',2,'0,12'),/вправо/);
 assert.match(feedback('3,6 : 0,10',1,'36','10'),/делимое 3,6/);
 assert.match(feedback('3,6 : 0,10',2,'3,6'),/Умножь свой ответ на 0,10/);
});
