// For each printed entry: 3 practice problems, 2 independent checks, 2 delayed recalls.
// This suggests a useful operation to practise, never a diagnosis from a final answer.
function row(practice, check1 = practice, check2 = check1, recall1 = practice, recall2 = recall1) {
  return [practice, practice, practice, check1, check2, recall1, recall2];
}
export const bookSkills = {
  '01': row('part-whole'),
  '02': row('outside-angle'),
  '03': row('percent-part', 'percent-part', 'percent-share', 'percent-part', 'percent-share'),
  '04': row('area-scale', 'area-scale', 'round-meaning'),
  '05': row('length-scale'),
  '06': row('fence-length'),
  '07': row('paper-halves', 'round-meaning', 'paper-halves'),
  '08': row('paper-halves'),
  '09': row('grid-diagonal', 'grid-diagonal', 'squares-table'),
  '10': row('time-units', 'time-units', 'time-to-hours-frac'),
  '11': row('decimal-shift'),
  '12': row('extra-cost'),
  '13': row('percent-part'),
  '14': row('order-ops-trap'),
  '15': row('decimal-columns'),
  '16': row('frac-common-den'),
  '17': row('simplify-fraction', 'simplify-fraction', 'proportion-cross'),
  '18': row('inverse-product'),
  '19': row('left-to-right'),
  '20': row('single-product'),
  '21': row('tens-product'),
  '22': row('tenths-division'),
  '23': row('decimal-shift'),
  '24': row('exact-division'),
  '25': row('remainder'),
  '26': row('exact-division'),
  '27': row('long-division', 'long-division', 'exact-division'),
  '28': row('long-division', 'long-division', 'long-division', 'zero-mid', 'inverse-product'),
  '29': row('quotient-digit', 'remainder', 'quotient-digit'),
  '30': row('two-digit-divisor'),
  '31': row('remainder', 'remainder', 'round-meaning'),
  '32': row('zero-mid'),
  '33': row('split-product'),
  '34': row('equal-groups'),
  '35': row('times-table'),
  '36': row('times-table', 'times-table', 'inverse-product', 'times-table', 'inverse-product'),
  '37': row('friendly-product', 'friendly-product', 'inverse-product'),
  '38': row('inverse-product'),
  '39': row('neg-add-sub'),
  '40': row('line-distance', 'neg-add-sub', 'line-distance'),
  '41': row('order-ops-trap'),
  '42': row('percent-part', 'percent-part', 'proportion-cross', 'percent-part', 'percent-share'),
  '43': row('percent-multiplier', 'percent-multiplier', 'percent-whole', 'percent-multiplier', 'percent-whole'),
  '44': row('percent-share', 'percent-share', 'percent-part'),
  '45': row('percent-whole', 'percent-share', 'percent-whole'),
  '46': row('percent-share'),
  '47': row('percent-whole'),
  '48': row('proportion-cross', 'proportion-cross', 'part-whole'),
  '49': row('round-meaning'),
  '50': row('square-units'),
  '51': row('time-units'),
  '52': row('order-ops-trap'),
  '53': row('frac-to-dec-blank', 'frac-to-dec-blank', 'simplify-fraction', 'frac-to-dec-blank', 'one-minus-dec'),
  '55': row('square-formula', 'formula-isolate', 'square-formula'),
  '56': row('ineq-div-neg'),
  '57': row('fencepost-steps', 'fencepost-steps', 'neg-step-seq'),
  '59': row('sub-180-90', 'part-whole', 'sub-180-90'),
  '60': row('half-product-cancel', 'area-scale', 'half-product-cancel'),
  '61': row('square-roots', 'odz-denom', 'root-product'),
  '62': row('catch-up', 'frac-common-den', 'time-to-hours-frac'),
  '63': row('square-roots', 'hole-domain', 'coord-xy-sign'),
  '64': row('squares-table'),
  '67': row('part-whole', 'frac-common-den', 'compound-frac'),
  '69': row('root-of-square', 'root-of-square', 'sqrt-product'),
  '71': row('triangle-bounds'),
  d01: row('squares-table'),
  d02: row('half-odd-dec', 'arc-angle', 'sub-180-90'),
  d03: row('matching-sides', 'proof-chain'),
  d04: row('linear-transfer'),
  d05: row('quotient-digit', 'remainder', 'quotient-digit'),
  d06: row('coord-xy-sign', 'coord-xy-sign', 'linear-transfer', 'coord-xy-sign', 'linear-transfer'),
  d07: row('linear-bracket', 'linear-bracket', 'linear-bracket', 'linear-bracket', 'linear-transfer'),
  d08: ['round-tens','round-tens','round-hundreds','round-hundreds','round-tens','round-tens','round-hundreds'],
  d09: row('round-tens'),
  d10: row('round-hundreds'),
  roots: row('sqrt-bounds')
};

