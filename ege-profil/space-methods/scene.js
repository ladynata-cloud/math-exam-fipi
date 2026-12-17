/* MathExam. Orthographic 3D diagrams. Mathematical tests use world coordinates. */
(function (root) {
'use strict';
const PI=Math.PI, add=(p,q)=>p.map((v,i)=>v+q[i]), sub=(p,q)=>p.map((v,i)=>v-q[i]),
 mul=(p,k)=>p.map(x=>x*k), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),
 norm=p=>Math.hypot(...p), unit=p=>mul(p,1/(norm(p)||1)),
 mix=(p,q,t)=>add(p,mul(sub(q,p),t)), clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),
 area=(a,b)=>a[0]*b[1]-b[0]*a[1], delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),
 avg=p=>mul(p.reduce(add),1/p.length), angle=v=>v*PI/180,
 esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
 f=x=>Math.round(x*100)/100, xy=a=>f(a[0])+','+f(a[1]);

function camera(yaw,pitch) {
 const a=angle(yaw),b=angle(pitch),c=Math.cos(a),s=Math.sin(a),h=Math.sin(b),g=Math.cos(b);
 return ([x,y,z])=>[c*x+s*y, (s*x-c*y)*h-g*z,(s*x-c*y)*g+h*z];
}

// Projected faces of a convex solid are convex. For each face, locate the
// interval where a segment is inside its projection and strictly behind it.
// This clips crossing auxiliaries too; edge-on faces never occlude a segment.
function occluder(p) {
 let best=0,u,v;
 for(let k=1;k<p.length-1;k++){
  const a=sub(p[k],p[0]),b=sub(p[k+1],p[0]),z=area(a,b);
  if(Math.abs(z)>Math.abs(best)){best=z;u=a;v=b;}
 }
 if(Math.abs(best)<1e-6)return null;
 const dx=(u[2]*v[1]-u[1]*v[2])/best,dy=(u[0]*v[2]-u[2]*v[0])/best;
 const behind=q=>dx*(q[0]-p[0][0])+dy*(q[1]-p[0][1])+p[0][2]-q[2]-1e-5;
 const sides=p.map((a,i)=>{
  const d=sub(p[(i+1)%p.length],a), n=mul([-d[1],d[0]],Math.sign(best)/(Math.hypot(d[0],d[1])||1));
  return q=>n[0]*(q[0]-a[0])+n[1]*(q[1]-a[1])-1e-6;
 });
 return [...sides,behind];
}
function splitSegment(a,b,faces) {
 const hidden=[];
 for(const face of faces){
  let l=0,r=1;
  for(const dist of face){
   const x=dist(a),y=dist(b);
   if(x<0&&y<0){r=-1;break;}
   if(x<0)l=Math.max(l,x/(x-y));
   else if(y<0)r=Math.min(r,x/(x-y));
  }
  if(r>l+1e-8)hidden.push([l,r]);
 }
 hidden.sort((v,w)=>v[0]-w[0]);
 const out=[];
 let start=0;
 for(const [l,r] of hidden){
  if(l>start)out.push([start,l,false]);
  if(r>start)out.push([Math.max(l,start),r,true]);
  start=Math.max(r,start);
 }
 if(start<1)out.push([start,1,false]);
 return out.filter(([l,r])=>(r-l)*delta(a,b)>.15);
}

