// Planar constructions use the same scale along both axes. Coordinates are SVG units.
export const ink = '#142e42', sea = '#06665c', rust = '#ad4916';
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function foot(p, a, b) {
  const projection = (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]);
  return mix(a, b, projection / length(a, b) ** 2);
}

export function drawing(points) {
  const path = keys => [...keys].map(k => points[k]).join('L');
  const line = (keys, color = sea, dash = '', width = 2.3) =>
    `<path data-line="${keys}" d="M${path(keys)}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const shade = (keys, color = sea) => `<path d="M${path(keys)}Z" fill="${color}" fill-opacity=".09"/>`;
  const circle = ([x, y], r, color = sea) =>
    `<circle data-ring="" cx="${x}" cy="${y}" r="${r}" stroke="${color}" stroke-width="2.2"/>`;
  function point(name, dx, dy, color = ink) {
    const [x, y] = points[name];
    return `<circle data-point="${name}" cx="${x}" cy="${y}" r="3" fill="${color}"/>
      <text x="${x + dx}" y="${y + dy}" fill="${color}" font-size="17">${name}</text>`;
  }
  function corner(keys, size = 10) {
    const [a, o, b] = [...keys].map(k => points[k]);
    const p = mix(o, a, size / length(a, o)), q = mix(o, b, size / length(b, o));
    const joint = [p[0] + q[0] - o[0], p[1] + q[1] - o[1]];
    return `<polyline data-right-angle="${keys}" points="${p} ${joint} ${q}" stroke="${ink}" stroke-width="1.8"/>`;
  }
  function svg(description, height, body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 ${height}" role="img"
      aria-label="${description}" fill="none" stroke-linecap="round" stroke-linejoin="round"
      text-anchor="middle" font-family="system-ui, sans-serif">${body}</svg>`;
  }
  return {line, shade, circle, point, corner, svg};
}

// A skipped or corrected justification must not leave new construction marks on the page.
export function bindConstruction(screen, stage, diagram) {
  const model = screen.querySelector('.pw-model');
  const pad = screen.querySelector('.pw-pad');
  function refresh() {
    let count = 0;
    for (const step of screen.querySelectorAll('.pw-steps button')) {
      if (!step.classList.contains('pw-done')) break;
      count++;
    }
    pad.innerHTML = diagram(stage, model.open ? Infinity : count);
  }
  model.addEventListener('toggle', refresh);
  if (stage === 'guided') screen.querySelector('.pw-current').addEventListener('click', refresh);
}
