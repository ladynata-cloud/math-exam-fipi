"use strict";
// Offline acceptance of error → hint → clean repeat → return at phone and desktop widths.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const {topics}=require("./course-data.json");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const targetTopics=new Set(["n15","n16","n17","n18","n19","n23","n24","n25"]);
const sources=topics.flatMap(top=>targetTopics.has(top.id)?top.quick.filter(t=>top.overviewTaskIds.includes(t.id)):[]);
const url="https://geometry-retry.invalid/oge/skills/";

async function activate(locator,keyboard){
  if(keyboard){await locator.focus();await locator.press("Enter");}
  else await locator.click();
}
async function answer(page,task,correct,keyboard){
  const check=page.locator('.task [data-action="check"]');
  if(task.type==="number"){
    const input=page.locator("#skill-answer");
    await input.fill(String(correct?task.answer:task.answer+1).replace(".",","));
    if(keyboard)await input.press("Enter");else await check.click();
    return;
  }
  if(task.type==="choice"){
    const index=task.options.findIndex(o=>o.correct===correct);
    await activate(page.locator('.task [data-action="option"][data-index="'+index+'"]'),keyboard);
  }else if(task.type==="multi"){
    const bad=task.options.findIndex(o=>!o.correct);
    for(let index=0;index<task.options.length;index++){
      const option=page.locator('.task [data-action="option"][data-index="'+index+'"]');
      const desired=correct?task.options[index].correct:index===bad;
      if((await option.getAttribute("aria-pressed")==="true")!==desired)await activate(option,keyboard);
    }
  }else if(task.type==="match"){
    for(let i=0;i<task.pairs.length;i++){
      const right=correct?task.pairs[i].right:task.pairs[(i+1)%task.pairs.length].right;
      await page.locator("#match-"+i).selectOption({label:right});
    }
  }else throw new Error("missing fixture "+task.id);
  await activate(check,keyboard);
}
async function fit(page,id){
  const result=await page.evaluate(()=>({
    overflow:document.documentElement.scrollWidth-innerWidth,
    small:[...document.querySelectorAll(".task button")].filter(x=>x.offsetParent&&x.getBoundingClientRect().height<40).map(x=>x.textContent.trim()),
    current:OGESkillLab.task()?.id||null
  }));
  assert(result.overflow<=0,id+" horizontal overflow");
  assert.deepEqual(result.small,[],id+" small controls");
  return result.current;
}
(async()=>{
  assert.equal(sources.length,32);
  const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
  const errors=[];
  try{
    for(const width of [320,390,1280]){
      const context=await browser.newContext({viewport:{width,height:width===320?568:850},hasTouch:width<600,reducedMotion:"reduce"});
      await context.route("**/*",r=>r.request().url().startsWith(url)?r.fulfill({contentType:"text/html; charset=utf-8",body:html}):r.abort());
      const page=await context.newPage();page.setDefaultTimeout(8000);page.on("pageerror",e=>errors.push(e.message));
      const keyboard=width===390;
      for(const source of sources){
        const top=topics.find(t=>t.id===source.id.split("-")[0]);
        await page.goto(url);await page.evaluate(()=>localStorage.clear());await page.goto(url+"?topic="+top.id);
        for(const id of top.overviewTaskIds){
          assert.equal(await fit(page,id),id);
          const original=await page.evaluate(()=>OGESkillLab.task());
          if(id===source.id){
            await answer(page,original,false,keyboard);
            assert(await page.locator(".feedback.bad").isVisible(),source.id+" missing correction");
            await activate(page.locator('.task [data-action="hint"]'),keyboard);
            assert((await page.locator("[data-current-hint]").textContent()).length>10,source.id+" empty hint");
          }
          await answer(page,original,true,keyboard);
          await activate(page.locator('.task [data-action="next"]'),keyboard);
        }
        assert.equal(await fit(page,source.id),null);
        const next=page.locator(".completed [data-follow-up]");
        assert.equal(await next.getAttribute("data-task"),"retry-"+source.id,source.id+" wrong follow-up");
        await activate(next,keyboard);
        const retry=await page.evaluate(()=>OGESkillLab.task());
        assert.equal(retry.id,"retry-"+source.id);
        assert.equal(retry.skillId,source.skillId);
        assert.notEqual(retry.prompt,source.prompt);
        assert.equal(await page.locator(".feedback").count(),0,retry.id+" inherited feedback");
        assert.equal(await page.evaluate(id=>OGESkillLab.progress[id],retry.id),undefined,retry.id+" inherited progress");
        assert.equal(await fit(page,retry.id),retry.id);
        await answer(page,retry,true,keyboard);
        const record=await page.evaluate(({source,retry})=>({source:OGESkillLab.progress[source],retry:OGESkillLab.progress[retry]}),{source:source.id,retry:retry.id});
        assert.equal(record.source.helped,1,source.id+" source credit");
        assert.equal(record.source.independent,0,source.id+" false source credit");
        assert.equal(record.retry.independent,1,retry.id+" independent credit");
        assert.equal(record.retry.helped,0,retry.id+" false helped credit");
        await activate(page.locator(".return-link"),keyboard);
        assert.equal(await fit(page,source.id),null);
        assert.match(await page.locator(".ordinary-result").innerText(),/4 из 4/);
        assert.equal(await page.evaluate(id=>OGESkillLab.progress[id].independent,source.id),0,source.id+" return changed credit");
      }
      await context.close();
      console.log("OGE_GEOMETRY_RETRY_BROWSER_OK",width,{routes:sources.length,keyboard});
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
