import {checkCards} from './quick-data.js';

function field(n, kind, label) {
  const keys = n === 18 && kind === 'answer' ? ['[','(',';',')',']'] :
    (n === 14 && kind === 'answer') || (n === 17 && kind === 'step') ? ['/'] : [];
  return `<div class="pq-field">
    <label>${label}
      <input class="ym-disable-keys pq-${kind}" type="text" maxlength="40" spellcheck="false"
        inputmode="${keys.length ? 'text' : 'numeric'}" autocapitalize="off">
    </label>
    ${keys.length ? '<div class="pq-keys">' + keys.map(k =>
      '<button type="button" aria-label="Вставить ' + k + '">' + k + '</button>').join('') + '</div>' : ''}
  </div>`;
}

export function quickFields(task, n) {
  const cards = n === 19 ? `<fieldset class="pq-cards"><legend>${task.label}</legend>
    <div>${task.choices.map(v => `<button type="button" data-card="${v}" aria-pressed="false">${v}</button>`).join('')}</div>
    <button type="button" data-card="0" aria-pressed="false">Нет обязательных чисел</button>
  </fieldset>` : '';
  return field(n, 'step', task.step.label) + (cards || field(n, 'answer', task.label));
}

export function bindQuick(form, task, checkAnswer) {
  const cards = [...form.querySelectorAll('[data-card]')];
  const step = form.querySelector('.pq-step');
  const input = form.querySelector('.pq-answer');
  const picked = b => b.getAttribute('aria-pressed') === 'true';
  const selected = () => cards.filter(picked).map(b => Number(b.dataset.card));
  for (const b of cards) b.addEventListener('click', () => {
    const active = !picked(b);
    for (const other of cards) {
      if (b.dataset.card === '0' || other.dataset.card === '0') other.setAttribute('aria-pressed','false');
    }
    b.setAttribute('aria-pressed',active);
    b.dispatchEvent(new Event('input',{bubbles:true}));
  });
  for (const b of form.querySelectorAll('.pq-keys button')) b.addEventListener('click', () => {
    const field = b.closest('.pq-field').querySelector('input');
    field.focus({preventScroll:true});
    if (field.value.length < field.maxLength || field.selectionStart !== field.selectionEnd) {
      field.setRangeText(b.textContent,field.selectionStart,field.selectionEnd,'end');
      field.dispatchEvent(new Event('input',{bubbles:true}));
    }
  });
  function verify() {
    const [valid, help] = checkAnswer(task.step, step.value);
    const values = selected();
    const [match, tip] = input ? checkAnswer(task, input.value) : checkCards(values.filter(Boolean), values.includes(0));
    if (!valid) return [false, 'Сначала проверь первый шаг. ' + (step.value.trim() ? help :
      'Запиши промежуточное значение.')];
    if (!match) return [false, 'Первый шаг совпал. ' + tip];
    return [true, 'Шаг и ответ совпали. ' + task.prompt + ' Сверь обоснование с решением.'];
  }
  return {
    verify, selected,
    restore(values) {
      cards.forEach(b => b.setAttribute('aria-pressed', values.includes(Number(b.dataset.card))));
    },
    summary() {
      const values = selected();
      const answer = input ? input.value.trim() : values.includes(0) ? 'нет обязательных чисел' : values.join(', ');
      return [step.value.trim() && 'Первый шаг — ' + step.value, answer && 'Итог — ' + answer].filter(Boolean).join('\n');
    },
    clear() {
      step.value = '';
      if (input) input.value = '';
      this.restore([]);
      step.focus();
    }
  };
}

