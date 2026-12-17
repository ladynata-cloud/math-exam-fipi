/* Diagrams for the existing basic-EGE stereometry conditions.
   Only given quantities are labelled; answers and worked steps are never read. */
(function(root){'use strict';
 const E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const F=value=>typeof value==='number'?root.PathData.F(value):String(value);
 const ids=new Set(['box','roundbody','pyramid','scale','practice-displacement','practice-pour','practice-joined-surface','practice-faces','practice-cone-area','practice-pyramid-lateral','practice-box-diagonal','practice-similar-volume']);
 const path=(d,{fill='none',color='#216e56',dash=false,width=3}={})=>`<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${width}"${dash?' stroke-dasharray="7 6"':''} stroke-linejoin="round"/>`;
 const line=(a,b,options)=>path(`M${a}L${b}`,options);
 // Two legs are already drawn. Add just the inner sides of the square.
 const rightAngle=(x,y,dx,dy,dash=false)=>`<g data-stereo-aux="right-angle">${path(`M${x} ${y+dy}h${dx}V${y}`,{color:'#8d461f',width:2.5,dash})}</g>`;
 const label=(x,y,value,given)=>`<text x="${x}" y="${y}" text-anchor="middle"${given?` data-stereo-given="${E(given)}"`:''}>${E(value)}</text>`;
 const fraction=(x,y,num,den,given)=>`<g${given?` data-stereo-given="${E(given)}"`:''} aria-label="${E(num)} / ${E(den)}">${label(x,y-9,num)}${line([x-22,y],[x+22,y],{color:'#173e3c',width:2})}${label(x,y+25,den)}</g>`;
 // Fixed front view: the upper half of a horizontal ring is its rear half.
 // Keep the ellipse as an unpainted geometry/fill element; only these arcs
 // stroke its boundary, so a fill never covers the hidden half with a solid line.
 const ring=(cx,cy,rx,ry,options={})=>`<ellipse data-stereo-ring="${options.kind||'ring'}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${options.fill||'none'}" stroke="none"/>`
  +`<g data-ring-half="back" data-hidden="${options.backHidden!==false}">${path(`M${cx-rx} ${cy}A${rx} ${ry} 0 0 1 ${cx+rx} ${cy}`,{...options,dash:options.backHidden!==false})}</g>`
  +`<g data-ring-half="front" data-hidden="false">${path(`M${cx+rx} ${cy}A${rx} ${ry} 0 0 1 ${cx-rx} ${cy}`,options)}</g>`;
 const figure=(name,body)=>`<figure style="flex:1 1 260px;min-width:0;margin:0"><figcaption style="text-align:center;font-weight:650">${E(name)}</figcaption><svg class="task-figure stereo-figure" viewBox="0 0 420 380" role="img" aria-label="${E(name)}" style="font-size:23px;max-width:420px;max-height:none">${body}</svg></figure>`;
 function box(labels={},seam=false,diagonal=false){
  let s=path('M75 105H275L345 55H145Z',{fill:'#edf6f0'})+path('M75 105H275V260H75Z',{fill:'#f5faf7'})+path('M275 105L345 55V210L275 260Z',{fill:'#e3efe7'});
  s+=path('M75 260L145 210H345M145 210V55',{dash:true,color:'#8da99a',width:2});
  if(seam)s+=path('M175 105V260M175 105L245 55',{color:'#a66a37',width:2});
  s+=rightAngle(275,260,-19,-19);
  if(diagonal)s+=line([75,260],[275,105],{color:'#b05d2d',width:4})+label(191,136,'d = '+F(labels.d),'diagonal');
  if(labels.a!==undefined)s+=label(seam?123:175,296,F(labels.a),'a');
  if(labels.b!==undefined)s+=label(329,253,F(labels.b),'b');
  if(labels.h!==undefined)s+=label(43,189,F(labels.h),'height');
  return s;
 }
 function cylinder({radius='r',height,waterDepth,radiusSize=100}={}){
  const left=210-radiusSize,right=210+radiusSize,rim=radiusSize*.26;
  const water=waterDepth!==undefined,top=water?265-waterDepth:75;
  let s=water?path(`M${left} ${top}H${right}V265A${radiusSize} ${rim} 0 0 1 ${left} 265Z`,{fill:'#d9edf6',width:0}):'';
  s+=path(`M${left} 75V265M${right} 75V265`)+ring(210,75,radiusSize,rim,{kind:'cylinder-top',backHidden:false})+ring(210,265,radiusSize,rim,{kind:'cylinder-base'});
  if(water)s+=ring(210,top,radiusSize,rim,{kind:'water-level',color:'#3b7891',fill:'#d9edf6',width:2});
  s+=line([210,75],[right,75],{color:'#b05d2d'})+label(210+radiusSize/2,38,radius,'radius');
  if(!water)s+=rightAngle(right,75,-18,18,true);
  if(water){
   const x=right+17;
   s+=`<g data-stereo-aux="water-depth">${line([x,top],[x,265],{color:'#b05d2d',width:2})}${path(`M${x-5} ${top}h10M${x-5} 265h10`,{color:'#b05d2d',width:2})}</g>`;
   s+=label(x+43,(top+265)/2+7,height===undefined?'h = ?':F(height)+' см',height===undefined?undefined:'height');
  }else if(height!==undefined)s+=line([right+26,top],[right+26,265],{color:'#b05d2d',dash:true})+label(right+59,178,F(height),'height');
  return s;
 }
 function cone({radius,height,slant,cut,smallVolume,wholeVolume,ratio,unitScale}={}){
  let radiusPx=108,heightPx=228;
  if(radius!==undefined&&slant!==undefined){const realHeight=Math.sqrt(slant*slant-radius*radius),unit=unitScale??Math.min(108/radius,228/realHeight);radiusPx=radius*unit;heightPx=realHeight*unit;}
  const apexY=268-heightPx;
  let s=path(`M${210-radiusPx} 268L210 ${apexY}L${210+radiusPx} 268`,{fill:'#edf6f0'})+ring(210,268,radiusPx,radiusPx*28/108,{kind:'cone-base'});
  if(radius!==undefined)s+=`<g data-hidden="true" data-stereo-aux="radius">${line([210,268],[210+radiusPx,268],{color:'#b05d2d',dash:true})}</g>`+label(210+radiusPx/2,326,'r = '+F(radius),'radius');
  if(height!==undefined)s+=line([210,40],[210,268],{color:'#b05d2d',dash:true})+label(169,222,'h = '+F(height),'height')+rightAngle(210,268,19,-19,true);
  if(slant!==undefined)s+=label(265+radiusPx/2,apexY+heightPx/2,'l = '+F(slant),'slant');
  if(cut){
   const y=40+228*cut;
   s+=ring(210,y,108*cut,28*cut,{kind:'cone-section',color:'#b05d2d'});
   // The two heights start at the same vertex, not at the base of the frustum.
   s+=line([210,40],[210,268],{color:'#6c8277',dash:true,width:2});
   s+=line([210,268],[318,268],{color:'#6c8277',dash:true,width:2})+rightAngle(210,268,19,-19,true);
   s+=line([72,40],[72,y],{color:'#b05d2d'})+path(`M65 40h14M65 ${y}h14`,{color:'#b05d2d'});
   s+=label(47,(40+y)/2+8,'h')+path('M350 40V268M343 40h14M343 268h14',{color:'#526c6b'})+label(376,165,'H');
  }
  if(smallVolume!==undefined)s+=label(210,20,'V малого = '+F(smallVolume),'small-volume');
  if(wholeVolume!==undefined)s+=label(210,20,'V большого = '+F(wholeVolume),'whole-volume');
  if(ratio!==undefined)s+=fraction(150,335,'h','H')+label(196,343,'=')+fraction(244,335,1,ratio,'height-ratio');
  return s;
 }
 function pyramid(n,side,edge,height){
  // Affine view of a regular base. Opposite vertices have one midpoint.
  const cx=210,cy=232,apex=[cx,43],radius=132,tilt=.38;
  const pts=Array.from({length:n},(_,i)=>{
   const angle=(n===6?180:157)*Math.PI/180-2*Math.PI*i/n;
   return [cx+radius*Math.cos(angle),cy+radius*tilt*Math.sin(angle)];
  });
  const front=n/2+1;
  let s=path('M'+pts.map(p=>p.join(',')).join('L')+'Z',{fill:'#edf6f0',width:0});
  s+=path('M'+pts.slice(0,front).map(p=>p.join(',')).join('L'));
  s+=path('M'+pts.slice(front-1).concat([pts[0]]).map(p=>p.join(',')).join('L'),{dash:true,color:'#8da99a'});
  pts.forEach((p,i)=>{s+=line(p,apex,{dash:i>=front,color:i>=front?'#8da99a':'#216e56'});});
  if(side!==undefined)s+=label((pts[0][0]+pts[1][0])/2,310,'a = '+F(side),'side');
  if(edge!==undefined)s+=label(102,151,F(edge),'lateral-edge');
  if(height!==undefined){
   const hidden={color:'#b05d2d',dash:true};
   // The mark must terminate on a ray in the base. Use the segment from
   // the foot of the altitude to the right edge, at the same projected y.
   const [a,b]=pts.slice(1,3),x=n===6?pts[3][0]:a[0]+(cy-a[1])*(b[0]-a[0])/(b[1]-a[1]);
   s+=line(apex,[cx,cy],hidden)+line([cx,cy],[x,cy],hidden);
   s+=rightAngle(cx,cy,19,-19,true)+label(274,192,'h = '+F(height),'height');
  }
  return s;
 }
 function composite(n){
  const lower=n===3?[[95,270],[300,270],[235,220]]:[[85,275],[275,275],[337,221],[147,221]],upper=lower.map(([x,y])=>[x,y-100]),apex=[211,42];
  const front=n===3?2:3;
  let s=path('M'+lower.map(p=>p.join(',')).join('L')+'Z',{fill:'#f5faf7',width:0});
  s+=path('M'+lower.slice(0,front).map(p=>p.join(',')).join('L'));
  s+=path('M'+lower.slice(front-1).concat([lower[0]]).map(p=>p.join(',')).join('L'),{dash:true,color:'#8da99a'});
  lower.forEach((p,i)=>{s+=line(p,upper[i],{dash:i===lower.length-1});});
  s+=path('M'+upper.slice(0,front).map(p=>p.join(',')).join('L'),{color:'#a66a37'});
  s+=path('M'+upper.slice(front-1).concat([upper[0]]).map(p=>p.join(',')).join('L'),{color:'#a66a37',dash:true});
  upper.forEach((p,i)=>{s+=line(p,apex,{dash:i===upper.length-1});});
  return s;
 }
 function tank(litres,factor,after){
  const top=270-100*(after?factor:1);
  let s=path('M95 55V270H305V55',{fill:'#f9fcfa'})+path(`M96 ${top}H304V269H96Z`,{fill:'#d9edf6',color:'#5e9db6',width:2});
  if(after)s+=path('M171 234H235L257 215H193ZM171 234V259H235V234M235 259L257 240V215',{fill:'#b6c6c5',color:'#526c6b',width:2});
  s+=line([327,270],[327,top],{color:'#b05d2d',dash:true})+label(361,(270+top)/2+8,after?F(factor)+'h':'h',after?'level-factor':undefined);
  s+=label(200,305,after?'Та же вода и деталь':F(litres)+' л воды',after?undefined:'litres');
  return s;
 }
 function supports(t){return !!t&&ids.has(t.id);}
 function visual(t){
  if(!supports(t))return '';
  const p=t.params||{},m=t.model||{},id=t.id;let figures=[],note='Чертёж схематический. На нём подписаны только данные условия.';
  switch(id){
   case 'box':figures=[figure('Закрытая коробка',box({a:m.a,b:m.b,h:m.h}))];break;
   case 'roundbody':{
    if(m.body==='sphere')figures=[figure('Шар',`<circle cx="210" cy="164" r="112" fill="#edf6f0" stroke="#216e56" stroke-width="3"/>`+ring(210,164,112,28,{kind:'sphere-equator',width:2})+`<g data-hidden="true" data-stereo-aux="radius">${line([210,164],[322,164],{color:'#b05d2d',dash:true})}</g>`+`<circle cx="210" cy="164" r="3" fill="#173e3c"/>`+label(256,116,'r = '+F(m.a),'radius'))];
    else figures=[figure(m.body==='cone'?'Конус':'Цилиндр',m.body==='cone'?cone({radius:m.a,height:m.h}):cylinder({radius:'r = '+F(m.a),height:m.h}))];break;
   }
   case 'pyramid':figures=[figure('Пирамида с квадратным основанием',pyramid(4,m.a,undefined,m.h))];note+=' Высота h перпендикулярна основанию. На рисунке она проходит через центр квадрата. Для вычисления объёма это не обязательно.';break;
   case 'scale':figures=[figure('Сечение параллельно основанию',cone({cut:1/3,wholeVolume:27*(2+t.seed%7),ratio:3}))];note+=' h — высота малого конуса, H — высота большого. Измерять длины по экрану не нужно.';break;
   case 'practice-displacement':figures=[figure('До погружения',tank(p.litres,p.factor,false)),figure('После погружения',tank(p.litres,p.factor,true))];note+=' Схема вертикального сечения бака. Деталь целиком под водой; вода не вылилась.';break;
   case 'practice-pour':{
    const firstDepth=130;
    figures=[figure('Первый цилиндр',cylinder({radius:'r',height:p.oldH,waterDepth:firstDepth,radiusSize:100/p.ratio})),figure('Второй цилиндр',cylinder({radius:F(p.ratio)+'r',waterDepth:firstDepth/p.ratio**2}))];
    note+=` Глубину измеряют от дна до поверхности воды. В первом цилиндре это ${F(p.oldH)} см. Во втором искомая глубина отмечена знаком вопроса.`;break;
   }
   case 'practice-joined-surface':figures=[figure('Два куба, склеенные целыми гранями',box({a:p.a,b:p.a,h:p.a},true))];note+=' Рыжим отмечены внешние линии соединения кубов; общая грань находится внутри.';break;
   case 'practice-faces':figures=[figure(nName(p.n)+' и пирамида',composite(p.n))];note+=' Рыжим отмечены рёбра соединения. Сама общая грань находится внутри тела. Соседние внешние грани не лежат в одной плоскости.';break;
   case 'practice-cone-area':{const r2=p.r*p.ratio,l2=p.l*2,unitScale=Math.min(108/r2,228/Math.max(Math.sqrt(p.l*p.l-p.r*p.r),Math.sqrt(l2*l2-r2*r2)));figures=[figure('Первый конус',cone({radius:p.r,slant:p.l,unitScale})),figure('Второй конус',cone({radius:r2,slant:l2,unitScale}))];note+=' l — образующая конуса. Оба конуса показаны в одном масштабе.';break;}
   case 'practice-pyramid-lateral':figures=[figure('Правильная '+(p.n===6?'шестиугольная':'четырёхугольная')+' пирамида',pyramid(p.n,10*p.s,13*p.s))];note+=' Дано боковое ребро, а высоту боковой грани предстоит найти.';break;
   case 'practice-box-diagonal':figures=[figure('Диагональ боковой грани',box({a:p.a,b:p.b,d:p.d},false,true))];note+=' Выделенная диагональ лежит в грани с ребром '+F(p.a)+'. Высота пока неизвестна.';break;
   case 'practice-similar-volume':figures=[figure('Малый и большой конусы',cone({cut:1/p.factor,smallVolume:p.small,ratio:p.factor}))];note+=' h — высота малого конуса, H — высота большого. Плоскость сечения параллельна основанию.';break;
  }
  return `<div class="stereo-figures" data-stereo-task="${E(id)}"><div style="display:flex;flex-wrap:wrap;gap:16px;align-items:start">${figures.join('')}</div><p class="muted">${E(note)}</p></div>`;
 }
 function nName(n){return n===3?'Треугольная призма':'Прямоугольный параллелепипед';}
 root.PathStereoFigures=Object.freeze({supports,visual});
 // Six current families use a step-plan model. Add their diagram while leaving
 // the plan controller, semantic state and persistence callback unchanged.
 if(root.PathModels){const previous=root.PathModels.mount;root.PathModels.mount=function(el,t,options){
  if(!supports(t)||t.model.kind!=='plan')return previous(el,t,options);
  el.innerHTML=visual(t)+'<div data-stereo-plan></div>';
  const session=previous(el.querySelector('[data-stereo-plan]'),t,options);el.pathModel=session;return session;
 };}
 if(typeof module!=='undefined')module.exports=root.PathStereoFigures;
})(typeof window==='undefined'?globalThis:window);
