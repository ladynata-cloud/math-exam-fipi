'use strict';

lessons[16] = function(v) {
  // Суммы в тысячах рублей. В расчётных таблицах храним целые значения.
  const [sum, rate, years] = [
    [600, 10, 4], [900, 12, 6], [800, 15, 5],
    [630, 10, 2], [880, 20, 2], [910, 20, 3]
  ][v];
  const uniform = v >= 3, reverse = v === 2;
  const money = 'тыс. руб.';
  const fmt = n => String(Number(n.toFixed(6))).replace('.', ',');
  const factor = 1 + rate / 100;
  const r = fmt(factor), raised = fmt(sum * factor);
  const coeff = years === 3 ? 1 + factor + factor ** 2 : 1 + factor;
  const future = sum * factor ** years;
  const fixed = uniform ? Math.round(future / coeff) : sum / years;
  let balance = sum;
  const schedule = Array.from({length: years}, () => {
    const before = balance, interest = before * rate / 100;
    const principal = uniform ? fixed - interest : fixed;
    balance -= principal;
    return {before, interest, principal, pay: interest + principal, after: balance};
  });
  const bases = schedule.reduce((s, y) => s + y.before, 0);
  const extra = schedule.reduce((s, y) => s + y.interest, 0), total = sum + extra;
  const title = [
    'Равномерное погашение долга', 'Переплата по кредиту', 'Неизвестная ставка',
    'Два равных платежа', 'Переплата при равных платежах', 'Три равных платежа'
  ][v];
  const asks = [
    'Сколько всего выплатят банку?',
    'Сколько всего заплатят за пользование кредитом сверх взятой суммы?',
    'Какова годовая ставка в процентах?',
    'Чему равен один платёж?',
    'На сколько сумма платежей превысит сумму кредита?',
    'Какова сумма всех платежей?'
  ];
  const result = [total, extra, rate, fixed, extra, total][v];
  const unit = reverse ? '%' : money;
  const span = years <= 4 ? 'года' : 'лет';
  const task = 'Взяли кредит <b>' + sum + ' тыс. руб.</b> на ' + years + ' ' + span +
    '. Каждый год банк сначала увеличивает остаток долга на ' +
    (reverse ? 'один и тот же процент' : rate + '%') +
    ', затем заёмщик вносит один платёж. ' +
    (uniform ? 'Все платежи равны.' : 'По сравнению с началом каждого года долг после платежа уменьшается на одну и ту же сумму.') +
    ' Последний платёж полностью погашает долг. ' +
    (reverse ? 'Всего банку выплатили <b>' + total + ' тыс. руб.</b> ' : '') +
    '<b>' + asks[v] + '</b>';
  const steps = [];
  function number(q, a, hint, why, mistakes = {}, u = money) {
    steps.push({q, a: fmt(a), hint, why, mistakes, unit: u});
  }
  if (!uniform) {
    number('На сколько за год уменьшается основной долг?', fixed,
      'К концу срока долг уменьшится с ' + sum + ' до нуля за ' + years + ' одинаковых шагов.',
      'Долг убывает равномерно. За год погашают ' + frac(sum, years) + ' = ' + fixed + ' тыс. руб. основного долга.',
      {[schedule[0].pay]:'В эту сумму вошли и проценты. Найди только уменьшение основного долга.',
       [sum]:'Это сумма всего кредита. Раздели её на срок в годах.'});
    number('С какой суммы банк начислит проценты во втором году?', sum - fixed,
      'Нужен остаток сразу после первого платежа.',
      'После первого платежа остаётся ' + sum + ' − ' + fixed + ' = ' + (sum-fixed) + ' тыс. руб. На них и начислят проценты во втором году.',
      {[sum]:'Часть долга уже погашена в первом году.', [fixed]:'Столько уже вернули. Сколько осталось?'});
    const trend = 'С каждым годом меньше';
    steps.push({q:'Как меняется весь ежегодный платёж?', a:trend,
      choices:[trend, 'Каждый год одинаков', 'С каждым годом больше'],
      hint:'Платёж включает часть основного долга и проценты с остатка. Какая часть меняется?',
      why:'Основной долг каждый год погашают на ' + fixed + ' тыс. руб. Проценты начисляют на всё меньший остаток. Поэтому каждый следующий платёж меньше предыдущего.',
      mistakes:{'Каждый год одинаков':'Постоянна только сумма погашения основного долга. Сравни суммы, на которые начисляют проценты.'}});
    number('Сложи все остатки, на которые начислялись проценты.', bases,
      'Начни с ' + sum + ', вычитай по ' + fixed + '. Последний положительный остаток равен ' + fixed + '.',
      'До начисления процентов остатки образуют арифметическую прогрессию. Их сумма равна ' +
      schedule.map(y=>y.before).join(' + ') + ' = ' + frac('(' + sum + ' + ' + fixed + ') · ' + years, 2) + ' = ' + bases + ' тыс. руб.',
      {[bases-sum]:'Ты пропустил первый год. Проценты впервые начисляют на всю сумму кредита.',
        [sum * years]:'Остаток каждый год уменьшается.', [bases-fixed]:'В последнем году банк тоже начисляет проценты.'});
    if (reverse) {
      number('Сколько из всех выплат составили проценты?', extra,
        'Из общей суммы платежей вычти сумму, которую взяли в кредит.',
        'Всего уплачено процентов ' + total + ' − ' + sum + ' = ' + extra + ' тыс. руб.',
        {[total]:'В этой сумме есть и возврат самого кредита.'});
      number(asks[v], rate,
        'Одинаковую ставку можно применить к сумме всех остатков. Какую долю от ' + bases + ' составляет ' + extra + '?',
        'Пусть ставка равна p%. Тогда ' + bases + ' · ' + frac('p', 100) + ' = ' + extra +
        '. Отсюда p = ' + frac(extra + ' · 100', bases) + ' = ' + rate + '.',
        {'0,15':'Это доля. Для записи в процентах умножь её на 100.',
          '45':'Ты разделил на исходный кредит. Нужна сумма всех остатков, на которые банк начислял проценты.'}, '%');
    } else {
      number('Какова сумма процентов за весь срок?', extra,
        'Примени годовую ставку к сумме всех найденных остатков.',
        'Ставка каждый год одинакова. Общая сумма процентов равна ' + bases + ' · ' + frac(rate,100) + ' = ' + extra + ' тыс. руб.',
        {[total]:'Из полной суммы платежей нужно исключить сам кредит.',
          [schedule[0].interest]:'Это проценты только за первый год.'});
      if (v === 0) number(asks[v], total,
        'Сложи все проценты и сумму выданного кредита.',
        'Банк получит обратно весь основной долг и все проценты. В сумме это ' + sum + ' + ' + extra + ' = ' + total + ' тыс. руб.',
        {[extra]:'Ты учёл только проценты. Прибавь основной долг.'});
    }
  } else {
    const three = years === 3;
    number('На какой коэффициент умножить долг при начислении процентов?', factor,
      'После начисления остаётся 100% прежнего долга и добавляется ещё ' + rate + '%.',
      'При начислении процентов долг умножают на 1 + ' + frac(rate,100) + ' = ' + r + '. Все суммы далее в тысячах рублей.',
      {[fmt(rate/100)]:'Этот коэффициент даёт только прибавку. Нужно сохранить и сам долг.', [100+rate]:'Раздели число процентов на 100.'}, '');
    number('Каким станет долг перед первым платежом?', sum * factor,
      'Умножь первоначальный долг на коэффициент роста.',
      'Перед первым платежом долг составит ' + sum + ' · ' + r + ' = ' + raised +
      '. Обозначим один платёж через X. Сразу после него останется ' + raised + ' − X.',
      {[schedule[0].interest]:'Это только проценты. Прибавь их к первоначальной сумме.'});
    const equation = r + ' · (' + raised + ' − X) − X';
    steps.push({q:'Как выразить долг сразу после второго платежа?', a:equation,
      choices:[equation, r + ' · ' + raised + ' − 2X', r + ' · (' + raised + ' − 2X)', raised + ' − 2X'],
      hint:'В начале второго года долг равен ' + raised + ' − X. Сначала начисли проценты на весь остаток, затем вычти второй платёж.',
      why:'Во втором году проценты начисляются на остаток после первого платежа. После второго платежа получаем ' +
        equation + ' = ' + fmt(sum * factor ** 2) + ' − ' + fmt(factor + 1) + 'X.',
      mistakes:{[r + ' · ' + raised + ' − 2X']:'Первый платёж уже уменьшил сумму, на которую начисляют проценты во втором году.',
        [r + ' · (' + raised + ' − 2X)']:'Второй платёж вносят после начисления процентов за второй год.'}});
    if (three) {
      number('Долг после третьего платежа равен A − bX. Чему равно A?', future,
        'Умножь на ' + r + ' постоянное слагаемое в выражении для долга после двух платежей.',
        'После третьего платежа долг равен ' + r + ' · (' + fmt(sum * factor ** 2) + ' − ' + fmt(1+factor) + 'X) − X. Постоянное слагаемое равно ' +
          r + ' · ' + fmt(sum * factor ** 2) + ' = ' + fmt(future) + '.');
    }
    number('В конце срока долг равен ' + fmt(future) + ' − bX. Чему равно положительное число b?', coeff,
      three ? 'Коэффициент при вычитаемом платеже за два года умножь на ' + r + ' и добавь ещё один платёж.' :
        'Первый платёж уменьшает долг к концу срока на ' + r + 'X, второй — на X.',
      (three ? 'После раскрытия скобок b = ' + r + ' · ' + fmt(1 + factor) + ' + 1' : 'Вычитаем ' + r + 'X и ещё X, поэтому b = ' + r + ' + 1') +
        ' = ' + fmt(coeff) + '. Кредит погашен полностью, значит ' + fmt(future) + ' − ' + fmt(coeff) + 'X = 0.',
      {[years]:'Более ранние платежи уменьшают и последующие проценты.', [fmt(coeff-1)]:'Не забудь вычесть последний платёж.'}, '');
    number('Чему равен один платёж X?', fixed,
      'Из равенства ' + fmt(coeff) + 'X = ' + fmt(future) + ' найди X.',
      'Решая уравнение, находим X = ' + frac(fmt(future),fmt(coeff)) + ' = ' + fixed +
        '. Проверка по остаткам после платежей даёт ' + schedule.map(t=>t.after).join(' → ') + ' тыс. руб.',
      {[fmt(sum/years)]:'Так получилось бы без процентов.', [total]:'Это все платежи вместе. Нужен один.'});
    if (v === 4) number(asks[v], extra, 'Сначала сложи два платежа. Затем вычти сумму кредита.',
      'За всё время внесли 2 · ' + fixed + ' = ' + total + ' тыс. руб. Переплата равна ' + total + ' − ' + sum + ' = ' + extra + ' тыс. руб.',
      {[total]:'Из всех платежей нужно вычесть полученную сумму.'});
    if (v === 5) number(asks[v], total, 'Сколько раз внесли платёж X?',
      'За три года внесли 3 · ' + fixed + ' = ' + total + ' тыс. руб.',
      {[fixed]:'Ты нашёл один платёж.', [extra]:'Нужна полная сумма, включая возврат основного долга.'});
  }
  const last = steps[steps.length-1];
  const peak = Math.max(...schedule.map(y=>y.pay));
  const revealAt = uniform ? steps.length - Number(v !== 3) : reverse ? steps.length : 3;
  function draw(k, x) {
    const year = Math.min(years,Math.max(1,Math.round(x||1)));
    const cur = schedule[year-1], visible = k >= revealAt;
    const blue='#415cbb', green='#087869', orange='#cd542f', ink='#15354a', line='#d6e3e7';
    const rect = (x,y,w,h,c,rad=0) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="'+c+'"/>';
    const label = (x,y,s,c=ink,align='start',size=18,weight=500) =>
      '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+c+'" text-anchor="'+align+'">'+s+'</text>';
    let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 310" role="img" aria-label="Остаток долга в выбранном году и состав ежегодных платежей">' +
      label(12,22,'Год ' + year + ' из ' + years,blue,'start',20,700) +
      label(446,22,money,ink,'end',17);
    const scale = 212/(sum*factor);
    const showBefore = visible || year === 1 || (!uniform && k >= 2);
    const showAfter = visible || year === years || (!uniform && k >= 2);
    const showRaised = visible || (uniform && year === 1 && k >= 2);
    const animate = typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    function bar(y,name,base,pct,val) {
      // Две фазы в течение года. Сначала растут проценты, затем погашают часть долга.
      const x = 149 + base*scale;
      let shape = rect(149,y,base*scale,19,blue);
      if(animate && y===108) shape = '<rect x="149" y="'+y+'" width="'+base*scale+'" height="19" fill="'+blue+'">' +
        '<animate attributeName="width" values="'+cur.before*scale+';'+cur.before*scale+';'+base*scale+'" keyTimes="0;0.42;1" dur=".55s" /></rect>';
      if(pct) shape += '<rect x="'+x+'" y="'+y+'" width="'+pct*scale+'" height="19" fill="'+orange+'">' +
        (animate ? '<animate attributeName="width" from="0" to="'+pct*scale+'" dur=".23s"/>' : '') + '</rect>';
      return label(12,y+16,name) + rect(149,y,212,19,'#edf2f6',3) + shape +
        label(446,y+16,val,ink,'end',18,650);
    }
    svg += bar(40,'В начале',cur.before,0,showBefore ? fmt(cur.before) : '?') +
      bar(74,'С процентами',cur.before,cur.interest,showRaised ? fmt(cur.before+cur.interest) : '?') +
      bar(108,'После оплаты',cur.after,0,showAfter ? fmt(cur.after) : '?');
    svg += '<path d="M12 142H448" stroke="'+line+'"/>' + label(12,168,'Платежи',ink,'start',18,700) +
      rect(115,154,13,13,green,2) + label(134,167,'в счёт долга',ink,'start',17) +
      rect(298,154,13,13,orange,2) + label(317,167,'проценты',ink,'start',17);
    const cell = 424/years, width = Math.min(68,cell*0.60);
    for(let i=0;i<years;i++) {
      const y = schedule[i], mid = 18+(i+.5)*cell, base = 275, h = 67/peak;
      if(i+1===year) svg += rect(mid-cell*.45,176,cell*.90,131,'#edf2ff',9);
      svg += rect(mid-width/2,base-y.principal*h,width,y.principal*h,green,2) +
        rect(mid-width/2,base-y.pay*h,width,y.interest*h,orange,2) +
        label(mid,base-y.pay*h-7,visible ? fmt(y.pay) : uniform ? 'X' : '?',ink,'middle',18,650) +
        label(mid,299,(i+1)+'-й',i+1===year?blue:ink,'middle',17,600);
    }
    svg += '</svg>';
    let caption = visible ?
      'Платёж за ' + year + '-й год равен <b>' + fmt(cur.principal) + ' + ' + fmt(cur.interest) + ' = ' + fmt(cur.pay) + '</b> тыс. руб.' :
      (uniform ? 'Сравни, какая часть равного платежа уходит на проценты в разные годы.' :
        'Сравни зелёные и оранжевые части платежей. Что остаётся постоянным?');
    if (!visible && !uniform && k === 1) caption = 'Зелёная часть каждого платежа равна <b>' + fixed + '</b> тыс. руб. Вычти её из долга на начало года.';
    if (!visible && uniform) {
      if (k === 0) caption = 'Буква X обозначает один платёж. Как меняется доля процентов?';
      if (k === 1) caption = 'За год долг сначала умножают на <b>' + r + '</b>. Затем вычитают платёж X.';
      if (k === 2) caption = 'После первого платежа осталось <b>' + raised + ' − X</b> тыс. руб. На эту сумму начислят следующие проценты.';
      if (k >= 3) caption = 'После второго платежа осталось <b>' + fmt(sum * factor ** 2) + ' − ' + fmt(factor + 1) + 'X</b> тыс. руб.';
    }
    return svg + '<p class="caption">' + caption + '</p>';
  }
  return {method:{
      q:'Что по условию одинаково каждый год?',
      a:uniform?'Весь платёж, включая проценты':'Часть платежа, погашающая основной долг',
      hint:'Посмотри на два первых столбика. Сравни отдельно их высоту и зелёную часть, которая погашает долг.',
      mistakes:{[uniform?'Часть платежа, погашающая основной долг':'Весь платёж, включая проценты']:uniform?
        'Из одинакового платежа банк каждый год забирает разную сумму процентов. Сравни, сколько остаётся на погашение долга.':
        'Основной долг убывает равными шагами. Как меняются проценты, если банк начисляет их на всё меньший остаток?',
        'Сумма начисленных процентов':'Ставка неизменна, но начисление зависит от остатка. Сравни долг перед первым и вторым начислением.'},
      why:uniform?'Обозначим весь платёж через X. Каждый год сначала начислим проценты на остаток, затем вычтем X.':
        'Основной долг уменьшается на одну и ту же сумму. Найдём её, а проценты посчитаем отдельно для каждого года.'
    }, title,task,steps,answer:fmt(result)+(reverse?'%':' тыс. руб.'),
    final:{...last, q:asks[v],a:fmt(result),unit},
    control:{name:'Год кредита',min:1,max:years,step:1,start:k=>k>=steps.length?years:k===2||uniform&&k===3?2:1,format:x=>x+' из '+years},draw};
};
