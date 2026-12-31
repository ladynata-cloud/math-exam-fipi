// Only authored numbers and labels enter the SVG. One closure per mounted variant.
const ink = '#132f42', green = '#06695c', orange = '#b13e0d';

function cardsPicture() {
  const deck = Array.from({length:12}, (_,i) => {
    const x = 13+i%4*91, y = 9+Math.floor(i/4)*78;
    return `<rect x="${x}" y="${y}" width="80" height="69" rx="8" fill="#f2f8f5" stroke="#397568" stroke-width="1.6"/>
      <text x="${x+40}" y="${y+44}">${i+1}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 246" fill="${ink}" font-family="Georgia,serif"
    font-weight="bold" font-size="28" text-anchor="middle" role="img" aria-label="Двенадцать карточек от 1 до 12">${deck}</svg>`;
}

function box(task, mode = 0) {
  const {side, ab, bc, height} = task.figure;
  const back = side === 'back', length = Math.hypot(ab,height);
  // In B, sin α = 8/17. Use the ratio for the triangle and the projected right-angle marks.
  const depth = bc ?? length * 8 / Math.sqrt(17**2 - 8**2);
  const projection = back ? ['D','C1'] : ['A','B1'];
  const perpendicular = back ? ['A','D'] : ['B1','C1'];
  const face = back ? ['D','C','C1','D1'] : ['A','B','B1','A1'];
  const extent = back ? 'DC₁' : 'AB₁';
  const svg = (desc,body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 246" role="img"
    aria-label="${desc}" font-family="system-ui,sans-serif" text-anchor="middle" font-size="18" font-weight="600"
    stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const line = (d,color=ink,w=2,dash='') =>
    `<path fill="none" d="${d}" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
  const label = (x,y,s,color=ink) => `<text x="${x}" y="${y}" fill="${color}">${s}</text>`;
  if (mode === 2) {
    const scale = Math.min(282/length,166/depth);
    const x = (380 - length*scale)/2, y = 204, end = x + length*scale, top = y - depth*scale;
    const angle = Math.atan2(depth,length);
    const desc = 'Треугольник в масштабе. Прямой угол при ' + (back ? 'D' : 'B₁') +
      '. Гипотенуза AC₁. Угол α между AC₁ и ' + extent + '.';
    return svg(desc,
      `<path fill="#e0efea" d="M${x} ${y}H${end}V${top}Z"/>` +
      line(`M${x} ${y}H${end}`,green,4) + line(`M${end} ${y}V${top}`,ink,2.5) +
      line(`M${x} ${y}L${end} ${top}`,orange,3.5) + line(`M${end-17} ${y}v-17h17`) +
      line(`M${x+46} ${y}A46 46 0 0 0 ${x+46*Math.cos(angle)} ${y-46*Math.sin(angle)}`,orange,2.5) +
      label(x-12,y+11,back?'C₁':'A') + label(end+12,y+16,back?'D':'B₁') +
      label(end,top-10,back?'A':'C₁') + label(x+66,y-9,'α',orange) + label(190,232,extent,green));
  }
  // Project the four corners of each real square, rather than drawing a
  // screen-space L at an oblique angle. The far face lies to the left of A.
  const p = {
    A:[0,0,0], B:[ab,0,0], C:[ab,depth,0], D:[0,depth,0],
    A1:[0,0,height], B1:[ab,0,height], C1:[ab,depth,height], D1:[0,depth,height]
  };
  const project = ([x,y,z]) => [130+190*x/ab-86*y/depth,212-50*y/depth-128*z/height];
  const path = keys => 'M'+keys.map(key => project(p[key])).join('L');
  function right(a,b,c) {
    const size = ab * (a === 'A' && b !== 'B' ? .16 : .12);
    const step = key => {
      const vector = p[key].map((v,i) => v - p[b][i]);
      const scale = size / Math.hypot(...vector);
      return vector.map(v => v * scale);
    };
    const u = step(a), v = step(c);
    const at = (s,t) => project(p[b].map((x,i) => x+s*u[i]+t*v[i]));
    return `<g data-right="${a} ${b} ${c}">${line('M'+at(1,0)+'L'+at(1,1)+'L'+at(0,1),ink,2.3)}</g>`;
  }
  const desc = 'Прямоугольный параллелепипед. Диагональ AC₁. Выделена грань ' +
    (back ? 'DCC₁D₁. Прямой угол DCC₁.' : 'ABB₁A₁. Прямой угол ABB₁.') +
    (mode ? ' Проекция ' + extent + '. Прямой угол ' + (back?'ADC₁.':'AB₁C₁.') : '');
  return svg(desc,
    `<path d="${path(face)}Z" fill="${green}" fill-opacity=".12"/>` +
    line(path(['D','C','C1']),ink,1.9,'6 5') +
    line(path(['C','B']),back?ink:'#638078',1.8,'6 5') +
    line(path(['A','B','B1','C1','D1','D','A','A1','D1'])+path(['A1','B1']),ink,2.4) +
    line(path(face)+'Z',green,2.5,back?'7 4':'') +
    (back ? right('D','C','C1') : right('A','B','B1')) +
    line(path(['A','C1']),orange,3.5,'9 5') +
    (mode ? line(path(projection),green,4) + line(path(perpendicular),ink,3.2) +
      (back ? right('A','D','C1') : right('A','B1','C1')) : '') +
    label(115,232,'A') + label(332,231,'B') + label(251,159,'C') + label(27,169,'D') +
    label(106,99,'A₁') + label(340,91,'B₁') + label(245,26,'C₁') + label(34,26,'D₁') +
    label(225,235,ab) + label(106,149,height) + label(293,177,bc??'?',bc?ink:orange));
}

function parabola(t, a = null) {
  const {h, k, left, right, leftClosed, rightClosed} = t.figure;
  const X = x => 36 + 300 * x / right;
  const Y = y => 218 - 15 * y;
  const f = x => (x - h) ** 2 + k;
  const limit = (x, closed) => 'x = ' + x + (closed ? ' включён' : ' исключён');
  const active = Number.isFinite(a);
  const roots = [];
  if (active && a >= k) {
    const d = Math.sqrt(a - k);
    for (const x of d === 0 ? [h] : [h - d, h + d]) {
      if ((x > left || (x === left && leftClosed)) &&
          (x < right || (x === right && rightClosed))) roots.push(x);
    }
  }
  const description = 'Участок параболы y = (x − ' + h + ')² + ' + k + '. ' +
    limit(left, leftClosed) + ', ' + limit(right, rightClosed) + '.' +
    (active ? ' Прямая y = ' + String(a).replace('.', ',') + '. ' +
      ['Общих точек нет.', 'Одна общая точка.', 'Две общие точки.'][roots.length] : '');

  let grid = '', ticks = '', labels = '';
  for (let x = 0; x <= right; x++) {
    if (x > 0) grid += `M${X(x)} ${Y(13)}V218`;
    ticks += `M${X(x)} 218v5`;
    labels += `<text x="${X(x)}" y="240">${x}</text>`;
  }
  for (let y = 1; y <= 13; y++) {
    grid += `M36 ${Y(y)}H351`;
    ticks += `M36 ${Y(y)}h${y % 2 ? -3 : -5}`;
    if (y % 2 === 0) labels += `<text x="25" y="${Y(y) + 6}" text-anchor="end">${y}</text>`;
  }

  // The control point is the intersection of the endpoint tangents.
  const curve = `M${X(left)} ${Y(f(left))}Q${X((left + right) / 2)} ${Y((left - h) * (right - h) + k)} ${X(right)} ${Y(f(right))}`;
  const end = (x, closed) => {
    const near = active && Math.abs(a - f(x)) === 0.5;
    const r = roots.includes(x) ? 7 : near ? 3.5 : 5;
    return `<circle data-end="${closed ? 'closed' : 'open'}" cx="${X(x)}" cy="${Y(f(x))}" r="${r}"
      stroke="${green}" stroke-width="2" fill="${closed ? green : '#fff'}"/>`;
  };
  const markers = roots.map(x => {
    const near = [left, right].some(b => Math.abs(a - f(b)) === 0.5 && Math.abs(x - b) < 0.5);
    return `<circle data-root="" cx="${X(x)}" cy="${Y(a)}" r="${near ? 3.6 : 5}"
      stroke="#fff" stroke-width="1.5" fill="${orange}"/>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 246" role="img" aria-label="${description}"
      font-family="system-ui,sans-serif" font-size="18" fill="${ink}" text-anchor="middle" stroke-linejoin="round" stroke-linecap="round">
    <path d="${grid}" stroke="#cadbd8" fill="none"/>
    <path d="M36 218V7l-4 7m4-7 4 7M36 218H358l-7-4m7 4-7 4${ticks}" fill="none" stroke="${ink}" stroke-width="1.6"/>
    ${labels}
    <g font-style="italic" font-weight="600"><text x="18" y="22">y</text><text x="364" y="240">x</text></g>
    <path d="${curve}" stroke="${green}" stroke-width="3.5" fill="none"/>
    ${active ? `<path d="M36 ${Y(a)}H351" stroke="${orange}" stroke-width="2.5"/>
      <text x="366" y="${Y(a) + 5}" fill="${orange}" font-style="italic" font-weight="700">a</text>` : ''}
    ${end(left, leftClosed)}${end(right, rightClosed)}${markers}
  </svg>`;
}

function trapezoid(t, shift = -0.25, part = '') {
  const {top, bottom, height, shown} = t.figure;
  const k = 188 / height;
  const s = Math.max(-1, Math.min(1, Number(shift)));
  // The midpoint of AB starts left of centre and moves continuously between both extremes.
  const dx = 90 * s;
  const A = [190 + dx - k * top / 2, 29], B = [190 + dx + k * top / 2, 29];
  const C = [190 + k * bottom / 2, 217], D = [190 - k * bottom / 2, 217];
  const O = A.map((v, i) => v + top / (top + bottom) * (C[i] - v));
  const points = {A, B, C, D, O};
  const chosen = ['ABO', 'BCO', 'CDO', 'DAO'].includes(part) ? part : '';
  const triangle = name => [...name].map(letter => points[letter]);
  const label = (name, x, y) => `<text x="${x}" y="${y}">${name}</text>`;
  const parallel = (x, y) => `<path d="M${x-4} ${y-5}l8 5-8 5"/>`;
  const numbers = Object.entries(shown).map(([name, value]) => {
    const [a, b, c] = triangle(name);
    return label(value, (a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3 + 7);
  }).join('');
  const position = Math.abs(dx) < 1e-8 ? 'над серединой' : dx < 0 ? 'левее середины' : 'правее середины';
  const caption = [
    'Трапеция ABCD. Верхнее основание AB параллельно нижнему основанию CD.',
    'Середина AB ' + position + ' CD. Диагонали AC и BD пересекаются в точке O.',
    ...Object.entries(shown).map(([name, value]) => `Площадь треугольника ${name} равна ${value}.`),
    chosen ? 'Выделен треугольник ' + chosen + '.' : ''
  ].join(' ').trim();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 246" role="img" aria-label="${caption}"
    fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui, sans-serif"
    font-size="18" font-weight="650" text-anchor="middle">
    <path d="M${A}L${B} ${C} ${D}Z" fill="${green}" fill-opacity=".055" stroke="${ink}" stroke-width="2.3"/>
    <path d="M${A}L${C}M${B}L${D}" stroke="${ink}" stroke-width="2"/>
    <g stroke="${green}" stroke-width="3">
      <path d="M${A}H${B[0]}M${D}H${C[0]}"/>
      ${parallel(190 + dx, A[1])}${parallel(190, D[1])}
    </g>
    ${chosen ? `<polygon points="${triangle(chosen).join(' ')}" fill="${orange}" fill-opacity=".15"
      stroke="${orange}" stroke-width="3" stroke-dasharray="7 5"/>` : ''}
    <circle cx="${O[0]}" cy="${O[1]}" r="4" fill="${orange}"/>
    <g fill="${ink}">
      ${label('A', A[0], 20)}${label('B', B[0], 20)}
      ${label('C', C[0], 239)}${label('D', D[0], 239)}
      ${label('O', O[0] - 27, O[1] + 7 - dx / 12)}
    </g>
    <g fill="${green}" font-size="19" font-weight="750">${numbers}</g>
  </svg>`;
}

export function printFigure(n, task) {
  return ({19:cardsPicture, 18:parabola, 14:box, 17:trapezoid})[n](task);
}

const button = text => `<button type="button">${text}</button>`;
const drawing = '<div class="drawing"></div>';
const reading = '<output aria-live="polite" aria-atomic="true"></output>';

function mountDeck(holder, task) {
  const {max, rule, target} = task.figure;
  const sum = rule === 'sum', selected = new Set();
  holder.innerHTML = `<div class="caption"><b>Собери свой набор</b><button type="button" class="plain">Снять все</button></div>
    <div class="deck" role="group" aria-label="Карточки">${Array.from({length:max},(_,j) => button(j+1)).join('')}</div>${reading}`;
  const cards = holder.querySelectorAll('.deck button');
  function draw() {
    const conflicts = [], bad = new Set();
    for (const x of selected) for (const y of selected) {
      if (x >= y || (sum ? x+y : y-x) !== target) continue;
      conflicts.push(sum ? x+' + '+y : y+' − '+x);
      bad.add(x);
      bad.add(y);
    }
    cards.forEach((b,j) => {
      b.setAttribute('aria-pressed',selected.has(j+1));
      b.classList.toggle('conflict',bad.has(j+1));
    });
    holder.querySelector('output').textContent = !selected.size ? 'Нажми на карточку, чтобы взять или вернуть её.' :
      'Выбрано карточек — '+selected.size+'. '+ (conflicts.length ?
        'Запрещённые пары — '+conflicts.join(', ')+'.' : 'Запрещённых пар нет. Можно ли взять больше, если менять и уже выбранные карточки?');
  }
  cards.forEach((b,j) => b.addEventListener('click', () => {
    if (!selected.delete(j+1)) selected.add(j+1);
    draw();
  }));
  holder.querySelector('.plain').addEventListener('click', () => { selected.clear(); draw(); });
  draw();
}

function mountBox(holder, task, onHelp) {
  holder.innerHTML = `<div class="group" role="group" aria-label="Вид чертежа">
    ${['Грань','Проекция','Треугольник'].map(button).join('')}</div>${drawing}${reading}`;
  const buttons = holder.querySelectorAll('.group button');
  function draw(mode) {
    if (mode) onHelp();
    buttons.forEach((b,j) => b.setAttribute('aria-pressed',j===mode));
    holder.querySelector('.drawing').innerHTML = box(task,mode);
    holder.querySelector('output').textContent = [
      'Куда попадут концы AC₁? Проекция и треугольник откроют подсказку.',
      task.figure.side === 'back' ? 'Точка C₁ на месте. A переходит в D. Почему?' :
        'Точка A на месте. C₁ переходит в B₁. Почему?',
      'Треугольник в масштабе. Какой катет лежит напротив угла α?'
    ][mode];
  }
  buttons.forEach((b,j) => b.addEventListener('click', () => draw(j)));
  draw(0);
}

function mountGraph(holder, task, i) {
  holder.innerHTML = `<div class="range level" role="group" aria-label="Высота прямой">
    <b></b><button type="button" data-delta="-0.5" aria-label="Уменьшить a на 0,5">−0,5</button>
    <input type="range" min="0" max="13" step="0.5" value="${i?3:4}" aria-label="Высота прямой y = a">
    <button type="button" data-delta="0.5" aria-label="Увеличить a на 0,5">+0,5</button>
    </div>${drawing}${reading}`;
  const slider = holder.querySelector('input'), controls = holder.querySelectorAll('[data-delta]');
  function draw() {
    const a = slider.valueAsNumber, label = 'a = ' + slider.value.replace('.',',');
    holder.querySelector('.level b').textContent = label;
    slider.setAttribute('aria-valuetext',label);
    controls.forEach(b => {
      const next = a + Number(b.dataset.delta);
      b.setAttribute('aria-disabled', next < Number(slider.min) || next > Number(slider.max));
    });
    holder.querySelector('.drawing').innerHTML = parabola(task,a);
    holder.querySelector('output').textContent = label + '. Закрашенный конец входит, пустой исключён. Сколько пересечений?';
  }
  slider.addEventListener('input',draw);
  controls.forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-disabled') === 'true') return;
    slider.valueAsNumber += Number(b.dataset.delta);
    draw();
  }));
  draw();
}

