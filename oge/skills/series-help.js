(function () {
  "use strict";

  // Use the generator's own verification model, table or figure. A few
  // reviewed generators export operands only in their fixed prompt grammar.
  // If that grammar changes, keep the original hint rather than guessing.
  const fmt = n => String(Number(n.toPrecision(12))).replace("-", "−").replace(".", ",");
  const operand = n => n < 0 ? "(" + fmt(n) + ")" : fmt(n);
  const decimal = text => Number(text.replace("−","-").replace(",","."));
  function linear(a,b=0) {
    if (!a) return fmt(b);
    return (a===1?"":a===-1?"−":fmt(a)) + "x" + (!b?"":(b<0?" − ":" + ")+fmt(Math.abs(b)));
  }
  function signed(t) {
    const match = /^Вычисли: (−?\d+) ([+−]) (?:\(−(\d+)\)|(\d+))\.$/.exec(t.prompt);
    if (!match) return;
    const [,start,op,negative,positive] = match;
    const n = negative || positive, right = (op==="+") === !!positive;
    return [`От точки ${start} куда двигаться при действии ${op} ${negative?"(−"+n+")":n}?`,
      right?"Вправо":"Влево", right?"Влево":"Вправо",
      op==="−" ? `Вычитание заменяется прибавлением противоположного числа. Какой знак у числа, противоположного ${negative?"−":""}${n}?` :
        `Посмотри на знак второго слагаемого. Положительное сдвигает точку вправо, отрицательное влево.`,
      `Отсчитай от ${start} столько единичных шагов, сколько показывает число ${n}. Запиши, где остановишься.`];
  }
  function decimalStep(t) {
    const match = /^Вычисли: (\d+(?:,\d+)?) ([+−×÷]) (\d+(?:,\d+)?)\.$/.exec(t.prompt);
    if (!match) return;
    const [,a,op,b] = match;
    const left = Math.round(decimal(a)*100), right = Math.round(decimal(b)*100);
    if (op==="÷") return [`Как разделить ${a} на ${b}, если выразить оба числа в сотых?`,
      `${left} ÷ ${right}`, `${a} ÷ ${right}`,
      `Только делитель вырос в 100 раз. Чтобы частное сохранилось, во сколько раз увеличить делимое?`,
      `Выполни деление целых чисел. Для проверки умножь результат на ${b}.`];
    return [`Сколько сотых в числе ${a}?`, String(left), fmt(left/10),
      `В единице 100 сотых. Для перехода от единиц к сотым умножь ${a} на 100.`,
      op==="×" ? `Умножь число сотых на ${b}. Вернись к десятичной записи.` :
        `Вырази ${b} в сотых. Выполни действие «${op}» с числами сотых, затем верни запятую.`];
  }
  function division(t) {
    const match = /^Раздели (\d+) на (\d+)\. В ответе укажи/.exec(t.prompt);
    if (!match) return;
    const [,total,d] = match, quotient = t.variant.endsWith("quotient") || t.variant==="quotient-with-remainder";
    return [`Запишем ${total} = ${d} · q + r, где q — число полных групп, r — остаток. Что здесь спрашивают?`,
      quotient?"q":"r", quotient?"r":"q",
      quotient?`Число r показывает, сколько единиц останется за пределами полных групп по ${d}.`:
        `Число q показывает количество полных групп по ${d}. Посмотри, что остаётся после их выделения.`,
      `Подбери целое q так, чтобы ${d} · q ≤ ${total}, а следующая группа уже не поместилась. Остаток должен быть меньше ${d}.`];
  }
  function fractions(t) {
    const match = /^Вычисли: (\d+)\/(\d+) ([+−]) (\d+)\/(\d+)\./.exec(t.prompt);
    if (!match) return;
    const [,a,b,op,c,d] = match;
    if (b===d) return [`Каким будет знаменатель суммы ${a}/${b} + ${c}/${d} до сокращения?`, b, String(2*b),
      "Складываются количества одинаковых долей. Размер доли остаётся тем же.",
      `Сложи ${a} и ${c}. Запиши результат над общим знаменателем.`];
    let common = +b;
    while (common % d) common += +b;
    const [num,den] = common===+b ? [c,d] : [a,b];
    return [`Как записать ${num}/${den} со знаменателем ${common}?`,
      `${num*(common/den)}/${common}`, `${num}/${common}`,
      `Знаменатель умножили на ${common/den}. Что сделать с числителем, чтобы величина дроби сохранилась?`,
      `Проверь, что вторая дробь тоже записана со знаменателем ${common}. Выполни действие «${op}» с числителями в исходном порядке.`];
  }
  function equation(t) {
    const m = t.verification;
    if (!m) return;
    if (t.familyId==="eq-root-meaning") return [
      `Как проверить число из ответа «${t.options[0].text}»?`,
      `Подставить его в ${linear(m.leftA,m.leftB)} и сравнить с ${fmt(m.rightB)}`,
      `Подставить ${fmt(m.rightB)} вместо x и сравнить с выбранным числом`,
      `Справа уже стоит ${fmt(m.rightB)}. Кандидата на роль корня подставляют вместо x.`,
      `Проверь, совпадут ли обе части. Если нет, так же проверь другой вариант.`];
    switch (m.kind) {
      case "linear-equation":
        if (m.rightA) return [`Вычитаем ${linear(m.rightA)} из обеих частей. Что останется слева?`,
          linear(m.leftA-m.rightA,m.leftB), linear(m.leftA+m.rightA,m.leftB),
          `Здесь сложены коэффициенты. Запиши разность ${fmt(m.leftA)} − ${operand(m.rightA)}. Свободное слагаемое сохраняется.`,
          `Справа останется ${fmt(m.rightB)}. Теперь убери свободное слагаемое слева и раздели обе части на коэффициент при x.`];
        return [`Как убрать свободное слагаемое ${fmt(m.leftB)} слева?`,
          `Прибавить ${operand(-m.leftB)} к обеим частям`, `Прибавить ${operand(m.leftB)} к обеим частям`,
          `Получится ${fmt(2*m.leftB)} вместо нуля. Какое число противоположно ${fmt(m.leftB)}?`,
          `Слева останется ${linear(m.leftA)}. Проделай то же действие справа и раздели обе части на ${fmt(m.leftA)}.`];
      case "constant-denominator-linear":
        return [`Как оставить слева только числитель ${linear(m.a,m.b)}?`,
          `Умножить обе части на ${m.denominator}`, `Разделить обе части на ${m.denominator}`,
          `Повторное деление увеличит знаменатель до ${m.denominator**2}. Как отменить деление на ${m.denominator}?`,
          `Справа получится ${operand(m.right)} · ${m.denominator}. Реши линейное уравнение.`];
      case "bracket-linear":
      case "two-bracket-linear": {
        const a = m.a ?? m.leftA, b = m.offset ?? m.leftOffset;
        return [`Как раскрыть скобки в ${fmt(a)}(${linear(1,b)})?`, linear(a,a*b), linear(a,b),
          `Умножение затронуло только x. Найди ещё и произведение ${fmt(a)} · ${operand(b)}.`,
          `Проверь правую часть, затем собери слагаемые с x слева, а свободные числа справа.`];
      }
      case "quadratic-selected-root":
      case "quadratic-no-real-roots":
        if (!m.c) return [`Какой общий множитель есть у обоих слагаемых в выражении ${linear(m.a)}² ${m.b<0?"−":"+"} ${linear(Math.abs(m.b))}?`,
          "x", "x²",
          "У второго слагаемого только один множитель x. Сохрани многочлен в скобках.",
          `Разбери оба случая, когда каждый из множителей равен нулю. Затем выбери ${m.request} корень.`];
        return [`Выбери формулу дискриминанта при a = ${fmt(m.a)}, b = ${fmt(m.b)}, c = ${fmt(m.c)}.`,
          `${operand(m.b)}² − 4 · ${operand(m.a)} · ${operand(m.c)}`,
          `${operand(m.b)}² + 4 · ${operand(m.a)} · ${operand(m.c)}`,
          "В формуле D = b² − 4ac перед произведением стоит минус. Знаки коэффициентов учитывай отдельно.",
          "Вычисли D. По его знаку определи число действительных корней. Сверься с вопросом задачи."];
      case "linear-rational": {
        const excluded = m.denominatorRoot;
        return [`При каком x знаменатель ${linear(1,-excluded)} равен нулю?`,
          `x = ${fmt(excluded)}`, `x = ${fmt(excluded?-excluded:1)}`,
          `Подставь выбранное значение вместо x в ${linear(1,-excluded)}. Должен получиться ноль.`,
          `Исключи это значение. Умножь обе части на знаменатель. Справа получится ${operand(m.right)} · (${linear(1,-excluded)}).`];
      }
    }
  }

  function functions(t) {
    const v = t.visual;
    switch (t.familyId) {
      case "func-point-membership": {
        const point = t.options.map(o=>o.text.match(/^\((−?\d+); (−?\d+)\)$/)).find(p=>p&&p[1]!==p[2]);
        if (!point) return;
        return [`Начни с точки ${point[0]}. Какое число нужно подставить вместо x?`, point[1], point[2],
          "Выбрана вторая координата. Она показывает значение y, с которым надо сравнить результат.",
          `Посчитай значение по формуле и сравни с ${point[2]}. Если не совпало, проверь другую точку.`];
      }
      case "func-table-rule": {
        const [[x1],[x2]] = t.table.rows;
        return [`На сколько изменился x от первой строки ко второй, от ${fmt(x1)} до ${fmt(x2)}?`,
          fmt(x2-x1), fmt(x1-x2), `Вычитай начальное значение из конечного. Получится ${fmt(x2)} − ${operand(x1)}.`,
          "Так же найди изменение y. Раздели его на изменение x и проверь формулу по одной строке."];
      }
      case "func-graph-formula":
        return ["Как меняется y при движении по этой прямой вправо?", v.k>0?"Растёт":"Убывает", v.k>0?"Убывает":"Растёт",
          "Сравни высоты двух точек слева направо. Какая точка выше?",
          `Коэффициент при x ${v.k>0?"положительный":"отрицательный"}. Найди значение y в месте пересечения с вертикальной осью.`];
      case "func-axis-scale": {
        const [[x1,y1],[x2,y2]] = v.points;
        return [`От первой точки ко второй y меняется от ${fmt(y1)} до ${fmt(y2)}. Как вычислить изменение y?`,
          `${fmt(y2)} − ${operand(y1)}`, `${fmt(y1)} − ${operand(y2)}`,
          "Изменение посчитано в обратном направлении. Сначала запиши конечную координату.",
          `Раздели изменение y на изменение x, равное ${fmt(x2)} − ${operand(x1)}. Пользуйся подписями осей.`];
      }
      case "func-parabola-formula":
        return [`Ветви параболы направлены ${v.a>0?"вверх":"вниз"}. Какой знак у коэффициента при x²?`,
          v.a>0?"Плюс":"Минус",v.a>0?"Минус":"Плюс",
          "Сравни рисунок с графиком y = x², ветви которого идут вверх. Минус перед x² отражает их вниз.",
          `Проверь оставшиеся формулы в вершине с координатами (${fmt(v.points[0][0])}; ${fmt(v.points[0][1])}).`];
      case "func-inverse-coefficient": {
        const [x,y] = v.points[0];
        return [`Как выразить k из y = k/x при x ≠ 0?`, "k = x · y", "k = y/x",
          "Деление на x уже есть справа. Какое действие его отменит?",
          `Подставь обе координаты отмеченной точки (${fmt(x)}; ${fmt(y)}). Проверь знак произведения.`];
      }
      case "func-graph-match": {
        const plot = v.plots.find(p=>p.family==="inverse");
        return [`У графика ${plot.label} две отдельные ветви. Какая запись объясняет разрыв при x = 0?`,
          "Деление на x", "Возведение x в квадрат",
          "Ноль можно возвести в квадрат. Какое действие невозможно выполнить с нулём в знаменателе?",
          "Найди соответствующую формулу. Различи два других графика по форме и проверь их по отмеченным точкам."];
      }
    }
  }

  function bridges(t) {
    const m = t.math;
    switch (t.familyId) {
      case "bridge-decimal-product": {
        const a = m.leftPlaces, b = m.rightPlaces;
        return [`В первом множителе знаков после запятой ${a}, во втором ${b}. Сколько знаков отделить в произведении до удаления конечных нулей?`,
          String(a+b), String(Math.max(a,b)),
          "Учтена только одна дробная часть. При умножении учитывай обе.",
          `Перемножь ${fmt(m.leftUnits)} и ${fmt(m.rightUnits)}. Отдели нужное количество цифр справа. Проверь знак.`];
      }
      case "bridge-root-point": {
        const a = Math.floor(Math.sqrt(m.radicand));
        return [`Сравни ${a}² и ${m.radicand}. Какое число больше?`, String(m.radicand), `${a}²`,
          `Проверь квадрат. Умножь ${a} на себя и сравни с ${m.radicand}.`,
          `Вычисли ещё и ${a+1}². Найди нужный промежуток на прямой и обрати внимание на шаг делений.`];
      }
      case "bridge-algebraic-fraction":
        return [`Как разложить x² − ${m.a*m.a}?`, `(x − ${m.a})(x + ${m.a})`, `(x − ${m.a})²`,
          `В квадрате разности появится ещё и −${2*m.a}x. Сверь с числителем.`,
          `При x ≠ ${m.a} сократи общий множитель x − ${m.a}. ${m.multiplier===1?"":"Сохрани множитель "+fmt(m.multiplier)+" перед скобками. "}Подставь x = ${fmt(m.x)}.`];
      case "exam-probability-remainder": {
        const match = /^В мешке (\d+) одинаковых на ощупь жетонов пяти цветов\. Красных — (\d+), синих — (\d+), зелёных — (\d+)\./.exec(t.prompt);
        if (!match) return;
        const [,all,a,b,c] = match;
        return ["Как узнать, сколько всего жёлтых и белых жетонов?", `${all} − ${a} − ${b} − ${c}`, `${all} − ${a} − ${b}`,
          `В остаток попали и зелёные жетоны. По условию их ${c}. Убери и их.`,
          "Для одного из этих двух цветов возьми половину остатка. Для обоих вместе нужен весь остаток. Сверь перечень цветов в вопросе."];
      }
      case "exam-formula-resistance": {
        const match = /если P = ([\d,]+) Вт, а I = ([\d,]+) А\./.exec(t.prompt);
        if (!match) return;
        return [`На что делить мощность ${match[1]} Вт, чтобы найти R?`, `(${match[2]})²`, match[2],
          "Деление на силу тока оставит справа I · R. Как убрать сразу оба множителя I?",
          `Найди квадрат ${match[2]}. Раздели на него ${match[1]}.`];
      }
      case "exam-inequality-picture":
      case "exam-inequality-system-picture": {
        const [ineq] = t.linearInequalities, k = ineq.a-ineq.c, negative = k<0;
        return [`После переноса слагаемых с x влево ${t.linearInequalities.length===2?"в первом неравенстве ":""}получится ${linear(k)}. При делении на ${fmt(k)} знак неравенства…`,
          negative?"Изменится":"Сохранится", negative?"Сохранится":"Изменится",
          `Делитель ${fmt(k)} ${negative?"отрицательный":"положительный"}. Знак меняется только при делении на отрицательное число.`,
          `Найди границу. При строгом знаке она исключена.${t.linearInequalities.length===2?" Отдельно реши второе неравенство и найди пересечение.":""}`];
      }
      case "exam-geometric-time": {
        const match = /длительностью (\d+) мин её значение умножается на ([\d,]+);.*через (\d+) мин\?/.exec(t.prompt);
        if (!match) return;
        const [,period,ratio,time] = match;
        return [`Как узнать число полных переходов за ${time} мин?`, `${time} ÷ ${period}`, `${time} ÷ ${period} + 1`,
          "Точка t = 0 даёт начальное значение. Первый переход произойдёт только в конце первого промежутка.",
          `Каждый переход даёт умножение на ${ratio}. При нуле переходов значение остаётся начальным.`];
      }
    }
  }
  function step(t) {
    switch (t.familyId) {
      case "arith-signed-plain": return signed(t);
      case "arith-decimal-plain": return decimalStep(t);
      case "arith-division-plain": return division(t);
      case "arith-fraction-plain": return fractions(t);
      default:
        if (t.familyId.startsWith("eq-")) return equation(t);
        if (t.familyId.startsWith("func-")) return functions(t);
        return bridges(t);
    }
  }

  // Find an actual counterexample to the chosen drawing. All endpoints in
  // these two generators are integers or half-integers, so a quarter step on
  // either side of each boundary also tests every adjacent open interval.
  function intervalMistake(t,index) {
    const segments = t.visual.rows[index].segments, tests = t.linearInequalities;
    const points = tests.flatMap(({a,b,c,d})=>{
      const x = (d-b)/(a-c);
      return [x,x-0.25,x+0.25];
    });
    for (const x of points) {
      const included = segments.some(({from,to,fromClosed,toClosed}) =>
        (from===null||x>from||x===from&&fromClosed) && (to===null||x<to||x===to&&toClosed));
      const failed = tests.findIndex(({a,b,op,c,d})=>{
        const l = a*x+b, r = c*x+d;
        return !({lt:l<r,lte:l<=r,gt:l>r,gte:l>=r})[op];
      });
      if (included && failed>=0) {
        const which = tests.length===1?"исходное":failed===0?"первое":"второе";
        return `На рисунке ${index+1} число ${fmt(x)} входит в закрашенное множество. Подставь x = ${fmt(x)} в ${which} неравенство. Выполняется ли оно?`;
      }
      if (!included && failed===-1)
        return `На рисунке ${index+1} число ${fmt(x)} исключено. Проверь подстановкой, подходит ли оно под ${tests.length===1?"исходное неравенство":"оба неравенства"}.`;
    }
  }
  function mistake(t,index,evaluate) {
    const chosen = t.options?.[index];
    if (!chosen||chosen.correct||t.type!=="choice") return;
    if (t.familyId==="eq-root-meaning") {
      const m = t.verification;
      return `При ${chosen.text} в левой части получается ${fmt(m.leftA*chosen.value+m.leftB)}. Сравни с правой частью ${fmt(m.rightB)} и проверь другой вариант.`;
    }
    if (t.linearInequalities) return intervalMistake(t,index);
    if (t.familyId==="bridge-root-point") {
      const {min,tickStep,points} = t.visual;
      const left = min + Math.floor((points[index].x-min)/tickStep)*tickStep;
      return `${chosen.text} лежит между ${fmt(left)} и ${fmt(left+tickStep)}. Возведи границы в квадрат. Попадает ли ${t.math.radicand} между ними?`;
    }
    // Evaluate only formulas emitted by the generator, using the existing
    // arithmetic checker, never a script or a formula supplied by the user.
    function value(formula,x) {
      return evaluate(formula.replace(/(\d)x/g,"$1*x").replace(/²/g,"^2"),{x});
    }
    if (t.familyId==="func-point-membership") {
      const point = chosen.text.match(/^\((−?\d+); (−?\d+)\)$/);
      const formula = t.prompt.match(/y = (.+)\?$/);
      if (!point||!formula) return;
      return `В выбранной точке x = ${point[1]}. По формуле при таком x получается y = ${fmt(value(formula[1],decimal(point[1])))}. Сравни это значение со второй координатой ${point[2]}.`;
    }
    if (["func-table-rule","func-graph-formula","func-parabola-formula"].includes(t.familyId)) {
      const formula = chosen.text.slice(4);
      const pairs = t.table?.rows || (t.visual.kind==="graph"?[[0,t.visual.b],[1,t.visual.k+t.visual.b]]:t.visual.points);
      for (const [x,y] of pairs) {
        const computed = value(formula,x);
        if (computed!==y)
          return `При x = ${fmt(x)} выбранная формула даёт y = ${fmt(computed)}. Сравни с ${t.table?"таблицей":"графиком"}. Какое значение y нужно получить в этой точке?`;
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) module.exports = {step,mistake};
  if (typeof window !== "undefined") window.OGE_SERIES_HELP = {step,mistake};
}());
