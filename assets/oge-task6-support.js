/* Public OGE #6. Add advice beside the trainer's feedback, without changing
   its marks, handlers, stored work, step state or assessment rules. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (self !== top || location.pathname !== '/trainers/oge-task6-fractions.html' ||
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
  byId('stats').after(note);

  function update(feedback, step) {
    const id = step ? 'task6-step-advice' : 'task6-advice';
    const field = byId(step ? 'stepAnswer' : 'ans');
    const parsed = field && parseInput(field.value);
    let text = '', task, plan, item;
    if (!step && feedback.classList.contains('ok')) byId('task6-step-advice')?.remove();
    if (feedback.textContent && feedback.classList.contains('bad') && !field?.readOnly && parsed?.ok) {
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
    tip.id = id;
    tip.className = 'session-note';
    tip.setAttribute('role', 'status');
    if (!tip.isConnected) feedback.after(tip);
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
    const advice = tip.firstChild;
    if (trap) import('/likbez/course-links.js').then(({offer}) => {
      if (!advice?.isConnected) return;
      offer(tip, trap, rememberGuidance);
      keepVisible();
    }, () => {});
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
