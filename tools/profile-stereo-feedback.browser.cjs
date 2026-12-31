'use strict';
// Run with node tools/profile-stereo-feedback.browser.cjs. Use a private
// browser context and local files only. No real accounts or saved attempts.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='http://local.test';
const file=process.env.PROFILE_STEREO_FILE;
const base=file?require('node:url').pathToFileURL(path.resolve(file)).href:origin+'/ege-profil/start/index.html';
const key='mathexam.profileStart2027.v1';

// The original guided conditions come first, followed by the three tasks
// intended for independent practice. Numeric oracles live in profile-stereo.test.cjs.
const samples={
 box:[[24],[47,60],[169,5,12,-13],[28],[81,15],[52,60]],
 cube:[[16,96],[25,125],[9,3],[49,343],[64,4],[8,60,30]],
 prism:[[240,24],[18,21],[90],[360,30],[24],[30,150]],
 pyramid:[[180,36],[1,192],[72,216],[324,81],[3,243],[210,'70/6']],
 cylinder:[[9,45*Math.PI],[24,80],[28,32],[400,25],[28,16],[36,12]],
 cone:[[72],[144,8],[48,96],[144],[225,21],[36,68]],
 sphere:[[9,108],[108,27],[49,14],[400,25],[864,144],[4,2]],
 compound:[[192,200],[16,100],[90,36],[216,243],[20,80],[36,24]]
};
const intermediate={
 'box-volume':{0:10},'box-surface':{3:94},'box-diagonal':{0:5,1:37},
 'cube-volume':{0:64},'prism-volume':{0:24,1:48},
 'pyramid-volume':{1:60},'pyramid-height':{1:64},'cylinder-surface':{0:4},
 'cone-volume':{1:24},'cone-height':{0:194},'sphere-volume':{1:36}
};
// Run the actual renderer for every step, including the guided view of the
// independent tasks. SVG text metrics need a browser and an attached model.
function checkDrawings(){
 const host=document.createElement('div');
 document.body.append(host);
 let steps=0,rotations=0;
 for(const lesson of ProfileLessons.filter(l=>l.group==='stereometry'))for(const task of lesson.tasks){
  for(const [step,q] of task.steps.entries()){
   const dispose=ProfileTaskModels[task.id](host,task,{step,mode:'guided'});
   const svg=host.querySelector('svg'),focus=host.querySelector('.stereo-focus-note').textContent;
   const note=host.querySelector('.stereo-problem-note').textContent;
   const need=(ok,why)=>{if(!ok)throw Error(task.id+' step '+step+': '+why);};
   const feature=name=>svg.querySelector('[data-feature="'+name+'"]');
   if(task.id==='stereo-box-diagonal'){
    need(/Фиолетовая диагональ/.test(note)&&feature('diagonal').getAttribute('stroke')==='#855b98','diagonal colour');
   }
   if(task.id==='stereo-pyramid-volume')need(/к центру квадрата/.test(note)&&!/оранжев/i.test(note),'height changes colour by step');
   if(task.id==='stereo-pyramid-prism')need(/Площадь основания/.test(host.querySelector('[data-known-label="area"]').textContent),'only the areas are equal');
   if(task.diagram.labels.area?.includes('?'))need(!/дана его площадь/.test(note),'unknown base area described as given');
   if(q.focus==='section'&&['box','cone'].includes(task.diagram.shape)){
    need(feature('section')&&feature('right-angle')&&/прямоугольный треугольник/.test(focus),'the triangle is half a section');
   }
   if(task.diagram.target==='diagonal'){
    const [diagonal,base,height]=['diagonal','base-diagonal','height'].map(feature);
    const edge=(line,end)=>line.getPointAtLength(end?line.getTotalLength():0);
    const same=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.05;
    need(same(edge(diagonal),edge(base))&&same(edge(base,true),edge(height))&&same(edge(height,true),edge(diagonal,true)),'open triangle');
    need(Math.abs(edge(diagonal,true).x-edge(diagonal).x)>40,'diagonal under height');
   }
   if(task.id==='stereo-cone-height'){
    const corner=svg.querySelectorAll('[data-feature="right-angle"]');
    need(corner.length===2,'missing marker sides');
    for(const [i,line] of [...corner].entries()){
     const phase=(Number(line.getAttribute('stroke-dashoffset'))+(i?0:line.getTotalLength())+10)%10;
     need(line.dataset.hidden==='true'&&phase>2&&phase<3,'gap at the right-angle corner');
    }
   }
   if(task.diagram.target==='lateral'){
    const prism=task.diagram.shape==='prism',colour=prism?'#dbe6f4':'#dde6f3';
    need(/Голубым выделена боковая/.test(focus),'lateral explanation');
    need(svg.querySelectorAll('path[fill="'+colour+'"]').length===(prism?3:48),'entire side highlighted');
    need(feature('base').getAttribute('fill')!==colour,'base highlighted as side');
    if(task.diagram.shape==='cone')need(/Основание в неё не входит/.test(focus),'one base');
   }
   function checkLabels(){
    const boxes=[...svg.querySelectorAll('text')].map(t=>t.getBBox()),view=svg.viewBox.baseVal;
    for(const [i,a] of boxes.entries()){
     need(a.x>=0&&a.y>=0&&a.x+a.width<=view.width&&a.y+a.height<=view.height,'clipped text');
     for(const b of boxes.slice(i+1)){
      need(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'overlapping text');
     }
    }
    if(task.diagram.shape==='sphere'){
     const center=[...svg.querySelectorAll('text')].find(t=>t.textContent==='O').getBBox();
     const label=svg.querySelector('[data-model-label] rect').getBBox();
     need(center.x+center.width<=label.x||label.x+label.width<=center.x||center.y+center.height<=label.y||label.y+label.height<=center.y,'O hidden by label background');
    }
   }
   checkLabels();steps++;
   if(task.diagram.shape==='sphere'&&step===0){
    const home=dispose.getBoardState();
    for(const pitch of [.14,1.25])for(const yaw of [0,.8,-.8,Math.PI/2,Math.PI,3*Math.PI/2]){
     dispose.applyBoardState({...home,yaw,pitch});checkLabels();rotations++;
    }
    dispose.applyBoardState(home);
   }
   dispose();
  }
 }
 host.remove();
 return {steps,rotations};
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||process.env.LOCAL_CHROMIUM});
 try{
  for(const width of [320,1220,1280]){
   const page=await browser.newPage({offline:!!file,viewport:{width,height:900}});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   if(file)page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url());});
   else await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
    if(url.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
   });
   await page.goto(base+'#fipi/2027/3');
   assert.deepEqual(await page.evaluate(checkDrawings),{steps:108,rotations:72});
   const study=page.locator('.box-study');
   await study.waitFor();
   const size=()=>study.locator('svg polygon').count();
   assert.equal(await size(),26);
   await study.locator('[data-factor="4"]').click();
   assert.match(await study.locator('[role=status]').textContent(),/двух измерений/);
   await study.locator('[data-factor="8"]').click();
   assert.match(await study.locator('[role=status]').textContent(),/трёх измерений/);
   await study.locator('[data-factor="2"]').click();
   assert.equal(await size(),40);
   await study.locator('[role=status] button').click();
   assert.equal(await size(),26);
   await study.locator('[role=status] button').click();
   assert.equal(await size(),40);
   const counts={tasks:0,errors:0,hints:0};
   for(let i=0;i<6;i++){
    const mode=i<3?'guided':'independent';
    await page.evaluate(({key,i,mode})=>{
     const seen={},sessions={};
     for(const lesson of ProfileLessons.filter(x=>x.group==='stereometry')){
      const taskId=lesson.tasks[i].id;
      seen[taskId]=1;
      sessions[lesson.id+':'+mode]={taskId,step:0,wrong:false,assisted:mode==='guided',familiar:false,
       done:false,draft:'',answers:[],started:'2026-12-01T00:00:00.000Z',registered:false};
     }
     localStorage.setItem(key,JSON.stringify({version:1,records:{},seen,sessions}));
    },{key,i,mode});
    await page.goto(base+'?batch='+i+'#fipi/2027/3');
    const batch=await page.evaluate(async({key,i,mode,samples,intermediate})=>{
     const $=s=>document.querySelector(s);
     const counts={tasks:0,errors:0,hints:0};
     for(const lesson of ProfileLessons.filter(x=>x.group==='stereometry')){
      const task=lesson.tasks[i],id=task.id.slice(7);
      const stored=()=>JSON.parse(localStorage.getItem(key)).sessions[lesson.id+':'+mode];
      const need=(ok,what)=>{if(!ok)throw Error(task.id+' '+what+' '+($('#feedback')?.textContent||''));};
      await new Promise(resolve=>{
       window.addEventListener('hashchange',resolve,{once:true});
       location.hash='practice/'+lesson.id+'/'+mode;
      });
      const submit=v=>{
       const input=$('#answer');
       input.value=String(v);
       input.dispatchEvent(new Event('input',{bubbles:true}));
       $('#submit-answer').click();
      };
      need(stored().taskId===task.id&&$('#answer-form'),'wrong session');
      const questions=mode==='guided'?task.steps:[task];
      for(const [step,question] of questions.entries()){
       const last=step===questions.length-1;
       const wrong=last?samples[lesson.id.slice(7)][i]:[intermediate[id]?.[step]].filter(v=>v!=null);
       need($('#hint-box').hidden&&!$('#feedback').textContent,'initial disclosure');
       const diagonal=id==='box-diagonal';
       const foundation=$('#hint-box .task-foundation').textContent;
       if(diagonal)need(!/\b(?:13|169)\b/.test(foundation),'reference discloses the diagonal');
       if(id==='cube-volume-scale')need(!/\b27\b/.test(foundation),'reference discloses the volume factor');
       if(id==='cylinder-diameter')need(!/10\s*:\s*2\s*=\s*5/.test(foundation),'reference solves the radius');
       if(diagonal&&last){
        submit('14'); // unrecognised error takes the authored retry path
        const retry=$('#feedback.bad')?.textContent;
        need(retry&&/умножь/i.test(retry)&&!/\b(?:13|169)\b/.test(retry),'retry discloses answer');
        need(!stored().done&&$('#next').disabled,'retry marked as solved');
       }
       for(const value of wrong){
        const input=String(value);
        const reason=ProfilePracticeFeedback.forAnswer({lesson,task,question,step,mode,input});
        need(reason,'no diagnostic for '+input);
        submit(input);
        need($('#feedback.bad')&&$('#feedback').textContent.includes(reason.slice(0,18)),'diagnostic not displayed for '+input);
        if(diagonal)need(!/\b(?:13|169)\b/.test($('#feedback').textContent),'diagnostic discloses answer');
        need(stored().wrong&&!stored().done&&$('#next').disabled,'invalid credit');
        if(mode==='independent')need(!stored().assisted,'mistake counted as a hint');
        counts.errors++;
       }
       if(wrong.length){
        $('#hint').click();
        need(!$('#hint-box').hidden&&$('#hint-box').textContent.trim()&&stored().assisted,'hint unavailable');
        if(diagonal)need(!/\b13\b/.test($('#hint-box .short-hint').textContent),'short hint discloses length');
        need($('#answer').value===String(wrong.at(-1)),'draft overwritten');
        need(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
        counts.hints++;
       }
       submit(question.answer);
       need($('#feedback.good')&&!$('#next').disabled,'correction rejected');
       $('#next').click();
      }
      need($('.result-panel')&&stored().done,'result missing');
      need(!JSON.parse(localStorage.getItem(key)).records[lesson.id].independent.includes(task.id),'earned independent credit after help');
      counts.tasks++;
     }
     return counts;
    },{key,i,mode,samples,intermediate});
    for(const name of Object.keys(counts))counts[name]+=batch[name];
   }
   assert.equal(counts.tasks,48);
   assert.equal(counts.errors,Object.values(samples).flat(2).length+Object.values(intermediate).flatMap(v=>Object.values(v)).length);
   assert.equal(counts.hints,61);
   assert.deepEqual(errors,[]);
   console.log(width,counts);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
