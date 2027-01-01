#!/usr/bin/env node
// scripts/validate-raboty-invariants.mjs

import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WORKSHEETS_5_7, taskPrompt } from "../pedagogam/raboty/templates-5-7.mjs";

// ===========================================================================
// ТОЧНАЯ РАЦИОНАЛЬНАЯ И ДЕСЯТИЧНАЯ АРИФМЕТИКА НА BIGINT
// ===========================================================================

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

class Frac {
  constructor(num, den = 1n) {
    let n = BigInt(num);
    let d = BigInt(den);
    if (d === 0n) throw new Error("Деление на ноль в рациональной дроби");
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    this.n = n / g;
    this.d = d / g;
  }
  add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { return new Frac(this.n * o.d, this.d * o.n); }
  lt(o)  { return this.n * o.d < o.n * this.d; }
  gt(o)  { return this.n * o.d > o.n * this.d; }
  isInt() { return this.d === 1n; }
}

function normMinus(str) {
  return String(str).trim().replace(/[−–—]/g, "-").replace(/\s+/g, " ");
}

function parseDecimal(raw) {
  const s = normMinus(raw);
  if (!/^-?\d+(?:,\d+)?$/.test(s)) {
    throw new Error(`Некорректная запись десятичной дроби: "${raw}"`);
  }
  const hasFakeTrailingZero = s.includes(",") && s.endsWith("0");
  const neg = s.startsWith("-");
  const clean = neg ? s.slice(1) : s;
  const [intStr, fracStr = ""] = clean.split(",");
  const places = fracStr.length;
  const absScaled = BigInt(intStr + fracStr);
  const scaled = neg ? -absScaled : absScaled;
  const scalePow = 10n ** BigInt(places);
  return {
    neg,
    intPart: BigInt(intStr),
    fracStr,
    places,
    absScaled,
    hasFakeTrailingZero,
    frac: new Frac(scaled, scalePow)
  };
}

function formatAsAnswer(frac, answerType) {
  if (answerType === "integer") {
    if (!frac.isInt()) throw new Error(`Ожидался целый ответ, получено ${frac.n}/${frac.d}`);
    return frac.n < 0n ? `−${-frac.n}` : `${frac.n}`;
  }

  if (answerType === "decimal") {
    if (frac.isInt()) {
      throw new Error(`Вырождение десятичного ответа в целое число: ${frac.n}`);
    }
    let d = frac.d;
    let c2 = 0n;
    let c5 = 0n;
    while (d % 2n === 0n) { d /= 2n; c2++; }
    while (d % 5n === 0n) { d /= 5n; c5++; }
    if (d !== 1n) {
      throw new Error(`Дробь ${frac.n}/${frac.d} не представима конечной десятичной дробью`);
    }
    const places = Number(c2 > c5 ? c2 : c5);
    const factor = (2n ** (BigInt(places) - c2)) * (5n ** (BigInt(places) - c5));
    const neg = frac.n < 0n;
    const absScaled = (neg ? -frac.n : frac.n) * factor;
    const padded = absScaled.toString().padStart(places + 1, "0");
    const intPart = padded.slice(0, padded.length - places);
    const fracPart = padded.slice(padded.length - places);
    return `${neg ? "−" : ""}${intPart},${fracPart}`;
  }

  if (answerType === "mixed_fraction") {
    if (frac.isInt() || frac.n < frac.d) {
      throw new Error(`Ожидалось смешанное число > 1, получено ${frac.n}/${frac.d}`);
    }
    const whole = frac.n / frac.d;
    const rem = frac.n % frac.d;
    return `${whole} ${rem}/${frac.d}`;
  }

  throw new Error(`Неизвестный answerType для рационального форматирования: ${answerType}`);
}

function extractPromptNumberTokens(promptText) {
  const norm = normMinus(promptText);
  return norm.match(/-?\d+(?:,\d+)?/g) || [];
}

// ===========================================================================
// РЕШАТЕЛИ И ДИДАКТИЧЕСКИЕ ПРЕДИКАТЫ ПО ТИПАМ ЗАДАНИЙ
// ===========================================================================

