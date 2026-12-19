/* Condition drawings for Merzlyak and Pogorelov. Only the current givens are
 * used, never a learner's answer, the solution, or the lesson's proof model. */
(function(root){
  'use strict';
  const D=root.GeoProofDiagrams, T=root.GeoTaskDiagrams;
  if(!D||!T)return;
  const {base,segment,polygon,annotate,tri,polar,mid,add,sub,mul,foot}=D.helpers;
  const radians=a=>a*Math.PI/180;
  const sin=a=>Math.sin(radians(a));
  const divide=(a,b,t)=>add(a,mul(sub(b,a),t));
  const right=(m,vertex,a,b)=>m.rightAngles.push({vertex,a,b});
  const highlight={accent:true}, dashed={dashed:true};
  function pair(m,left,right,names='DEF'){
    // Both sketches fit in separate halves. Do not compare measured lengths.
    [left,right].forEach((points,i)=>{
      const x=points.map(p=>p[0]),w=Math.max(...x)-Math.min(...x),h=points[2][1];
      const factor=Math.min(5/w,4/h);
      tri(m,i?[...names]:['A','B','C'],points.map(([u,v])=>[7*i+(u-Math.min(...x))*factor,v*factor]));
    });
    m.caption='Чертежи в отдельных масштабах. Сравнивай только данные из условия.';
  }
  function angles(a,b){
    return [[0,0],[1,0],polar(sin(b)/sin(a+b),a)];
  }
  function sas(ab,ac,a){return [[0,0],[ab,0],polar(ac,a)];}
  function sides(ab,bc,ac){
    const x=(ac*ac+ab*ab-bc*bc)/(2*ab);
    return [[0,0],[ab,0],[x,Math.sqrt(ac*ac-x*x)]];
  }
  function model(u,t,step=0){
    const k=u.calc,q=t.question,meta=t.meta||{};
    if(meta.scene)return T.model(u,t);
    const n=(q.replace(/[−–]/g,'-').match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
    const [a,b,c,d,e,f]=n;
    let m=base();
    const line=(x,y,opt)=>segment(m,x,y,opt);
    const note=(p,v)=>annotate(m,p,v);
    const label=(x,y,v)=>note(mid(m.points[x],m.points[y]),v);
    function diameter(r){
      m.points={O:[0,0],A:[-r,0],B:[r,0]};m.circles=[{center:'O',radius:r}];
      line('A','B',highlight);
    }
    function circum(){
      const r=q.includes('диаметра')?a/2:q.includes('OA+OB')?a/3:a;
      m.points={O:[0,0],A:polar(r,220),B:polar(r,330),C:polar(r,85)};
      polygon(m,['A','B','C']);m.circles=[{center:'O',radius:r}];
      for(const name of 'ABC')line('O',name,dashed);
      if(q.includes('OA='))label('O','A',a);
      if(q.includes('диаметра')){line([-r,0],[r,0],highlight);note([0,-1.2*r],'d = '+a);}
    }
    switch(k){
      // There is no geometric configuration to measure in a question
      // about the meaning of an axiom or the validity of an inference.
      case 'logic':return null;
      case 'line-incidence':
      case 'space-axioms':{
        const names=k==='space-axioms'?['A','B','C']:q.split(/[.?]/)[0].match(/[A-Z]/g);
        const collinear=!q.includes('не лежат');
        names.forEach((s,i)=>m.points[s]=[3*i,i===1&&!collinear?3:0]);
        if(names.length===3&&collinear)line([-1,0],[7,0]);
        break;
      }
      case 'perpendicular-lines':{
        const given=q.includes('Луч OE'), angle=given?90:q.includes('°')?a:63;
        m.points={O:[0,0],A:[4,0],B:[-4,0],C:polar(4,angle),D:polar(4,180+angle)};
        line('A','B');line('C','D');
        if(given){m.points.E=polar(4,a);line('O','E',highlight);right(m,'O','C','A');}
        if(q.includes('°')){
          m.arcs=[{center:'O',radius:1.55,start:0,end:a}];
          note(polar(2.6,a/2),a+'°');
        }
        break;
      }
      case 'parallel':{
        m.points={O:[0,0],P:[0,4]};
        for(const [name,angle] of [['O',a],['P',b]]){
          const p=m.points[name],dir=90-angle;
          line(polar(4,dir,p),polar(4,dir+180,p));
          const end=name==='O'?90:270;
          m.arcs.push({center:name,radius:1,start:end-angle,end});
          note(polar(2,end-angle/2,p),angle+'°');
        }
        line([0,-1.5],[0,5.5],highlight);
        break;
      }
      case 'parallel-angles':
        m=T.model(u,t);
        m.segments[0].a=[Math.min(0,m.points.P[0])-4,0];
        m.segments[1].a=[m.segments[0].a[0],3];
        m.segments[0].b=[4,0];m.segments[1].b=[4,3];
        if(a===90){m.arcs=[];right(m,'O','P',[4,0]);right(m,'P','O',[4,3]);}
        break;
      case 'triangle-exists':
        [a,b,c].forEach((v,i)=>{line([0,-2*i],[v,-2*i],i===2?highlight:{});note([v/2,.55-2*i],v);});
        m.caption='Три отрезка в одном масштабе. Сможешь ли ты замкнуть их в треугольник?';
        break;
      case 'iso-side':
        tri(m,Array.from('ABC'),sides(b,(a-b)/2,(a-b)/2));label('A','B',b);
        m.caption='AC = BC. Периметр равен '+a+' см.';
        break;
      case 'opposite-sides':{
        const ordered=q.includes('длиннее');
        tri(m,[...'ABC'],angles(ordered?b:a,ordered?c:b||180-2*a));
        if(!ordered){m.pointLabels={A:'A '+a+'°'};if(b){m.pointLabels.B='B '+b+'°';label('A','B',c);}}
        break;
      }
      case 'congruence-sss':{
        const named=q.includes('KLM'), known=c!==undefined;
        const left=known?sides(a,b,c):sas(a,b,55);
        pair(m,left,known?sides(a,b,n.length===4?d:c):left,named?'KML':'DEF');
        label('A','B',a);label('B','C',b);
        if(known)label('A','C',c);
        if(d!==undefined&&n.length===4)label('D','F',d);
        if(known&&a*a+b*b===c*c){
          right(m,'B','A','C');
          if(n.length!==4)right(m,named?'M':'E',named?'K':'D',named?'L':'F');
        }
        break;
      }
      case 'congruence-sas-asa':
      case 'triangle-criteria':
      case 'congruence':{
        let p=sas(5,4,58),names='DEF';
        if(q.includes('AB=DF=')){p=sas(a,b,c);names='DFE';}
        else if(q.includes('AB=FD')){p=angles(a,b);names='FDE';}
        else if(q.includes('соответствующие углы'))p=angles(a,b);
        else if(q.includes('Угол C равен'))p=angles(55,125-a);
        else if(q.includes('∠B=∠E=')){
          const len=a*Math.cos(radians(c))+Math.sqrt(b*b-(a*sin(c))**2);
          p=[[0,0],[a,0],polar(len,180-c,[a,0])];
        }else if(q.includes('∠ABC=∠DEF='))p=angles((180-a)/2,a);
        pair(m,p,p,names);
        if(q.includes('AB=DF=')&&c===90){right(m,'A','B','C');right(m,'D','F','E');}
        if(q.includes(' BC='))label('B','C',n.at(-1));
        if(q.includes('∠ABC=∠DEF='))m.pointLabels={B:'B '+a+'°',E:'E '+a+'°'};
        if(q.includes('Угол C равен'))m.pointLabels={C:'C '+a+'°'};
        if(q.includes('AB=DF=')){label('A','B',a);label('A','C',b);m.pointLabels={A:'A '+c+'°',D:'D '+c+'°'};}
        if(q.includes('∠B=∠E=')){label('A','B',a);label('A','C',b);m.pointLabels={B:'B '+c+'°',E:'E '+c+'°'};}
        break;
      }
      case 'similarity-definition':{
        const swap=meta.skill==='correspondence';
        const p=meta.angle?sas(5,6,meta.angle):sides(3,4,5);
        pair(m,p,p,swap?'DFE':'DEF');
        label('A','B',a);label('D',swap?'F':'E',swap?d:b);
        if(meta.angle)m.pointLabels={A:'A '+meta.angle+'°'};
        if(!meta.angle)label('B','C',swap?b:c);
        if(swap){right(m,'B','A','C');right(m,'F','D','E');}
        break;
      }
      case 'similarity-signs':
      case 'similarity-aa':{
        if(!d)return null;
        pair(m,angles(a,b),angles(c,d));
        m.pointLabels={A:'A '+a+'°',B:'B '+b+'°',D:'D '+c+'°',E:'E '+d+'°'};
        if(d===90)right(m,'E','D','F');
        break;
      }
      case 'similarity-sas-sss':{
        if(meta.skill==='sas'){
          pair(m,sas(a,b,c),sas(d,e,f));m.pointLabels={A:'A '+c+'°',D:'D '+f+'°'};
          label('A','B',a);label('A','C',b);label('D','E',d);label('D','F',e);
        }else if(meta.sides1?.length===3){
          pair(m,sides(a,b,c),sides(d,e,f));
          for(const [i,key] of ['AB','BC','AC','DE','EF','DF'].entries())label(...key,n[i]);
          if(a*a+b*b===c*c)right(m,'B','A','C');
          if(d*d+f*f===e*e)right(m,'D','E','F');
        }else return null;
        break;
      }
      case 'triangle-centers':
        if(q.includes('перпендикуляры'))circum();
        else if(q.includes('Биссектрисы')){
          m=T.model({...u,calc:'inradius'},t);m.labels=[];note([-a*.65,a*1.6],'IK = '+a);m.caption='Сравни расстояния от I до BC и AB.';
        }else{
          m.points={A:[1,5],B:[-2,0],C:[6,0],D:[2,0],G:[5/3,5/3]};
          polygon(m,[...'ABC']);line('A','D',highlight);line('B',[3.5,2.5],dashed);line('C',[-.5,2.5],dashed);
          note([4.7,3],'AD = '+a);
        }
        break;
      case 'circumradius':circum();break;
      case 'acute-sine':
      case 'acute-cosine':
      case 'space-perp':{
        const [A,B,C]=k==='space-perp'?['A','B','H']:['A','B','C'];
        tri(m,[A,B,C],[[0,a],[b,0],[0,0]]);right(m,C,A,B);
        label(A,C,a);label(B,C,b);if(c)label(A,B,c);
        if(C==='H')m.caption='Сечение через AH и HB. Отрезок HB лежит в плоскости основания.';
        break;
      }
      case 'disk-area':
        if(q.includes('одного')){
          m.points={O:[0,0],P:[2*a+b,0]};m.circles=[{center:'O',radius:a},{center:'P',radius:b}];
          line('O',[a,0]);line('P',[2*a+2*b,0]);note([0,-a*1.35],a);note([2*a+b,-b*1.15],b);
        }else if(q.includes('диаметр')){diameter(a/2);note([0,-a*.65],'d = '+a);}
        else{m.points={O:[0,0],A:[a,0]};m.circles=[{center:'O',radius:a}];line('O','A');label('O','A',a);}
        break;
      case 'line-circle':
        m.points={O:[0,0],H:[0,b],R:[a,0]};m.circles=[{center:'O',radius:a}];
        line([-1.5*a,b],[1.5*a,b]);line('O','H',highlight);line('O','R');right(m,'H','O',[a,b]);
        label('O','R',a);label('O','H',b);
        break;
      case 'locus-count':
        m.points={A:[0,0],B:[a,0]};line('A','B');label('A','B',a);
        m.circles=[{center:'A',radius:b},{center:'B',radius:b,accent:true}];
        m.caption='Обе окружности имеют радиус '+b+'.';
        break;
      case 'square':
        m.points={A:[0,0],B:[a,0],C:[a,a],D:[0,a]};polygon(m,[...'ABCD']);label('A','B',a);
        break;
      case 'parallelogram-test':
        m=T.model({...u,calc:'parallelogram'},t);m.points.D=mul(m.points.D,1.35);
        m.labels=[];label('A','O',a);label('B','O',b);
        label('O','D','?');m.caption='OD пока неизвестен. Подбери его длину по признаку параллелограмма.';break;
      case 'thales':{
        const r=c/a;
        m.points={O:[0,0],A:[a,0],B:[a+b,0],C:polar(c,40),D:polar(r*(a+b),40)};
        line('O','B');line('O','D');line('A','C',highlight);line('B','D',highlight);
        note([a/2,-.18*(a+b)],a);note([a+b/2,-.18*(a+b)],b);
        label('O','C',c);label('C','D','z');
        m.caption='AC ∥ BD. На обоих лучах считай отрезки от O.';break;
      }
      case 'bisector-ratio':{
        const h=c*.7;
        // Put A on the Apollonius circle, choosing an interior, nonflat triangle.
        const factor=c/(Math.max(a,b)+Math.min(a,b)*.4);
        const points=sides(c,b*factor,a*factor);
        tri(m,['B','C','A'],points);m.points.D=[c*a/(a+b),0];line('A','D',highlight);
        note([c/2,-h*.23],'BC = '+c);m.caption='AD — биссектриса угла BAC. AB : AC = '+a+' : '+b+'.';
        break;
      }
      case 'ceva':
      case 'menelaus':
      case 'trig-ceva':{
        const external=k==='menelaus';
        const s=external?1/b:a,t=external?c:k==='trig-ceva'?1/c:b;
        const A=[3,Math.sqrt(27)],B=[0,0],C=[6,0];
        tri(m,['A','B','C'],[A,B,C]);
        m.points.D=divide(B,C,s/(1+s));
        m.points.E=divide(C,A,t/(external?t-1:t+1));
        m.points.F=divide(A,B,1/(1+s*t));
        if(external){line('A','E',dashed);line('D','E',highlight);}
        else{line('A','D');line('B','E');line('C','F',highlight);}
        m.caption=external?'E лежит на продолжении CA за A. D, F и E лежат на одной прямой.':
          k==='ceva'?'BD : DC = '+a+', CE : EA = '+b+'. Сравни AF и FB.':
          'Сопоставь углы по обе стороны каждой чевианы. Обходи вершины в одном порядке.';
        break;
      }
      case 'euler-line':
        m.points={O:[0,0],G:[a,0],H:[3*a,0]};line('O','H');label('O','G',a);
        break;
      case 'excircle':{
        // Equilateral example with the excircle opposite A.
        const v=a/Math.sqrt(3);
        m.points={A:[0,a],B:[-v,0],C:[v,0],I:[0,-a],H:[0,0]};
        polygon(m,[...'ABC']);m.circles=[{center:'I',radius:a}];
        line('I','H');label('I','H',a);right(m,'H','B','I');
        for(const [side,name] of [['B','K'],['C','L']]){
          m.points[name]=foot(m.points.I,m.points.A,m.points[side]);
          line(side,name,dashed);line('I',name,highlight);right(m,name,side,'I');
        }
        break;
      }
      case 'tangent-quad':{
        // Tangent lengths at consecutive vertices are x, y, z, x for
        // this generator. Successive radii meet at 2 atan(length/r).
        const x=(a+c-b)/2,y=a-x,z=c-x,r=Math.sqrt((2*x*y*z+x*x*(y+z))/(2*x+y+z));
        m.points.O=[0,0];m.circles=[{center:'O',radius:r}];
        let angle=180;
        [x,y,z,x].forEach((len,i)=>{
          const half=Math.atan(len/r)*180/Math.PI;
          m.points['ABCD'[i]]=polar(Math.hypot(len,r),angle+half);
          angle+=2*half;
        });
        polygon(m,[...'ABCD']);label('A','B',a);label('B','C',b);label('C','D',c);
        break;
      }
      case 'equal-base-height':{
        if(q.startsWith('Основание')){
          m=T.model({...u,calc:'area-triangle'},t);
          const x=a*1.25,h=a*b/(2*c);
          m.points.P=[x,0];m.points.Q=[x+c,0];m.points.R=[x+c,h];m.points.S=[x,h];
          polygon(m,[...'PQRS']);label('P','Q',c);
          for(let i=0;i<4;i++)right(m,'PQRS'[i],'PQRS'[(i+1)%4],'PQRS'[(i+3)%4]);
          m.caption='Площади треугольника и прямоугольника одинаковы.';
        }else{
          const unknown=q.includes('площадь ABC'),h=unknown?2*b/a:b;
          m.points={A:[0,0],B:[a,0],C:[.2*a,h],D:[.8*a,h],H:[.8*a,0]};
          polygon(m,[...'ABC']);line('A','D');line('B','D');line('C','D',dashed);
          line('H','D',highlight);right(m,'H','A','D');label('A','B',a);
          label('D','H',unknown?'?':b);
          m.caption=unknown?'Один из вариантов расположения вершин. S(ABC) = '+b+' см².':'AB ∥ CD. Высоту отсчитывай от прямой AB.';
        }
        break;
      }
      case 'section-ratio':
        m.axes=true;m.points={A:[0,0],B:[c,0],M:[c*e/(e+f),0]};line('A','B',highlight);
        m.caption='AM : MB = '+e+' : '+f+'.';break;
      case 'line-equation':
        m.axes=true;m.points={P:[c,a*c+b]};line([-1,b-a],[c+1,a*(c+1)+b]);
        line([c,0],'P',dashed);note([c,-1],'x = '+c);break;
      case 'slope':
        m.axes=true;m.points={A:[a,b],B:[c,d]};
        line(divide([a,b],[c,d],-.3),divide([a,b],[c,d],1.3));break;
      case 'rotation':
        m.axes=true;m.points={O:[0,0],A:[a,b]};line('O','A');
        m.caption='Поверни луч OA против часовой стрелки на 90°. Центр поворота — O.';break;
      case 'displacement':
        m.axes=true;m.points={A:[a,b],B:[c,d]};
        if(q.includes('вектора BA'))line('B','A',{arrow:true});
        else line('A','B',{arrow:true});
        if(n.length>=6)m.points.C=[e,f];
        if(n.length===8){m.points.D=n.slice(6);line('C','D',{arrow:true,accent:true});}
        break;
      case 'coordinate-product':
        m=T.model({...u,calc:'dot'},t);break;
      case 'radical-axis':
        m.axes=true;m.points={A:[0,0],B:[c,0]};m.circles=[{center:'A',radius:e},{center:'B',radius:f}];
        line('A','B',dashed);m.caption='Центры лежат на оси x. Радиусы равны '+e+' и '+f+'.';break;
      case 'inversion':
        m.points={O:[0,0],P:[b,0]};m.circles=[{center:'O',radius:a}];
        line('O',[1.25*Math.max(a,b),0],{arrow:true});label('O','P',b);note([0,a*1.2],'R = '+a);break;
      case 'movement':{
        const glide=q.includes('−y');
        const transform=([x,y])=>glide?[x+a,-y]:[a*x,a*y];
        m.axes=true;m.points={A:[1,2],B:[3,1]};
        for(const v of ['A','B'])m.points[v+'′']=transform(m.points[v]);
        line('A','B');line('A′','B′',highlight);
        m.caption='Пример отрезка AB и его образа. Проверь формулу для произвольной пары точек.';break;
      }
      case 'solid-round':
      case 'solid-prism':{
        // A true section avoids false angle marks in perspective.
        const cylinder=k==='solid-round',w=cylinder?2*a:Math.sqrt(a);
        m.points={A:[0,0],B:[w,0],C:[w,b],D:[0,b]};
        polygon(m,[...'ABCD']);label('A','D',b);
        if(cylinder){m.points.O=[a,0];line('O','B',highlight);label('O','B',a);}
        m.caption=cylinder?'Осевое сечение цилиндра. O — центр нижнего основания.':
           'Боковая грань прямой призмы. AD — высота. Площадь основания равна '+a+' см².';
        break;
      }
      case 'solve-triangle':
        // In this phrasing 30° occurs twice, before the given side.
        tri(m,['A','B','C'],[[0,d*Math.sqrt(3)],[d,0],[0,0]]);
        m.pointLabels={A:'A 30°',B:'B 60°'};label('C','B',d);label('A','B','?');
        break;
      default:m=T.model(u,t);
    }
    if(!m)return null;
    if(['area','regular','square','rectangle','solid-round','solid-prism'].includes(k)){
      m.rightAngles=[];
      for(let i=0;i<4;i++)right(m,'ABCD'[i],'ABCD'[(i+1)%4],'ABCD'[(i+3)%4]);
      if(k==='regular')right(m,'H','O','B');
    }
    if(k==='parallel-angles'&&a===90&&step<t.steps.length)m.rightAngles=m.rightAngles.slice(1);
    // HA lies on the drawn base even when H is beyond B.
    if(k==='area-parallelogram')m.rightAngles=[{vertex:'H',a:'A',b:'D'}];
    if(k==='cyclic'&&a===90){
      right(m,'A','B','D');
      if(step===t.steps.length)right(m,'C','B','D');
    }
    if(k==='tangent'){right(m,'A','O','P');right(m,'B','O','P');}
    if(k==='rhombus')right(m,'O','A','B');
    if(k==='inradius'||(k==='triangle-centers'&&m.points.I)){
      right(m,'H','A','I');right(m,'K','C','I');right(m,'L','C','I');right(m,'C','A','B');
    }
    if(k==='area-trapezoid'){
      line('C',[b,c],dashed);right(m,'D','A',[b,c]);right(m,[b,c],'C','D');
    }
    if(k==='angle-sum'&&a===90)right(m,'C','A','B');
    if(k==='angle'&&a+b===90&&step===t.steps.length)right(m,'C','A','B');
    if((k==='solve-triangle'||k==='triangle-angle'&&a+b===90)&&step>0)right(m,'C','A','B');
    if(k==='trig-circle')right(m,'H','O','P');
    if(k==='perimeter'&&a*a+b*b===c*c)right(m,'C','A','B');
    if((k==='dot'||k==='coordinate-product')&&step===t.steps.length&&a*c+b*d===0)right(m,'O','U','V');
    return m;
  }
  function figure(u,t,step=0){
    if(t.meta?.topicSvg)return t.meta.topicSvg;
    return D.render(model(u,t,step),{step,id:u.id,kind:'practice',title:t.question});
  }
  root.AtlasPracticeDiagrams={model,figure};
  if(typeof module!=='undefined')module.exports=root.AtlasPracticeDiagrams;
})(typeof window!=='undefined'?window:globalThis);
