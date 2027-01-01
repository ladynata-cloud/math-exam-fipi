// Для параллелей 10–11. В каждой строке проверяем и результат, и условие отбора.
const tasks = [
  ['trig', 'Сколько полных периодов проходит аргумент?', 'Учтите обе серии корней. На границах отрезка синус равен нулю.',
    [2, 3, 4, 5], [4, 6, 8, 10], k => `Сколько корней уравнения sin(${k}x) = 1/2 лежит на отрезке [0, 2π]?`],
  ['power', 'Какое основание позволяет сравнить показатели?', 'Сначала представьте правую часть как степень двойки. Проверьте знак при переносе свободного члена.',
    [3, 5, 7, 9], [3, 4, 5, 6], k => `Найдите корень уравнения 2²ˣ⁻³ = ${2**k}.`],
  ['log', 'Для каких x определены оба логарифма?', 'При переходе к произведению остаются ограничения на каждый множитель. Отрицательный корень не подходит.',
    [3, 4, 5, 6], [5, 6, 7, 8], k => `Решите уравнение log₂(x − ${k}) + log₂(x + ${k}) = log₂ ${4*k+4}. Обоснуйте отбор корней.`],
  ['derivative', 'В каких точках нужно сравнить значения функции?', 'Проверьте концы отрезка и внутреннюю точку с нулевой производной. В ответе требуется значение функции.',
    [2, 3, 4, 5], [11, 16, 23, 32], k => `Найдите наибольшее значение функции f(x) = −x² + ${2*k}x + 7 на отрезке [1, 7]. Используйте производную.`],
  ['volume', 'Как получить высоту конуса из данных сечения?', 'В осевом сечении высота делит основание пополам. Образующая служит гипотенузой. Для объёма конуса нужен множитель 1/3.',
    [[3,5],[6,10],[9,15],[12,20]], [12,96,324,768], ([r,l]) => `Диаметр основания прямого кругового конуса равен ${2*r} см, образующая равна ${l} см. Найдите объём в см³, делённый на π. Начертите осевое сечение и отметьте прямой угол.`]
];
export const senior = {
  id:'ege10-11', grade:'10–11 классы', umk:['Все УМК'], title:'ЕГЭ. Уравнения, производная и объём конуса',
  durationMin:35, kindLabel:'Практикум',
  diaryPrompt:'Запишите в тетради, какие ограничения нужно сохранить при сложении двух логарифмов и как они влияют на выбор корня.',
  slots:tasks.map(([kind,question,teacherTrap,values,answers,text],i)=>({
    num:i+1,points:2,kind,question,teacherTrap,answerType:'integer',invariants:['nontrivial','admissible'],
    variants:values.map((k,j)=>({k, prompt:text(k), answer:String(answers[j])}))
  }))
};

export function evaluateSenior(slot, {k}) {
  let answer, admissible;
  switch(slot.kind) {
    case 'trig':
      answer = 2*k;
      admissible = Number.isInteger(k) && k>=2;
      break;
    case 'power':
      answer = (k+3)/2;
      admissible = 2**(2*answer-3)===2**k && k>1;
      break;
    case 'log':
      answer = Math.sqrt(k*k+4*k+4);
      admissible = answer>k && (-answer-k)<0 && (answer-k)*(answer+k)===4*k+4;
      break;
    case 'derivative':
      answer = k*k+7;
      admissible = k>1 && k<7 && answer>Math.max(6+2*k,-42+14*k);
      break;
    case 'volume': {
      const [r,l] = k;
      const height = Math.sqrt(l*l-r*r);
      answer = r*r*height/3;
      admissible = l>r && r>1 && Number.isInteger(height);
      break;
    }
    default: return null;
  }
  return {computedAnswer:String(answer),preds:{nontrivial:Number.isInteger(answer)&&answer>1,admissible},operandWarnings:[]};
}
