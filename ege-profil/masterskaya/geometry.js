// Interactive constructions for № 14 and № 17. No storage or external assets.
// Geometry lives in model coordinates until the drawing is projected onto the page.
const ink = '#172e40', teal = '#00665f', rust = '#c45222', ochre = '#994016';
const deg = Math.PI / 180;
const plus = (p, q) => p.map((x,i) => x + q[i]);
const minus = (p, q) => p.map((x,i) => x - q[i]);
const times = (p, k) => p.map(x => x * k);
const length = p => Math.hypot(...p);
const between = (p, q, f = .5) => plus(p, times(minus(q,p), f));
const mean = pts => times(pts.reduce(plus), 1 / pts.length);
const unit = v => times(v, 1 / length(v));
const squared = v => v.reduce((sum,x) => sum + x*x, 0);
const round = x => Math.round(x * 100) / 100;
const fmt = n => n.toLocaleString('ru-RU', {maximumFractionDigits: 2});
const rootOf = n => Number.isInteger(Math.sqrt(n)) ? String(Math.sqrt(n)) : '√' + n;
function fraction(n, d) {
  let a = n, b = d;
  while (b) [a, b] = [b, a % b];
  return a === d ? String(n/d) : (n/a) + '/' + (d/a);
}
const faceInfo = {
  ABCD:   {foot:'C',  plane:['A','B','C','D'],    rays:['B','D'],   given:['A','B','C'],   axes:['AB','BC']},
  'ABB₁A₁': {foot:'B₁', plane:['A','B','B₁','A₁'], rays:['A₁','B'],  given:['A','A₁','B₁'], axes:['AB','CC₁']},
  'ADD₁A₁': {foot:'D₁', plane:['A','D','D₁','A₁'], rays:['A₁','D'],  given:['A','A₁','D₁'], axes:['BC','CC₁']}
};

// The distance from C₁ to the plane is the leg opposite the angle at A.
export function boxModel(a, b, h, face) {
  const points = {
    A:[0,0,0], B:[a,0,0], C:[a,b,0], D:[0,b,0],
    'A₁':[0,0,h], 'B₁':[a,0,h], 'C₁':[a,b,h], 'D₁':[0,b,h]
  };
  const info = faceInfo[face], foot = points[info.foot];
  const rise = length(minus(points['C₁'], foot)), run2 = squared(foot);
  const diag2 = squared(points['C₁']);
  return {...info, face, points, run2, diag2, rise, angle:Math.atan2(rise, Math.sqrt(run2))};
}

// Numerators are integers for all slider values. Keep the fractions exact,
// including the cases where a decimal approximation would look like equality.
export function trapezoidModel(m, b, h, shift) {
  const left = (b-m)/2 + shift;
  const B = [0,0], C = [b,0], M = [left,h], N = [left+m,h];
  const t = m/(m+b);
  const P = between(M,B,t), O = between(M,C,t), Q = between(N,C,t);
  return {
    m, b, h, shift, points:{M,N,B,C,P,O,Q}, t,
    areas:[m*m*h, m*b*h, m*b*h, b*b*h].map(x => fraction(x,2*(m+b))),
    common:fraction(m*h,2), total:fraction((m+b)*h,2),
    half:fraction(m*b,m+b), section:fraction(2*m*b,m+b), midline:fraction(m+b,2),
    ratio:fraction(m,b), squaredRatio:fraction(m*m,b*b), side:fraction(m,m+b)
  };
}

// Rendering helpers. Labels have a narrow opaque halo on graph paper.
const xy = p => p.map(round).join(',');
const line = (pts, color = ink, width = 2.2, dash = '', attributes = '') =>
  `<path d="M${pts.map(xy).join('L')}" stroke="${color}" stroke-width="${width}"${dash ? ' stroke-dasharray="'+dash+'"' : ''} ${attributes}/>`;
