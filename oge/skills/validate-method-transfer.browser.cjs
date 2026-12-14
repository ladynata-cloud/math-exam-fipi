"use strict";
// Sequential real browser scenarios. Serve only the generated local file and
// keep the test profile separate from any learner account or board session.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require("playwright");
const {topics,solutionsFor}=require("./validate-method-transfer.cjs");
const {witness}=require("./task-input.js");
const data=require("./course-data.json");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const origin="https://mathexam.test/oge/skills/";
const screen=process.env.OGE_TRANSFER_SHOTS;
const counts={runs:0,answers:0,controls:0,wrong:0,reloaded:0,deferred:0,layouts:0,allSeedForms:0,series:0};
const errors=[];
const action=(p,name)=>p.locator('[data-transfer="'+name+'"]');
const input=(p,i)=>p.locator("#transfer-field-"+i);
const mistakes={
  n6:[["24"],/меньшее число/],
  n7:[["2"],/разность подписанных/],
  n8:[["3"],/расстояние до нуля/],
  n9:[["4"],/Прибавь/],
  n10:[["2/5"],/синего/],
  n11:[["4"],/две клетки/],
  n12:[["15"],/Это минуты/],
  n13:[["14"],/обратное действие/],
  n14:[["4","4"],/стрелки/],
  n19:[["3","3"],/все три стороны равны/]
};
async function makePage(browser,width,blocked=false) {
  const page=await browser.newPage({viewport:{width,height:width===320?650:860},colorScheme:width===390?"dark":"light",
    isMobile:width<520,hasTouch:width<520,reducedMotion:"reduce",serviceWorkers:"block"});
  page.setDefaultTimeout(20000);
  page.on("pageerror",e=>errors.push([page.url(),e.message]));
  await page.route("**/*",r=>{
    if(!r.request().url().startsWith(origin)){errors.push(["external",r.request().url()]);return r.abort();}
    return r.fulfill({contentType:"text/html; charset=utf-8",body:html});
  });
  await page.addInitScript(blocked=>{
    const original=Date.now;
    Date.now=()=>original()+Number(sessionStorage.getItem("qaElapsed")||0);
    if(blocked)Object.defineProperty(window,"localStorage",{get(){throw new DOMException("blocked","SecurityError");}});
  },blocked);
  return page;
}
async function snapshot(page){
  return page.evaluate(()=>[localStorage.getItem("mathexam.skillLab.v1"),localStorage.getItem("mathexam.skillLab.session.v2")]);
}
async function solveBase(page,id,mode=""){
  await page.goto(origin+"?topic="+id+mode);
  assert.equal(await action(page,"toggle").count(),0,id+" new panel before success");
  await solveCard(page,data.topics.find(t=>t.id===id).quick[0]);
}
async function solveCard(page,card) {
  const values=witness(card);
  if(values.selected)for(const index of values.selected)await page.locator('button[data-action="option"][data-index="'+index+'"]').click();
  else await page.locator(".task #skill-answer").fill(values.answer);
  await page.locator('.task [data-action="check"]').click();
  await page.locator(".task .feedback.good").waitFor();
}
async function fill(page,values){
  assert.equal(await page.locator(".transfer-fields .field").count(),values.length);
  const options=await page.locator(".transfer-input").evaluateAll(nodes=>nodes.map(n=>n.firstElementChild.tagName==="SELECT"));
  for(let i=0;i<values.length;i++){
    if(options[i])await input(page,i).selectOption(String(values[i]));
    else await input(page,i).fill(String(values[i]));
  }
}
async function layout(page,id,tag){
  const out=await page.locator(".transfer-panel").evaluate(node=>{
    const bad=[];
    if(document.documentElement.scrollWidth>innerWidth+1)bad.push(["page",document.documentElement.scrollWidth,innerWidth]);
    for(const el of node.querySelectorAll("button,input,select")){
      const {x,width,height,right}=el.getBoundingClientRect();
      if(!width||!height)continue;
      if(height<43.95||x<-.5||right>innerWidth+.5)bad.push([el.outerHTML.slice(0,140),x,width,height]);
      if(el.matches("input,select")&&!el.labels?.length)bad.push(["missing label",el.id]);
    }
    for(const svg of node.querySelectorAll("svg")){
      if(!svg.getAttribute("aria-label")||svg.outerHTML.includes("NaN"))bad.push(["invalid SVG"]);
      const box=svg.getBoundingClientRect();
      for(const item of svg.querySelectorAll("text")){
        const label=item.getBoundingClientRect();
        if(label.x<box.x-1||label.y<box.y-1||label.right>box.right+1||label.bottom>box.bottom+1)
          bad.push(["label outside",item.textContent,[label.x-box.x,label.y-box.y,label.right-box.right,label.bottom-box.bottom]]);
      }
    }
    return bad;
  });
  assert.deepEqual(out,[],id+" "+tag+" "+JSON.stringify(out));
  if(screen)await page.locator(".transfer-panel").screenshot({path:path.join(screen,id+"-"+page.viewportSize().width+"-"+tag+".png")});
  counts.layouts++;
}
async function run(page,topic,width) {
  await solveBase(page,topic);
  let baseline=await snapshot(page);
  const opener=action(page,"toggle");
  if(width===320&&screen)await page.locator(".task").screenshot({path:path.join(screen,topic+"-"+width+"-overview.png")});
  assert.equal(await opener.getAttribute("aria-expanded"),"false");
  await opener.press("Enter");
  assert(await page.locator(".transfer-title").evaluate(n=>n===document.activeElement));
  await page.keyboard.press("Escape");
  assert(await opener.evaluate(n=>n===document.activeElement));
  await opener.click();
  const rows=solutionsFor(topic,0);
  for(let i=0;i<rows.length;i++){
    const last=i===rows.length-1;
    const fields=rows[i];
    assert.equal(await action(page,"hint").count(),last?0:1);
    assert.equal(await page.locator(".transfer-success").count(),0);
    assert.equal(await input(page,0).inputValue(),"");
    if(i===0&&width===320){
      await action(page,"hint").click();
      assert((await page.locator(".transfer-tip").innerText()).length>20);
      await action(page,"hint").click();
      const [sample,diagnosis]=mistakes[topic];
      await fill(page,sample);
      await input(page,0).press("Enter");
      assert.match(await page.locator(".transfer-status").innerText(),diagnosis,topic+" guided cue");
      counts.wrong++;
      if(topic==="n19"){
        for(const [v,msg] of [[4,/одной прямой/],[5,/короче основания/]]){
          await fill(page,[2,v]);await action(page,"check").click();
          assert.match(await page.locator(".transfer-status").innerText(),msg);counts.wrong++;
        }
      }
    }
    if(last){
      assert.match(await page.locator(".transfer-title").innerText(),/без подсказок/);
      if(width===320){
        const trial=fields.slice();
        trial[0]=topic==="n19"?3:topic==="n13"?-4:topic==="n6"?60:999;
        await fill(page,trial);await action(page,"check").click();
        assert(await page.locator(".transfer-status").isVisible());
        assert.match(await page.locator(".transfer-title").innerText(),/исправление/);
        counts.wrong++;
        if(topic==="n7"||topic==="n13"||topic==="n19"){
          await page.reload();
          await opener.click();
          assert.equal(await input(page,0).inputValue(),String(trial[0]));
          assert(await page.locator(".transfer-status").isVisible());
          assert.match(await page.locator(".transfer-title").innerText(),/исправление/);
          counts.reloaded++;
          // A normal application reload can restore default topic cursors.
          assert.equal((await snapshot(page))[0],baseline[0]);
          baseline=await snapshot(page);
        }
      }
    }
    await fill(page,fields);
    if(topic==="n8"&&i===0){
      await action(page,"sign").click();assert.equal(await input(page,0).inputValue(),"3");
      await action(page,"sign").click();assert.equal(await input(page,0).inputValue(),"−3");
    }
    if(topic==="n10"&&i===0){
      await input(page,0).fill("3");await action(page,"slash").click();await page.keyboard.type("5");
      assert.equal(await input(page,0).inputValue(),"3/5");
    }
    if(topic==="n13"&&last){
      assert.match(await page.locator(".transfer-picture .status-note").innerText(),/Влево|влево/);
      assert.equal(await page.locator(".transfer-picture circle").getAttribute("fill"),"var(--paper)");
    }
    await layout(page,topic,"step"+i);
    if(width===390)await action(page,"check").click();
    else {
      const field=page.locator(".transfer-fields input").last();
      if(await field.count())await field.press("Enter");else await action(page,"check").click();
    }
    const ok=page.locator(".transfer-success");
    assert(await ok.isVisible(),topic+" "+i+" "+await page.locator(".transfer-panel").innerText());
    assert.deepEqual(await snapshot(page),baseline,topic+" changed ordinary score or saved state");
    counts.answers++;
    if(last){
      assert.match(await ok.innerText(),width===320?/после исправления/:/Верно без подсказки/);
      counts.controls++;
      if(width===390){
        await action(page,"new").click();
        assert.equal(await input(page,0).inputValue(),"");
        assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem("mathexam.skillLab.transfer.v1."+id)).seed,topic),1);
        await page.keyboard.press("Escape");
        await page.locator(".task .after [data-action=next]").click();
        assert(await opener.isVisible(),topic+" detached draft can be reopened");
      }else{
        const old=await page.locator(".task-prompt").innerText();
        await action(page,"continue").click();
        if(width===320&&["n7","n11"].includes(topic)){
          assert.equal(await page.locator(".transfer-box").count(),0);
          assert.equal(await page.locator(".task-prompt").innerText(),old);
        }else assert.notEqual(await page.locator(".task-prompt").innerText(),old);
      }
    }else if(i===rows.length-2&&width===320&&["n7","n11"].includes(topic)){
      await action(page,"later").click();
      assert(await page.locator(".transfer-note").isVisible());
      await page.locator(".task .after [data-action=next]").click();
      await page.evaluate(()=>sessionStorage.setItem("qaElapsed",String(Number(sessionStorage.getItem("qaElapsed")||0)+86500000)));
      await page.reload();
      assert.match(await page.locator(".transfer-note").innerText(),/После перерыва/);
      await opener.click();counts.deferred++;
      assert.match(await page.locator(".transfer-title").innerText(),/После перерыва/);
      baseline=await snapshot(page);
    }else await action(page,"advance").click();
  }
  counts.runs++;
}
// Sweep all numerical variants in one additional mobile page. The real
// pointer and keyboard journeys above are separate from this DOM sweep.
async function variantSweep(browser){
  const page=await makePage(browser,320);
  try{
    for(const id of topics){
      await solveBase(page,id);
      const original=await snapshot(page);
      await action(page,"toggle").click();
      const variants=Array.from({length:6},(_,i)=>solutionsFor(id,i));
      const count=await page.evaluate(({id,variants})=>{
        let count=0;
        const get=name=>document.querySelector('[data-transfer="'+name+'"]');
        const panel=document.querySelector(".transfer-panel");
        function verify(ok,msg){if(!ok)throw Error(id+" at "+count+" "+msg);}
        function layout(){
          verify(document.documentElement.scrollWidth<=innerWidth+1,"page overflow");
          for(const svg of panel.querySelectorAll("svg")){
            const box=svg.getBoundingClientRect();
            const placed=[];
            for(const node of svg.querySelectorAll("text")){
              const b=node.getBoundingClientRect();
              verify(b.x>=box.x-1&&b.y>=box.y-1&&b.right<=box.right+1&&b.bottom<=box.bottom+1,"clipped "+node.textContent);
              for(const item of placed){
                const other=item.bounds;
                const overlapX=Math.min(b.right,other.right)-Math.max(b.left,other.left);
                const overlapY=Math.min(b.bottom,other.bottom)-Math.max(b.top,other.top);
                verify(overlapX<1||overlapY<1,"overlap "+node.textContent+" with "+item.label);
              }
              placed.push({label:node.textContent,bounds:b});
            }
          }
        }
        const send=(field,value)=>{
          field.value=String(value);
          field.dispatchEvent(new Event("input",{bubbles:true}));
        };
        for(let seed=0;seed<variants.length;seed++){
          const rows=variants[seed];
          if(seed>0)get("new").click();
          for(let i=0;i<rows.length;i++){
            const inputs=[...panel.querySelectorAll(".transfer-input input,.transfer-input select")];
            verify(inputs.length===rows[i].length,"field count");
            verify(inputs.every(field=>!field.value),"stale draft");
            verify(!panel.querySelector(".transfer-success"),"preview exposed a result");
            if(i===rows.length-1)verify(!get("hint"),"control contains hint");
            const numeric=value=>{const [a,b=1]=String(value).replace(",",".").split("/");return Number(a)/Number(b);};
            const examples=panel.querySelector("#transfer-format").textContent.match(/\d+(?:[.,/]\d+)?/g)||[];
            for(const sample of examples){
              verify(!rows[i].some(value=>numeric(value)===numeric(sample)),"input example gives away the answer");
            }
            if(id==="n19"&&((i===0&&!seed)||i===rows.length-1)){
              const at=inputs[0].getBoundingClientRect().top+scrollY;
              layout();
              for(let a=1;a<=12;a++)for(let b=1;b<=12;b++){
                send(inputs[0],a);send(inputs[1],b);layout();
                verify(Math.abs(inputs[0].getBoundingClientRect().top+scrollY-at)<1,"input displaced as figure changes");
                if(i===0&&b<2*a){
                  const lengths=Array.from(panel.querySelectorAll("svg line"),line=>line.getTotalLength());
                  verify(lengths.length===3&&Math.abs(lengths[0]/lengths[2]-a/b)<.001&&Math.abs(lengths[0]-lengths[1])<.001,"triangle proportions");
                }
                if(i===rows.length-1){
                  const [given,other]=panel.querySelectorAll("svg rect");
                  const side=Number(panel.querySelector(".transfer-given").textContent.match(/(\d+) см/)[1]);
                  const scale=given.width.baseVal.value/side;
                  verify(Math.abs(other.width.baseVal.value-scale*a)<.001&&Math.abs(other.height.baseVal.value-scale*b)<.001,"rectangle scale");
                }
              }
            }
            rows[i].forEach((value,j)=>send(inputs[j],value));
            if(id==="n11"&&i===rows.length-1){
              const lines=[...panel.querySelectorAll("svg line")].filter(el=>el.getAttribute("stroke-width")==="3");
              const dashed=panel.querySelector(".transfer-given").textContent.includes("пунктирной");
              const line=lines.find(el=>el.hasAttribute("stroke-dasharray")===dashed);
              const grid=panel.querySelectorAll("svg text");
              const scale=Number(grid[0].textContent)/2;
              verify(line&&lines.length===2&&scale>0,"axes and two graphs");
              verify((190-Number(line.getAttribute("y1")))*scale/28===rows[i][0]&&(190-Number(line.getAttribute("y2")))*scale/28===rows[i][1],"endpoint coordinates");
            }
            layout();get("check").click();
            verify(!!panel.querySelector(".transfer-success"),"correct answer rejected "+panel.innerText);
            verify(!/NaN|Infinity|undefined/.test(panel.innerHTML),"nonfinite drawing");
            layout();count++;
            if(i<rows.length-1)get("advance").click();
          }
        }
        return count;
      },{id,variants});
      assert.equal(count,variants.flat().length);
      counts.allSeedForms+=count;
      assert.deepEqual(await snapshot(page),original);
    }
  }finally{await page.close();}
}

