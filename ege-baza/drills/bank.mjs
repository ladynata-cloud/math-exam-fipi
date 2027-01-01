// A variant is fixed by the public fragment. No seed or answer is shared between
// the additional exercises and the 113 original lessons or the exam pool.
const charts = [
  [[5, 7, 3, 5, 9], [4, 5, 5, 5, 7]],
  [[2, 4, 8, 3, 4], [7, 6, 7, 9, 4]],
  [[6, 7, 4, 8, 2], [7, 9, 4, 7, 3]]
];

export const families = {
  meter: [1, i => {
    const start = [128, 201, 390][i], end = [145, 219, 402][i], price = [33, 42, 51][i];
    return { start, end, price, answer: (end-start)*price, target: end-start, trial: x => x/price };
  }],
  capacity: [2, i => {
    const litres = [250, 400, 500][i], lakes = [2, 5, 3][i];
    return { litres, lakes, answer: lakes*1000/litres, target: lakes*1000, trial: x => x*litres };
  }],
  chart: [3, i => {
    const [a, b] = charts[i];
    const tests = [(x,y) => x>y, (x,y) => x>=y, (x,y) => x<=y];
    const marks = a.map((x,k) => tests[i](x,b[k]));
    return { a, b, marks, i, answer: marks.filter(Boolean).length };
  }],
  denominator: [4, i => {
    const distance = [120, 240, 180][i], time = [3, 4, 5][i];
    return { distance, time, answer: distance/time, target: distance, trial: x => time*x };
  }],
  lots: [5, i => {
    const total = [17, 23, 29][i], team = [6, 9, 8][i], prize = [3, 5, 4][i];
    return { total, team, prize, answer: Math.round(team/total*100)/100 };
  }],
  traffic: [6, i => {
    const used = [372, 281, 510][i], fee = [350, 320, 560][i], limit = [300, 300, 450][i], price = [2, 3, 4][i];
    return { used, fee, limit, price, answer: fee+price*Math.max(0,used-limit),
      target: Math.max(0,used-limit), trial: x => (x-fee)/price };
  }],
  hexagon: [10, i => {
    const side = [6, 9, 12][i];
    return { side, answer: side*2, target: side, trial: x => x/2 };
  }],
  tangent: [12, i => {
    const r = [3, 5, 8][i], d = [5, 13, 17][i];
    return { r, d, answer: Math.sqrt(d*d-r*r), target: d*d, trial: x => x*x+r*r };
  }],
  rhombus: [12, i => {
    const a = [6, 12, 14][i], b = [8, 16, 20][i];
    return { a, b, answer: a*b/2, target: a*b, trial: x => x*2 };
  }],
  sines: [12, i => {
    const side = [7, 10, 12][i], angle = [30, 45, 60][i];
    // 4 sin² α is an integer. The first problem asks for 2R, the others for R².
    const factor = [1,2,3][i];
    return { side, angle, answer: i===0 ? side*2 : side*side/factor,
      target: i===0 ? side : side*side, trial: x => i===0 ? x/2 : factor*x };
  }],
  cosines: [12, i => {
    const a = [3, 5, 9][i], b = [4, 8, 11][i];
    return { a, b, answer: a*a+b*b-a*b, target: a*b, trial: x => a*a+b*b-x };
  }],
  prism: [13, i => {
    const side = [2, 4, 6][i], h = [5, 3, 4][i];
    return { side, h, answer: 6*side*side*h/4, target: 6*side*side/4, trial: x => x/h };
  }],
  fractions: [14, i => {
    const n = [1, 2, 4][i], decimal = [0.2, 0.3, 0.6][i];
    return { n, decimal, answer: n/2+decimal, target: n*3, trial: x => 6*(x-decimal) };
  }],
  powers: [14, i => {
    const n = [36, 75, 18][i], exponent = [2, 3, 4][i];
    return { n, exponent, answer: n/10**exponent, target: n, trial: x => x*10**exponent };
  }],
  quadrant: [16, i => {
    const angle = [150, 210, 330][i];
    return { angle, answer: i===0 ? 0.5 : -0.5 };
  }],
  double: [16, i => {
    const a = [3, 5, 8][i], b = [4, 12, 15][i];
    return { a, b, c: Math.hypot(a,b), answer: 2*a*b, target: a*b, trial: x => x/2 };
  }],
  logs: [16, i => {
    const a = [2, 3, 5][i], p = [3, 4, 2][i], q = [5, 2, 6][i], r = [2, 1, 4][i];
    return { a, u: a**p, v: a**q, w: a**r, answer: p+q-r, target: a**(p+q-r),
      trial: x => Math.abs(x) <= 12 ? a**x : null };
  }],
  zero: [17, i => {
    const k = [7, 15, 21][i];
    return { k, greatest: i===1, answer: i===1 ? k : 0, target: 0, trial: x => x*x-k*x };
  }],
  rational: [18, i => {
    const a = [2, 5, 3][i], b = [7, 8, 10][i];
    return { a, b, answer: b-a, target: b-1, trial: x => a+x-1 };
  }],
  quadratic: [18, i => {
    const a = [2, 4, 1][i], b = [4, 6, 3][i];
    return { a, b, answer: b+a-1, target: b-1, trial: x => -a+x };
  }],
  train: [20, i => {
    const speed = [72, 54, 90][i], pole = [8, 12, 10][i], platform = [200, 120, 350][i];
    const velocity = speed/3.6;
    return { speed, pole, platform, answer: pole+platform/velocity, target: platform, trial: x => (x-pole)*velocity };
  }],
  floors: [21, i => {
    const count = [4, 6, 3][i], floors = [9, 12, 16][i], flat = [73, 96, 126][i];
    return { count, floors, flat, answer: Math.floor((flat-1)% (floors*count) / count)+1 };
  }],
  globe: [21, i => {
    const parallels = [2, 5, 3][i], meridians = [5, 3, 7][i];
    return { parallels, meridians, answer: meridians*(parallels+1), target: parallels+1, trial: x => x/meridians };
  }]
};

export function exercise(key, i) {
  if (!Object.hasOwn(families,key) || !Number.isInteger(i) || i<0 || i>2) return null;
  const [pos, build] = families[key];
  return { key, pos, variant: i, ...build(i) };
}

export function grade(task, raw) {
  if (!/^[+−-]?\d{1,10}(?:[.,]\d{1,6})?$/.test(raw)) return 'incomplete';
  const value = Number(raw.replace('−','-').replace(',','.'));
  return value === task.answer ? 'correct' : 'mismatch';
}
