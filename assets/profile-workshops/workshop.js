import {quick, quickDiagram, mountGeometry} from './quick-data.js';
import {quickFields, bindQuick, compareSets, moveBoundary} from './quick-form.js?v=20261231-studio';
import {mountDraft} from './draft.js';

// The only HTML interpolated here comes from the author modules. Learner text is copied only via textContent.
const paragraphs = lines => lines.map(s => `<p>${s}</p>`).join('');
const model = lines => `<details class="pw-model"><summary>Сравнить с полным решением</summary>
  ${paragraphs(lines)}</details>`;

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
  return value.replaceAll('а','a').replace(/^a∈(?=[[(])/,'')
    .replaceAll('<=','≤').replaceAll('>=','≥');
}

// Normalize a complete numeric token, never a suffix after a parenthesis.
function integerToken(value) {
  const m = /^([+-]?)\s*(\d+)(?:[.,]0+)?$/.exec(value);
  return m && String(BigInt(m[1]+m[2]));
}

function endpoint(value) {
  const integer = integerToken(value);
  if (integer !== null) return integer;
  const terms = value.replace(/^\+\s*/, '').split(/\s*\+\s*/);
  if (terms.length !== 2) return null;
  if (/^(?:sqrt|√)/i.test(terms[0])) terms.reverse();
  const k = integerToken(terms[0]);
  const root = /^(?:√\s*(\d+(?:[.,]0+)?)|(?:sqrt|√)\((\d+(?:[.,]0+)?)\))$/i.exec(terms[1]);
  return k !== null && root ? k+'+√'+integerToken(root[1]||root[2]) : null;
}

function bracketed(text, parseBound=endpoint) {
  if (!/^[[(]/.test(text) || !/[)\]]$/.test(text)) return null;
  const body = text.slice(1,-1);
  // Without a semicolon, only one comma is unambiguous and it separates the ends.
  const bounds = body.split(body.includes(';') ? ';' : ',');
  if (bounds.length !== 2) return null;
  const [lo,hi] = bounds.map(v => parseBound(v));
  if (lo === null || hi === null) return null;
  return {left:text[0],lo,hi,right:text.at(-1)};
}

// The two transfer cards allow a second interval. Compare the actual union,
// including overlaps and singletons, without rounding a fractional split point.
function rationalBound(value) {
  const pair = rational(value);
  if (!pair) return null;
  const [p,q] = pair;
  return q < 0n ? [-p,-q] : pair;
}
const cmp = ([a,b],[c,d]) => a*d-c*b;
const spell = ([p,q]) => p%q === 0n ? String(p/q) : p+'/'+q;
function intervalUnion(text) {
  const pieces = text.split('∪');
  if (pieces.length !== 2) return null;
  let [a,b] = pieces.map(s => bracketed(s,rationalBound));
  for (const p of [a,b]) {
    if (!p || cmp(p.lo,p.hi)>0n) return null;
    if (cmp(p.lo,p.hi)===0n && (p.left!=='[' || p.right!==']')) return null;
  }
  if (cmp(a.lo,b.lo)>0n || (cmp(a.lo,b.lo)===0n && b.left==='[')) [a,b] = [b,a];
  const gap = cmp(b.lo,a.hi);
  if (gap>0n || (gap===0n && a.right===')' && b.left==='(')) return null;
  const end = cmp(a.hi,b.hi);
  const last = end>0n || (end===0n && a.right===']') ? a : b;
  return a.left+spell(a.lo)+';'+spell(last.hi)+last.right;
}

function interval(value,allowUnion=false) {
  const s = intervalNotation(value);
  if (allowUnion && s.includes('∪')) return intervalUnion(s);
  const parseBound = allowUnion ? value => {
    const fraction = rationalBound(value);
    return fraction ? spell(fraction) : endpoint(value);
  } : endpoint;
  const p = bracketed(s,parseBound);
  if (p) return p.left+p.lo+';'+p.hi+p.right;
  const m = /^([^<>≤≥]+)([<≤>≥])a([<≤>≥])([^<>≤≥]+)$/.exec(s);
  if (!m) return null;
  const a = parseBound(m[1]), b = parseBound(m[4]);
  if (a === null || b === null) return null;
  if ('<≤'.includes(m[2]) && '<≤'.includes(m[3]))
    return (m[2]==='≤'?'[':'(')+a+';'+b+(m[3]==='≤'?']':')');
  if ('>≥'.includes(m[2]) && '>≥'.includes(m[3]))
    return (m[3]==='≥'?'[':'(')+b+';'+a+(m[2]==='≥'?']':')');
  return null;
}

function rational(value) {
  if (value.includes('/')) {
    const terms = value.split('/');
    if (terms.length !== 2) return null;
    const [p,q] = terms.map(integerToken);
    return p === null || q === null || q === '0' ? null : [BigInt(p),BigInt(q)];
  }
  const m = /^([+-]?)\s*(\d+)(?:[.,](\d+))?$/.exec(value);
  if (!m) return null;
  return [BigInt(m[1]+m[2]+(m[3] || '')), 10n**BigInt(m[3]?.length || 0)];
}

export function checkAnswer(task, raw) {
  const value = raw.trim().replaceAll('⩽','≤').replaceAll('⩾','≥').replaceAll('−','-').replaceAll('⁄','/').replace(/\s*([;,()\[\]<>≥≤=∈/])\s*/g,'$1');
  if (!value) return [false, 'Впиши свой ответ. Можно сначала решить задачу в тетради.'];
  if (task.code === 'К-72' && /^(?:нет|невозможно|нельзя|не существует)[.!]?$/iu.test(value)) return [false, task.mistakes['нет']];
  const range = !!interval(task.answer);
  if (range && /^[aа]=(?=[[(])/.test(value)) return [false,
    'Параметр a — число, а промежуток — множество. Напиши a ∈ перед промежутком или оставь только промежуток. Затем проверь границы.'];
  const allowUnion = task.code === 'К-71' || task.code === 'К-39';
  const numeric = task === quick[17].step ? value.replace(/\s*[:∶]\s*/g,'/') : value;
  const x = range ? interval(value,allowUnion) : rational(numeric);
  function matches(key) {
    if (range) return x && x === interval(key);
    const y = rational(key);
    return x && y && x[0]*y[1] === y[0]*x[1];
  }
  if (matches(task.answer)) return [true, 'Ответ совпал. Проверь по образцу, все ли переходы в твоём решении обоснованы.'];
  for (const [key,help] of Object.entries(task.mistakes)) {
    if (key === (range ? intervalNotation(value) : value) || matches(key)) return [false, help];
  }
  if (!x && allowUnion && value.includes('∪')) return [false,
    'Проверь запись обоих промежутков. Не потерялась ли точка или целый промежуток между ними?'];
  if (!x && range && task.answer.includes('√')) return [false,
    'Введи точные границы промежутка или двойное неравенство. Корень можно записать как √5 или sqrt(5).'];
  if (!x && task.code === 'К-72') return [false, 'Если построение возможно, введи площадь основания. Если невозможно, напиши «нет».'];
  if (!x) return [false, range ?
    'Запиши один промежуток, например [0; 3), или неравенство вида 0 ≤ a < 3.' :
    'Введи одно число или дробь со знаком / и ненулевым знаменателем.'];
  if (task.guidance) return [false, task.guidance];
  return [false, range ? 'Проверь обе границы по отдельности. Сколько решений получается на каждой из них?' :
    'Ответ пока не совпал. Проверь, какую величину нужно найти. Ниже можно открыть подсказку.'];
}
// These prompts contain parts of the answer. Attach them only after a match or a requested model.
function followUp(root, task) {
  const {diagnosis, checkpoint} = task;
  if (diagnosis) {
    const review = document.createElement('details');
    review.className = 'pw-notebook';
    review.innerHTML = `<summary>Где в решении пропущен довод?</summary>
      <p>Вымышленная запись. Найди первую спорную строку.</p>
      <ol>${diagnosis.sample.map(line => `<li>${line}</li>`).join('')}</ol>
      <p><strong>${diagnosis.ask}</strong></p>
      <details><summary>Сверить объяснение и два возможных ответа</summary>
        ${paragraphs(diagnosis.explanation)}</details>`;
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

function written(screen, task, data, stage, n, url, draftScope) {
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
    <div class="pw-hints">${task.hints.map((hint,i) =>
      `<details class="pw-tip"><summary>Подсказка ${i+1}</summary><p>${hint}</p></details>`).join('')}</div>
    <p class="pw-assisted" role="status"></p>
    ${model(task.solution)}
    ${short ? '' : `<a class="pq-after" data-practice href="${url('quick')}" hidden>Попробовать короткую задачу с другим условием →</a>`}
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
    compare.className = 'at-pad pw-pad pw-contrast';
    solution.append(compare);
    data.mountContrast(compare);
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
  const first = column.querySelector('.pw-first');
  const draft = form.querySelector('textarea');
  const follow = column.querySelector('.pw-follow');
  function preserveFirst() {
    const record = short ? exercise.summary() : input.value.trim() && 'Итог — ' + input.value;
    if (!first.hidden || !(draft.value.trim() || record)) return;
    first.querySelector('.pw-before').textContent = used.size
      ? 'До записи ты уже открывал помощь — ' + [...used].join(', ') + '.'
      : draftScope ? 'На этой странице до записи помощь не открывалась.'
      : 'До этой записи помощь на этом этапе не открывалась.';
    first.querySelector('.pw-draft').textContent = [draft.value, record]
      .filter(Boolean).join('\n');
    first.hidden = false;
  }
  // A student may choose to keep the draft before submitting a final answer.
  if (draftScope) screen.addEventListener('studio-snapshot', event => {
    preserveFirst();
    if (event.detail && short) event.detail.summary = exercise.summary();
    save();
  });
  function offerPractice() {
    if (short) return;
    column.querySelector('.pq-after').hidden = false;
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
    if (!short && used.size) column.querySelector('.pq-after').hidden = false;
  }
  // A second answer may close a hint in the same turn. Native toggle events
  // coalesce, but the insertion of the open attribute is still recorded.
  const labels = new Map([
    [column.querySelector('.pw-prompt'), 'вопрос без подсказки'],
    ...tips.map(tip => [tip, 'подсказки']),
    [solution, 'разбор решения'],
    [column.querySelector('.pw-check'), 'вопросы для самопроверки']
  ]);
  if (lab) labels.set(lab, 'опыт');
  const extensionTip = 'подсказка к дополнительному вопросу';
  const sample = 'разбор чужой записи';
  const feedbackTip = 'разбор ошибки';
  const allowed = new Set([...labels.values(), feedbackTip]);
  if (task.checkpoint) allowed.add(extensionTip);
  if (task.diagnosis) allowed.add(sample);
  const savedParts = [...fields, first.querySelector('.pw-before'), first.querySelector('.pw-draft')];
  const save = mountDraft(form, draftScope + n + ':' + stage, () => ({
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
    if (!ok && hasEntry && (!short || input.value.trim())) noteHelp(feedbackTip);
    else save();
    feedback.classList.toggle('pw-right', ok);
    feedback.textContent = message + (ok && used.size
      ? ' До этой проверки была помощь. Сравни с первой записью.' : '');
    if (!ok && !short) input.select();
    feedback.scrollIntoView({block:'nearest'});
  });
  draft.addEventListener('input', clearReview);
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
    if (short) exercise.clear();
    else input.value = '';
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  });
}

export function createWorkshop(data, n, url, course, draftScope = '') {
  const {lesson} = data;
  const newMethod = n === 17;
  const stages = [['try','Опыт'], ['steps','По шагам'], ['solve','Самостоятельно']];
  if (lesson.bridge) stages.push(['bridge', n === 19 ? 'Две суммы' : 'Граница']);
  stages.push(['again', newMethod ? 'Новый приём' : 'Повторение']);
  const root = document.createElement('div');
  root.innerHTML = `<header class="pw-head">
      <a data-practice href="${url()}">← К заданию № ${n}</a>
      <a data-practice class="pq-link" href="${url('quick')}">Короткая задача →</a>
    </header>
    <h2 tabindex="-1">${lesson.title}</h2>
    <button type="button" class="pw-plan" aria-expanded="false" aria-controls="pw-goal-${n} pw-stages-${n} pw-pair-${n}">
      <span>Опыт · 1 из ${stages.length}</span><span>Этапы и А/Б</span>
    </button>
    <p class="pw-goal" id="pw-goal-${n}">${lesson.goal}</p>
    <nav class="pw-stages" id="pw-stages-${n}" aria-label="Этапы занятия">
      ${stages.map(([id,label],i) =>
        `<a data-practice href="${url(id)}"><span>${i+1}</span> ${label}</a>`).join('')}
    </nav>
    <div class="pw-body"></div>
    <nav class="ab-entry" id="pw-pair-${n}" aria-label="Практикум А и Б">
      <div><strong>Практикум А и Б</strong>
        <small>${{19:'От суммы к разности',18:'Два корня или один?',14:'Та же диагональ, другая грань',17:'От одной площади ко всей трапеции'}[n]}</small>
      </div>
      <a data-practice href="${url('pair-a')}" aria-label="Практикум № ${n}, вариант А">Вариант А</a>
      <a data-practice href="${url('pair-b')}" aria-label="Практикум № ${n}, вариант Б">Вариант Б</a>
    </nav>
    <small class="pq-credit">Профильный ЕГЭ · Авторские задачи MathExam</small>
    <nav class="pw-links" aria-label="Продолжить в курсе">
      <h3>Ещё задачи № ${n}</h3>
      ${lesson.links.map(link => `<a href="${link.href}">${link.label} →</a>`).join('')}
      <a href="${course}">Все темы номера →</a>
    </nav>`;
  const tabs = [...root.querySelectorAll('.pw-stages a')];
  const body = root.querySelector('.pw-body');
  const screens = new Map();
  function build(stage) {
    const screen = document.createElement('div');
    screen.dataset.stage = stage;
    const key = {try:'experiment', steps:'guided', solve:'independent', bridge:'bridge', again:'transfer'}[stage];
    const short = stage === 'quick';
    const task = short ? quick[n] : lesson[key];
    const isLab = stage === 'try';
    const drawing = short ? quickDiagram(n) : isLab ? '' : data.diagram?.(key);
    const next = {
      try:['steps','Разобрать задачу по шагам'],
      steps:['solve','Решить новую задачу'],
      solve:lesson.bridge ? ['bridge','Перейти к задаче «' + lesson.bridge.title + '»'] :
        ['again',newMethod ? 'Изучить новый приём' : 'Открыть задачу для повторения'],
      bridge:['again','Открыть задачу для повторения'],
      again:['try','Вернуться к опыту'],
      quick:['try','Вернуться к опыту']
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
        <div class="pw-action"></div>
      </div>
      <div class="pw-bottom" ${short ? 'hidden' : ''}>
        ${note ? '<p>' + note + '</p>' : ''}
        <a data-practice class="pw-primary" href="${url(next[0])}">${next[1]} →</a>
      </div>`;
    const column = screen.querySelector('.pw-action');
    if (isLab) {
      data.mountExperiment(screen.querySelector('.pw-pad'));
      column.append(question(task), screen.querySelector('.pw-bottom'));
    } else if (stage === 'steps') guide(column, task);
    else written(screen, task, data, stage, n, url, draftScope);
    if (drawing && !short) data.bindDiagram?.(screen, key);
    return screen;
  }
  const menu = root.querySelector('.pw-stages');
  const plan = root.querySelector('.pw-plan');
  const pair = root.querySelector('.ab-entry');
  const compact = matchMedia('screen and (max-width:760px)');
  function placePair() {
    const collapsed = compact.matches && root.classList.contains('pw-experiment') &&
      plan.getAttribute('aria-expanded') !== 'true';
    // Never detach a focused link when the viewport changes.
    if (pair.contains(document.activeElement)) return;
    if (collapsed || !root.classList.contains('pw-experiment')) body.after(pair);
    else menu.after(pair);
  }
  plan.addEventListener('click', () => {
    plan.setAttribute('aria-expanded', String(plan.getAttribute('aria-expanded') !== 'true'));
    placePair();
  });
  const link = root.querySelector('.pq-link');
  // Keep the focused stage reachable when rotating a phone or zooming a page.
  compact.addEventListener('change', ({matches}) => {
    if (!root.classList.contains('pw-experiment')) return;
    if (matches && (menu.contains(document.activeElement) || pair.contains(document.activeElement))) plan.setAttribute('aria-expanded', 'true');
    if (!matches && document.activeElement === plan) tabs[0].focus();
    placePair();
  });
  let previous = 'try';
  function show(stage) {
    const short = stage === 'quick';
    root.classList.toggle('pw-experiment', stage === 'try');
    plan.setAttribute('aria-expanded', 'false');
    if (!short) previous = stage;
    link.href = url(short ? previous : 'quick');
    link.textContent = short ? 'К занятию →' : 'Короткая задача →';
    root.querySelector(':scope > :is(h1,h2)').textContent = short ? quick[n].title : lesson.title;
    root.querySelector('.pw-goal').hidden = short;
    if (short) body.after(menu);
    else body.before(menu);
    placePair();
    if (!screens.has(stage)) screens.set(stage, build(stage));
    tabs.forEach((tab,i) => tab.setAttribute('aria-current', stages[i][0] === stage ? 'step' : 'false'));
    body.replaceChildren(screens.get(stage));
    return short ? 'Короткая задача' : stages.find(([id]) => id === stage)[1];
  }
  return {root, show};
}
