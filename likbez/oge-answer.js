// Validate answer shape before recording a mistake. No expression evaluation or fuzzy decimals.
export function normalize(raw) {
  return raw.trim().replaceAll('−','-').replace(/\s*([/;])\s*/g,'$1').replaceAll('.',',');
}
export function parse(q,raw) {
  const value = normalize(raw);
  const expected = normalize(String(q.answer));
  if (q.choices) return !q.choices[Number(value)-1] ? null : value === expected;
  if (expected.includes(';')) {
    const roots = value.split(';');
    if (roots.some(x => !/^[+-]?\d+$/.test(x))) return null;
    return roots.map(Number).join(';') === expected;
  }
  if (expected.includes('/')) {
    if (q.feedback && Object.hasOwn(q.feedback,value)) return false;
    if (!/^-?\d{1,9}\/[1-9]\d{0,8}$/.test(value)) return null;
    const [n,d] = value.split('/').map(Number);
    const [a,b] = expected.split('/').map(Number);
    return /несократим/i.test(q.prompt) ? n === a && d === b : n*b === a*d;
  }
  if (!/^[+-]?\d{1,12}(,\d{1,10})?$/.test(value)) return null;
  return Number(value.replace(',','.')) === Number(expected.replace(',','.'));
}
