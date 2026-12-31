// Only these entries may become module paths. The first item keeps the original URL.
// The short descriptions name the question, never an answer from the practice set.
export const catalog = {
  14: {
    name:'Стереометрия',
    topics:[
      ['', 'Угол прямой с плоскостью', 'Что происходит с проекцией, если выбрать другую грань?',
        'Если задан наклон отрезка к грани, найди проекции обоих концов. Для обоснования проведи через основание перпендикуляра две пересекающиеся прямые в грани.'],
      ['dihedral', 'Двугранный угол', 'Как измерить угол между двумя гранями на плоском чертеже?'],
      ['distance', 'Расстояние до плоскости', 'Где провести перпендикуляр, чтобы его длину можно было найти?'],
      ['section', 'Сечение тетраэдра', 'Как восстановить форму сечения по направлениям двух рёбер?'],
      ['skew', 'Скрещивающиеся прямые', 'Как сравнить направления прямых, которые не пересекаются?']
    ]
  },
  17: {
    name:'Планиметрия',
    topics:[
      ['', 'Площади в трапеции', 'Когда отношение длин нужно возводить в квадрат?',
        'Посмотри, какие треугольники имеют общую высоту, а какие подобны. В первом случае достаточно сравнить основания. Во втором меняется и высота.'],
      ['circle', 'Окружность на диаметре', 'Как увидеть окружность, если в условии даны только высоты?'],
      ['secant', 'Касательная и секущая', 'Что остаётся неизменным при повороте секущей?'],
      ['median', 'Удвоение медианы', 'Что даст ещё один треугольник по другую сторону от середины?'],
      ['tangents', 'Общая касательная', 'Почему в одном случае радиусы складываются, а в другом вычитаются?']
    ]
  },
  18: {
    name:'Параметры',
    topics:[
      ['', 'Число корней на отрезке', 'Как получить один корень без касания?',
        'При ограничении на x проверь высоты в вершине и на концах. Если параметр сам задаёт границу, сначала упорядочь корни без этого ограничения.'],
      ['degree', 'Степень уравнения', 'Когда квадратное уравнение перестаёт быть квадратным?'],
      ['domain', 'Допустимые значения', 'Что могло потеряться после сокращения дроби?'],
      ['roots', 'Расположение корней', 'Как узнать, по какую сторону от заданного числа находятся оба корня?'],
      ['symmetry', 'Симметрия в системе', 'Сколько точек даёт одно значение после замены переменной?']
    ]
  },
  19: {
    name:'Числа и их свойства',
    topics:[
      ['', 'Оценка и пример', 'Как доказать, что взять больше карточек невозможно?',
        'При запрете на пары удобно разбить набор на группы. Сначала докажи общую верхнюю границу, затем предъяви допустимый выбор, который её достигает.'],
      ['remainders', 'Совместные остатки', 'Когда два разных условия на остатки можно выполнить одновременно?'],
      ['digits', 'Запись числа', 'Что меняется при перестановке цифр и какую роль играет ноль?'],
      ['boxes', 'Уравнения в целых числах', 'Как найти все способы заполнить коробки и не пропустить крайние случаи?'],
      ['invariant', 'Инвариант', 'Можно ли предсказать, чем закончится игра, не зная порядка ходов?']
    ]
  }
};

// Stable, non-thematic order. A link to a card always opens the same condition.
// Never use the order of these arrays to derive a module path from a URL.
const orders = {
  14:[3,6,5,2,9,4,1,8,7,0],
  17:[8,1,4,7,2,5,0,9,6,3],
  18:[4,9,0,3,6,1,8,7,2,5],
  19:[6,5,2,1,8,3,0,9,4,7]
};
// Five previously unseen conditions. The order is independent of the topic list.
const fresh = {
  14:['section','','skew','distance','dihedral'],
  17:['median','tangents','circle','','secant'],
  18:['domain','symmetry','roots','degree',''],
  19:['boxes','digits','invariant','','remainders']
};
export const sheets = [
  {sheet:1, stage:'solve', title:'Самостоятельная работа'},
  {sheet:2, stage:'again', title:'Повторение'},
  {sheet:3, stage:'challenge', title:'Новые задачи'}
];
export const stages = [
  ['try','Опыт'], ['steps','По шагам'], ['solve','Самостоятельно'], ['again','Повторение']
];

// The original two bridge tasks have public URLs. Other lessons keep four stages.
export function lessonStages(n,method) {
  if (method) return stages;
  if (n === 17) return [...stages.slice(0,3), ['again','Новый приём']];
  if (n === 18 || n === 19)
    return [...stages.slice(0,3), ['bridge',n === 18 ? 'Граница' : 'Две суммы'], stages[3]];
  return stages;
}

export function practiceCards(n) {
  const fromLessons = orders[n].map(code => ({
    method:catalog[n].topics[Math.floor(code/2)][0], stage:code%2 ? 'again' : 'solve'
  }));
  const unseen = fresh[n].map(method => ({method,stage:'challenge'}));
  return [...fromLessons,...unseen].map((item,i) => ({...item,card:i+1}));
}

export function readRoute(n, params) {
  const stage = params.get('proof');
  const group = catalog[n];
  if (!Object.hasOwn(catalog,n)) return null;
  if (stage === 'pair-a' || stage === 'pair-b') return {kind:'pair', n, stage};
  if (stage === 'topics') return {kind:'topics', n};
  if (stage === 'quick') return {kind:'lesson', n, method:'', stage};
  if (stage === 'sheet') {
    const chosen = sheets.find(item => String(item.sheet) === params.get('sheet'));
    return {kind:'sheet', n, sheet:chosen?.sheet || 1};
  }
  if (stage === 'mix') {
    const cards = practiceCards(n);
    const selected = cards.find(c => String(c.card) === params.get('card'));
    return selected ? {kind:'mix',n,...selected} : {kind:'topics',n};
  }
  const method = params.get('method') || '';
  if (!lessonStages(n,method).some(([id]) => id === stage)) return null;
  return group.topics.some(([id]) => id === method) ?
    {kind:'lesson', n, method, stage} : {kind:'topics',n};
}

export function getLesson(n, method) {
  if (!Object.hasOwn(catalog,n) || !catalog[n].topics.some(([id]) => id === method))
    throw new Error('Unknown topic');
  return import(`./${n}${method ? '-'+method : ''}.js`);
}

export async function getProblem(n, method) {
  if (!Object.hasOwn(catalog,n) || !fresh[n].includes(method)) throw new Error('Unknown problem');
  const {problems} = await import(`./problems/${n}.js`);
  const task = problems.find(item => item.method === method);
  if (!task) throw new Error('Missing problem');
  return task;
}
