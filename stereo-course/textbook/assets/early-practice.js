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
 if(step.kind==='number')return math.classifyAnswer(input,step.answers);
 return {status:step.answers.some(v=>normalize(v)===normalize(input))?'correct':'wrong'};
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
const eye=[1392,-3600,1353]; // viewing direction from the fixed orthographic projection
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const scenes={
 cube:{points:{A:[0,0,0],B:[2,0,0],C:[2,2,0],D:[0,2,0],A1:[0,0,2],B1:[2,0,2],C1:[2,2,2],D1:[0,2,2]},edges:['A B','B C','C D','D A','A1 B1','B1 C1','C1 D1','D1 A1','A A1','B B1','C C1','D D1'],faces:[['A','B','C','D'],['A1','B1','C1','D1'],['A','B','B1','A1'],['B','C','C1','B1'],['C','D','D1','C1'],['D','A','A1','D1']]},
 tetra:{points:{A:[0,0,0],B:[2.3,0,0],C:[1.1,2,0],D:[1.1,.7,2.3]},edges:['A B','B C','C A','A D','B D','C D'],faces:[['A','B','C'],['A','B','D'],['B','C','D'],['C','A','D']]},
 triangle:{points:{A:[0,0,2],H:[0,0,0],B:[2.4,0,0]},edges:['A H','H B','A B'],hidden:[],faces:[]}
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
  return {...base,points,construction:['M N','N P','P Q','Q R','R S','S M']};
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
 // A convex-solid edge is hidden when every incident face faces away.
 // Section sides and diagonals use the original solid faces, not the cut.
 const all=Object.values(data.points),center=all[0].map((_,i)=>all.reduce((sum,p)=>sum+p[i],0)/all.length);
 const faces=data.faces.map(vertices=>{
  const [a,b,c]=vertices.map(v=>data.points[v]);let normal=cross(minus(b,a),minus(c,a));
  if(dot(normal,minus(center,a))>0)normal=normal.map(v=>-v);
  return {vertices,a,normal,visible:dot(normal,eye)>1e-8};
 });
 const hidden=[...data.edges,...(data.construction||[])].filter(edge=>{
  const [a,b]=edge.split(' ').map(v=>data.points[v]);
  const incident=faces.filter(f=>Math.abs(dot(f.normal,minus(a,f.a)))<1e-8&&Math.abs(dot(f.normal,minus(b,f.a)))<1e-8);
  return incident.length>0&&incident.every(f=>!f.visible);
 });
 return {...data,visibleFaces:faces.filter(f=>f.visible).map(f=>f.vertices),hidden};
}
function renderScene(doc,name,kind,choose,completed=0){
 const data=sceneFor(name);if(!data)return null;
 const wrap=doc.createElement('div');wrap.className='ep-scene';
 const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 320 242');svg.setAttribute('role','img');svg.setAttribute('aria-label',name.startsWith('cube')?'Схема параллелепипеда':name.startsWith('tetra')?'Схема тетраэдра':'Прямоугольный треугольник AHB');
 const project=([x,y,z])=>[58+75*x+29*y,218-18*x-25*y-48*z];
 function shape(tag,attrs){const n=doc.createElementNS(ns,tag);for(const [key,val]of Object.entries(attrs))n.setAttribute(key,String(val));svg.append(n);return n;}
 if(name.startsWith('triangle')){
  shape('polygon',{points:[[-.4,-.4,0],[2.8,-.4,0],[2.8,1.4,0],[-.4,1.4,0]].map(p=>project(p).join(',')).join(' '),fill:'#e4eee9',stroke:'#94b5a5','stroke-width':1});
 }
 if(data.section)shape('polygon',{points:data.section.map(v=>project(data.points[v]).join(',')).join(' '),fill:'#ffdca0','fill-opacity':.55,stroke:'none'});
 for(const face of data.visibleFaces)shape('polygon',{points:face.map(v=>project(data.points[v]).join(',')).join(' '),fill:'#deebe7','fill-opacity':.55,stroke:'none'});
 for(const e of [...data.edges].sort((a,b)=>Number(data.hidden.includes(b))-Number(data.hidden.includes(a)))){
  const [a,b]=e.split(' '),A=project(data.points[a]),B=project(data.points[b]),special=data.special?.includes(e);
  shape('line',{x1:A[0],y1:A[1],x2:B[0],y2:B[1],stroke:special?'#b77315':'#354e62','stroke-width':special?3:2.2,'stroke-dasharray':data.hidden.includes(e)?'6 5':'none','stroke-linecap':'round','data-ep-edge':e});
 }
 if(name.startsWith('triangle')){
  const mark=points=>shape('polyline',{points:points.map(p=>project(p).join(',')).join(' '),fill:'none',stroke:'#187453','stroke-width':1.8});
  mark([[.2,0,0],[.2,0,.2],[0,0,.2]]);
  if(data.perpendicularLine){
   const [b]=data.points.B,L=project([b,-.35,0]),R=project([b,1.2,0]);
   shape('line',{x1:L[0],y1:L[1],x2:R[0],y2:R[1],stroke:'#16745d','stroke-width':2.2});
   const l=shape('text',{x:R[0]+6,y:R[1]-5,fill:'#16745d','font-size':16});l.textContent='l';
   mark([[b-.2,0,0],[b-.2,.2,0],[b,.2,0]]);
  }
 }
 if(data.construction){
  for(const edge of data.construction.slice(0,completed)){
   const [a,b]=edge.split(' '),A=project(data.points[a]),B=project(data.points[b]);
   shape('line',{x1:A[0],y1:A[1],x2:B[0],y2:B[1],stroke:'#b77315','stroke-width':3.4,'stroke-linecap':'round','stroke-dasharray':data.hidden.includes(edge)?'6 5':'none','data-ep-built':edge});
  }
 }
 const nodes=new Map(),buttonList=doc.createElement('div');buttonList.className='ep-point-buttons';
 for(const [label,p]of Object.entries(data.points)){
  const [x,y]=project(p),g=shape('g',{'data-ep-point':label});
  const c=doc.createElementNS(ns,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',4.5);c.setAttribute('fill','#224a62');g.append(c);
  const t=doc.createElementNS(ns,'text');t.setAttribute('x',x+(label.startsWith('D')?-17:7));t.setAttribute('y',y+(label==='A'||label==='H'?18:-8));t.setAttribute('font-size','16');t.setAttribute('font-weight','650');t.setAttribute('fill','#213c4d');t.textContent=label.replace(/1/g,'₁').replace(/2/g,'₂').replace(/3/g,'₃').replace(/4/g,'₄');g.append(t);
  if(kind==='point'||kind==='edge'){
   const hit=doc.createElementNS(ns,'circle');hit.setAttribute('cx',x);hit.setAttribute('cy',y);hit.setAttribute('r','14');hit.setAttribute('fill','transparent');g.prepend(hit);g.style.cursor='pointer';g.addEventListener('click',()=>choose(label));
   const b=doc.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label','Точка '+label);b.addEventListener('click',()=>choose(label));buttonList.append(b);nodes.set(label,{c,b});
  }
 }
 wrap.append(svg);
 if(kind==='point'||kind==='edge'){
  const p=doc.createElement('p');p.className='ep-note';p.textContent=kind==='edge'?'Выбери две вершины по порядку или введи обозначение вручную.':'Выбери точку на рисунке или введи её обозначение.';wrap.append(p,buttonList);
 }
 return {wrap,highlight(selected){
  for(const [v,{c,b}]of nodes){const on=selected.includes(v);c.setAttribute('fill',on?'#bf4b30':'#224a62');c.setAttribute('r',on?'7':'4.5');b.setAttribute('aria-pressed',String(on));}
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
 function render(lesson){
  const source=lesson.source;if(source.bookId!==BOOK)return null;
  const p=source.collection==='theory'?Number(source.point):null,topic=data.topics[p],extra=data.supplements[lesson.id];
  if(!topic&&!extra)return null;
  const key=PREFIX+(topic?'point-'+p:lesson.id),tasks=topic?topic.tasks:[extra];
  const shell=el('section',undefined,{class:'ep-panel',id:'early-practice','aria-label':'Пошаговая самостоятельная тренировка'});
  shell.append(el('h2',topic?'Закрепи пункт '+p:'Пошаговая мастерская к задаче №'+source.exercise),el('p',topic?'Новые авторские задачи. Решай по одному действию.':'Дополнительная тренировка по условию или его числовому частному случаю.',{class:'ep-note'}));
  let rule=null;if(topic){rule=el('details',undefined,{class:'ep-rule'});rule.append(el('summary','Короткое правило (опора)'),el('p',topic.rule));shell.append(rule);rule.addEventListener('toggle',()=>{if(rule.open&&current&&!current.rows[current.index].done){current.rows[current.index].reference=true;save();}});}
  const switcher=el('nav',undefined,{class:'ep-switch','aria-label':'Выбор упражнения'}),body=el('div',undefined,{class:'ep-body'});shell.append(switcher,body);
  let active=Math.max(0,Math.min(tasks.length-1,Number(read(key+':last'))||0)),current;
  function save(){write(key+':'+active,JSON.stringify(current));if(!storageOK){let note=shell.querySelector('.ep-storage');if(!note){note=el('p','Сохранение в браузере недоступно. Результат останется только в этой открытой странице.',{class:'ep-note ep-storage'});shell.append(note);}}}
  function updateSwitcher(){
   switcher.replaceChildren();
   tasks.forEach((t,i)=>{const state=get(key+':'+i,t),suffix=allDone(state)?' · '+statusOf(state):'';switcher.append(button((i+1)+'. '+t.title+suffix,()=>{active=i;write(key+':last',String(i));draw();},{'aria-pressed':String(active===i)}));});
  }
  function draw(){
   const task=tasks[active];current=get(key+':'+active,task);updateSwitcher();body.replaceChildren();
   const row=current.rows[current.index],step=task.steps[current.index];if(rule?.open&&!row.done){row.reference=true;save();}
   body.append(el('h3',task.title),el('p',task.given,{class:'ep-given'}));
   const progress=el('div',undefined,{class:'ep-progress','aria-label':'Прогресс по шагам'});
   task.steps.forEach((s,i)=>{const r=current.rows[i],b=button(String(i+1),()=>{current.index=i;save();draw();},{'aria-label':'Шаг '+(i+1)+(r.done?' выполнен':''),'aria-current':i===current.index?'step':'false'});b.disabled=i>0&&!current.rows[i-1].done;b.dataset.outcome=r.outcome;progress.append(b);});body.append(progress);
   const taskGrid=el('div',undefined,{class:'ep-grid'}),control=el('div',undefined,{class:'ep-control'});
   control.append(el('p','Шаг '+(current.index+1)+' из '+task.steps.length,{class:'ep-note'}),el('label',step.prompt,{for:'ep-answer',class:'ep-prompt'}));
   const form=el('form',undefined,{class:'ep-form'}),input=el('input',undefined,{id:'ep-answer',type:'text',autocomplete:'off',maxlength:'180',placeholder:step.kind==='number'?'Число, дробь или корень':'Обозначение или короткий ответ'});input.value=row.draft;input.readOnly=row.done;
   function choose(v){
    if(row.done)return;
    if(step.kind==='edge'&&row.selection.length===1&&!row.selection.includes(v))row.selection.push(v);
    else row.selection=[v];
    input.value=row.selection.join('');row.draft=input.value;fig.highlight(row.selection);save();
   }
   const fig=renderScene(doc,task.scene,step.kind,choose,current.rows.filter(r=>r.done).length);
   if(fig){fig.highlight(row.selection);taskGrid.append(fig.wrap);}
   const feedback=el('p',undefined,{class:'ep-feedback',role:'status','aria-live':'polite'});
   const hintBox=el('div',undefined,{class:'ep-hint'});const hint=button('Подсказка',()=>{row.hint=true;save();draw();});const reveal=button('Показать решение шага',()=>{row.hint=true;row.reveal=true;save();draw();});
   const check=el('button','Проверить шаг',{type:'submit',class:'early-primary'});check.disabled=row.done;
   const insert=el('div',undefined,{class:'ep-symbols','aria-label':'Математические символы'});
   function updateDraft(){row.draft=input.value;row.selection=[];fig?.highlight(row.selection);save();feedback.textContent='';}
   for(const token of (step.kind==='number'?['√','/','°']:['⊥','∥','₁','∠']))insert.append(button(token,()=>{if(row.done)return;const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;input.value=input.value.slice(0,start)+token+input.value.slice(end);input.setSelectionRange(start+token.length,start+token.length);updateDraft();input.focus();}));
   input.addEventListener('input',updateDraft);
   form.addEventListener('submit',event=>{event.preventDefault();if(row.done)return;row.draft=input.value;const result=classify(step,input.value,math);
    if(result.status==='correct'){row.done=true;row.outcome=row.hint||row.reveal||row.reference?'assisted':row.wrong?'corrected':'independent';save();draw();return;}
    if(result.status==='wrong'){row.wrong=Math.min(99,row.wrong+1);save();feedback.textContent='Пока не совпало. '+(row.wrong>=2?'Открой подсказку к этому действию.':'Проверь обозначение и условие.');}
    else feedback.textContent=result.message||'Проверь запись.';
    feedback.dataset.result='retry';
   });
   form.append(input,insert,check,feedback);control.append(form);
   if(row.done){const explain=el('div',undefined,{class:'ep-correct',role:'status'});explain.append(el('strong',current.repeat?'Верно — повторение':row.outcome==='independent'?'Верно — самостоятельно':row.outcome==='corrected'?'Верно — после исправления':'Верно — с опорой'),el('p',step.why));control.append(explain);}
   else {if(row.hint){hintBox.append(el('p',step.hint));if(!row.reveal)hintBox.append(reveal);}else hintBox.append(hint);if(row.reveal)hintBox.append(el('p','Объяснение: '+step.why),el('p','Теперь введи ответ сам: '+step.answers[0]));control.append(hintBox);}
   if(row.done&&current.index<task.steps.length-1)control.append(button('Следующее действие →',()=>{current.index++;save();draw();},{class:'early-primary'}));
   if(allDone(current)){
    const done=el('div',undefined,{class:'ep-complete',role:'status'});done.append(el('strong','Упражнение завершено: '+statusOf(current)));
    if(active<tasks.length-1)done.append(button('Следующее упражнение →',()=>{active++;write(key+':last',String(active));draw();},{class:'early-primary'}));
    const reset=button('Повторить с начала',()=>{const repeated=initial(task);repeated.repeat=true;memory.set(key+':'+active,repeated);current=repeated;save();draw();});
    done.append(reset);control.append(done);
   }
   taskGrid.append(control);body.append(taskGrid);
  }
  draw();return shell;
 }
 return {render};
}
const api={normalize,classify,initial,restore,statusOf,sceneFor,create};root.AtanasyanPractice=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
