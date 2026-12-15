(function(root){
  'use strict';
  // Authored diagnostics for specific numeric misconceptions. No answer is
  // changed, accepted, stored or disclosed here; the caller owns first-attempt
  // and assistance accounting. Unknown task shapes keep the ordinary feedback.
  const finite=value=>typeof value==='number'&&Number.isFinite(value);
  const pair=value=>Array.isArray(value)&&value.length===2&&value.every(finite);
  const numbers=(object,keys)=>!!object&&keys.every(key=>finite(object[key]));
  const close=(a,b)=>finite(a)&&finite(b)&&Math.abs(a-b)<=Math.max(1e-9,8*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b)));
  const positiveInteger=value=>Number.isSafeInteger(value)&&value>0;
  const M={
    direction:'Проверьте, не поменялись ли местами начало и конец вектора: из координаты конца вычитают координату начала.',
    length:'Проверьте, не остановились ли вы на квадрате длины. Для самой длины нужен неотрицательный квадратный корень.',
    scale:'Проверьте знак: отрицательный множитель меняет направление вектора, а длина умножается на его модуль.',
    denominator:'Проверьте знаменатель: в нём нужны все равновозможные исходы, включая подходящие, а не только неподходящие.',
    complement:'Проверьте, вероятность какого события вы нашли: в вопросе нужны неразобранные билеты. Сначала определите их количество.',
    withoutReplacement:'Проверьте, учтён ли вынутый жетон в знаменателе: общее количество жетонов тоже уменьшилось.',
    transfer:'Проверьте, не сохранился ли прежний знак свободного слагаемого: из обеих частей уравнения вычитают одно и то же число.',
    square:'Проверьте возведение обеих частей в квадрат: число справа от квадратного корня тоже нужно возвести в квадрат.',
    intercept:'Проверьте, не потерялось ли свободное слагаемое в формуле прямой. Одного произведения коэффициента наклона на x недостаточно.',
    slope:'Проверьте порядок отношения: изменение y делят на изменение x, в одном направлении от A к B.',
    principal:'Проверьте, не взяли ли вы снова первоначальный долг: проценты второго года начисляют на остаток после первого платежа.',
    lastInterest:'Проверьте последний период: между остатком после второго платежа и третьим платежом есть ещё одно начисление процентов.'
  };
  function number(input){
    if(typeof input!=='string'&&typeof input!=='number')return NaN;
    const source=String(input).trim();if(!source)return NaN;
    if(typeof root.ProfileCheck?.number==='function')return root.ProfileCheck.number(source);
    // Conservative fallback when this optional module is inspected alone.
    // Expressions not understood here simply receive no diagnostic.
    const text=source.replace(/−/g,'-').replace(/,/g,'.');
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+))?$/.test(text))return NaN;
    const parts=text.split('/').map(Number);return parts.length===1?parts[0]:parts[0]/parts[1];
  }
  const probability=p=>finite(p)&&p>0&&p<1;
  // -1 denotes the final numerical answer (also available in solo/plan).
  // All other indices apply only to the stated guided question.
  function diagnose(answers,...items){
    return {answers,rules:items.map(([step,wrong,message])=>({
      step:step===-1?answers.length-1:step,final:step===-1,wrong,message
    }))};
  }
  // A number can be right for one step and wrong for the next. Keep the
  // accepted chain here so edits to the data cannot silently reuse old advice.
  function stereo(lesson,task){
    if(lesson.group!=='stereometry'||!task.id.startsWith(lesson.id+'-'))return null;
    const at=diagnose;
    switch(task.id.slice(7)){
      case 'box-volume': return at([24,120],[0,10,'Сумма сторон даёт полупериметр. Сколько единичных квадратов в четырёх рядах по шесть?'],[-1,24,'Это площадь нижней грани. Сколько таких слоёв помещается по высоте?']);
      case 'box-surface': return at([12,15,20,47,94],[3,94,'Ты уже учёл противоположные грани. На этом шаге сложи только три разные площади.'],[-1,47,'Пока учтены три грани. У каждой есть равная ей противоположная.'],[-1,60,'Произведение трёх измерений даёт объём. Сложи площади шести прямоугольников.']);
      case 'box-diagonal': return at([25,169,13],[0,5,'Это длина диагонали основания. Нужен её квадрат.'],[1,37,'К квадрату диагонали основания прибавь квадрат высоты. Возведи 12 в квадрат.'],[-1,169,'Это d². Какая положительная длина при умножении на себя даёт 169?'],[-1,5,'Это диагональ основания. Используй её и высоту как катеты второго треугольника.']);
      case 'box-height': return at([28,6],[-1,28,'Это площадь основания. Как разделить 168 кубиков на слои по 28?']);
      case 'box-diagonal-new': return at([81,9],[-1,81,'Это квадрат диагонали. Извлеки из него положительный квадратный корень.'],[-1,15,'Сложены длины трёх рёбер. Для прямого пути нужны квадраты длин.']);
      case 'box-surface-new': return at([52,104],[-1,52,'Ты учёл по одной грани каждого размера. Добавь противоположные грани.'],[-1,60,'Такой результат даёт объём. Разверни на плоскость три пары прямоугольников.']);
      case 'cube-volume': return at([16,64],[0,64,'Сейчас нужна одна грань. Сколько клеток в квадрате из четырёх рядов по четыре?'],[-1,16,'Это один слой. У куба высота равна ребру. Сколько слоёв надо взять?'],[-1,96,'Это сумма площадей шести граней. Чтобы заполнить куб, умножь площадь основания на высоту.']);
      case 'cube-edge': return at([5],[-1,25,'Проверь, не получилась ли площадь грани. Нужны три одинаковых множителя с произведением 125.'],[-1,125,'Это объём всего куба. Какое число при возведении в куб даст 125?']);
      case 'cube-volume-scale': return at([27],[-1,9,'Так изменилась площадь грани. Учти ещё увеличение высоты втрое.'],[-1,3,'Так изменилось одно ребро. Что произошло с шириной и высотой?']);
      case 'cube-surface': return at([49,294],[-1,49,'Это одна грань. Сосчитай все грани куба.'],[-1,343,'Это объём куба. Сколько квадратов со стороной 7 в его развёртке?']);
      case 'cube-area-scale': return at([16],[-1,64,'Три множителя дают изменение объёма. Сколько измерений у грани?'],[-1,4,'Вчетверо выросла длина. Во сколько раз выросла ещё и ширина каждой грани?']);
      case 'cube-volume-new': return at([8,120],[-1,8,'Это множитель. Примени его к прежнему объёму 15.'],[-1,60,'Четыре — множитель для площади. Учти ещё удвоение высоты.'],[-1,30,'Ты удвоил объём один раз. Сколько измерений удвоилось?']);
      case 'prism-volume': return at([48,24,120],[0,24,'Это уже площадь треугольника. Для первого шага нужно произведение катетов до деления пополам.'],[1,48,'Получилась площадь прямоугольника. Диагональ делит его на два равных треугольника.'],[-1,240,'При таком объёме основанием служил бы весь прямоугольник 6 на 8. Какую его часть занимает треугольник?'],[-1,24,'Это площадь основания. Используй ещё высоту призмы.']);
      case 'prism-height': return at([7],[-1,18,'Это площадь основания. Сколько слоёв с таким основанием составят 126 кубических единиц?'],[-1,21,'При умножении на 3 получится высота пирамиды. Для призмы площадь основания умножают прямо на высоту.']);
      case 'prism-area': return at([30],[-1,90,'Множитель 3 нужен для пирамиды. У призмы произведение площади основания и высоты равно объёму.']);
      case 'prism-volume-new': return at([30,180],[-1,360,'Прямоугольник со сторонами 5 и 12 состоит из двух таких треугольников. Учти это в объёме.'],[-1,30,'Это площадь треугольника. Как учесть высоту призмы 6?']);
      case 'prism-height-new': return at([8],[-1,24,'Это площадь основания. Раздели объём 192 на площадь одного слоя.']);
      case 'prism-lateral': return at([30,90],[-1,30,'Это периметр основания. Какова высота прямоугольной полосы в развёртке?'],[-1,150,'Проверь, не включены ли два треугольных основания. Оставь только три прямоугольника.']);
      case 'pyramid-volume': return at([36,180,60],[1,60,'Сейчас нужно произведение площади основания на высоту. Деление на 3 будет следующим шагом.'],[-1,180,'Это объём призмы с теми же основанием и высотой. Какую долю занимает пирамида?'],[-1,36,'Пока найдена площадь квадрата. Учти высоту и форму пирамиды.']);
      case 'pyramid-height': return at([64,192,3],[1,64,'Это сам объём. Чтобы получить произведение площади на высоту, умножь объём на 3.'],[-1,1,'Такой была бы высота призмы. У пирамиды произведение площади на высоту втрое больше объёма.'],[-1,192,'Это произведение площади на высоту. Раздели его на площадь квадрата.']);
      case 'pyramid-prism': return at([24],[-1,72,'Это объём призмы. При тех же высоте и основании объём пирамиды составляет треть.'],[-1,216,'Проверь направление сравнения. Пирамида должна иметь меньший объём.']);
      case 'pyramid-volume-new': return at([81,324,108],[-1,324,'Это объём призмы с тем же основанием и высотой. Найди его треть.'],[-1,81,'Это площадь основания. Теперь учти высоту 4 и форму тела.']);
      case 'pyramid-height-new': return at([243,9],[-1,3,'Отношение объёма к площади даёт треть высоты пирамиды. Восстанови всю высоту.'],[-1,243,'Найдено произведение площади на высоту. Раздели его на площадь основания.']);
      case 'pyramid-base-area': return at([210,35],[-1,210,'Это произведение площади на высоту. Высота равна 6. Как выделить площадь?'],[-1,70/6,'Вспомни множитель 1/3 в формуле объёма пирамиды. Что нужно разделить на высоту?']);
      case 'cylinder-volume': return at([9,45],[-1,9,'Это квадрат радиуса. Сколько слоёв нужно при высоте 5?'],[-1,45*Math.PI,'Ты нашёл объём. В условии просят разделить его на π.']);
      case 'cylinder-lateral': return at([8,48],[-1,24,'Длина окружности равна πd. После деления площади на π останется произведение диаметра на высоту. Ты взял радиус или диаметр?'],[-1,80,'Так получается вся поверхность. Исключи площади круглых оснований.']);
      case 'cylinder-surface': return at([8,28,36],[0,4,'Столько даёт одно основание после деления на π. Сколько оснований у цилиндра?'],[-1,28,'Это боковая поверхность без множителя π. Добавь два основания.'],[-1,32,'Проверь, оба ли основания учтены. У цилиндра два равных круга.']);
      case 'cylinder-diameter': return at([5,25,100],[-1,400,'С таким результатом радиус был бы 10. В условии 10 — диаметр.'],[-1,25,'Это квадрат радиуса. Умножь его на высоту цилиндра.']);
      case 'cylinder-height': return at([16,7],[-1,28,'Проверь делитель. В формулу объёма входит квадрат радиуса 4.'],[-1,16,'Это квадрат радиуса. Сколько раз он содержится в 112?']);
      case 'cylinder-radius': return at([36,6],[-1,36,'Получено r². Как из него найти длину радиуса?'],[-1,12,'Проверь, не найден ли диаметр. Подставь радиус в равенство r² · 5 = 180.']);
      case 'cone-volume': return at([9,72,24],[1,24,'Делить на три пока рано. На этом шаге нужно произведение квадрата радиуса и высоты.'],[-1,72,'Это объём цилиндра без множителя π. Возьми треть для конуса.']);
      case 'cone-height': return at([144,12],[0,194,'Гипотенуза уже известна. Вычти квадрат радиуса из квадрата образующей.'],[-1,144,'Найден квадрат высоты. Извлеки положительный корень.'],[-1,8,'В прямоугольном треугольнике вычитают квадраты длин. Проверь вычисление по теореме Пифагора.']);
      case 'cone-lateral': return at([60],[-1,48,'Проверь, какую длину ты умножил на радиус. Развёртка боковой поверхности — сектор с радиусом, равным образующей.'],[-1,96,'Включено и основание. Оставь только площадь сектора развёртки.']);
      case 'cone-volume-new': return at([144,48],[-1,144,'Это объём соответствующего цилиндра после деления на π. Возьми его треть.']);
      case 'cone-slant': return at([225,15],[-1,225,'Ты получил квадрат образующей. Переходи к длине.'],[-1,21,'Это сумма катетов. Для гипотенузы сложи их квадраты и извлеки корень.']);
      case 'cone-surface': return at([16,36,52],[-1,36,'Это боковая поверхность без множителя π. Добавь ещё одно круглое основание.'],[-1,68,'Проверь число оснований. У конуса только один круг в развёртке.']);
      case 'sphere-area': return at([9,36],[-1,9,'Такова площадь большого круга после деления на π. Поверхность сферы в четыре раза больше.'],[-1,108,'Для площади проследи за степенью радиуса. Нужен квадрат.']);
      case 'sphere-volume': return at([27,108,36],[1,36,'На этом шаге нужно только умножить куб радиуса на 4. Деление будет дальше.'],[-1,108,'Получилось 4r³. Какой делитель ещё есть в формуле объёма шара?'],[-1,27,'Это куб радиуса. Учти коэффициент 4/3.']);
      case 'sphere-radius': return at([49,7],[-1,49,'Это квадрат радиуса. Извлеки из него корень.'],[-1,14,'Проверь множитель 4 в площади сферы. Сейчас получилась длина диаметра.']);
      case 'sphere-diameter': return at([5,25,100],[-1,400,'В условии дан диаметр 10. В формулу 4πr² подставь радиус.'],[-1,25,'Такую площадь без π даёт большой круг. Сколько таких площадей у сферы?']);
      case 'sphere-volume-new': return at([216,864,288],[-1,864,'Это 4r³. Осталось учесть делитель из формулы объёма.'],[-1,144,'Это площадь сферы после деления на π. Для объёма нужны куб радиуса и коэффициент 4/3.']);
      case 'sphere-scale': return at([8],[-1,4,'Вчетверо выросла площадь поверхности. Для объёма радиус входит в третьей степени.'],[-1,2,'Так изменился радиус. Сколько множителей радиуса в объёме шара?']);
      case 'compound-cut-box': return at([192,8,184],[-1,192,'Это исходный объём. Вычти объём вырезанного кубика.'],[-1,200,'После вырезания объём уменьшается. Проверь знак перед объёмом кубика.']);
      case 'compound-tube': return at([25,9,16,64],[-1,16,'Такова площадь кольца после деления на π. Как учесть высоту трубы?'],[-1,100,'Это объём внешнего цилиндра после деления на π. Исключи отверстие.']);
      case 'compound-cone-cylinder': return at([36,18,54],[-1,90,'У верхней части объём втрое меньше, чем у цилиндра такой же высоты. Проверь слагаемое с высотой 6.'],[-1,36,'Пока учтён только цилиндр. Найди объём верхнего конуса и прибавь его.']);
      case 'compound-cut-new': return at([216,27,189],[-1,216,'Это целый куб. Вычти объём кубика со стороной 3.'],[-1,243,'Вырезанный кубик нужно вычесть из исходного объёма.']);
      case 'compound-tube-new': return at([12,60],[-1,20,'Сравни квадрат разности радиусов и разность площадей кругов. Из 4² нужно вычесть 2².'],[-1,80,'Это объём внешнего цилиндра без π. Вычти объём пустого канала.']);
      case 'compound-sum-new': return at([24,4,28],[-1,36,'Объём верхнего конуса составляет треть объёма цилиндра той же высоты. Проверь слагаемое с высотой 3.'],[-1,24,'Такой вклад даёт нижний цилиндр. Добавь объём верхней части с той же площадью основания.']);
      default:return null;
    }
  }
  function describe(lesson,task){
    if(lesson.group==='stereometry')return stereo(lesson,task);
    const m=task.meta;if(!m||typeof m!=='object'||Array.isArray(m))return null;
    const inLesson=(id,pattern)=>lesson.id===id&&pattern.test(task.id);
    const final=(answers,wrong,message)=>({answers,rules:[{step:answers.length-1,final:true,wrong,message}]});
    switch(m.kind){
      case 'displacement-coordinate':{
        if(!inLesson('vec-coordinates',/^vec-coordinates-(x|y|reverse)$/)||!pair(m.a)||!pair(m.b)||![0,1].includes(m.axis))return null;
        const value=m.b[m.axis]-m.a[m.axis];
        const first=task.id==='vec-coordinates-reverse'?-value:task.steps[0]?.answer;
        if(task.id!=='vec-coordinates-reverse'&&(!Array.isArray(task.steps[0]?.choices)||!task.steps[0].choices.includes(first)||typeof first!=='string'))return null;
        return final([first,value],-value,M.direction);
      }
      case 'vector-length':{
        if(!inLesson('vec-length',/^vec-length-(basic|negative|axis)$/)||!pair(m.v))return null;
        const square=m.v[0]**2+m.v[1]**2,value=Math.sqrt(square);
        return final(task.id==='vec-length-negative'?[m.v[0]**2,square,value]:[square,value],square,M.length);
      }
      case 'point-distance':
      case 'difference-length':{
        if(!(m.kind==='point-distance'?inLesson('vec-length',/^vec-length-points$/):inLesson('vec-operations',/^vec-operations-difference-length$/))||!pair(m.a)||!pair(m.b))return null;
        const sign=m.kind==='point-distance'?1:-1,dx=sign*(m.b[0]-m.a[0]),dy=sign*(m.b[1]-m.a[1]);
        return final([dx,dy,Math.hypot(dx,dy)],dx*dx+dy*dy,M.length);
      }
      case 'scaled-length':{
        if(!inLesson('vec-length',/^vec-length-scaled$/)||!numbers(m,['length','factor'])||m.length<=0||m.factor>=0)return null;
        return final([Math.abs(m.factor),m.length*Math.abs(m.factor)],m.length*m.factor,M.scale);
      }
      case 'classical':{
        if(!inLesson('prob-count',/^prob-count-[1-6]$/)||!positiveInteger(m.red)||!positiveInteger(m.blue))return null;
        const total=m.red+m.blue;
        return diagnose([total,m.red,m.red/total],
          [0,m.red,'Это только красные жетоны. Прибавьте к ним все синие.'],
          [0,m.blue,'Это только синие жетоны. Прибавьте к ним все красные.'],
          [1,total,'Это общее число жетонов. Сколько из них красных?'],
          [1,m.blue,'Это число синих жетонов. Прочитайте в условии, сколько красных.'],
          [-1,m.red/m.blue,M.denominator],
          [-1,m.red,'Это число подходящих жетонов. Разделите его на общее число жетонов.'],
          [-1,m.blue/total,'Это вероятность достать синий жетон. Для красного поменяйте числитель.']);
      }
      case 'complement-count':{
        if(!inLesson('prob-complement',/^prob-complement-count-(1|3|4|6)$/)||!positiveInteger(m.total)||!positiveInteger(m.studied)||m.studied>=m.total)return null;
        const left=m.total-m.studied;
        return diagnose([left,left/m.total],
          [0,m.studied,'Столько билетов уже разобрали. Вычтите это количество из общего числа билетов.'],
          [-1,m.studied/m.total,M.complement],
          [-1,left,'Это количество неразобранных билетов. Разделите его на число всех билетов.']);
      }
      case 'range':{
        if(!inLesson('prob-range',/^prob-range-[1-6]$/)||!numbers(m,['lower','upper','pLower','pUpper'])||m.lower>=m.upper||m.pLower>=m.pUpper)return null;
        const {pLower:a,pUpper:b}=m;
        return diagnose([b,b-a],
          [0,a,'Это вероятность для меньшего диапазона. Прочитайте условие с большей границей.'],
          [-1,b,'В этот диапазон входят и слишком малые числа пассажиров. Вычтите вероятность для меньшего диапазона.'],
          [-1,b+a,'Меньший диапазон уже входит в больший. Уберите его из большего.']);
      }
      case 'both':
      case 'atleast':{
        const {p,q}=m;
        if(!probability(p)||!probability(q))return null;
        if(m.kind==='both'&&inLesson('prob-independent',/^prob-both-[14]$/))
          return final([p*q],p+q,'Нужно одновременное срабатывание двух независимых датчиков. Какое действие связывает их вероятности?');
        if(m.kind!=='atleast'||!inLesson('prob-independent',/^prob-atleast-[25]$/))return null;
        const a=1-p,b=1-q;
        return diagnose([a,b,a*b,1-a*b],
          [0,p,'Это вероятность попадания первого игрока. Вычтите её из единицы.'],
          [1,q,'Это вероятность попадания второго игрока. Вычтите её из единицы.'],
          [2,a+b,'Нужны два промаха одновременно. Перемножьте вероятности промахов.'],
          [-1,a*b,'Это вероятность двух промахов. Вычтите её из единицы, чтобы учесть хотя бы одно попадание.'],
          [-1,p*q,'Это вероятность двух попаданий. Сначала найдите вероятность того, что оба промахнутся.']);
      }
      case 'sequence':{
        if(!inLesson('prob-independent',/^prob-sequence-[36]$/)||!probability(m.p))return null;
        const p=m.p,q=1-p;
        return diagnose([q,p*p,q*q,p*p*q*q],
          [0,p,'Это вероятность попадания. Найдите вероятность промаха как дополнение до единицы.'],
          [-1,p*p,'Это вероятность первых двух попаданий. Умножьте её на вероятность двух последующих промахов.'],
          [-1,6*p*p*q*q,'Порядок уже задан. Возьмите вероятность одной указанной последовательности.']);
      }
      case 'afterdraw':{
        if(!inLesson('prob-conditional',/^prob-afterdraw-(1|4)$/)||!positiveInteger(m.total)||!positiveInteger(m.red)||m.red<2||m.red>=m.total)return null;
        const count=m.total-1,red=m.red-1;
        return diagnose([count,red,red/count],
          [0,m.total,'Столько жетонов было до извлечения. Уберите из общего числа уже вынутый жетон.'],
          [1,m.red,'Вынутый жетон был красным. Уменьшите число красных жетонов на один.'],
          [-1,red/m.total,M.withoutReplacement],
          [-1,m.red/count,'Общее количество уже уменьшилось. Уберите вынутый красный жетон и из числителя.']);
      }
      case 'full':{
        if(!inLesson('prob-conditional',/^prob-full-[25]$/)||![m.bad,m.rejectBad,m.rejectGood].every(probability))return null;
        const good=1-m.bad,a=m.bad*m.rejectBad,b=good*m.rejectGood;
        return diagnose([good,a,b,a+b],
          [1,m.rejectBad,'Это доля отклонённых среди бракованных. Умножьте её на вероятность брака.'],
          [2,m.rejectGood,'Это доля отклонённых среди исправных. Умножьте её на вероятность исправной детали.'],
          [-1,a,'Учтены только бракованные детали. Прибавьте вероятность ошибочного отклонения исправной.'],
          [-1,b,'Учтены только исправные детали. Прибавьте вероятность отклонения бракованной.']);
      }
      case 'bernoulli':{
        if(!inLesson('prob-exact',/^prob-exact-[1-6]$/)||![3,4].includes(m.trials)||![1,2].includes(m.hits)||!probability(m.p))return null;
        const q=1-m.p,one=m.p**m.hits*q**(m.trials-m.hits),count=m.hits===1?m.trials:m.trials*(m.trials-1)/2;
        return diagnose([q,one,count,one*count],
          [0,m.p,'Это вероятность попадания. Вычтите её из единицы, чтобы найти вероятность промаха.'],
          [1,one*count,'Проверьте, не учтено ли число порядков раньше времени. Выпишите множители для одного порядка.'],
          [-1,one,'Получилась вероятность одного порядка. Сколько разных мест могут занимать попадания?'],
          [-1,count,'Это число порядков. Умножьте его на вероятность одного такого порядка.']);
      }
      case 'linear-equation':{
        if(!inLesson('eq-linear',/^eq-linear-[1-6]$/)||!numbers(m,['a','b','c','d'])||m.a===m.c)return null;
        const coefficient=m.a-m.c,right=m.d-m.b;
        return diagnose([coefficient,right,right/coefficient],
          [0,m.a+m.c,'Вычтите слагаемое с иксом из правой и левой частей. Как изменится коэффициент слева?'],
          [1,m.d+m.b,M.transfer],
          [-1,(m.d+m.b)/coefficient,M.transfer],
          [-1,right,'Это правая часть уравнения. Разделите её на полученный коэффициент при неизвестном.']);
      }
      case 'rational-equation':{
        if(!inLesson('eq-rational',/^eq-rational-[1-6]$/)||!numbers(m,['a','b','numerator','rhs'])||!m.a||!m.rhs)return null;
        const pole=-m.b/m.a,den=m.numerator/m.rhs,right=den-m.b;
        return diagnose([pole,den,right,right/m.a],
          [1,m.numerator*m.rhs,'Умножьте обе части уравнения на знаменатель. На какое число нужно разделить числитель, чтобы получить знаменатель?'],
          [-1,pole,'При этом значении знаменатель равен нулю. Приравняйте знаменатель к частному числителя и правой части.'],
          [-1,den,'Это значение знаменателя. Приравняйте к нему выражение в знаменателе и найдите неизвестное.'],
          [-1,right,'Осталось разделить правую часть на коэффициент при неизвестном.']);
      }
      case 'quadratic-equation':{
        if(!inLesson('eq-quadratic',/^eq-quadratic-[1-6]$/)||!numbers(m,['b','c'])||!['larger','smaller'].includes(m.which))return null;
        const d=m.b*m.b-4*m.c,r=Math.sqrt(d),s=m.which==='larger'?r:-r,top=-m.b+s;
        const other=m.which==='larger'?'Для большего корня прибавьте корень из дискриминанта к противоположному значению второго коэффициента.':'Для меньшего корня вычтите корень из дискриминанта из противоположного значения второго коэффициента.';
        return diagnose([d,r,top,top/2],
          [1,d,'Это дискриминант. Найдите неотрицательное число, квадрат которого ему равен.'],
          [2,-m.b-s,other],
          [-1,(-m.b-s)/2,'Это другой корень уравнения. '+other],
          [-1,top,'Это числитель формулы корней. Разделите его на удвоенный старший коэффициент.']);
      }
      case 'power-expression':{
        if(!inLesson('expr-powers',/^expr-powers-[1-6]$/)||!numbers(m,['p','q','r','base'])||m.base<=1)return null;
        const top=m.p+m.q,power=top-m.r;
        return diagnose([top,power,m.base**power],
          [0,m.p*m.q,'Основание одно и то же. При умножении степеней сложите показатели.'],
          [1,top+m.r,'Степень в знаменателе делит числитель. Вычтите её показатель.'],
          [-1,power,'Это показатель итоговой степени. Возведите в неё основание из условия.']);
      }
      case 'root-expression':{
        if(!inLesson('expr-roots',/^expr-roots-[1-6]$/)||!numbers(m,['a','b']))return null;
        if(m.operation==='square'&&m.a<0)return diagnose([m.a*m.a,-m.a,-2*m.a],
          [1,m.a,'Арифметический квадратный корень неотрицателен. Возьмите модуль исходного числа.'],
          [-1,0,'Корень из квадрата равен модулю. Запишите модуль и только затем вычтите отрицательное число.']);
        if(!['product','quotient'].includes(m.operation)||m.a<=0||m.b<=0)return null;
        const rad=m.operation==='product'?m.a*m.b:m.a/m.b;
        return final([rad,Math.sqrt(rad)],rad,'Это число под общим корнем. Извлеките из него арифметический квадратный корень.');
      }
      case 'exponential':{
        if(!inLesson('algebra-exponential',/^algebra-exponential-[1-6]$/)||!numbers(m,['base','a','b','power'])||m.base<=1||!m.a)return null;
        const right=m.power-m.b;
        return diagnose([m.power,right,right/m.a],
          [1,m.power+m.b,'Из обоих показателей вычтите свободное слагаемое левого показателя с учётом его знака.'],
          [-1,m.power,'Это показатель справа. Приравняйте к нему выражение в показателе слева.'],
          [-1,right,'Это значение произведения коэффициента на неизвестное. Разделите на коэффициент с его знаком.']);
      }
      case 'logarithmic':{
        if(!inLesson('algebra-logarithmic',/^algebra-logarithmic-[1-6]$/)||!numbers(m,['base','a','b','power'])||m.base<=1||!m.a)return null;
        const boundary=-m.b/m.a,arg=m.base**m.power,right=arg-m.b,x=right/m.a;
        return diagnose([boundary,m.a>0?'>':'<',arg,right,x,arg,x],
          [2,m.power,'Это показатель степени. Возведите в неё основание логарифма, чтобы найти аргумент.'],
          [4,right,'Разделите результат на коэффициент при неизвестном, сохранив его знак.'],
          [-1,boundary,'Это граница области определения. Здесь аргумент обращается в нуль. Найдите положительный аргумент по определению логарифма.'],
          [-1,arg,'Это значение аргумента. Приравняйте к нему подлогарифмическое выражение.']);
      }
      case 'recover-cosine':{
        if(!inLesson('algebra-cosine',/^algebra-cosine-[1-6]$/)||!numbers(m,['sinNum','den'])||m.den<=0||![1,2,3,4].includes(m.quadrant))return null;
        const s=(m.sinNum/m.den)**2,c=1-s,sign=[1,4].includes(m.quadrant)?1:-1,abs=Math.sqrt(c);
        return diagnose([s,c,sign,abs,sign*abs],
          [1,s,'Это квадрат синуса. Вычтите его из единицы.'],
          [3,c,'Это квадрат косинуса. Извлеките корень, чтобы получить модуль косинуса.'],
          [-1,-sign*abs,'Модуль совпадает. Определите, справа или слева от вертикальной оси лежит точка заданной четверти.']);
      }
      case 'root-equation':{
        if(!inLesson('eq-root',/^eq-root-[1-6]$/)||!numbers(m,['a','b','rhs'])||m.a===0||m.rhs<0)return null;
        const right=m.rhs*m.rhs-m.b;
        return diagnose([-m.b/m.a,m.a>0?'≥':'≤',m.rhs*m.rhs,right,right/m.a],
          [2,m.rhs,M.square],
          [3,m.rhs*m.rhs,'Это квадрат правой части. Вычтите свободное слагаемое из подкоренного выражения с учётом знака.'],
          [-1,(m.rhs-m.b)/m.a,M.square],
          [-1,right,'Это значение произведения. Разделите его на коэффициент при неизвестном.']);
      }
      case 'line-value':{
        if(!inLesson('fn-line',/^fn-line-[1-6]$/)||!pair(m.a)||!pair(m.b)||!finite(m.target)||m.a[0]===m.b[0])return null;
        const dx=m.b[0]-m.a[0],dy=m.b[1]-m.a[1],slope=dy/dx,intercept=m.a[1]-slope*m.a[0];
        return final([dx,dy,slope,intercept,slope*m.target+intercept],slope*m.target,M.intercept);
      }
      case 'tangent':{
        if(!inLesson('calc-tangent',/^calc-tangent-[1-6]$/)||!pair(m.a)||!pair(m.b)||!numbers(m,['x0','curve','value'])||m.a[0]===m.b[0])return null;
        const dx=m.b[0]-m.a[0],dy=m.b[1]-m.a[1];
        if(!close(m.value,m.a[1]+dy/dx*(m.x0-m.a[0])))return null;
        return diagnose([dx,dy,dy/dx],
          [0,-dx,'Вычтите абсциссу точки A из абсциссы точки B.'],
          [1,-dy,'Вычтите ординату точки A из ординаты точки B.'],
          ...(dy!==0?[[-1,dx/dy,M.slope]]:[]),
          ...(dy===0||!close(m.value,dx/dy)?[[-1,m.value,'Это ордината точки касания. Для производной нужен наклон касательной. Сравните ординаты двух точек на ней.']]:[]));
      }
      case 'derivative-sign':{
        if(!inLesson('calc-sign',/^calc-sign-[1245]$/)||!numbers(m,['left','right','coefficient'])||m.left>=m.right||!m.coefficient||!['minimum','maximum'].includes(m.target))return null;
        const minimum=m.target==='minimum',atRight=minimum===(m.coefficient>0);
        return final([m.left,m.right,atRight?m.right:m.left],atRight?m.left:m.right,
          minimum?'Здесь производная меняет плюс на минус. Для минимума найдите переход от минуса к плюсу.':
            'Здесь производная меняет минус на плюс. Для максимума найдите переход от плюса к минусу.');
      }
      case 'derivative-touch':{
        if(!inLesson('calc-sign',/^calc-sign-[36]$/)||!numbers(m,['zero','coefficient'])||!m.coefficient)return null;
        const touch='В точке касания производная равна нулю. Сравните её знаки слева и справа от точки.';
        return diagnose([m.zero,0,0],[1,1,touch],[-1,1,touch]);
      }
      case 'graph-negative-count':{
        if(!inLesson('calc-graph',/^calc-graph-[1-6]$/)||!numbers(m,['a','scale','increasingCount'])||!m.scale||m.a<=0||!Array.isArray(m.marked)||!m.marked.every(finite))return null;
        const slope=x=>m.scale*(x*x-m.a*m.a);
        const down=m.marked.filter(x=>slope(x)<0),left=down.filter(x=>x<0).length,right=down.length-left;
        if(m.marked.filter(x=>slope(x)>0).length!==m.increasingCount)return null;
        return diagnose([left,right,down.length],
          [0,m.marked.filter(x=>x<0).length,'Это все отмеченные точки слева от нуля. Оставьте только те, где график идёт вниз при движении вправо.'],
          [1,m.marked.filter(x=>x>=0).length,'Для каждой отмеченной точки с неотрицательной абсциссой проверьте, идёт ли график вниз при движении вправо.'],
          [-1,down.length+m.marked.filter(x=>slope(x)===0).length,'Проверьте точки с горизонтальной касательной. Производная там равна нулю. Нужны строго отрицательные значения.'],
          [-1,m.increasingCount,'Столько отмеченных точек с положительным наклоном. Найдите те, где график идёт вниз при движении вправо.'],
          ...([...new Set([left,right])].filter(x=>x!==m.increasingCount).map(x=>
            [-1,x,'Это число подходит для одной части рисунка. Посчитайте точки с отрицательным наклоном слева от нуля и при неотрицательных абсциссах.'])));
      }
      case 'integral-line':{
        if(!inLesson('calc-integral',/^calc-integral-[14]$/)||!numbers(m,['slope','intercept','left','right']))return null;
        const prim=x=>m.slope*x*x/2+m.intercept*x,hi=prim(m.right),lo=prim(m.left);
        return diagnose([hi,lo,hi-lo],
          [-1,hi,'Это значение первообразной на правой границе. Вычтите её значение на левой.'],
          [-1,lo-hi,'Проверьте порядок вычитания. Из значения первообразной справа вычитают значение слева.']);
      }
      case 'integral-crossing':{
        if(!inLesson('calc-integral',/^calc-integral-[25]$/)||!numbers(m,['slope','zero','left','right'])||m.left>=m.zero||m.zero>=m.right||m.slope<=0)return null;
        const left=m.slope*(m.zero-m.left)**2/2,right=m.slope*(m.right-m.zero)**2/2;
        return diagnose([m.zero,left,right,left+right],
          [-1,right-left,'Так получается интеграл со знаком. Для площади фигуры сложите площади двух треугольников.'],
          ...[...new Set([left,right])].map(area=>[-1,area,'Это площадь одного треугольника. Добавьте площадь второго.']));
      }
      case 'primitive-value':{
        if(!inLesson('calc-integral',/^calc-integral-[36]$/)||!numbers(m,['slope','intercept','x0','y0','target']))return null;
        const prim=x=>m.slope*x*x/2+m.intercept*x,lo=prim(m.x0),c=m.y0-lo,hi=prim(m.target);
        return final([lo,c,hi,hi+c],hi,'Это значение первообразной без постоянной. Определите постоянную по заданному значению функции.');
      }
      case 'heat':{
        if(!inLesson('applied-formula',/^applied-formula-heat(-new)?$/)||!numbers(m,['mass','capacity','rise']))return null;
        const part=m.mass*m.capacity;
        return final([part,part*m.rise],part,'Такое количество теплоты нужно для нагрева на один градус. Умножьте его на изменение температуры.');
      }
      case 'power':{
        if(!inLesson('applied-formula',/^applied-formula-power(-new)?$/)||!numbers(m,['voltage','resistance'])||m.resistance<=0)return null;
        const sq=m.voltage**2;
        return diagnose([sq,sq/m.resistance],
          [0,m.voltage,'Дано напряжение. Умножьте его само на себя.'],
          [-1,sq,'Это квадрат напряжения. Разделите его на сопротивление.'],
          [-1,m.voltage/m.resistance,'Перед делением на сопротивление возведите напряжение в квадрат.']);
      }
      case 'pressure':{
        if(!inLesson('applied-formula',/^applied-formula-pressure(-new)?$/)||!numbers(m,['density','gravity','depth','surface']))return null;
        const change=m.density*m.gravity*m.depth,pa=m.surface+change;
        return diagnose([change,pa,pa/1000],
          [1,change,'Это только прибавка к давлению. Сложите её с давлением на поверхности.'],
          [-1,pa,'Это давление в паскалях. Для перевода в килопаскали разделите его на тысячу.'],
          [-1,change/1000,'Это изменение давления в килопаскалях. Учтите ещё давление на поверхности в тех же единицах.']);
      }
      case 'braking':{
        if(!inLesson('applied-formula-limit',/^applied-limit-braking(-new)?$/)||!numbers(m,['speed','acceleration','distance'])||m.acceleration!==2)return null;
        const d=m.speed**2-4*m.distance,r=Math.sqrt(d);
        return diagnose([d,r,(m.speed-r)/2],
          [1,d,'Это дискриминант. Извлеките из него квадратный корень.'],
          [-1,(m.speed+r)/2,'Больший корень соответствует времени после остановки. Проверьте меньший корень.']);
      }
      case 'decay':{
        if(!inLesson('applied-formula-limit',/^applied-limit-decay(-new)?$/)||!numbers(m,['coefficient','initial','final'])||m.final<=0)return null;
        const ratio=m.initial/m.final,power=Math.log2(ratio);
        return final([ratio,power,m.coefficient*power],power,'Это значение логарифма. Умножьте его на коэффициент перед логарифмом в формуле времени.');
      }
      case 'voltage-limit':{
        if(!inLesson('applied-formula-limit',/^applied-limit-voltage(-new)?$/)||!numbers(m,['resistance','limit']))return null;
        const sq=m.resistance*m.limit;
        return final([sq,Math.sqrt(sq)],sq,'Это верхняя граница квадрата напряжения. Для самого напряжения извлеките неотрицательный корень.');
      }
      case 'motion':
      case 'production':{
        const travel=m.kind==='motion';
        if(travel?(!inLesson('applied-motion',/^applied-motion-(fast|slow|half)(-new)?$/)||!finite(m.distance)||typeof m.askFast!=='boolean'):
          (!inLesson('applied-work',/^applied-work-production(-new)?$/)||!finite(m.amount)))return null;
        if(!numbers(m,['gap','difference'])||m.gap<=0||m.difference<=0)return null;
        const value=(travel?m.distance:m.amount)*m.difference/m.gap,d=m.difference**2+4*value,r=Math.sqrt(d),slow=(r-m.difference)/2,fast=slow+m.difference;
        const steps=[value,d,r,slow],askFast=travel&&m.askFast;
        if(askFast)steps.push(fast);
        return diagnose(steps,
          [2,d,'Это дискриминант. Найдите его арифметический квадратный корень.'],
          [-1,askFast?slow:fast,!travel?'Это производительность первого мастера. Вычтите разницу в числе деталей за час.':
            askFast?'Это скорость более медленного велосипедиста. Прибавьте разницу скоростей.':'Это скорость более быстрого велосипедиста. Вычтите разницу скоростей.']);
      }
      case 'joint-work':{
        if(!inLesson('applied-work',/^applied-work-joint(-new)?$/)||!numbers(m,['first','second'])||m.first<=0||m.second<=0)return null;
        const a=1/m.first,b=1/m.second;
        return diagnose([a,b,a+b,1/(a+b)],
          [0,m.first,'Это время первого насоса. Какую долю бассейна он заполняет за час?'],
          [1,m.second,'Это время второго насоса. Какую долю бассейна он заполняет за час?'],
          [2,m.first+m.second,'Для совместной работы сложите доли бассейна, заполняемые за час.'],
          [-1,a+b,'Это доля бассейна за час. Разделите единицу на эту долю, чтобы найти время.'],
          [-1,m.first+m.second,'Насосы работают одновременно. Сначала сложите их часовые производительности.']);
      }
      case 'missing-worker':{
        if(!inLesson('applied-work',/^applied-work-missing(-new)?$/)||!numbers(m,['first','joint'])||m.first<=m.joint||m.joint<=0)return null;
        const rate=1/m.joint,second=rate-1/m.first;
        return diagnose([rate,second,1/second],
          [1,rate+1/m.first,'Из общей производительности вычтите производительность первой трубы.'],
          [-1,second,'Это часть бассейна, заполняемая второй трубой за час. Разделите единицу на эту долю.']);
      }
      case 'dilution':{
        if(!inLesson('applied-mixture',/^applied-mixture-water(-new)?$/)||!numbers(m,['mass','initial','target'])||m.target<=0)return null;
        const salt=m.mass*m.initial/100,total=100*salt/m.target;
        return final([salt,total,total-m.mass],total,'Это масса полученного раствора. Вычтите исходную массу, чтобы найти массу добавленной воды.');
      }
      case 'mixture':{
        if(!inLesson('applied-mixture',/^applied-mixture-mix(-new)?$/)||!numbers(m,['mass','high','low','target'])||m.high<=m.low)return null;
        const high=m.high*m.mass/100,salt=m.target*m.mass/100,delta=high-salt,gap=(m.high-m.low)/100,mass=delta/gap;
        return diagnose([high,salt,delta,gap,mass],
          [3,m.high-m.low,'Вы нашли разницу в процентных пунктах. Разделите её на сто, чтобы получить разницу долей.'],
          [-1,m.mass-mass,'Это масса более крепкого раствора. Вычтите её из общей массы смеси.'],
          [-1,delta,'Это разница в массе соли. Разделите её на разницу концентраций, выраженных долями.']);
      }
      case 'parabola-value':{
        if(!inLesson('fn-parabola',/^fn-parabola-[1-6]$/)||!numbers(m,['h','k','px','py','target'])||m.px===m.h)return null;
        const sq=(m.px-m.h)**2,y=m.py-m.k,a=y/sq,part=a*(m.target-m.h)**2;
        return diagnose([sq,y,a,part+m.k],
          [0,m.px-m.h,'Это разность абсцисс. Возведите её в квадрат.'],
          [-1,a,'Это коэффициент параболы. Подставьте в найденную формулу абсциссу из вопроса.'],
          ...(a!==part?[[-1,part,'Учтите ещё сдвиг по вертикали. Прибавьте ординату вершины со своим знаком.']]:[]));
      }
      case 'hyperbola-value':{
        if(!inLesson('fn-hyperbola',/^fn-hyperbola-[1-6]$/)||!numbers(m,['h','b','px','py','target'])||m.px===m.h||m.target===m.h)return null;
        const y=m.py-m.b,x=m.px-m.h,k=x*y,part=k/(m.target-m.h);
        return diagnose([y,x,k,part+m.b],
          [2,y/x,'В формуле коэффициент стоит в числителе. Умножьте разность ординат на знаменатель.'],
          [-1,k,'Это числитель дроби. Подставьте в знаменатель абсциссу из вопроса.'],
          [-1,part,'Это значение дроби. Прибавьте к нему сдвиг по вертикали с учётом знака.']);
      }
      case 'extreme-quadratic':
      case 'extreme-cubic':{
        const quad=m.kind==='extreme-quadratic';
        if(!inLesson('calc-extreme',quad?/^calc-extreme-[1245]$/:/^calc-extreme-[36]$/)||!numbers(m,['a','left','right'])||
          !['min','max'].includes(m.target)||m.left>=m.right||!m.a)return null;
        if(quad?!numbers(m,['h','k']):!(m.left===0&&m.a>0&&m.a<m.right))return null;
        const critical=quad?m.h:m.a,inside=m.left<=critical&&critical<=m.right;
        const f=x=>quad?m.a*(x-m.h)**2+m.k:x**3-3*m.a**2*x,values=[f(m.left),...(inside?[f(critical)]:[]),f(m.right)];
        const min=m.target==='min',best=(min?Math.min:Math.max)(...values);
        return diagnose([critical,...values,best],
          [-1,critical,inside?'Это абсцисса стационарной точки. Подставьте её в функцию и сравните результат со значениями на концах отрезка.':
            'Это абсцисса вершины за пределами отрезка. Сравните значения на концах отрезка.'],
          ...(!inside?[[-1,f(critical),'Вершина не принадлежит отрезку. Сравните значения на его концах.']]:[]),
          ...values.map(value=>[-1,value,min?'Это одно из проверяемых значений. Выберите наименьшее среди значений на концах и во всех стационарных точках внутри отрезка.':
            'Это одно из проверяемых значений. Выберите наибольшее среди значений на концах и во всех стационарных точках внутри отрезка.']));
      }
      case 'complement-chance':{
        if(!inLesson('prob-complement',/^prob-complement-chance-[25]$/)||!probability(m.p))return null;
        return final([1-m.p],m.p,'Это вероятность доставки вовремя. Вычтите её из единицы, чтобы учесть опоздание.');
      }
      case 'conditional':{
        if(!inLesson('prob-conditional',/^prob-conditional-[36]$/)||!positiveInteger(m.group)||!positiveInteger(m.event)||m.event>m.group||
          !task.prompt.startsWith('В школе 100 учеников.'))return null;
        return diagnose([m.group,m.event/m.group],
          [0,100,'Столько учеников во всей школе. Найдите число участников кружка робототехники.'],
          [-1,m.event/100,'В знаменателе нужны только участники кружка робототехники. Сколько их?']);
      }
      case 'fraction-expression':{
        if(!inLesson('expr-fractions',/^expr-fractions-[1-6]$/)||!positiveInteger(m.k)||![1,-1].includes(m.denSign)||!finite(m.x))return null;
        const exclude=-m.denSign*m.k,rest='x '+(m.denSign>0?'−':'+')+' '+m.k;
        return diagnose([exclude,rest,m.x+exclude],
          [0,-exclude,'Подставьте это число в знаменатель. Чтобы найти запрещённое значение, приравняйте знаменатель к нулю.'],
          [-1,m.x-exclude,'Это значение знаменателя. После сокращения остаётся множитель с противоположным знаком перед числом.']);
      }
      case 'log-expression':{
        if(!inLesson('expr-logarithms',/^expr-logarithms-[1-6]$/)||!numbers(m,['a','b','base'])||m.base<=1||m.a<=0||m.b<=0||
          !['sum','difference','quotient'].includes(m.operation))return null;
        const a=Math.log(m.a)/Math.log(m.base),b=Math.log(m.b)/Math.log(m.base);
        const value=m.operation==='sum'?a+b:m.operation==='difference'?a-b:a/b;
        return diagnose([a,b,value],
          [0,m.a,'Это аргумент первого логарифма. В какую степень нужно возвести основание, чтобы его получить?'],
          [1,m.b,'Это аргумент второго логарифма. Найдите показатель степени, дающий этот аргумент.'],
          [-1,a,'Это первый логарифм. Вычислите второй и примените действие из условия.']);
      }
      case 'double-angle':{
        if(!inLesson('algebra-double-angle',/^algebra-double-angle-[1-6]$/)||!numbers(m,['angle','coefficient'])||m.angle<=0||m.angle>=90)return null;
        return final([90-m.angle,2,1,2*m.coefficient],m.coefficient,'Остался ещё множитель из формулы синуса двойного угла. Выпишите эту формулу полностью.');
      }
      case 'two-mixtures':{
        if(!inLesson('applied-mixture',/^applied-mixture-two(-new)?$/)||!numbers(m,['addedMass','replacement','firstPercent','secondPercent','low','high'])||
          m.secondPercent<=m.firstPercent||m.high<=m.low)return null;
        const added=m.addedMass*m.replacement/100,total=added*100/(m.secondPercent-m.firstPercent),initial=total-m.addedMass;
        const salt=total*m.firstPercent/100,right=m.high*initial-100*salt;
        return diagnose([added,total,initial,salt,right,right/(m.high-m.low)],
          [2,total,'Это масса после добавки. Вычтите массу добавленной воды.'],
          [-1,initial,'Это масса обоих исходных растворов вместе. Выразите массу второго через массу первого.'],
          [-1,right,'Осталось разделить правую часть уравнения на разницу концентраций в процентных пунктах.']);
      }
      case 'exponential-value':
      case 'logarithm-value':{
        const exp=m.kind==='exponential-value';
        if(!inLesson('fn-explog',exp?/^fn-explog-[135]$/:/^fn-explog-[246]$/)||!numbers(m,['px','py','base','shift','target'])||m.base<=0||m.base===1||
          (exp?m.px!==1||!close(m.base+m.shift,m.py):!close(m.base**(m.py-m.shift),m.px)))return null;
        const value=exp?m.base**m.target:Math.log(m.target)/Math.log(m.base);
        return final([...(exp?[]:[m.py-m.shift]),m.base,value,value+m.shift],value,
          'Это значение до вертикального сдвига. Прибавьте свободное слагаемое со своим знаком.');
      }
      case 'finance-authored':{
        if(!inLesson('finance-lesson-01-ledger',/^finance-630197-(guided|independent)$/)||m.family!=='last_payment_from_fixed_first_two'||m.sourceId!=='630197')return null;
        const p=m.parameters;
        if(!numbers(p,['principal_thousand','annual_rate_percent','first_two_payments_thousand'])||p.principal_thousand<=0||p.annual_rate_percent<=0||p.first_two_payments_thousand<=0)return null;
        const k=1+p.annual_rate_percent/100,g1=p.principal_thousand*k,b1=g1-p.first_two_payments_thousand,g2=b1*k,b2=g2-p.first_two_payments_thousand,last=b2*k;
        if(b1<=0||b2<=0)return null;
        return {answers:[g1,b1,g2,b2,last],rules:[{step:2,final:false,wrong:g1,message:M.principal},{step:4,final:true,wrong:b2,message:M.lastInterest}]};
      }
      default:return null;
    }
  }
  function forAnswer(options={}){
    if(!options||typeof options!=='object'||Array.isArray(options))return null;
    const {lesson,task,question,step,mode,input}=options;
    if(!lesson||!task||!question||!Array.isArray(lesson.tasks)||!lesson.tasks.includes(task)||typeof task.id!=='string'||!Array.isArray(task.steps)||!task.steps.length||!Number.isInteger(step)||!['guided','plan','independent'].includes(mode)||question.choices)return null;
    if(mode==='guided'){
      const authored=task.steps[step];
      if(!authored||question.prompt!==authored.prompt||question.answer!==authored.answer)return null;
    }else if(step!==0||question.answer!==task.answer)return null;
    try{
      const value=number(input);if(!finite(value)||!finite(question.answer))return null;
      if(typeof root.ProfileCheck?.check==='function'&&root.ProfileCheck.check(question.answer,input,question.choices,question))return null;
      if(close(value,question.answer))return null;
      const context=describe(lesson,task);if(!context||context.answers.length!==task.steps.length)return null;
      if(!context.answers.every((answer,index)=>typeof answer==='number'?close(answer,task.steps[index]?.answer):answer===task.steps[index]?.answer)||!close(context.answers.at(-1),task.answer))return null;
      const rule=context.rules.find(item=>(mode==='guided'?step===item.step:item.final)&&finite(item.wrong)&&!close(item.wrong,question.answer)&&close(value,item.wrong));
      return rule?.message||null;
    }catch(_){return null;}
  }
  const api={forAnswer};root.ProfilePracticeFeedback=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
