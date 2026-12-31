'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createContext,runInContext}=require('node:vm');
const source=name=>readFileSync(require.resolve('../../geometry-course/assets/'+name+'.js'),'utf8');
const base=['tasks','practice','proof-diagrams','task-diagrams','sim-study'].map(source);

function lesson(unit) {
  const env=createContext({
    COURSE_CONFIG:{unit},URLSearchParams,location:{search:'?demo=1',hash:''},
    SimRecords:{session:()=>({open:()=>({})})},SimChapter:()=>({}),SimFoundations:{},SimApplications:{},SimTrig:{}
  });
  env.window=env;
  for(const script of base)runInContext(script,env);
  return env;
}

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,`${x} ≠ ${y}`);
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
// The headless renderer uses conservative font metrics. A single letter
// belongs next to its vertex, clear of all triangle edges and auxiliary lines.
function checkLetters(svg,m) {
  const p=Object.fromEntries([...svg.matchAll(/<circle data-point="(.)"[^>]* cx="([^"]+)" cy="([^"]+)"/g)]
    .map(([,name,x,y])=>[name,[+x,+y]]));
  const edges=m.segments.map(s=>[s.a,s.b]);
  for(const {vertices:v} of m.polygons)v.forEach((a,i)=>edges.push([a,v[(i+1)%v.length]]));
  const labels=[...svg.matchAll(/<text data-label-kind="point"[^>]* x="([^"]+)" y="([^"]+)"[^>]*>([A-Z])<\/text>/g)];
  for(const [,x,y,name] of labels){
    const center=[+x,+y-7];
    for(const [a,b] of edges){
      const [u,v]=p[a],dx=p[b][0]-u,dy=p[b][1]-v;
      const t=Math.max(0,Math.min(1,((center[0]-u)*dx+(center[1]-v)*dy)/(dx*dx+dy*dy)));
      assert.ok(distance(center,[u+t*dx,v+t*dy])>5,`${name} covers ${a}${b}`);
    }
  }
}

