import {lessonStages} from './catalog.js';

import {quick, quickDiagram, mountGeometry} from './quick-data.js';
import {quickFields, bindQuick, compareSets, moveBoundary} from './quick-form.js';
import {mountDraft} from './draft.js';

// The only HTML interpolated here comes from the author modules. Learner text is copied only via textContent.
const paragraphs = lines => lines.map(s => `<p>${s}</p>`).join('');
const model = lines => `<details class="pw-model"><summary>Сравнить с полным решением</summary>
  ${paragraphs(lines)}</details>`;

// A phone can only show one column at a time. Copy the current construction,
// including just the marks justified so far. Never open a solution for this view.
function addReference(screen, task) {
  const column = screen.querySelector('.pw-action');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pw-reference';
  button.textContent = 'Свериться с условием';
  const steps = column.querySelector('.pw-steps');
  if (steps) steps.after(button);
  else column.querySelector('.pw-feedback').after(button);
  if (!window.HTMLDialogElement?.prototype.showModal) {
    button.addEventListener('click', () => screen.querySelector('.pw-source').scrollIntoView({block:'center'}));
    return;
  }
  button.setAttribute('aria-haspopup','dialog');
  button.addEventListener('click', () => {
    const svg = screen.querySelector('.pw-source > .pw-pad svg, .pw-lab[open] svg, .pw-model[open] .pw-pad svg');
    const dialog = document.createElement('dialog');
    const title = svg ? 'Условие и рисунок' : 'Условие';
    dialog.className = 'pw-reference-box';
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML = `<div class="pw-reference-bar">
        <strong>${title}</strong>
        <button type="button" autofocus>Закрыть</button>
      </div>
      ${paragraphs(task.problem)}`;
    if (svg) {
      const frame = document.createElement('div');
      frame.className = 'at-pad pw-enlarge';
      frame.tabIndex = 0;
      frame.setAttribute('role','region');
      frame.setAttribute('aria-label','Рисунок к условию');
      const copy = svg.cloneNode(true);
      for (const clip of copy.querySelectorAll('clipPath[id]')) {
        const before = clip.id;
        clip.id += '-reference';
        copy.querySelectorAll('[clip-path]').forEach(node => {
          if (node.getAttribute('clip-path') === 'url(#'+before+')')
            node.setAttribute('clip-path','url(#'+clip.id+')');
        });
      }
      frame.append(copy);
      const zoom = document.createElement('button');
      zoom.type = 'button';
      zoom.textContent = 'Увеличить рисунок';
      zoom.addEventListener('click', () => {
        const enlarged = frame.classList.toggle('pw-large');
        zoom.textContent = enlarged ? 'Уместить целиком' : 'Увеличить рисунок';
        frame.scrollLeft = (frame.scrollWidth-frame.clientWidth)/2;
      });
      dialog.querySelector('.pw-reference-bar').after(zoom,frame);
    }
    dialog.querySelector('.pw-reference-bar button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => dialog.remove(),{once:true});
    column.append(dialog);
    dialog.showModal();
  });
}

function question(task) {
  const box = document.createElement('div');
  box.className = 'pw-question';
  box.innerHTML = `<h3 tabindex="-1">${task.ask}</h3>
    <div class="pw-choices">${task.options.map(option =>
      `<button type="button" aria-pressed="false">${option}</button>`).join('')}</div>
    <div class="pw-feedback" role="status"></div>
    <details class="pw-tip"><summary>Подсказка</summary><p>${task.hint}</p></details>`;
  const buttons = box.querySelectorAll('button');
  const feedback = box.querySelector('.pw-feedback');
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    buttons.forEach(btn => btn.setAttribute('aria-pressed', btn === b));
    const ok = i === task.correct;
    buttons.forEach(btn => btn.classList.toggle('pw-wrong', btn === b && !ok));
    feedback.classList.toggle('pw-right', ok);
    feedback.textContent = (ok ? 'Верно. ' : 'Проверь ещё раз. ') + task.feedback[i];
    const hint = box.querySelector('details');
    hint.open = false;
    hint.hidden = ok;
    feedback.scrollIntoView({block:'nearest'});
  }));
  return box;
}

