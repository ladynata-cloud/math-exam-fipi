/* Additional attempts only. The three original course stores stay authoritative
   for their own lessons, drafts, recovery mode and exams. */
(function (w) {
  'use strict';
  const key = 'mathexam_ege_baza_progress_v1';
  const plain = o => o && typeof o === 'object' && !Array.isArray(o);
  const status = ['viewed', 'needs_review', 'solved_independent', 'solved_with_hint'];
  const query = new URLSearchParams(w.location.search);
  const personal = w.self === w.top && !['class', 'exam'].includes(query.get('mode')) &&
    !['challenge', 'clean', 'learning', 'board', 'room', 'embed', 'embedded', 'groupLesson', 'exam', 'practice'].some(k => query.has(k));

  function get(name) {
    try {
      const raw = w.localStorage.getItem(name);
      const value = raw === null ? {} : JSON.parse(raw);
      return plain(value) ? value : null;
    } catch { return null; }
  }
  function read() { return personal && get(key) || {}; }
  function record(id, data) {
    if (!personal || !/^[a-z0-9_:-]{1,100}$/i.test(id) || id in Object.prototype) return false;
    const db = get(key);
    if (!db || (id in db && !plain(db[id]))) return false;
    const old = db[id] || {};
    const { answer, status: result, ...info } = data;
    const hasAnswer = answer != null && String(answer).trim() !== '';
    if (result && !status.includes(result)) return false;
    if (!hasAnswer && result === 'needs_review') return false;
    if (old.status && result === 'viewed') return true;
    const row = { ...old, ...info, status: result || old.status || 'viewed',
      attemptsCount: (Number(old.attemptsCount) || 0) + Number(hasAnswer), updatedAt: Date.now() };
    if (hasAnswer) {
      row.firstAnswer = row.firstAttemptValue = old.firstAttemptValue ?? old.firstAnswer ?? answer;
      row.lastAnswer = row.lastAttemptValue = answer;
      row.lastAttemptAt = row.updatedAt;
    }
    db[id] = row;
    try { w.localStorage.setItem(key, JSON.stringify(db)); return true; }
    catch { return false; }
  }

  // Reconstruct historical successes without creating records on a page visit.
  function overview(tasks) {
    if (!personal) return [];
    const rows = new Map(Object.entries(read()).filter(([,r]) => plain(r) && status.includes(r.status)));
    const raw = get('mathexam.ege-baza.path.v1');
    const path = w.PathData?.practice?.expandTask21Progress?.(raw) ?? raw;
    for (const task of tasks) for (const item of task.items) {
      const id = 'path-' + item.id;
      const lesson = path?.lessons?.[item.id];
      if (rows.has(id) || !lesson || !item.started || item.status === 'unknown') continue;
      const solved = lesson.checks?.some(c => c?.correct) || lesson.done;
      rows.set(id, { pos: task.pos, title: item.title, status: item.independent ? 'solved_independent' :
        solved ? 'solved_with_hint' : lesson.attempted ? 'needs_review' : 'viewed' });
    }
    for (const [name, row] of Object.entries(get('mathexam.reverse-digits.v1') || {})) {
      if (!['lesson','transfer','later','week','rotation'].includes(name) || !plain(row) || !row.checks || !/^[a-z0-9-]+$/.test(name)) continue;
      rows.set('reverse-' + name, { pos: 19, title: 'Число и его перевёртыш', status: !row.current ?
        'needs_review' : row.keySeen || row.hints || row.checks > 1 ? 'solved_with_hint' : 'solved_independent' });
    }
    return Array.from(rows, ([id, row]) => ({ ...row, id })).filter(r => Number.isInteger(r.pos) && r.pos >= 1 && r.pos <= 21)
      .sort((a,b) => (b.lastAttemptAt || 0) - (a.lastAttemptAt || 0));
  }
  w.EgeProgress = Object.freeze({ key, read, personal, record, overview });
})(window);
