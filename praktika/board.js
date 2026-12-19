// Share only a public lesson selection and its reveal controls. Personal answers
// and local results never enter the URL, the bridge snapshot or the room.
(function (w) {
  'use strict';
  const file = '/trainers/praktika.html';
  const embedded = w.parent !== w && w.location.pathname === file;
  let allowed;
  function isKey(key) {
    if (key === '') return true;
    if (typeof key !== 'string' || !/^[a-z0-9-]{1,64}$/.test(key)) return false;
    // The catalogue loads after this adapter. Do not request all 32 data files.
    if (!allowed && Array.isArray(w.practiceCatalog)) {
      allowed = new Set(w.practiceCatalog.flatMap(route => route.skills.flatMap(skill => skill.keys)));
    }
    return !!allowed?.has(key);
  }
  const fields = ['key', 'step', 'hint', 'solution', 'from'];
  function validateState(s) {
    return !!s && typeof s === 'object' && !Array.isArray(s) &&
      Object.keys(s).length === fields.length && fields.every(k => Object.hasOwn(s,k)) &&
      isKey(s.key) && isKey(s.from) &&
      Number.isInteger(s.step) && s.step >= 0 && s.step <= (!s.key ? 0 : s.key.startsWith('lesson-ext-') ? 3 : 40) &&
      typeof s.hint === 'boolean' && typeof s.solution === 'boolean';
  }
  function url(key) {
    const route = file + (key && isKey(key) ? '?task=' + key : '');
    return '/trainers/trainer-board.html?trainer=' + encodeURIComponent(route);
  }

  let read, apply, handle, inFlight = null, queued = null, failed = false;
  function getState() {
    if (queued || inFlight) return queued || inFlight;
    if (!read || failed) return null;
    const snapshot = read();
    if (!snapshot) return null;
    const {key, step, hint, solution, from} = snapshot;
    const state = {key, step, hint, solution, from};
    return validateState(state) ? state : null;
  }
  function errorNotice() {
    const id = 'praktika-sync-error';
    if (w.document.getElementById(id)) return;
    const notice = w.document.createElement('p');
    notice.id = id;
    notice.setAttribute('role', 'alert');
    notice.textContent = 'Не удалось открыть общий шаг. Проверьте соединение и заново войдите по ссылке комнаты.';
    w.document.body.prepend(notice);
  }
  // The SDK applies synchronously, but a new topic may still be loading.
  // Coalesce pending updates, preserving the most recent one on reconnect.
  async function drain() {
    if (inFlight) return;
    while (queued) {
      inFlight = queued;
      queued = null;
      try {
        await apply({...inFlight});
        failed = false;
        w.document.getElementById('praktika-sync-error')?.remove();
      } catch (_) {
        failed = true;
        if (!queued) errorNotice();
      } finally { inFlight = null; }
    }
  }
  function applyState(state) {
    if (!validateState(state)) throw new TypeError('Некорректный шаг практикума');
    queued = {...state};
    void drain();
  }
  function bind(get, set) {
    if (typeof get !== 'function' || typeof set !== 'function') throw new TypeError('Нет обработчиков практикума');
    read = get;
    apply = set;
    if (handle || !embedded || w.location.origin === 'null') return;
    if (!w.MathExamBoard?.register) { errorNotice(); return; }
    handle = w.MathExamBoard.register({
      id: 'praktika', version: '1.0.0', stateSchemaVersion: 1,
      parentOrigin: w.location.origin, getState, applyState
    });
  }
  function notify() {
    if (!embedded || !read || inFlight || queued) return;
    failed = false;
    const s = getState();
    if (!s) return;
    handle?.notifyStateChanged();
    // In older deployments the teacher can still select a public URL in the
    // existing room. The host checks authority and the live registry first.
    try {
      if (s.key && w.parent.location.origin === w.location.origin) w.parent.openPraktikaTask?.(w, s.key);
    } catch (_) { /* No access to a cross-origin host. */ }
  }
  w.PraktikaBoard = Object.freeze({embedded, url, bind, notify, validateState, getState});
})(window);
