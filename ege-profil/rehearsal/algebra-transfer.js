// Additional practice for algebra-exponential and algebra-logarithmic.
(function (root) {
  'use strict';
  // The chosen coefficients produce integers and exact halves, quarters or eighths.
  const num = n => {
    const d = [1,2,4,8].find(k=>Number.isInteger(n*k));
    return (n<0?'−':'')+Math.abs(n*d)+(d===1?'':'/'+d);
  };
  const signed = n => (n<0?' − ':' + ')+num(Math.abs(n));
  const bracket = n => n<0 || !Number.isInteger(n) ? '('+num(n)+')' : num(n);
  const sup = n => String(n).replace('-','⁻').replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const sub = n => String(n).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]);
  const bank = {
    lPower(i) {
      const [base,a,b,n] = [[2,-2,5,3],[3,4,4,2],[5,-2,-8,1]][i];
      const denominator = base**n, rhs = '1/'+denominator;
      const exponent = num(a)+'x'+signed(b);
      const formula = base+sup(a)+'ˣ'+(b>0?'⁺':'')+sup(b);
      const linear = -n-b, answer = linear/a;
      const wrong = (n-b)/a;
      return {
        title:'Дробь и показатель степени', unit:'', answer,
        prompt:`Реши уравнение ${formula} = ${rhs}.`,
        mistake:[wrong,`При таком x показатель равен ${n}. Получается ${denominator}, а в условии стоит ${rhs}. Как изменится знак показателя, если взять обратное число?`],
        methods:[
          [`Записать ${rhs} как степень ${base} и приравнять показатели`,`Основание ${base} больше единицы. Сравни показатели после перехода к одному основанию.`],
          [`Приравнять ${exponent} к ${rhs}`,`Справа дано значение степени. Найди, в какую степень нужно возвести ${base}, чтобы получить эту дробь.`],
          [`Приравнять ${exponent} к показателю степени в знаменателе`,`Дробь ${rhs} обратна знаменателю ${denominator}. Это меняет знак показателя.`]
        ],
        steps:[
          [`В какую степень нужно возвести ${base}, чтобы получить ${rhs}?`,`Сначала запиши ${denominator} как степень ${base}. Дробь меньше единицы. Какой знак нужен у показателя?`,-n,
            `${denominator} = ${base}${sup(n)}, поэтому ${rhs} = ${base}${sup(-n)}. Приравниваем показатели и получаем ${exponent} = ${num(-n)}.`],
          [`Чему равно ${num(a)}x после переноса свободного слагаемого?`,`В равенстве ${exponent} = ${num(-n)} ${b>0?'вычти из обеих частей':'прибавь к обеим частям'} ${Math.abs(b)}.`,linear,
            `${num(a)}x = ${num(-n)}${signed(-b)} = ${num(linear)}.`],
          ['Чему равен x?',`Раздели ${num(linear)} на ${num(a)}. Проверь найденное число в показателе степени.`,answer,
            `Получаем x = ${num(answer)}. Проверка даёт ${num(a)} · ${bracket(answer)}${signed(b)} = ${num(-n)}.`]
        ],
        solution:`${rhs} = ${base}${sup(-n)}, значит, ${exponent} = ${num(-n)}. Отсюда ${num(a)}x = ${num(linear)}, и x = ${num(answer)}. Подстановка даёт ${base}${sup(-n)} = ${rhs}.`
      };
    },
    lLog(i) {
      const [base,a,b,p] = [[2,-2,2,3],[3,3,15,2],[4,-2,4,-1]][i];
      const argument = num(a)+'x'+signed(b), boundary = -b/a;
      const side = Math.sign(a), allowed = boundary+side;
      const domain = 'x '+(a<0?'<':'>')+' '+num(boundary);
      const sign = a<0?'меняется на противоположный':'сохраняется';
      const value = base**p, answer = (value-b)/a;
      const wrong = -answer, badValue = a*wrong+b;
      const powerHint = p<0 ? `Отрицательный показатель даёт число, обратное ${base}${sup(-p)}.` :
        `Запиши произведение из ${p} одинаковых множителей, каждый равен ${base}.`;
      return {
        title:'Логарифм и знак при x', unit:'', answer,
        prompt:`Реши уравнение log${sub(base)}(${argument}) = ${num(p)}. Проверь область допустимых значений (ОДЗ).`,
        mistake:[wrong,`При x = ${num(wrong)} аргумент равен ${num(badValue)}. ${badValue<=0?'Логарифм такого числа не определён.':`Проверь, равно ли это число ${base}${sup(p)}.`} ${a<0?'Учти отрицательный знак при делении.':'Сохрани знак разности при переносе свободного слагаемого.'}`],
        methods:[
          [`Потребовать ${argument} > 0 и перейти от логарифма к степени`,`Значение логарифма показывает, в какую степень нужно возвести ${base}, чтобы получить аргумент.`],
          ['Принять за ОДЗ все числа x > 0',`Строго положительным должно быть всё выражение ${argument}. Подставь x = −1 и проверь знак аргумента. Можно ли исключить все отрицательные x?`],
          [`Приравнять ${argument} к ${num(p)}`,`Число ${num(p)} задаёт показатель степени с основанием ${base}. Вычисли эту степень.`]
        ],
        steps:[
          ['При каком x аргумент обращается в ноль?',`Реши ${argument} = 0. Для логарифма эту точку придётся исключить.`,boundary,
            `${num(a)}x = ${num(-b)}, откуда x = ${num(boundary)}. Это граница ОДЗ.`],
          [`Из чисел ${num(boundary-1)} и ${num(boundary+1)} выбери то, которое входит в ОДЗ.`,`Реши ${num(a)}x > ${num(-b)}. Подумай, как влияет на знак неравенства деление на ${num(a)}. Можно проверить оба числа подстановкой.`,allowed,
            `При делении на ${num(a)} знак неравенства ${sign}. Получаем ${domain}. Подходит ${num(allowed)}, аргумент равен ${Math.abs(a)}.`],
          [`Чему должен равняться аргумент ${argument}?`,`Вычисли ${base}${sup(p)}. ${powerHint}`,value,
            `По определению логарифма ${argument} = ${base}${sup(p)} = ${num(value)}.`],
          ['Чему равен корень уравнения?',`Из ${num(value)} вычти ${b} и раздели результат на ${num(a)}. Проверь условие ${domain}.`,answer,
            `${num(a)}x = ${num(value)} − ${b} = ${num(value-b)}. Получаем x = ${num(answer)}. Аргумент равен ${num(a)} · ${bracket(answer)}${signed(b)} = ${num(value)} > 0.`]
        ],
        solution:`Из условия ${argument} > 0 следует ${domain}. По определению логарифма ${argument} = ${base}${sup(p)} = ${num(value)}. Значит, x = (${num(value)} − ${b})/${bracket(a)} = ${num(answer)}. Корень входит в ОДЗ.`
      };
    }
  };
  // One further misconception and the next move after each unfinished result.
  function recovery(key, i, task) {
    const [a, b, c] = task.steps.map(step => step[2]);
    const item = (value, message, ...resume) => ({trap:[value, message], resume});
    switch (key) {
      case 'lPower': return item(-task.answer,
        'Проверь знак при делении. Сравни знаки коэффициента при x и правой части после переноса числа.',
        'Это показатель степени в правой части. Приравняй к нему показатель слева и перенеси свободное слагаемое.',
        'Это значение всего члена с x. Раздели его на коэффициент при x с учётом знака.');
      case 'lLog': return item(c - [2,15,4][i],
        'Такое число получается для всего слагаемого с x. Раздели его на коэффициент при x и проверь знак аргумента.',
        'Это граница области определения. Аргумент логарифма должен быть строго положительным. Проверь по числу слева и справа от границы.',
        'В этой точке логарифм существует. Чтобы найти корень, возведи основание логарифма в степень из правой части.',
        'Это значение аргумента. Приравняй к нему выражение под логарифмом и реши линейное уравнение.');
    }
  }
  for (const [key, make] of Object.entries(bank)) {
    bank[key] = i => {
      const task = make(i);
      task.recovery = recovery(key, i, task);
      return task;
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = bank;
  else Object.assign(root.ProfileRehearsals ||= {}, bank);
})(globalThis);