const W=480,H=345,ink='#123443',green='#007765',orange='#bd4e26',soft='#f4f9f7';
const line=(a,b,col,width=1.7,attr='')=>'<path d="M'+xy(a)+' L'+xy(b)+'" stroke="'+col+'" stroke-width="'+width+'" fill="none" '+attr+'/>';
const poly=(p,col,attr='')=>'<polygon points="'+p.map(xy).join(' ')+'" fill="'+col+'" '+attr+'/>';
const circle=(p,r,col,attr='')=>'<circle cx="'+f(p[0])+'" cy="'+f(p[1])+'" r="'+r+'" fill="'+col+'" '+attr+'/>';
const label=(p,s,size,col,attr='')=>'<text x="'+f(p[0])+'" y="'+f(p[1]+size*.34)+'" text-anchor="middle" font-size="'+size+'" font-weight="650" fill="'+col+'" '+attr+'>'+esc(s)+'</text>';
function tip(a,b,col,space,size,attr='') {
 const d=delta(a,b);
 if(d<space+4)return '';
 const u=[(b[0]-a[0])/d,(b[1]-a[1])/d], n=[u[1],-u[0]],v=add(b.slice(0,2),mul(u,-space)),r=Math.min(size,d*.43),w=add(v,mul(u,-r));
 return poly([v,add(w,mul(n,r*.41)),add(w,mul(n,-r*.41))],col,attr);
}
function distanceToLine(p,a,b) {
 const x=p[0]-a[0],y=p[1]-a[1],u=b[0]-a[0],v=b[1]-a[1];
 const t=clamp((x*u+y*v)/(u*u+v*v||1),0,1);
 return Math.sqrt((x-t*u)**2+(y-t*v)**2);
}
function model(scene) {
 const points=scene.points, names=Object.keys(points);
 const valid=pair=>Array.isArray(pair)&&pair.every(k=>Object.prototype.hasOwnProperty.call(points,k));
 const faces=(scene.faces||[]).filter(p=>p.length>=3&&valid(p));
 const edges=[], seen=new Set();
 const pairKey=pair=>[...pair].sort().join(' ');
 for(const face of faces)for(let i=0;i<face.length;i++){
  const pair=[face[i],face[(i+1)%face.length]],k=pairKey(pair);
  if(!seen.has(k)){seen.add(k);edges.push(pair);}
 }
 const coords=Object.values(points), axes=[];
 const lo=[0,1,2].map(i=>Math.min(0,...coords.map(a=>a[i]))),hi=lo.map((_,i)=>Math.max(0,...coords.map(a=>a[i])));
 const extent=Math.max(...hi.map((t,i)=>t-lo[i]))||1;
 if(scene.axes)for(let i=0;i<3;i++){
  const p=[0,0,0],q=[0,0,0];
  p[i]=lo[i]-extent*(lo[i]<0 ? .09 : .025);
  q[i]=Math.max(hi[i]+extent*.17,extent*.43);
  axes.push({p,q,name:'xyz'[i]});
 }
 const world=coords.concat(axes.flatMap(ax=>[ax.p,ax.q]));
 function project(yaw,pitch,zoom=1) {
  const cam=camera(yaw,pitch), all=world.map(cam);
  const dim=[0,1,2].map(i=>all.map(a=>a[i]));
  const offset=dim.map(a=>(Math.max(...a)+Math.min(...a))/2);
  const dx=Math.max(...dim[0])-Math.min(...dim[0]),dy=Math.max(...dim[1])-Math.min(...dim[1]);
  const scale=zoom*Math.min((W-90)/(dx||1e-7),(H-76)/(dy||1e-7),540/extent);
  const point=a=>add(mul(sub(cam(a),offset),scale),[W/2,H/2,0]);
  const screen=Object.fromEntries(names.map(name=>[name,point(points[name])]));
  return {point,screen,scale};
 }
 // Avoid a projection that starts with coincident vertices or an auxiliary
 // point directly over a non-incident edge of the solid.
 function startView() {
  let best=Infinity,view=[30,25];
  const tested=edges.concat((scene.segments||[]).filter(valid),(scene.arrows||[]).filter(valid));
  for(const y of [31,48,22,58,-34,-55,125,148])for(const p of [25,35,18,44]){
   const {screen}=project(y,p);
   let cost=Math.abs(y-31)*.033+Math.abs(p-25)*.135;
   for(let i=0;i<names.length;i++){
    const a=screen[names[i]];
    for(let j=i+1;j<names.length;j++)cost+=Math.max(0,45-delta(a,screen[names[j]]))**2*.05;
    for(const [u,v] of tested)if(u!==names[i]&&v!==names[i])
     cost+=Math.max(0,10-distanceToLine(a,screen[u],screen[v]))**2*.06;
   }
   if(cost<best){best=cost;view=[y,p];}
  }
  return view;
 }
 return {points,names,valid,faces,edges,axes,pairKey,project,start:startView()};
}

