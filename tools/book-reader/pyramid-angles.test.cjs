'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const at = require('../../stereo-course/reader/atanasyan.json');
const po = require('../../stereo-course/reader/pogorelov.json');
const {PI, sin, cos, tan, asin, acos, atan2, sqrt, hypot} = Math;
const answers = new Map([...at.cards, ...po.cards].map(row => [row[0], row[8]]));
const compact = s => s.replace(/[\s·]/gu, '');
function formula(id, ...parts) {
  const answer = answers.get(id);
  assert.ok(answer, id);
  for (const part of parts) assert.ok(compact(answer).includes(compact(part)), id + ' — ' + part);
}
function close(value, expected) {
  assert.ok(Math.abs(value / expected - 1) < 1e-8, value + ' ≠ ' + expected);
}

test('Атанасян 479–481, 531–532 и Погорелов §6 №50–51. От основания и высоты к углам', () => {
  formula('source-main-0479', '(√3l³/4) cos²φ sin φ', 'l³cos²α√(3 − 4cos²α)/3', 'l³sin²(β/2)√(3 − 4sin²(β/2))/3');
  formula('source-main-0480', 'a³√(3 − 4sin²(φ/2))/(24sin(φ/2))');
  formula('source-main-0481', '4H³/(3tg²β)', 'm³√(cos α)/(6sin(α/2))');
  formula('source-main-0531', '√3h³(3tg²φ − 1)/4');
  formula('source-main-0532', 'na³√(ctg²(α/2) − ctg²(180°/n))/(24tg(180°/n))');
  formula('pog-ex-6-50', '(a/2)√((1 − tg(α/2))/(1 + tg(α/2)))', 'a/(4 sin(α/2)√(cos α))');
  formula('pog-ex-6-51', '2R(1 − (4/3)sin²(α/2))');

  const R = 2; // Радиус описанной окружности основания.
  for (const n of [3, 4, 5, 6, 12]) for (const h of [0.01, 0.7, 2, 6, 40]) {
    const t = PI / n, a = 2 * R * sin(t), r = R * cos(t);
    const l = hypot(R, h), apex = 2 * asin(a / (2 * l));
    const base = n * R ** 2 * sin(2 * t) / 2, V = base * h / 3;
    const sphere = hypot(R, (h ** 2 - R ** 2) / (2 * h));
    assert.ok(apex > 0 && apex < 2 * t);
    close(n * a ** 3 * sqrt(1 / tan(apex / 2) ** 2 - 1 / tan(t) ** 2) / (24 * tan(t)), V);
    if (n === 3) {
      const slope = atan2(h, R), corner = acos(a / (2 * l)), half = sin(apex / 2);
      assert.ok(corner > PI / 6 && corner < PI / 2);
      close(sqrt(3) * l ** 3 * cos(slope) ** 2 * sin(slope) / 4, V);
      for (const x of [cos(corner), half]) close(l ** 3 * x ** 2 * sqrt(3 - 4 * x ** 2) / 3, V);
      close(a ** 3 * sqrt(3 - 4 * half ** 2) / (24 * half), V);
      close(2 * sphere * (1 - 4 * half ** 2 / 3), h);

      // В сечении A(R, 0), S(0, h), M(−R/2, 0). K — проекция M на прямую AS.
      const k = 1.5 * R ** 2 / l ** 2, MK = hypot(1.5 * R - k * R, k * h);
      const phi = atan2(a / 2, MK);
      assert.ok(phi > PI / 6 && phi < PI / 2);
      close(sqrt(3) * h ** 3 * (3 * tan(phi) ** 2 - 1) / 4, V);
    }
    if (n === 4) {
      const beta = atan2(h, r), u = tan(apex / 2);
      close(4 * h ** 3 / (3 * tan(beta) ** 2), V);
      close(a ** 3 * sqrt(cos(apex)) / (6 * sin(apex / 2)), V);
      close(a / 2 * sqrt((1 - u) / (1 + u)), 3 * V / (base + 2 * a * hypot(h, r)));
      close(a / (4 * sin(apex / 2) * sqrt(cos(apex))), sphere);
    }
  }
});

test('Погорелов §7 №42. Углы к смежным сторонам прямоугольника', () => {
  formula('pog-ex-7-42', '4l³cos α cos β√(sin²α − cos²β)/3');
  for (const [x, y, h] of [[1, 3, 0.01], [2, 2, 4], [3, 1, 17]]) {
    const l = hypot(x, y, h), alpha = acos(x / l), beta = acos(y / l);
    assert.ok(alpha + beta > PI / 2);
    close(4 * l ** 3 * cos(alpha) * cos(beta) * sqrt(sin(alpha) ** 2 - cos(beta) ** 2) / 3, 4 * x * y * h / 3);
  }
});

