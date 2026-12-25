'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const lessons=require('../ege-profil/start/functions-data.js');
const models=require('../ege-profil/start/functions-tasks.js');
const before=lessons.find(l=>l.id==='calc-graph').tasks;
const after=globalThis.ProfileSlopePractice;
const hyperbola=lessons.find(l=>l.id==='fn-hyperbola');
const personal={...hyperbola,tasks:globalThis.ProfileHyperbolaPractice};
const storage='mathexam.profileStart2027.v1';
const points=(task)=>task.meta.marked.filter(x=>task.meta.scale*(x*x-task.meta.a**2)<0);

test('№8 · на всех шести рисунках считаем наклоны, а не высоты точек',()=>{
  assert.equal(after.length,6);
  for(const [i,t] of after.entries()){
    const old=before[i], meta=t.meta;
    assert.equal(t.id,old.id);
    assert.deepEqual(t.steps,old.steps);
    assert.equal(t.answer,old.answer);
    assert.deepEqual(points(t),points(old));
    assert.deepEqual(t.prompt.split('абсциссами ')[1].split('. В скольких')[0].split('; ')
      .map(x=>Number(x.replace('−','-').replace(',','.'))),meta.marked);
    const {scene,svg}=models.svgFor(t,{mode:'independent'},{help:true},'verify');
    assert.deepEqual(scene.cursorDomain,models.sceneFor(old,{mode:'independent'}).cursorDomain);
    assert.deepEqual(scene.markedTangents.filter(p=>p.slope<0).map(p=>p.x),points(t));
    assert.equal(points(t).length,t.answer);
    for(const sign of [-1,1]) {
      assert.notEqual(scene.points.filter(p=>sign*p.y>0).length,t.answer);
      assert.notEqual(scene.points.filter(p=>sign*p.x>0).length,t.answer);
    }
    assert.notEqual(scene.markedTangents.filter(p=>p.slope>0).length,t.answer);
    assert.notEqual(scene.markedTangents.filter(p=>p.slope===0).length,t.answer);
    const circles=[...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)].map(([,x,y])=>[+x,+y]);
    const labels=[...svg.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*font-weight="600">\d+<\/text>/g)]
      .map(([,x,y])=>[+x,+y-6]);
    assert.equal(circles.length,meta.marked.length);
    assert.equal(circles.length,labels.length);
    for(const [j,[x,y]] of circles.entries())for(const [k,[u,v]] of circles.entries())if(j!==k){
      assert.ok(Math.hypot(x-u,y-v)>=20,t.id);
      assert.ok(Math.hypot(labels[j][0]-labels[k][0],labels[j][1]-labels[k][1])>=15,t.id+' nearby labels '+j+' '+k);
      assert.ok(Math.hypot(labels[j][0]-u,labels[j][1]-v)>=13,t.id);
    }
  }
});

test('№11 · на гиперболе деление и линейная подстановка дают разные результаты',()=>{
  const {forAnswer}=require('../ege-profil/start/practice-feedback.js');
  assert.equal(personal.tasks.length,6);
  for(let i=0;i<4;i++)assert.equal(personal.tasks[i],hyperbola.tasks[i]);
  for(const i of [4,5]){
    const t=personal.tasks[i],old=hyperbola.tasks[i];
    assert.equal(t.id,old.id);
    assert.equal(old.conditionVersion,undefined);
    assert.equal(t.conditionVersion,2);
    assert.deepEqual(t.steps.map(s=>s.answer),old.steps.map(s=>s.answer));
    assert.equal(t.answer,old.answer);
    const [dx,b,x,y,z]=t.prompt.replaceAll('−','-').replace(/\s/g,'').match(/[+-]?\d+/g).map(Number);
    const den=z+dx,k=(x+dx)*(y-b);
    assert.ok(Math.abs(den)>1 && Math.abs(den)!==Math.abs(x+dx));
    assert.deepEqual(t.steps.map(s=>s.answer),[y-b,x+dx,k,k/den+b]);
    const s=models.sceneFor(t,{mode:'independent'});
    assert.deepEqual(s.asymptotes,{x:-dx,y:b});
    assert.deepEqual(s.breaks,[-dx]);
    assert.equal(s.target,z);
    assert.equal(s.fn(x),y);
    assert.equal(s.fn(z),t.answer);
    assert.ok(!Number.isFinite(s.fn(-dx)));
    assert.ok(s.minY<t.answer && s.maxY>t.answer);
    const branches=models.curveSegments(s,s.curves[0]);
    assert.equal(branches.length,2);
    assert.ok(branches[0].every(([u])=>u<-dx) && branches[1].every(([u])=>u>-dx));
    for (const [u,v] of branches.flat()) assert.ok(Math.abs((v-b)*(u+dx)-k)<1e-8);
    const cue=input=>forAnswer({lesson:personal,task:t,question:t,mode:'independent',step:0,input});
    assert.notEqual(k*den+b,t.answer);
    assert.notEqual((y-b)*den/(x+dx)+b,t.answer);
    assert.match(cue(k*den+b),/разделите k/);
    assert.match(cue(((y-b)*den+b*(x+dx))+'/'+(x+dx)),/произведение/);
    assert.equal(cue(t.answer),null);
    if(i===5)assert.match(cue(2),/знаменателем.*значением дроби/);
  }
});