// Labels occupy free space near their vertices. When several points coincide
// in an axial view, separate clickable labels retain the original identities.
function placeLabels(refs,lines,compact) {
 const occupied=[];
 return refs.map(({p,text,axis})=>{
  const size=axis?(compact?19:16):(compact?23:19),half=(text.length>1?13:8)+Math.max(0,text.length-2)*5+(compact?3:0);
  let best=Infinity,q=p;
  for(const r of [21,30,42,54])for(let j=0;j<12;j++){
   const a=j*PI/6, u=clamp(p[0]+r*Math.cos(a),half+5,W-half-5), v=clamp(p[1]+r*Math.sin(a),16,H-16), s=[u,v];
   const d=delta(s,p);
   let score=(r-21)*.24+Math.abs(d-r)-.009*delta(s,[W/2,H/2]);
   if(score>=best)continue;
   for(const t of occupied){
    const ax=Math.max(0,half+t.half+7-Math.abs(t.x-u)),ay=Math.max(0,(compact?30:27)-Math.abs(t.y-v));
    score+=ax*ay;
   }
   if(score>=best)continue;
   for(const t of refs)score+=Math.max(0,12+half*.84-delta(t.p,s))**2;
   if(score>=best)continue;
   for(const [a,b] of lines)score+=.26*Math.max(0,11-distanceToLine(s,a,b))**2;
   if(score<best){best=score;q=s;}
  }
  occupied.push({x:q[0],y:q[1],half});
  return {q,size,half};
 });
}
function draw(m,view,opts) {
 const {points,names,faces,valid,axes,pairKey}=m;
 const {screen,point,scale}=m.project(...view);
 const pick=k=>screen[k],mark=opts.mark||{},sel=(opts.selected||[]).filter(k=>screen[k]);
 const merge=key=>[...(m.scene[key]||[]),...(mark[key]||[])].filter(valid);
 const polygons=faces.map(face=>face.map(pick)).sort((a,b)=>avg(a)[2]-avg(b)[2]);
 const blocks=polygons.map(occluder).filter(Boolean);
 let base='',back='',front='',extras='',labels='';
 const revealed=new Set(['segments','arrows','angles','shade'].flatMap(k=>(mark[k]||[]).flat()));
 const visible=k=>!m.scene.hidden?.includes(k)||revealed.has(k);
 const lines=[],refs=names.filter(visible).map(text=>({p:pick(text),text,axis:false})).filter(t=>t.p[0]>=0&&t.p[0]<=W&&t.p[1]>=0&&t.p[1]<=H);
 // Attach the tint to the face, not its depth rank, so a turn keeps
 // each edge and its neighbouring faces easy to follow.
 for(const [i,face] of faces.entries()){
  const fill=['#b0dfcf','#84d7c9','#58b9ab','#8cbad3','#b8dfd6','#9dd4ca'][i%6];
  base+=poly(face.map(pick),fill,'fill-opacity="'+(opts.origin?'.29':'.19')+'"');
 }
 const shade=mark.shade||m.scene.shade;
 if(valid(shade)&&shade.length>=3)base+=poly(shade.map(pick),'#17a388','fill-opacity=".20" stroke="'+green+'" stroke-opacity=".48" stroke-width="1.2"');
 function stroke(a,b,col,w,hideCol=col,isArrow=false,space=0) {
  const parts=splitSegment(a,b,blocks);
  lines.push([a,b]);
  for(const [l,r,hidden] of parts){
   const p=mix(a,b,l),q=mix(a,b,r),length=delta(p,q),end=isArrow&&r>.999999;
   const to=end&&length>space+5?mix(q,p,(space+5)/length):q;
   const attr=hidden?'stroke-dasharray="5 5" opacity=".80"':'';
   const shape=line(p,to,hidden?hideCol:col,w,attr)+(end?tip(a,b,col,space,13,hidden?'opacity=".8"':''):'');
   if(hidden)back+=shape;else front+=shape;
  }
 }
 for(const ax of axes){
  const a=point(ax.p),b=point(ax.q);
  if(delta(a,b)<5)continue;
  stroke(a,b,'#658592',1.45,'#85a2ab',true);
  if(b[0]>=0&&b[0]<=W&&b[1]>=0&&b[1]<=H)refs.push({p:b,text:ax.name,axis:true});
 }
 if(axes.length&&!names.some(k=>norm(points[k])<1e-7)){
  const o=point([0,0,0]);
  if(!refs.some(t=>delta(t.p,o)<3)&&o[0]>=0&&o[0]<=W&&o[1]>=0&&o[1]<=H){refs.push({p:o,text:'0',axis:true});extras+=circle(o,2.8,ink);}
 }
 const active=new Map();
 for(const edge of m.edges)active.set(pairKey(edge),[edge,0]);
 for(const edge of merge('segments'))active.set(pairKey(edge),[edge,1]);
 const arrows=opts.direction||merge('arrows'),drawn=new Set();
 for(const pair of arrows)active.delete(pairKey(pair));
 for(const [[a,b],bold] of active.values())stroke(pick(a),pick(b),bold?green:ink,bold?3.3:1.8,bold?green:'#52727a');
 for(const [a,b] of arrows){
  const id=a+' '+b;
  if(drawn.has(id))continue;
  drawn.add(id);
  stroke(pick(a),pick(b),orange,opts.origin?4.6:3.3,orange,true,5);
 }
 for(const [a,b,c] of merge('angles')){
  const u=sub(points[a],points[b]),v=sub(points[c],points[b]);
  if(Math.abs(dot(unit(u),unit(v)))>1e-5||!norm(u)||!norm(v))continue;
  const d=Math.min(14/scale,norm(u)*.28,norm(v)*.28),s=mul(unit(u),d),t=mul(unit(v),d);
  const U=point(add(points[b],s)),V=point(add(points[b],t)),M=point(add(points[b],add(s,t)));
  if(Math.abs(area(sub(U,pick(b)),sub(V,pick(b))))<3)continue;
  stroke(U,M,orange,2.2);stroke(M,V,orange,2.2);
 }
 for(let i=1;i<sel.length;i++){
  const a=pick(sel[i-1]),b=pick(sel[i]);
  extras+=line(a,b,'#ad411a',2.6,'stroke-dasharray="3 6"');
 }
 const offsets=placeLabels(refs,lines,opts.compact);
 for(let i=0;i<refs.length;i++){
  const {p,text,axis}=refs[i],{q,size,half}=offsets[i],checked=!axis&&(sel.includes(text)||!!opts.focus?.includes(text));
  const interactive=opts.interactive&&!axis;
  const color=axis?'#456979':checked?orange:ink;
  const hit=interactive?' role="button" tabindex="0" aria-label="Точка '+esc(text)+'" aria-pressed="'+checked+'" data-me-point="'+esc(text)+'" style="cursor:pointer;outline:none"':'';
  const ext=checked?half+7:half+4;
  let g='<g'+hit+'>';
  if(delta(p,q)>26)g+=line(p,q,checked?orange:'#719092',1.1);
  if(text===opts.origin)g+=circle(p,11,'#e2fff3','stroke="'+green+'" stroke-width="2.3"');
  if(!axis&&interactive)g+=circle(p,14,'#fff','fill-opacity="0"');
  if(!axis)g+=circle(p,checked?7.2:interactive?5:3.7,checked?orange:interactive?green:ink,'stroke="#fff" stroke-width="1.55"');
  if(checked||interactive)g+='<rect class="me-point-pad" x="'+f(q[0]-ext)+'" y="'+f(q[1]-13)+'" width="'+(2*ext)+'" height="26" rx="7" fill="'+(checked?orange:soft)+'" fill-opacity="'+(checked?'1':'.94')+'"/>';
  g+=label(q,text,size,checked?'#fff':color,checked||interactive?'':'stroke="'+soft+'" stroke-width="4" paint-order="stroke"');
  if(interactive){
   const end=mix(q,p,.44);
   g+=circle(q,15,'#fff','fill-opacity="0"')+circle(end,11,'#fff','fill-opacity="0"');
  }
  labels+=g+'</g>';
 }
 return base+back+front+extras+labels;
}
function mount(el,scene,options={}) {
 const m=model(scene),opts={...options};m.scene=scene;
 let view=options.view==='top'?[0,90,1]:[...m.start,1],destroyed=false,drag=null,frame=0;
 const doc=el.ownerDocument||root.document;
 const locked=()=>destroyed||!!doc?.documentElement?.hasAttribute('data-space-readonly');
 function announce(){
  const Event=doc?.defaultView?.CustomEvent||root.CustomEvent;
  if(!locked()&&doc&&Event)doc.dispatchEvent(new Event('me-space-interaction'));
 }
 el.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Пространственный чертёж. Поворот мышью или стрелками клавиатуры" tabindex="0" style="display:block;width:100%;height:auto;user-select:none;-webkit-user-select:none;cursor:grab;touch-action:none;font-family:Inter,Arial,sans-serif" stroke-linecap="round" stroke-linejoin="round"><g></g></svg>';
 const svg=el.firstElementChild,g=svg.firstElementChild;
 const repaint=()=>{
  if(destroyed)return;
  const focus=el.ownerDocument?.activeElement,retain=focus&&svg.contains(focus)&&focus.getAttribute('data-me-point');
  g.innerHTML=draw(m,view,{...opts,compact:!!el.clientWidth&&el.clientWidth<365});
  if(retain)for(const node of g.querySelectorAll('[data-me-point]'))if(node.getAttribute('data-me-point')===retain)node.focus({preventScroll:true});
 };
 function schedule(){
  if(!frame)frame=root.requestAnimationFrame(()=>{frame=0;repaint();announce();});
 }
 function getState(){return {yaw:view[0],pitch:view[1],zoom:view[2]};}
 // Copy only the camera. Never restore scene geometry, markup or UI callbacks.
 function setState(state){
  if(destroyed||!state||typeof state!=='object'||Array.isArray(state))return false;
  const {yaw,pitch,zoom}=state;
  if(![yaw,pitch,zoom].every(Number.isFinite)||Math.abs(yaw)>360||Math.abs(pitch)>90||zoom<.58||zoom>2.2)return false;
  const queued=!!frame;
  if(frame){root.cancelAnimationFrame(frame);frame=0;}
  if(drag){
   const key=drag.key;
   drag=null;suppress=true;svg.style.cursor='grab';
   if(svg.hasPointerCapture?.(key))svg.releasePointerCapture(key);
  }
  if(queued||view[0]!==yaw||view[1]!==pitch||view[2]!==zoom){view=[yaw,pitch,zoom];repaint();}
  return true;
 }
 function localView(next){
  if(locked()||next.every((v,i)=>v===view[i]))return;
  view=next;repaint();announce();
 }
 function id(e){return e.target.closest?.('[data-me-point]')?.getAttribute('data-me-point');}
 function down(e){
  if(locked()||e.button!==0||drag)return;
  drag={x:e.clientX,y:e.clientY,u:view[0],v:view[1],key:e.pointerId,moved:false};
 }
 function move(e){
  if(!drag||e.pointerId!==drag.key)return;
  if(locked()){up(e);return;}
  const x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(x,y)<5)return;
  if(!drag.moved){svg.setPointerCapture(e.pointerId);svg.style.cursor='grabbing';drag.moved=true;}
  view[0]=(drag.u+x*.51)%360;view[1]=clamp(drag.v+y*.47,-90,90);schedule();
 }
 let suppress=false;
 function up(e){
  if(!drag||drag.key!==e.pointerId)return;
  suppress=drag.moved;drag=null;svg.style.cursor='grab';
 }
 function click(e){
  if(suppress&&e.detail){suppress=false;return;}
  if(locked()||!opts.interactive)return;
  const k=id(e);
  if(k)opts.onPoint?.(k);
 }
 function key(e){
  if(locked()||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=id(e);
  if(k&&(e.key==='Enter'||e.key===' ')&&opts.interactive){
   e.preventDefault();if(!e.repeat)opts.onPoint?.(k);return;
  }
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-'].includes(e.key))return;
  e.preventDefault();
  const next=[...view];
  if(e.key==='Home')localView([...m.start,1]);
  else if(e.key==='+'||e.key==='-'){
   next[2]=clamp(next[2]*(e.key==='+'?1.12:1/1.12),.58,2.2);
   localView(next);
  }
  else{
   next[0]=(next[0]+(e.key==='ArrowLeft'?-8:e.key==='ArrowRight'?8:0))%360;
   next[1]=clamp(next[1]+(e.key==='ArrowUp'?8:e.key==='ArrowDown'?-8:0),-90,90);
   localView(next);
  }
 }
 function focus(e){
  const node=e.target.querySelector?.('.me-point-pad');
  if(id(e)&&node){node.setAttribute('stroke','#2056b5');node.setAttribute('stroke-width','2.5');}
 }
 function blur(e){if(id(e))e.target.querySelector?.('.me-point-pad')?.removeAttribute('stroke');}
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,
  pointerleave:e=>{if(drag&&!drag.moved)up(e);},click,keydown:key,focusin:focus,focusout:blur};
 for(const [name,fn] of Object.entries(events))svg.addEventListener(name,fn);
 repaint();
 return {
  getState,setState,
  update(next={}){
   Object.assign(opts,next);
   const target=next.view==='top'?[0,90,1]:next.view==='reset'?[...m.start,1]:null;
   if(target&&!locked()&&target.some((v,i)=>view[i]!==v))localView(target);else repaint();
  },
  top(){localView([0,90,1]);}, reset(){localView([...m.start,1]);},
  zoom(factor){if(Number.isFinite(factor)&&factor>0)localView([view[0],view[1],clamp(view[2]*factor,.58,2.2)]);},
  destroy(){destroyed=true;if(frame)root.cancelAnimationFrame(frame);for(const [name,fn] of Object.entries(events))svg.removeEventListener(name,fn);svg.remove();}
 };
}
root.MEScene={mount};
})(globalThis);
