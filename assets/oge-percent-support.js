/* Standalone percentage lessons only. Keep their generators, answer keys,
   native progress records and separate final checks. */
(() => {
  'use strict';
  const topics = {
    'percent-meaning': 'PercentMeaning',
    'percent-of-number-and-whole': 'PercentParts',
    'percent-change': 'PercentChange',
    'percent-choose-question': 'PercentChoose',
    'percent-final-checkpoint': 'PercentFinal',
    'proportion': 'Proportion'
  };
  const slug = /^\/trainers\/oge-basics\/percentages\/([a-z-]+)\.html$/.exec(location.pathname)?.[1];
  const params = new URLSearchParams(location.search);
  if (!Object.hasOwn(topics, slug) || self !== top || window.MathExamRemediationManaged ||
      window.MathExamBookEdition || window.OgeCourseSharedMode || window.MathExamLearning?.managed ||
      params.getAll('mode').some(x => ['teacher','exam'].includes(x)) ||
      ['board','learning','teacher','room','exam','embed','embedded','groupLesson','offline','print','preview','g7-board','skillReturn','skillReturnMode']
        .some(name => params.has(name))) return;

  const $ = id => document.getElementById(id);
  const storageKey = 'ogeBasics' + topics[slug] + '.v2';
  const read = () => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}'); }
    catch (_) { return null; }
  };

  // The old parser dropped *all* spaces and unit names anywhere in the string.
  // Validate first, then give the original checker a single decimal number.
  function validate(field, feedback) {
    if (!field) return true;
    const raw = field.value.trim();
    const match = /^([+−-]?(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,]\d+)?|[+−-]?[.,]\d+)\s*(.*)$/u.exec(raw);
    const unit = field.parentNode.querySelector('.unit')?.textContent.trim() || '';
    const prompt = field.parentNode.parentNode.querySelector('.prompt')?.textContent || '';
    const suffix = match?.[2].toLowerCase();
    const rubles = unit === '₽' || (!unit && /₽|рубл/.test(prompt));
    const fits = !suffix || suffix === unit ||
      (rubles && /^(?:₽|руб\.?|рубль|рубля|рублей)$/.test(suffix)) ||
      (!unit && /тысяч/.test(prompt) && /^(?:тыс\.?|тысяч[аи]?)(?:\s+(?:человек|жителей))?$/.test(suffix));
    const number = match?.[1].replace(/\s/g, '').replace('−', '-').replace(/^\+/, '')
      .replace(',', '.').replace(/^(-?)\./, (_, sign) => sign + '0.');
    // All six banks have exact short decimal answers. Keep the old 1e-9
    // tolerance from rounding an arbitrarily long input into a correct answer.
    if (fits && number && number.length <= 32 && !/\.\d{6}\d*[1-9]/.test(number)) {
      field.value = number.replace('.', ',');
      field.removeAttribute('aria-invalid');
      return true;
    }
    field.setAttribute('aria-invalid', 'true');
    feedback.className = 'fb show tip';
    feedback.textContent = !raw ? 'Сначала введите ответ.' :
      'Проверьте запись. Введите одно число без единиц измерения. Дробную часть отделите запятой или точкой.';
    if (!field.closest('#check-list')) feedback.append(' Попытка не потрачена.');
    field.focus();
    return false;
  }

  const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
  function practiceFeedback(action, skill) {
    const prompt = $('p-q').querySelector('.prompt')?.textContent || '';
    const fb = $('p-fb');
    const step = /^Подсказка ([12])\./.exec(fb.textContent)?.[1];
    // The same skill has prompts about prices, plain numbers and quantities.
    const numbers = prompt.match(/\d+/g);
    if (skill === 'apply' && numbers?.length === 2) {
      const [amount, p] = numbers.map(Number);
      const up = /выросла|увеличили|на \+/.test(prompt);
      const money = prompt.includes('₽');
      const unit = money ? ' ₽' : '';
      const change = amount * p / 100;
      const value = Number($('practice-in').value.replace(',', '.'));
      const first = amount + unit + ' — это 100%. ' +
        (money ? 'Сколько рублей составляет 1%?' : 'Чему равен 1%?') + ' Возьмите ' + p + ' таких долей.';
      const next = (up ? 'Прибавьте эту величину к ' : 'Вычтите эту величину из ') + amount + unit + '.';
      if (action === 'p-check' && (fb.classList.contains('bad') || step)) {
        let why = first;
        if (value === change) {
          const what = money ? (up ? 'прибавка' : 'скидка') + '. Требуется новая цена.' : 'изменение. Нужно найти итоговое число.';
          why = fmt(change) + unit + ' — это ' + what + ' ' + next;
        } else if (value === amount + (up ? p : -p)) {
          why = (money ? p + '% нельзя ' + (up ? 'прибавлять' : 'вычитать') + ' как рубли. ' :
            p + '% обозначают долю исходного числа. ') + first;
        } else if (value === amount || value === amount + (up ? -change : change)) {
          why = 'После ' + (up ? 'увеличения' : 'уменьшения') + ' результат должен быть ' +
            (up ? 'больше ' : 'меньше ') + amount + unit + '.';
        }
        fb.className = 'fb show bad';
        fb.textContent = 'Пока неверно. ' + why;
      } else if (step) {
        fb.textContent = 'Подсказка ' + step + '. ' + (step === '1' ? first :
          'Найдите величину изменения по формуле ' + amount + ' : 100 · ' + p + '. ' + next);
      }
    }
    // In the old decrease trap "вычтите 100" would give a negative answer.
    if (/уменьшилось|подешевела|упал/.test(prompt) && /вычтите 100/.test(fb.textContent)) {
      fb.textContent = 'Вы нашли, сколько процентов осталось. Вычтите это значение из 100%, чтобы получить процент снижения.';
    }
    if (skill === 'successive' && numbers?.length === 3) {
      const [n, p, q] = numbers.map(Number);
      const up = prompt.includes('сначала увеличили');
      const mid = n * (100 + (up ? p : -p)) / 100;
      // The native checker replaces the second mistake with hint 1. Keep the
      // pupil's completed step visible even on that automatic hint.
      // Unlike a checked answer, a draft may still contain thousands separators.
      const value = $('practice-in').value.trim().replace(/(\d)[ \u00a0\u202f](?=\d{3}(?:[.,]|$))/g, '$1');
      if (slug === 'percent-change' && (action === 'p-check' || step) && Number(value.replace(',', '.')) === mid) {
        const verb = prompt.includes('затем результат увеличили') ? 'прибавить к ' : 'вычесть из ';
        if (action === 'p-check') fb.className = 'fb show bad';
        fb.textContent = (action === 'p-check' ? '' : 'Подсказка ' + step + '. ') +
          mid + ' — верный результат первого изменения. Теперь это 100%. Сколько составляют ' +
          q + '% от ' + mid + '? Какое число получится, если эту часть ' + verb + mid + '?';
      } else if (step === '1') {
        fb.textContent = 'Подсказка 1. Найдите ' + p + '% от ' + n + '. ' +
          (up ? 'Прибавьте их к ' : 'Вычтите их из ') +
          n + '. Полученное число станет основой второго изменения.';
      }
    }
    // Automatic help on the second mistake used to disappear in a closed panel.
    if (action === 'p-check' && step && fb.classList.contains('tip')) fb.className = 'fb show bad';
  }

  function changeLesson(chips) {
    const guide = document.createElement('p');
    guide.className = 'note';
    guide.textContent = 'Каждый шаг опирается на предыдущий. Ответьте на вопрос под примером и нажмите «Проверить». После верного ответа можно идти дальше.';
    $('l-rail').after(guide);
    if (location.hash !== '#two-changes' || params.has('returnTo')) return;

    // Both the native page and the optional task-first layout can load first.
    // Use their own controls once, and never replace work started meanwhile.
    if (!$('view-home').hidden && !chips.children.length) document.querySelector('[data-nav="practice"]').click();
    if (!$('view-practice').hidden && !$('practice-in')?.value && !$('p-fb').textContent &&
        chips.firstElementChild?.classList.contains('active')) {
      [...chips.children].find(button => button.textContent.endsWith('Два изменения подряд'))?.click();
    }
    const route = document.createElement('nav');
    route.className = 'row';
    route.setAttribute('aria-label', 'Задачи на две скидки');
    for (const [label, href] of [['К разбору скидок', '/topics/procenty/#change'], ['Проверить себя', '/school-discovery/percent-check.html']]) {
      const link = document.createElement('a');
      link.className = 'btn ghost';
      link.textContent = label;
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.title = 'Откроется в новой вкладке. Ваш пример останется здесь.';
      route.append(link);
    }
    $('p-next').parentElement.after(route);
  }

  function mount() {
    const question = $('p-q'), chips = $('chips');
    if (!question || !chips || !$('p-check').onclick || $('percent-series')) return;
    if (slug === 'percent-change') changeLesson(chips);
    const series = document.createElement('div');
    series.id = 'percent-series';
    series.setAttribute('role', 'status');
    series.style.cssText = 'font-size:14px;line-height:1.45;margin-bottom:8px';
    // Give the first short-phone screen to the illustrated exercise and input.
    if (slug === 'percent-of-number-and-whole' && params.get('start') === 'part') {
      $('view-practice').append(series);
    } else {
      question.before(series);
    }
    const explanation = document.createElement('p');
    explanation.className = 'note';
    explanation.textContent = 'Галочка появится за три верных ответа подряд с первой попытки по одному навыку. После ошибки, подсказки или разбора серия начинается заново. Проверка идёт отдельно.';
    if (slug === 'percent-of-number-and-whole') {
      explanation.append(' Задачи на цену до повышения встречаются в упражнении «Число по проценту». В каждом варианте проверки есть такая задача.');
    }
    // The task-first layout moves the entire stats block after loading.
    // Keep the explanation with the counters whichever script arrived first.
    const last = document.createElement('div');
    last.id = 'percent-last-check';
    last.style.flexBasis = explanation.style.flexBasis = '100%';
    $('s-ind').closest('.stats').append(last, explanation);
    function showCheck() {
      const record = read(), score = record?.lastCheck;
      last.hidden = !score;
      if (!score) return;
      last.textContent = 'Последняя проверка — ' + score.score + ' из ' + score.total +
        '. Лучший результат — ' + record.bestCheck + ' из ' + score.total + '.';
      // The old overview treated a recorded zero as an unattempted check.
      $('home-best').textContent = last.textContent;
    }
    showCheck();
    document.addEventListener('click', event => {
      if (event.target.closest('[data-nav="home"], [data-go="home"]')) showCheck();
    });
    $('s-sup').nextElementSibling.textContent = 'после ошибки или подсказки';

    // The script's state is private. Its own blank() and renderChips() both
    // enumerate SKILLS in order. Match the current label even in mixed mode.
    const keys = typeof window.blank === 'function' ? Object.keys(window.blank().streak) : [];
    function key() {
      const labels = [...chips.querySelectorAll('button')].slice(1);
      return keys[labels.findIndex(b => b.textContent.replace(/^✓\s*/, '') === $('p-badge').textContent)];
    }
    function clearSeries() {
      const k = key(), record = read();
      if (!record?.streak?.[k] || !['load','save','renderChips'].every(f => typeof window[f] === 'function')) return;
      // The native checker resets this only *after* submitting an assisted
      // answer. Persist on opening the hint, including before a reload or skip.
      record.streak[k] = 0;
      try { localStorage.setItem(storageKey, JSON.stringify(record)); }
      catch (_) { return; }
      window.load();
      window.save(); // refresh the original course map too
      window.renderChips();
    }
    let assisted = false, wrong = false;
    function showSeries() {
      const data = read(), n = Math.min(3, data?.streak?.[key()] || 0);
      series.textContent = !data ? 'В браузере отключено сохранение.' :
        n === 3 ? '✓ Три самостоятельных решения подряд' :
        'Самостоятельно подряд · ' + n + ' из 3' +
        (assisted || wrong ? '. Следующий пример начнёт новую серию.' : '');
    }
    function setHelpHidden(hidden) {
      const box = $('view-practice').querySelector('[data-basics-help-host]');
      if (box) box.hidden = hidden;
    }
    function lock() {
      // A completed answer already shows the solution. Do not let a later
      // review erase its streak, or let a revealed answer earn a second mark.
      for (const id of ['p-check','p-h1','p-h2','p-sol']) $(id).disabled = true;
      for (const input of question.querySelectorAll('input')) input.disabled = true;
    }
    new MutationObserver(() => {
      assisted = wrong = false;
      setHelpHidden(false);
      showSeries();
    }).observe(question, {childList:true});
    showSeries();

    // Wrap the existing buttons synchronously so the separate help panel
    // copies the same explanation as the native feedback region.
    for (const id of ['p-check','p-h1','p-h2','p-sol','l-check','check-finish']) {
      const button = $(id), run = button.onclick;
      button.onclick = function(event) {
        if (button.disabled) return;
        if (id === 'l-check') {
          if (validate($('lesson-in'), $('l-fb'))) run.call(this, event);
          return;
        }
        if (id === 'check-finish') {
          for (const field of $('check-list').querySelectorAll('input[type=text]')) {
            if (field.value.trim() && !checkField(field)) return;
          }
          run.call(this, event);
          showCheck();
          return;
        }
        if (id === 'p-check' && !validate($('practice-in'), $('p-fb'))) return;
        run.call(this, event);
        const fb = $('p-fb');
        if (id === 'p-sol') {
          assisted = true;
          lock();
        } else if (id === 'p-check' && fb.classList.contains('good')) {
          setHelpHidden(true);
          if (wrong && !assisted) fb.querySelector('b').textContent = 'Верно после исправления, с поддержкой.';
          lock();
        } else {
          if (id !== 'p-check') {
            assisted = true;
            clearSeries();
          } else if (fb.classList.contains('bad') || /^Подсказка/.test(fb.textContent)) wrong = true;
          practiceFeedback(id, key());
        }
        showSeries();
      };
    }

    function checkField(field) {
      const item = field.closest('.qitem');
      let error = item.querySelector('.percent-entry-error');
      if (!error) {
        error = document.createElement('div');
        error.setAttribute('role', 'alert');
        item.append(error);
      }
      error.hidden = false;
      const ok = validate(field, error);
      error.classList.add('percent-entry-error');
      error.hidden = ok;
      return ok;
    }
    window.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || e.target.tagName !== 'INPUT') return;
      const field = e.target;
      if (!field.closest('#check-list, #p-q, #l-q')) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (field.closest('#check-list')) {
        // A legacy Enter handler submitted the unrelated hidden practice answer.
        if (field.type === 'text' && !checkField(field)) return;
        const next = field.closest('.qitem').nextElementSibling;
        (next?.querySelector('input') || $('check-finish')).focus();
      } else $(field.closest('#l-q') ? 'l-check' : 'p-check').click();
    }, true);
  }

  if ($('p-check')?.onclick) mount();
  else document.addEventListener('DOMContentLoaded', mount, {once:true});
})();
