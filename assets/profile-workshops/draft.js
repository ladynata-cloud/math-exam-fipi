// The standalone workshop provides its own joint text and drawing draft.
let studioDraft;
export function installStudioDraft(adapter){studioDraft=adapter;}

// Opt in separately for each exercise. Do not store open models, ticks or grades.
export function mountDraft(form, key, read, restore) {
  if (studioDraft && key.startsWith('studio:')) return studioDraft(form,key,read,restore);
  const box = form.querySelector('.pq-save');
  const button = box.querySelector('button');
  const note = box.querySelector('small');
  const name = 'mathexam:proof:v1:' + key;
  let active = false, pendingRemoval = false, last = null;
  function status(enabled, text) {
    active = enabled;
    pendingRemoval = false;
    button.textContent = active ? 'Удалить копию' : 'Сохранять в этой вкладке';
    note.textContent = text;
  }
  function remove(message) {
    active = false;
    try {
      sessionStorage.removeItem(name);
      last = null;
      status(false,message);
    } catch {
      pendingRemoval = true;
      button.textContent = 'Повторить удаление';
      note.textContent = 'Сохранение остановлено. Браузер не дал удалить старую копию.';
    }
  }
  // A different history entry in the same tab may have changed or revoked the copy.
  function current() {
    try {
      const other = sessionStorage.getItem(name);
      if (other === last) return true;
      last = other;
      status(false, other === null ? 'Копия удалена. Сохранение выключено.' :
        'В этой вкладке уже есть другая запись. Обнови страницу, чтобы увидеть её.');
      if (other !== null) button.textContent = 'Заменить копию этой записью';
    } catch {
      status(false, 'Браузер не разрешает сохранение. Можно решать без него.');
      button.hidden = true;
    }
    return false;
  }
  function save() {
    if (!active || !current()) return;
    try {
      const entry = JSON.stringify({key,...read()});
      sessionStorage.setItem(name,entry);
      last = entry;
    } catch {
      remove('Браузер не сохранил изменения. Перепиши их до перезагрузки.');
    }
  }
  button.addEventListener('click', () => {
    if (!current()) return;
    if (active || pendingRemoval) remove('Копия удалена. Запись на экране осталась.');
    else {
      status(true, 'Черновик, ответы и отметки о помощи сохраняются при перезагрузке.');
      save();
    }
  });
  form.addEventListener('input', save);
  window.addEventListener('pageshow', e=>{ if (e.persisted) current(); });
  try {
    last = sessionStorage.getItem(name);
  } catch {
    button.hidden = true;
    note.textContent = 'Браузер не разрешает сохранение. Можно решать без него.';
  }
  if (last !== null) {
    try {
      const entry = JSON.parse(last);
      if (entry.key !== key) throw new Error('Different exercise');
      restore(entry);
      status(true, 'Запись восстановлена. Изменения сохраняются в этой вкладке.');
    } catch {
      remove('Не удалось прочесть запись. Повреждённая копия удалена.');
    }
  }
  return save;
}
