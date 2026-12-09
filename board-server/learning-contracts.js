'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { LearningError, requireValue } = require('./learning-auth');
const pathState = require('../ege-baza/path/managed-state');
const ogePublic = require('./oge-public-contracts');
const remediation = require('./learning-remediation-contracts');
const motion = require('../trainers/motion-grade6/learning-contracts');
const liveMath = require('../trainers/live-math-proportions-managed/core.js');
const vilenkin6 = require('../courses/vilenkin-6-part-1/learning-contracts');
const vilenkinTextbook = require('../courses/vilenkin-6-part-1/textbook-learning-contracts');
const atanasyan = require('../geometry-course/textbook/learning-contracts');
const catalog = require('../learning/catalog');
const pathExamPool = require('../ege-baza/path/exam-pool');
const context = vm.createContext({}, { codeGeneration: { strings: false, wasm: false } });
for (const name of ['data.js', 'practice.js', 'equation-practice.js', 'grade7-algebra.js', 'grade7-geometry.js', 'grade7-geometry-core.js', 'grade7-geometry-practice.js', 'grade7-geometry-rebuild-base.js', 'grade7-geometry-rebuild-foundations.js', 'grade7-geometry-rebuild-triangles.js', 'grade7-geometry-rebuild-relations.js', 'grade7-geometry-rebuild-workbook.js', 'grade7-foundations.js', 'pre7-arithmetic.js', 'pre7-applications.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../ege-baza/path', name), 'utf8'), context,
    { filename: name, timeout: 1000 });
}
const D = context.PathData;
const meta = new Map(D.meta.map(item => [item.id, item]));
const clone = value => JSON.parse(JSON.stringify(value));

function bounded(value) {
  requireValue(value != null && typeof value === 'object' && !Array.isArray(value), 'LEARNING_STATE_INVALID');
  let nodes = 0;
  const visit = (item, depth) => {
    requireValue(++nodes <= 12000 && depth <= 16, 'LEARNING_STATE_INVALID');
    if (typeof item === 'number') requireValue(Number.isFinite(item), 'LEARNING_STATE_INVALID');
    else if (item && typeof item === 'object') {
      requireValue(Array.isArray(item) || [Object.prototype, null].includes(Object.getPrototypeOf(item)), 'LEARNING_STATE_INVALID');
      for (const key of Object.keys(item)) {
        requireValue(!['__proto__', 'constructor', 'prototype'].includes(key), 'LEARNING_STATE_INVALID');
        visit(item[key], depth + 1);
      }
    } else requireValue(item === null || ['string', 'boolean'].includes(typeof item), 'LEARNING_STATE_INVALID');
  };
  visit(value, 0);
  requireValue(Buffer.byteLength(JSON.stringify(value)) <= 65536, 'LEARNING_STATE_TOO_LARGE');
  return value;
}

function list() {
  return catalog.items.map(item => ({ ...item }));
}

function create(trainerId, contentId, seed = crypto.randomInt(1, 1000000)) {
  requireValue(Number.isSafeInteger(seed) && seed >= 0 && seed <= 1000000000, 'LEARNING_TASK_INVALID');
  if (trainerId === 'live-math-proportions') { requireValue(catalog.get(trainerId + ':' + contentId), 'LEARNING_TRAINER_UNKNOWN'); return liveMath.create(contentId, seed); }
  if (trainerId === 'oge-public') return ogePublic.create(contentId, seed);
  if (trainerId === 'vilenkin6-textbook') {
    requireValue(catalog.get('vilenkin6-textbook:' + contentId), 'LEARNING_TRAINER_UNKNOWN');
    return vilenkinTextbook.create(contentId, seed);
  }
  if (trainerId === 'vilenkin6-part1') {
    requireValue(catalog.get('vilenkin6-part1:' + contentId), 'LEARNING_TRAINER_UNKNOWN');
    return vilenkin6.create(contentId, seed);
  }
  if (trainerId === 'atanasyan-7-9') {
    requireValue(catalog.get('atanasyan-7-9:' + contentId), 'LEARNING_TRAINER_UNKNOWN');
    return atanasyan.create(contentId, seed);
  }
  if (trainerId === 'motion-grade6') {
    requireValue(catalog.get('motion-grade6:' + contentId), 'LEARNING_TRAINER_UNKNOWN');
    return motion.create(contentId, seed);
  }
  if (trainerId === 'oge-basics') {
    const created = remediation.create(contentId, seed);
    created.taskSpec.trainerId = trainerId;
    created.taskSpec.id = contentId;
    return created;
  }
  requireValue(trainerId === 'ege-path' && meta.has(contentId), 'LEARNING_TRAINER_UNKNOWN');
  const taskSpec = { trainerId, contentId, id: contentId, seed, contentVersion: 1, task: clone(D.task(contentId, seed)) };
  return { taskSpec, state: pathState.fresh(taskSpec) };
}

