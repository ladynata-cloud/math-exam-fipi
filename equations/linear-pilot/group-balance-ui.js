(function () {
  'use strict';
  const root = document.getElementById('group-balance-app');
  const math = window.MathExamGroupBalance;
  if (!root || !math) return;

  function mountGroupBalance(root) {
    const state = {currentTask: 0, step: 'reveal', opened: new Set(), helped: false, retried: false, results: []};
    const host = root.querySelector('[data-gb-work]');
    const feedback = root.querySelector('[data-gb-status]');
    let task;
    const say = text => { feedback.textContent = text; };

    function button(text, action) {
      const node = document.createElement('button');
      node.type = 'button';
      node.textContent = text;
      node.dataset.gbAction = action;
      return node;
    }

    function advance(label, next) {
      const node = button(label, 'next');
      node.addEventListener('click', () => { state.step = next; render(true); });
      host.append(node);
      return node;
    }

    function input(label, name, digits) {
      const wrapper = document.createElement('label');
      wrapper.textContent = label;
      const field = document.createElement('input');
      field.name = name;
      field.required = true;
      field.autocomplete = 'off';
      field.spellcheck = false;
      if (digits) field.inputMode = 'numeric';
      wrapper.append(field);
      return wrapper;
    }

    function form(fields, onSubmit) {
      const f = document.createElement('form');
      f.append(...fields);
      const submit = button('Проверить', 'check');
      submit.type = 'submit';
      f.append(submit);
      f.addEventListener('submit', event => {event.preventDefault(); onSubmit(new FormData(f), f);});
      host.append(f);
    }

    function paragraph(text) {
      const p = document.createElement('p');
      p.textContent = text;
      host.append(p);
      return p;
    }

    function heading(text, focus) {
      const h = document.createElement('h3');
      h.tabIndex = -1;
      h.textContent = text;
      host.append(h);
      if (focus) h.focus();
    }

    function hint(text) {
      const node = button('Подсказка', 'hint');
      node.className = 'secondary';
      node.addEventListener('click', () => {state.helped = true; say(text);});
      host.append(node);
    }

    function error(reason) {
      const messages = {
        single: 'Ты вычел x только один раз. Сколько одинаковых групп содержат −x?',
        sign: 'В каждой скобке x вычитают. Какой знак сохранится при сложении групп?',
        constant: 'Сначала сосчитай числовые части во всех группах.',
        coefficient: 'Сосчитай, сколько раз повторяется −x во всей сумме.',
        format: 'Запиши два слагаемых без скобок. Используй число и член с x.'
      };
      state.retried = true;
      say(messages[reason]);
    }

    function groupView() {
      paragraph('Открой обе скобки и посмотри, что входит в каждую группу.');
      const groups = document.createElement('div');
      groups.className = 'gb-groups';
      for (let i = 0; i < task.groups; i++) {
        const node = button('Открыть группу ' + (i + 1), 'open-group');
        node.className = 'secondary';
        node.addEventListener('click', () => {
          if (state.opened.has(i)) return;
          state.opened.add(i);
          node.textContent = 'Группа ' + (i + 1);
          node.setAttribute('aria-label', 'Группа ' + (i + 1) + ': пять единиц, вычесть x.');
          const tiles = document.createElement('span');
          tiles.className = 'gb-tiles';
          tiles.setAttribute('aria-hidden', 'true');
          for (let n = 0; n < task.inside; n++) {
            const unit = document.createElement('span');
            unit.className = 'gb-unit'; unit.textContent = '1';
            tiles.append(unit);
          }
          const term = document.createElement('span');
          term.className = 'gb-minus'; term.textContent = '−x';
          tiles.append(term); node.append(tiles);
          node.setAttribute('aria-disabled', 'true');
          if (state.opened.size === task.groups) {
            choices.hidden = false;
            say('В каждой группе есть +5 и −x. Выбери общую запись.');
          } else say('В этой группе прибавляют пять и вычитают x. Открой вторую группу.');
        });
        groups.append(node);
      }
      host.append(groups);
      const choices = document.createElement('div');
      choices.hidden = true;
      const question = document.createElement('p');
      question.textContent = 'Как записать (5−x) + (5−x) без скобок?';
      choices.append(question);
      for (const expression of ['10−x', '10−2x', '10+2x']) {
        const node = button(expression, 'choose');
        node.dataset.gbChoice = expression;
        node.addEventListener('click', () => {
          const verdict = math.checkExpansion(task, expression);
          if (verdict !== 'correct') return error(verdict);
          choices.querySelectorAll('button').forEach(option => {option.disabled = true;});
          say('Верно. 5 + 5 = 10, а (−x) + (−x) = −2x.');
          advance('Проверить раскрытие на числе', 'test').focus();
        });
        choices.append(node);
      }
      host.append(choices);
    }

    function probeView() {
      const x = task.probe;
      paragraph('При x = ' + x + ' вычисли ' + task.groups + ' · (' + task.inside + ' − ' + x + ').');
      form([input('Значение левой части', 'value', true)], (data, f) => {
        if (math.integer(data.get('value')) !== task.left(x)) {
          state.retried = true;
          say('Сначала вычти ' + x + ' из ' + task.inside + ', затем учти обе группы.');
          return;
        }
        f.hidden = true;
        say('Получилось ' + task.left(x) + '. Запись ' + task.expanded + ' даёт столько же. ' +
          'При этом 10−x даёт 8, а 10+2x даёт 14.');
        advance('Найти корень', 'solve').focus();
      });
    }

    function solveView(transfer) {
      const fields = [];
      if (transfer) {
        paragraph('Сначала раскрой скобки, затем реши уравнение. Запиши оба ответа.');
        fields.push(input('Левая часть без скобок', 'expression', false));
      } else {
        paragraph(task.expanded + ' = x + ' + task.add + '. Перенеси неизвестные в одну сторону, числа в другую.');
      }
      fields.push(input('Корень уравнения, x', 'value', true));
      form(fields, (data, f) => {
        if (transfer) {
          const verdict = math.checkExpansion(task, data.get('expression'));
          if (verdict !== 'correct') {error(verdict); f.elements.expression.focus(); return;}
        }
        const value = math.integer(data.get('value'));
        if (value !== task.root) {
          state.retried = true;
          if (value === null || Math.abs(value) > 100000) say('Запиши корень целым числом.');
          else say('Проверь при x = ' + value + ' исходные стороны: слева ' + task.left(value) +
            ', справа ' + task.right(value) + '. Какое число сделает их равными?');
          f.elements.value.focus();
          return;
        }
        state.results.push({helped: state.helped, retried: state.retried});
        f.hidden = true;
        host.querySelector('[data-gb-action="hint"]').hidden = true;
        say('Подстановка: ' + task.groups + ' · (' + task.inside + ' − ' + value + ') = ' +
          task.left(value) + ' и ' + value + ' + ' + task.add + ' = ' + task.right(value) + '. Обе части равны.');
        const last = state.currentTask === math.tasks.length - 1;
        const next = button(last ? 'Посмотреть результат' : 'Новое уравнение', 'next');
        next.addEventListener('click', () => {
          state.currentTask++; state.helped = false; state.retried = false;
          state.step = last ? 'summary' : 'transfer'; render(true);
        });
        host.append(next); next.focus();
      });
      hint('После раскрытия получаются ' + task.constant + ' − ' + task.groups + 'x слева. Прибавь ' +
        task.groups + 'x к обеим частям и вычти ' + task.add + ' из обеих частей.');
    }

    function render(focus) {
      host.replaceChildren();
      say('');
      if (state.step === 'summary') {
        heading('Три уравнения разобраны', focus);
        const summary = document.createElement('ul');
        summary.dataset.gbSummary = '';
        for (const [i, result] of state.results.entries()) {
          const li = document.createElement('li');
          const mode = i === 0 ? 'с разбором' : result.helped ? 'с подсказкой' :
            result.retried ? 'после исправления' : 'с первой попытки без подсказки';
          li.textContent = math.tasks[i].equation + ' · x = ' + math.tasks[i].root + ' · ' + mode;
          summary.append(li);
        }
        host.append(summary);
        return;
      }
      task = math.tasks[state.currentTask];
      heading((state.currentTask ? 'Самостоятельная задача ' + state.currentTask : 'Разбор') + ' · ' + task.equation, focus);
      if (state.step === 'reveal') groupView();
      else if (state.step === 'test') probeView();
      else solveView(state.step === 'transfer');
    }
    render(false);
  }

  const panel = document.getElementById('group-balance');
  function openLinkedModel() {
    if (location.hash === '#group-balance') panel.open = true;
  }
  window.addEventListener('hashchange', openLinkedModel);
  document.querySelector('a[href="#group-balance"]').addEventListener('click', () => { panel.open = true; });
  mountGroupBalance(root);
  openLinkedModel();
})();
