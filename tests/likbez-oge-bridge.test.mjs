// node --test tests/likbez-oge-bridge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as bridge from '../likbez/ogeLikbezBridge.js';

const home = '/likbez/oge.html';
const profile = 'mathexam_likbez_v1';
const course = 'mathexam_oge_course_v1';
const origin = 'https://mathexam.space';
const trapId = 'ineq-div-neg';
const taskId = 'oge13_c';
const draft = {
  clusterId:'cluster-c', kimNumber:13, taskId, taskSeed:849201, scrollY:550,
  completedSteps:{step1_model:'-3x >= 12'}, resumeStep:'step2_final'
};
const error = {kimNumber:13, errorType:'calc', trapId, taskId};
function storage() {
  const items = new Map();
  return {
    getItem:key => items.get(key) ?? null,
    setItem:(key,value) => items.set(key,String(value)),
    removeItem:key => items.delete(key)
  };
}
function mock(key, value) {
  Object.defineProperty(globalThis, key, {value, configurable:true});
}
test.beforeEach(() => {
  mock('localStorage', storage());
  mock('sessionStorage', storage());
  mock('location', new URL(home, origin));
});

test('URL parameters are constrained and only relative same-origin returns can be used', () => {
  for (const path of ['https://example.net', '//example.net', ' /course/', 'javascript:alert(1)',
    '/javascript:test', '/\\example.net', '/%2Fexample.net', '/%255Cexample.net', '/x/..//example.net',
    '/x/%2E%2E//example.net', '/\n/next', null]) {
    assert.equal(bridge.sanitizeReturnPath(path), home);
  }
  for (const value of ['2','6','3.5','3x','NaN','', '-3']) {
    const parsed = bridge.parsePitstopContext('?mode=pitstop&trap=constructor&context=bad&from_task=not+an+id&streak='+value);
    assert.equal(parsed.targetStreak, 4);
    assert.equal(parsed.context, 'default');
    assert.equal(parsed.isPitstop, false);
    assert.equal(parsed.fromTask, null);
  }
  assert.equal(bridge.parsePitstopContext('?mode=gate&context=ege_base').context, 'ege_base');
  assert.equal(bridge.parsePitstopContext('?mode=invalid').mode, 'full');
  assert.equal(bridge.parsePitstopContext('?from_task='+'a'.repeat(41)).fromTask, null);
  assert.equal(bridge.startPitstop({trapId:'unknown', draftState:draft}),home);
  assert.equal(bridge.readOge().activePitstopReturn,null);
});

test('draft and existing query/hash survive the round trip, mismatched and repeated returns cannot reclaim it', () => {
  const returnPath = home+'?resume=1&section=c#task';
  const href = bridge.startPitstop({trapId, draftState:draft, returnPath, streak:5});
  assert.equal(href.includes('step1_model'), false);
  const ctx = bridge.parsePitstopContext(new URL(href,origin).search);
  assert.deepEqual(ctx, {
    isPitstop:true, isOgeContext:true, mode:'pitstop', context:'oge', trapId, targetStreak:5, fromTask:taskId, returnUrl:returnPath
  });
  assert.equal(bridge.completePitstop(trapId,4,ctx),null);
  assert.equal(bridge.completePitstop('zero-mid',5,ctx),null);
  assert.equal(bridge.readLikbez().traps[trapId], undefined);
  const resume = bridge.completePitstop(trapId,5,ctx);
  assert.equal(resume, home+'?resume=1&section=c&pitstop_done='+trapId+'#task');
  assert.equal(bridge.takeDraft('oge13_new'),null);
  assert.equal(bridge.takeDraft(taskId,'zero-mid'),null);
  const {createdAt,...rest} = bridge.takeDraft(taskId,trapId);
  assert.ok(Date.parse(createdAt));
  assert.deepEqual(rest,{...draft, trapId});
  assert.equal(bridge.takeDraft(taskId),null);
  assert.equal(bridge.readLikbez().traps[trapId].status,'repaired');
  assert.equal(bridge.readOge().diagnosisStats.byKim[13],undefined);
});

