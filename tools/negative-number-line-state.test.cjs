'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../trainers/negative-numbers-line.html'),'utf8');
function part(start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert(a>=0&&b>a,start);return source.slice(a,b)}
function fixture(groupLesson = false){
  const classes = new Set();
  const hintClasses = {add: key => classes.add(key), remove: key => classes.delete(key), contains: key => classes.has(key),
    toggle: (key, on) => on ? classes.add(key) : classes.delete(key)};
  let publications = 0;
  const task={a:-3,b:5,op:'+',res:2,label:'-3 + 5'};
  const fields={instr:{className:'instr ',textContent:'Шаг 1'},feedback:{className:'feedback ',textContent:''},ans:{value:'',disabled:true},check:{disabled:true},hintBox:{textContent:'',classList:hintClasses}};
  const c=vm.createContext({SEED:'fixture',mode:'add',level:'easy',task,phase:'start',hintCount:0,taskNo:1,visual:{start:null,end:null,traveler:null,arc:null,wrong:null},GROUP_LESSON_MODE:groupLesson,el:id=>fields[id],renderExpr(){},clsClear(){},setSeg(){},mark(){},traveler(){},arc(){},points:{},Date,setTimeout,clearTimeout,move:()=>5,gen:()=>({a:1,b:-2,op:'+',res:-1,label:'1 + (-2)'}),notifyBoardState:()=>{publications++}});
  vm.runInContext([part('let hintTimer=', 'const KEY='),part('function copyTask(', 'function setSeg('),part('function getBoardTrainerState(', 'function applyBoardTrainerState('),part('function applyBoardTrainerState(', 'window.getBoardTrainerState='),part('function instr(', 'function newTask('),part('function newTask(', '\nfunction '),part('function hint(', '\nfunction ')].join('\n'),c);
  return {fields,c,publications:()=>publications,read:()=>JSON.parse(JSON.stringify(c.getBoardTrainerState()))};
}
test('initial class bytes are canonical and survive actual adapter roundtrip',()=>{
  const a=fixture(),b=fixture(),first=a.read();
  assert.equal(first.instructionClass,'instr');assert.equal(first.feedbackClass,'feedback');
  b.c.applyBoardTrainerState(first);assert.deepEqual(b.read(),first);
});
test('all meaningful phase and feedback classes are retained without trailing whitespace',()=>{
  const f=fixture();
  for(const kind of ['','good','err','step']){
    f.c.instr('test',kind);assert.equal(f.fields.instr.className,kind?'instr '+kind:'instr');
    assert.equal(f.read().instructionClass,f.fields.instr.className);
  }
  for(const kind of ['','ok','fail','info']){
    f.c.feedback('test',kind);assert.equal(f.fields.feedback.className,kind?'feedback '+kind:'feedback');
    assert.equal(f.read().feedbackClass,f.fields.feedback.className);
  }
});
test('old snapshots with extra class spaces still apply and normalize losslessly',()=>{
  const a=fixture(),b=fixture();const old={...a.read(),instructionClass:'instr  step ',feedbackClass:'feedback  info '};
  b.c.applyBoardTrainerState(old);
  assert.deepEqual(b.read(),{...old,instructionClass:'instr step',feedbackClass:'feedback info'});
});

test('a handoff restores the remaining hint time, including a second snapshot before expiry', t => {
  t.mock.timers.enable({apis:['Date','setTimeout'], now:10000});
  const writer = fixture(), receiver = fixture();
  writer.c.hint();
  const shared = writer.read();
  assert.equal(shared.hintVisible, true);
  assert.equal(shared.hintExpiresAt, 14500);
  t.mock.timers.tick(3000);
  receiver.c.applyBoardTrainerState(shared);
  assert.deepEqual(receiver.read(), shared);
  t.mock.timers.tick(1250);
  receiver.c.applyBoardTrainerState(writer.read());
  t.mock.timers.tick(249);
  assert.equal(receiver.read().hintVisible, true);
  assert.equal(receiver.publications(), 0, 'hydration does not echo a hint');
  t.mock.timers.tick(1);
  assert.equal(receiver.read().hintVisible, false);
  assert.equal(receiver.read().hintExpiresAt, 0);
  assert.deepEqual(receiver.read(), writer.read());
  assert.equal(receiver.publications(), 1, 'expiry is published once on the ordinary trainer');
});

test('a new task cancels its predecessor’s callback, and a cleared snapshot stays cleared', t => {
  t.mock.timers.enable({apis:['Date','setTimeout'], now:10000});
  const trainer = fixture(), observer = fixture();
  trainer.c.hint();
  observer.c.applyBoardTrainerState(trainer.read());
  t.mock.timers.tick(1000);
  trainer.c.newTask();
  const cleared = trainer.read();
  assert.equal(cleared.hintText, '');
  assert.equal(cleared.hintVisible, false);
  assert.equal(cleared.hintExpiresAt, 0);
  observer.c.applyBoardTrainerState(cleared);
  trainer.c.hint();
  const newer = trainer.read();
  assert.equal(newer.taskNo, 2);
  assert.equal(newer.hintExpiresAt, 15500);
  const count = trainer.publications();
  t.mock.timers.tick(3500);
  assert.equal(trainer.read().hintVisible, true);
  assert.equal(trainer.publications(), count);
  assert.deepEqual(observer.read(), cleared);
  assert.equal(observer.publications(), 0, 'replaced hint cannot later publish an expiry');
  t.mock.timers.tick(1000);
  assert.equal(trainer.read().hintVisible, false);
  assert.equal(trainer.publications(), count + 1);
});

test('overdue snapshots expire on the next tick; legacy hints get one bounded display period', t => {
  t.mock.timers.enable({apis:['Date','setTimeout'], now:10000});
  const old = fixture(), legacy = fixture();
  const visible = {...legacy.read(), hintText:'Подсказка', hintVisible:true};
  old.c.applyBoardTrainerState({...visible, hintExpiresAt:9000});
  const inherited = {...visible};
  delete inherited.hintExpiresAt;
  legacy.c.applyBoardTrainerState(inherited);
  assert.equal(legacy.read().hintExpiresAt, 14500);
  t.mock.timers.tick(0);
  assert.equal(old.read().hintVisible, false);
  t.mock.timers.tick(4499);
  assert.equal(legacy.read().hintVisible, true);
  t.mock.timers.tick(1);
  assert.equal(legacy.read().hintVisible, false);
});

test('a group observer retains the writer’s deadline until authoritative hide arrives', t => {
  t.mock.timers.enable({apis:['Date','setTimeout'], now:10000});
  const group = fixture(true);
  const visible = {...group.read(), hintText:'Подсказка', hintVisible:true, hintExpiresAt:10500};
  group.c.applyBoardTrainerState(visible);
  t.mock.timers.tick(501);
  assert.deepEqual(group.read(), visible);
  assert.equal(group.publications(), 0);
  group.c.applyBoardTrainerState({...visible, hintVisible:false, hintExpiresAt:0});
  assert.equal(group.read().hintVisible, false);
});
