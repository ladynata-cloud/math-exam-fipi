// A match is keyed by the underlying quantities. Display numbers are assigned
// after shuffling, independently of words and of the learner's chosen language.
(() => {
  'use strict';
  const letters='АБВГДЕ';
  function shuffle(items) {
    const order=items.slice();
    for(let i=order.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    return order;
  }
  function question(text,choices) {
    return {question:text,correct:choices[0][0],choices:shuffle(choices.map(([id,label,feedback])=>({id,label,feedback})))};
  }
  const item=(key,label,hint,reason)=>({key,label,hint,reason});
  function units(variant) {
    const a=variant?75:48;
    return {
      id:'kim-2-units-'+variant, pos:2,title:'Величины и единицы',prompt:'Подбери значение для каждой величины.',
      rows:[
        item('water','Вода в полной чайной ложке','Сколько таких ложек поместится в стакане?','В чайной ложке около 5 мл воды.'),
        item('distance','Длина городского автобуса','Оцени длину в шагах взрослого человека.','Обычный городской автобус имеет длину около 12 м.'),
        item('time','Время полёта из Москвы в Казань','Сравни это время с продолжительностью урока.','Перелёт занимает около полутора часов.'),
        item('weight','Масса одного куриного яйца','Прикинь массу десятка яиц. Получится больше килограмма?','Десяток весит примерно '+(a*10)+' г.')
      ],
      options:{water:'5 мл',distance:'12 м',time:'1 ч 30 мин',weight:a+' г',twin:a+' мг'},
      trap:'weight',twinHint:'Переведи миллиграммы в граммы. Сравни массу десятка яиц с пачкой масла.',
      steps:[
        question('Г. Как связаны единицы массы?',[
          ['mg','1 г = 1000 мг','Приставка «милли» означает тысячную часть.'],
          ['cm','1 г = 100 мг','Сотая доля связана с приставкой «санти».'],
          ['reverse','1 мг = 1000 г','Миллиграмм легче грамма.']
        ]),
        question('Что нужно вычислить для проверки массы десятка яиц?',[
          ['ten','Массу одного яйца умножить на 10','Сравни получившуюся массу с массой обычной упаковки.'],
          ['divide','Массу одного яйца разделить на 10','Десяток тяжелее одного яйца.'],
          ['add','К массе одного яйца прибавить 10 г','Сложи десять одинаковых масс.']
        ])
      ],
      anchor:question('Г. Если одно яйцо весит '+a+' г, сколько весит десяток?',[
        ['ok',(a*10)+' г','Массу одного яйца умножили на десять.'],
        ['mg',(a*10)+' мг','В грамме тысяча миллиграммов. Сохрани единицу при умножении.'],
        ['kg',(a*10)+' кг','В килограмме тысяча граммов. Масса десятка меньше килограмма.']
      ])
    };
  }
  function logs(variant) {
    const power=variant?3:2,cut=2**power,negative=variant?2:1,threshold=2**negative;
    return {
      id:'kim-18-log-'+variant,pos:18,title:'Логарифмические неравенства',
      prompt:'Для каждого неравенства выбери множество решений.',
      rows:[
        item('above','log₂ x > '+power,'Представь правую часть логарифмом по основанию 2. Что произойдёт со знаком?', 'Основание 2 больше единицы. Получаем x > '+cut+'.'),
        item('below','log₂ x < '+power,'Какие значения x допустимы под логарифмом?','Из x < '+cut+' и x > 0 получаем открытый промежуток.'),
        item('reverse','log₀,₅ x > −'+negative,'Вычисли 0,5 в степени −'+negative+'. Сравни основание логарифма с единицей.','Логарифм по основанию 0,5 убывает. Остаётся 0 < x < '+threshold+'.'),
        item('reverseBelow','log₀,₅ x < 1','При каком x логарифм равен единице? Как меняется логарифм при увеличении x?', 'При x = 0,5 логарифм равен единице. При x > 0,5 он меньше единицы.')
      ],
      options:{above:'('+cut+'; +∞)',below:'(0; '+cut+')',reverse:'(0; '+threshold+')',reverseBelow:'(0,5; +∞)',twin:'('+threshold+'; +∞)'},
      trap:'reverse',twinHint:'Граница найдена. Сравни log₀,₅ 1 и log₀,₅ 2. Как меняется логарифм, когда аргумент растёт?',
      steps:[
        question('В. Какая формула поможет найти границу при отрицательном показателе?',[
          ['negative','a⁻ⁿ = 1/aⁿ','Поставь 0,5 в знаменатель и возведи в положительную степень.'],
          ['multiply','aⁿ · aᵐ = aⁿ⁺ᵐ','Это правило для умножения двух степеней.'],
          ['identity','logₐ a = 1','Сейчас нужно вычислить степень с отрицательным показателем.']
        ]),
        question('Как ведёт себя log₀,₅ x и какова его область определения?',[
          ['down','Убывает при x > 0','При сравнении аргументов измени направление неравенства и учти x > 0.'],
          ['up','Возрастает при x > 0','Сравни значения при x = 1 и x = 2. Основание меньше единицы.'],
          ['all','Убывает при любом x','Для логарифма аргумент должен быть положительным.']
        ])
      ],
      anchor:question('В. Почему при сравнении аргументов направление неравенства меняется?',[
        ['base','Логарифм убывает при основании 0,5','При 0 < a < 1 большему аргументу соответствует меньший логарифм.'],
        ['minus','Справа отрицательное число','Минус влияет на вычисление границы. Направление определяет основание.'],
        ['domain','Под логарифмом стоит x > 0','Это условие ограничивает область решений. Направление определяет основание.']
      ])
    };
  }
  function prepare(task,exam,previousCode) {
    const keys=Object.keys(task.options).filter(k=>!exam||k!=='twin');
    const codeFor=order=>task.rows.map(row=>order.indexOf(row.key)+1).join('');
    const order=shuffle(keys);
    // Never reuse the last revealed code, even if the shuffle happened to be identical.
    if(codeFor(order)===previousCode)order.push(order.shift());
    return {...task,order,code:codeFor(order),mode:exam?'exam_4x4':'train_4x5'};
  }
  function grade(task,code) {
    const wrong=task.rows.findIndex((row,i)=>row.key!==task.order[Number(code[i])-1]);
    if(wrong===-1)return null;
    const row=task.rows[wrong];
    const twin=row.key===task.trap&&task.order[Number(code[wrong])-1]==='twin';
    const count=[...task.code].filter((digit,i)=>digit===code[i]).length;
    return 'Верно '+count+' из 4. '+letters[wrong]+'. '+(twin?task.twinHint:row.hint);
  }
  window.EgeMatch={letters,shuffle,question,units,logs,prepare,grade};
})();
