/* The early route uses the verified textbook catalogue, not a second lesson bank. */
(function(root){
'use strict';
const BOOK='atanasyan-2024-10-11';
const stages=[
 {name:'1. Язык стереометрии',points:[1,3],tasks:[1,15],goal:'Научись читать чертёж, применять аксиомы и находить линию пересечения плоскостей.'},
 {name:'2. Прямая и плоскость',points:[4,6],tasks:[16,33],goal:'Различай параллельность, принадлежность и пересечение.'},
 {name:'3. Прямые в пространстве',points:[7,9],tasks:[34,47],goal:'Отличай скрещивающиеся прямые; переноси направление, чтобы построить угол.'},
 {name:'4. Параллельные плоскости',points:[10,11],tasks:[48,65],goal:'Находи две пересекающиеся прямые и доказывай параллельность плоскостей.'},
 {name:'5. Тетраэдр, параллелепипед, сечения',points:[12,14],tasks:[66,115],goal:'Строй сечение по граням; задачи 88–115 — закрепление главы I.'},
 {name:'6. Перпендикуляр к плоскости',points:[15,18],tasks:[116,137],goal:'Проверяй два направления в плоскости, а не один прямой угол на рисунке.'},
 {name:'7. Наклонная, проекция и угол',points:[19,21],tasks:[138,165],goal:'Строй ортогональную проекцию, применяй теорему о трёх перпендикулярах.'},
 {name:'8. Двугранный угол',points:[22,22],tasks:[166,176],goal:'Найди ребро; построй два перпендикуляра к нему из общей точки; решай задачи на линейный угол.'}
];
const actions={
 1:'Найди на модели точку, ребро и грань. Поворот чертежа не изменяет фигуру.',
 2:'Для каждой аксиомы сначала назови данные объекты, затем её заключение. Не считай видимое на экране доказанным.',
 3:'Попробуй указать, какие объекты однозначно задают плоскость. Обоснуй единственность.',
 4:'Назови две прямые и плоскость, в которой они лежат. Проверь, нет ли точки пересечения.',
 5:'Проследи, какие прямые являются параллельными по условию, а какие — по теореме.',
 6:'Различи три случая: прямая лежит в плоскости, пересекает её, параллельна ей.',
 7:'Проверь, существует ли плоскость, содержащая обе прямые. Непересечение ещё не означает параллельность.',
 8:'Сравни пары сонаправленных лучей и объясни, почему соответствующие углы равны.',
 9:'Перенеси направление одной прямой параллельно самой себе. Выбери меньший угол между получившимися прямыми.',
 10:'Найди в одной плоскости две пересекающиеся прямые, параллельные другой плоскости.',
 11:'Укажи линию пересечения каждой из двух параллельных плоскостей с третьей.',
 12:'Назови вершины, рёбра и грани тетраэдра; найди рёбра, принадлежащие одной грани.',
 13:'Найди противоположные грани параллелепипеда и параллельные рёбра.',
 14:'Соединяй точки сечения только внутри общей грани; после выхода на ребро переходи к соседней грани.',
 15:'Выдели две прямые и построй угол между ними. Проверь, по какому признаку он прямой.',
 16:'Выдели условия, связывающие параллельность прямых и перпендикулярность к плоскости.',
 17:'Укажи две пересекающиеся прямые плоскости и обоснуй перпендикулярность к обеим.',
 18:'Отдели построение перпендикуляра от доказательства его единственности.',
 19:'Найди треугольник, образованный перпендикуляром, наклонной и проекцией.',
 20:'Сначала построй проекцию наклонной. Затем сравни перпендикулярность прямой к проекции и к наклонной.',
 21:'Отметь угол между наклонной и её ортогональной проекцией; не измеряй видимый угол на экране.',
 22:'Прочитай название угла: средние буквы — ребро. Из одной точки ребра проведи перпендикуляр в каждой грани.'
};
// Only source metadata defines inclusion. No inference from a filename or page number.
function stageOf(source){
 if(!source||source.bookId!==BOOK)return -1;
 const key=source.collection==='theory'?'points':source.collection==='main'?'tasks':null;
 if(!key)return -1;
 const value=Number(key==='points'?source.point:source.exercise);
 if(!Number.isInteger(value))return -1;
 return stages.findIndex(s=>value>=s[key][0]&&value<=s[key][1]);
}
function group(catalog,available){
 const out=stages.map((stage,index)=>({...stage,index,theory:[],exercises:[],missing:[]}));
 const theoryRank=id=>({'atanasyan2024-theory-002-notation':0,'atanasyan2024-theory-002-a1':1,'atanasyan2024-theory-002-a2':2,'atanasyan2024-theory-002-a3':3,'atanasyan2024-theory-002-planimetry':4,'atanasyan2024-theory-003-line-point':0,'atanasyan2024-theory-003-intersecting-lines':1})[id]??(/^(?:theory-\d+)$/.test(id)?0:5);
 const order=(a,b)=>Number(a.source.point||a.source.exercise)-Number(b.source.point||b.source.exercise)||(a.source.collection==='theory'?theoryRank(a.id)-theoryRank(b.id):0)||a.id.localeCompare(b.id,'ru',{numeric:true});
 for(const entry of catalog.entries){
  const i=stageOf(entry.source);if(i<0)continue;
  if(!available.has(entry.id)){out[i].missing.push(entry);continue;}
  out[i][entry.source.collection==='theory'?'theory':'exercises'].push(entry);
 }
 for(const stage of out){stage.theory.sort(order);stage.exercises.sort(order);stage.missing.sort(order);}
 return out;
}
const deg=Math.PI/180;
const geometry={
 skew:a=>Math.min(a,180-a),
 projection:(h,b)=>({length:Math.hypot(h,b),angle:Math.atan2(h,b)/deg}),
 normal:(x,y)=>({x,y,perpendicular:x===0&&y===0}),
 three:(b,t)=>({dot:b*Math.cos(t*deg),perpendicular:t===90}),
 dihedral:a=>a
};
// Independent construction: one ray in each half-plane, same origin on the edge.
function dihedralModel(a,t,variant){
 const O=[t,0,0],P=[t+.65,0,0],C=[-2,0,0],D=[2,0,0];
 const make=(prefix,u,order)=>order.map((kind,i)=>{
  const from=kind==='other'?P:O;
  const to=[from[0]+(kind==='slant'?-.65:0),1.65*u[1],1.65*u[2]];
  return {id:prefix+(i+1),from,to};
 });
 const u=[0,1,0],v=[0,Math.cos(a*deg),Math.sin(a*deg)];
 return {C,D,O,P,u,v,left:make('A',u,variant?['slant','other','normal']:['normal','slant','other']),right:make('B',v,variant?['normal','other','slant']:['other','normal','slant'])};
}
function checkDihedral(m,edge,left,right){
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 if(edge!=='CD')return {status:'edge'};
 const l=m.left.find(r=>r.id===left),r=m.right.find(r=>r.id===right);
 if(!l||!r)return {status:'missing'};
 if(norm(sub(l.from,m.O))>1e-9||norm(sub(r.from,m.O))>1e-9)return {status:'origin'};
 const e=sub(m.D,m.C),p=sub(l.to,l.from),q=sub(r.to,r.from);
 if(!norm(p)||!norm(q)||Math.abs(dot(p,e))>1e-9||Math.abs(dot(q,e))>1e-9)return {status:'perpendicular'};
 if(norm(cross(p,m.u))>1e-9||norm(cross(q,m.v))>1e-9||dot(p,m.u)<=0||dot(q,m.v)<=0)return {status:'face'};
 return {status:'correct',angle:Math.atan2(norm(cross(p,q)),dot(p,q))/deg};
}
geometry.dihedralModel=dihedralModel;
geometry.checkDihedral=checkDihedral;
// Keep the enhancement scoped to this course. The base sheet also serves two
// other textbooks and the printed lesson layout must stay independent.
function installReadingTheme(doc){
 if(doc.getElementById('atanasyan-study-theme'))return;
 const style=doc.createElement('style');
 style.id='atanasyan-study-theme';
 style.textContent=`
body:has(#textbook-app .early-route){background:#f8f6ef;color:#133d40}
#textbook-app:has(.early-route){max-width:1330px}
#textbook-app main:has(>.early-route)>h1{font-size:clamp(1rem,1.9vw,1.25rem);margin:.2rem 0;color:#164549}
#textbook-app main:has(>.early-route)>h1+p{font-size:.85rem;line-height:1.3;color:#5e6b67;margin:0 0 .65rem}
#textbook-app .early-route{background:transparent;border:0;padding:0;margin:0 0 1.75rem}
#early-route .course-nav{display:flex;gap:.45rem .9rem;align-items:center;padding:0;margin:0 0 .75rem;font-size:.9rem}
#early-route .course-nav button,.ep-feature .ep-to-lesson{color:#124e50;background:transparent;border:0;border-bottom:1px solid #b2c7bd;border-radius:0;padding:.25rem .1rem;min-height:44px;font-size:.88rem;font-weight:650}
#early-route .course-nav button:hover,.ep-feature .ep-to-lesson:hover{color:#9c4621;border-color:currentColor}
#early-route .early-primary,#early-practice .early-primary,.early-lesson-nav .early-primary{background:#124f52!important;border-color:#124f52!important}
#early-route .early-primary:hover,#early-practice .early-primary:hover{background:#0c383c!important}
#early-route .early-primary:focus-visible,#early-route button:focus-visible,#early-route a:focus-visible{outline:3px solid #e68b36;outline-offset:2px}
#early-route .early-stage{border-color:#c7d7d1;box-shadow:0 3px 7px #123b3705;padding:1.1rem;display:flex;flex-direction:column}
#early-route .early-stage h3{color:#164549}
#early-route .early-stage>p{font-size:.96rem}
#early-route .early-stage>small{display:block;margin:.5rem 0;font-size:.84rem}
#early-route .early-stage>.early-primary{margin-top:auto}
#early-route .early-stage>button{width:100%}
#early-route .early-stage>.early-list{margin:.5rem 0 0}
#early-route .early-grid{align-items:stretch;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
#early-route .early-count{color:#8a4524;font-weight:650;font-size:.9rem;margin:.4rem 0}
#early-route .ep-feature{margin:0 0 1.6rem;border:1px solid #bfd0cb;border-radius:1.1rem;background:#fffefa;overflow:hidden;box-shadow:0 6px 22px #133d4010}
.ep-feature .ep-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto 1fr;gap:0}
.ep-feature .ep-progress{display:none}
.ep-feature .ep-heading,.ep-feature .ep-control{padding:0 clamp(1rem,3.5vw,2.6rem);width:100%;grid-column:1}
.ep-feature .ep-heading{padding-top:clamp(1rem,3vw,2.2rem)}
.ep-feature .ep-heading .ep-note{color:#93441d;font-size:.78rem;font-weight:750;letter-spacing:.04em;text-transform:uppercase;margin:0 0 .55rem}
.ep-feature .ep-heading h2{font:600 clamp(2rem,3.6vw,3.5rem)/1.06 Georgia,serif;letter-spacing:-.025em;margin:0;color:#103f43}
.ep-feature .ep-heading p{margin:.7rem 0;line-height:1.42}
.ep-feature .ep-control{padding-bottom:1.1rem}
.ep-feature .ep-prompt{font-size:1rem;margin:.35rem 0;line-height:1.38}
.ep-feature .ep-point-buttons{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:.3rem;margin:.6rem 0}
.ep-feature .ep-point-buttons button{min-width:0;color:#14464a;background:#f6faf9;font-weight:700;border-color:#b3cac8}
.ep-feature .ep-point-buttons button[aria-pressed=true]{background:#fce6d1;border-color:#aa4f1e;color:#853408}
.ep-feature .ep-form{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:.5rem;margin:.5rem 0}
.ep-feature .ep-form input{padding:.48rem .7rem;border-color:#799d98;margin:0;font-size:1rem}
.ep-feature .ep-form input:read-only{min-height:0;padding:.25rem .5rem;max-width:6rem}
.ep-feature .ep-feedback{grid-column:1/-1;margin:0}
.ep-feature .ep-hint{display:inline-block;vertical-align:middle;padding:0;background:none;border:none;margin:0 .75rem 0 0}
.ep-feature .ep-hint button{padding:.35rem .5rem;min-height:44px;font-size:.88rem;border-color:#c5d7d4;background:#f2f7f6}
.ep-feature .ep-hint p{font-size:.95rem}
.ep-feature .ep-scene{grid-column:2;grid-row:1/3;align-self:stretch;display:flex;align-items:center;padding:1.5rem;border-radius:0;border:0;background-color:#103e43;background-image:linear-gradient(#ffffff08 1px,transparent 1px),linear-gradient(90deg,#ffffff08 1px,transparent 1px);background-size:24px 24px}
.ep-feature .ep-scene>p{display:none}
.ep-feature .ep-scene svg{max-height:440px;max-width:100%;margin:auto}
.ep-feature .ep-scene svg>polygon{fill:#b6e9df;fill-opacity:.12}
.ep-feature .ep-scene [data-ep-edge]{stroke:#abdad6;stroke-width:1.45px}
.ep-feature .ep-scene [data-ep-built]{stroke:#ffb971;stroke-width:3px}
.ep-feature .ep-scene [data-ep-selection]{stroke:#fff6d6}
.ep-feature .ep-scene [data-ep-point] circle:not([fill=transparent]){fill:#d5eeea;r:2.6px}
.ep-feature .ep-scene [data-ep-point] text{fill:#d0e5df;font-size:12px;paint-order:stroke;stroke:#103e43;stroke-width:2px}
.ep-feature .ep-scene [data-ep-point]:is([data-ep-point=M],[data-ep-point=N],[data-ep-point=P],[data-ep-point=Q],[data-ep-point=R],[data-ep-point=S]) circle:not([fill=transparent]){fill:#f5a766;stroke:#fff4e0;stroke-width:1px;r:4.5px}
.ep-feature .ep-scene [data-ep-point]:is([data-ep-point=M],[data-ep-point=N],[data-ep-point=P],[data-ep-point=Q],[data-ep-point=R],[data-ep-point=S]) text{fill:#ffd0a6;font-size:16px}
.ep-feature .ep-scene [data-ep-point].selected circle:not([fill=transparent]){fill:#fff;stroke:#e97e35;stroke-width:3px;r:7px}
#textbook-app .topic-bridge{background:#fffefa;border:1px solid #cfdbd6;border-left:4px solid #b8612f;padding:.6rem 1rem;border-radius:.6rem;margin:.75rem 0}
#textbook-app .topic-bridge p{margin:.35rem 0;font-size:.95rem;line-height:1.45}
#textbook-app .topic-bridge select{font-size:.95rem}
#textbook-app .topic-bridge a{color:#17575c;display:block;line-height:1.35;padding:.55rem 0;font-weight:650;overflow-wrap:anywhere}
#textbook-app .early-lesson-nav a,#textbook-app .course-nav a{overflow-wrap:anywhere;max-width:100%}
@media(max-width:860px){
 .ep-feature .ep-grid{grid-template-columns:1fr;grid-template-rows:auto auto auto}
 .ep-feature .ep-scene{grid-column:1;grid-row:2;padding:.25rem}
 .ep-feature .ep-scene svg{max-height:clamp(190px,31vh,290px)}
 .ep-feature .ep-heading{padding-top:.8rem}
 .ep-feature .ep-heading h2{font-size:clamp(1.55rem,6.7vw,2.12rem)}
 .ep-feature .ep-heading p{font-size:.93rem;margin:.35rem 0 .65rem}
 .ep-feature .ep-heading,.ep-feature .ep-control{padding-inline:.9rem}
 .ep-feature .ep-control{padding-top:.4rem}
 .ep-feature .ep-form button{padding:.45rem .65rem}
 .ep-feature .ep-point-buttons{gap:.2rem}
 #early-route .course-nav{gap:.2rem .65rem}
 #early-route .course-nav button{font-size:.82rem}
}
@media(max-width:410px){
 #textbook-app main:has(>.early-route)>h1{font-size:.93rem}
 .ep-feature .ep-heading .ep-note{font-size:.72rem;margin-bottom:.25rem}
 #early-route .course-nav{margin-bottom:.4rem}
 #early-route .course-nav button{font-size:.78rem}
 .ep-feature .ep-heading h2{font-size:1.43rem}
 .ep-feature .ep-scene svg{max-height:clamp(165px,26vh,250px)}
 .ep-feature .ep-form{margin-bottom:0}
 .ep-feature .ep-point-buttons{margin:.4rem 0}
 .ep-feature .ep-heading,.ep-feature .ep-control{padding-inline:.68rem}
 .ep-feature .ep-prompt,.ep-feature .ep-form button,.ep-feature .ep-form input{font-size:.91rem}
 .ep-feature .ep-heading p{font-size:.87rem}
 .ep-feature .ep-point-buttons button{font-size:.95rem;padding:0}
}
`;
 doc.head.append(style);
}
function create({doc,catalog,available,open,home,storage,math,reader}){
 if(catalog.book.id!==BOOK)return null;
 const groups=group(catalog,available),all=groups.flatMap(g=>[...g.theory,...g.exercises]);
 // Keep the introductory route distinct. Later chapters use only reviewed
 // entries, in textbook order, without borrowing the introductory exercises.
 const published=catalog.entries.filter(e=>available.has(e.id)||reader?.cards.has(e.id))
  .map(e=>reader?.cards.has(e.id)?{...e,title:reader.cards.get(e.id).heading}:e);
 const chapters=[...new Set(published.map(e=>e.source.chapter))].map(chapter=>{
  const pool=published.filter(e=>e.source.chapter===chapter&&stageOf(e.source)<0);
  const byNumber=(a,b)=>Number(a.source.point||a.source.exercise)-Number(b.source.point||b.source.exercise)||a.id.localeCompare(b.id,'ru',{numeric:true});
  const theory=pool.filter(e=>e.kind==='theory').sort(byNumber);
  const tasks=pool.filter(e=>e.source.collection==='main').sort(byNumber);
  const checks=pool.filter(e=>e.source.collection==='selfcheck');
  const extras=pool.filter(e=>['ege','practical','research'].includes(e.source.collection));
  return {chapter,theory,tasks,checks,extras,entries:[...theory,...tasks,...checks,...extras]};
 }).filter(c=>c.entries.length);
 const practice=root.AtanasyanPractice?.create({doc,storage,math})||null;
 const prefix='mathexam.atanasyan.early.v1.';
 function read(k){try{return storage?.getItem(k)||'';}catch{return '';}}
 function write(k,v){try{storage?.setItem(k,v);}catch{/* navigation remains usable */}}
 const el=(tag,value,attrs={})=>{const n=doc.createElement(tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(value!==undefined)n.textContent=value;return n;};
 function button(text,fn,attrs={}){const b=el('button',text,{type:'button',...attrs});b.addEventListener('click',fn);return b;}
 function link(text,href){return el('a',text,{href});}
 function outcome(entry){
  if(reader?.cards.has(entry.id))return reader.outcome(entry.id);
  try{
   const s=JSON.parse(read('mathExamTextbook.v1:'+BOOK+':'+entry.id+':r'+entry.revision));
   return s?.checkedWith==='independent'?'самостоятельно':s?.checkedWith==='corrected'?'после исправления':s?.checkedWith==='assisted'?'с помощью':s?.draft?.trim()?'есть запись':'';
  }catch{return '';}
 }
 function entryButton(entry){
  const prefix=reader?.cards.has(entry.id)?root.BookReader.title(reader.cards.get(entry.id)):entry.source.collection==='main'?'№ '+entry.source.exercise+(entry.source.subpart?' '+entry.source.subpart:''):entry.source.collection==='selfcheck'?'Вопрос '+entry.source.exercise:'П. '+entry.source.point;
  const b=button(prefix+' · '+entry.title,()=>visit(entry.id),{'data-early-lesson':entry.id});
  const status=outcome(entry);if(status)b.append(el('small',' — '+status,{class:'early-outcome'}));
  return b;
 }
 function visit(id){
  if(open(id)){
   const heading=doc.querySelector('.textbook-lesson-header h1');
   if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});heading.parentNode.scrollIntoView?.({block:'start'});}
  }
 }
 function jumpToPractice(){
  const panel=doc.getElementById('early-practice');
  if(panel){panel.tabIndex=-1;panel.focus({preventScroll:true});panel.scrollIntoView?.({block:'start'});}
 }
 function boardLink(lesson){
  return link('Карточка учебника на общей доске','/trainers/trainer-board.html?trainer='+encodeURIComponent('/stereo-course/textbook/#'+lesson.id));
 }
 // The same edition is indexed in both courses. These are the textbook's
 // paragraph boundaries for the remaining main exercises. Additional problems
 // are matched to the chapter only, never inferred from the page number.
 const intervals=[[466,502,56,59],[503,517,60,62],[557,563,63,64],[564,591,65,67],[592,612,68,70],[637,681,71,75],[682,718,76,79],[719,730,80,84],[816,835,85,89],[836,850,90,94],[851,862,95,96],[863,870,97,99]];
 const workshop=typeof doc.defaultView.fetch==='function'?doc.defaultView.fetch('../data/course.json')
  .then(response=>response.ok?response.json():null)
  .then(course=>course?.units?.length===39?course:null).catch(()=>null):null;
 function unitLink(unit){
  const range=unit.points.length===1?unit.points[0]:unit.points[0]+'–'+unit.points.at(-1);
  return link('П. '+range+' · '+unit.title+' →','../#'+unit.id);
 }
 function renderWorkshop(parent){
  const bridge=el('div',undefined,{class:'topic-bridge',id:'workshop-map'});
  parent.append(bridge);bridge.hidden=true;
  workshop?.then(course=>{
   if(!course){
    bridge.replaceChildren(link('Темы учебника в пространственной мастерской →','../'));bridge.hidden=false;
    return;
   }
   const select=el('select',undefined,{id:'workshop-point'});
   const output=el('div',undefined,{'aria-live':'polite'});
   for(const unit of course.units)for(const item of unit.source)select.append(el('option',item.point+'. '+item.title,{value:item.point}));
   function refresh(){
    const point=Number(select.value),unit=course.units.find(u=>u.points.includes(point));
    output.replaceChildren();
    if(!unit)return;
    const entry=published.find(e=>e.source.collection==='theory'&&Number(e.source.point)===point);
    if(entry)output.append(button('Открыть пункт '+point+' в задачнике',()=>visit(entry.id),{class:'early-primary'}));
    output.append(unitLink(unit));
   }
   select.addEventListener('change',refresh);
   bridge.append(el('label','Все 99 пунктов учебника',{for:select.id}),select,el('p','В пространственной мастерской 39 тем с моделями и тренировкой. Выбери пункт, чтобы изучить его по шагам.'),output);
   refresh();bridge.hidden=false;
   const input=doc.getElementById('catalog-search');
   if(!input||input.dataset.workshopBound)return;
   input.dataset.workshopBound='true';
   const related=el('aside',undefined,{class:'topic-bridge','aria-live':'polite'});
   const filters=input.closest('.catalog-filters');filters.after(related);
   const filter=name=>filters.querySelector('#catalog-'+name).value;
   function update(){
    related.replaceChildren();related.hidden=true;
    const match=input.value.trim().match(/^(?:№\s*)?(\d+)$/);
    if(!match)return;
    const number=Number(match[1]);
    const chapter=filter('chapter'),type=filter('kind'),collection=filter('collection');
    const missing=catalog.entries.find(e=>e.source.collection==='main'&&Number(e.source.exercise)===number&&!available.has(e.id)&&!reader?.cards.has(e.id));
    const theory=type==='theory'||collection==='theory'||(!type&&!collection&&number>=60&&number<=99);
    let units=[],line='';
    if(theory&&number>=1&&number<=99&&(!type||type==='theory')&&(!collection||collection==='theory')){
     const source=catalog.entries.find(e=>e.source.collection==='theory'&&Number(e.source.point)===number)?.source;
     if(!source||chapter&&source.chapter!==chapter)return;
     line='Для повторения пункта '+number+' можно открыть модель в мастерской.';
     units=course.units.filter(u=>u.points.includes(number));
    }else if(missing&&(!type||type==='exercise')&&(!collection||collection==='main')&&(!chapter||missing.source.chapter===chapter)){
     const boundaries=intervals.find(([first,last])=>number>=first&&number<=last);
     const chapterNo=['','I','II','III','IV','V','VI','VII','VIII'].indexOf(missing.source.chapter.split('.')[0]);
     units=course.units.filter(u=>u.chapter===chapterNo&&(!boundaries||u.points.some(p=>p>=boundaries[2]&&p<=boundaries[3])));
     line='Разбор № '+number+' ещё готовится. Можно повторить материал '+(boundaries?'параграфа':'главы')+' в мастерской.';
    }
    if(units.length){
     related.append(el('p',line),...units.map(unitLink));related.hidden=false;
    }
   }
   input.addEventListener('input',update);filters.addEventListener('change',update);update();
  });
 }
 function renderHome(){
  installReadingTheme(doc);
  const refreshCounts=[];
  const panel=el('section',undefined,{id:'early-route',class:'early-route','aria-label':'Последовательный курс до двугранного угла'});

  const nav=el('nav',undefined,{class:'course-nav','aria-label':'Быстрый переход'});
  nav.append(button('По номеру',()=>doc.getElementById('catalog-search')?.focus()),button('Пункты 1–99',()=>doc.querySelector('#workshop-map select,#workshop-map a')?.focus()),
   button('Главы',()=>doc.getElementById('textbook-chapters')?.focus()));
  if(reader){
   nav.append(link('Погорелов 10–11 →','../pogorelov-10-11/'));
   const review=[...reader.cards.values()].filter(c=>reader.mark(c.id)==='review');
   if(review.length)nav.append(button('Повторить · '+review.length,()=>visit(review[0].id)));
  }
  panel.append(nav);
  const last=read(prefix+'last'),resume=published.find(e=>e.id===last);
  if(resume){
   const state=practice?.progress(resume);
   panel.append(button('Продолжить: '+resume.title,()=>visit(resume.id),{class:'early-primary'}));
   if(state?.unfinished>=0)panel.append(button('Вернуться к тренировке',()=>{if(open(resume.id))jumpToPractice();}));
  }
  const sectionLesson=available.get('theory-014');
  if(sectionLesson&&practice){
   const featured=practice.render(sectionLesson,{open:()=>visit(sectionLesson.id),update:()=>refreshCounts.forEach(fn=>fn())});
   if(featured)panel.append(featured);
  }
  renderWorkshop(panel);
  panel.append(el('h2','Стереометрия: от первой аксиомы до двугранного угла'),button('Начать с первой темы',()=>visit(all[0].id),{class:'early-primary'}));
  panel.append(el('p',all.length+' доступных карточек · пункты 1–22 · задачи 1–176',{class:'early-count'}));
  panel.append(el('p','Выбери ступень. В каждом пункте можно изучить теорию, решить задачу по шагам и проверить себя. Результаты тренировок сохраняются в этом браузере отдельно от задач учебника.'));
  const grid=el('div',undefined,{class:'early-grid'});
  for(const g of groups){
   const box=el('article',undefined,{class:'early-stage'});box.append(el('h3',g.name),el('p',g.goal),el('small','Пункты '+(g.points[0]===g.points[1]?g.points[0]:g.points.join('–'))+' · № '+g.tasks.join('–')+' · '+(g.theory.length+g.exercises.length)+' карточек'));
   if(g.theory[0])box.append(button('Начать теорию →',()=>visit(g.theory[0].id),{class:'early-primary'}));
   const topics=[...new Set(g.theory.map(e=>e.source.point))].map(point=>{
    const entry=g.theory.find(e=>e.source.point===point);
    return {entry,progress:practice?.progress(entry)};
   }).filter(t=>t.progress);
   if(topics.length){
    const status=el('small',undefined,{class:'early-outcome'});
    const refresh=()=>{
    topics.forEach(t=>{t.progress=practice.progress(t.entry);});
    const count=k=>topics.reduce((n,t)=>n+t.progress[k],0);
    const next=topics.find(t=>t.progress.unfinished>=0)||topics.find(t=>t.progress.done<t.progress.total)||topics[0];
    const label=count('done')===count('total')?'Повторить практику':'К практике';
    status.textContent='Решено упражнений '+count('done')+' из '+count('total')+' · самостоятельно '+count('independent');
    direct.textContent=label+' · п. '+next.entry.source.point;
    direct.onclick=()=>{if(open(next.entry.id))jumpToPractice();};
    };
    const direct=el('button',undefined,{type:'button'});
    refresh();refreshCounts.push(refresh);
    box.append(status,direct);
   }
   const sections=[['Теория и практика',g.theory],['Задачи учебника',g.exercises]];
   for(const [name,entries] of sections){
    const d=el('details',undefined,{class:'early-list'});d.append(el('summary',name+' · '+entries.length));
    for(const entry of entries)d.append(entryButton(entry));
    box.append(d);
   }
   if(g.missing.length)box.append(el('p','В каталоге ещё не готовы '+g.missing.length+' карточек.',{class:'early-note'}));
   if(g.index===4)box.append(link('Открыть практикум «Сечения с нуля»','../sections/'));
   grid.append(box);
  }
  panel.append(grid);
  const self=catalog.entries.filter(e=>e.source.collection==='selfcheck'&&/^I\./.test(e.source.chapter||'')&&available.has(e.id));
  if(self.length){const d=el('details');d.append(el('summary','Вопросы для самопроверки главы I'));for(const e of self)d.append(entryButton(e));panel.append(d);}
  const later=el('section',undefined,{id:'textbook-chapters',tabindex:'-1'});
  later.append(el('h2','Следующие главы и самопроверка'),el('p','Выбери раздел, чтобы перейти к опубликованным карточкам. Нужный номер можно найти в каталоге ниже.'));
  for(const {chapter,theory,tasks,checks,extras}of chapters){
   if(!theory.length&&!tasks.length&&!extras.length)continue;
   const details=el('details',undefined,{class:'early-list'});
   details.append(el('summary',chapter));
   for(const [title,items] of [['Пункты теории',theory],['Задачи',tasks],['Самопроверка',checks],['Практика',extras]]){
    if(!items.length)continue;
    const section=el('details',undefined,{class:'early-list'});
    section.append(el('summary',title+' · '+items.length));
    // Populate long lists only when the student chooses the section.
    section.addEventListener('toggle',()=>{
     if(section.open&&section.children.length===1)for(const e of items)section.append(entryButton(e));
    });
    details.append(section);
   }
   later.append(details);
  }
  panel.append(later);
  return panel;
 }
 function renderHeader(lesson){
  write(prefix+'last',lesson.id);
  const index=all.findIndex(e=>e.id===lesson.id);if(index<0)return null;
  const stage=groups[stageOf(lesson.source)],bar=el('nav',undefined,{class:'early-lesson-nav','aria-label':'Учебный маршрут'});
  const label=el('span',stage.name+' · '+(index+1)+' / '+all.length,{class:'early-position'});
  const prev=button('← Предыдущая',()=>visit(all[index-1].id));prev.disabled=index===0;
  const next=button('Следующая →',()=>visit(all[index+1].id));next.disabled=index===all.length-1;
  bar.append(label,prev,button('К ступеням',()=>{home();doc.getElementById('early-route')?.scrollIntoView?.({block:'start'});}),next);
  const direct=stage.theory.concat(stage.exercises),select=el('select',undefined,{'aria-label':'Перейти к карточке этой ступени'});
  for(const e of direct)select.append(el('option',(e.source.collection==='main'?'№ '+e.source.exercise:'П. '+e.source.point)+' · '+e.title,{value:e.id}));
  select.value=lesson.id;select.addEventListener('change',()=>visit(select.value));bar.append(select,boardLink(lesson));
  if(practice&&(lesson.kind==='theory'||root.AtanasyanPracticeData?.supplements[lesson.id]))bar.append(button('Пошаговая практика ↓',jumpToPractice,{class:'early-primary'}));
  return bar;
 }
 function renderAction(lesson){
  if(stageOf(lesson.source)<0||lesson.kind!=='theory')return null;
  const point=Number(lesson.source.point),box=el('section',undefined,{class:'early-action'});
  box.append(el('strong','Сначала посмотри на рисунок'),el('p',actions[point]||'Найди объекты, данные в условии.'));
  if(point===14)box.append(link('Построить сечение самостоятельно в практикуме','../sections/'));
  return box;
 }
 function renderDihedralConstruction(){
  const wrap=el('section',undefined,{class:'early-lab','data-dihedral-construction':'1'});
  wrap.append(el('h3','Построй линейный угол сам'),el('p','Выбери общее ребро двух полуплоскостей, затем два луча из точки O, перпендикулярных этому ребру.'));
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 380 260');svg.setAttribute('role','img');svg.setAttribute('aria-label','Две полуплоскости, ребро и варианты лучей из точек O и P');wrap.append(svg);
  const controls=el('div',undefined,{class:'early-controls'}),feedback=el('p',undefined,{class:'early-feedback',role:'status','aria-live':'polite'});
  let round=0,t=-.65,edge='',left='',right='',solved=false,transferred=false;
  const angles=[120,65],groups=[];
  const iso=([x,y,z])=>[190+62*x-37*y,165-12*x-13*y-66*z];
  function shape(tag,attrs){const n=doc.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);return n;}
  function line(a,b,stroke,width=2){const A=iso(a),B=iso(b);shape('line',{x1:A[0],y1:A[1],x2:B[0],y2:B[1],stroke,'stroke-width':width,'stroke-linecap':'round'});}
  function label(p,name,color,dx=4,dy=-5){const [x,y]=iso(p);shape('text',{x:x+dx,y:y+dy,fill:color,'font-size':14,'font-weight':650}).textContent=name;}
  function plane(u,fill){shape('polygon',{points:[[-2,0,0],[2,0,0],[2,1.9*u[1],1.9*u[2]],[-2,1.9*u[1],1.9*u[2]]].map(p=>iso(p).join(',')).join(' '),fill,stroke:'#8296a8'});}
  function draw(){
   const m=dihedralModel(angles[round],t,round);svg.replaceChildren();plane(m.u,'#dbeafa');plane(m.v,'#f8dfd8');
   const blue='#235ca7',red='#bf3f37',ink='#263a4b';
   line(m.C,m.D,ink,edge==='CD'?4:2);label(m.C,'C',ink,-12,10);label(m.D,'D',ink);
   for(const [p,id]of [[m.O,'O'],[m.P,'P']]){const [cx,cy]=iso(p);shape('circle',{cx,cy,r:4,fill:ink});label(p,id,ink,-4,16);}
   for(const [rays,selected,color] of [[m.left,left,blue],[m.right,right,red]])for(const ray of rays){
    line(ray.from,ray.to,color,selected===ray.id?4:1.5);label(ray.to,ray.id,color);
   }
   if(solved){
    for(const u of [m.u,m.v]){
     const A=[t+.14,0,0],B=[t+.14,.14*u[1],.14*u[2]],U=[t,.14*u[1],.14*u[2]];line(A,B,ink,1.5);line(B,U,ink,1.5);
    }
   }
   for(const g of groups)for(const [value,b] of g.buttons)b.setAttribute('aria-pressed',String(g.read()===value));
  }
  function choose(title,options,read,write){
   const group=el('div',undefined,{role:'group','aria-label':title}),buttons=[];
   group.append(el('p',title));
   for(const value of options){const b=button(value,()=>{write(value);solved=false;transferred=false;feedback.textContent='';move.disabled=true;next.disabled=true;draw();},{'aria-pressed':'false'});b.style.minHeight='44px';buttons.push([value,b]);group.append(b);}
   groups.push({read,buttons});controls.append(group);
  }
  choose('Ребро',['CD','CA1','DB1'],()=>edge,v=>edge=v);
  choose('Луч в синей полуплоскости',['A1','A2','A3'],()=>left,v=>left=v);
  choose('Луч в красной полуплоскости',['B1','B2','B3'],()=>right,v=>right=v);
  const check=button('Проверить построение',()=>{
   const result=checkDihedral(dihedralModel(angles[round],t,round),edge,left,right);
   solved=result.status==='correct';move.disabled=!solved||transferred;next.disabled=!(solved&&transferred&&round===0);
   feedback.dataset.result=solved?'correct':'retry';
   feedback.textContent=solved?'Оба луча перпендикулярны ребру. Линейный угол: '+result.angle.toFixed(0)+'°. '+(transferred?'Мера не изменилась.':'Теперь перенеси O вдоль ребра.'):
    {edge:'Ребро — общая прямая двух полуплоскостей.',missing:'Выбери оба луча.',origin:'Оба луча должны начинаться в O, не в P.',perpendicular:'Один из лучей наклонён к ребру. Нужны два перпендикуляра.',face:'Проверь принадлежность луча нужной полуплоскости.'}[result.status];
   draw();
  });
  const move=button('Перенести O',()=>{
   if(!solved)return;const old=checkDihedral(dihedralModel(angles[round],t,round),edge,left,right);t=t<0?.45:-.65;
   const moved=checkDihedral(dihedralModel(angles[round],t,round),edge,left,right);
   transferred=old.status==='correct'&&moved.status==='correct'&&Math.abs(old.angle-moved.angle)<1e-9;
   feedback.textContent=transferred?'До переноса: '+old.angle.toFixed(0)+'°. После переноса: '+moved.angle.toFixed(0)+'°. Мера сохраняется.':'Проверь построение.';
   move.disabled=true;next.disabled=!(transferred&&round===0);draw();
  });
  const next=button('Новая конфигурация',()=>{
   if(!transferred||round!==0)return;round=1;t=-.65;edge=left=right='';solved=transferred=false;move.disabled=next.disabled=true;
   feedback.textContent='Теперь построй угол на новом чертеже без прежнего выбора.';feedback.dataset.result='';draw();
  });
  move.disabled=next.disabled=true;
  for(const b of [check,move,next])b.style.minHeight='44px';
  controls.append(check,move,next);wrap.append(controls,feedback,el('p','Отдельное исследование; не засчитывается как решение задачи учебника.',{class:'early-note'}));draw();return wrap;
 }
 function renderLab(lesson){
  if(lesson.kind!=='theory'||stageOf(lesson.source)<0)return null;
  const point=Number(lesson.source.point);
  const mode=point===9?'skew':point===17?'normal':point===19||point===21?'projection':point===20?'three':point===22?'dihedral':null;
  if(!mode)return null;
  // One lab per concept, not duplicate labs on the example cards.
  if(lesson.id!=='theory-'+String(point).padStart(3,'0'))return null;
  const wrap=el('details',undefined,{class:'early-lab'});wrap.append(el('summary','Лаборатория: попробуй сам'));
  const title={skew:'Угол между скрещивающимися прямыми',normal:'Два направления в плоскости',projection:'Наклонная, её проекция и перпендикуляр',three:'Три перпендикуляра',dihedral:'Поперёк ребра'}[mode];
  wrap.append(el('h3',title));
  const task={skew:'Установи направление 120°. Перенеси верхнюю прямую к нижней. Какой меньший угол между прямыми?',normal:'Сделай наклон по X равным нулю, а по Y — ненулевым. Проверь: достаточно ли одного прямого угла?',projection:'Установи высоту 3 и проекцию 4. Найди длину наклонной, затем проверь построение.',three:'Сделай прямую BC перпендикулярной проекции BH. Проверь, что происходит с наклонной BA.',dihedral:'Построй линейный угол 120°. Передвинь точку O вдоль ребра: изменится ли мера?'}[mode];
  wrap.append(el('p',task,{class:'early-task'}));
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 380 260');svg.setAttribute('role','img');svg.setAttribute('aria-label',title);wrap.append(svg);
  const controls=el('div',undefined,{class:'early-controls'}),feedback=el('p',undefined,{class:'early-feedback',role:'status'});
  const vars={a:45,b:4,h:3,x:2,y:2,t:40,o:0,show:false,moved:false};
  function range(key,label,min,max,value){
   vars[key]=value;const l=el('label',label+' '),v=el('output',String(value)),input=el('input',undefined,{type:'range',min:String(min),max:String(max),step:'1','aria-label':label});input.value=String(value);
   l.append(v,input);controls.append(l);input.addEventListener('input',()=>{if(key==='a')vars.moved=false;if(key==='o'&&vars.show&&vars.o!==Number(input.value))vars.moved=true;vars[key]=Number(input.value);v.textContent=input.value;feedback.textContent='';draw();});
  }
  function shape(tag,attrs){const n=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);return n;}
  const blue='#235ca7',red='#bf3f37',green='#16745d',ink='#263a4b';
  // Fixed isometric projection. Numerical geometry never uses screen lengths.
  const iso=([x,y,z])=>[173+38*x-29*y,176-16*x-12*y-33*z];
  function line(a,b,color=ink,dash=''){const A=iso(a),B=iso(b);shape('line',{x1:A[0],y1:A[1],x2:B[0],y2:B[1],stroke:color,'stroke-width':3,'stroke-linecap':'round',...(dash?{'stroke-dasharray':dash}:{})});}
  function poly(ps,fill){shape('polygon',{points:ps.map(p=>iso(p).join(',')).join(' '),fill,stroke:'#91a8ba','stroke-width':1});}
  function label(p,name,color=ink,dx=5,dy=-6){const [x,y]=iso(p);const n=shape('text',{x:x+dx,y:y+dy,fill:color,'font-size':15,'font-weight':650});n.textContent=name;}
  function pointAt(p,name,color=ink,dx=5,dy=-6){const [cx,cy]=iso(p);shape('circle',{cx,cy,r:4,fill:color});label(p,name,color,dx,dy);}
  function text2(x,y,value,color=ink){const n=shape('text',{x,y,fill:color,'font-size':14,'font-weight':650});n.textContent=value;}
  function square(vertex,u,v,tag){
   const add=(p,q)=>p.map((c,i)=>c+.28*q[i]);
   const p=add(vertex,u),q=add(vertex,v);
   shape('polyline',{points:[p,add(p,v),q].map(p=>iso(p).join(',')).join(' '),fill:'none',stroke:ink,'stroke-width':2,'data-right-angle':tag});
  }
  function base(){poly([[-2,-2,0],[2,-2,0],[2,2,0],[-2,2,0]],'#e6edf4');}
  function draw(){
   svg.replaceChildren();
   const {a,b,h,x,y,t,o,show}=vars;
   if(mode==='skew'){
    const v=[Math.cos(a*deg)*1.7,Math.sin(a*deg)*1.7,0],q=[0,0,2];
    base();line([-1.8,0,0],[1.8,0,0],blue);line([-v[0],-v[1],2],[v[0],v[1],2],red);
    label([1.8,0,0],'a',blue);label([v[0],v[1],2],'b',red);
    if(show){line(q,[0,0,0],ink,'5 5');line([-v[0],-v[1],0],[v[0],v[1],0],red);pointAt([0,0,0],'O');text2(12,242,'В одной плоскости: a и b′');}
    else text2(12,242,'Прямые лежат в разных плоскостях');
   }else if(mode==='normal'){
    base();line([-1.8,0,0],[1.8,0,0],blue);line([0,-1.8,0],[0,1.8,0],green);
    const a=[x/3,y/3,2.2];line([0,0,0],a,red);pointAt(a,'A',red);pointAt([0,0,0],'O');
    label([1.8,0,0],'X',blue);label([0,1.8,0],'Y',green);
    if(show){
     const norm=Math.hypot(...a),direction=a.map(v=>v/norm);
     if(x===0)square([0,0,0],[1,0,0],direction,'XOA');
     if(y===0)square([0,0,0],[0,1,0],direction,'YOA');
     text2(12,220,x===0?'OA ⟂ OX':'OA не ⟂ OX',blue);text2(12,242,y===0?'OA ⟂ OY':'OA не ⟂ OY',green);}
   }else if(mode==='projection'||mode==='three'){
    base();const H=[0,0,0],A=[0,0,h/2],B=[b/2,0,0];line(H,A,green);line(H,B,blue);line(A,B,red);
    pointAt(A,'A',red);pointAt(H,'H',green,-13,15);pointAt(B,'B',blue);
    // A right-angle mark at H in the actual vertical plane.
    line([.18,0,0],[.18,0,.18],green);line([.18,0,.18],[0,0,.18],green);
    if(mode==='three'){const C=[B[0]+1.2*Math.cos(t*deg),1.2*Math.sin(t*deg),0];line(B,C,ink);pointAt(C,'C');if(show){
     if(t===90){
      square(B,[-1,0,0],[0,1,0],'HBC');
      const length=Math.hypot(h,b);
      square(B,[-b/length,0,h/length],[0,1,0],'ABC');
     }
     text2(12,222,t===90?'BC ⟂ BH':'BC не ⟂ BH');text2(12,243,t===90?'BC ⟂ BA':'BC не ⟂ BA');}}
    else if(show){const m=geometry.projection(h,b);text2(12,222,'AH = '+h+'; HB = '+b+'; AB ≈ '+m.length.toFixed(2));text2(12,243,'∠ABH ≈ '+m.angle.toFixed(1)+'°');}
   }else{
    // Edge is the X axis. Each ray belongs to its half-plane and is orthogonal to X.
    const u=[0,1.75,0],v=[0,1.75*Math.cos(a*deg),1.75*Math.sin(a*deg)];
    poly([[-1.8,0,0],[1.8,0,0],[1.8,u[1],0],[-1.8,u[1],0]],'#dbeafa');
    poly([[-1.8,0,0],[1.8,0,0],[1.8,v[1],v[2]],[-1.8,v[1],v[2]]],'#f8dfd8');
    line([-1.8,0,0],[1.8,0,0],ink);label([-1.8,0,0],'C',ink,-12,12);label([1.8,0,0],'D',ink);
    const O=[o/10,0,0],U=[O[0],u[1],u[2]],V=[O[0],v[1],v[2]];pointAt(O,'O');
    if(show){line(O,U,blue);line(O,V,red);pointAt(U,'A',blue);pointAt(V,'B',red);
     // Draw each right-angle symbol in its own face before projecting it.
     // Opposite directions along CD keep the two symbols apart at small openings.
     for (const [ray, tip, sign, color] of [['OA', U, 1, blue], ['OB', V, -1, red]]) {
      const side = .24;
      const alongEdge = [O[0] + sign * side, 0, 0];
      const alongRay = [O[0], tip[1] * side / 1.75, tip[2] * side / 1.75];
      const corner = [alongEdge[0], alongRay[1], alongRay[2]];
      shape('polyline', {
       points: [alongEdge, corner, alongRay].map(p => iso(p).join(',')).join(' '),
       fill: 'none', stroke: color, 'stroke-width': 1.8, 'stroke-linejoin': 'round',
       'data-perpendicular-ray': ray
      });
     }
     const cx=309,cy=194,r=43,ex=cx+r*Math.cos(a*deg),ey=cy-r*Math.sin(a*deg);
     shape('line',{x1:cx,y1:cy,x2:cx+r,y2:cy,stroke:blue,'stroke-width':3});
     shape('line',{x1:cx,y1:cy,x2:ex,y2:ey,stroke:red,'stroke-width':3});
     shape('path',{d:'M '+(cx+18)+' '+cy+' A 18 18 0 0 0 '+(cx+18*Math.cos(a*deg))+' '+(cy-18*Math.sin(a*deg)),fill:'none',stroke:ink,'stroke-width':2});
     text2(254,231,'Вид поперёк CD');text2(290,250,a+'°');
    }else text2(12,242,'Найди ребро CD и точку O');
   }
  }
  if(mode==='skew')range('a','Направление верхней прямой, °',15,165,45);
  if(mode==='normal'){range('x','Наклон по X',-3,3,2);range('y','Наклон по Y',-3,3,2);}
  if(mode==='projection'){range('h','Высота AH',1,5,2);range('b','Проекция HB',1,4,3);}
  if(mode==='three'){range('t','Угол между BC и направлением HB, °',15,165,40);}
  if(mode==='dihedral'){range('a','Раскрытие граней, °',15,165,45);range('o','Положение O на ребре',-15,15,0);}
  const showButton=button({skew:'Перенести прямую',normal:'Показать две проверки',projection:'Показать длины и угол',three:'Проверить перпендикулярность',dihedral:'Построить линейный угол'}[mode],()=>{vars.show=true;draw();});
  const answer=el('input',undefined,{type:'text',inputmode:'decimal','aria-label':'Числовой ответ',placeholder:mode==='projection'?'Длина наклонной AB':'Угол в градусах'});
  answer.addEventListener('input',()=>{feedback.textContent='';});
  if(['skew','projection','dihedral'].includes(mode))controls.append(answer);
  const check=button('Проверить действие',()=>{
   const {a,b,h,x,y,t,show}=vars;const entered=answer.value.trim(),has=entered!=='';
   const valid=expected=>has&&math.classifyAnswer(entered,mode==='projection'?[String(expected)]:[String(expected),expected+'°']).status==='correct';
   let ok=false,why='';
   if(mode==='skew'){ok=show&&a===120&&valid(geometry.skew(a));why=a!==120?'Установи направление верхней прямой 120°.':!show?'Перенеси верхнюю прямую к нижней.':valid(120)?'Получился больший из двух углов. Найди смежный с ним угол.':'Сравни 120° и смежный с ним угол. Введи меньший из двух.';}
   if(mode==='normal'){ok=x===0&&y!==0;why='Для контрпримера нужен прямой угол с OX, но не с OY. Нужны две пересекающиеся прямые.';}
   if(mode==='projection'){ok=h===3&&b===4&&valid(5);why=h!==3||b!==4?'Установи AH=3 и HB=4.':valid(25)?'Получен квадрат AB. Найди длину.':valid(7)?'Ты сложил катеты. Примени теорему Пифагора к их квадратам.':'Введи длину гипотенузы AB прямоугольного треугольника AHB.';}
   if(mode==='three'){ok=t===90;why='Меняй направление BC, пока оно не станет перпендикулярным BH. По теореме о трёх перпендикулярах тогда BC⊥BA.';}
   if(mode==='dihedral'){ok=show&&vars.moved&&a===120&&valid(120);why=a!==120?'Установи раскрытие граней 120°.':!show?'Построй два перпендикуляра к ребру из O.':!vars.moved?'Теперь перемести точку O вдоль ребра.':valid(60)?'Ты нашёл острый угол между плоскостями. Здесь сохраняй именно выбранные полуплоскости.':'Введи величину линейного угла после переноса O.';}
   feedback.textContent=ok?'Верно. Теперь объясни, почему это следует из определения или теоремы, а не из внешнего вида рисунка.':why;
   feedback.dataset.result=ok?'correct':'retry';
  });
  controls.append(showButton,check);wrap.append(controls,feedback,el('p','Учебная модель: измерения берутся из координат, а не из перспективного рисунка. Это отдельное исследование, не зачёт задачи учебника.',{class:'early-note'}));draw();if(mode==='dihedral')wrap.append(renderDihedralConstruction());return wrap;
 }
 function renderPractice(lesson){
  const practicePanel=practice?.render(lesson);
  if(stageOf(lesson.source)>=0)return practicePanel;
  const section=chapters.find(c=>c.entries.some(e=>e.id===lesson.id));
  if(!section)return null;
  const {entries,chapter}=section,index=entries.findIndex(e=>e.id===lesson.id);
  const nav=el('nav',undefined,{class:'course-nav','aria-label':'Продолжить главу'});
  nav.append(el('strong',chapter+' · '+(index+1)+' / '+entries.length));
  for(const [entry,label]of [[entries[index-1],'← Назад'],[entries[index+1],'Далее →']]){
   if(entry)nav.append(button(label,()=>visit(entry.id),{title:entry.title}));
  }
  nav.append(button('К главам',()=>{home();doc.getElementById('textbook-chapters')?.focus();}),boardLink(lesson));
  return nav;
 }
 return {renderHome,renderHeader,renderAction,renderLab,renderPractice,contains:lesson=>stageOf(lesson.source)>=0};
}
const api={stages,stageOf,group,geometry,create};
root.AtanasyanEarly=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
