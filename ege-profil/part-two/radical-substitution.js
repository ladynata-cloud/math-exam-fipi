(function (root, make) {
  'use strict';
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.ProfileRadicalSubstitution = api;
    if (root.ProfileRadicalSubstitutionData) {
      api.install(root, root.ProfileRadicalSubstitutionData, root.ProfileEquationAnswers);
    }
  }
})(globalThis, function () {
  'use strict';

  const route = '#lesson/p14-radical-check';
  const storageKey = 'mathexam.profilePartTwoRadicalSubstitution.v1';
  const blank = () => ({ left: '', right: '', sideValuesCorrect: false, acceptedRoot: false,
    decision: null, assisted: false, hint: false });
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const exactOne = (parser, raw) => {
    const result = parser.parse(raw, 'finite-rational');
    return result.recognized && result.duplicates === 0 && result.values.length === 1 ?
      result.values[0].coefficient : null;
  };

  function rational(n, d = 1n) {
    if (!d) throw new TypeError('Denominator cannot be zero');
    if (d < 0n) [n, d] = [-n, -d];
    let left = n < 0n ? -n : n;
    let right = d;
    while (right) [left, right] = [right, left % right];
    return { n: n / left, d: d / left };
  }

  const add = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
  const opposite = q => ({ n: -q.n, d: q.d });
  const multiply = (a, b) => rational(a.n * b.n, a.d * b.d);
  const divide = (a, b) => rational(a.n * b.d, a.d * b.n);
  const equals = (a, b) => a.n === b.n && a.d === b.d;
  const asText = q => String(q.n) + (q.d === 1n ? '' : '/' + q.d);
  const visible = q => asText(q).replace('-', '−');
  const sideText = q => q ? visible(q) : 'не определена';
  const square = q => multiply(q, q);

  function integerRoot(value) {
    if (value < 0n) return null;
    if (value < 2n) return value;
    let guess = 1n << BigInt(Math.ceil(value.toString(2).length / 2));
    while (true) {
      const next = (guess + value / guess) / 2n;
      if (next >= guess) return guess * guess === value ? guess : null;
      guess = next;
    }
  }

  function exactRoot(value) {
    const n = integerRoot(value.n);
    const d = integerRoot(value.d);
    return n === null || d === null ? null : rational(n, d);
  }

  function numericPair(values, parser) {
    if (!Array.isArray(values) || values.length !== 2) throw new TypeError('Expected two linear coefficients');
    const result = values.map(value => exactOne(parser, String(value)));
    if (result.includes(null)) throw new TypeError('Invalid authored linear coefficient');
    return result;
  }

  function solve(source, parser) {
    const [a, b] = numericPair(source.radicand, parser);
    const [c, d] = numericPair(source.right, parser);
    const q2 = square(c);
    const q1 = add(multiply(rational(2n), multiply(c, d)), opposite(a));
    const q0 = add(square(d), opposite(b));
    let roots;
    if (!q2.n) {
      if (!q1.n && !q0.n) throw new TypeError('There are infinitely many squared candidates');
      roots = q1.n ? [divide(opposite(q0), q1)] : [];
    } else {
      const discriminant = add(square(q1), opposite(multiply(rational(4n), multiply(q2, q0))));
      if (discriminant.n < 0n) return [];
      const delta = exactRoot(discriminant);
      if (!delta) throw new TypeError('Expected exact rational candidates for authored numeric inputs');
      const denominator = multiply(rational(2n), q2);
      roots = [divide(add(opposite(q1), opposite(delta)), denominator)];
      if (delta.n) roots.push(divide(add(opposite(q1), delta), denominator));
    }
    return roots.map(x => {
      const domain = add(multiply(a, x), b);
      const right = add(multiply(c, x), d);
      const left = exactRoot(domain);
      if (!left || !equals(domain, square(right))) throw new TypeError('Invalid squared candidate');
      return { x, left, right, decision: equals(left, right) ? 'keep' : 'reject' };
    });
  }

  function requiredText(value, label) {
    if (typeof value !== 'string' || !value.trim() || value.length > 800) {
      throw new TypeError('Missing or invalid authored text: ' + label);
    }
    return value;
  }

  function prepare(source, parser) {
    if (!parser?.parse || !object(source) || !Array.isArray(source.tasks) ||
        source.tasks.length < 2 || source.tasks.length > 8) throw new TypeError('Expected authored cases and the exact parser');
    const tasks = source.tasks.map(task => {
      if (!object(task) || typeof task.id !== 'string' || !/^[a-z0-9-]{1,45}$/.test(task.id) ||
          !['guided', 'transfer'].includes(task.mode)) throw new TypeError('Invalid task ID or mode');
      let rows = solve(task, parser);
      if (!rows.length) throw new TypeError('The activity needs at least one candidate to verify');
      if (task.candidates) {
        if (!Array.isArray(task.candidates) || task.candidates.length !== rows.length) throw new TypeError('Candidate count differs');
        const byX = new Map(rows.map(row => [asText(row.x), row]));
        rows = task.candidates.map(value => {
          const parsed = exactOne(parser, String(value));
          const key = parsed && asText(parsed);
          if (!byX.has(key)) throw new TypeError('Candidate does not match the squared equation');
          const row = byX.get(key);
          byX.delete(key);
          return row;
        });
      }
      if (task.domainProbe !== undefined) {
        const x = exactOne(parser, String(task.domainProbe));
        const [a, b] = numericPair(task.radicand, parser);
        const [c, d] = numericPair(task.right, parser);
        if (!x || add(multiply(a, x), b).n >= 0n) throw new TypeError('Domain probe must have a negative radicand');
        rows.unshift({ x, left: null, right: add(multiply(c, x), d), decision: 'reject', probe: true });
      }
      return { id: task.id, mode: task.mode, equation: requiredText(task.equation, 'equation'),
        instruction: requiredText(task.instruction, 'task instruction'), hint: requiredText(task.hint, 'task hint'),
        keepFeedback: requiredText(task.keepFeedback, 'kept root feedback'),
        rejectFeedback: requiredText(task.rejectFeedback, 'rejected root feedback'), rows };
    });
    if (new Set(tasks.map(task => task.id)).size !== tasks.length || tasks[0].mode !== 'guided' ||
        !tasks.slice(1).some(task => task.mode === 'transfer')) throw new TypeError('Expected distinct tasks and an independent transfer');
    const signature = task => task.rows.filter(row => !row.probe)
      .map(row => [asText(row.x), asText(row.left), asText(row.right)].join('|')).sort().join(';');
    if (new Set(tasks.map(task => task.equation)).size !== tasks.length ||
        new Set(tasks.map(signature)).size !== tasks.length) throw new TypeError('The same task cannot earn credit again');
    return { title: requiredText(source.title, 'title'), introduction: requiredText(source.introduction, 'introduction'), tasks };
  }

  function verifySides(parser, draft, row) {
    const undefinedLeft = /^(?:не определен[ао]?|не существует|нет значения)$/iu.test(draft.left.trim());
    const left = undefinedLeft ? null : exactOne(parser, draft.left);
    const right = exactOne(parser, draft.right);
    if ((!left && !undefinedLeft) || !right) return 'format';
    if (row.left ? !left || !equals(left, row.left) : !undefinedLeft) return 'left';
    if (!equals(right, row.right)) return 'right';
    return 'correct';
  }

  function createProgress(activity, parser, storage) {
    let memory = null;
    let available = !!storage;
    const cleanText = value => typeof value === 'string' ? value.slice(0, 120) : '';
    const make = () => ({ version: 1, index: 0, records: {} });
    function clean(raw) {
      const state = make();
      if (!object(raw) || raw.version !== 1 || !object(raw.records)) return state;
      for (const task of activity.tasks) {
        if (!Array.isArray(raw.records[task.id])) continue;
        state.records[task.id] = task.rows.map((row, index) => {
          const item = raw.records[task.id][index];
          if (!object(item)) return blank();
          const draft = { ...blank(), left: cleanText(item.left), right: cleanText(item.right),
            assisted: item.assisted === true || item.hint === true, hint: item.hint === true };
          if (item.sideValuesCorrect === true && verifySides(parser, draft, row) === 'correct') {
            draft.sideValuesCorrect = true;
            if (item.decision === row.decision) {
              draft.decision = row.decision;
              draft.acceptedRoot = row.decision === 'keep';
            }
          }
          return draft;
        });
      }
      const firstUnfinished = activity.tasks.findIndex(task => !done(task, state.records[task.id]));
      const max = firstUnfinished < 0 ? activity.tasks.length - 1 : firstUnfinished;
      if (Number.isInteger(raw.index) && raw.index >= 0) state.index = Math.min(raw.index, max);
      return state;
    }
    function read() {
      if (!available) return clean(memory);
      try { memory = JSON.parse(storage.getItem(storageKey)); }
      catch (err) {
        if (err instanceof SyntaxError) memory = null;
        else available = false;
      }
      return clean(memory);
    }
    function commit(state) {
      memory = state;
      if (available) {
        try { storage.setItem(storageKey, JSON.stringify(state)); }
        catch { available = false; }
      }
    }
    function cursor(state = read()) {
      const task = activity.tasks[state.index];
      const rows = state.records[task.id] || task.rows.map(blank);
      const index = rows.findIndex(record => record.decision === null);
      return { task, rows, index, record: rows[index], expected: task.rows[index], state };
    }
    function update(taskId, index, change) {
      const current = cursor();
      if (current.task.id !== taskId || current.index !== index || index < 0) return 'stale';
      current.state.records[taskId] = current.rows;
      const message = change(current.record, current.expected);
      commit(current.state);
      return message;
    }
    return { read, cursor, update, advance(expected) {
      const state = read();
      if (state.index !== expected || cursor(state).index >= 0 || state.index + 1 >= activity.tasks.length) return false;
      state.index++;
      commit(state);
      return true;
    } };
  }

  function done(task, records) {
    return Array.isArray(records) && records.length === task.rows.length && records.every(record => record.decision !== null);
  }

  function summary(activity, state) {
    let independent = 0;
    let supported = 0;
    for (const task of activity.tasks) {
      const records = state.records[task.id];
      if (task.mode !== 'transfer' || !done(task, records)) continue;
      if (records.some(record => record.assisted)) supported++;
      else independent++;
    }
    return { independent, supported };
  }

  function mount(host, activity, parser, storage) {
    const document = host.ownerDocument;
    const progress = createProgress(activity, parser, storage);
    const append = (parent, tag, text, attrs = {}) => {
      const node = document.createElement(tag);
      if (text !== undefined) node.textContent = text;
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      parent.append(node);
      return node;
    };
    const button = (parent, text, id) => append(parent, 'button', text, { type: 'button', 'data-j6-action': id });
    const moveFocus = (selector) => host.querySelector(selector)?.focus();
    function render(focus, message = '') {
      const { task, rows, index, state, record, expected } = progress.cursor();
      host.replaceChildren();
      host.setAttribute('data-j6-task', task.id);
      append(host, 'h2', activity.title, { id: 'j6-substitution-title' });
      append(host, 'p', activity.introduction);
      append(host, 'p', task.equation, { 'data-j6-equation': '', class: 'j6-equation' });
      append(host, 'p', task.instruction);
      const status = append(host, 'p', message, { role: 'status', 'data-j6-status': '', tabindex: '-1' });
      const counts = summary(activity, state);
      append(host, 'p', `Самостоятельно: ${counts.independent}. С помощью или после исправления: ${counts.supported}.`,
        { 'data-j6-independent': String(counts.independent), 'data-j6-supported': String(counts.supported) });

      const list = append(host, 'ul', undefined, { class: 'j6-checked' });
      rows.forEach((previous, i) => {
        if (previous.decision === null) return;
        const row = task.rows[i];
        const result = previous.acceptedRoot ? 'решение' : 'посторонний';
        const checked = row.probe ? `левая часть ${sideText(row.left)}, правая ${visible(row.right)}. Вне ОДЗ.` :
          `${visible(row.left)} ${previous.acceptedRoot ? '=' : '≠'} ${visible(row.right)}. ${result}.`;
        append(list, 'li', `x = ${visible(row.x)}: ${checked}`, { 'data-j6-checked-x': asText(row.x),
          'data-j6-side-values-correct': String(previous.sideValuesCorrect), 'data-j6-accepted-root': String(previous.acceptedRoot) });
      });

      if (index < 0) {
        if (!message) status.textContent = 'Все кандидаты проверены.';
        if (state.index + 1 < activity.tasks.length) {
          const next = button(host, 'Другая задача', 'next');
          next.addEventListener('click', () => { if (progress.advance(state.index)) render('[data-j6-field=left]'); });
        }
        if (focus) moveFocus(focus);
        return;
      }

      append(host, 'p', `${expected.probe ? 'Проверка ОДЗ: ' : ''}Подставьте x = ${visible(expected.x)}.`,
        { 'data-j6-candidate': asText(expected.x), 'data-j6-domain-probe': String(!!expected.probe) });
      if (record.sideValuesCorrect) {
        const evaluated = append(host, 'div', undefined, { 'data-j6-sides': '', class: 'j6-numbers' });
        append(evaluated, 'p', `Левая часть: ${sideText(expected.left)}.`);
        append(evaluated, 'p', `Правая часть: ${visible(expected.right)}.`);
        const actions = append(host, 'div', undefined, { class: 'j6-actions' });
        for (const [id, text] of [['keep', 'Оставить корень'], ['reject', 'Отбросить корень']]) {
          button(actions, text, id).addEventListener('click', () => {
            const result = progress.update(task.id, index, (draft, answer) => {
              if (!draft.sideValuesCorrect) return 'stale';
              if (id !== answer.decision) { draft.assisted = true; return 'wrong'; }
              draft.decision = id;
              draft.acceptedRoot = id === 'keep';
              return 'correct';
            });
            if (result === 'correct') {
              const nextFocus = progress.cursor().index < 0 ? '[data-j6-status]' : '[data-j6-field=left]';
              const rejection = expected.probe ? 'При этом значении подкоренное выражение отрицательно — корень не существует.' : task.rejectFeedback;
              render(nextFocus, id === 'keep' ? task.keepFeedback : rejection);
            } else if (result === 'wrong') status.textContent = expected.probe ?
              'При этом значении подкоренное выражение отрицательно — корень не существует.' :
              expected.decision === 'reject' ? 'Обе части вычислены правильно, но они не равны — не решение.' :
                'Сравните две исходные стороны. Равны ли они?';
            else render();
          });
        }
      } else {
        const form = append(host, 'form', undefined, { class: 'j6-sides-form', novalidate: '' });
        const numbers = append(form, 'div', undefined, { class: 'j6-numbers' });
        const inputs = {};
        for (const [name, label] of [['left', 'Левая часть'], ['right', 'Правая часть']]) {
          const wrapper = append(numbers, 'label', label);
          inputs[name] = append(wrapper, 'input', undefined, { 'data-j6-field': name, inputmode: 'text',
            autocomplete: 'off', maxlength: '120' });
          inputs[name].value = record[name];
          inputs[name].addEventListener('input', () => {
            progress.update(task.id, index, draft => { if (!draft.sideValuesCorrect) draft[name] = inputs[name].value; });
            status.textContent = '';
          });
        }
        append(form, 'button', 'Проверить стороны', { type: 'submit', 'data-j6-action': 'check' });
        form.addEventListener('submit', event => {
          event.preventDefault();
          const result = progress.update(task.id, index, (draft, row) => {
            if (draft.sideValuesCorrect) return 'stale';
            for (const name of ['left', 'right']) draft[name] = inputs[name].value;
            const status = verifySides(parser, draft, row);
            if (status === 'correct') draft.sideValuesCorrect = true;
            else if (status !== 'format') draft.assisted = true;
            return status;
          });
          if (result === 'correct') render('[data-j6-action=keep]', 'Обе подстановки верны. Теперь сравните результаты.');
          else if (result === 'left') status.textContent = 'Проверьте подкоренное выражение. Сам квадратный корень не бывает отрицательным.';
          else if (result === 'right') status.textContent = 'Проверьте правую часть в исходном уравнении. Сохраните знак.';
          else if (result === 'format') status.textContent = 'Введите значение в каждое поле. Если левая часть не определена, напишите это.';
          else render();
        });
      }
      if (!record.hint) {
        button(host, 'Подсказка', 'hint').addEventListener('click', () => {
          progress.update(task.id, index, draft => { draft.hint = true; draft.assisted = true; });
          render('[data-j6-hint]');
        });
      } else append(host, 'p', task.hint, { 'data-j6-hint': '', tabindex: '-1' });
      if (focus) moveFocus(focus);
    }

    render();
    const sync = event => { if (event.key === storageKey && host.isConnected) render(); };
    document.defaultView?.addEventListener('storage', sync);
    return () => document.defaultView?.removeEventListener('storage', sync);
  }

  function install(root, source, parser) {
    const activity = prepare(source, parser);
    const main = root.document.getElementById('main');
    if (!main) return;
    let cleanup;
    let storage;
    try { storage = root.localStorage; } catch {}
    const refresh = () => {
      if (main.querySelector('[data-j6-substitution]')) return;
      cleanup?.();
      const spot = main.querySelector('#model-lab');
      if (!spot || (root.location.hash !== route && root.location.hash !== route + '/model')) return;
      const section = root.document.createElement('section');
      section.className = 'panel j6-substitution';
      section.setAttribute('data-j6-substitution', '');
      section.setAttribute('aria-labelledby', 'j6-substitution-title');
      spot.before(section);
      cleanup = mount(section, activity, parser, storage);
    };
    const observer = new root.MutationObserver(refresh);
    observer.observe(main, { childList: true });
    refresh();
    return () => { observer.disconnect(); cleanup?.(); };
  }

  return { solve, prepare, verifySides, createProgress, summary, install, storageKey };
});
