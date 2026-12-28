/* Scratch work for the live standalone practice. The native exercise is the
   only owner of attempts, draft, independent credit and checkpoint results. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  const button = (label, action) => {
    const b = el('button', 'bs-act', label);
    b.type = 'button';
    b.onclick = action;
    return b;
  };
  const fmt = x => String(x).replace('.', ',').replace('-', '−');
  const plain = html => html.replace(/<\/?strong>/g, '');
  const numbers = prompt => (prompt.match(/-?\d+(?:,\d+)?/g) || []).map(s => Number(s.replace(',', '.')));
  const inputStep = (ask, answer, error) => ({ask, answer, error});
  function choose(ask, right, wrong, error) {
    return {ask, answer:right, choices:Math.random() < .5 ? [wrong,right] : [right,wrong], error};
  }

  function order(task, [a,b,c,k]) {
    const bracket = task.skill === 'brackets', full = task.skill === 'full';
    const left = task.skill === 'left', div = task.skill === 'priority' && task.prompt.includes(' − ');
    const first = full ? b+' + '+c : bracket ? a+' + '+b : left ? a+' : '+b : b+(div?' : ':' · ')+c;
    const other = full ? a+' − (…)': bracket ? 'Умножение' : left ? b+' · '+c : a+(div?' − ':' + ')+b;
    const result = full ? b+c : bracket ? a+b : left ? a/b : div ? b/c : b*c;
    const rule = full || bracket ? 'Скобки показывают, что сумму нужно найти до умножения.'
      : left ? 'Умножение и деление равноправны. Начни с левого действия.'
      : div ? 'Деление выполняют раньше вычитания. Найди частное справа.' : 'Сначала найди произведение, только потом прибавь первое число.';
    const steps = [choose('С чего начнёшь?', first, other, rule),
      inputStep(first+' = ?', result, div || left ? 'Умножь своё частное на делитель. Получилось делимое?'
        : full || bracket ? 'Найди только сумму в скобках. Множитель пока оставь.' : 'Найди только произведение двух последних чисел.')];
    if (full) steps.push(inputStep(result+' · '+k+' = ?', result*k, 'Удвой полученную сумму. Вычитать будем позже.'));
    const next = full ? a+' − '+result*k : bracket || left ? result+' · '+c : a+(div?' − ':' + ')+result;
    return {steps, finish:'Осталось вычислить '+next+'.',
      diagnose:value => value === result ? 'Первое действие верное. '+(full?'Теперь умножь сумму на '+k+'.':'Осталось вычислить '+next+'.')
        : (bracket && value === a+b*c) || (!bracket && !full && !left && !div && value === (a+b)*c)
        ? 'Проверь, есть ли скобки вокруг суммы. '+rule : rule};
  }

  function movement(task, [a,b]) {
    const right = task.skill === 'move' ? task.prompt.includes('вправо') : ['0','3'].includes(task.skill);
    const sign = right ? 1 : -1;
    const why = {0:'Прибавляешь положительное число. Значение увеличивается.',
      1:'Прибавить отрицательное число — значит уменьшить исходное число.',
      2:'Вычитаешь положительное число. Значение уменьшается.',
      3:'Вычесть отрицательное число — значит прибавить противоположное ему положительное число.',
      move:'Посмотри в условии, куда направлены шаги.'}[task.skill];
    if (!b) return {steps:[choose('Если шагов ноль, что произойдёт?', 'Останусь на старте','Сделаю шаг вправо','Ноль шагов означает, что мы никуда не сдвинулись.')],
      finish:'Запиши координату старта.', diagnose:()=>'Посмотри, сколько шагов нужно сделать. Меняется ли координата?'};
    const direction = n => n===1?'Вправо →':'← Влево';
    const steps = [choose('Отметь направление от точки '+fmt(a)+'.', direction(sign), direction(-sign), why)];
    if (b > 1) steps.push(inputStep('В какой точке окажешься после одного шага?',a+sign,
      'Начни в точке '+fmt(a)+' и сдвинься на одно деление '+(right?'вправо.':'влево.')));
    return {steps,model:{start:a, count:b, sign},
      finish:b===1 ? 'Отсчитай один шаг и запиши координату.' : 'Уже сделан один шаг. Осталось ещё '+(b-1)+'. Отсчитай их в ту же сторону.',
      diagnose:v=>v===a-sign*b ? 'Ты прошёл нужное число шагов в другую сторону. '+why
        : v===a ? 'Это координата старта. Теперь отсчитай шаги от неё.' : why+' Стартовую точку за шаг не считаем.'};
  }

  function line(task, [a,b]) {
    if (task.skill==='move') return movement(task,[a,b]);
    const compare = task.skill==='compare', abs = task.skill==='abs';
    const explain = compare ? 'Числа на прямой возрастают слева направо. Проверь, какая точка правее.'
      : abs ? 'Модуль показывает расстояние от точки до нуля. Расстояние не бывает отрицательным.'
      : 'Противоположные числа находятся на одинаковом расстоянии от нуля, по разные стороны от него. У нуля противоположное число совпадает с ним.';
    const steps = [compare ? choose('Где на числовой прямой большее число?', 'Правее','Левее',explain)
      : choose('Что нужно найти?', abs?'Расстояние до нуля':'Зеркальную точку', abs?'Зеркальную точку':'Расстояние до нуля',explain)];
    return {steps, model:{points:compare?[a,b]:[a]}, finish:compare?'Сравни две отмеченные точки.':abs?'Сосчитай деления до нуля.':'Отсчитай столько же делений от нуля в другую сторону.',
      diagnose:()=>explain};
  }

  function units(task, [a,b]) {
    if (task.skill==='area') {
      const rule = 'Длины сторон нужно выразить в одних единицах. В метре 100 см.';
      return {steps:[choose('Площадь нужна в м². Как перевести вторую сторону в метры?',b+' : 100',b+' · 100',rule+' Число метров будет меньше.'),
        inputStep(b+' см — сколько метров?', b/100,'Раздели число сантиметров на 100. Запятая сдвинется на два знака влево.')],
        finish:'Обе стороны в метрах. Найди произведение '+a+' · '+fmt(b/100)+'.',
        diagnose:v=>v===a*b?'Похоже, ты перемножил длины в разных единицах. '+rule : v===b/100?'Это длина второй стороны в метрах. Умножь её на первую сторону.':rule};
    }
    const [question,factor,divide] = {
      mcm:['Сколько сантиметров в одном метре?',100,false], cmm:['Сколько сантиметров в одном метре?',100,true],
      kmm:['Сколько метров в одном километре?',1000,false],time:['Сколько минут в одном часе?',60,false],
      m2cm2:['Сколько квадратов по 1 см² в квадратном метре?',10000,false],
      cm2m2:['Сколько квадратов по 1 см² в квадратном метре?',10000,true]
    }[task.skill];
    const hint = factor===10000?'Вдоль каждой стороны по 100 см. В одном ряду 100 клеток, таких рядов 100. Перемножь эти числа.'
      :factor===60?'В получасе 30 минут. Возьми вдвое больше.':factor===100?'В метре 10 дм, в каждом дециметре 10 см.':'Вспомни, что «кило» означает тысячу.';
    const why = divide ? 'Переходим к более крупным единицам. Их понадобится меньше.':'Переходим к более мелким единицам. Их понадобится больше.';
    const expression = fmt(a)+(divide?' : ':' · ')+factor;
    return {steps:[inputStep(question,factor,hint),choose('Как перевести величину в '+task.unit+'?',expression,fmt(a)+(divide?' · ':' : ')+factor,why)],
      finish:'Вычисли '+expression+' и впиши только число.',diagnose:v=>factor===10000&&(v===a*100||v===a/100)?'Множитель 100 подходит для длины. '+hint
        :v===(divide?a*factor:a/factor)?why:hint};
  }

  function multiplication(task, [a,b]) {
    const product = task.skill==='mul', size = product?b:task.skill==='missing'?a:b;
    const total = task.skill==='missing'?b:a;
    const reason = product && a===2 && b===2 ? 'Для двух групп по две точки нужны ровно два слагаемых.' : product?'Сложение двух чисел даёт сумму. Здесь нужны одинаковые слагаемые.'
      : 'Вспомни связь деления с умножением. Число групп, умноженное на размер группы, даёт общее количество.';
    return {steps:[product?choose('Как записать '+a+' · '+b+' суммой?',Array(a).fill(b).join(' + '),a===2&&b===2?'2 + 2 + 2':a+' + '+b,reason)
      :choose('Как проверить ответ?', '? · '+size+' = '+total, '? + '+size+' = '+total, reason)],
      model:product?{groups:a,size}:null,finish:product?'Сосчитай все точки по рядам.':'Вспомни, на какое число нужно умножить '+size+', чтобы получить '+total+'.',
      diagnose:v=>product&&v===a+b?'Ты сложил множители. Посмотри, сколько равных групп нужно взять.':reason};
  }

  function fractions(task, [n,d,k]) {
    const same = 'Одинаковая дробь получится, если числитель и знаменатель изменить в одно и то же число раз.';
    if (task.skill==='equal') return {steps:[inputStep('Во сколько раз увеличили знаменатель?',k/d,'Найди частное '+k+' : '+d+'.')],
      model:{bars:[[n,d],[0,k]]},finish:'Умножь числитель '+n+' на тот же множитель.',diagnose:()=>same};
    if (task.skill==='simplify') {
      const gcd = (a,b)=>b?gcd(b,a%b):a;
      return {steps:[inputStep('На какое наибольшее число делятся и '+n+', и '+d+'?',gcd(n,d),'Перебери делители меньшего числа от большего к меньшему. Проверь делимость обоих чисел.')],
        finish:'Раздели оба числа на найденный делитель. Ответ запиши через /.',diagnose:()=>same};
    }
    if (task.skill==='compare') return {steps:[choose('Что сравнить, если доли одинакового размера?', 'Число взятых долей','Знаменатели','Знаменатели здесь равны. Сосчитай закрашенные доли.')],
      model:{bars:task.options.map(o=>o.html.split('/').map(Number))}, finish:'Выбери дробь с более длинной закрашенной частью.',diagnose:()=>'Знаменатели одинаковы. Сравни числа над чертой.'};
    const all = task.answer==='d';
    const rule = all?'Нужны все равные части, в том числе светлые.':'Нужны только те доли, которые взяли. Они закрашены.';
    return {steps:[choose('Что будем считать на полоске?',all?'Все части':'Закрашенные части',all?'Закрашенные части':'Все части',rule)],
      model:{bars:[[n,d]]},finish:'Сосчитай нужные части и выбери число.',diagnose:()=>rule};
  }

  function rounding(task, [a,b]) {
    if (task.skill==='ceil') {
      const rule = 'Проверь, хватит ли целых упаковок. Если есть остаток, понадобится ещё одна упаковка.';
      return {steps:[b?choose('Как узнать, сколько упаковок нужно до округления?', a+' : '+b,a+' · '+b,'Раздели общий объём на объём одной упаковки.')
        :choose('Что важнее при покупке?', 'Чтобы хватило','Ближайшее целое',rule)],finish:rule,diagnose:()=>rule};
    }
    const digits = fmt(a).split('');
    const index = task.skill==='int'?digits.length-(task.label.includes('десятков')?2:3):digits.indexOf(',')+(task.label.includes('десятых')?1:2);
    const right = Number(digits[index+1]);
    const rule = 'Решает первая цифра справа от выделенного разряда. При 0–4 его оставляют, при 5–9 увеличивают на единицу.';
    return {steps:[inputStep('Какая цифра стоит сразу справа от выделенной?', right, 'Смотри на соседнюю цифру, а не на последнюю в числе.'),
      choose('Что делать с выделенным разрядом?',right<5?'Оставить':'Увеличить',right<5?'Увеличить':'Оставить',rule)],
      model:{digits,index},finish:(digits[index]==='9' && right>=5?'Прибавь единицу к 9. Запиши 0 и перенеси единицу в следующий разряд слева. ':'')+
        (task.skill==='int'?'Замени цифры справа нулями.':'Отбрось цифры после нужного разряда.'),diagnose:()=>rule};
  }

  const plans = {'order-of-operations':order, 'negative-add-subtract':movement, 'negative-number-line':line,
    'units-area':units, 'units-length-time':units, 'multiplication-division':multiplication, rounding, 'fraction-meaning':fractions};

  function draw(model, index) {
    const box = el('div','bs-picture');
    if (!model) return box;
    if (model.digits) {
      const digits = el('div','bs-place');
      model.digits.forEach((digit,i)=>digits.append(el(i===model.index?'mark':'span','',digit)));
      digits.setAttribute('aria-label','Выделена цифра '+model.digits[model.index]+' в числе '+model.digits.join(''));
      box.append(digits);
    } else if (model.bars) {
      for (const [n,d] of model.bars) {
        const strip = el('div','bs-strip');
        strip.setAttribute('role','img');
        strip.setAttribute('aria-label',n?'Закрашено '+n+' из '+d+' равных частей':'Целое разделено на '+d+' равных частей');
        for (let i=0;i<d;i++) strip.append(el('span',i<n?'bs-colored':''));
        box.append(strip);
      }
    } else if (model.groups) {
      for (let row=0;row<model.groups;row++) box.append(el('div','bs-dots','● '.repeat(model.size).trim()));
      box.setAttribute('role','img');
      box.setAttribute('aria-label','Рядов '+model.groups+', в каждом по '+model.size+' точек');
    } else {
      // Show the start and single divisions. The endpoint is never marked.
      const axis = el('div','bs-axis');
      const points = model.points || [model.start];
      const span = Math.max(2,...points.map(Math.abs),model.count||0);
      const middle = model.points ? 0 : model.start;
      for (let i=middle-span;i<=middle+span;i++) {
        const tick = el('span',points.includes(i)?'bs-pin':i===0?'bs-zero':'');
        const label = points.includes(i) || (!middle && i===0 && points.every(x=>Math.abs(x)>1));
        tick.append(el('b','',label?fmt(i):''));
        if (!model.points && index && (i-middle)*model.sign===1) tick.classList.add('bs-path');
        axis.append(tick);
      }
      axis.setAttribute('role','img');
      axis.setAttribute('aria-label','Числовая прямая с шагом один. Отметки '+points.map(fmt).join(' и '));
      box.append(axis);
    }
    return box;
  }

  function answerRow(target, onAnswer, mode, label) {
    const row = el('div','bs-row');
    const field = el('input','bs-field');
    field.inputMode = mode;
    field.autocomplete = 'off';
    field.maxLength = 30;
    field.setAttribute('aria-label',label);
    field.placeholder = 'Ответ';
    const check = button('Проверить шаг',()=>onAnswer(field.value.trim(),field));
    check.classList.add('bs-go');
    field.onkeydown = e => {
      if (e.key === 'Enter' && !e.isComposing) {e.preventDefault();e.stopPropagation();check.click();}
    };
    row.append(field,check);
    target.append(row);
    return check;
  }
  function showSteps(panel, plan, returnToAnswer) {
    let index = 0;
    const done = el('div','bs-done');
    const step = el('div','bs-step');
    step.tabIndex = -1;
    const message = el('div','bs-note');
    message.setAttribute('role','status');
    panel.append(done,step,message);
    function next() {
      step.replaceChildren();
      message.textContent = '';
      const current = plan.steps[index];
      if (!current) {
        step.append(el('p','',plan.finish),button('К моему ответу',returnToAnswer));
      } else {
        const attempt = (raw,node) => {
          const num = raw.replace('−','-').replace(',','.');
          const ok = current.choices ? raw===current.answer : /^[-+]?\d+(?:\.\d+)?$/.test(num) && Number(num)===current.answer;
          if (!ok) {
            message.textContent = !raw ? 'Впиши число для этого шага.' : current.error;
            node.focus();
            return;
          }
          const record = current.choices ? raw : current.ask.replace(/\s*=\s*\?$/, '')+' → '+fmt(current.answer);
          done.append(el('div','','✓ '+record));
          index++;
          next();
        };
        step.append(el('small','','Шаг '+(index+1)+' из '+plan.steps.length),
          el('p','',current.ask),draw(plan.model,index));
        if (current.choices) {
          const row = el('div','bs-row');
          for (const choice of current.choices) row.append(button(choice,e=>attempt(choice,e.currentTarget)));
          step.append(row);
        } else answerRow(step, attempt, current.answer<0 || plan.model?.start!=null?'text':'decimal', current.ask);
      }
      step.focus({preventScroll:true});
      step.scrollIntoView?.({block:'nearest'});
    }
    next();
  }

  // Option IDs identify roles (e.g. numerator), not what the pupil answers.
  function valueOfAnswer(t) {
    const raw = t.kind==='choice' ? t.options?.find(o=>o.id===t.answer)?.html : t.answer;
    if (raw && typeof raw==='object') return raw.n/raw.d;
    const parts = String(raw).replace('−','-').replace(',','.').split('/');
    return Number(parts[0])/(parts.length===2 ? Number(parts[1]) : 1);
  }

  function nextExample(api, source) {
    const before = valueOfAnswer(source);
    for (let i=0;i<120;i++) {
      const t = api.makePracticeTask();
      if (t.skill!==source.skill || t.label!==source.label || t.prompt===source.prompt) continue;
      if (t.skill==='parts' && t.answer!==source.answer) continue;
      if (t.skill==='compare' && t.options.map(o=>o.html).sort().join('|')===source.options.map(o=>o.html).sort().join('|')) continue;
      if (t.skill==='ceil' && t.prompt.includes('краски')!==source.prompt.includes('краски')) continue;
      const after = valueOfAnswer(t);
      if (Number.isFinite(before) && Number.isFinite(after) && Math.abs(before-after)>1e-8) return t;
    }
  }

  // This ungraded exercise has its own draft in the current history entry.
  // Never hydrate the native bank, counters, parent form or checkpoint from here.
  function savedCheck(id) {
    try {
      const record = history.state?.mxBasicsCheck;
      if (record?.id!==id || record.version!==1) return null;
      const t = record.task;
      if (![t.prompt,t.hint1,t.hint2,t.solution,t.skill,t.label].every(v=>typeof v==='string' && v.length<700) ||
          !['choice','input'].includes(t.kind) || !Number.isFinite(valueOfAnswer(t))) return null;
      if (t.kind==='choice' && (!Array.isArray(t.options) || t.options.length!==2 ||
          !t.options.every(o=>typeof o.id==='string' && typeof o.html==='string' && o.html.length<50))) return null;
      if (typeof record.draft!=='string' || record.draft.length>30 ||
          !['wrong','method','solution','done','draft'].includes(record.status) ||
          typeof record.assisted!=='boolean' || typeof record.corrected!=='boolean') return null;
      if (record.status==='solution') record.assisted=true;
      if (record.status==='method') record.guided=true;
      return record;
    } catch { return null; }
  }

  function saveCheck(record) {
    try {
      const prior=history.state;
      if (prior!=null && Object.getPrototypeOf(prior)!==Object.prototype) return;
      const draft=/^[0-9., /+−-]*$/.test(record.draft) || record.task.kind==='choice' ? record.draft : '';
      const status=draft ? record.status : ['solution','method'].includes(record.status) ? record.status:'draft';
      history.replaceState({...prior,mxBasicsCheck:{...record,draft,status}},'');
    } catch { /* The in-memory check still works if browser history is unavailable. */ }
  }

  // The method is a separate choice after an attempt. Keep the final calculation
  // behind the solution button, even when the learner comes back after a reload.
  function checkMethod(t) {
    const [a,b] = numbers(t.prompt);
    switch (t.skill) {
      case '0': case '1': case '2': case '3': case 'move': {
        const right=t.skill==='move' ? t.prompt.includes('вправо') : ['0','3'].includes(t.skill);
        const reason=t.skill==='3' ? 'Вычесть отрицательное число значит прибавить противоположное. '
          : t.skill==='1' ? 'Прибавить отрицательное число значит вычесть его модуль. ' : '';
        if (!b) return 'Если шагов нет, конечная точка совпадает со стартовой.';
        return reason+'От точки '+fmt(a)+' двигайся '+(right?'вправо':'влево')+
          '. Запиши это действием '+fmt(a)+(right?' + ':' − ')+b+'. Саму точку старта не считай.';
      }
      case 'kmm': return 'Каждый километр содержит 1000 метров. Вычисли '+fmt(a)+' · 1000.';
      // A previous check can still hold an old hint that states the
      // numerical result when the first side is 1 m. Keep the saved draft.
      case 'area': return 'Раздели '+fmt(b)+' на 100. Умножь результат на длину первой стороны в метрах.';
      case 'm2cm2': return 'У квадрата со стороной 1 м по 100 клеток в каждом из 100 рядов. Вычисли '+fmt(a)+' · 100 · 100.';
      case 'cm2m2': return 'В квадратном метре 100 рядов по 100 клеток. Раздели '+fmt(a)+' на 100, а затем ещё раз на 100.';
      case 'ceil': return 'Сначала возьми целую часть. Проверь, покроет ли она всю потребность. Если осталась даже часть упаковки, понадобится ещё одна целая.';
      case 'int': case 'dec': {
        const {digits,index}=rounding(t,[a]).model;
        const right=digits[index+1];
        return 'Округляем '+t.label.toLowerCase()+'. Сразу справа от цифры '+digits[index]+
          ' стоит '+right+'. '+(Number(right)>=5?'Увеличь округляемый разряд на единицу.':'Сохрани цифру в этом разряде.')+
          (t.skill==='int'?' Цифры правее замени нулями.':' Цифры правее отбрось.');
      }
      case 'compare': return /\d\/\d/.test(t.prompt) ? 'Доли одинакового размера. Сравни числа над чертой, чтобы узнать, где таких долей больше.'
        : 'Отметь обе точки на числовой прямой. Из двух отрицательных чисел правее то, которое ближе к нулю. Положительные числа лежат правее нуля.';
      case 'parts': return t.answer==='d' ? 'Представь полоску, разделённую на равные части. Чтобы найти их общее число, прочти знаменатель под чертой.'
        : 'Представь полоску, разделённую на равные части. Сколько частей взяли, показывает числитель над чертой.';
      case 'abs':return 'Отметь точку '+fmt(a)+' на прямой. Сосчитай единичные отрезки от неё до нуля. Направление здесь не важно.';
      case 'opposite':return 'Отрази точку относительно нуля. Сохрани расстояние до нуля и поменяй сторону. Сам ноль останется на месте.';
      case 'priority': return t.prompt.includes('·') ? 'Сначала найди произведение справа. Затем прибавь его к первому числу.'
        : 'Вычисли частное справа. Затем вычти его из первого числа.';
      default: return plain(t.hint2);
    }
  }

  function openCheck(box, api, record, returning) {
    const {id,task:fresh} = record;
    const content = el('section','bs-work');
    const caption = returning ? 'Возврат к знакомой задаче · без отметки' : 'Самопроверка · без отметки';
    content.append(el('small','',caption),el('p','',plain(fresh.prompt)));
    const feedback = el('div','bs-note');
    feedback.setAttribute('role','status');
    const options = el('div','bs-row');
    const method = button('Как действовать без ответа',()=>{
      record.guided=true;
      record.status='method';
      saveCheck(record);
      showResult();
      content.querySelector('input,button')?.focus();
    });
    const explain = button('Показать разбор',()=>{
      record.assisted=true;
      record.status='solution';
      saveCheck(record);
      showResult();
      content.querySelector('input,button')?.focus();
    });
    const restore = button('К основной задаче',()=>{
      const main = $('checkTask').hidden ? $('nextTask') : $('practiceAnswer').querySelector('input,button');
      main?.focus();
    });
    const accepted = raw => fresh.kind==='choice' ? raw===fresh.answer : api.answerEqual(raw,fresh.answer,fresh.strict);
    function showResult() {
      options.replaceChildren();
      feedback.textContent='';
      if (record.status==='done' && accepted(record.draft)) {
        const word = record.assisted ? 'Верно после разбора.' : record.guided ? 'Верно с подсказкой.' : returning ? 'Знакомая задача решена.' :
          record.corrected ? 'Верно после исправления.' : 'Верно.';
        feedback.classList.add('bs-done');
        feedback.textContent=word+' '+plain(fresh.solution);
        content.querySelectorAll('button,input').forEach(node=>node.disabled=true);
      } else if (record.status==='solution') {
        feedback.textContent='Разбор. '+checkMethod(fresh)+' '+plain(fresh.solution);
      } else if (record.status==='method') {
        feedback.textContent='Способ. '+checkMethod(fresh);
        options.append(explain);
      } else if (record.status==='wrong') {
        const reduced = fresh.strict && api.answerEqual(record.draft,fresh.answer,false);
        feedback.textContent = reduced ? 'Значение верное. Сократи дробь до конца.' : 'Проверь ещё раз. '+({
          '3':'Замени вычитание прибавлением противоположного числа.',
          kmm:'Сначала определи, какая единица мельче. Число метров должно стать больше.',
          m2cm2:'Представь квадрат со стороной метр. Сколько рядов сантиметровых клеток и сколько клеток в каждом ряду?',
          time:'Переведи один час в минуты. Затем возьми нужное количество таких часов.'
        }[fresh.skill] || plain(fresh.hint1));
        options.append(method,explain);
      }
      options.append(restore);
    }
    function check(raw) {
      if (!raw) {feedback.textContent='Сначала запиши ответ.';return;}
      if (fresh.kind==='input' && /\d\s+\d/.test(raw)) {
        feedback.textContent='Убери пробел между цифрами. Нужен один ответ.';
        return;
      }
      record.draft=raw;
      const good=accepted(raw);
      if (!good) record.corrected=true;
      record.status=good?'done':'wrong';
      if (fresh.kind==='choice') content.querySelectorAll('[data-option]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.option===raw)));
      saveCheck(record);
      showResult();
      if (good) restore.focus({preventScroll:true});
    }
    if (fresh.kind==='choice') {
      const row = el('div','bs-row');
      for (const opt of fresh.options) {
        const b=button(opt.html,()=>check(opt.id));
        b.dataset.option=opt.id;
        b.setAttribute('aria-pressed',String(record.draft===opt.id));
        row.append(b);
      }
      content.append(row);
    } else {
      const mode = id.startsWith('negative') || fresh.strict || valueOfAnswer(fresh)<0 ? 'text':'decimal';
      answerRow(content,check,mode,'Ответ в похожей задаче').textContent='Проверить себя';
      const input=content.querySelector('input');
      input.value=record.draft;
      input.oninput=()=>{
        record.draft=input.value;
        if (!['solution','method'].includes(record.status)) record.status='draft';
        saveCheck(record);
        showResult();
      };
    }
    content.append(feedback,options);
    box.replaceChildren(content);
    showResult();
    content.querySelector('input:enabled,button:enabled')?.focus({preventScroll:true});
    content.scrollIntoView?.({block:'nearest'});
  }

  function followup(box, api, source, id) {
    // Generate only on request. A free check never advances the real streak.
    const start = button('Похожая задача для самопроверки',()=>{
      const fresh=nextExample(api,source);
      if (!fresh) {
        start.textContent='Найти другой пример ещё раз';
        return;
      }
      const record={id,version:1,task:fresh,draft:'',assisted:false,corrected:false,status:'draft'};
      saveCheck(record);
      openCheck(box,api,record,false);
    });
    box.replaceChildren(start);
  }

  // This warm-up lives outside the graded task. Never replace a started answer
  // if the optional script finished loading after the pupil began working.
  function comparePortions(practice, api) {
    const query = new URLSearchParams(location.search);
    if (query.get('from')!=='chocolate' || query.has('oge6Task') || practice.hidden || location.hash) return;
    const card = $('practicePrompt').closest('.task-card');
    const answer = $('practiceAnswer');
    const state = api.state();
    if (!card || card.hidden || card.contains(document.activeElement) || state.attempts || state.help ||
        $('checkTask').hidden || answer.querySelector('.selected') || answer.querySelector('input')?.value) return;

    const warmup = el('section','bs-work');
    warmup.id = 'bs-chocolate';
    warmup.setAttribute('aria-label','Сравни порции шоколада');
    const prompt = el('p','','У Ани половина плитки массой 120 г. У Вани две четверти плитки массой 80 г. Кто получил больше шоколада?');
    const options = el('div','bs-row');
    const note = el('div','bs-note');
    note.setAttribute('role','status');
    const picture = el('div','bs-picture');
    function portion(label,parts,width) {
      const strip=el('div','bs-strip');
      strip.style.width=width;
      strip.setAttribute('aria-hidden','true');
      for(let i=0;i<parts;i++) strip.append(el('span',i<parts/2?'bs-colored':''));
      picture.append(el('small','',label),strip);
    }
    const next = button('К тренировке по дробям →',()=>{
      resume();
      $('practicePrompt').tabIndex=-1;
      $('practicePrompt').focus();
    });
    let drawn=false;
    function compare(i) {
      if (!drawn) {
        portion('Аня · 120 г',2,'100%');
        portion('Ваня · 80 г',4,'66.6667%');
        drawn=true;
      }
      if (i!==0) {
        note.textContent=i===2?'Доли равны, но целые разные. Сравни длины закрашенных частей.':
          'Две четверти — это половина. Чья целая плитка тяжелее?';
        return;
      }
      note.className='bs-done';
      const question=el('p','','Верно, у Ани. На сколько граммов больше?');
      note.before(question);
      note.textContent='';
      options.replaceChildren();
      answerRow(options,(raw,field)=>{
        const v=/^\d+(?:[.,]0+)?\s*г?$/i.test(raw)?parseFloat(raw):null;
        if (v===20) {
          question.remove();
          note.className='bs-done';
          note.textContent='Верно! Половина от 120 г весит 60 г, а две четверти от 80 г — 40 г. Разница составляет 20 г.';
          options.remove();
          next.focus({preventScroll:true});
          return;
        }
        note.className='bs-note';
        note.textContent=v===null?'Введи разницу в граммах.':v===60?'Это Анина порция. Вычти из неё порцию Вани.':
          v===40?'Столько весит порция Вани. На сколько граммов тяжелее Анина?':
          'Раздели массу каждой плитки пополам и найди разницу в граммах.';
        field.select();
      },'decimal','Разница в граммах');
      options.querySelector('input').focus();
    }
    ['Аня','Ваня','Поровну'].forEach((label,i)=>options.append(button(label,()=>compare(i))));
    warmup.append(el('small','','Две шоколадки · часть и целое'),prompt,picture,note,options,next);
    card.before(warmup);
    card.hidden=true;
    // Switching exercise or route must always restore native practice.
    const resume = ()=>{
      card.hidden=false;
      warmup.remove();
      observer.disconnect();
    };
    const observer = new MutationObserver(resume);
    observer.observe($('practicePrompt'),{childList:true});
    observer.observe(practice,{attributes:true,attributeFilter:['hidden']});
  }


  function mount({practice, host, helper, markUsed, contentId}) {
    const api = window.__trainerDebug;
    const prompt = $('practicePrompt'), answer = $('practiceAnswer'), nativeCheck = $('checkTask'), feedback = $('practiceFeedback');
    const normalHelp = host.querySelector('.bh-toggle');
    if (!normalHelp || !api?.state || !api.makePracticeTask || !api.answerEqual || !plans[contentId] || $('bs-work')) return;
    if (contentId==='fraction-meaning') {
      // Preserve readable links and opaque exercise cards without the optional lesson CSS.
      document.head.append(el('style','', `
        @media screen {
          .wrap > .view {animation:none}
          :where(nav.oge-wayfinding, nav.trainer-entry-links) {
            display:flex;flex-wrap:wrap;align-items:center;gap:0 14px;
            margin:6px auto;padding:0 12px;max-width:68rem
          }
          :where(nav.oge-wayfinding, nav.trainer-entry-links) a {
            display:inline-flex;align-items:center;min-height:44px;max-width:100%;overflow-wrap:anywhere
          }
          #bs-chocolate > .bs-act {margin-top:14px}
          #bs-chocolate .bs-note:not(:empty), #bs-chocolate .bs-done {margin-block:10px}
        }`));
    }
    const panel = el('section','bs-work');
    panel.id='bs-work';
    panel.setAttribute('aria-label','Решение по шагам');
    const extra = el('div','bs-follow');
    const previous = el('div','bs-follow');
    feedback.after(extra,previous);
    function offerReturn() {
      previous.replaceChildren();
      const last=savedCheck(contentId);
      if (last && last.status!=='done') previous.append(button('Продолжить прошлую самопроверку',()=>{
        openCheck(previous,api,last,true);
      }));
    }
    extra.addEventListener('click',()=>{
      if (extra.querySelector('.bs-work')) previous.replaceChildren();
    });
    const ctrl = button('По шагам',()=>{
      if (practice.hidden || nativeCheck.hidden || api.state().current!==current) return;
      if (!panel.hidden) {close();return;}
      helper.close(false);
      markUsed();
      panel.hidden=false;
      ctrl.setAttribute('aria-expanded','true');
      if (!panel.childElementCount) showSteps(panel,plan,()=>{
        close();
        answer.querySelector('input,button')?.focus();
      });
    });
    ctrl.classList.add('bs-open');
    ctrl.setAttribute('aria-controls',panel.id);
    normalHelp.after(ctrl);
    host.after(panel);
    normalHelp.addEventListener('click',close);
    function close() {
      panel.hidden=true;
      ctrl.setAttribute('aria-expanded','false');
    }
    let current, plan;
    function refresh() {
      const task = api.state().current;
      if (!task || current===task) return;
      current = task;
      close();
      panel.replaceChildren();
      extra.replaceChildren();
      offerReturn();
      ctrl.hidden=false;
      const nums = numbers(task.prompt);
      plan = plans[contentId](task,nums);
      const field = answer.querySelector('input');
      if (field && contentId.startsWith('negative')) field.inputMode='text';
      if (contentId==='fraction-meaning') {
        // Keep the textContent and native answers unchanged for classic audits.
        for (const strong of prompt.querySelectorAll('strong')) {
          if (!/^([\d?]+\/\d+)( = \?\/\d+)?$/.test(strong.textContent)) continue;
          const parts=strong.textContent.split(' = ');
          strong.replaceChildren();
          parts.forEach((s,i)=>{
            if (i) strong.append(' = ');
            const frac = el('span','bs-frac'), [n,d]=s.split('/');
            frac.append(el('span','',n),el('span','bs-slash','/'),el('span','',d));
            strong.append(frac);
          });
        }
      }
    }
    function result() {
      if (current && !extra.childElementCount && (nativeCheck.hidden ||
          (api.state().attempts>0 && feedback.classList.contains('bad'))) &&
          !(current.skill==='ceil' && current.prompt.includes('краски'))) followup(extra,api,current,contentId);
      if (nativeCheck.hidden) {
        ctrl.hidden = true;
        close();
      } else if (feedback.classList.contains('bad') && current && !current.strict) {
        const value = Number(answer.querySelector('input')?.value.trim().replace(',','.').replace('−','-'));
        const text = plan.diagnose(value);
        if (feedback.textContent!==text) feedback.textContent=text;
      }
    }
    new MutationObserver(refresh).observe(prompt,{childList:true});
    new MutationObserver(result).observe(feedback,{childList:true});
    if (contentId!=='fraction-meaning') {
      answer.addEventListener('keydown', e=>{
        if (e.key==='Enter' && !e.isComposing && e.target.matches('input') && !nativeCheck.hidden) {
          e.preventDefault(); nativeCheck.click();
        }
      });
      nativeCheck.addEventListener('click',e=>{
        if (nativeCheck.hidden || practice.hidden) {e.stopImmediatePropagation();return;}
        if (answer.querySelector('.choice.selected') || answer.querySelector('input')?.value.trim()) return;
        e.stopImmediatePropagation();
        feedback.className='feedback show info';
        feedback.textContent=answer.querySelector('input')?'Впиши ответ. Пустое поле не считается ошибкой.':'Выбери один ответ.';
        answer.querySelector('input,button')?.focus();
      },true);
    }
    $('nextTask').addEventListener('click',()=>answer.querySelector('input,button')?.focus());
    document.body.classList.add('bs-practice');
    const main=practice.closest('main');
    if (main) {
      // Leave the reader and primary course links above the task.
      for (const item of document.querySelectorAll('body > [data-trainer-entry-links], body > [data-trainer-entry-examples]')) main.append(item);
    }
    refresh();
    if (contentId==='fraction-meaning') comparePortions(practice,api);
  }
  window.MathExamBasicsSteps = {mount};
})();