// Omit a near-copy of the current calculation, including commuted operands
// and cases where an intermediate calculation would give the required answer.
// These are 0-based variants of the shared exam bank. Other pages keep all six.
const skip = {
  '09': {4:1},               // same right triangle, with a different side missing
  '10': {0:1, 4:3, 5:1},    // 45 minutes ↔ 0.75 h
  '16': {0:0},               // 1/6 + 1/4
  '48': {5:4},               // x/18 = 7/6
  '53': {2:1},               // 7 of 20
  '62': {3:0, 4:3},          // two pipes, 45-minute head start
  '64': {0:1, 1:2, 2:3, 3:2, 5:5, 6:4}, // avoid giving away a side of the same triangle
  '67': {6:5},               // recovering the total from 4/9
  d01: {3:1, 5:2},           // same triangles in tangent problems
  d04: {0:2},                // 4x + 3 = 23
  roots: {4:5}               // lower limit at √17
};
export function bookVariant(topic, slot, index) {
  const omit = skip[topic]?.[slot];
  if (omit === undefined) return index % 6;
  const i = index % 5;
  return i < omit ? i : i+1;
}

// The exam collection does not include every prerequisite from the book.
// Keep these short exercises in the same six-variant format as oge-drills.js.
const fmt = n => String(Number(n.toFixed(8))).replace('.', ',');
const task = (prompt, answer, hint) => ({prompt, answer:fmt(answer), hint});
const series = (title, make) => ({title, make: (index = 0) => make(index % 6)});
function rounding(unit, place, next) {
  return series('Округление до ' + place, i => {
    const n = (unit === 10 ? [264,265,398,592,745,803] : [1649,1650,2994,3407,1150,9682])[i];
    return task(`Округли ${n} до ${place}.`, Math.round(n / unit) * unit,
      `Посмотри на цифру ${next} в числе ${n}. Если она не меньше 5, увеличь число полных ${place} на один. Младшие разряды замени нулями.`);
  });
}
export const extraDrills = {
  'part-whole': series('Доля и целое', i => {
    const [a,b,u] = [[2,3,7],[3,4,5],[2,5,6],[5,7,4],[3,8,7],[4,9,6]][i];
    return i % 2
      ? task(`${a}/${b} числа равны ${a*u}. Найди всё число.`, b*u,
        `Раздели ${a*u} на ${a}. Как из одной доли получить все ${b}?`)
      : task(`Найди ${a}/${b} от ${b*u}.`, a*u,
        `Раздели ${b*u} на ${b}. Сколько таких долей нужно взять по числителю?`);
  }),
  'outside-angle': series('Внешний угол треугольника', i => {
    const [a,b] = [[54,72],[49,62],[61,61],[55,55],[32,90],[90,43]][i];
    return i % 2
      ? task(`Внешний угол треугольника равен ${a+b}°. Один из двух не смежных с ним внутренних углов равен ${a}°. Сколько градусов во втором?`, b,
        `Эти два внутренних угла в сумме дают ${a+b}°. Какая часть этой суммы уже известна?`)
      : task(`Два угла треугольника равны ${a}° и ${b}°. Сколько градусов во внешнем угле при третьей вершине?`, a+b,
        `Из 180° вычти ${a}° и ${b}°. Найди угол, смежный с получившимся.`);
  }),
  'percent-part': series('Процент от числа', i => {
    const [p,n] = [[20,850],[40,180],[15,260],[12,450],[65,210],[30,140]][i];
    const [prompt,unit] = [
      [`Куртка стоит ${n} ₽. Найди размер скидки ${p}% в рублях.`, '₽'],
      [`Ширина шины — ${n} мм. Высота профиля составляет ${p}% ширины. Найди высоту в миллиметрах.`, 'мм'],
      [`Из ${n} билетов продано ${p}%. Сколько билетов продано?`, 'билетов']
    ][i%3];
    return task(prompt, n*p/100, `Прими ${n} ${unit} за 100%. Раздели на 100 и возьми ${p} таких частей.`);
  }),
  'percent-share': series('Какое число принять за 100%', i => {
    const [a,b] = [[12,60],[60,12],[15,25],[35,50],[27,30],[24,16]][i];
    return task(`Сколько процентов от ${b} составляет ${a}?`, 100*a/b,
      `Запиши ${b} как 100%. Найди один процент и посчитай, сколько таких частей в ${a}.`);
  }),
  'percent-whole': series('Как восстановить 100%', i => {
    const [p,n] = [[20,36],[80,64],[15,42],[75,300],[8,24],[125,550]][i];
    return i % 2
      ? task(`После ${p<100?'скидки':'повышения цены на'} ${Math.abs(100-p)}% товар стоит ${n} ₽. Найди старую цену в рублях.`, n*100/p,
        `Старая цена — 100%. Сколько процентов от неё составляют ${n} ₽? Найди один процент.`)
      : task(`${p}% числа составляют ${n}. Найди это число.`, n*100/p,
        `Раздели ${n} на ${p}. Сколько раз надо взять полученный один процент?`);
  }),
  'length-scale': series('Длина одного шага сетки', i => {
    const [n,step] = [[8,4],[6,5],[9,1.5],[8,2.5],[12,0.5],[7,3.5]][i];
    return i % 2
      ? task(`На плане ${n} клеткам по прямой соответствуют ${fmt(n*step)} м. Скольким метрам соответствует сторона одной клетки?`, step,
        `Раздели ${fmt(n*step)} м на ${n} равных отрезков.`)
      : task(`Вдоль линии сетки отложили ${n} сторон клетки. Одна сторона означает ${fmt(step)} м. Найди длину отрезка в метрах.`, n*step,
        `Каждый шаг равен ${fmt(step)} м. Сколько раз его надо взять?`);
  }),
  'grid-diagonal': series('Путь по прямой на сетке', i => {
    const [a,b,step] = [[9,12,1],[12,16,0.5],[15,20,2],[20,21,1],[10,24,1.5],[16,30,0.5]][i];
    const direct = Math.sqrt(a*a + b*b);
    const intro = `По сетке прошли вправо на ${a} клеток и вверх на ${b}. Сторона клетки равна ${fmt(step)} м. `;
    return i%2
      ? task(intro+'На сколько метров короче путь по прямой?', (a+b-direct)*step,
        `Сравни ${a} + ${b} и √(${a}² + ${b}²). Умножь их разность на длину стороны клетки.`)
      : task(intro+'Сколько метров между началом и концом пути по прямой?', direct*step,
        `По теореме Пифагора найди √(${a}² + ${b}²). Переведи длину из клеток в метры.`);
  }),
  'fence-length': series('Периметр и длина ограды', i => {
    const a = 16+i, b = 8+i, gap = 2+i%3;
    return i % 2
      ? task(`Прямоугольник ${a} м на ${b} м одной длинной стороной примыкает к стене. Сколько метров ограды нужно для трёх других сторон?`, a+2*b,
        `Нарисуй прямоугольник и зачеркни одну сторону длиной ${a} м. Сложи оставшиеся длины.`)
      : task(`На границе прямоугольного участка ${a} м на ${b} м оставят проход ${gap} м. Сколько метров забора понадобится?`, 2*(a+b)-gap,
        `Сложи длины всех четырёх сторон. Как учесть проход шириной ${gap} м?`);
  }),
  'paper-halves': series('При каждом разрезе пополам', i => {
    const steps = 1 + Math.floor(i/2);
    return i % 2
      ? task(`Площадь листа 960 см². На каждом шаге лист делят пополам и оставляют одну половину. Найди её площадь в см² после ${steps} ${steps===1?'шага':'шагов'}.`, 960/(2**steps),
        `Начни с 960 см². При каждом разрезе дели текущую площадь на два.`)
      : task(`Есть ${i+3} ${i===0?'одинаковых листа':'одинаковых листов'}. На каждом шаге все листы режут пополам. Сколько листов будет после ${steps} ${steps===1?'шага':'шагов'}?`, (i+3)*2**steps,
        `Запиши исходное количество ${i+3}. После каждого шага удваивай число листов.`);
  }),
  'extra-cost': series('Плата за минуты сверх пакета', i => {
    const n = 100+i*10, cost = 240+i*20, delta = 8+i, rate = 2+i%3;
    const intro = `За ${cost} ₽ дают ${n} минут. Доплата за минуту сверх пакета — ${rate} ₽. `;
    return i % 2
      ? task(intro+`Заплатили ${cost+delta*rate} ₽. Сколько всего минут использовали?`, n+delta,
        `Вычти ${cost} ₽, чтобы найти доплату. Раздели её на ${rate} и не забудь минуты пакета.`)
      : task(intro+`Использовали ${n+delta} мин. Сколько всего рублей заплатили?`, cost+delta*rate,
        `Найди разность ${n+delta} и ${n}. Только за эти минуты берут доплату.`);
  }),
  'decimal-columns': series('Запятая под запятой', i => {
    const [a,b] = [[620,147],[230,85],[800,326],[740,162],[910,483],[705,90]][i];
    return task(`${fmt(a/100)} ${i%2?'+':'−'} ${fmt(b/100)}`, (a+(i%2?b:-b))/100,
      `Запиши ${fmt(a/100)} и ${fmt(b/100)} друг под другом, совместив запятые. Дополни запись до сотых нулями справа.`);
  }),
  'simplify-fraction': series('Сокращение дроби', i => {
    const [a,b,factor] = [[2,5,6],[3,7,6],[5,8,3],[7,9,4],[4,11,6],[5,6,9]][i];
    return task(`Сократи дробь ${a*factor}/${b*factor} полностью. Введи ${i%2?'числитель':'знаменатель'}.`, i%2?a:b,
      `Подбери наибольший общий делитель чисел ${a*factor} и ${b*factor}. Раздели на него обе части дроби.`);
  }),
  'inverse-product': series('Связь умножения и деления', i => {
    const [a,b] = [[9,9],[7,5],[8,8],[5,8],[12,11],[15,6]][i];
    return task(i%2 ? `${a*b} : □ = ${a}. Какое число пропущено?` : `${a} · □ = ${a*b}. Какое число пропущено?`, b,
      `Раздели ${a*b} на ${a}. Проверь найденное число обратным действием.`);
  }),
  'left-to-right': series('Слева направо или со скобками', i => {
    const [n,a,b] = [[72,6,3],[64,8,2],[90,5,3]][Math.floor(i/2)];
    return i%2
      ? task(`${n} : (${a} · ${b})`, n/(a*b), `Делитель записан в скобках. Сначала вычисли ${a} · ${b}.`)
      : task(`${n} : ${a} · ${b}`, n/a*b, `Скобок нет. Выполни первое действие слева, ${n} : ${a}.`);
  }),
  'single-product': series('Умножение по разрядам', i => {
    const [a,b] = [[136,4],[205,7],[319,3],[146,6],[408,5],[283,4]][i];
    return task(`${a} · ${b}`, a*b,
      `Начни с единиц, ${a%10} · ${b}. Сколько десятков нужно перенести в соседний столбец?`);
  }),
  'tens-product': series('Второе произведение при умножении столбиком', i => {
    const [a,b] = [[32,14],[23,31],[47,23],[54,25],[28,32],[41,12]][i];
    const tens = b-b%10;
    return i%2
      ? task(`Вычисли ${a} · ${b}.`, a*b,
        `Разложи ${b} на ${tens} и ${b%10}. Найди произведение ${a} на каждое слагаемое и сложи результаты.`)
      : task(`${a} · ${b} = ${a} · ${b%10} + □. Найди пропущенное число.`, a*tens,
        `Уже учтены единицы числа ${b}. На какое круглое число осталось умножить ${a}?`);
  }),
  'tenths-division': series('Деление десятичной дроби на натуральное число', i => {
    const [a,b] = [[72,3],[35,7],[136,8],[54,9],[189,7],[32,8]][i];
    return task(`${fmt(a/10)} : ${b}`, a/10/b,
      `В числе ${fmt(a/10)} содержится ${a} десятых. Раздели ${a} на ${b} и запиши результат в десятых.`);
  }),
  'exact-division': series('Деление до нулевого остатка', i => {
    const [a,b] = [[15,4],[5,8],[23,5],[29,8],[39,12],[18,16]][i];
    return task(`${a} : ${b}. Запиши точное значение десятичной дробью.`, a/b,
      `После целой части поставь запятую. К остатку допиши ноль, подели снова на ${b}. Продолжай, пока остаток не станет нулём.`);
  }),
  'remainder': series('Остаток от деления', i => {
    const [a,b] = [[46,7],[77,8],[95,9],[169,13],[459,18],[619,24]][i];
    return task(`Какой остаток получится при делении ${a} на ${b}?`, a%b,
      `Из ${a} вычти самое большое кратное ${b}, не превосходящее ${a}. Проверь, что остаток меньше ${b}.`);
  }),
  'long-division': series('Деление на однозначное число', i => {
    const [a,b] = [[516,3],[847,7],[924,6],[693,3],[1728,8],[1515,5]][i];
    const lead = String(a).slice(0, String(a)[0] < b ? 2 : 1);
    return task(`${a} : ${b}`, a/b,
      `Начни с ${lead}. Сколько раз ${b} помещается в ${lead}? Вычти произведение и снеси следующую цифру.`);
  }),
  'quotient-digit': series('Подбор цифры частного', i => {
    const [a,b] = [[33,5],[59,8],[87,9],[159,23],[224,32],[361,46]][i];
    return task(`Неполное делимое ${a}, делитель ${b}. Какую цифру записать в частное?`, Math.floor(a/b),
      `Умножь свою цифру на ${b}. Получилось не больше ${a}? Убедись, что остаток меньше ${b}.`);
  }),
  'two-digit-divisor': series('Деление на двузначное число', i => {
    const [a,b] = [[576,16],[624,12],[810,15],[912,24],[936,18],[1080,27]][i];
    const first = Math.floor(a/10);
    return task(`${a} : ${b}`, a/b,
      `Сколько раз ${b} помещается в ${first}? Это цифра десятков. Вычти произведение и снеси ${a%10}.`);
  }),
  'split-product': series('Умножение по частям', i => {
    const [a,b] = [[7,16],[8,13],[6,17],[4,14],[9,12],[5,18]][i];
    return task(`${a} · ${b}`, a*b, `Вычисли ${a} · 10. Какое произведение осталось прибавить, если ${b} = 10 + ${b-10}?`);
  }),
  'equal-groups': series('Одинаковые группы', i => {
    const [a,b] = [[3,8],[5,5],[4,8],[7,6],[9,9],[6,6]][i];
    return task(`На каждой полке по ${b} книг. Сколько книг на ${a} таких полках?`, a*b,
      `Нарисуй ${a} ${a<5?'полки':'полок'}, подпиши у каждой число ${b}. Каким произведением заменишь сумму?`);
  }),
  'times-table': series('Таблица умножения', i => {
    const [a,b] = [[8,8],[7,9],[6,7],[6,6],[9,8],[9,9]][i];
    return task(`${a} · ${b}`, a*b, `Умножь ${a} на 5. Прибавь ещё ${a} · ${b-5}.`);
  }),
  'friendly-product': series('Умножение через круглое число', i => {
    const [a,b] = [[19,6],[28,5],[49,3],[38,4],[99,7],[58,6]][i];
    return task(`${a} · ${b}`, a*b, `Вместо ${a} возьми ${Math.ceil(a/10)*10}. Сколько лишних групп по ${b} нужно убрать после умножения?`);
  }),
  'line-distance': series('Расстояние и направление на прямой', i => {
    const a = -5-i, b = 6+i;
    return i%2
      ? task(`От точки ${a} отступили на ${b} единиц влево. Какая координата получилась?`, a-b,
        `При шаге влево координата уменьшается. Как изменить ${a} на ${b} единиц?`)
      : task(`Найди расстояние между точками ${a} и ${b} на прямой.`, b-a,
        `Разбей путь на два отрезка, от ${a} до нуля и от нуля до ${b}. Сложи их длины.`);
  }),
  'square-units': series('Сантиметры и метры площади', i => {
    const area = [4,2,1.2,3.5,0.08,0.03][i];
    return i%2
      ? task(`Сколько квадратных метров в ${area*10000} см²?`, area,
        'Представь квадрат со стороной 100 см. Раздели указанное число см² на площадь этого квадрата в см².')
      : task(`Сколько квадратных сантиметров в ${fmt(area)} м²?`, area*10000,
        `Сначала найди площадь одного квадратного метра, умножив 100 см на 100 см. Как учесть множитель ${fmt(area)}?`);
  }),
  'square-formula': series('Квадрат и множитель в формуле', i => {
    const a = i+2, t = [4,5,3,6,2,7][i];
    return i%2
      ? task(`s = ${a}t². При каком положительном t значение s равно ${a*t*t}?`, t,
        `Раздели ${a*t*t} на ${a}. Так ты найдёшь квадрат искомого числа.`)
      : task(`s = ${a}t². Найди s при t = ${t}.`, a*t*t,
        `В квадрат возводи только ${t}. На какое число умножить полученный квадрат?`);
  }),
  'square-roots': series('Меньший и больший корни', i => {
    const n = [8,14,13,11,12,8][i], shift = [0,0,0,2,1,5][i];
    const term = shift ? `(x − ${shift})` : 'x';
    return task(`Найди ${i%2?'больший':'меньший'} корень уравнения ${term}² = ${n*n}.`, shift+(i%2?n:-n),
      `Какие два противоположных числа дают ${n*n} при возведении в квадрат? По очереди приравняй ${term} к каждому из них.`);
  }),
  'root-product': series('Произведение корней квадратного уравнения', i => {
    const [a,b] = [[2,3],[2,-4],[4,1],[4,-2],[3,5],[5,-3]][i];
    const sign = n => (n<0?' − ':' + ')+Math.abs(n);
    return task(`Найди произведение корней уравнения x²${sign(-a-b)}x${sign(a*b)} = 0.`, a*b,
      `Раскрой (x − p)(x − q). Какой член уравнения получится из произведения двух корней p и q?`);
  }),
  'catch-up': series('Скорость сближения вдогонку', i => {
    const slow = 7+i, delta = 3+i, hours = [2,3,4,2,3,4][i];
    const intro = `Два велосипедиста едут в одну сторону. Впереди едет велосипедист со скоростью ${slow} км/ч, позади — со скоростью ${slow+delta} км/ч. `;
    return i%2
      ? task(intro+`Они поравняются через ${hours} ч. Сколько километров между ними сейчас?`, delta*hours,
        `Найди, на сколько километров за час сокращается расстояние. Сколько раз взять эту разность за ${hours} ч?`)
      : task(intro+`Сейчас между ними ${delta*hours} км. Через сколько часов они поравняются?`, hours,
        `На сколько километров сократится разрыв за один час? Раздели ${delta*hours} на это число.`);
  }),
  'root-of-square': series('Корень из квадрата', i => {
    const a = [2,11,5,13,3,10][i], b = [8,4,12,5,7,1][i];
    return task(`Вычисли √((${a} − ${b})²).`, Math.abs(a-b),
      `Найди разность ${a} − ${b}. Вспомни, может ли арифметический квадратный корень оказаться отрицательным.`);
  }),
  'triangle-bounds': series('Границы длины третьей стороны', i => {
    const a = 5+i, b = 8+2*i;
    return task(`Две стороны треугольника равны ${a} и ${b}. Найди ${i%2?'наименьшую':'наибольшую'} возможную целую длину третьей стороны.`,
      i%2?b-a+1:a+b-1, i%2 ? `Сложи искомую длину с ${a}. Сумма должна быть строго больше ${b}.` :
        `Найди сумму ${a} и ${b}. Можно ли взять саму сумму, если три вершины не лежат на одной прямой?`);
  }),
  'arc-angle': series('Дуга и вписанный угол', i => {
    const n = 37+i*7;
    return i%2
      ? task(`Вписанный угол равен ${n}°. Сколько градусов в дуге, на которую он опирается?`, 2*n,
        `Угол ${n}° составляет половину дуги. Как восстановить целую дугу?`)
      : task(`Вписанный угол опирается на дугу ${2*n}°. Сколько градусов в угле?`, n,
        `Раздели дугу ${2*n}° пополам.`);
  }),
  'matching-sides': series('Соответствующие стороны треугольников', i => {
    const [u,v,w] = ['DEF','DFE','EFD','FDE','EDF','FED'][i];
    const a = 6+i, b = 7+i, c = 8+i;
    const [side,length] = [[u+w,c],[u+v,a],[v+w,b]][i%3];
    return task(`Треугольники ABC и ${u+v+w} равны. Соответствующие вершины записаны в одном порядке. AB = ${a}, BC = ${b}, AC = ${c}. Найди ${side}.`, length,
      `Запиши ABC над ${u+v+w}. Какие две буквы стоят прямо над концами стороны ${side}?`);
  }),
  'linear-bracket': series('Уравнение со скобками', i => {
    const a = 2+i, b = 3+i, n = [5,9,3,4,2,11][i];
    return task(`Реши уравнение ${a}(x ${i%2?'+':'−'} ${b}) = ${a*n}.`, i%2?n-b:n+b,
      `Раздели обе части на ${a}, чтобы слева осталось только выражение в скобках.`);
  }),
  'round-tens': rounding(10,'десятков','единиц'),
  'round-hundreds': rounding(100,'сотен','десятков')
};