const fill = (pts, color, opacity = 1) =>
  `<polygon points="${pts.map(xy).join(' ')}" fill="${color}" fill-opacity="${opacity}"/>`;
const dot = ([x,y], color = ink, r = 4) =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${r}" fill="${color}" stroke="white" stroke-width="1.6"/>`;
const label = ([x,y], s, color = ink, size = 20, attrs = '') =>
  `<text x="${round(x)}" y="${round(y)}" dy=".33em" font-size="${size}" fill="${color}" ${attrs}>${s}</text>`;
function drawing(description, body) {
  return `<svg viewBox="0 0 420 320" xmlns="http://www.w3.org/2000/svg" class="gx-svg" role="img" aria-label="${description}"
    fill="none" stroke-linejoin="round" stroke-linecap="round" text-anchor="middle">${body}</svg>`;
}
function camera(points, angle) {
  const yaw = angle*deg, cs = Math.cos(yaw), sn = Math.sin(yaw);
  // At tan(pitch) = h·sin(yaw)/a the lines AB₁ and B₁C₁ look collinear.
  // Stay strictly below that viewing direction, even after editing the edges.
  const pitch = Math.min(29*deg,Math.atan(.52*points['A₁'][2]*sn/points.B[0]));
  const transform = ([x,y,z]) => [x*cs + y*sn, (x*sn-y*cs)*Math.sin(pitch) - z*Math.cos(pitch)];
  const center = transform(times(points['C₁'],.5));
  const cloud = Object.values(points).map(transform);
  const scale = Math.min(...[171,116].map((room,i) =>
    room / Math.max(...cloud.map(p => Math.abs(p[i]-center[i])))));
  const project = p => plus([210,160], times(minus(transform(p),center),scale));
  return {project, scale};
}

