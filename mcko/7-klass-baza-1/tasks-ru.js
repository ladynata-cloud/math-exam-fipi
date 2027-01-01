/* Russian text and notation. A translation may rearrange parameters but must
   preserve the distinction between the two prices, possible equal sides, and
   the initial/final shelf counts. Never mark the right option in its wording. */
(function (root) {
  'use strict';
  const num = value=>String(value).replace('.',',').replace('-','−');
  const math = html=>`<div class="math-box">${html}</div>`;
  const fraction = (a,b)=>math(`<span class="frac"><span class="frac-num">${a}</span><span class="frac-den">${b}</span></span>`);
  const powerOf = (b,n)=>`${b}<sup>${n}</sup>`;
  const goods = {
    course:'подписка на курс стоила',pool:'абонемент в бассейн стоил',kit:'набор для робототехники стоил',
    bag:'рюкзак стоил',coat:'зимняя куртка стоила',lamp:'настольная лампа стоила'
  };
  const books = n=>n%10>=2 && n%10<=4 && (n%100<12 || n%100>14) ? 'книги' : 'книг';
  const ru = {
    number:num,
    links:{
      divide:'Деление чисел со знаками',multiply:'Знак произведения',decimal:'Деление на десятичную дробь',
      order:'Порядок действий',power:'Степень степени',exponent:'Что означает степень',
      linear:'Уравнения со скобками',distribute:'Раскрытие скобок',square:'Формулы сокращённого умножения',
      price:'Изменение цены в процентах',median:'Медиана ряда',lines:'Линейная функция',
      parallel:'Углы и секущие',triangle:'Неравенство треугольника',shelves:'Как составить уравнение по условию'
    },
    feedback:{
      skip:'пропуск',
      missing:'Число записано без объяснения. Проверь, на каком свойстве основано решение.',
      format:'Запиши одно число без единиц измерения. Можно использовать запятую, точку или дробную черту.',
      incomplete:()=>'Подбери формулу для каждого из трёх графиков.',
      axes:({graphLabel,trapNum,xInt,trueB})=>`У графика ${graphLabel} точка (${num(xInt)}; 0) лежит на оси Ox. Для свободного члена в формуле № ${trapNum} проверь пересечение с Oy в точке (0; ${num(trueB)}).`,
      line:()=>'Для каждой прямой найди пересечение с Oy. Затем проверь, на сколько меняется y за один шаг вправо.'
    },
    divide({num:top,left,right,denominator,answer}) {
      const prompt = `${num(left)} − ${num(right)}`;
      const shift = `Проверь перенос запятой. Умножь и делимое, и делитель на 10 и раздели ${Math.round(top*10)} на ${Math.round(denominator*10)}.`;
      return {
        shortName:'Дроби и знаки',topic:'Деление рациональных чисел',promptHtml:'Найди значение выражения.',
        extraHtml:fraction(num(top),prompt),demoError:num(-answer),
        hint:`Сначала вычисли ${prompt}. Какой знак у знаменателя?`,
        errors:{
          sign:`Модуль верный. Знаменатель равен ${num(denominator)}. Сравни его знак со знаком числа ${num(top)}.`,
          order:`Черта дроби заменяет скобки. Вычисли всю разность ${prompt} до деления.`,
          shift,shiftBack:shift
        },
        solution:`${prompt} = ${num(denominator)}. Затем (${num(top)}) : (${num(denominator)}) = ${num(answer)}.`
      };
    },
    power({b,k,m,n,p,compound,power,answer}) {
      return {
        shortName:'Степени',topic:'Действия со степенями',promptHtml:'Вычисли значение выражения.',
        extraHtml:fraction(`${powerOf(b,m)} · ${powerOf(compound,n)}`,powerOf(b,p)),
        hint:`Запиши ${compound} как степень числа ${b}. Как изменится показатель при возведении в степень ${n}?`,
        errors:{
          base:`При замене ${compound} на основание ${b} учти, что ${compound} — это ${b} в степени ${k}.`,
          exponent:`Это показатель. Осталось возвести в эту степень число ${b}.`,
          product:`Степень означает произведение ${power} одинаковых множителей, каждый из которых равен ${b}.`,
          sum:`При возведении степени в степень проверь произведение показателей ${k} · ${n}.`
        },
        solution:`${powerOf(compound,n)} = (${powerOf(b,k)})<sup>${n}</sup> = ${powerOf(b,k*n)}. Показатель после деления равен ${m} + ${k*n} − ${p} = ${power}. Получаем ${powerOf(b,power)} = ${answer}.`
      };
    },
    linear({A,f,B,c,coefficient,rhs,answer}) {
      return {
        shortName:'Уравнение',topic:'Линейное уравнение со скобками',promptHtml:'Реши уравнение.',
        extraHtml:math(`${A}x − ${f}(${B}x − ${c}) = ${rhs}`),demoError:num(-answer),
        hint:`Умножь оба слагаемых в скобках на −${f}. Какой знак получит свободный член?`,
        errors:{
          sign:`Проверь знак частного при делении ${num(rhs-f*c)} на ${num(coefficient)}.`,
          bracket:`Проверь знак произведения −${f} · (−${c}) и знак этого слагаемого после переноса вправо.`,
          partial:`Проверь, умножил ли ты на −${f} и слагаемое −${c}.`
        },
        solution:`${A}x − ${f*B}x + ${f*c} = ${rhs}. Значит, ${num(coefficient)}x = ${num(rhs-f*c)}, откуда x = ${num(answer)}.`
      };
    },
    square({u,v,a,factor,answer}) {
      return {
        shortName:'Квадрат разности',topic:'Формулы сокращённого умножения',
        promptHtml:`Упрости выражение и найди его значение при <strong>a = ${num(a)}</strong>.`,
        extraHtml:math(`(a − ${u})<sup>2</sup> − a(a + ${v})`),demoError:num(u*u-v*a),
        hint:`Запиши квадрат как произведение двух скобок (a − ${u})(a − ${u}). Собери слагаемые с a.`,
        errors:{
          sign:`Проверь знак произведения −${factor} · (${num(a)}).`,
          bracket:`При раскрытии −a(a + ${v}) умножь на −a оба слагаемых.`,
          difference:`Проверь, чем отличается (a − ${u})² от разности квадратов. Перемножь две одинаковые скобки.`,
          middle:`В квадрате разности есть удвоенное произведение. Проверь член −${2*u}a.`
        },
        solution:`a² − ${2*u}a + ${u*u} − a² − ${v}a = −${factor}a + ${u*u}. При a = ${num(a)} получаем ${answer}.`
      };
    },
    price({item,price,up,down,raised,discount,answer}) {
      const base = `Скидку ${down}% считают от ноябрьской цены. Найди эту цену после повышения на ${up}%.`;
      return {
        shortName:'Проценты',topic:'Последовательное изменение цены',
        promptHtml:`В сентябре ${goods[item]} <strong>${price} рублей</strong>. В ноябре цену повысили на ${up}%, а в декабре снизили на ${down}%. Какой стала цена в декабре? Ответ дай в рублях.`,
        question:`От какой суммы считают скидку ${down}%?`,
        options:{original:'От сентябрьской цены',raised:'От ноябрьской цены',increase:'От суммы повышения'},
        failMsg:base,hint:`Найди цену сразу после повышения на ${up}%. Какую долю этой суммы заплатит покупатель в декабре?`,
        errors:{original:base,discount:`${discount} ₽ — размер скидки. Вычти её из ноябрьской цены.`},
        solution:`В ноябре ${price} · ${num((100+up)/100)} = ${raised} ₽. В декабре ${raised} · ${num((100-down)/100)} = ${answer} ₽.`
      };
    },
    median({values,sorted,mean,unsorted,answer}) {
      const pair = 'Для шести чисел нужны оба средних значения. Сложи третье и четвёртое числа упорядоченного ряда и раздели сумму пополам.';
      return {
        shortName:'Медиана',topic:'Медиана набора из шести чисел',
        promptHtml:'В таблице указано время, которое шестеро ребят тратят на дорогу до школы. Найди медиану этого набора в минутах.',
        extraHtml:`<table class="data-table"><thead><tr><th>Ученик</th>${['Аня','Боря','Вера','Глеб','Даша','Егор'].map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody><tr><th>Минуты</th>${values.map(v=>`<td>${v}</td>`).join('')}</tr></tbody></table>`,
        demoError:num(unsorted),hint:'Расположи шесть чисел по возрастанию. Какие два числа стоят в середине?',
        errors:{
          range:`Разность ${sorted[5]} − ${sorted[0]} даёт размах. Для медианы нужны числа в середине ряда.`,
          lower:pair, upper:pair,
          mean:`${num(mean)} — среднее арифметическое всех шести чисел. Для медианы найди два центральных числа в отсортированном ряду.`,
          unsorted:`${num(unsorted)} получается из двух средних ячеек таблицы. Сначала расположи время по возрастанию.`
        },
        solution:`По возрастанию получаем ${sorted.join(', ')}. Медиана равна (${sorted[2]} + ${sorted[3]}) : 2 = ${num(answer)} мин.`
      };
    },
    lines({graphs,bank,graphIndex,trapNum,answer},{graphSvg}) {
      const letters = ['А','Б','В'];
      const formula = ([k,b])=>`y = ${num(k)}x ${b<0?'−':'+'} ${Math.abs(b)}`;
      function graph([k,b],i) {
        const step = Math.abs(k)<1 ? 2 : Math.abs(k+b)>4 ? -1 : 1;
        const label = `Прямая через точки (0; ${num(b)}) и (${num(step)}; ${num(step*k+b)})`;
        return `<div class="graph-box"><div class="graph-label">График ${letters[i]}</div>${graphSvg([k,b],label)}</div>`;
      }
      const wrong = [...answer];
      wrong[graphIndex] = trapNum;
      return {
        shortName:'Графики',topic:'Линейная функция y = kx + b',
        promptHtml:'Подбери формулу для каждого графика. Две формулы лишние.',
        extraHtml:`<div class="graphs-row">${graphs.map(graph).join('')}</div><div class="formulas-bank">${bank.map((f,i)=>`<div>${i+1}) ${formula(f)}</div>`).join('')}</div>`,
        displayAnswer:letters.map((s,i)=>`${s} → ${answer[i]}`).join(', '),
        demoError:{A:wrong[0],B:wrong[1],V:wrong[2]},
        oxTrapInfo:{graphLabel:letters[graphIndex],formulaStr:formula(bank[Number(trapNum)-1])},
        hint:'Какой линии соответствует положительный наклон? Найди высоту пересечения с осью Oy.',
        solution:graphs.map(([k,b],i)=>`${letters[i]} проходит через (0; ${num(b)}), k = ${num(k)}. Подходит № ${answer[i]}.`).join(' ')
      };
    },
    parallel({alpha,beta,answer},{parallelSvg}) {
      return {
        shortName:'Углы',topic:'Параллельные прямые и биссектриса',
        promptHtml:`Прямые a и b параллельны, <strong>∠MAB = ${alpha}°</strong>. Луч BK делит угол ABN пополам. Найди угол ABK в градусах.`,
        extraHtml:`<div class="geom-figure">${parallelSvg(alpha,'Секущая AB пересекает параллельные прямые в точках A и B. Точки M и N справа от A и B соответственно. Луч BK проходит внутри угла ABN.')}</div>`,
        question:'Как связаны углы MAB и ABN?',
        options:{alternate:'Они накрест лежащие и равны',adjacent:'Они смежные и в сумме дают 180°',sameSide:'Они внутренние односторонние и в сумме дают 180°'},
        failMsg:'Вершины углов разные. Проверь, с одной ли стороны от секущей находятся оба угла.',
        hint:'Сначала найди весь угол ABN. Посмотри, по какую сторону от секущей расположены M и N.',
        errors:{
          equal:`Ты получил половину угла MAB. Найди угол ABN, который в сумме с ${alpha}° даёт 180°.`,
          whole:`${beta}° — весь угол ABN. Какая его часть лежит между BA и BK?`
        },
        solution:`Внутренние односторонние углы дают в сумме 180°. Значит, ∠ABN = 180° − ${alpha}° = ${beta}°, а ∠ABK = ${beta}° : 2 = ${answer}°.`
      };
    },
    triangle({mode,side,value,badBase,answer}) {
      const check = `Сравни сумму ${side} + ${side} с третьей стороной ${badBase} см. Может ли существовать такой треугольник?`;
      const excluded = `${side} + ${side} < ${badBase}, поэтому ${side} см — основание.`;
      return {
        shortName:'Треугольник',topic:'Равнобедренный треугольник',
        promptHtml:mode==='side'
          ? `Периметр равнобедренного треугольника равен ${value} см. Одна из сторон равна ${side} см. Найди длину боковой стороны в сантиметрах.`
          : `Две стороны равнобедренного треугольника равны ${side} см и ${value} см. Найди периметр в сантиметрах.`,
        question:`Как проверить, может ли сторона длиной ${side} см быть боковой?`,
        options:{myth:'Основание всегда короче боковой стороны',inequality:'Сумма двух меньших сторон должна быть больше третьей',both:'Проверка не нужна, подходят оба случая'},
        failMsg:`Основание может быть длиннее боковой стороны. ${check}`,
        hint:`Представь, что обе боковые стороны равны по ${side} см. Какие три длины получатся?`,
        errors:{
          equal:check,base:check,short:check,double:'Это сумма двух равных сторон. Как найти одну из них?',
          pair:'Получилась сумма только двух сторон. Определи, какая длина повторяется.'
        },
        solution:mode==='side'
          ? `При боковой стороне ${side} см третья сторона равна ${badBase} см. ${excluded} Боковая сторона равна (${value} − ${side}) : 2 = ${answer} см.`
          : `${excluded} Периметр равен ${value} + ${value} + ${side} = ${answer} см.`
      };
    },
    shelves({ratio,second,moved,difference,answer}) {
      const check = `С первой полки убрали ${moved} ${books(moved)}. Проверь, прибавил ли ты их ко второй полке.`;
      return {
        shortName:'Книги на полках',topic:'Составление уравнения по условию',
        promptHtml:`На первой полке стояло в ${ratio} раза больше книг, чем на второй. С первой полки на вторую переставили ${moved} ${books(moved)}. Теперь на первой полке на ${difference} ${books(difference)} больше, чем на второй. Сколько книг было на первой полке сначала?`,
        hint:`Пусть на второй полке было x книг. Сколько книг на каждой полке после переноса ${moved} книг?`,
        errors:{
          second:`${second} — исходное число книг на второй полке. Во сколько раз больше было на первой?`,
          lost:check,lostSecond:`${check} Вернись к вопросу о первой полке.`,
          reverse:`После переноса на первой полке всё ещё больше книг. Из какого количества нужно вычесть ${difference}, чтобы получить равенство?`,
          remainder:`Столько книг осталось на первой полке. Верни на неё ${moved} ${books(moved)}.`
        },
        solution:`На второй полке было x книг. Тогда (${ratio}x − ${moved}) − (x + ${moved}) = ${difference}, откуда x = ${second}. На первой было ${ratio} · ${second} = ${answer}.`
      };
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = ru;
  else root.Mcko7Ru = ru;
})(typeof window!=='undefined'?window:globalThis);
