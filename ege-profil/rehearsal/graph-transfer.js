// The plotted curves, axes, marked points and tangent directions all use the
// same transform. Labels live outside the plotting rectangle.
(function (root) {
  'use strict';
  const num = n => String(n).replace('-', '−');
  const signed = n => (n<0?' − ':' + ') + Math.abs(n);
  const arg = n => n<0 ? '(' + num(n) + ')' : num(n);
  const ink = '#193d54', curve = '#006966', accent = '#ab4013';
  const X = x => 166 + 27*x, Y = y => 130 - 18*y;
  const round = x => +x.toFixed(3);
  const line = (x1,y1,x2,y2,stroke,w=1,dash='') =>
    `<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" stroke="${stroke}" stroke-width="${w}"`+
    (dash ? ` stroke-dasharray="${dash}"` : '') + '/>';
  const label = (x,y,t,align='middle',color=ink) =>
    `<text x="${x}" y="${y}" text-anchor="${align}" fill="${color}">${t}</text>`;
  const point = (x,y) =>
    `<circle cx="${round(X(x))}" cy="${round(Y(y))}" r="4.3" stroke="white" stroke-width="1.5" fill="${accent}"/>`;
  function grid(title,legend,alt,plot) {
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 248" role="img" aria-label="${alt}" font-family="system-ui,sans-serif" font-size="14" font-weight="600" stroke-linecap="round" stroke-linejoin="round">`;
    svg += '<rect width="320" height="248" rx="12" fill="#f3f8fa"/>';
    svg += label(22,20,title,'start',curve)+label(299,20,legend,'end',accent);
    for(let j=-5;j<=5;j++) {
      if(j!==0) svg += line(X(j),40,X(j),220,'#cbdbe2')+line(31,Y(j),301,Y(j),'#cbdbe2');
      svg += label(X(j),239,num(j)) + label(26,Y(j)+5,num(j),'end');
    }
    svg += line(31,130,306,130,ink,1.4)+line(166,220,166,32,ink,1.4);
    svg += `<path fill="${ink}" d="M309 130l-8 -4v8Z M166 29l-4 8h8Z"/>`+label(311,121,'x')+label(179,35,'y');
    return svg+plot+'</svg>';
  }

  // One polyline per continuous piece. A pole must not produce a vertical
  // segment, nor should an out-of-range value be projected onto a frame edge.
  function plot(f, limit=200, last=limit) {
    const pieces = [];
    let points = [];
    for (let j=-limit;j<=last;j++) {
      const x = j/40, y = f(x);
      if (Math.abs(y)<=5) points.push(round(X(x))+','+round(Y(y)));
      else if(points.length) { pieces.push(points); points=[]; }
    }
    if(points.length) pieces.push(points);
    return pieces.map(p=>
      `<polyline points="${p.join(' ')}" fill="none" stroke="${curve}" stroke-width="2.7"/>`).join('');
  }

  // [h, b, xA, yA, target]. The new denominators have different magnitudes
  // at A and the target. Neither has magnitude one, so multiplication and
  // division cannot give the same result at either step.
  const shifted = (i,original) => (original === true ?
    [[1,-1,3,3,0],[-1,2,1,-1,-2],[-2,1,1,3,-1]] :
    [[-1,-1,-5,3,1],[1,2,4,-2,-1],[-2,3,4,5,1]])[i];
  const bank = {
    dSlope(i, original = false) {
      const [a,k,offset,marked] = [
        [2,1/8,0.3,[-4,-3,-2,1,2,3,4]],
        [2,-1/8,original===true ? -0.4 : 1.5,[-4,-3,-2,0,2,3,4]],
        [3,1/16,original===true ? 0.6 : -1.2,[-4,-3,-2,-1,0,1,2,4]]
      ][i];
      const f = x => k*x*(x*x-3*a*a)+offset;
      const slope = x => 3*k*(x*x-a*a);
      const down = marked.filter(x=>slope(x)<0);
      const flat = marked.filter(x=>slope(x)===0);
      const up = marked.filter(x=>slope(x)>0);
      const answer = down.length;
      const below = marked.filter(x=>f(x)<0).length;
      const above = marked.filter(x=>f(x)>0).length;
      const list = xs => xs.map(num).join(', ');
      let drawing = plot(f,178);
      for(const x of marked) {
        const y = f(x), s = slope(x);
        const d = 13/Math.hypot(27,18*s);
        drawing += line(X(x-d),Y(y-s*d),X(x+d),Y(y+s*d),'#fff',5.5);
        drawing += line(X(x-d),Y(y-s*d),X(x+d),Y(y+s*d),accent,2.4);
        drawing += point(x,y);
      }
      const rise = k>0 ? 'поднимается' : 'опускается';
      const fall = k>0 ? 'опускается' : 'поднимается';
      const alt = `График f слева направо ${rise} до x = −${a}, затем ${fall} до x = ${a} и вновь ${rise}. В точках поворота касательные горизонтальны. Отмечены абсциссы ${list(marked)}.`;
      return {
        title:'Где касательная идёт вниз', unit:'', answer,
        prompt:`На графике y = f(x) отмечены точки с абсциссами ${list(marked)}. Короткие отрезки показывают касательные. В скольких отмеченных точках f′(x) < 0?`,
        figure:grid('y = f(x)','касательные',alt,drawing),
        // When the two half-planes contain equal numbers of marks, either
        // height count can lead to this guess. The slope is the invariant.
        heightCount: below===above && below!==answer ? below : undefined,
        mistake:[answer+flat.length, above===answer+flat.length ?
          'Столько точек выше оси x. Столько же получится, если к убывающим касательным добавить горизонтальные. Оставь только те отрезки, у которых правый конец ниже левого.' :
          'Проверь горизонтальные касательные. В таких точках производная равна нулю. Нужны только отрезки, у которых правый конец ниже левого.'],
        methods:[
          ['Посмотреть на наклон каждой касательной слева направо','Знак производной показывает, идёт ли касательная вверх или вниз при увеличении x.'],
          ['Посчитать точки ниже оси x','Высота точки даёт знак функции. Для производной важен наклон.'],
          ['Включить горизонтальные касательные в число убывающих','У горизонтальной касательной угловой коэффициент равен нулю.']
        ],
        steps:[
          ['Сколько отмеченных касательных горизонтальны?','Просмотри только короткие отрезки с точками. Сравни каждый с осью x.',flat.length,`Горизонтальный наклон при x = ${list(flat)}. Таких точек ${flat.length}.`],
          ['Проверь наклон и выше, и ниже оси x. Сколько касательных идут вверх слева направо?','Для каждого наклонного отрезка сравни высоту правого конца с высотой левого. Считай отрезки с более высоким правым концом.',up.length,`Положительный наклон при x = ${list(up)}. Таких точек ${up.length}.`],
          ['Сколько отмеченных точек имеют отрицательную производную?',`Смотри на наклон и выше, и ниже оси x. Из ${marked.length} отметок исключи горизонтальные касательные и те, что идут вверх. Проверь оставшиеся по рисунку.`,answer,`Убывающие касательные при x = ${list(down)}. Получаем ${marked.length} − ${flat.length} − ${up.length} = ${answer}.`]
        ],
        solution:`Касательная идёт вниз слева направо при x = ${list(down)}. Только здесь среди отметок f′(x) < 0. Ответ ${answer}.`
      };
    },
    fShift(i, original = false) {
      const [h,b,x,y,t] = shifted(i,original);
      const k = (x-h)*(y-b), answer = k/(t-h)+b;
      const formula = `k/(x${signed(-h)})${signed(b)}`;
      const A = `A(${num(x)}; ${num(y)})`;
      const drawing = line(X(h),40,X(h),220,accent,1.6,'5 4')+
        line(31,Y(b),301,Y(b),accent,1.6,'5 4')+
        plot(z=>k/(z-h)+b)+point(x,y)+label(X(x)+(y===5?-12:12),Y(y)+(k>0&&y<5?-10:19),'A','middle',accent);
      return {
        title:'Гипербола со сдвигами', unit:'', answer,
        prompt:`Гипербола y = ${formula} проходит через ${A}. Найди значение y при x = ${num(t)}.`,
        figure:grid('y = f(x)','пунктир — асимптоты',`Гипербола через ${A}. Асимптоты x = ${num(h)}, y = ${num(b)}. Единица по каждой оси соответствует одному делению.`,drawing),
        mistake:[answer-b,answer-b===k ?
          'Это коэффициент k. При заданном x знаменатель равен единице и дробь равна k. Осталось учесть вертикальный сдвиг.' :
          `Получено значение одной дроби. Как учесть сдвиг графика по вертикали на ${num(b)}?`],
        methods:[
          ['Подставить координаты A в формулу и выразить k','Вычти вертикальный сдвиг из ординаты и умножь результат на знаменатель.'],
          ['Умножить координаты точки A без учёта сдвигов','Учитывай обе пунктирные прямые. Координаты отсчитываются относительно их пересечения.'],
          original===true ?
            [`Принять ${num(t)} за значение k`,'Задана новая абсцисса. Коэффициент гиперболы сначала найди по точке A.'] :
            ['Умножить найденный k на новый знаменатель и прибавить сдвиг','В формуле гиперболы k стоит в числителе. При подстановке новой абсциссы раздели k на полученный знаменатель.']
        ],
        steps:[
          ['Какое значение принимает знаменатель в точке A?',`Подставь абсциссу ${num(x)} вместо x в выражение x${signed(-h)}.`,x-h,`Знаменатель равен ${num(x)}${signed(-h)} = ${num(x-h)}.`],
          ['Чему равен k?',`Из ординаты ${num(y)} вычти число ${num(b)} со знаком. Умножь результат на найденный знаменатель ${num(x-h)}.`,k,`k = (${num(y)}${signed(-b)}) · ${arg(x-h)} = ${num(k)}.`],
          [`Какова ордината при x = ${num(t)}?`,`Заново вычисли знаменатель ${num(t)}${signed(-h)}. Раздели ${num(k)} на него и учти сдвиг по вертикали.`,answer,`y = ${num(k)}/${arg(t-h)}${signed(b)} = ${num(answer)}.`]
        ],
        solution:`Из условия для ${A} следует k = (${num(x)}${signed(-h)})(${num(y)}${signed(-b)}) = ${num(k)}. При x = ${num(t)} имеем y = ${num(k)}/(${num(t)}${signed(-h)})${signed(b)} = ${num(answer)}.`
      };
    },
    dInterval(i) {
      const [lo,hi,roots,touch,initial] = [
        [-5,5,[-3,2],-3,-1],
        [-4,5,[-3,-1,3],-1,1],
        [-5,4,[-4,-2,1,3],-2,-1]
      ][i];
      const signs = [initial];
      for (const x of roots) signs.push(signs.at(-1)*(x===touch ? 1 : -1));
      // Join arcs at roots. Slopes agree at crossings and vanish on both
      // sides of the touching zero. The two outer arcs end off the chart.
      function derivative(x) {
        const j = roots.filter(r=>r<x).length;
        const a = roots[j-1] ?? lo-2, b = roots[j] ?? hi+2;
        const t = (x-a)/(b-a);
        const factor = a===touch ? t : b===touch ? 1-t : 1;
        return signs[j]*2.7*(b-a)*t*(1-t)*factor;
      }
      const drawing = plot(derivative,-40*lo,40*hi)+roots.map(x=>point(x,0)).join('');
      const zeros = roots.map(num).join(', ');
      const intervals = signs.map(s=>s>0?'+':'−').join(', ');
      const alt = `Нули производной при x = ${zeros}. Знаки производной на промежутках слева направо по порядку: ${signs.map(s=>s>0?'плюс':'минус').join(', ')}.`;
      const changes = roots.filter(x=>x!==touch);
      const answer = changes.length;
      const extrema = changes.map(x=>`при x = ${num(x)} ${signs[roots.indexOf(x)]>0?'максимум':'минимум'}`).join(', ');
      const motion = signs[roots.indexOf(touch)]>0?'возрастает':'убывает';
      return {
        title:'Касание и экстремумы', unit:'', answer,
        prompt:`Дан график производной y = f′(x) на отрезке [${num(lo)}; ${num(hi)}]. Сколько точек локального экстремума у функции f внутри этого отрезка? Концы не учитывай.`,
        figure:grid('y = f′(x)','нули производной',alt,drawing),
        mistake:[roots.length,'Получилось число нулей производной. В каждом ли из них график переходит на другую сторону оси x?'],
        methods:[
          ['Посчитать смены знака производной','В точках экстремума этой функции возрастание сменяется убыванием или наоборот.'],
          ['Посчитать все нули производной','В месте касания знак производной может остаться прежним. Сравни знаки по обе стороны от нуля.'],
          ['Посчитать вершины и впадины нарисованной линии','Так найдутся экстремумы самой производной. Для поведения функции f важен знак её производной.']
        ],
        steps:[
          ['Сколько различных нулей у производной?', 'Учти все встречи линии с осью x, включая касание.',roots.length,`Нули производной при x = ${zeros}. Всего ${roots.length}.`],
          ['При каком x производная равна нулю и сохраняет знак?', 'Найди точку, где линия касается оси x и остаётся по ту же сторону от неё.',touch,`При x = ${num(touch)} есть касание. Функция ${motion} и слева, и справа от этой точки.`],
          ['Сколько точек экстремума у функции f внутри отрезка?',`Исключи касание при x = ${num(touch)}. Проверь смену знака у каждого оставшегося нуля.`,answer,`Учитываем только переходы через ось. Получается ${roots.length} − 1 = ${answer}.`]
        ],
        solution:`Знаки f′ слева направо: ${intervals}. При x = ${num(touch)} знак сохраняется. У функции f ${extrema}. Ответ ${answer}.`
      };
    },
    dLocal(i) {
      // The third example touches at −2 and crosses at 1. Its quadratic,
      // cubic and linear pieces agree in value and slope at the two joins.
      const touching = x => x<=-1 ? (x+2)**2/2 : x>=1 ? 1-x : (1-x)*(1-(x-1)*(x-2)/8);
      const [u,v,min,end,derivative,signs] = [
        [-2,4,true,5,x=>(x+2)*(x-4)/6,['+','−','+']],
        [-4,2,true,4,x=>-(x+4)*(x-2)/6,['−','+','−']],
        [-2,1,false,5,touching,['+','+','−']]
      ][i];
      const roots = [u,v];
      const touch = signs[0]===signs[1];
      const target = min ? 'минимума' : 'максимума';
      const change = min ? 'с минуса на плюс' : 'с плюса на минус';
      const answer = roots.find((x,j)=>signs[j]===(min?'−':'+') && signs[j]!==signs[j+1]);
      const wrong = roots.find(x=>x!==answer);
      const above = j => signs[j]==='+' ? 'выше' : 'ниже';
      const alt = `График производной идёт ${above(0)} оси x до ${num(u)}, ${touch?'касается':'пересекает'} её при x = ${num(u)} и идёт ${above(1)} оси до ${v}. При x = ${v} линия пересекает ось и дальше проходит ${above(2)} неё.`;
      return {
        title:'Знак производной и экстремум', unit:'', answer,
        prompt:`Дан график производной y = f′(x) на отрезке [−5; ${end}]. Найди абсциссу точки локального ${target} функции f внутри этого отрезка. Концы не учитывай.`,
        figure:grid('y = f′(x)','нули производной',alt,plot(derivative,200,40*end)+point(u,0)+point(v,0)),
        mistake:[wrong,touch?
          `При x = ${num(wrong)} график касается оси. Сравни знаки f′ слева и справа от этой точки. Есть ли смена знака?` :
          wrong===roots.length ?
          'Столько нулей у производной. При таком x у функции максимум. Найди абсциссу, где производная меняет знак с минуса на плюс.' :
          `При x = ${num(wrong)} получился другой экстремум. Для ${target} найди переход ${change}.`],
        methods:[
          ['Посмотреть на знаки производной по обе стороны от каждого нуля','Знак производной показывает, растёт или убывает сама функция.'],
          ['Выбрать самую высокую точку нарисованной линии','Нарисована производная. Высота её графика описывает наклон касательной к графику функции.'],
          ['Сравнить значения на концах отрезка','Вопрос о локальном экстремуме внутри отрезка. Посмотри, как ведёт себя функция рядом с каждым нулём производной.']
        ],
        steps:[
          ['Сколько различных нулей имеет производная внутри отрезка?','Найди все точки, где нарисованная линия встречается с осью x. Включай и касание, если оно есть.',2,`Нули производной при x = ${num(u)} и x = ${v}. Проверим оба.`],
          [`В какой точке у f локальный ${min?'минимум':'максимум'}? Введи x.`,`Смотри на график слева направо. Выше оси производная положительна, ниже отрицательна. Найди переход ${change}.`,answer,`Знаки на трёх промежутках слева направо: ${signs.join(', ')}. При x = ${num(answer)} знак меняется ${change}.`]
        ],
        solution:`При переходе через ${num(u)} ${touch?'знак сохраняется':'производная меняет знак'}. В точке ${v} график пересекает ось. Для ${target} нужна смена ${change}, она происходит при x = ${num(answer)}.`
      };
    }
  };
  // One further misconception and the next move after each unfinished result.
  function recovery(key, i, task, original) {
    const [a, b, c] = task.steps.map(step => step[2]);
    const item = (value, message, ...resume) => ({trap:[value, message], resume});
    switch (key) {
      case 'dSlope': return item([5,5,7][i],
        'Столько касательных не горизонтальны. Высота точки над осью x не определяет знак производной. Оставь отрезки, которые идут вниз слева направо.',
        'Это число горизонтальных касательных. Для строгого неравенства исключи их и проверь наклон остальных слева направо.',
        'Столько касательных поднимаются. Убери их и горизонтальные касательные из общего числа отмеченных точек.');
      case 'fShift': {
        const [h,offset,x,y,t] = shifted(i,original);
        return item(y*(x-h)/(t-h)+offset,
          'Проверь, как найден k. До умножения на знаменатель вычти из ординаты A вертикальный сдвиг с его знаком.',
          'Это знаменатель в точке A. Умножь его на разность между ординатой A и вертикальным сдвигом.',
          'Это коэффициент k. Замени абсциссу точки A на запрошенную в условии и пересчитай знаменатель. В конце учти сдвиг по вертикали.');
      }
      case 'dInterval': return item(task.answer+2,
        'Проверь, не вошли ли в подсчёт оба конца отрезка. Внутри отрезка отмечай только переходы графика производной через ось.',
        'Это число нулей производной. У каждого нуля сравни знаки производной слева и справа. Введи абсциссу того нуля, у которого знаки одинаковы.',
        'Это абсцисса касания без смены знака. Исключи её и посчитай оставшиеся нули со сменой знака.');
      case 'dLocal': return item(0,
        'В точке экстремума на этом рисунке нулю равна ордината графика производной. Найди абсциссу, проверив направление смены знака.',
        'Это число нулей производной. Сравни знаки по обе стороны каждого нуля и запиши x там, где знак меняется ' + (i===2?'с плюса на минус.':'с минуса на плюс.'));
    }
  }
  for (const [key, make] of Object.entries(bank)) {
    bank[key] = (i, original) => {
      const task = make(i, original);
      task.recovery = recovery(key, i, task, original);
      return task;
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = bank;
  else Object.assign(root.ProfileRehearsals ||= {}, bank);
})(globalThis);
