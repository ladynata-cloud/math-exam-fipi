/* Browser integration for the six public lessons. The shared map owns the practice URLs. */
(function (root) {
  'use strict';
  const lessons = root.MathExamFoundation56Content;
  const engine = root.MathExamFoundation56Engine;
  const corridorMath = root.MathExamFoundation56Corridor;
  const map = root.LearningPreparation;
  if (!engine || !lessons || !map || !corridorMath) return;

  const key = 'mathExamFoundations.grade56.v1';
  const practiceIds = {
    'place-value': ['public:decimal-intro', 'path:pre7-decimal-compare'],
    'decimal-ops': ['oge-basics:decimal-add-subtract', 'oge-basics:multiplication-division/decimal-divisor-shift'],
    'fraction-meaning': ['oge-basics:fraction-meaning', 'path:pre7-equivalent-fractions'],
    'fraction-add': ['oge-basics:fraction-common-denominator', 'public:v6-mixed-add'],
    ratio: ['path:grade7-b-ratio-units', 'public:v6-ratio-split'],
    proportion: ['oge-basics:percentages/proportion', 'public:v6-direct']
  };
  function practiceLinks(id) {
    return practiceIds[id].map(key => map.get(key)).filter(Boolean).map(item => ({
      title: item.title, href: item.publicUrl || item.url
    }));
  }

  const corridorLessons = new Set(['decimal-ops', 'fraction-add']);
  const shortText = value => typeof value === 'string' ? value.slice(0, 96) : '';
  function readCorridor(record = {}) {
    const low = shortText(record.low), high = shortText(record.high);
    const valid = corridorMath.evaluate(low, high, '').bounds === 'valid';
    const step = valid && ['answer', 'outside'].includes(record.step) ? record.step : 'bounds';
    return {step, low, high, attempted: !!record.attempted, reconsidered: !!record.reconsidered, position: ['inside','below','above','edge'].includes(record.position) ? record.position : null, notice: typeof record.notice === 'string' ? record.notice.slice(0, 300) : ''};
  }
  const estimateNotices = {
    empty: 'Заполни оба поля.',
    invalid: 'Впиши в каждое поле число. Для долей подойдут и дроби.',
    equal: 'В полях нужны два разных числа.',
    reversed: 'Сначала впиши меньшее число, затем большее.'
  };
  const naturalNotices = {
    invalid: 'Впиши два натуральных числа: 1, 2, 3 и так далее.',
    natural: 'Выбери числа из ряда 1, 2, 3 и так далее.',
    neighbours: 'Выбранные числа не идут подряд. Второе должно быть на один больше первого.',
    'too-low': 'Сумма выше твоей оценки. Уже первое слагаемое равно 3,2, а к нему прибавляют ещё 0,15.',
    'too-high': 'От 3,2 до 4 не хватает 0,8. Прибавляем 0,15. Хватит ли этого, чтобы дойти до 4?'
  };
  const positionText = {
    inside: 'Твой ответ попал в выбранный промежуток.',
    below: 'Твой ответ меньше первого числа прикидки.',
    above: 'Твой ответ больше второго числа прикидки.'
  };
  function estimateKind(practice, low, high) {
    return practice.estimate === 'decimal-neighbours' ? corridorMath.naturalEstimate(low, high, practice.answer) : null;
  }
  function setBounds(c, value, commit) {
    c.low = shortText(value && value.low);
    c.high = shortText(value && value.high);
    c.position = null;
    c.notice = '';
    if (!commit) return;
    const natural = estimateKind(lesson().practice, c.low, c.high);
    const result = natural || corridorMath.evaluate(c.low, c.high, '').bounds;
    if (corridorMath.parseRational(c.low) && corridorMath.parseRational(c.high)) c.attempted = true;
    if (result === 'valid') c.step = 'answer';
    else c.notice = (natural && naturalNotices[result]) || estimateNotices[result];
  }
  function compareEstimate(c, value) {
    if (c.step !== 'answer') return false;
    const result = corridorMath.evaluate(c.low, c.high, value);
    c.position = result.position;
    if (c.position === 'inside' && estimateKind(lesson().practice, c.low, c.high) === 'valid') {
      const submitted = corridorMath.parseRational(value);
      if ([c.low,c.high].some(bound => corridorMath.compareRationals(submitted,corridorMath.parseRational(bound)) === 0)) c.position = 'edge';
    }
    c.notice = c.position === 'edge' ? 'Сумма должна быть строго между выбранными числами.' : positionText[c.position] || '';
    if (c.position && c.position !== 'inside' && !c.reconsidered) {
      c.step = 'outside';
      c.notice += ' Что хотите пересмотреть?';
      return false;
    }
    return true;
  }

  // Only the six local lesson records and their short numeric drafts can be restored.
  let storageOK = true;
  // Reads can still succeed after the quota has been exhausted.
  // Keep a failed write in this tab until a later save succeeds or a
  // different saved version of that particular lesson arrives.
  const pending = new Map();
  let readBlocked = false;
  function readSaved() {
    readBlocked = false;
    try {
      let raw;
      try { raw = root.localStorage.getItem(key); }
      catch (_) { readBlocked = true; storageOK = false; return null; }
      if (!raw || raw.length > 80000) return null;
      const saved = JSON.parse(raw);
      return saved && saved.version === 1 ? saved : null;
    } catch (_) {
      storageOK = false;
      return null;
    }
  }
  function persist(snapshot) {
    try {
      if (readBlocked) throw Error('No readable snapshot');
      const stored = JSON.stringify(snapshot);
      root.localStorage.setItem(key, stored);
      lastSeen = JSON.parse(stored);
      pending.clear();
      storageOK = true;
    } catch (_) {
      pending.set(selected, signature(lastSeen, selected));
      storageOK = false;
    }
  }

  const lessonIds = lessons.map(lesson => lesson.id);
  const freshFields = () => ({draft: '', feedback: null, corridor: null, microStep: 0, microHint: '', carryStep: 0, warmStep: -1});
  function readFields(record) {
    if (!record || typeof record !== 'object') return freshFields();
    const f = record.feedback;
    return {
      draft: shortText(record.draft),
      warmStep: [0, 1, 2, 3, 4].includes(record.warmStep) ? record.warmStep : -1,
      carryStep: [1, 2].includes(record.carryStep) ? record.carryStep : 0,
      microStep: Number.isInteger(record.microStep) && record.microStep >= 0 && record.microStep <= 3 ? record.microStep : 0,
      microHint: shortText(record.microHint),
      feedback: f && ['correct','incorrect','empty','hint'].includes(f.kind) && typeof f.text === 'string' ? {kind: f.kind, text: f.text.slice(0, 600)} : null,
      corridor: record.corridor && typeof record.corridor === 'object' ? readCorridor(record.corridor) : null
    };
  }
  const saved = readSaved();
  let lastSeen = saved;
  let refreshNotice = '';
  let selected = lessonIds.includes(saved?.selected) ? saved.selected : lessonIds[0];
  let fields = Object.fromEntries(lessonIds.map(id => [id, readFields(saved?.fields?.[id])]));
  const field = () => fields[selected];
  const lesson = () => lessons[lessonIds.indexOf(selected)];
  function prepareCorridor(stage) {
    if (stage !== 'practice' || !corridorLessons.has(selected)) return null;
    if (!field().corridor) field().corridor = readCorridor();
    const c = field().corridor;
    const natural = estimateKind(lesson().practice, c.low, c.high);
    // A previously accepted broad estimate may be unfinished on this device.
    if (natural && natural !== 'valid' && c.step !== 'bounds' && !coreView().canNext) {
      c.step = 'bounds';
      c.position = null;
      c.notice = 'Проверь прежнюю прикидку: здесь нужны два соседних натуральных числа.';
    }
    return c;
  }
  function corridorAction(c, name, value) {
    if (!c) return false;
    if ((name === 'bounds' || name === 'boundsDraft') && c.step === 'bounds') {
      setBounds(c, value, name === 'bounds');
      return true;
    }
    if (c.step === 'answer' && name === 'reviseBounds') {
      c.step = 'bounds';
      c.position = null;
      c.notice = '';
      return true;
    }
    if (c.step === 'outside' && (name === 'reviseAnswer' || name === 'reviseBounds')) {
      c.step = name === 'reviseBounds' ? 'bounds' : 'answer';
      c.reconsidered = true;
      c.position = null;
      c.notice = '';
      return true;
    }
    return false;
  }

  const fractionRepairs = [
    {prompt: 'На сколько равных частей разделить обе одинаковые полосы, чтобы и половина, и треть состояли из целых частей?', values: ['5','6','8'], answer: '6', hint: 'Посмотри, делится ли число частей и на два, и на три без остатка.'},
    {prompt: 'Раздели первую полосу на шестые. Сколько шестых займёт половина?', values: ['2','3','4'], answer: '3', hint: 'Разложи шесть клеток полосы на две одинаковые группы. Сосчитай клетки одной группы.'},
    {prompt: 'Теперь раздели вторую полосу на три одинаковые группы. Сколько шестых займёт треть?', values: ['1','2','3'], answer: '2', hint: 'Целая полоса содержит шесть клеток. Сколько клеток в каждой из трёх одинаковых групп?'}
  ];
  function scaffold(stage) {
    if (selected !== 'fraction-add' || stage !== 'worked') return null;
    const step = field().microStep;
    if (step === fractionRepairs.length) return {step, done: true, prompt: '', values: [], hint: ''};
    const {prompt, values} = fractionRepairs[step];
    return {step, done: false, prompt, values, hint: field().microHint};
  }

  // Two browser tabs can show different questions for the same lesson.
  // Reject stale intent before it reaches the grader, including typed edits.
  function signature(snapshot, id) {
    const record = engine.restore(snapshot?.state, lessons).records[id];
    return JSON.stringify([record, readFields(snapshot?.fields?.[id] || {})]);
  }
  function refreshActive(current) {
    if (!current?.state || signature(current, selected) === signature(lastSeen, selected)) return false;
    pending.delete(selected);
    state.records[selected] = engine.restore(current.state, lessons).records[selected];
    fields[selected] = readFields(current.fields?.[selected]);
    lastSeen = current;
    loadOtherLessons(current);
    return true;
  }
  function act(name, value) {
    refreshNotice = '';
    // Use one validated storage version through the entire action.
    // Retry a blocked read once, before choosing the exercise to grade.
    let current = readSaved();
    if (readBlocked) current = readSaved();
    const newer = refreshActive(current);
    if (newer && (name !== 'choose' || value === selected)) {
      refreshNotice = 'В другой вкладке этот урок изменился. Проверь обновлённое задание и продолжай с него.';
      return {...view(), refreshed: true};
    }
    if (name === 'choose') {
      if (!lessonIds.includes(value)) return view();
      loadOtherLessons(current);
      selected = value;
      selectCore(value);
      save(current);
      return view();
    }
    loadOtherLessons(current);
    const before = coreView();
    if (name === 'startCarry' && selected === 'decimal-ops' && engine.startTransfer(state)) {
      fields[selected] = {...freshFields(), warmStep: 0};
      save(current);
      return view();
    }
    const step = activeWarmStep();
    if (step !== null) {
      if (name === 'warmExchange' && step % 2 === 0) {
        field().warmStep++;
        field().feedback = null;
        save(current);
      } else if (name === 'warmRemainder' && step % 2 === 1) {
        const correct = String(value) === (step === 1 ? '3' : '5');
        if (correct) field().warmStep++;
        field().feedback = correct ? null : {kind: 'hint', text: 'Сосчитай только кусочки за рамкой.'};
        save(current);
      }
      return view();
    }
    if (name === 'exchange') {
      if (selected === 'decimal-ops' && before.stage === 'transfer' && !before.canNext && field().carryStep === 1) {
        field().carryStep = 2;
        save(current);
      }
      return view();
    }
    const repair = scaffold(before.stage);
    if (repair && !repair.done && (name === 'micro' || name === 'next')) {
      if (name === 'micro') {
        const task = fractionRepairs[repair.step];
        if (String(value) === task.answer) { field().microStep++; field().microHint = ''; }
        else field().microHint = task.hint;
        save(current);
      }
      return view();
    }
    const c = prepareCorridor(before.stage);
    if (name === 'draft') {
      if (!before.canNext && ['probe','practice','transfer'].includes(before.stage)) {
        const draft = shortText(value);
        if (c && field().draft !== draft) { c.position = null; c.notice = ''; }
        field().draft = draft;
        save(current);
      }
      return;
    }
    if (corridorAction(c, name, value)) { save(current); return view(); }
    if (name === 'answer' && !before.canNext) {
      field().draft = shortText(value);
      if (c && !compareEstimate(c, field().draft)) { save(current); return view(); }
    }
    const changed = transition(name, value);
    if (changed) save(current);
    return view();
  }
  function activeWarmStep() {
    const record = state.records[selected], step = field().warmStep;
    return selected === 'decimal-ops' && record.phase === 'transfer' && record.variant === 0 &&
      !record.checked && step >= 0 && step < 4 ? step : null;
  }
  function view() {
    const state = coreView(), warmStep = activeWarmStep();
    const c = prepareCorridor(state.stage);
    const natural = c && estimateKind(lesson().practice, c.low, c.high);
    return {
      ...state, stage: warmStep === null ? state.stage : 'carry', warmStep, lessonIndex: lessonIds.indexOf(selected), draft: field().draft,
      feedback: field().feedback, canNext: state.canNext, carryStep: field().carryStep,
      storageOK, refreshNotice, practiceLinks: practiceLinks(selected), corridor: c && {...c, natural: natural !== null, previousCompleted: state.canNext && natural !== null && natural !== 'valid'}, scaffold: scaffold(state.stage)
    };
  }

  let state = engine.restore(saved?.state, lessons);
  engine.setLesson(state, selected);
  function coreView() {
    const r = state.records[selected], statuses = engine.summary(state);
    // One line per completed task, in the order in which variants are visited.
    // Keep the longstanding summary field for routing and lesson counts.
    const attempts = Object.fromEntries(lessonIds.map(id => {
      const row = state.records[id];
      return [id, row.outcomes.map((mark, i) => mark === 'supported' ? row.reasons?.[i] || mark : mark)];
    }));
    return {
      stage: r.phase, transferIndex: r.variant, currentOutcome: r.outcomes[r.variant], statuses, attempts, canRetry: engine.canRetry(r), canNext: r.checked,
      completed: lessonIds.filter(id => ['supported', 'independent'].includes(statuses[id]))
    };
  }
  function selectCore(id) { engine.setLesson(state, id); }
  function transition(name, value) {
    if (name === 'answer' || name === 'hint') {
      const result = name === 'answer' ? engine.submit(state, lesson(), value) : engine.requestHint(state, lesson());
      if (!result) return false;
      field().feedback = result;
      const record = state.records[selected];
      if (selected === 'decimal-ops' && record.phase === 'transfer' && record.variant < 2 && !record.checked) {
        // A wrong operation needs its own feedback. Open this model for a carry error or an explicit hint.
        const errors = record.variant === 0 ? ['6,22'] : ['6,36', '6,311', '6,31'];
        const valueAsNumber = corridorMath.parseRational(value);
        const missedCarry = valueAsNumber && errors.some(error =>
          corridorMath.compareRationals(valueAsNumber, corridorMath.parseRational(error)) === 0);
        if (name === 'hint' || missedCarry) field().carryStep ||= 1;
      }
      return true;
    }
    let moved = false;
    if (name === 'next' || name === 'skipProbe') {
      if (name === 'skipProbe' && state.records[selected].phase !== 'probe') return false;
      moved = engine.next(state, name === 'skipProbe');
    } else if (name === 'retry') moved = engine.retry(state);
    if (moved) {
      fields[selected] = freshFields();
      if (name === 'next' && selected === 'decimal-ops' && state.records[selected].phase === 'transfer') {
        field().warmStep = 0;
      }
    }
    return moved;
  }
  const phaseOrder = ['probe', 'worked', 'practice', 'transfer', 'done'];
  function progressRank(record) {
    return record.variant * 10 + phaseOrder.indexOf(record.phase) * 2 + Number(record.checked);
  }
  function loadOtherLessons(current) {
    if (!current?.state) return;
    const latest = engine.restore(current.state, lessons);
    for (const id of lessonIds) {
      if (id === selected) {
        const previous = latest.records[id], local = state.records[id];
        if (progressRank(previous) > progressRank(local)) {
          state.records[id] = previous;
          fields[id] = readFields(current.fields?.[id]);
          continue;
        }
        if (local.phase === previous.phase && local.variant === previous.variant) {
          if (!local.assisted && previous.assisted && local.reasons && previous.reasons) {
            local.reasons[local.variant] = previous.reasons[local.variant];
          }
          local.assisted ||= previous.assisted;
          local.touched ||= previous.touched;
          const earlier = readFields(current.fields?.[id]);
          fields[id].warmStep = Math.max(fields[id].warmStep, earlier.warmStep);
          fields[id].carryStep = Math.max(fields[id].carryStep, earlier.carryStep);
        }
        // A stale tab cannot erase an already demonstrated outcome for the same task.
        for (let i = 0; i < local.outcomes.length; i++) {
          if (previous.outcomes[i]) {
            local.outcomes[i] = previous.outcomes[i];
            if (local.reasons && previous.reasons) local.reasons[i] = previous.reasons[i];
          }
        }
      } else {
        if (pending.has(id)) {
          if (pending.get(id) === signature(current, id)) continue;
          pending.delete(id);
        }
        state.records[id] = latest.records[id];
        fields[id] = readFields(current.fields?.[id]);
      }
    }
    lastSeen = current;
  }
  function save(current) {
    loadOtherLessons(current);
    persist({version: 1, selected, state, fields});
  }
  root.MathExamFoundation56 = {view, act};
})(typeof window !== 'undefined' ? window : globalThis);