async function seriesContinuation(browser){
  const page=await makePage(browser,360);
  try{
    for(const topic of topics){
      const route=data.routes.find(r=>r.topicId===topic&&r.id.startsWith("route-exp"));
      const record=data.topics.find(t=>t.id===topic);
      const cards=route.steps.map(s=>record.quick.find(t=>t.id===s.taskId));
      const opener=action(page,"toggle");
      await page.goto(origin+"?route="+route.id);
      assert.equal(await opener.count(),0);
      await solveCard(page,cards[0]);
      const before=await snapshot(page);
      await opener.click();
      const answers=solutionsFor(topic,0);
      await fill(page,answers[0]);
      await page.keyboard.press("Escape");
      assert.deepEqual(await snapshot(page),before,topic+" changes session from route");
      await page.locator(".task .after [data-action=next]").click();
      assert.equal(await opener.count(),0,topic+" creative workshop isolation");
      await page.locator("[data-action=skip-workshop]").click();
      await solveCard(page,cards[2]);
      if(topic==="n19"){
        await page.locator(".task .after [data-action=next]").click();
        assert(await page.locator(".completed").isVisible());
      }
      const after=await snapshot(page);
      await opener.click();
      assert.equal(await input(page,0).inputValue(),String(answers[0][0]));
      for(let i=0;i<answers.length;i++){
        if(i>0){await action(page,"advance").click();await fill(page,answers[i]);}
        await action(page,"check").click();
        assert(await page.locator(".transfer-success").isVisible(),topic+" route step "+i);
      }
      assert.deepEqual(await snapshot(page),after,topic+" changes course state on completion");
      await action(page,"continue").click();
      assert(await page.locator(".completed").isVisible(),topic+" route return");
      assert.equal(await opener.count(),0,topic+" completed route");
      counts.series++;
    }
  }finally{await page.close();}
}

