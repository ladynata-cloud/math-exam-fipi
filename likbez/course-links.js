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

export function offer(host, trap, onOpen) {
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

// The public navigator loads this only for task 8. Its native checker runs before
// the click bubbles here. Leave its scores and the separate quiz untouched.
export function installPowerPractice() {
  if (restricted || location.pathname !== '/trainers/oge-task8-powers-roots.html') return;
  document.addEventListener('click', event => {
    const row = event.target.closest('#view-mar .ck,#view-step .ck')?.parentElement;
    const feedback = row?.querySelector('.fb.no');
    if (!feedback || typeof parseAns !== 'function') return;
    const values = [...row.querySelectorAll('input.ans')].map(input => parseAns(input.value));
    if (!values.length || !values.every(Boolean)) return;
    const expression = row.closest('.mtask')?.querySelector('.expr') || document.getElementById('stepExpr');
    if (!expression?.querySelector('sup')) return;
    const trap = values.some(value => value.n < 0n) || expression.textContent.includes('(−') ? 'powers' :
      [...expression.querySelectorAll('sup')].some(power => power.textContent.includes('−')) ? 'minus-minus' : null;
    const note = feedback.firstChild;
    if (trap && note?.isConnected) offer(feedback,trap);
  });
  document.addEventListener('input', event => {
    if (event.target.matches('#view-mar input.ans,#view-step input.ans'))
      event.target.closest('.mrow,.row')?.querySelector('[data-arithmetic]')?.remove();
  });
}
