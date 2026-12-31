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
  // Classify exact fractions, including a negative denominator. A repeated
  // value may be written differently on the next attempt.
  function parameterFeedback(q, value, step, repeat) {
    const {sum,limit} = q.parameterRoots;
    const [n,d] = value[1] > 0n ? value : value.map(v=>-v);
    const top = BigInt(limit)*d;
    if (step === 0) return {help:true,message:repeat
      ? `Если один из корней нулевой, подставь x = 0 в x² − ${sum}x + a = 0. Что осталось слева?`
      : 'Сейчас нужен параметр, при котором произведение корней равно нулю. Вырази его по теореме Виета.'};
    if (step === 1) return {help:true,message:repeat
      ? `Сравни коэффициенты в (x − ${sum/2})² и x² − ${sum}x + a. Какой свободный член нужен для полного квадрата?`
      : (n === 0n ? 'Это ответ на предыдущий шаг. ' : '') + q.steps[1][1]};
    if (n === top) {
      if (!repeat) return {message:q.mistake[1],help:true,first:false};
      return {
        message:`Подставь a = ${limit}. Получается (x − ${sum/2})² = 0. Сколько разных значений x подходит?`,
        probe:`Есть только x = ${sum/2}. Эта граница не входит. Возьми ближайшее целое слева и проверь его.`,
        help:true
      };
    }
    if (n === 0n) return {
      first:step < 0,part:q.steps[0][0],help:true,
      context:repeat
        ? `При a = 0 корни 0 и ${sum}. Нуль не положителен. Теперь по условию D > 0 найди правую границу.`
        : `При a = 0 получаем x(x − ${sum}) = 0. Один корень нулевой. Нужен положительный параметр.`,
      message:q.steps[1][0]
    };
    if (n < 0n) return {help:true,message:repeat
      ? `По Виету x₁x₂ = a. Отрицательное произведение означает разные знаки. Какой знак нужен у a?`
      : 'Могут ли два положительных числа иметь отрицательное произведение? Проверь знак a.'};
    if (n > top) return {help:true,message:repeat
      ? `Запиши (x − ${sum/2})² = ${limit} − a. Может ли квадрат быть отрицательным?`
      : `При таком a дискриминант ${sum*sum} − 4a отрицателен. Найди, где он меняет знак.`};
    if (n%d !== 0n) return {help:true,message:repeat
      ? `На оси отметь интервал (0; ${limit}). Какая последняя целая точка строго внутри него?`
      : 'Корни подходят, но параметр в условии должен быть целым. Найди самое большое допустимое целое.'};
    return {help:true,message:repeat
      ? `Реши неравенство ${sum*sum} − 4a > 0. Какая целая точка ближе всего к правой границе слева?`
      : 'Оба корня положительны и различны. Проверь, сохранятся ли эти условия, если увеличить a на единицу.'};
  }
  // A number can have several roles. Prefer the actual goal and the
  // exercise-specific diagnostic. Never infer that earlier steps were done.
  function feedback(q, raw, step = -1, hint = false, repeat = false) {
    const guided = step >= 0;
    const expected = guided ? q.steps[step][2] : q.answer;
    const value = read(raw);
    if (!value) return {message:formatAdvice(raw), format:true};
    if (matches(raw,expected)) return null;
    if (q.parameterRoots) return parameterFeedback(q,value,step,repeat || hint);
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
      // Loading the practice can outlast the previous dialog’s close event.
      // Let the browser remember this opener for synchronous keyboard return.
      if (trigger.isConnected) trigger.focus({preventScroll:true});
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
  function run(dialog, {ids, key, fill, last, change, fromHub, guardSwitch, resumeFailed, complement}) {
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
      if (s.stage === 'try' && s.wrong && (q.recovery || q.parameterRoots) && feedback(q,s.draft)?.help)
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
        if (q.parameterRoots) {
          const label = tag('label','','Как обоснуешь, что это самое большое подходящее число?');
          const note = tag('textarea');
          label.htmlFor = note.id = 'reason';
          note.rows = 2;
          note.maxLength = 1000;
          note.style.cssText = 'font:inherit;width:100%;padding:8px;border:1px solid #759b99;border-radius:12px;resize:vertical';
          note.value = typeof s.reason === 'string' ? s.reason.slice(0,1000) : '';
          note.oninput = () => { s.reason = note.value; save(); };
          body.append(label,note,tag('p','muted','Черновик по желанию. Проверяется только число. Довод можно сверить после ответа.'));
        }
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
    function answer(guided, singleStep) {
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
      input.setAttribute('aria-describedby',singleStep ? 'step message' : 'message');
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
      const step = guided ? s.step : -1;
      const explain = () => feedback(q,input.value,step,s.hint,s.retry?.repeat === true);
      function show(error) {
        if (error.part) {
          msg.replaceChildren(tag('strong','','Число подходит к этому шагу'),tag('div','',error.part),
            ...(error.context ? [tag('div','',error.context)] : []),
            tag('strong','','Дальше'),tag('div','',error.message));
        } else msg.textContent = singleStep && !error.format ? singleStep.hint : error.message;
        if (error.probe) {
          const row = tag('div','row');
          const reason = tag('p');
          row.append(...['Одно','Два'].map((word,i)=>action(word,()=>{
            reason.className = i ? 'hint' : 'good';
            reason.textContent = (i ? 'Совпавшие корни считаем один раз. ' : 'Верно. ') + error.probe;
            reason.scrollIntoView({block:'nearest'});
          })));
          msg.append(row,reason);
        }
        input.setAttribute('aria-invalid','true');
        resume.hidden = !error.first;
        if (!singleStep) body.querySelector('.eyebrow').textContent = progress();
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
        if (!singleStep) save();
      };
      form.onsubmit = event => {
        event.preventDefault();
        const raw = input.value;
        s[k] = raw;
        if (q.parameterRoots) {
          const value = read(raw);
          if (value) {
            const previous = s.retry?.step === step && typeof s.retry.raw === 'string' && read(s.retry.raw);
            const repeat = Boolean(previous && previous[0]*value[1] === value[0]*previous[1]);
            s.retry = {step,raw,repeat};
          }
        }
        const error = explain();
        if (error) {
          if (!error.format) {
            s.mistake = true;
            s.wrong = true;
            if (error.help) s.help = true;
          }
          if (!singleStep && !save()) return;
          show(error);
          input.focus();
          input.select();
          (resume.hidden ? msg : resume).scrollIntoView({block:'nearest'});
          return;
        }
        s.wrong = false;
        if (singleStep) {
          const success = heading('Верно. ' + singleStep.why, 'status');
          form.replaceWith(success,action('Вернуться к уроку',()=>dialog.close(),'primary'));
          success.focus();
          return;
        }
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
    function parameterTransfer() {
      const {sum,limit} = q.parameterRoots;
      const [question,expected,hint,why] = [
        ['Корни должны иметь разные знаки. Какое наибольшее целое a подойдёт?',-1,
         'Проверь знак произведения. Подходит ли нуль?',
         'Нужно a < 0. При этом D > 0 автоматически, а произведение отрицательно. Наибольшее такое целое равно −1.'],
        ['Сколько целых a дают два различных неотрицательных корня?',limit,
         'Теперь разрешён нулевой корень. Проверь обе границы заново.',
         `Подходят целые от 0 до ${limit-1} включительно. При нуле один корень равен нулю, при a = ${limit} корни совпадут. Всего ${limit} значений.`],
        ['Сколько целых a дают два различных отрицательных корня?',0,
         'Какой знак будет у суммы двух отрицательных чисел?',
         `Сумма корней равна ${sum} при любом a. Двух отрицательных корней быть не может. Таких значений нет.`]
      ][s.round%3];
      const box = tag('details');
      const line = tag('div','entry');
      const label = tag('label','',question);
      const input = tag('input');
      input.id = label.htmlFor = 'transfer';
      input.maxLength = 60;
      const note = tag('p');
      note.setAttribute('role','status');
      const check = () => {
        const ok = matches(input.value,expected);
        note.className = ok ? 'good' : 'hint';
        note.textContent = ok ? 'Верно. '+why : read(input.value) ? hint : formatAdvice(input.value);
      };
      input.onkeydown = e=>{if(e.key==='Enter'){e.preventDefault();check();}};
      input.oninput = ()=>{note.textContent='';note.className='';};
      line.append(input,action('Проверить себя',check));
      box.append(tag('summary','','Измени одно условие и проверь себя'),label,line,note,
        action('Сверить рассуждение',()=>{note.className='hint';note.textContent=why;},'plain'));
      body.append(box,tag('p','muted',s.help || s.mistake
        ? 'Завтра реши другое условие без подсказок. Объясни, какие границы входят в ответ.'
        : 'Через три дня повтори на новом условии. Запиши доказательство до проверки числа.'));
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
      if (q.parameterRoots && typeof s.reason === 'string' && s.reason.trim())
        body.append(tag('p','','Твой довод — '+s.reason.slice(0,1000)));
      body.append(tag('p','solution',q.solution));
      if (q.parameterRoots) {
        body.append(tag('p','','Сверь довод. Ты объяснил, почему границы не входят, оба корня положительны и большее целое не подойдёт?'));
        parameterTransfer();
      }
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
    // A one-step detour must not load or replace a separate, possibly
    // unfinished full exercise. The menu and the full exercise still use start().
    if (complement) q = root.ProfileRehearsals[key](0);
    if (q?.complementStep) {
      const step = q.complementStep;
      s = {...fresh(0), help:true};
      const title = tag('h2','',step.title);
      title.id = 'title';
      title.tabIndex = -1;
      body.append(tag('div','eyebrow','Один шаг · с помощью'),title,heading(step.prompt,'step'));
      answer(true,step);
      body.append(action('Открыть полную тренировку',start,'plain'));
    } else start();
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