test('Нулевая высота на границе и невозможные углы за ней', () => {
  const rad = d => d * PI / 180;
  // Знак квадрата высоты с поправкой на округление sin и cos в граничных точках.
  function signs(f, angles) {
    const values = angles.map(a => f(rad(a)));
    assert.ok(values[0] > 0 && Math.abs(values[1]) < 1e-12 && values[2] < 0, String(values));
  }
  for (const n of [3, 4, 5, 6, 12]) {
    const limit = 360 / n;
    signs(a => sin(PI / n) ** 2 - sin(a / 2) ** 2, [limit - 0.01, limit, limit + 0.01]);
  }
  signs(a => 3 - 4 * cos(a) ** 2, [30.01, 30, 29.99]);
  signs(a => 1 - cos(a) ** 2 - cos(rad(40)) ** 2, [50.01, 50, 49.99]);
  // В №531 при фиксированной высоте обращается в ноль квадрат стороны основания.
  signs(phi => 3 * tan(phi) ** 2 - 1, [30.01, 30, 29.99]);
});

test('Границы видны в разборе до раскрытия ответа. Прямой угол разрешён лишь в нужных случаях', () => {
  const solution = new Map([...at.cards, ...po.cards].map(row => [row[0], compact(row[7])]));
  function has(key, ...conditions) {
    const id = typeof key === 'number' ? 'source-main-0' + key : 'pog-ex-' + key;
    for (const c of conditions) assert.ok(solution.get(id).includes(compact(c)), id + ' — ' + c);
  }
  const acute = x => '0°<' + x + '<90°';
  has(479, acute('φ'), '30°<α<90°', '0°<β<120°');
  has(480, '0°<φ<120°');
  has(481, acute('β'), acute('α'));
  for (const k of [482, 485, 491, 529, 530, 770, 787, '5-65', '5-66', '6-48', '6-53']) has(k, acute('φ'));
  has(488, acute('φ'), acute('θ'));
  has(531, '30°<φ<90°', '60°<2φ<180°');
  has(532, 'n≥3', '0°<α<360°/n');
  has(533, 'φ₁>0°', 'φ₂>0°', 'φ₁+φ₂<180°', acute('φ₃'));
  has(534, '0°<α≤90°', acute('β'), acute('γ'));
  has(535, '90°<φ<180°', acute('θ'));
  has(541, acute('φ₁'), acute('φ₂'));
  has(542, acute('φ'), acute('θ'));
  has(548, '0°<α<180°', acute('β'), 'ρ=(asinα)/2', 'r=ρtg(β/2)');
  for (const k of [547, 552, 812, '5-43', '5-58', '6-50', '6-54', '7-46', '7-47']) has(k, acute('α'));
  for (const k of [553, '5-44']) has(k, acute('β'));
  for (const k of [771, 803, 804]) has(k, '0°<φ≤90°');
  has('5-66', '0<Q<S');
  has('6-51', '0°<α<120°');
  has('7-42', acute('α'), acute('β'), 'cos²α+cos²β<1', 'α+β>90°');
  has('7-43', 'α>0°', 'β>0°', 'α+β<180°', acute('γ'));
});

test('Усечённые пирамиды. Разность объёмов двух подобных пирамид', () => {
  formula('source-main-0491', '((m³ − n³)/24) tg φ');
  formula('pog-ex-7-46', '((a³ − b³)/6) tg α');
  formula('pog-ex-7-47', '((a³ − b³)/24) tg α');
  for (const [a, b, h] of [[6, 2, 7], [5, 4.99, 1], [2, 0.1, 3]]) {
    const H = h * a / (a - b);
    for (const [area, distance, divisor] of [[1, 1/2, 6], [sqrt(3)/4, sqrt(3)/6, 24], [1/4, 1/2, 24]]) {
      const angle = atan2(h, (a - b) * distance);
      close((a ** 3 - b ** 3) * tan(angle) / divisor, area * (a*a*H - b*b*(H-h)) / 3);
    }
  }
});

test('Ромб, сфера и наклон рёбер. Учитываем тупой угол и центр за пределами пирамиды', () => {
  formula('source-main-0548', '(πa³/6) sin³α tg³(β/2)');
  formula('pog-ex-6-54', 'a/(2 sin(2α) sin(180°/n))');
  const a = 4;
  for (const h of [0.3, 3, 9]) {
    for (const alpha of [PI/6, PI/2, 5*PI/6]) {
      const base = a*a*sin(alpha), rho = base/(2*a), beta = atan2(h, rho);
      const r = base*h/(base + 2*a*hypot(rho,h)); // 3V / Sполная
      close(PI*a**3/6 * sin(alpha)**3 * tan(beta/2)**3, 4*PI*r**3/3);
    }
    for (const n of [3,4,6,9]) {
      const rho = a/(2*sin(PI/n)), slope = atan2(h,rho);
      const z = (h*h - rho*rho)/(2*h);
      close(a/(2*sin(2*slope)*sin(PI/n)), hypot(z,rho));
    }
  }
});