function guide(column, task) {
  const questions = task.steps.map(question);
  column.innerHTML = `<nav class="pw-steps" aria-label="Шаги решения">
    ${questions.map((_,i) => `<button type="button" aria-label="Шаг ${i+1}">${i+1}</button>`).join('')}
    </nav>
    <div class="pw-current"></div><button type="button" class="pw-forward">Дальше →</button>
    <p class="pw-progress" role="status"></p>
    <details class="pw-critique"><summary>Найди ошибку в рассуждении</summary>
      <p>${task.critique[0]}</p><p>${task.critique[1]}</p>
      <details><summary>Сверить своё объяснение</summary><p>${task.critique[2]}</p></details>
    </details>${model(task.solution)}`;
  const buttons = [...column.querySelectorAll('.pw-steps button')];
  const next = column.querySelector('.pw-forward');
  const seen = new Set();
  let active;
  function refresh() {
    const skipped = [], retry = [];
    questions.forEach((q,i) => {
      const attempted = q.querySelector('[aria-pressed=true]');
      const right = !!q.querySelector('.pw-right');
      const status = right ? 'верно' : attempted ? 'проверь ещё раз' :
        seen.has(i) && i !== active ? 'пропущен' : '';
      if (!right && attempted) retry.push(i+1);
      else if (status === 'пропущен') skipped.push(i+1);
      buttons[i].setAttribute('aria-label', 'Шаг ' + (i+1) + (status ? ', ' + status : ''));
      buttons[i].setAttribute('aria-current', i === active ? 'step' : 'false');
      buttons[i].classList.toggle('pw-done', right);
    });
    column.querySelector('.pw-progress').textContent = [
      retry.length ? 'Проверь шаги ' + retry.join(', ') + '.' : '',
      skipped.length ? 'Без ответа — ' + skipped.join(', ') + '.' : '',
      buttons.every(b => b.classList.contains('pw-done'))
        ? 'Ход решения собран. Запиши доказательство целиком, затем сверь его с образцом.' : ''
    ].filter(Boolean).join(' ');
    next.textContent = questions[active].querySelector('.pw-right') ? 'Следующий шаг →' : 'Пропустить шаг →';
  }
  function show(i, focus = true) {
    if (i > active) for (let j = active; j < i; j++) seen.add(j);
    active = i;
    seen.add(i);
    column.querySelector('.pw-current').replaceChildren(questions[i]);
    column.querySelectorAll('details').forEach(section => { section.open = false; });
    next.hidden = i === questions.length - 1;
    refresh();
    if (focus) {
      questions[i].querySelector('h3').focus({preventScroll:true});
      column.scrollIntoView({block:'start'});
    }
  }
  buttons.forEach((b,i) => b.addEventListener('click', () => show(i)));
  questions.forEach(q => q.addEventListener('click', event => {
    if (event.target.closest('button')) refresh();
  }));
  next.addEventListener('click', () => show(active + 1));
  show(0, false);
}

