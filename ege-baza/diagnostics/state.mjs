import {completeNumber, inputPattern} from './bank.mjs';
import {exercises} from './ru.mjs';

const archive = 'mathexam.ege-baza.diagnostics.v1';
const arithmetic = 'mathexam_likbez_v1';
const plain = value => value && typeof value === 'object' && !Array.isArray(value);
const personal = window.EgeProgress?.personal === true;

function read(key) {
  if (!personal) return {};
  try {
    const raw = localStorage.getItem(key);
    const value = raw === null ? {} : JSON.parse(raw);
    if (plain(value)) return value;
  } catch {}
  document.getElementById('storage').hidden = false;
  return null;
}

function write(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    document.getElementById('storage').hidden = false;
  }
}

export function restore(mode, items) {
  const saved = read(archive)?.[mode];
  if (!plain(saved) || saved.version !== 1 || !Number.isInteger(saved.index) ||
      !items[saved.index] || !Array.isArray(saved.answers) || saved.answers.length !== items.length ||
      !Array.isArray(saved.usedRef) || !saved.answers.every(raw =>
        typeof raw === 'string' && raw.length <= 12 && inputPattern.test(raw) &&
        (saved.complete !== true || raw === '' || completeNumber(raw)))) return null;
  return {
    index: saved.index, answers: saved.answers,
    usedRef: items.map((_, i) => saved.usedRef[i] === true), complete: saved.complete === true
  };
}

export function save(mode, state) {
  if (!personal) return;
  const db = read(archive);
  if (db) write(archive, {...db, [mode]: {...state, version: 1, updatedAt: Date.now()}});
}

export function recordResults(mode, rows) {
  if (!personal) return;
  const additions = [];
  const createdAt = new Date().toISOString();
  for (const {item, raw, usedRef, result} of rows) {
    const status = {correct:'solved_independent', skipped:'viewed'}[result.kind] || 'needs_review';
    if (!window.EgeProgress.record(item.id, {
      pos: item.pos, title: exercises[item.id].title, status, answer: raw,
      usedRefSheet: usedRef, detectedTrapId: result.id || null,
      href: '/ege-baza/diagnostics/?resume=1&mode=' + mode + '&focus=' + item.id
    })) document.getElementById('storage').hidden = false;

    if (result.kind === 'likbez') {
      additions.push({
        source:'ege-baza-diag', mode, itemId:item.id, taskNumber:item.pos, trapId:result.id,
        category:result.category, createdAt,
        returnUrl:'/ege-baza/diagnostics/?resume=1&mode=' + mode + '&focus=' + item.id
      });
    }
  }

  if (!additions.length) return;
  const data = read(arithmetic);
  if (!data) return;
  const previous = data.incomingBridges;
  if (previous == null || Array.isArray(previous)) {
    const replace = new Set(additions.map(row => row.itemId));
    data.incomingBridges = (previous || []).filter(row =>
      row?.source !== 'ege-baza-diag' || !replace.has(row.itemId)).concat(additions);
  } else if (plain(previous)) {
    for (const row of additions) previous[row.itemId] = row;
  } else return;
  write(arithmetic, {version:1, schemaVersion:1, skills:{}, traps:{}, diagnosticCompleted:false, ...data});
}
