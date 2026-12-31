'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({window:{}});
for(const id of ['foundations','lighthouse','records','order']){
 const src=fs.readFileSync(path.resolve(__dirname,'../../geometry-course/assets/sim-'+id+'.js'),'utf8');
 vm.runInContext(src,ctx);
}
const {SimFoundations:points,SimLighthouse:lighthouse,SimRecords:records}=ctx.window;
const close=(actual,wanted)=>assert.ok(Math.abs(actual-wanted)<1e-7,actual+' instead of '+wanted);
const dist=([x,y],[a,b])=>Math.hypot(a-x,b-y);
const pair=xy=>xy.split(',').map(Number);
const triangles=svg=>Array.from(svg.matchAll(/<polygon points="([^"]+)"/g),m=>m[1].split(' ').map(pair));
const lengths=([a,b,c])=>[dist(a,b),dist(a,c),dist(b,c)];
const area=([[x,y],[a,b],[u,v]])=>Math.abs((a-x)*(v-y)-(b-y)*(u-x))/2;
const angle=(a,o,b)=>180/Math.PI*Math.acos(((a[0]-o[0])*(b[0]-o[0])+(a[1]-o[1])*(b[1]-o[1]))/dist(a,o)/dist(b,o));
function *cases(point){
 let cases=[{}];
 for(const c of point.controls)cases=cases.flatMap(s=>c.values.map((_,i)=>({...s,[c.key]:i})));
 for(const s of cases){
   const {svg,readout,note}=point.render(s);
   assert.match(svg,/^<svg [^>]*role="img"[^>]*aria-label="[^"]+"/);
   assert.doesNotMatch(svg+readout+note,/NaN|Infinity|undefined|[<]script/i);
   assert.ok(readout&&note);
   yield [s,triangles(svg),svg];
 }
}
test('Each of 6 experiences has an actionable contrast and a valid forecast',()=>{
 assert.equal(Object.keys(points).length,6);
 for(const p of Object.values(points)){
  assert(p.choices[p.correct]);
  assert(p.compare&&p.discovery&&p.reason&&p.write&&p.retry);
  for(const key of ['start','after'])for(const c of p.controls)assert(c.values[p[key][c.key]]);
  assert.notEqual(p.render(p.start).svg,p.render(p.after).svg);
 }
});
test('63 · four lengths from ruler geometry, equality fails only for addition',()=>{
 for(const [{change},,svg] of cases(points[63])){
  const lines=[...svg.matchAll(/d="M73 (?:56|101|195|240)H(\d+)"/g)].map(m=>(Number(m[1])-73)/21);
  assert.deepEqual(lines,[3,5,...[[3,5],[5,7],[6,10],[9,15]][change]]);
  assert.equal(lines[0]*lines[3]===lines[1]*lines[2],change!==1);
 }
});
test('64 · compare three corresponding sides, including a reflected copy',()=>{
 for(const [{scale},[a,b]] of cases(points[64])){
  const ratio=1+.25*scale;
  lengths(b).forEach((s,i)=>close(s/lengths(a)[i],ratio));
  close(area(b)/area(a),ratio*ratio);
 }
});
test('65 · congruent tiles, including inverted pieces, fill the larger sail',()=>{
 for(const [{factor,cut},list] of cases(points[65])){
  const k=factor+1,whole=list.pop(),unit=k===1?whole:list.shift();
  close(area(whole)/area(unit),k*k);
  assert.equal(list.length,cut?k*k:0);
  if(!cut)continue;
  const sizes=lengths(unit).sort((a,b)=>a-b);
  const seen=new Set();
  for(const t of list){
   lengths(t).sort((a,b)=>a-b).forEach((s,i)=>close(s,sizes[i]));
   seen.add(t.map(x=>x.join(',')).sort().join('|'));
  }
  assert.equal(seen.size,k*k);
  close(list.reduce((s,t)=>s+area(t),0),area(whole));
 }
});
test('66 · at 70 degrees the last two vertices exchange roles',()=>{
 for(const [{angle:i},[[a,b,c],[k,l,m]]] of cases(points[66])){
  close(angle(b,a,c),50);close(angle(a,b,c),60);close(angle(a,c,b),70);
  close(angle(l,k,m),50);close(angle(k,l,m),60+i*10);close(angle(k,m,l),70-i*10);
 }
});
test('67 · both compass intersections satisfy the same three data, but the bases differ',()=>{
 for(const [{ray,show},list] of cases(points[67])){
  assert.equal(list.length,show===1?2:1);
  for(const [a,c,b] of list){
   close(angle(c,a,b),30);close(dist(a,c),8*28);close(dist(c,b),(5+ray)*28);
   assert.ok(b[0]>a[0]);close(b[1],a[1]);
  }
  if(show===1)assert(dist(list[0][2],list[1][2])>100);
 }
});
test('68 · a third side is reconstructed by two genuine circle distances',()=>{
 for(const [{third,factor},[t,u]] of cases(points[68])){
  const l=lengths(t),r=lengths(u),k=1.5+.5*factor;
  l.forEach((s,j)=>close(s,17*[6,5,4][j]));
  r.forEach((s,j)=>close(s,17*k*[6,5,4+third][j]));
  assert.equal(Math.abs(l[2]*k-r[2])<1e-7,third===0);
 }
});
test('Coastal surveys and cape: lengths, perpendiculars, collinearity and invariant area at all stations',()=>{
 for(const [site,count,height,surface] of [[0,4,48,1440],[1,4,36,1260],[2,1,20,600]])for(let j=0;j<count;j++){
  const m=lighthouse.survey(site,j),{A,B,C,D,L}=m;
  for(const [p,q,d] of [[A,B,m.ab],[B,C,m.bc],[C,D,m.cd],[A,L,m.distance]])close(dist(p,q),4*d);
  close(angle(L,A,C),90);close(angle(B,C,D),90);close(area([L,B,D]),0);
  close(dist(L,B)+dist(B,D),dist(L,D));
  close(area([A,L,C])/16,surface);
  close(m.ab*m.cd/m.bc,height);
  close(m.distance,height);
  close(m.area,surface);
  if(site===2){
   assert.deepEqual([m.ab,m.bc,m.cd],[24,36,30]);
   assert.ok(m.distance<m.cd);
   close(m.cd*m.bc/m.ab,45);
  }
  for(const solved of [true,false]){
   const svg=lighthouse.chart(m,{solved});
   assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
   assert.match(svg,/h13v13M[\d.]+ [\d.]+v13h13/);
   assert.equal(svg.includes('>?</text>'),!solved);
   if(site===2)assert.match(svg,/data-cape transform="translate[^"]+rotate\(-31\)/);
   if(site===2&&!solved)assert.doesNotMatch(svg,/>20<|AL\s*=\s*20\b/);
  }
 }
});
test('A CD prediction hides the reading, places a miss at its true distance and never clips it to a false position',()=>{
 for(const site of [0,1])for(let j=0;j<4;j++){
  const m=lighthouse.survey(site,j),[x,y]=m.C;
  const render=opts=>lighthouse.chart(m,{predict:true,...opts});
  const readings=svg=>Array.from(svg.matchAll(/<text [^>]*>(\d+)<\/text>/g),match=>+match[1]).sort();
  const known=[m.ab,m.bc,m.distance];
  for(const guess of [undefined,m.cd-2,m.cd+2,1260]){
   const svg=render({guess});
   assert.deepEqual(readings(svg),[...known].sort());
   assert.doesNotMatch(svg,/CD\s*=\s*\d/);
   if(!guess||guess===1260)assert.doesNotMatch(svg,/data-trial/);
   else assert.ok(svg.includes('data-trial transform="translate('+x+','+(y+4*guess)+')"'));
  }
  const solved=render({solved:true,guess:m.cd});
  assert.doesNotMatch(solved,/data-trial/);
  assert.deepEqual(readings(solved),[...known,m.cd].sort());
  assert.ok(solved.includes('CD = '+m.cd+' м'));
 }
});
test('The miss ray follows the submitted mark through B, not the true D',()=>{
 const m=lighthouse.survey(0,1);
 const svg=lighthouse.chart(m,{predict:true,guess:16});
 assert.match(svg,/data-trial transform="translate\(332,308\)"/);
 assert.match(svg,/>32 м<\/text>/);
 assert.ok(svg.includes('d="M332,308L92,116"')); // AL would measure 32, not 48.
 assert.ok(!svg.includes('cx="332" cy="340"'));
 assert.doesNotMatch(svg,/>D<|>24<|CD\s*=\s*24/);
 for(const site of [0,1])for(let i=0;i<4;i++){
  const sample=lighthouse.survey(site,i);
  for(const guess of [1,7,11.25,17,38,1260,1e75]){
   const view=lighthouse.chart(sample,{predict:true,guess});
   const ray=/class="sm-sight" d="M([0-9.,-]+)L([0-9.,-]+)"/.exec(view);
   assert.ok(ray);
   const u=ray[1].split(',').map(Number),v=ray[2].split(',').map(Number);
   close(area([u,sample.B,v]),0);
   assert.doesNotMatch(view,/NaN|Infinity/);
   assert.ok(!view.includes('cx="'+sample.D[0]+'" cy="'+sample.D[1]+'"'));
  }
 }
});
test('Input never treats blanks, non-finite numbers or a missing choice as a valid attempt',()=>{
 for(const entry of ['','5/0','1/2/3','5abc',' ','--2','7,8.9','Infinity','0x12','1 2','NaN'])assert.equal(records.number(entry),null);
 for(const entry of ['.75','3/4','3 / 4','0,75','0.7500'])close(records.number(entry),.75);
 assert.equal(records.response({choices:['К','Л'],answer:0},''),null);
 assert.equal(records.response({choices:['К','Л'],answer:0},'0').right,true);
});
test('66 · six further AA cases: recover angles from both SVG paths without using the key',()=>{
 const {rows,triangles}=ctx.window.SimOrder;
 assert.equal(rows.length,6);
 const results=[];
 for(const row of rows){
   const face=triangles(row,false), solved=triangles(row,true);
   const shapes=Array.from(face.matchAll(/<path d="M([\d.]+) 232H([\d.]+)L([\d.]+) ([\d.]+)Z/g),
     ([,x,y,u,v])=>[[+x,232],[+y,232],[+u,+v]]);
   assert.equal(shapes.length,2);
   const deg=shapes.flatMap(([x,y,z])=>[angle(y,x,z),angle(x,y,z),angle(x,z,y)].map(Math.round));
   assert.deepEqual(deg,[row.a,row.b,row.c,row.k,row.l,row.m]);
   const [a,b,c,k,l,m]=deg;
   assert.equal(a,k);
   assert.equal(new Set([a,b,c]).size,3);
   assert.equal(new Set([k,l,m]).size,3);
   assert.equal(row.answer,b===l?0:b===m?1:2);
   results.push(row.answer);
   assert.doesNotMatch(face,/[CM] = \d+°/);
   assert(solved.includes('C = '+c+'°')&&solved.includes('M = '+m+'°'));
 }
 assert.deepEqual(results.sort(),[0,0,1,1,2,2]);
});
