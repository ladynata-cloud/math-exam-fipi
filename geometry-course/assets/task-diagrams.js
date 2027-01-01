/* Condition diagrams use only givens. Coordinates may be derived from givens,
 * but labels never copy the answer or a future solution step. */
(function(root){
  'use strict';
  const D=root.GeoProofDiagrams||(typeof require==='function'?require('./proof-diagrams.js'):null);
  const H=D.helpers,{base,segment,polygon,annotate,tri,regular,add,sub,mul,mid,dist,polar,foot}=H;
  const unitIds=['segments','angles','equality','length','measure-angle','perpendicular','triangle-sas','cevians','triangle-signs','compass','parallels','parallel-angles','triangle-angles','right-triangle','distance','angle-locus','perp-locus','chords-tangent','triangle-circles','axis','polygons','parallelogram','trapezoid','rectangle','rhombus','central','area-basics','area-parallelogram','area-triangle','area-trapezoid','pythagoras','heron','similarity','similarity-signs','midline','centers','projections','similarity-measure','trig-right','circle-position','inscribed','chord-angles','cyclic-quad','vectors','vector-add','vector-scale','vector-basis','coordinates','line-circle-equations','trig-circle','area-sine','sine-rule','cosine-rule','solve-triangle','dot-product','regular-polygons','circle-metric','movement','translation-rotation','symmetry-method','polygon-similarity','homothety','similarity-method'];
  const rad=d=>d*Math.PI/180;
  const nums=q=>(String(q).replace(/[−–]/g,'-').match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
  function sides(m,a,b,c){const x=(b*b+c*c-a*a)/(2*c),h=Math.sqrt(Math.max(0,b*b-x*x));return tri(m,['A','B','C'],[[0,0],[c,0],[x,h]]);}
  function sideLabels(m,items){for(const [a,b,text]of items){const v=mid(m.points[a],m.points[b]);annotate(m,[v[0],v[1]+.4],text);}return m;}
  function coordinate(m,p,name){
    m.points[name]=p;
    (m.pointLabels??={})[name]=name+' ('+p[0]+'; '+p[1]+')';
    (m.pointOffsets??={})[name]=[0,p[1]<0?25:-14];
  }
  // Reveals are additive construction steps. A step may replace individual
  // collections when a provisional construction is superseded by the next one.
  function explicit(scene,value=0){
    if(!scene||typeof scene!=='object'||!scene.points)return null;
    const step=Math.max(0,Math.floor(Number(value)||0));
    const m={...base(),...JSON.parse(JSON.stringify(scene))};
    const arrays=['segments','polygons','circles','labels','arcs','rightAngles'];
    for(const reveal of (m.reveals||[]).filter(r=>Number.isFinite(r.step)&&r.step<=step).sort((a,b)=>a.step-b.step)){
      if(reveal.replace)for(const key of arrays)if(Array.isArray(reveal.replace[key]))m[key]=reveal.replace[key];
      for(const name of reveal.removePoints||[])delete m.points[name];
      for(const key of ['points','pointLabels','pointOffsets'])if(reveal[key])m[key]={...(m[key]||{}),...reveal[key]};
      for(const key of arrays)if(Array.isArray(reveal[key]))m[key]=[...(m[key]||[]),...reveal[key]];
      if(reveal.caption!==undefined)m.caption=reveal.caption;
    }
    delete m.reveals;
    m.segments=(m.segments||[]).map(x=>Array.isArray(x)?{a:x[0],b:x[1],...(x[2]||{})}:x);
    m.polygons=(m.polygons||[]).map(x=>Array.isArray(x)?{vertices:x}:x);
    m.step=step;
    return m;
  }
  function model(unit,task,options={}){
    if(!unit||!task)return null;
    const custom=explicit(task.meta?.scene,options.step);
    if(custom){custom.id=unit.id;custom.title=task.question;return custom;}
    const q=task.question,n=nums(q),kind=task.meta?.diagram?.type||unit.calc,step=options.step||0;
    let m=base();m.id=unit.id;m.title=q;m.caption='Данные указаны на рисунке и в условии. Искомую величину нужно определить.';
    if(kind==='segment'){const a=n[0];m.points={A:[0,0],M:[a,0],B:[2*a,0]};segment(m,'A','B');annotate(m,[a/2,.7],`${a} см`);annotate(m,[a,-1],'AB = ?; AM = MB');}
    else if(kind==='compare'){const a=n[0]*10,b=n[1];m.points={A:[0,0],B:[a,0],C:[0,-b/4],D:[b,-b/4]};segment(m,'A','B');segment(m,'C','D',{accent:true});annotate(m,[a/2,b/8],`${n[0]} см`);annotate(m,[b/2,-b/4+b/8],`${b} мм`);m.caption='Оба отрезка изображены в одном масштабе. Сначала приведи длины к одной единице.';}
    else if(kind==='length'){const [a,b]=n;m.points={A:[0,0],B:[a-b,0],C:[a,0]};segment(m,'A','C');annotate(m,[a/2,1],`AC = ${a} см`);annotate(m,[a-b/2,-1],`${b} см`);annotate(m,[(a-b)/2,-1],'?');}
    else if(kind==='angle'||kind==='angle-sum'){const a=kind==='angle'?n[0]:n[0]/2,b=kind==='angle'?n[1]:a;m.points={C:[0,0],A:polar(5,0),D:polar(4,a),B:polar(5,a+b)};['A','B','D'].forEach(id=>segment(m,'C',id,{accent:id==='D'}));m.arcs=[{center:'C',radius:1.2,start:0,end:a},{center:'C',radius:1.6,start:a,end:a+b}];if(kind==='angle'){annotate(m,polar(2.1,a/2),`${a}°`);annotate(m,polar(2.5,a+b/2),`${b}°`);}else annotate(m,[2.7,3],`∠ACB = ${n[0]}°`);}
    else if(kind==='adjacent'){m.points={O:[0,0],A:[-4,0],B:[4,0],C:polar(4,n[0]),D:polar(4,n[0]+180)};segment(m,'A','B');segment(m,'C','D');m.arcs=[{center:'O',radius:1,start:0,end:n[0]}];annotate(m,polar(1.8,n[0]/2),`${n[0]}°`);annotate(m,polar(1.8,(n[0]+180)/2),'?');}
    else if(kind==='perimeter'||kind==='heron'){sides(m,n[0],n[1],n[2]);sideLabels(m,[['B','C',n[0]],['A','C',n[1]],['A','B',n[2]]]);}
    else if(kind==='isosceles'){const x=n[0];tri(m,['A','B','C'],[[0,0],[2*x,0],[x,1.5*x]]);m.points.D=[x,0];segment(m,'C','D',{accent:true});annotate(m,[x/2,-x/4],`${x} см`);m.caption='CA = CB; CD — биссектриса. Равенство отрезков основания нужно обосновать.';}
    else if(kind==='congruence'){tri(m);tri(m,['D','E','F'],[[8,0],[14,0],[10,4]]);m.caption='Схемы показывают обозначения. Равными разрешено считать только элементы, перечисленные в условии.';}
    else if(kind==='radius'){m.points={O:[0,0],A:[-n[0],0],B:[n[0],0]};m.circles=[{center:'O',radius:n[0]}];segment(m,'A','B',{accent:true});annotate(m,[n[0]/2,n[0]/3],`${n[0]} см`);m.caption='Хорда проходит через центр O. В ответе нужна длина всей хорды AB.';}
    else if(kind==='parallel'||kind==='parallel-angles'){
      const pair=kind==='parallel',a=pair?n[0]:180-n[0],b=pair?n[1]:a,cot=3/Math.tan(rad(a));
      m.points={O:[0,0],P:[cot,3]};
      segment(m,[-4,0],[cot+4,0]);segment(m,polar(cot+4,a-b+180,m.points.P),polar(4,a-b,m.points.P));
      segment(m,[-cot/3,-1],[4*cot/3,4],{accent:true});
      m.arcs=[{center:'O',radius:.7,start:0,end:a},{center:'P',radius:.7,start:pair?180+a-b:180+a,end:pair?180+a:360}];
      annotate(m,polar(1.5,a/2),pair?`${a}°`:'?');
      annotate(m,add(m.points.P,polar(1.5,pair?180+a-b/2:270+a/2)),`${pair?b:n[0]}°`);
      m.caption=pair?'Выделены накрест лежащие углы.':'Найди односторонний внутренний угол.';
    }
    else if(kind==='triangle-angle'){const [a,b]=n,c=180-a-b,L=6,y=L*Math.sin(rad(a))*Math.sin(rad(b))/Math.sin(rad(c)),x=y/Math.tan(rad(a));tri(m,['A','B','C'],[[0,0],[L,0],[x,y]]);const end=add(m.points.C,mul(sub(m.points.C,m.points.A),.5));segment(m,'C',end,{accent:true});annotate(m,[.7,.5],`${a}°`);annotate(m,[5.3,.5],`${b}°`);m.caption='Одна сторона продолжена за C. Нужен внешний угол, смежный с внутренним углом C.';}
    else if(kind==='right30'||kind==='solve-triangle'){const hyp=kind==='right30'?n[0]:2*n[2],small=hyp/2,big=hyp*Math.sqrt(3)/2;tri(m,['A','B','C'],[[0,big],[small,0],[0,0]]);m.rightAngles=[{vertex:'C',a:'A',b:'B'}];annotate(m,[small*.22,big*.75],'30°');if(kind==='right30'){annotate(m,[small*.7,big*.5],`${hyp} см`);annotate(m,[small*.5,-hyp*.12],'?');}else{annotate(m,[small*.5,-hyp*.12],`${small} см`);annotate(m,[small*.7,big*.5],'?');annotate(m,[small*.7,big*.1],'60°');}}
    else if(kind==='distance'){const h=n[0],len=n[1],x=Math.sqrt(len*len-h*h);m.points={P:[0,h],H:[0,0],A:[x,0]};segment(m,[-h,0],[x+h,0]);segment(m,'P','H',{accent:true});segment(m,'P','A');m.rightAngles=[{vertex:'H',a:'A',b:'P'}];annotate(m,[-h*.35,h/2],`${h}`);annotate(m,[x*.6,h*.6],`${len}`);}
    else if(kind==='locus'){const r=n[0];m=D.model('angle-locus');const k=r/dist(m.points.P,m.points.H);for(const name of Object.keys(m.points))m.points[name]=mul(m.points[name],k);m.id=unit.id;m.title=q;annotate(m,[4.8*k,k],`PH = ${r} см; PH + PK = ?`);m.caption='P на внутренней биссектрисе. Сравниваются перпендикулярные расстояния до прямых сторон.';}
    else if(kind==='midpoint'){const r=n[0];m.points={A:[-r*.6,0],B:[r*.6,0],M:[0,0],P:[0,r*.8]};segment(m,'A','B');segment(m,'P','A');segment(m,'P','B');segment(m,'P','M',{accent:true});m.rightAngles=[{vertex:'M',a:'B',b:'P'}];annotate(m,[-r*.45,r*.5],`${r} см`);annotate(m,[r*.45,r*.5],'?');}
    else if(kind==='tangent'){const length=n[0],r=length*.6,p=Math.hypot(r,length),x=r*r/p,y=Math.sqrt(r*r-x*x);m.points={O:[0,0],P:[p,0],A:[x,y],B:[x,-y]};m.circles=[{center:'O',radius:r}];segment(m,'P','A');segment(m,'P','B',{accent:true});segment(m,'O','A',{dashed:true});segment(m,'O','B',{dashed:true});annotate(m,[(x+p)/2,y*.7],`PA = ${length} см`);m.caption='PA и PB — касательные из одной точки. В ответе нужна их сумма, а не один отрезок.';}
    else if(kind==='inradius'){const r=n[0],k=r/2;tri(m,['A','B','C'],[[6*k,0],[0,8*k],[0,0]]);m.points.I=[2*k,2*k];m.points.H=[3.6*k,3.2*k];m.points.K=[0,2*k];m.points.L=[2*k,0];m.circles=[{center:'I',radius:r}];['H','K','L'].forEach(id=>segment(m,'I',id,{accent:true}));annotate(m,[5*k,6*k],`IH = ${r} см`);m.caption='Каждый отмеченный радиус перпендикулярен соответствующей стороне. Нужна сумма трёх расстояний.';}
    else if(kind==='reflection'){const r=n[0];m.points={P:[-r,0],H:[0,0],'P′':[r,0]};segment(m,[0,-r],[0,r]);segment(m,'P','P′',{accent:true});annotate(m,[-r/2,r/3],`${r} см`);annotate(m,[r/2,r/3],'?');annotate(m,[r/4,r],'l');m.rightAngles=[{vertex:'H',a:'P′',b:[0,r]}];}
    else if(kind==='polygon'){regular(m,n[0]);m.caption=`Выпуклый многоугольник: ${n[0]} вершин. Выбери одну вершину и мысленно проведи диагонали.`;}
    else if(kind==='parallelogram'){const [a,b]=n;m.points={O:[0,0],A:[-a,0],C:[a,0],B:polar(b,65),D:polar(b,245)};polygon(m,['A','B','C','D']);segment(m,'A','C');segment(m,'B','D');annotate(m,[-a/2,.7],`AO = ${a}`);annotate(m,mul(m.points.B,.6),`BO = ${b}`);}
    else if(kind==='trapezoid'||kind==='area-trapezoid'){const [a,b]=n,h=kind==='area-trapezoid'?n[2]:(a+b)*.25,offset=(b-a)/2;m.points={A:[0,0],B:[offset,h],C:[offset+a,h],D:[b,0],M:[offset/2,h/2],N:[(b+offset+a)/2,h/2]};polygon(m,['A','B','C','D']);if(kind==='trapezoid')segment(m,'M','N',{accent:true});else{delete m.points.M;delete m.points.N;}annotate(m,[b/2,-h*.25],`${b} см`);annotate(m,[b/2,h*1.25],`${a} см`);if(kind==='area-trapezoid'){segment(m,[b,0],[b,h],{dashed:true});annotate(m,[b+h*.3,h/2],`h = ${h}`);}else annotate(m,[b/2,h*.65],'MN = ?');}
    else if(kind==='rectangle'){const d=n[0],w=d*.8,h=d*.6;m.points={A:[0,0],B:[w,0],C:[w,h],D:[0,h],O:[w/2,h/2]};polygon(m,['A','B','C','D']);segment(m,'A','C',{accent:true});segment(m,'B','D');annotate(m,[w/2,h*.85],`AC = ${d} см`);annotate(m,[w*.8,h*.2],'OB = ?');m.rightAngles=[{vertex:'A',a:'B',b:'D'}];}
    else if(kind==='rhombus'){const a=n[0]/2,u=4*Math.cos(rad(a)),v=4*Math.sin(rad(a));m.points={A:[-u,0],B:[0,v],C:[u,0],D:[0,-v],O:[0,0]};polygon(m,['A','B','C','D']);segment(m,'A','C');segment(m,'B','D');m.pointOffsets={A:[-10,20],C:[10,20],O:[10,18]};m.arcs=[{center:'A',radius:u*.28,start:-a,end:a}];annotate(m,[-u*.6,0],`${n[0]}°`);m.caption='Дан полный угол BAD. Искомый угол ABO находится при другой вершине.';}
    else if(kind==='central'){const d=n[0];m.points={A:[-d/2,0],O:[0,0],'A′':[d/2,0]};segment(m,'A','A′',{accent:true});annotate(m,[0,d/5],`AA′ = ${d} см`);}
    else if(kind==='area'){const [a,b]=n;m.points={A:[0,0],B:[a,0],C:[a,b],D:[0,b]};polygon(m,['A','B','C','D']);annotate(m,[a/2,-.8],`${a} м`);annotate(m,[a+.8,b/2],`${b} м`);}
    else if(kind==='area-parallelogram'){const [a,h,b]=n,x=Math.sqrt(b*b-h*h);m.points={A:[0,0],B:[a,0],C:[a+x,h],D:[x,h],H:[x,0]};polygon(m,['A','B','C','D']);segment(m,'D','H',{accent:true});segment(m,'A','H',{dashed:true});m.rightAngles=[{vertex:'H',a:[x+1,0],b:'D'}];annotate(m,[a/2,-.8],`${a} см`);annotate(m,[x+.6,h/2],`${h} см`);annotate(m,[x/2-.7,h/2],`${b} см`);}
    else if(kind==='area-triangle'){const [a,h]=n;tri(m,['A','B','C'],[[0,0],[a,0],[a*.35,h]]);m.points.H=[a*.35,0];segment(m,'C','H',{accent:true});m.rightAngles=[{vertex:'H',a:'B',b:'C'}];annotate(m,[a/2,-.8],`${a} см`);annotate(m,[a*.35+.6,h/2],`${h} см`);}
    else if(kind==='pythagoras'){const [c,a]=n,b=Math.sqrt(c*c-a*a);tri(m,['A','B','C'],[[0,a],[b,0],[0,0]]);m.rightAngles=[{vertex:'C',a:'A',b:'B'}];annotate(m,[-a*.2,a/2],a);annotate(m,[b*.6,a*.6],c);annotate(m,[b*.5,-a*.2],'?');}
    else if(kind==='similarity'||kind==='scale-area'){const k=kind==='similarity'?n[0]:Math.sqrt(n[0]);tri(m,['A','B','C'],[[0,0],[3,0],[1,2]]);const gap=4;tri(m,['D','E','F'],[[gap,0],[gap+3*k,0],[gap+k,2*k]]);m.caption=kind==='similarity'?`Соответствующие стороны большого треугольника в ${k} раза длиннее. Площадь не подписана.`:'Подобные фигуры. Из условия известно отношение площадей; линейное отношение нужно найти.';}
    else if(kind==='similarity-signs'){
      const [a,b,d,f]=n;
      tri(m,['A','B','C'],[[0,0],[4,0],polar(4*Math.sin(rad(b))/Math.sin(rad(180-a-b)),a)]);
      tri(m,['D','E','F'],[[6,0],[12,0],polar(6*Math.sin(rad(180-d-f))/Math.sin(rad(f)),d,[6,0])]);
      m.pointLabels={A:'A '+a+'°',B:'B '+b+'°',D:'D '+d+'°',F:'F '+f+'°'};
    }
    else if(kind==='midline'||kind==='similarity-method'){const L=kind==='midline'?n[0]:n.at(-1);tri(m,['A','B','C'],[[0,0],[L,0],[L*.35,L*.7]]);m.points.M=mid(m.points.A,m.points.C);m.points.N=mid(m.points.B,m.points.C);segment(m,'M','N',{accent:true});annotate(m,[L/2,-L*.13],`AB = ${L} см`);m.caption='M и N соответствуют A и B. Длина средней линии не показана.';}
    else if(kind==='centroid'){m=D.model('centroid',0);const k=n[0]/dist(m.points.A,m.points.M);for(const name of Object.keys(m.points))m.points[name]=mul(m.points[name],k);m.id=unit.id;m.title=q;annotate(m,[5*k,4.5*k],`AM = ${n[0]} см; AG = ?`);m.caption='G — пересечение медиан. Длину отсчитывай от указанной в вопросе вершины.';}
    else if(kind==='projection'){const [a,b]=n,h=Math.sqrt(a*b);tri(m,['A','B','C'],[[0,0],[a+b,0],[a,h]]);m.points.H=[a,0];segment(m,'C','H',{accent:true});m.rightAngles=[{vertex:'H',a:'B',b:'C'},{vertex:'C',a:'A',b:'B'}];annotate(m,[a/2,-h*.18],`${a}`);annotate(m,[a+b/2,-h*.18],`${b}`);annotate(m,[a+h*.18,h/2],'?');}
    else if(kind==='shadow'){const [h,small,large]=n,k=large/small,gap=small+large*.2;tri(m,['A','B','C'],[[0,0],[small,0],[0,h]]);tri(m,['D','E','F'],[[gap,0],[gap+large,0],[gap,h*k]]);annotate(m,[small/2,-h*.3],`${small} м`);annotate(m,[gap+large/2,-h*.3],`${large} м`);annotate(m,[-small*.2,h/2],`${h} м`);annotate(m,[gap-small*.2,h*k/2],'?');m.rightAngles=[{vertex:'A',a:'B',b:'C'},{vertex:'D',a:'E',b:'F'}];}
    else if(kind==='trig'){const [a,b,c]=n;tri(m,['A','B','C'],[[0,a],[b,0],[0,0]]);m.rightAngles=[{vertex:'C',a:'A',b:'B'}];annotate(m,[-a*.22,a/2],a);annotate(m,[b/2,-a*.2],b);annotate(m,[b*.6,a*.6],c);annotate(m,[b*.8,a*.1],'α');}
    else if(kind==='circle-position'){const [R,r,d]=n;m.points={'O₁':[0,0],'O₂':[d,0]};m.circles=[{center:'O₁',radius:R},{center:'O₂',radius:r,accent:true}];segment(m,'O₁','O₂',{dashed:true});annotate(m,[d/2,-Math.max(R,r)*1.25],`d = ${d}; R = ${R}; r = ${r}`);m.caption='Одинаковый масштаб по обеим осям. Сравни расстояние с обеими границами существования пересечений.';}
    else if(kind==='inscribed'){const arc=n[0];m.points={O:[0,0],A:polar(3,0),B:polar(3,arc),C:polar(3,(arc+360)/2)};m.hiddenPoints=['O'];m.circles=[{center:'O',radius:3}];segment(m,'C','A');segment(m,'C','B');m.arcs=[{center:'O',radius:3.08,start:0,end:arc}];annotate(m,polar(3.8,arc/2),`${arc}°`);}
    else if(kind==='chord-angle'){const [far,near]=n,R=3,u=near/2,v=far/2,Au=polar(R,u),Bu=polar(R,v),Px=(Au[0]*Bu[1]-Bu[0]*Au[1])/(Bu[1]-Au[1]);m.points={O:[0,0],P:[Px,0],A:Au,B:Bu,C:polar(R,-u),D:polar(R,-v)};m.hiddenPoints=['O'];m.circles=[{center:'O',radius:R}];segment(m,'P','B');segment(m,'P','D');m.arcs=[{center:'O',radius:3.08,start:-u,end:u},{center:'O',radius:3.18,start:v,end:360-v}];m.caption='Дуги задаются в условии. Угол внешний: используй половину разности дальней и ближней дуг.';/* Replace the far endpoints to make its minor/major arc exactly the given far measure. */
      const angle=180-far/2,B2=polar(R,angle),P2=(Au[0]*B2[1]-B2[0]*Au[1])/(B2[1]-Au[1]);m.points.P=[P2,0];m.points.B=B2;m.points.D=polar(R,-angle);m.arcs=[{center:'O',radius:3.08,start:-u,end:u},{center:'O',radius:3.18,start:angle,end:360-angle}];m.pointOffsets={A:[14,-20],C:[14,24],P:[32,4]};annotate(m,[0,-4.1],`Дуги: BD ${far}°; AC ${near}°`);m.labels.push({at:[5,0],text:''});}
    else if(kind==='cyclic'){const a=n[0],b=2*a-180;m.points={O:[0,0],A:polar(3,0),B:polar(3,90),C:polar(3,180),D:polar(3,90+2*a)};m.hiddenPoints=['O'];m.circles=[{center:'O',radius:3}];polygon(m,['A','B','C','D']);m.caption=`Выпуклый вписанный четырёхугольник. Дан угол ${a}°; требуется противоположный.`;/* Pick endpoints B,D whose opposite arc has length 2a. */m.points.B=polar(3,180-a);m.points.D=polar(3,180+a);annotate(m,[2.2,.2],`${a}°`);}
    else if(kind==='vector'){const a=n[0],b=n[1],opposite=q.includes('противоположно');m.points={A:[0,0],B:[a,0],C:[opposite?b:0,-Math.max(a,b)*.3],D:[opposite?0:b,-Math.max(a,b)*.3]};segment(m,'A','B',{arrow:true});segment(m,'C','D',{arrow:true,accent:true});annotate(m,[a/2,a*.18],`${a} см`);annotate(m,[b/2,-Math.max(a,b)*.48],`${b} см`);}
    else if(kind==='vector-add'){const [a,b]=n;m.points={O:[0,0],U:[a,0],V:[b,0]};segment(m,'O','U',{arrow:true});segment(m,[0,-a*.25],[b,-a*.25],{arrow:true,accent:true});annotate(m,[a/2,a*.15],`|u| = ${a}`);annotate(m,[b/2,-a*.4],`|v| = ${b}`);m.caption='Оба вектора сонаправлены. Для разности сравни концы при общем начале.';}
    else if(kind==='vector-scale'){const [a,k]=n;m.points={O:[0,0],U:[a,0],V:[-Math.abs(k)*a,0]};segment(m,'O','U',{arrow:true});segment(m,'O','V',{arrow:true,accent:true});annotate(m,[a/2,a*.4],`|u| = ${a}`);annotate(m,[-Math.abs(k)*a/2,a*.4],`v = −${Math.abs(k)}u`);}
    else if(kind==='basis'){m.points={O:[0,0],E:[1,0],F:[0,1]};m.pointOffsets={F:[14,-9]};m.axes=true;segment(m,'O','E',{arrow:true});segment(m,'O','F',{arrow:true,accent:true});m.caption='e и f — единичные векторы координатных осей. Координаты искомого вектора на рисунке не подписаны.';}
    else if(kind==='coordinates'){m.points={};coordinate(m,[n[0],n[1]],'A');coordinate(m,[n[2],n[3]],'B');segment(m,'A','B');m.axes=true;m.caption='M предстоит найти. Рисунок показывает данные концы, не готовые координаты середины.';}
    else if(kind==='circle-equation'){const [a,b,r2]=n;m.points={O:[Math.abs(a),-b]};m.circles=[{center:'O',radius:Math.sqrt(r2)}];m.axes=true;m.caption='Положение окружности соответствует условию. Координаты центра нужно получить из уравнения.';}
    else if(kind==='trig-circle'){const s=n[0]/n[1],x=-Math.sqrt(1-s*s);m.points={O:[0,0],P:[x,s],H:[x,0]};m.circles=[{center:'O',radius:1}];m.axes=true;segment(m,'O','P',{accent:true});segment(m,'P','H',{dashed:true});m.caption='Тупому углу соответствует вторая четверть. Первая координата P не подписана.';}
    else if(kind==='cosine-rule'&&task.meta.target==='cosine'){
      const {a,b,c}=task.meta;
      sides(m,a,c,b);sideLabels(m,[['A','B',b],['A','C',c],['B','C',a]]);
      m.caption='Угол при A лежит против стороны BC.';
    }
    else if(kind==='area-sine'||kind==='cosine-rule'){const [b,c,a]=n;tri(m,['A','B','C'],[[0,0],[b,0],polar(c,a)]);annotate(m,[b/2,-Math.max(b,c)*.15],b);annotate(m,mul(m.points.C,.55),c);annotate(m,polar(Math.min(b,c)*.25,a/2),`${a}°`);}
    else if(kind==='sine-rule'){
      const {alpha,side,coefficient:R,target}=task.meta;
      const beta=target==='side'?30:(180-alpha)/2;
      m.points={O:[0,0],B:polar(R,0),C:polar(R,2*alpha),A:polar(R,2*(alpha+beta))};
      m.circles=[{center:'O',radius:R}];polygon(m,['A','B','C']);
      m.pointLabels={A:'A '+alpha+'°',B:target==='side'?'B 30°':'B'};
      annotate(m,mid(m.points.B,m.points.C),'a = '+side);m.caption='Сторона a лежит против угла A.';
    }
    else if(kind==='dot'){m.points={O:[0,0],U:[n[0],n[1]],V:[n[2],n[3]]};m.pointOffsets={U:[12,18],V:[12,-12]};m.axes=true;segment(m,'O','U',{arrow:true});segment(m,'O','V',{arrow:true,accent:true});annotate(m,add(m.points.U,[0,2]),`u (${n[0]}; ${n[1]})`);annotate(m,add(m.points.V,[0,-2]),`v (${n[2]}; ${n[3]})`);}
    else if(kind==='regular'){
      const {n,side}=task.meta;
      regular(m,n,side/(2*Math.sin(Math.PI/n)));m.points.O=[0,0];
      segment(m,'O','A',{accent:true});segment(m,'O','B',{accent:true});
      m.hiddenPoints=Object.keys(m.points).filter(id=>!['O','A','B'].includes(id));
      m.caption=`∠AOB = ${360/n}°, AB = ${side} см. Все стороны равны.`;
    }
    else if(kind==='arc'){const R=n[0];m.points={O:[0,0],A:polar(R,0),B:polar(R,60)};m.circles=[{center:'O',radius:R}];segment(m,'O','A');segment(m,'O','B');m.arcs=[{center:'O',radius:R,start:0,end:60}];annotate(m,[R*.5,-R*.15],`R = ${R} см`);annotate(m,polar(R*.35,30),'60°');}
    else if(kind==='movement'&&task.meta.rotation){
      tri(m,['A','B','C'],[[1,1],[4,1],[1,3]]);tri(m,['A′','B′','C′'],[[-1,-1],[-4,-1],[-1,-3]]);
      m.axes=true;m.caption='Сравни соответствующие стороны.';
    }
    else if(kind==='movement'){const k=n[0];tri(m,['A','B','C'],[[0,0],[2,0],[0,1]]);tri(m,['D','E','F'],[[3,0],[3+2*k,0],[3,k]]);m.caption=`Изображение второй фигуры увеличено в ${k} раза. Реши, сохраняются ли расстояния между всеми парами точек.`;}
    else if(kind==='translation'){m.points={A:[n[0],n[1]]};m.axes=true;const start=[n[0]+Math.abs(n[2])*.4,n[1]-Math.abs(n[3])*.3];segment(m,start,add(start,[n[2],n[3]]),{arrow:true,accent:true});annotate(m,add(start,[Math.abs(n[2])*.4,0]),`v (${n[2]}; ${n[3]})`);m.caption='Дана точка A и вектор переноса. Образ A′ нужно определить самостоятельно.';}
    else if(kind==='reflection-path'){const a=n[1],b=n[2];m.points={A:[0,a],B:[b,a],M:[b*.3,0]};m.axes=true;segment(m,[-a*.3,0],[b+a*.3,0]);segment(m,'A','M');segment(m,'M','B');annotate(m,[0,a*1.2],`A (0; ${a})`);annotate(m,[b,a*1.2],`B (${b}; ${a})`);if(step>0){m.points['B′']=[b,-a];segment(m,'B','B′',{dashed:true});segment(m,'A','B′',{dashed:true,accent:true});}m.caption='M можно перемещать по оси x. На первом рисунке оптимальная точка не отмечена.';}
    else if(kind==='homothety'){const k=n[2],a=n[3],b=n[4];m.points={O:[0,0],A:[a,b]};m.axes=true;m.pointOffsets={A:[14,8]};segment(m,'O','A',{arrow:true});segment(m,[-a,-b],[a,b],{dashed:true});annotate(m,add(m.points.A,[0,Math.max(2,b*.4)]),`A (${a}; ${b})`);m.caption=`Центр O — начало координат, коэффициент ${k}. Образ A′ предстоит найти.`;}
    else return null;
    m.id=unit.id;m.title=q;return m;
  }
  function figure(unit,task,options={}){return D.render(model(unit,task,options),{kind:'practice',id:unit?.id||'',step:options.step||0,title:task?.question});}
  const api={figure,model,supports:id=>unitIds.includes(id),unitIds:unitIds.slice()};
  root.GeoTaskDiagrams=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