// Draw only the two inner sides of a right-angle marker. In space the square
// is built in the actual plane of its rays, then projected with the same camera.
function corner(points, project, names, size, dash = '', compressed) {
  const [a,p,b] = names.map(n => points[n]);
  const u = minus(a,p), v = minus(b,p);
  const s = Math.min(size,length(u)*.25,length(v)*.25);
  const x = times(unit(u),s), y = times(unit(v),s);
  const mark = [plus(p,x),plus(plus(p,x),y),plus(p,y)].map(project);
  if (compressed) {
    // The smaller altitude of the projected square can fall below a stroke width.
    // Keep the true projection and show a face-on detail beside the legend.
    const [dx,dy] = minus(mark[0],mark[1]), [ex,ey] = minus(mark[2],mark[1]);
    if (Math.abs(dx*ey-dy*ex) < 5*Math.max(Math.hypot(dx,dy),Math.hypot(ex,ey))) compressed.push(names);
  }
  return line(mark, ink, 1.9, dash,
    'data-gx-angle="'+ names.join(' ') + '"');
}
function cornerDetail([a,v,b]) {
  return `<svg width="68" height="64" viewBox="0 0 68 64" role="img" aria-label="Прямой угол ${a}${v}${b} в своей плоскости"
      data-gx-detail="${a} ${v} ${b}" fill="${ink}" font-size="15" font-weight="650" text-anchor="middle">
    <path d="M14 20V44H43M14 34H24V44" fill="none" stroke="${ink}" stroke-width="2"/>
    <text x="14" y="15">${a}</text><text x="14" y="60">${v}</text><text x="55" y="49">${b}</text>
  </svg>`;
}
function edgeDistance(p, [a,b]) {
  const v = minus(b,a), u = minus(p,a);
  const t = Math.max(0,Math.min(1,(u[0]*v[0]+u[1]*v[1]) / (squared(v) || 1)));
  return length(minus(p,between(a,b,t)));
}
// The two interior corners D and B₁ can move close to an edge during rotation.
// Search a short collar around each vertex, keeping names away from other rays.
function boxLabels(p, segments, points) {
  const positions = [], vertices = Object.values(p);
  const preferred = {A:155, B:64, C:18, 'A₁':200, 'C₁':-32, 'D₁':-115, D:145, 'B₁':-35};
  let result = '';
  for (const [name,dir] of Object.entries(preferred)) {
    let best, score = Infinity;
    for (const r of [21,27,34]) {
      for (const da of [0,28,-28,55,-55,80,-80,115,-115,145,-145,180]) {
        const angle = (dir+da)*deg;
        const q = plus(p[name],[r*Math.cos(angle),r*Math.sin(angle)]);
        if (q[0]<17 || q[0]>403 || q[1]<16 || q[1]>304) continue;
        let cost = Math.abs(da)*.074 + .49*(r-21);
        for (const edge of segments) cost += Math.max(0,13-edgeDistance(q,edge))*2;
        for (const v of vertices) cost += Math.max(0,19-length(minus(q,v)))*3;
        for (const v of positions) cost += Math.max(0,29-length(minus(q,v)))*15;
        if (cost < score) {score=cost; best=q;}
      }
    }
    positions.push(best);
    result += label(best,name);
  }
  // Keep edge lengths next to their own edges, not over the corner markers.
  for (const [u,v] of [['A','B'],['B','C'],['A₁','A']]) {
    const [x,y] = unit(minus(p[v],p[u]));
    for (const offset of [19,27,34,43]) {
      const q = plus(between(p[u],p[v]),times([-y,x],offset));
      if (q[0]<17 || q[0]>403 || q[1]<16 || q[1]>304) continue;
      if (positions.some(pt=>length(minus(pt,q))<29) || vertices.some(pt=>length(minus(pt,q))<21)) continue;
      if (segments.some(seg=>edgeDistance(q,seg)<15)) continue;
      positions.push(q);
      result += label(q,length(minus(points[u],points[v])),'#435e6a',18);
      break;
    }
  }
  return result;
}
function boxDiagram(model, yaw, reveal, justify, compressed) {
  const {points, foot, plane, rays, given, face} = model;
  const {project,scale} = camera(points,yaw);
  const p = Object.fromEntries(Object.entries(points).map(([k,v]) => [k,project(v)]));
  const edges = [];
  const path = (names,...style) => {
    const pts = names.map(n => p[n]);
    for (let i=1;i<pts.length;i++) edges.push([pts[i-1],pts[i]]);
    return line(pts,...style);
  };
  let art = fill(plane.map(n => p[n]),'#99dacf',.57);
  art += path(['A','D','C'],'#56727b',1.9,'6 6') + path(['D','D₁'],'#56727b',1.9,'6 6');
  art += path(['A','B','C','C₁','D₁','A₁','A']) + path(['A₁','B₁','C₁']) + path(['B','B₁']);
  art += corner(points,project,given,14/scale, face==='ADD₁A₁' ? '4 3' : '',compressed);
  if (reveal) {
    const front = foot==='B₁';
    art += fill([p.A,p[foot],p['C₁']],'#68c4b4',.17);
    art += path(['A',foot],teal,4,front ? '' : '9 5') + path([foot,'C₁'],ink,4);
    if (justify) {
      for (const ray of rays) {
        const hidden = ray==='D';
        art += corner(points,project,[ray,foot,'C₁'],11/scale,hidden ? '3 2' : '',compressed);
      }
    }
    art += corner(points,project,['A',foot,'C₁'],18/scale,'4 2',compressed);
    art += dot(p[foot],teal,5);
  }
  art += path(['A','C₁'],rust,3.9,'11 6') + dot(p.A,rust,5) + dot(p['C₁'],rust,5);
  art += boxLabels(p,edges,points);
  const desc = 'Прямоугольный параллелепипед. Выделены диагональ AC₁ и грань ' + face + '.' +
    (reveal ? ' Проекция A' + foot + ', перпендикуляр '+foot+'C₁.' : '');
  return drawing(desc,art);
}
function triangleDiagram(model) {
  const {foot,run2,diag2,rise,angle} = model;
  // Fix both A and the scale as the selected face changes.
  const s = 226/Math.sqrt(diag2), A = [88,270], F = [A[0]+s*Math.sqrt(run2), A[1]], U = [F[0],A[1]-s*rise];
  const onArc = (t,r) => plus(A,[r*Math.cos(t),-r*Math.sin(t)]);
  const r = Math.min(63,.56*(F[0]-A[0]));
  const arc = `<path d="M${xy(onArc(0,r))}A${round(r)} ${round(r)} 0 0 0 ${xy(onArc(angle,r))}" stroke="${rust}" stroke-width="2.5"/>`;
  const theta = angle > .43 ? label(onArc(angle/2,r+17),'α',ochre) : '';
  const diagLabel = plus(between(A,U),[-21*Math.sin(angle),-21*Math.cos(angle)]);
  const trace = `<path d="M${xy(onArc(0,226))}A226 226 0 0 0 ${xy(onArc(Math.PI/2,226))}" stroke="#80a8a8" stroke-width="1.8" stroke-dasharray="5 6"/>`;
  const art = trace + label([330,49],'AC₁ = '+rootOf(diag2),ochre,19)
    +fill([A,F,U],'#c9ebe4',.7)
    +line([A,F],teal,4)+line([F,U],ink,3.3)+line([A,U],rust,4)
    +corner({A,[foot]:F,'C₁':U},p=>p,['A',foot,'C₁'],15)
    +arc+theta+dot(A,rust)+dot(F,teal)+dot(U,rust)
    +label(plus(A,[-18,8]),'A')+label(plus(F,[14,16]),foot)+label(plus(U,[13,-16]),'C₁')
    +label(plus(between(A,F),[-6,24]),rootOf(run2),teal,18)
    +label(plus(between(F,U),[24,0]),rise,ink,18)
    +label(diagLabel,rootOf(diag2),ochre,18);
  return drawing('Прямоугольный треугольник A'+foot+'C₁ в масштабе. Угол наклона отмечен дугой при A. Пунктирная дуга имеет центр A и радиус AC₁.',art);
}
const trapScale = (m,b,h) => Math.min(334/Math.max(b,(b+m)/2+5),230/h);
function trapDiagram(model, section, compare, reveal) {
  const {m,b,h,points,areas} = model;
  // Keep the scale fixed while sliding. Pan only if MN extends past BC.
  const s = trapScale(m,b,h);
  const center = (Math.min(0,points.M[0])+Math.max(b,points.N[0]))/2;
  const project = ([x,y]) => [210+(x-center)*s,160+(h/2-y)*s];
  const {M,N,B,C,P,O,Q} = Object.fromEntries(Object.entries(points).map(([n,p])=>[n,project(p)]));
  const arrow = ([x,y]) => line([[x-4,y-6],[x+4,y],[x-4,y+6]],teal,2.4);
  const ob = between(O,between(B,C),20/length(minus(between(B,C),O)));
  const parts = [[M,N,O],[M,B,O],[N,C,O],[B,C,O]];
  let art = section ? fill([M,N,C,B],'#e4f3ef',.68)
    : fill(parts[1],'#9bdbce',.73)+fill(parts[2],'#f2b692',.7)
      + (compare ? fill(parts[0],'#89abc4',.55) : '');
  art += line([M,N,C,B,M],ink,2.4) + line([M,C],ink,2.3) + line([N,B],ink,2.3);
  art += line([M,N],teal,3.1) + line([B,C],teal,3.1) + arrow(between(M,N)) + arrow(between(B,C));
  if (section) {
    if (compare) {
      const L=between(M,B), R=between(N,C);
      art += line([L,R],teal,3,'7 6') + dot(L,teal) + dot(R,teal);
    }
    art += line([P,Q],rust,4) + dot(P,rust) + dot(Q,rust);
    art += label(plus(P,[-17,0]),'P',ochre) + label(plus(Q,[17,0]),'Q',ochre);
  } else if (reveal) {
    // Full results also appear as text. Never force a fraction into a thin wedge.
    for (const [i,tri] of parts.entries()) {
      const p = mean(tri), radius = Math.min(...tri.map((q,j)=>edgeDistance(p,[q,tri[(j+1)%3]])));
      if (radius > (i===0 || i===3 ? 13 : 8) + areas[i].length*4.4 && length(minus(p,ob))>26) art += label(p,areas[i],[ink,teal,ochre,ink][i],18);
    }
  }
  art += dot(O,ink,4.5)+label(ob,'O')
    + label(plus(M,[-12,-16]),'M') + label(plus(N,[12,-16]),'N')
    + label(plus(B,[-11,17]),'B') + label(plus(C,[11,17]),'C')
    + label(plus(between(M,N),[0,-19]),m,teal,18)
    + label(plus(between(B,C),[0,21]),b,teal,18);
  const desc = 'Трапеция MNCB, MN ∥ BC, O — пересечение диагоналей. ' +
    (section ? 'Через O параллельно BC проведён отрезок PQ от MB до NC.'+(compare ? ' Пунктиром показана средняя линия.' : '')
      : 'Выделены MBO и NCO.'+(compare ? ' К обоим добавлена общая часть MNO.' : ''));
  return drawing(desc,art);
}

