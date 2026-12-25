(function (root) {
  'use strict';
  // The banks use small rational numbers. Compare exact fractions, even for
  // recurring quotients. A nearby decimal is not the requested exact answer.
  function read(value) {
    const s = String(value).trim().replace(/−/g,'-').replace(',','.');
    if (s.length > 60) return null;
    const q = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
    if (q) return BigInt(q[2]) ? [BigInt(q[1]),BigInt(q[2])] : null;
    const d = /^([+-]?)(\d*)(?:\.(\d+))?$/.exec(s);
    if (!d || !(d[2] || d[3])) return null;
    return [BigInt(d[1]+d[2]+(d[3] || '')),10n ** BigInt((d[3] || '').length)];
  }
  function matches(value, expected) {
    const pair = read(value);
    if (!pair || !Number.isFinite(expected)) return false;
    for (let b=1;b<=10000;b++) {
      const a = Math.round(expected*b);
      if (a/b === expected) return pair[0]*BigInt(b) === BigInt(a)*pair[1];
    }
    return false;
  }
  // A format example can be the actual answer, even on a later step.
  function formatAdvice(raw) {
    const text = raw.trim().replace(/−/g,'-');
    if (!text) return 'Сначала запиши ответ. Можно ввести целое число, десятичную или обыкновенную дробь.';
    if (/^[+-]?\d+\s*\/\s*[+-]?0+$/.test(text))
      return 'Знаменатель равен нулю. Проверь делитель и исправь знаменатель.';
    if (/^[+-]?\d+\s*\/\s*[+-]?$/.test(text)) return 'Допиши знаменатель после черты дроби.';
    if (/^[+-]?\d+[.,]$/.test(text)) return 'Допиши дробную часть или убери разделитель.';
    if (text.includes('/') || text.includes(':')) return 'Запиши числитель и знаменатель целыми числами через одну черту «/».';
    return 'Введи только число без единиц измерения. Дробную часть можно отделить запятой или точкой.';
  }
  // A number can have several roles. Prefer the actual goal and the
  // exercise-specific diagnostic. Never infer that earlier steps were done.
  function feedback(q, raw, step = -1, hint = false) {
    const guided = step >= 0;
    const expected = guided ? q.steps[step][2] : q.answer;
    if (!read(raw)) return {message:formatAdvice(raw), format:true};
    if (matches(raw,expected)) return null;
    const last = q.steps.length-1;
    // A selected option number can equal a displacement on the drawing.
    // An incorrect choice is not evidence that the displacement was found.
    const final = !guided || step === last;
    const choice = final && q.choiceCount &&
      Array.from({length:q.choiceCount},(_,i)=>i+1).some(n=>matches(raw,n));
    const first = !guided && !choice && last > 0 && matches(raw,q.steps[0][2]);
    const r = q.recovery;
    // In a guided calculation the previous value is known. In a multiple
    // choice question it can also name an option, so keep both meanings.
    if (r && step>0 && !choice && matches(raw,q.steps[step-1][2]))
      return {message:'Это ответ на предыдущий шаг. ' + r.resume[step-1], help:true};
    if (final && matches(raw,q.mistake[0]))
      return {message:q.mistake[1], help:true, first};
    if (r && final && matches(raw,r.trap[0]))
      return {message:r.trap[1], help:true};
    if (final && q.unsquared?.some(value=>matches(raw,value)))
      return {message:'Проверь обе подстановки. Сначала для точки A, затем для заданного x умножь разность абсцисс на саму себя. Не возводи в квадрат коэффициент или сдвиг по вертикали.', help:true};
    if (final && Number.isFinite(q.heightCount) && matches(raw,q.heightCount))
      return {message:'Столько точек по каждую сторону оси x. Положение точки показывает знак функции. Для знака производной сравни концы каждой касательной. Где правый конец ниже левого?', help:true};
    if (r && choice && matches(raw,q.steps[0][2]))
      return {message:r.resume[0], help:true};
    if (r?.other && choice && matches(raw,r.other[0]))
      return {message:r.other[1],help:true};
    if (choice && !guided) return {message:'Проверь выбранный вариант. ' + q.steps[0][1], help:true};
    if (guided) {
      const repeated = step > 0 && matches(raw,q.steps[step-1][2]);
      const cue = hint ? q.steps[step][0] : q.steps[step][1];
      return {message:(repeated ? 'Это ответ на предыдущий шаг. ' : 'Проверь этот шаг. ') + cue};
    }
    const i = q.steps.findIndex((part,index) => index < last && matches(raw,part[2]));
    if (i >= 0) {
      const next = q.steps[i+1];
      const action = i+1 === last ? next[1] : next[0];
      return {part:q.steps[i][0], message:action, help:true, first};
    }
    if (r) return {message:'Проверь первый шаг. ' + q.steps[0][0], help:true};
    return {message:'Пока не совпало. Проверь, какую величину нужно найти. Можно выбрать способ или разобрать первый шаг.'};
  }
  const memory = new Map();
  const memoryOnly = new Set();
  const storage = 'mathexam.profile.rehearsal.v1.';
  const fresh = round => ({round, draft:'', work:'', step:0, stage:'try', mistake:false,
    wrong:false, hint:false, picked:[], help:false, result:'', attempt:''});
  const valid = (s, bank) => s && Number.isSafeInteger(s.round) && s.round >= 0 &&
    ['try','method','steps','done'].includes(s.stage) && Number.isInteger(s.step) &&
    s.step >= 0 && s.step < bank(s.round%3).steps.length &&
    ['draft','attempt','work'].every(k => typeof s[k] === 'string' && s[k].length <= 60) &&
    ['help','mistake','wrong','hint'].every(k => typeof s[k] === 'boolean') &&
    Array.isArray(s.picked) && s.picked.length <= 3 && s.picked.every(i => [0,1,2].includes(i)) &&
    ['','shown','help','corrected','alone','repeat'].includes(s.result) &&
    (s.stage === 'done') === Boolean(s.result) &&
    (s.stage === 'try' || s.stage === 'done' || s.help) &&
    (!s.result || s.result === 'shown' || matches(s.attempt,bank(s.round%3).answer));
  function tag(type, cls, text) {
    const node = document.createElement(type);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function action(text, fn, cls='secondary') {
    const button = tag('button',cls,text);
    button.type = 'button';
    button.onclick = fn;
    return button;
  }
  function order() {
    const a = [0,1,2];
    for (let i=2;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [a[i],a[j]] = [a[j],a[i]];
    }
    return a;
  }
  function focusStart(dialog) {
    const resume = dialog.querySelector('form > button:not([hidden])');
    if (resume) {
      dialog.querySelector('#value').focus({preventScroll:true});
      resume.scrollIntoView({block:'nearest'});
    } else dialog.querySelector('#title').focus({preventScroll:true});
  }
  async function prepare(base, trigger) {
    const host = tag('div');
    host.dataset.profilePractice = '';
    const view = host.attachShadow({mode:'open'});
    const embedded = !base && root.MathExamTrainerOffline;
    const style = embedded
      ? document.getElementById('profile-practice-style').content.querySelector('style').cloneNode(true)
      : tag('link');
    const dialog = tag('dialog');
    dialog.setAttribute('aria-labelledby','title');
    const ready = embedded ? Promise.resolve() : new Promise((resolve,reject) => {
      style.rel = 'stylesheet';
      style.href = new URL('practice.css',base).href;
      style.onload = resolve;
      style.onerror = reject;
    });
    view.append(style,dialog);
    document.body.append(host);
    try { await ready; }
    catch (e) { host.remove(); throw e; }
    function open(options) {
      run(dialog,options);
      const close = () => dialog.close();
      dialog.addEventListener('close',() => {
        root.removeEventListener('hashchange',close);
        host.remove();
        if (trigger.isConnected) trigger.focus();
      },{once:true});
      root.addEventListener('hashchange',close);
      dialog.showModal();
      focusStart(dialog);
    }
    open.discard = () => host.remove();
    return open;
  }
  function lesson(key) {
    const map = root.ProfileExamMap;
    if (map?.get(key)) return map.href(key);
    const extra = {random:'random-variables',opt:'optimization'}[key];
    if (extra && map) return map.href(extra);
    const related = {
      period:'trainers/model-period.html', integral:'start/#topic/integral', deposit:'start/#lesson/finance-lesson-02-deposits',
      section:'/stereo-course/sections/',space:'space-methods/',circle:'start/#lesson/geo-circle',
      similar:'/geometry-merzlyak/study/',angle:'/geometry-course/textbook/',dot:'start/#lesson/vec-dot',
      projection:'atanasyan-10-11/', trig:'trigonometry/', sum:'trainers/trig-sum-to-product.html',
      rad:'trainers/racionalizaciya-18.html', log:'/trainers/ege-profile/log-inequalities/',
      nested:'/trainers/ege-profile/log-inequalities/nested.html', interval:'trainers/interval-method.html',
      bound:'/trainers/ege-methods.html', param:'trainers/parameters-18/intro.html',
      rationalParam:'trainers/parameters-18/fractional.html', radicalParam:'trainers/parameters-18/irrational.html',
      graphParam:'trainers/parameters-18/graphic.html',domain:'azbuka-metodov/#/domain',
      factor:'part-two/#lesson/p14-trig-factors', linear:'start/#lesson/eq-linear',
      quadratic:'start/#lesson/eq-quadratic',radical:'start/#lesson/eq-root',
      exponential:'start/#lesson/algebra-exponential', powers:'start/#lesson/expr-powers',
      rational:'start/#lesson/eq-rational'
    }[key];
    return related && new URL(related,location.origin+'/ege-profil/').href;
  }
  function run(dialog, {ids, key, fill, last, change, fromHub, guardSwitch, resumeFailed}) {
    const bar = tag('header');
    const select = tag('select');
    select.setAttribute('aria-label','Навык');
    fill(select,ids,key);
    bar.append(select, action(fromHub ? 'К курсу' : 'К уроку',()=>dialog.close(),'back'));
    const body = tag('main');
    const notice = tag('div','notice');
    notice.setAttribute('role','status');
    dialog.append(bar,body,notice);
    // Keep host shortcuts from advancing a lesson while typing an answer.
    for (const event of ['keydown','keyup','keypress','input','change','submit','click']) {
      dialog.addEventListener(event,e=>e.stopPropagation());
    }
    let s, q, choices, saved, local, conflict;
    const warn = () => {
      memoryOnly.add(key);
      local = true;
      notice.textContent = 'Храню черновик только до закрытия страницы.';
    };
    function task(restored) {
      // Preserve the exact diagram and step of a saved attempt.
      const i = s.round%3;
      if ((key === '2' && i === 2) || (key === 'dot' && i === 1)) {
        // The flag is scoped to the skill and round. Keep even empty drafts.
        if (!restored) s.distinctSteps = true;
        return root.ProfileRehearsals[key](i,s.distinctSteps !== true);
      }
      if (key === 'anParabola') {
        if (!restored) s.squareAtA = true;
        return root.ProfileRehearsals[key](i,s.squareAtA !== true);
      }
      if (key === 'anBaseLog' && i < 2) {
        if (!restored) s.distinctLogValues = true;
        return root.ProfileRehearsals[key](i,s.distinctLogValues !== true);
      }
      if ((key === 'dSlope' && i !== 0) || key === 'fShift') {
        // The flag is local to each skill's storage key. Prior fShift rounds
        // never set it, even when dSlope had already adopted its new graph.
        // Keep a saved drawing even if the answer field is still empty.
        if (!restored) s.separateHeights = true;
        return root.ProfileRehearsals[key](i,s.separateHeights !== true);
      }
      if (i === 0 && (key === 'anLine' || key === 'anArea')) {
        const started = s.stage !== 'try' || s.draft || s.mistake || s.help;
        if (!restored || !started) s.distinctSteps = true;
        return root.ProfileRehearsals[key](i,!s.distinctSteps);
      }
      return root.ProfileRehearsals[key](i);
    }
    function start() {
      const bank = root.ProfileRehearsals[key];
      local = false;
      conflict = false;
      notice.replaceChildren();
      saved = null;
      let state;
      try {
        saved = localStorage.getItem(storage+key);
        if (memoryOnly.has(key)) warn();
        else if (saved) state = JSON.parse(saved);
      } catch { warn(); }
      const restored = valid(state,bank) ? state : memory.get(key);
      s = restored || fresh(0);
      if (s.stage === 'done' || s.stage === 'try') s.hint = false;
      q = task(restored);
      // A formerly unrecognised error in a pending draft may now show a cue.
      if (s.stage === 'try' && s.wrong && q.recovery && feedback(q,s.draft)?.help)
        s.help = true;
      choices = order();
      save();
      if (resumeFailed) {
        resumeFailed = false;
        if (!local && !conflict)
          notice.textContent = 'Не удалось открыть начатую тему. Запись оставлена без изменений. Открыт обычный пример этого номера.';
      }
      render('title');
    }
    function save() {
      if (conflict) return false;
      if (!local) {
        try {
          if (localStorage.getItem(storage+key) !== saved) {
            conflict = true;
            notice.replaceChildren(tag('p','','В другой вкладке изменился этот пример.'),
              action('Открыть сохранённый шаг',start));
            body.inert = true;
            notice.querySelector('button').focus();
            return false;
          }
          saved = JSON.stringify(s);
          localStorage.setItem(storage+key,saved);
          if (!resumeFailed) localStorage.setItem(last,key);
        } catch { warn(); }
      }
      memory.set(key,JSON.parse(JSON.stringify(s)));
      return true;
    }
    select.onchange = async () => {
      const next = select.value;
      const restore = guardSwitch && notice.querySelector('button');
      if (restore) restore.disabled = true;
      select.disabled = true;
      // The menu already names the next skill, but this form still saves
      // against the old one until the new bank has arrived.
      if (guardSwitch) {
        body.inert = true;
        body.setAttribute('aria-busy','true');
        if (!conflict) notice.textContent = 'Загружаем задание…';
      }
      try {
        await change(next);
        if (!dialog.isConnected) return;
        key = next;
        start();
      } catch {
        select.value = key;
        if (!guardSwitch || !conflict)
          notice.textContent = 'Не удалось открыть выбранную тему. Попробуй ещё раз.';
      } finally {
        select.disabled = false;
        if (restore) restore.disabled = false;
        if (guardSwitch) {
          body.removeAttribute('aria-busy');
          body.inert = conflict;
        }
      }
    };
    function advance(stage, target) {
      s.stage = stage;
      if (stage === 'method' || stage === 'steps') s.help = true;
      if (save()) render(target);
    }
    function done(result, raw) {
      s.result = result;
      s.attempt = raw;
      advance('done','status');
    }
    function heading(text, id) {
      const h = tag('h3','',text);
      h.tabIndex = -1;
      h.id = id;
      return h;
    }
    function progress() {
      return (s.round >= 3 ? 'Знакомый пример' : 'Задача') +
        ' ' + (s.round%3+1) + ' из 3' + (s.help ? ' · с помощью' : '');
    }
    function render(target) {
      body.inert = false;
      const title = tag('h2','',q.title);
      title.id = 'title';
      title.tabIndex = -1;
      body.replaceChildren(tag('div','eyebrow',progress()),title,tag('p','prompt',q.prompt));
      if (q.figure) {
        const fig = tag('figure');
        fig.innerHTML = q.figure; // Only the static, bundled SVG generators.
        body.append(fig);
      }
      if (s.stage === 'done') result();
      else if (s.stage === 'method') methods();
      else if (s.stage === 'steps') steps();
      else {
        answer(false);
        const row = tag('div','row');
        row.append(action('Выбрать способ',()=>advance('method','method')),
          action('Подсказка к первому шагу',()=>{s.wrong=false;s.hint=true;advance('steps','step');}));
        body.append(row);
      }
      const focus = body.querySelector('#'+target);
      if (target === 'title') dialog.scrollTop = 0;
      if (dialog.open && target === 'title') return focusStart(dialog);
      if (dialog.open && focus) {
        focus.focus({preventScroll:true});
        focus.scrollIntoView({block:'nearest'});
      }
    }
    function answer(guided) {
      const k = guided ? 'work' : 'draft';
      const lastStep = guided && s.step === q.steps.length-1;
      const form = tag('form');
      const label = tag('label','',(guided && !lastStep ? 'Ответ на шаг' : 'Ответ ко всей задаче') +
        ((!guided || lastStep) && q.unit ? ', ' + q.unit : ''));
      const input = tag('input');
      input.id = 'value';
      input.type = 'text';
      input.autocomplete = 'off';
      input.maxLength = 60;
      input.value = s[k];
      input.placeholder = 'Число или дробь';
      input.setAttribute('aria-describedby','message');
      label.htmlFor = 'value';
      const line = tag('div','entry');
      const check = tag('button','primary',guided && !lastStep ? 'Проверить шаг' : 'Проверить');
      check.type = 'submit';
      line.append(input,check);
      const msg = tag('div','feedback');
      msg.id = 'message';
      msg.setAttribute('role','status');
      form.append(label,line,msg);
      body.append(form);
      const resume = action('Продолжить со второго шага',()=>{
        if (guided || !explain()?.first) return;
        s.step = 1;
        s.wrong = s.hint = false;
        s.work = '';
        advance('steps','step');
      });
      resume.hidden = true;
      form.append(resume);
      const explain = () => feedback(q,input.value,guided ? s.step : -1,s.hint);
      function show(error) {
        if (error.part) {
          msg.replaceChildren(tag('strong','','Число подходит к этому шагу'),tag('div','',error.part),
            tag('strong','','Дальше'),tag('div','',error.message));
        } else msg.textContent = error.message;
        input.setAttribute('aria-invalid','true');
        resume.hidden = !error.first;
        body.querySelector('.eyebrow').textContent = progress();
      }
      if (s.wrong) {
        const previous = explain();
        if (previous) show(previous);
      }
      input.oninput = () => {
        s[k] = input.value;
        s.wrong = false;
        resume.hidden = true;
        msg.replaceChildren();
        input.removeAttribute('aria-invalid');
        save();
      };
      form.onsubmit = event => {
        event.preventDefault();
        const raw = input.value;
        s[k] = raw;
        const error = explain();
        if (error) {
          if (!error.format) {
            s.mistake = true;
            s.wrong = true;
            if (error.help) s.help = true;
          }
          if (!save()) return;
          show(error);
          input.focus();
          input.select();
          (resume.hidden ? msg : resume).scrollIntoView({block:'nearest'});
          return;
        }
        s.wrong = false;
        if (!guided || lastStep) {
          done(s.help ? 'help' : s.round >= 3 ? 'repeat' : s.mistake ? 'corrected' : 'alone',raw);
        } else {
          s.step++;
          s.hint = false;
          s.work = '';
          advance('steps','step');
        }
      };
    }
    function methods() {
      body.append(heading('С чего начнёшь?','method'));
      for (const id of choices) {
        const [method,reason] = q.methods[id];
        const picked = s.picked.includes(id);
        const btn = action(method,()=>{
          if (!s.picked.includes(id)) s.picked.push(id);
          if (!id) { s.wrong=false;advance('steps','step'); }
          else if (save()) render('why'+id);
        },'method');
        btn.disabled = picked;
        body.append(btn);
        if (picked) {
          const why = tag('p','feedback',reason);
          why.tabIndex = -1;
          why.id = 'why'+id;
          body.append(why);
        }
      }
      body.append(action('Перейти к шагам',()=>{s.wrong=false;advance('steps','step');}));
    }
    function steps() {
      if (s.picked.includes(0)) body.append(tag('p','good',q.methods[0][0]+'. '+q.methods[0][1]));
      q.steps.slice(0,s.step).forEach((step,i)=>body.append(tag('p','good','✓ '+(i+1)+'. '+step[3])));
      const step = q.steps[s.step];
      body.append(heading('Шаг '+(s.step+1)+' из '+q.steps.length+'. '+step[0],'step'));
      if (s.hint) body.append(tag('p','hint',step[1]));
      answer(true);
      const row = tag('div','row');
      if (!s.hint) row.append(action('Подсказка',()=>{s.hint=true;advance('steps','step');}));
      row.append(action('Показать решение',()=>done('shown',''),'plain'));
      body.append(row);
    }
    function result() {
      const title = {
        shown:'Разбор открыт. Попробуй другое условие.',
        help:'Верно с помощью. Теперь попробуй без неё.',
        alone:'Верно с первой попытки!',
        corrected:'Верно после исправления.',
        repeat:'Знакомый пример решён ещё раз.'
      }[s.result];
      body.append(heading(title,'status'));
      if (s.result === 'shown') q.steps.forEach((step,i)=>body.append(tag('p','good',(i+1)+'. '+step[3])));
      body.append(tag('p','solution',q.solution));
      body.append(tag('p','muted','Это тренировка одного навыка. Баллы за экзаменационное задание не выставляются.'));
      const row = tag('div','row');
      row.append(action(s.round >= 2 ? 'Повторить знакомый пример' : 'Решить другую задачу',()=>{
        s = fresh(s.round+1);
        q = task(false);
        choices = order();
        advance('try','title');
      },'primary'));
      if (fromHub && lesson(key)) {
        const link = tag('a','continue','Открыть тему в курсе →');
        link.href = lesson(key);
        row.append(link);
      } else row.append(action(fromHub ? 'К курсу' : 'Вернуться к уроку',()=>dialog.close()));
      body.append(row);
    }
    start();
  }
  if (typeof module !== 'undefined') module.exports = {read,matches,feedback};
  else root.ProfilePractice = {prepare, canResume(key) {
    // The full check needs the loaded bank. Never replace an unfamiliar
    // draft with a fresh state merely by opening a number.
    try {
      const state = JSON.parse(localStorage.getItem(storage+key));
      return valid(state, root.ProfileRehearsals[key]) && !state.result;
    } catch { return false; }
  }};
})(globalThis);
