'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {helpers:{sub,dot,dist,foot}}=require('../../geometry-course/assets/proof-diagrams.js');
require('../../geometry-course/assets/task-diagrams.js');
const diagrams=require('../../geometry-course/assets/atlas-practice-diagrams.js');
const near=(x,y,message)=>assert.ok(Math.abs(x-y)<1e-7,message+' ('+x+' vs '+y+')');
const cross=(u,v)=>u[0]*v[1]-u[1]*v[0];

for(const author of ['merzlyak','pogorelov']){
  const path='../../geometry-'+author;
  const {units}=require(path+'/data/course.json');
  global.GeoTasks=require(path+'/assets/tasks.js');
  const tasks=require(path+'/assets/extra-tasks.js');
  test(author+' practice models match the generated tasks and the established right angles',()=>{
    global.GeoTasks=tasks;
    for(const unit of units){
      const k=unit.calc;
      for(let offset=0;offset<120;offset++){
        const seed=tasks.initialSeed(unit.id,0)+offset;
        const t=tasks.task(k,seed),key=unit.id+' seed '+seed;
        if(k==='logic')continue;
        if(offset<6){
          const svg=diagrams.figure(unit,t);
          assert.match(svg,/<svg[^>]*role="img"[^>]*aria-label="[^"]+"/,key);
          assert.doesNotMatch(svg,/NaN|undefined|Infinity/,key);
        }
        if(t.meta?.topicSvg)continue;
        const m=diagrams.model(unit,t);
        assert.ok(m,key);
        const point=x=>typeof x==='string'?m.points[x]:x;
        const check=x=>assert.ok(point(x)?.length===2&&point(x).every(Number.isFinite),key);
        for(const p of Object.values(m.points))check(p);
        for(const {a,b} of m.segments){check(a);check(b);}
        for(const {center,radius} of m.circles){check(center);assert.ok(radius>0&&Number.isFinite(radius),key);}
        for(const {at} of m.labels)check(at);
        for(const {a,b,vertex} of diagrams.model(unit,t,t.steps.length).rightAngles){
          const v=sub(point(a),point(vertex)),w=sub(point(b),point(vertex));
          assert.ok(Math.hypot(...v)*Math.hypot(...w)>1e-7,key);
          near(dot(v,w),0,key);
        }
        const {A,B,C,D,E,F,O}=m.points;
        const [x,y,z,w]=t.question.match(/\d+/g)?.map(Number)||[];
        if(k==='parallel'){
          for(const [i,angle] of [x,y].entries()){
            const edge=m.segments[i],v=sub(edge.a,edge.b);
            near(v[1]/Math.hypot(...v),Math.cos(angle*Math.PI/180),key);
          }
        }
        if(k==='solve-triangle'){
          near(dist(B,C),w,key);
          assert.equal(m.rightAngles.length,0,key);
          assert.equal(diagrams.model(unit,t,1).rightAngles.length,1,key);
        }
        if(k==='dot'||k==='coordinate-product'){
          assert.equal(m.rightAngles.length,0,key);
          near(dot(m.points.U,m.points.V),t.answer,key);
        }
        if(k==='bisector-ratio'){
          near(dist(A,B)/dist(A,C),x/y,key);
          near(dist(B,D)/dist(D,C),x/y,key);
          near(dist(B,C),z,key);
        }
        if(k==='ceva'||k==='trig-ceva'||k==='menelaus'){
          near(cross(sub(D,B),sub(C,B)),0,key);
          near(cross(sub(E,C),sub(A,C)),0,key);
          near(cross(sub(F,A),sub(B,A)),0,key);
          near(dist(A,F)/dist(F,B),t.answer,key);
          if(k==='menelaus')near(cross(sub(D,E),sub(F,E)),0,key);
          else{
            const v=sub(D,A),w=sub(E,B),u=sub(F,C);
            near(cross(sub(A,C),u)*cross(v,w)+cross(sub(B,A),w)*cross(v,u),0,key);
          }
        }
        if(k==='tangent-quad'){
          for(const [p,q,len] of [[A,B,x],[B,C,y],[C,D,z],[D,A,t.answer]]){
            near(dist(p,q),len,key);
            near(dist(O,foot(O,p,q)),m.circles[0].radius,key);
          }
        }
        if(k==='triangle-exists')assert.equal(m.polygons.length,0,key);
      }
    }
  });
}