function normalize(trainerId, taskSpec, state, previousState) {
  try {
    if (trainerId === 'atanasyan-7-9') return atanasyan.normalize(taskSpec, state);
    bounded(state);
    if (trainerId === 'live-math-proportions') { liveMath.verifySpec(taskSpec); return liveMath.normalize(state, previousState); }
    if (trainerId === 'oge-public') return ogePublic.normalize(taskSpec, state, previousState);
    if (trainerId === 'vilenkin6-textbook') return vilenkinTextbook.normalize(taskSpec, state, previousState);
    if (trainerId === 'vilenkin6-part1') return vilenkin6.normalize(taskSpec, state, previousState);
    if (trainerId === 'motion-grade6') return motion.normalize(taskSpec, state);
    if (trainerId === 'oge-basics') return remediation.normalize(taskSpec, state);
    requireValue(trainerId === 'ege-path' && meta.has(taskSpec.contentId) && taskSpec.contentVersion === 1, 'LEARNING_TRAINER_UNKNOWN');
    return pathState.validate(state, taskSpec, D.correct);
  } catch (error) {
    if (error instanceof LearningError) throw error;
    throw new LearningError('LEARNING_STATE_INVALID');
  }
}

function evaluate(trainerId, taskSpec, details, normalizedState) {
  try {
    if (trainerId === 'atanasyan-7-9') return atanasyan.evaluate(taskSpec, details, normalizedState);
    bounded(details);
    if (trainerId === 'live-math-proportions') return liveMath.evaluate(taskSpec, details, normalizedState);
    if (trainerId === 'oge-public') return ogePublic.evaluate(taskSpec, details, normalizedState);
    if (trainerId === 'vilenkin6-textbook') return vilenkinTextbook.evaluate(taskSpec, details, normalizedState);
    if (trainerId === 'vilenkin6-part1') return vilenkin6.evaluate(taskSpec, details, normalizedState);
    if (trainerId === 'motion-grade6') return motion.evaluate(taskSpec, details, normalizedState);
    if (trainerId === 'oge-basics') return remediation.evaluate(taskSpec, details);
    requireValue(trainerId === 'ege-path' && meta.has(taskSpec.contentId) && taskSpec.contentVersion === 1, 'LEARNING_TRAINER_UNKNOWN');
    requireValue(typeof details.answer === 'string' && details.answer.length <= 4000, 'LEARNING_ANSWER_INVALID');
    const task = taskSpec.task;
    if (details.scope === 'step') {
      requireValue(Number.isInteger(details.step) && details.step >= 0 && details.step < task.steps.length, 'LEARNING_STEP_INVALID');
      requireValue(Array.isArray(details.answers) && details.answers.length === details.step && details.answers.every((answer, index) =>
        typeof answer === 'string' && answer.length <= 4000 && D.correct(task.steps[index], answer)), 'LEARNING_STEP_PREFIX_INVALID');
      const correct = !!D.correct(task.steps[details.step], details.answer);
      return { correct, complete: correct && details.step === task.steps.length - 1, assisted: true };
    }
    requireValue(details.scope === 'final', 'LEARNING_CHECK_INVALID');
    const correct = !!D.correct(task, details.answer);
    return { correct, complete: correct };
  } catch (error) {
    if (error instanceof LearningError) throw error;
    throw new LearningError('LEARNING_CHECK_INVALID');
  }
}

function describe(taskSpec) {
  if (taskSpec.trainerId === 'live-math-proportions') return liveMath.describe(taskSpec);
  if (taskSpec.trainerId === 'oge-public') return ogePublic.describe(taskSpec);
  if (taskSpec.trainerId === 'vilenkin6-textbook') return vilenkinTextbook.describe(taskSpec);
  if (taskSpec.trainerId === 'vilenkin6-part1') return vilenkin6.describe(taskSpec);
  if (taskSpec.trainerId === 'atanasyan-7-9') return atanasyan.describe(taskSpec);
  if (taskSpec.trainerId === 'motion-grade6') return motion.describe(taskSpec);
  if (taskSpec.trainerId === 'oge-basics') return remediation.describe(taskSpec);
  const item = meta.get(taskSpec.contentId);
  return { title: item?.title || '', prompt: taskSpec.task?.q || '', contentId: taskSpec.contentId,
    position: item?.pos, steps: taskSpec.task?.steps?.length || 1 };
}

