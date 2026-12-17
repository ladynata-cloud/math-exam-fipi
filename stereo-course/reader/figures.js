(function(root) {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const {cos, sin, PI, sqrt, hypot} = Math;
  const tau = 2 * PI, ink = '#164d5e', bright = '#00847c', coral = '#bb462b';
  let serial = 0;
  const fmt = v => Number(v.toFixed(2)).toLocaleString('ru');
  function tag(parent, name, attrs) {
    const el = document.createElementNS(ns, name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.append(el);
    return el;
  }
  function canvas(svg) {
    svg.replaceChildren();
    const line = (a, b, color = ink, hidden = false, w = 2.2) => tag(svg, 'line', {
      x1:a[0], y1:a[1], x2:b[0], y2:b[1], stroke:color, 'stroke-width':w,
      'stroke-dasharray':hidden ? '4 5' : 'none', opacity:hidden ? .63 : 1
    });
    const poly = (p, fill, stroke='none') => tag(svg, 'polygon', {points:p.join(' '), fill, stroke, 'stroke-width':2.2});
    const dot = (a, fill=coral, r=3.5) => tag(svg, 'circle', {cx:a[0], cy:a[1], r, fill});
    const label = (p, str, color=ink) => {
      const text = tag(svg,'text',{x:p[0],y:p[1],fill:color,'text-anchor':'middle','font-size':14,'font-weight':650});
      text.textContent = str;
    };
    function arrow(a, b, color=ink) {
      const t = Math.atan2(b[1]-a[1],b[0]-a[0]);
      const back = angle => [b[0]-11*cos(angle), b[1]-11*sin(angle)];
      line(a, back(t),color,false,3);
      poly([back(t-.41),b,back(t+.41)],color);
    }
    function right(o, x, y, hidden = false) {
      const z = x.map((v,i) => v + y[i] - o[i]);
      line(x,z,ink,hidden,1.6);
      line(z,y,ink,hidden,1.6);
    }
    return {svg,line,poly,dot,label,arrow,right};
  }
  // The ten grid problems are drawn from their stated coordinates in centimetres.
  function grid({svg, line, poly, dot, label, right}, card, step=0) {
    const sector = card.id.endsWith('0010');
    const a = sector ? 22 : 27;
    const coords = [...card.task.matchAll(/([ABCD])\((\d+);\s*(\d+)\)/g)].map(m=>[m[1],+m[2],+m[3]]);
    const pos = (x,y) => [160 + (x-4)*a, 112 + ((sector ? 4 : 3.5)-y)*a];
    for (let i=0;i<=8;i++) {
      line(pos(i,0),pos(i,sector?8:7),'#bdd9d7',false,1);
      if (i < 8 || sector) line(pos(0,i),pos(8,i),'#bdd9d7',false,1);
    }
    if (sector) {
      tag(svg,'path',{d:'M160 24 A88 88 0 1 0 248 112 L160 112 Z',fill:'#3bb6ad44',stroke:ink,'stroke-width':2.5});
      right([160,112],[170,112],[160,102]);
      return;
    }
    const p = coords.map(([,x,y])=>pos(x,y));
    poly(p,'#3bb6ad44',ink);
    const number=Number(card.id.slice(-4));
    if (step) {
      const seg=(x,y)=>line(pos(...x),pos(...y),coral,true);
      const perpendicular=(x,y,u,v)=>right(pos(x,y),pos(x+u*.36,y),pos(x,y+v*.36));
      if (number===2&&step>=2) {
        seg([1,1],[2,1]);seg([1,1],[1,5]);perpendicular(1,1,1,1);
      }
      if (number===3) {
        const box=[[1,1],[7,1],[7,5],[1,5]];
        box.forEach(([x,y],i)=>{
          seg([x,y],box[(i+1)%4]);
          if(i)perpendicular(x,y,x===1?1:-1,y===1?1:-1);
        });
      }
      if (number===4) {
        seg([1,1],[1,5]);seg([1,5],[6,5]);perpendicular(1,5,1,-1);label(pos(.6,5.25),'K');
      }
      if (number===6) {seg([2,5],[2,2]);perpendicular(2,2,1,1);}
      if (number===7&&step>=2) {seg([1,3],[5,3]);perpendicular(1,3,1,1);perpendicular(5,3,-1,1);}
      if (number===8) {
        seg([1,4],[5,4]);
        if(step>=2){seg([4,6],[4,4]);seg([2,1],[2,4]);perpendicular(4,4,-1,1);perpendicular(2,4,1,-1);}
      }
      if (number===9) {seg([1,5],[4,5]);seg([4,5],[4,6]);perpendicular(4,5,-1,1);}
    }
    const mean = d => p.reduce((s,q)=>s+q[d],0)/p.length;
    // Mark only actual adjacent orthogonal grid edges.
    for (let i=0;i<p.length;i++) {
      const [x,y]=p[i], delta = j => [p[j][0]-x,p[j][1]-y];
      const u=delta((i+1)%p.length), v=delta((i+p.length-1)%p.length);
      const tick = ([dx,dy])=>[x+10*dx/hypot(dx,dy),y+10*dy/hypot(dx,dy)];
      if (u[0]*v[0]+u[1]*v[1]===0) right([x,y],tick(u),tick(v));
      dot([x,y]);
      label([x+(x<mean(0)?-11:11),y+(y<mean(1)?-7:16)],coords[i][0]);
    }
  }
  function sphere({svg, line, dot, right, label}, h) {
    const name = 'br-sky-' + (++serial);
    const gradient = tag(tag(svg,'defs',{}),'radialGradient',{id:name,cx:'.28',cy:'.18',r:'.82'});
    for (const [offset,color] of [['0','#effff8'],['.64','#8cdbd0'],['1','#4799af']])
      tag(gradient,'stop',{offset,'stop-color':color});
    const R=92, r=sqrt(25-h*h), b=R*r/5, k=.33, t=sqrt(1-k*k);
    const o=[160,112], f=[160,112-R*h*t/5], p=[160+b,f[1]];
    dot(o,'url(#'+name+')',R).setAttribute('opacity','.77');
    tag(svg,'circle',{cx:160,cy:112,r:R,fill:'none',stroke:ink,'stroke-width':1.8});
    if (b>0) {
      tag(svg,'ellipse',{cx:f[0],cy:f[1],rx:b,ry:k*b,fill:'#ecfffa90'});
      // A point on the parallel is visible iff its outward normal faces the camera.
      const visible = a => t*b*sin(a)+k*R*h/5 >= 0;
      let d='';
      for (let i=0;i<=144;i++) {
        const a=tau*i/144;
        d+=(i===0?'M':'L')+(160+b*cos(a))+' '+(f[1]+k*b*sin(a))+' ';
        if (i===144 || visible(a)!==visible(a+tau/144)) {
          tag(svg,'path',{d,fill:'none',stroke:bright,'stroke-width':2.6,'stroke-dasharray':visible(a)?'none':'4 4'});
          d='M'+(160+b*cos(a))+' '+(f[1]+k*b*sin(a))+' ';
        }
      }
      line(f,p,coral,true,2.6);
      line(o,p,ink,true);
      if (h>0 && h<5) {
        line(o,f,ink,true);
        right(f,[170,f[1]],[160,f[1]+10*t],true);
      }
      label([p[0]+12,p[1]+4],'P');
    } else line(o,f,ink,true);
    dot(o,ink); dot(f,coral); dot(p,coral);
    label([145,h===1?145:129],h===0?'O, H':'O');
    if (h>0) label([145,f[1]-3],'H');
    return h===5?'Касание. Осталась одна точка.':'OH = '+fmt(h)+'  ·  HP '+(Number.isInteger(r)?'= ':'≈ ')+fmt(r);
  }
  const ring = (n, r, z) => Array.from({length:n},(_,i)=>[r*cos(tau*i/n),r*sin(tau*i/n),z]);
  function polyhedron({line,poly,right}, kind, angle) {
    const a=angle*PI/180, u=.44, v=sqrt(1-u*u);
    const topPoint = ['pyramid','tetra','cone'].includes(kind);
    const round = ['cylinder','frustum','cone'].includes(kind);
    const n=round?96:kind==='tetra'||kind==='prism'?3:4;
    const size = kind==='cube'?Math.SQRT2*53:81;
    const z = kind==='cube'?53:kind==='box'?43:66;
    const lo = ring(n,size,-z);
    if (kind==='box') for(const p of lo) p[1]*=.66;
    const hi = topPoint?[[0,0,z]]:lo.map(([x,y])=>[x*(kind==='frustum'?.54:1),y*(kind==='frustum'?.54:1),z]);
    const pts=[...lo,...hi];
    const proj=([x,y,h])=>[160+cos(a)*x-sin(a)*y,112+u*(sin(a)*x+cos(a)*y)-v*h];
    const q=pts.map(proj), faces=[lo.map((_,i)=>i).reverse()];
    if(!topPoint) faces.push(hi.map((_,i)=>n+i));
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      faces.push(topPoint?[i,j,n]:[i,j,n+j,n+i]);
    }
    const edges = new Map();
    for(const face of faces) {
      const visible=face.reduce((sum,k,i)=>{
        const j=face[(i+1)%face.length];
        return sum+q[k][0]*q[j][1]-q[k][1]*q[j][0];
      },0)>0;
      if(visible) {
        const fill=face[0]>=n?'#bcefe2':(round?'#68c3bd':face[0]%2?'#78c8c6':'#aedfe6');
        const patch=poly(face.map(i=>q[i]),fill);
        if(round && face[0]<n) {patch.setAttribute('stroke',fill);patch.setAttribute('stroke-width','0.85');}
      }
      face.forEach((i,t)=>{
        const j=face[(t+1)%face.length], key=Math.min(i,j)+'-'+Math.max(i,j);
        if (!edges.has(key)) edges.set(key,{i,j,front:0});
        edges.get(key).front+=Number(visible);
      });
    }
    for (const {i,j,front} of edges.values()){
      const side=(i<n)!==(j<n);
      if(round&&side&&front!==1)continue;
      if(round&&!front&&i%2)continue;
      line(q[i],q[j],front?ink:'#305c72',!front&&!round,front?2.25:1.6);
    }
    if(kind==='cube') {
      const o = hi[0], toward = p => proj(p.map((x,i)=>o[i]+.12*(x-o[i])));
      right(proj(o),toward(hi[1]),toward(hi[3]));
    }
    return 'Поворот на '+angle+'°';
  }
  function flat(g, kind, value) {
    const {line, poly, dot, arrow, right, label}=g, a=value*PI/180;
    const o=[156,116];
    if (kind==='triangle') {
      const p=[value,48], b=[80,183], c=[244,183], h=[value,183];
      poly([b,p,c],'#b2e3d9',ink);
      if(value<80) line(h,b,ink,true);
      line(h,p,coral);
      right(h,[value+10,183],[value,173]);
      return 'Основание и высота постоянны. Площадь та же.';
    }
    if(kind==='line'||kind==='plane') {
      const pt=(x,y,z=0)=>[160+x+.38*y,112+.63*y-z];
      poly([pt(-106,-73),pt(106,-73),pt(106,73),pt(-106,73)],'#c9ede6',bright);
      line(pt(-112,0),pt(112,0));
      if(kind==='plane') {
        const b=66*cos(a), z=66*sin(a);
        poly([pt(-91,-b,z),pt(91,-b,z),pt(91,b,-z),pt(-91,b,-z)],'#5e9cc450');
        for(const x of [-91,91]) {
          line(pt(x,-b,z),pt(x,0),ink);
          line(pt(x,0),pt(x,b,-z),ink,true);
        }
        line(pt(-91,-b,z),pt(91,-b,z));line(pt(-91,b,-z),pt(91,b,-z),ink,true);
        line(pt(-91,0),pt(91,0),coral,false,3);
        if(value===90) {
          line(pt(0,0),pt(0,-b,z),ink);line(pt(0,0),pt(0,65,0),ink);
          right(pt(0,0),pt(0,0,12),pt(0,12));
        }
        return 'Двугранный угол '+value+'°';
      }
      const x=91*cos(a), y=91*sin(a);
      line(pt(0,0),pt(x,0,y),coral,false,3); line(pt(0,0),pt(-x,0,-y),coral,true);
      dot(pt(0,0));
      if(value===90)right(pt(0,0),pt(12,0),pt(0,0,12));
      return value===0?'Прямая лежит в плоскости.':'Угол с плоскостью '+value+'°';
    }
    if(kind==='axes') {
      const p=(x,y,z)=>[127+x-.7*y,144+.55*y-z];
      const x=94,y=65,z=value;
      for(const [v,n] of [[p(142,0,0),'x'],[p(0,94,0),'y'],[p(0,0,113),'z']]) {
        arrow(p(0,0,0),v); label([v[0]+12,v[1]-3],n);
      }
      const h=p(x,y,0), t=p(x,y,z);
      poly([p(0,0,0),p(x,0,0),h,p(0,y,0)],'#56bfad33');
      line(p(x,0,0),h,bright,true);line(p(0,y,0),h,bright,true);line(h,t,coral);
      right(h,p(x-12,y,0),p(x,y,12));
      dot(t);label([t[0]+15,t[1]],'M',coral);
      return 'M (94, 65, '+z+'). Меняется только высота.';
    }
    if(kind==='polygon') {
      const points=ring(value,88,0).map(([x,y])=>[o[0]+x,o[1]-y]);
      poly(points,'#bdeade',ink);
      for(const p of points.slice(2,-1)) line(points[0],p,coral);
      return 'Треугольников из одной вершины — '+(value-2);
    }
    const b=[o[0]+86*cos(a),o[1]-86*sin(a)], p=[o[0]+86,o[1]];
    if(kind==='circle'||kind==='rotation') {
      dot(o,'#c9ede6',86).setAttribute('stroke',ink);
      line(o,p);line(o,b,coral);dot(o,ink);dot(b);
      if(kind==='circle')line(p,b,bright);
      else {
        const image=alpha=>[o,[o[0]+86*cos(alpha),o[1]-86*sin(alpha)],[o[0]+53*cos(alpha+.65),o[1]-53*sin(alpha+.65)]];
        poly(image(0),'#22698766',ink);poly(image(a),'#ff946766',coral);
      }
    } else {
      const start=[130,173], q=[start[0]+70*cos(a),start[1]-70*sin(a)];
      const end=[q[0]+75,q[1]], t=[start[0]+75,start[1]];
      line(q,end,ink,true);line(t,end,ink,true);arrow(start,t);arrow(start,q,bright);arrow(start,end,coral);
      if(value===90)right(start,[142,173],[130,161]);
      return 'Угол '+value+'°. Красная стрелка — сумма.';
    }
    if(value===90)right(o,[168,116],[156,104]);
    return 'Угол поворота '+value+'°';
  }
  const controls = {
    sphere:['Как меняется круг сечения шара радиуса 5?','Расстояние до центра',0,5,3,1],
    plane:['Вращай плоскость вокруг общей прямой.','Двугранный угол',10,90,55,5],
    line:['Сравни прямую с её проекцией.','Наклон прямой',0,90,50,5],
    triangle:['Передвинь вершину параллельно основанию.','Положение вершины',36,215,130,1],
    axes:['Следи за проекцией точки на плоскость xy.','Координата z',15,115,78,1],
    vectors:['Сложи два вектора по правилу параллелограмма.','Угол между векторами',10,170,65,5],
    circle:['Когда хорда станет диаметром?','Центральный угол',15,180,105,5],
    rotation:['Поверни треугольник вокруг центра.','Угол поворота',10,350,120,5],
    polygon:['Разбей многоугольник диагоналями.','Число сторон',3,10,6,1]
  };
  const solids={cube:'Куб',box:'Прямоугольный параллелепипед',pyramid:'Пирамида',tetra:'Тетраэдр',prism:'Призма',cone:'Конус',frustum:'Усечённый конус',cylinder:'Цилиндр'};
  function mount(card) {
    const kind=card.model;
    const exact=/^source-ege-3-00(?:0[1-9]|10)$/.test(card.id);
    if(!exact && kind==='none')return null;
    const {element:el}=root.BookReader;
    const figure=el('figure',undefined,'br-figure');
    const svg=tag(figure,'svg',{viewBox:'0 0 320 224',role:'img','stroke-linecap':'round','stroke-linejoin':'round'});
    if(exact){
      figure.dataset.exact='true';
      svg.setAttribute('aria-label',card.task);
      figure.drawStep=step=>grid(canvas(svg),card,step);
      figure.drawStep(0);
      figure.append(el('figcaption','Сторона клетки — 1 см'));
      return figure;
    }
    const [question,name,min,max,start,step]=controls[kind]||[solids[kind]+'. Как меняется вид при повороте?','Поворот модели',0,360,22,1];
    svg.setAttribute('aria-label',question);
    const label=el('label',name), slider=el('input'), output=el('output');
    Object.assign(slider,{type:'range',min,max,step,value:start});
    const draw=()=>{
      const v=+slider.value,g=canvas(svg);
      output.textContent=kind==='sphere'?sphere(g,v):solids[kind]?polyhedron(g,kind,v):flat(g,kind,v);
    };
    slider.addEventListener('input',draw);
    label.append(slider);
    figure.prepend(el('figcaption',question));
    figure.append(label,output,el('small','Модель для опыта. Данные задачи указаны в условии.'));
    draw();
    return figure;
  }
  root.BookFigures={mount};
})(window);
