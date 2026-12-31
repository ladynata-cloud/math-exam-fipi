(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const colors = { a: '#285bc9', b: '#9d440d', result: '#147451', guide: '#718299' };
  let sequence = 0;

  function scene(task, context) {
    const { points, arrows, reveal, axes, concealedPoints = [] } = task.vectorDiagram;
    const earned = context.mode === 'guided' ? context.completed || 0 : context.solved ? task.steps.length : 0;
    const shown = arrows.concat(reveal.filter(stage => stage.after <= earned).flatMap(stage => stage.arrows));
    const used = new Set(shown.flatMap(a => [a.from, a.to]));
    const visible = Object.entries(points).filter(([name]) => !concealedPoints.includes(name) || used.has(name));
    return { points, visible, shown, axes };
  }

  function render(container, task, context = {}) {
    const { points, visible, shown, axes } = scene(task, context);
    const doc = container.ownerDocument;
    const personal = context.individualPractice === true;
    const sumTask = task.id.startsWith('vec-basics-parallelogram-');
    const lengthTask = task.id.startsWith('vec-basics-length-');
    const origin = points[shown[0].from];
    const opposite = sumTask ? points[task.vectorDiagram.reveal.at(-1).arrows[0].to] : null;
    const id = 'basic-vector-' + (++sequence);
    function element(tag, attributes, text) {
      const node = doc.createElementNS(NS, tag);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      if (text !== undefined) node.textContent = text;
      return node;
    }
    const svg = element('svg', {
      viewBox: '0 0 320 180', width: '100%', role: 'img', 'aria-labelledby': id + '-title ' + id + '-desc',
      'data-vector-basics-drawing': task.id
    });
    svg.style.cssText = 'display:block;max-width:430px;height:auto;margin-inline:auto';
    const description = shown.map(({ from, to, name, color }) => {
      if (from === to) return 'Начало и конец в точке ' + from + '.';
      if (color === 'guide') return 'Пунктирный отрезок ' + from + to + '.';
      return 'Стрелка' + (name ? ' «' + name + '»' : '') + ' от ' + from + ' к ' + to + '.';
    }).join(' ');
    const positions = axes ? Object.entries(points) : visible;
    svg.append(
      element('title', { id: id + '-title' }, 'Векторы на клетчатой сетке'),
      element('desc', { id: id + '-desc' }, description + ' ' + positions.map(([name, [x, y]]) =>
        'Точка ' + name + ': ' + x + ' по горизонтали, ' + y + ' по вертикали.').join(' '))
    );
    const defs = element('defs', {});
    for (const [color, fill] of Object.entries(colors)) {
      const marker = element('marker', { id: id + '-' + color, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 11,
        markerHeight: 11, orient: 'auto', markerUnits: 'userSpaceOnUse' });
      marker.append(element('path', { d: 'M0 0L10 5L0 10Z', fill }));
      defs.append(marker);
    }
    svg.append(defs);
    const all = Object.values(points).concat(axes ? [[0, 0]] : []);
    const xValues = all.map(([x]) => x), yValues = all.map(([, y]) => y);
    const xMin = Math.min(...xValues), xMax = Math.max(...xValues), yMin = Math.min(...yValues), yMax = Math.max(...yValues);
    const scale = Math.min(270 / (xMax - xMin + 1), 136 / (yMax - yMin + 1), 31);
    const midX = (xMax + xMin) / 2, midY = (yMax + yMin) / 2;
    const toScreen = ([x, y]) => [160 + (x - midX) * scale, 90 - (y - midY) * scale];
    function line([x1, y1], [x2, y2], stroke, width, attrs = {}) {
      svg.append(element('line', { x1, y1, x2, y2, stroke, 'stroke-width': width, 'stroke-linecap': 'round', ...attrs }));
    }
    function label([x, y], value, fill = '#253c56', attrs = {}) {
      svg.append(element('text', { x, y, fill, 'font-size': 16, 'font-family': 'system-ui,sans-serif', 'font-weight': 650,
        stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round', 'paint-order': 'stroke', ...attrs }, value));
    }
    svg.append(element('rect', { x: 1, y: 1, width: 318, height: 178, rx: 13, fill: '#fcfdff', stroke: '#d9e3ef' }));
    for (let x = Math.ceil(midX - 148 / scale); x <= midX + 148 / scale; x++) {
      const [px] = toScreen([x, 0]);
      line([px, 9], [px, 171], axes && x === 0 ? '#899bb0' : '#e3eaf4', 1);
    }
    for (let y = Math.ceil(midY - 81 / scale); y <= midY + 81 / scale; y++) {
      const [, py] = toScreen([0, y]);
      line([9, py], [311, py], axes && y === 0 ? '#899bb0' : '#e3eaf4', 1);
    }
    if (axes) {
      const [x, y] = toScreen([0, 0]);
      label([302, y - 5], 'x'); label([x + 5, 19], 'y'); label([x - 13, y + 17], '0');
    }
    for (const [index, { from, to, name, color }] of shown.entries()) {
      const start = toScreen(points[from]), end = toScreen(points[to]);
      const dx = end[0] - start[0], dy = end[1] - start[1], length = Math.hypot(dx, dy);
      const attrs = { 'data-vector-arrow': from + to, 'data-vector-role': color };
      if (!length) {
        svg.append(element('circle', { cx: start[0], cy: start[1], r: 8, fill: 'none', stroke: colors[color], 'stroke-width': 2, ...attrs }));
        continue;
      }
      if (color === 'guide') {
        line(start, end, colors[color], 2, { 'stroke-dasharray': '4 4', ...attrs });
        continue;
      }
      const reverse = shown.slice(0, index).some(a => a.from === to && a.to === from);
      const offset = reverse ? 6 : 0;
      const shift = p => [p[0] - dy / length * offset, p[1] + dx / length * offset];
      const inset = Math.min(length / 3, 5);
      line(shift(start), shift([end[0] - dx / length * inset, end[1] - dy / length * inset]), colors[color], color === 'result' ? 3.6 : 2.8,
        { 'marker-end': 'url(#' + id + '-' + color + ')', ...attrs });
      if (name && color === 'result' && (sumTask || personal)) {
        label([13, 25], sumTask ? 'сумма' : name, colors.result, { 'font-size': 14 });
      } else if (name) {
        const [x, y] = shift([start[0] + dx * .58, start[1] + dy * .58]);
        // Keep side labels outside a parallelogram and off the endpoint
        // letters of short horizontal or downward arrows.
        const other = sumTask && toScreen(opposite);
        const flip = other ? dy * (other[0] - start[0]) - dx * (other[1] - start[1]) > 0
          : personal && ((dx === 0 && dy > 0) || (dy === 0 && dx > 0 && length <= 31));
        const distance = flip ? -14 : 14;
        label([x + dy / length * distance, y - dx / length * distance + 4], name, colors[color],
          { 'text-anchor': 'middle', 'font-size': name.length > 3 ? 13 : 16 });
      }
    }
    function rightAngle(at, p, q) {
      const dir = to => {
        const [dx, dy] = [to[0] - at[0], to[1] - at[1]], d = Math.hypot(dx, dy);
        return [8 * dx / d, 8 * dy / d];
      };
      const [a,b] = dir(p), [u,v] = dir(q), [x,y] = at;
      svg.append(element('path', {
        d: 'M' + (x+a) + ' ' + (y+b) + 'l' + u + ' ' + v + 'l' + (-a) + ' ' + (-b),
        'data-vector-right-angle': 'true', fill:'none', stroke:colors.guide, 'stroke-width':1.5
      }));
    }
    if (lengthTask && points.K && shown.some(a => a.from === 'K')) {
      rightAngle(toScreen(points.K), toScreen(points.A), toScreen(points.B));
    }
    if (sumTask) {
      const [p,q] = shown.slice(0,2).map(a => points[a.to]);
      if ((p[0]-origin[0])*(q[0]-origin[0]) + (p[1]-origin[1])*(q[1]-origin[1]) === 0) {
        rightAngle(toScreen(origin), toScreen(p), toScreen(q));
      }
    }
    for (const [name, at] of visible) {
      const [x, y] = toScreen(at);
      svg.append(element('circle', { cx: x, cy: y, r: 3, fill: '#253c56', 'data-vector-point': name }));
      if (sumTask || lengthTask) {
        const cx = sumTask ? (origin[0] + opposite[0]) / 2 : midX;
        const cy = sumTask ? (origin[1] + opposite[1]) / 2 : midY;
        const side = at[0] < cx ? -1 : 1;
        label([x + 6 * side, at[1] < cy ? Math.min(172, y + 16) : Math.max(18, y - 6)], name, '#253c56',
          { 'text-anchor': side < 0 ? 'end' : 'start' });
      } else if (personal && task.id.startsWith('vec-basics-scale-') && at[0] < 0 && at[1] === 0) {
        label([x - 6, y + 16], name, '#253c56', { 'text-anchor': 'end' });
      } else label([x + 5, y - 6], name);
    }
    container.replaceChildren(svg);
    // A construction is a draft. Both input methods share the same radio
    // group and leave submission, help and credit to the ordinary form.
    const form = context.vectorForm;
    if (!sumTask || !form || context.solved || (context.mode === 'guided' && context.step !== 2)) return;
    const options = [...form.querySelectorAll('input[name="answer"]')];
    const note = doc.createElement('p');
    note.setAttribute('role', 'status');
    note.style.cssText = 'margin:6px 0 0;font-size:16px;line-height:1.35;color:#563595';
    container.append(note);
    svg.setAttribute('role', 'group');
    const purple = '#653bb2';
    const draft = element('g', {'pointer-events':'none', 'aria-hidden':'true'});
    const heads = element('marker', { id:id+'-draft',viewBox:'0 0 10 10',refX:9,refY:5,
      markerWidth:12,markerHeight:12,orient:'auto',markerUnits:'userSpaceOnUse' });
    heads.append(element('path', {d:'M0 0L10 5L0 10Z',fill:purple}));
    defs.append(heads);
    svg.append(draft);
    let first = '';
    function draw() {
      first = '';
      draft.replaceChildren();
      const pair = options.find(input => input.checked)?.value;
      if (!pair) {
        note.textContent = 'Укажи на рисунке начало и конец суммы или выбери вектор под рисунком.';
        return;
      }
      const [x,y] = toScreen(points[pair[0]]), [u,v] = toScreen(points[pair[1]]);
      const trim = 5 / Math.hypot(u-x,v-y);
      draft.append(element('line', {x1:x,y1:y,x2:u-(u-x)*trim,y2:v-(v-y)*trim,stroke:purple,
        'stroke-width':3,'marker-end':'url(#'+id+'-draft)','data-vector-draft':pair}));
      note.textContent = 'Твоя стрелка ' + pair[0] + ' → ' + pair[1] + '. Проверь ответ или выбери две точки заново.';
    }
    function pick(name,x,y) {
      if (!context.isCurrent() || !container.isConnected) return;
      if (!first) {
        const previous = options.find(input => input.checked);
        if (previous) {
          previous.checked = false;
          previous.dispatchEvent(new Event('change',{bubbles:true}));
        }
        first = name;
        draft.replaceChildren(element('circle',{cx:x,cy:y,r:7,stroke:purple,'stroke-width':2,fill:'none'}));
        note.textContent = 'Начало — ' + name + '. Укажи конец стрелки.';
        return;
      }
      const option = options.find(input => input.value === first + name);
      if (option) option.click();
      else {
        draw();
        note.textContent = 'Такой стрелки нет среди вариантов. Начни построение заново.';
      }
    }
    for (const [name,at] of visible) {
      const [x,y] = toScreen(at);
      const hit = element('circle',{cx:x,cy:y,r:13,fill:'transparent',role:'button',tabindex:0,
        'aria-label':'Выбрать точку '+name,cursor:'pointer'});
      hit.addEventListener('click', () => pick(name,x,y));
      hit.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {event.preventDefault();pick(name,x,y);}
      });
      svg.append(hit);
    }
    draw();
    form.addEventListener('change',draw);
    return () => form.removeEventListener('change',draw);
  }

  const models = root.ProfileTaskModels = root.ProfileTaskModels || {};
  for (const lesson of root.ProfileVectorBasics || []) {
    for (const task of lesson.tasks) models[task.id] = render;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { scene };
})(globalThis);
