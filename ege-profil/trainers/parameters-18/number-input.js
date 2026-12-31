/* A decimal or a quotient of two decimals. Keep the written digits until the
   fraction is reduced: even 1.00000000000000001 must not pass for 1. */
function parameterFraction(value) {
  const text = String(value == null ? '' : value).trim().replace(/−/g, '-').replace(/,/g, '.');
  if (!text) return null;
  if (text.length > 256) return NaN;
  const parts = text.split('/').map(part => part.trim());
  if (parts.length > 2 || !parts.every(part => /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(part))) return NaN;
  function decimal(part) {
    return [BigInt(part.replace('.', '')), 10n ** BigInt((part.split('.')[1] || '').length)];
  }
  const [a,b] = decimal(parts[0]);
  const [c,d] = decimal(parts[1] || '1');
  if (!c) return NaN;
  let n = a*d, m = b*c;
  if (m < 0n) { n = -n; m = -m; }
  let x = n < 0n ? -n : n, y = m;
  while (y) [x,y] = [y,x % y];
  return [n/x, m/x];
}

// For displaying a number or distinguishing invalid and empty fields only.
function parseParameterNumber(value) {
  const fraction = parameterFraction(value);
  return fraction ? Number(fraction[0])/Number(fraction[1]) : fraction;
}

function parameterEquals(value, expected) {
  const a = parameterFraction(value), b = parameterFraction(expected);
  return !!a && !!b && a[0] === b[0] && a[1] === b[1];
}

function pset(value) {
  let text = String(value == null ? '' : value).trim();
  if (!text) return null;
  if (text.length > 1024) return NaN;
  if (text.startsWith('{') && text.endsWith('}')) text = text.slice(1,-1).trim();
  if (!text || /^;|;\s*;|;$/.test(text)) return NaN;
  const values = text.replace(/\s*\/\s*/g,'/').split(/[;\s]+/).map(parameterFraction);
  if (!values.every(Boolean)) return NaN;
  return new Set(values.map(f => f.join('/')));
}

function sameSet(actual, expected) {
  const target = pset(expected.join(';'));
  return !!actual && !!target && actual.size === target.size && [...target].every(x => actual.has(x));
}

/* A solution or a worked hint turns that question into practice. The follow-up
   is a fresh problem on the same skill. Clearing fields never erases help. */
