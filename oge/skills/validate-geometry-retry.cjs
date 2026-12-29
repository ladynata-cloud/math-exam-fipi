"use strict";
// node oge/skills/validate-geometry-retry.cjs
const assert=require("node:assert/strict");
const {topics}=require("./course-data.json");
const existing=require("./series-retry");
const added=require("./geometry-retry");
const {create}=require("./series-runtime");
const {checkTask,evaluate,close}=require("./engine");
const {witness}=require("./task-input");
const targetTopics=new Set(["n15","n16","n17","n18","n19","n23","n24","n25"]);
const sources=topics.flatMap(top=>targetTopics.has(top.id)?top.quick.filter(t=>top.overviewTaskIds.includes(t.id)):[]);
const allRetries=new Map([...existing,...added].map(t=>[t.sourceId,t]));
const sourceIndex=new Map(sources.map(t=>[t.id,t]));
const registry=create([{tasks:[...existing,...added]}]);
const numbers=text=>(text.match(/−?\d+(?:[,.]\d+)?/g)||[]).map(x=>evaluate(x));

assert.equal(sources.length,32);
assert.equal(added.length,22);
assert.equal(new Set(added.map(t=>t.id)).size,added.length);
for(const source of sources){
  const t=allRetries.get(source.id);
  assert(t,"missing retry for "+source.id);
  assert.equal(t.id,"retry-"+source.id);
  assert.equal(t.skillId,source.skillId,t.id);
  assert.equal(t.topicId,sourceIndex.get(source.id).id.split("-")[0],t.id);
  assert.notEqual(t.prompt,source.prompt,t.id);
  assert(t.hint&&t.explanation,t.id);
  assert(checkTask(t,witness(t)).ok,t.id);
  if(t.visual&&source.visual)assert.notDeepEqual(t.visual,source.visual,t.id+" repeats drawing");
  assert.equal(registry.singleTask(t.id,[]).fresh,true,t.id);
}

function correctOption(t,value){
  const right=t.options.filter(o=>o.correct);
  assert.equal(right.length,1,t.id);
  assert.equal(right[0].text,value,t.id);
}
for(const t of added){
  const n=numbers(t.prompt);
  switch(t.sourceId){
    case "n15-q-angle":assert(close(t.answer,180-n[0]-n[1]));break;
    case "n15-q-pythagoras":correctOption(t,Math.hypot(n[0],n[1])+" см");break;
    case "n15-q-area-match":
      for(const pair of t.pairs){const [a,h]=numbers(pair.left);assert(close(numbers(pair.right)[0],a*h/2));}break;
    case "n16-q-cyclic-angle":assert(close(t.answer,180-n[0]));break;
    case "n16-q-central-inscribed":correctOption(t,n[0]/2+"°");break;
    case "n17-q-parallelogram-area":assert(close(t.answer,n[0]*n[1]));break;
    case "n17-q-trapezoid-area":correctOption(t,(n[0]+n[1])*n[2]/2+" см²");break;
    case "n17-q-necessary-properties":
      assert.deepEqual(t.options.filter(o=>o.correct).map(o=>o.text),["Противоположные стороны равны.","Сумма двух соседних углов равна 180°.","Каждая диагональ делит фигуру на два равных треугольника."]);break;
    case "n18-q-triangle-area":assert(close(t.answer,8*5/2));break;
    case "n18-q-diagonal":correctOption(t,Math.hypot(6-1,13-1)+" см");break;
    case "n18-q-cell-scale":
      assert.deepEqual(t.options.filter(o=>o.correct).map(o=>o.text),["Горизонтальная сторона равна 12 см.","Вертикальная сторона равна 6 см.","Периметр равен 36 см.","Площадь равна 72 см²."]);break;
    case "n19-q-triangle-statements":assert.equal(t.options.filter(o=>o.correct).length,3);break;
    case "n19-q-class-inclusion":correctOption(t,"Любой квадрат является ромбом.");break;
    case "n19-q-definitions":assert.equal(new Set(t.pairs.map(p=>p.right)).size,4);break;
    case "n19-q-circle-statements":assert.equal(t.options.filter(o=>o.correct).length,3);break;
    case "n23-q-height":assert(close(t.answer,n[0]*n[1]/Math.hypot(n[0],n[1])));break;
    case "n23-q-chord":assert(close(t.answer,2*Math.sqrt(n[0]**2-n[1]**2)));break;
    case "n24-q-congruence":correctOption(t,"По двум сторонам и углу между ними");break;
    case "n24-q-parallel":correctOption(t,"∠ADE = ∠ABC");break;
    case "n25-q-inradius":assert(close(t.answer,(n[0]+n[1]-n[2])/2));break;
    case "n25-q-height":assert(close(t.answer,Math.sqrt(n[2]**2-((n[1]-n[0])/2)**2)));break;
    case "n25-q-scale":assert(close(t.answer,n[2]*(n[0]/n[1])**2));break;
    default:assert.fail("missing independent calculation "+t.id);
  }
}
console.log("OGE_GEOMETRY_RETRY_OK",{sources:sources.length,added:added.length});
