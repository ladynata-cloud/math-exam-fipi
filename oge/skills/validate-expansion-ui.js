"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {createHarness,STORAGE_PROGRESS,STORAGE_SESSION}=require("./dom-harness");
const {specification}=require("./exam-format");
const data=JSON.parse(fs.readFileSync(path.join(__dirname,"course-data.json"),"utf8"));
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const additions=["arithmetic","functions","geometry","practical","second-part","division"].map(name=>JSON.parse(fs.readFileSync(path.join(__dirname,"expansion-"+name+".json"),"utf8")));
const creative=additions.flatMap(part=>part.topics.flatMap(topic=>topic.creative||[]))
  .concat(JSON.parse(fs.readFileSync(path.join(__dirname,"topics-practical.json"),"utf8")).flatMap(topic=>topic.creative));
const report={status:"running",method:"JSDOM with real event handlers; synthetic SVG dimensions only",generatedAt:new Date().toISOString(),htmlSha256:crypto.createHash("sha256").update(html).digest("hex"),limitations:["No real browser layout, screenshots, touch or student observation.","SVG checks concern mathematical coordinates and state, not rendered typography."],passed:[],failed:null};
function plain(value){return JSON.parse(JSON.stringify(value));}
function test(name,fn){
  if(report.failed)return;
  try{fn();report.passed.push(name);}catch(error){report.failed={name,message:error.message,stack:String(error.stack).replaceAll(__dirname,".")};}
}
function fixture(options,fn){let h=createHarness({...options,html});const context={get h(){return h;},reload(){h=h.reload();return h;}};try{fn(context);}finally{h.close();}}
function svgValid(h){
  for(const figure of h.document.querySelectorAll("[data-figure]")){
    assert(figure.querySelector("svg"),"Expected a drawn figure after valid input.");
    for(const svg of figure.querySelectorAll("svg")){
      assert(!/NaN|Infinity/.test(svg.outerHTML),"Non-finite SVG coordinate.");
      const box=svg.getAttribute("viewBox").split(/\s+/).map(Number);
      assert(box.length===4&&box[2]>0&&box[3]>0,"Invalid SVG bounds.");
    }
  }
}
test("all-topics-keep-four-task-overview",()=>fixture({},({h})=>{
  for(const topic of data.topics){
    h.select("#skill-topic",topic.id);
    assert.equal(h.document.querySelectorAll(".progress-dots span").length,4);
    assert.equal(h.api.task().id,topic.overviewTaskIds[0]);
    assert.equal(h.document.querySelector(".map"),null);
    assert(!h.query(".series-picker").open);
  }
}));
for(const width of [320,736])for(const task of creative)test("workshop-"+task.id+"-"+width,()=>fixture({width},({h})=>{
  h.openStatic(task.id);
  assert(!h.query(".creative-picker").open,"Workshop list must collapse after selection.");
  h.solve();svgValid(h);
  assert.equal(h.api.progress[task.id].independent,1);
  assert.equal(h.api.progress[task.id].learningMode,"creative");
}));
test("function-choice-needs-distinguishing-value",()=>fixture({},context=>{
  let h=context.h;h.openStatic("exp-n11-probe-creative");
  h.click('[data-action="model"][data-value="quadratic"]');
  h.click('[data-action="check"]');
  assert.equal(h.api.state.feedback.kind,"invalid");
  assert.equal(h.api.progress[h.api.task().id],undefined);
  h.click('[data-action="probe"][data-value="0"]');
  h.click('[data-action="probe"][data-value="2"]');
  h.click('[data-action="check"]');
  assert.equal(h.api.state.feedback.kind,"invalid");
  assert.equal(h.api.taskState(h.api.task()).helpUsed,false,"Non-distinguishing data are part of the activity, not a hint.");
  h=context.reload();
  assert.deepEqual(plain(h.api.taskState(h.api.task()).probes),[0,2]);
  h.click('[data-action="probe"][data-value="1"]');
  const rows=Array.from(h.document.querySelectorAll(".task-table tbody tr")).map(row=>row.textContent);
  assert(rows.some(row=>row.includes("Выбрано вами")));
  h.click('[data-action="check"]');
  assert.equal(h.api.state.feedback.ok,true);
  const taskId=h.api.task().id;
  h.click('[data-action="model"][data-value="linear"]');
  assert.equal(h.api.state.feedback,null);
  assert.equal(h.document.querySelector('.task [data-action="next"]'),null);
  h.click('[data-action="check"]');
  assert.equal(h.api.state.feedback.ok,false);
  assert.equal(h.api.progress[taskId].successful,1);
}));
test("fixed-route-resume-and-repeat-do-not-create-new-cards",()=>fixture({},context=>{
  let h=context.h,route=data.routes.find(r=>r.originAtlasId==="6.1");
  h.openRoute(route.id);const ids=h.api.series.materialize(h.api.state.runs[route.id]).map(t=>t.id);
  h.solve();h.click('[data-action="next"]');
  assert.equal(h.api.task().learningMode,"creative");
  h=context.reload();assert.equal(h.api.task().id,ids[1]);
  h.click('[data-action="skip-workshop"]');h.solve();h.click('[data-action="next"]');
  assert(h.query(".ordinary-result").textContent.includes("2 из 2"));
  h.click('[data-action="route"][data-route="'+route.id+'"]');
  const repeated=h.api.state.runs[route.id];
  assert.equal(repeated.fresh,false);
  assert.deepEqual(plain(h.api.series.materialize(repeated).map(t=>t.id)),plain(ids));
  assert(h.document.body.textContent.includes("уже встречались"));
}));
test("one-extra-ordinary-task-can-be-opened-from-map",()=>fixture({},({h})=>{
  h.openStatic("exp-n12-units-entry");
  assert(h.api.state.activeRun.startsWith("task:"));
  h.solve();h.click('[data-action="next"]');
  assert(h.query(".ordinary-result").textContent.includes("1 из 1"));
}));
test("circle-input-keeps-given-points-and-removes-stale-circle",()=>fixture({},({h})=>{
  h.openStatic("exp-n16-center-creative");h.fillCorrect();
  const task=h.api.task(),d=task.visual.dynamic;
  const svg=h.query('[data-figure="custom"] svg');
  const circle=svg.querySelector('[data-geometry-circle]');assert(circle);
  const cx=+circle.getAttribute("cx"),cy=+circle.getAttribute("cy"),radius=+circle.getAttribute("r");
  const points=Array.from(svg.querySelectorAll('circle:not([data-geometry-circle])')).filter(node=>node.getAttribute("fill")==="var(--accent)");
  assert.equal(points.length,task.visual.points.length);
  for(const point of points)assert(Math.abs(Math.hypot(+point.getAttribute("cx")-cx,+point.getAttribute("cy")-cy)-radius)<1e-7,"A given point is not on the constructed circle.");
  h.input('[data-field="build"][data-name="'+d.r+'"]',"");
  assert(h.query('[data-figure="custom"]').querySelector("svg"));
  assert.equal(h.document.querySelector('[data-geometry-circle]'),null);
  assert(h.query(".figure-placeholder").textContent.length>0);
}));
test("unused-distance-answer-does-not-hide-geometry",()=>fixture({},({h})=>{
  h.openStatic("exp-n18-distance-creative");h.fillCorrect();
  const t=h.api.task(),d=t.visual.dynamic;
  const coordinateNames=[d.x,d.y];
  const other=t.fields.find(f=>!coordinateNames.includes(f.name));assert(other);
  h.input('[data-field="build"][data-name="'+other.name+'"]',"");
  assert(h.document.querySelector('[data-figure="custom"] svg'));
  assert.equal(h.document.querySelector(".figure-placeholder"),null);
}));
test("piecewise-graph-updates-with-coefficients",()=>fixture({},({h})=>{
  h.openStatic("exp-n11-tariff-creative");h.fillCorrect();
  const before=h.query('[data-piecewise-segment="1"]').getAttribute("d");
  h.input('[data-field="build"][data-name="k"]',31);
  const after=h.query('[data-piecewise-segment="1"]').getAttribute("d");
  assert.notEqual(before,after);
  assert(h.query('[data-piecewise-segment="0"]').getAttribute("d"));
  const ends=Array.from(h.document.querySelectorAll("[data-endpoint]")).map(el=>el.getAttribute("data-endpoint"));
  assert(ends.includes("closed")&&ends.includes("open"));
  h.input('[data-field="build"][data-name="k"]',"");
  assert.equal(h.document.querySelector('[data-piecewise-segment="1"]'),null);
  assert(h.query(".figure-placeholder"));
}));
test("calibration-keeps-original-labels-after-empty-input",()=>fixture({},({h})=>{
  h.openStatic("exp-n7-calibration-workshop");h.fillCorrect();
  assert(h.query('[data-figure="custom"]').textContent.includes("Ваши значения"));
  h.input('[data-field="build"][data-name="first"]',"");
  const figure=h.query('[data-figure="custom"]');
  assert(figure.querySelector("svg"));
  assert(!figure.textContent.includes("Ваши значения"));
  assert(figure.textContent.includes("−2")&&figure.textContent.includes("4"));
}));
for(const width of [320,736])for(const family of ["bridge-decimal-product","bridge-root-point","bridge-algebraic-fraction"])
test("new-family-"+family+"-"+width,()=>fixture({width},({h})=>{
  h.openFamily(family);const task=h.solve();svgValid(h);
  if(family==="bridge-root-point"){
    const circles=Array.from(h.document.querySelectorAll("[data-numberline-point]"));
    assert.equal(circles.length,4);
    const xs=circles.map(c=>+c.getAttribute("cx"));
    assert(xs.every((x,i)=>i===0||x>xs[i-1]));
    const v=task.visual;
    const ratios=circles.map(c=>(+c.getAttribute("cx")-xs[0])/(xs.at(-1)-xs[0]));
    ratios.forEach((ratio,i)=>assert(Math.abs(ratio-(v.points[i].x-v.points[0].x)/(v.points.at(-1).x-v.points[0].x))<1e-9));
  }
}));
test("answer-notation-is-separate-from-mathematical-progress",()=>fixture({},context=>{
  let h=context.h;
  const suitable=data.topics.find(t=>t.id==="n6").quick.find(t=>specification(t,"n6"));assert(suitable);
  h.openStatic(suitable.id);
  h.solve();const task=h.api.task(),spec=specification(task,"n6");assert(spec&&spec.kind==="number");
  const progressBefore=h.storage.get(STORAGE_PROGRESS);
  h.openDetails(".exam-format");
  h.input('[data-field="exam-answer"]',String(spec.expected)+"+0");
  h.click('[data-action="check-format"]');
  assert.equal(h.api.taskState(task).examFeedback.ok,false);
  assert.equal(h.storage.get(STORAGE_PROGRESS),progressBefore);
  h.input('[data-field="exam-answer"]',String(spec.expected).replace(".",","));
  h.click('[data-action="check-format"]');
  assert.equal(h.api.taskState(task).examFeedback.ok,true);
  assert.equal(h.storage.get(STORAGE_PROGRESS),progressBefore);
  h=context.reload();
  assert.equal(h.api.taskState(h.api.task()).formatSucceeded,true);
  assert.equal(h.storage.get(STORAGE_PROGRESS),progressBefore);
}));
test("graph-matching-answer-has-fixed-digit-order",()=>fixture({},({h})=>{
  h.openFamily("func-graph-match");h.solve();const t=h.api.task(),spec=specification(t,"n11");assert(spec);
  h.openDetails(".exam-format");
  assert.equal(h.document.querySelectorAll(".format-options li").length,t.matchOptions.length);
  h.input('[data-field="exam-answer"]',spec.expected.split("").join(" "));
  h.click('[data-action="check-format"]');assert.equal(h.api.taskState(t).examFeedback.formatOk,false);
  h.input('[data-field="exam-answer"]',spec.expected);h.click('[data-action="check-format"]');
  assert.equal(h.api.taskState(t).examFeedback.ok,true);
}));
test("statement-notation-accepts-equivalent-order-without-extra-credit",()=>fixture({},({h})=>{
  const topic=data.topics.find(t=>t.id==="n19"),task=topic.quick.find(t=>t.type==="multi");assert(task);
  h.openStatic(task.id);h.solve();const spec=specification(task,"n19");assert(spec);
  h.openDetails(".exam-format");const before=h.storage.get(STORAGE_PROGRESS);
  h.input('[data-field="exam-answer"]',spec.expected.split("").reverse().join(""));
  h.click('[data-action="check-format"]');assert.equal(h.api.taskState(h.api.task()).examFeedback.ok,true);
  assert.equal(h.storage.get(STORAGE_PROGRESS),before);
}));
function finishOverview(h,help=-1){
  for(let i=0;i<4;i++){
    if(i===help)h.click('[data-action="hint"]');
    h.solve();h.click('.task [data-action="next"]');
  }
  assert.match(h.query(".ordinary-result").textContent,/4 из 4/);
}
test("all-26-overviews-lead-to-practice-without-another-catalog",()=>fixture({},({h})=>{
  for(const topic of data.topics){
    h.select("#skill-topic",topic.id);
    finishOverview(h);
    const link=h.query(".completed .study-next a").getAttribute("href");
    if(/^n[1-5]$/.test(topic.id))assert(topic.sourceLinks.some(item=>item.href===link));
    else assert.equal(link,topic.id==="base"?"/trainers/oge-task6-fractions.html":topic.sourceHref);
    assert(!h.document.querySelector(".study-next button"));
    assert.match(h.query(".ordinary-result").textContent,/Без подсказки приложения — 4/);
  }
}));
// The next seed (60) would give y = x − 2 again, despite a different task ID.
test("graph-error-shows-the-selected-line-and-a-fresh-graph-after-practice",()=>fixture({storage:new Map([[STORAGE_SESSION,JSON.stringify({seedCounter:989})]])},context=>{
  let h=context.h;
  const {k,b}=h.api.task().visual;
  const duplicate=h.api.series.task("func-graph-formula",60).visual;
  assert(duplicate.k===k&&duplicate.b===b);
  for(const [index,reason] of [[1,/убывает/],[2,/выше нуля/]]){
    h.click('[data-action="option"][data-index="'+index+'"]');
    assert(!h.document.querySelector(".figure line[stroke-dasharray]"));
    h.click('[data-action="check"]');
    const comparison=h.query(".figure line[stroke-dasharray]");
    assert.equal(+comparison.getAttribute("y1")<+comparison.getAttribute("y2"),index===1);
    assert.match(h.query(".feedback.bad").textContent,reason);
    assert(!h.document.querySelector('.task [data-action="next"]'));
  }
  h.click('[data-action="hint"]');
  assert.equal(h.document.querySelectorAll(".figure circle").length,2);
  finishOverview(h);
  const result=h.query(".ordinary-result").textContent;
  assert.match(result,/Без подсказки приложения — 3/);
  h=context.reload();
  h.click('.study-next [data-follow-up="n11-q1"]');
  assert.equal(h.api.task().familyId,"func-graph-formula");
  assert.equal(h.api.task().visual.kind,"graph");
  assert(h.api.task().visual.k!==k||h.api.task().visual.b!==b);
  h.solve();h.click('.task [data-action="next"]');h.click('.completed [data-action="return"]');
  assert.equal(h.query(".ordinary-result").textContent,result);
  assert(!h.document.querySelector(".study-next button"));
  assert.equal(h.api.progress["n11-q1"].independent,0);
}));
test("a-new-pass-gets-empty-dots-but-preserves-skill-history",()=>fixture({},context=>{
  let h=context.h;
  finishOverview(h);
  const before=h.storage.get(STORAGE_PROGRESS);
  h.click('.completed [data-action="restart"]');
  h=context.reload();
  assert.equal(h.document.querySelectorAll(".progress-dots .done").length,0);
  assert.equal(h.storage.get(STORAGE_PROGRESS),before);
  assert(!h.document.querySelector('.task [data-action="next"]'));
  finishOverview(h,1);
  assert.match(h.query(".ordinary-result").textContent,/Без подсказки приложения — 3/);
  assert.equal(h.query(".study-next button").dataset.family,"func-substitution");
  assert.equal(h.api.progress["n11-q2"].independent,1);
  assert.equal(h.api.progress["n11-q2"].helped,1);
}));
test("practical-and-written-follow-ups-preserve-the-skill-and-exact-repeat",()=>fixture({storageBlocked:true},({h})=>{
  h.select("#skill-topic","n1");finishOverview(h,1);
  const tires=h.query(".study-next a");
  assert(tires.pathname.endsWith("/practice-1-5-tires.html"));
  assert.equal(tires.target,"_blank");
  h.select("#skill-topic","n24");finishOverview(h,0);
  assert.match(h.query(".completed .written-work-note").textContent,/Полное письменное решение/);
  h.click(".study-next button");
  assert.equal(h.api.task().skillId,"n24-congruence");
  assert.equal(h.api.task().id,"retry-n24-q-congruence");
  assert(!h.document.querySelector('[data-action="skip-workshop"]'));
  h.solve();h.click('.task [data-action="next"]');h.click('.completed [data-action="return"]');
  assert(!h.document.querySelector(".study-next button"));
}));
test("storage-unavailable-still-allows-new-activity",()=>fixture({storageBlocked:true},({h})=>{
  h.openStatic("exp-n11-probe-creative");h.solve();assert.equal(h.api.state.feedback.ok,true);
  assert(h.document.body.textContent.includes("Ответы и подсказки доступны в этой открытой вкладке."));
}));
const retryCards=require("./series-retry").concat(require("./geometry-retry"));
test("retry-bank-covers-distinct-overview-actions",()=>{
  assert.equal(retryCards.length,60);
  assert.equal(new Set(retryCards.map(q=>q.sourceId)).size,60);
  for(const q of retryCards){
    const t=data.topics.find(top=>top.id===q.topicId);
    assert(t.overviewTaskIds.includes(q.sourceId));
    const source=t.quick.find(s=>s.id===q.sourceId);
    assert.equal(q.skillId,source.skillId);assert.notEqual(q.prompt,source.prompt);
    assert.equal(q.id,"retry-"+q.sourceId);assert.equal(q.learningMode,"quick");
    assert(q.hint&&q.explanation&&q.title);
    if(q.type==="choice"||q.type==="multi"){
      const correct=q.options.filter(o=>o.correct);
      assert(correct.length>0&&correct.length<q.options.length);
      if(q.type==="choice")assert.equal(correct.length,1);
    }
    if(q.type==="match")for(const p of q.pairs)assert(p.right&&(!q.matchOptions||q.matchOptions.includes(p.right)));
  }
});
for(const q of retryCards)test("first-difficulty-"+q.sourceId,()=>fixture({width:320},context=>{
  const top=data.topics.find(t=>t.id===q.topicId);
  let h=context.h;
  h.select("#skill-topic",top.id);
  finishOverview(h,top.overviewTaskIds.indexOf(q.sourceId));
  const result=h.query(".ordinary-result").textContent;
  assert.match(result,/Без подсказки приложения — 3/);
  const target='.study-next [data-follow-up="'+q.sourceId+'"]';
  assert.equal(h.query(target).dataset.task,q.id);
  assert(h.query(".study-next a").pathname.startsWith("/trainers/"));
  h.click(target);assert.equal(h.api.task().id,q.id);
  assert.equal(h.api.taskState(h.api.task()).helpUsed,false);
  assert(!h.document.querySelector('.task [data-action="next"]'));
  if(q.type==="number"){h.click('[data-action="check"]');assert(!h.api.state.feedback.ok);}
  h.solve();svgValid(h);
  assert.equal(h.api.progress[q.id].independent,1);
  h.click('.task [data-action="next"]');
  if(top.assessment==="written-steps")assert(h.query(".written-work-note").textContent.includes("обоснованием"));
  h.click('.completed [data-action="return"]');
  assert.equal(h.query(".ordinary-result").textContent,result);
  assert(!h.document.querySelector(target));assert.equal(h.api.progress[q.sourceId].independent,0);
}));
test("retry-help-and-return-do-not-claim-an-independent-solution",()=>fixture({},context=>{
  let h=context.h;
  h.select("#skill-topic","n2");finishOverview(h,1);
  h.click('.study-next button');assert.equal(h.api.task().id,"retry-n2-q-tire-inch");
  h.click('[data-action="hint"]');h=context.reload();
  assert.equal(h.api.task().id,"retry-n2-q-tire-inch");
  h.solve();h.click('.task [data-action="next"]');h.click('.completed [data-action="return"]');
  assert.match(h.query(".study-next button").textContent,/Повторить пример/);
  assert.equal(h.api.progress["retry-n2-q-tire-inch"].independent,0);
  h.click(".study-next button");
  assert.equal(h.api.taskState(h.api.task()).answer,"");
  assert.equal(h.api.taskState(h.api.task()).helpUsed,true);
  assert(!h.document.querySelector('.task [data-action="next"]'));
  assert.equal(h.document.querySelectorAll(".progress-dots .done").length,0);
  h.solve();h.click('.task [data-action="next"]');
  assert.match(h.query(".ordinary-result").textContent,/Без подсказки приложения — 0/);
}));
// Read the square back from the SVG. Test its geometry, not just the marker count.
function rightCorners(h,expected){
  svgValid(h);
  const markers=Array.from(h.document.querySelectorAll('.task [data-mark="right"]'));
  assert.equal(markers.length,expected,h.api.task().id);
  return markers.map(marker=>{
    const [p,q,r]=marker.getAttribute("d").split(" ").map(s=>s.slice(1).split(",").map(Number));
    const u=[p[0]-q[0],p[1]-q[1]],v=[r[0]-q[0],r[1]-q[1]];
    assert(Math.abs(u[0]*v[0]+u[1]*v[1])<1e-6,"Perpendicular marker sides");
    assert(Math.hypot(...u)>2&&Math.abs(Math.hypot(...u)-Math.hypot(...v))<1e-6,"Equal, visible marker sides");
    return {corner:[p[0]+r[0]-q[0],p[1]+r[1]-q[1]],first:p,last:r};
  });
}
function vertices(h){
  return Array.from(h.document.querySelectorAll('.task svg circle[r="3"][fill="var(--accent)"]'),
    p=>[+p.getAttribute("cx"),+p.getAttribute("cy")]);
}
function samePoint(a,b){assert(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6,"Marker must touch the intended vertex");}
function onRay(at,mark,to){
  const x=mark[0]-at[0],y=mark[1]-at[1],dx=to[0]-at[0],dy=to[1]-at[1];
  assert(Math.abs(x*dy-y*dx)<1e-6&&x*dx+y*dy>0,"Marker must lie on the intended ray");
}
for(const width of [320,736])test("geometry-marks-match-rays-and-constructions-"+width,()=>fixture({width},({h})=>{
  h.openStatic("n23-q-height");
  const [a,foot,b,c]=vertices(h),[top,base]=rightCorners(h,2);
  samePoint(top.corner,c);onRay(c,top.first,a);onRay(c,top.last,b);
  samePoint(base.corner,foot);onRay(foot,base.first,c);onRay(foot,base.last,b);
  h.openStatic("n15-c-outside-height");
  const [left,,apex]=vertices(h),[outside]=rightCorners(h,1);
  samePoint(outside.corner,[apex[0],left[1]]);
  const extension=h.query('[data-construction="extension"] line');
  assert(extension.hasAttribute("stroke-dasharray"));
  samePoint([+extension.getAttribute("x2"),+extension.getAttribute("y2")],outside.corner);
  assert(Array.from(h.document.querySelectorAll(".task svg text")).some(t=>t.textContent==="D"));
  h.openStatic("n17-c-tilt-area");
  for(const skew of [-2,0,2]){
    h.input("#area-skew",skew);const [bottom,upper]=rightCorners(h,2);
    assert(Math.abs(bottom.corner[0]-upper.corner[0])<1e-6);
    assert.equal(!!h.document.querySelector('[data-construction="extension"]'),skew<0);
  }
  h.openStatic("n18-c-move-apex");rightCorners(h,0);h.click('[data-action="hint"]');
  for(const x of [-4,0,2,6,10]){
    h.input("#build-x",x);const [a,,c]=vertices(h);
    samePoint(rightCorners(h,1)[0].corner,[c[0],a[1]]);
    assert.equal(!!h.document.querySelector('[data-construction="extension"]'),x<0||x>6);
  }
  h.openStatic("n25-q-height");rightCorners(h,4);
  h.openStatic("n25-c-incircle");rightCorners(h,1);h.click('[data-action="hint"]');
  const radiusEnd=rightCorners(h,2)[1].corner,circle=h.query("[data-geometry-circle]");
  const [A,B]=vertices(h);onRay(A,radiusEnd,B);
  assert(Math.abs(Math.hypot(radiusEnd[0]-circle.getAttribute("cx"),radiusEnd[1]-circle.getAttribute("cy"))-circle.getAttribute("r"))<1e-6);
}));
test("geometry-guides-do-not-give-away-the-proof-or-independent-credit",()=>fixture({},context=>{
  let h=context.h;
  for(const id of ["exp-n15-right-entry","n24-c-proof-order"]){
    h.openStatic(id);rightCorners(h,0);
    h.click('[data-action="hint"]');rightCorners(h,0);
    h.click('[data-action="solution"]');rightCorners(h,1);
    h.click('[data-action="solution"]');rightCorners(h,0);
    h.solve();rightCorners(h,1);assert.equal(h.api.progress[id].independent,0);
  }
  h.openStatic("exp-n15-right-exit");rightCorners(h,0);h.solve();rightCorners(h,1);
  h=context.reload();rightCorners(h,1);assert.equal(h.api.progress["exp-n15-right-exit"].independent,1);
  h.input("#skill-answer","89");rightCorners(h,0);
}));
test("geometry-help-tracks-the-checked-answer-and-clears-on-edit",()=>fixture({},({h})=>{
  h.openStatic("n23-c-area");
  h.input("#build-S",30);h.input("#build-h","30/13");h.click('[data-action="check"]');
  const advice=h.query(".feedback.bad").textContent;
  assert.match(advice,/Площадь верна.*13h = 30/);
  h.click('[data-action="hint"]');assert.equal(h.query("[data-current-hint]").textContent,advice);
  h.input("#build-S",20);
  assert(!h.document.querySelector(".feedback.bad"));
  assert(!h.query("[data-current-hint]").textContent.includes("Площадь верна"));
  h.click('[data-action="check"]');assert.match(h.query(".feedback.bad").textContent,/2S = 40/);
  h.click('[data-action="solution"]');assert(!h.document.querySelector("[data-current-hint]"));
  h.solve();assert.equal(h.api.progress["n23-c-area"].independent,0);
}));
test("geometry-shows-only-relevant-conclusions",()=>fixture({},({h})=>{
  h.openStatic("n23-q-similarity");h.click('[data-action="solution"]');rightCorners(h,0);
  h.openStatic("n23-q-chord");rightCorners(h,1);
  h.openStatic("n23-q-tangent");rightCorners(h,0);h.click('[data-action="hint"]');rightCorners(h,1);
  h.openStatic("n24-q-circle");
  assert(!h.document.querySelector('[data-mark="shared-arc"]'));
  h.click('[data-action="hint"]');h.query('[data-mark="shared-arc"]');
  assert(!h.document.querySelector('[data-mark="arc"]'));
  h.click('[data-action="solution"]');assert.equal(h.document.querySelectorAll('[data-mark="arc"]').length,2);
  h.openStatic("n25-q-bisector");rightCorners(h,0);
  assert.equal(h.document.querySelectorAll('[data-mark="arc"]').length,2);
  h.openStatic("n17-c-diagonals-counterexample");h.click('[data-action="hint"]');rightCorners(h,1);
  h.input("#build-s",1);rightCorners(h,0);
  assert.match(h.query("[data-geometry-note]").textContent,/AC² = 34, BD² = 18/);
  for(const id of ["exp-n16-center-entry","exp-n16-center-exit","exp-n16-center-creative"]){
    h.openStatic(id);h.click('[data-action="hint"]');rightCorners(h,0);
    h.solve();
    const marks=rightCorners(h,id==="exp-n16-center-entry"?2:4);
    const center=h.query('.task [data-geometry-step="solution"] circle[r="4"]');
    samePoint(marks[marks.length-1].corner,[+center.getAttribute("cx"),+center.getAttribute("cy")]);
  }
}));
report.status=report.failed?"failed":"passed";report.passedCases=report.passed.length;
fs.writeFileSync(path.join(__dirname,"QA_EXPANSION_DOM.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({status:report.status,passed:report.passedCases,failed:report.failed}));
process.exitCode=report.failed?1:0;