const quadratic=lessons.find(l=>l.id==='fn-parabola');
const parabolaLesson={...quadratic,tasks:globalThis.ProfileParabolaPractice};
test('№11 · квадрат разности при поиске коэффициента и ординаты',()=>{
  const {forAnswer}=require('../ege-profil/start/practice-feedback.js');
  assert.equal(parabolaLesson.tasks.length,6);
  for (const [i,t] of parabolaLesson.tasks.entries()) {
    const old=quadratic.tasks[i];
    assert.equal(old.id,t.id);
    assert.equal(old.answer,t.answer);
    if(![0,1,3].includes(i)){assert.equal(t,old);continue;}
    const [dx,k,h,v,x,y,z]=t.prompt.replaceAll('−','-').replace(/\s/g,'').match(/[+-]?\d+/g).map(Number);
    assert.equal(h,-dx);
    assert.equal(v,k);
    const d=x-h,u=z-h,a=(y-k)/d**2;
    assert.equal(t.conditionVersion,2);
    assert.deepEqual(t.steps.map(s=>s.answer),[d**2,y-k,a,a*u**2+k]);
    assert.equal(new Set(t.steps.map(s=>s.answer)).size,4);
    assert.notEqual(t.answer,y);
    const {scene,svg}=models.svgFor(t,{mode:'independent'},{},'verify');
    assert.ok(scene.minY<Math.min(k,y,t.answer)&&scene.maxY>Math.max(k,y,t.answer));
    assert.deepEqual([h,x,z].map(n=>scene.fn(n)),[v,y,t.answer]);
    const dots=[...svg.matchAll(/<circle [^>]+data-given="true" data-x="([^"]+)" data-y="([^"]+)"/g)];
    assert.deepEqual(dots.map(([,a,b])=>[+a,+b]),[[h,v],[x,y]]);
    const response=input=>forAnswer({lesson:parabolaLesson,task:t,question:t,mode:'independent',step:0,input});
    for (const guess of [a*u+k,(y-k)/d*u+k,(y-k)/d*u**2+k]){
      assert.notEqual(t.answer,guess);
      assert.match(response(guess),/обе подстановки/);
    }
    assert.equal(response(t.answer),null);
  }
});

