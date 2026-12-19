// Run with node --test tools/praktika-board.test.cjs. No live room or student data.
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {loadTrainerRegistry} = require('../board-server/trainer-registry');
const read = file => fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
const origin = 'https://mathexam.space';
const key = 'school-symbolic-01-method';
const lesson = 'lesson-ext-symbolic-01-repair';
const normal = {key,step:0,hint:false,solution:false,from:''};
const selected = {key:lesson,step:2,hint:true,solution:false,from:key};
const file = '/trainers/praktika.html';
const course = file + '?task=' + key;
const clone = obj => JSON.parse(JSON.stringify(obj));
const tick = () => new Promise(resolve => setImmediate(resolve));

function client(standalone = false) {
  const sent = [], listeners = [], timers = new Set();
  const parent = {
    location: new URL(origin + '/trainers/trainer-board.html'),
    postMessage: (m,to) => { assert.equal(to,origin); sent.push(clone(m)); }
  };
  const box = vm.createContext({
    parent, URL, TextEncoder, current: {...normal,privateText:'do not send'},
    setTimeout(fn,ms) { if(ms===40)timers.add(fn);return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    location: new URL(origin + (standalone ? '/praktika/' : course)),
    addEventListener(type,listener) { if(type==='message') listeners.push(listener); },
    document: {getElementById(){return null;}}
  });
  const run = s => vm.runInContext(s,box);
  run('window=this;'+(standalone?'parent=this;':''));
  run(read('trainers/board-bridge.js'));
  run(read('praktika/board.js'));
  run(read('praktika/catalog.js'));
  run(`pause=null;events=[];PraktikaBoard.bind(()=>current, async s=>{
    if (pause) await pause;
    current=s;events.push(s.key);PraktikaBoard.notify();
  })`);
  function send(type, extras={}, sender=parent, sourceOrigin=origin) {
    const data = run('('+JSON.stringify({...sent[0], type:'mathexam:'+type,...extras})+')');
    listeners.forEach(f=>f({source:sender,origin:sourceOrigin,data}));
  }
  return {box, sent, send, parent, api:box.PraktikaBoard, flush(){for (const f of [...timers]) { timers.delete(f);f(); }}};
}

test('Public URLs, picker, registry and bridge agree, without personal state', () => {
  const standalone = client(true);
  assert.equal(standalone.api.embedded,false);
  standalone.api.notify();
  assert.equal(standalone.sent.length,0);
  const link = new URL(standalone.api.url(key),origin);
  assert.equal(link.pathname,'/trainers/trainer-board.html');
  assert.equal(link.searchParams.get('trainer'),course);
  assert.equal(new URL(standalone.api.url('../x'),origin).searchParams.get('trainer'),file);
  const registry = loadTrainerRegistry({env:{}});
  const entry = registry.getByTrainerUrl(course);
  assert.equal(entry.trainerId,'praktika');
  assert.equal(entry.allowLegacyHtml,false);
  assert.equal(registry.getByTrainerUrl('/praktika/'),null);
  assert.ok(JSON.parse(read('trainers/board-picker-data.json')).entries.some(e=>e.href===file));
  const sandbox={window:{},URL,location:link};
  vm.runInNewContext(read('trainers/board-picker.js'),sandbox);
  const normalize=sandbox.window.BoardPicker.normalize;
  assert.equal(normalize('/praktika/?task='+key+'&private=redacted#private'),course);
  assert.equal(normalize('/praktika/index.html?task=invalid'),file);
  assert.notEqual(normalize('https://other.example/praktika/?task='+key),course);
  const teacher=client();
  const ready=teacher.sent[0];
  assert.equal(ready.type,'mathexam:trainer-ready');
  assert.equal(ready.trainerId,entry.trainerId);
  assert.equal(ready.trainerVersion,entry.version);
  assert.equal(ready.protocolVersion,entry.bridgeProtocolVersion);
  assert.equal(ready.stateSchemaVersion,entry.stateSchemaVersion);
});

test('Late join, switching to a lesson, a new client reconnecting, no echo or stale overwrite', async () => {
  const teacher=client(), pupil=client();
  teacher.send('hydrate',{mode:'empty'});
  teacher.send('request-trainer-state');
  const first=teacher.sent.at(-1).state;
  assert.deepEqual(first,normal);
  pupil.send('hydrate',{mode:'state',state:first});
  await tick();
  teacher.box.current={...selected,draft:'private'};
  teacher.api.notify();
  teacher.flush();
  const state=teacher.sent.at(-1).state;
  assert.deepEqual(state,selected);
  let resume;
  pupil.box.pause=new Promise(resolve=>{resume=resolve;});
  pupil.send('apply-trainer-state',{state});
  pupil.send('apply-trainer-state',{state:{...selected,step:3}});
  pupil.send('apply-trainer-state',{state:normal});
  resume();
  await tick();
  pupil.flush();
  assert.deepEqual(clone(pupil.box.events),[key,lesson,key]);
  assert.deepEqual(clone(pupil.api.getState()),normal);
  assert.equal(pupil.sent.length,1);
  const reconnect=client();
  reconnect.send('hydrate',{mode:'state',state});
  await tick();
  assert.deepEqual(clone(reconnect.api.getState()),selected);
  reconnect.send('request-trainer-state');
  assert.deepEqual(reconnect.sent.at(-1).state,state);
});

test('Wrong source, origin, instance, private fields and invalid lesson steps cannot change the page', async () => {
  const pupil=client();
  pupil.send('hydrate',{mode:'state',state:selected},{});
  pupil.send('hydrate',{mode:'state',state:selected},pupil.parent,'https://wrong.example');
  pupil.send('hydrate',{mode:'state',state:selected,bridgeInstanceId:'not-this-frame'});
  pupil.send('hydrate',{mode:'empty'});
  for(const bad of [{key:'../bad'},{from:'<img>'},{step:-1},{step:4},{step:'1'},{solution:1},{hint:'yes'},{token:'x'}]){
    const state={...selected,...bad};
    assert.equal(pupil.api.validateState(state),false);
    pupil.send('apply-trainer-state',{state});
  }
  await tick();
  assert.equal(pupil.box.events.length,0);
  pupil.send('apply-trainer-state',{state:selected});
  await tick();
  assert.equal(pupil.box.events.length,1);
});

test('On a previous server only a controlling teacher can select a different card by URL', () => {
  const host = read('trainers/trainer-board.html');
  const start=host.indexOf('function openPraktikaTask('),end=host.indexOf('function openGrade6LessonTask(',start);
  assert.ok(start>0 && end>start);
  const source={location:new URL(origin+course)};
  const calls=[];
  const sandbox=vm.createContext({
    URL, shared:{role:'teacher',roomId:'test'},state:{trainerUrl:course},
    trainerRegistry:{status:'ready'},frame:{contentWindow:source},location:new URL(origin),
    canonicalTrainerFileFromUrl: s=>new URL(s,origin).pathname.slice(1),
    canWrite:()=>true,roomReady:()=>true,missingTeacherRoomSession:false,
    openTrainer: url=>{calls.push(url);return true;},mirrorEntryFromUrl:()=>null
  });
  vm.runInContext(host.slice(start,end),sandbox);
  const select=(k,s=source)=>sandbox.openPraktikaTask(s,k);
  assert.equal(select(key),false);
  assert.equal(select(lesson,{}),false);
  assert.equal(select('x&token=secret'),false);
  assert.equal(select(lesson),true);
  sandbox.shared.role='student';
  assert.equal(select(lesson),false);
  sandbox.shared.role='teacher';
  sandbox.canWrite=()=>false;
  assert.equal(select(lesson),false);
  sandbox.canWrite=()=>true;
  sandbox.mirrorEntryFromUrl=()=>({trainerId:'praktika'});
  assert.equal(select(lesson),false);
  assert.deepEqual(calls,[file+'?task='+lesson]);
});

test('All practice and lesson keys round-trip without including answers or drafts', () => {
  const {api,box}=client(true);
  const keys=new Set(), pages=new Map();
  for(const route of box.practiceCatalog) for(const skill of route.skills) {
    if(!pages.has(skill.file))pages.set(skill.file,JSON.parse(read('praktika/data/'+skill.file)));
    const page=pages.get(skill.file);
    for(const k of skill.keys) {
      assert.equal(page[k].key,k);
      assert.ok(!keys.has(k),k);
      keys.add(k);
      const step=k.startsWith('lesson-ext-')?3:page[k].steps.length;
      assert.equal(api.validateState({...normal,key:k,step}),true,k);
      assert.equal(new URL(api.url(k),origin).searchParams.get('trainer'),file+'?task='+k);
    }
  }
  assert.equal(keys.size,1869);
  assert.equal(api.validateState({...normal,key:'school-foundation-00-method'}),false);
  assert.equal(api.validateState({...normal,from:'lesson-ext-geometry-00-mixed'}),false);
  assert.equal(api.validateState({...normal,step:41}),false);
  assert.equal(api.validateState({...normal,key:'',step:1}),false);
});
