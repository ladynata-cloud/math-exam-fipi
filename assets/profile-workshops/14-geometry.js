// Fixed camera views for the stereometry workshops. Coordinates and labels are local to each figure.
export const ink = '#142e42', green = '#06665c', rust = '#b85219';
export const hidden = '5 4';
export const mix = (p, q, t) => p.map((v, i) => v + t * (q[i] - v));
export const length = (p, q) => Math.hypot(...p.map((v, i) => q[i] - v));
export const number = n => Number(n.toFixed(3)).toString().replace('.', ',');

export function svg(description, body, height = 246) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 310 ${height}" role="img"
    aria-label="${description}" fill="none" stroke-linecap="round" stroke-linejoin="round"
    font-family="system-ui, sans-serif" font-size="17" text-anchor="middle">${body}</svg>`;
}

export function geometry(points, project) {
  const pos = name => project(points[name]);
  const path = keys => 'M' + keys.map(pos).join('L');
  const label = (name, dx, dy, value = name, color = ink) => {
    const [x,y] = pos(name);
    return `<text x="${x+dx}" y="${y+dy}" fill="${color}">${value}</text>`;
  };
  const dot = (name, color = ink) => {
    const [x,y] = pos(name);
    return `<circle cx="${x}" cy="${y}" r="3.3" fill="${color}"/>`;
  };
  const line = (keys, color = green, dash = '', width = 2.2) =>
    `<path d="${path(keys)}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const shade = (keys, color = green, alpha = .12) =>
    `<path d="${path(keys)}Z" fill="${color}" fill-opacity="${alpha}"/>`;

  // Draw only the two inside edges. Lengths are measured before projecting the square.
  function corner(a, vertex, b, side, dash = '') {
    const p = points[vertex];
    const edge = name => points[name].map((v, i) => (v - p[i]) * side / length(p, points[name]));
    const u = edge(a), v = edge(b);
    const at = (...offsets) => project(p.map((x, i) => offsets.reduce((sum, d) => sum + d[i], x)));
    return `<path data-right-angle="${a+vertex+b}" d="M${at(u)}L${at(u,v)}L${at(v)}" stroke="${ink}"
      stroke-width="1.8"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  }
  return {label, dot, line, shade, corner};
}

// A later correct answer cannot reveal a construction that still lacks its justification.
export function bindProof(screen, key, diagram) {
  const pad = screen.querySelector('.pw-pad'), model = screen.querySelector('.pw-model');
  function update() {
    let count = 0;
    if (key === 'guided') {
      for (const step of screen.querySelectorAll('.pw-steps button')) {
        if (!step.classList.contains('pw-done')) break;
        count++;
      }
    }
    pad.innerHTML = diagram(key, model.open ? Infinity : count);
  }
  model.addEventListener('toggle', update);
  if (key === 'guided') screen.querySelector('.pw-current').addEventListener('click', update);
}