// Identity ignores seeds and answer keys. Repetition must use a different question.
function questionIdentity(taskSpec) {
  if (taskSpec.trainerId === 'live-math-proportions') return crypto.createHash('sha256').update(liveMath.questionIdentity(taskSpec)).digest('hex');
  if (taskSpec.trainerId === 'oge-public') return crypto.createHash('sha256').update(JSON.stringify([taskSpec.contentId,taskSpec.task.q,taskSpec.task.parameters,taskSpec.task.answer])).digest('hex');
  if (taskSpec.trainerId === 'vilenkin6-textbook') return crypto.createHash('sha256').update(vilenkinTextbook.questionIdentity(taskSpec)).digest('hex');
  if (taskSpec.trainerId === 'vilenkin6-part1') return crypto.createHash('sha256').update(vilenkin6.questionIdentity(taskSpec)).digest('hex');
  if (taskSpec.trainerId === 'atanasyan-7-9') return crypto.createHash('sha256').update(atanasyan.questionIdentity(taskSpec)).digest('hex');
  if (taskSpec.trainerId === 'motion-grade6') return crypto.createHash('sha256').update(motion.questionIdentity(taskSpec)).digest('hex');
  const task = taskSpec.task || {};
  const choices = taskSpec.trainerId === 'ege-path' && meta.get(taskSpec.contentId)?.geometryRebuild
    ? task.choices?.map(choice => choice.label).sort() : task.choices;
  // The wording of these two notebook exercises changed after results had been saved.
  const notebookTask = taskSpec.trainerId === 'ege-path' && ['round', 'practice-change'].includes(taskSpec.contentId);
  const prompt = (notebookTask && task.progressKey) || task.q || task.prompt;
  return crypto.createHash('sha256').update(JSON.stringify({ trainerId: taskSpec.trainerId,
    contentId: taskSpec.contentId, prompt, choices,
    labels: task.labels, display: task.display, model: task.model, divisionTask: taskSpec.divisionTask })).digest('hex');
}

function assistance(trainerId, taskSpec, state) {
  if (trainerId === 'live-math-proportions') { liveMath.verifySpec(taskSpec); return liveMath.normalize(state).helpUsed; }
  if (trainerId === 'oge-public') return state.helpUsed || ogePublic.hasHelp(Number(taskSpec.contentId), state.native);
  if (trainerId === 'vilenkin6-textbook') return vilenkinTextbook.assistance(taskSpec, state);
  if (trainerId === 'vilenkin6-part1') return vilenkin6.assistance(taskSpec, state);
  if (trainerId === 'atanasyan-7-9') return atanasyan.assistance(taskSpec, state);
  if (trainerId === 'motion-grade6') return motion.assistance(taskSpec, state);
  if (trainerId === 'ege-path') return state.work.help || state.work.stage < 3 || !!state.view.hintText;
  if (trainerId === 'oge-basics') return state.view === 'learn' || state.hint > 0 || ['hint', 'solution'].includes(state.feedback.kind);
  return false;
}

function expectedText(taskSpec) {
  if (taskSpec.trainerId === 'ege-path') {
    if (taskSpec.task.answerKind === 'solutions') return 'Например: ' + taskSpec.task.solutions[0];
    if (taskSpec.task.rule) return 'Возможны разные ответы, удовлетворяющие условию';
    return D.answerText(taskSpec.task);
  }
  return '';
}

function textbookHelp(taskSpec,state,request) {
  requireValue(taskSpec?.trainerId==='vilenkin6-textbook','LEARNING_TRAINER_UNKNOWN');
  try { return vilenkinTextbook.help(taskSpec,state,request); }
  catch (_) { throw new LearningError('LEARNING_HELP_CONTEXT_CHANGED',409); }
}

function textbookHelpContext(taskSpec,state) {
  requireValue(taskSpec?.trainerId==='vilenkin6-textbook','LEARNING_TRAINER_UNKNOWN');
  try { vilenkinTextbook.normalize(taskSpec,state); }
  catch (_) { throw new LearningError('LEARNING_HELP_CONTEXT_CHANGED',409); }
}

function examPool(position) {
  const ids = new Set(pathExamPool.select(D.meta, position).map(item => item.id));
  return list().filter(item => item.trainerId === 'ege-path' && ids.has(item.contentId));
}

module.exports = { list, create, normalize, evaluate, describe, questionIdentity, assistance, expectedText, textbookHelp, textbookHelpContext, examPool };