const swatch = (color, name) => `<span class="gx-key gx-${color}">${name}</span>`;
const ranges = {
  14: [['yaw','Поворот модели',20,70,1],['a','AB',3,12,1],['b','BC',3,12,1],['h','CC₁',3,12,1]],
  17: [['shift','Сдвиг MN',-5,5,.5],['m','MN',4,8,1],['b','BC',10,24,1],['h','Высота',5,12,1]]
};
function slider([key,title,lower,upper,step]) {
  return `<label class="gx-slider"><span>${title}</span><b aria-hidden="true"></b>
    <input data-gx-slider="${key}" type="range" min="${lower}" max="${upper}" step="${step}"></label>`;
}
function shiftLabel(x) {
  return x===0 ? 'По центру' : (x<0 ? 'Влево на ' : 'Вправо на ')+fmt(Math.abs(x));
}
function boxResult({foot,rise,run2,diag2,angle,rays,face,axes}) {
  const alpha = angle/deg, d = rootOf(diag2);
  const exact = Math.abs(round(alpha)-alpha)<1e-9;
  const sine = Number.isInteger(Math.sqrt(diag2)) ? fraction(rise,Math.sqrt(diag2)) : rise+'/'+d;
  const measure = `∠C₁A${foot} ${exact?'=':'≈'} ${fmt(alpha)}°`;
  return {
    result: `<b>sin ∠C₁A${foot} = ${sine}</b><span>${measure}</span>`,
    proof: `<p>Вершина A уже лежит в плоскости ${face}. Ребро ${foot}C₁ перпендикулярно двум пересекающимся прямым ${foot}${rays[0]} и ${foot}${rays[1]}. В каждом случае это соседние стороны прямоугольника.</p>
      <p>Значит, ${foot}C₁ ⟂ (${face}). Точка C₁ переходит в ${foot}, а диагональ AC₁ — в A${foot}. Поэтому угол с плоскостью равен ∠C₁A${foot}.</p>
      <p>По теореме Пифагора A${foot}² = ${axes[0]}² + ${axes[1]}² = ${run2}. Теперь AC₁² = ${run2} + ${rise}² = ${diag2}, откуда AC₁ = ${d}. Против угла при A лежит катет ${foot}C₁. Получаем sin ∠C₁A${foot} = ${foot}C₁ / AC₁ = ${sine}.</p>
      <p>Смени только грань. Длина AC₁ сохранится. На плоском чертеже C₁ останется на окружности с центром A. Почему для сравнения углов достаточно сравнить катеты напротив них?</p>`
  };
}
function trapResult(model, section, compare) {
  const {areas:[u,x,y,v],common,total,section:pq,half,side,midline,ratio,squaredRatio} = model;
  if (section) return {
    result: `<b>PO = ${half}, OQ = ${half}</b><span>PQ = ${pq}${compare ? ', средняя линия — '+midline : ''}</span>`,
    proof: `<p>Треугольники MNO и CBO подобны по вертикальным и накрест лежащим углам. Отсюда MO/OC = NO/OB = MN/BC = ${ratio}. Для целых диагоналей получим MO/MC = NO/NB = MN/(MN + BC) = ${side}.</p>
      <p>Прямая PQ параллельна BC. В треугольнике MBC из подобия имеем PO/BC = MO/MC. В треугольнике NCB получаем OQ/BC = NO/NB. Значит, PO и OQ равны даже при разных боковых сторонах.</p>
      <p>А как делится MB? Из первого подобия с отрезком PO следует MP/MB = ${side}. Для середины потребовалась бы половина. Сравни длины PQ и средней линии (MN + BC)/2 = ${midline}.</p>`
  };
  return {
    result: `<b>${compare ? 'S(MNB) = '+common+', S(MNC) = '+common : 'S(MBO) = '+x+', S(NCO) = '+y}</b>
      <span>S(MNO) = ${u}, S(BCO) = ${v}</span><span>S(MNCB) = ${total}</span>`,
    proof: `<p>Прибавь к MBO и NCO один и тот же треугольник MNO. Получатся MNB и MNC. Основание MN у них общее. Вершины B и C лежат на прямой, параллельной MN, поэтому высоты равны. Площадь каждого равна MN · h / 2 = ${common}.</p>
      <p>Сколько надо вычесть? Треугольники MNO и CBO подобны по вертикальным и накрест лежащим углам. Их высоты к основаниям MN и BC относятся как MN к BC и в сумме дают h. Значит, от O до MN расстояние равно h · MN/(MN + BC), то есть доля высоты трапеции равна ${side}.</p>
      <p>Умножим это расстояние на MN и разделим пополам. Вычитаем S(MNO) = ${u} из обеих площадей. Получаем S(MBO) = S(NCO) = ${x}. Сдвиг вдоль основания сохраняет MN, BC и высоту h. Длина боковой стороны при этом может измениться.</p>
      <p>Сравни S(MNO)/S(BCO) = ${squaredRatio} и S(MNO)/S(MBO) = ${ratio}. У первой пары меняются и основание, и высота. У второй пары для оснований NO и OB высота из M одна и та же.</p>`
  };
}

