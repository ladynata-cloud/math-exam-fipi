(function (root) {
  'use strict';

  const ink = '#245b49', active = '#97451e', shade = '#cde6d7';
  const n = x => Number(x.toFixed(2));
  const point = (x, y) => n(x) + ' ' + n(y);
  const line = (d, color = ink, width = 2, more = '') =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const label = (x, y, text) => `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" fill="#20382c" font-family="system-ui,sans-serif" font-size="15" paint-order="stroke" stroke="white" stroke-width="3" stroke-linejoin="round">${text}</text>`;
  const rect = (x, y, w, h) => `M${point(x, y)}h${n(w)}v${n(h)}h-${n(w)}Z`;

  function freeArea({a, b, c}, step) {
    const size = 146, x = 82, y = 21;
    const w = size * b / a, h = size * c / a;
    const left = x + (size - w) / 2, top = y + (size - h) / 2;
    const plot = rect(x, y, size, size), house = rect(left, top, w, h);
    const part = step === 0 ? 'plot' : step === 1 ? 'house' : 'free';
    const colored = {plot, house, free: plot + ' ' + house};
    const fill = step < 0 ? '' : `<path data-highlight="${part}" d="${colored[part]}" fill="${shade}" fill-rule="evenodd"/>`;
    const svg = fill + line(plot) + line(house, step === 1 ? active : ink) +
      label(x + size / 2, y + size + 20, a + ' м') +
      label(left + w / 2, top - 7, b + ' м') + label(left + w + 22, top + h / 2 + 5, c + ' м');
    const captions = ['Выделен весь квадратный участок.', 'Выделен прямоугольник дома.', 'Выделена земля вокруг дома.'];
    return {svg, title: `Квадратный участок со стороной ${a} м. Внутри дом ${b} на ${c} м. ` + (captions[Math.min(step, 2)] || ''),
      equation: [`S участка = ${a} · ${a}`, `S дома = ${b} · ${c}`, `S свободной части = ${a*a} − ${b*c}`][step]};
  }

  function fence({a, b, g}, step) {
    const scale = Math.min(203 / a, 125 / b), w = a * scale, h = b * scale;
    const x = 155 - w / 2, y = 36, bottom = y + h;
    const left = 155 - g * scale / 2, right = 155 + g * scale / 2;
    const sides = `M${point(left,bottom)}H${n(x)}V${y}H${n(x+w)}V${n(bottom)}H${n(right)}`;
    const closure = step === 0 ? line(`M${point(left,bottom)}H${n(right)}`, active, 2.5, 'stroke-dasharray="4 4" data-highlight="perimeter"') : '';
    const svg = line(sides, step >= 1 ? active : ink, 3, 'data-segment="fence"') + closure +
      line(`M${point(left,bottom-4)}v8 M${point(right,bottom-4)}v8`) +
      label(155, y-9, a + ' м') + label(x-25, y+h/2+5, b + ' м') +
      label(155, bottom+21, 'проезд ' + g + ' м');
    return {svg, title: `Участок ${a} на ${b} м с проездом ${g} м. ` +
      (step === 0 ? 'Пунктир замыкает границу участка для подсчёта периметра.' : 'Между концами забора оставлен проезд.'),
      equation: [`P = 2 · (${a} + ${b})`, `Длина забора = ${2*(a+b)} − ${g}`][step]};
  }

  function spokes({n: count}, step) {
    const x = 155, y = 94, r = 72, turn = 2 * Math.PI / count;
    const end = (i, radius) => point(x + radius * Math.cos(i*turn), y - radius * Math.sin(i*turn));
    const center = point(x, y);
    const spokes = Array.from({length: count}, (_, i) => line(`M${center}L${end(i,r)}`, '#628474', 1.3, 'data-spoke=""')).join('');
    const sector = `M${center}L${end(0,r)}A${r} ${r} 0 0 0 ${end(1,r)}Z`;
    const highlight = `<path data-highlight="sector" d="${sector}" fill="#f5d2aa"/>` + line(`M${end(0,r)}L${center}L${end(1,r)}`, active, 2.5) +
      line(`M${end(0,55)}A55 55 0 0 0 ${end(1,55)}`, active, 2.5);
    const full = step === 0;
    const svg = spokes + (full ? '' : highlight) + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${full ? active : ink}" stroke-width="${full ? 4 : 2}"/>` +
      `<circle cx="${x}" cy="${y}" r="3" fill="${ink}"/>` + label(x, 192, 'Число спиц — ' + count);
    return {svg, title: `Колесо с ${count} равномерно расположенными спицами. ` +
      (full ? 'Выделен полный оборот.' : 'Выделен промежуток между двумя соседними спицами.'),
      equation: ['Один полный оборот', '1 спица → 1 промежуток', `Угол между спицами = 360° / ${count}`][step]};
  }

  function triangleAngles({a, b}, step) {
    const radians = angle => angle * Math.PI / 180;
    const cotA = 1 / Math.tan(radians(a)), cotB = 1 / Math.tan(radians(b));
    const h = Math.min(124, 207 / (cotA + cotB)), width = h * (cotA + cotB);
    const A = [155-width/2, 165], B = [155+width/2, 165], C = [A[0]+h*cotA, 165-h], c = 180-a-b;
    const unit = (v, p) => {const dx=p[0]-v[0], dy=p[1]-v[1], len=Math.hypot(dx,dy);return [dx/len,dy/len];};
    function mark(v, p, q, r, right = false) {
      const u = unit(v,p), w = unit(v,q);
      const offset = (s,t) => point(v[0]+s*u[0]+t*w[0], v[1]+s*u[1]+t*w[1]);
      if (right) return `M${offset(r,0)}L${offset(r,r)}L${offset(0,r)}`;
      return `M${offset(r,0)}A${r} ${r} 0 0 ${u[0]*w[1]-u[1]*w[0]>0?1:0} ${offset(0,r)}`;
    }
    const triangle = `M${point(...A)}L${point(...B)}L${point(...C)}Z`;
    const knownColor = step === 0 ? active : ink;
    const svg = line(triangle) + line(mark(A,B,C,21), knownColor, 2.5) + line(mark(B,A,C,21), knownColor, 2.5) +
      line(mark(C,A,B,step>=2 && c===90 ? 10 : 17, step>=2 && c===90), step>=1 ? active : ink, 2.5, 'data-angle="C"') +
      label(A[0]-10,A[1]+17,'A') + label(B[0]+10,B[1]+17,'B') + label(C[0],C[1]-10,'C') +
      label(A[0]+40,A[1]-6,a+'°') + label(B[0]-40,B[1]-6,b+'°') + label(C[0],C[1]+37,step>=2 ? c+'°' : '?');
    return {svg, title: `Треугольник ABC. Угол A равен ${a}°, угол B равен ${b}°. ` + (step>=2 ? `Угол C равен ${c}°.` : 'Нужно найти угол C.'),
      equation: [`∠A + ∠B = ${a}° + ${b}°`, `∠C = 180° − ${a+b}°`][step]};
  }

  // The condition, the guided steps and the model share the same coordinates.
  // Draw only the two sides of a right angle marker inside the angle.
  const square = (x, y, dx, dy, vertex) =>
    line(`M${point(x+dx,y)}v${dy}h${-dx}`, ink, 1.8, `data-right="${vertex}"`);
  const fill = (d, color) => `<path d="${d}" fill="${color}" fill-opacity=".65"/>`;

  function grid({a, b}, step) {
    const size = Math.floor(152/b), w = a*size, h = b*size;
    const x = 155-w/2, y = 88-h/2, bottom = y+h;
    const contour = `M${x} ${bottom}h${w}L${x} ${y}Z`;
    const lattice = [Array.from({length:a+1}, (_,i) => `M${x+i*size} ${y}v${h}`),
      Array.from({length:b+1}, (_,i) => `M${x} ${y+i*size}h${w}`)].flat().join(' ');
    const extension = step < 0 ? '' : line(`M${x} ${y}h${w}v${h}`, active, 2.3, 'data-highlight="completion" stroke-dasharray="5 4"');
    const side = Math.min(10,Math.floor(size*.55));
    const svg = fill(contour,shade) + line(lattice,'#92aa9f',1,'data-lattice=""') +
      line(contour,ink,2.5) + extension + square(x,bottom,side,-side,'legs') +
      label(155,bottom+22,a) + label(x-19,93,b);
    return {svg, title:`Единичная сетка. Горизонтальный катет ${a}, вертикальный ${b}.` +
      (step>=0?' Пунктир достраивает прямоугольник.':''),
      equation:[`S прямоугольника = ${a} · ${b}`,`S треугольника = ${a*b} / 2`][step]};
  }

  function plan({a, b}, step) {
    const scale = Math.min(206/a,110/b), w = a*scale, h = b*scale;
    const x = 162-w/2, y = 102-h/2, end = x+w, bottom = y+h;
    const plot = rect(x,y,w,h);
    const converted = step >= 2;
    const emphasis = step === 1 ? line(`M${point(x,bottom)}h${n(w)}`,active,4,'data-highlight="length"') : '';
    const svg = fill(plot,shade) + line(plot) + emphasis +
      square(x,y,8,8,'tl') + square(end,y,-8,8,'tr') +
      square(x,bottom,8,-8,'bl') + square(end,bottom,-8,-8,'br') +
      label(155,25,step < 0 ? '1 : 1000' : step === 0 ? '1 см → 1000 см' : '1 см → 10 м') +
      label(162,bottom+23,converted ? a*10+' м' : a+' см') +
      label(x-28,107,converted ? b*10+' м' : b+' см');
    return {svg, title:`Участок на плане ${a} см на ${b} см. Масштаб 1 к 1000.` +
      (converted ? ` На местности ${a*10} м на ${b*10} м.` : ''),
      equation:['1000 см = ? м',`${a} см на плане → ${a} · 10 м`,`S = ${a*10} · ${b*10} м²`][step]};
  }

  function trapezoid({a, b, h}, step) {
    const unit = Math.min(246/b,116/h), w = a*unit, W = b*unit, height = h*unit;
    const x = 155-W/2, left = 155-w/2, top = 100-height/2, bottom = top+height;
    const outline = `M${point(x,bottom)}h${n(W)}L${point(left+w,top)}h-${n(w)}Z`;
    const middle = (w+W)/2;
    const svg = fill(outline,shade) + line(outline) +
      line(`M${point(left,top)}v${n(height)}`,active,2,'stroke-dasharray="4 3"') +
      square(left,top,8,8,'top') + square(left,bottom,8,-8,'bottom') +
      (step<0 ? '' : line(`M${point(155-middle/2,100)}h${n(middle)}`,ink,3.5,'data-highlight="midline"') +
        label(155,92,step===0?'?':(a+b)/2)) +
      label(155,top-9,a) + label(155,bottom+22,b) + label(left+19,119,h);
    return {svg, title:`Трапеция. Основания ${a} и ${b}. Высота ${h} перпендикулярна обоим основаниям.` +
      (step>=0?' Проведена средняя линия.':''),
      equation:[`Средняя линия = (${a} + ${b}) / 2`,`S = ${(a+b)/2} · ${h}`][step]};
  }

  function rightRatio({a,b,c,ask}, step) {
    // Put the longer leg horizontally so even a 7:24 triangle fits on a phone.
    const horizontalA = a>b, horizontal = Math.max(a,b), vertical = Math.min(a,b);
    const scale = Math.min(220/horizontal,132/vertical), w = horizontal*scale, h = vertical*scale;
    const x = 155-w/2, end = x+w, y = 101-h/2, bottom = y+h;
    const left = point(x,bottom), right = point(end,bottom), top = point(x,y);
    const outline = `M${left}L${right}L${top}Z`, desired = ask ? 'BC' : 'AC';
    const chosen = horizontalA === !ask ? right : top;
    const angle = horizontalA
      ? `M${point(end-27,bottom)}A27 27 0 0 1 ${point(end-27*w/(c*scale),bottom-27*h/(c*scale))}`
      : `M${point(x,y+23)}A23 23 0 0 0 ${point(x+23*w/(c*scale),y+23*h/(c*scale))}`;
    const svg = fill(outline,shade) + line(outline) + square(x,bottom,10,-10,'C') +
      line(angle,ink,2,'data-angle="A"') +
      (step >= 1 ? line(`M${right}L${top}`, active,3,'data-highlight="AB" stroke-dasharray="6 4"') : '') +
      (step >= 2 ? line(`M${left}L${chosen}`, active,4,`data-highlight="${desired}"`) : '') +
      label(x-13,bottom+14,'C') + label(end+13,bottom+9,horizontalA?'A':'B') +
      label(x-10,y-7,horizontalA?'B':'A') + label(155,bottom+22,horizontal) +
      label(x-19,106,vertical) + label(163,88,c);
    const fn = ask ? 'sin' : 'cos';
    return {svg, title:`Прямоугольный треугольник ABC. Угол C прямой. AC = ${a}, BC = ${b}, AB = ${c}.` +
      (step>=1?' Штрихами выделена гипотенуза AB.':'') +
      (step>=2?` Сплошной линией выделен катет ${desired}.`:''),
      equation:['Прямой угол при C',`Гипотенуза AB = ${c}`,`${fn} A = ${desired} / AB`][step]};
  }

  // Reuse the existing three model flags so drawings remain replayable in a
  // shared lesson. Choosing a side or a construction is only a hint.
  function modelQuestion(task) {
    switch (task.id) {
      case 'grid': return {
        question:'У какой фигуры эта наклонная сторона станет диагональю?',
        yes:'У прямоугольника с данными катетами', no:'У квадрата со стороной в один катет',
        retry:'Сравни катеты по клеткам. Могут ли они быть соседними сторонами квадрата?',
        why:'По разные стороны диагонали получились два равных треугольника. Какую долю площади прямоугольника нужно взять?', step:0
      };
      case 'practical': return {
        question:'Что нужно перевести из сантиметров на плане в метры на местности?',
        yes:'Обе длины по отдельности', no:'Только одну длину',
        retry:'Представь, что повернул план. Какую сторону теперь придётся переводить?',
        why:'Масштаб действует в обоих направлениях. Сколько метров соответствует одному сантиметру?', step:0
      };
      case 'quadrilateral': return {
        question:'Какой отрезок проведём между серединами боковых сторон?',
        yes:'Среднюю линию', no:'Высоту',
        retry:'Проследи за пунктиром. Высота перпендикулярна основаниям. Какой отрезок будет им параллелен?',
        why:'Средняя линия параллельна основаниям. Найди полусумму их длин.', step:0
      };
      case 'practice-right-ratio': {
        const sin = task.params.ask;
        return {
          question:`Какой катет нужен в числителе для ${sin?'sin':'cos'} A?`,
          yes:sin?'BC':'AC', no:sin?'AC':'BC',
          retry:sin?'Катет AC касается вершины A. Для синуса найди противоположный катет.':
            'Катет BC лежит напротив A. Для косинуса нужен катет, который образует угол A вместе с AB.',
          why:(sin?'BC лежит напротив A.':'AC прилежит к A.')+' Раздели его длину на длину гипотенузы AB.', step:2
        };
      }
      default: return null;
    }
  }

  function mountModel(el,task,session,item=modelQuestion(task)) {
    if (!item) return false;
    const state = session.value;
    for (const key of ['constructed','choicesOpen','wrong']) state[key] = !!state[key];
    el.innerHTML = '<div data-plan-drawing></div><p data-plan-question></p>' +
      '<div class="tools"><button type="button" id="build">Сравнить варианты</button>' +
      '<div id="choices" class="actions"></div></div><p id="modelread" aria-live="polite"></p>';
    el.querySelector('[data-plan-question]').textContent = item.question;
    const build = el.querySelector('#build'), choices = el.querySelector('#choices');
    const redraw = () => {
      el.querySelector('[data-plan-drawing]').innerHTML = frame(task,state.constructed ? item.step : -1).svg;
      el.querySelector('#modelread').textContent = state.wrong ? item.retry : state.constructed ? item.why : '';
      build.hidden = state.choicesOpen;
      choices.hidden = !state.choicesOpen;
    };
    const options = [item.yes,item.no];
    if (Math.floor(task.seed/2)%2) options.reverse();
    for (const [i,answer] of options.entries()) {
      const button = el.ownerDocument.createElement('button');
      button.type = 'button';
      button.dataset.choice = i;
      button.textContent = answer;
      button.onclick = () => {
        state.constructed = answer===item.yes;
        state.wrong = !state.constructed;
        redraw();
        session.changed();
      };
      choices.append(button);
    }
    build.onclick = () => {
      state.choicesOpen = true;
      redraw();
      choices.firstElementChild.focus();
      session.changed();
    };
    redraw();
    return true;
  }

  const figures = new Map([
    ['grid',grid], ['practical',plan], ['quadrilateral',trapezoid], ['practice-right-ratio',rightRatio],
    ['practice-free-area', freeArea], ['practice-fence', fence],
    ['practice-spokes', spokes], ['practice-triangle-angle', triangleAngles]
  ]);
  function frame(task, step = -1) {
    const drawing = figures.get(task.id)(task.params || task.model, step);
    return {equation: drawing.equation, svg: `<svg xmlns="http://www.w3.org/2000/svg" class="task-figure plane-figure" data-plan="${task.id}" data-step="${step}" viewBox="0 0 310 204" role="img" aria-label="${drawing.title}"><title>${drawing.title}</title>${drawing.svg}</svg>`};
  }
  // As in the grade 7 models, attach to the existing session API. An older
  // cached models.js knows this API but treats every right triangle as an
  // exercise in completing a rectangle, even for sine and cosine.
  const models = root.PathModels;
  if (typeof models?.session === 'function') {
    const previous = models.mount;
    models.mount = (el,task,options={}) => {
      const item = modelQuestion(task);
      if (!item) return previous(el,task,options);
      const session = models.session(el,task.model.kind,options);
      mountModel(el,task,session,item);
      return session;
    };
  }
  root.PathPlanePractice = {supports: task => figures.has(task.id), frame, mountModel,
    supportsModel: task => !!modelQuestion(task) && typeof models?.session === 'function'};
})(globalThis);