const originalLogs=lessons.find(l=>l.id==='fn-explog');
const logs={...originalLogs,tasks:globalThis.ProfileLogarithmPractice};
test('№11 · показатель в точке A, основание, показатель при новом x и ордината',()=>{
  const {forAnswer}=require('../ege-profil/start/practice-feedback.js');
  const {check}=require('../ege-profil/start/checks.js');
  assert.equal(logs.tasks.length,6);
  for(const [i,t] of logs.tasks.entries()){
    const old=originalLogs.tasks[i];
    if(![1,3].includes(i)){assert.equal(t,old);continue;}
    assert.equal(t.id,old.id);
    assert.equal(t.conditionVersion,2);
    assert.equal(t.answer,old.answer);
    const [shift,x,y,target]=t.prompt
      .match(/^График y = logₐ\(x\) \+ (\d+), где a > 1, проходит через A\(([\d,]+); ([\d,]+)\)\. Найди y при x = ([\d,]+)\.$/u)
      .slice(1).map(s=>Number(s.replace(',','.')));
    const atA=y-shift,base=x**(1/atA);
    assert(x>0 && target>0 && base>1);
    const exponents=[-3,-2,-1,0,1,2,3].filter(k=>base**k===target);
    assert.equal(exponents.length,1);
    const [exponent]=exponents;
    assert.deepEqual(t.steps.map(s=>s.answer),[atA,base,exponent,exponent+shift]);
    assert.equal(t.answer,exponent+shift);
    assert.equal(new Set(t.steps.map(s=>s.answer)).size,4);
    for(const wrong of [x,y,target,atA,base,exponent,shift])assert.equal(check(t.answer,String(wrong)),false,t.id);
    assert.equal(t.steps[1].hint.includes('обратное'),atA<0);
    assert.equal(t.steps[2].hint.includes('обратное'),exponent<0);
    assert.equal(t.steps[2].hint.includes('умножай'),exponent>0);
    const scene=models.sceneFor(t,{mode:'independent'});
    assert.deepEqual(scene.points.map(p=>[p.x,p.y]),[[x,y]]);
    assert.equal(scene.target,target);
    assert.equal(scene.fn(x),y);
    assert.equal(scene.fn(target),t.answer);
    assert(Number.isNaN(scene.fn(0))&&Number.isNaN(scene.fn(-1)));
    assert(scene.cursorDomain[0]>0 && scene.cursorDomain[0]<=Math.min(x,target) && scene.cursorDomain[1]>=Math.max(x,target));
    assert(scene.minY<Math.min(y,t.answer) && scene.maxY>Math.max(y,t.answer));
    for(const [u] of models.curveSegments(scene,scene.curves[0]).flat())assert(u>0);
    const cue=(input,step=-1)=>forAnswer({lesson:logs,task:t,input:String(input),question:step<0?t:t.steps[step],
      mode:step<0?'independent':'guided',step:Math.max(step,0)});
    assert.match(cue(y,0),/ордината точки A/);
    assert.match(cue(atA,1),/показатель степени/);
    assert.match(cue(-exponent,2),/знак/);
    assert.match(cue(base),/основание логарифма/);
    assert.match(cue(atA),/точки A/);
    assert.match(cue(exponent),/прибавить сдвиг/);
    assert.match(cue(target),/аргумент логарифма/);
    assert.equal(cue(t.answer),null);
  }
});

