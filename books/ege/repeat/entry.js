// The catalogue reads only the current level's summary. The static link also works without this file.
(() => {
  'use strict';
  const entry=document.querySelector('a[data-mixed]');
  const S=globalThis.MERepeatSchedule;
  if (!entry || !S) return;
  const label=entry.querySelector('strong')||entry;
  const level=entry.dataset.mixed, original=label.textContent;
  // The base course scrolls #content to the top on internal navigation. Keep the
  // very same link next to the diagnostic, also after the map is re-rendered.
  const content=level==='base' && document.getElementById('content');
  if (content) {
    const slot=document.createElement('span'), separator=entry.previousSibling;
    entry.before(slot);
    if (separator?.nodeType===Node.TEXT_NODE && separator.textContent.trim()==='·') slot.append(separator);
    slot.append(entry);
    function place() {
      const actions=content.querySelector('.exam-heading .chip-list');
      slot.hidden=!!actions;
      if (actions) actions.prepend(entry);
      else slot.append(entry);
    }
    place();
    new MutationObserver(place).observe(content,{childList:true});
  }
  function refresh() {
    label.textContent=original;
    try {
      const s=JSON.parse(localStorage.getItem(S.key(level)));
      if (!s || s.level!==level || s.v!==1 || !S.validBy(s.by,level)) return;
      const {due,next,seen}=S.summary(s,S.day());
      if (Array.isArray(s.active?.items) && S.integer(s.active.items.length,1,3) && S.integer(s.active.pos,0,s.active.items.length-1)) {
        label.textContent='Продолжить тренировку · задача '+(s.active.pos+1)+' из '+s.active.items.length;
      } else if (due) label.textContent='Пора повторить · задач на сегодня — '+due;
      else if (next) label.textContent='Три задачи · повторение '+S.date(next);
      else if (seen) label.textContent='Три задачи · мои результаты';
    } catch {}
  }
  refresh();
  for (const event of ['pageshow','focus','storage']) window.addEventListener(event,refresh);
})();
