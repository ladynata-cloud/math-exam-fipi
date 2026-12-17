'use strict';
// Run with node tools/planimetry-base.test.cjs. Inspect the rendered paths
// against the numerical condition, not just the SVG's accessible caption.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({});
ctx.window=ctx;
for(const name of ['data','practice','plane-practice-figures','practice-view','task-hints','task-first']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../ege-baza/path',name+'.js'),'utf8'),ctx,{filename:name+'.js'});
}
const {PathData:D, PathPlanePractice:P, PathTaskFirst:T, PathPracticeView:V, PathTaskHints:H}=ctx;
const near=(x,y)=>assert(Math.abs(x-y)<0.03,`${x} ≠ ${y}`);
const numbers=path=>path.match(/-?\d+(?:\.\d+)?/g).map(Number);
const pathFor=(svg,attr)=>{
  const tag=svg.match(/<path [^>]+>/g).find(s=>s.includes(attr));
  assert(tag,'missing '+attr);
  return tag.match(/ d="([^"]+)"/)[1];
};
function opening(task,marks){
  const {svg,equation}=P.frame(task);
  assert.equal(equation,undefined);
  assert.equal(V.visual(task),svg);
  assert(!svg.includes('data-highlight'),task.id+' starts without help');
  assert.equal((svg.match(/data-right="/g)||[]).length,marks);
  for(const mark of svg.match(/<path [^>]+data-right="[^"]+"[^>]*>/g)){
    assert(mark.includes('fill="none"'));
    assert.match(mark,/ d="M[-\d.]+ [-\d.]+v-?\d+h-?\d+"/);
    const [,,dy,dx]=numbers(mark.match(/ d="([^"]+)"/)[1]);
    near(Math.abs(dx),Math.abs(dy));
  }
  task.steps.forEach((_,i)=>{
    const frame=P.frame(task,i);
    assert(frame.equation,task.id+' step '+i);
    assert(!/undefined|NaN|Infinity/.test(frame.svg+frame.equation));
    const hint=H.hint(task,i);
    assert(hint&&hint.length<=220&&!/undefined|NaN/.test(hint));
  });
  assert.equal(P.frame(task).svg,svg,'opening is unchanged after help');
  assert.match(T.learningFeedback(task,'1/0'),/ненулевым/);
  return svg;
}
for(let seed=0;seed<7;seed++){
  const a=seed+2;
  const g=D.task('grid',seed), grid=opening(g,1);
  const [x,y,w,u,v]=numbers(pathFor(grid,'fill-opacity'));
  const unit=w/a;
  near(x,u);
  near(y-v,(a+2)*unit);
  const lines=pathFor(grid,'data-lattice').split('M').slice(1);
  assert.equal(lines.length,a*2+4);
  for(let i=0;i<=a;i++){
    const [x0,y0,h]=numbers(lines[i]);
    near(x0,x+i*unit);near(y0,v);near(h,y-v);
  }
  for(let j=0;j<=a+2;j++){
    const [x0,y0,width]=numbers(lines[a+1+j]);
    near(x0,x);near(y0,v+j*unit);near(width,w);
  }
  assert(P.frame(g,0).svg.includes('data-highlight="completion"'));
  assert.match(T.learningFeedback(g,a*(a+2)),/всего прямоугольника/);
  assert(D.correct(g,String(a*(a+2)/2)));

  const r=D.task('practical',seed), plan=opening(r,4);
  const [,,length,width]=numbers(pathFor(plan,'fill-opacity'));
  near(length/width,a/3);
  assert(plan.includes('1 : 1000'));
  assert(!plan.includes('10 м'));
  assert(P.frame(r,1).svg.includes('1 см → 10 м'));
  assert(P.frame(r,2).svg.includes(`>${10*a} м<`));
  assert.match(T.learningFeedback(r,a*3),/см²/);
  assert(D.correct(r,String(10*a*30)));

  const t=D.task('quadrilateral',seed), trap=opening(t,2);
  const [left,bottom,base,right,top,upper]=numbers(pathFor(trap,'fill-opacity'));
  const m=(a+4)/base;
  near((bottom-top)*m,3);
  near(-upper*m,a);
  assert(left+base>right&&right+upper>left);
  const [start,center,midline]=numbers(pathFor(P.frame(t,0).svg,'data-highlight="midline"'));
  near((top+bottom)/2,center);
  near(start,(right+upper+left)/2);
  near(midline*m,a+2);
  assert.match(T.learningFeedback(t,a+2),/средней линии/);
  assert(D.correct(t,String(3*(a+2))));
}
function checkRatio(t){
  const {a,b,c,ask}=t.params, target=ask?b:a, other=ask?a:b;
  const openingSvg=opening(t,1);
  const [cx,cy,ex,ey,tx,ty]=numbers(pathFor(openingSvg,'fill-opacity'));
  near(cx,tx);near(cy,ey);
  const scale=Math.hypot(ex-tx,ey-ty)/c;
  near((ex-cx)/scale,Math.max(a,b));
  near((cy-ty)/scale,Math.min(a,b));
  assert.equal(a*a+b*b,c*c);
  assert.equal(t.steps[0].a,c);
  assert.equal(t.steps[1].a,target);
  assert.equal(t.answer,target/c);
  assert(D.correct(t,`${target}/${c}`));
  assert(D.correct(t,String(target/c).replace('.',',')));
  assert(!D.correct(t,`${other}/${c}`));
  const first=P.frame(t,0).svg, second=P.frame(t,1).svg, third=P.frame(t,2).svg;
  const leg=ask?'BC':'AC';
  assert(!first.includes('data-highlight'));
  assert(second.includes('data-highlight="AB"'));
  assert(!second.includes('data-highlight="'+leg+'"'));
  const [x,y,u,v]=numbers(pathFor(third,'data-highlight="'+leg+'"'));
  near(x,cx);near(y,cy);near(Math.hypot(u-x,v-y)/scale,target);
  assert(H.hint(t,2).includes(leg+' ('+target+')'));
  assert.match(T.learningFeedback(t,`${other}/${c}`),ask?/синуса/:/косинуса/);
  assert.match(T.learningFeedback(t,`${c}/${target}`),/обратное/);
}
const answers=[new Set(),new Set()], variants=new Set();
for(let i=0;i<D.rightRatioPractice.count;i++){
  const task=D.rightRatioPractice(i);
  checkRatio(task);
  answers[task.params.ask].add(task.answer);
  variants.add(task.q);
  assert.equal(task.q,D.rightRatioPractice(i+D.rightRatioPractice.count).q);
}
assert.equal(variants.size,40);
for(const set of answers)assert.equal(set.size,4);
for(let seed=0;seed<18;seed++){
  for(const version of [undefined,2]){
    const old=D.replayTask('practice-right-ratio',seed,version);
    assert.equal(old.params.a,3*(1+seed%9));
    assert.equal(old.params.b,4*(1+seed%9));
    assert.equal(old.answer,seed%2?0.8:0.6);
    checkRatio(old);
  }
}
console.log('PLANIMETRY_BASE_OK 21 measured figures, 40 fresh ratios, replay and hints');
