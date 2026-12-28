'use strict';

function independentPracticeFeedback(kind, task, entered) {
  if (kind === 'inscribed') {
    if (entered === task.answer * 2) {
      return 'Ты записал меру дуги AB. Раздели её пополам, чтобы найти вписанный угол ∠ACB.';
    }
    if (entered === task.answer * 4) {
      return 'Ты удвоил меру дуги AB. Чтобы найти вписанный угол ∠ACB, её нужно делить пополам.';
    }
    return 'Найди в условии меру дуги AB, которая не содержит C, и возьми её половину.';
  }

  const pa = task.steps[0].answer;
  if (entered === pa) {
    return 'Ты взял только один отрезок. Найди PB и прибавь его к PA.';
  }
  if (entered === pa / 2) {
    return 'Делить PA пополам здесь не нужно. Касательные проведены из одной точки P. Сравни длины PA и PB, затем сложи их.';
  }
  if (entered === pa * pa) {
    return 'Это результат умножения равных длин. Запись PA + PB просит сложить две длины.';
  }
  return 'Начни с PB. Сравни длины отрезков касательных, проведённых из одной точки P, затем сложи PA и PB.';
}
