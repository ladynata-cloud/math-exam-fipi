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
 return practicePairs[task.title]?.actions[index]||step.retry||step.hint;
}
function initial(task){return {index:0,repeat:false,rows:task.steps.map(()=>({draft:'',selection:[],wrong:0,checked:false,hint:false,reveal:false,reference:false,done:false,outcome:''}))};}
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
   row.checked=r.checked===true&&row.wrong>0&&!!row.draft.trim();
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
 tetra:{points:{A:[0,0,0],B:[2.3,0,0],C:[.46,2.4,0],D:[1.1,.7,2.3]},edges:['A B','B C','C A','A D','B D','C D'],faces:[['A','B','C'],['A','B','D'],['B','C','D'],['C','A','D']]},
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
 const sizes={'triangle-6-8':[1.8,2.4],'triangle-at-a30':[2.4,2.4/Math.sqrt(3)],'triangle-at-b30':[1.2,1.2*Math.sqrt(3)],'triangle-at-a60':[2.4/Math.sqrt(3),2.4],'triangle-three':[2,2.4],'triangle-7-24':[.7,2.4]};
 if(Object.hasOwn(sizes,name)){
  const [h,b]=sizes[name];
  return {...scenes.triangle,points:{A:[0,0,h],H:[0,0,0],B:[b,0,0]},perpendicularLine:name==='triangle-three'||name==='triangle-7-24'};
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
  return {...base,points,labelOffsets:{M1:[-29,3],M2:[7,15],M3:[8,-7],M4:[11,-28],D:[-23,-13]},edges:[...base.edges,'M1 M2','M2 M3','M3 M4','M4 M1'],section:['M1','M2','M3','M4'],special:['M1 M2','M2 M3','M3 M4','M4 M1']};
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
 svg.setAttribute('viewBox','0 0 320 242');svg.setAttribute('role','img');const description=name.startsWith('cube')?'Параллелепипед. Нижняя грань ABCD, верхняя A₁B₁C₁D₁. Соответствующие вершины соединены боковыми рёбрами.':
  name.startsWith('tetra')?'Тетраэдр ABCD. Вершина D соединена с A, B и C.':'Треугольник AHB с прямым углом при H.';
 const detail={
  'cube-mid':'Соединены середины боковых рёбер.',
  'cube-six':'M, N, P, Q, R и S лежат на BC, CD, DD₁, D₁A₁, A₁B₁ и BB₁ соответственно.',
  'cube-diagonal':'Проведена диагональ AD₁.',
  'cube-dihedral':'Проведена диагональ BC₁.',
  'tetra-mid':'Соединены середины M, N, P рёбер DA, DB, DC.',
  'tetra-bm-bn':'M лежит на BD, N на BC. Проведён отрезок MN.'
 }[name];
 svg.setAttribute('aria-label',description+(detail?' '+detail:'')+(data.perpendicularLine?' Через B проходит прямая l.':''));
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
   name.startsWith('tetra')?{C:[-18,0],P:[-17,4],M:name==='tetra-bm-bn'?[8,-7]:[-22,-4],N:name==='tetra-bm-bn'?[-20,15]:[7,-8]}:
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
// One optional transfer per exercise. Keep the original conditions, keys and grades separate.
const practicePairs={
 "Читаем куб": {
  check:"Проверь, что у концов одна буква, а индекс есть только у верхнего конца.",
  actions:{},
  prompt:"Куб ABCDA₁B₁C₁D₁. Укажи боковое ребро с нижним концом C.",
  answers:["CC1", "C1C"], kind:"word", scene:"cube",
  hint:"Проследи, куда переходит C при переносе основания вверх. У верхней вершины та же буква с индексом.",
  why:"Нижняя точка C соответствует верхней C₁. Их соединяет ребро CC₁."
 },
 "Тело и граница": {
  check:"Перечисли три грани, содержащие найденную вершину. Среди них не должно быть выбранного основания.",
  actions:{"0": "Перечисли все вершины тетраэдра и вычеркни те, которыми задана плоскость."},
  prompt:"В тетраэдре ABCD за основание выбрали грань ACD. Какая вершина осталась вне этой грани?",
  answers:["B"], kind:"word", scene:"tetra",
  hint:"Вычеркни из списка всех вершин три буквы основания.",
  why:"В плоскости основания лежат A, C и D. Вне неё остаётся B."
 },
 "От точек к прямой": {
  check:"Выбери ещё одну точку на своей прямой. Какая аксиома гарантирует её принадлежность плоскости?",
  actions:{"1": "В ответе нужны две разные буквы. Обе должны обозначать точки основания из вопроса."},
  prompt:"В кубе плоскость проходит через D и D₁. Какую прямую она содержит целиком?",
  answers:["DD1", "D1D"], kind:"word", scene:"cube",
  hint:"Вспомни аксиому о двух точках одной прямой, лежащих в плоскости.",
  why:"В плоскости есть две различные точки D и D₁, поэтому вся прямая DD₁ принадлежит плоскости."
 },
 "Общая линия двух плоскостей": {
  check:"Назови по одной точке каждой плоскости вне найденной линии, чтобы исключить совпадение плоскостей.",
  actions:{"0": "Выпиши вершины каждой грани отдельно. Подчеркни совпавшие буквы."},
  prompt:"Найди общую прямую плоскостей (ACD) и (DCC₁) куба.",
  answers:["CD", "DC"], kind:"word", scene:"cube",
  hint:"Найди две точки, принадлежащие обеим граням. Соедини их.",
  why:"На основании и боковой грани лежат точки C и D. Разные плоскости пересекаются по CD."
 },
 "Прямая и внешняя точка": {
  check:"Составь из заданных точек название грани и сравни со своей буквой.",
  actions:{"0": "Три точки должны задать и прямую, и точку вне неё. Проверь, сколько точек прямой уже взято.", "1": "Попробуй сдвинуть плоскость вокруг прямой, сохранив в ней также внешнюю точку. Сверь с аксиомой А1."},
  prompt:"Тетраэдр ABCD. Какая вершина не лежит в плоскости, проведённой через ребро AB и точку D?",
  answers:["C"], kind:"word", scene:"tetra",
  hint:"Выдели грань, у которой одна из сторон AB, а третья вершина D.",
  why:"Прямая AB и внешняя точка D определяют плоскость (ABD). Четвёртая вершина C ей не принадлежит."
 },
 "Две пересекающиеся прямые": {
  check:"Проверь, задают ли твои три точки обе пересекающиеся прямые, и не лежат ли они на одной прямой.",
  actions:{"0": "Сопоставь обозначения прямых. Выпиши только повторяющуюся букву.", "1": "Для плоскости нужны три буквы. Сохрани указанный в вопросе порядок и не дублируй общую точку."},
  prompt:"Назови плоскость, определяемую пересекающимися прямыми DC и CC₁ куба. Запиши три вершины из условия в скобках.",
  answers:["(DCC1)"], kind:"word", scene:"cube",
  hint:"Найди общую точку и добавь к ней по одной другой точке с каждой прямой.",
  why:"Прямые встречаются в C. Вместе с D и C₁ эта точка определяет (DCC₁)."
 },
 "Пересечение плоскостей без догадок": {
  check:"Попробуй получить ту же линию, сравнив направление средней линии MN треугольника BCD с направлениями сторон грани ACD.",
  actions:{"2": "Продли обе прямые из B через середины до вершин. Сверь полученную грань с первой плоскостью."},
  prompt:"В тетраэдре ABCD точки M и N — середины BD и BC. Найди прямую пересечения плоскостей (ACD) и (BMN). Назови её по двум вершинам.",
  answers:["CD", "DC"], kind:"word", scene:"tetra-bm-bn",
  hint:"Продолжи BM и BN до вершин тетраэдра. Какие из этих вершин принадлежат и другой плоскости?",
  why:"Прямые BM и BN содержат D и C. Обе точки есть и в (ACD), поэтому линия пересечения — CD."
 },
 "Найди параллельное направление": {
  check:"Пройди от выбранного ребра к нижнему основанию. Как оно направлено относительно AD?",
  actions:{"0": "Спустись на нижнее основание. Из двух рёбер через D исключи то, которое пересекает AB.", "1": "Если бы таких прямых было две, в какой плоскости они обе лежали бы? Примени аксиому параллельных на плоскости."},
  prompt:"В кубе какое ребро верхнего основания параллельно AD и выходит из B₁?",
  answers:["B1C1", "C1B1"], kind:"word", scene:"cube",
  hint:"Перенеси AD сначала на противоположную сторону квадрата, затем вверх.",
  why:"В основании AD параллельно BC. Над BC лежит параллельное ему B₁C₁."
 },
 "Не пересекаются, но не параллельны": {
  check:"Проверь, можно ли провести через обе прямые диагональное сечение куба.",
  actions:{"0": "Зафиксируй плоскость по первой прямой и одной точке второй. Проверь, попадает ли туда второй конец.", "1": "Сначала исключи пересечение и параллельность. Вспомни третий случай для двух прямых в пространстве."},
  prompt:"В кубе лежат ли AB и C₁D₁ в одной плоскости? Введи да или нет.",
  answers:["да"], kind:"word", scene:"cube",
  hint:"Перенеси AB на противоположную сторону основания и сравни направление с указанным верхним ребром.",
  why:"AB ∥ CD и CD ∥ C₁D₁. Параллельные прямые лежат в одной плоскости. Ответ — да."
 },
 "Цепочка параллельностей": {
  check:"Нарисуй боковую грань над BC и проверь, какие её стороны имеют одно направление с AD.",
  actions:{"0": "Подчеркни ребро, участвующее в обеих записях параллельности. Проверь, что у выбранного ребра обе вершины верхние.", "1": "Измени мысленно ракурс и проверь, какое из двух обоснований останется строгим."},
  prompt:"В кубе AD ∥ BC, а BC ∥ B₁C₁. Укажи верхнее ребро, связанное этой цепочкой с AD.",
  answers:["B1C1", "C1B1"], kind:"word", scene:"cube",
  hint:"Пройди от AD по двум связям через общую прямую BC.",
  why:"Две различные прямые, параллельные BC, параллельны друг другу. Цепочка приводит к B₁C₁."
 },
 "Параллельная прямая пересекает основание": {
  check:"Мысленно опусти найденную точку на нижнюю грань вдоль бокового ребра. Сверь нижний конец с условием.",
  actions:{"0": "У бокового ребра выбери конец, который входит в обозначение плоскости.", "1": "Проверь, что стало бы со всей прямой, если бы она имела ещё одну точку в плоскости."},
  prompt:"В кубе AA₁ и DD₁ параллельны, AA₁ пересекает верхнее основание. Назови точку пересечения DD₁ с этим основанием.",
  answers:["D1"], kind:"word", scene:"cube",
  hint:"Смотри на конец ребра в той же плоскости, где лежит A₁.",
  why:"DD₁ пересекает плоскость верхнего основания в D₁."
 },
 "Признак параллельности": {
  check:"Продолжи выбранное ребро в обе стороны. Оно должно остаться в верхней плоскости и сохранить направление BC.",
  actions:{"0": "Из двух рёбер основания через A выбери то, которое идёт вдоль верхнего ребра.", "1": "Проверь оба условия признака, включая положение верхней прямой относительно плоскости."},
  prompt:"В кубе найди на верхнем основании ребро из D₁, параллельное BC. Оно поможет доказать параллельность BC верхней грани.",
  answers:["D1A1", "A1D1"], kind:"word", scene:"cube",
  hint:"Проведи из D₁ ребро вдоль AD. Это направление совпадает с направлением искомой прямой.",
  why:"AD ∥ BC. Сторона над AD — A₁D₁. Она лежит в верхней плоскости, а BC — вне неё."
 },
 "Проверь исключение": {
  check:"Посмотри на куб сбоку. Могло бы продолжение ребра встретить основание при таком направлении?",
  actions:{"0": "Проверь наличие общей точки у прямой и плоскости, прежде чем сравнивать направления.", "1": "Возьми любые две точки прямой из обозначения плоскости и примени аксиому А2."},
  prompt:"В кубе верхнее ребро A₁B₁ параллельно AB. Параллельна ли прямая A₁B₁ плоскости основания ABC? Введи да или нет.",
  answers:["да"], kind:"word", scene:"cube",
  hint:"Кроме совпадения направлений проверь, лежит ли вся прямая в основании или проходит вне него.",
  why:"A₁B₁ проходит вне (ABC) и параллельна лежащей там AB. Значит, да."
 },
 "Пропорция в пространственном чертеже": {
  check:"Вычти найденную длину из 24. Отношение найденной длины к разности должно быть 3 к 5.",
  actions:{"2": "Продли обе стороны меньшего треугольника от общей вершины до концов длинного параллельного отрезка."},
  prompt:"A лежит в плоскости α, B вне неё, C внутри отрезка AB. Через B и C проведены параллельные прямые, пересекающие α в B₁ и C₁. Точки A, B и B₁ не лежат на одной прямой. AC : CB = 3 : 5, BB₁ = 24. Найди CC₁.",
  answers:["9"], kind:"number", scene:"",
  hint:"Сопоставь AC всему AB. Во столько же раз CC₁ меньше BB₁.",
  why:"По подобию треугольников ACC₁ и ABB₁ отношение длин равно 3/8. Отсюда CC₁ = 24 · 3/8 = 9."
 },
 "Докажи скрещивание": {
  check:"У пары скрещивающихся рёбер четыре разные вершины. Проверь их количество.",
  actions:{"0": "Сохрани обе точки прямой и добавь названную внешнюю точку.", "1": "Выдели грань из предыдущего шага. Сколько вершин у тетраэдра вне неё?", "2": "Если предположить пересечение или параллельность, что получим о плоскости через обе прямые?"},
  prompt:"В тетраэдре ABCD назови ребро, скрещивающееся с AC.",
  answers:["BD", "DB"], kind:"word", scene:"tetra",
  hint:"Исключи все рёбра, у которых общий конец с AC.",
  why:"Остаётся BD. Если бы AC и BD лежали в одной плоскости, она содержала бы все четыре вершины тетраэдра."
 },
 "Плоскость через ребро": {
  check:"Проверь, что проведённая плоскость совпадает с боковой гранью через BC и содержит выбранное ребро.",
  actions:{"0": "Посмотри, с какой верхней вершиной соединяется A боковым ребром.", "1": "Укажи три точки двух пересекающихся рёбер. Проверь, к какой букве относится индекс."},
  prompt:"В кубе через ребро BC проведи плоскость параллельно AA₁. Какое вертикальное ребро из C лежит в этой плоскости?",
  answers:["CC1", "C1C"], kind:"word", scene:"cube",
  hint:"Через C проведи прямую того же направления, что и AA₁.",
  why:"Ребро CC₁ проходит через C и параллельно AA₁. Искомая плоскость содержит BC и CC₁."
 },
 "Перенос луча": {
  check:"У первой буквы ответа проверь начало луча. Затем сравни направление движения по нижнему и верхнему основаниям.",
  actions:{"0": "Запиши D первой буквой. Дальше двигайся по основанию в ту же сторону, что и при движении от A к B.", "1": "Поставь начало в A. Проверь направление стрелки, параллельности прямых для лучей недостаточно."},
  prompt:"Перенеси луч AD в точку B₁ куба. Назови сонаправленный луч, записав его начало первым.",
  answers:["B1C1"], kind:"word", scene:"cube",
  hint:"Сравни направления из A к D и из B к C. Сдвинь второй луч на верхнее основание.",
  why:"AD и BC сонаправлены, поэтому из B₁ луч направлен к C₁. Это B₁C₁."
 },
 "Равные углы": {
  check:"Перенеси оба луча обратно без поворота. Сравни полученный угол с исходным.",
  actions:{"0": "Нарисуй основание отдельно. Определи вид угла в вершине A и переведи его в градусы.", "1": "Сравни стороны нового угла со сторонами предыдущего. Проверь, не развернулся ли один луч в обратную сторону."},
  prompt:"Два луча образуют угол 72°. Оба перенесли параллельно самим себе с сохранением направлений к общей новой вершине. Чему равен угол в градусах?",
  answers:["72", "72°"], kind:"number", scene:"",
  hint:"Проследи, изменил ли направление хотя бы один луч. Не заменяй луч противоположным.",
  why:"Углы с соответственно сонаправленными сторонами равны. Получаем 72°."
 },
 "Перенос к вершине": {
  check:"Проверь, что обе сравниваемые прямые после переноса лежат в одной грани и пересекаются в D.",
  actions:{"0": "Из рёбер через A исключи оба ребра основания. Сопоставь оставшееся с направлением CC₁.", "1": "Выдели переднюю грань куба. Между какими сторонами этой грани измеряется угол?"},
  prompt:"Для определения угла между DC и BB₁ в кубе перенеси BB₁ к D. Назови нужное ребро из D.",
  answers:["DD1", "D1D"], kind:"word", scene:"cube",
  hint:"Ищи через D направление бокового ребра, пересекающее DC.",
  why:"Из D вдоль BB₁ идёт DD₁. Поэтому угол можно измерять в одной боковой грани."
 },
 "Выбираем меньший угол": {
  check:"Сложи свой угол с заданным. Должен получиться развёрнутый угол.",
  actions:{},
  prompt:"После переноса одна пара лучей образует 118°. Найди меньший угол между прямыми в градусах.",
  answers:["62", "62°"], kind:"number", scene:"",
  hint:"У прямых есть и смежный угол. Сравни оба с прямым углом.",
  why:"180° − 118° = 62°. Этот угол острый, значит, именно он задаёт угол между прямыми."
 },
 "Угол, которого не видно на рисунке": {
  check:"Сравни направления найденного ребра и BB₁ на передней грани. Затем отметь общую точку с диагональю.",
  actions:{"0": "Ищи сторону основания через A, которая идёт от передней грани к задней.", "1": "У выбранных прямых общий конец. Запиши его один раз и добавь два других конца с нужными индексами."},
  prompt:"В кубе нужно найти угол между AD₁ и BB₁. Замени BB₁ параллельным ребром через A. Назови его.",
  answers:["AA1", "A1A"], kind:"word", scene:"cube-diagonal",
  hint:"Через A проведи прямую в направлении от нижнего основания к верхнему. Проверь, что она лежит в грани с данной диагональю.",
  why:"AA₁ параллельно BB₁. Теперь угол можно искать в грани ADD₁A₁ между AA₁ и AD₁."
 },
 "Два направления": {
  check:"Проверь обе буквы выбранного ребра. Какое ребро получится, если убрать индексы?",
  actions:{"0": "Проверь сразу два условия. Оба конца должны быть наверху, один из них над A.", "1": "Не повторяй найденное ребро. Отложи из той же вершины направление второго ребра основания.", "2": "Проверь, сколько пар соответствующих направлений ты сопоставил и пересекаются ли прямые в каждом основании."},
  prompt:"В кубе для сравнения оснований уже взяли AB и A₁B₁. Какая прямая верхнего основания соответствует BC и пересекает A₁B₁ в B₁?",
  answers:["B1C1", "C1B1"], kind:"word", scene:"cube",
  hint:"Второе направление должно пересекать первое. Найди верхнее ребро над BC.",
  why:"Над BC находится B₁C₁. Оно пересекает A₁B₁, поэтому получены две пары пересекающихся прямых."
 },
 "Почему одного направления мало": {
  check:"Проверь, хватило бы рассмотреть только одну группу параллельных рёбер. Чем помогает вторая группа?",
  actions:{"0": "Отметь вершины, встречающиеся в обеих записях. Через две отмеченные точки проведи прямую.", "1": "Проверь свой вывод на этих двух плоскостях. Что показывает найденная общая прямая?"},
  prompt:"В кубе основания содержат пары параллельных прямых AB и A₁B₁, BC и B₁C₁. Достаточно ли этих двух пар для признака параллельности плоскостей? Введи да или нет.",
  answers:["да"], kind:"word", scene:"cube",
  hint:"Проверь, пересекаются ли взятые прямые внутри каждого основания.",
  why:"Внизу они пересекаются в B, вверху в B₁. Каждая пара соответствующих прямых параллельна, поэтому да."
 },
 "Следы на боковой грани": {
  check:"Опусти обе вершины найденного отрезка на нижнюю грань. Сравни с нижним следом.",
  actions:{"0": "Оставь у боковой грани только вершины с индексами и соедини их.", "1": "На этой же грани найди вершины без индексов. Не переходи на противоположную грань.", "2": "Предположи, что следы пересеклись. Каким двум плоскостям тогда принадлежала бы общая точка?"},
  prompt:"В кубе плоскость грани ADD₁A₁ пересекает два основания. Назови след на верхнем основании.",
  answers:["A1D1", "D1A1"], kind:"word", scene:"cube",
  hint:"Найди обе верхние вершины данной боковой грани.",
  why:"Верхнее основание и указанная грань имеют общие вершины A₁ и D₁. Их общий след — A₁D₁."
 },
 "Равные отрезки": {
  check:"Попробуй построить два разных по длине отрезка. Проверь, сохранятся ли обе пары параллельных сторон.",
  actions:{"0": "Построй сечение через обе прямые и сравни длины противоположных сторон.", "1": "Отметь отдельно направления секущих и направления следов плоскостей. Не добавляй прямой угол без основания."},
  prompt:"Параллельные прямые AA₁ и BB₁ отсекаются двумя параллельными плоскостями. Расстояние вдоль AA₁ между плоскостями равно 11. Найди длину BB₁ между ними.",
  answers:["11"], kind:"number", scene:"",
  hint:"Проведи через прямые одну плоскость и сравни противоположные стороны получившегося четырёхугольника.",
  why:"Линии пересечения плоскостей параллельны. Получился параллелограмм, значит, BB₁ = AA₁ = 11."
 },
 "Параллельное сечение и его площадь": {
  check:"Раздели площадь сечения на 75 и извлеки корень. Полученный коэффициент сравни с отношением рёбер.",
  actions:{"0": "Выдели грань, где лежат обе точки. Сравни отрезок с третьей стороной этого треугольника.", "1": "Замени вторую точку предыдущего отрезка на P. Определи новую грань и её основание.", "2": "Укажи в каждой плоскости по две пересекающиеся прямые. Сопоставь их направления попарно."},
  prompt:"Плоскость параллельно основанию тетраэдра отсекает у вершины подобный тетраэдр. Его боковое ребро составляет 3/5 соответствующего исходного ребра. Площадь основания 75. Найди площадь сечения.",
  answers:["27"], kind:"number", scene:"",
  hint:"Сравни площади подобных треугольников. В каком отношении находятся и основания, и соответствующие высоты?",
  why:"Площадь меняется в (3/5)² раза. Сечение имеет площадь 75 · 9/25 = 27."
 },
 "Противоположные рёбра": {
  check:"Проверь, что выбранная пара рёбер не содержится ни в одной общей грани.",
  actions:{"0": "Перечисли рёбра, у которых нет общего конца с данным. Проверь обе буквы."},
  prompt:"Укажи в тетраэдре ребро, противоположное AD.",
  answers:["BC", "CB"], kind:"word", scene:"tetra",
  hint:"У противоположных рёбер нет общей вершины. Какие две буквы остались?",
  why:"Если исключить вершины A и D, остаются B и C. Искомое ребро BC."
 },
 "Грань и вершина": {
  check:"Составь список рёбер каждой грани. В обоих списках должна остаться одна общая пара вершин.",
  actions:{"0": "Укажи только вершины выбранной грани. Четвёртая буква в названии грани лишняя.", "1": "Сравни два названия граней и убери из каждого букву, которой нет во втором."},
  prompt:"Укажи общую сторону граней DAC и DBC тетраэдра.",
  answers:["CD", "DC"], kind:"word", scene:"tetra",
  hint:"Сравни две тройки букв. Найди две вершины, встречающиеся в обеих.",
  why:"Общими являются D и C, поэтому грани пересекаются по CD."
 },
 "Не путай диагонали": {
  check:"Проекция пространственной диагонали на основание должна быть диагональю основания. Проверь это.",
  actions:{"1": "Разбей диагональ на две части в центре куба. Какая доля всей длины нужна?"},
  prompt:"Из B проведи пространственную диагональ куба. Назови её вторую вершину.",
  answers:["D1"], kind:"word", scene:"cube",
  hint:"Перейди на верхнюю грань и найди вершину, не лежащую ни на одной из трёх граней через B.",
  why:"В основании против B лежит D. Над D находится D₁, поэтому пространственная диагональ из B ведёт к D₁."
 },
 "Читаем противоположные грани": {
  check:"Сверь направление своего ребра с параллельными боковыми рёбрами через B и C.",
  actions:{"0": "Ищи сторону напротив AB в квадрате основания. Индексов у её концов нет.", "1": "Подбери на каждой грани по два пересекающихся ребра. Сопоставь их с рёбрами второй грани."},
  prompt:"У параллелепипеда на грани BCC₁B₁ возьми ребро BB₁. Назови параллельное ему ребро противоположной грани, выходящее из A.",
  answers:["AA1", "A1A"], kind:"word", scene:"cube",
  hint:"На противоположной грани оставь направление от нижнего основания к верхнему.",
  why:"Противоположная грань ADD₁A₁ содержит выходящее из A боковое ребро AA₁."
 },
 "Треугольное сечение": {
  check:"Сравни длину NP с длиной выбранного ребра. Должно выполняться свойство средней линии.",
  actions:{"0": "Запиши рёбра, на которых лежат M и N. Собери их вершины без повторов.", "1": "Отметь середины двух сторон грани. Сравни их соединение со стороной напротив общей вершины.", "2": "Пройди весь замкнутый контур через три отмеченные точки, считая отрезки, а не все рёбра тела."},
  prompt:"M, N, P — середины DA, DB, DC тетраэдра. Какому ребру основания параллельна сторона NP сечения?",
  answers:["BC", "CB"], kind:"word", scene:"tetra-mid",
  hint:"Выдели треугольник, содержащий обе середины N и P. Какова его третья сторона?",
  why:"В треугольнике DBC отрезок NP соединяет середины DB и DC. Это средняя линия, она параллельна BC."
 },
 "Сечение по параллельным граням": {
  check:"Извлеки корень из площади. Сравни полученную сторону с шириной боковой грани.",
  actions:{"0": "Посмотри на куб сверху. Сколько отдельных точек дадут проекции нужных рёбер?", "1": "На боковой грани сравни отрезок через середины двух боковых сторон с нижним краем этой грани."},
  prompt:"Куб с ребром 9 пересечён плоскостью через середины четырёх боковых рёбер. Найди площадь сечения.",
  answers:["81"], kind:"number", scene:"cube-mid",
  hint:"Сравни сечение с квадратом основания. Проверь, изменилась ли длина стороны.",
  why:"Сечение параллельно основанию и равно ему. Площадь равна 9² = 81."
 },
 "Построй шестистороннее сечение": {
  check:"Удвой найденную сторону. Сравни её с диагональю квадратной грани исходного куба.",
  actions:{"0": "Оставь на рисунке нижний квадрат и найди две отмеченные точки его сторон.", "1": "Отметь четыре ребра задней грани. Кроме уже использованного, какое несёт отмеченную середину?", "2": "Проследи по левой грани путь от вертикального ребра к верхнему. Не переходи через внутренность куба.", "3": "Рассмотри только верхний квадрат. Какие его две стороны содержат отмеченные точки?", "4": "Из точки на верхней стороне передней грани двигайся к отмеченной середине её боковой стороны.", "5": "У каждой вершины замкнутого сечения должно быть две стороны. Найди две вершины, где пока только по одной."},
  prompt:"У куба ребро 8. Сечение проходит через середины рёбер BC, CD, DD₁, D₁A₁, A₁B₁ и BB₁. Найди длину стороны сечения, соединяющей середины двух соседних рёбер одной грани.",
  answers:["4√2"], kind:"number", scene:"cube-six",
  hint:"Найди на одной грани прямоугольный треугольник с катетами, равными половине ребра.",
  why:"Катеты равны 4. Сторона сечения — гипотенуза длиной √(4² + 4²) = 4√2."
 },
 "Перпендикулярные скрещивающиеся": {
  check:"Убедись, что выбранное ребро не лежит в основании и пересекает AD.",
  actions:{"0": "Поставь начало на нижней грани в A и сохрани направление к верхней грани.", "1": "Найди пару соседних рёбер с общей вершиной, сохранив оба заданных направления."},
  prompt:"В кубе нужно показать, что прямые AD и CC₁ перпендикулярны. Какое ребро из D заменит CC₁ при переносе?",
  answers:["DD1", "D1D"], kind:"word", scene:"cube",
  hint:"Проведи из D сторону боковой грани в направлении CC₁.",
  why:"DD₁ параллельно CC₁. Угол между AD и DD₁ прямой, это даёт нужное сравнение."
 },
 "Лемма о переносе": {
  check:"Перенеси DC в точку B и проверь, служит ли полученный угол углом квадрата.",
  actions:{"0": "Ищи на нижней грани сторону через D, противоположную данной стороне.", "1": "Проверь, меняется ли угол направлений при параллельном переносе одной прямой."},
  prompt:"AB ⊥ BB₁ и DC ∥ AB в кубе. Перпендикулярны ли DC и BB₁ как прямые в пространстве? Введи да или нет.",
  answers:["да"], kind:"word", scene:"cube",
  hint:"Замени DC параллельной ей прямой через B и сравни направления.",
  why:"Угол между DC и BB₁ равен углу между AB и BB₁, то есть 90°. Ответ — да."
 },
 "Перенос нормали": {
  check:"Проверь, лежит ли точка в основании и перпендикулярен ли ведущий к ней отрезок двум пересекающимся сторонам.",
  actions:{"0": "Проверь, параллельна ли выбранная прямая известной нормали. Примени теорему о переносе перпендикуляра.", "1": "Назови одну вершину, в которой заканчивается боковое ребро на нижней грани."},
  prompt:"В кубе AA₁ ⊥ (ABC), DD₁ ∥ AA₁. Укажи основание перпендикуляра из D₁ на (ABC).",
  answers:["D"], kind:"word", scene:"cube",
  hint:"Проследи из D₁ направление прямой, перпендикулярной основанию.",
  why:"Прямая DD₁ параллельна нормали AA₁. Она перпендикулярна основанию и встречает его в D."
 },
 "Две нормали": {
  check:"Представь встречу этих прямых. Сколько перпендикуляров к плоскости прошло бы через одну точку?",
  actions:{"0": "Представь обе прямые как перпендикуляры к основанию через разные точки. Сравни их направления.", "1": "Убедись, что диагональ лежит в основании и проходит через основание перпендикуляра."},
  prompt:"Из двух различных точек плоскости восстановили перпендикуляры к ней. Сколько общих точек у этих двух прямых?",
  answers:["0"], kind:"number", scene:"",
  hint:"Сравни направления двух нормалей к одной плоскости. Могут ли они совпасть при разных основаниях?",
  why:"Обе нормали параллельны и различны. Они не пересекаются, поэтому общих точек 0."
 },
 "Найдём второе направление": {
  check:"Проверь, что твоя прямая не совпадает с BC и лежит в основании.",
  actions:{"0": "Оставь два ребра нижней грани через A. Одно уже участвовало в проверке.", "1": "Слева запиши проверенную прямую, затем знак отношения, справа обозначь плоскость тремя точками в скобках."},
  prompt:"В кубе для доказательства CC₁ ⊥ (ABC) уже установлено CC₁ ⊥ BC. Назови второе ребро основания через C для применения признака.",
  answers:["CD", "DC"], kind:"word", scene:"cube",
  hint:"Выбери в основании прямую, пересекающую BC в C и отличную от BC.",
  why:"Рёбра BC и CD пересекаются в C. Из прямого угла между CD и CC₁ получаем второе условие признака."
 },
 "Ложное доказательство": {
  check:"Отметь прямой угол между двумя проверяемыми рёбрами основания. Получились ли разные направления?",
  actions:{"0": "Перед применением признака проверь взаимное положение двух прямых в плоскости.", "1": "На нижней грани поверни от исходного ребра к соседней стороне с общей вершиной A."},
  prompt:"Прямая перпендикулярна AD и BC куба. Какое ещё ребро из B в основании нужно проверить, чтобы получить два пересекающихся направления?",
  answers:["AB", "BA"], kind:"word", scene:"cube",
  hint:"AD и BC задают одно направление. Возьми через B сторону, отличную от BC.",
  why:"Через B в основании идут BC и BA. Вторая проверка нужна для BA, поскольку она пересекает BC."
 },
 "Перпендикуляр через вершину": {
  check:"От найденной точки поднимись на верхнюю грань по нормали. Сравни конечную вершину с данной.",
  actions:{"0": "Исключи два ребра верхней грани через заданную точку. Проследи направление к нижней грани.", "1": "Рассмотри две возможные нормали к основанию. Могут ли разные нормали иметь общую точку?"},
  prompt:"В кубе проведи из C₁ перпендикуляр к основанию ABCD. Назови его нижний конец.",
  answers:["C"], kind:"word", scene:"cube",
  hint:"Найди точку основания, лежащую на том же боковом ребре, что и C₁.",
  why:"Боковые рёбра перпендикулярны основанию. Ребро C₁C оканчивается в точке C."
 },
 "Точка в плоскости": {
  check:"Опусти выбранную вершину вертикально на нижнюю грань. Где окажется её проекция?",
  actions:{"0": "Укажи две вершины одного бокового ребра, одна из них должна совпасть с данной точкой.", "1": "Применима ли теорема о числе нормалей, если их общая точка находится на самой плоскости?"},
  prompt:"Через вершину A основания куба проведи перпендикуляр к основанию. Назови вторую вершину куба на этой прямой.",
  answers:["A1"], kind:"word", scene:"cube",
  hint:"Из трёх рёбер при A исключи два, лежащих в основании.",
  why:"Остаётся боковое ребро AA₁. Оно идёт от A к вершине A₁."
 },
 "Сначала плоскость, затем расстояние": {
  check:"Проверь по теореме Пифагора, восстановится ли BD по AB и найденной высоте.",
  actions:{"0": "Найди две пересекающиеся прямые, перпендикулярные AD. Собери три точки, задающие их плоскость."},
  prompt:"В тетраэдре ABCD отрезок AD перпендикулярен AB и AC. Известно AB = 9, BD = 15. Найди расстояние от D до плоскости ABC.",
  answers:["12"], kind:"number", scene:"",
  hint:"Сначала обоснуй, почему AD — высота. Затем используй прямоугольный треугольник ABD.",
  why:"По признаку AD перпендикулярен (ABC). В треугольнике ABD получаем AD = √(15² − 9²) = 12."
 },
 "Треугольник AHB": {
  check:"Сравни квадрат результата с суммой квадратов катетов, а длину — с каждым катетом.",
  actions:{},
  prompt:"AH перпендикулярен плоскости, H и B лежат в ней. AH = 9, HB = 12. Найди AB.",
  answers:["15"], kind:"number", scene:"triangle-6-8",
  hint:"Найди вершину прямого угла. Выясни, какой отрезок лежит напротив него.",
  why:"AH ⊥ HB, поэтому AB = √(9² + 12²) = 15."
 },
 "Наклонная и перпендикуляр": {
  check:"Проверь, что найденное расстояние меньше 25, а сумма его квадрата и квадрата проекции равна квадрату наклонной.",
  actions:{"1": "Подставь вместо C обозначение той же точки из условия. Какой из данных отрезков получился?"},
  prompt:"Из A к плоскости проведены перпендикуляр AH и наклонная AB. Известно AB = 25 и HB = 7. Найди расстояние от A до плоскости.",
  answers:["24"], kind:"number", scene:"",
  hint:"Расстояние измеряют по перпендикуляру. Вырази его как катет через гипотенузу и второй катет.",
  why:"Треугольник AHB прямоугольный при H. AH = √(25² − 7²) = 24."
 },
 "Найди проекцию и перпендикуляр": {
  check:"Проверь, лежит ли весь отрезок в плоскости и перпендикулярен ли он l.",
  actions:{"1": "Найди наклонную, её проекцию и прямую в плоскости. Определи, к какому отрезку нужно перенести свойство проекции."},
  prompt:"SK перпендикулярен плоскости, прямая l в ней проходит через C и перпендикулярна наклонной SC. Назови проекцию SC на плоскость.",
  answers:["KC", "CK"], kind:"word", scene:"",
  hint:"Спроецируй оба конца наклонной. Точка самой плоскости остаётся на месте.",
  why:"S переходит в K, а C остаётся в C. Проекция — KC, она также перпендикулярна l."
 },
 "Расстояние до прямой": {
  check:"Возведи длину в квадрат. Вычти квадрат высоты и сверь остаток с квадратом HB.",
  actions:{},
  prompt:"AH перпендикулярен плоскости, в ней лежит прямая l. B принадлежит l, HB ⊥ l, AH = 7, HB = 24. Найди расстояние от A до l.",
  answers:["25"], kind:"number", scene:"triangle-7-24",
  hint:"Обоснуй, что AB перпендикулярен l, затем найди гипотенузу в треугольнике AHB.",
  why:"По теореме о трёх перпендикулярах AB ⊥ l. Расстояние AB = √(7² + 24²) = 25."
 },
 "Какой угол измеряем?": {
  check:"Сложи свой угол с углом между наклонной и нормалью. Сравни с прямым углом.",
  actions:{},
  prompt:"AH перпендикулярен плоскости, B лежит в ней. Угол HAB равен 60°. Найди угол между AB и плоскостью в градусах.",
  answers:["30", "30°"], kind:"number", scene:"triangle-at-a60",
  hint:"Угол наклонной с плоскостью находится у B. Найди второй острый угол прямоугольного треугольника.",
  why:"∠AHB = 90°. Искомый ∠ABH равен 90° − 60° = 30°."
 },
 "Из угла к расстоянию": {
  check:"Найди второй катет через синус угла. Восстанови по двум катетам длину наклонной.",
  actions:{"0": "Закрой вершину B. Какая из сторон треугольника не имеет конца в этой вершине?"},
  prompt:"Длина наклонной AB равна 16, угол с плоскостью равен 30°. H — проекция A, точка B лежит в плоскости. Найди HB.",
  answers:["8√3"], kind:"number", scene:"triangle-at-b30",
  hint:"В треугольнике AHB найди катет, прилежащий к углу 30°. Используй косинус.",
  why:"HB = AB · cos 30° = 16 · √3/2 = 8√3."
 },
 "Два расстояния от одной вершины": {
  check:"Вычти из квадрата результата квадрат высоты. Сравни с четвертью квадрата диагонали.",
  actions:{"0": "Спроецируй оба конца наклонной отдельно. Точка основания при проекции не сдвигается.", "3": "Сначала в основании опусти перпендикуляр из A на диагональ. Затем примени теорему о трёх перпендикулярах."},
  prompt:"В квадрате ABCD сторона равна 4, O — центр. SA перпендикулярен плоскости квадрата, SA = 5. Найди SO.",
  answers:["√33"], kind:"number", scene:"",
  hint:"Найди половину диагонали квадрата, затем используй прямоугольный треугольник SAO.",
  why:"AO² = (4√2/2)² = 8. Поэтому SO² = 25 + 8 = 33 и SO = √33."
 },
 "Линейный угол на кубе": {
  check:"В каждой грани проведи через один конец ребра перпендикуляр. Оба луча должны образовать линейный угол.",
  actions:{"1": "Первая буква луча уже задана. Из рёбер основания через неё исключи само ребро двугранного угла."},
  prompt:"В кубе рассматриваются грани ABCD и CDD₁C₁. Назови их общее ребро, к которому проводят перпендикуляры для построения линейного угла.",
  answers:["CD", "DC"], kind:"word", scene:"cube",
  hint:"Найди общие вершины двух граней. Соедини их.",
  why:"На обеих гранях лежат C и D, поэтому ребро угла — CD."
 },
 "Сечение поперёк ребра": {
  check:"Замени данный угол смежным. Останется ли расстояние до плоскости тем же?",
  actions:{},
  prompt:"В одной грани двугранного угла 120° точка A удалена от ребра на 10. Найди расстояние от A до плоскости другой грани.",
  answers:["5√3"], kind:"number", scene:"",
  hint:"В сечении поперёк ребра используй синус угла. Основание высоты может лежать на продолжении луча.",
  why:"Искомая высота равна 10 · sin 120° = 10 · sin 60° = 5√3."
 },
 "Определи вид двугранного угла": {
  check:"Если построить треугольник на сетке с катетами 3 и 4, какова длина третьей стороны?",
  actions:{"0": "Поставь вершину в середину записи. По краям должны быть точки на перпендикулярах к ребру в разных гранях."},
  prompt:"Два луча с общим началом O задают линейный угол. На них взяты A и B, OA = 3, OB = 4, AB = 5. Какой угол получился? Ответь острый, прямой или тупой.",
  answers:["прямой", "прямой угол"], kind:"word", scene:"",
  hint:"Сравни квадрат AB с суммой квадратов OA и OB.",
  why:"3² + 4² = 5². По обратной теореме Пифагора угол AOB прямой."
 },
 "Доведи вычисление до конца": {
  check:"Раздели 18 на свой результат и сравни с отношением всего AB к его части AC.",
  actions:{},
  prompt:"В треугольнике ABB₁ точка C на AB делит его в отношении AC : CB = 1 : 3. Через C проведена прямая параллельно BB₁ до встречи с AB₁ в C₁. BB₁ = 18. Найди CC₁.",
  answers:["9/2"], kind:"number", scene:"",
  hint:"Сравни AC с целым AB. Найди коэффициент подобия треугольников с общей вершиной A.",
  why:"AC/AB = 1/4. Отсюда CC₁ = 18 · 1/4 = 9/2."
 },
 "Собери доказательство": {
  check:"Вычисли, во сколько раз MP короче выбранного ребра по свойству средней линии.",
  actions:{},
  prompt:"В тетраэдре ABCD точки M, N и P — середины DA, DB и DC. Укажи ребро основания ABC, параллельное MP.",
  answers:["AC", "CA"], kind:"word", scene:"tetra-mid",
  hint:"Ищи в грани DAC сторону, которую не пересекает средняя линия MP.",
  why:"В треугольнике DAC точки M и P делят две стороны пополам. По свойству средней линии MP ∥ AC."
 },
 "Различи угол с нормалью и с плоскостью": {
  check:"Умножь ответ на косинус угла при A. Сравни с известной высотой.",
  actions:{},
  prompt:"AH перпендикулярен плоскости, B лежит в ней. AH = 9, угол HAB равен 60°. Найди длину наклонной AB.",
  answers:["18"], kind:"number", scene:"triangle-at-a60",
  hint:"У заданного угла известен прилежащий катет. Составь отношение с гипотенузой.",
  why:"cos 60° = AH/AB = 1/2. Значит, AB = 2 · 9 = 18."
 },
 "Проверь формулу на числах": {
  check:"Вычти квадрат CD из квадрата DH. Должен остаться квадрат высоты плоского треугольника.",
  actions:{},
  prompt:"В прямоугольном треугольнике ABC угол C прямой, AC = 12, угол A равен 30°. Из C к AB проведена высота CH. CD ⊥ (ABC), CD = 8. Найди DH.",
  answers:["10"], kind:"number", scene:"",
  hint:"Вычисли CH через синус угла A. Найди DH как гипотенузу в другом треугольнике.",
  why:"CH = 12 · sin 30° = 6. Так как CD ⊥ CH, получаем DH = √(6² + 8²) = 10."
 },
 "Собери линейный угол": {
  check:"Запиши угол тремя буквами. Середина записи должна обозначать точку на ребре.",
  actions:{},
  prompt:"Две плоскости пересекаются по MN. В каждой из них из точки P на MN проведено по лучу PA и PB перпендикулярно MN. Назови вершину полученного линейного угла.",
  answers:["P"], kind:"word", scene:"",
  hint:"Найди общую начальную точку двух перпендикулярных ребру лучей.",
  why:"Луч PA и луч PB выходят из P. Поэтому вершина линейного угла APB — P."
 },
 "Почему две медианы?": {
  check:"Сравни длины двух половин BD и боковых сторон грани. Докажи равенство углов при M.",
  actions:{},
  prompt:"В правильном тетраэдре ABCD точка M — середина BD. Назови отрезок из A, перпендикулярный BD в M.",
  answers:["AM", "MA"], kind:"word", scene:"",
  hint:"Выбери равностороннюю грань с вершиной A и стороной BD. Какая медиана идёт к BD?",
  why:"В равностороннем треугольнике ABD медиана AM служит высотой, поэтому AM ⊥ BD."
 },
 "Проверь зависимость расстояний": {
  check:"Умножь найденную длину на синус угла 30°. Проверь расстояние до плоскости.",
  actions:{},
  prompt:"Расстояние от точки одной грани до плоскости второй равно 9. Двугранный угол равен 30°. Найди расстояние до ребра.",
  answers:["18"], kind:"number", scene:"",
  hint:"В сечении, перпендикулярном ребру, известен противолежащий катет. Вырази гипотенузу через синус.",
  why:"9 = r · sin 30° = r/2. Расстояние до ребра равно 18."
 },
 "Смежные углы": {
  check:"Сложи оба угла и сравни с развёрнутым углом в перпендикулярном сечении.",
  actions:{},
  prompt:"Смежные двугранные углы образованы общей гранью и двумя противоположными полуплоскостями. Один угол равен 46°. Найди второй в градусах.",
  answers:["134", "134°"], kind:"number", scene:"",
  hint:"Рассмотри линейные углы в одной плоскости, перпендикулярной ребру. Какова их сумма?",
  why:"Линейные углы смежные. Второй равен 180° − 46° = 134°."
 },
 "Два разных расстояния": {
  check:"Сравни результат с высотой треугольника ABC к AC. Какую часть этой высоты он составляет?",
  actions:{},
  prompt:"AC лежит в плоскости α. AB = 12, угол BAC равен 150°. Плоскость ABC образует с α угол 30°. Найди расстояние от B до α.",
  answers:["3"], kind:"number", scene:"",
  hint:"Найди высоту из B к прямой AC. Затем возьми от неё долю, равную синусу угла между плоскостями.",
  why:"До AC расстояние 12 · sin 150° = 6. До α оно равно 6 · sin 30° = 3."
 },
 "Введи удобную длину": {
  check:"Восстанови высоту к гипотенузе из ответа и угла 45°. Сравни с половиной гипотенузы.",
  actions:{},
  prompt:"У равнобедренного прямоугольного треугольника гипотенуза лежит в плоскости α. Катет равен 6, угол между плоскостями равен 45°. Найди расстояние от вершины прямого угла до α.",
  answers:["3"], kind:"number", scene:"",
  hint:"Найди высоту к гипотенузе через половину гипотенузы. Умножь эту высоту на синус угла плоскостей.",
  why:"Высота равна 3√2. Её составляющая по нормали к α равна 3√2 · sin 45° = 3."
 },
 "Вычисли высоту": {
  check:"Удвой найденное расстояние. Проверь, получится ли второй катет заданного треугольника.",
  actions:{},
  prompt:"В треугольнике ABC угол C прямой. AC = 8, AB = 17. Сторона AC лежит в плоскости α, а угол плоскостей равен 30°. Найди расстояние от B до α.",
  answers:["15/2"], kind:"number", scene:"",
  hint:"Сначала найди катет BC. Он перпендикулярен линии пересечения плоскостей.",
  why:"BC = √(17² − 8²) = 15. До α расстояние 15 · sin 30° = 15/2."
 },
 "Три угла по очереди": {
  check:"Сравни катеты CD и CM. Против меньшего катета должен лежать меньший острый угол.",
  actions:{},
  prompt:"В тетраэдре ABCD основание ABC — равносторонний треугольник со стороной 8. CD ⊥ (ABC), CD = 4. M — середина AB. Найди в градусах угол между плоскостями ABD и ABC.",
  answers:["30", "30°"], kind:"number", scene:"",
  hint:"Обоснуй, что AB перпендикулярна плоскости DCM. Сравни CD с высотой основания CM.",
  why:"AB перпендикулярна направлениям CM и CD. Линейный угол DMC лежит в прямоугольном треугольнике DCM. Так как CM = 4√3, тангенс равен 4/(4√3) = 1/√3. Угол равен 30°."
 },
 "Найди нужный катет": {
  check:"Вычисли высоту AD по теореме Пифагора. Сравни её с длиной проекции наклонной.",
  actions:{},
  prompt:"У тетраэдра ABCD углы DAB, DAC и ACB прямые. AC = 6, CB = 8, DB = 10√2. Найди угол между DB и плоскостью ABC в градусах.",
  answers:["45", "45°"], kind:"number", scene:"",
  hint:"Установи, где проекция D. Найди AB по двум катетам и сравни с DB.",
  why:"AD ⊥ (ABC), поэтому проекция DB — AB. AB = 10, cos DBA = 10/(10√2). Угол равен 45°."
 },
 "Почему не 60°?": {
  check:"Прибавь к результату квадрат половины AB. Должен получиться квадрат стороны грани.",
  actions:{},
  prompt:"У правильного тетраэдра ABCD с ребром 6 точка M — середина AB. Найди квадрат длины медианы CM для построения линейного угла при AB.",
  answers:["27"], kind:"number", scene:"",
  hint:"В равностороннем треугольнике ABC высота CM делит основание пополам. Примени теорему Пифагора.",
  why:"CM² = AC² − AM² = 36 − 9 = 27."
 },
 "От высоты к стороне ромба": {
  check:"Умножь найденную длину сначала на синус угла ромба, затем на синус угла плоскостей. Сверь с данным расстоянием.",
  actions:{},
  prompt:"Через сторону AD ромба ABCD проведена плоскость под углом 30° к плоскости ромба. Угол BAD равен 60°. Расстояние от B до проведённой плоскости равно 3√3. Найди длину AB.",
  answers:["12"], kind:"number", scene:"",
  hint:"Восстанови расстояние от B до AD через синус 30°, затем вырази сторону через синус 60°.",
  why:"Высота ромба равна 3√3 : sin 30° = 6√3. Сторона равна 6√3 : sin 60° = 12."
 }
};
function create({doc,storage,math,data=root.AtanasyanPracticeData}){
 if(!data||!math)return null;
 const el=(tag,text,attrs={})=>{const n=doc.createElement(tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined){if(['p','label'].includes(tag)&&root.StereoMath?.appendText)root.StereoMath.appendText(n,String(text));else n.textContent=text;}return n;};
 const button=(text,fn,attrs={})=>{const b=el('button',text,{type:'button',...attrs});b.addEventListener('click',fn);return b;};
 let storageOK=true;
 function read(key){try{return storage?.getItem(key)||null;}catch{storageOK=false;return null;}}
 function write(key,value){try{if(!storage){storageOK=false;return;}storage.setItem(key,value);}catch{storageOK=false;}}
 const memory=new Map(),versions=new Map(),trials=new Map();
 function get(key,task){
  if(!memory.has(key)){
   const raw=read(key);
   versions.set(key,raw);
   memory.set(key,restore(task,raw));
  }
  return memory.get(key);
 }
 function trialFor(key){
  if(trials.has(key))return trials.get(key);
  const state={draft:'',open:false,wrong:false,checked:false,hint:false,reveal:false,helped:false,done:false,repeat:false};
  try{
   const saved=JSON.parse(root.sessionStorage.getItem(key));
   if(saved&&typeof saved.draft==='string'){
    state.draft=saved.draft.slice(0,180);
    for(const k of Object.keys(state))if(k!=='draft')state[k]=saved[k]===true;
   }
  }catch{/* still usable in memory */}
  trials.set(key,state);
  return state;
 }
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
  function warning(message){
   let note=shell.querySelector('.ep-storage');
   if(!note){note=el('p',undefined,{class:'ep-note ep-storage',role:'status'});shell.append(note);}
   note.textContent=message;
  }
  function save(){
   const id=key+':'+active;
   // A previous tab may have stale rows even if it has only just been opened
   // from the course navigation. Never replace a different saved revision.
   if(read(id)!==versions.get(id)){
    warning('В другой вкладке уже есть изменения. Они сохранены. Здесь работа останется на странице до обновления. Перед обновлением перепиши свой черновик.');
    return;
   }
   const raw=JSON.stringify(current);
   write(id,raw);
   if(storageOK){versions.set(id,raw);write(key+':last',String(active));}
   if(!storageOK)warning('Сохранение в браузере недоступно. Результат останется только в этой открытой странице.');
  }
  function addTransfer(task,id,original){
   const next=practicePairs[task.title],state=trialFor(id);
   const area=el('section',undefined,{class:'ep-transfer','aria-label':'Самопроверка на новых данных'});
   body.append(area);
   function keep(){
    try{root.sessionStorage.setItem(id,JSON.stringify(state));}
    catch{warning('Черновик самопроверки останется только на открытой странице.');}
   }
   function refresh(target){
    keep();show();
    const node=area.querySelector(target);
    if(node){node.tabIndex=node.matches('input,button')?0:-1;node.focus();}
   }
   function show(){
    area.replaceChildren();
    if(!state.open){
     area.append(button(state.done?'Вернуться к самопроверке':state.draft||state.wrong||state.repeat?'Продолжить самопроверку':'Решить на новых данных',()=>{
      state.open=true;refresh(state.done?'.ep-correct':'input');
     }));
     return;
    }
    const grid=el('div',undefined,{class:'ep-grid'}),panel=el('div',undefined,{class:'ep-control'});
    area.append(el('h3','Проверь себя на новых данных'),el('p','Без дополнительного зачёта. Черновик хранится в этой вкладке.',{class:'ep-note'}),grid);
    const figure=renderScene(doc,next.scene,'',()=>{});
    if(figure)grid.append(figure.wrap);
    else panel.style.gridColumn='1 / -1';
    grid.append(panel);
    const input=el('input',undefined,{type:'text',id:'ep-extra',maxlength:'180',autocomplete:'off'});
    input.value=state.draft;input.readOnly=state.done;
    const form=el('form',undefined,{class:'ep-form'});
    form.append(el('label',next.prompt,{for:'ep-extra',class:'ep-prompt'}),input);
    panel.append(form);
    const feedback=el('p','',{class:'ep-feedback',role:'status'});
    if(state.done){
     const result=state.repeat?'знакомый повтор':state.helped?'с помощью':state.wrong?'после исправления':'самостоятельно';
     panel.append(el('p','Верно, '+result+'.',{class:'ep-correct',role:'status'}),button('Повторить знакомое условие',()=>{
      Object.assign(state,{draft:'',wrong:false,checked:false,hint:false,reveal:false,done:false,repeat:true});
      refresh('input');
     }));
    }else{
     if(state.repeat)panel.append(el('p','Знакомое условие. Это повтор.'));
     input.addEventListener('input',()=>{state.draft=input.value;state.checked=false;feedback.textContent='';keep();});
     if(next.kind==='number'){
      const symbols=el('div',undefined,{class:'ep-symbols'});
      for(const token of ['√','/'])symbols.append(button(token,()=>{
       input.setRangeText(token,input.selectionStart,input.selectionEnd,'end');
       input.dispatchEvent(new root.Event('input'));input.focus();
      }));
      form.append(symbols);
     }
     form.append(el('button','Проверить ответ',{type:'submit',class:'early-primary'}),feedback);
     if(state.checked)feedback.textContent=next.hint;
    }
    form.addEventListener('submit',event=>{
     event.preventDefault();
     if(state.done)return;
     const result=classify(next,input.value,math);
     if(!['correct','wrong'].includes(result.status)){feedback.textContent=result.message||'Уточни запись.';return;}
     state.draft=input.value;
     if(!state.done&&(state.hint||state.reveal))state.helped=true;
     state.done=result.status==='correct';
     state.checked=!state.done;
     if(!state.done)state.wrong=true;
     refresh(state.done?'.ep-correct':'.ep-feedback');
    });
    if(state.wrong||state.done){
     if(!state.done&&!state.hint)panel.append(button('Как проверить свой ход',()=>{state.hint=true;refresh('.ep-hint');}));
     if(state.hint)panel.append(el('p',next.check,{class:'ep-hint'}));
     if(!state.reveal)panel.append(button('Показать разбор',()=>{state.reveal=true;refresh('.ep-solution');}));
     else panel.append(el('p',next.why,{class:'ep-solution ep-hint'}));
    }
    const back=button('Назад к исходному шагу',()=>{state.open=false;keep();show();original.focus();});
    back.style.maxWidth='calc(100% - 3.75rem)';
    panel.append(back);
    for(const node of panel.querySelectorAll('button,input'))node.style.scrollMarginBottom='5rem';
   }
   show();
  }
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
    input.value=row.selection.join('');row.draft=input.value;row.checked=false;fig.highlight(row.selection);feedback.textContent='';save();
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
   function updateDraft(){row.checked=false;row.draft=input.value;row.selection=[];fig?.highlight(row.selection);save();feedback.textContent='';}
   for(const token of (step.kind==='number'?['√','/','°']:['⊥','∥','₁','∠']))insert.append(button(token,()=>{if(row.done)return;const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;input.value=input.value.slice(0,start)+token+input.value.slice(end);input.setSelectionRange(start+token.length,start+token.length);updateDraft();input.focus();}));
   input.addEventListener('input',updateDraft);
   form.addEventListener('submit',event=>{event.preventDefault();if(row.done)return;row.draft=input.value;const result=classify(step,input.value,math);
    if(result.status==='correct'){row.checked=false;row.done=true;row.outcome=row.hint||row.reveal||row.reference?'assisted':row.wrong?'corrected':'independent';save();draw();return;}
    if(result.status==='wrong'){
     row.checked=true;row.wrong=Math.min(99,row.wrong+1);save();
     showRetry();offer();
    }
    else feedback.textContent=result.message||'Проверь запись.';
    feedback.dataset.result='retry';
   });
   function showRetry(){
    feedback.dataset.result='retry';
    feedback.textContent='Пока не совпало. '+retryAdvice(task,current.index,row.draft,math);
    if(row.wrong>=2&&!row.hint)feedback.textContent+=' Можно открыть подсказку к этому шагу.';
   }
   if(!row.done&&row.checked)showRetry();
   function offer(){
    if(!featured&&practicePairs[task.title]&&!body.querySelector('.ep-transfer')&&(allDone(current)||current.rows.some(r=>r.wrong||r.hint||r.reference))){
     addTransfer(task,key+':'+active+':extra-v1',input);
    }
   }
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
   taskGrid.append(control);body.append(taskGrid);offer();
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
const api={practicePairs,normalize,classify,retryAdvice,initial,restore,statusOf,sceneFor,create};root.AtanasyanPractice=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
