/* Distribution over subtraction. Each task supplies its own two sides. */
(function (global) {
  'use strict';

  const tasks = [
    {groups: 2, inside: 5, add: 1, probe: 2},
    {groups: 3, inside: 4, add: 4},
    {groups: 2, inside: 7, add: 2}
  ];

  function model(task) {
    const {groups, inside, add} = task;
    const constant = groups * inside;
    const root = (constant - add) / (groups + 1);
    return {
      ...task, constant, root,
      equation: groups + '(' + inside + '−x) = x + ' + add,
      expanded: constant + '−' + groups + 'x',
      left: x => groups * (inside - x),
      right: x => x + add
    };
  }

  function integer(text) {
    const normalized = String(text).trim().replace(/−/g, '-');
    if (!/^[+-]?\d+(?:[.,]0+)?$/.test(normalized)) return null;
    const value = Number(normalized.replace(',', '.'));
    return Number.isSafeInteger(value) ? value : null;
  }

  function checkExpansion(task, text) {
    if (/\d\s+\d/.test(String(text))) return 'format';
    const expr = String(text).toLowerCase().replace(/\s+/g, '').replace(/−/g, '-')
      .replace(/х/g, 'x').replace(/(\d)[*·×]x/g, '$1x');
    const constantFirst = /^([+-]?\d+)([+-])(\d*)x$/.exec(expr);
    const variableFirst = /^([+-]?)(\d*)x([+-]\d+)$/.exec(expr);
    let constant, coefficient;
    if (constantFirst) {
      constant = Number(constantFirst[1]);
      coefficient = Number(constantFirst[2] + (constantFirst[3] || '1'));
    } else if (variableFirst) {
      coefficient = Number(variableFirst[1] + (variableFirst[2] || '1'));
      constant = Number(variableFirst[3]);
    } else return 'format';
    if (constant !== task.constant) return 'constant';
    if (coefficient === task.groups) return 'sign';
    if (coefficient === -1) return 'single';
    return coefficient === -task.groups ? 'correct' : 'coefficient';
  }

  const api = {tasks: tasks.map(model), integer, checkExpansion};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.MathExamGroupBalance = api;
})(typeof window === 'object' ? window : globalThis);
