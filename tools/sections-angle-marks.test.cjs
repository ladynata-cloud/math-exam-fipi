'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const course=require('../stereo-course/sections/data/course.json');
const source=fs.readFileSync(require.resolve('../stereo-course/sections/assets/app.js'),'utf8');
const end=source.indexOf('/* Pure data and exact-coordinate activities.');
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const distance=(a,b)=>Math.hypot(...sub(a,b));
const fmt=name=>name.replace('1','₁');

test('right-angle marks use drawn rays, appear at the justified step and rotate in space',t=>{
  const dom=new JSDOM('<div id="sections-app"></div><div id="model"></div>',{
    pretendToBeVisual:true,runScripts:'outside-only',url:'https://example.org/stereo-course/sections/'});
  const w=dom.window;
  t.after(()=>w.close());
  w.TextEncoder=TextEncoder;
  w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.SVGElement.prototype.getBBox=function(){return {x:0,y:-16,width:this.textContent.length*11,height:20};};
  w.COURSE=w.JSON.parse(JSON.stringify({...course,lessons:[course.lessons[0]],modules:[],learningPath:[]}));
  const boundary=source.lastIndexOf('})();',end);
  assert(boundary>0);
  w.eval(source.slice(0,boundary)+'window.angleFacts=lessonAngles;})();');
  const frame=w.document.querySelector('#model');
  let total=0;
  for(const [id,facts] of Object.entries(w.angleFacts)) {
    const lesson=course.lessons.find(l=>l.id===id);
    const scene=w.SECTIONS_APP.createScene(frame,lesson);
    const {points,edges}=lesson.model;
    const drawn=(count,yaw)=>{
      scene.update({viewCount:count,camera:{yaw,pitch:.55},showHelpers:true});
      return [...scene.svg.querySelectorAll('[data-right-angle]')];
    };
    for(const count of new Set(facts.map(f=>f[0]))) {
      const expected=facts.filter(f=>f[0]<=count);
      const marks=drawn(count,-.83);
      assert.equal(marks.length,expected.length,id+' at '+count);
      if (count>0)assert.equal(drawn(count-1,-.83).length,facts.filter(f=>f[0]<count).length,id+' before '+count);
      const rotated=drawn(count,.82);
      for(const [step,a,o,b] of expected.filter(f=>f[0]===count)) {
        const label=[a,o,b].map(fmt).join('');
        const context=id+' '+label;
        const line=[...edges,...lesson.steps.slice(0,step).flatMap(s=>s.segments.map(l=>[l.a,l.b]))];
        const on=(k,u,v)=>Math.abs(distance(points[u],points[k])+distance(points[k],points[v])-distance(points[u],points[v]))<1e-6;
        for(const k of [a,b])assert(line.some(([u,v])=>on(k,u,v)&&on(o,u,v)),context+' ray '+k);
        assert(Math.abs(dot(sub(points[a],points[o]),sub(points[b],points[o])))<1e-6,context);
        const path=list=>list.find(m=>m.dataset.rightAngle===label).getAttribute('d');
        assert.notEqual(path(marks),path(rotated),context+' turns');
        assert.doesNotMatch(path(rotated),/NaN|Infinity/);
        total++;
      }
    }
    scene.destroy();frame.replaceChildren();
  }
  assert.equal(total,67);
});