function checkModel(kind,task,m,svg) {
  const [a,b,c,f]=task.question.match(/\d+/g).map(Number);
  const p=m.points;
  const length=s=>distance(p[s[0]],p[s[1]]);
  const angle=([u,v,w])=>{
    const x=length(u+v),y=length(v+w),z=length(u+w);
    return Math.acos((x*x+y*y-z*z)/(2*x*y))*180/Math.PI;
  };
  // Check the visible labels, excluding the accessible copy of the question.
  const drawing=svg.replace(/aria-label="[^"]*"/g,'');
  const compact=drawing.replace(/\s+/g,'');
  const visible=s=>assert.ok(compact.includes(s.replace(/\s+/g,'')),`${task.question} — ${s}`);
  const answers=(first,last)=>{
    for(const [given,computed] of [[task.steps[0].answer,first],[task.steps[1].answer,last],[task.answer,last]]){
      if(typeof computed==='number')near(given,computed);else assert.equal(given,computed);
    }
  };
  const right=(...vertices)=>{
    assert.deepEqual(Array.from(m.rightAngles,r=>r.vertex).sort(),vertices.sort());
    for(const {vertex,a,b} of m.rightAngles)near(angle(a+vertex+b),90);
  };
  const arc=(u,v,w)=>{
    const mark=m.arcs.find(r=>r.center===v);
    assert.ok(mark&&mark.radius>0);
    near(mark.end-mark.start,angle(u+v+w));
    for(const [point,t] of [[u,mark.start],[w,mark.end]]){
      const [x,y]=p[point].map((n,i)=>n-p[v][i]);
      near(x/length(point+v),Math.cos(t*Math.PI/180));
      near(y/length(point+v),Math.sin(t*Math.PI/180));
    }
  };
  assert.doesNotMatch(svg,/NaN|Infinity|undefined|data-label-crowded/);
  checkLetters(svg,m);
  for(const name of Object.keys(p))visible(`data-label-for="${name}"`);
  switch(kind){
    case 'similarity':
      for(const [small,large] of [['AB','DE'],['BC','EF'],['AC','DF']])near(length(large)/length(small),a);
      visible(b+' см²');visible(a+' раза');answers(a*a,b*a*a);break;
    case 'similarity-signs':{
      const e=180-c-f;
      const same=[a,b,180-a-b].sort().join() === [c,f,e].sort().join();
      answers(e,same?'да':'нет');
      for(const [name,measure] of [['BAC',a],['ABC',b],['EDF',c],['DFE',f]]){
        near(angle(name),measure);
        visible('>'+name[1]+' '+measure+'°<');
      }
      arc('B','A','C');arc('C','B','A');arc('E','D','F');
      if(f===90)right('C','F');else arc('D','F','E');
      assert.doesNotMatch(drawing,/подобны[.!]|ответ\s*[:=]/iu);
      assert.doesNotMatch(drawing,/>[CE] \d+°</);
      break;
    }
    case 'midline':
      // The live atlas uses its own midline renderer (also exercised on screen).
      answers(2,a/2);
      near(length('AM'),length('MC'));near(length('BN'),length('NC'));
      near(length('AB'),2*length('MN'));visible('AB = '+a+' см');break;
    case 'centroid':
      answers(3,2*a/3);
      near(length('BM'),length('MC'));near(length('AN'),length('NC'));
      near(length('AM'),a);near(length('AG'),2*length('GM'));visible('AM = '+a+' см');break;
    case 'projection':
      answers(a*b,Math.sqrt(a*b));
      near(length('AH'),a);near(length('HB'),b);near(length('CH')**2,a*b);right('C','H');
      visible('AH='+a);visible('HB='+b);
      assert.ok(m.segments.some(s=>s.a==='C'&&s.b==='H'&&s.accent));break;
    case 'shadow':
      answers(c/b,a*c/b);
      for(const [side,size] of [['AC',a],['AB',b],['DE',c]]){
        near(length(side),size);visible(side+' = '+size+' м');
      }
      right('A','D');near(length('DF')/length('AC'),c/b);
      near(angle('ABC'),angle('DEF'));
      assert.ok(m.segments.some(s=>s.a==='D'&&s.b==='F'&&s.accent));break;
    case 'trig':
    case 'trig-right':{
      const archived=kind==='trig',u=archived?'B':'A',v=archived?'A':'B';
      right('C');arc(v,u,'C');
      for(const [side,size] of [['AC',a],['BC',b],['AB',c]]){
        near(length(side),size);visible('>'+size+'<');
      }
      if(archived){visible('>α<');near(length('AC'),f);answers(f,f/c);}
      else {
        const cosine=task.question.includes('косинус');
        answers(cosine?'AC':'BC',cosine?a/c:task.question.includes('тангенс')?b/a:b/c);
      }
    }
  }
}

for(const [id,kind,count,point] of [
  ['similarity','similarity',21,63],['similarity-signs','similarity-signs',90,66],
  ['midline','midline',7,69],['centers','centroid',7,70],['projections','projection',35,71],
  ['similarity-measure','shadow',105,73],['trig-right','trig',3,74],['trig-right','trig-right',15,74]
]){
  test(`VIII · ${kind} · ${count} distinct atlas tasks retain givens and targets`,()=>{
    const unit={id,calc:kind==='trig-right'?'trig':kind,points:[point]};
    const {SimStudy,GeoTasks,GeoPractice,GeoTaskDiagrams:D}=lesson(unit);
    const make=seed=>(kind==='trig-right'?GeoPractice:GeoTasks).task(kind,seed);
    const seen=new Set();
    // 630 covers every independent period in the original generators.
    for(let seed=0;seed<630;seed++){
      const original=make(seed);
      if(seen.has(original.question))continue;
      seen.add(original.question);
      const t=SimStudy.prepareTask(make(seed));
      assert.equal(GeoTasks.fingerprint(t),GeoTasks.fingerprint(original));
      assert.deepEqual(t.steps.map(s=>s.answer),original.steps.map(s=>s.answer));
      const svg=D.figure(unit,t);
      checkModel(kind,t,D.model(unit,t),svg);
      assert.equal(D.figure(unit,t,{step:1}).replace('data-figure-step="1"','data-figure-step="0"'),svg);
      // A solution or a future step must never supply a diagram label.
      const changed=make(seed);
      changed.answer=908172;
      for(const step of changed.steps)step.answer=817263;
      assert.equal(D.figure(unit,SimStudy.prepareTask(changed)),svg);
    }
    assert.equal(seen.size,count);
  });
}
