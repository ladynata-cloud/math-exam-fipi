/* Guided practice. Original exercises are separate from the reviewed textbook bank. */
(function(root){
'use strict';
const BOOK='atanasyan-2024-10-11';
const PREFIX='mathexam.atanasyan.early.practice.v1:';
const sub={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'};
const letters={'а':'a','в':'b','с':'c','е':'e','н':'h','к':'k','м':'m','о':'o','р':'p','т':'t','х':'x','у':'y'};
function normalize(value){return String(value).normalize('NFKC').toLowerCase().replace(/[₀-₉]/g,c=>sub[c]).replace(/[авсенкмортху]/g,c=>letters[c]||c).replace(/ё/g,'е').replace(/\s+/g,'').replace(/[−–]/g,'-');}
function classify(step,input,math){
 if(!String(input).trim())return {status:'empty',message:'Сначала запиши свой ответ.'};
 if(step.kind==='number'){
  const variants=step.unit?[...step.answers,...step.answers.map(v=>v+' '+step.unit)]:step.answers;
  return math.classifyAnswer(input,variants);
 }
 const given=normalize(input);
 if(step.answers.some(v=>normalize(v)===given))return {status:'correct'};
 // A plane through three named vertices is independent of their order.
 // Rays and angles are never sorted.
 if(step.answers.some(v=>v.startsWith('(')&&v.endsWith(')'))&&!step.prompt.includes('в порядке')){
  const points=value=>{
   const text=normalize(value).replace(/^\((.+)\)$/,'$1');
   if(!/^(?:[a-z]\d?){3}$/u.test(text))return null;
   return text.match(/[a-z]\d?/gu).sort().join(' ');
  };
  const vertices=points(input);
  if(vertices&&step.answers.some(v=>points(v)===vertices))return {status:'correct'};
 }
 return {status:'wrong'};
}
function retryAdvice(task,index,input,math){
 const step=task.steps[index],value=normalize(input);
 for(const [choices,note]of Object.entries(step.mistakes||{})){
  const variants=choices.split('|');
  const match=step.kind==='number'
   ?math.classifyAnswer(String(input).replace(/\s*(?:°|градус(?:а|ов)?|см(?:²|\^2)?)\s*$/iu,''),variants).status==='correct'
   :variants.some(v=>normalize(v)===value);
  if(match)return note;
 }
 if(step.kind==='edge'){
  if(/^[a-z]\d?$/u.test(value))return 'Ты указал только одну точку. Выбери вторую точку на той же линии.';
  const pair=value.match(/^([a-z]\d?)([a-z]\d?)$/u);
  if(pair&&pair[1]===pair[2])return 'Точка повторена дважды. Для прямой нужны две разные точки.';
  if(pair&&step.answers.some(v=>normalize(v)===pair[2]+pair[1]))return 'Получился луч с другим началом. Первой запиши точку, из которой выходит нужный луч.';
  if(task.scene==='cube-six'&&pair){
   const vertices=pair.slice(1).map(v=>v.toUpperCase()),edges=rawScene(task.scene).construction;
   const position=edges.findIndex(e=>vertices.every(v=>e.split(' ').includes(v)));
   if(position>=0&&position<index)return 'Эта сторона уже построена. Перейди на соседнюю грань через конец последней стороны.';
   if(position>index)return 'Это сторона сечения на другой грани. Начни с точки '+edges[index][0]+' и двигайся по грани, указанной в вопросе.';
   return vertices.every(v=>/^[M-S]$/.test(v))?'Это диагональ сечения. Точки не лежат на одной грани куба. Найди вторую точку в той же грани.':'Выбирай только отмеченные середины рёбер. Вершины куба в этом сечении не лежат.';
  }
 }
 return step.retry||step.hint;
}
function initial(task){return {index:0,repeat:false,rows:task.steps.map(()=>({draft:'',selection:[],wrong:0,hint:false,reveal:false,reference:false,done:false,outcome:''}))};}
function restore(task,raw){
 const fresh=initial(task);try{
  const old=JSON.parse(raw);if(!old||!Array.isArray(old.rows)||old.rows.length!==task.steps.length)return fresh;
  fresh.repeat=old.repeat===true;let next=0;
  const points=rawScene(task.scene)?.points;
  for(let i=0;i<old.rows.length;i++){
   const r=old.rows[i];if(!r||typeof r!=='object')break;
   const row=fresh.rows[i];row.draft=typeof r.draft==='string'?r.draft.slice(0,180):'';row.wrong=Number.isInteger(r.wrong)?Math.min(99,Math.max(0,r.wrong)):0;
   const kind=task.steps[i].kind,limit=kind==='point'?1:kind==='edge'?2:0;
   const selection=r.selection;
   if(points&&limit&&Array.isArray(selection)&&selection.length<=limit
      &&new Set(selection).size===selection.length
      &&selection.every(v=>typeof v==='string'&&Object.hasOwn(points,v))
      &&selection.join('')===row.draft)row.selection=selection;
   row.hint=r.hint===true;row.reveal=r.reveal===true;row.reference=r.reference===true;row.done=r.done===true&&['independent','corrected','assisted'].includes(r.outcome);
   if(row.done){row.outcome=row.hint||row.reveal||row.reference?'assisted':row.wrong?'corrected':'independent';next=i+1;}else break;
  }
  fresh.index=Math.min(Number.isInteger(old.index)?Math.max(0,old.index):0,next,task.steps.length-1);return fresh;
 }catch{return fresh;}
}
function allDone(state){return state.rows.every(r=>r.done);}
function statusOf(state){return !allDone(state)?'в работе':state.repeat?'повторено (знакомая задача)':state.rows.some(r=>r.outcome==='assisted')?'с подсказкой':state.rows.some(r=>r.outcome==='corrected')?'после исправления':'самостоятельно';}
const {visibilityParts}=typeof module!=='undefined'
 ?require('../../assets/task-scene-viewer.js'):root.TaskSceneViewer;
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const horizontal=[75,29,0],vertical=[-18,-25,-48];
const eye=cross(vertical,horizontal);
const depth=eye.map(value=>48*value/Math.hypot(...eye));
// The SVG projection and the visibility calculation share the same camera.
const project=p=>[58+dot(horizontal,p),218+dot(vertical,p),dot(depth,p)];
const scenes={
 cube:{points:{A:[0,0,0],B:[2,0,0],C:[2,2,0],D:[0,2,0],A1:[0,0,2],B1:[2,0,2],C1:[2,2,2],D1:[0,2,2]},edges:['A B','B C','C D','D A','A1 B1','B1 C1','C1 D1','D1 A1','A A1','B B1','C C1','D D1'],faces:[['A','B','C','D'],['A1','B1','C1','D1'],['A','B','B1','A1'],['B','C','C1','B1'],['C','D','D1','C1'],['D','A','A1','D1']]},
 tetra:{points:{A:[0,0,0],B:[2.3,0,0],C:[1.1,2,0],D:[1.1,.7,2.3]},edges:['A B','B C','C A','A D','B D','C D'],faces:[['A','B','C'],['A','B','D'],['B','C','D'],['C','A','D']]},
 triangle:{points:{A:[0,0,2],H:[0,0,0],B:[2.4,0,0]},edges:['A H','H B','A B'],faces:[]}
};
function rawScene(name){
 if(scenes[name])return scenes[name];
 if(name==='tetra-mid'){
  const base=scenes.tetra,points={...base.points};for(const [label,vertex]of [['M','A'],['N','B'],['P','C']])points[label]=base.points.D.map((v,i)=>(v+base.points[vertex][i])/2);
  return {...base,points,edges:[...base.edges,'M N','N P','P M'],section:['M','N','P'],special:['M N','N P','P M']};
 }
 if(name==='tetra-bm-bn'){
  const base=scenes.tetra,points={...base.points};
  for(const [label,end] of [['M','D'],['N','C']])points[label]=base.points.B.map((v,i)=>(v+base.points[end][i])/2);
  return {...base,points,edges:[...base.edges,'M N'],special:['M N']};
 }
 if(name==='cube-dihedral'||name==='cube-diagonal'){
  const base=scenes.cube,e=name==='cube-dihedral'?'B C1':'A D1';
  return {...base,edges:[...base.edges,e],special:[e]};
 }
 const sizes={'triangle-6-8':[1.8,2.4],'triangle-at-a30':[2.4,2.4/Math.sqrt(3)],'triangle-at-b30':[1.2,1.2*Math.sqrt(3)],'triangle-at-a60':[2.4/Math.sqrt(3),2.4],'triangle-three':[2,2.4]};
 if(Object.hasOwn(sizes,name)){
  const [h,b]=sizes[name];
  return {...scenes.triangle,points:{A:[0,0,h],H:[0,0,0],B:[b,0,0]},perpendicularLine:name==='triangle-three'};
 }
 if(name==='cube-six'){
  const base=scenes.cube,points={...base.points,M:[2,1,0],N:[1,2,0],P:[0,2,1],Q:[0,1,2],R:[1,0,2],S:[2,0,1]};
  return {
   ...base,points,construction:['M N','N P','P Q','Q R','R S','S M'],
   labelOffsets:{B:[7,19],M:[8,17],N:[-15,19],P:[-17,16],Q:[-14,-10]}
  };
 }
 if(name==='cube-mid'){
  const base=scenes.cube,points={...base.points};
  for(const [i,v]of ['A','B','C','D'].entries())points['M'+(i+1)]=[...base.points[v].slice(0,2),1];
  return {...base,points,edges:[...base.edges,'M1 M2','M2 M3','M3 M4','M4 M1'],section:['M1','M2','M3','M4'],special:['M1 M2','M2 M3','M3 M4','M4 M1']};
 }
 return null;
}
function sceneFor(name){
 const data=rawScene(name);if(!data)return null;
 const all=Object.values(data.points).map(project);
 const center=all[0].map((_,i)=>all.reduce((sum,p)=>sum+p[i],0)/all.length);
 const surfaces=data.faces.map(names=>{
  const vertices=names.map(name=>project(data.points[name]));
  const [a,b,c]=vertices,normal=cross(minus(b,a),minus(c,a));
  const direction=dot(normal,minus(center,a))>0?-1:1;
  return {names,vertices,normal:normal.map(value=>direction*value/Math.hypot(...normal))};
 });
 return {
  ...data,
  visibleFaces:surfaces.filter(face=>face.normal[2]>0).map(face=>face.names),
  // The uncut solid occludes all lines, including section sides and selections.
  lineParts:(a,b)=>visibilityParts(project(a),project(b),surfaces,1e-6)
 };
}
function renderScene(doc,name,kind,choose,completed=0,marks=[],featured=false){
 const data=sceneFor(name);if(!data)return null;
 const wrap=doc.createElement('div');wrap.className='ep-scene';
 const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 320 242');svg.setAttribute('role','img');svg.setAttribute('aria-label',name.startsWith('cube')?'Схема параллелепипеда':name.startsWith('tetra')?'Схема тетраэдра':'Прямоугольный треугольник AHB');
 function shape(tag,attrs,parent=svg){const n=doc.createElementNS(ns,tag);for(const [key,val]of Object.entries(attrs))n.setAttribute(key,String(val));parent.append(n);return n;}
 const polygonPoints=points=>points.map(p=>project(p).slice(0,2).join(',')).join(' ');
 if(name.startsWith('triangle')){
  shape('polygon',{points:polygonPoints([[-.4,-.4,0],[2.8,-.4,0],[2.8,1.4,0],[-.4,1.4,0]]),fill:'#e4eee9',stroke:'#94b5a5','stroke-width':1});
 }
 if(data.section)shape('polygon',{points:polygonPoints(data.section.map(v=>data.points[v])),fill:'#ffdca0','fill-opacity':.55,stroke:'none'});
 for(const face of data.visibleFaces)shape('polygon',{points:polygonPoints(face.map(v=>data.points[v])),fill:'#deebe7','fill-opacity':.55,stroke:'none'});
 const layers={hidden:shape('g',{}),visible:shape('g',{})};
 function drawSegment(edge,attrs,parents=layers){
  const [a,b]=typeof edge==='string'?edge.split(' ').map(label=>data.points[label]):edge;
  const [x,y]=project(a),[endX,endY]=project(b);
  const dx=endX-x,dy=endY-y,length=Math.hypot(dx,dy);
  if(length<.001)return;
  // A common direction and phase keep overlapping dashed lines in step,
  // including when the student chooses the same endpoints in reverse order.
  const forward=(Math.abs(dx)>length*1e-10?dx:dy)>0;
  for(const part of data.lineParts(a,b)){
   if((part.end-part.start)*length<.001)continue;
   const [start,end]=forward?[part.start,part.end]:[part.end,part.start];
   const x1=x+start*dx,y1=y+start*dy,x2=x+end*dx,y2=y+end*dy;
   const dashOffset=(x1*dx+y1*dy)/length*(forward?1:-1);
   shape('line',{
    x1,y1,x2,y2,...attrs,
    'stroke-dasharray':part.hidden?'6 5':'none',
    'stroke-dashoffset':part.hidden?(dashOffset%11).toFixed(6):0,
    'stroke-linecap':part.hidden?'butt':'round'
   },part.hidden?parents.hidden:parents.visible);
  }
 }
 for(const edge of data.edges){
  const special=data.special?.includes(edge);
  drawSegment(edge,{stroke:special?'#b77315':'#354e62','stroke-width':special?3:2.2,'data-ep-edge':edge});
 }
 for(const edge of data.construction?.slice(0,completed)||[]){
  drawSegment(edge,{stroke:'#b77315','stroke-width':3.4,'data-ep-built':edge});
 }
 // Two sides of the square lie on the rays. Project the remaining sides
 // in their true plane, with the same hidden-line test as for solid edges.
 for(const [first,vertex,last,after=0] of marks){
  if(completed<after)continue;
  const center=data.points[vertex];
  const offset=id=>{
   const d=minus(data.points[id],center);
   return d.map(n=>n*.28/Math.hypot(...d));
  };
  const a=offset(first),b=offset(last);
  const start=center.map((x,i)=>x+a[i]),end=center.map((x,i)=>x+b[i]);
  const corner=start.map((x,i)=>x+b[i]);
  for(const segment of [[start,corner],[corner,end]]){
   drawSegment(segment,{stroke:'#16745d','stroke-width':2,'data-ep-right-angle':[first,vertex,last].join(' ')});
  }
 }
 const selectionLayers={hidden:shape('g',{},layers.hidden),visible:shape('g',{},layers.visible)};
 if(name.startsWith('triangle')){
  const mark=points=>shape('polyline',{points:polygonPoints(points),fill:'none',stroke:'#187453','stroke-width':2});
  mark([[.2,0,0],[.2,0,.2],[0,0,.2]]);
  if(data.perpendicularLine){
   const [b]=data.points.B,L=project([b,-.35,0]),R=project([b,1.2,0]);
   shape('line',{x1:L[0],y1:L[1],x2:R[0],y2:R[1],stroke:'#16745d','stroke-width':2.2});
   const l=shape('text',{x:R[0]+6,y:R[1]-5,fill:'#16745d','font-size':16});l.textContent='l';
   mark([[b-.28,0,0],[b-.28,.28,0],[b,.28,0]]);
   if(completed>=2){
    const direction=minus(data.points.A,data.points.B);
    const [dx,,dz]=direction.map(x=>x*.23/Math.hypot(...direction));
    mark([[b+dx,0,dz],[b+dx,-.23,dz],[b,-.23,0]]);
   }
  }
 }
 const nodes=new Map(),buttonList=doc.createElement('div');buttonList.className='ep-point-buttons';
 for(const [label,p]of Object.entries(data.points)){
  const [x,y]=project(p),g=shape('g',{'data-ep-point':label});
  const c=doc.createElementNS(ns,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',4.5);c.setAttribute('fill','#224a62');g.append(c);
  const offsets=name.startsWith('triangle')?{A:[-17,-6],B:[6,16]}:
   name.startsWith('cube')?{A1:[-26,1],B:[5,17],B1:[6,16],C:[7,10],D1:[-23,-6]}:{};
  const [offsetX,offsetY]=data.labelOffsets?.[label]??offsets[label]??[label.startsWith('D')?-17:7,label==='A'||label==='H'?18:-8];
  const t=doc.createElementNS(ns,'text');t.setAttribute('x',x+offsetX);t.setAttribute('y',y+offsetY);t.setAttribute('font-size','16');t.setAttribute('font-weight','650');t.setAttribute('fill','#213c4d');t.textContent=label.replace(/1/g,'₁').replace(/2/g,'₂').replace(/3/g,'₃').replace(/4/g,'₄');g.append(t);
  if((kind==='point'||kind==='edge')&&(!featured||/^[M-S]$/.test(label))){
   const hit=doc.createElementNS(ns,'circle');hit.setAttribute('cx',x);hit.setAttribute('cy',y);hit.setAttribute('r','14');hit.setAttribute('fill','transparent');g.prepend(hit);g.style.cursor='pointer';g.addEventListener('click',()=>choose(label));
   const b=doc.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label','Точка '+label);b.addEventListener('click',()=>choose(label));buttonList.append(b);nodes.set(label,{c,b});
  }
 }
 wrap.append(svg);
 if(kind==='point'||kind==='edge'){
  const p=doc.createElement('p');p.className='ep-note';p.textContent=kind==='edge'?'Выбери две точки на рисунке или введи обозначение вручную.':'Выбери точку на рисунке или введи её обозначение.';wrap.append(p,buttonList);
 }
 return {wrap,highlight(selected){
  selectionLayers.hidden.replaceChildren();selectionLayers.visible.replaceChildren();
  if(selected.length===2){
   const edge=selected.join(' ');
   drawSegment(edge,{stroke:'#bf4b30','stroke-width':3.4,'data-ep-selection':edge},selectionLayers);
  }
  for(const [v,{c,b}]of nodes){const on=selected.includes(v);c.parentNode.classList.toggle('selected',on);c.setAttribute('fill',on?'#bf4b30':'#224a62');c.setAttribute('r',on?'7':'4.5');b.setAttribute('aria-pressed',String(on));}
 }};
}
function create({doc,storage,math,data=root.AtanasyanPracticeData}){
 if(!data||!math)return null;
 const el=(tag,text,attrs={})=>{const n=doc.createElement(tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined){if(['p','label'].includes(tag)&&root.StereoMath?.appendText)root.StereoMath.appendText(n,String(text));else n.textContent=text;}return n;};
 const button=(text,fn,attrs={})=>{const b=el('button',text,{type:'button',...attrs});b.addEventListener('click',fn);return b;};
 let storageOK=true;
 function read(key){try{return storage?.getItem(key)||null;}catch{storageOK=false;return null;}}
 function write(key,value){try{if(!storage){storageOK=false;return;}storage.setItem(key,value);}catch{storageOK=false;}}
 const memory=new Map();
 function get(key,task){if(!memory.has(key))memory.set(key,restore(task,read(key)));return memory.get(key);}
 function progress(lesson){
  const point=lesson.source.collection==='theory'?Number(lesson.source.point):null;
  const topic=data.topics[point],extra=data.supplements[lesson.id];
  if(!topic&&!extra)return null;
  const key=PREFIX+(topic?'point-'+point:lesson.id),tasks=topic?topic.tasks:[extra];
  const states=tasks.map((t,i)=>get(key+':'+i,t));
  const unfinished=states.findIndex(s=>!allDone(s)&&s.rows.some(r=>r.done||r.draft||r.hint||r.reference));
  const done=states.filter(allDone).length;
  return {done,total:tasks.length,unfinished,independent:states.filter(s=>allDone(s)&&!s.repeat&&s.rows.every(r=>r.outcome==='independent')).length};
 }
 function render(lesson,feature=null){
  const source=lesson.source;if(source.bookId!==BOOK)return null;
  const p=source.collection==='theory'?Number(source.point):null,topic=data.topics[p],extra=data.supplements[lesson.id];
  if(!topic&&!extra)return null;
  const key=PREFIX+(topic?'point-'+p:lesson.id),tasks=topic?topic.tasks:[extra];
  const shell=el('section',undefined,{class:'ep-panel',id:'early-practice','aria-label':'Пошаговая самостоятельная тренировка'});
  const featuredIndex=feature?tasks.findIndex(t=>t.scene==='cube-six'):-1;
  const featured=featuredIndex>=0;
  if(featured){
   shell.className='ep-feature';
   shell.id='cube-practice';
   shell.setAttribute('aria-label','Построение сечения куба');
  }else shell.append(el('h2',topic?'Закрепи пункт '+p:'Пошаговая мастерская к задаче №'+source.exercise),el('p',topic?'Новые авторские задачи. Решай по одному действию.':'Дополнительная тренировка по условию или его числовому частному случаю.',{class:'ep-note'}));
  let rule=null;if(topic&&!featured){rule=el('details',undefined,{class:'ep-rule'});rule.append(el('summary','Короткое правило (опора)'),el('p',topic.rule));shell.append(rule);rule.addEventListener('toggle',()=>{if(rule.open&&current&&!current.rows[current.index].done){current.rows[current.index].reference=true;save();}});}
  const switcher=el('nav',undefined,{class:'ep-switch','aria-label':'Выбор упражнения'}),body=el('div',undefined,{class:'ep-body'});if(!featured)shell.append(switcher);shell.append(body);
  const savedIndex=Number(read(key+':last'));
  let active=featured?featuredIndex:Number.isInteger(savedIndex)&&tasks[savedIndex]?savedIndex:0,current;
  function save(){write(key+':last',String(active));write(key+':'+active,JSON.stringify(current));if(!storageOK){let note=shell.querySelector('.ep-storage');if(!note){note=el('p','Сохранение в браузере недоступно. Результат останется только в этой открытой странице.',{class:'ep-note ep-storage'});shell.append(note);}}}
  function updateSwitcher(){
   if(featured)return;
   switcher.replaceChildren();
   tasks.forEach((t,i)=>{const state=get(key+':'+i,t),suffix=allDone(state)?' · '+statusOf(state):'';switcher.append(button((i+1)+'. '+t.title+suffix,()=>{active=i;write(key+':last',String(i));draw();},{'aria-pressed':String(active===i)}));});
  }
  function draw(){
   const task=tasks[active];current=get(key+':'+active,task);updateSwitcher();body.replaceChildren();
   const row=current.rows[current.index],step=task.steps[current.index];if(rule?.open&&!row.done){row.reference=true;save();}
   if(!featured)body.append(el('h3',task.title),el('p',task.given,{class:'ep-given'}));
   if(!featured&&current.index>0){
    const recap=el('details',undefined,{class:'ep-rule'});
    recap.append(el('summary','Что уже известно из решения'));
    for(const item of task.steps.slice(0,current.index))recap.append(el('p',item.why));
    body.append(recap);
   }
   const progress=el('div',undefined,{class:'ep-progress','aria-label':'Прогресс по шагам'});
   task.steps.forEach((s,i)=>{const r=current.rows[i],b=button(String(i+1),()=>{current.index=i;save();draw();},{'aria-label':'Шаг '+(i+1)+(r.done?' выполнен':''),'aria-current':i===current.index?'step':'false'});b.disabled=i>0&&!current.rows[i-1].done;b.dataset.outcome=r.outcome;progress.append(b);});body.append(progress);
   const taskGrid=el('div',undefined,{class:'ep-grid'}),control=el('div',undefined,{class:'ep-control'});
   if(featured){
    const text=el('div',undefined,{class:'ep-heading'});
    text.append(el('p','Пункт 14   /   Сечения   ·   Шаг '+(current.index+1)+' из '+task.steps.length,{class:'ep-note'}),
     el('h2','Как получить шестиугольник в кубе?'),
     el('p','Отмеченные середины шести рёбер лежат в одной плоскости.'));
    taskGrid.append(text);
    control.append(el('label',row.done?'Твоя сторона сечения':current.index===0?'Выбери две отмеченные точки на нижней грани.':step.prompt,{for:'ep-answer',class:'ep-prompt'}));
   }else control.append(el('p','Шаг '+(current.index+1)+' из '+task.steps.length,{class:'ep-note'}),el('label',step.prompt,{for:'ep-answer',class:'ep-prompt'}));
   const form=el('form',undefined,{class:'ep-form'}),input=el('input',undefined,{id:'ep-answer',type:'text',autocomplete:'off',maxlength:'180',placeholder:step.kind==='number'?'Число, дробь или корень':'Обозначение или короткий ответ'});input.value=row.draft;input.readOnly=row.done;
   function choose(v){
    if(row.done)return;
    if(step.kind==='edge'&&row.selection.length===1&&!row.selection.includes(v))row.selection.push(v);
    else row.selection=[v];
    input.value=row.selection.join('');row.draft=input.value;fig.highlight(row.selection);feedback.textContent='';save();
   }
   const fig=renderScene(doc,task.scene,row.done?'':step.kind,choose,current.rows.filter(r=>r.done).length,task.marks,featured);
   if(fig){fig.highlight(row.done?[]:row.selection);taskGrid.append(fig.wrap);}
   if(featured){
    const choices=fig.wrap.querySelector('.ep-point-buttons');
    if(choices)control.append(choices);
    input.placeholder='Две точки';
   }
   const feedback=el('p',undefined,{class:'ep-feedback',role:'status','aria-live':'polite'});
   const hintBox=el('div',undefined,{class:'ep-hint'});const hint=button('Подсказка',()=>{row.hint=true;save();draw();});const reveal=button('Показать решение шага',()=>{row.hint=true;row.reveal=true;save();draw();});
   const check=el('button',featured?'Проверить':'Проверить шаг',{type:'submit',class:'early-primary'});check.disabled=row.done;
   const insert=el('div',undefined,{class:'ep-symbols','aria-label':'Математические символы'});
   function updateDraft(){row.draft=input.value;row.selection=[];fig?.highlight(row.selection);save();feedback.textContent='';}
   for(const token of (step.kind==='number'?['√','/','°']:['⊥','∥','₁','∠']))insert.append(button(token,()=>{if(row.done)return;const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;input.value=input.value.slice(0,start)+token+input.value.slice(end);input.setSelectionRange(start+token.length,start+token.length);updateDraft();input.focus();}));
   input.addEventListener('input',updateDraft);
   form.addEventListener('submit',event=>{event.preventDefault();if(row.done)return;row.draft=input.value;const result=classify(step,input.value,math);
    if(result.status==='correct'){row.done=true;row.outcome=row.hint||row.reveal||row.reference?'assisted':row.wrong?'corrected':'independent';save();draw();return;}
    if(result.status==='wrong'){
     row.wrong=Math.min(99,row.wrong+1);save();
     feedback.textContent='Пока не совпало. '+retryAdvice(task,current.index,input.value,math);
     if(row.wrong>=2&&!row.hint)feedback.textContent+=' Можно открыть подсказку к этому шагу.';
    }
    else feedback.textContent=result.message||'Проверь запись.';
    feedback.dataset.result='retry';
   });
   form.append(input);
   if(!row.done){
    if(!featured&&step.kind!=='point'&&step.kind!=='edge')form.append(insert);
    form.append(check,feedback);
   }
   control.append(form);
   if(row.done){const explain=el('div',undefined,{class:'ep-correct',role:'status'});explain.append(el('strong',current.repeat?'Верно — повторение':row.outcome==='independent'?'Верно — самостоятельно':row.outcome==='corrected'?'Верно — после исправления':'Верно — с опорой'),el('p',step.why));control.append(explain);}
   else {if(row.hint){hintBox.append(el('p',step.hint));if(!row.reveal)hintBox.append(reveal);}else hintBox.append(hint);if(row.reveal)hintBox.append(el('p','Объяснение: '+step.why),el('p','Теперь введи ответ сам: '+step.answers[0]));control.append(hintBox);}
   if(row.done&&current.index<task.steps.length-1)control.append(button('Следующее действие →',()=>{current.index++;save();draw();},{class:'early-primary'}));
   if(allDone(current)){
    const done=el('div',undefined,{class:'ep-complete',role:'status'});done.append(el('strong','Упражнение завершено: '+statusOf(current)));
    if(active<tasks.length-1)done.append(button('Следующее упражнение →',()=>{active++;write(key+':last',String(active));draw();},{class:'early-primary'}));
    const reset=button('Повторить с начала',()=>{const repeated=initial(task);repeated.repeat=true;memory.set(key+':'+active,repeated);current=repeated;save();draw();});
    done.append(reset);control.append(done);
   }
   if(featured){
    const more=button('Теория и примеры',feature.open,{class:'ep-to-lesson'});
    control.append(more);
    feature.update();
   }
   taskGrid.append(control);body.append(taskGrid);
   // Redraw replaces the previous focused button. Restore a useful, nearby
   // reading position without opening the on-screen keyboard automatically.
   if(body.isConnected&&featured&&!row.done&&!row.hint){
    const figure=taskGrid.querySelector('.ep-scene');
    figure.tabIndex=-1;figure.focus({preventScroll:true});figure.scrollIntoView?.({block:'nearest'});
   }else if(body.isConnected){
    const target=control.querySelector(row.done?'.ep-correct':row.hint?'.ep-hint':'.ep-prompt');
    if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView?.({block:'nearest'});}
   }
  }
  draw();return shell;
 }
 return {render,progress};
}
const api={normalize,classify,retryAdvice,initial,restore,statusOf,sceneFor,create};root.AtanasyanPractice=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
