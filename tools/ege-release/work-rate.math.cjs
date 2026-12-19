const assert=require('node:assert/strict'),D=require('../../ege-baza/work-rate/data.js');
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);let count=0;
for(const k of D.kinds)for(let seed=0;seed<500;seed++){
 const t=D.make(k.id,seed),m=t.model,T=t.answer;assert(Number.isFinite(T)&&T>=0);assert(t.steps.every(s=>Number.isFinite(s.a)));assert(D.correct(String(T),T));assert(!D.correct('',T));assert(!D.correct('1/0',T));assert(!D.correct('NaN',T));assert(!D.correct(String(T+1),T));
 for(const steps of [t.steps,t.fractionSteps].filter(Boolean)){
  steps.forEach((s,i)=>{
   const cue=D.stepFeedback(t,steps,i,'999999');
   assert(cue&&cue!==s.why,k.id+' step '+i);
   assert.match(D.stepFeedback(t,steps,i,'1/0'),/знаменатель/);
  });
 }
 switch(k.id){
 case 'gardens':if(m.complete){near(T,Math.floor(m.hours/m.a)+Math.floor(m.hours/m.b));assert(T<=m.hours/m.a+m.hours/m.b);}else near(T,m.hours/m.a+m.hours/m.b);break;
 case 'share':near(T*m.a,1+seed%2);assert(T<1);break;
 case 'joint':near(T/m.a+T/m.b,1);assert(T<Math.min(m.a,m.b));break;
 case 'delay':near(T/m.a+(T-m.delay)/m.b,1);assert(T>m.delay&&T<m.a);break;
 case 'leave':near(T/m.a+m.leave/m.b,1);assert(T>m.leave);break;
 case 'reverse':near(1/m.solo+1/T,1/m.team);assert(T>m.team);break;
 case 'ratio':near(T/m.slow+T*m.times/m.slow,1);assert(T<m.slow/m.times);break;
 case 'crew':near(T*m.m,m.n*m.days);assert(T<m.days);break;
 case 'minimum':{const rate=m.pits/(m.n*m.hours);assert(Number.isInteger(T));assert(T*rate*m.deadline>=m.target-1e-8);assert((T-1)*rate*m.deadline<m.target-1e-8);break;}
 }count++;
}
assert.equal(D.make('joint',0).answer,4);assert.equal(D.make('reverse',0).answer,12);assert.equal(D.make('ratio',0).answer,2);assert.equal(D.parse('2,5'),2.5);assert.equal(D.parse(' 24 / 7 '),24/7);
for(const [kind,seed] of [['minimum',0],['gardens',1]]){
 const t=D.make(kind,seed);assert(D.correctTask(t,String(t.answer)));
 assert(!D.correctTask(t,String(t.answer+0.000001)));
}
for(const [kind,seed,index,input,pattern] of [
 ['joint',0,2,'18',/время работы/],
 ['gardens',1,0,'3\/4',/целиком/],
 ['delay',0,4,'10/3',/второго этапа/],
 ['leave',0,4,'4,5',/второго этапа/]
]){
 const t=D.make(kind,seed);
 assert.match(D.stepFeedback(t,t.steps,index,input),pattern);
}
console.log('WORK_RATE_MATH_PASS:',count,'generated tasks; independent work/time conservation; whole-worker minimality; valid numeric input; guided retry checks.');
