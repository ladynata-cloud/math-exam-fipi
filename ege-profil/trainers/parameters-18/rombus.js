// Задача 36. Самостоятельное наблюдение и два доказательства.
// График и состояние эксперимента изолированы от основного тренажёра.
(function(){
'use strict';
const source=String.raw`<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ромб и окружность · ЕГЭ №18 · MathExam</title>
<style>
:root{--ink:#142c40;--muted:#476176;--paper:#fff;--line:#d6e1e4;--green:#006d66;--soft:#e2f4ef;--orange:#ba4c0b;--peach:#fff1de;--purple:#5a379b;--bg:#f3f7f6}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:18px/1.43 system-ui,-apple-system,"Segoe UI",sans-serif}
button,input{font:inherit;color:inherit;min-width:0}
button{border:1px solid var(--line);background:white;padding:.49em .78em;min-height:44px;border-radius:12px;cursor:pointer;font-weight:630;line-height:1.26}
button:hover{background:#eef6f5;border-color:var(--green)}
button:active{transform:translateY(1px)}
:focus-visible{outline:3px solid #7a53d4;outline-offset:2px}
button[aria-pressed=true],.primary{background:var(--green);color:#fff;border-color:var(--green)}
button[aria-pressed=true]:hover,.primary:hover{background:#005850}
button.bad{background:var(--peach);border-color:#ba601d;color:#873500}
button.good{background:var(--soft);color:var(--green);border-color:var(--green)}
[hidden]{display:none!important}
.wrap{width:min(1220px,96%);margin:auto}
header,.brand,.nav,.row,.legend,.actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header{justify-content:space-between;padding:16px 0;border-bottom:1px solid var(--line)}
.brand{font-weight:830;letter-spacing:-.025em;font-size:22px}
.brand small{border-left:1px solid #b9cacc;padding-left:12px;font-size:15px;letter-spacing:0;color:var(--muted);font-weight:590}
.nav{flex-wrap:nowrap;gap:5px}
.nav button{border-radius:100px;font-size:16px;padding:9px 16px;min-height:41px}
.intro{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:22px 0}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(26px,2.8vw,36px);line-height:1.13;letter-spacing:-.035em}
.intro p{color:var(--muted);margin-top:8px;font-size:17px}
.sys{display:flex;align-items:center;gap:8px;color:var(--ink);font-family:Georgia,"Times New Roman",serif;font-size:clamp(21px,2.2vw,27px);line-height:1.28;white-space:nowrap;margin-right:12px}
.sys svg{height:2.63em;width:.55em}
.sys b{font-weight:500}
.rom{color:var(--orange)}.cir{color:var(--green)}
.study{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(0,1fr);gap:18px;align-items:start}
.card{background:white;border:1px solid var(--line);border-radius:21px;box-shadow:0 4px 18px #1c464508}
.board{padding:14px 18px 17px;position:sticky;top:8px}
.legend{font-size:15px;gap:16px;justify-content:center;font-weight:630}
.legend span{display:inline-flex;align-items:center;gap:6px}
.legend i{width:14px;height:14px;display:inline-block;border:2.5px solid currentColor}
i.c{border-radius:50%}i.r{transform:rotate(45deg);width:12px;height:12px}
#plot{display:block;width:100%;max-height:min(49vh,471px);aspect-ratio:1.39;margin:4px auto 5px;overflow:visible}
.row{flex-wrap:nowrap;gap:12px}
output{font-size:21px;font-weight:750;color:var(--ink);min-width:5.2em;text-align:center;background:#eaf1f4;border-radius:11px;padding:5px 6px;font-variant-numeric:tabular-nums}
input[type=range]{width:100%;accent-color:var(--green);min-height:40px;cursor:pointer;margin:0}
#stops{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:7px}
#stops button{font-size:16px;position:relative;padding:5px 0;font-variant-numeric:tabular-nums;min-height:42px}
#stops button.seen:after{position:absolute;content:"";display:block;bottom:2px;left:calc(50% - 2px);width:4px;height:4px;background:currentColor;border-radius:50%}
.side{padding:24px}
.kicker{font-size:14px;font-weight:790;letter-spacing:.08em;text-transform:uppercase;color:var(--green);margin-bottom:10px}
h2{font-size:clamp(23px,2.1vw,29px);line-height:1.19;letter-spacing:-.022em}
h3{font-size:20px}
.muted,.caption{color:var(--muted);font-size:16px}
.caption{text-align:center;margin-top:8px}
p+p,h2+p,h3+p{margin-top:9px}
.nums{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:18px 0}
.nums button{font-size:24px;min-height:55px}
.actions{margin-top:14px;gap:8px}.actions button{font-size:16px}
.msg{padding:13px 15px;background:var(--soft);border-radius:12px;line-height:1.44;margin-top:15px}
.msg.warn{background:var(--peach)}
.msg b{display:block;margin-bottom:3px}
.resultnum{font-size:30px;color:var(--green);font-weight:800}
.answer{border-radius:12px;border:1px solid #a7b9be;width:100%;font-size:21px;padding:10px 12px;margin:12px 0 0}
#history{margin-top:22px;border-top:1px solid var(--line);padding-top:16px}
#observed{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}
#observed button{font-weight:550;font-size:15px;min-height:38px;padding:7px 10px}
#observed b{color:var(--green)}
#histtitle{font-size:16px;font-weight:680}
#proofboard{min-height:44px;text-align:center;margin-top:6px}
#proofboard button{font-size:16px}
.options{display:grid;gap:9px;margin:18px 0 14px}
.options button{text-align:left;font-weight:560}
.progress{display:flex;gap:4px;margin-bottom:16px}
.progress span{background:#e0e9eb;height:5px;flex:1;border-radius:10px}
.progress .active{background:var(--green)}
details{margin-top:18px}
summary{color:var(--green);cursor:pointer;font-weight:660;padding:6px 0}
details p{font-size:17px}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:16px}
td,th{text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)}
th{color:var(--muted);font-weight:600}
tr.focus{background:var(--soft);font-weight:670}
footer{font-size:14px;color:var(--muted);padding:18px 0 26px;text-align:center}
@media(max-width:850px){
 .wrap{width:min(670px,95%)}.intro{padding:18px 0;gap:12px;flex-wrap:wrap}.intro p{font-size:16px}
 .sys{gap:6px;font-size:22px}.study{grid-template-columns:1fr;gap:12px}
 .board{position:static;padding:10px 13px 12px}#plot{max-height:38vh}.side{padding:17px}
 .nums{grid-template-columns:repeat(9,1fr);gap:5px;margin:13px 0}.nums button{font-size:19px;padding:4px 0;min-height:46px}
}
@media(max-width:560px){
 body{font-size:17px}.wrap{width:calc(100% - 20px)}header{gap:9px;padding:9px 0}
 .brand{font-size:18px;gap:8px}.brand svg{width:26px;height:26px}.brand small{font-size:13px;padding-left:8px}
 .nav{width:100%}.nav button{flex:1;font-size:14px;min-height:38px;padding:6px 4px}
 .intro{padding:12px 3px;gap:8px}.intro h1{font-size:24px}.intro p{font-size:15px;margin-top:4px}
 .sys{font-size:20px}.card{border-radius:16px}.side{padding:15px}.legend{gap:12px;font-size:14px}
 .board{padding:9px 10px}#plot{max-height:34vh;margin:0 auto}.row{gap:8px}output{font-size:18px}
 #stops{gap:4px;margin-top:3px}#stops button{font-size:14px;min-height:39px;border-radius:9px}
 .nums{grid-template-columns:repeat(5,1fr);gap:6px}.nums button{font-size:20px}
 .kicker{font-size:12px;margin-bottom:7px}.actions{gap:6px}.actions button{font-size:15px}
 .caption{font-size:14px}.msg{font-size:16px}.progress{margin-bottom:11px}
}
@media(max-width:350px){.nav button{font-size:13px}.legend{font-size:13px}#stops button{font-size:13px}}
@media print{header,.nav,.actions,.nums,#controls,#history,#proofboard,footer,button{display:none!important}body{font-size:14px;background:white}.study{display:block}.board{position:static}#plot{max-height:240px}.card{box-shadow:none;border:0}.side{padding:5px}.intro{padding:0}.msg{padding:8px}details>p{display:block!important}}
#hypo{margin-top:14px;border-top:1px solid var(--line);padding-top:13px}
#hypo label{display:block;font-size:17px;font-weight:650}
#hypo textarea{display:block;font:inherit;font-size:16px;color:inherit;background:#f8fbfc;border:1px solid #9fb6ba;border-radius:10px;min-height:70px;width:100%;padding:9px 10px;resize:vertical;margin-top:8px}
#hypo small{font-size:14px;color:var(--muted)}
#hypo button{margin-top:8px;font-size:16px}
#thought{white-space:pre-wrap;overflow-wrap:anywhere;font-size:16px}
body{overflow-wrap:anywhere}
.computation{font:500 20px/1.44 Georgia,serif;padding:10px;background:#edf4f2;border-radius:10px;margin-top:10px}
#algebra summary{font-size:19px}
#algebra h3{margin:20px 0 6px}
#algebra .msg{font-size:16px}
@media(max-width:560px){.computation{font-size:18px}.intro{gap:10px}.board{overflow:hidden}.side,.board,.study>*{min-width:0}.study{grid-template-columns:minmax(0,1fr)}}
</style>
</head>
<body>
<div class="wrap">
<header>
 <div class="brand"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="10" fill="#006d66"/><circle cx="16" cy="17" r="10" stroke="white" stroke-width="2.2" fill="none"/><path d="M18 4 L28 17 18 30 8 17Z" stroke="#ffc97e" stroke-width="2" fill="none"/></svg>MathExam <small>ЕГЭ №18 · Задача 36</small></div>
 <div class="nav"><button id="labtab" aria-pressed="true">1. Эксперимент</button><button id="prooftab" aria-pressed="false">2. Доказательство</button></div>
</header>
<main>
 <div class="intro">
  <div><h1>Когда общих точек ровно шесть?</h1>
  <p>Найди все значения <i>a</i>, при которых у системы ровно шесть различных решений (x, y).</p></div>
  <div class="sys" aria-label="Система уравнений"><svg viewBox="0 0 14 66" aria-hidden="true"><path d="M13 1Q5 1 5 11V24Q5 32 0 33Q5 34 5 42V55Q5 65 13 65" stroke="#466173" fill="none" stroke-width="2"/></svg><div><b class="rom">4|x − a| + 3|y| = 16</b><br><b class="cir">x² + y² = 16</b></div></div>
 </div>
 <div class="study">
  <section class="card board" aria-label="Интерактивный чертёж">
   <div class="legend"><span class="cir"><i class="c"></i>Окружность</span><span class="rom"><i class="r"></i>Ромб</span></div>
   <svg id="plot" role="img" viewBox="0 0 600 430"></svg>
   <div id="controls"><div class="row"><output id="aval" for="slider">a = 0</output><input type="range" min="-9" max="9" step="0.1" value="0" id="slider" aria-label="Параметр a от минус девяти до девяти"></div>
    <div id="stops" aria-label="Быстрый выбор параметра"></div>
   </div>
   <div id="proofboard" hidden></div>
  </section>
  <section class="card side" id="side" aria-label="Задание">
   <div id="exercise"></div>
   <div id="hypo"><label for="idea">Когда меняется число пересечений?</label><textarea maxlength="2000" id="idea" placeholder="Моя гипотеза и первый ход…"></textarea><small>Запись останется здесь до перезагрузки. В конце сравни её с доказательством.</small><div><button id="attempt">Проверить свой ответ без шагов</button></div></div>
   <div id="history" hidden><div id="histtitle">Наблюдения · a → число точек</div><div id="observed"></div></div>
  </section>
 </div>
</main>
<footer>MathExam · Параметры · Авторская учебная задача</footer>
</div>
${"<scr"+"ipt>"}
'use strict';
const $=id=>document.getElementById(id);
const fmt=v=>String(+v.toFixed(4)).replace('-', '−').replace('.',',');
const stops=[-8,-1,-.5,0,.5,1,8], tour=[0,.5,1,2,8,9,-.5,-1,-8];
let sent=false;
let a=0, revealed=false, mode='lab', step=0, done=false, proofView=0;
const historyMap=new Map(), ex=$('exercise');
function geometry(a){
 const vertices=[[a-4,0],[a,16/3],[a+4,0],[a,-16/3]],pts=[];
 // Пересекаем каждую сторону P+u(Q−P), 0≤u≤1, с окружностью. Общие вершины объединяем.
 for(let i=0;i<4;i++){
  const [x,y]=vertices[i],[u,v]=vertices[(i+1)%4],dx=u-x,dy=v-y;
  const A=dx*dx+dy*dy,B=2*(x*dx+y*dy),C=x*x+y*y-16,D=B*B-4*A*C;
  if(D< -1e-8) continue;
  const tangent=Math.abs(D)<1e-8;
  for(let r of tangent?[-B/(2*A)]:[(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)]){
   if(r< -1e-9||r>1+1e-9)continue;
   r=Math.min(1,Math.max(0,r));
   const px=x+r*dx,py=y+r*dy,prev=pts.find(p=>Math.hypot(p.x-px,p.y-py)<1e-7);
   if(prev){prev.sides++;continue}
   pts.push({x:px,y:py,sides:1,tangent});
  }
 }
 return {vertices,pts};
}
function draw(v,show,feature=''){
 const {vertices,pts}=geometry(v), plot=$('plot');
 const k=Math.min(34.3,269/(4+Math.abs(v)/2)),X=x=>300+(x-v/2)*k,Y=y=>215-y*k;
 const line=(x,y,u,w,c,b=1,d='')=>'<line x1="'+X(x)+'" y1="'+Y(y)+'" x2="'+X(u)+'" y2="'+Y(w)+'" stroke="'+c+'" stroke-width="'+b+'" stroke-dasharray="'+d+'"/>';
 const dot=(x,y,r,c,stroke='white',sw=2)=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const label=(x,y,str,c='#476176',size=19)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-size="'+size+'" font-weight="620" stroke="white" stroke-width="5" paint-order="stroke">'+str+'</text>';
 let s='<defs><clipPath id="canvas"><rect x="2" y="2" width="596" height="426" rx="12"/></clipPath></defs><g clip-path="url(#canvas)">';
 for(let i=-15;i<=15;i++)s+=line(i,-8,i,8,'#e3ebeb')+line(-16,i,16,i,'#e3ebeb');
 s+=line(-16,0,16,0,'#a3b4be',1.6)+line(0,-8,0,8,'#a3b4be',1.6);
 s+='<path d="M583 209L594 215L583 221 M'+(X(0)-6)+' 16L'+X(0)+' 5L'+(X(0)+6)+' 16" fill="none" stroke="#69828d" stroke-width="2"/>';
 s+=label(583,198,'x')+label(X(0)+20,21,'y');
 for(let x=-12;x<=12;x+=4)if(X(x)>18&&X(x)<580)s+=label(X(x)+(x===0?-12:0),244,fmt(x));
 for(let y of [-4,4])s+=label(X(0)-21,Y(y)+7,fmt(y));
 s+=dot(0,0,4*k,'#008b7c08','#006d66',4);
 s+='<polygon points="'+vertices.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" fill="#ff9e400a" stroke="#ba4c0b" stroke-width="4" stroke-linejoin="round"/>';
 s+=dot(v,0,4.5,'#ba4c0b','white',1.6);
 if(feature==='left'){
  s+=line(v-4,0,v,16/3,'#5a379b',5)+line(v-4,0,v,-16/3,'#5a379b',5);
  s+=label(X(v-4)+5,Y(0)-20,'L','#5a379b');
 }
 if(feature==='height'){
  const b=(16+4*v)/25,hx=4*b,hy=3*b;
  s+=line(v-3,28/3,v+7,-4,'#ba4c0b',2,'8 6')+line(0,0,hx,hy,'#5a379b',3,'7 4');
  const e=.37; s+=line(hx-.8*e,hy-.6*e,hx-.2*e,hy-1.4*e,'#5a379b',2.5)+line(hx-.2*e,hy-1.4*e,hx+.6*e,hy-.8*e,'#5a379b',2.5);
  s+=dot(hx,hy,5,'#5a379b')+label(X(hx)+14,Y(hy)-19,'H','#5a379b')+label(X(hx/2)-10,Y(hy/2)-12,'d','#5a379b');
 }
 if(show)for(const p of pts){
  let color=p.sides>1||p.tangent?'#5a379b':'#142c40';
  if(p.sides>1||p.tangent)s+=dot(p.x,p.y,11.3,'none',color,2.3);
  const nearest=Math.min(...pts.filter(q=>q!==p).map(q=>k*Math.hypot(q.x-p.x,q.y-p.y)));
  s+=dot(p.x,p.y,Math.min(6.3,.38*nearest),color,'white',nearest<16?1:2);
 }
 plot.innerHTML=s+'</g>';
 plot.setAttribute('aria-label','Ромб с центром ('+fmt(v)+'; 0) и окружность радиуса 4.'+(show?' Число общих точек — '+pts.length+'.':''));
}
function feedback(message,head='',warn=false){
 const el=$('msg'); el.hidden=false;el.className='msg'+(warn?' warn':'');
 el.innerHTML=(head?'<b>'+head+'</b>':'')+message;
}
function box(){return '<div id="msg" class="msg" role="status" aria-live="polite" hidden></div>'}
function hint(t,n){
 if(t===0)return n===8?'Вершина принадлежит двум соседним сторонам. Когда складываешь числа пересечений по сторонам, сколько раз учтена каждая вершина на оси x?':n===4?'Проверь точки (−4, 0) и (4, 0). Что получится при подстановке в оба уравнения?':'Рассмотри каждую сторону до её концов. Отдельно отметь общие вершины и отдельно точки внутри сторон.';
 if(t===8)return n===2?'Оба отрезка встретили окружность в одной вершине. Различаются ли координаты этих двух «решений»?':'Сравни самую близкую к центру окружности вершину ромба с концом горизонтального диаметра.';
 if(t>8)return 'Сравни отрезки на оси x, на которые проектируются фигуры. Есть ли у них общая точка?';
 if(t===1)return n>4?'На двух сторонах окружность только касается ромба. Точка касания считается один раз.':'Посмотри на две стороны со стороны сдвига. Касание даёт решение даже без перехода через границу круга.';
 if(t<1)return n===8?'Одна горизонтальная вершина оказалась внутри круга. Сколько раз отрезок из неё наружу покинет круг?':'На каждой стороне со стороны сдвига поищи вторую точку рядом с осью x. Считай и верхнюю, и нижнюю половину.';
 return 'Одна вершина внутри круга. Проследи, как из неё выходят две стороны. Продолжения сторон за вершины не учитывай.';
}
function why(v){
 const t=Math.abs(v);
 if(!t)return 'Четыре точки внутри сторон и две на оси x. Обе вершины отмечены кольцами. Их посчитали бы дважды, если бы просто сложили пересечения по сторонам.';
 if(t===1)return 'Две стороны выходят из круга, ещё две касаются окружности. Кольцами отмечены касания, каждое даёт одну пару координат.';
 if(t<1)return 'Две стороны выходят из круга по одному разу. Каждая из двух других пересекает окружность дважды. Получается 2 + 2 + 2.';
 if(t<8)return 'Одна горизонтальная вершина внутри круга. Из неё выходят две стороны. Две дальние стороны уже вне круга.';
 if(t===8)return 'Горизонтальная вершина ('+(v>0?'4':'−4')+'; 0) лежит на окружности. Обе соседние стороны имеют с окружностью эту общую точку.';
 return 'Между ближайшей вершиной ромба и окружностью уже есть зазор.';
}
function observed(){
 $('history').hidden=mode!=='lab'||historyMap.size===0;
 $('observed').innerHTML=Array.from(historyMap).sort((p,q)=>p[0]-q[0]).map(([v,n])=>'<button data-v="'+v+'" aria-label="Показать рисунок для a равно '+fmt(v)+'">'+fmt(v)+' → <b>'+n+'</b></button>').join('');
 document.querySelectorAll('#observed button').forEach(b=>b.onclick=()=>{setA(+b.dataset.v);reveal(false,true)});
}
function reveal(correct=false,review=false){
 revealed=true; const pts=geometry(a).pts;
 historyMap.set(a,pts.length);draw(a,true);observed();
 let next=tour.find(v=>!historyMap.has(v));
 ex.innerHTML='<div class="kicker">'+(review?'Наблюдение':correct?'Верно':'Проверка по рисунку')+' · a = '+fmt(a)+'</div><h2>Общих точек — <span class="resultnum">'+pts.length+'</span></h2><p>'+why(a)+'</p>'+
 '<div class="actions">'+(next!==undefined?'<button id="next" class="primary">Теперь a = '+fmt(next)+' →</button>':'')+'<button id="toProof" '+(next===undefined?'class="primary"':'')+'>К доказательству</button></div>'+
 '<details><summary>Координаты точек</summary><p class="muted">'+(pts.length?'Для наглядности числа округлены до четырёх знаков.':'Общих точек нет.')+'</p>'+pts.map(p=>'<p>('+fmt(p.x)+'; '+fmt(p.y)+')'+(p.sides>1?' · вершина':p.tangent?' · касание':'')+'</p>').join('')+'</details>';
 if($('next'))$('next').onclick=()=>setA(next);
 $('toProof').onclick=()=>switchMode('proof');
}
function setA(v){
 a=v;revealed=false;$('slider').value=v;$('aval').textContent='a = '+fmt(a);draw(a,false);
 document.querySelectorAll('#stops button').forEach(b=>{b.setAttribute('aria-pressed',String(+b.dataset.v===v));b.classList.toggle('seen',historyMap.has(+b.dataset.v))});
 ex.innerHTML='<div class="kicker">Прогноз · a = '+fmt(a)+'</div><h2>Сколько разных точек ты видишь?</h2><p class="muted">Выбери число. Затем проверь себя по рисунку.</p><div class="nums">'+Array.from({length:9},(_,n)=>'<button>'+n+'</button>').join('')+'</div>'+box()+
 '<div class="actions"><button id="hint">Подсказка</button><button id="show">Показать точки</button></div>';
 document.querySelectorAll('.nums button').forEach(b=>b.onclick=()=>{
  const n=+b.textContent;
  if(n===geometry(a).pts.length){reveal(true);return}
  b.classList.add('bad');feedback(hint(Math.abs(a),n),'Попробуй ещё раз',true);
 });
 $('hint').onclick=()=>feedback(hint(Math.abs(a),null),'На что посмотреть');
 $('show').onclick=()=>reveal();
 observed();
}
$('stops').innerHTML=stops.map(v=>'<button data-v="'+v+'">'+fmt(v)+'</button>').join('');
document.querySelectorAll('#stops button').forEach(b=>b.onclick=()=>setA(+b.dataset.v));
$('slider').oninput=e=>setA(+e.target.value);
const steps=[
 {v:[.5,-.5],q:'Можно ли изучить только a ≥ 0?',p:'Сравни две системы при противоположных значениях a. Что произойдёт с каждой общей точкой?',
  choices:['Перейдёт в (x, −y)','Перейдёт в (−x, y)','Исчезнет при a < 0'],key:1,
  errors:['При смене знака y параметр a остаётся прежним. Какая координата стоит рядом с a?','','Сравни два чертежа. Подставь −x и −a вместо x и a.'],
  ok:'При замене (x, a) на (−x, −a) оба уравнения сохраняются. Отражение обратимо, поэтому число пар не меняется. Обозначим t = |a| и изучим сдвиг вправо.'},
 {v:[2,8,9],feature:'left',q:'Что происходит с левой вершиной?',p:'Вершина L имеет координаты (t − 4, 0). Когда она строго внутри круга?',
  choices:['0 ≤ t ≤ 8','0 < t < 4','0 < t < 8'],key:2,
  errors:['При t = 0 и t = 8 вершина лежит на самой окружности.','При t = 5 вершина (1, 0) всё ещё внутри круга.',''],
  ok:'Условие |t − 4| < 4 даёт 0 < t < 8. Вершины (t, ±16/3) всегда снаружи. При 0 < t < 8 из L каждая левая сторона выходит из круга ровно раз. При t = 8 остаётся одна вершина, при t > 8 весь ромб правее окружности.'},
 {v:[1,.5,2],feature:'height',q:'Когда прямая касается окружности?',p:'Верхняя правая сторона лежит на прямой 4x + 3y = 16 + 4t. Расстояние до неё от начала координат равно (16 + 4t)/5. При каком t оно равно радиусу?',
  choices:['t = 0','t = 1','t = 4'],key:1,
  errors:['При t = 0 расстояние равно 16/5, это меньше радиуса.','','Радиус равен 4. Приравняй ему расстояние до прямой, а не сдвиг центра.'],
  ok:'Из 16 + 4t = 20 получаем t = 1. При t > 1 прямая уже не встречает окружность. При t < 1 у прямой две общие точки. Ещё нужно проверить, лежат ли они на стороне.'},
 {v:[.5,1,0],feature:'height',q:'Почему важен именно отрезок?',p:'Пусть 0 < t < 1. Оба конца верхней правой стороны вне круга. Основание перпендикуляра H = (4k, 3k), где k = (16 + 4t)/25. Что докажет, что обе точки лежат на стороне?',
  choices:['Достаточно неравенства d < 4','H внутри стороны и d < 4','Оба конца стороны вне круга'],key:1,
  errors:['Прямая может пересекать круг далеко за концом отрезка. Где находится её ближайшая точка?','','Внешние концы возможны и у отрезка, который целиком проходит мимо круга.'],
  ok:'Точка H лежит на прямой, её ордината положительна и 4k − t = (64 − 9t)/25 ≥ 11/5 > 0 при 0 ≤ t ≤ 1. Значит, H внутри стороны. При 0 < t < 1 от H до каждого внешнего конца есть по одному выходу из круга. Внизу всё симметрично. Всего 2 + 4 = 6. При t = 1 есть лишь два касания и два выхода, всего 4.'},
 {v:[0],feature:'height',q:'Что меняется при t = 0?',p:'На каждой стороне две общие точки с окружностью. Почему ответ 4 · 2 = 8 неверен?',
  choices:['Нужно вычесть два повторных счёта','Точки на оси x нужно исключить','Каждая сторона касается окружности'],key:0,
  errors:['','Вершины удовлетворяют обоим уравнениям. Их надо оставить по одному разу.','Расстояние до прямой 16/5 меньше 4. Посмотри, где проходит сторона.'],
  ok:'На каждой стороне есть точка H внутри круга. Между ней и внешней вертикальной вершиной лежит одно пересечение. Горизонтальные вершины (±4, 0) уже на окружности. Получаем четыре внутренние точки сторон и две различные вершины.'}
];
function proofGraph(vs,feature){
 const v=vs[proofView]??vs[0];draw(v,true,feature);
 $('proofboard').innerHTML='<div class="legend">'+vs.map((u,i)=>'<button data-i="'+i+'" aria-pressed="'+(v===u)+'">a = '+fmt(u)+'</button>').join('')+'</div>'+
 (feature==='height'?'<p class="caption">OH перпендикулярен прямой. Длина OH равна '+fmt((16+4*v)/5)+'.</p>':'');
 document.querySelectorAll('#proofboard button').forEach(b=>b.onclick=()=>{proofView=+b.dataset.i;proofGraph(vs,feature)});
}
function progress(){
 return '<div class="progress" aria-hidden="true">'+Array.from({length:6},(_,i)=>'<span class="'+(i<=step?'active':'')+'"></span>').join('')+'</div><div class="kicker">Доказательство · '+(step+1)+' из 6</div>';
}
function proof(){
 if(step===5){if(done)finish();else finalQuestion();return}
 const s=steps[step];proofGraph(s.v,s.feature);
 ex.innerHTML=progress()+'<h2>'+s.q+'</h2><p>'+s.p+'</p><div class="options">'+s.choices.map((c,i)=>'<button data-i="'+i+'">'+c+'</button>').join('')+'</div>'+box()+
 '<div class="actions">'+(step?'<button id="back">← Назад</button>':'')+'<button id="explain">Разобрать шаг</button><button class="primary" id="continue" hidden>Дальше →</button></div>';
 function explain(right){
  feedback(s.ok,right?'Верно':'Разбор');
  document.querySelectorAll('.options button').forEach(b=>{b.disabled=true;b.classList.toggle('good',+b.dataset.i===s.key)});
  $('explain').hidden=true;$('continue').hidden=false;
 }
 document.querySelectorAll('.options button').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.i;
  if(i===s.key)explain(true);else{b.classList.add('bad');feedback(s.errors[i],'Проверь свой ход',true)}
 });
 if($('back'))$('back').onclick=()=>{step--;proofView=0;proof()};
 $('explain').onclick=()=>explain(false);
 $('continue').onclick=()=>{step++;proofView=0;proof()};
}
function table(){
 return '<table><thead><tr><th>t = |a|</th><th>Различных точек</th></tr></thead><tbody>'+[['0',6],['0 < t < 1',6],['1',4],['1 < t < 8',2],['8',1],['t > 8',0]].map(([v,n])=>'<tr class="'+(n===6?'focus':'')+'"><td>'+v+'</td><td>'+n+'</td></tr>').join('')+'</tbody></table>';
}
function checkAnswer(raw){
 const s=raw.toLowerCase().trim().replace(/\s/g,'').replace(/[−–—]/g,'-').replace(/а/g,'a').replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/^ответ:?/,'').replace(/^(?:a∈|a=)/,'').replace(/(?<=1)[.,]0+(?=\D|$)/g,'').replace(/(^|[;,<>])\+1/g,'$11');
 if(!s)return 'Запиши промежуток для a или двойное неравенство.';
 if(['0≤|a|<1','1>|a|≥0','|a|∈[0;1)','a∈(-1;1)','a<1и-1<a','-1<aиa<1','(-1;1)','(-1,1)','-1<a<1','1>a>-1','|a|<1','1>|a|','(-1;0]∪(0;1)','(-1;0)∪[0;1)','(-1;0]∪[0;1)','a>-1иa<1','a<1иa>-1'].includes(s))return '';
 if(['[0;1)','0≤a<1','1>a≥0','0<a<1','(0;1)'].includes(s))return 'Ты выписал только правую часть. Сравни a = 0,5 и a = −0,5. Вспомни случай a = 0.';
 if(['0<|a|<1','(-1;0)∪(0;1)','|a|∈(0;1)'].includes(s))return 'Проверь a = 0. Вершины на оси x считаем ровно по одному разу.';
 if(s.includes('≤')||s.includes('≥')||s.startsWith('[')||s.endsWith(']'))return 'Проверь a = −1 и a = 1. В этих положениях остаются четыре точки. Как обозначить исключённые концы?';
 if(s.includes('0'))return 'Ноль подходит. Проверь, не выпал ли он при объединении промежутков.';
 if(s.includes('8'))return 'При |a| = 8 есть только одна вершина. Выбери в таблице строки с шестью точками.';
 return 'Сверь ответ с таблицей. Ввод поддерживает промежуток (левая граница; правая граница), простое двойное неравенство или |a| < число.';
}
function finalQuestion(){
 proofGraph([-.5,0,.5,1]);
 ex.innerHTML=progress()+'<h2>Вернись от |a| к параметру a</h2>'+table()+
 '<form id="final"><label for="ans">Когда получается шесть точек?</label><input class="answer" id="ans" autocomplete="off" maxlength="128" placeholder="Промежуток или неравенство">'+box()+
 '<div class="actions"><button type="button" id="back">← Назад</button><button type="button" data-check class="primary">Проверить</button><button type="button" id="solution">Показать решение</button></div></form>';
 $('back').onclick=()=>{step--;proofView=0;proof()};
 $('solution').onclick=()=>{done=true;finish()};
 $('final').onsubmit=e=>{e.preventDefault();const error=checkAnswer($('ans').value);if(error)feedback(error,'Проверь запись',true);else{done=true;finish(true)}};
}
function tryFirst(){
 mode='attempt';$('history').hidden=true;$('hypo').hidden=true;$('prooftab').setAttribute('aria-pressed','false');$('labtab').setAttribute('aria-pressed','false');
 $('controls').hidden=true; $('proofboard').hidden=true;draw(a,false);
 ex.innerHTML='<div class="kicker">Самостоятельный ход</div><h2>При каких a ровно шесть точек?</h2><form id="early"><label for="ans">Запиши интервал, двойное неравенство или условие с модулем.</label><input class="answer" id="ans" maxlength="128" autocomplete="off" placeholder="Все значения a">'+box()+'<div class="actions"><button class="primary" type="button" data-check>Проверить ответ</button><button type="button" id="toLab">К рисунку</button><button type="button" id="guided">Разобрать по шагам</button></div></form>';
 $('ans').focus();
 $('toLab').onclick=()=>switchMode('lab');
 $('guided').onclick=()=>{step=0;done=false;switchMode('proof')};
 $('early').onsubmit=e=>{e.preventDefault();const error=checkAnswer($('ans').value);
 if(error){feedback(error.replace('Сверь ответ с таблицей. ','').replace('Выбери в таблице строки с шестью точками.','Сравни рисунки при меньшем сдвиге.'),'Проверь запись',true)}
 else{sent=true;feedback('Итог совпал. Объясни, почему других значений нет. Возвращайся к чертежу или разберись по шагам.','Ответ верен');$('guided').textContent='Сверить доказательство'}};
}
$('attempt').onclick=tryFirst;
function algebra(){
 return '<details id="algebra"><summary>Второй способ · квадратные уравнения</summary>'+
 '<p>Снова положим t = |a|. Достаточно изучить верхнюю половину ромба. Обозначим z = |x − t|. Тогда 0 ≤ z ≤ 4, y = (16 − 4z)/3, а x = t + z справа и x = t − z слева.</p>'+
 '<p>Подставим в уравнение окружности и умножим на 9.</p>'+
 '<p class="computation">9(t ± z)² + (16 − 4z)² = 144</p>'+
 '<p>Раскроем скобки. Коэффициент при z² равен 9 + 16, свободный член равен 9t² + 256 − 144.</p>'+
 '<p class="computation">P₊(z) = 25z² + (18t − 128)z + 9t² + 112<br>P₋(z) = 25z² − (18t + 128)z + 9t² + 112</p>'+
 '<p>Ищем нули P₊ справа и P₋ слева. При z = 0 оба значения положительны, верхняя вершина не подходит. Каждый корень 0 &lt; z &lt; 4 даёт две точки с противоположными ординатами. При z = 4 получается одна точка на оси x.</p>'+
 '<h3>Левая сторона</h3>'+
 '<p>P₋(4) = 9t(t − 8). При 0 &lt; t &lt; 8 знаки на концах противоположны. У квадратного трёхчлена ровно один корень внутри отрезка, значит, есть две точки. При t = 8 весь ромб лежит в x ≥ 4 и окружность встречает только его вершину (4, 0). При t &gt; 8 все x больше 4.</p>'+
 '<h3>Правая сторона</h3>'+
 '<p class="computation">D = (18t − 128)² − 100(9t² + 112) = 576(1 − t)(t + 9).</p>'+
 '<p>При t &gt; 1 корней нет. При t = 1 получаем один корень z = 11/5, ему отвечают точки (16/5, ±12/5). Вместе с двумя левыми получаем четыре точки.</p>'+
 '<p>При 0 &lt; t &lt; 1 дискриминант положителен. На концах P₊(0) &gt; 0 и P₊(4) = 9t(t + 8) &gt; 0. Вершина z₀ = (64 − 9t)/25 между 11/5 и 64/25. Она внутри отрезка, а P₊(z₀) = −D/100 &lt; 0. Оба корня лежат строго внутри. Справа четыре точки, слева две.</p>'+
 '<h3>Вершины при t = 0</h3>'+
 '<p class="computation">25z² − 128z + 112 = (z − 4)(25z − 28).</p>'+
 '<p>При z = 4 получаем две вершины (±4, 0), при z = 28/25 ещё четыре точки (±28/25, ±96/25). Знаки выбираются независимо. Итого шесть. Получили тот же ответ <b>−1 &lt; a &lt; 1</b>.</p>'+
 '<div class="msg"><b>Как выбрать способ?</b>На чертеже расстояние до прямой сразу даёт касание, но надо проверить положение H. В алгебре эту проверку выполняют знаки на концах и положение вершины параболы. Один дискриминант показывает только пересечения с прямой. В обоих способах отдельно считай точки на оси.</div></details>';
}
function finish(correct=false){
 proofView=0;proofGraph([-.5,0,.5,1]);
 ex.innerHTML='<div class="kicker">'+(correct||sent?'Ответ верен':'Образец ответа')+'</div><h2>−1 &lt; a &lt; 1</h2><p>Шесть различных точек получаются ровно при 0 ≤ |a| &lt; 1. Это открытый интервал (−1; 1).</p>'+table()+
 '<div id="thought"></div><details open><summary>Как записать доказательство</summary>'+steps.map(s=>'<p>'+s.ok+'</p>').join('')+'<p><b>Ответ.</b> При 0 ≤ |a| &lt; 1 получаем шесть точек, в остальных случаях их меньше. Поэтому a ∈ (−1; 1).</p></details>'+algebra()+
 '<div class="actions"><button id="again">Начать заново</button><button id="toLab">К рисунку</button></div>';
 if($('idea').value.trim())$('thought').textContent='Твоя исходная гипотеза — '+$('idea').value.trim();
 $('again').onclick=()=>{$('idea').value='';sent=false;historyMap.clear();step=0;done=false;a=0;proofView=0;switchMode('lab');window.scrollTo(0,0)};
 $('toLab').onclick=()=>{switchMode('lab');window.scrollTo(0,0)};
}
function switchMode(m){
 mode=m;const lab=m==='lab';$('hypo').hidden=!lab;
 $('labtab').setAttribute('aria-pressed',String(lab));$('prooftab').setAttribute('aria-pressed',String(!lab));
 $('controls').hidden=!lab;$('proofboard').hidden=lab;$('history').hidden=true;
 if(lab)setA(a);else{proofView=0;proof()}
}
$('labtab').onclick=()=>switchMode('lab');$('prooftab').onclick=()=>switchMode('proof');
// Форма не отправляется. Проверку запускаем в самом iframe даже при запрете allow-forms.
document.addEventListener('click',e=>{
 const check=e.target.closest('[data-check]');
 if(check)check.form.onsubmit(e);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.isComposing&&e.target.id==='ans')e.target.form.onsubmit(e);
});
// Внутри изолированного окна клавиатурные события не всплывают в родительское.
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();parent.postMessage('MathExam.18.rombus.close','*')}
});
setA(0);
${"</scr"+"ipt>"}
</body>
</html>
`;
let dialog,frame,opener;
function close(){
 if(!dialog?.open)return;
 if(typeof dialog.close==='function')dialog.close();
 else dialog.removeAttribute('open');
 if(opener?.isConnected)opener.focus({preventScroll:true});
}
function mount(){
 const style=document.createElement('style');
 style.textContent=`
 #p18rombus{width:min(1290px,98vw);height:96vh;height:96dvh;max-height:none;max-width:none;border:0;border-radius:16px;padding:0;background:white;color:#132f46;overflow:hidden;box-shadow:0 10px 50px #0d2d453c}
 #p18rombus[open]{position:fixed;inset:0;margin:auto;display:flex;flex-direction:column;z-index:9999}
 #p18rombus::backdrop{background:#0b263cb0}
 #p18rombus .rombar{display:flex;gap:10px;justify-content:space-between;align-items:center;flex:none;padding:7px 14px;border-bottom:1px solid #cddee1;font:650 16px/1.2 system-ui,sans-serif}
 #p18rombus button{flex:none;padding:8px 12px;font:650 16px/1.2 system-ui,sans-serif;background:#e3f4ee;color:#005850;border:1px solid #91b6ab;min-height:42px;border-radius:10px}
 #p18rombus button:focus-visible{outline:3px solid #bc530c;outline-offset:2px}
 #p18rombus iframe{display:block;flex:1;min-height:0;border:0;width:100%;background:#f3f7f6}
 body:has(#p18rombus[open]){overflow:hidden}
 @media(max-width:600px){#p18rombus{width:100vw;height:100vh;height:100dvh;border-radius:0}#p18rombus .rombar{padding:6px 10px;font-size:14px}}`;
 document.head.appendChild(style);
 dialog=document.createElement('dialog');
 dialog.id='p18rombus';
 dialog.setAttribute('aria-labelledby','p18rombusTitle');
 dialog.innerHTML='<div class="rombar"><span id="p18rombusTitle">Ромб и окружность</span><button type="button" id="p18rombusClose" autofocus>Закрыть ×</button></div>';
 frame=document.createElement('iframe');
 frame.title='Ромб и окружность. Опыт с параметром и два доказательства';
 frame.setAttribute('sandbox','allow-scripts');
 frame.srcdoc=source;
 dialog.appendChild(frame);
 document.body.appendChild(dialog);
 dialog.querySelector('button').onclick=close;
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
 window.addEventListener('message',e=>{
  if(e.source===frame.contentWindow&&e.data==='MathExam.18.rombus.close')close();
 });
}
function open(){
 if(!dialog)mount();
 if(dialog.open)return;
 opener=document.activeElement;
 if(typeof dialog.showModal==='function')dialog.showModal();
 else dialog.setAttribute('open','');
 dialog.querySelector('button').focus({preventScroll:true});
}
globalThis.MathRomb={open};
})();