test('method and arithmetic diagnoses are separate and only distinct tasks cause stronger messages', () => {
  assert.equal(bridge.recordOgeError({...error, errorType:'method'}).offer,false);
  assert.deepEqual(bridge.readLikbez().traps,{});
  assert.deepEqual(bridge.recordOgeError(error), {offer:true, repeat:false, hits:1, kims:[13]});
  assert.equal(bridge.recordOgeError(error).repeat,false);
  const another = bridge.recordOgeError({...error,kimNumber:20,taskId:'oge20_d'});
  assert.deepEqual(another, {offer:true, repeat:true, hits:2, kims:[13,20]});
  const stats = bridge.readOge().diagnosisStats;
  assert.equal(stats.methodErrorsTotal,1);
  assert.equal(stats.calcTrapErrorsTotal,3);
  assert.deepEqual(stats.byKim[13].topTraps,[trapId]);
  assert.equal(bridge.readLikbez().traps[trapId].ogeHits,3);
  const labels = {[trapId]:'Деление на минус'};
  const {methodLine, likbezLine} = bridge.getTwoLineTeacherSummary(labels, {13:'Неравенства'});
  assert.match(methodLine,/№13 Неравенства .*1 ошибка/);
  assert.match(likbezLine,/Деление на минус .*3 сбоя в №13, №20/);
});

test('repair suppresses one typo today, a correct solution breaks the error run', () => {
  bridge.recordOgeError(error);
  bridge.completePitstop(trapId);
  assert.equal(bridge.recordOgeError(error).offer,false);
  assert.equal(bridge.readLikbez().traps[trapId].status,'repaired');
  assert.match(bridge.getTwoLineTeacherSummary().likbezLine,/нет$/);
  bridge.recordCorrectStep(trapId);
  assert.equal(bridge.readOge().diagnosisStats.byKim[13].solved,0);
  assert.equal(bridge.recordOgeError(error).offer,false);
  bridge.recordSolved(error);
  assert.equal(bridge.recordOgeError(error).offer,false);
  assert.equal(bridge.recordOgeError(error).offer,true);
  assert.equal(bridge.readLikbez().traps[trapId].status,'needs_work');
  bridge.completePitstop(trapId);
  const data = bridge.readLikbez();
  assert.equal(data.traps[trapId].repairedCount,2);
  data.traps[trapId].lastRepairedAt = '2020-01-01T00:00:00Z';
  localStorage.setItem(profile,JSON.stringify(data));
  assert.equal(bridge.recordOgeError(error).offer,true);
});

test('module gate and independent geometry progress are distinct, even across clusters', () => {
  const clusterId = 'cluster-f';
  const args = {clusterId, clusterTotal:4, kimNumber:15, trapId:'squares-table'};
  bridge.recordGate({clusterId, passedTraps:['squares-table'], flaggedTraps:['half-odd-dec']});
  const entry = () => bridge.readOge().clusters[clusterId];
  assert.equal(entry().gateStatus,'partial');
  assert.deepEqual(entry().flaggedTraps,['half-odd-dec']);
  assert.equal(bridge.readLikbez().traps['squares-table'].status,'verified');
  assert.equal(bridge.readLikbez().traps['half-odd-dec'].status,'needs_work');
  assert.match(bridge.getTwoLineTeacherSummary().likbezLine,/входная проверка/);
  bridge.recordSolved({...args,assisted:true});
  assert.equal(entry().progressPercent,0);
  assert.equal(bridge.readOge().geometrySafetyCount,0);
  bridge.recordSolved(args);
  bridge.recordSolved(args);
  assert.equal(entry().progressPercent,25);
  bridge.completePitstop('half-odd-dec');
  assert.deepEqual(entry().flaggedTraps,[]);
  bridge.recordGate({clusterId, passedTraps:['squares-table','half-odd-dec']});
  assert.equal(entry().gateStatus,'passed');
  assert.ok(Date.parse(entry().gatePassedAt));
  bridge.recordSolved({...args,kimNumber:19});
  bridge.recordSolved({...args,clusterId:'cluster-g',kimNumber:19});
  bridge.recordSolved({...args,clusterId:'cluster-g',kimNumber:23});
  bridge.updateOge({currentStage:2, clusters:{[clusterId]:{customField:42}}});
  assert.deepEqual(entry().masteredKimNumbers,[15,19]);
  assert.equal(entry().progressPercent,50);
  assert.equal(bridge.readOge().geometrySafetyCount,2);
  assert.equal(bridge.readOge().currentStage,2);
});

