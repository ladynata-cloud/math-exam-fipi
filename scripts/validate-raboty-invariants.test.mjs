import assert from "node:assert/strict";
import test from "node:test";
import { WORKSHEETS_5_7, taskPrompt } from "../pedagogam/raboty/templates-5-7.mjs";
import { renderWorksheetHtml } from "../pedagogam/raboty/render-print-html.mjs";
import { validateAllWorksheets } from "./validate-raboty-invariants.mjs";

test("all six kits have complete variants with distinct, independently calculated keys", () => {
  const { ok, reportRows, errors } = validateAllWorksheets();
  assert.equal(ok, true, errors.join("\n"));
  assert.deepEqual(WORKSHEETS_5_7.map(ws => ws.slots.length), [7, 8, 6, 5, 6, 4]);
  assert.equal(reportRows.length, 36);
  for (const row of reportRows) assert.equal(new Set(row.answers).size, 4);
});

function corrupt(kind, update, message) {
  const ws = structuredClone(WORKSHEETS_5_7.find(w => w.slots.some(s => s.kind === kind)));
  const slot = ws.slots.find(s => s.kind === kind);
  update(slot.variants[0], slot);
  const { ok, errors } = validateAllWorksheets([ws]);
  assert.equal(ok, false);
  assert.match(errors.join("\n"), message);
}

test("reject partial kits, missing constraints, repeated keys and prompt drift", () => {
  corrupt("dec_add", (_, slot) => slot.variants.pop(), /4 варианта/);
  corrupt("dec_add", (_, slot) => slot.invariants.splice(0), /хотя бы один инвариант/);
  corrupt("dec_add", (v, slot) => Object.assign(v, slot.variants[1]), /Коллизия ответов/);
  corrupt("dec_add", v => v.answer = "4,81", /Расхождение ключа/);
  corrupt("dec_add", v => v.prompt = "Вычислите: 3,7 − 0,48.", /Условие не совпадает/);
});

// These mutations keep the key mathematically correct. Each must still fail
// because a single variant no longer exercises the intended operation.
for (const [kind, values, message] of [
  ["dec_add", { a: "3,4", answer: "3,88" }, /carryInTenths/],
  ["dec_sub", { a: "5,8", answer: "4,33" }, /borrowFromInteger/],
  ["dec_mul_int", { n: 1, answer: "2,7" }, /nonUnitMultiplier/],
  ["dec_mul_leading_zero", { a: "0,34", answer: "0,102" }, /leadingZeroAfterComma/],
  ["dec_div_int_append_zero", { a: "3,0", n: 3, answer: "1" }, /в целое число/],
  ["dec_div_int_append_zero", { a: "1,2", answer: "0,2" }, /requiresZeroAppend/],
  ["dec_div_shift_append", { a: "1,0", answer: "25" }, /фиктивный ноль/],
  ["frac_order_three", { items: [[7, 12], [3, 4], [5, 6]] }, /notAlreadySortedOrReversed/],
  ["pct_growth_rate", { newPrice: 360, answer: "−10" }, /increasingPrice/],
  ["eq_minus_parens", { p: 5, answer: "9" }, /nonUnitCoeff/],
  ["tg_asa_perimeter", { P: 32, answer: "17" }, /validTriangleInequality/],
  ["tg_sss_kite", { alpha: 50, answer: "80" }, /allThreeAnglesDistinct/]
]) {
  test(`${kind} rejects loss of ${message.source}`, () => {
    corrupt(kind, v => {
      Object.assign(v, values);
      v.prompt = taskPrompt(kind, v);
    }, message);
  });
}

test("student pages omit the teacher's key and notes", () => {
  for (const ws of WORKSHEETS_5_7) {
    for (const mode of ["compact", "work", "keys"]) {
      const html = renderWorksheetHtml(ws.id, mode);
      assert.equal(html.includes("Лист учителя"), mode === "keys");
      for (const slot of ws.slots) {
        assert.equal(html.includes(slot.teacherTrap), mode === "keys");
        for (const v of slot.variants) assert.equal(html.includes(v.prompt), mode !== "keys");
      }
    }
  }
  assert.throws(() => renderWorksheetHtml("unknown"));
  assert.throws(() => renderWorksheetHtml("arith-decimals", "unknown"));
});
