(function () {
  'use strict';

  if (typeof Path2D !== 'function') return;

  // All positions are in the chart's 1040 × 496 coordinates. The atlas stays
  // stationary underneath. Only the water, moving creatures and light are painted.
  const turn = Math.PI * 2;
  const cycle = value => value - Math.floor(value);

  function ease(from, to, value) {
    const part = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return part * part * (3 - 2 * part);
  }

  function ramp(ctx, x, y, endX, endY, ...colors) {
    const gradient = ctx.createLinearGradient(x, y, endX, endY);
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    return gradient;
  }

  function fill(ctx, shape, color) {
    ctx.fillStyle = color;
    ctx.fill(shape);
  }

  function stroke(ctx, shape, color, width) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke(shape);
  }

  function glow(ctx, x, y, radius, color, opacity) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color + '00');
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = alpha;
  }

  function dot(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, turn);
    ctx.fill();
  }

  const sparkle = new Path2D('M-1 0 Q0 -.04 0 -.66 Q.04 0 1 0 Q0 .04 0 .66 Q-.04 0 -1 0');
  function glint(ctx, x, y, radius, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    fill(ctx, sparkle, color);
    ctx.restore();
  }

  // Breakers along the painted horizon. Spray follows short ballistic arcs off the crests.
  const crests = [[264, 30, 32], [365, 31, 45], [465, 18, 63], [579, 29, 28],
    [735, 19, 44], [820, 18, 31], [914, 9, 42], [1018, 5, 27]];
  const shafts = [[107, 42, 108, 126, 10], [143, 61, 178, 196, 9], [184, 38, 271, 186, 17],
    [218, 36, 374, 261, 22], [268, 72, 421, 276, 9], [367, 112, 471, 259, 14],
    [522, 100, 602, 251, 10], [619, 74, 723, 237, 20]];
  function surface(ctx, time, compact) {
    glow(ctx, 108, 25, 46, '#fff6a5', .18 + .09 * Math.sin(time * 1.4));
    for (const [x, y, endX, endY, width] of shafts) {
      if (compact && width < 10) continue;
      const sway = Math.sin(time * .73 + x) * 8;
      const pulse = .06 + .034 * Math.sin(time * 1.13 + x);
      ctx.save();
      ctx.transform(width, 0, (endX - x + sway) / 2, (endY - y) / 2,
        (endX + x + sway) / 2, (endY + y) / 2);
      const color = x < 200 ? '#ffffb4' : '#86faff';
      glow(ctx, 0, 0, 1, color, pulse);
      if (!compact) {
        ctx.scale(.21, .93);
        glow(ctx, .5 * sway, -.05, 1, color, pulse * 1.4);
      }
      ctx.restore();
    }
    ctx.save();
    for (let i = 0; i < (compact ? 13 : 26); i++) {
      const crest = cycle(time * .48 + i * .618);
      const x = 105 + (i * 13 % 41 - 19) * (.45 + crest) + 4 * Math.sin(time * 2 + i);
      const y = 34 + i * 11 % 34 + crest * 3;
      ctx.globalAlpha = Math.sin(crest * Math.PI) * (y > 51 && x > 101 ? .12 : .71);
      glint(ctx, x, y, 2 + i % 6, '#fffeda');
    }
    for (const [x, y, size] of crests) {
      const wave = time * 2.25 + x;
      const shift = 5 * Math.sin(wave);
      const foam = new Path2D();
      for (let i = -10; i <= 10; i++) {
        const dx = size * i / 10;
        const level = y + Math.abs(dx) * .16 + Math.sin(i * .71 + wave) + .6 * Math.sin(i * 4 - wave);
        foam.lineTo(x + dx + shift, level);
      }
      ctx.globalAlpha = .5 + .18 * Math.sin(wave);
      stroke(ctx, foam, ramp(ctx, x - size, 0, x + size, 0, '#afffff00', '#effffb', '#afffff00'), 1.35);
      for (let i = 0; i < (compact ? 4 : 8); i++) {
        const age = cycle(wave * .55 + i * .618);
        const dx = size * .051 * (i - 3) - 13 * age;
        ctx.globalAlpha = Math.sin(age * Math.PI) * .72;
        dot(ctx, x + shift + dx, y + Math.abs(dx) * .16 - (14 + i * 2.1) * age * (1 - age),
          .46 + i % 3 * .18, '#e1ffff');
      }
    }
    ctx.restore();
  }

  // A free vortex viewed from below. Each filament tightens and accelerates towards the eye.
  function whirlpool(ctx, time, compact) {
    ctx.save();
    ctx.translate(500, 86);
    ctx.rotate(-.073);
    glow(ctx, 0, 0, 32, '#4ffefd', .27 + .13 * Math.sin(time * 1.7));
    for (let i = 0; i < (compact ? 46 : 78); i++) {
      const age = cycle(time * (.084 + i % 3 * .007) + i * .618);
      const angle = i * i * 3.113 + i * .487 + age * 9.8 + 1.69 / (1.16 - age);
      const r = 192 * (1 - age) + 4;
      const tail = .08 + (i % 7) * .071 + .26 * age;
      const thread = new Path2D();
      let x, y;
      for (let step = 5; step >= 0; step--) {
        const part = step / 5;
        const a = angle - part * tail;
        const radius = r + part * (3 + 12 * tail) + Math.sin(a * 4 + age * 9) * 2;
        x = Math.cos(a) * radius;
        y = Math.sin(a) * radius * .304 + Math.sin(i + part * 7) * .52;
        thread.lineTo(x, y);
      }
      ctx.globalAlpha = Math.sin(age * Math.PI) * (.33 + .41 * ease(-38, -17, y));
      if (i % 3 === 0) stroke(ctx, thread, '#76fffc4f', 5);
      stroke(ctx, thread, i % 3 ? '#a1fffeb8' : '#e5ffffe5', .68 + i % 4 * .26);
      dot(ctx, x, y, .54 + i % 3 * .29, '#eaffff');
    }
    ctx.restore();
  }

  // Light concentrates where neighbouring refracted rays fold over one another.
  // Project a patch of four crossing waves and trace the zeroes of its Jacobian.
  const waves = [[2.26, .8, .165, .73], [-1.33, 2.43, .127, -.87],
    [2.1, -2.2, .095, .47], [-.46, -2, .17, .92]];
  function causticField() {
    const side = 31;
    const center = (side - 1) / 2;
    const px = new Float32Array(side * side);
    const py = new Float32Array(side * side);
    const area = new Float32Array(side * side);
    const edges = [0, 1, side + 1, side, 0];
    return function caustics(ctx, time) {
      for (let i = 0; i < px.length; i++) {
        const x = (i % side - center) * .32;
        const y = (Math.floor(i / side) - center) * .32;
        let dx = 0, dy = 0, xx = 1, yy = 1, xy = 0;
        for (let j = 0; j < waves.length; j++) {
          const [u, v, amplitude, speed] = waves[j];
          const phase = x * u + y * v + time * speed;
          const slope = amplitude * Math.sin(phase);
          const curve = amplitude * Math.cos(phase);
          dx += u * slope;
          dy += v * slope;
          xx += u * u * curve;
          yy += v * v * curve;
          xy += u * v * curve;
        }
        px[i] = x + dx;
        py[i] = y + dy;
        area[i] = xx * yy - xy * xy;
      }
      const fold = new Path2D();
      for (let i = 0; i < px.length - side; i++) {
        if (i % side === side - 1) continue;
        let start = true;
        for (let edge = 0; edge < 4; edge++) {
          const a = i + edges[edge], b = i + edges[edge + 1];
          if ((area[a] < 0) === (area[b] < 0)) continue;
          const f = area[a] / (area[a] - area[b]);
          const x = px[a] + f * (px[b] - px[a]);
          const y = py[a] + f * (py[b] - py[a]);
          if (start) fold.moveTo(x, y);
          else fold.lineTo(x, y);
          start = !start;
        }
      }
      const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 4.4);
      light.addColorStop(0, '#c7fff2eb');
      light.addColorStop(.56, '#91fff994');
      light.addColorStop(1, '#82ffff00');
      ctx.save();
      ctx.lineCap = 'butt';
      for (const [x, y, sx, sy, tilt, phase] of [
        [144, 176, 23, 8, .25, .3], [206, 415, 26, 9, .28, 2.2],
        [683, 265, 26, 10, -.08, 1.2], [586, 391, 22, 8, .17, 3.5]
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);
        ctx.scale(sx, sy);
        ctx.rotate(phase);
        stroke(ctx, fold, light, .033);
        ctx.restore();
      }
      ctx.restore();
    };
  }

  const blades = [[39, 350, 55], [49, 356, 46], [65, 366, 61], [72, 356, 36],
    [247, 418, 44], [262, 423, 65], [277, 425, 51], [293, 424, 39]];
  function wreck(ctx, time) {
    for (const [x, y, length] of blades) {
      // A travelling bend runs up the kelp, keeping the holdfast anchored to the rock.
      const phase = x * .085 - time * 1.46;
      const tip = x + 15 + 13 * Math.sin(phase + 2.3);
      const sway = 9 * Math.sin(phase);
      const blade = new Path2D();
      blade.moveTo(x, y);
      blade.bezierCurveTo(x - 7, y - length * .32, x + 21 + sway, y - length * .53, tip, y - length);
      blade.bezierCurveTo(x + 26 + sway, y - length * .52, x - 4, y - length * .32, x, y);
      fill(ctx, blade, ramp(ctx, x, y, x, y - length, '#08403c', '#669654', '#c0b94c'));
      stroke(ctx, blade, '#d7e78178', .52);
    }
    glow(ctx, 184, 389, 25, '#ffc552', .32 + .12 * Math.sin(time * 1.7));
    for (let i = 0; i < 3; i++) {
      const silt = cycle(time * .11 + i * .31);
      const x = 177 + 15 * i + silt * 12 + 3 * Math.sin(time * 2.4 + i);
      const y = 382 - silt * 73;
      ctx.save();
      ctx.globalAlpha = Math.sin(silt * Math.PI);
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + silt * 1.5, 0, turn);
      ctx.strokeStyle = '#b1f7ff96';
      ctx.lineWidth = .83;
      ctx.stroke();
      dot(ctx, x - 1, y - 1.4, .95, '#e6fffa');
      ctx.restore();
    }
  }

  const gilding = [[574, 162], [622, 141], [678, 185], [697, 158], [737, 119],
    [756, 174], [769, 142], [796, 134], [845, 172], [652, 226], [719, 205]];
  function atlantis(ctx, time) {
    const light = .5 + .5 * Math.sin(time * 1.51);
    glow(ctx, 722, 229, 50, '#56fff5', .15 + .23 * light);
    glow(ctx, 722, 216, 19, '#bdffe9', .25 + .31 * light);
    ctx.save();
    for (const [x, y] of gilding) {
      const intensity = Math.max(0, Math.cos((x + time * 51) * .03)) ** 10;
      glint(ctx, x, y, 1 + 7.9 * intensity, '#fff9c3');
    }
    for (let i = 0; i < 18; i++) {
      const rise = cycle(time * .23 + i * .618);
      ctx.globalAlpha = Math.sin(rise * Math.PI);
      const x = 722 + (.5 - cycle(i * .173)) * (31 + rise * 21) + 3.4 * Math.sin(time + i);
      dot(ctx, x, 237 - rise * 69, .56 + i % 4 * .31, '#dbffe3');
    }
    ctx.restore();
  }

  const vents = [[851, 410, 74], [882, 435, 63]];
  function trench(ctx, time) {
    ctx.save();
    for (const [x, y, height] of vents) {
      glow(ctx, x, y, 22, '#4fffe8', .23 + .11 * Math.sin(time * 1.5 + x));
      for (let i = 0; i < 28; i++) {
        const t = cycle(time * .22 + i * .618);
        const spread = Math.sin(i * 2.8) * (2 + t * 13);
        const wobble = Math.sin(t * 11 - time * 2 + x) * t * 5;
        const cx = x + spread + wobble + t * t * 23;
        const cy = y - height * t;
        ctx.globalAlpha = (1 - t) ** 2 * .96;
        if (i % 3 === 0) glow(ctx, cx, cy, 5 + 14 * t, '#60fff9', .54);
        dot(ctx, cx, cy, .67 + .41 * (i % 3), '#c6fff6');
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  const jellies = [[839, 102, 13], [1022, 110, 19], [1010, 163, 33], [910, 206, 16], [876, 150, 8]];
  function cave(ctx, time) {
    for (const [x, y, radius] of jellies) {
      glow(ctx, x, y, radius, '#dd80ff', .27 + .18 * Math.cos(time * 2 + x));
    }
    // The rim contracts before the bell pushes upwards. Successive segments of the
    // tentacles follow with a delay, then lengthen as water fills the bell again.
    for (let i = 0; i < 3; i++) {
      const beat = time * 2.22 + i * 1.7;
      const current = time * .23 + i * 2;
      const x = 891 + i * 49 + 17 * Math.sin(current);
      const y = 174 + i % 2 * 29 + 22 * Math.cos(current) - 3 * Math.sin(beat);
      const size = [1.05, .62, .84][i];
      const radius = 12 + 1.9 * Math.cos(beat);
      const top = -10 + Math.cos(beat);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(.24 * Math.sin(current + 1));
      ctx.scale(size, size);
      glow(ctx, 0, -1, 24, '#855cff', .48);
      const tentacles = new Path2D();
      for (let j = -3; j <= 3; j++) {
        const length = 26 + Math.cos(j * 3.5) * 7;
        const root = j * radius * .24;
        tentacles.moveTo(root, .1);
        for (let k = 1; k <= 11; k++) {
          const v = k / 11;
          const wave = Math.sin(beat - v * 10 + j * .65);
          tentacles.lineTo(root + v * (wave * 3 + j * .8 + 4 * Math.sin(current)), v * length);
        }
      }
      stroke(ctx, tentacles, ramp(ctx, 0, 1, 0, 35, '#ffb5ffef', '#c0a1ff8f', '#9899ff00'), .98);
      const bell = new Path2D();
      bell.moveTo(-radius, 0);
      bell.bezierCurveTo(-radius, top * 1.4, radius, top * 1.4, radius, 0);
      bell.quadraticCurveTo(0, 5, -radius, 0);
      fill(ctx, bell, ramp(ctx, 0, top, 0, 2, '#bf9effee', '#7935ccd9', '#ed82ffcf'));
      stroke(ctx, bell, '#f3bcffcf', .93);
      const ribs = new Path2D();
      for (let j = -2; j <= 2; j++) {
        ribs.moveTo(0, top);
        ribs.quadraticCurveTo(j * 4.6, top * .73, j * radius * .36, 2 - .4 * Math.abs(j));
      }
      stroke(ctx, ribs, '#edcbff88', .6);
      glow(ctx, 0, 0, 7.5, '#ffcaff', .85);
      ctx.restore();
    }
  }

  const butterflyBody = new Path2D('M14 0 C9 -1 9 -10 -2 -9 C-10 -9 -8 -4 -12 0 C-8 4 -6 8 -1 8 Q7 8 14 0');
  const butterflyTail = new Path2D('M1 0 Q-4 -4 -9 -5 Q-7 -1 -9 5 Q-4 4 1 0');
  const butterflyBars = new Path2D('M-4 -8 Q-2 0 -4 6 Q1 2 0 -9 M4 -8 Q6 -1 4 7 L7 5 Q9 1 7 -5');
  const butterflyFins = new Path2D('M5 -6 Q-3 -15 -12 -10 L-8 -8 L-11 -5 L-7 -3 M3 5 Q-4 12 -10 10 L-7 6 L-9 5 L-6 2');
  function butterflyFish(ctx, beat) {
    ctx.save();
    ctx.translate(-10, 0);
    ctx.rotate(.19 * Math.sin(beat));
    ctx.scale(.83 + .17 * Math.cos(beat), 1);
    fill(ctx, butterflyTail, '#ffc047');
    stroke(ctx, butterflyTail, '#ffed99', .8);
    ctx.restore();
    fill(ctx, butterflyFins, '#e97039');
    stroke(ctx, butterflyFins, '#ffdc67', .78);
    fill(ctx, butterflyBody, ramp(ctx, -2, -9, 2, 8, '#fffaaa', '#ffb125', '#e55b2c', '#ffe0af'));
    fill(ctx, butterflyBars, '#273359');
    stroke(ctx, butterflyBars, '#fff2cc', .72);
    stroke(ctx, butterflyBody, '#ffc873', .67);
    ctx.save();
    ctx.rotate(.33 * Math.cos(beat * .72));
    fill(ctx, butterflyTail, '#f4bd50cc');
    ctx.restore();
    dot(ctx, 6.7, -1.7, 1.88, '#ffe69e');
    dot(ctx, 6.7, -1.7, 1.33, '#0d213a');
    dot(ctx, 7, -2.1, .5, '#fff');
  }

  const schools = [
    { x: 107, y: 144, dx: 293, dy: 67, period: 19, phase: .81, size: .87, count: 3, reef: true },
    { x: 457, y: 163, dx: -267, dy: -66, period: 16, phase: .37, size: .68, count: 12 },
    { x: 284, y: 278, dx: 233, dy: -83, period: 15, phase: .56, size: .53, count: 13 },
    { x: 618, y: 347, dx: -315, dy: 46, period: 21, phase: .31, size: .58, count: 9 }
  ];
  function schoolsOfFish(ctx, time, position) {
    for (const school of schools) {
      const direction = Math.sign(school.dx);
      for (let i = 0; i < school.count; i++) {
        const phase = cycle(time / school.period + school.phase - i * (school.reef ? .117 : .024));
        const drift = time * .95 - i * .46;
        const depth = Math.sin(phase * Math.PI);
        const x = school.x + phase * school.dx + (i * 13) % 16 + 3 * Math.sin(drift * .8);
        let y = school.y + phase * school.dy + 17 * Math.sin(phase * turn) + 3 * Math.sin(drift)
          + (school.reef ? i % 2 * 12 : (i * 17) % 26 - 13);

        // Sample the craft's displacement field, bending the school around both sides
        // of its hull. Nothing is integrated between frames, even during a fast jump.
        let alarm = 0, bend = 0;
        if (position) {
          const dx = (x - position[0]) / 97, dy = (y - position[1]) / 55;
          alarm = 1 - ease(.03, 1, dx * dx + dy * dy);
          const offset = 32 * alarm * dy / Math.sqrt(.045 + dy * dy);
          y += offset;
          bend = -.05 * dx * offset;
        }
        const size = school.size * (.55 + depth * .45) * (school.reef ? 1 - i * .13 : .78 + i % 4 * .12);
        const angle = (school.dy + 104 * Math.cos(phase * turn)) / school.dx + bend;
        const beat = time * 9 - i * 1.4;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan(angle) + direction * .13 * Math.cos(drift));
        ctx.scale(size * direction, size);
        ctx.globalAlpha = ease(0, .22, phase) * ease(1, .74, phase);
        if (school.reef) {
          butterflyFish(ctx, beat);
        } else {
          const tail = Math.sin(beat) * (1.3 + alarm * 1.5);
          const body = new Path2D();
          body.moveTo(8, 0);
          body.quadraticCurveTo(2, -4.3, -5, -.7);
          body.lineTo(-9, -3.4 + tail);
          body.lineTo(-8, tail);
          body.lineTo(-9, 3 + tail);
          body.lineTo(-5, .6);
          body.quadraticCurveTo(3, 3, 8, 0);
          ctx.globalAlpha *= .51 + .33 * Math.cos(drift * .96) ** 8;
          fill(ctx, body, school.y < 200 ? '#f1ffe4' : '#9aeeff');
          dot(ctx, 3, -1.3, 1.22, '#f3fff9');
        }
        ctx.restore();
      }
    }
  }

  const mantle = new Path2D('M-19 0 C-7 -5 -4 -15 14 -10 Q19 -8 22 -7 Q19 0 21 7 Q17 8 14 10 C-7 14 -9 4 -19 0');
  const horn = new Path2D('M13 -8 Q19 -9 25 -10 Q30 -11 29 -15 C34 -10 27 -5 18 -5 Z');
  const saddle = new Path2D('M-9 -8 Q3 -14 12 -9 Q6 -10 5 -6 L4 -8 Q1 -10 -9 -8');
  const dorsal = new Path2D('M-21 1 L-24 -5 Q-18 -6 -10 0 Z');

  // The stroke propagates from the root of each pectoral fin to its flexible tip.
  function rayWing(ctx, side, beat) {
    const shoulder = Math.sin(beat), tip = Math.sin(beat - .97);
    const reach = 32 + side * tip * 15;
    const sweep = -24 + side * 6 - Math.cos(beat - .6) * 5;
    const elbow = 23 + shoulder * side * 8;
    ctx.save();
    ctx.scale(1, side);
    const fin = new Path2D();
    fin.moveTo(16, 7);
    fin.bezierCurveTo(7, 11 - side * 2, -1, elbow, sweep, reach);
    fin.bezierCurveTo(sweep + 5, reach - 4, -10, 13 + side * shoulder * 5, -15, 3);
    fin.quadraticCurveTo(-2, -1, 16, 7);
    const wash = ramp(ctx, 0, 4, -9, reach, '#063352', '#194873', '#376b8d', '#75cacd');
    fill(ctx, fin, wash);
    stroke(ctx, fin, side < 0 ? '#98eee9b3' : '#58abc191', .82);
    const edge = new Path2D();
    edge.moveTo(15, 7);
    edge.bezierCurveTo(6, 10 - side * 2, -1, elbow, sweep, reach);
    edge.quadraticCurveTo(-2, elbow - 2.1 - 2 * tip * tip, 15, 7);
    fill(ctx, edge, '#a7fff790');
    // Attach each spot between the two Bézier boundaries of the moving fin.
    for (let i = 0; i < 8; i++) {
      const t = .08 + i * .065;
      const u = 1 - t;
      const along = (a, b, c, d) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
      const blend = (a, b) => a + (b - a) * (i % 2 ? .57 : .32);
      const x = blend(along(16, 7, -1, sweep), along(-15, -10, sweep + 5, sweep));
      const y = blend(along(7, 11 - side * 2, elbow, reach), along(3, 13 + side * shoulder * 5, reach - 4, reach));
      dot(ctx, x, y, .51 + (i % 4) * .14, '#a2ffefb9');
    }
    ctx.restore();
  }

  function glidingRay(ctx, time) {
    const trip = cycle(time / 49 + .273);
    const direction = trip < .5 ? 1 : -1;
    const p = direction === 1 ? trip * 2 : 2 - trip * 2;
    const depth = Math.sin(p * Math.PI);
    const beat = time * 2.28 + .32 * Math.sin(time * .68);
    const x = 232 + 384 * p + 4 * Math.sin(beat * .5);
    const y = (direction === 1 ? 239 + 159 * p : 209 + 61 * p + depth * 9)
      + 11 * Math.sin(p * turn - .78) + 3 * Math.sin(beat - 1);
    const size = (direction === 1 ? 1 : .77) * (.52 + .53 * depth);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((direction === 1 ? .33 : .13) + .15 * Math.cos(p * turn - .78) + .06 * Math.cos(beat));
    ctx.scale(size * direction, size);
    ctx.globalAlpha = ease(0, .53, depth) * (.61 + .39 * depth);
    const tail = new Path2D();
    const wave = Math.sin(beat - 1.84);
    tail.moveTo(-15, -2);
    tail.bezierCurveTo(-30, 1, -45, wave * 8, -65, -10 * wave);
    tail.bezierCurveTo(-44, wave * 9 + 1, -33, 3, -15, 2);
    fill(ctx, tail, '#0d3249');
    stroke(ctx, tail, '#69bcc3a1', .49);
    rayWing(ctx, -1, beat + .12);
    rayWing(ctx, 1, beat);
    fill(ctx, mantle, ramp(ctx, 0, -13, 0, 12, '#66a3b0', '#1e5379', '#0c3353', '#06273d'));
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      fill(ctx, saddle, '#c5f9edcf');
      fill(ctx, horn, ramp(ctx, 18, -12, 20, -4, '#82d4db', '#143c5d', '#e2fcf5'));
      stroke(ctx, horn, '#9fe3e696', .5);
      dot(ctx, 16.7, -8, 1.79, '#73dbe4');
      dot(ctx, 16.9, -7.9, 1.42, '#0c2535');
      dot(ctx, 17.2, -8.3, .6, '#d7ffff');
      for (let i = 0; i < 9; i++) dot(ctx, -11 + i * 2.6, -1 - i % 4 * 1.3, .58 + i % 3 * .12, '#84dde2aa');
      ctx.restore();
    }
    fill(ctx, dorsal, '#276282');
    stroke(ctx, dorsal, '#b7f5eeab', .55);
    ctx.restore();
  }

  // One set of membranes supplies the luminous dorsal crest, cheek fins and fluke.
  const fin = new Path2D('M-1 2 C5 -16 19 -14 31 -24 Q24 -12 17 -8 L21 -8 Q11 -7 9 1 Z');
  const rays = new Path2D('M1 0 Q6 -10 25 -20 M1 1 Q12 -10 19 -10 M5 1 Q12 -8 14 -6');
  function membrane(ctx, x, y, angle, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(sx, sy);
    fill(ctx, fin, ramp(ctx, 2, 1, 17, -19, '#162760', '#0089bb', '#52fff9'));
    stroke(ctx, fin, '#61ffffc2', .88);
    stroke(ctx, rays, '#beffff87', .69);
    ctx.restore();
  }

  const crest = new Path2D('M-61 5 Q-67 3 -62 -3 Q-57 -7 -47 -8 L-37 -11 Q-27 -25 -9 -21 Q7 -21 22 -11 Q6 -10 23 -6 Q11 0 14 12 Q1 19 -19 11 L-33 6 Q-48 3 -61 5');
  const brow = new Path2D('M-43 -8 Q-30 -21 -11 -19 Q-18 -15 -18 -13 Q-33 -16 -43 -8');
  const jaw = new Path2D('M-62 5 Q-47 6 -28 7 Q-14 7 -4 3 Q1 15 -17 16 L-47 14 Q-61 13 -62 5');
  const upperTeeth = new Path2D('M-60 4 Q-58 11 -55 13 L-53 4 M-49 4 Q-46 13 -43 16 L-41 4 M-37 4 L-32 12 L-30 4 M-27 6 L-23 12 L-19 6');
  const lowerTeeth = new Path2D('M-54 7 L-51 1 L-48 8 M-44 8 L-40 0 L-38 8 M-34 7 L-31 3 L-28 9');
  function serpentHead(ctx, mouth, time) {
    ctx.save();
    ctx.rotate(mouth * .1 + .047 * Math.sin(time * 2.3));
    // Tendrils trail the crown with successively later beats.
    for (let i = 0; i < 3; i++) {
      const wave = Math.sin(time * 2.1 + i * 1.7);
      const strand = new Path2D();
      strand.moveTo(-11, -15);
      strand.bezierCurveTo(20, -46 - 9 * wave, 42, -18 + 14 * wave, 92 + 13 * i, -48 + 22 * wave);
      stroke(ctx, strand, ramp(ctx, 0, 0, 128, 0, '#84fff9', '#73ffffab', '#55e6ff00'), 1.4 - .29 * i);
    }
    membrane(ctx, -11, -16, .12, 1.4, .92 + .14 * Math.sin(time * 2.3));
    membrane(ctx, 3, -9, .41, 1.3, .94);

    // Both hinges share a pivot. The throat bridges the two lips at any aperture.
    const angle = -.65 * mouth;
    const throat = new Path2D();
    throat.moveTo(-5, 6);
    throat.quadraticCurveTo(-31, 2, -61, 5);
    throat.quadraticCurveTo(-61 + 51 * mouth, 4 + 6 * mouth, -61 * Math.cos(angle), 6 - 61 * Math.sin(angle));
    throat.quadraticCurveTo(-24, 23 * mouth + 12, -4, 12);
    fill(ctx, throat, ramp(ctx, -5, 4, -30, 39, '#090b2e', '#662857', '#bd5c80'));
    ctx.save();
    ctx.translate(0, 6);
    ctx.rotate(angle);
    ctx.translate(0, -6);
    ctx.globalAlpha = ease(.03, .44, mouth);
    fill(ctx, lowerTeeth, '#fff3cf');
    ctx.globalAlpha = 1;
    fill(ctx, jaw, ramp(ctx, 0, 5, 0, 17, '#133a71', '#135595', '#80c4e5'));
    stroke(ctx, jaw, '#52ddea', .89);
    ctx.restore();
    ctx.globalAlpha = ease(.03, .44, mouth);
    fill(ctx, upperTeeth, '#fff5d9');
    ctx.globalAlpha = 1;

    fill(ctx, crest, ramp(ctx, 0, -22, 3, 12, '#24a4c6', '#184182', '#131b55', '#0a1a48'));
    stroke(ctx, crest, '#54fff0bb', 1.1);
    fill(ctx, brow, '#69badd99');
    for (let i = 0; i < 12; i++) {
      const x = -14 + (i % 4) * 6 - Math.floor(i / 4) * 2;
      const y = -12 + Math.floor(i / 4) * 7 + i % 3;
      dot(ctx, x, y, 1.4 + i % 2 * .6, '#2264ab');
      dot(ctx, x, y - .8, .66 + i % 2 * .28, '#45ffee');
    }
    membrane(ctx, -11, 3, .76 + .18 * Math.sin(time * 2), 1.34, .7);
    dot(ctx, -56, -2, 2.2, '#5f9db8');
    dot(ctx, -55, -1.5, 1.8, '#11153b');
    glow(ctx, -29, -9, 12, '#ffa734', .39);
    // Close the lid for a blink in the den.
    ctx.translate(-29, -8);
    ctx.rotate(-.24);
    ctx.scale(1, 1 - .93 * Math.max(0, Math.cos((time - 2.3) * turn / 7)) ** 240);
    dot(ctx, 0, 0, 6.1, '#06193d');
    dot(ctx, 0, -.2, 5, '#ef8626');
    dot(ctx, -.2, -1, 4, '#ffda68');
    dot(ctx, -1.3, -.8, 3.1, '#0b194a');
    dot(ctx, -.2, -2.5, 1.28, '#fff');
    ctx.restore();
  }

  function serpentBody(ctx, time, reach, size) {
    const span = 53 + 206 * reach;
    const count = ctx.canvas.width < 850 ? 30 : 44;
    const spine = [];
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const phase = u * 10.9 - time * turn / 3;
      const wave = Math.sin(phase) * Math.sin(u * Math.PI);
      const trailing = u * (7 - 20 * reach + 4.6 * Math.sin(time * 2.1 + u * 4));
      const y = trailing + wave * (7 + 25 * reach);
      const girth = size * (14 + 2 * Math.sin(u * Math.PI)) * (1 - u * u * .91);
      spine.push({ x: u * span, y, girth });
    }
    // Estimate the local normal of the spine to wrap the scales around each bend.
    for (let i = 0; i <= count; i++) {
      const a = spine[Math.max(i - 1, 0)], b = spine[Math.min(i + 1, count)];
      const p = spine[i];
      p.angle = Math.atan2(b.y - a.y, b.x - a.x);
      p.dx = -Math.sin(p.angle) * p.girth * .55;
      p.dy = (1 + Math.cos(p.angle)) * p.girth * .5;
    }
    const tip = spine[count];
    const flick = .31 * Math.sin(time * 2 - 1);
    membrane(ctx, tip.x - 5, tip.y, flick, 1.31 * size, .93 * size);
    membrane(ctx, tip.x - 4, tip.y, flick - .18, size, -.86 * size);
    for (let i = 2; i < count - 3; i += 3) {
      const p = spine[i];
      const r = p.girth / 14;
      membrane(ctx, p.x - p.dx * .88, p.y - p.dy * .88, p.angle * .6 + .25, .98 * r, .7 * r);
    }
    for (const [low, high, color] of [
      [-1, 1, '#0c1646'], [-.97, .57, '#12235e'], [-.97, -.35, '#16337f'],
      [-.96, -.7, '#1f4a94'], [-.99, -.9, '#55e6ff'], [.68, .98, '#195081']
    ]) {
      const ribbon = new Path2D();
      for (const p of spine) ribbon.lineTo(p.x + low * p.dx, p.y + low * p.dy);
      for (let i = count; i >= 0; i--) {
        const p = spine[i];
        ribbon.lineTo(p.x + high * p.dx, p.y + high * p.dy);
      }
      fill(ctx, ribbon, color);
    }
    const scales = new Path2D();
    for (let i = 1; i < count; i++) {
      const p = spine[i];
      const r = .155 * p.girth;
      for (let j = -2; j <= 1; j++) {
        const x = p.x + p.dx * .36 * j + (j % 2) * r;
        const y = p.y + p.dy * .36 * j;
        scales.moveTo(x, y - r);
        scales.quadraticCurveTo(x + 2 * r, y, x, y + r);
      }
      if (i % 2 === 0) {
        const x = p.x + p.dx * .31, y = p.y + p.dy * .31;
        const pulse = .6 + .4 * Math.cos(i * .54 - time * 3.6);
        glow(ctx, x, y, r * 3.4, '#00fff3', pulse * .52);
        dot(ctx, x, y, r * (.5 + .46 * pulse), '#7dfff7');
      }
    }
    stroke(ctx, scales, '#60d0fe57', .67);
  }

  function seaSerpent(ctx, time) {
    const visit = (time + 24.5) % 29;
    const reach = ease(0, 4.4, visit) * (1 - ease(6.7, 10.8, visit));
    const mouth = ease(3.5, 4.5, visit) * (1 - ease(6.1, 7.15, visit));
    const x = 925 - 244 * reach + Math.sin(time * 1.4) * 3;
    // Ascend over the numbered pins as the serpent leaves the cave.
    const y = 116 + 23 * reach - 23 * Math.sin(Math.PI * reach) + 3.4 * Math.sin(time * 1.8);
    const size = .57 + .43 * reach;
    ctx.save();
    ctx.translate(x, y);
    serpentBody(ctx, time, reach, size);
    ctx.scale(size, size);
    serpentHead(ctx, mouth, time);
    if (mouth > 0) {
      for (let i = 0; i < 8; i++) {
        const age = cycle(visit * .81 + i / 8);
        ctx.globalAlpha = mouth * Math.sin(age * Math.PI) * .82;
        ctx.strokeStyle = '#99ebff';
        ctx.lineWidth = .95;
        ctx.beginPath();
        ctx.arc(-60 - age * (27 + i * 3), 13 - age * (7 + i * 5), 1.1 + age * 2.3, 0, turn);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function create(_image, width, height) {
    // Draw at display resolution when a scaled destination is supplied. Keep the
    // original transparent canvas API for callers that need a standalone frame.
    let overlay;
    const caustics = causticField();
    return function frame(time, position, destination) {
      let ctx = destination;
      if (!ctx) {
        if (!overlay) {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          overlay = canvas.getContext('2d');
          if (!overlay) return null;
        }
        ctx = overlay;
        ctx.clearRect(0, 0, width, height);
      }
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Skip subpixel spray and the finest bands of light on small canvases.
      const compact = ctx.canvas.width < 850;
      surface(ctx, time, compact);
      whirlpool(ctx, time, compact);
      caustics(ctx, time);
      wreck(ctx, time);
      atlantis(ctx, time);
      trench(ctx, time);
      schoolsOfFish(ctx, time, position);
      glidingRay(ctx, time);
      cave(ctx, time);
      seaSerpent(ctx, time);
      ctx.restore();
      return ctx.canvas;
    };
  }

  globalThis.EgeBazaOceanMotion = Object.freeze({ create });
})();
