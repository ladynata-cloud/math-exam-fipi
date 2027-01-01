// Stable course lesson IDs. The short independent probe never grants a path credit.
export const routes = Object.freeze({
  1: 'round', 4: 'practice-electric', 5: 'practice-probability-opposite', 7: 'graphs',
  9: 'practice-grid-parallelogram', 11: 'practice-pour', 12: 'triangle',
  13: 'practice-cone-area', 14: 'practice-decimal-division', 15: 'practice-percent-reverse',
  16: 'practice-log-value', 17: 'practice-radical-equation', 18: 'numberline',
  20: 'practice-average-speed', 21: 'practice-mushroom-count'
});
export const legacy = number => '/ege-baza/path/index.html#lesson=' + routes[number];
export const canonical = number => 'https://mathexam.space/ege-baza/discovery/' + number + '/';
export const fmt = n => Number(n.toPrecision(12)).toString().replace('.', ',').replace('-', '−');
export const norm = s => String(s).replace(',', '.').replace('−', '-');
export const valid = s => /^-?\d+(\.\d+)?$/.test(norm(s));
export function grade(task, input) {
  if (!valid(input)) return null;
  const x = Number(norm(input));
  if (task.code ? String(task.answer) === input : x === task.answer) return {result:'correct'};
  const trap = task.traps[x];
  return {result:trap ? 'trap-' + x : 'reverse', feedback:trap || task.reverseCheck(x)};
}
export function task(question, answer, hint, traps, reverseCheck) {
  return {question, answer, hint, traps, reverseCheck};
}
