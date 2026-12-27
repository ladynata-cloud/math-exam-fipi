/* Native questions, hints and solutions are available before enhancement. */
(() => {
  'use strict';
  const tasks = [...document.querySelectorAll('.quiz article')];
  const progress = document.querySelector('.progress');
  const el = (tag, cls, label) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (label) node.textContent = label;
    return node;
  };
  function recount() {
    const solved = tasks.filter(task => task.dataset.finished);
    const own = solved.filter(task => !task.dataset.help);
    progress.textContent = 'Решено ' + solved.length + ' из ' + tasks.length +
      (solved.length ? ' · без подсказок и разбора ' + own.length : '');
  }
  // Numbers are non-negative, up to 5 digits per field. All products below
  // stay within exact integer arithmetic for this grade's fixed answers.
  function diagnose(step, value) {
    const d = step.dataset;
    const targeted = JSON.parse(d.wrong || '{}');
    if (Object.hasOwn(targeted, value)) return targeted[value];
    if (d.factor) {
      const [op, x, y] = d.factor.split(' ');
      const n = Number(value), a = Number(x), b = Number(y);
      if (!n) return 'Здесь нужно натуральное число. Начни с 1.';
      if (op === 'gcd') {
        for (const k of [a,b]) {
          if (k % n) return k + ' не делится на ' + n + ' без остатка. Остаток равен ' + (k%n) + '. Проверь делители обоих чисел.';
        }
        return n + ' делит оба числа. Поищи больший общий делитель.';
      }
      for (const k of [a,b]) {
        if (n % k) return n + ' не делится на ' + k + ' без остатка. Остаток равен ' + (n%k) + '.';
      }
      return n + ' делится на оба числа. Поищи меньшее общее кратное. Начни с большего из исходных чисел.';
    }
    return d.retry || step.querySelector('.hint p').textContent;
  }
  function field(label, cls) {
    const input = el('input', cls);
    input.setAttribute('aria-label', label);
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.maxLength = 14;
    return input;
  }
  function mount(task, index) {
    const steps = [...task.querySelectorAll('.step')];
    const solution = task.querySelector('.solution');
    const note = el('p','worked');
    const again = el('button','secondary','Решить заново');
    again.type = 'button';
    note.hidden = again.hidden = true;
    task.append(note, again);
    const help = () => {
      if (!task.dataset.finished) task.dataset.help = 'yes';
    };
    task.querySelectorAll('details').forEach(node => {
      node.addEventListener('toggle', () => { if (node.open) help(); });
      node.querySelector('summary').addEventListener('click', () => { if (!node.open) help(); });
    });
    function openStep(i) {
      const next = steps[i];
      next.hidden = false;
      const title = next.querySelector('.question');
      title.tabIndex = -1;
      title.focus({preventScroll:true});
      const box = next.getBoundingClientRect();
      if (box.bottom > window.innerHeight - 60 || box.top < 10) next.scrollIntoView({block:'center'});
    }
    steps.forEach((step, i) => {
      step.hidden = i > 0;
      const d = step.dataset;
      const q = step.querySelector('.question');
      const hint = step.querySelector('.hint');
      const form = el('form','checks');
      form.setAttribute('aria-labelledby',q.id);
      const feedback = el('p','feedback');
      feedback.id = q.id + '-result';
      feedback.setAttribute('role','status');
      feedback.setAttribute('aria-live','polite');
      feedback.setAttribute('aria-atomic','true');
      const choices = d.options && JSON.parse(d.options);
      const fraction = d.answer.includes('/');
      const mixed = fraction && d.answer.includes(' ');
      const inputs = [];
      const next = el('button','secondary','Следующий шаг →');
      next.type = 'button';
      next.hidden = true;
      next.addEventListener('click', () => { next.hidden = true; openStep(i+1); });
      if (choices) {
        const options = el('div','choices');
        for (const choice of choices) {
          const btn = el('button','secondary',choice);
          btn.type = 'submit';
          btn.value = choice;
          btn.setAttribute('aria-describedby',feedback.id);
          btn.setAttribute('aria-pressed','false');
          if (['<','=','>'].includes(choice)) btn.setAttribute('aria-label',{'<':'Меньше','=':'Равно','>':'Больше'}[choice]);
          options.append(btn);
        }
        form.append(options);
      } else {
        const fields = el('div','fields');
        if (mixed) inputs.push(field('Целая часть','whole'));
        if (fraction) {
          const part = el('span','fr');
          if (mixed) fields.append(inputs[0]);
          for (const label of ['Числитель','Знаменатель']) {
            const box = el('span');
            const val = field(label);
            inputs.push(val);
            box.append(val);
            part.append(box);
          }
          fields.append(part);
          fields.addEventListener('paste', e => {
            const pasted = e.clipboardData?.getData('text')?.trim() || '';
            const m = pasted.match(mixed ? /^(\d{1,5})\s+(\d{1,5})\s*\/\s*(\d{1,5})$/ : /^(\d{1,5})\s*\/\s*(\d{1,5})$/);
            if (!m) return;
            e.preventDefault();
            inputs.forEach((field, j) => { field.value = m[j+1]; field.removeAttribute('aria-invalid'); });
            feedback.textContent = '';
          });
        } else {
          inputs.push(field('Ответ на шаг ' + (i+1) + ' задания ' + (index+1)));
          fields.append(inputs[0]);
        }
        inputs.forEach(input => {
          input.setAttribute('aria-describedby',q.id+' '+feedback.id);
          input.addEventListener('input',()=>{ inputs.forEach(n=>n.removeAttribute('aria-invalid')); feedback.textContent=''; });
        });
        const check = el('button',null,'Проверить');
        check.type = 'submit';
        form.append(fields,check);
      }
      step.insertBefore(form,hint);
      step.insertBefore(feedback,hint);
      step.append(next);
      function error(text,field) {
        feedback.textContent = text;
        if (field) {
          field.setAttribute('aria-invalid','true');
          field.focus();
          field.select();
        } else inputs.forEach(node=>node.setAttribute('aria-invalid','true'));
      }
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (step.classList.contains('done')) return;
        let value;
        if (choices) {
          if (!event.submitter) return;
          value = event.submitter.value;
          form.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===event.submitter)));
        } else {
          for (const field of inputs) {
            if (!/^\d{1,5}$/.test(field.value.trim())) {
              return error(field.value.trim() ? 'В каждом поле запиши целое число от 0 до 99 999 без знаков и пробелов.' : 'Заполни поле ответа.',field);
            }
          }
          const values = inputs.map(el=>Number(el.value.trim()));
          value = String(values[0]);
          if (fraction) {
            const [n,b] = values.slice(-2);
            if (!b) return error('Знаменатель показывает, на сколько равных долей разделили целое. Он должен быть больше нуля.',inputs.at(-1));
            const whole = mixed ? values[0] : 0;
            value = (mixed ? whole + ' ' : '') + n + '/' + b;
            const key = d.answer.split(/[ /]/).map(Number);
            const [p,r] = key.slice(-2);
            const target = mixed ? key[0] : 0;
            if ((whole*b+n)*r === (target*r+p)*b && value !== d.answer) {
              help();
              if (n>=b) return error('Значение верное. Выдели из дробной части целые единицы, чтобы осталась правильная дробь.', inputs.at(-2));
              return error('Значение верное. Сократи дробь до конца, разделив числитель и знаменатель на их НОД.',inputs.at(-2));
            }
          }
        }
        if (value !== d.answer) {
          help();
          return error('Проверь ещё раз. ' + diagnose(step,value));
        }
        if (hint.open || solution.open) help();
        step.classList.add('done');
        form.hidden = hint.hidden = true;
        const result = {'<':'Меньше','=':'Равно','>':'Больше'}[value] || value;
        feedback.textContent = 'Верно! ' + result + '. ' + d.why;
        if (i<steps.length-1) {
          next.hidden = false;
          next.focus({preventScroll:true});
        } else {
          task.dataset.finished = 'yes';
          recount();
          note.textContent = task.dataset.help ? 'Получилось с помощью. Попробуй решить ещё раз без подсказок.' : 'Задание решено самостоятельно.';
          note.hidden = again.hidden = false;
          note.tabIndex = -1;
          note.focus({preventScroll:true});
        }
      });
    });
    again.addEventListener('click', () => {
      task.querySelectorAll('details').forEach(n => { n.open = false; });
      steps.forEach((step, i) => {
        step.classList.remove('done');
        step.hidden = i > 0;
        const form = step.querySelector('form');
        form.reset();
        form.hidden = step.querySelector('.hint').hidden = false;
        form.querySelectorAll('[aria-pressed]').forEach(n => n.setAttribute('aria-pressed','false'));
        step.querySelector('.feedback').textContent = '';
        step.querySelector(':scope > button').hidden = true;
      });
      delete task.dataset.help;
      delete task.dataset.finished;
      note.hidden = again.hidden = true;
      recount();
      openStep(0);
    });
  }
  tasks.forEach(mount);
  document.querySelector('.quiz').classList.add('interactive');
  recount();
})();
