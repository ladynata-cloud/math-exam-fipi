"use strict";
// No external requests or real pupil records. Exercise both branches of
// every new prompt against the actual generated page and original controls.
const fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const {chromium}=require("playwright");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const {witness}=require("./task-input");
const topics=require("./course-data.json").topics;
const url="https://skills.invalid/oge/skills/";
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const width of [320,390,1280]){
      const context=await browser.newContext({viewport:{width,height:width===320?568:850},hasTouch:true,
        colorScheme:width===390?"dark":"light",reducedMotion:"reduce",offline:true});
      try{
        const errors=[];
        await context.route("**/*",r=>r.request().url().startsWith(url)?
          r.fulfill({contentType:"text/html; charset=utf-8",body:html}):r.abort());
        const p=await context.newPage(); p.setDefaultTimeout(8000);
        p.on("pageerror",e=>errors.push(e.message));
        await p.goto(url+"?topic=n9");
        const action=name=>p.locator('[data-action="'+name+'"]');
        const answer=p.locator("#skill-answer");
        await answer.fill("1");
        await action("step-fraction").tap();
        await p.keyboard.type("2");
        await action("step-sign").tap();
        assert.equal(await answer.inputValue(),"−1/2");
        await answer.fill("3");
        await action("check").tap();
        await action("hint").press("Enter");
        await p.getByRole("button",{name:"7x − 7 = 8",exact:true}).tap();
        assert.match(await p.locator(".step-error").innerText(),/сложении/);
        await p.reload();
        assert.equal(await answer.inputValue(),"3");
        await p.getByRole("button",{name:"3x − 7 = 8",exact:true}).press("Enter");
        await action("step-return").press("Enter");
        assert(await answer.evaluate(node=>document.activeElement===node));
        await answer.fill("5");await answer.press("Enter");
        const saved=await p.evaluate(()=>OGESkillLab.progress["n9-q-linear"]);
        assert.deepEqual([saved.attempts,saved.hints,saved.successful,saved.independent,saved.helped],[2,1,1,0,1]);
        await p.reload();
        assert(await action("next").isVisible());
        let count=0;
        for(const top of topics){
          const tasks=top.quick.filter(t=>top.overviewTaskIds.includes(t.id));
          const rows=tasks.map(t=>({id:t.id,solution:witness(t)}));
          count+=await p.evaluate(async({topic,rows})=>{
            const api=window.OGESkillLab, select=q=>document.querySelector(q);
            const action=name=>select('.task [data-action="'+name+'"]');
            const require=(check,message)=>{if(!check)throw Error((api.task()?.id||topic)+" "+message);};
            const fit=()=>require(document.documentElement.scrollWidth<=innerWidth,"overflow");
            api.state.topic=topic;api.state.mode="quick";api.state.activeRun=null;api.state.feedback=null;
            api.state.indices[topic]=0;api.render();
            let checked=0;
            for(const {id,solution} of rows){
              const task=api.task();
              require(task.id===id,"overview position");
              delete api.state.taskStates[id];api.render();
              if(id==="n6-q-subtract")require(document.querySelectorAll(".task-prompt .math-ratio").length===2,"fraction bars");
              if(id==="n1-q-tire-width")require(!select(".math-ratio"),"tyre code");
              const before=api.progress[id]?.attempts||0;
              require(!select(".first-step"),"automatic help");
              action("hint").click();
              if(id==="n11-q2")require(select(".sub-steps"),"missing substitution guide");
              else{
                const [question,right,wrong,cue,next]=window.OGE_FIRST_STEP[id];
                require(question===select("#step-question").textContent,"wrong question");
                const choose=text=>{
                  const button=Array.from(document.querySelectorAll(".step-choices button")).find(b=>b.textContent===text);
                  require(button&&button.getBoundingClientRect().height>=44,"missing touch button");button.click();
                };
                fit();choose(wrong);fit();
                require(select(".step-error").textContent===cue&&!action("step-return"),"missing correction");
                choose(right);fit();require(select(".step-ok").textContent.includes(next),"missing next step");
                action("step-return").click();
                require(document.activeElement.matches("#skill-answer,.options button,.order-row button,.match-row select"),"lost focus");
                require(!action("next")&&api.progress[id].attempts===before,"premature result");
                checked++;
              }
              Object.assign(api.taskState(task),solution);
              action("check").click();
              require(select(".feedback.good")&&action("next")&&!select(".first-step"),"main check");
              require(api.progress[id].attempts===before+1&&!api.progress[id].independent,"progress");
              action("next").click();
              await new Promise(resolve=>requestAnimationFrame(resolve));
            }
            return checked;
          },{topic:top.id,rows});
        }
        assert.equal(count,103);
        assert.deepEqual(errors,[]);
        console.log("OGE_FIRST_STEP_OK",width,"px",count,"choices + substitution");
      }finally{await context.close();}
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
