(() => {
  "use strict";

  const workshop = document.querySelector("#profile-clock");
  if (!workshop) return;

  const route = [...document.querySelectorAll("#profile-2027 .first-three-link[data-exam-number]")];
  const examMap = globalThis.ProfileExamMap;
  if (!examMap || route.length !== 19 || route.some((link, index) => {
    const entry = examMap.get(index + 1);
    return Number(link.dataset.examNumber) !== entry?.number ||
      new URL(link.href, location.href).hash !== examMap.hash(entry);
  })) return;

  const stage = workshop.querySelector(".profile-clock-case");
  const canvas = stage.querySelector("canvas");
  const ctx = typeof Path2D === "function" ? canvas.getContext("2d") : null;
  if (!ctx) return;

  const tau = Math.PI * 2;
  const toothPitch = 5.4;
  const angularSpeed = tau / 68;
  const compact = matchMedia("(max-width: 880px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const metals = {
    brass: ["#fff2b4", "#a85d1f", "#5a2c12", "#ffe393", "#854215"],
    copper: ["#ffd4a2", "#c56d39", "#642818", "#ffad69", "#893419"],
    steel: ["#eefffe", "#638694", "#243c53", "#b6eff1", "#395162"]
  };

  function gear(x, y, teeth, metal) {
    return { x, y, teeth, metal, radius: teeth * toothPitch, phase: 0, speed: 1 };
  }

  function meshedGear(driver, degrees, teeth, metal) {
    const direction = degrees * Math.PI / 180;
    const distance = driver.radius + teeth * toothPitch;
    const wheel = gear(
      driver.x + distance * Math.cos(direction),
      driver.y + distance * Math.sin(direction),
      teeth,
      metal
    );
    wheel.speed = -driver.speed * driver.teeth / teeth;
    // A tooth on one pitch circle meets a gap on the other.
    wheel.phase = direction + Math.PI + ((direction - driver.phase) * driver.teeth - Math.PI) / teeth;
    return wheel;
  }

  function pinions(wheel, isCompact) {
    // Smaller pinions in the portrait case leave the cut teeth clear of
    // both the 44px touch targets and the caption at the foot of the dial.
    const hub = isCompact
      ? gear(wheel.x - 36, wheel.y + 4, 8, "brass")
      : gear(wheel.x - 40, wheel.y, 9, "brass");
    hub.speed = wheel.speed * 2.6;
    hub.phase = wheel.phase * .5;
    return [
      hub,
      meshedGear(hub, isCompact ? -12 : -18, isCompact ? 6 : 7, "copper"),
      meshedGear(hub, isCompact ? 62 : 64, isCompact ? 5 : 6, "steel")
    ];
  }

  function makeScene(isCompact) {
    const first = gear(isCompact ? 180 : 170, isCompact ? 158 : 161, 24, "copper");
    const teeth = isCompact ? 28 : 32;
    const algebra = meshedGear(first, isCompact ? 90 : 18, teeth, "brass");
    const stereo = meshedGear(algebra, isCompact ? 90 : -48.5, isCompact ? 10 : 12, "steel");
    const geometry = meshedGear(isCompact ? stereo : algebra, isCompact ? 90 : 32, teeth, "steel");
    const atanasyan = meshedGear(geometry, isCompact ? 90 : 45, isCompact ? 10 : 12, "brass");
    const reasoning = meshedGear(isCompact ? atanasyan : geometry, isCompact ? 90 : 142, teeth, "copper");
    const courseTeeth = isCompact ? 10 : 12;
    const courses = [
      meshedGear(algebra, isCompact ? 125 : 150, courseTeeth, "copper"), stereo,
      // One tooth less gives the sections gear clearance on both sides.
      meshedGear(algebra, isCompact ? 55 : -13.75, isCompact ? 10 : 11, "brass"),
      meshedGear(geometry, isCompact ? 125 : -47, courseTeeth, "copper"), atanasyan,
      meshedGear(geometry, isCompact ? 55 : 90, courseTeeth, "steel"),
      meshedGear(reasoning, isCompact ? 90 : 139, courseTeeth, "brass")
    ];
    const written = [algebra, geometry, reasoning];
    for (const wheel of written) wheel.open = true;
    const walks = isCompact ? [
      [[248, 524], [273, 524], [285, 541], [305, 541]],
      [[17, 297], [47, 297], [68, 319], [102, 319]],
      [[17, 54], [79, 54]],
      [[17, 709], [43, 709], [61, 730], [83, 730]],
      [[248, 934], [273, 934], [286, 951], [305, 951]],
      [[17, 1122], [44, 1122], [62, 1142], [83, 1142]],
      [[247, 1499], [268, 1499], [285, 1478], [305, 1478]]
    ] : [
      [[302, 82], [329, 82], [345, 67], [372, 67]],
      [[42, 472], [87, 472], [112, 449], [177, 449]],
      [[705, 128], [922, 128]],
      [[869, 441], [908, 441], [927, 421], [948, 421]],
      [[245, 513], [278, 513], [302, 489], [334, 489]],
      [[738, 797], [798, 797], [826, 772], [900, 772], [923, 747], [947, 747]],
      [[38, 874], [88, 874], [110, 857], [170, 857]]
    ];
    return {
      width: isCompact ? 360 : 1000,
      height: isCompact ? 1540 : 900,
      // Twelve first-part links put one target directly above the written dial.
      // Keep their 44px touch targets separate on a 320px viewport.
      dials: [{ wheel: first, ring: 117 },
        ...written.map(wheel => ({ wheel, ring: wheel.radius - (isCompact ? 48 : 22) }))],
      wheels: [first, ...written, ...courses],
      pinions: written.flatMap(wheel => pinions(wheel, isCompact)),
      courses,
      pivot: isCompact ? [58, 1370] : [137, 521],
      rod: isCompact ? 129 : 224,
      walks,
      figures: isCompact ? [47, 47, 43, 48, 46, 47, 49] : [53, 64, 68, 59, 64, 62, 64]
    };
  }

  function disc(paint, radius, fill, edge, line = 1) {
    paint.beginPath();
    paint.arc(0, 0, radius, 0, tau);
    if (fill) {
      paint.fillStyle = fill;
      paint.fill();
    }
    if (edge) {
      paint.lineWidth = line;
      paint.strokeStyle = edge;
      paint.stroke();
    }
  }

  function pin(paint, x, y, size) {
    paint.save();
    paint.translate(x, y);
    disc(paint, size, "#573322", "#ffe19e", 1);
    paint.rotate(-Math.PI / 5);
    paint.fillStyle = "#24160d";
    paint.fillRect(-size * .62, -.5, size * 1.24, 1);
    paint.restore();
  }

  function alloy(paint, radius, colors) {
    const finish = paint.createLinearGradient(-radius * .62, -radius, radius * .7, radius);
    // Narrow highlights between broad warm/cool bands suggest polished metal.
    const bands = [[0, 1], [.1, 3], [.16, 0], [.24, 1], [.35, 2], [.44, 1],
      [.51, 3], [.55, 0], [.57, 3], [.65, 1], [.74, 2], [.83, 1], [.91, 3], [1, 4]];
    for (const [stop, index] of bands) finish.addColorStop(stop, colors[index]);
    return finish;
  }

  function surface(width, height, scale) {
    const layer = document.createElement("canvas");
    layer.width = Math.ceil(width * scale);
    layer.height = Math.ceil(height * scale);
    const paint = layer.getContext("2d");
    paint.scale(scale, scale);
    return { layer, paint };
  }

  // Rasterise the cut metal once per size. The moving parts rotate these
  // surfaces; glass, engraving and glints sit on the fixed dial plate.
  function castWheel(wheel, scale) {
    const r = wheel.radius;
    const edge = Math.ceil(r + toothPitch * 2 + 7);
    const { layer, paint } = surface(edge * 2, edge * 2, scale);
    const colors = metals[wheel.metal];
    const rim = new Path2D();
    const tooth = [[-.50, -1.2], [-.29, -1.2], [-.22, .1], [-.15, 1],
      [.15, 1], [.22, .1], [.29, -1.2], [.50, -1.2]];
    const inner = r - Math.min(33, r * .38);
    for (let i = 0; i < wheel.teeth; i += 1) {
      tooth.forEach(([offset, depth]) => {
        const angle = (i + offset) * tau / wheel.teeth;
        const point = r + depth * toothPitch;
        rim.lineTo(point * Math.cos(angle), point * Math.sin(angle));
      });
    }
    rim.closePath();
    rim.moveTo(inner, 0);
    rim.arc(0, 0, inner, 0, tau);
    paint.translate(edge, edge);
    const finish = alloy(paint, r, colors);
    const reverse = alloy(paint, -r, colors);
    paint.lineJoin = "round";
    paint.save();
    paint.translate(1.5, 3.5);
    paint.strokeStyle = "#100c0de6";
    paint.lineWidth = 4.5;
    paint.stroke(rim);
    paint.fillStyle = "#281711";
    paint.fill(rim, "evenodd");
    paint.restore();
    paint.fillStyle = finish;
    paint.fill(rim, "evenodd");
    paint.strokeStyle = "#311e14";
    paint.lineWidth = 2.4;
    paint.stroke(rim);
    paint.save();
    paint.clip(rim, "evenodd");
    paint.strokeStyle = reverse;
    paint.lineWidth = 5;
    paint.stroke(rim);
    paint.strokeStyle = colors[0];
    paint.lineWidth = 1.7;
    paint.stroke(rim);
    paint.restore();

    const spokes = wheel.teeth > 20 ? 8 : 5;
    if (!wheel.open) {
      for (let i = 0; i < spokes; i += 1) {
        paint.save();
        paint.rotate(i * tau / spokes);
        paint.beginPath();
        paint.moveTo(r * .12, -r * .115);
        paint.quadraticCurveTo(r * .42, -r * .055, inner + 2, -r * .12);
        paint.lineTo(inner + 2, r * .12);
        paint.quadraticCurveTo(r * .46, r * .034, r * .12, r * .115);
        paint.closePath();
        paint.strokeStyle = "#23150f";
        paint.lineWidth = 3;
        paint.stroke();
        paint.fillStyle = finish;
        paint.fill();
        paint.strokeStyle = colors[0];
        paint.lineWidth = 1;
        paint.stroke();
        paint.fillStyle = "#27140f7a";
        paint.fillRect(r * .23, -.8, inner - r * .27, 1.6);
        paint.restore();
      }
      disc(paint, r * .25, reverse, "#221713", 1.5);
      disc(paint, r * .21, finish, colors[0]);
      disc(paint, r * .14, colors[2], colors[3], 1.2);
      pin(paint, 0, 0, r * .078);
    }
    disc(paint, r - 8.9, null, "#301b14c9", 3.2);
    disc(paint, r - 9.8, null, colors[0] + "c8", 1.2);
    disc(paint, inner + 2, null, reverse, 2.8);
    if (wheel.open) {
      disc(paint, inner + 7, null, "#25120f90", 2);
      disc(paint, inner + 6, null, colors[0] + "c8", 1);
    }
    for (let i = 0; i < spokes * 2; i += 1) {
      const angle = i * tau / (spokes * 2);
      const boltRadius = (inner + r - (wheel.open ? 4 : 11)) / 2;
      pin(paint, boltRadius * Math.cos(angle), boltRadius * Math.sin(angle), Math.min(3, r * .045));
    }
    return { layer, size: edge * 2 };
  }

  function graduation(paint, radius, marks, major, color) {
    const minor = major * .42;
    for (let i = 0; i < marks; i++) {
      paint.save();
      paint.rotate(i * tau / marks);
      const accent = i % 5 === 0;
      paint.fillStyle = accent ? color : color + "8c";
      paint.fillRect(accent ? -.9 : -.45, -radius, accent ? 1.8 : .9, accent ? major : minor);
      paint.restore();
    }
  }

  function drawDial(paint, dial, caption) {
    const { wheel, ring } = dial;
    const radius = Math.min(ring + 19, wheel.radius - 16);
    paint.save();
    paint.translate(wheel.x, wheel.y);
    const glass = paint.createRadialGradient(-33, -48, 0, 0, 0, radius);
    glass.addColorStop(0, "#267f85");
    glass.addColorStop(.6, "#104450");
    glass.addColorStop(1, "#071a2b");
    disc(paint, radius, glass, "#281c17", 7);
    disc(paint, radius, null, alloy(paint, radius, metals.brass), 3.4);
    disc(paint, radius - 4, null, "#f9d78f");
    disc(paint, ring - 25, null, "#d8b47e8c");
    disc(paint, ring - 34, null, "#efcf8c80");
    disc(paint, ring * .54, null, "#84ddcf99");
    disc(paint, ring * .32, null, "#efd39999");
    graduation(paint, ring - 18, 60, 11, "#ffe6a5");
    // A compass rose, between the twelve hour indices, leaves the hands clear.
    for (let i = 0; i < 12; i++) {
      const length = i % 3 === 0 ? 78 : 60;
      paint.rotate(tau / 12);
      paint.beginPath();
      paint.moveTo(-9, -21);
      paint.lineTo(0, -length);
      paint.lineTo(9, -21);
      paint.fillStyle = "#70e8dd24";
      paint.fill();
      paint.strokeStyle = "#cce8bc75";
      paint.lineWidth = 1;
      paint.stroke();
      paint.beginPath();
      paint.moveTo(0, -length);
      paint.lineTo(9, -21);
      paint.lineTo(0, -26);
      paint.fillStyle = "#061d3191";
      paint.fill();
      paint.save();
      paint.rotate(tau / 24);
      paint.translate(0, -73);
      disc(paint, 1.9, "#f5d596");
      paint.restore();
    }
    // Keep the plate under the hands so that all twelve hours remain readable.
    paint.fillStyle = "#081b2b";
    paint.fillRect(-33, 34, 66, 21);
    paint.strokeStyle = "#d9b56d";
    paint.strokeRect(-33, 34, 66, 21);
    paint.fillStyle = "#ffeab7";
    paint.font = "700 12px system-ui, sans-serif";
    paint.textAlign = "center";
    paint.fillText(caption.toUpperCase(), 0, 49);
    paint.restore();
  }

  function drawChamber(paint, wheel) {
    const radius = wheel.radius - 31;
    const [tint, enamel] = {
      brass: ["#ffdb89", "#19616c"],
      steel: ["#89edf5", "#245796"],
      copper: ["#ffbd92", "#62406e"]
    }[wheel.metal];
    paint.save();
    paint.translate(wheel.x, wheel.y);
    const recess = paint.createRadialGradient(-radius * .26, -radius * .3, 0, 0, 0, radius);
    recess.addColorStop(0, enamel);
    recess.addColorStop(.8, "#102033");
    recess.addColorStop(1, "#050e18");
    disc(paint, radius, recess, "#190e0a", 3);
    disc(paint, radius - 3, null, alloy(paint, radius, metals[wheel.metal]), 2.5);
    disc(paint, radius - 10, null, tint + "93");
    graduation(paint, radius - 12, 120, 8, tint);
    const r = radius - 24;
    disc(paint, r, null, tint + "73");
    // Three engraved instruments beneath the escapements: a rosette,
    // a celestial globe and an armillary of intersecting ellipses.
    paint.save();
    paint.strokeStyle = tint + "63";
    paint.lineWidth = 1;
    if (wheel.metal === "steel") {
      paint.rotate(-.43);
      for (const k of [.35, .72]) {
        paint.beginPath();
        paint.ellipse(0, 0, r * k, r, 0, 0, tau);
        paint.stroke();
      }
      for (const k of [-.72, -.35, 0, .35, .72]) {
        const half = r * Math.sqrt(1 - k * k);
        paint.beginPath();
        paint.moveTo(-half, k * r);
        paint.lineTo(half, k * r);
        paint.stroke();
      }
    } else {
      const petals = wheel.metal === "brass" ? 6 : 3;
      const axis = wheel.metal === "brass" ? .51 : .31;
      for (let i = 0; i < petals; i++) {
        paint.beginPath();
        paint.ellipse(0, 0, r, r * axis, (i + .5) * Math.PI / petals, 0, tau);
        paint.stroke();
      }
    }
    paint.restore();
    for (let i = 0; i < 12; i++) {
      const angle = (i + .5) * tau / 12;
      paint.save();
      paint.translate(r * Math.cos(angle), r * Math.sin(angle));
      disc(paint, 2.5, tint, "#061528", 1.4);
      paint.restore();
    }
    paint.restore();
  }

  function crystal(paint, wheel) {
    const r = wheel.radius - 31;
    paint.save();
    paint.translate(wheel.x, wheel.y);
    const reflection = paint.createLinearGradient(-r * .65, -r, r * .26, r * .4);
    reflection.addColorStop(0, "#dbfffd54");
    reflection.addColorStop(.5, "#dafaf816");
    reflection.addColorStop(.56, "#dafaf824");
    reflection.addColorStop(.57, "#dafaf800");
    reflection.addColorStop(.67, "#dafaf800");
    reflection.addColorStop(.69, "#d2faff12");
    reflection.addColorStop(.76, "#d2faff00");
    disc(paint, r, reflection);
    paint.beginPath();
    paint.arc(0, 0, r - 2, Math.PI * 1.1, Math.PI * 1.46);
    paint.strokeStyle = "#fff3bfbd";
    paint.lineWidth = 2;
    paint.stroke();
    paint.restore();
  }

  function brace(paint, x, y, toX, toY, width) {
    paint.save();
    paint.translate(x, y);
    paint.rotate(Math.atan2(toY - y, toX - x));
    const length = Math.hypot(toX - x, toY - y);
    paint.fillStyle = "#211311";
    paint.fillRect(-1, -width / 2 - 1, length + 2, width + 2);
    paint.fillStyle = "#98502b";
    paint.fillRect(0, -width / 2, length, width);
    paint.fillStyle = "#e3ad62";
    paint.fillRect(0, -width / 2, length, 1);
    pin(paint, 0, 0, 3);
    paint.restore();
  }

  function walkway(paint, scene, index) {
    const points = scene.walks[index].map(point => [...point]);
    const start = points[0];
    const end = points.at(-1);
    // The patrol stops a stride short of the edge. The platform itself
    // continues underneath the bench or the crystal outcrop.
    start[0] -= 7;
    end[0] += index === 2 ? 7 : 35 * scene.figures[index] / 48;
    if (index === 2 || (index === 0 && scene.width === 1000)) {
      for (const [x, y] of [start, end]) {
        brace(paint, x, y + 4, x, 0, 2);
        brace(paint, x, y - 15, x + (x === start[0] ? 17 : -17), y + 4, 2);
      }
    } else if (index === 4 && scene.width === 1000) {
      const [x, y] = scene.pivot;
      brace(paint, x, y, x, scene.walks[1].at(-1)[1] + 4, 8);
      brace(paint, start[0], start[1] + 4, x, y, 7);
      brace(paint, start[0] + 25, start[1] + 6, x, y + 6, 3);
    } else {
      const left = start[0] < scene.width / 2;
      const [x, y] = left ? start : end;
      const wall = left ? 0 : scene.width;
      brace(paint, x, y + 4, wall, y + 4, 7);
      brace(paint, x + (left ? 20 : -20), y + 6, wall, y + 34, 4);
    }
    for (let i = 0; i < points.length - 1; i += 1) {
      const [x, y] = points[i];
      const [endX, endY] = points[i + 1];
      const length = Math.hypot(endX - x, endY - y);
      paint.save();
      paint.translate(x, y);
      paint.rotate(Math.atan2(endY - y, endX - x));
      paint.fillStyle = "#160e0ada";
      paint.fillRect(-2, 1, length + 4, 10);
      const brass = paint.createLinearGradient(0, 0, 0, 9);
      brass.addColorStop(0, "#ffe3a2");
      brass.addColorStop(.24, "#d58638");
      brass.addColorStop(.45, "#441d12");
      brass.addColorStop(1, "#99542a");
      paint.fillStyle = brass;
      paint.fillRect(-1, 0, length + 2, 8);
      paint.fillStyle = "#e0b069bd";
      paint.fillRect(0, -14, length, 1.5);
      paint.fillRect(0, -8, length, 1);
      const posts = Math.ceil(length / 24);
      for (let j = 0; j <= posts; j += 1) {
        const at = j * length / posts;
        paint.fillRect(at, -14, 1.7, 15);
        paint.fillRect(at - .8, -15, 3.2, 3);
        pin(paint, at, 4.5, 1.5);
      }
      paint.restore();
    }
  }

  function hand(paint, angle, length, width, color) {
    paint.save();
    paint.rotate(angle - Math.PI / 2);
    paint.beginPath();
    paint.moveTo(-14, -width * .5);
    paint.lineTo(length * .75, -width * .38);
    paint.lineTo(length * .7, -width);
    paint.lineTo(length, 0);
    paint.lineTo(length * .7, width);
    paint.lineTo(length * .75, width * .38);
    paint.lineTo(-14, width * .5);
    paint.closePath();
    paint.lineWidth = 2;
    paint.strokeStyle = "#151423";
    paint.stroke();
    paint.fillStyle = color;
    paint.fill();
    paint.clip();
    paint.fillStyle = "#fff9d995";
    paint.fillRect(-14, -width, length + 14, width);
    paint.restore();
  }

  function clockHands(dial, date) {
    const seconds = date.getSeconds() + date.getMilliseconds() / 1000;
    const minutes = date.getMinutes() + seconds / 60;
    const hours = date.getHours() + minutes / 60;
    ctx.save();
    ctx.translate(dial.wheel.x, dial.wheel.y);
    hand(ctx, hours / 12 * tau, dial.ring * .51, 8, "#7edbe1");
    hand(ctx, minutes / 60 * tau, dial.ring * .68, 6, "#f5b252");
    hand(ctx, seconds / 60 * tau, dial.ring * .75, 2, "#ff6534");
    disc(ctx, 9, "#ffc66b", "#18141c", 2);
    disc(ctx, 6, "#121c35", "#c18439");
    disc(ctx, 3, "#9af1ea");
    ctx.restore();
  }

  function pendulum(pivot, rod, elapsed) {
    // For the shorter mobile pendulum the period scales with sqrt(length).
    const angle = .26 * Math.sin(elapsed * tau / (3.4 * Math.sqrt(rod / 224)));
    ctx.save();
    ctx.translate(...pivot);
    ctx.rotate(angle);
    const r = rod * .18;
    ctx.fillStyle = "#20160d";
    ctx.fillRect(-4, 0, 8, rod);
    ctx.fillStyle = "#c37a31";
    ctx.fillRect(-3, 0, 6, rod);
    ctx.fillStyle = "#ffe595";
    ctx.fillRect(-2, 0, 2, rod);
    disc(ctx, 10, "#bd722f", "#ffdda1", 2);
    pin(ctx, 0, 0, 4);
    ctx.translate(0, rod);
    disc(ctx, r, alloy(ctx, r, metals.brass), "#3b2012", 3);
    disc(ctx, r - 2, null, "#ffebad", 1.6);
    disc(ctx, r * .78, "#172735", "#8b4e25", 2);
    disc(ctx, r * .72, null, "#e7aa61");
    // A cut crystal catches the glow of the lantern as it swings.
    for (let i = 0; i < 8; i++) {
      ctx.rotate(tau / 8);
      ctx.fillStyle = i % 2 ? "#75cdcb" : "#ffca69";
      ctx.beginPath();
      ctx.moveTo(-r * .12, -r * .15);
      ctx.lineTo(0, -r * (i % 2 ? .43 : .66));
      ctx.lineTo(r * .12, -r * .15);
      ctx.fill();
    }
    disc(ctx, r * .18, "#227583", "#ffe597", 1.4);
    ctx.translate(-r * (.05 + angle * .2), -r * .05);
    disc(ctx, r * .06, "#eaffff");
    ctx.restore();
  }

  // Warm specks suspended in front of the rock, behind the working gears.
  function dust(scene, time) {
    const count = scene.width === 360 ? 46 : 80;
    ctx.save();
    ctx.fillStyle = "#ffdf9d";
    for (let i = 0; i < count; i++) {
      const phase = (i * .719 + time / (18 + i % 23)) % 1;
      const x = (i * .618 % 1) * scene.width + Math.sin(phase * tau + i) * 16;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * (.52 + .24 * Math.sin(time * 2 + i));
      ctx.fillRect(x, scene.height * (1 - phase), i % 4 ? 1.4 : 2.2, i % 4 ? 1.4 : 2.2);
    }
    ctx.restore();
  }

  const nav = stage.querySelector(".profile-clock-dials");
  const courseLinks = [...stage.querySelectorAll(".profile-clock-course")];
  const toggle = workshop.querySelector(".profile-clock-toggle");
  const topic = workshop.querySelector(".profile-clock-topic");
  const parts = [
    ["Первая часть · №1–12", "Часть I", 12],
    ["Вторая часть · №13–15", "Часть II · №13–15", 15],
    ["Вторая часть · №16–17", "Часть II · №16–17", 17],
    ["Вторая часть · №18–19", "Часть II · №18–19", 19]
  ].map(([name, caption, last], index) => {
    const group = document.createElement("div");
    group.className = "profile-clock-dial";
    group.dataset.clockDial = index === 0 ? "first" : "second";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", name);
    const label = index ? document.createElement("span") : null;
    if (label) {
      label.className = "profile-clock-part";
      label.textContent = caption;
      label.setAttribute("aria-hidden", "true");
      group.append(label);
    }
    nav.append(group);
    return { group, caption, label, last, links: [] };
  });

  const alphabets = globalThis.ProfileAlphabetCatalog;
  const alphabetShortcut = workshop.querySelector(".profile-clock-topic-alphabets");

  function describeLink(link, label, number) {
    function describe() {
      topic.textContent = label;
      if (!number || !alphabets?.forOfficial(number).length) {
        alphabetShortcut.hidden = true;
      } else {
        alphabetShortcut.hidden = false;
        alphabetShortcut.href = alphabets.officialHref("", "", number);
        alphabetShortcut.textContent = "Основы для №" + number;
      }
    }
    link.addEventListener("pointerenter", describe);
    link.addEventListener("focus", describe);
  }

  for (const link of route) {
    const number = Number(link.dataset.examNumber);
    const part = parts.find(({ last }) => number <= last);
    const label = "№" + number + " · " + link.querySelector("strong").textContent.trim().replace(/^\d+\.\s*/, "");
    const entry = document.createElement("a");
    entry.className = "profile-clock-number";
    if (examMap.get(number).part === 2) entry.classList.add("profile-clock-number--written");
    entry.href = link.getAttribute("href");
    entry.textContent = number;
    entry.setAttribute("aria-label", label);
    describeLink(entry, label, number);
    part.group.append(entry);
    part.links.push(entry);
  }
  for (const link of courseLinks) describeLink(link, link.getAttribute("aria-label"));
  // Keep the subject engraving upright as its toothed bezel turns.
  const engravings = {
    "random-variables": "M6 4H18Q20 4 20 6V18Q20 20 18 20H6Q4 20 4 18V6Q4 4 6 4ZM8 8h.4M12 12h.4M16 16h.4",
    modeling: "M3 17L8 11L13 14L21 6M15 6H21V12M4 21H19",
    domain: "M3 5H21L14 13V18L10 20V13Z",
    "interval-signs": "M2 16H10M14 16H22M10 16a2 2 0 1 1 4 0a2 2 0 1 1-4 0M4 9H9M15 9H20M17.5 6.5V11.5",
    transformations: "M4 8H20L16 4M20 16H4L8 20",
    "space-drawing": "M4 8L12 3L20 8V16L12 21L4 16ZM4 8L12 13L20 8M12 13V21",
    "plane-constructions": "M10 6a2 2 0 1 1 4 0a2 2 0 1 1-4 0M11 8L5 20M13 8L19 20M5 12Q12 18 19 12",
    "written-solution": "M4 17L16 5Q18 3 20 5Q22 7 20 9L8 21H4ZM14 7L18 11M12 21H19",
    "coordinate-method": "M5 19L12 12V3M12 12L21 16M10 5L12 3L14 5M5 16V19H8M20 13L21 16L18 17",
    "function-atlas": "M4 6Q12 33 20 6M3 13H21M12 3V21",
    "parameter-methods": "M4 8H6M11 8H20M6 8a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1-5 0M4 16H13M18 16H20M13 16a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1-5 0"
  };

  function medallion(id) {
    const badge = document.createElement("span");
    badge.className = "profile-clock-emblem";
    badge.setAttribute("aria-hidden", "true");
    const wheel = document.createElement("span");
    wheel.className = "profile-clock-alphabet-wheel";
    badge.append(wheel);
    if (engravings[id]) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const path = document.createElementNS(svg.namespaceURI, "path");
      svg.setAttribute("viewBox", "0 0 24 24");
      path.setAttribute("d", engravings[id]);
      svg.append(path);
      badge.append(svg);
    }
    return badge;
  }

  const alphabetNav = workshop.querySelector(".profile-clock-alphabets");
  for (const alphabet of alphabets?.list ?? []) {
    const link = document.createElement("a");
    link.className = "profile-clock-alphabet";
    link.href = alphabets.href(alphabet.id);
    link.setAttribute("aria-label", alphabet.title);
    const label = document.createElement("span");
    label.textContent = alphabet.short;
    const numbers = document.createElement("small");
    numbers.textContent = alphabet.numbers.map(alphabets.displayLabel).join(", ");
    label.append(numbers);
    link.append(medallion(alphabet.id), label);
    describeLink(link, alphabet.title);
    alphabetNav.append(link);
  }

  let scene = makeScene(compact.matches);
  let artwork;
  const arrangeGnomes = globalThis.EgeProfileGnomes?.create(render);
  let elapsed = 0;
  let clockTime = new Date();
  let frame = 0;
  let previous;
  let userPaused;
  let visible = !("IntersectionObserver" in window);

  function spinWheels(wheels, layers) {
    for (const [index, wheel] of wheels.entries()) {
      const { layer, size } = layers[index];
      ctx.save();
      ctx.translate(wheel.x, wheel.y);
      ctx.rotate(wheel.phase + elapsed * angularSpeed * wheel.speed);
      ctx.drawImage(layer, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  }

  function render() {
    if (!artwork) return;
    ctx.setTransform(canvas.width / scene.width, 0, 0, canvas.height / scene.height, 0, 0);
    ctx.clearRect(0, 0, scene.width, scene.height);
    dust(scene, elapsed);
    pendulum(scene.pivot, scene.rod, elapsed);
    spinWheels(scene.wheels, artwork.wheels);
    ctx.drawImage(artwork.faces, 0, 0, scene.width, scene.height);
    spinWheels(scene.pinions, artwork.pinions);
    clockHands(scene.dials[0], clockTime);
    ctx.drawImage(artwork.bridges, 0, 0, scene.width, scene.height);
    artwork.gnomes?.(ctx, elapsed);
  }

  function locate(element, x, y, width = scene.width, height = scene.height) {
    element.style.setProperty("--clock-x", x / width * 100 + "%");
    element.style.setProperty("--clock-y", y / height * 100 + "%");
  }

  function locateWheel(element, wheel) {
    locate(element, wheel.x, wheel.y);
    element.style.setProperty("--clock-diameter", wheel.radius * 200 / scene.width + "%");
  }

  function arrange() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    // The tall tablet view has three full-size surfaces. Limit the backing
    // stores even on high-density screens, leaving text and links at native DPR.
    const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2400000 / (clientWidth * clientHeight)));
    const width = Math.round(clientWidth * density);
    const height = Math.round(clientHeight * density);
    if (artwork?.scene === scene && canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    const scale = width / scene.width;
    const faces = surface(scene.width, scene.height, scale);
    const bridges = surface(scene.width, scene.height, scale);
    scene.dials.forEach((dial, index) => {
      const { wheel, ring } = dial;
      const part = parts[index];
      if (index === 0) drawDial(faces.paint, dial, part.caption);
      else drawChamber(faces.paint, wheel);
      const { radius } = wheel;
      const diameter = 2 * radius;
      crystal(bridges.paint, wheel);
      part.group.dataset.metal = wheel.metal;
      locateWheel(part.group, wheel);
      if (part.label) locate(part.label, radius, radius * 1.78, diameter, diameter);
      part.links.forEach((entry, slot) => {
        // The hands show local time. Place 12 at the top without changing tab order.
        // Keep a 72-unit chord on written dials to clear the adjacent course gears.
        const offset = index === 0 ? (slot + 1) * tau / part.links.length :
          (slot - (part.links.length - 1) / 2) * 2 * Math.asin(36 / ring);
        const angle = offset - Math.PI / 2;
        locate(entry, radius + ring * Math.cos(angle), radius + ring * Math.sin(angle), diameter, diameter);
      });
    });
    courseLinks.forEach((link, index) => locateWheel(link, scene.courses[index]));
    scene.walks.forEach((_, index) => walkway(bridges.paint, scene, index));
    // Reuse dies for the identical pinions in all three assemblies.
    const dies = new Map();
    function cast(wheel) {
      const key = wheel.metal + ":" + wheel.teeth;
      if (!dies.has(key)) dies.set(key, castWheel(wheel, scale));
      return dies.get(key);
    }
    artwork = {
      scene, faces: faces.layer, bridges: bridges.layer,
      wheels: scene.wheels.map(cast),
      pinions: scene.pinions.map(cast),
      gnomes: arrangeGnomes?.(scene, bridges.paint)
    };
    render();
  }

  function animate(now) {
    frame = 0;
    if (previous === undefined || now - previous >= 1000 / 30 - 1) {
      if (previous !== undefined) elapsed += Math.min((now - previous) / 1000, .1);
      previous = now;
      clockTime = new Date();
      render();
    }
    syncMotion();
  }

  function syncMotion() {
    const paused = userPaused ?? reducedMotion.matches;
    if (!paused && visible && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = undefined;
    }
  }

  function updateToggle() {
    const paused = userPaused ?? reducedMotion.matches;
    toggle.toggleAttribute("data-paused", paused);
    toggle.textContent = paused ? "Запустить" : "Пауза";
    toggle.setAttribute("aria-label", paused ? "Запустить анимацию" : "Пауза анимации");
    workshop.classList.toggle("is-paused", paused || document.hidden);
    syncMotion();
  }

  toggle.addEventListener("click", () => {
    userPaused = !(userPaused ?? reducedMotion.matches);
    updateToggle();
  });
  compact.addEventListener("change", () => {
    scene = makeScene(compact.matches);
    arrange();
  });
  reducedMotion.addEventListener("change", updateToggle);
  document.addEventListener("visibilitychange", updateToggle);
  workshop.hidden = false;
  arrange();
  if ("ResizeObserver" in window) {
    // Chromium can apply the media query without emitting its change event.
    // Observe the same preference in CSS instead of polling the hidden map.
    const motionProbe = document.createElement("span");
    motionProbe.className = "profile-clock-motion-probe";
    motionProbe.setAttribute("aria-hidden", "true");
    stage.append(motionProbe);
    const sizing = new ResizeObserver(entries => {
      if (entries.some(entry => entry.target === stage)) arrange();
      if (userPaused === undefined && toggle.hasAttribute("data-paused") !== reducedMotion.matches) updateToggle();
    });
    sizing.observe(stage);
    sizing.observe(motionProbe);
  } else {
    window.addEventListener("resize", arrange);
  }
  if ("IntersectionObserver" in window) {
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === stage) visible = entry.isIntersecting;
        else alphabetNav.classList.toggle("is-offscreen", !entry.isIntersecting);
      }
      syncMotion();
    });
    visibility.observe(stage);
    visibility.observe(alphabetNav);
  }
  updateToggle();
})();