async function visit(browser,width,offline){
  const page=await browser.newPage({viewport:{width,height:width===320?640:760},offline});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  const base=offline?require('node:url').pathToFileURL(path.resolve(process.env.PROFILE_GRAPH_FILE||'downloads/trainers/ege-profil-start/ege-profil-start.html')).href:
    'http://localhost/ege-profil/start/';
  if(offline)page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url());});
  else await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    const file='.'+url.pathname+(url.pathname.endsWith('/')?'index.html':'');
    if(url.origin!=='http://localhost'||file.includes('..')||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  // Set up exactly once per condition, outside the page's init scripts.
  // A reload must rely solely on the saved course data, also on file: URLs.
  await page.goto(base+'#home');
  const go=async(id,i,old=false)=>{
    const mode=i<3?'plan':'independent';
    const tasks=lessons.find(l=>l.id===id).tasks;
    const seen=Object.fromEntries(tasks.filter(t=>t!==tasks[i]).map(t=>[t.id,1]));
    const sessions={};
    if(old)sessions[id+':'+mode]={taskId:tasks[i].id,step:0,draft:'8',answers:[],
      wrong:false,assisted:false,familiar:false,done:false,started:'2026-10-12T10:00:00Z',registered:false};
    await page.evaluate(([key,fixture])=>localStorage.setItem(key,JSON.stringify(fixture)),
      [storage,{version:1,records:{},seen,sessions}]);
    await page.goto(base+'?case='+id+'_'+i+(old?'_prior':'')+'#practice/'+id+'/'+mode);
    await page.locator('#answer').waitFor();
    const session=await page.evaluate(([key,id])=>JSON.parse(localStorage[key]).sessions[id],[storage,id+':'+mode]);
    assert.equal(session.taskId,id+'-'+(i+1));
    return session;
  };
  const drawing=page.locator('#task-model [data-function-kind="graph-negative-count"]');
  for(const [i,t] of after.entries()){
    for(const old of [true,false]){
      const s=await go('calc-graph',i,old);
      assert.equal(s.conditionVersion,old?1:2);
      const target=old?before[i]:t;
      assert.equal(await drawing.locator('circle').count(),target.meta.marked.length);
      assert.equal(await page.locator('#answer').inputValue(),old?'8':'');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(old)continue;
      const n=target.meta.marked.filter(x=>models.functionFor(target.meta)(x)<0).length;
      await page.locator('#answer').fill(String(n));
      await page.locator('#submit-answer').press('Enter');
      assert.match(await page.locator('#feedback').textContent(),/знак функции/);
      if(i===3){
        await page.reload();
        await drawing.waitFor();
        assert.equal(await drawing.locator('circle').count(),target.meta.marked.length);
        const restored=await page.evaluate(key=>JSON.parse(localStorage[key]).sessions['calc-graph:independent'],storage);
        assert.equal(restored.started,s.started);
        assert.equal(restored.wrong,true);
        assert.equal(restored.draft,String(n));
        assert.equal(await page.locator('#answer').inputValue(),String(n));
        await page.locator('#answer').fill(String(t.answer));
        await page.locator('#submit-answer').press('Enter');
        await page.locator('#next').press('Enter');
        await page.locator('.result-panel a[href="#lesson/calc-value"]').waitFor();
      }
    }
  }
  for(const i of [0,1,3]) for(const old of [true,false]){
    const s=await go('fn-parabola',i,old);
    assert.equal(s.conditionVersion,old?1:2);
    const t=(old?quadratic:parabolaLesson).tasks[i], m=t.meta;
    const dots=page.locator('#task-model circle[data-given=true]');
    const check=async()=>{
      await dots.first().waitFor();
      assert.deepEqual(await dots.evaluateAll(nodes=>nodes.map(el=>[+el.dataset.x,+el.dataset.y])),[[m.h,m.k],[m.px,m.py]]);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    await check();
    const wrong=String(t.steps[2].answer*(m.target-m.h)+m.k);
    if(!old){
      await page.locator('#answer').fill(wrong);
      await page.locator('#submit-answer').press('Enter');
      assert.match(await page.locator('#feedback').textContent(),/обе подстановки/);
    }
    await page.reload();
    await check();
    assert.equal(await page.locator('#answer').inputValue(),old?'8':wrong);
    await page.locator('#answer').fill(String(t.answer));
    await page.locator('#submit-answer').press('Enter');
    await page.locator('#next').press('Enter');
    await page.locator('.result-panel [data-rehearse=anParabola]').waitFor();
    assert.equal(await page.locator('#result-model circle[data-given=true]').last().getAttribute('data-y'),String(m.py));
  }
  for(const i of [4,5]) for(const old of [true,false]){
    const s=await go('fn-hyperbola',i,old);
    assert.equal(s.conditionVersion,old?1:2);
    const task=(old?hyperbola:personal).tasks[i], m=task.meta;
    const model=page.locator('#task-model');
    const fmt=n=>String(n).replace('-','−');
    const legend='A('+fmt(m.px)+'; '+fmt(m.py)+')';
    const assertDrawing=async area=>{
      assert.equal(await area.locator('circle[data-given=true]').getAttribute('data-y'),String(m.py));
      assert.ok((await area.innerText()).includes(legend));
      assert.equal(await area.locator('[data-curve=function]').count(),2);
      assert.equal(await area.locator('[data-asymptote]').count(),2);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    await assertDrawing(model);
    assert.equal(await page.locator('#answer').inputValue(),old?'8':'');
    const wrong=i===4?'-17':'11';
    if(!old){
      await page.locator('#answer').fill(wrong);
      await page.locator('#submit-answer').press('Enter');
      assert.match(await page.locator('#feedback').textContent(),i===4?/разделите k/:/произведение/);
    }
    await page.reload();
    await model.locator('svg').waitFor();
    const restored=await page.evaluate(key=>JSON.parse(localStorage[key]).sessions['fn-hyperbola:independent'],storage);
    assert.equal(restored.started,s.started);
    assert.equal(restored.conditionVersion,s.conditionVersion);
    assert.equal(await page.locator('#answer').inputValue(),old?'8':wrong);
    await assertDrawing(model);
    const range=model.locator('input[type=range]');
    assert.equal(+await range.inputValue(),m.px);
    await model.locator('.function-explore summary').press('Enter');
    for(const x of [m.h,m.target]){
      await range.evaluate((el,x)=>{el.value=String(x);el.dispatchEvent(new Event('input',{bubbles:true}));},x);
      assert.equal(+await range.inputValue(),x);
      const readout=await model.locator('[data-revealed-value]').textContent();
      assert.ok(readout.includes(x===m.h?'не определена':'f(x) = '+fmt(task.answer)+'.'));
      assert.equal(await model.locator('[data-cursor]').count(),x===m.h?0:1);
    }
    await page.locator('#answer').fill(String(task.answer));
    await page.locator('#submit-answer').press('Enter');
    await page.locator('#next').press('Enter');
    await assertDrawing(page.locator('#result-model'));
    await page.locator('.result-panel [data-rehearse=fShift]').waitFor();
    await page.locator('.result-panel a[href="#lesson/fn-explog"]').waitFor();
  }
  for(const [id,i,old] of [['calc-special',1],['calc-special',2],['calc-special',4],['fn-explog',1,true],['fn-explog',3,true],['fn-explog',1],['fn-explog',3],['fn-explog',5]]){
    const session=await go(id,i,old);
    const task=(id==='fn-explog'&&!old?logs:lessons.find(l=>l.id===id)).tasks[i], m=task.meta;
    if(id==='fn-explog'&&i!==5){
      assert.equal(session.conditionVersion,old?1:2);
      if(!old){
        await page.locator('#answer').fill(String(m.base));
        await page.locator('#submit-answer').press('Enter');
        assert.match(await page.locator('#feedback').textContent(),/основание логарифма/);
      }
      await page.reload();
      assert.equal(await page.locator('#answer').inputValue(),old?'8':String(m.base));
      assert.equal(await page.locator('#task-model circle[data-given=true]').getAttribute('data-x'),String(m.px));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    const range=page.locator('#task-model input[type=range]');
    assert.equal(Number(await range.inputValue()),m.x??m.px);
    assert.equal(await page.locator('#task-model [data-revealed-value]').count(),0);
    await page.locator('#task-model .function-explore summary').press('Enter');
    for(const x of [m.x??m.px,m.target].filter(Number.isFinite)){
      await range.evaluate((input,x)=>{input.value=String(x);input.dispatchEvent(new Event('input',{bubbles:true}));},x);
      assert.equal(Number(await range.inputValue()),x);
      const note=await page.locator('#task-model [data-revealed-value]').textContent();
      assert.ok(note.startsWith('x = '+String(x).replace('.',',')+'.'));
      if(x===m.target)assert.ok(note.includes('f(x) = '+task.answer+'.'));
    }
    await page.locator('#answer').fill(String(task.answer));
    await page.locator('#submit-answer').press('Enter');
    await page.locator('#next').press('Enter');
    assert.equal(Number(await page.locator('#result-model input[type=range]').inputValue()),m.x??m.px);
  }
  assert.deepEqual(errors,[]);
  await page.close();
}
test('№8 и №11 · старый черновик, новый рисунок, доступные абсциссы в браузере',async()=>{
  const browser=await chromium.launch();
  try{for(const width of [320,1280])await visit(browser,width,process.env.PROFILE_GRAPH_OFFLINE==='1');}
  finally{await browser.close();}
});