function evaluateVariant(slot, v) {
  const preds = {};
  const operandWarnings = [];
  let computedAnswer = "";

  // Integral parameters in these school problems are bounded, so all integer
  // products below (including percentage coefficients) remain exact.
  function checkParameters(value) {
    if (typeof value === "number" && (!Number.isSafeInteger(value) || Math.abs(value) > 10000)) {
      throw new Error("Параметр вне диапазона целых чисел до 10 000");
    }
    if (value && typeof value === "object") Object.values(value).forEach(checkParameters);
  }
  checkParameters(v);

  const checkDecOperand = (str, label) => {
    const p = parseDecimal(str);
    if (p.neg || !p.places) throw new Error(`Ожидается положительная десятичная дробь: ${str}`);
    if (p.hasFakeTrailingZero) {
      operandWarnings.push(`фиктивный ноль на конце десятичного операнда ${label}="${str}"`);
    }
    return p;
  };

  switch (slot.kind) {
    case "dec_add": {
      const pa = checkDecOperand(v.a, "a");
      const pb = checkDecOperand(v.b, "b");
      const res = pa.frac.add(pb.frac);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.diffDecimalLengths = pa.places !== pb.places && pa.places >= 1 && pb.places >= 1;
      preds.carryInTenths = Number(pa.fracStr[0] || 0) + Number(pb.fracStr[0] || 0) >= 10;
      break;
    }

    case "dec_sub": {
      const pa = checkDecOperand(v.a, "a");
      const pb = checkDecOperand(v.b, "b");
      const res = pa.frac.sub(pb.frac);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      const fracA = pa.frac.sub(new Frac(pa.intPart));
      const fracB = pb.frac.sub(new Frac(pb.intPart));
      preds.diffDecimalLengths = pa.places !== pb.places && pa.places >= 1 && pb.places >= 1;
      preds.borrowFromInteger = fracA.lt(fracB) && pa.intPart > pb.intPart;
      break;
    }

    case "dec_mul_leading_zero": {
      const pa = checkDecOperand(v.a, "a");
      const pb = checkDecOperand(v.b, "b");
      const res = pa.frac.mul(pb.frac);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.leadingZeroAfterComma = res.gt(new Frac(0)) && res.lt(new Frac(1, 10));
      preds.noTrailingZeroCollapse = (pa.absScaled * pb.absScaled) % 10n !== 0n;
      preds.carryInUnits = Number(pa.absScaled % 10n) * Number(pb.absScaled % 10n) >= 10;
      break;
    }

    case "dec_div_int_append_zero": {
      const pa = checkDecOperand(v.a, "a");
      const n = BigInt(v.n);
      if (n <= 1n) operandWarnings.push(`вырожденный делитель n=${v.n}`);
      const res = pa.frac.div(new Frac(n));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.quotientLessThanOne = pa.frac.lt(new Frac(n));
      preds.requiresZeroAppend = pa.absScaled % n !== 0n && (pa.absScaled * 10n) % n === 0n;
      break;
    }

    case "dec_div_shift_append": {
      const pa = checkDecOperand(v.a, "a");
      const pb = checkDecOperand(v.b, "b");
      const res = pa.frac.div(pb.frac);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.shiftAppendsZero = pb.places > pa.places;
      preds.nonTableDigits = pa.absScaled % pb.absScaled !== 0n;
      break;
    }

    case "dec_mul_int": {
      const pa = checkDecOperand(v.a, "a");
      const factor = BigInt(v.n);
      const res = pa.frac.mul(new Frac(factor));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.nonUnitMultiplier = factor > 1n && pa.places === 1;
      preds.carryInUnits = (pa.absScaled % 10n) * factor >= 10n;
      break;
    }

    case "dec_error_align": {
      const pa = checkDecOperand(v.a, "a");
      const pb = checkDecOperand(v.b, "b");
      const res = pa.frac.add(pb.frac);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      const maxPlaces = Math.max(pa.places, pb.places);
      const fakeSum = (pa.absScaled + pb.absScaled).toString().padStart(maxPlaces + 1, "0");
      const expectedFake =
        fakeSum.slice(0, fakeSum.length - maxPlaces) + "," + fakeSum.slice(fakeSum.length - maxPlaces);
      preds.fakeMatchesMisalignedSum = expectedFake === v.fake && pa.places !== pb.places;
      break;
    }

    case "nat_order_trap": {
      const res = new Frac(BigInt(v.a) + BigInt(v.b) * BigInt(v.c));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.roundSumTrap = (v.a + v.b) % 10 === 0 && v.b > 1 && v.c > 1;
      break;
    }

    case "nat_sub_across_zeros": {
      const res = new Frac(BigInt(v.a) - BigInt(v.b));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.doubleZeroMiddleAndUnitBorrow =
        String(v.a).includes("00") && (v.a % 10) < (v.b % 10) && v.a > v.b;
      break;
    }

    case "nat_div_mid_zero": {
      const res = new Frac(BigInt(v.a), BigInt(v.b));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.zeroInMiddleOfQuotient = v.b > 1 &&
        computedAnswer.length === 3 && computedAnswer[1] === "0" && computedAnswer[2] !== "0";
      break;
    }

    case "nat_div_ceil_word": {
      const rem = v.total % v.cap;
      const ans = (BigInt(v.total) + BigInt(v.cap) - 1n) / BigInt(v.cap);
      computedAnswer = formatAsAnswer(new Frac(ans), slot.answerType);
      preds.remainderUnderHalfCapacity = rem > 0 && rem * 2 < v.cap;
      break;
    }

    case "int_minus_mixed": {
      const res = new Frac(v.whole).sub(new Frac(v.mWhole * v.den + v.num, v.den));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.properIrreduciblePart =
        v.num > 0 && v.num < v.den && gcd(BigInt(v.num), BigInt(v.den)) === 1n;
      break;
    }

    case "frac_ray_cells": {
      const res = new Frac(v.unitCells).mul(new Frac(v.num, v.den));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.nonUnitProperFraction =
        v.num > 1 &&
        v.num < v.den &&
        gcd(BigInt(v.num), BigInt(v.den)) === 1n &&
        v.unitCells % v.den === 0 &&
        v.unitCells !== v.den;
      break;
    }

    case "frac_order_three": {
      const mapped = v.items.map(([n, d]) => ({ label: `${n}/${d}`, n, d, f: new Frac(n, d) }));
      const givenStr = mapped.map(x => x.label).join("; ");
      const sorted = [...mapped].sort((a, b) => (a.f.lt(b.f) ? -1 : a.f.gt(b.f) ? 1 : 0));
      const revStr = [...sorted].reverse().map(x => x.label).join("; ");
      const byDenomStr = [...mapped].sort((a, b) => a.d - b.d).map(x => x.label).join("; ");
      computedAnswer = sorted.map(x => x.label).join("; ");
      preds.notAlreadySortedOrReversed = mapped.length === 3 && sorted.every((x, i) => !i || sorted[i - 1].f.lt(x.f)) && givenStr !== computedAnswer && givenStr !== revStr;
      preds.digitOrderDeceptive = byDenomStr !== computedAnswer &&
        mapped.every(({ n, d }) => n > 0 && n < d && gcd(BigInt(n), BigInt(d)) === 1n);
      break;
    }

    case "frac_add_noncoprime": {
      const res = new Frac(v.n1, v.d1).add(new Frac(v.n2, v.d2));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.nonCoprimeDenoms =
        gcd(BigInt(v.d1), BigInt(v.d2)) > 1n && v.d1 % v.d2 !== 0 && v.d2 % v.d1 !== 0;
      preds.crossesOne = res.gt(new Frac(1)) && res.lt(new Frac(2)) && !res.isInt();
      break;
    }

    case "mixed_sub_borrow": {
      const f1 = new Frac(v.w1 * v.d1 + v.n1, v.d1);
      const f2 = new Frac(v.w2 * v.d2 + v.n2, v.d2);
      const res = f1.sub(f2);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.nonCoprimeDenoms =
        gcd(BigInt(v.d1), BigInt(v.d2)) > 1n && v.d1 % v.d2 !== 0 && v.d2 % v.d1 !== 0;
      preds.mandatoryBorrow = new Frac(v.n1, v.d1).lt(new Frac(v.n2, v.d2));
      break;
    }

    case "frac_whole_from_rem": {
      const res = new Frac(v.remVal).div(new Frac(v.den - v.num, v.den));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.asymmetricParts = v.num > 0 && v.num < v.den && v.num !== v.den - v.num;
      preds.wrongDivByPrintedFracIsInteger = (v.remVal * v.den) % v.num === 0;
      break;
    }

    case "frac_mediant_error": {
      const res = new Frac(v.n1, v.d1).add(new Frac(v.n2, v.d2));
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.bothSummandsOverHalf = 2 * v.n1 > v.d1 && 2 * v.n2 > v.d2 && v.n1 < v.d1 && v.n2 < v.d2;
      break;
    }

    case "pct_part_of_whole": {
      const res = new Frac(v.pct * v.base, 100);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.nonTrivialPercent = v.base > 1 && v.pct > 1 && v.pct < 100 && ![10, 20, 25, 50, 75, 100].includes(v.pct);
      break;
    }

    case "pct_restore_before_discount": {
      const res = new Frac(v.newPrice * 100, 100 - v.discountPct);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.wrongAddPctIsInteger = v.discountPct > 0 && v.discountPct < 100 && (v.newPrice * (100 + v.discountPct)) % 100 === 0;
      break;
    }

    case "pct_growth_rate": {
      const res = new Frac((v.newPrice - v.oldPrice) * 100, v.oldPrice);
      preds.increasingPrice = v.newPrice > v.oldPrice && v.oldPrice > 1;
      computedAnswer = formatAsAnswer(res, slot.answerType);
      break;
    }

    case "pct_two_step_sym": {
      const res = new Frac(BigInt(v.price) * BigInt(100 + v.pct) * BigInt(100 - v.pct), 10000n);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.strictDropBelowInitial = res.isInt() && res.lt(new Frac(v.price));
      break;
    }

    case "pct_two_step_compound": {
      const res = new Frac((100 + v.p1) * (100 + v.p2) - 10000, 100);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.differsFromNaiveSum = res.isInt() && res.gt(new Frac(v.p1 + v.p2));
      break;
    }

    case "eq_subtrahend_neg": {
      const res = new Frac(v.a - v.b, v.k);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.negativeRootNonUnitCoeff = v.k >= 2 && v.a < v.b && res.isInt();
      break;
    }

    case "eq_minus_parens": {
      const coeff = v.p - v.k * v.m;
      const res = new Frac(v.r - v.k * v.n, coeff);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.nonUnitCoeff = Math.abs(coeff) >= 2;
      preds.signErrorGivesIntegerRoot = v.k > 1 && v.m > 1 && (v.r + v.k * v.n) % coeff === 0;
      break;
    }

    case "eq_both_sides_dec": {
      const coeff = v.a - v.c;
      const res = new Frac(v.b + v.d, coeff);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.nonUnitCoeff = Math.abs(coeff) >= 2;
      preds.nonIntegerFiniteDecimal = v.a > 1 && v.c > 1 && !res.isInt();
      break;
    }

    case "eq_parens_neg_transfer": {
      const leftCoeff = v.a - v.c;
      const res = new Frac(-v.a * v.b - v.c * v.d, leftCoeff);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.negativeLeftCoeff = v.a > 1 && v.c > 1 && leftCoeff <= -2;
      break;
    }

    case "eq_fractions_rhs": {
      // (5x + a)/6 − (x − b)/2 = k  =>  2x + a + 3b = 6k
      const res = new Frac(6 * v.k - v.a - 3 * v.b, 2);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.forgotScaleRhsIsInteger = (v.k - v.a - 3 * v.b) % 2 === 0;
      preds.forgotSignFlipIsInteger = (6 * v.k - v.a + 3 * v.b) % 2 === 0;
      break;
    }

    case "eq_word_transfer": {
      const denom = v.ratio - 1;
      const res = new Frac(2 * v.moved, denom);
      computedAnswer = formatAsAnswer(res, slot.answerType);
      preds.oneSideForgotAddGivesInteger = v.ratio >= 4 && v.moved % denom === 0;
      break;
    }

    case "tg_vertex_map": {
      const letters1 = v.tri1.split("");
      const letters2 = v.tri2.split("");
      const givenEntries = Object.entries(v.given);
      const sumGiven = givenEntries.reduce((acc, [, val]) => acc + val, 0);
      const thirdLetter = letters1.find(ch => !(ch in v.given));
      const angles1 = { ...v.given, [thirdLetter]: 180 - sumGiven };
      const angles2 = {};
      letters2.forEach((ch, idx) => {
        angles2[ch] = angles1[letters1[idx]];
      });
      const ans = angles2[v.askMinuend] - angles2[v.askSubtrahend];
      computedAnswer = formatAsAnswer(new Frac(ans), slot.answerType);
      const vals = Object.values(angles1);
      preds.allThreeAnglesDistinct = vals.length === 3 && new Set(vals).size === 3 && vals.every(x => x > 0);
      // При любой другой паре вершин второго треугольника разность отличается
      const otherDiffs = [];
      for (const p of letters2) {
        for (const q of letters2) {
          if (p !== q && !(p === v.askMinuend && q === v.askSubtrahend)) {
            otherDiffs.push(angles2[p] - angles2[q]);
          }
        }
      }
      preds.permutationChangesAnswer = !otherDiffs.includes(ans);
      break;
    }

    case "tg_sas_angle": {
      const [s1a, s1b] = v.pair1;
      const [s2a, s2b] = v.pair2;
      const common1 = [...s1a].find(ch => s2a.includes(ch));
      const common2 = [...s1b].find(ch => s2b.includes(ch));
      computedAnswer = `∠${common1} = ∠${common2}`;
      preds.angleStrictlyBetweenSides = Boolean(common1 && common2) &&
        [s1a + s2a, s1b + s2b].every(s => s.length === 4 && new Set(s).size === 3);
      break;
    }

    case "tg_asa_perimeter": {
      const ob = v.AB / 2;
      const od = v.P - ob - v.BD;
      computedAnswer = formatAsAnswer(new Frac(od), slot.answerType);
      preds.validTriangleInequality =
        v.AB % 2 === 0 &&
        ob + v.BD > od &&
        ob + od > v.BD &&
        v.BD + od > ob;
      preds.distinctTriangleSides = new Set([ob, v.BD, od]).size === 3;
      break;
    }

    case "tg_sss_kite": {
      const ans = 180 - v.alpha - v.gamma;
      computedAnswer = formatAsAnswer(new Frac(ans), slot.answerType);
      preds.allThreeAnglesDistinct =
        v.alpha > 0 && v.gamma > 0 && ans > 0 && new Set([v.alpha, v.gamma, ans]).size === 3;
      break;
    }

    default:
      throw new Error(`Неизвестный тип задания slot.kind="${slot.kind}"`);
  }

  if (slot.invariants.includes("answerNotInPrompt")) {
    const promptNums = extractPromptNumberTokens(v.prompt);
    const normAns = normMinus(computedAnswer);
    preds.answerNotInPrompt = !promptNums.includes(normAns);
  }

  return { computedAnswer, preds, operandWarnings };
}

