'use strict';
(() => {
  // Only explicit keys, never a scan. No names, answers, timestamps, IDs or marks
  // leave this function. These are cues for choosing practice, not awarded credit.
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const count = (x, max = 1e9) => Number.isSafeInteger(x) && x >= 0 && x <= max;
  const text = (x, max) => typeof x === 'string' && x.length <= max;
  const flags = (x, keys) => keys.every(k => typeof x[k] === 'boolean');
  const marks = x => Array.isArray(x) && x.length === 2 && x.every(v => typeof v === 'boolean');

  // Frozen 2027 lesson IDs, checked against the source catalogues by the tests.
  // In particular the historical numbers in lesson IDs are not display numbers.
  const baseLessons = {
    1: 'round practice-change practice-afford practice-transport',
    2: 'units practice-units-match practice-time practice-area-units',
    3: 'data practice-chart practice-ranking practice-interval-data',
    4: 'formulas practice-electric practice-temperature practice-inverse-formula',
    5: 'probability practice-probability-draw practice-probability-opposite',
    6: 'choice practice-delivery practice-luggage practice-rental',
    7: 'graphs practice-graph-match practice-graph-slope',
    8: 'logic practice-logic-order practice-logic-all',
    9: 'grid practice-grid-cut practice-grid-parallelogram',
    10: 'practical practice-free-area practice-fence practice-spokes',
    11: 'box practice-displacement practice-pour practice-joined-surface practice-faces',
    12: 'triangle quadrilateral circle practice-right-ratio practice-triangle-angle practice-parallelogram practice-diameter-chord',
    13: 'roundbody pyramid scale practice-cone-area practice-pyramid-lateral practice-box-diagonal practice-similar-volume',
    14: 'fractions practice-fraction-add practice-fraction-divide practice-fraction-expression practice-decimals practice-decimal-division',
    15: 'percent practice-fraction-percent practice-percent-part practice-percent-whole practice-percent-rate practice-ratio-parts practice-direct-proportion practice-inverse-proportion practice-percent-change practice-percent-reverse practice-percent-chain',
    16: 'powers expressions functions practice-root-product practice-power-rules practice-log-value practice-identity-product practice-trig-angle',
    17: 'equations practice-quadratic practice-radical-equation practice-log-equation practice-exponential-equation practice-rational-equation equations-linear equations-signs equations-fractions equations-brackets',
    18: 'numberline practice-number-match practice-inequality-match',
    19: 'integers practice-digits-multiple practice-digits-product practice-digits-delete',
    20: 'motion mixtures practice-meeting practice-river practice-work practice-mixture-water practice-average-speed practice-average-three practice-ring-meeting',
    21: 'reasoning practice-sets practice-integer-budget practice-whole-count practice-ring-route practice-mushroom-count practice-vase-order',
  };
  const secondLessons = {
    13: 'p14-circle-selection p14-trig-factors p14-exponential-substitution p14-log-domain p14-radical-check p14-rational-hole',
    14: 'p2-15-projection p2-15-line-plane p2-15-dihedral p2-15-distance p2-15-section-volume p2-15-coordinate-angle',
    15: 'p16-repeated-root p16-exponential-interval p16-fixed-log p16-variable-base p16-radical-inequality p16-cancelled-hole',
    16: 'h12-monthly-balance h12-two-stage-balance h12-equal-annual-payments',
    17: 'p2-18-similarity p2-18-tangents p2-18-cyclic p2-18-bisector p2-18-cevians p2-18-altitude',
    18: 'param-linear param-positive-roots param-modules param-hole param-tangent param-system',
    19: 'numbers-remainders numbers-digits numbers-extremum numbers-counterexample numbers-invariant numbers-diophantine',
  };

  // Each start lesson reserves its last three conditions for new work.
  const startLessons = [];
  function lesson(n, ids, endings = '1 2 3 4 5 6', prefix) {
    for (const id of ids.split(' ')) {
      const tasks = endings.split(' ').map(s => (prefix ?? id + '-') + s);
      startLessons.push({ n, id, tasks });
    }
  }
  lesson(1, 'geo-angles', 'sum isosceles exterior ratio bisector parallel');
  lesson(1, 'geo-right', 'hypotenuse leg sine cosine tangent perimeter');
  lesson(1, 'geo-similarity', 'side parallel perimeter area from-area split');
  lesson(1, 'geo-area', 'triangle height parallelogram common-height two-heights exterior-height');
  lesson(1, 'geo-quadrilaterals', 'rectangle trapezoid rhombus midline parallelogram-diagonal trapezoid-area', 'geo-quad-');
  lesson(1, 'geo-circle', 'inscribed central diameter tangent major-arc two-tangents');
  lesson(2, 'vec-coordinates', 'x y end start reverse equal');
  lesson(2, 'vec-length', 'basic negative points axis unknown scaled');
  lesson(2, 'vec-operations', 'sum difference scale combination equation difference-length');
  lesson(2, 'vec-dot', 'positive negative perpendicular angle self cosine');
  lesson(3, 'stereo-box', 'volume surface diagonal height diagonal-new surface-new');
  lesson(3, 'stereo-cube', 'volume edge volume-scale surface area-scale volume-new');
  lesson(3, 'stereo-prism', 'volume height area volume-new height-new lateral');
  lesson(3, 'stereo-pyramid', 'volume height prism volume-new height-new base-area');
  lesson(3, 'stereo-cylinder', 'volume lateral surface diameter height radius');
  lesson(3, 'stereo-cone', 'volume height lateral volume-new slant surface');
  lesson(3, 'stereo-sphere', 'area volume radius diameter volume-new scale');
  lesson(3, 'stereo-compound', 'cut-box tube cone-cylinder cut-new tube-new sum-new');
  lesson(4, 'prob-complement', 'count-1 chance-2 count-3 count-4 chance-5 count-6');
  lesson(4, 'prob-count prob-range');
  lesson(5, 'prob-independent', 'both-1 atleast-2 sequence-3 both-4 atleast-5 sequence-6', 'prob-');
  lesson(5, 'prob-conditional', 'afterdraw-1 full-2 conditional-3 afterdraw-4 full-5 conditional-6', 'prob-');
  lesson(5, 'prob-exact');
  lesson(6, 'algebra-exponential algebra-logarithmic eq-linear eq-rational eq-quadratic eq-root');
  lesson(7, 'algebra-cosine algebra-double-angle expr-powers expr-roots expr-fractions expr-logarithms');
  lesson(8, 'calc-tangent calc-sign calc-graph calc-integral');
  lesson(9, 'applied-formula', 'heat power pressure heat-new power-new pressure-new');
  lesson(9, 'applied-formula-limit', 'braking decay voltage braking-new decay-new voltage-new', 'applied-limit-');
  lesson(10, 'applied-motion', 'fast slow half fast-new slow-new half-new');
  lesson(10, 'applied-work', 'joint production missing joint-new production-new missing-new');
  lesson(10, 'applied-mixture', 'mix water two mix-new water-new two-new');
  lesson(11, 'fn-line fn-parabola fn-hyperbola fn-explog');
  lesson(12, 'calc-extreme');
  lesson(16, 'applied-percent', 'deposit original compare deposit-new original-new compare-new');
  lesson(16, 'applied-loan-linear', 'total three interest total-new interest-new principal-new');
  lesson(16, 'applied-loan-equal', 'two three interest two-new three-new quarter-new');
  finance('finance-lesson-01-ledger', 'finance-630197 finance-src-630129 finance-src-630219');
  finance('finance-lesson-02-deposits', 'finance-704682 finance-704683 finance-704684');
  finance('finance-lesson-03-interest-progression', 'finance-src-517569 finance-src-526293 finance-src-517568');
  finance('finance-lesson-04-first-last-payment', 'finance-src-624083 finance-517480 finance-517203');
  finance('finance-lesson-05-balance-tables', 'finance-src-701456 finance-525414 finance-526017');
  finance('finance-lesson-06-payment-bounds', 'finance-525142 finance-548818 finance-src-643163');
  finance('finance-lesson-07-equal-payments', 'finance-src-517503 finance-704627 finance-src-660699');
  finance('finance-lesson-08-unknown-in-ledger', 'finance-672873 finance-630122 finance-697032');
  finance('finance-lesson-09-rates', 'finance-704685 finance-704686 finance-src-517574');
  finance('finance-lesson-10-inverse-equal-payments', 'finance-src-628752 finance-src-707183 fipi-four-equal-total-to-principal');
  finance('finance-lesson-11-changing-conditions', 'finance-src-630110 fipi-balloon-total finance-src-561179');
  finance('finance-lesson-12-calendar', 'finance-src-513106 fipi-first-months-rate fipi-late-year-principal');
  finance('finance-lesson-13-two-stages', 'fipi-two-stage-principal fipi-two-stage-rate fipi-two-stage-midpoint');
  function finance(id, names) {
    const tasks = ['guided', 'independent'].flatMap(mode => names.split(' ').map(s => s + '-' + mode));
    startLessons.push({ n: 16, id, tasks });
  }

  function books(level, read, add) {
    const clean = 'без подсказки';
    const labels = [clean, 'после разбора', 'с помощью', 'после исправления'];
    const checked = ' · запись сверена', incomplete = ' · доработать запись';
    const known = [
      labels,
      labels.flatMap(x => [x, x + checked, x + incomplete]),
      labels.flatMap(x => [x, x + ' · знакомая задача'])
    ];
    const max = level === 'base' ? 21 : 19;
    for (let n = 1; n <= max; n++) for (const bank of [1, 2]) {
      const s = read('mathExam:book:practice:' + bank + ':' + level + ':' + n);
      if (!s || !count(s.step, 2) || !flags(s, ['correct', 'hints', 'shown', 'retry']) ||
          !text(s.input, 26) || !['', 'yes', 'no'].includes(s.paper) || !count(s.due, Number.MAX_SAFE_INTEGER) ||
          !Array.isArray(s.record) || s.record.length !== 3 ||
          !s.record.every((x, i) => x === '' || (i <= s.step && known[i].includes(x))) ||
          s.record.slice(0, s.step).some(x => !x) ||
          (s.step === 2 && (!s.due || typeof s.early !== 'boolean')) ||
          (s.prior !== undefined && typeof s.prior !== 'boolean')) continue;
      const [first, next, review] = s.record;
      const status = s.shown ? labels[1] : s.hints ? labels[2] : s.retry ? labels[3] : clean;
      const paper = s.paper === 'yes' ? checked : s.paper === 'no' ? incomplete : '';
      const extra = s.step === 1 ? paper : s.step === 2 && s.prior ? ' · знакомая задача' : '';
      if ((s.step === 2 && (!next.endsWith(checked) && !next.endsWith(incomplete))) ||
          (s.step !== 1 && s.paper !== '') || (s.step === 1 && !!paper !== !!s.due) ||
          (s.correct && !/^[+−-]?(?:\d{1,10}(?:[.,]\d{0,10})?|[.,]\d{1,10})$/.test(s.input.trim())) ||
          s.record[s.step] !== (s.correct && !(s.step === 2 && s.early) ? status + extra : '')) continue;
      // Opening a book, entering a draft or finishing the introductory example
      // alone never counts as a new independent task. Keep previous labels
      // after the switch to a new task or to delayed practice.
      const help = status !== clean || [first, next, review].some(x => x && !x.startsWith(clean)) ||
        next.endsWith(incomplete);
      const independent = next === clean + checked ||
        (next === clean && !(level === 'profile' && n >= 13)) || review === clean;
      add(n, 'Практика в книге', help, independent);
    }
  }

  function experiments(read, add) {
    for (const n of [1, 3, 5, 6, 7, 11, 14, 15, 20, 21]) for (const mode of [0, 1, 2]) {
      const s = read('mathexam.ege-baza.experiments.v1.' + n + '.' + mode);
      const steps = [1, 6, 20, 21].includes(n) ? 4 : 3;
      if (!s || !flags(s, ['guided', 'repeated']) || (!mode && !s.guided) || !count(s.misses) ||
          !count(s.current, s.guided ? steps : 1) || !Number.isSafeInteger(s.slider) || !text(s.draft, 36)) continue;
      // The example starts in guided mode. In the other two variants switching
      // to this mode is an explicit request to reveal a breakdown.
      const help = s.misses > 0 || (s.guided && (mode > 0 || s.current > 0));
      add(n, 'Наглядные опыты', help, !s.repeated && !s.guided && !help && !s.draft && s.current === 1);
    }
  }

  function baseCourse(read, add) {
    const s = read('mathexam.ege-baza.path.v1');
    if (!s || s.version !== 1 || !count(s.serial) || !object(s.lessons) || !object(s.seen) ||
        !Array.isArray(s.runs) || s.runs.length > 200) return;
    for (const [number, names] of Object.entries(baseLessons)) for (const id of names.split(' ')) {
      // Two new families have a separate rollback-compatible store inside v1.
      const packed = id === 'practice-mushroom-count' || id === 'practice-vase-order';
      const row = s.lessons[id] ?? (packed && object(s.task21Practice) && s.task21Practice[id]);
      if (!object(row) || !count(row.seed) || !count(row.stage, 4) || !count(row.step, 20) ||
          !count(row.guided) || !count(row.independent) || !flags(row, ['help', 'attempted']) ||
          !text(row.draft, 10000) || !text(row.note, 10000) || !Array.isArray(row.checks) ||
          row.checks.length > 100 || !row.checks.every(c => object(c) && count(c.seed) && flags(c, ['correct', 'independent']))) continue;
      const t = row.taskFirst;
      if (t !== undefined && (!object(t) || t.version !== 1 || t.seed !== row.seed ||
          (t.mistakes !== undefined && !count(t.mistakes, 1000)) || !text(t.stepFeedback, 4000))) continue;
      // A QR link opens help automatically. Require a submitted step, a real
      // mistake, or a submission with support. Repetition alone is ambiguous.
      const help = row.guided > 0 || (row.help && (row.attempted || row.step > 0 || !!t?.stepFeedback)) ||
        t?.mistakes > 0;
      const independent = row.independent > 0 && row.checks.some(c => c.correct && c.independent);
      add(Number(number), 'Уроки курса', help, independent);
    }
    // A run-wide help flag cannot be attributed to an individual problem.
    // Ignore the active run, blanks and placeholders after early termination.
    for (const run of s.runs) {
      if (!object(run) || !['exam', 'diagnostic'].includes(run.kind) || !count(run.seed) || !count(run.i, 21) ||
          !flags(run, ['assisted', 'interrupted']) || !Number.isFinite(run.finished) || !Number.isFinite(run.start) ||
          !Array.isArray(run.ids) || run.ids.length !== 21 || !Array.isArray(run.answers) || run.answers.length !== 21) continue;
      for (let i = 0; i < run.i; i++) {
        const a = run.answers[i], n = i + 1;
        if (!object(a) || a.id !== run.ids[i] || !baseLessons[n].split(' ').includes(a.id) ||
            a.seed !== run.seed + i || a.skipped || !text(a.value, 10000) || !a.value.trim() ||
            !flags(a, ['correct', 'previouslySeen'])) continue;
        add(n, run.kind === 'exam' ? 'Пробная работа' : 'Диагностика',
          !a.correct, a.correct && !run.assisted && !a.previouslySeen);
      }
    }
  }

  function startCourse(read, add) {
    const s = read('mathexam.profileStart2027.v1');
    if (!s || s.version !== 1 || !object(s.records) || !object(s.seen) || !object(s.sessions)) return;
    for (const {n, id, tasks} of startLessons) {
      const row = s.records[id];
      const seen = task => count(s.seen[task], 100000) && s.seen[task] > 0;
      if (object(row) && count(row.attempts, 100000) && Array.isArray(row.guided) && Array.isArray(row.independent) &&
          (row.mistakes === undefined || Array.isArray(row.mistakes))) {
        const used = task => tasks.includes(task) && seen(task);
        const help = (row.mistakes || []).some(used) || (row.attempts > 0 && row.guided.some(used));
        // 'recovered' signifies a familiar condition. Unseen checkpoint
        // successes already appear in 'independent' in the original store.
        const independent = row.attempts > 0 && row.independent.some(task => tasks.slice(-3).includes(task) && seen(task));
        add(n, 'Уроки курса', help, independent);
      }
      for (const mode of ['guided', 'plan', 'independent']) {
        const current = s.sessions[id + ':' + mode];
        if (!object(current) || !tasks.includes(current.taskId) || !seen(current.taskId) ||
            !flags(current, ['wrong', 'assisted', 'done', 'familiar', 'registered']) ||
            !Array.isArray(current.answers) || !count(current.step, 15)) continue;
        const trace = current.submissions;
        const requested = current.assisted && object(trace) && trace.version === 1 &&
          trace.taskId === current.taskId && typeof trace.started === 'string' && trace.started === current.started &&
          ['support', 'solution'].includes(trace.help);
        const guided = mode !== 'independent' && current.assisted && current.answers.some(x => text(x, 200) && x.trim());
        add(n, 'Уроки курса', current.wrong || requested || guided, false);
      }
    }
  }

  function firstSteps(read, add) {
    function valid(p, length) {
      return object(p) && count(p.pos, length - 1) && count(p.attempts) && text(p.value, 230) &&
        text(p.proof, 12000) && marks(p.marks) &&
        flags(p, ['correct', 'done', 'error', 'hint', 'shown', 'help', 'paper']);
    }
    for (let n = 13; n <= 19; n++) for (const v of [0, 1]) {
      const s = read('mx.firstPractice.1.' + n + '/' + v);
      const lengths = n === 18 ? [6, 5] : n === 19 ? [5 - v, 5 - v] : [n === 17 && v === 0 ? 8 : 5];
      if (!s || !flags(s, ['seen', 'slice']) || (!s.seen && (v === 0 || s.mode !== 'whole')) || (s.mode !== 'whole' && !count(s.mode, lengths.length - 1)) ||
          !Array.isArray(s.paths) || s.paths.length !== 2 || !valid(s.whole, 1) ||
          !s.paths.every((p, i) => valid(p, lengths[i] || 1))) continue;
      const whole = s.whole, steps = s.paths.slice(0, lengths.length);
      const used = steps.some(p => p.help || p.attempts > 0 || p.pos > 0 || p.correct || p.done);
      // 'seen' starts true in A. Opening a route or saving a proof is not
      // evidence of work. A whole-task result also requires a written attempt.
      // In B, switching from the whole problem to steps is explicit help.
      const help = used || whole.help || whole.attempts > 0 || (v === 1 && s.seen && !whole.done);
      const independent = v === 1 && whole.done && !whole.help && !whole.error && whole.attempts === 0 &&
        !!whole.value.trim() && (whole.paper || !!whole.proof.trim());
      add(n, 'Первый шаг самостоятельно', help, independent);
    }
  }

  function drawings(read, add) {
    // There is no №17 in this older trainer. Every third variant starts
    // independently, and 'open' records the switch to guided steps.
    for (const n of [13, 14, 15, 16, 18, 19]) for (let v = 0; v < 6; v++) {
      const s = read('mx.visualSteps.2027.1.' + n + '/' + v);
      if (!s || !flags(s, ['done', 'bad', 'tip', 'show', 'help', 'open', 'answer']) ||
          !count(s.attempts) || !count(s.pos, 9) || !text(s.draft, 180) || !text(s.text, 5000) || !marks(s.marks)) continue;
      const test = v % 3 === 2 && !s.open;
      const help = s.help || s.open || s.attempts > 0 || (!test && (s.pos > 0 || s.answer || s.done));
      const independent = test && s.done && !help && !s.bad && !s.show && !s.tip &&
        s.pos === 0 && !!s.draft.trim();
      add(n, 'Разбор с рисунком', help, independent);
    }
  }

  function secondPart(read, add) {
    function validAttempt(a) {
      return object(a) && typeof a.id === 'string' && Number.isFinite(a.at) && flags(a, ['correct', 'helped']) &&
        (a.kind === 'final' || (typeof a.kind === 'string' && /^step-\d{1,2}$/.test(a.kind))) &&
        Array.isArray(a.answers) && a.answers.length > 0 && a.answers.length <= 20 && a.answers.every(x => text(x, 500));
    }
    for (const [number, names] of Object.entries(secondLessons)) {
      const n = Number(number);
      for (const name of names.split(' ')) for (let i = 1; i <= (n === 13 ? 8 : 6); i++) {
        const id = name + '-' + i;
        const s = read('mathExam.profile.partTwo.v1.' + id);
        if (!s || s.version !== 1 || s.taskId !== id || !object(s.drafts) ||
            !Array.isArray(s.drafts.steps) || !Array.isArray(s.drafts.final) || !text(s.drafts.proof, 12000) ||
            !flags(s, ['helped', 'solution', 'completed', 'independent']) || !count(s.solutionSteps, 100) ||
            !Array.isArray(s.hints) || s.hints.length > 100 || !s.hints.every(h => count(h, 99)) ||
            !count(s.attemptCount) || !count(s.wrong, s.attemptCount) || !Array.isArray(s.attempts) ||
            s.attempts.length !== Math.min(s.attemptCount, 60) || !s.attempts.every(validAttempt)) continue;
        // Browsing a guided URL sets 'helped' even before a student acts.
        // The bounded trace always keeps the very first submitted answer.
        const first = s.attempts[0];
        const help = s.wrong > 0 || s.attempts.some(a => !a.correct || a.helped) ||
          (s.helped && (s.hints.length > 0 || s.solution));
        const independent = i >= 4 && s.independent && s.completed && first?.kind === 'final' &&
          first.correct && !first.helped && first.answers.every(x => x.trim());
        add(n, 'Вторая часть', help, independent);
      }
    }
  }

  globalThis.MERepeatHistory = function (level, storage) {
    if ((level !== 'base' && level !== 'profile') || !storage) return [];
    const result = new Map();
    function read(key) {
      try {
        const raw = storage.getItem(key);
        if (typeof raw !== 'string' || !raw) return null;
        const data = JSON.parse(raw);
        return object(data) && (data.version === undefined || data.version === 1) ? data : null;
      } catch { return null; }
    }
    // Both signals may occur on different conditions of the same number.
    function add(n, source, help, independent) {
      if (!help && !independent) return;
      const key = source + ':' + n, previous = result.get(key);
      result.set(key, { n, help: !!(help || previous?.help), independent: !!(independent || previous?.independent), source });
    }
    books(level, read, add);
    if(level==='profile') {
      const current=read('mathexam:ege-profil:2027:v1');
      for(const [id,t] of Object.entries(current?.tasks||{})){
        if(!/^(?:[1-9]|1[0-9])$/.test(id)||!object(t)||!count(t.assistedSolves)||!count(t.cleanSolves))continue;
        add(+id,'Профильный курс',t.assistedSolves>0,t.cleanSolves>0);
      }
    }
    if (level === 'base') {
      experiments(read, add);
      baseCourse(read, add);
    } else {
      firstSteps(read, add);
      drawings(read, add);
      startCourse(read, add);
      const e = read('mathexam.profileStart2027.extreme.v1');
      if (e && typeof e.help === 'boolean' && text(e.results, 8) && /^[sh]*$/.test(e.results)) {
        add(12, 'Практикум по экстремумам', e.help || e.results.includes('h'), e.results.includes('s'));
      }
      secondPart(read, add);
    }
    return [...result.values()].sort((a, b) => a.n - b.n);
  };
})();
