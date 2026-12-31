'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { lessons } = require('./data.js');
const Plot = require('./plot.js');
const tasks = new Map(lessons.flatMap(l=>l.tasks.map(t=>[t.id,t])));

test('The two points stated or implied by the question fit the lab, which conceals k',()=>{
  for(const [n,x,y,b,k] of [[5,4,11,3,2],[6,2,-1,5,-3]]){
    const task=tasks.get('g7-linear-function-'+n);
    const plotPoints=[[0,b],[x,y]];
    assert.equal(Plot.correct(plotPoints,task.plot),true);
    assert.equal((y-b)/x,k);
    assert.deepEqual(task.steps.map(s=>s.answer.value),[y-b,k]);
    for(const solved of [[false,false],[true,false]]){
      const html=Plot.render(task,{plotPoints,solved});
      assert.ok(html.includes('y = kx + '+b));
      assert.ok(!html.includes('y = '+k+'x'));
      assert.match(html,/data-user-curve/);
    }
    const wrong=Plot.render(task,{plotPoints:[[0,b],[x,y-1]]});
    assert.ok(wrong.includes('Проверь точку ('+x+'; '+(y-1)+')'));
    assert.ok(Plot.render(task,{plotPoints,solved:[true,true]}).includes('y = '+k+'x + '+b));
  }
});

// Read the actual drawing back in mathematical coordinates, independently of the keys.
function graph(task){
  const svg=task.svg;
  const ticks=[...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([−\d]+)<\/text>/g)]
    .map(([,x,y,v])=>[+x,+y,Number(v.replace('−','-'))]);
  const xs=ticks.filter(t=>t[1]===229),ys=ticks.filter(t=>t[0]===32);
  const scale=([a,b],index,pixel)=>a[2]+(b[2]-a[2])*(pixel-a[index])/(b[index]-a[index]);
  const path=svg.match(/<path d="(M[^"]+)" fill="none" stroke="#126849"/)[1];
  const numbers=path.match(/-?\d+(?:\.\d+)?/g).map(Number);
  const points=[];
  for(let i=0;i<numbers.length;i+=2)points.push([scale(xs,0,numbers[i]),scale(ys,1,numbers[i+1]+5)]);
  return points;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<0.015,a+' differs from '+b);

test('The requested abscissa and its ordinate lie on the drawn segment',()=>{
  for(const [id,x,y] of [
    ['g7-linear-function-1',3,7],['g7-linear-function-2',-1,5],
    ['g8-functions-1',2,3],['g8-functions-2',-2,4],
    ['g10-graphs-read-1',3,5],['g10-graphs-read-2',2,2],
    ['g10-graphs-read-3',4,9],['g10-graphs-read-4',4,-1]
  ]){
    const t=tasks.get(id);
    const [[left,start],[right,end]]=graph(t);
    assert.ok(left<x&&x<right,id);
    near(start+(end-start)*(x-left)/(right-left),y);
    assert.equal(t.steps.at(-1).answer.value,y);
    assert.doesNotMatch(t.svg,/aria-label="[^"]*k\s*=/);
  }
});

test('The quadratic curves have the given vertices, scale and direction',()=>{
  for(const [id,h,k] of [
    ['g8-functions-5',0,0],['g8-functions-6',0,0],
    ['g10-graphs-read-5',1,-2],['g10-graphs-read-6',-1,1],
    ['g10-graphs-build-3',2,-1],['g10-graphs-build-4',-1,2]
  ]){
    const t=tasks.get(id);
    const [a,b,c]=graph(t);
    const at=(u,i)=>(1-u)**2*a[i]+2*u*(1-u)*b[i]+u*u*c[i];
    near(at(0.5,0),h);
    near(at(0.5,1),k);
    for(let i=0;i<=20;i++)near(at(i/20,1),(at(i/20,0)-h)**2+k);
    if(id.includes('read')){
      assert.equal(t.steps[0].answer.value,h);
      assert.equal(t.steps[1].answer.value,k);
      assert.equal(t.steps.at(-1).answer.value,k);
      assert.match(t.steps[0].hint,/ x\b/);
      assert.doesNotMatch(t.steps[0].hint,/ординат| y\b/);
      assert.match(t.steps[1].hint,/ y\b/);
    }
  }
});
