"use strict";
// Run with Playwright + Chromium after build.py. All navigation stays in an isolated
// browser context. There is no live user data, score submission or external fetch.
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const {topics}=require("./course-data.json");
const {families}=require("./series-catalog.json");
const cards=topics.flatMap(t=>t.quick.concat(t.creative)).concat(require("./series-retry"),families.map(f=>f.sample));
const exercises=cards.filter(t=>t.type==="tiltArea"||["polygon","rectangles","circleSquare"].includes(t.visual?.kind));
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const mistakes={
  "exp-n15-right-exit":25,"exp-n15-area-entry":12,"exp-n15-area-exit":45,
  "exp-n16-center-entry":4,"exp-n16-center-exit":2,"exp-n16-tangents-entry":8,"exp-n16-tangents-exit":14,
  "exp-n17-trapezoid-entry":64,"exp-n17-trapezoid-exit":80,"n17-c-tilt-area":20,
  "exp-n17-vertex-entry":5,"exp-n17-vertex-exit":5,"exp-n18-complement-entry":12,"exp-n18-complement-exit":14,
  "exp-n18-distance-entry":7,"exp-n18-distance-exit":100,"n23-x-height":15,"n23-x-chord":8,
  "retry-n23-q-similarity":8,"retry-n23-q-tangent":8,"retry-n25-q-bisector":7.5,
  "n25-x-trapezoid":12,"n25-x-inradius":1.5,"retry-n1-q-apartment-plan":3,"retry-n3-q-grid-diagonal":10,
  "n3-c-road-comparison":{viaTime:30},"exp-n8-cut-workshop":{area:289},"exp-n15-area-creative":{p:24,q:24},
  "exp-n16-center-creative":{oy:3},"exp-n16-tangents-creative":{y:7},
  "n17-c-diagonals-counterexample":{s:0},"exp-n17-vertex-creative":{dy:4},"n18-c-move-apex":{x:2},
  "exp-n18-complement-creative":{right:9},"exp-n18-distance-creative":{path:5},
  "n23-c-area":{h:30/13},"n23-c-chord":{c:6},"n25-c-trapezoid":{h:8},
  "n25-c-incircle":{p:42},"n25-c-vertex":{S:168},"n5-c-road-schedule":{departure:20,rest:20},
  "n18-c-area-perimeter-counterexample":{a:2,b:8}
};
async function fill(page,correct,id){
  // Operate only the rendered controls. The task state is read, never mutated.
  await page.evaluate(({correct,wrong})=>{
    const task=window.OGESkillLab.task(),doc=sel=>document.querySelector(".task "+sel);
    function input(sel,value,event="input"){
      const node=doc(sel);node.value=String(value);node.dispatchEvent(new Event(event,{bubbles:true}));
    }
    switch(task.type){
      case "number":case "tiltArea":{
        const diagnostics=task.diagnostics||window.OGE_MISTAKES[task.id];
        const value=correct?(task.answer??task.base*task.height):(wrong??diagnostics[0].value);
        input("#skill-answer",String(value).replace(".",","));break;
      }
      case "choice":case "multi":{
        const bad=task.options.findIndex(o=>!o.correct);
        task.options.forEach((o,i)=>{
          const button=doc('[data-action="option"][data-index="'+i+'"]');
          if((button.getAttribute("aria-pressed")==="true")!==(correct?o.correct:i===bad))button.click();
        });
        break;
      }
      case "match":
        task.pairs.forEach(({right},i)=>{
          const alternate=task.pairs.find(p=>p.right!==right).right;
          input("#match-"+i,correct||i?right:alternate,"change");
        });break;
      case "order":{
        const target=task.answer.slice();
        if(!correct)[target[1],target[2]]=[target[2],target[1]];
        for(const [i,item] of target.entries()){
          const at=Array.from(document.querySelectorAll(".task .order-list .step"),node=>node.textContent).indexOf(item);
          if(at<0)throw new Error("Order item missing");
          for(let j=at;j>i;j--)doc('[data-action="up"][data-index="'+j+'"]').click();
        }
        break;
      }
      case "build":
        for(const field of task.fields)input("#build-"+field.name,correct?task.exampleSolution[field.name]:wrong[field.name]??task.exampleSolution[field.name]);
        break;
      default:throw new Error("Missing fixture for "+task.id);
    }
  },{correct,wrong:mistakes[id]});
}
async function inspect(page,id,phase){
  const r=await page.evaluate(()=>{
    const svg=document.querySelector(".task .figure svg"),box=svg.getBoundingClientRect();
    const texts=[...svg.querySelectorAll("text")],marks=[...svg.querySelectorAll('[data-mark="right"]')],issues=[];
    const overlap=(a,b)=>a.left+1<b.right&&a.right>b.left+1&&a.top+1<b.bottom&&a.bottom>b.top+1;
    for(const [i,node] of texts.entries()){
      const r=node.getBoundingClientRect();
      if(r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1)issues.push("clipped "+node.textContent);
      for(const other of texts.slice(i+1).concat(marks)){
        if(overlap(r,other.getBoundingClientRect()))issues.push("overlap "+node.textContent+" / "+(other.textContent||"right angle"));
      }
    }
    if(/NaN|Infinity/.test(svg.outerHTML))issues.push("non-finite SVG");
    if(document.documentElement.scrollWidth>innerWidth)issues.push("horizontal overflow");
    const task=window.OGESkillLab.task(),text=s=>document.querySelector(".task "+s)?.textContent||"";
    if(task.visual?.kind==="circleSquare"){
      const square=svg.querySelector("rect").getBoundingClientRect();
      const radius=texts.find(x=>x.textContent.startsWith("r = ")).getBoundingClientRect();
      if(radius.right>square.right-1)issues.push("radius label crosses square");
    }
    return {task:task.familyId||task.id,issues,marks:marks.length,labels:texts.map(x=>x.textContent),
      hint:text("[data-current-hint]"),note:text("[data-geometry-note]"),error:text(".feedback.bad"),solved:!!text(".feedback.good"),
      next:!!text('[data-action="next"]'),independent:window.OGESkillLab.progress[task.id]?.independent};
  });
  assert.equal(r.task,id);
  assert.deepEqual(r.issues,[],id+" "+phase+" "+JSON.stringify(r.issues));
  if(["exp-n15-right-entry","exp-n15-right-exit","n24-c-proof-order"].includes(id)){
    assert.equal(r.marks,["solution","solved"].includes(phase)?1:0,id+" proof phase "+phase);
  }
  if(id.startsWith("exp-n16-center-")){
    const count=id==="exp-n16-center-entry"?2:4;
    assert.equal(r.marks,["solution","solved"].includes(phase)?count:0,id+" center phase "+phase);
  }
  if(process.env.GEOMETRY_VERBOSE)console.log(JSON.stringify({id,phase,...r}));
  return r;
}
async function checkCoincidence(page,id){
  const quad=id==="exp-n17-vertex-creative";
  const positions=quad?[[-1,1,"D=A"],[3,2,"D=B"],[4,6,"D=C"],[3.05,2.05,"D"],[1,4,"D"]]:
    [[0,0,"P=A"],[3,4,"P=B"],[1,2,"P"]];
  for(const [x,y,name] of positions){
    await page.locator(quad?"#build-dx":"#build-px").fill(String(x));
    await page.locator(quad?"#build-dy":"#build-py").fill(String(y));
    const r=await inspect(page,id,"position");
    assert(r.labels.includes(name),id+" moved point "+name);
    assert.equal(r.note.includes("совпала"),name.includes("="),id+" coincidence cue");
  }
  return positions.length;
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
  const errors=[],widths=[320,390,1280];
  let checked=0,positions=0;
  try{
    for(const width of widths){
      const ctx=await browser.newContext({viewport:{width,height:850},reducedMotion:"reduce"});
      await ctx.route("**/*",r=>r.request().resourceType()==="document"?r.fulfill({contentType:"text/html; charset=utf-8",body:html}):r.abort());
      let page;
      const click=action=>page.evaluate(action=>{
        document.querySelector('.task [data-action="'+action+'"]').click();
        return new Promise(done=>requestAnimationFrame(()=>done()));
      },action);
      for(const [i,card] of exercises.entries()){
        // Bound the browser history of this large, self-contained lesson.
        if(i%10===0){
          if(page)await page.close();
          page=await ctx.newPage();page.setDefaultTimeout(12000);
          page.on("pageerror",e=>errors.push(e.message));
        }
        const id=card.familyId||card.id;
        try{
          await page.goto("https://geometry.invalid/oge/skills/?route="+(card.familyId?"family:":"task:")+id);
          await page.waitForSelector(".task .figure svg");
          await inspect(page,id,"given");
          if(["exp-n17-vertex-creative","exp-n18-distance-creative"].includes(id))positions+=await checkCoincidence(page,id);
          await click("hint");const initial=await inspect(page,id,"firstHint");
          assert(initial.hint.length>10);await click("hint");
          await fill(page,false,id);await click("check");const bad=await inspect(page,id,"wrong");
          assert(bad.error.length>10&&!bad.next,"Wrong response must give a correction");
          assert.notEqual(bad.error,initial.hint,"An error needs a specific response");
          await click("hint");const follow=await inspect(page,id,"afterMistake");
          assert.equal(follow.hint,bad.error,"Keep the feedback for the current attempt");
          await click("solution");await inspect(page,id,"solution");
          await click("solution");await click("hint");await fill(page,true,id);await click("check");
          const good=await inspect(page,id,"solved");
          assert(good.solved&&good.next);assert.equal(good.independent,0);
          assert.deepEqual(errors,[]);
          checked++;
        }catch(e){throw new Error(width+"px "+id+" "+e.stack);}
        await page.evaluate(()=>localStorage.clear());
      }
      await ctx.close();
    }
    console.log(JSON.stringify({status:"PASS",exercises:exercises.length,widths,attempts:checked,states:checked*6,extraPositions:positions}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
