// Use the same prompt for all written problems so the field doesn't give away
// whether the answer is a single value, a finite set or a whole interval.
export const answerLabel = 'Все значения a из пункта б). Введи число, список через точку с запятой, промежуток или двойное неравенство.';

// The same plane and controls are used in each parameter experiment.
export const number = value => String(value).replace('-', '−').replace('.', ',');

function ticks(from, to, step = 1) {
  return Array.from({length:(to - from)/step + 1}, (_,i) => from + i*step);
}

export function plane({id, x:[left,right], y:[bottom,top], yStep = 1, caption, heading, legend, draw}) {
  const X = x => 36 + 246 * (x - left) / (right - left);
  const Y = y => 238 - 192 * (y - bottom) / (top - bottom);
  const xs = ticks(left,right), ys = ticks(bottom,top,yStep);
  // One exact quadratic Bézier. Clipping the path keeps the scale fixed as a changes.
  function curve(A,B,C,reference = false,from = left,to = right) {
    const f = x => (A*x + B)*x + C;
    const middle = (from + to) / 2;
    const control = A*from*to + B*middle + C;
    const style = reference ? 'stroke="#a64710" stroke-dasharray="6 4"' : 'stroke="#06665c"';
    return `<path d="M${X(from)} ${Y(f(from))}Q${X(middle)} ${Y(control)} ${X(to)} ${Y(f(to))}"
      fill="none" stroke-width="3" ${style}/>`;
  }
  function dot(x,y,open = false) {
    const style = open ? 'r="7" stroke="#a64710" stroke-width="3" fill="white"' :
      'r="5.5" stroke="white" stroke-width="1.5" fill="#142e42"';
    return `<circle data-point="${open ? 'hole' : 'root'}" cx="${X(x)}" cy="${Y(y)}" ${style}/>`;
  }
  return `<svg viewBox="0 0 310 300" role="img" aria-label="${caption}" xmlns="http://www.w3.org/2000/svg"
      style="font:16px system-ui,sans-serif" fill="#142e42" text-anchor="middle">
    <defs><clipPath id="pw18-${id}"><rect x="36" y="46" width="246" height="192"/></clipPath></defs>
    <g font-weight="650">${heading}</g>
    <path d="${xs.map(x => `M${X(x)} 46V238`).join('')}${ys.map(y => `M36 ${Y(y)}H282`).join('')}"
      stroke="#b7d0cd" fill="none"/>
    <path d="M30 ${Y(0)}H291l-7-4m7 4-7 4M${X(0)} 243V36l-4 7m4-7 4 7"
      fill="none" stroke="#547681" stroke-width="1.6"/>
    <text x="301" y="${Y(0)+5}">x</text><text x="${X(0)+14}" y="43">y</text>
    ${xs.map(x => `<text x="${X(x)}" y="263">${number(x)}</text>`).join('')}
    ${ys.map(y => `<text x="15" y="${Y(y)+5}">${number(y)}</text>`).join('')}
    <g clip-path="url(#pw18-${id})">${draw({curve,dot,X,Y})}</g>
    ${legend}
  </svg>`;
}

// Presets and slider both set the same value. Only the plot is replaced on input.
export function explore(root, {min,max,start,presets,render}) {
  root.innerHTML = `<div class="pw-parameter-plot"></div>
    <label class="pw-controls"><b style="min-width:5.25em"></b>
      <input type="range" min="${min}" max="${max}" step="0.5" value="${start}" aria-label="Параметр a">
    </label>
    <div class="pw-controls" role="group" aria-label="Быстрый выбор a">
      ${presets.map(a => `<button type="button" data-a="${a}" aria-label="a = ${number(a)}">${number(a)}</button>`).join('')}
    </div>
    <output aria-live="polite"></output>`;
  const plot = root.querySelector('.pw-parameter-plot');
  const label = root.querySelector('b');
  const slider = root.querySelector('input');
  const output = root.querySelector('output');
  const buttons = [...root.querySelectorAll('button')];
  function update() {
    const a = slider.valueAsNumber;
    const {graph, status} = render(a);
    label.textContent = 'a = ' + number(a);
    slider.setAttribute('aria-valuetext', number(a));
    buttons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.a) === a)));
    plot.innerHTML = graph;
    output.textContent = status;
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    slider.value = button.dataset.a;
    update();
  }));
  slider.addEventListener('input', update);
  update();
}

// Print-only comparisons. A second factor vanishing at the same x is a ring,
// while a zero denominator removes the point entirely.
export function candidateLines({caption,rows,ticks,legend}) {
  const scale = x => 35+230*(x-ticks[0])/(ticks.at(-1)-ticks[0]);
  const height = 87*rows.length+35;
  return `<svg viewBox="0 0 310 ${height}" role="img" aria-label="${caption}" xmlns="http://www.w3.org/2000/svg"
      style="font:16px system-ui,sans-serif" fill="#142e42" text-anchor="middle">
    ${rows.map(([a,valid,marked],i) => `<g transform="translate(0 ${87*i+45})">
      <text x="155" y="-25">a = ${number(a)}</text>
      <path d="M12 0H289l-7-4m7 4-7 4" stroke="#547681" stroke-width="1.6" fill="none"/>
      <text x="300" y="5">x</text>
      ${ticks.map(x => `<text x="${scale(x)}" y="27">${number(x)}</text>`).join('')}
      ${marked === undefined ? '' : `<circle cx="${scale(marked)}" r="9" stroke="#a64710" stroke-width="2.5" fill="white"/>`}
      ${valid.map(x => `<circle cx="${scale(x)}" r="5.5"/>`).join('')}
    </g>`).join('')}
    <text x="155" y="${height-10}">${legend}</text>
  </svg>`;
}
