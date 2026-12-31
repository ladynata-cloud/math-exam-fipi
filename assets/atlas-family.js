/* An optional next step for families. The trainer owns all checking and feedback.
   Never infer success from a score, a saved attempt, a correct substep or a reveal. */
(() => {
  'use strict';
  if (window.top !== window || !/^https?:$/.test(location.protocol) || location.search ||
      window.OgeCourseSharedMode || window.OgeGeometryBoardMode || window.MathExamLearning?.managed ||
      window.MathExamBookEdition || document.body?.dataset.profileBoard) return;
  const profile = /^\/ege-profil\/part-two\/(?:index\.html)?$/.test(location.pathname);
  const oge = {
    '/trainers/oge-task20-equations.html': 20,
    '/trainers/oge-task21-word-problems.html': 21,
    '/trainers/oge-task22-functions-graphs.html': 22,
    '/trainers/oge-task23-geometry-calculations.html': 23,
    '/trainers/oge-task24-proofs.html': 24,
    '/trainers/oge-task25-geometry.html': 25
  }[location.pathname];
  if (!oge && !profile) return;

  // One non-modal invitation per page. It disappears with the completed task.
  const listeners = new AbortController();
  const options = {capture:true, signal:listeners.signal};
  function offer(parent) {
    if (!parent?.isConnected || listeners.signal.aborted || document.getElementById('atlas-family')) return;
    listeners.abort();
    const style = document.createElement('style');
    style.textContent = `
      #atlas-family {box-sizing:border-box;max-width:44rem;margin:20px 0 0;padding:14px 16px;
        border:1px solid #c8d6ce;border-radius:12px;background:#fcfaf5;color:#142e42;
        font:16px/1.45 system-ui,sans-serif;text-align:left;overflow-wrap:anywhere}
      #atlas-family p {margin:0;color:inherit;font:inherit}
      #atlas-family div {display:flex;flex-wrap:wrap;gap:0 18px;align-items:center;margin-top:4px}
      #atlas-family a,#atlas-family button {display:inline-flex;align-items:center;min-height:44px;
        padding:4px 0;font:600 15px/1.35 system-ui,sans-serif;background:none;border:0;
        color:#06665c;text-decoration:underline;text-underline-offset:3px;cursor:pointer;white-space:normal}
      #atlas-family button {color:#445d71;margin-left:auto}
      #atlas-family :focus-visible {outline:3px solid #95460d;outline-offset:3px}
      @media print {#atlas-family {display:none}}
    `;
    const box = document.createElement('aside');
    box.id = 'atlas-family';
    box.setAttribute('aria-label','Родителям');
    box.innerHTML = `<p><strong>Родителям.</strong> Спросите, какой шаг был самым трудным. На занятии с Натальей Алябьевой можно разобрать этот переход и проверить запись решения.</p>
      <div><a href="/lessons/">Занятия с преподавателем</a>
      <a href="/lessons/diagnostika/">Бесплатная диагностика · 4 задачи</a>
      <button type="button">Скрыть</button></div>`;
    const close = box.querySelector('button');
    document.head.append(style);
    parent.append(box);
    if (profile) {
      let timer;
      // Same enrolment deadline as /lessons/. Recheck on back/forward cache restore.
      const until = Date.parse('2027-01-04T15:00:00+07:00');
      const winter = document.createElement('a');
      winter.href = '/lessons/january-2027/';
      winter.textContent = 'Профильный ЕГЭ · 4–9 января 2027 · 4 400 ₽ за интенсив';
      function refresh() {
        clearTimeout(timer);
        const remaining = until - Date.now();
        if (remaining <= 0 || !box.isConnected) {
          winter.remove();
          window.removeEventListener('pageshow', refresh);
          return;
        }
        close.before(winter);
        timer = setTimeout(refresh, Math.min(remaining, 2147483647));
      }
      window.addEventListener('pageshow', refresh);
      close.addEventListener('click', () => {
        clearTimeout(timer);
        window.removeEventListener('pageshow', refresh);
      });
      refresh();
    }
    close.addEventListener('click', () => {
      box.remove();
      style.remove();
    });
  }

  if (profile) {
    // Final answers are checked asynchronously. The same page also renders
    // #completion on a return visit, so require a fresh final submission.
    document.addEventListener('submit', event => {
      const main = document.getElementById('main');
      if (event.target.id !== 'final-form' || !main || main.querySelector('#completion,#historical-completion')) return;
      const route = location.hash;
      const observer = new MutationObserver(() => {
        if (route !== location.hash || main.querySelector('#feedback.error:not([hidden])')) return stop();
        const completed = main.querySelector('#completion.panel.complete');
        if (completed && main.querySelector('#feedback.feedback.ok:not([hidden])')) {
          stop();
          offer(completed);
        }
      });
      function stop() { observer.disconnect(); clearTimeout(timer); }
      const timer = setTimeout(stop, 5000);
      observer.observe(main,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
    }, options);
    return;
  }

  // For OGE, the native click handlers finish synchronously. Scope every result
  // to its own exercise; nested help and worked examples have separate buttons.
  function checked(event) {
    const node = event.target;
    if (event.type === 'keydown' && (event.key !== 'Enter' || !node.matches('input'))) return;
    if (node.closest('.minimal-help, .solution')) return;
    const button = node.closest('button');
    const card = node.closest('.card');
    if (oge === 20 && button?.matches('.qbox > .btns > .primary')) {
      const task = button.closest('.qbox');
      setTimeout(() => {
        if (task.querySelector('#task20Help') && task.querySelector(':scope > .fb.ok.show > b') &&
            button.disabled && task.querySelector(':scope > .nextbtn')) offer(task);
      }, 0);
    } else if (oge === 21 && node.closest('.af') && card?.querySelector('#task21Help')) {
      const answers = node.closest('.af').parentElement.parentElement;
      setTimeout(() => {
        const parts = [...answers.querySelectorAll('.af')];
        if (parts.length && parts.every(row => row.matches('.ok') && row.querySelector('.fbk.ok') &&
            !/с помощью|уже разобрано/.test(row.querySelector('.fbk.ok').textContent))) offer(answers);
      }, 0);
    } else if (oge === 22 && button?.matches('.btn-row > .btn-check')) {
      const row = button.parentElement;
      setTimeout(() => {
        const result = row.parentElement?.querySelector(':scope > .ans-host + .fb.fb-ok');
        if (button.disabled && result &&
            !/показан|уже разобрано/.test(result.textContent)) offer(row.nextElementSibling);
      }, 0);
    } else if (oge === 23 && node.closest('.ans-row') && card) {
      setTimeout(() => {
        if (card.querySelector(':scope > .fb.good') && card.querySelector('[data-board-action="answer"]:disabled') &&
            card.querySelector('[data-board-action="next"]')) offer(card);
      }, 0);
    } else if (oge === 24 && button?.matches('#view .card[onclick^="pickCard("],#view .jchip[onclick^="pickJust("]')) {
      // A reveal can render the same completion panel. Only manual placement counts.
      const view = button.closest('#view');
      setTimeout(() => {
        if (view.querySelector('.qed.show') && view.querySelector('[onclick="backToMenu()"]')) offer(view);
      }, 0);
    } else if (oge === 25 && button?.matches('#panel-train [data-act="tr-check"]')) {
      const panel = button.closest('#panel-train');
      setTimeout(() => {
        const result = panel.querySelector('#trFb.fb.show.ok');
        if (result && panel.querySelector('[data-act="tr-next"]') && !result.textContent.includes('решение показано')) offer(panel);
      }, 0);
    }
  }
  document.addEventListener('click',checked,options);
  if (oge === 21 || oge === 23) document.addEventListener('keydown',checked,options);
})();
