// Each exercise has its own opt-in. Never persist an open solution, a grade,
// or an unfinished stroke. A local conflict stays private to the current tab.
const drafts = new WeakMap();
export function attachDrawing(form, screen, drawing) {
  drafts.get(form)?.attach(screen, drawing);
}
export function studioDraft(form, key, read, restore) {
  const name = 'mathExam.studio.1.draft.' + key;
  const tab = 'mathexam:proof:v1:' + key;
  const box = form.querySelector('.pq-save');
  const button = box.querySelector('button');
  const status = box.querySelector('small');
  button.setAttribute('role', 'switch');
  button.textContent = 'Автосохранение на этом устройстве';
  let active = false, stopped = false, timer, previous, mine, isolated = false, ink, sheet;
  function label(enabled, message) {
    active = enabled;
    button.setAttribute('aria-checked', String(enabled));
    status.textContent = message;
  }
  function backup() {
    try { sessionStorage.setItem(tab, mine); return true; } catch { return false; }
  }
  function quarantine() {
    isolated = true;
    label(true, backup() ? 'В другой вкладке есть изменения. Своя копия останется до закрытия этой вкладки.' :
      'Не удалось сохранить свою копию. Перенеси запись в тетрадь.');
  }
  function flush() {
    if (!active || stopped || !timer) return;
    clearTimeout(timer);
    timer = null;
    try {
      if (isolated || localStorage.getItem(name) !== previous) return quarantine();
      localStorage.setItem(name, mine);
      previous = mine;
      label(true,'Черновик сохранён в этом браузере.');
    } catch {
      label(true, backup() ? 'Черновик сохранён только в этой вкладке.' : 'Не удалось сохранить. Скопируй запись перед закрытием.');
    }
  }
  function save() {
    if (!active || stopped) return;
    mine = JSON.stringify({key,...read(),ink:sheet?.strokes() ?? ink});
    backup();
    clearTimeout(timer);
    timer = setTimeout(flush,600);
    status.textContent = 'Сохраняю черновик…';
  }
  label(false,'Выключено. Включай только на своём устройстве. Сохраняются текст, ответы, отметки о помощи и рисунок.');
  try { previous = localStorage.getItem(name); } catch {}
  let session;
  try { session = sessionStorage.getItem(tab); } catch {}
  mine = session ?? previous;
  if (mine) {
    try {
      const entry = JSON.parse(mine);
      if (entry.key !== key) throw Error('Different exercise');
      restore(entry);
      ink = entry.ink;
      label(true,'Черновик восстановлен. Автосохранение включено.');
      if (session && previous && previous !== session) quarantine();
    } catch {
      label(false,'Черновик прочесть не удалось. При включении автосохранения он будет заменён.');
    }
  }
  drafts.set(form, {attach(screen, drawing) {
    sheet = drawing;
    sheet.restore(ink);
    screen.addEventListener('sketchchange',save);
  }});
  button.onclick = () => {
    if (active) {
      clearTimeout(timer);
      timer = null;
      let ok = true;
      try { sessionStorage.removeItem(tab); } catch { ok = false; }
      try {
        if (!isolated && localStorage.getItem(name) === previous) {
          localStorage.removeItem(name);
          previous = null;
        }
      } catch { ok = false; }
      label(false,ok ? 'Выключено. Копия удалена, запись на экране осталась.' : 'Выключено. Браузер не дал очистить все копии.');
    } else {
      active = true;
      button.setAttribute('aria-checked','true');
      save();
    }
  };
  form.addEventListener('input',save);
  window.addEventListener('pagehide',flush);
  window.addEventListener('storage',e=>{
    if (!stopped && active && (e.key === name || !e.key) && e.newValue !== previous) quarantine();
  });
  window.addEventListener('studio-erase',()=>{stopped = true; clearTimeout(timer);},{once:true});
  return save;
}
