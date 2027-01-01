/* Additional attempts only. The three original course stores stay authoritative
   for their own lessons, drafts, recovery mode and exams. */
(function (w) {
  'use strict';
  // The original workshop validates every v1 row against its own schema
  // (number, not pos). Never mix formats, even when updating just one skill.
  const key = 'mathexam_ege_baza_progress_v2';
  const legacyKey = 'mathexam_ege_baza_progress_v1';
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

  // Stable IDs of the previous short lessons. The old workshop is loaded
  // only on its own URLs. In particular, its №15 uses practice-percent-chain.
  const earlierLessons = {
    budget:[1,'round','Целые упаковки'], signs:[4,'practice-electric','Квадрат в формуле'],
    tickets:[5,'practice-probability-opposite','Противоположное событие'],
    tangent:[7,'graphs','Наклон и производная'], height:[9,'practice-grid-parallelogram','Высота'],
    water:[11,'practice-pour','Переливание воды'], midpoint:[12,'triangle','Средняя линия'],
    cone:[13,'practice-cone-area','Боковая поверхность конуса'],
    decimal:[14,'practice-decimal-division','Деление на десятичную дробь'],
    percent:[15,'practice-percent-chain','До изменения'], log:[16,'practice-log-value','Логарифм'],
    root:[17,'practice-radical-equation','Уравнение с корнем'], axis:[18,'numberline','Числа на оси'],
    speed:[20,'practice-average-speed','Средняя скорость'], cuts:[21,'practice-mushroom-count','Распилы']
  };
  const earlierTests = {
    basic:['b01_buses','b14_dec','b04_neg','b14_frac','b05_prob','b15_pct','b07_slope','b09_grid','b17_lin','b21_cuts'],
    advanced:['g12_midline','g11_liquid','g16_powlog','g17_root','g18_axis','g19_div15','g20_avgspeed','g21_mushrooms']
  };
  const testName = {basic:'Экспресс-разведка основы', advanced:'Разведка на 5'};
  function earlierRoute(id, pos) {
    // Only construct local destinations from known IDs. Ignore any stored
    // links, titles or arbitrary URL parameters.
    if (id.startsWith('lesson.')) {
      const slug = id.slice(7);
      if (!Object.hasOwn(earlierLessons,slug)) return;
      const [number,family,title] = earlierLessons[slug];
      if (number === pos) return {title:'Прежний опыт · '+title,
        href:'/ege-baza/path/index.html?experience=1#lesson='+family};
    } else if (id.startsWith('diagnostic.diag_')) {
      const skill = id.slice('diagnostic.diag_'.length);
      const mode = Object.keys(earlierTests).find(k => earlierTests[k].includes(skill));
      if (mode && Number(skill.slice(1,3)) === pos) return {title:'Прежняя диагностика · '+testName[mode],
        href:'/ege-baza/?diagnostic='+mode+'&resume=1&focus=diag_'+skill};
    } else {
      const kind = /^contrast\.(match|graphs|ratios)-[a-z0-9_-]+$/i.exec(id)?.[1];
      const title = kind === 'match' && [2,7,18].includes(pos) ? 'Соответствия'
        : kind === 'graphs' && pos === 7 ? 'Высота или наклон?'
        : kind === 'ratios' && [15,20].includes(pos) ? 'Пропорции и проценты' : '';
      if (title) return {title:'Прежнее занятие · '+title, href:'/ege-baza/?workshop='+kind+'&number='+pos};
    }
  }
  function legacyDrafts() {
    if (!personal) return [];
    const links = [];
    for (const [mode, skills] of Object.entries(earlierTests)) {
      const draft = get('mathexam_base_diagnostic_v1_'+mode);
      if (!draft || !['question','review'].includes(draft.stage) || !plain(draft.answers)) continue;
      if (skills.some(skill => {
        const value = draft.answers['diag_'+skill];
        // The old number pad also saved a lone minus and a trailing comma.
        return typeof value === 'string' && value.length <= 13 && (value === '-' || /^-?\d+(,\d*)?$/.test(value));
      })) links.push({title:'Прежняя диагностика · '+testName[mode],href:'/ege-baza/?diagnostic='+mode+'&resume=1'});
    }
    return links;
  }

  // Reconstruct historical successes without creating records on a page visit.
  function overview(tasks) {
    if (!personal) return [];
    const rows = new Map(Object.entries(read()).filter(([id,r]) =>
      /^[a-z0-9_:-]{1,100}$/i.test(id) && plain(r) && status.includes(r.status)));
    for (const [id, row] of Object.entries(get(legacyKey) || {})) {
      if (!plain(row) || !status.includes(row.status) || row.status === 'viewed' ||
          !Number.isInteger(row.attemptsCount) || row.attemptsCount < 1 ||
          row.source !== id.split('.')[0]) continue;
      const route = earlierRoute(id, row.number);
      if (!route) continue;
      const when = typeof row.updatedAt === 'string' ? Date.parse(row.updatedAt) : NaN;
      rows.set('v1.'+id,{...route, legacy:true, pos:row.number, status:row.status,
        review:row.review === true, lastAttemptAt:Number.isFinite(when) ? when : 0});
    }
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
  w.EgeProgress = Object.freeze({ key, legacyKey, read, personal, record, overview, legacyDrafts });
})(window);
