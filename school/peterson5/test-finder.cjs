'use strict';
// Load the personal course in the same order as the public page. No network,
// board runtime or real pupil data needed.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
function open(t,url='#home',session={}){
 const w=new JSDOM(read('index.html'),{
  url:'https://mathexam.test/school/peterson5/'+url,runScripts:'outside-only',pretendToBeVisual:true
 }).window;
 const d=w.document;
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
 for(const [key,value] of Object.entries(session))w.sessionStorage.setItem(key,value);
 for(const script of d.querySelectorAll('script[src]')){
  const src=script.getAttribute('src').split('?')[0];
  if(!src.startsWith('/'))w.eval(read(src));
 }
 t.after(async()=>{await w.PetersonWorkshop.whenIdle();w.close();});
 const q=selector=>{const el=d.querySelector(selector);assert(el,selector);return el;};
 const settle=async()=>{await w.PetersonWorkshop.whenIdle();await new Promise(r=>w.requestAnimationFrame(r));};
 const go=async hash=>{w.history.replaceState(null,'',hash);w.PetersonApp.route();await settle();};
 const follow=async selector=>{
  const event=new Promise(resolve=>w.addEventListener('hashchange',resolve,{once:true}));
  q(selector).click();await event;await settle();
 };
 const fill=(selector,value)=>{
  const input=q(selector);input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));
 };
 const submit=selector=>q(selector).dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 const search=query=>fill('#workshop-filter',query);
 return {w,d,q,go,follow,search,fill,submit,settle,L:w.P5Lab};
}
test('All 43 chapter entries and 131 selected references map to the correct part, page and exercise',t=>{
 const {L,d}=open(t);
 assert.equal(L.topics.length,43);
 assert.equal(d.querySelectorAll('[data-w-topic]').length,43);
 let references=0;
 for(const {id,part,page,tasks,title} of L.topics){
  const article=d.querySelector('[data-w-topic="'+id+'"]').closest('article');
  assert(article.querySelector('a[href="#lesson/'+id+'/0"]'));
  assert(article.querySelector('a[href="#lab/'+id+'"]'));
  assert.deepEqual([...L.matchTopics('Часть '+part+' с. '+page)],[id]);
  assert(L.matchTopics(title).includes(id),title);
  for(const [index,task] of tasks.entries()){
   const n=task.source.number.match(/^\d+(?:\([0-9а-я]+\)|[а-я])?/)[0];
   const hasTask=x=>x.id===id&&x.index===index&&x.part===part&&x.page===task.source.page;
   for(const query of ['№ '+n,'ч. '+part+' стр. '+task.source.page,
    'часть '+part+', страница '+task.source.page+', № '+n]){
    assert(L.findTopics(query).exercises.some(hasTask),id+' '+query);
   }
   references++;
  }
 }
 assert.equal(references,131);
});
test('Spelling, aliases and exact references are shared by the course and lab',t=>{
 const {L}=open(t);
 const ids=query=>[...L.matchTopics(query)];
 for(const [query,id] of [
  ['задачи на перебор','p06'],['логические задачи','p07'],['все варианты','p06'],
  ['контрпример','p08'],['хотя бы один','p09'],['доказательства','p10'],['ЛОГИКА','p10'],
  ['верные и ложные высказывания','p07'],['чётные и нечётные числа','p16'],
  ['НОД','p19'],['нок','p20'],['дроби с разными знаменателями','p28'],['округление','p38']
 ])assert(ids(query).includes(id),query);
 assert.deepEqual(ids('нестандартные задачи'),[...L.plusTopics].sort());
 assert.deepEqual(ids('Петерсон+'),ids('нестандартные задачи'));
 assert.deepEqual(ids('тема 10'),['p10']);
 assert.deepEqual(ids('стр. 70'),['p10','p30']);
 assert.deepEqual(ids('с. 70 ч. 1'),['p10']);
 assert.deepEqual(ids('2 часть с.70'),['p30']);
 assert.deepEqual(ids('№ 1 часть 1'),['p01']);
 assert.deepEqual(ids('№ 1 часть 2'),[]);
 assert.equal(L.findTopics('ч. 1 с. 9').exercises.length,0);
 assert.deepEqual(ids('ч. 1 с. 9'),['p01']);
 assert.deepEqual(Array.from(L.findTopics('номер 613(1)').exercises,x=>x.part),[1,1,2]);
 assert.deepEqual(Array.from(L.findTopics('№ 148(б)').exercises,x=>x.index),[1]);
 assert.deepEqual(Array.from(L.findTopics('148б').exercises,x=>x.index),[1]);
 assert.deepEqual(Array.from(L.findTopics('№280(2)').exercises,x=>x.index),[1]);
 assert.equal(L.findTopics('№ 613(1)','1').exercises.length,2);
 assert.equal(L.findTopics('№ 613(1)','2').exercises.length,1);
 assert.equal(L.findTopics('','start').ids.length,11);
 for(const query of ['№ 9999','№ 280(4)','№ 280 с. 71','делимость на 1','стр. 900','слово-которого-нет','<img src=x>']){
  assert.deepEqual(ids(query),[],query);
 }
});
test('A textbook subitem reopens the exact search result after a reload in this tab',async t=>{
 const {w,d,q,follow,search}=open(t);
 q('[data-w-filter="1"]').click();search('с. 70');
 assert.equal(d.querySelectorAll('[data-w-materials] a').length,2);
 await follow('[data-w-materials] a[href="#lesson/p10/1"]');
 assert.match(q('.breadcrumb').textContent,/с\. 70/);
 assert(!JSON.stringify(w.PetersonWorkshop.getState()).includes('с. 70'));
 const reopened=open(t,w.location.hash,{...w.sessionStorage});
 await reopened.follow('.breadcrumb a[href="#home"]');
 assert.equal(reopened.d.activeElement.hash,'#lesson/p10/1');
 assert.equal(reopened.q('#workshop-filter').value,'с. 70');
 assert.equal(reopened.q('[data-w-filter="1"]').getAttribute('aria-pressed'),'true');
 reopened.q('[data-w-reset]').click();
 assert.equal(reopened.d.querySelectorAll('[data-w-topic]:not([hidden])').length,43);
 assert.equal(reopened.d.activeElement.id,'workshop-filter');
});
test('Search gives distinct feedback for missing material, wrong part, percentages and challenges',t=>{
 const {d,q,search,submit}=open(t);
 search('№ 9999');submit('.w-lookup');
 assert.equal(d.activeElement.id,'w-catalogue-title');
 assert.match(q('[data-w-filter-status]').textContent,/Разбора этого номера/);
 assert.equal(d.querySelectorAll('[data-w-materials] a').length,0);
 search('ч. 1 с. 9');
 assert.match(q('[data-w-filter-status]').textContent,/отдельных разборов нет/);
 q('[data-w-filter="2"]').click();
 assert.match(q('[data-w-filter-status]').textContent,/разные части/);
 q('[data-w-reset]').click();
 for(const query of ['проценты','процентов','%']){
  search(query);
  assert.deepEqual(Array.from(d.querySelectorAll('[data-w-materials] a'),a=>a.hash),[
   '#practice/percent-part/1','#practice/percent-whole/1','#practice/percent-ratio/1',
   '#lesson/p24/1','#lesson/p33/1','#lesson/p33/2','#lesson/p34/1'
  ]);
 }
 search('нестандартные задачи');q('[data-w-materials] a[href="#lab/plus"]');
 search('<img src=x>');assert(!d.querySelector('#topics img'));
});
test('Topic, current practice stage and selected training have distinct return destinations',async t=>{
 const {w,d,q,search,follow,settle,go,fill,submit}=open(t);
 search('перебор');await follow('[data-w-topic="p06"]');
 q('.workshop-breadcrumb a[href="#lab/p06"]');
 assert.match(q('.workshop-breadcrumb').textContent,/с\. 46/);
 fill('#workshop-answer',w.PetersonWorkshopData.topics[5].discovery.answer);
 submit('[data-w-form]');await settle();
 q('.workshop-feedback a[href="#lab/p06/1"]');
 await go('#topic/p06/check');
 await follow('.workshop-breadcrumb a[href="#home"]');
 assert.equal(q('#workshop-filter').value,'перебор');
 assert.equal(d.activeElement.hash,'#topic/p06/check');
 await follow('.w-shortcuts a[href="#lab/p06"]');
 q('.lab-levels a[href="#lab/p06/1"]');
 await follow('header nav a[href="#home"]');
 assert.equal(d.activeElement.hash,'#lab/p06');
 assert.equal(q('#workshop-filter').value,'перебор');
});
test('Entry experiment does not score, and a partly completed exercise reopens at its next step',async t=>{
 const {L,d,q,search,go,follow,fill,submit}=open(t);
 const saved=JSON.stringify(L.exportState());
 const digit=n=>q('.workshop-hero-paper [data-digit="'+n+'"]').click();
 digit(0);assert.match(q('.p5-response').textContent,/нул/);
 for(const n of [3,3,0,3,0,3,7,7,0,7,3])digit(n);
 assert.deepEqual(Array.from(d.querySelectorAll('.p5-found b'),el=>el.textContent),['30','37','70','73']);
 search('перебор');q('[data-w-reset]').click();
 assert.equal(d.querySelectorAll('.p5-found b').length,4);
 assert.equal(JSON.stringify(L.exportState()),saved);
 await go('#lab/p06/1');
 const item=L.exportState().runs['p06/1'].items[0], task=L.task(item), step=task.steps[0];
 assert(task.steps.length>1);
 if(step.kind==='choice')q('.lab input[value="'+step.choices.indexOf(step.answer)+'"]').click();
 else if(step.kind==='order')for(const part of step.answer)q('.lab [data-add="'+step.choices.indexOf(part)+'"]').click();
 else fill('.lab input[name=value]',step.kind==='set'?step.answer.join(' '):step.answer);
 submit('.lab form');
 await go('#home');
 const resume='.w-continue a[href="#lab/p06/1"]';
 assert.match(q(resume).textContent,/шаг 2 из/);
 await follow(resume);
 assert.match(q('.lab legend').textContent,/Шаг 2 из/);
});
