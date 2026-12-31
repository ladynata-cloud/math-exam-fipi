// Data shared by the ОГЭ route and its short arithmetic sessions. Navigation stays with the caller.
import {drills} from './oge-drills.js';
import {bookSkills, extraDrills} from './oge-book-skills.js';

const PROFILE = 'mathexam_likbez_v1';
const COURSE = 'mathexam_oge_course_v1';
const HOME = '/likbez/oge.html';
const now = () => new Date().toISOString();
const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const list = value => Array.isArray(value) ? value : [];
const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const validTrap = id => typeof id === 'string' && Object.hasOwn(drills, id);
const validTask = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(id);
const validKim = n => Number.isInteger(n) && n >= 1 && n <= 25;
const validCluster = id => typeof id === 'string' && /^cluster-[a-g]$/.test(id);

// Disabled storage or quota exhaustion must not discard a draft during an in-page session.
const memory = new Map();
function read(key) {
  let raw = memory.get(key);
  if (!memory.has(key)) {
    try { raw = localStorage.getItem(key); }
    catch { memory.set(key, null); }
  }
  try { return object(JSON.parse(raw)); }
  catch { return {}; }
}
function write(key, data) {
  data.updatedAt = now();
  const raw = JSON.stringify(data);
  try {
    localStorage.setItem(key, raw);
    memory.delete(key);
  } catch { memory.set(key, raw); }
}
export function persistent() {
  try { return !memory.size && Boolean(globalThis.localStorage); }
  catch { return false; }
}
export function readLikbez() {
  const data = read(PROFILE);
  return {
    version:1, schemaVersion:1, diagnosticCompleted:false, ...data,
    skills:object(data.skills), traps:object(data.traps)
  };
}
export function readOge() {
  const data = read(COURSE);
  const stats = object(data.diagnosisStats);
  return {
    schemaVersion:1, currentStage:1, geometrySafetyCount:0, activePitstopReturn:null, ...data,
    clusters:object(data.clusters),
    diagnosisStats:{methodErrorsTotal:0, calcTrapErrorsTotal:0, ...stats, byKim:object(stats.byKim)}
  };
}
export function updateOge(patch) {
  const oge = readOge();
  for (const [id, fields] of Object.entries(object(patch.clusters))) {
    if (validCluster(id)) oge.clusters[id] = {...object(oge.clusters[id]), ...object(fields)};
  }
  const updated = {...oge, ...patch, clusters:oge.clusters};
  write(COURSE, updated);
  return updated;
}
function cluster(oge, id) {
  const entry = object(oge.clusters[id]);
  return oge.clusters[id] = {
    progressPercent:0, ...entry, masteredKimNumbers:list(entry.masteredKimNumbers).filter(validKim)
  };
}
function trap(profile, id) {
  return profile.traps[id] = {
    status:'untested', ogeHits:0, repairedCount:0, cleanStreak:0, ...object(profile.traps[id])
  };
}
function bucket(oge, n) {
  const stats = oge.diagnosisStats.byKim;
  const entry = object(stats[n]);
  return stats[n] = {
    solved:0, methodErrors:0, calcErrors:0, ...entry, topTraps:list(entry.topTraps)
  };
}

export function recordGate({clusterId, passedTraps = [], flaggedTraps = []}) {
  if (!validCluster(clusterId)) return;
  const failed = new Set(flaggedTraps.filter(validTrap));
  const tested = new Set([...passedTraps.filter(validTrap), ...failed]);
  if (!tested.size) return;
  const profile = readLikbez();
  const oge = readOge();
  const time = now();
  for (const id of tested) {
    const info = trap(profile, id);
    info.status = failed.has(id) ? 'needs_work' : 'verified';
    info.source = 'gate_check';
    info.cleanStreak = failed.has(id) ? 0 : 1;
    info.consecutiveErrors = 0;
    info.lastTestedAt = time;
  }
  Object.assign(cluster(oge, clusterId), {
    gateStatus:failed.size ? 'partial' : 'passed',
    gatePassedAt:failed.size ? null : time,
    flaggedTraps:[...failed]
  });
  write(PROFILE, profile);
  write(COURSE, oge);
}