// The experiment never writes into the submitted answer.
export function compareSets(pad) {
  const numbers = [1,2,3,4,5,6,7,8];
  pad.innerHTML = '<p>Собери два разных набора одного размера. Какие числа повторятся?</p>' +
    ['А','Б'].map(name => `<fieldset class="pq-cards">
      <legend>Набор ${name}</legend><div>${numbers.map(n =>
        `<button type="button" aria-pressed="false">${n}</button>`).join('')}</div>
    </fieldset>`).join('') + '<output></output><button type="button" class="pw-clear">Начать заново</button>';
  const rows = [...pad.querySelectorAll('fieldset')].map(el=>[...el.querySelectorAll('button')]);
  const status = pad.querySelector('output');
  function update() {
    const conflicts = [];
    const [a,b] = rows.map((row,i) => {
      const selected = numbers.filter((n,j)=>row[j].getAttribute('aria-pressed') === 'true');
      row.forEach(btn => btn.classList.remove('pq-conflict'));
      for (const n of selected) if (selected.includes(n+3)) {
        conflicts.push((i ? 'Б' : 'А') + ' — ' + n + ' и ' + (n+3));
        for (const v of [n,n+3]) row[v-1].classList.add('pq-conflict');
      }
      return selected;
    });
    const common = a.filter(x=>b.includes(x));
    // On paths 1–4–7, 2–5–8 and 3–6 an interior card can block both endpoints.
    // Count how many cards can be kept in all while preserving today's selection.
    const small = a.length < b.length ? a : b;
    const limit = 5 - Number(small.includes(4)) - Number(small.includes(5));
    const question = limit < Math.max(a.length,b.length)
      ? 'Одними добавлениями не обойтись. Какое число можно заменить двумя?'
      : 'Можно ли дополнить меньший набор, сохранив все его числа?';
    const counts = 'А — ' + a.length + ', Б — ' + b.length + '. ';
    status.textContent = conflicts.length ? 'Разность 3. Проверь пары в наборах ' + conflicts.join(', ') + '.' :
      counts + (a.length !== b.length ? question :
        !a.length ? 'Выбирай числа в каждом наборе.' :
        a.length === common.length ? 'Наборы совпали. Замени одно число.' :
        'Общие числа — ' + (common.join(', ') || 'нет') + '. Достаточно ли сравнить лишь эти два примера?');
  }
  for (const b of rows.flat()) b.addEventListener('click', () => {
    b.setAttribute('aria-pressed',b.getAttribute('aria-pressed') !== 'true');
    update();
  });
  pad.querySelector('.pw-clear').addEventListener('click', () => {
    rows.flat().forEach(b=>b.setAttribute('aria-pressed','false'));
    update();
  });
  update();
}

export function moveBoundary(pad) {
  pad.innerHTML = `<p>Передвинь левый конец промежутка. Когда точка совпадёт с корнем, проверь, остался ли он внутри.</p>
    <div class="pq-axis"></div>
    <label>Левый конец a<input type="range" min="0" max="7.5" value="0" step="0.5"></label>
    <output></output>`;
  const slider = pad.querySelector('input');
  const status = pad.querySelector('output');
  const x = n=>22+31*n;
  const roots = [1,2,6,7];
  function update() {
    const a = Number(slider.value);
    const label = slider.value.replace('.',',');
    const active = roots.filter(r=>r>a);
    slider.setAttribute('aria-valuetext',label);
    status.textContent = 'В (' + label + '; 8] ' + (active.length ? 'корней — ' + active.length + '. Это ' +
      active.join(', ') + '.' : 'корней нет.') + (roots.includes(a) ? ' Левый конец исключён.' : '');
    pad.querySelector('.pq-axis').innerHTML = `<svg viewBox="0 0 300 100" aria-hidden="true" text-anchor="middle">
      <path d="M12 49H285l-7 -4m7 4l-7 4" fill="none" stroke="#142e42" stroke-width="1.6"/>
      <path d="M${x(a)} 49H270" stroke="#06665c" stroke-width="5"/>
      <path d="M264 39H270V59H264" stroke="#06665c" stroke-width="3" fill="none"/>
      ${[0,...roots,8].map(n=>`<text x="${x(n)}" y="78" fill="#142e42">${n}</text>`).join('')}
      ${roots.map(n=>`<circle cx="${x(n)}" cy="49" r="5" fill="${n>a?'#06665c':'#71808a'}" stroke="white"/>`).join('')}
      <text x="${x(a)}" y="21" fill="#933e10">a</text>
      <path d="M${x(a)} 25v17" stroke="#a54715" stroke-width="2"/>
      <circle cx="${x(a)}" cy="49" r="6" stroke="#a54715" stroke-width="3" fill="white"/>
    </svg>`;
  }
  slider.addEventListener('input',update);
  update();
}
