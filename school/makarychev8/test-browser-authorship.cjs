'use strict';
// Run on the real static builds. Network and all student data are local to the test.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../..'),origin='https://mathexam.test';
const file=path.join(root,'downloads/trainers/makarychev8-algebra/makarychev8-algebra.html');
const zipped=execFileSync('python3',['-c',
 'from zipfile import ZipFile; import sys; z=ZipFile(sys.argv[1]); assert z.testzip() is None; sys.stdout.buffer.write(z.read(sys.argv[2]))',
 file.replace('.html','-package.zip'),path.basename(file)],{maxBuffer:20*1024*1024});
assert(zipped.equals(fs.readFileSync(file)),'ZIP must carry the tested standalone course');
const entries={course:origin+'/school/makarychev8/',board:origin+'/trainers/makarychev8.html',download:pathToFileURL(file).href};

// The coordinates and printed pages are frozen independently of the source flags.
function inspect(){
 const failures=[],questions=new Set();
 const ranges=[['p10',115,119,4,85],['p11',177,177,4,85],['p12',100,100,4,85],
  ['p14',96,100,4,85],['p15',130,131,5,94],['p16',112,113,5,94],['p17',109,110,6,103],
  ['p18',171,173,6,103],['p25',49,51,8,145],['p27',30,31,9,155],['p32',25,27,10,171]];
 function read(id,i,kind){
  const hash='#lesson/'+id+'/'+i;
  history.replaceState(null,'',hash);
  window.MakarychevApp.route();
  const note=document.querySelector('.source-note'),menu=document.querySelector('.side-list .current');
  document.querySelector('.task-menu').open=true;
  if(!note?.getBoundingClientRect().height||!note.textContent.includes(kind)||menu?.dataset.index!==String(i)||
     !menu.getBoundingClientRect().height||!menu.textContent.includes(kind)||document.documentElement.scrollWidth>innerWidth+1)
   failures.push(hash+' '+note?.textContent);
  return note?.textContent||'';
 }
 let count=0;
 for(const [id,first,last,section,page] of ranges)for(let i=first;i<=last;i++){
  const note=read(id,i,'Авторская адаптация');
  const ref=note.match(/§ (\d+), контрольный вопрос (\d+), с\. (\d+)$/);
  if(!ref||Number(ref[1])!==section||Number(ref[3])!==page)failures.push(note);
  else questions.add(ref[1]+'/'+ref[2]);
  count++;
 }
 for(const i of [43,44]){
  const note=read('p42',i,'Авторская альтернатива к № 1076');
  if(!note.includes('с. 238')||!note.includes('своё условие'))failures.push(note);
 }
 read('p10',2,'Авторская задача');
 const original=read('p42',45,'№ 1077');
 if(!original.startsWith('Из учебника')||document.querySelector('.side-list .current')?.textContent.includes('Авторская'))failures.push(original);
 return {failures,count,questions:questions.size};
}

async function check(browser,mode,url){
 const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.protocol==='file:'&&u.pathname===file)return route.continue();
  const local=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  if(u.origin!==origin||!local.startsWith(root+path.sep)||!fs.existsSync(local))return route.abort();
  return route.fulfill({path:local});
 });
 await page.goto(url+'#lesson/p10/115');
 assert.match(await page.locator('.source-note').innerText(),/Авторская адаптация · § 4, контрольный вопрос 1, с\. 85/);
 for(const width of [320,390,768,1280]){
  await page.setViewportSize({width,height:900});
  const result=await page.evaluate(inspect);
  assert.deepEqual(result,{failures:[],count:29,questions:22},mode+' '+width+' '+result.failures.join(', '));
 }
 await page.goto(url+'#home');
 await page.locator('#exercise-number').fill('1076');
 await page.locator('#exercise-number').press('Enter');
 assert.equal(await page.locator('#number-result a:not(.quiet)').count(),0);
 const alternatives=page.locator('#number-result a').filter({hasText:'Авторская альтернатива'});
 assert.deepEqual(await alternatives.evaluateAll(nodes=>nodes.map(el=>el.hash)),['#lesson/p42/43','#lesson/p42/44']);
 for(const [i,answer] of ['144/2','32/2'].entries()){
  await alternatives.nth(i).press('Enter');
  const note=page.locator('.source-note');
  assert.match(await note.innerText(),/Авторская альтернатива к № 1076/);
  if(mode==='course'){
   const board=await page.locator('.breadcrumb a.button').getAttribute('href');
   assert.equal(new URL(board,origin).searchParams.get('trainer'),'/trainers/makarychev8.html#lesson/p42/'+(43+i));
  }
  await page.emulateMedia({media:'print'});
  assert(await note.isVisible(),'printed attribution');
  await page.emulateMedia({media:'screen'});
  const field=page.locator('#final-answer');
  if(mode==='course'&&!i){
   await field.fill('144');
   await field.press('Enter');
   await page.locator('#answer-form .feedback.error').waitFor();
   await page.locator('button[data-action="hint"]').press('Enter');
   await page.locator('.problem .help').waitFor();
   assert.match(await note.innerText(),/Авторская альтернатива/);
  }
  await field.fill(answer);
  if(mode==='course'){
   await page.reload();
   assert.equal(await field.inputValue(),answer);
  }
  await field.press('Enter');
  await page.locator('#final-answer[readonly]').waitFor();
  if(mode==='course')assert.equal(await page.locator('.task-heading .tag').innerText(),i?'Самостоятельно':'С помощью');
  assert.match(await note.innerText(),/Авторская альтернатива/);
  if(mode==='board'){
   await page.goto(url+'#home');
   await page.locator('#exercise-number').fill('1076');
   await page.locator('#exercise-number').press('Enter');
  }else await page.locator('.breadcrumb a[href="#number/1076"]').click();
  await alternatives.first().waitFor();
 }
 if(mode==='course'){
  await page.addInitScript(()=>{Storage.prototype.getItem=Storage.prototype.setItem=()=>{throw new DOMException('Denied','SecurityError');};});
  await page.reload();
  await page.locator('#storage-warning').waitFor();
  await alternatives.first().click();
  assert.match(await page.locator('.source-note').innerText(),/Авторская альтернатива к № 1076/);
 }
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(mode,'29 adaptations / 22 questions, 2 alternatives, textbook and authored controls');
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROMIUM_EXECUTABLE_PATH});
 try{for(const entry of Object.entries(entries))await check(browser,...entry);}
 finally{await browser.close();}
 console.log('M8_AUTHORSHIP_OK');
})().catch(err=>{console.error(err);process.exitCode=1;});