// Count different tasks, not repeated submissions. A new tab/session or calendar day
// should not inherit an insistence message from an earlier lesson.
const sessionHits = new Map();
function recentErrors(id, info, taskId, kim) {
  const day = new Date().toDateString();
  const key = 'oge-hit-' + id;
  let prev = sessionHits.get(id);
  if (!prev) {
    try { prev = JSON.parse(sessionStorage.getItem(key)); } catch { /* memory only */ }
  }
  const recent = info.ogeHits > 1 && prev?.day === day && prev?.repair === info.lastRepairedAt ? prev :
    {day, repair:info.lastRepairedAt, tasks:[]};
  const tasks = list(recent.tasks).filter(item => validKim(item?.kim) && validTask(item?.id));
  if (taskId && !tasks.some(task => task.id === taskId)) tasks.push({id:taskId, kim});
  recent.tasks = tasks;
  sessionHits.set(id, recent);
  try { sessionStorage.setItem(key, JSON.stringify(recent)); } catch { /* memory only */ }
  return {hits:tasks.length, kims:[...new Set(tasks.map(task => task.kim))]};
}
export function recordOgeError({kimNumber, errorType, trapId, taskId}) {
  const none = {offer:false, repeat:false, hits:0, kims:[]};
  if (!validKim(kimNumber) || !['method', 'calc'].includes(errorType)) return none;
  const oge = readOge();
  const stats = oge.diagnosisStats;
  const item = bucket(oge, kimNumber);
  if (errorType === 'method') {
    item.methodErrors = count(item.methodErrors) + 1;
    stats.methodErrorsTotal = count(stats.methodErrorsTotal) + 1;
    write(COURSE, oge);
    return none;
  }
  if (!validTrap(trapId)) return none;
  item.calcErrors = count(item.calcErrors) + 1;
  stats.calcTrapErrorsTotal = count(stats.calcTrapErrorsTotal) + 1;
  if (!item.topTraps.includes(trapId)) item.topTraps.push(trapId);
  const profile = readLikbez();
  const info = trap(profile, trapId);
  info.ogeHits = count(info.ogeHits) + 1;
  info.cleanStreak = 0;
  info.consecutiveErrors = count(info.consecutiveErrors) + 1;
  info.lastTriggeredFrom = validTask(taskId) ? taskId : null;
  info.lastTestedAt = now();
  const firstAfterRepair = info.lastRepairedAt && info.status !== 'needs_work' && info.consecutiveErrors === 1;
  const cooldown = firstAfterRepair && new Date(info.lastRepairedAt).toDateString() === new Date().toDateString();
  if (!firstAfterRepair) {
    info.status = 'needs_work';
    info.source = 'oge_error_detect';
  }
  const recent = recentErrors(trapId, info, info.lastTriggeredFrom, kimNumber);
  write(PROFILE, profile);
  write(COURSE, oge);
  return {offer:!cooldown, repeat:!cooldown && recent.hits >= 2, ...recent};
}

// A correct intermediate calculation breaks an error run, without scoring the whole КИМ.
export function recordCorrectStep(trapId) {
  if (!validTrap(trapId)) return;
  const profile = readLikbez();
  const info = profile.traps[trapId];
  if (info?.consecutiveErrors) {
    info.consecutiveErrors = 0;
    write(PROFILE, profile);
  }
}

export function recordSolved({kimNumber, trapId, clusterId, clusterTotal, assisted}) {
  if (!validKim(kimNumber)) return;
  const oge = readOge();
  const item = bucket(oge, kimNumber);
  item.solved = count(item.solved) + 1;
  if (!assisted && validCluster(clusterId)) {
    const entry = cluster(oge, clusterId);
    if (!entry.masteredKimNumbers.includes(kimNumber)) entry.masteredKimNumbers.push(kimNumber);
    if (count(clusterTotal)) entry.progressPercent = Math.min(100, Math.round(100 * entry.masteredKimNumbers.length / clusterTotal));
    const mastered = Object.values(oge.clusters).flatMap(c => list(c?.masteredKimNumbers));
    oge.geometrySafetyCount = new Set(mastered.filter(n => validKim(n) && n >= 15 && n <= 19)).size;
  }
  recordCorrectStep(trapId);
  write(COURSE, oge);
}

