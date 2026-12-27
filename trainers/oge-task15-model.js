/* Attach the optional model to the triangle the student is working on. */
(function () {
  'use strict';
  const bank = window.__oge15;
  const investigation = document.getElementById('oge-video-models');
  const main = document.getElementById('main');
  // The shared investigations already exclude boards, exams and embedded pages.
  if (!bank || !investigation || !main) return;


// Пробел между цифрами не должен превращать два числа в один ответ.
function checkNumberFormat(event){
 const action=event.target.closest?.('#qCheck,#check');
 if(event.type==='click'&&!action)return;
 if(event.type==='keydown'&&(event.key!=='Enter'||!event.target.matches('#qAns,#ans')))return;
 const field=main.querySelector((action||event.target).id.startsWith('q')?'#qAns':'#ans');
 if(!field||field.disabled||!/\d\s+\d/.test(field.value))return;
 event.preventDefault();event.stopImmediatePropagation();
 field.setCustomValidity('Запишите одно число без пробелов между цифрами.');
 field.reportValidity();field.setCustomValidity('');
}
main.addEventListener('click',checkNumberFormat,true);
main.addEventListener('keydown',checkNumberFormat,true);
  const sideRole = {
    AB: 'AB — гипотенуза. Она лежит напротив прямого угла C.',
    BC: 'BC — катет напротив угла A.',
    AC: 'AC — катет, прилежащий к углу A.'
  };
  const ratios = {
    sin: { top: 'BC', bottom: 'AB' },
    cos: { top: 'AC', bottom: 'AB' },
    tg: { top: 'BC', bottom: 'AC' }
  };
  const medianTopics = new Set(['areaBH', 'medianRt', 'regH']);
  investigation.querySelector('summary').textContent = 'Исследовать медиану и высоту на другом треугольнике';
  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };
  function button(label, action) {
    const node = element('button', label);
    node.type = 'button';
    node.className = 'soft';
    node.addEventListener('click', action);
    return node;
  }
  function highlight(diagram, side) {
    const svg = diagram.querySelector('svg');
    svg.querySelector('[data-model-side]')?.remove();
    const a = svg.querySelector('[data-v="' + side[0] + '"]');
    const b = svg.querySelector('[data-v="' + side[1] + '"]');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.dataset.modelSide = side;
    for (const [point, idx] of [[a, 1], [b, 2]]) {
      line.setAttribute('x' + idx, point.getAttribute('cx'));
      line.setAttribute('y' + idx, point.getAttribute('cy'));
    }
    line.setAttribute('stroke', '#226ba0');
    line.setAttribute('stroke-width', '4.5');
    svg.querySelector('path').before(line);
  }
  function mountTrig(task, diagram, onHelp) {
    const p = task.p;
    const identity = task.k === 'rtTrig' && p.fn === 'id';
    const fn = identity ? 'sin' : p.fn || {rtLegSin:'sin', rtLegCos:'cos', rtLegTan:'tg'}[task.k];
    const {top, bottom} = ratios[fn];
    const given = identity ? ['AB','BC'] : task.k === 'rtTrig' ? p.g.split(',') : [];
    const missing = identity ? 'AC' : task.k === 'rtTrig' && [top,bottom].find(name => !given.includes(name));
    const lengths = missing && {AB:p.q*p.k, BC:p.p*p.k, AC:p.r*p.k};
    const panel = element('details');
    panel.className = 'pnote';
    panel.style.fontSize = '1rem';
    panel.dataset.triangleModel = '';
    panel.append(element('summary', 'Разобраться на модели'));
    const prompt = element('p', top === 'BC' ? 'Какой катет лежит напротив угла A?' : 'Какой катет прилежит к углу A?');
    const choices = element('div');
    choices.className = 'rowbtns';
    const feedback = element('p');
    feedback.setAttribute('role', 'status');
    const work = element('div');
    panel.append(prompt, choices, feedback, work);
    diagram.after(panel);
    // A 340 px SVG otherwise expands both columns of the mobile task grid.
    // Only this task's diagram and model should constrain their own width.
    diagram.parentElement.style.minWidth = '0';
    const fitDiagram = () => { diagram.querySelector('svg').style.minWidth = '0'; };
    fitDiagram();
    let used = false, chosen = null, lengthFound = false;
    function draw() {
      if (missing && chosen === top && panel.open) {
        const labels = [...given,missing].map(side => [side[0],side[1],
          side===missing && !lengthFound ? '?' : String(lengths[side])]);
        diagram.innerHTML = window.rtLegFig(p, labels).svg;
      } else diagram.innerHTML = task.fig.svg;
      fitDiagram();
      if (chosen && panel.open) {
        const focusSide = chosen===top && missing && !lengthFound ? missing : chosen;
        highlight(diagram, identity && lengthFound ? 'AC' : focusSide);
      }
    }
    panel.addEventListener('toggle', () => {
      if (panel.open && !used) { used = true; onHelp(); }
      draw();
    });
    function offerReturn() {
      const answer = main.querySelector('#lad input:not(:disabled), #ans:not(:disabled)');
      if (answer) work.append(button('Ввести ответ в задаче', () => answer.focus()));
    }
    // Only request a third length when the desired ratio really needs it.
    // These trials must not fill in the pupil's answer or advance the ladder.
    function askMissingSide() {
      const hypotenuse = missing === 'AB';
      const u = hypotenuse ? 'AC' : 'AB';
      const v = missing === 'BC' ? 'AC' : 'BC';
      const a = lengths[u], b = lengths[v], size = lengths[missing];
      const squared = size * size;
      const expression = a + '² ' + (hypotenuse ? '+' : '−') + ' ' + b + '²';
      const squareHint = hypotenuse
        ? 'Для гипотенузы AB сложи квадраты катетов AC и BC. Вычисли ' + expression + '.'
        : 'Для катета ' + missing + ' вычти из квадрата AB квадрат ' + v + '. Вычисли ' + expression + '.';
      const lengthHint = 'Квадрат длины равен ' + squared + '. Найди положительный квадратный корень из этого числа.';
      let needSquare = !identity;
      if (identity) {
        work.append(element('p', 'Для того же угла A возьмём подобный треугольник с AB = ' + a +
          ' и BC = ' + b + '. Тогда AC² = ' + expression + '.'));
      }
      const form = element('form');
      const label = element('label');
      const question = element('span', needSquare ? 'Чтобы найти ' + missing + ', сначала вычисли ' + missing + '².' :
        'Чему равна длина AC в выбранном треугольнике?');
      question.style.display = 'block';
      const field = element('input');
      field.className = 'ans';
      field.inputMode = 'decimal';
      field.autocomplete = 'off';
      label.append(question,field);
      const actions = element('div');
      actions.className = 'rowbtns';
      const check = element('button', needSquare ? 'Проверить квадрат' : 'Проверить длину');
      check.type = 'submit';
      const result = element('p');
      result.setAttribute('role','status');
      const stepHint = () => {
        if (needSquare) return squareHint;
        if (identity) return 'Извлеки положительный квадратный корень из разности ' + expression + '.';
        return lengthHint;
      };
      const hint = button('Подсказка к шагу', () => {
        result.textContent = stepHint();
        field.focus();
      });
      actions.append(check,hint);
      form.append(label,actions,result);
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (lengthFound) return;
        const value = bank.parseAns(field.value);
        const equals = n => bank.eqAns(value,n);
        if (!equals(needSquare ? squared : size)) {
          if (!Number.isFinite(value)) result.textContent = 'Введи только число, например 12.';
          else if (value <= 0) result.textContent = 'Сторона треугольника и её квадрат положительны. Проверь знак.';
          else if (needSquare && equals(size)) result.textContent = 'Это длина ' + missing + '. Для первого шага возведи её в квадрат.';
          else if (!needSquare && equals(squared)) result.textContent = 'Это ' + missing + '². ' + lengthHint;
          else if (equals(hypotenuse ? a*a-b*b : a*a+b*b) || (hypotenuse && equals(b*b-a*a))) {
            result.textContent = (hypotenuse ? 'Получилась разность квадратов. ' : 'Получилась сумма квадратов. ') + squareHint;
          } else if (equals(hypotenuse ? a+b : a-b)) {
            result.textContent = (hypotenuse ? 'Это сумма длин. ' : 'Это разность длин. ') + squareHint;
          } else result.textContent = stepHint();
          field.focus();
          field.select();
          return;
        }
        if (needSquare) {
          needSquare = false;
          question.textContent = missing + '² = ' + expression + ' = ' + squared + '. Чему равна длина ' + missing + '?';
          check.textContent = 'Проверить длину';
          result.textContent = '';
          field.value = '';
          field.focus();
          return;
        }
        lengthFound = true;
        field.disabled = check.disabled = hint.disabled = true;
        draw();
        result.textContent = missing + ' = ' + size + '. ' + (identity
          ? 'Для косинуса раздели катет AC на гипотенузу AB. Это отношение одинаково у подобных треугольников.'
          : 'Для ' + fn + ' A раздели длину ' + top + ' на длину ' + bottom + '.');
        result.tabIndex = -1;
        result.focus();
        offerReturn();
      });
      work.append(form);
    }
    for (const side of Object.keys(sideRole)) {
      choices.append(button(side, () => {
        chosen = side;
        feedback.textContent = sideRole[side];
        if (side !== top) {
          feedback.textContent += top === 'BC' ? ' Выбери катет, который не касается вершины A.' :
            ' Выбери катет, который выходит из A к прямому углу C.';
        } else {
          choices.querySelectorAll('button').forEach(b => { b.disabled = true; });
          feedback.textContent += ' Поэтому ' + fn + ' A = ' + top + ' / ' + bottom + '.';
          if (missing) askMissingSide();
          else if (task.k === 'rtTrig') {
            work.textContent = 'Обе нужные длины уже известны. Раздели длину ' + top + ' на длину ' + bottom + '.';
          } else work.textContent = 'Подставь известную длину и значение ' + fn + ' A из условия. Вычисли длину стороны, отмеченной вопросом.';
          if (!missing) offerReturn();
          feedback.tabIndex = -1;
          (work.querySelector('input') || feedback).focus();
        }
        draw();
      }));
    }
  }
  let previousDiagram;
  function sync() {
    const state = bank.debug();
    const diagram = main.querySelector('.diagram');
    if (diagram === previousDiagram) return;
    previousDiagram = diagram;
    let task;
    if (diagram && state.TAB === 'train') task = state.tr.t;
    if (diagram && state.TAB === 'razbor' && state.rzVariant) task = bank.buildVariant(state.rzVariant, true);
    investigation.open = false;
    investigation.hidden = !task || !medianTopics.has(task.k);
    if (task?.sub.topic === 'trig' && !diagram.parentElement.querySelector('[data-triangle-model]')) {
      mountTrig(task, diagram, () => { if (bank.debug().tr?.t === task) window.trHelp('model'); });
    }
  }
  sync();
  new MutationObserver(sync).observe(main, {childList:true});
})();
