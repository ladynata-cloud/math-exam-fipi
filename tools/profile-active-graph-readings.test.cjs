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
  await page.addInitScript(({key,lessons})=>{
    if(window!==window.top)return;
    const params=new URLSearchParams(location.search);
    // On file: reload Chromium may replace sessionStorage. Never seed the
    // fixture over a real saved answer on that same reload.
    if(!params.has('case')||localStorage.graphFixture===params.get('case'))return;
    localStorage.graphFixture=params.get('case');
    const [id,i,old]=params.get('case').split('_'),mode=i<3?'plan':'independent';
    const tasks=lessons.find(l=>l.id===id).tasks;
    const seen=Object.fromEntries(tasks.filter(t=>t!==tasks[i]).map(t=>[t.id,1]));
    const sessions={};
    if(old)sessions[id+':'+mode]={taskId:tasks[i].id,step:0,draft:'8',answers:[],
      wrong:false,assisted:false,familiar:false,done:false,started:'2026-10-12T10:00:00Z',registered:false};
    localStorage[key]=JSON.stringify({version:1,records:{},seen,sessions});
  },{key:storage,lessons:lessons.filter(l=>['calc-graph','calc-special','fn-explog'].includes(l.id))});
  const go=async(id,i,old=false)=>{
    const mode=i<3?'plan':'independent';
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
  for(const [id,i] of [['calc-special',1],['calc-special',2],['calc-special',4],['fn-explog',1],['fn-explog',3],['fn-explog',5]]){
    await go(id,i);
    const m=lessons.find(l=>l.id===id).tasks[i].meta;
    const range=page.locator('#task-model input[type=range]');
    assert.equal(Number(await range.inputValue()),m.x??m.px);
    assert.equal(await page.locator('#task-model [data-revealed-value]').count(),0);
    await page.locator('#task-model .function-explore summary').press('Enter');
    for(const x of [m.x??m.px,m.target].filter(Number.isFinite)){
      await range.evaluate((input,x)=>{input.value=String(x);input.dispatchEvent(new Event('input',{bubbles:true}));},x);
      assert.equal(Number(await range.inputValue()),x);
      assert.ok((await page.locator('#task-model [data-revealed-value]').textContent()).startsWith('x = '+x+'.'));
    }
    await page.locator('#answer').fill(String(lessons.find(l=>l.id===id).tasks[i].answer));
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
