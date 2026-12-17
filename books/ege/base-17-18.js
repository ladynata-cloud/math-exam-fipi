'use strict';
// Extra practice. Its answers and hints never change the three-day review in book-practice.js.
(() => {
  const angles = [
    {
      question: 'Решите cos x = −0,5 при 0° ≤ x ≤ 360°. Запишите больший корень в градусах.',
      axis: 'cos', target: -0.5, factor: 1, answer: '240', roots: [120,240], options: [60,120,240,300],
      hint: 'Косинус показывает, насколько точка смещена по горизонтали. Где вертикаль через −0,5 пересекает окружность?',
      mistakes: {
        60: 'У угла 60° косинус положительный. В какой половине круга он отрицательный?',
        120: 'Вы нашли один корень. Отразите точку относительно горизонтальной оси. Какой из двух углов больше?'
      },
      solution: [
        'Косинус равен −0,5 в двух точках слева от центра. Острый угол между радиусом и отрицательной полуосью равен 60°, ведь cos 60° = 0,5.',
        'Получаем 180° − 60° = 120° и 180° + 60° = 240°. На концах отрезка косинус равен 1. Больший корень равен 240°.'
      ]
    },
    {
      question: 'Решите sin(2x) = 0 при 0° < x ≤ 180°. Найдите сумму всех подходящих углов x в градусах.',
      axis: 'sin', target: 0, factor: 2, answer: '270', roots: [90,180], options: [0,45,90,180],
      hint: 'Удвойте обе границы. Синус равен нулю на горизонтальной оси. Какие точки встретятся за полный оборот?',
      mistakes: {
        90: 'Первый корень подходит. Проверьте правую границу. Каков синус полного оборота?',
        180: 'При x = 180° уравнение верно. Найдите ещё один угол x, для которого 2x даёт половину оборота.',
        540: 'Вы сложили удвоенные углы. Вернитесь от 2x к x.'
      },
      solution: [
        'Имеем 0° < 2x ≤ 360°. Синус равен нулю при 2x = 180° и 2x = 360°. Нулевой угол исключён, полный оборот включён.',
        'После деления на два получаем x = 90° и x = 180°. Сумма равна 270°. Лишний ноль не изменил бы сумму. Вот почему мы проверили список корней отдельно.'
      ]
    },
    {
      question: 'Решите sin x = −0,5 при 90° ≤ x < 360°. Запишите меньший корень в градусах.',
      axis: 'sin', target: -0.5, factor: 1, answer: '210', roots: [210,330], options: [30,150,210,330],
      hint: 'Синус задаёт высоту точки. Найдите пересечения с горизонталью на пол-радиуса ниже центра.',
      mistakes: {
        30: 'Проверьте знак синуса и начало промежутка. Угол 30° меньше нижней границы.',
        150: 'Синус угла 150° положительный. По какую сторону горизонтальной оси должны быть обе точки?',
        330: 'Это корень. Проверьте симметричную точку слева от вертикальной оси и выберите меньший угол.'
      },
      solution: [
        'Поскольку sin 30° = 0,5, на высоте −0,5 лежат точки с углами 180° + 30° и 360° − 30°.',
        'Оба угла 210° и 330° входят в заданный промежуток. Меньший угол равен 210°.'
      ]
    }
  ];
  // The number attached to each row points to exactly one interval in the same set.
  const sets = [
    {
      intervals: ['[−2; 2)', '(1; 3]', '[2; +∞)', '(2; +∞)'],
      rows: [
        ['log<sub>½</sub>(x − 1) ≥ −1', 2, 'Проверьте, где x − 1 положительно. Сравните x − 1 с (½)⁻¹. При основании между нулём и единицей логарифм убывает.',
          'Область допустимых значений (ОДЗ) требует x − 1 > 0. Логарифм убывает, поэтому x − 1 ≤ (½)⁻¹ = 2. Совмещаем условия и получаем 1 < x ≤ 3.'],
        ['(½)<sup>x</sup> &lt; ¼', 4, 'Замените ¼ степенью с основанием ½. Проверьте подстановкой, входит ли граница.',
          'Имеем ¼ = (½)². Степень с основанием ½ убывает. Для меньшего значения нужен больший показатель, значит x > 2.'],
        ['(x + 2)/(x − 2) ≤ 0', 1, 'Где дробь равна нулю? В какой точке деление невозможно?',
          'При −2 числитель равен нулю, при 2 запрещено деление. Между −2 и 2 числитель положителен, знаменатель отрицателен. Снаружи знаки совпадают. Получаем −2 ≤ x < 2.'],
        ['2x − 5 ≥ −1', 3, 'Прибавьте 5 к обеим частям. Допускает ли знак равенство?',
          'После прибавления 5 получаем 2x ≥ 4. Делим на положительное число 2 и получаем x ≥ 2.']
      ]
    },
    {
      intervals: ['(−2; +∞)', '(−2; 2)', '(−∞; 2]', '[−2; 2]'],
      rows: [
        ['2<sup>x + 1</sup> ≤ 8', 3, 'Сравните x + 1 с показателем в записи восьмёрки как степени двойки.',
          'Запишем 8 = 2³. Показательная функция возрастает, значит x + 1 ≤ 3. Отсюда x ≤ 2.'],
        ['−3x &lt; 6', 1, 'Что произойдёт со знаком при делении на −3?',
          'При делении на отрицательное число знак меняется. Получаем x > −2. Равенство запрещено.'],
        ['(x + 2)(x − 2) ≤ 0', 4, 'Оба множителя могут обращаться в ноль. Проверьте знак при x = 0.',
          'При −2 и 2 произведение равно нулю. Между ними множители разных знаков, снаружи одного знака. Получаем −2 ≤ x ≤ 2.'],
        ['log<sub>2</sub>(x + 2) &lt; 2', 2, 'Отдельно проверьте область допустимых значений. Можно ли подставить −2?',
          'Из ОДЗ получаем x + 2 > 0. Логарифм по основанию 2 возрастает. Аргумент должен быть меньше 2² = 4. Вместе 0 < x + 2 < 4, то есть −2 < x < 2.']
      ]
    },
    {
      intervals: ['(−1; 3)', '[3; +∞)', '(3; +∞)', '(−∞; −1) ∪ (3; +∞)'],
      rows: [
        ['(x + 1)(x − 3) &gt; 0', 4, 'При каких x знаки множителей совпадают? Вспомните про два отрицательных множителя.',
          'Оба множителя отрицательны при x < −1 и положительны при x > 3. Нули произведения исключаем. Берём объединение двух лучей.'],
        ['log<sub>½</sub>(x + 1) ≤ −2', 2, 'Запишите (½)⁻². Проверьте направление знака и ограничение x + 1 > 0.',
          'ОДЗ даёт x > −1. Логарифм убывает, поэтому x + 1 ≥ (½)⁻² = 4. Все x ≥ 3 удовлетворяют ОДЗ, а при 3 имеем равенство.'],
        ['3<sup>x − 1</sup> &gt; 9', 3, 'Сравните показатели у одинаковых оснований. Сохраняется ли равенство на границе?',
          'Поскольку 9 = 3² и 3 > 1, получаем x − 1 > 2, то есть x > 3. Граница исключена.'],
        ['(x − 3)/(x + 1) &lt; 0', 1, 'Дробь должна быть отрицательной. Проверьте знаки по обе стороны от −1 и 3.',
          'При −1 знаменатель равен нулю, при 3 обнуляется дробь. Обе границы исключены. Только при −1 < x < 3 числитель отрицателен и знаменатель положителен. Снаружи знаки совпадают.']
      ]
    }
  ];
  const letters = 'АБВГ';
  const create = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  function button(text, fn) {
    const b = create('button', text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function model(task) {
    const box = create('details', '', 'experiment');
    const plot = create('div');
    const slider = create('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = String(360 / task.factor);
    slider.step = '15';
    slider.value = '0';
    slider.setAttribute('aria-label', 'Угол x в градусах');
    const status = create('p', '', 'circle-note');
    status.setAttribute('role','status');
    function update() {
      const x = Number(slider.value), angle = x * task.factor;
      const t = angle * Math.PI / 180;
      const a = 88 + 67 * Math.cos(t), b = 82 - 67 * Math.sin(t);
      const vertical = task.axis === 'cos';
      const target = vertical ? 'M54.5 8V156' : 'M11 '+(82-67*task.target)+'H165';
      const value = vertical ? Math.cos(t) : Math.sin(t);
      const found = Math.abs(value-task.target)<1e-8;
      const valid = task.factor === 2 ? x>0 : vertical || (x>=90 && x<360);
      const measure = Math.round(value * 1000) / 1000;
      const info = 'x = '+x+'°'+(task.factor===2 ? ', 2x = '+angle+'°' : '');
      slider.setAttribute('aria-valuetext', info);
      status.textContent = info + '. ' + (!valid ? 'Угол x вне промежутка.' :
        found ? 'Угол подходит.' : 'Точка вне заданной линии.');
      // Only fixed strings and computed numbers are used in this diagram.
      plot.innerHTML = '<svg aria-hidden="true" viewBox="0 0 270 164">'+
        '<circle cx="88" cy="82" r="67" fill="white" stroke="#14564d" stroke-width="2"/>'+
        '<path d="M11 82H165M88 8V156" stroke="#99b4ac"/>'+
        '<path d="'+target+'" stroke="#b04619" stroke-width="2" stroke-dasharray="5 4"/>'+
        '<path d="M88 82L'+a+' '+b+'" stroke="#26488c" stroke-width="2.5"/>'+
        '<circle cx="'+a+'" cy="'+b+'" r="5" fill="#26488c"/>'+
        '<g text-anchor="middle" fill="#142f3d" font-size="15"><text x="217" y="71">'+task.axis+' '+angle+'°</text>'+
        '<text x="217" y="94">'+(Math.abs(measure-value)<1e-8?'= ':'≈ ')+String(measure).replace(".",",")+'</text></g></svg>';
    }
    slider.oninput = update;
    box.append(create('summary','Проверить угол на окружности'), create('p',task.hint),plot,slider,status);
    update();
    return box;
  }
  function table(task) {
    const columns = create('div','','match-cols');
    const left = create('div'), right = create('div');
    task.rows.forEach(([formula],i) => {
      const p = create('p'), q = create('p');
      // These strings come exclusively from the constants above.
      p.innerHTML = '<b>'+letters[i]+'</b>'+formula;
      q.append(create('b',String(i+1)),task.intervals[i]);
      left.append(p);
      right.append(q);
    });
    columns.append(left,right);
    return columns;
  }
  function exercise(task, n) {
    const matching = Boolean(task.rows);
    const pane = create('div');
    const answer = matching ? task.rows.map(row=>row[1]).join('') : task.answer;
    const prompt = matching
      ? 'Подберите к каждому неравенству множество решений. Каждую цифру используйте один раз.'
      : task.question;
    pane.append(create('p',prompt,'problem'));
    if (matching) pane.append(table(task));
    const label = create('label',matching?'Четыре цифры в порядке А, Б, В, Г':'Ответ в градусах без знака °');
    const field = create('input');
    field.id = 'extra-'+(matching?'match':'angle')+'-'+n;
    field.autocomplete = 'off';
    field.inputMode = 'numeric';
    label.htmlFor = field.id;
    const check = create('form','','form-check');
    const submit = create('button','Проверить ответ');
    submit.type = 'submit';
    check.append(field,submit);
    const note = create('p','','attempt');
    note.setAttribute('role','status');
    const solution = create('div','','comparison');
    solution.append(create('h3','Проверяем ход решения'));
    if (matching) {
      task.rows.forEach(([,num,,why],i)=>{
        const p = create('p');
        p.append(create('strong',letters[i]+'. '),why+' Это №'+num+'.');
        solution.append(p);
      });
      solution.append(create('p','Записываем '+answer+'.'));
    } else {
      task.solution.forEach(line=>solution.append(create('p',line)));
    }
    const show = button('Открыть разбор',()=>{
      solution.hidden = false;
      show.hidden = true;
      solution.tabIndex = -1;
      solution.focus();
    });
    show.hidden = solution.hidden = true;
    const warn = msg=>{
      note.textContent = msg;
      note.setAttribute('data-error','');
    };
    field.oninput = () => {
      note.textContent='';
      note.removeAttribute('data-error');
      show.hidden = solution.hidden = true;
    };
    check.onsubmit = event=>{
      event.preventDefault();
      const raw = field.value.trim();
      if (matching && !/^[1-4]{4}$/.test(raw)) return warn('Введите подряд четыре цифры от 1 до 4.');
      if (matching && new Set(raw).size !== 4) return warn('Есть повтор. Используйте каждый номер по одному разу.');
      if (!matching && !/^\d{1,3}$/.test(raw)) return warn('Введите целое число от 0 до 999 без знака градуса.');
      show.hidden = false;
      if (matching && raw !== answer) {
        const pos = task.rows.findIndex(([,num],i)=>num!==Number(raw[i]));
        return warn('Проверьте строку '+letters[pos]+'. '+task.rows[pos][2]);
      }
      if (!matching && Number(raw)!==Number(answer)) return warn(task.mistakes[Number(raw)] || task.hint);
      if (!matching) {
        if (!picks.length) return warn('Число верно. Теперь отметьте все корни и проверьте ещё раз.');
        const extra = picks.find(value=>!task.roots.includes(value));
        if (extra !== undefined) return warn('Число верно. Проверьте угол '+extra+'°. '+
          (extra===0?'Левая граница исключена.':task.mistakes[extra]||'Подставьте его в исходное уравнение и проверьте границы.'));
        if (picks.length!==task.roots.length) return warn('Число верно. В списке не хватает корня. '+task.hint);
      }
      note.removeAttribute('data-error');
      note.textContent = 'Верно. '+(matching?'Все четыре соответствия выбраны правильно.':'Оба корня найдены и ответ записан правильно.');
      show.hidden = true;
      solution.hidden = false;
    };
    const picks = [];
    if (!matching) {
      const row = create('div','','variants angle-picks');
      row.setAttribute('role','group');
      row.setAttribute('aria-label','Выберите все корни в промежутке');
      task.options.forEach(value=>{
        const choice = button(value+'°',()=>{
          const index = picks.indexOf(value);
          if (index===-1) picks.push(value);
          else picks.splice(index,1);
          choice.setAttribute('aria-pressed',String(index===-1));
          field.oninput();
        });
        choice.setAttribute('aria-pressed','false');
        row.append(choice);
      });
      pane.append(create('p','Отметьте все подходящие углы.'),row);
    }
    pane.append(label,check,note);
    if (!matching) pane.append(model(task));
    pane.append(show,solution);
    return pane;
  }
  function mount(id, tasks) {
    const area = document.querySelector('#'+id+' [data-questions]');
    if (!area) return;
    const bar = create('div','','practice-bar');
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','Выберите задачу');
    const panes = tasks.map(exercise);
    const choices = panes.map((pane,i)=>button('Задача '+(i+1),()=>choose(i)));
    function choose(index) {
      panes.forEach((pane,i)=>{
        pane.hidden = index !== i;
        choices[i].setAttribute('aria-pressed',String(index === i));
      });
    }
    bar.append(...choices);
    choose(0);
    area.replaceChildren(bar,...panes);
  }
  mount('angles17',angles);
  mount('match18',sets);
})();