/**
 * Mount an independent lab. Parent pages load geometry.css once.
 * Replacing or removing the root detaches all controls and listeners.
 */
export function mountGeometry(root,n,observe=()=>{}) {
  if (n!==14 && n!==17) throw new RangeError('Выбери № 14 или № 17.');
  const box = n===14;
  const modes = box ? Object.keys(faceInfo) : ['Площади','Отрезок PQ'];
  const initial = box ? {a:4,b:3,h:12,yaw:36} : {m:8,b:12,h:5,shift:-1};
  const alternative = box ? {a:6,b:6,h:6} : {m:8,b:24,h:12};
  const state = {...initial};
  let mode=0, reveal=false, extra=false;
  const host = document.createElement('div');
  host.className = 'gx-lab';
  host.innerHTML = `<div class="gx-toolbar">
    <div class="gx-modes" role="group" aria-label="${box?'Выбери грань':'Что сравним?'}">
      ${modes.map((text,i)=>`<button data-gx-mode="${i}" type="button">${text}</button>`).join('')}
    </div>
    <button class="gx-reset" type="button" title="Вернуться к началу опыта" aria-label="Сначала. Вернуться к началу опыта">
      <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9a8.5 8.5 0 1 1 0 6M4 3v6h6"/></svg><span>Сначала</span>
    </button>
  </div>
  <div class="gx-columns">
    <div class="gx-board">
      <div class="gx-figure"></div>
      <div class="gx-legend"></div>
    </div>
    <div class="gx-work">
      <p class="gx-question"></p>
      <div class="gx-actions">
        <button type="button" class="gx-show"></button>
        <button type="button" class="gx-compare"></button>
      </div>
      <div class="gx-settings">${ranges[n].map(slider).join('')}</div>
      <button class="gx-example" type="button">${box?'Сделать куб 6 × 6 × 6':'Взять MN = 8, BC = 24, h = 12'}</button>
    </div>
  </div>
  <div class="gx-result" role="status" aria-atomic="true"></div>
  <details class="gx-details"><summary>${box?'Почему получился этот угол?':'Почему так получилось?'}</summary><div class="gx-proof"></div></details>`;
  root.replaceChildren(host);
  const get = name => host.querySelector('.gx-'+name);
  const question = get('question'), figure = get('figure'), legend = get('legend');
  const action = get('show'), compare = get('compare'), result = get('result');
  const proof = get('proof'), details = get('details');
  const modesUI = Array.from(host.querySelectorAll('[data-gx-mode]'));
  const sliders = Array.from(host.querySelectorAll('[data-gx-slider]'));
  function render() {
    const section = !box && mode===1;
    const flat = box && extra;
    const key = modes[mode];
    const {a,b,h,yaw,m,shift} = state;
    const model = box ? boxModel(a,b,h,key) : trapezoidModel(m,b,h,shift);
    const actionLabel = box ? 'проекцию' : (section ? 'длины' : 'площади');
    modesUI.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===mode)));
    for (const input of sliders) {
      const k = input.dataset.gxSlider, v = state[k];
      const txt = k==='shift' ? shiftLabel(v) : fmt(v)+(k==='yaw' ? '°' : '');
      input.value = v;
      input.disabled = flat && k==='yaw';
      input.setAttribute('aria-valuetext',txt);
      input.parentElement.querySelector('b').textContent = txt;
    }
    action.textContent = (reveal?'Скрыть ':'Показать ') + actionLabel;
    action.setAttribute('aria-expanded',String(reveal));
    compare.textContent = box ? (flat?'Вернуть объём':'Угол в масштабе') :
      (section ? 'Средняя линия' : (extra ? 'Убрать MNO' : 'Добавить MNO'));
    compare.setAttribute('aria-pressed',String(extra));
    details.hidden = !reveal;
    if (!reveal) details.open = false;
    question.textContent = box ?
      (flat ? 'Смени грань. Как изменится угол при A? Почему C₁ остаётся на той же дуге?' :
        'Куда попадёт C₁ при проекции на '+key+'? Покажи оба луча угла наклона.') :
      (section ? 'Через O проведён отрезок PQ ∥ BC. Сдвинь MN. Что произойдёт с PO и OQ?' :
       extra ? 'Что общего у треугольников MNB и MNC? Сравни их площади.' :
       'Сдвинь MN вдоль основания. Как изменятся площади MBO и NCO?');
    figure.classList.toggle('gx-draggable',!flat);
    const compressed = [];
    figure.innerHTML = box ?
      (flat ? triangleDiagram(model) : boxDiagram(model,yaw,reveal,details.open,compressed)) :
      trapDiagram(model,section,extra,reveal);
    legend.innerHTML = box ? swatch('orange','AC₁') +
      (reveal ? swatch('teal','A'+model.foot+' · проекция')+swatch('ink',model.foot+'C₁ ⟂ '+key) : swatch('teal','Грань '+key)) :
      (section ? swatch('orange','PQ ∥ MN ∥ BC')+(extra ? swatch('teal','Средняя линия') : '') :
       swatch('teal','MBO')+swatch('orange','NCO')+(extra?swatch('ink','MNO · общая часть'):''));
    if (compressed.length) legend.insertAdjacentHTML('beforeend',
      `<div style="flex-basis:100%;text-align:center">${compressed.length===1?'Прямой угол':'Прямые углы'} крупно
        <div style="display:flex;justify-content:center">${compressed.map(cornerDetail).join('')}</div>
      </div>`);
    const answer = reveal ? (box ? boxResult(model) : trapResult(model,section,extra)) : {result:'',proof:''};
    if (result.innerHTML!==answer.result) result.innerHTML = answer.result;
    if (proof.innerHTML!==answer.proof) proof.innerHTML = answer.proof;
    observe(!reveal ? null : box ? [a,b,h,mode] : [m,b,h,shift,mode]);
  }
  modesUI.forEach((btn,i)=>btn.addEventListener('click',()=>{
    if (mode===i) return;
    mode=i;
    if (!box) {extra=false; reveal=false;}
    render();
  }));
  action.addEventListener('click',()=>{
    reveal=!reveal;
    if (box && !reveal) extra=false;
    render();
  });
  compare.addEventListener('click',()=>{
    extra=!extra;
    if (box && extra) reveal=true;
    render();
  });
  details.addEventListener('toggle',()=>{
    if (box) render();
  });
  get('reset').addEventListener('click',()=>{
    Object.assign(state,initial);
    mode=0; reveal=false; extra=false;
    render();
  });
  get('example').addEventListener('click',()=>{
    Object.assign(state,alternative);
    render();
  });
  for (const slider of sliders) slider.addEventListener('input',()=>{
    state[slider.dataset.gxSlider] = slider.valueAsNumber;
    render();
  });

  // Horizontal drag has the same semantics as the first keyboard range.
  // Vertical touch movement remains available to scroll the page.
  let drag=null;
  figure.addEventListener('pointerdown',e=>{
    if (e.button!==0 || !e.isPrimary || (box && extra)) return;
    const {width} = figure.querySelector('svg').getBoundingClientRect();
    const scale = box ? 90 / width : 420 / (width*trapScale(state.m,state.b,state.h));
    drag={id:e.pointerId,x:e.clientX,start:sliders[0].valueAsNumber,scale};
    figure.setPointerCapture(e.pointerId);
  });
  figure.addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const control=sliders[0], step=Number(control.step);
    const v=Math.round((drag.start+(e.clientX-drag.x)*drag.scale)/step)*step;
    const next=Math.max(Number(control.min),Math.min(Number(control.max),v));
    if (next!==control.valueAsNumber) {
      state[control.dataset.gxSlider]=next;
      render();
    }
  });
  figure.addEventListener('lostpointercapture',()=>{drag=null;});
  render();
}

// Reconstruct a saved example from bounded numeric inputs, never from saved HTML.
export function geometryFigure(n,values) {
  if (n===14) {
    const [a,b,h,i]=values;
    const model=boxModel(a,b,h,Object.keys(faceInfo)[i]);
    const d=Math.sqrt(model.diag2);
    const sine=Number.isInteger(d)?fraction(model.rise,d):model.rise+'/'+rootOf(model.diag2);
    return {caption:'Грань '+model.face+' · AB = '+a+', BC = '+b+', CC₁ = '+h,
      figure:triangleDiagram(model),result:'sin ∠C₁A'+model.foot+' = '+sine};
  }
  const [m,b,h,shift,section]=values;
  const model=trapezoidModel(m,b,h,shift);
  return {caption:'MN = '+m+', BC = '+b+', h = '+h+' · '+shiftLabel(shift).toLowerCase(),
    figure:trapDiagram(model,!!section,false,true),
    result:section?'PO = OQ = '+model.half+', PQ = '+model.section:
      'S(MBO) = S(NCO) = '+model.areas[1]+', S(MNO) = '+model.areas[0]};
}
