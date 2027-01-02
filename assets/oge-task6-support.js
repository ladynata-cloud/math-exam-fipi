/* Public OGE #6. Add advice beside the trainer's feedback, without changing
   its marks, handlers, stored work, step state or assessment rules. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const standalone = document.currentScript?.dataset.oge6Support === 'v1' ||
    (location.protocol==='file:' && document.body?.dataset.ogeFoundation==='6');
  if (self !== top || (!standalone && location.pathname !== '/trainers/oge-task6-fractions.html') ||
      window.MathExamBookEdition || window.OgeCourseSharedMode || window.MathExamLearning?.managed ||
      params.getAll('mode').some(x => ['exam','teacher'].includes(x)) ||
      ['board','teacher','learning','groupLesson','g7-board','room','exam','embed','embedded','offline','preview','print']
        .some(name => params.has(name)) ||
      typeof Task6Hints === 'undefined' || typeof parseInput !== 'function' ||
      !document.getElementById('card') || document.getElementById('task6-credit')) return;

  // Use the exact rational operands of the current step. A plausible mistake
  // is a reason to ask a question, not a claim about the learner's thought.
  function stepAdvice(step,value){
    const [a,b]=step.audit.args;
    const fmt=([n,d])=>d===1n?String(n):n+'/'+d;
    const [n,d]=value;
    const same=x=>n*x[1]===d*x[0];
    if(n*step.expected[1]===-d*step.expected[0])return step.kind==='sub'?'Проверь порядок вычитания. Из какого числа вычитается второе?':'Проверь знак. Каким он должен быть после этого действия?';
    switch(step.kind){
      case 'lcm':{
        if(n%d||n/d<=0n)return 'Общий знаменатель — целое число больше нуля.';
        const k=n/d;
        if(k%a[0]===0n&&k%b[0]===0n)return 'Общий знаменатель подходит, но можно взять меньше. Найди первое общее кратное.';
        const test=k%a[0]?a[0]:b[0];
        return 'Делится ли '+k+' на '+test+' без остатка? Ищи первое число, кратное и '+a[0]+', и '+b[0]+'.';
      }
      case 'gcd':
        if(n%d||n/d<=0n)return 'Нужен положительный целый делитель.';
        if(a[0]%(n/d)===0n&&b[0]%(n/d)===0n)return 'Это общий делитель. Сократи на него и проверь, можно ли сократить ещё.';
        return 'Раздели '+fmt(a)+' и '+fmt(b)+' на своё число. В обоих случаях должно получиться целое.';
      case 'numerator':return same(a)?'Получилась вся дробь. Запиши только верхнее число.':'Проверь, какое число стоит над дробной чертой после сокращения.';
      case 'mul':
        if(step.answerLabel==='Числитель'&&same(b))return 'Это один из множителей. Найди произведение для нового числителя.';
        if(same(a)||same(b))return 'Это один из множителей. Умножь его на второй, сохраняя знак.';
        if(a[0]===0n||b[0]===0n)return 'Что получится, если один из множителей равен нулю?';
        return 'Раздели своё произведение на '+fmt(b)+'. Должно получиться '+fmt(a)+'.';
      case 'div':
        if(step.answerLabel==='Обратная дробь')return 'Умножь введённое число на исходную дробь. У взаимно обратных чисел произведение равно 1.';
        return 'Умножь свой ответ на '+fmt(b)+'. Получится ли делимое '+fmt(a)+'?';
      case 'sub':
          return 'Проверка сложением. Прибавь к своему ответу '+fmt(b)+'. Должно получиться '+fmt(a)+'.';
      case 'add':return 'Вычти из своего ответа второе слагаемое '+fmt(b)+'. Получится ли первое число '+fmt(a)+'?';
      case 'pow':return 'Проверь показатель степени. Сколько одинаковых множителей в произведении?';
      default:return step.note||step.prompt;
    }
  }
  function fractionAdvice(task,value,plan){
    const [n,d]=value,[a,b]=plan.final;
    if(task.mode==='numerator'){
      if(eqFrac(value,a,b))return 'Дробь найдена. В ответ запиши только её числитель.';
      if(eqFrac(value,b,1))return 'Это знаменатель несократимой дроби. Какое число осталось над чертой?';
      if(n%d===0n&&a!==0n&&n/d!==0n&&(n/d)%a===0n&&(n/d)/a>1n)
        return 'Проверь сокращение. Делятся ли оба числа в дроби на один и тот же делитель?';
    }
    const tree=Task6Hints.parse(task.html);
    if(eqFrac(value,-plan.answer[0],plan.answer[1])){
      if(tree.op==='-')return 'Проверь знак разности. Какое число больше, уменьшаемое или вычитаемое?';
      if(tree.op==='*'||tree.op==='/')return 'Проверь знак результата. У исходных чисел одинаковые или разные знаки?';
      if(tree.op==='+')return 'Проверь знак суммы. При разных знаках сравни модули слагаемых.';
      return 'Сверь знак результата со знаком перед скобками или дробью.';
    }
    if(tree.kind==='binary'&&(tree.op==='+'||tree.op==='-')){
      const [ln,ld]=Task6Hints.evaluate(tree.left),[rn,rd]=Task6Hints.evaluate(tree.right);
      const sign=tree.op==='+'?1n:-1n;
      if(ld!==rd&&ld+sign*rd!==0n&&eqFrac(value,ln+sign*rn,ld+sign*rd))
        return 'Проверь дробные доли. Знаменатели '+ld+' и '+rd+' задают разный размер частей. К какому общему знаменателю их можно привести?';
      if(eqFrac(value,ln*rd-sign*rn*ld,ld*rd))return 'Проверь действие между дробями. В выражении стоит '+(sign===1n?'плюс.':'минус.');
      if(task.mode!=='numerator'&&ld!==rd&&eqFrac(value,ln+sign*rn,b))
        return 'Проверь новые числители. Во сколько раз изменился каждый знаменатель? Во столько же раз меняется его числитель.';
    }
    const first=plan.steps[0];
    if(first.kind==='lcm'){
      const [u,v]=first.audit.args;
      return 'Начни с общего знаменателя. Какое наименьшее число делится и на '+u[0]+', и на '+v[0]+'?';
    }
    return 'Проверь первое действие. '+first.prompt+(first.note?' '+first.note:'');
  }

  const byId = id => document.getElementById(id);
  const note = document.createElement('p');
  note.id = 'task6-credit';
  note.className = 'session-note';
  note.textContent = 'Самостоятельно можно решить с первой попытки или исправить ошибку без подсказки. Оба результата входят в серию. Пошаговая подсказка и показ ответа учитываются отдельно.';
  note.dataset.bridgeUi='1';
  byId('stats').after(note);

  // Bundle the optional offer so a partial export never requests a missing module.
  // The release check compares this slice to likbez/course-links.js.
  const offerPractice = (() => {
// Optional arithmetic practice stays separate from the assignment and its marks.
const query = new URLSearchParams(location.search);
const managed = ['board', 'teacher', 'learning', 'groupLesson', 'g7-board', 'room',
  'exam', 'embed', 'embedded', 'preview', 'offline', 'print', 'selftest'];
const restricted = self !== top || !/^https?:$/.test(location.protocol) || window.MathExamBookEdition ||
    window.OgeCourseSharedMode || managed.some(key => query.has(key)) ||
    query.getAll('mode').some(mode => ['exam', 'teacher'].includes(mode));

const routes = {
  'heavy-nodes': ['tablica-umnozheniya', 'Таблица умножения и деления'],
  'zero-multiplier': ['umnozhenie-stolbikom', 'Умножение столбиком'],
  'trial-digit': ['delenie-ugolkom', 'Деление на двузначное число'],
  'zero-mid': ['delenie-ugolkom', 'Ноль в частном'],
  'decimal-tail': ['delenie-ugolkom', 'Деление до десятичной дроби'],
  'decimal-shift': ['delenie-ugolkom', 'Перенос запятой при делении'],
  'lcm-denom': ['obyknovennye-drobi', 'Общий знаменатель'],
  cancel: ['obyknovennye-drobi', 'Сокращение перед умножением'],
  'minus-minus': ['otricatelnye-chisla', 'Счёт со знаками'],
  brackets: ['otricatelnye-chisla', 'Минус перед скобками'],
  powers: ['otricatelnye-chisla', 'Знак и степень']
};

// Keep the original page mounted, including unsaved answers and open hints.
function openSession(url, title) {
  const dialog = document.createElement('dialog');
  dialog.dataset.bridgeUi='1';
  dialog.setAttribute('aria-label', title);
  let pushed=false;
  function leave() {
    pushed=false;
    dialog.close();
  }
  dialog.style.cssText = 'margin:auto;padding:0;border:0;background:#fafdfb;width:min(100vw,1000px);max-width:100vw;height:100vh;height:min(100dvh,960px);max-height:100vh;overflow:hidden;box-shadow:0 0 0 100vmax #122a3966';
  const close = document.createElement('button');
  close.type = 'button';
  close.style.cssText = 'display:block;width:100%;margin:0;border:0;border-radius:0;background:#163c42;color:white;font:600 16px system-ui;cursor:pointer;padding:0;height:44px;min-height:44px';
  close.textContent = '← Вернуться к заданию';
  close.onclick = () => dialog.close();
  const frame = document.createElement('iframe');
  frame.style.cssText = 'display:block;width:100%;height:calc(100% - 44px);border:0';
  frame.name = 'likbez-lesson';
  frame.title = title;
  url.searchParams.set('embed', '1');
  // Keep a working exit even if the trainer fails to load.
  frame.onload = () => {
    const back = frame.contentDocument?.getElementById('back');
    const ready = back && back.href === new URL(url.searchParams.get('from'), location.origin).href;
    close.style.display = ready ? 'none' : 'block';
    frame.style.height = ready ? '100%' : 'calc(100% - 44px)';
    if (ready) frame.focus();
  };
  frame.src = url.href;
  function onReturn(event) {
    if (event.origin === location.origin && event.source === frame.contentWindow &&
        event.data?.type === 'mathexam-likbez-return') dialog.close();
  }
  window.addEventListener('message', onReturn);
  dialog.addEventListener('close', () => {
    window.removeEventListener('popstate',leave);
    if(pushed && history.state?.task6Overlay)history.back();
    window.removeEventListener('message', onReturn);
    dialog.remove();
  }, {once:true});
  dialog.append(close, frame);
  document.body.append(dialog);
  dialog.showModal();
  try{
    history.pushState({...history.state,task6Overlay:true},'');
    pushed=true;
    window.addEventListener('popstate',leave,{once:true});
  }catch{}
}

function offer(host, trap, onOpen) {
  if (restricted || !host?.isConnected || host.querySelector('[data-arithmetic]') || !Object.hasOwn(routes, trap) || window.MathExamLearning?.managed) return;
  const [trainer, title] = routes[trap];
  const url = new URL('/trainers/' + trainer + '-trainer.html', location.origin);
  // Only the public lesson route can leave the course. Never pass room or learner data.
  const route = /^#(?:(?:lesson[=/]|practice\/)[a-z0-9/-]+|math-literacy)$/i.test(location.hash) ? location.hash : '';
  const course = query.get('course');
  const source = ['vilenkin5','vilenkin6'].includes(course) ? '?course=' + course :
    query.get('practice') === 'recovery' ? '?practice=recovery' : '';
  url.searchParams.set('trap', trap);
  if (trainer === 'otricatelnye-chisla') url.searchParams.set('mode', 'blind');
  url.searchParams.set('count', '5');
  url.searchParams.set('from', location.pathname + source + route);
  const link = document.createElement('a');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener';
  link.dataset.arithmetic = trap;
  link.style.cssText = 'display:flex;align-items:center;box-sizing:border-box;width:fit-content;max-width:100%;min-height:44px;margin:8px 0 0;padding:8px 12px;background:#e6f3ee;border-radius:9px;color:#185742;font:600 15px/1.4 system-ui;text-decoration:underline;text-underline-offset:3px;white-space:normal';
  link.textContent = title + (trap === 'heavy-nodes' ? ' · 5 троек →' : ' · 5 примеров →');
  link.addEventListener('click', event => {
    if (onOpen && onOpen() === false) return event.preventDefault();
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        !window.HTMLDialogElement?.prototype.showModal) return;
    event.preventDefault();
    openSession(new URL(url), title);
  });
  host.append(link);
}

    return offer;
  })();

  const controls=document.createElement('div');
  controls.dataset.bridgeUi='1';
  byId('card').after(controls);
  const manual=document.createElement('button');
  manual.dataset.bridgeUi='1';
  manual.type='button';
  manual.id='task6-manual-help';
  manual.className='b-ghost';
  manual.textContent='Показать опору к этой задаче';
  manual.onclick=()=>{
    if(!window.MathExamBridge?.enabled() || answeredCur)return;
    if(byId('hintPanel').hidden)byId('hintToggle').click();
    byId('hintPanel').scrollIntoView({block:'nearest'});
  };
  if(!window.MATHEXAM_BRIDGE_OFF && !task6Lesson)byId('settings')?.append(manual);

  function update(feedback, step) {
    const id = step ? 'task6-step-advice' : 'task6-advice';
    const field = byId(step ? 'stepAnswer' : 'ans');
    const parsed = field && parseInput(field.value);
    let text = '', task, plan, item;
    if (!step && feedback.classList.contains('ok')) byId('task6-step-advice')?.remove();
    const taskId=order[pos];
    const error=feedback.textContent && feedback.classList.contains('bad') && !field?.readOnly && parsed?.ok;
    if (!step) {
      byId('task6-ask')?.remove();
      if (error && !guidedTasks.has(taskId)) {
        const ask=document.createElement('button');
        ask.dataset.bridgeUi='1';
        ask.id='task6-ask';
        ask.type='button';
        ask.className='b-ghost';
        ask.textContent='Наводящий вопрос по моему ответу';
        ask.addEventListener('click',()=>{
          if(!ask.isConnected || order[pos]!==taskId || field.readOnly || !feedback.classList.contains('bad'))return;
          rememberGuidance();
          window.MathExamBridge?.mark('oge6:'+taskId,'hint',{assisted:true});
          update(feedback,false);
          field.focus({preventScroll:true});
          byId('task6-advice')?.scrollIntoView({block:'nearest'});
        });
        controls.append(ask);
      }
    }
    if (error && (step ? hintSessions[taskId]?.open && !byId('hintPanel')?.hidden : guidedTasks.has(taskId))) {
      task = TASKS[order[pos]];
      const session = hintSessions[order[pos]];
      plan = step ? session?.plan : task && Task6Hints.plan(task);
      item = plan?.steps[step ? session.index : 0];
      if (item) text = step ? stepAdvice(item, parsed.value) : fractionAdvice(task, parsed.value, plan);
    }
    const tip = byId(id) || document.createElement('p');
    if (!text) {
      tip.remove();
      return;
    }
    rememberGuidance();
    window.MathExamBridge?.mark('oge6:' + order[pos], 'explanation');
    tip.id = id;
    tip.className = 'session-note';
    tip.setAttribute('role', 'status');
    tip.dataset.bridgeUi='1';
    if (!tip.isConnected) { if(step)feedback.after(tip);else controls.append(tip); }
    tip.textContent = text;
    const [n,d] = step ? item.expected : plan.answer;
    const opposite = n !== 0n && eqFrac(parsed.value, -n, d);
    const family = Task6Labs.family(item);
    const trap = opposite ? 'minus-minus' :
      family === 'lcm' ? 'lcm-denom' :
      family === 'gcd' || family === 'reciprocal' ? 'cancel' :
      family === 'decimal' && /делимое|делитель/.test(item.prompt) ? 'decimal-shift' :
      family === 'div' && item.expected[1] !== 1n && task.term ? 'decimal-tail' :
      family === 'mul' && item.audit.args.every(([num,den]) => den === 1n && num >= 2n && num <= 9n) ? 'heavy-nodes' : null;
    if (trap && !standalone) offerPractice(tip, trap, rememberGuidance);
    // Keep the learner's caret. Only a check from this field or its button
    // should move the page, never a restored draft or a background update.
    const button = byId(step ? 'stepCheck' : 'check');
    function keepVisible() {
      if (!tip.isConnected || tip.firstChild?.textContent !== text || !tip.getClientRects().length ||
          (document.activeElement !== field && document.activeElement !== button)) return;
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop || 0;
      const bottom = top + (viewport?.height || window.innerHeight);
      const bounds = tip.getBoundingClientRect();
      if (bounds.bottom > bottom || bounds.top < top)
        tip.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    }
    if (document.activeElement === field || document.activeElement === button) requestAnimationFrame(keepVisible);
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#hintToggle') && byId('mark')) {
      if(byId('hintPanel')?.hidden)byId('task6-advice')?.remove();
      else update(byId('mark'), false);
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'ans') {byId('task6-advice')?.remove();byId('task6-ask')?.remove();}
  });
  // Both keyboard and button submissions change these two live regions.
  // Listen only to completed checks, never to typing or an empty hint panel.
  new MutationObserver(changes => {
    for (const target of new Set(changes.map(change => change.target))) {
      if (!target.isConnected) continue;
      if (target.id === 'mark') update(target, false);
      if (target.id === 'stepFeedback') update(target, true);
    }
  }).observe(byId('card'), {childList:true, subtree:true});
})();
