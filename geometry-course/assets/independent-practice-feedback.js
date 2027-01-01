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

  const near = n => typeof entered === 'number' && Math.abs(entered-n)<0.00051;
  const result = task.answer;
  const {target, b, c, correction} = task.meta || {};
  if (kind==='area' && near(result/100)) return 'Ты применил коэффициент для длины. Сколько рядов по 100 сантиметровых квадратов помещается в квадратном метре?';
  if (['area-triangle','area-trapezoid','area-sine'].includes(kind) && near(2*result)) return 'Такую площадь дают две копии фигуры. Найди площадь одной копии.';
  if (kind==='similarity' && near(result/Math.sqrt(task.steps[0].answer))) return 'Ты увеличил только одно измерение. Во сколько раз увеличилась и высота?';
  if (kind==='scale-area' && near(result*task.steps[0].answer)) return 'Для периметра нужен коэффициент длин. Извлеки корень из отношения площадей.';
  if (kind==='sine-rule' && target==='radius' && near(2*result)) return 'Это диаметр описанной окружности. Как из него получить радиус?';
  if (kind==='sine-rule' && target==='diameter' && near(result/2)) return 'Получился радиус. В условии просят диаметр.';
  if (kind==='radius' && near(result/2)) return 'Ты указал длину от центра до окружности. Сколько таких частей у хорды через центр?';
  if (kind==='arc' && near(result/2)) return 'Проверь длину полной окружности. Число π умножают на диаметр.';
  if (kind==='cosine-rule' && target==='length') {
    if(near(Math.sqrt(b*b+c*c-correction))) return 'Проверь знак косинуса данного угла. Его вычитают вместе с множителем 2bc.';
    if(near(result*result)) return 'Это квадрат длины. Найди положительный корень.';
  }
  if (['adjacent','parallel-angles','cyclic'].includes(kind) && near(180-result)) return 'Ты повторил данный угол. Какая величина дополнит его до развёрнутого угла?';
  if (kind==='projection' && near(result**2)) return 'Ты нашёл квадрат высоты. Извлеки положительный корень.';
  if (kind==='pythagoras' && typeof result==='number' && near(result**2)) return 'Ты получил квадрат стороны. Извлеки положительный корень.';
  if (kind==='parallel') return 'Сравни меры накрест лежащих углов. При каком соотношении прямые параллельны?';
  if (kind==='similarity-signs') return 'Восстанови третий угол каждого треугольника и сравни два набора углов.';
  if (kind!=='tangent') return '';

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

if(typeof module!=='undefined')module.exports=independentPracticeFeedback;

if(typeof window!=='undefined')window.independentPracticeFeedback=independentPracticeFeedback;
