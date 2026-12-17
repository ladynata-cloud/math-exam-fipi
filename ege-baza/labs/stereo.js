(function(){'use strict';
// A section is sufficient to follow the same experiment on devices without WebGL.
function sectionView(mode,k){
 const water=mode==='water',fmt=n=>String(+n.toFixed(3)).replace('.',',');
 const title=water?'Разрез бака через куб':'Осевое сечение конуса';
 let body,description;
 if(water){
  // In the vertical section 1 cm = 20 units. Water has the same depth
  // as in the full tank, even while the cube is only partially submerged.
  const bottom=7*(1-k),level=LabMath.water(bottom),top=265-20*(bottom+4),y=265-20*level;
  description=`Уровень воды ${fmt(level)} см. Нижняя грань куба на высоте ${fmt(bottom)} см от дна.`;
  body=`<rect data-water-level="" x="70" y="${y}" width="200" height="${265-y}" fill="#b2d8ef"/>
   <path d="M70 105V265H270V105M70 247H88V265" fill="none" stroke="#205856"/>
   <path d="M70 ${y}H270" stroke="#1767a6"/>
   <path d="M59 185H281" stroke="#29485a" stroke-width="2" stroke-dasharray="5 5"/>
   <rect data-cube="" x="130" y="${top}" width="80" height="80" fill="#ffdfad" stroke="#a54d18"/>
   <text x="170" y="${top+7+40}">4 см</text>
   <text x="170" y="303">Пунктир — начальный уровень</text>`;
 }else{
  // Draw the section on the same scale as both axes of the cone.
  const {radius,height}=LabMath.cone(k),y=49+36*height,r=36*radius;
  description=`Высота малого конуса ${fmt(height)} см, радиус ${fmt(radius)} см. Сечение параллельно основанию.`;
  body=`<path d="M170 49L62 265H278Z" stroke="#205856" fill="#dfebe6"/>
   <path d="M170 49L${170-r} ${y}H${170+r}Z" fill="#a6d9c6"/>
   <path d="M170 49V265M170 248H187V265" fill="none" stroke="#205856"/>
   <path data-section-line="" d="M${170-r} ${y}H${170+r}" stroke="#ae5017" stroke-width="4"/>
   <path d="M53 49V265M45 49H61M45 265H61" fill="none" stroke="#205856" stroke-width="2"/>
   <text transform="translate(39 157) rotate(-90)">6 см</text>
   <text x="224" y="293">3 см</text>`;
 }
 return `<svg role="img" aria-label="${title}. ${description}" viewBox="0 0 340 320" width="100%" height="100%" font-size="19" fill="#203a3e" text-anchor="middle">
  <text x="170" y="28" font-weight="bold">${title}</text>
  <g stroke-width="3">${body}</g>
 </svg>`;
}
class SolidView{
 constructor(mount){this.mount=mount;this.theta=.7;this.phi=1.05;this.radius=31;this.mode='water';this.parameter=0;this.live=false;this.animation=0;this.drag=null;
  try{if(!window.THREE||!window.StereoThreeVisibility)throw Error('Объёмная модель недоступна');this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));this.renderer.domElement.setAttribute('aria-label','Объёмная модель. Для вращения используйте мышь или кнопки под моделью.');mount.append(this.renderer.domElement);this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(42,1,.1,150);this.scene.add(new THREE.AmbientLight(0xffffff,.8));const light=new THREE.DirectionalLight(0xffffff,.7);light.position.set(7,15,10);this.scene.add(light);this.group=new THREE.Group();this.scene.add(this.group);this.visibility=StereoThreeVisibility.create(THREE,this.camera);this.live=true;
   const el=this.renderer.domElement;el.addEventListener('pointerdown',e=>{if(this.drag)return;this.drag={id:e.pointerId,x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId);});el.addEventListener('pointermove',e=>{if(!this.drag||this.drag.id!==e.pointerId)return;this.theta-=(e.clientX-this.drag.x)*.008;this.phi=Math.max(.2,Math.min(1.5,this.phi+(e.clientY-this.drag.y)*.008));this.drag.x=e.clientX;this.drag.y=e.clientY;this.draw();});const end=e=>{if(this.drag?.id===e.pointerId)this.drag=null;};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(mount);this.resize();
  }catch(e){
   this.error=e.message;
   this.destroy();
   this.flat=true;
   const controls=mount.nextElementSibling;
   const camera=controls?.querySelector('#turnLeft')?.parentElement;
   if(camera)camera.hidden=true;
   const note=controls?.querySelector('.note');
   if(note)note.textContent='В этом браузере вместо 3D показан разрез. Передвиньте ползунок и проследите, что меняется на чертеже.';
   mount.innerHTML=sectionView(this.mode,this.parameter);
  }
 }
 resize(){if(!this.live)return;const w=this.mount.clientWidth,h=this.mount.clientHeight;if(w<1||h<1)return;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.draw();}
 rotate(dx,dy=0){this.theta+=dx;this.phi=Math.max(.2,Math.min(1.5,this.phi+dy));this.draw();}
 home(){this.theta=.7;this.phi=1.05;this.radius=this.mode==='water'?31:19;this.draw();}
 zoom(k){this.radius=Math.max(this.mode==='water'?22:12,Math.min(48,this.radius*k));this.draw();}
 disposeGroup(rebuild=true){this.visibility?.dispose();this.silhouettes=[];while(this.group.children.length){const o=this.group.children[0];this.group.remove(o);o.traverse(c=>{c.geometry?.dispose();if(c.material)(Array.isArray(c.material)?c.material:[c.material]).forEach(m=>m.dispose());});}this.visibility=rebuild?StereoThreeVisibility.create(THREE,this.camera):null;}
 mesh(geometry,color,opacity,x=0,y=0,z=0,options={}){const m=new THREE.Mesh(geometry,new THREE.MeshPhongMaterial({color,transparent:opacity<1,opacity,side:THREE.DoubleSide,depthWrite:opacity===1}));m.position.set(x,y,z);this.group.add(m);if(options.body)this.visibility.surface(m,options);return m;}
 wire(geometry,color,x=0,y=0,z=0,options={}){
  const line=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color,transparent:true,opacity:.8}));line.position.set(x,y,z);this.group.add(line);
  const p=line.geometry.attributes.position;
  for(let i=0;i<p.count;i+=2)this.visibility.curve(line,{kind:'line',a:[p.getX(i),p.getY(i),p.getZ(i)],b:[p.getX(i+1),p.getY(i+1),p.getZ(i+1)]},{...options,radius:.025});
 }
 line(points,color=0x21735f,options={}){
  const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p))),line=new THREE.Line(g,new THREE.LineBasicMaterial({color}));this.group.add(line);
  if(options.circle)this.visibility.curve(line,{kind:'circle',...options.circle,start:0,arc:2*Math.PI},{body:options.body,radius:.025});
  else for(let i=1;i<points.length;i++)this.visibility.curve(line,{kind:'line',a:points[i-1],b:points[i]},{body:options.body,radius:.025});
  return line;
 }
 vesselSurface(geometry){
  // Open glass hides its own back edges, never the water or inserted cube.
  // Exclude the top face: an open mouth must not become an invented cap.
  const p=geometry.attributes.position,index=geometry.index,triangles=[];
  for(let i=0;i<index.count;i+=3){const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];if(ids.every(j=>Math.abs(p.getY(j)-4)<1e-7))continue;for(const j of ids)triangles.push(p.getX(j),p.getY(j),p.getZ(j));}
  const shell=new THREE.BufferGeometry();shell.setAttribute('position',new THREE.Float32BufferAttribute(triangles,3));
  const mesh=new THREE.Mesh(shell,new THREE.MeshBasicMaterial());mesh.position.y=4;this.visibility.surface(mesh,{body:'vessel',context:true});shell.dispose();mesh.material.dispose();
 }
 set(mode,parameter){this.mode=mode;this.parameter=parameter;
  if(this.flat){this.mount.innerHTML=sectionView(mode,parameter);return;}
  if(!this.live)return;this.disposeGroup();
  if(mode==='water'){
   const bottom=7*(1-parameter),level=LabMath.water(bottom),vessel=new THREE.BoxGeometry(10,8,10);
   this.vesselSurface(vessel);this.wire(vessel,0x758c8b,0,4,0,{body:'vessel'});vessel.dispose();
   this.mesh(new THREE.BoxGeometry(10,.08,10),0xa4b6af,1,0,0,0);
   this.mesh(new THREE.BoxGeometry(9.98,level,9.98),0x4d9bd7,.25,0,level/2,0);this.mesh(new THREE.PlaneGeometry(10,10),0x2860bd,.4,0,level,0).rotation.x=-Math.PI/2;
   const block=new THREE.BoxGeometry(4,4,4);this.mesh(block,0xd68d44,1,0,bottom+2,0,{body:'block'});this.wire(block,0x87501d,0,bottom+2,0,{body:'block'});this.line([[-5.1,4,-5],[-5.1,4,5]],0x173c50);
  }else{
   const k=parameter;this.mesh(new THREE.ConeGeometry(3,6,64),0xacc7be,.16,0,3,0,{body:'cone'});
   // Upper cone/section disk are explanatory fills, not an opaque inner cap.
   this.mesh(new THREE.ConeGeometry(3*k,6*k,64),0x308675,.38,0,6-3*k,0);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;this.line([[0,6,0],[3*Math.cos(a),0,3*Math.sin(a)]],0xabc0b4,{body:'cone'});}
   this.line([[3,0,0],[3,0,0]],0x70887b,{body:'cone',circle:{center:[0,0,0],u:[3,0,0],v:[0,0,3]}});
   const ring=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*2;ring.push([3*k*Math.cos(a),6-6*k,3*k*Math.sin(a)]);}
   this.line(ring,0xad511c,{body:'cone',circle:{center:[0,6-6*k,0],u:[3*k,0,0],v:[0,0,3*k]}});
   this.line([[0,6,0],[0,0,0]],0x70887b,{body:'cone'});
   this.mesh(new THREE.CircleGeometry(3*k,64),0xd28946,.36,0,6-6*k,0).rotation.x=-Math.PI/2;
  }this.draw();
 }
 coneSilhouette(){
  for(const line of this.silhouettes||[]){this.visibility.remove(line);this.group.remove(line);line.geometry.dispose();line.material.dispose();}this.silhouettes=[];
  if(this.mode!=='cone')return;
  // Perspective tangency: n·(eye-apex)=0 for n=(cos(a),r/h,sin(a)).
  const eye=this.camera.position,radial=Math.hypot(eye.x,eye.z),ratio=3*(6-eye.y)/(6*radial);
  if(radial<1e-8||Math.abs(ratio)>=1)return;
  const phase=Math.atan2(eye.z,eye.x),offset=Math.acos(ratio);
  for(const a of [phase-offset,phase+offset])this.silhouettes.push(this.line([[0,6,0],[3*Math.cos(a),0,3*Math.sin(a)]],0x70887b,{body:'cone'}));
 }
 draw(){if(!this.live)return;const center=new THREE.Vector3(0,this.mode==='water'?4:3,0),r=this.radius/Math.min(1,this.camera.aspect);this.camera.position.set(r*Math.sin(this.phi)*Math.sin(this.theta),center.y+r*Math.cos(this.phi),r*Math.sin(this.phi)*Math.cos(this.theta));this.camera.lookAt(center);this.coneSilhouette();this.visibility.update();this.renderer.render(this.scene,this.camera);}
 destroy(){this.observer?.disconnect();if(this.live){this.disposeGroup(false);this.renderer.dispose();this.renderer.forceContextLoss();}this.live=false;}
}
window.SolidView=SolidView;
})();
