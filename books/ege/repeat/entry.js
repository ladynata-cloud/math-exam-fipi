// The catalogue reads only the current level's summary. The static link also works without this file.
(() => {
  'use strict';
  const entry=document.querySelector('a[data-mixed]');
  const S=globalThis.MERepeatSchedule;
  if (!entry || !S) return;
  const level=entry.dataset.mixed, original=entry.textContent;
  function refresh() {
    entry.textContent=original;
    try {
      const s=JSON.parse(localStorage.getItem(S.key(level)));
      if (!s || s.level!==level || s.v!==1 || !S.validBy(s.by,level)) return;
      const {due,next,seen}=S.summary(s,S.day());
      if (s.active?.items && S.integer(s.active.pos,0,2)) {
        entry.textContent='Продолжить тренировку · задача '+(s.active.pos+1)+' из '+s.active.items.length;
      } else if (due) entry.textContent='Пора повторить · задач на сегодня — '+due;
      else if (next) entry.textContent='Три задачи · повторение '+S.date(next);
      else if (seen) entry.textContent='Три задачи · мои результаты';
    } catch {}
  }
  refresh();
  for (const event of ['pageshow','focus','storage']) window.addEventListener(event,refresh);
})();
