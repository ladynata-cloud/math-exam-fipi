process.chdir(__dirname)
/* Headless DOM unit tests. No external pages, browser or running server. */
const {JSDOM,VirtualConsole}=require('jsdom')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const html=fs.readFileSync('../../geometry-memory/index.html','utf8')
let fileParts,downloads=[],events=[],errors=[]
let fixed=Date.UTC(2026,9,8,12)
const clock=()=>fixed
const boot=(text=html,seed={},origin='https://example.org/')=>{
 const vc=new VirtualConsole()
 vc.on('jsdomError',err=>{errors.push(err.message);console.log('jsdom',err.message.slice(0,220))})
 const dom=new JSDOM(text,{url:origin,runScripts:'dangerously',virtualConsole:vc,beforeParse:w=>{
  if(!origin.startsWith('file:'))for(let [k,v] of Object.entries(seed))w.localStorage.setItem(k,JSON.stringify(v))
  w.Date.now=clock
  w.scrollTo=()=>{}
  const modal=w.HTMLDialogElement.prototype
  modal.showModal=function(){if(this.open)throw Error('duplicate dialog');this.open=true}
  modal.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))}
  w.HTMLMediaElement.prototype.play=async function(){events.push('play')}
  w.HTMLMediaElement.prototype.pause=w.HTMLMediaElement.prototype.load=()=>{}
  w.URL.createObjectURL=b=>{fileParts=b;return 'blob:download'}
  w.HTMLAnchorElement.prototype.click=function(){downloads.push(this.download)}
  w.fetch=async path=>{
   const data=fs.readFileSync('../../geometry-memory/'+path)
   return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)}
  }
 }})
 return dom.window
}
const read=b=>new Promise((resolve,reject)=>{
 let r=new w.FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsText(b)
})
let w=boot(),q=s=>w.document.querySelector(s),click=(act,v)=>{
 const selector='[data-do="'+act+'"]'+(v!=null?'[data-v="'+v+'"]':'')
 const target=q('dialog[open] '+selector)||q(selector)
 assert(target&&!target.disabled,'Button '+selector+' missing or disabled')
 target.click()
}
const text=(s,value,event='input')=>{const e=q(s);e.value=value;e.dispatchEvent(new w.Event(event,{bubbles:true}))}
const submitNum=value=>{text('#number',value);q('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}))}
const progress=()=>JSON.parse(w.localStorage.getItem('geo-recall-v2')).records
const cur=()=>q('[data-do="star"]').dataset.v
function answerTask(n){
 if(typeof n==='number')submitNum(String(n).replace('.',','))
 else click('choose',n)
}
async function main(){
 const catalog=JSON.parse(q('#content').textContent).cards
 assert.equal(catalog.length,330)
 const {atlasReview}=JSON.parse(q('#content').textContent)
 assert.equal(Object.keys(atlasReview).length,63)
 const linked=boot(html,{'mathExamGeometry.v1':{version:1,units:{segments:{complete:true},heron:{complete:false}}}},'https://example.org/?track=r')
 const queued=linked.plan('r',330).map(c=>c.id)
 assert.deepEqual([...queued].sort(),[...atlasReview.segments].sort())
 assert.equal(linked.document.querySelector('[data-do=star]').dataset.v,queued[0])
 assert.equal(linked.localStorage.getItem('geo-recall-v2'),null)
 const first=linked.plan('r',1)[0]
 linked.assess(first,0,true,true)
 const enrolled=JSON.parse(linked.localStorage.getItem('geo-recall-v2')).records[first.id]
 assert.equal(enrolled.level,1);assert.equal(enrolled.tries,1)
 assert(!linked.plan('r',330).some(c=>c.id===first.id))
 linked.assess(first,1,true,true)
 const repeated=JSON.parse(linked.localStorage.getItem('geo-recall-v2')).records[first.id]
 assert.equal(repeated.tries,2);assert.equal(repeated.due,enrolled.due);assert.equal(repeated.level,enrolled.level)
 assert(linked.repeatProblem(first).task)
 const segment=catalog.find(c=>c.id==='start-02')
 for(let i=0;i<2;i++)linked.assess(segment,i,true)
 const generated=linked.repeatProblem(segment)
 assert(generated&&Number.isFinite(generated.task[1]))
 linked.assess(segment,0,true)
 assert.notEqual(linked.repeatProblem(segment).task[0],generated.task[0])
 const section=catalog.find(c=>c.id==='construct-09')
 linked.assess(section,0,true,true)
 const planned=linked.record(section)
 linked.assess(section,1,true,true)
 const repeat=linked.repeatProblem(section)
 assert.equal(repeat.task[1],14)
 linked.assess(section,0,true,true)
 assert.equal(linked.repeatProblem(section).task[1],20)
 const rotated=JSON.parse(linked.localStorage.getItem('geo-recall-v2')).records[section.id]
 assert.equal(rotated.tries,3)
 assert.equal(rotated.level,planned.level)
 assert.equal(rotated.due,planned.due)
 linked.close()
 console.log('Atlas queue, new successful exam and repeat variants passed')
 assert.equal(cur(),'core-18')
 click('nav','topics');click('unit','models')
 const modelIds=Array.from(w.document.querySelectorAll('#topics [data-do="model"]'),b=>b.dataset.v)
 assert.equal(modelIds.length,53)
 for(const id of modelIds){
  click('model',id)
  assert(q('#scene path'))
  text('#yaw','72');text('#tilt','43')
  assert(!q('#scene').innerHTML.includes('NaN'))
  for(const b of w.document.querySelectorAll('[data-do="select3"]'))b.click()
  click('reset3');assert.equal(q('#tilt').value,'24')
  click('close')
 }
 console.log('All model controls passed',modelIds.length)
 click('nav','study')
 click('video');assert(q('#movie').getAttribute('src').includes('core-18.mp4'))
 click('cue',2);assert(q('#movie').currentTime>1)
 click('close')
 text('#draft','<img src=x onerror="throw Error()">')
 click('reveal')
 assert(!q('.mine img'))
 click('step',1)
 assert(q('.caption').textContent.includes('Шаг 2'))
 click('practice','no')
 submitNum('x');assert(q('#invalid').textContent)
 submitNum('30');assert(q('.banner.good'))
 assert.equal(progress()['core-18'].level,0)
 click('next');assert.equal(cur(),'core-17')
 click('skip');click('practice','no');click('unknown');click('next')
 assert.equal(cur(),'core-19')
 click('nav','topics');text('#find','три перпендикуляра')
 assert.equal(q('.topics h3').textContent,'Три перпендикуляра')
 click('detail','core-19');assert(q('#dialog').open)
 click('star','core-19');click('close');text('#find','')
 text('#filter','fav','change');assert.equal(q('.topics h3').textContent,'Три перпендикуляра')
 click('nav','study');assert.equal(cur(),'core-19')
 click('reveal');click('practice','no');text('#number','13');click('hint');assert(!q('dialog [data-do="one"]'));click('close')
 click('nav','topics');click('nav','study');assert.equal(q('#number').value,'13')
 submitNum('13')
 assert.equal(progress()['core-19'].level,0)
 click('nav','test');click('launch')
 for(let i=0;i<5;i++){text('#method','<b>Теорема</b>');click('unknown')}
 assert(q('.testBox').textContent.includes('Верно 0 из 5'))
 assert(q('.testBox .mine').textContent.includes('<b>Теорема</b>'))
 assert(!q('.testBox .mine b b'))
 assert(Object.values(progress()).some(x=>x.due<=fixed));click('studyMistakes');assert(q('#draft'))
 click('nav','progress');assert(q('.scorebox'));click('settings');text('#rate','0.75','change');click('close')
 click('nav','test');click('newTest');click('methods')
 for(const subject of ['s','p','all']){
  click('beginMethods',subject)
  for(let i=0;i<5;i++){
   assert(q('.methodsList button'))
   q('.methodsList button').click()
   assert(q('#whyMethod').textContent.length>14)
   click('methodNext')
  }
  assert(q('.testBox').textContent.includes('Верно'))
  click('endMethods')
 }
 click('leaveMethods');assert(q('#testScope'))
 console.log('Navigation, error handling, assisted practice, search, mock exam, settings passed')
 w.close();w=boot()
 let total=0
 for(const c of catalog){
  for(let j=0;j<2;j++){
   w.start(c.subject,c.id)
   assert.equal(cur(),c.id);click('reveal')
   assert.equal(q('p.answer').textContent,c.a)
   click('step',0);click('step',2);click('practice','yes')
   assert.equal(q('.question h2').textContent,c.tasks[j][0])
   answerTask(c.tasks[j][1]);assert(q('.banner.good'),c.id+' '+j)
   assert.equal(progress()[c.id].level,1)
   click('next');assert(q('.empty'))
   total++
  }
 }
 console.log('Passed',total,'independent practice paths')
 const independent=w
 w=boot()
 for(const c of catalog){
  w.start(c.subject,c.id)
  for(let j=0;j<2;j++){
   click('reveal');click('practice','yes')
   click('nudge')
   assert.equal(q('#nudge').textContent,Array.isArray(c.hint)?c.hint[j]:c.hint)
   click('close')
   const result=c.tasks[j][1]
   if(!j){
    answerTask(typeof result==='number'?result+1:result==='Да'?'Нет':'Да')
    assert(q('.banner.bad'))
    assert(q('.result').textContent.includes(c.tasks[j][2]))
   }else{
    answerTask(result)
    assert(q('.banner.good'))
   }
   assert.equal(progress()[c.id].level,0,'Assisted attempts cannot count as independent work')
   click('next')
  }
  assert(q('.empty'))
 }
 w.close();w=independent
 console.log('Every first hint, wrong attempt, second hint and assisted retry passed')
 const id='core-18'
 let elapsed=0
 for(let interval of [3,7,14,30,30]){
  fixed=progress()[id].due+1000;w.start('s',id)
  click('reveal');click('practice','yes');const card=catalog.find(x=>x.id===id)
  const task=w.repeatProblem(card)?.task||card.tasks[elapsed%2]
  assert.equal(q('.question h2').textContent,task[0]);answerTask(task[1])
  assert.equal(Math.round((progress()[id].due-fixed)/86400000),interval)
  elapsed++
 }
 w.start('s',id);click('reveal');click('practice','yes');submitNum('-77')
 assert.equal(progress()[id].level,0);click('next');assert.equal(cur(),id);click('skip');click('practice','no');click('unknown');click('next');assert(q('.empty'))
 console.log('Streak, early practice, retry limits and all intervals passed')
 click('nav','progress')
 click('export')
 let json=JSON.parse(await read(fileParts))
 assert.equal(Object.keys(json.records).length,330)
 click('import');await w.readBackup({size:30,text:()=>Promise.resolve('{"bad":1}')});assert(q('#readStatus').textContent.includes('Не удалось'))
 let earlier=w.readBackup({size:30,text:()=>new Promise(r=>setTimeout(()=>r('{"bad":1}'),20))})
 await w.readBackup({size:300,text:()=>Promise.resolve(JSON.stringify(json))});await earlier;click('confirmRestore');assert.equal(Object.keys(progress()).length,330)
 w.start('s');text('#draft','Мой личный ответ');click('download');await w.pack(false)
 const compact=await read(fileParts)
 assert(!compact.includes('Мой личный ответ'));assert(compact.includes('application/json'))
 const prev=w;w=boot(compact,{},'file:///geometry.html')
 assert(q('#draft'));click('video');assert(q('#fallback')&&!q('#fallback').hidden);click('cue','1');click('close');w.close();w=prev
 console.log('Progress backup, validation, restore, compact file and offline fallback passed')
 if(process.argv.includes('--full')){
  const fetch=w.fetch;let attempts=0
  w.fetch=async path=>{attempts++;if(attempts===1)return {ok:false};return fetch(path)}
  await w.pack(true)
  assert(q('#dlState').textContent.includes('Не удалось'))
  assert(attempts<9)
  w.fetch=fetch
  await w.pack(true);const full=await read(fileParts)
  assert(full.length>30000000)
  assert.equal((full.match(/data:video\/mp4;base64/g)||[]).length,330)
  const saved=w;w=boot(full,{},'file:///geometry.html');assert(q('#draft'));click('video')
  assert(q('#movie').getAttribute('src').startsWith('data:video/mp4;base64'))
  click('close');w.close();w=saved
  console.log('Full offline file with embedded videos passed, characters',full.length)
 }
 w.close()
 w=boot(html,{'geo-memory-v1':{'0':{level:2,tries:3,due:fixed+60000},'31':{level:2,tries:3,due:fixed-60000}}})
 assert.equal(cur(),'core-32')
 w.save()
 assert.equal(progress()['core-01'].tries,3)
 assert.equal(progress()['core-32'].level,2)
 w.close()
 assert.deepEqual(errors,[])
 console.log('Migration passed. No DOM exceptions.')
}
main().catch(err=>{console.error(err);w.close();process.exit(1)})
