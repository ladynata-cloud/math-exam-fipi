"use strict";
// node oge/skills/validate-parallel-practice.cjs
// Derive answers from what is printed. The task witness only exercises the
// old checker and cannot establish that a generator printed the right answer.
const assert=require("node:assert/strict");
const {evaluate,checkTask,close}=require("./engine");
const {create,signature}=require("./series-runtime");
const {witness}=require("./task-input");
const {topics}=require("./course-data.json");
const {tasks,bySource}=require("./parallel-practice").build(topics);
const {step,mistake}=require("./series-help");
const parts=["arithmetic","equations","functions","exam-bridges","foundation-bridges"].map(name=>require("./series-"+name));
const series=create([...parts,{tasks}]);
const sources=topics.flatMap(top=>top.quick).reduce((o,t)=>({...o,[t.id]:t}),{});
const numbers=text=>(text.match(/−?\d+(?:,\d+)?/g)||[]).map(x=>evaluate(x));
const all=(low,high,predicate)=>{
  for(let x=low;x<=high;x+=0.5)if(!predicate(x))return false;
  return true;
};
function contains(text,x){
  const [left,right]=numbers(text);
  return (left<x||left===x&&text[0]==="[")&&(x<right||x===right&&text.endsWith("]"));
}
function independent(t) {
  const p=t.prompt,[a,b,c,d,e,f]=numbers(p);
  const check=answer=>assert(close(t.answer,answer),t.id+" "+p+" expected "+answer);
  function choice(predicate){
    assert.equal(t.options.filter(o=>o.correct).length,1,t.id);
    for (const o of t.options) assert.equal(o.correct,predicate(o.text),t.id+" "+o.text);
  }
  switch(t.sourceId){
    case "base-q-place": return check(a+b);
    case "base-q-groups": return check(a*b);
    case "base-q-division": return check(a/b);
    case "base-q-sign": return choice(x=>evaluate(x)===a+b);
    case "n6-q-actions": return check(a*b+c);
    case "n6-q-fraction-division": return choice(x=>close(evaluate(x)*c/d,a/b));
    case "n7-q-point": return check(a);
    case "n7-q-order":
      return assert.deepEqual(t.answer,t.items.slice().sort((u,v)=>evaluate(u)-evaluate(v)));
    case "n7-q-root": return choice(x=>{const [l,u]=numbers(x);return l*l<a&&u*u>a&&u-l===1;});
    case "n7-q-sign": return choice(x=>x===(c>b?"Положительный":"Отрицательный"));
    case "n8-q-powers": {
      const plain=p.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,ch=>"^"+"⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch));
      return check(evaluate(plain.slice("Вычисли ".length,-1)));
    }
    case "n8-q-roots": return check(Math.sqrt(a)-Math.sqrt(b));
    case "n8-q-square-root":
      return choice(text=>all(-12,12,x=>{
        if(!(p.includes("x <")?x<a:x>a))return true;
        return evaluate(text.replace("²","^2"),{x})===Math.sqrt((x-b)**2);
      }));
    case "n8-q-like-roots":
      return choice(text=>{
        const [k,r]=text.split("√");
        return close((Number(k)||1)*Math.sqrt(+r),a*Math.sqrt(b)+c*Math.sqrt(d)-e*Math.sqrt(f));
      });
    case "n9-q-quadratic": return check((-a-Math.sqrt(a*a+4*b))/2);
    case "n9-q-rational":
      assert.equal(a,c);assert.notEqual(t.answer,a);
      return assert.equal(t.answer/(t.answer-a),b);
    case "n10-q1":return check(a/(a+b));
    case "n10-q2":return choice(text=>evaluate(text)===[1,2,3,4,5,6].filter(n=>p.includes("больше")?n>c:n<c).length/6);
    case "n10-q3":return check(1-a);
    case "n10-q4":return choice(text=>close(evaluate(text)*(a+b-1),a));
    case "n11-q3":return choice(text=>{
      const roots=numbers(text);
      return roots.length===2&&roots.every(x=>x*x===a)&&roots[0]!==roots[1];
    });
    case "n11-q4":return check(a/b);
    case "n12-q1":return check(b*c/a);
    case "n12-q2":return check(b/a);
    case "n12-q3":return check(Math.hypot(a,b));
    case "n12-q4":{
      const [,lhs,factor,unknown]=p.match(/формулы (.) = (.) · (.) вырази/);
      return choice(text=>{
        const [target,rhs]=text.split(" = ");
        assert.equal(target,unknown);
        return [2,3,5].every(n=>evaluate(rhs.replace(lhs,"30").replace(factor,String(n)))*n===30);
      });
    }
    case "n13-q1":return choice(text=>all(-10,10,x=>{
      const [k]=numbers(text);
      return (p.includes(">")?a*x>b:a*x<b)===(text.includes(">")?x>k:x<k);
    }));
    case "n13-q2":return assert.equal(a*t.answer+b,c);
    case "n13-q3":return choice(text=>all(-10,10,x=>contains(text,x)===
      ((p.includes("≥")?x>=a:x>a)&&(p.includes("≤")?x<=b:x<b))));
    case "n13-q4":return choice(text=>text.includes("∞")?false:all(-12,12,x=>contains(text,x)===(x*x<a)));
    case "n14-q1":
    case "n14-q2":
    case "n14-q4":{
      const n=Number(p.match(/[ab]([₀-₉]+)\.$/)[1].replace(/[₀-₉]/g,x=>"₀₁₂₃₄₅₆₇₈₉".indexOf(x)));
      let val=a;
      for(let i=1;i<n;i++)val=p.includes("умножают")?val*b:val+b;
      return check(val);
    }
    case "n14-q3":return check(Array.from({length:a},(_,i)=>b+i*c).reduce((s,n)=>s+n,0));
    default:assert.fail("Missing independent calculation "+t.id);
  }
}
function validateRow(row,id) {
  assert.equal(row?.length,5,id);
  for(const field of row)assert(typeof field==="string"&&field.trim()&&!/NaN|undefined|Infinity/.test(field),id);
  assert.notEqual(row[1],row[2],id);
}
assert.equal(Object.keys(bySource).length,34);
assert.equal(tasks.length,204);
assert.equal(new Set(tasks.map(t=>signature(t))).size,tasks.length);
for(const [source,ids] of Object.entries(bySource)){
  assert.equal(ids.length,6);
  const original=sources[source];
  const answers=new Set([original.answer]);
  for(const id of ids){
    const t=series.taskIndex[id];
    assert.equal(t.skillId,original.skillId);
    assert.equal(t.type,original.type);
    assert.notEqual(t.prompt,original.prompt);
    assert.equal(t.sourceId,original.id);
    assert.equal(t.learningMode,"quick");
    independent(t);
    if(typeof t.answer==="number"){
      assert(!answers.has(t.answer),id+" reuses numeric answer");answers.add(t.answer);
    }
    if(t.type==="numberline")assert(t.answer>=t.min&&t.answer<=t.max);
    if(t.type==="order")assert.notDeepEqual(t.items,t.answer);
    validateRow(t.step,id);
    assert(t.hint&&t.explanation&&t.diagnostics.length);
    assert(checkTask(t,witness(t)).ok,id);
    const run=series.singleTask(id,[]);
    assert(run.fresh&&!series.singleTask(id,[id]).fresh);
    assert.equal(series.materialize(JSON.parse(JSON.stringify(run)))[0].id,id);
    for(const d of t.diagnostics) {
      assert(d.message&&!/NaN|undefined|Infinity/.test(d.message),id);
      if(d.option!==undefined)assert(!checkTask(t,{selected:[d.option]}).ok,id);
      else if(d.before!==undefined)assert(d.before>=0&&d.before+1<t.answer.length);
      else assert(!checkTask(t,{answer:String(d.value)}).ok,id);
    }
    if(t.options)assert.equal(t.diagnostics.length,t.options.length-1,id);
  }
}