function parameterQuiz(quiz, tid, save, key, followups) {
  const byId = id => document.getElementById(id);
  const list = byId('quizList'), dots = byId('quizDots'), summary = byId('quizFb');
  const helpKey = 'mathExam.params.help.v1.' + tid;
  let seen = [];
  try {
    const data = JSON.parse(localStorage.getItem(helpKey));
    if (Array.isArray(data)) seen = data;
  } catch (_) {}
  summary.setAttribute('role','status');
  const intro = document.createElement('p');
  intro.className = 'small muted';
  intro.textContent = 'Можно вводить 0,5 и 1/2. После подсказки или разбора реши дополнительный вопрос для самостоятельного зачёта. Сброс очищает поля.';
  list.before(intro);
  const items = quiz.map((q,i) => {
    const [hint, next, answer, retryHint, more] = followups[i];
    let helps = 0;
    const card = document.createElement('div'), dot = document.createElement('span');
    card.className = 'card';
    card.style.marginBottom = '12px';
    card.innerHTML = '<p class="qtask fx"></p><div class="row"><label for="qval'+i+'">Ответ</label>'
      + '<input type="text" autocomplete="off" id="qval'+i+'" data-i="'+i+'">'
      + '<button class="btn ghost" data-hint="'+i+'">Подсказка</button>'
      + '<button class="btn ghost" data-sol="'+i+'" aria-expanded="false" aria-controls="qsol'+i+'">Разбор</button></div>'
      + '<p class="small" hidden></p><div class="sol qsol" id="qsol'+i+'"></div>'
      + '<div class="transfer" hidden><p><b>Самостоятельно.</b> <label for="qnext'+i+'"></label></p>'
      + '<input type="text" id="qnext'+i+'" autocomplete="off"></div><div class="feedback" role="status"></div>';
    const get = selector => card.querySelector(selector);
    const input = get('[data-i]'), extra = get('.transfer'), retry = get('.transfer input');
    const solution = get('.qsol'), button = get('[data-sol]'), message = get('.feedback');
    get('.qtask').textContent = q.t;
    get('.small').textContent = hint;
    solution.textContent = q.s;
    get('.transfer label').textContent = next;
    extra.hidden = seen[i] !== true;
    function clearStatus() {
      dot.className = '';
      summary.className = message.className = 'feedback';
      summary.textContent = message.textContent = '';
    }
    function assist() {
      seen[i] = true;
      extra.hidden = false;
      clearStatus();
      try { localStorage.setItem(helpKey, JSON.stringify(seen)); } catch (_) {}
    }
    get('[data-hint]').addEventListener('click', () => {
      assist();
      get('.small').hidden = false;
      get('.small').textContent = helps++ ? more : hint;
    });
    button.addEventListener('click', () => {
      const shown = solution.classList.toggle('on');
      button.setAttribute('aria-expanded', String(shown));
      if (shown) assist();
    });
    card.addEventListener('input', clearStatus);
    list.appendChild(card);
    dots.appendChild(dot);
    function feedback(raw) {
      const wrong = value => parameterEquals(raw, value);
      if (Array.isArray(q.a)) {
        const actual = pset(raw);
        if (!actual) return 'Разделяй числа точкой с запятой. Знаменатель дроби должен быть ненулевым.';
        const target = pset(q.a.join(';'));
        const invalid = [...actual].filter(x => !target.has(x));
        if (!invalid.length) return 'Записанные значения подходят, но список неполный. Проверь остальные случаи.';
        if (tid === 'param18-quadratic' && i === 1 && actual.has('3/1'))
          return 'При a = 3 уравнение превращается в x² + 3 = 0. Есть ли действительные корни?';
        if (tid === 'param18-quadratic' && i === 2 && actual.has('5/1'))
          return 'Проверь a = 5. Какой знак имеет дискриминант у x² + 10x + 30 = 0?';
        if (tid === 'param18-fractional' && i === 1 && actual.has('3/1'))
          return 'При x = 3 знаменатель равен нулю. Проверь второй нуль числителя.';
      } else if (!parameterFraction(raw)) {
        return 'Нужно одно число. Можно ввести десятичную дробь или частное с ненулевым знаменателем.';
      }
      if (tid === 'param18-intro' && i === 1 && wrong(13)) return 'Ты нашёл значение x. Вопрос о том, сколько различных x получилось.';
      if (tid === 'param18-linear' && i === 2 && wrong(20)) return 'Дискриминант обнулился, но условие требует отрицательное p. Проверь второй знак.';
      if (tid === 'param18-irrational' && i === 0 && wrong(-5)) return 'При отрицательном p условие √(x − 2) ≤ p невозможно. Проверь знак.';
      if (tid === 'param18-irrational' && i === 2 && wrong(0)) return 'При p = 0 исчезает квадратный член. Подставь p = 0 в исходное неравенство.';
      return 'Проверь ответ. ' + hint;
    }
    function check() {
      const raw = input.value.trim(), transfer = retry.value.trim();
      const ok = Array.isArray(q.a) ? sameSet(pset(raw), q.a) : parameterEquals(raw, q.a);
      const mathematicalError = !ok && (Array.isArray(q.a) ? pset(raw) : parameterFraction(raw));
      if (mathematicalError) assist();
      const full = ok && (extra.hidden || parameterEquals(transfer, answer));
      const missing = !raw || (ok && !extra.hidden && !transfer);
      dot.className = full ? 'ok' : missing ? '' : 'bad';
      message.className = 'feedback on ' + (full ? 'ok' : missing ? 'warn' : 'bad');
      message.textContent = full ? 'Верно.' : !raw ? 'Заполни ответ.' :
        !ok ? (mathematicalError && helps++ ? more : feedback(raw)) :
        !transfer ? 'Основной ответ верный. Остался самостоятельный вопрос.' :
        'Основной ответ верный. ' + retryHint;
      return full;
    }
    function reset() {
      input.value = retry.value = '';
      helps = 0;
      get('.small').hidden = true;
      solution.classList.remove('on');
      button.setAttribute('aria-expanded', 'false');
      clearStatus();
    }
    return {check, reset};
  });
  byId('quizCheck').addEventListener('click', () => {
    const count = items.filter(item => item.check()).length;
    const passed = count === items.length;
    summary.className = 'feedback on ' + (passed ? 'ok' : 'warn');
    summary.textContent = 'Зачтено ' + count + ' из ' + items.length + (passed ?
      '. Перейди к следующей теме по ссылке в начале страницы.' : '. Проверь отмеченные вопросы.');
    if (passed) save({passed:true, key});
  });
  byId('quizReset').addEventListener('click', () => items.forEach(item => item.reset()));
}
