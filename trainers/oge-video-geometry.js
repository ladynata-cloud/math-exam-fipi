/* Original MathExam investigations adapted from the reviewed GeoGebra planimetry methods.
 * Pure geometry and SVG only: no storage, network, native task grading or shared-board mutation. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OgeVideoGeometryLessons = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  const GREEN = '#216342', ORANGE = '#c45d23', GREY = '#6b7280';
  const point = (x, y) => ({ x, y });
  const add = (a, b) => point(a.x + b.x, a.y + b.y);
  const sub = (a, b) => point(a.x - b.x, a.y - b.y);
  const mul = (a, k) => point(a.x * k, a.y * k);
  const mid = (a, b) => mul(add(a, b), .5);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = value => (Math.round(value * 100) / 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
  function parameter(params, key, fallback, min, max) {
    const value = params && typeof params[key] === 'number' ? params[key] : Number(params && params[key]);
    return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
  }
  function canvas(title, bounds) {
    const [xmin, xmax, ymin, ymax] = bounds;
    const scale = Math.min(416 / (xmax - xmin), 226 / (ymax - ymin));
    const ox = 240 - scale * (xmin + xmax) / 2, oy = 150 + scale * (ymin + ymax) / 2;
    const xy = p => point(ox + p.x * scale, oy - p.y * scale);
    const chunks = [];
    return {
      line(a, b, color = GREEN, dashed = false) {
        const p = xy(a), q = xy(b);
        chunks.push(`<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${color}" stroke-width="2.4"${dashed ? ' stroke-dasharray="6 5"' : ''}/>`);
      },
      polygon(points, color = GREEN) {
        chunks.push(`<polygon points="${points.map(p => { const q = xy(p); return q.x + ',' + q.y; }).join(' ')}" fill="${color}" fill-opacity="0.06" stroke="${color}" stroke-width="2.4"/>`);
      },
      circle(center, radius, color = GREEN, dashed = false) {
        const p = xy(center);
        chunks.push(`<circle cx="${p.x}" cy="${p.y}" r="${radius * scale}" fill="none" stroke="${color}" stroke-width="2.1"${dashed ? ' stroke-dasharray="6 5"' : ''}/>`);
      },
      label(p, name, dx = 9, dy = -9, color = GREEN) {
        const q = xy(p);
        chunks.push(`<circle cx="${q.x}" cy="${q.y}" r="3.5" fill="${color}"/><text x="${q.x + dx}" y="${q.y + dy}" font-family="system-ui,sans-serif" font-size="16" fill="${color}">${escape(name)}</text>`);
      },
      right(v, a, b) {
        const ua = mul(sub(a, v), 9 / (scale * distance(v, a))), ub = mul(sub(b, v), 9 / (scale * distance(v, b)));
        const p = xy(add(v, ua)), q = xy(add(add(v, ua), ub)), r = xy(add(v, ub));
        chunks.push(`<path d="M${p.x},${p.y} L${q.x},${q.y} L${r.x},${r.y}" fill="none" stroke="${ORANGE}" stroke-width="1.5"/>`);
      },
      finish(viewBox = '0 0 480 300') {
        return `<svg xmlns="http://www.w3.org/2000/svg" class="ovm-geometry" viewBox="${viewBox}" role="img" aria-label="${escape(title)}" preserveAspectRatio="xMidYMid meet"><title>${escape(title)}</title>${chunks.join('')}</svg>`;
      }
    };
  }
  const source = label => ({ label: 'GeoGebra · планиметрия · ' + label });
  function medianGeometry(params) {
    const a = parameter(params, 'a', 2, -2, 8);
    const A = point(a, 4), B = point(0, 0), C = point(6, 0), M = point(3, 0), H = point(a, 0);
    return { A, B, C, M, H, height: 4, median: distance(A, M), halfArea: 6 };
  }
  function diameterGeometry(params) {
    const angle = parameter(params, 'angle', 60, 20, 160), rad = angle * Math.PI / 180;
    return { O: point(0, 0), B: point(-3, 0), C: point(3, 0), A: point(3 * Math.cos(rad), 3 * Math.sin(rad)), radius: 3, angle };
  }
  function similarityGeometry(params) {
    const k = parameter(params, 'k', 1.5, .5, 2);
    const A = point(0, 0), B = point(4, 0), C = point(1, 3), offset = point(6, 0);
    return { A, B, C, D: offset, E: add(offset, mul(B, k)), F: add(offset, mul(C, k)), k, firstArea: 6, secondArea: 6 * k * k };
  }
  function tangentGeometry(params) {
    const d = parameter(params, 'd', 5, 3.5, 9), r = 3;
    const x = r * r / d, y = r * Math.sqrt(d * d - r * r) / d;
    return { O: point(0, 0), P: point(d, 0), A: point(x, y), B: point(x, -y), r, d, length: Math.sqrt(d * d - r * r) };
  }
  function commonCircleGeometry(params) {
    // BC=4. A stays above BC with AB,AC>4, hence both marked intersections lie on the segments.
    const x = parameter(params, 'x', 2, 1, 3);
    const A = point(x, 6), B = point(0, 0), C = point(4, 0);
    const B1 = add(C, mul(sub(A, C), 4 / distance(A, C)));
    const C1 = add(B, mul(sub(A, B), 4 / distance(A, B)));
    const M = mid(B, B1), N = mid(C, C1), O = mid(B, C);
    return { A, B, C, B1, C1, M, N, O, radius: 2 };
  }
  // Worked examples for the three written tasks. Their drawings use the same
  // length unit on both axes. A frame contains only facts already established.
  function paper(title, vertices) {
    const xs = vertices.map(p => p.x), ys = vertices.map(p => p.y);
    const width = Math.max(...xs) - Math.min(...xs), height = Math.max(...ys) - Math.min(...ys);
    const scale = Math.min(242 / width, 155 / height);
    const center = point((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2);
    const px = p => point(150 + (p.x - center.x) * scale, 110 - (p.y - center.y) * scale);
    const xy = p => [p.x.toFixed(2), p.y.toFixed(2)].join(',');
    const unit = (a, b) => mul(sub(b, a), 1 / distance(a, b));
    const direction = (o, a, n) => mul(unit(px(o), px(a)), n);
    const path = (pts, color, weight=2, dashed=false) =>
      '<polyline points="' + pts.map(xy).join(' ') + '" fill="none" stroke="' + color +
      '" stroke-width="' + weight + '"' + (dashed ? ' stroke-dasharray="5 4"' : '') + '/>';
    let body = '';
    return {
      segment(a, b, color=GREEN, weight=2, dashed=false) { body += path([px(a), px(b)], color, weight, dashed); },
      polygon(list, color=GREEN, opacity=.045) {
        body += '<polygon points="' + list.map(p => xy(px(p))).join(' ') + '" fill="' + color +
          '" fill-opacity="' + opacity + '" stroke="' + color + '" stroke-width="2"/>';
      },
      name(p, value, dx=0, dy=0, color=GREEN) {
        const a = px(p);
        const vertex = /^[A-Z]$/.test(value) ? ' data-vertex="' + value + '" data-px="' + a.x + '" data-py="' + a.y + '"' : '';
        body += '<text' + vertex + ' x="' + (a.x+dx) + '" y="' + (a.y+dy) + '" text-anchor="middle" fill="' +
          color + '" font-size="19" font-weight="650" stroke="#f7faf5" stroke-width="3" paint-order="stroke">' +
          escape(value) + '</text>';
      },
      right(o, a, b) {
        const v = px(o), r = direction(o, a, 10), s = direction(o, b, 10);
        body += path([add(v,r), add(add(v,r),s), add(v,s)], ORANGE);
      },
      angle(o, a, b, radius=24) {
        const v = px(o), r = direction(o, a, radius), s = direction(o, b, radius);
        const sweep = r.x*s.y > r.y*s.x ? 1 : 0;
        body += '<path d="M' + xy(add(v,r)) + ' A' + radius + ' ' + radius + ' 0 0 ' + sweep + ' ' +
          xy(add(v,s)) + '" fill="none" stroke="' + ORANGE + '" stroke-width="2.5"/>';
      },
      ticks(a, b, n=1, color=ORANGE, fraction=.5) {
        const v = direction(a,b,5), w = point(-v.y,v.x);
        for (let i=0;i<n;i++) {
          const c = add(px(add(a,mul(sub(b,a),fraction))), mul(v, i-(n-1)/2));
          body += path([sub(c,w),add(c,w)],color);
        }
      },
      svg() {
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 220" role="img" aria-label="' +
          escape(title) + '" stroke-linejoin="round" stroke-linecap="round"><title>' + escape(title) +
          '</title>' + body + '</svg>';
      }
    };
  }
  const BLUE = '#215b9e';
  function rhombus(frame, variant) {
    const [dh, ch] = [[5,8],[8,9],[9,6]][variant], side = dh+ch;
    const h = Math.sqrt(side*side - dh*dh);
    const D = point(0,0), H = point(dh,0), C = point(side,0), A = point(dh,h), B = point(dh+side,h);
    const d = paper(frame<0 ? 'Ромб ABCD, точка H между D и C.' :
      'Ромб ABCD. Высота AH перпендикулярна DC, H между D и C.',[A,B,C,D]);
    d.polygon([A,B,C,D]);
    if (frame >= 2) d.polygon([A,H,D],BLUE,.1);
    if (frame >= 1) {
      d.segment(A,D,BLUE,3); d.segment(D,C,BLUE,3);
      d.ticks(A,D); d.ticks(D,C,1,ORANGE,.75);
    }
    if (frame >= 3) d.segment(D,H,ORANGE,3);
    if (frame >= 5) d.polygon([A,B,C,D],GREEN,.15);
    if (frame>=0) {
      d.segment(A,H,frame>=4 ? ORANGE : GREEN,frame>=4 ? 3 : 2,frame===0);
      d.right(H,A,D);
    }
    d.name(A,'A',-5,-8); d.name(B,'B',7,-7); d.name(C,'C',6,21);
    d.name(D,'D',-7,21); d.name(H,'H',0,21);
    if (variant!==2) {
      d.name(mid(D,H),dh,0,21,BLUE); d.name(mid(H,C),ch,0,21,BLUE);
    }
    if (frame>=1 || variant===2) d.name(mid(A,D),side,-19,0,BLUE);
    if (frame>=4) d.name(mid(A,H),h,16,5,ORANGE);
    return d.svg();
  }
  function trapezoid(frame, variant) {
    const [small,big,diagonal] = [[4,9,6],[9,16,12],[8,18,12]][variant];
    const A=point(0,0),D=point(big,0);
    const B=point(big-.8*diagonal,.6*diagonal), C=point(B.x+small,B.y);
    const d=paper(frame<0 ? 'Трапеция ABCD с параллельными основаниями BC и AD.' :
      'Трапеция ABCD с параллельными основаниями BC и AD и диагональю BD.',[A,B,C,D]);
    d.polygon([A,B,C,D]);
    if (frame>=5) { d.polygon([C,B,D],BLUE,.14); d.polygon([B,D,A],GREEN,.16); }
    if (frame>=0) d.segment(B,D,GREY,2.2);
    if (frame>=1) {
      d.segment(B,C,BLUE,3); d.segment(D,A,BLUE,3);
      d.angle(B,C,D); d.angle(D,B,A);
    }
    if (frame===2 || frame===3) {
      const segments = frame===2 ? [[C,B],[B,D]] : [[B,D],[D,A]];
      segments.forEach(([p,q])=>d.segment(p,q,ORANGE,3));
    }
    d.name(A,'A',-8,21); d.name(B,'B',-9,-9); d.name(C,'C',6,-9); d.name(D,'D',8,21);
    d.name(mid(B,C),small,0,-9,BLUE); d.name(mid(A,D),big,0,21,BLUE);
    if (frame>=0) d.name(mid(B,D),variant===2 && !frame ? '?' : diagonal,-10,18,ORANGE);
    return d.svg();
  }
  function medianAndBisector(frame, variant, extension=false) {
    const [ad,be] = [[12,12],[16,16],[12,16]][variant];
    const P=point(0,0), A=point(-ad/2,0), D=point(ad/2,0), B=point(0,.75*be);
    const E=point(0,-be/4), C=point(ad,-.75*be), Q=point(ad,0);
    const d=paper(frame<0 ? 'Треугольник ABC с биссектрисой BE. Точка D — середина BC.' :
      'Медиана AD и биссектриса BE треугольника ABC пересекаются под прямым углом в точке P.' +
      (extension ? ' CQ перпендикулярен продолжению AD.' : ''),[A,B,C]);
    d.polygon([A,B,C]);
    if (frame===1 || frame===2 || frame===7) d.polygon([A,B,D],BLUE,.14);
    if (frame===3 || frame===4) {
      d.polygon([A,B,E],BLUE,.15); d.polygon([E,B,C],GREEN,.11);
    }
    if (frame===5) d.polygon([A,B,E],BLUE,.18);
    if (frame===6) {
      d.polygon([A,B,C],GREEN,.14);
      d.polygon([A,B,E],BLUE,.16);
      d.segment(A,C,ORANGE,3);
    }
    if (frame===8) d.polygon([A,B,P],BLUE,.15);
    if (frame>=9) d.polygon([A,P,E],BLUE,.18);
    if (extension) {
      d.segment(D,Q,GREY,2,true); d.segment(Q,C,BLUE,2,true); d.right(Q,A,C);
      d.name(Q,'Q',5,-8,BLUE);
    }
    d.segment(B,E,GREEN,2.4);
    d.ticks(B,D,2); d.ticks(D,C,2);
    if (frame>=0) { d.segment(A,D,BLUE,2.4); d.right(P,A,frame>=9 ? E : B); d.name(P,'P',12,-5); }
    d.angle(B,A,E,20); d.angle(B,E,C,20);
    if (frame>=2) { d.ticks(A,P,1,BLUE); d.ticks(P,D,1,BLUE); }
    if (frame===3) { d.segment(A,B,ORANGE,3); d.segment(B,D,ORANGE,3); d.segment(D,C,ORANGE,3); }
    if (frame===4) { d.segment(A,E,BLUE,3); d.segment(E,C,ORANGE,3); }
    if (frame===5) { d.segment(A,P,ORANGE,3); d.segment(B,E,ORANGE,3); }
    if (frame===7) { d.segment(B,P,ORANGE,3); d.segment(A,D,ORANGE,3); }
    d.name(A,'A',-13,4); d.name(B,'B',0,-9); d.name(C,'C',6,21);
    d.name(D,'D',13,-2); d.name(E,'E',-8,22);
    return d.svg();
  }
  const writtenCases = {
    23: {
      title:'Высота и площадь ромба', diagram:rhombus,
      problem:'В ромбе ABCD высота AH делит сторону DC на отрезки DH = 5 и HC = 8. Найди AH и площадь ромба.',
      steps:[
        { ask:'Проведи высоту из A к DC. Отметь две точки.', answer:'AH', kind:'segment', build:true,
          focus:'DH HC', hint:'Найди на DC общую точку отрезков длиной 5 и 8. К ней из A и проведи высоту.',
          traps:{AD:'Отрезок AD — сторона ромба. Найди на DC точку, к которой из A можно провести перпендикуляр.',AC:'Это диагональ ромба. Найди основание высоты между D и C.'},
          why:'Провели AH. Квадратик у H означает, что угол AHD прямой.' },
        { ask:'Какой длины сторона AD?', answer:13,
          focus:'DC', hint:'Все стороны ромба равны. Собери DC из отрезков длиной 5 и 8.',
          traps:{5:'Это DH. Найди всю сторону, добавив HC.',8:'Это HC. Не забудь прибавить DH.',3:'3 — разность частей DC. Целая сторона должна быть длиннее каждой части. Сложи обе длины.'},
          why:'Стороны ромба равны. AD = DC = DH + HC = 5 + 8 = 13.' },
        { ask:'В прямоугольном треугольнике ADH назови гипотенузу.', answer:'AD', kind:'segment',
          focus:'AH DH', hint:'Найди квадратик у H. Какая сторона треугольника ADH лежит напротив него?',
          traps:{AH:'AH образует прямой угол с DH. Это катет. Найди сторону, которая не проходит через H.',DH:'DH примыкает к прямому углу. Проверь, у какой стороны оба конца отличны от H.'},
          why:'Высота AH перпендикулярна DC. Угол AHD прямой, напротив него лежит AD.' },
        { ask:'По теореме Пифагора найди квадрат высоты AH².', answer:144,
          focus:'AD DH', hint:'Из равенства 13² = AH² + 5² вырази квадрат неизвестного катета.',
          traps:{194:'194 — сумма квадратов. AH короче гипотенузы AD, так что AH² должно быть меньше 169. Вычти квадрат DH.',105:'Отрезок HC лежит за пределами треугольника ADH. Возьми DH.',12:'Это длина AH. Возведи её в квадрат.'},
          why:'AH² = AD² − DH² = 13² − 5² = 144.' },
        { ask:'Чему равна высота AH?', answer:12,
          focus:'AH', hint:'Какое положительное число при возведении в квадрат даёт 144?',
          traps:{144:'Это квадрат высоты. Извлеки корень.', '-12':'Длина отрезка положительна. Выбери положительный корень.'},
          why:'AH = √144 = 12. Проверка даёт 5² + 12² = 13².' },
        { ask:'Найди площадь всего ромба.', answer:156,
          focus:'DC AH', hint:'Для площади параллелограмма умножь всю сторону DC на найденную высоту AH.',
          traps:{78:'Деление на два нужно для площади треугольника. Для ромба возьми произведение DC и AH целиком.',60:'60 — произведение DH и AH. Замени DH всей стороной DC.',169:'169 — квадрат стороны ромба. Вторым множителем возьми высоту к DC.'},
          why:'S = DC · AH = 13 · 12 = 156.' }
      ],
      solution:'AD = DC = 5 + 8 = 13. Так как AH ⟂ DC, по теореме Пифагора в △ADH получаем AH² = 13² − 5² = 144. Значит, AH = 12. Площадь ромба равна 13 · 12 = 156.',
      alternative:'Разность квадратов можно разложить на множители. AH² = (DC − DH)(DC + DH) = HC · (DC + DH) = 8 · 18 = 144.',
      check:'Указаны равенство сторон, прямой угол и основание, к которому проведена высота.',
      practice:[
        { prompt:'В ромбе ABCD высота AH делит DC на части DH = 8 и HC = 9. Найди площадь ромба.', ask:'Площадь ромба', answer:255,
          focus:'DH HC', hint:'Нужна сторона ромба. Как получить длину AD из отрезков DH = 8 и HC = 9?',
          traps:{15:'15 — высота. Для площади умножь её на DC.', 17:'17 — сторона. Чтобы получить второй множитель, найди AH из △ADH.',225:'225 — квадрат высоты. Извлеки корень перед умножением на основание.'},
          solution:'AD = DC = 8 + 9 = 17. Из прямоугольного △ADH получаем AH² = 17² − 8² = 225, AH = 15. Тогда S = 17 · 15 = 255.' },
        { prompt:'Площадь ромба ABCD равна 180, сторона AD равна 15. Основание высоты AH лежит между D и C. Найди HC.', ask:'Длина HC', answer:6,
          traps:{9:'9 — длина DH. Чтобы найти HC, вычти DH из DC.',12:'12 — высота AH. Получи DH по теореме Пифагора, чтобы найти оставшуюся часть DC.'},
          solution:'DC = AD = 15. Из равенства 15 · AH = 180 следует AH = 12. По теореме Пифагора DH² = 15² − 12² = 81, DH = 9. Значит, HC = 15 − 9 = 6.' }
      ]
    },
    24: {
      title:'Подобие в трапеции', diagram:trapezoid,
      problem:'В трапеции ABCD основания BC = 4 и AD = 9, диагональ BD = 6. Докажи, что △CBD и △BDA подобны.',
      steps:[
        { ask:'Построй общую сторону △CBD и △BDA. Отметь две точки.', answer:'BD', kind:'segment', build:true,
          focus:'BC AD', hint:'Найди две буквы, которые встречаются в названиях обоих треугольников.',
          traps:{AC:'Эта диагональ даёт другую пару треугольников. Сверь обозначения в условии.'},
          why:'Диагональ BD делит трапецию на два треугольника и пересекает оба основания.' },
        { ask:'Какой угол при D равен углу CBD из-за параллельности оснований?', answer:'BDA', kind:'angle',
          focus:'BD', hint:'Вдоль секущей BD перейди от B к D. Отметь угол с нижним основанием по другую сторону секущей.',
          traps:{CDA:'Секущая BD делит этот угол на две части. Возьми угол между BD и AD.',CDB:'CD — боковая сторона. Для накрест лежащих углов замени луч DC лучом нижнего основания.'},
          why:'BC ∥ AD. При секущей BD углы CBD и BDA равны как накрест лежащие.' },
        { ask:'Сопоставляем короткие стороны у равных углов. Какой стороне △BDA соответствует CB?', answer:'BD', kind:'segment',
          focus:'BD DA', hint:'Короткая сторона у B равна 4. Выбери более короткую из двух сторон угла при D, где длины 6 и 9.',
          traps:{AD:'У угла D отрезок AD длиннее BD. Сопоставь короткую CB с более короткой стороной у D.'},
          why:'Короткие стороны при равных углах — CB и BD. Проверим, что их отношение совпадёт с отношением длинных сторон.' },
        { ask:'Какой стороне △BDA соответствует длинная сторона BD треугольника CBD?', answer:'AD', kind:'segment',
          focus:'BD', hint:'BD уже сопоставлена с CB. Назови вторую сторону угла BDA.',
          traps:{BD:'Диагональ общая. В △BDA она уже в паре с CB. Найди другую сторону угла при D.'},
          why:'Вторая пара — BD и DA. Диагональ участвует в двух отношениях на разных местах.' },
        { ask:'Вычисли общее отношение меньшей стороны к соответствующей большей. Введи точную дробь.', answer:'2/3',
          focus:'CB BD DA', hint:'Сократи дробь 4/6. С тем же результатом должна сократиться дробь 6/9.',
          traps:{'3/2':'Это отношение от большего треугольника к меньшему. Поменяй числитель и знаменатель местами.',1:'1 получается при делении BD на саму себя. Поставь в числитель соответствующую сторону CB.'},
          why:'CB/BD = 4/6 = 2/3 и BD/DA = 6/9 = 2/3. Пропорциональны именно стороны, образующие равные углы.' },
        { ask:'Заверши запись в правильном порядке. Если △DBC ∼ △…, какие три буквы нужны?', answer:'ADB', kind:'ordered',
          focus:'BD', hint:'Угол при B первого треугольника соответствует углу при D второго. Буква D будет в середине.',
          traps:{BDA:'BDA подходит к порядку CBD. В условии шага порядок обратный. Начни со стороны, соответствующей DB.'},
          why:'D соответствует A, B соответствует D, C соответствует B. По двум пропорциональным сторонам и равному углу между ними △DBC ∼ △ADB.' }
      ],
      solution:'При BC ∥ AD углы CBD и BDA равны как накрест лежащие. Имеем CB/BD = 4/6 = 2/3 и BD/DA = 6/9 = 2/3. Стороны, заключающие равные углы, пропорциональны. Поэтому △CBD ∼ △BDA по двум сторонам и углу между ними.',
      alternative:'Можно проверить пропорцию без деления. Равенство CB/BD = BD/DA равносильно BD² = BC · AD, а 6² = 4 · 9. Не забудь обосновать равенство углов.',
      check:'В записи обосновано равенство углов, проверена пропорция, назван признак подобия и соблюдён порядок вершин.',
      practice:[
        { prompt:'В трапеции ABCD основания BC = 9 и AD = 16, диагональ BD = 12. Докажи подобие треугольников, на которые BD делит трапецию.', ask:'Заверши запись △DCB ∼ △…', answer:'ABD', kind:'ordered',
          focus:'BD', hint:'В записи DCB буква B стоит последней. Найди равный угол у другого конца диагонали длиной 12.',
          traps:{BDA:'В паре DCB и BDA получилось бы соответствие B и A. Проверь накрест лежащие углы при секущей BD.'},
          solution:'При BC ∥ AD углы CBD и BDA равны. Так как 12² = 9 · 16, то CB/BD = BD/DA. По двум сторонам и углу между ними △CBD ∼ △BDA, поэтому △DCB ∼ △ABD.' },
        { prompt:'В трапеции ABCD основания BC = 8 и AD = 18. При какой длине BD верно △CBD ∼ △BDA? Докажи необходимость и достаточность.', ask:'Длина BD', answer:12,
          traps:{144:'144 — квадрат длины BD. Извлеки положительный корень.',13:'13 — полусумма оснований. Проверь произведение BC · AD.'},
          solution:'Если △CBD ∼ △BDA, то CB/BD = BD/DA. Поэтому BD² = 8 · 18 = 144, BD = 12. Обратно, при BD = 12 пропорция верна. Углы CBD и BDA равны при BC ∥ AD. По двум сторонам и углу между ними треугольники подобны.' }
      ]
    },
    25: {
      title:'Медиана и биссектриса', diagram:medianAndBisector,
      problem:'В △ABC медиана AD и биссектриса BE пересекаются под прямым углом в точке P. AD = BE = 12. Найди все три стороны.',
      steps:[
        { ask:'Биссектриса BE уже есть. Построй медиану к BC, отметив две точки.', answer:'AD', kind:'segment', build:true,
          focus:'BD DC', hint:'Найди на BC середину по одинаковым засечкам. Соедини её с противоположной вершиной.',
          traps:{AE:'На стороне AC нет отметок равенства. Найди середину стороны BC.'},
          why:'На BC отмечена середина D. Проводим AD и отмечаем точку P, где AD ⟂ BE по условию.' },
        { ask:'В каком треугольнике BP одновременно высота и биссектриса?', answer:'ABD', kind:'triangle',
          focus:'BA BC', hint:'Проследи лучи угла ABC до пересечения с прямой AD. Эти точки вместе с B задают нужный треугольник.',
          traps:{ABC:'В △ABC высота из B должна быть перпендикулярна AC. Проверь, к какой прямой отмечен прямой угол у P.'},
          why:'D лежит на BC, поэтому BP делит угол ABD пополам. Так как BP ⟂ AD, это ещё и высота △ABD.' },
        { ask:'Найди AP, используя равенство прямоугольных треугольников ABP и DBP.', answer:6,
          focus:'AD', hint:'В равных треугольниках AP = PD. Раздели длину AD = 12 на равные части.',
          traps:{12:'12 — весь отрезок AD. Если бы AP = 12, какая длина осталась бы для равного ему PD?'},
          why:'△ABP и △DBP равны по катету BP и прилежащему острому углу. Значит, AB = BD, а AP = PD = 6.' },
        { ask:'Во сколько раз BC длиннее AB?', answer:2,
          focus:'BD DC', hint:'Медиана AD делит BC пополам. Подставь вместо BD равную ему сторону AB.',
          traps:{1:'1 означает, что AB = BC, но AB = BD. Сколько таких частей помещается в BC?'},
          why:'Из AB = BD и BD = DC получаем BC = 2 · AB.' },
        { ask:'По теореме о биссектрисе найди отношение EC к AE.', answer:2,
          focus:'BE', hint:'По теореме о биссектрисе EC/AE = BC/AB. Подставь отношение, найденное на предыдущем шаге.',
          traps:{'1/2':'Получилось AE/EC. Переверни дробь, чтобы числителем стал EC.'},
          why:'По теореме о биссектрисе EC/AE = BC/AB = 2. Отсюда AC = 3 · AE.' },
        { ask:'Найди площадь △ABE. Возьми за основание BE.', answer:36,
          focus:'BE', hint:'Основание BE равно 12. Найди на AD высоту именно из A к BE.',
          traps:{72:'Высота к BE равна AP. 72 — произведение BE и AP. Для площади треугольника возьми его половину.'},
          why:'AP ⟂ BE, поэтому S(ABE) = BE · AP : 2 = 12 · 6 : 2 = 36.' },
        { ask:'Известно, что AC = 3 · AE. Найди площадь △ABC.', answer:108,
          focus:'AE EC', hint:'У △ABC и △ABE общая высота из B к прямой AC. Увеличь площадь 36 во столько же раз, во сколько AC длиннее AE.',
          traps:{72:'72 — площадь △EBC, ведь EC вдвое больше AE. Для всего треугольника прибавь площадь △ABE.',324:'324 получится при умножении на 3². Здесь меняется только основание. Умножь площадь на отношение оснований.'},
          why:'При общей высоте площади относятся как основания. Значит, S(ABC) = 3 · S(ABE) = 108.' },
        { ask:'Медиана делит площадь △ABC пополам. Найди BP по площади △ABD.', answer:9,
          focus:'AD', hint:'Площадь △ABD — половина 108. Вырази высоту BP из равенства S(ABD) = 12 · BP : 2.',
          traps:{18:'Это высота для всей площади 108 при основании AD. Возьми только площадь △ABD.', '4.5':'4,5 — результат деления площади на AD. Перед делением удвой площадь.'},
          why:'Поскольку BD = DC и высота к BC общая, S(ABD) = 108 : 2 = 54. Из AD · BP : 2 = 54 получаем BP = 9. Тогда PE = BE − BP = 3.' },
        { ask:'Найди AB² в прямоугольном △ABP.', answer:117,
          focus:'AP BP', hint:'AB — гипотенуза. Сложи квадраты катетов AP = 6 и BP = 9.',
          traps:{45:'45 — разность квадратов. Гипотенуза длиннее BP, поэтому проверь, больше ли AB², чем 81.'},
          why:'AB² = 6² + 9² = 117. Значит, AB = 3√13 и BC = 2 · AB = 6√13.' },
        { ask:'В △APE найди AE². Учитывая AC = 3 · AE, введи AC².', answer:405,
          focus:'AP PE', hint:'Для начала найди квадрат гипотенузы AE по катетам AP = 6 и PE = 3.',
          traps:{'9':'Это только множитель 3². Умножь его на AE².',45:'Это AE². Умножь на квадрат отношения AC к AE.',135:'135 — произведение AE² и 3. Коэффициент 3 тоже возведи в квадрат.'},
          why:'AE² = 6² + 3² = 45. Тогда AC² = 9 · 45 = 405 и AC = 9√5.' }
      ],
      solution:'BP — биссектриса и высота △ABD, поэтому AB = BD и AP = PD = 6. Так как AD — медиана, BC = 2 · AB. По теореме о биссектрисе AC = 3 · AE. Из общей высоты к AC получаем S(ABC) = 3 · S(ABE) = 3 · 12 · 6 : 2 = 108. Тогда S(ABD) = 54 = 12 · BP : 2. Значит, BP = 9, PE = 3. По теореме Пифагора AB² = 6² + 9², AE² = 6² + 3². Отсюда AB = 3√13, BC = 6√13, AC = 9√5.',
      alternative:'Можно обойтись без площадей. Продолжи AD за точку D и проведи из C перпендикуляр CQ к этой прямой. Прямоугольные △BPD и △CQD равны по гипотенузам BD = DC и вертикальным углам при D. Тогда DQ = PD, CQ = BP. У △APE и △AQC по прямому углу и общий угол при A. Они подобны, поэтому PE/CQ = AP/AQ = 1/3. Значит, BP = 3 · PE. Их сумма равна 12, поэтому BP = 9.',
      check:'Обоснованы равенство AB = BD, деление AD пополам и способ найти BP. Каждая сторона записана точно, с корнем.',
      practice:[
        { prompt:'В △ABC медиана AD и биссектриса BE перпендикулярны. AD = BE = 16. Найди площадь △ABC.', ask:'Площадь △ABC', answer:192,
          focus:'AD', hint:'Начни с △ABE. Какую часть AD = 16 надо взять за высоту к BE?',
          traps:{64:'Это площадь △ABE. Сравни основания AE и AC.',128:'128 получилось бы при умножении AD на BE и делении пополам. Найди высоту △ABE к BE. Весь AD в этот треугольник не входит.'},
          solution:'Пусть P — точка пересечения. В △ABD биссектриса BP является высотой, поэтому AP = 8 и AB = BD. Медиана даёт BC = 2 · AB. По теореме о биссектрисе AC = 3 · AE. При общей высоте к AC получаем S(ABC) = 3 · S(ABE) = 3 · 16 · 8 : 2 = 192.' },
        { prompt:'В △ABC медиана AD и биссектриса BE перпендикулярны. Теперь AD = 12, BE = 16. Найди точную длину AC. Введи квадрат этой длины.', ask:'Квадрат длины AC', answer:468,
          traps:{52:'52 — квадрат длины AE. Умножь его на квадрат отношения AC к AE.',405:'405 было в примере с равными отрезками. Теперь BE = 16. Пересчитай площадь △ABE при прежней высоте AP.'},
          solution:'Обозначим точку пересечения через P. Из равенства прямоугольных △ABP и △DBP по катету BP и острому углу при B следует AP = 6 и AB = BD. Тогда BC = 2 · AB и по теореме о биссектрисе AC = 3 · AE. Используя общую высоту к AC, получаем S(ABC) = 3 · 16 · 6 : 2 = 144. Из S(ABD) = 72 имеем BP = 12, PE = 4. Поэтому AC² = 9(6² + 4²) = 468, AC = 6√13.' }
      ]
    }
  };
  const lessons = [
    {
      id: 'median-height', title: 'Медиана и высота: что сохраняется?', tasks: [15, 19],
      goal: 'Различи середину стороны и основание перпендикуляра, в том числе вне треугольника.',
      source: source('высота, медиана и точные зависимости'),
      controls: [{ key: 'a', label: 'Положение вершины A над прямой BC', min: -2, max: 8, step: .5, value: 2 }],
      predict: { question: 'Если A переместить влево от B, где окажется основание высоты к BC?', choices: ['Всегда внутри отрезка BC', 'На продолжении BC за B', 'В середине BC'], answer: 1, explain: 'Высоту проводят к прямой, содержащей сторону. У тупоугольного треугольника её основание может лежать на продолжении.' },
      reason: { question: 'Почему медиана AM делит площадь треугольника пополам при любом положении A?', choices: ['Любая медиана перпендикулярна стороне', 'BM = MC, а высота к одной прямой BC общая', 'AM всегда равна AH'], answer: 1, explain: 'Треугольники ABM и AMC имеют равные основания BM и MC и одну высоту. Поэтому их площади равны; прямой угол у медианы не требуется.' },
      geometry: medianGeometry,
      render(params) {
        const g = medianGeometry(params), d = canvas('Треугольник ABC, медиана AM и высота AH к прямой BC', [-2.8, 8.8, -.9, 5]);
        d.line(point(-2.5, 0), point(8.5, 0), GREY, true); d.polygon([g.A, g.B, g.C]); d.line(g.A, g.M, GREEN); d.line(g.A, g.H, ORANGE);
        d.right(g.H, g.A, point(g.H.x + 1, 0));
        d.label(g.A, 'A', 8, -12); d.label(g.B, g.H.x === 0 ? 'B=H' : 'B', -21, 24); d.label(g.C, g.H.x === 6 ? 'C=H' : 'C', 8, 24);
        d.label(g.M, g.H.x === 3 ? 'M=H' : 'M', -9, 24);
        if (![0, 3, 6].includes(g.H.x)) d.label(g.H, 'H', -9, -10, ORANGE);
        return { svg: d.finish(), readout: `BC = 6; BM = MC = 3. AH = 4; AM ≈ ${num(g.median)}. Площадь ABM = площадь AMC = 6. ${g.H.x < 0 || g.H.x > 6 ? 'H лежит на продолжении стороны.' : 'H лежит на стороне BC.'}` };
      },
      practices: [
        { prompt: 'В треугольнике ABC сторона BC = 10, высота к прямой BC равна 6. M — середина BC. Найди площадь ABM.', answer: 15, hint: 'Возьми основание BM, равное половине BC, и общую высоту.', solution: 'BM = 5; S(ABM) = 5 · 6 / 2 = 15.' },
        { prompt: 'В треугольнике ABC BC = 14, высота к прямой BC равна 4. M — середина BC. Найди площадь AMC.', answer: 14, hint: 'MC — половина BC. Высота к прямой не меняется.', solution: 'MC = 7; S(AMC) = 7 · 4 / 2 = 14.' },
        { prompt: 'В тупоугольном треугольнике ABC BC = 8, высота AH к прямой BC равна 9, H лежит за B. M — середина BC. Найди площадь ABM.', answer: 18, hint: 'Внешняя высота тоже используется в формуле площади.', solution: 'BM = 4; S(ABM) = 4 · 9 / 2 = 18.' }
      ]
    },
    {
      id: 'diameter-angle', title: 'Диаметр и прямой угол', tasks: [16, 19],
      goal: 'Проверь, что угол, опирающийся на диаметр, сохраняется при движении точки по окружности.',
      source: source('вписанный угол и диаметр'),
      controls: [{ key: 'angle', label: 'Положение A на верхней полуокружности, градусы', min: 20, max: 160, step: 10, value: 60 }],
      predict: { question: 'B и C — концы диаметра. A движется по верхней полуокружности, не попадая в B и C. Как меняется угол BAC?', choices: ['Остаётся равным 90°', 'Равен половине текущего угла ABC', 'Растёт вместе с перемещением A'], answer: 0, explain: 'Угол BAC опирается на полуокружность. Половина дуги 180° равна 90°.' },
      reason: { question: 'Какое условие гарантирует прямой угол BAC?', choices: ['A выглядит высокой на рисунке', 'BC — диаметр, а A лежит на окружности и отличается от B и C', 'AB и AC должны быть равны'], answer: 1, explain: 'Равенство катетов не требуется. Важно, что вписанный угол опирается на диаметр; в концах диаметра треугольник вырождается.' },
      geometry: diameterGeometry,
      render(params) {
        const g = diameterGeometry(params), d = canvas('A на окружности; угол BAC опирается на диаметр BC', [-3.8, 3.8, -3.8, 3.8]);
        d.circle(g.O, 3); d.polygon([g.A, g.B, g.C]); d.line(g.O, g.A, GREY, true); d.right(g.A, g.B, g.C);
        d.label(g.A, 'A', g.A.x > 0 ? 8 : -21, -10); d.label(g.B, 'B', -20, 22); d.label(g.C, 'C', 8, 22); d.label(g.O, 'O', -7, 22);
        return { svg: d.finish(), readout: `BC = 6; ∠BAC = 90°. AB ≈ ${num(distance(g.A, g.B))}; AC ≈ ${num(distance(g.A, g.C))}. AB² + AC² = BC² = 36.` };
      },
      practices: [
        { prompt: 'BC — диаметр окружности, BC = 10. A лежит на окружности и отличается от B и C. AB = 6. Найди AC.', answer: 8, hint: 'Сначала обоснуй прямой угол при A, затем примени теорему Пифагора.', solution: '∠BAC = 90°; AC² = 10² − 6² = 64; AC = 8.' },
        { prompt: 'BC — диаметр окружности, BC = 13. A лежит на окружности и отличается от B и C. AB = 5. Найди AC.', answer: 12, hint: 'Диаметр BC — гипотенуза треугольника ABC.', solution: '∠BAC = 90°; AC² = 13² − 5² = 144; AC = 12.' },
        { prompt: 'BC — диаметр окружности, BC = 17. A лежит на окружности и отличается от B и C. AB = 8. Найди AC.', answer: 15, hint: 'Угол при A опирается на диаметр.', solution: '∠BAC = 90°; AC² = 17² − 8² = 225; AC = 15.' }
      ]
    },
    {
      id: 'similarity-area', title: 'Подобие: длины и площади', tasks: [17, 23],
      goal: 'Отдели коэффициент подобия k от отношения площадей k².',
      source: source('зависимые построения и изменение масштаба'),
      controls: [{ key: 'k', label: 'Коэффициент подобия второго треугольника k', min: .5, max: 2, step: .25, value: 1.5 }],
      predict: { question: 'Все стороны второго треугольника в 2 раза больше соответствующих сторон первого. Во сколько раз больше площадь?', choices: ['В 2 раза', 'В 4 раза', 'В 8 раз'], answer: 1, explain: 'И основание, и высота увеличиваются вдвое: площадь умножается на 2 · 2.' },
      reason: { question: 'Почему при подобии площадь умножается на k²?', choices: ['Меняется только основание', 'Основание и соответствующая высота умножаются на k', 'Площадь всегда равна периметру'], answer: 1, explain: 'S = ah/2. После подобия S′ = (ka)(kh)/2 = k²S. Это верно и при 0 < k < 1.' },
      geometry: similarityGeometry,
      render(params) {
        const g = similarityGeometry(params), d = canvas('Подобные треугольники ABC и DEF с коэффициентом k', [-.7, 14.8, -.8, 6.8]);
        d.polygon([g.A, g.B, g.C]); d.polygon([g.D, g.E, g.F], ORANGE);
        for (const [p, name, color, dx, dy] of [[g.A, 'A', GREEN, -15, 21], [g.B, 'B', GREEN, 3, 21], [g.C, 'C', GREEN, -6, -9], [g.D, 'D', ORANGE, -15, 21], [g.E, 'E', ORANGE, 3, 21], [g.F, 'F', ORANGE, -6, -9]]) d.label(p, name, dx, dy, color);
        return { svg: d.finish(), readout: `k = ${num(g.k)}. AB = 4; DE = ${num(4 * g.k)}. S(ABC) = 6; S(DEF) = ${num(g.secondArea)}. Отношение площадей = ${num(g.k * g.k)}.` };
      },
      practices: [
        { prompt: 'Треугольники ABC и DEF подобны, AB соответствует DE. AB = 4, DE = 10, площадь ABC равна 8. Найди площадь DEF.', answer: 50, hint: 'Сначала найди DE/AB, затем возведи отношение в квадрат.', solution: 'k = 10/4 = 2,5; S(DEF) = 8 · 2,5² = 50.' },
        { prompt: 'Два параллелограмма подобны. Сторона второго в 3 раза больше соответствующей стороны первого. Площадь первого равна 7. Найди площадь второго.', answer: 63, hint: 'Площади подобных фигур относятся как квадраты соответствующих длин.', solution: 'Отношение площадей 3² = 9; S₂ = 7 · 9 = 63.' },
        { prompt: 'Треугольники ABC и DEF подобны, AB соответствует DE. AB = 12, DE = 6, площадь ABC равна 20. Найди площадь DEF.', answer: 5, hint: 'Второй треугольник уменьшен: k = 1/2.', solution: 'S(DEF) = 20 · (1/2)² = 5.' }
      ]
    },
    {
      id: 'equal-tangents', title: 'Две касательные из одной точки', tasks: [16, 23],
      goal: 'Увидь перпендикулярные радиусы и объясни равенство касательных через прямоугольные треугольники.',
      source: source('касательные и сохранение точных связей'),
      controls: [{ key: 'd', label: 'Расстояние OP до внешней точки', min: 3.5, max: 9, step: .5, value: 5 }],
      predict: { question: 'Из внешней точки P проведены касательные PA и PB. Если отодвинуть P от окружности, что сохранится?', choices: ['PA = PB и прямые углы OAP, OBP', 'Длина PA останется прежней', 'Радиус OA станет равен OP'], answer: 0, explain: 'Точки касания перемещаются, а радиус к точке касания остаётся перпендикулярен касательной. Отрезки касательных из одной точки равны.' },
      reason: { question: 'Почему PA = PB?', choices: ['Рисунок симметричен на экране — этого достаточно', 'Прямоугольные треугольники OAP и OBP равны по общей гипотенузе OP и равным радиусам OA, OB', 'Все отрезки вне окружности равны'], answer: 1, explain: 'Из равенства прямоугольных треугольников следует равенство соответствующих катетов PA и PB. Это обоснование, а не измерение картинки.' },
      geometry: tangentGeometry,
      render(params) {
        const g = tangentGeometry(params), d = canvas('Две касательные PA, PB к окружности с центром O', [-3.8, 10, -3.8, 3.8]);
        d.circle(g.O, g.r); d.line(g.P, g.A, ORANGE); d.line(g.P, g.B, ORANGE); d.line(g.O, g.A); d.line(g.O, g.B); d.line(g.O, g.P, GREY, true);
        d.right(g.A, g.O, g.P); d.right(g.B, g.O, g.P);
        d.label(g.O, 'O', -19, 19); d.label(g.P, 'P', 10, 5, ORANGE); d.label(g.A, 'A', -10, -12); d.label(g.B, 'B', -10, 25);
        return { svg: d.finish(), readout: `OA = OB = 3; OP = ${num(g.d)}. ∠OAP = ∠OBP = 90°. PA = PB ≈ ${num(g.length)}; PA² = OP² − 9.` };
      },
      practices: [
        { prompt: 'Из точки P проведена касательная PA к окружности с центром O. Радиус OA = 5, OP = 13. Найди PA.', answer: 12, hint: 'Радиус к точке касания перпендикулярен касательной.', solution: 'Треугольник OAP прямоугольный; PA² = 13² − 5² = 144; PA = 12.' },
        { prompt: 'Из P проведены касательные PA и PB к окружности с центром O. OP = 10, радиус равен 6. Найди сумму PA + PB.', answer: 16, hint: 'Найди одну касательную по Пифагору и используй PA = PB.', solution: 'PA = √(10² − 6²) = 8; PB = 8; PA + PB = 16.', proof: 'OA ⟂ PA и OB ⟂ PB. Прямоугольные треугольники OAP и OBP равны по общей гипотенузе OP и равным катетам OA = OB, поэтому PA = PB.' },
        { prompt: 'Из P проведена касательная PA к окружности радиуса 8 с центром O. OP = 17. Найди PA.', answer: 15, hint: 'OP — гипотенуза, радиус — один катет.', solution: 'PA² = 17² − 8² = 225; PA = 15.' }
      ]
    },
    {
      id: 'midpoints-common-circle', title: 'Найти общую окружность', tasks: [24, 25],
      goal: 'Из равных сторон получи прямые углы и общую окружность.',
      source: source('урок 8 · равные отрезки, середины и окружность'),
      controls: [{ key: 'x', label: 'Положение A при сохранении BC = CB₁ = BC₁', min: 1, max: 3, step: .25, value: 2 }],
      predict: { question: 'B₁ лежит на AC, C₁ — на AB; BC = CB₁ = BC₁. M и N — середины BB₁ и CC₁. На какой окружности могут лежать B, M, N, C?', choices: ['С диаметром BC', 'С центром A', 'С диаметром BB₁'], answer: 0, explain: 'В равнобедренном CBB₁ медиана CM является высотой; аналогично BN ⟂ CC₁. Получаются прямые углы BMC и BNC.' },
      reason: { question: 'Какой шаг превращает наблюдение в доказательство?', choices: ['Достаточно проверить рисунок в трёх положениях', 'CB = CB₁ и M — середина BB₁ ⇒ CM ⟂ BB₁; BC = BC₁ и N — середина CC₁ ⇒ BN ⟂ CC₁', 'Любые середины отрезков лежат на одной окружности'], answer: 1, explain: 'Углы BMC и BNC прямые. По обратному свойству угла, опирающегося на диаметр, M и N лежат на окружности с диаметром BC. Вместе с B и C они принадлежат одной окружности.' },
      geometry: commonCircleGeometry,
      preview(params) {
        const g = commonCircleGeometry(params), d = canvas('Условие: треугольник ABC, равные отрезки BC, CB₁, BC₁ и середины M, N', [-1, 5, -.8, 6.9]);
        d.polygon([g.A, g.B, g.C]);
        d.line(g.B, g.C, ORANGE); d.line(g.C, g.B1, ORANGE); d.line(g.B, g.C1, ORANGE);
        d.line(g.B, g.B1, GREY, true); d.line(g.C, g.C1, GREY, true);
        // Equal-length marks encode only the given BC = CB₁ = BC₁.
        for (const [a, b] of [[g.B, g.C], [g.C, g.B1], [g.B, g.C1]]) {
          const center = mid(a, b), v = sub(b, a), n = mul(point(-v.y, v.x), .11 / distance(a, b));
          d.line(sub(center, n), add(center, n), ORANGE);
        }
        d.label(g.A, 'A', -6, -12); d.label(g.B, 'B', -21, 24); d.label(g.C, 'C', 10, 24);
        d.label(g.B1, 'B₁', 12, -7); d.label(g.C1, 'C₁', -34, -7);
        d.label(g.M, 'M', -28, 3, GREY); d.label(g.N, 'N', 12, 3, GREY);
        return { svg: d.finish('130 0 220 300'), readout: 'BC = CB₁ = BC₁. B₁ ∈ AC, C₁ ∈ AB. M и N — середины BB₁ и CC₁.' };
      },
      render(params) {
        const g = commonCircleGeometry(params), d = canvas('B, M, N и C лежат на окружности с диаметром BC', [-1, 5, -2.7, 6.9]);
        d.circle(g.O, g.radius, ORANGE); d.polygon([g.A, g.B, g.C]); d.line(g.B, g.B1); d.line(g.C, g.C1); d.line(g.C, g.M, GREY, true); d.line(g.B, g.N, GREY, true);
        d.right(g.M, g.B, g.C); d.right(g.N, g.B, g.C);
        d.label(g.A, 'A', -6, -12); d.label(g.B, 'B', -21, 21); d.label(g.C, 'C', 10, 21);
        d.label(g.B1, 'B₁', 11, -7); d.label(g.C1, 'C₁', -29, -7); d.label(g.M, 'M', -26, 3, ORANGE); d.label(g.N, 'N', 11, 3, ORANGE);
        return { svg: d.finish('130 0 220 300'), readout: 'BC = CB₁ = BC₁ = 4; M и N — середины BB₁ и CC₁. ∠BMC = ∠BNC = 90° ⇒ диаметр BC, радиус 2.' };
      },
      practices: [
        { prompt: 'В невырожденном треугольнике ABC точки B₁ и C₁ лежат соответственно на AC и AB; BC = CB₁ = BC₁ = 10. M и N — середины BB₁ и CC₁. Докажи, что B, M, N, C лежат на одной окружности, и найди её радиус. В поле ответа введи радиус.', answer: 5, hint: 'В равнобедренных CBB₁ и BCC₁ медианы CM и BN являются высотами.', solution: '∠BMC = ∠BNC = 90°; общая окружность имеет диаметр BC = 10, поэтому R = 5.', proof: 'CB = CB₁, поэтому в равнобедренном CBB₁ медиана CM перпендикулярна BB₁. Аналогично из BC = BC₁ следует BN ⟂ CC₁. Значит, ∠BMC = ∠BNC = 90°, и M,N лежат на окружности с диаметром BC. Её радиус равен BC/2 = 5.' },
        { prompt: 'В невырожденном треугольнике ABC точки B₁ ∈ AC и C₁ ∈ AB, BC = CB₁ = BC₁ = 14. M и N — середины BB₁ и CC₁. Обоснуй существование общей окружности B,M,N,C и найди её радиус.', answer: 7, hint: 'Достаточно получить два прямых угла, опирающихся на BC.', solution: 'CM ⟂ BB₁ и BN ⟂ CC₁; диаметр общей окружности BC = 14; R = 7.', proof: 'В CBB₁ и BCC₁ равные стороны сходятся соответственно в C и B. Медианы CM и BN поэтому являются высотами. Прямые углы BMC и BNC дают одну окружность с диаметром BC; R = 14/2 = 7.' },
        { prompt: 'В невырожденном треугольнике ABC точка B₁ лежит на AC, а C₁ — на AB; BC = CB₁ = BC₁ = 9. M,N — середины BB₁,CC₁. Докажи принадлежность B,M,N,C одной окружности и найди её радиус.', answer: 4.5, hint: 'Обоснуй, что CM и BN — высоты, затем найди диаметр.', solution: '∠BMC = ∠BNC = 90°; диаметр BC = 9; R = 4,5.', proof: 'Из CB = CB₁ и середины M получаем CM ⟂ BB₁. Из BC = BC₁ и середины N получаем BN ⟂ CC₁. Поэтому M и N лежат на окружности с диаметром BC, как и B,C. Радиус равен 9/2.' }
      ]
    }
  ];
  return Object.defineProperty(lessons, 'writtenCases', {value:writtenCases});
});
