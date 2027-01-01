export function isqrt(val) {
  const n = BigInt(val);
  if (n < 0n) return null;
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x * x === n ? x : null;
}

export function evaluateVariant8_9(slot, v, helpers) {
  const { Frac, gcd, parseDecimal, formatAsAnswer } = helpers;
  const preds = {};
  const operandWarnings = [];
  let computedAnswer = "";

  const checkDecOperand = (str, label) => {
    const p = parseDecimal(str);
    if (p.hasFakeTrailingZero) {
      operandWarnings.push(`фиктивный ноль на конце десятичного операнда ${label}="${str}"`);
    }
    return p;
  };

  switch (slot.kind) {
    case "fsu_minus_square_val": {
      const val = 2 * v.x0 * (v.x0 - v.a) - (v.x0 - v.b) ** 2;
      const signErr = 2 * v.x0 * (v.x0 - v.a) - v.x0 ** 2 - 2 * v.b * v.x0 + v.b ** 2;
      const noMidSub = 2 * v.x0 * (v.x0 - v.a) - (v.x0 ** 2 - v.b ** 2);
      const noMidAdd = 2 * v.x0 * (v.x0 - v.a) - (v.x0 ** 2 + v.b ** 2);
      computedAnswer = formatAsAnswer(new Frac(val), slot.answerType);
      preds.xTermPersists = v.a !== v.b;
      preds.negativePoint = v.x0 <= -2;
      preds.signAndMiddleTrapsDistinct =
        val !== signErr && val !== noMidSub && val !== noMidAdd;
      break;
    }

    case "root_abs_sandwich": {
      computedAnswer = formatAsAnswer(new Frac(v.b - v.a), slot.answerType);
      preds.strictRadicalSandwich =
        v.a > 0 &&
        v.a * v.a < v.n &&
        v.n < v.b * v.b &&
        isqrt(v.n) === null;
      break;
    }

    case "root_diff_squares": {
      const diff = BigInt(v.c - v.b);
      const sum = BigInt(v.c + v.b);
      const root = isqrt(diff * sum);
      if (root === null) throw new Error(`Подкоренное выражение ${v.c}² − ${v.b}² не является полным квадратом`);
      computedAnswer = formatAsAnswer(new Frac(root), slot.answerType);
      preds.nonUnitDiff = diff >= 2n && v.b >= 20;
      preds.neitherFactorIsSquare = isqrt(diff) === null && isqrt(sum) === null;
      break;
    }

    case "neg_exp_composite_base": {
      if (v.e1 <= v.m || v.e2 <= v.m) {
        throw new Error("Ожидались показатели знаменателя больше показателя числителя");
      }
      const val =
        BigInt(v.p) ** BigInt(v.e1 - v.m) *
        BigInt(v.q) ** BigInt(v.e2 - v.m);
      computedAnswer = formatAsAnswer(new Frac(val), slot.answerType);
      preds.asymmetricNegativeExponents =
        v.m >= 3 && v.e1 !== v.e2 && gcd(BigInt(v.p), BigInt(v.q)) === 1n;
      break;
    }

    case "alg_frac_sign_flip": {
      const pa = checkDecOperand(v.a, "a");
      const pb = checkDecOperand(v.b, "b");
      const kf = new Frac(v.k);
      const mf = new Frac(v.m);
      const num = pa.frac.mul(pa.frac).sub(kf.mul(kf).mul(pb.frac).mul(pb.frac));
      const den = kf.mul(pb.frac).sub(pa.frac);
      if (den.n === 0n) throw new Error("Нулевой знаменатель при данных a и b");
      const res = num.div(den).add(mf.mul(pb.frac));
      const signErrorRes = pa.frac.add(kf.add(mf).mul(pb.frac));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.bothVarsPersist = v.k >= 2 && v.m !== v.k && v.m !== -v.k;
      preds.signFlipChangesValue = !res.eq(signErrorRes);
      break;
    }

    case "quad_incomplete_zero_trap": {
      const r = new Frac(-v.b, v.a);
      const rStr = formatAsAnswer(r, "decimal");
      computedAnswer = `${rStr}; 0`;
      preds.negativeDecimalAndZero = r.lt(new Frac(0)) && !r.isInt();
      break;
    }

    case "quad_nonmonic_twin_square_disc": {
      const D = BigInt(v.b * v.b - 4 * v.a * v.c);
      const sqrtD = isqrt(D);
      if (!sqrtD || sqrtD === 0n) throw new Error(`Дискриминант D=${D} не является ненулевым квадратом`);
      const r1 = new Frac(BigInt(-v.b) - sqrtD, BigInt(2 * v.a));
      const r2 = new Frac(BigInt(-v.b) + sqrtD, BigInt(2 * v.a));
      const smaller = r1.lt(r2) ? r1 : r2;
      computedAnswer = formatAsAnswer(smaller, slot.answerType);
      const wrongD = BigInt(v.b * v.b + 4 * v.a * v.c);
      preds.nonUnitLeadNegativeC = v.a >= 2 && v.c < 0;
      preds.wrongSignDiscIsPositiveSquare = wrongD > 0n && isqrt(wrongD) !== null;
      break;
    }

    case "vieta_nonmonic_irrational": {
      const D = BigInt(v.b * v.b - 4 * v.a * v.c);
      const sum = new Frac(-v.b, v.a);
      const prod = new Frac(v.c, v.a);
      const sh = new Frac(v.shift);
      const res = prod.add(sh.mul(sum)).add(sh.mul(sh));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.irrationalRealRoots = D > 0n && isqrt(D) === null;
      preds.nonMonicAndSignSensitive = v.a >= 2 && v.b > 0 && v.shift !== 0 && !prod.isInt();
      break;
    }

    case "rat_eq_extraneous_root": {
      const B = v.p + v.m;
      const C = -(v.m * v.p + v.n);
      const D = BigInt(B * B - 4 * C);
      const sqrtD = isqrt(D);
      if (!sqrtD) throw new Error(`Дискриминант числителя D=${D} не является квадратом`);
      const roots = [
        new Frac(BigInt(-B) - sqrtD, 2n),
        new Frac(BigInt(-B) + sqrtD, 2n)
      ];
      const pF = new Frac(v.p);
      const negPF = new Frac(-v.p);
      const extr = roots.filter(r => r.eq(pF) || r.eq(negPF));
      const valid = roots.filter(r => !r.eq(pF) && !r.eq(negPF));
      if (valid.length !== 1) {
        throw new Error(`Ожидался ровно 1 допустимый корень после отбора по ОДЗ, получено ${valid.length}`);
      }
      computedAnswer = formatAsAnswer(valid[0], slot.answerType);
      preds.hasMandatoryExtraneousRoot = extr.length === 1 && valid.length === 1;
      break;
    }

    case "quad_ineq_neg_lead_int_sum": {
      const D = BigInt(v.b * v.b - 4 * v.a * v.c);
      const sqrtD = isqrt(D);
      if (!sqrtD) throw new Error(`Дискриминант неравенства D=${D} не является квадратом`);
      const rA = new Frac(BigInt(-v.b) - sqrtD, BigInt(2 * v.a));
      const rB = new Frac(BigInt(-v.b) + sqrtD, BigInt(2 * v.a));
      const left = rA.lt(rB) ? rA : rB;
      const right = rA.lt(rB) ? rB : rA;
      const low = Number(left.n / left.d) - 2;
      const high = Number(right.n / right.d) + 2;
      const ints = [];
      for (let k = low; k <= high; k++) {
        const kf = new Frac(k);
        if (!kf.lt(left) && !kf.gt(right)) ints.push(k);
      }
      const sumInts = ints.reduce((acc, x) => acc + x, 0);
      computedAnswer = formatAsAnswer(new Frac(sumInts), slot.answerType);
      preds.negativeLeadAndMixedBounds =
        v.a <= -2 && !left.isInt() && right.isInt() && ints.length >= 4;
      break;
    }

    case "func_parabola_vertex_y": {
      const x0 = new Frac(-v.b, 2 * v.a);
      const y0 = new Frac(v.a)
        .mul(x0)
        .mul(x0)
        .add(new Frac(v.b).mul(x0))
        .add(new Frac(v.c));
      computedAnswer = formatAsAnswer(y0, slot.answerType);
      preds.doubleNegativeVertexTrap =
        v.a <= -2 && x0.isInt() && x0.lt(new Frac(-1));
      break;
    }

    case "oge12_formula_solve_squared": {
      const iSq = new Frac(v.P, v.R);
      const numR = isqrt(iSq.n);
      const denR = isqrt(iSq.d);
      if (!numR || !denR) throw new Error(`Отношение P/R = ${iSq.n}/${iSq.d} не является квадратом рационального числа`);
      const I = new Frac(numR, denR);
      computedAnswer = formatAsAnswer(I, slot.answerType);
      preds.nonIntegerRootAndQuotient = !iSq.isInt() && !I.isInt();
      break;
    }

    case "arith_prog_sum_context": {
      const sn = new Frac((2 * v.a1 + v.d * (v.n - 1)) * v.n, 2);
      computedAnswer = formatAsAnswer(sn, slot.answerType);
      preds.antiBruteForceHorizon = v.n >= 11 && v.d >= 3;
      break;
    }

    case "geom_prog_alternating_sum": {
      let term = BigInt(v.b1);
      let sum = 0n;
      for (let i = 0; i < v.n; i++) {
        sum += term;
        term *= BigInt(v.q);
      }
      computedAnswer = formatAsAnswer(new Frac(sum), slot.answerType);
      preds.alternatingNegativeRatio = v.q <= -2 && v.b1 < 0 && v.n >= 5;
      break;
    }

    case "sys_nonlinear_min_y": {
      const D = BigInt(1 + 4 * (v.a + v.b));
      const sqrtD = isqrt(D);
      if (!sqrtD) throw new Error("Система не имеет рациональных решений");
      const x1 = new Frac(-1n - sqrtD, 2n);
      const x2 = new Frac(-1n + sqrtD, 2n);
      const y1 = new Frac(v.b).sub(x1);
      const y2 = new Frac(v.b).sub(x2);
      const minY = y1.lt(y2) ? y1 : y2;
      computedAnswer = formatAsAnswer(minY, slot.answerType);
      preds.minYFromLargerXAndNotX =
        y2.lt(y1) && !minY.eq(x1) && !minY.eq(x2);
      break;
    }

    case "geom_trapezoid_area_pyth": {
      const d = new Frac(v.b - v.a, 2);
      const hSq = new Frac(v.c * v.c).sub(d.mul(d));
      if (!hSq.isInt() || hSq.n <= 0n) throw new Error("Некорректный квадрат высоты трапеции");
      const hRoot = isqrt(hSq.n);
      if (!hRoot) throw new Error("Высота трапеции не целая");
      const area = new Frac(v.a + v.b, 2).mul(new Frac(hRoot));
      computedAnswer = formatAsAnswer(area, slot.answerType);
      const fullDiffSq = BigInt(v.c * v.c - (v.b - v.a) ** 2);
      preds.pythagoreanHeightTrap =
        hRoot < BigInt(v.c) && (fullDiffSq <= 0n || isqrt(fullDiffSq) === null);
      break;
    }

    case "geom_similar_trapezoid_part": {
      const sBig = new Frac(v.sSmall * (v.p + v.q) ** 2, v.p ** 2);
      const sTrap = sBig.sub(new Frac(v.sSmall));
      computedAnswer = formatAsAnswer(sTrap, slot.answerType);
      preds.asymmetricRatioExactArea = v.p !== v.q && sBig.isInt();
      break;
    }

    case "geom_cyclic_quad_chord_angle": {
      const ans = v.alpha - v.beta;
      computedAnswer = formatAsAnswer(new Frac(ans), slot.answerType);
      preds.differsFromSupplementTraps =
        v.alpha > v.beta &&
        v.alpha < 180 &&
        ans !== 180 - v.alpha &&
        ans !== 180 - v.alpha - v.beta;
      break;
    }

    case "geom_trig_sin_to_adj_hyp": {
      const rSq = BigInt(v.q * v.q - v.p * v.p);
      const r = isqrt(rSq);
      if (!r || r === 0n) throw new Error("Косинус не рационален");
      const ab = new Frac(BigInt(v.ac) * BigInt(v.q), r);
      computedAnswer = formatAsAnswer(ab, slot.answerType);
      preds.wrongSinDivIsInteger =
        BigInt(v.p) !== r && (BigInt(v.ac) * BigInt(v.q)) % BigInt(v.p) === 0n;
      break;
    }

    case "geom_tangent_secant_dist": {
      const abSq = BigInt((v.R + v.d) ** 2 - v.R ** 2);
      const ab = isqrt(abSq);
      if (!ab) throw new Error("Длина касательной не целая");
      computedAnswer = formatAsAnswer(new Frac(ab), slot.answerType);
      const naiveSum = BigInt(v.R ** 2 + v.d ** 2);
      const naiveDiff = BigInt(Math.abs(v.R ** 2 - v.d ** 2));
      preds.secantRadiusTrap =
        v.R !== v.d && isqrt(naiveSum) === null && isqrt(naiveDiff) === null;
      break;
    }

    case "oge_grid_scale_area": {
      const cells = v.w1 * v.h1 + v.w2 * v.h2;
      const areaM2 = cells * v.s * v.s;
      computedAnswer = formatAsAnswer(new Frac(areaM2), slot.answerType);
      preds.nonUnitGridScale = v.s >= 2;
      break;
    }

    case "oge_paving_packs_ceil": {
      const pTile = checkDecOperand(v.tileSide, "tileSide");
      const tileArea = pTile.frac.mul(pTile.frac);
      const totalArea = new Frac(v.L + v.A * v.B);
      const tilesFrac = totalArea.div(tileArea);
      if (!tilesFrac.isInt()) throw new Error("Число плиток не целое");
      const tiles = Number(tilesFrac.n);
      const rem = tiles % v.pack;
      const packs = Math.ceil(tiles / v.pack);
      computedAnswer = formatAsAnswer(new Frac(packs), slot.answerType);
      preds.remainderUnderHalfPack =
        rem > 0 && rem * 2 < v.pack && tileArea.lt(new Frac(1));
      break;
    }

    case "oge_shortest_dist_grid": {
      const hypCells = isqrt(BigInt(v.dx * v.dx + v.dy * v.dy));
      if (!hypCells) throw new Error("Расстояние в клетках не целое");
      computedAnswer = formatAsAnswer(new Frac(BigInt(v.s) * hypCells), slot.answerType);
      preds.nonUnitScalePythagoras = v.s >= 2 && v.dx !== v.dy;
      break;
    }

    case "oge_heating_payback": {
      const gc = checkDecOperand(v.gasCons, "gasCons").frac;
      const gp = checkDecOperand(v.gasPrice, "gasPrice").frac;
      const ec = checkDecOperand(v.elecCons, "elecCons").frac;
      const ep = checkDecOperand(v.elecPrice, "elecPrice").frac;
      const deltaC = new Frac(v.gasInstall - v.elecInstall);
      const deltaH = ec.mul(ep).sub(gc.mul(gp));
      const hours = deltaC.div(deltaH);
      computedAnswer = formatAsAnswer(hours, slot.answerType);
      preds.nonIntegerHourlyDiff =
        deltaC.gt(new Frac(0)) &&
        deltaH.gt(new Frac(0)) &&
        !deltaH.isInt() &&
        hours.isInt();
      break;
    }

    case "oge10_prob_pens": {
      const rem = v.total - v.red - v.green;
      if (rem <= 0 || rem % 2 !== 0) throw new Error("Некорректный остаток синих и чёрных ручек");
      const black = rem / 2;
      const prob = new Frac(v.red + black, v.total);
      computedAnswer = formatAsAnswer(prob, slot.answerType);
      preds.allColorCountsDistinct = new Set([v.red, v.green, black]).size === 3;
      break;
    }

    case "oge21_river_stop_minutes": {
      const tMove = new Frac(v.totalHours).sub(new Frac(v.stayMin, 60));
      const A = tMove.n;
      const B = -2n * tMove.d * BigInt(v.dist);
      const C = -tMove.n * BigInt(v.stream * v.stream);
      const D = B * B - 4n * A * C;
      const sqrtD = isqrt(D);
      if (!sqrtD) throw new Error("Дискриминант уравнения движения не является полным квадратом");
      const candidates = [
        new Frac(-B - sqrtD, 2n * A),
        new Frac(-B + sqrtD, 2n * A)
      ].filter(r => r.gt(new Frac(v.stream)));
      if (candidates.length !== 1) throw new Error("Ожидался единственный корень скорости больше скорости течения");
      const vBoat = candidates[0];
      const directTime = new Frac(v.dist)
        .div(vBoat.sub(new Frac(v.stream)))
        .add(new Frac(v.dist).div(vBoat.add(new Frac(v.stream))));
      if (!directTime.eq(tMove)) throw new Error("Обратная подстановка скорости в исходное уравнение не сошлась");
      computedAnswer = formatAsAnswer(vBoat, slot.answerType);
      preds.nonDecimalMoveTime = tMove.d === 3n && vBoat.isInt();
      break;
    }

    default:
      return null;
  }

  return { computedAnswer, preds, operandWarnings };
}