function mountAreas(holder, task) {
  const names = ['ABO','BCO','CDO','DAO'];
  holder.innerHTML = `<label class="range">Сдвиг AB<input type="range" min="-1" max="1" step="0.05" value="-0.25"></label>${drawing}${reading}
    <div class="group" role="group" aria-label="Выделить треугольник">${names.map(button).join('')}</div>`;
  const slider = holder.querySelector('input'), buttons = holder.querySelectorAll('.group button');
  let part = '';
  function draw() {
    const s = slider.valueAsNumber;
    const position = s < 0 ? 'левее середины' : s > 0 ? 'правее середины' : 'над серединой';
    slider.setAttribute('aria-valuetext','Середина AB '+position+' CD');
    holder.querySelector('.drawing').innerHTML = trapezoid(task,s,part);
    buttons.forEach((b,j) => b.setAttribute('aria-pressed',names[j]===part));
    holder.querySelector('output').textContent = part ?
      'Выделен '+part+'. От чего зависит его площадь?' :
      'Основания и высота те же. Что стало с площадями?';
  }
  slider.addEventListener('input',draw);
  buttons.forEach((b,j) => b.addEventListener('click', () => {
    part = part === names[j] ? '' : names[j];
    draw();
  }));
  draw();
}

export function mountModel(holder, n, i, task, onHelp) {
  if (n === 19) mountDeck(holder,task);
  if (n === 18) mountGraph(holder,task,i);
  if (n === 14) mountBox(holder,task,onHelp);
  if (n === 17) mountAreas(holder,task);
}
