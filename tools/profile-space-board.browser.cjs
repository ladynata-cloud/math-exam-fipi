'use strict';
// node tools/profile-space-board.browser.cjs
// Requires Playwright Chromium, Node 24 and board-server dependencies.
// Both HTTP servers, the real Socket.IO room and all browser traffic are local.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {setTimeout: delay} = require('node:timers/promises');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const host = '127.0.0.1';
const trainerId = 'ege-profile-space-methods';
const entry = '/trainers/'+trainerId+'.html';
const course = '/ege-profil/space-methods/';
const mime = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const errors = [], clients = [];
let browser, child, site, service, phase = 'start servers';

function staticFile(req,res) {
  let file = path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
  if (!file.startsWith(root+path.sep)) return res.writeHead(403).end();
  if (fs.statSync(file,{throwIfNoEntry:false})?.isDirectory()) file = path.join(file,'index.html');
  const type = mime[path.extname(file)];
  if (!type || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
  res.end(req.method === 'HEAD' ? '' : fs.readFileSync(file));
}
const server = http.createServer(staticFile);
async function start() {
  server.listen(0,host);
  await once(server,'listening');
  site = 'http://'+host+':'+server.address().port;
  const probe = http.createServer().listen(0,host);
  await once(probe,'listening');
  const port = String(probe.address().port);
  probe.close();
  await once(probe,'close');
  service = 'http://'+host+':'+port;
  const env = {HOST:host,PORT:port,NODE_ENV:'test',CORS_ALLOWED_ORIGINS:site};
  if (process.env.NODE_PATH) env.NODE_PATH = process.env.NODE_PATH;
  child = spawn(process.execPath,['index.js'],{cwd:path.join(root,'board-server'),env,stdio:['ignore','ignore','pipe']});
  let log = '';
  child.stderr.on('data',v=>{log += String(v);});
  for (let n=0; n<150; n++) {
    if (child.exitCode !== null) break;
    const response = await fetch(service+'/health').catch(()=>null);
    if (response?.ok) break;
    await delay(100);
  }
  assert(child.exitCode===null,'board-server failed: '+log.slice(-900));
  const registry = await (await fetch(service+'/api/trainer-registry')).json();
  const row = registry.trainers.find(t=>t.trainerId===trainerId);
  assert.equal('/'+row?.file,entry,'trainer must be available via the live registry');
  assert.equal(row.stateSchemaVersion,1);
  assert.equal(row.allowLegacyHtml,false);
  browser = await chromium.launch({
    executablePath:process.env.BROWSER_EXECUTABLE_PATH || process.env.CHROMIUM_EXECUTABLE_PATH,
    headless:true, args:['--no-sandbox','--disable-background-networking']
  });
}
const prefix = 'me.space14.v1.';
const privateMarker = 'LOCAL_ONLY_SPACE14_';
async function storage(page) {
  return page.evaluate(p=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith(p)).sort().map(k=>[k,localStorage.getItem(k)])),prefix);
}
async function newClient(role) {
  const viewport = role==='teacher' ? {width:1440,height:940} : {width:1060,height:800};
  const context = await browser.newContext({viewport,serviceWorkers:'block'});
  await context.route('**/*',route=>{
    const request = route.request();
    if (![site,service].includes(new URL(request.url()).origin)) return route.abort();
    if ((request.postData() || '').includes(privateMarker) || request.url().includes(privateMarker)) errors.push(role+' private data sent via HTTP');
    return route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(role+': '+e.message));
  page.on('websocket',socket=>{
    if (new URL(socket.url()).host!==new URL(service).host) errors.push('Unexpected socket host');
    socket.on('framesent',frame=>{
      if (String(frame.payload).includes(privateMarker)) errors.push(role+' private data sent via socket');
    });
  });
  await page.addInitScript(marker=>{
    window.__privacyViolation = false;
    window.addEventListener('message',ev=>{
      if (ev.data?.type?.startsWith('mathexam:') && JSON.stringify(ev.data).includes(marker)) window.__privacyViolation = true;
    });
  },privateMarker);
  await page.goto(site+course+'#v1');
  await page.locator('#question').waitFor();
  await page.evaluate(({prefix,marker})=>{
    localStorage.setItem(prefix+'v1',JSON.stringify({modes:{learn:{step:3,note:marker,draft:['17','0','0']}}}));
    localStorage.setItem(prefix+'b2501',JSON.stringify({modes:{solo:{credit:true,done:1234,note:marker}}}));
  },{prefix,marker:privateMarker+role});
  const client = {role,page,frame:page.frameLocator('#trainerFrame'),before:await storage(page)};
  clients.push(client);
  return client;
}
async function checkPrivacy() {
  for (const {role,page,before} of clients) {
    assert.deepEqual(await storage(page),before,role+' personal course progress changed');
    const leak = await page.evaluate(marker=>window.__privacyViolation ||
      document.querySelector('#trainerFrame').contentDocument.documentElement.innerHTML.includes(marker),privateMarker);
    assert(!leak,role+' personal note entered the room');
  }
  assert.deepEqual(errors,[]);
}
async function connected({page}) {
  await page.waitForFunction(()=>document.querySelector('#shareStatus')?.textContent==='подключено' &&
    document.querySelector('#mirrorStatus')?.dataset.mirrorStatus==='connected');
}
async function owner({page},expected) {
  await page.waitForFunction(v=>document.body.classList.contains('control-owner')===v &&
    document.querySelector('#trainerFrame').inert===!v,expected);
}
async function invite(teacher,student,url) {
  phase = 'create teacher room';
  const page = teacher.page;
  await page.goto(url.href);
  phase = 'prepare v1 in the teacher workspace';
  await assertStep(teacher,1);
  const option = teacher.frame.getByRole('button',{name:'Длина и направление',exact:true});
  await option.click();
  assert.equal(await option.getAttribute('aria-pressed'),'true');
  await draw(teacher,0);
  phase = 'continue prepared lesson in a live room';
  await page.locator('#openShare').click();
  await page.locator('#continueRoom').click();
  await page.waitForFunction(()=>document.querySelector('#studentLink').value.includes('role=student'));
  const link = new URL(await page.locator('#studentLink').inputValue());
  assert.equal(link.origin,site);
  assert.equal(link.searchParams.get('server'),service);
  assert(!new URL(page.url()).searchParams.has('token'));
  if (await page.locator('#sharePanel').isVisible()) await page.locator('#sharePanel [data-close-panel]').click();
  await connected(teacher);
  phase = 'join student';
  await student.page.goto(link.href);
  await connected(student);
  await owner(teacher,true);
  await owner(student,false);
  await page.waitForFunction(()=>document.querySelectorAll('#participantsList .online').length===2);
}
async function draw({page},offset) {
  const canvas = page.locator('#canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  assert(box.width>200 && box.height>220);
  await page.mouse.move(box.x+60,box.y+60+offset);
  await page.mouse.down();
  await page.mouse.move(box.x+170,box.y+100+offset,{steps:8});
  await page.mouse.up();
}
async function waitInk({page},roles) {
  await page.waitForFunction(expected=>{
    const strokes = publicSnapshot().pages[0].strokes;
    return strokes.length===expected.length && strokes.every((s,i)=>s.authorRole===expected[i]);
  },roles);
}
async function assertStep({frame},n) {
  await frame.locator('#activity .kicker').filter({hasText:'Шаг '+n+' из 7'}).waitFor();
}
async function state({frame}) {
  return frame.locator('body').evaluate(()=>window.SpaceMethodsBoard.getState());
}
async function match({page},expected) {
  await page.waitForFunction(e=>{
    const api = document.querySelector('#trainerFrame')?.contentWindow?.SpaceMethodsBoard;
    if (!api) return false;
    const actual = api.getState();
    return Object.keys(e).every(k=>JSON.stringify(e[k])===JSON.stringify(actual[k]));
  },expected);
}
async function drawing({frame}) {
  return frame.locator('#model svg').evaluate(svg=>Array.from(svg.querySelectorAll('text'),e=>[
    e.textContent,e.getAttribute('x'),e.getAttribute('y')
  ]));
}
async function handoff(teacher,student) {
  await teacher.page.locator('#boardControlToggle').click();
  await owner(student,true);
  await owner(teacher,false);
}
async function release(teacher,student) {
  await student.page.locator('#releaseControl').click();
  await owner(teacher,true);
  await owner(student,false);
}
async function run() {
  phase = 'course link';
  const teacher = await newClient('teacher'), student = await newClient('student');
  const t = teacher.frame, s = student.frame;
  const url = new URL(await teacher.page.locator('#boardLink').getAttribute('href'),site+course);
  assert.equal(url.origin,site);
  assert.equal(url.pathname,'/trainers/trainer-board.html');
  assert.equal(url.searchParams.get('trainer'),entry+'#v1');
  url.searchParams.set('server',service);
  phase = 'adapter unavailable';
  const blocked = await teacher.page.context().newPage();
  try {
    await blocked.route('**/space-methods/room.js*',r=>r.abort());
    await blocked.goto(url.href);
    const panel = blocked.frameLocator('#trainerFrame');
    await panel.locator('#content').filter({hasText:'Не удалось подключить общий урок'}).waitFor({timeout:7000});
    assert.equal(await panel.locator('#note,#question').count(),0);
    assert.deepEqual(await storage(blocked),teacher.before);
  } finally { await blocked.close(); }
  await invite(teacher,student,url);
  phase = 'prepared lesson and canvas';
  await assertStep(teacher,1);
  await assertStep(student,1);
  await waitInk(student,['teacher']);
  for (const frame of [t,s]) {
    await frame.locator('[data-act="option"][aria-pressed="true"]').filter({hasText:'Длина и направление'}).waitFor();
  }
  await checkPrivacy();
  phase = 'teacher checks an answer';
  await t.locator('#step button[type="submit"]').click();
  await s.locator('[data-act="next"]').waitFor();
  await t.locator('[data-act="next"]').click();
  await assertStep(student,2);
  phase = 'teacher rotates the 3D model';
  const original = await drawing(student);
  await t.locator('[data-act="top"]').click();
  const view = (await state(teacher)).view;
  assert.equal(view.pitch,90);
  await match(student,{view});
  assert.notDeepEqual(await drawing(student),original);
  assert.deepEqual(await drawing(student),await drawing(teacher));
  phase = 'pass the turn with a selection in flight';
  await t.locator('[data-me-point="D"] text').click();
  await handoff(teacher,student);
  await match(student,{chosen:['D']});
  await s.locator('[data-me-point="C"] text').click();
  await match(teacher,{chosen:['D','C']});
  await s.locator('#step button[type="submit"]').click();
  await t.locator('[data-act="next"]').waitFor();
  await s.locator('[data-act="next"]').click();
  await assertStep(teacher,3);
  phase = 'student writes on the board';
  await draw(student,70);
  await waitInk(teacher,['teacher','student']);
  await s.locator('#step input').fill('+3');
  await release(teacher,student);
  await teacher.page.waitForFunction(()=>document.querySelector('#trainerFrame').contentDocument.querySelector('#step input')?.value==='+3');
  await t.locator('#step button[type="submit"]').click();
  await s.locator('[data-act="next"]').waitFor();
  await checkPrivacy();
  phase = 'reload viewer and recover the shared scene';
  await student.page.reload();
  await connected(student);
  await owner(student,false);
  await waitInk(student,['teacher','student']);
  await match(student,await state(teacher));
  await checkPrivacy();
  phase = 'distinguish endpoint ordinates from the vector coordinate';
  await t.locator('[data-act="next"]').click();
  await assertStep(student,4);
  await t.locator('#step input').fill('3');
  await t.locator('#step button[type="submit"]').click();
  await t.locator('[data-act="next"]').click();
  await assertStep(student,5);
  await t.locator('#step input').fill('+3');
  await t.locator('#step button[type="submit"]').click();
  await s.locator('#fb').filter({hasText:'3 − 3'}).waitFor();
  assert.equal(await s.locator('#fb.ok').count(),0);
  await t.locator('#step input').fill('3−3');
  await t.locator('#step button[type="submit"]').click();
  await s.locator('#fb.ok .vec').first().waitFor();
  await match(student,{stage:4,passed:true});
  phase = 'laboratory and slider';
  await t.locator('nav a[href="#vectors"]').click();
  await t.locator('a[href="#lab"]').click();
  await match(student,{route:'#lab'});
  await t.locator('[data-vl="try"]').click();
  const slider = t.locator('input[type=range]');
  await slider.fill('-1');
  const lab = (await state(teacher)).view;
  assert.equal(lab.found,true);
  await match(student,{view:lab});
  await s.locator('.vl-rule').waitFor();
  await handoff(teacher,student);
  await s.locator('.vl-check input').fill('-2');
  await s.locator('.vl-check button[type=submit]').click();
  await t.locator('.vl-note.ok').waitFor();
  await student.frame.locator('[data-vl="1"]').click();
  await match(teacher,{view:(await state(student)).view});
  await release(teacher,student);

  phase = 'exam bank and shared draft';
  await t.locator('nav a[href="#bank"]').click();
  await t.locator('#year').selectOption('2025');
  await match(student,{route:'#bank',filters:['','2025',false]});
  await t.locator('a[href="#b2501/solo"]').click();
  await match(student,{route:'#b2501/solo'});
  await t.locator('#notes summary').click();
  const note = 'Общая запись. MN — средняя линия.';
  await t.locator('#note').fill(note);
  await student.page.waitForFunction(v=>document.querySelector('#trainerFrame').contentDocument.querySelector('#note')?.value===v,note);
  await t.locator('#step input').fill('3*sqrt(11)');
  await t.locator('#step button[type=submit]').click();
  await s.locator('#activity .good').waitFor();
  await t.locator('[data-proof]').last().check();
  await student.page.waitForFunction(()=>document.querySelector('#trainerFrame').contentDocument.querySelector('[data-proof]:checked'));
  await checkPrivacy();
  phase = 'teacher reload restores shared proof';
  await teacher.page.reload();
  await connected(teacher);
  await owner(teacher,true);
  await t.locator('#activity .good').waitFor();
  assert.equal(await t.locator('#note').inputValue(),note);
  await waitInk(teacher,['teacher','student']);
  await checkPrivacy();
  phase = 'new clean room';
  const oldRoom = new URL(await teacher.page.locator('#studentLink').inputValue()).searchParams.get('room');
  await teacher.page.locator('#openShare').click();
  await teacher.page.locator('#createRoom').click();
  await teacher.page.waitForFunction(old=>{
    const v = document.querySelector('#studentLink').value;
    return v && new URL(v).searchParams.get('room')!==old;
  },oldRoom);
  if (await teacher.page.locator('#sharePanel').isVisible()) await teacher.page.locator('#sharePanel [data-close-panel]').click();
  await connected(teacher);
  await waitInk(teacher,[]);
  await assertStep(teacher,1);
  assert.equal(await t.locator('[data-act="option"][aria-pressed="true"]').count(),0);
  await checkPrivacy();
}
(async()=>{
  try {
    await start();
    await run();
    console.log('PASS: two clients, live room, 3D, handoff, ink, lab, exam, reload, clean room, progress isolation');
  } catch (e) {
    console.error('FAILED at '+phase,e.message.replace(/(token=)[^&\s]+/g,'$1...'));
    for (const {page,role} of clients) {
      console.error(role,await page.evaluate(()=>({
        room:document.querySelector('#shareStatus')?.textContent,
        sync:document.querySelector('#mirrorStatus')?.dataset.mirrorStatus,
        owns:document.body.classList.contains('control-owner'),
        title:document.querySelector('#trainerFrame')?.contentDocument?.querySelector('.lessonTitle')?.textContent,
        step:document.querySelector('#trainerFrame')?.contentDocument?.querySelector('#question')?.textContent,
        participants:document.querySelectorAll('#participantsList .online').length
      })).catch(()=>null));
    }
    console.error(errors);
    process.exitCode=1;
  } finally {
    await browser?.close();
    child?.kill();
    server.close();
    server.closeAllConnections();
  }
})();