// ===========================================================================
// ЗАПУСК АУДИТА ВСЕХ КОМПЛЕКТОВ
// ===========================================================================

export function validateAllWorksheets(worksheets = WORKSHEETS_5_7) {
  const errors = [];
  const reportRows = [];
  const prompts = new Set();

  if (!worksheets.length || new Set(worksheets.map(w => w.id)).size !== worksheets.length) {
    errors.push("Пустой набор или повторный идентификатор работы.");
  }
  for (const ws of worksheets) {
    if (!ws.slots?.length) {
      errors.push(`[${ws.id}] Не заданы задания.`);
      continue;
    }
    if (!ws.diaryPrompt || ws.diaryPrompt.length < 20) {
      errors.push(`[${ws.id}] Отсутствует контрольная формулировка для ЭЖД (diaryPrompt).`);
    }

    for (const [index, slot] of ws.slots.entries()) {
      const prefix = `[${ws.id} · №${slot.num}]`;

      if (!Array.isArray(slot.variants) || slot.variants.length !== 4) {
        errors.push(`${prefix} Ожидалось строго 4 варианта, найдено: ${slot.variants?.length ?? 0}`);
        continue;
      }
      if (slot.num !== index + 1 || !Number.isInteger(slot.points) || slot.points < 1) {
        errors.push(`${prefix} Проверьте номер и баллы.`);
      }
      if (!Array.isArray(slot.invariants) || !slot.invariants.length) {
        errors.push(`${prefix} Требуется хотя бы один инвариант.`);
        continue;
      }
      if (!slot.teacherTrap) {
        errors.push(`${prefix} Не заполнено описание ловушки для учителя (teacherTrap).`);
      }

      const normAnswers = [];
      const displayAnswers = [];

      slot.variants.forEach((v, idx) => {
        const vTag = `${prefix} В${idx + 1}`;
        try {
          if (taskPrompt(slot.kind, v) !== v.prompt) throw new Error("Условие не совпадает с данными задания");
          if (prompts.has(v.prompt)) errors.push(`${vTag}: Повторяющееся условие.`);
          prompts.add(v.prompt);
          const { computedAnswer, preds, operandWarnings } = evaluateVariant(slot, v);

          for (const w of operandWarnings) {
            errors.push(`${vTag}: Вырожденный операнд — ${w}`);
          }

          if (normMinus(computedAnswer) !== normMinus(v.answer)) {
            errors.push(
              `${vTag}: Расхождение ключа! В шаблоне "${v.answer}", точный расчёт дал "${computedAnswer}".`
            );
          }

          if (slot.answerType === "decimal" && normMinus(v.answer).endsWith("0") && v.answer.includes(",")) {
            errors.push(`${vTag}: Фиктивный хвостовой ноль в десятичном ответе "${v.answer}".`);
          }

          // Every computed predicate is mandatory, even if its name was
          // accidentally dropped from the template.
          for (const inv of new Set([...slot.invariants, ...Object.keys(preds)])) {
            if (preds[inv] !== true) {
              errors.push(`${vTag}: Нарушен дидактический инвариант "${inv}" (значение: ${preds[inv]}).`);
            }
          }

          normAnswers.push(normMinus(computedAnswer));
          displayAnswers.push(v.answer);
        } catch (err) {
          errors.push(`${vTag}: Ошибка вычисления — ${err.message}`);
          displayAnswers.push("ERR");
        }
      });

      // Проверка попарного различия всех 4 ответов в одном номере
      if (new Set(normAnswers).size !== 4) {
        errors.push(
          `${prefix} Коллизия ответов между вариантами (нарушена защита от списывания): [${displayAnswers.join(" | ")}]`
        );
      }

      reportRows.push({
        wsId: ws.id,
        num: slot.num,
        invariants: slot.invariants.join(", "),
        answers: displayAnswers
      });
    }
  }

  return { ok: errors.length === 0, errors, reportRows };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { ok, errors, reportRows } = validateAllWorksheets();
  if (!ok) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else if (process.argv[2] === "--json") {
    const id = process.argv[3];
    const result = id ? WORKSHEETS_5_7.find(ws => ws.id === id) : WORKSHEETS_5_7;
    if (!result) throw new Error(`Неизвестный комплект: ${id}`);
    console.log(JSON.stringify(result));
  } else {
    // The existing bank has its own exact recomputation and subject checks.
    // Its generator reads the new decimal template via --json, never via this path.
    execFileSync("python3", ["tools/check_school_edition.py"], {
      cwd: fileURLToPath(new URL("../", import.meta.url)), stdio: "inherit"
    });
    console.log("Комплект | № | В1 | В2 | В3 | В4 | Инварианты");
    for (const r of reportRows) console.log([r.wsId, r.num, ...r.answers, r.invariants].join(" | "));
    console.log(`Проверено комплектов: ${WORKSHEETS_5_7.length}. Заданий: ${reportRows.length * 4}. Ошибок: 0.`);
  }
}
