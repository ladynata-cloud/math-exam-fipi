'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
const trainer=read('trainers/prosto-procenty-6.html');
const run=(code,vars={})=>vm.runInNewContext(code,{URLSearchParams,...vars});
function section(text,begin,end){
 const at=text.indexOf(begin),to=text.indexOf(end,at);
 assert.ok(at>=0&&to>at,begin);
 return text.slice(at,to);
}
const course=run(section(trainer,'function percentCourse(','const course=window.')+'percentCourse');
const url='/trainers/prosto-procenty-6.html?from=';
const engine=read('oge/skills/engine.js');

test('Published OGE entrances and scoped returns',()=>{
 assert.ok(read('oge/index.html').includes(url+'oge"'));
 assert.ok(read('oge/learning-map-view.js').includes(url+'oge-course'));
 const ways=read('assets/oge-wayfinding.js');
 const routes={
  'oge':'/oge/#oge-percent','oge-course':'/trainers/oge-course/#oge-course-percent',
  'oge-basics':'/trainers/oge-basics/#percentages','oge-percent':'/trainers/oge-basics/percentages/',
  'oge-meaning':'/trainers/oge-basics/percentages/percent-meaning.html'
 };
 for(const [id,dest] of Object.entries(routes)){
  const c=course('?from='+id);
  assert.equal(c.href,dest);assert.equal(c.next,routes['oge-meaning']);
  if(id==='oge'||id==='oge-course')continue;
  const entry={dataset:{}},container={prepend(){},append(){},querySelector(){return null;}};
  const location={pathname:dest.split('#')[0],search:'',protocol:'https:'};
  const document={querySelector:()=>container,createElement:t=>t==='a'?entry:container};
  const code=section(ways,'  const path =','  // This route is opened');
  run(code,{location,document,window:{}});
  assert.equal(entry.href,url+id);
  delete entry.href;location.search='?exam=1';
  run(code,{location,document,window:{}});
  assert.equal(entry.href,undefined);
 }
});

test('OGE exercises keep the original route, task, family, topic and picker',()=>{
 assert.ok(read('oge/skills/index.html').includes(engine));
 // Exercise the actual supportHref implementation in both page editions.
 const code=section(engine,'  function bookHref(href)','  function updateNavigation(')+
  section(engine,'  function esc(s)','  function sourceLinksHTML(')+'percentSupport';
 const offer=(state,search='',pdfEdition=false)=>run(code,{pdfEdition,topics:[],window:{location:{protocol:'https:',search}},state,
  storageAvailable:true,routeEntry:x=>!!x});
 for(const [topic,skillId,activeRun] of [
  ['n4','n4-percent-base','route-practical-n4-percent'],
  ['n4','n4-discount','family:n4-discount'],
  ['n4','n4-original-price','task:n4-original-price'],
  ['n21','n21-mixture','route-second-n21-mixture'],
  ['n4','n4-successive-percent',null]
 ]){
  const state={topic,activeRun,mode:'creative',map:true};
  const html=offer(state)({skillId});
  assert.equal(offer(state,'?edition=79',true)({skillId}),html);
  const href=html.match(/href="([^"]+)"/)[1].replace(/&amp;/g,'&');
  assert.ok(href.startsWith(url+'oge-skills'));
  const dest=course(href.slice(href.indexOf('?')));
  assert.equal(dest.href,'/oge/skills/?topic='+topic+(activeRun?'&route='+encodeURIComponent(activeRun):'&mode=creative')+'&map=1');
  assert.equal(dest.next,dest.href);
  assert.equal(offer(state,'?mode=exam')({skillId}),'');
  assert.equal(offer(state)({skillId:'n6-decimal'}),'');
 }
});

test('EGE 15 task, skills and foundation entries return to their course',()=>{
 const app=read('ege-baza/app.js');
 const code=section(app,' function percentPrimer',' function examTask')+'percentPrimer';
 const primer=search=>run(code,{location:{protocol:'https:',search},skillMapSuffix:q=>q.get('skills')==='1'?'&skills=1':''});
 for(const [id,part] of [['ege15','task?pos=15'],['ege15-foundation','foundation?pos=15'],['ege-foundation','foundation']]){
  for(const param of ['','skills=1']){
   const q=new URLSearchParams(param);
   const item=primer('')(id,q);
   const suffix=param&&id!=='ege-foundation'?'&skills=1':'';
   assert.equal(item.href,url+id+suffix);
   assert.equal(course('?from='+id+suffix).href,'/ege-baza/#'+part+suffix);
   assert.equal(primer('?board=1')(id,q),null);
  }
 }
 assert.equal(course('?from=ege-path').href,'/ege-baza/path/index.html#foundation');
 assert.equal(course('?from=ege-lab').href,'/ege-baza/percent/index.html');
 assert.ok(read('ege-baza/percent/app.js').includes(url+'ege-lab'));
 assert.ok(read('ege-baza/path/app.js').includes(url+'ege-path'));
});

test('EGE help records only an actual visit, preserves guide and does not complete a lesson',()=>{
 const js=section(read('ege-baza/path/task-first.js'),'  // Supplementary work counts','  const studyButton=');
 function mount(id,guide,search='',pos=15){
  const events={},l={done:false,help:false,draft:'123'};
  const a={addEventListener:(k,fn)=>events[k]=fn};
  let link;
  run(js,{root:{document:{createElement:()=>a,getElementById:()=>({hidden:true})},location:{protocol:'https:'}},
   learningCycle:true,studyLink:guide,query:new URLSearchParams(search),meta:{id,pos},l,
   markHelp:()=>{l.help=true;},$:()=>({append:x=>link=x})});
  return {link,events,l};
 }
 for(const id of ['percent','practice-fraction-percent',...['part','whole','rate','change','reverse','chain'].map(v=>'practice-percent-'+v)]){
  for(const guide of [true,false]){
   const {link,events,l}=mount(id,guide);
   const c=course(link.href.slice(link.href.indexOf('?')));
   assert.equal(c.href,'/ege-baza/path/index.html'+(guide?'?guide=steps':'')+'#lesson='+id);
   assert.equal(c.next,c.href);
   assert.equal(l.help,false);events.click();assert.deepEqual(l,{done:false,help:true,draft:'123'});
  }
 }
 assert.equal(mount('percent',false,'?learning=1').link,undefined);
 assert.equal(mount('percent',false,'',14).link,undefined);
 assert.equal(mount('unrelated',false).link,undefined);
});

test('No redirect from unknown values. No exam progress writes or changed tasks',()=>{
 for(const bad of ['','from=constructor','from=https://example.com','from=oge&mode=exam','from=ege15&board=1',
  'from=ege-lesson&lesson=other','from=oge-skills&topic=n4&route=//example.com','from=oge-skills&topic=n2']){
  assert.equal(course(bad),null);
 }
 assert.equal(course('from=oge&return=https://example.com').href,'/oge/#oge-percent');
 assert.ok(trainer.includes("key='mx-prosto-procenty-6-class-v1'"));
 assert.doesNotMatch(trainer,/пропорц/i);
 assert.equal((trainer.match(/{title:'/g)||[]).length,20);
});