async function boundaries(browser){
  const blocked=await makePage(browser,320,true);
  try {
    await solveBase(blocked,"n13");await action(blocked,"toggle").click();
    await fill(blocked,["6"]);await action(blocked,"check").click();
    assert(await blocked.locator(".transfer-success").isVisible());
    assert.match(await blocked.locator(".transfer-box").innerText(),/открытой вкладке/);
  }finally{await blocked.close();}
  // Reusing the same profile restores a solved ordinary answer automatically.
  // Use a clean context for each launch flag so each solves a fresh task.
  for(const mode of ["board","learning","groupLesson","embed","embedded","room","teacher","exam","mode"]){
    const isolated=await makePage(browser,320);
    try{
      await isolated.addInitScript(()=>{if(history.state===null)history.replaceState({otherEntry:"keep"},"");});
      await solveBase(isolated,"n8","&"+mode+(mode==="mode"?"=exam":"=1"));
      assert.equal(await isolated.locator(".transfer-box").count(),0,mode+" isolation");
      await isolated.reload();
      assert(await isolated.locator(".task .after").isVisible());
      assert.equal(await isolated.locator(".transfer-box").count(),0,mode+" isolation after reload");
      assert.equal(await isolated.evaluate(()=>history.state.otherEntry),"keep");
      assert.equal(await isolated.evaluate(()=>localStorage.getItem("mathexam.skillLab.transfer.v1.n8")),null);
      await isolated.goto(origin+"?topic=n8&mode=quick");
      assert.equal(await action(isolated,"toggle").count(),1,mode+" leaked to ordinary navigation");
    }finally{await isolated.close();}
  }
  const host=await makePage(browser,390);
  try{
    await host.goto(origin+"?topic=n15");
    await host.evaluate(src=>{
      const frame=document.createElement("iframe");
      frame.src=src;frame.id="practice-frame";document.body.append(frame);
    },origin+"?topic=n8");
    const child=host.frameLocator("#practice-frame");
    await solveCard(child,data.topics.find(t=>t.id==="n8").quick[0]);
    assert.equal(await child.locator(".transfer-box").count(),0,"iframe isolation");
  }finally{await host.close();}
  const page=await makePage(browser,320);
  try{
    await solveBase(page,"n8");
    await action(page,"toggle").click();
    await fill(page,["−3"]);
    await page.locator(".task #skill-answer").fill("0");
    assert.equal(await page.locator(".transfer-box").count(),0,"stale success option after ordinary answer edit");
    assert.equal(await page.locator(".task .after").count(),0);
    await page.evaluate(()=>localStorage.setItem("mathexam.skillLab.transfer.v1.n8",'{"seed":0,"answers":[["<img>"]]}'));
    await page.reload();await page.locator(".task [data-action=check]").click();
    assert.equal(await page.locator(".transfer-box").count(),0);
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [320,390,1280]){
      const page=await makePage(browser,width);
      try{for(const id of topics){await run(page,id,width);console.log("OK",id,width);}}
      finally{await page.close();}
    }
    await boundaries(browser);
    await seriesContinuation(browser);
    await variantSweep(browser);
    assert.deepEqual(errors,[]);
    console.log("OGE_TRANSFER_BROWSER_OK",counts);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
