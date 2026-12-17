// Small orthographic viewer. Each diagram is a new projection of fixed points,
// including the corners of right-angle markers. The workbook never infers
// perpendicularity by measuring pixels.
const space=(()=>{
const plus=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i])
const mul=(v,k)=>v.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const avg=vs=>mul(vs.reduce(plus),1/vs.length)
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const norm=v=>Math.hypot(...v),unit=v=>mul(v,1/norm(v))
const angle=t=>t*Math.PI/180
const lineKey=(a,b)=>a<b?a+b:b+a
const teal='#087b71',orange='#cb541f',blue='#244b9b'
const groups3={
 lift:{
  title:'Наклонная к плоскости',
  points:{K:[-2.1,-1.5,0],L:[2.1,-1.5,0],M:[2.1,1.65,0],N:[-2.1,1.65,0],A:[-1.15,-.6,2.5],H:[-1.15,-.6,0],B:[1.15,-.6,0],C:[1.15,1.1,0]},
  faces:['KLMN'],plain:true,extras:['AH','HB','AB','BC','AC','HC'],right:['AHB','HBC'],labels:'AHBC',init:24
 },
 cube:{
  title:'Куб',
  points:{A:[-1,-1,0],B:[1,-1,0],C:[1,1,0],D:[-1,1,0],E:[-1,-1,2],F:[1,-1,2],G:[1,1,2],H:[-1,1,2]},
  faces:['ABCD','EFGH','ABFE','BCGF','CDHG','DAEH'],extras:['AC','EG','AG','BD','BH'],right:['EAB','GCA'],labels:'ABCDEFGH',init:30
 },
 pyramid:{
  title:'Правильная пирамида',
  points:{A:[-1.35,-1.35,0],B:[1.35,-1.35,0],C:[1.35,1.35,0],D:[-1.35,1.35,0],S:[0,0,3.05],O:[0,0,0],M:[0,-1.35,0]},
  faces:['ABCD','SAB','SBC','SCD','SDA'],extras:['SO','SM','OM','OC','OA'],right:['SOM','SMA'],labels:'ABCDSOM',init:23
 },
 section:{
  title:'Сечение пирамиды',
  points:{A:[-1.4,-1.4,0],B:[1.4,-1.4,0],C:[1.4,1.4,0],D:[-1.4,1.4,0],S:[0,0,3.2],K:[-.7,-.7,1.6],L:[.7,-.7,1.6],M:[.7,.7,1.6],N:[-.7,.7,1.6]},
  faces:['ABCD','SAB','SBC','SCD','SDA'],extras:['KL','LM','MN','NK'],section:'KLMN',right:[],labels:'ABCDSKLMN',init:23
 },
 tetra:{
  title:'Правильный тетраэдр',
  points:{A:[-1.5,-Math.sqrt(3)/2,0],B:[1.5,-Math.sqrt(3)/2,0],C:[0,Math.sqrt(3),0],S:[0,0,Math.sqrt(6)],O:[0,0,0],M:[0,-Math.sqrt(3)/2,0]},
  faces:['ABC','ABS','BCS','CAS'],extras:['SO','CO','MO','SM','OA'],right:['SOM','SMA'],labels:'ABCSOM',init:29
 }
}
const trials={}
function add(ids,model,question,options,correct,why,extra){
 for(let id of ids.split(' '))trials[id]={model,question,options:options.split(' '),correct,why,extra:extra?.split(' ')||[]}
}
add('core-17 normal-07','lift','AH перпендикулярна плоскости HBC. Какой отрезок служит проекцией AB?','AH HB AB','HB','Точка B уже лежит в плоскости, а A проецируется в H. Соедини H и B.')
add('core-18 normal-08','lift','В каком угле виден наклон AB к плоскости HBC, если AH перпендикулярна ей?','BAH ABH ABC','ABH','Вершина угла — B. Луч BH идёт по проекции наклонной.')
add('core-19 normal-11','lift','AH перпендикулярна плоскости HBC, BC перпендикулярна HB. Какая наклонная из A перпендикулярна BC?','AC AB','AB','Проекция AB — отрезок HB. Применяем теорему о трёх перпендикулярах.','AC')
add('core-20 normal-01','lift','AH перпендикулярна плоскости HBC. Какой отрезок измеряет расстояние от A до этой плоскости?','AB AC AH','AH','Кратчайшее расстояние задаёт перпендикуляр AH.','AC')
add('normal-06','lift','AH перпендикулярна плоскости HBC. У какой наклонной проекция длиннее, если HB перпендикулярна BC?','AB AC','AC','Проекция AC — гипотенуза HC. Она длиннее катета HB.','AC HC')
add('core-22 vectors-12','cube','Какое ребро верхней грани параллельно AB и пересекает диагональ EG в точке E?','EF EH FG','EF','AB и EF — противоположные стороны грани ABFE. Угол FEG равен 45°.','EG')
add('core-23','cube','Какой отрезок соединяет вершины куба, не лежащие в одной грани?','AC AG EG','AG','AC и EG — диагонали граней. Для AG нужен ещё один катет CG.','AG AC EG')
add('core-24 poly-03 poly-04 poly-05','cube','Если ABCD — основание, какое ребро измеряет высоту этой призмы?','AB AE AD','AE','Все боковые рёбра куба перпендикулярны плоскости ABCD.')
add('normal-02 normal-05','cube','AE перпендикулярна плоскости ABCD. Какое из этих рёбер тоже перпендикулярно этой плоскости?','FG GH CG','CG','Боковые рёбра куба параллельны друг другу и перпендикулярны основанию.')
add('normal-04','cube','Какой отрезок может служить расстоянием от прямой EF до плоскости ABCD?','AF FB BC','FB','EF параллельна плоскости. Из точки F прямая FB перпендикулярна основанию.','AF')
add('normal-09 normal-10','cube','Грани ABFE и ABCD пересекаются по AB. Какая из прямых в грани ABFE перпендикулярна плоскости ABCD?','EF AE AF','AE','Грани перпендикулярны. AE перпендикулярна ребру AB и лежит в первой грани.','AF')
add('normal-15 normal-16','cube','Какой отрезок соединяет прямые AB и FG и перпендикулярен каждой из них?','BG BF AF','BF','B лежит на AB, F лежит на FG. Боковое ребро BF перпендикулярно обеим прямым.','BG AF')
add('parallel-03 poly-01','cube','Какое ребро общее у граней BCGF и ABFE?','AB BF CG','BF','У граней две общие вершины, B и F. Их плоскости пересекаются по прямой BF.')
add('parallel-06 parallel-09 parallel-10','cube','Какое из этих рёбер параллельно AD?','CG FG AB','FG','AD и FG имеют одно направление. Они лежат в общей диагональной плоскости ADGF.')
add('parallel-07','cube','Какая прямая скрещивается с прямой AB?','FG EF BC','FG','FG не пересекает AB и не параллельна ей. Две такие прямые в одной плоскости не лежат.')
add('parallel-11 parallel-12','cube','Какая прямая параллельна плоскости ABCD и не лежит в ней?','AB EF AE','EF','EF параллельна AB из плоскости основания и лежит в другой, параллельной грани.')
add('parallel-14 parallel-15 parallel-17','cube','Какая плоскость параллельна плоскости ABCD?','ABF EFG BCG','EFG','Верхняя и нижняя грани лежат в параллельных плоскостях.')
add('parallel-18','cube','Какой отрезок между плоскостями ABCD и EFGH параллелен AE и потому равен ему?','BG CG AC','CG','Две параллельные плоскости отсекают на параллельных прямых равные отрезки.','BG')
add('poly-02','cube','Какой отрезок не нужно считать при подсчёте рёбер для формулы Эйлера?','FG AC BF','AC','AC — диагональ грани. У куба 8 вершин, 12 рёбер и 6 граней.','AC')
add('poly-06','cube','Какая из этих диагоналей пересечёт пространственную диагональ AG в середине?','AC BH EG','BH','Две пространственные диагонали проходят через центр куба.','AG BH AC EG')
add('poly-10','cube','Плоскость проходит через AE и CG. Какая диагональ основания лежит в сечении?','BD AC BE','AC','Сечение ACGE — прямоугольник. На нижнем основании он содержит отрезок AC.','AC EG')
add('core-21 normal-20','pyramid','O — центр квадрата, M — середина AB. Какой угол измеряет двугранный угол при ребре AB?','SMO SOM SAO','SMO','В обеих гранях проводим перпендикуляры к AB через точку M. Получаем лучи MS и MO.')
add('core-25 poly-07','pyramid','Какой отрезок нужен для вычисления объёма при известной площади основания ABCD?','SA SM SO','SO','SO — перпендикуляр к плоскости основания. Именно эту высоту умножают на площадь и делят на три.')
add('core-26','pyramid','Какой отрезок в основании является проекцией бокового ребра SC?','OM OC BC','OC','Точка S проецируется в центр квадрата O, точка C остаётся на месте. OC — радиус описанной окружности.')
add('poly-08 poly-09','pyramid','M — середина AB. Что нужно умножить на половину периметра основания для получения боковой площади?','SO SM SA','SM','SM — высота боковой грани, или апофема. У правильной пирамиды все апофемы равны.')
add('poly-11','pyramid','Какой отрезок основания лежит в диагональном сечении SAC?','BC OM AC','AC','Две вершины основания A и C лежат в секущей плоскости, поэтому и вся диагональ AC лежит в ней.','AC')
add('core-27 poly-13 poly-20','section','Сечение KLMN параллельно ABCD. Какой отрезок соответствует AB в треугольнике SAB?','KL LM KN','KL','K и L лежат на SA и SB. Отрезок KL параллелен AB. В модели его длина вдвое меньше длины AB.')
add('poly-12','section','В плоскости сечения отмечены точки K, L, M, N. Какой отрезок целиком лежит в грани SBC?','KM LM KN','LM','L и M лежат на рёбрах SB и SC, принадлежащих одной грани.')
add('poly-19 normal-18','tetra','Основание ABC — равносторонний треугольник, O — его центр. Какой отрезок является высотой тетраэдра из S?','SM SA SO','SO','В правильном тетраэдре вершина равноудалена от вершин основания. Она проецируется в его центр O.')
add('normal-19','tetra','M — середина AB, O — центр основания. Какой отрезок задаёт расстояние от O до прямой AB?','OA OM SM','OM','Радиус вписанной в основание окружности OM перпендикулярен AB.')
function visible(spec,eye){
 const center=avg(Object.values(spec.points)),edges=new Map(),faces=[]
 for(let face of spec.faces){
  const vs=Array.from(face,p=>spec.points[p])
  let n=cross(sub(vs[1],vs[0]),sub(vs[2],vs[0]))
  if(dot(n,sub(avg(vs),center))<0)n=mul(n,-1)
  let front=spec.plain||dot(n,eye)>=-0.0001
  if(front)faces.push([face,n])
  for(let i=0;i<face.length;i++){
   const key=lineKey(face[i],face[(i+1)%face.length])
   edges.set(key,!!edges.get(key)||front)
  }
 }
 return {faces,edges}
}
let trial=null,selected='',yaw=0,tilt=24,drag=null
const name=option=>option.length===2?option:(['ABF','EFG','BCG'].includes(option)?'('+option+')':'∠'+option)
function draw(){
 if(!trial||!$('scene'))return
 const spec=groups3[trial.model],points=spec.points
 const a=angle(yaw),b=angle(tilt),c=Math.cos,s=Math.sin,eye=[s(a)*c(b),-c(a)*c(b),s(b)]
 const {faces,edges}=visible(spec,eye)
 const right=[c(a),s(a),0],up=cross(right,eye)
 const raw=v=>[dot(v,right),dot(v,up)]
 const xy=Object.values(points).map(raw),xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1])
 const ext=x=>Math.max(...x)-Math.min(...x)
 const scale=Math.min(425/ext(xs),252/ext(ys))
 const middle=x=>(Math.max(...x)+Math.min(...x))/2
 const project=v=>{const [x,y]=raw(v);return [(x-middle(xs))*scale+260,(y-middle(ys))*scale+162]}
 const pos=Object.fromEntries(Object.entries(points).map(([k,v])=>[k,project(v)]))
 const path=(str,color=blue,width=2.5,hidden=false,fill='none')=>'<path d="'+str+'" stroke="'+color+'" stroke-width="'+width+'" fill="'+fill+'" '+(hidden?'stroke-dasharray="6 6"':'')+'/>'
 const poly=(names,...args)=>path('M'+Array.from(names,x=>pos[x]).join('L')+'Z',...args)
 const seg=(names,...args)=>path('M'+Array.from(names,x=>pos[x]).join('L'),...args)
 let layers=[]
 for(const [face,n] of faces)layers.push(poly(face,'none',0,false,n[2]>0?'#d8e7ff':'#cbdffb'))
 for(const [edge,on] of edges)if(!on)layers.push(seg(edge,'#8198bc',2,true))
 if(spec.section)layers.push(poly(spec.section,teal,1.8,false,'#8ae4cb9c'))
 for(const [edge,on] of edges)if(on)layers.push(seg(edge,blue))
 const extras=[...new Set([...spec.extras,...trial.extra])]
 const shown=extras.filter(t=>trial.model!=='lift'&&trial.model!=='cube'||t.length===2&&trial.extra.includes(t)||trial.model==='lift'&&['AB','AH','HB','BC'].includes(t))
 for(const x of shown){
  const hidden=!spec.plain&&!spec.section&&!faces.some(([k])=>k.includes(x[0])&&k.includes(x[1]))
  layers.push(seg(x,teal,2.45,hidden))
 }
 for(const r of spec.right){
  const [p,o,q]=Array.from(r,k=>points[k])
  if(!shown.concat([...edges.keys()]).some(t=>lineKey(t[0],t[1])===lineKey(r[1],r[2]))&&trial.model==='cube')continue
  const u=mul(unit(sub(p,o)),.155),v=mul(unit(sub(q,o)),.155)
  layers.push(path('M'+[plus(o,u),plus(plus(o,u),v),plus(o,v)].map(project).join('L'),blue,1.65))
 }
 if(selected){
  const ink=selected===trial.correct?teal:orange
  layers.push(name(selected).startsWith('(')?poly(selected,ink,4,false,'#f5c97275'):seg(selected,ink,5))
 }
 let occupied=[]
 const pts=Array.from(spec.labels,k=>pos[k])
 for(const letter of spec.labels){
  const [x,y]=pos[letter]
  const center=[260,162]
  const direction=Math.atan2(y-center[1],x-center[0])
  let best,rank=1e6
  for(let radius of [18,25,33])for(let i=0;i<=16;i++){
   const a=direction+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8
   const p=[x+radius*c(a),y+radius*s(a)]
   if(p[0]<11||p[0]>509||p[1]<14||p[1]>310)continue
   const cost=occupied.filter(v=>norm(sub(p,v))<23).length*200+pts.filter(v=>norm(sub(p,v))<14).length*180+radius+i
   if(cost<rank){best=p;rank=cost}
  }
  if(!best)best=[x+10,y-9]
  occupied.push(best)
  layers.push('<circle cx="'+x+'" cy="'+y+'" r="3.6" fill="#1d448b"/><text x="'+best[0]+'" y="'+(best[1]+6)+'" text-anchor="middle" fill="#15264b" stroke="#eef5ff" paint-order="stroke" stroke-width="4" font-size="19" font-family="Arial, sans-serif">'+letter+'</text>')
 }
 $('scene').innerHTML=layers.join('')
}
function show(id){
 trial=trials[id]
 if(!trial)return
 const spec=groups3[trial.model]
 yaw=spec.init;tilt=24;selected='';drag=null
 popup(spec.title,'<section class="workshop"><div><svg id="scene" viewBox="0 0 520 324" fill="none" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="Модель. Поворачивай жестом или ползунками"></svg><div class="sliders"><label>Поворот<input type="range" id="yaw" min="-180" max="180" value="'+yaw+'"></label><label>Наклон<input type="range" id="tilt" min="10" max="68" value="24"></label></div></div><div class="quiz3"><p class="muted">Поверни модель и выбери ответ.</p><h3>'+esc(trial.question)+'</h3><div class="controls">'+trial.options.map(o=>btn('select3',name(o),'',o)).join('')+'</div><div id="result3" role="status"></div><button type="button" data-do="reset3" class="link">Вернуть исходный вид</button></div></section>','video')
 draw()
 const scene=$('scene')
 $('yaw').oninput=e=>{yaw=+e.target.value;draw()}
 $('tilt').oninput=e=>{tilt=+e.target.value;draw()}
 scene.onpointerdown=e=>{
  if(drag)return
  drag=[e.clientX,e.clientY,yaw,tilt,e.pointerId]
  scene.setPointerCapture(e.pointerId)
 }
 scene.onlostpointercapture=scene.onpointerup=scene.onpointercancel=e=>{if(drag?.[4]===e.pointerId)drag=null}
 scene.onpointermove=e=>{
  if(!drag||e.pointerId!==drag[4])return
  yaw=((drag[2]+(e.clientX-drag[0])*.55+540)%360)-180
  tilt=Math.max(10,Math.min(68,drag[3]-(e.clientY-drag[1])*.35))
  $('yaw').value=yaw;$('tilt').value=tilt
  draw()
 }
}
function choose(option){
 if(!trial||!trial.options.includes(option))return
 selected=option
 const ok=option===trial.correct
 const msg=$('result3')
 msg.className='banner '+(ok?'good':'bad')
 msg.textContent=ok?'Верно! '+trial.why:'Посмотри на выделенную часть фигуры. Поверни модель и попробуй ещё раз.'
 document.querySelectorAll('[data-do="select3"]').forEach(b=>b.classList.toggle('weak',b.dataset.v===option))
 draw()
}
function reset(){
 yaw=groups3[trial.model].init;tilt=24;selected=''
 $('yaw').value=yaw;$('tilt').value=tilt;$('result3').textContent='';$('result3').className=''
 document.querySelectorAll('[data-do="select3"]').forEach(b=>b.classList.remove('weak'))
 draw()
}
return {show,choose,reset,has:id=>!!trials[id],trials,models:groups3}
})()
