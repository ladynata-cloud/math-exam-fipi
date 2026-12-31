"use strict";
// Real controls, disposable records and a locally fulfilled document only.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const url="https://skills.invalid/oge/skills/";
async function pageFor(browser,width,blocked=false){
  const context=await browser.newContext({viewport:{width,height:width===320?568:850},hasTouch:true,
    colorScheme:width===390?"dark":"light",reducedMotion:"reduce",offline:true});
  await context.route("**/*",r=>r.request().url().startsWith(url)?
    r.fulfill({contentType:"text/html; charset=utf-8",body:html}):r.abort());
  if(blocked)await context.addInitScript(()=>Object.defineProperty(window,"localStorage",{get(){throw new Error("Unavailable");}}));
  const p=await context.newPage(),errors=[];
  p.setDefaultTimeout(6000);
  p.on("pageerror",e=>errors.push(e.message));
  return {p,async close(){await context.close();assert.deepEqual(errors,[]);}};
}
async function touchAndReload(browser){
  const {p,close}=await pageFor(browser,320);
  try{
    const action=name=>p.locator('.task [data-action="'+name+'"]');
    const current=()=>p.evaluate(()=>OGESkillLab.task());
    const history=id=>p.evaluate(key=>OGESkillLab.progress[key],id);
    const answer=p.locator("#skill-answer");
    const correct=async()=>{await answer.fill(String((await current()).answer).replace(".",","));await answer.press("Enter");};
    await p.goto(url+"?topic=n10");
    const original=await current();
    await answer.fill("0,4");await action("check").tap();await correct();
    const record=await history(original.id);
    assert.deepEqual([record.attempts,record.independent,record.helped],[2,0,1]);
    await action("open-task").tap();
    const other=await current();
    assert.notEqual(other.id,original.id);
    assert.equal(other.skillId,original.skillId);
    assert.equal(await answer.inputValue(),"");
    await answer.fill(String(other.diagnostics[0].value));await action("check").tap();
    assert.equal(await p.locator(".feedback.bad").textContent(),other.diagnostics[0].message);
    await action("hint").press("Enter");
    const choose=label=>p.getByRole("button",{name:label,exact:true});
    await choose(other.step[2]).tap();
    await p.reload();
    assert.equal((await current()).id,other.id);
    assert.equal(await p.locator(".step-error").textContent(),other.step[3]);
    assert.equal(await p.locator("[data-current-hint]").textContent(),other.diagnostics[0].message);
    await choose(other.step[1]).tap();
    await action("step-return").press("Enter");
    assert(await answer.evaluate(el=>el===document.activeElement));
    assert.equal((await history(other.id)).attempts,1);
    await correct();
    assert.equal((await history(other.id)).helped,1);
    assert(!await p.evaluate(()=>OGESkillLab.state.taskStates["n10-q1"].followUpDone));
    await action("open-task").tap();
    const third=await current();
    assert.notEqual(third.answer,other.answer);
    assert.equal(await answer.inputValue(),"");
    await answer.fill("0,32");await p.locator(".return-link").tap();
    await p.reload();
    for(let cycle=0;cycle<7;cycle++){
      assert.equal(await action("open-task").getAttribute("data-task"),third.id);
      await action("open-task").tap();
      assert.equal(await answer.inputValue(),"0,32");
      if(cycle<6)await p.locator(".return-link").tap();
    }
    await p.reload();
    await correct();
    assert.equal((await history(third.id)).independent,1);
    await action("next").tap();
    assert.equal((await current()).id,original.id);
    assert.equal(await answer.inputValue(),"0,6");
    assert.deepEqual(await history(original.id),record);
    assert.match(await p.locator(".after").innerText(),/уже получилось самостоятельно/);
    await p.reload();
    assert.equal(await p.locator(".after [data-follow-up]").count(),0);

    // A second variant of a standalone family has the same public URL.
    // Return must restore the exact seed and draft that preceded it.
    await p.goto(url+"?route=family:eq-brackets");
    const first=await current();
    await answer.fill("−23");await action("solution").tap();await action("variant").tap();
    const fresh=await current();
    assert.notEqual(fresh.id,first.id);
    assert.equal(fresh.verification.kind,first.verification.kind);
    await answer.fill("67,8");
    await p.reload();await p.locator(".return-link").tap();
    assert.equal((await current()).id,first.id);
    assert.equal(await answer.inputValue(),"−23");
    assert.equal(await action("solution").getAttribute("aria-expanded"),"true");
    assert.equal((await history(first.id)).independent,0);
    await p.reload();assert.match(await action("variant").textContent(),/Продолжить/);
    await action("variant").tap();
    assert.equal((await current()).id,fresh.id);
    assert.equal(await answer.inputValue(),"67,8");
    await correct();assert.equal((await history(fresh.id)).independent,1);
    await p.locator(".return-link").tap();
    assert.doesNotMatch(await action("variant").textContent(),/Продолжить/);

    // Generated family links also resume a clean draft after leaving.
    await p.goto(url+"?topic=n9");await action("hint").tap();await correct();
    await action("variant").tap();const generated=await current();
    await answer.fill("2,75");await p.locator(".return-link").tap();
    await action("variant").tap();assert.equal((await current()).id,generated.id);
    assert.equal(await answer.inputValue(),"2,75");
    await correct();
    assert.equal((await history(generated.id)).independent,1);
    assert(await p.evaluate(()=>OGESkillLab.state.taskStates["n9-q-linear"].followUpDone));

    // Repeated calls to the old rational family could yield −2 four times
    // in a row. On a family where zero is required, change the operands.
    await p.evaluate(()=>localStorage.clear());
    await p.goto(url+"?route=family:eq-rational-solve");
    await p.evaluate(()=>{
      const api=OGESkillLab;
      for(let i=0;i<12;i++){
        const before=api.task();
        document.querySelector('.task [data-action="solution"]').click();
        document.querySelector('.task [data-action="variant"]').click();
        if(api.task().answer===before.answer)throw Error("copied answer "+before.id);
      }
      api.state.seedCounter=932;
      api.openVariant("arith-fraction-plain");api.render();
      const initial=api.task();
      if(initial.variant!=="equal-fractions-difference")throw Error("seed mismatch");
      document.querySelector('.task [data-action="solution"]').click();
      document.querySelector('.task [data-action="variant"]').click();
      const other=api.task();
      if(other.id===initial.id||other.variant!==initial.variant||other.answer!==0)throw Error("zero case");
    });
  }finally{await close();}
}
async function exhausted(browser){
  const {p,close}=await pageFor(browser,390,true);
  try{
    await p.goto(url+"?topic=n8");
    const ids=new Set();
    for(let i=0;i<=6;i++){
      await p.locator('.task [data-action="solution"]').tap();
      const id=await p.evaluate(()=>OGESkillLab.task().id);
      assert(!ids.has(id));ids.add(id);
      const another=p.locator('.task [data-follow-up]');
      if(i<6)await another.tap();
      else assert.equal(await another.count(),0);
    }
    await p.locator(".return-link").tap();
    assert.equal(await p.evaluate(()=>OGESkillLab.task().id),"n8-q-powers");
    assert.equal(await p.evaluate(()=>OGESkillLab.progress["n8-q-powers"].successful),0);
    assert.equal(await p.locator('.task [data-action="next"]').count(),0);
    assert.match(await p.locator(".footer").innerText(),/открытой вкладке/);
  }finally{await close();}
}
async function sweep(browser,width){
  const {p,close}=await pageFor(browser,width);
  try{
    await p.goto(url+"?topic=base");
    const result=await p.evaluate(async()=>{
      const api=OGESkillLab,select=s=>document.querySelector(s),button=name=>select('.task [data-action="'+name+'"]');
      function assert(value,reason){if(!value)throw Error((api.task()?.id||api.state.topic)+" "+reason);}
      function fit(){
        assert(document.documentElement.scrollWidth<=innerWidth,"page overflow");
        for(const el of document.querySelectorAll(".step-choices button,.task [data-follow-up]")){
          assert(el.offsetHeight>=44&&el.scrollWidth<=el.clientWidth+1,"choice overflow "+el.textContent);
        }
      }
      function solve(){
        const t=api.task(),state=api.taskState(t);
        if(t.type==="choice")buttonByIndex(t.options.findIndex(o=>o.correct)).click();
        else if(t.type==="order")state.order=t.answer.slice();
        else if(t.type==="match")state.matches=Object.fromEntries(t.pairs.map((p,i)=>[i,p.right]));
        else state.answer=String(t.answer);
        button("check").click();assert(api.state.feedback.ok,"correct answer");
      }
      const buttonByIndex=i=>select('.task [data-action="option"][data-index="'+i+'"]');
      const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      let count=0,steps=0;
      const topics=["base","n6","n7","n8","n9","n10","n11","n12","n13","n14"];
      for(const id of topics){
        const pick=select("#skill-topic");pick.value=id;pick.dispatchEvent(new Event("change",{bubbles:true}));
        for(const source of api.data.topics.find(t=>t.id===id).overviewTaskIds){
          const origin=api.task();
          assert(origin.id===source,"overview position");
          button("hint").click();solve();fit();
          const target=button("sub-independent")||select(".task [data-follow-up]")||button("variant");
          assert(target,"no independent continuation");target.click();
          const q=api.task();
          assert(q.skillId===origin.skillId&&q.id!==source&&q.prompt!==origin.prompt,"same skill and new condition");
          assert(!api.taskState(q).helpUsed&&!button("next")&&!select(".feedback"),"clean attempt");
          if(source==="n6-q-subtract")assert(q.variant==="subtract-different-denominators"&&q.answer>0,"operation");
          if(source==="n6-q-decimal")assert(q.variant==="decimal-divide","operation");
          if(source==="n9-q-linear")assert(q.verification.rightA!==0,"both sides");
          if(source==="n9-q-fraction")assert(!Number.isInteger(q.answer)&&q.verification.kind==="constant-denominator-linear","fraction");
          if(source==="n11-q1")assert(q.visual.k!==origin.visual.k||q.visual.b!==origin.visual.b,"new line");
          if(q.step)assert(q.sourceId===source,"parallel source");
          fit();solve();fit();
          assert(api.progress[q.id].independent===1&&!api.progress[q.id].helped,"independent result");
          assert(api.progress[source].helped===1&&!api.progress[source].independent,"starter remains assisted");
          assert(api.state.taskStates[source].followUpDone,"linked retry");
          select(".return-link").click();
          assert(api.task().id===source&&button("next"),"back to solved starter");
          button("next").click();
          count++;
          await nextFrame();
        }
        assert(select(".ordinary-result").textContent.includes("4 из 4. Без подсказки приложения — 0"),"starter counts");
        assert(!select(".study-next button"),"no redundant follow-up");
      }
      for(const f of api.series.families.filter(f=>topics.includes(f.topicId)&&f.mode==="quick"&&f.id!=="func-substitution")){
        api.state.feedback=null;api.openVariant(f.id);api.render();
        const t=api.task(),row=OGE_SERIES_HELP.step(t);
        if(t.type==="choice"&&f.id!=="eq-quadratic-roots"){
          buttonByIndex(t.options.findIndex(o=>!o.correct)).click();button("check").click();
          assert(select(".feedback.bad")&&api.taskState(t).diagnosedAnswer,"diagnosis");
        }
        const before=api.progress[t.id]?.attempts||0;
        button("hint").click();
        assert(row[0]===select("#step-question").textContent,"step for this seed");fit();
        const choose=i=>Array.from(document.querySelectorAll(".step-choices button")).find(b=>b.textContent===row[i]).click();
        choose(2);fit();assert(select(".step-error").textContent===row[3],"wrong step");
        choose(1);fit();assert(select(".step-ok").textContent.includes(row[4]),"right step");
        button("step-return").click();
        assert(document.activeElement.matches("#skill-answer,.options button,.match-row select"),"answer focus");
        assert(!button("next")&&api.progress[t.id].attempts===before,"step never solves task");
        solve();assert(api.progress[t.id].helped===1&&!api.progress[t.id].independent,"guided series answer");
        steps++;await nextFrame();
      }
      return {count,steps};
    });
    assert.deepEqual(result,{count:40,steps:24});
    console.log("OGE_PARALLEL_BROWSER_OK",width,result);
  }finally{await close();}
}
(async()=>{
  const browser=await chromium.launch();
  try{
    await touchAndReload(browser);
    await exhausted(browser);
    for(const width of [320,390,1280])await sweep(browser,width);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