test('classic short trainers and the route preserve each other’s progress', async () => {
  mock('window', globalThis);
  mock('parent', globalThis);
  await import('../likbez/common.js');
  const original = {version:1, skills:{mult_table:{status:'mastered'}}, lastRentgen:{total:8,score:6}, diagnosticCompleted:true};
  localStorage.setItem(profile,JSON.stringify(original));
  bridge.recordOgeError(error);
  assert.equal(Likbez.save('frac_lcm','lcm-denom',4,4),true);
  const data = bridge.readLikbez();
  assert.deepEqual(data.skills.mult_table,original.skills.mult_table);
  assert.deepEqual(data.lastRentgen,original.lastRentgen);
  assert.equal(data.diagnosticCompleted,true);
  assert.equal(data.skills.frac_lcm.status,'mastered');
  assert.equal(data.traps[trapId].ogeHits,1);
  assert.equal(data.traps['frac-common-den'].status,'verified');
  bridge.recordOgeError(error);
  assert.equal(Likbez.read().traps[trapId].ogeHits,2);
});

test('corrupt JSON tolerates new work, unavailable storage keeps a same-page recovery path', () => {
  localStorage.setItem(profile,'{');
  localStorage.setItem(course,'{"diagnosisStats":{"byKim":null}}');
  bridge.recordOgeError(error);
  assert.equal(bridge.readOge().diagnosisStats.calcTrapErrorsTotal,1);
  assert.equal(bridge.persistent(),true);
  const blocked = () => { throw new Error('disabled'); };
  mock('localStorage',{getItem:blocked,setItem:blocked});
  mock('sessionStorage',{getItem:blocked,setItem:blocked});
  bridge.saveDraft(draft);
  bridge.recordOgeError(error);
  bridge.completePitstop(trapId);
  assert.equal(bridge.persistent(),false);
  assert.equal(bridge.readLikbez().traps[trapId].status,'repaired');
  assert.equal(bridge.takeDraft(taskId).scrollY,draft.scrollY);
  assert.equal(bridge.takeDraft(taskId),null);
});

test('Book practice accepts only an existing slot and four clean answers', () => {
  for (const args of [['constructor',0,4],['__proto__',0,4],['01',7,4],['01',-1,4],
      ['01','0',4],['01',2.5,4],['01',0,3],['01',0,5],['01',0,'4']]) {
    assert.equal(bridge.completeBookSeries(...args),false);
  }
  assert.equal(localStorage.getItem(profile),null);
  assert.equal(localStorage.getItem(course),null);
  assert(bridge.completeBookSeries('34',0,4));
  assert.equal(localStorage.getItem(course),null);
  const row=bridge.readLikbez().traps['equal-groups'];
  assert.deepEqual(row.bookTopics,{'34':1});
  assert.equal(row.ogeHits,0);
});

test('Book sessions share a skill without changing exam credit, diagnosis or return draft', () => {
  const first = bridge.updateOge({
    activePitstopReturn:draft,
    clusters:{'cluster-c':{flaggedTraps:[trapId,'neg-add-sub'],masteredKimNumbers:[12]}}
  });
  assert(bridge.completeBookSeries('56',0,4));
  assert(bridge.completeBookSeries('56',1,4));
  const info=bridge.readLikbez().traps[trapId];
  assert.deepEqual(info.bookTopics,{'56':2});
  assert.equal(info.repairedCount,2);
  assert.equal(info.ogeHits,0);
  const {updatedAt, ...after} = bridge.readOge();
  delete first.updatedAt;
  first.clusters['cluster-c'].flaggedTraps=['neg-add-sub'];
  assert.deepEqual(after,first);
});
