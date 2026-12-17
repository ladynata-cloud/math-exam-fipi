/* Adapted from Fable's probe, practice and first-attempt transfer engine.
   Every lesson has its own record; accepted answers are compared as exact rational numbers. */
(function (root) {
  'use strict';
  const arithmetic = typeof module !== 'undefined' && module.exports ? require('./route56-corridor.js') : root.MathExamFoundation56Corridor;
  const phases = ['probe', 'worked', 'practice', 'transfer', 'done'];
  const marks = ['independent', 'supported'];
  function createRecord(lesson) {
    return {phase: 'probe', touched: false, checked: false, assisted: false, probeCorrect: false, variant: 0, challengeVariant: lesson.transfer.findIndex(item => item.challenge === true), outcomes: lesson.transfer.map(() => null), reasons: lesson.transfer.map(() => null)};
  }
  function restoreRecord(data, lesson) {
    const record = createRecord(lesson);
    if (!data || !phases.includes(data.phase)) return record;
    record.phase = data.phase;
    record.variant = Number.isInteger(data.variant) && data.variant >= 0 && data.variant < lesson.transfer.length ? data.variant : 0;
    record.outcomes = record.outcomes.map((_, index) => marks.includes(data.outcomes?.[index]) ? data.outcomes[index] : null);
    record.reasons = record.reasons.map((_, i) => {
      const active = record.phase === 'transfer' && i === record.variant && data.assisted === true;
      const reason = data.reasons?.[i];
      return (active || record.outcomes[i] === 'supported') && ['corrected','hint','both'].includes(reason) ? reason : null;
    });
    record.checked = data.checked === true;
    record.assisted = data.assisted === true;
    record.touched = data.touched === true;
    record.probeCorrect = data.probeCorrect === true;
    if (record.phase === 'done' && !record.outcomes[record.variant]) return createRecord(lesson);
    return record;
  }
  function create(lessons) {
    return {lessonId: lessons[0].id, records: Object.fromEntries(lessons.map(lesson => [lesson.id, createRecord(lesson)]))};
  }
  function restore(data, lessons) {
    const state = create(lessons);
    if (!data || typeof data !== 'object') return state;
    for (const lesson of lessons) state.records[lesson.id] = restoreRecord(data.records?.[lesson.id], lesson);
    if (Object.hasOwn(state.records, data.lessonId)) state.lessonId = data.lessonId;
    return state;
  }
  function setLesson(state, id) {
    if (Object.hasOwn(state.records, id)) state.lessonId = id;
  }
  const active = state => state.records[state.lessonId];
  function currentItem(record, lesson) {
    if (record.phase === 'probe' || record.phase === 'practice') return lesson[record.phase];
    if (record.phase === 'transfer') return lesson.transfer[record.variant];
    return null;
  }
  function assist(record, reason) {
    const i = record.variant, prior = record.reasons[i];
    // Older saves have only the assisted flag. Do not invent a reason for them.
    if (record.phase === 'transfer' && (!record.assisted || prior)) {
      record.reasons[i] = prior && prior !== reason ? 'both' : reason;
    }
    record.assisted = true;
  }
  function submit(state, lesson, raw) {
    const record = active(state), item = currentItem(record, lesson);
    if (!item || record.checked) return null;
    if (!String(raw ?? '').trim()) return {kind: 'empty', text: 'Введите ответ.'};
    record.touched = true;
    const number = arithmetic.parseRational(raw);
    if (!number) {
      if (/^[+−-]?\d+\s*\/\s*[+−-]?0+$/.test(String(raw).trim())) {
        return {kind: 'incorrect', text: 'Знаменатель не может быть нулём. Проверь число под чертой. Эта запись не считается попыткой.'};
      }
      return {kind: 'incorrect', text: 'Запись не распознана. Эта запись не считается попыткой. Можно ввести целое число, десятичную дробь или дробь через косую черту.'};
    }
    const equals = value => arithmetic.compareRationals(number, arithmetic.parseRational(value)) === 0;
    const correct = equals(item.answer);
    if (!correct) {
      assist(record, 'corrected');
      if (record.phase === 'probe') record.checked = true;
      const match = Object.entries(item.wrong).find(([value]) => equals(value));
      return {kind: 'incorrect', text: match ? match[1] : item.hint};
    }
    record.checked = true;
    if (record.phase === 'probe') record.probeCorrect = !record.assisted;
    if (record.phase === 'transfer') record.outcomes[record.variant] = record.assisted ? 'supported' : 'independent';
    return {kind: 'correct', text: 'Верно.'};
  }
  function requestHint(state, lesson) {
    const record = active(state), item = currentItem(record, lesson);
    if (!item || record.checked) return null;
    assist(record, 'hint');
    record.touched = true;
    return {kind: 'hint', text: item.hint};
  }
  function enter(record, phase) {
    record.phase = phase;
    record.checked = false;
    record.assisted = false;
    record.touched = true;
    return true;
  }
  function next(state, skipProbe = false) {
    const record = active(state);
    if (record.phase === 'probe' && (record.checked || skipProbe)) return enter(record, record.probeCorrect && !skipProbe ? 'transfer' : 'worked');
    if (record.phase === 'worked') return enter(record, 'practice');
    if (record.phase === 'practice' && record.checked) return enter(record, 'transfer');
    if (record.phase === 'transfer' && record.checked) return enter(record, 'done');
    return false;
  }
  function startTransfer(state) {
    const record = active(state);
    return record.phase === 'probe' && !record.checked && enter(record, 'transfer');
  }
  function nextVariant(record) {
    if (record.phase !== 'done') return null;
    const outcome = record.outcomes[record.variant], last = record.outcomes.length - 1;
    const next = outcome === 'independent' && record.challengeVariant >= 0 ? record.challengeVariant : record.variant + 1;
    return next > record.variant && next <= last && !record.outcomes[next] ? next : null;
  }
  function canRetry(record) {
    return nextVariant(record) !== null;
  }
  function retry(state) {
    const record = active(state), next = nextVariant(record);
    if (next === null) return false;
    record.variant = next;
    return enter(record, 'transfer');
  }
  function summary(state) {
    return Object.fromEntries(Object.entries(state.records).map(([id, record]) => {
      const mark = marks.find(outcome => record.outcomes.includes(outcome));
      return [id, mark || (record.touched ? 'started' : 'unstarted')];
    }));
  }
  const engine = {create, restore, setLesson, submit, requestHint, next, startTransfer, retry, canRetry, summary, parseAnswer: value => arithmetic.parseRational(value)};
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
  else root.MathExamFoundation56Engine = engine;
})(typeof window !== 'undefined' ? window : globalThis);