let count=0,diagnosed=0;
for(const family of series.families){
  if(family.mode!=="quick"||!["base","n6","n7","n8","n9","n10","n11","n12","n13","n14"].includes(family.topicId)||family.id==="func-substitution")continue;
  for(let seed=0;seed<1000;seed++){
    const t=series.task(family.id,seed),row=step(t);
    validateRow(row,t.id);count++;
    assert.deepEqual(step(t),row,t.id);
    const [question,right,wrong]=row;
    if(t.familyId==="arith-fraction-plain"&&right.includes("/")){
      const original=question.match(/\d+\/\d+/)[0];
      assert(close(evaluate(right),evaluate(original))&&!close(evaluate(wrong),evaluate(original)),t.id);
    }
    if(t.familyId==="arith-decimal-plain"&&t.variant==="decimal-divide")assert(close(evaluate(right),t.answer),t.id);
    if(t.familyId==="eq-rational-solve")assert.equal(numbers(right)[0],t.verification.denominatorRoot,t.id);
    if(t.familyId==="eq-brackets"){
      const m=t.verification;
      assert(close(evaluate(right.replace(/(\d)x/g,"$1*x"),{x:1}),(m.leftA??m.a)*(1+(m.leftOffset??m.offset))),t.id);
    }
    if(t.familyId==="bridge-algebraic-fraction"){
      const {a,x,multiplier}=t.math;
      assert(close(evaluate(right.replace(")(",")*("),{x}),x*x-a*a),t.id);
      if(multiplier!==1)assert(row[4].includes(String(multiplier).replace("-","−")),t.id);
    }
    if(t.familyId==="exam-geometric-time")assert.equal(evaluate(wrong),evaluate(right)+1,t.id);
    if(t.type==="choice"&&t.familyId!=="eq-quadratic-roots"){
      t.options.forEach((o,i)=>{
        const cue=mistake(t,i,evaluate);
        if(o.correct)return assert.equal(cue,undefined,t.id);
        assert(cue&&!/undefined|NaN|Infinity/.test(cue),t.id);
        if(t.linearInequalities){
          // Check the counterexample against the two DRAWINGS, independently
          // of the inequalities used to find it.
          const [,x]=numbers(cue);
          const marked=row=>row.segments.some(s=>
            (s.from===null||x>s.from||s.fromClosed&&x===s.from)&&
            (s.to===null||x<s.to||s.toClosed&&x===s.to));
          const actual=t.visual.rows[t.options.findIndex(o=>o.correct)];
          assert.notEqual(marked(actual),marked(t.visual.rows[i]),t.id+" "+cue);
        }
        diagnosed++;
      });
    }
  }
}
assert.equal(count,24000);
assert.equal(diagnosed,24000);
console.log("OGE_PARALLEL_PRACTICE_OK",{variants:tasks.length,steps:count,wrongChoices:diagnosed});
