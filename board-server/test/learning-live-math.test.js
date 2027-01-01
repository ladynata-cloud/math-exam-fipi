'use strict';

// Real HTTP + SQLite; all people and credentials below are synthetic fixtures.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const express = require('express');
const { LearningStore } = require('../learning-store');
const { createLearningApi } = require('../learning-api');
const { createTeachingRouter } = require('../learning-teaching');
const { createLearningRunsRouter } = require('../learning-runs');
const { FamilyAccess } = require('../learning-family');
const { hashPassword, tokenHash } = require('../learning-auth');
const contracts = require('../learning-contracts');
const ORIGIN = 'https://family.example.test', DAY = 86400000;
const PASSWORD = 'synthetic family password';
const hashed = hashPassword(PASSWORD);
const secret = () => randomBytes(32).toString('base64url');

async function fixture(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'learning-live-math-'));
  const filePath = path.join(directory, 'learning.sqlite');
  let now = 1800000000000;
  const store = new LearningStore({ filePath, contracts, clock: () => now }); assert(store.available);
  const teacher = store.activate(store.bootstrap({ login: 'family_teacher', name: 'Fixture teacher' }).invitationToken, await hashed);
  const pending = store.createStudent(teacher.account, { login: 'family_pending', name: 'Fixture pending pupil' });
  const student = store.createSession(store.createStudent(teacher.account, { login: 'family_pupil', name: 'Fixture pupil' }, await hashed).student.id);
  const peer = store.createSession(store.createStudent(teacher.account, { login: 'family_peer', name: 'Fixture peer' }, await hashed).student.id);
  const api = createLearningApi({ store, clock: () => now, publicOrigin: ORIGIN, secureCookies: true });
  const runs = createLearningRunsRouter(api), teaching = createTeachingRouter(api), family = new FamilyAccess(store);
  const app = express(); app.use(express.json()); app.use('/api/learning', api.router, runs.router, teaching);
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); store.close(); fs.rmSync(directory, { recursive: true, force: true }); });
  async function request(route, body, session = teacher, extra = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/learning${route}`, {
      method: body === undefined ? 'GET' : 'POST', headers: {
        ...(session ? { Cookie: session.cookie || '__Host-mathexam_learning=' + session.sessionToken } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json', Origin: ORIGIN,
          ...(session ? { 'X-CSRF-Token': session.body?.csrfToken || tokenHash('learning-csrf:' + session.sessionToken) } : {}) }), ...extra
      }, ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    return { status: response.status, body: await response.json(), headers: response.headers,
      cookie: response.headers.get('set-cookie')?.split(';')[0] };
  }
  const route = id => '/teacher/students/' + id + '/parent-access';
  async function issue(id = student.account.id) {
    const before = await request(route(id)); assert.equal(before.status, 200);
    const result = await request(route(id), { name: 'Fixture parent', expectedVersion: before.body.parentAccess.version });
    assert.equal(result.status, 200); return result.body;
  }
  const activate = (invitationToken, password = PASSWORD) => request('/parent/activate', { token: invitationToken, password }, null);
  const login = (login, password = PASSWORD, session = null) => request('/parent/login', { login, password }, session);
  async function activated(id = student.account.id) { const issued = await issue(id), parent = await activate(issued.invitationToken); assert.equal(parent.status, 200); return { issued, parent }; }
  return { store, family, runs, filePath, api, teacher, student, peer, pending, request, route, issue, activate, activated, login, now: () => now, advance: ms => { now += ms; } };
}

const C=require('../../trainers/live-math-proportions-managed/core.js');
const catalog=require('../../learning/catalog');
const id='live-math-proportions', content='expedition-15', op=()=>require('node:crypto').randomUUID();
test('fixed fifteen-step catalog, pinning and correct/incorrect grading',()=>{
 const item=catalog.get(id+':'+content);assert.equal(item.taskCount,15);assert.equal(item.grade6,true);
 const created=contracts.create(id,content,17);assert.equal(created.taskSpec.contentVersion,1);assert.deepEqual(created.taskSpec.task.items.map(q=>q.answer),[8,4.5,2.5,3,8,2,35,27,20,20,60,80,45,60,80]);
 assert.equal(contracts.questionIdentity(created.taskSpec),contracts.questionIdentity(contracts.create(id,content,999).taskSpec));
 assert.throws(()=>contracts.create(id,'unlisted',1),{code:'LEARNING_TRAINER_UNKNOWN'});
 let state=created.state;
 for(let i=0;i<C.size;i++){
  const wrong=C.change(C.change(state,'input','9999'),'check');assert.equal(contracts.evaluate(id,created.taskSpec,{scope:'step',step:i,answer:'9999'},wrong).correct,false);
  const next=C.change(C.change(wrong,'input',String(C.tasks[i].answer).replace('.',',')),'check');
  assert.deepEqual(contracts.normalize(id,created.taskSpec,next,state),next);
  assert.deepEqual(contracts.evaluate(id,created.taskSpec,{scope:'step',step:i,answer:next.answer},next),{correct:true,complete:i===14,assisted:false});
  assert.throws(()=>contracts.evaluate(id,created.taskSpec,{scope:'step',step:i,answer:'9999'},next));
  state=C.change(next,'next');
 }
 assert.equal(C.completed(state),15);assert.throws(()=>contracts.normalize(id,created.taskSpec,state,created.state));
 const tampered=structuredClone(created.taskSpec);tampered.task.items[0].answer=999;assert.throws(()=>contracts.normalize(id,tampered,created.state));
});
test('existing student and parent, private online assignment, durable steps and honest completion',async t=>{
 const f=await fixture(t),student=f.student,peer=f.peer;
 const old=(await f.request('/attempts',{opId:op(),trainerId:'ege-path',contentId:'equations-linear'},student)).body.attempt;
 const {parent}=await f.activated();const parentBefore=(await f.request(f.route(student.account.id))).body.parentAccess;
 const payload={opId:op(),learnerIds:[student.account.id],title:'Fixture expedition',trainerId:id,contentId:content};
 assert.equal((await f.request('/assignments',payload,student)).status,403);
 const created=await f.request('/assignments',payload);assert.equal(created.status,201);
 const ass=created.body.assignments[0];let attempt=ass.attempt;
 assert.equal((await f.request('/attempts/'+attempt.id,undefined,student)).status,404);
 assert.equal((await f.request('/assignments/'+ass.id+'/publish',{opId:op()})).status,200);
 assert.equal((await f.request('/attempts/'+attempt.id,undefined,peer)).status,404);
 async function send(type,state,details){
  const body={opId:op(),expectedVersion:attempt.version,type,payload:{state,...(type==='check'?{details}:type==='hint'?{step:state.index}:{})}};
  const r=await f.request('/attempts/'+attempt.id+'/actions',body,student);assert.equal(r.status,200,JSON.stringify(r.body));attempt=r.body.attempt;return r.body;
 }
 const bogus={...C.initial(),index:15,prefix:C.tasks.map(q=>String(q.answer))};
 assert.equal((await f.request('/attempts/'+attempt.id+'/actions',{opId:op(),expectedVersion:attempt.version,type:'state',payload:{state:bogus}},student)).status,400);
 let s=C.change(C.change(attempt.state,'input','999'),'check');let r=await send('check',s,{scope:'step',step:0,answer:'999'});assert.equal(r.evaluation.correct,false);assert.equal(attempt.outcome,'started');
 await send('hint',C.change(attempt.state,'hint'));
 for(let i=0;i<C.size;i++){
  s=C.change(C.change(attempt.state,'input',String(C.tasks[i].answer).replace('.',',')),'check');
  r=await send('check',s,{scope:'step',step:i,answer:s.answer});assert.equal(r.evaluation.complete,i===14);
  if(i<14)assert.equal(attempt.outcome,'started');
  await send('state',C.change(attempt.state,'next'));
  if(i===6){const restored=(await f.request('/attempts/'+attempt.id,undefined,student)).body;assert.deepEqual(restored.state,attempt.state)}
 }
 assert.equal(attempt.outcome,'hinted');
 const submitted=await f.request('/attempts/'+attempt.id+'/submit',{opId:op(),expectedVersion:attempt.version},student);assert.equal(submitted.status,200);
 const overview=await f.request('/parent/overview',undefined,parent);assert.equal(overview.status,200);assert(overview.body.progress.recent.some(row=>row.title===C.title&&row.outcome==='hinted'));assert(overview.body.homework.recent.some(row=>row.title==='Fixture expedition'));
 assert.deepEqual((await f.request(f.route(student.account.id))).body.parentAccess,parentBefore);
 assert.deepEqual((await f.request('/attempts/'+old.id,undefined,student)).body,old);
 for(const key of ['taskSpec','learnerId','teacherId','state','answer','sessionToken'])assert(!JSON.stringify(overview.body).includes('"'+key+'"'));
 assert.equal((await f.request('/attempts/'+attempt.id,undefined,parent)).status,401);
});

test('correct stages require check events; repeated fixed assignments are familiar practice and progress is private', async t=>{
 const f=await fixture(t),student=f.student,peer=f.peer;
 async function assign(title){
  const created=await f.request('/assignments',{opId:op(),learnerIds:[student.account.id],title,trainerId:id,contentId:content});
  assert.equal(created.status,201);
  const a=created.body.assignments[0];
  assert.equal((await f.request('/assignments/'+a.id+'/publish',{opId:op()})).status,200);
  return a.attempt;
 }
 async function finish(attempt){
  for(let i=0;i<C.size;i++){
   const next=C.change(C.change(attempt.state,'input',String(C.tasks[i].answer)),'check');
   if(i===0){
    for(const type of ['state','hint']){
     const payload={state:next,...(type==='hint'?{step:i}:{})};
     const rejected=await f.request('/attempts/'+attempt.id+'/actions',{opId:op(),expectedVersion:attempt.version,type,payload},student);
     assert.equal(rejected.status,400,type+' must not silently grade a stage');
    }
    const restored=(await f.request('/attempts/'+attempt.id,undefined,student)).body;
    assert.equal(restored.version,attempt.version);assert.deepEqual(restored.state,attempt.state);
   }
   const checked=await f.request('/attempts/'+attempt.id+'/actions',{opId:op(),expectedVersion:attempt.version,type:'check',payload:{state:next,details:{scope:'step',step:i,answer:next.answer}}},student);
   assert.equal(checked.status,200,JSON.stringify(checked.body));attempt=checked.body.attempt;
   assert.equal(checked.body.evaluation.complete,i===14);
   const advanced=await f.request('/attempts/'+attempt.id+'/actions',{opId:op(),expectedVersion:attempt.version,type:'state',payload:{state:C.change(attempt.state,'next')}},student);
   assert.equal(advanced.status,200);attempt=advanced.body.attempt;
  }
  return attempt;
 }
 const first=await finish(await assign('First expedition'));
 assert.equal(first.outcome,'independent');
 const second=await finish(await assign('Familiar expedition'));
 assert.equal(second.outcome,'practiced','the same pinned conditions cannot inflate independent results');
 const report=await f.request('/teacher/students/'+student.account.id+'/report');
 for(const attempt of [first,second]){
  const row=report.body.attempts.find(a=>a.id===attempt.id);assert.equal(row.checks,15);assert.equal(row.wrongChecks,0);
 }
 const progress=(await f.request('/progress',undefined,student)).body.progress;
 assert(progress.some(p=>p.trainerId===id&&p.contentId===content&&p.completed));
 const other=(await f.request('/progress',undefined,peer)).body.progress;
 assert(!other.some(p=>p.trainerId===id),'peer sees no game progress');
});
