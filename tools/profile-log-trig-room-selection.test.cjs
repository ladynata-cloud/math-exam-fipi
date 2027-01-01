'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const ROOT = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(ROOT, 'trainers/trainer-board.html'), 'utf8');
const origin = 'https://mathexam.space';
function part(start, end) {
  const from = source.indexOf(start), to = source.indexOf(end, from + start.length);
  assert(from >= 0 && to > from, start); return source.slice(from, to);
}
const adapters = new Map([
  ['ege-profile-circle', ['__profileCircleBoard', '#task/prep-negative/guided']],
  ['ege-profile-log-trig', ['__profileLogTrigBoard', '#practice/expr-logarithms/guided']],
  ['ege-profile-planimetry', ['__profilePlanimetryBoard', '#practice/geo-right/guided']],
  ['ege-profile-vectors', ['__profileVectorsBoard', '#practice/vec-length/guided']],
  ['ege-profile-stereometry', ['__profileStereoBoard', '#practice/stereo-box/guided']],
  ['ege-profile-probability', ['__profileProbabilityBoard', '#practice/prob-count/guided']],
  ['ege-profile-equations', ['__profileEquationsBoard', '#practice/eq-linear/guided']],
  ['ege-profile-expressions', ['__profileExpressionsBoard', '#practice/expr-powers/guided']],
  ['ege-profile-compound-probability', ['__profileCompoundProbabilityBoard', '#practice/prob-independent/guided']],
  ['ege-profile-derivative', ['__profileDerivativeBoard', '#practice/calc-tangent/guided']],
  ['ege-profile-formulas', ['__profileFormulasBoard', '#practice/applied-formula/guided']],
  ['ege-profile-word-problems', ['__profileWordProblemsBoard', '#practice/applied-motion/guided']],
  ['ege-profile-functions', ['__profileFunctionsBoard', '#practice/fn-line/guided']],
  ['ege-profile-extrema', ['__profileExtremaBoard', '#practice/calc-extreme/guided']]
]);
function fixture(id) {
  const file = 'trainers/' + id + '.html', [key, route] = adapters.get(id);
  const selected = {route, progress:{taskId:'second-selected-task',draft:'private synthetic draft'}, view:{hintOpen:true}};
  const child = {location:new URL(origin + '/' + file + '?child-only=omit' + route),[key]:{getState:()=>selected,validateState:value=>value === selected}};
  const entry = {trainerId:id,file,trainerVersion:'1.0.0',protocolVersion:1,stateSchemaVersion:1,allowLegacyHtml:false};
  const p = vm.createContext({window:{},location:new URL(origin + '/trainers/trainer-board.html'),URL,TextEncoder,
    frame:{contentWindow:child},state:{trainerUrl:'/' + file + '?from=cabinet&note=%2B+%26#lesson/old'},
    drawing:false, textDraft:null, pendingHistory:null, creatingRoom:false,roomConnectGeneration:0,sheetRoom:null,privateDraftId:'',
    timer:null,setTimeout,clearTimeout,AbortController,Blob,persistLocalBoard:()=>true,roomStateReceived:true,
    serverCheckGeneration:0,teacherSessionUnavailable:false,roomFeedback(){},logConnection(){},
    publicSnapshot:()=>({currentPage:0,trainerUrl:p.state.trainerUrl,pages:[{id:'fixture-page',bg:'grid',strokes:[]}]}),
    saveTeacherRoomSession:()=>true,replaceTeacherRoomUrl:()=>true,
    shared:{role:'teacher',server:'https://room.example',roomId:'new-room',connected:true,control:'teacher',me:{participantId:'teacher'},socket:{connected:true}},
    trainerRegistry:{status:'ready',server:'https://room.example',byId:new Map([[id,entry]]),byFile:new Map([[file,entry]])},
    setMirrorStatus(){}
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'trainers/board-picker.js'), 'utf8'),p);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'trainers/board-bridge.js'), 'utf8'),p);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'trainers/board-delivery-ui.js'), 'utf8'),p);
  p.MathExamBoard=p.window.MathExamBoard;p.normalizeTrainer=p.window.BoardPicker.normalize;
  vm.runInContext([
    part('const TRAINER_PATH_LIMITS=', 'const trainerRegistry='),
    part('function unsafePathText(', 'function validateTrainerRegistryResponse('),
    part('function protectedPetersonId(', 'function trainerSelectionForRegistry('),
    part('function mirrorEntryFromPayload(', 'function trustedTrainerOrigin('),
    part('function roomReady(){', 'let roomConnectGeneration=0;'),
    part('function addBoardSeedToTrainerUrl(', 'function compatLabel('),
    part('function bridgeStateFromPayload(', 'function requestTrainerState('),
    part('function rememberServer(', 'let state=load();'),
    part('async function roomRequest(', 'function roomFeedback('),
    part('async function createRoom(','async function connectRoom(){')
  ].join('\n'),p);
  return {p,child,selected,key,entry,route,file};
}
function roomCreationHarness(p, registry) {
  const calls={rooms:0,connected:0,navigations:[]};
  Object.assign(p,{serverUrl:{value:'https://room.example'},trainerUrl:{},studentLink:{},roomBadge:{},DEFAULT_SERVER:'https://room.example',SERVER_KEY:'server',
    normalizeServer:value=>value,loadTrainerRegistry:()=>registry,setStatus(){},setControlState(){},setParticipants(){},
    setTrainerFrameSrc:value=>calls.navigations.push(value),save(){},makeStudentLink:()=> 'synthetic-invitation',updateControlUi(){},localStorage:{setItem(){}},
    fetch:async()=>{calls.rooms++;return {ok:true,json:async()=>({roomId:'fresh-room',teacherToken:'teacher-fixture',studentToken:'student-fixture'})};},
    connectRoom:async()=>{calls.connected++;}
  });
  return calls;
}
const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
test('continuing an unrelated trainer remains independent of a pending registry request', async () => {
  const {p}=fixture('ege-profile-circle');
  p.state.trainerUrl='negative-numbers-line.html?seed=fixture-seed#local-draft';
  p.trainerRegistry.status='pending';
  const calls=roomCreationHarness(p,new Promise(()=>{}));
  const creating=p.createRoom(true);
  await settle();
  assert.equal(calls.rooms,1,'room creation must not wait for an unrelated registry refresh');
  assert.equal(calls.connected,1,'room acceptance and registry arrival retain either ordering');
  await creating;
  assert.equal(p.shared.preparedProfileTrainer,null);
  assert.equal(p.state.trainerUrl,'negative-numbers-line.html?seed=fixture-seed#local-draft');
});
test('creating a fresh room saves the previous sheet and starts without its pages or profile draft', async () => {
  const {p,child,key}=fixture('ege-profile-log-trig');
  const previousPages=[{objects:['previous drawing']}], freshPage={objects:[]}, saved=[];
  p.state.pages=previousPages;
  p.sheetRoom={roomId:p.shared.roomId,server:'https://room.example'};
  let reads=0;
  const getState=child[key].getState;
  child[key].getState=()=>{reads++;return getState();};
  Object.assign(p,{
    imageImportEpoch:0, cancelGesture(){}, closeTextEditor(){}, clearPendingHistory(){},
    invalidateTrainerBridge(){}, latestTrainerState:null, current:null, sync(){}, blank:()=>freshPage,
    persistLocalBoard(){saved.push({roomId:p.sheetRoom.roomId,pages:p.state.pages});return true;}
  });
  const calls=roomCreationHarness(p,Promise.resolve());
  await p.createRoom();
  assert.equal(calls.connected,1);
  assert.deepEqual(saved,[{roomId:'new-room',pages:previousPages}]);
  assert.equal(p.state.pages.length,1);
  assert.equal(p.state.pages[0],freshPage);
  assert.equal(p.shared.preparedProfileTrainer,null);
  assert.equal(reads,0,'fresh creation never reads the previous profile draft');
});
for (const id of adapters.keys()) {
  test(id + ': continuing work waits for the registry and then captures the latest selected work', async () => {
    const {p,selected,route}=fixture(id);
    p.trainerRegistry.status='pending';
    let resolveRegistry;
    const calls=roomCreationHarness(p,new Promise(resolve=>{resolveRegistry=resolve;}));
    const creating=p.createRoom(true);
    await settle();
    assert.equal(calls.rooms,0,'selected profile state requires its authoritative registry entry');
    assert.equal(calls.connected,0);
    selected.progress.draft='work edited while registry loads';
    p.trainerRegistry.status='ready';resolveRegistry();
    await creating;
    assert.equal(calls.rooms,1);assert.equal(calls.connected,1);
    assert.equal(p.shared.preparedProfileTrainer.payload.state.progress.draft,'work edited while registry loads');
    assert.equal(new URL(calls.navigations[0],origin).hash,route);
  });
  test(id + ': continuing a room carries an immutable validated selection separately from URL and credentials', async () => {
    const {p,selected,route,file}=fixture(id), navigations=[],settings=[];
    Object.assign(p,{serverUrl:{value:'https://room.example'},trainerUrl:{},studentLink:{},roomBadge:{},DEFAULT_SERVER:'https://room.example',SERVER_KEY:'server',
      normalizeServer:value=>value,loadTrainerRegistry:async()=>{},setStatus(){},setControlState(){},setParticipants(){},
      setTrainerFrameSrc:value=>navigations.push(value),save(){},makeStudentLink:()=> 'synthetic-invitation',updateControlUi(){},
      localStorage:{setItem:(key,value)=>settings.push([key,value])},fetch:async()=>({ok:true,json:async()=>({roomId:'fresh-room',teacherToken:'teacher-fixture',studentToken:'student-fixture'})}),connectRoom:async()=>{}
    });
    await p.createRoom(true);
    assert.equal(navigations.length,1);
    const url=new URL(navigations[0],origin);
    assert.equal(url.pathname,'/'+file);assert.equal(url.hash,route);
    assert.deepEqual([...url.searchParams],[['from','cabinet'],['note','+ &'],['seed','fresh-room']]);
    const prepared=p.shared.preparedProfileTrainer;
    assert.equal(prepared.roomId,'fresh-room');assert.equal(prepared.payload.state.progress.draft,'private synthetic draft');
    selected.progress.draft='later local mutation';assert.equal(prepared.payload.state.progress.draft,'private synthetic draft','detached captured state');
    assert.equal(navigations[0].includes('private'),false);assert.equal(navigations[0].includes('child-only'),false);
    assert.deepEqual(settings,[['server','https://room.example']]);
    // Model the actual room:state acceptance before the prepared-state handoff.
    p.shared.connected=true;p.roomStateReceived=true;p.shared.socket.connected=true;
    assert.equal(p.takePreparedProfileTrainer(null),prepared.payload,'first authenticated empty join may seed');
    assert.equal(p.takePreparedProfileTrainer(null),null,'second join cannot reuse old work');
  });
  test(id + ': existing rooms, reconnects and another controller cannot consume the prepared snapshot', () => {
    const {p}=fixture(id);
    const make=()=>({roomId:p.shared.roomId,...p.prepareProfileTrainerForRoom(p.state.trainerUrl)});
    p.shared.preparedProfileTrainer=make();assert.equal(p.takePreparedProfileTrainer({latestTrainerState:null}),null,'existing authoritative room wins even if empty trainer');
    p.shared.preparedProfileTrainer=make();p.shared.preparedProfileTrainer.roomId='old-room';assert.equal(p.takePreparedProfileTrainer(null),null);
    p.shared.preparedProfileTrainer=make();p.shared.control='student';assert.equal(p.takePreparedProfileTrainer(null),null);p.shared.control='teacher';
    p.shared.preparedProfileTrainer=make();p.shared.role='student';assert.equal(p.takePreparedProfileTrainer(null),null);p.shared.role='teacher';
    p.shared.preparedProfileTrainer=make();p.trainerRegistry.status='failed';assert.equal(p.takePreparedProfileTrainer(null),null,'registry still authorizes transfer');
  });
  test(id + ': foreign, mismatched, unregistered, invalid and oversized frame state never enters a room', () => {
    for (const change of [
      f=>{f.child.location=new URL('https://other.example/'+f.file+f.route);},
      f=>{f.child.location=new URL(origin+'/trainers/other.html'+f.route);},
      f=>{f.child.location.hash='#lesson/different';},
      f=>{f.child[f.key].validateState=()=>false;},
      f=>{delete f.child[f.key];},
      f=>{f.p.trainerRegistry.status='pending';},
      f=>{f.selected.progress.draft='<script>bad</script>';},
      f=>{f.selected.progress.draft='x'.repeat(65536);}
    ]) {const f=fixture(id);change(f);assert.equal(f.p.prepareProfileTrainerForRoom(f.p.state.trainerUrl),null);}
    const {p}=fixture(id);
    for(const url of ['/trainers/ege-profile-log-trig%2ehtml','/trainers/../trainers/'+id+'.html','https://other.example/trainers/'+id+'.html','/ege-profil/start/index.html#home','/trainers/negative-numbers-line.html'])assert.equal(p.prepareProfileTrainerForRoom(url),null,url);
  });
}