export function sanitizeReturnPath(path) {
  if (typeof path !== 'string' || path.length > 2048 || !/^\/(?!\/)/.test(path) ||
      /[\\\x00-\x1f\x7f]|javascript:/i.test(path)) return HOME;
  // Also check the normalized pathname: removing a ".." segment could expose a leading "//".
  const url = new URL(path, 'https://mathexam.space');
  if (url.pathname.startsWith('//') || /%(?:25|2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(url.pathname)) return HOME;
  return url.pathname + url.search + url.hash;
}
const streak = value => /^[3-5]$/.test(String(value)) ? Number(value) : 4;
export function parsePitstopContext(search = location.search) {
  const params = new URLSearchParams(search);
  const mode = ['pitstop','gate'].includes(params.get('mode')) ? params.get('mode') : 'full';
  const context = ['oge','ege_base'].includes(params.get('context')) ? params.get('context') : 'default';
  const trapId = validTrap(params.get('trap')) ? params.get('trap') : null;
  return {
    isPitstop:mode === 'pitstop' && !!trapId, isOgeContext:context === 'oge', mode, context, trapId,
    targetStreak:streak(params.get('streak')),
    fromTask:validTask(params.get('from_task')) ? params.get('from_task') : null,
    returnUrl:sanitizeReturnPath(params.get('return'))
  };
}

export function saveDraft(draftState) {
  if (!validTask(draftState?.taskId)) return false;
  updateOge({activePitstopReturn:{...draftState, createdAt:now()}});
  return true;
}
export function takeDraft(taskId, trapId) {
  const draft = readOge().activePitstopReturn;
  if (!validTask(draft?.taskId) || (taskId && draft.taskId !== taskId) ||
      (trapId && draft.trapId !== trapId)) return null;
  updateOge({activePitstopReturn:null});
  return draft;
}
export function startPitstop({trapId, streak:target, draftState, returnPath}) {
  if (!validTrap(trapId)) return HOME;
  const params = new URLSearchParams({
    mode:'pitstop', context:'oge', trap:trapId, streak:String(streak(target))
  });
  if (saveDraft({...draftState, trapId})) params.set('from_task', draftState.taskId);
  params.set('return', sanitizeReturnPath(returnPath));
  return HOME + '?' + params;
}
// The page stays open behind a book exercise. Never take or replace the
// independently saved draft from a numbered exam task.
export function completeBookSeries(topic, slot, cleanStreak) {
  if (!Object.hasOwn(bookSkills, topic) || !Number.isInteger(slot) || slot < 0 || slot >= 7 ||
      cleanStreak !== 4) return false;
  const id = bookSkills[topic][slot];
  if (!validTrap(id) && !Object.hasOwn(extraDrills, id)) return false;
  finishSeries(id, cleanStreak, topic);
  return true;
}
function finishSeries(trapId, cleanStreak, topic) {
  const profile = readLikbez();
  const info = trap(profile, trapId);
  Object.assign(info, {
    status:'repaired', source:'oge_pitstop', repairedCount:count(info.repairedCount) + 1,
    cleanStreak, consecutiveErrors:0, lastRepairedAt:now()
  });
  if (topic) {
    const topics = object(info.bookTopics);
    info.bookTopics = {...topics, [topic]:count(topics[topic]) + 1};
  }
  write(PROFILE, profile);
  const oge = readOge();
  let changed = false;
  for (const entry of Object.values(oge.clusters)) {
    if (Array.isArray(entry?.flaggedTraps) && entry.flaggedTraps.includes(trapId)) {
      entry.flaggedTraps = entry.flaggedTraps.filter(id => id !== trapId);
      changed = true;
    }
  }
  if (changed) write(COURSE, oge);
}
export function completePitstop(trapId, cleanStreak = 4, ctx = parsePitstopContext()) {
  const url = new URL(sanitizeReturnPath(ctx.returnUrl), 'https://mathexam.space');
  if (!validTrap(trapId) || (ctx.trapId && ctx.trapId !== trapId) ||
      count(cleanStreak) < streak(ctx.targetStreak)) return null;
  finishSeries(trapId, cleanStreak);
  url.searchParams.set('resume', '1');
  url.searchParams.set('pitstop_done', trapId);
  return url.pathname + url.search + url.hash;
}
const plurals = new Intl.PluralRules('ru');
function quantity(n, one, few, many) {
  return n + ' ' + ({one, few, many})[plurals.select(n)];
}
export function getTwoLineTeacherSummary(trapLabels = {}, kimLabels = {}) {
  const stats = Object.entries(readOge().diagnosisStats.byKim).filter(([n, item]) => validKim(Number(n)) && item);
  const methods = stats.filter(([, item]) => count(item.methodErrors)).map(([n, item]) =>
    '№' + n + (kimLabels[n] ? ' ' + kimLabels[n] : '') + ' (' + quantity(item.methodErrors, 'ошибка', 'ошибки', 'ошибок') + ')');
  const active = Object.entries(readLikbez().traps)
    .filter(([id, info]) => validTrap(id) && info?.status === 'needs_work')
    .sort(([, a], [, b]) => count(b.ogeHits) - count(a.ogeHits))
    .map(([id, info]) => {
      const kims = stats.filter(([, item]) => list(item.topTraps).includes(id)).map(([n]) => '№' + n);
      const source = count(info.ogeHits) ? quantity(info.ogeHits, 'сбой', 'сбоя', 'сбоев') :
        info.source === 'gate_check' ? 'входная проверка' : 'проверка техники счёта';
      return (trapLabels[id] || drills[id].title) + ' (' + source + (kims.length ? ' в ' + kims.join(', ') : '') + ')';
    });
  return {
    methodLine:methods.join(', ') || 'Пробелов по методам ОГЭ не зафиксировано',
    likbezLine:active.join(', ') || 'Активных вычислительных ловушек нет'
  };
}
