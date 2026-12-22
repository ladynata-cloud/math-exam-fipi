/* Short-lived counts from public study pages. No network calls, answers, topics or URLs. */
(() => {
  'use strict';
  const key = 'mathexam.study-events.v1';
  const ttl = 20 * 60 * 1000;
  const maxPending = 32;
  const events = {
    diagnostic_start: ['/lessons/diagnostika/', 'diagnostic'],
    diagnostic_complete: ['/lessons/diagnostika/', 'result'],
    diagnostic_practice_open: ['/lessons/diagnostika/', 'practice'],
    diagnostic_contact_telegram: ['/lessons/diagnostika/', 'telegram', 'lesson_contact_click'],
    diagnostic_contact_vk: ['/lessons/diagnostika/', 'vk', 'lesson_contact_click'],
    demo_interaction: ['/lessons/demos/', 'interaction'],
    demo_practice_open: ['/lessons/demos/', 'practice']
  };
  if (window.MathExamStudyEvents || window.self !== window.top) return;
  const disabled = () => navigator.doNotTrack === '1' || window.doNotTrack === '1' ||
    navigator.globalPrivacyControl === true;
  function pending() {
    try {
      const stored = JSON.parse(sessionStorage.getItem(key));
      const now = Date.now();
      if (!Array.isArray(stored)) return [];
      return stored.slice(-maxPending).filter(entry => Array.isArray(entry) && entry.length === 2 &&
        Object.hasOwn(events, entry[0]) && Number.isSafeInteger(entry[1]) &&
        entry[1] <= now && now - entry[1] < ttl);
    } catch (_) { return []; }
  }
  function record(name) {
    if (disabled() || !Object.hasOwn(events, name)) return;
    const entries = pending();
    entries.push([name, Date.now()]);
    try { sessionStorage.setItem(key, JSON.stringify(entries.slice(-maxPending))); } catch (_) {}
  }
  function flush(send) {
    const entries = pending();
    try { sessionStorage.removeItem(key); } catch (_) { return; }
    if (disabled()) return;
    for (const [name] of entries) {
      const [page, destination, goal = name] = events[name];
      send(goal, {page, placement: 'study_return', destination});
    }
  }
  window.MathExamStudyEvents = Object.freeze({record, flush});
})();
