'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {strict:assert}=require('node:assert');
const vm=require('node:vm');
const source=readFileSync(join(__dirname,'../trainers/sections-homework.html'),'utf8');
const script=source.split('<script>')[1].split('</script>')[0];
new vm.Script(script);
assert.doesNotMatch(script,/\b(fetch|WebSocket|XMLHttpRequest|sendBeacon)\s*\(/);
assert.match(source,/name="robots" content="noindex,nofollow"/);
const data=script.slice(0,script.indexOf('function drawing('));
function verify(){
 check(tasks.length===9 && tasks.reduce((n,t)=>n+t.steps.length,0)===77,'task count');
 for (let [i,t] of tasks.entries()){
  const v=t.xyz,P=a=>v[a],Q=s=>split(s).map(P),[a,b,c]=Q(t.initials),n=cross(sub(b,a),sub(c,a)),dist=x=>dot(n,sub(x,a));
  const points=new Set(t.initial);
  const original=t.edges.flatMap(e=>{const [a,b]=Q(e),d=dist(a),h=dist(b);return [ ...(Math.abs(d)<1e-8?[a]:[]),...(Math.abs(h)<1e-8?[b]:[]),...(d*h<-1e-9?[mix(a,b,d/(d-h))]:[])]});
  check(original.every(x=>t.poly.some(y=>length3(sub(v[y],x))<1e-7))&&t.poly.every(y=>original.some(x=>length3(sub(v[y],x))<1e-7)),'polygon '+i);
  let seen=[];
  for (const s of t.steps){
   if(s.act==='points')check(split(s.target).every(p=>points.has(p)),s.label);
   if(s.act==='edge')check(t.edges.some(e=>e===s.target||split(e).reverse().join('')===s.target)&&split(s.target).every(p=>split(t.faces[s.f]).includes(p)),s.label)
   s.newPts.forEach(a=>points.add(a));
   for (const [seg,type] of s.lines){
    const [u,v,w]=s.f==='aux'?t.beta.pts.map(P):Q(t.faces[s.f]),normal=cross(sub(v,u),sub(w,u));
    for (const p of Q(seg)){
     check(Math.abs(dot(sub(p,u),normal))<1e-6,seg+' '+s.f);
     if(type==='side') check(Math.abs(dist(p))<1e-6,'not on alpha '+seg);
    }
    if(type==='side')seen.push(seg)
   }
  }
  check(t.poly.every((p,j)=>seen.includes(p+t.poly[(j+1)%t.poly.length])||seen.includes(t.poly[(j+1)%t.poly.length]+p)),t.poly.join(''))
  console.log(i+1,t.steps.length,t.poly.join(''),seen.join(','))
 }
 for (const [i,t] of tasks.entries()){
  check(t.edges.length===(t.isT?6:12),'unique edges');
  const vect=s=>{const [a,b]=split(s);return sub(t.xyz[b],t.xyz[a])};
  for (const s of t.steps){
   if (s.ref){
    const choices=s.refs.filter(e=>length3(cross(vect(e),vect(s.lines[0][0])))<1e-7);
    check(choices.length===1&&choices[0]===s.ref,'parallel directions');
   }
   check(s.hint&&s.record&&s.why&&(s.plane||s.r==='skew'),'incomplete step');
  }
  if (i<6)continue;
  const lines=split(t.initials).map(p=>t.edges.find(e=>{
   const [a]=split(e);
   return length3(cross(vect(e),sub(t.xyz[p],t.xyz[a])))<1e-7;
  }));
  for(const [j,e] of lines.entries()){
   const f=lines[(j+1)%lines.length];
   const gap=sub(t.xyz[split(e)[0]],t.xyz[split(f)[0]]);
   check(Math.abs(dot(gap,cross(vect(e),vect(f))))>1e-7,'skew edges');
  }
 }
}
vm.runInNewContext(data+'\n('+verify.toString()+')()',{console},{timeout:2500});
console.log('SECTIONS_HOMEWORK_OK');