// Match exact rational values and the bounded intervals used in these exercises.
function intervalNotation(value) {
  // Accept exact square-root notation, without evaluating user expressions.
  return value.replaceAll('а','a').replace(/^(?:a∈|a=)(?=[[(])/,'')
    .replaceAll('<=','≤').replaceAll('>=','≥')
    .replace(/(?:sqrt|√)\s*\((\d+)\)/gi,'√$1')
    .replace(/√\s+(\d+)/g,'√$1').replace(/\s*\+\s*/g,'+')
    .replace(/√(\d+)\+(\d+)/g,'$2+√$1');
}

// Match exact rational values, fixed radical endpoints and finite sets.
function interval(value) {
  const s = intervalNotation(value);
  function endpoint(raw) {
    if (/^-?\d+\+√\d+$/.test(raw)) return raw;
    const x = rational(raw);
    return x && x[0]%x[1] === 0n ? String(x[0]/x[1]) : null;
  }
  function bounds(left,lo,hi,right) {
    const a = endpoint(lo), b = endpoint(hi);
    return a && b ? left+a+';'+b+right : null;
  }
  // A prefix is allowed for interval notation only. "a = 2 ≤ a < 4" isn't a range.
  let m = /^([[(])(.+)([)\]])$/.exec(s);
  if (m) {
    const parts = m[2].split(m[2].includes(';') ? ';' : ',');
    return parts.length === 2 ? bounds(m[1],parts[0],parts[1],m[3]) : null;
  }
  m = /^(.+)([<≤])a([<≤])(.+)$/.exec(s);
  if (m) return bounds(m[2]==='≤'?'[':'(',m[1],m[4],m[3]==='≤'?']':')');
  m = /^(.+)([>≥])a([>≥])(.+)$/.exec(s);
  if (m) return bounds(m[3]==='≥'?'[':'(',m[4],m[1],m[2]==='≥'?']':')');
  return null;
}

function rational(value) {
  const signed = value.replace(/^([+-])\s+/,'$1').replace(/\/([+-])\s+/,'/$1');
  const m = /^([+-]?\d+)(?:\/([+-]?\d+)|[.,](\d+))?$/.exec(signed);
  if (!m || (m[2] && BigInt(m[2]) === 0n)) return null;
  return [BigInt(m[1]+(m[3] || '')), BigInt(m[2] || 1) * 10n**BigInt(m[3]?.length || 0)];
}

function equalNumbers(x,y) {
  return x && y && x[0]*y[1] === y[0]*x[1];
}

function finiteSet(value) {
  let s = value.replace(/^[aа][∈=]/,'').trim();
  if (s.startsWith('{') && s.endsWith('}')) s = s.slice(1,-1);
  const pieces = s.split(';').flatMap(item => {
    const term = item.trim();
    const both = /^±\s*(\d+(?:[.,/]\d+)?)$/.exec(term);
    return both ? [rational('-'+both[1]),rational(both[1])] : [rational(term)];
  });
  if (pieces.some(x => !x)) return null;
  return pieces.filter((x,i) => pieces.findIndex(y => equalNumbers(x,y)) === i);
}

export function checkAnswer(task, raw) {
  const value = raw.trim().replace(/[−–]/g,'-').replaceAll('⁄','/').replace(/\s*([;,()\[\]<>≥≤=∈/])\s*/g,'$1');
  if (!value) return [false, 'Впиши свой ответ. Можно сначала решить задачу в тетради.'];
  const collection = task.answer.startsWith('{');
  const range = !!interval(task.answer);
  function scalar() {
    if (task.variable !== 'a') return rational(value);
    if (value.endsWith('}')) {
      const numbers = finiteSet(value);
      return numbers?.length === 1 ? numbers[0] : null;
    }
    return rational(value.replace(/^[aа]=/,''));
  }
  const x = collection ? finiteSet(value) : range ? interval(value) : scalar();
  function matches(key) {
    if (collection || key.startsWith('{')) {
      const y = finiteSet(key);
      const items = collection ? x : finiteSet(value);
      return items && y && items.length === y.length && items.every(a => y.some(b => equalNumbers(a,b)));
    }
    if (range) return x && x === interval(key);
    return equalNumbers(x,rational(key));
  }
  if (matches(task.answer)) return [true, 'Ответ совпал. Проверь по образцу, все ли переходы в твоём решении обоснованы.'];
  for (const [key,help] of Object.entries(task.mistakes)) {
    if (key === (range ? intervalNotation(value) : value) || matches(key)) return [false, help];
  }
  if (collection) return [false, !x ?
    'Перечисли отдельные значения через точку с запятой. Фигурные скобки можно опустить.' :
    'Подставь каждое значение в исходное уравнение и проверь, учтены ли все особые случаи. Значения разделяй точкой с запятой.'];
  if (!x && range && task.answer.includes('√')) return [false,
    'Введи точные границы промежутка или двойное неравенство. Корень можно записать как √5 или sqrt(5).'];
  if (!x) return [false, range ?
    'Запиши один промежуток, например [0; 3), или неравенство вида 0 ≤ a < 3.' :
    'Введи одно число или дробь со знаком / и ненулевым знаменателем.'];
  if (task.hint) return [false,task.hint];
  return [false, range ? 'Проверь обе границы по отдельности. Сколько решений получается на каждой из них?' :
    'Ответ пока не совпал. Проверь, какую величину нужно найти. Ниже можно открыть подсказку.'];
}

// A single optional calculation between the worked lesson and a complete written proof.
// Its input and feedback have no effect on the final answer or the proof checklist.
function checkpoint(section, step) {
  const box = document.createElement('div');
  box.innerHTML = `<p>${step.ask}</p>
    <form autocomplete="off">
      <label>${step.label}
        <input class="ym-disable-keys" type="text" maxlength="40" autocapitalize="off" spellcheck="false">
      </label>
      <button type="submit">Проверить шаг</button>
    </form>
    <div class="pw-step-result" role="status"></div>
    <details><summary>Как получить это число?</summary><p>${step.explanation}</p></details>
    <button type="button" class="pw-return">Продолжить своё решение</button>`;
  const form = box.querySelector('form');
  const field = form.querySelector('input');
  const status = box.querySelector('[role=status]');
  const why = box.querySelector('details');
  function clear() {
    status.textContent = '';
    status.classList.remove('pw-confirmed');
    why.open = why.hidden = false;
  }
  section.addEventListener('toggle', () => {
    if (section.open) section.append(box);
    else {
      why.open = false;
      box.remove();
    }
  });
  field.addEventListener('input',clear);
  form.addEventListener('submit',event => {
    event.preventDefault();
    const [ok,message] = checkAnswer(step,field.value);
    why.open = false;
    why.hidden = ok;
    status.classList.toggle('pw-confirmed',ok);
    status.textContent = ok ? 'Шаг верен. '+step.explanation : message;
    if (!ok) field.select();
    status.scrollIntoView({block:'nearest'});
  });
  box.querySelector('.pw-return').addEventListener('click', () => {
    section.open = false;
    section.closest('.pw-action').querySelector('textarea').focus();
  });
  return () => { field.value = ''; clear(); };
}

// These prompts contain parts of the answer. Attach them only after a match or a requested model.
function followUp(root, task) {
  const {diagnosis, checkpoint} = task;
  if (diagnosis) {
    const review = document.createElement('details');
    review.className = 'pw-notebook';
    review.innerHTML = `<summary>Где в решении пропущен довод?</summary>
      <p>Вымышленная запись. В какой строке впервые понадобился довод, которого не хватает?</p>
      <ol>${diagnosis.sample.map(line => `<li>${line}</li>`).join('')}</ol>
      <div class="pw-lines" role="group" aria-label="Первая спорная строка">
        ${diagnosis.sample.map((_,i) => `<button type="button" aria-label="Строка ${i+1}" aria-pressed="false">${i+1}</button>`).join('')}
      </div>
      <p class="pw-why" role="status"></p>
      <p><strong>${diagnosis.ask}</strong></p>
      <details><summary>Сверить объяснение и два возможных ответа</summary>
        ${paragraphs(diagnosis.explanation)}</details>`;
    const choices = [...review.querySelectorAll('.pw-lines button')];
    const message = review.querySelector('.pw-why');
    choices.forEach((button,index) => button.addEventListener('click', () => {
      choices.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
      const line = index+1;
      message.textContent = line === diagnosis.line
        ? 'Здесь и возник пропуск. Запиши, чем ты заменишь эту строку. Потом сверь свою правку с объяснением.'
        : line < diagnosis.line
          ? 'Посмотри дальше. Какой следующий вывод ещё не следует из условия и предыдущих строк?'
          : 'Вернись на несколько строк вверх. Где уже использован вывод, который ещё нужно доказать?';
      message.scrollIntoView({block:'nearest'});
    }));
    root.append(review);
  }
  if (checkpoint) {
    const practice = document.createElement('details');
    practice.className = 'pw-extension';
    practice.innerHTML = `<summary>${task.checkpointTitle}</summary>
      <p>Сначала объясни свой выбор. Это отдельная проверка рассуждения.</p>`;
    practice.addEventListener('toggle', () => {
      if (practice.open && !practice.querySelector('.pw-question'))
        practice.append(...checkpoint.map(question));
    });
    root.append(practice);
  }
}

function written(screen, task, data, stage, n, url, method, signal) {
  const column = screen.querySelector('.pw-action');
  const isBridge = stage === 'bridge';
  const short = stage === 'quick';
  const notebook = `<textarea rows="3" class="ym-disable-keys" spellcheck="false"
      aria-label="Черновик решения" placeholder="Моё рассуждение"></textarea>
    <div class="pq-save"><button type="button">Сохранять в этой вкладке</button>
      <small role="status">Без сохранения запись исчезнет при перезагрузке.</small></div>`;
  const answer = `<label>${task.label}
    <input class="ym-disable-keys" type="text" maxlength="40" autocapitalize="off" spellcheck="false">
    </label>`;
  column.innerHTML = `<h3>${short ? 'Шаг и ответ' : 'Запиши решение всех пунктов'}</h3>
    <p class="pq-explain">${short ? 'Обоснуй оба ответа в тетради или в черновике. Сайт проверит только значения.' :
      'Пиши в тетради или здесь. Сайт проверяет только итог.'}</p>
    <form class="ym-hide-content" autocomplete="off">
      ${short ? quickFields(task,n) + '<details class="pq-note"><summary>Черновик и сохранение</summary>' + notebook + '</details>' :
        notebook + answer}
      <button type="submit" class="pw-primary">${short ? 'Проверить шаг и ответ' : 'Проверить ответ'}</button>
    </form>
    <div class="pw-feedback" role="status"></div>
    <div class="pw-follow"></div>
    <details class="pw-first ym-hide-content" hidden><summary>Сравнить с первой записью</summary>
      <p class="pw-before"></p><p class="pw-draft"></p>
    </details>
    <details class="pw-prompt"><summary>Один вопрос без подсказки</summary>
      <p>${task.prompt}</p>
    </details>
    ${task.calculation ? '<details class="pw-checkpoint"><summary>Проверить один шаг</summary></details>' : ''}
    <div class="pw-hints">${task.hints.map((hint,i) =>
      `<details class="pw-tip"><summary>Подсказка ${i+1}</summary><p>${hint}</p></details>`).join('')}</div>
    <p class="pw-assisted" role="status"></p>
    ${isBridge || short ? '' : `<details class="pw-signal"><summary>Как узнать метод по условию?</summary>
      <p>${signal}</p><a data-practice href="${url('steps')}">Вспомнить метод по шагам →</a>
    </details>`}
    ${model(task.solution)}
    ${short || method ? '' : `<a class="pq-after" data-practice href="${url('quick')}" hidden>Попробовать короткую задачу с другим условием →</a>`}
    <details class="pw-check"><summary>Проверить своё доказательство</summary>
      <p>Сравни с образцом или объясни свой способ учителю. Отметь то, что можешь обосновать.</p>
      ${task.checklist.map(item => `<label><input type="checkbox">${item}</label>`).join('')}
      <p class="pw-review" role="status"></p>
    </details>
    <button class="pw-retry" type="button">Закрыть помощь и ввести ответ заново</button>`;
  const lab = screen.querySelector('.pw-lab');
  if (isBridge) data.mountBridge(lab.querySelector('.pw-pad'));
  if (short) {
    const pad = lab.querySelector('.pw-pad');
    if (n === 19) compareSets(pad);
    else if (n === 18) moveBoundary(pad);
    else mountGeometry(pad,n);
  }
  const solution = column.querySelector('.pw-model');
  if (stage === 'again' && data.mountContrast) {
    const compare = document.createElement('div');
    compare.className = 'at-pad pw-pad pw-contrast pw-answer-picture';
    solution.addEventListener('toggle', () => {
      if (solution.open) {
        solution.append(compare);
        if (!compare.childElementCount) data.mountContrast(compare);
      } else compare.remove();
    });
  }
  if (short) {
    const figure = document.createElement('div');
    figure.className = 'at-pad pw-pad';
    figure.innerHTML = quickDiagram(n,true);
    solution.querySelector('summary').after(figure);
  }
  const form = column.querySelector('form');
  const exercise = short && bindQuick(form,task,checkAnswer);
  const input = form.querySelector('input');
  const fields = [...form.querySelectorAll('input, textarea')];
  const feedback = column.querySelector('.pw-feedback');
  const tips = [...column.querySelectorAll('.pw-tip')];
  const assisted = column.querySelector('.pw-assisted');
  const checkboxes = [...column.querySelectorAll('[type=checkbox]')];
  const review = column.querySelector('.pw-review');
  const used = new Set();
  const step = column.querySelector('.pw-checkpoint');
  const clearStep = step && checkpoint(step,task.calculation);
  const first = column.querySelector('.pw-first');
  const draft = form.querySelector('textarea');
  const follow = column.querySelector('.pw-follow');
  function preserveFirst() {
    const record = short ? exercise.summary() : input.value.trim() && 'Итог — ' + input.value;
    if (!first.hidden || !(draft.value.trim() || record)) return;
    first.querySelector('.pw-before').textContent = used.size
      ? 'До записи ты уже открывал помощь — ' + [...used].join(', ') + '.'
      : 'До этой записи помощь на этом этапе не открывалась.';
    first.querySelector('.pw-draft').textContent = [draft.value, record]
      .filter(Boolean).join('\n');
    first.hidden = false;
  }
  function offerPractice() {
    if (short) return;
    if (!method) column.querySelector('.pq-after').hidden = false;
    if (!follow.childElementCount) followUp(follow, task);
  }
  function clearReview() {
    checkboxes.forEach(b => { b.checked = false; });
    review.textContent = '';
  }
  checkboxes.forEach(b => b.addEventListener('change', () => {
    review.textContent = checkboxes.every(c => c.checked)
      ? 'Самопроверка завершена. Закрой образец и объясни самый трудный переход своими словами.'
      : 'Вернись к пропущенным пунктам и дополни решение.';
  }));
  function noteHelp(label) {
    preserveFirst();
    used.add(label);
    updateHelp();
    save();
  }
  function updateHelp() {
    assisted.textContent = used.size ? 'Помощь на этом этапе — ' + [...used].join(', ') + '.' : '';
    if (!short && !method && used.size) column.querySelector('.pq-after').hidden = false;
  }
  // A second answer may close a hint in the same turn. Native toggle events
  // coalesce, but the insertion of the open attribute is still recorded.
  const labels = new Map([
    [column.querySelector('.pw-prompt'), 'вопрос без подсказки'],
    ...tips.map(tip => [tip, 'подсказки']),
    [solution, 'разбор решения'],
    [column.querySelector('.pw-check'), 'вопросы для самопроверки']
  ]);
  if (step) labels.set(step, 'проверка шага');
  if (!short && !isBridge) labels.set(column.querySelector('.pw-signal'), 'выбор метода');
  if (lab) labels.set(lab, 'опыт');
  const extensionTip = 'подсказка к дополнительному вопросу';
  const sample = 'разбор чужой записи';
  const feedbackTip = 'разбор ошибки';
  const allowed = new Set([...labels.values(), feedbackTip]);
  if (task.checkpoint) allowed.add(extensionTip);
  if (task.diagnosis) allowed.add(sample);
  const savedParts = [...fields, first.querySelector('.pw-before'), first.querySelector('.pw-draft')];
  // One condition has the same draft in both views. Preserve pre-existing
  // keys for the original lessons, and isolate each additional method.
  const key = [n,method,stage].filter(Boolean).join(':');
  const save = mountDraft(form, key, () => ({
    text:savedParts.map(el => el.value ?? el.textContent),
    cards:short ? exercise.selected() : [], help:[...used]
  }), ({text,cards,help}) => {
    if (!Array.isArray(text) || text.length !== savedParts.length ||
        !text.every((v,i) => typeof v === 'string' && (!savedParts[i].matches('input') || v.length <= 40)) ||
        !Array.isArray(cards) || new Set(cards).size !== cards.length ||
        (cards.length && (!task.choices || !cards.every(v => v === 0 || task.choices.includes(v)))) ||
        (cards.includes(0) && cards.length !== 1) ||
        !Array.isArray(help) || !help.every(v => allowed.has(v))) throw new Error('Invalid draft');
    savedParts.forEach((el,i) => {
      if (el.matches('textarea,input')) el.value = text[i];
      else el.textContent = text[i];
    });
    first.hidden = !first.querySelector('.pw-draft').textContent;
    if (short) {
      exercise.restore(cards);
      form.querySelector('.pq-note').open = true;
    }
    help.forEach(v => used.add(v));
    updateHelp();
  });
  const openings = new MutationObserver(records => {
    for (const {target, oldValue} of records) {
      if (oldValue !== null || !target.matches('details')) continue;
      if (labels.has(target)) noteHelp(labels.get(target));
      else if (target.matches('.pw-extension .pw-tip')) noteHelp(extensionTip);
      else if (target.matches('.pw-notebook details')) noteHelp(sample);
      if (target === solution && solution.open) offerPractice();
    }
  });
  openings.observe(screen, {subtree:true, attributeFilter:['open'], attributeOldValue:true});
  form.addEventListener('submit', event => {
    event.preventDefault();
    const hasEntry = short ? exercise.summary() : input.value.trim();
    if (hasEntry) preserveFirst();
    const [ok, message] = short ? exercise.verify() : checkAnswer(task, input.value);
    if (ok) offerPractice();
    if (!ok && hasEntry) noteHelp(feedbackTip);
    else save();
    feedback.classList.toggle('pw-right', ok);
    feedback.textContent = message + (ok && used.size
      ? ' До этой проверки была помощь. Сравни с первой записью.' : '');
    if (!ok && !short) input.select();
    feedback.scrollIntoView({block:'nearest'});
  });
  draft.addEventListener('input', () => {
    if (!short) {
      feedback.textContent = '';
      feedback.classList.remove('pw-right');
    }
    clearReview();
  });
  form.addEventListener('input', event => {
    if (event.target === draft) return;
    feedback.textContent = '';
    feedback.classList.remove('pw-right');
    if (!solution.open) follow.replaceChildren();
    clearReview();
  });
  column.querySelector('.pw-retry').addEventListener('click', () => {
    screen.querySelectorAll('details').forEach(d => { d.open = false; });
    follow.replaceChildren();
    clearStep?.();
    if (short) exercise.clear();
    else input.value = '';
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  });
}

export function createWorkshop(data, n, url, course, firstSignal, method) {
  const {lesson} = data;
  const stages = lessonStages(n,method);
  const newMethod = n === 17 && !method;
  const root = document.createElement('div');
  root.innerHTML = `<header class="pw-head">
      <a data-practice href="${url()}">← К заданию № ${n}</a>
      ${method ? '<span>Авторские задачи</span>' :
        `<a data-practice class="pq-link" href="${url('quick')}">Короткая задача →</a>`}
    </header>
    <h2 tabindex="-1">${lesson.title}</h2>
    <button type="button" class="pw-plan" aria-expanded="false" aria-controls="pw-goal-${n} pw-stages-${n}">
      <span>Опыт · 1 из ${stages.length}</span><span>Этапы занятия</span>
    </button>
    <p class="pw-goal" id="pw-goal-${n}">${lesson.goal}</p>
    <nav class="pw-stages" id="pw-stages-${n}" aria-label="Этапы занятия">
      ${stages.map(([id,label],i) =>
        `<a data-practice href="${url(id)}"><span>${i+1}</span> ${label}</a>`).join('')}
    </nav>
    <div class="pw-body"></div>
    <small class="pq-credit">Профильный ЕГЭ · Авторские задачи MathExam</small>
    <nav class="pw-links" aria-label="Продолжить в курсе">
      <h3>Ещё задачи № ${n}</h3>
      ${lesson.links.map(link => `<a href="${link.href}">${link.label} →</a>`).join('')}
      <a href="${course}">Все темы номера →</a>
    </nav>`;
  const tabs = [...root.querySelectorAll('.pw-stages a')];
  const body = root.querySelector('.pw-body');
  const screens = new Map();
  function build(stage,problem) {
    const screen = document.createElement('div');
    screen.dataset.stage = stage;
    const key = {try:'experiment', steps:'guided', solve:'independent', bridge:'bridge', again:'transfer'}[stage];
    const short = stage === 'quick';
    const task = short ? quick[n] : problem || lesson[key];
    const isLab = stage === 'try';
    const pictureFor = show => problem ? problem.diagram?.(show) : data.diagram?.(key,show);
    const drawing = short ? quickDiagram(n) : isLab ? '' : pictureFor(false);
    const next = {
      try:['steps','Разобрать задачу по шагам'],
      steps:['solve','Решить задачу самостоятельно'],
      solve:lesson.bridge ? ['bridge','Перейти к задаче «' + lesson.bridge.title + '»'] :
        ['again',newMethod ? 'Изучить новый приём' : 'Открыть задачу для повторения'],
      bridge:['again','Открыть задачу для повторения'],
      again:['try','Вернуться к опыту']
    }[stage];
    const labLabel = short ? {19:'Сравнить два набора',18:'Подвигать границу',14:'Проверить на чертеже',17:'Проверить на чертеже'}[n] :
      stage === 'bridge' ? task.labLabel : '';
    const title = isLab ? 'Проведи опыт' : stage === 'bridge' ? task.title :
      stage !== 'again' ? 'Условие' : newMethod ? 'Новый приём. Сечение через точку O' : 'Задача для повторения';
    const note = stage === 'solve' && lesson.bridge ? (n === 19
      ? 'В следующей задаче у числа может быть два запрещённых соседа. Как изменится доказательство?'
      : 'В следующей задаче уровень фиксирован. Где в новом условии появился параметр?') :
      stage === 'solve' && newMethod ? 'Дальше пригодится подобие. Предстоит сравнить отрезки, а для площадей будет отдельная проверка.' :
      stage === 'solve' || stage === 'bridge' ? 'Вернись через три дня. Сначала попробуй без подсказок и отметь, видел ли ты эту задачу раньше.' : '';
    screen.innerHTML = `<div class="pw-columns">
        <div class="pw-source">
          ${short ? '<p class="pq-kicker">№ ' + n + ' · Короткая задача</p>' : '<h3>' + title + '</h3>'}
          ${isLab ? `<p>${task.intro}</p>` : paragraphs(task.problem)}
          ${drawing || isLab ? `<div class="at-pad pw-pad">${drawing}</div>` : ''}
          ${labLabel ? `<details class="pw-lab"><summary>${labLabel}</summary>
            <div class="at-pad pw-pad"></div></details>` : ''}
          ${task.recall ? `<details class="pw-recall"><summary>${task.recall[0]}</summary>${paragraphs(task.recall.slice(1))}</details>` : ''}
        </div>
        ${drawing && (n === 14 || n === 17) ? `<div class="pw-print-picture">${drawing}</div>` : ''}
        <div class="pw-action"></div>
      </div>
      ${next ? `<div class="pw-bottom">
        ${note ? '<p>' + note + '</p>' : ''}
        <a data-practice class="pw-primary" href="${url(next[0])}">${next[1]} →</a>
      </div>` : ''}`;
    const column = screen.querySelector('.pw-action');
    if (isLab) {
      const pad = screen.querySelector('.pw-pad');
      data.mountExperiment(pad);
      if (n === 14 || n === 17) {
        // Geometry labs keep their drawing in the first slot as the controls change.
        const instruction = screen.querySelector('.pw-source > p');
        instruction.className = 'pw-observe';
        pad.firstElementChild.after(instruction);
      }
      column.append(question(task), screen.querySelector('.pw-bottom'));
    } else if (stage === 'steps') guide(column, task);
    else written(screen, task, data, stage, n, url, method, task.signal || lesson.signal || firstSignal);
    if (!isLab && !short) {
      if (drawing && (n === 14 || n === 17)) {
        screen.querySelector('.pw-source h3').after(screen.querySelector('.pw-pad'));
      }
      addReference(screen,task);
    }
    if (drawing && !problem && !short) data.bindDiagram?.(screen, key);
    if (drawing && problem) {
      const model = column.querySelector('.pw-model');
      model.addEventListener('toggle', () => {
        screen.querySelector('.pw-source .pw-pad').innerHTML = pictureFor(model.open);
      });
    }
    // Some diagrams (the root counts in particular) already contain the answer.
    // Put these next to the proof only, including when studying on a narrow screen.
    if (!short && !isLab && !drawing && !(stage === 'again' && data.mountContrast)) {
      const picture = pictureFor(true);
      if (picture) {
        const proof = column.querySelector('.pw-model');
        const pad = document.createElement('div');
        pad.className = 'at-pad pw-pad pw-answer-picture';
        pad.innerHTML = picture;
        proof.addEventListener('toggle', () => {
          if (proof.open) proof.querySelector('summary').after(pad);
          else pad.remove();
        });
      }
    }
    return screen;
  }
  const menu = root.querySelector('.pw-stages');
  const plan = root.querySelector('.pw-plan');
  plan.addEventListener('click', () => {
    plan.setAttribute('aria-expanded', String(plan.getAttribute('aria-expanded') !== 'true'));
  });
  const link = root.querySelector('.pq-link');
  // Keep the focused stage reachable when rotating a phone or zooming a page.
  matchMedia('screen and (max-width:760px)').addEventListener('change', ({matches}) => {
    if (!root.isConnected || !root.classList.contains('pw-experiment')) return;
    if (matches && menu.contains(document.activeElement)) plan.setAttribute('aria-expanded', 'true');
    if (!matches && document.activeElement === plan) tabs[0].focus();
  });
  let previous = 'try';
  function show(stage,problem) {
    const short = stage === 'quick';
    root.classList.toggle('pw-experiment', stage === 'try');
    plan.setAttribute('aria-expanded', 'false');
    if (link) {
      if (!short && !problem) previous = stage;
      link.href = url(short ? previous : 'quick');
      link.textContent = short ? 'К занятию →' : 'Короткая задача →';
      root.querySelector('h2').textContent = short ? quick[n].title : lesson.title;
      if (short) body.after(menu);
      else body.before(menu);
    }
    if (!screens.has(stage)) screens.set(stage, build(stage,problem));
    tabs.forEach((tab,i) => tab.setAttribute('aria-current', stages[i][0] === stage ? 'step' : 'false'));
    const screen = screens.get(stage);
    // A condition can be reached through either navigation. Preserve the draft,
    // but reset the diagram before mounting, without waiting for a toggle event.
    if (['solve','bridge','again','challenge'].includes(stage)) {
      screen.querySelectorAll('details[open]').forEach(d => { d.open = false; });
      const original = screen.querySelector('.pw-print-picture');
      if (original) screen.querySelector('.pw-source .pw-pad').innerHTML = original.innerHTML;
      screen.querySelectorAll('.pw-answer-picture,.pw-contrast').forEach(el => el.remove());
    }
    body.replaceChildren(screen);
  }
  return {root, show, has:stage => screens.has(stage)};
}
