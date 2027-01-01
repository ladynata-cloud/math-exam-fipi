(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const L = window.Likbez;
  const params = new URLSearchParams(location.search);
  const embedded = parent !== window && !L.lesson && params.get('embed') === '1';
  const randomSeed = () => 1 + Math.floor(Math.random() * 99999);
  const display = v => v.replace(/-/g, '−');
  let seed = Number(params.get('seed'));
  if (!(Number.isInteger(seed) && seed > 0 && seed <= 99999)) seed = randomSeed();
  let questions, responses, step, active, started, offset;
  // A QR may point at any card. Visit all eight once, preserving the original
  // response indices for evaluation and the saved report.
  const position = () => (step - offset + questions.length) % questions.length;

  if (embedded) {
    document.body.classList.add('embed');
    new ResizeObserver(() => {
      parent.postMessage({type:'likbez-height', height:document.querySelector('main').offsetHeight + 2}, location.origin);
    }).observe(document.querySelector('main'));
  }
  for (const id of ['back','return']) {
    $(id).textContent = '← ' + L.back().label;
    $(id).href = L.back().url;
  }
  $('return').hidden = !L.source;
  $('home').href = L.hub();
  if (embedded) {
    for (const id of ['return','home']) $(id).target = '_top';
  }
  $('board').onclick = () => {
    const board = document.body.classList.toggle('board');
    $('board').setAttribute('aria-pressed',board);
    $('board').textContent = board ? 'Обычный вид' : 'На доску';
  };
  $('share').onclick = () => L.share(seed);
  function screen(name) {
    for (const id of ['intro','quiz','result']) $(id).hidden = id !== name;
    $('variant').textContent = 'Вариант № ' + seed;
  }
  function begin(startAt = 0) {
    questions = ArithmeticCheck.variant(seed);
    responses = questions.map(() => ({value:'', top:'', bottom:'', slow:false}));
    offset = step = startAt;
    screen('quiz');
    showStep();
  }
  function showStep() {
    const q = questions[step];
    if (document.documentElement.dataset.projector === 'on') {
      const first = {
        mult_table:'Какое произведение должно дать делимое?',
        neg_shift:'Где начальная точка и в какую сторону сдвигаемся?',
        neg_brackets:'Что меняется при вычитании отрицательного числа?',
        col_mult:'На какие разряды можно разложить второй множитель?',
        long_div_zero:'В каком разряде может появиться ноль?',
        div_dec_tail:'Что сделать, если остался остаток и нужен точный ответ?',
        dec_shift:'Как сделать делитель целым, сохраняя частное?',
        frac_lcm:'Какую общую долю можно выбрать для обеих дробей?'
      };
      window.MathExamProjection = () => ({
        title:'Рентген счёта · вариант '+seed+' · № '+(step+1),
        question:first[q.id],answer:display(q.plain+' = '+q.answer),
        url:location.pathname+'?seed='+seed+'&step='+(step+1)
      });
    }
    const fraction = q.type === 'fraction';
    $('number').textContent = 'Шаг ' + (position() + 1) + ' из 8';
    $('previous').disabled = position() === 0;
    document.querySelector('progress').value = position();
    $('note').textContent = q.note;
    // Expressions only come from the fixed exercise bank.
    $('expression').innerHTML = q.plain.replace(/(\d+)\/(\d+)/g,
      '<span class="frac"><span>$1</span><span>$2</span></span>') + ' =';
    $('value').hidden = fraction;
    $('fraction').hidden = !fraction;
    $('point').textContent = fraction ? '⇅' : ',';
    $('point').setAttribute('aria-label',fraction ? 'Сменить поле дроби' : 'Запятая');
    $('next').textContent = position() === 7 ? 'Проверить' : 'Далее →';
    active = fraction ? 'top' : 'value';
    started = performance.now();
    draw();
    $(active).focus({preventScroll:true});
  }
  function draw() {
    $('feedback').textContent = '';
    for (const id of ['value','top','bottom']) {
      $(id).textContent = display(responses[step][id]);
      $(id).classList.toggle('active',id === active);
    }
  }
  function submit() {
    const r = responses[step];
    const error = message => { $('feedback').textContent = message; };
    if (active === 'value') {
      if (!/^-?\d+(,\d+)?$/.test(r.value)) return error('Введи число. После запятой нужна цифра.');
    } else {
      if (!/^-?\d+$/.test(r.top)) return error('Введи числитель.');
      if (!r.bottom) { active = 'bottom'; draw(); return error('Теперь введи знаменатель.'); }
      if (Number(r.bottom) === 0) return error('Знаменатель не может быть нулём.');
      r.value = r.top + '/' + r.bottom;
    }
    if (step === 0) r.slow = performance.now() - started > 12000;
    if (position() < 7) { step = (step + 1) % questions.length; showStep(); return; }
    const answers = responses.map(({value,slow}) => ({value,slow}));
    const evaluation = ArithmeticCheck.evaluate(seed,answers);
    const data = L.read();
    const updatedAt = new Date().toISOString();
    data.diagnosticCompleted = true;
    for (const item of evaluation.items) {
      L.noteTrap(data,item.trap,item.status !== 'gap','rentgen');
      // One correct check is evidence for this answer only. Keep previous series credit separate.
      if (item.status === 'checked' && data.skills[item.id]?.status === 'mastered') continue;
      data.skills[item.id] = {status:item.status, trap:item.trap, lastAnswer:item.student, updatedAt};
    }
    data.lastRentgen = {
      seed, score:evaluation.score, total:8, completedAt:updatedAt, responses:answers,
      priorityRoutes:evaluation.priorities.map(item => item.trap),
      recentErrors:evaluation.items.filter(item => item.status === 'gap').slice(0,2).map(item => item.id + ':' + item.student)
    };
    results(evaluation, L.store(data));
  }
  function enter(key) {
    const r = responses[step];
    const value = r[active];
    if (key === 'Enter') return submit();
    if (/^\d$/.test(key) && value.replace(/[-,]/g,'').length < 7) {
      r[active] = value.replace(/^(-?)0$/, '$1') + key;
    } else if (key === '-') {
      const id = active === 'bottom' ? 'top' : active;
      r[id] = r[id].startsWith('-') ? r[id].slice(1) : '-' + r[id];
    } else if ([',','.'].includes(key) && active === 'value' && !value.includes(',')) {
      r.value += /\d/.test(value) ? ',' : '0,';
    } else if (['⇅','/','ArrowUp','ArrowDown'].includes(key) && active !== 'value') {
      active = active === 'top' ? 'bottom' : 'top';
      $(active).focus({preventScroll:true});
    } else if (key === 'Backspace') {
      if (active === 'bottom' && !value) active = 'top';
      else r[active] = value.slice(0,-1);
    } else if (key === 'Delete') {
      r.value = r.top = r.bottom = '';
      if (active !== 'value') active = 'top';
    }
    draw();
  }
  for (const id of ['top','bottom','value']) {
    $(id).onfocus = $(id).onclick = () => { active = id; draw(); };
  }
  $('pad').onclick = event => {
    const key = event.target.closest('button');
    if (key) enter(key.dataset.key || key.textContent);
  };
  $('previous').onclick = () => { if (position() > 0) { step = (step - 1 + questions.length) % questions.length; showStep(); } };
  document.addEventListener('keydown', event => {
    if ($('quiz').hidden || document.querySelector('dialog[open]') || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.composedPath()[0].matches?.('input,textarea,select,[contenteditable]')) return;
    if (!/^(?:[0-9.,/\-]|ArrowUp|ArrowDown|Delete|Backspace|Enter)$/.test(event.key)) return;
    if (event.key === 'Enter' && event.target.closest('button:not(.field),a,summary') && event.target.matches(':focus-visible')) return;
    event.preventDefault();
    if (event.key !== 'Enter') $(active).focus({preventScroll:true});
    enter(event.key);
  });

  function line(it) {
    return it.plain + ' = ' + display(it.answer) + ' · твой ответ ' + display(it.student);
  }
  function card(item, recommended) {
    const el = document.createElement('article');
    el.dataset.state = item.status;
    const title = document.createElement('h3');
    title.textContent = L.labels[item.id];
    const answer = document.createElement('p');
    answer.textContent = line(item);
    const note = document.createElement('p');
    note.textContent = item.diagnosis;
    el.append(title, answer, note);
    if (item.status !== 'checked') {
      const a = document.createElement('a');
      a.href = L.link(item.route,'rentgen');
      a.textContent = 'Потренироваться · 5 примеров →';
      if (recommended) a.className = 'button';
      if (embedded) a.target = '_top';
      el.append(a);
    }
    return el;
  }
  function results(evaluation, saved) {
    screen('result');
    const {items,score,priorities} = evaluation;
    $('grade').textContent = score + ' из 8 верно';
    $('summary').textContent = priorities.length ? 'Что можно потренировать сегодня' : 'Все восемь примеров решены верно. Попробуй другой вариант или вернись к занятию.';
    $('routes').replaceChildren(...priorities.map(it => card(it,true)));
    $('log').open = false;
    $('log').querySelector('div').replaceChildren(...items.map(it => card(it,false)));
    $('status').textContent = saved ? 'Результат сохранён в этом браузере.' : 'Браузер не сохранил результат. Можно скопировать отчёт.';
    $('copy').onclick = () => L.copy(['Рентген счёта · вариант № ' + seed, $('grade').textContent,
      ...items.map(it => line(it) + '. ' + it.diagnosis)].join('\n'),$('status'));
    $('grade').focus({preventScroll:true});
    if (!embedded) window.scrollTo(0,0);
  }
  $('begin').onclick = () => begin();
  $('again').onclick = () => {
    const prev = seed;
    do { seed = randomSeed(); } while (prev === seed);
    if (!embedded) window.scrollTo(0,0);
    begin();
  };
  const last = L.read().lastRentgen;
  const canShow = Number.isInteger(last?.seed) && Array.isArray(last.responses) && last.responses.length === 8 &&
    last.responses.every((item,i) => typeof item?.value === 'string' && (i === 7 ?
      /^-?\d{1,7}\/[1-9]\d{0,6}$/.test(item.value) : /^-?\d{1,7}(,\d{1,7})?$/.test(item.value)));
  screen('intro');
  if (canShow) {
    $('saved').hidden = false;
    $('saved').textContent = 'Последняя проверка · ' + last.score + ' из 8';
    $('saved').onclick = () => {
      seed = last.seed;
      results(ArithmeticCheck.evaluate(seed, last.responses), true);
    };
  }
  if (document.documentElement.dataset.viewMode === 'class' && params.has('seed') && /^[1-8]$/.test(params.get('step'))) {
    begin(Number(params.get('step')) - 1);
  } else if (params.get('autostart') === '1') begin();
  else if (canShow && params.get('results') === '1') $('saved').click();
})();
